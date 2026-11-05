@echo off
chcp 65001 > nul
title ติดตั้ง Dependencies - KIN RAI DEE BANGSAEN

echo ============================================================
echo   ติดตั้งระบบ KIN RAI DEE BANGSAEN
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

echo กำลังติดตั้ง Dependencies ทั้งหมด (Root, Backend, Frontend)...
echo กรุณารอสักครู่...
echo.

call npm run install:all

echo.
echo ============================================================
echo   ติดตั้งเรียบร้อยแล้ว! สามารถดับเบิลคลิก start.bat เพื่อเริ่มใช้งานได้ทันที
echo ============================================================
echo.
pause

