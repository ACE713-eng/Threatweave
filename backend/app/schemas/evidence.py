from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


class Origin(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, from_attributes=True)
    source: str = Field(min_length=1, max_length=100)
    event_id: Optional[str] = Field(default=None, min_length=1, max_length=255)
    collector: Optional[str] = Field(default=None, min_length=1, max_length=100)
