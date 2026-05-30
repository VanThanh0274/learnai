import json
from datetime import datetime, timezone
from app.models.summary import SummaryModel, OutlineSection
from app.models.document import DocumentModel
from app.ai.llm_client import generate_json, generate_stream, MODEL_LIGHT, MODEL_HEAVY
from app.ai.prompts.summary import (
    OUTLINE_SYSTEM,
    OUTLINE_USER,
    GENERATE_SYSTEM,
    GENERATE_USER,
)


async def generate_outline(document_id: str, user_id: str) -> SummaryModel:
    """Generate an outline for a document using LLM."""
    doc = await DocumentModel.get(document_id)
    if not doc or doc.user_id != user_id:
        raise ValueError("Document not found")
    if doc.status != "ready":
        raise ValueError("Document is not ready")

    # Check existing summary
    existing = await SummaryModel.find_one(
        SummaryModel.document_id == document_id,
        SummaryModel.user_id == user_id,
    )

    # Truncate text for outline generation (first 6000 chars to stay within token limits)
    text = doc.raw_text[:6000] if doc.raw_text else ""
    prompt = OUTLINE_USER.format(text=text)
    result = generate_json(OUTLINE_SYSTEM, prompt, model=MODEL_LIGHT)

    sections = [
        OutlineSection(
            title=s.get("title", ""),
            key_points=s.get("key_points", []),
            confirmed=False,
        )
        for s in result.get("sections", [])
    ]

    if existing:
        existing.outline = sections
        existing.content = None
        existing.updated_at = datetime.now(timezone.utc)
        await existing.save()
        return existing

    summary = SummaryModel(
        user_id=user_id,
        document_id=document_id,
        outline=sections,
    )
    await summary.insert()
    return summary


async def update_outline(summary_id: str, user_id: str, sections: list[dict]) -> SummaryModel:
    """Update outline sections (user editing)."""
    summary = await SummaryModel.get(summary_id)
    if not summary or summary.user_id != user_id:
        raise ValueError("Summary not found")

    summary.outline = [
        OutlineSection(
            title=s.get("title", ""),
            key_points=s.get("key_points", []),
            confirmed=s.get("confirmed", False),
        )
        for s in sections
    ]
    summary.updated_at = datetime.now(timezone.utc)
    await summary.save()
    return summary


async def generate_summary_stream(summary_id: str, user_id: str):
    """Stream the summary generation based on confirmed outline."""
    summary = await SummaryModel.get(summary_id)
    if not summary or summary.user_id != user_id:
        raise ValueError("Summary not found")

    doc = await DocumentModel.get(summary.document_id)
    if not doc:
        raise ValueError("Document not found")

    # Build outline text
    outline_text = json.dumps(
        [{"title": s.title, "key_points": s.key_points} for s in summary.outline],
        ensure_ascii=False,
        indent=2,
    )

    text = doc.raw_text[:8000] if doc.raw_text else ""  # Limit to ~2000 tokens
    prompt = GENERATE_USER.format(text=text, outline=outline_text)

    collected = []
    async for chunk in generate_stream(GENERATE_SYSTEM, prompt, model=MODEL_LIGHT, max_tokens=3000):
        collected.append(chunk)
        yield chunk

    # Save the complete summary
    summary.content = "".join(collected)
    summary.updated_at = datetime.now(timezone.utc)
    await summary.save()


async def get_summary_by_document(document_id: str, user_id: str) -> SummaryModel | None:
    """Get existing summary for a document."""
    return await SummaryModel.find_one(
        SummaryModel.document_id == document_id,
        SummaryModel.user_id == user_id,
    )


async def get_summary(summary_id: str, user_id: str) -> SummaryModel | None:
    """Get a summary by its ID."""
    summary = await SummaryModel.get(summary_id)
    if summary and summary.user_id == user_id:
        return summary
    return None
