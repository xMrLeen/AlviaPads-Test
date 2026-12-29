import { test, before, after } from 'node:test'; import assert from 'node:assert/strict'; import { shop, adresse } from './hilfe.mjs';
let s; before(async () => { s = await shop(3352, { ALVIA_PROXY: '1' }); }); after(() => s.ende());
const A = (p, d, o) => s.ruf('/api/admin/' + p, d, o), pad = async () => (await A('produkte')).j.find(p => p.slug === 'cc01');

test('Ohne Anmeldung kommt man nirgends hin', async () => {
  for (const p of ['uebersicht', 'bestellungen', 'produkte', 'einstellungen', 'besucher', 'besucher?beispiel=1', 'protokoll', 'mails', 'lager', 'sitzungen', 'csv/bestellungen', 'csv/protokoll', 'csv/lager']) assert.equal((await A(p)).s, 401, p);
  assert.equal((await A('einstellungen/shop', { offen: false })).s, 401);
});
test('Konto: anlegen nur einmal, nur lokal, kurzes Passwort nicht', async () => {
  assert.equal((await A('konto')).j.einrichten, true); assert.equal((await A('einrichten', { email: 'a@example.ch', passwort: 'kurz' })).s, 400);
  assert.equal((await A('einrichten', { email: 'a@example.ch', passwort: 'lang genug 123' }, { kopf: { 'X-Forwarded-For': '8.8.8.8' } })).s, 403);
  const r = await s.admin(); assert.equal(r.s, 200); assert.match(r.kekse[0], /^alvia_admin=/); assert.match(r.kekse[0], /HttpOnly/); assert.match(r.kekse[0], /SameSite=Strict/);
  assert.equal((await A('einrichten', { email: 'b@example.ch', passwort: 'lang genug 123' })).s, 409);
});
test('Fremde Herkunft wird abgewiesen', async () => { assert.equal((await A('einstellungen/shop', { offen: false }, { kopf: { Origin: 'https://boese.example' } })).s, 403); });

