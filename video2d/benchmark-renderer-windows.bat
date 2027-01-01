@echo off
setlocal
cd /d "%~dp0.."
if "%~1"=="" (
  echo Usage: drag an AMOS campaign JSON file onto this batch file.
  echo Optional: benchmark-renderer-windows.bat campaign.json [capture-seconds]
  pause
  exit /b 2
)
if not exist "%~1" (
  echo Campaign JSON not found: %~1
  pause
  exit /b 2
)
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js was not found. Run setup-windows.bat first.
  pause
  exit /b 1
)
node video2d\check-package.cjs --runtime
if errorlevel 1 (
  echo Package or runtime preflight failed. No benchmark was started.
  pause
  exit /b 1
)
node video2d\render\benchmark-renderer.cjs "%~1" "%~2"
if errorlevel 1 (
  echo Benchmark failed. Read the error above.
  pause
  exit /b 1
)
echo Diagnostic report saved as video2d-performance-report.json in this folder.
pause
