# Prova de càrrega — 2026-12-19T20:14:18.687Z
Entorn: Intel(R) Xeon(R) Processor @ 2.10GHz × 1, 3.9 GB RAM, linux 6.18.44-fc-v3140, Node v22.24.0
Paràmetres: 20 alumnes virtuals, 4 min, desat cada 3 s, panell+CSV cada 10 s, 63 fitxers estàtics per alumne, reinici del servidor (kill -9) al 40 %.
Mode: loopback en un sol ordinador (no inclou Wi-Fi ni GPU de cap portàtil).

| Operació | Peticions | p50 ms | p95 ms | p99 ms | màx ms |
|---|---|---|---|---|---|
| assets | 1260 | 6.7 | 90.1 | 218.3 | 395.7 |
| login | 20 | 360.8 | 532.0 | 532.0 | 532.0 |
| save | 1566 | 2.8 | 6.0 | 11.8 | 40.7 |
| panel | 24 | 3.7 | 8.5 | 16.6 | 16.6 |
| csv | 24 | 2.7 | 6.8 | 10.1 | 10.1 |

Errors de xarxa fora del reinici: 0 · errors HTTP: 0 · errors durant la finestra de reinici (esperats): 20
Servidor: CPU mitjana 1.6 % d'un nucli, pic 44.5 % · RAM pic 157 MB · base de dades 408 KB
Alumnes amb desat confirmat: 20/20 · confirmats perduts: 0 · files al CSV final: 20
**Resultat: CORRECTE**
