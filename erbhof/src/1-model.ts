// Spiellogik ohne Grafik und ohne DOM. Alle Regeln und Zahlen der Phase 1 stehen hier.

type Wetter = 'sonne' | 'wolken' | 'regen' | 'gewitter' | 'schnee' | 'nebel';
type Bed = 'futter' | 'wasser' | 'sauber' | 'bewegung' | 'laune' | 'gesund';
type Wert = 'ausdauer' | 'tempo' | 'springen' | 'rittig' | 'gehorsam';
type Bauart = 'haus' | 'stall' | 'koppel' | 'wiese' | 'heuboden' | 'sattel' | 'mist' | 'wasser'
  | 'baum' | 'bank' | 'blumen' | 'laterne' | 'halle'
  | 'platz' | 'estall' | 'paddock' | 'wasch' | 'stueb' | 'parkplatz' | 'gutshaus' | 'zucht' | 'hengst' | 'tplatz' | 'gelaende' | 'laden' | 'feld'
  | 'marstall' | 'reitbahn' | 'remise' | 'park' | 'weg' | 'brunnen' | 'hecke'
  | 'teich' | 'schmiede' | 'statue' | 'glocken' | 'scheuche' | 'lichter' | 'fahne' | 'strohballen' | 'vogelhaus' | 'rosenbogen' | 'strandkorb' | 'kuerbis' | 'bienen' | 'schneemann' | 'maibaum' | 'tulpen' | 'siegerpodest' | 'brunnenrose' | 'lampions' | 'pavillon' | 'schwan' | 'jubelbogen' | 'wegweiser' | 'tafel' | 'fernrohr' | 'windspiel' | 'drachen' | 'blumenboot' | 'hofschild' | 'mosaik';

interface Pferd {
  id: string; name: string; rasse: string; alter: number; art: 'Stute' | 'Wallach' | 'Hengst';
  fell: string; maehne: string; blesse: boolean; socken: boolean; groesse: number; charakter: string;
  bed: Record<Bed, number>; bindung: number; hufe: number;
  wert: Record<Wert, number>; anlage: Record<Wert, number>;
  ort: 'stall' | 'koppel'; halfter: string;
  gene?: Gene; mutter?: Ahne; vater?: Ahne; fohlen?: number; siege?: number;
}
interface Bau { id: string; art: Bauart; x: number; y: number; w: number; h: number; ok: boolean; arbeit: number; mist: number; reif: number }
interface Gast { id: string; name: string; art: 'schule' | 'pony'; lohn: number }
interface Auftrag { id: string; art: 'ausreiten' | 'fohlen' | 'heu'; von: string; text: string; lohn: number }
interface Spielstand {
  v: 1; tag: number; min: number; taler: number; gold: number; heu: number; ansehen: number; stufe: number;
  name: string; haar: string; haut: string; jacke: string; hat: string[];
  pferde: Pferd[]; bauten: Bau[]; gaeste: Gast[]; auftraege: Auftrag[]; markt: Pferd[];
  bestellt: string[]; wetter: Wetter;
  tut: number; stat: Record<string, number>; gesehen: string[]; sperre: boolean; nr: number;
  heute: Heute;
  personal: Kraft[]; bewerber: Kraft[]; einsteller: Einsteller[]; schleifen: Schleife[]; traechtig: { stute: string; vater: Vater; tage: number }[];
  raeume: Raum[]; zuchtbuch: string[]; projekte: string[]; aufgaben: Aufgabe[]; punkte: number; starts: number; feste: Record<string, number>;
  ergebnis: Ergebnis | null; meldung: string; decke: string;
}

const RASTER = 16, WEG_Y = 14, ZIEL = 100, HALLE_PREIS = 1200;
const TAGE = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
const BED_NAME: Record<Bed, string> = { futter: 'Futter', wasser: 'Wasser', sauber: 'Sauberkeit', bewegung: 'Bewegung', laune: 'Laune', gesund: 'Gesundheit' };
const WERT_NAME: Record<Wert, string> = { gehorsam: 'Gehorsam', rittig: 'Rittigkeit', ausdauer: 'Ausdauer', tempo: 'Schnelligkeit', springen: 'Springvermögen' };
const BEDS = Object.keys(BED_NAME) as Bed[], WERTE = Object.keys(WERT_NAME) as Wert[];

