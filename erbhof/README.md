# Erbhof

Aufbausimulation mit Pferden, online gespielt: Konten, Spielstand auf dem Server, ein gemeinsames Tal mit Hofbesuchen, Dorfplatz, Talmarkt und Ranglisten. Grafik in 3D (three.js), läuft im Browser am PC und am Handy.

## Bauen und starten

- `npm install`, danach `node bauen.mjs`: übersetzt `src/`, erzeugt `dist/index.html` (eine einzelne Datei) und die Regeln für den Server
- `node server/server.mjs`: Spielserver mit der Seite unter `http://localhost:8080` (Node 22 oder neuer, Daten in SQLite unter `server/daten/`)
- Umgebungsvariablen: `PORT`, `DATEN` (Ordner der Datenbank), `TESTSHOP=1` (Testgutschriften im Shop, nur zum Ausprobieren), `PRUEFTEMPO` (nur für Tests)

## Aufbau

- `src/1-model.ts` bis `1f-tal.ts`: alle Regeln und Inhalte, ohne Grafik. Jede Änderung am Spielstand ist ein Befehl aus `1e-befehle.ts`. Browser und Server rechnen denselben Befehl mit demselben Ergebnis
- `src/2a-form.ts` bis `2h-leben.ts`: 3D-Grafik (Formen, Pferde, Menschen, Gebäude, Landschaft, Räume, Dorfplatz)
- `src/3-mini.ts`: Minispiele, `src/3c-netz.ts`: Verbindung zum Server
- `src/4-ui.ts`, `4b-ui.ts`, `4c-ui.ts`: Blätter und Listen, `src/5a-leben.ts`, `5b-main.ts`: Leben auf dem Hof, Ablauf, Eingabe
- `server/server.mjs`: Konten, Prüfung aller Befehle, Tal, Handel, Post, Dorfplatz

Der Server entscheidet: Er rechnet jedes Befehlspaket nach und weist ab, was nicht zu den Regeln oder zur vergangenen Zeit passt. Der Browser zeigt das Ergebnis sofort und übernimmt bei Abweichung den Stand des Servers.

## Tests

- `node test/regeln.mjs`: Regeln laufen bei gleichem Anfang immer gleich ab, Schummeln wird abgelehnt
- `node test/server.mjs`: Konten, Abgleich, Handel, Post, Löschen, Neustart
- `node test/balance.mjs`: spielt fünf Läufe über acht Wochen und verlangt an jedem Tag neuen Inhalt
- `node test/stand.mjs`, danach `test/blaetter.mjs <2|4|6|9> [handy]`, `test/raum.mjs [handy]`, `test/minis.mjs <name> <pc|handy> <aktion …>`: Oberfläche im Browser (braucht Playwright)
- `node test/konto.mjs`, `node test/paar.mjs`: Anmeldung, Notfallcode, zwei Spieler am selben Server

Der Shop ist eine Attrappe ohne Zahlung.
