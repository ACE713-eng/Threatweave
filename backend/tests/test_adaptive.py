from datetime import datetime, timezone

import pytest

from conftest import alert, authorization, log


def checks(case):
    return f"/api/v1/alerts/{case}/evidence-checks"


def ranked(client, case):
    response = client.get(checks(case), params={"ranking": "adaptive"})
    assert response.status_code == 200, response.text
    return response.json()


def lookup(client, case, source):
    return client.get(checks(case) + "/run", params={"source": source}).json()


def rate(client, case, receipt, useful):
    return client.put(checks(case) + "/feedback", json={"useful": useful, "receipt": receipt})


def test_learning_reorders_similar_checks_and_keeps_coverage_order(client):
    event = log(client, "login", "1")
    first = alert(client, event)
    next_case = alert(client, event)
    log(client, "endpoint", "1", source_ip="192.0.2.2")
    log(client, "network", "1")
    baseline = client.get(checks(first)).json()
    assert ranked(client, first)["ranking"] == "cold_start"
    assert [row["source"] for row in baseline["checks"]] == ["endpoint", "network"]

    empty = lookup(client, first, "endpoint")
    assert empty["observations"] == []
    for _ in range(2):
        assert rate(client, first, empty["receipt"], False).status_code == 200
    assert rate(client, first, empty["receipt"], True).status_code == 409
    assert lookup(client, first, "endpoint")["useful"] is False
    assert rate(client, first, lookup(client, first, "network")["receipt"], True).status_code == 200
    result = ranked(client, next_case)
    assert result["ranking"] == "adaptive"
    network, endpoint = result["checks"]
    assert network["source"] == "network" and network["estimate"]["usefulness"] == pytest.approx(2/3)
    assert network["estimate"]["mean_records"] == 1
    assert endpoint["estimate"]["ratings"] == 1 and endpoint["estimate"]["mean_records"] == 0
    assert client.get(checks(first)).json() == baseline
    assert ranked(client, alert(client, event, alert_type="other"))["ranking"] == "cold_start"


def test_receipt_binding_and_analyst_isolation(client):
    first = alert(client, log(client, "auth"))
    log(client, "network")
    receipt = lookup(client, first, "network")["receipt"]
    other = alert(client, log(client, "auth"))
    assert rate(client, other, receipt, True).status_code == 400
    assert rate(client, first, "invalid", True).status_code == 400
    assert "receipt" not in lookup(client, first, "missing")
    assert client.get(checks(first), headers={"Authorization": "Bearer " + receipt}).status_code == 401
    assert rate(client, first, receipt, True).status_code == 200
    client.headers.update(authorization(2))
    assert rate(client, first, receipt, True).status_code == 404
    second = alert(client, log(client, "auth"))
    log(client, "network")
    assert ranked(client, second)["ranking"] == "cold_start"


def test_quality_and_urgency_are_measured_from_linked_cases(client):
    now = datetime.now(timezone.utc).isoformat()
    case = alert(client, log(client, "identity", timestamp=now), severity="low")
    other = log(client, "gateway", "abc", timestamp=now)
    alert(client, other, severity="critical")
    log(client, "network", "copy", timestamp=now)
    log(client, "network", "copy", timestamp=now)
    assert rate(client, case, lookup(client, case, "network")["receipt"], True).is_success
    estimates = {item["source"]: item["estimate"] for item in ranked(client, case)["checks"]}
    assert estimates["network"]["quality"] == pytest.approx(0.5)
    assert estimates["network"]["urgency"] == 5
    assert estimates["gateway"]["urgency"] == 1
    assert estimates["network"]["value"] == pytest.approx((2/3) * 0.5 * 5 / 1.2)
