// Parcours bauen, freigeben und gegen die Aufzeichnung anderer reiten. Hier stehen die Hindernisse, die Regeln für einen gültigen Parcours und die Wertung eines Ritts.
// Browser und Server werten dieselbe Spur mit derselben Funktion. Es zählt, was der Server ausrechnet.

/** Die Turnierwiese liegt dem Hoftor gegenüber, südlich der Landstraße. Gelände heißt: die Weiden dahinter. */
/** Solange die Wiese im Tal noch nicht fertig ist, führt kein Knopf dorthin. */
const WIESE_OFFEN = true as boolean;
const TURNIERWIESE = { x0: -20, x1: 14, z0: 18, z1: 37 }, GELAENDE = { x0: -58, x1: 14, z0: 17.5, z1: 62 };
type ParcoursOrt = 'platz' | 'gelaende';
/** Bauweise eines Hindernisses. faellt: Stangen fallen, Festes nicht. */
interface SprungInfo { id: string; name: string; b: number; t: number; /** Höhe bei Stufe 1 und Stufe 5 */ h: [number, number]; /** langsamstes und schnellstes gutes Tempo */ v: [number, number]; faellt: boolean; ort: 'beide' | ParcoursOrt; punkte: number; farben: number; info: string }
const SPRUENGE: SprungInfo[] = [
  { id: 'kreuz', name: 'Kreuz', b: 1.9, t: .2, h: [.14, .28], v: [1.6, 6.8], faellt: true, ort: 'beide', punkte: 1, farben: 6, info: 'Zeigt dem Pferd die Mitte.' },
  { id: 'steil', name: 'Steilsprung', b: 1.9, t: .2, h: [.22, .54], v: [2.2, 6], faellt: true, ort: 'platz', punkte: 3, farben: 6, info: 'Eine Stange über der anderen. Verzeiht wenig.' },
  { id: 'oxer', name: 'Oxer', b: 1.9, t: .62, h: [.22, .52], v: [3, 6.4], faellt: true, ort: 'platz', punkte: 4, farben: 6, info: 'Hoch und breit. Braucht Schwung.' },
  { id: 'triple', name: 'Triplebarre', b: 1.9, t: .85, h: [.24, .52], v: [3.2, 6.8], faellt: true, ort: 'platz', punkte: 3, farben: 6, info: 'Drei Stangen wie eine Treppe.' },
  { id: 'cavaletti', name: 'Cavaletti', b: 1.7, t: .16, h: [.1, .2], v: [1.2, 5.4], faellt: true, ort: 'beide', punkte: 1, farben: 4, info: 'Klein, aber man muss trotzdem hinschauen.' },
  { id: 'planke', name: 'Planken', b: 1.9, t: .12, h: [.24, .5], v: [2.4, 5.6], faellt: true, ort: 'platz', punkte: 4, farben: 6, info: 'Liegen flach auf und fallen beim ersten Atemzug.' },
  { id: 'gatter', name: 'Gatter', b: 1.8, t: .12, h: [.26, .5], v: [2.4, 5.6], faellt: true, ort: 'beide', punkte: 4, farben: 4, info: 'Sieht zu aus. Ist es auch.' },
  { id: 'mauer', name: 'Mauer', b: 1.9, t: .3, h: [.26, .54], v: [2.6, 6], faellt: true, ort: 'platz', punkte: 4, farben: 4, info: 'Die oberen Kästen sind leichter, als sie tun.' },
  { id: 'wassergraben', name: 'Wassergraben', b: 2.2, t: 1.35, h: [.08, .16], v: [3.8, 7.4], faellt: false, ort: 'beide', punkte: 5, farben: 2, info: 'Weit statt hoch. Und nass.' },
  { id: 'liverpool', name: 'Steil über Wasser', b: 1.9, t: .5, h: [.24, .5], v: [2.8, 6.2], faellt: true, ort: 'platz', punkte: 5, farben: 6, info: 'Wer hineinsieht, bleibt stehen.' },
  { id: 'blumen', name: 'Blumenkästen', b: 1.8, t: .4, h: [.18, .36], v: [2, 6.4], faellt: false, ort: 'platz', punkte: 2, farben: 4, info: 'Kosten Selbstbeherrschung, vor allem bei Naschern.' },
  { id: 'tonnen', name: 'Tonnen', b: 1.7, t: .42, h: [.24, .4], v: [2.4, 6], faellt: false, ort: 'beide', punkte: 3, farben: 4, info: 'Rollen nicht. Sind angebunden.' },
  { id: 'stroh', name: 'Strohballen', b: 1.9, t: .5, h: [.22, .42], v: [2.4, 6.4], faellt: false, ort: 'beide', punkte: 2, farben: 1, info: 'Nicht anhalten zum Fressen.' },
  { id: 'schmal', name: 'Schmaler Sprung', b: .95, t: .22, h: [.22, .44], v: [2, 5.2], faellt: true, ort: 'beide', punkte: 5, farben: 6, info: 'Hier zählt die Linie.' },
  { id: 'fass', name: 'Einzelnes Fass', b: .8, t: .4, h: [.22, .34], v: [1.8, 5], faellt: false, ort: 'beide', punkte: 5, farben: 4, info: 'Vorbei ist leichter.' },
  { id: 'hecke', name: 'Hecke', b: 2, t: .5, h: [.26, .52], v: [2.8, 7], faellt: false, ort: 'beide', punkte: 3, farben: 1, info: 'Man darf die Spitzen streifen.' },
  { id: 'stamm', name: 'Baumstamm', b: 2.2, t: .42, h: [.24, .46], v: [2.2, 6.8], faellt: false, ort: 'gelaende', punkte: 3, farben: 1, info: 'Gibt nicht nach.' },
  { id: 'stapel', name: 'Holzstapel', b: 1.9, t: .6, h: [.28, .5], v: [2.8, 6.8], faellt: false, ort: 'gelaende', punkte: 4, farben: 1, info: 'Bitte nicht für den Kamin verwenden.' },
  { id: 'palisade', name: 'Palisade', b: 1.9, t: .35, h: [.28, .54], v: [2.8, 6.4], faellt: false, ort: 'gelaende', punkte: 4, farben: 1, info: 'Schräg wie ein Dach, zum Glück in die richtige Richtung.' },
  { id: 'graben', name: 'Graben mit Stange', b: 2.1, t: .8, h: [.2, .38], v: [3, 6.8], faellt: true, ort: 'gelaende', punkte: 5, farben: 4, info: 'Unten nichts, oben etwas.' },
  { id: 'wall', name: 'Wall', b: 2.2, t: 1.5, h: [.3, .44], v: [2.4, 6], faellt: false, ort: 'gelaende', punkte: 4, farben: 1, info: 'Hinauf, einmal atmen, hinunter.' },
  { id: 'wasser', name: 'Wasserdurchritt', b: 2.4, t: 2.4, h: [.04, .08], v: [1.2, 4.6], faellt: false, ort: 'gelaende', punkte: 4, farben: 1, info: 'Langsam hinein. Wer rennt, schwimmt.' },
  { id: 'tor', name: 'Laubtor', b: 1.8, t: .5, h: [.24, .44], v: [2.4, 6.2], faellt: false, ort: 'beide', punkte: 4, farben: 1, info: 'Ein Sprung mit Dach. Kopf einziehen.' },
  { id: 'schloss', name: 'Schlossbogen', b: 1.9, t: .3, h: [.28, .54], v: [2.6, 6], faellt: true, ort: 'platz', punkte: 5, farben: 4, info: 'Ein Geschenk der Familie Rabenau. Mit zwei Türmen.' },
];
/** Ein gebautes Hindernis: a Nummer aus SPRUENGE, d Richtung in Schritten zu 15 Grad (0 = nach Osten), s Stufe 1 bis 5, f Farbe. */
interface Sprung { a: number; x: number; z: number; d: number; s: number; f: number }
/** Start und Ziel sind Linien von 2,4 Breite: x, z, Richtung in Schritten zu 15 Grad. */
interface Parcours { name: string; ort: ParcoursOrt; start: [number, number, number]; ziel: [number, number, number]; h: Sprung[] }
const PARCOURS_MIN = 4, PARCOURS_MAX = 16, LINIE_B = 2.4, SPUR_TAKT = 10, SPUR_MASS = 50, SPUR_MAX = 1800, ABWURF_SEK = 4;
const drehVon = (d: number) => d * Math.PI / 12, sprungInfo = (q: Sprung) => SPRUENGE[q.a], sprungHoehe = (q: Sprung) => { const [a, b] = SPRUENGE[q.a].h; return a + (b - a) * (q.s - 1) / 4; };

