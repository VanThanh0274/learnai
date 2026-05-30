# 📘 LearnAI — Tài liệu Kiến trúc & Hệ thống Chi tiết

> **Version:** 1.0 · **Ngày:** 2026-03-13 · **Codename:** LearnAI

---

## 1. Tổng quan Dự án

**LearnAI** là nền tảng học tập thông minh ứng dụng AI (LLM + RAG) để xử lý tài liệu học tập. Hệ thống cung cấp 10 chức năng chính:

| # | Chức năng | Mô tả | 
|---|-----------|-------|
| 1 | **Document Management** | Upload PDF/DOCX, trích xuất text, chunking, embedding vào vector DB |
| 2 | **AI Summary** | Tóm tắt tài liệu theo outline (Human-in-the-Loop), stream Markdown |
| 3 | **RAG Chat** | Hỏi đáp tài liệu với nguồn trích dẫn, hybrid search (dense+sparse) |
| 4 | **Flashcards** | AI sinh flashcard Q&A, chế độ flip study, confidence rating |
| 5 | **Quiz** | Đề ôn tập (MC/short/essay), auto-grade + AI-grade |
| 6 | **Exam Matrix** | Đề kiểm tra theo ma trận Bloom's Taxonomy, export PDF |
| 7 | **Solver** | Giải bài tập (Math CoT + KaTeX, Code PAL, Logic) |
| 8 | **Learning Path** | Lộ trình học theo Bloom's, theory + exercises, progress tracking |
| 9 | **Achievements** | 6 badges, streak tracking, dashboard showcase |
| 10 | **Dark Mode** | Toggle sáng/tối, persist localStorage |

### 1.1 Mô hình Human-in-the-Loop

Hầu hết chức năng AI đều theo quy trình 3 bước:
```
1. AI sinh Outline (dàn ý) → 2. User chỉnh sửa/xác nhận → 3. AI sinh nội dung chi tiết
```

---

## 2. Tech Stack

### 2.1 Backend

| Thành phần | Công nghệ | Phiên bản |
|---|---|---|
| Framework | FastAPI | 0.115.6 |
| ASGI Server | Uvicorn | 0.34.0 |
| ODM | Beanie (MongoDB) | 1.27.0 |
| MongoDB Driver | Motor | 3.6.0 |
| Auth | JWT (python-jose) + bcrypt | 3.3.0 |
| File Processing | PyMuPDF + python-docx | 1.25.3 / 1.1.2 |
| PDF Generation | ReportLab | latest |
| AI/LLM | LangChain + LangChain-Groq | 0.3.14 / 0.2.4 |
| Vector DB | ChromaDB Cloud | ≥1.5.5 |
| Rate Limiting | SlowAPI | 0.1.9 |
| Validation | Pydantic v2 | 2.10.4 |

### 2.2 Frontend

| Thành phần | Công nghệ | Phiên bản |
|---|---|---|
| Framework | React | 19.2.0 |
| Build Tool | Vite | 7.3.1 |
| Styling | Tailwind CSS v4 + shadcn/ui | 4.2.1 / 4.0.5 |
| State Management | Zustand | 5.0.11 |
| Animations | Framer Motion | 12.35.2 |
| Charts | Recharts | 3.8.0 |
| Markdown/Math | react-markdown + rehype-katex + remark-math | 10.1.0 |
| HTTP Client | Axios | 1.13.6 |
| Routing | React Router DOM | 7.13.1 |
| Icons | Lucide React | 0.577.0 |
| Font | Geist Variable | 5.2.8 |

### 2.3 AI / LLM Stack

| Thành phần | Chi tiết |
|---|---|
| LLM Provider | **Groq** (LPU inference) |
| Model chính (HEAVY) | `openai/gpt-oss-120b` — 131K ctx, 65K output, 500 tps |
| Model phụ (LIGHT) | `openai/gpt-oss-20b` — 131K ctx, 65K output, 1000 tps |
| Dense Embedding | Chroma Cloud Qwen (`QWEN3_EMBEDDING_0p6B`) |
| Sparse Embedding | SPLADE (`SPLADE_PP_EN_V1`) |
| API Key Rotation | Hỗ trợ tối đa 3 Groq keys, chọn ngẫu nhiên |

---

## 3. Kiến trúc Hệ thống

