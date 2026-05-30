from beanie import Document
from pydantic import BaseModel, Field
from datetime import datetime, timezone
from typing import Optional


class Flashcard(BaseModel):
    card_id: str  # unique within set
    question: str
    answer: str
    topic: str = ""
    difficulty: str = "medium"  # easy, medium, hard
    review_count: int = 0
    confidence: int = 0  # 0=not reviewed, 1=forgot, 2=partial, 3=remembered
    
    # SRS fields
    next_review_date: Optional[datetime] = None
    interval: float = 0
    ease_factor: float = 2.5
    repetitions: int = 0


class FlashcardSetModel(Document):
    user_id: str
    document_id: Optional[str] = None
    learning_path_id: Optional[str] = None
    title: str
    cards: list[Flashcard] = []
    total_cards: int = 0
    outline_data: Optional[list[dict]] = None  # saved outline for regeneration
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

    class Settings:
        name = "flashcard_sets"
