import fitz  # PyMuPDF
from docx import Document as DocxDocument
import re
import io


def extract_text_pdf(file_bytes: bytes) -> str:
    """Extract text from PDF bytes using PyMuPDF."""
    text_parts = []
    with fitz.open(stream=file_bytes, filetype="pdf") as doc:
        for page in doc:
            text_parts.append(page.get_text())
    return "\n".join(text_parts)


def extract_text_docx(file_bytes: bytes) -> str:
    """Extract text from DOCX bytes using python-docx."""
    doc = DocxDocument(io.BytesIO(file_bytes))
    parts = []
    # Extract paragraphs
    for para in doc.paragraphs:
        if para.text.strip():
            parts.append(para.text)
    # Extract table cells (often missed, causing incomplete extraction)
    for table in doc.tables:
        for row in table.rows:
            for cell in row.cells:
                text = cell.text.strip()
                if text and text not in parts:
                    parts.append(text)
    return "\n".join(parts)


def clean_text(text: str) -> str:
    """Clean and normalize extracted text."""
    # Remove excessive whitespace
    text = re.sub(r"\n{3,}", "\n\n", text)
    text = re.sub(r" {2,}", " ", text)
    # Remove null bytes
    text = text.replace("\x00", "")
    return text.strip()


def extract_text(file_bytes: bytes, file_type: str) -> str:
    """Extract and clean text from file bytes based on type."""
    if file_type == "pdf":
        raw = extract_text_pdf(file_bytes)
    elif file_type == "docx":
        raw = extract_text_docx(file_bytes)
    else:
        raise ValueError(f"Unsupported file type: {file_type}")
    return clean_text(raw)
