@echo off
cd /d "%~dp0.."
"%CD%\.venv\Scripts\python.exe" -m backend.gemini_grading
