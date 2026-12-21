@echo off
cd /d "%~dp0"
node launch-local.js
if errorlevel 1 pause