/** Was an einem Parcours nicht geht, als Satz für die Spielerin, oder null. */
function parcoursFehler(p: Parcours): string | null {
  const G = p.ort === 'platz' ? TURNIERWIESE : GELAENDE, drin = (x: number, z: number, r: number) => x >= G.x0 + r && x <= G.x1 - r && z >= G.z0 + r && z <= G.z1 - r;
  if (p.h.length < PARCOURS_MIN) return `Noch ${PARCOURS_MIN - p.h.length} ${PARCOURS_MIN - p.h.length === 1 ? 'Hindernis' : 'Hindernisse'}, dann ist es ein Parcours.`; if (p.h.length > PARCOURS_MAX) return `Höchstens ${PARCOURS_MAX} Hindernisse.`;
  for (const [n, [x, z]] of [['Der Start', p.start], ['Das Ziel', p.ziel]] as [string, number[]][]) if (!drin(x, z, .8)) return `${n} liegt außerhalb.`;
  for (const [i, q] of p.h.entries()) {
    const I = SPRUENGE[q.a]; if (!drin(q.x, q.z, .9)) return `${I.name} steht zu nah am Rand.`; if (I.ort !== 'beide' && I.ort !== p.ort) return `${I.name} gehört ${I.ort === 'platz' ? 'auf den Platz' : 'ins Gelände'}.`;
    for (const o of p.h.slice(0, i)) if (Math.hypot(o.x - q.x, o.z - q.z) < 1.9) return `${I.name} und ${SPRUENGE[o.a].name} stehen sich im Weg.`;
    for (const [n, l] of [['Start', p.start], ['Ziel', p.ziel]] as [string, number[]][]) if (Math.hypot(l[0] - q.x, l[1] - q.z) < 1.8) return `${I.name} steht im ${n}.`;
  } return null;
}
const parcoursMass = (n: number, zahl: number) => n / Math.max(1, zahl) + zahl * .09;
/** Schwierigkeit 1 bis 5 aus Bauweise, Höhe, Wegen und Wendungen. Wird immer gerechnet, nie eingegeben. */
function parcoursSchwer(p: Parcours): number {
  let n = 0, x = p.start[0], z = p.start[1], b = drehVon(p.start[2]); for (const q of p.h) { const I = SPRUENGE[q.a], r = Math.atan2(-(q.z - z), q.x - x), w = (a: number, c: number) => Math.abs(Math.atan2(Math.sin(a - c), Math.cos(a - c))), weit = Math.hypot(q.x - x, q.z - z); n += I.punkte * .5 + q.s * .7 + (w(r, b) + w(drehVon(q.d), r)) * .8 + (weit < 4 ? 1.2 : 0); x = q.x; z = q.z; b = drehVon(q.d); }
  const m = parcoursMass(n, p.h.length); return m < 4.7 ? 1 : m < 5.7 ? 2 : m < 6.6 ? 3 : m < 7.2 ? 4 : 5;
}
/** Parcours aus fremder Hand: Zahlen begrenzen und runden. Null, wenn nichts Brauchbares darin steht. */
function parcoursSauber(q: unknown): Parcours | null {
  if (!q || typeof q !== 'object') return null; const o = q as Record<string, unknown>, z = (n: unknown, a: number, b: number) => typeof n === 'number' && isFinite(n) ? Math.min(b, Math.max(a, n)) : NaN, r = (n: number) => Math.round(n * 20) / 20, ganz = (n: unknown, a: number, b: number) => Math.round(z(n, a, b));
  const linie = (l: unknown): [number, number, number] | null => Array.isArray(l) && l.length === 3 ? [r(z(l[0], -80, 120)), r(z(l[1], -70, 70)), ((ganz(l[2], -240, 240) % 24) + 24) % 24] : null, start = linie(o.start), ziel = linie(o.ziel), l = Array.isArray(o.h) ? o.h : null; if (!start || !ziel || !l || l.length > PARCOURS_MAX) return null;
  const h = l.map(v => { const s = v as Sprung, a = ganz(s?.a, 0, SPRUENGE.length - 1); return { a, x: r(z(s?.x, -80, 120)), z: r(z(s?.z, -70, 70)), d: ((ganz(s?.d, -240, 240) % 24) + 24) % 24, s: ganz(s?.s, 1, 5), f: ganz(s?.f, 0, (SPRUENGE[a]?.farben || 1) - 1) }; });
  if ([...start, ...ziel, ...h.flatMap(s => [s.a, s.x, s.z, s.d, s.s, s.f])].some(n => !isFinite(n))) return null; const name = String(o.name || '').replace(/[^\p{L}\p{N} .,!?'’&-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 24); return { name: name || 'Ohne Namen', ort: o.ort === 'gelaende' ? 'gelaende' : 'platz', start, ziel, h };
}

// ---------------------------------------------------------------- Spur: ein Ritt, zehnmal in der Sekunde aufgeschrieben

/** x0, z0: erster Punkt. w: Schritte als Zeichenpaare. ab: Absprünge als [Nummer des Punkts, Abstand dorthin in Zehnteln]. */
interface Spur { x0: number; z0: number; w: string; ab: number[] }
const SPUR_NULL = 80; // Zeichen für „bleibt stehen“, höchstens 46 nach beiden Seiten: Das reicht bis Tempo 9
const spurZeichen = (n: number) => String.fromCharCode(SPUR_NULL + Math.max(-46, Math.min(46, n)));
/** Schreibt einen Ritt mit. Rundungsreste wandern in den nächsten Schritt, damit nichts wegläuft. */
class SpurSchreiber {
  spur: Spur; private x: number; private z: number; private w: string[] = []; private t = 0;
  constructor(x: number, z: number, private beiPunkt?: (x: number, z: number) => void) { this.x = Math.round(x * SPUR_MASS); this.z = Math.round(z * SPUR_MASS); this.spur = { x0: this.x / SPUR_MASS, z0: this.z / SPUR_MASS, w: '', ab: [] }; }
  /** Nach jedem Bild. Zwischen zwei Bildern wird gerade verbunden. */
  schritt(dt: number, ax: number, az: number, x: number, z: number): void { let rest = dt; while (this.t + rest >= 1 / SPUR_TAKT - 1e-9) { rest -= 1 / SPUR_TAKT - this.t; this.t = 0; const f = 1 - rest / dt; this.punkt(ax + (x - ax) * f, az + (z - az) * f); } this.t += rest; }
  private punkt(x: number, z: number): void { if (this.w.length >= SPUR_MAX) return; const X = Math.round(x * SPUR_MASS), Z = Math.round(z * SPUR_MASS), dx = Math.max(-46, Math.min(46, X - this.x)), dz = Math.max(-46, Math.min(46, Z - this.z)); this.w.push(spurZeichen(dx) + spurZeichen(dz)); this.x += dx; this.z += dz; this.beiPunkt?.(this.x / SPUR_MASS, this.z / SPUR_MASS); }
  absprung(): void { this.spur.ab.push(Math.round((this.w.length + this.t * SPUR_TAKT) * 10) / 10); }
  get dauer(): number { return this.w.length / SPUR_TAKT; }
  fertig(): Spur { return { ...this.spur, w: this.w.join('') }; }
}
/** Punkte einer Spur, [x, z] je Zehntelsekunde. Null bei Unsinn. */
function spurPunkte(q: Spur): Ort[] | null {
  if (!q || typeof q.w !== 'string' || q.w.length % 2 || q.w.length > SPUR_MAX * 2 || ![q.x0, q.z0].every(n => typeof n === 'number' && isFinite(n)) || !Array.isArray(q.ab) || q.ab.length > 80 || !q.ab.every(n => typeof n === 'number' && isFinite(n) && n >= 0)) return null;
  let x = Math.round(q.x0 * SPUR_MASS), z = Math.round(q.z0 * SPUR_MASS); const l: Ort[] = [[x / SPUR_MASS, z / SPUR_MASS]]; for (let i = 0; i < q.w.length; i += 2) { const a = q.w.charCodeAt(i) - SPUR_NULL, b = q.w.charCodeAt(i + 1) - SPUR_NULL; if (Math.abs(a) > 46 || Math.abs(b) > 46) return null; x += a; z += b; l.push([x / SPUR_MASS, z / SPUR_MASS]); } return l;
}

// ---------------------------------------------------------------- Wertung

/** Bester Abstand für den Absprung, gemessen von der Vorderkante. Je schneller, desto weiter weg. */
const absprungGut = (v: number) => .3 + v * .16;
/** So weit darf der Absprung danebenliegen. Ein Pferd, das gut springt, verzeiht mehr, ein hohes Hindernis weniger. */
const absprungSpiel = (springen: number, h: number) => Math.max(.12, .3 + springen * .0055 - Math.max(0, h - .24) * .9);
type SprungErgebnis = 'frei' | 'abwurf' | 'verweigert';
/** Wertet einen Sprung. v Tempo, winkel Abweichung von der geraden Linie, quer Abstand zur Mitte, ab Abstand des Absprungs zur Vorderkante (null: keiner). */
function sprungUrteil(q: Sprung, springen: number, v: number, winkel: number, quer: number, ab: number | null): SprungErgebnis {
  const I = SPRUENGE[q.a], h = sprungHoehe(q), w = Math.abs(winkel); if (w > .95 || v < I.v[0] * .62) return 'verweigert'; if (I.id === 'wasser') return v > I.v[1] * 1.12 ? 'abwurf' : 'frei'; if (ab === null) return 'abwurf';
  const spiel = absprungSpiel(springen, h) * (1 - Math.max(0, w - .2) * .9) * (Math.abs(quer) > I.b * .36 ? .7 : 1), falsch = Math.abs(ab - absprungGut(v)) > spiel || v < I.v[0] * .9 || v > I.v[1] * 1.1; return falsch ? 'abwurf' : 'frei';
}
interface Wertung { ok: boolean; grund?: string; /** Sekunden zwischen Start- und Ziellinie */ zeit: number; fehler: number; /** Zeit mit Strafsekunden, danach wird gereiht */ summe: number; urteile: SprungErgebnis[]; /** Punkt der Spur, an dem gestartet wurde */ von: number }
/** Lage zu einer Linie quer zur Richtung d: vor (kleiner null) oder hinter ihr, Abstand zur Mitte. */
const zuLinie = (x: number, z: number, lx: number, lz: number, d: number): [number, number] => { const c = Math.cos(d), s = Math.sin(d), a = x - lx, b = z - lz; return [a * c - b * s, a * s + b * c]; };
/** Prüft eine Spur Punkt für Punkt: Start, jedes Hindernis in der richtigen Reihenfolge und Richtung, Ziel. Dieselbe Prüfung läuft beim Reiten mit und danach auf dem Server. */
class LaufPruefer {
  /** Nächstes Hindernis. start: Stelle der Spur, an der die Uhr losging, -1 davor. */
  n = 0; start = -1; ende = -1; grund = ''; urteile: SprungErgebnis[] = []; private l: Ort[]; private V: number[] = []; private hier = 0; private flott: number;
  constructor(private p: Parcours, private wert: { tempo: number; springen: number }, anfang: Ort) { this.l = [anfang]; this.flott = (.93 + wert.tempo * .0022) * GANG_TEMPO[4] * 1.17; }
  get fertig() { return this.ende >= 0; }
  get zeit() { return this.start < 0 ? 0 : Math.round(((this.fertig ? this.ende : this.l.length - 1) - this.start) / SPUR_TAKT * 100) / 100; }
  /** Stelle auf dem letzten Stück, an der die Linie in ihrer Richtung überschritten wird, mit dem Abstand zur Mitte. */
  private quert(lx: number, lz: number, d: number, b: number): [number, number] | null { const i = this.l.length - 1, [q0, s0] = zuLinie(...this.l[i - 1], lx, lz, d), [q1, s1] = zuLinie(...this.l[i], lx, lz, d); if (q0 >= 0 || q1 < 0) return null; const t = q0 / (q0 - q1), s = s0 + (s1 - s0) * t, k = i - 1 + t; return Math.abs(s) <= b / 2 && k >= this.hier ? [k, s] : null; }
  /** Nächster Punkt der Spur. ab sind alle Absprünge bis hierher. Liefert, was dabei geschah. */
  dazu(x: number, z: number, ab: number[]): 'start' | 'ziel' | SprungErgebnis | null {
    if (this.grund || this.fertig) return null; const { l, V, p } = this, vor = l[l.length - 1]; l.push([x, z]); V.push(Math.hypot(x - vor[0], z - vor[1]) * SPUR_TAKT); const i = V.length - 1, M = (k: number) => (V[k] + V[k - 1] + V[k - 2]) / 3, nein = (g: string) => { this.grund = g; return null; };
    // Kann ein Pferd so reiten? Höchsttempo, Antritt und Wendigkeit, mit Luft für Rundung und kleine Rempler
    if (V[i] > this.flott + 5 || i > 1 && M(i) > this.flott + .5) return nein('Zu schnell'); if (i > 6 && M(i) - M(i - 5) > 3.6) return nein('Aus dem Stand im Galopp'); if (i > 5 && V[i] > 3 && V[i - 5] > 3) { const a = Math.atan2(l[i - 4][1] - l[i - 5][1], l[i - 4][0] - l[i - 5][0]), b = Math.atan2(z - vor[1], x - vor[0]); if (Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a))) > 1.7) return nein('Haken geschlagen'); }
    if (this.start < 0) { const k = this.quert(p.start[0], p.start[1], drehVon(p.start[2]), LINIE_B); if (!k) return null; this.start = this.hier = k[0]; return 'start'; }
    for (const [m, o] of p.h.entries()) if (m > this.n && this.quert(o.x, o.z, drehVon(o.d), SPRUENGE[o.a].b * .9)) return nein(`Verritten: ${m + 1}. vor dem ${this.n + 1}.`);
    const q = p.h[this.n]; if (!q) { const k = this.quert(p.ziel[0], p.ziel[1], drehVon(p.ziel[2]), LINIE_B); if (!k) return null; this.ende = k[0]; return 'ziel'; }
    const I = SPRUENGE[q.a], d = drehVon(q.d), k = this.quert(q.x, q.z, d, I.b + .1); if (!k) return null; const j = Math.max(1, Math.round(k[0])), i0 = Math.max(0, j - 3), r = Math.atan2(-(l[j][1] - l[i0][1]), l[j][0] - l[i0][0]), v = Math.hypot(l[j][0] - l[i0][0], l[j][1] - l[i0][1]) * SPUR_TAKT / Math.max(1, j - i0);
    const a = ab.filter(t => t < k[0] && t > k[0] - 9 && t >= this.hier).pop(); let weit: number | null = null; if (a !== undefined) { const e = Math.min(l.length - 2, Math.floor(a)), t = a - e, [w] = zuLinie(l[e][0] + (l[e + 1][0] - l[e][0]) * t, l[e][1] + (l[e + 1][1] - l[e][1]) * t, q.x, q.z, d); weit = -w - I.t / 2; }
    const u = sprungUrteil(q, this.wert.springen, v, Math.atan2(Math.sin(r - d), Math.cos(r - d)), k[1], weit); if (u === 'verweigert') return nein(`${I.name}: So geht kein Pferd hinüber`); this.urteile.push(u); this.hier = k[0]; this.n++; return u;
  }
  ergebnis(): Wertung {
    const nein = (grund: string): Wertung => ({ ok: false, grund, zeit: 0, fehler: 0, summe: 0, urteile: [], von: 0 }); if (this.grund) return nein(this.grund); if (this.start < 0) return nein('Nicht über die Startlinie'); if (this.n < this.p.h.length) return nein(`${this.n + 1}. Hindernis fehlt: ${SPRUENGE[this.p.h[this.n].a].name}`); if (!this.fertig) return nein('Nicht über die Ziellinie');
    const zeit = this.zeit, fehler = this.urteile.filter(u => u === 'abwurf').length; return { ok: true, zeit, fehler, summe: Math.round((zeit + fehler * ABWURF_SEK) * 100) / 100, urteile: this.urteile, von: this.start };
  }
}
/** Wertet eine ganze Spur. */
function laufWerten(p: Parcours, spur: Spur, wert: { tempo: number; springen: number }): Wertung { const l = spurPunkte(spur), P = l && new LaufPruefer(p, wert, l[0]); if (!l || l.length < 10 || !P) return { ok: false, grund: 'Keine Spur', zeit: 0, fehler: 0, summe: 0, urteile: [], von: 0 }; for (const [x, z] of l.slice(1)) { P.dazu(x, z, spur.ab); if (P.fertig || P.grund) break; } return P.ergebnis(); }
/** Stempel, mit denen andere einen Parcours loben. Freie Texte gibt es nicht. */
const STEMPEL: [string, string][] = [['fluessig', 'Reitet sich wie von selbst'], ['knifflig', 'Hat mir Beine gemacht'], ['schoen', 'Sieht wunderbar aus']];
// ---------------------------------------------------------------- Spielstand und Befehle

