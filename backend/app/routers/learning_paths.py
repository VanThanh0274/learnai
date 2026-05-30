from fastapi import APIRouter, Depends, HTTPException
from app.middleware.auth import get_current_user
from app.models.user import User
from app.schemas.learning_path import (
    CreateOutlineRequest,
    LearningPathResponse,
    LearningPathListItem,
    UpdateOutlineRequest,
    LessonContentResponse,
    CompleteLessonRequest,
    CompleteLessonResponse,
    EndSessionResponse,
    ProgressSchema,
)
from app.services import learning_path_service
from app.utils.sse import create_sse_response
from app.utils.achievement_hook import trigger_achievement_check

router = APIRouter(prefix="/api/learning-paths", tags=["learning-paths"])


@router.post("/outline", response_model=LearningPathResponse)
async def generate_outline(
    req: CreateOutlineRequest,
    current_user: User = Depends(get_current_user),
):
    try:
        lp = await learning_path_service.generate_outline(
            name=req.name,
            description=req.description,
            user_id=str(current_user.id),
            document_id=req.document_id,
        )
        return LearningPathResponse.from_doc(lp)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.put("/{path_id}/outline", response_model=LearningPathResponse)
async def update_outline(
    path_id: str,
    req: UpdateOutlineRequest,
    current_user: User = Depends(get_current_user),
):
    try:
        lp = await learning_path_service.update_outline(
            path_id, str(current_user.id),
            [p.model_dump() for p in req.phases],
        )
        return LearningPathResponse.from_doc(lp)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/{path_id}/generate", response_model=LearningPathResponse)
async def generate_path(
    path_id: str,
    current_user: User = Depends(get_current_user),
):
    try:
        lp = await learning_path_service.generate_path(
            path_id, str(current_user.id)
        )
        return LearningPathResponse.from_doc(lp)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/", response_model=list[LearningPathListItem])
async def list_paths(
    current_user: User = Depends(get_current_user),
):
    paths = await learning_path_service.get_paths(str(current_user.id))
    return [LearningPathListItem.from_doc(p) for p in paths]


@router.get("/{path_id}", response_model=LearningPathResponse)
async def get_path(
    path_id: str,
    current_user: User = Depends(get_current_user),
):
    lp = await learning_path_service.get_path(path_id, str(current_user.id))
    if not lp:
        raise HTTPException(status_code=404, detail="Learning path not found")
    return LearningPathResponse.from_doc(lp)


@router.delete("/{path_id}")
async def delete_path(
    path_id: str,
    current_user: User = Depends(get_current_user),
):
    deleted = await learning_path_service.delete_path(path_id, str(current_user.id))
    if not deleted:
        raise HTTPException(status_code=404, detail="Learning path not found")
    return {"ok": True}


@router.post("/{path_id}/lessons/{lesson_id}/generate")
async def generate_lesson(
    path_id: str,
    lesson_id: str,
    current_user: User = Depends(get_current_user),
):
    try:
        result_type, data = await learning_path_service.generate_lesson_content(
            path_id, str(current_user.id), lesson_id
        )

        if result_type == "theory":
            # Stream theory content via SSE
            return await create_sse_response(data)
        else:
            # Exercise or cached: return lesson content directly
            return LessonContentResponse(
                lesson_id=data.lesson_id,
                type=data.type,
                title=data.title,
                content=data.content,
                completed=data.completed,
                last_results=data.last_results,
            )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/{path_id}/lessons/{lesson_id}")
async def get_lesson(
    path_id: str,
    lesson_id: str,
    current_user: User = Depends(get_current_user),
):
    lesson = await learning_path_service.get_lesson_content(
        path_id, str(current_user.id), lesson_id
    )
    if not lesson:
        raise HTTPException(status_code=404, detail="Lesson not found")
    return LessonContentResponse(
        lesson_id=lesson.lesson_id,
        type=lesson.type,
        title=lesson.title,
        content=lesson.content,
    )


@router.post("/{path_id}/lessons/{lesson_id}/complete")
async def complete_lesson(
    path_id: str,
    lesson_id: str,
    req: CompleteLessonRequest,
    current_user: User = Depends(get_current_user),
):
    try:
        result = await learning_path_service.complete_lesson(
            path_id, str(current_user.id), lesson_id,
            answers=[a for a in (req.answers or [])],
            time_spent_minutes=req.time_spent_minutes,
        )
        # Cập nhật tổng thời gian học vào user stats
        if req.time_spent_minutes:
            current_user.stats.total_study_time_minutes += req.time_spent_minutes
            await current_user.save()
        # Kiểm tra achievement (path_complete)
        await trigger_achievement_check(str(current_user.id))
        return result
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/{path_id}/end-session")
async def end_session(
    path_id: str,
    req: dict,
    current_user: User = Depends(get_current_user),
):
    try:
        result = await learning_path_service.end_session(
            path_id, str(current_user.id),
            session_time_minutes=req.get("session_time_minutes", 0),
        )
        return result
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
