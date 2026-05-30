from datetime import datetime, timezone, timedelta

from app.models.user import User
from app.models.document import DocumentModel
from app.models.flashcard import FlashcardSetModel
from app.models.quiz import QuizAttemptModel
from app.models.exam import ExamAttemptModel
from app.models.learning_path import LearningPathModel

# Achievement definitions: (id, name, description, icon)
ACHIEVEMENTS = [
    {
        "id": "first_document",
        "name": "Bước đầu tiên",
        "description": "Tải lên tài liệu đầu tiên",
        "icon": "📄",
    },
    {
        "id": "scholar",
        "name": "Học giả",
        "description": "Tải lên 10 tài liệu",
        "icon": "📚",
    },
    {
        "id": "memory_master",
        "name": "Trí nhớ siêu phàm",
        "description": "Ôn tập 100 flashcard",
        "icon": "🧠",
    },
    {
        "id": "persistent",
        "name": "Kiên trì",
        "description": "Duy trì streak 7 ngày liên tiếp",
        "icon": "🔥",
    },
    {
        "id": "perfect_score",
        "name": "Hoàn hảo",
        "description": "Đạt 100% trong một bài kiểm tra",
        "icon": "💯",
    },
    {
        "id": "path_complete",
        "name": "Chinh phục",
        "description": "Hoàn thành một lộ trình học tập",
        "icon": "🏆",
    },
]

ACHIEVEMENT_MAP = {a["id"]: a for a in ACHIEVEMENTS}


async def get_achievements(user_id: str) -> list[dict]:
    """Return all achievements with unlocked status."""
    user = await User.get(user_id)
    unlocked = set(user.achievements) if user else set()

    result = []
    for a in ACHIEVEMENTS:
        result.append({
            **a,
            "unlocked": a["id"] in unlocked,
        })
    return result


async def check_and_unlock(user_id: str) -> list[str]:
    """Check all achievement conditions, unlock new ones. Returns newly unlocked IDs."""
    user = await User.get(user_id)
    if not user:
        return []

    already = set(user.achievements)
    newly_unlocked = []

    # --- first_document / scholar ---
    if "first_document" not in already or "scholar" not in already:
        doc_count = await DocumentModel.find(
            DocumentModel.user_id == user_id
        ).count()
        if doc_count >= 1 and "first_document" not in already:
            newly_unlocked.append("first_document")
        if doc_count >= 10 and "scholar" not in already:
            newly_unlocked.append("scholar")

    # --- memory_master (100 flashcards reviewed) ---
    if "memory_master" not in already:
        if user.stats.flashcards_reviewed >= 100:
            newly_unlocked.append("memory_master")

    # --- persistent (7-day streak) ---
    if "persistent" not in already:
        streak = await calculate_streak(user_id)
        if streak != user.stats.study_streak:
            user.stats.study_streak = streak
        if streak >= 7:
            newly_unlocked.append("persistent")

    # --- perfect_score (100% on quiz or exam) ---
    if "perfect_score" not in already:
        perfect_quiz = await QuizAttemptModel.find(
            QuizAttemptModel.user_id == user_id,
            QuizAttemptModel.percentage >= 100,
        ).first_or_none()
        if not perfect_quiz:
            perfect_quiz = await ExamAttemptModel.find(
                ExamAttemptModel.user_id == user_id,
                ExamAttemptModel.percentage >= 100,
            ).first_or_none()
        if perfect_quiz:
            newly_unlocked.append("perfect_score")

    # --- path_complete ---
    if "path_complete" not in already:
        paths = await LearningPathModel.find(
            LearningPathModel.user_id == user_id
        ).to_list()
        for p in paths:
            if p.progress.total_lessons > 0 and p.progress.completed_lessons >= p.progress.total_lessons:
                newly_unlocked.append("path_complete")
                break

    # Persist
    if newly_unlocked:
        user.achievements.extend(newly_unlocked)
        user.updated_at = datetime.now(timezone.utc)
        await user.save()

    return newly_unlocked


async def calculate_streak(user_id: str) -> int:
    """Calculate consecutive study days ending today (or yesterday)."""
    now = datetime.now(timezone.utc)
    today = now.date()

    # Gather all activity dates
    dates = set()

    docs = await DocumentModel.find(
        DocumentModel.user_id == user_id
    ).to_list()
    for d in docs:
        dates.add(d.created_at.date())

    quiz_attempts = await QuizAttemptModel.find(
        QuizAttemptModel.user_id == user_id
    ).to_list()
    for a in quiz_attempts:
        dates.add(a.created_at.date())

    exam_attempts = await ExamAttemptModel.find(
        ExamAttemptModel.user_id == user_id
    ).to_list()
    for a in exam_attempts:
        dates.add(a.created_at.date())

    paths = await LearningPathModel.find(
        LearningPathModel.user_id == user_id
    ).to_list()
    for p in paths:
        if p.progress.last_studied_at:
            dates.add(p.progress.last_studied_at.date())
        for phase in p.phases:
            for lesson in phase.lessons:
                if lesson.completed_at:
                    dates.add(lesson.completed_at.date())

    if not dates:
        return 0

    # Count consecutive days backward from today (allow gap if today has no activity yet)
    streak = 0
    check_date = today
    if check_date not in dates:
        check_date = today - timedelta(days=1)
        if check_date not in dates:
            return 0

    while check_date in dates:
        streak += 1
        check_date -= timedelta(days=1)

    return streak
