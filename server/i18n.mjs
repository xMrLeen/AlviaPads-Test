// Alle Texte des Shops. Deutsch in Schweizer Schreibweise, Englisch als Standard ausserhalb von CH, LI, DE, AT.
export const chf = r => 'CHF ' + (r % 100 ? (r / 100).toFixed(2) : String(r / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, '’');
export const DACH = ['CH', 'LI', 'DE', 'AT'];
const N = { de: new Intl.DisplayNames('de-CH', { type: 'region' }), en: new Intl.DisplayNames('en', { type: 'region' }) };
export const landName = (c, l = 'de') => { try { return N[l].of(c); } catch { return c; } };
export const WEGE = {
  start: ['', ''], shop: ['shop', 'shop'], aufbau: ['aufbau', 'construction'], ueber: ['ueber-uns', 'about'], hilfe: ['hilfe', 'help'], kontakt: ['kontakt', 'contact'],
  korb: ['warenkorb', 'cart'], kasse: ['kasse', 'checkout'], danke: ['danke', 'thanks'], testkasse: ['testkasse', 'test-payment'],
  impressum: ['impressum', 'imprint'], datenschutz: ['datenschutz', 'privacy'], agb: ['agb', 'terms']
};
export const weg = (l, k, rest = '') => `/${l}/${WEGE[k][l === 'de' ? 0 : 1]}${rest ? '/' + rest : ''}`.replace(/(.)\/$/, '$1');

export const T = {
  de: {
    lang: 'de-CH', andere: 'English',
    warteKnopf: 'Auf die Warteliste', warteSenden: 'Eintragen', warteHinweis: 'Wir speichern deine E-Mail-Adresse für die Warteliste und schreiben dir zum Verkaufsstart.', warteOk: 'Danke, du stehst auf der Liste. Schau in dein Postfach.', warteOkKurz: 'Danke, du stehst auf der Liste.', warteDoppelt: 'Diese Adresse steht schon auf der Liste.', warteFalsch: 'Bitte gib eine gültige E-Mail-Adresse ein.', warteFehler: 'Das hat nicht geklappt. Bitte versuch es noch einmal.', warteAus: 'Die Warteliste ist noch nicht in Betrieb.',
    titelStart: 'ALVIA: Mauspad aus Stoff, entworfen in der Schweiz',
    beschr: 'ALVIA Control CC01: schwarzes Mauspad aus Stoff, 500 × 500 × 4 mm, mit vernähter Kante und rutschfester Unterseite. Entworfen in der Schweiz.',
    zumInhalt: 'Zum Inhalt', shop: 'Shop', aufbau: 'Aufbau', ueber: 'Über uns', hilfe: 'Hilfe', korb: 'Warenkorb', kontakt: 'Kontakt', menue: 'Menü', startseite: 'ALVIA, zur Startseite', start: 'Start',

    h1: 'Mauspad aus Stoff, 500 × 500 mm', heroText: 'Vier Millimeter dick, die Kante vernäht, die Unterseite rutschfest. Entworfen in der Schweiz.', ansehen: 'Zum Pad', pilatus: 'Pilatus, 2128 m',
    stimme1: '500 × 500 mm', stimme1t: 'Ein Quadrat, damit du in beide Richtungen gleich viel Weg hast.',
    stimme2: 'Vernähte Kante', stimme2t: 'Der Faden fasst Stoff, Schaum und Unterseite rundum ein und trägt dabei kaum auf.',

    kaufT: 'Control CC01', kaufText: 'Unser erstes Pad. Schwarzer Stoff, darunter dichter PU-Schaum, der nicht nachgibt wie ein weiches Pad.',
    merkmale: ['500 × 500 × 4 mm', 'Moonnight Black', 'Vernähte Kante', 'Rutschfeste Unterseite'],
    details1: 'Alle Angaben',
    wanderT: 'Kommt flach an', wander: 'Wir verschicken das Pad flach. Du legst es auf den Tisch und kannst gleich spielen, ohne zu warten, bis es sich glattgelegt hat.',
    weitT: 'Der Berg im Logo', weit: 'Unten rechts auf dem Pad steht ein Berg. Mit unserem Logo kommt er auf jedes Stück, klein und weiss, dort wo ihn die Maus nicht stört.',
    aufbauT: 'Drei Lagen und eine Naht', aufbauText: 'Oben Stoff, in der Mitte PU-Schaum mit hoher Dichte, unten eine Lage mit Fischgratmuster, die am Tisch haftet.', aufbauLink: 'Zum Aufbau',
    tischT: 'Auf dem Tisch',

    inKorb: 'In den Warenkorb', ausverkauft: 'Ausverkauft', anLager: n => `${n} an Lager`, knapp: n => `Noch ${n} an Lager`,
    bilder: 'Bilder', modell: '3D-Modell', modellLaden: 'Modell wird geladen', ziehen: 'Ziehen dreht, Rad oder zwei Finger zoomen', zerlegen: 'Zerlegen', zusammen: 'Zusammensetzen', keinWebgl: 'Dieser Browser zeigt das 3D-Modell nicht an. Die Bilder zeigen dasselbe Pad.',
    vorher: 'Vorheriges Bild', naechstes: 'Nächstes Bild', weitere: 'Weitere Pads', menge: 'Menge', versand: 'Versand', kostenlos: 'kostenlos', total: 'Total', gelegt: 'Liegt im Warenkorb', zumKorb: 'Zum Warenkorb', zahltMit: 'TWINT, Visa, Mastercard', liefert: 'Lieferung:',
    farbe: 'Farbe', farbname: 'Moonnight Black', groesse: 'Grösse', rueck: '14 Tage Rückgabe, unbenutzt', flach: 'Flach verschickt, sofort spielbereit',

    zerlegtT: 'Aufbau', zerlegt: [['Stoff', 'Die Oberfläche, auf der die Maus läuft. Auf Kontrolle abgestimmt, mit aufgedrucktem Logo.'], ['PU-Schaum', 'Die Füllung. Hohe Dichte, damit das Pad unter der Hand nicht einsinkt.'], ['Unterseite', 'Fischgratmuster, rutschfest. Es hält das Pad am Tisch, auch bei schnellen Bewegungen.'], ['Naht', 'Fasst die drei Lagen rundum ein, damit sie sich am Rand nicht lösen.']], drehHinweis: 'Weiterscrollen dreht das Pad',
    details: 'Masse und Material', tab: [['Modell', 'ALVIA Control CC01'], ['Grösse', '500 × 500 mm'], ['Dicke', '4 mm'], ['Farbe', 'Moonnight Black'], ['Oberfläche', 'Stoff, auf Kontrolle abgestimmt'], ['Füllung', 'PU-Schaum mit hoher Dichte'], ['Unterseite', 'rutschfest'], ['Kante', 'rundum vernäht, flach'], ['Entworfen', 'in der Schweiz']],

    aufbauSeite: [
      ['Stoff', 'Auf dieser Lage läuft die Maus. Der Stoff ist auf kontrollierte Bewegungen abgestimmt, daher der Name Control. Das feine Korn siehst du nur aus der Nähe, aus normaler Distanz ist das Pad einfach matt und schwarz.', 'produkt-ecke'],
      ['Naht', 'Die Kante ist rundum eingefasst. Der Faden liegt flach, damit er am Handgelenk nicht aufträgt, und hält die Lagen am Rand zusammen.', 'produkt-kante'],
      ['PU-Schaum', 'In der Mitte liegt Schaum mit hoher Dichte. Zusammen mit Stoff und Unterseite kommt das Pad auf vier Millimeter.', 'produkt-schaum'],
      ['Unterseite', 'Unten ist ein Fischgratmuster eingeprägt. Das Pad haftet damit am Tisch, ohne dass du es festkleben musst.', 'produkt-unterseite']],
    aufbauIntro: 'Das Control CC01 besteht aus drei Lagen, die eine Naht zusammenhält. Hier siehst du jede einzeln.',

    ueberT: 'Alvia Pads', ueberText: ['Alvia Pads kommt aus der Schweiz. Angefangen haben wir, weil uns die meisten Gaming-Sachen zu laut aussahen: Wir wollten ein Pad, das gut funktioniert und sonst nicht auffällt.', 'Das Control CC01 ist unser erstes Produkt. Weitere kommen erst, wenn wir finden, dass sie jemand wirklich braucht.'],
    leute: [['Lean', '«Mr. Leen»', 'Informatiker und Gamer. Entwickelt das Produkt und macht Marke und Gestaltung.'], ['Noah', '«Cheesy»', 'Spielt kompetitiv. Testet die Pads, sammelt Rückmeldungen und betreut die Community.']],
    leanBild: 'Das Pad auf Leans Tisch',
    testT: 'Mittesten', testText: 'Wir testen mit Spielerinnen und Spielern, bevor wir etwas ändern. Schreib uns, was du spielst, mit welcher DPI und Sensitivity und auf welchem Pad du heute spielst. Die Plätze sind begrenzt.', testLink: 'Als Tester melden',

    korbLeer: 'Der Warenkorb ist leer.', zumShop: 'Zum Shop', entfernen: 'Entfernen', zurKasse: 'Zur Kasse', kasse: 'Kasse',
    adresse: 'Lieferadresse', email: 'E-Mail', emailHilfe: 'Dorthin geht die Bestätigung.', name: 'Vor- und Nachname', strasse: 'Strasse und Nummer', plz: 'PLZ', ort: 'Ort', land: 'Land', telefon: 'Telefon (freiwillig)', bemerkung: 'Bemerkung (freiwillig)', zahlung: 'Zahlung', karte: 'Kreditkarte', karteHilfe: 'Visa, Mastercard, auch Debit', twintHilfe: 'Mit der TWINT-App auf dem Handy',
    agbOk: 'Ich bin mit den {agb} einverstanden und habe den {ds} gelesen.', agb: 'AGB', ds: 'Datenschutz', bezahlen: 'Bezahlen', sendet: 'Einen Moment …', bestellung: 'Deine Bestellung', stripeHinweis: 'Bezahlt wird auf der gesicherten Seite von Stripe. Kartendaten kommen nie auf unseren Server.', testHinweis: 'Testbetrieb: Es wird nichts belastet und nichts verschickt.', abbruch: 'Die Zahlung wurde abgebrochen, belastet wurde nichts. Dein Warenkorb ist noch da.',
    testkT: 'Testzahlung', testkText: 'Hier erscheint später die Bezahlseite von Stripe mit TWINT oder Karte. Solange kein Stripe-Konto hinterlegt ist, lässt sich der Ablauf so durchspielen.', testJa: 'Zahlung gelingt', testNein: 'Zahlung abbrechen',
    dankeT: 'Danke für deine Bestellung', dankeText: n => `Die Zahlung ist da. Deine Bestellnummer ist ${n}.`, wartetT: 'Zahlung wird geprüft', wartetText: 'Wir warten auf die Bestätigung. Diese Seite lädt von selbst neu.', stornoT: 'Bestellung storniert', stornoText: 'Diese Bestellung wurde nicht bezahlt oder storniert.', erstattetT: 'Bestellung zurückgenommen', erstattetText: 'Wir haben diese Bestellung zurückgenommen. Das Geld kommt auf dem Weg zurück, auf dem du bezahlt hast.', versandtText: 'Dein Paket ist unterwegs.', bestAn: 'Die Bestätigung geht an', sendung: 'Sendungsnummer',
    F: { feld: 'Bitte dieses Feld prüfen.', email: 'Bitte eine gültige E-Mail-Adresse angeben.', name: 'Bitte Vor- und Nachnamen angeben.', strasse: 'Bitte Strasse und Nummer angeben.', plz: 'Bitte die Postleitzahl prüfen.', ort: 'Bitte den Ort angeben.', land: 'Dorthin liefern wir nicht.', agb: 'Ohne Zustimmung zu den AGB geht es nicht.', text: 'Bitte eine Nachricht schreiben.', korb: 'Der Warenkorb ist leer.', weg: 'Etwas aus dem Warenkorb gibt es nicht mehr. Bitte neu zusammenstellen.', menge: 'Diese Menge geht nicht.', bestand: 'So viel ist nicht mehr an Lager:', preis: 'Ein Preis hat sich geändert. Bitte das neue Total prüfen und nochmals bestätigen.', zu: 'Der Shop ist gerade geschlossen.', zahlart: 'Diese Zahlungsart ist gerade nicht verfügbar.', zahlung: 'Die Zahlung ist noch nicht eingerichtet.', stripe: 'Die Bezahlseite ging nicht auf. Bitte nochmals versuchen, belastet wurde nichts.', netz: 'Keine Verbindung zum Server.', oft: 'Zu viele Versuche. Bitte kurz warten.' },
    zu: 'Der Shop ist gerade geschlossen. Ansehen geht, bestellen sobald er wieder offen ist.',

    kontaktText: 'Wir antworten per E-Mail. Wenn es um eine Bestellung geht, schreib bitte die Bestellnummer dazu.', thema: 'Worum geht es?', themen: { frage: 'Frage zum Pad', bestellung: 'Bestellung', tester: 'Mittesten' }, testerHilfe: 'Spiel, DPI, Sensitivity, jetziges Pad und warum du testen möchtest.', nachricht: 'Nachricht', senden: 'Nachricht senden', gesendet: 'Danke, die Nachricht ist angekommen. Die Antwort kommt per E-Mail.',
    faq: [
      ['Lieferung', '{laender}. {versand} Das Pad kommt flach verpackt und ist sofort spielbereit.'],
      ['Zahlung', 'Mit TWINT oder Kreditkarte, in Schweizer Franken.'],
      ['Rückgabe', 'Innert 14 Tagen ab Erhalt, unbenutzt und unbeschädigt, wenn möglich in der Originalverpackung. Den Rückversand zahlst du, ausser das Pad war defekt oder falsch geliefert. Das Geld kommt innert 14 Tagen nach der Prüfung zurück, auf demselben Weg, wie du bezahlt hast.'],
      ['Etwas ist defekt', 'Schreib uns mit der Bestellnummer und wenn möglich einem Foto. Wir ersetzen das Pad oder zahlen das Geld zurück. Es gilt die gesetzliche Gewährleistung von zwei Jahren.'],
      ['Gibt es andere Farben oder Grössen?', 'Im Moment gibt es das Pad in Schwarz und in 500 × 500 mm.'],
      ['Hält es auf einem glatten Tisch?', 'Dafür ist die Unterseite da: Sie ist rutschfest, mit einem eingeprägten Fischgratmuster.'],
      ['Kommt noch mehr?', 'Zuerst das Control CC01. Weitere Produkte machen wir nur, wenn sie wirklich gebraucht werden.']],
    versandGratis: 'Der Versand ist kostenlos.', versandKostet: p => `Der Versand kostet ${p}.`, versandAb: p => `Ab ${p} ist er kostenlos.`,

    cookieT: 'Statistik erlauben?', cookie: 'Wir möchten sehen, aus welchen Orten Besuche kommen und welche Seiten sie öffnen. Dafür setzen wir ein Cookie. Die IP-Adresse speichern wir nicht, und an Dritte geht nichts.', cookieJa: 'Erlauben', cookieNein: 'Ablehnen', cookieLink: 'Cookies',
    f404: 'Diese Seite gibt es nicht (mehr).', zurStart: 'Zur Startseite', angabenFolgen: 'Die vollständige Adresse folgt.',
    hallo: n => `Guten Tag ${n}`, mBestBetreff: n => `Deine Bestellung ${n}`, mBest: n => `Danke für deine Bestellung ${n}. Die Zahlung ist angekommen, wir machen dein Paket bereit.`, lieferAn: 'Lieferung an', mStand: 'Den Stand siehst du hier:', mVersBetreff: n => `Deine Bestellung ${n} ist unterwegs`, mVers: n => `Wir haben deine Bestellung ${n} der Post übergeben.`,
  },
  en: {
    lang: 'en', andere: 'Deutsch',
    warteKnopf: 'Join the waiting list', warteSenden: 'Sign up', warteHinweis: 'We store your email address for the waiting list and write to you when sales start.', warteOk: 'Thank you, you are on the list. Check your inbox.', warteOkKurz: 'Thank you, you are on the list.', warteDoppelt: 'This address is already on the list.', warteFalsch: 'Please enter a valid email address.', warteFehler: 'That did not work. Please try again.', warteAus: 'The waiting list is not active yet.',
    titelStart: 'ALVIA: cloth mousepad, designed in Switzerland',
    beschr: 'ALVIA Control CC01: black cloth mousepad, 500 × 500 × 4 mm, with stitched edges and an anti-slip base. Designed in Switzerland.',
    zumInhalt: 'Skip to content', shop: 'Shop', aufbau: 'Construction', ueber: 'About', hilfe: 'Help', korb: 'Cart', kontakt: 'Contact', menue: 'Menu', startseite: 'ALVIA, home', start: 'Home',

    h1: 'Cloth mousepad, 500 × 500 mm', heroText: 'Four millimetres thick, with stitched edges and an anti-slip base. Designed in Switzerland.', ansehen: 'See the pad', pilatus: 'Mount Pilatus, 2128 m',
    stimme1: '500 × 500 mm', stimme1t: 'A square, so you have the same room to move in both directions.',
    stimme2: 'Stitched edge', stimme2t: 'The thread binds cloth, foam and base all the way round and stays nearly flush.',

    kaufT: 'Control CC01', kaufText: 'Our first pad. Black cloth on dense PU foam that does not give way like a soft pad.',
    merkmale: ['500 × 500 × 4 mm', 'Moonnight Black', 'Stitched edges', 'Anti-slip base'],
    details1: 'Full details',
    wanderT: 'Arrives flat', wander: 'We ship the pad flat. Put it on your desk and start playing, with no waiting for it to settle.',
    weitT: 'The mountain in the logo', weit: 'There is a mountain in the bottom right corner of the pad. It comes with our logo on every piece, small and white, where the mouse does not run into it.',
    aufbauT: 'Three layers and a seam', aufbauText: 'Cloth on top, high-density PU foam in the middle and a herringbone layer underneath that grips the desk.', aufbauLink: 'See the construction',
    tischT: 'On the desk',

    inKorb: 'Add to cart', ausverkauft: 'Sold out', anLager: n => `${n} in stock`, knapp: n => `Only ${n} left`,
    bilder: 'Photos', modell: '3D model', modellLaden: 'Loading model', ziehen: 'Drag to turn, scroll or pinch to zoom', zerlegen: 'Take apart', zusammen: 'Put together', keinWebgl: 'This browser cannot show the 3D model. The photos show the same pad.',
    vorher: 'Previous photo', naechstes: 'Next photo', weitere: 'More pads', menge: 'Quantity', versand: 'Shipping', kostenlos: 'free', total: 'Total', gelegt: 'Added to your cart', zumKorb: 'View cart', zahltMit: 'TWINT, Visa, Mastercard', liefert: 'Ships to:',
    farbe: 'Colour', farbname: 'Moonnight Black', groesse: 'Size', rueck: '14-day returns, unused', flach: 'Shipped flat, ready to play',

    zerlegtT: 'Construction', zerlegt: [['Cloth', 'The surface your mouse runs on. Tuned for control, with the logo printed on it.'], ['PU foam', 'The core. High density, so the pad does not sink under your hand.'], ['Base', 'Herringbone pattern, anti-slip. It keeps the pad on the desk, even in fast movements.'], ['Seam', 'Binds the three layers all the way round so they do not come apart at the edge.']], drehHinweis: 'Keep scrolling to turn the pad',
    details: 'Size and material', tab: [['Model', 'ALVIA Control CC01'], ['Size', '500 × 500 mm'], ['Thickness', '4 mm'], ['Colour', 'Moonnight Black'], ['Surface', 'Cloth, tuned for control'], ['Core', 'High-density PU foam'], ['Base', 'Anti-slip'], ['Edge', 'Stitched all round, low profile'], ['Designed', 'in Switzerland']],

    aufbauSeite: [
      ['Cloth', 'This is the layer your mouse runs on. The cloth is tuned for controlled movement, which is where the name Control comes from. You only see the fine grain up close. From a normal distance the pad is simply matt and black.', 'produkt-ecke'],
      ['Seam', 'The edge is bound all the way round. The thread lies flat so it does not press into your wrist, and it holds the layers together at the edge.', 'produkt-kante'],
      ['PU foam', 'The middle is high-density foam. Together with cloth and base, the pad comes to four millimetres.', 'produkt-schaum'],
      ['Base', 'A herringbone pattern is pressed into the underside. It grips the desk, so there is no need to stick the pad down.', 'produkt-unterseite']],
    aufbauIntro: 'The Control CC01 is made of three layers held together by a seam. Here is each of them on its own.',

    ueberT: 'Alvia Pads', ueberText: ['Alvia Pads is from Switzerland. We started because most gaming gear looked too loud to us. We wanted a pad that works well and otherwise keeps quiet.', 'The Control CC01 is our first product. More will follow only when we think somebody really needs them.'],
    leute: [['Lean', '“Mr. Leen”', 'IT professional and gamer. Develops the product and looks after brand and design.'], ['Noah', '“Cheesy”', 'Competitive player. Tests the pads, collects feedback and looks after the community.']],
    leanBild: 'The pad on Lean’s desk',
    testT: 'Test with us', testText: 'We test with players before we change anything. Tell us what you play, your DPI and sensitivity, and which pad you use today. Places are limited.', testLink: 'Apply as a tester',

    korbLeer: 'Your cart is empty.', zumShop: 'Go to shop', entfernen: 'Remove', zurKasse: 'Checkout', kasse: 'Checkout',
    adresse: 'Delivery address', email: 'Email', emailHilfe: 'We send the confirmation there.', name: 'Full name', strasse: 'Street and number', plz: 'Postcode', ort: 'Town', land: 'Country', telefon: 'Phone (optional)', bemerkung: 'Note (optional)', zahlung: 'Payment', karte: 'Credit card', karteHilfe: 'Visa, Mastercard, debit cards too', twintHilfe: 'With the TWINT app on your phone',
    agbOk: 'I agree to the {agb} and have read the {ds}.', agb: 'terms', ds: 'privacy notice', bezahlen: 'Pay', sendet: 'One moment …', bestellung: 'Your order', stripeHinweis: 'You pay on Stripe’s secure page. Card details never reach our server.', testHinweis: 'Test mode: nothing is charged and nothing is shipped.', abbruch: 'The payment was cancelled and nothing was charged. Your cart is still here.',
    testkT: 'Test payment', testkText: 'Stripe’s payment page with TWINT or card will appear here. Until a Stripe account is connected, you can run through the order this way.', testJa: 'Payment succeeds', testNein: 'Cancel payment',
    dankeT: 'Thank you for your order', dankeText: n => `We have received your payment. Your order number is ${n}.`, wartetT: 'Checking payment', wartetText: 'We are waiting for the confirmation. This page reloads by itself.', stornoT: 'Order cancelled', stornoText: 'This order was not paid or was cancelled.', erstattetT: 'Order taken back', erstattetText: 'We have taken this order back. Your money is refunded the same way you paid.', versandtText: 'Your parcel is on its way.', bestAn: 'The confirmation goes to', sendung: 'Tracking number',
    F: { feld: 'Please check this field.', email: 'Please enter a valid email address.', name: 'Please enter your full name.', strasse: 'Please enter street and number.', plz: 'Please check the postcode.', ort: 'Please enter the town.', land: 'We do not ship there.', agb: 'Please accept the terms to order.', text: 'Please write a message.', korb: 'Your cart is empty.', weg: 'Something in your cart is no longer available. Please put it together again.', menge: 'That quantity is not possible.', bestand: 'We do not have that many left:', preis: 'A price has changed. Please check the new total and confirm again.', zu: 'The shop is closed right now.', zahlart: 'This payment method is not available right now.', zahlung: 'Payment is not set up yet.', stripe: 'The payment page did not open. Please try again, nothing was charged.', netz: 'No connection to the server.', oft: 'Too many attempts. Please wait a moment.' },
    zu: 'The shop is closed right now. You can look around and order once it opens again.',

    kontaktText: 'We answer by email. If you are asking about an order, please include the order number.', thema: 'What is it about?', themen: { frage: 'Question about the pad', bestellung: 'Order', tester: 'Testing' }, testerHilfe: 'Game, DPI, sensitivity, current pad and why you would like to test.', nachricht: 'Message', senden: 'Send message', gesendet: 'Thank you, your message has arrived. We will answer by email.',
    faq: [
      ['Delivery', '{laender}. {versand} The pad is packed flat and ready to play.'],
      ['Payment', 'With TWINT or credit card, in Swiss francs.'],
      ['Returns', 'Within 14 days of receiving it, unused and undamaged, in the original packaging where possible. You pay for the return, unless the pad was defective or the wrong item. We refund you within 14 days of checking it, the same way you paid.'],
      ['Something is broken', 'Write to us with the order number and a photo if you can. We replace the pad or refund you. The statutory two-year warranty applies.'],
      ['Are there other colours or sizes?', 'Right now the pad comes in black and in 500 × 500 mm.'],
      ['Does it stay put on a smooth desk?', 'That is what the base is for: it is anti-slip, with a herringbone pattern pressed into it.'],
      ['Is there more to come?', 'The Control CC01 first. We will only make other products if they are really needed.']],
    versandGratis: 'Shipping is free.', versandKostet: p => `Shipping costs ${p}.`, versandAb: p => `It is free from ${p}.`,

    cookieT: 'Allow statistics?', cookie: 'We would like to see which towns visits come from and which pages they open. We set a cookie for that. We do not store your IP address and nothing goes to third parties.', cookieJa: 'Allow', cookieNein: 'Decline', cookieLink: 'Cookies',
    f404: 'This page does not exist (any more).', zurStart: 'Go to the home page', angabenFolgen: 'The full address will follow.',
    hallo: n => `Hello ${n}`, mBestBetreff: n => `Your order ${n}`, mBest: n => `Thank you for your order ${n}. We have received your payment and are getting your parcel ready.`, lieferAn: 'Delivery to', mStand: 'You can check the status here:', mVersBetreff: n => `Your order ${n} is on its way`, mVers: n => `We have handed your order ${n} to the post.`,
  }
};
