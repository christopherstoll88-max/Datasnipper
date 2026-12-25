// Boden des Tals: gemalte Karten sagen, wo Kies, Erde, Pflaster, Laub und Spuren liegen. Der Stoff macht daraus Steine, Kanten und Abdrücke.

/** Rauschen mit denselben Werten wie wolken(), nur merkt es sich die Gitterpunkte. Das Gelände fragt dieselben Stellen tausendfach ab. */
function merkWolken(saat: number, N = 256, V = 96): (x: number, y: number) => number {
  const g = [0, 1, 2].map(() => new Float32Array(N * N).fill(-1)), okt = (x: number, y: number, k: number): number => {
    const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), q = g[k], f = (saat + k) * 13.7;
    if (i < -V || j < -V || i > N - V - 2 || j > N - V - 2) return wolke(x, y, 0, saat + k); const n = (j + V) * N + i + V;
    if (q[n] < 0) q[n] = rausch(i * 1.37 + j * 57.31 + f); if (q[n + 1] < 0) q[n + 1] = rausch((i + 1) * 1.37 + j * 57.31 + f); if (q[n + N] < 0) q[n + N] = rausch(i * 1.37 + (j + 1) * 57.31 + f); if (q[n + N + 1] < 0) q[n + N + 1] = rausch((i + 1) * 1.37 + (j + 1) * 57.31 + f);
    const o = q[n] + (q[n + 1] - q[n]) * a, w = q[n + N] + (q[n + N + 1] - q[n + N]) * a; return o + (w - o) * b; };
  return (x, y) => okt(x, y, 0) * .5 + okt(x * 2, y * 2, 1) * .3 + okt(x * 4, y * 4, 2) * .2;
}
/** Ausschnitt, den die Bodenkarten decken: das Reitgebiet und gut zwanzig Einheiten darüber hinaus. */
const TK = { mx: 20, mz: 2, gx: 232, gz: 172 };
/** Abstand zur Turnierwiese, innen 0. */
const wieseAbstand = (x: number, z: number) => Math.hypot(Math.max(TURNIERWIESE.x0 - x, 0, x - TURNIERWIESE.x1), Math.max(TURNIERWIESE.z0 - z, 0, z - TURNIERWIESE.z1));
/** Turnierwiese und Geländestrecke: Hier baut jeder seine Hindernisse, darum steht in diesem Rechteck nichts, woran man hängen bleibt. r dehnt es aus. */
const reitflaeche = (x: number, z: number, r = 0) => x > GELAENDE.x0 - r && x < GELAENDE.x1 + r && z > GELAENDE.z0 - r && z < GELAENDE.z1 + r;
const waldWolken = merkWolken(2), waldRoh = (x: number, z: number) => waldWolken(x * .06 + 3, z * .06 + 8), waldDichte = (x: number, z: number) => reitflaeche(x, z, 1) ? 0 : waldRoh(x, z);
const hofAbstand = (x: number, z: number) => Math.hypot(Math.max(-1.5 - x, 0, x - HOFBREITE - 1.5), Math.max(-1.5 - z, 0, z - 16.5));
const schlossAbstand = (x: number, z: number) => Math.hypot(x - SCHLOSS_ORT[0], z - SCHLOSS_ORT[2]);
const dorfAbstand = (x: number, z: number) => Math.hypot(x - DORF_ORT[0], z - DORF_ORT[1]);
const FERN_HOEFE: number[][] = [[-16, -33, .5], [97, -27, -.6], [-29, 5, 1.2], [58, 29, 2.6]], fernHoefe = () => FERN_HOEFE;
const MUEHLE: Ort = [30, -37];
/** Abstand zum nächsten Reitweg außer Straße und Allee. Genau bis 3 Einheiten, darüber 99. */
function neuWegAbstand(x: number, z: number): number { if (bettFuer !== HOFBREITE) bettBauen(); let d = 99; for (const q of bettZellen.get(bettKey(x, z)) || []) { if (!q.w) continue; const t = klemm(((x - q.ax) * q.dx + (z - q.az) * q.dz) / q.l2, 0, 1); d = Math.min(d, Math.hypot(x - q.ax - q.dx * t, z - q.az - q.dz * t)); } return d; }
const ortAbstand = (o: Ort, x: number, z: number) => Math.hypot(x - o[0], z - o[1]);
/** Freie Fläche, die niemand sonst braucht: kein Weg, kein Fluss, kein Schloss, kein Dorf, kein Nachbarhof, kein Buchenwald. */
const freiesLand = (x: number, z: number) => Math.abs(z - flussZ(x)) > flussBreit(x) + 1 && ortAbstand(WALD_ORT, x, z) > 21 && ortAbstand(LICHTUNG_ORT, x, z) > 6.5 && ortAbstand(GARTEN_ORT, x, z) > 7 && wegAbstand(x, z) > 2.4 && Math.abs(z - 14.7) > 2.3 && wieseAbstand(x, z) > (x > 14 ? 4.4 : 1.8) && schlossAbstand(x, z) > 11.5 && dorfAbstand(x, z) > 21 && fernHoefe().every(([a, b]) => Math.hypot(x - a, z - b) > 4.8) && Math.hypot(x - MUEHLE[0], z - MUEHLE[1]) > 3 && Math.hypot(x - WARTE_ORT[0], z - WARTE_ORT[1]) > 11 && neuWegAbstand(x, z) > 2 && gleisFrei(x, z);

// ---------------------------------------------------------------- Felder rund um den Hof

