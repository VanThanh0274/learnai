import json
import uuid
from datetime import datetime, timezone, timedelta

from app.models.flashcard import FlashcardSetModel, Flashcard
from app.models.document import DocumentModel
from app.models.learning_path import LearningPathModel
from app.ai.llm_client import generate_json, MODEL_LIGHT, MODEL_HEAVY
from app.ai.prompts.flashcard import (
    OUTLINE_SYSTEM,
    OUTLINE_USER,
    GENERATE_SYSTEM,
    GENERATE_USER,
)


async def _get_source_text(document_id: str | None, learning_path_id: str | None, user_id: str) -> tuple[str, str]:
    """Get source text and title from document or learning path."""
    if document_id:
        doc = await DocumentModel.get(document_id)
        if not doc or doc.user_id != user_id:
            raise ValueError("Document not found")
        if doc.status != "ready":
            raise ValueError("Document is not ready")
        return doc.raw_text[:8000] if doc.raw_text else "", doc.title

    if learning_path_id:
        lp = await LearningPathModel.get(learning_path_id)
        if not lp or lp.user_id != user_id:
            raise ValueError("Learning path not found")
        # Try linked document first
        if lp.document_id:
            doc = await DocumentModel.get(lp.document_id)
            if doc and doc.raw_text:
                return doc.raw_text[:8000], lp.title
        # Fallback: aggregate lesson content
        parts = []
        for phase in lp.phases:
            for lesson in phase.lessons:
                if lesson.type == "theory" and lesson.content:
                    parts.append(lesson.content)
        text = "\n\n".join(parts)[:8000]
        return text, lp.title

    raise ValueError("Provide document_id or learning_path_id")


async def generate_outline(
    user_id: str, document_id: str | None = None, learning_path_id: str | None = None
) -> FlashcardSetModel:
    """Generate a flashcard topic outline from a document or learning path."""
    text, title = await _get_source_text(document_id, learning_path_id, user_id)
    prompt = OUTLINE_USER.format(text=text)
    result = generate_json(OUTLINE_SYSTEM, prompt, model=MODEL_LIGHT)

    sections = result.get("sections", [])
    outline_data = [
        {"topic": s.get("topic", ""), "card_count": s.get("card_count", 5), "confirmed": False}
        for s in sections
    ]

    # Check existing set
    query_conditions = [FlashcardSetModel.user_id == user_id]
    if document_id:
        query_conditions.append(FlashcardSetModel.document_id == document_id)
    if learning_path_id:
        query_conditions.append(FlashcardSetModel.learning_path_id == learning_path_id)
    existing = await FlashcardSetModel.find_one(*query_conditions)

    if existing:
        existing.outline_data = outline_data
        existing.cards = []
        existing.total_cards = 0
        existing.updated_at = datetime.now(timezone.utc)
        await existing.save()
        return existing

    fset = FlashcardSetModel(
        user_id=user_id,
        document_id=document_id,
        learning_path_id=learning_path_id,
        title=title,
        outline_data=outline_data,
    )
    await fset.insert()
    return fset


async def update_outline(set_id: str, user_id: str, sections: list[dict]) -> FlashcardSetModel:
    """Update the flashcard outline (user editing topics/counts)."""
    fset = await FlashcardSetModel.get(set_id)
    if not fset or fset.user_id != user_id:
        raise ValueError("Flashcard set not found")

    fset.outline_data = [
        {"topic": s.get("topic", ""), "card_count": s.get("card_count", 5), "confirmed": s.get("confirmed", False)}
        for s in sections
    ]
    fset.updated_at = datetime.now(timezone.utc)
    await fset.save()
    return fset


async def generate_cards(set_id: str, user_id: str) -> FlashcardSetModel:
    """Generate flashcards based on the confirmed outline."""
    fset = await FlashcardSetModel.get(set_id)
    if not fset or fset.user_id != user_id:
        raise ValueError("Flashcard set not found")

    text, _ = await _get_source_text(fset.document_id, fset.learning_path_id, user_id)
    if not text:
        raise ValueError("No source content found")

    outline_text = json.dumps(fset.outline_data, ensure_ascii=False, indent=2)
    text = text[:12000]
    prompt = GENERATE_USER.format(text=text, outline=outline_text)

    result = generate_json(GENERATE_SYSTEM, prompt, model=MODEL_HEAVY)

    cards = []
    for c in result.get("cards", []):
        cards.append(
            Flashcard(
                card_id=uuid.uuid4().hex[:12],
                question=c.get("question", ""),
                answer=c.get("answer", ""),
                topic=c.get("topic", ""),
                difficulty=c.get("difficulty", "medium"),
            )
        )

    fset.cards = cards
    fset.total_cards = len(cards)
    fset.updated_at = datetime.now(timezone.utc)
    await fset.save()
    return fset


async def get_sets(user_id: str) -> list[FlashcardSetModel]:
    """Get all flashcard sets for a user."""
    return await FlashcardSetModel.find(
        FlashcardSetModel.user_id == user_id,
    ).sort("-created_at").to_list()


async def get_set(set_id: str, user_id: str) -> FlashcardSetModel | None:
    """Get a single flashcard set."""
    fset = await FlashcardSetModel.get(set_id)
    if not fset or fset.user_id != user_id:
        return None
    return fset


async def delete_set(set_id: str, user_id: str) -> bool:
    """Delete a flashcard set."""
    fset = await FlashcardSetModel.get(set_id)
    if not fset or fset.user_id != user_id:
        return False
    await fset.delete()
    return True


async def review_card(set_id: str, card_id: str, user_id: str, confidence: int) -> FlashcardSetModel:
    """Update review status for a specific card."""
    fset = await FlashcardSetModel.get(set_id)
    if not fset or fset.user_id != user_id:
        raise ValueError("Flashcard set not found")

    fset.updated_at = datetime.now(timezone.utc)
    for c in fset.cards:
        if c.card_id == card_id:
            c.confidence = confidence
            c.review_count += 1
            
            # Chuyển đổi confidence thành SRS quality (SM-2)
            # confidence: 1=forgot (khó), 2=partial (bình thường), 3=remembered (dễ)
            quality = 0
            if confidence == 1:
                quality = 1
            elif confidence == 2:
                quality = 3
            elif confidence == 3:
                quality = 5
                
            # SM-2 Algorithm
            if quality < 3:
                c.repetitions = 0
                c.interval = 1
            else:
                if c.repetitions == 0:
                    c.interval = 1
                elif c.repetitions == 1:
                    c.interval = 6
                else:
                    c.interval = round(c.interval * c.ease_factor)
                c.repetitions += 1
                
            c.ease_factor = c.ease_factor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02))
            if c.ease_factor < 1.3:
                c.ease_factor = 1.3
                
            c.next_review_date = fset.updated_at + timedelta(days=c.interval)
            break
    else:
        raise ValueError("Card not found")

    await fset.save()
    return fset
