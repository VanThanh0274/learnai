from pydantic import BaseModel
from typing import Optional


class LessonSchema(BaseModel):
    lesson_id: str
    type: str
    title: str
    bloom_level: str = "understand"
    estimated_minutes: int = 10
    completed: bool = False
    score: Optional[float] = None
    has_content: bool = False


class PhaseSchema(BaseModel):
    phase_id: str
    title: str
    lessons: list[LessonSchema]


class ProgressSchema(BaseModel):
    completed_lessons: int = 0
    total_lessons: int = 0
    overall_percent: float = 0.0
    total_study_time_minutes: int = 0
    last_studied_at: Optional[str] = None


class CreateOutlineRequest(BaseModel):
    name: str
    description: str
    document_id: Optional[str] = None


class LearningPathResponse(BaseModel):
    id: str
    document_id: Optional[str] = None
    title: str
    phases: list[PhaseSchema]
    progress: ProgressSchema
    outline_data: Optional[list[dict]] = None
    outline_confirmed: bool = False
    created_at: str
    updated_at: str

    @classmethod
    def from_doc(cls, doc):
        phases = []
        for p in doc.phases:
            lessons = []
            for l in p.lessons:
                lessons.append(LessonSchema(
                    lesson_id=l.lesson_id,
                    type=l.type,
                    title=l.title,
                    bloom_level=l.bloom_level,
                    estimated_minutes=l.estimated_minutes,
                    completed=l.completed,
                    score=l.score,
                    has_content=bool(l.content),
                ))
            phases.append(PhaseSchema(
                phase_id=p.phase_id,
                title=p.title,
                lessons=lessons,
            ))
        prog = doc.progress
        return cls(
            id=str(doc.id),
            document_id=doc.document_id,
            title=doc.title,
            phases=phases,
            progress=ProgressSchema(
                completed_lessons=prog.completed_lessons,
                total_lessons=prog.total_lessons,
                overall_percent=prog.overall_percent,
                total_study_time_minutes=prog.total_study_time_minutes,
                last_studied_at=prog.last_studied_at.isoformat() if prog.last_studied_at else None,
            ),
            outline_data=doc.outline_data,
            outline_confirmed=doc.outline_confirmed,
            created_at=doc.created_at.isoformat(),
            updated_at=doc.updated_at.isoformat(),
        )


class LearningPathListItem(BaseModel):
    id: str
    document_id: Optional[str] = None
    title: str
    phase_count: int
    lesson_count: int
    progress_percent: float
    last_studied_at: Optional[str] = None
    created_at: str

    @classmethod
    def from_doc(cls, doc):
        lesson_count = sum(len(p.lessons) for p in doc.phases)
        return cls(
            id=str(doc.id),
            document_id=doc.document_id,
            title=doc.title,
            phase_count=len(doc.phases),
            lesson_count=lesson_count,
            progress_percent=doc.progress.overall_percent,
            last_studied_at=doc.progress.last_studied_at.isoformat() if doc.progress.last_studied_at else None,
            created_at=doc.created_at.isoformat(),
        )


class OutlinePhaseSection(BaseModel):
    title: str
    lessons: list[dict]  # [{title, type, bloom_level, estimated_minutes}]
    confirmed: bool = False


class UpdateOutlineRequest(BaseModel):
    phases: list[OutlinePhaseSection]


class LessonContentResponse(BaseModel):
    lesson_id: str
    type: str
    title: str
    content: str  # markdown or JSON questions
    completed: bool = False
    last_results: Optional[list[dict]] = None  # saved exercise results


class CompleteLessonRequest(BaseModel):
    answers: Optional[list[dict]] = None  # for exercises: [{question_id, answer}]
    time_spent_minutes: int = 0


class CompleteLessonResponse(BaseModel):
    lesson_id: str
    completed: bool
    score: Optional[float] = None
    results: Optional[list[dict]] = None  # per-question results for exercises
    progress: ProgressSchema


class EndSessionResponse(BaseModel):
    lessons_completed: int
    study_time_minutes: int
    progress_percent: float
    progress_delta: float
