@echo off
chcp 65001 >nul
title Restaurar datos del aula
cd /d "%~dp0"
call "%~dp0scripts\_comun.bat"
if errorlevel 1 (
  echo [ERROR] Falta Node.js o la carpeta no es correcta. Ejecuta INSTALAR_AULA.bat.
  pause
  exit /b 1
)
echo ATENCION: restaurar sustituye los datos actuales por los de una copia.
echo Antes se guarda una copia del estado actual. El servidor debe estar detenido (DETENER_AULA.bat).
echo.
node scripts\aula-cli.mjs restore
pause
exit /b 0
