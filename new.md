# 📘 AI Learning Platform — Project Specification

> **Version:** 1.0  
> **Date:** 2026-03-12  
> **Codename:** LearnAI

---

## 1. Tổng quan dự án

Nền tảng hỗ trợ học tập thông minh, ứng dụng AI (LLM + RAG) để xử lý tài liệu học tập và cung cấp các công cụ tự động: tóm tắt, sinh flashcard, tạo đề kiểm tra, hỏi đáp thông minh, giải bài tập, và quản lý lộ trình học.

### 1.1 Phạm vi

| Trong phạm vi | Ngoài phạm vi |
|---|---|
| Xử lý PDF, DOCX | Xử lý video/audio |
| RAG Chatbot trên tài liệu | Mạng xã hội/diễn đàn |
| Tạo đề kiểm tra, flashcard | Thanh toán/subscription |
| Lộ trình & theo dõi tiến độ | Mobile app (giai đoạn 1) |
| Giải bài tập AI | Real-time collaboration |

---

## 2. Tech Stack

### 2.1 Frontend

| Thành phần | Công nghệ | Lý do |
|---|---|---|
| Framework | **React 18 + Vite** | Nhanh, ecosystem lớn |
| Routing | **React Router v6** | SPA routing chuẩn |
| State Management | **Zustand** | Nhẹ, đơn giản hơn Redux |
| UI Library | **Tailwind CSS + shadcn/ui** | Component đẹp, customizable, design system nhất quán |
| Animations | **Framer Motion** | Smooth transitions, micro-interactions |
| Charts/Stats | **Recharts** | Dashboard progress visualization |
| Markdown/Math | **react-markdown + KaTeX** | Hiển thị lời giải toán, nội dung tóm tắt |
| Code Highlight | **Prism.js** | Hiển thị code trong giải bài tập lập trình |
| File Upload | **react-dropzone** | Drag & drop tài liệu |
| HTTP Client | **Axios** | API communication |
| Real-time | **Socket.IO client** | Streaming AI responses |
| Deploy | **Vercel** | Auto-deploy, edge network |

### 2.2 Backend

| Thành phần | Công nghệ | Lý do |
|---|---|---|
| Framework | **FastAPI (Python)** | Async native, tốc độ cao, hỗ trợ streaming, tương thích tốt với AI/ML ecosystem |
| ASGI Server | **Uvicorn** | Production-ready async server |
| ODM | **Beanie (async MongoDB ODM)** | Type-safe, async, Pydantic-based |
| Auth | **JWT + bcrypt** | Stateless auth, bảo mật |
| File Processing | **PyMuPDF (fitz) + python-docx** | Trích xuất text từ PDF/DOCX |
| Streaming | **Server-Sent Events (SSE)** | Stream AI response real-time |
| Task Queue | **Celery + Redis** | Xử lý tài liệu nặng bất đồng bộ |
| Validation | **Pydantic v2** | Schema validation tích hợp FastAPI |
| Deploy | **Render** | Docker support, auto-deploy |

### 2.3 AI / LLM Stack

| Thành phần | Công nghệ | Lý do |
|---|---|---|
| LLM Provider | **Groq** | Tốc độ inference cực nhanh (LPU), free tier hào phóng |
| Model chính | **Llama 3.3 70B (qua Groq)** | Mạnh, đa năng, miễn phí qua Groq |
| Model phụ | **Gemma 2 9B (qua Groq)** | Nhẹ hơn cho task đơn giản (flashcard, phân loại) |
| LLM Framework | **LangChain (Python)** | Orchestration: chains, RAG, memory, structured output |
| Embedding Model | **sentence-transformers/all-MiniLM-L6-v2** | Miễn phí, chạy local hoặc qua HuggingFace API, chất lượng tốt |
| Vector DB | **ChromaDB Cloud** | Managed, persistent, API đơn giản |
| Text Splitter | **LangChain RecursiveCharacterTextSplitter** | Chunking thông minh theo ngữ nghĩa |
| Prompt Management | **LangChain PromptTemplate + Custom** | Template hóa prompt cho từng chức năng |

### 2.4 Database & Storage

| Thành phần | Công nghệ | Ghi chú |
|---|---|---|
| Primary DB | **MongoDB Atlas** | Cloud-hosted, free tier, flexible schema |
| Vector DB | **ChromaDB Cloud** | Lưu embeddings cho RAG |
| Cache | **Redis (Render)** | Session cache, task queue broker |
| File Storage | **Cloudinary hoặc MongoDB GridFS** | Lưu file tài liệu upload |

