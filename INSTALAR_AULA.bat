@echo off
chcp 65001 >nul
title Instalar el servidor de aula - Amb la prevencio no s'hi juga
cd /d "%~dp0"
echo ============================================================
echo  INSTALAR EL SERVIDOR DE AULA  (se hace una sola vez)
echo  Este PC sera el del profesor: los 20 portatiles se conectan a el.
echo ============================================================
echo.
if not exist "package.json" (
  echo [ERROR] Extrae TODO el ZIP en una carpeta antes de ejecutar este fichero.
  goto :error
)
if exist "runtime\node.exe" set "PATH=%CD%\runtime;%PATH%"
if "%PORT%"=="" set "PORT=3000"

echo [1/7] Comprobando Node.js 22.13 o superior...
call "%~dp0scripts\_comun.bat"
if "%ERRORLEVEL%"=="0" goto :node_ok
echo       Descargando Node.js portatil ^(sin administrador, con comprobacion SHA-256^)...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0instalar_node.ps1"
if errorlevel 1 goto :error
call "%~dp0scripts\_comun.bat"
if errorlevel 1 goto :error
:node_ok
echo       [OK]

echo [2/7] Instalando dependencias (puede tardar unos minutos)...
call npm ci --no-audit --no-fund
if errorlevel 1 goto :error

echo [3/7] Compilando la aplicacion...
call npm run build
if errorlevel 1 goto :error

echo [4/7] Preparando la base de datos (si habia datos antiguos, se migran con copia previa)...
node scripts\aula-cli.mjs init
if errorlevel 1 goto :error

echo [5/7] Clave del profesorado...
node scripts\aula-cli.mjs teacher-status
if not errorlevel 1 (
  echo       Ya hay una clave definida. Para cambiarla: CLAVE_PROFESOR.bat
  goto :cert
)
node scripts\aula-cli.mjs set-teacher-password
if errorlevel 1 goto :error

:cert
echo [6/7] Creando el certificado HTTPS de esta red...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\crear-certificado.ps1"
if errorlevel 1 goto :error
echo       Confiando en la CA del aula en ESTE PC ^(Windows puede pedir confirmacion^)...
certutil -user -addstore Root "%~dp0certs\aula-ca.cer" >nul
if errorlevel 1 echo       [AVISO] No se ha podido instalar la CA en este PC: el navegador mostrara una advertencia aqui.

echo [7/7] Abriendo el puerto %PORT% en el Firewall (solo red Privada y subred local)...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\firewall.ps1" -Port %PORT%
if errorlevel 1 echo       [AVISO] No se ha abierto el puerto: los portatiles no podran entrar. Repite este paso aceptando el permiso.

echo.
echo ============================================================
echo  INSTALACION TERMINADA
echo.
echo  1. Para arrancar el servidor:  INICIAR_AULA.bat
echo  2. En CADA portatil de alumno, una sola vez: instalar el fichero
echo        %~dp0certs\aula-ca.cer
echo     (doble clic ^> Instalar certificado ^> Entidades de certificacion raiz de confianza).
echo     NO copies ningun .pfx ni .pass: son claves privadas.
echo  3. Los alumnos abren la direccion https://... que muestra INICIAR_AULA.bat.
echo  Lee README_PRODUCCION.md para el detalle y la lista de comprobaciones.
echo ============================================================
pause
exit /b 0

:error
echo.
echo [ERROR] La instalacion se ha detenido. No se ha perdido ningun dato.
echo         Lee el mensaje anterior, corrige el problema y vuelve a ejecutar INSTALAR_AULA.bat.
pause
exit /b 1
