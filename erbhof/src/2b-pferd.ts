// Das Pferd: Grundform aus Querschnitten echter Pferde, daraus ein glattes Netz mit Knochengewichten, und die fertige Figur.
// Körperbau je Rasse und Alter steht in 2b1-rassen.ts, Mähne, Schweif und Behang in 2b3-haar.ts, das Fell in 2b4-fell.ts.
// Maße in Metern, Nase zeigt nach +x, Hufe bei y = 0, Widerrist bei etwa 1,6. In der Welt wird mit PFERD_MASS verkleinert.

const PFERD_MASS = .5;
type Frisur = 'offen' | 'geflochten' | 'gedreht' | 'steh';
interface PferdBild { fell: string; maehne: string; blesse: boolean; socken: boolean; halfter: string; groesse?: number; rasse?: string; id?: string; name?: string; zeichen?: Abzeichen; frisur?: Frisur; alter?: number; fohlen?: number }

// Knochen: [Elternteil, Drehpunkt] der Grundform. Je Rasse und Alter gilt PferdFigur.gelenk.
const PK: [number, V3][] = [[-1, [0, 1.2, 0]], [0, [.46, 1.36, 0]], [1, [.75, 1.63, 0]], [2, [.99, 1.93, 0]], [0, [-.85, 1.45, 0]], [4, [-1.0, 1.16, 0]], [5, [-1.02, .82, 0]],
  [0, [.5, 1.12, .155]], [7, [.476, .505, .157]], [8, [.464, .165, .155]], [0, [.5, 1.12, -.155]], [10, [.476, .505, -.157]], [11, [.464, .165, -.155]],
  [0, [-.56, 1.16, .15]], [13, [-.48, .92, .16]], [14, [-.768, .575, .155]], [15, [-.742, .165, .155]], [0, [-.56, 1.16, -.15]], [17, [-.48, .92, -.16]], [18, [-.768, .575, -.155]], [19, [-.742, .165, -.155]],
  [3, [1.0, 2.045, .056]], [3, [1.0, 2.045, -.056]], [3, [1.1, 1.775, 0]]];   // 21 und 22 Ohren (z über 0 zuerst), 23 Unterkiefer
const K = kegelTeil;
/** Knochen der anderen Seite. */
const GEGEN = [0, 1, 2, 3, 4, 5, 6, 10, 11, 12, 7, 8, 9, 17, 18, 19, 20, 13, 14, 15, 16, 22, 21, 23];
type Gewicht = [number, number][];

/** Querschnitt in der Seitenansicht: Punkt oben oder vorn (x, y), Punkt gegenüber (x, y), halbe Breite, Mitte seitlich, Ei (über 0 wird er zum zweiten Punkt hin breiter). */
type Schnitt = [number, number, number, number, number, number?, number?];
/** Rohr durch Querschnitte, als Abstandsfeld. Damit folgt der Umriss genau den Punkten, die von Fotos abgelesen sind. */
class Rohr {
  n = 0; q: Float64Array; private u = 0; private s = 0; box: number[];
  constructor(schnitte: Schnitt[], public k: number, public bein: (x: number, y: number) => Gewicht, fein = 4) {
    const S = schnitte.map(s => [(s[0] + s[2]) / 2, (s[1] + s[3]) / 2, s[5] || 0, Math.hypot(s[0] - s[2], s[1] - s[3]) / 2, s[4], s[6] || 0]), m = S.length, l: number[][] = [];
    for (let i = 0; i < m - 1; i++) for (let j = 0; j < fein || i === m - 2 && j === fein; j++) { const t = j / fein, a = S[Math.max(0, i - 1)], b = S[i], c = S[i + 1], d = S[Math.min(m - 1, i + 2)]; l.push(b.map((_, e) => .5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t * t * t))); }
    this.n = l.length; this.q = new Float64Array(this.n * 8); l.forEach((p, i) => { const a = l[Math.max(0, i - 1)], b = l[Math.min(this.n - 1, i + 1)], x = b[0] - a[0], y = b[1] - a[1], h = Math.hypot(x, y) || 1; this.q.set([p[0], p[1], p[2], p[3], p[4], p[5], x / h, y / h], i * 8); });
    const r = Math.max(...S.map(s => Math.max(s[3], s[4] * (1 + Math.abs(s[5]))))), g = (i: number, f: (...v: number[]) => number) => f(...S.map(s => s[i])); this.box = [g(0, Math.min) - r, g(1, Math.min) - r, g(0, Math.max) + r, g(1, Math.max) + r, Math.max(...S.map(s => s[2] + s[4] * (1 + Math.abs(s[5]))))];
  }
  /** Nächste Stelle der Mittellinie. */
  private such(x: number, y: number) { const q = this.q; let b = 1e9; for (let i = 0, o = 0; i < this.n - 1; i++, o += 8) { const ax = q[o], ay = q[o + 1], dx = q[o + 8] - ax, dy = q[o + 9] - ay; let h = ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy); h = h < 0 ? 0 : h > 1 ? 1 : h; const ex = x - ax - dx * h, ey = y - ay - dy * h, d = ex * ex + ey * ey; if (d < b) { b = d; this.s = o; this.u = h; } } }
  private w(i: number) { const q = this.q, o = this.s + i; return q[o] + (q[o + 8] - q[o]) * this.u; }
  /** Abstand zur Hülle: das kleinste Maß über alle Abschnitte, damit es auch in Beugen keinen Sprung gibt. */
  d(x: number, y: number, z: number, von = 0, bis = this.n - 1): number {
    const q = this.q; let best = 9;
    for (let i = von, o = von * 8; i < bis; i++, o += 8) {
      const ax = q[o], ay = q[o + 1], dx = q[o + 8] - ax, dy = q[o + 9] - ay; let h = ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy); h = h < 0 ? 0 : h > 1 ? 1 : h; const px = x - ax - dx * h, py = y - ay - dy * h, r = q[o + 3] + (q[o + 11] - q[o + 3]) * h, g = Math.sqrt(px * px + py * py); if (g - r * 1.02 > best) continue;
      const pz = z - q[o + 2] - (q[o + 10] - q[o + 2]) * h, tx = q[o + 6] + (q[o + 14] - q[o + 6]) * h, ty = q[o + 7] + (q[o + 15] - q[o + 7]) * h, a = -px * ty + py * tx, e = px * tx + py * ty, av = a / r, ei = q[o + 5] + (q[o + 13] - q[o + 5]) * h, b = (q[o + 4] + (q[o + 12] - q[o + 4]) * h) * (1 - ei * (av < -1 ? -1 : av > 1 ? 1 : av)), m = r < b ? r : b, ev = e / (m * .85), bv = pz / b;
      const rho = Math.sqrt(av * av + bv * bv + ev * ev), l = Math.sqrt(a * a + pz * pz + e * e), d = rho < 1e-3 ? -m : l - l / rho; if (d < best) best = d;
    }
    return best;
  }
  /** Abschnitte, die einem Punkt der Seitenansicht näher als weit kommen. */
  nah(x: number, y: number, weit: number): [number, number] { const q = this.q; let a = this.n, b = -1; for (let i = 0, o = 0; i < this.n - 1; i++, o += 8) { const m = Math.max(q[o + 3], q[o + 11]), d = Math.hypot((q[o] + q[o + 8]) / 2 - x, (q[o + 1] + q[o + 9]) / 2 - y) - Math.hypot(q[o + 8] - q[o], q[o + 9] - q[o + 1]) / 2 - m; if (d < weit) { a = Math.min(a, i); b = i + 1; } } return [a, b]; }
  gewicht(x: number, y: number): Gewicht { this.such(x, y); return this.bein(this.w(0), this.w(1)); }
  /** Punkt auf der Hülle an Stelle t (0 bis 1), Winkel w um die Achse (0 oben oder vorn, Viertel links). */
  huelle(t: number, w: number, f = 1): { p: V3; n: V3 } {
    const g = t * (this.n - 1), i = Math.min(this.n - 2, Math.floor(g)); this.s = i * 8; this.u = g - i; const r = this.w(3), tx = this.w(6), ty = this.w(7), c = Math.cos(w), b = this.w(4) * (1 - this.w(5) * c), a = c * r * f, z = Math.sin(w) * b * f, na = c / r, nz = Math.sin(w) / b;
    return { p: [this.w(0) - ty * a, this.w(1) + tx * a, this.w(2) + z], n: normV([-ty * na, tx * na, nz]) };
  }
}
/** Weicher Übergang zwischen zwei Knochen: a gilt über y0, b unter y1. */
const stufeW = (v: number, von: number, bis: number, a: number, b: number): Gewicht => { const w = glatt(von, bis, v); return w <= 0 ? [[a, 1]] : w >= 1 ? [[b, 1]] : [[a, 1 - w], [b, w]]; };
/** Kopf in eigenen Maßen: s vom Genick zur Oberlippe, h zur Stirn hin, z zur Seite. */
const KOPF_A: V3 = [1.0, 1.985, 0], KOPF_D = [.62, -.785], kopfP = (s: number, h: number, z = 0): V3 => [KOPF_A[0] + KOPF_D[0] * s - KOPF_D[1] * h, KOPF_A[1] + KOPF_D[1] * s + KOPF_D[0] * h, z];
const kopfS = (s: number, oben: number, unten: number, b: number, ei = 0): Schnitt => { const a = kopfP(s, oben), c = kopfP(s, -unten); return [a[0], a[1], c[0], c[1], b, 0, ei]; };

