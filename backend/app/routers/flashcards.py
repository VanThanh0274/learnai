from fastapi import APIRouter, Depends, HTTPException
from app.middleware.auth import get_current_user
from app.models.user import User
from app.schemas.flashcard import (
    FlashcardOutlineRequest,
    UpdateFlashcardOutlineRequest,
    ReviewCardRequest,
    FlashcardSetResponse,
    FlashcardSetListItem,
)
from app.services import flashcard_service
from app.utils.achievement_hook import trigger_achievement_check

router = APIRouter(prefix="/api/flashcards", tags=["flashcards"])


@router.post("/outline", response_model=FlashcardSetResponse, status_code=201)
async def create_outline(
    req: FlashcardOutlineRequest,
    current_user: User = Depends(get_current_user),
):
    try:
        fset = await flashcard_service.generate_outline(
            str(current_user.id),
            document_id=req.document_id,
            learning_path_id=req.learning_path_id,
        )
        return FlashcardSetResponse.from_doc(fset)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.put("/{set_id}/outline", response_model=FlashcardSetResponse)
async def update_outline(
    set_id: str,
    req: UpdateFlashcardOutlineRequest,
    current_user: User = Depends(get_current_user),
):
    try:
        fset = await flashcard_service.update_outline(
            set_id,
            str(current_user.id),
            [s.model_dump() for s in req.sections],
        )
        return FlashcardSetResponse.from_doc(fset)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/{set_id}/generate", response_model=FlashcardSetResponse)
async def generate_cards(
    set_id: str,
    current_user: User = Depends(get_current_user),
):
    try:
        fset = await flashcard_service.generate_cards(
            set_id, str(current_user.id)
        )
        return FlashcardSetResponse.from_doc(fset)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/", response_model=list[FlashcardSetListItem])
async def list_sets(
    current_user: User = Depends(get_current_user),
):
    sets = await flashcard_service.get_sets(str(current_user.id))
    return [FlashcardSetListItem.from_doc(s) for s in sets]


@router.get("/{set_id}", response_model=FlashcardSetResponse)
async def get_set(
    set_id: str,
    current_user: User = Depends(get_current_user),
):
    fset = await flashcard_service.get_set(set_id, str(current_user.id))
    if not fset:
        raise HTTPException(status_code=404, detail="Flashcard set not found")
    return FlashcardSetResponse.from_doc(fset)


@router.delete("/{set_id}", status_code=204)
async def delete_set(
    set_id: str,
    current_user: User = Depends(get_current_user),
):
    deleted = await flashcard_service.delete_set(set_id, str(current_user.id))
    if not deleted:
        raise HTTPException(status_code=404, detail="Flashcard set not found")


@router.put("/{set_id}/cards/{card_id}/review", response_model=FlashcardSetResponse)
async def review_card(
    set_id: str,
    card_id: str,
    req: ReviewCardRequest,
    current_user: User = Depends(get_current_user),
):
    try:
        fset = await flashcard_service.review_card(
            set_id, card_id, str(current_user.id), req.confidence
        )
        # Cập nhật stats
        current_user.stats.flashcards_reviewed += 1
        await current_user.save()
        # Kiểm tra achievement (memory_master: 100 flashcard)
        await trigger_achievement_check(str(current_user.id))
        return FlashcardSetResponse.from_doc(fset)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
