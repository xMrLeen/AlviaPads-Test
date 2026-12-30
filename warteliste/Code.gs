// ALVIA Warteliste: schickt ein Danke und meldet dir jeden Eintrag per E-Mail. Ohne Tabelle.
// Einrichten: script.google.com > Neues Projekt > diesen Text einfügen > Bereitstellen > Web-App,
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

  // Das Skript merkt sich die Adressen intern, damit niemand zweimal eine Mail bekommt.
  const schloss = LockService.getScriptLock(); schloss.waitLock(15000);
  try {
    const liste = PropertiesService.getScriptProperties();
    if (liste.getProperty(email)) return antwort({ ok: true, doppelt: true });

    // Zuerst die Meldung an dich: Sie ist dein Nachweis. Klappt sie nicht, kann man es später nochmal versuchen.
    try {
      MailApp.sendEmail(MELDUNG_AN, 'Neu auf der Warteliste: ' + email, email + ' (' + l + ')');
    } catch (f) { console.error(f); return antwort({ ok: false, fehler: 'mail' }); }
    liste.setProperty(email, new Date().toISOString());
  } finally { schloss.releaseLock(); }

  let gedankt = true;
  try {
    MailApp.sendEmail(email, DANKE[l].betreff, DANKE[l].text, { name: 'Alvia Pads', replyTo: MELDUNG_AN });
  } catch (f) { console.error(f); gedankt = false; }
  return antwort({ ok: true, ohneMail: !gedankt });
}

// Einmal im Editor ausführen: fragt die Berechtigungen ab und schickt dir eine Testmail.
function test() { PropertiesService.getScriptProperties().getKeys(); MailApp.sendEmail(MELDUNG_AN, 'ALVIA Warteliste: Test', 'Das Skript kann E-Mails senden.'); }

function antwort(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
