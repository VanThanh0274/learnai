from fastapi import APIRouter, UploadFile, File, Depends, HTTPException, BackgroundTasks, status
from fastapi.responses import Response
from app.middleware.auth import get_current_user
from app.models.user import User
from app.schemas.document import DocumentResponse, DocumentDetailResponse, DocumentStatusResponse
from app.services import document_service
from app.utils.achievement_hook import trigger_achievement_check
from app.config import settings

router = APIRouter(prefix="/api/documents", tags=["documents"])

ALLOWED_TYPES = {
    "application/pdf": "pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
}
MAX_FILE_SIZE = 20 * 1024 * 1024  # 20MB

# MIME type khi download
DOWNLOAD_MIME = {
    "pdf": "application/pdf",
    "docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
}


@router.post("/upload", response_model=DocumentResponse, status_code=201)
async def upload_document(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
):
    # Kiểm tra quota
    from app.models.document import DocumentModel
    doc_count = await DocumentModel.find(
        DocumentModel.user_id == str(current_user.id)
    ).count()
    if doc_count >= settings.MAX_DOCUMENTS_PER_USER:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"Đã đạt giới hạn {settings.MAX_DOCUMENTS_PER_USER} tài liệu.",
        )

    # Validate file type
    content_type = file.content_type
    if content_type not in ALLOWED_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported file type. Allowed: PDF, DOCX",
        )

    # Read file
    file_bytes = await file.read()
    if len(file_bytes) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File size exceeds 20MB limit",
        )

    file_type = ALLOWED_TYPES[content_type]

    # Create document record + lưu file local
    doc = await document_service.upload_document(
        user_id=str(current_user.id),
        file_name=file.filename,
        file_type=file_type,
        file_bytes=file_bytes,
    )

    # Process in background (extract text, embed)
    background_tasks.add_task(
        document_service.process_document, str(doc.id), file_bytes
    )

    # Cập nhật stats + trigger achievement check
    current_user.stats.documents_uploaded += 1
    await current_user.save()
    background_tasks.add_task(trigger_achievement_check, str(current_user.id))

    return DocumentResponse.from_doc(doc)


@router.get("/", response_model=list[DocumentResponse])
async def list_documents(current_user: User = Depends(get_current_user)):
    docs = await document_service.get_documents(str(current_user.id))
    return [DocumentResponse.from_doc(d) for d in docs]


@router.get("/{doc_id}", response_model=DocumentDetailResponse)
async def get_document(doc_id: str, current_user: User = Depends(get_current_user)):
    doc = await document_service.get_document(doc_id, str(current_user.id))
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    return DocumentDetailResponse.from_doc(doc)


@router.get("/{doc_id}/status", response_model=DocumentStatusResponse)
async def get_document_status(
    doc_id: str, current_user: User = Depends(get_current_user)
):
    doc = await document_service.get_document(doc_id, str(current_user.id))
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    return DocumentStatusResponse(
        id=str(doc.id),
        status=doc.status,
        error_message=doc.error_message,
        chunk_count=doc.chunk_count,
    )


@router.get("/{doc_id}/download")
async def download_document(doc_id: str, current_user: User = Depends(get_current_user)):
    """Tải xuống file gốc (PDF/DOCX)."""
    result = await document_service.get_file_bytes(doc_id, str(current_user.id))
    if not result:
        raise HTTPException(
            status_code=404,
            detail="File not found. The original file may not have been saved.",
        )
    file_bytes, file_name = result
    doc = await document_service.get_document(doc_id, str(current_user.id))
    mime = DOWNLOAD_MIME.get(doc.file_type, "application/octet-stream")
    return Response(
        content=file_bytes,
        media_type=mime,
        headers={"Content-Disposition": f'attachment; filename="{file_name}"'},
    )


@router.delete("/{doc_id}", status_code=204)
async def delete_document(
    doc_id: str, current_user: User = Depends(get_current_user)
):
    deleted = await document_service.delete_document(doc_id, str(current_user.id))
    if not deleted:
        raise HTTPException(status_code=404, detail="Document not found")
