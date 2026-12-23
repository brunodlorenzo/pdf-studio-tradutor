@echo off
cd /d "%~dp0"
title Gerar PDF_Studio.html Portatil
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0build_html.ps1"
if %errorlevel% neq 0 (
  echo.
  echo Falha ao gerar PDF_Studio.html.
  pause
  exit /b 1
)
copy /y "%~dp0dist\PDF_Studio.html" "%~dp0..\PDF_Studio.html" >nul
echo.
echo Copia atualizada em: %~dp0..\PDF_Studio.html
pause
