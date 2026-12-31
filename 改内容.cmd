@echo off
chcp 65001 >nul
cd /d "%~dp0"
title 改内容
call npm run --silent edit
if errorlevel 1 pause
