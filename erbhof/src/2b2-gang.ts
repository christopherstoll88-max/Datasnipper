// Wie sich das Pferd bewegt: Fußfolge der Gänge, Hufbahnen mit Gelenkrechnung, Übergänge, Stimmung, Ruhebewegungen, Schwung im Langhaar.
// Der Körper steht in 2b-pferd.ts. Rechte Seite ist z über 0. Alle Längen in Pferdemaßen, solange nichts anderes dabeisteht.
//
// Ein Huf wird über seine Zehe geführt: im Stand liegt sie fest auf dem Boden und wandert genau so schnell nach hinten, wie das Pferd vorwärts geht,
// in der Luft läuft sie auf einer Bahn zum nächsten Auffußen. Die Winkel der Beine folgen daraus.

type Gang = 'steht' | 'grast' | 'schritt' | 'trab' | 'galopp' | 'renn' | 'sprung' | 'piaffe' | 'verbeugen' | 'steigt' | 'spanisch' | 'rueck' | 'liegt' | 'toelt' | 'passage' | 'bockt';
type Ruhe = 'grasen' | 'doesen' | 'waelzen' | 'fellpflege' | 'schuetteln' | 'scharren' | 'kratzen' | 'fliegen' | 'gaehnen' | 'flehmen' | 'liegen' | 'schauen';
/** Wie es dem Pferd geht, jeder Wert von 0 bis 1. */
interface PferdStimmung { zufrieden: number; neugierig: number; muede: number; hungrig: number; aengstlich: number; genervt: number; verspielt: number; krank: number }
/** hand: 1 Rechtsgalopp, -1 Linksgalopp. tempo in Welteinheiten je Sekunde. tut und rest: Sekunden seit Beginn und bis zum Ende der Ruhebewegung. zu: Weltpunkt [x, z], der das Pferd interessiert. */
interface Pose { gang: Gang; phase: number; steig?: number; seit?: number; kopf?: number; sprungT?: number; hand?: 1 | -1; tempo?: number; ruhe?: Ruhe; tut?: number; rest?: number; stimmung?: PferdStimmung; zu?: [number, number] }

// ---------------------------------------------------------------- Gänge

/** Beine in der Reihenfolge vorn rechts, vorn links, hinten rechts, hinten links. auf: Taktpunkt des Auffußens, stand: Anteil des Takts am Boden [vorn, hinten],
 *  hub: Höhe der Zehe, knick: wie weit der Huf nach hinten klappt, vor: Mitte der Stützstrecke gegen die Ruhelage, feder: wie tief die Fessel durchsinkt. */
interface Takt { auf: [number, number, number, number]; stand: [number, number]; hub: [number, number]; knick: [number, number]; vor: [number, number]; feder: number; schmal: number }
const TAKT: Partial<Record<Gang, Takt>> = {
  schritt: { auf: [.74, .24, .5, 0], stand: [.62, .63], hub: [.1, .07], knick: [1.05, .75], vor: [-.02, .09], feder: .016, schmal: .85 },
  toelt: { auf: [.72, .22, .5, 0], stand: [.4, .45], hub: [.34, .13], knick: [1.5, .9], vor: [0, .12], feder: .03, schmal: .85 },
  trab: { auf: [.01, .51, .5, 0], stand: [.385, .375], hub: [.2, .15], knick: [1.5, 1.05], vor: [-.02, .09], feder: .045, schmal: .7 },
  galopp: { auf: [.755, .515, .5, .25], stand: [.34, .34], hub: [.24, .17], knick: [1.6, 1.15], vor: [-.02, .12], feder: .05, schmal: .7 },
  renn: { auf: [.75, .58, .37, .25], stand: [.25, .25], hub: [.3, .22], knick: [1.75, 1.35], vor: [0, .14], feder: .055, schmal: .6 },
  rueck: { auf: [0, .5, .53, .03], stand: [.6, .6], hub: [.07, .07], knick: [.5, .4], vor: [0, .10], feder: .012, schmal: 1 },
  piaffe: { auf: [0, .5, .51, .01], stand: [.56, .56], hub: [.27, .13], knick: [1.25, .8], vor: [-.04, .22], feder: .03, schmal: .9 },
  passage: { auf: [.02, .52, .5, 0], stand: [.45, .46], hub: [.3, .2], knick: [1.35, .95], vor: [-.02, .16], feder: .045, schmal: .8 },
  spanisch: { auf: [.74, .24, .5, 0], stand: [.6, .63], hub: [.3, .07], knick: [.9, .7], vor: [0, .10], feder: .014, schmal: .9 },
  bockt: { auf: [.3, .26, .92, .9], stand: [.42, .3], hub: [.2, .2], knick: [1.4, 1.1], vor: [0, .14], feder: .05, schmal: .9 },
};
/** Übliches Tempo je Gang in Welteinheiten je Sekunde, für ein Pferd der Größe 1. */
const GANG_NORM: Partial<Record<Gang, number>> = { schritt: .85, toelt: 2.4, trab: 1.95, galopp: 3.7, renn: 6.2, rueck: -.45, piaffe: .02, passage: .8, spanisch: .45, bockt: .5 };
/** Takte je Sekunde bei diesem Tempo, Größe 1. */
const GANG_TAKT: Partial<Record<Gang, (v: number) => number>> = { schritt: v => .4 + v * .78, toelt: v => 1.3 + v * .3, trab: v => .98 + v * .24, galopp: v => 1.15 + v * .2, renn: v => 1.4 + v * .155, rueck: v => .45 + v * .7, piaffe: () => .95, passage: () => .95, spanisch: v => .35 + v * .6, bockt: () => 1.5 };
/** Weg in Welteinheiten je vollem Takt (alle vier Beine einmal). Wer phase um Weg / schrittWeg weiterzählt, dessen Hufe rutschen nicht. Kleine Pferde machen kürzere, schnellere Tritte. */
function schrittWeg(gang: Gang, groesse = 1, tempo?: number): number { const f = GANG_TAKT[gang]; if (!f) return .8 * groesse; const w = Math.sqrt(groesse), v = tempo === undefined ? GANG_NORM[gang]! : tempo / w; return groesse * v / f(Math.abs(v)); }
/** So viele Takte vergehen in dt Sekunden bei Tempo v (Welteinheiten je Sekunde): phase += taktVor(…). dreh ist die Drehung in rad je Sekunde, damit die Beine auch beim Wenden auf der Stelle mittreten. */
const taktVor = (gang: Gang, groesse: number, v: number, dt: number, dreh = 0): number => { const w = Math.sqrt(groesse), f = GANG_TAKT[gang]; return f ? dt / w * f(Math.max(Math.abs(v), Math.abs(dreh) * .45 * groesse) / w) : 0; };
/** Wann im Takt welcher Huf aufkommt und wie schwer, für den Hufklang: [Taktpunkt, Gewicht]. */
const hufschlag = (gang: Gang): [number, number][] => { const t = TAKT[gang]; return t ? t.auf.map((a, i) => [a, i < 2 ? 1 : .8] as [number, number]).sort((a, b) => a[0] - b[0]) : []; };
/** Wie hoch es die Reiterin im Takt hebt, 0 bis 1: Leichttraben, Wiegen im Galopp, leichter Sitz. */
const sitzHub = (gang: Gang, phase: number): number => { const w = phase * Math.PI * 2; return gang === 'trab' ? .5 - .5 * Math.cos(w - .5) : gang === 'toelt' ? .06 : gang === 'galopp' ? .32 + .3 * Math.cos(w - .75) : gang === 'renn' ? .85 + .12 * Math.cos(w - .75) : gang === 'sprung' ? 1 : 0; };

// ---------------------------------------------------------------- Kanäle des Körpers

/** Alles, was nicht aus den Hufbahnen folgt: Rumpf, Hals, Gesicht, Schweif und je Bein eine freie Zehe (Gewicht, x, Höhe, Kipp, z). TF: freie Zehen gelten im Rumpf statt am Boden. */
const enum KN { Y, X, NICK, ROLL, GIER, H1, H2, K, HY, KY, KR, MAUL, LID, NUE, OZ, OD, OW, S1, S2, SX, TF, B0, ZAHL = 41 }
const BEIN = [7, 10, 13, 17] as const;
interface Bein { phi: number; luft: boolean; x: number; y: number; z: number; kipp: number; xs: number; zs: number; ks: number; u: number; hub: number; knick: number; sink: number; tritt: number; q: number; spaet: boolean; trag: number }
/** Maße aus f.gelenk, die die Gelenkrechnung braucht. */
interface PferdMass { sig: number; zeh: V3[]; huf: number[]; vL: [number, number]; vR: [number, number]; hL: [number, number, number]; hR: [number, number, number]; hs: number; hq: number; d0: number; n1: number; n2: number; nr1: number; nr2: number; maul: [number, number]; bein: number; tief: number }
class GangStand {
  neu = true; zeit = 0; phase = 0; versatz = 0; art = ''; gang: Gang = 'steht'; px = 0; pz = 0; blick = 0; bewegt = 0; vx = 0; vz = 0; vd = 0; weg = 1; brems = 0;
  beine: Bein[] = [0, 1, 2, 3].map(() => ({ phi: 0, luft: false, x: 0, y: 0, z: 0, kipp: 0, xs: 0, zs: 0, ks: 0, u: 0, hub: .1, knick: 1, sink: 0, tritt: 0, q: 0, spaet: false, trag: 1 }));
  ist = new Float64Array(KN.ZAHL); ziel = new Float64Array(KN.ZAHL); rest = new Float64Array(KN.ZAHL); restV = new Float64Array(KN.ZAHL); weich = 8;
  mass: PferdMass | null = null; keim: number; ohr = [0, 1].map(() => ({ z: .15, d: .1, nz: .15, nd: .1, t: 0 })); blinz = 0; wedelT = 0; wedelW = 0; wedelZ = 0; warteT = 0; mal = 0;
  sx = 0; sy = 0; sz = 0; svx = 0; svy = 0; svz = 0; q = [0, 0, 0, 0, 0, 0]; qv = [0, 0]; altY = 0; altVY = 0; altVX = 0; altKR = 0; stell: number[] = [0, .02, -.03, .05]; stellT = 0; teil = 0; teilAlt = 0; fehlt = 0;
  keim0: number;
  constructor(keim: number) { this.keim = keim; this.keim0 = keim % 997 / 71; this.blinz = 1.2 + this.zufall() * 4; this.wedelT = 2 + this.zufall() * 6; }
  zufall() { this.keim = (this.keim * 16807 + 11) % 2147483647; return this.keim / 2147483647; }
}
const GANG_STAND = new WeakMap<PferdFigur, GangStand>();
const gangStand = (f: PferdFigur): GangStand => { let s = GANG_STAND.get(f); if (!s) { s = new GangStand([...(f.bild.id || f.bild.name || 'x')].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) % 99991 + 1); GANG_STAND.set(f, s); } return s; };
/** Taktpunkt, in dem das Pferd wirklich ist. Weicht nach einem Gangwechsel von der übergebenen phase ab, weil die Beine dort weitermachen, wo sie gerade sind. */
const phaseVon = (f: PferdFigur): number => { const s = gangStand(f), p = s.phase + s.versatz; return p - Math.floor(p); };
/** Wind über dem Hof in Weltrichtung, k ist die Stärke 0 bis 1. Die Herde stellt ihn nach dem Wetter. */
const PFERDEWIND = { x: .92, z: .38, k: .25 };
const RUHIG: PferdStimmung = { zufrieden: .6, neugierig: .3, muede: 0, hungrig: 0, aengstlich: 0, genervt: 0, verspielt: 0, krank: 0 };
const bruch = (v: number) => v - Math.floor(v), welle = (t: number) => t * t * (3 - 2 * t), stufe = (a: number, b: number, v: number) => { const t = v <= a ? 0 : v >= b ? 1 : (v - a) / (b - a); return t * t * (3 - 2 * t); };
/** Weicher Verlauf durch Stützpunkte [Zeit, Wert]. */
const spur = (t: number, p: readonly (readonly [number, number])[]): number => { if (t <= p[0][0]) return p[0][1]; for (let i = 1; i < p.length; i++) if (t < p[i][0]) return p[i - 1][1] + (p[i][1] - p[i - 1][1]) * welle((t - p[i - 1][0]) / (p[i][0] - p[i - 1][0])); return p[p.length - 1][1]; };

