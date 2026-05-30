@echo off
:: ─────────────────────────────────────────────────────
::  LearnAI — Quick Start (Windows)
::  Chạy: start.bat hoặc click đúp vào file này
:: ─────────────────────────────────────────────────────
setlocal enabledelayedexpansion

echo.
echo  ██╗     ███████╗ █████╗ ██████╗ ███╗   ██╗ █████╗ ██╗
echo  ██║     ██╔════╝██╔══██╗██╔══██╗████╗  ██║██╔══██╗██║
echo  ██║     █████╗  ███████║██████╔╝██╔██╗ ██║███████║██║
echo  ██║     ██╔══╝  ██╔══██║██╔══██╗██║╚██╗██║██╔══██║██║
echo  ███████╗███████╗██║  ██║██║  ██║██║ ╚████║██║  ██║██║
echo  ╚══════╝╚══════╝╚═╝  ╚═╝╚═╝  ╚═╝╚═╝  ╚═══╝╚═╝  ╚═╝╚═╝
echo.

:: ── 1. Kiểm tra Docker ──────────────────────────────
echo [INFO] Kiểm tra Docker...
docker info >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Docker chưa chạy. Hãy khởi động Docker Desktop trước!
    pause
    exit /b 1
)
echo [INFO] Docker OK

:: ── 2. Kiểm tra file .env ──────────────────────────
echo [INFO] Kiểm tra cấu hình...
if not exist "backend\.env" (
    echo [WARN] File backend\.env chưa tồn tại.
    copy "backend\.env.example" "backend\.env" >nul
    echo [WARN] Đã tạo backend\.env từ .env.example
    echo.
    echo  !! Hãy mở file backend\.env và điền vào:
    echo      GEMINI_API_KEY=^<your-key^>
    echo      JWT_SECRET=^<ít nhất 32 ký tự^>
    echo.
    notepad "backend\.env"
    echo.
    echo Sau khi lưu file .env, chạy lại start.bat
    pause
    exit /b 0
)
echo [INFO] backend\.env OK

:: ── 3. Build & Start ───────────────────────────────
echo.
echo [INFO] Build và khởi động LearnAI...
docker compose up --build -d
if errorlevel 1 (
    echo [ERROR] docker compose up thất bại!
    pause
    exit /b 1
)

:: ── 4. Thông tin truy cập ──────────────────────────
echo.
echo ════════════════════════════════════════════════
echo   LearnAI da khoi dong thanh cong!
echo.
echo   Frontend : http://localhost
echo   API Docs : http://localhost:8000/docs
echo   MongoDB  : mongodb://localhost:27017
echo ════════════════════════════════════════════════
echo.
echo   Dung ung dung : docker compose down
echo   Xem logs      : docker compose logs -f
echo.
pause
