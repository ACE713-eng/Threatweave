"""Run the local API. An explicitly configured DATABASE_URL always takes priority."""

import argparse
import getpass
import os
from pathlib import Path
import secrets
import subprocess
import sys
import warnings

import uvicorn


def configure_database(local):
    if os.environ.get("DATABASE_URL"):
        return

    base = local / "Postgres16"
    data = base / "data"
    if not (data / "PG_VERSION").is_file():
        # Keep existing SQLite installations usable on machines without a cluster.
        os.environ["DATABASE_URL"] = "sqlite:///" + (local / "preview.db").as_posix()
        return

    ctl = base / "pgsql" / "bin" / "pg_ctl.exe"
    password_file = base / "private" / "app.pgpass"
    if not password_file.is_file():
        raise SystemExit("The local PostgreSQL password file is missing. Check GUIDE.md.")
    command = [str(ctl), "-D", str(data)]
    status = subprocess.run(command + ["status"], stdout=subprocess.DEVNULL)
    if status.returncode == 3:
        subprocess.run(command + ["-l", str(base / "server.log"), "start", "-w"], check=True)
    else:
        status.check_returncode()
    os.environ["PGPASSFILE"] = str(password_file)
    os.environ["DATABASE_URL"] = "postgresql://threatweave_app@127.0.0.1:5432/threatweave_dev"
    if not os.environ.get("JWT_SECRET_KEY"):
        os.environ["JWT_SECRET_KEY"] = (base / "private" / "jwt.key").read_text().strip()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--gemini", action="store_true", help="Prompt privately for a Gemini API key")
    args = parser.parse_args()
    if args.gemini and not os.environ.get("GEMINI_API_KEY", "").strip():
        if not sys.stdin.isatty():
            raise SystemExit("Run this command in a terminal to enter your key privately.")
        with warnings.catch_warnings():
            warnings.simplefilter("error", getpass.GetPassWarning)
            try:
                key = getpass.getpass("Gemini API key (hidden): ").strip()
            except getpass.GetPassWarning:
                raise SystemExit("Hidden input is unavailable. Use a local terminal.") from None
        if not key:
            raise SystemExit("No API key entered. You can still use the local assistant.")
        os.environ["GEMINI_API_KEY"] = key

    # Keep local logs and the preview database outside the repository.
    local = Path(os.getenv("LOCALAPPDATA") or Path.home()) / "ThreatWeave"
    local.mkdir(parents=True, exist_ok=True)
    os.chdir(local)
    configure_database(local)
    os.environ.setdefault("JWT_SECRET_KEY", secrets.token_urlsafe(48))
    uvicorn.run("app.main:app", host="127.0.0.1", port=8000)


if __name__ == "__main__":
    main()
