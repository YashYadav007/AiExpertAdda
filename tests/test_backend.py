import os
import secrets
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient
from backend.main import app, SKILLS
from backend.manage import copy_database
from backend.storage import database, migrate, password_hash
from tools.import_content import ROOT, read

PASSWORD = secrets.token_urlsafe(24)

class BackendTest(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.db = Path(self.temp.name)/"test.sqlite3"
        env = patch.dict(os.environ,{"ADDA_DB":str(self.db),"ADDA_SECURE_COOKIE":"0"})
        env.start()
        self.addCleanup(env.stop)
        migrate()
        migrate()
        with database() as db:
            for username,role in (("admin","admin"),("student","student"),("other","student")):
                db.execute("INSERT INTO users(username,display_name,password_hash,role) VALUES (?,?,?,?)",
                           (username,username,password_hash(PASSWORD),role))

    def login(self, client, username, password=PASSWORD):
        return client.post("/api/login",headers={"X-Adda-Login":"1"},json={"username":username,"password":password})

    def test_access_csrf_and_user_isolation(self):
        a,b=TestClient(app),TestClient(app)
        self.assertEqual(a.get("/api/guide").status_code,401)
        self.assertEqual(a.get("/api/progress").status_code,401)
        self.assertEqual(a.get("/api/admin/users").status_code,401)
        auth=self.login(a,"student").json()
        self.assertEqual(a.get("/api/admin/users").status_code,403)
        self.assertEqual(a.get("/api/guide").status_code,200)
        patch_url="/api/progress/1.1.1"
        update={"visited":True,"completed":True,"notes":"Private","bookmarked":True}
        self.assertEqual(a.patch(patch_url,json=update).status_code,403)
        result=a.patch(patch_url,json=update,headers={"X-CSRF-Token":auth["csrf"]}).json()
        self.assertEqual(result["records"]["1.1.1"]["notes"],"Private")
        self.assertEqual(result["visits"][0]["skill"],"1.1.1")
        self.assertEqual(self.login(b,"other").status_code,200)
        self.assertEqual(b.get("/api/progress").json()["records"],{})
        self.assertEqual(a.post("/api/logout",headers={"X-CSRF-Token":auth["csrf"]}).status_code,200)
        self.assertEqual(a.get("/api/me").status_code,401)

    def test_admin_reset_deactivate_and_reactivate(self):
        admin, student=TestClient(app),TestClient(app)
        csrf={"X-CSRF-Token":self.login(admin,"admin").json()["csrf"]}
        self.assertEqual(admin.post("/api/admin/users",headers=csrf,
            json={"username":"new_student","display_name":"New Student","password":PASSWORD}).status_code,201)
        self.assertEqual(self.login(student,"student").status_code,200)
        self.assertEqual(admin.patch("/api/admin/users/2",json={"active":False},headers=csrf).status_code,200)
        self.assertEqual(student.get("/api/me").status_code,401)
        self.assertEqual(self.login(student,"student").status_code,401)
        self.assertEqual(admin.patch("/api/admin/users/2",json={"active":True},headers=csrf).status_code,200)
        self.assertEqual(self.login(student,"student").status_code,200)
        self.assertEqual(admin.patch("/api/admin/users/2",json={"password":PASSWORD+" revoked"},headers=csrf).status_code,200)
        self.assertEqual(student.get("/api/me").status_code,401)
        self.assertEqual(self.login(student,"student").status_code,401)
        self.assertEqual(self.login(student,"student",PASSWORD+" revoked").status_code,200)

    def test_rate_limit(self):
        client=TestClient(app)
        for _ in range(8):
            self.assertEqual(self.login(client,"student","incorrect").status_code,401)
        self.assertEqual(self.login(client,"student").status_code,429)
        self.assertEqual(self.login(client,"other").status_code,200)

    def test_backup_restore_and_integrity(self):
        client=TestClient(app)
        token=self.login(client,"student").json()["csrf"]
        client.patch("/api/progress/1.1.1",json={"visited":True,"notes":"Recover me"},
                     headers={"X-CSRF-Token":token})
        backup=copy_database(self.db,self.db.with_name("backup.sqlite3"))
        restore=copy_database(backup,self.db.with_name("restore.sqlite3"),revoke=True)
        with database(restore) as db:
            self.assertEqual(db.execute("SELECT notes FROM progress").fetchone()[0],"Recover me")
            self.assertEqual(db.execute("SELECT count(*) FROM sessions").fetchone()[0],0)
            self.assertEqual(db.execute("PRAGMA integrity_check").fetchone()[0],"ok")
        with self.assertRaises(ValueError):
            copy_database(backup,restore)

class ImportTest(unittest.TestCase):
    def test_content_structure_and_validation(self):
        for file in (ROOT/"content").glob("*.md"):
            skills,topics,subdomains,ref=read(file)
            self.assertEqual(set(skills),SKILLS)
            self.assertEqual((len(skills),len(topics),len(subdomains)),(20,8,3))
            self.assertTrue(ref)
            with tempfile.TemporaryDirectory() as directory:
                broken=Path(directory)/"broken.md"
                broken.write_text(file.read_text(encoding="utf-8").replace("#### 1.1.1 ","#### 9.9.9 ",1),encoding="utf-8")
                with self.assertRaises(ValueError):
                    read(broken)

if __name__=="__main__":
    unittest.main()
