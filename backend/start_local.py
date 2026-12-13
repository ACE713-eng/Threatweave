"""Start the local API with a Gemini key supplied in the terminal."""

import getpass
import os
from pathlib import Path
import secrets
import sys
import warnings

import uvicorn


def main():
    if not os.environ.get("GEMINI_API_KEY", "").strip():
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
    os.environ.setdefault("DATABASE_URL", "sqlite:///" + (local / "preview.db").as_posix())
    os.environ.setdefault("JWT_SECRET_KEY", secrets.token_urlsafe(48))
    uvicorn.run("app.main:app", host="127.0.0.1", port=8000)


if __name__ == "__main__":
    main()
