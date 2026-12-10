@echo off
title CKPCET Smart AI Campus Launcher
echo ========================================================
echo   CKPCET Smart AI Campus Management System (GTU 009)
echo   Starting All Services: Databases, Backend, & Frontend
echo ========================================================
echo.

echo [1/3] Verifying Databases...
net start postgresql-x64-17 >nul 2>&1
net start MongoDB >nul 2>&1

echo [2/3] Starting BaseX XML Server & Node.js Backend API...
start "CKPCET Backend API (Port 5000)" /min cmd /c "cd /d %~dp0server && node server.js"

echo [3/3] Starting React Frontend & Opening Browser...
timeout /t 2 /nobreak >nul
start "" "http://localhost:5173"
cd /d %~dp0client && npm run dev
