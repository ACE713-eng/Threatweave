from typing import Literal

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel, Field, StrictBool
from sqlalchemy.orm import Session

from app.core.dependencies import get_db
from app.core.security import get_current_user
from app.services.adaptive_checks import save_feedback
from app.services.evidence import alert_evidence

from app.services.evidence_checks import recommend, run_check
from app.services.source_dependence import source_dependence
from app.services.reliability import alert_reliability

router = APIRouter()


@router.get("/{alert_id}/evidence")
def get_evidence(alert_id: int, user_id=Depends(get_current_user), db: Session = Depends(get_db)):
    return alert_evidence(db, alert_id, user_id)


@router.get("/{alert_id}/reliability")
def get_reliability(alert_id: int, user_id=Depends(get_current_user), db: Session = Depends(get_db)):
    return alert_reliability(db, alert_id, user_id)


@router.get("/{alert_id}/source-dependence")
def preview_source_dependence(alert_id: int, user_id=Depends(get_current_user), db: Session = Depends(get_db)):
    return source_dependence(db, alert_id, user_id)


@router.get("/{alert_id}/evidence-checks")
def get_checks(alert_id: int, ranking: Literal["coverage", "adaptive"] = "coverage",
               user_id=Depends(get_current_user), db: Session = Depends(get_db)):
    return recommend(db, alert_id, user_id, ranking)


class Rating(BaseModel):
    receipt: str = Field(min_length=1, max_length=4096)
    useful: StrictBool


@router.put("/{alert_id}/evidence-checks/feedback")
def rate_check(alert_id: int, rating: Rating, user_id=Depends(get_current_user),
               db: Session = Depends(get_db)):
    return save_feedback(db, user_id, alert_id, rating.receipt, rating.useful)


@router.get("/{alert_id}/evidence-checks/run")
def run_evidence_check(alert_id: int, source: str = Query(min_length=1, max_length=100),
                       user_id=Depends(get_current_user), db: Session = Depends(get_db)):
    return run_check(db, alert_id, user_id, source)
