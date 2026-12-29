# Herkunft der Bilder

Alle Dateien liegen in `public/bild/`, dazu je eine kleine Fassung `-k`. Bildgrössen und Alternativtexte: `masse-foto.json`.
Das Pad wird **flach verschickt** und deshalb nirgends gerollt gezeigt.

| Bild | Szene | Pad | Vor dem Livegang |
|---|---|---|---|
| `berg-pilatus`, `berg-ganz` | Echtes Foto des Pilatus von Luzern aus: Beat Ruest, Wikimedia Commons, CC BY 4.0. Farbe, Dunst und Ausschnitt bearbeitet, die Stadt liegt im Nebel. Im Fels Details mit Wan 2.2 aufgefrischt, der Grat stammt aus dem Foto | – | kann bleiben, Nachweis nötig |
| `berg-himmel`, `nebel` | gerechnet | – | kann bleiben |
| `berg-vorn` | Waldstücke mit Wan 2.2 erzeugt | – | kann bleiben |
| `fuss` | Echtes Foto, Pilatus über dem Nebelmeer von Niederbauen aus: Arkelin, Wikimedia Commons, CC BY 4.0. Farbe bearbeitet, Vordergrund im Nebel | – | kann bleiben, Nachweis nötig |
| `wander-hand` | mit Wan 2.2 erzeugt | gerendertes Modell, einmontiert | durch echtes Foto ersetzen |
| `wander-weit` | mit Wan 2.2 erzeugt, die Berge sind erfunden | gerendertes Modell, einmontiert | durch echtes Foto ersetzen |
| `wander-fels`, `og.jpg` | mit Wan 2.2 erzeugt, die Berge sind erfunden, die Wegmarkierung ist aufgemalt | gerendertes Modell, einmontiert | durch echtes Foto ersetzen |
| `tisch` | mit Wan 2.2 erzeugt | gerendertes Modell, einmontiert | durch echtes Foto ersetzen |
| `produkt-*` | – | gerendertes Modell, siehe `entwurf/render/README.md` | mit echtem Pad vergleichen |
| `foto-*` | Fotos des Kunden (`entwurf/foto/`) | echt | kann bleiben |

**Nachweis auf der Webseite (Pflicht):**
«Pilatus: Fotos von Beat Ruest und Arkelin, Wikimedia Commons, CC BY 4.0, bearbeitet.»
Mit Links auf beide Bildseiten und die Lizenz, siehe `entwurf/berg/QUELLE.md`.

Personen auf den Wanderbildern sind erzeugt, keine echten Menschen. Der Pilatus ist nur auf `berg-*` und `fuss` zu sehen.
Die Szenen entstehen in `entwurf/wan/`, die Montagen mit `entwurf/montage/rendern.py`, `montage.py` und `liefern.py <name>`.
