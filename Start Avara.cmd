@echo off
setlocal
cd /d "%~dp0"
title Avara local preview
where node.exe >nul 2>&1
if errorlevel 1 (
  echo Install Node.js from https://nodejs.org/ and then run this file again.
  pause
  exit /b 1
)
curl.exe -fsS --max-time 3 http://127.0.0.1:8788/ 2>nul | findstr /i /c:"Avara Design Studio" >nul
if not errorlevel 1 (
  echo Avara is already running. Open http://127.0.0.1:8788/
  pause
  exit /b 0
)
if not exist "node_modules\.bin\wrangler.cmd" (
  echo Please install the project tools first using npm.cmd ci in this folder.
  pause
  exit /b 1
)
if not exist "wrangler.jsonc" copy "wrangler.example.jsonc" "wrangler.jsonc" >nul
echo Wait for Ready, then go to http://127.0.0.1:8788/ in your browser.
echo Keep this window open while browsing. Press Ctrl+C to stop the preview.
call npm.cmd run dev
if errorlevel 1 pause
