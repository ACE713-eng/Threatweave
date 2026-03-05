"""
Analytics Service
"""

from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import datetime, timedelta
from app.models import Log, Alert

class AnalyticsService:
    """Analytics Business Logic"""
    
    @staticmethod
    def get_log_stats(db: Session) -> dict:
        """Get log statistics"""
        total_logs = db.query(Log).count()
        unique_sources = db.query(func.count(func.distinct(Log.source_ip))).scalar()
        unique_events = db.query(func.count(func.distinct(Log.event_type))).scalar()
        
        success_count = db.query(Log).filter(Log.result == "success").count()
        success_rate = (success_count / total_logs * 100) if total_logs > 0 else 0
        
        return {
            "total_logs": total_logs,
            "unique_sources": unique_sources,
            "unique_events": unique_events,
            "success_rate": round(success_rate, 2)
        }
    
    @staticmethod
    def get_alerts_by_severity(db: Session) -> dict:
        """Get alert distribution by severity"""
        return {
            "critical": db.query(Alert).filter(Alert.severity == "critical").count(),
            "high": db.query(Alert).filter(Alert.severity == "high").count(),
            "medium": db.query(Alert).filter(Alert.severity == "medium").count(),
            "low": db.query(Alert).filter(Alert.severity == "low").count(),
        }
    
    @staticmethod
    def get_alerts_by_type(db: Session) -> dict:
        """Get alert distribution by type"""
        result = db.query(Alert.alert_type, func.count(Alert.id)).group_by(Alert.alert_type).all()
        return {alert_type: count for alert_type, count in result}
    
    @staticmethod
    def get_top_source_ips(db: Session, limit: int = 10) -> list:
        """Get top source IPs by activity"""
        result = db.query(Log.source_ip, func.count(Log.id)).group_by(Log.source_ip).order_by(func.count(Log.id).desc()).limit(limit).all()
        return [{"ip": ip, "count": count} for ip, count in result]
    
    @staticmethod
    def get_hourly_alert_trend(db: Session, hours: int = 24) -> list:
        """Get alert count by hour for last N hours"""
        since = datetime.utcnow() - timedelta(hours=hours)
        result = db.query(
            func.date_trunc('hour', Alert.created_at).label('hour'),
            func.count(Alert.id).label('count')
        ).filter(Alert.created_at >= since).group_by('hour').order_by('hour').all()
        
        return [{"timestamp": str(row[0]), "count": row[1]} for row in result]
    
    @staticmethod
    def get_dashboard_summary(db: Session) -> dict:
        """Get complete dashboard summary"""
        return {
            "log_stats": AnalyticsService.get_log_stats(db),
            "alerts_by_severity": AnalyticsService.get_alerts_by_severity(db),
            "alerts_by_type": AnalyticsService.get_alerts_by_type(db),
            "top_source_ips": AnalyticsService.get_top_source_ips(db),
        }