const SOHLEN = new WeakMap<THREE.BufferGeometry, [number, number][]>();
/** Vorderster und hinterster Punkt der Sohle je Huf, aus dem Netz gelesen: darüber rollt der Huf ab. Reihenfolge wie in TAKT. */
function sohlen(f: PferdFigur): [number, number][] {
  const n = f.koerper.geometry; let r = SOHLEN.get(n); if (r) return r; r = [9, 12, 16, 20].map(i => [f.gelenk[i][0] - f.gelenk[i][1] * .09, f.gelenk[i][0] + f.gelenk[i][1] * .75]); const p = n.getAttribute('position'), k = n.getAttribute('skinIndex'), w = n.getAttribute('skinWeight'), e = r.map(q => [(q[0] + q[1]) / 2, (q[0] + q[1]) / 2, 0]), hoch = f.gelenk[9][1] * .05;
  if (p && k && w) for (let i = 0; i < p.count; i++) { if (p.getY(i) > hoch) continue; const j = [9, 12, 16, 20].indexOf(k.getX(i)); if (j < 0 || w.getX(i) < .6) continue; const x = p.getX(i), q = e[j]; if (Math.abs(x - q[0]) > f.gelenk[9][1] * 2) continue; q[0] = Math.min(q[0], x); q[1] = Math.max(q[1], x); q[2]++; }
  r.forEach((q, j) => { if (e[j][2] > 3) { q[0] = e[j][0]; q[1] = e[j][1]; } }); SOHLEN.set(n, r); return r;
}
function pferdMass(f: PferdFigur): PferdMass {
  const g = f.gelenk, w = (a: number, b: number) => Math.atan2(g[b][1] - g[a][1], g[b][0] - g[a][0]), l = (a: number, b: number) => Math.hypot(g[b][0] - g[a][0], g[b][1] - g[a][1]), ks = Math.hypot(g[23][0] - g[3][0], g[23][1] - g[3][1]) / .2147;
  const so = sohlen(f), zeh = [9, 12, 16, 20].map((i, j) => [so[j][1], 0, g[i][2]] as V3); return {
    sig: 0, zeh, huf: so.map(q => q[1] - q[0]), vL: [l(7, 8), l(8, 9)], vR: [w(7, 8), w(8, 9)], hL: [l(13, 14), l(14, 15), l(15, 16)], hR: [w(13, 14), w(14, 15), w(15, 16)], hs: l(14, 16), hq: l(13, 16), d0: l(13, 14) + l(14, 15) + l(15, 16),
    n1: l(1, 2), n2: l(2, 3), nr1: w(1, 2), nr2: w(2, 3), maul: [.41 * ks, -.42 * ks], bein: g[7][1] / 1.12, tief: g[0][1] };
}
const massSig = (g: V3[]) => g[7][1] * 3 + g[8][1] * 5 + g[9][1] * 7 + g[13][1] * 11 + g[14][1] * 13 + g[15][1] * 17 + g[16][1] * 19 + g[2][1] * 23 + g[3][0] * 29 + g[3][1] * 31 + g[23][1] * 37 + g[7][0] * 41 + g[13][0] * 43 + g[1][1] * 47;

// ---------------------------------------------------------------- Haltung des Körpers

/** Stellt Hals und Kopf so, dass das Maul bei (mx, my) liegt; kopf ist die Neigung des Kopfes gegen die Ruhelage, alles aufrecht vor dem Pferd gerechnet. */
function maulZu(Z: Float64Array, M: PferdMass, g: V3[], mx: number, my: number, kopf: number, w = 1) {
  const c = Math.cos(kopf), s = Math.sin(kopf), nz = Z[KN.NICK], cn = Math.cos(nz), sn = Math.sin(nz), bx = g[1][0] * cn - (g[1][1] - g[0][1]) * sn + Z[KN.X], by = g[0][1] + Z[KN.Y] + g[1][0] * sn + (g[1][1] - g[0][1]) * cn;
  const dx = mx - M.maul[0] * c + M.maul[1] * s - bx, dy = my - M.maul[0] * s - M.maul[1] * c - by, D = klemm(Math.hypot(dx, dy), Math.abs(M.n1 - M.n2) + .05, (M.n1 + M.n2) * .9995), r = Math.atan2(dy, dx), a = Math.acos(klemm((M.n1 * M.n1 + D * D - M.n2 * M.n2) / (2 * M.n1 * D), -1, 1)), t1 = r + a, ex = Math.cos(r) * D - Math.cos(t1) * M.n1, ey = Math.sin(r) * D - Math.sin(t1) * M.n1, h1 = t1 - M.nr1 - nz, h2 = Math.atan2(ey, ex) - M.nr2 - nz;
  Z[KN.H1] += (h1 - Z[KN.H1]) * w; Z[KN.H2] += (h2 - h1 - Z[KN.H2]) * w; Z[KN.K] += (kopf - nz - h2 - Z[KN.K]) * w;
}
/** Freie Zehe: dx gegen die Ruhelage, Höhe, Kipp, dz. */
function frei(Z: Float64Array, i: number, x: number, y: number, kipp: number, z = 0, w = 1) { const b = KN.B0 + i * 5; Z[b] = w; Z[b + 1] = x; Z[b + 2] = y; Z[b + 3] = kipp; Z[b + 4] = z; }
/** Rechnet eine Lage am Boden in den gekippten Rumpf um, dx gegen die Ruhelage der Zehe i. */
function imRumpf(Z: Float64Array, M: PferdMass, i: number, dx: number, y: number): [number, number] { const n = Z[KN.NICK], c = Math.cos(n), s = Math.sin(n), x = M.zeh[i][0] + dx - Z[KN.X], h = y - M.tief - Z[KN.Y]; return [x * c + h * s - M.zeh[i][0], -x * s + h * c + M.tief]; }

