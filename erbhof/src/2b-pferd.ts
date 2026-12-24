// Das Pferd: Körper aus weichen Kegeln, Mähne und Schweif aus einzelnen Strähnen, Fellzeichnung im Shader, Gangarten über Knochen.
// Maße in Metern, Nase zeigt nach +x, Hufe bei y = 0, Widerrist bei etwa 1,6. In der Welt wird mit PFERD_MASS verkleinert.

const PFERD_MASS = .5;
interface PferdBild { fell: string; maehne: string; blesse: boolean; socken: boolean; halfter: string; groesse?: number; rasse?: string; id?: string; name?: string; zeichen?: Abzeichen }

// Knochen: [Elternteil, Drehpunkt]
const PK: [number, V3][] = [[-1, [0, 1.2, 0]], [0, [.46, 1.34, 0]], [1, [.75, 1.6, 0]], [2, [1.0, 1.93, 0]], [0, [-.84, 1.4, 0]], [4, [-1.0, 1.12, 0]], [5, [-1.02, .8, 0]],
  [0, [.5, 1.12, .16]], [7, [.47, .54, .155]], [8, [.465, .18, .155]], [0, [.5, 1.12, -.16]], [10, [.47, .54, -.155]], [11, [.465, .18, -.155]],
  [0, [-.56, 1.14, .16]], [13, [-.5, .88, .165]], [14, [-.74, .54, .155]], [15, [-.7, .18, .155]], [0, [-.56, 1.14, -.16]], [17, [-.5, .88, -.165]], [18, [-.74, .54, -.155]], [19, [-.7, .18, -.155]]];
const K = kegelTeil;
const BEINE_V = [K([.5, 1.12, .16], .145, [.475, .86, .165], .088, .09, 7, 0, .85), K([.475, .87, .165], .084, [.47, .56, .155], .055, .05, 7, 0), K([.474, .565, .155], .058, [.47, .5, .155], .05, .03, 8, 0), K([.468, .5, .155], .042, [.464, .2, .155], .037, .03, 8, 0), K([.462, .19, .155], .048, [.462, .185, .155], .046, .03, 8, 0), K([.47, .17, .155], .04, [.505, .075, .155], .05, .03, 9, 0)];
const BEINE_H = [K([-.6, 1.19, .14], .235, [-.56, .93, .165], .155, .12, 13, 0, .78), K([-.52, .92, .165], .145, [-.7, .6, .157], .066, .07, 14, 0, .85), K([-.735, .575, .155], .06, [-.735, .5, .155], .053, .03, 15, 0), K([-.735, .5, .155], .048, [-.702, .2, .155], .04, .03, 15, 0), K([-.7, .19, .155], .05, [-.7, .185, .155], .048, .03, 15, 0), K([-.695, .17, .155], .042, [-.655, .075, .155], .052, .03, 16, 0)];
const PFERD_KEGEL: Kegel[] = [
  K([.42, 1.2, 0], .315, [0, 1.19, 0], .318, .1, 0, 0, .86), K([0, 1.19, 0], .318, [-.42, 1.235, 0], .28, .1, 0, 0, .92), K([-.42, 1.25, 0], .285, [-.66, 1.23, 0], .25, .12, 0, 0, 1),
  K([.36, 1.49, 0], .09, [0, 1.42, 0], .1, .12, 0, 0, .9), K([-.3, 1.43, 0], .1, [-.62, 1.4, 0], .115, .12, 0, 0), K([.62, 1.14, 0], .19, [.5, 1.0, 0], .17, .14, 0, 0), K([-.8, 1.36, 0], .07, [-.85, 1.33, 0], .055, .08, 0, 0),
  K([.44, 1.33, .12], .17, [.6, 1.04, .13], .14, .12, 0, 0, .8), K([.44, 1.33, -.12], .17, [.6, 1.04, -.13], .14, .12, 0, 0, .8),
  K([.48, 1.33, 0], .26, [.75, 1.6, 0], .18, .16, 1, 0, .62), K([.75, 1.6, 0], .18, [.98, 1.9, 0], .12, .09, 2, 0, .64), K([.5, 1.57, 0], .055, [.78, 1.82, 0], .05, .1, 1, 0), K([.78, 1.82, 0], .05, [.95, 2.0, 0], .045, .08, 2, 0),
  K([1.05, 1.94, 0], .112, [1.21, 1.77, 0], .098, .06, 3, 0, .84), K([1.06, 1.81, 0], .118, [1.17, 1.71, 0], .085, .05, 3, 0, .66), K([1.21, 1.77, 0], .094, [1.39, 1.58, 0], .067, .05, 3, 0, .8), K([1.4, 1.555, 0], .072, [1.43, 1.53, 0], .064, .04, 3, 0, .9), K([1.36, 1.51, 0], .042, [1.41, 1.49, 0], .038, .05, 3, 0),
  K([1.12, 1.905, .066], .03, [1.17, 1.87, .072], .024, .04, 3, 0), K([1.12, 1.905, -.066], .03, [1.17, 1.87, -.072], .024, .04, 3, 0), K([1.44, 1.575, .034], .03, [1.455, 1.55, .036], .026, .03, 3, 0), K([1.44, 1.575, -.034], .03, [1.455, 1.55, -.036], .026, .03, 3, 0),
  ...BEINE_V, ...BEINE_V.map(t => spiegelTeil(t, t.bein + 3)), ...BEINE_H, ...BEINE_H.map(t => spiegelTeil(t, t.bein + 4)),
];
const pferdForm = new Koerper(PFERD_KEGEL);

