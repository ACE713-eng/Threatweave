import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.dependencies import get_db
from app.core.security import create_access_token
from app.db.base import Base
from app.main import app


@pytest.fixture
def client():
    engine = create_engine("sqlite://", poolclass=StaticPool, connect_args={"check_same_thread": False})
    Base.metadata.create_all(engine)
    sessions = sessionmaker(bind=engine)

    def database():
        with sessions() as db:
            yield db

    app.dependency_overrides[get_db] = database
    api = TestClient(app)
    api.headers.update(authorization(1))
    try:
        yield api
    finally:
        api.close()
        app.dependency_overrides.pop(get_db)
        engine.dispose()


def authorization(user_id):
    return {"Authorization": "Bearer " + create_access_token({"sub": str(user_id)})}


def log(client, source=None, event_id=None, collector=None, **fields):
    body = dict(source_ip="192.0.2.1", event_type="login", resource="host", action="login",
                timestamp="2026-01-01T12:05:00")
    body.update(fields)
    if source:
        body["origin"] = dict(source=source, event_id=event_id, collector=collector)
    response = client.post("/api/v1/logs", json=body)
    assert response.status_code == 200, response.text
    return response.json()["id"]


def alert(client, log_id, supporting=(), **fields):
    body = dict(log_id=log_id, severity="high", title="Check login", alert_type="login",
                description="Unusual login", anomaly_score=0.8, supporting_log_ids=list(supporting))
    body.update(fields)
    response = client.post("/api/v1/alerts", json=body)
    assert response.status_code == 200, response.text
    return response.json()["id"]