/** Rumpf, Hals und Kopf in den Gängen. p ist der Taktpunkt, h die Galopphand. */
function haltungGang(Z: Float64Array, M: PferdMass, S: GangStand, gang: Gang, p: number, h: number, o: Pose, zeit: number) {
  const W = Math.PI * 2, c1 = (a: number) => Math.cos(W * (p - a)), c2 = (a: number) => Math.cos(2 * W * (p - a));
  switch (gang) {
    // Schritt: Widerrist hoch über dem stehenden Vorderbein, Kruppe und Kopf im Gegentakt, zweimal je Takt
    case 'schritt': case 'spanisch': { const q = c2(.05); Z[KN.Y] = -.02 + .003 * q; Z[KN.NICK] = .024 * q; Z[KN.ROLL] = .026 * c1(.31); Z[KN.GIER] = .018 * c1(.06); Z[KN.H1] = -.17 - .07 * q; Z[KN.H2] = -.1 - .03 * q; Z[KN.K] = .07 + .05 * q; Z[KN.HY] = -.035 * c1(.06); Z[KN.SX] = .16 * c1(.36); if (gang === 'spanisch') { Z[KN.NICK] += .04; Z[KN.H1] = .16; Z[KN.H2] = .08; Z[KN.K] = -.5; } break; }
    case 'rueck': { const q = c2(.3); Z[KN.Y] = -.045 + .006 * q; Z[KN.NICK] = .035; Z[KN.H1] = -.02 + .02 * q; Z[KN.H2] = .02; Z[KN.K] = -.22; Z[KN.ROLL] = .015 * c1(.3); break; }
    // Trab: tief in der Mitte der Stütze, hoch in der Schwebe, Kopf ruhig
    case 'trab': { const q = c2(.19); Z[KN.Y] = -.045 - .034 * q; Z[KN.NICK] = .008 * c2(.1); Z[KN.ROLL] = .014 * c1(.7); Z[KN.H1] = -.02 + .022 * c2(.27); Z[KN.H2] = .01; Z[KN.K] = -.05 - .015 * c2(.27); Z[KN.S1] = -.38 - .05 * c2(.3); Z[KN.S2] = -.2; Z[KN.SX] = .07 * c1(.2); break; }
    case 'toelt': { Z[KN.Y] = -.05 - .006 * c2(.2); Z[KN.NICK] = .035 + .008 * c2(.2); Z[KN.H1] = .16; Z[KN.H2] = .12 + .012 * c2(.1); Z[KN.K] = -.3; Z[KN.ROLL] = .012 * c1(.31); Z[KN.S1] = -.42; Z[KN.S2] = -.22; Z[KN.SX] = .14 * c1(.3); break; }
    case 'piaffe': case 'passage': { const q = c2(.24), a = gang === 'passage' ? 1 : 0; Z[KN.Y] = -.075 + a * .015 - (.014 + a * .022) * q; Z[KN.NICK] = .085 - a * .03 + .008 * q; Z[KN.H1] = .2; Z[KN.H2] = .1; Z[KN.K] = -.52 - .015 * q; Z[KN.ROLL] = .014 * c1(.7); Z[KN.S1] = -.4; Z[KN.S2] = -.2; Z[KN.SX] = .1 * c1(.2); break; }
    // Galopp: Kruppe senkt sich, wenn die Hinterhand auffußt; Vorhand tief über dem führenden Vorderbein; am höchsten kurz nach dem Abheben
    case 'galopp': { Z[KN.Y] = -.05 + .05 * c1(.12); Z[KN.NICK] = .005 + .088 * c1(.33); Z[KN.ROLL] = -.02 * h * c1(.6); Z[KN.GIER] = -.02 * h; Z[KN.H1] = -.09 - .075 * c1(.3); Z[KN.H2] = -.06 - .05 * c1(.36); Z[KN.K] = .06 + .05 * c1(.4); Z[KN.S1] = -.75 + .12 * c1(.3); Z[KN.S2] = -.36 + .1 * c1(.15); Z[KN.SX] = .05 * c1(.5); break; }
    case 'renn': { Z[KN.Y] = -.085 + .035 * c1(.12); Z[KN.NICK] = -.005 + .075 * c1(.32); Z[KN.ROLL] = -.015 * h * c1(.6); Z[KN.H1] = -.36 - .085 * c1(.3); Z[KN.H2] = -.13 - .05 * c1(.38); Z[KN.K] = .27 + .06 * c1(.4); Z[KN.S1] = -1.02 + .1 * c1(.3); Z[KN.S2] = -.42 + .1 * c1(.15); break; }
    // Buckeln: Vorhand steht, Hinterhand schlägt aus, Kopf zwischen die Beine
    case 'bockt': { const k = Math.max(0, c1(.52)) ** 2, v = Math.max(0, c1(.06)); Z[KN.NICK] = .24 * v - .52 * k; Z[KN.Y] = -.05 + .27 * k + .05 * v; Z[KN.X] = -.04 * k; Z[KN.ROLL] = .1 * k * Math.sin(Math.floor(o.phase) * 2.4); Z[KN.H1] = -.3 - .3 * k + .2 * v; Z[KN.H2] = -.25 * k; Z[KN.K] = -.15 - .15 * k; Z[KN.S1] = -.9 - .5 * k; Z[KN.S2] = -.4; for (const i of [2, 3]) { const u = stufe(.28, .5, p) * (1 - stufe(.62, .84, p)); frei(Z, i, -.8 - .12 * (i - 2), .98 + .1 * (i - 2), -1.45, 0, u); } break; }
    case 'sprung': {
      const t = klemm(o.sprungT ?? .5, 0, 1); Z[KN.NICK] = spur(t, [[0, .44], [.25, .3], [.5, .02], [.8, -.3], [1, -.34]]); Z[KN.Y] = spur(t, [[0, .02], [.4, .03], [1, 0]]); Z[KN.H1] = spur(t, [[0, -.1], [.45, -.42], [1, .1]]); Z[KN.H2] = spur(t, [[0, -.08], [.45, -.2], [1, .1]]); Z[KN.K] = spur(t, [[0, .1], [.45, .3], [1, .12]]); Z[KN.S1] = -.7; Z[KN.S2] = -.3; Z[KN.TF] = 1;
      for (let i = 0; i < 4; i++) { const f = (i === 0) === (h > 0) ? 1 : 0;
        if (i < 2) { const e = imRumpf(Z, M, i, .34 + .2 * f, .03 + .1 * f); frei(Z, i, spur(t, [[0, .14 + f * .06], [.4, .1 + f * .04], [.7, .3], [1, e[0]]]), spur(t, [[0, .5 + f * .06], [.3, .66], [.55, .6], [1, e[1]]]), spur(t, [[0, -1.7], [.35, -2.3], [.6, -1.7], [.9, .1], [1, .05]]), 0); }
        else { const g = (i === 2) === (h > 0) ? 1 : 0, a = imRumpf(Z, M, i, -.42 - .1 * (1 - g), 0); frei(Z, i, spur(t, [[0, a[0]], [.25, -.55], [.6, -.2], [1, .26 + g * .08]]), spur(t, [[0, a[1]], [.25, .32], [.6, .6], [1, .34 - g * .06]]), spur(t, [[0, -.7], [.25, -1.7], [.6, -1.9], [1, -.5]]), 0); } }
      break; }
    case 'verbeugen': { const t = o.sprungT ?? 1; Z[KN.NICK] = -.4 * t; Z[KN.Y] = -.2 * t; Z[KN.X] = -.12 * t; Z[KN.H1] = -.2 * t; Z[KN.H2] = -.12 * t; Z[KN.K] = -.45 * t; frei(Z, 0, -.42 * t, .06 * t, -1.5 * t, 0, stufe(0, .3, t)); frei(Z, 1, .58 * stufe(0, .8, t), .07 * Math.sin(Math.PI * Math.min(1, t / .8)) + Math.sin(.12 * t) * M.huf[1], .12 * t, 0, stufe(0, .15, t)); break; }
    case 'steigt': { const t = o.sprungT ?? 1; Z[KN.NICK] = .78 * t; Z[KN.Y] = .2 * t; Z[KN.X] = -.04 * t; Z[KN.H1] = -.2 * t; Z[KN.H2] = -.1 * t; Z[KN.K] = -.45 * t; Z[KN.S1] = -.35 * t; Z[KN.TF] = 0; for (const i of [0, 1]) { const w = Math.sin(zeit * 5.2 + i * 2.2) * .07 * t, e = [.34 + i * .1 + w, 1.02 + i * .12 + w]; frei(Z, i, e[0] * t, e[1] * t, (-1.2 + w * 3) * t, 0, stufe(0, .25, t)); } break; }
  }
  void S;
}

