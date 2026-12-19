# Informe de implementación — arquitectura de aula (V12 → V13)

Base: `amb-la-prevencio-v12_ARQUITECTURA_AULA_CLAUDE.zip`. Objetivo: servidor estable, seguro y fácil de instalar en Windows para 20 alumnos + profesor, **sin tocar** juegos, modelos 3D, contenido educativo ni diseño. Guía de uso: `README_PRODUCCION.md`.

## 1. Línea base (V12 sin modificar, mismo entorno)

`npm ci`, `npm test`, `build` y `build:single`: correctos. Pruebas de navegador `play`, `play_correct`, `play_skills`, `play_special`, `test-dialog`, `test-prefs`, `test-a11y`, `test-conflict`: correctas. `e2e.py` fallaba solo al abrir la Aventura 3D por falta de GPU en el sandbox (el propio script lo avisa); con un timeout realista pasa.

## 2. Qué se ha hecho, por fases

| Fase | Resultado |
|---|---|
| 1. Configuración | `server/config.mjs`: variables validadas (rangos, errores claros), `.env.aula` opcional, **producción por defecto**, `MAX_STUDENTS` 25. `server.mjs` es ahora una entrada fina sobre `server/*.mjs` (config, db, auth, app, panel, http, tls, backup, migrate-json, pid, log). Logs diarios sin secretos con rotación. |
| 2. SQLite | `node:sqlite` (integrado en Node ≥ 22.13; elegido para no compilar módulos nativos en Windows ni añadir dependencias). WAL, `foreign_keys`, `busy_timeout`, migraciones versionadas e idempotentes con copia previa, transacciones `BEGIN IMMEDIATE`. Tablas: `students`, `progress`, `teacher_accounts`, `sessions`, `audit_events`, `schema_migrations`, `meta`. **Migración desde `dades.json`**: copia verificada por SHA-256, validación, importación + comparación alumno a alumno dentro de una transacción, informe, original intacto, idempotente. |
| 3. Autenticación | PIN y clave docente con scrypt (los hashes de V12 siguen valiendo); sesiones en BD con token solo como SHA-256; cookies `HttpOnly`/`SameSite=Strict`/`Secure`; roles separados; CSRF (token + Origin + Sec-Fetch-Site); límites de intentos; validación de esquema/tamaño; guardado idempotente; cierre de sesión y revocación. **El PIN ya no se guarda ni se reenvía desde el navegador** (`src/aula.ts`). Si la sesión caduca, el alumno vuelve a entrar en una ventana superpuesta **sin perder lo pendiente**; aviso visible de falta de conexión. |
| 4. HTTPS | Obligatorio en producción: sin certificado, caducado, clave que no corresponde, `HTTPS=0` o `ALLOW_INSECURE_HTTP=1` → **el servidor no arranca**. HTTP solo con `NODE_ENV=development` + `ALLOW_INSECURE_HTTP=1`, con aviso. Tras escuchar, se lee el certificado realmente servido (caducidad, SAN vs IP). |
| 5. Backups | Copia diaria y previa a migrar/borrar/restaurar con `VACUUM INTO` + `integrity_check`; retención; restauración solo con el servidor parado, validando la copia y guardando el estado actual; panel con copia manual, exportación y borrado controlado; CLI `scripts/aula-cli.mjs` (`init`, clave docente con entrada oculta, `backup`, `restore`, `check`, `purge`). Ranking marcado como **lúdico y orientativo** en panel, proyección y app. |
| 6. Gráficos | El motor ya tenía niveles, resolución dinámica, WebGPU→WebGL2 y detección de GPU por software; **no se rehízo**. Añadido `src/engine/gfxProfile.ts`: perfiles Rendimiento/Equilibrado/Alto, benchmark corto de GPU (una vez por equipo), preferencia persistente (Auto/manual) compartida por las dos aventuras 3D, partículas del Campus por perfil, memoria del último descenso del governor. |
| 7. Windows | `INSTALAR_AULA`, `INICIAR_AULA`, `DETENER_AULA` (parada ordenada por fichero de orden, con respaldo `taskkill`), `COPIA_SEGURIDAD`, `RESTAURAR_DATOS`, `CLAVE_PROFESOR`; `scripts/crear-certificado.ps1` con **CA local propia** (un cambio de IP ya no obliga a reconfiar en 20 portátiles), `scripts/firewall.ps1` (solo perfil Privado + subred local; antes `profile=any`), instalador de Node ≥ 22.13. Los `.bat` antiguos quedan como aviso que llama a `INICIAR_AULA.bat`. |
| 8. Pruebas y docs | Tests nuevos y reescritos (ver §3), prueba de carga reproducible, `README_PRODUCCION.md`, este informe. |

