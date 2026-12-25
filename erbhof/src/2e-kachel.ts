// Gelände in Kacheln: rund um den Blickpunkt fein, nach außen gröber. Zwischen zwei Stufen wandern die Punkte weich ineinander, daher gibt es weder Löcher noch Sprünge.

/** Jede Kachel hat 16 × 16 Maschen. Stufe 0 misst .35 je Masche, jede weitere das Doppelte. */
const KACHEL_N = 16, KACHEL_M = .35, KACHEL_STUFEN = 5, WURZELN = 5, WURZEL_B = KACHEL_M * KACHEL_N * 16, LAND_X0 = 20 - WURZEL_B * WURZELN / 2, LAND_Z0 = 2 - WURZEL_B * WURZELN / 2;
interface Kachel { l: number; i: number; j: number; netz: THREE.Mesh | null; spiegel: THREE.Mesh | null; y0: number; y1: number; zuletzt: number }
interface KachelBau { k: Kachel; zeile: number; h: Float32Array }
/** Bis zu diesem Abstand gilt Stufe l. Die Abstände müssen je Stufe um mehr als eine Kacheldiagonale wachsen. */
const reichweiten = (g: Guete, nah: boolean): number[] => nah ? g === 'niedrig' ? [4.5, 21, 53, 117] : g === 'mittel' ? [7, 25, 60, 126] : [13, 33, 70, 140] : g === 'niedrig' ? [0, 0, 15, 66] : g === 'mittel' ? [0, 24, 54, 116] : [15, 46, 84, 150];
const kachelRaster = (() => { let g: THREE.BufferAttribute | null = null; return () => { if (g) return g; const n = KACHEL_N, i: number[] = []; for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) { const o = b * (n + 1) + a; i.push(o, o + n + 1, o + 1, o + 1, o + n + 1, o + n + 2); } for (let b = 0; b < n; b += 2) for (let a = 0; a < n; a += 2) { const o = b * (n + 1) + a, u = o + 2 * n + 2; i.push(o, u, o + 2, o + 2, u, u + 2); } return g = new THREE.BufferAttribute(new Uint16Array(i), 1); }; })();
/** Das volle Raster steht vorn, dahinter das halbe für das Spiegelbild. */
const RASTER_VOLL = KACHEL_N * KACHEL_N * 6;
/** Bodenfarbe an einer Stelle, sRGB von 0 bis 255. Dieselbe wie landFarbe(). */
function landFarbe3(x: number, z: number, aus: number[]): void { const f = (grasWolken(x * .22, z * .22) - .5) * .34, n = parseInt(JZ_GRAS[JZ3].slice(1), 16); for (let k = 0; k < 3; k++) { const v = n >> 16 - k * 8 & 255; aus[k] = f < 0 ? v * (1 + f) : v + (255 - v) * f; } }

