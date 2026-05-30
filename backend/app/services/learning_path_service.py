import json
import uuid
from datetime import datetime, timezone

from app.models.learning_path import LearningPathModel, Phase, Lesson, LearningProgress
from app.models.document import DocumentModel
from app.ai.llm_client import generate_json, generate_stream, MODEL_LIGHT, MODEL_HEAVY
from app.ai.prompts.learning_path import (
    OUTLINE_SYSTEM, OUTLINE_USER,
    OUTLINE_FROM_DESC_SYSTEM, OUTLINE_FROM_DESC_USER,
    GENERATE_THEORY_SYSTEM, GENERATE_THEORY_USER,
    GENERATE_EXERCISE_SYSTEM, GENERATE_EXERCISE_USER,
    GRADE_EXERCISE_SYSTEM, GRADE_EXERCISE_USER,
)
from app.utils.logger import get_logger

logger = get_logger(__name__)


async def generate_outline(
    name: str, description: str, user_id: str, document_id: str | None = None
) -> LearningPathModel:
    """Generate a learning path outline from name+description, optionally with a document."""
    doc = None
    if document_id:
        doc = await DocumentModel.get(document_id)
        if not doc or doc.user_id != user_id:
            raise ValueError("Document not found")
        if doc.status != "ready":
            raise ValueError("Document is not ready")

    # Generate outline via AI
    if doc and doc.raw_text:
        text = doc.raw_text[:4000]
        prompt = OUTLINE_USER.format(text=text)
        result = generate_json(OUTLINE_SYSTEM, prompt, model=MODEL_LIGHT)
    else:
        prompt = OUTLINE_FROM_DESC_USER.format(name=name, description=description)
        result = generate_json(OUTLINE_FROM_DESC_SYSTEM, prompt, model=MODEL_LIGHT)

    phases_data = result.get("phases", [])
    outline_data = []
    for p in phases_data:
        lessons = []
        for l in p.get("lessons", []):
            lessons.append({
                "title": l.get("title", ""),
                "type": l.get("type", "theory"),
                "bloom_level": l.get("bloom_level", "understand"),
                "estimated_minutes": l.get("estimated_minutes", 10),
            })
        outline_data.append({
            "title": p.get("title", ""),
            "lessons": lessons,
            "confirmed": False,
        })

    lp = LearningPathModel(
        user_id=user_id,
        document_id=document_id,
        description=description,
        title=name,
        outline_data=outline_data,
    )
    await lp.insert()
    return lp


async def update_outline(path_id: str, user_id: str, phases: list[dict]) -> LearningPathModel:
    """Update the learning path outline."""
    lp = await LearningPathModel.get(path_id)
    if not lp or lp.user_id != user_id:
        raise ValueError("Learning path not found")

    lp.outline_data = [
        {
            "title": p.get("title", ""),
            "lessons": p.get("lessons", []),
            "confirmed": p.get("confirmed", False),
        }
        for p in phases
    ]
    lp.updated_at = datetime.now(timezone.utc)
    await lp.save()
    return lp


async def generate_path(path_id: str, user_id: str) -> LearningPathModel:
    """Build the phase/lesson structure from confirmed outline. Content generated on demand."""
    lp = await LearningPathModel.get(path_id)
    if not lp or lp.user_id != user_id:
        raise ValueError("Learning path not found")

    phases = []
    total_lessons = 0
    for pi, p_data in enumerate(lp.outline_data or []):
        lessons = []
        for li, l_data in enumerate(p_data.get("lessons", [])):
            lessons.append(Lesson(
                lesson_id=f"p{pi}_l{li}_{uuid.uuid4().hex[:6]}",
                type=l_data.get("type", "theory"),
                title=l_data.get("title", ""),
                bloom_level=l_data.get("bloom_level", "understand"),
                estimated_minutes=l_data.get("estimated_minutes", 10),
            ))
            total_lessons += 1

        phases.append(Phase(
            phase_id=f"phase_{pi}_{uuid.uuid4().hex[:6]}",
            title=p_data.get("title", ""),
            lessons=lessons,
        ))

    lp.phases = phases
    lp.outline_confirmed = True
    lp.progress = LearningProgress(total_lessons=total_lessons)
    lp.updated_at = datetime.now(timezone.utc)
    await lp.save()
    return lp


