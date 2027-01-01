@echo off
setlocal
cd /d "%~dp0.."
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js was not found. Install Node.js 22 or later, then run this file again.
  pause
  exit /b 1
)
node video2d\check-package.cjs
if errorlevel 1 (
  echo The downloaded project package is incomplete. Do not continue.
  pause
  exit /b 1
)
if not exist package.json (
  echo Initializing local Node.js project metadata...
  call npm init -y
  if errorlevel 1 (
    echo npm project initialization failed.
    pause
    exit /b 1
  )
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
node video2d\check-package.cjs --runtime
if errorlevel 1 (
  echo Runtime setup verification failed.
  pause
  exit /b 1
)
where ffmpeg >nul 2>nul
if errorlevel 1 (
  echo.
  echo WARNING: FFmpeg is not on PATH. Preview and performance diagnosis work, but MP4 rendering requires FFmpeg.
  echo Install FFmpeg, add its bin folder to PATH, then reopen the terminal.
) else (
  echo FFmpeg found.
)
echo Setup finished. Required project assets and Playwright Chromium are verified.
pause
