# Erbhof

Aufbausimulation mit Pferden im Browser. Diese Fassung enthält Phase 1 (Bauernhof) des Spielkonzepts v3.

- `src/1-model.ts`: Spielregeln und alle Zahlen (Preise, Bedürfnisse, Ansehen), ohne Grafik
- `src/2-art.ts`: Zeichnungen, `src/3-mini.ts`: Minispiele, `src/4-ui.ts`: Felder und Dialoge, `src/5-main.ts`: Ablauf und Eingabe
- `node bauen.mjs` erzeugt `dist/index.html`, eine einzelne Datei, die direkt im Browser läuft (braucht `tsc`)
- `node test/balance.mjs` spielt Phase 1 automatisch durch und prüft, dass das Ziel ohne Shop erreichbar ist
- `node test/spiel.mjs [Bilderordner] [pc|handy]` spielt die gebaute Seite im Browser durch (braucht Playwright)

Der Spielstand liegt im `localStorage` unter `erbhof_v1`. Der Shop ist eine Attrappe ohne Zahlung.
