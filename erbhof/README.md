# Erbhof

Aufbausimulation mit Pferden, online gespielt: Konten, Spielstand auf dem Server, ein gemeinsames Tal mit Hofbesuchen, Dorfplatz, Talmarkt und Ranglisten. Grafik in 3D (three.js), läuft im Browser am PC und am Handy.

## Bauen und starten

- `npm install`, danach `node bauen.mjs`: übersetzt `src/`, erzeugt `dist/index.html` (eine einzelne Datei) und die Regeln für den Server
- `node server/server.mjs`: Spielserver mit der Seite unter `http://localhost:8080` (Node 22 oder neuer, Daten in SQLite unter `server/daten/`)
- Umgebungsvariablen: `PORT`, `DATEN` (Ordner der Datenbank), `TALSTART` (Beginn der ersten Talwoche, zum Beispiel `2027-03-01T00:00+01:00`; ohne Angabe der Montag der Woche, in der der Server zum ersten Mal lief), `TESTSHOP=1` (Testgutschriften im Shop, nur zum Ausprobieren), `PRUEFTEMPO` (nur für Tests)

## Aufbau

- `src/1-model.ts` bis `1g-wochen.ts`: alle Regeln und Inhalte, ohne Grafik. Jede Änderung am Spielstand ist ein Befehl aus `1e-befehle.ts`. Browser und Server rechnen denselben Befehl mit demselben Ergebnis
- `src/2a-form.ts` bis `2h-leben.ts`: 3D-Grafik (Formen, Pferde, Menschen, Gebäude, Landschaft, Räume, Dorfplatz). `2e-himmel.ts` Wolken und Berge, `2e-boden.ts` Felder, Wege und Bodenstoff, `2e-ferne.ts` Wald, Hecken und Nachbarhöfe, `2e-wasser.ts` Fluss und Spiegelung, `2e-wiese.ts` Gras, `2g-natur.ts` Rauch, Blätter und Tiere
- `src/3-mini.ts`: Minispiele, `src/3c-netz.ts`: Verbindung zum Server
- `src/4-ui.ts`, `4b-ui.ts`, `4c-ui.ts`: Blätter und Listen, `src/5a-leben.ts`, `5b-main.ts`: Leben auf dem Hof, Ablauf, Eingabe
- `src/stil.css`: Aussehen der Oberfläche. `url(bild:NAME)` und `url(schrift:NAME)` holen Dateien aus `src/bilder/` und `src/schriften/`, `bauen.mjs` bettet sie ein
- `werkzeug/`: 3D-Modelle der Symbole, Rahmen, Schilder und des Logos. `node werkzeug/symbole.mjs [symbole|flaechen]` rechnet daraus die Bilder in `src/bilder/` neu (braucht Playwright)
- `werkzeug/grafikprobe/`: Bilder aus fester Kamera, heute und mit der Grafikprobe für Schritt 1. `node seite.mjs`, dann `node grafik.mjs heute|ziel`
- `konzept/roadmap/`: Roadmap 2027 und 2028. Inhalt in `daten.mjs`, `node bauen.mjs` erzeugt Seite und Text, `dokument.py` das Word-Dokument aus der pandoc-Ausgabe
- `server/server.mjs`: Konten, Prüfung aller Befehle, Tal, Handel, Post, Dorfplatz

Der Server entscheidet: Er rechnet jedes Befehlspaket nach und weist ab, was nicht zu den Regeln oder zur vergangenen Zeit passt. Der Browser zeigt das Ergebnis sofort und übernimmt bei Abweichung den Stand des Servers.

## Talwochen

Jede echte Woche öffnet sich im ganzen Tal ein neues Thema mit drei Szenen und einem Stück für den Hof (`src/1g-wochen.ts`, acht zum Start). Frühere Wochen bleiben offen. Neue Wochen kommen als weitere Einträge in `TALWOCHEN` dazu, das Stück dazu in `BAUTEN` (`1-model.ts`) und `BAUBILD` (`2d-bau.ts`).

## Tests

- `node test/regeln.mjs`: Regeln laufen bei gleichem Anfang immer gleich ab, Schummeln wird abgelehnt
- `node test/server.mjs`: Konten, Abgleich, Handel, Post, Löschen, Neustart
- `node test/balance.mjs`: spielt fünf Läufe über acht Wochen zu 20 Minuten am Tag und verlangt an jedem Tag neuen Inhalt; `viel` prüft 67 Minuten am Tag (jede Woche eine neue Geschichte), `neuling` sehr ungeübte Finger (die Geschichte bleibt schaffbar)
- `node test/stand.mjs`, danach `test/blaetter.mjs <2|4|6|9> [handy]`, `test/raum.mjs [handy]`, `test/minis.mjs <name> <pc|handy> <aktion …>`: Oberfläche im Browser (braucht Playwright)
- `node test/konto.mjs`, `node test/paar.mjs`: Anmeldung, Notfallcode, zwei Spieler am selben Server
- `node test/artefakt.mjs`: gehostete Fassung mit nachgebauter Datenbank, Talwoche und zweitem Gerät

Der Shop ist eine Attrappe ohne Zahlung.
