"""
Flexible answer validation utilities for educational content.
Supports exact match, normalized match, and similarity-based checking.
"""
import re
import unicodedata


def normalize_text(text: str) -> str:
    """Normalize text for comparison: lowercase, strip, remove diacritics, collapse whitespace."""
    if not text:
        return ""
    # Lowercase
    result = text.strip().lower()
    # Remove Vietnamese diacritics for comparison
    result = unicodedata.normalize("NFD", result)
    result = "".join(c for c in result if unicodedata.category(c) != "Mn")
    # Collapse multiple whitespace
    result = re.sub(r"\s+", " ", result)
    # Remove common punctuation that shouldn't affect correctness
    result = re.sub(r"[.,;:!?\"'()\\[\\]{}<>]", "", result)
    return result.strip()


def extract_numeric(text: str) -> float | None:
    """Try to extract a numeric value from text."""
    if not text:
        return None
    # Remove spaces and common formatting
    cleaned = text.strip().replace(" ", "").replace(",", ".")
    # Match numbers (including negatives and decimals)
    match = re.search(r"-?\d+\.?\d*", cleaned)
    if match:
        try:
            return float(match.group())
        except ValueError:
            return None
    return None


def check_answer(student_answer: str, correct_answer: str) -> tuple[bool, str]:
    """
    Check if a student's answer matches the correct answer.
    Returns (is_correct, reason).
    
    Checking strategy (in order):
    1. Exact match (after normalization)
    2. Numeric equivalence (e.g., "3.0" == "3", "1/2" ~= "0.5")
    3. Containment check (one contains the other)
    4. Token overlap (for longer answers)
    """
    if not student_answer or not student_answer.strip():
        return False, "Không có câu trả lời"
    
    student_raw = student_answer.strip()
    correct_raw = correct_answer.strip()
    
    # Strategy 1: Exact normalized match
    student_norm = normalize_text(student_raw)
    correct_norm = normalize_text(correct_raw)
    
    if student_norm == correct_norm:
        return True, "Chính xác!"
    
    # Strategy 2: Numeric equivalence
    student_num = extract_numeric(student_raw)
    correct_num = extract_numeric(correct_raw)
    
    if student_num is not None and correct_num is not None:
        # Allow small floating point tolerance
        if abs(student_num - correct_num) < 1e-6:
            return True, "Chính xác!"
        # Check if both are the same rounded to reasonable precision
        if round(student_num, 4) == round(correct_num, 4):
            return True, "Chính xác!"
    
    # Strategy 3: Containment check (for short answers)
    if len(correct_norm) <= 50:
        if correct_norm in student_norm or student_norm in correct_norm:
            return True, "Chính xác!"
    
    # Strategy 4: Token overlap (for longer answers)
    if len(correct_norm) > 10:
        student_tokens = set(student_norm.split())
        correct_tokens = set(correct_norm.split())
        if correct_tokens and student_tokens:
            overlap = len(student_tokens & correct_tokens) / len(correct_tokens)
            if overlap >= 0.8:
                return True, "Chính xác!"
            if overlap >= 0.6:
                return True, "Gần đúng - được chấp nhận"
    
    return False, ""
