> **Nota V13:** el servidor de aula se ha reimplementado (SQLite, sesiones, HTTPS obligatorio, copias). Las referencias de este documento a `dades.json`, a la clave en la consola, a HTTP opcional o a `ARRANCAR_SERVIDOR.bat` describen V12. Estado actual: `README_PRODUCCION.md` e `INFORME_IMPLEMENTACION_AULA.md`.

# Auditoría inicial (fase 1) y primeras correcciones (fase 2)

| Problema | Archivo | Gravedad | Solución | Riesgo de regresión | Estado |
|---|---|---|---|---|---|
| Los envíos con `keepalive` fallan a partir de 64 KB: una partida grande dejaría de guardarse | src/aula.ts | Crítica | `keepalive` solo en envíos pequeños | Bajo | Corregido |
| Cambios hechos sin conexión podían sobrescribirse al volver a entrar | src/aula.ts | Crítica | Comparar con el último estado enviado | Medio | Corregido, falta prueba en navegador |
| Otro alumno en el mismo PC borraba los cambios pendientes del anterior | src/aula.ts | Alta | Copia local por alumno | Medio | Corregido, falta prueba en navegador |
| Un error de disco al guardar podía detener el servidor | server.mjs | Alta | Capturar el error y responder 500 | Bajo | Corregido, sin prueba del error |
| Clave del profesor en la URL y en los enlaces | server.mjs | Alta | Formulario y cookie de sesión HttpOnly (2 h) | Bajo: los marcadores con `?clau=` piden la clave | Corregido y probado |
| Dos equipos con la misma cuenta: gana el último guardado | server.mjs, aula.ts | Media | Versionar los datos y rechazar versiones antiguas | Medio | Corregido y probado (ver quinta ronda) |
| Las puntuaciones las calcula el navegador; solo se validan límites | server.mjs | Media | Calcular en el servidor | Alto | Pendiente |
| Altas de cuentas sin límite de frecuencia; PIN de 4 caracteres | server.mjs | Media | Límite por IP, PIN más largo | Bajo | Corregido y probado |
| La clave y los PIN viajan por HTTP sin cifrar | server.mjs | Media | HTTPS local o red de confianza | Medio | Pendiente |
| Componente de unos 170 KB | Aventura3DCampus.tsx | Media | Dividir por sistemas | Alto | Pendiente |
| Fragmento WebGPU de 986 KB | build | Baja | Medir carga antes de dividir | Medio | Pendiente |

## Verificado
- `npm test` (tipos, scripts existentes y nueva prueba del servidor), `build` y `build:single`.
- `npm audit --omit=dev`: 0 vulnerabilidades (antes de los cambios).

## No auditado todavía
Calidad visual y FPS, memoria GPU, jugabilidad de cada modalidad, contenido PRL frente a normativa/INSST, interfaz, accesibilidad, navegadores y táctil. No hay pruebas de navegador ni lint específico.

## Segunda ronda: pruebas en Chromium (`npm run test:e2e`, requiere Python y Playwright)
| Problema | Archivo | Gravedad | Solución | Estado |
|---|---|---|---|---|
| El HTML independiente no cargaba los modelos 3D al abrirse con doble clic | vite.single.config.ts | Crítica | Incrustar modelos y audio (el archivo pasa de 2,8 a 8,7 MB) | Corregido; sin errores de consola |
| Intentos de red inútiles en `file://` | aula.ts, pbrTextures.ts | Baja | Omitirlos | Corregido |

Verificado: cambio sin conexión que llega al servidor, cambio de alumno en el mismo PC sin heredar datos, guardado de más de 64 KB y apertura de las 5 secciones (aula y HTML) sin errores de consola. Esto sustituye las notas "falta prueba en navegador" de arriba.

No probado: jugar cada actividad hasta el final, audio audible, FPS con GPU real y la captura visual de la sección 3D (el render por software es demasiado lento).

## Tercera ronda: partidas completas
- Repte 3 BIS (15 casos), Itinerari Total (22) y Desafiament (15) se completan en el HTML y guardan la puntuación (`scripts/play.py`).
- Los 22 casos tienen una sola respuesta correcta y sin opciones repetidas (`scripts/test-content.ts`, incluido en `npm test`).
- La práctica de habilidades carga con su escena 3D; **sus 13 retos no se han jugado**.
- Sin revisar: Aventura 3D, Operació Rescat, Caça-riscos y la exactitud normativa de textos y explicaciones.

