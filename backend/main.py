import mimetypes
import os
import secrets
import sqlite3
import time
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from typing import Literal
from fastapi import Depends, FastAPI, HTTPException, Request, Response
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
from . import assessment, bank
from .storage import ROOT, database, migrate, password_hash, token_hash, verify_password

COOKIE = "adda_session"
LIFETIME = 12 * 3600
SKILLS = {f"{sub}.{topic}.{i}" for sub, topics in enumerate(((3,3,2),(2,3,3),(2,2)), 1)
          for topic, count in enumerate(topics, 1) for i in range(1,count+1)}
DUMMY = password_hash(secrets.token_hex(32))

@asynccontextmanager
async def lifespan(app):
    migrate()
    bank.preload()
    yield

app = FastAPI(lifespan=lifespan, docs_url=None, redoc_url=None, openapi_url=None)

@app.middleware("http")
async def headers(request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Referrer-Policy"] = "same-origin"
    response.headers["Content-Security-Policy"] = "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'"
    if request.url.path.startswith("/api/"):
        response.headers["Cache-Control"] = "no-store"
    return response

class Login(BaseModel):
    username: str = Field(min_length=1, max_length=40)
    password: str = Field(min_length=1,max_length=256)

class Student(Login):
    username: str = Field(pattern=r"^[a-zA-Z0-9_.-]{3,40}$")
    password: str = Field(min_length=12,max_length=256)
    display_name: str = Field(min_length=1,max_length=80)

class Change(BaseModel):
    active: bool | None = None
    password: str | None = Field(default=None,min_length=12,max_length=256)

class Progress(BaseModel):
    visited: bool = False
    completed: bool | None = None
    bookmarked: bool | None = None
    notes: str | None = Field(default=None,max_length=12000)

class Preference(BaseModel):
    language: Literal["en","hi"]

def profile(user):
    return {key:user[key] for key in ("id","username","display_name","role","language")}

def identity(request: Request):
    token = request.cookies.get(COOKIE, "")
    with database() as db:
        user = db.execute("""SELECT u.*,s.csrf FROM sessions s JOIN users u ON u.id=s.user_id
          WHERE s.token=? AND s.expires>? AND u.active=1""", (token_hash(token),int(time.time()))).fetchone()
    if user is None:
        raise HTTPException(401,"Please sign in.")
    if request.method not in ("GET","HEAD") and not secrets.compare_digest(
        request.headers.get("x-csrf-token","").encode(), user["csrf"].encode()
    ):
        raise HTTPException(403,"Invalid security token.")
    return user

def administrator(user=Depends(identity)):
    if user["role"] != "admin":
        raise HTTPException(403,"Administrator access required.")
    return user

@app.post("/api/login")
def login(body: Login, request: Request, response: Response):
    # Require a custom header to prevent cross-origin form logins.
    if request.headers.get("x-adda-login") != "1":
        raise HTTPException(403,"Invalid login request.")
    now = int(time.time())
    address = request.client.host if request.client else "unknown"
    scopes = [(f"ip:{address}",30), (f"user:{body.username.lower()}",8)]
    with database() as db:
        db.execute("DELETE FROM login_attempts WHERE expires<=?", (now,))
        for scope, limit in scopes:
            row = db.execute("SELECT attempts FROM login_attempts WHERE scope=?", (scope,)).fetchone()
            if row and row[0]>=limit:
                raise HTTPException(429,"Too many attempts. Try again in 10 minutes.")
        for scope, _ in scopes:
            db.execute("""INSERT INTO login_attempts VALUES (?,1,?) ON CONFLICT(scope)
              DO UPDATE SET attempts=attempts+1""", (scope,now+600))
        user = db.execute("SELECT * FROM users WHERE username=?", (body.username,)).fetchone()
    correct = verify_password(body.password,user["password_hash"] if user else DUMMY)
    if not correct or not user or not user["active"]:
        raise HTTPException(401,"Username or password is incorrect.")
    token, csrf = secrets.token_urlsafe(32), secrets.token_urlsafe(32)
    with database() as db:
        db.execute("BEGIN IMMEDIATE")
        current = db.execute("SELECT * FROM users WHERE id=?", (user["id"],)).fetchone()
        if not current["active"] or current["password_hash"]!=user["password_hash"]:
            raise HTTPException(401,"Username or password is incorrect.")
        db.execute("DELETE FROM sessions WHERE expires<=? OR token=?", (now,token_hash(request.cookies.get(COOKIE,""))))
        db.execute("DELETE FROM login_attempts WHERE scope=?", (scopes[1][0],))
        db.execute("UPDATE login_attempts SET attempts=MAX(0,attempts-1) WHERE scope=?", (scopes[0][0],))
        db.execute("INSERT INTO sessions VALUES (?,?,?,?)", (token_hash(token),user["id"],csrf,now+LIFETIME))
    response.set_cookie(COOKIE,token,max_age=LIFETIME,httponly=True,samesite="strict",
                        secure=os.getenv("ADDA_SECURE_COOKIE")=="1")
    return {"user":profile(current),"csrf":csrf}

@app.get("/api/me")
def me(user=Depends(identity)):
    return {"user":profile(user),"csrf":user["csrf"]}

@app.post("/api/logout")
def logout(request: Request,response: Response,user=Depends(identity)):
    with database() as db:
        db.execute("DELETE FROM sessions WHERE token=?", (token_hash(request.cookies[COOKIE]),))
    response.delete_cookie(COOKIE)
    return {"ok":True}

@app.get("/api/guide")
def guide(user=Depends(identity)):
    path = ROOT / "backend/content.generated.json"
    if not path.is_file():
        raise HTTPException(503,"Learning material needs to be built.")
    return FileResponse(path,media_type="application/json")


@app.get("/api/progress")
def progress(user=Depends(identity)):
    with database() as db:
        records = db.execute("SELECT * FROM progress WHERE user_id=?", (user["id"],)).fetchall()
        visits = db.execute("SELECT skill,visited_at FROM visits WHERE user_id=? ORDER BY id DESC LIMIT 50", (user["id"],)).fetchall()
    return {"records":{r["skill"]:{k:r[k] for k in ("completed","bookmarked","notes","visited_at")} for r in records},
            "visits":[dict(v) for v in visits]}

@app.patch("/api/progress/{skill}")
def update_progress(skill: str, body: Progress, user=Depends(identity)):
    if skill not in SKILLS:
        raise HTTPException(404,"Skill not found.")
    with database() as db:
        db.execute("INSERT OR IGNORE INTO progress(user_id,skill) VALUES (?,?)", (user["id"],skill))
        fields = body.model_dump(exclude_none=True,exclude={"visited"})
        if body.visited:
            stamp = datetime.now(timezone.utc).isoformat()
            fields["visited_at"] = stamp
            db.execute("INSERT INTO visits(user_id,skill,visited_at) VALUES (?,?,?)", (user["id"],skill,stamp))
        for key,value in fields.items():
            db.execute(f"UPDATE progress SET {key}=? WHERE user_id=? AND skill=?", (value,user["id"],skill))
    return progress(user)

@app.patch("/api/preferences")
def preferences(body: Preference,user=Depends(identity)):
    with database() as db:
        db.execute("UPDATE users SET language=? WHERE id=?", (body.language,user["id"]))
    return {"language":body.language}

@app.get("/api/admin/users")
def users(admin=Depends(administrator)):
    with database() as db:
        rows = db.execute("SELECT id,username,display_name,role,active FROM users ORDER BY username").fetchall()
        versions = db.execute("SELECT count(*) FROM schema_migrations").fetchone()[0]
    return {"users":[dict(row) for row in rows],"migrations":versions}

@app.post("/api/admin/users",status_code=201)
def create_user(body: Student,admin=Depends(administrator)):
    try:
        with database() as db:
            db.execute("INSERT INTO users(username,password_hash,display_name,role) VALUES (?,?,?,'student')",
                       (body.username,password_hash(body.password),body.display_name))
    except sqlite3.IntegrityError as error:
        raise HTTPException(409,"Username already exists.") from error
    return {"ok":True}

@app.patch("/api/admin/users/{user_id}")
def change_user(user_id: int,body: Change,admin=Depends(administrator)):
    encoded = password_hash(body.password) if body.password is not None else None
    with database() as db:
        db.execute("BEGIN IMMEDIATE")
        target = db.execute("SELECT role FROM users WHERE id=?", (user_id,)).fetchone()
        if not target or target["role"]!="student":
            raise HTTPException(404,"Student not found.")
        if encoded is not None:
            db.execute("UPDATE users SET password_hash=? WHERE id=?", (encoded,user_id))
        if body.active is not None:
            db.execute("UPDATE users SET active=? WHERE id=?", (body.active,user_id))
        if encoded is not None or body.active is False:
            db.execute("DELETE FROM sessions WHERE user_id=?", (user_id,))
    return {"ok":True}

app.include_router(assessment.router(identity))

if (ROOT / "dist").is_dir():
    # Windows registry associations can override Python's default MIME types.
    mimetypes.add_type("text/javascript", ".js")
    mimetypes.add_type("text/css", ".css")
    app.mount("/", StaticFiles(directory=ROOT/"dist",html=True),name="frontend")
