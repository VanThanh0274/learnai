from beanie import Document
from pydantic import BaseModel, Field
from datetime import datetime, timezone
from typing import Optional


class QuizQuestion(BaseModel):
    question_id: str
    type: str = "multiple_choice"  # multiple_choice, short_answer, essay
    text: str
    options: list[str] = []  # for MC questions
    correct_answer: str = ""  # for MC / short_answer
    explanation: str = ""
    difficulty: str = "medium"  # easy, medium, hard
    points: int = 1
    topic: str = ""


class QuizModel(Document):
    user_id: str
    document_id: str
    title: str
    questions: list[QuizQuestion] = []
    total_questions: int = 0
    outline_data: Optional[list[dict]] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

    class Settings:
        name = "quizzes"


class QuizAnswer(BaseModel):
    question_id: str
    answer: str
    is_correct: Optional[bool] = None
    score: float = 0
    feedback: str = ""


class QuizAttemptModel(Document):
    user_id: str
    quiz_id: str
    answers: list[QuizAnswer] = []
    total_score: float = 0
    max_score: float = 0
    percentage: float = 0
    time_taken_seconds: int = 0
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

    class Settings:
        name = "quiz_attempts"
