from beanie import Document
from pydantic import BaseModel, Field
from datetime import datetime, timezone
from typing import Optional


class Lesson(BaseModel):
    lesson_id: str
    type: str  # "theory" or "exercise"
    title: str
    bloom_level: str = "understand"  # remember, understand, apply, analyze
    estimated_minutes: int = 10
    content: str = ""  # markdown (theory) or JSON questions (exercise)
    completed: bool = False
    score: Optional[float] = None  # exercise score
    completed_at: Optional[datetime] = None
    last_results: Optional[list[dict]] = None  # exercise results for review


class Phase(BaseModel):
    phase_id: str
    title: str
    lessons: list[Lesson] = []


class LearningProgress(BaseModel):
    completed_lessons: int = 0
    total_lessons: int = 0
    overall_percent: float = 0.0
    total_study_time_minutes: int = 0
    last_studied_at: Optional[datetime] = None


class LearningPathModel(Document):
    user_id: str
    document_id: Optional[str] = None
    description: Optional[str] = None
    title: str
    phases: list[Phase] = []
    progress: LearningProgress = Field(default_factory=LearningProgress)
    outline_data: Optional[list[dict]] = None
    outline_confirmed: bool = False
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

    class Settings:
        name = "learning_paths"