---

## 3. Kiến trúc hệ thống

```
┌─────────────────────────────────────────────────────────────┐
│                    FRONTEND (Vercel)                         │
│                    React + Vite + Tailwind                   │
│  ┌──────────┬──────────┬──────────┬──────────┬───────────┐  │
│  │ Dashboard│ Documents│ Study    │ Exams    │ AI Chat   │  │
│  │          │ Manager  │ Path     │ Builder  │           │  │
│  └──────────┴──────────┴──────────┴──────────┴───────────┘  │
└───────────────────────┬─────────────────────────────────────┘
                        │ HTTPS / SSE
┌───────────────────────▼─────────────────────────────────────┐
│                   BACKEND (Render)                           │
│                   FastAPI + Python                           │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐    │
│  │                   API Gateway Layer                  │    │
│  │          Auth Middleware · Rate Limiting              │    │
│  └──────────────────────┬──────────────────────────────┘    │
│                         │                                    │
│  ┌──────────────────────▼──────────────────────────────┐    │
│  │              Service Layer (Business Logic)          │    │
│  │                                                      │    │
│  │  ┌────────────┐ ┌────────────┐ ┌──────────────┐     │    │
│  │  │ Document   │ │ Summary    │ │ Learning     │     │    │
│  │  │ Service    │ │ Service    │ │ Path Service │     │    │
│  │  └────────────┘ └────────────┘ └──────────────┘     │    │
│  │  ┌────────────┐ ┌────────────┐ ┌──────────────┐     │    │
│  │  │ Flashcard  │ │ Quiz       │ │ Exam         │     │    │
│  │  │ Service    │ │ Service    │ │ Service      │     │    │
│  │  └────────────┘ └────────────┘ └──────────────┘     │    │
│  │  ┌────────────┐ ┌────────────┐ ┌──────────────┐     │    │
│  │  │ RAG Chat   │ │ Solver     │ │ Progress     │     │    │
│  │  │ Service    │ │ Service    │ │ Service      │     │    │
│  │  └────────────┘ └────────────┘ └──────────────┘     │    │
│  └──────────────────────┬──────────────────────────────┘    │
│                         │                                    │
│  ┌──────────────────────▼──────────────────────────────┐    │
│  │                AI Engine Layer                       │    │
│  │   LangChain · Groq Client · Embedding Pipeline      │    │
│  └──────────────────────┬──────────────────────────────┘    │
│                         │                                    │
└─────┬───────────────────┼────────────────────┬──────────────┘
      │                   │                    │
      ▼                   ▼                    ▼
┌──────────┐      ┌──────────────┐     ┌────────────┐
│ MongoDB  │      │ ChromaDB     │     │   Redis    │
│ Atlas    │      │ Cloud        │     │   Cache    │
│          │      │ (Vectors)    │     │   + Queue  │
└──────────┘      └──────────────┘     └────────────┘
```

---

## 4. Chi tiết chức năng

### 4.1 Authentication & User Management

**Luồng xử lý:**
```
Register → Hash password (bcrypt) → Save to MongoDB → Return JWT
Login → Verify credentials → Issue JWT (access + refresh token)
Protected routes → Verify JWT middleware → Proceed / 401
```

**Data Model — User:**
```json
{
  "_id": "ObjectId",
  "email": "string (unique)",
  "username": "string",
  "password_hash": "string",
  "avatar_url": "string | null",
  "created_at": "datetime",
  "updated_at": "datetime",
  "stats": {
    "documents_uploaded": 0,
    "flashcards_reviewed": 0,
    "quizzes_completed": 0,
    "study_streak": 0,
    "total_study_time_minutes": 0
  }
}
```

---

### 4.2 Upload & Xử lý tài liệu

**Luồng xử lý:**
```
Upload file (PDF/DOCX)
  → Validate (type, size ≤ 20MB)
  → Lưu file → GridFS / Cloudinary
  → [Celery Task] Trích xuất text
    → Chuẩn hóa & làm sạch text
    → Chunking (RecursiveCharacterTextSplitter, chunk_size=1000, overlap=200)
    → Sinh embedding (all-MiniLM-L6-v2)
    → Lưu chunks + embeddings → ChromaDB
    → Lưu metadata + raw text → MongoDB
  → Notify frontend (document ready)
  → Hiển thị options: Tóm tắt | Lộ trình | Flashcard | Đề ôn | Hỏi đáp
```

