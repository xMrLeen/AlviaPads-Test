// Warenkorb, Kasse, Kontakt
import { D, l, chf, korb, post, $, $$ } from './shop.js';
const el = (n, k = {}, ...kinder) => { const e = document.createElement(n); for (const [a, v] of Object.entries(k)) a in e && a !== 'list' ? e[a] = v : e.setAttribute(a, v); e.append(...kinder.filter(x => x !== null && x !== undefined)); return e; };
let kat = null; const holen = async () => kat ||= await fetch('/AlviaPads-Test/katalog.json').then(r => r.json());
function rechne(k) { const P = new Map(kat.produkte.map(p => [p.slug, p])), pos = k.map(z => ({ z, p: P.get(z.slug) })).filter(q => q.p), waren = pos.reduce((a, q) => a + q.p.preis * q.z.menge, 0), versand = kat.gratisAb !== null && waren >= kat.gratisAb ? 0 : kat.versand; return { pos, waren, versand, total: waren + versand }; }
const summe = (r, zeilen) => { const t = el('table', { className: 'summe' }), z = (a, b, c = '') => t.append(el('tr', { className: c }, el('td', {}, a), el('td', {}, b))); if (zeilen) r.pos.forEach(q => z(`${q.z.menge} × ${q.p[l]}`, chf(q.p.preis * q.z.menge))); z(D.t.versand, r.versand ? chf(r.versand) : D.t.kostenlos); z(D.t.total, chf(r.total), 'total'); return t; };
const leer = () => [el('p', {}, D.t.korbLeer), el('p', {}, el('a', { className: 'link', href: D.shopWeg }, D.t.zumShop))];

const ki = $('[data-korbinhalt]');
async function maleKorb() {
  await holen(); const k = korb.get(), r = rechne(k); if (r.pos.length !== k.length) korb.set(r.pos.map(q => q.z)); if (!r.pos.length) return ki.replaceChildren(...leer());
  ki.replaceChildren(...r.pos.map((q, n) => {
    const max = Math.max(1, Math.min(D.maxMenge, q.p.bestand)), setze = m => { const kk = korb.get(); if (m < 1) kk.splice(n, 1); else kk[n].menge = Math.min(m, max); korb.set(kk); maleKorb(); }, inp = el('input', { value: q.z.menge, inputMode: 'numeric', ariaLabel: D.t.menge });
    inp.onchange = () => setze(Math.max(1, parseInt(inp.value, 10) || 1));
    return el('div', { className: 'korbzeile' }, el('img', { src: q.p.bild || '/AlviaPads-Test/bild/produkt-schraeg-k.webp', alt: '' }), el('div', {}, el('strong', {}, q.p[l]), el('small', {}, chf(q.p.preis)), el('div', { className: 'menge' }, el('button', { type: 'button', ariaLabel: '−', onclick: () => setze(q.z.menge - 1) }, '−'), inp, el('button', { type: 'button', ariaLabel: '+', disabled: q.z.menge >= max, onclick: () => setze(q.z.menge + 1) }, '+')), el('button', { type: 'button', className: 'still', onclick: () => setze(0) }, D.t.entfernen)), el('strong', {}, chf(q.p.preis * q.z.menge)));
  }), summe(r), el('p', { className: 'zurkasse' }, el('a', { className: 'marke', href: D.kasseWeg }, el('span', {}, D.t.zurKasse), el('b', {}, chf(r.total)))));
}
if (ki) maleKorb();

// Fehler stehen beim Feld und ueber dem Knopf
const fehlerAn = (f, e) => { const F = D.F, feld = e.feld && f.elements[e.feld], t = e.fehler === 'feld' ? F[e.feld] || F.feld : e.fehler === 'bestand' ? `${F.bestand} ${(e.fehlt || []).map(x => `${x['name_' + l]} (${x.bestand})`).join(', ')}` : F[e.fehler] || F.netz; $('.formfehler', f).textContent = t; if (feld?.closest) { const h = feld.closest('.feld, .agb'); h?.classList.add('falsch'); const s = h?.matches('.feld') && $('small', h); if (s) { s.dataset.alt ??= s.textContent; s.textContent = t; } feld.focus(); } };
const gut = x => { x.classList.remove('falsch'); const s = $('small', x); if (s?.dataset.alt !== undefined) s.textContent = s.dataset.alt; };
const saeubern = f => { $('.formfehler', f).textContent = ''; $$('.falsch', f).forEach(gut); };
const pruefe = (f, felder) => { for (const [n, re] of felder) if (!re.test(f.elements[n].value.trim())) { fehlerAn(f, { fehler: 'feld', feld: n }); return false; } return true; };
$$('form[data-kasse], form[data-kontakt]').forEach(f => f.addEventListener('input', e => { const x = e.target.closest('.falsch'); if (x) { gut(x); $('.formfehler', f).textContent = ''; } }));
const MAIL = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;

