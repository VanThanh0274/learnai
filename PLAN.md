# 📋 AI Learning Platform — Development Plan v2

> **Version:** 2.0  
> **Date:** 2026-03-12  
> **Tổng số phases:** 10 (chia nhỏ, mỗi phase tập trung 1-2 chức năng)  
> **Tổng số tasks:** 150

---

## Quy ước trạng thái

- ⬜ Chưa bắt đầu
- 🔄 Đang làm
- ✅ Hoàn thành
- 🔒 Blocked (chờ dependency)

---

# ═══════════════════════════════════════════════════

# PHASE 1 — PROJECT SETUP & INFRASTRUCTURE

# ═══════════════════════════════════════════════════

> Mục tiêu: Dựng skeleton project BE + FE, config, kết nối DB, layout cơ bản.  
> Chưa có logic nghiệp vụ — chỉ setup nền tảng chạy được.

---

## 1A. Backend Skeleton

| #   | Task                                    | Chi tiết                                                                                                                                                                                                                                                                  | Status |
| --- | --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| 1   | Khởi tạo project FastAPI                | Tạo folder `backend/`, cấu trúc thư mục `app/` (models/, schemas/, routers/, services/, ai/, utils/, middleware/)                                                                                                                                                         | ✅     |
| 2   | Tạo `requirements.txt`                  | fastapi, uvicorn[standard], beanie, motor, pydantic[dotenv], pydantic-settings, python-jose[cryptography], passlib[bcrypt], pymupdf, python-docx, langchain, langchain-groq, langchain-community, chromadb, sentence-transformers, httpx, python-multipart, sse-starlette | ✅     |
| 3   | Config management (`app/config.py`)     | Pydantic `BaseSettings` load `.env`: MONGODB_URI, GROQ_API_KEY, JWT_SECRET, JWT_ALGORITHM, JWT_EXPIRY_MINUTES, CHROMA_HOST, CHROMA_API_KEY, FRONTEND_URL, EMBEDDING_MODEL                                                                                                 | ✅     |
| 4   | Database connection (`app/database.py`) | `init_db()`: Motor async client → MongoDB Atlas, init Beanie với document models. `get_chroma_client()`: ChromaDB Cloud HttpClient                                                                                                                                        | ✅     |
| 5   | FastAPI app (`app/main.py`)             | App instance, CORS middleware (origins=[FRONTEND_URL]), lifespan (startup → init_db), health check endpoint GET `/health`                                                                                                                                                 | ✅     |
| 6   | Tạo `.env.example`                      | Template tất cả env vars cần thiết                                                                                                                                                                                                                                        | ✅     |
| 7   | Tạo `Dockerfile`                        | Python 3.11-slim, WORKDIR, copy requirements → pip install, copy app, EXPOSE 8000, CMD uvicorn                                                                                                                                                                            | ✅     |
| 8   | Tạo `.dockerignore` + `.gitignore`      | Exclude: .env, **pycache**, .git, venv, \*.pyc, .pytest_cache                                                                                                                                                                                                             | ✅     |

**✅ Checkpoint 1A:** `uvicorn app.main:app --reload` chạy được, GET `/health` trả `{"status": "ok"}`

---

## 1B. Frontend Skeleton

