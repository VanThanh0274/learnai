from fastapi import APIRouter, Depends, HTTPException
from app.middleware.auth import get_current_user
from app.models.user import User
from app.schemas.quiz import (
    QuizOutlineRequest,
    UpdateQuizOutlineRequest,
    SubmitQuizRequest,
    QuizResponse,
    QuizDetailResponse,
    QuizListItem,
    AttemptResponse,
)
from app.services import quiz_service
from app.utils.achievement_hook import trigger_achievement_check

router = APIRouter(prefix="/api/quizzes", tags=["quizzes"])


@router.post("/outline", response_model=QuizResponse, status_code=201)
async def create_outline(
    req: QuizOutlineRequest,
    current_user: User = Depends(get_current_user),
):
    try:
        quiz = await quiz_service.generate_outline(
            req.document_id, str(current_user.id)
        )
        return QuizResponse.from_doc(quiz)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.put("/{quiz_id}/outline", response_model=QuizResponse)
async def update_outline(
    quiz_id: str,
    req: UpdateQuizOutlineRequest,
    current_user: User = Depends(get_current_user),
):
    try:
        quiz = await quiz_service.update_outline(
            quiz_id,
            str(current_user.id),
            [s.model_dump() for s in req.sections],
        )
        return QuizResponse.from_doc(quiz)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/{quiz_id}/generate", response_model=QuizResponse)
async def generate_questions(
    quiz_id: str,
    current_user: User = Depends(get_current_user),
):
    try:
        quiz = await quiz_service.generate_questions(
            quiz_id, str(current_user.id)
        )
        return QuizResponse.from_doc(quiz)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/", response_model=list[QuizListItem])
async def list_quizzes(
    current_user: User = Depends(get_current_user),
):
    results = await quiz_service.get_quizzes(str(current_user.id))
    return [
        QuizListItem.from_doc(r["quiz"], r["best_score"], r["attempt_count"])
        for r in results
    ]


@router.get("/{quiz_id}", response_model=QuizResponse)
async def get_quiz(
    quiz_id: str,
    current_user: User = Depends(get_current_user),
):
    quiz = await quiz_service.get_quiz(quiz_id, str(current_user.id))
    if not quiz:
        raise HTTPException(status_code=404, detail="Quiz not found")
    return QuizResponse.from_doc(quiz)


@router.get("/{quiz_id}/detail", response_model=QuizDetailResponse)
async def get_quiz_detail(
    quiz_id: str,
    current_user: User = Depends(get_current_user),
):
    """Get quiz with full answers — for review after attempt."""
    quiz = await quiz_service.get_quiz(quiz_id, str(current_user.id))
    if not quiz:
        raise HTTPException(status_code=404, detail="Quiz not found")
    return QuizDetailResponse.from_doc(quiz)


@router.delete("/{quiz_id}", status_code=204)
async def delete_quiz(
    quiz_id: str,
    current_user: User = Depends(get_current_user),
):
    deleted = await quiz_service.delete_quiz(quiz_id, str(current_user.id))
    if not deleted:
        raise HTTPException(status_code=404, detail="Quiz not found")


@router.post("/{quiz_id}/submit", response_model=AttemptResponse)
async def submit_quiz(
    quiz_id: str,
    req: SubmitQuizRequest,
    current_user: User = Depends(get_current_user),
):
    try:
        attempt = await quiz_service.submit_quiz(
            quiz_id,
            str(current_user.id),
            req.answers,
            req.time_taken_seconds,
        )
        # Cập nhật stats
        current_user.stats.quizzes_completed += 1
        await current_user.save()
        # Kiểm tra achievement (perfect_score: 100%)
        await trigger_achievement_check(str(current_user.id))
        return AttemptResponse.from_doc(attempt)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/{quiz_id}/attempts", response_model=list[AttemptResponse])
async def get_attempts(
    quiz_id: str,
    current_user: User = Depends(get_current_user),
):
    attempts = await quiz_service.get_attempts(quiz_id, str(current_user.id))
    return [AttemptResponse.from_doc(a) for a in attempts]
