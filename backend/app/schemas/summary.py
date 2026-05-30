from pydantic import BaseModel
from typing import Optional


class OutlineSectionSchema(BaseModel):
    title: str
    key_points: list[str] = []
    confirmed: bool = False


class GenerateOutlineRequest(BaseModel):
    document_id: str


class UpdateOutlineRequest(BaseModel):
    sections: list[OutlineSectionSchema]


class SummaryResponse(BaseModel):
    id: str
    document_id: str
    outline: list[OutlineSectionSchema]
    content: Optional[str] = None
    created_at: str
    updated_at: str

    @classmethod
    def from_doc(cls, doc):
        return cls(
            id=str(doc.id),
            document_id=doc.document_id,
            outline=[
                OutlineSectionSchema(
                    title=s.title,
                    key_points=s.key_points,
                    confirmed=s.confirmed,
                )
                for s in doc.outline
            ],
            content=doc.content,
            created_at=doc.created_at.isoformat(),
            updated_at=doc.updated_at.isoformat(),
        )
