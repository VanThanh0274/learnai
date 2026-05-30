from datetime import datetime, timezone
from app.models.conversation import ConversationModel, ChatMessage, ChatSource
from app.models.document import DocumentModel
from app.ai.rag import query as rag_query
from app.ai.llm_client import generate_stream, MODEL_LIGHT
from app.ai.prompts.chat import RAG_SYSTEM, RAG_USER


async def create_conversation(user_id: str, document_ids: list[str] = None, title: str | None = None) -> ConversationModel:
    doc_ids = document_ids or []
    doc_title = title
    for did in doc_ids:
        doc = await DocumentModel.get(did)
        if not doc or doc.user_id != user_id:
            raise ValueError(f"Document {did} not found")
        if doc.status != "ready":
            raise ValueError(f"Document {did} is not ready")
        if not doc_title:
            doc_title = doc.title

    conv = ConversationModel(
        user_id=user_id,
        document_ids=doc_ids,
        title=doc_title or "Hội thoại mới",
    )
    await conv.insert()
    return conv


async def rename_conversation(conversation_id: str, user_id: str, title: str) -> ConversationModel:
    conv = await ConversationModel.get(conversation_id)
    if not conv or conv.user_id != user_id:
        raise ValueError("Conversation not found")
    conv.title = title
    conv.updated_at = datetime.now(timezone.utc)
    await conv.save()
    return conv


async def send_message_stream(conversation_id: str, user_id: str, question: str, lesson_context: str | None = None):
    """Process user message: RAG query → LLM stream → yield chunks, then save."""
    conv = await ConversationModel.get(conversation_id)
    if not conv or conv.user_id != user_id:
        raise ValueError("Conversation not found")

    # Use backward-compat helper
    doc_ids = conv.get_doc_ids()

    # Save user message
    conv.messages.append(ChatMessage(role="user", content=question))

    # RAG: query ChromaDB for relevant chunks across all documents
    context_parts = []
    sources = []

    # Prepend lesson context if provided (from chat widget in study mode)
    if lesson_context:
        context_parts.append(f"[Nội dung bài học hiện tại]\n{lesson_context[:2000]}")

    # Limit RAG chunks to stay within token budget (~5000 chars)
    max_context_chars = 5000
    current_chars = sum(len(p) for p in context_parts)
    
    for did in doc_ids:
        if current_chars >= max_context_chars:
            break
        doc = await DocumentModel.get(did)
        if not doc or not doc.chroma_collection_id:
            continue
        results = rag_query(doc.chroma_collection_id, question, top_k=5)
        for r in results:
            chunk_text = f"[Source: {doc.title}]\n{r['text'][:800]}"
            if current_chars + len(chunk_text) > max_context_chars:
                break
            context_parts.append(chunk_text)
            current_chars += len(chunk_text)
            sources.append(
                ChatSource(
                    chunk_text=r["text"][:200], 
                    chunk_index=r.get("metadata", {}).get("chunk_index", 0),
                    document_title=doc.title
                )
            )
    context = "\n\n---\n\n".join(context_parts) if context_parts else "No relevant context found."

    # Build chat history (last 4 messages, truncated)
    history_msgs = conv.messages[-5:-1]  # Exclude current question
    chat_history = "\n".join(
        f"{'Student' if m.role == 'user' else 'Assistant'}: {m.content[:200]}"
        for m in history_msgs
    ) or "No previous messages."

    prompt = RAG_USER.format(
        context=context,
        chat_history=chat_history,
        question=question[:500],  # Limit question length too
    )

    # Stream LLM response (use lighter model + limited output for chat to avoid rate limits)
    collected = []
    async for chunk in generate_stream(RAG_SYSTEM, prompt, model=MODEL_LIGHT, max_tokens=2048):
        collected.append(chunk)
        yield chunk

    # Save assistant message
    assistant_content = "".join(collected)
    conv.messages.append(
        ChatMessage(role="assistant", content=assistant_content, sources=sources)
    )
    conv.updated_at = datetime.now(timezone.utc)
    await conv.save()


async def get_conversations(user_id: str) -> list[ConversationModel]:
    return await ConversationModel.find(
        ConversationModel.user_id == user_id
    ).sort(-ConversationModel.updated_at).to_list()


async def get_conversation(conversation_id: str, user_id: str) -> ConversationModel | None:
    conv = await ConversationModel.get(conversation_id)
    if conv and conv.user_id == user_id:
        return conv
    return None


async def delete_conversation(conversation_id: str, user_id: str) -> bool:
    conv = await ConversationModel.get(conversation_id)
    if not conv or conv.user_id != user_id:
        return False
    await conv.delete()
    return True
