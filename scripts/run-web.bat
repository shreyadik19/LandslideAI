@echo off
setlocal
title LandslideAI Web
cd /d "%~dp0..\frontend"

if not exist "node_modules\" (
    echo Frontend dependencies are missing. Run start.bat first.
    pause
    exit /b 1
)

call npm run dev
echo.
echo Frontend stopped with exit code %errorlevel%.
pause
endlocal
