from beanie import Document
from pydantic import BaseModel, Field
from datetime import datetime, timezone
from typing import Optional


class OutlineSection(BaseModel):
    title: str
    key_points: list[str] = []
    confirmed: bool = False


class SummaryModel(Document):
    user_id: str
    document_id: str
    outline: list[OutlineSection] = []
    content: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

    class Settings:
        name = "summaries"