const kasse = $('[data-kasse]');
if (kasse) {
  let r; const male = async () => { await holen(); r = rechne(korb.get()); if (!r.pos.length) { kasse.replaceChildren(el('div', {}, ...leer())); return; } $('[data-summe]').replaceChildren(summe(r, true)); $('[data-total]').textContent = chf(r.total); if (!kat.offen) $('button.kaufen', kasse).disabled = true; }; male();
  const merk = ['name', 'email', 'strasse', 'plz', 'ort', 'land', 'telefon']; try { const a = JSON.parse(sessionStorage.getItem('alvia_adresse') || '{}'); for (const n of merk) if (a[n]) kasse.elements[n].value = a[n]; } catch {}
  kasse.addEventListener('submit', async ev => {
    ev.preventDefault(); saeubern(kasse); const E = kasse.elements;
    if (!pruefe(kasse, [['name', /.{2}/], ['email', MAIL], ['strasse', /.{3}/], ['plz', /^(CH|LI)$/.test(E.land.value) ? /^\d{4}$/ : /.{3}/], ['ort', /.{2}/]])) return; if (!E.agb.checked) return fehlerAn(kasse, { fehler: 'feld', feld: 'agb' });
    const kn = $('button.kaufen', kasse), sp = $('span', kn), alt = sp.textContent; kn.disabled = true; sp.textContent = D.t.sendet; const a = Object.fromEntries(merk.concat('bemerkung').map(n => [n, E[n].value])); try { sessionStorage.setItem('alvia_adresse', JSON.stringify(a)); } catch {}
    try { const x = await post('/api/bestellung', { ...a, sprache: l, zahlart: E.zahlart.value, agb: true, total: r.total, korb: korb.get() }); location.href = x.weiter; }
    catch (e) { kn.disabled = false; sp.textContent = alt; if (e.fehler === 'preis' || e.fehler === 'bestand') { kat = null; await male(); } fehlerAn(kasse, e); }
  });
}

const kf = $('[data-kontakt]');
if (kf) {
  const E = kf.elements, th = new URLSearchParams(location.search).get('thema'); if (['frage', 'bestellung', 'tester'].includes(th)) E.thema.value = th;
  const hilfe = () => { $('#text-h').textContent = E.thema.value === 'tester' ? D.t.testerHilfe : ''; }; hilfe(); $$('[name=thema]', kf).forEach(x => x.addEventListener('change', hilfe));
  kf.addEventListener('submit', async ev => { ev.preventDefault(); saeubern(kf); if (!pruefe(kf, [['name', /.{2}/], ['email', MAIL], ['text', /.{2}/s]])) return; const b = $('button', kf); b.disabled = true; try { await post('/api/kontakt', { thema: E.thema.value, name: E.name.value, email: E.email.value, text: E.text.value, webseite: E.webseite.value }); kf.replaceChildren(el('p', { className: 'meldung', role: 'status' }, D.t.gesendet)); } catch (e) { b.disabled = false; fehlerAn(kf, e); } });
}
const da = $('[data-danke]');
if (da) { if (['bezahlt', 'versendet'].includes(da.dataset.danke)) korb.set([]); else if (da.dataset.danke === 'offen') { const n = +(sessionStorage.getItem('alvia_warten') || 0); if (n < 40) setTimeout(() => { sessionStorage.setItem('alvia_warten', n + 1); location.reload(); }, 4000); } }

const ns = $('[data-nursumme]'); if (ns) holen().then(() => { const r = rechne(korb.get()); ns.replaceChildren(...(r.pos.length ? [summe(r, true)] : leer())); });
