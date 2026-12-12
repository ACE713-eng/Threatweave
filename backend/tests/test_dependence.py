from conftest import alert, authorization, log


def test_queue_wide_removal_preserves_severity_and_deduplicates_copies(client):
    identity = log(client, "identity", "1")
    duplicate = log(client, "identity", "1")
    network = log(client, "network", "1")
    rival = alert(client, identity, anomaly_score=0.9)
    target = alert(client, identity, [duplicate, network], anomaly_score=0.5)
    critical = alert(client, network, severity="critical")
    client.headers.update(authorization(2))
    foreign = alert(client, log(client), severity="critical")
    client.headers.update(authorization(1))
    path = f"/api/v1/alerts/{target}/source-dependence"
    result = client.get(path).json()
    assert (result["baseline_rank"], result["queue_size"]) == (2, 3)
    assert result["scenarios"][1] == {"source": "network", "rank": 3,
                                      "removed_observations": 1, "remaining_observations": 1}
    assert client.get(f"/api/v1/alerts/{foreign}/source-dependence").status_code == 404
    one = client.get(f"/api/v1/alerts/{critical}/source-dependence").json()["scenarios"][0]
    assert (one["rank"], one["remaining_observations"]) == (1, 0)
    assert client.patch(f"/api/v1/alerts/{rival}/resolve").status_code == 200
    assert client.get(path).json()["queue_size"] == 2
    assert client.get(f"/api/v1/alerts/{rival}/source-dependence").json()["baseline_rank"] is None


def test_unknown_sources_and_ties(client):
    first = alert(client, log(client))
    second = alert(client, log(client))
    for case, rank in [(first, 1), (second, 2)]:
        data = client.get(f"/api/v1/alerts/{case}/source-dependence").json()
        assert (data["baseline_rank"], data["unknown_source_records"], data["scenarios"]) == (rank, 1, [])
