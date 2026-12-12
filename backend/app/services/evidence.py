"""Resolve records only by their declared origin, within the submitting user's logs."""
from collections import defaultdict

from fastapi import HTTPException
from sqlalchemy import select, tuple_, union
from sqlalchemy.orm import joinedload

from app.models import Alert, AlertEvidence, Log, LogOrigin


def owned_alert(db, alert_id, user_id):
    alert = db.query(Alert).join(Log, Alert.log_id == Log.id).filter(
        Alert.id == alert_id, Log.user_id == user_id
    ).one_or_none()
    if alert is None:
        raise HTTPException(404, "Alert not found")
    return alert


def evidence_links():
    return union(
        select(Alert.id.label("alert_id"), Alert.log_id.label("log_id")),
        select(AlertEvidence.alert_id, AlertEvidence.log_id),
    ).subquery()


def observation_key(log):
    if log.origin and log.origin.event_id:
        return (log.origin.source, log.origin.event_id)
    return (None, log.id)


def record_details(log):
    return {
        "id": log.id, "event_type": log.event_type, "action": log.action,
        "resource": log.resource, "result": log.result, "source_ip": log.source_ip,
        "timestamp": log.timestamp, "collector": log.origin.collector if log.origin else None,
    }


def alert_evidence(db, alert_id, user_id):
    owned_alert(db, alert_id, user_id)
    links = evidence_links()
    logs = db.query(Log).options(joinedload(Log.origin)).filter(Log.user_id == user_id)
    linked = logs.join(links, links.c.log_id == Log.id).filter(links.c.alert_id == alert_id).all()
    records = {log.id: log for log in linked}
    keys = {observation_key(log) for log in linked if log.origin and log.origin.event_id}
    if keys:
        copies = logs.join(LogOrigin).filter(tuple_(LogOrigin.source, LogOrigin.event_id).in_(keys))
        records.update((log.id, log) for log in copies)

    findings = defaultdict(list)
    related = db.query(links.c.log_id, Alert.id, Alert.title).select_from(links).join(
        Alert, Alert.id == links.c.alert_id
    ).join(Log, Alert.log_id == Log.id).filter(Log.user_id == user_id, links.c.log_id.in_(records))
    for log_id, finding_id, title in related.order_by(Alert.id):
        findings[log_id].append({"id": finding_id, "title": title})

    groups = {}
    for log in sorted(records.values(), key=lambda row: row.id):
        group = groups.setdefault(observation_key(log), {
            "source": log.origin.source if log.origin else None,
            "event_id": log.origin.event_id if log.origin else None,
            "records": [],
        })
        group["records"].append({**record_details(log), "findings": findings[log.id]})
    return list(groups.values())
