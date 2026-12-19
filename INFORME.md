> **Nota V13:** el servidor de aula se ha reimplementado (SQLite, sesiones, HTTPS obligatorio, copias). Las referencias de este documento a `dades.json`, a la clave en la consola, a HTTP opcional o a `ARRANCAR_SERVIDOR.bat` describen V12. Estado actual: `README_PRODUCCION.md` e `INFORME_IMPLEMENTACION_AULA.md`.

# Informe v11 (17-12-2026)

## Cambios
- El audio se suspende al ocultar la pestaña y se reanuda al volver (`src/utils/audioCore.ts`).
- Panel del profesorado: diseño adaptable y modo oscuro, tabla «Què cal repassar» (5 situaciones con mayor % de error).
- Nueva `/professor/projeccio`: clasificación para el proyector, sin nombres por defecto, se actualiza cada 15 s.
- Añadida la dependencia `axe-core`, que faltaba para `test-a11y.py`.

## Instalación
`npm ci`, `npm run build`, `node server.mjs` (puerto 3000, panel `/professor`, clave en la consola). Sin servidor: `dist-single/index.html`.

## Pruebas de esta versión
| Prueba | Resultado |
|---|---|
| npm test (incluye panel y proyección), build, build:single | OK |
| play_correct (15/15, 22/22, 15/15), play_skills (15/15), play_special | OK |
| test-a11y, test-prefs, test-dialog, test-conflict | OK |
| e2e (HTML sin errores de consola; una vista 3D sin captura por render lento) | OK |
| play.py | OK |
| test-panel.py (axe A/AA y desbordamiento, panel y proyección) | OK |

La suspensión del audio no tiene prueba automática: comprobarla a mano.

Segunda tanda: corregidos en panel y proyección el contraste en modo oscuro y el desbordamiento en móvil; la actualización de la proyección ahora se puede pausar.

## No hecho
- No se ha auditado todo el código (unas 20.000 líneas); revisión dirigida a servidor, audio y panel.
- Sin mejoras de gráficos 3D, personajes, animaciones, iluminación, misiones ni recompensas.
- Las píndoles A, B, C y el documento del Repte 3 no venían adjuntos: contenido no contrastado de nuevo.
- Sin medir FPS en equipos modestos ni probar los .bat en Windows.
- Puntuaciones falsificables y HTTP sin cifrar: usar solo en red de confianza.

---
# Informe de esta ronda (17-12-2026, tercera pasada)

## Corregido (con prueba)
- Servidor: los guardados grandes con acentos llegaban corruptos (cada trozo de red se decodificaba por separado). Reproducido con `scripts/test-server-utf8.mjs` y corregido.
- Servidor: los cuerpos de más de 1 MB reciben 413 en vez de un corte de conexión; los ficheros inexistentes dan 404 (antes 200 con HTML); cabecera Content-Security-Policy (con `wasm-unsafe-eval`, que el motor 3D necesita); limpieza periódica de mapas en memoria.
- Cliente: ya no se piden el GLB opcional inexistente ni las 18 texturas PBR ausentes (se piden solo las que existen al compilar); desaparecen los errores de consola en la Aventura 3D.
- Contenido: B1 («sense tocar el company», antes ambiguo), B2 (la explicación indica abrir la vía aérea con el mínimo movimiento), C2-3 y mensaje del torniquete en la aventura alineados con la pauta (no es la primera medida; es el paso siguiente si la presión directa falla).
- Accesibilidad: `scripts/test-a11y.py` (axe-core A/AA) en pregunta, respuesta con explicación, Pràctiques, Apunts RA 2 y Resultats: 0 infracciones.

## Pruebas ejecutadas sobre la versión final
npm test, build, build:single, e2e.py (aula y HTML), play_correct.py (15/15, 22/22, 15/15), play_skills.py (15/15), play_special.py, test-conflict, test-dialog, test-prefs y test-a11y: todas OK. `npm audit --omit=dev`: 0 vulnerabilidades. Instalación limpia (npm ci, build, arranque del servidor) comprobada.

## Pendiente (no abordado)
- Arte 3D, animaciones, sonido, misiones y recompensas: sin cambios; sin medir FPS ni audio en equipos reales.
- Lectura línea a línea de Aventura3DCampus.tsx y ModeAventura3D.tsx.
- No se aportaron el documento oficial del Repte 3 ni las píndoles: la cobertura A/B/C no se ha contrastado con ellas. Revisar con el profesorado, en especial el torniquete (C2) y B2.
- Puntuaciones calculadas en el navegador (falsificables) y HTTP sin cifrar: usar solo en red de confianza.
- Probar el juego con una persona que no lo conozca y cronometrar los 6-7 min.

---

# Cotejo con los apuntes RA2 (17-12-2026)
Coinciden: matriz 3×3, pilares del Plan, planificación, modalidades, tabla de delegados y Comité.
Corregido: en riesgo Important el juego sigue ahora los apuntes (no se puede trabajar hasta reducirlo), con el matiz de la tabla INSST; añadidos a la referencia de Labs RA2 los principios preventivos y los elementos del Plan (no hay preguntas sobre ellos).
Para confirmar con el profesor: auditorías, los apuntes eximen a empresas de «<50» y el juego dice «hasta 50» (art. 29.3 RSP); en la diapositiva del SPP, «250-500 + Annex I o SPA» parece una errata (el juego usa 250-500 con Annex I).
Tras el cambio pasan npm test, build, build:single y play_correct.py.

---

# Cotejo con el documento del Repte 3 BIS (17-12-2026)