const RUMPF = new Rohr([[-.865, 1.44, -.872, 1.26, .06], [-.8, 1.525, -.83, 1.12, .165, 0, .1], [-.68, 1.578, -.68, 1.03, .235, 0, .05], [-.52, 1.598, -.52, 1.0, .272, 0, .05], [-.36, 1.594, -.36, 1.03, .275, 0, .12], [-.2, 1.573, -.2, .965, .29, 0, .18], [0, 1.557, 0, .9, .305, 0, .2], [.12, 1.572, .12, .873, .3, 0, .26], [.23, 1.603, .24, .862, .274, 0, .42], [.325, 1.625, .325, .867, .246, 0, .55], [.42, 1.588, .42, .883, .222, 0, .48], [.52, 1.5, .52, .912, .2, 0, .3], [.62, 1.46, .62, .965, .185, 0, .1], [.72, 1.34, .715, 1.06, .14], [.775, 1.25, .77, 1.15, .07]], .06, () => [[0, 1]]);
const HALS = new Rohr([[.36, 1.42, .66, 1.05, .13, 0, .5], [.49, 1.568, .81, 1.25, .12, 0, .5], [.64, 1.757, .88, 1.47, .1, 0, .45], [.78, 1.935, .945, 1.61, .088, 0, .36], [.895, 2.02, 1.0, 1.705, .08, 0, .22], [.985, 2.05, 1.05, 1.79, .07]], .15, (x, y) => { const u = (x - .46) * .66 + (y - 1.36) * .75; return u < .2 ? stufeW(u, -.12, .1, 0, 1) : u < .52 ? stufeW(u, .29, .5, 1, 2) : stufeW(u, .7, .8, 2, 3); }, 8);
const KOPF = new Rohr([kopfS(-.035, .03, .06, .05), kopfS(.03, .07, .13, .079, -.1), kopfS(.1, .088, .178, .094, -.12), kopfS(.17, .089, .198, .1, -.1), kopfS(.24, .082, .19, .092, -.05), kopfS(.32, .07, .153, .074), kopfS(.4, .0615, .118, .06, .05), kopfS(.46, .057, .094, .053, .05), kopfS(.51, .056, .052, .05), kopfS(.56, .0575, .043, .05, -.05), kopfS(.605, .052, .043, .049, -.05), kopfS(.64, .034, .046, .044), kopfS(.66, .012, .038, .034)], .05, () => [[3, 1]], 5);
const BEIN_V = new Rohr([[.62, 1.08, .36, 1.05, .08, .145], [.578, .93, .385, .925, .076, .157], [.556, .82, .404, .82, .065, .161], [.539, .7, .422, .7, .053, .159], [.528, .605, .434, .605, .0455, .157], [.532, .54, .428, .54, .0465, .157], [.531, .5, .418, .5, .048, .157], [.52, .45, .432, .452, .0415, .157], [.511, .4, .435, .4, .0335, .156], [.507, .3, .432, .3, .031, .155], [.507, .22, .428, .22, .033, .155], [.512, .168, .415, .16, .0415, .155], [.527, .122, .444, .104, .037, .155], [.546, .09, .462, .062, .041, .155], [.56, .06, .476, .034, .044, .155]], .055, (_, y) => y > .33 ? stufeW(-y, -.555, -.455, 7, 8) : stufeW(-y, -.195, -.135, 8, 9));
const BEIN_H = new Rohr([[-.42, 1.22, -.862, 1.34, .09, .12], [-.388, 1.08, -.862, 1.19, .1, .14], [-.405, .98, -.825, 1.06, .092, .153], [-.452, .885, -.782, .945, .079, .16], [-.51, .795, -.752, .84, .063, .161], [-.572, .705, -.768, .75, .05, .158], [-.634, .64, -.818, .672, .0415, .156], [-.683, .59, -.842, .628, .0455, .155], [-.71, .535, -.828, .55, .0475, .155], [-.721, .475, -.815, .478, .0405, .155], [-.726, .4, -.806, .4, .0345, .155], [-.716, .28, -.794, .276, .032, .155], [-.703, .212, -.789, .205, .0345, .155], [-.69, .168, -.792, .152, .0425, .155], [-.668, .122, -.752, .104, .0375, .155], [-.648, .09, -.734, .062, .0415, .155], [-.634, .06, -.72, .034, .0445, .155]], .06, (x, y) => y > .76 ? stufeW(-y, -1.0, -.86, 13, 14) : y > .33 ? stufeW(-y, -.665, -.5, 14, 15) : stufeW(-y, -.2, -.135, 15, 16));
/** Muskeln und Knochen, die aus der Grundform hervortreten: nur die Seite mit z über 0. */
const MUSKELN: Kegel[] = [
  K([.38, 1.45, .09], .06, [.63, 1.17, .115], .08, .13, 0, 0, .8), K([.42, 1.2, .155], .085, [.44, 1.02, .16], .075, .12, 7, 0, .75), K([.67, 1.17, .085], .09, [.63, 1.04, .095], .07, .09, 0, 0), // Schulterblatt, Oberarm, Brustmuskel
  K([-.44, 1.45, .13], .12, [-.66, 1.32, .15], .125, .12, 0, 0, .85), K([-.79, 1.36, .1], .08, [-.76, 1.1, .13], .085, .1, 13, 0, .85), K([-.39, 1.46, .19], .035, [-.42, 1.42, .21], .035, .1, 0, 0), // Kruppe, Hosen, Hüfthöcker
  K([-.5, 1.03, .165], .085, [-.495, .93, .168], .066, .12, 14, 0, .8), K([-.76, 1.44, 0], .09, [-.875, 1.43, 0], .04, .08, 0, 0), K([-.72, 1.3, .06], .16, [-.7, 1.1, .08], .13, .1, 0, 0), // Knie, Schweifrübe
  K(kopfP(.165, -.085, .062), .068, kopfP(.215, -.09, .058), .062, .035, 3, 0, .7), K(kopfP(.12, .045, .072), .03, kopfP(.16, .035, .078), .028, .04, 3, 0), K(kopfP(.2, -.008, .078), .018, kopfP(.33, -.005, .056), .012, .03, 3, 0), // Ganasche, Augenbogen, Jochleiste
  K(kopfP(.585, .018, .038), .026, kopfP(.625, .008, .034), .022, .025, 3, 0), K(kopfP(.05, .035, .05), .03, kopfP(.02, .03, .05), .026, .04, 3, 0), // Nüster, Schläfe
];
/** Rillen in der Seitenansicht: von, bis, Breite, Tiefe. Dieselben Linien zeichnet das Fell als Muskelschatten nach. */
const RILLEN: [number, number, number, number, number, number][] = [
  [.29, 1.46, .345, .98, .045, .009], [.55, 1.5, .74, 1.14, .045, .008], [.56, 1.06, .47, .98, .035, .004], [-.34, 1.2, -.4, .95, .07, .005], [-.69, 1.42, -.73, .96, .045, .006], [-.42, 1.26, -.54, 1.02, .08, .003],
  [.56, 1.24, .9, 1.68, .034, .008], [-.67, .745, -.75, .64, .022, .006], [.462, .43, .456, .22, .009, .006], [-.783, .43, -.765, .22, .01, .006],
];