/** frei: steht erst im Katalog, wenn es verdient wurde (Kalender oder Nebengeschichte). */
interface BauInfo { name: string; w: number; h: number; preis: number; info: string; deko?: boolean; max?: number; stufe?: number; frei?: boolean }
const BAUTEN: Record<Bauart, BauInfo> = {
  haus: { name: 'Bauernhaus', w: 3, h: 2, preis: 0, info: 'Das Haus der Großtante.' },
  stall: { name: 'Stall', w: 3, h: 2, preis: 320, info: 'Zwei weitere Boxen.', max: 4 },
  koppel: { name: 'Koppel', w: 4, h: 3, preis: 140, info: 'Weide für zwei weitere Pferde.' },
  wiese: { name: 'Heuwiese', w: 3, h: 3, preis: 110, info: 'Alle drei Tage 8 Ballen Heu.' },
  heuboden: { name: 'Heuboden', w: 2, h: 2, preis: 160, info: 'Platz für 24 Ballen mehr, 2 Ballen mehr je Mahd.', max: 3 },
  sattel: { name: 'Sattelkammer', w: 2, h: 1, preis: 180, info: 'Training wirkt um ein Viertel besser, Reitstunden bringen 5 Taler mehr.', max: 1 },
  mist: { name: 'Misthaufen', w: 1, h: 1, preis: 40, info: 'Misten geht fast doppelt so schnell.', max: 1 },
  wasser: { name: 'Wasserstelle', w: 1, h: 1, preis: 90, info: 'Pferde auf der Koppel trinken selbst.', max: 1 },
  baum: { name: 'Apfelbaum', w: 1, h: 1, preis: 35, info: 'Schatten für den Hof.', deko: true },
  bank: { name: 'Bank', w: 1, h: 1, preis: 25, info: 'Hier warten die Eltern.', deko: true },
  blumen: { name: 'Blumenkasten', w: 1, h: 1, preis: 15, info: 'Geranien, was sonst.', deko: true },
  laterne: { name: 'Laterne', w: 1, h: 1, preis: 30, info: 'Leuchtet am Abend.', deko: true },
  halle: { name: 'Reithalle', w: 5, h: 3, preis: HALLE_PREIS, info: 'Macht aus dem Bauernhof einen Reiterhof.', max: 1 },
  platz: { name: 'Außenreitplatz', w: 4, h: 3, preis: 450, info: 'Ein Reitkind mehr am Tag, außer bei Regen.', max: 1, stufe: 2 },
  estall: { name: 'Einstellerstall', w: 4, h: 2, preis: 700, info: 'Vier Boxen, die Kunden mieten.', max: 2, stufe: 2 },
  paddock: { name: 'Paddock', w: 3, h: 2, preis: 220, info: 'Auslauf, den Einsteller schätzen.', max: 2, stufe: 2 },
  wasch: { name: 'Waschplatz', w: 2, h: 1, preis: 180, info: 'Putzen wirkt stärker, Einsteller sind zufriedener.', max: 1, stufe: 2 },
  stueb: { name: 'Reiterstübchen', w: 2, h: 2, preis: 480, info: 'Kakao und Reiterferien: im Sommer drei Kinder mehr am Tag.', max: 1, stufe: 2 },
  parkplatz: { name: 'Parkplatz', w: 3, h: 2, preis: 260, info: 'Ein Reitkind mehr am Tag.', max: 1, stufe: 2 },
  gutshaus: { name: 'Gutshaus', w: 4, h: 3, preis: 2500, info: 'Das alte Gutshaus. Der Schritt zum Gestüt.', max: 1, stufe: 2 },
  zucht: { name: 'Zuchtstall', w: 3, h: 2, preis: 900, info: 'Drei große Boxen, eine davon zum Abfohlen.', max: 2, stufe: 3 },
  hengst: { name: 'Hengststation', w: 2, h: 2, preis: 600, info: 'Deckhengste zur Auswahl. Eigene Hengste bringen Deckgebühren.', max: 1, stufe: 3 },
  tplatz: { name: 'Turnierplatz', w: 5, h: 4, preis: 1400, info: 'Mit Tribüne. Hier finden eigene Turniere statt.', max: 1, stufe: 3 },
  gelaende: { name: 'Geländestrecke', w: 4, h: 2, preis: 700, info: 'Ausritte trainieren deutlich stärker.', max: 1, stufe: 3 },
  laden: { name: 'Hofladen', w: 2, h: 2, preis: 800, info: 'Verkauft jeden Tag Marmelade, Eier und Heukissen.', max: 1, stufe: 3 },
  feld: { name: 'Haferfeld', w: 3, h: 3, preis: 260, info: 'Mit einem Landwirt täglich 4 Rationen Futter, dazu Ware für den Hofladen.', max: 3, stufe: 3 },
  marstall: { name: 'Marstall', w: 5, h: 2, preis: 2200, info: 'Sechs fürstliche Boxen.', max: 1, stufe: 4 },
  reitbahn: { name: 'Barocke Reitbahn', w: 5, h: 3, preis: 1600, info: 'Für Quadrillen und Schaubilder.', max: 1, stufe: 4 },
  remise: { name: 'Kutschenremise', w: 3, h: 2, preis: 1000, info: 'Kutschen für Fahrten mit Gästen.', max: 1, stufe: 4 },
  park: { name: 'Schlosspark', w: 4, h: 4, preis: 1200, info: 'Bringt jeden Tag Ansehen.', max: 1, stufe: 4 },
  weg: { name: 'Weg', w: 1, h: 1, preis: 5, info: 'Feiner Kies.', deko: true, stufe: 2 },
  hecke: { name: 'Hecke', w: 1, h: 1, preis: 12, info: 'Sauber geschnitten.', deko: true, stufe: 2 },
  teich: { name: 'Teich', w: 3, h: 3, preis: 380, info: 'Schilf, Seerosen und Platz für Enten.', deko: true, max: 1, stufe: 2 },
  schmiede: { name: 'Hofschmiede', w: 2, h: 2, preis: 900, info: 'Hufe halten doppelt so lange, der Beschlag kostet die Hälfte.', max: 1, stufe: 3 },
  statue: { name: 'Reiterstandbild', w: 1, h: 1, preis: 300, info: 'Ein Pferd in Bronze.', deko: true, frei: true },
  glocken: { name: 'Hofglocke', w: 1, h: 1, preis: 120, info: 'Läutet zum Feierabend.', deko: true, frei: true },
  scheuche: { name: 'Vogelscheuche', w: 1, h: 1, preis: 30, info: 'Trägt eine alte Jacke von Bauer Hinrichs.', deko: true, frei: true },
  lichter: { name: 'Lichterkette', w: 1, h: 1, preis: 40, info: 'Leuchtet am Abend bunt.', deko: true, frei: true },
  fahne: { name: 'Hoffahne', w: 1, h: 1, preis: 40, info: 'Weht über dem Hof.', deko: true, frei: true },
  strohballen: { name: 'Strohballen mit Kürbis', w: 1, h: 1, preis: 20, info: 'Für die Erntezeit.', deko: true, frei: true },
  vogelhaus: { name: 'Vogelhaus', w: 1, h: 1, preis: 25, info: 'Meisen und Rotkehlchen kommen von allein.', deko: true, frei: true },
  rosenbogen: { name: 'Rosenbogen', w: 1, h: 1, preis: 60, info: 'Blüht von Mai bis Oktober.', deko: true, frei: true },
  strandkorb: { name: 'Strandkorb', w: 1, h: 1, preis: 80, info: 'Mit Blick auf die Koppel.', deko: true, frei: true },
  kuerbis: { name: 'Kürbisse', w: 1, h: 1, preis: 20, info: 'Fünf Stück, frisch vom Feld.', deko: true, frei: true },
  bienen: { name: 'Bienenstöcke', w: 1, h: 1, preis: 70, info: 'Zwei Völker, sehr fleißig.', deko: true, frei: true },
  schneemann: { name: 'Schneemann', w: 1, h: 1, preis: 20, info: 'Schmilzt hier nie.', deko: true, frei: true },
  maibaum: { name: 'Maibaum', w: 1, h: 1, preis: 90, info: 'Mit Bändern in drei Farben.', deko: true, frei: true },
  tulpen: { name: 'Tulpenbeet', w: 1, h: 1, preis: 35, info: 'Dreißig Zwiebeln in Reih und Glied.', deko: true, frei: true },
  siegerpodest: { name: 'Siegerpodest', w: 1, h: 1, preis: 90, info: 'Platz eins ist immer frei.', deko: true, frei: true },
  brunnenrose: { name: 'Rosenbrunnen', w: 1, h: 1, preis: 160, info: 'Mit Blüten bis zum Rand.', deko: true, frei: true },
  lampions: { name: 'Lampions', w: 1, h: 1, preis: 50, info: 'Für lange Sommerabende.', deko: true, frei: true },
  pavillon: { name: 'Pavillon', w: 1, h: 1, preis: 220, info: 'Acht Säulen und ein Kupferdach.', deko: true, frei: true },
  schwan: { name: 'Schwanenteich', w: 1, h: 1, preis: 140, info: 'Klein, aber mit Schwan.', deko: true, frei: true },
  jubelbogen: { name: 'Jubiläumsbogen', w: 1, h: 1, preis: 260, info: 'Zum dreihundertsten Geburtstag des Schlosses.', deko: true, frei: true },
  wegweiser: { name: 'Wegweiser ins Tal', w: 1, h: 1, preis: 70, info: 'Zeigt zu allen Höfen.', deko: true, frei: true },
  tafel: { name: 'Lange Tafel', w: 1, h: 1, preis: 110, info: 'Ein Stück vom Tisch, an dem alle saßen.', deko: true, frei: true },
  fernrohr: { name: 'Fernrohr', w: 1, h: 1, preis: 120, info: 'Bis eintausendzweihundertsechs und weiter.', deko: true, frei: true },
  windspiel: { name: 'Windspiel aus Hufeisen', w: 1, h: 1, preis: 90, info: 'Klimpert immer ein bisschen zu spät.', deko: true, frei: true },
  drachen: { name: 'Sockendrachen', w: 1, h: 1, preis: 80, info: 'Der Schwanz besteht aus Einzelstücken.', deko: true, frei: true },
  blumenboot: { name: 'Blumenboot', w: 1, h: 1, preis: 130, info: 'Mit Flaschenpost im Bug.', deko: true, frei: true },
  hofschild: { name: 'Geschnitztes Hofschild', w: 1, h: 1, preis: 90, info: 'Fünf Beine. Eins ist der Schweif.', deko: true, frei: true },
  mosaik: { name: 'Talmosaik', w: 1, h: 1, preis: 150, info: 'Ein Pferd aus Steinen von allen Höfen.', deko: true, frei: true },
  brunnen: { name: 'Springbrunnen', w: 1, h: 1, preis: 180, info: 'Plätschert leise.', deko: true, stufe: 3 },
};

