# Guía de producción — servidor de aula (V13)

Para una clase de hasta **20 alumnos y un profesor**, en red local. Un único portátil (el del profesor) ejecuta el servidor; los demás portátiles abren la aplicación en el navegador.

```
 Portátiles de alumnos (Chrome/Edge)  ──HTTPS──►  Portátil del profesor
   · juego, 3D y modelos (en el navegador)           · server.mjs (un solo proceso Node)
   · progreso en localStorage + envío cada 3 s       · dades-aula\aula.sqlite  (SQLite, modo WAL)
                                                      · dades-aula\backups\    (copias verificadas)
                                                      · dades-aula\logs\       (registro sin secretos)
```

El juego se calcula en cada navegador; el servidor solo sirve la aplicación, guarda el progreso, mantiene sesiones y muestra el panel del profesor. No hay nube ni servicios externos.

## 1. Requisitos

- Windows 10/11 en el portátil del profesor (el servidor también funciona en Linux/macOS, pero los `.bat` son para Windows).
- **Node.js 22.13 o superior.** `INSTALAR_AULA.bat` lo descarga en `runtime\` (sin administrador, con comprobación SHA-256) si no está instalado. SQLite viene integrado en Node: no hay que compilar nada.
- Red local en la que los portátiles **se vean entre sí** (sin «aislamiento de clientes»). Perfil de red **Privada** en el portátil del profesor.
- Navegador moderno en los alumnos. WebGPU es opcional: sin él se usa WebGL2.

## 2. Instalación (una sola vez, en el portátil del profesor)

1. Extrae **todo** el ZIP en una carpeta (por ejemplo `C:\aula\`). No ejecutes nada desde dentro del ZIP.
2. Doble clic en **`INSTALAR_AULA.bat`**. Hace, en este orden: comprobar/instalar Node → `npm ci` → compilar → crear la base de datos (y migrar `dades.json` si venías de V12) → pedir la **clave del profesorado** (mínimo 10 caracteres, no se ve al escribirla) → crear el certificado HTTPS → abrir el puerto en el Firewall (solo red Privada y subred local).
3. Cualquier paso que falle detiene la instalación con un mensaje y **no se pierde ningún dato**.

## 3. Instalar el certificado en los portátiles de los alumnos (una sola vez por portátil)

La conexión es HTTPS con una autoridad de certificación local (CA) creada en el paso anterior. Para que los navegadores no avisen:

1. Copia **solo** `certs\aula-ca.cer` a cada portátil (USB o Moodle).
2. Windows: doble clic → *Instalar certificado* → *Usuario actual* → *Colocar todos los certificados en el siguiente almacén* → **Entidades de certificación raíz de confianza**. Chrome y Edge lo usan automáticamente. (Con un administrador de centro, puede desplegarse por directiva de grupo.)
3. Firefox usa su propio almacén: *Ajustes → Privacidad y seguridad → Certificados → Ver certificados → Autoridades → Importar*.
4. **Nunca copies** `aula-ca.pfx`, `ca.pass`, `server.pfx` ni `pfx.pass`: son claves privadas. Quien tenga `aula-ca.pfx` + `ca.pass` puede suplantar al servidor.

Ventaja de este diseño: **si cambia la IP del portátil del profesor, `INICIAR_AULA.bat` regenera solo el certificado del servidor con la misma CA y los alumnos no tienen que reinstalar nada.**

## 4. Cada clase

1. En el portátil del profesor: **`INICIAR_AULA.bat`**. Muestra las direcciones (`https://192.168.x.x:3000`), el certificado (con fecha de caducidad), la base de datos y la última copia. **No cierres esa ventana.**
2. Los alumnos escriben esa dirección **completa** (con `https://` y el puerto; no `localhost`). Si salen varias, la que no diga «targeta virtual».
3. Panel del profesor: `https://localhost:3000/professor` (clave definida en la instalación). Tiene proyección sin nombres (`?noms=1` para mostrarlos), CSV, estado del servidor, copia manual, exportación y borrado de cuentas, y cambio de código de un alumno.
4. Al terminar: **`DETENER_AULA.bat`** (parada ordenada) o `Ctrl+C` en la ventana del servidor. Cerrar la ventana con la X también es seguro para los datos confirmados (SQLite con WAL), pero la parada ordenada es preferible.

Si se corta la luz o el portátil se apaga a la fuerza: los desats confirmados se conservan; como mucho se pierde el último desat en curso, que el navegador del alumno reenvía solo al volver el servidor (verificado con `kill -9`).

## 5. Configuración

