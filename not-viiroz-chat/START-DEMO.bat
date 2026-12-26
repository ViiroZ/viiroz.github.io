@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Install Node.js LTS from https://nodejs.org/ and launch this file again.
  pause
  exit /b 1
)
node demo-server.mjs --open
pause