## Cuarta ronda: contenido PRL (revisión parcial)
| Punto | Archivo | Resultado |
|---|---|---|
| R1, apuntes RA2 y consejo de carga: «Important» obligaba a parar el trabajo en curso | scenarios.ts, ra2LabData.ts, Loading3D.tsx | **Corregido.** Método INSST: Importante = no comenzar, y si ya se realiza, remediar con urgencia; no comenzar ni continuar corresponde a Intolerable |
| P2: planificación «obligatoria» solo desde Moderado | scenarios.ts | Dudoso: el art. 8 RSP habla de situaciones de riesgo que requieran actuar. Sin cambios |
| O2: exención de auditoría para empresas «<50» | scenarios.ts | Impreciso: revisar el art. 29.3 RSP (hasta 50, con condiciones). Sin cambios |
| C2: no menciona el torniquete si falla la presión en una hemorragia grave de una extremidad | scenarios.ts | Valorar añadirlo. Sin cambios |
| Reforma de la LPRL (anteproyecto de 28-4-2026) | O1, O2, apuntes | No está en vigor según las fuentes consultadas (última actualización vista: 22-8-2026). Propone limitar la asunción por el empresario a 10 trabajadores, así que habrá que revisar O1 si se aprueba |

Fuentes: tablas de valoración del método INSST reproducidas por la Xunta (https://www.xunta.gal/es/prevencion-de-riscos-laborais/avaliacion-xeral-e-especifica-de-riscos) y la Universidad de Zaragoza; estado de la reforma: https://www.sabentis.com/blog/reforma-ley-prevencion-riesgos-laborales/
El resto de puntos no anotados se revisó de memoria, sin contrastar cada uno con su fuente. No sustituye la revisión del profesorado de FOL/PRL.

## Quinta ronda: robustez (16-12-2026)
- Cada guardado lleva la versión sobre la que se hizo; el servidor rechaza las antiguas (409). El equipo atrasado carga la versión del servidor y avisa. Sus cambios no enviados quedan en `localStorage` (`amb-aula:conflicte:<nombre>`), sin opción en la interfaz para recuperarlos.
- Las listas vacías que la app escribe al abrirse ya no cuentan como cambio.
- Cuentas nuevas: código de 6 caracteres o más; 10 altas por IP cada 10 minutos (`MAX_ALTES`). Las cuentas existentes no cambian.
- Al actualizar, cerrar las pestañas abiertas y volver a cargar: una pestaña antigua ya no puede guardar.
- Verificado: `npm test`, `build`, `build:single`, `scripts/e2e.py`; `scripts/play.py` completa Repte 3 BIS, Itinerari Total y Desafiament, y se detiene en los retos de habilidades (sin revisar).

## Sexta ronda: retos de habilidades
| Problema | Archivo | Solución | Estado |
|---|---|---|---|
| La barra de «mantener pulsado» avanzaba por ticks: en un equipo lento tardaba mucho más que lo indicado | SkillMiniGame.tsx | Calcular por tiempo real | Corregido |
| Una pulsación de Intro sobrante al terminar un reto podía saltar la explicación | App.tsx | Ignorar repeticiones y los primeros 0,8 s | Corregido y probado |
| En la Aventura 3D un reto podía heredar el estado del anterior (detectado al leer el código, no reproducido) | Aventura3DCampus.tsx | `key` por situación | Corregido |

Los 15 retos se completan sin errores en el HTML (`scripts/play_skills.py`). No probado: rutas con fallos dentro de cada reto, uso táctil, ni los retos dentro de la Aventura 3D.

## Séptima ronda: modos especiales y Aventura 3D
| Problema | Archivo | Solución | Estado |
|---|---|---|---|
| Operació Rescat: la respuesta correcta era la «A» en 5 de 6 pasos | SpecialModesView.tsx | Barajar en cada paso y repetición | Corregido y probado |
| Cambiar de pestaña reiniciaba los 20 s de Rescat | SpecialModesView.tsx | Reiniciar solo al cambiar de paso | Corregido y probado |
| El reloj de Caça-riscos seguía corriendo entre rondas | SpecialModesView.tsx | Pararlo al completar la ronda | Corregido |
| Aventura 3D: opciones siempre en el mismo orden | Aventura3DCampus.tsx | Barajar al abrir cada situación | Corregido, sin prueba en navegador |
| Aventura 3D: las teclas 1–3 respondían sin haber hecho el reto | Aventura3DCampus.tsx | Bloquear hasta completarlo | Corregido, sin prueba en navegador |

Rescat y Caça-riscos se completan en el HTML (`scripts/play_special.py`). La Aventura 3D no se ha jugado: con render por software no es practicable aquí. Falta probarla en un equipo real con GPU.


## Recuperación de conflictos (16-12-2026)
- aula.ts: botón para recuperar la copia apartada, con confirmación; la sustituida queda como copia (reversible). Prueba: scripts/test-conflict.py.
- App.tsx: los botones de sonido, texto y modo tranquilo ya no bajan de 40 px en escritorio.
- e2e.py: código de salida 124.

## Accesibilidad (16-12-2026)
- axe-core 4.10.3 (WCAG 2 A/AA) en las pantallas iniciales de las 5 secciones del HTML: 0 infracciones tras corregir contraste (naranja y gris), etiqueta del número de trabajadores y aria-label de la escena 3D.
- No analizado: interior de las actividades, ventanas emergentes, lector de pantalla real ni recorrido completo por teclado.

## Teclado y ventanas (16-12-2026)
- useDialogFocus.ts en la ayuda, el plano y el minijuego táctico: foco dentro, Tab retenido, Escape (el minijuego ya lo tenía) y devolución del foco.
- Probado en navegador solo la ayuda (scripts/test-dialog.py). Plano y minijuego: compilan, sin probar.

## Regresión completa (16-12-2026)
- play.py, play_skills.py, play_special.py y e2e.py pasan sobre la versión actual (ejecutadas una a una).

## Contenido contrastado (17-12-2026)
- Auditoría (ra2LabData.ts): corregido a «fins a 50», recursos propios y notificación Annex II (art. 29.3 RSP, texto consolidado de CEMICAL).
- C2: añadido el torniquete como paso siguiente (ERC 2025). Pendiente del profesorado: C2-3 y adventureData.ts aún dicen que es para personal formado.
- P2 (art. 8 RSP): el artículo obliga a planificar ante situaciones de riesgo; el juego dice «Moderats o superiors». Sin cambios, a criterio docente.

## Controles táctiles (17-12-2026)
- 12 botones de movimiento (3 vistas 3D): se detienen también con pointercancel y pointerleave; touch-action: none. Compila y e2e.py pasa; el gesto en sí no se ha probado.

## Puntuación (17-12-2026)
- server.mjs: se rechazan puntuaciones superiores al máximo real o que no sean múltiplo de 25 (probado: acepta 2750 y rechaza 2775, 3750 y 2740 con 15 aciertos).
- Sigue siendo posible enviar una partida perfecta falsa. Evitarlo exige que el servidor tenga las respuestas, quitarlas de la versión de aula y juzgar allí los minijuegos.


## Octava ronda (17-12-2026)
Véase INFORME.md (tercera pasada): UTF-8 en guardados grandes, 413/404, CSP, peticiones a ficheros opcionales inexistentes, contenido B1/B2/C2 y accesibilidad dentro de las actividades.

## Séptima ronda: revisión estática de Aventura3DCampus.tsx y ModeAventura3D.tsx (18-12-2026)
| Punto | Archivo | Resultado |
|---|---|---|
| Temporizador de derrota dentro del actualizador de `setHp` (efecto secundario en una función que React puede ejecutar dos veces; no se cancelaba al pausar, reiniciar o salir) | Aventura3DCampus.tsx | **Corregido.** Pasa a un `useEffect` sobre `hp` y `screen`, con limpieza |
| `addEventListener`/`removeEventListener` (13/13 y 8/8), `dispose` de renderer, pipeline, personaje y texturas, cancelación del bucle de animación al desmontar | ambos | Sin fallos a la vista |
| Carga de la partida del campus (`prev3d_campus_v1`) | campus.shared.tsx | Valida tipos y rangos; un dato corrupto vuelve al estado inicial |
| Actualizaciones de React desde el bucle de render | ambos | Limitadas (brújula cada 6 fotogramas, marcadores cada 4 y solo si cambian) |
| `setSave` escribe en `localStorage` dentro del actualizador | Aventura3DCampus.tsx | Idempotente; sin cambios |
| Toast con `setTimeout` sin limpieza | Aventura3DCampus.tsx | Inofensivo; sin cambios |

Verificado: `npm test`, `build`, `build:single`, `scripts/e2e.py`, `scripts/play.py`.
**No verificado:** el comportamiento en ejecución del campus y del Torn de guàrdia (el render por software es demasiado lento para las pruebas), fugas de memoria GPU reales, FPS. Es una lectura del código, no una prueba de uso.
