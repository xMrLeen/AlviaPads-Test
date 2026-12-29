// Produktseite: Bilder, drehbares 3D-Modell, und die Drehung mit Auseinandernehmen beim Scrollen.
import { D, $, $$, still } from './shop.js';
const gross = $('[data-gross]'), bahn = $('[data-bahn]'), felder = $$('.bild', bahn), leiste = $('.leiste'), feld3d = $('[data-modell]'), sanft = still ? 'instant' : 'smooth'; let ansicht = null, nr = 0;

// Galerie: am Handy wischen, sonst Pfeile, Vorschaubilder oder Pfeiltasten
const blaettere = (n, art = sanft) => { n = Math.max(0, Math.min(felder.length - 1, n)); bahn.scrollTo({ left: n * bahn.clientWidth, behavior: art }); };
function stand() {
  if (!bahn.clientWidth) return; nr = Math.round(bahn.scrollLeft / bahn.clientWidth);
  (leiste ? $$('button', leiste) : []).forEach(k => { const an = +k.dataset.zeige === nr; if ((k.getAttribute('aria-current') === 'true') === an) return; k.setAttribute('aria-current', an); if (an) leiste.scrollTo({ left: k.offsetLeft - leiste.offsetLeft - (leiste.clientWidth - k.offsetWidth) / 2, behavior: sanft }); });
  $$('[data-blatt]', gross).forEach(k => { k.hidden = +k.dataset.blatt < 0 ? nr === 0 : nr === felder.length - 1; }); const z = $('[data-zaehler]', gross); if (z) z.textContent = `${nr + 1} / ${felder.length}`;
}
bahn.addEventListener('scroll', stand, { passive: true });
let ziel = 0, zielZeit = 0; const weiter = d => { const t = performance.now(), von = t - zielZeit < 600 ? ziel : nr; ziel = Math.max(0, Math.min(felder.length - 1, von + d)); zielZeit = t; blaettere(ziel); };
$$('[data-blatt]', gross).forEach(k => k.addEventListener('click', () => weiter(+k.dataset.blatt))); bahn.addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); weiter(d); } });
new ResizeObserver(() => { if (bahn.clientWidth) blaettere(nr, 'instant'); }).observe(bahn);
$$('.leiste button').forEach(k => k.addEventListener('click', () => { schalte('bild'); blaettere(+k.dataset.zeige); }));

// Lagen auseinander: Stoff oben, dann Schaum, Unterseite, Naht (Einheit 1 = 100 mm)
const LAGEN = [['Stoff', 1.35], ['Schaum', .45], ['Boden', -.45], ['Rand', -1.35]], auseinander = (m, a) => LAGEN.forEach(([n, h]) => m.heb(n, h * a));
export function licht(T, s) { const k = new T.DirectionalLight(0xffffff, 1.7); k.position.set(-4, 6, 3); const g = new T.DirectionalLight(0xdfe9f5, .9); g.position.set(5, 2.5, -5); const u = new T.DirectionalLight(0xe8eef5, 1.5); u.position.set(-3, -5, 4); s.add(k, g, u); }