/** Haltung in Ruhe. t zählt die Sekunden seit Beginn, r die bis zum Ende. Setzt auch die Standplätze der Hufe. */
function haltungRuhe(Z: Float64Array, M: PferdMass, g: V3[], S: GangStand, ruhe: Ruhe | undefined, t: number, r: number, o: Pose, zeit: number, st: PferdStimmung) {
  const n = S.keim0, st4 = S.stell, a = zeit * .5 + n; S.teil = 0; for (let i = 0; i < 4; i++) st4[i] = [0, .03, -.03, .06][(i + (S.stellT & 1)) % 4 | 0]; void st;
  // Stehen: Hals etwas unter der Waagerechten, kleines Wiegen von Bein zu Bein
  Z[KN.H1] = -.13 + Math.sin(a) * .02; Z[KN.H2] = -.07; Z[KN.K] = .02 + Math.sin(zeit * .37 + n) * .03; Z[KN.ROLL] = Math.sin(zeit * .23 + n) * .008; Z[KN.X] = Math.sin(zeit * .19 + n * 2) * .008;
  switch (ruhe) {
    case 'grasen': { // Maul am Boden, rupfen mit kleinem Ruck, alle paar Sekunden setzt ein Vorderbein um
      const z = t * .9 + n, b = bruch(z), ruck = stufe(.55, .7, b) * (1 - stufe(.72, 1, b)), weg = Math.sin(t * .31 + n) * .6 + Math.sin(t * .13 + n * 3) * .4, m = Math.floor(t / 6.5 + n) & 1; st4[0] = m ? .2 : -.16; st4[1] = m ? -.16 : .2; Z[KN.NICK] = -.045; Z[KN.Y] = -.03; Z[KN.H1] = -1.05; Z[KN.H2] = -.3; Z[KN.HY] = weg * .26; Z[KN.KY] = weg * .12;
      maulZu(Z, M, g, M.zeh[0][0] + .3 + ruck * -.03, .03 + ruck * .035, -.74 + ruck * .09); Z[KN.KR] = Math.sin(t * 1.1 + n) * .05; Z[KN.MAUL] = .02 + .045 * Math.max(0, Math.sin(b * Math.PI * 2)); Z[KN.NUE] = .15; Z[KN.LID] = .12; break; }
    case 'doesen': { // Hinterbein entlastet: Zehe auf dem Boden, Hüfte fällt ab, Hals sinkt, Unterlippe hängt
      const i = (Math.floor(t / 38 + n) & 1) + 2, s = i === 2 ? 1 : -1, nick = Math.max(0, Math.sin(t * .21 + n)) ** 6; S.teil = i; Z[KN.ROLL] = .055 * s; Z[KN.Y] = -.022; Z[KN.NICK] = .02; Z[KN.X] = -.015; Z[KN.H1] = -.5 - nick * .1 + Math.sin(t * .8) * .012; Z[KN.H2] = -.12 - nick * .06; Z[KN.K] = .2 - nick * .1; Z[KN.MAUL] = .025; Z[KN.LID] = .8 + .2 * stufe(-.2, .4, Math.sin(t * .17 + n)); Z[KN.HY] = Math.sin(t * .1 + n) * .08; st4[i] = 0; st4[5 - i] = -.02; frei(Z, i, .17, .004, -.62, -.02 * s); Z[KN.OW] = .85; Z[KN.OZ] = .45; Z[KN.OD] = .95; break; }
    case 'fellpflege': { // Kopf am Widerrist des Nachbarn, knabbern
      const s = Math.sign(o.seit || 1), k = Math.sin(t * 13), v = Math.sin(t * .9 + n) * .5 + Math.sin(t * .37) * .5; Z[KN.H1] = -.1 + v * .05; Z[KN.H2] = -.1; Z[KN.K] = -.05 + k * .03; Z[KN.HY] = s * (.95 + v * .07); Z[KN.KY] = s * .5; Z[KN.KR] = s * .12; Z[KN.MAUL] = .035 + .025 * k; Z[KN.X] = .02 * v; Z[KN.LID] = .5; Z[KN.OW] = .7; Z[KN.OZ] = .35; Z[KN.OD] = .8; Z[KN.NUE] = .3; break; }
    case 'schuetteln': { // läuft vom Kopf zum Schweif durch
      const e = (a0: number) => stufe(a0, a0 + .3, t) * (1 - stufe(a0 + .9, a0 + 1.5, t)), w = t * 34; Z[KN.NICK] = -.03; Z[KN.Y] = -.045 * e(.1); Z[KN.H1] = -.42; Z[KN.H2] = -.12; Z[KN.K] = .1; Z[KN.KR] = Math.sin(w) * .55 * e(.1); Z[KN.HY] = Math.sin(w - .6) * .13 * e(.15); Z[KN.ROLL] = Math.sin(w - 1.5) * .085 * e(.35); Z[KN.SX] = Math.sin(w - 2.6) * .5 * e(.6); Z[KN.LID] = .75 * e(0); Z[KN.OW] = .8; Z[KN.OZ] = .5 + Math.sin(w) * .5 * e(.1); Z[KN.OD] = .8; st4[0] = .08; st4[1] = -.06; st4[2] = -.08; st4[3] = .08; break; }
    case 'scharren': { // Vorderbein greift vor, der Huf kratzt über den Boden zurück
      const i = n % 1 > .5 ? 1 : 0, u = bruch(t * 1.15), x = spur(u, [[0, -.12], [.3, .3], [.42, .4], [.8, -.12], [1, -.12]]), y = spur(u, [[0, .0], [.14, .16], [.3, .24], [.44, .0], [.8, 0], [1, .0]]); Z[KN.X] = -.045; Z[KN.NICK] = .015; Z[KN.H1] = -.62 + .05 * Math.sin(u * 6.28); Z[KN.H2] = -.2; Z[KN.K] = -.12; Z[KN.HY] = i ? -.1 : .1; frei(Z, i, x, y + .004, spur(u, [[0, -.6], [.16, -1.1], [.4, -.1], [.8, -.55], [1, -.6]])); Z[KN.OW] = .5; Z[KN.OZ] = .1; Z[KN.OD] = .1; break; }
    case 'kratzen': { // Kopf reibt am vorgestellten Vorderbein
      const i = n % 1 > .5 ? 1 : 0, s = i ? -1 : 1, v = Math.sin(t * 9); st4[i] = .3; st4[1 - i] = -.06; Z[KN.NICK] = -.05; Z[KN.Y] = -.03; Z[KN.X] = -.03; Z[KN.HY] = s * .2; Z[KN.KY] = s * .12; Z[KN.H1] = -1; Z[KN.H2] = -.3; maulZu(Z, M, g, M.zeh[0][0] + .12 + v * .02, .5 + v * .085, -.95 + v * .1); Z[KN.KR] = s * .35; Z[KN.LID] = .7; Z[KN.OW] = .7; Z[KN.OZ] = .6; Z[KN.OD] = .6; break; }
    case 'fliegen': { // Schweif schlägt, die Haut zuckt, ein Huf stampft auf, der Kopf wirft
      const u = bruch(t / 2.6), i = Math.floor(t / 2.6) % 2 ? 2 : 1, w = stufe(.08, .16, u) * (1 - stufe(.3, .42, u)), h2 = stufe(.5, .56, u) * (1 - stufe(.66, .8, u)); Z[KN.SX] = Math.sin(t * 6.2) * (1.05 + .3 * Math.sin(t * 1.7)); Z[KN.S1] = -.25; Z[KN.S2] = -.2; Z[KN.ROLL] = Math.sin(t * 55) * .012 * stufe(.2, .5, Math.sin(t * 2.9)); Z[KN.HY] = h2 * .7 * (i === 2 ? 1 : -1); Z[KN.H1] = -.12 - h2 * .12; Z[KN.K] = Math.sin(t * 21) * .14 * h2; Z[KN.KR] = Math.sin(t * 19) * .2 * h2; frei(Z, i, .06 * w, .3 * w, -.8 * w, 0, stufe(0, .4, w)); Z[KN.OW] = .6; Z[KN.OZ] = .7 + .2 * Math.sin(t * 17); Z[KN.OD] = .5; break; }
    case 'gaehnen': { const e = stufe(.2, 1.1, t) * (1 - stufe(2.7, 3.6, t)), v = Math.sin(t * 3.4) * e; Z[KN.H1] = -.24 + e * .02; Z[KN.H2] = -.1 + .08 * e; Z[KN.K] = .06 + .42 * e; Z[KN.KR] = v * .16; Z[KN.HY] = v * .08; Z[KN.MAUL] = .04 + .42 * e; Z[KN.LID] = .3 + .65 * e; Z[KN.NUE] = .5 * e; Z[KN.OW] = .9; Z[KN.OZ] = .3 + .55 * e; Z[KN.OD] = .8; break; }
    case 'flehmen': { const e = stufe(.3, 1.2, t) * (1 - stufe(Math.max(1.3, t + r - 1.1), Math.max(1.4, t + r - .1), t)); Z[KN.H1] = -.1 + .3 * e; Z[KN.H2] = -.06 + .16 * e; Z[KN.K] = .05 + .5 * e + Math.sin(t * 1.9) * .03 * e; Z[KN.HY] = Math.sin(t * 1.1) * .1 * e; Z[KN.MAUL] = .13 * e; Z[KN.NUE] = e; Z[KN.LID] = .45 * e; Z[KN.OW] = .8; Z[KN.OZ] = .35; Z[KN.OD] = .75; break; }
    case 'schauen': { // Kopf hoch, Ohren gespitzt, wendet den Blick ruckweise
      const u = t / 2.4 + n, k0 = Math.floor(u), w = (i: number) => (i & 1 ? 1 : -1) * (.15 + .75 * rausch(i * 3.7 + Math.floor(n * 50))), q = w(k0) + (w(k0 + 1) - w(k0)) * stufe(.72, .92, u - k0); Z[KN.H1] = .2; Z[KN.H2] = .14; Z[KN.K] = -.1; Z[KN.HY] = q * .75; Z[KN.KY] = q * .35; Z[KN.NICK] = .015; Z[KN.NUE] = .7; Z[KN.S1] = -.3; Z[KN.OW] = .9; Z[KN.OZ] = -.08; Z[KN.OD] = .02; st4[0] = .08; st4[1] = -.05; break; }
    case 'liegen': { liegeHaltung(Z, M, g, S, t, r, zeit); break; }
    case 'waelzen': { waelzHaltung(Z, M, g, S, t, zeit); break; }
  }
}
/** Hinlegen in drei Sekunden: erst die Vorderbeine, dann die Hinterhand. Aufstehen umgekehrt: Vorderbeine strecken, dann drückt die Hinterhand hoch. l von 0 (steht) bis 1 (liegt), auf: Weg zurück. */
function liegeStufe(Z: Float64Array, M: PferdMass, l: number, auf: boolean, s: number) {
  const T = M.tief - .35, vorn = auf ? spur(l, [[0, 0], [.3, .02], [.62, .42], [1, 1]]) : spur(l, [[0, 0], [.4, .62], [.7, .86], [1, 1]]), hint = auf ? spur(l, [[0, 0], [.35, .55], [.55, .95], [1, 1]]) : spur(l, [[0, 0], [.4, .16], [.8, .9], [1, 1]]);
  const dv = -T * vorn, dh = -T * hint; Z[KN.Y] = (dv + dh) / 2; Z[KN.NICK] = Math.asin(klemm((dv - dh) / 1.08, -.8, .8)); Z[KN.X] = -.2 * stufe(0, 1, l); Z[KN.TF] = 0; Z[KN.ROLL] = .1 * s * stufe(.75, 1, l);
  const fv = auf ? stufe(.55, .85, l) : stufe(.05, .3, l), fh = auf ? stufe(.35, .7, l) : stufe(.35, .75, l);
  // Vorderbeine: Karpus am Boden, Röhre darunter eingeschlagen. Beim Aufstehen stemmen sie sich schräg nach vorn.
  for (const i of [0, 1]) { const w = i ? -1 : 1, vor = auf ? stufe(.1, .4, l) * (1 - fv) : 0; frei(Z, i, misch(.38 * vor, misch(-.62, -.36 - (w === s ? .06 : 0), stufe(.4, 1, l)), fv), .08 * fv + .3 * vor * (1 - vor), -2.2 * fv, 0, Math.max(fv, stufe(0, .1, l))); }
  for (const i of [2, 3]) { const w = i === 2 ? 1 : -1; frei(Z, i, .42 * fh + (w === s ? .1 : 0) * fh, (.02 + Math.sin(.4) * M.huf[i]) * fh + .2 * Math.sqrt(fh * (1 - fh)), .4 * fh, .1 * s * fh, stufe(.1, .3, l)); }
}
function liegeHaltung(Z: Float64Array, M: PferdMass, g: V3[], S: GangStand, t: number, r: number, zeit: number) {
  const s = S.keim0 % 1 > .5 ? 1 : -1, auf = r < 2.6, l = auf ? klemm(r / 2.6, 0, 1) : klemm(t / 3.2, 0, 1); liegeStufe(Z, M, l, auf, s); const w = stufe(.75, 1, l), nick = Math.max(0, Math.sin(zeit * .3 + S.keim0)) ** 4; Z[KN.H1] = misch(auf ? .05 : -.5, -.08 - .16 * nick, w); Z[KN.H2] = misch(-.1, -.1, w); Z[KN.K] = misch(.1, .0 - nick * .12, w); Z[KN.HY] = -.18 * s * w + Math.sin(zeit * .17) * .2 * w; Z[KN.LID] = .35 + .4 * nick; Z[KN.OW] = .6; Z[KN.OZ] = .25; Z[KN.OD] = .6; Z[KN.SX] = .35 * s * w; Z[KN.MAUL] = .03 + .04 * Math.max(0, Math.sin(zeit * 5)) * (1 - nick); void g;
}
const WAELZ_DAUER = 15.5;
/** Wälzen: hinlegen, auf die Seite, auf dem Rücken scheuern, zurück, aufstehen, schütteln. */
function waelzHaltung(Z: Float64Array, M: PferdMass, g: V3[], S: GangStand, t: number, zeit: number) {
  const s = S.keim0 % 1 > .5 ? 1 : -1; if (t > 13.4) { haltungRuhe(Z, M, g, S, 'schuetteln', t - 13.4, 9, { gang: 'steht', phase: 0 }, zeit, RUHIG); S.teil = 3; return; } S.teil = t < .9 ? 1 : 2;
  const auf = t > 10.4, l = auf ? 1 - klemm((t - 10.4) / 2.6, 0, 1) : klemm((t - .7) / 2.6, 0, 1); liegeStufe(Z, M, l, auf, s); if (t < .9) { Z[KN.H1] = -.85; Z[KN.H2] = -.3; maulZu(Z, M, g, M.zeh[0][0] + .32, .06, -.7, 1); return; }
  const seite = stufe(3.2, 4.2, t) * (1 - stufe(9, 10.1, t)), rueck = spur(t, [[4.2, 0], [5, 1], [5.6, .45], [6.3, 1.05], [7, .6], [7.8, 1.1], [8.4, .3], [9, 0]]), wind = Math.sin(t * 7.5) * rueck; Z[KN.ROLL] += s * (1.36 * seite + 1.5 * rueck); Z[KN.Y] += -.05 * seite + .1 * rueck + .07 * seite * (1 - seite) * 4 * (1 - rueck); Z[KN.GIER] = wind * .09; Z[KN.TF] = seite;
  Z[KN.H1] = misch(-.35, -.32, seite) - .42 * rueck + .1 * wind; Z[KN.H2] = misch(-.15, .06, seite); Z[KN.K] = misch(.1, .15, seite) - .3 * rueck; Z[KN.HY] = wind * .28; Z[KN.KR] = 0; Z[KN.LID] = .3 + .5 * rueck; Z[KN.OW] = .7; Z[KN.OZ] = .5; Z[KN.OD] = .5; Z[KN.MAUL] = .12 * rueck; Z[KN.SX] = wind * .4;
  if (seite > .01) for (let i = 0; i < 4; i++) { const b = KN.B0 + i * 5, q = Math.sin(t * 4.3 + i * 1.9) * rueck, v = i < 2; Z[b] = 1; Z[b + 1] = misch(Z[b + 1], v ? .16 + q * .14 : .24 + q * .16, seite); Z[b + 2] = misch(Z[b + 2], v ? .46 + q * .1 : .4 + q * .1 - (i & 1) * .05, seite); Z[b + 3] = misch(Z[b + 3], v ? -1.7 + q * .3 : -.9 + q * .3, seite); Z[b + 4] = 0; }
}

