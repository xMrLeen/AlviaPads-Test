// Datenbank (SQLite, in Node eingebaut). Eine Datei: data/alvia.db. Preise in ganzen Rappen.
import { DatabaseSync } from 'node:sqlite'; import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto';
export const WURZEL = path.join(import.meta.dirname, '..');
export const DATEN = process.env.ALVIA_DATEN ? path.resolve(process.env.ALVIA_DATEN) : path.join(WURZEL, 'data');
fs.mkdirSync(path.join(DATEN, 'bilder'), { recursive: true });
export const db = new DatabaseSync(path.join(DATEN, 'alvia.db'));
db.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=4000;
CREATE TABLE IF NOT EXISTS einstellung(k TEXT PRIMARY KEY, v TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS produkt(id INTEGER PRIMARY KEY, slug TEXT UNIQUE NOT NULL, art TEXT NOT NULL DEFAULT 'pad', name_de TEXT NOT NULL, name_en TEXT NOT NULL, text_de TEXT NOT NULL DEFAULT '', text_en TEXT NOT NULL DEFAULT '', preis INTEGER NOT NULL CHECK(preis>=0), bestand INTEGER NOT NULL DEFAULT 0 CHECK(bestand>=0), warnung INTEGER NOT NULL DEFAULT 3, aktiv INTEGER NOT NULL DEFAULT 1, bild TEXT NOT NULL DEFAULT '', modell INTEGER NOT NULL DEFAULT 0, sort INTEGER NOT NULL DEFAULT 0, geloescht INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS lager(id INTEGER PRIMARY KEY, zeit INTEGER NOT NULL, produkt INTEGER NOT NULL REFERENCES produkt(id), aenderung INTEGER NOT NULL, danach INTEGER NOT NULL, grund TEXT NOT NULL, bestellung INTEGER, wer TEXT NOT NULL DEFAULT '');
CREATE TABLE IF NOT EXISTS bestellung(id INTEGER PRIMARY KEY, nummer TEXT UNIQUE NOT NULL, token TEXT UNIQUE NOT NULL, status TEXT NOT NULL, sprache TEXT NOT NULL, email TEXT NOT NULL, name TEXT NOT NULL, strasse TEXT NOT NULL, plz TEXT NOT NULL, ort TEXT NOT NULL, land TEXT NOT NULL, telefon TEXT NOT NULL DEFAULT '', bemerkung TEXT NOT NULL DEFAULT '', positionen TEXT NOT NULL, versand INTEGER NOT NULL, total INTEGER NOT NULL, zahlart TEXT NOT NULL, test INTEGER NOT NULL DEFAULT 0, stripe TEXT, bezahlt INTEGER, versendet INTEGER, sendung TEXT NOT NULL DEFAULT '', notiz TEXT NOT NULL DEFAULT '', rueckzahlung INTEGER, erstellt INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS l_best ON lager(bestellung);
CREATE INDEX IF NOT EXISTS b_status ON bestellung(status, erstellt);
CREATE TABLE IF NOT EXISTS besuch(id INTEGER PRIMARY KEY, zeit INTEGER NOT NULL, besucher TEXT, land TEXT, region TEXT, ort TEXT, lat REAL, lon REAL, seite TEXT NOT NULL, herkunft TEXT, sprache TEXT, geraet TEXT);
CREATE INDEX IF NOT EXISTS v_zeit ON besuch(zeit);
CREATE TABLE IF NOT EXISTS protokoll(id INTEGER PRIMARY KEY, zeit INTEGER NOT NULL, art TEXT NOT NULL, wer TEXT NOT NULL, text TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS mail(id INTEGER PRIMARY KEY, zeit INTEGER NOT NULL, an TEXT NOT NULL, betreff TEXT NOT NULL, text TEXT NOT NULL, html TEXT NOT NULL DEFAULT '', antwort TEXT NOT NULL DEFAULT '', status TEXT NOT NULL, fehler TEXT NOT NULL DEFAULT '', art TEXT NOT NULL DEFAULT '');
CREATE TABLE IF NOT EXISTS admin(id INTEGER PRIMARY KEY CHECK(id=1), email TEXT NOT NULL, salz TEXT NOT NULL, hash TEXT NOT NULL, seit INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS sitzung(id TEXT PRIMARY KEY, erstellt INTEGER NOT NULL, bis INTEGER NOT NULL, zuletzt INTEGER NOT NULL DEFAULT 0, geraet TEXT NOT NULL DEFAULT '');`);
const S = new Map(); const st = q => S.get(q) || S.set(q, db.prepare(q)).get(q);
export const eins = (q, ...a) => st(q).get(...a), alle = (q, ...a) => st(q).all(...a), tu = (q, ...a) => st(q).run(...a);
let tief = 0; export function zusammen(fn) { if (tief) return fn(); db.exec('BEGIN IMMEDIATE'); tief = 1; try { const r = fn(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; } finally { tief = 0; } }
export const jetzt = () => Date.now();
export const protokoll = (art, wer, text) => tu('INSERT INTO protokoll(zeit,art,wer,text) VALUES(?,?,?,?)', jetzt(), art, wer, String(text).slice(0, 600));

// Geheimes (Mail-Passwort, Stripe) liegt verschluesselt in der Datenbank, der Schluessel daneben in einer eigenen Datei.
const SF = path.join(DATEN, 'geheim.key'); if (!fs.existsSync(SF)) fs.writeFileSync(SF, crypto.randomBytes(32).toString('hex'), { mode: 0o600 });
const KEY = Buffer.from(fs.readFileSync(SF, 'utf8').trim(), 'hex');
export const zu = t => { if (!t) return ''; const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', KEY, iv), d = Buffer.concat([c.update(t, 'utf8'), c.final()]); return [iv, c.getAuthTag(), d].map(b => b.toString('base64')).join('.'); };
export const auf = t => { try { const [iv, tag, d] = t.split('.').map(x => Buffer.from(x, 'base64')), c = crypto.createDecipheriv('aes-256-gcm', KEY, iv); c.setAuthTag(tag); return Buffer.concat([c.update(d), c.final()]).toString('utf8'); } catch { return ''; } };

const STANDARD = {
  shop: { offen: true, test: true, versand: 1500, gratisAb: null, laender: ['CH'], maxMenge: 5, bestandZeigen: true, lieferzeit_de: '', lieferzeit_en: '' },
  firma: { name: 'Alvia Pads', strasse: '', plz: '', ort: '', land: 'Schweiz', uid: '', telefon: '', email: 'alviapads@gmail.com' },
  // Leere Mailtexte heissen: Vorlage aus mail.mjs verwenden
  mail: { host: 'smtp.gmail.com', port: 465, user: 'alviapads@gmail.com', pass: '', absender: 'Alvia Pads', antwort: '', an: '', neu: true, bestaetigung: true, versandt: true, warnung: true, gruss_de: '', gruss_en: '', best_betreff_de: '', best_betreff_en: '', best_text_de: '', best_text_en: '', vers_betreff_de: '', vers_betreff_en: '', vers_text_de: '', vers_text_en: '' },
  zahlung: { karte: true, twint: true, secret: '', webhook: '' },
  statistik: { an: true, tage: 400 }
};
export function lies(k) { const r = eins('SELECT v FROM einstellung WHERE k=?', k); return { ...STANDARD[k], ...(r ? JSON.parse(r.v) : {}) }; }
export function setze(k, v) { const n = { ...lies(k), ...v }; tu('INSERT INTO einstellung(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v', k, JSON.stringify(n)); return n; }

// Das eine Produkt. Der Startbestand ist ein Platzhalter, bis jemand gezählt hat.
if (!eins('SELECT 1 FROM produkt')) zusammen(() => {
  const id = Number(tu("INSERT INTO produkt(slug,art,name_de,name_en,text_de,text_en,preis,bestand,bild,sort,modell) VALUES('cc01','pad','ALVIA Control CC01','ALVIA Control CC01',?,?,4495,10,'',0,1)", 'Mauspad aus Stoff, 500 × 500 × 4 mm, Moonnight Black. Vernähte Kante, rutschfeste Unterseite.', 'Cloth mousepad, 500 × 500 × 4 mm, Moonnight Black. Stitched edges, anti-slip base.').lastInsertRowid);
  tu("INSERT INTO lager(zeit,produkt,aenderung,danach,grund,wer) VALUES(?,?,10,10,'Startwert, bitte zählen und anpassen','System')", jetzt(), id);
});
