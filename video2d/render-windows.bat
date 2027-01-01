@echo off
setlocal
cd /d "%~dp0.."
if "%~1"=="" (
  echo Usage: drag a campaign JSON file onto this batch file, or run:
  echo   render-windows.bat campaign.json [output.mp4] [duration-seconds]
  pause
  exit /b 2
)
if not exist "%~1" (
  echo Campaign JSON not found: %~1
  pause
  exit /b 2
)
node video2d\check-package.cjs --render
if errorlevel 1 (
  echo Package or render runtime preflight failed. No render was started.
  pause
  exit /b 1
)
set "INPUT=%~1"
if "%~2"=="" (set "OUTPUT=%CD%\amos-documentary.mp4") else (set "OUTPUT=%~2")
if "%~3"=="" (set "DURATION=660") else (set "DURATION=%~3")
node video2d\render\render-campaign.cjs "%INPUT%" "%OUTPUT%" "%DURATION%"
if errorlevel 1 (
  echo Render failed. Read the error above.
  pause
  exit /b 1
)
echo Finished: %OUTPUT%
pause
