// E-Mails: Vorlagen, Postausgang und Versand direkt per SMTP (ohne Pakete).
import net from 'node:net'; import tls from 'node:tls'; import crypto from 'node:crypto';
import { tu, eins, alle, lies, auf, jetzt, protokoll } from './db.mjs'; import { chf, landName, weg } from './i18n.mjs';
export const ADDRESS = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]{1,64}@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.){1,8}(?:[a-z]{2,24}|xn--[a-z0-9-]{2,40})$/i;
const TIMEOUT = 15000, ANSWER_LIMIT = 64 * 1024;

/* An Error with .code:
     'account'      no mail account is set up
     'login'        the mail server does not accept the address and app password
     'recipient'    the mail server does not take mail for this address
     'unreachable'  no connection, no answer, or the mail was refused */
const fail = (code, detail) => Object.assign(new Error(`mail: ${detail || code}`), { code });

const connect = (secure, options) => new Promise((resolve, reject) => {
  const socket = secure ? tls.connect(options) : net.connect(options);
  socket.once('error', reject);
  socket.once(secure ? 'secureConnect' : 'connect', () => {
    socket.off('error', reject);
    resolve(socket);
  });
});

/* Reads the mail server's answers off a connection. One answer is one or more lines
   starting with the same three digits; the last has a space after them ("250 OK"),
   the ones before a dash ("250-SIZE …"). */
function listen(socket) {
  let text = '';
  let waiting = null;
  let broken = null;
  const settle = () => {
    if (!waiting) return;
    const answer = /^(?:\d{3}-[^\n]*\n)*(\d{3})(?: [^\n]*)?\r?\n/.exec(text);
    if (answer) {
      text = text.slice(answer[0].length);
      waiting.resolve({ code: Number(answer[1]), text: answer[0].trim().replace(/\s+/g, ' ').slice(0, 300) });
    } else if (broken) {
      waiting.reject(broken);
    } else {
      return;
    }
    waiting = null;
  };
  const stop = (error) => { broken = broken || error; settle(); };
  const onData = (chunk) => {
    text += chunk;
    if (text.length > ANSWER_LIMIT) stop(new Error('answer too long'));
    else settle();
  };
  socket.setEncoding('utf8');
  socket.on('data', onData);
  socket.on('error', stop);
  socket.on('close', () => stop(new Error('connection closed')));
  return {
    read: () => new Promise((resolve, reject) => { waiting = { resolve, reject }; settle(); }),
    release: () => socket.off('data', onData)
  };
}

/* A header with other than plain characters travels as "encoded words" (RFC 2047), each
   at most 75 characters long and never cut inside a character. Line ends cannot get in. */
function headerText(value, max) {
  const text = String(value).replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]+/g, ' ').trim().slice(0, max || 150);
  if (/^[\x20-\x7e]*$/.test(text) && !text.includes('=?')) return text;
  const words = [];
  let word = '';
  for (const character of text) {
    if (Buffer.byteLength(word + character) > 42) { words.push(word); word = ''; }
    word += character;
  }
  words.push(word);
  return words.map((entry) => `=?UTF-8?B?${Buffer.from(entry, 'utf8').toString('base64')}?=`).join('\r\n ');
}

// Text travels as base64, so any character is safe and no line can end the mail early.
const encoded = (text) => Buffer.from(String(text).replace(/\r?\n/g, '\r\n'), 'utf8').toString('base64').replace(/.{76}(?=.)/g, '$&\r\n');
const part = (type, text) => [`Content-Type: ${type}; charset=utf-8`, 'Content-Transfer-Encoding: base64', '', encoded(text)].join('\r\n');