Variables de entorno, o un fichero `.env.aula` en la carpeta del proyecto (líneas `CLAVE=valor`). El entorno manda sobre el fichero. Los valores inválidos detienen el arranque con un mensaje.

| Variable | Defecto | Significado |
|---|---|---|
| `PORT` | 3000 | Puerto. Si lo cambias, repite el paso del Firewall (`scripts\firewall.ps1 -Port N`). |
| `HOST` | 0.0.0.0 | Interfaz en la que escucha. |
| `NODE_ENV` | production | Cualquier valor distinto de `development`/`test` es producción. |
| `ALLOW_INSECURE_HTTP` | — | `1` permite HTTP **solo** con `NODE_ENV=development`. En producción es un error de configuración. |
| `MAX_STUDENTS` | 25 | Máximo de cuentas (alias antiguo `MAX_ALUMNES`). |
| `MAX_ALTES` | 10 | Cuentas nuevas por equipo cada 10 min. |
| `SESSION_TTL_MINUTES` | 240 | Caducidad de la sesión de alumno (se renueva con el uso). |
| `TEACHER_SESSION_TTL_MINUTES` | 120 | Idem profesorado. |
| `BACKUP_RETENTION_DAYS` | 30 | Días que se conservan las copias (siempre quedan las 5 últimas). |
| `AUDIT_RETENTION_DAYS` / `LOG_RETENTION_DAYS` | 180 / 30 | Retención del registro de eventos y de los ficheros de log. |
| `PANEL_REFRESH_SECONDS` | 15 | Refresco de la proyección. |
| `DATA_DIR`, `DB_FILE`, `BACKUP_DIR` | `dades-aula\…` | Ubicaciones. |
| `CERT_FILE`+`KEY_FILE` / `PFX_FILE`+`PFX_PASS_FILE` | `certs\…` | Certificado (PEM o PFX). |

**HTTPS es obligatorio en producción.** Si falta el certificado, está caducado, la clave no le corresponde o se pide HTTP sin cifrar, el servidor **no arranca** (nunca cae en silencio a HTTP).

## 6. Seguridad: qué hay y qué no

Implementado y probado (`npm test`):

- PIN de alumno y clave del profesor guardados solo como **hash scrypt** con sal. La clave del profesor no se imprime, no se pasa por URL y no existe en texto plano en ningún fichero. La clave antigua de `dades.json` **no se importa**.
- Sesiones de servidor en SQLite; el token solo se guarda como SHA-256; cookie `HttpOnly`, `SameSite=Strict` y `Secure` (HTTPS). Caducidad real, cierre de sesión que revoca, y un login nuevo en el mismo navegador revoca la sesión anterior. La cookie del alumno es de sesión del navegador y cada pestaña nueva vuelve a pedir nombre y código (portátiles compartidos).
- El PIN ya **no se guarda en el navegador ni se reenvía** en cada desat (antes sí, cada 3 s).
- Roles separados: un alumno no accede a panel, CSV, proyección, exportación, cambio de códigos ni a datos de otros; solo escribe su progreso.
- CSRF en el panel (token por sesión + comprobación de `Origin`/`Sec-Fetch-Site`); la API JSON exige `Content-Type: application/json` y mismo origen.
- Límite de intentos por nombre+equipo (8/min) y por equipo (40/min); profesorado 8/min por equipo y 40 cada 10 min en total. Un compañero no puede bloquear tu cuenta. El límite está en memoria: se reinicia al reiniciar el servidor.
- Validación de datos guardados: solo claves conocidas, JSON bien formado, tamaño máximo; cuerpos > 1 MB → 413.
- Cabeceras: CSP estricta, `nosniff`, `X-Frame-Options`, `Referrer-Policy: no-referrer`, `Permissions-Policy`. No se envía HSTS (los navegadores lo ignoran en direcciones IP).
- Registro sin PIN, claves, tokens, cookies ni cuerpos de petición.

Límites que debes conocer:

