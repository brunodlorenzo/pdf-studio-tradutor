@echo off
cd /d "%~dp0"
title Compilar PDF_Studio.exe
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0build_exe.ps1"
if %errorlevel% neq 0 (
  echo.
  echo Falha ao compilar PDF_Studio.exe.
  pause
  exit /b 1
)
copy /y "%~dp0dist\PDF_Studio.exe" "%~dp0..\PDF_Studio.exe" >nul
echo.
echo Copia atualizada em: %~dp0..\PDF_Studio.exe
pause