interface Feld { x: number; z: number; b: number; t: number; art: number; nr: number }
const FELD_DREH = .2, feldOrt = (u: number, v: number): [number, number] => [WELT_X + u * Math.cos(FELD_DREH) - v * Math.sin(FELD_DREH), 4 + u * Math.sin(FELD_DREH) + v * Math.cos(FELD_DREH)];
/** Je Frucht vier Jahreszeiten: Grundfarbe, Reihenfarbe, Abstand der Reihen, Dichte der Halme. */
const FELD_BILD: [string, string, number, number][][] = [
  [['#7fa83e', '#5f8a30', .55, 150], ['#dcb64c', '#c39a35', .6, 255], ['#c8a765', '#9c7a45', .7, 60], ['#a08a60', '#83704c', .7, 0]],   // Weizen
  [['#e9cf2c', '#c9b428', .7, 255], ['#93a246', '#7b8b38', .7, 200], ['#7d5a3c', '#5f4129', .5, 0], ['#7a5a40', '#5f4430', .5, 0]],       // Raps
  [['#845c3b', '#64432a', .5, 0], ['#5c8a30', '#47701f', .8, 255], ['#b99a5c', '#8a6a3c', .8, 70], ['#7a5a40', '#5f4430', .5, 0]],        // Acker, dann Mais
  [['#8fb84e', '#7da63f', 1.3, 110], ['#9ab550', '#86a240', 1.3, 90], ['#a2a24e', '#8f8f42', 1.3, 90], ['#98a070', '#8a9264', 1.3, 40]],  // Mähwiese in Bahnen
  [['#7a9450', '#6a8444', .8, 120], ['#8672c4', '#5f7a48', .8, 235], ['#8a8a58', '#6f7048', .8, 90], ['#85805f', '#6d6a4c', .8, 30]],     // Lavendel
];
let felderFuer = 0, felderListe: Feld[] = [];
function felder(): Feld[] {
  if (felderFuer === HOFBREITE) return felderListe; felderFuer = HOFBREITE; felderListe = []; const orte: [number, number][] = [];
  for (let j = -30; j <= 30; j++) for (let i = -30; i <= 30; i++) {
    const n = i * 31 + j * 7, B = 8.6 + Math.floor(rausch(j * 5) * 3) * 1.7, T = 6.6, u = i * 2.6 + (j & 1), v = j * 2.4; if (orte.some(([a, b], k) => Math.abs(a - u) < (felderListe[k].b + 1.3 + B) / 2 && Math.abs(b - v) < (felderListe[k].t + 1.3 + T) / 2)) continue; let ok = true;
    for (const a of [-.46, -.2, .1, .46]) for (const b of [-.44, 0, .44]) { const [x, z] = feldOrt(u + a * B, v + b * T), d = hofAbstand(x, z); if (d < 3.6 || d > 62 || Math.abs(x - WELT_X) > 91 || Math.abs(z - 2) > 71 || !freiesLand(x, z) || waldRoh(x, z) > .53) { ok = false; break; } }
    if (!ok || rausch(n + 40) < .1 && hofAbstand(...feldOrt(u, v)) > 9) { if (ok) orte.push([1e4, 1e4]), felderListe.push({ x: 1e4, z: 1e4, b: 0, t: 0, art: 3, nr: 0 }); continue; } const [x, z] = feldOrt(u, v), q = rausch(n + 3); orte.push([u, v]); felderListe.push({ x, z, b: B - 1.3, t: T - 1.3, art: q < .27 ? 0 : q < .46 ? 1 : q < .64 ? 2 : q < .9 ? 3 : 4, nr: n });
  }
  felderListe = felderListe.filter(f => f.x < 1e3);
  return felderListe;
}
/** Rasen der Turnierwiese: helle und dunkle Bahnen, wie der Mäher hin und her fährt, außen herum einmal im Kreis. */
function wieseMalen(g: CanvasRenderingContext2D): void {
  const { x0, x1, z0, z1 } = TURNIERWIESE, G = ['#86b04a', '#84a84a', '#93984c', '#94a070'][JZ3], hell = ton(G, .13), dunkel = ton(G, -.17), R = 1.5, b = (x1 - x0 - 2 * R) / 16; g.fillStyle = hell; g.fillRect(x0 - .4, z0 - .5, x1 - x0 + .8, z1 - z0 + .9); g.fillStyle = ton(G, -.05); g.fillRect(x0 + .55, z0 + .5, x1 - x0 - 1.1, z1 - z0 - 1.05);
  for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? hell : dunkel; g.fillRect(x0 + R + i * b, z0 + R, b, z1 - z0 - 2 * R); } g.fillStyle = 'rgba(244,246,236,.8)'; for (const [x, z, w, t] of [[x0, z0, .1, z1 - z0], [x0, z1 - .1, x1 - x0, .1]]) g.fillRect(x, z, w, t);
}
/** Malt alle Felder mit ihren Reihen. dichte malt statt der Farbe, wie hoch die Halme stehen. */
function felderMalen(g: CanvasRenderingContext2D, dichte = false): void {
  if (!dichte) wieseMalen(g);
  for (const f of felder()) {
    const [grund, reihe, abst, halme] = FELD_BILD[f.art][JZ3]; g.save(); g.translate(f.x, f.z); g.rotate(FELD_DREH); if (dichte) { g.fillStyle = `rgb(${halme},${halme},${halme})`; g.fillRect(-f.b / 2, -f.t / 2, f.b, f.t); g.restore(); continue; }
    g.beginPath(); for (let k = 0; k < 40; k++) { const w = k / 40 * 4, s = Math.floor(w), q = w - s, x = [q - .5, .5, .5 - q, -.5][s] * f.b, z = [-.5, q - .5, .5, .5 - q][s] * f.t, r = 1 + (rausch(f.nr + k) - .5) * .05; if (k) g.lineTo(x * r, z * r); else g.moveTo(x * r, z * r); } g.closePath(); g.clip(); g.fillStyle = grund; g.fillRect(-f.b, -f.t, f.b * 2, f.t * 2);
    g.fillStyle = reihe; for (let z = -f.t / 2, k = 0; z < f.t / 2; z += abst, k++) g.fillRect(-f.b, z, f.b * 2, abst * (f.art === 3 ? .5 : .42)); if (f.art === 0 || f.art === 1) { g.fillStyle = 'rgba(70,60,30,.3)'; for (const z of [-f.t * .2, -f.t * .2 + .5, f.t * .22, f.t * .22 + .5]) g.fillRect(-f.b, z, f.b * 2, .16); }
    for (let k = 0; k < 9; k++) { g.fillStyle = k % 2 ? 'rgba(255,240,190,.12)' : 'rgba(50,60,20,.13)'; g.beginPath(); g.ellipse((rausch(f.nr + k * 3) - .5) * f.b, (rausch(f.nr + k * 5) - .5) * f.t, 1 + rausch(k) * 1.6, .5 + rausch(k + 4) * .8, 0, 0, 7); g.fill(); } g.restore();
  }
}

