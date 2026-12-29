// Aufbau beim Scrollen (Produktseite und Seite Aufbau): eine Vierteldrehung, die Lagen gehen einmal auseinander.
import { $, $$, still } from './shop.js';

// Lagen auseinander: Stoff oben, dann Schaum, Unterseite, Naht (Einheit 1 = 100 mm)
export const LAGEN = [['Stoff', 1.35], ['Schaum', .45], ['Boden', -.45], ['Rand', -1.35]], auseinander = (m, a) => LAGEN.forEach(([n, h]) => m.heb(n, h * a));
export function licht(T, s) { const k = new T.DirectionalLight(0xffffff, 1.7); k.position.set(-4, 6, 3); const g = new T.DirectionalLight(0xdfe9f5, .9); g.position.set(5, 2.5, -5); const u = new T.DirectionalLight(0xe8eef5, 1.5); u.position.set(-3, -5, 4); s.add(k, g, u); }

const dreh = $('[data-drehung]');
if (dreh && !still) { let los = false; new IntersectionObserver((e, o) => { if (e[0].isIntersecting && !los) { los = true; o.disconnect(); drehung().catch(x => console.warn('3D nicht verfügbar', x)); } }, { rootMargin: '900px' }).observe(dreh); }
async function drehung() {
  const { T, maler, umgebung, laden, passend, weich, lerp } = await import('./modell.js'), b = $('.drehbuehne'), c = $('canvas', b), r = maler(c), s = new T.Scene(), kam = new T.PerspectiveCamera(24, 1, .05, 80), [, m] = await Promise.all([umgebung(r, s, 1), laden(r)]); s.add(m.gruppe); licht(T, s);
  const passt = passend(r, kam, c), L = $$('li', b), hin = $('.hinweis', b), berg = $('.drehberg', b), linie = $('.zeiger path', b), punkt = $('.zeiger circle', b), v = new T.Vector3(); let p = -1, sicht = true, neu = true, t0 = 0; new IntersectionObserver(e => { sicht = e[0].isIntersecting; }).observe(b);
  const zielP = () => { const g = dreh.getBoundingClientRect(); return Math.min(1, Math.max(0, -g.top / (g.height - innerHeight))); }; b.classList.add('laeuft');
  // Linke Ecke einer Lage auf dem Bildschirm: dort setzt die rote Linie an
  const ecke = i => { let best = null; for (const [x, z] of [[-2.4, -2.4], [2.4, -2.4], [2.4, 2.4], [-2.4, 2.4]]) { v.set(x, m.teile[LAGEN[i][0]].position.y, z).applyMatrix4(m.gruppe.matrixWorld).project(kam); const q = [(v.x + 1) / 2 * c.clientWidth, (1 - v.y) / 2 * c.clientHeight]; if (!best || q[0] < best[0]) best = q; } return best; };
  // Eine Vierteldrehung. Die Lagen gehen einmal auseinander und bleiben offen.
  r.setAnimationLoop(t => {
    const dt = Math.min(60, t - t0) / 1000; t0 = t; if (!sicht) return; const z = zielP(); if (p < 0) p = z; const d = z - p; p += Math.abs(d) < .0003 ? d : d * (1 - Math.exp(-dt * 8)); const gr = passt(); if (!d && !neu && !gr) return; neu = false;
    const hoch = kam.aspect < .85, auf = weich(.04, .42, p); m.gruppe.rotation.y = lerp(.85, .85 - Math.PI / 2, weich(0, 1, p)); auseinander(m, auf);
    const a = hoch ? lerp(31, 35, auf) : lerp(16, 19.5, auf), w = lerp(.62, .38, auf); kam.position.set(0, a * Math.sin(w), a * Math.cos(w)); kam.lookAt(0, 0, 0);
    kam.setViewOffset(1000, 1000 / kam.aspect, hoch ? 0 : -165, hoch ? 1000 / kam.aspect * .1 : 0, 1000, 1000 / kam.aspect); r.render(s, kam);
    const st = p < .12 ? -1 : p < .38 ? 0 : p < .6 ? 1 : p < .82 ? 2 : 3; L.forEach((e, i) => { e.classList.toggle('da', i <= st); e.classList.toggle('jetzt', i === st); }); hin.classList.toggle('weg', p > .05); berg.style.transform = `translateY(${(1 - p) * 6}%)`;
    if (st >= 0 && !hoch) { const g = $('strong', L[st]).getBoundingClientRect(), o = b.getBoundingClientRect(), li = L[st].getBoundingClientRect(), x0 = li.right - o.left + 14, y0 = g.top + g.height / 2 - o.top, [x1, y1] = ecke(st), k = Math.max(x0 + 12, Math.min(x0 + 46, x1 - 20)); linie.setAttribute('d', `M${x0} ${y0}H${k}L${x1} ${y1}`); punkt.setAttribute('cx', x1); punkt.setAttribute('cy', y1); }
    b.classList.toggle('zeigt', st >= 0); b.classList.add('mit3d');
  });
}
