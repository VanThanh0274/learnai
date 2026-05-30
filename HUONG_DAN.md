# 📚 Hướng Dẫn Chạy Dự Án LearnAI

> Hướng dẫn chi tiết từng bước để cài đặt và chạy nền tảng học tập AI **LearnAI** trên máy tính của bạn.

---

## 📋 Mục Lục

1. [Tổng quan hệ thống](#1-tổng-quan-hệ-thống)
2. [Yêu cầu cài đặt](#2-yêu-cầu-cài-đặt)
3. [Cách 1 — Chạy bằng Docker (Khuyến nghị)](#3-cách-1--chạy-bằng-docker-khuyến-nghị)
4. [Cách 2 — Chạy thủ công từng dịch vụ](#4-cách-2--chạy-thủ-công-từng-dịch-vụ)
5. [Cấu hình biến môi trường chi tiết](#5-cấu-hình-biến-môi-trường-chi-tiết)
6. [Các trang và tính năng](#6-các-trang-và-tính-năng)
7. [API Backend](#7-api-backend)
8. [Xử lý lỗi thường gặp](#8-xử-lý-lỗi-thường-gặp)
9. [Lệnh Git thường dùng](#9-lệnh-git-thường-dùng)

---

## 1. Tổng Quan Hệ Thống

```
┌─────────────────────────────────────────────────┐
│                   LEARNAI STACK                  │
├──────────────┬──────────────┬────────────────────┤
│  Frontend    │   Backend    │    Databases        │
│  React 19    │  FastAPI     │  MongoDB :27017     │
│  Vite        │  Python 3.11 │  ChromaDB (local)   │
│  TailwindCSS │  Port: 8000  │                     │
│  Port: 5173  │              │                     │
│  (dev)       │              │                     │
│  Port: 80    │              │                     │
│  (docker)    │              │                     │
└──────────────┴──────────────┴────────────────────┘
                       │
              Google Gemini API
              (AI / LLM Engine)
```

---

## 2. Yêu Cầu Cài Đặt

### Cách 1 — Docker (chỉ cần cài 1 thứ)

| Phần mềm | Phiên bản | Link tải |
|----------|-----------|----------|
| Docker Desktop | ≥ 4.x | https://www.docker.com/products/docker-desktop |

### Cách 2 — Thủ công (cần cài đủ)

| Phần mềm | Phiên bản tối thiểu | Link tải |
|----------|---------------------|----------|
| Python | ≥ 3.11 | https://www.python.org/downloads |
| Node.js | ≥ 18 | https://nodejs.org |
| MongoDB | ≥ 7.0 | https://www.mongodb.com/try/download/community |
| Git | bất kỳ | https://git-scm.com |

> **Lấy Gemini API Key miễn phí tại:** https://aistudio.google.com/app/apikey

---

## 3. Cách 1 — Chạy Bằng Docker (Khuyến Nghị)

> Chỉ cần **3 bước**, không cần cài Python hay Node.js.

### Bước 1: Tải source code

```bash
git clone https://github.com/VanThanh0274/learnai.git
cd learnai
```

### Bước 2: Cấu hình file `.env`

```bash
# Sao chép file mẫu
copy backend\.env.example backend\.env      # Windows
# hoặc
cp backend/.env.example backend/.env        # Linux/Mac
```

Mở file `backend/.env` và điền vào các giá trị **bắt buộc**:

```env
# ✅ BẮT BUỘC — Lấy tại https://aistudio.google.com/app/apikey
GEMINI_API_KEY=AIzaSy...

# ✅ BẮT BUỘC — Tạo chuỗi ngẫu nhiên ít nhất 32 ký tự
JWT_SECRET=learnai_super_secret_key_2024_xyz_abc_123!

# ✅ Để nguyên — Docker tự kết nối MongoDB nội bộ
MONGODB_URI=mongodb://mongodb:27017
MONGODB_DB_NAME=learnai

# Tuỳ chọn
FRONTEND_URL=http://localhost
```

> 💡 **Tạo JWT_SECRET ngẫu nhiên:** Có thể dùng https://generate-secret.vercel.app/32

### Bước 3: Khởi động

**Windows** — Click đúp vào file hoặc chạy:
```bat
start.bat
```

**Linux / macOS / WSL:**
```bash
bash start.sh
```

**Hoặc chạy trực tiếp:**
```bash
docker compose up --build -d
```

### ✅ Truy cập ứng dụng

| Dịch vụ | Địa chỉ |
|---------|---------|
| 🌐 Ứng dụng web | http://localhost |
| 🔌 API Swagger | http://localhost:8000/docs |
| 🔌 API ReDoc | http://localhost:8000/redoc |
| 🗄️ MongoDB | mongodb://localhost:27017 |

### Quản lý Docker

```bash
# Xem trạng thái các container
docker compose ps

# Xem log realtime
docker compose logs -f

# Xem log từng dịch vụ
docker compose logs -f backend
docker compose logs -f frontend
docker compose logs -f mongodb

# Dừng ứng dụng
docker compose down

# Dừng và xóa toàn bộ dữ liệu (cẩn thận!)
docker compose down -v

# Restart một dịch vụ
docker compose restart backend

# Build lại sau khi thay đổi code
docker compose up --build -d
```

---

## 4. Cách 2 — Chạy Thủ Công Từng Dịch Vụ

> Dùng khi muốn **phát triển** và hot-reload code.

### Bước 1: Clone và chuẩn bị

```bash
git clone https://github.com/VanThanh0274/learnai.git
cd learnai
```

### Bước 2: Cài đặt và chạy MongoDB

Tải MongoDB Community tại: https://www.mongodb.com/try/download/community

Sau khi cài, MongoDB tự chạy ở cổng `27017`. Kiểm tra bằng lệnh:

```bash
# Windows (PowerShell)
Get-Service -Name "MongoDB"

# Linux/Mac
sudo systemctl status mongod
```

### Bước 3: Cài đặt Backend

```bash
cd backend

# Tạo môi trường ảo Python
python -m venv venv

# Kích hoạt môi trường ảo
.\venv\Scripts\activate          # Windows PowerShell
# hoặc
source venv/bin/activate         # Linux/Mac

# Cài đặt thư viện
pip install -r requirements.txt
```

> ⏳ Bước này mất 3–10 phút do cần tải `sentence-transformers` và `chromadb`.

**Cấu hình biến môi trường:**

```bash
copy .env.example .env           # Windows
cp .env.example .env             # Linux/Mac
```

Mở `backend/.env` và điền:

```env
MONGODB_URI=mongodb://localhost:27017
MONGODB_DB_NAME=learnai
JWT_SECRET=learnai_super_secret_key_thay_bang_chuoi_ngau_nhien_32ky!
GEMINI_API_KEY=AIzaSy...
FRONTEND_URL=http://localhost:5173
DEBUG=true
```

**Khởi động Backend:**

```bash
# Đảm bảo đang ở thư mục backend/ và venv đã được kích hoạt
uvicorn app.main:app --reload --port 8000
```

Bạn sẽ thấy output:
```
INFO:     Started server process
INFO:     Waiting for application startup.
INFO:     Application startup complete.
INFO:     Uvicorn running on http://0.0.0.0:8000
```

✅ Backend đang chạy tại: http://localhost:8000

### Bước 4: Cài đặt Frontend

Mở terminal **mới** (giữ nguyên terminal backend):

```bash
cd frontend

# Cài đặt thư viện Node.js
npm install
```

> ⏳ Bước này mất 1–3 phút.

**Cấu hình biến môi trường (tùy chọn):**

```bash
copy .env.example .env           # Windows
cp .env.example .env             # Linux/Mac
```

Nội dung file `frontend/.env`:

```env
VITE_API_URL=http://localhost:8000
```

**Khởi động Frontend:**

```bash
npm run dev
```

Bạn sẽ thấy:
```
  VITE v7.x.x  ready in xxx ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: http://192.168.x.x:5173/
```

✅ Frontend đang chạy tại: http://localhost:5173

### Tóm tắt cổng chạy thủ công

| Dịch vụ | Địa chỉ |
|---------|---------|
| 🌐 Frontend (dev) | http://localhost:5173 |
| 🔌 Backend API | http://localhost:8000 |
| 📖 Swagger UI | http://localhost:8000/docs |
| 🗄️ MongoDB | mongodb://localhost:27017 |

---

## 5. Cấu Hình Biến Môi Trường Chi Tiết

### File `backend/.env`

| Biến | Bắt buộc | Mô tả | Ví dụ |
|------|----------|-------|-------|
| `GEMINI_API_KEY` | ✅ | Khóa API Google Gemini | `AIzaSy...` |
| `JWT_SECRET` | ✅ | Khóa bí mật JWT (≥32 ký tự) | `abc123xyz...` |
| `MONGODB_URI` | ✅ | Địa chỉ MongoDB | `mongodb://localhost:27017` |
| `MONGODB_DB_NAME` | | Tên database | `learnai` |
| `JWT_ACCESS_EXPIRY_MINUTES` | | Thời gian hết hạn access token | `60` |
| `JWT_REFRESH_EXPIRY_DAYS` | | Thời gian hết hạn refresh token | `7` |
| `FRONTEND_URL` | | URL frontend (dùng cho CORS) | `http://localhost:5173` |
| `DEBUG` | | Bật chế độ debug | `true` |
| `UPLOAD_DIR` | | Thư mục lưu file upload | `uploads` |
| `MAX_DOCUMENTS_PER_USER` | | Số tài liệu tối đa mỗi user | `50` |
| `RESEND_API_KEY` | | API key gửi email (tùy chọn) | `re_xxx...` |
| `RESEND_FROM_EMAIL` | | Email gửi đi | `noreply@domain.com` |
| `CHROMA_TENANT` | | Chroma Cloud tenant (bỏ trống = local) | |
| `CHROMA_API_KEY` | | Chroma Cloud API key | |
| `EMBEDDING_MODEL` | | Model tạo vector embedding | `sentence-transformers/all-MiniLM-L6-v2` |

### File `frontend/.env`

| Biến | Mô tả | Mặc định |
|------|-------|----------|
| `VITE_API_URL` | URL backend API | `http://localhost:8000` |

---

## 6. Các Trang và Tính Năng

### Trang công khai (không cần đăng nhập)

| URL | Trang |
|-----|-------|
| `/` | Landing page |
| `/login` | Đăng nhập |
| `/register` | Đăng ký tài khoản |

### Trang ứng dụng (cần đăng nhập)

| URL | Tính năng |
|-----|-----------|
| `/dashboard` | 📊 Tổng quan: thống kê, thành tựu, hoạt động gần đây |
| `/documents` | 📂 Quản lý tài liệu (PDF, DOCX) |
| `/documents/:id` | 📄 Chi tiết tài liệu |
| `/documents/:id/summary` | ✍️ Tóm tắt AI với outline chỉnh sửa |
| `/chat` | 💬 Chat RAG — hỏi đáp tài liệu |
| `/flashcards` | 🃏 Danh sách bộ flashcard |
| `/flashcards/create/:docId` | ➕ Tạo flashcard từ tài liệu |
| `/flashcards/:setId/study` | 🎴 Học flashcard (lật thẻ, đánh giá độ nhớ) |
| `/quizzes` | 📝 Danh sách bài kiểm tra nhanh |
| `/quizzes/create/:docId` | ➕ Tạo quiz từ tài liệu |
| `/quizzes/:id/take` | ✏️ Làm bài quiz |
| `/exams` | 📋 Danh sách đề thi |
| `/exams/create` | ➕ Tạo đề thi theo ma trận |
| `/exams/:id/take` | 📝 Làm bài thi |
| `/solver` | 🧮 Giải bài tập (Toán, Code, Logic) |
| `/learning-paths` | 🗺️ Danh sách lộ trình học |
| `/learning-paths/create` | ➕ Tạo lộ trình học tập AI |
| `/learning-paths/:id` | 📚 Dashboard lộ trình |
| `/search` | 🔍 Tìm kiếm toàn bộ nội dung |
| `/profile` | 👤 Hồ sơ cá nhân, thống kê |
| `/admin` | 🛡️ Quản trị hệ thống (chỉ admin) |
| `/admin/users` | 👥 Quản lý người dùng |

---

## 7. API Backend

### Base URL

```
http://localhost:8000
```

### Xem tài liệu API đầy đủ

- **Swagger UI** (tương tác): http://localhost:8000/docs
- **ReDoc** (đọc tài liệu): http://localhost:8000/redoc

### Các nhóm API chính

| Prefix | Mô tả |
|--------|-------|
| `POST /api/auth/register` | Đăng ký tài khoản |
| `POST /api/auth/login` | Đăng nhập, nhận JWT |
| `POST /api/auth/refresh` | Làm mới access token |
| `GET /api/documents/` | Danh sách tài liệu |
| `POST /api/documents/upload` | Upload tài liệu (PDF/DOCX) |
| `GET /api/summaries/:docId` | Lấy tóm tắt tài liệu |
| `POST /api/summaries/generate` | Tạo tóm tắt AI |
| `POST /api/chat/` | Gửi tin nhắn (stream SSE) |
| `GET /api/flashcards/` | Danh sách flashcard sets |
| `POST /api/flashcards/generate` | Tạo flashcard bằng AI |
| `GET /api/quizzes/` | Danh sách quiz |
| `POST /api/quizzes/generate` | Tạo quiz bằng AI |
| `GET /api/exams/` | Danh sách đề thi |
| `POST /api/solver/solve` | Giải bài tập AI (stream) |
| `GET /api/learning-paths/` | Danh sách lộ trình |
| `POST /api/learning-paths/generate` | Tạo lộ trình AI |
| `GET /api/dashboard/stats` | Thống kê tổng quan |
| `GET /api/search/` | Tìm kiếm toàn văn |
| `GET /health` | Health check |

### Ví dụ gọi API với curl

```bash
# Đăng ký
curl -X POST http://localhost:8000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email": "test@example.com", "password": "123456", "full_name": "Người Dùng Test"}'

# Đăng nhập
curl -X POST http://localhost:8000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "test@example.com", "password": "123456"}'

# Lấy danh sách tài liệu (thay YOUR_TOKEN)
curl http://localhost:8000/api/documents/ \
  -H "Authorization: Bearer YOUR_TOKEN"
```

---

## 8. Xử Lý Lỗi Thường Gặp

### ❌ Lỗi: `GEMINI_API_KEY invalid`

**Nguyên nhân:** API key chưa điền hoặc sai.

**Cách sửa:**
1. Vào https://aistudio.google.com/app/apikey
2. Tạo API key mới
3. Dán vào `backend/.env`: `GEMINI_API_KEY=AIzaSy...`
4. Restart backend

---

### ❌ Lỗi: `Cannot connect to MongoDB`

**Nguyên nhân:** MongoDB chưa chạy hoặc sai địa chỉ.

**Cách sửa (chạy thủ công):**
```bash
# Windows — khởi động MongoDB service
net start MongoDB

# Linux/Mac
sudo systemctl start mongod
```

**Cách sửa (Docker):**
```bash
docker compose restart mongodb
docker compose logs mongodb
```

---

### ❌ Lỗi: `Port 8000 already in use`

```bash
# Windows — tìm process đang dùng port 8000
netstat -ano | findstr :8000
# Dừng process (thay PID)
taskkill /PID <PID> /F

# Linux/Mac
lsof -i :8000
kill -9 <PID>
```

---

### ❌ Lỗi: `CORS error` trên trình duyệt

**Nguyên nhân:** `FRONTEND_URL` trong `.env` không khớp với URL frontend.

**Cách sửa:**
```env
# Nếu dùng dev server
FRONTEND_URL=http://localhost:5173

# Nếu dùng Docker
FRONTEND_URL=http://localhost
```

---

### ❌ Lỗi: `pip install` thất bại với `sentence-transformers`

```bash
# Cập nhật pip trước
python -m pip install --upgrade pip

# Cài lại
pip install -r requirements.txt
```

---

### ❌ Lỗi: `npm install` lỗi `ERESOLVE`

```bash
# Thử với flag legacy
npm install --legacy-peer-deps
```

---

### ❌ Docker: `docker compose up` lỗi permission

**Windows:** Đảm bảo Docker Desktop đang chạy và bạn dùng PowerShell/CMD **không cần** Administrator.

**Linux:**
```bash
sudo usermod -aG docker $USER
# Đăng xuất và đăng nhập lại
```

---

### ❌ Frontend hiển thị trang trắng sau build Docker

**Nguyên nhân:** `VITE_API_URL` bị sai khi build.

**Cách sửa:** Thêm vào file `.env` ở thư mục gốc:
```env
VITE_API_URL=http://localhost:8000
```
Sau đó build lại:
```bash
docker compose up --build -d
```

---

## 9. Lệnh Git Thường Dùng

```bash
# Kiểm tra trạng thái
git status

# Thêm tất cả thay đổi
git add .

# Commit
git commit -m "mô tả thay đổi"

# Đẩy lên GitHub
git push

# Kéo code mới nhất
git pull

# Xem lịch sử commit
git log --oneline -10

# Tạo nhánh mới
git checkout -b feature/ten-tinh-nang

# Quay lại nhánh main
git checkout main
```

---

## 📞 Liên Hệ & Hỗ Trợ

- **GitHub Issues:** https://github.com/VanThanh0274/learnai/issues
- **Repository:** https://github.com/VanThanh0274/learnai

---

*Cập nhật lần cuối: 2026-05-30*