**Data Model — Document:**
```json
{
  "_id": "ObjectId",
  "user_id": "ObjectId (ref User)",
  "title": "string",
  "file_name": "string",
  "file_type": "pdf | docx",
  "file_url": "string",
  "file_size_bytes": "number",
  "raw_text": "string",
  "chunk_count": "number",
  "chroma_collection_id": "string",
  "status": "uploading | processing | ready | error",
  "created_at": "datetime",
  "updated_at": "datetime"
}
```

---

### 4.3 Tóm tắt tài liệu (Human-in-the-Loop)

**Luồng xử lý:**
```
User chọn tài liệu → Bấm "Tóm tắt"
  → [AI] Phân tích → Sinh Outline (các ý chính, cấu trúc)
  → Hiển thị outline cho user
  → User chỉnh sửa / xác nhận outline
  → [AI] Sinh nội dung tóm tắt dựa trên outline đã xác nhận
  → Stream response (SSE) → Hiển thị real-time
  → Lưu kết quả
```

**Data Model — Summary:**
```json
{
  "_id": "ObjectId",
  "user_id": "ObjectId",
  "document_id": "ObjectId",
  "outline": {
    "sections": [
      {
        "title": "string",
        "key_points": ["string"],
        "order": "number"
      }
    ],
    "confirmed": "boolean"
  },
  "content": "string (markdown)",
  "created_at": "datetime"
}
```

**Prompt Strategy:**
- **Phase 1 (Outline):** System prompt yêu cầu phân tích tài liệu, trích xuất chủ đề chính, output JSON structured.
- **Phase 2 (Generate):** System prompt nhận outline + full text, sinh tóm tắt chi tiết theo outline, output Markdown.

---

### 4.4 Lộ trình học tập (Human-in-the-Loop)

**Luồng xử lý:**
```
User chọn tài liệu → Bấm "Tạo lộ trình"
  → [AI] Phân tích nội dung → Xác định chủ đề, khái niệm, độ khó
  → Sinh outline lộ trình: Giai đoạn → Bài học → Mục tiêu
  → User chỉnh sửa / xác nhận
  → [AI] Sinh lộ trình chi tiết (nội dung từng bài)
  → Lưu & hiển thị Learning Path Dashboard
```

**Data Model — LearningPath:**
```json
{
  "_id": "ObjectId",
  "user_id": "ObjectId",
  "document_id": "ObjectId",
  "title": "string",
  "description": "string",
  "outline_confirmed": "boolean",
  "phases": [
    {
      "phase_id": "string",
      "title": "string",
      "order": "number",
      "lessons": [
        {
          "lesson_id": "string",
          "title": "string",
          "type": "theory | exercise",
          "content": "string (markdown)",
          "bloom_level": "remember | understand | apply | analyze",
          "estimated_minutes": "number",
          "order": "number"
        }
      ]
    }
  ],
  "progress": {
    "completed_lessons": ["lesson_id"],
    "current_phase": "number",
    "current_lesson": "string",
    "overall_percent": "number",
    "total_study_time_minutes": "number",
    "last_studied_at": "datetime"
  },
  "created_at": "datetime",
  "updated_at": "datetime"
}
```

---

### 4.5 Học bài theo lộ trình (Learning Path Flow)

> Dựa trên flowchart đã cung cấp

**Luồng xử lý chi tiết:**
```
User mở Learning Path
  → Hiển thị Dashboard lộ trình (phases, lessons, progress bar)
  → Xem cấu trúc chi tiết & tiến độ
  → Chọn bài học cần học
  → Phân loại bài học:
  
  [Nhánh Lý thuyết]
    → Hiển thị tài liệu lý thuyết (markdown rendered)
    → User đọc xong → Đánh dấu hoàn thành
    
  [Nhánh Bài tập]
    → Hiển thị giao diện làm bài tập
    → User làm bài → Nộp bài
    → [AI] Chấm điểm + giải thích đáp án
    
  → Cập nhật tiến độ bài học
  → Cập nhật real-time progress dashboard
  → User quyết định:
    [Tiếp tục] → Chuyển sang bài tiếp theo
    [Kết thúc] → Tổng kết buổi học & cập nhật stats
                → Hiển thị thành tích (nếu có: streak, milestone...)
```

