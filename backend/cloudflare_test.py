"""Run an isolated temporary demo through a Cloudflare Quick Tunnel."""
import os
import secrets
import shutil
import subprocess
import tempfile
import threading
import time
from pathlib import Path

import uvicorn

from .storage import ROOT, database, migrate, password_hash


def main():
    binary = shutil.which("cloudflared")
    if not binary:
        raise SystemExit("Install with winget install --id Cloudflare.cloudflared -e and reopen Command Prompt.")
    if not (ROOT / "dist/index.html").is_file():
        raise SystemExit("Run scripts\\setup.cmd first.")

    with tempfile.TemporaryDirectory(prefix="adda-demo-") as folder:
        os.environ.update(ADDA_DB=str(Path(folder) / "demo.sqlite3"), ADDA_SECURE_COOKIE="1", ADDA_GEMINI_GRADING="0")
        migrate()
        password = secrets.token_urlsafe(16)
        with database() as db:
            db.execute("INSERT INTO users(username,display_name,password_hash,role) VALUES (?,?,?,?)",
                       ("tester", "Test Learner", password_hash(password), "student"))

        config = uvicorn.Config("backend.main:app", host="127.0.0.1", port=0,
                                proxy_headers=False, access_log=False)
        server = uvicorn.Server(config)
        sock = config.bind_socket()
        port = sock.getsockname()[1]
        worker = threading.Thread(target=server.run, kwargs={"sockets": [sock]})
        tunnel = None
        worker.start()
        try:
            while not server.started:
                if not worker.is_alive():
                    raise SystemExit("Test server failed to start.")
                time.sleep(.1)
            print(f"\nTemporary student login\nUsername: tester\nPassword: {password}\n"
                  "Open the https://...trycloudflare.com URL printed below.\n"
                  "Keep this window open. Ctrl+C stops sharing and deletes test data.\n", flush=True)
            tunnel = subprocess.Popen([binary, "tunnel", "--url", f"http://127.0.0.1:{port}"])
            while worker.is_alive() and tunnel.poll() is None:
                time.sleep(.25)
            if tunnel.poll() != 0:
                raise SystemExit("Tunnel stopped. Check the cloudflared output above.")
        except KeyboardInterrupt:
            print("Stopping test session.")
        finally:
            if tunnel and tunnel.poll() is None:
                tunnel.terminate()
                try:
                    tunnel.wait(timeout=5)
                except subprocess.TimeoutExpired:
                    tunnel.kill()
                    tunnel.wait()
            server.should_exit = True
            worker.join()
            sock.close()


if __name__ == "__main__":
    main()
