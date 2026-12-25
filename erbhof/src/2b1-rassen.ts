// Körperbau je Rasse und Alter: eine Tafel mit Verhältnissen und die glatte Verformung, die aus der Grundform das einzelne Pferd macht.
// Die Grundform ist ein Hannoveraner. Alle Werte sind Verhältnisse dazu (1 = gleich) oder Zugaben in Metern bei 1,6 Widerrist.
// Quellen der Merkmale: Zuchtprogramme der Verbände (Pferdestammbücher Rheinland, Schleswig-Holstein), FEIF, KFPS, ANCCE, WAHO, Fotos im Stand.

interface HaarBau { /** Länge der Mähne in Metern. */ maehne: number; voll: number; /** Anteil auf der anderen Halsseite. */ beid: number; welle: number; schopf: number; /** 0 glatt, .3 Kötenhaar, 1 bis über den Huf. */ behang: number; schweif: number; schweifVoll: number; /** Wie hoch er getragen wird. */ trag: number; frisur: Frisur }
interface Koerperbau extends HaarBau {
  hals: number; halsStark: number; /** Winkel, um den der Hals steiler steht. */ halsAuf: number; /** Wölbung der Oberlinie. */ kamm: number; /** Beugung im Genick und oberen Hals. */ bogen: number;
  kopf: number; kopfStark: number; /** -1 Hechtkopf bis 1 Ramskopf. */ profil: number; ganasche: number; maul: number; auge: number; ohr: number; ohrBreit: number;
  tief: number; lang: number; breit: number; /** Bauch in Metern tiefer. */ bauch: number;
  rist: number; senke: number; kruppe: number; /** Abfall der Kruppe. */ abfall: number; spalt: number; hinter: number;
  bein: number; beinStark: number; roehre: number; gelenke: number; huf: number;
}
const GRUNDBAU: Koerperbau = {
  hals: 1, halsStark: 1, halsAuf: 0, kamm: 0, bogen: 0, kopf: 1, kopfStark: 1, profil: 0, ganasche: 1, maul: 1, auge: 1, ohr: 1, ohrBreit: 1, tief: 1, lang: 1, breit: 1, bauch: 0, rist: 0, senke: 0, kruppe: 0, abfall: 0, spalt: 0, hinter: 1,
  bein: 1, beinStark: 1, roehre: 1, gelenke: 1, huf: 1, maehne: .24, voll: .8, beid: 0, welle: 0, schopf: .2, behang: 0, schweif: 1.18, schweifVoll: 1.05, trag: 0, frisur: 'offen',
};
const RASSE_BAU: Record<string, Partial<Koerperbau>> = {
  // Warmblut: langes Bein, langer Hals, schräge Schulter, deutlicher Widerrist
  Hannoveraner: { maehne: .3, rist: .012, lang: 1.035, kopf: 1.03, profil: .15, hinter: 1.04, abfall: .05, halsStark: 1.03 }, 'Deutsches Reitpferd': { rist: .011, hals: 1.03, halsAuf: .08, bogen: .06, lang: .975, kopf: .95, profil: -.15, maehne: .28, breit: 1.02, schweif: 1.24, schweifVoll: 1.1 },
  Holsteiner: { rist: .015, hals: 1.1, halsAuf: .17, bogen: .14, kopf: 1.05, profil: .5, lang: .97, bein: 1.045, breit: 1.03, halsStark: 1.05, kruppe: .012, hinter: 1.06, roehre: 1.06, maehne: .18, schweif: 1.1, schweifVoll: 1 },
  Trakehner: { hals: 1.09, halsStark: .85, halsAuf: .05, kopf: .9, profil: -.5, ganasche: .95, maul: .86, lang: .99, breit: .92, tief: .92, bein: 1.06, beinStark: .9, roehre: .93, rist: .022, maehne: .22, auge: 1.08, trag: .2, schweif: 1.14, schweifVoll: .92 },
  Araber: { rist: .012, hals: 1.05, halsStark: .84, halsAuf: .2, bogen: .24, kamm: .012, kopf: .84, profil: -1, ganasche: 1.12, maul: .74, auge: 1.18, ohr: .84, lang: .94, breit: .94, tief: .95, abfall: -.1, kruppe: .012, bein: 1.01, beinStark: .88, roehre: .9, huf: .9, maehne: .34, voll: .7, welle: .3, trag: 1, schopf: .22, schweif: 1.42, schweifVoll: 1.1 },
  Freizeitpferd: { hals: .92, halsStark: 1.08, halsAuf: -.05, kopf: 1.08, breit: 1.1, bauch: .042, bein: .925, tief: 1.05, senke: .012, rist: -.015, roehre: 1.07, huf: 1.08, maehne: .38, voll: 1.05, schopf: .3, schweif: 1.18, schweifVoll: 1.15 },
  Knabstrupper: { hals: 1.0, halsStark: 1.12, halsAuf: .12, bogen: .16, kamm: .02, kopf: 1.02, profil: .45, ganasche: 1.08, breit: 1.09, tief: 1.04, bein: .955, hinter: 1.06, roehre: 1.06, maehne: .16, voll: .45, schopf: .12, schweif: .86, schweifVoll: .55 },
  // Barock: hoher, gebogener Hals, runde Kruppe, viel Haar
  Andalusier: { hals: 1.0, halsStark: 1.24, halsAuf: .26, bogen: .46, kamm: .045, kopf: 1.0, profil: .5, kopfStark: .95, lang: .95, breit: 1.05, tief: 1.02, abfall: .1, bein: .985, hinter: 1.05, maehne: .56, voll: 1.2, welle: .7, schopf: .36, trag: -.1, schweif: 1.5, schweifVoll: 1.35 },
  Lipizzaner: { hals: .93, halsStark: 1.17, halsAuf: .16, bogen: .26, kamm: .028, kopf: 1.07, profil: .85, kopfStark: 1.0, lang: 1.0, breit: 1.1, tief: 1.06, abfall: .04, hinter: 1.09, bein: .925, roehre: 1.03, huf: .94, maehne: .32, voll: .95, schopf: .26, schweif: 1.24, schweifVoll: 1.25 },
  Friese: { hals: 1.04, halsStark: 1.14, halsAuf: .3, bogen: .42, kamm: .03, kopf: 1.03, kopfStark: .95, profil: .05, ohr: .85, lang: .99, breit: 1.08, tief: 1.02, abfall: .12, bein: .98, roehre: 1.12, gelenke: 1.06, huf: 1.16, maehne: .7, voll: 1.35, beid: .15, welle: 1, schopf: .44, behang: .75, schweif: 1.56, schweifVoll: 1.45 },
  // Schwere und Cobs: tiefer Rumpf, kurzes starkes Bein, Behang
  'Irish Cob': { hals: .88, halsStark: 1.26, halsAuf: .1, bogen: .18, kamm: .035, kopf: 1.02, kopfStark: 1.08, profil: .2, ganasche: 1.08, ohr: .95, lang: .97, breit: 1.26, tief: 1.14, bauch: .02, kruppe: .012, spalt: .55, hinter: 1.1, bein: .85, beinStark: 1.18, roehre: 1.28, gelenke: 1.15, huf: 1.35, maehne: .62, voll: 1.4, beid: .75, welle: .35, schopf: .42, behang: 1, schweif: 1.5, schweifVoll: 1.5 },
  'Schleswiger Kaltblut': { hals: .92, halsStark: 1.38, halsAuf: .08, bogen: .16, kamm: .045, kopf: 1.04, kopfStark: 1.1, profil: .7, ganasche: 1.1, maul: 1.1, ohr: .95, lang: 1.05, breit: 1.36, tief: 1.17, bauch: .02, rist: -.015, abfall: .1, kruppe: .008, spalt: .5, hinter: 1.16, bein: .86, beinStark: 1.3, roehre: 1.38, gelenke: 1.22, huf: 1.42, maehne: .36, voll: 1.2, beid: .5, schopf: .32, behang: .85, schweif: 1.06, schweifVoll: 1.3 },
  Haflinger: { hals: .93, halsStark: 1.13, halsAuf: .06, bogen: .1, kamm: .015, kopf: .97, profil: -.3, ganasche: 1.05, maul: .92, ohr: .88, breit: 1.17, tief: 1.09, bauch: .012, bein: .895, beinStark: 1.06, roehre: 1.1, huf: 1.1, rist: -.012, hinter: 1.05, maehne: .5, voll: 1.35, beid: .3, welle: .25, schopf: .42, behang: .16, schweif: 1.27, schweifVoll: 1.35 },
  // Ponys und ursprüngliche Rassen
  Fjordpferd: { hals: .86, halsStark: 1.3, halsAuf: .08, bogen: .12, kamm: .05, kopf: 1.0, kopfStark: 1.06, profil: -.4, ganasche: 1.1, ohr: .78, breit: 1.2, tief: 1.12, bauch: .015, abfall: .08, rist: -.02, bein: .87, beinStark: 1.08, roehre: 1.14, huf: 1.14, maehne: .13, voll: 1.2, schopf: .2, behang: .22, frisur: 'steh', schweif: 1.18, schweifVoll: 1.35 },
  Isländer: { hals: .86, halsStark: 1.16, halsAuf: .06, kamm: .008, kopf: 1.1, kopfStark: 1.08, profil: .1, ohr: .88, lang: 1.05, breit: 1.12, tief: 1.08, abfall: .17, kruppe: -.008, rist: -.012, bein: .87, beinStark: 1.03, roehre: 1.12, huf: 1.12, maehne: .48, voll: 1.45, beid: .6, welle: .45, schopf: .42, behang: .3, schweif: 1.32, schweifVoll: 1.45 },
  Shetlandpony: { hals: .74, halsStark: 1.42, halsAuf: .04, kamm: .03, kopf: 1.17, kopfStark: 1.14, profil: -.25, ganasche: 1.08, maul: .95, ohr: .68, ohrBreit: 1.15, auge: 1.12, lang: 1.02, breit: 1.34, tief: 1.27, bauch: .035, abfall: .1, rist: -.025, hinter: 1.06, bein: .665, beinStark: 1.12, roehre: 1.2, gelenke: 1.08, huf: 1.2, maehne: .58, voll: 1.9, beid: .7, welle: .3, schopf: .5, behang: .28, schweif: 1.38, schweifVoll: 1.6 },
  'Welsh-Pony': { hals: .93, halsStark: 1.03, halsAuf: .16, bogen: .2, kamm: .015, kopf: .95, profil: -.8, ganasche: 1.1, maul: .82, auge: 1.18, ohr: .76, lang: .97, breit: 1.07, tief: 1.04, bein: .935, trag: .2, maehne: .32, voll: .85, schopf: .26, schweif: 1.24, schweifVoll: 1.15 },
  'Deutsches Reitpony': { hals: .96, halsStark: .98, halsAuf: .1, bogen: .12, kopf: .92, profil: -.55, maul: .86, auge: 1.12, ohr: .85, breit: 1.02, bein: .975, beinStark: .96, maehne: .2, voll: .75, trag: .2, schweif: 1.14, schweifVoll: 1 },
  Connemara: { hals: .99, halsStark: 1.05, halsAuf: .12, bogen: .12, kopf: .95, profil: -.25, ohr: .82, lang: 1.05, breit: 1.1, tief: 1.07, bein: .91, roehre: 1.12, huf: 1.08, maehne: .34, voll: .95, schopf: .26, schweif: 1.24, schweifVoll: 1.15 },
  Konik: { hals: .86, halsStark: 1.18, halsAuf: -.08, kopf: 1.13, kopfStark: 1.08, profil: .12, ganasche: 1.08, ohr: .9, lang: 1.04, breit: 1.14, tief: 1.1, bauch: .035, abfall: .13, rist: -.02, bein: .87, roehre: 1.06, huf: 1.08, maehne: .36, voll: 1.25, beid: .45, welle: .1, schopf: .34, behang: .14, trag: -.2, schweif: 1.2, schweifVoll: 1.35 },
  'Camargue-Pferd': { hals: .87, halsStark: 1.05, halsAuf: .0, kopf: 1.14, kopfStark: 1.12, profil: .4, ganasche: 1.1, ohr: .78, ohrBreit: 1.15, lang: 1.04, breit: 1.08, tief: 1.07, abfall: .18, rist: .012, senke: .008, bein: .915, roehre: 1.14, gelenke: 1.1, huf: 1.24, maehne: .42, voll: 1.15, beid: .35, welle: .35, schopf: .34, trag: -.25, schweif: 1.28, schweifVoll: 1.2 },
};
/** Für ältere Aufrufe: Breite und Muster je Rasse. */
const RASSE_BILD: Record<string, { muster?: number; breit?: number }> = Object.fromEntries(Object.entries(RASSE_BAU).map(([r, b]) => [r, { breit: b.breit || 1, muster: RASSE_MUSTER[r] }]));

