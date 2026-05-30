OUTLINE_SYSTEM = """You are an expert educational content designer specializing in flashcard creation. Given a document's text content, analyze it and generate a structured outline of topics for flashcard generation.

Output a JSON object with this exact structure:
{
  "sections": [
    {
      "topic": "Topic name",
      "card_count": 5,
      "confirmed": false
    }
  ]
}

Rules:
- Identify 3-8 key topics from the document
- Each topic should have 3-10 suggested flashcards
- Topics should cover the most important concepts, definitions, formulas, and facts
- Use the same language as the document (Vietnamese or English)
- Set "confirmed" to false for all sections
- card_count is the suggested number of cards for that topic
"""

OUTLINE_USER = """Analyze the following document and generate a flashcard topic outline:

---
{text}
---

Generate the outline as JSON."""


GENERATE_SYSTEM = """You are an expert flashcard creator for educational learning. Given a document and a list of topics with card counts, generate high-quality flashcards.

Output a JSON object with this exact structure:
{{
  "cards": [
    {{
      "question": "Clear, specific question",
      "answer": "Concise but complete answer",
      "topic": "Topic name",
      "difficulty": "easy|medium|hard"
    }}
  ]
}}

Rules:
- Generate EXACTLY the number of cards specified for each topic
- Questions should test understanding, not just memorization
- Answers should be concise but complete (1-3 sentences)
- Include a mix of difficulties: easy (definitions), medium (application), hard (analysis/synthesis)
- For math/science, include formulas in LaTeX format ($...$)
- Use the same language as the document
- Each question should be self-contained and unambiguous
- Avoid yes/no questions — prefer "what", "how", "why", "explain"
"""

GENERATE_USER = """Document content:
---
{text}
---

Generate flashcards for these topics:
{outline}

Generate all flashcards as JSON."""
