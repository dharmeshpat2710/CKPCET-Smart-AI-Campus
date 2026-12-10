@echo off
title CKPCET PostgreSQL 17 - ckpcet_campus Database Terminal
color 0b
echo =========================================================================
echo   C.K. PITHAWALA COLLEGE OF ENGINEERING & TECHNOLOGY (GTU CODE: 009)
echo   PostgreSQL 17 Interactive Terminal - Database: ckpcet_campus
echo =========================================================================
echo.
echo Connecting to PostgreSQL...
set PGPASSWORD=postgres
"C:\Program Files\PostgreSQL\17\bin\psql.exe" -h localhost -p 5432 -U postgres -d ckpcet_campus
if %errorlevel% neq 0 (
    echo.
    echo [ERROR] Connection failed. Please ensure postgresql-x64-17 service is running.
)
pause