def _find_lesson(lp: LearningPathModel, lesson_id: str) -> tuple[int, int, Lesson] | None:
    """Find a lesson by ID. Returns (phase_idx, lesson_idx, lesson) or None."""
    for pi, phase in enumerate(lp.phases):
        for li, lesson in enumerate(phase.lessons):
            if lesson.lesson_id == lesson_id:
                return pi, li, lesson
    return None


async def generate_lesson_content(path_id: str, user_id: str, lesson_id: str):
    """Generate content for a specific lesson. Returns (type, data).
    For theory: returns ("theory", async_generator).
    For exercise: returns ("exercise", lesson).
    """
    import asyncio
    
    logger.info(f"[Lesson] Generating content for path={path_id}, lesson={lesson_id}")
    lp = await LearningPathModel.get(path_id)
    if not lp or lp.user_id != user_id:
        raise ValueError("Learning path not found")

    found = _find_lesson(lp, lesson_id)
    if not found:
        raise ValueError("Lesson not found")

    pi, li, lesson = found
    logger.info(f"[Lesson] Found: type={lesson.type}, title='{lesson.title}', has_content={bool(lesson.content)}")

    # Return existing content if already generated
    if lesson.content:
        logger.info(f"[Lesson] Returning cached content ({len(lesson.content)} chars)")
        return ("cached", lesson)

    # Get source text for content generation
    text = ""
    if lp.document_id:
        doc = await DocumentModel.get(lp.document_id)
        if doc and doc.raw_text:
            text = doc.raw_text[:10000]
    if not text and lp.description:
        text = lp.description
    logger.info(f"[Lesson] Source text length: {len(text)} chars")

    if lesson.type == "theory":
        prompt = GENERATE_THEORY_USER.format(
            title=lesson.title,
            bloom_level=lesson.bloom_level,
            estimated_minutes=lesson.estimated_minutes,
            text=text,
        )

        # Use a queue to decouple generation from SSE response
        queue = asyncio.Queue()

        async def _background_generate():
            """Runs in background — generates content and saves to DB regardless of client."""
            collected = []
            try:
                logger.info(f"[Lesson] Starting theory generation for '{lesson.title}'...")
                async for chunk in generate_stream(GENERATE_THEORY_SYSTEM, prompt, model=MODEL_HEAVY):
                    collected.append(chunk)
                    await queue.put(chunk)
            except Exception as e:
                logger.error(f"[Lesson] Theory generation error: {e}")
            finally:
                await queue.put(None)  # Signal end
                # Always save whatever was collected
                if collected:
                    full_content = "".join(collected)
                    # Re-fetch to avoid stale data
                    lp_fresh = await LearningPathModel.get(path_id)
                    if lp_fresh:
                        found_fresh = _find_lesson(lp_fresh, lesson_id)
                        if found_fresh:
                            _, _, lesson_fresh = found_fresh
                            lesson_fresh.content = full_content
                            lp_fresh.updated_at = datetime.now(timezone.utc)
                            await lp_fresh.save()
                            logger.info(f"[Lesson] Content saved to DB ✓ ({len(full_content)} chars)")
                        else:
                            logger.warning(f"[Lesson] Could not find lesson to save content")
                    else:
                        logger.warning(f"[Lesson] Could not find learning path to save content")
                else:
                    logger.warning(f"[Lesson] No content collected for '{lesson.title}'")

        # Start background task — runs independently of SSE connection
        asyncio.create_task(_background_generate())

        async def _stream_from_queue():
            """Yields chunks from the queue for SSE streaming."""
            while True:
                chunk = await queue.get()
                if chunk is None:
                    break
                yield chunk

        return ("theory", _stream_from_queue())

    elif lesson.type == "exercise":
        logger.info(f"[Lesson] Generating exercise questions for '{lesson.title}'...")
        prompt = GENERATE_EXERCISE_USER.format(
            title=lesson.title,
            bloom_level=lesson.bloom_level,
            text=text,
        )
        result = generate_json(GENERATE_EXERCISE_SYSTEM, prompt, model=MODEL_HEAVY)
        questions = result.get("questions", [])
        logger.info(f"[Lesson] Got {len(questions)} questions")

        for i, q in enumerate(questions):
            if not q.get("question_id"):
                q["question_id"] = f"q{i+1}"

        lesson.content = json.dumps(questions, ensure_ascii=False)
        lp.updated_at = datetime.now(timezone.utc)
        await lp.save()
        logger.info(f"[Lesson] Exercise saved to DB ✓")

        return ("exercise", lesson)


