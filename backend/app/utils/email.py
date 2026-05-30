"""
Email utility using Resend API.
Docs: https://resend.com/docs/send-with-python
"""
import resend
from app.config import settings
from app.utils.logger import get_logger

logger = get_logger(__name__)


def _init_resend():
    if not settings.RESEND_API_KEY:
        logger.warning("[Email] RESEND_API_KEY not configured — emails will be skipped.")
        return False
    resend.api_key = settings.RESEND_API_KEY
    return True


async def send_reset_password_email(to_email: str, username: str, reset_token: str) -> bool:
    """Gửi email đặt lại mật khẩu."""
    if not _init_resend():
        logger.info(f"[Email] Skipped reset email to {to_email} (no API key)")
        return False

    reset_url = f"{settings.FRONTEND_URL}/reset-password?token={reset_token}"

    html = f"""
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; border-radius: 12px 12px 0 0;">
            <h1 style="color: white; margin: 0; font-size: 24px;">🎓 LearnAI</h1>
        </div>
        <div style="background: #f9fafb; padding: 30px; border-radius: 0 0 12px 12px; border: 1px solid #e5e7eb;">
            <h2 style="color: #1f2937;">Đặt lại mật khẩu</h2>
            <p style="color: #4b5563;">Xin chào <strong>{username}</strong>,</p>
            <p style="color: #4b5563;">Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản của bạn.</p>
            <div style="text-align: center; margin: 30px 0;">
                <a href="{reset_url}"
                   style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                          color: white; padding: 14px 32px; border-radius: 8px;
                          text-decoration: none; font-weight: bold; font-size: 16px;">
                    Đặt lại mật khẩu
                </a>
            </div>
            <p style="color: #6b7280; font-size: 14px;">
                Link này có hiệu lực trong <strong>1 giờ</strong>.<br>
                Nếu bạn không yêu cầu đặt lại mật khẩu, hãy bỏ qua email này.
            </p>
            <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 20px 0;">
            <p style="color: #9ca3af; font-size: 12px; text-align: center;">
                © 2025 LearnAI — Nền tảng học tập AI
            </p>
        </div>
    </div>
    """

    try:
        params = resend.Emails.SendParams(
            from_email=settings.RESEND_FROM_EMAIL,
            to=[to_email],
            subject="[LearnAI] Đặt lại mật khẩu của bạn",
            html=html,
        )
        resend.Emails.send(params)
        logger.info(f"[Email] Reset password email sent to {to_email}")
        return True
    except Exception as e:
        logger.error(f"[Email] Failed to send reset email: {e}")
        return False


async def send_verification_email(to_email: str, username: str, verify_token: str) -> bool:
    """Gửi email xác minh tài khoản."""
    if not _init_resend():
        logger.info(f"[Email] Skipped verification email to {to_email} (no API key)")
        return False

    verify_url = f"{settings.FRONTEND_URL}/verify-email?token={verify_token}"

    html = f"""
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; border-radius: 12px 12px 0 0;">
            <h1 style="color: white; margin: 0; font-size: 24px;">🎓 LearnAI</h1>
        </div>
        <div style="background: #f9fafb; padding: 30px; border-radius: 0 0 12px 12px; border: 1px solid #e5e7eb;">
            <h2 style="color: #1f2937;">Xác minh tài khoản</h2>
            <p style="color: #4b5563;">Xin chào <strong>{username}</strong>,</p>
            <p style="color: #4b5563;">Cảm ơn bạn đã đăng ký LearnAI! Vui lòng xác minh địa chỉ email để kích hoạt tài khoản.</p>
            <div style="text-align: center; margin: 30px 0;">
                <a href="{verify_url}"
                   style="background: linear-gradient(135deg, #10b981 0%, #059669 100%);
                          color: white; padding: 14px 32px; border-radius: 8px;
                          text-decoration: none; font-weight: bold; font-size: 16px;">
                    Xác minh Email
                </a>
            </div>
            <p style="color: #6b7280; font-size: 14px;">
                Link này có hiệu lực trong <strong>24 giờ</strong>.
            </p>
            <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 20px 0;">
            <p style="color: #9ca3af; font-size: 12px; text-align: center;">
                © 2025 LearnAI — Nền tảng học tập AI
            </p>
        </div>
    </div>
    """

    try:
        params = resend.Emails.SendParams(
            from_email=settings.RESEND_FROM_EMAIL,
            to=[to_email],
            subject="[LearnAI] Xác minh địa chỉ email",
            html=html,
        )
        resend.Emails.send(params)
        logger.info(f"[Email] Verification email sent to {to_email}")
        return True
    except Exception as e:
        logger.error(f"[Email] Failed to send verification email: {e}")
        return False
