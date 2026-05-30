from pydantic_settings import BaseSettings
from pydantic import field_validator
from typing import Optional


class Settings(BaseSettings):
    # MongoDB
    MONGODB_URI: str = "mongodb://localhost:27017"
    MONGODB_DB_NAME: str = "learnai"

    # JWT
    JWT_SECRET: str = "change-me-in-production"
    JWT_ALGORITHM: str = "HS256"
    JWT_ACCESS_EXPIRY_MINUTES: int = 60
    JWT_REFRESH_EXPIRY_DAYS: int = 7

    # Gemini API Key
    GEMINI_API_KEY: str = ""

    # ChromaDB
    CHROMA_HOST: Optional[str] = None
    CHROMA_API_KEY: Optional[str] = None
    CHROMA_TENANT: Optional[str] = None
    CHROMA_DATABASE: Optional[str] = None

    # Embedding
    EMBEDDING_MODEL: str = "sentence-transformers/all-MiniLM-L6-v2"

    # CORS
    FRONTEND_URL: str = "http://localhost:5173"

    # App
    APP_NAME: str = "LearnAI"
    DEBUG: bool = False

    # Email (Resend)
    RESEND_API_KEY: str = ""
    RESEND_FROM_EMAIL: str = "noreply@learnai.app"

    # Quota
    MAX_DOCUMENTS_PER_USER: int = 50

    # File storage
    UPLOAD_DIR: str = "uploads"

    @field_validator("JWT_SECRET")
    @classmethod
    def jwt_secret_must_be_strong(cls, v: str) -> str:
        if v == "change-me-in-production" or len(v) < 16:
            import warnings
            warnings.warn(
                "\u26a0\ufe0f  JWT_SECRET đang d\u00f9ng gi\u00e1 tr\u1ecb m\u1eb7c đ\u1ecbnh! "
                "H\u00e3y đ\u1ed5i JWT_SECRET trong file .env tr\u01b0\u1edbc khi deploy.",
                UserWarning,
                stacklevel=2,
            )
        return v

    model_config = {"env_file": ".env", "env_file_encoding": "utf-8"}


settings = Settings()
