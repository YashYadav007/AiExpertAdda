import hashlib
import json
import random
import re
import unicodedata
from collections import Counter
from datetime import datetime, timezone
from decimal import Decimal
from typing import Literal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from .bank import EXPECTED
from .providers import AssessmentLevel
from .storage import database

class Start(BaseModel):
    level: AssessmentLevel
    scope: str
    size: Literal[5,10]
    mode: Literal['standard','adaptive','revision']
    feedback: Literal['practice','exam']
    subjective: bool
    request_id: UUID

class Update(BaseModel):
    revision: int
    position: int
    cursor: int
    answer: str | list[str] | None
    flagged: bool
    action: Literal['save','check','submit']='save'

def now():
    return datetime.now(timezone.utc).isoformat()

def normalized(text):
    return ' '.join(unicodedata.normalize('NFKC',text).casefold().replace('−','-').split())

def equal_text(a,b):
    a,b=normalized(a),normalized(b)
    number=r'[+-]?(?:\d+(?:\.\d*)?|\.\d+)'
    if re.fullmatch(number,a) and re.fullmatch(number,b):
        return Decimal(a)==Decimal(b)
    return a==b

def canonical(q,value):
    if value is None or value==[] or value=='':
        return None
    fmt=q['format']
    options=q['payload'].get('options',[])
    if isinstance(value,str):
        if fmt in ('fill_blank','subjective') and len(value)<=8000:
            return value.strip() or None
        if fmt=='single_select' and value in options:
            return value
    elif fmt=='multiple_select' and len(set(value))==len(value) and set(value)<=set(options):
        return sorted(value)
    elif fmt in ('match','drag_drop') and len(value)==len(q['payload']['items']) and set(value)<=set(options+['']):
        return value if any(value) else None
    raise HTTPException(422,'Invalid answer for this question.')

def grade(q,value):
    if value is None or q['format']=='subjective':
        return None
    key=q['answer']
    if q['format']=='multiple_select':
        return int(sorted(key)==value)
    if q['format']=='fill_blank':
        return int(any(equal_text(value,v) for v in key))
    return int(value==key)

def select(db,uid,config):
    scope=config.scope
    valid={'domain':['statistics'],'subdomain':['1','2','3'],'skill':EXPECTED}
    if scope not in valid[config.level]:
        raise HTTPException(422,'Invalid Statistics scope.')
    pool=[json.loads(row[0]) for row in db.execute('SELECT payload_json FROM questions ORDER BY id')
          if row[0]]
    pool=[q for q in pool if (config.subjective or q['format']!='subjective') and
          (scope=='statistics' or q['skill']==scope or q['skill'].startswith(scope+'.'))]
    if len(pool)<config.size:
        raise HTTPException(409,'Insufficient questions for this scope.')
    seen=Counter()
    last={}
    misses=Counter()
    concepts=Counter()
    skill_count=Counter()
    right=Counter()
    formats=Counter()
    latest={}
    serial=0
    for row in db.execute("""SELECT a.id, r.question_id, r.score, a.submitted_at,
        json_extract(r.snapshot,'$.skill') AS skill, json_extract(r.snapshot,'$.concept') AS concept,
        json_extract(r.snapshot,'$.format') AS format FROM attempts a JOIN responses r ON a.id=r.attempt_id
        WHERE a.user_id=? ORDER BY a.id,r.position""",(uid,)):
        serial=row['id']
        key=row['question_id']
        seen[key]+=1
        last[key]=serial
        if row['submitted_at'] and row['score'] is not None:
            latest[key]=row['score']
            skill_count[row['skill']]+=1
            right[row['skill']]+=row['score']
            formats[row['format']]+=1
            concepts[row['concept']]+=1
            misses[row['concept']]+=1-row['score']
    chosen=[]
    used=Counter()
    types=Counter()
    domains=Counter()
    topics=Counter()
    has_plot=False
    seed=f'{uid}:{serial}:{scope}'
    rng=random.Random(seed)
    ties={q['id']:rng.random() for q in pool}
    def priority(q):
        skill,fmt,key,c=q['skill'],q['format'],q['id'],q['concept']
        weakness=(skill_count[skill]-right[skill]+1)/(skill_count[skill]+2)
        adaptive=0
        if config.mode=='adaptive' and sum(skill_count.values())>=5:
            adaptive=3*weakness+min(2,misses[c]*.6)+1/(1+concepts[c])
        revision=config.mode=='revision' and latest.get(key)==0
        return (revision, -used[skill],-domains[skill[0]], not seen[key], -types[fmt],-topics[c],
                adaptive, -seen[key], -last.get(key,0),-formats[fmt],
                config.level=='skill' and not has_plot and 'plot' in q['payload'],ties[key])
    for _ in range(config.size):
        q=max(pool,key=priority)
        pool.remove(q)
        chosen.append(q)
        has_plot |= 'plot' in q['payload']
        used[q['skill']]+=1
        domains[q['skill'][0]]+=1
        types[q['format']]+=1
        topics[q['concept']]+=1
        if 'options' in q['payload']:
            rng.shuffle(q['payload']['options'])
    return chosen

