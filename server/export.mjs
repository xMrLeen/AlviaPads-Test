// Statische Vorschau für GitHub Pages: node server/export.mjs <zielordner> <adresse>
// Zeigt Seiten, 3D und Warenkorb. Bestellen, Kontaktformular, Statistik und Admin brauchen den Server und fehlen hier.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const [, , zielArg, B = 'https://xmrleen.github.io/AlviaPads-Test'] = process.argv; if (!zielArg) { console.error('Aufruf: node server/export.mjs <zielordner> <adresse>'); process.exit(1); }
const ziel = path.resolve(zielArg), P = new URL(B).pathname.replace(/\/$/, ''), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'alvia-export-')); process.env.ALVIA_DATEN = tmp;
const { setze, lies, WURZEL, db } = await import('./db.mjs'), S = await import('./seiten.mjs'), { katalog } = await import('./bestellung.mjs'), { WEGE } = await import('./i18n.mjs');
// Der Bestand ist ein Platzhalter und gehört nicht auf eine öffentliche Seite
setze('statistik', { an: false }); setze('shop', { bestandZeigen: false });
// Alten Stand ersetzen, .git bleibt
fs.mkdirSync(ziel, { recursive: true }); for (const n of ['bild', 'css', 'de', 'en', 'fonts', 'js', 'modell', 'vendor']) fs.rmSync(path.join(ziel, n), { recursive: true, force: true }); fs.cpSync(path.join(WURZEL, 'public'), ziel, { recursive: true, filter: f => !f.endsWith('modell-test.html') });
const pfade = h => h.replace(/((?:href|src)=")\/(?!\/)/g, `$1${P}/`).replace(/srcset="([^"]+)"/g, (_, s) => `srcset="${s.replace(/(^|, )\//g, `$1${P}/`)}"`).replace(/"(korbWeg|kasseWeg|shopWeg)":"\//g, `"$1":"${P}/`).replace('<head>', '<head><meta name="robots" content="noindex">');
const T = {
  de: { kasse: 'Das ist eine Vorschau. Bestellen geht hier noch nicht, und es wird nichts belastet.', kontakt: 'Das ist eine Vorschau, das Formular ist hier noch nicht in Betrieb.', t: 'Vorschau', ds: 'Das ist eine Vorschau auf GitHub Pages. Sie setzt keine Statistik-Cookies, nimmt keine Bestellungen an und speichert keine Personendaten. Gemerkt werden nur die gewählte Sprache und der Warenkorb, beides in deinem Browser. GitHub liefert die Seite aus und verarbeitet dabei technische Daten wie die IP-Adresse.' },
  en: { kasse: 'This is a preview. You cannot order here yet and nothing is charged.', kontakt: 'This is a preview, the form is not in use here yet.', t: 'Preview', ds: 'This is a preview on GitHub Pages. It sets no statistics cookies, takes no orders and stores no personal data. Only your language and your cart are remembered, both in your browser. GitHub delivers the page and processes technical data such as the IP address to do so.' }
};
const schreibe = (f, h) => { f = path.join(ziel, f); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, h); }, ersetze = (h, re, neu) => { if (!re.test(h)) throw new Error('Export: Stelle nicht gefunden ' + re); return h.replace(re, neu); };
for (const l of ['de', 'en']) { const t = T[l], w = k => `${l}/${WEGE[k][l === 'de' ? 0 : 1]}.html`;
  schreibe(`${l}/index.html`, pfade(S.start(l, B))); for (const k of ['shop', 'aufbau', 'ueber', 'hilfe', 'korb']) schreibe(w(k), pfade(S[k](l, B)));
  schreibe(w('kasse'), ersetze(pfade(S.kasse(l, B)), /<form data-kasse[\s\S]*?<\/form>/, `<p class="meldung">${t.kasse}</p><div class="schmal"><div data-nursumme></div></div>`));
  schreibe(w('kontakt'), ersetze(pfade(S.kontakt(l, B)), /<form data-kontakt[\s\S]*?<\/form>/, `<div><p class="meldung">${t.kontakt}</p></div>`));
  schreibe(w('datenschutz'), ersetze(pfade(S.recht(l, B, 'datenschutz')), /(<section class="block oben schmal recht"><h1>[^<]*<\/h1>)[\s\S]*?<\/section>/, `$1<h2>${t.t}</h2><p>${t.ds}</p></section>`)); for (const k of ['impressum', 'agb']) schreibe(w(k), pfade(S.recht(l, B, k))); }
schreibe('404.html', pfade(S.nichts('en', B))); schreibe('.nojekyll', ''); schreibe('robots.txt', 'User-agent: *\nDisallow: /\n');
schreibe('katalog.json', JSON.stringify({ versand: lies('shop').versand, gratisAb: null, offen: true, produkte: katalog().map(x => ({ slug: x.slug, art: x.art, de: x.name_de, en: x.name_en, preis: x.preis, bestand: lies('shop').maxMenge, bild: '' })) }));
// Sprache ohne Server: Zeitzone statt IP-Adresse. Schweiz, Liechtenstein, Deutschland, Österreich deutsch, sonst englisch.
schreibe('js/sprache.js', `const g = /(?:^|; )alvia_sprache=(de|en)/.exec(document.cookie)?.[1], z = Intl.DateTimeFormat().resolvedOptions().timeZone; location.replace('${P}/' + (g || (/^Europe\\/(Zurich|Vaduz|Berlin|Busingen|Vienna)$/.test(z) ? 'de' : 'en')) + '/');\n`);
schreibe('index.html', `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ALVIA: cloth mousepad, designed in Switzerland</title><meta property="og:title" content="ALVIA: cloth mousepad, designed in Switzerland"><meta property="og:image" content="${B}/bild/og.jpg"><link rel="icon" href="${P}/favicon.svg"><script src="${P}/js/sprache.js"></script></head><body><p><a href="${P}/en/">English</a> <a href="${P}/de/">Deutsch</a></p></body></html>`);
// Feste Pfade in Skripten und Stilen
const js = path.join(ziel, 'js'); for (const f of fs.readdirSync(js)) { if (f === 'sprache.js') continue; let s = fs.readFileSync(path.join(js, f), 'utf8'); s = s.replaceAll("'/api/katalog'", `'${P}/katalog.json'`).replace(/(['`])\/(vendor|modell|bild)\//g, `$1${P}/$2/`).replaceAll('path=/;', `path=${P}/;`); if (f === 'kasse.js') s += `\nconst ns = $('[data-nursumme]'); if (ns) holen().then(() => { const r = rechne(korb.get()); ns.replaceChildren(...(r.pos.length ? [summe(r, true)] : leer())); });\n`; fs.writeFileSync(path.join(js, f), s); }
const css = path.join(ziel, 'css/shop.css'); fs.writeFileSync(css, fs.readFileSync(css, 'utf8').replace(/url\((["']?)\//g, `url($1${P}/`));
db.close(); fs.rmSync(tmp, { recursive: true, force: true }); console.log('Vorschau gebaut:', ziel, 'für', B);