```
┌───────────────────────────────────────────────────────────┐
│                  FRONTEND (Vercel)                         │
│             React 19 + Vite + Tailwind v4                  │
│  ┌──────────┬──────────┬──────────┬──────────┬─────────┐  │
│  │Dashboard │Documents │Learning  │ Exams    │ AI Chat │  │
│  │          │ Manager  │ Path     │ Builder  │         │  │
│  └──────────┴──────────┴──────────┴──────────┴─────────┘  │
└──────────────────────┬────────────────────────────────────┘
                       │ HTTPS / SSE
┌──────────────────────▼────────────────────────────────────┐
│                 BACKEND (Render)                           │
│                 FastAPI + Python                           │
│  ┌────────────────────────────────────────────────────┐   │
│  │              API Gateway Layer                      │   │
│  │     Auth Middleware · Rate Limiting · CORS          │   │
│  │     Security Headers · GZip Compression             │   │
│  └────────────────────┬───────────────────────────────┘   │
│  ┌────────────────────▼───────────────────────────────┐   │
│  │            Service Layer (10 services)              │   │
│  │  document · summary · chat · flashcard · quiz      │   │
│  │  exam · solver · learning_path · dashboard         │   │
│  │  achievement                                        │   │
│  └────────────────────┬───────────────────────────────┘   │
│  ┌────────────────────▼───────────────────────────────┐   │
│  │              AI Engine Layer                        │   │
│  │   LLM Client · Embedding Pipeline · RAG Pipeline   │   │
│  │   7 Prompt Template modules                         │   │
│  └────────────────────┬───────────────────────────────┘   │
└──────┬────────────────┼────────────────┬──────────────────┘
       ▼                ▼                ▼
┌──────────┐    ┌──────────────┐   ┌──────────┐
│ MongoDB  │    │ ChromaDB     │   │  Groq    │
│ Atlas    │    │ Cloud        │   │  LLM API │
│          │    │ (Vectors)    │   │          │
└──────────┘    └──────────────┘   └──────────┘
```

---

## 4. Chi tiết Backend

### 4.1 Entry Point (`main.py`)

- **Lifespan**: `init_db()` → `create_indexes()` → yield → `close_db()`
- **Rate Limiter**: SlowAPI, mặc định `100/minute`
- **Middleware stack** (thứ tự thực thi):
  1. CORSMiddleware (allow `FRONTEND_URL`)
  2. GZipMiddleware (minimum 1000 bytes)
  3. SecurityHeadersMiddleware (X-Content-Type-Options, X-Frame-Options, X-XSS-Protection, Referrer-Policy)
- **10 Routers** được đăng ký: auth, documents, summaries, chat, dashboard, flashcards, quizzes, solver, learning_paths, exams
- **MongoDB Indexes**: Tự động tạo index trên `user_id`, `document_id`, `quiz_id`, `exam_id`

### 4.2 Cấu hình (`config.py`)

Sử dụng `pydantic-settings` với `BaseSettings`, đọc từ `.env`:

| Biến | Mặc định | Mô tả |
|------|----------|-------|
| `MONGODB_URI` | `mongodb://localhost:27017` | Connection string |
| `MONGODB_DB_NAME` | `learnai` | Tên database |
| `JWT_SECRET` | `change-me-in-production` | Secret ký JWT |
| `JWT_ACCESS_EXPIRY_MINUTES` | `60` | Hạn access token |
| `JWT_REFRESH_EXPIRY_DAYS` | `7` | Hạn refresh token |
| `GROQ_API_KEY` / `_2` / `_3` | — | Groq API keys (rotation) |
| `CHROMA_API_KEY` / `TENANT` / `DATABASE` | — | Chroma Cloud config |
| `FRONTEND_URL` | `http://localhost:5173` | CORS origin |

### 4.3 Database Layer (`database.py`)

- **MongoDB**: `AsyncIOMotorClient` → Beanie `init_beanie()` với 10 document models
- **ChromaDB**: `chromadb.CloudClient` kết nối Chroma Cloud (tenant + database + API key)

### 4.4 Data Models (9 Beanie Documents)

#### User
```
Collection: "users"
Fields: email (unique indexed), username, password_hash, avatar_url, stats (UserStats), achievements [str], created_at, updated_at
UserStats: documents_uploaded, flashcards_reviewed, quizzes_completed, study_streak, total_study_time_minutes
```