| Requisito | Estado |
|---|---|
| Bloques A1-A4, B1-B4, C1-C7 | Cubiertos, uno por decisión |
| 12-15 decisiones, 2-3 opciones | 15 decisiones (A2 y C3 tienen 2 opciones) |
| Explicación en cada opción, riesgo y pauta, permite continuar | Sí |
| Catalán | Sí |
| PDF con preguntas, opciones y respuestas | Generado y comprobado: 15 casos, 15 respuestas marcadas |
| Duración de 6-7 min | Estimada 6,7-8,2 min acertando (1473 palabras a 220-180 por minuto); más si se falla. Falta cronometrarlo con personas |
| Instrucciones para jugar sin el autor | Falta probarlo con alguien que no conozca el juego |

Cambios: en C7 la pauta usa ahora la misma lista mínima que la explicación y aclara el uso del algodón; en B4 se explica la finalidad del triaje. Las píndoles en sí no se han aportado. npm test, build, build:single y play_correct.py pasan tras los cambios; el resto de pruebas de navegador no se ha repetido.

---

# Informe final de revisión y pruebas (17-12-2026, segunda pasada)

## Instalación y uso
- Aula: `npm ci`, `npm run build`, `node server.mjs` (puerto 3000; panel en `/professor`, la clave sale en la consola). En Windows: `ARRANCAR_SERVIDOR.bat`.
- Sin servidor: abrir `dist-single/index.html`.

## Cambios de esta pasada
- Caso O1: «menys de 25» pasa a «no passa de 25 treballadors en un únic centre» (art. 30.5 LPRL).
- El resultado de cada decisión en Campus y en Mode 15 nivells lleva `role="status"` para lectores de pantalla (no probado con un lector real).
- Servidor: cabeceras `nosniff`, `X-Frame-Options` y `Referrer-Policy`; el panel solo cuenta listas reales; CSV protegido también ante celdas que empiezan por tabulador o retorno.
- Nueva prueba `scripts/test-server-headers.mjs`, incluida en `npm test`.

## Pruebas ejecutadas tras los cambios
| Prueba | Resultado |
|---|---|
| npm test (tipos, lógica, servidor, contenido) | OK |
| build y build:single | OK |
| e2e.py (navegación HTML; alguna vista 3D sin captura por render lento) | OK |
| play.py | OK en las líneas revisadas |
| play_correct.py | 15/15, 22/22, 15/15 |
| play_skills.py | 15/15 |
| play_special, conflict, dialog, prefs | OK |

## Cotejo de contenidos
Los códigos A1-A4, B1-B4 y C1-C7 (15 casos) cubren los bloques conocidos del Repte 3; R, P y O (7 casos) cubren el RA2. **(Cotejo posterior con el documento oficial: ver arriba.)** Solo se ha contrastado con fuente externa la norma del caso O1.

## Pendiente
- No se ha mejorado el arte 3D, animaciones, personajes, iluminación, sonido, misiones ni recompensas. El nivel «10/10» visual no está alcanzado.
- Revisión de código dirigida (servidor, sincronización, contenido y puntos concretos de la interfaz), no línea a línea de los componentes 3D.
- Sin medir FPS ni sonido en equipos reales; sin probar los .bat en Windows.
- Puntuaciones calculadas en el navegador (falsificables) y HTTP sin cifrar: usar solo en red de confianza.

---

# Informe de esta revisión (17-12-2026)

## Instalar y arrancar
Node.js instalado. `npm ci`, `npm run build`, `node server.mjs` (aula, puerto 3000). HTML independiente: `npm run build:single` y abrir `dist-single/index.html`.

## Corregido
- El servidor se caía ante la primera visita si faltaba `dist/`: ahora responde 503 con la instrucción.
- Un guardado sin datos podía borrar el progreso: ahora se rechaza (400).
- El profesorado puede cambiar el código de un alumno que lo ha olvidado, desde `/professor`.
- Caso O2: precisada la exención de auditoría (art. 29.3 RSP).

## Pruebas
- Pasan: `npm test` (incluye la nueva `test-server-reset.mjs`), `build`, `build:single`, `scripts/e2e.py`, `test-conflict.py`, `test-dialog.py`.
- `scripts/play_correct.py` (nuevo) responde bien: 15/15, 22/22 y 15/15. `play_skills.py` (15/15) y `play_special.py` pasan.
- El 0/22 anterior venía del bot: confundía respuestas que contienen «Continua» con el botón de avanzar. Corregido en `play.py`; el juego puntúa bien.
- La prueba del 503 usa una copia del servidor sin `dist/`.

- Nuevo aviso en pantalla al desbloquear un logro; `play_correct.py` comprueba que aparece.

- Sonido, texto grande y modo tranquilo se recuerdan en cada equipo (no viajan con la cuenta del alumno); probado con `test-prefs.py`.

## Pendiente
- Resuelto: el «primer clic perdido» era del bot, que pulsaba por posición mientras la escena añadía botones. Los botones cargan unos 300 ms después que las respuestas y las desplazan; un clic humano tan rápido es improbable.
- Mejoras de gráficos 3D, personajes, iluminación, sonido, progresión y recompensas: no abordadas.
- Cotejo con las píndoles A, B, C y el documento del Repte 3: no venían en la entrega.
- Auditoría del código parcial: centrada en servidor, sincronización y contenido pendiente; no en los componentes 3D.
- Puntuaciones calculadas en el navegador (falsificables dentro de los límites) y tráfico HTTP sin cifrar: usar solo en red de confianza.
- FPS y sonido sin medir en equipos reales.
