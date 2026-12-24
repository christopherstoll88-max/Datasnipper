// Bestand: alle Bäume, Büsche, Farne, Schilf und Steine des Tals. Gezeichnet wird nur, was im Bild steht, und jede Pflanze nur so fein, wie ihr Abstand es verlangt.

/** Weltpunkt der Reiterin (w = 1 beim Reiten). Laub zwischen ihr und der Kamera löst sich auf. */
const SICHTFREI = { uRitt: { value: new THREE.Vector4() } };
const SICHT_FS = 'if(uRitt.w>.5){vec3 sp=-vViewPosition,sr=(viewMatrix*vec4(uRitt.xyz,1.)).xyz;float sl=length(sr),st=dot(sp,sr)/sl,sq=length(sp-sr/sl*st),sf=min(max(smoothstep(.75,1.2,sq),smoothstep(sl-1.1,sl-.6,st)),smoothstep(.75,1.15,length(sp)));if(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>sf*1.002-.001)discard;}';
/** Kreis um die Reiterin, in dem echte Bäume stehen: x, z, ab hier beginnen die gemalten Reihen, ab hier sind sie voll da. */
const REIHEN = { wald: { value: new THREE.Vector4(0, 0, -2, -1) }, hecke: { value: new THREE.Vector4(0, 0, -2, -1) } };

