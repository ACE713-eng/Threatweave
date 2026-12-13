"""Estimate lookup usefulness from the analyst's previous ratings of this alert type."""
from datetime import datetime, timedelta, timezone

from fastapi import HTTPException
from jose import JWTError, jwt
from sqlalchemy import case, func
from sqlalchemy.exc import IntegrityError

from app.core.config import settings
from app.models import Alert, CheckFeedback
from app.services.evidence import owned_alert
from app.services.reliability import source_history
from app.services.source_dependence import SEVERITY


RECEIPT_AUDIENCE = "evidence-feedback"


def lookup_receipt(user_id, alert_id, source, record_count):
    # Bind the measured review cost to an authenticated, completed lookup.
    return jwt.encode({
        "aud": RECEIPT_AUDIENCE, "user": str(user_id), "alert": alert_id,
        "source": source, "records": record_count,
        "exp": datetime.now(timezone.utc) + timedelta(hours=1),
    }, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM)


def save_feedback(db, user_id, alert_id, receipt, useful):
    owned_alert(db, alert_id, user_id)
    try:
        claims = jwt.decode(receipt, settings.JWT_SECRET_KEY,
                            algorithms=[settings.JWT_ALGORITHM], audience=RECEIPT_AUDIENCE)
    except JWTError as error:
        raise HTTPException(400, "Invalid or expired lookup. Run the check again.") from error
    if (claims.get("aud") != RECEIPT_AUDIENCE or claims.get("user") != str(user_id)
            or claims.get("alert") != alert_id):
        raise HTTPException(400, "Lookup does not match this alert")

    key = (alert_id, claims["source"])
    rating = db.get(CheckFeedback, key)
    if rating is None:
        rating = CheckFeedback(alert_id=alert_id, source=claims["source"], user_id=user_id,
                               record_count=claims["records"], useful=useful)
        db.add(rating)
        try:
            db.commit()
            return {"useful": useful}
        except IntegrityError:
            db.rollback()
            rating = db.get(CheckFeedback, key)
            if rating is None:
                raise
    if rating.useful != useful:
        raise HTTPException(409, "This check already has a different rating")
    return {"useful": rating.useful}


def adaptive_order(db, user_id, target, checks):
    # Beta(1, 1) prior gives an unseen source a neutral usefulness estimate.
    history = db.query(
        CheckFeedback.source, func.count().label("ratings"),
        func.sum(case((CheckFeedback.useful.is_(True), 1), else_=0)).label("positive"),
        func.avg(CheckFeedback.record_count).label("mean_records")
    ).join(Alert, Alert.id == CheckFeedback.alert_id).filter(
        CheckFeedback.user_id == user_id, Alert.alert_type == target.alert_type
    ).group_by(CheckFeedback.source)
    stats = {row.source: row for row in history}
    if not any(check["source"] in stats for check in checks):
        return "cold_start"

    eligible = {case_id for check in checks for case_id in check["alert_ids"]}
    severity = dict(db.query(Alert.id, Alert.severity).filter(Alert.id.in_(eligible)).all())
    quality = source_history(db, user_id)
    for check in checks:
        source = check["source"]
        row = stats.get(source)
        count = row.ratings if row else 0
        usefulness = (1 + (row.positive if row else 0)) / (2 + count)
        mean_records = float(row.mean_records) if row else 0
        # Shrink small quality samples towards neutral. Keep single-source checks eligible.
        sample = quality[source]["current"]
        reliability = (sample["usable"] + 1) / (sample["records"] + 2)
        urgency = sum(SEVERITY.get(severity.get(case_id), 1) for case_id in check["alert_ids"])
        # A review of 10 returned rows carries twice the cost of opening an empty result.
        value = usefulness * reliability * urgency / (1 + mean_records / 10)
        check["estimate"] = {
            "ratings": count, "usefulness": usefulness, "quality": reliability,
            "urgency": urgency, "mean_records": mean_records if row else None, "value": value,
        }

    checks.sort(key=lambda item: (-item["estimate"]["value"], -len(item["alert_ids"]), item["source"]))
    return "adaptive"
