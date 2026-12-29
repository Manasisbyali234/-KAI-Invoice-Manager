@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Please install it from https://nodejs.org and run this file again.
  pause
  exit /b 1
)
echo Starting KAI Invoice Manager. Keep this window open while you work.
start "" cmd /c "timeout /t 2 >nul & start http://localhost:8081"
node scripts\serve.js
pause
