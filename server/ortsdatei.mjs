// Holt die aktuelle Ortsdatei (DB-IP City Lite, CC BY 4.0, rund 60 MB). Einmal im Monat genügt. Läuft der Shop noch, ihn vorher beenden.
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { pipeline } from 'node:stream/promises'; import { Readable } from 'node:stream';
const DATEN = process.env.ALVIA_DATEN ? path.resolve(process.env.ALVIA_DATEN) : path.join(import.meta.dirname, '../data'), ziel = path.join(DATEN, 'stadt.mmdb'); fs.mkdirSync(DATEN, { recursive: true });
const heute = new Date(); let da = false;
for (let i = 0; i < 2 && !da; i++) {
  const d = new Date(heute.getFullYear(), heute.getMonth() - i, 1), m = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  try { const r = await fetch(`https://download.db-ip.com/free/dbip-city-lite-${m}.mmdb.gz`); if (!r.ok) continue; await pipeline(Readable.fromWeb(r.body), zlib.createGunzip(), fs.createWriteStream(ziel + '.neu')); fs.renameSync(ziel + '.neu', ziel); console.log(`Ortsdatei ${m} geladen.`); da = true; }
  catch (e) { fs.rmSync(ziel + '.neu', { force: true }); console.error(`Ortsdatei ${m}: ${e.message}`); }
}
if (!da) { console.error('Ortsdatei nicht erreichbar. Später nochmals: node server/ortsdatei.mjs'); process.exitCode = 1; }
