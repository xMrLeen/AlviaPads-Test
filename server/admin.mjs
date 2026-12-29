// Schnittstelle des Admin-Bereichs (/api/admin/…). Ein Konto, Sitzung per Cookie (in der Datenbank steht nur der Hash), jede Änderung im Protokoll.
import crypto from 'node:crypto'; import { promisify } from 'node:util'; import fs from 'node:fs'; import path from 'node:path';
import { eins, alle, tu, zusammen, jetzt, lies, setze, zu, auf, protokoll, DATEN, WURZEL } from './db.mjs';
import * as geo from './geo.mjs'; import * as B from './bestellung.mjs'; import * as stripe from './stripe.mjs'; import * as M from './mail.mjs';
import { antwort, json, kekse, keks, bremse, bremseLos, ip, basis, roh } from './server.mjs';
import { landName, chf } from './i18n.mjs'; import { beispiel } from './beispiel.mjs'; import { zeitraum, quellen, mitNamen } from './statistik.mjs';

const scrypt = promisify(crypto.scrypt), F = B.Fehler, NAME = 'alvia_admin', DAUER = 12 * 3600e3;
const sha = t => crypto.createHash('sha256').update(t).digest('hex');
export const hash = async (pw, salz) => (await scrypt(String(pw).normalize('NFKC'), Buffer.from(salz, 'hex'), 64, { N: 65536, maxmem: 256 * 65536 * 8 })).toString('hex');
const sag = (code, status, text, feld) => Object.assign(new F(code, status, feld), { text });
const txt = (v, max, n, min = 0) => { v = String(v ?? '').trim(); if (v.length < min || v.length > max) throw sag('feld', 400, v.length > max ? `Höchstens ${max} Zeichen.` : 'Bitte dieses Feld ausfüllen.', n); return v; };
const zahl = (v, min, max, n) => { v = v === '' || v === null ? NaN : Number(v); if (!Number.isInteger(v) || v < min || v > max) throw sag('feld', 400, `Bitte eine ganze Zahl von ${min} bis ${max} eingeben.`, n); return v; };
const mailadresse = (v, n) => { if (!M.ADDRESS.test(v)) throw sag('feld', 400, 'Bitte eine gültige E-Mail-Adresse angeben.', n); return v; };
const passwort = (v, n) => { if (String(v || '').length < 10 || String(v).length > 200) throw sag('feld', 400, 'Das Passwort braucht mindestens 10 Zeichen.', n); return v; };
const zeigMail = m => ({ ...m, pass: !!auf(m.pass) });
const zeigZahlung = z => { const s = auf(z.secret); return { karte: z.karte, twint: z.twint, secret: s ? s.slice(0, 8) + '…' + s.slice(-4) : '', webhook: !!auf(z.webhook), modus: stripe.modus() }; };

function sitz(q) {
  const t = kekse(q)[NAME], s = t ? eins('SELECT rowid nr,* FROM sitzung WHERE id=? AND bis>?', sha(t), jetzt()) : null;
  if (s && jetzt() - s.zuletzt > 60e3) tu('UPDATE sitzung SET zuletzt=? WHERE id=?', jetzt(), s.id);
  return s;
}
async function anmelden(q) {
  const t = crypto.randomBytes(32).toString('base64url');
  tu('INSERT INTO sitzung(id,erstellt,bis,zuletzt,geraet) VALUES(?,?,?,?,?)', sha(t), jetzt(), jetzt() + DAUER, jetzt(), String(q.headers['user-agent'] || '').slice(0, 300));
  return { 'Set-Cookie': keks(q, NAME, t, DAUER / 864e5).replace('SameSite=Lax', 'SameSite=Strict') };
}

