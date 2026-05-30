import os
import uuid
import shutil
from datetime import datetime, timezone
from pathlib import Path
from app.models.document import DocumentModel
from app.models.summary import SummaryModel
from app.models.flashcard import FlashcardSetModel
from app.models.quiz import QuizModel, QuizAttemptModel
from app.models.conversation import ConversationModel
from app.utils.file_processor import extract_text
from app.ai.rag import chunk_text, add_chunks, delete_collection
from app.config import settings
import logging

logger = logging.getLogger(__name__)


def _get_upload_path(user_id: str, doc_id: str, file_type: str) -> str:
    """Tạo đường dẫn lưu file gốc: uploads/{user_id}/{doc_id}.{ext}"""
    upload_dir = Path(settings.UPLOAD_DIR) / user_id
    upload_dir.mkdir(parents=True, exist_ok=True)
    return str(upload_dir / f"{doc_id}.{file_type}")


def save_file_to_disk(user_id: str, doc_id: str, file_type: str, file_bytes: bytes) -> str:
    """Lưu file bytes vào local disk. Trả về đường dẫn."""
    file_path = _get_upload_path(user_id, doc_id, file_type)
    with open(file_path, "wb") as f:
        f.write(file_bytes)
    return file_path


def delete_file_from_disk(file_path: str) -> None:
    """Xoá file khỏi disk nếu tồn tại."""
    try:
        if file_path and os.path.exists(file_path):
            os.remove(file_path)
    except Exception as e:
        logger.warning(f"Could not delete file {file_path}: {e}")


async def upload_document(
    user_id: str, file_name: str, file_type: str, file_bytes: bytes
) -> DocumentModel:
    """Create document record and return it. Processing happens in background."""
    title = file_name.rsplit(".", 1)[0] if "." in file_name else file_name

    doc = DocumentModel(
        user_id=user_id,
        title=title,
        file_name=file_name,
        file_type=file_type,
        file_size_bytes=len(file_bytes),
        status="processing",
    )
    await doc.insert()

    # Lưu file gốc vào disk ngay lập tức
    try:
        file_path = save_file_to_disk(user_id, str(doc.id), file_type, file_bytes)
        doc.file_path = file_path
        await doc.save()
    except Exception as e:
        logger.warning(f"Could not save original file: {e}")

    return doc


async def process_document(doc_id: str, file_bytes: bytes):
    """Extract text, chunk, embed, store in ChromaDB."""
    doc = await DocumentModel.get(doc_id)
    if not doc:
        return

    try:
        # Extract text
        raw_text = extract_text(file_bytes, doc.file_type)
        if not raw_text.strip():
            doc.status = "error"
            doc.error_message = "Could not extract text from document"
            doc.updated_at = datetime.now(timezone.utc)
            await doc.save()
            return

        # Chunk and embed
        chunks = chunk_text(raw_text)
        collection_id = f"doc_{doc.id}"
        chunk_count = add_chunks(collection_id, chunks)

        # Update document
        doc.raw_text = raw_text
        doc.chunk_count = chunk_count
        doc.chroma_collection_id = collection_id
        doc.status = "ready"
        doc.updated_at = datetime.now(timezone.utc)
        await doc.save()

    except Exception as e:
        import traceback
        err_detail = f"{type(e).__name__}: {e}"
        full_trace = traceback.format_exc()
        logging.getLogger(__name__).error(f"Document processing failed for {doc_id}:\n{full_trace}")
        doc.status = "error"
        doc.error_message = err_detail[:500]
        doc.updated_at = datetime.now(timezone.utc)
        await doc.save()


async def get_documents(user_id: str) -> list[DocumentModel]:
    """Get all documents for a user (without raw_text for performance)."""
    return await DocumentModel.find(
        DocumentModel.user_id == user_id
    ).sort(-DocumentModel.created_at).to_list()


async def get_document(doc_id: str, user_id: str) -> DocumentModel | None:
    """Get a single document if it belongs to the user."""
    doc = await DocumentModel.get(doc_id)
    if doc and doc.user_id == user_id:
        return doc
    return None


async def delete_document(doc_id: str, user_id: str) -> bool:
    """
    Xoá document và toàn bộ dữ liệu liên quan:
    - ChromaDB collection
    - File gốc trên disk
    - Summary, Flashcard sets, Quiz + attempts, Conversations
    """
    doc = await DocumentModel.get(doc_id)
    if not doc or doc.user_id != user_id:
        return False

    # 1. Xoá ChromaDB collection
    if doc.chroma_collection_id:
        delete_collection(doc.chroma_collection_id)

    # 2. Xoá file gốc trên disk
    if doc.file_path:
        delete_file_from_disk(doc.file_path)

    # 3. Xoá Summary
    await SummaryModel.find(SummaryModel.document_id == doc_id).delete()

    # 4. Xoá Flashcard sets
    await FlashcardSetModel.find(FlashcardSetModel.document_id == doc_id).delete()

    # 5. Xoá Quiz và attempts liên quan
    quizzes = await QuizModel.find(QuizModel.document_id == doc_id).to_list()
    for q in quizzes:
        await QuizAttemptModel.find(QuizAttemptModel.quiz_id == str(q.id)).delete()
    await QuizModel.find(QuizModel.document_id == doc_id).delete()

    # 6. Xoá Conversations
    await ConversationModel.find(
        ConversationModel.document_ids == doc_id
    ).delete()

    # 7. Xoá document record
    await doc.delete()
    return True


async def get_file_bytes(doc_id: str, user_id: str) -> tuple[bytes, str] | None:
    """Lấy bytes của file gốc để download. Trả về (bytes, filename) hoặc None."""
    doc = await DocumentModel.get(doc_id)
    if not doc or doc.user_id != user_id:
        return None
    if not doc.file_path or not os.path.exists(doc.file_path):
        return None
    with open(doc.file_path, "rb") as f:
        return f.read(), doc.file_name
