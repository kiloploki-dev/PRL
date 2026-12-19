@echo off
chcp 65001 >nul
echo Este fichero ha sido sustituido. Ahora se usa:
echo   INSTALAR_AULA.bat   (una sola vez)
echo   INICIAR_AULA.bat    (cada clase)
echo.
if exist "%~dp0dist\index.html" if exist "%~dp0certs\server.pfx" (
  echo Arrancando con INICIAR_AULA.bat...
  call "%~dp0INICIAR_AULA.bat"
  exit /b 0
)
echo Primero ejecuta INSTALAR_AULA.bat.
pause