let zufall: () => number = Math.random;
/** Mischt eine Kopie der Liste. Überall gleich, damit Server und Browser dasselbe Ergebnis bekommen. */
const mische = <T,>(l: T[]): T[] => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(zufall() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const nass = (s: Spielstand) => s.wetter === 'regen' || s.wetter === 'gewitter';
const klemm = (v: number, a = 0, b = 100) => Math.max(a, Math.min(b, v));
const waehle = <T,>(a: T[]): T => a[Math.floor(zufall() * a.length)];
const bed = (f: number, w: number, s: number, b: number, l: number, g: number): Record<Bed, number> =>
  ({ futter: f, wasser: w, sauber: s, bewegung: b, laune: l, gesund: g });
const werte = (g: number, r: number, a: number, t: number, s: number): Record<Wert, number> =>
  ({ gehorsam: g, rittig: r, ausdauer: a, tempo: t, springen: s });

/** wahl kommt von der Anmeldung: die Figur und eine der sechs Grundfarben für die Jacke. */
function neuesSpiel(name: string, haar: string, haut: string, wahl?: Partial<FigurWahl> & { jacke?: string }): Spielstand {
  const jacke = wahl?.jacke && SHOPFARBEN.includes(wahl.jacke) ? wahl.jacke : '#2f6fb0';
  const bau = (id: string, art: Bauart, x: number, y: number, ok = true, w = BAUTEN[art].w, h = BAUTEN[art].h): Bau =>
    ({ id, art, x, y, w, h, ok, arbeit: 0, mist: 0, reif: 0 });
  const stall = bau('b1', 'stall', 6, 4, false, 4, 2); stall.mist = 70;
  const wiese = bau('b3', 'wiese', 12, 3); wiese.reif = 3;
  return ergaenze({
    v: 1, tag: 1, min: 420, taler: 250, gold: 0, heu: 8, ansehen: 0, stufe: 1,
    name: name || 'Marie', haar, haut, jacke, hat: [...new Set(['#2f6fb0', '#c0392b', jacke])], figur: figurSauber(wahl),
    pferde: [
      { id: 'p1', name: 'Rosalie', rasse: 'Freizeitpferd', alter: 21, art: 'Stute', fell: '#a9562b', maehne: '#c98a4b', blesse: true, socken: true, groesse: 1, charakter: 'verschmust',
        bed: bed(38, 45, 30, 40, 48, 78), bindung: 25, hufe: 55, wert: werte(62, 50, 35, 22, 20), anlage: werte(90, 75, 50, 40, 40), ort: 'stall', halfter: '#c0392b' },
      { id: 'p2', name: 'Moritz', rasse: 'Freizeitpferd', alter: 4, art: 'Wallach', fell: '#4a3126', maehne: '#1d1512', blesse: false, socken: true, groesse: 1.05, charakter: 'stur',
        bed: bed(42, 45, 34, 25, 40, 88), bindung: 8, hufe: 60, wert: werte(10, 12, 30, 40, 30), anlage: werte(80, 85, 85, 90, 88), ort: 'stall', halfter: '#c0392b' },
    ],
    bauten: [bau('b0', 'haus', 1, 8, true), stall, bau('b2', 'koppel', 8, 8, false, 5, 4), wiese, bau('b4', 'baum', 5, 8), bau('b5', 'baum', 14, 11)],
    gaeste: [], auftraege: [], markt: [], bestellt: [], wetter: 'sonne', tut: 0,
    stat: {}, gesehen: [], sperre: false, nr: 10, heute: { ein: 0, aus: 0, ansehen: 0, goldritt: false },
  } as unknown as Spielstand);
}

const wochentag = (s: Spielstand) => (s.tag - 1) % 7;
const uhr = (s: Spielstand) => `${String(Math.floor(s.min / 60)).padStart(2, '0')}:${String(Math.floor(s.min % 60)).padStart(2, '0')}`;
const pferd = (s: Spielstand, id: string) => s.pferde.find(p => p.id === id);
const fertig = (s: Spielstand, art: Bauart) => s.bauten.some(b => b.art === art && b.ok && !b.arbeit);
const zufrieden = (p: Pferd) => BEDS.reduce((a, b) => a + p.bed[b], 0) / BEDS.length;
const boxen = (s: Spielstand) => s.bauten.reduce((a, b) => a + (b.art === 'stall' && !(b.arbeit && b.ok) ? (b.w === 4 ? (b.ok ? 3 : 2) : 2) : 0), 0) + zahlBau(s, 'zucht') * 3 + zahlBau(s, 'marstall') * 6;
const weide = (s: Spielstand) => s.bauten.reduce((a, b) => a + (b.art === 'koppel' && b.ok && !b.arbeit ? (b.w === 5 ? 3 : 2) : 0), 0);
const heuMax = (s: Spielstand) => 16 + 24 * zahlBau(s, 'heuboden');
const dekoWert = (s: Spielstand) => Math.min(6, s.bauten.filter(b => BAUTEN[b.art].deko).length);

function geld(s: Spielstand, n: number) {
  s.taler += n; if (n > 0) s.heute.ein += n; else s.heute.aus -= n;
}
function ruf(s: Spielstand, n: number) {
  const v = s.ansehen; s.ansehen = klemm(v + n, s.stufe > 1 ? (s.stufe - 1) * 100 : 0, rufMax(s)); s.heute.ansehen += s.ansehen - v;
}
const zaehl = (s: Spielstand, k: string) => { s.stat[k] = (s.stat[k] || 0) + 1; };

/** Lässt Spielzeit vergehen. Der Tag endet um 22 Uhr; danach steht die Uhr, bis geschlafen wird. */
function vergeht(s: Spielstand, minuten: number) {
  const m = Math.min(minuten, 1320 - s.min); if (m <= 0) return;
  const vor = s.min; s.min += m;
  const jz = jahreszeit(s), traenke = fertig(s, 'wasser'), regen = nass(s), d = dekoWert(s), donner = s.wetter === 'gewitter';
  const mist = s.bauten.find(b => b.art === 'stall')?.mist || 0;
  for (const p of s.pferde) {
    const b = p.bed, k = p.ort === 'koppel';
    b.futter = klemm(b.futter + m * (k ? (jz === 3 ? -0.03 : 0.012) : -0.065));
    b.wasser = klemm(b.wasser + m * (k && traenke ? 0.3 : jz === 1 ? -0.09 : -0.075));
    b.sauber = klemm(b.sauber - m * (k ? (regen ? 0.07 : 0.03) : 0.012 + mist * 0.0004));
    if (k ? b.bewegung < 75 : true) b.bewegung = klemm(b.bewegung + m * (k ? 0.08 : -0.045));
    const ziel = (b.futter + b.wasser + b.sauber + b.bewegung) / 4 + p.bindung * 0.1 + d - (k ? 0 : mist * 0.08) - (donner && p.charakter === 'schreckhaft' ? 18 : 0) + (k && s.wetter === 'schnee' ? 4 : 0);
    b.laune = klemm(b.laune + klemm(ziel - b.laune, -1, 1) * 0.04 * m);
    const not = Math.min(b.futter, b.wasser, b.sauber + 10, p.hufe + 10);
    b.gesund = klemm(b.gesund + m * (not < 15 ? -0.03 : not > 40 ? 0.012 : 0), 10);
  }
  for (const b of s.bauten) if (b.art === 'stall') b.mist = klemm(b.mist + m * 0.012 * s.pferde.filter(p => p.ort === 'stall').length);
  if (vor < 840 && s.min >= 840) gaesteKommen(s);
  uhrwerk(s, vor);
}

const KINDER = ['Lena', 'Mia', 'Emma', 'Jonas', 'Clara', 'Ida', 'Paul', 'Frieda', 'Leni', 'Ben', 'Hanna', 'Greta'];
function gaesteKommen(s: Spielstand) {
  if (s.tut < TUT_ENDE || !offen(s, 'kinder')) return;
  const wo = wochentag(s) >= 5;
  let n = wo ? 3 : 1 + (s.ansehen > 30 ? 1 : 0) + (s.ansehen > 65 ? 1 : 0);
  if (s.stufe > 1) n += 1 + zahlBau(s, 'parkplatz') + (jahreszeit(s) === 1 && zahlBau(s, 'stueb') ? 3 : 0) + (nass(s) || s.wetter === 'schnee' ? 0 : zahlBau(s, 'platz'));
  if (nass(s) && s.stufe === 1) n = Math.max(1, n - 1);
  const namen = mische(KINDER);
  s.gaeste = Array.from({ length: n }, (_, i) => ({ id: 'g' + s.nr++, name: namen[i], art: wo ? 'pony' as const : 'schule' as const, lohn: (wo ? 26 : 30) + Math.round(Math.min(s.ansehen, 250) / 8) - (wo && s.stufe === 1 ? Math.round(s.ansehen / 8) : 0) }));
}

const NACHBARN = ['Frau Petersen', 'Bauer Hinrichs', 'Familie Lorenz', 'Herr Tamm', 'Frau Okafor'];
function neuerAuftrag(s: Spielstand) {
  const art = waehle(['ausreiten', 'fohlen', 'heu'] as const), von = waehle(NACHBARN);
  const alle = AUFTRAGSTEXTE[art], neu = alle.filter(t => !s.auftraege.some(a => a.text === t)), text = waehle(neu.length ? neu : alle);
  s.auftraege.push({ id: 'a' + s.nr++, art, von, text, lohn: { ausreiten: 45, fohlen: 50, heu: 55 }[art] + Math.floor(zufall() * 4) * 5 + (s.stufe - 1) * 12 });
}

const MARKTPFERDE: [string, string, 'Stute' | 'Wallach', string, string, number, string][] = [
  ['Flocke', 'Haflinger', 'Stute', '#c98a45', '#f2e3c2', 0.92, 'verspielt'],
  ['Sturmwind', 'Freizeitpferd', 'Wallach', '#b9bcc2', '#7d828c', 1.03, 'mutig'],
  ['Krümel', 'Shetlandpony', 'Wallach', '#3b2b24', '#6b5140', 0.72, 'stur'],
  ['Luna', 'Welsh-Pony', 'Stute', '#e9e4da', '#cfc7b8', 0.85, 'schreckhaft'],
  ['Kastanie', 'Freizeitpferd', 'Stute', '#7d3f22', '#2a1a14', 1, 'verschmust'],
  ['Fjell', 'Fjordpferd', 'Wallach', '#d8bd8a', '#4d4338', 0.9, 'mutig'],
];
function marktTag(s: Spielstand) {
  const frei = mische(MARKTPFERDE.filter(m => !s.pferde.some(p => p.name === m[0]))).slice(0, 3);
  s.markt = frei.map(m => {
    const r = (a: number, b: number) => Math.round(a + zufall() * (b - a));
    return mitWesen({ id: 'p' + s.nr++, name: m[0], rasse: m[1], alter: r(5, 13), art: m[2], fell: m[3], maehne: m[4], blesse: zufall() > 0.5, socken: zufall() > 0.5, groesse: m[5], charakter: m[6],
      bed: bed(70, 70, 60, 55, 60, 90), bindung: 5, hufe: r(50, 90), wert: werte(r(35, 60), r(30, 50), r(25, 50), r(25, 50), r(20, 50)),
      anlage: werte(r(65, 95), r(60, 95), r(60, 95), r(55, 95), r(55, 95)), ort: 'stall' as const, halfter: '#c0392b' });
  });
}
const marktPreis = (p: Pferd) => Math.round((260 + WERTE.reduce((a, w) => a + p.wert[w] * 0.6 + p.anlage[w] * 0.3, 0)) / 10) * 10;

// ---------------------------------------------------------------- Handlungen

type Handlung = 'futter' | 'wasser' | 'putzen' | 'fuehren' | 'ausritt' | 'boden' | 'misten' | 'maehen' | 'zaun'
  | 'stunde' | 'auftrag' | 'runde' | 'raus' | 'einstell' | 'turnier' | 'fest' | 'kunst' | 'reise' | 'freiarbeit';
const HANDLUNG: Record<Handlung, { name: string; min: number }> = {
  futter: { name: 'Füttern', min: 10 }, wasser: { name: 'Tränken', min: 5 }, putzen: { name: 'Putzen', min: 20 },
  fuehren: { name: 'Führen', min: 5 }, ausritt: { name: 'Ausreiten', min: 60 }, boden: { name: 'Bodenarbeit', min: 40 },
  misten: { name: 'Misten', min: 30 }, maehen: { name: 'Heu machen', min: 60 }, zaun: { name: 'Zaun reparieren', min: 60 },
  stunde: { name: 'Reitstunde', min: 45 }, auftrag: { name: 'Auftrag', min: 60 },
  runde: { name: 'Stallrunde', min: 30 }, raus: { name: 'Alle raus oder rein', min: 15 }, einstell: { name: 'Einsteller versorgen', min: 40 }, turnier: { name: 'Turnier', min: 150 }, fest: { name: 'Fest', min: 240 },
  kunst: { name: 'Lektion üben', min: 40 }, reise: { name: 'Reise', min: 420 }, freiarbeit: { name: 'Freiarbeit', min: 30 },
};
const ZAUN_PREIS = 60, STALL_PREIS = 150;

function dauer(s: Spielstand, h: Handlung, id: string): number {
  if (h === 'misten' && fertig(s, 'mist')) return 15;
  if (h === 'auftrag') return { ausreiten: 60, fohlen: 120, heu: 20 }[s.auftraege.find(a => a.id === id)?.art || 'heu'];
  return HANDLUNG[h].min;
}

/** Krank, müde oder barfuß: Dieses Pferd trägt gerade niemanden. */
const mussRuhen = (p: Pferd): string | null => p.bed.gesund < 35 ? 'Krank' : p.hufe < 12 ? 'Hufschmied nötig' : p.bed.futter < 15 ? 'Zu hungrig' : p.bed.bewegung > 96 ? 'Müde' : null;
/** Was gegen einen Ritt ins Gelände spricht, ob kurz oder frei. */
const reitGrund = (s: Spielstand, p: Pferd): string | null => mussRuhen(p) || (p.wert.gehorsam < 25 ? 'Erst Bodenarbeit' : s.wetter === 'gewitter' && p.charakter === 'schreckhaft' ? 'Fürchtet den Donner' : null);

/** Sagt, warum etwas gerade nicht geht, oder null, wenn es geht. */
function hindernis(s: Spielstand, h: Handlung, id: string, id2 = ''): string | null {
  if (s.min + dauer(s, h, id) > 1320) return 'Heute zu spät';
  const p = pferd(s, h === 'stunde' ? id2 : id), b = s.bauten.find(x => x.id === id);
  if (p && istFohlen(p) && ['ausritt', 'boden', 'stunde', 'kunst', 'reise', 'freiarbeit'].includes(h)) return 'Noch ein Fohlen';
  if (p && s.ritt?.p === p.id) return 'Ist unterwegs';
  switch (h) {
    case 'futter': return !p ? 'Kein Pferd' : s.heu < 1 ? 'Kein Heu' : p.bed.futter > 88 ? 'Satt' : null;
    case 'wasser': return !p ? 'Kein Pferd' : p.bed.wasser > 88 ? 'Kein Durst' : null;
    case 'putzen': return !p ? 'Kein Pferd' : p.bed.sauber > 97 ? 'Blitzblank' : null;
    case 'fuehren': return !p ? 'Kein Pferd' : p.ort === 'koppel' ? null : !weide(s) ? 'Zaun kaputt' : s.pferde.filter(q => q.ort === 'koppel').length >= weide(s) ? 'Koppel voll' : null;
    case 'ausritt': return !p ? 'Kein Pferd' : reitGrund(s, p) || streckeZu(s, id2);
    case 'boden': return !p ? 'Kein Pferd' : p.bed.gesund < 35 ? 'Krank' : p.bed.bewegung > 96 ? 'Müde' : null;
    case 'misten': return !b || b.art !== 'stall' ? 'Kein Stall' : b.mist < 8 ? 'Sauber' : null;
    case 'maehen': return !b || b.art !== 'wiese' || b.arbeit ? 'Keine Wiese' : b.reif < 3 ? 'Wächst noch' : nass(s) ? 'Zu nass' : s.wetter === 'schnee' ? 'Alles verschneit' : s.heu >= heuMax(s) ? 'Kein Platz' : null;
    case 'zaun': return !b || b.art !== 'koppel' || b.ok ? 'Zaun steht' : s.taler < ZAUN_PREIS ? 'Zu wenig Taler' : null;
    case 'stunde': return !s.gaeste.some(g => g.id === id) ? 'Schon weg' : !p ? 'Kein Pferd' : mussRuhen(p) || (p.wert.gehorsam < 40 ? 'Zu unerzogen' : p.bed.laune < 40 ? 'Schlechte Laune' : p.bed.sauber < 30 ? 'Zu schmutzig' : null);
    case 'auftrag': { const a = s.auftraege.find(x => x.id === id); return !a ? 'Erledigt' : a.art === 'heu' && s.heu < 5 ? '5 Ballen nötig' : null; }
    default: return hindernis2(s, h, id, id2);
  }
}

/** Lernen, Befinden und Bindung eines Pferds. draussen: Die Geländestrecke hilft mit, solange sie nicht verschneit ist. */
const pferdWirkung = (s: Spielstand, p: Pferd, draussen = false) => ({
  lern: (w: Wert, n: number) => { p.wert[w] = Math.min(p.anlage[w], p.wert[w] + n * (fertig(s, 'sattel') ? 1.25 : 1) * (draussen && fertig(s, 'gelaende') && s.wetter !== 'schnee' ? 1.6 : 1) * (s.stufe > 1 ? 1.3 : 1)); },
  plus: (k: Bed, n: number) => { p.bed[k] = klemm(p.bed[k] + n); },
  bind: (n: number) => { p.bindung = klemm(p.bindung + n * (p.charakter === 'verschmust' ? 1.3 : p.charakter === 'stur' ? 0.8 : 1)); },
});
/** Zählt eine erledigte Handlung für Aufgaben, Taten und die Talwoche. */
function getan(s: Spielstand, h: Handlung) { if (s.stufe > 1) aufgabeZaehlen(s, h); s.taten++; if (s.woche.n) s.woche.z++; }
/** Führt eine Handlung aus. guete (0 bis 1) kommt aus dem Minispiel. Liefert den Satz für die Meldung. */
function handle(s: Spielstand, h: Handlung, id: string, guete = 0.6, id2 = ''): string {
  const grund = hindernis(s, h, id, id2); if (grund) return grund;
  const zeit = dauer(s, h, id), p = pferd(s, h === 'stunde' ? id2 : id)!, b = s.bauten.find(x => x.id === id)!;
  const { lern, plus, bind } = pferdWirkung(s, p);
  let t = '';
  const kind = h === 'stunde' ? s.gaeste.find(x => x.id === id) : undefined; if (kind) s.gaeste = s.gaeste.filter(x => x !== kind);   // vor Ablauf der Zeit, sonst nimmt die Reitlehrerin das Kind
  vergeht(s, zeit); zaehl(s, h);
  switch (h) {
    case 'futter': s.heu--; plus('futter', 45); plus('laune', 3); bind(0.6); t = `${p.name} frisst.`; break;
    case 'wasser': plus('wasser', 70); bind(0.3); t = `${p.name} trinkt.`; break;
    case 'putzen': plus('sauber', 45 + 35 * guete + (fertig(s, 'wasch') ? 20 : 0)); plus('laune', 4 + 6 * guete); bind(1.5 + 1.5 * guete); t = `${p.name} glänzt.`; break;
    case 'fuehren': p.ort = p.ort === 'stall' ? 'koppel' : 'stall'; if (p.ort === 'koppel') plus('laune', 6); t = p.ort === 'koppel' ? `${p.name} ist auf der Koppel.` : `${p.name} steht in der Box.`; break;
    case 'ausritt':
      rittWirkung(s, p, 1, guete, 1 + 2 * guete); satteln(p);
      t = `Ausritt mit ${p.name}: ${Math.round(guete * 100)} %.`;
      if (guete > 0.95 && !s.heute.goldritt && offen(s, 'gold') && zufall() < 0.4) { s.heute.goldritt = true; s.gold++; t += ' Goldhufeisen gefunden!'; }
      t += erkunde(s, id2 || 'dorf', guete) + (s.tut < TUT_ENDE - 1 ? '' : erlebe(s, p, 'gelaende', STRECKENART[id2 || 'dorf']) + erlebe(s, p, 'wetter', s.wetter)) + (s.stat.absatteln ? '' : ' Zum Schluss noch absatteln.');
      break;
    case 'boden': plus('bewegung', 18); plus('laune', p.charakter === 'stur' ? 1 : 4); bind(1 + 2 * guete); lern('gehorsam', 5 + 6 * guete); lern('rittig', 2 + 2 * guete); t = p.wert.gehorsam < p.anlage.gehorsam ? `${p.name} hat dazugelernt.` : `${p.name} kann das längst und macht trotzdem gern mit.`; break;
    case 'misten': b.mist = 0; t = 'Der Stall ist ausgemistet.'; break;
    case 'maehen': { const n = Math.min(heuMax(s) - s.heu, fertig(s, 'heuboden') ? 10 : 8); s.heu += n; b.reif = 0; t = `${n} Ballen Heu eingebracht.`; break; }
    case 'zaun': geld(s, -ZAUN_PREIS); b.ok = true; ruf(s, 6); t = 'Der Zaun steht wieder.'; break;
    case 'stunde': {
      const g = kind!;
      const lohn = Math.round(g.lohn * (0.7 + 0.5 * (p.bed.laune + p.wert.gehorsam) / 200)) + (fertig(s, 'sattel') ? 5 : 0);
      geld(s, lohn); ruf(s, p.bed.laune > 65 ? 2 : 1); plus('bewegung', 20); plus('laune', -4); plus('sauber', -5); plus('futter', -4); p.hufe = klemm(p.hufe - 1.5);
      lern('gehorsam', 0.5); satteln(p); t = `${g.name} strahlt. ${lohn} Taler.`; kindLernt(s, g.name); break;
    }
    case 'auftrag': {
      const a = s.auftraege.find(x => x.id === id)!; s.auftraege = s.auftraege.filter(x => x !== a);
      if (a.art === 'heu') s.heu -= 5;
      const lohn = a.art === 'ausreiten' ? Math.round(a.lohn * (0.7 + 0.5 * guete)) : a.lohn;
      geld(s, lohn); ruf(s, 2); t = `${a.von} dankt mit ${lohn} Talern.`; break;
    }
    default: t = handle2(s, h, id, guete, id2);
  }
  getan(s, h);
  return t;
}

// ---------------------------------------------------------------- Bauen und Handel

const belegt = (b: Bau, x: number, y: number, w: number, h: number) => x < b.x + b.w && x + w > b.x && y < b.y + b.h && y + h > b.y;
function passt(s: Spielstand, x: number, y: number, w: number, h: number, ohne = '') {
  return x >= 0 && y >= 0 && x + w <= breite(s) && y + h <= WEG_Y && !s.bauten.some(b => b.id !== ohne && belegt(b, x, y, w, h));
}
function bauHindernis(s: Spielstand, art: Bauart): string | null {
  const i = BAUTEN[art];
  if ((i.stufe || 1) > s.stufe) return 'Ab ' + STUFEN[i.stufe!];
  if (i.frei && !s.frei.includes('bau:' + art)) return 'Noch nicht verdient';
  if (i.max && s.bauten.filter(b => b.art === art).length >= i.max) return 'Schon gebaut';
  if (art === 'halle' && ziele(s).some(z => !z.ok && z.k !== 'taler')) return 'Ziele noch offen';
  return s.taler < i.preis && !s.gratis['bau:' + art] ? 'Zu wenig Taler' : null;
}
function baue(s: Spielstand, art: Bauart, x: number, y: number): string | null {
  const i = BAUTEN[art], g = bauHindernis(s, art) || (passt(s, x, y, i.w, i.h) ? null : 'Kein Platz');
  if (g) return g;
  if (s.gratis['bau:' + art]) s.gratis['bau:' + art]--; else geld(s, -i.preis);
  s.bauten.push({ id: 'b' + s.nr++, art, x, y, w: i.w, h: i.h, ok: true, arbeit: i.deko ? 0 : 1, mist: 0, reif: 0 });
  ruf(s, i.deko ? 1 : 3); return null;
}
function abrissHindernis(s: Spielstand, b: Bau): string | null {
  if (b.art === 'haus' || b.art === 'halle' || b.art === 'gutshaus') return 'Bleibt stehen';
  if ((b.art === 'zucht' || b.art === 'marstall') && !b.arbeit && boxen(s) - (b.art === 'zucht' ? 3 : 6) < s.pferde.length + s.traechtig.length) return 'Boxen werden gebraucht';
  if (b.art === 'estall' && s.einsteller.length > (zahlBau(s, 'estall') - 1) * 4) return 'Boxen sind vermietet';
  if (b.art === 'stall' && (b.w === 4 || boxen(s) - 2 < s.pferde.length && !b.arbeit)) return 'Boxen werden gebraucht';
  if (b.art === 'koppel' && (b.w === 5 || s.pferde.some(p => p.ort === 'koppel'))) return b.w === 5 ? 'Bleibt stehen' : 'Pferde stehen darauf';
  return null;
}
function reissAb(s: Spielstand, b: Bau): string | null {
  const g = abrissHindernis(s, b); if (g) return g;
  s.bauten = s.bauten.filter(x => x !== b); geld(s, Math.floor(BAUTEN[b.art].preis / 2)); ruf(s, BAUTEN[b.art].deko ? -1 : -3); return null;
}
function stallReparieren(s: Spielstand, b: Bau): string | null {
  if (b.ok || b.arbeit) return 'Läuft schon'; if (s.taler < STALL_PREIS) return 'Zu wenig Taler';
  geld(s, -STALL_PREIS); b.arbeit = 1; return null;
}
function bauFertig(s: Spielstand, b: Bau) {
  b.arbeit = 0; if (!b.ok) { b.ok = true; ruf(s, 8); }
  if (b.art === 'halle' && s.stufe === 1) { s.stufe = 2; s.kapTag = s.tag; neueBewerber(s); neueAufgaben(s, 3); }
}
function kaufPferd(s: Spielstand, id: string): string | null {
  const p = s.markt.find(x => x.id === id); if (!p) return 'Verkauft';
  if (s.pferde.length + s.traechtig.length >= boxen(s)) return 'Keine Box frei'; if (s.taler < marktPreis(p)) return 'Zu wenig Taler';
  geld(s, -marktPreis(p)); s.markt = s.markt.filter(x => x !== p); einzug(s, p); s.pferde.push(p); ruf(s, 4); return null;
}
const HEU_KAUF = 6, HEU_VERKAUF = 4, SCHMIED = 45, TIERARZT = 70;

// ---------------------------------------------------------------- Ziele, Einführung, Geschichte

function ziele(s: Spielstand): { k: string; text: string; ok: boolean; stand?: string }[] {
  if (s.stufe > 1) return ziele2(s);
  const zf = Math.min(...s.pferde.map(zufrieden));
  return [
    { k: 'stall', text: 'Stall instand gesetzt', ok: s.bauten.some(b => b.art === 'stall' && b.w === 4 && b.ok) },
    { k: 'koppel', text: 'Koppel eingezäunt', ok: s.bauten.some(b => b.art === 'koppel' && b.ok) },
    { k: 'pferde', text: 'Alle Pferde zufrieden (ab 65)', ok: zf >= 65, stand: String(Math.floor(zf)) },
    { k: 'ansehen', text: `Ansehen ${ZIEL}`, ok: s.ansehen >= ZIEL || s.stufe > 1, stand: String(Math.floor(s.ansehen)) },
    { k: 'taler', text: `${HALLE_PREIS} Taler für die Reithalle`, ok: s.taler >= HALLE_PREIS || s.bauten.some(b => b.art === 'halle'), stand: String(Math.floor(s.taler)) },
  ];
}

/** Der erste Vormittag, ein Handgriff nach dem anderen. Alles Weitere erklären die Neuheiten. */
const TUTORIAL: { k: Handlung | 'absatteln'; text: string; wo: string }[] = [
  { k: 'futter', text: 'Da bist du ja! Ich bin Frau Petersen von nebenan. Die beiden haben Hunger. Tipp auf Rosalie und gib ihr Heu.', wo: 'p1' },
  { k: 'wasser', text: 'So ein Ballen ist trocken wie mein Sandkuchen. Bring ihr gleich einen Eimer Wasser hinterher.', wo: 'p1' },
  { k: 'misten', text: 'Puh, hier hat lange keiner gemistet. Tipp auf den Stall und nimm die Gabel.', wo: 'b1' },
  { k: 'putzen', text: 'Nun das Fell. Rosalie liebt es, geputzt zu werden. Rubbel die Flecken weg.', wo: 'p1' },
  { k: 'zaun', text: 'Der Zaun an der Koppel ist morsch. Bretter kosten 60 Taler, dann können die Pferde endlich raus.', wo: 'b2' },
  { k: 'fuehren', text: 'Moritz schaut schon die ganze Zeit zum Gras. Tipp auf ihn und führ ihn auf die Koppel, das macht gute Laune.', wo: 'p2' },
  { k: 'ausritt', text: 'Und jetzt das Schönste: Reite mit Rosalie aus. Moritz bleibt hier, der hält Reiter noch für ein Gerücht.', wo: 'p1' },
  { k: 'absatteln', text: 'Schön war das, man hört sie bis hier schnauben. Nimm ihr noch den Sattel ab. Mit Sattel schläft es sich schlecht.', wo: 'p1' },
];
const TUT_ENDE = TUTORIAL.length;
function tutorialWeiter(s: Spielstand): boolean {
  const vor = s.tut;
  while (s.tut < TUT_ENDE && s.stat[TUTORIAL[s.tut].k]) s.tut++;
  if (s.tut === TUT_ENDE && vor < TUT_ENDE) { geld(s, 50); if (!s.neues) { s.gold++; neuerAuftrag(s); } return true; }
  return false;
}

interface Szene { id: string; wer: string; titel: string; text: string; antworten: string[] }
const SZENEN: (Szene & { wann: (s: Spielstand) => boolean })[] = [
  { id: 'r1', wer: 'rabenau', wann: s => s.stufe === 1 && s.tag >= 3, titel: 'Besuch vom Nachbardorf', antworten: ['Der Hof ist unverkäuflich', 'Ich denke nicht mal darüber nach'],
    text: 'Ein dunkler Wagen hält am Tor. „Von Rabenau, mir gehört das Land ringsum. Ein junger Mensch, zwei Pferde, ein kaputtes Dach. Ich biete 5.000 Taler für alles, das Schloss inklusive. Ein großzügiges Angebot.“' },
  { id: 'n1', wer: 'nachbarin', wann: s => s.tag >= 5, titel: 'Frau Petersen erzählt', antworten: ['Was ist dort oben passiert?'],
    text: '„Schau mal zum Hügel. Als ich klein war, brannte im Schloss abends in jedem Fenster Licht. Deine Großtante hat dort reiten gelernt. Sie hat immer gesagt: Erst der Hof, dann die Halle, dann das Schloss.“' },
  { id: 'r2', wer: 'rabenau', wann: s => s.stufe === 1 && s.ansehen >= 50, titel: 'Von Rabenau kommt wieder', antworten: ['Dann viel Spaß beim Zuschauen', 'Nein. Und schönen Tag noch'],
    text: '„Man redet im Dorf über den Hof. Rührend. 8.000 Taler, mein letztes Wort. Eine Reithalle bekommt hier ohnehin niemand hoch.“ Moritz schnappt nach seinem Hut.' },
  { id: 'b1', wer: 'tante', wann: s => s.stufe === 2 && s.tag > 0 && s.einsteller.length > 0, titel: 'Ein Brief zwischen den Dielen', antworten: ['Ein Gestüt am Schloss?'],
    text: '„Falls du je bis hierher kommst: Frag dich, warum die Boxen im Schloss so groß sind. Dort standen keine Kutschpferde. Dort stand unser Gestüt. A.“' },
  { id: 'r3', wer: 'rabenau', wann: s => s.stufe === 2 && s.ansehen >= 150, titel: 'Der neue Stall im Nachbarort', antworten: ['Unsere Kinder bleiben hier', 'Möge der bessere Stall gewinnen'],
    text: 'Im Nachbarort wirbt ein Reitstall um die gleichen Kunden. Auf dem Schild steht klein: Verwaltung von Rabenau. „Konkurrenz belebt das Geschäft“, sagt er und lächelt nicht.' },
  { id: 'tagebuch', wer: 'tante', wann: s => s.stufe === 3 && s.tag > 0, titel: 'Das Tagebuch im Gutshaus', antworten: ['Ich finde sie wieder'],
    text: '„Mondsilber nannten wir sie. Ein Fell wie Wasser bei Nacht. Als das Schloss verfiel, wurden die Pferde in alle Winde verkauft. Zwei Träger der Linie müssen zusammenkommen, dann kann das Silber wieder erscheinen.“ Auf dem Markt steht ab jetzt eine passende Stute, der Hengst Mondsänger steht in der Hengststation.' },
  { id: 'r4', wer: 'rabenau', wann: s => s.stufe === 3 && s.ansehen >= 260, titel: 'Ein Anruf am Abend', antworten: ['Auflegen'],
    text: '„Dieses alte Zuchtbuch, falls es auftaucht, gehört übrigens meiner Familie. 40.000 Taler für alles. Schlafen Sie eine Nacht darüber.“ Frau Petersen schüttelt nur den Kopf.' },
  { id: 'n3', wer: 'nachbarin', wann: s => s.stufe === 4 && schlossGrad(s) >= 2, titel: 'Wieder Licht im Schloss', antworten: ['Da kommen noch mehr'],
    text: '„Ich habe gestern Abend am Fenster gestanden und geweint. Da oben brennt wieder Licht. Genau wie früher.“' },
  { id: 'r5', wer: 'rabenau', wann: s => s.stufe === 4 && s.ansehen >= 370, titel: 'Der letzte Versuch', antworten: ['Dann kommen Sie zum Turnier'],
    text: '„Ich habe die Bank überzeugt, dass so ein Schloss nie genug einbringt. Beweisen Sie mir das Gegenteil, vor Publikum. Sonst gehört es bald mir.“' },
  { id: 'n2', wer: 'nachbarin', wann: s => s.stufe === 1 && s.ansehen >= 80, titel: 'Fast geschafft', antworten: ['Ich bin bereit'],
    text: '„Die Kinder im Dorf fragen schon, wann es im Winter weitergeht. Mit einer Halle wärst du ein richtiger Reiterhof. Deine Großtante wäre stolz.“' },
];
const naechsteSzene = (s: Spielstand): Szene | undefined => s.tut < TUT_ENDE ? undefined : SZENEN.find(z => !s.gesehen.includes(z.id) && z.wann(s)) || kapitelSzene(s) || umschlagSzene(s) || winterSzene(s);

interface Bericht { stufe: number; tag: number; ein: number; aus: number; ansehen: number; zeilen: string[]; halle: boolean }
/** Nacht: Baustellen werden fertig, Bestellte kommen, ein neuer Tag beginnt um 6 Uhr. */
function schlafen(s: Spielstand): Bericht {
  const z: string[] = [];
  const mittel = s.pferde.reduce((a, p) => a + zufrieden(p), 0) / s.pferde.length;
  if (s.tut >= TUT_ENDE) {
    const r = mittel >= 75 ? 4 : mittel >= 60 ? 2 : mittel >= 40 ? 0 : -3;
    ruf(s, r + (r > 0 ? dekoWert(s) / 3 : 0));
    z.push(r > 2 ? 'Die Pferde sind rundum zufrieden.' : r > 0 ? 'Den Pferden geht es gut.' : r === 0 ? 'Die Pferde hätten mehr Pflege verdient.' : 'Die Pferde wurden vernachlässigt. Das spricht sich herum.');
  }
  abrechnung(s, z); nachtruhe(s, z);
  const vorher = s.stufe, ber: Bericht = { stufe: 0, tag: s.tag, ein: s.heute.ein, aus: s.heute.aus, ansehen: Math.round(s.heute.ansehen), zeilen: z, halle: false };
  for (const b of s.bauten) {
    if (b.arbeit) { const neu = b.ok; bauFertig(s, b); z.push(neu ? `${BAUTEN[b.art].name} ist fertig gebaut.` : 'Das Stalldach ist dicht. Jetzt gibt es drei Boxen.'); if (b.art === 'halle') ber.halle = true; }
    if (b.art === 'wiese') { if (jahreszeit(s) !== 3 || s.tag % 2) b.reif = Math.min(3, b.reif + 1); if (b.reif === 3) z.push('Die Heuwiese ist reif.'); }
    if (b.art === 'stall') b.mist = klemm(b.mist + 9 * s.pferde.filter(p => p.ort === 'stall').length);
  }
  for (const p of s.pferde) {
    const k = p.ort === 'koppel';
    p.bed.futter = klemm(p.bed.futter - (k ? 8 : 18)); p.bed.wasser = klemm(p.bed.wasser - 15); p.bed.sauber = klemm(p.bed.sauber - (k ? 14 : 6));
    p.bed.bewegung = klemm(p.bed.bewegung - 16); p.hufe = klemm(p.hufe - (zahlBau(s, 'schmiede') ? 0.75 : 1.5));
    if (Math.min(p.bed.futter, p.bed.wasser) < 10) p.bindung = klemm(p.bindung - 2);
  }
  if (s.bestellt.includes('schmied')) { s.pferde.forEach(p => { p.hufe = 100; }); z.push('Der Hufschmied war da. Alle Hufe sind gemacht.'); }
  if (s.bestellt.includes('arzt')) { s.pferde.forEach(p => { p.bed.gesund = 100; }); z.push('Die Tierärztin war da. Alle Pferde sind gesund.'); }
  s.bestellt = []; s.gaeste = []; s.tag++; s.min = 360; s.heute = { ein: 0, aus: 0, ansehen: 0, goldritt: false }; delete s.ritt;
  s.wetter = neuesWetter(s);
  if (s.tut >= TUT_ENDE && offen(s, 'auftrag') && s.auftraege.length < 3) { neuerAuftrag(s); z.push('Am Brett hängt ein neuer Auftrag.'); }
  s.markt = []; if (wochentag(s) === 2 && offen(s, 'markt')) { if (s.stufe === 1) marktTag(s); z.push('Heute ist Pferdemarkt im Dorf.'); }
  morgen(s, z); dauerMorgen(s, z); if (aufstieg(s) || s.stufe > vorher) ber.stufe = s.stufe;
  if (wochentag(s) === 5 && s.stufe === 1 && offen(s, 'kinder')) z.push('Wochenende: Am Nachmittag kommen Dorfkinder zum Ponyreiten.');
  if (s.stufe > vorher) s.kapTag = s.tag;
  if (s.tut >= TUT_ENDE) s.heute.liegt = legeFunde(s);
  return ber;
}

/** Prüft einen gespeicherten Stand, bevor er geladen wird. */
function ladeStand(text: string): Spielstand | null {
  try {
    const s = ergaenze(JSON.parse(text) as Spielstand), zahl = (n: unknown) => typeof n === 'number' && isFinite(n);
    const farbe = (c: unknown) => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c), id = (c: unknown) => typeof c === 'string' && /^[a-z]\d+$/.test(c);
    if (s.v !== 1 || ![s.tag, s.min, s.taler, s.gold, s.heu, s.ansehen, s.tut, s.nr].every(zahl)) return null;
    if (![s.haar, s.haut, s.jacke, ...s.hat].every(farbe) || !s.pferde.length || typeof s.name !== 'string') return null;
    if (![...s.pferde, ...s.markt].every(p => id(p.id) && farbe(p.fell) && farbe(p.maehne) && farbe(p.halfter) && zahl(p.bindung) && BEDS.every(b => zahl(p.bed[b])) && WERTE.every(w => zahl(p.wert[w]) && zahl(p.anlage[w])))) return null;
    if (!s.bauten.every(b => id(b.id) && b.art in BAUTEN && zahl(b.x) && zahl(b.y))) return null;
    if (![...s.gaeste, ...s.auftraege].every(g => id(g.id) && zahl(g.lohn)) || !s.heute || !s.stat || !Array.isArray(s.gesehen) || !Array.isArray(s.bestellt)) return null;
    if (!(s.stufe >= 1 && s.stufe <= 9) || !farbe(s.decke) || !dauerOk(s) || !s.raeume.every(r => r.id in RAEUME && r.stil in STILE && r.moebel.every(m => m.art in MOEBEL && m.stil in STILE && zahl(m.x) && zahl(m.y)))) return null;
    if (!s.personal.concat(s.bewerber).every(k => id(k.id) && k.rolle in ROLLEN && zahl(k.laune)) || !s.einsteller.every(e => id(e.id) && farbe(e.fell) && farbe(e.maehne))) return null;
    return s;
  } catch { return null; }
}
