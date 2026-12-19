@echo off
chcp 65001 >nul
title Clave del profesorado
cd /d "%~dp0"
call "%~dp0scripts\_comun.bat"
if errorlevel 1 (
  echo [ERROR] Falta Node.js o la carpeta no es correcta. Ejecuta INSTALAR_AULA.bat.
  pause
  exit /b 1
)
node scripts\aula-cli.mjs set-teacher-password
pause
exit /b 0