// ---------------------------------------------------------------- Beine

/** Zehe in der Luft: u von 0 (Abheben) bis 1 (Auffußen). Der Huf klappt nach dem Abheben nach hinten und setzt mit dem Ballen zuerst auf. */
function schwinge(b: Bein, u: number, xl: number, zl: number, m: number, v: number, vorn: boolean, huf: number) {
  // v: Tempo des Bodens unter dem Pferd. Direkt nach dem Abheben und kurz vor dem Auffußen läuft die Zehe mit dem Boden mit, sonst schlurft sie.
  const u2 = u * u, u3 = u2 * u, w = 1 - u; b.x = (2 * u3 - 3 * u2 + 1) * b.xs + (u3 - 2 * u2 + u) * m * .5 + (3 * u2 - 2 * u3) * xl + (u3 - u2) * m - (v + m * .5) * u * w ** 11 + (v + m) * w * u ** 10; b.z = b.zs + (zl - b.zs) * welle(u);
  b.kipp = u < .34 ? b.ks + (-b.knick - b.ks) * welle(u / .34) : -b.knick + (b.knick + .1) * stufe(.34, .93, u); b.y = b.hub * Math.sin(Math.PI * u ** (vorn ? .8 : .74)) * (1 - Math.exp(-u * 24)) + .018 * (1 - (2 * u - 1) ** 20) + Math.max(0, Math.sin(b.kipp)) * huf;
}
/** Stellt Rumpf, Beine, Hals, Gesicht und Schweif. phase zählt Takte (siehe schrittWeg), zeit läuft in Sekunden weiter; dt nur angeben, wenn zeit keine Sekunden sind.
 *  Gangwechsel, Anhalten und Wechsel der Ruhebewegung gehen von selbst weich ineinander über. */
