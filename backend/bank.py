"""Validate all source files before taking a write lock."""
import json
import re
from collections import Counter, defaultdict
from pathlib import Path

from .storage import ROOT, database, migrate
from tools.import_content import EXPECTED

COUNTS = dict(single_select=15, multiple_select=10, match=5, drag_drop=5, subjective=10, fill_blank=5)
BANK = ROOT / 'questions'

def validate(q):
    def check(ok, message):
        if not ok:
            raise ValueError(f"{q.get('id')}: {message}")

    for key in ('prompt','concept','explanation','review','difficulty','reference'):
        check(isinstance(q[key],str) and q[key].strip(),key)
    check(q['reference']==f"learn/{q['skill']}" and q['skill'] in EXPECTED,'reference')
    check(type(q['version']) is int and q['version']>0,'version')
    check(q['difficulty'] in ('easy','medium','hard'),'difficulty')
    check(q['review'] in ('draft','author-reviewed','independent'),'review')
    kind=q['format']
    check(kind in COUNTS,'format')
    payload=q['payload']
    required=set() if kind in ('subjective','fill_blank') else {'options'}
    if kind in ('drag_drop','match'):
        required.add('items')
    check(isinstance(payload,dict) and set(payload)-{'plot'}==required,'interaction fields')
    options=payload.get('options',[])
    check(isinstance(options,list),'option list')
    answer=q['answer']
    check(set(q['payload'])<= {'items','options','plot'},'unknown public fields')
    if 'plot' in q['payload']:
        plot=q['payload']['plot']
        check(set(plot)=={'x','y','series'},'plot fields')
        check(plot['x'] and plot['y'] and plot['series'],'plot')
        for series in plot['series']:
            check(set(series)<={'kind','points','color'},'series fields')
            check(series['kind'] in ('line','dots','bars','area') and len(series['points'])>=2,'series')
            check(all(len(p)==2 and all(isinstance(x,(int,float)) and abs(x)<1e8 for x in p) for p in series['points']),'coordinates')
    if kind in ('fill_blank','subjective'):
        check(isinstance(answer,list) and answer and all(isinstance(v,str) and v.strip() for v in answer),'reference answers')
        if kind=='subjective':
            r=q['rubric']
            for key in ('criteria','concepts','misconceptions'):
                check(isinstance(r[key],list) and all(isinstance(s,str) and s.strip() for s in r[key]),key)
            check(isinstance(r['example_feedback'],str) and r['example_feedback'].strip(),'feedback')
            check(r['max_marks']==len(r['criteria'])>=2 and r['concepts'] and r['misconceptions'] and r['example_feedback'],'rubric')
        return
    check(len(set(options))==len(options)>=2 and all(isinstance(x,str) and x.strip() for x in options),'options')
    if kind=='single_select':
        check(answer in options,'key')
    else:
        check(isinstance(answer,list) and set(answer)<=set(options),'keys')
        if kind=='multiple_select':
            check(2<=len(answer)==len(set(answer))<len(options),'multi key')
        else:
            items=q['payload']['items']
            check(isinstance(items,list) and all(isinstance(v,str) and v.strip() for v in items),'item labels')
            check(len(answer)==len(items)==len(set(items))>=3 and all(items),'items')
            check(set(answer)==set(options),'unused targets')
            check(kind!='match' or len(options)==len(items),'match bijection')

def load_bank(folder=BANK):
    records=[]
    prompts=set()
    signatures=defaultdict(list)
    warnings=[]
    if {p.stem for p in folder.glob('*.json')}!=set(EXPECTED):
        raise ValueError("Expected exactly one file per skill")
    for skill in EXPECTED:
        rows=json.loads((folder/f'{skill}.json').read_text(encoding='utf8'))
        if Counter(q['format'] for q in rows)!=COUNTS:
            raise ValueError(f'{skill} format counts')
        for i,q in enumerate(rows,1):
            if q['id']!=int(skill.replace('.',''))*100+i or q['skill']!=skill:
                raise ValueError(f'{skill} invalid ID at {i}')
            validate(q)
            content=q['prompt']+' '+' '.join(q['payload'].get('items',[]))
            if content in prompts:
                raise ValueError(f"Duplicate prompt {q['id']}")
            prompts.add(content)
            words=set(re.findall('[a-z]+',content.lower()))
            for other,other_words in signatures[skill]:
                if len(words & other_words)/max(1,len(words|other_words))>.78:
                    warnings.append((other,q['id']))
            signatures[skill].append((q['id'],words))
            records.append(q)
    return records,warnings

def preload():
    records,_=load_bank()
    with database() as db:
        db.execute('BEGIN IMMEDIATE')
        db.executemany("""INSERT INTO questions(id,skill,format,prompt,payload_json,rubric_json,version)
           VALUES (?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET skill=excluded.skill,format=excluded.format,
           prompt=excluded.prompt,payload_json=excluded.payload_json,rubric_json=excluded.rubric_json,version=excluded.version
           WHERE questions.payload_json != excluded.payload_json OR questions.rubric_json != excluded.rubric_json""",
           [(q['id'],q['skill'],q['format'],q['prompt'],json.dumps(q,ensure_ascii=False),json.dumps(q.get('rubric',{})),q['version']) for q in records])

if __name__=='__main__':
    import sys
    records,warnings=load_bank()
    print(len(records),Counter(q['format'] for q in records))
    print('Near duplicate candidates',warnings)
    if '--import' in sys.argv:
        migrate()
        preload()
