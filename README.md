# Amb la prevenció no s'hi juga! · TecnoRepara PRL

Joc educatiu en català sobre emergències, primers auxilis i gestió de la prevenció (RA2). React 19 + Vite + three.js.

## Instal·lar i executar
- **Aula (producció, Windows): `INSTALAR_AULA.bat` una vegada i `INICIAR_AULA.bat` cada classe.** Guia completa, seguretat, còpies i diagnòstic: **`README_PRODUCCION.md`**. Què s'ha implementat i verificat: `INFORME_IMPLEMENTACION_AULA.md`.
- Sense servidor: obre `dist-single/index.html` (o genera'l amb `npm run build:single`).
- Desenvolupament: `npm run dev` (només el joc) o, per provar el servidor d'aula sense certificat: `NODE_ENV=development ALLOW_INSECURE_HTTP=1 node server.mjs`.

## Motor gràfic (WebGPU)
Les tres escenes 3D comparteixen `src/engine/MaxGraphicsEngine.ts`:
- `createGameRenderer()` crea un `WebGPURenderer`; si el navegador no té WebGPU usa automàticament el backend WebGL2 (mateix codi).
- `createMaxPipeline()` és el postprocés en TSL: AO (GTAO) + bloom + gradació, per nivells Estàndard / Alt / Ultra.
- Els efectes (flames, fum, arc elèctric, feixos, cel) són materials TSL a `src/utils/threeVisuals.ts`.
- En desenvolupament, `?forcefx` força el pipeline complet encara que la GPU sigui de programari.

## A l’aula
Servidor únic (Node ≥ 22.13) amb **HTTPS obligatori en producció**, dades a **SQLite** (`dades-aula/aula.sqlite`), sessions amb galeta HttpOnly, còpia diària automàtica i capacitat per a **25 comptes** (variable `MAX_STUDENTS`). Els comptes nous demanen un codi de 6 caràcters o més (els antics de 4 continuen valent) i cada equip pot crear-ne 10 cada 10 minuts (`MAX_ALTES`).
Si el mateix compte es fa servir en dos equips, preval el primer que desa; l’altre recarrega aquella versió i els seus canvis no enviats es descarten.
La clau del professorat ja no surt a la consola: es defineix amb `CLAVE_PROFESOR.bat` (o `INSTALAR_AULA.bat`) i només es desa com a hash.
El rànquing és **lúdic i orientatiu**: la puntuació la calcula el navegador de l'alumne.

## Perfils gràfics
Rendiment (`standard`), Equilibrat (`high`) i Alt (`ultra`). Per defecte, **Auto**: un benchmark curt de la GPU (una sola vegada per equip) tria el perfil, i el governor de FPS el baixa si cal (mai el torna a pujar). El botó de motor 3D cicla Auto → Alt → Equilibrat → Rendiment i recorda l'elecció (`src/engine/gfxProfile.ts`).

## Mesurar el rendiment a l'aula
Afegeix `?fps` a l'adreça (o prem Maj+F dins del joc 3D) i apareix a baix a la dreta: FPS, temps de fotograma mitjà, p95 (el 5 % pitjor), nivell gràfic i resolució. Verd ≥ 50 FPS, groc ≥ 30, vermell < 30. Maj+F l'amaga i ho recorda. Recomanat: deixa jugar un minut a cada equip i anota la lectura.

## Comprovar
`npm test`

Proves de navegador: `pip install playwright`, `npm i --no-save axe-core`, `npm run test:e2e`.

## Si els altres ordinadors de la xarxa no hi entren
Vegeu la secció «Diagnòstic» de `README_PRODUCCION.md` (tallafoc, adreça `https://IP:3000`, certificat de l'aula, aïllament de clients de la xarxa, port ocupat, IP canviada).
Alternativa sense servidor: l'HTML únic (`dist-single/index.html`) es pot passar per Moodle o USB; no desa el progrés a l'aula.
