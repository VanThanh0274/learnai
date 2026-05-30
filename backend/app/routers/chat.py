from fastapi import APIRouter, Depends, HTTPException
from app.middleware.auth import get_current_user
from app.models.user import User
from app.schemas.conversation import (
    CreateConversationRequest,
    RenameConversationRequest,
    SendMessageRequest,
    ConversationResponse,
    ConversationListItem,
)
from app.services import chat_service
from app.utils.sse import create_sse_response

router = APIRouter(prefix="/api/chat", tags=["chat"])


@router.post("/conversations", response_model=ConversationResponse, status_code=201)
async def create_conversation(
    req: CreateConversationRequest,
    current_user: User = Depends(get_current_user),
):
    try:
        conv = await chat_service.create_conversation(
            user_id=str(current_user.id),
            document_ids=req.document_ids,
            title=req.title,
        )
        return ConversationResponse.from_doc(conv)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/conversations", response_model=list[ConversationListItem])
async def list_conversations(
    current_user: User = Depends(get_current_user),
):
    convs = await chat_service.get_conversations(str(current_user.id))
    return [ConversationListItem.from_doc(c) for c in convs]


@router.get("/conversations/{conv_id}", response_model=ConversationResponse)
async def get_conversation(
    conv_id: str,
    current_user: User = Depends(get_current_user),
):
    conv = await chat_service.get_conversation(conv_id, str(current_user.id))
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return ConversationResponse.from_doc(conv)


@router.delete("/conversations/{conv_id}", status_code=204)
async def delete_conversation(
    conv_id: str,
    current_user: User = Depends(get_current_user),
):
    deleted = await chat_service.delete_conversation(conv_id, str(current_user.id))
    if not deleted:
        raise HTTPException(status_code=404, detail="Conversation not found")


@router.put("/conversations/{conv_id}", response_model=ConversationResponse)
async def rename_conversation(
    conv_id: str,
    req: RenameConversationRequest,
    current_user: User = Depends(get_current_user),
):
    try:
        conv = await chat_service.rename_conversation(
            conv_id, str(current_user.id), req.title
        )
        return ConversationResponse.from_doc(conv)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/conversations/{conv_id}/message")
async def send_message(
    conv_id: str,
    req: SendMessageRequest,
    current_user: User = Depends(get_current_user),
):
    try:
        stream = chat_service.send_message_stream(
            conversation_id=conv_id,
            user_id=str(current_user.id),
            question=req.content,
            lesson_context=req.lesson_context,
        )
        return await create_sse_response(stream)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
