# LearnAI — AI Learning Platform

Nền tảng học tập thông minh sử dụng AI, hỗ trợ tải tài liệu, tóm tắt, flashcard, đề ôn tập, đề kiểm tra, chat RAG, giải bài tập, lộ trình học tập và hệ thống thành tựu.

## Tech Stack

| Layer | Tech |
|-------|------|
| **Frontend** | React 19, Vite, Tailwind CSS v4, shadcn/ui, Zustand, Framer Motion |
| **Backend** | Python FastAPI, Beanie (MongoDB ODM), Motor |
| **AI** | LangChain + Google Gemini API |
| **Vector DB** | ChromaDB + sentence-transformers (all-MiniLM-L6-v2) |
| **Database** | MongoDB |

## Features

1. **Document Management** — Upload PDF/DOCX, auto-extract & embed
2. **AI Summary** — Human-in-the-loop outline editing → stream markdown
3. **RAG Chat** — Hỏi đáp tài liệu với nguồn trích dẫn
4. **Flashcards** — AI-generated, flip study mode, confidence rating
5. **Quiz** — Multiple choice / short / essay, auto-grade + AI-grade
6. **Solver** — Giải bài tập (Math CoT + KaTeX, Code PAL, Logic)
7. **Learning Path** — Lộ trình học theo Bloom's Taxonomy, theory + exercises
8. **Exam Matrix** — Ma trận đề (topic × bloom level), PDF export
9. **Achievements** — 6 badges, streak tracking, dashboard showcase
10. **Dark Mode** — Toggle sáng/tối, persist localStorage

---

## 🚀 Chạy bằng Docker (Khuyến nghị)

### Yêu cầu
- [Docker Desktop](https://docs.docker.com/get-docker/) đang chạy

### 1. Cấu hình biến môi trường

```bash
cp backend/.env.example backend/.env
# Mở backend/.env và điền vào:
#   GEMINI_API_KEY=<your-key>
#   JWT_SECRET=<ít nhất 32 ký tự ngẫu nhiên>
```

### 2. Khởi động

**Windows:**
```bat
start.bat
```

**Linux / macOS / WSL:**
```bash
bash start.sh
```

**Hoặc trực tiếp:**
```bash
docker compose up --build -d
```

### 3. Truy cập ứng dụng

| Dịch vụ | URL |
|---------|-----|
| 🌐 Frontend | http://localhost |
| 🔌 API Docs | http://localhost:8000/docs |
| 🗄️ MongoDB | mongodb://localhost:27017 |

### Các lệnh hữu ích

```bash
# Dừng toàn bộ
docker compose down

# Xem logs realtime
docker compose logs -f

# Restart một service
docker compose restart backend

# Xóa toàn bộ data (cẩn thận!)
docker compose down -v
```

---

## 🛠️ Chạy thủ công (Development)

### Yêu cầu

- **Node.js** ≥ 18
- **Python** ≥ 3.11
- **MongoDB** running on `localhost:27017`
- **Gemini API Key** → https://aistudio.google.com/app/apikey

### Backend

```bash
cd backend
python -m venv venv

# Windows
.\venv\Scripts\activate
# Linux/Mac
source venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
# Edit .env: add GEMINI_API_KEY, JWT_SECRET, etc.

uvicorn app.main:app --reload --port 8000
```

### Frontend

```bash
cd frontend
npm install
# VITE_API_URL=http://localhost:8000 (mặc định)

npm run dev
```

Truy cập: http://localhost:5173

---

## Environment Variables

### Backend (`backend/.env`)

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `MONGODB_URI` | ✅ | `mongodb://localhost:27017` | MongoDB connection string |
| `MONGODB_DB_NAME` | | `learnai` | Database name |
| `JWT_SECRET` | ✅ | — | JWT signing secret (≥32 chars) |
| `GEMINI_API_KEY` | ✅ | — | Google Gemini API key |
| `FRONTEND_URL` | | `http://localhost:5173` | CORS allowed origin |
| `UPLOAD_DIR` | | `uploads` | File upload directory |
| `MAX_DOCUMENTS_PER_USER` | | `50` | Upload quota per user |
| `RESEND_API_KEY` | | — | Email service (optional) |

### Frontend (`frontend/.env`)

| Variable | Default | Description |
|----------|---------|-------------|
| `VITE_API_URL` | `http://localhost:8000` | Backend API URL |

---

## Project Structure

```
hoctap-ai-main/
├── docker-compose.yml      # Full stack orchestration
├── start.bat               # Windows quick-start
├── start.sh                # Linux/Mac quick-start
├── backend/
│   ├── app/
│   │   ├── ai/             # LLM client, RAG, embeddings, prompts
│   │   ├── middleware/     # JWT auth
│   │   ├── models/         # Beanie document models
│   │   ├── routers/        # API endpoints
│   │   ├── schemas/        # Pydantic request/response
│   │   ├── services/       # Business logic
│   │   └── utils/          # Security, file processing, SSE, PDF, logging
│   ├── Dockerfile
│   ├── .env.example
│   └── requirements.txt
└── frontend/
    ├── src/
    │   ├── api/            # Axios API clients
    │   ├── components/     # Layout, shared, shadcn/ui
    │   ├── hooks/          # Custom hooks
    │   ├── pages/          # All page components
    │   ├── stores/         # Zustand state
    │   └── lib/          # Utilities
    ├── Dockerfile
    ├── nginx.conf
    └── vite.config.js
```

## License

Private project — All rights reserved.
