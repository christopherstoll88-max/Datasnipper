// Klang ohne Tondateien. Oben rechnet die Werkstatt jeden Klang einmal, in Häppchen neben dem Bild her, unten spielt die Bühne sie ab.

type TonArt = keyof typeof Ton.PEGEL;
interface RittTon { gang: Gangart; phase: number; boden: Bodenart; tempo: number }
/** wald, wasser, dorf: 0 bis 1. min: Spielminuten seit Mitternacht. */
interface OrtTon { wetter: Wetter; jz: number; min: number; wald: number; wasser: number; dorf: number; drinnen: boolean; reitet: boolean; /** Nähe zur Wasserkante am Meer, 0 bis 1, und wie rau die See ist. Fehlt im Tal. */ meer?: number; see?: number }

namespace Ton {
  export const PEGEL = { schnauben: .4, wiehern: .2, absprung: .2, landung: .36, wasser: .55, fund: .42, hufeisen: .22, knopf: .16, verweigert: .42, glocke: .3, zug: .3, moewe: .16, robbe: .3, schaf: .16 };
  type Welle = Float32Array<ArrayBuffer>;
  const R = 24000, PI2 = Math.PI * 2, { sin, cos, exp, min, max, abs, floor, round, sqrt, PI } = Math, uhr = () => performance.now();
  type Bau = (...x: number[]) => void;
  let saat = 1; const z = (a = 0, b = 1) => { saat = Math.imul(saat, 1664525) + 1013904223 | 0; return a + (b - a) * (saat >>> 0) / 4294967296; }, zz = () => z(-1, 1), eins = (v: number) => klemm(+v || 0, 0, 1);
  const leer = (s: number): Welle => new Float32Array(s * R | 0);
  /** Rezepte stellen Aufträge zusammen, rechne() arbeitet sie ab und schließt mit fertig(). */
  type Auftrag = { n: number; f: (i: number) => void }; let plan: Auftrag[] = [], W = leer(0), spuren: Welle[] = [];
  const neu = (s: number) => { W = leer(s); }, block = (n: number, f: Auftrag['f']) => plan.push({ n, f });
  /** Addiert f(Sekunde, Anteil) ab t über d Sekunden. */
  const lauf = (t: number, d: number, f: (s: number, u: number) => number, w = W) => { const o = max(0, round(t * R)), n = min(w.length - o, round(d * R)); block(n, i => { w[o + i] += f(i / R, i / n); }); };

  /** Filter: t(ief), b(and), h(och). */
  class Sieb {
    g = 0; k = 1; a = 0; u = 0; v = 0; t = 0; b = 0; h = 0;
    stell(f: number, q: number) { const g = this.g = Math.tan(PI * min(f / R, .45)); this.k = 1 / q; this.a = 1 / (1 + g * (g + this.k)); return this; }
    nimm(x: number) { const { g, k, u, v } = this, b = this.a * (u + g * (x - v)), t = v + g * b; this.u = 2 * b - u; this.v = 2 * t - v; this.t = t; this.b = b * k; this.h = x - k * b - t; return this; }
  }
  const sieb = (f: number, q: number) => new Sieb().stell(f, q);
  /** Ausklingende Eigenschwingung, gleit hebt den Anfang an. */
  const modus: Bau = (t, f, ab, p, gleit = 0, an = .0006) => { let ph = 0, e = p, g = gleit; const d = exp(-1 / ab / R), gd = exp(-2.2 / ab / R); lauf(t, ab * 7, s => { const x = sin(ph) * e * min(1, s / an); ph += PI2 * f * (1 + g) / R; e *= d; g *= gd; return x; }); };
  /** Gefilterter Rauschstoß, gleitet bis f2. */
  function stoss(t: number, art: 't' | 'b' | 'h', f: number, q: number, an: number, ab: number, p: number, f2 = f) { const y = sieb(f, q); lauf(t, an + ab * 7, s => { if (f2 !== f) y.stell(f2 + (f - f2) * exp(-s / ab), q); return y.nimm(zz())[art] * p * (s < an ? s / an : exp((an - s) / ab)); }); }
  /** Viele winzige Schläge. ab = 0: Luftblasen, ihr Ton steigt beim Platzen. */
  const korn: Bau = (t, n, breit, f0, f1, p, ab = .0016) => { for (let j = 0; j < n; j++) { const f = f0 * (f1 / f0) ** z(); modus(t + breit * z() ** 1.7, f, ab * z(.5, 2.2) || .006 + 6 / f, p * z(.15, 1) ** 2, ab ? 0 : -.26, ab ? .0002 : .0015); } };
  /** Pfeifton über Stützstellen. */
  function pfiff(t: number, d: number, f: number[], p: number, ober = .05, weich = .5, beb = (_: number) => 1) { let ph = 0; lauf(t, d, (s, u) => { const k = u * (f.length - 1), j = min(f.length - 2, k | 0); ph += PI2 * f[j] * (f[j + 1] / f[j]) ** (.5 - .5 * cos(PI * (k - j))) / R; return (sin(ph) + ober * sin(ph * 2) + ober * .4 * sin(ph * 3)) * p * sin(PI * u) ** weich * beb(s); }); }
  /** Gleichspannung heraus, Ränder weich, Spitze gleich p. */
  function rand(w: Welle, p = 1, aus = .04) { let v = 0, y = 0, m = 1e-6; const n = w.length; block(n, i => { const x = w[i]; y = .9883 * (y + x - v); v = x; w[i] = y * min(1, i / 9, (n - 1 - i) / aus / R); m = max(m, abs(w[i])); }); if (p) block(n, i => { w[i] *= p / m; }); }
  const fertig = (aus = .04, bis = 9) => { spuren = [W = W.subarray(0, bis * R | 0)]; rand(W, 1, aus); };
  /** Blendet das Ende über den Anfang. */
  function ring() { const w = W, x = R / 2, n = w.length - x; spuren = [w.subarray(0, n)]; rand(w, .9, 1e-9); block(x, i => { const u = i / x * PI / 2; w[i] = w[i] * sin(u) + w[n + i] * cos(u); }); }
  function rauschen(d: number, f: number, q: number, g: number, p: number, h = () => 1) { neu(d); const a = sieb(f, q), b = sieb(g, .5); lauf(0, d, () => { const x = zz(); return (a.nimm(x).b + b.nimm(x).b * p) * h(); }); }
  /** Weicher Zufall, h Wechsel je Sekunde. */
  const wander = (h: number) => { let a = z(), b = z(), t = 0; return () => { t += h / R; if (t >= 1) { t--; a = b; b = z(); } return a + (b - a) * (.5 - .5 * cos(PI * t)); }; };

