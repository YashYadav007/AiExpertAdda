import hashlib
import hmac
import os
import secrets
import sqlite3
from contextlib import contextmanager
from pathlib import Path
from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parents[1]
load_dotenv(ROOT / ".env")

def db_path():
    return ROOT / os.getenv("ADDA_DB", "data/adda.sqlite3")

@contextmanager
def database(path=None, *, uri=False):
    connection = sqlite3.connect(path or db_path(), timeout=15, uri=uri)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys=ON")
    try:
        with connection:
            yield connection
    finally:
        connection.close()

def migrate():
    db_path().parent.mkdir(parents=True, exist_ok=True)
    with database() as db:
        db.execute("PRAGMA journal_mode=WAL")
        db.execute("BEGIN IMMEDIATE")
        db.execute("CREATE TABLE IF NOT EXISTS schema_migrations(version TEXT PRIMARY KEY)")
        applied = {row[0] for row in db.execute("SELECT version FROM schema_migrations")}
        for file in sorted((ROOT / "backend/migrations").glob("*.sql")):
            if file.name in applied:
                continue
            statement = ""
            for line in file.read_text(encoding="utf-8").splitlines(keepends=True):
                statement += line
                if sqlite3.complete_statement(statement):
                    db.execute(statement)
                    statement = ""
            if statement.strip():
                raise ValueError(f"Incomplete migration {file.name}")
            db.execute("INSERT INTO schema_migrations VALUES (?)", (file.name,))

def password_hash(password, salt=None):
    salt = salt or secrets.token_hex(16)
    digest = hashlib.scrypt(password.encode(), salt=bytes.fromhex(salt), n=2**15, r=8, p=1, maxmem=64*1024**2)
    return f"{salt}:{digest.hex()}"

def verify_password(password, encoded):
    return hmac.compare_digest(password_hash(password, encoded.split(":")[0]), encoded)

def token_hash(token):
    return hashlib.sha256(token.encode()).hexdigest()
