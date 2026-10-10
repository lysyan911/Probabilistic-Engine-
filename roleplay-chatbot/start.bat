@echo off
rem Double-click to start the local AI role-play chatbot.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0start.ps1"
if errorlevel 1 pause
