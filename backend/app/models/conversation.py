from beanie import Document
from pydantic import BaseModel, Field
from datetime import datetime, timezone
from typing import Optional


class ChatSource(BaseModel):
    chunk_text: str
    chunk_index: int = 0


class ChatMessage(BaseModel):
    role: str  # "user" or "assistant"
    content: str
    sources: list[ChatSource] = []


class ConversationModel(Document):
    user_id: str
    document_ids: list[str] = []
    document_id: Optional[str] = None  # backward compat for old documents
    title: str = "Hội thoại mới"
    messages: list[ChatMessage] = []
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

    def get_doc_ids(self) -> list[str]:
        """Get document IDs with backward compat."""
        if self.document_ids:
            return self.document_ids
        if self.document_id:
            return [self.document_id]
        return []

    class Settings:
        name = "conversations"
