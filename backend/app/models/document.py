from beanie import Document, Indexed
from pydantic import Field
from datetime import datetime, timezone
from typing import Optional
from bson import ObjectId


class DocumentModel(Document):
    user_id: Indexed(str)
    title: str
    file_name: str
    file_type: str  # "pdf" | "docx"
    file_size_bytes: int = 0
    file_path: Optional[str] = None  # đường dẫn file gốc lưu local
    raw_text: str = ""
    chunk_count: int = 0
    chroma_collection_id: Optional[str] = None
    status: str = "uploading"  # uploading | processing | ready | error
    error_message: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

    class Settings:
        name = "documents"
