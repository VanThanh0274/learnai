import json
import uuid
from datetime import datetime, timezone

from app.models.exam import (
    ExamModel, ExamBlueprint, MatrixCell, ExamQuestion,
    ExamAttemptModel, ExamAnswer,
)
from app.models.document import DocumentModel
from app.models.learning_path import LearningPathModel
from app.ai.llm_client import generate_json, MODEL_LIGHT, MODEL_HEAVY
from app.ai.prompts.exam import (
    BLUEPRINT_FROM_DOC_SYSTEM, BLUEPRINT_FROM_DOC_USER,
    BLUEPRINT_FROM_DESC_SYSTEM, BLUEPRINT_FROM_DESC_USER,
    MATRIX_GENERATE_SYSTEM, MATRIX_GENERATE_USER,
    GRADE_ESSAY_SYSTEM, GRADE_ESSAY_USER,
)


async def create_blueprint_from_doc(document_id: str, user_id: str, title: str | None = None) -> ExamModel:
    """Create an exam blueprint from a document."""
    doc = await DocumentModel.get(document_id)
    if not doc or doc.user_id != user_id:
        raise ValueError("Document not found")
    if doc.status != "ready":
        raise ValueError("Document is not ready")

    text = doc.raw_text[:8000] if doc.raw_text else ""
    prompt = BLUEPRINT_FROM_DOC_USER.format(text=text)
    result = generate_json(BLUEPRINT_FROM_DOC_SYSTEM, prompt, model=MODEL_LIGHT)

    topics = result.get("topics", [])
    matrix_data = result.get("matrix", [])
    matrix = [
        MatrixCell(
            topic=m.get("topic", ""),
            bloom_level=m.get("bloom_level", "remember"),
            count=max(0, m.get("count", 1)),
        )
        for m in matrix_data
    ]
    total = sum(m.count for m in matrix)

    exam = ExamModel(
        user_id=user_id,
        document_id=document_id,
        title=title or result.get("title", doc.title),
        source_type="document",
        blueprint=ExamBlueprint(topics=topics, matrix=matrix, total_questions=total),
    )
    await exam.insert()
    return exam


async def create_blueprint_from_desc(description: str, user_id: str, title: str | None = None) -> ExamModel:
    """Create an exam blueprint from a free-text description."""
    if not description or not description.strip():
        raise ValueError("Description is required")

    prompt = BLUEPRINT_FROM_DESC_USER.format(description=description.strip())
    result = generate_json(BLUEPRINT_FROM_DESC_SYSTEM, prompt, model=MODEL_LIGHT)

    topics = result.get("topics", [])
    matrix_data = result.get("matrix", [])
    matrix = [
        MatrixCell(
            topic=m.get("topic", ""),
            bloom_level=m.get("bloom_level", "remember"),
            count=max(0, m.get("count", 1)),
        )
        for m in matrix_data
    ]
    total = sum(m.count for m in matrix)

    exam = ExamModel(
        user_id=user_id,
        description=description.strip(),
        title=title or result.get("title", "Đề kiểm tra"),
        source_type="description",
        blueprint=ExamBlueprint(topics=topics, matrix=matrix, total_questions=total),
    )
    await exam.insert()
    return exam


async def create_blueprint_from_path(learning_path_id: str, user_id: str, title: str | None = None) -> ExamModel:
    """Create an exam blueprint from a learning path's content."""
    lp = await LearningPathModel.get(learning_path_id)
    if not lp or lp.user_id != user_id:
        raise ValueError("Learning path not found")

    # Try linked document first
    text = ""
    if lp.document_id:
        doc = await DocumentModel.get(lp.document_id)
        if doc and doc.raw_text:
            text = doc.raw_text[:8000]

    if not text:
        # Aggregate lesson content
        parts = []
        for phase in lp.phases:
            for lesson in phase.lessons:
                if lesson.type == "theory" and lesson.content:
                    parts.append(lesson.content)
        text = "\n\n".join(parts)[:8000]

    if not text:
        raise ValueError("Learning path has no content to generate exam from")

    prompt = BLUEPRINT_FROM_DOC_USER.format(text=text)
    result = generate_json(BLUEPRINT_FROM_DOC_SYSTEM, prompt, model=MODEL_LIGHT)

    topics = result.get("topics", [])
    matrix_data = result.get("matrix", [])
    matrix = [
        MatrixCell(
            topic=m.get("topic", ""),
            bloom_level=m.get("bloom_level", "remember"),
            count=max(0, m.get("count", 1)),
        )
        for m in matrix_data
    ]
    total = sum(m.count for m in matrix)

    exam = ExamModel(
        user_id=user_id,
        learning_path_id=learning_path_id,
        title=title or result.get("title", f"Ôn tập: {lp.title}"),
        source_type="learning_path",
        blueprint=ExamBlueprint(topics=topics, matrix=matrix, total_questions=total),
    )
    await exam.insert()
    return exam