type WuchsArt = BaumArt | 'buche' | 'weide' | 'busch' | 'dickicht' | 'hecke' | 'farn' | 'schilf' | 'staude' | 'pilz' | 'stein';
/** laub: Blattbild, h und r: Höhe und halbe Breite für die Sichtprüfung, k: bis zu diesem Abstand volle Feinheit, min: gröbste Feinheit, weit: Sichtweite, klotz: Halbmesser zum Dagegenreiten, 0 heißt durchreiten. */
interface Wuchs { laub: LaubArt; h: number; r: number; k: number; min: number; weit: number; klotz: number; farbe: string[]; saaten: number; streu: number }
const WUCHS: Record<WuchsArt, Wuchs> = {
  linde: { laub: 'laub', h: 2.7, r: 1.3, k: 9, min: .13, weit: 108, klotz: .22, farbe: ['#7fae45', '#5f913a', '#c98a35', '#9a8878'], saaten: 2, streu: .3 },
  apfel: { laub: 'laub', h: 1.5, r: .9, k: 7, min: .13, weit: 80, klotz: .14, farbe: ['#ffdbe6', '#6f9a42', '#b98a3a', '#9a8878'], saaten: 2, streu: .3 },
  birke: { laub: 'laub', h: 2.9, r: .95, k: 9, min: .13, weit: 108, klotz: .13, farbe: ['#9cc255', '#7dab48', '#dcb03c', '#a09070'], saaten: 2, streu: .3 },
  fichte: { laub: 'nadel', h: 3, r: 1, k: 9, min: .16, weit: 108, klotz: .22, farbe: ['#3f6e42', '#3c6a3f', '#3b653e', '#3b6248'], saaten: 2, streu: .3 },
  buche: { laub: 'laub', h: 4.7, r: 1.9, k: 11, min: .13, weit: 108, klotz: .22, farbe: ['#96c44c', '#6ea23c', '#c9732e', '#8d7a68'], saaten: 3, streu: .26 },
  weide: { laub: 'haenge', h: 3, r: 1.7, k: 10, min: .14, weit: 108, klotz: .32, farbe: ['#a9c25a', '#8caa52', '#c4b04a', '#a09468'], saaten: 2, streu: .22 },
  busch: { laub: 'laub', h: 1, r: .7, k: 7, min: .16, weit: 60, klotz: .34, farbe: ['#86b04a', '#5c8c3a', '#b8743a', '#8a7a6a'], saaten: 2, streu: .4 },
  dickicht: { laub: 'laub', h: 1.7, r: 1.05, k: 10, min: .2, weit: 60, klotz: .74, farbe: ['#5f8f3a', '#44722f', '#a8622e', '#75665a'], saaten: 2, streu: .34 },
  hecke: { laub: 'laub', h: .95, r: 1.4, k: 8, min: .2, weit: 26, klotz: .4, farbe: ['#84ae48', '#5f8c3a', '#a8883c', '#8a7a68'], saaten: 2, streu: .3 },
  farn: { laub: 'farn', h: .5, r: .5, k: 8, min: .4, weit: 24, klotz: 0, farbe: ['#8cc04a', '#5f9a3a', '#b0803a', '#8a6a48'], saaten: 2, streu: .3 },
  schilf: { laub: 'schilf', h: 1.1, r: .5, k: 14, min: .34, weit: 62, klotz: 0, farbe: ['#9ab255', '#86a04a', '#c0a052', '#bda878'], saaten: 2, streu: .3 },
  staude: { laub: 'halm', h: .7, r: .4, k: 9, min: .34, weit: 26, klotz: 0, farbe: ['#9cc05a', '#a8b058', '#c0a052', '#b8a880'], saaten: 2, streu: .3 },
  pilz: { laub: 'laub', h: .2, r: .2, k: 9, min: 1, weit: 13, klotz: 0, farbe: ['#fff', '#fff', '#fff', '#fff'], saaten: 2, streu: 0 },
  stein: { laub: 'laub', h: .5, r: .5, k: 30, min: 1, weit: 40, klotz: 0, farbe: ['#a29c8e', '#a29c8e', '#9a9384', '#a8a8a8'], saaten: 3, streu: .24 },
};
const WUCHS_ARTEN = Object.keys(WUCHS) as WuchsArt[];
interface WuchsForm { krone: { g: THREE.BufferGeometry; fest: number; karten: number; n: number; schatten: [number, number] } | null; staemme: { g: THREE.BufferGeometry; m: Muster; grob: boolean }[] }
/** Sammelt Blattkarten. Jede kennt ihre Mitte und ihren Rang. Je ferner die Pflanze, desto weniger Ränge bleiben, und die werden größer. */
class Karten {
  p: number[] = []; n: number[] = []; u: number[] = []; c: number[] = []; m: number[] = []; g: number[] = []; i: number[] = [];
  karte(m: V3, ux: V3, vx: V3, no: V3, hell: [number, number], rang: number, ton: V3 = [1, 1, 1]) { const o = this.g.length; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const h = b < 0 ? hell[0] : hell[1]; this.p.push(m[0] + ux[0] * a + vx[0] * b, m[1] + ux[1] * a + vx[1] * b, m[2] + ux[2] * a + vx[2] * b); this.n.push(...no); this.u.push((a + 1) / 2, (b + 1) / 2); this.c.push(h * ton[0], h * ton[1], h * ton[2]); this.m.push(...m); this.g.push(rang); } this.i.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  dreieck(e: [V3, V3, V3], n: [V3, V3, V3], h: [number, number, number]) { const o = this.g.length; e.forEach((q, k) => { this.p.push(...q); this.n.push(...n[k]); this.u.push(.5, .5); this.c.push(h[k], h[k], h[k]); this.m.push(...q); this.g.push(-1); }); this.i.push(o, o + 1, o + 2); }
  /** Der Schatten kommt mit einem Fünftel der Karten aus. n: Karten bei voller Feinheit. */
  fertig(n: number, fest: number): NonNullable<WuchsForm['krone']> {
    const karten = (this.i.length - fest) / 6, st = this.i.length, zahl = Math.max(4, Math.round(n * .2)), gr = Math.min(1.95, (zahl / n) ** -.45); for (let k = 0; k < zahl && k < karten; k++) { const q = this.i[fest + k * 6], o = this.g.length; for (let e = 0; e < 4; e++) { const a = q + e; for (let d = 0; d < 3; d++) { this.p.push(this.m[a * 3 + d] + (this.p[a * 3 + d] - this.m[a * 3 + d]) * gr); this.n.push(this.n[a * 3 + d]); this.c.push(this.c[a * 3 + d]); this.m.push(this.m[a * 3 + d]); } this.u.push(this.u[a * 2], this.u[a * 2 + 1]); this.g.push(-1); } this.i.push(o, o + 1, o + 2, o, o + 2, o + 3); }
    const g = new THREE.BufferGeometry(); for (const [l, k, w] of [[this.p, 'position', 3], [this.n, 'normal', 3], [this.u, 'uv', 2], [this.c, 'color', 3], [this.m, 'mitte', 3], [this.g, 'rang', 1]] as [number[], string, number][]) g.setAttribute(k, new THREE.Float32BufferAttribute(l, w)); g.setIndex(this.i); return { g, fest, karten, n, schatten: [st, this.i.length - st] };
  }
}
const wuchsFormen = new Map<string, WuchsForm>();
function wuchsForm(art: WuchsArt, saat: number): WuchsForm {
  const kahl = JZ3 === 3, key = art + saat + (kahl ? 'w' : '') + FEIN; let w = wuchsFormen.get(key); if (w) return w; const z = (i: number) => rausch(i + saat * 97 + art.length * 13), K = new Karten(), staemme: WuchsForm['staemme'] = [], alt = FEIN; w = { krone: null, staemme };
  const holz = (tu: (f: Form, grob: boolean) => void) => { for (const grob of [false, true]) { FEIN = grob ? 0 : Math.max(1, alt); const f = new Form(); tu(f, grob); for (const m of f.netze(false)) staemme.push({ g: m.geometry, m: (m.material as THREE.Material).name as Muster, grob }); } FEIN = alt; };
  /** Eine Karte mit zufälliger Lage um m. */
  const blatt = (m: V3, r: number, no: V3, hell: number, rang: number, ton: V3 = [1, 1, 1], i = 0) => { const a = z(i * 5 + 1) * 6.283, ne = (z(i * 5 + 2) - .5) * 2.4, ca = Math.cos(a), sa = Math.sin(a); K.karte(m, [ca * r, 0, sa * r], [-sa * Math.sin(ne) * r, Math.cos(ne) * r, ca * Math.sin(ne) * r], no, [hell * .93, hell * 1.05], rang, ton); };
  /** Krone aus Blattballen [x, y, z, Halbmesser, Höhenfaktor]. Unten und innen dunkel und kühl, oben hell und warm. */
  const ballen = (l: number[][], n: number, r: number, y0: number, y1: number) => { const mx = l.reduce((s, b) => s + b[0], 0) / l.length, my = (y0 + y1) / 2, mz = l.reduce((s, b) => s + b[2], 0) / l.length; for (let i = 0; i < n * 2; i++) { const b = l[i % l.length], a = z(i * 3) * 6.283, v = z(i * 3 + 1) * 2 - 1, q = Math.sqrt(1 - v * v), o: V3 = [Math.cos(a) * q, v * (b[4] || .86), Math.sin(a) * q], R = b[3] * (.62 + z(i * 3 + 2) * .4), m: V3 = [b[0] + o[0] * R, b[1] + o[1] * R, b[2] + o[2] * R], t = klemm((m[1] - y0) / (y1 - y0), 0, 1), hell = klemm(.66 + .42 * t + o[1] * .16 + (z(i + 500) - .5) * .18, .42, 1.38), wm = (t - .45) * .16 + (z(i + 900) - .5) * .08; blatt(m, r * (.8 + z(i + 600) * .5), normV([(m[0] - mx) * .8 + o[0] * .4, (m[1] - my) * .9 + .35 + o[1] * .4, (m[2] - mz) * .8 + o[2] * .4]), hell, i / n, [1 + wm, 1, 1 - wm], i); } };
  const kugeln = (n: number, R: number, y: number, dy: number, r: number, f = .86) => Array.from({ length: n }, (_, i) => { const a = i * 2.4 + saat, q = Math.sqrt((i + .2) / n) * R; return [Math.cos(a) * q, y + (1 - i / n) * dy + (z(i + 20) - .5) * .3, Math.sin(a) * q, r * (.8 + z(i + 30) * .4), f]; });
  /** Äste vom Stamm zu den Ballen, im Winter mit Zweigen. */
  const aeste = (f: Form, farbe: string, m: Muster, l: number[][], y: number, d: number, dick: number, grob: boolean, zahl: number) => { for (let i = 0; i < (grob ? Math.min(3, zahl) : zahl); i++) { const b = l[i % l.length], y0 = y + (i / zahl) * d, e: V3 = [b[0] * .96, b[1], b[2] * .96], k: V3 = [b[0] * .42, y0 + (b[1] - y0) * .62, b[2] * .42]; f.rohr(m, farbe, [[0, y0, 0], k, e], [dick, dick * .7, dick * .25], grob ? 3 : 5); if (kahl && !grob) for (let j = 0; j < 3; j++) { const a = z(i * 7 + j) * 6.283, L = b[3] * (.7 + z(i + j) * .4); f.stab(m, farbe, [misch(k[0], e[0], j * .4), misch(k[1], e[1], j * .4), misch(k[2], e[2], j * .4)], [e[0] + Math.cos(a) * L, e[1] + (z(i * 3 + j) - .1) * L, e[2] + Math.sin(a) * L], dick * .22, 3); } } };
  const wurzeln = (f: Form, farbe: string, m: Muster, r: number, n: number) => { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + z(i + 70), l = r * (2.1 + z(i + 71)); f.rohr(m, farbe, [[Math.cos(a) * r * .5, r * 1.5, Math.sin(a) * r * .5], [Math.cos(a) * r * 1.1, r * .45, Math.sin(a) * r * 1.1], [Math.cos(a) * l, -.05, Math.sin(a) * l]], [r * .4, r * .36, r * .16], 4); } };
  if (art === 'linde' || art === 'apfel' || art === 'birke') {
    const H = { linde: 2.5, apfel: 1.35, birke: 2.7 }[art], R = { linde: 1.05, apfel: .72, birke: .68 }[art], fs = art === 'birke' ? '#e4e0d6' : '#6d5440', sr = { linde: .13, apfel: .075, birke: .07 }[art], kb = { linde: .5, apfel: .42, birke: .42 }[art] * H, ky = kb + (H - kb) * .48;
    const l = Array.from({ length: art === 'birke' ? 8 : 10 }, (_, i) => { const a = i * 2.4 + saat * .7, q = Math.sqrt(i / 10) * R * .7; return [Math.cos(a) * q, ky + (1 - i / 9) * (H - ky) * .58 - .18 + (z(i + 20) - .5) * .34, Math.sin(a) * q, R * (.46 + z(i + 30) * .18)]; });
    holz((f, grob) => { f.rohr('rinde', fs, [[0, -.1, 0], [.02, kb * .5, .01], [.05 * z(1), kb, .04 * z(2)], [.02, H * .8, 0]], [sr * 1.5, sr * 1.05, sr * .85, sr * .25], grob ? 4 : 9); if (!grob && art === 'linde') wurzeln(f, fs, 'rinde', sr * 1.2, 5); aeste(f, fs, 'rinde', l.slice(2), kb * .8, (H - kb) * .3, sr * .4, grob, kahl ? 8 : 6); if (art === 'birke' && !grob) for (let i = 0; i < 9; i++) { const a = z(i + 40) * 6.283, y = .15 + i * .15; f.kasten('glatt', '#3a332c', Math.cos(a) * sr * .95 - .03, y, Math.sin(a) * sr * .95 - .03, .06, .018 + z(i) * .03, .06, 0); } });
    ballen(l, { linde: 190, apfel: 95, birke: 120 }[art], { linde: .27, apfel: .2, birke: .19 }[art], kb, H); w.krone = K.fertig({ linde: 190, apfel: 95, birke: 120 }[art], 0);
  } else if (art === 'buche') {
    // Glatter grauer Stamm, die Krone erst über Reiterhöhe
    const l = [...kugeln(9, 1.35, 2.75, 1.25, .78, .7), ...Array.from({ length: 5 }, (_, i) => { const a = i * 1.257 + saat; return [Math.cos(a) * 1.3, 2.45 + z(i + 60) * .3, Math.sin(a) * 1.3, .62, .5]; })], n = 210;
    holz((f, grob) => { const x = (z(3) - .5) * .16, q = (z(4) - .5) * .16; f.rohr('putz', '#9b9f92', [[0, -.15, 0], [x * .3, .9, q * .3], [x, 2.1, q], [x * .6, 3.7, q * .5]], [.215, .15, .125, .04], grob ? 5 : 10); if (!grob) { wurzeln(f, '#8f9385', 'putz', .2, 6); for (let i = 0; i < 3; i++) { const a = z(i + 80) * 6.283; f.kugel('putz', '#7f8477', x * .3 + Math.cos(a) * .135, .7 + i * .42, q * .3 + Math.sin(a) * .135, .035, .045, 6); } } aeste(f, '#8f9486', 'putz', l.slice(4), 1.75, 1.1, .055, grob, kahl ? 10 : 8); });
    ballen(l, n, .34, 2.1, 4.5); w.krone = K.fertig(n, 0);
  } else if (art === 'weide') {
    // Kopfweide: dicker kurzer Stamm, Ruten hängen fast bis zum Boden
    const l = kugeln(7, .8, 1.75, .75, .55, .8), n = 170; holz((f, grob) => { f.rohr('rinde', '#7a6a52', [[0, -.15, 0], [.06, .55, .02], [.02, 1.15, .05], [.08, 1.5, 0]], [.4, .27, .3, .16], grob ? 5 : 10); if (!grob) wurzeln(f, '#6d5e48', 'rinde', .34, 6); aeste(f, '#7f6f55', 'rinde', l, 1.0, .4, .1, grob, 7); });
    for (let i = 0; i < n * 2; i++) { const t = (i % 17) / 17, a = i * 2.39996 + z(i) * .4, aussen = i % 4 > 0, R = aussen ? .85 + z(i + 3) * .7 : z(i + 3) * .8, y = aussen ? 1.75 - z(i + 8) * .75 - (R - .85) * .45 : 2.05 + z(i + 8) * .6, h = .42 + z(i + 9) * .22, b = .2, c = Math.cos(a), s = Math.sin(a), kipp = (z(i + 11) - .5) * .9, m: V3 = [c * R, y, s * R], hell = klemm(.62 + (y - .8) * .32 + (z(i + 12) - .5) * .2, .45, 1.3); K.karte(m, [-Math.sin(a + kipp) * b, 0, Math.cos(a + kipp) * b], [-c * h * .22, h, -s * h * .22], normV([c * .8, .55 + t * .2, s * .8]), [hell * .85, hell * 1.12], i / n, [1.02, 1, .95]); } w.krone = K.fertig(n, 0);
  } else if (art === 'fichte') {
    const H = 2.9, R = .84, kb = .4, st = 11, l: [number, number, number][] = []; holz((f, grob) => { f.rohr('rinde', '#5a4030', [[0, -.1, 0], [.02, .5, .01], [0, H * (grob ? .4 : .85), 0]], [.14, .1, .02], grob ? 4 : 8); });
    // Drei dunkle Kegel im Innern halten die Krone dicht, auch wenn nur wenige Zweige bleiben
    for (const [y, r, h] of [[kb * .8, R * .62, 1.2], [1.1, R * .46, 1.05], [1.85, R * .28, 1.0]]) for (let i = 0; i < 6; i++) { const a = i * 1.047, b = a + 1.047, A: V3 = [Math.cos(a) * r, y, Math.sin(a) * r], B: V3 = [Math.cos(b) * r, y, Math.sin(b) * r]; K.dreieck([B, A, [0, y + h, 0]], [[B[0], .4, B[2]], [A[0], .4, A[2]], [0, 1, 0]], [.34, .34, .8]); } const fest = K.i.length;
    for (let i = 0; i < st; i++) { const m = Math.round(9 - i / (st - 1) * 5); for (let j = 0; j < m; j++) l.push([i / (st - 1), j / m * 6.283 + i * .7, 0], [Math.min(1, (i + .5) / (st - 1)), (j + .5) / m * 6.283 + i * .7, 1]); }
    const n = l.length / 2, reihe = [0, 1].flatMap(s => { const q = l.filter(e => e[2] === s); let schritt = Math.round(q.length * .618); while (ggt(schritt, q.length) > 1) schritt++; return q.map((_, i) => q[i * schritt % q.length]); });
    reihe.forEach(([t, a], i) => { const y = kb + (H - kb) * t, r = R * (1 - t) + .1, b = r * .56 + .02, c = Math.cos(a), s = Math.sin(a), tief = r * .5 + z(i + 5) * .06, hell = .6 + .42 * t + (z(i) - .5) * .2; K.karte([c * r * .52, y + .1 - tief * .5, s * r * .52], [-s * b, 0, c * b], [-c * r * .54, tief * .55 + .04, -s * r * .54], normV([c * .75, .6, s * .75]), [hell * 1.12, hell * .62], i / n, [.96 + t * .1, 1, 1 - t * .06]); }); w.krone = K.fertig(n, fest);
  } else if (art === 'busch' || art === 'dickicht') {
    const D = art === 'dickicht', l = D ? [...kugeln(6, .5, .55, .75, .5, .9), ...Array.from({ length: 4 }, (_, i) => [Math.cos(i * 1.571 + saat) * .6, .32, Math.sin(i * 1.571 + saat) * .6, .42, .9])] : [...kugeln(4, .3, .38, .3, .34, .9), [.3, .24, .1, .26, .9], [-.24, .22, -.2, .28, .9]], n = D ? 150 : 70;
    holz((f, grob) => { for (let i = 0; i < (grob ? 2 : D ? 7 : 5); i++) { const b = l[i % l.length]; f.rohr('rinde', '#5f4c3a', [[b[0] * .2, -.05, b[2] * .2], [b[0] * .7, b[1] * .6, b[2] * .7], [b[0] * 1.1, b[1] + b[3] * .5, b[2] * 1.1]], [.035, .025, .01], 3); } }); ballen(l, n, D ? .24 : .17, 0, D ? 1.6 : .95); w.krone = K.fertig(n, 0);
  } else if (art === 'hecke') {
    const l = Array.from({ length: 9 }, (_, i) => [-1.05 + i * .26, .34 + (i % 3) * .1 + z(i) * .1, (z(i + 5) - .5) * .24, .34, .95]), n = 130; holz((f, grob) => { for (let i = 0; i < (grob ? 2 : 6); i++) f.stab('rinde', '#5f4c3a', [-.9 + i * (grob ? 1.6 : .36), -.05, 0], [-.9 + i * (grob ? 1.6 : .36) + .06, .5, .04], .025, 3); }); ballen(l, n, .18, 0, .9); w.krone = K.fertig(n, 0);
  } else if (art === 'farn') {
    const n = 11; for (let i = 0; i < n * 2; i++) { const a = i * 2.39996 + saat, c = Math.cos(a), s = Math.sin(a), L = .3 + z(i) * .12, ne = .5 + z(i + 4) * .5 + (i > n ? .25 : 0), hx = Math.cos(ne), hy = Math.sin(ne), no = normV([c * .25, 1, s * .25]); K.karte([c * L * hx, L * hy + .02, s * L * hx], [-s * .16, 0, c * .16], [c * L * hx, L * hy, s * L * hx], no, [.6, 1.12], i / n); } w.krone = K.fertig(n, 0);
  } else if (art === 'schilf' || art === 'staude') {
    const n = 5, S = art === 'schilf'; for (let i = 0; i < n * 2; i++) { const a = i * 2.39996 + saat, q = (i ? .1 + z(i) * .24 : 0), b = S ? .36 : .3, h = (S ? .56 : .34) * (.8 + z(i + 3) * .4), x = Math.cos(a) * q, y = Math.sin(a) * q, d = a + 1.3; K.karte([x, h - .03, y], [Math.cos(d) * b, 0, Math.sin(d) * b], [Math.cos(a) * h * .16, h, Math.sin(a) * h * .16], [0, 1, 0], [.62, 1.35], i / n); } w.krone = K.fertig(n, 0);
  } else if (art === 'pilz') holz(f => { for (let i = 0; i < 3 + saat; i++) { const a = i * 2.2, q = i * .055, x = Math.cos(a) * q, y = Math.sin(a) * q, g = .06 + z(i) * .06, rot = saat % 2 === 0; f.dreh('glatt', '#efe6d2', x, -.01, y, [[g * .3, 0], [g * .2, g * .9]], 6); f.dreh('glatt', rot ? '#c8302a' : '#a8743c', x, g * .8, y, [[g * .72, 0], [g * .66, g * .2], [g * .36, g * .46], [0, g * .54]], 9); if (rot) for (let k = 0; k < 5; k++) f.kugel('glatt', '#fff6e6', x + Math.cos(k * 1.3) * g * .42, g * 1.16 - (k % 2) * g * .06, y + Math.sin(k * 1.3) * g * .42, g * .09, g * .05, 4); } });
  else { holz((f, grob) => { fels(f, 0, 0, .34 + saat * .05, '#ffffff'); if (saat > 0 && !grob) fels(f, .4, .16, .16, '#ffffff'); }); }
  wuchsFormen.set(key, w); return w;
}
const ggt = (a: number, b: number): number => b ? ggt(b, a % b) : a;

