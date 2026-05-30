from pydantic import BaseModel
from typing import Optional


class MatrixCellSchema(BaseModel):
    topic: str
    bloom_level: str = "remember"
    count: int = 1


class BlueprintSchema(BaseModel):
    topics: list[str] = []
    matrix: list[MatrixCellSchema] = []
    total_questions: int = 0


class ExamQuestionSchema(BaseModel):
    question_id: str
    type: str
    text: str
    options: list[str] = []
    difficulty: str = "medium"
    points: int = 1
    topic: str = ""
    bloom_level: str = "remember"


class ExamQuestionWithAnswer(ExamQuestionSchema):
    correct_answer: str = ""
    explanation: str = ""


class CreateBlueprintRequest(BaseModel):
    document_id: Optional[str] = None
    description: Optional[str] = None
    title: Optional[str] = None
    learning_path_id: Optional[str] = None


class UpdateBlueprintRequest(BaseModel):
    topics: list[str] = []
    matrix: list[MatrixCellSchema] = []


class SubmitExamRequest(BaseModel):
    answers: list[dict]  # [{question_id, answer}]
    time_taken_seconds: int = 0


class ExamAnswerSchema(BaseModel):
    question_id: str
    answer: str
    is_correct: Optional[bool] = None
    score: float = 0
    feedback: str = ""


class ExamResponse(BaseModel):
    id: str
    document_id: Optional[str] = None
    learning_path_id: Optional[str] = None
    description: Optional[str] = None
    title: str
    source_type: str
    blueprint: BlueprintSchema
    questions: list[ExamQuestionSchema]
    total_questions: int
    created_at: str
    updated_at: str

    @classmethod
    def from_doc(cls, doc):
        return cls(
            id=str(doc.id),
            document_id=doc.document_id,
            learning_path_id=getattr(doc, "learning_path_id", None),
            description=doc.description,
            title=doc.title,
            source_type=doc.source_type,
            blueprint=BlueprintSchema(
                topics=doc.blueprint.topics,
                matrix=[
                    MatrixCellSchema(
                        topic=m.topic,
                        bloom_level=m.bloom_level,
                        count=m.count,
                    )
                    for m in doc.blueprint.matrix
                ],
                total_questions=doc.blueprint.total_questions,
            ),
            questions=[
                ExamQuestionSchema(
                    question_id=q.question_id,
                    type=q.type,
                    text=q.text,
                    options=q.options,
                    difficulty=q.difficulty,
                    points=q.points,
                    topic=q.topic,
                    bloom_level=q.bloom_level,
                )
                for q in doc.questions
            ],
            total_questions=doc.total_questions,
            created_at=doc.created_at.isoformat(),
            updated_at=doc.updated_at.isoformat(),
        )


class ExamDetailResponse(BaseModel):
    """Full exam with answers — for review after attempt."""
    id: str
    title: str
    questions: list[ExamQuestionWithAnswer]
    total_questions: int
    created_at: str

    @classmethod
    def from_doc(cls, doc):
        return cls(
            id=str(doc.id),
            title=doc.title,
            questions=[
                ExamQuestionWithAnswer(
                    question_id=q.question_id,
                    type=q.type,
                    text=q.text,
                    options=q.options,
                    correct_answer=q.correct_answer,
                    explanation=q.explanation,
                    difficulty=q.difficulty,
                    points=q.points,
                    topic=q.topic,
                    bloom_level=q.bloom_level,
                )
                for q in doc.questions
            ],
            total_questions=doc.total_questions,
            created_at=doc.created_at.isoformat(),
        )


class ExamListItem(BaseModel):
    id: str
    document_id: Optional[str] = None
    learning_path_id: Optional[str] = None
    title: str
    source_type: str
    total_questions: int
    best_score: Optional[float] = None
    attempt_count: int = 0
    created_at: str

    @classmethod
    def from_doc(cls, doc, best_score=None, attempt_count=0):
        return cls(
            id=str(doc.id),
            document_id=doc.document_id,
            learning_path_id=getattr(doc, "learning_path_id", None),
            title=doc.title,
            source_type=doc.source_type,
            total_questions=doc.total_questions,
            best_score=best_score,
            attempt_count=attempt_count,
            created_at=doc.created_at.isoformat(),
        )


class AttemptResponse(BaseModel):
    id: str
    exam_id: str
    answers: list[ExamAnswerSchema]
    total_score: float
    max_score: float
    percentage: float
    time_taken_seconds: int
    created_at: str

    @classmethod
    def from_doc(cls, doc):
        return cls(
            id=str(doc.id),
            exam_id=doc.exam_id,
            answers=[
                ExamAnswerSchema(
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
