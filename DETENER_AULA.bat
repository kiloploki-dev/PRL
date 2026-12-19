@echo off
chcp 65001 >nul
title Detener el servidor de aula
cd /d "%~dp0"
if not exist "dades-aula\server.pid" (
  echo El servidor no esta en marcha ^(no hay dades-aula\server.pid^).
  pause
  exit /b 0
)
set /p PID=<"dades-aula\server.pid"
echo Pidiendo al servidor que se detenga de forma ordenada...
echo.> "dades-aula\aturar.ordre"
set /a N=0
:espera
if not exist "dades-aula\server.pid" goto :ok
set /a N+=1
if %N% GEQ 20 goto :forzar
timeout /t 1 /nobreak >nul
goto :espera
:ok
echo [OK] Servidor detenido correctamente. Los datos estan guardados.
pause
exit /b 0
:forzar
echo [AVISO] No respondia: se cierra el proceso %PID%. Los datos confirmados estan a salvo (la base de datos lo soporta).
taskkill /PID %PID% /T /F >nul 2>&1
del "dades-aula\server.pid" >nul 2>&1
del "dades-aula\aturar.ordre" >nul 2>&1
pause
exit /b 0
