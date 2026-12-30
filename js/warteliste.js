// Warteliste: ein Knopf, dann E-Mail. Gespeichert und gemailt wird im Google-Skript (warteliste/Code.gs).
// Adresse der veröffentlichten Web-App (endet auf /exec).
const ZIEL = 'https://script.google.com/macros/s/AKfycbwHINsJGh4D88o2lo4h6gxz3vzzw74qtIIGtsxFXi2G6-aILt4Ibix88adHC85fur6rpA/exec';
const w = document.querySelector('[data-warte]'), knopf = w.querySelector('[data-oeffnen]'), form = w.querySelector('[data-form]'), stand = w.querySelector('[data-stand]');
const feld = form.elements.email, senden = form.querySelector('.knopf');
const fenster = w.querySelector('[data-dialog]'), oeffnen = () => { fenster.showModal(); if (!form.hidden) feld.focus(); };
knopf.addEventListener('click', oeffnen); document.querySelector('[data-hin]').addEventListener('click', oeffnen);
fenster.querySelector('[data-zu]').addEventListener('click', () => fenster.close()); fenster.addEventListener('click', e => { if (e.target === fenster) fenster.close(); });
form.addEventListener('submit', async e => {
  e.preventDefault(); const t = stand.dataset;
  if (!feld.value || !feld.checkValidity()) { stand.textContent = t.falsch; feld.focus(); return; }
  if (!ZIEL) { stand.textContent = t.aus; return; }
  senden.disabled = true; stand.textContent = t.sendet;
  try {
    const r = await fetch(ZIEL, { method: 'POST', body: new URLSearchParams({ email: feld.value.trim(), sprache: document.body.dataset.sprache, webseite: form.elements.webseite.value }), signal: AbortSignal.timeout(20000) });
    const j = await r.json(); if (!j.ok) throw new Error(j.fehler);
    stand.textContent = j.doppelt ? t.doppelt : j.ohneMail ? t.okkurz : t.ok; form.hidden = true;
  } catch (f) { stand.textContent = f.message === 'email' ? t.falsch : t.fehler; senden.disabled = false; }
});
