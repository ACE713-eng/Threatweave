"""
Configuration Management
"""

from pydantic import Field, SecretStr
from pydantic_settings import BaseSettings
from typing import List
import os

class Settings(BaseSettings):
    """Application Settings"""
    
    # App
    APP_NAME: str = "ThreatWeave"
    DEBUG: bool = os.getenv("DEBUG", "False") == "True"
    
    # API
    API_HOST: str = os.getenv("API_HOST", "0.0.0.0")
    API_PORT: int = int(os.getenv("API_PORT", "8000"))
    
    # CORS
    CORS_ORIGINS: List[str] = [
        "http://localhost",
        "http://localhost:3000",
        "http://localhost:8000",
    ]
    
    # Database
    DATABASE_URL: str = os.getenv(
        "DATABASE_URL",
        "postgresql://user:password@postgres:5432/threatweave"
    )
    
    # Kafka
    KAFKA_BOOTSTRAP_SERVERS: str = os.getenv("KAFKA_BOOTSTRAP_SERVERS", "kafka:9092")
    KAFKA_LOG_TOPIC: str = "security_logs"
    KAFKA_ALERT_TOPIC: str = "security_alerts"
    
    # Neo4j
    NEO4J_URI: str = os.getenv("NEO4J_URI", "bolt://neo4j:7687")
    NEO4J_USERNAME: str = os.getenv("NEO4J_USERNAME", "neo4j")
    NEO4J_PASSWORD: str = os.getenv("NEO4J_PASSWORD", "password")
    
    # Redis
    REDIS_URL: str = os.getenv("REDIS_URL", "redis://redis:6379/0")
    
    # JWT
    JWT_SECRET_KEY: str = os.getenv("JWT_SECRET_KEY", "your-secret-key-change-in-production")
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRATION_HOURS: int = 24
    
    # Optional website navigation assistant
    GEMINI_API_KEY: SecretStr = SecretStr("")
    GEMINI_MODEL: str = Field(default="gemini-3.5-flash-lite", pattern=r"^[a-zA-Z0-9.-]+$")

    # ML
    ML_MODEL_PATH: str = "/models/anomaly_model.pkl"
    ANOMALY_THRESHOLD: float = 0.7
    
    # Observability
    LOG_LEVEL: str = os.getenv("LOG_LEVEL", "INFO")

settings = Settings()
