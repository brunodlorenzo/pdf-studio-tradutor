@echo off
cd /d "%~dp0"
title Tradutor e Leitor PDF Dinamico - GNSS
echo ==========================================================
echo  Iniciando Tradutor e Leitor PDF Dinamico no Edge...
echo ==========================================================
node server.js --open
if %errorlevel% neq 0 (
  echo.
  echo Erro ao iniciar. Verifique se o Node.js esta instalado.
  pause
)