  // Hufe
  type Grund = Bodenart | 'schnee';
  const LAUT: Record<Grund, number> = { gras: .66, erde: .74, kies: .72, pflaster: .92, holz: .74, wasser: .56, laub: .7, schnee: .5, sand: .6 };
  let hell = 1, tracht = 0; const M = (t: number, p: number, gl: number, ...l: number[][]) => { for (const [f, ab, q] of l) modus(t, f * hell * z(.98, 1.02), ab * z(.88, 1.12), q * p, gl, .001); };
  const HUF: Record<Grund, (v: number) => void> = {
    gras() { M(0, .8, .5, [142, .03, 1], [236, .022, .9], [372, .014, .6]); stoss(0, 'b', 520, .6, .005, .022, 1.3); stoss(.006, 'b', 3000, .6, .02, .05, .17); korn(.02, 18, .17, 2200, 6500, .1); },
    erde() { M(0, .9, .3, [178, .02, .9], [292, .016, .9], [505, .011, .85], [860, .007, .5]); stoss(0, 't', 1900, .7, .0012, .01, 1.1); korn(.012, 12, .09, 1500, 4200, .07); },
    kies() { M(0, .55, .3, [190, .02, 1], [340, .012, .6]); stoss(0, 'b', 3600, .5, .004, .035, .5); korn(0, 95, .2, 1900, 8200, .85, .0014); korn(.05, 14, .2, 1300, 4200, .4, .0024); },
    // Eisen auf Hartem: Zehe und Tracht treffen kurz nacheinander
    pflaster(v) { const s = v % 2 ? 1 : .84; for (const [t, p] of [[0, 1], [tracht, .42]]) { M(t, p, 0, [930 * s, .021, 1], [1480 * s, .015, .7], [2350 * s, .01, .5], [3900, .017, .17], [5650, .02, .1], [310, .016, .5]); stoss(t, 'h', 2600, .7, .0004, .0028, .7 * p); } },
    holz() { for (const [t, p] of [[0, 1], [tracht, .3]]) { M(t, p, .04, [168, .055, .8], [238, .05, .85], [362, .04, .85], [560, .026, .65], [930, .014, .45], [1450, .008, .25]); stoss(t, 't', 2200, .7, .0008, .005, .8 * p); } },
    wasser() { M(0, .4, .5, [150, .03, 1]); stoss(0, 'b', 2600, .45, .008, .06, 1.1, 900); stoss(.02, 'h', 3400, .7, .03, .085, .3); korn(.05, 26, .4, 560, 2240, .36, 0); korn(.1, 26, .4, 2200, 7000, .12); },
    laub(v) { M(0, .6, .4, [148, .026, 1], [255, .018, .9]); stoss(.002, 'b', 4600, .5, .012, .05, .42); for (let i = 0; i < 5; i++) korn(z(0, .2), 16, .04, 2300, 9000, z(.25, .7), .0009); if (v > 1) for (const t of [z(.02, .05), z(.06, .08)]) { stoss(t, 'h', 1500, .7, .0002, .0018, 1.3); modus(t, z(1500, 2300), .004, .8); } },
    // Dumpfer Tritt, dann rieselt es
    sand() { M(0, .75, .5, [118, .032, 1], [196, .02, .7]); stoss(0, 'b', 420, .6, .006, .03, 1.2); stoss(.012, 'b', 2400, .5, .02, .07, .16); korn(.03, 34, .22, 2600, 7600, .09, .0008); },
    schnee() { M(0, .7, .4, [120, .03, 1], [190, .02, .5]); stoss(0, 't', 480, .7, .006, .03, 1); for (let t = .01; t < .15; t += z(.003, .008)) stoss(t, 'b', 1500 + t * 4000, 1.1, .001, .0022, .5 * (1 - t / .19)); },
  };
  const knarz: Bau = (t0, p) => { const f = z(620, 980), d = z(.16, .26); for (let t = 0; t < d; t += z(.85, 1.15) / (95 + 600 * t / d * (1 - t / d))) { const u = sin(PI * t / d) * p * z(.6, 1); modus(t0 + t, f * (1 + .25 * t / d), .004, u); modus(t0 + t, f * 2.7, .002, .3 * u); } };
  const klirr: Bau = (t0, p) => { for (const t of [0, z(.03, .05), z(.08, .13)]) for (const [f, a, q] of [[3650, .03, 1], [5480, .022, .7], [7900, .014, .4]]) modus(t0 + t, f * z(.96, 1.04), a, p * q * z(.3, 1)); };

  // Pferd und Ereignisse
  /** Luftstoß, den die Nüstern zerhacken. */
  const luft: Bau = (t, d, p, flatter) => { const a = sieb(620, 1.1), b = sieb(1550, 1.3), c = sieb(3100, .9), un = wander(30); let ph = 0; lauf(t, d, (_, u) => { const x = zz(); ph = (ph + (46 - 24 * u) * (.85 + .3 * un()) / R) % 1; return (a.nimm(x).b * 1.1 + b.nimm(x).b + c.nimm(x).b * (.75 - .4 * u)) * p * min(1, u * 16) * (1 - u) ** 1.35 * (1 - flatter + flatter * 1.7 * exp(-ph * 3.2) * min(1, ph * 14)); }); };
  const mund = (f: number) => [[560, 260, .7], [1250, 330, 1], [2150, 420, .6], [3300, 600, .28]].reduce((s, [m, b, p]) => s + p / (1 + ((f - m) / b) ** 2), .03);

