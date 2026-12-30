@echo off
setlocal
cd /d "%~dp0.."
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js 22 or later was not found.
  pause
  exit /b 1
)
where ffmpeg >nul 2>nul
if errorlevel 1 (
  echo FFmpeg was not found on PATH.
  pause
  exit /b 1
)
if "%~1"=="" (
  set "OUTPUT=%CD%\video2d\output\AMOS_Frozen_Bastion_4K.mp4"
) else (
  set "OUTPUT=%~1"
)
if "%~2"=="" (set "DURATION=660") else (set "DURATION=%~2")
node video2d\render\produce-documentary.cjs "%OUTPUT%" "%DURATION%"
if errorlevel 1 (
  echo Documentary production failed. Read the error above.
  pause
  exit /b 1
)
echo Documentary production completed.
pause
