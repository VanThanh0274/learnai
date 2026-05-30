from pydantic import BaseModel
from datetime import datetime
from typing import Optional


class DocumentResponse(BaseModel):
    id: str
    title: str
    file_name: str
    file_type: str
    file_size_bytes: int
    chunk_count: int
    status: str
    error_message: Optional[str] = None
    created_at: str
    updated_at: str

    @classmethod
    def from_doc(cls, doc):
        return cls(
            id=str(doc.id),
            title=doc.title,
            file_name=doc.file_name,
            file_type=doc.file_type,
            file_size_bytes=doc.file_size_bytes,
            chunk_count=doc.chunk_count,
            status=doc.status,
            error_message=doc.error_message,
            created_at=doc.created_at.isoformat(),
            updated_at=doc.updated_at.isoformat(),
        )


class DocumentDetailResponse(DocumentResponse):
    raw_text: str = ""

    @classmethod
    def from_doc(cls, doc):
        return cls(
            id=str(doc.id),
            title=doc.title,
            file_name=doc.file_name,
            file_type=doc.file_type,
            file_size_bytes=doc.file_size_bytes,
            chunk_count=doc.chunk_count,
            status=doc.status,
            error_message=doc.error_message,
            raw_text=doc.raw_text,
            created_at=doc.created_at.isoformat(),
            updated_at=doc.updated_at.isoformat(),
        )


class DocumentStatusResponse(BaseModel):
    id: str
    status: str
    error_message: Optional[str] = None
    chunk_count: int = 0
