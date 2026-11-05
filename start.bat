@echo off
chcp 65001 > nul
title KIN RAI DEE BANGSAEN - สุ่มร้านอาหาร บางแสน

echo ============================================================
echo   KIN RAI DEE BANGSAEN (กินไรดี บางแสน?)
echo   Tagline: "ไม่รู้จะกินอะไร ให้เราสุ่มให้!"
echo ============================================================
echo.

where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] ไม่พบ Node.js ในเครื่องของคุณ!
    echo กรุณาดาวน์โหลดและติดตั้ง Node.js (LTS Version) ได้ที่:
    echo https://nodejs.org/
    echo.
    pause
    exit /b 1
)

echo [1/3] ตรวจสอบ Node.js และ npm...
node -v
npm -v
echo.

echo [2/3] กำลังสตาร์ต Backend API (Port 5000) และ Frontend (Port 3000)...
echo.
echo * หน้าเว็บ Frontend: http://localhost:3000
echo * หลังบ้าน API:      http://localhost:5000
echo.
echo กด Ctrl+C ในหน้าต่างนี้เมื่อต้องการหยุดการทำงาน
echo.

start http://localhost:3000
npm run dev

