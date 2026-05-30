from fastapi import APIRouter, Depends, HTTPException, status
from app.middleware.auth import require_admin
from app.models.user import User
from app.models.document import DocumentModel
from app.models.summary import SummaryModel
from app.models.conversation import ConversationModel
from pydantic import BaseModel
from typing import List, Optional

router = APIRouter(prefix="/api/admin", tags=["admin"])


class UserAdminResponse(BaseModel):
    id: str
    email: str
    username: str
    role: str
    email_verified: bool
    created_at: str

    @classmethod
    def from_doc(cls, doc: User):
        return cls(
            id=str(doc.id),
            email=doc.email,
            username=doc.username,
            role=doc.role,
            email_verified=doc.email_verified,
            created_at=doc.created_at.isoformat(),
        )

class RoleUpdateRequest(BaseModel):
    role: str

@router.get("/users", response_model=List[UserAdminResponse])
async def list_users(current_user: User = Depends(require_admin)):
    """Danh sách tất cả user."""
    users = await User.find().sort("-created_at").to_list()
    return [UserAdminResponse.from_doc(u) for u in users]


@router.put("/users/{user_id}/role", response_model=UserAdminResponse)
async def update_user_role(
    user_id: str,
    req: RoleUpdateRequest,
    current_user: User = Depends(require_admin)
):
    """Thay đổi role của user."""
    if req.role not in ["user", "admin"]:
        raise HTTPException(status_code=400, detail="Invalid role")
    
    user = await User.get(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
        
    user.role = req.role
    await user.save()
    return UserAdminResponse.from_doc(user)


@router.delete("/users/{user_id}", status_code=204)
async def delete_user(
    user_id: str,
    current_user: User = Depends(require_admin)
):
    """Xóa user (không bao gồm dữ liệu liên quan ở đây vì cần clean up sâu hơn, tạm xóa auth)."""
    if user_id == str(current_user.id):
        raise HTTPException(status_code=400, detail="Cannot delete yourself")
        
    user = await User.get(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Simple delete for demo. In production, should call a service to clean up all user data.
    await user.delete()


@router.get("/stats")
async def get_system_stats(current_user: User = Depends(require_admin)):
    """Lấy thống kê hệ thống."""
    total_users = await User.find().count()
    total_docs = await DocumentModel.find().count()
    total_summaries = await SummaryModel.find().count()
    total_chats = await ConversationModel.find().count()
    
    return {
        "users": total_users,
        "documents": total_docs,
        "summaries": total_summaries,
        "chats": total_chats,
    }
