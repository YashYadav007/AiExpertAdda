import math
import json
import random
import re
import unicodedata
from collections import Counter
from datetime import datetime, timezone
from decimal import Decimal
from threading import Lock
from typing import Literal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from .bank import EXPECTED
from . import gemini_grading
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
    gemini: bool = False

class Update(BaseModel):
    revision: int
    position: int
    cursor: int
    answer: str | list[str] | None
    flagged: bool
    action: Literal['save','check','submit']='save'

class WrittenUpdate(BaseModel):
    action: Literal['grade', 'reply', 'skip']
    reply: str = Field(default="", max_length=8000)


GRADING_SLOT = Lock()


def points(earned, total):
    return math.floor(300 * earned / total + .5) if total else 0


def refresh_mastery(db, uid):
    db.execute("""INSERT OR REPLACE INTO mastery(user_id,skill,score,evidence_count)
        SELECT a.user_id,json_extract(r.snapshot,'$.skill'),(sum(r.score)+1.0)/(count(*)+2),count(*)
        FROM attempts a JOIN responses r ON r.attempt_id=a.id
        WHERE a.user_id=? AND a.submitted_at IS NOT NULL AND r.score IS NOT NULL GROUP BY 2""",(uid,))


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
            concept_key = (row['skill'], row['concept'])
            concepts[concept_key] += 1
            misses[concept_key] += 1 - row['score']
    adaptive_ready = config.mode == 'adaptive' and sum(skill_count.values()) >= 5
    weak = {skill for skill in skill_count if skill_count[skill] > right[skill]}
    if config.gemini and not any(q['format'] == 'subjective' for q in pool):
        raise HTTPException(409, 'No written questions are available in this scope.')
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
        concept_key = (skill, c)
        weakness=(skill_count[skill]-right[skill]+1)/(skill_count[skill]+2)
        adaptive=0
        if adaptive_ready:
            adaptive=3*weakness+min(2,misses[concept_key]*.6)+1/(1+concepts[concept_key])
        if adaptive_ready and weak and len(chosen) < config.size * .6:
            # Give weak skills most early slots, with a penalty for repeating a skill.
            return (skill in weak, not seen[key], adaptive - used[skill] * .9,
                    -topics[concept_key], -types[fmt], -seen[key], -last.get(key, 0), ties[key])
        revision=config.mode=='revision' and latest.get(key) is not None and latest[key]<1
        return (revision, -used[skill],-domains[skill[0]], not seen[key], -types[fmt],-topics[concept_key],
                adaptive, -seen[key], -last.get(key,0),-formats[fmt],
                config.level=='skill' and not has_plot and 'plot' in q['payload'],ties[key])
    for position in range(config.size):
        candidates = pool
        if config.gemini and position == config.size - 1 and not types['subjective']:
            candidates = (q for q in pool if q['format'] == 'subjective')
        q = max(candidates, key=priority)
        pool.remove(q)
        chosen.append(q)
        has_plot |= 'plot' in q['payload']
        used[q['skill']]+=1
        domains[q['skill'][0]]+=1
        types[q['format']]+=1
        topics[q['skill'], q['concept']]+=1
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
    earned = total = pending = 0
    for row in db.execute('SELECT * FROM responses WHERE attempt_id=? ORDER BY position',(aid,)):
        q=json.loads(row['snapshot'])
        item={k:q[k] for k in ('id','skill','format','prompt','payload')}
        item.update(value=json.loads(row['answer_json'] or 'null'),flagged=bool(row['flagged']),checked=bool(row['checked']))
        written = q['format'] == 'subjective'
        review = json.loads(row['gemini_review']) if row['gemini_review'] else None
        if not written or a['gemini']:
            total += 1
            earned += row['score'] or 0
        if a['gemini'] and written and item['value'] is not None and row['score'] is None:
            pending += 1
        if a['submitted_at'] or row['checked']:
            if not (a['gemini'] and written and item['value'] and row['score'] is None):
                item.update(q,score=row['score'])
            if a['gemini'] and written:
                item['gemini_review'] = review
        questions.append(item)
    score = points(earned, total) if a['submitted_at'] and not pending else None
    return dict(a, questions=questions, points=score, grading_pending=pending if a['submitted_at'] else 0)

