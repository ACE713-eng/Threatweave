"""Compare open alerts in an explicit, read-only evidence review queue."""
from collections import defaultdict

from sqlalchemy.orm import aliased

from app.models import Alert, Log, LogOrigin
from app.services.evidence import evidence_links, owned_alert


SEVERITY = {"critical": 4, "high": 3, "medium": 2, "low": 1}


def open_evidence(db, user_id):
    primary = aliased(Log)
    links = evidence_links()
    return db.query(Alert, Log.id, LogOrigin.source, LogOrigin.event_id).select_from(Alert).join(
        primary, primary.id == Alert.log_id
    ).join(links, links.c.alert_id == Alert.id).join(Log, Log.id == links.c.log_id).outerjoin(
        LogOrigin, LogOrigin.log_id == Log.id
    ).filter(Alert.is_resolved.is_(False), primary.user_id == user_id, Log.user_id == user_id)


def source_dependence(db, alert_id, user_id):
    target = owned_alert(db, alert_id, user_id)
    if target.is_resolved:
        return {"baseline_rank": None, "reason": "resolved", "scenarios": []}

    alerts = {}
    sources = defaultdict(set)
    observations = defaultdict(set)
    for alert, log_id, source, event_id in open_evidence(db, user_id):
        alerts[alert.id] = alert
        if source:
            sources[alert.id].add(source)
        key = (source, event_id) if event_id else (source, log_id)
        observations[alert.id].add(key)

    def rank(excluded=None):
        def priority(item):
            available = len(sources[item.id]) - int(excluded in sources[item.id])
            return (SEVERITY.get(item.severity, 0), available, item.anomaly_score or 0, -item.id)

        target_priority = priority(target)
        return 1 + sum(priority(other) > target_priority for other in alerts.values())

    scenarios = []
    for source in sorted(sources[alert_id]):
        lost = sum(origin == source for origin, _ in observations[alert_id])
        scenarios.append({"source": source, "rank": rank(source), "removed_observations": lost,
                          "remaining_observations": len(observations[alert_id]) - lost})
    return {"baseline_rank": rank(), "queue_size": len(alerts), "scenarios": scenarios,
            "unknown_source_records": sum(s is None for s, _ in observations[alert_id])}
