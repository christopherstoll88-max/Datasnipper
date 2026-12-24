# Erbhof

Aufbausimulation mit Pferden im Browser. Alle vier Phasen des Spielkonzepts v3: Bauernhof, Reiterhof, Gestüt, Schlossgestüt.

- `src/1-model.ts`: Spielregeln und alle Zahlen (Preise, Bedürfnisse, Ansehen), ohne Grafik
- `src/1b-ausbau.ts`: Regeln ab Phase 2 (Personal, Zucht, Turniere, Räume, Feste, Jahreszeiten); auch die übrigen Dateien haben je einen `b`-Teil dafür
- `src/2-art.ts`: Zeichnungen, `src/3-mini.ts`: Minispiele, `src/4-ui.ts`: Felder und Dialoge, `src/5-main.ts`: Ablauf und Eingabe
- `node bauen.mjs` erzeugt `dist/index.html`, eine einzelne Datei, die direkt im Browser läuft (braucht `tsc`)
- `node test/balance.mjs` spielt alle Phasen automatisch durch und prüft, dass der Schluss ohne Shop erreichbar ist
- `node test/spiel.mjs [Bilderordner] [pc|handy]` spielt Phase 1 im Browser durch, `test/ausbau.mjs` die Phasen 2 bis 4 (braucht Playwright)

Der Spielstand liegt im `localStorage` unter `erbhof_v1`. Der Shop ist eine Attrappe ohne Zahlung.