**UI Components cho Learning Path:**
- **Phase Timeline:** sidebar trái hiển thị các giai đoạn, bài học, trạng thái (locked/current/completed)
- **Lesson Viewer:** khu vực chính hiển thị nội dung bài học
- **Progress Ring:** vòng tròn tiến độ tổng thể
- **Achievement Toast:** popup thành tích khi đạt milestone

---

### 4.6 Sinh Flashcards (Human-in-the-Loop)

**Luồng xử lý:**
```
User chọn tài liệu → Bấm "Sinh Flashcard"
  → [AI] Đề xuất outline: chủ đề, số lượng, mức độ nhận thức
  → User chỉnh sửa / xác nhận
  → [AI] Sinh flashcards dạng Q&A
  → Lưu & hiển thị dạng card flip
```

**Data Model — FlashcardSet:**
```json
{
  "_id": "ObjectId",
  "user_id": "ObjectId",
  "document_id": "ObjectId",
  "title": "string",
  "cards": [
    {
      "card_id": "string",
      "question": "string",
      "answer": "string",
      "topic": "string",
      "difficulty": "easy | medium | hard",
      "bloom_level": "remember | understand | apply",
      "review_count": 0,
      "last_reviewed": "datetime | null",
      "confidence": "low | medium | high | null"
    }
  ],
  "total_cards": "number",
  "created_at": "datetime"
}
```

**UI:** Card flip animation (Framer Motion), swipe review, confidence rating sau mỗi card.

---

### 4.7 Đề ôn tập tự động (Human-in-the-Loop)

**Luồng xử lý:**
```
User chọn tài liệu → Bấm "Tạo đề ôn tập"
  → [AI] Phân tích → Đề xuất outline: loại câu hỏi, số lượng, độ khó
  → User chỉnh sửa / xác nhận
  → [AI] Sinh đề hoàn chỉnh (trắc nghiệm + tự luận)
  → Lưu & cho phép user làm bài
  → Chấm điểm tự động (trắc nghiệm) + AI chấm (tự luận)
```

**Data Model — Quiz:**
```json
{
  "_id": "ObjectId",
  "user_id": "ObjectId",
  "document_id": "ObjectId",
  "title": "string",
  "questions": [
    {
      "question_id": "string",
      "type": "multiple_choice | short_answer | essay",
      "question_text": "string",
      "options": ["string"] ,
      "correct_answer": "string",
      "explanation": "string",
      "difficulty": "easy | medium | hard",
      "bloom_level": "string",
      "points": "number"
    }
  ],
  "total_points": "number",
  "time_limit_minutes": "number | null",
  "created_at": "datetime"
}
```

**Data Model — QuizAttempt:**
```json
{
  "_id": "ObjectId",
  "quiz_id": "ObjectId",
  "user_id": "ObjectId",
  "answers": [
    {
      "question_id": "string",
      "user_answer": "string",
      "is_correct": "boolean",
      "score": "number",
      "ai_feedback": "string | null"
    }
  ],
  "total_score": "number",
  "max_score": "number",
  "percentage": "number",
  "started_at": "datetime",
  "completed_at": "datetime"
}
```

---

### 4.8 Đề kiểm tra theo Ma trận đề

**Luồng xử lý:**
```
User chọn "Tạo đề kiểm tra"
  → Chọn nguồn: [Từ tài liệu] hoặc [Nhập từ khóa/mô tả]
  → Tạo/chọn Ma trận đề:
    ┌──────────────┬──────────┬───────────┬──────────┬──────────────┐
    │ Chủ đề       │ Nhận biết│ Thông hiểu│ Vận dụng │ Vận dụng cao│
    ├──────────────┼──────────┼───────────┼──────────┼──────────────┤
    │ Chủ đề A     │    3     │     2     │    1     │      1       │
    │ Chủ đề B     │    2     │     3     │    2     │      0       │
    │ ...          │    ...   │    ...    │   ...    │     ...      │
    └──────────────┴──────────┴───────────┴──────────┴──────────────┘
  → [AI] Sinh câu hỏi cho từng ô ma trận
  → Tổng hợp thành đề hoàn chỉnh
  → Lưu & cho phép tải PDF / làm online
```

**Data Model — ExamBlueprint (Ma trận đề):**
```json
{
  "_id": "ObjectId",
  "user_id": "ObjectId",
  "title": "string",
  "description": "string",
  "matrix": [
    {
      "topic": "string",
      "levels": {
        "remember": "number",
        "understand": "number",
        "apply": "number",
        "analyze": "number"
      }
    }
  ],
  "total_questions": "number",
  "created_at": "datetime"
}
```

