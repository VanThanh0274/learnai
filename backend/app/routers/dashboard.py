from fastapi import APIRouter, Depends
from app.middleware.auth import get_current_user
from app.models.user import User
from app.services import dashboard_service, achievement_service

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


@router.get("/stats")
async def get_stats(current_user: User = Depends(get_current_user)):
    return await dashboard_service.get_dashboard_stats(str(current_user.id))


@router.get("/activity")
async def get_activity(current_user: User = Depends(get_current_user)):
    return await dashboard_service.get_recent_activity(str(current_user.id))


@router.get("/activity-chart")
async def get_activity_chart(current_user: User = Depends(get_current_user)):
    return await dashboard_service.get_activity_chart(str(current_user.id))


@router.get("/achievements")
async def get_achievements(current_user: User = Depends(get_current_user)):
    uid = str(current_user.id)
    newly_unlocked = await achievement_service.check_and_unlock(uid)
    all_achievements = await achievement_service.get_achievements(uid)
    return {
        "achievements": all_achievements,
        "newly_unlocked": newly_unlocked,
    }