// ---------------------------------------------------------------- Wo was steht

interface Pflanze { x: number; z: number; art: WuchsArt; g: number; dreh?: number; y?: number; farbe?: string; /** nur in der Nähe der Reiterin, weiter weg steht dafür eine gemalte Reihe */ reihe?: 1 | 2 }
/** Stellen, die frei bleiben müssen: Fundorte, Hufeisen, Anlauf vor Hindernissen. */
const freiStellen = (() => { let l: [number, number, number][] | null = null; return () => l ||= [...Object.values(FUNDORTE).flat().map(f => [f.x, f.z, 1.1] as [number, number, number]), ...HUFEISEN_ORTE.map(([x, z]) => [x, z, .9] as [number, number, number]), ...HUERDEN.filter(h => h.art !== 'graben').flatMap(h => [-2, -1, 0, 1, 2].map(k => [h.x + Math.cos(h.dreh) * k, h.z - Math.sin(h.dreh) * k, h.b / 2 + .3] as [number, number, number]))]; })();
const istFrei = (x: number, z: number, r = 0) => freiStellen().every(([a, b, q]) => Math.abs(a - x) > q + r || Math.abs(b - z) > q + r || Math.hypot(a - x, b - z) > q + r);
/** Liegt der Punkt auf einem Feld, rand dehnt es aus? */
const imAcker = (x: number, z: number, rand: number) => { const c = Math.cos(FELD_DREH), s = Math.sin(FELD_DREH); for (const f of felder()) { const a = x - f.x, b = z - f.z; if (Math.abs(a) < 8 && Math.abs(b) < 8 && Math.abs(a * c + b * s) < f.b / 2 + rand && Math.abs(-a * s + b * c) < f.t / 2 + rand) return true; } return false; };
let bestandListe: Pflanze[] = [], bestandFuer = '';
/** Alles, was im Tal wächst und groß genug ist, um im Weg zu stehen. */
function bestandAlle(s: Spielstand): Pflanze[] {
  const al = s.stufe > 3 || s.projekte.includes('allee'), key = [HOFBREITE, al].join(); if (key === bestandFuer) return bestandListe; bestandFuer = key; const l: Pflanze[] = talBaeume(s), raster = new Map<number, Pflanze[]>(), rk = (x: number, z: number) => (Math.floor(z / 3) + 200) * 1000 + Math.floor(x / 3) + 200, merk = (p: Pflanze) => { const k = rk(p.x, p.z), q = raster.get(k); if (q) q.push(p); else raster.set(k, [p]); };
  const platz = (x: number, z: number, r: number) => { for (const u of [-3, 0, 3]) for (const v of [-3, 0, 3]) for (const p of raster.get(rk(x + u, z + v)) || []) if (Math.hypot(p.x - x, p.z - z) < r) return false; return true; }, dazu = (p: Pflanze) => { l.push(p); merk(p); }; l.forEach(merk);
  // Buchenwald zum Durchreiten, am Rand jünger und dichter
  const [wx, wz] = WALD_ORT; for (let i = 0; i < 330; i++) { const a = i * 2.39996, d = Math.sqrt((i + .5) / 330) * 21, x = wx + Math.cos(a) * d + (rausch(i * 3) - .5) * 1.1, z = wz + Math.sin(a) * d + (rausch(i * 5 + 1) - .5) * 1.1, rand = d > 17.5; if (neuWegAbstand(x, z) < 1.45 || ortAbstand(LICHTUNG_ORT, x, z) < 5.6 || !istFrei(x, z, .5) || Math.abs(z - flussZ(x)) < flussBreit(x) + 2 || !platz(x, z, 1.9)) continue; const q = rausch(i * 7 + 2); dazu({ x, z, art: rand && q < .3 ? 'busch' : rand && q < .42 ? 'birke' : 'buche', g: q < .3 && !rand ? .62 + q * .5 : .84 + rausch(i + 4) * .34 }); }
  // Echte Bäume dort, wo in der Ferne gemalte Reihen stehen
  for (let i = -46; i <= 46; i++) for (let j = -38; j <= 38; j++) { const n = i * 57 + j * 131, x = 20 + (i + (rausch(n) - .5) * .85) * 2.7, z = 2 + (j + (rausch(n + 9) - .5) * .85) * 2.7, wd = waldDichte(x, z), wald = wd > .5; if (!wald && rausch(n + 3) > .05 || hofAbstand(x, z) < (wald ? 16 : 12) || !freiesLand(x, z) || imAcker(x, z, 1) || !istFrei(x, z, .3) || !platz(x, z, 1.7)) continue; const nadel = hoehe(x, z) > 4 || wolken(x * .04, z * .04, 0, 27) > .55, q = rausch(n + 5); if (wald) dazu({ x, z, art: q < .1 ? 'busch' : nadel ? 'fichte' : q < .4 ? 'birke' : q < .5 ? 'fichte' : 'linde', g: .88 + rausch(n + 6) * .42, reihe: 1 }); else dazu({ x, z, art: q < .5 ? 'busch' : q < .7 ? 'birke' : q < .85 ? 'linde' : 'apfel', g: .85 + rausch(n + 6) * .4 }); }
  // Begleiter an Straße und Wegen
  for (const w of WEGE) { let s2 = 3; for (let i = 0; i < w.p.length - 1; i++) { const [ax, az] = w.p[i], [bx, bz] = w.p[i + 1], L = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / L, nz = (bx - ax) / L; for (; s2 < L; s2 += 5 + rausch(ax + s2) * 5) { const t = s2 / L, seite = rausch(s2 * 3 + az) > .5 ? 1 : -1, ab = w.b / 2 + 1.25 + rausch(s2 + bx) * 1.6, x = ax + (bx - ax) * t + nx * ab * seite, z = az + (bz - az) * t + nz * ab * seite, q = rausch(s2 * 7 + bz); if (hofAbstand(x, z) < 6 || dorfAbstand(x, z) < 19 || ortAbstand(WALD_ORT, x, z) < 20 || schlossAbstand(x, z) < 8 || Math.abs(z - flussZ(x)) < flussBreit(x) + .5 || Math.abs(z - STRASSE_Z) < 1.6 || neuWegAbstand(x, z) < 1.2 || wegAbstand(x, z) < 1.8 || imAcker(x, z, .3) || !istFrei(x, z, .3) || !platz(x, z, 1.5) || ortAbstand(WARTE_ORT, x, z) < 7) continue; const nass = Math.abs(z - flussZ(x)) < flussBreit(x) + 3.5; dazu({ x, z, art: nass ? q < .4 ? 'weide' : 'busch' : w.id === 'strasse' ? q < .5 ? 'linde' : q < .75 ? 'apfel' : 'busch' : q < .45 ? 'busch' : q < .7 ? 'birke' : q < .85 ? 'linde' : 'apfel', g: .8 + rausch(s2 + 4) * .4 }); } s2 -= L; } }
  // Weiden am Fluss, in den Auen mehr, auf der Insel eine sehr alte
  for (let i = 0; i < 74; i++) { const x = i < 40 ? 76 + i * .95 : -74 + (i - 40) * 4.4, u = rausch(i * 3 + 2) > .5 ? 1 : -1, z = flussZ(x) + u * (flussBreit(x) + .7 + rausch(i + 6) * 2.2); if (hofAbstand(x, z) < 9 || neuWegAbstand(x, z) < 1.3 || wegAbstand(x, z) < 3 || !istFrei(x, z, .4) || !platz(x, z, 2.1) || BRUECKEN.some(b => Math.abs(x - b.x) < 2.6)) continue; dazu({ x, z, art: rausch(i + 8) < .55 ? 'weide' : 'busch', g: .78 + rausch(i + 9) * .4 }); }
  dazu({ x: INSEL_ORT[0] - .55, z: INSEL_ORT[1] - .75, art: 'weide', g: 1.42 });
  DICKICHT.wald.forEach(([x, z, r], i) => { dazu({ x, z, art: 'dickicht', g: r / .8 * (.92 + rausch(i) * .2) }); });
  for (const [x, z, d] of fernHoefe()) for (let i = 0; i < 6; i++) { const a = d + i * 1.05 + .6, r = 3.8 + rausch(i + x) * 1.3, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (neuWegAbstand(px, pz) > 1.6 && platz(px, pz, 1.6)) dazu({ x: px, z: pz, art: (['linde', 'apfel', 'busch', 'apfel', 'birke', 'busch'] as WuchsArt[])[i], g: .95 }); }
  return bestandListe = l;
}
/** Kleines Grün einer Zelle, erst gewürfelt, wenn die Reiterin in die Nähe kommt. */
function kleinkram(cx: number, cz: number, b: number, voll: number): Pflanze[] {
  const l: Pflanze[] = [], n0 = Math.round(b * b * 1.5 * voll); for (let i = 0; i < n0; i++) { const n = cx * 91.7 + cz * 37.3 + i * 1.91, x = (cx + rausch(n)) * b, z = (cz + rausch(n + 1.3)) * b, q = rausch(n + 2.7), g = .75 + rausch(n + 3.1) * .55, fl = Math.abs(z - flussZ(x)) - flussBreit(x);
    if (hofAbstand(x, z) < 2.5 || Math.abs(z - STRASSE_Z) < 1.05 || wegAbstand(x, z) < 1.1) continue; const weg = neuWegAbstand(x, z);
    if (fl < .75) { if (fl > -1.9 && fl < .5 && Math.abs(x + 3.3) > 2 && !FURTEN.some(([f, r]) => Math.abs(x - f) < r + .8) && !BRUECKEN.some(u => Math.abs(x - u.x) < u.b + .6) && ortAbstand([INSELFURT.x, INSELFURT.z], x, z) > 1.7) { const au = glatt(77, 86, x) * glatt(111, 103, x), band = wolken(x * .22, z * .22 + 5, 0, 9); if (fl > -(.5 + au * 1.3) && q < (au ? .75 : .42) && band > .44 - au * .1 && hoehe(x, z) > -.56) l.push({ x, z, art: 'schilf', g: g * (.8 + au * .35), y: Math.max(hoehe(x, z), FLUSS_Y - .16) }); else if (q > .9) l.push({ x, z, art: 'stein', g: .25 + g * .45 }); } continue; }
    if (weg < 1 || dorfAbstand(x, z) < 17 || schlossAbstand(x, z) < 6.5 || imAcker(x, z, -.1)) continue; const db = ortAbstand(WALD_ORT, x, z), dl = ortAbstand(LICHTUNG_ORT, x, z);
    if (db < 20.5) { const f = wolken(x * .3 + 9, z * .3, 0, 4); if (dl < 3.6) { if (q < .22) l.push({ x, z, art: 'staude', g }); continue; } if (q < .16 + (f > .52 ? .4 : 0) || weg < 2 && q < .3) l.push({ x, z, art: 'farn', g: g * 1.05 }); else if (q > .965) l.push({ x, z, art: 'pilz', g: g * 1.2 }); else if (q > .945) l.push({ x, z, art: 'stein', g: .4 + g * .5 }); continue; }
    if (dl < 7 && q < .3) { l.push({ x, z, art: 'farn', g }); continue; } if (waldDichte(x, z) > .5 && freiesLand(x, z)) { if (q < .2) l.push({ x, z, art: 'farn', g }); else if (q > .985) l.push({ x, z, art: 'pilz', g }); else if (q > .965) l.push({ x, z, art: 'stein', g: .3 + g * .5 }); else if (q > .955 && istFrei(x, z)) l.push({ x, z, art: 'busch', g: g * .6 }); continue; }
    if (q < .05 + (weg < 2.2 || Math.abs(z - STRASSE_Z) < 2.4 ? .13 : 0)) l.push({ x, z, art: 'staude', g }); else if (q > .985) l.push({ x, z, art: 'stein', g: .25 + g * .4 }); } return l;
}