async def update_blueprint(exam_id: str, user_id: str, blueprint_data: dict) -> ExamModel:
    """Update the exam blueprint/matrix."""
    exam = await ExamModel.get(exam_id)
    if not exam or exam.user_id != user_id:
        raise ValueError("Exam not found")

    topics = blueprint_data.get("topics", exam.blueprint.topics)
    matrix_data = blueprint_data.get("matrix", [])
    matrix = [
        MatrixCell(
            topic=m.get("topic", ""),
            bloom_level=m.get("bloom_level", "remember"),
            count=max(0, m.get("count", 1)),
        )
        for m in matrix_data
    ]
    total = sum(m.count for m in matrix)

    exam.blueprint = ExamBlueprint(topics=topics, matrix=matrix, total_questions=total)
    exam.updated_at = datetime.now(timezone.utc)
    await exam.save()
    return exam


async def generate_exam(exam_id: str, user_id: str) -> ExamModel:
    """Generate exam questions based on the blueprint matrix."""
    exam = await ExamModel.get(exam_id)
    if not exam or exam.user_id != user_id:
        raise ValueError("Exam not found")

    # Get reference text
    ref_text = ""
    if exam.source_type == "document" and exam.document_id:
        doc = await DocumentModel.get(exam.document_id)
        if doc:
            ref_text = doc.raw_text[:12000] if doc.raw_text else ""
    elif exam.source_type == "learning_path" and exam.learning_path_id:
        lp = await LearningPathModel.get(exam.learning_path_id)
        if lp:
            if lp.document_id:
                doc = await DocumentModel.get(lp.document_id)
                if doc and doc.raw_text:
                    ref_text = doc.raw_text[:12000]
            if not ref_text:
                parts = []
                for phase in lp.phases:
                    for lesson in phase.lessons:
                        if lesson.type == "theory" and lesson.content:
                            parts.append(lesson.content)
                ref_text = "\n\n".join(parts)[:12000]
    elif exam.description:
        ref_text = exam.description

    # Generate questions per matrix cell
    all_questions = []
    for cell in exam.blueprint.matrix:
        if cell.count <= 0:
            continue

        prompt = MATRIX_GENERATE_USER.format(
            text=ref_text,
            count=cell.count,
            topic=cell.topic,
            bloom_level=cell.bloom_level,
        )
        result = generate_json(MATRIX_GENERATE_SYSTEM, prompt, model=MODEL_HEAVY)

        for q in result.get("questions", [])[:cell.count]:
            all_questions.append(
                ExamQuestion(
                    question_id=uuid.uuid4().hex[:12],
                    type=q.get("type", "multiple_choice"),
                    text=q.get("text", ""),
                    options=q.get("options", []),
                    correct_answer=q.get("correct_answer", ""),
                    explanation=q.get("explanation", ""),
                    difficulty=q.get("difficulty", "medium"),
                    points=q.get("points", 1),
                    topic=cell.topic,
                    bloom_level=cell.bloom_level,
                )
            )

    exam.questions = all_questions
    exam.total_questions = len(all_questions)
    exam.updated_at = datetime.now(timezone.utc)
    await exam.save()
    return exam


