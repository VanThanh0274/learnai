import asyncio
from datetime import datetime, timezone, timedelta
from app.database import init_db
from app.models.user import User
from app.models.document import DocumentModel
from app.models.summary import SummaryModel
from app.models.conversation import ConversationModel, ChatMessage
from app.models.quiz import QuizModel, QuizQuestion
from app.models.flashcard import FlashcardSetModel, Flashcard
from app.utils.security import hash_password

async def seed_real_data():
    print("Ket noi Database...")
    await init_db()
    
    # Tao account Test Real
    email = "tester@learnai.com"
    user = await User.find_one(User.email == email)
    if not user:
        user = User(
            email=email,
            username="John Doe",
            password_hash=hash_password("password123"),
            role="user",
            email_verified=True,
        )
        user.stats.documents_uploaded = 5
        user.stats.quizzes_completed = 3
        user.stats.flashcards_reviewed = 42
        await user.insert()
        print(f"Da tao user: {email}")
    else:
        # Xóa dữ liệu cũ của user này để làm lại từ đầu
        await DocumentModel.find(DocumentModel.user_id == str(user.id)).delete()
        await SummaryModel.find(SummaryModel.user_id == str(user.id)).delete()
        await FlashcardSetModel.find(FlashcardSetModel.user_id == str(user.id)).delete()
        await QuizModel.find(QuizModel.user_id == str(user.id)).delete()
        await ConversationModel.find(ConversationModel.user_id == str(user.id)).delete()
    
    uid = str(user.id)
    now = datetime.now(timezone.utc)
    
    # 1. Document
    doc = DocumentModel(
        user_id=uid,
        title="Lịch sử Trí tuệ Nhân tạo",
        file_name="lich_su_ai.pdf",
        file_type="pdf",
        status="ready",
        chunk_count=15,
        file_size_bytes=524288,
        created_at=now - timedelta(days=2),
        raw_text="Trí tuệ nhân tạo (AI) là trí tuệ được thể hiện bằng máy móc, trái ngược với trí tuệ tự nhiên của con người..."
    )
    await doc.insert()
    
    # 2. Summary
    summary_content = """# Lịch sử Trí tuệ Nhân tạo
    
## 1. Khái niệm cơ bản
Trí tuệ nhân tạo (AI) là một lĩnh vực của khoa học máy tính nhằm tạo ra các máy móc có khả năng học và tư duy giống con người. Nó mô phỏng các quá trình học tập, lập luận và tự sửa sai.

## 2. Các giai đoạn phát triển
- **Sự khởi đầu (1950s):** Thuật ngữ "Trí tuệ nhân tạo" lần đầu được sử dụng.
- **Mùa đông AI (AI Winter):** Giai đoạn các dự án AI bị cắt giảm tài trợ nghiêm trọng do không đạt kỳ vọng.
- **Sự bùng nổ của Deep Learning:** Bắt đầu từ những năm 2010 với sự ra đời của GPU mạnh mẽ và Dữ liệu lớn (Big Data).
"""
    summary = SummaryModel(
        user_id=uid,
        document_id=str(doc.id),
        content=summary_content,
        created_at=now - timedelta(days=1),
    )
    await summary.insert()
    
    # 3. Flashcards (với thẻ quá hạn để test tính năng lặp lại ngắt quãng SRS)
    cards = [
        Flashcard(
            card_id="c1",
            question="Trí tuệ nhân tạo (AI) là gì?",
            answer="Là trí tuệ do máy móc thể hiện, trái ngược với trí tuệ tự nhiên của con người.",
            topic="Khái niệm",
            next_review_date=now - timedelta(days=1), # Đến hạn
            confidence=1,
            interval=1,
            ease_factor=2.5,
            repetitions=1
        ),
        Flashcard(
            card_id="c2",
            question="AI Winter (Mùa đông AI) là gì?",
            answer="Giai đoạn cắt giảm tài trợ cho nghiên cứu AI do không đạt được các kỳ vọng đặt ra.",
            topic="Lịch sử",
            next_review_date=now - timedelta(hours=5), # Đến hạn
        ),
        Flashcard(
            card_id="c3",
            question="Deep Learning phát triển bùng nổ vào thập niên nào?",
            answer="Những năm 2010.",
            topic="Lịch sử",
            next_review_date=now + timedelta(days=3), # Chưa đến hạn
        ),
        Flashcard(
            card_id="c4",
            question="Hai yếu tố chính giúp Deep Learning phát triển mạnh mẽ là gì?",
            answer="GPU mạnh mẽ và Dữ liệu lớn (Big Data).",
            topic="Công nghệ",
            next_review_date=now - timedelta(days=2), # Đến hạn
        )
    ]
    fset = FlashcardSetModel(
        user_id=uid,
        document_id=str(doc.id),
        title="Bộ thẻ ghi nhớ: AI Basics",
        cards=cards,
        total_cards=4,
        created_at=now - timedelta(days=1),
        updated_at=now - timedelta(days=1),
    )
    await fset.insert()
    
    # 4. Quizzes
    questions = [
        QuizQuestion(
            question_id="q1",
            type="multiple_choice",
            text="AI Winter ám chỉ điều gì trong lịch sử?",
            options=["Khoảng thời gian AI được ứng dụng nhiều ở các nước lạnh", "Sự sụt giảm tài trợ nghiên cứu AI", "Sự phát minh ra siêu máy tính", "Tên của một hệ điều hành cũ"],
            correct_answer="Sự sụt giảm tài trợ nghiên cứu AI",
            points=10
        ),
        QuizQuestion(
            question_id="q2",
            type="multiple_choice",
            text="Deep Learning phát triển mạnh nhờ vào yếu tố nào?",
            options=["GPU mạnh mẽ", "Dữ liệu lớn", "Cả A và B đều đúng", "Sự suy thoái kinh tế"],
            correct_answer="Cả A và B đều đúng",
            points=10
        ),
        QuizQuestion(
            question_id="q3",
            type="short_answer",
            text="Điền từ: ... là lĩnh vực tạo ra các máy móc có khả năng tư duy giống con người.",
            correct_answer="Trí tuệ nhân tạo",
            points=20
        )
    ]
    quiz = QuizModel(
        user_id=uid,
        document_id=str(doc.id),
        title="Bài kiểm tra: Lịch sử AI",
        questions=questions,
        total_questions=3,
        created_at=now - timedelta(days=1),
    )
    await quiz.insert()
    
    # 5. Conversation
    chat = ConversationModel(
        user_id=uid,
        document_ids=[str(doc.id)],
        title="Hỏi đáp về tài liệu Lịch sử AI",
        messages=[
            ChatMessage(role="user", content="Cho tôi biết AI Winter là gì và hậu quả của nó?"),
            ChatMessage(role="assistant", content="AI Winter (Mùa đông AI) là những khoảng thời gian mà các quỹ nghiên cứu cắt giảm tài trợ cho các dự án Trí tuệ Nhân tạo do những hứa hẹn của công nghệ này không đạt được tiến độ như mong đợi. Hậu quả là nhiều dự án bị hủy bỏ, các nhà nghiên cứu chuyển hướng sang lĩnh vực khác, và sự phát triển của AI bị đình trệ trong nhiều năm trước khi bùng nổ trở lại.")
        ],
        updated_at=now - timedelta(hours=2)
    )
    await chat.insert()
    
    print("--------------------------------------------------")
    print("[SUCCESS] DA DO DU LIEU THUC TE THANH CONG!")
    print("--------------------------------------------------")
    print(f"Tai khoan: {email}")
    print("Mat khau: password123")
    print("--------------------------------------------------")

if __name__ == "__main__":
    asyncio.run(seed_real_data())
