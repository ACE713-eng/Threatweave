"""
Pydantic Schemas for API
"""

from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List, Any
from datetime import datetime
from enum import Enum

# User Schemas
class UserBase(BaseModel):
    username: str
    email: EmailStr
    full_name: str

class UserCreate(UserBase):
    password: str

class UserLogin(BaseModel):
    username: str
    password: str

class UserResponse(UserBase):
    id: int
    is_active: bool
    role: str
    created_at: datetime
    
    class Config:
        from_attributes = True

# Log Schemas
class LogCreate(BaseModel):
    source_ip: str
    event_type: str
    resource: str
    action: str
    result: str = "success"
    raw_data: Optional[dict] = None
    timestamp: Optional[datetime] = None

class LogResponse(LogCreate):
    id: int
    user_id: int
    created_at: datetime
    
    class Config:
        from_attributes = True

# Alert Schemas
class SeverityEnum(str, Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"

class AlertCreate(BaseModel):
    log_id: int
    severity: SeverityEnum
    alert_type: str
    title: str
    description: str
    anomaly_score: float
    metadata: Optional[dict] = None

class AlertResponse(AlertCreate):
    id: int
    is_resolved: bool
    created_at: datetime
    updated_at: datetime
    
    class Config:
        from_attributes = True

# Analytics Schemas
class AlertStats(BaseModel):
    total_alerts: int
    critical_alerts: int
    high_alerts: int
    medium_alerts: int
    low_alerts: int
    resolved_alerts: int
    avg_anomaly_score: float

class LogStats(BaseModel):
    total_logs: int
    unique_sources: int
    unique_events: int
    success_rate: float

# Token Schema
class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
