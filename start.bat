@echo off
setlocal
cd /d "%~dp0"
title LandslideAI Setup

if not exist "%~dp0scripts\start.ps1" (
    echo Missing scripts\start.ps1
    pause
    exit /b 1
)

where powershell.exe >nul 2>nul
if errorlevel 1 (
    echo PowerShell is required but was not found.
    pause
    exit /b 1
)

powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\start.ps1" %*
set "RC=%ERRORLEVEL%"

if not "%RC%"=="0" (
    echo.
    echo Start failed. Review the message above.
    pause
)

endlocal & exit /b %RC%
