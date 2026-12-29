// Besucherkarte ohne fremde Dienste: Natural Earth auf Canvas, Mercator. Drei Stufen: weit weg Länder, näher Kantone und Regionen, nah die Orte.
const lies = f => fetch(`/admin/karte/${f}`).then(r => r.json());
const my = la => { const s = Math.sin(Math.max(-85, Math.min(85, la)) * Math.PI / 180); return .5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI); }, mx = lo => lo / 360 + .5;
export const STUFEN = ['Länder', 'Kantone und Regionen', 'Orte'];
const AB_REGION = .16, AB_ORT = .0125;                          // so breit (Anteil der Weltkarte) ist der Ausschnitt höchstens, damit die Stufe gilt

// TopoJSON auspacken: Flächen als Path2D, dazu Ringe für «liegt der Punkt darin?» und der Rahmen der grössten Teilfläche
function entpacke(t, obj) {
  const { scale: [sx, sy], translate: [tx, ty] } = t.transform;
  const A = t.arcs.map(a => { let x = 0, y = 0; return a.map(([dx, dy]) => { x += dx; y += dy; return [mx(x * sx + tx), my(y * sy + ty)]; }); });
  const ring = r => { const p = []; for (const i of r) { const a = i < 0 ? A[~i].slice().reverse() : A[i]; for (let k = p.length ? 1 : 0; k < a.length; k++) p.push(a[k]); } return p; };
  return t.objects[obj].geometries.filter(g => g.type && g.arcs).map(g => {
    const P = new Path2D(), b = [1, 1, 0, 0], alle = [1, 1, 0, 0], R = []; let gross = 0;
    for (const poly of g.type === 'Polygon' ? [g.arcs] : g.arcs) {
      const c = [1, 1, 0, 0];
      for (const r of poly) { const pts = ring(r); R.push(pts); pts.forEach(([x, y], i) => { i ? P.lineTo(x, y) : P.moveTo(x, y); c[0] = Math.min(c[0], x); c[1] = Math.min(c[1], y); c[2] = Math.max(c[2], x); c[3] = Math.max(c[3], y); }); P.closePath(); }
      for (const i of [0, 1]) { alle[i] = Math.min(alle[i], c[i]); alle[i + 2] = Math.max(alle[i + 2], c[i + 2]); }
      const f = (c[2] - c[0]) * (c[3] - c[1]); if (f > gross) { gross = f; b.splice(0, 4, ...c); }
    }
    return { ...g.properties, P, R, b, alle };
  });
}
function drin(l, x, y) {
  const a = l.alle; if (x < a[0] || x > a[2] || y < a[1] || y > a[3]) return false; let ja = false;
  for (const r of l.R) for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if (yi > y !== yj > y && x < (xj - xi) * (y - yi) / (yj - yi) + xi) ja = !ja; }
  return ja;
}
const RAMPE = [[203, 212, 221], [157, 170, 184], [108, 123, 140], [66, 80, 97], [31, 41, 55]];
const farbe = t => { const p = Math.max(0, Math.min(1, t)) * (RAMPE.length - 1), i = Math.min(RAMPE.length - 2, Math.floor(p)), f = p - i; return `rgb(${RAMPE[i].map((v, k) => Math.round(v + (RAMPE[i + 1][k] - v) * f)).join()})`; };
const kurz = n => n.replace(/^(Kanton|Woiwodschaft|Département|Komitat|Provinz|Okres) /, '').replace(/s? län$| kraj$/, '');
const SCHRIFT = '"Segoe UI", system-ui, -apple-system, Roboto, sans-serif', zahl = n => Number(n).toLocaleString('de-CH');
let basis = null, fein = null, laedt = null;
const holeFein = () => laedt ||= Promise.all(['europa.json', 'kantone.json', 'regionen.json', 'seen.json', 'orte.json'].map(lies)).then(([e, k, r, s, o]) => {
  fein = { europa: entpacke(e, 'l'), regionen: [...entpacke(k, 'r'), ...entpacke(r, 'r')], seen: entpacke(s, 's'), orte: o.map(([n, lo, la, ra]) => ({ n, x: mx(lo), y: my(la), r: ra })).sort((a, b) => a.r - b.r) };
}).catch(e => { laedt = null; throw e; });