/** Zonen: 0 Fell, 1 Langhaar, 2 Huf, 3 Auge, 4 Halfter, 5 Leder, 6 Decke, 7 Metall, 8 Ohr innen, 9 Nüster, 10 Band */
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
/** Riemen, der auf der Oberfläche liegt: Punkte werden auf das Pferd geschoben. */
function riemen(h: HautNetz, form: Koerper, w: (p: V3) => [number, number][], pkt: V3[], b: number, zone: number, plus = .008, fein = 5) {
  const P3 = new THREE.CatmullRomCurve3(pkt.map(p => new THREE.Vector3(...p))).getPoints((pkt.length - 1) * fein).map(v => form.auf([v.x, v.y, v.z], plus));
  const reihen = P3.map((p, i) => { const a = P3[Math.max(0, i - 1)], c = P3[Math.min(P3.length - 1, i + 1)], t = normV([c[0] - a[0], c[1] - a[1], c[2] - a[2]]), n = form.n(...p), s = normV([t[1] * n[2] - t[2] * n[1], t[2] * n[0] - t[0] * n[2], t[0] * n[1] - t[1] * n[0]]); return [{ p: plusV(plusV(p, s, -b), n, -.006), n: normV(plusV(n, s, -.8)) }, { p: plusV(p, s, -b * .7), n }, { p: plusV(p, s, b * .7), n }, { p: plusV(plusV(p, s, b), n, -.006), n: normV(plusV(n, s, .8)) }]; });
  hautBand(h, reihen, zone, () => 1, w);
}
const huelle = (x: number, hoch: number, tief: number, halb: number, mitte: number): V3[] => Array.from({ length: 13 }, (_, i) => { const a = Math.PI / 2 - i / 12 * Math.PI * 2; return [x, mitte + (Math.sin(a) > 0 ? hoch : tief) * Math.sin(a), Math.cos(a) * halb] as V3; });