/** entwurf: eigene Parcours, gut nach einem fehlerfreien eigenen Ritt. best: [Zeit, Fehler, Summe] je Parcours. woche: [Woche, geholte Belohnungen als Bits]. */
interface Spielstand { parcours?: { entwurf: Entwurf[]; best: Record<string, [number, number, number]>; woche: [number, number] } }
interface Heute { parcours?: string[] }
type Entwurf = Parcours & { gut?: boolean };
const ENTWURF_MAX = 6, WOCHENLOHN: [number, string][] = [[40, 'Mitgeritten'], [60, 'Unter der Vorgabezeit'], [80, 'Ohne Fehler']];
const parcoursStand = (s: Spielstand) => s.parcours ||= { entwurf: [], best: {}, woche: [0, 0] };
/** Parcours der Talwoche: reihum aus den Vorbildern, jede Woche ein anderer. Die Nummern springen, damit leicht und schwer wechseln. */
const wochenParcours = (n: number) => VORBILDER[(Math.max(1, n) * 5 + 2) % VORBILDER.length];
/** Kennungen: v3 Vorbild, w7 Woche, e0 eigener Entwurf, t… aus dem Tal. */
function parcoursVon(s: Spielstand, kenn: string, mit?: unknown): Parcours | null { const n = +kenn.slice(1); return kenn[0] === 'v' ? VORBILDER[n] || null : kenn[0] === 'w' ? n > 0 && Number.isInteger(n) ? wochenParcours(n) : null : kenn[0] === 'e' ? s.parcours?.entwurf[n] || null : kenn[0] === 't' && kenn.length < 60 ? parcoursSauber(mit) : null; }
const parcoursGleich = (a: Parcours, b: Parcours) => { const k = (p: Parcours) => JSON.stringify([p.ort, p.start, p.ziel, p.h.map(q => [q.a, q.x, q.z, q.d, q.s])]); return k(a) === k(b); };
/** Länge des Wegs mit Bögen, in Einheiten. */
const parcoursLaenge = (p: Parcours): number => { const l = [p.start, ...p.h.map(q => [q.x, q.z, q.d] as [number, number, number]), p.ziel]; let n = 0; for (let i = 1; i < l.length; i++) { const [x0, z0, d0] = l[i - 1], [x1, z1, d1] = l[i], r = Math.atan2(-(z1 - z0), x1 - x0), w = (a: number) => Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); n += Math.hypot(x1 - x0, z1 - z0) + (w(r - drehVon(d0)) + w(drehVon(d1) - r)) * 1.25; } return n; };
/** Vorgabezeit in Sekunden: ein ruhiger Galopp. */
const vorgabeZeit = (p: Parcours): number => Math.round(parcoursLaenge(p) / 3.7 + 2);
const zeitText = (n: number): string => `${n.toFixed(2).replace('.', ',')} s`;