def router(identity):
    routes=APIRouter(prefix='/api/attempts')

    @routes.get('/grading')
    def grading_status(user=Depends(identity)):
        reason = gemini_grading.unavailable_reason()
        return {"enabled": reason is None, "reason": reason}

    @routes.get('')
    def history(user=Depends(identity)):
        with database() as db:
            rows=db.execute("""SELECT a.*,count(*) size, sum(r.score=1) correct,
                 sum(json_extract(r.snapshot,'$.format')!='subjective') total,
                 sum(a.gemini OR json_extract(r.snapshot,'$.format')!='subjective') points_items,
                 sum(coalesce(r.score,0)) points_earned,
                 sum(a.gemini AND json_extract(r.snapshot,'$.format')='subjective'
                     AND r.answer_json IS NOT NULL AND r.answer_json!='null' AND r.score IS NULL) grading_pending
                 FROM attempts a JOIN responses r ON r.attempt_id=a.id
                 WHERE user_id=? GROUP BY a.id ORDER BY a.id DESC""",(user['id'],))
            result = []
            for row in rows:
                item = dict(row)
                count = item.pop('points_items')
                earned = item.pop('points_earned')
                submitted = bool(row['submitted_at'])
                item['correct'] = (row['correct'] or 0) if submitted else None
                item['points'] = points(earned, count) if submitted and not row['grading_pending'] else None
                item['grading_pending'] = row['grading_pending'] if submitted else 0
                result.append(item)
            return result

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
            if config.gemini and (not config.subjective or not gemini_grading.configured()):
                raise HTTPException(422, 'Gemini grading requires written questions and a configured local CLI.')
            questions=select(db,uid,config)
            aid=db.execute("""INSERT INTO attempts(user_id,level,scope,started_at,mode,feedback,request_id,gemini)
                 VALUES(?,?,?,?,?,?,?,?)""",(uid,config.level,config.scope,now(),config.mode,config.feedback,str(config.request_id),int(config.gemini))).lastrowid
            db.executemany('INSERT INTO responses(attempt_id,position,question_id,snapshot) VALUES (?,?,?,?)',
                           [(aid,i,q['id'],json.dumps(q)) for i,q in enumerate(questions,1)])
            return detail(db,uid,aid)

    @routes.get('/{aid}')
    def read(aid:int,user=Depends(identity)):
        with database() as db:
            db.execute('BEGIN')
            return detail(db,user['id'],aid)

    @routes.post('/{aid}/written/{position}')
    def written(aid: int, position: int, body: WrittenUpdate, user=Depends(identity)):
        uid = user['id']
        if not GRADING_SLOT.acquire(blocking=False):
            raise HTTPException(429, 'Another answer is being graded. Retry in a moment.')
        try:
            with database() as db:
                attempt = owned(db, uid, aid)
                row = db.execute('SELECT * FROM responses WHERE attempt_id=? AND position=?',
                                 (aid, position)).fetchone()
                if not attempt['submitted_at'] or not attempt['gemini'] or row is None:
                    raise HTTPException(409, 'Submit a test with Gemini grading enabled first.')
                question = json.loads(row['snapshot'])
                answer = json.loads(row['answer_json'] or 'null')
                if question['format'] != 'subjective' or not answer:
                    raise HTTPException(422, 'This item has no written answer to grade.')
                if row['score'] is not None:
                    return detail(db, uid, aid)
                review = json.loads(row['gemini_review'] or 'null')
                if body.action == 'grade' and review:
                    return detail(db, uid, aid)

            if body.action != 'grade' and not (review and review['follow_up']):
                raise HTTPException(409, 'There is no outstanding follow-up.')
            if body.action == 'skip':
                score = review['initial_score']
                review['skipped'] = True
            else:
                if not gemini_grading.configured():
                    raise HTTPException(503, gemini_grading.unavailable_reason() or 'Gemini grading is unavailable.')
                reply = body.reply.strip() if body.action == 'reply' else None
                if body.action == 'reply' and not reply:
                    raise HTTPException(422, 'Enter your follow-up answer or choose skip.')
                score, feedback, follow_up = gemini_grading.grade(
                    question, answer, review['follow_up'] if review else None, reply
                )
                if review:
                    review.update(reply=reply, final_feedback=feedback)
                    score = max(score, review['initial_score'])
                else:
                    review = dict(initial_score=score, initial_feedback=feedback, follow_up=follow_up)
                    if follow_up:
                        score = None

            with database() as db:
                db.execute('BEGIN IMMEDIATE')
                # Compare the snapshot state before saving to protect against duplicate grading.
                updated = db.execute("""UPDATE responses SET score=?,gemini_review=?
                    WHERE attempt_id=? AND position=? AND score IS NULL AND gemini_review IS ?""",
                                     (score, json.dumps(review), aid, position, row['gemini_review']))
                if updated.rowcount and score is not None:
                    refresh_mastery(db, uid)
                return detail(db, uid, aid)
        except gemini_grading.GradingError as exc:
            raise HTTPException(503, str(exc)) from exc
        finally:
            GRADING_SLOT.release()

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
            if checking and a['gemini'] and q['format'] == 'subjective':
                raise HTTPException(422, 'Written grading opens after submission.')
            if checking and (a['feedback']!='practice' or value is None):
                raise HTTPException(422,'Practice checks require an answer.')
            if row['checked'] and value!=json.loads(row['answer_json']):
                raise HTTPException(409,'Checked answers are final.')
            db.execute('UPDATE responses SET answer_json=?,flagged=?,checked=?,score=? WHERE attempt_id=? AND position=?',
                       (json.dumps(value),body.flagged,checking or row['checked'],grade(q,value),aid,body.position))
            finished=now() if body.action=='submit' else None
            db.execute('UPDATE attempts SET revision=revision+1,cursor=?,submitted_at=? WHERE id=?',(body.cursor,finished,aid))
            if finished:
                refresh_mastery(db, uid)
            return detail(db,uid,aid)
    return routes