## 3. Pruebas ejecutadas y resultado

`npm test` completo: **correcto** (38 comprobaciones `OK` + tipos + lógica de juego, 36 s).

- `test-server`: 30 alumnos simultáneos, 300 KB, reinicio, conflicto de versiones 409, altas limitadas, cuenta antigua migrada entra con su PIN de 4 caracteres, clave antigua en claro rechazada.
- `test-server-auth`: login/logout, token solo como hash en BD, ninguna clave/PIN en claro en BD, alumno sin acceso a panel/CSV/proyección/exportación/borrado, CSRF (sin token, token falso, Origin ajeno, cross-site, `Origin: null`), reinicio de PIN revoca sesiones, sesión caducada, límites de intentos, validación de datos, idempotencia.
- `test-sqlite`: migración de 12 alumnos (hashes, sales, progreso, versiones, rankings, UTF‑8), idempotencia, JSON intacto con SHA-256 idéntico, JSON corrupto/ inválido no migra y no arranca, 20 alumnos × 10 guardados sin pérdidas, dos equipos con la misma cuenta (uno 200, otro 409), backup en caliente, restauración (y rechazo en marcha / copia corrupta), rollback atómico.
- `test-server-https`: arranca con certificado válido (cookie `Secure`); no arranca sin certificado, caducado, con clave errónea, `HTTPS=0` o HTTP en producción.
- `test-server-stop`: parada limpia, un solo servidor por carpeta, `kill -9` sin pérdida de lo confirmado, `server.pid` obsoleto tras reinicio del sistema ignorado.
- Navegador (Chromium): `e2e.py` (aula: cambio de alumno sin heredar datos, sin conexión, >64 KB, versión nueva, navegación incl. 3D sin errores de consola), `play`, `play_correct` (15/15, 22/22, 15/15), `play_skills` (15/15), `play_special`, `test-conflict`, `test-dialog`, `test-prefs`, `test-a11y`, `test-panel` (axe), `test-guio`, `test-gfx`; HTML único sin servidor (secciones no 3D) sin errores.
- **Carga** (`scripts/test-carga.mjs`, 4 min, 20 alumnos virtuales: 63 ficheros estáticos cada uno, login, guardado cada 3 s con payload creciente, panel + CSV cada 10 s, `kill -9` del servidor al 40 %): 1.566 guardados, **0 errores** fuera del reinicio, **0 guardados confirmados perdidos**, guardado p50 2,8 ms / p95 6,0 ms / máx 41 ms, panel p95 8,5 ms, CSV p95 6,8 ms, CPU media 1,6 % de un núcleo (pico 44 %), RAM pico 157 MB, BD 408 KB. Login p50 361 ms (scrypt, 20 a la vez en 1 vCPU compartida con los clientes). Informe: `INFORME_CARGA_4MIN.md`.

Errores reales encontrados y corregidos durante las pruebas: (a) con `Referrer-Policy: no-referrer` Chrome envía `Origin: null` en formularios del mismo sitio y mi comprobación CSRF rompía el login docente → ahora se acepta solo con `Sec-Fetch-Site: same-origin` y token; (b) con sesión en cookie, un alumno nuevo en el mismo navegador heredaba la sesión del anterior → marca por pestaña + un login revoca el anterior; (c) la tabla de estado del panel no pasaba axe.