// ---------------------------------------------------------------- Zeichnen

interface Stand3 { x: number; y: number; z: number; g: number; c: number; s: number; rot: number; gruen: number; blau: number; w: number; reihe: 0 | 1 | 2 }
/** Feinheiten, zwischen denen die Eimer liegen. Ein Eimer zeichnet alle Karten bis zu seiner Grenze. */
const EIMER = [2, 1.2, .72, .44, .27, .165, .11];
class Eimer {
  netze: THREE.InstancedMesh[] = []; zahl = 0; mitSchatten = 0; private platz = 0; private ort!: THREE.InstancedBufferAttribute; private far!: THREE.InstancedBufferAttribute; private fein!: THREE.InstancedBufferAttribute;
  constructor(private f: WuchsForm, private laub: LaubArt, private stufe: number, private gruppe: THREE.Group, private spiegel: boolean) {}
  private wachse(n: number) {
    const m = new THREE.InstancedBufferAttribute(new Float32Array(n * 16), 16), c = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3), a = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2); for (const q of [m, c, a]) q.setUsage(THREE.DynamicDrawUsage); if (this.platz) { m.array.set(this.ort.array); c.array.set(this.far.array); a.array.set(this.fein.array); } this.weg(); this.platz = n; this.ort = m; this.far = c; this.fein = a; const kr = this.f.krone, A = EIMER[this.stufe];
    const netz = (g: THREE.BufferGeometry, st: THREE.Material, farbig: boolean) => { const i = new THREE.InstancedMesh(g, st, 1); i.instanceMatrix = m; if (farbig) i.instanceColor = c; i.count = 0; i.frustumCulled = false; i.receiveShadow = true; i.matrixAutoUpdate = false; (i as unknown as { teilt: boolean }).teilt = true; if (this.spiegel) i.layers.enable(1); this.gruppe.add(i); this.netze.push(i); return i; };
    if (kr) { const g = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv', 'color', 'mitte', 'rang']) g.setAttribute(k, kr.g.getAttribute(k)); g.setIndex(kr.g.index); g.setAttribute('iA', a); const alle = kr.fest + Math.min(kr.karten, Math.ceil(kr.n * A)) * 6; g.setDrawRange(0, alle); const i = netz(g, blattStoff(this.laub, true), true), sch = () => g.setDrawRange(...kr.schatten), an = () => g.setDrawRange(0, alle); i.castShadow = true; let voll = 0; i.onBeforeShadow = () => { voll = i.count; i.count = this.mitSchatten; sch(); }; i.onAfterShadow = () => { i.count = voll; an(); }; if (this.spiegel) { i.onBeforeRender = (_r, _s, cam) => { if (cam.layers.mask === 2) sch(); }; i.onAfterRender = an; } }
    for (const s of this.f.staemme) if (s.grob === this.stufe > 2) { const i = netz(s.g, stoff(s.m), !kr); i.castShadow = buehne.guete !== 'niedrig' || !kr; let voll = 0; i.onBeforeShadow = () => { voll = i.count; i.count = this.mitSchatten; }; i.onAfterShadow = () => { i.count = voll; }; }
  }
  /** Pflanzen mit Schatten stehen vorn, das Schattenbild zeichnet nur sie. */
  dazu(p: Stand3, a: number, w: number, schatten: boolean) {
    if (this.zahl >= this.platz) this.wachse(Math.max(16, this.platz * 2)); let i = this.zahl++; const m = this.ort.array as Float32Array, c = this.far.array as Float32Array, f = this.fein.array as Float32Array;
    if (schatten) { const j = this.mitSchatten++; if (j < i) { m.copyWithin(i * 16, j * 16, j * 16 + 16); c.copyWithin(i * 3, j * 3, j * 3 + 3); f.copyWithin(i * 2, j * 2, j * 2 + 2); i = j; } } const o = i * 16, b = Math.max(.02, w);
    m[o] = p.c * b; m[o + 1] = 0; m[o + 2] = -p.s * b; m[o + 3] = 0; m[o + 4] = 0; m[o + 5] = p.g; m[o + 6] = 0; m[o + 7] = 0; m[o + 8] = p.s * b; m[o + 9] = 0; m[o + 10] = p.c * b; m[o + 11] = 0; m[o + 12] = p.x; m[o + 13] = p.y; m[o + 14] = p.z; m[o + 15] = 1; c[i * 3] = p.rot; c[i * 3 + 1] = p.gruen; c[i * 3 + 2] = p.blau; f[i * 2] = a; f[i * 2 + 1] = w;
  }
  ende() { for (const n of this.netze) { n.count = this.zahl; n.visible = this.zahl > 0; } if (this.zahl) for (const a of [this.ort, this.far, this.fein]) { a.clearUpdateRanges(); a.addUpdateRange(0, this.zahl * a.itemSize); a.needsUpdate = true; } }
  weg() { for (const n of this.netze) { this.gruppe.remove(n); n.dispose(); } this.netze = []; }
}
class Bestand {
  gruppe = new THREE.Group(); private zellen = new Map<number, { gross: Stand3[][]; klein: Stand3[][] | null }>(); private eimer = new Map<number, Eimer>(); private r = 0; private da = false; private e = new Float32Array(24); private m = new THREE.Matrix4(); private c = new THREE.Color(); private fok = new THREE.Vector2(); private letzte = ''; private readonly B = 8; private mass: number; private kl: number;
  constructor(liste: Pflanze[], private g: Guete, spiegel: boolean) { this.mass = g === 'hoch' ? 1.7 : g === 'mittel' ? 1 : .32; this.kl = g === 'hoch' ? 1.25 : g === 'mittel' ? 1 : .4; this.spiegel = spiegel; for (const p of liste) { const z = this.zelle(Math.floor(p.x / this.B), Math.floor(p.z / this.B)); this.hinein(z.gross, p); } }
  private spiegel: boolean;
  private zelle(i: number, j: number) { const k = (j + 500) * 1000 + i + 500; let z = this.zellen.get(k); if (!z) { z = { gross: [], klein: null }; this.zellen.set(k, z); } return z; }
  private hinein(l: Stand3[][], p: Pflanze) {
    const W = WUCHS[p.art], a = WUCHS_ARTEN.indexOf(p.art), g = p.g * (.88 + rausch(p.x + p.z * 7) * .26), d = p.dreh ?? rausch(p.x * 5 + p.z) * 6.283, c = this.c.set(ton(p.farbe || W.farbe[JZ3], (rausch(p.x * 9 + p.z * 4) - .5) * W.streu)), nr = a * 4 + Math.floor(rausch(p.x * 3 + p.z) * W.saaten); (l[nr] ||= []).push({ x: p.x, y: p.y ?? hoehe(p.x, p.z), z: p.z, g, c: Math.cos(d) * g, s: Math.sin(d) * g, rot: c.r, gruen: c.g, blau: c.b, w: 1, reihe: p.reihe || 0 });
  }
  /** Sucht heraus, was im Bild steht, und verteilt es nach Abstand auf die Eimer. (x, z) ist der Ort der Reiterin, (sx, sz, sr) der Schattenkreis. */
  stelle(cam: THREE.PerspectiveCamera, x: number, z: number, nah: boolean, dt: number, sx: number, sz: number, sr: number) {
    const R = nah ? this.g === 'niedrig' ? 25 : this.g === 'mittel' ? 33 : 40 : 0, sprung = !this.da || Math.hypot(x - this.fok.x, z - this.fok.y) > 60; this.r = sprung ? R : this.r + klemm(R - this.r, -40 * dt, 40 * dt); this.fok.set(x, z); this.da = true; const r = this.r; REIHEN.wald.value.set(x, z, r - 13, r - 5); REIHEN.hecke.value.set(x, z, r * .5, r * .5 + 5);
    this.m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); const q = this.m.elements, key = q.map(v => v.toFixed(4)).join() + r.toFixed(1) + sx.toFixed(1) + sz.toFixed(1); if (key === this.letzte) return; this.letzte = key;
    // Vier Seitenebenen und die vordere, normiert
    const e = this.e; for (let i = 0; i < 5; i++) { const a = i >> 1, v = i & 1 ? -1 : 1, X = q[3] + v * q[a], Y = q[7] + v * q[4 + a], Z = q[11] + v * q[8 + a], W = q[15] + v * q[12 + a], n = 1 / Math.hypot(X, Y, Z); e[i * 4] = X * n; e[i * 4 + 1] = Y * n; e[i * 4 + 2] = Z * n; e[i * 4 + 3] = W * n; }
    for (const m of this.eimer.values()) { m.zahl = 0; m.mitSchatten = 0; } const cx = cam.position.x, cz = cam.position.z, cy = cam.position.y, B = this.B, weit = 108, i0 = Math.floor((cx - weit) / B), i1 = Math.floor((cx + weit) / B), j0 = Math.floor((cz - weit) / B), j1 = Math.floor((cz + weit) / B); let neu = 2;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const mx = (i + .5) * B, mz = (j + .5) * B, d = Math.hypot(mx - cx, mz - cz); if (d > weit + 6) continue; let drin = true; for (let k = 0; k < 5 && drin; k++) if (e[k * 4] * mx + e[k * 4 + 1] * 2.5 + e[k * 4 + 2] * mz + e[k * 4 + 3] < -13) drin = false; if (!drin) continue;
      const kl = nah || r > 4, z2 = kl && d < 32 ? this.zelle(i, j) : this.zellen.get((j + 500) * 1000 + i + 500); if (!z2) continue; if (kl && d < 32 && !z2.klein && (neu-- > 0 || sprung)) { z2.klein = []; for (const p of kleinkram(i, j, B, this.kl)) this.hinein(z2.klein, p); }
      for (const gross of [true, false]) { const l = gross ? z2.gross : kl && d < 32 ? z2.klein : null; if (!l) continue; for (let a = 0; a < l.length; a++) { const li = l[a]; if (li) this.reihe(li, a, cx, cy, cz, sx, sz, sr, x, z, gross ? 1 : klemm(r / 20, 0, 1)); } }
    }
    for (const m of this.eimer.values()) m.ende();
  }
  private reihe(l: Stand3[], nr: number, cx: number, cy: number, cz: number, sx: number, sz: number, sr: number, fx: number, fz: number, anteil: number) {
    const W = WUCHS[WUCHS_ARTEN[nr >> 2]], e = this.e, weit = W.weit * (this.g === 'niedrig' ? .72 : 1) * anteil, k = W.k * this.mass, max = this.g === 'niedrig' ? .5 : 2, min = this.g === 'hoch' ? Math.max(W.min, .2) : this.g === 'niedrig' ? W.min * .75 : W.min;
    for (const p of l) {
      const dx = p.x - cx, dz = p.z - cz, y = p.y + W.h * p.g * .5, d = Math.hypot(dx, dz, y - cy); let w = d > weit ? 0 : d > weit * .82 ? (weit - d) / (weit * .18) : 1; if (p.reihe) { const df = Math.hypot(p.x - fx, p.z - fz), R = p.reihe === 1 ? this.r : this.r * .5 + 5; w = Math.min(w, klemm((R - df) / 8, 0, 1)); } if (w <= 0) continue;
      const sch = Math.abs(p.x - sx) < sr && Math.abs(p.z - sz) < sr, rad = W.h * p.g * .5 + W.r * p.g + (sch ? 1.2 : 0); let drin = true; for (let n = 0; n < 5; n++) if (e[n * 4] * p.x + e[n * 4 + 1] * y + e[n * 4 + 2] * p.z + e[n * 4 + 3] < -rad) { drin = false; break; } if (!drin) continue;
      const a = klemm(k * p.g / d, min, max); let b = EIMER.length - 1; while (b && EIMER[b] < a) b--; const id = nr * 8 + b; let m = this.eimer.get(id); if (!m) { m = new Eimer(wuchsForm(WUCHS_ARTEN[nr >> 2], nr & 3), JZ3 === 3 && W.laub === 'laub' && WUCHS_ARTEN[nr >> 2] !== 'hecke' ? 'zweig' : W.laub, b, this.gruppe, this.spiegel && W.h > .8); this.eimer.set(id, m); } m.dazu(p, a, w, sch && W.h > .15);
    }
  }
  leeren() { for (const m of this.eimer.values()) m.weg(); this.eimer.clear(); this.gruppe.parent?.remove(this.gruppe); }
}