async def get_lesson_content(path_id: str, user_id: str, lesson_id: str) -> Lesson | None:
    """Get content for a specific lesson (non-streaming)."""
    lp = await LearningPathModel.get(path_id)
    if not lp or lp.user_id != user_id:
        return None

    found = _find_lesson(lp, lesson_id)
    if not found:
        return None

    return found[2]


async def complete_lesson(
    path_id: str, user_id: str, lesson_id: str,
    answers: list[dict] | None = None, time_spent_minutes: int = 0,
) -> dict:
    """Complete a lesson. For exercises: grade answers. For theory: mark done."""
    lp = await LearningPathModel.get(path_id)
    if not lp or lp.user_id != user_id:
        raise ValueError("Learning path not found")

    found = _find_lesson(lp, lesson_id)
    if not found:
        raise ValueError("Lesson not found")

    pi, li, lesson = found
    results = None
    score = None

    if lesson.type == "exercise" and answers:
        questions_raw = json.loads(lesson.content) if lesson.content else []
        # Handle both {"questions": [...]} and bare [...] formats
        questions = questions_raw.get("questions", questions_raw) if isinstance(questions_raw, dict) else questions_raw
        q_map = {q["question_id"]: q for q in questions}

        results = []
        total_score = 0
        max_score = 0

        for ans in answers:
            qid = ans.get("question_id", "")
            student_answer = ans.get("answer", "")
            q = q_map.get(qid)
            if not q:
                continue

            points = q.get("points", 1)
            max_score += points

            if q.get("type") == "multiple_choice":
                correct_answer = q.get("correct_answer", "").strip()
                student_trimmed = student_answer.strip()
                options = q.get("options", [])
                
                # Handle multiple formats of correct_answer:
                # 1. Full option text: "Đây là đáp án đúng"
                # 2. Letter index: "A", "B", "C", "D"
                # 3. Number index: "0", "1", "2", "3"
                is_correct = False
                correct_option_text = correct_answer
                
                if correct_answer in ["A", "B", "C", "D"] and len(correct_answer) == 1:
                    # Letter index
                    idx = ord(correct_answer) - ord("A")
                    if 0 <= idx < len(options):
                        correct_option_text = options[idx]
                        is_correct = student_trimmed == correct_option_text
                elif correct_answer.isdigit():
                    # Number index
                    idx = int(correct_answer)
                    if 0 <= idx < len(options):
                        correct_option_text = options[idx]
                        is_correct = student_trimmed == correct_option_text
                else:
                    # Full text comparison
                    is_correct = bool(student_trimmed) and student_trimmed == correct_answer
                
                q_score = points if is_correct else 0
                total_score += q_score
                results.append({
                    "question_id": qid,
                    "is_correct": is_correct,
                    "score": q_score,
                    "correct_answer": correct_option_text,  # Always return full text
                    "explanation": q.get("explanation", ""),
                })
            else:
                # Short answer: AI grade
                try:
                    grade_prompt = GRADE_EXERCISE_USER.format(
                        question=q.get("text", ""),
                        correct_answer=q.get("correct_answer", ""),
                        student_answer=student_answer,
                    )
                    grade_result = generate_json(GRADE_EXERCISE_SYSTEM, grade_prompt, model=MODEL_LIGHT)
                    g_score = float(grade_result.get("score", 0)) * points
                    total_score += g_score
                    results.append({
                        "question_id": qid,
                        "is_correct": g_score >= points * 0.7,
                        "score": g_score,
                        "correct_answer": q.get("correct_answer", ""),
                        "explanation": q.get("explanation", ""),
                        "feedback": grade_result.get("feedback", ""),
                    })
                except Exception:
                    # Fallback: normalized contains check
                    norm_student = student_answer.lower().strip()
                    norm_correct = q.get("correct_answer", "").lower().strip()
                    is_correct = norm_correct in norm_student or norm_student in norm_correct
                    q_score = points if is_correct else 0
                    total_score += q_score
                    results.append({
                        "question_id": qid,
                        "is_correct": is_correct,
                        "score": q_score,
                        "correct_answer": q.get("correct_answer", ""),
                        "explanation": q.get("explanation", ""),
                    })

        score = (total_score / max_score * 100) if max_score > 0 else 0

    # Only mark completed if all correct (for exercises) or theory
    all_correct = not results or all(r.get("is_correct") for r in results)
    if lesson.type != "exercise" or all_correct:
        lesson.completed = True
        lesson.completed_at = datetime.now(timezone.utc)
    
    lesson.score = score
    lesson.last_results = results if results else None

    # Update progress
    completed_count = sum(
        1 for phase in lp.phases for l in phase.lessons if l.completed
    )
    total = lp.progress.total_lessons or 1
    lp.progress.completed_lessons = completed_count
    lp.progress.overall_percent = round(completed_count / total * 100, 1)
    lp.progress.total_study_time_minutes += time_spent_minutes
    lp.progress.last_studied_at = datetime.now(timezone.utc)
    lp.updated_at = datetime.now(timezone.utc)
    await lp.save()

    return {
        "lesson_id": lesson_id,
        "completed": True,
        "score": score,
        "results": results,
        "progress": {
            "completed_lessons": lp.progress.completed_lessons,
            "total_lessons": lp.progress.total_lessons,
            "overall_percent": lp.progress.overall_percent,
            "total_study_time_minutes": lp.progress.total_study_time_minutes,
            "last_studied_at": lp.progress.last_studied_at.isoformat() if lp.progress.last_studied_at else None,
        },
    }