async function schalte(a) {
  if (!feld3d) return; $$('[data-ansicht]').forEach(b => b.setAttribute('aria-pressed', b.dataset.ansicht === a)); gross.hidden = a === 'modell'; feld3d.hidden = a !== 'modell';
  if (a === 'modell' && !ansicht) { ansicht = true; try { await modell(); $('.laden', feld3d).hidden = true; } catch (e) { console.warn(e); $('.laden', feld3d).hidden = true; $('.fehler', feld3d).hidden = false; } }
}
$$('[data-ansicht]').forEach(b => b.addEventListener('click', () => schalte(b.dataset.ansicht)));
async function modell() {
  const { T, maler, umgebung, laden, passend } = await import('./modell.js'), c = $('canvas', feld3d), r = maler(c), s = new T.Scene(), kam = new T.PerspectiveCamera(28, 1.2, .03, 80); kam.position.set(3.4, 6.2, 9.4);
  const [, m] = await Promise.all([umgebung(r, s, 1), laden(r)]); s.add(m.gruppe); licht(T, s);
  const o = new T.OrbitControls(kam, c); Object.assign(o, { enableDamping: true, enablePan: false, minDistance: 1.6, maxDistance: 16 }); o.target.set(.2, 0, .2); c.style.touchAction = 'pan-y';
  const passt = passend(r, kam, c), kn = $('[data-zerlegen]'); let auf = 0, z = 0, t0 = performance.now(); kn.onclick = () => { z = z ? 0 : 1; kn.setAttribute('aria-pressed', !!z); kn.textContent = z ? D.t.zusammen : D.t.zerlegen; };
  r.setAnimationLoop(t => { if (feld3d.hidden) return; const dt = Math.min(50, t - t0) / 1000; t0 = t; passt(); auf += (z - auf) * (1 - Math.exp(-dt * 6)); auseinander(m, auf * .8); o.update(); r.render(s, kam); });
}

const dreh = $('[data-drehung]');
if (dreh && !still) { let los = false; new IntersectionObserver((e, o) => { if (e[0].isIntersecting && !los) { los = true; o.disconnect(); drehung().catch(x => console.warn('3D nicht verfügbar', x)); } }, { rootMargin: '900px' }).observe(dreh); }
async function drehung() {
  const { T, maler, umgebung, laden, passend, weich, lerp } = await import('./modell.js'), b = $('.drehbuehne'), c = $('canvas', b), r = maler(c), s = new T.Scene(), kam = new T.PerspectiveCamera(24, 1, .05, 80), [, m] = await Promise.all([umgebung(r, s, 1), laden(r)]); s.add(m.gruppe); licht(T, s);
  const passt = passend(r, kam, c), L = $$('li', b), hin = $('.hinweis', b); let p = -1, sicht = true, neu = true, t0 = 0; new IntersectionObserver(e => { sicht = e[0].isIntersecting; }).observe(b);
  const zielP = () => { const g = dreh.getBoundingClientRect(); return Math.min(1, Math.max(0, -g.top / (g.height - innerHeight))); }; b.classList.add('laeuft');
  // 0 bis 1: eine volle Drehung. Die Lagen heben sich ab, die Kamera taucht fuer die Unterseite kurz darunter, am Schluss liegt alles wieder zusammen.
  r.setAnimationLoop(t => {
    const dt = Math.min(60, t - t0) / 1000; t0 = t; if (!sicht) return; const z = zielP(); if (p < 0) p = z; const d = z - p; p += Math.abs(d) < .0003 ? d : d * (1 - Math.exp(-dt * 8)); const gr = passt(); if (!d && !neu && !gr) return; neu = false;
    const hoch = kam.aspect < .85, auf = weich(.08, .30, p) * (1 - weich(.86, .98, p)), unten = weich(.50, .62, p) * (1 - weich(.72, .84, p)); m.gruppe.rotation.y = -.55 + p * Math.PI * 2; auseinander(m, auf);
    const a = hoch ? lerp(31, 35, auf) : lerp(16, 19.5, auf), w = lerp(lerp(.62, .40, auf), -.36, unten); kam.position.set(0, a * Math.sin(w), a * Math.cos(w)); kam.lookAt(0, 0, 0);
    kam.setViewOffset(1000, 1000 / kam.aspect, hoch ? 0 : -165, hoch ? 1000 / kam.aspect * .1 : 0, 1000, 1000 / kam.aspect);
    const st = p < .1 ? -1 : p < .32 ? 0 : p < .52 ? 1 : p < .74 ? 2 : 3; L.forEach((e, i) => { e.classList.toggle('da', i <= st); e.classList.toggle('jetzt', i === Math.max(0, st)); }); hin.classList.toggle('weg', p > .05); r.render(s, kam); b.classList.add('mit3d');
  });
}
