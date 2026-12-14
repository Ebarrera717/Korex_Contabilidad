@echo off
setlocal
cd /d "%~dp0"
title Korex - Asistente Multi-Proyecto Azure y VM

where node >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Node.js no se encuentra en el PATH.
    pause
    exit /b 1
)

node "%~dp0scripts\korex_azure_assistant.js"
pause