- **El ranking es lúdico y orientativo.** Las puntuaciones las calcula el navegador del alumno; el servidor solo valida que sean coherentes. Un alumno con conocimientos técnicos puede enviar una partida «perfecta» falsa, y las respuestas correctas viajan en el código de la aplicación. No uses el ranking como nota. (La interfaz y el panel lo indican.) Verificarlo exigiría mover la lógica de respuestas al servidor: queda fuera de este alcance.
- Quien tenga acceso al portátil del profesor (o a su carpeta) tiene acceso a todo. El script limita los permisos de `certs\` con `icacls`, pero eso **no se ha podido probar en Windows** (ver informe).
- HTTP/HTTPS de la red local no sustituye a la seguridad de la red del centro.

## 7. Privacidad y retención de datos

- **Qué se guarda:** nombre visible que escribe el alumno, hash de su código, su progreso de juego (aciertos, logros, puntuaciones, partida guardada), fechas de actividad, y un registro de eventos de seguridad (altas, intentos fallidos, acciones del profesor) **sin** códigos ni contenido de partidas.
- **Dónde:** solo en `dades-aula\` del portátil del profesor. No hay telemetría ni servicios externos; las fuentes están incluidas, no se descargan de internet.
- **Quién lo ve:** el profesorado desde el panel. La proyección oculta los nombres por defecto.
- **Retención:** el progreso se conserva hasta que el profesor lo borra. Desde el panel: *exportar* los datos de un alumno (JSON) y *borrar* su cuenta (con confirmación y copia previa). Por consola: `npm run aula -- purge --days 365` (simulación) y con `--apply` borra las cuentas inactivas. El registro de eventos se purga a los 180 días y los logs a los 30. Las **copias de seguridad** conservan los datos hasta caducar (30 días): al borrar una cuenta, sigue existiendo en copias anteriores hasta entonces.
- Al terminar el curso: haz una copia a un USB (`COPIA_SEGURIDAD.bat`), exporta lo que necesites y borra las cuentas.
- Informar a alumnado y familias, y la base legal del tratamiento, corresponde al centro; este documento no es asesoramiento jurídico.

## 8. Copias de seguridad y restauración

- Copia **automática** al arrancar y cada día (`dades-aula\backups\aula-AAAAMMDD-HHMMSS-diaria.sqlite`), también antes de migrar el esquema, antes de borrar una cuenta y antes de restaurar. Cada copia se genera con `VACUUM INTO` (consistente aunque haya alumnos conectados) y se **verifica** (`integrity_check`) antes de aceptarla.
- Copia **manual**: botón en el panel, o `COPIA_SEGURIDAD.bat` (puede guardar una segunda copia en un USB).
- **Restaurar:** `DETENER_AULA.bat` → `RESTAURAR_DATOS.bat` → elegir la copia → escribir `RESTAURAR`. Se rechaza si el servidor está en marcha o si la copia no es válida, y antes se guarda el estado actual. Volver a `INICIAR_AULA.bat`.
- **Migración desde V12:** automática al primer arranque (o con `INSTALAR_AULA.bat`). Se copia `dades.json` verificado con SHA-256 a `backups\pre-sqlite-dades-….json`, se importa todo en una transacción, se compara alumno por alumno (hash y sal del PIN, progreso, versión, ranking) y solo entonces se confirma. Genera `migracio-informe-….txt`. Si algo falla, no se aplica nada, el servidor no arranca y `dades.json` queda intacto. Los códigos antiguos (incluso de 4 caracteres) siguen funcionando. Puedes repetirla sin riesgo (no duplica). `dades.json` **no se borra**: guárdalo o bórralo tú cuando estés seguro.

## 9. Gráficos (perfiles)

Rendimiento / Equilibrado / Alto. Por defecto **Auto**: un benchmark de ~0,4 s (una vez por portátil y GPU, en segundo plano) elige el perfil; si los FPS caen, el sistema baja resolución y después de perfil, nunca sube. El botón «Motor 3D» cicla Auto → Alto → Equilibrado → Rendimiento y recuerda la elección. Una GPU por software (sin aceleración) se detecta y usa el camino ligero.

**Calibrar:** los umbrales del benchmark (`BENCH_ULTRA_MS = 2`, `BENCH_HIGH_MS = 7` en `src/engine/gfxProfile.ts`) son **provisionales**: no se han calibrado con GPU reales. Con `?fps` (o Mayús+F) en el juego se ven FPS y p95; la mesura del benchmark queda en `localStorage['prev-gfx-bench']`. Anota las lecturas de unos cuantos portátiles y ajusta los dos números.

## 10. Diagnóstico

| Síntoma | Causa probable y solución |
|---|---|
| Los portátiles no cargan la página | Escribir `https://IP:3000` completo y no `localhost`. Firewall: repite `scripts\firewall.ps1`. Red del profesor en perfil **Privado**. Aislamiento de clientes del Wi-Fi: pídelo a informática. |
| Aviso de certificado en un portátil | Falta instalar `certs\aula-ca.cer` en ese portátil (sección 3), o se usa Firefox (almacén propio), o se entra por una IP que no está en el certificado (el servidor avisa al arrancar «el certificat no inclou la IP…»: reinicia con `INICIAR_AULA.bat`). |
| El servidor no arranca: «Falta el certificado» / «caducado» | Ejecuta `INSTALAR_AULA.bat` (o `scripts\crear-certificado.ps1`). |
| «Ja hi ha un servidor en marxa» | Otra ventana abierta: `DETENER_AULA.bat`. Si no hay ninguna, borra `dades-aula\server.pid`. |
| «El port 3000 ja està en ús» | Otra copia o programa. `set PORT=3001`, y repite el Firewall con ese puerto. |
| «No es pot preparar la base de dades» | Lee el mensaje: los datos no se han tocado. Usa `RESTAURAR_DATOS.bat` o `npm run aula -- check`. |
| Un alumno no puede entrar | Código incorrecto: *Codi oblidat* en el panel. «Massa intents»: esperar 1 minuto. «Màxim de comptes»: subir `MAX_STUDENTS` o borrar cuentas. |
| «La sessió ha caducat» en mitad de la clase | Vuelve a escribir nombre y código en la ventana que aparece: **no se pierde lo hecho**. |
| Aparece «Sense connexió amb el servidor» | Wi-Fi caído o servidor detenido. El trabajo se guarda en el portátil y se envía solo al volver. |
| Ver qué pasó | `dades-aula\logs\aula-AAAA-MM-DD.log` y el estado en el panel. `GET /api/health` responde `ok`. |
| Olvidé la clave del profesor | Detén el servidor y ejecuta `CLAVE_PROFESOR.bat`. |

