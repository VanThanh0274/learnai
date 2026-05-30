from app.models.document import DocumentModel
from app.models.conversation import ConversationModel
from app.models.summary import SummaryModel
from app.models.user import User
from datetime import datetime, timedelta, timezone

async def get_activity_chart(user_id: str) -> list[dict]:
    """Get activity count for the last 7 days for the chart."""
    chart_data = []
    now = datetime.now(timezone.utc)
    
    for i in range(6, -1, -1):
        target_date = now - timedelta(days=i)
        start_of_day = target_date.replace(hour=0, minute=0, second=0, microsecond=0)
        end_of_day = target_date.replace(hour=23, minute=59, second=59, microsecond=999999)
        
        date_str = target_date.strftime("%d/%m")
        
        doc_count = await DocumentModel.find(
            DocumentModel.user_id == user_id,
            DocumentModel.created_at >= start_of_day,
            DocumentModel.created_at <= end_of_day
        ).count()
        
        chat_count = await ConversationModel.find(
            ConversationModel.user_id == user_id,
            ConversationModel.updated_at >= start_of_day,
            ConversationModel.updated_at <= end_of_day
        ).count()
        
        chart_data.append({
            "date": date_str,
            "documents": doc_count,
            "chats": chat_count,
        })
        
    return chart_data


async def get_dashboard_stats(user_id: str) -> dict:
    """Get overview stats for the dashboard."""
    doc_count = await DocumentModel.find(
        DocumentModel.user_id == user_id
    ).count()

    chat_count = await ConversationModel.find(
        ConversationModel.user_id == user_id
    ).count()

    summary_count = await SummaryModel.find(
        SummaryModel.user_id == user_id
    ).count()

    user = await User.get(user_id)
    streak = user.stats.study_streak if user else 0

    return {
        "documents": doc_count,
        "conversations": chat_count,
        "summaries": summary_count,
        "streak": streak,
    }


async def get_recent_activity(user_id: str, limit: int = 10) -> list[dict]:
    """Get recent activity items for the dashboard."""
    activities = []

    # Recent documents
    docs = await DocumentModel.find(
        DocumentModel.user_id == user_id
    ).sort(-DocumentModel.created_at).limit(limit).to_list()

    for doc in docs:
        activities.append({
            "type": "document",
            "title": f"Tải lên: {doc.title}",
            "status": doc.status,
            "created_at": doc.created_at.isoformat(),
        })

    # Recent conversations
    convs = await ConversationModel.find(
        ConversationModel.user_id == user_id
    ).sort(-ConversationModel.updated_at).limit(limit).to_list()

    for conv in convs:
        activities.append({
            "type": "conversation",
            "title": f"Chat: {conv.title}",
            "message_count": len(conv.messages),
            "created_at": conv.updated_at.isoformat(),
        })

    # Recent summaries
    sums = await SummaryModel.find(
        SummaryModel.user_id == user_id
    ).sort(-SummaryModel.created_at).limit(limit).to_list()

    for s in sums:
        activities.append({
            "type": "summary",
            "title": f"Tóm tắt tài liệu",
            "created_at": s.created_at.isoformat(),
        })

    # Sort by created_at descending, take top N
    activities.sort(key=lambda x: x["created_at"], reverse=True)
    return activities[:limit]
