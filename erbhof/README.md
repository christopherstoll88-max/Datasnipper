# Erbhof

Aufbausimulation mit Pferden, online gespielt: Konten, Spielstand auf dem Server, ein gemeinsames Tal mit Hofbesuchen, Dorfplatz, Talmarkt und Ranglisten. Grafik in 3D (three.js), läuft im Browser am PC und am Handy.

## Bauen und starten

- `npm install`, danach `node bauen.mjs`: übersetzt `src/`, erzeugt `dist/index.html` (eine einzelne Datei) und die Regeln für den Server
- `node server/server.mjs`: Spielserver mit der Seite unter `http://localhost:8080` (Node 22 oder neuer, Daten in SQLite unter `server/daten/`)
- Umgebungsvariablen: `PORT`, `DATEN` (Ordner der Datenbank), `TALSTART` (Beginn der ersten Talwoche, zum Beispiel `2027-03-01T00:00+01:00`; ohne Angabe der Montag der Woche, in der der Server zum ersten Mal lief), `TESTSHOP=1` (Testgutschriften im Shop, nur zum Ausprobieren), `PRUEFTEMPO` (nur für Tests)

## Aufbau

- `src/1-model.ts` bis `1m-vorreiter.ts`: alle Regeln und Inhalte, ohne Grafik. Jede Änderung am Spielstand ist ein Befehl aus `1e-befehle.ts`. Browser und Server rechnen denselben Befehl mit demselben Ergebnis
- `src/2a-form.ts` bis `2l-sprung.ts`: 3D-Grafik (Formen, Pferde, Menschen, Gebäude, Landschaft, Räume, Dorf). `2e-himmel.ts` Wolken und Berge, `2e-boden.ts` Felder, Wege und Bodenstoff, `2e-ferne.ts` Wald, Hecken und Nachbarhöfe, `2e-wasser.ts` Fluss und Spiegelung, `2e-wiese.ts` Gras, `2g-natur.ts` Rauch, Blätter und Tiere, `2i-hindernis.ts` Brücken, Baumstämme, Gräben und feste Körper fürs Reiten, `2i-dorf.ts` das Dorf im Tal
- `src/3-mini.ts`: Minispiele, `3c-netz.ts` Verbindung zum Server, `3d-klang.ts` gerechneter Klang ohne Tondateien, `3e-ritt.ts` freies Reiten, `3f-freiarbeit.ts` Arbeit am Boden, `3g-parcours.ts` Parcoursritt, Mitreiterin und Bauansicht
- `src/4-ui.ts`, `4b-ui.ts`, `4c-ui.ts`: Blätter und Listen, `src/5a-leben.ts`, `5b-main.ts`: Leben auf dem Hof, Ablauf, Eingabe
- `src/stil.css`: Aussehen der Oberfläche. `url(bild:NAME)` und `url(schrift:NAME)` holen Dateien aus `src/bilder/` und `src/schriften/`, `bauen.mjs` bettet sie ein
- `werkzeug/`: 3D-Modelle der Symbole, Rahmen, Schilder und des Logos. `node werkzeug/symbole.mjs [symbole|flaechen]` rechnet daraus die Bilder in `src/bilder/` neu (braucht Playwright)
- `werkzeug/grafikprobe/`: Bilder aus fester Kamera, heute und mit der Grafikprobe für Schritt 1. `node seite.mjs`, dann `node grafik.mjs heute|ziel`
- `konzept/roadmap/`: Roadmap 2027 und 2028. Inhalt in `daten.mjs`, `node bauen.mjs` erzeugt Seite und Text, `dokument.py` das Word-Dokument aus der pandoc-Ausgabe
- `server/server.mjs`: Konten, Prüfung aller Befehle, Tal, Handel, Post, Dorfplatz

Der Server entscheidet: Er rechnet jedes Befehlspaket nach und weist ab, was nicht zu den Regeln oder zur vergangenen Zeit passt. Der Browser zeigt das Ergebnis sofort und übernimmt bei Abweichung den Stand des Servers.

## Freies Reiten

`src/1i-ritt.ts` enthält Fundorte, Hindernisse und die Befehle `aufsitzen`, `absitzen`, `fund` und `hufeisen`, `src/3e-ritt.ts` die Bewegung: vier Gänge, ein Lenkwert von −1 bis 1, feste Körper in einem Raster (`Klotzraster`). Hof, Landschaft und Dorf liefern ihre Körper selbst (`hofKloetze`, `landKloetze`, `dorfKloetze`), gezeichnet wird alles in einer Szene ohne Ladepause. Die Grenze von 400.000 Dreiecken (Mittel) und 150.000 (Niedrig) hält ein Mengenregler in `2f-szene.ts` ein, der vor dem Zeichnen zählt.

## Küste

Die Küste liegt im selben Koordinatennetz wie das Tal, ab x = 500 (`KU`). `kOrt(u, q)` rechnet aus Strecke am Strand (u, von Westen nach Osten) und Abstand zur Wasserlinie (q, landeinwärts positiv) den Ort aus.

