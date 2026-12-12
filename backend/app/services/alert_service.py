"""
Alert Service
"""

from sqlalchemy.orm import Session
from sqlalchemy import desc, func
from typing import List, Optional
from datetime import datetime, timedelta
from app.models import Alert, AlertEvidence, Log
from app.schemas import AlertWithEvidence, SeverityEnum

class AlertService:
    """Alert Business Logic"""
    
    @staticmethod
    def create_alert(db: Session, alert: AlertWithEvidence) -> Alert:
        """Create a new security alert"""
        db_alert = Alert(
            log_id=alert.log_id,
            severity=alert.severity,
            alert_type=alert.alert_type,
            title=alert.title,
            description=alert.description,
            anomaly_score=alert.anomaly_score,
            alert_metadata=alert.metadata
        )
        db.add(db_alert)
        db.flush()
        for log_id in set(alert.supporting_log_ids) - {alert.log_id}:
            db.add(AlertEvidence(alert_id=db_alert.id, log_id=log_id))
        db.commit()
        db.refresh(db_alert)
        return db_alert
    
    @staticmethod
    def get_alerts(db: Session, skip: int = 0, limit: int = 100) -> List[Alert]:
        """Get all alerts with pagination"""
        return db.query(Alert).order_by(desc(Alert.created_at)).offset(skip).limit(limit).all()
    
    @staticmethod
    def get_critical_alerts(db: Session, limit: int = 50) -> List[Alert]:
        """Get critical alerts"""
        return db.query(Alert).filter(Alert.severity == "critical").order_by(desc(Alert.created_at)).limit(limit).all()
    
    @staticmethod
    def get_unresolved_alerts(db: Session, skip: int = 0, limit: int = 100) -> List[Alert]:
        """Get unresolved alerts"""
        return db.query(Alert).filter(Alert.is_resolved == False).order_by(desc(Alert.created_at)).offset(skip).limit(limit).all()
    
    @staticmethod
    def get_alert_by_id(db: Session, alert_id: int) -> Optional[Alert]:
        """Get alert by ID"""
        return db.query(Alert).filter(Alert.id == alert_id).first()
    
    @staticmethod
    def resolve_alert(db: Session, alert_id: int) -> Alert:
        """Mark alert as resolved"""
        alert = AlertService.get_alert_by_id(db, alert_id)
        if alert:
            alert.is_resolved = True
            db.commit()
            db.refresh(alert)
        return alert
    
    @staticmethod
    def get_alert_stats(db: Session) -> dict:
        """Get alert statistics"""
        stats = {
            "total_alerts": db.query(Alert).count(),
            "critical_alerts": db.query(Alert).filter(Alert.severity == "critical").count(),
            "high_alerts": db.query(Alert).filter(Alert.severity == "high").count(),
            "medium_alerts": db.query(Alert).filter(Alert.severity == "medium").count(),
            "low_alerts": db.query(Alert).filter(Alert.severity == "low").count(),
            "resolved_alerts": db.query(Alert).filter(Alert.is_resolved == True).count(),
        }
        
        # Calculate average anomaly score
        avg_score = db.query(func.avg(Alert.anomaly_score)).scalar()
        stats["avg_anomaly_score"] = float(avg_score) if avg_score else 0.0
        
        return stats
    
    @staticmethod
    def get_recent_alerts(db: Session, hours: int = 24) -> List[Alert]:
        """Get alerts from last N hours"""
        since = datetime.utcnow() - timedelta(hours=hours)
        return db.query(Alert).filter(Alert.created_at >= since).order_by(desc(Alert.created_at)).all()
