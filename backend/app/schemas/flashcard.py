from pydantic import BaseModel
from typing import Optional


class FlashcardSchema(BaseModel):
    card_id: str
    question: str
    answer: str
    topic: str = ""
    difficulty: str = "medium"
    review_count: int = 0
    confidence: int = 0
    
    # SRS fields
    next_review_date: Optional[str] = None
    interval: float = 0
    ease_factor: float = 2.5
    repetitions: int = 0


class FlashcardOutlineRequest(BaseModel):
    document_id: Optional[str] = None
    learning_path_id: Optional[str] = None


class FlashcardOutlineSection(BaseModel):
    topic: str
    card_count: int
    confirmed: bool = False


class UpdateFlashcardOutlineRequest(BaseModel):
    sections: list[FlashcardOutlineSection]


class GenerateFlashcardsRequest(BaseModel):
    pass  # no body needed, outline is stored in db


class ReviewCardRequest(BaseModel):
    confidence: int  # 1=forgot, 2=partial, 3=remembered


class FlashcardSetResponse(BaseModel):
    id: str
    document_id: Optional[str] = None
    learning_path_id: Optional[str] = None
    title: str
    cards: list[FlashcardSchema]
    total_cards: int
    outline_data: Optional[list[dict]] = None
    created_at: str
    updated_at: str

    @classmethod
    def from_doc(cls, doc):
        return cls(
            id=str(doc.id),
            document_id=doc.document_id,
            learning_path_id=getattr(doc, "learning_path_id", None),
            title=doc.title,
            cards=[
                FlashcardSchema(
                    card_id=c.card_id,
                    question=c.question,
                    answer=c.answer,
                    topic=c.topic,
                    difficulty=c.difficulty,
                    review_count=c.review_count,
                    confidence=c.confidence,
                    next_review_date=c.next_review_date.isoformat() if c.next_review_date else None,
                    interval=c.interval,
                    ease_factor=c.ease_factor,
                    repetitions=c.repetitions,
                )
                for c in doc.cards
            ],
            total_cards=doc.total_cards,
            outline_data=doc.outline_data,
            created_at=doc.created_at.isoformat(),
            updated_at=doc.updated_at.isoformat(),
        )


class FlashcardSetListItem(BaseModel):
    id: str
    document_id: Optional[str] = None
    learning_path_id: Optional[str] = None
    title: str
    total_cards: int
    reviewed_count: int
    avg_confidence: float
    created_at: str

    @classmethod
    def from_doc(cls, doc):
        reviewed = [c for c in doc.cards if c.confidence > 0]
        avg = sum(c.confidence for c in reviewed) / len(reviewed) if reviewed else 0
        return cls(
            id=str(doc.id),
            document_id=doc.document_id,
            learning_path_id=getattr(doc, "learning_path_id", None),
            title=doc.title,
            total_cards=doc.total_cards,
            reviewed_count=len(reviewed),
            avg_confidence=round(avg, 1),
            created_at=doc.created_at.isoformat(),
        )