#### DocumentModel
```
Collection: "documents"
Fields: user_id (indexed), title, file_name, file_type (pdf|docx), file_size_bytes, raw_text, chunk_count, chroma_collection_id, status (uploading|processing|ready|error), error_message, created_at, updated_at
```

#### SummaryModel
```
Collection: "summaries"
Fields: user_id, document_id (indexed), outline [OutlineSection], content (markdown), created_at, updated_at
OutlineSection: title, key_points [str], confirmed (bool)
```

#### ConversationModel
```
Collection: "conversations"
Fields: user_id, document_id (indexed), title, messages [ChatMessage], created_at, updated_at
ChatMessage: role (user|assistant), content, sources [ChatSource]
ChatSource: chunk_text, chunk_index
```

#### FlashcardSetModel
```
Collection: "flashcard_sets"
Fields: user_id, document_id (indexed), title, cards [Flashcard], total_cards, outline_data, created_at, updated_at
Flashcard: card_id, question, answer, topic, difficulty (easy|medium|hard), review_count, confidence (0-3)
```

#### QuizModel + QuizAttemptModel
```
Collection: "quizzes" / "quiz_attempts"
QuizModel: user_id, document_id, title, questions [QuizQuestion], total_questions, outline_data
QuizQuestion: question_id, type (MC|short|essay), text, options, correct_answer, explanation, difficulty, points, topic
QuizAttemptModel: user_id, quiz_id, answers [QuizAnswer], total_score, max_score, percentage, time_taken_seconds
```

#### ExamModel + ExamAttemptModel
```
Collection: "exams" / "exam_attempts"
ExamModel: user_id, document_id?, description?, title, source_type (document|description), blueprint (ExamBlueprint), questions [ExamQuestion]
ExamBlueprint: topics [str], matrix [MatrixCell], total_questions
MatrixCell: topic, bloom_level (remember|understand|apply|analyze), count
ExamQuestion: extends QuizQuestion + bloom_level
ExamAttemptModel: tương tự QuizAttemptModel
```

#### LearningPathModel
```
Collection: "learning_paths"
Fields: user_id, document_id, title, phases [Phase], progress (LearningProgress), outline_data, outline_confirmed
Phase: phase_id, title, lessons [Lesson]
Lesson: lesson_id, type (theory|exercise), title, bloom_level, estimated_minutes, content, completed, score, completed_at
LearningProgress: completed_lessons, total_lessons, overall_percent, total_study_time_minutes, last_studied_at
```

#### SolutionModel
```
Collection: "solutions"
Fields: user_id, problem_text, problem_type (math|code|logic|general), solution_content (markdown), created_at
```

### 4.5 AI Engine Layer

#### LLM Client (`ai/llm_client.py`)
- **3 hàm chính**: `generate()` (sync), `generate_stream()` (async generator), `generate_json()` (parse JSON output)
- **Key rotation**: Random chọn từ tối đa 3 keys
- **Temperature**: 0.3 (mặc định)
- **JSON cleanup**: Tự động strip markdown code blocks từ LLM output

#### Embedding Pipeline (`ai/embedding.py`)
- **Dense**: Chroma Cloud Qwen Embedding (`QWEN3_EMBEDDING_0p6B`, task="retrieval_document")
- **Sparse**: SPLADE (`SPLADE_PP_EN_V1`) cho keyword-based search
- **Lazy singleton**: Chỉ khởi tạo một lần khi cần

#### RAG Pipeline (`ai/rag.py`)
- **Text Splitter**: `RecursiveCharacterTextSplitter` (chunk_size=1000, overlap=200)
- **Sub-splitting**: Tự động cắt nhỏ nếu chunk > 16KB (giới hạn Chroma Cloud)
- **Hybrid Search** (RRF): Dense Knn (70%) + Sparse Knn (30%), k=60
- **Collection strategy**: Per-user collection (`user_{user_id}`), documents phân biệt bởi metadata `document_id`
- **Batch upsert**: 100 chunks/batch
- **Schema**: VectorIndexConfig (dense) + SparseVectorIndexConfig (sparse) + GroupBy deduplication

