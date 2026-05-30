#!/usr/bin/env bash
# ─────────────────────────────────────────────────────
#  LearnAI — Quick Start Script
#  Chạy: bash start.sh
# ─────────────────────────────────────────────────────
set -euo pipefail

BOLD="\033[1m"
GREEN="\033[0;32m"
YELLOW="\033[1;33m"
RED="\033[0;31m"
RESET="\033[0m"

info()    { echo -e "${GREEN}[INFO]${RESET} $*"; }
warn()    { echo -e "${YELLOW}[WARN]${RESET} $*"; }
error()   { echo -e "${RED}[ERROR]${RESET} $*" >&2; }
header()  { echo -e "\n${BOLD}$*${RESET}"; }

# ── 1. Kiểm tra Docker ────────────────────────────────
header "🔍 Kiểm tra môi trường..."
if ! command -v docker &>/dev/null; then
  error "Docker chưa được cài đặt. Truy cập https://docs.docker.com/get-docker/"
  exit 1
fi
if ! docker info &>/dev/null; then
  error "Docker daemon chưa chạy. Hãy khởi động Docker Desktop."
  exit 1
fi
info "Docker OK ($(docker --version | cut -d' ' -f3 | tr -d ','))"

# ── 2. Kiểm tra file .env ─────────────────────────────
header "📋 Kiểm tra cấu hình..."
if [ ! -f backend/.env ]; then
  warn "File backend/.env chưa tồn tại. Sao chép từ .env.example..."
  cp backend/.env.example backend/.env
  warn "⚠️  Hãy chỉnh sửa backend/.env trước khi chạy lại!"
  echo ""
  echo "  Các trường bắt buộc:"
  echo "    GEMINI_API_KEY=..."
  echo "    JWT_SECRET=... (ít nhất 32 ký tự)"
  echo ""
  exit 1
fi
info "backend/.env OK"

# ── 3. Build & Start ──────────────────────────────────
header "🚀 Khởi động LearnAI..."
docker compose up --build -d

# ── 4. Chờ backend healthy ────────────────────────────
header "⏳ Đợi backend sẵn sàng..."
MAX_WAIT=120
ELAPSED=0
until docker compose exec -T backend python -c \
  "import urllib.request; urllib.request.urlopen('http://localhost:8000/health')" \
  &>/dev/null; do
  if [ $ELAPSED -ge $MAX_WAIT ]; then
    error "Backend không phản hồi sau ${MAX_WAIT}s. Xem logs: docker compose logs backend"
    exit 1
  fi
  sleep 3
  ELAPSED=$((ELAPSED + 3))
  echo -n "."
done
echo ""
info "Backend sẵn sàng!"

# ── 5. Thông tin truy cập ─────────────────────────────
echo ""
echo -e "${BOLD}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${RESET}"
echo -e "  ${GREEN}✅ LearnAI đã khởi động thành công!${RESET}"
echo ""
echo -e "  🌐 Frontend  : http://localhost"
echo -e "  🔌 API Docs  : http://localhost:8000/docs"
echo -e "  🗄️  MongoDB  : mongodb://localhost:27017"
echo -e "${BOLD}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${RESET}"
echo ""
echo "  Dừng ứng dụng : docker compose down"
echo "  Xem logs      : docker compose logs -f"
echo ""
