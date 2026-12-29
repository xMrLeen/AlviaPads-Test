// Startseite: Das Pad schwebt vor dem Pilatus, der Name steht dazwischen. Beim Scrollen sinkt der Name hinter das Pad,
// die Kamera steigt darueber (500 × 500 mm) und zieht dann hinunter zu Logo und Naht.
import { gsap, ScrollTrigger, Lenis } from '/AlviaPads-Test/vendor/scroll.js'; import { T, maler, umgebung, laden, passend, weich, lerp } from './modell.js'; import { still } from './shop.js';
const flug = document.querySelector('[data-flug]'), b = flug.querySelector('.buehne'), canvas = b.querySelector('canvas'), $ = s => b.querySelector(s); gsap.registerPlugin(ScrollTrigger);
if (!still) { const lenis = new Lenis({ lerp: .11 }); lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0); }
let p = 0, ziel = 0, sicht = true, mx = 0, my = 0; const name = $('.name'), himmel = $('.himmel'), pilatus = $('.pilatus'), vorn = $('.vorn'), nebel = $('.nebel'), titel = $('.titel'), s1 = $('.s1'), s2 = $('.s2'), massX = $('.mx'), massY = $('.my');
const zeig = (e, a) => { e.style.opacity = a; e.style.visibility = a < .01 ? 'hidden' : 'visible'; };
function ebenen() {
  const H = innerHeight, hoch = innerWidth / H < .8, w = weich(0, .34, p), auf = weich(.04, .42, p);
  name.style.transform = `translate(-50%, ${w * H * (hoch ? .16 : .34)}px) scale(${lerp(1, hoch ? .62 : .44, w)})`; zeig(name, 1 - weich(.28, .36, p));
  // Der Blick kippt nach unten: Himmel und Berg wandern oben hinaus, die nahe Kuppe schneller
  himmel.style.transform = `translate3d(${mx * -6}px, ${-auf * H * .1}px, 0)`; pilatus.style.transform = `translate3d(${mx * -14}px, ${-auf * H * .62}px, 0) scale(${1 + auf * .06})`; vorn.style.transform = `translate3d(${mx * -30}px, ${-auf * H * 1.05}px, 0) scale(${1 + auf * .15})`;
  zeig(pilatus, 1 - weich(.26, .44, p)); nebel.style.opacity = .9 * (1 - weich(.1, .32, p)); zeig(vorn, 1 - weich(.2, .38, p)); zeig(titel, 1 - weich(.02, .11, p)); zeig(s1, weich(.40, .47, p) * (1 - weich(.58, .64, p))); zeig(s2, weich(.80, .88, p));
}
if (!still) ScrollTrigger.create({ trigger: flug, start: 'top top', end: 'bottom bottom', onUpdate: s => { ziel = s.progress; } });
new IntersectionObserver(e => { sicht = e[0].isIntersecting; }).observe(b); addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; } }, { passive: true });