**Data Model — Exam:**
```json
{
  "_id": "ObjectId",
  "user_id": "ObjectId",
  "blueprint_id": "ObjectId",
  "document_id": "ObjectId | null",
  "source_type": "document | manual_input",
  "source_description": "string | null",
  "title": "string",
  "questions": [
    {
      "question_id": "string",
      "topic": "string",
      "bloom_level": "remember | understand | apply | analyze",
      "type": "multiple_choice | short_answer | essay",
      "question_text": "string",
      "options": ["string"],
      "correct_answer": "string",
      "explanation": "string",
      "points": "number"
    }
  ],
  "total_points": "number",
  "time_limit_minutes": "number",
  "created_at": "datetime"
}
```

---

### 4.9 Hỏi đáp AI (RAG Chatbot)

**Luồng xử lý:**
```
User chọn tài liệu → Mở Chat
  → Nhập câu hỏi
  → [Backend] Sinh embedding cho câu hỏi
  → Truy vấn ChromaDB → Top-K chunks liên quan (k=5)
  → Xây dựng prompt: System + Context chunks + Conversation history + Question
  → Gọi Groq API (streaming)
  → Stream response về frontend (SSE)
  → Lưu lịch sử hội thoại
```

**Data Model — Conversation:**
```json
{
  "_id": "ObjectId",
  "user_id": "ObjectId",
  "document_id": "ObjectId",
  "title": "string (auto-generated)",
  "messages": [
    {
      "message_id": "string",
      "role": "user | assistant",
      "content": "string",
      "sources": [
        {
          "chunk_text": "string (trích đoạn)",
          "page": "number | null"
        }
      ],
      "created_at": "datetime"
    }
  ],
  "created_at": "datetime",
  "updated_at": "datetime"
}
```

**RAG Configuration:**
- Chunk size: 1000 chars, overlap: 200
- Top-K retrieval: 5
- Similarity: cosine
- Conversation memory: sliding window (last 10 messages)
- Context grounding: prompt instructs LLM to answer ONLY from provided context

---

### 4.10 Giải bài tập

**Luồng xử lý:**
```
User nhập bài tập (text / ảnh)
  → [AI] Phân loại: Toán | Lập trình | Logic | Tổng quát
  → Chọn strategy:
    [Toán] → Chain-of-Thought + Mathematical Reasoning
    [Lập trình] → PAL (Program-Aided Language) + Code execution
    [Logic/Tổng quát] → Logical Reasoning + Step-by-step
  → Sinh lời giải từng bước (streaming)
  → Render: Markdown + KaTeX (toán) + Code highlight (lập trình)
  → Lưu lịch sử giải bài
```

**Data Model — Solution:**
```json
{
  "_id": "ObjectId",
  "user_id": "ObjectId",
  "problem_text": "string",
  "problem_type": "math | programming | logic | general",
  "solution_steps": [
    {
      "step_number": "number",
      "description": "string",
      "content": "string (markdown)"
    }
  ],
  "final_answer": "string",
  "created_at": "datetime"
}
```

---

## 5. API Endpoints

### 5.1 Auth
```
POST   /api/auth/register          # Đăng ký
POST   /api/auth/login             # Đăng nhập → JWT
POST   /api/auth/refresh           # Refresh token
GET    /api/auth/me                # Thông tin user hiện tại
PUT    /api/auth/me                # Cập nhật profile
```

### 5.2 Documents
```
POST   /api/documents/upload       # Upload tài liệu
GET    /api/documents              # Danh sách tài liệu
GET    /api/documents/:id          # Chi tiết tài liệu
DELETE /api/documents/:id          # Xóa tài liệu
GET    /api/documents/:id/status   # Trạng thái xử lý
```

### 5.3 Summaries
```
POST   /api/summaries/outline      # Sinh outline tóm tắt
POST   /api/summaries/generate     # Sinh tóm tắt (sau khi confirm outline)
GET    /api/summaries/:doc_id      # Lấy tóm tắt của tài liệu
```

### 5.4 Learning Paths
```
POST   /api/learning-paths/outline         # Sinh outline lộ trình
POST   /api/learning-paths/generate        # Sinh lộ trình chi tiết
GET    /api/learning-paths                 # Danh sách lộ trình
GET    /api/learning-paths/:id             # Chi tiết lộ trình
PUT    /api/learning-paths/:id/progress    # Cập nhật tiến độ
POST   /api/learning-paths/:id/complete-lesson  # Đánh dấu hoàn thành bài
POST   /api/learning-paths/:id/end-session      # Kết thúc buổi học
```

