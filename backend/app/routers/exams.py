from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import Response
from app.middleware.auth import get_current_user
from app.models.user import User
from app.schemas.exam import (
    CreateBlueprintRequest,
    UpdateBlueprintRequest,
    SubmitExamRequest,
    ExamResponse,
    ExamDetailResponse,
    ExamListItem,
    AttemptResponse,
)
from app.services import exam_service
from app.utils.pdf_generator import generate_exam_pdf
from app.utils.achievement_hook import trigger_achievement_check

router = APIRouter(prefix="/api/exams", tags=["exams"])


@router.post("/blueprint", response_model=ExamResponse, status_code=201)
async def create_blueprint(
    req: CreateBlueprintRequest,
    current_user: User = Depends(get_current_user),
):
    try:
        if req.document_id:
            exam = await exam_service.create_blueprint_from_doc(
                req.document_id, str(current_user.id), req.title
            )
        elif req.learning_path_id:
            exam = await exam_service.create_blueprint_from_path(
                req.learning_path_id, str(current_user.id), req.title
            )
        elif req.description:
            exam = await exam_service.create_blueprint_from_desc(
                req.description, str(current_user.id), req.title
            )
        else:
            raise ValueError("Provide document_id, learning_path_id, or description")
        return ExamResponse.from_doc(exam)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.put("/{exam_id}/blueprint", response_model=ExamResponse)
async def update_blueprint(
    exam_id: str,
    req: UpdateBlueprintRequest,
    current_user: User = Depends(get_current_user),
):
    try:
        exam = await exam_service.update_blueprint(
            exam_id, str(current_user.id),
            {"topics": req.topics, "matrix": [m.model_dump() for m in req.matrix]},
        )
        return ExamResponse.from_doc(exam)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/{exam_id}/generate", response_model=ExamResponse)
async def generate_exam(
    exam_id: str,
    current_user: User = Depends(get_current_user),
):
    try:
        exam = await exam_service.generate_exam(exam_id, str(current_user.id))
        return ExamResponse.from_doc(exam)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/", response_model=list[ExamListItem])
async def list_exams(
    learning_path_id: str | None = None,
    current_user: User = Depends(get_current_user),
):
    results = await exam_service.get_exams(str(current_user.id), learning_path_id=learning_path_id)
    return [
        ExamListItem.from_doc(r["exam"], r["best_score"], r["attempt_count"])
        for r in results
    ]


@router.get("/{exam_id}", response_model=ExamResponse)
async def get_exam(
    exam_id: str,
    current_user: User = Depends(get_current_user),
):
    exam = await exam_service.get_exam(exam_id, str(current_user.id))
    if not exam:
        raise HTTPException(status_code=404, detail="Exam not found")
    return ExamResponse.from_doc(exam)


@router.get("/{exam_id}/detail", response_model=ExamDetailResponse)
async def get_exam_detail(
    exam_id: str,
    current_user: User = Depends(get_current_user),
):
    exam = await exam_service.get_exam(exam_id, str(current_user.id))
    if not exam:
        raise HTTPException(status_code=404, detail="Exam not found")
    return ExamDetailResponse.from_doc(exam)


@router.get("/{exam_id}/pdf")
async def download_pdf(
    exam_id: str,
    answers: bool = False,
    current_user: User = Depends(get_current_user),
):
    exam = await exam_service.get_exam(exam_id, str(current_user.id))
    if not exam:
        raise HTTPException(status_code=404, detail="Exam not found")
    if not exam.questions:
        raise HTTPException(status_code=400, detail="No questions generated yet")

    pdf_bytes = generate_exam_pdf(exam.title, exam.questions, include_answers=answers)
    filename = f"{exam.title}.pdf"
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.delete("/{exam_id}", status_code=204)
async def delete_exam(
    exam_id: str,
    current_user: User = Depends(get_current_user),
):
    deleted = await exam_service.delete_exam(exam_id, str(current_user.id))
    if not deleted:
        raise HTTPException(status_code=404, detail="Exam not found")


@router.post("/{exam_id}/submit", response_model=AttemptResponse)
async def submit_exam(
    exam_id: str,
    req: SubmitExamRequest,
    current_user: User = Depends(get_current_user),
):
    try:
        attempt = await exam_service.submit_exam(
            exam_id, str(current_user.id),
            req.answers, req.time_taken_seconds,
        )
        # Kiểm tra achievement (perfect_score: 100%)
        await trigger_achievement_check(str(current_user.id))
        return AttemptResponse.from_doc(attempt)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/{exam_id}/attempts", response_model=list[AttemptResponse])
async def get_attempts(
    exam_id: str,
    current_user: User = Depends(get_current_user),
):
    attempts = await exam_service.get_attempts(exam_id, str(current_user.id))
    return [AttemptResponse.from_doc(a) for a in attempts]