type RohrTeil = [Rohr, number, number];
/** Grundform des ganzen Pferds. Gerechnet wird nur die Seite mit z über 0, die andere ist ihr Spiegelbild. */
class PferdForm extends Koerper {
  /** Wie tief die Rillen ins Netz gehen. Grobe Netze lassen sie weg, dort zeichnet sie nur das Fell. */
  relief = 1; private alleR: RohrTeil[]; private wahlR: RohrTeil[]; private wahlK: Kegel[];
  constructor(public rohre: Rohr[], muskeln: Kegel[]) { super(muskeln); this.wahlR = this.alleR = rohre.map(r => [r, 0, r.n - 1]); this.wahlK = muskeln; }
  override d(x: number, y: number, z: number): number {
    z = Math.abs(z); let d = 9; for (const [t, a, b] of this.wahlR) { const e = t.d(x, y, z, a, b), h = Math.max(0, t.k - Math.abs(d - e)); d = Math.min(d, e) - h * h / (4 * t.k); }
    for (const t of this.wahlK) { const e = abstandTeil(t, x, y, z), h = Math.max(0, t.k - Math.abs(d - e)); d = Math.min(d, e) - h * h / (4 * t.k); }
    if (d < .08 && d > -.08) for (const [ax, ay, bx, by, b, t] of RILLEN) { const dx = bx - ax, dy = by - ay, h = klemm(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0, 1), ex = x - ax - dx * h, ey = y - ay - dy * h, q = (ex * ex + ey * ey) / (b * b); if (q < 5) d += t * Math.exp(-q) * (1 - (2 * h - 1) ** 4) * this.relief; }
    if (x > 1.02 && d < .05 && d > -.05) { const s = (x - KOPF_A[0]) * KOPF_D[0] + (y - KOPF_A[1]) * KOPF_D[1] - .152, h = -(x - KOPF_A[0]) * KOPF_D[1] + (y - KOPF_A[1]) * KOPF_D[0] - .03, q = (s * s + h * h) / .0011; if (q < 5 && z > .03) d += .013 * Math.exp(-q); } return d;   // Augenhöhle
  }
  override gewicht(x: number, y: number, z: number, s = 28): Gewicht {
    const m = new Map<number, number>(), az = Math.abs(z), l: [number, Gewicht][] = this.rohre.map(r => [r.d(x, y, az), r.gewicht(x, y)] as [number, Gewicht]); for (const t of this.teile) l.push([abstandTeil(t, x, y, az), [[t.bein, 1]]]); const k = Math.min(...l.map(q => q[0]));
    for (const [d, g] of l) { const w = Math.exp(-(d - k) * s); if (w > .01) for (const [b, v] of g) m.set(b, Math.max(m.get(b) || 0, w * v)); }
    // Halsansatz: Rumpf und Hals gehen allein nach der Lage entlang der Halsachse ineinander über, und das über eine lange Strecke, damit beim Grasen keine Falte entsteht
    if (x > .2 && y > 1 && m.has(0) && x - y < .1) { const u = (x - .46) * .66 + (y - 1.36) * .75, a = m.get(0)! + (m.get(1) || 0), h = glatt(.03 - .16 * glatt(.05, .25, (x - .46) * .75 - (y - 1.36) * .66), .31, u); m.set(0, a * (1 - h)); m.set(1, a * h); }
    const w = [...m].sort((a, b) => b[1] - a[1]).slice(0, 4), q = w.reduce((a, b) => a + b[1], 0); return w.map(([b, v]) => [z < 0 ? GEGEN[b] : b, v / q]);
  }
  /** Netz auf einem Raster, das an Kopf, Gelenken und Hufen enger wird. mass 1 ist normal, größer ist gröber. */
  raster(mass: number): { p: number[]; n: number[]; i: number[] } {
    this.relief = klemm(1.5 - mass, .15, .8);
    const achse = (a: number, b: number, weite: (v: number) => number) => { const l = [a]; while (l[l.length - 1] < b) l.push(l[l.length - 1] + weite(l[l.length - 1]) * mass); return l; }, eng = (v: number, a: number, b: number, r = .06) => glatt(a - r, a, v) * glatt(b + r, b, v);
    const X = achse(-1.04, 1.52, v => .05 - .02 * Math.max(eng(v, -.84, -.64), eng(v, .4, .56), 1.15 * eng(v, .98, 1.6))), Y = achse(-.02, 2.16, v => .05 - .02 * Math.max(eng(v, 0, .2), .8 * eng(v, .44, .64), 1.1 * eng(v, 1.5, 1.95))), h0 = .03 * mass, Z = [-h0 / 2, ...achse(h0 / 2, .4, v => v > .2 ? .046 : .029)];
    const nx = X.length, ny = Y.length, nz = Z.length, v = new Float32Array(nx * ny * nz).fill(1), id = (i: number, j: number, k: number) => (k * ny + j) * nx + i, G = 4, wahl = new Map<number, [RohrTeil[], Kegel[]]>(), wid = (i: number, j: number, k: number) => ((k / G | 0) * 200 + (j / G | 0)) * 200 + (i / G | 0);
    for (let k = 1; k < nz; k += G) for (let j = 0; j < ny; j += G) for (let i = 0; i < nx; i += G) {
      const i1 = Math.min(nx - 1, i + G), j1 = Math.min(ny - 1, j + G), k1 = Math.min(nz - 1, k + G), mx = (X[i] + X[i1]) / 2, my = (Y[j] + Y[j1]) / 2, mz = (Z[k] + Z[k1]) / 2, h = Math.hypot(X[i1] - X[i], Y[j1] - Y[j], Z[k1] - Z[k]) / 2 + .02 * mass, weit = h * 2 + .16;
      const r = this.rohre.map(t => [t, ...t.nah(mx, my, weit)] as RohrTeil).filter(([t, a, b]) => b > a && t.d(mx, my, mz, a, b) < weit), q = this.teile.filter(t => abstandTeil(t, mx, my, mz) < weit); if (!r.length && !q.length) continue;
      this.wahlR = r; this.wahlK = q; const m = this.d(mx, my, mz); if (Math.abs(m) > h * 2.2 + .08) { if (m < 0) for (let c = k; c < k1 + +(k1 === nz - 1); c++) for (let b = j; b < j1 + +(j1 === ny - 1); b++) for (let a = i; a < i1 + +(i1 === nx - 1); a++) v[id(a, b, c)] = -1; continue; }
      wahl.set(wid(i, j, k - 1), [r, q]); for (let c = k; c < Math.min(nz, k + G); c++) for (let b = j; b < Math.min(ny, j + G); b++) for (let a = i; a < Math.min(nx, i + G); a++) v[id(a, b, c)] = this.d(X[a], Y[b], Z[c]);
    }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) v[id(i, j, 0)] = v[id(i, j, 1)];
    const p: number[] = [], n: number[] = [], idx: number[] = [], nr = new Int32Array(nx * ny * nz).fill(-1), E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], c8 = new Float64Array(8);
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      let innen = 0; for (let q = 0; q < 8; q++) { c8[q] = v[id(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; if (c8[q] < 0) innen++; } if (!innen || innen === 8) continue; let sx = 0, sy = 0, sz = 0, c = 0;
      for (const [a, b] of E) { if (c8[a] < 0 === c8[b] < 0) continue; const t = c8[a] / (c8[a] - c8[b]); sx += (a & 1) + ((b & 1) - (a & 1)) * t; sy += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; sz += (a >> 2) + ((b >> 2) - (a >> 2)) * t; c++; }
      let x = X[i] + (X[i + 1] - X[i]) * sx / c, y = Y[j] + (Y[j + 1] - Y[j]) * sy / c, z = k ? Z[k] + (Z[k + 1] - Z[k]) * sz / c : 0; const w = wahl.get(wid(i, j, Math.max(0, k - 1))); this.wahlR = w ? w[0] : this.alleR; this.wahlK = w ? w[1] : this.teile;
      for (let r = 0; r < 3; r++) { const d = this.d(x, y, z), m = this.n(x, y, z, .006); x -= m[0] * d * .85; y -= m[1] * d * .85; if (k) z = Math.max(.002, z - m[2] * d * .85); }
      nr[id(i, j, k)] = p.length / 3; const m = this.n(x, y, z, .012 * mass); if (!k) { m[2] = 0; } p.push(x, y, z); n.push(...normV(m));
    }
    this.wahlR = this.alleR; this.wahlK = this.teile; this.relief = 1; const vier = (a: number, b: number, c: number, d: number, um: boolean) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (um) idx.push(a, c, b, a, d, c); else idx.push(a, b, c, a, c, d); };
    for (let k = 0; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const s = v[id(i, j, k)] < 0; if (k) { if (s !== v[id(i + 1, j, k)] < 0) vier(nr[id(i, j - 1, k - 1)], nr[id(i, j, k - 1)], nr[id(i, j, k)], nr[id(i, j - 1, k)], !s); if (s !== v[id(i, j + 1, k)] < 0) vier(nr[id(i - 1, j, k - 1)], nr[id(i - 1, j, k)], nr[id(i, j, k)], nr[id(i, j, k - 1)], !s); if (s !== v[id(i, j, k + 1)] < 0) vier(nr[id(i - 1, j - 1, k)], nr[id(i, j - 1, k)], nr[id(i, j, k)], nr[id(i - 1, j, k)], !s); } }
    // Andere Seite: Punkte auf der Mittelebene werden geteilt, alle anderen gespiegelt.
    const m = p.length / 3, gegen = new Int32Array(m); for (let i = 0; i < m; i++) { if (p[i * 3 + 2] === 0) gegen[i] = i; else { gegen[i] = p.length / 3; p.push(p[i * 3], p[i * 3 + 1], -p[i * 3 + 2]); n.push(n[i * 3], n[i * 3 + 1], -n[i * 3 + 2]); } } const e = idx.length; for (let i = 0; i < e; i += 3) idx.push(gegen[idx[i]], gegen[idx[i + 2]], gegen[idx[i + 1]]);
    return { p, n, i: idx };
  }
}
const pferdForm = new PferdForm([RUMPF, HALS, KOPF, BEIN_V, BEIN_H], MUSKELN);

// ---------------------------------------------------------------- Netze: gemeinsame Helfer (auch für Menschen)

