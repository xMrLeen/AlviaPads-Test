// ALVIA Warteliste: speichert die Adresse in dieser Tabelle, schickt ein Danke und meldet dir den Eintrag.
// Einrichten: Google-Tabelle öffnen > Erweiterungen > Apps Script > diesen Text einfügen > Bereitstellen > Web-App,
// "Ausführen als: Ich", "Zugriff: Jeder".
const MELDUNG_AN = 'alviapads@gmail.com';

const DANKE = {
  de: { betreff: 'Du stehst auf der ALVIA Warteliste', text: 'Hallo\n\nDanke für deinen Eintrag. Du stehst auf der Warteliste für das Mauspad ALVIA Control CC01. Wir schreiben dir, sobald der Verkauf startet.\n\nWarst du das nicht, oder möchtest du von der Liste? Antworte kurz auf diese E-Mail.\n\nLiebe Grüsse\nAlvia Pads' },
  en: { betreff: 'You are on the ALVIA waiting list', text: 'Hello\n\nThank you for signing up. You are on the waiting list for the ALVIA Control CC01 mousepad. We will write to you as soon as sales start.\n\nWas this not you, or do you want to leave the list? Just reply to this email.\n\nBest wishes\nAlvia Pads' }
};

function doPost(e) {
  const p = (e && e.parameter) || {};
  if (p.webseite) return antwort({ ok: true }); // Falle für Bots
  const email = String(p.email || '').trim().toLowerCase(), l = p.sprache === 'de' ? 'de' : 'en';
  if (email.length > 120 || !/^[a-z0-9][a-z0-9._%+-]*@[a-z0-9.-]+\.[a-z]{2,}$/.test(email)) return antwort({ ok: false, fehler: 'email' });

  const schloss = LockService.getScriptLock(); schloss.waitLock(15000);
  let blatt, zeile;
  try {
    blatt = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
    if (blatt.getLastRow() === 0) blatt.appendRow(['Zeit', 'E-Mail', 'Sprache', 'Danke-Mail']);
    const da = blatt.getRange(1, 2, blatt.getLastRow(), 1).getValues().some(z => z[0] === email);
    if (da) return antwort({ ok: true, doppelt: true });
    blatt.appendRow([new Date(), email, l, 'offen']); zeile = blatt.getLastRow();
    SpreadsheetApp.flush();
  } finally { schloss.releaseLock(); }

  // Der Eintrag ist gespeichert. Scheitert eine Mail (z. B. Tageslimit), bleibt er trotzdem.
  let gedankt = true;
  try {
    MailApp.sendEmail(email, DANKE[l].betreff, DANKE[l].text, { name: 'Alvia Pads', replyTo: MELDUNG_AN });
    blatt.getRange(zeile, 4).setValue('gesendet');
  } catch (f) { console.error(f); gedankt = false; }
  try {
    MailApp.sendEmail(MELDUNG_AN, 'Neu auf der Warteliste: ' + email, email + ' (' + l + ')\nEinträge insgesamt: ' + (zeile - 1));
  } catch (f) { console.error(f); }
  return antwort({ ok: true, ohneMail: !gedankt });
}

// Einmal im Editor ausführen: fragt die Berechtigungen ab und schickt dir eine Testmail.
function test() { SpreadsheetApp.getActiveSpreadsheet().getName(); MailApp.sendEmail(MELDUNG_AN, 'ALVIA Warteliste: Test', 'Das Skript kann E-Mails senden.'); }

function antwort(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
