@echo off
chcp 65001 >nul
title Servidor de aula - Amb la prevencio no s'hi juga
cd /d "%~dp0"
call "%~dp0scripts\_comun.bat"
if "%ERRORLEVEL%"=="2" (
  echo [ERROR] Falta Node.js 22.13 o superior. Ejecuta INSTALAR_AULA.bat.
  goto :fin
)
if errorlevel 1 goto :fin
if not exist "dist\index.html" (
  echo [ERROR] La aplicacion no esta compilada. Ejecuta INSTALAR_AULA.bat.
  goto :fin
)
if not exist "node_modules" (
  echo [ERROR] Faltan las dependencias. Ejecuta INSTALAR_AULA.bat.
  goto :fin
)
rem HTTPS es obligatorio: si cambia la IP o el certificado esta a punto de caducar, se renueva con la misma CA (los portatiles no cambian nada).
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\crear-certificado.ps1" -SoloSiHaceFalta
if errorlevel 1 (
  echo [ERROR] No se ha podido preparar el certificado HTTPS. El servidor no arranca sin HTTPS.
  goto :fin
)
if not exist "dades-aula" mkdir "dades-aula"
if exist "dades-aula\aturar.ordre" del "dades-aula\aturar.ordre" >nul 2>&1
set "NODE_ENV=production"
node server.mjs
set "CODIGO=%ERRORLEVEL%"
if not "%CODIGO%"=="0" (
  echo.
  echo [ERROR] El servidor se ha detenido con un error ^(codigo %CODIGO%^). Lee el mensaje anterior.
  echo         Los datos estan a salvo en dades-aula\. Registro: dades-aula\logs\
)
:fin
pause
exit /b 0