## 4. Lo que NO se ha podido verificar (importante)

1. **Los `.bat` y `.ps1` no se han ejecutado nunca en Windows** (este entorno es Linux). Solo se han revisado a mano. Hay que probar `INSTALAR_AULA.bat` de punta a punta, en particular: creación de la CA y del certificado (`New-SelfSignedCertificate -Signer`, SAN, exportación PFX), `certutil -addstore`, `icacls`, la regla del Firewall y la descarga/versionado de Node. El servidor y el CLI sí están probados con certificados creados con OpenSSL, y la CLI/servidor en Linux.
2. **No hay prueba de 45 minutos ni con 20 portátiles reales por Wi‑Fi.** La carga se hizo 4 min en loopback con clientes virtuales: no mide Wi‑Fi, latencia real, ni el cuello de botella más probable (la primera descarga de ~8 MB × 20 equipos a la vez por Wi‑Fi del centro). Ejecuta `npm run test:carga -- --minutes 45 --restart` en el portátil del profesor y la lista de aceptación del README.
3. **GPU real y WebGPU**: aquí solo hay GPU por software (WebGL2/SwiftShader). Los umbrales del benchmark (2 ms / 7 ms) son **provisionales y sin calibrar**; no se han medido FPS reales. Hay que calibrarlos en los portátiles (README §9).
4. Solo Chromium (y Node 22.24). No probado en Firefox/Safari ni Chromebooks/tablets (la instalación de la CA en esos dispositivos es distinta). Node posteriores a 22 deberían servir, pero `node:sqlite` figura aún como «en desarrollo activo» en Node: conviene dejar fijada la copia de Node de `runtime\` y no actualizarla en mitad de un curso.
5. El **ranking sigue calculándose en el cliente** (decisión consciente: marcado como lúdico). Las respuestas siguen en el código de la app.
6. Los límites de intentos están en memoria (se reinician al reiniciar el servidor).

## 5. Decisiones que conviene conocer

- **Clave docente antigua no migrada** (estaba en texto plano): hay que definir una nueva (la instalación la pide). Hasta entonces el panel muestra el aviso.
- `/api/save` ya no acepta `name`/`code`: es un cambio de contrato deliberado (el PIN dejaba de viajar cada 3 s).
- Cookie de alumno **de sesión del navegador** y marca por pestaña: cerrar el navegador o abrir otra pestaña vuelve a pedir nombre y código (como en V12, pensando en portátiles compartidos).
- No se envía HSTS (ignorado en IP). `SameSite=Strict` en todas las cookies.
- Límite por defecto 25 cuentas (20 + margen); sube `MAX_STUDENTS` si hace falta.
- El tamaño del bundle y el contenido del juego no se han tocado salvo: etiqueta de ranking, etiquetas de perfil gráfico y partículas del Campus por perfil.

## 6. Ficheros nuevos o modificados

Nuevos: `server/*.mjs`, `scripts/aula-cli.mjs`, `scripts/lib/aula-test.mjs`, `scripts/test-server-auth.mjs`, `test-sqlite.mjs`, `test-server-stop.mjs`, `test-carga.mjs`, `test-gfx.py`, `scripts/crear-certificado.ps1` (reescrito), `scripts/firewall.ps1`, `scripts/_comun.bat`, los seis `.bat` de instalación/operación, `src/engine/gfxProfile.ts`, `README_PRODUCCION.md`, este informe. Modificados: `server.mjs`, `src/aula.ts`, `src/main.tsx`, `src/engine/MaxGraphicsEngine.ts` (etiquetas y selección de perfil), `Aventura3DCampus.tsx` y `ModeAventura3D.tsx` (selector/etiquetas; partículas), `ResultsAndMoodleView.tsx` (nota del ranking), `package.json` (scripts y `engines`), `instalar_node.ps1`, tests existentes adaptados, `README.md`, `.gitignore`, `ARRANCAR_*.bat`.
