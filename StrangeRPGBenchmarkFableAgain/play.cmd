@echo off
rem Builds the game and opens it in the default browser.
cd /d "%~dp0"
if not exist node_modules (
  echo Installing packages...
  call npm install || goto :fail
)
call node tools\build.mjs || goto :fail
node tools\serve.cjs --open
goto :eof
:fail
echo The build failed. See the messages above.
pause