| #   | Task                      | Chi tiết                                                                                                                                                                       | Status |
| --- | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------ |
| 9   | Khởi tạo React + Vite     | `npm create vite@latest frontend -- --template react`                                                                                                                          | ✅     |
| 10  | Install core dependencies | react-router-dom, zustand, axios, framer-motion, lucide-react, clsx, tailwind-merge, react-hot-toast                                                                           | ✅     |
| 11  | Install UI dependencies   | react-dropzone, react-markdown, remark-math, rehype-katex, recharts, prismjs                                                                                                   | ✅     |
| 12  | Setup Tailwind CSS        | `tailwind.config.js` với custom colors (primary: #6C5CE7, secondary: #00B894, accent: #FDCB6E, danger: #E17055, background: #F8F9FE), extend fonts (Inter, JetBrains Mono)     | ✅     |
| 13  | Setup shadcn/ui           | `npx shadcn-ui@latest init` → cài components: Button, Input, Card, Dialog, DropdownMenu, Toast, Tabs, Badge, Progress, Skeleton, Sheet, Avatar, Separator, ScrollArea, Tooltip | ✅     |
| 14  | Tạo cấu trúc thư mục      | `src/`: api/, stores/, pages/, components/ui/, components/layout/, components/shared/, hooks/, lib/utils.js                                                                    | ✅     |
| 15  | Tạo `.env.example`        | `VITE_API_URL=http://localhost:8000/api`                                                                                                                                       | ✅     |

**✅ Checkpoint 1B:** `npm run dev` chạy được, Tailwind + shadcn/ui Button render đúng

---

## 1C. Layout, Routing & API Client

| #   | Task                             | Chi tiết                                                                                                                                                                                                    | Status |
| --- | -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| 16  | API client (`src/api/client.js`) | Axios instance: baseURL, interceptors request (attach Bearer token), response (401 → redirect /login)                                                                                                       | ✅     |
| 17  | React Router (`src/App.jsx`)     | Routes: public (/, /login, /register), protected (/dashboard, /documents, /chat, /solver, /flashcards, /quizzes, /exams, /learning-paths, /profile). React.lazy + Suspense                                  | ✅     |
| 18  | `ProtectedRoute.jsx`             | Check authStore.isAuthenticated → render children hoặc Navigate to /login                                                                                                                                   | ✅     |
| 19  | `AppLayout.jsx`                  | Sidebar (left, w-64) + Header (top, h-16) + main content. Mobile: sidebar hidden via Sheet                                                                                                                  | ✅     |
| 20  | `Sidebar.jsx`                    | Logo "LearnAI", nav items với Lucide icons (Dashboard, Tài liệu, Lộ trình, Flashcards, Đề ôn, Đề kiểm tra, Chat AI, Giải bài tập). Active highlight. Bottom: avatar + username + logout. Collapsible mobile | ✅     |
| 21  | `Header.jsx`                     | Dynamic page title, hamburger (mobile), breadcrumb                                                                                                                                                          | ✅     |

**✅ Checkpoint 1C:** Navigate giữa routes, sidebar active state, layout responsive

---

# ═══════════════════════════════════════════════════

# PHASE 2 — AUTHENTICATION

# ═══════════════════════════════════════════════════

> Mục tiêu: Register, login, JWT, protected routes hoạt động E2E.  
> Dependency: Phase 1

---

## 2A. Backend Auth

| #   | Task                                       | Chi tiết                                                                                                                          | Status |
| --- | ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------- | ------ |
| 22  | User model (`app/models/user.py`)          | Beanie Document: email (Indexed, unique), username, password_hash, avatar_url, stats (embedded UserStats), created_at, updated_at | ✅     |
| 23  | Auth schemas (`app/schemas/auth.py`)       | RegisterRequest, LoginRequest, TokenResponse, UserResponse, UpdateProfileRequest                                                  | ✅     |
| 24  | Security utils (`app/utils/security.py`)   | hash_password, verify_password, create_access_token, create_refresh_token, decode_token                                           | ✅     |
| 25  | Auth middleware (`app/middleware/auth.py`) | `get_current_user` Depends: extract Bearer, decode JWT, lookup User, return or 401                                                | ✅     |
| 26  | Auth router (`app/routers/auth.py`)        | POST /register, POST /login, POST /refresh, GET /me, PUT /me                                                                      | ✅     |

**✅ Checkpoint 2A:** curl: register → login → GET /me với token

---

## 2B. Frontend Auth

| #   | Task                                   | Chi tiết                                                                                        | Status |
| --- | -------------------------------------- | ----------------------------------------------------------------------------------------------- | ------ |
| 27  | Auth API (`src/api/auth.js`)           | register, login, refreshToken, getMe, updateProfile                                             | ✅     |
| 28  | Auth store (`src/stores/authStore.js`) | Zustand: user, token, isAuthenticated, login(), register(), logout(), loadUser()                | ✅     |
| 29  | Login page                             | Centered card, gradient bg, email + password form, validation, error toast, redirect /dashboard | ✅     |
| 30  | Register page                          | username + email + password + confirm, validation, link to login                                | ✅     |
| 31  | Landing page                           | Hero "Học thông minh hơn với AI", 6 feature cards, 2 CTA buttons, Framer Motion animations      | ✅     |
| 32  | App init auth check                    | On mount: if token → loadUser(), if 401 → logout()                                              | ✅     |

**✅ Checkpoint 2B:** Register → auto-login → Dashboard → Refresh vẫn logged in → Logout

---

# ═══════════════════════════════════════════════════

# PHASE 3 — DOCUMENT UPLOAD & PROCESSING

# ═══════════════════════════════════════════════════

> Mục tiêu: Upload PDF/DOCX → Extract → Chunk → Embed → ChromaDB.  
> Dependency: Phase 2

---

## 3A. File Processing Pipeline (Backend)

| #   | Task                                           | Chi tiết                                                                                                                                          | Status |
| --- | ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| 33  | Document model (`app/models/document.py`)      | user_id, title, file_name, file_type, file_size_bytes, raw_text, chunk_count, chroma_collection_id, status, error_message, created_at, updated_at | ✅     |
| 34  | File processor (`app/utils/file_processor.py`) | extract_text_pdf (PyMuPDF), extract_text_docx (python-docx), clean_text                                                                           | ✅     |
| 35  | Embedding service (`app/ai/embedding.py`)      | EmbeddingService (singleton): lazy load all-MiniLM-L6-v2, embed_text, embed_texts                                                                 | ✅     |
| 36  | RAG service (`app/ai/rag.py`)                  | RAGService: ChromaDB client, create_collection, add_chunks, query (top_k=5), delete_collection                                                    | ✅     |

**✅ Checkpoint 3A:** Unit test: extract PDF text, embed, store/query ChromaDB

---

## 3B. Document Service & API (Backend)

| #   | Task                                                  | Chi tiết                                                                                                                      | Status |
| --- | ----------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ------ |
| 37  | Document service (`app/services/document_service.py`) | upload_document (validate, save, BackgroundTask), process_document (extract → chunk → embed → ChromaDB), get/delete documents | ✅     |
| 38  | Document schemas                                      | DocumentResponse, DocumentListResponse, DocumentDetailResponse                                                                | ✅     |
| 39  | Document router                                       | POST /upload, GET /, GET /{id}, DELETE /{id}, GET /{id}/status                                                                | ✅     |

**✅ Checkpoint 3B:** Upload PDF via API → background process → poll status → ready

---

## 3C. Document Management UI (Frontend)

| #   | Task                                        | Chi tiết                                                                                                                  | Status |
| --- | ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | ------ |
| 40  | Document API (`src/api/documents.js`)       | uploadDocument, getDocuments, getDocument, deleteDocument, getDocumentStatus                                              | ✅     |
| 41  | `FileUpload.jsx`                            | react-dropzone, dashed border, accept PDF/DOCX, max 20MB, progress bar                                                    | ✅     |
| 42  | Document list page (`DocumentList.jsx`)     | Grid cards, file icon, type badge, status badge (processing pulse/ready/error), upload modal, empty state, delete confirm | ✅     |
| 43  | Document detail page (`DocumentDetail.jsx`) | Header info, 6 action buttons (Tóm tắt/Lộ trình/Flashcard/Đề ôn/Chat/Đề KT), text preview, related items tabs             | ✅     |
| 44  | Status polling hook                         | useDocumentStatus: poll /status mỗi 2s khi processing, auto-stop                                                          | ✅     |

**✅ Checkpoint 3C:** Upload → card processing → auto-refresh ready → detail → text preview

---

# ═══════════════════════════════════════════════════

# PHASE 4 — AI ENGINE & SUMMARY

# ═══════════════════════════════════════════════════

> Mục tiêu: LLM client (Groq), tóm tắt Human-in-the-Loop — feature AI đầu tiên.  
> Dependency: Phase 3

---

## 4A. AI Engine Core

| #   | Task                                | Chi tiết                                                                                                                                                                    | Status |
| --- | ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| 45  | LLM client (`app/ai/llm_client.py`) | LLMClient singleton: ChatGroq. MODEL_HEAVY=openai/gpt-oss-120b, MODEL_LIGHT=openai/gpt-oss-20b. generate(), generate_stream(), generate_json(). Multi-key rotation (3 keys) | ✅     |
| 46  | Prompt package (`app/ai/prompts/`)  | **init**.py, mỗi file = 1 feature                                                                                                                                           | ✅     |
| 47  | SSE helper (`app/utils/sse.py`)     | create_sse_response(generator) → StreamingResponse, format: `data: chunk\n\n`, end: `data: [DONE]\n\n`                                                                      | ✅     |

**✅ Checkpoint 4A:** LLM generate, stream, JSON mode hoạt động

---

## 4B. Summary Backend (Human-in-the-Loop)

| #   | Task                                          | Chi tiết                                                                                                        | Status |
| --- | --------------------------------------------- | --------------------------------------------------------------------------------------------------------------- | ------ |
| 48  | Summary model (`app/models/summary.py`)       | user_id, document_id, outline (sections + confirmed), content (markdown), created_at                            | ✅     |
| 49  | Summary prompts (`app/ai/prompts/summary.py`) | OUTLINE_SYSTEM + OUTLINE_USER → JSON outline. GENERATE_SYSTEM + GENERATE_USER → markdown                        | ✅     |
| 50  | Summary service                               | generate_outline (LLM JSON → save), update_outline (confirm), generate_summary (LLM stream → save), get_summary | ✅     |
| 51  | Summary schemas + router                      | POST /outline, PUT /{id}/outline, GET /{id}/generate (SSE), GET /document/{doc_id}                              | ✅     |

**✅ Checkpoint 4B:** POST outline → JSON → PUT confirm → GET generate → SSE markdown

---

## 4C. Summary Frontend UI

| #   | Task                                 | Chi tiết                                                                                                                                            | Status |
| --- | ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| 52  | Summary API (`src/api/summaries.js`) | generateOutline, updateOutline, generateSummary (SSE URL), getSummary                                                                               | ✅     |
| 53  | `useSSE.js` hook (reusable)          | useSSE(url, headers) → { data, isStreaming, error, start, stop }. fetch + ReadableStream for auth                                                   | ✅     |
| 54  | `StreamingText.jsx` (reusable)       | Props: text, isStreaming. react-markdown + KaTeX. Cursor blink. Auto-scroll. Skeleton initial                                                       | ✅     |
| 55  | `OutlineEditor.jsx` (reusable)       | Props: outline, onChange, onConfirm, readOnly. Editable sections (title + key_points list). Add/remove. "Xác nhận" button. Framer Motion animations | ✅     |
| 56  | Summary page (`SummaryPage.jsx`)     | States: Initial → Loading → Outline Review (OutlineEditor) → Generating (StreamingText) → Done (full markdown + "Tạo lại")                          | ✅     |

**✅ Checkpoint 4C:** Document → Tóm tắt → outline → chỉnh sửa → confirm → stream real-time

---

# ═══════════════════════════════════════════════════

# PHASE 5 — RAG CHAT & DASHBOARD

# ═══════════════════════════════════════════════════

> Mục tiêu: Chat hỏi đáp AI (RAG) + Dashboard tổng quan.  
> Dependency: Phase 4

---

## 5A. RAG Chat Backend

| #   | Task                                    | Chi tiết                                                                                                                                         | Status |
| --- | --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ------ |
| 57  | Conversation model                      | user_id, document_id, title, messages[{role, content, sources[{chunk_text, page}]}], created_at, updated_at                                      | ✅     |
| 58  | Chat prompts (`app/ai/prompts/chat.py`) | RAG_SYSTEM_PROMPT (answer from context only, cite sources, Vietnamese), RAG_USER_TEMPLATE ({context}, {chat_history}, {question})                | ✅     |
| 59  | Chat service                            | create_conversation, send_message (embed → query ChromaDB top-5 → build prompt → stream LLM → save messages + sources), get/delete conversations | ✅     |
| 60  | Chat router                             | POST /conversations, GET /conversations, GET /{id}, DELETE /{id}, POST /{id}/message (SSE)                                                       | ✅     |

**✅ Checkpoint 5A:** Tạo conversation → gửi câu hỏi → stream trả lời + sources

---

## 5B. RAG Chat Frontend

| #   | Task                              | Chi tiết                                                                                                                                              | Status |
| --- | --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| 61  | Chat API (`src/api/chat.js`)      | createConversation, getConversations, getConversation, sendMessage (SSE), deleteConversation                                                          | ✅     |
| 62  | `MarkdownRenderer.jsx` (reusable) | react-markdown + remark-gfm + remark-math + rehype-katex + code highlight. Tables, math, code copy button                                             | ✅     |
| 63  | Source citation component         | Collapsible "📚 Nguồn ({count})", quoted text + page badge, Framer Motion                                                                             | ✅     |
| 64  | Chat page (`ChatPage.jsx`)        | Left panel: conversation list + "Hội thoại mới". Right: messages (user right/AI left + sources), input bar (textarea + send), auto-scroll, Enter=send | ✅     |
| 65  | Chat from document                | DocumentDetail → "Chat AI" → auto create conversation → navigate /chat/:id                                                                            | ✅     |

**✅ Checkpoint 5B:** Document → Chat AI → gửi hỏi → stream trả lời + sources

---

## 5C. Dashboard

| #   | Task                                 | Chi tiết                                                                                                     | Status |
| --- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------ | ------ |
| 66  | Dashboard service + router (backend) | GET /stats (counts, streak), GET /activity (last 10 items)                                                   | ✅     |
| 67  | Dashboard API + page (frontend)      | Welcome, 4 stat cards (Tài liệu/Flashcards/Đề/Streak), quick actions, recent activity, Framer Motion stagger | ✅     |

**✅ Checkpoint 5C:** Dashboard stats đúng, activity updates

---

# ═══════════════════════════════════════════════════

# PHASE 6 — FLASHCARD SYSTEM

# ═══════════════════════════════════════════════════

> Mục tiêu: Sinh flashcard (Human-in-the-Loop) + Card flip study mode.  
> Dependency: Phase 4 (OutlineEditor, AI engine)

---

## 6A. Flashcard Backend

| #   | Task              | Chi tiết                                                                                                                                    | Status |
| --- | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| 68  | Flashcard model   | FlashcardSet: user_id, document_id, title, cards[{question, answer, topic, difficulty, bloom_level, review_count, confidence}], total_cards | ✅     |
| 69  | Flashcard prompts | OUTLINE: text → JSON topics + counts. GENERATE: outline + text → JSON cards[]                                                               | ✅     |
| 70  | Flashcard service | generate_outline (MODEL_LIGHT), confirm_and_generate (MODEL_HEAVY), get_sets, update_card_review                                            | ✅     |
| 71  | Flashcard router  | POST /outline, POST /{id}/generate, GET /, GET /{id}, PUT /{id}/cards/{card_id}/review                                                      | ✅     |

**✅ Checkpoint 6A:** Outline → generate → flashcards JSON → review update

---

## 6B. Flashcard Frontend

| #   | Task                    | Chi tiết                                                                                                                                                                            | Status |
| --- | ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| 72  | Flashcard API           | Tất cả functions                                                                                                                                                                    | ✅     |
| 73  | Flashcard list page     | Cards grid: title, "{n} thẻ", progress ring, date. "Tạo mới" button                                                                                                                 | ✅     |
| 74  | Flashcard creation flow | Select doc → outline → OutlineEditor → confirm → generate → redirect study                                                                                                          | ✅     |
| 75  | Flashcard study mode    | Card flip (Framer Motion rotateY). Front=question, Back=answer. Space flip, arrows nav. Confidence 3 buttons (Chưa nhớ/Mang máng/Nhớ rõ). Progress bar. Shuffle. Completion summary | ✅     |

**✅ Checkpoint 6B:** Document → Flashcard → outline → study → flip → rate confidence

---

# ═══════════════════════════════════════════════════

# PHASE 7 — QUIZ & SOLVER

# ═══════════════════════════════════════════════════

> Mục tiêu: Đề ôn tập + Giải bài tập.  
> Dependency: Phase 4

---

## 7A. Quiz Backend

| #   | Task                      | Chi tiết                                                                                                        | Status |
| --- | ------------------------- | --------------------------------------------------------------------------------------------------------------- | ------ |
| 76  | Quiz + QuizAttempt models | Quiz: questions[{type, text, options, correct, explanation, difficulty, points}]. QuizAttempt: answers, scores  | ✅     |
| 77  | Quiz prompts              | OUTLINE, GENERATE, GRADE_ESSAY                                                                                  | ✅     |
| 78  | Quiz service              | generate_outline, confirm_and_generate, submit_quiz (auto-grade MC + AI-grade essay), get_quizzes, get_attempts | ✅     |
| 79  | Quiz router               | POST /outline, POST /{id}/generate, GET /, GET /{id}, POST /{id}/submit, GET /{id}/attempts                     | ✅     |

**✅ Checkpoint 7A:** Outline → generate → submit → score + feedback

---

## 7B. Quiz Frontend

| #   | Task                                | Chi tiết                                                                                                             | Status |
| --- | ----------------------------------- | -------------------------------------------------------------------------------------------------------------------- | ------ |
| 80  | Quiz API                            | Tất cả functions                                                                                                     | ✅     |
| 81  | Quiz list + creation flow           | List cards (title, count, best score). Create: doc → outline → OutlineEditor → generate                              | ✅     |
| 82  | Quiz taking page (`QuizTake.jsx`)   | Timer, question navigator sidebar (color-coded), MC (radio), short (textarea), essay (textarea), flag, submit dialog | ✅     |
| 83  | Quiz result page (`QuizResult.jsx`) | Score ProgressRing, per-question review (✅/❌, explanation, AI feedback), retry button                              | ✅     |

**✅ Checkpoint 7B:** Full quiz: create → take → submit → review

---

## 7C. Solver Backend

| #   | Task           | Chi tiết                                                                        | Status |
| --- | -------------- | ------------------------------------------------------------------------------- | ------ |
| 84  | Solution model | user_id, problem_text, problem_type, solution_content (markdown), created_at    | ✅     |
| 85  | Solver prompts | CLASSIFY, SOLVE_MATH (CoT+KaTeX), SOLVE_CODE (PAL), SOLVE_LOGIC, SOLVE_GENERAL  | ✅     |
| 86  | Solver service | solve (classify → select prompt → stream LLM → save), get_history, get_solution | ✅     |
| 87  | Solver router  | POST /solve (SSE), GET /history, GET /{id}                                      | ✅     |

**✅ Checkpoint 7C:** Gửi bài toán → stream lời giải step-by-step

---

## 7D. Solver Frontend

| #   | Task        | Chi tiết                                                                                                                   | Status |
| --- | ----------- | -------------------------------------------------------------------------------------------------------------------------- | ------ |
| 88  | Solver API  | solve (SSE), getHistory, getSolution                                                                                       | ✅     |
| 89  | Solver page | 2 cột: Left (textarea, "Giải bài" button), Right (StreamingText + MarkdownRenderer). History panel. KaTeX + code highlight | ✅     |

**✅ Checkpoint 7D:** Input bài tập → stream lời giải → KaTeX + code

---

# ═══════════════════════════════════════════════════

# PHASE 8 — LEARNING PATH & STUDY MODE

# ═══════════════════════════════════════════════════

> Mục tiêu: Lộ trình học + Study mode (theo flowchart).  
> Dependency: Phase 4 (AI), Phase 7 (quiz components)

---

## 8A. Learning Path Backend

| #   | Task                  | Chi tiết                                                                                                                                                                                | Status |
| --- | --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| 90  | LearningPath model    | phases[{lessons[{type: theory/exercise, content, bloom_level, estimated_minutes}]}], progress{completed_lessons, overall_percent, total_study_time, last_studied_at}, outline_confirmed | ✅     |
| 91  | Learning path prompts | OUTLINE (phases + lessons), GENERATE_LESSON (theory markdown / exercise questions), GRADE_EXERCISE                                                                                      | ✅     |
| 92  | Learning path service | generate_outline, confirm_and_generate (per lesson), complete_lesson (theory=mark done, exercise=grade), end_session (stats), get_paths                                                 | ✅     |
| 93  | Learning path router  | POST /outline, POST /{id}/generate, GET /, GET /{id}, POST /{id}/lessons/{lesson_id}/complete, POST /{id}/end-session                                                                   | ✅     |

**✅ Checkpoint 8A:** Outline → generate → complete lesson → progress updates

---

## 8B. Learning Path List & Dashboard UI

| #   | Task                             | Chi tiết                                                                                                       | Status |
| --- | -------------------------------- | -------------------------------------------------------------------------------------------------------------- | ------ |
| 94  | Learning Path API                | Tất cả functions                                                                                               | ✅     |
| 95  | List page                        | Cards: title, phases/lessons count, ProgressRing, last studied, status badge                                   | ✅     |
| 96  | Creation flow                    | Select doc → outline → OutlineEditor (phases + lessons editable) → confirm → generate (progress bar)           | ✅     |
| 97  | LP Dashboard (`LPDashboard.jsx`) | ProgressRing (large), stats row, phase timeline (vertical), lessons checklist (🔒/⬜/🔄/✅), "Bắt đầu học" CTA | ✅     |

**✅ Checkpoint 8B:** Create path → Dashboard → phases/lessons → progress ring

---

## 8C. Study Mode (theo flowchart)

| #   | Task                                | Chi tiết                                                                                            | Status |
| --- | ----------------------------------- | --------------------------------------------------------------------------------------------------- | ------ |
| 98  | Study mode layout (`StudyMode.jsx`) | Top: lesson title, type badge, timer. Left sidebar: lesson navigator, mini progress. Main: content  | ✅     |
| 99  | Theory lesson view                  | MarkdownRenderer, scroll progress, "✅ Đã đọc xong" button → complete API → animation → next        | ✅     |
| 100 | Exercise lesson view                | Reuse quiz question components, submit → grade → feedback → "Tiếp tục"                              | ✅     |
| 101 | `ProgressRing.jsx` (reusable)       | SVG circle, animated, center text percentage, customizable size/color                               | ✅     |
| 102 | Progress animations                 | ProgressRing animate old%→new%, confetti at milestones (25/50/75/100%), toast "🎉 Hoàn thành!"      | ✅     |
| 103 | Session end flow                    | "Kết thúc" → confirm → end_session API → Summary modal (lessons done, time, progress delta, streak) | ✅     |
| 104 | `AchievementToast.jsx` (reusable)   | Slide-in toast: icon + title + description. Auto-dismiss 5s. Stacking                               | ✅     |

**✅ Checkpoint 8C:** Dashboard → study theory → done → exercise → grade → end session → tổng kết

---

# ═══════════════════════════════════════════════════

# PHASE 9 — EXAM MATRIX & ACHIEVEMENTS

# ═══════════════════════════════════════════════════

> Mục tiêu: Đề kiểm tra theo ma trận đề + Hệ thống thành tích.  
> Dependency: Phase 7 (quiz components), Phase 8 (progress)

---

## 9A. Exam Matrix Backend

| #   | Task                                         | Chi tiết                                                                                                         | Status |
| --- | -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ------ |
| 105 | ExamBlueprint + Exam models                  | Blueprint: matrix[{topic, levels{remember, understand, apply, analyze}}]. Exam: questions (topic + bloom tagged) | ✅     |
| 106 | Exam prompts                                 | MATRIX_GENERATE: per cell (topic × level × count) → questions JSON                                               | ✅     |
| 107 | Exam service                                 | create_blueprint, generate_exam (iterate cells → LLM → assemble), get_blueprints/exams, submit_exam              | ✅     |
| 108 | PDF generator (`app/utils/pdf_generator.py`) | reportlab: title, questions, MC options, answer key. Page breaks                                                 | ✅     |
| 109 | Exam router                                  | POST /blueprints, GET /blueprints, POST /generate, GET /, GET /{id}, GET /{id}/pdf, POST /{id}/submit            | ✅     |

**✅ Checkpoint 9A:** Create blueprint → generate (from doc + description) → PDF download

---

## 9B. Exam Matrix Frontend

| #   | Task                              | Chi tiết                                                                                                                                          | Status |
| --- | --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| 110 | Exam API                          | Tất cả functions                                                                                                                                  | ✅     |
| 111 | Matrix builder (`ExamCreate.jsx`) | Step 1: source tabs (📄 Tài liệu / ✏️ Mô tả). Step 2: dynamic table (topics rows × 4 bloom columns, number inputs, auto-totals). Step 3: generate | ✅     |
| 112 | Exam list page                    | Cards: title, source badge, "{n} câu", "📥 PDF" button, "✍️ Làm bài"                                                                              | ✅     |
| 113 | Exam take/view                    | Reuse QuizTake + QuizResult. Additional: PDF download button                                                                                      | ✅     |

**✅ Checkpoint 9B:** Build matrix → generate → xem đề → làm bài → tải PDF

---

## 9C. Achievement System

| #   | Task                              | Chi tiết                                                                                                                                                      | Status |
| --- | --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| 114 | Achievement definitions (backend) | List: Bước đầu tiên (1 doc), Học giả (10 docs), Trí nhớ siêu phàm (100 flashcards), Kiên trì (7-day streak), Hoàn hảo (100% quiz), Chinh phục (complete path) | ✅     |
| 115 | Achievement check logic           | check_achievements(user_id) → new unlocked. Store in User.achievements. Call after actions                                                                    | ✅     |
| 116 | Streak calculation                | calculate_streak: query activity dates → consecutive days → update stats                                                                                      | ✅     |
| 117 | Dashboard enhancement             | Achievement showcase (earned badges + locked grayed). Enhanced stats charts. Activity heatmap (optional)                                                      | ✅     |

**✅ Checkpoint 9C:** Unlock achievement → toast → Dashboard shows badges

---

# ═══════════════════════════════════════════════════

# PHASE 10 — POLISH, SECURITY & DEPLOYMENT

# ═══════════════════════════════════════════════════

> Mục tiêu: UX hoàn thiện, security, performance, deploy production.  
> Dependency: Phase 1-9

---

## 10A. UX Polish

| #   | Task           | Chi tiết                                                                                   | Status |
| --- | -------------- | ------------------------------------------------------------------------------------------ | ------ |
| 118 | Loading states | Skeleton cho tất cả pages, shimmer cards, button spinner                                   | ✅     |
| 119 | Empty states   | illustration + message + CTA per page                                                      | ✅     |
| 120 | Error handling | Global error boundary, toast notifications, retry buttons, 404 page                        | ✅     |
| 121 | Animations     | Page transitions (AnimatePresence), card hover, button press, progress animations, stagger | ✅     |
| 122 | Responsive     | Mobile sidebar → Sheet, single column cards, chat full screen, quiz nav → bottom sheet     | ✅     |

---

## 10B. Dark Mode & a11y

| #   | Task          | Chi tiết                                                             | Status |
| --- | ------------- | -------------------------------------------------------------------- | ------ |
| 123 | Dark mode     | CSS variables, Tailwind dark:, toggle Sun/Moon, persist localStorage | ✅     |
| 124 | Accessibility | Keyboard nav, ARIA labels, focus ring, color contrast WCAG AA        | ✅     |

---

## 10C. Performance

| #   | Task                 | Chi tiết                                                    | Status |
| --- | -------------------- | ----------------------------------------------------------- | ------ |
| 125 | Code splitting       | React.lazy per route, Suspense, vite-plugin-visualizer      | ✅     |
| 126 | Caching              | Zustand persist, browser cache, avoid raw_text in list APIs | ✅     |
| 127 | Backend optimization | MongoDB indexes, connection pooling, gzip middleware        | ✅     |
| 128 | Rate limiting        | slowapi: 100 req/min general, 20 req/min AI endpoints       | ✅     |

---

## 10D. Security

| #   | Task             | Chi tiết                                                           | Status |
| --- | ---------------- | ------------------------------------------------------------------ | ------ |
| 129 | Input validation | Pydantic validators, MIME type check, max file size                | ✅     |
| 130 | Auth security    | Token expiry (60min/7d), password strength, strong JWT secret      | ✅     |
| 131 | CORS & headers   | Production: only FRONTEND_URL. Security headers middleware         | ✅     |
| 132 | IDOR prevention  | resource.user_id == current_user.id everywhere, return 404 not 403 | ✅     |
| 133 | Environment      | .gitignore .env, Render/Vercel env vars, .env.example clean        | ✅     |

---

## 10E. Deployment

| #   | Task                  | Chi tiết                                                             | Status |
| --- | --------------------- | -------------------------------------------------------------------- | ------ |
| 134 | MongoDB Atlas         | Free M0, DB user, network whitelist, connection string               | ⬜     |
| 135 | ChromaDB Cloud        | Account, collection space, API key                                   | ⬜     |
| 136 | Backend → Render      | Docker Web Service, env vars, health check /health, auto-deploy main | ⬜     |
| 137 | Dockerfile production | Multi-stage, non-root, HEALTHCHECK                                   | ✅     |
| 138 | Frontend → Vercel     | GitHub connect, VITE_API_URL, build: npm run build, output: dist     | ⬜     |
| 139 | Vercel SPA config     | vercel.json rewrites /(.\*) → /index.html                            | ✅     |
| 140 | Logging               | Python logging JSON format, API requests, AI latency, errors         | ✅     |

---

## 10F. Final Testing & Launch

| #   | Task                | Chi tiết                                                   | Status |
| --- | ------------------- | ---------------------------------------------------------- | ------ |
| 141 | Full E2E smoke test | All 9 features on production                               | ⬜     |
| 142 | Cross-browser       | Chrome, Firefox, Safari, Edge                              | ⬜     |
| 143 | Mobile test         | 375px, 390px, 768px, 1024px                                | ⬜     |
| 144 | Lighthouse audit    | ≥80 Performance, ≥90 Accessibility, ≥90 Best Practices     | ⬜     |
| 145 | README.md           | Overview, screenshots, setup guide, env vars, deploy guide | ✅     |

**✅ Checkpoint 10F:** Production app fully working 🚀

---

# Dependency Graph (10 Phases)

```
Phase 1  (Setup BE + FE + Layout)
  │
  ▼
Phase 2  (Authentication)
  │
  ▼
Phase 3  (Document Upload & Processing)
  │
  ▼
Phase 4  (AI Engine + Summary)
  │
  ├──────────────┬──────────────┐
  ▼              ▼              ▼
Phase 5       Phase 6       Phase 7
(Chat+Dash)  (Flashcards)  (Quiz+Solver)
  │              │              │
  └──────────────┴──────┬───────┘
                        ▼
                   Phase 8
                (Learning Path +
                  Study Mode)
                        │
                        ▼
                   Phase 9
              (Exam Matrix +
               Achievements)
                        │
                        ▼
                   Phase 10
              (Polish + Deploy)
```

### ⚡ Parallel Opportunities

- **Phase 5, 6, 7** có thể làm **song song** (chỉ depend Phase 4)
- **Phase 10A → 10D** có thể làm song song

---

# Reusable Components (tạo 1 lần, dùng lại)

| Component                | Tạo ở    | Dùng lại ở                                    |
| ------------------------ | -------- | --------------------------------------------- |
| `OutlineEditor.jsx`      | Phase 4C | P6 (Flashcard), P7 (Quiz), P8 (LP), P9 (Exam) |
| `StreamingText.jsx`      | Phase 4C | P5 (Chat), P7 (Solver)                        |
| `useSSE.js`              | Phase 4C | P5, P7                                        |
| `MarkdownRenderer.jsx`   | Phase 5B | P4 (Summary), P7 (Solver), P8 (Theory)        |
| `ProgressRing.jsx`       | Phase 8C | P6, P7 (results), P8, P9, Dashboard           |
| `AchievementToast.jsx`   | Phase 8C | Everywhere                                    |
| Quiz question components | Phase 7B | P8 (exercises), P9 (exam)                     |

---

# Groq Model Strategy

| Model             | Dùng cho                                              | Lý do                  |
| ----------------- | ----------------------------------------------------- | ---------------------- |
| **Llama 3.3 70B** | Summary, Chat, Solver, Quiz gen, Exam gen, LP content | Chất lượng cao         |
| **Gemma 2 9B**    | Outline gen, Classification, Grading                  | Nhanh, tiết kiệm quota |

---

_Bắt đầu Phase 1A khi sẵn sàng. Mỗi sub-phase có checkpoint rõ ràng._
