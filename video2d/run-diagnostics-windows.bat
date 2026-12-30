@echo off
setlocal
cd /d "%~dp0.."
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js was not found. Run setup-windows.bat after installing Node.js 22 or later.
  pause
  exit /b 1
)
node video2d\check-package.cjs --runtime
if errorlevel 1 (
  echo Package or runtime preflight failed. Diagnostics were not started.
  pause
  exit /b 1
)
if "%~1"=="" (set "SECONDS=12") else (set "SECONDS=%~1")
node video2d\render\run-diagnostics.cjs "%SECONDS%"
if errorlevel 1 (
  echo Diagnostics failed. Read the error above.
  pause
  exit /b 1
)
echo.
echo Diagnostics finished. The two report files are in the project root:
echo   video2d-performance-report.json
echo   AMOS_DIAGNOSTIC_SUMMARY.txt
pause