#### Prompt Templates (7 modules)
Mỗi module chứa system prompt + user prompt template:

| Module | Prompts |
|--------|---------|
| `summary` | OUTLINE_SYSTEM/USER, GENERATE_SYSTEM/USER |
| `flashcard` | OUTLINE_SYSTEM/USER, GENERATE_SYSTEM/USER |
| `quiz` | OUTLINE_SYSTEM/USER, GENERATE_SYSTEM/USER, GRADE_ESSAY_SYSTEM/USER |
| `exam` | BLUEPRINT_FROM_DOC, BLUEPRINT_FROM_DESC, MATRIX_GENERATE, GRADE_ESSAY |
| `chat` | RAG_SYSTEM, RAG_USER (với context + chat_history + question) |
| `solver` | CLASSIFY, SOLVE_MATH/CODE/LOGIC/GENERAL |
| `learning_path` | OUTLINE, GENERATE_THEORY, GENERATE_EXERCISE, GRADE_EXERCISE |

### 4.6 Service Layer (10 services)

#### document_service
- `upload_document`: Tạo record → status="processing"
- `process_document` (background): Extract text → chunk → embed vào Chroma Cloud → status="ready"
- `delete_document`: Xóa chunks từ Chroma + xóa MongoDB record

#### summary_service
- `generate_outline`: LLM sinh outline (8000 chars) → lưu OutlineSections
- `update_outline`: User chỉnh sửa outline
- `generate_summary_stream`: Stream markdown summary (12000 chars) → SSE → lưu sau khi stream xong

#### chat_service
- `send_message_stream`: Save user msg → RAG query (top-5 hybrid) → build context + history (6 msgs) → LLM stream → save assistant msg + sources

#### flashcard_service
- **Outline**: MODEL_LIGHT sinh topic outline
- **Generate**: MODEL_HEAVY sinh cards (UUID card_id)
- **Review**: Cập nhật confidence (0-3) + review_count

#### quiz_service
- **Grading logic**:
  - MC: So sánh chính xác `student_answer == correct_answer`
  - Short: Normalize lowercase, kiểm tra contains
  - Essay: AI grading (MODEL_LIGHT), score 0-5, feedback

#### exam_service
- **Blueprint**: Từ document hoặc free-text description
- **Generate**: Iterate matrix cells → LLM sinh câu hỏi per cell
- **Grading**: Giống quiz_service

#### learning_path_service (phức tạp nhất, 366 lines)
- **generate_path**: Build Phase/Lesson structure từ outline, content rỗng (on-demand)
- **generate_lesson_content**: 
  - Theory → stream via SSE (MODEL_HEAVY) → lưu markdown
  - Exercise → generate_json → lưu JSON questions
- **complete_lesson**: Grade exercises (MC auto + short AI grade) → update progress
- **end_session**: Tổng kết buổi học, cập nhật study time

#### solver_service
- `classify_problem`: MODEL_LIGHT → phân loại math/code/logic/general
- `solve_stream`: Chọn prompt strategy theo type → MODEL_HEAVY stream

#### dashboard_service
- `get_dashboard_stats`: Count documents, conversations, summaries + user streak
- `get_recent_activity`: Merge & sort recent docs, chats, summaries

#### achievement_service
- **6 achievements**: first_document, scholar (10 docs), memory_master (100 flashcards), persistent (7-day streak), perfect_score (100%), path_complete
- `calculate_streak`: Duyệt tất cả activity dates (docs, quiz/exam attempts, learning path lessons) → đếm ngày liên tiếp

### 4.7 Utilities

| File | Chức năng |
|------|-----------|
| `security.py` | `hash_password` (bcrypt), `verify_password`, `create_access_token`, `create_refresh_token`, `decode_token` (HS256 JWT) |
| `file_processor.py` | `extract_text_pdf` (PyMuPDF), `extract_text_docx` (python-docx), `clean_text` (normalize whitespace) |
| `sse.py` | `create_sse_response`: Wrap async generator → `StreamingResponse` text/event-stream, format `data: {"content": "..."}\n\n`, kết thúc `[DONE]` |
| `pdf_generator.py` | `generate_exam_pdf`: ReportLab A4, hỗ trợ Vietnamese font, câu hỏi + đáp án, answer key page |
| `logger.py` | Structured logging, suppress noisy loggers (chromadb, httpcore, httpx, pymongo) |

