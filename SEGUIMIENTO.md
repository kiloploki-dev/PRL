> **Nota V13:** el servidor de aula se ha reimplementado (SQLite, sesiones, HTTPS obligatorio, copias). Las referencias de este documento a `dades.json`, a la clave en la consola, a HTTP opcional o a `ARRANCAR_SERVIDOR.bat` describen V12. Estado actual: `README_PRODUCCION.md` e `INFORME_IMPLEMENTACION_AULA.md`.

# Seguimiento: Amb la prevenció no s'hi juga (v12.10, 18-12-2026)

## Hecho
- [x] Derrota del campus: temporizador movido a un efecto con limpieza
- [x] Modo misión: escena 3D sustituida por el retrato del técnico con 4 expresiones (TecnicRetrat.tsx); TecnoRepara3DScene.tsx eliminado
- [x] Audio suspendido al ocultar la pestaña (falta comprobarlo a mano)
- [x] Panel del profesorado adaptable, con «Què cal repassar» (revisado)
- [x] Clasificación para proyector en /professor/projeccio (revisado)
- [x] Dependencia axe-core añadida
- [x] npm test, build, build:single
- [x] e2e, play_correct, play_skills, play_special, a11y, prefs, dialog, conflict

- [x] play.py: recorre las tres líneas sin errores
- [x] Panel y proyección: contraste, móvil y pausa de la actualización corregidos (scripts/test-panel.py)

- [x] Aviso de three.js «Vertex attribute "uv" not found»: las partículas (Points con textura) no tenían atributo uv; añadido con `addPointUv` (utils/sceneFx.ts) en polvo, ráfagas y emisores
- [x] Mode Aventura 3D y Azotea del campus probados en ejecución (carga, movimiento WASD, salto) sin errores de consola

- [x] Red de aula: ABRIR_PUERTO.bat (regla de Firewall), aviso al arrancar si falta, IPs de red etiquetadas (las virtuales al final) y mensaje claro si el puerto está ocupado; README con la guía de problemas

- [x] v12.2 gráficos: efectos de acción (extintor, recogida, tarea hecha) con partículas suaves (antes cuadradas y con el aviso «uv»), anillo luminoso al completar/recoger, parpadeo orgánico de las luces de fuego en las dos aventuras (`fireFlicker`), polvo en cada pisada en el Mode Aventura 3D (`playStepDust`). Sin cambios en el pipeline WebGPU (no verificable sin GPU real). Pasan npm test, build, build:single, e2e y play.py; Mode Aventura 3D probado en ejecución sin errores de consola (GPU de software, sin medir FPS ni ver el postproceso)

- [x] v12.3: la luz de acento de la planta del campus pulsa como alarma en las misiones de fuego y evacuación (solo Ultra; no probado en ejecución)

- [x] v12.4: confeti al ganar un nivel del Mode Aventura 3D (no probado en ejecución hasta la victoria). Los clips jump, interact, celebrate y fail del técnico ya se usaban en ambas aventuras

- [x] v12.5: HTTPS opcional en el servidor de aula (certs/server.pfx o PEM, HTTPS=0 lo desactiva, cookie Secure), CREAR_CERTIFICADO.bat y test-server-https.mjs. Probado con openssl en Linux; CREAR_CERTIFICADO.bat (PowerShell) sin probar en Windows

- [x] v12.6: medidor de FPS para el aula (?fps o Mayús+F; FPS, p95, nivel, resolución). Comprobado que aparece en el Mode Aventura 3D con GPU de software; en el campus solo verificado por tipado

- [x] v12.7: el guión Moodle con las respuestas correctas solo lo ve el profesorado (sesión de /professor en el aula, o ?professor en el HTML único); nuevo /api/professor/sessio y scripts/test-guio.py. Las respuestas siguen dentro del código JS del juego: oculto en la interfaz, no cifrado

- [x] v12.8 sonido: revisados los 15 efectos del manifiesto (todos existen y se usan). Añadido el crepitar de fuego (fire_loop) en el campus mientras haya fuegos sin apagar (antes solo sonaba en el modo de 15 niveles). Solo verificado por tipado

