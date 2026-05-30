from pydantic import BaseModel, field_validator
from typing import Optional


class ChatSourceSchema(BaseModel):
    chunk_text: str
    chunk_index: int = 0


class ChatMessageSchema(BaseModel):
    role: str
    content: str
    sources: list[ChatSourceSchema] = []


class CreateConversationRequest(BaseModel):
    document_ids: list[str] = []
    title: Optional[str] = None

    @field_validator("document_ids")
    @classmethod
    def max_three_docs(cls, v):
        if len(v) > 3:
            raise ValueError("Tối đa 3 tài liệu")
        return v


class RenameConversationRequest(BaseModel):
    title: str


class SendMessageRequest(BaseModel):
    content: str
    lesson_context: Optional[str] = None


class ConversationResponse(BaseModel):
    id: str
    document_ids: list[str] = []
    title: str
    messages: list[ChatMessageSchema]
    created_at: str
    updated_at: str

    @classmethod
    def from_doc(cls, doc):
        doc_ids = doc.get_doc_ids() if hasattr(doc, "get_doc_ids") else (doc.document_ids or [])
        return cls(
            id=str(doc.id),
            document_ids=doc_ids,
            title=doc.title,
            messages=[
                ChatMessageSchema(
                    role=m.role,
                    content=m.content,
                    sources=[
                        ChatSourceSchema(
                            chunk_text=s.chunk_text,
                            chunk_index=s.chunk_index,
                        )
                        for s in m.sources
                    ],
                )
                for m in doc.messages
            ],
            created_at=doc.created_at.isoformat(),
            updated_at=doc.updated_at.isoformat(),
        )


class ConversationListItem(BaseModel):
    id: str
    document_ids: list[str] = []
    title: str
    message_count: int
    created_at: str
    updated_at: str

    @classmethod
    def from_doc(cls, doc):
        doc_ids = doc.get_doc_ids() if hasattr(doc, "get_doc_ids") else (doc.document_ids or [])
        return cls(
            id=str(doc.id),
            document_ids=doc_ids,
            title=doc.title,
            message_count=len(doc.messages),
            created_at=doc.created_at.isoformat(),
            updated_at=doc.updated_at.isoformat(),
        )
