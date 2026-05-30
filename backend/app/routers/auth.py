from datetime import datetime, timezone, timedelta
import secrets
from fastapi import APIRouter, HTTPException, status, Depends, BackgroundTasks
from app.models.user import User
from app.schemas.auth import (
    RegisterRequest,
    LoginRequest,
    TokenResponse,
    RefreshRequest,
    UserResponse,
    UpdateProfileRequest,
)
from app.utils.security import (
    hash_password,
    verify_password,
    create_access_token,
    create_refresh_token,
    decode_token,
)
from app.utils.email import send_reset_password_email, send_verification_email
from app.middleware.auth import get_current_user
from pydantic import BaseModel

router = APIRouter(prefix="/api/auth", tags=["auth"])


# ───────── Schemas bổ sung ─────────

class ForgotPasswordRequest(BaseModel):
    email: str

class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str

class VerifyEmailRequest(BaseModel):
    token: str

class ResendVerifyRequest(BaseModel):
    email: str


# ───────── Endpoints ─────────

@router.post("/register", response_model=TokenResponse, status_code=201)
async def register(req: RegisterRequest, background_tasks: BackgroundTasks):
    # Check if email already exists
    existing = await User.find_one(User.email == req.email)
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered",
        )

    verify_token = secrets.token_urlsafe(32)

    user = User(
        email=req.email,
        username=req.username,
        password_hash=hash_password(req.password),
        email_verified=False,
        verify_token=verify_token,
    )
    await user.insert()

    # Gửi email xác minh (non-blocking)
    background_tasks.add_task(
        send_verification_email, req.email, req.username, verify_token
    )

    access_token = create_access_token(str(user.id))
    refresh_token = create_refresh_token(str(user.id))

    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        user=UserResponse.from_user(user).model_dump(),
    )


@router.post("/login", response_model=TokenResponse)
async def login(req: LoginRequest):
    user = await User.find_one(User.email == req.email.lower())
    if not user or not verify_password(req.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )

    access_token = create_access_token(str(user.id))
    refresh_token = create_refresh_token(str(user.id))

    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        user=UserResponse.from_user(user).model_dump(),
    )


@router.post("/refresh", response_model=TokenResponse)
async def refresh_token(req: RefreshRequest):
    payload = decode_token(req.refresh_token)
    if not payload or payload.get("type") != "refresh":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid refresh token",
        )

    user = await User.get(payload["sub"])
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found",
        )

    access_token = create_access_token(str(user.id))
    refresh_token = create_refresh_token(str(user.id))

    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        user=UserResponse.from_user(user).model_dump(),
    )


@router.get("/me", response_model=UserResponse)
async def get_me(current_user: User = Depends(get_current_user)):
    return UserResponse.from_user(current_user)


@router.put("/me", response_model=UserResponse)
async def update_me(
    req: UpdateProfileRequest, current_user: User = Depends(get_current_user)
):
    if req.username is not None:
        current_user.username = req.username
    if req.avatar_url is not None:
        current_user.avatar_url = req.avatar_url

    current_user.updated_at = datetime.now(timezone.utc)
    await current_user.save()

    return UserResponse.from_user(current_user)


# ───────── Quên mật khẩu ─────────

@router.post("/forgot-password", status_code=200)
async def forgot_password(req: ForgotPasswordRequest, background_tasks: BackgroundTasks):
    """
    Gửi email đặt lại mật khẩu.
    Luôn trả về 200 dù email không tồn tại (tránh enumeration attack).
    """
    user = await User.find_one(User.email == req.email.lower().strip())
    if user:
        reset_token = secrets.token_urlsafe(32)
        user.reset_token = reset_token
        user.reset_token_expires = datetime.now(timezone.utc) + timedelta(hours=1)
        user.updated_at = datetime.now(timezone.utc)
        await user.save()

        background_tasks.add_task(
            send_reset_password_email, user.email, user.username, reset_token
        )

    return {"message": "Nếu email tồn tại, bạn sẽ nhận được hướng dẫn đặt lại mật khẩu."}


@router.post("/reset-password", status_code=200)
async def reset_password(req: ResetPasswordRequest):
    """Đặt lại mật khẩu bằng token từ email."""
    if not req.new_password or len(req.new_password) < 6:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Mật khẩu phải có ít nhất 6 ký tự",
        )

    user = await User.find_one(User.reset_token == req.token)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Token không hợp lệ hoặc đã hết hạn",
        )

    now = datetime.now(timezone.utc)
    if not user.reset_token_expires or user.reset_token_expires < now:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Token đã hết hạn. Vui lòng yêu cầu đặt lại mật khẩu mới.",
        )

    user.password_hash = hash_password(req.new_password)
    user.reset_token = None
    user.reset_token_expires = None
    user.updated_at = now
    await user.save()

    return {"message": "Đặt lại mật khẩu thành công. Vui lòng đăng nhập."}


# ───────── Xác minh Email ─────────

@router.post("/verify-email", status_code=200)
async def verify_email(req: VerifyEmailRequest):
    """Xác minh email bằng token từ email đăng ký."""
    user = await User.find_one(User.verify_token == req.token)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Token xác minh không hợp lệ hoặc đã được sử dụng",
        )

    user.email_verified = True
    user.verify_token = None
    user.updated_at = datetime.now(timezone.utc)
    await user.save()

    return {"message": "Email đã được xác minh thành công!"}


@router.post("/resend-verification", status_code=200)
async def resend_verification(req: ResendVerifyRequest, background_tasks: BackgroundTasks):
    """Gửi lại email xác minh."""
    user = await User.find_one(User.email == req.email.lower().strip())
    if user and not user.email_verified:
        verify_token = secrets.token_urlsafe(32)
        user.verify_token = verify_token
        user.updated_at = datetime.now(timezone.utc)
        await user.save()

        background_tasks.add_task(
            send_verification_email, user.email, user.username, verify_token
        )

    return {"message": "Nếu email chưa được xác minh, bạn sẽ nhận được email mới."}