/** Bestand je Produkt. bestand = frei verkäuflich, regal = liegt wirklich da (frei + reserviert + bezahlt, aber noch nicht versendet). */
const summe = (status, test = '') => `(SELECT COALESCE(-SUM(l.aenderung),0) FROM lager l JOIN bestellung b ON b.id=l.bestellung WHERE l.produkt=p.id AND b.status IN(${status})${test})`;
const BESTAND = `SELECT p.*, ${summe("'offen'")} reserviert, ${summe("'bezahlt'")} zuVersenden, ${summe("'bezahlt','versendet'", ' AND b.test=0')} verkauft, ${summe("'bezahlt','versendet'", ' AND b.test=1')} verkauftTest, (SELECT COUNT(*) FROM lager l WHERE l.produkt=p.id AND l.bestellung IS NULL AND l.wer<>'System') gezaehlt FROM produkt p WHERE geloescht=0`;
const bestand = () => alle(`${BESTAND} ORDER BY sort,id`).map(p => ({ ...p, gezaehlt: !!p.gezaehlt, regal: p.bestand + p.reserviert + p.zuVersenden, vorschau: vorschaubild(p) }));
function vorschaubild(p) {
  if (!p.modell) return p.bild;
  try { const n = fs.readdirSync(path.join(WURZEL, 'public/bild')).filter(f => /^produkt-.*\.(webp|jpe?g|png)$/.test(f)); const f = n.find(x => /-k\.\w+$/.test(x)) || n[0]; return f ? '/bild/' + f : ''; } catch { return ''; }
}

