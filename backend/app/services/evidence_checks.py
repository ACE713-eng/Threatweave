"""Recommend and execute bounded lookups against already ingested records."""
from collections import defaultdict
from datetime import timedelta

from fastapi import HTTPException
from sqlalchemy.orm import joinedload

from app.models import Alert, CheckFeedback, Log, LogOrigin
from app.services.adaptive_checks import adaptive_order, lookup_receipt
from app.services.evidence import evidence_links, observation_key, owned_alert, record_details

WINDOW_MINUTES = 15
RECORD_LIMIT = 50


def check_scope(db, alert_id, user_id):
    alert = owned_alert(db, alert_id, user_id)
    anchor = db.get(Log, alert.log_id)
    if alert.is_resolved or not anchor.timestamp or not anchor.source_ip:
        return None
    start = anchor.timestamp.replace(
        minute=anchor.timestamp.minute // WINDOW_MINUTES * WINDOW_MINUTES, second=0, microsecond=0
    )
    end = start + timedelta(minutes=WINDOW_MINUTES)
    return {"source_ip": anchor.source_ip, "start": start, "end": end}


def scope_filter(scope):
    return (Log.source_ip == scope["source_ip"], Log.timestamp >= scope["start"],
            Log.timestamp < scope["end"])


def coverage(db, user_id, scope):
    """Only cases whose primary record shares the exact lookup scope are eligible."""
    cases = db.query(Alert.id).join(Log, Alert.log_id == Log.id).filter(
        Alert.is_resolved.is_(False), Log.user_id == user_id, *scope_filter(scope)
    ).subquery()
    links = evidence_links()
    rows = db.query(cases.c.id, LogOrigin.source).select_from(cases).join(
        links, links.c.alert_id == cases.c.id
    ).join(Log, Log.id == links.c.log_id).outerjoin(LogOrigin).filter(Log.user_id == user_id)
    sources_by_case = defaultdict(set)
    for case_id, source in rows:
        sources_by_case[case_id].add(source)
    return sources_by_case


def source_catalog(db, user_id):
    return db.query(LogOrigin.source).join(Log, Log.id == LogOrigin.log_id).filter(Log.user_id == user_id)


def recommend(db, alert_id, user_id, ranking="coverage"):
    scope = check_scope(db, alert_id, user_id)
    if scope is None:
        return {"scope": None, "checks": []}
    sources_by_case = coverage(db, user_id, scope)
    checks = []
    for (source,) in source_catalog(db, user_id).distinct():
        if source in sources_by_case[alert_id]:
            continue
        cases = sorted(case for case, known in sources_by_case.items() if source not in known)
        checks.append({"source": source, "alert_ids": cases})
    checks.sort(key=lambda check: (-len(check["alert_ids"]), check["source"]))
    result = {"scope": scope, "checks": checks}
    if ranking == "adaptive":
        result["ranking"] = adaptive_order(db, user_id, db.get(Alert, alert_id), checks)
    return result


def run_check(db, alert_id, user_id, source):
    scope = check_scope(db, alert_id, user_id)
    if scope is None:
        raise HTTPException(409, "Check requires an open alert with an event time and source IP")
    if source_catalog(db, user_id).filter(LogOrigin.source == source).first() is None:
        return {"status": "source_unavailable", "scope": scope, "alert_ids": [], "observations": [],
                "truncated": False}
    cases = coverage(db, user_id, scope)
    if source in cases[alert_id]:
        raise HTTPException(409, "This source is already linked to the alert")
    # Fetch the scoped archive records once, irrespective of how many cases share the check.
    rows = db.query(Log).join(LogOrigin).options(joinedload(Log.origin)).filter(
        Log.user_id == user_id, LogOrigin.source == source, *scope_filter(scope)
    ).order_by(Log.timestamp, Log.id).limit(RECORD_LIMIT + 1).all()
    groups = {}
    for log in rows[:RECORD_LIMIT]:
        group = groups.setdefault(observation_key(log), {"event_id": log.origin.event_id, "records": []})
        group["records"].append(record_details(log))
    rating = db.get(CheckFeedback, (alert_id, source))
    receipt = None if rating else lookup_receipt(user_id, alert_id, source, min(len(rows), RECORD_LIMIT))
    return {"status": "complete", "scope": scope, "receipt": receipt,
            "useful": rating.useful if rating else None,
            "alert_ids": sorted(case for case, known in cases.items() if source not in known),
            "observations": list(groups.values()), "truncated": len(rows) > RECORD_LIMIT}
