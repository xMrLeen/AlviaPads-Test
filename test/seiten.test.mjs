// Allgemeine Proben: Texte und Gestaltung der Seiten dürfen sich ändern, ohne dass hier etwas bricht.
import { test, before, after } from 'node:test'; import assert from 'node:assert/strict'; import { shop } from './hilfe.mjs'; import { WEGE, weg } from '../server/i18n.mjs';
let s; before(async () => { s = await shop(3353, { ALVIA_PROXY: '1' }); }); after(() => s.ende());
test('Sprache: Englisch ist Standard, CH, LI, DE und AT deutsch, die eigene Wahl gewinnt', async () => {
  const w = async (ip, k = '', al = 'de') => (await s.ruf('/', undefined, { kopf: { 'X-Forwarded-For': ip, 'Accept-Language': al }, keks: k })).h.get('location');
  for (const [ip, l] of [['130.60.1.1', 'de'], ['91.12.0.1', 'de'], ['80.108.0.1', 'de'], ['8.8.8.8', 'en'], ['81.2.69.142', 'en']]) assert.equal(await w(ip, '', l === 'de' ? 'en' : 'de'), '/' + l, ip);
  assert.equal(await w('192.168.1.5', '', 'de-CH,de;q=0.9'), '/de'); assert.equal(await w('192.168.1.5', '', 'fr'), '/en'); assert.equal(await w('130.60.1.1', 'alvia_sprache=en'), '/en');
  const u = await s.ruf('/en?sprache=1'); assert.equal(u.s, 302); assert.match(u.kekse[0], /^alvia_sprache=en/); assert.equal(await w('130.60.1.1', u.kekse[0].split(';')[0]), '/en');
});
test('Alle Seiten antworten in beiden Sprachen, ohne Reste der Vorlage', async () => {
  for (const l of ['de', 'en']) for (const k of Object.keys(WEGE)) { if (['danke', 'testkasse'].includes(k)) continue; const r = await s.ruf(weg(l, k)); assert.equal(r.s, 200, weg(l, k)); assert.match(r.t, new RegExp(`<html lang="${l}`), weg(l, k)); assert.doesNotMatch(r.t, /\brasp\b|nussbaum|walnut|keyboard case|undefined|\[object/i, weg(l, k)); }
  assert.equal((await s.ruf('/de/gibtesnicht')).s, 404); assert.equal((await s.ruf('/de/danke/' + 'x'.repeat(24))).s, 404);
});
test('Produktadresse führt zum Shop, Anhang bleibt', async () => { const r = await s.ruf('/de/shop/cc01?ref=tiktok'); assert.equal(r.s, 301); assert.equal(r.h.get('location'), '/de/shop?ref=tiktok'); assert.equal((await s.ruf('/de/shop/gibtsnicht')).s, 404); });
test('Sitemap nennt nur Seiten, die es gibt', async () => { const L = [...(await s.ruf('/sitemap.xml')).t.matchAll(/<loc>([^<]+)</g)].map(m => new URL(m[1]).pathname); assert.equal(L.length, 12); for (const p of L) assert.equal((await s.ruf(p)).s, 200, p); });
test('Besuch: mit Zustimmung bis zum Ort, sonst nur Land, nie die IP', async () => {
  const b = (ip, k, d = {}, ua = 'Mozilla/5.0 (iPhone)') => s.ruf('/api/besuch', { seite: '/de', herkunft: 'https://www.reddit.com/r/x', sprache: 'de', ...d }, { kopf: { 'X-Forwarded-For': ip, 'User-Agent': ua }, keks: k });
  const r = await b('130.60.1.1', 'alvia_ok=ja'); assert.match(r.kekse[0], /^alvia_v=[\w-]{16,}/); assert.equal((await b('130.60.1.1', 'alvia_ok=nein')).kekse.length, 0); assert.equal((await b('130.60.1.1', '')).kekse.length, 0); await b('130.60.1.1', 'alvia_ok=ja', {}, 'Googlebot/2.1');
  assert.equal((await s.admin()).s, 200); const v = await s.ruf('/api/admin/besucher?tage=7'), j = v.j; assert.equal(j.gesamt.n, 3); assert.equal(j.gesamt.b, 1); assert.equal(j.gesamt.ohne, 2); assert.deepEqual(j.laender.map(l => [l.land, l.n]), [['CH', 3]]); assert.equal(j.orte.length, 1); assert.equal(j.orte[0].ort, 'Zürich'); assert.equal(j.orte[0].n, 1); assert.equal(j.herkunft[0].k, 'Reddit'); assert.equal(j.geraete[0].k, 'Handy'); assert.ok(!v.t.includes('130.60'));
  // eigene Seiten sind keine Herkunft, eine Kennung im Link zählt, Bestelltoken landen nie in der Statistik
  await b('130.60.1.1', 'alvia_ok=ja', { herkunft: s.U + '/de' }); await b('130.60.1.1', 'alvia_ok=ja', { herkunft: '', seite: '/de/shop?ref=tiktok' }); await b('130.60.1.1', 'alvia_ok=ja', { herkunft: s.U + '/de', seite: '/de/danke/geheimestoken1234567890' });
  const w = await s.ruf('/api/admin/besucher?tage=7'); assert.deepEqual(w.j.herkunft.map(x => [x.k, x.n]), [['Reddit', 3], ['TikTok', 1]]); assert.ok(w.j.seiten.some(x => x.k === '/de/danke')); assert.ok(!w.t.includes('geheimestoken'));
});
test('Einwilligung: ablehnen löscht die Besuchernummer', async () => { const j = await s.ruf('/api/einwilligung', { ja: true }); assert.match(j.kekse[0], /^alvia_ok=ja/); const n = await s.ruf('/api/einwilligung', { ja: false }); assert.match(n.kekse[0], /^alvia_ok=nein/); assert.match(n.kekse[1], /^alvia_v=;.*Max-Age=0/); });
test('Pfade ausserhalb des Ordners und versteckte Dateien bleiben zu, kaputte Cookies stören nicht', async () => { for (const p of ['/..%2f..%2fdata%2falvia.db', '/%2e%2e/data/geheim.key', '/admin/..%2f..%2fserver%2fdb.mjs', '/bilder/..%2falvia.db', '/data/alvia.db', '/server/server.mjs']) assert.equal((await s.ruf(p)).s, 404, p); assert.equal((await s.ruf('/de', undefined, { keks: 'x=%E0%A4%A' })).s, 200); });
test('Kopfzeilen und Teilabruf', async () => { const r = await s.ruf('/de'); assert.match(r.h.get('content-security-policy'), /script-src 'self'/); assert.equal(r.h.get('x-content-type-options'), 'nosniff'); const t = await fetch(s.U + '/admin/admin.css', { headers: { Range: 'bytes=0-9' } }); assert.equal(t.status, 206); assert.equal((await t.arrayBuffer()).byteLength, 10); });