// The mail as it goes over the wire: plain text, and the same as HTML if there is one.
function compose(from, message) {
  const headers = [
    `From: ${headerText(from.name || 'Alvia Pads', 80).replace(/^([^=].*)$/s, (x) => `"${x.replace(/["\\]/g, '')}"`)} <${from.user}>`,
    `To: <${message.to}>`,
    message.replyTo && ADDRESS.test(message.replyTo) ? `Reply-To: <${message.replyTo}>` : '',
    `Subject: ${headerText(message.subject)}`,
    `Date: ${new Date().toUTCString().replace('GMT', '+0000')}`,
    `Message-ID: <${crypto.randomUUID()}@${from.user.split('@')[1]}>`,
    'MIME-Version: 1.0',
    'Auto-Submitted: auto-generated'
  ].filter(Boolean).join('\r\n');
  if (!message.html) return `${headers}\r\n${part('text/plain', message.text)}`;
  const boundary = `alvia-${crypto.randomBytes(16).toString('hex')}`;
  return [
    headers,
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    '',
    `--${boundary}`, part('text/plain', message.text),
    `--${boundary}`, part('text/html', message.html),
    `--${boundary}--`
  ].join('\r\n');
}

async function deliver(from, message, hold) {
  // Port 587 starts in the open and switches to an encrypted connection before anything
  // is said (STARTTLS); every other port is encrypted from the first byte.
  // Unencrypted is possible in one case only: the test suite's own server on this computer.
  const open = from.host === '127.0.0.1' && process.env.ALVIA_TEST === '1';
  const upgrade = !open && from.port === 587;
  let socket;
  try {
    socket = await connect(!upgrade && !open, { host: from.host, port: from.port, servername: from.host });
  } catch (error) {
    throw fail('unreachable', error.message);
  }
  hold.socket = socket;
  let chat = listen(socket);
  // Sends one line (never logged: it may be the password) and wants one of `codes` back.
  const say = async (line, codes, what) => {
    if (line !== null) socket.write(`${line}\r\n`);
    let answer;
    try {
      answer = await chat.read();
    } catch (error) {
      throw fail('unreachable', error.message);
    }
    if (!codes.includes(answer.code)) throw fail(what || 'unreachable', answer.text);
    return answer;
  };

  await say(null, [220]);
  await say('EHLO alvia.localhost', [250]);
  if (upgrade) {
    await say('STARTTLS', [220]);
    chat.release();
    try {
      socket = await connect(true, { socket, servername: from.host });
    } catch (error) {
      throw fail('unreachable', error.message);
    }
    hold.socket = socket;
    chat = listen(socket);
    await say('EHLO alvia.localhost', [250]);
  }
  await say(`AUTH PLAIN ${Buffer.from(`\u0000${from.user}\u0000${from.pass}`, 'utf8').toString('base64')}`, [235], 'login');
  await say(`MAIL FROM:<${from.user}>`, [250]);
  await say(`RCPT TO:<${message.to}>`, [250, 251], 'recipient');
  await say('DATA', [354]);
  await say(`${compose(from, message)}\r\n.`, [250]);
  socket.write('QUIT\r\n');
}


export function konto(m = lies('mail')) { const pass = auf(m.pass || ''); return m.host && ADDRESS.test(m.user) && pass ? { host: m.host, port: Number(m.port) || 465, user: m.user, pass, name: m.absender } : null; }
export async function sende(von, brief) { const hold = { socket: null }; let t; const spaet = new Promise((_, r) => { t = setTimeout(() => r(fail('unreachable', 'keine Antwort')), TIMEOUT); });
  try { if (!ADDRESS.test(brief.to)) throw fail('recipient', 'Adresse ungültig'); await Promise.race([deliver(von, brief, hold), spaet]); } finally { clearTimeout(t); hold.socket?.destroy(); } }
export const GRUND = { login: 'Der Mailserver nimmt Adresse und Passwort nicht an. Bei Gmail braucht es ein App-Passwort.', recipient: 'Der Mailserver nimmt diese Empfängeradresse nicht an.', unreachable: 'Der Mailserver antwortet nicht. Server und Port prüfen.', account: 'Kein Mailkonto eingerichtet.' };