### 5.5 Flashcards
```
POST   /api/flashcards/outline     # Sinh outline flashcard
POST   /api/flashcards/generate    # Sinh flashcards
GET    /api/flashcards             # Danh sách bộ flashcard
GET    /api/flashcards/:id         # Chi tiết bộ flashcard
PUT    /api/flashcards/:id/review  # Cập nhật review status
```

### 5.6 Quizzes (Đề ôn tập)
```
POST   /api/quizzes/outline        # Sinh outline đề ôn tập
POST   /api/quizzes/generate       # Sinh đề ôn tập
GET    /api/quizzes                # Danh sách đề
GET    /api/quizzes/:id            # Chi tiết đề
POST   /api/quizzes/:id/submit     # Nộp bài & chấm điểm
GET    /api/quizzes/:id/attempts   # Lịch sử làm bài
```

### 5.7 Exams (Đề kiểm tra theo ma trận)
```
POST   /api/exams/blueprints       # Tạo ma trận đề
GET    /api/exams/blueprints       # Danh sách ma trận
POST   /api/exams/generate         # Sinh đề từ ma trận
GET    /api/exams                  # Danh sách đề kiểm tra
GET    /api/exams/:id              # Chi tiết đề
GET    /api/exams/:id/pdf          # Tải PDF
POST   /api/exams/:id/submit       # Nộp bài
```

### 5.8 Chat (RAG)
```
POST   /api/chat/conversations             # Tạo conversation mới
GET    /api/chat/conversations             # Danh sách conversations
GET    /api/chat/conversations/:id         # Lịch sử chat
POST   /api/chat/conversations/:id/message # Gửi message (SSE streaming)
DELETE /api/chat/conversations/:id         # Xóa conversation
```

### 5.9 Solver (Giải bài tập)
```
POST   /api/solver/solve           # Giải bài tập (SSE streaming)
GET    /api/solver/history         # Lịch sử giải bài
GET    /api/solver/:id             # Chi tiết lời giải
```

### 5.10 Dashboard & Stats
```
GET    /api/dashboard/stats        # Tổng quan stats
GET    /api/dashboard/activity     # Hoạt động gần đây
GET    /api/dashboard/achievements # Thành tích
```

---

## 6. Frontend Pages & Layout

### 6.1 Page Structure

```
/                           → Landing page (public)
/login                      → Đăng nhập
/register                   → Đăng ký

/dashboard                  → Dashboard tổng quan
/documents                  → Quản lý tài liệu
/documents/:id              → Chi tiết tài liệu + actions

/summaries/:doc_id          → Xem/tạo tóm tắt

/learning-paths             → Danh sách lộ trình
/learning-paths/:id         → Dashboard lộ trình
/learning-paths/:id/study   → Giao diện học bài (study mode)

/flashcards                 → Danh sách bộ flashcard
/flashcards/:id             → Review flashcards
/flashcards/:id/study       → Chế độ học flashcard

/quizzes                    → Danh sách đề ôn tập
/quizzes/:id                → Xem đề
/quizzes/:id/take           → Làm bài

/exams                      → Quản lý đề kiểm tra
/exams/create               → Tạo ma trận & sinh đề
/exams/:id                  → Xem đề
/exams/:id/take             → Làm bài

/chat                       → Danh sách hội thoại
/chat/:id                   → Chat với AI

/solver                     → Giải bài tập

/profile                    → Thông tin cá nhân
```

### 6.2 Design System

**Color Palette:**
```
Primary:      #6C5CE7 (Purple)  — Brand, CTA buttons
Secondary:    #00B894 (Green)   — Success, progress, completion
Accent:       #FDCB6E (Yellow)  — Highlights, warnings, achievements
Danger:       #E17055 (Coral)   — Errors, delete actions
Background:   #F8F9FE (Light lavender) — Main background
Surface:      #FFFFFF           — Cards, modals
Text Primary: #2D3436           — Headings, body
Text Muted:   #636E72           — Secondary text
```

**Typography:**
- Headings: Inter (bold)  
- Body: Inter (regular)
- Code: JetBrains Mono

