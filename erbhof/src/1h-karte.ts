// Karte des Tals für das freie Reiten: Orte, Wege, Hindernisse, Dickicht und Fundorte. Für alle Höfe gleich, Browser und Server lesen dieselbe.
// x wächst nach Osten, z nach Süden. Der eigene Hof liegt bei x 0 bis höchstens 42 und z 0 bis 14, das Hoftor bei [6.65, 13.85].

type Ort = [number, number];
type Bodenart = 'gras' | 'kies' | 'pflaster' | 'holz' | 'wasser' | 'laub' | 'erde' | 'sand';
type Revier = 'dorf' | 'wald' | 'fluss' | 'ruine';

/** Mitte der Landschaft und größte Breite des Hofs. Alles außerhalb des Hofs richtet sich danach, nicht nach dem Ausbau. */
const WELT_X = 21, WELT_Z = 2, HOF_MAX = 42;
const DORF_ORT: Ort = [66, -24], WALD_ORT: Ort = [-42, -29], WARTE_ORT: Ort = [36, 54], INSEL_ORT: Ort = [95, -1.1];
/** So weit trägt das Tal. Dahinter dreht das Pferd um. */
const TAL_GRENZE = { x0: -74, x1: 114, z0: -64, z1: 68 };
const STRASSE_Z = 14.67;

/** Reitwege. b ist die Breite der Spur, art der Untergrund. Die Allee zum Schloss steht in 2e-land.ts (ALLEE). */
interface Weg { id: string; name: string; art: Bodenart; b: number; p: Ort[] }
const WEGE: Weg[] = [
  { id: 'strasse', name: 'Landstraße', art: 'kies', b: 1.34, p: [[-80, STRASSE_Z], [122, STRASSE_Z]] },
  { id: 'dorf', name: 'Dorfstraße', art: 'kies', b: 1.7, p: [[59, STRASSE_Z], [61.4, 10.6], [64.4, 4.6], [66, .6], [66, -3.3], [66, -7.4], [66, -12.4]] },
  { id: 'furt', name: 'Furtweg', art: 'erde', b: 1.05, p: [[-11, STRASSE_Z], [-11.2, 8], [-10.4, 1], [-10, -2.6], [-10, -5.8], [-10.2, -9], [-13, -12.4], [-20, -15.5], [-29, -20], [-36, -24]] },
  { id: 'schloss', name: 'Schlossweg', art: 'kies', b: 1.05, p: [[-10.2, -9], [-9, -11.6], [-7.5, -12.8]] },
  { id: 'ufer', name: 'Uferweg', art: 'erde', b: 1.0, p: [[-4.4, -10.4], [4, -10.6], [16, -11.4], [30, -12.2], [44, -11.4], [55, -9.6], [62, -8.6], [66, -7.4]] },
  { id: 'wald', name: 'Waldrunde', art: 'laub', b: 1.0, p: [[-36, -24], [-42, -21], [-49, -24], [-52, -31], [-48, -38], [-40, -40], [-34, -35], [-33, -28], [-36, -24]] },
  { id: 'steg', name: 'Stegweg', art: 'erde', b: .9, p: [[-56, STRASSE_Z], [-55.6, 7], [-53.6, 0], [-53, -3], [-53, -9], [-52.4, -15], [-50, -20.4], [-49, -24]] },
  { id: 'auen', name: 'Auenweg', art: 'erde', b: 1.05, p: [[66, .6], [72, 4], [79, 6.6], [87, 7.4], [96, 7.8], [104, 7], [109, 9.6], [111, STRASSE_Z]] },
  { id: 'nord', name: 'Schilfpfad', art: 'erde', b: .9, p: [[66, -7.4], [73, -8.4], [82, -9.4], [92, -10.6], [101, -10]] },
  { id: 'warte', name: 'Wartenweg', art: 'erde', b: 1.05, p: [[24, STRASSE_Z], [24.6, 21], [22.6, 28], [22, 35], [25.6, 41], [30, 45.4], [32.6, 49.6]] },
  { id: 'turnier', name: 'Einritt zur Turnierwiese', art: 'kies', b: 1.2, p: [[.3, STRASSE_Z], [.3, 17.5], [.3, 20.2]] },
];

/** Hindernisse. dreh ist die Richtung, in der man hinüberreitet (0 = nach Osten, Drehsinn wie bei den Figuren), b die Länge quer dazu, t die Tiefe.
 *  ab ist der nötige Wert des Pferds; 0 kann jedes Pferd. */