### 4.8 Middleware

| Middleware | Mô tả |
|-----------|-------|
| `auth.py` | `get_current_user(credentials)`: Decode JWT → verify type="access" → `User.get(sub)` |

---

## 5. Chi tiết Frontend

### 5.1 Entry Point & Routing (`App.jsx`)

- **Lazy Loading**: Tất cả 25+ page components đều dùng `React.lazy()` + `Suspense`
- **Route Structure**:
  - **Public**: `/` (Landing), `/login`, `/register`
  - **Protected** (wrap `ProtectedRoute` + `AppLayout`):
    - `/dashboard` — Dashboard tổng quan
    - `/documents`, `/documents/:id` — Quản lý tài liệu
    - `/documents/:docId/summary` — Tóm tắt
    - `/learning-paths/*` — Lộ trình (list/create/dashboard/study)
    - `/flashcards/*` — Flashcards (list/create/detail/study)
    - `/quizzes/*` — Quiz (list/create/take/result)
    - `/exams/*` — Exams (list/create/take/result)
    - `/chat`, `/chat/:id` — RAG Chat
    - `/solver` — Giải bài tập
    - `/profile` — Thông tin cá nhân

### 5.2 State Management (`stores/authStore.js`)

Zustand store duy nhất cho auth:
- **Persist**: `token` + `user` → `localStorage`
- **Actions**: `login`, `register`, `logout`, `loadUser`, `updateUser`
- **Auto-load**: `App.jsx` gọi `loadUser()` khi có token

### 5.3 API Layer (`api/`)

| File | Endpoints |
|------|-----------|
| `client.js` | Axios instance, base URL từ `VITE_API_URL`, request interceptor (Bearer token), response interceptor (401 → redirect login) |
| `auth.js` | Login, Register |
| `documents.js` | Upload (multipart + progress), CRUD |
| `summaries.js` | Outline, Generate |
| `chat.js` | Conversations CRUD, Send message |
| `flashcards.js` | Outline, Generate, Review, CRUD |
| `quizzes.js` | Outline, Generate, Submit, Attempts, CRUD |
| `exams.js` | Blueprint, Generate, Submit, PDF download, CRUD |
| `learningPaths.js` | Outline, Generate, Lessons, Complete, End session, CRUD |
| `solver.js` | Solve (POST SSE with async generator), History |
| `dashboard.js` | Stats, Activity, Achievements |

### 5.4 SSE Hook (`hooks/useSSE.js`)

Custom hook cho Server-Sent Events:
- Sử dụng `fetch()` + `ReadableStream` (hỗ trợ Bearer token, không dùng EventSource)
- State: `data` (accumulated text), `isStreaming`, `error`
- Methods: `start(url)`, `stop()` (AbortController)
- Parse: `data: {...}\n\n` → JSON → accumulate `content`

### 5.5 Design System (`index.css`)

- **CSS Framework**: Tailwind CSS v4 + shadcn/ui + tw-animate-css
- **Font**: Geist Variable (sans-serif)
- **Theme**: oklch color space, full dark mode support
- **Colors**: Primary (purple oklch), Secondary (green), Accent, Destructive
- **Charts**: 5 chart colors cho Recharts

---

## 6. API Endpoints (Tổng hợp)

### Auth — `/api/auth`
| Method | Path | Mô tả |
|--------|------|-------|
| POST | `/register` | Đăng ký → JWT |
| POST | `/login` | Đăng nhập → JWT |
| POST | `/refresh` | Refresh token |
| GET | `/me` | Thông tin user |
| PUT | `/me` | Cập nhật profile |

### Documents — `/api/documents`
| Method | Path | Mô tả |
|--------|------|-------|
| POST | `/upload` | Upload PDF/DOCX (max 20MB) |
| GET | `/` | Danh sách tài liệu |
| GET | `/:id` | Chi tiết (có raw_text) |
| GET | `/:id/status` | Trạng thái xử lý |
| DELETE | `/:id` | Xóa tài liệu + chunks |

### Summaries — `/api/summaries`
| Method | Path | Mô tả |
|--------|------|-------|
| POST | `/outline` | AI sinh outline |
| PUT | `/:id/outline` | User chỉnh outline |
| GET | `/:id/generate` | Stream tóm tắt (SSE) |
| GET | `/document/:doc_id` | Lấy summary theo document |

