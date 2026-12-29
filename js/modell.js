// Das ALVIA-Pad in Echtzeit. Einheit 1 = 100 mm, y zeigt nach oben, Mitte = 0, Logo bei +x/+z. Geometrie und Hoehenbilder aus entwurf/render/web.py.
import * as T from '/AlviaPads-Test/vendor/three.js';
const L = new T.TextureLoader(), klein = matchMedia('(max-width: 900px)').matches, V2 = (x, y) => new T.Vector2(x, y);
const lade = f => new Promise((ja, nein) => L.load(`/AlviaPads-Test/modell/${f}`, t => { t.colorSpace = T.NoColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; ja(t); }, undefined, nein));
export function maler(canvas, durchsichtig = true) {
  const r = new T.WebGLRenderer({ canvas, antialias: true, alpha: durchsichtig, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(devicePixelRatio, klein ? 2 : 1.75)); r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1; return r; }

// Kuehles Morgenlicht, gerechnet statt geladen: heller Himmel, ein grosses Fenster links hinten, heller Grund. Dazu eine Sonne, die Gewebe und Garn zeichnet.
export async function umgebung(r, szene, staerke = 1) {
  const s = new T.Scene(), kugel = new T.Mesh(new T.SphereGeometry(50, 48, 32), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 p; float w(vec3 d, vec3 m, float a, float b){ return smoothstep(a, b, dot(d, normalize(m))); }
      void main(){ vec3 d = normalize(p); float h = d.y; vec3 c = mix(vec3(.33,.345,.365), vec3(.67,.70,.745), smoothstep(-.05, .9, h)); c = mix(c, vec3(.80,.81,.83), smoothstep(.02, -.35, h));
        c += vec3(7.,6.9,6.7) * w(d, vec3(-.62,.62,-.55), .945, .975); c += vec3(2.25,2.3,2.4) * w(d, vec3(.75,.35,-.75), .93, .98); c += vec3(.87,.9,.95) * w(d, vec3(.1,.5,1.), .80, .98);
        gl_FragColor = vec4(c, 1.); }` }));
  s.add(kugel); const p = new T.PMREMGenerator(r); szene.environment = p.fromScene(s, 0, .1, 100).texture; szene.environmentIntensity = staerke; kugel.geometry.dispose(); kugel.material.dispose(); p.dispose();
  const sonne = new T.DirectionalLight(0xfff6ea, 2.2 * staerke); sonne.name = 'Sonne'; sonne.position.set(-4, 4.2, -3.4); szene.add(sonne, sonne.target); return sonne; }

// Hoehenbild -> gepackte Karte auf der Grafikkarte: RG Normale, B Farbwert, A Hoehe. Mit Mipmaps, darum flimmert von weitem nichts.
function karte(r, h, f, mmx, mmy, tiefe, farbe) {
  const b = h.image.width, n = h.image.height, ziel = new T.WebGLRenderTarget(b, n, { depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, anisotropy: Math.min(16, r.capabilities.getMaxAnisotropy()) });
  const m = new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { h: { value: h }, f: { value: f || h }, k: { value: V2(tiefe * b / mmx / 2, tiefe * n / mmy / 2) }, e: { value: V2(1 / b, 1 / n) } },
    vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `varying vec2 u; uniform sampler2D h, f; uniform vec2 k, e; float H(float x, float y){ return texture2D(h, u + vec2(x, y) * e).g; }
      void main(){ float c = H(0., 0.), v = texture2D(f, u).g; vec2 g = vec2(H(-1., 0.) - H(1., 0.), H(0., -1.) - H(0., 1.)) * k; vec3 N = normalize(vec3(g, 1.)); gl_FragColor = vec4(N.xy * .5 + .5, ${farbe}, c); }` });
  const q = new T.Mesh(new T.PlaneGeometry(2, 2), m), s = new T.Scene(), alt = r.getRenderTarget(), ton = r.toneMapping; q.frustumCulled = false; s.add(q); r.toneMapping = T.NoToneMapping; r.setRenderTarget(ziel); r.render(s, new T.Camera()); r.setRenderTarget(alt); r.toneMapping = ton; q.geometry.dispose(); m.dispose(); h.dispose(); f?.dispose(); return ziel.texture; }

const welleU = { wZeit: { value: 0 }, wStark: { value: 0 } };
// Hub der schwebenden Flaeche und seine Ableitung nach x und z: alle Lagen folgen derselben Welle, die Dicke bleibt.
const WELLE = `uniform float wZeit, wStark;
  vec3 welle(vec2 p){ float a = p.x*.92 + p.y*.38 - wZeit*.85, b = p.y*1.05 - p.x*.33 + wZeit*.62 + 1.3, c = (p.x+p.y)*1.7 - wZeit*1.1;
    return wStark * vec3(.105*sin(a) + .075*sin(b) + .018*sin(c), .105*.92*cos(a) - .075*.33*cos(b) + .018*1.7*cos(c), .105*.38*cos(a) + .075*1.05*cos(b) + .018*1.7*cos(c)); }`;
function stoffmaterial(o, pk, mm, zusatz = {}, kopf = '', koerper = '') {
  const m = new T.MeshPhysicalMaterial({ ...o, normalMap: pk }), uni = { pk: { value: pk }, mm: { value: mm }, ...zusatz, ...welleU };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, uni);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${WELLE}`).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n vec3 wl = welle(position.xz); objectNormal = normalize(vec3(objectNormal.x - wl.y*objectNormal.y, objectNormal.y, objectNormal.z - wl.z*objectNormal.y));').replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed.y += wl.x;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n uniform sampler2D pk; uniform vec2 mm; float glanz = 1., nah = 1., fuge = 1.; ${kopf}`)
      .replace('#include <map_fragment>', `vec2 pu = vNormalMapUv * mm; vec4 g = texture2D(pk, pu); float ton = g.b; ${koerper}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(roughness * glanz, .05, 1.);')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= fuge; reflectedLight.directDiffuse *= mix(1., fuge, .5); reflectedLight.indirectSpecular *= fuge; reflectedLight.directSpecular *= fuge;')
      .replace('#include <normal_fragment_maps>', 'vec2 nxy = (g.rg * 2. - 1.) * normalScale * nah; normal = normalize(tbn * vec3(nxy, sqrt(max(.04, 1. - dot(nxy, nxy)))));'); };
  m.customProgramCacheKey = () => kopf + koerper; return m; }

// Gepackte Zahlen aus dem glb in gewoehnliche Felder
function offen(o) { const a = o.geometry.attributes, n = a.position.count, p = new Float32Array(n * 3), q = new Float32Array(n * 3), u = new Float32Array(n * 2), k = o.scale.x, g = new T.BufferGeometry(); for (let i = 0; i < n; i++) { p[i*3] = a.position.getX(i) * k; p[i*3+1] = a.position.getY(i) * k; p[i*3+2] = a.position.getZ(i) * k; q[i*3] = a.normal.getX(i); q[i*3+1] = a.normal.getY(i); q[i*3+2] = a.normal.getZ(i); u[i*2] = a.uv.getX(i); u[i*2+1] = a.uv.getY(i); }
  g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(q, 3)); g.setAttribute('uv', new T.BufferAttribute(u, 2)); g.setIndex(o.geometry.index); return g; }
// Die Randkachel (12 Stiche, gerade) einmal rundum an der Nadellinie entlang legen, an den Ecken aufgefaechert
function umlegen(o, X) {
  const g = offen(o), P = g.attributes.position.array, N = g.attributes.normal.array, U = g.attributes.uv.array, I = g.index.array, n = P.length / 3, z = Math.round(X.umfang / X.laenge), p = new Float32Array(n * z * 3), q = new Int8Array(n * z * 4), u = new Float32Array(n * z * 2), ix = new Uint32Array(I.length * z), G = 2 * (X.nl - X.nr), Q = Math.PI * X.nr / 2, m = X.nl - X.nr;
  for (let t = 0; t < z; t++) { for (let i = 0; i < n; i++) { let s = P[i*3] + t * X.laenge; const f = Math.floor(s / (G + Q) + 1e-9), e = s - f * (G + Q), w = e > G ? (e - G) / X.nr : 0, sw = Math.sin(w), cw = Math.cos(w), r = X.nr + P[i*3+1], x = (e > G ? m : e - m) + sw * r, y = -m - cw * r, c = [1, 0, -1, 0][f & 3], d = [0, 1, 0, -1][f & 3], k = t * n + i;
      const nx = cw * N[i*3] + sw * N[i*3+1], ny = sw * N[i*3] - cw * N[i*3+1]; p[k*3] = x * c - y * d; p[k*3+1] = P[i*3+2]; p[k*3+2] = -(x * d + y * c); q[k*4] = 127 * (nx * c - ny * d); q[k*4+1] = 127 * N[i*3+2]; q[k*4+2] = -127 * (nx * d + ny * c); u[k*2] = U[i*2]; u[k*2+1] = U[i*2+1]; }
    for (let i = 0; i < I.length; i++) ix[t * I.length + i] = I[i] + t * n; }
  const a = new T.BufferGeometry(); a.setAttribute('position', new T.BufferAttribute(p, 3)); a.setAttribute('normal', new T.BufferAttribute(q, 4, true)); a.setAttribute('uv', new T.BufferAttribute(u, 2)); a.setIndex(new T.BufferAttribute(ix, 1)); return a; }

export async function laden(r) {
  const k = klein ? '-k' : '', [glb, sh, bh, fh, rh, rf, wo, lo] = await Promise.all([new T.GLTFLoader().loadAsync('/AlviaPads-Test/modell/pad.glb'), ...[`stoff_h${k}`, 'boden_h', 'schaum_h', `rand_h${k}`, `rand_f${k}`, 'wolke', 'logo'].map(n => lade(n + '.webp'))]);
  const X = glb.asset.extras, B = 500, kS = karte(r, sh, null, ...X.stoff, .16, 'pow(c, 1.5) * 1.35 + .04'), kB = karte(r, bh, null, X.boden, X.boden, .30, '.12 + .72 * smoothstep(.0, .75, c)'), kF = karte(r, fh, null, X.schaum, X.schaum, .11, '.12 + .80 * c'), kR = karte(r, rh, rf, X.laenge * 100, X.randHoch, X.randTiefe, 'v');
  lo.wrapS = lo.wrapT = T.ClampToEdgeWrapping; lo.anisotropy = 8; const [lx, ly, lb, lh] = X.logo;
  const mat = {
    // Tuch: matt, fast schwarz, mit ruhiger Wolkigkeit; das Logo ist gedruckt, die Poren scheinen durch
    Stoff: stoffmaterial({ roughness: .80, specularIntensity: .30, sheen: .05, sheenRoughness: .55, sheenColor: 0xccd4e6, normalScale: V2(1, 1) }, kS, V2(B / X.stoff[0], B / X.stoff[1]), { logo: { value: lo }, wolke: { value: wo }, feld: { value: new T.Vector4(lx / B + .5, ly / B + .5, lb / B, lh / B) } }, 'uniform sampler2D logo, wolke; uniform vec4 feld;',
      `float w = texture2D(wolke, vNormalMapUv).g; diffuseColor.rgb = vec3(.0236,.0230,.0238) * (.35 + 1.45*ton) * (.88 + .26*w); fuge = .25 + 1.1*ton; vec2 lu = (vNormalMapUv - feld.xy) / feld.zw; vec4 lg = texture2D(logo, lu); float ld = (lg.g - .5) * 1.2, aa = max(length(vec2(dFdx(vNormalMapUv.x), dFdy(vNormalMapUv.y))) * 500., .012); float tinte = (vNormalMapUv.x < 1.5 ? 1. : 0.) * step(0., lu.x) * step(lu.x, 1.) * step(0., lu.y) * step(lu.y, 1.) * mix(smoothstep(-aa*.6, aa*.6, ld), lg.r, smoothstep(.08, .2, aa)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.80,.82,.84) * (.83 + .26*min(ton, .7)), tinte); glanz = mix(1., .75, tinte); nah = mix(1., .45, tinte);`),
    Schaum: stoffmaterial({ roughness: .9, specularIntensity: .3 }, kF, V2(B / X.schaum, B / X.schaum), {}, '', 'float sn = step(3.5, vNormalMapUv.x); vec4 g2 = texture2D(pk, pu * .37 + .31); ton = mix(ton * .6 + g2.b * .4, texture2D(pk, pu * .7).b, sn); diffuseColor.rgb = vec3(.098,.100,.105) * (.3 + 1.05*ton) * (1. + .9*sn); fuge = .35 + .75*ton;'),
    Boden: stoffmaterial({ roughness: .56, specularIntensity: .8 }, kB, V2(B / X.boden, B / X.boden), {}, '', 'float ob = step(vNormalMapUv.x, 1.5); ton = mix(ton, .52, ob); nah = 1. - .88*ob; diffuseColor.rgb = vec3(.046,.046,.048) * (.12 + 1.5*ton); fuge = .15 + 1.1*ton; glanz = 1. + .5*ob;'),
    Rand: stoffmaterial({ roughness: .36, specularIntensity: .22, normalScale: V2(.62, .62) }, kR, V2(1, 1), {}, '', 'diffuseColor.rgb = vec3(.0125,.0125,.0131) * (.1 + 1.9*ton); glanz = 1.2 - .45*ton; fuge = smoothstep(.04, .55, ton);') };
  const gruppe = new T.Group(), teile = {}, netz = n => glb.scene.getObjectByName(n), gross = new T.Sphere(new T.Vector3(), 4.2);
  for (const n of ['Stoff', 'Schaum', 'Boden']) { const g = offen(netz(n)); g.boundingSphere = gross.clone(); teile[n] = new T.Mesh(g, mat[n]); }
  { const g = umlegen(netz(klein ? 'Rand_k' : 'Rand'), X); g.boundingSphere = gross.clone(); teile.Rand = new T.Mesh(g, mat.Rand); }
  for (const [n, o] of Object.entries(teile)) { o.name = n; gruppe.add(o); }
  gruppe.userData.dreiecke = Object.values(teile).reduce((s, o) => s + o.geometry.index.count / 3, 0);
  return { gruppe, teile, heb: (n, d) => { if (teile[n]) teile[n].position.y = d; }, welle: (t, s) => { welleU.wZeit.value = t; welleU.wStark.value = s; } }; }

// Weicher Schatten zum Unterlegen: Ebene unter dem Pad. schatten().material.uniforms: staerke 0..1, weite (Unschaerfe in Einheiten), farbe
export function schatten(staerke = .55, weite = .55) {
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, uniforms: { staerke: { value: staerke }, weite: { value: weite }, farbe: { value: new T.Color(0x1c2733) } },
    vertexShader: 'varying vec2 p; void main(){ p = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 p; uniform float staerke, weite; uniform vec3 farbe; float rr(vec2 q){ q = abs(q) - 2.275; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - .225; }
      void main(){ float d = rr(p), a = 1. - smoothstep(-weite, weite*1.5, rr(p - vec2(.10, .12)*weite*2.)), k = 1. - smoothstep(-.02, .16, d); a = staerke * (a*a*.75 + k*.35*exp(-weite*1.2)); gl_FragColor = vec4(farbe, min(a, 1.)); #include <colorspace_fragment>
 }`.replace(' #include', '\n#include') });
  const g = new T.PlaneGeometry(9, 9).rotateX(-Math.PI / 2), o = new T.Mesh(g, m); o.position.y = -.024; o.renderOrder = -1; o.name = 'Schatten'; return o; }
export function passend(r, kam, canvas) { let W = 0, H = 0; return () => { const b = canvas.clientWidth, h = canvas.clientHeight; if (b && (b !== W || h !== H)) { W = b; H = h; r.setSize(b, h, false); kam.aspect = b / h; kam.updateProjectionMatrix(); return true; } }; }
export const weich = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }; export const lerp = (a, b, t) => a + (b - a) * t; export { T, klein };
