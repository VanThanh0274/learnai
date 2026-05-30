import asyncio
from datetime import datetime, timezone
from app.config import settings
from app.database import init_db
from app.models.user import User
from app.models.document import DocumentModel
from app.models.conversation import ConversationModel
from app.models.summary import SummaryModel
from app.utils.security import hash_password

async def seed_data():
    print("Dang ket noi toi database...")
    await init_db()
    
    # 1. Xoá dữ liệu cũ (tuỳ chọn - nếu muốn xoá sạch thì uncomment)
    # await User.find_all().delete()
    # await DocumentModel.find_all().delete()
    
    # 2. Tạo tài khoản Admin
    admin_email = "admin@learnai.com"
    admin = await User.find_one(User.email == admin_email)
    if not admin:
        admin = User(
            email=admin_email,
            username="Admin System",
            password_hash=hash_password("password123"),
            role="admin",
            email_verified=True,
        )
        admin.stats.documents_uploaded = 150
        admin.stats.quizzes_completed = 45
        admin.stats.total_study_time_minutes = 1200
        await admin.insert()
        print(f"[OK] Da tao tai khoan Admin: {admin_email} / password123")
    else:
        print(f"[WARN] Tai khoan Admin da ton tai: {admin_email}")

    # 3. Tạo tài khoản User bình thường
    user_email = "user@learnai.com"
    normal_user = await User.find_one(User.email == user_email)
    if not normal_user:
        normal_user = User(
            email=user_email,
            username="Sinh Vien AI",
            password_hash=hash_password("password123"),
            role="user",
            email_verified=True,
        )
        normal_user.stats.documents_uploaded = 3
        normal_user.stats.quizzes_completed = 1
        normal_user.stats.total_study_time_minutes = 45
        normal_user.achievements = ["first_upload", "quiz_beginner"]
        await normal_user.insert()
        print(f"[OK] Da tao tai khoan User: {user_email} / password123")
        
        # Đổ thêm dữ liệu mẫu cho user này để test Dashboard
        doc = DocumentModel(
            user_id=str(normal_user.id),
            title="Nhap mon Tri tue Nhan tao",
            file_name="AI_Intro.pdf",
            file_type="pdf",
            status="ready",
            chunk_count=120,
            file_size_bytes=1048576,
        )
        await doc.insert()
        
        summary = SummaryModel(
            user_id=str(normal_user.id),
            document_id=str(doc.id),
            content="Đây là bản tóm tắt mẫu về Trí tuệ Nhân tạo...",
        )
        await summary.insert()
        
        chat = ConversationModel(
            user_id=str(normal_user.id),
            document_ids=[str(doc.id)],
            title="Hỏi đáp về Machine Learning",
        )
        await chat.insert()
        print("[OK] Da them tai lieu, tom tat va hoi thoai mau cho User.")
    else:
        print(f"[WARN] Tai khoan User da ton tai: {user_email}")

    print("[SUCCESS] Hoan tat do du lieu!")

if __name__ == "__main__":
    asyncio.run(seed_data())
