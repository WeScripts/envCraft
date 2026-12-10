@echo off
setlocal
cd /d "%~dp0"
if not exist "node_modules" (
  echo Installing dependencies...
  call npm install --no-audit --no-fund || exit /b 1
)
if not exist "dist" (
  echo Building app...
  call npm run build || exit /b 1
)
if not "%~1"=="" (
  call npm start -- --port %~1
) else (
  call npm start
)
