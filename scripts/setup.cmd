@echo off
setlocal
cd /d "%~dp0.."
if not exist .venv\Scripts\python.exe py -3 -m venv .venv
if errorlevel 1 exit /b 1
call .venv\Scripts\activate.bat
python -m pip install -r requirements.txt
if errorlevel 1 exit /b 1
call npm ci
if errorlevel 1 exit /b 1
call npm run build
if errorlevel 1 exit /b 1
if not exist .env copy .env.example .env
python -m backend.manage migrate
exit /b %ERRORLEVEL%
