"""
ThreatWeave - AI-Powered Security Log Intelligence Platform
Main FastAPI Application Entry Point
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from contextlib import asynccontextmanager

from app.core.config import settings
from app.core.logging_config import configure_logging
from app.api.router import router as api_router
from app.websocket.routes import router as websocket_router
from app.db.session import init_db

# Configure logging
configure_logging()

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifecycle management"""
    # Startup
    print("Starting ThreatWeave Application...")
    await init_db()
    yield
    # Shutdown
    print("Shutting down ThreatWeave Application...")

# Create FastAPI app
app = FastAPI(
    title="ThreatWeave API",
    description="AI-Powered Security Log Intelligence Platform",
    version="1.0.0",
    lifespan=lifespan
)

# Middleware
app.add_middleware(GZipMiddleware, minimum_size=1000)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routes
app.include_router(api_router, prefix="/api/v1", tags=["api"])
app.include_router(websocket_router, prefix="/ws", tags=["websocket"])

@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {"status": "healthy", "service": "threatweave"}

@app.get("/")
async def root():
    """Root endpoint"""
    return {
        "service": "ThreatWeave",
        "version": "1.0.0",
        "status": "running"
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "app.main:app",
        host=settings.API_HOST,
        port=settings.API_PORT,
        reload=settings.DEBUG,
    )