export async function karte(feld, daten, beiStufe = () => {}) {
  basis ||= entpacke(await lies('laender.json'), 'l');
  const c = feld.querySelector('canvas'), g = c.getContext('2d'), tipp = feld.querySelector('.tipp'), leg = feld.querySelector('.leg');
  let W = 0, H = 0, dpr = 1, x = .5, y = .36, z = 1, lauf = 0, flug = 0, D = daten, L = new Map(), REG = null, maus = null, zu = false, letzte = -1;
  const gross = () => Math.max(W, H * 1.35), S = () => gross() * z, spanne = () => W / S(), stufe = () => spanne() > AB_REGION ? 0 : spanne() > AB_ORT ? 1 : 2, fuerSpanne = s => W / (s * gross());

  // Orte zu Kantonen und Regionen zusammenzählen: zuerst nach Lage, sonst nach Name
  function regionen() {
    if (REG || !fein) return REG || []; const M = new Map();
    for (const o of D.orte) {
      const px = mx(o.lon), py = my(o.lat), f = fein.regionen.find(r => r.i === o.land && drin(r, px, py)) || fein.regionen.find(r => r.i === o.land && o.region && kurz(r.n) === kurz(o.region)), name = f ? kurz(f.n) : o.region || o.ort, k = `${o.land}|${name}`, m = M.get(k) || { land: o.land, name, f, n: 0, b: 0, orte: 0, sx: 0, sy: 0 };
      m.n += o.n; m.b += o.b; m.orte++; m.sx += px * o.n; m.sy += py * o.n; M.set(k, m);
    }
    return REG = [...M.values()].map(m => ({ ...m, x: m.sx / m.n, y: m.sy / m.n })).sort((a, b) => b.n - a.n);
  }
  const setze = d => { D = d; REG = null; L = new Map(d.laender.map(l => [l.land, l])); male(); };
  const auf = (px, py) => [(px - x) * S() + W / 2, (py - y) * S() + H / 2], welt = (sx, sy) => [(sx - W / 2) / S() + x, (sy - H / 2) / S() + y];
  const halte = () => { z = Math.max(1, Math.min(5000, z)); x = Math.max(.02, Math.min(.98, x)); y = Math.max(.08, Math.min(.8, y)); };
  const da = b => { const [a0, b0] = welt(0, 0), [a1, b1] = welt(W, H); return b[2] >= a0 && b[0] <= a1 && b[3] >= b0 && b[1] <= b1; };
  const radius = n => 5 + Math.sqrt(n / Math.max(1, ...D.orte.map(o => o.n))) * Math.min(22, 10 + Math.log2(z));

  function male() { cancelAnimationFrame(lauf); lauf = requestAnimationFrame(zeichne); }
  function zeichne() {
    if (zu || !W) return; const s = S(), st = stufe(), strich = w => { g.lineWidth = w / s; };
    if (st && !fein) holeFein().then(() => { REG = null; male(); }).catch(() => {});
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#e9eef2'; g.fillRect(0, 0, W, H); g.setTransform(s * dpr, 0, 0, s * dpr, (W / 2 - x * s) * dpr, (H / 2 - y * s) * dpr); g.lineJoin = 'round';
    const max = Math.max(1, ...D.laender.map(l => l.n)), rg = st ? regionen() : [], rmax = Math.max(1, ...rg.map(r => r.n)), naheLaender = st && fein ? fein.europa : [], EU = new Set(naheLaender.map(l => l.i));
    for (const l of basis) { if (!da(l.alle) || EU.has(l.i)) continue; const v = L.get(l.i); g.fillStyle = !st && v ? farbe(Math.sqrt(v.n / max)) : '#fff'; g.fill(l.P); g.strokeStyle = st ? '#9aa5b1' : '#c5cdd5'; strich(st ? 1 : .7); g.stroke(l.P); }
    if (naheLaender.length) {
      for (const l of naheLaender) if (da(l.alle)) { g.fillStyle = '#fff'; g.fill(l.P); }
      if (st === 1) for (const r of rg) if (r.f && da(r.f.alle)) { g.fillStyle = farbe(Math.sqrt(r.n / rmax)); g.fill(r.f.P); }
      for (const r of fein.regionen) if ((r.b[2] - r.b[0]) * s > 14 && da(r.alle)) { g.strokeStyle = r.i === 'CH' || r.i === 'LI' ? '#b4bec8' : '#cfd6dd'; strich(.9); g.stroke(r.P); }
      if (z > 14) { g.fillStyle = '#d5e0e8'; for (const e of fein.seen) if (da(e.alle)) g.fill(e.P); }
      for (const l of naheLaender) if (da(l.alle)) { g.strokeStyle = '#6b7885'; strich(1.3); g.stroke(l.P); }
    }
    beschrifte(st, max, rg, rmax);
    leg.innerHTML = st === 2 ? 'Kreis: Aufrufe aus diesem Ort' : `1 <i></i> ${zahl(st ? rmax : max)} Aufrufe je ${st ? 'Region' : 'Land'}`;
    c.dataset.stufe = st; c.dataset.zoom = z.toFixed(2); if (st !== letzte) { letzte = st; beiStufe(st); }
  }
  function beschrifte(st, max, rg, rmax) {
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.textAlign = 'center'; const belegt = [];
    const frei = (a, b, w, h) => { if (belegt.some(r => a < r[2] && a + w > r[0] && b < r[3] && b + h > r[1])) return false; belegt.push([a, b, a + w, b + h]); return true; }, sichtbar = (px, py, r = 40) => px > -r && px < W + r && py > -r && py < H + r;
    const schrift = (t, px, py, col = '#17191c', halo = 3.5) => { g.lineWidth = halo; g.lineJoin = 'round'; g.strokeStyle = 'rgba(255,255,255,.92)'; g.strokeText(t, px, py); g.fillStyle = col; g.fillText(t, px, py); };
    const kreis = (px, py, r) => { g.beginPath(); g.arc(px, py, r, 0, 7); g.fillStyle = 'rgba(31,41,55,.84)'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#fff'; g.stroke(); };
    // Name in der Fläche: hell auf dunkel, wenn er hineinpasst, sonst mit weissem Rand
    const inFlaeche = (t, px, py, breite, dunkel) => { const w = g.measureText(t).width; if (breite < 16) { if (!sichtbar(px, py) || !frei(px - w / 2 - 3, py + 5, w + 6, 16)) return; g.beginPath(); g.arc(px, py, 4, 0, 7); g.fillStyle = '#17191c'; g.fill(); g.lineWidth = 1.5; g.strokeStyle = '#fff'; g.stroke(); return schrift(t, px, py + 17); } if (!sichtbar(px, py) || !frei(px - w / 2 - 3, py - 11, w + 6, 16)) return; if (dunkel && breite > w + 6) { g.fillStyle = '#fff'; g.fillText(t, px, py); } else schrift(t, px, py); };
    if (!st) { g.font = `600 12px ${SCHRIFT}`; for (const l of D.laender) { const b = basis.find(q => q.i === l.land); if (b) inFlaeche(`${l.name} ${zahl(l.n)}`, ...auf(mx(b.x), my(b.y)), (b.b[2] - b.b[0]) * S(), Math.sqrt(l.n / max) > .42); } return; }
    if (st === 1) {
      for (const r of rg) if (!r.f) { const [px, py] = auf(r.x, r.y), ra = 6 + Math.sqrt(r.n / rmax) * 14; if (sichtbar(px, py)) { kreis(px, py, ra); belegt.push([px - ra, py - ra, px + ra, py + ra]); } }
      for (const r of rg) {
        g.font = `600 13px ${SCHRIFT}`; const t = `${r.name} ${zahl(r.n)}`; if (!r.f) { const [px, py] = auf(r.x, r.y), w = g.measureText(t).width, ra = 6 + Math.sqrt(r.n / rmax) * 14; if (sichtbar(px, py) && frei(px - w / 2, py + ra + 3, w, 15)) schrift(t, px, py + ra + 15); continue; }
        const [a, b, a1, b1] = r.f.b; inFlaeche(t, ...auf((a + a1) / 2, (b + b1) / 2), (a1 - a) * S() * .8, Math.sqrt(r.n / rmax) > .42);
      }
      g.font = `600 13px ${SCHRIFT}`; const mitOrt = new Set(D.orte.map(o => o.land)); for (const l of D.laender) { const b = !mitOrt.has(l.land) && basis.find(q => q.i === l.land); if (b) inFlaeche(`${l.name} ${zahl(l.n)}`, ...auf(mx(b.x), my(b.y)), (b.b[2] - b.b[0]) * S(), false); } return;
    }
    const O = D.orte.map(o => ({ o, p: auf(mx(o.lon), my(o.lat)), r: radius(o.n) })).filter(({ p, r }) => sichtbar(...p, r)).sort((a, b) => b.r - a.r);
    for (const { p, r } of O) { kreis(...p, r); belegt.push([p[0] - r, p[1] - r, p[0] + r, p[1] + r]); }
    g.font = `600 13px ${SCHRIFT}`;
    for (const { o, p, r } of O) { const t = `${o.ort} ${zahl(o.n)}`, w = g.measureText(t).width; for (const [dx, dy] of [[0, r + 14], [r + 5 + w / 2, 4], [0, -r - 6], [-r - 5 - w / 2, 4]]) if (frei(p[0] + dx - w / 2 - 1, p[1] + dy - 11, w + 2, 14)) { schrift(t, p[0] + dx, p[1] + dy, '#17191c', 4); break; } }
    if (!fein) return; const tiefe = Math.log2(z) - 1.2; let n = 0; g.font = `400 12px ${SCHRIFT}`;
    for (const s of fein.orte) { if (s.r > tiefe || n > 60) break; const [px, py] = auf(s.x, s.y); if (px < 0 || px > W || py < 0 || py > H || D.orte.some(o => o.ort === s.n)) continue; const w = g.measureText(s.n).width; if (!frei(px - w / 2 - 6, py - 4, w + 12, 20)) continue; n++; g.beginPath(); g.arc(px, py, 1.8, 0, 7); g.fillStyle = '#8b96a2'; g.fill(); schrift(s.n, px, py + 14, '#66717d'); }
  }

  const zoome = (f, sx = W / 2, sy = H / 2) => { const [a, b] = welt(sx, sy); z *= f; halte(); const [p, q] = welt(sx, sy); x += a - p; y += b - q; halte(); zeige(); male(); };
  function flieg(nx, ny, nz) {
    cancelAnimationFrame(flug); const s = [x, y, Math.log(z)], e = [nx, ny, Math.log(Math.max(1, nz))], t0 = performance.now(), d = matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 380;
    const f = t => { const p = Math.max(0, Math.min(1, (t - t0) / d)), q = p * p * (3 - 2 * p); [x, y] = [0, 1].map(i => s[i] + (e[i] - s[i]) * q); z = Math.exp(s[2] + (e[2] - s[2]) * q); halte(); male(); if (p < 1) flug = requestAnimationFrame(f); }; flug = requestAnimationFrame(f);
  }
  const passt = ([a, b, a1, b1]) => .84 * Math.min(W / (a1 - a), H / (b1 - b)) / gross(), mitte = ([a, b, a1, b1]) => [(a + a1) / 2, (b + b1) / 2];
  const zuLand = i => { const l = basis.find(q => q.i === i); if (l) flieg(...mitte(l.b), Math.max(fuerSpanne(AB_REGION * .95), Math.min(900, passt(l.b)))); };
  const zuRegion = r => flieg(...(r.f ? mitte(r.f.b) : [r.x, r.y]), Math.max(fuerSpanne(AB_ORT * .95), Math.min(1500, r.f ? passt(r.f.b) : 0)));
  const zuOrt = o => flieg(mx(o.lon), my(o.lat), fuerSpanne(.0032)), heim = () => flieg(.5, .36, 1);
  // Knopf «Länder / Regionen / Orte»: dorthin, wo am meisten los ist
  const zuStufe = n => { const ist = stufe(); if (n === ist) return; if (!n) return heim(); if (ist > n) return flieg(x, y, fuerSpanne(AB_ORT * 2.2)); if (n === 1) { const l = D.laender[0]; return l ? zuLand(l.land) : flieg(mx(8.2), my(46.8), fuerSpanne(.03)); } const o = D.orte[0]; if (o) zuOrt(o); else flieg(mx(8.3), my(47.05), fuerSpanne(.008)); };

  function unter(sx, sy) {
    const st = stufe(), [a, b] = welt(sx, sy);
    if (st === 2) { let best = null; for (const o of D.orte) { const [px, py] = auf(mx(o.lon), my(o.lat)), d = Math.hypot(px - sx, py - sy), r = Math.max(14, radius(o.n)); if (d < r && (!best || d < best.d)) best = { o, d }; } return best && { ort: best.o }; }
    if (st === 1) { for (const r of regionen()) if (!r.f) { const [px, py] = auf(r.x, r.y); if (Math.hypot(px - sx, py - sy) < 22) return { region: r }; } const f = fein?.regionen.find(r => drin(r, a, b)); if (f) return { region: regionen().find(r => r.f === f) || { name: kurz(f.n), f, n: 0 } }; }
    const land = basis.find(l => drin(l, a, b)); return land && { land };
  }
  function zeige() {
    const u = maus && !zieht.size && unter(...maus); tipp.hidden = !u; if (!u) return;
    const anz = v => v?.n ? `${zahl(v.n)} ${v.n === 1 ? 'Aufruf' : 'Aufrufe'}${v.b ? `, ${zahl(v.b)} ${v.b === 1 ? 'Person' : 'Personen'}` : ''}` : 'keine Aufrufe', t = u.ort ? [[u.ort.ort, u.ort.region !== u.ort.ort && u.ort.region, u.ort.land].filter(Boolean).join(', '), anz(u.ort)] : u.region ? [u.region.name, anz(u.region)] : [u.land.d, anz(L.get(u.land.i))];
    tipp.replaceChildren(Object.assign(document.createElement('strong'), { textContent: t[0] }), document.createElement('br'), t[1]); tipp.style.left = Math.max(6, Math.min(W - tipp.offsetWidth - 8, maus[0] + 14)) + 'px'; tipp.style.top = Math.max(6, maus[1] - 50) + 'px';
  }
  const zieht = new Map(); let weg = 0; const pos = e => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  c.addEventListener('wheel', e => { if (z <= 1 && e.deltaY > 0) return; e.preventDefault(); cancelAnimationFrame(flug); zoome(Math.exp(-e.deltaY * (e.deltaMode ? 30 : 1) * (e.ctrlKey ? .01 : .0022)), ...pos(e)); }, { passive: false });
  c.addEventListener('pointerdown', e => { cancelAnimationFrame(flug); c.setPointerCapture(e.pointerId); if (!zieht.size) weg = 0; zieht.set(e.pointerId, pos(e)); c.classList.add('zieht'); });
  c.addEventListener('pointermove', e => {
    const p = pos(e); if (!zieht.has(e.pointerId)) { maus = e.pointerType === 'mouse' ? p : null; return zeige(); }
    const alt = zieht.get(e.pointerId), v = [...zieht.values()];
    if (v.length === 1) { x -= (p[0] - alt[0]) / S(); y -= (p[1] - alt[1]) / S(); weg += Math.hypot(p[0] - alt[0], p[1] - alt[1]); zieht.set(e.pointerId, p); halte(); male(); tipp.hidden = true; }
    else { const d0 = Math.hypot(v[0][0] - v[1][0], v[0][1] - v[1][1]); zieht.set(e.pointerId, p); const n = [...zieht.values()], d1 = Math.hypot(n[0][0] - n[1][0], n[0][1] - n[1][1]); weg = 99; if (d0 > 4) zoome(d1 / d0, (n[0][0] + n[1][0]) / 2, (n[0][1] + n[1][1]) / 2); }
  });
  const los = e => {
    if (!zieht.delete(e.pointerId)) return; if (!zieht.size) c.classList.remove('zieht'); if (weg >= 6 || e.type !== 'pointerup') return;
    const u = unter(...pos(e)); if (u?.land) zuLand(u.land.i); else if (u?.region) zuRegion(u.region); else if (u?.ort) { maus = pos(e); zeige(); }
  };
  c.addEventListener('pointerup', los); c.addEventListener('pointercancel', los); c.addEventListener('pointerleave', () => { maus = null; tipp.hidden = true; });
  c.addEventListener('keydown', e => { const s = 60 / S(), t = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] }[e.key]; if (t) { x += t[0]; y += t[1]; halte(); male(); } else if (e.key === '+') zoome(1.6); else if (e.key === '-') zoome(1 / 1.6); else if (e.key === '0') heim(); else return; e.preventDefault(); });
  feld.querySelectorAll('[data-k]').forEach(b => { b.onclick = () => b.dataset.k === 'welt' ? heim() : flieg(x, y, z * (b.dataset.k === 'rein' ? 2.2 : 1 / 2.2)); });
  const ro = new ResizeObserver(() => { W = c.clientWidth; H = c.clientHeight; dpr = Math.min(2, devicePixelRatio); c.width = W * dpr; c.height = H * dpr; male(); }); ro.observe(c); setze(daten);
  return { setze, zuLand, zuRegion, zuOrt, zuStufe, heim, regionen: async () => { await holeFein(); return regionen(); }, ende: () => { zu = true; ro.disconnect(); cancelAnimationFrame(flug); }, stand: () => ({ x, y, z, stufe: stufe() }) };
}
