from conftest import alert, authorization, log


def test_rank_scope_and_read_only_lookup(client):
    case = alert(client, log(client, "identity", "1"))
    flow = log(client, "network", "7", "first")
    forwarded = log(client, "network", "7", "second")
    other = alert(client, log(client, "identity", "2"), [flow])
    before = log(client, "network", "0", timestamp="2026-01-01T11:59:59")
    log(client, "network", "8", timestamp="2026-01-01T12:15:00")
    alert(client, before)
    log(client, "endpoint", "10", source_ip="192.0.2.2")
    client.headers.update(authorization(2))
    alien = log(client, "network", "7")
    alert(client, alien)
    log(client, "private", "99")
    client.headers.update(authorization(1))
    path = f"/api/v1/alerts/{case}/evidence-checks"
    suggested = client.get(path).json()
    assert suggested["checks"] == [{"source": "endpoint", "alert_ids": [case, other]},
                                   {"source": "network", "alert_ids": [case]}]
    assert suggested["scope"]["end"] == "2026-01-01T12:15:00"
    evidence = client.get(f"/api/v1/alerts/{case}/evidence").json()
    lookup = client.get(path + "/run", params={"source": "network"}).json()
    assert lookup["status"] == "complete" and lookup["alert_ids"] == [case]
    group, = lookup["observations"]
    assert [row["id"] for row in group["records"]] == [flow, forwarded]
    assert client.get(f"/api/v1/alerts/{case}/evidence").json() == evidence
    shared = client.get(path + "/run", params={"source": "endpoint"}).json()
    assert shared["status"] == "complete" and shared["observations"] == []
    assert shared["alert_ids"] == [case, other]
    assert client.get(path + "/run", params={"source": "private"}).json()["status"] == "source_unavailable"
    assert client.get(path + "/run", params={"source": "identity"}).status_code == 409
    client.headers.update(authorization(2))
    assert client.get(path).status_code == 404


def test_closed_missing_time_and_result_limit(client):
    path = "/api/v1/alerts/{}/evidence-checks"
    case = alert(client, log(client, "auth", "first"))
    for i in range(51):
        log(client, "network", str(i))
    data = client.get(path.format(case) + "/run", params={"source": "network"}).json()
    assert data["truncated"] and len(data["observations"]) == 50
    for closed in (alert(client, log(client, timestamp=None)), case):
        if closed == case:
            client.patch(f"/api/v1/alerts/{case}/resolve")
        assert client.get(path.format(closed)).json() == {"scope": None, "checks": []}
        assert client.get(path.format(closed) + "/run", params={"source": "network"}).status_code == 409