  // Ereignisse, Tiere, Dauergeräusche
  const REZEPT: Record<string, (...x: any[]) => void> = {
    musik, huf(b: Grund, v: number) { neu(b === 'wasser' ? .55 : .36); hell = z(.93, 1.07); tracht = z(.012, .022); HUF[b](v); },
    /** Erst ungleiche Stöße und das Kippen in den halben Ton machen aus der Sirene ein Pferd. */
    wiehern(v: number) {
      const d = 1.4 - v / 4, B = [430, 860, 1040, 960, 900, 740, 590, 440, 350].map(f => f * (1 - v * .09)), zit = wander(34), kipp = wander(6), rau = sieb(1500, .8), g = new Float32Array(18); let ph = 0, puls = .6, eile = 13, i = 0; neu(d + .1);
      lauf(0, d, (_, u) => {
        const k = u * (B.length - 1), j = min(B.length - 2, k | 0), tief = glatt(.12, .6, u); puls += eile / R; if (puls >= 1) { puls--; eile = (14.5 - 4.5 * u) * z(.78, 1.25); }
        const s = min(1, puls * 7) * (1 - puls) ** .8 * 1.35, f = misch(B[j], B[j + 1], k - j) * (1 + (s - .5) * (.07 + .17 * tief)) * (.965 + .07 * zit()), halb = klemm(kipp() * 2.6 - 1.3, 0, .8);
        if (!(i++ & 63)) for (let h = 0; h < 18; h++) { const q = (h + 1) / 2; g[h] = f * q < 9500 ? mund(f * q) / q ** .55 * (h % 2 ? 1 : halb) : 0; }
        ph += PI * f / R; let x = rau.nimm(zz()).b * (.5 + .9 * max(0, 1 - u * 8) + .7 * tief) * (.35 + s); for (let h = 0; h < 18; h++) if (g[h] > .006) x += g[h] * sin(ph * (h + 1) + h * h);
        return x * min(1, u * 14, (1 - u) * 5) * (1 - (.25 + .7 * tief) * max(0, 1 - s * 1.15)) * (1 - .4 * u);
      });
    },
    leder() { neu(.34); knarz(.01, 1); }, gebiss() { neu(.3); klirr(0, 1); }, atem() { neu(.4); luft(0, .34, 1, .12); }, schnauben(v: number) { neu(1.15); luft(0, [.85, .62, 1.05][v], 1, .82); },
    absprung() { neu(.55); stoss(.02, 'b', 900, .6, .06, .07, .8, 1700); stoss(.05, 'b', 480, .8, .07, .09, .9); knarz(0, .5); },
    landung() { neu(.6); modus(0, 92, .05, 1, .6, .003); modus(0, 215, .03, .6, .4, .002); stoss(0, 't', 900, .7, .003, .03, .8); luft(.05, .3, .55, .15); klirr(.05, .15); },
    wasser() { neu(1); stoss(0, 'b', 2300, .4, .012, .11, 1, 620); stoss(.05, 'h', 2800, .7, .06, .16, .35); korn(.06, 70, .7, 480, 2400, .32, 0); korn(.1, 130, .8, 2000, 8000, .24); },
    fund() { neu(1.7); [[71, 0], [72, .11], [74, .22], [79, .36], [67, .36]].forEach(([m, t], i) => zupfe(W, W, t, m, 1.25, i > 2 ? .9 : .7, 0)); blase(W, W, .28, [[.36, .62, 79, .3]]); fertig(.2); },
    hufeisen() { neu(1.3); for (const [t, p] of [[0, .4], [.075, 1]]) { for (const [f, a, q] of [[1310, .3, .5], [2090, .36, 1], [2104, .3, .5], [3420, .2, .6], [4730, .13, .4], [6350, .08, .3], [8200, .05, .2]]) modus(t, t ? f : f * .985, t ? a : a / 4, q * p); stoss(t, 'h', 4000, .7, .0003, .002, .5 * p); } fertig(.2); },
    knopf() { neu(.09); modus(0, 640, .011, 1, .12); modus(0, 1290, .006, .4); modus(0, 2500, .002, .2); },
    verweigert() { neu(1.5); luft(.01, .7, 1, .8); for (const t of [.7, 1]) { stoss(t, 'b', 900, .6, .05, .06, .8, 2100); korn(t, 40, .2, 1200, 4500, .28); modus(t + .17, 150, .025, .6, .4, .002); } },
    glocke() { neu(4.6); for (const [r, a, p] of [[.5, 2.2, .5], [1, 1.5, .55], [1.2, 1.15, .6], [1.5, .8, .22], [2, .8, 1], [2.52, .45, .22], [2.68, .4, .28], [3.01, .32, .25], [4.1, .2, .26], [5.4, .11, .16]]) for (const [k, q] of [[1, .7], [1.0017, .3]]) modus(0, 294 * r * k, a, p * q, 0, .002); stoss(0, 'b', 2400, .7, .001, .008, .35); fertig(.5); },

    amsel() { neu(3); let t = .02, f = z(1750, 2300); for (let n = 3 + z() * 3 | 0; n--;) { const d = z(.13, .34), a = f * z(.86, 1.18); pfiff(t, d, [a * z(.92, 1.02), a, a * z(.82, 1.16), a * z(.9, 1.05)], z(.7, 1), .05, .4); t += d + z(.015, .07); f = klemm(a * z(.86, 1.2), 1550, 2750); } for (let n = 3 + z() * 5 | 0; n--;) { const g = z(3600, 6600), d = z(.03, .065); pfiff(t, d, [g, g * z(.8, 1.3), g * z(.8, 1.2)], z(.1, .26)); t += d + z(.006, .03); } fertig(.02, t + .05); },
    meise(v: number) { neu(2.6); const h = [5900, 5300, 6300][v], l = h * .71, n = 4 + (v * 2 + 1) % 3, s = .3 + .04 * v; for (let i = 0; i < n; i++) { const t = .01 + i * s; pfiff(t, .085, [h * 1.02, h, h * .97], .7); pfiff(t + .125, .13, [l * 1.05, l, l * .985, l * .98], 1); } fertig(.02, n * s + .1); },
    zug() { neu(4.4); const y = sieb(1500, 1.2); for (const [a, d] of [[.02, .5], [.72, 1.5]]) { for (const [f, p] of [[466, 1], [587, .8], [698, .7], [932, .25]]) pfiff(a, d, [f * .93, f, f * 1.004, f, f * .95], p, .22, .22, s => .9 + .1 * sin(PI2 * 6.5 * s)); lauf(a, d, (_, u) => y.nimm(zz()).b * .9 * sin(PI * u) ** .3); } for (let i = 0; i < 4; i++) stoss(2.5 + i * .42, 't', 900, .8, .03, .1, 1.1 - i * .15, 300); fertig(.3); },
    kuckuck() { neu(7.4); for (let i = 0; i < 6; i++) { const t = .02 + i * 1.22; pfiff(t, .16, [640, 672, 660, 640], 1, .09); pfiff(t + .3, .27, [545, 536, 533, 522], .95, .09); } },
    fink(v: number) { neu(3); let t = .02; for (const [n, a, b, d, p] of [[5, 5900, 4100, .115, .6], [7, 5000, 3300, .092, .85], [6, 4100, 2500, .08, 1]]) for (let i = 0; i < n; i++, t += d) { const g = 1 - .02 * i; pfiff(t, d * .72, [a * g, a * g * .93, b * g * .9, b * g], p * z(.85, 1)); } pfiff(t, .1, v ? [2600, 4300, 3900] : [2500, 3600], .9); pfiff(t + .12, .2, [3700, 5200, 3300, 2500, 2300], 1); fertig(.02, t + .36); },
    kauz() { neu(4.7); pfiff(.02, .75, [760, 850, 860, 850, 770], .8, .1, .7); pfiff(2.9, .13, [770, 800, 760], .5, .1); pfiff(3.35, 1.3, [780, 850, 870, 870, 860, 840, 770], 1, .1, .6, s => s < .75 ? .55 + .45 * sin(PI2 * 13.5 * s) : 1); },
    huhn(v: number) { neu(2.2); let t = .02; const laut = (d: number, f: number[], p: number) => { for (let h = 1; h < 9; h++) pfiff(t, d, f.map(q => q * h), p * (mund(f[1] * h) + .05), 0, .6); stoss(t, 'b', 1800, .8, .01, d * .25, p * .5); t += d; }; for (let n = [3, 5, 2][v]; n--; t += z(.09, .2)) laut(z(.05, .08), [420, 520, 380], z(.4, .7)); if (v !== 1) { laut(.32, [430, 640, 690, 520, 400], 1); t += .1; laut(.06, [430, 480, 370], .5); } fertig(.02, t + .08); },

    /** Drei Wellen: Sie rollen an, brechen und laufen zischend den Sand hinauf. */
    brandung() { neu(9.5); const g = sieb(150, .5), a = wander(7); lauf(0, 9.5, () => g.nimm(zz()).t * .35 * (.6 + .4 * a())); for (const [t, p] of [[.1, .85], [3.1, 1], [6.2, .7]]) { const b = sieb(210, .6), m = sieb(820, .45), h = sieb(4200, .5), w = wander(26); lauf(t, 4.6, s => { const x = zz(), roll = s < 1.1 ? (s / 1.1) ** 2 : exp((1.1 - s) / .7), bruch = s < .8 ? 0 : s < 1.25 ? (s - .8) / .45 : exp((1.25 - s) / .62), lauf2 = s < 1.1 ? 0 : s < 2 ? (s - 1.1) / .9 : exp((2 - s) / .85); return (b.nimm(x).t * 1.5 * roll + m.nimm(x).b * .62 * bruch * (.75 + .25 * w()) + h.nimm(x).b * .2 * lauf2 * (.6 + .4 * w())) * p; }); } ring(); },
    /** Möwe: ein langer Ruf, das Lachen, zwei kurze Schreie, ein Klagen von weit weg. */
    moewe(n) { neu(3); const ruf = (t: number, d: number, f: number, p: number) => { const k = sieb(2600, .9), r = z(.96, 1.05); let ph = 0; lauf(t, d, (s, u) => { const q = f * r * (u < .22 ? .72 + 1.27 * u : 1 - .3 * ((u - .22) / .78) ** 1.4); ph += PI2 * q / R; const x = sin(ph) + .7 * sin(ph * 2) + .42 * sin(ph * 3) + .2 * sin(ph * 4), v = min(1, s / .03) * (1 - u) ** .6; return (x * .5 + k.nimm(x + zz() * .25).b * .5) * p * v; }); }; if (n === 0) { ruf(.02, .7, 1080, 1); ruf(.8, .5, 1020, .7); } else if (n === 1) for (let i = 0; i < 8; i++) ruf(.02 + i * .27 - i * i * .006, .2, 1180 - i * 26, .6 + .4 * sin(i)); else if (n === 2) { ruf(.02, .3, 1250, 1); ruf(.4, .34, 1190, .9); } else { ruf(.02, .95, 890, .8); ruf(1.15, .75, 860, .55); } fertig(.25); },
    robbe(n) { neu(1.8); const f0 = n ? 215 : 165, k = sieb(620, 1.4), k2 = sieb(1100, 1.2); let ph = 0; lauf(.02, n ? .8 : 1.4, (s, u) => { const f = f0 * (1 + .5 * sin(PI * u) ** 1.5) * (1 + .02 * sin(PI2 * 7 * s)); ph += PI2 * f / R; const x = ((ph / PI2 % 1) * 2 - 1) + zz() * .22; return (k.nimm(x).b + .5 * k2.nimm(x).b) * sin(PI * u) ** .55; }); fertig(.15); },
    schaf(n) { neu(1.3); const k = sieb(980, 2), k2 = sieb(1750, 2), f0 = n ? 395 : 300; let ph = 0; lauf(.02, n ? .6 : .95, (s, u) => { ph += PI2 * f0 * (1.06 - .14 * u) / R; const x = (ph / PI2 % 1) * 2 - 1 + zz() * .1; return (k.nimm(x).b + .6 * k2.nimm(x).b) * sin(PI * u) ** .4 * (.62 + .38 * sin(PI2 * (n ? 13 : 10) * s)); }); fertig(.1); },
    wind() { neu(9); const a = sieb(420, .6); lauf(0, 9, () => a.nimm(zz()).t); ring(); },
    blaetter() { const a = wander(1.3), b = wander(9), c = wander(38); rauschen(7.5, 3300, .45, 6500, .5, () => (.25 + .75 * a()) * (.45 + .55 * b()) * (.6 + .7 * c() ** 2)); ring(); },
    bach() { const a = wander(2.3); rauschen(8, 480, .5, 1500, .6, () => .13 + .11 * a()); for (let i = 0; i < 620; i++) { const f = 320 * 7 ** z() ** 1.3; modus(z(0, 7.8), f, .008 + 11 / f, z(.1, 1) ** 2.4 * .55, -z(.12, .3), .003); } ring(); },
    regen() { const a = wander(1.1); rauschen(7, 4200, .4, 1300, .35, () => .15 + .07 * a()); for (let j = 0; j < 75; j++) { const t = z(0, 6.9); korn(z(0, 6.5), 10, .5, 2300, 8500, .5, .0009); modus(t, z(520, 1500), z(.004, .009), z(.1, .5), .25, .0004); korn(t, 3, .02, 2500, 6000, .2); } ring(); },
    grillen() { neu(6.3); for (const [f, n, m, p] of [[4320, 15, 4, 1], [4710, 14, 3, .5], [4080, 12, 4, .3]]) for (let i = 0; i < n; i++) { for (let j = 0; j < m; j++) pfiff(.03 + i * 6.3 / n + j * .034 + p * .1, .021, [f * .99, f, f * .985], p * (.7 + j * .1), .02, .8); } },
    stimmen() { neu(8); for (const [f0, p] of [[118, 1], [205, .8], [142, .7], [232, .6], [98, .7]]) { const a = sieb(500, 5), b = sieb(1500, 7), h = wander(3.1), o = wander(4.6), v = wander(4), pa = wander(.45); let ph = 0, e = 0, i = 0; lauf(0, 8, () => { const m = o(), n = v(); if (!(i++ & 63)) { a.stell(300 + 480 * m, 5); b.stell(800 + 1400 * n, 7); } ph = (ph + f0 * (.85 + .4 * h()) / R) % 1; const x = (1 - ph) ** 4 - .2 + z(-.12, .12); e += ((pa() > .42 ? abs(m - .5) * 2 : 0) - e) * .002; return (a.nimm(x).b + b.nimm(x).b * .5) * e * p; }); } ring(); },
    donner(v: number) { neu(5.5); const y = sieb(900, .6), a = wander(5), b = wander(1.6); let i = 0; lauf(0, 5.5, t => { if (!(i++ & 63)) y.stell(90 + (v ? 380 : 900) * exp(-t * 1.1), .6); return y.nimm(zz()).t * min(1, t * (v ? 2.2 : 9)) * exp(-t * .42) * (.3 + 1.3 * a() * b()) * (1 + .8 * exp(-t * 6)); }); fertig(.8); },
  };
  /** Rückwürfe von Wänden, dann dichter Ausklang. */
  const hall = (r: number) => [0, 1].map(k => { const n = 1.25 * r | 0, w: Welle = new Float32Array(n); let t = 0; for (let i = 0; i < n; i++) { const s = i / r, c = .75 * exp(-s * 3.4) + .1; t += c * (zz() - t); w[i] = t * exp(-s * 5.6) * min(1, s * 45, (n - i) / .2 / r) / sqrt(c); } for (const s of [.011, .019, .028, .041, .057]) for (let i = 0; i < 26; i++) w[((s + k * .0023) * r | 0) + i] += (1.5 - 14 * s) * zz() * exp(-i / 7); return w; });

