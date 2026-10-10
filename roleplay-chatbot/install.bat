@echo off
rem Double-click to install the local AI role-play chatbot.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0install.ps1" %*
if errorlevel 1 pause