// Jede Mail landet zuerst im Postausgang (Tabelle mail), danach wird verschickt. Ohne Konto bleibt sie dort lesbar liegen.
export async function schicke({ an, betreff, text, art = '', antwort = '' }) {
  const id = Number(tu('INSERT INTO mail(zeit,an,betreff,text,html,antwort,status,art) VALUES(?,?,?,?,?,?,?,?)', jetzt(), an, betreff, text, huelle(text), antwort, 'wartet', art).lastInsertRowid); return nochmal(id); }
export async function nochmal(id) { const m = eins('SELECT * FROM mail WHERE id=?', id), von = konto(); if (!m) return null;
  if (!von) { tu("UPDATE mail SET status='liegt', fehler=? WHERE id=?", GRUND.account, id); return 'liegt'; }
  try { await sende(von, { to: m.an, subject: m.betreff, text: m.text, html: m.html, replyTo: m.antwort || lies('mail').antwort }); tu("UPDATE mail SET status='gesendet', fehler='', zeit=? WHERE id=?", jetzt(), id); protokoll('mail', 'System', `Mail an ${m.an}: ${m.betreff}`); return 'gesendet'; }
  catch (e) { const f = GRUND[e.code] || String(e.message); tu("UPDATE mail SET status='fehler', fehler=? WHERE id=?", f, id); protokoll('fehler', 'System', `Mail an ${m.an} ging nicht: ${f}`); return 'fehler'; } }
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const huelle = t => `<!doctype html><html><body style="margin:0;background:#f2f3f4;padding:28px 14px;font:16px/1.55 Helvetica,Arial,sans-serif;color:#17191c"><div style="max-width:560px;margin:auto;background:#fff;padding:32px 30px;border-radius:6px"><div style="font:700 22px Helvetica,Arial,sans-serif;letter-spacing:.12em;margin-bottom:24px">ALVIA</div>${esc(t).split('\n\n').map(p => `<p style="margin:0 0 16px">${p.replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" style="color:#17191c">$1</a>').replace(/\n/g, '<br>')}</p>`).join('')}</div></body></html>`;

// Feste Wörter der Mails, unabhängig von den Texten der Webseite
export const W = { de: { hallo: 'Guten Tag', versand: 'Versand', kostenlos: 'kostenlos', total: 'Total', lieferAn: 'Lieferung an', stand: 'Den Stand siehst du hier:', sendung: 'Sendungsnummer' }, en: { hallo: 'Hello', versand: 'Shipping', kostenlos: 'free', total: 'Total', lieferAn: 'Delivery to', stand: 'You can check the status here:', sendung: 'Tracking number' } };
// Vorlagen für Betreff, Einleitung und Gruss. Im Admin änderbar, ein leeres Feld gilt als «Vorlage». Platzhalter: {name} {nummer} {total}
export const VORLAGEN = {
  best_betreff_de: 'Deine Bestellung {nummer}', best_text_de: 'Danke für deine Bestellung {nummer}. Die Zahlung ist angekommen, wir machen dein Paket bereit.',
  best_betreff_en: 'Your order {nummer}', best_text_en: 'Thank you for your order {nummer}. We have received your payment and are getting your parcel ready.',
  vers_betreff_de: 'Deine Bestellung {nummer} ist unterwegs', vers_text_de: 'Wir haben deine Bestellung {nummer} der Post übergeben.',
  vers_betreff_en: 'Your order {nummer} is on its way', vers_text_en: 'We have handed your order {nummer} to the post.',
  gruss_de: 'Freundliche Grüsse\nAlvia Pads', gruss_en: 'Kind regards\nAlvia Pads' };
const satz = (m, k, b) => (m[k] || VORLAGEN[k]).replace(/\{(name|nummer|total)\}/g, (_, x) => x === 'total' ? chf(b.total) : b[x]);
const positionen = (b, l) => JSON.parse(b.positionen).map(p => `${p.menge} × ${p['name_' + l]}  ${chf(p.summe)}`).join('\n') + `\n${W[l].versand}  ${b.versand ? chf(b.versand) : W[l].kostenlos}\n${W[l].total}  ${chf(b.total)}`;
const adresse = (b, l) => [b.name, b.strasse, `${b.plz} ${b.ort}`, landName(b.land, l)].join('\n');
const inhaber = () => { const m = lies('mail'); return m.an || m.user || lies('firma').email; };
/** Mail an die Kundschaft. art: 'best' (Bestätigung) oder 'vers' (Versand) */
function kundenmail(art, b, m, link) { const l = b.sprache; return { betreff: satz(m, `${art}_betreff_${l}`, b), text: [`${W[l].hallo} ${b.name}`, satz(m, `${art}_text_${l}`, b), art === 'vers' && b.sendung && `${W[l].sendung}: ${b.sendung}`, positionen(b, l), `${W[l].lieferAn}\n${adresse(b, l)}`, link && `${W[l].stand}\n${link}`, m['gruss_' + l] || VORLAGEN['gruss_' + l]].filter(Boolean).join('\n\n') }; }
export function vorschau(art, l, m, basis) { const p = eins('SELECT * FROM produkt WHERE geloescht=0 ORDER BY sort,id') || { name_de: 'Produkt', name_en: 'Product', preis: 4495 }, v = lies('shop').versand;
  const x = kundenmail(art, { sprache: l, name: 'Lea Muster', nummer: 'A26-0001', strasse: 'Beispielweg 3', plz: '6003', ort: 'Luzern', land: 'CH', sendung: '99.00.123456.78901234', versand: v, total: p.preis + v, positionen: JSON.stringify([{ ...p, menge: 1, summe: p.preis }]) }, m, basis + weg(l, 'danke', 'beispiel')); return { betreff: x.betreff, html: huelle(x.text) }; }
export async function mailBezahlt(b, basis) { const m = lies('mail');
  if (m.bestaetigung) await schicke({ an: b.email, art: 'bestaetigung', ...kundenmail('best', b, m, basis + weg(b.sprache, 'danke', b.token)) });
  if (m.neu && inhaber()) await schicke({ an: inhaber(), art: 'neu', antwort: b.email, betreff: `${b.test ? '[Test] ' : ''}Neue Bestellung ${b.nummer}, ${chf(b.total)}`, text: [`${b.name} hat bestellt und mit ${b.zahlart === 'twint' ? 'TWINT' : 'Karte'} bezahlt.`, positionen(b, 'de'), adresse(b, 'de') + `\n${b.email}${b.telefon ? '\n' + b.telefon : ''}`, b.bemerkung && 'Bemerkung: ' + b.bemerkung, `${basis}/admin/#bestellungen/${b.id}`].filter(Boolean).join('\n\n') }); }
export async function mailVersandt(b, basis) { const m = lies('mail'); if (m.versandt) return schicke({ an: b.email, art: 'versandt', ...kundenmail('vers', b, m, basis + weg(b.sprache, 'danke', b.token)) }); }
export async function mailWarnung(p) { if (lies('mail').warnung && inhaber()) await schicke({ an: inhaber(), art: 'warnung', betreff: p.bestand ? `Bestand knapp: ${p.name_de}, noch ${p.bestand}` : `Ausverkauft: ${p.name_de}`, text: `Von «${p.name_de}» sind noch ${p.bestand} Stück frei verkäuflich. Die Warnschwelle liegt bei ${p.warnung}.` }); }
export const THEMEN = { frage: 'Frage', bestellung: 'Bestellung', tester: 'Tester werden' };
export async function mailKontakt({ name, email, text, thema = '' }) { const t = THEMEN[thema]; return schicke({ an: inhaber(), art: 'kontakt', antwort: email, betreff: `${t ? `[${t}] ` : ''}Nachricht von ${name}`, text: `${name} <${email}> schreibt über das Kontaktformular${t ? `, Thema «${t}»` : ''}:\n\n${text}` }); }
