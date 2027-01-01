@echo off
setlocal
cd /d "%~dp0.."
node video2d\check-package.cjs --render
if errorlevel 1 (
  echo Package or render runtime preflight failed. No documentary production was started.
  pause
  exit /b 1
)
if "%~1"=="" (
  set "OUTPUT=%CD%\video2d\output\AMOS_Frozen_Bastion_4K.mp4"
) else (
  set "OUTPUT=%~1"
)
if "%~2"=="" (set "DURATION=900") else (set "DURATION=%~2")
node video2d\render\produce-documentary.cjs "%OUTPUT%" "%DURATION%"
if errorlevel 1 (
  echo Documentary production failed. Read the error above.
  pause
  exit /b 1
)
echo Documentary production completed.
pause
