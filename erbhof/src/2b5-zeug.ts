// Sattelzeug am Pferd: Sättel, Trensen, Schabracken, Beinschutz und Halfter. Jede Form wird einmal an der Grundform gebaut und mit dem Pferd verformt.
// Farbe, Muster, Nähte und Beschläge zeichnet der Stoff, darum braucht ein neues Teil in anderer Farbe kein neues Netz.

/** Zonen im Zeugstoff: 4 Gurtband, 5 Leder, 6 Decke, 7 Steigbügel (danach sucht die Haltung der Reiterin), 8 Lammfell, 9 Beschlag, 10 Schale, 11 Bandage, 12 Seil, 13 Blüte.
 *  ak: 0 Hauptfarbe, 1 zweite Farbe, 2 Zierband, 3 Keder. rand: Meter bis zur Kante. u quer, v längs in Metern. gr 10: gehört ans Pferd, aber nicht auf das Bild des einzelnen Teils. */
interface ZPunkt { p: V3; n: V3; w: Gewicht; u?: number; v?: number; rand?: number; hell?: number; ak?: number; id?: number; gr?: number }
const RUMPF_W: Gewicht = [[0, 1]], KOPF_W: Gewicht = [[3, 1]], KEIN_N: V3 = [0, 0, 0];
/** Bahn aus Reihen. um dreht die Außenseite. Ohne Normale rechnet zeugFertig sie aus der Fläche. */
function zBahn(h: Teil, reihen: ZPunkt[][], zone: number, zu = false, um = false) {
  const ids = reihen.map(r => r.map(q => { h.p.push(...q.p); h.ur.push(...q.p); h.n.push(...q.n); h.art.push(zone, q.hell ?? 1, 0, q.ak || 0); h.haar.push(q.u || 0, q.v || 0, q.rand ?? .5, q.id || 0); h.gr.push(q.gr || 0); for (let i = 0; i < 4; i++) { h.si.push(q.w[i]?.[0] || 0); h.sw.push(q.w[i]?.[1] || 0); } return h.p.length / 3 - 1; }));
  for (let i = 0; i < ids.length - 1; i++) { const m = ids[i].length; for (let j = 0; j < m - (zu ? 0 : 1); j++) { const k = (j + 1) % m, a = ids[i][j], b = ids[i + 1][j], c = ids[i + 1][k], d = ids[i][k]; if (um) h.i.push(a, c, b, a, d, c); else h.i.push(a, b, c, a, c, d); } }
}
function zeugFertig(h: Teil): Kern { const t = flaechenN(h.p, h.i); for (let i = 0; i < h.n.length; i += 3) if (!h.n[i] && !h.n[i + 1] && !h.n[i + 2]) for (let k = 0; k < 3; k++) h.n[i + k] = t[i + k]; return kernAus(h); }
/** Punkte je Netzdichte: einfach, normal, nah, fern. */
const dichteZ = (d: Detail, einfach: number, normal: number, nah: number, fern: number) => [einfach, normal, nah, fern][d];
const zeugKreuz = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], mischV = (a: V3, b: V3, t: number): V3 => [misch(a[0], b[0], t), misch(a[1], b[1], t), misch(a[2], b[2], t)], spiegelZ = (a: V3, s: number): V3 => [a[0], a[1], a[2] * s];
/** Schiebt einen Punkt auf eine Form, plus Abstand. Zwei Schritte genügen, weil die Punkte schon nah liegen. */
function anForm(f: Koerper, p: V3, plus: number, n = 2): V3 { let q = p; for (let i = 0; i < n; i++) q = plusV(q, f.n(...q), plus - f.d(...q)); return q; }

// ---------------------------------------------------------------- Der Rumpf als Stoffbahn: x längs, l Meter ab der Wirbelsäule die Seite hinab

