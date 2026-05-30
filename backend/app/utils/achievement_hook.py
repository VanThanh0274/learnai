"""
Achievement hook — gọi sau mỗi hành động quan trọng để tự động kiểm tra và mở khóa thành tựu.
"""
from app.services import achievement_service
from app.utils.logger import get_logger

logger = get_logger(__name__)


async def trigger_achievement_check(user_id: str) -> list[str]:
    """
    Gọi hàm này sau bất kỳ hành động nào của user (upload, submit quiz, review card...)
    để tự động unlock achievement nếu đủ điều kiện.
    Trả về list các achievement ID mới được unlock (để frontend hiển thị toast).
    """
    try:
        newly_unlocked = await achievement_service.check_and_unlock(user_id)
        if newly_unlocked:
            logger.info(f"[Achievement] User {user_id} unlocked: {newly_unlocked}")
        return newly_unlocked
    except Exception as e:
        logger.warning(f"[Achievement] Check failed for user {user_id}: {e}")
        return []