Object.assign(BEFEHLE, {
  parcoursmerken: (s, platz: number, q: unknown) => { const p = parcoursSauber(q), S = parcoursStand(s); if (!p || !Number.isInteger(platz) || platz < 0 || platz > S.entwurf.length || platz >= ENTWURF_MAX) return { f: 'Das lässt sich nicht speichern' }; const alt = S.entwurf[platz]; if (!nameOk(p.name)) p.name = 'Ohne Namen'; S.entwurf[platz] = { ...p, ...(alt?.gut && parcoursGleich(alt, p) ? { gut: true } : {}) }; if (alt && !parcoursGleich(alt, p)) delete S.best['e' + platz]; return {}; },
  parcoursweg: (s, platz: number) => { const S = parcoursStand(s); if (!S.entwurf[platz]) return { f: 'Diesen Entwurf gibt es nicht' }; S.entwurf.splice(platz, 1); const b = S.best; delete b['e' + platz]; for (let i = platz + 1; i < ENTWURF_MAX; i++) if (b['e' + i]) { b['e' + (i - 1)] = b['e' + i]; delete b['e' + i]; } return { t: 'Der Entwurf ist weg.' }; },
  parcoursritt: (s, kenn: string, spur: Spur, mit?: unknown) => {
    const p = s.ritt && pferd(s, s.ritt.p); if (!p) return { f: 'Nur vom Sattel aus' }; const q = typeof kenn === 'string' ? parcoursVon(s, kenn, mit) : null; if (!q || parcoursFehler(q)) return { f: 'Diesen Parcours gibt es nicht' }; if (kenn[0] === 'w' && ![Math.max(1, s.woche.n), s.woche.n - 1].includes(+kenn.slice(1))) return { f: 'Diese Woche ist vorbei' };
    const w = laufWerten(q, spur, { tempo: p.wert.tempo, springen: p.wert.springen }); if (!w.ok) return { f: w.grund }; const S = parcoursStand(s), alt = S.best[kenn], neu = !alt || w.summe < alt[2]; if (neu) { if (!alt && Object.keys(S.best).length > 150) { const k = Object.keys(S.best).find(k => k[0] === 't'); if (k) delete S.best[k]; } S.best[kenn] = [w.zeit, w.fehler, w.summe]; } if (kenn[0] === 'e' && !w.fehler) S.entwurf[+kenn.slice(1)].gut = true;
    const l = s.heute.parcours ||= []; if (!l.includes(p.id)) { l.push(p.id); const { lern, plus, bind } = pferdWirkung(s, p, true), g = 1 - w.fehler / q.h.length; plus('bewegung', 22); plus('laune', 4 + 10 * g); plus('sauber', -5); plus('wasser', -6); bind(2 + 3 * g); lern('springen', 2 + 3.5 * g); lern('rittig', 1.5); lern('tempo', 1); getan(s, 'boden'); } zaehl(s, 'parcours'); if (!w.fehler) zaehl(s, 'nullrunde');
    let lohn = 0; const was: string[] = []; if (kenn[0] === 'w') { const n = +kenn.slice(1); if (S.woche[0] !== n) S.woche = [n, 0]; [true, w.zeit <= vorgabeZeit(q), !w.fehler].forEach((ok, i) => { if (ok && !(S.woche[1] & 1 << i)) { S.woche[1] |= 1 << i; lohn += WOCHENLOHN[i][0]; was.push(WOCHENLOHN[i][1]); } }); if (lohn) geld(s, lohn); }
    return { w: { zeit: w.zeit, fehler: w.fehler, summe: w.summe, neu: neu && !!alt, erst: !alt, lohn, was } };
  },
} as typeof BEFEHLE);
/** Unlesbares aus einem geladenen Stand entfernen. */
function parcoursLaden(s: Spielstand): Spielstand { const S = s.parcours; if (!S) return s; if (!Array.isArray(S.entwurf) || !S.best || typeof S.best !== 'object' || !Array.isArray(S.woche)) { delete s.parcours; return s; } S.entwurf = S.entwurf.slice(0, ENTWURF_MAX).flatMap(q => { const p = parcoursSauber(q); return p ? [{ ...p, ...(q.gut ? { gut: true } : {}) }] : []; }); for (const [k, v] of Object.entries(S.best)) if (!Array.isArray(v) || v.length !== 3 || !v.every(n => typeof n === 'number' && isFinite(n))) delete S.best[k]; return s; }
/** Zwölf fertige Parcours als Vorbild, jede Woche ist einer davon der Parcours des Tals. Erzeugt und nachgeritten mit werkzeug/parcours.mjs. */
const VORBILDER: Parcours[] = [
  { name: 'Erste Runde', ort: 'platz', start: [5.9, 25.5, 14], ziel: [-4.2, 25.7, 19], h: [{ a: 0, x: 7.15, z: 34.25, d: 1, s: 1, f: 0 }, { a: 4, x: 11.75, z: 22.5, d: 8, s: 1, f: 2 }, { a: 1, x: 5.5, z: 30.8, d: 18, s: 2, f: 4 }, { a: 0, x: -1.55, z: 23.8, d: 7, s: 1, f: 0 }, { a: 10, x: -12.05, z: 28.15, d: 16, s: 1, f: 0 }, { a: 2, x: -16.5, z: 22.35, d: 4, s: 2, f: 4 }] },
  { name: 'Rosengarten', ort: 'platz', start: [5.9, 28.1, 12], ziel: [2.5, 25.35, 0], h: [{ a: 10, x: -2.5, z: 34.1, d: 22, s: 2, f: 1 }, { a: 1, x: 5.35, z: 34.2, d: 2, s: 1, f: 3 }, { a: 22, x: 11.35, z: 29.9, d: 3, s: 3, f: 0 }, { a: 2, x: 5.6, z: 23.8, d: 13, s: 2, f: 1 }, { a: 5, x: -7.5, z: 31.1, d: 13, s: 2, f: 3 }, { a: 10, x: -14.95, z: 31.6, d: 12, s: 3, f: 3 }, { a: 1, x: -11.65, z: 21.5, d: 3, s: 2, f: 1 }] },
  { name: 'Adelheids Achter', ort: 'platz', start: [-9.5, 26.3, 4], ziel: [-2.7, 22.05, 16], h: [{ a: 1, x: 5.2, z: 22.6, d: 20, s: 2, f: 2 }, { a: 2, x: 5, z: 33.35, d: 12, s: 1, f: 4 }, { a: 7, x: -2.65, z: 33.5, d: 12, s: 3, f: 2 }, { a: 3, x: -15.75, z: 25, d: 14, s: 2, f: 2 }, { a: 1, x: -17.55, z: 32.2, d: 20, s: 2, f: 4 }, { a: 6, x: -4.4, z: 25.1, d: 6, s: 3, f: 0 }, { a: 2, x: 6.4, z: 28, d: 19, s: 2, f: 2 }, { a: 10, x: 10.9, z: 22.2, d: 9, s: 2, f: 0 }] },
  { name: 'Stallgasse', ort: 'platz', start: [-8.9, 24.65, 12], ziel: [-0.6, 32.05, 23], h: [{ a: 12, x: -10.2, z: 34.45, d: 1, s: 2, f: 0 }, { a: 11, x: -10.6, z: 21.3, d: 11, s: 1, f: 1 }, { a: 6, x: -17.2, z: 26.25, d: 20, s: 3, f: 3 }, { a: 1, x: -5.3, z: 33.7, d: 21, s: 2, f: 3 }, { a: 14, x: 1.5, z: 23.3, d: 2, s: 2, f: 3 }, { a: 2, x: 9.85, z: 22, d: 23, s: 3, f: 1 }, { a: 12, x: 10.95, z: 29.65, d: 15, s: 2, f: 0 }, { a: 5, x: -0.6, z: 20.85, d: 12, s: 2, f: 5 }] },
  { name: 'Rabenauer Ehre', ort: 'platz', start: [-7.2, 22.9, 8], ziel: [7.25, 22.9, 5], h: [{ a: 23, x: -17.5, z: 23.05, d: 16, s: 3, f: 0 }, { a: 2, x: -9.2, z: 25.35, d: 7, s: 2, f: 0 }, { a: 7, x: -1.3, z: 22.9, d: 21, s: 4, f: 0 }, { a: 1, x: 1.75, z: 20.3, d: 13, s: 3, f: 4 }, { a: 3, x: -12.8, z: 23.4, d: 16, s: 3, f: 0 }, { a: 9, x: -14.75, z: 31.9, d: 18, s: 4, f: 2 }, { a: 5, x: -4.55, z: 33.75, d: 2, s: 3, f: 4 }, { a: 2, x: 7.6, z: 27.65, d: 23, s: 3, f: 0 }, { a: 23, x: 5.85, z: 32.4, d: 8, s: 4, f: 0 }] },
  { name: 'Regentag', ort: 'platz', start: [0.75, 29.55, 17], ziel: [-5.6, 21, 7], h: [{ a: 1, x: 10.1, z: 28.15, d: 5, s: 3, f: 5 }, { a: 8, x: -4.1, z: 26.5, d: 15, s: 2, f: 1 }, { a: 2, x: -13.15, z: 34.45, d: 14, s: 4, f: 3 }, { a: 9, x: -14.4, z: 27.85, d: 1, s: 3, f: 5 }, { a: 6, x: -1.5, z: 33.9, d: 1, s: 3, f: 1 }, { a: 3, x: 7, z: 26.8, d: 3, s: 4, f: 3 }, { a: 1, x: 1.45, z: 21.85, d: 14, s: 3, f: 5 }, { a: 5, x: -11.9, z: 22.45, d: 15, s: 3, f: 1 }, { a: 2, x: -15.6, z: 31.55, d: 22, s: 4, f: 3 }] },
  { name: 'Flaschenhals', ort: 'platz', start: [-2.15, 24.95, 18], ziel: [-10.4, 23.8, 22], h: [{ a: 13, x: -6.35, z: 32.05, d: 11, s: 3, f: 0 }, { a: 2, x: -15.6, z: 26.2, d: 7, s: 2, f: 2 }, { a: 1, x: -11.3, z: 20.7, d: 0, s: 4, f: 4 }, { a: 14, x: 6.8, z: 21.4, d: 22, s: 3, f: 0 }, { a: 3, x: 8.35, z: 34.55, d: 14, s: 3, f: 2 }, { a: 13, x: 2.2, z: 29.05, d: 4, s: 4, f: 4 }, { a: 5, x: -0.65, z: 22.05, d: 9, s: 3, f: 0 }, { a: 1, x: -9.75, z: 27.05, d: 19, s: 3, f: 2 }, { a: 2, x: -17.75, z: 29.1, d: 8, s: 4, f: 4 }] },
  { name: 'Großer Preis', ort: 'platz', start: [-16.2, 32.3, 3], ziel: [-7, 25.15, 10], h: [{ a: 1, x: -10.5, z: 22.8, d: 23, s: 5, f: 1 }, { a: 2, x: -13.65, z: 33.65, d: 10, s: 4, f: 3 }, { a: 3, x: -10.3, z: 27.3, d: 22, s: 5, f: 5 }, { a: 7, x: -2, z: 34.1, d: 23, s: 5, f: 1 }, { a: 5, x: 7.4, z: 28.85, d: 6, s: 5, f: 3 }, { a: 9, x: 3.45, z: 20.4, d: 14, s: 5, f: 5 }, { a: 2, x: -1.8, z: 28.1, d: 18, s: 5, f: 1 }, { a: 1, x: 10.2, z: 31.5, d: 4, s: 5, f: 3 }, { a: 23, x: 7.8, z: 22.9, d: 11, s: 5, f: 3 }, { a: 3, x: -3.5, z: 23.85, d: 13, s: 4, f: 1 }, { a: 2, x: -11.55, z: 31.25, d: 20, s: 5, f: 3 }] },
  { name: 'Weiderunde', ort: 'gelaende', start: [-2.15, 23.35, 12], ziel: [-23.75, 40.6, 22], h: [{ a: 16, x: 1.15, z: 37.75, d: 18, s: 1, f: 0 }, { a: 12, x: 11.3, z: 40.8, d: 5, s: 1, f: 0 }, { a: 15, x: 5.7, z: 31.95, d: 18, s: 2, f: 0 }, { a: 4, x: 3.5, z: 28.7, d: 1, s: 1, f: 2 }, { a: 17, x: -1.95, z: 41, d: 12, s: 1, f: 0 }, { a: 11, x: -25.9, z: 33.25, d: 13, s: 2, f: 2 }, { a: 16, x: -22.4, z: 37.9, d: 3, s: 1, f: 0 }, { a: 22, x: -29.9, z: 24.5, d: 14, s: 1, f: 0 }] },
  { name: 'Hinter den Hecken', ort: 'gelaende', start: [1.1, 40.7, 20], ziel: [-19.3, 32.75, 5], h: [{ a: 15, x: 11.3, z: 38.15, d: 5, s: 2, f: 0 }, { a: 16, x: -2.05, z: 32.6, d: 4, s: 1, f: 0 }, { a: 19, x: -21.7, z: 29.5, d: 10, s: 3, f: 1 }, { a: 22, x: -14.4, z: 38.55, d: 23, s: 2, f: 0 }, { a: 18, x: 7.2, z: 36.7, d: 4, s: 2, f: 0 }, { a: 15, x: 6.75, z: 23.25, d: 10, s: 3, f: 0 }, { a: 21, x: -16.8, z: 26, d: 12, s: 2, f: 0 }, { a: 17, x: -28.2, z: 23.1, d: 2, s: 2, f: 0 }, { a: 16, x: -27.85, z: 35.55, d: 23, s: 3, f: 0 }] },
  { name: 'Nasse Füße', ort: 'gelaende', start: [-10.35, 41.2, 2], ziel: [-8.85, 42.2, 1], h: [{ a: 17, x: 3.5, z: 43.15, d: 23, s: 3, f: 0 }, { a: 21, x: 6.25, z: 43, d: 22, s: 2, f: 0 }, { a: 16, x: 9, z: 31.15, d: 10, s: 4, f: 0 }, { a: 8, x: 3.15, z: 29.3, d: 20, s: 3, f: 0 }, { a: 15, x: -9, z: 25.5, d: 13, s: 3, f: 0 }, { a: 20, x: -25.95, z: 37.5, d: 18, s: 4, f: 0 }, { a: 18, x: -30.95, z: 31.2, d: 5, s: 3, f: 0 }, { a: 19, x: -20.05, z: 36.4, d: 21, s: 3, f: 0 }, { a: 16, x: -22.4, z: 23.85, d: 9, s: 4, f: 0 }, { a: 15, x: -24.8, z: 41.35, d: 22, s: 2, f: 0 }] },
  { name: 'Knuts Mutprobe', ort: 'gelaende', start: [9.95, 25.75, 12], ziel: [-21.7, 36, 19], h: [{ a: 18, x: 0.25, z: 32, d: 5, s: 4, f: 0 }, { a: 20, x: -4.15, z: 36.3, d: 19, s: 3, f: 0 }, { a: 17, x: 10.65, z: 31.7, d: 4, s: 5, f: 0 }, { a: 19, x: 4.1, z: 40.65, d: 22, s: 4, f: 1 }, { a: 13, x: 11.25, z: 36.9, d: 6, s: 4, f: 1 }, { a: 15, x: 0.3, z: 24.8, d: 8, s: 5, f: 0 }, { a: 21, x: -19.95, z: 28.6, d: 9, s: 4, f: 0 }, { a: 16, x: -14.55, z: 34.8, d: 15, s: 4, f: 0 }, { a: 14, x: -24.15, z: 34.45, d: 4, s: 5, f: 3 }, { a: 18, x: -28.95, z: 25, d: 15, s: 3, f: 0 }, { a: 8, x: -30.6, z: 38.5, d: 20, s: 4, f: 1 }, { a: 22, x: -18.45, z: 25.85, d: 10, s: 5, f: 0 }] },
];
