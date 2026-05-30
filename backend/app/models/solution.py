from beanie import Document
from pydantic import Field
from datetime import datetime, timezone


class SolutionModel(Document):
    user_id: str
    problem_text: str
    problem_type: str = "general"  # math, code, logic, general
    solution_content: str = ""  # markdown
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

    class Settings:
        name = "solutions"