function baueHaare(h: HautNetz, d: Detail, stil: number) {
  const fein = d === 2, grob = d === 3;
  // Mähne: Strähnen vom Kamm, sie legen sich auf den Hals
  const kamm = new THREE.CatmullRomCurve3([[1.0, 2.1, 0], [.9, 2.08, 0], [.76, 1.93, 0], [.6, 1.76, 0], [.42, 1.64, 0]].map(p => { const q = pferdForm.auf(p as V3); return new THREE.Vector3(q[0], q[1], 0); })), n = fein ? 74 : grob ? 13 : 40, st = fein ? 7 : grob ? 2 : 5, breit = fein ? .03 : grob ? .085 : .05;
  const straehne = (start: V3, richt: V3, lang: number, b: number, quer: V3, hell: number, fall: number, halten: boolean, w: (p: V3, t: number) => [number, number][]) => {
    let p = start, r = normV(richt); const s = lang / st, reihen: { p: V3; n: V3 }[][] = [], pp: V3[] = [];
    for (let i = 0; i <= st; i++) { const t = i / st; pp.push(p); let nr = halten ? pferdForm.n(...p) : normV([p[0] + .95, .25, p[2]]); nr = normV(plusV(nr, [0, .25, 0])); const bb = b * (t < .12 ? .7 + t * 2.5 : 1 - Math.pow(t, 2.4) * .93); reihen.push([{ p: plusV(p, quer, -bb), n: normV(plusV(nr, quer, -.55)) }, { p: plusV(p, nr, .009), n: nr }, { p: plusV(p, quer, bb), n: normV(plusV(nr, quer, .55)) }]); r = normV([r[0] * .8, r[1] - fall * s, r[2] * .8]); let q = plusV(p, r, s); if (halten && pferdForm.d(...q) < .02) q = pferdForm.auf(q, .02 + rausch(hell * 99) * .014); p = q; }
    let k = -1; hautBand(h, reihen, 1, (i, j) => hell * (j === 1 ? 1.05 : .88) * (.82 + .18 * i / st), q => { k++; return w(q, Math.floor(k / 3) / st); });
  };
  for (let i = 0; i < n; i++) { const t = (i + .5) / n, p = kamm.getPointAt(t), se = i % 4 === 3 ? -1 : 1, lang = (stil === 1 ? .13 : stil === 2 ? .52 : .3) * (.85 + rausch(i) * .3) * (.75 + Math.sin(t * Math.PI) * .35) * (se < 0 ? .75 : 1), ta = kamm.getTangentAt(t), q: V3 = [p.x, p.y - .012, se * .008];
    straehne(q, stil === 1 ? [-.1, 1, se * .15] : [-.12 - rausch(i + 5) * .12, .5, se * (.8 + rausch(i + 9) * .3)], lang, breit * (.8 + rausch(i + 30) * .5), [ta.x, ta.y, 0], .78 + rausch(i + 70) * .42, stil === 1 ? 2 : 14, true, x => gewichtP(x)); }
  for (let i = 0; i < (fein ? 12 : grob ? 2 : 7); i++) straehne([1.03, 2.045, (rausch(i) - .5) * .05], [.75, .25, (rausch(i + 3) - .5) * .7], .2 + rausch(i + 7) * .1, breit * .7, [0, 0, 1], .8 + rausch(i + 11) * .35, 11, true, () => [[3, 1]]);
  // Schweif
  const m = fein ? 56 : grob ? 8 : 28; for (let i = 0; i < m; i++) { const a = i * 2.4, r = Math.sqrt((i + .5) / m), lang = (stil === 1 ? .75 : .98) * (.8 + rausch(i + 40) * .28); straehne([-.86 - r * .015, 1.37 + Math.sin(a) * r * .035, Math.cos(a) * r * .04], [-1, .35 + Math.sin(a) * .5 * r, Math.cos(a) * r * .55], lang, (fein ? .032 : grob ? .085 : .05) * (.8 + rausch(i) * .5), normV([.3 * Math.sin(a), 0, 1]), .74 + rausch(i + 60) * .46, 5.5, false, p => { const t = klemm((1.42 - p[1]) / .75, 0, 2), k = Math.min(1, Math.floor(t)), f = t - k; return [[4 + k, 1 - f], [5 + k, f]]; }); }
}
function baueKleinteile(h: HautNetz) {
  for (const s of [1, -1]) {
    // Ohren
    const o: { p: V3; n: V3 }[][] = [], fuss: V3 = [1.0, 2.035, s * .052], spitze: V3 = [1.045, 2.2, s * .085]; for (let i = 0; i <= 6; i++) { const t = i / 6, b = .036 * Math.sin(Math.min(1, t * 1.25 + .28) * Math.PI) ** .7 * (t > .98 ? 0 : 1) + .001, c = [0, 1, 2].map(k => misch(fuss[k], spitze[k], t)) as V3; o.push(Array.from({ length: 8 }, (_, j) => { const a = j / 8 * Math.PI * 2, tief = Math.cos(a) > .3 ? -.55 : 1; return { p: [c[0] + Math.cos(a) * b * .8 * tief, c[1], c[2] + Math.sin(a) * b] as V3, n: normV([Math.cos(a) * tief, .15, Math.sin(a)]) }; })); } hautBand(h, o, 0, (_, j) => j < 2 || j > 6 ? .55 : 1, () => [[3, 1]], true);
    // Augen
    const kug = (m: V3, r: number, zone: number, fl: V3, hell = 1) => { const q: { p: V3; n: V3 }[][] = []; for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI; q.push(Array.from({ length: 12 }, (_, j) => { const b = j / 12 * Math.PI * 2, n: V3 = [Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)]; return { p: [m[0] + n[0] * r * fl[0], m[1] + n[1] * r * fl[1], m[2] + n[2] * r * fl[2]] as V3, n: normV([n[0] / fl[0], n[1] / fl[1], n[2] / fl[2]]) }; })); } hautBand(h, q, zone, () => hell, () => [[3, 1]], true); };
    const au = pferdForm.auf([1.145, 1.862, s * .1], -.012); kug(au, .034, 3, [1.05, .9, .62]); const li = pferdForm.auf([1.143, 1.888, s * .1], -.004); kug(li, .037, 0, [1.1, .34, .6], .8); const nu = pferdForm.auf([1.452, 1.566, s * .06], -.006); kug(nu, .019, 9, [.8, 1.15, .5]);
  }
  // Hufe
  for (const [x, z, b] of [[.51, .155, 9], [.51, -.155, 12], [-.65, .155, 16], [-.65, -.155, 20]]) { const q: { p: V3; n: V3 }[][] = []; for (const [y, r, v] of [[.092, .049, -.006], [.085, .058, 0], [.004, .072, .014], [0, .068, .014], [0, 0, .014]]) q.push(Array.from({ length: 14 }, (_, j) => { const a = j / 14 * Math.PI * 2; return { p: [x + v + Math.cos(a) * r * 1.12, y, z + Math.sin(a) * r] as V3, n: y ? normV([Math.cos(a), .15, Math.sin(a)]) : [0, -1, 0] as V3 }; })); hautBand(h, q.reverse(), 2, i => i > 2 ? 1.15 : .9, () => [[b, 1]], true); }
}
interface PferdNetze { koerper: THREE.BufferGeometry; halfter: THREE.BufferGeometry; sattel: THREE.BufferGeometry }
const pferdNetze = new Map<string, PferdNetze>();
/** Netzdichte: 0 einfach, 1 normal, 2 für nahe Bilder, 3 für weit weg. */
type Detail = 0 | 1 | 2 | 3;
/** Einfaches Rohr um einen Kegel, an beiden Enden geschlossen. */
function kegelRohr(h: HautNetz, t: Kegel, n: number, zone: number, w: (p: V3) => [number, number][]) {
  const a = new THREE.Vector3(...t.a), b = new THREE.Vector3(...t.b), r = b.clone().sub(a), l = r.length(); if (l < 1e-4) r.set(0, 1, 0); r.normalize(); const s = new THREE.Vector3().crossVectors(r, Math.abs(r.y) > .9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0)).normalize(), o = new THREE.Vector3().crossVectors(s, r), mz = (t.a[2] + t.b[2]) / 2;
  hautBand(h, ([[-t.ra * .85, t.ra * .3], [-t.ra * .25, t.ra * .97], [l + t.rb * .25, t.rb * .97], [l + t.rb * .85, t.rb * .3]]).map(([v, q]) => Array.from({ length: n }, (_, j) => { const e = -j / n * Math.PI * 2, c = s.clone().multiplyScalar(Math.cos(e)).addScaledVector(o, Math.sin(e)), p = a.clone().addScaledVector(r, v).addScaledVector(c, q); return { p: [p.x, p.y, mz + (p.z - mz) * t.flach] as V3, n: [c.x, c.y, c.z] as V3 }; })), zone, () => 1, w, true);
}
/** Durchgehender Schlauch durch Ringe [Mitte, Halbmesser x, Halbmesser z], für Beine und Rumpf ohne Lücken. */
function schlauch(h: HautNetz, ringe: [V3, number, number?][], n: number, zone: number, w: (p: V3) => [number, number][]) { hautBand(h, ringe.map(([m, a, b = a]) => Array.from({ length: n }, (_, j) => { const e = j / n * Math.PI * 2, c = Math.cos(e), s = Math.sin(e); return { p: [m[0] + c * a, m[1], m[2] + s * b] as V3, n: normV([c, .05, s]) }; })), zone, () => 1, w, true); }
const PFERD_RUMPF = new Koerper(PFERD_KEGEL.filter(t => t.ra > .1));
function pferdGrob(): HautNetz {
  const q = hautNetz(), m = PFERD_RUMPF.netz(.1, [-1.05, .7, -.46], [1.62, 2.2, .46]); for (let i = 0; i < m.p.length; i += 3) hautPunkt(q, [m.p[i], m.p[i + 1], m.p[i + 2]], [m.n[i], m.n[i + 1], m.n[i + 2]], 0, 1, gewichtP([m.p[i], m.p[i + 1], m.p[i + 2]])); q.i = m.i;
  for (const s of [1, -1]) { schlauch(q, [[[.508, .06, s * .155], .05], [[.468, .16, s * .155], .038], [[.463, .22, s * .155], .046], [[.468, .4, s * .155], .04], [[.472, .55, s * .155], .058], [[.478, .85, s * .163], .1]], 5, 0, gewichtP); schlauch(q, [[[-.652, .06, s * .155], .052], [[-.692, .16, s * .155], .04], [[-.7, .22, s * .155], .05], [[-.72, .4, s * .155], .046], [[-.738, .56, s * .155], .064], [[-.68, .68, s * .158], .09], [[-.58, .9, s * .163], .17, .12]], 5, 0, gewichtP); }
  for (const s of [1, -1]) kegelRohr(q, kegelTeil([1.0, 2.03, s * .052], .034, [1.045, 2.17, s * .085], .012, 0, 3, 0), 4, 0, () => [[3, 1]]); for (const [x, z2, b] of [[.51, .155, 9], [.51, -.155, 12], [-.65, .155, 16], [-.65, -.155, 20]]) kegelRohr(q, kegelTeil([x, .08, z2], .06, [x + .012, .03, z2], .074, 0, b, 2), 6, 2, () => [[b, 1]]); return q;
}
function pferdNetz(d: Detail, stil: number): PferdNetze {
  const key = `${d}${stil}`; let r = pferdNetze.get(key); if (r) return r; const b = pferdNetze.get(`${d}${stil ? 0 : 1}`) || pferdNetze.get(`${d}2`);
  const h = hautNetz(), kern = (pferdKern.get(d) || (() => { if (d === 3) { const g = pferdGrob(); pferdKern.set(d, g); return g; } const q = hautNetz(), m = pferdForm.netz([.054, .036, .021][d as 0], [-1.0, .04, -.42], [1.56, 2.12, .42]); for (let i = 0; i < m.p.length; i += 3) hautPunkt(q, [m.p[i], m.p[i + 1], m.p[i + 2]], [m.n[i], m.n[i + 1], m.n[i + 2]], 0, 1, gewichtP([m.p[i], m.p[i + 1], m.p[i + 2]])); q.i = m.i; baueKleinteile(q); pferdKern.set(d, q); return q; })());
  for (const k of ['p', 'n', 'art', 'si', 'sw', 'i'] as const) h[k] = kern[k].slice(); baueHaare(h, d, stil); const alle = h.i.length; if (d !== 3) { if (!pferdKern.has(3)) pferdKern.set(3, pferdGrob()); const s = pferdKern.get(3)!, v0 = h.p.length / 3; for (const k of ['p', 'n', 'art', 'si', 'sw'] as const) for (const v of s[k]) h[k].push(v); for (const i of s.i) h.i.push(i + v0); }
  const zl: Detail = d === 3 ? 0 : d; let halfter = b?.halfter, sattel = b?.sattel; if (d === 3) { const n = pferdNetz(0, stil); halfter = n.halfter; sattel = n.sattel; }
  if (!halfter || !sattel) {
    const a = hautNetz(), nur = (p: V3): [number, number][] => p[0] > .98 ? [[3, 1]] : gewichtP(p), ring = (x: number, y: number, hoch: number, halb: number, neig: number): V3[] => Array.from({ length: 11 }, (_, i) => { const w = i / 10 * Math.PI * 2, u = Math.cos(w) * hoch; return [x + u * Math.sin(neig), y + u * Math.cos(neig), Math.sin(w) * halb] as V3; });
    riemen(a, pferdForm, nur, ring(1.29, 1.66, .13, .12, .82), .014, 4, .008, 3); for (const s of [1, -1]) { riemen(a, pferdForm, nur, [[1.26, 1.69, s * .12], [1.17, 1.79, s * .13], [1.07, 1.9, s * .13], [1.0, 2.03, s * .06]], .012, 4); riemen(a, pferdForm, nur, [[1.13, 1.77, s * .12], [1.08, 1.7, s * .08], [1.09, 1.66, 0]], .012, 4); } riemen(a, pferdForm, nur, [[1.0, 2.05, .07], [.985, 2.09, 0], [1.0, 2.05, -.07]], .013, 4); halfter = hautGeo(a);
    const c = hautNetz(), rumpf = (): [number, number][] => [[0, 1]], RU = new Koerper(PFERD_KEGEL.slice(0, 9)); // Decke folgt nur dem Rumpf
    const decke: { p: V3; n: V3 }[][] = []; for (let i = 0; i <= 10; i++) { const x = .36 - i * .066, zeile: { p: V3; n: V3 }[] = []; for (let j = 0; j <= 16; j++) { const w = (j / 16 - .5) * 2, tief = Math.abs(w) * .56 * (1 - .12 * Math.abs(i / 5 - 1) ** 4), s = Math.sign(w); let p: V3 = [x, 1.62 - tief * .3, w * .3]; const t0 = RU.auf([x, 1.62, 0]); const bogen = tief; p = [x, t0[1] - Math.max(0, bogen - .16) - Math.min(.16, bogen) * .3, s * Math.min(.36, .02 + bogen * 1.1)]; p = RU.auf(p, .016); zeile.push({ p, n: RU.n(...p) }); } decke.push(zeile); } hautBand(c, decke, 6, (i, j) => i === 0 || i === 10 || j === 0 || j === 16 ? .1 : 1, rumpf);
    const SA = new Koerper([K([.2, 1.6, 0], .06, [.16, 1.585, 0], .08, .08, 0, 0), K([.16, 1.55, 0], .1, [-.12, 1.54, 0], .12, .1, 0, 0, 1.25), K([-.18, 1.6, 0], .07, [-.2, 1.62, 0], .045, .08, 0, 0, 2.2)]), sm = SA.netz([.05, .036, .024][zl], [-.34, 1.04, -.44], [.34, 1.74, .44]), v0 = c.p.length / 3;
    for (let i = 0; i < sm.p.length; i += 3) hautPunkt(c, [sm.p[i], sm.p[i + 1], sm.p[i + 2]], [sm.n[i], sm.n[i + 1], sm.n[i + 2]], 5, 1, [[0, 1]]); c.i.push(...sm.i.map(i => i + v0));
    riemen(c, RU, rumpf, huelle(.22, .5, .42, .36, 1.18), .03, 5, .02, 2); for (const s of [1, -1]) { riemen(c, SA, rumpf, [[.13, 1.45, s * .3], [.12, 1.3, s * .36], [.12, 1.1, s * .4]], .013, 5, .012); const b1: { p: V3; n: V3 }[][] = []; for (let i = 0; i <= 14; i++) { const w = i / 14 * Math.PI * 2, m: V3 = [.12 + Math.sin(w) * .055, .99 + Math.cos(w) * .075 * (Math.cos(w) < 0 ? .8 : 1), s * .385]; b1.push(Array.from({ length: 5 }, (_, j) => { const q = j / 5 * Math.PI * 2, n: V3 = [Math.sin(w) * Math.cos(q), Math.cos(w) * Math.cos(q), Math.sin(q)]; return { p: plusV(m, n, .009), n }; })); } hautBand(c, b1, 7, () => 1, rumpf, true); }
    for (const s of [1, -1]) { const blatt: { p: V3; n: V3 }[][] = []; for (let i = 0; i <= 8; i++) { const t = i / 8, y = 1.52 - t * .45, br = (.1 + .055 * Math.sin(t * Math.PI * .8)) * (i === 8 ? .62 : 1), mx = .03 + t * .07; blatt.push(Array.from({ length: 7 }, (_, j) => { const w = j / 6 * 2 - 1, p = RU.auf([mx + w * br, y, s * (.16 + t * .2)], .036 - Math.abs(w) ** 6 * .012 - (i === 8 ? .01 : 0)); return { p, n: RU.n(...p) }; })); } hautBand(c, blatt, 5, (_, j) => j === 0 || j === 6 ? .8 : 1, rumpf); }
    // Trense mit Zügel
    riemen(c, pferdForm, nur, ring(1.3, 1.65, .13, .12, .82), .012, 5, .012, 3); for (const s of [1, -1]) riemen(c, pferdForm, nur, [[1.35, 1.57, s * .1], [1.24, 1.7, s * .12], [1.1, 1.9, s * .13], [1.0, 2.04, s * .06]], .01, 5, .012); riemen(c, pferdForm, nur, [[1.09, 2.0, .11], [1.12, 2.03, 0], [1.09, 2.0, -.11]], .012, 5, .012); sattel = hautGeo(c);
  }
  r = { koerper: hautGeo(h), halfter, sattel }; r.koerper.userData.schatten = [alle, d === 3 ? 0 : alle, d === 3 ? alle : h.i.length - alle]; r.koerper.setDrawRange(0, alle); pferdNetze.set(key, r); return r;
}
const pferdKern = new Map<Detail, HautNetz>();