- `src/1o2-kueste.ts`: Lage, Gezeiten (`tideHoehe`, `tiden`, `flutNr`), Fahrplan der Kleinbahn, Strandgut, Leute und die Befehle `bahn`, `strandgut` und `leuchtturm`. `s.ritt.wo === 'kueste'` heißt: gerade am Meer
- `src/2o-kueste.ts`: Höhen, Küstenkarte, Meer, nasser Sand. `KuestenWelt.rechne()` baut die Region in Häppchen, während der Zug fährt. `seeStelle` stellt den Wasserstand auf die Spieluhr
- `src/2o2-kuestenbau.ts`: Bahnhof, Zug, Hafen, Buhnen, Wrack, Leuchtturm. `src/2o3-kuestentiere.ts`: Möwen, Robben, Strandläufer, Schafe, Strandhafer, Gischt am Huf. `src/2o4-strandgut.ts`: zwölf Fundstücke
- `src/4i-kueste.ts`: Fahrkarte, Gezeitentafel, Strandgutkasten, Karte der Küste, Dampfwand
- `node test/kueste.mjs [laden|ritt|leben|zwei]` prüft Ladezeit, Rittdauer bei Ebbe und Flut, einen ganzen Ausflug und zwei Höfe am Strand
- `node werkzeug/kueste.mjs <ziel> <hoch|quer> <min> "u,q,blick"` fotografiert einzelne Stellen

## Flackern finden

- `node werkzeug/flackern.mjs <ziel> <hof|tal|see> <min> "x,z,blick"`: bewegt die Kamera in winzigen Schritten und färbt Bildpunkte ein, die dabei hin und her springen
- `node werkzeug/tiefe.mjs`: findet Flächen, die zu dicht aufeinander liegen. `node werkzeug/spruenge.mjs`: findet Bilder, in denen beim Reiten plötzlich etwas auftaucht
- Regeln: Laub und Halme über `alphaToCoverage` statt Punktraster, nichts dünner als ein Bildpunkt in seiner Sichtweite, Schattenkante ohne Zufallsmuster (`2a-form.ts`)

Im Galopp messen (`WEG=.13`, dazu `ritt.gang=4,ritt.v=7.8` hinter dem Ort): Was dem Pferd ein Bild hinterherhinkt, fällt im Schritt nicht auf. Zahl hinter „im Takt“ beachten. Schatten entstehen deshalb in jedem Bild neu, ihr Raster steht fest und dreht sich nur in Schritten von einem Sechstelgrad mit der Sonne.

## Parcours

Ein Parcours ist eine Liste aus Hindernissen mit Ort, Drehung (Schritte zu 15 Grad), Stufe und Farbe (`src/1l-parcours.ts`). Gewertet wird allein nach der Spur des Ritts, zehn Punkte je Sekunde und die Absprünge. Browser und Server rechnen mit `laufWerten` dasselbe, der Server prüft dazu die vergangene Zeit. `node werkzeug/parcours.mjs [nr] --schreib` erzeugt die zwölf Vorbilder neu.

## Talwochen

Jede echte Woche öffnet sich im ganzen Tal ein neues Thema mit drei Szenen und einem Stück für den Hof (`src/1g-wochen.ts`, acht zum Start). Frühere Wochen bleiben offen. Neue Wochen kommen als weitere Einträge in `TALWOCHEN` dazu, das Stück dazu in `BAUTEN` (`1-model.ts`) und `BAUBILD` (`2d-bau.ts`).

## Tests

- `node test/regeln.mjs`: Regeln laufen bei gleichem Anfang immer gleich ab, Schummeln wird abgelehnt
- `node test/server.mjs`: Konten, Abgleich, Handel, Post, Löschen, Neustart
- `node test/balance.mjs`: spielt fünf Läufe über acht Wochen zu 20 Minuten am Tag und verlangt an jedem Tag neuen Inhalt; `viel` prüft 67 Minuten am Tag (jede Woche eine neue Geschichte), `neuling` sehr ungeübte Finger (die Geschichte bleibt schaffbar)
- `node test/stand.mjs`, danach `test/blaetter.mjs <2|4|6|9> [handy]`, `test/raum.mjs [handy]`, `test/minis.mjs <name> <pc|handy> <aktion …>`: Oberfläche im Browser (braucht Playwright)
- `node test/konto.mjs`, `node test/paar.mjs`: Anmeldung, Notfallcode, zwei Spieler am selben Server
- `node test/karte.mjs`, `node test/dorf.mjs`: jeder Fundort und jeder Weg ist zu Pferd erreichbar
- `node test/reiten.mjs <handy|pc|kameras>`, `node test/gemeinsam.mjs`: Ritt vom Stall bis zum Dorfplatz mit einem Finger oder mit Tasten, zwei Geräte im selben Tal
- `node test/weite.mjs <mittel|niedrig> <0|1>`, `node test/dreiecke.mjs <mittel|niedrig>`: Obergrenzen je Bild im Tal und am vollsten Hof
- `node test/klang.mjs <hufe|ereignisse|umgebung|musik|dauer|leben>`: misst den Klang
- `node test/frei.mjs`, `node test/parcours.mjs`, `node test/parcoursritt.mjs`: Freiarbeit, Bauregeln und Fälschungen, alle Vorbilder mit dem echten Pferd
- `node test/artefakt.mjs <reiten|woche|geraete>`: gehostete Fassung mit nachgebauter Datenbank, Talwoche und zweitem Gerät

`PORT0` verschiebt die Ports, damit mehrere Tests nebeneinander laufen, `FREI=0` lässt in `balance.mjs` das freie Reiten weg.

Der Shop ist eine Attrappe ohne Zahlung.
