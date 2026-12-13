"""
Log Service
"""

from datetime import timezone

from sqlalchemy.orm import Session
from sqlalchemy import desc
from typing import List, Optional
from app.models import Log, LogOrigin
from app.schemas import LogCreate, LogResponse

class LogService:
    """Log Business Logic"""
    
    @staticmethod
    def create_log(db: Session, log: LogCreate, user_id: int) -> Log:
        """Create a new security log"""
        timestamp = log.timestamp
        if timestamp and timestamp.tzinfo:
            timestamp = timestamp.astimezone(timezone.utc).replace(tzinfo=None)
        db_log = Log(
            user_id=user_id,
            source_ip=log.source_ip,
            event_type=log.event_type,
            resource=log.resource,
            action=log.action,
            result=log.result,
            raw_data=log.raw_data,
            timestamp=timestamp
        )
        if log.origin:
            db_log.origin = LogOrigin(**log.origin.model_dump())
        db.add(db_log)
        db.commit()
        db.refresh(db_log)
        return db_log
    
    @staticmethod
    def get_logs(db: Session, skip: int = 0, limit: int = 100) -> List[Log]:
        """Get all logs with pagination"""
        return db.query(Log).order_by(desc(Log.timestamp)).offset(skip).limit(limit).all()
    
    @staticmethod
    def get_logs_by_user(db: Session, user_id: int, skip: int = 0, limit: int = 100) -> List[Log]:
        """Get logs for specific user"""
        return db.query(Log).filter(Log.user_id == user_id).order_by(desc(Log.timestamp)).offset(skip).limit(limit).all()
    
    @staticmethod
    def get_logs_by_source_ip(db: Session, source_ip: str, skip: int = 0, limit: int = 100) -> List[Log]:
        """Get logs from specific source IP"""
        return db.query(Log).filter(Log.source_ip == source_ip).order_by(desc(Log.timestamp)).offset(skip).limit(limit).all()
    
    @staticmethod
    def get_log_by_id(db: Session, log_id: int) -> Optional[Log]:
        """Get log by ID"""
        return db.query(Log).filter(Log.id == log_id).first()
    
    @staticmethod
    def get_log_count(db: Session) -> int:
        """Get total log count"""
        return db.query(Log).count()
