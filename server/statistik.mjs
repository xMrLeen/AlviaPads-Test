// Hilfen für die Besucherstatistik: Zeitraum in Stunden, Tagen oder Monaten, Namen für Länder und Herkunft.
import { landName } from './i18n.mjs';
const t2 = n => String(n).padStart(2, '0');
/** Ein Tag zeigt Stunden, bis 120 Tage zeigt Tage, darüber Monate. sql passt zu strftime, liste ist lückenlos. */
export function zeitraum(tage, jetzt = new Date()) {
  const heute = new Date(jetzt); heute.setHours(0, 0, 0, 0);
  if (tage === 1) return { takt: 'stunde', seit: +heute, sql: '%H', liste: Array.from({ length: 24 }, (_, i) => ({ t: t2(i), name: `${i} Uhr` })) };
  if (tage <= 120) { const liste = Array.from({ length: tage }, (_, i) => { const d = new Date(heute); d.setDate(d.getDate() - (tage - 1 - i)); return { t: d.toLocaleDateString('sv'), name: d.toLocaleDateString('de-CH', { day: 'numeric', month: 'short' }) }; }), a = new Date(heute); a.setDate(a.getDate() - (tage - 1)); return { takt: 'tag', seit: +a, sql: '%Y-%m-%d', liste }; }
  const n = Math.max(2, Math.round(tage / 30.4)), monat = i => new Date(heute.getFullYear(), heute.getMonth() - (n - 1 - i), 1);
  return { takt: 'monat', seit: +monat(0), sql: '%Y-%m', liste: Array.from({ length: n }, (_, i) => { const d = monat(i); return { t: `${d.getFullYear()}-${t2(d.getMonth() + 1)}`, name: d.toLocaleDateString('de-CH', { month: 'short', year: '2-digit' }) }; }) };
}
const BEKANNT = [[/(^|\.)google\.|googlequicksearchbox|^google$/, 'Google'], [/(^|\.)bing\.com$/, 'Bing'], [/(^|\.)duckduckgo\.com$/, 'DuckDuckGo'], [/(^|\.)ecosia\.org$/, 'Ecosia'], [/tiktok|musically/, 'TikTok'], [/instagram/, 'Instagram'], [/facebook|^fb$|(^|\.)fb\.(com|me)$/, 'Facebook'], [/youtube|^youtu\.be$/, 'YouTube'], [/(^|\.)reddit\.com$|^reddit$/, 'Reddit'], [/^t\.co$|(^|\.)twitter\.com$|(^|\.)x\.com$/, 'X'], [/discord/, 'Discord'], [/twitch/, 'Twitch'], [/whatsapp|^wa\.me$/, 'WhatsApp'], [/(^|\.)digitec\.ch$/, 'Digitec']];
/** Aus Adressen werden Namen, gleiche Quellen zusammengezählt. Leer heisst: kein Link davor (Adresse getippt, Lesezeichen, manche Apps). */
export function quellen(reihen) { const M = new Map(); for (const { k, n } of reihen) { const name = !k ? 'Direkt aufgerufen' : BEKANNT.find(([re]) => re.test(k))?.[1] || k; M.set(name, (M.get(name) || 0) + n); } return [...M].map(([k, n]) => ({ k, n })).sort((a, b) => b.n - a.n).slice(0, 12); }
export const mitNamen = a => a.map(x => ({ ...x, name: landName(x.land) }));