/** Zonen im Haut-Attribut: siehe 2b3-haar.ts */
interface HautNetz { p: number[]; n: number[]; art: number[]; si: number[]; sw: number[]; i: number[] }
const hautNetz = (): HautNetz => ({ p: [], n: [], art: [], si: [], sw: [], i: [] });
function hautPunkt(h: HautNetz, p: V3, n: V3, zone: number, hell: number, w: [number, number][]) { h.p.push(...p); h.n.push(...n); h.art.push(zone, hell); for (let i = 0; i < 4; i++) { h.si.push(w[i]?.[0] || 0); h.sw.push(w[i]?.[1] || 0); } return h.p.length / 3 - 1; }
/** Band aus Querschnitten: jede Reihe hat gleich viele Punkte. */
function hautBand(h: HautNetz, reihen: { p: V3; n: V3 }[][], zone: number, hell: (i: number, j: number) => number, w: (p: V3) => [number, number][], zu = false) {
  const ids = reihen.map((r, i) => r.map((q, j) => hautPunkt(h, q.p, q.n, zone, hell(i, j), w(q.p)))); for (let i = 0; i < ids.length - 1; i++) for (let j = 0; j < ids[i].length - (zu ? 0 : 1); j++) { const k = (j + 1) % ids[i].length; h.i.push(ids[i][j], ids[i + 1][j], ids[i + 1][k], ids[i][j], ids[i + 1][k], ids[i][k]); }
}
function hautGeo(h: HautNetz): THREE.BufferGeometry { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(h.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(h.n, 3)); g.setAttribute('art', new THREE.Float32BufferAttribute(h.art, 2)); g.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(h.si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(h.sw, 4)); g.setIndex(h.i); return g; }
const gewichtP = (p: V3) => pferdForm.gewicht(...p);
const plusV = (a: V3, b: V3, f = 1): V3 => [a[0] + b[0] * f, a[1] + b[1] * f, a[2] + b[2] * f];
const normV = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
/** Einfaches Rohr um einen Kegel, an beiden Enden geschlossen. */
function kegelRohr(h: HautNetz, t: Kegel, n: number, zone: number, w: (p: V3) => [number, number][]) {
  const a = new THREE.Vector3(...t.a), b = new THREE.Vector3(...t.b), r = b.clone().sub(a), l = r.length(); if (l < 1e-4) r.set(0, 1, 0); r.normalize(); const s = new THREE.Vector3().crossVectors(r, Math.abs(r.y) > .9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0)).normalize(), o = new THREE.Vector3().crossVectors(s, r), mz = (t.a[2] + t.b[2]) / 2;
  hautBand(h, ([[-t.ra * .85, t.ra * .3], [-t.ra * .25, t.ra * .97], [l + t.rb * .25, t.rb * .97], [l + t.rb * .85, t.rb * .3]]).map(([v, q]) => Array.from({ length: n }, (_, j) => { const e = -j / n * Math.PI * 2, c = s.clone().multiplyScalar(Math.cos(e)).addScaledVector(o, Math.sin(e)), p = a.clone().addScaledVector(r, v).addScaledVector(c, q); return { p: [p.x, p.y, mz + (p.z - mz) * t.flach] as V3, n: [c.x, c.y, c.z] as V3 }; })), zone, () => 1, w, true);
}
/** Durchgehender Schlauch durch Ringe [Mitte, Halbmesser x, Halbmesser z]. */
function schlauch(h: HautNetz, ringe: [V3, number, number?][], n: number, zone: number, w: (p: V3) => [number, number][]) { hautBand(h, ringe.map(([m, a, b = a]) => Array.from({ length: n }, (_, j) => { const e = j / n * Math.PI * 2, c = Math.cos(e), s = Math.sin(e); return { p: [m[0] + c * a, m[1], m[2] + s * b] as V3, n: normV([c, .05, s]) }; })), zone, () => 1, w, true); }

// ---------------------------------------------------------------- Körper der Grundform mit Gesicht, Ohren und Hufen