/** Alter in Stufen, damit gleiche Netze geteilt werden: Fohlen 6 bis 1, dann jung, erwachsen, alt. */
type Reife = string;
const reifeVon = (b: PferdBild): Reife => b.fohlen ? 'f' + klemm(Math.ceil(b.fohlen), 1, 6) : b.alter && b.alter < 5 ? 'j' : b.alter && b.alter >= 23 ? 'a2' : b.alter && b.alter >= 18 ? 'a1' : 'e';
const bauten = new Map<string, Koerperbau>();
function bauVon(b: PferdBild): Koerperbau {
  const reife = reifeVon(b), key = (b.rasse || '') + reife; let r = bauten.get(key); if (r) return r; r = { ...GRUNDBAU, ...(RASSE_BAU[b.rasse || ''] || {}) };
  if (reife[0] === 'f') { // Neugeborene stehen fast nur aus Beinen da. Bis zum Ende wächst alles in die Rasse hinein.
    const k = Math.pow(+reife[1] / 6, .8), m = (a: number, ziel: number) => misch(a, ziel, k), q = r; Object.assign(r, { hals: q.hals * m(1, .8), halsStark: q.halsStark * m(1, .74), halsAuf: q.halsAuf * m(1, .5) + k * .1, bogen: q.bogen * m(1, .2), kamm: q.kamm * m(1, 0), kopf: q.kopf * m(1, .87), kopfStark: q.kopfStark * m(1, 1.04), profil: q.profil * m(1, .4) - k * .7, ganasche: m(q.ganasche, .94), maul: q.maul * m(1, .84), auge: q.auge * m(1, 1.3), ohr: m(q.ohr, 1.12), tief: q.tief * m(1, .74), lang: q.lang * m(1, .72), breit: 1 + (q.breit - 1) * m(1, .4) - k * .24, bauch: q.bauch * (1 - k) - k * .012, rist: q.rist * (1 - k) - k * .02, senke: 0, kruppe: q.kruppe + k * .02, abfall: m(q.abfall, .06), spalt: q.spalt * (1 - k), hinter: m(q.hinter, .86), bein: m(q.bein, 1.27 * Math.sqrt(q.bein)), beinStark: q.beinStark * m(1, .84), roehre: q.roehre * m(1, .92), gelenke: q.gelenke * m(1, 1.1), huf: q.huf * m(1, .98), maehne: m(q.maehne, .06), voll: m(q.voll, .6), beid: k > .5 ? 0 : q.beid, welle: m(q.welle, 1), schopf: m(q.schopf, .05), behang: q.behang * m(1, .08), schweif: q.schweif * m(1, .3), schweifVoll: m(q.schweifVoll, .85), trag: m(q.trag, .3) });
  } else if (reife === 'j') Object.assign(r, { bein: r.bein * 1.03, tief: r.tief * .95, breit: r.breit * .92, halsStark: r.halsStark * .9, kamm: r.kamm * .5, kruppe: r.kruppe + .028, rist: r.rist - .008, bauch: r.bauch * .3, hinter: r.hinter * .95, maehne: r.maehne * .85, schweif: r.schweif * .92 });
  else if (reife[0] === 'a') { const k = reife === 'a2' ? 1 : .6; Object.assign(r, { senke: r.senke + .038 * k, rist: r.rist + .02 * k, bauch: r.bauch + .03 * k, halsStark: r.halsStark * (1 - .09 * k), kamm: r.kamm * (1 - .5 * k), halsAuf: r.halsAuf - .07 * k, hinter: r.hinter * (1 - .06 * k), gelenke: r.gelenke * (1 + .07 * k), kruppe: r.kruppe + .006 * k, abfall: r.abfall + .06 * k, voll: r.voll * (1 - .15 * k) }); }
  bauten.set(key, r); return r;
}
/** Eigene Frisur, sonst die typische der Rasse. Junge Fohlen tragen immer Flaum. */
const frisurVon = (b: PferdBild): Frisur => (b.fohlen || 0) > 2 ? 'steh' : b.frisur || bauVon(b).frisur;

