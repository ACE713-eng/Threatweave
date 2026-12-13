import json
from unittest.mock import MagicMock

import pytest
from pydantic import SecretStr

from app.api.v1 import guide

URL = "/api/v1/guide"


@pytest.fixture
def provider(monkeypatch):
    guide._recent.clear()
    monkeypatch.setattr(guide.settings, "GEMINI_API_KEY", SecretStr("test-key"))
    connection = MagicMock()
    monkeypatch.setattr(guide, "HTTPSConnection", lambda *a, **kw: connection)
    connection.getresponse.return_value.status = 200
    return connection


def reply(topic):
    return json.dumps({"candidates": [{"content": {"parts": [{"text": topic}]}}]}).encode()


def test_guest_question_only(client, provider):
    client.headers.pop("authorization")
    provider.getresponse.return_value.read.return_value = reply("alerts")
    assert client.get(URL + "/status").json() == {"available": True}
    res = client.post(URL, json={"question": "Where are open alerts?"})
    assert res.json() == {"topic": "alerts"}
    args, kwargs = provider.request.call_args
    assert "test-key" not in args[1] and "test-key" not in kwargs["body"]
    assert kwargs["headers"]["x-goog-api-key"] == "test-key"
    assert json.loads(kwargs["body"])["contents"] == [
        {"role": "user", "parts": [{"text": "Where are open alerts?"}]}
    ]


def test_disabled_and_invalid(client, provider, monkeypatch):
    monkeypatch.setattr(guide.settings, "GEMINI_API_KEY", SecretStr(""))
    assert client.get(URL + "/status").json() == {"available": False}
    assert client.post(URL, json={"question": "help"}).status_code == 503
    for body in [{"question": " "}, {"question": "x"*241}, {"question": "hi", "logs": []}]:
        assert client.post(URL, json=body).status_code == 422
    provider.request.assert_not_called()


def test_untrusted_output_and_outage(client, provider):
    res = provider.getresponse.return_value
    for value in [reply("https://example.org"), b"{}", b"invalid", TimeoutError()]:
        res.read.side_effect = [value]
        assert client.post(URL, json={"question": "help"}).json() == {"topic": "unknown"}


def test_budget(client, provider):
    provider.getresponse.return_value.status = 500
    for _ in range(6):
        assert client.post(URL, json={"question": "help"}).status_code == 200
    assert client.post(URL, json={"question": "help"}).status_code == 429
    assert provider.request.call_count == 6