async def end_session(path_id: str, user_id: str, session_time_minutes: int = 0) -> dict:
    """End a study session and return summary."""
    lp = await LearningPathModel.get(path_id)
    if not lp or lp.user_id != user_id:
        raise ValueError("Learning path not found")

    old_percent = lp.progress.overall_percent

    # Already updated per-lesson, just record session time if extra
    if session_time_minutes > 0:
        lp.progress.total_study_time_minutes += session_time_minutes
        lp.progress.last_studied_at = datetime.now(timezone.utc)
        lp.updated_at = datetime.now(timezone.utc)
        await lp.save()

    return {
        "lessons_completed": lp.progress.completed_lessons,
        "study_time_minutes": lp.progress.total_study_time_minutes,
        "progress_percent": lp.progress.overall_percent,
        "progress_delta": round(lp.progress.overall_percent - old_percent, 1),
    }


async def get_paths(user_id: str) -> list[LearningPathModel]:
    """Get all learning paths for a user."""
    return await LearningPathModel.find(
        LearningPathModel.user_id == user_id,
    ).sort("-updated_at").to_list()


async def get_path(path_id: str, user_id: str) -> LearningPathModel | None:
    """Get a single learning path."""
    lp = await LearningPathModel.get(path_id)
    if not lp or lp.user_id != user_id:
        return None
    return lp


async def delete_path(path_id: str, user_id: str) -> bool:
    """Delete a learning path."""
    lp = await LearningPathModel.get(path_id)
    if not lp or lp.user_id != user_id:
        return False
    await lp.delete()
    return True