/** Welches Land die Kacheln decken: Ecke, Zahl der größten Kacheln und der Stoff dafür. */
interface Landstrich { x0: number; z0: number; wx: number; wz: number; stoff: (karten: BodenWerte, fein: boolean, kachel: Record<string, THREE.IUniform>) => THREE.MeshStandardMaterial }
const TALLAND: Landstrich = { x0: LAND_X0, z0: LAND_Z0, wx: WURZELN, wz: WURZELN, stoff: (k, f, u) => bodenStoff(k, f, u) };
class Gelaende {
  gruppe = new THREE.Group(); private alle = new Map<number, Kachel>(); private offen: { k: Kachel; d: number }[] = []; private bau: KachelBau | null = null; private takt = 0; private r: number[]; private stoffe: THREE.MeshStandardMaterial[][]; private u: { uFok: { value: THREE.Vector2 }; uMo: { value: THREE.Vector3 }[] }; private da = false; private min = 0;
  constructor(private q: GueteMass, private g: Guete, karten: BodenWerte, private L: Landstrich = TALLAND) {
    this.u = { uFok: { value: new THREE.Vector2(1e6, 0) }, uMo: Array.from({ length: KACHEL_STUFEN }, () => ({ value: new THREE.Vector3(1e9, 0, 0) })) }; this.r = reichweiten(g, false);
    this.stoffe = [q.fein > 0, ...(q.spiegel ? [false] : [])].map(fein => Array.from({ length: KACHEL_STUFEN }, (_, l) => L.stoff(karten, fein, { uFok: this.u.uFok, uMo: this.u.uMo[l] })));
  }
  /** Neue Bodenkarten einsetzen, ohne die Netze anzufassen. */
  karten(w: BodenWerte) { for (const m of this.stoffe.flat()) { const u = m.userData.werte; u.uTal.value = w.tal.bild; u.uTM.value = w.tal.ort; u.uHof.value = w.hof.bild; u.uHM.value = w.hof.ort; u.uFeld.value = w.feld; } }
  private hol(l: number, i: number, j: number): Kachel { const n = l * 4e6 + (j + 1000) * 2000 + i + 1000; let k = this.alle.get(n); if (!k) { k = { l, i, j, netz: null, spiegel: null, y0: 0, y1: 0, zuletzt: 0 }; this.alle.set(n, k); } return k; }
  private abstand(l: number, i: number, j: number, x: number, z: number): number { const b = KACHEL_M * KACHEL_N * 2 ** l, x0 = this.L.x0 + i * b, z0 = this.L.z0 + j * b; return Math.hypot(Math.max(x0 - x, 0, x - x0 - b), Math.max(z0 - z, 0, z - z0 - b)); }
  /** Stellt alles auf den Blickpunkt ein. ms begrenzt die Arbeit an neuen Kacheln, 0 rechnet alles sofort fertig. */
  stelle(x: number, z: number, nah: boolean, ms: number, dt = .016) {
    const t0 = performance.now(), f = this.u.uFok.value, dx = x - f.x, dz = z - f.y, d = Math.hypot(dx, dz), sofort = !this.da || d > 60; this.takt++;
    // Der feine Kreis folgt zügig, aber nie sprunghaft. Auch der Wechsel zwischen Hofblick und Reiten geht über in eine Sekunde.
    if (sofort) f.set(x, z); else { const w = Math.min(1, 30 * dt / Math.max(d, 1e-6)); f.set(f.x + dx * w, f.y + dz * w); }
    const R = reichweiten(this.g, nah); this.r = this.r.map((v, l) => sofort ? R[l] : v + klemm(R[l] - v, -30 * dt, 30 * dt)); this.min = this.r.findIndex(v => v > .5);
    this.r.forEach((e, l) => { const b = l ? this.r[l - 1] + KACHEL_M * KACHEL_N * 2 ** l * 1.4143 : e * .5, a = Math.min(b, e - 1.5); this.u.uMo[l].value.set(a, 1 / Math.max(.5, e - a), KACHEL_M * 2 ** l); });
    this.offen.length = 0; const wz: [Kachel, number][] = []; for (let j = 0; j < this.L.wz; j++) for (let i = 0; i < this.L.wx; i++) wz.push([this.hol(4, i, j), this.abstand(4, i, j, f.x, f.y)]);
    const waehle = () => { for (const k of this.alle.values()) { if (k.netz) k.netz.visible = false; if (k.spiegel) k.spiegel.visible = false; } this.offen.length = 0; for (const [k] of wz) this.zeig(k, f.x, f.y); };
    waehle(); if (sofort || ms <= 0) { let n = 0; while (this.offen.length && n++ < 9) { for (const o of this.offen.slice()) if (!o.k.netz) this.baue(o.k, 1e9); waehle(); } this.da = true; }
    else { this.offen.sort((a, b) => a.d - b.d); const ende = t0 + ms; if (this.bau) this.weiter(ende); for (const o of this.offen) { if (performance.now() >= ende) break; if (!o.k.netz && this.bau?.k !== o.k) this.baue(o.k, ende); } }
    if (this.takt % 240 === 0 && this.alle.size > 260) for (const [n, k] of this.alle) if (k.l < 4 && this.takt - k.zuletzt > 400) { this.weg(k); this.alle.delete(n); }
  }
  /** Zeigt eine Kachel oder ihre vier Kinder. Was gleich gebraucht wird, kommt schon jetzt auf die Liste. */
  private zeig(k: Kachel, x: number, z: number) {
    const d = this.abstand(k.l, k.i, k.j, x, z), fein = k.l > this.min && d < this.r[k.l - 1], bald = k.l > this.min && d < this.r[k.l - 1] + 9; k.zuletzt = this.takt; let ki: Kachel[] | null = null;
    if (bald) { ki = []; for (const b of [0, 1]) for (const a of [0, 1]) ki.push(this.hol(k.l - 1, k.i * 2 + a, k.j * 2 + b)); for (const c of ki) { c.zuletzt = this.takt; if (!c.netz) this.offen.push({ k: c, d: d + (fein ? 0 : 30) }); } }
    if (fein && ki!.every(c => c.netz)) { for (const c of ki!) this.zeig(c, x, z); if (!k.netz && d > this.r[k.l - 1] - 4) this.offen.push({ k, d: d + 20 }); return; }
    if (k.netz) { k.netz.visible = true; if (k.spiegel) k.spiegel.visible = true; } else { this.offen.push({ k, d: d - 20 }); ki ||= [0, 1, 2, 3].map(n => this.hol(Math.max(0, k.l - 1), k.i * 2 + (n & 1), k.j * 2 + (n >> 1))); if (k.l > this.min && ki.every(c => c.netz)) for (const c of ki) this.zeig(c, x, z); }
  }
  private baue(k: Kachel, ende: number) { this.bau = { k, zeile: 0, h: new Float32Array((KACHEL_N + 5) ** 2) }; this.weiter(ende); }
  /** Rechnet zeilenweise weiter, bis die Zeit um ist. */
  private weiter(ende: number) {
    const b = this.bau!, { k, h } = b, N = KACHEL_N, W = N + 5, e = KACHEL_M * 2 ** k.l, x0 = this.L.x0 + k.i * e * N, z0 = this.L.z0 + k.j * e * N;
    for (; b.zeile < W; b.zeile++) { if (performance.now() >= ende) return; for (let i = 0; i < W; i++) h[b.zeile * W + i] = hoehe(x0 + (i - 2) * e, z0 + (b.zeile - 2) * e); }
    // Je Punkt: Höhe und Neigung hier und am nächstgröberen Punkt, zu dem er wandert
    const n = (N + 1) ** 2, p = new Float32Array(n * 3), yg = new Float32Array(n), na = new Int8Array(n * 4), fa = new Uint8Array(n * 4), fb = new Uint8Array(n * 4), H = (i: number, j: number) => h[(j + 2) * W + i + 2], c = [0, 0, 0]; let y0 = 1e9, y1 = -1e9;
    const nei = (i: number, j: number, s: number, o: number, q: number) => { const nx = (H(i - s, j) - H(i + s, j)) / (2 * s * e), nz = (H(i, j - s) - H(i, j + s)) / (2 * s * e), l = 127 / Math.hypot(nx, 1, nz); na[q + o] = Math.round(nx * l); na[q + o + 1] = Math.round(nz * l); };
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const o = j * (N + 1) + i, y = H(i, j); p[o * 3] = x0 + i * e; p[o * 3 + 1] = y; p[o * 3 + 2] = z0 + j * e; if (y < y0) y0 = y; if (y > y1) y1 = y; landFarbe3(x0 + i * e, z0 + j * e, c); for (let q = 0; q < 3; q++) fa[o * 4 + q] = c[q]; nei(i, j, 1, 0, o * 4); }
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const o = j * (N + 1) + i, I = i & ~1, J = j & ~1, g = J * (N + 1) + I; yg[o] = H(I, J); nei(I, J, 2, 2, o * 4); for (let q = 0; q < 3; q++) fb[o * 4 + q] = fa[g * 4 + q]; fa[o * 4 + 3] = i & 1 ? 255 : 0; fb[o * 4 + 3] = j & 1 ? 255 : 0; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('yg', new THREE.BufferAttribute(yg, 1)); g.setAttribute('na', new THREE.BufferAttribute(na, 4, true)); g.setAttribute('fa', new THREE.BufferAttribute(fa, 4, true)); g.setAttribute('fb', new THREE.BufferAttribute(fb, 4, true)); g.setIndex(kachelRaster()); g.setDrawRange(0, RASTER_VOLL);
    const s = e * N, m = new THREE.Vector3(x0 + s / 2, (y0 + y1) / 2, z0 + s / 2); g.boundingSphere = new THREE.Sphere(m, Math.hypot(s / 2 + e, s / 2 + e, (y1 - y0) / 2 + .1)); g.boundingBox = new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x0 + s, y1, z0 + s)); k.y0 = y0; k.y1 = y1;
    const mach = (stoff: THREE.Material, sp: boolean) => { const q = new THREE.Mesh(g, stoff); q.receiveShadow = true; q.renderOrder = 20; q.name = 'boden'; q.matrixAutoUpdate = false; q.visible = false; if (sp) { q.layers.set(1); q.onBeforeRender = () => g.setDrawRange(RASTER_VOLL, RASTER_VOLL / 4); q.onAfterRender = () => g.setDrawRange(0, RASTER_VOLL); } (q as unknown as { teilt: boolean }).teilt = true; this.gruppe.add(q); return q; }; k.netz = mach(this.stoffe[0][k.l], false); if (this.stoffe[1]) k.spiegel = mach(this.stoffe[1][k.l], true); this.bau = null;
  }
  private weg(k: Kachel) { if (k.netz) { k.netz.geometry.dispose(); this.gruppe.remove(k.netz); } if (k.spiegel) this.gruppe.remove(k.spiegel); k.netz = k.spiegel = null; }
  leeren() { for (const k of this.alle.values()) this.weg(k); this.alle.clear(); for (const m of this.stoffe.flat()) m.dispose(); this.gruppe.parent?.remove(this.gruppe); }
  get stand() { let n = 0, v = 0; for (const k of this.alle.values()) { if (k.netz) n++; if (k.netz?.visible) v++; } return { gebaut: n, zu_sehen: v, offen: this.offen.length }; }
}
/** GLSL für den Übergang zwischen zwei Stufen. uMo: Anfang, 1/Länge, Masche. */
const KACHEL_VS = { kopf: 'attribute float yg;attribute vec4 na,fa,fb;uniform vec2 uFok;uniform vec3 uMo;', farbe: 'float mk=clamp((distance(position.xz,uFok)-uMo.x)*uMo.y,0.,1.);vec3 fk=mix(fa.rgb,fb.rgb,mk);vColor.rgb=fk*(fk*(fk*.305306+.682171)+.0125229);', normale: 'vec2 nk=mix(na.xy,na.zw,mk);vec3 objectNormal=vec3(nk.x,sqrt(max(0.,1.-dot(nk,nk))),nk.y);', ort: 'vec3 transformed=vec3(position.x-fa.w*uMo.z*mk,mix(position.y,yg,mk),position.z-fb.w*uMo.z*mk);' };