interface Huerde { id: string; name: string; art: 'stamm' | 'hecke' | 'graben' | 'furt' | 'steg' | 'balken'; x: number; z: number; dreh: number; b: number; t: number; h: number; wert: Wert; ab: number }
const HUERDEN: Huerde[] = [
  { id: 'stamm1', name: 'Birkenstamm', art: 'stamm', x: 30, z: -12.2, dreh: .1, b: 2.4, t: .4, h: .3, wert: 'springen', ab: 0 },
  { id: 'stamm2', name: 'Windwurf', art: 'stamm', x: -50.6, z: -27.6, dreh: 1.97, b: 2.6, t: .45, h: .34, wert: 'springen', ab: 0 },
  { id: 'stamm3', name: 'Buchenstamm', art: 'stamm', x: -44, z: -39, dreh: .24, b: 2.8, t: .5, h: .4, wert: 'springen', ab: 20 },
  { id: 'stamm4', name: 'Fichtenstamm', art: 'stamm', x: -33.4, z: -31.4, dreh: -1.43, b: 2.4, t: .4, h: .3, wert: 'springen', ab: 0 },
  { id: 'stamm5', name: 'Schwemmholz', art: 'stamm', x: 92, z: 7.6, dreh: 0, b: 2.2, t: .4, h: .28, wert: 'springen', ab: 0 },
  { id: 'graben1', name: 'Feldgraben', art: 'graben', x: 23.2, z: 26, dreh: -1.85, b: 16, t: 1.1, h: .1, wert: 'springen', ab: 0 },
  { id: 'graben2', name: 'Moosgraben', art: 'graben', x: -22.6, z: -16.7, dreh: 2.66, b: 9, t: 1.1, h: .1, wert: 'springen', ab: 25 },
  { id: 'garten', name: 'Pfarrgartenhecke', art: 'hecke', x: 82.8, z: -35.4, dreh: -.25, b: 2.2, t: .5, h: .42, wert: 'springen', ab: 38 },
  { id: 'lichtung', name: 'Gestürzte Eiche', art: 'stamm', x: -55.4, z: -35.8, dreh: 2.79, b: 2.4, t: .55, h: .5, wert: 'springen', ab: 48 },
  { id: 'warte', name: 'Torbalken der Warte', art: 'balken', x: 33.6, z: 50.6, dreh: -.95, b: 2.2, t: .4, h: .56, wert: 'springen', ab: 60 },
  { id: 'insel', name: 'Inselfurt', art: 'furt', x: 94.2, z: 2.3, dreh: 1.35, b: 1.9, t: 3, h: 0, wert: 'gehorsam', ab: 50 },
  { id: 'steg', name: 'Schmaler Steg', art: 'steg', x: -53, z: -6, dreh: 1.571, b: 1, t: 5.2, h: .1, wert: 'gehorsam', ab: 42 },
];
/** Flache Furten, durch die jedes Pferd geht: Stelle am Fluss und halbe Breite. */
const FURTEN: [number, number][] = [[-10, 1.7]];

/** Ring aus Dickicht oder Mauer um einen Ort, mit einer Lücke in Richtung offen. */
const ring = (x: number, z: number, r: number, offen: number, luecke: number, dick: number): [number, number, number][] => { const n = Math.ceil(6.283 * r / dick), l: [number, number, number][] = []; for (let i = 0; i < n; i++) { const a = i / n * 6.283, d = a - offen; if (Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) * r > luecke) l.push([x + Math.cos(a) * r, z - Math.sin(a) * r, dick * .72]); } return l; };
/** Undurchdringliches Dickicht [x, z, Radius] und was davon gemauert ist. */
const LICHTUNG_ORT: Ort = [-59.2, -37.2], GARTEN_ORT: Ort = [86.6, -34.4];
const DICKICHT: { wald: [number, number, number][]; hecke: [number, number, number][]; mauer: [number, number, number][] } = {
  wald: ring(...LICHTUNG_ORT, 4.05, -.35, 1.25, 1.2), hecke: ring(...GARTEN_ORT, 3.9, 2.88, 1.15, .8), mauer: ring(...WARTE_ORT, 4.2, 2.19, 1.15, .7),
};

/** Fundorte der Stücke aus STRECKEN, in derselben Reihenfolge. hinter nennt das Hindernis davor. */
interface Fundort { x: number; z: number; hinter?: string }
const FUNDORTE: Record<Revier, Fundort[]> = {
  dorf: [{ x: 56.4, z: 8.4 }, { x: 48.6, z: -30.4 }, { x: 61.2, z: 16.9 }, { x: GARTEN_ORT[0], z: GARTEN_ORT[1], hinter: 'garten' }, { x: 71, z: -19.6 }],
  wald: [{ x: -38.4, z: -31.6 }, { x: -46.4, z: -29.4 }, { x: -44.6, z: -18.6 }, { x: LICHTUNG_ORT[0], z: LICHTUNG_ORT[1], hinter: 'lichtung' }, { x: -55.4, z: -11.8 }],
  fluss: [{ x: 80.4, z: 9.2 }, { x: 88.6, z: 5.4 }, { x: INSEL_ORT[0], z: INSEL_ORT[1], hinter: 'insel' }, { x: 105, z: 4.6 }, { x: 96.4, z: -12.4 }],
  ruine: [{ x: 27.4, z: 38.4 }, { x: WARTE_ORT[0], z: WARTE_ORT[1], hinter: 'warte' }, { x: 43.4, z: 47.6 }, { x: 28.8, z: 55.6 }, { x: 40.6, z: 60.8 }],
};
/** Stellen für die täglichen Hufeisen. Welche davon heute liegen, sagt die Regel in 1i-ritt.ts. */
const HUFEISEN_ORTE: Ort[] = [[14, 15.2], [34, 14.1], [50, 15.1], [62.6, 7.6], [66.4, -10], [62, -27], [72.4, -27], [52, -10.4], [38, -11.4], [18, -12], [4, -11.4], [-10.4, -1.4], [-11.6, 11], [-16, -13.4], [-30, -21], [-41, -22], [-47.6, -36.6], [-36.4, -38], [-54.6, 3], [-34, 15.2], [-62, 14.2], [76, 5], [84, 8], [100, 7], [110.4, 12.4], [86, -10.4], [23.2, 24], [22.4, 33], [30.4, 47], [-6.4, -11.4]];

/** Fester Körper für das Reiten: Kreis mit Radius r oder gedrehter Kasten (b × t um die Mitte, dreh wie bei den Figuren). */
interface Klotz { x: number; z: number; r: number; b?: number; t?: number; dreh?: number }
/** Gänge beim Reiten: 0 Halt, 1 Schritt, 2 Trab, 3 Galopp, 4 Renngalopp. */
type Gangart = 0 | 1 | 2 | 3 | 4;
const GANG_NAME = ['Halt', 'Schritt', 'Trab', 'Galopp', 'Renngalopp'];
