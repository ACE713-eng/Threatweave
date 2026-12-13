"""
API Router - Main Entry Point
"""

from fastapi import APIRouter
from app.api.v1 import auth, logs, alerts, analytics, evidence, guide

router = APIRouter()

# Include routers
router.include_router(guide.router, prefix="/guide", tags=["guide"])
router.include_router(auth.router, prefix="/auth", tags=["authentication"])
router.include_router(logs.router, prefix="/logs", tags=["logs"])
router.include_router(alerts.router, prefix="/alerts", tags=["alerts"])
router.include_router(evidence.router, prefix="/alerts", tags=["evidence"])
router.include_router(analytics.router, prefix="/analytics", tags=["analytics"])