(async () => {
  let r; try { r = maler(canvas); } catch { return; } const s = new T.Scene(), kam = new T.PerspectiveCamera(26, 1, .03, 90), [, m] = await Promise.all([umgebung(r, s, 1), laden(r)]); s.add(m.gruppe);
  const sonne = new T.DirectionalLight(0xffffff, 1.7); sonne.position.set(-5, 6, 2); const rand = new T.DirectionalLight(0xdfe9f5, 1.1); rand.position.set(4, 2.4, -6); s.add(sonne, rand);
  const passt = passend(r, kam, canvas), blick = new T.Vector3(), ort = new T.Vector3(), v = new T.Vector3();
  // Stationen: [Fortschritt, Ort xyz, Blick xyz, Drehung y, Neigung x]
  const breit = [[0, 0, 3.1, 11.8, 0, .06, 0, -.30, .10], [.36, .5, 14.6, 2.2, .5, 0, .1, 0, 0], [.44, .55, 15.2, .1, .55, 0, 0, 0, 0], [.60, .55, 15, .1, .55, 0, 0, 0, 0], [.86, 2.9, 1.75, 5.0, 1.75, -.1, 1.95, .12, 0], [1, 3.15, 1.35, 4.75, 1.85, -.1, 2.0, .18, 0]];
  const hochk = [[0, 0, 7.2, 22.5, 0, -.35, 0, -.34, .10], [.36, 0, 27, 3, 0, 0, .1, 0, 0], [.44, -.15, 28, .45, -.15, 0, .3, 0, 0], [.60, -.15, 27.5, .45, -.15, 0, .3, 0, 0], [.86, 3.2, 4.4, 8.2, 2.15, -.1, 2.0, .12, 0], [1, 3.4, 3.7, 7.6, 2.25, -.1, 2.05, .18, 0]];
  // Ansicht von oben: Das Pad fuellt hoechstens 68 % der Hoehe, und ueber ihm bleibt Platz fuer Kopfzeile und Masslinie (126 px)
  const OBEN = 126, UNTEN = 48; function einpassen() { const H = canvas.clientHeight || innerHeight, px = Math.min(H * .68, H - OBEN - UNTEN), hoehe = 5 * H / (2 * Math.tan(Math.PI * 13 / 180) * px), mitte = Math.max(H / 2, OBEN + px / 2), z = -(mitte - H / 2) * 5 / px;
    for (const [i, h] of [[1, .97], [2, 1], [3, .99]]) { breit[i][2] = hoehe * h; if (i > 1) { breit[i][3] = z + .1; breit[i][6] = z; } } }
  const lage = q => { const S = kam.aspect < .8 ? hochk : breit; let i = 0; while (i < S.length - 2 && q > S[i + 1][0]) i++; const t = weich(S[i][0], S[i + 1][0], q); return S[i].map((x, k) => lerp(x, S[i + 1][k], t)); };
  const punkt = (x, z) => { v.set(x, 0, z).project(kam); return [(v.x + 1) / 2 * canvas.clientWidth, (1 - v.y) / 2 * canvas.clientHeight]; };
  let t0 = performance.now(), start = 0, da = false;
  const zeichne = t => {
    const dt = Math.min(50, t - t0) / 1000; t0 = t; p += (ziel - p) * (1 - Math.exp(-dt * 8)); if (Math.abs(ziel - p) < .0002) p = ziel; if (!sicht) return; ebenen(); if (passt()) einpassen();
    start = Math.min(1, start + dt / 1.6); const an = 1 - (1 - start) ** 3, k = lage(p), ruhe = 1 - weich(.12, .40, p), schweb = still ? 0 : ruhe;
    ort.set(k[1] + mx * .7 * ruhe, k[2] - my * .5 * ruhe, k[3]); blick.set(k[4], k[5], k[6]); kam.position.copy(ort); kam.lookAt(blick);
    m.gruppe.rotation.y = k[7] + mx * .12 * ruhe + Math.sin(t / 2900) * .02 * schweb; m.gruppe.rotation.x = k[8] + Math.sin(t / 2300) * .014 * schweb; m.gruppe.position.y = Math.sin(t / 1900) * .05 * schweb - (1 - an) * .9; m.welle(t / 1000, schweb * .7);
    const ma = weich(.43, .48, p) * (1 - weich(.58, .63, p)); zeig(massX, ma); zeig(massY, ma);
    if (ma > .01) { const [x0, y0] = punkt(-2.5, -2.5), [x1] = punkt(2.5, -2.5), [x2, y2] = punkt(-2.5, 2.5); massX.style.transform = `translate(${x0}px, ${y0 - 26}px)`; massX.style.width = x1 - x0 + 'px'; massY.style.transform = `translate(${Math.min(x0, x2) - 26}px, ${y0}px)`; massY.style.height = y2 - y0 + 'px'; }
    r.render(s, kam); if (!da) { da = true; b.classList.add('mit3d'); }
  };
  await r.compileAsync?.(s, kam).catch(() => {}); if (still) { start = 1; zeichne(performance.now() + 60); addEventListener('resize', () => zeichne(performance.now())); } else r.setAnimationLoop(zeichne);
})().catch(e => console.warn('3D nicht verfügbar', e));
// Ohne WebGL bewegen sich wenigstens Berg und Name
if (!still) { const nur = () => { if (b.classList.contains('mit3d')) return; p = ziel; ebenen(); requestAnimationFrame(nur); }; nur(); }
