from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.dependencies import get_db
from app.core.security import get_current_user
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
def get_checks(alert_id: int, user_id=Depends(get_current_user), db: Session = Depends(get_db)):
    return recommend(db, alert_id, user_id)


@router.get("/{alert_id}/evidence-checks/run")
def run_evidence_check(alert_id: int, source: str = Query(min_length=1, max_length=100),
                       user_id=Depends(get_current_user), db: Session = Depends(get_db)):
    return run_check(db, alert_id, user_id, source)
