"""
Logs API Routes
"""

from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import List

from app.core.dependencies import get_db
from app.core.security import get_current_user
from app.schemas import LogCreate, LogResponse
from app.services import LogService

router = APIRouter()

@router.post("", response_model=LogResponse)
async def create_log(
    log: LogCreate,
    current_user_id: int = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Create a new security log"""
    db_log = LogService.create_log(db, log, current_user_id)
    return db_log

@router.get("", response_model=List[LogResponse])
async def get_logs(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    current_user_id: int = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get all logs"""
    logs = LogService.get_logs(db, skip=skip, limit=limit)
    return logs

@router.get("/by-user/{user_id}", response_model=List[LogResponse])
async def get_user_logs(
    user_id: int,
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    current_user_id: int = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get logs for specific user"""
    logs = LogService.get_logs_by_user(db, user_id, skip=skip, limit=limit)
    return logs

@router.get("/by-ip/{source_ip}", response_model=List[LogResponse])
async def get_logs_by_ip(
    source_ip: str,
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    current_user_id: int = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get logs from specific source IP"""
    logs = LogService.get_logs_by_source_ip(db, source_ip, skip=skip, limit=limit)
    return logs

@router.get("/{log_id}", response_model=LogResponse)
async def get_log(
    log_id: int,
    current_user_id: int = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get specific log by ID"""
    log = LogService.get_log_by_id(db, log_id)
    if not log:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Log not found"
        )
    return log

@router.get("/count/total")
async def get_log_count(
    current_user_id: int = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get total log count"""
    count = LogService.get_log_count(db)
    return {"total_logs": count}
