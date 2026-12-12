"""
Alerts API Routes
"""

from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import List

from app.core.dependencies import get_db
from app.core.security import get_current_user
from app.schemas import AlertWithEvidence, AlertResponse
from app.services import AlertService
from app.models import Log

router = APIRouter()

@router.post("", response_model=AlertResponse)
async def create_alert(
    alert: AlertWithEvidence,
    current_user_id: int = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Create a new alert"""
    ids = set(alert.supporting_log_ids) | {alert.log_id}
    if db.query(Log.id).filter(Log.user_id == current_user_id, Log.id.in_(ids)).count() != len(ids):
        raise HTTPException(status_code=404, detail="Evidence log not found")
    db_alert = AlertService.create_alert(db, alert)
    return db_alert

@router.get("", response_model=List[AlertResponse])
async def get_alerts(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    current_user_id: int = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get all alerts"""
    alerts = AlertService.get_alerts(db, skip=skip, limit=limit)
    return alerts

@router.get("/critical", response_model=List[AlertResponse])
async def get_critical_alerts(
    limit: int = Query(50, ge=1, le=500),
    current_user_id: int = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get critical alerts only"""
    alerts = AlertService.get_critical_alerts(db, limit=limit)
    return alerts

@router.get("/unresolved", response_model=List[AlertResponse])
async def get_unresolved_alerts(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    current_user_id: int = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get unresolved alerts"""
    alerts = AlertService.get_unresolved_alerts(db, skip=skip, limit=limit)
    return alerts

@router.get("/{alert_id}", response_model=AlertResponse)
async def get_alert(
    alert_id: int,
    current_user_id: int = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get specific alert"""
    alert = AlertService.get_alert_by_id(db, alert_id)
    if not alert:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Alert not found"
        )
    return alert

@router.patch("/{alert_id}/resolve", response_model=AlertResponse)
async def resolve_alert(
    alert_id: int,
    current_user_id: int = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Resolve an alert"""
    alert = AlertService.resolve_alert(db, alert_id)
    if not alert:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Alert not found"
        )
    return alert

@router.get("/stats/summary")
async def get_alert_stats(
    current_user_id: int = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get alert statistics"""
    stats = AlertService.get_alert_stats(db)
    return stats