let rumpfTafel: { f: PferdForm; p: V3[][]; ende: number[] } | null = null;
const RT_X = .5, RT_DX = .053, RT_NX = 21, RT_DL = .035, RT_NL = 33;
function rumpfBahn() {
  if (rumpfTafel) return rumpfTafel; const f = new PferdForm([RUMPF], [MUSKELN[0], MUSKELN[3], MUSKELN[5]]), ende: number[] = [];
  const p = Array.from({ length: RT_NX }, (_, i) => { const x = RT_X - i * RT_DX, r: V3[] = [f.auf([x, 1.7, 0])]; r[0][0] = x; ende[i] = 9; while (r.length < RT_NL) { const a = r[r.length - 1]; if (ende[i] < 9) { r.push([...a]); continue; } const n = f.n(...a, .012), l = Math.hypot(n[1], n[2]) || 1; let q: V3 = [x, a[1] - n[2] / l * RT_DL, a[2] + n[1] / l * RT_DL]; for (let k = 0; k < 2; k++) { const d = f.d(...q), m = f.n(...q, .012); q = [x, q[1] - m[1] * d, q[2] - m[2] * d]; } if (q[2] <= 0) { ende[i] = (r.length - 1) * RT_DL + a[2]; q = [x, q[1], 0]; } r.push(q); } return r; });
  return rumpfTafel = { f, p, ende };
}
/** In der Ferne ist das Netz so grob, dass Sehnen durch den Rumpf schnitten. Dort liegt alles weiter außen. */
let ZEUG_FERN = false;
/** Punkt über der Haut des Rumpfs mit Normale. s: 1 oder −1 für die Seite. */
function rumpfPunkt(x: number, l: number, plus: number, s = 1): { p: V3; n: V3 } {
  const T = rumpfBahn(), a = klemm((RT_X - x) / RT_DX, 0, RT_NX - 1.001), b = klemm(l / RT_DL, 0, RT_NL - 1.001), i = Math.floor(a), j = Math.floor(b), q = mischV(mischV(T.p[i][j], T.p[i][j + 1], b - j), mischV(T.p[i + 1][j], T.p[i + 1][j + 1], b - j), a - i), n = T.f.n(...q, .02), d = T.f.d(...q); if (l < .001) n[2] = 0; if (ZEUG_FERN && plus) plus += (plus * .8 + .02) * glatt(0, .2, l);
  return { p: spiegelZ(plusV(q, n, plus - d), s), n: spiegelZ(n, s) };
}
const rumpfOben = (x: number) => rumpfPunkt(x, 0, 0).p[1];
/** Zuschnitt auf dem Rumpf: Vorder- und Hinterkante als [l, x], Ecken vorn und hinten gerundet, spitz zieht die hintere Ecke tiefer. */
interface Zuschnitt { von: number; tief: number; vorn: number[][]; hinten: number[][]; rv: number; rh: number; spitz?: number }
function schnittP(z: Zuschnitt, a: number, s: number): [number, number] {
  const B = pferdKurve(z.vorn, z.tief) - pferdKurve(z.hinten, z.tief), ecke = (r: number, d: number) => d < r ? r - Math.sqrt(Math.max(0, r * r - (r - d) ** 2)) : 0, T = z.tief + (z.spitz || 0) * a * a - ecke(z.rv, a * B) - ecke(z.rh, (1 - a) * B), l = z.von + s * (T - z.von); return [misch(pferdKurve(z.vorn, l), pferdKurve(z.hinten, l), a), l];
}
interface PlattenMass { na: number; ns: number; seite: number; zone: number; dick: number; plus: (x: number, l: number, a: number) => number; ak?: number; id?: number; oben?: boolean; gr?: number }
/** Legt einen Zuschnitt auf den Rumpf, mit rundem Rand in der Dicke des Stoffs. */
function platte(h: Teil, z: Zuschnitt, m: PlattenMass) {
  const aW = Array.from({ length: m.na + 1 }, (_, i) => { const t = i / m.na; return t - Math.sin(t * Math.PI * 2) / (Math.PI * 2) * .72; }), sW = Array.from({ length: m.ns + 1 }, (_, i) => 1 - Math.pow(1 - i / m.ns, 1.45)), um: [number, number][] = [];
  for (let i = 0; i <= 14; i++) um.push(schnittP(z, 0, i / 14)); for (let i = 1; i <= 40; i++) um.push(schnittP(z, i / 40, 1)); for (let i = 13; i >= 0; i--) um.push(schnittP(z, 1, i / 14)); if (m.oben) um.push(um[0]);
  const rand = (x: number, l: number) => { let b = 9; for (let i = 0; i < um.length - 1; i++) { const [ax, ay] = um[i], dx = um[i + 1][0] - ax, dy = um[i + 1][1] - ay, t = klemm(((x - ax) * dx + (l - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1); b = Math.min(b, Math.hypot(x - ax - dx * t, l - ay - dy * t)); } return b; };
  const punkt = (a: number, s: number, tiefer = 0, n?: V3): ZPunkt => { const [x, l] = schnittP(z, a, s), q = rumpfPunkt(x, l, m.plus(x, l, a) - tiefer, m.seite); return { p: q.p, n: n || KEIN_N, w: RUMPF_W, u: x, v: l, rand: tiefer ? 0 : rand(x, l), ak: m.ak, id: m.id, gr: m.gr }; }, um2 = m.seite > 0;
  zBahn(h, sW.map(s => aW.map(a => punkt(a, s, s === 1 || a === 0 || a === 1 ? m.dick * .22 : 0))), m.zone, false, um2); if (!m.dick) return;
  // Rand: außen herum ein Streifen von der Oberkante zur Unterlage
  const weg: [number, number][] = [...sW.map(s => [0, s] as [number, number]), ...aW.slice(1).map(a => [a, 1] as [number, number]), ...sW.slice(0, -1).reverse().map(s => [1, s] as [number, number])], innen = (a: number, s: number): V3 => { const p = punkt(a, s).p, q = punkt(misch(a, .5, .12), Math.max(0, s - (s === 1 ? .08 : 0))).p; return normV(plusV(p, q, -1)); };
  zBahn(h, weg.map(([a, s]) => { const o = innen(a, s), n = rumpfPunkt(...schnittP(z, a, s), 0, m.seite).n; return [punkt(a, s, m.dick * .22, normV(plusV(o, n, .7))), punkt(a, s, m.dick, normV(plusV(o, n, -.3)))]; }), m.zone, false, m.seite < 0);
}

// ---------------------------------------------------------------- Riemen, Seile, Ringe, Schnallen

/** Stelle auf dem Weg eines Riemens. */
interface ZWeg { p: V3; n: V3; w: Gewicht; gr?: number }
/** Weicher Weg durch Punkte, auf eine Form gelegt. */
function spurAuf(f: Koerper, pkt: V3[], plus: number | ((t: number) => number), n: number, w: (p: V3) => Gewicht): ZWeg[] { return new THREE.CatmullRomCurve3(pkt.map(p => new THREE.Vector3(...p))).getPoints(n).map((v, i) => { const p = anForm(f, [v.x, v.y, v.z], typeof plus === 'number' ? plus : plus(i / n), 3); return { p, n: f.n(...p, .008), w: w(p) }; }); }
interface RiemenMass { ak?: number; id?: number; dick?: number; gr?: number; flach?: boolean; breit?: (t: number) => number }
/** Flacher Riemen entlang einer ZWeg, die Kanten sinken um die Dicke ein. */
function band3(h: Teil, l: ZWeg[], b: number, zone: number, o: RiemenMass = {}) {
  let v = 0; const dick = o.dick ?? .005; zBahn(h, l.map((q, i) => { const a = l[Math.max(0, i - 1)].p, c = l[Math.min(l.length - 1, i + 1)].p, t = normV(plusV(c, a, -1)), s = normV(zeugKreuz(t, q.n)), B = b * (o.breit ? o.breit(i / (l.length - 1)) : 1); if (i) v += Math.hypot(...plusV(q.p, l[i - 1].p, -1)); const pk = (u: number, tief: number, kipp: number): ZPunkt => ({ p: plusV(plusV(q.p, s, u * B), q.n, -tief), n: normV(plusV(q.n, s, kipp)), w: q.w, u, v, rand: (1 - Math.abs(u)) * B, ak: o.ak, id: o.id, gr: q.gr ?? o.gr }); return o.flach ? [pk(-1, 0, -.35), pk(1, 0, .35)] : [pk(-1, dick, -1.1), pk(-.78, 0, -.12), pk(.78, 0, .12), pk(1, dick, 1.1)]; }), zone, false, true);
}
/** Runder Strang entlang einer ZWeg. r darf sich ändern. */
function strang(h: Teil, l: ZWeg[], r: number | ((t: number) => number), n: number, zone: number, o: { ak?: number; id?: number; gr?: number; platt?: number } = {}) {
  let v = 0; zBahn(h, l.map((q, i) => { const a = l[Math.max(0, i - 1)].p, c = l[Math.min(l.length - 1, i + 1)].p, t = normV(plusV(c, a, -1)), s = normV(zeugKreuz(t, q.n)), m = normV(zeugKreuz(s, t)), R = typeof r === 'number' ? r : r(i / (l.length - 1)); if (i) v += Math.hypot(...plusV(q.p, l[i - 1].p, -1)); return Array.from({ length: n + 1 }, (_, j): ZPunkt => { const e = -j / n * Math.PI * 2, k = plusV([m[0] * Math.cos(e), m[1] * Math.cos(e), m[2] * Math.cos(e)], s, Math.sin(e)); return { p: plusV(plusV(q.p, m, R * Math.cos(e) * (o.platt ?? 1)), s, R * Math.sin(e)), n: k, w: q.w, u: j / n, v, ak: o.ak, id: o.id, gr: o.gr }; }); }), zone);
}
/** Ring in der Ebene e1, e2. dick gibt je Winkel Halbmesser in der Ebene und quer dazu. */
function ring3(h: Teil, m: V3, e1: V3, e2: V3, r1: number, r2: number, dick: (w: number) => [number, number], seg: number, rund: number, zone: number, w: Gewicht, o: { ak?: number; form?: (w: number) => [number, number]; gr?: number; hell?: (w: number) => number } = {}) {
  const e3 = zeugKreuz(e1, e2), F = o.form || (a => [Math.cos(a) * r1, Math.sin(a) * r2]), ort = (a: number): V3 => { const [x, y] = F(a); return plusV(plusV(m, e1, x), e2, y); };
  zBahn(h, Array.from({ length: seg + 1 }, (_, i) => { const a = i / seg * Math.PI * 2, c = ort(a), t = normV(plusV(ort(a + .02), ort(a - .02), -1)), o2 = normV(zeugKreuz(t, e3)), [da, db] = dick(a); return Array.from({ length: rund + 1 }, (_, j): ZPunkt => { const q = j / rund * Math.PI * 2, ca = Math.cos(q), sa = Math.sin(q); return { p: plusV(plusV(c, o2, ca * da), e3, sa * db), n: normV(plusV([o2[0] * ca / da, o2[1] * ca / da, o2[2] * ca / da], e3, sa / db)), w, u: j / rund, v: a * r1, ak: o.ak, gr: o.gr, hell: o.hell?.(a) }; }); }), zone);
}
/** Kleiner runder Körper: Knoten, Rosette, Polster. */
function knolle(h: Teil, m: V3, r: V3, w: Gewicht, zone: number, n: number, o: { ak?: number; id?: number; gr?: number; kipp?: number } = {}) { const k = Math.max(3, Math.ceil(n * .6)), ck = Math.cos(o.kipp || 0), sk = Math.sin(o.kipp || 0); zBahn(h, Array.from({ length: k + 1 }, (_, i) => { const a = i / k * Math.PI; return Array.from({ length: n + 1 }, (_, j): ZPunkt => { const b = j / n * Math.PI * 2, e: V3 = [Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)], q: V3 = [e[0] * r[0], e[1] * r[1], e[2] * r[2]], l = normV([e[0] / r[0], e[1] / r[1], e[2] / r[2]]); return { p: plusV(m, [q[0] * ck - q[1] * sk, q[0] * sk + q[1] * ck, q[2]]), n: [l[0] * ck - l[1] * sk, l[0] * sk + l[1] * ck, l[2]], w, u: j / n, v: i / k * .1, ak: o.ak, id: o.id, gr: o.gr }; }); }), zone, false, true); }
/** Beschlag als kleine Fläche, die Zeichnung macht der Stoff: id 1 Schnalle, 2 Rosette, 3 Schild; in Zone 13 eine Blüte. */
function plakette(h: Teil, q: ZWeg, laengs: V3, b1: number, b2: number, id: number, zone = 9, ak = 0, hoch = .002) { const t = normV(plusV(laengs, q.n, -(laengs[0] * q.n[0] + laengs[1] * q.n[1] + laengs[2] * q.n[2]))), s = normV(zeugKreuz(t, q.n)), m = plusV(q.p, q.n, hoch), e = (a: number, b: number): ZPunkt => ({ p: plusV(plusV(m, t, a * b1), s, b * b2), n: normV(plusV(plusV(q.n, t, a * .25), s, b * .25)), w: q.w, u: a, v: b, rand: .5, ak, id }); zBahn(h, [[e(-1, -1), e(-1, 1)], [e(1, -1), e(1, 1)]], zone, false, true); }
const wegAn = (l: ZWeg[], t: number): [ZWeg, V3] => { const i = klemm(Math.round(t * (l.length - 1)), 1, l.length - 2); return [l[i], plusV(l[i + 1].p, l[i - 1].p, -1)]; };

// ---------------------------------------------------------------- Sättel

/** Maße eines Sattels: x von vorn bis hinten, h Höhe über dem Rücken und b halbe Breite je Stelle t (0 vorn, 1 hinten), Pausche: [Höhe, von l, bis l, Breite, Abstand von der Vorderkante]. */
interface SattelMass { x: [number, number]; h: number[][]; b: number[][]; blatt?: Zuschnitt; klein?: Zuschnitt; pausche?: number[]; hinten?: number[]; buegel: [number, number]; art: 'eisen' | 'holz' | 'barock'; sitz: number; sitzAk?: number; gurt?: number }
const KLEINBLATT: Zuschnitt = { von: .06, tief: .245, vorn: [[.06, .15], [.15, .165], [.25, .135]], hinten: [[.06, -.09], [.15, -.05], [.25, .0]], rv: .07, rh: .11 };
const SAETTEL: Record<string, SattelMass> = {
  vielseitig: { x: [.235, -.225], h: [[0, .05], [.06, .086], [.14, .088], [.28, .06], [.5, .042], [.72, .058], [.88, .1], [.95, .113], [1, .098]], b: [[0, .04], [.08, .062], [.3, .088], [.5, .112], [.7, .14], [.88, .15], [.97, .13], [1, .1]], blatt: { von: .07, tief: .54, vorn: [[.07, .17], [.2, .2], [.34, .228], [.46, .2], [.54, .165]], hinten: [[.07, -.09], [.3, -.085], [.45, -.06], [.54, -.03]], rv: .075, rh: .085 }, pausche: [.02, .2, .42, .03, .035], buegel: [.1, .925], art: 'eisen', sitz: -.02 },
  dressur: { x: [.225, -.225], h: [[0, .06], [.06, .102], [.14, .104], [.28, .064], [.48, .04], [.68, .062], [.86, .122], [.94, .14], [1, .122]], b: [[0, .042], [.08, .066], [.3, .088], [.5, .112], [.7, .142], [.88, .154], [.97, .134], [1, .1]], blatt: { von: .07, tief: .63, vorn: [[.07, .15], [.3, .172], [.5, .165], [.63, .14]], hinten: [[.07, -.09], [.3, -.1], [.5, -.08], [.63, -.045]], rv: .06, rh: .08 }, pausche: [.034, .16, .5, .03, .045], buegel: [.075, .925], art: 'eisen', sitz: -.03 },
  spring: { x: [.24, -.215], h: [[0, .045], [.07, .076], [.15, .076], [.3, .054], [.5, .044], [.72, .055], [.88, .084], [.95, .093], [1, .08]], b: [[0, .04], [.08, .062], [.3, .086], [.5, .11], [.7, .134], [.88, .142], [.97, .122], [1, .094]], blatt: { von: .07, tief: .5, vorn: [[.07, .185], [.17, .235], [.3, .292], [.4, .262], [.5, .185]], hinten: [[.07, -.075], [.28, -.06], [.42, -.03], [.5, .01]], rv: .09, rh: .08 }, pausche: [.026, .16, .4, .034, .04], hinten: [.018, .24, .38, .028, .05], buegel: [.115, .985], art: 'eisen', sitz: -.01 },
  pony: { x: [.205, -.17], h: [[0, .045], [.09, .078], [.2, .072], [.5, .046], [.76, .07], [.92, .094], [1, .078]], b: [[0, .04], [.1, .066], [.35, .094], [.6, .124], [.85, .14], [.96, .12], [1, .09]], blatt: { von: .07, tief: .43, vorn: [[.07, .15], [.24, .19], [.43, .145]], hinten: [[.07, -.09], [.24, -.095], [.43, -.045]], rv: .1, rh: .1 }, pausche: [.018, .16, .34, .03, .04], buegel: [.085, .99], art: 'eisen', sitz: -.015 },
  islandsattel: { x: [.2, -.3], h: [[0, .036], [.08, .06], [.2, .056], [.5, .042], [.78, .052], [.92, .072], [1, .056]], b: [[0, .04], [.09, .066], [.3, .1], [.55, .13], [.8, .15], [.94, .134], [1, .1]], blatt: { von: .07, tief: .58, vorn: [[.07, .11], [.3, .135], [.58, .1]], hinten: [[.07, -.16], [.3, -.155], [.58, -.105]], rv: .08, rh: .1 }, pausche: [.014, .2, .44, .028, .035], buegel: [.06, .945], art: 'eisen', sitz: -.05 },
  barock: { x: [.23, -.25], h: [[0, .11], [.05, .162], [.12, .172], [.2, .112], [.34, .054], [.54, .044], [.7, .07], [.84, .142], [.93, .172], [1, .15]], b: [[0, .07], [.06, .116], [.18, .128], [.34, .108], [.5, .116], [.7, .148], [.9, .166], [1, .13]], blatt: { von: .07, tief: .55, vorn: [[.07, .18], [.3, .205], [.55, .165]], hinten: [[.07, -.12], [.3, -.12], [.55, -.075]], rv: .06, rh: .06 }, pausche: [.022, .12, .3, .04, .045], buegel: [.075, .89], art: 'barock', sitz: -.025 },
  western: { x: [.25, -.27], h: [[0, .11], [.05, .142], [.13, .146], [.2, .098], [.36, .052], [.58, .05], [.76, .09], [.9, .162], [.96, .176], [1, .16]], b: [[0, .075], [.06, .136], [.15, .13], [.24, .1], [.45, .12], [.72, .16], [.9, .172], [1, .14]], buegel: [.075, .905], art: 'holz', sitz: -.04, gurt: 1.7 },
  damensattel: { x: [.25, -.28], h: [[0, .05], [.08, .074], [.25, .064], [.6, .052], [.84, .066], [.94, .076], [1, .06]], b: [[0, .06], [.08, .1], [.35, .142], [.75, .168], [.93, .15], [1, .11]], blatt: { von: .07, tief: .5, vorn: [[.07, .18], [.3, .19], [.5, .15]], hinten: [[.07, -.12], [.3, -.11], [.5, -.06]], rv: .1, rh: .12 }, buegel: [.11, .945], art: 'eisen', sitz: -.02, sitzAk: 1 },
};
/** Steigbügel, gedreht, wie ein Fuß ihn hält. tritt: Höhe der Trittfläche. */
function steigbuegel(h: Teil, M: SattelMass, s: number, z: number, d: Detail) {
  const [x, tritt] = M.buegel, dreh = .95, e1: V3 = [Math.cos(dreh) * s, 0, Math.sin(dreh)], e2: V3 = [0, 1, 0], holz = M.art === 'holz', barock = M.art === 'barock', b = holz ? .07 : .062, H = holz ? .15 : .148, m: V3 = [x, tritt + H * .5 - .02, z];
  ring3(h, m, e1, e2, b, H / 2, w => { const u = glatt(-.35, -.8, Math.sin(w)); return holz ? [.0085, misch(.026, .034, u)] : barock ? [.006, misch(.012, .03, u)] : [misch(.0062, .0045, u), misch(.0062, .021, u)]; }, dichteZ(d, 9, 12, 22, 3), dichteZ(d, 3, 4, 8, 2), 7, RUMPF_W, { ak: holz ? 1 : 0, hell: w => holz ? 1 : misch(1, .16, glatt(-.62, -.8, Math.sin(w))), form: w => { const c = Math.cos(w), q = Math.sin(w), unten = q < 0; return [Math.sign(c) * Math.pow(Math.abs(c), unten ? .62 : 1) * b * (unten ? 1 : holz ? .92 : 1 - .3 * q * q), unten ? -Math.pow(-q, .42) * H * .5 : q * H * .5]; } });
}
function sattelNetz(h: Teil, form: string, d: Detail) {
  const M = SAETTEL[form] || SAETTEL.vielseitig, [x0, x1] = M.x, lang = x0 - x1, fern = d === 3, H = (t: number) => pferdKurve(M.h, klemm(t, 0, 1)), B = (t: number) => pferdKurve(M.b, klemm(t, 0, 1)), dame = form === 'damensattel', west = form === 'western', T = rumpfBahn();
  // Sitz: eine Fläche von vorn nach hinten, an den Seiten bis unter das Blatt, vorn und hinten geschlossen
  const ti = fern ? [0, .1, .5, .93] : Array.from({ length: dichteZ(d, 8, 11, 24, 4) + 1 }, (_, i) => i / dichteZ(d, 8, 11, 24, 4)), nw = dichteZ(d, 6, 8, 20, 3), gl = (f: (t: number) => number, t: number) => fern ? f(t) : (f(t - .025) + 2 * f(t) + f(t + .025)) / 4;
  const reihe = (t: number, zu: number): ZPunkt[] => { const x = x0 - t * lang - zu * .014, o = rumpfOben(x), hh = zu ? .012 : gl(H, t) + (fern ? .014 : 0), bb = gl(B, t) * (zu ? .94 : 1); return Array.from({ length: nw + 1 }, (_, j): ZPunkt => { const w0 = j / nw * 2 - 1, w = Math.sign(w0) * Math.pow(Math.abs(w0), .85), z = w * bb, seit = anForm(T.f, [x, o - Math.abs(z) * .25, z], .018), rund = zu ? 0 : 1 - Math.abs(w) ** (west || form === 'barock' ? 3.4 : 2.7); return { p: [x, misch(seit[1], o + hh, rund), z], n: KEIN_N, w: RUMPF_W, u: w, v: t * lang + zu * .09, rand: 0, ak: M.sitzAk || 0, id: 1, hell: zu ? .7 : 1 }; }).map((q, j, l) => { let a = 0, b = 0; for (let i = 0; i < l.length - 1; i++) { const e = Math.hypot(...plusV(l[i + 1].p, l[i].p, -1)); if (i < j) a += e; else b += e; } return { ...q, rand: zu > 0 ? .08 : Math.min(a, b, (1 - t) * lang + .004) }; }); };
  zBahn(h, [reihe(0, -1), ...ti.map(t => reihe(t, 0)), reihe(1, 1)], 5);
  // Kissen unter dem Kranz
  if (!fern && !west) for (const s of [1, -1]) { const nk = dichteZ(d, 2, 3, 8, 2), l = Array.from({ length: nk + 1 }, (_, i): ZWeg => { const t = i / nk, q = rumpfPunkt(misch(-.06, x1 + .012, t), .085, misch(.006, .024, t), s); return { p: q.p, n: q.n, w: RUMPF_W }; }); strang(h, [...l, { ...l[l.length - 1], p: plusV(l[l.length - 1].p, [-.012, 0, 0]) }], t => t === 1 ? .004 : .023, dichteZ(d, 4, 5, 10, 4), 5, {}); }
  const bump = (q: number[] | undefined, x: number, l: number, kante: number, r: number) => q ? q[0] * glocke(x - kante + r * q[4], 0, q[3]) * glatt(q[1] - .05, q[1] + .03, l) * glatt(q[2] + .06, q[2] - .02, l) : 0;
  for (const s of [1, -1]) {
    const bl = dame ? s < 0 ? { ...M.blatt!, tief: .66, vorn: [[.07, .2], [.35, .22], [.66, .17]], hinten: [[.07, -.13], [.35, -.12], [.66, -.05]] } : M.blatt! : M.blatt;
    if (bl) platte(h, bl, { na: dichteZ(d, 5, 7, 18, 2), ns: dichteZ(d, 4, 6, 16, 2), seite: s, zone: 5, dick: fern ? 0 : .006, id: 2, plus: (x, l) => misch(.018, .036, glatt(.07, .2, l)) + bump(M.pausche, x, l, pferdKurve(bl.vorn, l), 1) + bump(M.hinten, x, l, pferdKurve(bl.hinten, l), -1) + (d === 2 ? .002 * glocke(l, .3, .1) : 0) });
    if (west) { // Schweißblatt, Fender und Sitzblatt
      platte(h, { von: 0, tief: .35, vorn: [[0, .25], [.05, .27], [.35, .255]], hinten: [[0, -.35], [.05, -.37], [.35, -.35]], rv: .1, rh: .1 }, { na: dichteZ(d, 5, 7, 18, 2), ns: dichteZ(d, 3, 4, 10, 1), seite: s, zone: 5, dick: fern ? 0 : .009, id: 2, plus: () => .034 });
      if (!fern) platte(h, { von: .1, tief: .27, vorn: [[.1, .15], [.27, .1]], hinten: [[.1, -.2], [.27, -.12]], rv: .09, rh: .12 }, { na: dichteZ(d, 4, 5, 14, 2), ns: dichteZ(d, 2, 3, 8, 1), seite: s, zone: 5, dick: .006, id: 2, plus: (_x, l) => misch(.03, .05, glatt(.1, .17, l)) });
      platte(h, { von: .2, tief: .62, vorn: [[.2, .13], [.42, .135], [.62, .095]], hinten: [[.2, .0], [.42, -.03], [.62, .03]], rv: .04, rh: .04 }, { na: dichteZ(d, 3, 4, 10, 1), ns: dichteZ(d, 3, 5, 14, 2), seite: s, zone: 5, dick: fern ? 0 : .006, id: 2, gr: 13, plus: (_x, l) => misch(.05, .07, glatt(.25, .6, l)) });
    } else if (M.blatt && !fern) platte(h, { ...KLEINBLATT, vorn: KLEINBLATT.vorn.map(([l, x]) => [l, x + M.buegel[0] - .1]), hinten: KLEINBLATT.hinten.map(([l, x]) => [l, x + M.buegel[0] - .1]) }, { na: dichteZ(d, 4, 5, 14, 2), ns: dichteZ(d, 2, 3, 9, 1), seite: s, zone: 5, dick: .006, id: 2, plus: (_x, l) => misch(-.004, .056, glatt(.075, .165, l)) });
    if (dame && s > 0) continue; const [bx, tritt] = M.buegel, bis = west ? .62 : bl!.tief + .012, zB = rumpfPunkt(bx, bis, west ? .066 : .05, s).p[2] - (fern ? .058 * s : 0);
    if (!fern || !west) { const von = west ? .5 : .2, n = dichteZ(d, 3, 5, 10, 1), l = Array.from({ length: n + 1 }, (_, i): ZWeg => { const q = rumpfPunkt(bx, misch(von, bis, i / n), .05, s); return { ...q, w: RUMPF_W, gr: 11 }; }); band3(h, [...l, { p: [bx, tritt + (west ? .133 : .13), zB], n: [0, 0, s], w: RUMPF_W, gr: 12 }], .0125, 5, { flach: fern || d === 0, dick: .003 }); }
    steigbuegel(h, M, s, zB, d);
  }
  // Gurt: unter dem Blatt hervor, am Bauch zusammen
  const g = (M.gurt || 1) * .031, gx = M.blatt ? (pferdKurve(M.blatt.vorn, M.blatt.tief) + pferdKurve(M.blatt.hinten, M.blatt.tief)) / 2 + .015 : .1, ende = T.ende[Math.round((RT_X - .2) / RT_DX)], halb = dichteZ(d, 5, 6, 14, 2), weg = (t: number, s: number): ZWeg => { const l = misch(.34, ende, t), q = rumpfPunkt(misch(gx, .205, glatt(0, .6, t)), Math.min(l, ende - .001), misch(.03, .013, glatt(.35, .7, t)), s); if (t === 1) { q.p[2] = 0; q.n = [0, -1, 0]; } return { ...q, w: RUMPF_W }; };
  band3(h, [...Array.from({ length: halb + 1 }, (_, i) => weg(i / halb, 1)), ...Array.from({ length: halb }, (_, i) => weg(1 - (i + 1) / halb, -1))], g, west ? 4 : 5, { gr: 10, flach: fern, dick: .008 });
  const top = (x: number, plus: number): V3 => [x, rumpfOben(x) + plus, 0], rohr = (l: V3[], r: (t: number) => number, n: number, m: number, zone = 5, ak = 0) => strang(h, new THREE.CatmullRomCurve3(l.map(p => new THREE.Vector3(...p))).getPoints(m).map(v => ({ p: [v.x, v.y, v.z] as V3, n: [1, 0, 0] as V3, w: RUMPF_W })), r, n, zone, { ak });
  if (west) { const f = top(.225, .11), k = top(.262, .222); rohr([f, mischV(f, k, .6), k], t => misch(.028, .017, glatt(0, .7, t)), dichteZ(d, 6, 7, 14, 3), dichteZ(d, 2, 3, 6, 1)); if (!fern) knolle(h, plusV(k, [.008, .006, 0]), [.044, .013, .04], RUMPF_W, 5, dichteZ(d, 6, 8, 16, 4), { kipp: -.22 }); if (!fern) for (const s of [1, -1]) for (const [x, l] of [[.215, .17], [-.29, .17], [-.29, .3]]) { const q = rumpfPunkt(x, l, .04, s); plakette(h, { ...q, w: RUMPF_W }, [1, 0, 0], .02, .02, 2); } }
  if (form === 'pony' && !fern) rohr([top(.158, .06), top(.185, .1), top(.195, .118), top(.185, .1), top(.158, .06)].map((p, i): V3 => [p[0], p[1], (i - 2) * .027]), () => .0085, dichteZ(d, 4, 5, 9, 3), dichteZ(d, 5, 8, 16, 3));
  if (form === 'barock' && !fern) for (const s of [1, -1]) for (const [x, l] of [[.15, .13], [-.17, .16]]) { const q = rumpfPunkt(x, l, .062, s); plakette(h, { ...q, w: RUMPF_W }, [1, 0, 0], .017, .017, 2); }
  if (dame) { const n = dichteZ(d, 5, 7, 14, 3), m = dichteZ(d, 4, 6, 14, 2), o = rumpfOben(.2); rohr([[.19, o + .03, -.035], [.2, o + .1, -.055], [.195, o + .155, -.09], [.175, o + .175, -.135]], t => misch(.031, .017, t), n, m); if (!fern) rohr([[.15, o + .005, -.06], [.165, o + .03, -.125], [.185, o + .05, -.18], [.17, o + .052, -.235], [.125, o + .025, -.275]], t => misch(.026, .015, t), n, m); if (!fern) { knolle(h, [.175, o + .175, -.135], [.017, .017, .017], RUMPF_W, 5, n); knolle(h, [.125, o + .025, -.275], [.015, .015, .015], RUMPF_W, 5, n); } }
}

// ---------------------------------------------------------------- Schabracken

const DECKEN: Record<string, { z: Zuschnitt; dick: number; zone: number }> = {
  rund: { z: { von: 0, tief: .585, vorn: [[0, .325], [.2, .33], [.36, .325], [.585, .22]], hinten: [[0, -.33], [.25, -.325], [.42, -.28], [.585, -.17]], rv: .16, rh: .2 }, dick: .012, zone: 6 },
  eckig: { z: { von: 0, tief: .6, vorn: [[0, .325], [.3, .33], [.6, .27]], hinten: [[0, -.335], [.3, -.35], [.6, -.355]], rv: .09, rh: .05 }, dick: .012, zone: 6 },
  dressur: { z: { von: 0, tief: .675, vorn: [[0, .325], [.3, .325], [.675, .235]], hinten: [[0, -.35], [.3, -.375], [.675, -.39]], rv: .07, rh: .035 }, dick: .012, zone: 6 },
  barock: { z: { von: 0, tief: .56, vorn: [[0, .325], [.3, .325], [.56, .27]], hinten: [[0, -.37], [.3, -.43], [.76, -.51]], rv: .05, rh: .004, spitz: .2 }, dick: .014, zone: 6 },
  lammfell: { z: { von: 0, tief: .5, vorn: [[0, .33], [.2, .335], [.34, .32], [.5, .22]], hinten: [[0, -.33], [.2, -.33], [.36, -.28], [.5, -.17]], rv: .15, rh: .18 }, dick: .03, zone: 8 },
};
function deckeNetz(h: Teil, form: string, d: Detail) {
  const D = DECKEN[form] || DECKEN.rund, fell = form === 'lammfell'; for (const s of [1, -1]) platte(h, D.z, { na: dichteZ(d, 8, 11, 26, 3), ns: dichteZ(d, 6, 8, 20, 3), seite: s, zone: D.zone, dick: d === 3 ? 0 : D.dick, plus: (x, l) => (fell ? (d === 3 ? .012 : .022) + (d === 2 ? .004 * (rausch(x * 91 + l * 57) - .5) : 0) + (d === 3 ? 0 : .012) * Math.max(glatt(.2, .31, x), glatt(-.2, -.31, x), glatt(.36, .47, l)) : D.dick + .003) + (form === 'barock' ? .006 * glatt(-.26, -.42, x) * glatt(.3, .55, l) : 0) });
}

// ---------------------------------------------------------------- Zaumzeug: Trensen und Halfter

let kopfForm: PferdForm | null = null;
const zaumW = (p: V3): Gewicht => p[0] > .98 ? KOPF_W : gewichtP(p);
/** Wo der Zügel angreift, in Kopfmaßen (s, h, z). Der Ring liegt an der rechten und linken Seite gleich. */
const GEBISSE: Record<string, V3> = { englisch: [.487, -.03, .078], hannoversch: [.487, -.03, .078], micklem: [.487, -.03, .078], gebisslos: [.385, -.05, .09], barock: [.53, -.115, .078], western: [.53, -.115, .078] };
function zaumNetz(h: Teil, form: string, d: Detail, halfter: boolean) {
  kopfForm ||= new PferdForm([HALS, KOPF], MUSKELN.slice(9)); const f = kopfForm, fern = d === 3, F = (a: number) => Math.max(1, Math.round(a * dichteZ(d, .5, .68, 2, .3))), flach = fern || d === 0;
  /** Riemen durch Kopfpunkte. */
  const riem = (pkt: V3[], b: number, n: number, zone: number, plus = .008, o: RiemenMass = {}) => { const l = spurAuf(f, pkt, plus, F(n), zaumW); band3(h, l, b, zone, { flach, ...o }); return l; };
  const um = (s0: number, s1: number, oben: number, unten: number, b: number, von = 0, bis = 1, n = 12): V3[] => Array.from({ length: n + 1 }, (_, i) => { const w = misch(von, bis, i / n) * Math.PI * 2, c = Math.cos(w); return kopfP(misch(s0, s1, .5 - c * .5), c > 0 ? c * oben : c * unten, Math.sin(w) * b); });
  const kehle = (s: number): V3[] => [[.985, 2.03, s * .08], kopfP(.07, -.085, s * .115), kopfP(.14, -.15, s * .11), kopfP(.205, -.195, s * .065), kopfP(.235, -.21, 0)], genick: V3[] = [[.985, 2.045, .07], [.965, 2.075, 0], [.985, 2.045, -.07]], beide = (g: (s: number) => void) => { g(1); g(-1); };
  const metallring = (m: V3, r: number, s: number, dick = .0045) => { if (!fern) ring3(h, m, normV([KOPF_D[0], KOPF_D[1], -.12 * s]), normV([-KOPF_D[1], KOPF_D[0], -.25 * s]), r, r, () => [dick, dick], dichteZ(d, 7, 9, 20, 4), dichteZ(d, 3, 3, 7, 2), 9, KOPF_W); }, schnalle = (l: ZWeg[], t: number, b: number) => { if (!fern) { const [q, v] = wegAn(l, t); plakette(h, q, v, b * 1.15, b * 1.5, 1); } };
  if (!halfter) {
    const west = form === 'western', barock = form === 'barock', ohne = form === 'gebisslos', B = west || barock ? .013 : .0095;
    beide(s => {
      const ab = ohne ? .375 : .472, l = riem([kopfP(ab, -.014, s * .075), kopfP(.33, -.02, s * .09), kopfP(.15, -.055, s * .12), kopfP(.04, -.02, s * .11), [.985, 2.045, s * .066]], B, 9, 5, .013); schnalle(l, .42, B);
      if (!west && !fern) { const k = riem(kehle(s), .0065, 8, 5, .014); schnalle(k, .3, .0065); }
      if (ohne) { metallring(kopfP(.385, -.03, s * .088), .019, s); if (!fern) riem([kopfP(.395, -.04, s * .08), kopfP(.33, -.13, s * .055), kopfP(.29, -.17, 0)], .0075, 5, 5, .01); return; }
      const g = kopfP(.487, -.012, s * .069);
      if (fern) return; if (west || barock) { // Kandare mit Baum: oben Backenstück, unten Zügelring
        const o = kopfP(.462, .03, s * .073), u = kopfP(.53, -.108, s * .078), m = kopfP(.512, -.05, s * .078); strang(h, [o, g, m, u].map((p, i): ZWeg => ({ p: plusV(p, barock && i === 2 ? [.01, 0, 0] : [0, 0, 0]), n: [0, 0, s], w: KOPF_W })), t => t > .25 && t < .5 ? .008 : .0055, dichteZ(d, 4, 5, 8, 3), 9, { platt: .7 }); metallring(kopfP(.54, -.12, s * .079), .012, s); if (!fern) plakette(h, { p: plusV(g, [0, 0, s * .009]), n: [0, 0, s], w: KOPF_W }, [1, 0, 0], .015, .015, 2);
        if (!fern) { const [q, v] = wegAn(l, .82); plakette(h, { ...q, p: plusV(q.p, q.n, .004) }, v, .02, .02, 2); }
      } else { metallring(plusV(g, [.004, -.006, s * .004]), .025, s); if (!fern) knolle(h, plusV(g, [0, 0, -s * .004]), [.009, .009, .012], KOPF_W, 9, dichteZ(d, 4, 5, 9, 3)); }
      if (form === 'micklem') { const m = riem([kopfP(.29, -.03, s * .1), kopfP(.4, -.05, s * .085), kopfP(.5, -.07, s * .06), kopfP(.55, -.09, 0)], .0085, 7, 5, .012); schnalle(m, .55, .0085); riem([kopfP(.285, -.03, s * .1), kopfP(.25, -.13, s * .08), kopfP(.235, -.2, 0)], .0085, 6, 5, .012); if (!fern) { const q = kopfP(.287, -.03, s * .1), p = anForm(f, q, .016, 3); ring3(h, p, [KOPF_D[0], KOPF_D[1], 0], [-KOPF_D[1], KOPF_D[0], 0], .014, .014, () => [.0035, .0035], dichteZ(d, 6, 7, 16, 4), 3, 9, KOPF_W); } }
      if ((form === 'englisch' || form === 'barock' || form === 'hannoversch') && d) { if (!fern) riem([kopfP(form === 'hannoversch' ? .4 : .345, -.03, s * .088), kopfP(.24, -.035, s * .11), kopfP(.1, -.06, s * .12), kopfP(.03, -.03, s * .1)], .0055, 6, 5, .009); }
    });
    // Nasenriemen
    if (form === 'englisch') schnalle(riem(um(.36, .345, .088, .14, .088), .011, 13, 5, .012), .74, .011);
    if (form === 'hannoversch') { if (!fern) riem(um(.405, .505, .085, .075, .078), .0165, 13, 5, .009, { ak: 1 }); schnalle(riem(um(.405, .505, .085, .075, .078), .0095, 13, 5, .0145), .72, .0095); }
    if (form === 'micklem') riem([kopfP(.288, -.03, -.1), kopfP(.312, .03, -.085), kopfP(.33, .08, -.045), kopfP(.333, .09, 0), kopfP(.33, .08, .045), kopfP(.312, .03, .085), kopfP(.288, -.03, .1)], .0115, 9, 5, .012);
    if (form === 'barock') riem(um(.365, .35, .088, .14, .088), .0155, 13, 5, .013, { ak: 2 });
    if (ohne) { if (!fern) riem(um(.39, .375, .085, .12, .083, -.27, .27, 7), .0185, 8, 5, .009, { ak: 1 }); schnalle(riem(um(.39, .375, .085, .12, .083), .0115, 13, 5, .0155), .7, .0115); }
    // Stirnband, Genickstück
    const zb = barock ? .019 : west ? .013 : .0115, st = riem([kopfP(.035, -.02, .11), kopfP(.04, .04, .1), kopfP(.045, .1, .05), kopfP(.045, .11, 0), kopfP(.045, .1, -.05), kopfP(.04, .04, -.1), kopfP(.035, -.02, -.11)], zb, 10, 5, .014, { ak: 2 }); riem(genick, west || barock ? .015 : .013, 5, 5, .01);
    if ((west || barock) && !fern) for (const t of [.06, .94]) { const [q, v] = wegAn(st, t); plakette(h, { ...q, p: plusV(q.p, q.n, .004) }, v, west ? .026 : .02, west ? .026 : .02, 2); }
  } else if (form === 'strick') {
    const n = dichteZ(d, 4, 5, 9, 3), seil = (pkt: V3[], m: number, plus = .008) => { const l = spurAuf(f, pkt, plus, F(m), zaumW); if (fern) band3(h, l, .009, 12, { flach }); else strang(h, l, .0085, n, 12); }, knoten = (p: V3, r = .0165) => { if (d !== 3) knolle(h, anForm(f, p, .012, 3), [r, r * .82, r], KOPF_W, 12, dichteZ(d, 5, 6, 12, 4), { kipp: .6 }); };
    seil(um(.375, .4, .09, .125, .09), 14); for (const s of [1, -1]) { seil([kopfP(.38, -.035, s * .088), kopfP(.28, -.045, s * .105), kopfP(.14, -.055, s * .12), kopfP(.04, -.02, s * .11), [.985, 2.045, s * .07]], 9); seil([kopfP(.395, -.125, 0), kopfP(.27, -.17, s * .035), kopfP(.15, -.19, s * .075), kopfP(.09, -.1, s * .115), kopfP(.05, -.03, s * .112)], 9, .01); knoten(kopfP(.378, -.035, s * .088)); knoten(kopfP(.368, .055, s * .05), .0135); if (d) knoten(kopfP(.085, -.085, s * .115), .0135); } seil(genick, 5, .01); knoten(kopfP(.4, -.128, 0), .021);
    if (!fern) strang(h, Array.from({ length: F(7) + 1 }, (_, i): ZWeg => { const w = i / F(7) * Math.PI * 2; return { p: plusV(kopfP(.4, -.178, 0), [Math.sin(w) * .018, Math.cos(w) * .036, Math.sin(w * .5) * .008 - .004]), n: [0, 0, 1], w: KOPF_W }; }), .0072, n, 12);
  } else {
    const leder = form === 'leder', blume = form === 'blumen', z = leder ? 5 : 4, zwei = form === 'zweifarbig', b = leder ? .0125 : .0135;
    if (zwei && !fern) riem(um(.385, .385, .09, .12, .09, -.2, .2, 7), .0215, 7, z, .008, { ak: 1 }); const na = riem(um(.385, .385, .09, .12, .09), b, 13, z, zwei ? .0125 : .009); schnalle(na, .68, b);
    beide(s => { const l = riem([kopfP(.375, -.02, s * .08), kopfP(.28, -.03, s * .1), kopfP(.14, -.05, s * .12), kopfP(.04, -.02, s * .11), [.985, 2.045, s * .07]], b * .9, 9, z, .0085, { ak: 0 }); schnalle(l, .72, b * .9); riem([kopfP(.27, -.03, s * .1), kopfP(.26, -.12, s * .08), kopfP(.25, -.19, 0)], b * .9, 6, z, .009); if (leder && !fern) { const q = anForm(f, kopfP(.2, -.04, s * .115), .013, 3); plakette(h, { p: q, n: f.n(...q, .008), w: KOPF_W }, [KOPF_D[0], KOPF_D[1], 0], .036, .0105, 3); } metallring(anForm(f, kopfP(.38, -.025, s * .083), .012, 3), .0155, s); metallring(anForm(f, kopfP(.268, -.035, s * .1), .012, 3), .0125, s, .004); if (!fern) riem(kehle(s), .0075, 7, z, .01); });
    riem(genick, b, 5, z, .01, { ak: zwei ? 1 : 0 }); if (!fern) metallring(plusV(kopfP(.39, -.135, 0), [0, -.004, 0]), .015, 1);
    if (zwei || blume) { const st = riem([kopfP(.035, -.02, .11), kopfP(.04, .04, .1), kopfP(.045, .1, .05), kopfP(.045, .11, 0), kopfP(.045, .1, -.05), kopfP(.04, .04, -.1), kopfP(.035, -.02, -.11)], b * .9, 10, z, .013, { ak: zwei ? 1 : 0 }); if (blume && !fern) { let i = 0; const kranz = (l: ZWeg[], n: number, von: number, bis: number, r: number) => { for (let k = 0; k < n; k++, i++) { const t = misch(von, bis, (k + .5) / n) * (l.length - 1), a = l[Math.floor(t)], c = l[Math.min(l.length - 1, Math.floor(t) + 1)], e = t - Math.floor(t), v = plusV(c.p, a.p, -1), q = normV(zeugKreuz(normV(v), a.n)), g = r * (.82 + rausch(i * 3.7) * .42), nn = normV(plusV(plusV(mischV(a.n, c.n, e), q, (rausch(i * 5.1) - .5) * .7), normV(v), (rausch(i * 7.3) - .5) * .6)); plakette(h, { p: plusV(mischV(a.p, c.p, e), q, (rausch(i * 9.1) - .5) * .014), n: nn, w: KOPF_W }, normV(plusV(normV(v), q, rausch(i) * 2 - 1)), g, g, 4 + i % 5, 13, i % 3 === 0 ? 1 : 0, .008 + rausch(i * 2.3) * .006); } }; kranz(st, dichteZ(d, 9, 13, 17, 0), .03, .97, .024); kranz(na, dichteZ(d, 5, 9, 13, 0), -.0 + .02, .22, .019); kranz(na, dichteZ(d, 5, 9, 13, 0), .78, .98, .019); } }
  }
}

// ---------------------------------------------------------------- Beinschutz

let beinForm: [PferdForm, PferdForm] | null = null;
const BEIN_MITTE: number[][][] = [[[.1, .492], [.165, .4635], [.22, .4675], [.3, .4695], [.4, .473], [.5, .475], [.56, .48]], [[.1, -.788], [.16, -.821], [.21, -.826], [.28, -.831], [.4, -.835], [.5, -.837], [.56, -.835]]];
/** Punkt außen am Röhrbein in Höhe y, Winkel w (0 vorn, Viertel außen). */
function beinPunkt(hinten: number, y: number, w: number, plus: number, s: number): { p: V3; n: V3; w: Gewicht } {
  beinForm ||= [new PferdForm([BEIN_V], []), new PferdForm([BEIN_H], [])]; const f = beinForm[hinten], c: V3 = [pferdKurve(BEIN_MITTE[hinten], y), y, .156], r: V3 = [Math.cos(w), 0, Math.sin(w)]; let g = .05; for (let i = 0; i < 4; i++) g += (plus - f.d(...plusV(c, r, g))) * .95; const p = plusV(c, r, g), n = f.n(...p), q = spiegelZ(p, s); return { p: q, n: spiegelZ(n, s), w: gewichtP(q) };
}
function beinNetz(h: Teil, form: string, d: Detail) {
  const n = dichteZ(d, 7, form === 'fell' ? 8 : 9, form === 'fell' ? 18 : 22, 4), fern = d === 3;
  for (const hi of [0, 1]) for (const s of [1, -1]) {
    if (form === 'glocken') { if (hi) continue; const w: Gewicht = [[s > 0 ? 9 : 12, 1]], R: number[][] = d === 3 ? [[.14, .488, .07, .064, 1], [.026, .534, .126, .1, 1]] : [[.148, .474, .046, .044, 1], [.14, .48, .061, .056, 1], [.126, .487, .063, .057, 1], [.115, .492, .061, .054, 1], [.09, .504, .081, .066, 1], [.058, .518, .098, .078, 1], [.03, .53, .109, .088, 1], [.024, .531, .11, .089, 1], [.024, .531, .104, .083, .6], [.09, .504, .075, .06, .4]].filter((_, i) => d || i !== 2);
      zBahn(h, [...R].reverse().map(([y, x, a, b, hell]) => Array.from({ length: n + 1 }, (_, j): ZPunkt => { const e = j / n * Math.PI * 2; return { p: [x + Math.cos(e) * a, y, (.155 + Math.sin(e) * b) * s], n: KEIN_N, w, u: j / n, v: y, rand: Math.min(.5, Math.abs(y - .024)), hell }; })), 10, false, s < 0); continue; }
    const y0 = form === 'bandagen' ? .165 : hi ? .215 : .212, y1 = form === 'bandagen' ? hi ? .5 : .455 : hi ? .505 : .445, m = dichteZ(d, 3, form === 'bandagen' ? 5 : 4, 13, 1), sehne = (w: number) => .5 - .5 * Math.cos(w);
    const reihe = (y: number, plus: (w: number) => number, extra: Partial<ZPunkt> = {}): ZPunkt[] => Array.from({ length: n + 1 }, (_, j) => { const e = j / n * Math.PI * 2, q = beinPunkt(hi, y, e, plus(e), s); return { ...q, n: KEIN_N, u: j / n, v: y - y0, rand: Math.min(y - y0, y1 - y), id: hi, ...extra }; });
    if (form === 'bandagen') zBahn(h, [...(fern ? [] : [reihe(y0, () => -.002)]), ...Array.from({ length: m + 1 }, (_, i) => reihe(misch(y0, y1, i / m), e => .0095 + .003 * Math.sin((i * .8 + e / 6.283) * 6.283) * (d === 2 ? 1 : .4))), ...(fern ? [] : [reihe(y1, () => -.002)])], 11, false, s < 0);
    else { const fell = form === 'fell'; zBahn(h, [...(fern ? [] : [reihe(y0, () => 0, { hell: .6, ak: +fell })]), ...Array.from({ length: m + 1 }, (_, i) => { const t = i / m; return reihe(misch(y0, y1, t), e => (fell ? .014 : .0105) + .009 * sehne(e) * Math.sin(Math.min(1, t * 1.15) * Math.PI) - (t === 0 || t === 1 ? .003 : 0), { ak: +(fell && !fern) }); }), ...(fern ? [] : [reihe(y1, () => 0, { hell: .6, ak: +fell })])], 10, false, s < 0);
      if (fell && !fern) for (const y of [y0, y1]) { const k = dichteZ(d, 2, 3, 7, 2); zBahn(h, Array.from({ length: k + 1 }, (_, i) => { const a = (i / k - .5) * Math.PI; return reihe(y + Math.sin(a) * .026, e => .004 + Math.cos(a) * (.022 + (d === 2 ? .005 * rausch(i * 7 + Math.round(e * 9) * 13) : 0)), { ak: 0, rand: .5 }); }), 8, false, s < 0); } }
  }
}

// ---------------------------------------------------------------- Stoff

const ZEUG_NR: Record<Zeugart, number> = { sattel: 0, trense: 1, schabracke: 2, gamaschen: 3, halfter: 4 }, ZMUSTER: Record<string, number> = { borte: 1, wappen: 2, kariert: 3, gestreift: 4, blumen: 5 };
/** Drei gestickte Bilder nebeneinander: steigendes Pferd, Hofwappen aus Kinderhand, Meisterkranz. Deckkraft im roten Kanal. */
let stickBild: THREE.CanvasTexture | null = null;
function stickerei(): THREE.CanvasTexture {
  if (stickBild) return stickBild; const N = 256, c = document.createElement('canvas'); c.width = N * 3; c.height = N; const g = c.getContext('2d')!; g.fillStyle = '#000'; g.fillRect(0, 0, N * 3, N); g.fillStyle = g.strokeStyle = '#fff'; g.lineCap = g.lineJoin = 'round';
  g.save(); g.translate(N / 2, N / 2); g.scale(1.28, 1.28); g.fill(new Path2D(STEIGER), 'evenodd'); g.restore();
  g.save(); g.translate(N * 1.5, N / 2); g.lineWidth = 11; g.stroke(new Path2D('M-92-104Q0-122 92-104L88 18Q74 84 0 116Q-74 84-88 18Z')); g.beginPath(); g.ellipse(-4, 0, 44, 25, 0, 0, 7); g.fill(); g.lineWidth = 13; g.stroke(new Path2D('M-34 10L-40 58M-14 16L-15 60M12 16L13 60M32 10L38 56M-44-8L-66 48M30-8L52-44')); g.lineWidth = 24; g.stroke(new Path2D('M54-52L72-38')); g.lineWidth = 8; g.stroke(new Path2D('M46-62L44-76M56-66L58-79M34-52L24-40M26-40L15-29')); g.fillStyle = '#000'; g.beginPath(); g.arc(62, -50, 4, 0, 7); g.fill(); g.restore();
  g.save(); g.translate(N * 2.5, N / 2); g.fillStyle = '#fff'; for (const s of [1, -1]) for (let i = 0; i < 9; i++) { const w = .22 + i * .29, x = Math.sin(w) * 92 * s, y = Math.cos(w) * 92; for (const k of [-1, 1]) { g.save(); g.translate(x, y); g.rotate((Math.PI / 2 - w) * -s + (s < 0 ? Math.PI : 0) + k * .62 * s); g.beginPath(); g.ellipse(13 * s * (s < 0 ? -1 : 1), 0, 16, 6.5, 0, 0, 7); g.fill(); g.restore(); } } g.lineWidth = 17; g.lineCap = 'butt'; g.beginPath(); g.arc(0, -8, 38, Math.PI * .72, Math.PI * 2.28); g.stroke(); g.fillStyle = '#000'; for (let i = 0; i < 6; i++) { const w = Math.PI * (.86 + i * .256); g.beginPath(); g.arc(Math.cos(w) * 38, Math.sin(w) * 38 - 8, 3.6, 0, 7); g.fill(); } g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 7 : 17, w = i * Math.PI / 5 - Math.PI / 2; g.lineTo(Math.cos(w) * r, Math.sin(w) * r - 8); } g.fill(); g.restore();
  stickBild = new THREE.CanvasTexture(c); stickBild.anisotropy = 4; return stickBild;
}
/** Umriss eines steigenden Pferds, Kopf nach rechts, in einem Feld von −95 bis 95. */
const STEIGER = 'M28 -95l0 1 0 4 4 2 0 2 4 4 3 5 3 7 0 4 7 14 0 3-1 1-4 0-8-9-5-4-3-1 6 7 2 7 1 2 0 4-1 2 1 5 1 1 22 0 3 2 1 2-1 4 1 14-1 7 1 1 0 6 0 1-8-5 2-3 1-8-1-15 0-1-5 0-11 4-2 1 1 0 9 7 6 2 1 3 0 2-2 8-1 11 0 2 0 3 1 1-1 6-7-5 1-2 1-5 1-5 2-14-4-3-8-3-6-1-2 0-2 2-4 5-10 9-6 5-15 8-1 3 1 12-5 8-4 9-2 3-3 2 0 2 4 9 5 7 5 5 3 0 5 3-2 2-5 3-2 0-2-4-5-2-3-6-6-10-5-7-1-4 2-5-6 3-4 1 0 7 3 14 3 5 2 1 2 3 1 2-1 1 5 6 3 6 0 2-4-3 0 1 1 2-4-1 1 3-4-5-2 0-6-8-18-20-4-7-3-2-1-3-2-4 0-4 0-5 1-7 2-3 0-1 3-4 6-4 4 0 1-1 1-6 0-4 8-14 4-4 10-8 8-8 4-10 4-7 2-2 2-4 3-3 3-5 3-17 3-7 5-4 7-1 2-1 2-1zM-46 22l5 8 5 3-6 6-2 4 4 14 0 1-2-2-4-6-3-3-1-3-2-13 4-8z';
function zeugStoff(): THREE.MeshStandardMaterial {
  const fuenf = () => ({ value: Array.from({ length: 5 }, () => new THREE.Color()) }), u: FellWerte = { uZ1: fuenf(), uZ2: fuenf(), uZM: fuenf(), uZF: { value: new Float32Array(10) }, uWp: { value: null }, uWo: { value: new THREE.Vector4(0, 0, 1, 0) } }, m = new THREE.MeshStandardMaterial({ roughness: .5, metalness: 0, side: THREE.DoubleSide }); m.userData.u = u;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u); weltStoff(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 ur,art,zg;varying vec4 vZ;varying vec3 vR;varying float vH;flat varying vec3 vF1,vF2,vMe;flat varying vec4 vA;uniform vec3 uZ1[5],uZ2[5],uZM[5];uniform float uZF[10];`).replace('#include <begin_vertex>', `#include <begin_vertex>
      {int i=int(art.z+.5);vF1=uZ1[i];vF2=uZ2[i];vMe=uZM[i];vA=vec4(art.x,art.w,uZF[i],uZF[i+5]);vR=ur.xyz*2.5;vH=art.y/127.5;vZ=vec4(zg.x,zg.y*4.,zg.z*.5,zg.w*32.);}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec4 vZ;varying vec3 vR;varying float vH;flat varying vec3 vF1,vF2,vMe;flat varying vec4 vA;uniform sampler2D uWp;uniform vec4 uWo;float gRau,gHoch,gSpek,gSchein;${RAUSCH_GLSL}
      float kante(float d,float b,float w){w+=1e-5;return 1.-smoothstep(b-w,b+w,d);}
      float streif(float x,float b){float w=fwidth(x)*.7+1e-5,f=abs(fract(x)-.5);return mix(smoothstep(b*.5+w,b*.5-w,f),b,smoothstep(.25,.6,w));}
      // Blüte um den Nullpunkt, Halbmesser 1: x Blatt, y Mitte, z Höhe
      vec3 bluete(vec2 p,float n,float w){float r=length(p),a=atan(p.y,p.x)*n*.5,k=abs(cos(a)),R=.5+.5*sqrt(k);float b=smoothstep(R+w,R-w,r),m=smoothstep(.27+w,.27-w,r);return vec3(b,m,b*(.35+.65*k*smoothstep(0.,.8,r))+m*.4);}
      vec3 bluete(vec2 p,float n){return bluete(p,n,fwidth(p.x)+fwidth(p.y)+.01);}`)
      .replace('#include <color_fragment>', `
      vec3 c=vF1,r=vR;float z=vA.x,ak=vA.y,mu=vA.z,fo=vA.w,u=vZ.x,v=vZ.y,rd=vZ.z,id=vZ.w;gRau=.6;gHoch=0.;gSpek=1.;gSchein=.15;float glanz=0.,na0=1.;
      vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),fn=normalize(vNormal),vd=normalize(vViewPosition),q1=cross(py,fn),q2=cross(fn,px);float qd=dot(px,q1);qd=abs(qd)<1e-12?1e-12:qd;float fern=length(fwidth(r)),nah=smoothstep(.0045,.0014,fern),nah2=smoothstep(.0014,.0005,fern),lu2=dot(vF2,vec3(.3,.6,.1)),lu1=dot(vF1,vec3(.3,.6,.1));bool metall=false;
      if(z<5.5){
        bool zier=ak>1.5&&ak<2.5&&mu>.5;if(ak>.5&&ak<1.5)c=vF2;float w=.5,ka=smoothstep(.0055,.0008,rd);
        if(z<4.5){ // Gurtband: Köper, matt
          float k=(v+u*.006*sign(u))*330.;float g=sin(k)*.5+.5;c*=.86+.2*mix(.5,g,nah2);gHoch=g*.0005*nah2;gRau=.82;gSpek=.45;float na=kante(abs(rd-.0032),.0006,fwidth(rd))*step(.4,fract(v*150.))*nah;c=mix(c,c*1.5+.05,na*.6);c*=1.-.35*ka;gSchein=.25;}
        else if(mu>5.5&&mu<6.5){ // Seil: zwei Stränge umeinander
          float a=fract(v/.019+u*.55),g=sin(a*3.1416);c=mix(vF1,vF2,step(.5,fract(v/.038+u*.275)));c*=.55+.55*g;c*=.85+.3*nse(r*300.)*nah;gHoch=g*.0035;gRau=.8;gSpek=.4;}
        else if(zier){
          if(mu<1.5){float k=v/.0145,x=(fract(k)-.5)*2.,l=length(vec2(x,u*1.55)),kn=smoothstep(1.,.8,l);c=mix(vF1*.7,vF2*(.8+.25*hsh(vec3(floor(k),1.,2.))),kn);gHoch=kn*sqrt(max(0.,1.-l*l))*.005;gRau=mix(.5,.18,kn);gSpek=1.+kn;}
          else{float k=v/.034,x=abs(fract(k)-.5)*2.,y=abs(u),ra=smoothstep(.8,.86,y)*smoothstep(1.,.95,y),mu2=smoothstep(.16,.02,abs(x-y*.95))+smoothstep(.3,.2,length(vec2((x-1.)*1.1,y)));mu2=clamp(mu2+ra,0.,1.);c=vF1*.8;gHoch=mu2*.0022*mix(.2,1.,smoothstep(.0025,.0008,fern));if(mu2>.4){metall=true;}else{gRau=.5;}}
        }else{ // Leder: Narben, dunkle Kante, Steppnaht
          w=fbm(r*13.);float po=nah2>.02?zell(r*380.).x:.5,po2=nse(r*95.);c*=.74+.42*w;c*=1.+(po-.5)*.22*nah2;gHoch=(po*.00035*nah2+po2*.0004)*step(.0,rd);gRau=mix(.3,.5,w)+.08*(po2-.5);gSpek=.9;
          bool sitz=id>.5&&id<1.5&&z>4.5,plat=id>1.5&&id<2.5;
          if(sitz&&ak>.5){c*=.96+.08*po2;gRau=.92;gSpek=.3;gSchein=.5;}
          if(mu>4.5&&mu<5.5&&plat){float nr=smoothstep(.006,.0015,fern);vec2 q=vec2(u,v)/.078;vec2 zi=floor(q);q=(fract(q)-.5)*2.;float a=hsh(vec3(zi,2.))*6.28;q=mat2(cos(a),sin(a),-sin(a),cos(a))*q*1.18;float bw=fern*32.+.02;vec3 b=bluete(q,5.,bw),b2=bluete(q*1.9,5.,bw*1.9);float h=b.z*.6+b2.z*.7;c*=mix(.62,.8+.42*h,b.x);c=mix(c,vF2*.62,b.y*.8+(b.x-b2.x)*.16*smoothstep(.45,.8,b.z));gHoch+=h*.0035*nr;}
          float fa=fwidth(rd);na0=smoothstep(.34,.14,fwidth(v)*(plat?95.:150.));float dash=smoothstep(.16,.24,abs(fract((v+(plat?u:0.))*(plat?95.:150.))-.5));float ns=plat?.0085:.0042,nd=plat?.0011:.0006,na=kante(abs(rd-ns),nd,fa)*nah*dash*na0;vec3 faden=mix(c*1.8+.025,vF2,step(.5,fo)*(z<4.5?0.:1.));c=mix(c,faden,na*.75);gHoch+=na*.0006-kante(abs(rd-ns),nd*2.2,fa)*nah*.0004;
          c*=mix(1.,.42,ka*(sitz?.0:1.));gRau=mix(gRau,.4,ka);
          if(sitz){float kb=.0085,k=kante(rd,kb,fa+.0006);if(fo>.5&&k>.0){c=mix(c,vF2,k);gRau=mix(gRau,.16,k);gSpek=mix(gSpek,1.5,k);gHoch+=k*sin(clamp(rd/kb,0.,1.)*3.14)*.004;}else{c*=1.-.45*k;gHoch+=k*sin(clamp(rd/kb,0.,1.)*3.14)*.003;}float qn=kante(abs(rd-.03),.0009,fa)*nah;c*=1.-.35*qn;gHoch-=qn*.0008;}
        }
      }else if(z<6.5){
        // Decke: u liegt längs, v ab der Wirbelsäule
        vec2 q=vec2(u,v);bool samt=fo>2.5&&fo<3.5;float web=nah2>.02?.5+.5*sin(q.x*2600.)*sin(q.y*2600.):.5;gRau=.93;gSpek=.3;gSchein=.45;float po=0.;
        if(mu>2.5&&mu<3.5){if(lu2>.5){float a=streif(q.x/.052,.5),b=streif(q.y/.052,.5);c=mix(vF2,vF1,(a+b)*.5);}else{float a=streif(q.x/.13,.42),b=streif(q.y/.13,.42),a2=streif(q.x/.13+.5,.055),b2=streif(q.y/.13+.5,.055),a3=streif(q.x/.13+.02,.05),b3=streif(q.y/.13+.02,.05);c=vF1*mix(1.25,.45,(a+b)*.5);c=mix(c,vF2,max(a2,b2)*.75);c=mix(c,vec3(.5,.08,.06),max(a3,b3)*.55);}c*=.9+.2*mix(.5,sin((q.x+q.y)*1500.)*.5+.5,nah2);}
        else if(mu>3.5&&mu<4.5)c=mix(vF1,vF2,streif(q.x/(fo>.5&&fo<1.5?.034:.062),.5));
        else if(mu>4.5){for(int i=0;i<2;i++){float g=i==0?.088:.052;vec2 p=q/g+float(i)*vec2(.37,.61),zi=floor(p);vec3 h=vec3(hsh(vec3(zi,1.+float(i))),hsh(vec3(zi,5.)),hsh(vec3(zi,9.)));p=(fract(p)-.5-(h.xy-.5)*.34)/(i==0?.3+.06*h.z:.2);if(i==1&&h.z>.62)continue;float w=fern/g*3.4+.02,bl=smoothstep(1.+w,1.-w,length(vec2(p.x*.75+p.y*.65,(p.y*.75-p.x*.65)*2.4)-vec2(1.05,.3)));c=mix(c,vF1*.55,bl*.8);vec3 b=bluete(p,i==0?5.:6.,w);c=mix(c,i==0?vF2:mix(vF2,vec3(.95,.93,.86),.75),b.x);c=mix(c,vec3(.9,.62,.12),b.y);c*=1.-.14*b.x*(1.-b.z);}}
        if(!samt&&mu<3.5||mu>3.5&&mu<4.5&&!samt){vec2 s=vec2(q.x+q.y,q.x-q.y)/.062;vec2 a=abs(fract(s)-.5);float d=min(.5-a.x,.5-a.y),im=smoothstep(.035,.055,rd);float pu=smoothstep(0.,.3,d);po=mix(1.,pu,im);gHoch+=po*.0055*mix(.35,1.,smoothstep(.005,.0015,fern));c*=mix(1.,mix(.72,1.,smoothstep(.0,.1+fern*8.,d)),im*smoothstep(.02,.006,fern));}
        c*=.93+.1*web;gHoch+=web*.0003*nah2;
        if(samt){float n=nse(r*vec3(9.,5.,9.));c*=.8+.3*n;gSchein=1.5;gHoch+=n*.002;gRau=.8;}
        if(mu>1.5&&mu<2.5){vec2 p=(q-uWo.xy)/uWo.z;if(abs(p.x)<.5&&abs(p.y)<.5){float t=texture2D(uWp,vec2((p.x+.5+uWo.w)/3.,.5-p.y)).r;float f=.5+.5*sin((q.x*1.3+q.y)*2200.);c=mix(c,vF2*(.88+.2*mix(.5,f,nah2)),smoothstep(.35,.65,t));gHoch=mix(gHoch,.006,t);gRau=mix(gRau,.55,t);gSpek=mix(gSpek,.8,t);}}
        // Einfassung, Kordel, Borte
        float fa=fwidth(rd)*.8+.0004,t=q.x+q.y;bool hat=fo<9.;vec3 e=vH>.0&&uWo.w>-9.&&lu2>=0.?vF2:vF2;
        if(mu>.5&&mu<1.5){float b=kante(abs(rd-.034),.0135,fa),za=abs(fract(t/.026)-.5)*2.,y=abs(rd-.034)/.0135,m=smoothstep(.34,.14,abs(za-y));float ko=kante(abs(rd-.056),.0022,fa);c=mix(c,vF2*mix(.62,1.12,m),b);c=mix(c,vF2,ko);gHoch=mix(gHoch,.004+m*.002,max(b,ko));gRau=mix(gRau,.42,b);gSpek=mix(gSpek,1.1,b);}
        else if(mu<.5||mu<2.5&&mu>1.5){float ko=kante(abs(rd-.03),.0024,fa);c=mix(c,vF2*(.8+.3*step(.5,fract(t*110.))),ko);gHoch=mix(gHoch,.004,ko);}
        float ei=kante(rd,.0115,fa);c=mix(c,vF2*(.9+.12*sin(t*900.)*nah2),ei);gHoch=mix(gHoch,.003*sin(clamp(rd/.0115,0.,1.)*3.14),ei);gRau=mix(gRau,.75,ei);c*=1.-.3*smoothstep(.0045,.0,rd);
      }else if(z>6.5&&z<7.5&&ak>.5){float w=nse(r*vec3(30.,90.,30.));c=mix(vF1,vec3(.3,.17,.08),.35)*(.7+.5*w);gRau=.5;gHoch=w*.001;}
      else if(z<7.5)metall=true;
      else if(z<8.5){ // Lammfell: Locken
        if(ak>.5)c=vF2;vec3 p=r*vec3(1.,1.,1.4);p+=.02*(vec3(nse(p*30.),nse(p*30.+7.),nse(p*30.+13.))-.5);float a=zell(p*62.).x,b=nse(p*24.),f=nah>.02?nse(p*230.):.5;float lo=smoothstep(.8,.05,a),fe=abs(fract(a*2.6+b)-.5)*2.;c*=.7+.2*lo+.16*(b-.5)+.14*fe*nah+.3*(f-.5)*nah;gHoch=(lo*.006+fe*.0012+b*.004)*mix(.3,1.,smoothstep(.0035,.001,fern))+f*.0015*nah;gRau=1.;gSpek=.12;gSchein=1.1;}
      else if(z<9.5){
        if(id<.5)metall=true;
        else if(id<1.5){float a=max(abs(u),abs(v)),ra=smoothstep(.56,.62,a);if(a>.97)discard;if(ra>.5||abs(v)<.13&&u>-.6){metall=true;gHoch=.001*ra;}else{c=vF1*.55;gRau=.6;}}
        else if(id<2.5){float l=length(vec2(u,v));if(l>1.)discard;metall=true;vec3 b=bluete(vec2(u,v)*1.18,8.);gHoch=(b.z*.55+smoothstep(1.,.8,l)*.5)*.004;}
        else{vec2 a=abs(vec2(u,v));if(length(max(a-vec2(.72,.4),0.)/vec2(.28,.6))>1.)discard;metall=true;float t=kante(abs(v),.34,.05)*kante(a.x,.62,.03)*step(.45,nse(vec3(u*17.,v*3.,1.)));gHoch=-t*.0008;glanz=-t*.45;}}
      else if(z<10.5){ // Schale: Neopren und Leder, mit Riemen
        if(ak>.5)c=vF2;float w=fbm(r*15.);if(fo<.5){c*=.82+.3*w;float h=mix(.233,.29,step(.5,id)),t=v/h,k=t*3.35-.18,st=smoothstep(.27,.23,abs(fract(k)-.5)*1.3)*step(0.,k)*step(k,3.);float vo=smoothstep(.62,.5,abs(u-.5)*2.);float fa=fwidth(v);c=mix(c,mix(vF2,c*.5,.0),st);gHoch=st*.0035+w*.001;float kn=smoothstep(.0085,.0065,length(vec2((u-.25)*.3,(fract(k)-.5)*h/3.35)))*st;c=mix(c,vMe*(.5+.6*smoothstep(-.4,.6,fn.y)),kn);gHoch+=kn*.0015;c*=1.-.5*smoothstep(.006,.0,rd);float na=kante(abs(rd-.009),.0009,fa)*step(.3,fract(u*70.))*nah;c=mix(c,c*1.9+.05,na*.7);gRau=mix(.42,.6,w);gSpek=.7;}
        else if(fo<1.5){c*=.86+.22*w;float ri=smoothstep(.004,.0015,abs(rd-.012))+smoothstep(.004,.0015,abs(rd-.02));gHoch=ri*.002;c*=1.+.25*ri;float ba=smoothstep(.0,.002,rd-.095)*smoothstep(.022,.02,rd-.095);c*=mix(1.,.7,ba);gHoch+=ba*.003;gRau=.46;gSpek=.9;if(!gl_FrontFacing)c*=.35;}
        else{c*=.74+.42*w;gHoch=nse(r*95.)*.0005;gRau=mix(.34,.52,w);float k=v/.29*2.6+.1,st=smoothstep(.2,.16,abs(fract(k)-.5));c*=mix(1.,.6,st);gHoch+=st*.003;}
      }else if(z<11.5){ // Bandage: schräge Wicklung mit weicher Kante
        float t=v/.043+2.*u,k=fract(t),tw=max(.09,fwidth(v)*50.),ka=smoothstep(0.,tw,k)*smoothstep(1.,1.-tw*.5,k),n=nah>.02?nse(r*260.):.5;if(mu>3.5&&mu<4.5)c=mix(vF1,vF2,step(.5,fract(t*.5)));c*=.9+.2*(n-.5)*nah+.05*nse(r*30.);c*=mix(.5,1.,ka)*(1.-.12*k);gHoch=(k*.005+.003)*ka*smoothstep(.0035,.001,fern)+n*.0008*nah;gRau=1.;gSpek=.2;gSchein=.7;float en=v/.29;float sc=smoothstep(.02,.018,abs(u-.25))*smoothstep(.028,.026,abs(rd-.03));c*=mix(1.,.8,sc*step(.5,1.-step(rd,.002))*0.);}
      else if(z<12.5){ // Seil
        float a=v/.021+u,g=abs(sin(a*3.1416*2.)),k=fract(a);c=mix(vF1,vF2,step(.72,fract(a)));float n=nah>.02?nse(vec3(a*30.,u*20.,v*400.)):.5;c*=.52+.55*g+.2*(n-.5)*nah;gHoch=g*.0028+n*.0004*nah;gRau=.9;gSpek=.3;gSchein=.4;}
      else{ // Blüte
        vec3 b=bluete(vec2(u,v)*1.02,id<5.5?5.:id<7.5?6.:8.);if(b.x<.5)discard;c=ak>.5?mix(vec3(.95,.93,.88),vF2,.25):vF2;float l=length(vec2(u,v));c*=.72+.36*smoothstep(0.,.8,l);c=mix(c,vec3(.86,.58,.1),b.y);gHoch=b.z*.004;gRau=.85;gSpek=.3;gSchein=.6;if(!gl_FrontFacing)c*=vec3(.5,.62,.4);}
      if(metall){vec3 bn=normalize(abs(qd)*fn-sign(qd)*(dFdx(gHoch)*q1+dFdy(gHoch)*q2)*.5);if(dot(bn,vd)<0.)bn=-bn;vec3 R=inverseTransformDirection(reflect(-vd,bn),viewMatrix);float h=R.y+.08*sin(R.x*5.+R.z*3.);float hi=smoothstep(-.05,.12,h);c=vMe*mix(mix(.16,.42,smoothstep(-1.,-.1,h)),mix(.62,1.5,smoothstep(.1,.85,h)),hi)*(1.+glanz);c*=.92+.12*nse(r*60.);gRau=.24;gSpek=2.6;gSchein=.0;}
      if(!gl_FrontFacing&&z<8.5&&(z<6.5||z>7.5))c*=.5;c*=min(vH,1.2);diffuseColor.rgb=c;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gRau;').replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', 'if(vA.x>9.5&&vA.x<10.5||vA.x>12.5)normal*=faceDirection;') + 'vec3 bg=sign(qd)*(dFdx(gHoch)*q1+dFdy(gHoch)*q2);normal=normalize(abs(qd)*normal-bg*.5);')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColor*=gSpek;material.specularF90*=gSpek;')
      .replace('#include <emissivemap_fragment>', 'float rand=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);totalEmissiveRadiance+=diffuseColor.rgb*rand*.3*gSchein;');
  }; m.customProgramCacheKey = () => 'zeug'; return m;
}
/** Setzt Farben und Muster. fo sagt dem Stoff, was die Form braucht: bei Decken 1 eckig, 3 Samt, bei Beinen 1 Glocke, 2 Fell, sonst, ob es eine zweite Farbe gibt. */
function faerbeZeug(m: THREE.Material, z: Partial<Record<Zeugart, ZeugTeil>>) {
  const u = m.userData.u as FellWerte, F = u.uZF.value as Float32Array; for (const a of Object.keys(ZEUG_NR) as Zeugart[]) {
    const t = z[a], i = ZEUG_NR[a]; if (!t) continue; const f2 = t.farbe2 || ton(t.farbe, a === 'schabracke' ? -.28 : -.38), glanz = a === 'halfter' && t.form === 'leder' || a === 'trense' && (t.form === 'barock' || t.form === 'western') || a === 'sattel' && (t.form === 'barock' || t.form === 'western') ? t.farbe2 : undefined;
    (u.uZ1.value as THREE.Color[])[i].set(t.farbe); (u.uZ2.value as THREE.Color[])[i].set(f2); (u.uZM.value as THREE.Color[])[i].set(glanz || '#c6cad0'); for (const k of [u.uZ1, u.uZ2]) { const c = (k.value as THREE.Color[])[i], h = Math.max(c.r, c.g, c.b); if (h > .6) c.multiplyScalar((.6 + (h - .6) * .45) / h); }
    F[i] = a === 'trense' && t.form === 'gebisslos' && t.farbe2 ? 6 : a === 'trense' && (t.form === 'barock' || t.form === 'western' && t.farbe2) ? 7 : ZMUSTER[t.muster || ''] || 0; F[i + 5] = a === 'schabracke' ? t.form === 'eckig' ? 1 : t.form === 'barock' ? 3 : 0 : a === 'gamaschen' ? t.form === 'glocken' ? 1 : t.form === 'fell' ? 2 : 0 : t.farbe2 && !glanz ? 1 : 0;
    if (a === 'schabracke' && t.muster === 'wappen') { u.uWp.value = stickerei(); (u.uWo.value as THREE.Vector4).set(...(t.form === 'barock' ? [-.335, .5, .19, 0] : t.form === 'dressur' ? [-.27, .55, .17, 2] : [-.255, .48, .16, 1]) as [number, number, number, number]); }
  }
}