// ---------------------------------------------------------------- Verformung

const rampe = (v: number, c: number, w = .006) => { const x = v - c; return .5 * (x + Math.sqrt(x * x + w)); }, glocke = (v: number, m: number, b: number) => { const q = (v - m) / b; return Math.exp(-q * q); };
/** Beinmitte in der Seitenansicht je Höhe, vorn und hinten. */
const BEINMITTE = [[[0, .53], [.05, .52], [.12, .486], [.165, .464], [.3, .47], [.5, .475], [.7, .48], [.95, .482]], [[0, -.745], [.05, -.757], [.12, -.79], [.165, -.822], [.3, -.832], [.48, -.836], [.58, -.834], [.7, -.785], [.82, -.7], [.95, -.65]]];
const pferdKurve = (t: number[][], v: number) => { if (v <= t[0][0]) return t[0][1]; for (let i = 1; i < t.length; i++) if (v < t[i][0]) return misch(t[i - 1][1], t[i][1], (v - t[i - 1][0]) / (t[i][0] - t[i - 1][0])); return t[t.length - 1][1]; };
const HALS_R = [.681, .732], HALS_L = .778;
/** Macht aus einem Punkt der Grundform den Punkt des einzelnen Pferds. kopf ist das Gewicht des Kopfknochens an dieser Stelle. */
type Verformung = (x: number, y: number, z: number, kopf: number) => V3;
function verformung(b: Koerperbau): Verformung {
  const H = (y: number) => b.bein * y + (b.tief - b.bein) * rampe(y, .92) + (1 - b.tief) * rampe(y, 1.55), h0 = H(0), X = (x: number) => x + (b.lang - 1) * (klemm(x, -.55, .5)), breitB = 1 + (b.breit - 1) * .62;
  const dicke = [[0, b.huf], [.075, b.huf], [.12, misch(b.gelenke, b.roehre, .5)], [.165, b.gelenke * Math.sqrt(b.roehre)], [.24, b.roehre], [.4, b.roehre], [.5, b.gelenke * Math.sqrt(b.beinStark)], [.6, misch(b.gelenke, b.beinStark, .6)], [.72, b.beinStark], [.95, 1 + (b.beinStark - 1) * .5], [1.1, 1]];
  const rumpf = (x: number, y: number, z: number): V3 => {
    const oben = glatt(1.12, 1.5, y), s = z < 0 ? -1 : 1, az = Math.abs(z); let xx = X(x), yy = H(y) - h0;
    if (y < 1.1) { const vorn = x > -.1, mitte = pferdKurve(BEINMITTE[vorn ? 0 : 1], y), f = pferdKurve(dicke, y), rand = vorn ? glatt(.26, .4, x) : glatt(-.36, -.44, x), g = 1 + (f - 1) * rand; xx = X(mitte) + (X(x) - X(mitte)) * g; const unten = glatt(1.14, .62, y), zb = .156 * breitB + (az - .156) * g, zr = az * b.breit * (x < -.3 ? 1 + (b.hinter - 1) * glatt(-.3, -.55, x) : 1); z = s * misch(zr, Math.abs(z) < .06 ? zb * glatt(0, .06, Math.abs(z)) : zb, unten * rand); }
    else z *= (1 + (b.breit - 1) * glatt(1.72, 1.5, y)) * (x < -.3 ? 1 + (b.hinter - 1) * glatt(-.3, -.55, x) : 1);
    yy += oben * (b.rist * glocke(x, .33, .12) - b.senke * glocke(x, .04, .27) + b.kruppe * glocke(x, -.48, .27)) - b.bauch * glatt(-.46, -.2, x) * glatt(.42, .22, x) * glatt(1.15, .95, y) - b.senke * .5 * glatt(-.46, -.15, x) * glatt(.42, .2, x) * (1 - oben);
    if (x < -.42) yy -= b.abfall * rampe(-x, .56, .01) * glatt(.95, 1.3, y); if (b.spalt && x < -.2) yy += b.spalt * glatt(-.22, -.45, x) * oben * (.016 * glocke(Math.abs(z), .13, .08) - .03 * glocke(z, 0, .045)); return [xx, yy, z];
  };
  // Hals: Maße entlang der Achse vom Widerrist zum Genick (u) und quer dazu (v)
  const cs = (w: number) => [Math.cos(w), Math.sin(w)], P = PK[1][1], p0 = rumpf(...P), quer = [-HALS_R[1], HALS_R[0]];
  const hals = (x: number, y: number, z: number): V3 => {
    const r = rumpf(x, y, z), dx = x - P[0], dy = y - P[1], u = dx * HALS_R[0] + dy * HALS_R[1], v = dx * quer[0] + dy * quer[1], m = glatt(-.12, .3, u); if (m <= 0) return r;
    const uk = klemm(u, 0, HALS_L), stark = 1 + (b.halsStark - 1) * misch(m * misch(.25, 1, glatt(.08, .42, u)), .85 * glatt(-.1, .56, u), glatt(0, .1, v)), uu = u + (b.hals - 1) * uk, vv = v * stark + b.kamm * Math.sin(klemm((uk - .04) / .74, 0, 1) * Math.PI) * glatt(-.02, .14, v); const hoch = glatt(.02, .14, v) * glatt(.85, .25, u), plus = vv - v; let ax = p0[0] + uu * HALS_R[0] + (v + plus * (1 - hoch)) * quer[0], ay = p0[1] + uu * HALS_R[1] + v * quer[1] + plus * misch(quer[1], 1, hoch); // Am Mähnenkamm vor dem Widerrist wächst der Hals nach oben, nicht nach hinten
    const w1 = b.halsAuf * glatt(-.02, misch(.5, .68, glatt(.05, .2, v)), u), [c, s] = cs(w1), ex = ax - p0[0], ey = ay - p0[1]; ax = p0[0] + ex - (ex * (1 - c) + ey * s) * (1 - .8 * hoch); ay = p0[1] + ex * s + ey * c;
    if (b.bogen) { const mu = .42 * b.hals, [c1, s1] = cs(b.halsAuf), qx = p0[0] + mu * (HALS_R[0] * c1 - HALS_R[1] * s1), qy = p0[1] + mu * (HALS_R[0] * s1 + HALS_R[1] * c1), [c2, s2] = cs(-b.bogen * glatt(.3, .85, u)), fx = ax - qx, fy = ay - qy; ax = qx + fx * c2 - fy * s2; ay = qy + fx * s2 + fy * c2; }
    const zz = z * (1 + (Math.sqrt(b.halsStark * b.halsStark * .5 + b.halsStark * .5) - 1) * m); return [misch(r[0], ax, m), misch(r[1], ay, m), misch(r[2], zz, m)];
  };
  const G = PK[3][1], g0 = hals(...G), kw = -b.halsAuf * .15 + b.halsAuf - b.bogen * .95, [kc, ks] = cs(kw);
  const kopf = (x: number, y: number, z: number): V3 => {
    const dx = x - KOPF_A[0], dy = y - KOPF_A[1]; let s = dx * KOPF_D[0] + dy * KOPF_D[1], h = -dx * KOPF_D[1] + dy * KOPF_D[0]; const nase = glatt(-.03, .035, h), gan = glocke(s, .19, .1), ma = 1 + (b.maul - 1) * glatt(.34, .52, s) + (b.maul < 1 ? (1 - b.maul) * .1 * glatt(.55, .64, s) : 0);
    h *= b.kopfStark * ma; z *= b.kopfStark * (1 + (ma - 1) * .8); if (h < 0) h *= 1 + (b.ganasche - 1) * gan; z *= 1 + (b.ganasche - 1) * .5 * gan;
    h += nase * (b.profil < 0 ? b.profil * .026 * glocke(s, .36, .11) - b.profil * .014 * glocke(s, .11, .08) : b.profil * (.024 * glocke(s, .36, .16) + .006 * glocke(s, .55, .08))); s *= b.kopf; h *= misch(b.kopf, 1, .25); z *= misch(b.kopf, 1, .25);
    const px = KOPF_A[0] + KOPF_D[0] * s - KOPF_D[1] * h - G[0], py = KOPF_A[1] + KOPF_D[1] * s + KOPF_D[0] * h - G[1]; return [g0[0] + px * kc - py * ks, g0[1] + px * ks + py * kc, z];
  };
  // Alle Rassen haben hier denselben Widerrist, die wahre Größe kommt aus der Figur.
  const q = 1.6 / rumpf(.34, 1.612, 0)[1];
  return (x, y, z, k) => { if (k >= .999) { const p = kopf(x, y, z); return [p[0] * q, p[1] * q, p[2] * q]; } const p = hals(x, y, z); if (k > .001) { const c = kopf(x, y, z); return [misch(p[0], c[0], k) * q, misch(p[1], c[1], k) * q, misch(p[2], c[2], k) * q]; } return [p[0] * q, p[1] * q, p[2] * q]; };
}
/** Neigung des Kopfs gegenüber der Grundform. */
const kopfWinkel = (b: Koerperbau) => b.halsAuf * .85 - b.bogen * .95;