/** Netzdichte: 0 einfach, 1 normal, 2 für nahe Bilder, 3 für weit weg. */
type Detail = 0 | 1 | 2 | 3;
/** Riemen, der auf der Oberfläche liegt: Punkte werden auf das Pferd geschoben. */
function riemen(h: Teil, form: Koerper, w: (p: V3) => Gewicht, pkt: V3[], b: number, zone: number, plus = .008, fein = 5) {
  const P3 = new THREE.CatmullRomCurve3(pkt.map(p => new THREE.Vector3(...p))).getPoints((pkt.length - 1) * fein).map(v => form.auf([v.x, v.y, v.z], plus));
  bahn(h, P3.map((p, i) => { const a = P3[Math.max(0, i - 1)], c = P3[Math.min(P3.length - 1, i + 1)], t = normV([c[0] - a[0], c[1] - a[1], c[2] - a[2]]), n = form.n(...p), s = normV([t[1] * n[2] - t[2] * n[1], t[2] * n[0] - t[0] * n[2], t[0] * n[1] - t[1] * n[0]]), g = w(p); return [{ p: plusV(plusV(p, s, -b), n, -.006), n: normV(plusV(n, s, -.8)), w: g }, { p: plusV(p, s, -b * .7), n, w: g }, { p: plusV(p, s, b * .7), n, w: g }, { p: plusV(plusV(p, s, b), n, -.006), n: normV(plusV(n, s, .8)), w: g }]; }), zone);
}
/** Auge in der Grundform: Mitte, Halbmesser, Achse vom inneren zum äußeren Winkel, oben, nach außen. Der Shader rechnet mit denselben Zahlen. */
const AUGE_M = kopfP(.152, .032, .0695), AUGE_RP = .0405, AUGE_A: V3 = normV([.84, -.476, -.24]), AUGE_N: V3 = normV([.158, -.215, .98]), AUGE_O: V3 = normV([AUGE_N[1] * AUGE_A[2] - AUGE_N[2] * AUGE_A[1], AUGE_N[2] * AUGE_A[0] - AUGE_N[0] * AUGE_A[2], AUGE_N[0] * AUGE_A[1] - AUGE_N[1] * AUGE_A[0]]);
/** Nüster in Kopfmaßen (s, h, z). */
const NUESTER = kopfP(.592, .02, .05);
function kopfTeile(h: Teil, d: Detail) {
  const fein = d === 2, k3: Gewicht = [[3, 1]];
  for (const s of [1, -1]) {
    const seite = (v: V3): V3 => [v[0], v[1], v[2] * s], spieg = (r: BahnPunkt[][]) => s > 0 ? r : r.map(q => [...q].reverse());
    // Ohr: spitze Tüte, vorn offen, Spitze leicht nach innen
    const n = fein ? 12 : d ? 9 : 6, m = fein ? 9 : d ? 6 : 3, fuss: V3 = [1.0, 2.035, .054]; bahn(h, spieg(Array.from({ length: m + 2 }, (_, i) => { const t = Math.max(0, i - 1) / m, tief = i ? 0 : .034, b = tief ? .03 : t > .99 ? .001 : .039 * Math.pow(Math.sin(Math.min(1, t * .86 + .2) * Math.PI), .75), c: V3 = [fuss[0] + .012 * t + .03 * t * t, fuss[1] - tief + .158 * t, fuss[2] + .034 * Math.sin(t * 2.3) - .008 * t * t]; return Array.from({ length: n + 1 }, (_, j): BahnPunkt => { const a = .5 + (j / n) * (Math.PI * 2 - 1), oeffnet = glatt(0, .25, t), r = b * (1 - .25 * glatt(.5, 1, t)), q: V3 = [Math.cos(a) * r * misch(1, .72, oeffnet), 0, Math.sin(a) * r]; return { p: seite(plusV(c, [q[0] * .8 + q[2] * .55, 0, q[2] * .8 - q[0] * .55])), n: seite(normV([Math.cos(a) * .8 + Math.sin(a) * .55, .1, Math.sin(a) * .8 - Math.cos(a) * .55])), w: [[s > 0 ? 21 : 22, 1]], z: { gr: 1, u: j / n, t } }; }); })), 18);
    // Auge und Lider
    const au = (e: number, w: number, r: number): { p: V3; n: V3 } => { const ce = Math.cos(e), se = Math.sin(e), v: V3 = [0, 1, 2].map(k => AUGE_A[k] * ce + (AUGE_N[k] * Math.cos(w) + AUGE_O[k] * Math.sin(w)) * se) as V3; return { p: seite(plusV(AUGE_M, v, r)), n: seite(v) }; };
    const en = fein ? 16 : d ? 10 : 6, em = fein ? 10 : d ? 6 : 4; bahn(h, spieg(Array.from({ length: em + 1 }, (_, i) => Array.from({ length: en + 1 }, (_, j): BahnPunkt => ({ ...au(j / en * Math.PI, misch(1.5, -1.5, i / em), AUGE_RP), w: k3, z: { gr: 2 } })))), 3);
    const ober = (e: number) => .84 * Math.pow(Math.sin(e), .55) * (1 + .1 * Math.cos(e)) + .02, unter = (e: number) => -.6 * Math.pow(Math.sin(e), .7) - .02, zu = (e: number) => ober(e) - unter(e) * .8, ln = fein ? 14 : d ? 9 : 6, lm = fein ? 5 : d ? 3 : 2, e0 = (j: number) => misch(.04, Math.PI - .04, j / ln), wulst = (t: number) => AUGE_RP * (1.05 + .05 * Math.sin(t * Math.PI));
    bahn(h, spieg([...Array.from({ length: lm + 1 }, (_, i) => Array.from({ length: ln + 1 }, (_, j): BahnPunkt => { const e = e0(j), t = i / lm; return { ...au(e, misch(1.75, ober(e), t), wulst(t)), w: k3, z: { gr: 2, lid: zu(e) * t * t, t } }; })), Array.from({ length: ln + 1 }, (_, j): BahnPunkt => { const e = e0(j); return { ...au(e, ober(e) + .1, AUGE_RP * .98), w: k3, z: { gr: 2, lid: zu(e), t: 1 }, hell: .5 }; })]), 11);
    bahn(h, spieg([Array.from({ length: ln + 1 }, (_, j): BahnPunkt => { const e = e0(j); return { ...au(e, unter(e) - .1, AUGE_RP * .98), w: k3, z: { gr: 2, t: 1 }, hell: .5 }; }), ...Array.from({ length: Math.max(2, lm) + 1 }, (_, i) => Array.from({ length: ln + 1 }, (_, j): BahnPunkt => { const e = e0(j), t = i / Math.max(2, lm); return { ...au(e, misch(unter(e), -1.6, t), wulst(1 - t) * .985), w: k3, z: { gr: 2, t: 1 - t } }; }))]), 11);
    if (d) bahn(h, spieg([0, 1].map(k => Array.from({ length: ln + 1 }, (_, j): BahnPunkt => { const e = e0(j), q = au(e, ober(e) - k * .16, AUGE_RP * (1.1 + k * .36 * Math.sin(e))); return { p: plusV(q.p, seite([.004 * k, .004 * k, 0])), n: q.n, w: k3, z: { gr: 2, lid: zu(e), u: j / ln, t: k } }; }))), 15);
  }
  // Unterkiefer mit Kinn und Unterlippe: eigenes Stück, das sich um Knochen 23 dreht
  const kf: Gewicht = [[23, 1]], kn = fein ? 14 : d ? 10 : 6, st = [[.36, .09, .032], [.42, .088, .036], [.475, .083, .0405], [.52, .082, .0435], [.565, .086, .0445], [.6, .085, .044], [.632, .074, .039], [.65, .06, .028], [.657, .049, .012]].filter((_, i) => d || i % 2 === 0), dek = (s: number) => .026 - .022 * glatt(.53, .47, s) + (fein ? .008 : -.007) * glatt(.59, .65, s), gaum = (s: number) => pferdKurve([[.44, .1], [.48, .076], [.51, .054], [.56, .047], [.605, fein ? .047 : .042], [.645, fein ? .05 : .032]], s);
  bahn(h, st.map(([s, u, b]) => Array.from({ length: kn }, (_, j): BahnPunkt => { const a = j / kn * Math.PI * 2, c = Math.cos(a), o = dek(s), m = (u + o) / 2, r = (u - o) / 2, ho = Math.sign(c) * Math.pow(Math.abs(c), c > 0 ? .5 : .85); return { p: kopfP(s, -m + ho * r, -Math.sin(a) * b), n: normV(plusV(plusV([0, 0, -Math.sin(a) * 1.4], [-KOPF_D[1], KOPF_D[0], 0], Math.min(c, 0) - .15), [KOPF_D[0], KOPF_D[1], 0], s > .62 ? .5 : 0)), w: kf, hell: s > .655 ? .5 : s < .53 && c > .2 ? .3 : c > .2 ? .55 : 1 }; })), 0, 1, true);
  const innen = (oben: boolean) => bahn(h, [.45, .49, .53, .57, .61, .645].map(s => { const b = s > .63 ? .017 : oben ? .026 : .031; return (oben ? [1, 0, -1] : [-1, 0, 1]).map((k): BahnPunkt => ({ p: kopfP(s, oben ? -gaum(s) + .003 + .01 * k * k : -.027 + .007 * (1 - k * k), k * b), n: normV([KOPF_D[1] * (oben ? 1 : -1), -KOPF_D[0] * (oben ? 1 : -1), 0].map(v => -v) as V3), w: oben ? k3 : kf, hell: s > .6 ? 1.2 : misch(.35, 1, (s - .44) / .17) })); }), 13);
  innen(true); innen(false);
  // Maulwinkel und Rachen: Haut zwischen Oberkopf und Unterkiefer, die sich beim Öffnen spannt
  for (const s of [1, -1]) { const l = [0, .5, 1].map(k => [.45, .485, .515, .54].map((q, i): BahnPunkt => { const b = [.034, .04, .042, .042][i], p = kopfP(q, -.03 - .016 * (1 - i / 3), s * b); return { p, n: [0, 0, s], w: k ? k < 1 ? [[3, .5], [23, .5]] : kf : k3, hell: .5 }; })); bahn(h, s > 0 ? l : l.map(r => r.reverse()), 0); }
  bahn(h, [0, .5, 1].map(k => [-1, 0, 1].map((j): BahnPunkt => ({ p: kopfP(.47, -.05, j * .034), n: [KOPF_D[0], KOPF_D[1], 0], w: k ? k < 1 ? [[3, .5], [23, .5]] : kf : k3, hell: .3 }))), 13);
  // Zunge und dunkler Schlund, damit man durch das offene Maul nicht hindurchsieht
  if (d) { const zl = [.43, .47, .51, .55, .585, .605], hoch = [.034, .038, .034, .024, .012, 0]; bahn(h, zl.map((s, i) => [1, .55, 0, -.55, -1].map((k): BahnPunkt => ({ p: kopfP(s, -.028 + hoch[i] * Math.sqrt(1 - k * k), k * (i > 3 ? .017 : .024)), n: normV([-KOPF_D[1] * (1 - k * k), KOPF_D[0] * (1 - k * k), k]), w: kf, hell: misch(.45, 1.05, i / 5) }))), 13);
    for (const s of [1, -1]) { const l = [[-.04, -.076], [-.04, .012]].map(([a, b], u) => [a, b].map(v => [.43, .5, .57].map((q, i): BahnPunkt => ({ p: kopfP(q, v * (i > 1 && v === b ? .8 : 1), s * .002), n: [0, 0, s], w: u ? kf : k3, hell: .2 })))); for (const [u, q] of l.entries()) bahn(h, (s > 0) === !u ? q : q.map(r => r.reverse()), 13); } }
  const zahn = (oben: boolean) => { const m = fein ? 10 : 6; bahn(h, [0, 1].map(k => Array.from({ length: m + 1 }, (_, j): BahnPunkt => { const a = (j / m - .5) * 3, p = kopfP(.598 + Math.cos(a) * .043, oben ? -.045 - .015 * k : -.031 + .013 * k, Math.sin(a) * .023); return { p, n: normV([Math.cos(a) * KOPF_D[0], Math.cos(a) * KOPF_D[1], Math.sin(a)]), w: oben ? k3 : kf, z: { u: j / m } }; })), 16); }; if (d) { zahn(true); zahn(false); }
}
function hufe(h: Teil, d: Detail) {
  const n = d === 2 ? 18 : d ? 12 : 7; for (const [x, v, b] of [[.519, 1, 9], [-.678, .97, 16]]) for (const s of [1, -1]) { const q: BahnPunkt[][] = [], w: Gewicht = [[s > 0 ? b : b === 9 ? 12 : 20, 1]], ring = (yv: number, yh: number, cx: number, rx: number, rz: number, ny: number) => q.push(Array.from({ length: n }, (_, j): BahnPunkt => { const a = -j / n * Math.PI * 2, c = Math.cos(a), si = Math.sin(a), hint = c < 0 ? 1 - .12 * c * c : 1; return { p: [x + cx + c * rx * v, misch(yh, yv, c * .5 + .5), (.155 + si * rz * hint) * s], n: ny < 0 ? [0, -1, 0] : normV([c, ny, si * s]), w }; })); ring(.1, .052, .0, .046, .041, .8); ring(.092, .044, .002, .056, .05, .3); if (d) ring(.05, .024, .017, .068, .058, .45); ring(0, 0, .03, .081, .066, .4); ring(0, 0, .03, .079, .064, -1); ring(0, 0, .03, .001, .001, -1); bahn(h, s > 0 ? q : q.map(r => [...r].reverse()), 2, 1, true); }
}
/** Ein fertiges Stück der Grundform, bereit zum Verformen. */
interface Kern { p: Float32Array; n: Float32Array; art: Float32Array; haar: Float32Array; si: Uint8Array; sw: Float32Array; i: Uint32Array; gr: Uint8Array; kopf: Float32Array; tn: Float32Array }
/** Mittlere Flächennormalen je Punkt. */
function flaechenN(p: ArrayLike<number>, idx: ArrayLike<number>): Float32Array {
  const n = new Float32Array(p.length); for (let i = 0; i < idx.length; i += 3) { const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3, x1 = p[b] - p[a], y1 = p[b + 1] - p[a + 1], z1 = p[b + 2] - p[a + 2], x2 = p[c] - p[a], y2 = p[c + 1] - p[a + 1], z2 = p[c + 2] - p[a + 2], x = y1 * z2 - z1 * y2, y = z1 * x2 - x1 * z2, z = x1 * y2 - y1 * x2; for (const v of [a, b, c]) { n[v] += x; n[v + 1] += y; n[v + 2] += z; } }
  for (let i = 0; i < n.length; i += 3) { const l = Math.sqrt(n[i] * n[i] + n[i + 1] * n[i + 1] + n[i + 2] * n[i + 2]) || 1; n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; } return n;
}
function kernAus(h: Teil): Kern { const m = h.p.length / 3, kopf = new Float32Array(m); for (let i = 0; i < m; i++) for (let k = 0; k < 4; k++) { const b = h.si[i * 4 + k]; if (b === 3 || b > 20) kopf[i] += h.sw[i * 4 + k]; } const p = new Float32Array(h.p), i = new Uint32Array(h.i); return { p, n: new Float32Array(h.n), art: new Float32Array(h.art), haar: new Float32Array(h.haar), si: new Uint8Array(h.si), sw: new Float32Array(h.sw), i, gr: new Uint8Array(h.gr), kopf, tn: flaechenN(p, i) }; }
/** Im groben Raster bekommt die Oberlippe eine spitze Ecke. Sie wird zum Mittel ihrer Nachbarn gezogen. */
function rundeMaul(m: { p: number[]; i: number[] }) {
  const vorn = (v: number) => (m.p[v * 3] - KOPF_A[0]) * KOPF_D[0] + (m.p[v * 3 + 1] - KOPF_A[1]) * KOPF_D[1] > .638, s = new Map<number, number[]>(); for (let i = 0; i < m.i.length; i += 3) for (let k = 0; k < 3; k++) { const v = m.i[i + k]; if (!vorn(v)) continue; const q = s.get(v) || [0, 0, 0, 0]; for (const o of [1, 2]) { const u = m.i[i + (k + o) % 3] * 3; q[0] += m.p[u]; q[1] += m.p[u + 1]; q[2] += m.p[u + 2]; q[3]++; } s.set(v, q); }
  for (const [v, q] of s) for (let k = 0; k < 3; k++) m.p[v * 3 + k] = misch(m.p[v * 3 + k], q[k] / q[3], .55);
}
const MASSE = [1.62, 1.12, .66], pferdKern = new Map<Detail, Kern>();
function koerperKern(d: Detail): Kern {
  let k = pferdKern.get(d); if (k) return k; const h = teil();
  if (d === 3) { // Weit weg: Rohre, die ineinander stecken. Dasselbe Netz wirft auch die Schatten der feineren Stufen.
    const rohr = (r: Rohr, n: number, ts: number[], s = 0, f = 1) => bahn(h, ts.map(t => Array.from({ length: n }, (_, j): BahnPunkt => { const q = r.huelle(t, j / n * Math.PI * 2, t === 0 || t === 1 ? .55 * f : f); if (r !== KOPF && Math.abs(pferdForm.d(...q.p)) < .1) { q.p = pferdForm.auf(q.p, 0); q.n = pferdForm.n(...q.p); } if (s < 0) { q.p[2] *= -1; q.n[2] *= -1; } return { ...q, w: gewichtP(q.p) }; })).map(r => s < 0 ? r.reverse() : r), 0, 1, true);
    rohr(RUMPF, 9, [0, .1, .24, .38, .54, .7, .84, 1], 0, 1.03); rohr(HALS, 8, [.02, .2, .4, .65, 1]); rohr(KOPF, 6, [0, .2, .36, .55, .8, 1], 0, 1.04); for (const s of [1, -1]) { rohr(BEIN_V, 5, [0, .1, .3, .44, .54, .72, .8, .92, 1], s, 1.08); rohr(BEIN_H, 5, [0, .1, .24, .37, .46, .56, .72, .81, .92, 1], s, 1.08); }
    const ohr = (s: number) => bahn(h, [0, .45, 1].map(t => [0, 1, 2].map((j): BahnPunkt => { const a = j / 3 * 6.283 * s, r = [.03, .034, .002][Math.round(t * 2)]; return { p: [1.0 + .04 * t + Math.cos(a) * r, 2.03 + .155 * t, s * (.054 + .02 * t) + Math.sin(a) * r], n: [Math.cos(a), 0, Math.sin(a)], w: [[s > 0 ? 21 : 22, 1]], z: { gr: 1 } }; })), 0, 1, true); ohr(1); ohr(-1); hufe(h, 0);
  } else { const m = pferdForm.raster(MASSE[d]); if (d < 2) rundeMaul(m); for (let i = 0; i < m.p.length; i += 3) { const p: V3 = [m.p[i], m.p[i + 1], m.p[i + 2]]; punktT(h, p, [m.n[i], m.n[i + 1], m.n[i + 2]], 0, 1, gewichtP(p)); } for (const v of m.i) h.i.push(v); kopfTeile(h, d); hufe(h, d); }
  k = kernAus(h); pferdKern.set(d, k); return k;
}
const zeugKern = new Map<string, Kern>();
/** Halfter und Sattelzeug auf der Grundform. */
function zeug(was: 'halfter' | 'sattel', d: Detail): Kern {
  const zl = d === 3 ? 0 : d, key = was + zl; let k = zeugKern.get(key); if (k) return k; const a = teil(), nur = (p: V3): Gewicht => p[0] > .98 ? [[3, 1]] : gewichtP(p), f = zl === 2 ? 5 : zl ? 3 : 2;
  const ring = (s: number, oben: number, unten: number, b: number): V3[] => Array.from({ length: 11 }, (_, i) => { const w = i / 10 * Math.PI * 2, c = Math.cos(w); return kopfP(s + (c < 0 ? .02 * c : 0), c > 0 ? c * oben : c * unten, Math.sin(w) * b); }), metall = (m: V3, r: number, s: number) => bahn(a, Array.from({ length: zl === 2 ? 11 : 7 }, (_, i, ) => { const w = i / (zl === 2 ? 10 : 6) * Math.PI * 2; return Array.from({ length: 5 }, (_, j): BahnPunkt => { const q = j / 4 * Math.PI * 2, n: V3 = [Math.sin(w) * Math.cos(q), Math.cos(w) * Math.cos(q), Math.sin(q) * s]; return { p: plusV(plusV(m, [Math.sin(w), Math.cos(w), 0], r), n, .0055), n, w: [[3, 1]] }; }); }), 7);
  if (was === 'halfter') { riemen(a, pferdForm, nur, ring(.385, .09, .12, .09), .014, 4, .008, f); for (const s of [1, -1]) { riemen(a, pferdForm, nur, [kopfP(.375, -.02, s * .08), kopfP(.28, -.03, s * .1), kopfP(.14, -.05, s * .12), kopfP(.04, -.02, s * .11), [.985, 2.045, s * .07]], .012, 4, .008, f); riemen(a, pferdForm, nur, [kopfP(.27, -.03, s * .1), kopfP(.26, -.12, s * .08), kopfP(.25, -.19, 0)], .012, 4, .008, f); metall(kopfP(.38, -.025, s * .083), .014, s); } riemen(a, pferdForm, nur, [[.985, 2.045, .07], [.965, 2.075, 0], [.985, 2.045, -.07]], .013, 4, .008, f); }
  else {
    const rumpf: Gewicht = [[0, 1]], RU = new PferdForm([RUMPF], [MUSKELN[0], MUSKELN[3], MUSKELN[5]]), dn = zl === 2 ? [10, 18] : zl ? [7, 12] : [5, 8];
    bahn(a, Array.from({ length: dn[0] + 1 }, (_, i) => { const x = .33 - i / dn[0] * .66; let p: V3 = [x, 1.7, 0]; p = RU.auf(p, .016); const l: BahnPunkt[] = [], r: BahnPunkt[] = [], halb = dn[1] / 2, tief = .56 * (1 - .12 * Math.abs(i / dn[0] * 2 - 1) ** 4), rand = i === 0 || i === dn[0]; for (let j = 0; j <= halb; j++) { const n = RU.n(...p, .015); if (j) { const g = normV(plusV([0, -1, 0], n, n[1])); let q = plusV(p, normV([0, g[1] - (j === 1 ? 0 : 0), g[2] + (j === 1 ? .9 : .1)]), tief / halb); q = RU.auf([x, q[1], q[2]], .016); p = [x, q[1], q[2]]; } const hell = rand || j === halb ? .1 : 1; l.push({ p, n, w: rumpf, hell }); if (j) r.unshift({ p: [p[0], p[1], -p[2]], n: [n[0], n[1], -n[2]], w: rumpf, hell }); } return [...r, ...l]; }), 6);
    // Sitz: tief in der Mitte, vorn der Zwiesel, hinten der Kranz. Eine Fläche, die an den Seiten bis unter das Sattelblatt läuft.
    const si = zl === 2 ? [16, 12] : zl ? [10, 8] : [7, 6], sitzH = (t: number) => pferdKurve([[0, .062], [.1, .088], [.24, .066], [.48, .04], [.7, .056], [.88, .098], [.97, .112], [1, .07]], t), sitzB = (t: number) => pferdKurve([[0, .03], [.1, .06], [.35, .092], [.7, .135], [.9, .145], [1, .1]], t); for (const unten of [0, 1]) bahn(a, Array.from({ length: si[0] + 1 }, (_, i) => { const t = i / si[0], x = .235 - t * .46, o = RU.auf([x, 1.7, 0], 0)[1]; return Array.from({ length: si[1] + 1 }, (_, j): BahnPunkt => { const w = j / si[1] * 2 - 1, z = w * (sitzB(t) + (unten ? .035 : .012 * (1 - Math.abs(w)))), q = RU.auf([x, o - Math.abs(z) * .25, z], .02), rund = 1 - Math.abs(w) ** 2.6, e: V3 = unten ? [q[0], q[1] + .012, q[2]] : [x, misch(q[1], o + sitzH(t), rund), z]; return { p: e, n: normV([.5 * (sitzH(Math.min(1, t + .04)) - sitzH(Math.max(0, t - .04))) / .0368 * rund, 1, w * 1.1 * Math.abs(w)]), w: rumpf, hell: unten ? .75 : 1.05 }; }); }), 5);
    const gurt = (i: number): V3 => { const w = Math.PI * .5 - i / 12 * Math.PI * 2; return [.24, 1.2 + Math.sin(w) * .45, Math.cos(w) * .36]; }; riemen(a, RU, () => rumpf, Array.from({ length: 13 }, (_, i) => gurt(i)), .03, 5, .02, zl === 2 ? 3 : 2);
    for (const s of [1, -1]) {
      riemen(a, RU, () => rumpf, [[.1, 1.44, s * .3], [.1, 1.3, s * .36], [.1, 1.12, s * .4], [.1, 1.05, s * .4]], .013, 5, .066, f); bahn(a, Array.from({ length: zl ? 13 : 9 }, (_, i) => { const w = i / (zl ? 12 : 8) * Math.PI * 2, m: V3 = [.1 + Math.sin(w) * .055, .99 + Math.cos(w) * .075 * (Math.cos(w) < 0 ? .8 : 1), s * .375]; return Array.from({ length: 5 }, (_, j): BahnPunkt => { const q = j / 5 * Math.PI * 2, n: V3 = [Math.sin(w) * Math.cos(q), Math.cos(w) * Math.cos(q), Math.sin(q)]; return { p: plusV(m, n, .009), n, w: rumpf }; }); }), 7, 1, true);
      const bl = zl ? [8, 6] : [4, 4]; bahn(a, Array.from({ length: bl[0] + 1 }, (_, i) => { const t = i / bl[0], y = 1.565 - t * .5, br = (.12 + .045 * Math.sin(t * Math.PI * .8)) * (i === bl[0] ? .62 : 1), mx = .03 + t * .07; return Array.from({ length: bl[1] + 1 }, (_, j): BahnPunkt => { const w = j / bl[1] * 2 - 1, p = RU.auf([mx + w * br, y, s * (.11 + t * .25)], .036 - Math.abs(w) ** 6 * .012 - (i === bl[0] ? .01 : 0)); return { p, n: RU.n(...p), w: rumpf, hell: Math.abs(w) > .99 ? .8 : 1 }; }); }), 5);
      riemen(a, pferdForm, nur, [kopfP(.47, -.01, s * .07), kopfP(.33, -.02, s * .09), kopfP(.15, -.055, s * .12), kopfP(.04, -.02, s * .11), [.985, 2.045, s * .06]], .01, 5, .012, f); metall(kopfP(.485, -.012, s * .066), .022, s);
    }
    riemen(a, pferdForm, nur, ring(.41, .085, .11, .08), .012, 5, .012, f); riemen(a, pferdForm, nur, [kopfP(.035, -.02, .11), kopfP(.04, .04, .1), kopfP(.045, .1, .05), kopfP(.045, .11, 0), kopfP(.045, .1, -.05), kopfP(.04, .04, -.1), kopfP(.035, -.02, -.11)], .012, 5, .013, f); riemen(a, pferdForm, nur, [[.985, 2.045, .07], [.965, 2.075, 0], [.985, 2.045, -.07]], .012, 5, .01, f);
  }
  k = kernAus(a); zeugKern.set(key, k); return k;
}

