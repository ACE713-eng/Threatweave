"""
Logging Configuration
"""

import logging
from app.core.config import settings

def configure_logging():
    """Configure application logging"""
    logging.basicConfig(
        level=settings.LOG_LEVEL,
        format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
        handlers=[
            logging.StreamHandler(),
            logging.FileHandler("logs/threatweave.log")
        ]
    )
    return logging.getLogger(__name__)

logger = configure_logging()
