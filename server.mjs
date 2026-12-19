// Servidor d'aula (un únic procés Node): serveix dist/, l'API d'alumnat i el panell del professorat. Dades a SQLite.
// Entrada fina: la lògica és a server/*.mjs. Configuració: variables d'entorn o .env.aula (vegeu README_PRODUCCION.md).
import { createServer as createHttp } from 'node:http';
import { createServer as createHttps } from 'node:https';
import { mkdirSync, existsSync, writeFileSync, unlinkSync } from 'node:fs';
import { livePid } from './server/pid.mjs';
import { networkInterfaces } from 'node:os';
import { loadConfig, ConfigError, VERSION } from './server/config.mjs';
import { initLog, info, warn, error } from './server/log.mjs';
import { loadTls, inspectServedCertificate, TlsError } from './server/tls.mjs';
import { openDatabase, migrate, currentVersion } from './server/db.mjs';
import { createBackup, dailyBackupIfNeeded, listBackups } from './server/backup.mjs';
import { importLegacyJson } from './server/migrate-json.mjs';
import { createApp } from './server/app.mjs';

const die = (msg) => { console.error(`\n[ERROR] ${msg}\n`); process.exit(1); };

let cfg;
try { cfg = loadConfig(); } catch (e) { die(e instanceof ConfigError ? `Configuració no vàlida:\n${e.message}` : e.message); }
mkdirSync(cfg.dataDir, { recursive: true });
initLog(cfg.logDir, cfg.logRetentionDays);

// Un sol servidor per carpeta de dades
const running = livePid(cfg.pidFile);
if (running) die(`Ja hi ha un servidor d'aula en marxa (procés ${running}). Tanca'l amb DETENER_AULA.bat abans d'arrencar-ne un altre. Si estàs segur que no n'hi ha cap, esborra ${cfg.pidFile}.`);

let tls = null;
try { tls = loadTls(cfg); } catch (e) { die(e instanceof TlsError ? e.message : `TLS: ${e.message}`); }

let db;
const state = { schema: 0, certValidTo: null };
try {
  db = openDatabase(cfg.dbFile);
  const fresh = currentVersion(db) === 0;
  const applied = migrate(db, { beforeApply: (m) => { const b = createBackup(db, cfg.backupDir, `previa-migracio-${m.version}`); info(`Còpia prèvia a la migració ${m.version}: ${b.file}`); } });
  if (applied.length) info(`Migracions d'esquema aplicades: ${applied.join(', ')}${fresh ? ' (base nova)' : ''}`);
  state.schema = currentVersion(db);
  const imported = importLegacyJson(db, cfg, { warn, info });
  if (imported?.status === 'imported') info(`Migració de dades.json: ${imported.students} alumnes importats i comparats. El JSON original no s'ha tocat.`);
} catch (e) {
  error('No es pot preparar la base de dades', e);
  die(`No es pot preparar la base de dades. No s'ha perdut cap dada (dades.json no s'ha modificat).\n${e.message}`);
}

const app = createApp({ cfg, db, tlsOn: !!tls, state });
const server = tls ? createHttps(tls.options, app.handler) : createHttp(app.handler);
server.headersTimeout = 15000;
server.requestTimeout = 60000;