def owned(db,uid,aid):
    row=db.execute('SELECT * FROM attempts WHERE id=? AND user_id=?',(aid,uid)).fetchone()
    if not row:
        raise HTTPException(404,'Attempt not found.')
    return dict(row)

def detail(db,uid,aid):
    a=owned(db,uid,aid)
    questions=[]
    for row in db.execute('SELECT * FROM responses WHERE attempt_id=? ORDER BY position',(aid,)):
        q=json.loads(row['snapshot'])
        item={k:q[k] for k in ('id','format','prompt','payload')}
        item.update(value=json.loads(row['answer_json'] or 'null'),flagged=bool(row['flagged']),checked=bool(row['checked']))
        if a['submitted_at'] or row['checked']:
            item.update(q,score=row['score'])
        questions.append(item)
    return dict(a,questions=questions)

def router(identity):
    routes=APIRouter(prefix='/api/attempts')

    @routes.get('')
    def history(user=Depends(identity)):
        with database() as db:
            rows=db.execute("""SELECT a.*,count(*) size, sum(r.score=1) correct,
                 sum(json_extract(r.snapshot,'$.format')!='subjective') total
                 FROM attempts a JOIN responses r ON r.attempt_id=a.id
                 WHERE user_id=? GROUP BY a.id ORDER BY a.id DESC""",(user['id'],))
            return [dict(row,correct=(row['correct'] or 0) if row['submitted_at'] else None) for row in rows]

    @routes.get('/performance')
    def performance(user=Depends(identity)):
        with database() as db:
            return [dict(row) for row in db.execute("""
                SELECT m.skill, m.score AS estimate, m.evidence_count AS answered, sum(r.score) AS correct
                FROM mastery m JOIN attempts a ON a.user_id=m.user_id
                JOIN responses r ON a.id=r.attempt_id AND json_extract(r.snapshot,'$.skill')=m.skill
                WHERE m.user_id=? AND a.submitted_at IS NOT NULL AND r.score IS NOT NULL
                GROUP BY m.skill ORDER BY estimate,m.skill""",(user['id'],))]

    @routes.post('')
    def create(config:Start,user=Depends(identity)):
        uid=user['id']
        with database() as db:
            db.execute('BEGIN IMMEDIATE')
            existing=db.execute('SELECT id FROM attempts WHERE user_id=? AND request_id=?',(uid,str(config.request_id))).fetchone()
            if existing:
                return detail(db,uid,existing[0])
            questions=select(db,uid,config)
            aid=db.execute("""INSERT INTO attempts(user_id,level,scope,started_at,mode,feedback,request_id)
                 VALUES(?,?,?,?,?,?,?)""",(uid,config.level,config.scope,now(),config.mode,config.feedback,str(config.request_id))).lastrowid
            db.executemany('INSERT INTO responses(attempt_id,position,question_id,snapshot) VALUES (?,?,?,?)',
                           [(aid,i,q['id'],json.dumps(q)) for i,q in enumerate(questions,1)])
            return detail(db,uid,aid)

    @routes.get('/{aid}')
    def read(aid:int,user=Depends(identity)):
        with database() as db:
            db.execute('BEGIN')
            return detail(db,user['id'],aid)

    @routes.patch('/{aid}')
    def save(aid:int,body:Update,user=Depends(identity)):
        uid=user['id']
        with database() as db:
            db.execute('BEGIN IMMEDIATE')
            a=owned(db,uid,aid)
            if a['submitted_at']:
                return detail(db,uid,aid)
            if body.revision!=a['revision']:
                raise HTTPException(409,'This attempt changed in another window. Reload to continue.')
            rows=db.execute('SELECT * FROM responses WHERE attempt_id=? ORDER BY position',(aid,)).fetchall()
            if not (1<=body.position<=len(rows) and 1<=body.cursor<=len(rows)):
                raise HTTPException(422,'Invalid question position.')
            row=rows[body.position-1]
            q=json.loads(row['snapshot'])
            value=canonical(q,body.answer)
            checking=body.action=='check'
            if checking and (a['feedback']!='practice' or value is None):
                raise HTTPException(422,'Practice checks require an answer.')
            if row['checked'] and value!=json.loads(row['answer_json']):
                raise HTTPException(409,'Checked answers are final.')
            db.execute('UPDATE responses SET answer_json=?,flagged=?,checked=?,score=? WHERE attempt_id=? AND position=?',
                       (json.dumps(value),body.flagged,checking or row['checked'],grade(q,value),aid,body.position))
            finished=now() if body.action=='submit' else None
            db.execute('UPDATE attempts SET revision=revision+1,cursor=?,submitted_at=? WHERE id=?',(body.cursor,finished,aid))
            if finished:
                db.execute("""INSERT OR REPLACE INTO mastery(user_id,skill,score,evidence_count)
                    SELECT a.user_id,json_extract(r.snapshot,'$.skill'),(sum(r.score)+1.0)/(count(*)+2),count(*)
                    FROM attempts a JOIN responses r ON r.attempt_id=a.id
                    WHERE a.user_id=? AND a.submitted_at IS NOT NULL AND r.score IS NOT NULL GROUP BY 2""",(uid,))
            return detail(db,uid,aid)
    return routes
