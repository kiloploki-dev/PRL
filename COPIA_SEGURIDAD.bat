@echo off
chcp 65001 >nul
title Copia de seguridad del aula
cd /d "%~dp0"
call "%~dp0scripts\_comun.bat"
if errorlevel 1 (
  echo [ERROR] Falta Node.js o la carpeta no es correcta. Ejecuta INSTALAR_AULA.bat.
  pause
  exit /b 1
)
echo Se puede hacer con el servidor en marcha (la copia es consistente).
echo.
set "DEST="
set /p DEST=Carpeta o unidad USB donde guardar una segunda copia (ej. E:\copias; Intro = solo local): 
if "%DEST%"=="" (
  node scripts\aula-cli.mjs backup
) else (
  node scripts\aula-cli.mjs backup --to "%DEST%"
)
if errorlevel 1 (
  echo [ERROR] La copia no se ha podido hacer.
  pause
  exit /b 1
)
echo.
echo Las copias locales estan en dades-aula\backups\
pause
exit /b 0