// ---------------------------------------------------------------- Karten malen

const kladde = document.createElement('canvas');
/** Zeichnet mit weichem Rand: klein malen, geglättet vergrößern. Das kann jeder Browser. */
function weichMalen(g: CanvasRenderingContext2D, rand: number, tu: (g: CanvasRenderingContext2D) => void): void {
  const t = g.getTransform(), k = Math.max(1.5, rand * t.a), W = Math.ceil(g.canvas.width / k), H = Math.ceil(g.canvas.height / k); kladde.width = W; kladde.height = H; const q = kladde.getContext('2d')!; q.setTransform(t.a / k, 0, 0, t.d / k, t.e / k, t.f / k); tu(q);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(kladde, 0, 0, W, H, 0, 0, W * k, H * k); g.restore();
}
interface Bodenplan { bild: THREE.DataTexture; ort: THREE.Vector4 }
/** Vier Graubilder werden zu den vier Kanälen einer Karte. */
function planMalen(ziel: Bodenplan | null, mx: number, mz: number, gx: number, gz: number, px: number, kanaele: ((g: CanvasRenderingContext2D) => void)[]): Bodenplan {
  const W = Math.round(gx * px), H = Math.round(gz * px), d = new Uint8Array(W * H * 4), c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true })!;
  kanaele.forEach((tu, k) => { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.setTransform(W / gx, 0, 0, H / gz, W / 2 - mx * W / gx, H / 2 - mz * H / gz); tu(g); const q = g.getImageData(0, 0, W, H).data; for (let i = 0; i < W * H; i++) d[i * 4 + k] = q[i * 4]; });
  ziel?.bild.dispose(); const t = new THREE.DataTexture(d, W, H); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return { bild: t, ort: new THREE.Vector4(mx, mz, gx, gz) };
}
const LEER_PLAN = (() => { let p: Bodenplan | null = null; return () => { if (!p) { const t = new THREE.DataTexture(new Uint8Array(4), 1, 1); t.needsUpdate = true; p = { bild: t, ort: new THREE.Vector4(0, 0, 1, 1) }; } return p; }; })();
const bodenLinie = (g: CanvasRenderingContext2D, p: [number, number][], b: number, a = 1) => { g.strokeStyle = `rgba(255,255,255,${a})`; g.lineWidth = b; g.lineCap = g.lineJoin = 'round'; g.beginPath(); p.forEach(([x, z], i) => i ? g.lineTo(x, z) : g.moveTo(x, z)); g.stroke(); };
const fleck = (g: CanvasRenderingContext2D, x: number, z: number, r: number, a = 1, r2 = r) => { g.fillStyle = `rgba(255,255,255,${a})`; g.beginPath(); g.ellipse(x, z, r, r2, 0, 0, 7); g.fill(); };
/** Zwei Fahrspuren links und rechts der Mitte, leicht geschwungen. */
function spurPaar(p: [number, number][], ab: number, zitter = .08): [number, number][][] {
  const r: [number, number][][] = [[], []]; for (let i = 0; i < p.length - 1; i++) { const [ax, az] = p[i], [bx, bz] = p[i + 1], l = Math.hypot(bx - ax, bz - az), ox = -(bz - az) / l, oz = (bx - ax) / l; for (let s = 0; s < l; s += .5) for (const k of [0, 1]) { const x = ax + (bx - ax) * s / l, z = az + (bz - az) * s / l, w = (k ? ab : -ab) + (wolke(x * .26 + z * .37, k * 3) - .5) * zitter * 4; // nach dem Ort, damit Hof und Tal dieselbe Rinne malen
      r[k].push([x + ox * w, z + oz * w]); } } return r;
}
const STRASSE: [number, number][] = [[-130, STRASSE_Z], [170, STRASSE_Z]];
const dorfWege = (): Ort[][] => WEGE.filter(w => w.id !== 'strasse').map(w => w.p);
/** Kiesbänke in der Aue und an den Furten: Mitte, halbe Länge und Breite. */
let kiesListe: [number, number, number, number][] | null = null; const kiesbaenke = () => { if (kiesListe) return kiesListe; const l: [number, number, number, number][] = kiesListe = [[-10, flussZ(-10), 1.5, 4.4], [94.2, 2.3, 1.2, 2.6]]; for (let i = 0; i < 9; i++) { const x = 81.5 + i * 3.1 + rausch(i) * 1.4, s = i % 2 ? 1 : -1; if (Math.abs(x - INSEL_ORT[0]) < 4) continue; l.push([x, flussZ(x) + s * (flussBreit(x) - .5 - rausch(i + 4) * .9), 1.7 + rausch(i + 8), .7 + rausch(i + 2) * .4]); } return l; };
/** Stellen, an denen Wald den Boden bedeckt: gemalte Baumreihen in der Ferne, echte Bäume in der Nähe. */
const waldBoden = (x: number, z: number) => waldDichte(x, z) > .5 && hofAbstand(x, z) > 15.5 && freiesLand(x, z);
/** Im Herbst treibt der Wind das Laub zusammen: in Haufen an den Zäunen, in lockeren Streifen an den Wegrändern. Die windabgewandte Seite bekommt mehr. */
function laubSaum(q: CanvasRenderingContext2D): void {
  const saum = (ax: number, az: number, bx: number, bz: number, ab: number, st: number, b: number) => { const l = Math.hypot(bx - ax, bz - az) || 1, tx = (bx - ax) / l, tz = (bz - az) / l; for (let s = 0; s < l; s += .55) for (const k of [-1, 1]) { const x = ax + tx * s, z = az + tz * s, lee = .66 + .34 * Math.sign(k * (-tz * WINDZUG.x + tx * WINDZUG.y)), w = wolke(x * .23 + k * 7, z * .23), h = st * lee * glatt(.33, .56, w); if (h > .06) fleck(q, x - tz * k * (ab + (w - .5) * .3), z + tx * k * (ab + (w - .5) * .3), .5, Math.min(1, h), b * (.6 + w)); } };
  for (const w of WEGE) for (let i = 0; i < w.p.length - 1; i++) saum(w.p[i][0], w.p[i][1], w.p[i + 1][0], w.p[i + 1][1], (w.id === 'strasse' ? 1.34 : w.b) / 2 - .06, 1.5, .3);
  for (const z of [...zaunListe(), ...WIESENZAUN]) { const c = Math.cos(z.dreh) * z.l / 2, s = -Math.sin(z.dreh) * z.l / 2; saum(z.x - c, z.z - s, z.x + c, z.z + s, .16, 1.8, .42); }
}
function talPlan(ziel: Bodenplan | null, baeume: { x: number; z: number; g: number; art: WuchsArt }[], allee: boolean, px: number): Bodenplan {
  const x0 = TK.mx - TK.gx / 2, x1 = x0 + TK.gx, z0 = TK.mz - TK.gz / 2, z1 = z0 + TK.gz, al: [number, number][] = ALLEE, kies = WEGE.filter(w => w.art === 'kies' && w.id !== 'strasse'), erdig = WEGE.filter(w => w.art !== 'kies'), breitW = (w: Weg) => w.b + .1, wald: [number, number, number][] = []; for (let x = x0; x < x1; x += 1.9) for (let z = z0; z < z1; z += 1.9) if (waldBoden(x, z)) wald.push([x + rausch(x + z * 3), z + rausch(x * 5 + z), klemm((waldDichte(x, z) - .5) * 4, .08, .22)]);
  /** Uferband: a und b sind Zuschläge auf die halbe Flussbreite. */
  const ufer = (q: CanvasRenderingContext2D, zu: number, st: number) => { q.fillStyle = `rgba(255,255,255,${st})`; q.beginPath(); for (let x = x0; x <= x1; x += 1) q.lineTo(x, flussZ(x) - flussBreit(x) - zu); for (let x = x1; x >= x0; x -= 1) q.lineTo(x, flussZ(x) + flussBreit(x) + zu); q.fill(); };
  const [wx, wz] = WALD_ORT, buche = (q: CanvasRenderingContext2D, r: number, st: number) => { for (let i = 0; i < 150; i++) { const a = i * 2.4, d = Math.sqrt((i + .5) / 150) * r; fleck(q, wx + Math.cos(a) * d, wz + Math.sin(a) * d, 2.1, st); } };
  return planMalen(ziel, TK.mx, TK.mz, TK.gx, TK.gz, px, [
    g => weichMalen(g, .15, q => { bodenLinie(q, STRASSE, 1.34); bodenLinie(q, al, allee ? 1.25 : 1.05, allee ? 1 : .8); for (const w of kies) bodenLinie(q, w.p, breitW(w), .95); for (const w of erdig) if (w.id !== 'wald' && w.id !== 'steg') bodenLinie(q, w.p, w.b * .8, .4); fleck(q, -7.5, -12.8, 1.5, 1, .8); for (const [x, z, a, b] of kiesbaenke()) { fleck(q, x, z, a, .55, b); fleck(q, x + a * .2, z, a * .7, .6, b * .6); } fleck(q, WARTE_ORT[0], WARTE_ORT[1], 3.6, .62); for (const [x, z] of fernHoefe()) fleck(q, x, z, 2.6, .5); fleck(q, MUEHLE[0], MUEHLE[1], 2, .55); fleck(q, GARTEN_ORT[0], GARTEN_ORT[1], 1.1, .9); for (const p of TURNIERWEGE) bodenLinie(q, p, 1.1, .85); fleck(q, ...RICHTERTURM, 1.05, .8); dorfWegePlan(q, 0); }),
    g => { weichMalen(g, .3, q => dorfWegePlan(q, 1)); weichMalen(g, .45, q => { for (const [x, z, a] of wald) fleck(q, x, z, 1.7, a); buche(q, 19, .8); ufer(q, .1, .4); bodenLinie(q, al, 2, .36); bodenLinie(q, STRASSE, 2.1, .36); for (const w of kies) bodenLinie(q, w.p, w.b + .7, .36); for (const w of erdig) bodenLinie(q, w.p, w.b + .75, .45); for (const b of baeume) fleck(q, b.x, b.z, .62 * b.g, .85); for (const h of HUERDEN) if (h.art === 'stamm' || h.art === 'balken' || h.art === 'hecke') for (const s of [-1, 1]) fleck(q, h.x + Math.cos(h.dreh) * s * 1.1, h.z - Math.sin(h.dreh) * s * 1.1, .8, .42); for (const [x, z] of fernHoefe()) fleck(q, x, z, 3.6, .6); fleck(q, WARTE_ORT[0], WARTE_ORT[1], 4.6, .45); }); weichMalen(g, .16, q => { ufer(q, -.45, 1); for (const w of erdig) bodenLinie(q, w.p, breitW(w), .95); }); for (const h of GRAEBEN) weichMalen(g, .16, q => { for (const [b, a] of [[1.9, .3], [1.25, .85]]) bodenLinie(q, [[h.x - h.s * h.b / 2, h.z - h.c * h.b / 2], [h.x + h.s * h.b / 2, h.z + h.c * h.b / 2]], b, a); }); },
    g => weichMalen(g, .4, q => { for (const b of baeume) if (b.art !== 'fichte') { fleck(q, b.x, b.z, 1.5 * b.g, .55); fleck(q, b.x, b.z, .9 * b.g, .6); } for (const [x, z] of wald) fleck(q, x, z, 1.7, .22); buche(q, 20, .8); dorfWegePlan(q, 2); if (JZ3 === 2) laubSaum(q); }),
    g => weichMalen(g, .11, q => { for (const s of spurPaar(al, .33)) bodenLinie(q, s, .2, .9); for (const s of spurPaar(STRASSE, .33)) bodenLinie(q, s, .22, .95); for (const w of kies) for (const s of spurPaar(w.p, .3)) bodenLinie(q, s, .18, .75); for (const w of erdig) for (const s of spurPaar(w.p, .2, .12)) bodenLinie(q, s, .2, .6); dorfWegePlan(q, 3); }),
  ]);
}
let hofWegeFuer = '', hofWegeListe: [number, number][][] = [];
/** Wege vom Tor zu den Türen. Jeder Weg sucht den kürzesten Anschluss an die schon vorhandenen und geht um Bauten herum. */
function hofWege(s: Spielstand): [number, number][][] {
  const br = breite(s), key = br + s.bauten.map(b => b.art + b.x + ',' + b.y).join(); if (key === hofWegeFuer) return hofWegeListe; hofWegeFuer = key; hofWegeListe = []; const W = br + 2, H = 16, zu = new Uint8Array(W * H), netz = new Uint8Array(W * H), id = (x: number, y: number) => (y + 1) * W + x + 1;
  for (const b of s.bauten) if (b.art === 'weg') netz[id(b.x, b.y)] = 1; else for (let i = 0; i < b.w; i++) for (let j = 0; j < b.h; j++) if (b.y + j < H - 1 && b.x + i <= br) zu[id(b.x + i, b.y + j)] = 1; for (let x = -1; x <= br; x++) zu[id(x, 14)] = 1; for (const x of [6, 7]) { zu[id(x, 13)] = 0; netz[id(x, 13)] = 2; } zu[id(6, 14)] = 0;
  const ziele = s.bauten.filter(b => (HOCH3[b.art] && !BAUTEN[b.art]?.deko || b.art === 'koppel') && b.y + b.h < 14).map(b => ({ b, x: Math.floor(b.x + b.w / 2), y: b.y + b.h })).sort((a, b) => Math.hypot(a.x - 6, a.y - 13) - Math.hypot(b.x - 6, b.y - 13));
  for (const z of ziele) {
    const st = id(z.x, z.y); if (zu[st]) continue; const w = new Float32Array(W * H).fill(1e9), von = new Int32Array(W * H).fill(-1), offen = new Set([st]); w[st] = 0; let ende = -1;
    while (offen.size) { let k = -1, m = 1e9; for (const o of offen) if (w[o] < m) { m = w[o]; k = o; } offen.delete(k); if (netz[k]) { ende = k; break; } const x = k % W, y = Math.floor(k / W); for (const [dx, dy, l] of [[1, 0, 1], [-1, 0, 1], [0, 1, .96], [0, -1, 1.04], [1, 1, 1.42], [-1, 1, 1.42], [1, -1, 1.45], [-1, -1, 1.45]]) { const X = x + dx, Y = y + dy, n = Y * W + X; if (X < 0 || Y < 0 || X >= W || Y >= H || zu[n] || dx && dy && (zu[y * W + X] || zu[Y * W + x])) continue; if (w[k] + l < w[n] - 1e-6) { w[n] = w[k] + l; von[n] = k; offen.add(n); } } }
    if (ende < 0) continue; const p: [number, number][] = []; for (let k = ende; k >= 0; k = von[k]) { netz[k] ||= 1; const X = k % W - 1, Y = Math.floor(k / W) - 1; p.push([X + .5 + (rausch(X * 7 + Y * 3) - .5) * .34, Y + .5 + (rausch(X * 3 + Y * 11) - .5) * .34]); } p.push([z.b.x + z.b.w / 2, z.b.y + z.b.h + .05]); if (p.length < 2) continue;
    let q = p; for (let r = 0; r < 2; r++) { const n: [number, number][] = [q[0]]; for (let i = 0; i < q.length - 1; i++) { const [a, b] = [q[i], q[i + 1]]; n.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); } n.push(q[q.length - 1]); q = n; } hofWegeListe.push(q);
  }
  hofWegeListe.push([[6.65, 14.4], [6.7, 13.4], [6.6, 12.9]]); return hofWegeListe;
}
/** Der Hof: Höfe und Wege je Bau, Trampelpfade vom Tor, Pfützenstellen, Furchen. */
function hofPlan(ziel: Bodenplan | null, s: Spielstand, px: number): Bodenplan {
  const br = breite(s), kiesig = s.stufe > 2, eckig = (q: CanvasRenderingContext2D, x: number, z: number, w: number, t: number, a = 1, r = .16) => { q.fillStyle = `rgba(255,255,255,${a})`; q.beginPath(); q.roundRect(x, z, w, t, r); q.fill(); }, fest = s.bauten.filter(b => !b.arbeit && BELAG[b.art]);
  const wege = hofWege(s);
  return planMalen(ziel, br / 2, 7.5, br + 10, 23, px, [
    g => weichMalen(g, .09, q => { eckig(q, -9, 14.02, br + 18, 1.32); fleck(q, 6.6, 13.75, 1.15, 1, .55); if (kiesig) for (const p of wege) bodenLinie(q, p, .62, 1); for (const b of fest) { const m = BELAG[b.art]![0]; if (m !== 'kies' || b.art === 'feld' || b.art === 'mist') continue; if (b.art === 'weg') eckig(q, b.x - .04, b.y - .04, 1.08, 1.08, 1, .1); else eckig(q, b.x + .06, b.y + .06, b.w - .12, b.h - .12); } }),
    g => { weichMalen(g, .3, q => { for (const b of s.bauten) if (!BAUTEN[b.art]?.deko && b.art !== 'koppel' && b.art !== 'wiese') eckig(q, b.x - .12, b.y + .1, b.w + .24, b.h + .32, .5, .4); for (const p of wege) bodenLinie(q, p, kiesig ? 1 : .72, kiesig ? .4 : .75); fleck(q, 6.6, 13.35, 1.25, .75, .6); }); weichMalen(g, .14, q => { for (const b of s.bauten) { if (b.art === 'koppel') { fleck(q, b.x + b.w - .75, b.y + .55, .75, .85, .5); fleck(q, b.x + b.w / 2, b.y + b.h - .15, .8, .8, .4); bodenLinie(q, [[b.x + .35, b.y + .4], [b.x + .4, b.y + b.h - .4], [b.x + b.w * .4, b.y + b.h - .35]], .34, .45); } if (!b.arbeit && (b.art === 'feld' || b.art === 'mist')) eckig(q, b.x + .06, b.y + .06, b.w - .12, b.h - .12); if (b.arbeit) eckig(q, b.x, b.y, b.w, b.h, .9); if (b.art === 'baum') fleck(q, b.x + .5, b.y + .5, .3, .9); } }); },
    g => weichMalen(g, .07, q => { for (const b of fest) if (BELAG[b.art]![0] === 'pflaster') eckig(q, b.x + .02, b.y + .04, b.w - .04, b.h - .02); }),
    g => { weichMalen(g, .07, q => { for (const w of spurPaar([[-9, 14.67], [br + 9, 14.67]], .33)) bodenLinie(q, w, .2, .95); for (const w of spurPaar([[6.6, 14.4], [6.65, 13.2], [6.9, 11.6]], .3)) bodenLinie(q, w, .17, .7); for (const b of fest) if (b.art === 'feld') for (let i = 0; i < b.w * 5; i++) bodenLinie(q, [[b.x + .14 + i * .2, b.y + .12], [b.x + .14 + i * .2, b.y + b.h - .12]], .07, .8); for (const p of wege) for (const w of spurPaar(p, .17, .04)) bodenLinie(q, w, .12, .5); }); weichMalen(g, .16, q => { for (let i = 0; i < br * .9; i++) { const x = rausch(i * 3.1) * (br + 6) - 3; fleck(q, x, 14.4 + rausch(i * 7) * .6, .25 + rausch(i) * .4, .8, .12 + rausch(i + 4) * .1); } for (const p of wege) { const [x, z] = p[p.length >> 1]; fleck(q, x, z, .34, .75, .2); } fleck(q, 6.2, 13.1, .5, .8, .2); }); },
  ]);
}
/** Felder als Farbbild. Außerhalb der Felder ist es durchsichtig. */
function feldPlan(alt: THREE.Texture | null, px: number): THREE.Texture {
  const c = document.createElement('canvas'); c.width = Math.round(TK.gx * px); c.height = Math.round(TK.gz * px); const g = c.getContext('2d')!; g.setTransform(px, 0, 0, px, c.width / 2 - TK.mx * px, c.height / 2 - TK.mz * px); felderMalen(g); alt?.dispose();
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

// ---------------------------------------------------------------- Der Stoff

interface BodenWerte { tal: Bodenplan; hof: Bodenplan; feld: THREE.Texture | null; kies?: string; erde?: string; laub?: string[]; karg?: boolean }
/** Gras, Erde, Kies, Pflaster und Schnee in einem Stoff. fein schaltet Relief, Laub, Blüten und Pfützen zu, kachel die gleitenden Stufen des Geländes. */
function bodenStoff(w: BodenWerte, fein: boolean, kachel?: Record<string, THREE.IUniform>): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ roughness: .95, vertexColors: true }), lin = (h: string) => new THREE.Color(h);
  const u = { uDetail: { value: textur('gras', 'farbe') }, uKies: { value: textur('kies', 'farbe') }, uPfl: { value: textur('pflaster', 'farbe') }, uHuf: { value: textur('hufe', 'farbe') }, uTal: { value: w.tal.bild }, uTM: { value: w.tal.ort }, uHof: { value: w.hof.bild }, uHM: { value: w.hof.ort }, uFeld: { value: w.feld || LEER_PLAN().bild }, uKF: { value: lin(w.kies || '#cbb488') }, uEF: { value: lin(w.erde || '#7d5c3e') }, uLaub: { value: (w.laub || [['#f6d6e2', '#fdf4f6', '#f0c0d4'], ['#8a7a40', '#a89a50', '#6f7a38'], ['#d9812c', '#c1502a', '#e2b03a'], ['#6a4a30', '#5a4634', '#7a5a3a']][JZ3]).map(lin) }, uStreu: { value: [.3, .12, 1, .16][JZ3] }, uBlum: { value: w.karg ? 0 : 1 }, uBW: { value: kachel ? new THREE.Vector2(...WALD_ORT) : new THREE.Vector2(1e5, 0) }, ...kachel };
  m.userData.werte = u; m.onBeforeCompile = s => {
    Object.assign(s.uniforms, WETTERWERT, { uOb: SPIEGEL.uOb, uUn: SPIEGEL.uUn, uHell: SPIEGEL.uHell, uPf: SPIEGEL.uPf }, u); weltStoff(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;varying vec3 vWN;' + (kachel ? KACHEL_VS.kopf : '')); if (kachel) s.vertexShader = s.vertexShader.replace('#include <color_vertex>', 'vColor=vec4(1.);' + KACHEL_VS.farbe).replace('#include <beginnormal_vertex>', KACHEL_VS.normale).replace('#include <begin_vertex>', KACHEL_VS.ort + 'vWP=transformed;vWN=objectNormal;');
    else s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP=(modelMatrix*vec4(position,1.)).xyz;vWN=normalize(mat3(modelMatrix)*normal);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vWP;varying vec3 vWN;uniform sampler2D uDetail,uKies,uPfl,uHuf,uTal,uHof,uFeld;uniform vec4 uTM,uHM;uniform vec3 uKF,uEF,uLaub[3],uOb,uUn;uniform vec2 uBW;uniform float uSchnee,uNass,uZeit,uHell,uPf,uStreu,uBlum;${FLACH_GLSL}
      float rauh(float v,float n){return smoothstep(.4,.62,v+n*4.4*v*(1.-v));}
      vec4 streu(vec2 p,float dichte,float gr,float bu){vec2 c=floor(p),f=fract(p)-.5;float a=hs2(c),b=hs2(c+17.3),w=hs2(c+5.1)*6.283;if(a>dichte)return vec4(0.);f-=(vec2(hs2(c+3.7),hs2(c+9.2))-.5)*.5;f=vec2(f.x*cos(w)+f.y*sin(w),-f.x*sin(w)+f.y*cos(w));float d=length(f*vec2(1.,2.1-gr))/(.16+.1*b);vec3 k=b<.34?uLaub[0]:b<.67?uLaub[1]:uLaub[2];if(bu>hs2(c+31.7))k=b<.34?vec3(.42,.2,.07):b<.67?vec3(.55,.3,.11):vec3(.27,.13,.06);return vec4(k*(.7+.5*hs2(c+1.9))*(1.-.35*smoothstep(.09,.0,abs(f.y)*3.)),1.-smoothstep(.8,1.05,d));}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec2 w=vWP.xz;float di=length(vViewPosition),steil=smoothstep(.8,.6,vWN.y);vec4 no=texture2D(uWK,w*.31),ng=texture2D(uWK,w*.037+.2);float d1=texture2D(uDetail,w*.42).r,d2=texture2D(uDetail,w.yx*.09+.3).r,nn=no.r*.5+no.g*.5-.42;
      vec2 tu=(w-uTM.xy)/uTM.zw+.5,hu=(w-uHM.xy)/uHM.zw+.5;float ti=${kachel ? 'max(step(abs(tu.x-.5),.497),step(abs(w.y-14.67),2.))' : 'step(abs(tu.x-.5),.497)'}*step(abs(tu.y-.5),.497),hi=smoothstep(.495,.42,abs(hu.x-.5))*step(abs(hu.y-.5),.495);vec4 T=texture2D(uTal,tu)*ti,H=texture2D(uHof,hu)*hi,F=texture2D(uFeld,tu)*ti;
      vec3 c=diffuseColor.rgb*(.5+.72*d1)*(.72+.42*d2);c=mix(c,c*vec3(1.28,1.1,.6),smoothstep(.4,.75,ng.g)*.36);c*=mix(vec3(.72,.8,.7),vec3(1.22,1.16,1.),smoothstep(.12,.72,no.r));c=mix(c,F.rgb*(.55+.5*d1)*(.8+.42*no.r),F.a);
      float hof=max(H.g,T.a),e=rauh(max(T.g,H.g),nn),k=rauh(max(T.r,H.r),nn*1.1),pl=rauh(H.b,nn*.7),kd=texture2D(uKies,w*.714).r,kg=texture2D(uKies,w*.27+.4).r,sp=max(T.a,H.a),rr=smoothstep(.25,.75,sp+nn*.5*sp)*max(e,k),hf=0.,pfu=0.,ho=d1*.012;
      ${fein ? 'hf=texture2D(uHuf,w*.5).r*smoothstep(.25,.6,max(H.g,T.a))*(1.-pl)*smoothstep(30.,12.,di);' : ''}
      vec3 ec=uEF*(.42+.42*d1+.42*kg)*(.78+.45*no.a);ec=mix(ec,ec*vec3(.72,.8,.62),smoothstep(.35,.7,no.g)*.4);ec=mix(ec,vec3(.075,.085,.03)*(.6+.8*d1),smoothstep(.3,.6,T.b)*(1.-H.g)*.6);float bw=${kachel ? 'smoothstep(20.5,16.,distance(w,uBW)+nn*7.)' : '0.'};ec=mix(ec,mix(vec3(.2,.105,.05),vec3(.34,.19,.085),no.r)*(.5+.75*d1),bw*smoothstep(.2,.5,T.b)*(1.-T.a*.7)*.85);vec3 kc=uKF*(.3+.95*kd)*(.84+.32*no.a);
      float gm=k*(1.-rr)*smoothstep(.36,.72,no.r)*step(.01,T.r)*(1.-smoothstep(.0,.4,H.g))*.75;c=mix(c,ec,e);c=mix(c,kc,k*(1.-gm));ho=mix(ho,kg*.006,e);ho=mix(ho,kd*.0095,k);
      if(pl>0.){float pd=texture2D(uPfl,w*.667).r;vec3 pc=vec3(.44,.38,.31)*(.36+.86*pd)*(.86+.3*no.a);pc=mix(pc,vec3(.13,.17,.06),smoothstep(.58,.4,pd)*smoothstep(.34,.72,no.r)*.5);c=mix(c,pc,pl);ho=mix(ho,pd*.016,pl);}
      c*=1.-.36*rr*(1.-pl);c*=1.-.5*hf;ho-=rr*.03+hf*.014;
      ${fein ? `if(di<46.&&steil<.5){float na=smoothstep(46.,24.,di),ld=T.b*mix(uStreu,.95,bw*(1.-T.a*.8))+max(H.g*.05,0.)*uStreu;if(ld>.02){vec4 l=streu(w*7.5,ld*.95,0.,bw),l2=streu(w*11.+4.3,ld*.7,.3,bw);c=mix(c,l2.rgb,l2.a*na);c=mix(c,l.rgb,l.a*na);ho+=(l.a+l2.a)*.008;float hd=smoothstep(.55,.95,ld);if(hd>0.){vec4 l3=streu(w*8.7+9.1,.96,.2,bw),l4=streu(w*9.6+2.7,.96,0.,bw);c=mix(c,mix(uLaub[1],uLaub[0],.4)*(.35+.4*d1),hd*.75*na);c=mix(c,l3.rgb,l3.a*na*hd);c=mix(c,l4.rgb,l4.a*na*hd);ho+=hd*(.02+l3.a*.008+l4.a*.012);}}
       float gr=(1.-e)*(1.-k)*(1.-pl)*(1.-F.a)*(1.-uSchnee);float bl=smoothstep(.5,.72,ng.r+no.a*.2)*gr*${JZ3 < 2 ? '.22' : '.03'}*uBlum;if(bl>.003){vec2 bz=floor(w*8.),bf=fract(w*8.)-.5-(vec2(hs2(bz+2.),hs2(bz+6.))-.5)*.5;float bh=hs2(bz);if(bh<bl){float bd=length(bf);c=mix(c,bh<bl*.22?vec3(.9,.66,.05):vec3(.88,.88,.82),smoothstep(.17,.12,bd)*na);c=mix(c,vec3(.85,.55,.04),smoothstep(.07,.04,bd)*na);}}}
       pfu=smoothstep(.62,.7,sp*.6+(no.r-.5)*.5+(ng.g-.35)*.35+uPf*.12)*step(.4,sp)*max(e,k)*(1.-pl)*min(1.,uPf*1.4);` : ''}
      float ufer=smoothstep(-.02,-.22,vWP.y);c*=1.-.42*ufer;c=mix(c,vec3(.035,.07,.05),smoothstep(-.3,-.75,vWP.y)*.85);c=mix(c,vec3(.23,.2,.15)*(.5+.7*d1)*(.7+.5*kd),steil*.8*smoothstep(${kachel ? '.7,.1' : '1.1,.2'},vWP.y));c*=1.-uNass*.3;
      c=mix(c,mix(vec3(.05,.045,.036),vec3(.42,.52,.6),uSchnee),pfu);
      float trit=clamp(max(rr*1.05,max(k*.42,e*smoothstep(.3,.8,hof)*.62)),0.,1.),sn=uSchnee*(1.-steil*.9)*smoothstep(1.15,.35,trit+nn*.6*trit)*(1.-smoothstep(-.12,-.27,vWP.y));vec3 sc=vec3(.86,.9,.95)*(.84+.2*d1)*(.93+.12*no.r);sc=mix(sc,vec3(.6,.69,.83),clamp(hf*.75+rr*.4+trit*.18,0.,1.));sc=mix(sc,c,F.a*.1);c=mix(c,sc,sn*(1.-pfu)*.96);diffuseColor.rgb=c;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(mix(roughness,.5,max(uNass*.75,ufer*.8)*(1.-uSchnee)),.05,pfu);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${fein ? 'ho*=(1.-pfu)*smoothstep(30.,7.,di)*(1.-uSchnee*.45);{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float fd=dot(sx,r1);vec3 gd=sign(fd)*(dFdx(ho)*r1+dFdy(ho)*r2)/max(abs(fd),1e-9);gd*=min(1.,.55/max(length(gd),1e-5));normal=normalize(normal-gd);}' : ''}`)
      .replace('#include <emissivemap_fragment>', fein ? '#include <emissivemap_fragment>\nif(pfu>0.){vec3 vd=normalize(cameraPosition-vWP);float fr=.06+.94*pow(1.-clamp(vd.y,0.,1.),4.);vec3 ps=mix(uUn,uOb,.55*clamp(vd.y/.62,0.,1.));ps=mix(vec3(dot(ps,vec3(.3,.5,.2))),ps,.62);if(uNass>.4&&di<16.){float ri=0.;for(int i=0;i<2;i++){vec2 rq=vWP.xz*(3.4+1.7*float(i))+float(i)*5.3,rc=floor(rq);float rt=uZeit*(1.1+.3*hs2(rc+3.))+hs2(rc)*7.,rs=fract(rt),rd=length(fract(rq)-.3-.4*vec2(hs2(rc+floor(rt)),hs2(rc+floor(rt)*1.7+4.)))-rs*.42;ri+=smoothstep(.075,.0,abs(rd))*(1.-rs)*sign(rd+.015);}ps*=1.+ri*uNass*.75*smoothstep(16.,8.,di);}totalEmissiveRadiance+=ps*uHell*(fr+.2)*pfu*(1.-uSchnee*.5);}' : '#include <emissivemap_fragment>');
  };
  m.customProgramCacheKey = () => 'tal' + fein + (JZ3 < 2) + !!kachel; return m;
}
