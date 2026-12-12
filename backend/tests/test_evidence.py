from conftest import alert, authorization, log


def test_provenance_groups_only_declared_observations(client):
    primary = log(client, "identity", "123", "forwarder A")
    copy = log(client, "identity", "123", "forwarder B")
    network = log(client, "network", "123")
    unknown = log(client)
    second = alert(client, copy)
    first = alert(client, primary, [unknown, network, network], metadata={"rule": "login"})
    path = f"/api/v1/alerts/{first}"
    assert client.get(path).json()["metadata"] == {"rule": "login"}
    groups = client.get(path + "/evidence").json()
    assert [row["id"] for row in groups[0]["records"]] == [primary, copy]
    assert groups[0]["records"][1]["findings"][0]["id"] == second
    assert [group["source"] for group in groups] == ["identity", "network", None]
    client.headers.update(authorization(2))
    alien = log(client, "identity", "123")
    assert client.get(path + "/evidence").status_code == 404
    client.headers.update(authorization(1))
    assert len(client.get(path + "/evidence").json()[0]["records"]) == 2
    assert client.post("/api/v1/alerts", json={
        "log_id": primary, "severity": "low", "title": "test", "alert_type": "test",
        "description": "test", "anomaly_score": 0, "supporting_log_ids": [alien]
    }).status_code == 404


def test_legacy_log_is_visible_as_unknown(client):
    first = alert(client, log(client))
    group, = client.get(f"/api/v1/alerts/{first}/evidence").json()
    assert group["event_id"] is None and group["source"] is None
