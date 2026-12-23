"""Coordinate local server starts and shutdowns without trusting PID files."""
import errno
import os
from contextlib import contextmanager
from uuid import UUID, uuid4

import uvicorn


class ServerRunning(Exception):
    """Another launcher owns the server lock."""


@contextmanager
def server_lock(directory):
    directory.mkdir(parents=True, exist_ok=True)
    # Keep this file in place. The OS releases its lock even after a crash.
    with (directory / "server.lock").open("a+b") as handle:
        try:
            if os.name == "nt":
                import msvcrt

                msvcrt.locking(handle.fileno(), msvcrt.LK_NBLCK, 1)
            else:
                import fcntl

                fcntl.flock(handle, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except OSError as exc:
            if exc.errno in (errno.EACCES, errno.EAGAIN):
                raise ServerRunning from exc
            raise
        yield


def serve_with_lock(config, directory):
    try:
        with server_lock(directory):
            token = uuid4().hex
            state = directory / "server.run"
            staging = directory / f"{token}.run"
            stop_request = directory / f"{token}.stop"
            server = uvicorn.Server(config)

            async def check_stop_request():
                if stop_request.is_file():
                    server.should_exit = True

            config.callback_notify = check_stop_request
            config.timeout_notify = 1
            try:
                staging.write_text(token, encoding="ascii")
                staging.replace(state)
                server.run()
            finally:
                state.unlink(missing_ok=True)
                staging.unlink(missing_ok=True)
                stop_request.unlink(missing_ok=True)
    except ServerRunning:
        raise SystemExit(
            "Adda is already running from this folder. Open the existing site or run scripts\\stop.cmd."
        ) from None


def request_stop(directory):
    try:
        with server_lock(directory):
            print("No active Adda launcher. If an older server is open, press Ctrl+C in its terminal.")
            return
    except ServerRunning:
        pass

    try:
        token = UUID(hex=(directory / "server.run").read_text(encoding="ascii")).hex
    except (OSError, ValueError):
        raise SystemExit("Server state is unavailable. Press Ctrl+C in the Adda terminal to stop it.") from None

    (directory / f"{token}.stop").touch()
    print("Shutdown requested. Wait for the Adda server window to finish before restarting.")