// ---------------------------------------------------------------- Vom Grundkörper zum einzelnen Pferd

/** Verformt ein Stück. Normalen drehen sich mit der Fläche mit. */
function verformt(k: Kern, D: Verformung, b: Koerperbau): { p: Float32Array; n: Float32Array } {
  const m = k.p.length, p = new Float32Array(m), O: V3[] = [PK[21][1], PK[22][1]]; for (let i = 0, j = 0; i < m; i += 3, j++) { let x = k.p[i], y = k.p[i + 1], z = k.p[i + 2]; const g = k.gr[j]; if (g === 1) { const o = O[z > 0 ? 0 : 1]; x = o[0] + (x - o[0]) * b.ohrBreit; y = o[1] + (y - o[1]) * b.ohr; z = o[2] + (z - o[2]) * b.ohrBreit; } else if (g === 2) { const s = z < 0 ? -1 : 1; x = AUGE_M[0] + (x - AUGE_M[0]) * b.auge; y = AUGE_M[1] + (y - AUGE_M[1]) * b.auge; z = AUGE_M[2] * s + (z - AUGE_M[2] * s) * b.auge; } const q = D(x, y, z, k.kopf[j]); p[i] = q[0]; p[i + 1] = q[1]; p[i + 2] = q[2]; }
  const t = flaechenN(p, k.i), n = new Float32Array(m); for (let i = 0; i < m; i++) n[i] = k.n[i] + t[i] - k.tn[i]; return { p, n };
}
/** Packt Stücke in schmale Felder: 40 Bytes je Punkt. */
function packe3(l: { p: ArrayLike<number>; n: ArrayLike<number>; ur: ArrayLike<number>; art: ArrayLike<number>; haar: ArrayLike<number>; si: ArrayLike<number>; sw: ArrayLike<number>; i: ArrayLike<number> }[]): THREE.BufferGeometry {
  const m = l.reduce((a, t) => a + t.p.length / 3, 0), z = l.reduce((a, t) => a + t.i.length, 0), p = new Float32Array(m * 3), n = new Int8Array(m * 4), ur = new Int16Array(m * 4), art = new Uint8Array(m * 4), haar = new Uint8Array(m * 4), si = new Uint8Array(m * 4), sw = new Uint8Array(m * 4), idx = m > 65535 ? new Uint32Array(z) : new Uint16Array(z), b = (v: number) => v < 0 ? 0 : v > 1 ? 255 : Math.round(v * 255); let o = 0, q = 0;
  for (const t of l) { const c = t.p.length / 3; p.set(t.p as number[], o * 3); for (let i = 0; i < c; i++) { const a = i * 3, d = i * 4, e = (o + i) * 4, x = t.n[a], y = t.n[a + 1], w = t.n[a + 2], h = 127 / (Math.sqrt(x * x + y * y + w * w) || 1); n[e] = x * h; n[e + 1] = y * h; n[e + 2] = w * h; for (let k = 0; k < 3; k++) ur[e + k] = klemm(t.ur[a + k] / 2.5, -1, 1) * 32767; art[e] = t.art[d]; art[e + 1] = b(t.art[d + 1] / 2); art[e + 2] = b(t.art[d + 2] / 2); art[e + 3] = b(t.art[d + 3]); haar[e] = b(t.haar[d]); haar[e + 1] = b(t.haar[d + 1]); haar[e + 2] = b(t.haar[d + 2]); haar[e + 3] = b(t.haar[d + 3] / 1.4); let rest = 255; for (let k = 3; k >= 0; k--) { si[e + k] = t.si[d + k]; const g = k ? Math.min(rest, Math.round(t.sw[d + k] * 255)) : rest; sw[e + k] = g; rest -= g; } } for (let i = 0; i < t.i.length; i++) idx[q++] = t.i[i] + o; o += c; }
  const g = new THREE.BufferGeometry(), A = (k: string, f: THREE.TypedArray, s: number, no = false) => g.setAttribute(k, new THREE.BufferAttribute(f, s, no)); A('position', p, 3); A('normal', n, 4, true); A('ur', ur, 4, true); A('art', art, 4); A('haar', haar, 4, true); A('skinIndex', si, 4); A('skinWeight', sw, 4, true); g.setIndex(new THREE.BufferAttribute(idx, 1)); return g;
}
interface PferdNetze { koerper: THREE.BufferGeometry; halfter: THREE.BufferGeometry; sattel: THREE.BufferGeometry; gelenk: V3[]; bau: Koerperbau; sitz: V3; auge: V3; nuester: V3; gebiss: V3; D: Verformung }
const pferdNetze = new Map<string, PferdNetze>(), pferdKenn3 = (b: PferdBild) => [b.rasse && RASSE_BAU[b.rasse] ? b.rasse : '', reifeVon(b), frisurVon(b)].join();
/** Netze für Rasse, Alter und Frisur in einer Dichte. Einmal gebaut, teilen sie sich alle Pferde dieser Art. */
function pferdNetz(d: Detail, bild: PferdBild): PferdNetze {
  const key = d + pferdKenn3(bild); let r = pferdNetze.get(key); if (r) { pferdNetze.delete(key); pferdNetze.set(key, r); return r; }
  const b = bauVon(bild), D = verformung(b), frisur = frisurVon(bild), flaum = (bild.fohlen || 0) > 2 ? 1 : 0, zwei = bild.rasse === 'Fjordpferd' && !flaum, stueck = (k: Kern) => ({ ...verformt(k, D, b), ur: k.p, art: k.art, haar: k.haar, si: k.si, sw: k.sw, i: k.i }), fern = [stueck(koerperKern(3)), haarTeil(3, b, frisur, D, flaum, zwei)], eigen = d === 3 ? fern : [stueck(koerperKern(d)), haarTeil(d, b, frisur, D, flaum, zwei)];
  const koerper = packe3(d === 3 ? fern : [...eigen, ...fern]), alle = eigen.reduce((a, t) => a + t.i.length, 0), ganz = koerper.index!.count; koerper.userData.schatten = [alle, d === 3 ? 0 : alle, d === 3 ? alle : ganz - alle]; koerper.setDrawRange(0, alle);
  const gelenk = PK.map((k, i) => D(...k[1], i === 3 || i > 20 ? 1 : 0)), sg = schweifGelenke(b, D); gelenk[0] = [...PK[0][1]]; gelenk[4] = sg[0]; gelenk[5] = sg[1]; gelenk[6] = sg[2]; const s = D(-.02, 1.527, 0, 0), au = D(...AUGE_M, 1), nu = D(...NUESTER, 1), bi = D(...kopfP(.485, -.012, .075), 1);
  r = { koerper, halfter: packe3([stueck(zeug('halfter', d))]), sattel: packe3([stueck(zeug('sattel', d))]), gelenk, bau: b, sitz: [s[0], s[1] + .085, 0], auge: au, nuester: nu, gebiss: [bi[0] - gelenk[3][0], bi[1] - gelenk[3][1], bi[2]], D }; pferdNetze.set(key, r);
  // Speicher begrenzen: das am längsten nicht gebrauchte Netz geht. Wer es noch zeigt, behält es im Hauptspeicher und lädt es neu.
  if (pferdNetze.size > 60) { const [k, alt] = pferdNetze.entries().next().value!; pferdNetze.delete(k); alt.koerper.dispose(); alt.halfter.dispose(); alt.sattel.dispose(); } return r;
}