// ---------------------------------------------------------------- Fell im Shader

const RAUSCH_GLSL = `float hsh(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float nse(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hsh(i),hsh(i+vec3(1,0,0)),f.x),mix(hsh(i+vec3(0,1,0)),hsh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hsh(i+vec3(0,0,1)),hsh(i+vec3(1,0,1)),f.x),mix(hsh(i+vec3(0,1,1)),hsh(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return nse(p)*.55+nse(p*2.1)*.28+nse(p*4.3)*.17;}
vec2 zell(vec3 p){vec3 i=floor(p),f=fract(p);float a=9.,b=9.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){vec3 g=vec3(x,y,z);vec3 o=vec3(hsh(i+g),hsh(i+g+7.7),hsh(i+g+3.1));float d=length(g+o-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}return vec2(a,b);}`;
interface FellWerte { [k: string]: { value: unknown } }
function fellStoff(): THREE.MeshStandardMaterial {
  const u: FellWerte = { uFell: { value: new THREE.Color() }, uMaehne: { value: new THREE.Color() }, uHalfter: { value: new THREE.Color() }, uDecke: { value: new THREE.Color() }, uBeine: { value: new THREE.Vector4() }, uKopf: { value: 0 }, uMuster: { value: 0 }, uPunkt: { value: 0 }, uDreck: { value: 0 }, uSaat: { value: 0 }, uWind: { value: 0 } };
  const m = new THREE.MeshStandardMaterial({ roughness: .5, metalness: 0, side: THREE.DoubleSide }); m.userData.u = u;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u); weltStoff(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 art;varying vec2 vArt;varying vec3 vR;uniform float uWind;').replace('#include <begin_vertex>', `#include <begin_vertex>
      vArt=art;vR=position;if(art.x>.5&&art.x<1.5){float l=position.x<-.8?clamp((1.35-position.y)*.9,0.,1.):clamp(abs(position.z)*3.,0.,.5);transformed.z+=sin(uWind+position.y*5.+position.x*3.+art.y*9.)*.03*l;transformed.x+=cos(uWind*.8+position.y*4.)*.02*l;}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vArt;varying vec3 vR;uniform vec3 uFell,uMaehne,uHalfter,uDecke;uniform vec4 uBeine;uniform float uKopf,uMuster,uPunkt,uDreck,uSaat;float gRau;float gSchein;float gHoch;${RAUSCH_GLSL}`)
      .replace('#include <color_fragment>', `
      vec3 c=uFell;vec3 r=vR;float z=vArt.x;gRau=.62;gSchein=1.;gHoch=0.;
      if(z<.5){
        float korn=fbm(r*vec3(14.,14.,14.)+uSaat);float mus=nse(r*vec3(7.,4.5,7.)+3.);gHoch=mus*.022+korn*.003;c*=.93+.14*mus;c*=.9+.2*korn;c*=1.+.1*smoothstep(1.2,1.55,r.y)*(1.-uPunkt);c=mix(c,c*c*1.05,.25*smoothstep(1.05,.8,r.y)*step(abs(r.x),.4));
        c=mix(c,c*1.18+.02,smoothstep(1.02,.86,r.y)*smoothstep(.42,.2,abs(r.x))*.6);
        if(uMuster>2.5&&uMuster<3.5){vec2 k=zell(r*8.5+uSaat);float a=smoothstep(.12,.5,k.x)*smoothstep(.7,1.1,r.y)*smoothstep(1.0,.55,r.x);c=mix(c*1.16,c*.8,a*.85);c=mix(c,c*.55,smoothstep(.62,.35,r.y));}
        if(uPunkt>.01){float b=r.x>-.2?smoothstep(.72,.48,r.y+.05*korn):smoothstep(.7,.5,r.y+.06*korn);c=mix(c,uMaehne*1.1,b*uPunkt);float mz=smoothstep(1.3,1.45,r.x);c=mix(c,uMaehne*1.2,mz*.75*uPunkt);}
        float mu=smoothstep(1.36,1.46,r.x+(1.6-r.y)*.15);c=mix(c,mix(c*.5,vec3(.2,.14,.14),.45),mu*.75*(1.-uPunkt*.5));
        if(uMuster>3.5){c=mix(c,uMaehne*.9,smoothstep(.03,.012,abs(r.z)+.006*korn)*step(1.3,r.y)*step(r.x,.4));float st=smoothstep(.35,.7,sin(r.y*62.+korn*4.))*smoothstep(.78,.7,r.y)*smoothstep(.48,.56,r.y);c=mix(c,uMaehne,st*.55);}
        vec3 weiss=vec3(.9,.87,.82);
        if(uMuster>.5&&uMuster<1.5){float f=fbm(r*vec3(2.3,1.9,1.6)+uSaat*3.);float w=smoothstep(.485,.505,f+.12*smoothstep(.75,.4,r.y)-.2*step(1.02,r.x));c=mix(c,weiss,w);}
        if(uMuster>1.5&&uMuster<2.5){vec2 k=zell(r*vec3(7.,7.5,7.)+uSaat);float f=smoothstep(.36,.3,k.x+.1*nse(r*20.));c=mix(weiss,uFell*.5,f*(1.-.5*smoothstep(1.2,1.4,r.x)));}
        float bx=r.x>-.2?.465:-.7;float bein=r.x>-.2?(r.z>0.?uBeine.x:uBeine.y):(r.z>0.?uBeine.z:uBeine.w);if(bein>.01){float h=.1+bein*.42;c=mix(c,weiss,smoothstep(h+.018,h-.018,r.y+.03*(korn-.5)));}
        if(uKopf>.5&&r.x>1.0){vec3 d=normalize(vec3(.44,-.45,0.));float l=dot(r-vec3(1.08,2.0,0.),d);float quer=abs(r.z);vec3 o=r-vec3(1.08,2.0,0.)-d*l;float vorn=step(-.02,o.x+o.y);float w=0.;float ra=.012*(nse(r*40.)-.5);
          if(uKopf<1.5)w=smoothstep(.034,.026,length(vec2(l-.14,quer*1.25))+ra);else if(uKopf<2.5)w=max(smoothstep(.03,.022,length(vec2(l-.14,quer*1.25))+ra),smoothstep(.028,.02,length(vec2((l-.55)*.6,quer))+ra));else if(uKopf<3.5)w=smoothstep(.034+.012*sin(l*9.),.026+.012*sin(l*9.),quer+ra)*smoothstep(.06,.1,l);else w=smoothstep(.075,.065,quer+ra)*smoothstep(.05,.1,l);c=mix(c,weiss,w*vorn);}
        if(uDreck>.01){float f=fbm(r*6.+uSaat)+.18*smoothstep(1.1,.2,r.y);float w=smoothstep(.72-uDreck*.3,.8-uDreck*.3,f);c=mix(c,vec3(.17,.105,.055)*(.8+korn*.5),w*.85);gRau=mix(gRau,.95,w);gSchein*=1.-w;}
        c*=vArt.y;
      }else if(z<1.5){c=uMaehne*vArt.y*(.85+.3*nse(r*vec3(60.,8.,60.)));gRau=.42;gSchein=1.3;if(uMuster>1.5&&uMuster<2.5)c*=.8;}
      else if(z<2.5){c=vec3(.085,.07,.06)*vArt.y*(1.+.35*sin(r.y*300.)*.3);gRau=.45;gSchein=.4;}
      else if(z<3.5){c=vec3(.012,.008,.007);gRau=.03;gSchein=0.;}
      else if(z<4.5){c=uHalfter;gRau=.75;gSchein=.4;}
      else if(z<5.5){c=vec3(.14,.055,.025)*(.85+.3*fbm(r*30.));gRau=.4;gSchein=.6;}
      else if(z<6.5){c=vArt.y<.5?mix(uDecke*.45,vec3(.9,.75,.4),.35):uDecke*(.92+.08*sin((r.x+r.y)*120.)*sin((r.x-r.y)*120.));gRau=.95;gSchein=.4;}
      else if(z<7.5){c=vec3(.7);gRau=.25;gSchein=1.;}
      else if(z<9.5){c=vec3(.03,.018,.016);gRau=.8;gSchein=0.;}
      else{c=uHalfter;gRau=.6;}
      diffuseColor.rgb=c;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gRau;').replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', '') + 'vec3 bx=dFdx(-vViewPosition),by=dFdy(-vViewPosition);vec3 b1=cross(by,normal),b2=cross(normal,bx);float bd=dot(bx,b1);vec3 bg=sign(bd)*(dFdx(gHoch)*b1+dFdy(gHoch)*b2);normal=normalize(abs(bd)*normal-bg*.55);')
      .replace('#include <emissivemap_fragment>', 'float rand=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);totalEmissiveRadiance+=diffuseColor.rgb*rand*.45*gSchein;');
  }; m.customProgramCacheKey = () => 'fell'; return m;
}
const RASSE_BILD: Record<string, { stil?: number; muster?: number; breit?: number; kopf?: number }> = { Isländer: { stil: 2, breit: 1.12, kopf: 1.1 }, 'Irish Cob': { stil: 2, muster: 1, breit: 1.2 }, Knabstrupper: { muster: 2 }, Konik: { muster: 4, stil: 1, breit: 1.08 }, Fjordpferd: { muster: 4, stil: 1, breit: 1.12 }, Friese: { stil: 2 }, Haflinger: { stil: 2, breit: 1.08 }, Shetlandpony: { stil: 2, breit: 1.3, kopf: 1.2 }, 'Schleswiger Kaltblut': { breit: 1.25, stil: 2 }, Andalusier: { stil: 2 }, 'Camargue-Pferd': { breit: 1.06 }, Araber: { breit: .94 }, 'Welsh-Pony': { kopf: 1.06 } };
function abzeichenVon(p: PferdBild): Abzeichen {
  if (p.zeichen) return p.zeichen; const n = [...(p.name || p.fell)].reduce((a, c) => a + c.charCodeAt(0), 0), hell = p.fell === FARBEN.Mondsilber[0] || p.fell === '#b9bcc2' ? 3 : 0;
  return { kopf: p.blesse ? 3 : n % 3 === 0 ? 1 : 0, beine: p.socken ? [n % 2 ? .35 : 0, .3, .55, n % 3 ? .5 : .1] : [0, 0, 0, 0], muster: (p.rasse && RASSE_BILD[p.rasse]?.muster) || hell };
}

