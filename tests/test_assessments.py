import json
import os
import secrets
import sqlite3
import tempfile
import unittest
from collections import Counter
from math import sqrt
from pathlib import Path
from statistics import covariance, median
from unittest.mock import patch
from uuid import uuid4

from fastapi.testclient import TestClient

from backend import bank
from backend.assessment import canonical, grade, select, Start
from backend.main import app
from backend.storage import database, migrate, password_hash


class Questions(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        rows, cls.warnings = bank.load_bank()
        cls.questions = {q['id']: q for q in rows}

    def test_distribution_and_exact_keys(self):
        self.assertEqual(len(self.questions), 1000)
        self.assertEqual(self.warnings, [])
        for skill in bank.EXPECTED:
            selected = [q for q in self.questions.values() if q['skill'] == skill]
            self.assertEqual(Counter(q['format'] for q in selected), bank.COUNTS)
            for q in selected:
                key, kind = q['answer'], q['format']
                if kind == 'subjective':
                    self.assertIsNone(grade(q, key[0]))
                    continue
                if kind == 'fill_blank':
                    key = '  ' + key[0].upper() + '  '
                self.assertEqual(grade(q, canonical(q, key)), 1, q['id'])
                if kind == 'multiple_select':
                    self.assertEqual(grade(q, canonical(q, key[:-1])), 0)
                    self.assertEqual(grade(q, canonical(q, q['payload']['options'])), 0)
                if kind in ('match', 'drag_drop'):
                    self.assertEqual(grade(q, canonical(q, key[1:] + key[:1])), 0)

    def test_independent_numerical_checks(self):
        # Each expression follows the quantities in the prompt, not its key.
        examples = [
            [15+35, 4*3, .12/.4, None, 5-1],
            [100*18/(18+42), .08/.2, .02*500, None, 200*.05*.8],
            [.6**2, 4-1, .3, None, .15/.5],
            [3/6, 1-.2-.35, 0, None, .9-.3],
            [12*.25, sqrt(9), .5*(1-.5), (30-40)/5, 1/20],
            [1, (.3-.1)/.5, 1/.25, 1-.97, .6],
            [.2*.3, 100-85, .6-.1, .1+.4, 2/4],
            [1-.25, .6*5+.4*15, .012/.3, (70+90)/2, 1-.45-.35],
            [median([2,8,10,12]), 0, sqrt(36), 2, 100*12/80],
            [covariance([1,2,3],[2,4,6]), -1, 1, .5*4*4, -4],
            [200*.15, 7+3*10, None, None, None],
            [25, (52-50)/1, 36/9, 400, 1],
            [20/sqrt(25), 100*2**2, 1.96*2, 104-96, 12/sqrt(36)],
            [(66-60)/3, None, 2*.025, None, None],
            [15-1, 50*80/200, (14-10)**2/10, (53-50)/(6/sqrt(9)), 20-1],
            [1-.12, .01*500, 200*(1-.75), None, 100-90],
            [1-56/8, sqrt(.81), 30-2-1, 80-20, 12/3],
            [100*(16+76)/(16+76+4+4), 30/40, 30/50, 1-.92, 2*.5*.5/(.5+.5)],
            [90-110, (10+20)/3, 8/(4*sqrt(1-.36)), (3+1)/40, None],
            [100-90, 150-90, 20*10+40, 12/(12+48), None]
        ]
        for skill, group in zip(sorted(bank.EXPECTED), examples, strict=True):
            for i, expected in enumerate(group, 46):
                if expected is not None:
                    q = self.questions[int(skill.replace('.', ''))*100+i]
                    self.assertAlmostEqual(float(q['answer'][0]), expected, msg=q['prompt'])
        self.assertEqual(grade(self.questions[11148], '.30000'), 1)
        self.assertEqual(grade(self.questions[11148], '.30001'), 0)
        self.assertEqual(grade(self.questions[23349], ' β '), 1)

    def test_invalid_key(self):
        with self.assertRaises(ValueError):
            bank.validate(dict(self.questions[11101], answer='nonexistent'))


class Attempts(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        env = patch.dict(os.environ, ADDA_DB=str(Path(tmp.name)/'qa.sqlite3'), ADDA_SECURE_COOKIE='0')
        env.start()
        self.addCleanup(env.stop)
        migrate()
        bank.preload()
        self.password = secrets.token_hex(20)
        with database() as db:
            for name in ('student1','student2'):
                db.execute("INSERT INTO users(username,display_name,password_hash,role) VALUES (?,?,?,'student')",
                           (name,name,password_hash(self.password)))
            self.keys = {q[0]:json.loads(q[1])['answer'] for q in db.execute('SELECT id,payload_json FROM questions')}
        self.client = self.login('student1')
        self.base = '/api/attempts'
        self.config = dict(level='domain',scope='statistics',size=10,mode='standard',feedback='exam',subjective=False)

    def login(self,name):
        c = TestClient(app)
        self.addCleanup(c.close)
        auth = c.post('/api/login',headers={'X-Adda-Login':'1'},json=dict(username=name,password=self.password))
        c.headers['X-CSRF-Token'] = auth.json()['csrf']
        return c

    def start(self, **changes):
        config = dict(self.config,request_id=str(uuid4()))
        config.update(changes)
        a = self.client.post(self.base,json=config)
        self.assertEqual(a.status_code,200,a.text[:100])
        return a.json()

    def update(self,a,i,value,action='save',status=200):
        body=dict(revision=a['revision'],position=i,cursor=i,answer=value,flagged=True,action=action)
        response=self.client.patch(f"{self.base}/{a['id']}",json=body)
        self.assertEqual(response.status_code,status,response.text[:200])
        return response.json()

    def test_import_atomicity(self):
        bank.preload()
        with database() as db:
            self.assertEqual(db.execute('SELECT count(*) FROM questions').fetchone()[0],1000)
            db.execute("DELETE FROM questions")
            db.execute("CREATE TRIGGER fail BEFORE INSERT ON questions WHEN new.id=21101 BEGIN SELECT RAISE(ABORT,'stop'); END")
        with self.assertRaises(sqlite3.IntegrityError):
            bank.preload()
        with database() as db:
            self.assertEqual(db.execute('SELECT count(*) FROM questions').fetchone()[0],0)

    def test_scope_limits_and_access(self):
        for changes in [dict(size=11),dict(size=6),dict(level='core'),dict(scope='1.1.1'),dict(level='skill',scope='9')]:
            config=dict(self.config,request_id=str(uuid4()))
            config.update(changes)
            self.assertEqual(self.client.post(self.base,json=config).status_code,422)
        token=str(uuid4())
        a=self.start(request_id=token,level='subdomain',scope='2',size=5)
        self.assertEqual(self.start(request_id=token)['id'],a['id'])
        self.assertEqual(len(a['questions']),5)
        self.assertTrue(all(str(q['id']).startswith('2') for q in a['questions']))
        other=self.login('student2')
        url=self.base+'/'+str(a['id'])
        self.assertEqual(other.get(url).status_code,404)
        self.assertEqual(other.patch(url,json=dict(revision=0,position=1,cursor=1,answer=None,flagged=False)).status_code,404)
        self.assertEqual(other.get(self.base).json(),[])
        self.assertEqual(TestClient(app).get(url).status_code,401)
        self.client.headers.pop('X-CSRF-Token')
        self.assertEqual(self.client.post(self.base,json=config).status_code,403)

    def test_practice_locks_and_self_review(self):
        a=self.start(level='skill',scope='1.1.2',feedback='practice',subjective=True)
        self.assertEqual({q['format'] for q in a['questions']},set(bank.COUNTS))
        for i,q in enumerate(a['questions'],1):
            self.assertTrue(str(q['id']).startswith('112'))
            written=q['format']=='subjective'
            key=self.keys[q['id']]
            if q['format']=='fill_blank': key=key[0]
            a=self.update(a,i,'Because...' if written else key,'check')
            result=a['questions'][i-1]
            self.assertEqual(result['score'],None if written else 1)
            self.assertEqual('rubric' in result,written)
            self.update(a,i,None,status=409)
        a=self.update(a,i,result['value'],'submit')
        stats=self.client.get(self.base+'/performance').json()[0]
        self.assertEqual(stats['correct'],sum(q['format']!='subjective' for q in a['questions']))
        self.assertLess(stats['estimate'],1)

    def test_gemini_follow_up_and_points(self):
        with patch("backend.assessment.gemini_grading.configured", return_value=True), patch(
            "backend.assessment.gemini_grading.grade",
            side_effect=[(.5, "Explain the denominator.", "Which group is eligible?"),
                         (1, "Complete reasoning.", "")],
        ) as grade_answer:
            attempt = self.start(level='skill', scope='1.1.2', feedback='practice',
                                 subjective=True, gemini=True, size=10)
            positions = [i for i, q in enumerate(attempt['questions'], 1) if q['format'] == 'subjective']
            i = positions[0]
            answer = 'Partial response'
            self.update(attempt, i, answer, 'check', 422)
            attempt = self.update(attempt, i, answer, 'submit')
            self.assertIsNone(attempt['points'])
            path = f"{self.base}/{attempt['id']}/written/{i}"
            self.assertEqual(self.login('student2').post(path, json={'action': 'grade'}).status_code, 404)

            result = self.client.post(path, json={'action': 'grade'}).json()
            self.assertEqual(result['questions'][i-1]['gemini_review']['follow_up'], 'Which group is eligible?')
            self.assertNotIn('rubric', result['questions'][i-1])
            self.assertEqual(self.client.post(path, json={'action': 'grade'}).json(), result)
            self.assertEqual(grade_answer.call_count, 1)

            result = self.client.post(path, json={'action': 'reply', 'reply': 'Users with an alert.'}).json()
            self.assertEqual(result['points'], 30)
            self.assertEqual(result['grading_pending'], 0)
            self.assertEqual(result['questions'][i-1]['score'], 1)
            self.assertEqual(self.client.get(self.base).json()[0]['points'], 30)
            self.client.post(path, json={'action': 'reply', 'reply': 'Retry'})
            self.assertEqual(grade_answer.call_count, 2)

    def test_exam_history_adaptation(self):
        config=Start(**self.config,request_id=uuid4())
        with database() as db:
            self.assertEqual(select(db,1,config),select(db,1,config.model_copy(update={'mode':'adaptive'})))
        a=self.start()
        self.assertEqual(len({q['id'] for q in a['questions']}),10)
        self.assertEqual({str(q['id'])[0] for q in a['questions']},set('123'))
        missed=next(q for q in a['questions'] if q['format']=='single_select')
        for i,q in enumerate(a['questions'],1):
            key=self.keys[q['id']]
            if q==missed:key=next(x for x in q['payload']['options'] if x!=key)
            if q['format']=='fill_blank':key=key[0]
            self.update(a,i,key,'check',422)
            old=a
            a=self.update(a,i,key)
            self.update(old,i,key,status=409)
            for item in a['questions']:
                self.assertFalse({'answer','explanation','score','rubric'} & item.keys())
        url=self.base+'/'+str(a['id'])
        self.assertEqual(self.client.get(url).json(),a)
        final=self.update(a,i,key,'submit')
        self.assertEqual(self.update(a,i,None,'submit'),final)
        self.assertEqual(self.client.get(self.base).json()[0]['correct'],9)
        self.assertEqual(self.login('student2').get(self.base+'/performance').json(),[])
        adaptive=self.start(mode='adaptive')['questions']
        self.assertEqual(adaptive[0]['id']//100,missed['id']//100)
        self.assertFalse({q['id'] for q in adaptive}&{q['id'] for q in a['questions']})
        self.assertEqual(self.start(mode='revision')['questions'][0]['id'],missed['id'])
