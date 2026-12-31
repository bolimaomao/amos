@echo off
setlocal
if "%~3"=="" (
  echo Usage: render-facility-sample-windows.bat ^<campaign.json^> ^<facility-id^> ^<output.mp4^> [duration-seconds]
  echo Example: render-facility-sample-windows.bat video2d\output\amos-frozen-bastion-campaign-v1.json ammo video2d\output\ammo-sample.mp4 20
  exit /b 2
)
set "SAMPLE_SECONDS=%~4"
if "%SAMPLE_SECONDS%"=="" set "SAMPLE_SECONDS=20"
set "AMOS_RENDER_FACILITY_SAMPLE=%~2"
node "%~dp0render\render-campaign.cjs" "%~1" "%~3" "%SAMPLE_SECONDS%"
if errorlevel 1 (
  echo Facility sample render failed. Preserve the console output and frame-audit file for diagnosis.
  exit /b 1
)
echo Facility sample render complete: %~3
echo Frame audit: %~3.frame-audit.json
endlocal