**UI Principles:**
- Glass-morphism cards (subtle blur + border)
- Smooth transitions (Framer Motion)
- Gradient accents trên headers/CTAs
- Skeleton loading cho AI responses
- Dark mode support (phase 2)

---

## 7. Project Structure

### 7.1 Backend

```
backend/
├── app/
│   ├── main.py                    # FastAPI app entry
│   ├── config.py                  # Settings (env vars)
│   ├── database.py                # MongoDB + ChromaDB connection
│   │
│   ├── models/                    # Beanie document models
│   │   ├── user.py
│   │   ├── document.py
│   │   ├── summary.py
│   │   ├── learning_path.py
│   │   ├── flashcard.py
│   │   ├── quiz.py
│   │   ├── exam.py
│   │   ├── conversation.py
│   │   └── solution.py
│   │
│   ├── schemas/                   # Pydantic request/response schemas
│   │   ├── auth.py
│   │   ├── document.py
│   │   └── ...
│   │
│   ├── routers/                   # API route handlers
│   │   ├── auth.py
│   │   ├── documents.py
│   │   ├── summaries.py
│   │   ├── learning_paths.py
│   │   ├── flashcards.py
│   │   ├── quizzes.py
│   │   ├── exams.py
│   │   ├── chat.py
│   │   ├── solver.py
│   │   └── dashboard.py
│   │
│   ├── services/                  # Business logic
│   │   ├── document_service.py
│   │   ├── summary_service.py
│   │   ├── learning_path_service.py
│   │   ├── flashcard_service.py
│   │   ├── quiz_service.py
│   │   ├── exam_service.py
│   │   ├── chat_service.py
│   │   ├── solver_service.py
│   │   └── progress_service.py
│   │
│   ├── ai/                        # AI engine
│   │   ├── llm_client.py          # Groq client wrapper
│   │   ├── embedding.py           # Embedding pipeline
│   │   ├── rag.py                 # RAG retrieval logic
│   │   ├── prompts/               # Prompt templates
│   │   │   ├── summary.py
│   │   │   ├── flashcard.py
│   │   │   ├── quiz.py
│   │   │   ├── exam.py
│   │   │   ├── solver.py
│   │   │   ├── learning_path.py
│   │   │   └── chat.py
│   │   └── chains/                # LangChain chains
│   │       ├── summary_chain.py
│   │       ├── quiz_chain.py
│   │       └── ...
│   │
│   ├── utils/                     # Helpers
│   │   ├── file_processor.py      # PDF/DOCX extraction
│   │   ├── text_cleaner.py        # Text normalization
│   │   ├── pdf_generator.py       # Generate exam PDFs
│   │   └── security.py            # JWT, hashing
│   │
│   └── middleware/
│       ├── auth.py                # JWT verification
│       └── rate_limit.py          # Rate limiting
│
├── requirements.txt
├── Dockerfile
├── .env.example
└── README.md
```

### 7.2 Frontend

```
frontend/
├── public/
├── src/
│   ├── main.jsx
│   ├── App.jsx
│   │
│   ├── api/                       # API client
│   │   ├── client.js              # Axios instance
│   │   ├── auth.js
│   │   ├── documents.js
│   │   ├── summaries.js
│   │   ├── learningPaths.js
│   │   ├── flashcards.js
│   │   ├── quizzes.js
│   │   ├── exams.js
│   │   ├── chat.js
│   │   ├── solver.js
│   │   └── dashboard.js
│   │
│   ├── stores/                    # Zustand stores
│   │   ├── authStore.js
│   │   ├── documentStore.js
│   │   └── uiStore.js
│   │
│   ├── pages/                     # Page components
│   │   ├── Landing.jsx
│   │   ├── Login.jsx
│   │   ├── Register.jsx
│   │   ├── Dashboard.jsx
│   │   ├── Documents/
│   │   ├── Summary/
│   │   ├── LearningPath/
│   │   │   ├── LearningPathList.jsx
│   │   │   ├── LearningPathDashboard.jsx
│   │   │   └── StudyMode.jsx
│   │   ├── Flashcards/
│   │   ├── Quizzes/
│   │   ├── Exams/
│   │   ├── Chat/
│   │   ├── Solver/
│   │   └── Profile/
│   │
│   ├── components/                # Shared components
│   │   ├── ui/                    # shadcn/ui components
│   │   ├── layout/
│   │   │   ├── Sidebar.jsx
│   │   │   ├── Header.jsx
│   │   │   └── AppLayout.jsx
│   │   ├── OutlineEditor.jsx      # Reusable outline confirm/edit
│   │   ├── StreamingText.jsx      # SSE text streaming display
│   │   ├── MarkdownRenderer.jsx   # Markdown + KaTeX + Code
│   │   ├── FileUpload.jsx
│   │   ├── ProgressRing.jsx
│   │   └── AchievementToast.jsx
│   │
│   ├── hooks/                     # Custom hooks
│   │   ├── useAuth.js
│   │   ├── useSSE.js              # SSE streaming hook
│   │   └── useDebounce.js
│   │
│   ├── lib/                       # Utilities
│   │   └── utils.js
│   │
│   └── styles/
│       └── globals.css            # Tailwind base + custom
│
├── tailwind.config.js
├── vite.config.js
├── package.json
└── .env.example
```

