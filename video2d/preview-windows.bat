@echo off
setlocal
cd /d "%~dp0.."
where py >nul 2>nul
if errorlevel 1 (
  echo Python launcher "py" was not found. Install Python 3 or use the README manual preview command.
  pause
  exit /b 1
)
set PORT=8000
start "" "http://127.0.0.1:%PORT%/video2d/"
echo AMOS 2D Documentary Studio is being served at http://127.0.0.1:%PORT%/video2d/
echo Keep this window open while previewing. Press Ctrl+C to stop the local server.
py -m http.server %PORT%
