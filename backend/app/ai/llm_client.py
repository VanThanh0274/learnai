from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_core.messages import SystemMessage, HumanMessage
from app.config import settings
from app.utils.logger import get_logger
import json
import re

logger = get_logger(__name__)

# Best Gemini models
MODEL_HEAVY = "gemini-2.5-pro"
MODEL_LIGHT = "gemini-2.5-flash"


def _get_client(model: str, max_tokens: int = 4096) -> ChatGoogleGenerativeAI:
    api_key = settings.GEMINI_API_KEY
    if not api_key:
        raise RuntimeError("No GEMINI_API_KEY configured in .env")
        
    return ChatGoogleGenerativeAI(
        api_key=api_key,
        model=model,
        temperature=0.3,
        max_tokens=max_tokens,
    )


def generate(system_prompt: str, user_prompt: str, model: str = MODEL_HEAVY) -> str:
    """Generate a text response from LLM."""
    logger.info(f"[AI] generate() model={model}, prompt_len={len(user_prompt)}")
    client = _get_client(model, max_tokens=8192)
    messages = [SystemMessage(content=system_prompt), HumanMessage(content=user_prompt)]
    response = client.invoke(messages)
    logger.info(f"[AI] generate() done, response_len={len(response.content)}")
    return response.content


async def generate_stream(system_prompt: str, user_prompt: str, model: str = MODEL_HEAVY, max_tokens: int = 4096):
    """Stream text chunks from LLM. Yields strings."""
    logger.info(f"[AI] generate_stream() model={model}, prompt_len={len(user_prompt)}")
    client = _get_client(model, max_tokens=max_tokens)
    messages = [SystemMessage(content=system_prompt), HumanMessage(content=user_prompt)]
    chunk_count = 0
    async for chunk in client.astream(messages):
        if chunk.content:
            chunk_count += 1
            yield chunk.content
    logger.info(f"[AI] generate_stream() done, chunks={chunk_count}")


def _repair_truncated_json(text: str) -> str:
    """Attempt to repair JSON that was truncated mid-generation."""
    open_braces = text.count('{') - text.count('}')
    open_brackets = text.count('[') - text.count(']')

    text = text.rstrip()
    text = re.sub(r',\s*"[^"]*"?\s*$', '', text)
    text = re.sub(r',\s*$', '', text)

    if text.count('"') % 2 != 0:
        text += '"'

    text += ']' * max(0, open_brackets)
    text += '}' * max(0, open_braces)

    return text


def generate_json(system_prompt: str, user_prompt: str, model: str = MODEL_HEAVY) -> dict:
    """Generate a JSON response from LLM."""
    logger.info(f"[AI] generate_json() model={model}, prompt_len={len(user_prompt)}")
    client = _get_client(model, max_tokens=4096)
    messages = [
        SystemMessage(content=system_prompt + "\n\nIMPORTANT: Respond ONLY with valid JSON. No markdown, no code blocks, no extra text. Keep response concise."),
        HumanMessage(content=user_prompt),
    ]
    response = client.invoke(messages)
    text = response.content.strip()
    
    start_idx = text.find('{')
    end_idx = text.rfind('}')
    
    if start_idx != -1 and end_idx != -1 and end_idx > start_idx:
        text = text[start_idx:end_idx+1]
        
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        print(f"[JSON Warning] Attempting to repair truncated JSON...")
        try:
            repaired = _repair_truncated_json(text[start_idx:] if start_idx != -1 else text)
            result = json.loads(repaired)
            print(f"[JSON Repaired] Successfully parsed repaired JSON")
            return result
        except json.JSONDecodeError as e2:
            print(f"[JSON Error] Could not repair. LLM output (first 500 chars): {response.content[:500]}")
            raise ValueError("Failed to parse AI response as JSON") from e2
