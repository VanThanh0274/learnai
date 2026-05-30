from pydantic import BaseModel
from typing import Optional


class QuizQuestionSchema(BaseModel):
    question_id: str
    type: str
    text: str
    options: list[str] = []
    difficulty: str = "medium"
    points: int = 1
    topic: str = ""


class QuizQuestionWithAnswer(QuizQuestionSchema):
    correct_answer: str = ""
    explanation: str = ""


class QuizOutlineRequest(BaseModel):
    document_id: str


class QuizOutlineSection(BaseModel):
    topic: str
    mc_count: int = 3
    short_count: int = 1
    essay_count: int = 0
    confirmed: bool = False


class UpdateQuizOutlineRequest(BaseModel):
    sections: list[QuizOutlineSection]


class SubmitQuizRequest(BaseModel):
    answers: list[dict]  # [{question_id, answer}]
    time_taken_seconds: int = 0


class QuizAnswerSchema(BaseModel):
    question_id: str
    answer: str
    is_correct: Optional[bool] = None
    score: float = 0
    feedback: str = ""


class QuizResponse(BaseModel):
    id: str
    document_id: str
    title: str
    questions: list[QuizQuestionSchema]  # no answers
    total_questions: int
    outline_data: Optional[list[dict]] = None
    created_at: str
    updated_at: str

    @classmethod
    def from_doc(cls, doc):
        return cls(
            id=str(doc.id),
            document_id=doc.document_id,
            title=doc.title,
            questions=[
                QuizQuestionSchema(
                    question_id=q.question_id,
                    type=q.type,
                    text=q.text,
                    options=q.options,
                    difficulty=q.difficulty,
                    points=q.points,
                    topic=q.topic,
                )
                for q in doc.questions
            ],
            total_questions=doc.total_questions,
            outline_data=doc.outline_data,
            created_at=doc.created_at.isoformat(),
            updated_at=doc.updated_at.isoformat(),
        )


class QuizDetailResponse(BaseModel):
    """Full quiz with answers — for review after attempt."""
    id: str
    document_id: str
    title: str
    questions: list[QuizQuestionWithAnswer]
    total_questions: int
    created_at: str

    @classmethod
    def from_doc(cls, doc):
        return cls(
            id=str(doc.id),
            document_id=doc.document_id,
            title=doc.title,
            questions=[
                QuizQuestionWithAnswer(
                    question_id=q.question_id,
                    type=q.type,
                    text=q.text,
                    options=q.options,
                    correct_answer=q.correct_answer,
                    explanation=q.explanation,
                    difficulty=q.difficulty,
                    points=q.points,
                    topic=q.topic,
                )
                for q in doc.questions
            ],
            total_questions=doc.total_questions,
            created_at=doc.created_at.isoformat(),
        )


class QuizListItem(BaseModel):
    id: str
    document_id: str
    title: str
    total_questions: int
    best_score: Optional[float] = None
    attempt_count: int = 0
    created_at: str

    @classmethod
    def from_doc(cls, doc, best_score=None, attempt_count=0):
        return cls(
            id=str(doc.id),
            document_id=doc.document_id,
            title=doc.title,
            total_questions=doc.total_questions,
            best_score=best_score,
            attempt_count=attempt_count,
            created_at=doc.created_at.isoformat(),
        )


class AttemptResponse(BaseModel):
    id: str
    quiz_id: str
    answers: list[QuizAnswerSchema]
    total_score: float
    max_score: float
    percentage: float
    time_taken_seconds: int
    created_at: str

    @classmethod
    def from_doc(cls, doc):
        return cls(
            id=str(doc.id),
            quiz_id=doc.quiz_id,
            answers=[
                QuizAnswerSchema(
                    question_id=a.question_id,
                    answer=a.answer,
                    is_correct=a.is_correct,
                    score=a.score,
                    feedback=a.feedback,
                )
                for a in doc.answers
            ],
            total_score=doc.total_score,
            max_score=doc.max_score,
            percentage=doc.percentage,
            time_taken_seconds=doc.time_taken_seconds,
            created_at=doc.created_at.isoformat(),
        )
