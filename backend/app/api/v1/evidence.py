from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.dependencies import get_db
from app.core.security import get_current_user
from app.services.evidence import alert_evidence

from app.services.source_dependence import source_dependence

router = APIRouter()


@router.get("/{alert_id}/evidence")
def get_evidence(alert_id: int, user_id=Depends(get_current_user), db: Session = Depends(get_db)):
    return alert_evidence(db, alert_id, user_id)


@router.get("/{alert_id}/source-dependence")
def preview_source_dependence(alert_id: int, user_id=Depends(get_current_user), db: Session = Depends(get_db)):
    return source_dependence(db, alert_id, user_id)