// ---------------------------------------------------------------- Bewegung

type Gang = 'steht' | 'grast' | 'schritt' | 'trab' | 'galopp' | 'renn' | 'sprung' | 'piaffe' | 'verbeugen' | 'steigt' | 'spanisch' | 'rueck' | 'liegt';
interface Pose { gang: Gang; phase: number; steig?: number; seit?: number; kopf?: number; sprungT?: number }
const TAKT: Partial<Record<Gang, { ab: [number, number, number, number]; stand: number; weit: number; hub: number; wipp: number }>> = {   // Reihenfolge der Beine: vorn rechts, vorn links, hinten rechts, hinten links
  schritt: { ab: [.25, .75, 0, .5], stand: .62, weit: .42, hub: .66, wipp: .012 }, rueck: { ab: [.5, 0, 0, .5], stand: .6, weit: .2, hub: .5, wipp: .01 }, trab: { ab: [0, .5, .5, 0], stand: .42, weit: .44, hub: 1.05, wipp: .045 }, galopp: { ab: [.62, .36, .3, .02], stand: .34, weit: .72, hub: 1.25, wipp: .06 }, renn: { ab: [.62, .4, .16, 0], stand: .25, weit: .88, hub: 1.35, wipp: .05 }, piaffe: { ab: [0, .5, .5, 0], stand: .5, weit: .07, hub: 1.15, wipp: .03 }, spanisch: { ab: [0, .5, .5, 0], stand: .55, weit: .3, hub: .5, wipp: .015 },
};
class PferdFigur extends THREE.Group {
  knochen: THREE.Bone[] = []; stoffe = fellStoff(); koerper: THREE.SkinnedMesh; fein: Detail; halfter: THREE.SkinnedMesh; sattel: THREE.SkinnedMesh; sitz = new THREE.Group(); private hoehe = 0; key = '';
  constructor(public bild: PferdBild, d: Detail = 1) {
    super(); const r = (bild.rasse && RASSE_BILD[bild.rasse]) || {}, n = pferdNetz(d, r.stil || 0), innen = new THREE.Group(); this.add(innen);
    PK.forEach(([e, p], i) => { const b = new THREE.Bone(); const q = e < 0 ? [0, 0, 0] : PK[e][1]; b.position.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]); this.knochen.push(b); if (e >= 0) this.knochen[e].add(b); else innen.add(b); void i; }); this.updateMatrixWorld(true);
    const sk = new THREE.Skeleton(this.knochen), mach = (g: THREE.BufferGeometry) => { const m = new THREE.SkinnedMesh(g, this.stoffe); (m as unknown as { teilt: boolean }).teilt = true; m.receiveShadow = true; m.frustumCulled = false; innen.add(m); m.bind(sk, new THREE.Matrix4()); return m; };
    this.koerper = mach(n.koerper); this.koerper.castShadow = true; schattenAn(this.koerper); this.fein = d; this.halfter = mach(n.halfter); this.sattel = mach(n.sattel); this.sattel.visible = false; this.sitz.position.set(-.02, .42, 0); this.knochen[0].add(this.sitz); const s = PFERD_MASS * (bild.groesse || 1); innen.scale.set(s, s, s * (r.breit || 1)); if (r.kopf) this.knochen[3].scale.setScalar(r.kopf); this.faerbe(bild);
  }
  private fleck: THREE.Mesh | null = null;
  /** Echter Schatten oder nur ein weicher Fleck am Boden. */
  schatten(an: boolean) { this.koerper.castShadow = an; if (!an && !this.fleck) { this.fleck = schattenFleck(1.5, .6); this.add(this.fleck); } if (this.fleck) this.fleck.visible = !an; }
  /** Wechselt die Netzdichte, Haltung und Farbe bleiben. */
  dichte(d: Detail) { if (d === this.fein) return; this.fein = d; const n = pferdNetz(d, (this.bild.rasse && RASSE_BILD[this.bild.rasse]?.stil) || 0); this.koerper.geometry = n.koerper; this.halfter.geometry = n.halfter; this.sattel.geometry = n.sattel; }
  faerbe(b: PferdBild, dreck = 0, decke = '#f5f0e4') {
    const key = [b.fell, b.maehne, b.halfter, decke, Math.round(dreck * 8), JSON.stringify(b.zeichen), b.blesse, b.socken].join(); if (key === this.key) return; this.key = key; this.bild = b; const u = this.stoffe.userData.u as FellWerte, z = abzeichenVon(b), hell = (h: string) => { const c = farbe3(h); return c[0] * .3 + c[1] * .6 + c[2] * .1; };
    (u.uFell.value as THREE.Color).set(b.fell); (u.uMaehne.value as THREE.Color).set(b.maehne); (u.uHalfter.value as THREE.Color).set(b.halfter); (u.uDecke.value as THREE.Color).set(decke); (u.uBeine.value as THREE.Vector4).set(...(z.beine as [number, number, number, number])); u.uKopf.value = z.kopf; u.uMuster.value = z.muster; u.uPunkt.value = hell(b.maehne) < hell(b.fell) * .55 && z.muster !== 1 ? 1 : 0; u.uDreck.value = klemm(dreck, 0, 1); u.uSaat.value = [...(b.id || b.name || 'x')].reduce((a, c) => a + c.charCodeAt(0) * 1.7, 0) % 37;
  }
  /** Stellt alle Knochen. phase zählt Schritte, zeit läuft immer weiter. */
  pose(o: Pose, zeit: number) {
    const k = this.knochen, dreh = (i: number, z: number, y = 0, x = 0) => { k[i].rotation.set(x, y, z); }, T = TAKT[o.gang], ph = o.phase - Math.floor(o.phase); (this.stoffe.userData.u as FellWerte).uWind.value = zeit * 2.2 + o.phase * 4;
    let neig = 0, hoch = 0, hals = 0, kopf = 0; const atem = Math.sin(zeit * 1.6) * .012, B = [7, 10, 13, 17];
    for (let i = 0; i < 4; i++) {
      const vorn = i < 2; let a = 0, f = 0;
      if (T) { const q = (ph + T.ab[i]) % 1, d = T.stand; if (q < d) a = T.weit * (1 - 2 * q / d); else { const t = (q - d) / (1 - d); a = -T.weit + 2 * T.weit * t * t * (3 - 2 * t); f = Math.sin(t * Math.PI) * T.hub; } if (o.gang === 'rueck') a = -a; if (o.gang === 'spanisch' && vorn && q >= d) { const t = Math.sin((q - d) / (1 - d) * Math.PI); a = 1.15 * t + a * (1 - t); f = (1 - t) * .5; } a -= vorn ? .02 : -.03; }
      else if (o.gang === 'sprung') { const t = o.sprungT ?? .5, tuck = Math.sin(klemm(t, 0, 1) * Math.PI); if (vorn) { a = .35 + .55 * tuck - t * .2; f = 1.9 * tuck; } else { a = t < .5 ? -.75 * (1 - t) : -.5 * (1 - t) + .4 * t; f = .3 + 1.1 * glatt(.3, .75, t) * (1 - glatt(.85, 1, t)); } }
      else if (o.gang === 'verbeugen' && vorn) { const t = o.sprungT ?? 1; a = i ? .95 * t : -.35 * t; f = i ? 0 : 1.7 * t; }
      else if (o.gang === 'steigt') { const t = o.sprungT ?? 1; if (vorn) { a = (.7 + .15 * Math.sin(zeit * 6 + i)) * t; f = 1.5 * t; } else a = .5 * t; }
      else if (o.gang === 'grast' && vorn) a = i ? .2 : -.12; else if (o.gang === 'steht') { a = [0, .02, -.03, .05][i]; if (i === 3) f = .12 * (Math.sin(zeit * .13 + (this.bild.name?.length || 1)) > .3 ? 1 : 0); }
      const b = B[i]; if (vorn) { dreh(b, a + f * .22); dreh(b + 1, -f); dreh(b + 2, -f * .55 - Math.min(0, a) * .3); } else { dreh(b, a * .85 + f * .5); dreh(b + 1, -f * .75 + a * .1); dreh(b + 2, f * .78); dreh(b + 3, -f * .7 - Math.min(0, a) * .25); }
    }
    const w = ph * Math.PI * 2;
    if (T) { hoch = Math.abs(Math.sin(w + .6)) * T.wipp; if (o.gang === 'schritt') { hals = Math.sin(w * 2) * .05; kopf = -hals * .4; } if (o.gang === 'galopp') { neig = Math.sin(w + 1.1) * .085; hoch = (Math.sin(w - .7) * .5 + .5) * T.wipp * 1.6; hals = -neig * .9 - .16; kopf = .1; } if (o.gang === 'renn') { neig = Math.sin(w + 1.1) * .1; hoch = (Math.sin(w - .7) * .5 + .5) * T.wipp * 1.4 - .035; hals = -neig * .8 - .34; kopf = .2; } if (o.gang === 'trab') { hals = .02; } if (o.gang === 'piaffe' || o.gang === 'spanisch') { hals = .14; kopf = -.42; } }
    if (o.gang === 'steht') { hals = Math.sin(zeit * .5 + 1) * .03 - .04; kopf = Math.sin(zeit * .37) * .05; } if (o.gang === 'grast') { hals = -1.18 + Math.sin(zeit * .7) * .04; kopf = .32 + Math.sin(zeit * 5) * .025; hoch = -.02; }
    if (o.gang === 'sprung') { const t = o.sprungT ?? .5; neig = misch(.42, -.36, glatt(.15, .85, t)); hals = -.25 + .1 * t - neig * .4; kopf = .15; } if (o.gang === 'verbeugen') { const t = o.sprungT ?? 1; neig = -.36 * t; hoch = -.2 * t; hals = -.85 * t; kopf = -.25 * t; } if (o.gang === 'steigt') { const t = o.sprungT ?? 1; neig = .75 * t; hoch = .28 * t; hals = -.25 * t; kopf = -.2 * t; }
    hals += o.kopf || 0; dreh(0, neig + (o.steig || 0), 0, 0); k[0].position.y = PK[0][1][1] + hoch + atem; const s = o.seit || 0; dreh(1, hals * .55 + atem, s * .5); dreh(2, hals * .45, s * .5); dreh(3, kopf, s * .4);
    const sw = Math.sin(zeit * 1.3 + (this.bild.name?.length || 0)) * .12 + (Math.sin(zeit * .41) > .8 ? Math.sin(zeit * 9) * .35 : 0), tr = o.gang === 'renn' ? -1.05 : o.gang === 'galopp' ? -.75 : o.gang === 'trab' ? -.35 : o.gang === 'sprung' || o.gang === 'steigt' ? -.6 : o.gang === 'schritt' ? -.08 : 0; dreh(4, tr, 0, sw * .5); dreh(5, tr * .55 + Math.sin(w) * .06, 0, sw); dreh(6, tr * .3, 0, sw * 1.2);
    if (o.gang === 'verbeugen') for (const i of [13, 17]) k[i].rotation.z -= neig * .9; if (o.gang === 'steigt') for (const i of [13, 17]) { k[i].rotation.z = -.25 * (o.sprungT ?? 1); k[i + 1].rotation.z = -.45 * (o.sprungT ?? 1); k[i + 2].rotation.z = .1; }
  }
}