test('Startzustand: ein Produkt, 44.95, zehn Stück als Platzhalter, 15 Franken Versand, nur Schweiz', async () => {
  const P = (await A('produkte')).j, e = (await A('einstellungen')).j; assert.equal(P.length, 1); assert.deepEqual([P[0].slug, P[0].art, P[0].preis, P[0].bestand, P[0].regal, P[0].gezaehlt], ['cc01', 'pad', 4495, 10, 10, false]);
  assert.equal(e.shop.versand, 1500); assert.deepEqual(e.shop.laender, ['CH']); assert.equal(e.firma.name, 'Alvia Pads'); assert.equal((await A('lager')).j[0].grund, 'Startwert, bitte zählen und anpassen');
});
test('Lager: plus, minus, zählen, nie unter null, alles im Verlauf', async () => {
  const p = await pad(), l = `produkte/${p.id}/lager`; assert.equal((await A(l, { aenderung: 1, grund: 'Lieferung erhalten' })).j.bestand, 11); assert.equal((await A(l, { aenderung: -2 })).j.bestand, 9); assert.equal((await A(l, { stand: 4 })).j.bestand, 4);
  assert.equal((await A(l, { aenderung: -5 })).s, 409); for (const x of [1.5, '', null, -1, 'abc']) assert.equal((await A(l, { stand: x })).s, 400, String(x)); assert.equal((await pad()).bestand, 4); assert.equal((await pad()).gezaehlt, true);
  const v = (await A('lager?produkt=' + p.id)).j; assert.deepEqual(v.slice(0, 3).map(x => [x.aenderung, x.danach, x.grund]), [[-5, 4, 'Gezählt'], [-2, 9, 'Abgang'], [1, 11, 'Lieferung erhalten']]); assert.ok((await A('protokoll?art=lager')).j.length >= 3);
});
test('Exakter Stand zählt das Regal, reservierte Ware bleibt reserviert', async () => {
  const p = await pad(), l = `produkte/${p.id}/lager`; const b = await s.ruf('/api/bestellung', { ...adresse, korb: [{ slug: 'cc01', menge: 2 }] }); assert.equal(b.s, 200, b.t); let x = await pad(); assert.deepEqual([x.bestand, x.reserviert, x.regal], [2, 2, 4]);
  assert.equal((await A(l, { gezaehlt: 1 })).s, 409); assert.deepEqual((await A(l, { gezaehlt: 9 })).j, { bestand: 7, regal: 9 }); x = await pad(); assert.deepEqual([x.bestand, x.reserviert, x.regal], [7, 2, 9]);
});
test('Produkt anlegen, ändern, ausblenden, entfernen; das Hauptprodukt bleibt', async () => {
  const n = await A('produkte', { name_de: 'Pad <Blau>', name_en: 'Blue pad', text_de: '', text_en: '', preis: 3990, warnung: 2, bestand: 4, aktiv: true }); assert.equal(n.s, 200, n.t); assert.equal(n.j.slug, 'blue-pad');
  const kat = async () => (await s.ruf('/api/katalog')).j.produkte.map(p => p.slug), d = { name_de: 'Pad Blau', name_en: 'Blue pad', text_de: '', text_en: '', preis: 4000, warnung: 2 }; assert.deepEqual(await kat(), ['cc01', 'blue-pad']);
  const seite = await s.ruf('/de/shop/blue-pad'); assert.equal(seite.s, 200); assert.ok(!seite.t.includes('<Blau>')); await A('produkte/' + n.j.id, { ...d, aktiv: false }); assert.deepEqual(await kat(), ['cc01']); assert.equal((await s.ruf('/de/shop/blue-pad')).s, 404);
  assert.equal((await A(`produkte/${n.j.id}/bild`, undefined, { m: 'POST', kopf: { 'Content-Type': 'image/png' } })).s, 400); assert.equal((await A('produkte/' + n.j.id, undefined, { m: 'DELETE' })).s, 200); assert.equal((await A('produkte/' + (await pad()).id, undefined, { m: 'DELETE' })).s, 409);
});
test('Einstellungen: Geheimnisse kommen nie zurück, Shop schliessen wirkt', async () => {
  const m = (await A('einstellungen')).j.mail; assert.equal((await A('einstellungen/mail', { ...m, host: 'smtp.example.ch', port: 465, user: 'shop@example.ch', pass: 'GEHEIM-77', antwort: '', an: '' })).s, 200); const e = await A('einstellungen'); assert.ok(!e.t.includes('GEHEIM-77')); assert.equal(e.j.mail.pass, true); await A('einstellungen/mail', { ...e.j.mail, pass: '', passWeg: true });
  const sh = e.j.shop; assert.equal((await A('einstellungen/shop', { ...sh, offen: false })).s, 200); assert.equal((await s.ruf('/api/katalog')).j.offen, false); assert.equal((await s.ruf('/api/bestellung', { ...adresse, korb: [{ slug: 'cc01', menge: 1 }] })).j.fehler, 'zu'); await A('einstellungen/shop', sh);
  assert.equal((await A('einstellungen/shop', { ...sh, versand: null })).j.feld, 'versand'); assert.equal((await A('einstellungen/zahlung', { karte: true, twint: true, secret: 'pk_test_abc' })).s, 400);
});
test('Mailtexte: ändern, Vorschau mit Platzhaltern, Vorlage bleibt Vorlage', async () => {
  const V = (await A('einstellungen')).j.vorlagen, d = { ...V, best_text_de: 'Merci {name}, {total}. <b>' }; const v = (await A('einstellungen/mailvorschau', { ...d, art: 'best', sprache: 'de' })).j; assert.match(v.html, /Merci Lea Muster, CHF 59\.95\. &lt;b&gt;/); assert.equal(v.betreff, 'Deine Bestellung A26-0001');
  assert.equal((await A('einstellungen/mailtexte', d)).s, 200); let m = (await A('einstellungen')).j.mail; assert.equal(m.best_text_de, d.best_text_de); assert.equal(m.best_text_en, ''); await A('einstellungen/mailtexte', V); m = (await A('einstellungen')).j.mail; assert.equal(m.best_text_de, '');
});
test('Kontaktformular: Thema steht in Betreff und Protokoll, Honigtopf schluckt', async () => {
  const d = { name: 'Nina', email: 'nina@example.ch', text: 'Hallo zusammen' }; assert.equal((await s.ruf('/api/kontakt', { ...d, thema: 'tester' })).s, 200); await s.ruf('/api/kontakt', { ...d, thema: 'quatsch' }); await s.ruf('/api/kontakt', { ...d, webseite: 'http://spam' });
  const M = (await A('mails')).j.filter(m => m.art === 'kontakt'); assert.deepEqual(M.map(m => m.betreff), ['Nachricht von Nina', '[Tester werden] Nachricht von Nina']); assert.match((await A('protokoll?art=kontakt')).t, /Tester werden/); assert.equal((await s.ruf('/api/kontakt', { ...d, email: 'x' })).j.feld, 'email');
});
test('Protokoll: filtern, suchen, CSV ohne Formeln', async () => {
  assert.ok((await A('protokoll?art=lager')).j.every(x => x.art === 'lager')); assert.equal((await A('protokoll?suche=gibtesnicht')).j.length, 0); await s.ruf('/api/bestellung', { ...adresse, name: '=1+1', korb: [{ slug: 'cc01', menge: 1 }] });
  const c = await A('csv/bestellungen'); assert.equal(c.s, 200); assert.match(c.h.get('content-type'), /text\/csv/); assert.match(c.h.get('content-disposition'), /alvia-bestellungen-.*\.csv/); assert.match(c.t, /;'=1\+1;/); assert.match((await A('csv/protokoll?art=lager')).t, /Zeit;Bereich;Was;Wer/); assert.match((await A('csv/lager')).t, /Startwert/);
});
test('Beispieldaten sind angeschrieben und verändern die echte Statistik nicht', async () => {
  const b = (await A('besucher?tage=30&beispiel=1')).j; assert.equal(b.beispiel, true); assert.ok(b.orte.some(o => o.ort === 'Luzern')); const e = (await A('besucher?tage=30')).j; assert.equal(e.beispiel, false); assert.equal(e.gesamt.n, 0); assert.equal(e.orte.length, 0);
  for (const [t, takt, n] of [[1, 'stunde', 24], [7, 'tag', 7], [365, 'monat', 12]]) for (const x of ['', '&beispiel=1']) { const v = (await A(`besucher?tage=${t}${x}`)).j; assert.equal(v.takt, takt); assert.equal(v.tage.length, n); }
});
test('Testbestellungen löschen legt die Ware zurück', async () => { const vor = await pad(); assert.ok(vor.reserviert > 0); assert.ok((await A('einstellungen/testdaten', {})).j.n >= 2); const n = await pad(); assert.equal(n.reserviert, 0); assert.equal(n.bestand, vor.bestand + vor.reserviert); assert.equal((await A('bestellungen')).j.length, 0); });
test('Anmelden, Geräte abmelden, Passwort ändern, Bremse', async () => {
  const P = { email: 'chef@example.ch', passwort: 'ein langes Passwort' }, zwei = (await A('anmelden', P)).kekse[0].split(';')[0]; assert.equal((await A('uebersicht', undefined, { keks: zwei })).s, 200); assert.equal((await A('sitzungen')).j.length, 2); assert.equal((await A('sitzungen/andere', {})).j.n, 1); assert.equal((await A('uebersicht', undefined, { keks: zwei })).s, 401); assert.equal((await A('uebersicht')).s, 200);
  assert.equal((await A('passwort', { email: 'chef@example.ch', alt: 'falsch', neu: 'noch ein Passwort' })).j.feld, 'alt'); assert.equal((await A('passwort', { email: 'neu@example.ch', alt: P.passwort, neu: 'noch ein Passwort' })).s, 200); assert.equal((await A('anmelden', P)).s, 401); assert.equal((await A('anmelden', { email: 'neu@example.ch', passwort: 'noch ein Passwort' })).s, 200);
  const r = []; for (let i = 0; i < 9; i++) r.push((await A('anmelden', { email: 'neu@example.ch', passwort: 'falsch' })).s); assert.equal(r[0], 401); assert.equal(r.at(-1), 429);
});