- [x] v12.9: la Aventura 3D del campus no tenía entrada visible (solo se llegaba desde la Azotea del modo de 15 niveles; ya era así en v12.1). Añadidos «Aventura 3D · Campus» en el menú y una tarjeta en Inici; el campus ya solo salta a la Azotea si se llega desde el final del Torn de guàrdia. Probado en ejecución: menú de plantas y planta 1 sin errores de consola, con el medidor de FPS. La luz de alarma y el crepitar de fuego del campus siguen sin verse en una misión de fuego concreta. Corregido el 403 de /api/professor/sessio (ahora 200 con professor:false)

- [x] v12.10: la tarjeta «Aventura 3D · Campus» de Inici ahora muestra su imagen (card_campus_tower, antes importada pero sin usar) y el campus tiene pantalla de carga con las 4 fases (motor, escenario, personaje, primer fotograma) como el Torn de guàrdia. Probado en ejecución con GPU de software: carga visible, menú de plantas sin errores de consola. tsc, build y build:single correctos

## Por hacer
### Antes de presentar
- [ ] Comprobar a mano el audio al cambiar de pestaña, y la proyección en el proyector real
- [ ] Probar los .bat en Windows (sobre todo ABRIR_PUERTO.bat y un PC de alumno real)
- [ ] Partida con alguien que no conozca el juego y cronometrar (objetivo 6-7 min)
- [ ] Contrastar contenidos con el Repte 3 y las píndoles A, B, C (adjuntarlos)
- [ ] Confirmar con el profesor: auditorías «<50» o «hasta 50», SPP 250-500, torniquete (C2) y B2

### Calidad del juego
- [ ] Gráficos 3D, personajes, escenarios, iluminación y efectos
- [ ] Animaciones y sonido
- [ ] Misiones, progresión y recompensas
- [ ] Medir FPS (con ?fps) y sonido en los ordenadores del aula

### Revisión técnica
- [x] Auditoría estática de Aventura3DCampus.tsx y ModeAventura3D.tsx (AUDITORIA.md, séptima ronda); probados en ejecución con GPU de software
- [x] Recorridos en ejecución los 15 niveles (7 plantas) y la Azotea: escena visible, movimiento sin errores de consola (GPU de software, sin partida completa)

## Limitaciones conocidas
- Las puntuaciones se calculan en el navegador y se pueden falsificar
- HTTP sin cifrar salvo que se cree el certificado (CREAR_CERTIFICADO.bat); con certificado propio el navegador avisa una vez

## R59 — NPC 3D `npc_operaria.glb`
- GLB adjunt (`salida_optimizada.glb`) = full de turnaround: 5 vistes de la mateixa operària fusionades en una malla, sense esquelet/animacions. S'ha extret la vista frontal (`scripts/extract-npc-operaria.mjs`) → `public/assets/models/npc_operaria.glb` (~9,8k tris, WebP + quantització).
- Integrat com a prop `npc_operaria` (manifest) que substitueix els `model: 'npc'` del Mode Aventura 3D (`modeAventura.shared.tsx`), amb fallback procedural si falta el fitxer. `prepareModel` fa ombres, escala (1,55 m) i peus a Y=0.
- Pendent: provar al navegador (aspecte/escala dels NPC, incl. `lay`/`bu` que són víctimes); el campus no té NPC propis. Per a un personatge jugable caldria un GLB amb esquelet.

## R60 — .bat unificados
- `ABRIR_PUERTO.bat` y `CREAR_CERTIFICADO.bat` eliminados: `ARRANCAR_SERVIDOR.bat` (y `ARRANCAR_APP.bat`, que lo llama) abre solo el puerto %PORT% en el Firewall (UAC solo para `netsh`, una vez) y crea/renueva el certificado HTTPS (`scripts/crear-certificado.ps1 -SoloSiHaceFalta`, se regenera si cambia la IP; `HTTPS=0` lo desactiva). Si algo falla avisa y sigue en HTTP.
- Pendiente: probar en Windows (UAC, regla de Firewall, certificado).