async def get_exams(user_id: str, learning_path_id: str | None = None) -> list[dict]:
    """Get all exams for a user with attempt stats."""
    query_conditions = [ExamModel.user_id == user_id]
    if learning_path_id:
        query_conditions.append(ExamModel.learning_path_id == learning_path_id)
    exams = await ExamModel.find(*query_conditions).sort("-created_at").to_list()

    results = []
    for e in exams:
        attempts = await ExamAttemptModel.find(
            ExamAttemptModel.exam_id == str(e.id),
            ExamAttemptModel.user_id == user_id,
        ).to_list()
        best = max((a.percentage for a in attempts), default=None)
        results.append({
            "exam": e,
            "best_score": best,
            "attempt_count": len(attempts),
        })
    return results


async def get_exam(exam_id: str, user_id: str) -> ExamModel | None:
    exam = await ExamModel.get(exam_id)
    if not exam or exam.user_id != user_id:
        return None
    return exam


async def delete_exam(exam_id: str, user_id: str) -> bool:
    exam = await ExamModel.get(exam_id)
    if not exam or exam.user_id != user_id:
        return False
    await ExamAttemptModel.find(ExamAttemptModel.exam_id == exam_id).delete()
    await exam.delete()
    return True


async def submit_exam(
    exam_id: str, user_id: str, answers: list[dict], time_taken: int
) -> ExamAttemptModel:
    """Submit exam answers, auto-grade MC/short, AI-grade essays."""
    exam = await ExamModel.get(exam_id)
    if not exam or exam.user_id != user_id:
        raise ValueError("Exam not found")

    q_map = {q.question_id: q for q in exam.questions}
    graded_answers = []
    total_score = 0
    max_score = sum(q.points for q in exam.questions)

    for ans in answers:
        qid = ans.get("question_id", "")
        student_answer = ans.get("answer", "").strip()
        question = q_map.get(qid)
        if not question:
            continue

        if question.type == "multiple_choice":
            is_correct = bool(student_answer) and student_answer == question.correct_answer
            score = question.points if is_correct else 0
            feedback = question.explanation if not is_correct else "Chính xác!"
            graded_answers.append(ExamAnswer(
                question_id=qid, answer=student_answer,
                is_correct=is_correct, score=score, feedback=feedback,
            ))
            total_score += score

        elif question.type == "short_answer":
            if not student_answer:
                is_correct = False
            else:
                correct_norm = question.correct_answer.strip().lower()
                answer_norm = student_answer.lower()
                is_correct = correct_norm in answer_norm or answer_norm in correct_norm
            score = question.points if is_correct else 0
            feedback = question.explanation if not is_correct else "Chính xác!"
            graded_answers.append(ExamAnswer(
                question_id=qid, answer=student_answer,
                is_correct=is_correct, score=score, feedback=feedback,
            ))
            total_score += score

        elif question.type == "essay":
            try:
                grade_prompt = GRADE_ESSAY_USER.format(
                    question=question.text,
                    expected=question.correct_answer,
                    rubric=question.explanation,
                    answer=student_answer,
                )
                grade_result = generate_json(GRADE_ESSAY_SYSTEM, grade_prompt, model=MODEL_LIGHT)
                score = min(question.points, max(0, grade_result.get("score", 0)))
                feedback = grade_result.get("feedback", "")
            except Exception:
                score = 0
                feedback = "Không thể chấm điểm tự động."
            graded_answers.append(ExamAnswer(
                question_id=qid, answer=student_answer,
                is_correct=score >= question.points * 0.6,
                score=score, feedback=feedback,
            ))
            total_score += score

    percentage = round((total_score / max_score * 100) if max_score > 0 else 0, 1)

    attempt = ExamAttemptModel(
        user_id=user_id,
        exam_id=exam_id,
        answers=graded_answers,
        total_score=total_score,
        max_score=max_score,
        percentage=percentage,
        time_taken_seconds=time_taken,
    )
    await attempt.insert()
    return attempt


async def get_attempts(exam_id: str, user_id: str) -> list[ExamAttemptModel]:
    return await ExamAttemptModel.find(
        ExamAttemptModel.exam_id == exam_id,
        ExamAttemptModel.user_id == user_id,
    ).sort("-created_at").to_list()
