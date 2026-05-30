from fastapi import APIRouter, Depends, Query
from app.middleware.auth import get_current_user
from app.models.user import User
from app.models.document import DocumentModel
from app.models.flashcard import FlashcardSetModel
from app.models.quiz import QuizModel
from app.models.exam import ExamModel

router = APIRouter(prefix="/api/search", tags=["search"])

@router.get("/")
async def search_all(
    q: str = Query(..., min_length=2),
    type: str = Query(None, description="document, flashcard, quiz, exam"),
    current_user: User = Depends(get_current_user)
):
    user_id = str(current_user.id)
    results = []
    regex_query = {"$regex": q, "$options": "i"}

    # Search Documents
    if not type or type == "document":
        docs = await DocumentModel.find(
            DocumentModel.user_id == user_id,
            DocumentModel.title == regex_query
        ).to_list()
        for d in docs:
            results.append({
                "id": str(d.id),
                "type": "document",
                "title": d.title,
                "url": f"/documents/{d.id}",
                "created_at": d.created_at.isoformat()
            })

    # Search Flashcards
    if not type or type == "flashcard":
        sets = await FlashcardSetModel.find(
            FlashcardSetModel.user_id == user_id,
            {"$or": [
                {"title": regex_query},
                {"description": regex_query}
            ]}
        ).to_list()
        for s in sets:
            results.append({
                "id": str(s.id),
                "type": "flashcard",
                "title": s.title,
                "url": f"/flashcards/{s.id}",
                "created_at": s.created_at.isoformat()
            })

    # Search Quizzes
    if not type or type == "quiz":
        quizzes = await QuizModel.find(
            QuizModel.user_id == user_id,
            QuizModel.title == regex_query
        ).to_list()
        for qz in quizzes:
            results.append({
                "id": str(qz.id),
                "type": "quiz",
                "title": qz.title,
                "url": f"/quizzes/{qz.id}",
                "created_at": qz.created_at.isoformat()
            })

    # Search Exams
    if not type or type == "exam":
        exams = await ExamModel.find(
            ExamModel.user_id == user_id,
            ExamModel.title == regex_query
        ).to_list()
        for ex in exams:
            results.append({
                "id": str(ex.id),
                "type": "exam",
                "title": ex.title,
                "url": f"/exams/{ex.id}",
                "created_at": ex.created_at.isoformat()
            })

    # Sort by created_at descending
    results.sort(key=lambda x: x["created_at"], reverse=True)
    return results