  // Musik
  /** Das Thema in G-Dur, dazu zwei Klänge je Takt. Längen in Achteln, Strich ist Pause. */
  const THEMA = [
    'b4:3 c5:1 d5:2 g4:2|e5:3 d5:1 b4:4|c5:2 e4:2 g4:2 a4:2|a4:2 b4:1 a4:1 f#4:4|b4:3 c5:1 d5:2 g5:2|f#5:2 d5:2 b4:4|e5:2 d5:1 c5:1 a4:2 f#4:2|g4:6 -:2',
    'e5:2 f#5:1 g5:1 f#5:2 b4:2|c5:3 d5:1 e5:4|a4:1 b4:1 c5:2 b4:1 a4:1 e5:2|d5:4 c5:2 a4:2|g5:2 e5:1 f#5:1 g5:2 b4:2|e5:3 d5:1 c5:4|a4:2 c5:2 b4:1 a4:1 f#4:2|a4:6 -:2',
    '-:2 b4:1 c5:1 d5:2 b4:2|e5:3 d5:1 c5:4|b4:2 d5:2 g4:4|a4:2 b4:1 a4:1 d4:4|e5:2 d5:1 c5:1 g4:2 a4:2|b4:3 a4:1 g4:2 f#4:2|e4:2 g4:2 a4:2 b4:1 a4:1|g4:8',
  ], HARMONIE = ['G G|Em Em|C C|D D|G G|Bm Bm|C D|G G', 'Em Bm|C C|Am Am|D D|Em G|C C|Am D|D D', 'G G|C C|G G|D D|C C|Em Bm|C D|G G'], STUFE = 'c d ef g a b';
  /** Liste aus [Beginn in Achteln, Länge, Tonnummer]. */
  export function noten(teil: number) { const l: number[][] = []; let t = 0; for (const n of THEMA[teil].split(/[ |]/)) { const [a, b] = n.split(':'); if (a !== '-') l.push([t, +b, STUFE.indexOf(a[0]) + (a[1] === '#' ? 13 : 12) + 12 * +a.slice(-1)]); t += +b; } return l; }
  const dreiklang = (k: string) => { const g = STUFE.indexOf(k[0].toLowerCase()); return [g, (g + (k[1] ? 3 : 4)) % 12, (g + 7) % 12]; }, hz = (m: number) => 440 * 2 ** ((m - 69) / 12);
  const terz = (m: number) => m - ([0, 2, 4, 6, 7, 9, 11].includes((m - 3) % 12) ? 3 : 4);
  const tafel = (h: number[]) => { const t = new Float32Array(2049); for (let i = 0; i < 2049; i++) h.forEach((p, k) => t[i] += p * sin(PI2 * i / 2048 * (k + 1))); return (p: number) => { const x = p * 2048, i = x | 0; return t[i] + (t[i + 1] - t[i]) * (x - i); }; };
  const FLOETE = [[1, .06, .2, .03, .06, .012, .02], [1, .13, .46, .1, .24, .06, .1, .03, .05]].map(tafel), GEIGE = tafel(Array.from({ length: 11 }, (_, i) => 1 / (i + 1) / (1 + ((i + 1) / 3.6) ** 2)));
  /** Gezupft, nach Karplus und Strong. */
  const zupfe = (l: Welle, r: Welle, ...[t, m, d, p, seite]: number[]) => {
    const f = hz(m), rund = R / f - .42, N = floor(rund - .1), c = (1 - rund + N) / (1 + rund - N), rho = 10 ** (-3 / f / klemm(3.4 * sqrt(196 / f), 1.1, 4)), y = new Float32Array(N), an = sieb(900 + 3200 * p, .6), roh = y.map(() => an.nimm(zz()).t), zu = round(N * .19), stoss = roh.map((v, i) => v - roh[(i + N - zu) % N]), s = .42 / sqrt(stoss.reduce((a, v) => a + v * v, 1e-9) / N), a0 = max(0, round(t * R)), n = min(l.length - a0, d * R | 0), pl = p * cos(seite * PI / 2) / 2, pr = p * sin(seite * PI / 2) / 2;
    let vor = 0, ax = 0, ay = 0, k = -1; block(n, i => { if (++k >= N) k = 0; const x = y[k], tp = .58 * x + .42 * vor; vor = x; ay = c * (tp - ay) + ax; ax = tp; const o = y[k] = (i < N ? stoss[i] * s : 0) + ay * rho, a = o * min(1, (n - i) / 3360); l[a0 + i] += a * pl; r[a0 + i] += a * pr; });
  };
  /** Holzbläser. Noten: [Beginn, Länge, Tonnummer, Stärke]. */
  function blase(l: Welle, r: Welle, laut: number, noten: number[][]) {
    let k = 0, t = 0, d = 0, m = 0, p = 0, F = 0, f = 0, ph = 0, e = 0, neu = 1; const hauch = new Sieb();
    block(l.length, i => {
      if (i / R >= noten[k]?.[0]) { [t, d, m, p] = noten[k++]; F = hz(m); hauch.stell(F * 2.1, 1.2); neu = +(e < .15); if (neu) f = F * .985; }
      const s = i / R - t, soll = s < d ? p * (.8 + .2 * sin(PI * s / d)) * (neu || 1 - .3 * exp(-s / .035)) : 0, beb = eins(s * 2.5 - .55) * sin(PI2 * 4.9 * s); e += (soll - e) * (soll ? .0011 : .0008); if (e < 1e-5) return;
      f += (F - f) * .0035; ph += f * (1 + beb * .0036) / R; if (ph >= 1) ph--; const h = eins(e * 1.1 + beb * .04); const x = laut * e * ((1 - h) * FLOETE[0](ph) + h * FLOETE[1](ph) + hauch.nimm(zz()).b * (.028 + neu * .12 * exp(-s / .03))) * (1 + beb * .05); l[i] += x * .9; r[i] += x;
    });
  }
  /** Sekunde des Achtels e. Im Dorf wird jeder halbe Takt zu einem Dreivierteltakt. */
  export const wo = (art: number, v: number, e: number) => art === 2 ? (floor(e / 4) * 3 + [0, 1, 2, 2.5][e % 4]) * v : e * v / 2;
  /** art: 0 Hof, 1 Reiten, 2 Dorf. v: Sekunden je Viertel. */
  function musik(v: number, art: number, teil: number) {
    const L = wo(art, v, 64) + 2.4, l = leer(L), r = leer(L), harm = HARMONIE[teil].split(/[ |]/), mel = noten(teil), hb = wo(art, v, 4), leise = teil === 2 ? .8 : 1;
    // Begleitung: Hof ruhig gebrochen, Reiten ein Ton je Tritt, Dorf Bass und zwei Nachschläge
    for (let h = 0; h < 16; h++) {
      const k = dreiklang(harm[h]), ab = (von: number, q: number[]) => Array.from({ length: 24 }, (_, i) => von + i).filter(m => q.includes(m % 12)), o = ab(55, k), gleich = h % 2 && harm[h] === harm[h - 1], Z = (x: number, m: number, d: number, p: number, s: number) => zupfe(l, r, max(0, h * hb + x * v + z(-.006, .009)), m, d, p * leise * z(.88, 1.08), s);
      Z(0, ab(38, [k[gleich ? 2 : 0]])[0], art ? 1.4 : 2.3, .66, .45); if (art === 2) for (const i of [1, 2]) for (const j of [0, 1, 2]) Z(i + j * .02, o[j], .5, i === 1 ? .3 : .24, .25 + j * .12);
      else for (const i of [1, 2, 3]) if (art || teil < 2 || i < 3) Z(i / 2, o[(art ? [1, 0, 2] : gleich ? [1, 2, 0] : [0, 1, 2])[i - 1]], art ? 1.1 : 2, i === 2 ? .4 : .31, .25 + i * .1);
    }
    // Melodie: Bläser, im dritten Teil Saiten und der Bläser antwortet, im Dorf eine zweite Stimme
    const B: number[][] = []; mel.forEach(([e, d, m], i) => {
      const t = wo(art, v, e), dl = wo(art, v, e + d) - t, leg = d > 3 || mel[i + 1]?.[0] !== e + d ? .92 : 1, p = .62 + .16 * abs(sin(PI * e / 32)) + (e % 8 ? 0 : .06), tanz = art === 2;
      if (teil < 2) { B.push([t, dl * (tanz ? .82 : leg), m, p]); if (tanz) zupfe(l, r, t, terz(m), min(1.2, dl + .5), .4, .68); } else { zupfe(l, r, t, m, min(2.2, dl + 1), .78, .6); if (e >= 40) B.push([t, dl * leg, tanz ? m : m - 12, p * .6]); }
    });
    // Holzkorpus der Saiten
    for (const w of [l, r]) { const a = sieb(118, 1.8), b = sieb(232, 2.2), c = sieb(455, 2), h = sieb(5200, .6); block(w.length, i => { const x = w[i]; w[i] = h.nimm(x + a.nimm(x).b * .3 + b.nimm(x).b * .45 + c.nimm(x).b * .3).t; }); }
    blase(l, r, art === 2 ? .21 : .158, B);
    // Streicher: jeder Ton schwillt an, solange er zum Klang gehört
    for (let m = 54; m < 66; m++) {
      const ph = [z(), z(), z()], g = z(27, 32), dp = [0, 0, 0], links = [.7, .45, .15]; let e = 0, soll = 0; block(l.length, i => {
        if (!(i & 63)) { soll = i / R < 16 * hb && dreiklang(harm[i / R / hb | 0]).includes(m % 12) ? [.042, .034, .022][art] * (teil === 1 ? 1.35 : 1) : 0; for (let k = 0; k < 3; k++) dp[k] = hz(m) / R * (.9967 + k * .0034) * (1 + .0022 * sin((g + k) * i / R + k * 2)); }
        e += (soll - e) * (soll ? .00009 : .00016); if (e < 1e-5) return; for (let k = 0; k < 3; k++) { ph[k] += dp[k]; if (ph[k] >= 1) ph[k]--; const x = GEIGE(ph[k]) * e; l[i] += x * links[k]; r[i] += x * links[2 - k]; }
      });
    }
    for (const w of spuren = [l, r]) rand(w, 0, .3);
  }

