"""Generate exam PDF with questions and optional answer key."""
import io
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import cm
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_LEFT, TA_CENTER
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle,
    PageBreak, KeepTogether,
)
from reportlab.lib import colors
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
import os

# Try to register a Vietnamese-capable font
_font_registered = False


def _ensure_font():
    global _font_registered
    if _font_registered:
        return
    # Try common Vietnamese-capable fonts
    for font_path in [
        "C:/Windows/Fonts/arial.ttf",
        "C:/Windows/Fonts/times.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    ]:
        if os.path.exists(font_path):
            try:
                pdfmetrics.registerFont(TTFont("VNFont", font_path))
                _font_registered = True
                return
            except Exception:
                continue
    _font_registered = True  # fallback to default


def generate_exam_pdf(
    title: str,
    questions: list,
    include_answers: bool = False,
) -> bytes:
    """Generate a PDF for the exam. Returns bytes."""
    _ensure_font()

    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        topMargin=2 * cm,
        bottomMargin=2 * cm,
        leftMargin=2 * cm,
        rightMargin=2 * cm,
    )

    styles = getSampleStyleSheet()
    font_name = "VNFont" if _font_registered and "VNFont" in pdfmetrics.getRegisteredFontNames() else "Helvetica"

    title_style = ParagraphStyle(
        "ExamTitle", parent=styles["Title"],
        fontName=font_name, fontSize=16, alignment=TA_CENTER,
        spaceAfter=12,
    )
    subtitle_style = ParagraphStyle(
        "ExamSubtitle", parent=styles["Normal"],
        fontName=font_name, fontSize=10, alignment=TA_CENTER,
        spaceAfter=20, textColor=colors.grey,
    )
    q_style = ParagraphStyle(
        "Question", parent=styles["Normal"],
        fontName=font_name, fontSize=11, leading=14,
        spaceAfter=4,
    )
    opt_style = ParagraphStyle(
        "Option", parent=styles["Normal"],
        fontName=font_name, fontSize=10, leading=13,
        leftIndent=20,
    )
    answer_style = ParagraphStyle(
        "Answer", parent=styles["Normal"],
        fontName=font_name, fontSize=10, leading=13,
        textColor=colors.HexColor("#16a34a"),
        leftIndent=20, spaceAfter=8,
    )
    separator_style = ParagraphStyle(
        "Separator", parent=styles["Normal"],
        fontSize=6, spaceAfter=8,
    )

    elements = []

    # Title
    elements.append(Paragraph(title, title_style))
    elements.append(Paragraph(
        f"Tổng số câu: {len(questions)}",
        subtitle_style,
    ))
    elements.append(Spacer(1, 10))

    # Questions
    for i, q in enumerate(questions):
        q_text = q.text if hasattr(q, "text") else q.get("text", "")
        q_type = q.type if hasattr(q, "type") else q.get("type", "")
        options = q.options if hasattr(q, "options") else q.get("options", [])
        correct = q.correct_answer if hasattr(q, "correct_answer") else q.get("correct_answer", "")
        points = q.points if hasattr(q, "points") else q.get("points", 1)
        bloom = q.bloom_level if hasattr(q, "bloom_level") else q.get("bloom_level", "")
        topic = q.topic if hasattr(q, "topic") else q.get("topic", "")

        q_parts = []

        # Question header
        type_label = {"multiple_choice": "TN", "short_answer": "TL ngắn", "essay": "Tự luận"}.get(q_type, q_type)
        header = f"<b>Câu {i + 1}</b> ({points} điểm - {type_label}): {q_text}"
        q_parts.append(Paragraph(header, q_style))

        # Options for MC
        if q_type == "multiple_choice" and options:
            for opt in options:
                q_parts.append(Paragraph(f"    {opt}", opt_style))

        # Space for answers (short/essay)
        if q_type in ("short_answer", "essay") and not include_answers:
            lines = 3 if q_type == "short_answer" else 8
            q_parts.append(Spacer(1, lines * 14))

        # Answer key
        if include_answers and correct:
            q_parts.append(Paragraph(f"<b>Đáp án:</b> {correct}", answer_style))

        q_parts.append(Paragraph("_" * 80, separator_style))
        elements.append(KeepTogether(q_parts))

    # Answer key page
    if include_answers:
        elements.append(PageBreak())
        elements.append(Paragraph("ĐÁP ÁN", title_style))
        elements.append(Spacer(1, 10))

        table_data = [["Câu", "Đáp án", "Điểm"]]
        for i, q in enumerate(questions):
            correct = q.correct_answer if hasattr(q, "correct_answer") else q.get("correct_answer", "")
            points = q.points if hasattr(q, "points") else q.get("points", 1)
            # Truncate long answers for table
            short_ans = correct[:60] + "..." if len(correct) > 60 else correct
            table_data.append([str(i + 1), short_ans, str(points)])

        table = Table(table_data, colWidths=[40, 350, 50])
        table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#f1f5f9")),
            ("FONTNAME", (0, 0), (-1, 0), font_name),
            ("FONTNAME", (0, 1), (-1, -1), font_name),
            ("FONTSIZE", (0, 0), (-1, -1), 9),
            ("ALIGN", (0, 0), (0, -1), "CENTER"),
            ("ALIGN", (2, 0), (2, -1), "CENTER"),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ]))
        elements.append(table)

    doc.build(elements)
    return buffer.getvalue()


def generate_pdf_from_text(title: str, text_content: str) -> bytes:
    """Generate a simple PDF from text (like a summary)."""
    _ensure_font()
    
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer, 
        pagesize=A4,
        rightMargin=2*cm, 
        leftMargin=2*cm,
        topMargin=2*cm, 
        bottomMargin=2*cm
    )
    
    styles = getSampleStyleSheet()
    font_name = "VNFont" if _font_registered and "VNFont" in pdfmetrics.getRegisteredFontNames() else "Helvetica"
    
    title_style = ParagraphStyle(
        'CustomTitle',
        parent=styles['Heading1'],
        fontName=font_name,
        fontSize=18,
        spaceAfter=20,
        alignment=TA_CENTER
    )
    
    body_style = ParagraphStyle(
        'CustomBody',
        parent=styles['Normal'],
        fontName=font_name,
        fontSize=12,
        leading=18,
        spaceAfter=12
    )

    story = []
    
    # Title
    story.append(Paragraph(title, title_style))
    story.append(Spacer(1, 12))
    
    # Body
    content = text_content.replace('**', '')
    content = content.replace('#', '')
    
    paragraphs = content.split('\n')
    for p in paragraphs:
        p = p.strip()
        if p:
            story.append(Paragraph(p, body_style))
            
    doc.build(story)
    return buffer.getvalue()
