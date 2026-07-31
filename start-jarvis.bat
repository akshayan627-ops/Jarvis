@echo off
setlocal
cd /d "%~dp0"
title JarvisOS Launcher

echo.
echo ================================
echo        Starting JarvisOS
echo ================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed.
  echo Install Node.js LTS from https://nodejs.org then run this file again.
  pause
  exit /b 1
)

call npm config set registry https://registry.npmjs.org/ >nul

if not exist ".env.local" (
  if exist ".env.example" (
    copy ".env.example" ".env.local" >nul
    echo Created .env.local from .env.example
  )
)

if exist "package-lock.json" (
  echo Refreshing package lock for your machine...
  del package-lock.json
)

if not exist "node_modules" (
  echo Installing dependencies. This only happens the first time.
  call npm install --registry=https://registry.npmjs.org/
  if errorlevel 1 (
    echo.
    echo npm install failed. Close VS Code/terminals using this folder, delete node_modules, then run this file again.
    pause
    exit /b 1
  )
)

echo Opening JarvisOS in your browser...
start "" "http://localhost:4173"

echo.
echo JarvisOS is running. Keep this window open.
echo Press Ctrl+C to stop.
echo.
call npm run dev
pause