  // Bühne
  /** Den AudioContext legt wecke() an, der Test reicht einen eigenen herein. */
  export function buehneAuf(aussen?: BaseAudioContext) {
    let c: AudioContext = null!, an = { toene: true, musik: true, laut: .8 }, tot = false, knoten = 0, versatz = 0, weckZeit = -9e9, steht = 0, stand = 0, welt: BiquadFilterNode, toene: GainNode, musikG: GainNode, raumW: GainNode, laut: GainNode, seiten: AudioNode[] = [];
    const pannen: string[] = [], lager = new Map<string, AudioBuffer>(), schichten = new Map<string, Spur & { aus: number }>(), fest = !!aussen; let reihe: string[] = [], arbeit: Auftrag[] | null = null, ton = spuren, nr = 0, i = 0, offen: [string, number, () => void] | null = null;
    let um = { wetter: 'sonne', jz: 0, wald: 0, dorf: 0 } as OrtTon, rt = { gang: 0, phase: 0, boden: 'gras' } as RittTon, sprungBoden: Bodenart | null = null, geplant: [number, GainNode][] = [];
    let ritZeit = -9, bis = 0, freq = 0, bild = .02, flug = -9, muehe = 0, schnaubZeit = 40, trabFreq = 1.5, takt = -9, wann: Record<string, number> = {}, stunde = -9, schlaege = 0, schlagT = -9;
    type Spur = ReturnType<typeof quelle>; let st: Spur & { teil: number; v: number; t0: number; ende: number } | null = null, art = -1, seit = 0, pause = 3;
    /** Fehler landen in pannen, nie im Spiel. */
    const sicher = <A extends unknown[]>(f: (...a: A) => void) => (...a: A) => { try { f(...a); } catch (e) { if (pannen.length < 20) pannen.push(String(e)); } }, still = () => { }, stumm = () => !an.toene && !an.musik, weg = () => !fest && document.hidden || stumm(), weiss = () => um.jz === 3 || um.wetter === 'schnee';

    // Wecken und Schlafen
    /** Bei jeder Berührung rufen. Weckt auch nach Sperre oder App-Wechsel und baut neu, wenn der Ton hängt. */
    const wecke = sicher(() => {
      if (fest || weg()) return;
      if (c && tot) { c.close().catch(still); c = null!; }
      if (!c) {
        if (!window.AudioContext) return;
        // iPhone: eigene Musik läuft weiter, der Stummschalter gilt
        Object.assign((navigator as { audioSession?: object }).audioSession || {}, { type: 'ambient' });
        c = new AudioContext(); tot = false; baue(); quelle(c.createBuffer(1, 1, R), toene, 1).q.start();
      }
      if ((c.state as string) !== 'running') { weckZeit = uhr(); c.resume().catch(still); pegel(); }
    });
    const schlafe = sicher(() => { const a = c; if (!a || fest) return; ritZeit = -9; zu(laut.gain, 0, .012); setTimeout(() => { if (c === a && a.state === 'running' && weg()) a.suspend().catch(still); }, 90); });
    const wach = () => !!c && (fest || !document.hidden && (c.state === 'running' && !tot || uhr() - weckZeit < 500));
    /** currentTime springt auf manchen Geräten, deshalb geglättet. */
    const jetzt = () => { if (fest) return c.currentTime; const p = uhr() / 1000, d = c.currentTime - p; versatz = abs(d - versatz) > .08 ? d : misch(versatz, d, .05); return p + versatz; };
    const zu = (p: AudioParam, v: number, w = .05, t = c.currentTime) => { p.cancelScheduledValues(t); p.setTargetAtTime(v, t, w); };

    function baue() {
      const G = (v: number, ...ziele: AudioNode[]) => { const g = new GainNode(c, { gain: v }); ziele.forEach(q => g.connect(q)); return g; }, t = c.currentTime;
      knoten = 0; schichten.clear(); st = null; art = -1; versatz = 0; takt = ritZeit = flug = schlagT = -9; wann = {}; geplant = []; pause = t + 3; schnaubZeit = t + z(25, 55);
      const h = hall(c.sampleRate), buffer = c.createBuffer(2, h[0].length, c.sampleRate); h.forEach((w, i) => buffer.copyToChannel(w, i));
      // Lässt höchstens -1.2 dB durch
      const s = new WaveShaperNode(c, { curve: Float32Array.from({ length: 2049 }, (_, i) => { const x = i / 1024 - 1, a = klemm(x, -.62, .62); return a + .25 * Math.tanh((x - a) * 4); }) });
      const k = new DynamicsCompressorNode(c, { threshold: -11, knee: 4, ratio: 14, attack: .002, release: .11 }), raum = new ConvolverNode(c, { buffer }); raum.connect(k); laut = G(0, s); k.connect(laut); s.connect(c.destination);
      toene = G(1, k); raumW = G(.03, raum); musikG = G(0, k, G(.3, raum)); welt = new BiquadFilterNode(c, { frequency: 11000, Q: -3 }); welt.connect(toene); welt.connect(raumW);
      // Feste Seiten für alle Klänge
      seiten = [-.28, -.2, -.12, -.6, .6, .12, .2, .28].map(pan => { const s = new StereoPannerNode(c, { pan }); s.connect(welt); return s; });
      for (const n of 'knopf schnauben0 landung absprung fund wiehern0 wiehern1 wasser hufeisen verweigert schnauben1 schnauben2'.split(' ')) hol(n); pegel();
    }

    // Lager und Rechnen in Häppchen
    /** Gibt den fertigen Klang oder stellt ihn an. */
    function hol(n: string, eilig = false) { const b = lager.get(n); if (!b && (eilig ? n !== reihe[0] : !reihe.includes(n))) { reihe = reihe.filter(x => x !== n); reihe.splice(eilig ? arbeit ? 1 : 0 : reihe.length, 0, n); } return b; }
    function rechne(ms: number) {
      const t0 = uhr(); while (reihe.length && uhr() - t0 < ms) {
        const n = reihe[0]; let b: AudioBuffer; try {
          if (!arbeit) { saat = 7; for (const x of n) saat = saat * 31 + x.charCodeAt(0) | 0; plan = []; spuren = []; const [a, ...x] = n.split(/:|(?=\d$)/); REZEPT[a](...x.map(v => isNaN(+v) ? v : +v)); if (!spuren[0]) fertig(); arbeit = plan; ton = spuren; nr = i = 0; }
          if (nr < arbeit.length) { const a = arbeit[nr], bis = min(a.n, i + 1024); while (i < bis) a.f(i++); if (i >= a.n) { nr++; i = 0; } continue; }
          b = c.createBuffer(ton.length, ton[0].length, R); ton.forEach((w, k) => b.copyToChannel(w, k));
        } catch (e) { pannen.push(n + ' ' + e); b = c.createBuffer(1, 8, R); }
        arbeit = null; reihe.shift(); lager.set(n, b); if (offen?.[0] === n) { if (offen[1] > jetzt()) offen[2](); offen = null; }
        // Musik ist groß, nur drei Teile bleiben liegen
        const m = [...lager.keys()].filter(x => x.startsWith('musik')); if (m[3]) lager.delete(m[0]);
      }
    }
    /** Räumt sich am Ende selbst weg. */
    function quelle(b: AudioBuffer, ziel: AudioNode, p: number) {
      const q = c.createBufferSource(), g = c.createGain(); q.buffer = b; g.gain.value = p; q.connect(g).connect(ziel); knoten += 2;
      q.onended = () => { q.disconnect(); g.disconnect(); knoten = max(0, knoten - 2); }; return { q, g };
    }
    /** Wird es voll, fällt Unwichtiges weg. */
    function spiele(n: string, t: number, p: number, rate = 1, seite = -1, wichtig = false, ziel: AudioNode = seiten[seite] || welt) { const b = hol(n); if (!b || p < .0008 || knoten > (wichtig ? 40 : 30)) return null; const { q, g } = quelle(b, ziel, p); q.playbackRate.value = rate; q.start(max(t, c.currentTime)); return g; }

    // Mischung
    const stelle = sicher((o: typeof an) => { const war = stumm(); an = { ...o, laut: eins(o.laut) }; if (!c) return; if (stumm()) return schlafe(); if (war) wecke(); pegel(); });
    function pegel() {
      zu(laut.gain, weg() ? 0 : an.laut ** 1.6 * .95); zu(toene.gain, an.toene ? 1 : 0); zu(musikG.gain, an.musik ? um.reitet ? rt.gang > 2 ? .135 : .155 : .165 : 0, an.musik ? .5 : .05);
      zu(welt.frequency, um.drinnen ? 620 : um.wetter === 'schnee' ? 3200 : weiss() ? 5200 : 11000, .25); zu(raumW.gain, !an.toene ? 0 : um.drinnen ? .04 : um.reitet && rt.boden === 'pflaster' ? .1 + .5 * um.dorf : weiss() ? .01 : .02 + .14 * um.wald + .1 * um.dorf, .2);
    }

    // Reiten
    const grund = (): Grund => { const b = sprungBoden || rt.boden; return weiss() && !['wasser', 'holz', 'pflaster'].includes(b) ? 'schnee' : b; };
    /** Je Bild. Plant die Schläge voraus, damit sie auch bei zehn Bildern je Sekunde sitzen. */
    const ritt = sicher((o: RittTon) => {
      const alt = rt; rt = { ...o }; if (!wach() || !an.toene) { ritZeit = -9; return; }
      const t = jetzt(), dt = t - ritZeit, dp = o.phase - alt.phase; if (dt <= 0) return; ritZeit = t; const g = grund(); for (let i = 0; i < 4; i++) hol(`huf:${g}:${i}`, true);
      // Nach viel Galopp schnaubt es beim Durchparieren, dann öfter
      muehe = eins(muehe + min(dt, .2) * [-.02, -.02, .003, .022, .045][o.gang]); if (alt.gang > 2 && o.gang < 3 && muehe > .25) schnaubZeit = t + z(1.5, 4.5); if (t > max(schnaubZeit, flug)) { ereignis('schnauben', .25 + .15 * muehe); schnaubZeit = t + z(30, 80) * (1 - .65 * muehe); }
      if (!o.gang || dt > .6 || dp < 0 || dp > 1.6) { bis = o.phase; freq = 0; return; } if (!dp) return;
      const f = dp / dt; freq = freq && abs(f - freq) < freq * .6 ? misch(freq, f, 1 - exp(-dt / .055)) : f; bild = misch(bild, dt, .2); if (o.gang === 2) trabFreq = misch(trabFreq, klemm(freq, 1, 2.2), min(1, dt * .5)); if (t < flug) { bis = o.phase; return; } sprungBoden = null;
      // Bis hinter das übernächste Bild, dazu die Laufzeit zum Lautsprecher
      const spaet = fest ? 0 : min(.07, c.outputLatency || c.baseLatency || 0), ziel = o.phase + freq * (min(.21, bild * 2.1) + .012 + spaet), l: [number, number][] = []; if (ziel <= bis) return;
      // Aufsetzen wie in haltungGang() (2b2-gang.ts), dort beginnt der Stand bei phase = auf. Beides nur gemeinsam ändern
      const { auf } = TAKT[(['schritt', 'schritt', 'trab', 'galopp', 'renn'] as const)[o.gang]]!; for (let k = floor(bis); k <= ziel; k++) auf.forEach((a, i) => { const p = k + a % 1; if (p > bis && p <= ziel) l.push([t - spaet + (p - o.phase) / freq, i]); }); bis = ziel; l.sort((a, b) => a[0] - b[0]);
      // Verpasste Schläge rücken gemeinsam nach vorn
      const frueh = t + .003, frei = max(0, frueh - l[0]?.[0]); for (const [w, i] of l) {
        // Beine wie in TAKT: vorn rechts, vorn links, hinten rechts, hinten links
        const zeit = w < frueh ? w + frei : w, vorn = i < 2, fuehrt = o.gang > 2 && !i, n = o.gang === 1 ? z() : 1, s = spiele(`huf:${g}:${z(0, 4) | 0}`, zeit, LAUT[g] * [0, .6, .78, .92, 1][o.gang] * (vorn ? 1 : .84) * (fuehrt ? 1.12 : 1) * z(.86, 1.1), (vorn ? 1 : .94) * z(.95, 1.05), z(0, 3) + (i % 2 ? 0 : 5) | 0, true); if (s) geplant = [...geplant.slice(-11), [zeit, s]];
        if (n < .22) spiele('leder' + (z(0, 3) | 0), zeit + z(.05, .15), z(.045, .085), z(.9, 1.1)); else if (n < .32) spiele('gebiss' + (z(0, 2) | 0), zeit + .06, z(.035, .055)); if (fuehrt) spiele('atem', zeit - .02, .05 + .09 * muehe, z(.95, 1.05));
      }
    });

    // Ereignisse
    const ereignis = sicher((was: TonArt, p: number = PEGEL[was]) => {
      if (!wach() || !an.toene) return; const t = jetzt() + .004, g = grund(), hufe = (...l: number[]) => l.forEach((d, i) => spiele(`huf:${g}:${i}`, t + d, LAUT[g] * (1.1 - i * .07), z(.9, .98), i % 2 ? 1 : 6, true));
      if (was === 'schnauben') schnaubZeit = max(schnaubZeit, t + 12);
      // Im Flug schweigen die Hufe, schon Geplantes wird zurückgenommen
      if (was === 'absprung') { for (const [w, s] of geplant) if (w > t) s.gain.value = 0; sprungBoden = rt.boden; flug = t + 3; hufe(0, .055); } if (was === 'landung') { hufe(0, .075, .19, .25); flug = t + .3; }
      const arten = { wiehern: 2, schnauben: 3, moewe: 4, robbe: 2, schaf: 2 }[was as string], name = arten ? was + (z(0, arten) | 0) : was, los = () => { spiele(name, max(t, jetzt()), p, /fund|glocke/.test(was) ? 1 : z(.96, 1.04), -1, true, /fund|knopf/.test(was) ? toene : welt); };
      if (hol(name, true)) los(); else { offen = [name, t + .5, los]; if (!fest) rechne(4); }
    });

    // Der Donner gehört zum Blitz: nah ein Schlag, fern ein Grollen
    window.addEventListener('donner', sicher((e: Event) => { if (!wach() || !an.toene) return; const { abstand, laut: l } = (e as CustomEvent<{ abstand: number; laut: number }>).detail; spiele('donner' + +(abstand > 1500), jetzt() + .004, .75 * l * (um.drinnen ? .5 : 1), z(.96, 1.04), z(0, 8) | 0, true); }));

    // Umgebung
    const umgebung = sicher((o: OrtTon) => {
      um = { ...o, wald: eins(o.wald), wasser: eins(o.wasser), dorf: eins(o.dorf), meer: eins(o.meer || 0), see: eins(o.see || 0), jz: klemm(o.jz | 0, 0, 3) }; if (!c || tot) return;
      // Steht die Zeit trotz running (iPhone nach langer Sperre), baut der nächste Fingertipp neu
      if (!fest) { steht = c.state === 'running' && c.currentTime === stand ? steht + 1 : 0; stand = c.currentTime; if (steht > 200) tot = true; if (!wach()) return; rechne(3); }
      const t = jetzt(); if (t - takt < .12) return; takt = t; pegel(); if (an.toene) { natur(t); turmuhr(t); } else for (const n of [...schichten.keys()]) schicht(n, 0); spielmann(t);
    });
    /** Dauergeräusch, nur solange man es hört. */
    function schicht(n: string, soll: number, rate = 1, w = .7) {
      const t = takt; let s = schichten.get(n); if (soll < .002) { if (!s) return; if (!s.aus) { s.aus = t + w * 6; zu(s.g.gain, 0, w); } else if (t > s.aus) { s.q.stop(); schichten.delete(n); } return; }
      if (!s) { const b = hol(n); if (!b) return; s = { ...quelle(b, welt, 0), aus: 0 }; s.q.loop = true; s.q.start(t, z() * b.duration); schichten.set(n, s); } s.aus = 0; zu(s.g.gain, soll, w); zu(s.q.playbackRate, rate, .4);
    }
    function natur(t: number) {
      const { jz, min: m, wald, wasser, dorf } = um, meer = um.meer || 0, land = +(um.meer === undefined || meer <= 0), see = um.see || 0, A = SONNE_AUF[jz], U = SONNE_UNTER[jz], tag = glatt(A - 45, A + 10, m) * (1 - glatt(U - 5, U + 40, m)), nacht = (1 - tag) ** 2, rot = max(1 - abs(m - A - 25) / 110, 1 - abs(m - U + 35) / 110, 0);
      const fahrt = t - ritZeit < .4 && um.reitet ? eins(rt.tempo / 6.5) ** 1.4 : 0, [w, ruhig, nass] = { sonne: [.3, 1, 0], wolken: [.45, 1, 0], regen: [.6, .2, .8], gewitter: [1, 0, 1], schnee: [.35, .1, 0], nebel: [.08, .5, 0] }[um.wetter], boe = .5 + .28 * sin(t * .31) + .22 * sin(t * .83 + 1.7), drin = um.drinnen ? .5 : 1;
      schicht('wind', ((.02 + .09 * w) * (.45 + .8 * boe) * (1 - .35 * wald) + .16 * fahrt) * drin, .7 + .6 * w * boe + 1.2 * fahrt, .5); schicht('blaetter', wald * [.055, .07, .06, .012][jz] * (.25 + .9 * w * boe + .35 * boe) * drin, .94 + .1 * boe); schicht('bach', .13 * wasser ** 1.5 * (jz === 3 ? .55 : 1) * drin, 1.06 - .16 * wasser);
      schicht('brandung', meer ? (.035 + .13 * meer ** 1.6) * (.7 + .75 * see) * drin : 0, .92 + .1 * see, 1.4); schicht('regen', nass * (.1 + .05 * wald) * (um.drinnen ? 1.3 : 1), wald > .5 ? .92 : 1, 1.2); schicht('grillen', !land || nass || jz !== 1 ? 0 : glatt(U - 170, U - 50, m) * .02 * (1 - .6 * wald) * (1 - .5 * dorf) * drin); schicht('stimmen', dorf ** 1.6 * tag * (nass ? .3 : 1) * .045 * drin);
      if (nass === 1) { hol('donner0'); hol('donner1'); }
      // Name, Fassungen, Lust (0 bis 1, häufiger und lauter), Pausen von bis, Pegel
      for (const [n, arten, lust, kurz, lang, p] of [
        ['moewe', 4, meer * tag * (nass ? .35 : .9), 3, 12, .07], ['amsel', 5, land * max(rot * .9, tag * .3) * [1, .75, .05, 0][jz] * ruhig, 2.5, 7, .075], ['meise', 3, land * tag * [.8, .55, .4, .45][jz] * ruhig, 5, 15, .05], ['kuckuck', 1, jz ? 0 : land * tag * (.3 + .7 * wald) * ruhig, 14, 40, .05], ['fink', 2, wald * tag * [1, .7, .08, 0][jz] * ruhig, 4, 11, .06],
        ['kauz', 1, land * nacht * (.3 + .7 * wald) * max(ruhig, .3), 9, 26, .075], ['huhn', 3, dorf * tag * max(ruhig, .25), 3, 11, .05],
      ] as const) {
        if (lust < .04) wann[n] = 0; else if (!wann[n]) { wann[n] = t + z(.4, kurz); for (let i = 0; i < arten; i++) hol(n + i); } else if (t > wann[n]) { const name = n + (z(0, arten) | 0); spiele(name, t, p * z(.35, 1) * (.5 + .5 * lust) * drin, z(.97, 1.03), z(0, 8) | 0); wann[n] = t + (lager.get(name)?.duration || 0) + z(kurz, lang) / lust; }
      }
    }
    /** Volle Stunden. Übersprungene Zeit schlägt nicht nach. */
    function turmuhr(t: number) {
      const h = floor(um.min / 60); if (h === stunde + 1 && um.min % 60 < 9) { schlaege = (h + 11) % 12 + 1; schlagT = t + .1; } stunde = h; if (um.min % 60 > 40 || schlaege) hol('glocke', !!schlaege);
      if (schlaege && t > schlagT - .3) { spiele('glocke', schlagT, (.025 + .11 * um.dorf ** 1.5) * (um.drinnen ? .5 : 1), 1, 6, true); schlaege--; schlagT = max(t, schlagT) + 2.1; }
    }

    // Musik
    /** Ein neuer Zustand übernimmt nach drei Sekunden an der Taktgrenze, mitten im Thema. */
    function spielmann(t: number) {
      const soll = um.dorf > (art === 2 ? .35 : .6) ? 2 : um.reitet ? 1 : 0, stueck = (a: number, teil: number, v: number, eilig = false) => hol(`musik:${v}:${a}:${teil}`, eilig); if (art < 0) art = soll; if (soll === art) seit = t; if (st && t > st.ende - .02) st = null;
      // Zwei Tritte des eigenen Trabs sind ein Viertel, gerundet gegen ständiges Neurechnen
      const viertel = (a: number) => [.82, +(1 / klemm(round(trabFreq * 20) / 20, 1.3, 1.65)).toFixed(4), .43][a], halte = (w: number, k: number) => { if (st) { zu(st.g.gain, 0, k, w); st.q.stop(w + k * 9); } st = null; };
      const beginne = (teil: number, v: number, w: number, k = 0) => { const s = quelle(stueck(art, teil, v)!, musikG, k ? 0 : 1), T = wo(art, v, 8); if (k) zu(s.g.gain, 1, .03, w); s.q.start(w, k * T); st = { ...s, teil, v, t0: w - k * T, ende: w + (8 - k) * T }; };
      if (!an.musik) { halte(t, .1); pause = max(pause, t + 2); return; }
      if (t - seit > 3) { if (!st) { art = soll; pause = min(pause, t + 5); } else { const { teil, t0, v } = st, T = wo(art, v, 8), k = Math.ceil((t + .15 - t0) / T), w = t0 + k * T, n = viertel(soll); if (k < 8) { if (stueck(soll, teil, n, true)) { halte(w, .22); art = soll; beginne(teil, n, w, k); } return; } } }
      if (st) { const { teil, v, ende } = st; pause = ende + [z(40, 90), z(24, 50), z(9, 21)][art]; if (teil < 2 && stueck(art, teil + 1, v) && ende - t < .4) beginne(teil + 1, v, ende); }
      else if (t > pause - 8 && stueck(art, 0, viertel(art)) && t > pause) beginne(0, viertel(art), t + .1);
    }
    if (aussen) { c = aussen as AudioContext; baue(); } else {
      // Eigene Ohren, denn auf dem iPhone gilt erst das Loslassen als Erlaubnis
      const los = () => { if (!c || tot || c.state !== 'running') wecke(); }; for (const e of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(e, los, true);
      const sicht = () => document.hidden ? schlafe() : c && los(); document.addEventListener('visibilitychange', sicht); addEventListener('pageshow', sicht); addEventListener('pagehide', schlafe);
    }
    return { wecke, stelle, ritt, ereignis, umgebung, /** Nur für test/klang.mjs. */ pruef: (haengt = tot) => { tot = haengt; return { ctx: c, lager, pannen, knoten, geplant, reihe, hol, rechne }; } };
  }
}
const klang = Ton.buehneAuf();
