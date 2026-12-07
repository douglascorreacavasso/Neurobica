@echo off
chcp 65001 >nul
title Neuróbica
cd /d "%~dp0"
echo.
echo   Iniciando o Neuróbica...
echo   (o navegador abre sozinho; no celular use o link do GitHub Pages)
echo.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0ferramentas\servidor_local.ps1"
if errorlevel 1 (
  echo   Não deu para abrir o servidor local. Abrindo o arquivo direto: funciona, só não fica disponível sem internet.
  start "" "%~dp0index.html"
  pause
)
