@echo off
setlocal
title LandslideAI API
cd /d "%~dp0..\backend"

if not exist ".venv\Scripts\python.exe" (
    echo Backend virtual environment is missing. Run start.bat first.
    pause
    exit /b 1
)

".venv\Scripts\python.exe" -m uvicorn app.main:app --reload --reload-dir app --reload-dir seed --host 127.0.0.1 --port 8000
echo.
echo API stopped with exit code %errorlevel%.
pause
endlocal