// ---------------------------------------------------------------- Netze am einzelnen Pferd

const zeugKern = new Map<string, Kern>();
/** Ein Teil auf der Grundform. */
function zeugTeilKern(a: Zeugart, form: string, d: Detail): Kern { const key = a + form + d; let k = zeugKern.get(key); if (k) return k; const h = teil(); ZEUG_FERN = d === 3; if (a === 'sattel') sattelNetz(h, form, d); else if (a === 'schabracke') deckeNetz(h, form, d); else if (a === 'gamaschen') beinNetz(h, form, d); else zaumNetz(h, form, d, a === 'halfter'); k = zeugFertig(h); ZEUG_FERN = false; zeugKern.set(key, k); return k; }
/** Packt Teile: 44 Bytes je Punkt. wahl lässt Flächen weg. */
function packeZeug(l: { k: Kern; p: Float32Array; n: Float32Array; nr: number }[], wahl?: (k: Kern, i: number) => boolean): THREE.BufferGeometry {
  const m = l.reduce((a, t) => a + t.p.length / 3, 0), p = new Float32Array(m * 3), n = new Int8Array(m * 4), ur = new Int16Array(m * 4), art = new Uint8Array(m * 4), zg = new Int16Array(m * 4), si = new Uint8Array(m * 4), sw = new Uint8Array(m * 4), idx: number[] = [], S = (v: number) => Math.round(klemm(v, -1, 1) * 32767); let o = 0;
  for (const { k, p: P, n: N, nr } of l) { const c = P.length / 3; p.set(P, o * 3); for (let i = 0; i < c; i++) { const a = i * 3, d = i * 4, e = (o + i) * 4, h = 127 / (Math.hypot(N[a], N[a + 1], N[a + 2]) || 1); for (let j = 0; j < 3; j++) { n[e + j] = N[a + j] * h; ur[e + j] = S(k.p[a + j] / 2.5); } art[e] = k.art[d]; art[e + 1] = klemm(k.art[d + 1] * 127.5, 0, 255); art[e + 2] = nr; art[e + 3] = k.art[d + 3]; zg[e] = S(k.haar[d]); zg[e + 1] = S(k.haar[d + 1] / 4); zg[e + 2] = S(k.haar[d + 2] * 2); zg[e + 3] = S(k.haar[d + 3] / 32); let rest = 255; for (let j = 3; j >= 0; j--) { si[e + j] = k.si[d + j]; const g = j ? Math.min(rest, Math.round(k.sw[d + j] * 255)) : rest; sw[e + j] = g; rest -= g; } } for (let i = 0; i < k.i.length; i += 3) if (!wahl || wahl(k, k.i[i])) idx.push(k.i[i] + o, k.i[i + 1] + o, k.i[i + 2] + o); o += c; }
  const g = new THREE.BufferGeometry(), A = (k: string, f: THREE.TypedArray, s: number, no = false) => g.setAttribute(k, new THREE.BufferAttribute(f, s, no)); A('position', p, 3); A('normal', n, 4, true); A('ur', ur, 4, true); A('art', art, 4); A('zg', zg, 4, true); A('skinIndex', si, 4); A('skinWeight', sw, 4, true); g.setIndex(new THREE.BufferAttribute(new Uint16Array(idx), 1)); return g;
}
/** Verschnallt die Bügel: ihr Abstand zur Sitzfläche bleibt gleich, auch wenn eine Rasse tiefer gebaut ist. Auf großen und breiten Pferden wird er kürzer, denn die Beine wachsen nicht mit. */
function schnalleBuegel(k: Kern, P: Float32Array, form: string, D: Verformung, groesse: number) {
  const M = SAETTEL[form] || SAETTEL.vielseitig, [x, hoch] = sattelSitz(form), oben = rumpfOben(x); let tief = 9, alt = 9, innen = 9; for (let i = 0; i < k.gr.length; i++) if (k.art[i * 4] === 7) { tief = Math.min(tief, P[i * 3 + 1]); alt = Math.min(alt, k.p[i * 3 + 1]); innen = Math.min(innen, Math.abs(P[i * 3 + 2])); }
  const dy = klemm(D(x, oben, 0, 0)[1] - (oben - alt) * Math.min(1, 1 / groesse) - tief - hoch * Math.min(0, 1 / groesse - 1) + Math.max(0, innen - .33) * .8, -.03, .2); let ende = 9; for (let i = 0; i < k.gr.length; i++) { if (k.art[i * 4] === 7 || k.gr[i] === 12) P[i * 3 + 1] += dy; if (k.gr[i] === 12) ende = Math.min(ende, P[i * 3 + 1]); }
  for (let i = 0; i < k.gr.length; i++) if (k.gr[i] === 11) P[i * 3 + 1] = Math.max(P[i * 3 + 1], ende); else if (k.gr[i] === 13) P[i * 3 + 1] += dy * klemm((k.haar[i * 4 + 1] - .24) / .38, 0, 1);
}
const zeugNetze = new Map<string, THREE.BufferGeometry>(), LEERES_ZEUG = new THREE.BufferGeometry();
/** Netz aus mehreren Teilen für ein Pferd. Gleiche Pferde mit gleichen Formen teilen es sich. */
function zeugNetz(d: Detail, bild: PferdBild, l: [Zeugart, string][], netz: { bau: Koerperbau; D: Verformung }): THREE.BufferGeometry {
  if (!l.length) return LEERES_ZEUG; const gross = Math.max(20, Math.round((bild.groesse || 1) * 20)) / 20, key = d + pferdKenn3(bild) + l.join() + (l.some(t => t[0] === 'sattel') ? gross : ''); let g = zeugNetze.get(key); if (g) { zeugNetze.delete(key); zeugNetze.set(key, g); return g; }
  g = packeZeug(l.map(([a, form]) => { const k = zeugTeilKern(a, form, d), v = verformt(k, netz.D, netz.bau); if (a === 'sattel') schnalleBuegel(k, v.p, form, netz.D, gross); return { k, ...v, nr: ZEUG_NR[a] }; })); zeugNetze.set(key, g); if (zeugNetze.size > 90) { const [k, alt] = zeugNetze.entries().next().value!; zeugNetze.delete(k); alt.dispose(); } return g;
}
/** Was gezeichnet wird, wenn ein Bild kein Zeug nennt: das einfache Zeug vom Hof in den Farben von früher. */
const zeugVon = (b: PferdBild, decke: string): Partial<Record<Zeugart, ZeugTeil>> => b.zeug || { sattel: { form: 'vielseitig', farbe: '#7a4526' }, trense: { form: 'englisch', farbe: '#6e3f24' }, schabracke: { form: 'rund', farbe: decke }, halfter: { form: 'einfarbig', farbe: b.halfter } };
const zeugKenn = (z: PferdBild['zeug']) => z ? (Object.keys(ZEUG_NR) as Zeugart[]).map(a => { const t = z[a]; return t ? t.form + t.farbe + (t.farbe2 || '') + (t.muster || '') : ''; }).join('|') : '';
/** Sitzfläche über dem Rücken der Grundform und Stelle dafür. Ohne Sattel sitzt man auf dem Rücken. */
const sattelSitz = (form?: string): [number, number] => { const M = form ? SAETTEL[form] || SAETTEL.vielseitig : null; return M ? [M.sitz, pferdKurve(M.h, (M.x[0] - M.sitz) / (M.x[0] - M.x[1])) + .012] : [0, .012]; };

