import os
import subprocess
from unittest.mock import patch

import pytest

from start_local import configure_database


def test_explicit_database_wins(monkeypatch, tmp_path):
    monkeypatch.setenv("DATABASE_URL", "sqlite://")
    configure_database(tmp_path)
    assert os.environ["DATABASE_URL"] == "sqlite://"


def test_preview_without_cluster(monkeypatch, tmp_path):
    monkeypatch.delenv("DATABASE_URL", raising=False)
    configure_database(tmp_path)
    assert os.environ["DATABASE_URL"] == "sqlite:///" + (tmp_path / "preview.db").as_posix()


@pytest.mark.parametrize("status", [0, 3])
def test_local_cluster(monkeypatch, tmp_path, status):
    for name in ("DATABASE_URL", "PGPASSFILE", "JWT_SECRET_KEY"):
        monkeypatch.setenv(name, "")
    base = tmp_path / "Postgres16"
    (base / "data").mkdir(parents=True)
    (base / "data" / "PG_VERSION").write_text("16")
    with pytest.raises(SystemExit, match="password file"):
        configure_database(tmp_path)
    (base / "private").mkdir()
    password_file = base / "private" / "app.pgpass"
    password_file.touch()
    (base / "private" / "jwt.key").write_text("test-key")
    with patch("start_local.subprocess.run", return_value=subprocess.CompletedProcess([], status)) as run:
        configure_database(tmp_path)
        assert run.call_count == (2 if status == 3 else 1)
        if status == 3:
            assert run.call_args.args[0][-2:] == ["start", "-w"]
    assert os.environ["PGPASSFILE"] == str(password_file)
    assert os.environ["DATABASE_URL"] == "postgresql://threatweave_app@127.0.0.1:5432/threatweave_dev"
    assert os.environ["JWT_SECRET_KEY"] == "test-key"
