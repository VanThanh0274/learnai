from beanie import Document
from pydantic import BaseModel, Field
from datetime import datetime, timezone
from typing import Optional


class MatrixCell(BaseModel):
    """One cell in the exam matrix: topic × bloom_level → question count."""
    topic: str
    bloom_level: str = "remember"  # remember, understand, apply, analyze
    count: int = 1


class ExamBlueprint(BaseModel):
    """Matrix specification for generating an exam."""
    topics: list[str] = []
    matrix: list[MatrixCell] = []
    total_questions: int = 0


class ExamQuestion(BaseModel):
    question_id: str
    type: str = "multiple_choice"  # multiple_choice, short_answer, essay
    text: str
    options: list[str] = []
    correct_answer: str = ""
    explanation: str = ""
    difficulty: str = "medium"
    points: int = 1
    topic: str = ""
    bloom_level: str = "remember"


class ExamModel(Document):
    user_id: str
    document_id: Optional[str] = None
    learning_path_id: Optional[str] = None
    description: Optional[str] = None  # free-text description source
    title: str
    source_type: str = "document"  # "document", "description", or "learning_path"
    blueprint: ExamBlueprint = Field(default_factory=ExamBlueprint)
    questions: list[ExamQuestion] = []
    total_questions: int = 0
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

    class Settings:
        name = "exams"


class ExamAnswer(BaseModel):
    question_id: str
    answer: str
    is_correct: Optional[bool] = None
    score: float = 0
    feedback: str = ""


class ExamAttemptModel(Document):
    user_id: str
    exam_id: str
    answers: list[ExamAnswer] = []
    total_score: float = 0
    max_score: float = 0
    percentage: float = 0
    time_taken_seconds: int = 0
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

    class Settings:
        name = "exam_attempts"
