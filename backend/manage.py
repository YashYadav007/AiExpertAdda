import argparse
import getpass
import os
import re
import secrets
import sqlite3
from datetime import datetime, timezone
from pathlib import Path

import uvicorn
from .server_control import request_stop, serve_with_lock
from .storage import ROOT, database, db_path, migrate, password_hash

def create_admin(username, name):
    if not re.fullmatch(r"[A-Za-z0-9_.-]{3,40}", username) or not 1 <= len(name.strip()) <= 80:
        raise SystemExit("Use a 3–40 character username and a display name of up to 80 characters.")
    password = getpass.getpass("Administrator password (12 or more characters): ")
    if not 12 <= len(password) <= 256 or password != getpass.getpass("Confirm password: "):
        raise SystemExit("Passwords must match and contain 12–256 characters.")
    migrate()
    with database() as db:
        try:
            db.execute("INSERT INTO users(username,password_hash,display_name,role) VALUES (?,?,?,'admin')",
                       (username,password_hash(password),name.strip()))
        except sqlite3.IntegrityError as error:
            raise SystemExit("That username is already taken.") from error
    print(f"Administrator {username} created.")

def copy_database(source, destination, revoke=False):
    source, destination = Path(source).resolve(), Path(destination).resolve()
    if not source.is_file() or source == destination or destination.exists():
        raise ValueError("Use an existing source database and a new destination path.")
    destination.parent.mkdir(parents=True,exist_ok=True)
    temporary = destination.with_name(destination.name+"."+secrets.token_hex(8)+".partial")
    try:
        with database(f"{source.as_uri()}?mode=ro",uri=True) as origin, database(temporary) as target:
            origin.backup(target)
            if target.execute("PRAGMA integrity_check").fetchone()[0]!="ok":
                raise ValueError("SQLite integrity check failed.")
            if revoke:
                target.execute("DELETE FROM sessions")
                target.execute("DELETE FROM login_attempts")
        # Hard-link publication is atomic and fails if another process already used the target name.
        os.link(temporary,destination)
    finally:
        temporary.unlink(missing_ok=True)
    return destination

def serve():
    if not (ROOT/"dist/index.html").is_file():
        raise SystemExit("Run scripts\\setup.cmd before starting the service.")
    host=os.getenv("ADDA_HOST","127.0.0.1")
    cert=os.getenv("ADDA_TLS_CERT") or None
    key=os.getenv("ADDA_TLS_KEY") or None
    if bool(cert)!=bool(key) or (host not in ("127.0.0.1","::1","localhost")
                                and not (cert and key and os.getenv("ADDA_SECURE_COOKIE")=="1")):
        raise SystemExit("Network hosting requires an approved TLS certificate, key and ADDA_SECURE_COOKIE=1.")
    port=int(os.getenv("ADDA_PORT","3000"))
    config = uvicorn.Config(
        "backend.main:app", host=host, port=port, ssl_certfile=cert,
        ssl_keyfile=key, proxy_headers=False,
    )
    serve_with_lock(config, ROOT / "data")

def main():
    parser=argparse.ArgumentParser()
    commands=parser.add_subparsers(dest="command",required=True)
    admin=commands.add_parser("create-admin")
    admin.add_argument("username")
    admin.add_argument("name")
    commands.add_parser("migrate")
    commands.add_parser("serve")
    commands.add_parser("stop")
    backup=commands.add_parser("backup")
    backup.add_argument("destination",nargs="?")
    restore=commands.add_parser("restore")
    restore.add_argument("source")
    restore.add_argument("destination")
    args=parser.parse_args()
    if args.command=="create-admin":
        create_admin(args.username,args.name)
    elif args.command=="migrate":
        migrate()
    elif args.command=="serve":
        serve()
    elif args.command=="stop":
        request_stop(ROOT / "data")
    elif args.command=="backup":
        stamp=datetime.now(timezone.utc).strftime("%Y%m%d-%H%M%S-%f")
        print(copy_database(db_path(),args.destination or ROOT/"backups"/f"adda-{stamp}.sqlite3"))
    else:
        print(copy_database(args.source,args.destination,revoke=True))

if __name__=="__main__":
    main()
