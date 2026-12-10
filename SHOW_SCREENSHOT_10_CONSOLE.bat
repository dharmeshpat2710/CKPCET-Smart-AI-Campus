@echo off
title Screenshot 10: XBase Multi-Model Database Startup Console
color 0a
echo ========================================================
echo   Stopping any existing background server on Port 5000...
echo ========================================================
taskkill /F /IM node.exe >nul 2>&1
timeout /t 1 /nobreak >nul

echo.
echo Starting CKPCET XBase Multi-Model Server...
echo.
cd /d "C:\Users\Admin\Desktop\CKPCET-Smart-AI-Campus\server"
node server.js
pause
