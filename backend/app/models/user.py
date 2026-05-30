from beanie import Document, Indexed
from pydantic import BaseModel, Field
from datetime import datetime, timezone
from typing import Optional


class UserStats(BaseModel):
    documents_uploaded: int = 0
    flashcards_reviewed: int = 0
    quizzes_completed: int = 0
    study_streak: int = 0
    total_study_time_minutes: int = 0


class User(Document):
    email: Indexed(str, unique=True)
    username: str
    password_hash: str
    avatar_url: Optional[str] = None
    role: str = "user"  # "user" | "admin"
    # Email verification
    email_verified: bool = False
    verify_token: Optional[str] = None
    # Password reset
    reset_token: Optional[str] = None
    reset_token_expires: Optional[datetime] = None
    # Stats & achievements
    stats: UserStats = Field(default_factory=UserStats)
    achievements: list[str] = Field(default_factory=list)
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

    class Settings:
        name = "users"
