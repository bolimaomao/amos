@echo off
setlocal
cd /d "%~dp0.."
if "%~1"=="" (
  echo Usage: drag a campaign JSON file onto this batch file, or run:
  echo   render-windows.bat campaign.json [output.mp4] [duration-seconds]
  pause
  exit /b 2
)
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js was not found. Install Node.js 22 or later.
  pause
  exit /b 1
)
where ffmpeg >nul 2>nul
if errorlevel 1 (
  echo FFmpeg was not found on PATH. Install FFmpeg and reopen this window.
  pause
  exit /b 1
)
set "INPUT=%~1"
if "%~2"=="" (set "OUTPUT=%CD%\amos-documentary.mp4") else (set "OUTPUT=%~2")
if "%~3"=="" (set "DURATION=300") else (set "DURATION=%~3")
node video2d\render\render-campaign.cjs "%INPUT%" "%OUTPUT%" "%DURATION%"
if errorlevel 1 (
  echo Render failed. Read the error above.
  pause
  exit /b 1
)
echo Finished: %OUTPUT%
pause
