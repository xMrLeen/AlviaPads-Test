# ALVIA Shop

Shop für das Mauspad ALVIA Control CC01, mit Admin-Bereich, Lager, TWINT und Kreditkarte, E-Mails und Besucherkarte. Läuft lokal mit Node.js (ab 22.13), ohne weitere Pakete.

**Vorschau:** <https://xmrleen.github.io/AlviaPads-Test/> (Branch `gh-pages`, nur zum Ansehen: ohne Bestellen, Kontaktformular und Admin). Neu bauen: `node server/export.mjs <ordner>`

## Starten

Doppelklick auf `start.bat`. Der Browser geht auf, sobald der Shop antwortet. Läuft er schon, geht nur der Browser auf.

| Was | Adresse |
|---|---|
| Shop | <http://localhost:3300> |
| Admin | <http://localhost:3300/admin/> |

**Erste Anmeldung:** Beim ersten Öffnen des Admins legst du das Konto selbst an (E-Mail und Passwort). Das geht nur direkt an diesem Computer, und es gibt nur ein Konto.
**Passwort vergessen:** Shop beenden, `npm run admin-reset`, neu anlegen. Bestellungen und Lager bleiben.

## Vor dem echten Start

Die Übersicht im Admin zeigt dieselbe Liste und hakt ab, was erledigt ist.

1. **Lager:** Pads zählen, «Exakten Stand setzen». Die 10 Stück am Anfang sind ein Platzhalter.
2. **Einstellungen, Betrieb:** Adresse eintragen. Sie erscheint im Impressum und im Datenschutz.
3. **Einstellungen, E-Mail:** siehe unten.
4. **Einstellungen, Zahlung:** siehe unten.
5. **Einstellungen, Shop:** Testbestellungen löschen, «Testbetrieb erlauben» ausschalten.
6. AGB, Datenschutz und Impressum von einer Fachperson lesen lassen.

## E-Mail

Server, Port und Adresse sind für Gmail vorbereitet (`smtp.gmail.com`, 465, alviapads@gmail.com). Es fehlt nur das Passwort: Bei Google die Bestätigung in zwei Schritten einschalten, unter <https://myaccount.google.com/apppasswords> ein App-Passwort erstellen und im Admin eintragen. Danach «Testmail senden». Betreff, Einleitung und Gruss sind auf Deutsch und Englisch änderbar. Ohne Mailkonto bleiben alle Mails im Admin unter «E-Mails» lesbar und lassen sich später senden.

## Zahlung mit Stripe (TWINT und Karte)

1. Konto auf <https://dashboard.stripe.com> eröffnen, dort unter Zahlungsmethoden TWINT und Karten einschalten.
2. Zuerst den Testschlüssel (`sk_test_…`) im Admin eintragen und eine Bestellung durchspielen, danach den echten (`sk_live_…`).
3. Sobald der Shop im Internet steht: in Stripe einen Webhook auf `https://deine-domain.ch/api/stripe/webhook` anlegen, Ereignisse `checkout.session.completed`, `checkout.session.async_payment_succeeded` und `checkout.session.expired`. Das Geheimnis (`whsec_…`) im Admin eintragen.

Ohne Schlüssel läuft eine Testkasse, belastet wird nichts. Rückzahlungen machst du im Stripe-Dashboard und hakst sie danach im Admin ab.

## Lager

- **Frei verkäuflich** ist, was der Shop noch verkaufen darf. Eine Bestellung zieht sofort ab. Wird sie nicht innert 35 Minuten bezahlt oder storniert, kommt die Ware zurück.
- **Im Regal insgesamt** ist, was wirklich da liegt: frei, reserviert und bezahlt, aber noch nicht versendet.
- Jede Änderung steht mit Zeit, Grund und Person bei den Bewegungen und im Protokoll. Beides gibt es als CSV für Excel.

## Sprache und Besucher

- Englisch ist Standard. Wer aus der Schweiz, Liechtenstein, Deutschland oder Österreich kommt, sieht Deutsch. Umschalten oben rechts, die Wahl bleibt gespeichert. Lokal gibt es keine öffentliche IP, dort zählt die Sprache des Browsers.
- Mit Zustimmung im Cookie-Hinweis: Ort, Kanton und ein Cookie. Ohne: nur Seite und Land. IP-Adressen werden nie gespeichert.
- Solange der Shop nur lokal läuft, haben Besuche keinen Ort. «Beispieldaten» unter Besucher zeigt, wie die Karte aussehen wird. Sie werden nie gespeichert.
- Links mit Kennung zeigen genau, woher jemand kommt, zum Beispiel `https://deine-domain.ch/?ref=tiktok` in der TikTok-Bio.
- Die Orte kommen aus `data/stadt.mmdb` (DB-IP City Lite, CC BY 4.0). Einmal im Monat erneuern: Shop beenden, `node server/ortsdatei.mjs`, wieder starten.

## Ins Internet stellen

Der Server hört nur auf den eigenen Rechner. Davor gehört ein Proxy mit HTTPS (Caddy, nginx oder Cloudflare Tunnel). Unter Linux:

```
ALVIA_BASIS=https://deine-domain.ch ALVIA_PROXY=1 ALVIA_PORT=3300 node server/server.mjs
```

`ALVIA_PROXY=1` nur setzen, wenn wirklich ein Proxy davorsteht: Dann gilt die letzte Adresse aus `X-Forwarded-For`. Das Admin-Konto vorher auf dem Server über `localhost` anlegen oder den Ordner `data/` mitnehmen.

## Sichern

Shop beenden und den Ordner `data/` kopieren. Darin sind Datenbank, hochgeladene Bilder und `geheim.key`. Ohne diese Datei sind gespeicherte Passwörter und Schlüssel nicht mehr lesbar. `data/` nie veröffentlichen.

## Ordner

- `server/` Server, Seiten, Texte (`i18n.mjs`), Bestellungen, Mail, Stripe, Orte
- `public/` was der Browser lädt, `admin/` der Admin-Bereich
- `data/` alles Gespeicherte
- `test/` Tests: `npm test`
- `entwurf/` Arbeitsdateien zu Bildern und Modell