function stellePferd(f: PferdFigur, o: Pose, zeit: number, dtVon?: number) {
  const S = gangStand(f), k = f.knochen, g = f.gelenk, innen = k[0].parent!, s = innen.scale.x || PFERD_MASS, sq = innen.scale.z || s, sig = massSig(g); if (!S.mass || S.mass.sig !== sig) { S.mass = pferdMass(f); S.mass.sig = sig; }
  const M = S.mass, st = o.stimmung || RUHIG, gang: Gang = o.gang === 'grast' || o.gang === 'liegt' ? 'steht' : o.gang, ruhe: Ruhe | undefined = o.ruhe || (o.gang === 'grast' ? 'grasen' : o.gang === 'liegt' ? 'liegen' : undefined), T = TAKT[gang], schief = gang === 'galopp' || gang === 'renn' || gang === 'bockt', hand = schief ? o.hand || 1 : 1;
  let dt = dtVon ?? zeit - S.zeit; const neu = S.neu || !(dt >= 0) || dt > .7; if (neu) dt = 0; dt = Math.min(dt, .12); S.zeit = zeit; S.neu = false;

  // Weg seit dem letzten Bild in Pferdemaßen, damit stehende Hufe an ihrem Platz bleiben
  let wx = f.position.x, wz = f.position.z, wb = f.rotation.y; const e = f.parent; if (e && !(e instanceof THREE.Scene)) { const c = Math.cos(e.rotation.y), n = Math.sin(e.rotation.y), x = wx * e.scale.x, z = wz * e.scale.z; wx = e.position.x + x * c + z * n; wz = e.position.z - x * n + z * c; wb += e.rotation.y; }
  const cb = Math.cos(wb), sb = Math.sin(wb), ddx = wx - S.px, ddz = wz - S.pz; let gx = (ddx * cb - ddz * sb) / s, gz = (ddx * sb + ddz * cb) / sq, db = Math.atan2(Math.sin(wb - S.blick), Math.cos(wb - S.blick)); S.px = wx; S.pz = wz; S.blick = wb; const fern = Math.abs(gx) + Math.abs(gz) > 3 || Math.abs(db) > 1.2; if (neu || fern) gx = gz = db = 0;
  if (dt > 0) { S.bewegt = Math.abs(gx) + Math.abs(gz) > 2e-4 || Math.abs(db) > .9 * dt || o.gang === 'piaffe' ? .4 : S.bewegt - dt; const q = 1 - Math.exp(-dt * 12), v0 = S.vx; S.vx += (gx / dt - S.vx) * q; S.vz += (gz / dt - S.vz) * q; S.vd += (db / dt - S.vd) * q; const br = klemm(-(S.vx - v0) / dt / 11, 0, 1); S.brems += (br - S.brems) * (1 - Math.exp(-dt * (br > S.brems ? 14 : 5))); }
  let dp = o.phase - S.phase; dp -= Math.round(dp); if (neu || dp < 0) dp = 0; S.phase = o.phase;

  // Gangwechsel: den Taktpunkt suchen, in dem die Beine am ehesten schon so stehen
  const wechsel = !neu && (S.gang !== gang || S.mal !== hand), art = gang + (ruhe || '') + hand, artNeu = !neu && art !== S.art; if (artNeu && ruhe) S.stellT++;
  const groesse = s / PFERD_MASS, nenn = T ? schrittWeg(gang, groesse, o.tempo) / s : 0; if (neu) { S.versatz = 0; S.weg = nenn; } if (T) { const mess = o.tempo === undefined && S.bewegt > 0 && dp > 1e-4 && dt > 0 && !wechsel ? gx / dp : NaN, soll = mess === mess && Math.abs(mess) < 3 * Math.abs(nenn) + .5 ? mess : S.bewegt > 0 && o.tempo === undefined ? S.weg : nenn; S.weg += (soll - S.weg) * (neu || wechsel ? 1 : 1 - Math.exp(-dt * 7)); }
  const reich = 1.2 * M.bein, strecke = (h: number) => { const w = Math.abs(S.weg); return T ? Math.min(T.stand[h], reich / Math.max(w, .01)) : 1; };
  if (wechsel && T) {
    let best = 1e9; const alt = S.versatz; for (let n = 0; n < 16; n++) { let c = 0; const p = o.phase + alt + n / 16; for (let i = 0; i < 4; i++) { const b = S.beine[i], h = i >> 1, d = strecke(h), q = bruch(p - T.auf[hand < 0 ? i ^ 1 : i]), u = (q - d) / (1 - d); if (b.luft) c += u >= 0 ? Math.abs(u - b.u) * .8 : q < .2 * d ? .25 : .9; else c += u < 0 ? Math.abs(b.x - T.vor[h] - S.weg * (d / 2 - q)) * .7 : u < .3 ? .12 + Math.abs(b.x - T.vor[h] + S.weg * d / 2) * .5 : .5 + u * .6; } if (c < best - 1e-6) { best = c; S.versatz = bruch(alt + n / 16); } }
  }
  const p = bruch(o.phase + S.versatz), t = o.tut ?? (ruhe && zeit > 0 ? zeit : 0), r = o.rest ?? 1e9;

  // Körperkanäle: Ziel dieser Haltung plus abklingender Rest der vorigen. teil zählt die Abschnitte innerhalb einer Ruhebewegung
  const Z = S.ziel; Z.fill(0); S.teil = 0; Z[KN.OW] = 0; if (T || gang === 'sprung' || gang === 'verbeugen' || gang === 'steigt') haltungGang(Z, M, S, gang, p, hand, o, zeit); else haltungRuhe(Z, M, g, S, ruhe, t, r, o, zeit, st);
  if (!T && gang !== 'steht') for (let i = 0; i < 4; i++) S.stell[i] = gang === 'steigt' && i > 1 ? .26 : 0;
  laune(Z, S, st, gang, ruhe, o, zeit, dt, neu, wx, wz, wb); Z[KN.HY] += o.seit || 0; Z[KN.H1] += (o.kopf || 0) * .55; Z[KN.H2] += (o.kopf || 0) * .45; Z[KN.NICK] += (o.steig || 0) + S.brems * .07; if (S.brems > .01) { Z[KN.Y] -= .035 * S.brems; Z[KN.H1] += .1 * S.brems; Z[KN.K] -= .16 * S.brems; }
  const I = S.ist, R = S.rest, RV = S.restV; if (neu) { R.fill(0); RV.fill(0); } else if (artNeu || S.teil !== S.teilAlt) { S.weich = !artNeu ? 4.5 : ruhe === 'liegen' || S.art.includes('liegen') || S.art.includes('waelzen') ? 2.6 : gang === 'sprung' ? 16 : T && S.gang !== 'steht' ? 11 : ruhe || !T ? 5 : 8; for (let c = 0; c < KN.ZAHL; c++) { R[c] = I[c] - Z[c]; RV[c] = 0; } }
  if (dt > 0) { const w = S.weich, x = Math.exp(-w * dt); for (let c = 0; c < KN.ZAHL; c++) { const a = R[c]; if (a === 0 && RV[c] === 0) continue; const v = RV[c] + w * a; R[c] = (a + v * dt) * x; RV[c] = (RV[c] - w * v * dt) * x; if (Math.abs(R[c]) + Math.abs(RV[c]) < 1e-5) R[c] = RV[c] = 0; } } for (let c = 0; c < KN.ZAHL; c++) I[c] = Z[c] + R[c];
  S.art = art; S.teilAlt = S.teil; S.gang = gang; S.mal = hand;

  // Rumpf
  const atem = Math.sin(zeit * (st.aengstlich > .5 ? 3 : 1.5) + S.keim0) * .004, nick = I[KN.NICK], roll = I[KN.ROLL], gier = I[KN.GIER], RY = I[KN.Y] + atem, RX = I[KN.X]; k[0].rotation.set(roll, gier, nick); k[0].position.set(g[0][0] + RX, g[0][1] + RY, g[0][2]);
  const cr = Math.cos(roll), sr = Math.sin(roll), cg = Math.cos(gier), sg = Math.sin(gier), cn = Math.cos(nick), sn = Math.sin(nick), cd = Math.cos(db), sd = Math.sin(db), geht = !!T, laeuft = S.bewegt > 0;
  let inLuft = 0; for (const b of S.beine) if (b.luft) inLuft++; S.fehlt = 0;
  for (let i = 0; i < 4; i++) {
    const b = S.beine[i], h = i >> 1, vorn = h === 0, zeh = M.zeh[i]; let sink = 0;
    if (wechsel && T && b.luft && b.u > .9) { b.luft = false; b.u = 1; } // fast gelandet: dort stehen bleiben
    if (!b.luft && !neu) { const ax = zeh[0] + b.x, az = zeh[2] + b.z; b.x = klemm(ax * cd - az * sd * sq / s - (laeuft ? gx : geht ? dp * S.weg : 0) - zeh[0], -1.2, 1.2); b.z = klemm(ax * sd * s / sq + az * cd - (laeuft ? gz : 0) - zeh[2], -.7, .7); } // erst drehen, dann schieben: gx und gz sind schon im neuen Blick gemessen
    if (T) {
      const d = strecke(h), L = S.weg * d, q = bruch(p - T.auf[hand < 0 ? i ^ 1 : i]), xc = T.vor[h] + (vorn ? 0 : .16 * S.brems), xl = xc + L / 2, quer = laeuft && dt > 0 && dp > 1e-4 ? klemm(S.vz * dt / dp * d / 2, -.3, .3) : 0, zl = zeh[2] * (T.schmal - 1) + quer, roll0 = (x: number, ph: number) => stufe(.7, 1, Math.abs(L) > .2 ? klemm((xl - x) / L, 0, 1) : ph / d);
      const ab = (ueber: number) => { b.luft = true; b.spaet = false; b.u = ueber / (1 - d); b.xs = b.x + S.weg * ueber; b.zs = b.z; b.ks = b.kipp; b.hub = Math.max(b.hub, T.hub[h] * .6); }, km = 1 - Math.exp(-dt * 12); b.hub += (T.hub[h] - b.hub) * (neu ? 1 : km); b.knick += (T.knick[h] - b.knick) * (neu ? 1 : km);
      if (neu) { b.phi = q; b.luft = q >= d; b.x = xl - S.weg * q; b.z = zl; if (b.luft) { b.x = xl - L; b.kipp = -.5; ab(0); b.u = (q - d) / (1 - d); } }
      else if (!b.luft) { if (wechsel) b.phi = Math.abs(S.weg) > .15 ? klemm(d / 2 - (b.x - xc) / S.weg, 0, d * .98) : klemm(q, 0, d * .98); else b.phi += dp; const hinten = Math.abs(b.x - xc) > Math.abs(L) / 2 + .14 && (b.x - xc) * L < 0 || Math.abs(b.z - zl) > .3; if (hinten || (b.phi >= d - 1e-6 ? q >= d || b.phi > d + .14 : q >= d && 1 - q > .4 * (1 - d))) ab(b.phi >= d && b.phi < d + .2 && q >= d ? Math.min(b.phi, q) - d : 0); }
      else { if (q < b.q - .3) b.spaet = true; const rest = b.spaet ? 0 : 1 - q, voll = dp / (1 - d); b.u += dp < 1e-6 ? dt / .35 : Math.min((1 - b.u) * dp / (rest + dp), Math.max(2.1 * voll, dt / .22)); if (b.u >= .9995) { b.luft = false; b.phi = q < d ? q : 0; if (!wechsel) { b.x = xl - S.weg * b.phi; b.z = zl; } b.u = 1; } }
      b.q = q; if (b.luft) schwinge(b, b.u, b.spaet && q < d ? xl - S.weg * q : xl, zl, -.45 * Math.sign(L) * Math.min(Math.abs(L), .9), S.weg * (1 - d), vorn, M.huf[i]);
      // Knapp über dem Boden setzt der Huf gleich auf, statt noch ein Bild lang zu schweben
      if (b.luft && !neu && b.u > .97) { b.luft = false; b.phi = b.spaet && q < d ? q : 0; b.kipp = Math.max(0, b.kipp); b.y = Math.sin(b.kipp) * M.huf[i]; } else if (!b.luft) { const ro = roll0(b.x, b.phi); b.kipp = -.52 * Math.min(1, Math.abs(L) + .3) * ro + .09 * (1 - stufe(0, .14, b.phi / d)); b.y = Math.max(0, Math.sin(b.kipp)) * M.huf[i]; sink = T.feder * Math.sin(Math.PI * klemm(b.phi / d, 0, 1)); }
      if (gang === 'spanisch' && vorn && b.luft) { const v = stufe(.04, .42, b.u) * (1 - stufe(.6, .97, b.u)), l = M.vL[0] + M.vL[1]; b.x = misch(b.x, g[7][0] + RX + .33 + l * .95 - zeh[0], v); b.y = misch(b.y, g[7][1] + RY - l * .3, v); b.kipp = misch(b.kipp, 1, v); }
    } else {
      const tx = S.stell[i] + (vorn ? 0 : .2 * S.brems), tz = 0; if (neu) { b.x = tx; b.z = tz; b.y = b.kipp = 0; b.luft = false; b.u = 1; }
      if (!b.luft) { const weit = Math.hypot(b.x - tx, b.z - tz); b.kipp *= Math.exp(-dt * 22); b.y = Math.max(0, Math.sin(b.kipp)) * M.huf[i]; if (weit > .05 && (inLuft === 0 || weit > .42 && inLuft < 2) && I[KN.B0 + i * 5] < .5) { inLuft++; b.luft = true; b.u = 0; b.xs = b.x; b.zs = b.z; b.ks = b.kipp; b.tritt = .26 + .25 * Math.min(1, weit); b.hub = .05 + .1 * Math.min(1, weit); b.knick = .5; } }
      // Beim Anhalten geht der laufende Tritt stetig in einen kurzen Haltetritt über: gleiche Lage, neues Ziel
      if (wechsel && b.luft) { const u = klemm(b.u, .12, .5), h1 = welle(u), y1 = Math.sin(Math.PI * u ** (vorn ? .8 : .74)) * (1 - Math.exp(-u * 24)); b.u = u; b.xs = (b.x - tx * h1) / (1 - h1); b.zs = b.z / (1 - h1); b.ks = b.kipp; b.knick = klemm(-b.kipp, .1, .9); b.hub = klemm((b.y - .018 - Math.max(0, Math.sin(b.kipp)) * M.huf[i]) / y1, .015, .35); b.tritt = .3; }
      if (b.luft) { b.u += dt / (b.tritt || .3); if (b.u >= 1) { b.luft = false; b.x = tx; b.z = tz; b.y = b.kipp = 0; } else schwinge(b, b.u, tx, tz, 0, 0, vorn, M.huf[i]); }
      if (I[KN.B0 + i * 5] > .97) { b.luft = gang === 'sprung' || gang === 'steigt' || gang === 'verbeugen' && vorn; b.x = tx; b.z = tz; b.u = b.luft ? vorn ? .85 : .5 : 1; b.xs = tx; b.zs = tz; b.ks = -.5; b.tritt = .3; if (!b.luft) b.y = b.kipp = 0; }
    }
    b.sink += (sink - b.sink) * (neu ? 1 : 1 - Math.exp(-dt * 45)); b.trag += ((b.luft ? 0 : 1) - b.trag) * (neu ? 1 : 1 - Math.exp(-dt * 30));

    // Zehe in den Rumpf umrechnen, dort liegt die Ebene des Beins fast senkrecht
    const B = KN.B0 + i * 5, w = klemm(I[B], 0, 1), tf = klemm(I[KN.TF], 0, 1), um = (x: number, y: number, z: number): V3 => { const X = x - g[0][0] - RX, Y0 = y - g[0][1] - RY, Y1 = Y0 * cr + z * sr, Z1 = -Y0 * sr + z * cr, X2 = X * cg - Z1 * sg, Z2 = X * sg + Z1 * cg; return [X2 * cn + Y1 * sn + g[0][0], -X2 * sn + Y1 * cn + g[0][1], Z2]; };
    let P = um(zeh[0] + b.x, b.y, zeh[2] + b.z), kipp = b.kipp - nick; if (w > .001) { const Q = tf < .999 ? um(zeh[0] + I[B + 1], Math.max(I[B + 2], Math.sin(klemm(I[B + 3], 0, 1.5)) * M.huf[i]), zeh[2] + I[B + 4]) : P, q2 = [zeh[0] + I[B + 1], I[B + 2], zeh[2] + I[B + 4]]; for (let c = 0; c < 3; c++) P[c] = misch(P[c], misch(Q[c], q2[c], tf), w); kipp = misch(kipp, I[B + 3] - nick * (1 - tf), w); 
      // Liegt oder wälzt sich das Pferd, zählt die wirkliche Lage des Hufs: seine tiefste Ecke liegt auf, statt einzutauchen
      if (I[KN.Y] < -.12) { const e = -roll * (1 - w * tf), ce = Math.cos(e), se = Math.sin(e), cq = Math.cos(kipp), sq2 = Math.sin(kipp), hoehe = (x: number, y: number, z: number) => (x * sn + y * cn) * cr - (z * cg - (x * cn - y * sn) * sg) * sr; let ecke = 9; for (let c = 0; c < 8; c++) { const u = c & 1 ? -M.huf[i] : 0, v = c & 2 ? .13 : 0, d = (c & 4 ? .6 : -.6) * M.huf[i], y = u * sq2 + v * cq; ecke = Math.min(ecke, hoehe(u * cq - v * sq2, y * ce - d * se, y * se + d * ce)); }
        const unter = -(g[0][1] + RY + hoehe(P[0] - g[0][0], P[1] - g[0][1], P[2]) + ecke); if (unter > 0) { P[0] += unter * (sr * sg * cn + cr * sn); P[1] += unter * (cr * cn - sr * sg * sn); P[2] -= unter * sr * cg; } }
      // Geht der Huf am Boden in eine freie Haltung oder zurück, hebt ihn das Pferd dabei, statt ihn zu schleifen
      if (w < .999) P[1] += .13 * (w > .5 ? Math.sqrt(4 * w * (1 - w)) : 4 * w * (1 - w)) * Math.min(1, Math.abs(I[B + 1] - b.x) * 3.5) * (1 - stufe(.03, .14, I[B + 2])); }
    // Der Huf bleibt flach auf dem Boden, auch wenn der Rumpf rollt oder das Bein schräg steht: eben ist die Drehung, die beides ausgleicht
    const m = BEIN[i], G = g[vorn ? m + 2 : m + 3], J = g[m], ck = Math.cos(kipp), sk = Math.sin(kipp), eben = -roll * (1 - w * tf), fh = (G[0] - zeh[0]) * sk + G[1] * ck, sin2 = b.sink * (1 - w), zo = G[2] - J[2]; let fx = P[0] + (G[0] - zeh[0]) * ck - G[1] * sk, fy = P[1] + fh * Math.cos(eben), fz = P[2] + fh * Math.sin(eben);
    const lang = Math.hypot(fx - J[0], fy - J[1], fz - J[2]), halt = (vorn ? M.vL[0] + M.vL[1] : M.d0) + .17; if (lang > halt) { const q = halt / lang; fx = J[0] + (fx - J[0]) * q; fy = J[1] + (fy - J[1]) * q; fz = J[2] + (fz - J[2]) * q; } // zu weit weg: der Huf kommt mit, statt das Bein zu dehnen
    // Schulterblatt und Becken gehen mit: das Bein wird oben mitgeführt. Trägt das Vorderbein, bleibt der Karpus gestreckt und der Rumpf sinkt zwischen die Schulterblätter
    let jx = J[0] + klemm((P[0] - zeh[0]) * (vorn ? .2 : .13), -.13, .13), jy = J[1]; const vz = fz - J[2], ax = fx - jx, ay = fy - sin2 - jy, ae = Math.sqrt(Math.max(1e-4, ay * ay + vz * vz - zo * zo)); let D = Math.hypot(ax, ae); const voll = vorn ? M.vL[0] + M.vL[1] : M.hq + (M.d0 - M.hq) * .8, fehl = D - voll, tr = b.trag * (1 - w), zug = fehl > 0 ? Math.min(fehl, .1) : vorn ? misch(-.045 * (1 - Math.exp(fehl / .045)), Math.max(-.12, fehl + .003 * (1 - Math.exp(fehl / .003))), tr) : 0; if (D > 1e-4) { jx += ax / D * zug; jy += ay / D * zug; } D -= zug; const vy = fy - jy, eb = (vy > 0 ? 1 : -1) * Math.sqrt(Math.max(1e-4, vy * vy + vz * vz - zo * zo)), sigma = (Math.atan2(-vz, Math.max(.05, -vy)) + Math.atan2(zo, Math.max(.05, -eb))) * stufe(.1, .3, ae), ri = Math.atan2(-ae + (ay > 0 ? 2 * ay : 0), ax), max = vorn ? voll * .99995 : M.d0 * .9995; S.fehlt = Math.max(S.fehlt, D - max); D = Math.min(D, max);
    const cS = Math.cos(sigma), sS = Math.sin(sigma), ey0 = vy * cS + vz * sS, ez0 = vz * cS - vy * sS - zo; // der Huf kommt genau an seinen Platz, auch wenn die Schrägstellung nah am Rumpf gedämpft ist
    if (vorn) {
      const [l1, l2] = M.vL, D1 = Math.max(D, Math.abs(l1 - l2) + .02), a1 = ri + Math.acos(klemm((l1 * l1 + D1 * D1 - l2 * l2) / (2 * l1 * D1), -1, 1)), kx = Math.cos(a1) * l1, ky = Math.sin(a1) * l1, ex = Math.cos(ri) * D1, ey = Math.sin(ri) * D1, a2 = Math.atan2(ey - ky, ex - kx), t1 = a1 - M.vR[0], t2 = a2 - M.vR[1];
      k[m].position.set(jx - g[0][0], jy - g[0][1], J[2] - g[0][2]); k[m].rotation.set(sigma, 0, t1); k[m + 1].rotation.set(0, 0, t2 - t1); gelenkFest(k[m + 2], fx - jx - kx, ey0 - ky, t2, G[2] - g[m + 1][2] + ez0); flach(k[m + 2], t2, eben - sigma, kipp);
    } else {
      // Hinten hängen Knie und Sprunggelenk zusammen: beugt sich das eine, beugt sich das andere
      const [l1, l2, l3] = M.hL, ab = D - M.hq, S1 = klemm(M.hs + ab * (ab > 0 ? (l2 + l3 - M.hs) / (M.d0 - M.hq) : .8), Math.abs(l2 - l3) + .03, (l2 + l3) * .9995), D1 = klemm(D, Math.abs(l1 - S1) + .01, (l1 + S1) * .9998), a1 = ri + Math.acos(klemm((l1 * l1 + D1 * D1 - S1 * S1) / (2 * l1 * D1), -1, 1)), kx = Math.cos(a1) * l1, ky = Math.sin(a1) * l1, ex = Math.cos(ri) * D1 - kx, ey = Math.sin(ri) * D1 - ky, r2 = Math.atan2(ey, ex), S2 = Math.hypot(ex, ey), a2 = r2 - Math.acos(klemm((l2 * l2 + S2 * S2 - l3 * l3) / (2 * l2 * S2), -1, 1)), hx = kx + Math.cos(a2) * l2, hy = ky + Math.sin(a2) * l2, a3 = Math.atan2(Math.sin(ri) * D1 - hy, Math.cos(ri) * D1 - hx), t1 = a1 - M.hR[0], t2 = a2 - M.hR[1], t3 = a3 - M.hR[2];
      k[m].position.set(jx - g[0][0], jy - g[0][1], J[2] - g[0][2]); k[m].rotation.set(sigma, 0, t1); k[m + 1].rotation.set(0, 0, t2 - t1); k[m + 2].rotation.set(0, 0, t3 - t2); gelenkFest(k[m + 3], fx - jx - hx, ey0 - hy, t3, G[2] - g[m + 2][2] + ez0); flach(k[m + 3], t3, eben - sigma, kipp);
    }
  }

  // Hals, Kopf, Gesicht
  const hh = I[KN.HY]; k[1].rotation.set(0, -hh * .42, I[KN.H1]); k[2].rotation.set(0, -hh * .38, I[KN.H2]); k[3].rotation.set(I[KN.KR], -hh * .2 - I[KN.KY], I[KN.K]); k[23].rotation.set(0, 0, -klemm(I[KN.MAUL], 0, .75)); f.miene.lid = klemm(I[KN.LID], 0, 1); f.miene.nuester = klemm(I[KN.NUE], 0, 1); if (f.stoffe.userData.u?.uWind) (f.stoffe.userData.u as FellWerte).uWind.value = zeit * 2.2 + o.phase * 4;
  schweife(f, S, I, dt, neu, zeit, cb, sb);
}
/** Setzt ein unteres Gelenk genau dorthin, wo der Huf es braucht. Der Rest, den die Knochen nicht schaffen, federt in der Fessel. */
function gelenkFest(b: THREE.Bone, dx: number, dy: number, t: number, z: number) { const c = Math.cos(t), s = Math.sin(t); b.position.set(dx * c + dy * s, -dx * s + dy * c, z); }
/** Drehung des Hufs unter einem Bein mit der Neigung t: um r zur Seite ausgeglichen, kipp nach vorn oder hinten. */
function flach(b: THREE.Bone, t: number, r: number, kipp: number) { const sa = Math.sin(-t / 2), ca = Math.cos(-t / 2), sb = Math.sin(r / 2), cb = Math.cos(r / 2), sc = Math.sin(kipp / 2), cc = Math.cos(kipp / 2), x = ca * sb, y = sa * sb, z = sa * cb, w = ca * cb; b.quaternion.set(x * cc + y * sc, y * cc - x * sc, z * cc + w * sc, w * cc - z * sc); }

