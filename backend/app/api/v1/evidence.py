from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.dependencies import get_db
from app.core.security import get_current_user
from app.services.evidence import alert_evidence

router = APIRouter()


@router.get("/{alert_id}/evidence")
def get_evidence(alert_id: int, user_id=Depends(get_current_user), db: Session = Depends(get_db)):
    return alert_evidence(db, alert_id, user_id)
