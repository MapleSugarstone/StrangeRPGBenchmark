@echo off
rem Builds Hollow Sun and opens it in the default browser.
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node 18 or newer is required. Install it and run this file again.
  pause
  exit /b 1
)
if not exist node_modules (
  call npm install --no-audit --no-fund
  if errorlevel 1 goto fail
)
call npm run build
if errorlevel 1 goto fail
start "" "%~dp0index.html"
exit /b 0

:fail
echo The build failed. See the output above.
pause
exit /b 1
