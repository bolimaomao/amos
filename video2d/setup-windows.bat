@echo off
setlocal
cd /d "%~dp0.."
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js was not found. Install Node.js 22 or later, then run this file again.
  pause
  exit /b 1
)
echo Installing Playwright...
call npm install playwright
if errorlevel 1 (
  echo Playwright installation failed.
  pause
  exit /b 1
)
echo Installing Chromium for Playwright...
call npx playwright install chromium
if errorlevel 1 (
  echo Chromium installation failed.
  pause
  exit /b 1
)
where ffmpeg >nul 2>nul
if errorlevel 1 (
  echo.
  echo WARNING: FFmpeg is not on PATH. Preview works, but MP4 rendering requires FFmpeg.
  echo Install FFmpeg, add its bin folder to PATH, then reopen the terminal.
) else (
  echo FFmpeg found.
)
echo Setup finished. Run preview-windows.bat to open the workbench.
pause