### Chat — `/api/chat`
| Method | Path | Mô tả |
|--------|------|-------|
| POST | `/conversations` | Tạo conversation |
| GET | `/conversations` | Danh sách |
| GET | `/conversations/:id` | Lịch sử chat |
| POST | `/conversations/:id/message` | Gửi tin nhắn (SSE) |
| DELETE | `/conversations/:id` | Xóa |

### Flashcards — `/api/flashcards`
| Method | Path | Mô tả |
|--------|------|-------|
| POST | `/outline` | AI sinh outline |
| PUT | `/:id/outline` | User chỉnh outline |
| POST | `/:id/generate` | AI sinh flashcards |
| GET | `/` | Danh sách sets |
| GET | `/:id` | Chi tiết set |
| DELETE | `/:id` | Xóa set |
| PUT | `/:id/cards/:card_id/review` | Review card (confidence) |

### Quizzes — `/api/quizzes`
| Method | Path | Mô tả |
|--------|------|-------|
| POST | `/outline` | AI sinh outline |
| PUT | `/:id/outline` | User chỉnh outline |
| POST | `/:id/generate` | AI sinh câu hỏi |
| GET | `/` | Danh sách (+ best score) |
| GET | `/:id` | Quiz (không đáp án) |
| GET | `/:id/detail` | Quiz (có đáp án) |
| POST | `/:id/submit` | Nộp bài & chấm |
| GET | `/:id/attempts` | Lịch sử làm bài |
| DELETE | `/:id` | Xóa quiz + attempts |

### Exams — `/api/exams`
| Method | Path | Mô tả |
|--------|------|-------|
| POST | `/blueprint` | Tạo ma trận đề (from doc/desc) |
| PUT | `/:id/blueprint` | Chỉnh ma trận |
| POST | `/:id/generate` | Sinh đề từ ma trận |
| GET | `/` | Danh sách |
| GET | `/:id` | Chi tiết (không đáp án) |
| GET | `/:id/detail` | Chi tiết (có đáp án) |
| GET | `/:id/pdf` | Tải PDF (?answers=true) |
| POST | `/:id/submit` | Nộp bài & chấm |
| GET | `/:id/attempts` | Lịch sử |
| DELETE | `/:id` | Xóa |

### Learning Paths — `/api/learning-paths`
| Method | Path | Mô tả |
|--------|------|-------|
| POST | `/outline` | AI sinh outline lộ trình |
| PUT | `/:id/outline` | User chỉnh outline |
| POST | `/:id/generate` | Build phase/lesson structure |
| GET | `/` | Danh sách |
| GET | `/:id` | Chi tiết lộ trình |
| DELETE | `/:id` | Xóa |
| POST | `/:id/lessons/:lid/generate` | Sinh nội dung bài (SSE/JSON) |
| GET | `/:id/lessons/:lid` | Lấy nội dung bài |
| POST | `/:id/lessons/:lid/complete` | Hoàn thành bài + chấm |
| POST | `/:id/end-session` | Kết thúc buổi học |

### Solver — `/api/solver`
| Method | Path | Mô tả |
|--------|------|-------|
| POST | `/solve` | Giải bài tập (SSE) |
| GET | `/history` | Lịch sử (50 gần nhất) |
| GET | `/:id` | Chi tiết lời giải |

### Dashboard — `/api/dashboard`
| Method | Path | Mô tả |
|--------|------|-------|
| GET | `/stats` | documents, conversations, summaries, streak |
| GET | `/activity` | 10 hoạt động gần nhất |
| GET | `/achievements` | Tất cả achievements + newly_unlocked |

---

## 7. Luồng Xử lý Chi tiết

### 7.1 Upload & Xử lý Tài liệu
```
Client upload file → Router validate (type, size ≤ 20MB)
  → document_service.upload_document() → MongoDB (status=processing)
  → BackgroundTasks: process_document()
    → extract_text (PyMuPDF/python-docx)
    → clean_text (normalize whitespace)
    → chunk_text (RecursiveCharacterTextSplitter, 1000/200)
    → sub-split nếu chunk > 16KB
    → add_chunks → Chroma Cloud (per-user collection, batch 100)
    → MongoDB update (raw_text, chunk_count, status=ready)
```