let shuttingDown = false;
function shutdown(reason, code = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  info(`Aturant el servidor (${reason})…`);
  clearInterval(timers.sweep); clearInterval(timers.backup); clearInterval(timers.stop);
  const finish = () => {
    try { db.exec('PRAGMA wal_checkpoint(TRUNCATE)'); db.close(); } catch (e) { error('Tancant la base', e); }
    for (const f of [cfg.pidFile, cfg.stopFile]) { try { unlinkSync(f); } catch { /* res */ } }
    info('Servidor aturat.');
    process.exit(code);
  };
  server.close(finish);
  setTimeout(() => server.closeAllConnections?.(), 3000).unref();
  setTimeout(finish, 6000).unref();
}
const timers = {
  sweep: setInterval(() => app.sweep(), 60000),
  backup: setInterval(() => { try { const b = dailyBackupIfNeeded(db, cfg.backupDir, cfg.backupRetentionDays); if (b) info(`Còpia diària feta: ${b.file}`); } catch (e) { error('Còpia diària', e); } }, 3600000),
  stop: setInterval(() => { if (existsSync(cfg.stopFile)) shutdown('ordre de DETENER_AULA.bat'); }, 2000),
};
for (const t of Object.values(timers)) t.unref();
process.on('SIGINT', () => shutdown('Ctrl+C'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('uncaughtException', (e) => error('Excepció no capturada (el servidor continua)', e));
process.on('unhandledRejection', (e) => error('Promesa rebutjada (el servidor continua)', e));

server.on('error', (e) => {
  if (e.code === 'EADDRINUSE') die(`El port ${cfg.port} ja està en ús (potser hi ha una altra còpia del servidor oberta). Tanca-la amb DETENER_AULA.bat o arrenca amb un altre port: set PORT=3001`);
  if (e.code === 'EACCES') die(`No es pot obrir el port ${cfg.port} (permís denegat). Prova amb un altre port: set PORT=3001`);
  die(e.message);
});

server.listen(cfg.port, cfg.host, async () => {
  try { writeFileSync(cfg.pidFile, String(process.pid)); } catch (e) { warn(`No s'ha pogut escriure ${cfg.pidFile}: ${e.message}`); }
  try { const b = dailyBackupIfNeeded(db, cfg.backupDir, cfg.backupRetentionDays); if (b) info(`Còpia diària feta: ${b.file}`); } catch (e) { error('Còpia diària', e); }

  // Adreces de xarxa: les targetes virtuals (VirtualBox, WSL, Hyper-V, VPN, Docker) acostumen a anar al davant i no serveixen a l'alumnat
  const virtual = /virtual|vmware|vbox|hyper-v|vethernet|wsl|docker|vpn|tap|tun|loopback|bluetooth|npcap/i;
  const addrs = Object.entries(networkInterfaces()).flatMap(([name, l]) => (l || []).filter((i) => i.family === 'IPv4' && !i.internal).map((i) => ({ name, ip: i.address })))
    .map((a) => ({ ...a, virt: virtual.test(a.name) || a.ip.startsWith('169.254.') })).sort((a, b) => Number(a.virt) - Number(b.virt));
  const scheme = tls ? 'https' : 'http';

  let certNote = '';
  if (tls) {
    const c = await inspectServedCertificate(cfg.port);
    if (c.error) { error(`No s'ha pogut comprovar el certificat servit: ${c.error}`); shutdown('certificat il·legible', 1); return; }
    state.certValidTo = c.validTo;
    if (c.validTo && c.validTo.getTime() < Date.now()) { error(`El certificat HTTPS va caducar el ${c.validTo.toLocaleDateString('ca-ES')}. Executa INSTALAR_AULA.bat per renovar-lo.`); die('Certificat HTTPS caducat: en producció el servidor no arrenca.'); }
    if (c.validFrom && c.validFrom.getTime() > Date.now() + 86400000) warn('El certificat encara no és vàlid (data d\'inici futura): revisa l\'hora de l\'ordinador.');
    if (c.validTo && c.validTo.getTime() - Date.now() < 30 * 86400000) warn(`El certificat caduca aviat (${c.validTo.toLocaleDateString('ca-ES')}).`);
    const missing = addrs.filter((a) => !a.virt && !c.san.includes(`IP Address:${a.ip}`));
    if (c.san && missing.length) warn(`El certificat no inclou la IP ${missing.map((a) => a.ip).join(', ')} (la IP ha canviat?). Els navegadors avisaran. Executa INSTALAR_AULA.bat per regenerar-lo.`);
    certNote = c.validTo ? ` (certificat vàlid fins al ${c.validTo.toLocaleDateString('ca-ES')})` : '';
  }
  const last = listBackups(cfg.backupDir)[0];
  const hasTeacher = !!db.prepare('SELECT 1 FROM teacher_accounts LIMIT 1').get();

  console.log(`\nServidor d'aula ${VERSION} en marxa${tls ? ` (HTTPS${certNote})` : ' (HTTP SENSE XIFRAR: només desenvolupament)'}. No tanquis aquesta finestra.\n`);
  console.log(`Adreça per a l'alumnat (escriu-la sencera, amb ${scheme}:// i el port):`);
  addrs.forEach((a) => console.log(`  ${scheme}://${a.ip}:${cfg.port}${a.virt ? '   (targeta virtual: probablement no serveix)' : ''}   [${a.name}]`));
  if (!addrs.length) console.log("  No s'ha trobat cap xarxa activa: connecta aquest ordinador al cable o al wifi de l'aula.");
  console.log(`\nPanell del professorat: ${scheme}://localhost:${cfg.port}/professor`);
  console.log(`Base de dades: ${cfg.dbFile}   (esquema v${state.schema}, màxim ${cfg.maxStudents} comptes)`);
  console.log(`Darrera còpia: ${last ? last.name : 'cap'}   ·   Dades i còpies: ${cfg.dataDir}`);
  if (!hasTeacher) console.log('\n[AVÍS] Encara no hi ha clau de professorat: el panell no es pot obrir. Atura el servidor i executa CLAVE_PROFESOR.bat.');
  console.log(`\nSi els altres ordinadors no hi entren: comprova que són a la mateixa xarxa sense aïllament de clients i que el tallafocs permet el port ${cfg.port} (INSTALAR_AULA.bat el configura).`);
  if (tls) console.log('Cada portàtil ha de confiar en el certificat d\'aula (certs\\aula-ca.cer) una sola vegada; vegeu README_PRODUCCION.md.\n');
  info(`Servidor iniciat: ${scheme}, port ${cfg.port}, esquema v${state.schema}, versió ${VERSION}`);
});
