@echo off
setlocal
where npm >nul 2>&1
if errorlevel 1 (
  echo Install Node.js first, then open a new Command Prompt.
  exit /b 1
)
call npm install -g @google/gemini-cli
if errorlevel 1 exit /b 1
echo Run gemini in Command Prompt and sign in with your authorized account.
echo After signing in, exit Gemini and run scripts\start-gemini.cmd.
