from fastapi import APIRouter, Depends, HTTPException
from app.middleware.auth import get_current_user
from app.models.user import User
from app.schemas.summary import (
    GenerateOutlineRequest,
    UpdateOutlineRequest,
    SummaryResponse,
)
from app.services import summary_service
from app.utils.sse import create_sse_response
from app.utils.pdf_generator import generate_pdf_from_text
from fastapi.responses import Response

router = APIRouter(prefix="/api/summaries", tags=["summaries"])


@router.post("/outline", response_model=SummaryResponse, status_code=201)
async def create_outline(
    req: GenerateOutlineRequest,
    current_user: User = Depends(get_current_user),
):
    try:
        summary = await summary_service.generate_outline(
            req.document_id, str(current_user.id)
        )
        return SummaryResponse.from_doc(summary)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.put("/{summary_id}/outline", response_model=SummaryResponse)
async def update_outline(
    summary_id: str,
    req: UpdateOutlineRequest,
    current_user: User = Depends(get_current_user),
):
    try:
        summary = await summary_service.update_outline(
            summary_id,
            str(current_user.id),
            [s.model_dump() for s in req.sections],
        )
        return SummaryResponse.from_doc(summary)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/{summary_id}/generate")
async def generate_summary(
    summary_id: str,
    current_user: User = Depends(get_current_user),
):
    try:
        stream = summary_service.generate_summary_stream(
            summary_id, str(current_user.id)
        )
        return await create_sse_response(stream)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/document/{doc_id}", response_model=SummaryResponse)
async def get_summary_for_document(
    doc_id: str,
    current_user: User = Depends(get_current_user),
):
    summary = await summary_service.get_summary_by_document(
        doc_id, str(current_user.id)
    )
    if not summary:
        raise HTTPException(status_code=404, detail="Summary not found")
    return SummaryResponse.from_doc(summary)


@router.get("/{summary_id}/export-pdf")
async def export_summary_pdf(
    summary_id: str,
    current_user: User = Depends(get_current_user),
):
    summary = await summary_service.get_summary(summary_id, str(current_user.id))
    if not summary:
        raise HTTPException(status_code=404, detail="Summary not found")
        
    doc = await summary_service.DocumentModel.get(summary.document_id)
    doc_title = doc.title if doc else "Document"
        
    pdf_bytes = generate_pdf_from_text(
        title=f"Tóm tắt: {doc_title}", 
        text_content=summary.content
    )
    
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'attachment; filename="summary_{summary_id}.pdf"'
        }
    )