## 11. Comprobaciones

Automáticas: `npm test` (tipos, lógica, servidor, autenticación, SQLite, migración, copias, HTTPS, parada) · `npm run test:e2e` (navegador: partidas completas, accesibilidad, conflictos de dos equipos, panel, gráficos) · `npm run test:carga -- --students 20 --minutes 45 --restart --out informe.md` (carga: 20 clientes, panel y CSV, reinicio a mitad).

**Lista de aceptación en el aula** (la primera vez, con los portátiles reales; ver el informe para lo que no se ha podido verificar fuera de Windows/aula):

- [ ] `INSTALAR_AULA.bat` termina sin errores y `INICIAR_AULA.bat` muestra HTTPS y fecha de caducidad.
- [ ] En un portátil de alumno con el `.cer` instalado, la dirección abre **sin aviso** de certificado.
- [ ] Los 20 portátiles entran a la vez (nombre + código nuevo) y juegan 5 minutos.
- [ ] En el panel aparecen los 20 y el CSV se descarga; la proyección no muestra nombres.
- [ ] Con `?fps` en 3 portátiles distintos (el más modesto incluido): FPS ≥ 30 en Campus y Misiones; anota el perfil elegido.
- [ ] Cambiar la IP del profesor (otra red) → `INICIAR_AULA.bat` → los alumnos entran sin reinstalar nada.
- [ ] Apagar el servidor a mitad (`Ctrl+C` y también cerrando a la fuerza) → arrancar → los alumnos siguen donde estaban.
- [ ] Desconectar el Wi-Fi de un portátil un minuto: aparece el aviso y, al volver, se sincroniza.
- [ ] `COPIA_SEGURIDAD.bat` a un USB y `RESTAURAR_DATOS.bat` en una carpeta de pruebas.

## 12. Cambios respecto a V12 (para quien venga de V12)

- `dades.json` → SQLite (migración automática y segura). `MAX_ALUMNES` → `MAX_STUDENTS` (defecto 25; el alias antiguo sigue valiendo).
- HTTPS obligatorio; `HTTPS=0` ya no se admite en producción. Certificado nuevo con CA local (`aula-ca.cer` sustituye a `aula.cer`; hay que instalarlo una vez en los portátiles).
- La clave del profesor ya no sale en la consola ni se guarda en claro: se define con `CLAVE_PROFESOR.bat`.
- API: `/api/login` crea una sesión por cookie; `/api/save` **ya no acepta `name`/`code`** (requiere la sesión). Nuevos `/api/me`, `/api/logout`, `/api/health`.
- `.bat`: `INSTALAR_AULA`, `INICIAR_AULA`, `DETENER_AULA`, `COPIA_SEGURIDAD`, `RESTAURAR_DATOS`, `CLAVE_PROFESOR`. `ARRANCAR_SERVIDOR.bat` y `ARRANCAR_APP.bat` son ahora un aviso que llama a `INICIAR_AULA.bat`.
- El puerto del Firewall solo se abre en red Privada y subred local (antes en cualquier perfil).