const csv = (q, r, name, kopf, zeilen) => {
  const feld = v => { v = String(v ?? ''); if (/^[=+\-@\t\r]/.test(v) && !/^[+-]?\d+([.,]\d+)?$/.test(v)) v = "'" + v; return /[;"\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v; };
  return antwort(q, r, 200, '\ufeff' + [kopf, ...zeilen].map(z => z.map(feld).join(';')).join('\r\n') + '\r\n', 'text/csv; charset=utf-8', { 'Content-Disposition': `attachment; filename="alvia-${name}-${new Date().toLocaleDateString('sv')}.csv"` });
};
const zeit = t => t ? new Date(t).toLocaleString('sv') : '', franken = r => (r / 100).toFixed(2);
const STATUS = { offen: 'Wartet auf Zahlung', bezahlt: 'Zu versenden', versendet: 'Versendet', storniert: 'Storniert', erstattet: 'Zu erstatten' };

/** Zeilen einer Liste, neueste zuerst. vor = kleinste schon gezeigte Nummer, für «Ältere laden». */
const suchwort = u => '%' + (u.searchParams.get('suche') || '').replace(/[%_]/g, '').trim() + '%';
const SEITE = 100, vor = u => Number(u.searchParams.get('vor')) || Number.MAX_SAFE_INTEGER;
function protokollListe(u, max = SEITE) { const art = u.searchParams.get('art') || '', w = suchwort(u); return alle("SELECT * FROM protokoll WHERE (?='' OR art=?) AND (text LIKE ? OR wer LIKE ?) AND id<? ORDER BY id DESC LIMIT ?", art, art, w, w, vor(u), max); }
function lagerListe(u, max = SEITE) { const p = Number(u.searchParams.get('produkt')) || 0; return alle('SELECT l.*,p.name_de name FROM lager l JOIN produkt p ON p.id=l.produkt WHERE (?=0 OR l.produkt=?) AND l.id<? ORDER BY l.id DESC LIMIT ?', p, p, vor(u), max); }
function bestellListe(u, max = SEITE) { const st = u.searchParams.get('status') || '', w = suchwort(u); return alle("SELECT * FROM bestellung WHERE (?='' OR status=?) AND (nummer LIKE ? OR name LIKE ? OR email LIKE ? OR ort LIKE ?) AND id<? ORDER BY id DESC LIMIT ?", st, st, w, w, w, w, vor(u), max).map(({ token, ...b }) => ({ ...b, positionen: JSON.parse(b.positionen) })); }

export async function admin(q, r, p, u) {
  const gut = (o = { ok: true }, k) => antwort(q, r, 200, o, undefined, k), G = q.method === 'GET', a = eins('SELECT * FROM admin WHERE id=1');
  const lokal = geo.privat(ip(q)) && !q.headers['x-forwarded-for'] && /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(q.headers.host || '');

  // Konto
  if (p === 'konto' && G) { const s = sitz(q); return gut({ eingerichtet: !!a, angemeldet: !!(s && a), email: s && a ? a.email : '', einrichten: !a && lokal }); }
  if (p === 'einrichten' && !G) {
    if (a) throw sag('da', 409, 'Es gibt schon ein Konto.');
    if (!lokal) throw sag('lokal', 403, 'Das Konto lässt sich nur direkt am Computer des Shops anlegen (localhost).');
    const d = await json(q), e = mailadresse(txt(d.email, 160, 'email', 5), 'email'), salz = crypto.randomBytes(16).toString('hex'), h = await hash(passwort(d.passwort, 'passwort'), salz);
    if (!tu('INSERT OR IGNORE INTO admin(id,email,salz,hash,seit) VALUES(1,?,?,?,?)', e, salz, h, jetzt()).changes) throw sag('da', 409, 'Es gibt schon ein Konto.');
    protokoll('konto', e, 'Admin-Konto angelegt'); return gut({ ok: true }, await anmelden(q));
  }
  if (p === 'anmelden' && !G) {
    bremse('a' + ip(q), 8, 900e3); bremse('a*', 60, 900e3);
    const d = await json(q), h = await hash(d.passwort || '', a?.salz || '00'.repeat(16));
    const ok = a && crypto.timingSafeEqual(Buffer.from(h, 'hex'), Buffer.from(a.hash, 'hex')) && sha(String(d.email).trim().toLowerCase()) === sha(a.email.toLowerCase());
    if (!ok) { protokoll('konto', 'unbekannt', 'Anmeldung fehlgeschlagen'); throw sag('falsch', 401, 'E-Mail oder Passwort stimmt nicht.'); }
    bremseLos('a' + ip(q)); protokoll('konto', a.email, 'Angemeldet'); return gut({ ok: true }, await anmelden(q));
  }

  // Ab hier nur mit Anmeldung
  const s = sitz(q); if (!s || !a) throw sag('anmelden', 401, 'Bitte anmelden.');
  const wer = a.email, [bereich, id, tat] = p.split('/');
  if (p === 'abmelden' && !G) { tu('DELETE FROM sitzung WHERE id=?', s.id); protokoll('konto', wer, 'Abgemeldet'); return gut({ ok: true }, { 'Set-Cookie': keks(q, NAME, '', 0) }); }
  if (p === 'passwort' && !G) {
    bremse('p', 8, 900e3); const d = await json(q);
    if (await hash(d.alt || '', a.salz) !== a.hash) throw sag('feld', 400, 'Das jetzige Passwort stimmt nicht.', 'alt');
    const e = mailadresse(txt(d.email || a.email, 160, 'email', 5), 'email'); let { salz, hash: h } = a;
    if (d.neu) { passwort(d.neu, 'neu'); salz = crypto.randomBytes(16).toString('hex'); h = await hash(d.neu, salz); }
    tu('UPDATE admin SET email=?,salz=?,hash=? WHERE id=1', e, salz, h); if (d.neu) tu('DELETE FROM sitzung WHERE id<>?', s.id);
    protokoll('konto', e, [e !== a.email && 'E-Mail', d.neu && 'Passwort'].filter(Boolean).join(' und ') + ' des Kontos geändert'); return gut();
  }
  if (bereich === 'sitzungen') {
    if (G) return gut(alle('SELECT rowid nr,erstellt,zuletzt,bis,geraet FROM sitzung WHERE bis>? ORDER BY zuletzt DESC', jetzt()).map(x => ({ ...x, diese: x.nr === s.nr })));
    if (id === 'andere') { const n = tu('DELETE FROM sitzung WHERE id<>?', s.id).changes; protokoll('konto', wer, `${n} andere Geräte abgemeldet`); return gut({ n }); }
    if (q.method === 'DELETE' && id) { tu('DELETE FROM sitzung WHERE rowid=?', Number(id)); protokoll('konto', wer, 'Ein Gerät abgemeldet'); return gut(); }
  }

  if (p === 'uebersicht') {
    const t30 = jetzt() - 30 * 864e5, heute = +new Date().setHours(0, 0, 0, 0), BEZ = "status IN('bezahlt','versendet')";
    return gut({
      offen: eins("SELECT COUNT(*) n FROM bestellung WHERE status='bezahlt'").n, erstatten: eins("SELECT COUNT(*) n FROM bestellung WHERE status='erstattet' AND rueckzahlung IS NULL").n,
      umsatz30: eins(`SELECT COALESCE(SUM(total),0) s, COUNT(*) n FROM bestellung WHERE ${BEZ} AND bezahlt>? AND test=0`, t30), testzahl: eins('SELECT COUNT(*) n FROM bestellung WHERE test=1').n,
      besucheHeute: eins('SELECT COUNT(*) n FROM besuch WHERE zeit>=?', heute).n, besuche30: eins('SELECT COUNT(*) n FROM besuch WHERE zeit>?', t30).n,
      produkte: bestand(), bestellungen: alle('SELECT id,nummer,name,ort,land,total,status,rueckzahlung,test,erstellt FROM bestellung ORDER BY id DESC LIMIT 6'), protokoll: alle('SELECT * FROM protokoll ORDER BY id DESC LIMIT 8'),
      mail: { da: !!M.konto(), liegt: eins("SELECT COUNT(*) n FROM mail WHERE status IN('liegt','fehler')").n }, stripe: stripe.modus(), shop: lies('shop'), firma: lies('firma'), geo: geo.bereit()
    });
  }

  if (bereich === 'csv' && G) {
    if (id === 'bestellungen') return csv(q, r, 'bestellungen', ['Nummer', 'Datum', 'Stand', 'Test', 'Name', 'Strasse', 'PLZ', 'Ort', 'Land', 'E-Mail', 'Telefon', 'Artikel', 'Versand CHF', 'Total CHF', 'Zahlungsart', 'Bezahlt', 'Versendet', 'Sendungsnummer', 'Zurückgezahlt', 'Bemerkung'], bestellListe(u, -1).map(b => [b.nummer, zeit(b.erstellt), b.status === 'erstattet' && b.rueckzahlung ? 'Erstattet' : STATUS[b.status], b.test ? 'ja' : '', b.name, b.strasse, b.plz, b.ort, b.land, b.email, b.telefon, b.positionen.map(x => `${x.menge} × ${x.name_de}`).join(', '), franken(b.versand), franken(b.total), b.zahlart === 'twint' ? 'TWINT' : 'Karte', zeit(b.bezahlt), zeit(b.versendet), b.sendung, zeit(b.rueckzahlung), b.bemerkung]));
    if (id === 'protokoll') return csv(q, r, 'protokoll', ['Zeit', 'Bereich', 'Was', 'Wer'], protokollListe(u, -1).map(x => [zeit(x.zeit), x.art, x.text, x.wer]));
    if (id === 'lager') return csv(q, r, 'lager', ['Zeit', 'Produkt', 'Änderung', 'Stand danach', 'Grund', 'Wer'], lagerListe(u, -1).map(x => [zeit(x.zeit), x.name, x.aenderung, x.danach, x.grund, x.wer]));
  }

  if (bereich === 'bestellungen') {
    if (!id) return gut(bestellListe(u));
    const b = eins('SELECT * FROM bestellung WHERE id=?', Number(id)); if (!b) throw sag('nichts', 404, 'Diese Bestellung gibt es nicht.');
    if (G) return gut({ ...b, positionen: JSON.parse(b.positionen), landName: landName(b.land), lager: alle('SELECT l.*,p.name_de name FROM lager l JOIN produkt p ON p.id=l.produkt WHERE bestellung=? ORDER BY l.id', b.id) });
    const d = await json(q);
    if (tat === 'versenden') {
      const nr = txt(d.sendung, 60, 'sendung'); if (!tu("UPDATE bestellung SET status='versendet',versendet=?,sendung=? WHERE id=? AND status='bezahlt'", jetzt(), nr, b.id).changes) throw sag('status', 409, 'Nur bezahlte Bestellungen lassen sich versenden.');
      protokoll('bestellung', wer, `${b.nummer} versendet${nr ? ', Sendung ' + nr : ''}`); return gut({ mail: await M.mailVersandt({ ...b, sendung: nr }, basis(q)) || '' });
    }
    if (tat === 'bezahlt') { if (b.status !== 'offen') throw sag('status', 409, 'Diese Bestellung wartet nicht auf eine Zahlung.'); if (b.stripe) await stripe.closeGateway(b.stripe).catch(() => {}); B.bezahlt(b.id, basis(q), wer); return gut(); }
    if (tat === 'stornieren') {
      if (!['offen', 'bezahlt'].includes(b.status)) throw sag('status', 409, 'Diese Bestellung lässt sich nicht mehr stornieren.');
      if (b.status === 'offen' && b.stripe) { await stripe.closeGateway(b.stripe).catch(() => {}); if (await B.pruefe(b, basis(q)).catch(() => '') === 'bezahlt') throw sag('status', 409, 'Diese Bestellung wurde gerade bezahlt. Bitte die Seite neu laden.'); }
      B.storniere(b.id, wer, txt(d.grund, 200, 'grund'), b.bezahlt ? 'erstattet' : 'storniert'); return gut();
    }
    if (tat === 'rueckgabe') { if (b.status !== 'versendet') throw sag('status', 409, 'Nur versendete Bestellungen lassen sich zurücknehmen.'); B.storniere(b.id, wer, d.ware ? 'Rückgabe, Ware wieder an Lager' : 'Rückgabe, Ware nicht wieder an Lager', 'erstattet', d.ware === true); return gut(); }
    if (tat === 'erstattet') { if (!tu("UPDATE bestellung SET rueckzahlung=? WHERE id=? AND status='erstattet' AND rueckzahlung IS NULL", jetzt(), b.id).changes) throw sag('status', 409, 'Hier ist nichts zu erstatten.'); protokoll('bestellung', wer, `${b.nummer}: ${chf(b.total)} zurückgezahlt`); return gut(); }
    if (tat === 'notiz') { tu('UPDATE bestellung SET notiz=? WHERE id=?', txt(d.notiz, 2000, 'notiz'), b.id); return gut(); }
  }

  if (bereich === 'produkte') {
    if (G) return gut(bestand());
    const x = id ? eins(`${BESTAND} AND p.id=?`, Number(id)) : null; if (id && !x) throw sag('nichts', 404, 'Dieses Produkt gibt es nicht.');
    if (tat === 'lager') {
      // { aenderung: ±n } bucht dazu oder weg, { gezaehlt: n } setzt den Stand im Regal, { stand: n } setzt den frei verkäuflichen Stand
      const d = await json(q), fest = x.reserviert + x.zuVersenden, setzt = d.gezaehlt !== undefined || d.stand !== undefined; let ae;
      if (d.gezaehlt !== undefined) { const n = zahl(d.gezaehlt, 0, 99999, 'gezaehlt'); if (n < fest) throw sag('bestand', 409, `Das ist weniger als schon bestellt ist (${fest} Stück). Zuerst Bestellungen versenden oder stornieren.`, 'gezaehlt'); ae = n - fest - x.bestand; }
      else ae = d.stand !== undefined ? zahl(d.stand, 0, 99999, 'stand') - x.bestand : zahl(d.aenderung, -99999, 99999, 'aenderung');
      if (x.bestand + ae < 0) throw sag('bestand', 409, `So viele sind nicht da. Frei sind ${x.bestand} Stück.`, 'menge');
      const grund = txt(d.grund, 120, 'grund') || (setzt ? 'Gezählt' : ae > 0 ? 'Zugang' : 'Abgang');
      if (!ae && !setzt) return gut({ bestand: x.bestand, regal: x.bestand + fest });
      const n = B.lager(x.id, ae, grund, wer); protokoll('lager', wer, `${x.name_de}: ${ae > 0 ? '+' : ae < 0 ? '−' : '±'}${Math.abs(ae)}, jetzt ${n} frei (${grund})`); return gut({ bestand: n, regal: n + fest });
    }
    if (tat === 'bild') {
      const art = { 'image/webp': '.webp', 'image/jpeg': '.jpg', 'image/png': '.png' }[q.headers['content-type']]; if (!art) throw sag('bild', 415, 'Bitte ein Bild als JPG, PNG oder WebP wählen.');
      const b = await roh(q, 8e6), n = `p${x.id}-${crypto.randomBytes(4).toString('hex')}${art}`, echt = { '.jpg': b.subarray(0, 2).equals(Buffer.from([255, 216])), '.png': b.subarray(1, 4).toString() === 'PNG', '.webp': b.subarray(8, 12).toString() === 'WEBP' }[art];
      if (!echt) throw sag('bild', 400, 'Diese Datei ist kein lesbares Bild.');
      fs.writeFileSync(path.join(DATEN, 'bilder', n), b); if (/^\/bilder\/p\d+-[0-9a-f]{8}\.\w+$/.test(x.bild)) fs.rmSync(path.join(DATEN, x.bild), { force: true });
      tu('UPDATE produkt SET bild=? WHERE id=?', '/bilder/' + n, x.id); protokoll('produkt', wer, `${x.name_de}: Bild geändert`); return gut({ bild: '/bilder/' + n });
    }
    if (q.method === 'DELETE') { if (x.modell) throw sag('produkt', 409, 'Das Hauptprodukt trägt die Startseite. Es lässt sich ausblenden, aber nicht entfernen.'); tu("UPDATE produkt SET geloescht=1, slug=slug||'-geloescht-'||id WHERE id=?", x.id); protokoll('produkt', wer, `${x.name_de} entfernt`); return gut(); }
    const d = await json(q), de = txt(d.name_de, 80, 'name_de', 2), w = [de, txt(d.name_en, 80, 'name_en') || de, txt(d.text_de, 600, 'text_de'), txt(d.text_en, 600, 'text_en'), zahl(d.preis, 0, 10000000, 'preis'), zahl(d.warnung ?? 3, 0, 9999, 'warnung'), d.aktiv === false || d.aktiv === 0 ? 0 : 1];
    if (x) {
      tu('UPDATE produkt SET name_de=?,name_en=?,text_de=?,text_en=?,preis=?,warnung=?,aktiv=? WHERE id=?', ...w, x.id);
      const was = [x.preis !== w[4] && `Preis ${chf(x.preis)} → ${chf(w[4])}`, x.aktiv !== w[6] && (w[6] ? 'wieder sichtbar' : 'ausgeblendet'), x.name_de !== de && `heisst jetzt ${de}`, x.warnung !== w[5] && `warnt ab ${w[5]} Stück`].filter(Boolean).join(', ');
      protokoll('produkt', wer, `${x.name_de}: ${was || 'Angaben geändert'}`); return gut();
    }
    const grund = w[1].toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'produkt'; let slug = grund, i = 2; while (eins('SELECT 1 FROM produkt WHERE slug=?', slug)) slug = `${grund}-${i++}`;
    const nid = zusammen(() => { const n = Number(tu("INSERT INTO produkt(name_de,name_en,text_de,text_en,preis,warnung,aktiv,slug,art,sort) VALUES(?,?,?,?,?,?,?,?,'pad',?)", ...w, slug, eins('SELECT COALESCE(MAX(sort),0)+1 n FROM produkt').n).lastInsertRowid), b = zahl(d.bestand || 0, 0, 99999, 'bestand'); B.lager(n, b, 'Anfangsbestand', wer); return n; });
    protokoll('produkt', wer, `${de} angelegt`); return gut({ id: nid, slug });
  }
  if (p === 'lager' && G) return gut(lagerListe(u));
  if (p === 'protokoll' && G) return gut(protokollListe(u));

  if (p === 'besucher' && G) {
    const tage = Math.min(400, Math.max(1, Number(u.searchParams.get('tage')) || 30)); if (u.searchParams.get('beispiel') === '1') return gut(beispiel(tage));
    const z = zeitraum(tage), nach = (feld, wo = '') => alle(`SELECT ${feld} k, COUNT(*) n FROM besuch WHERE zeit>=? ${wo} GROUP BY k ORDER BY n DESC LIMIT 200`, z.seit), T = new Map(alle(`SELECT strftime('${z.sql}', zeit/1000, 'unixepoch','localtime') t, COUNT(*) n FROM besuch WHERE zeit>=? GROUP BY t`, z.seit).map(x => [x.t, x.n]));
    return gut({
      beispiel: false, geo: geo.bereit(), takt: z.takt, tage: z.liste.map(x => ({ ...x, n: T.get(x.t) || 0 })), jetzt: eins('SELECT COUNT(*) n FROM besuch WHERE zeit>?', jetzt() - 18e5).n,
      gesamt: eins('SELECT COUNT(*) n, COUNT(DISTINCT besucher) b, COALESCE(SUM(besucher IS NULL),0) ohne, COALESCE(SUM(land IS NULL),0) unbekannt FROM besuch WHERE zeit>=?', z.seit),
      laender: mitNamen(alle('SELECT land, COUNT(*) n, COUNT(DISTINCT besucher) b, SUM(ort IS NULL) ohneOrt FROM besuch WHERE zeit>=? AND land IS NOT NULL GROUP BY land ORDER BY n DESC', z.seit)),
      orte: alle('SELECT land,region,ort,AVG(lat) lat,AVG(lon) lon,COUNT(*) n,COUNT(DISTINCT besucher) b,MAX(zeit) zuletzt FROM besuch WHERE zeit>=? AND ort IS NOT NULL AND lat IS NOT NULL GROUP BY land,region,ort ORDER BY n DESC LIMIT 3000', z.seit),
      seiten: nach('seite').slice(0, 12), herkunft: quellen(nach('herkunft', "AND herkunft<>'intern'")), geraete: nach('geraet'), sprachen: nach('sprache')
    });
  }

  if (bereich === 'mails') {
    if (!id) return gut(alle('SELECT id,zeit,an,betreff,status,fehler,art FROM mail ORDER BY id DESC LIMIT 200'));
    if (G) { const m = eins('SELECT * FROM mail WHERE id=?', Number(id)); if (!m) throw sag('nichts', 404, 'Diese Mail gibt es nicht.'); return gut(m); }
    if (tat === 'nochmal') return gut({ status: await M.nochmal(Number(id)) });
    if (id === 'alle') { let n = 0; if (!M.konto()) throw sag('konto', 400, 'Zuerst ein Mailkonto einrichten.'); for (const m of alle("SELECT id FROM mail WHERE status IN('liegt','fehler') ORDER BY id LIMIT 50")) if (await M.nochmal(m.id) === 'gesendet') n++; return gut({ n }); }
  }

  if (p === 'einstellungen' && G) return gut({ shop: lies('shop'), firma: lies('firma'), mail: zeigMail(lies('mail')), vorlagen: M.VORLAGEN, zahlung: zeigZahlung(lies('zahlung')), statistik: lies('statistik'), geo: geo.bereit(), testzahl: eins('SELECT COUNT(*) n FROM bestellung WHERE test=1').n, webhook: basis(q) + '/api/stripe/webhook', alleLaender: ['CH', 'LI', 'DE', 'AT', 'FR', 'IT', 'NL', 'BE', 'LU', 'DK', 'SE', 'NO', 'FI', 'ES', 'PT', 'GB', 'IE', 'PL', 'CZ', 'US', 'CA'].map(k => [k, landName(k)]) });
  if (bereich === 'einstellungen' && !G) return gut(await einstellen(id, await json(q), wer, basis(q)));
  throw sag('nichts', 404, 'Das gibt es nicht.');
}

const J = v => v === true;
const mailtexte = d => Object.fromEntries(Object.keys(M.VORLAGEN).map(k => { const v = txt(d[k], k.includes('betreff') ? 150 : 1500, k).replace(/\r\n/g, '\n'); return [k, v === M.VORLAGEN[k] ? '' : k.includes('betreff') ? v.replace(/\s+/g, ' ') : v]; }));
async function einstellen(id, d, wer, adresse) {
  if (id === 'mailvorschau') return M.vorschau(d.art === 'vers' ? 'vers' : 'best', d.sprache === 'en' ? 'en' : 'de', mailtexte(d), adresse);
  if (id === 'mailtest') {
    const m = lies('mail'), k = M.konto(m); if (!k) throw sag('konto', 400, 'Zuerst Server, Adresse und Passwort speichern.');
    const an = mailadresse(txt(d.an || m.an || m.user, 160, 'an', 5), 'an');
    try { await M.sende(k, { to: an, subject: 'Testmail vom ALVIA Shop', text: 'Wenn du das liest, funktioniert der Mailversand.' }); } catch (e) { protokoll('fehler', wer, `Testmail: ${M.GRUND[e.code] || e.message}`); throw sag('mail', 502, M.GRUND[e.code] || 'Das ging nicht.'); }
    protokoll('mail', wer, `Testmail an ${an}`); return { an };
  }
  if (id === 'testdaten') {
    const T = alle('SELECT * FROM bestellung WHERE test=1'); for (const b of T) { if (b.status === 'offen' && b.stripe) await stripe.closeGateway(b.stripe).catch(() => {}); }
    zusammen(() => { for (const b of T) { if (['offen', 'bezahlt', 'versendet'].includes(eins('SELECT status FROM bestellung WHERE id=?', b.id).status)) B.storniere(b.id, wer, 'Testbestellung gelöscht', 'storniert', true); tu('UPDATE lager SET bestellung=NULL WHERE bestellung=?', b.id); tu('DELETE FROM bestellung WHERE id=?', b.id); } });
    protokoll('bestellung', wer, `${T.length} Testbestellungen gelöscht, Ware zurück an Lager`); return { n: T.length };
  }
  if (id === 'shop') {
    const l = [...new Set((Array.isArray(d.laender) ? d.laender : []).filter(x => /^[A-Z]{2}$/.test(x)))]; if (!l.length) throw sag('feld', 400, 'Mindestens ein Lieferland wählen.', 'laender');
    setze('shop', { offen: J(d.offen), test: J(d.test), versand: zahl(d.versand, 0, 100000, 'versand'), gratisAb: d.gratisAb === null || d.gratisAb === '' ? null : zahl(d.gratisAb, 0, 10000000, 'gratisAb'), laender: l, maxMenge: zahl(d.maxMenge, 1, 99, 'maxMenge'), bestandZeigen: J(d.bestandZeigen), lieferzeit_de: txt(d.lieferzeit_de, 200, 'lieferzeit_de'), lieferzeit_en: txt(d.lieferzeit_en, 200, 'lieferzeit_en') });
  } else if (id === 'firma') {
    const o = {}; for (const k of ['name', 'strasse', 'plz', 'ort', 'land', 'uid', 'telefon', 'email']) o[k] = txt(d[k], 120, k, k === 'name' ? 2 : 0); if (o.email) mailadresse(o.email, 'email'); setze('firma', o);
  } else if (id === 'statistik') setze('statistik', { an: J(d.an), tage: zahl(d.tage, 30, 1100, 'tage') });
  else if (id === 'mail') {
    const o = {}; for (const k of ['host', 'user', 'absender', 'antwort', 'an']) o[k] = txt(d[k], 200, k); for (const k of ['user', 'antwort', 'an']) if (o[k]) mailadresse(o[k], k);
    if (o.host && !/^[a-z0-9.-]+$/i.test(o.host)) throw sag('feld', 400, 'So sieht kein Servername aus, Beispiel: smtp.gmail.com', 'host');
    o.port = zahl(d.port, 1, 65535, 'port'); for (const k of ['neu', 'bestaetigung', 'versandt', 'warnung']) o[k] = J(d[k]);
    if (d.pass) { const x = txt(d.pass, 200, 'pass'); o.pass = zu(/gmail|google/i.test(o.host) ? x.replace(/\s+/g, '') : x); } if (d.passWeg) o.pass = ''; setze('mail', o);
  } else if (id === 'mailtexte') setze('mail', mailtexte(d));
  else if (id === 'zahlung') {
    const o = { karte: J(d.karte), twint: J(d.twint) }; if (!o.karte && !o.twint) throw sag('feld', 400, 'Mindestens eine Zahlungsart muss an sein.');
    if (d.secret) { const k = String(d.secret).trim(); if (!stripe.KEY.test(k)) throw sag('feld', 400, 'Das ist kein geheimer Stripe-Schlüssel. Er beginnt mit sk_test_ oder sk_live_.', 'secret'); try { await stripe.check(k); } catch (e) { throw sag('feld', 400, e.code === 'keys' ? 'Stripe kennt diesen Schlüssel nicht.' : 'Stripe ist gerade nicht erreichbar.', 'secret'); } o.secret = zu(k); }
    if (d.webhook) { const k = String(d.webhook).trim(); if (!stripe.WEBHOOK.test(k)) throw sag('feld', 400, 'Das Webhook-Geheimnis beginnt mit whsec_.', 'webhook'); o.webhook = zu(k); }
    if (d.secretWeg) { o.secret = ''; o.webhook = ''; } setze('zahlung', o);
  } else throw sag('nichts', 404, 'Unbekannt.');
  protokoll('einstellung', wer, `Einstellungen geändert: ${{ shop: 'Shop', firma: 'Betrieb', mail: 'E-Mail', mailtexte: 'Mailtexte', zahlung: 'Zahlung', statistik: 'Statistik' }[id]}`); return { ok: true };
}
