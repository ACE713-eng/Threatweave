"""
SQLAlchemy Models
"""

from sqlalchemy import Column, Integer, String, DateTime, Float, Boolean, Text, JSON, ForeignKey, Index
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from datetime import datetime
from app.db.base import Base

class User(Base):
    """User Model"""
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(255), unique=True, index=True)
    email = Column(String(255), unique=True, index=True)
    hashed_password = Column(String(255))
    full_name = Column(String(255))
    is_active = Column(Boolean, default=True)
    role = Column(String(50), default="user")  # user, admin
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())

class Log(Base):
    """Security Log Model"""
    __tablename__ = "logs"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, index=True)
    source_ip = Column(String(45), index=True)
    event_type = Column(String(100), index=True)
    resource = Column(String(500))
    action = Column(String(100))
    result = Column(String(50))  # success, failure
    raw_data = Column(JSON)
    timestamp = Column(DateTime, index=True)
    created_at = Column(DateTime, server_default=func.now())

    origin = relationship("LogOrigin", uselist=False)


class LogOrigin(Base):
    __tablename__ = "log_origins"
    log_id = Column(ForeignKey("logs.id"), primary_key=True)
    source = Column(String(100), nullable=False)
    event_id = Column(String(255))
    collector = Column(String(100))
    __table_args__ = (Index("ix_log_origins_observation", "source", "event_id"),)


class AlertEvidence(Base):
    __tablename__ = "alert_evidence"
    alert_id = Column(ForeignKey("alerts.id"), primary_key=True)
    log_id = Column(ForeignKey("logs.id"), primary_key=True)


class Alert(Base):
    """Security Alert Model"""
    __tablename__ = "alerts"
    
    id = Column(Integer, primary_key=True, index=True)
    log_id = Column(Integer, index=True)
    severity = Column(String(20), index=True)  # low, medium, high, critical
    alert_type = Column(String(100), index=True)
    title = Column(String(500))
    description = Column(Text)
    anomaly_score = Column(Float)
    is_resolved = Column(Boolean, default=False)
    alert_metadata = Column("metadata", JSON)
    created_at = Column(DateTime, server_default=func.now(), index=True)
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())

class CheckFeedback(Base):
    __tablename__ = "check_feedback"
    alert_id = Column(ForeignKey("alerts.id"), primary_key=True)
    source = Column(String(100), primary_key=True)
    user_id = Column(Integer, index=True, nullable=False)
    useful = Column(Boolean, nullable=False)
    record_count = Column(Integer, nullable=False)
    created_at = Column(DateTime, server_default=func.now())


class Audit(Base):
    """Audit Trail Model"""
    __tablename__ = "audit_logs"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, index=True)
    action = Column(String(255))
    resource_type = Column(String(100))
    resource_id = Column(Integer)
    details = Column(JSON)
    ip_address = Column(String(45))
    user_agent = Column(String(500))
    created_at = Column(DateTime, server_default=func.now(), index=True)