const zeugMotive = new Map<string, HTMLCanvasElement>();
/** Ein Teil allein, groß im Bild, schräg von vorn, vor durchsichtigem Grund. Für die Kacheln der Sattelkammer. Vom Beinschutz ist das vordere Paar zu sehen, ohne Schutz stehen dort nackte Beine. eigen: Farbe des Pferdes bei Hofschabracke und Stallhalfter. */
function motivZeug(id: string, w: number, h: number, eigen?: string): HTMLCanvasElement | null {
  const z = ZEUG[id], key = id + (eigen || '') + w + 'x' + h; if (!z) return null; let c = zeugMotive.get(key); if (c) return c;
  const { art, form, farbe2, muster } = z, farbe = eigen || z.farbe, nackt = form === 'keine', f = new PferdFigur({ fell: '#7a4424', maehne: '#1d1512', blesse: false, socken: false, halfter: farbe, id: 'motiv', zeichen: { kopf: 0, beine: [0, 0, 0, 0], muster: 0 }, zeug: { [art]: { form, farbe, farbe2, muster } } }, nackt ? 1 : 2), netz = nackt ? f.koerper : art === 'halfter' ? f.halfter : f.sattel; f.koerper.visible = nackt; f.koerper.castShadow = nackt; f.pose({ gang: 'steht', phase: 0 }, .1); f.rotation.y = { sattel: -.62, trense: -.5, schabracke: -.5, gamaschen: -.75, halfter: -.5 }[art];
  if (!nackt) { const k = zeugTeilKern(art, form, 2); netz.geometry = packeZeug([{ k, p: k.p, n: k.n, nr: ZEUG_NR[art] }], (k, i) => k.gr[i] !== 10 && (art !== 'gamaschen' || k.p[i * 3] > 0)); netz.castShadow = true; }
  // Ausschnitt aus den Punkten selbst: Blick schräg von oben, das Teil füllt das Bild
  f.updateMatrixWorld(true); const v = new THREE.Vector3(), g = netz.geometry, ix = g.index!, ur = g.getAttribute('ur'), n = normV([0, art === 'sattel' ? .42 : art === 'gamaschen' ? .3 : .2, 1]), o: V3 = [0, n[2], -n[1]], b = [9, -9, 9, -9], ab: V3 = [0, 0, 0]; let tief = 9;
  for (let i = 0; i < ix.count; i += 2) { const j = ix.getX(i); if (nackt && (ur.getX(j) * 2.5 < .2 || ur.getY(j) * 2.5 > .56)) continue; netz.getVertexPosition(j, v); netz.localToWorld(v); const y = v.y * o[1] + v.z * o[2]; b[0] = Math.min(b[0], v.x); b[1] = Math.max(b[1], v.x); b[2] = Math.min(b[2], y); b[3] = Math.max(b[3], y); tief = Math.min(tief, v.y); }
  const hoch = (b[2] + b[3]) / 2; ab[0] = (b[0] + b[1]) / 2; ab[1] = hoch * o[1]; ab[2] = hoch * o[2]; const fov = 2 * Math.atan(Math.max(b[3] - b[2], (b[1] - b[0]) * h / w) * .56 / 6) * 180 / Math.PI; if (!nackt) { f.position.y -= tief - .002; ab[1] -= tief - .002; }
  c = buehne.motiv('zeug' + id + (eigen || ''), w, h, () => f, { von: plusV(ab, n, 6), auf: ab, fov, grund: 'frei' }); if (!nackt) netz.geometry.dispose(); if (zeugMotive.size > 240) zeugMotive.clear(); zeugMotive.set(key, c); return c;
}
