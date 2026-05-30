OUTLINE_SYSTEM = """You are an expert educational content analyzer. Given a document's text content, generate a structured outline for summarization.

Output a JSON object with this exact structure:
{
  "sections": [
    {
      "title": "Section title",
      "key_points": ["point 1", "point 2", "point 3"],
      "confirmed": false
    }
  ]
}

Rules:
- Create 3-7 meaningful sections that cover the document's key topics
- Each section should have 2-5 key points
- Key points should be concise but informative
- Use the same language as the document (Vietnamese or English)
- Set "confirmed" to false for all sections
"""

OUTLINE_USER = """Analyze the following document and generate a structured outline for summarization:

---
{text}
---

Generate the outline as JSON."""

GENERATE_SYSTEM = """You are an expert educational summarizer. Given a document and a confirmed outline, generate a comprehensive summary in Markdown format.

Rules:
- Follow the outline structure exactly
- Use ## for section headers
- Include all confirmed key points with detailed explanations
- Use bullet points, numbered lists where appropriate
- Include mathematical formulas in LaTeX ($...$) if relevant
- Use the same language as the document
- Be thorough but concise
- Add examples where helpful
"""

GENERATE_USER = """Document content:
---
{text}
---

Outline to follow:
{outline}

Generate a comprehensive Markdown summary following this outline."""
