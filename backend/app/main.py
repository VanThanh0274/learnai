from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import Response
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded

from app.config import settings
from app.database import init_db, close_db
from app.routers import auth, documents, summaries, chat, dashboard, flashcards, quizzes, solver, learning_paths, exams, admin, search
from app.utils.logger import setup_logging, get_logger

setup_logging(settings.DEBUG)
logger = get_logger(__name__)

# Rate limiter
limiter = Limiter(key_func=get_remote_address, default_limits=["100/minute"])


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        response: Response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["X-XSS-Protection"] = "1; mode=block"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        return response


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    logger.info("Starting LearnAI backend...")
    await init_db()
    await create_indexes()
    logger.info("Database initialized, indexes created.")
    yield
    # Shutdown
    await close_db()
    logger.info("Shutdown complete.")


async def create_indexes():
    """Create MongoDB indexes for performance."""
    from app.models.document import DocumentModel
    from app.models.conversation import ConversationModel
    from app.models.summary import SummaryModel
    from app.models.flashcard import FlashcardSetModel
    from app.models.quiz import QuizModel, QuizAttemptModel
    from app.models.exam import ExamModel, ExamAttemptModel
    from app.models.learning_path import LearningPathModel

    try:
        # All user-scoped collections: index on user_id
        for model in [DocumentModel, ConversationModel, SummaryModel,
                      FlashcardSetModel, QuizModel, QuizAttemptModel,
                      ExamModel, ExamAttemptModel, LearningPathModel]:
            await model.get_motor_collection().create_index("user_id")

        # Document-scoped lookups
        await SummaryModel.get_motor_collection().create_index("document_id")
        await ConversationModel.get_motor_collection().create_index("document_id")
        await FlashcardSetModel.get_motor_collection().create_index("document_id")
        await QuizModel.get_motor_collection().create_index("document_id")
        await ExamModel.get_motor_collection().create_index("document_id")
        await LearningPathModel.get_motor_collection().create_index("document_id")

        # Attempt lookups by parent
        await QuizAttemptModel.get_motor_collection().create_index("quiz_id")
        await ExamAttemptModel.get_motor_collection().create_index("exam_id")
    except Exception as e:
        logger.warning(f"Index creation warning (non-fatal): {e}")



app = FastAPI(
    title=settings.APP_NAME,
    version="1.0.0",
    lifespan=lifespan,
)

# State for rate limiter
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# Middleware (order matters — last added = first executed)
app.add_middleware(SecurityHeadersMiddleware)
app.add_middleware(GZipMiddleware, minimum_size=1000)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.FRONTEND_URL],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routers
app.include_router(auth.router)
app.include_router(documents.router)
app.include_router(summaries.router)
app.include_router(chat.router)
app.include_router(dashboard.router)
app.include_router(flashcards.router)
app.include_router(quizzes.router)
app.include_router(solver.router)
app.include_router(learning_paths.router)
app.include_router(exams.router)
app.include_router(admin.router)
app.include_router(search.router)


@app.get("/health")
async def health_check():
    return {"status": "ok"}