---

## 8. Deployment Architecture

```
┌────────────────────┐     ┌────────────────────┐
│    Vercel           │     │    Render           │
│    (Frontend)       │────▶│    (Backend)        │
│    React SPA        │     │    FastAPI + Docker  │
│    CDN + Edge       │     │    Background Worker │
└────────────────────┘     └────┬───────────┬────┘
                                │           │
                    ┌───────────▼──┐  ┌─────▼──────────┐
                    │ MongoDB Atlas│  │ ChromaDB Cloud  │
                    │ (Free tier)  │  │ (Vector store)  │
                    └──────────────┘  └────────────────┘
```

**Environment Variables (Backend):**
```env
# Database
MONGODB_URI=mongodb+srv://...
CHROMA_HOST=https://...
CHROMA_API_KEY=...

# AI
GROQ_API_KEY=gsk_...
EMBEDDING_MODEL=all-MiniLM-L6-v2

# Auth
JWT_SECRET=...
JWT_ALGORITHM=HS256
JWT_EXPIRY_MINUTES=60

# Redis (optional, for Celery)
REDIS_URL=redis://...

# CORS
FRONTEND_URL=https://your-app.vercel.app
```

---

## 9. Phân giai đoạn phát triển

### Phase 1 — Foundation (Core)
- [ ] Project setup (backend + frontend)
- [ ] Auth (register, login, JWT)
- [ ] Upload & xử lý tài liệu (PDF/DOCX → chunks → embeddings)
- [ ] Tóm tắt tài liệu (Human-in-the-Loop)
- [ ] RAG Chat (hỏi đáp AI)
- [ ] Dashboard cơ bản

### Phase 2 — Learning Tools
- [ ] Sinh Flashcards
- [ ] Đề ôn tập tự động
- [ ] Giải bài tập

### Phase 3 — Advanced
- [ ] Lộ trình học tập + Học bài (Study Mode)
- [ ] Đề kiểm tra theo ma trận đề
- [ ] Progress tracking & achievements
- [ ] Export PDF

### Phase 4 — Polish
- [ ] Dark mode
- [ ] Performance optimization
- [ ] Mobile responsive refinement
- [ ] Error handling & edge cases

---

## 10. Cải tiến so với bản tham khảo

| # | Cải tiến | Mô tả |
|---|----------|--------|
| 1 | **Groq LPU** thay GPT-3.5 | Tốc độ inference nhanh hơn 10-20x, trải nghiệm user mượt hơn |
| 2 | **SSE Streaming** toàn bộ | Tất cả AI response đều stream real-time, không phải đợi |
| 3 | **Dual-model strategy** | Llama 3.3 70B cho task phức tạp, Gemma 2 9B cho task nhẹ → tối ưu cost & speed |
| 4 | **Beanie ODM** | Type-safe MongoDB, async native, thay vì raw pymongo |
| 5 | **shadcn/ui + Tailwind** | Design system nhất quán, component library chất lượng cao |
| 6 | **Zustand** thay Redux | State management đơn giản, ít boilerplate |
| 7 | **Achievement system** | Gamification: streak, milestones, badges → tăng motivation |
| 8 | **Reusable OutlineEditor** | Component dùng chung cho tất cả Human-in-the-Loop flows |
| 9 | **Structured output** (JSON mode) | Dùng Pydantic + LangChain structured output → AI trả JSON chuẩn, ít lỗi parsing |
| 10 | **Async toàn bộ** | FastAPI async + Beanie async + httpx async → throughput cao |

---

*Spec này là blueprint đầy đủ để bắt đầu phát triển. Sẵn sàng triển khai khi bạn confirm.*
