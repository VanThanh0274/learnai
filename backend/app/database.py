from beanie import init_beanie
from motor.motor_asyncio import AsyncIOMotorClient
from app.config import settings

_motor_client: AsyncIOMotorClient | None = None


async def init_db():
    """Initialize MongoDB connection and Beanie ODM."""
    global _motor_client
    _motor_client = AsyncIOMotorClient(settings.MONGODB_URI)
    db = _motor_client[settings.MONGODB_DB_NAME]

    # Import all document models here for Beanie init
    from app.models.user import User
    from app.models.document import DocumentModel
    from app.models.summary import SummaryModel
    from app.models.conversation import ConversationModel
    from app.models.flashcard import FlashcardSetModel
    from app.models.quiz import QuizModel, QuizAttemptModel
    from app.models.solution import SolutionModel
    from app.models.learning_path import LearningPathModel
    from app.models.exam import ExamModel, ExamAttemptModel

    await init_beanie(
        database=db,
        document_models=[
            User,
            DocumentModel,
            SummaryModel,
            ConversationModel,
            FlashcardSetModel,
            QuizModel,
            QuizAttemptModel,
            SolutionModel,
            LearningPathModel,
            ExamModel,
            ExamAttemptModel,
        ],
    )


async def close_db():
    """Close MongoDB connection."""
    global _motor_client
    if _motor_client:
        _motor_client.close()
        _motor_client = None


def get_chroma_client():
    """Get ChromaDB client (Cloud for prod, persistent for dev)."""
    import chromadb
    import os

    # Chroma Cloud (production) — requires chromadb >= 1.0.0
    if settings.CHROMA_TENANT and settings.CHROMA_API_KEY:
        try:
            return chromadb.CloudClient(
                tenant=settings.CHROMA_TENANT,
                database=settings.CHROMA_DATABASE or "default_database",
                api_key=settings.CHROMA_API_KEY,
            )
        except Exception as e:
            import logging
            logging.getLogger(__name__).warning(
                f"Chroma Cloud connection failed, falling back to local: {e}"
            )

    # Persistent local client for development
    persist_dir = os.path.join(os.path.dirname(os.path.dirname(__file__)), "chroma_data")
    return chromadb.PersistentClient(path=persist_dir)
