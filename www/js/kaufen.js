// Kaufbox: Menge, Bestand, in den Warenkorb
import { D, dazu, $, $$ } from './shop.js';
const box = $('[data-kauf]');
if (box) {
  const K = JSON.parse(box.dataset.kauf), feld = $('[data-menge]', box), max = Math.max(1, Math.min(D.maxMenge, K.bestand));
  const setze = n => { feld.value = Math.min(max, Math.max(1, parseInt(n, 10) || 1)); $('[data-minus]', box).disabled = +feld.value <= 1; $('[data-plus]', box).disabled = +feld.value >= max; };
  $('[data-minus]', box).onclick = () => setze(+feld.value - 1); $('[data-plus]', box).onclick = () => setze(+feld.value + 1); feld.addEventListener('change', () => setze(feld.value)); setze(1);
  $$('[data-kaufen]').forEach(b => b.addEventListener('click', () => {
    dazu({ slug: K.slug, menge: +feld.value }); $('.zettel')?.remove();
    const z = document.createElement('div'), s = document.createElement('span'), a = document.createElement('a'); z.className = 'zettel'; z.setAttribute('role', 'status'); s.textContent = D.t.gelegt; a.textContent = D.t.zumKorb; a.href = D.korbWeg; z.append(s, a); document.body.append(z); setTimeout(() => z.remove(), 7000);
  }));
  // Kaufleiste, sobald der grosse Knopf aus dem Bild ist und der Fuss noch nicht da
  const leiste = $('[data-kaufleiste]'), knopf = $('.kaufzeile .marke', box);
  if (leiste) { const f = () => leiste.classList.toggle('da', knopf.getBoundingClientRect().bottom < 60 && $('.fuss').getBoundingClientRect().top > innerHeight - 40); f(); addEventListener('scroll', f, { passive: true }); addEventListener('resize', f); }
}