// ---------------------------------------------------------------- Laune, Ohren, Augen

/** Legt die Laune über die Haltung: Ohren wandern einzeln, Lider blinzeln unregelmäßig, Nüstern, Maul, Hals und Schweif zeigen, wie es dem Pferd geht. */
function laune(Z: Float64Array, S: GangStand, st: PferdStimmung, gang: Gang, ruhe: Ruhe | undefined, o: Pose, zeit: number, dt: number, neu: boolean, wx: number, wz: number, wb: number) {
  const frei = !ruhe || ruhe === 'schauen' || ruhe === 'fliegen' ? 1 : ruhe === 'doesen' || ruhe === 'liegen' ? .4 : 0, steht = gang === 'steht'; let beta = 0, nah = 0;
  if (o.zu) { const x = o.zu[0] - wx, z = o.zu[1] - wz, c = Math.cos(wb), s = Math.sin(wb); beta = Math.atan2(x * s + z * c, x * c - z * s); nah = klemm(1.4 - Math.hypot(x, z) / 6, 0, 1); }
  const auf = klemm(st.neugierig * nah + st.aengstlich, 0, 1); if (steht && !ruhe && o.zu) { const q = klemm(beta, -1.35, 1.35) * auf * (Math.abs(beta) < 2.6 ? 1 : 0); Z[KN.HY] += q * .62; Z[KN.KY] += q * .3; }
  const hoch = (.2 * st.aengstlich + .1 * st.verspielt + .1 * auf - .3 * st.muede - .36 * st.krank - .05 * st.zufrieden) * frei; Z[KN.H1] += hoch * (steht ? 1 : .45); Z[KN.H2] += hoch * (steht ? .5 : .2); Z[KN.K] -= hoch * .35; if (st.genervt > .3 && frei) { Z[KN.H1] -= .16 * st.genervt; Z[KN.K] += .16 * st.genervt; }
  Z[KN.NUE] = Math.max(Z[KN.NUE], .85 * st.aengstlich, .3 * auf, gang === 'renn' ? 1 : gang === 'galopp' ? .7 : gang === 'trab' ? .3 : 0) * (.85 + .15 * Math.sin(zeit * 5));
  Z[KN.LID] = klemm(Math.max(Z[KN.LID], .5 * st.muede * frei, .38 * st.krank, .3 * st.genervt, .1 * st.zufrieden) - .15 * st.aengstlich, 0, 1); if (steht && frei && st.hungrig > .3) { Z[KN.H1] -= .1 * st.hungrig; Z[KN.K] += .14 * st.hungrig; Z[KN.MAUL] += .03 * st.hungrig * Math.max(0, Math.sin(zeit * 7) * Math.sin(zeit * .8 + S.keim0)); } if (frei) Z[KN.MAUL] += .012 * st.muede + (steht && st.zufrieden > .5 && Math.sin(zeit * .23 + S.keim0) > .55 ? .012 + .012 * Math.sin(zeit * 6.5) : 0);
  Z[KN.S1] += .13 * st.aengstlich * (steht ? 1 : 0) - .42 * st.verspielt * (steht ? .6 : 1); Z[KN.S2] -= .2 * st.verspielt;
  // Schweif: ab und zu ein Schlag, bei Ärger und Fliegen öfter
  if ((S.wedelT -= dt) < 0) { S.wedelT = (3 + S.zufall() * 11) * (1 - .75 * st.genervt) * (ruhe === 'grasen' ? .6 : 1) * (1 + st.krank); S.wedelZ = 1; S.wedelW = S.zufall() < .5 ? -1 : 1; } if (S.wedelZ > 0) { S.wedelZ -= dt / 1.15; const u = 1 - Math.max(0, S.wedelZ); Z[KN.SX] += S.wedelW * Math.sin(u * Math.PI * 2) * (1 - u) * (steht ? 1.1 : .45) * (1 + .4 * st.genervt); } Z[KN.SX] += Math.sin(zeit * .9 + S.keim0) * .05;
  // Ohren: jedes sucht sich alle paar Sekunden ein neues Ziel, gern die Spielfigur
  for (let i = 0; i < 2; i++) { const q = S.ohr[i], sg = i ? -1 : 1; if ((q.t -= dt) < 0) { const r = S.zufall(), b = beta * sg; q.t = (.5 + S.zufall() * 3.2) * (st.aengstlich > .4 ? .45 : 1); if (o.zu && r < .3 + .6 * auf) { q.nd = b > 0 ? klemm(b / 2.4, 0, 1) : klemm((-b - 1.8) / 1.4, 0, .6); q.nz = -.04; } else if (r > .9) { q.nd = .9; q.nz = .5; } else { q.nd = S.zufall() ** 2 * .85; q.nz = S.zufall() * .28; } }
    let z = q.nz, d = q.nd; const mz = (w: number, a: number, b: number) => { z = misch(z, a, w); d = misch(d, b, w); }; if (gang === 'galopp' || gang === 'renn') mz(.6, .35, .3); mz(st.muede * .8, .42, .95); mz(st.krank * .8, .5, .7); mz(st.aengstlich * .6, -.1, .05); mz(st.verspielt * .5, .0, .1); mz(Z[KN.OW], Z[KN.OZ], Z[KN.OD]); mz(st.genervt * (ruhe === 'schauen' ? 0 : 1), 1, .75); const m = neu ? 1 : 1 - Math.exp(-dt * 13); q.z += (z - q.z) * m; q.d += (d - q.d) * m; }
  // Blinzeln, manchmal doppelt
  if ((S.blinz -= dt) < -.2) S.blinz = S.zufall() < .18 ? .12 : 1.4 + S.zufall() ** 2 * 7;
}
/** Feder für Mähne, Schopf und Schweif. Implizit gerechnet, bleibt auch bei 15 Bildern je Sekunde ruhig. */
function schweife(f: PferdFigur, S: GangStand, I: Float64Array, dt: number, neu: boolean, zeit: number, cb: number, sb: number) {
  const k = f.knochen; for (const [i, n, sg] of [[0, 21, 1], [1, 22, -1]] as const) { const q = S.ohr[i]; k[n].rotation.set(sg * q.d * .3, -sg * q.d * 1.55, q.z * 1.25); }
  if (S.blinz < 0) f.miene.lid = Math.max(f.miene.lid, Math.sin(klemm(-S.blinz / .2, 0, 1) * Math.PI) ** .6);
  const boe = PFERDEWIND.k * (.75 + .45 * Math.sin(zeit * .7 + f.position.x * .3) + .25 * Math.sin(zeit * 1.9 + f.position.z * .4)), wv = (PFERDEWIND.x * cb - PFERDEWIND.z * sb) * boe * 7, wq = (PFERDEWIND.x * sb + PFERDEWIND.z * cb) * boe * 7, fluss = wv - S.vx, quer = wq - S.vz, y = I[KN.Y] + I[KN.NICK] * .6 + I[KN.H1] * .4;
  if (neu) { S.altY = y; S.altKR = I[KN.KR]; } const vy = dt > 0 ? klemm((y - S.altY) / dt, -4, 4) : 0, vk = dt > 0 ? klemm((I[KN.KR] - S.altKR + I[KN.ROLL] * .5) / dt, -14, 14) : 0; S.altY = y; S.altKR = I[KN.KR] + I[KN.ROLL] * .5;
  const zx = .34 * Math.tanh(fluss / 12), zy = klemm(-vy * .085, -.16, .16) + .1 * Math.tanh(Math.abs(S.vx) / 12), zz = klemm(.2 * Math.tanh(quer / 9) + S.vd * .06 + vk * .02, -.32, .32); if (neu) { S.sx = zx; S.sy = 0; S.sz = zz; S.svx = S.svy = S.svz = 0; }
  if (dt > 0) { const n = 1 / (1 + dt * 8.5 + dt * dt * 95), a = dt * 95; S.svx = (S.svx + a * (zx - S.sx)) * n; S.svy = (S.svy + a * (zy - S.sy)) * n; S.svz = (S.svz + a * (zz - S.sz)) * n; S.sx = klemm(S.sx + S.svx * dt, -.42, .42); S.sy = klemm(S.sy + S.svy * dt, -.25, .25); S.sz = klemm(S.sz + S.svz * dt, -.4, .4); } f.schwung.x = S.sx; f.schwung.y = S.sy; f.schwung.z = S.sz;
  // Schweifrübe: jedes Glied folgt dem darüber mit Verzug
  // Sinkt die Kruppe, legt sich der Schweif nach hinten auf den Boden, statt darin zu verschwinden
  const g = f.gelenk, tief = klemm((1.12 - (g[4][1] + I[KN.Y] + (g[4][0] - g[0][0]) * I[KN.NICK]) / (g[7][1] / 1.12)) / .75, 0, 1) * (1 - klemm(I[KN.TF], 0, 1));
  const q = S.q, sx = I[KN.SX] + S.sz * .9, s1 = I[KN.S1] - .62 * tief - .9 * klemm(I[KN.NICK], -.3, .9) * (1 - klemm(I[KN.TF], 0, 1)), s2 = I[KN.S2] - .6 * tief, l = s1 + S.sx * .5 - S.sy * .8, z2 = [l, s2 + S.sx * .5 - S.sy * 1.1, s2 * .6 + S.sx * .4 - S.sy * 1.1], x2 = [sx * .4, sx * .55, sx * .6]; for (let j = 0; j < 3; j++) { const m = neu ? 1 : 1 - Math.exp(-dt * (15 - j * 4)); q[j] += (z2[j] - q[j]) * m; q[j + 3] += ((j ? misch(x2[j], q[j + 2] * 1.35, .6) : x2[0]) - q[j + 3]) * m; }
  const heb = klemm(-(q[0] + q[1]), 0, 1.5), ch = Math.cos(heb), sh = Math.sin(heb); for (let j = 0; j < 3; j++) k[4 + j].rotation.set(-q[j + 3] * ch, q[j + 3] * sh, q[j]);
}
/** Stellt die Haltung mit eigener Bildzeit, für Aufrufer, die dt ohnehin haben. Übergänge macht stellePferd selbst. */
function posierePferd(f: PferdFigur, o: Pose, zeit: number, dt: number) { stellePferd(f, o, zeit, dt); }
/** Wie es dem Pferd geht, abgeleitet aus Bedürfnissen, Charakter und Lage. nah: Abstand zur Spielfigur in Welteinheiten, still: niemand reitet oder führt es. */
function stimmungVon(p: Pferd, o: { min: number; wetter: Wetter; nah?: number; reitet?: boolean; durst?: boolean } = { min: 720, wetter: 'sonne' }): PferdStimmung {
  const b = p.bed, c = p.charakter, arg = (v: number, von: number, bis: number) => 1 - glatt(von, bis, v), nacht = o.min > 1200 || o.min < 330 ? 1 : 0, mittag = glatt(660, 760, o.min) * (1 - glatt(860, 960, o.min)), jung = p.fohlen ? 1 : p.alter < 5 ? .6 : 0, alt = glatt(18, 26, p.alter), donner = o.wetter === 'gewitter' ? 1 : 0, nahe = o.nah === undefined ? 0 : 1 - glatt(1.5, 7, o.nah);
  const krank = arg(b.gesund, 25, 60), hungrig = Math.max(arg(b.futter, 12, 50), .8 * arg(b.wasser, 10, 40)), aengstlich = klemm(donner * (c === 'schreckhaft' ? 1 : c === 'mutig' ? .15 : .45) + (c === 'schreckhaft' ? .12 : 0) - p.bindung * .001, 0, 1), muede = klemm(arg(100 - b.bewegung, 0, 14) * .8 + nacht * .8 + mittag * .3 + alt * .3 - (o.reitet ? .5 : 0), 0, 1) * (1 - aengstlich);
  const genervt = klemm(arg(b.laune, 15, 45) * (c === 'stur' ? 1.2 : .85) + arg(b.sauber, 5, 30) * .25 + (o.wetter === 'regen' && c === 'stur' ? .2 : 0), 0, 1), verspielt = klemm((jung + (c === 'verspielt' ? .5 : 0)) * glatt(45, 75, b.laune) * glatt(5, 40, 100 - b.bewegung) * (1 - nacht) - krank - muede * .5, 0, 1), neugierig = klemm(.25 + .45 * nahe + jung * .2 + (c === 'verschmust' ? .2 : 0) + p.bindung * .002 - genervt * .6 - krank * .6 - muede * .4, 0, 1);
  return { krank, hungrig, aengstlich, muede, genervt, verspielt, neugierig, zufrieden: klemm(glatt(45, 85, b.laune) - hungrig * .5 - krank - aengstlich - genervt * .7, 0, 1) };
}
