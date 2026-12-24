// Was beim Reiten zählt: Brücken und Steg, Wassertiefe, Untergrund für den Hufschlag und feste Körper im Tal.

/** Eine Brücke läuft von Süd nach Nord. b und l sind die halbe Breite und Länge, y die Höhe der Fahrbahn an der Stelle v von -1 bis 1. */
interface Bruecke { id: 'schloss' | 'dorf' | 'steg'; x: number; z: number; b: number; l: number; art: Bodenart; y(v: number): number }
const BRUECKEN: Bruecke[] = [
  { id: 'schloss', x: -3.25, z: flussZ(-3.25), b: .62, l: 2.3, art: 'pflaster', y: v => .06 + (1 - v * v) * .34 },
  { id: 'dorf', x: 66, z: flussZ(66), b: 1.2, l: 3.7, art: 'pflaster', y: v => .06 + (1 - v * v) * .52 },
  { id: 'steg', x: -53, z: flussZ(-53), b: .5, l: 2.95, art: 'holz', y: () => .13 },
];
/** Die Schlossbrücke trägt erst, wenn die Allee fertig ist. landschaft() setzt den Wert mit jedem Umbau. */
let schlossbrueckeHeil = false;
const brueckeBei = (x: number, z: number): Bruecke | null => { for (const b of BRUECKEN) if (Math.abs(x - b.x) < b.b && Math.abs(z - b.z) < b.l && (b.id !== 'schloss' || schlossbrueckeHeil)) return b; return null; };
/** Höhe, auf der Hufe stehen: der Boden oder die Fahrbahn einer Brücke. */
function reitHoehe(x: number, z: number): number { const b = brueckeBei(x, z), h = hoehe(x, z); return b ? Math.max(h, b.y((z - b.z) / b.l)) : h; }
/** Wassertiefe über dem Boden, 0 an Land und auf Brücken. Gräben sind trocken. */
function flussTiefe(x: number, z: number): number { return Math.abs(z - flussZ(x)) > flussBreit(x) + .3 || brueckeBei(x, z) ? 0 : Math.max(0, FLUSS_Y - hoehe(x, z)); }
/** Liest eine gemalte Bodenkarte: Kies, Erde, Pflaster oder Laub, Spuren. */
function planWert(p: Bodenplan | null, x: number, z: number, k: number): number { if (!p) return 0; const b = p.bild.image as { data: Uint8Array; width: number; height: number }, i = Math.floor(((x - p.ort.x) / p.ort.z + .5) * b.width), j = Math.floor(((z - p.ort.y) / p.ort.w + .5) * b.height); return i < 0 || j < 0 || i >= b.width || j >= b.height ? 0 : b.data[(j * b.width + i) * 4 + k] / 255; }
/** Untergrund für Hufklang und Tempo. Liest dieselben Karten, aus denen der Boden gezeichnet wird. */
function bodenArt(x: number, z: number): Bodenart {
  const b = brueckeBei(x, z); if (b) return b.art; if (flussTiefe(x, z) > .02) return 'wasser'; if (dorfAbstand(x, z) < 9) return 'pflaster';
  if (planWert(BODEN.hof, x, z, 2) > .5) return 'pflaster'; if (Math.max(planWert(BODEN.hof, x, z, 0), planWert(BODEN.tal, x, z, 0)) > .5) return 'kies'; const laub = ortAbstand(WALD_ORT, x, z) < 19.5; if (Math.max(planWert(BODEN.hof, x, z, 1), planWert(BODEN.tal, x, z, 1)) > .55) return laub ? 'laub' : 'erde'; return laub || planWert(BODEN.tal, x, z, 2) > .6 ? 'laub' : 'gras';
}
/** Turm der Alten Warte. Er steht im Mauerring, dem Tor gegenüber. */
const WARTE_TURM: Ort = [WARTE_ORT[0] + 1.5, WARTE_ORT[1] + 1.75];
/** Kästen in einem gedrehten Raum um (x, z): je Kasten [Mitte x, Mitte z, Breite, Tiefe]. */
const gedreht = (x: number, z: number, dreh: number, l: [number, number, number, number][]): Klotz[] => { const c = Math.cos(dreh), s = Math.sin(dreh); return l.map(([a, b, w, t]) => ({ x: x + a * c + b * s, z: z - a * s + b * c, r: Math.hypot(w, t) / 2, b: w, t, dreh })); };
const SCHLOSS_KAESTEN: [number, number, number, number][] = [[0, -.05, 9.8, 2.1], [-3.8, 1.75, 1.3, 2.4], [3.8, 1.75, 1.3, 2.4], [0, 3.78, 9.6, .3], [-4.62, 3.3, .2, 1], [4.62, 3.3, .2, 1]];
/** Feste Körper der Landschaft. Die Hindernisse zum Springen behandelt die Reitsteuerung selbst, Hofgebäude und Dorf kommen von dort. */
function landKloetze(s: Spielstand): Klotz[] {
  const l: Klotz[] = []; for (const p of bestandAlle(s)) { const r = WUCHS[p.art].klotz * p.g; if (r > .05) l.push({ x: p.x, z: p.z, r }); }
  for (const [x, z, r] of [...DICKICHT.hecke, ...DICKICHT.mauer]) l.push({ x, z, r: r * .9 });
  l.push(...gedreht(SCHLOSS_ORT[0], SCHLOSS_ORT[2], .16, SCHLOSS_KAESTEN), { x: MUEHLE[0], z: MUEHLE[1], r: 1.35 }, { x: WARTE_TURM[0], z: WARTE_TURM[1], r: 1.2 });
  for (const [x, z, d] of fernHoefe()) l.push(...gedreht(x, z, d, [[0, 0, 2.7, 1.7], [2.75, .1, 1.8, 3.1]]));
  for (const b of BRUECKEN) if (b.id !== 'schloss' || s.stufe > 3 || s.projekte.includes('allee')) for (const k of [-1, 1]) l.push({ x: b.x + k * b.b, z: b.z, r: b.l, b: .1, t: b.l * 2, dreh: 0 });
  for (const z of zaunListe()) l.push({ x: z.x, z: z.z, r: z.l / 2, b: z.l, t: .12, dreh: z.dreh }); for (const w of WEGWEISER) l.push({ x: w.x, z: w.z, r: .12 });
  return l;
}
/** Wegweiser an den Abzweigen: Standort und wohin die Bretter zeigen. */
const WEGWEISER: { x: number; z: number; bretter: [string, number][] }[] = [
  { x: 57.6, z: 13.2, bretter: [['Dorf', 1.1], ['Erbhof', 3.14]] }, { x: -9.6, z: 13.1, bretter: [['Schloss', 1.55], ['Wald', 2.0], ['Erbhof', 0]] }, { x: -54.7, z: 13.1, bretter: [['Steg', 1.6], ['Erbhof', 0]] },
  { x: 25.4, z: 16.2, bretter: [['Alte Warte', -1.5], ['Erbhof', 2.9]] }, { x: 67.8, z: 1.7, bretter: [['Auen', -.45], ['Dorf', 1.571]] }, { x: 64.6, z: -9.0, bretter: [['Schloss', 2.95], ['Dorf', 1.571], ['Schilf', -.1]] },
  { x: -11.6, z: -10.2, bretter: [['Schloss', 1.2], ['Wald', 2.7]] }, { x: -35.0, z: -22.7, bretter: [['Waldrunde', 2.7], ['Furt', -.5]] }, { x: 109.6, z: 13.2, bretter: [['Auen', 2.0], ['Dorf', 3.14]] },
];
interface Zaun3 { x: number; z: number; l: number; dreh: number }
let zaunCache: Zaun3[] | null = null;
/** Weidezäune in kurzen Stücken entlang der Wege, immer nur auf einer Seite und mit Lücken. */
function zaunListe(): Zaun3[] {
  if (zaunCache) return zaunCache; const l: Zaun3[] = zaunCache = [], frei = (x: number, z: number) => hofAbstand(x, z) > 8 && dorfAbstand(x, z) > 19 && ortAbstand(WALD_ORT, x, z) > 22 && neuWegAbstand(x, z) > 1 && Math.abs(z - STRASSE_Z) > 1.3 && wegAbstand(x, z) > 2.5 && Math.abs(z - flussZ(x)) > flussBreit(x) + 1.4 && ortAbstand(WARTE_ORT, x, z) > 9 && istFrei(x, z, .5) && !WEGWEISER.some(w => Math.hypot(w.x - x, w.z - z) < 1.6) && Math.abs(hoehe(x + .8, z) - hoehe(x - .8, z)) < .9;
  const lauf = (p: Ort[], ab: number, von: number, bis: number) => { let s = 0; for (let i = 0; i < p.length - 1; i++) { const [ax, az] = p[i], [bx, bz] = p[i + 1], L = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / L, nz = (bx - ax) / L; for (let k = Math.max(0, Math.ceil((von - s) / 1.6)); (k + 1) * 1.6 < L && s + (k + 1) * 1.6 < bis; k++) { const t = (k + .5) * 1.6 / L, x = misch(ax, bx, t) + nx * ab, z = misch(az, bz, t) + nz * ab; if (frei(x, z)) l.push({ x, z, l: 1.6, dreh: Math.atan2(-(bz - az), bx - ax) }); } s += L; } };
  const weg = (id: string) => WEGE.find(w => w.id === id)!.p; lauf(weg('strasse'), -1.55, 27, 46); lauf(weg('strasse'), 1.6, 58, 66); lauf(weg('strasse'), 1.55, 118, 131); lauf(weg('strasse'), -1.6, 146, 160); lauf(weg('strasse'), 1.6, 172, 186); lauf(weg('furt'), 1.35, 1.5, 9); lauf(weg('dorf'), -1.7, 2, 11); lauf(weg('auen'), -1.5, 3, 15); lauf(weg('ufer'), 1.5, 22, 33); lauf(weg('warte'), 1.45, 3, 12); lauf(weg('steg'), -1.4, 2, 11); return l;
}