// ---------------------------------------------------------------- Figur

/** Fohlen sind im Verhältnis kleiner, als die Spielregel sagt: neugeboren knapp zwei Drittel der späteren Höhe. groesse kommt aus gr(p). */
const fohlenHoehe = (b: PferdBild) => b.fohlen ? (1 - .36 * Math.min(1, b.fohlen / 6)) / Math.max(.4, 1 - .045 * b.fohlen) : 1;
class PferdFigur extends THREE.Group {
  knochen: THREE.Bone[] = []; stoffe = fellStoff(); koerper: THREE.SkinnedMesh; fein: Detail; halfter: THREE.SkinnedMesh; sattel: THREE.SkinnedMesh; sitz = new THREE.Group(); key = ''; private art = ''; private innen = new THREE.Group(); private netz!: PferdNetze;
  /** Lage der Gelenke in Ruhe, in Pferdemaßen vor PFERD_MASS. Reihenfolge wie PK. */
  gelenk: V3[] = PK.map(k => [...k[1]] as V3);
  /** Gesicht: lid 0 offen bis 1 zu, nuester 0 ruhig bis 1 weit. Das Maul öffnet Knochen 23, die Ohren sind Knochen 21 und 22. */
  miene = { lid: 0, nuester: 0 };
  /** Auslenkung des Langhaars gegen die Bewegung, in Pferdemaßen: x nach vorn, y nach oben, z zur linken Seite. */
  schwung = { x: 0, y: 0, z: 0 };
  /** Maulwinkel links, gemessen vom Knochen 3 aus. Hier greift der Zügel an, rechts mit umgekehrtem z. */
  gebiss: V3 = [.3, -.33, .07];
  constructor(public bild: PferdBild, d: Detail = 1) {
    super(); this.fein = d; this.add(this.innen); PK.forEach(([e]) => { const b = new THREE.Bone(); this.knochen.push(b); if (e >= 0) this.knochen[e].add(b); else this.innen.add(b); });
    const sk = new THREE.Skeleton(this.knochen, PK.map(() => new THREE.Matrix4())), leer = new THREE.BufferGeometry(), mach = () => { const m = new THREE.SkinnedMesh(leer, this.stoffe); (m as unknown as { teilt: boolean }).teilt = true; m.receiveShadow = true; m.frustumCulled = false; this.innen.add(m); m.bind(sk, new THREE.Matrix4()); return m; };
    this.koerper = mach(); this.koerper.castShadow = true; schattenAn(this.koerper); this.koerper.onBeforeRender = () => this.ausdruck(); this.halfter = mach(); this.sattel = mach(); this.sattel.visible = false; this.knochen[0].add(this.sitz); this.faerbe(bild);
  }
  /** Netze, Gelenke und Größe passend zu Rasse, Alter und Frisur. */
  private forme() {
    const n = this.netz = pferdNetz(this.fein, this.bild), u = this.stoffe.userData.u as FellWerte; this.koerper.geometry = n.koerper; this.halfter.geometry = n.halfter; this.sattel.geometry = n.sattel; const art = pferdKenn3(this.bild) + this.bild.groesse; if (art === this.art) return; this.art = art; this.gelenk = n.gelenk.map(g => [...g] as V3); this.gebiss = n.gebiss;
    this.gelenk.forEach((g, i) => { const e = PK[i][0], q = e < 0 ? [0, 0, 0] : this.gelenk[e]; this.knochen[i].position.set(g[0] - q[0], g[1] - q[1], g[2] - q[2]); this.koerper.skeleton.boneInverses[i].makeTranslation(-g[0], -g[1], -g[2]); }); this.sitz.position.set(n.sitz[0] - n.gelenk[0][0], n.sitz[1] - n.gelenk[0][1], 0);
    (u.uAuge.value as THREE.Vector3).set(...n.auge); const w = kopfWinkel(n.bau), c = Math.cos(w), s = Math.sin(w); (u.uAugeA.value as THREE.Vector3).set(AUGE_A[0] * c - AUGE_A[1] * s, AUGE_A[0] * s + AUGE_A[1] * c, AUGE_A[2]); this.innen.scale.setScalar(PFERD_MASS * (this.bild.groesse || 1) * fohlenHoehe(this.bild)); this.updateMatrixWorld(true);
  }
  private fleck: THREE.Mesh | null = null;
  /** Echter Schatten oder nur ein weicher Fleck am Boden. */
  schatten(an: boolean) { this.koerper.castShadow = an; if (!an && !this.fleck) { this.fleck = schattenFleck(1.5, .6); this.add(this.fleck); } if (this.fleck) this.fleck.visible = !an; }
  /** Wechselt die Netzdichte, Haltung und Farbe bleiben. */
  dichte(d: Detail) { if (d === this.fein) return; this.fein = d; this.forme(); }
  faerbe(b: PferdBild, dreck = 0, decke = '#f5f0e4') {
    const key = [b.fell, b.maehne, b.halfter, decke, Math.round(dreck * 8), JSON.stringify(b.zeichen), b.blesse, b.socken, pferdKenn3(b), b.groesse].join(); if (key === this.key) return; this.key = key; this.bild = b; this.forme(); const u = this.stoffe.userData.u as FellWerte, z = abzeichenVon(b), hell = (h: string) => { const c = farbe3(h); return c[0] * .3 + c[1] * .6 + c[2] * .1; }, creme = farbe3(b.fell), blass = hell(b.fell) > .5 && creme[0] - creme[2] > .16 && hell(b.maehne) > .25, reife = reifeVon(b);
    (u.uFell.value as THREE.Color).set(b.fell); (u.uMaehne.value as THREE.Color).set(b.maehne); for (const k of ['uFell', 'uMaehne']) { const c = u[k].value as THREE.Color, m = Math.max(c.r, c.g, c.b), g = c.r * .35 + c.g * .5 + c.b * .15, w = .2 + .2 * glatt(.15, .45, g); c.setRGB(misch(c.r, g * 1.12, w), misch(c.g, g, w), misch(c.b, g * .82, w)); if (m > .5) c.multiplyScalar((.5 + (m - .5) * .5) / m); } // Weißes Fell bleibt unter der Sonne zeichnend
    (u.uHalfter.value as THREE.Color).set(b.halfter); (u.uDecke.value as THREE.Color).set(decke); (u.uHaut.value as THREE.Color).set(blass ? '#b98a80' : '#3d3433'); (u.uIris.value as THREE.Color).set(blass ? '#7fa3bd' : hell(b.fell) < .04 ? '#4a2b16' : '#7a4a22'); (u.uBeine.value as THREE.Vector4).set(...(z.beine as [number, number, number, number])); u.uKopf.value = z.kopf; u.uMuster.value = z.muster; u.uPunkt.value = hell(b.maehne) < hell(b.fell) * .55 && z.muster !== 1 ? 1 : 0; u.uDreck.value = klemm(dreck, 0, 1); u.uSaat.value = [...(b.id || b.name || 'x')].reduce((a, c) => a + c.charCodeAt(0) * 1.7, 0) % 37;
    u.uGrau.value = reife === 'a2' ? 1 : reife === 'a1' ? .55 : 0; u.uFlaum.value = reife[0] === 'f' ? +reife[1] / 6 : 0;
  }
  /** Schweiß von 0 trocken bis 1 klatschnass: dunkle, glänzende Stellen an Hals, Schulter, Sattellage und Flanke. */
  schweiss(k: number) { (this.stoffe.userData.u as FellWerte).uSchweiss.value = klemm(k, 0, 1); }
  /** Punkt der Grundform auf dieses Pferd übertragen, in Pferdemaßen vor PFERD_MASS. */
  aufHaut(p: V3): V3 { const k = pferdForm.gewicht(...p).reduce((a, g) => a + (g[0] === 3 || g[0] > 20 ? g[1] : 0), 0); return this.netz.D(p[0], p[1], p[2], k); }
  /** Gibt Miene, Schwung und Lot des Haars an den Shader. */
  private ausdruck() {
    const u = this.stoffe.userData.u as FellWerte, k = this.knochen, a = k[0].rotation.z + this.rotation.z, b = a + k[1].rotation.z, c = b + k[2].rotation.z; u.uLid.value = klemm(this.miene.lid, 0, 1); u.uNuester.value = klemm(this.miene.nuester, 0, 1); (u.uSchwung.value as THREE.Vector3).set(this.schwung.x, this.schwung.y, this.schwung.z); (u.uLot.value as THREE.Vector4).set(a, b, c, c + k[3].rotation.z);
  }
  /** Stellt alle Knochen. phase zählt Schritte, zeit läuft immer weiter. */
  pose(o: Pose, zeit: number) { stellePferd(this, o, zeit); }
}
