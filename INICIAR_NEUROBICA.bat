@echo off
rem Abre o Neuróbica sem deixar janela preta na tela.
rem Instalado: abre o programa. Sem instalar: servidor local escondido + navegador.
if exist "%LOCALAPPDATA%\Programs\neurobica\neurobica.exe" (
  start "" "%LOCALAPPDATA%\Programs\neurobica\neurobica.exe"
  exit /b
)
start "" /min powershell -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "%~dp0ferramentas\servidor_local.ps1"
exit /b