### 7.2 RAG Chat Flow
```
User gửi câu hỏi → Save user message
  → rag.query() → Hybrid search:
    - Dense Knn (Qwen embedding, weight=0.7)
    - Sparse Knn (SPLADE, weight=0.3)
    - RRF merge, k=60, top-5
    - Filter: document_id, GroupBy dedup
  → Build context (join chunks) + chat history (6 messages)
  → LLM stream (RAG_SYSTEM prompt) → SSE
  → Save assistant message + sources
```

### 7.3 Exam Matrix Flow
```
User chọn nguồn (document / description)
  → AI blueprint: identify topics + suggest matrix
  → User chỉnh sửa ma trận (topic × bloom_level × count)
  → Generate: iterate từng MatrixCell
    → LLM sinh {count} câu hỏi cho (topic, bloom_level)
    → Accumulate all_questions
  → Cho phép làm online hoặc tải PDF
  → Chấm điểm: MC (auto) + short (contains) + essay (AI grade)
```

### 7.4 Learning Path Flow
```
AI sinh outline (phases → lessons, mixed theory/exercise)
  → User chỉnh sửa/xác nhận
  → generate_path: Build structure (content rỗng, on-demand)
  → User chọn bài học:
    [Theory] → Stream markdown via SSE → Đọc → Mark done
    [Exercise] → Generate JSON questions → Làm bài → AI chấm
  → Update progress (completed_lessons / total_lessons)
  → End session → Tổng kết thành tích
```

---

## 8. Cấu trúc Thư mục

```
backend/
├── app/
│   ├── main.py                 # FastAPI entry, middleware, routers
│   ├── config.py               # pydantic-settings
│   ├── database.py             # MongoDB + Chroma Cloud init
│   ├── ai/
│   │   ├── llm_client.py       # Groq LLM (generate, stream, json)
│   │   ├── embedding.py        # Qwen dense + SPLADE sparse
│   │   ├── rag.py              # Hybrid RAG pipeline
│   │   └── prompts/            # 7 prompt template modules
│   ├── middleware/auth.py      # JWT auth dependency
│   ├── models/                 # 9 Beanie document models
│   ├── schemas/                # 9 Pydantic request/response schemas
│   ├── routers/                # 10 API route handlers
│   ├── services/               # 10 business logic services
│   └── utils/                  # security, file_processor, sse, pdf, logger
├── requirements.txt
├── Dockerfile
└── .env

frontend/
├── src/
│   ├── main.jsx                # React entry + dark mode init
│   ├── App.jsx                 # Routing (25+ lazy-loaded pages)
│   ├── index.css               # Tailwind v4 + shadcn design system
│   ├── api/                    # 11 API client modules (Axios + SSE)
│   ├── hooks/useSSE.js         # Custom SSE hook (fetch + ReadableStream)
│   ├── stores/authStore.js     # Zustand auth state
│   ├── components/
│   │   ├── layout/             # AppLayout
│   │   ├── shared/             # ProtectedRoute, ErrorBoundary
│   │   └── ui/                 # shadcn/ui components
│   └── pages/                  # 9 page directories + 5 root pages
├── package.json
├── vite.config.js
└── vercel.json                 # SPA rewrite
```

---

## 9. Deployment

### Backend → Render / Docker
```bash
cd backend
docker build -t learnai-backend .
docker run -p 8000:8000 --env-file .env learnai-backend
```

### Frontend → Vercel
- Connect GitHub repo → set `VITE_API_URL` → build: `npm run build` → output: `dist`
- SPA rewrite via `vercel.json`

---

## 10. Thống kê Code

| Layer | Files | Tổng lines (approx) |
|-------|-------|---------------------|
| Backend Models | 9 | ~360 |
| Backend Schemas | 9 | ~880 |
| Backend Routers | 10 | ~960 |
| Backend Services | 10 | ~1,780 |
| Backend AI (core) | 3 | ~270 |
| Backend AI (prompts) | 7 | ~640 |
| Backend Utils | 5 | ~300 |
| Backend Config/DB/Main | 3 | ~210 |
| Frontend (core) | ~50+ | ~2,000+ |
| **Tổng** | **~100+** | **~7,400+** |
