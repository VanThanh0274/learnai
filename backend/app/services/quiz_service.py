import json
import uuid
from datetime import datetime, timezone

from app.models.quiz import QuizModel, QuizQuestion, QuizAttemptModel, QuizAnswer
from app.models.document import DocumentModel
from app.ai.llm_client import generate_json, MODEL_LIGHT, MODEL_HEAVY
from app.ai.prompts.quiz import (
    OUTLINE_SYSTEM,
    OUTLINE_USER,
    GENERATE_SYSTEM,
    GENERATE_USER,
    GRADE_ESSAY_SYSTEM,
    GRADE_ESSAY_USER,
)
from app.utils.answer_checker import check_answer


async def generate_outline(document_id: str, user_id: str) -> QuizModel:
    """Generate a quiz topic outline from a document."""
    doc = await DocumentModel.get(document_id)
    if not doc or doc.user_id != user_id:
        raise ValueError("Document not found")
    if doc.status != "ready":
        raise ValueError("Document is not ready")

    existing = await QuizModel.find_one(
        QuizModel.document_id == document_id,
        QuizModel.user_id == user_id,
    )

    text = doc.raw_text[:8000] if doc.raw_text else ""
    prompt = OUTLINE_USER.format(text=text)
    result = generate_json(OUTLINE_SYSTEM, prompt, model=MODEL_LIGHT)

    sections = result.get("sections", [])
    outline_data = [
        {
            "topic": s.get("topic", ""),
            "mc_count": s.get("mc_count", 3),
            "short_count": s.get("short_count", 1),
            "essay_count": s.get("essay_count", 0),
            "confirmed": False,
        }
        for s in sections
    ]

    if existing:
        existing.outline_data = outline_data
        existing.questions = []
        existing.total_questions = 0
        existing.updated_at = datetime.now(timezone.utc)
        await existing.save()
        return existing

    quiz = QuizModel(
        user_id=user_id,
        document_id=document_id,
        title=doc.title,
        outline_data=outline_data,
    )
    await quiz.insert()
    return quiz


async def update_outline(quiz_id: str, user_id: str, sections: list[dict]) -> QuizModel:
    """Update the quiz outline."""
    quiz = await QuizModel.get(quiz_id)
    if not quiz or quiz.user_id != user_id:
        raise ValueError("Quiz not found")

    quiz.outline_data = [
        {
            "topic": s.get("topic", ""),
            "mc_count": s.get("mc_count", 3),
            "short_count": s.get("short_count", 1),
            "essay_count": s.get("essay_count", 0),
            "confirmed": s.get("confirmed", False),
        }
        for s in sections
    ]
    quiz.updated_at = datetime.now(timezone.utc)
    await quiz.save()
    return quiz


async def generate_questions(quiz_id: str, user_id: str) -> QuizModel:
    """Generate quiz questions based on the confirmed outline."""
    quiz = await QuizModel.get(quiz_id)
    if not quiz or quiz.user_id != user_id:
        raise ValueError("Quiz not found")

    doc = await DocumentModel.get(quiz.document_id)
    if not doc:
        raise ValueError("Document not found")

    outline_text = json.dumps(quiz.outline_data, ensure_ascii=False, indent=2)
    text = doc.raw_text[:12000] if doc.raw_text else ""
    prompt = GENERATE_USER.format(text=text, outline=outline_text)

    result = generate_json(GENERATE_SYSTEM, prompt, model=MODEL_HEAVY)

    questions = []
    for q in result.get("questions", []):
        questions.append(
            QuizQuestion(
                question_id=uuid.uuid4().hex[:12],
                type=q.get("type", "multiple_choice"),
                text=q.get("text", ""),
                options=q.get("options", []),
                correct_answer=q.get("correct_answer", ""),
                explanation=q.get("explanation", ""),
                difficulty=q.get("difficulty", "medium"),
                points=q.get("points", 1),
                topic=q.get("topic", ""),
            )
        )

    quiz.questions = questions
    quiz.total_questions = len(questions)
    quiz.updated_at = datetime.now(timezone.utc)
    await quiz.save()
    return quiz


async def get_quizzes(user_id: str) -> list[dict]:
    """Get all quizzes for a user, with attempt stats."""
    quizzes = await QuizModel.find(
        QuizModel.user_id == user_id,
    ).sort("-created_at").to_list()

    results = []
    for q in quizzes:
        attempts = await QuizAttemptModel.find(
            QuizAttemptModel.quiz_id == str(q.id),
            QuizAttemptModel.user_id == user_id,
        ).to_list()

        best = max((a.percentage for a in attempts), default=None)
        results.append({
            "quiz": q,
            "best_score": best,
            "attempt_count": len(attempts),
        })
    return results


async def get_quiz(quiz_id: str, user_id: str) -> QuizModel | None:
    """Get a single quiz."""
    quiz = await QuizModel.get(quiz_id)
    if not quiz or quiz.user_id != user_id:
        return None
    return quiz


async def delete_quiz(quiz_id: str, user_id: str) -> bool:
    """Delete a quiz and its attempts."""
    quiz = await QuizModel.get(quiz_id)
    if not quiz or quiz.user_id != user_id:
        return False

    # Delete all attempts
    await QuizAttemptModel.find(
        QuizAttemptModel.quiz_id == quiz_id,
    ).delete()

    await quiz.delete()
    return True


async def submit_quiz(
    quiz_id: str, user_id: str, answers: list[dict], time_taken: int
) -> QuizAttemptModel:
    """Submit quiz answers, auto-grade MC/short, AI-grade essays."""
    quiz = await QuizModel.get(quiz_id)
    if not quiz or quiz.user_id != user_id:
        raise ValueError("Quiz not found")

    # Build lookup: question_id → QuizQuestion
    q_map = {q.question_id: q for q in quiz.questions}

    graded_answers = []
    total_score = 0
    max_score = sum(q.points for q in quiz.questions)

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

            graded_answers.append(QuizAnswer(
                question_id=qid,
                answer=student_answer,
                is_correct=is_correct,
                score=score,
                feedback=feedback,
            ))
            total_score += score

        elif question.type == "short_answer":
            # Flexible answer checking
            if not student_answer:
                is_correct = False
                feedback = question.explanation
            else:
                is_correct, reason = check_answer(student_answer, question.correct_answer)
                feedback = reason if is_correct else question.explanation
            score = question.points if is_correct else 0

            graded_answers.append(QuizAnswer(
                question_id=qid,
                answer=student_answer,
                is_correct=is_correct,
                score=score,
                feedback=feedback,
            ))
            total_score += score

        elif question.type == "essay":
            # AI grading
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
                feedback = "Không thể chấm điểm tự động. Vui lòng xem lại."

            graded_answers.append(QuizAnswer(
                question_id=qid,
                answer=student_answer,
                is_correct=score >= question.points * 0.6,
                score=score,
                feedback=feedback,
            ))
            total_score += score

    percentage = round((total_score / max_score * 100) if max_score > 0 else 0, 1)

    attempt = QuizAttemptModel(
        user_id=user_id,
        quiz_id=quiz_id,
        answers=graded_answers,
        total_score=total_score,
        max_score=max_score,
        percentage=percentage,
        time_taken_seconds=time_taken,
    )
    await attempt.insert()
    return attempt


async def get_attempts(quiz_id: str, user_id: str) -> list[QuizAttemptModel]:
    """Get all attempts for a quiz."""
    return await QuizAttemptModel.find(
        QuizAttemptModel.quiz_id == quiz_id,
        QuizAttemptModel.user_id == user_id,
    ).sort("-created_at").to_list()
