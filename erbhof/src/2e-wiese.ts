// Wiese als Teppich: Halme und Blumen wandern mit der Kamera und lesen Höhe, Farbe und Dichte aus einer Karte des Tals.

/** Was ein Teppich über seinen Boden wissen muss: Mitte und Größe der Karte, Farbe mit Dichte, Höhe mit Neigung. */
interface TeppichKarte { mx: number; mz: number; gx: number; gz: number; farbe: THREE.DataTexture; hoehen: THREE.DataTexture }
/** Karte für eine Reitstrecke, einmal gerechnet. */
function streckenKarte(x0: number, x1: number, z0: number, z1: number, boden: (x: number, z: number) => V3, dichte: (x: number, z: number) => number, h: (x: number, z: number) => number): TeppichKarte {
  const A = 512, B = 192, H = THREE.DataUtils.toHalfFloat, f = new Uint8Array(A * B * 4), k = new Uint16Array(A * B * 4), X = (i: number) => x0 + (i + .5) / A * (x1 - x0), Z = (j: number) => z0 + (j + .5) / B * (z1 - z0);
  for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) { const x = X(i), z = Z(j), q = (j * A + i) * 4, c = boden(x, z), y = h(x, z); for (let n = 0; n < 3; n++) f[q + n] = klemm(c[n] <= .0031308 ? c[n] * 12.92 : 1.055 * c[n] ** (1 / 2.4) - .055, 0, 1) * 255; f[q + 3] = klemm(dichte(x, z), 0, 1) * 255; k[q] = H(y); k[q + 1] = H((y - h(x + .4, z)) / .4); k[q + 2] = H((y - h(x, z + .4)) / .4); k[q + 3] = H(1); }
  const farbe = new THREE.DataTexture(f, A, B), hoehen = new THREE.DataTexture(k, A, B, THREE.RGBAFormat, THREE.HalfFloatType); farbe.colorSpace = THREE.SRGBColorSpace; for (const t of [farbe, hoehen]) { t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; } return { mx: (x0 + x1) / 2, mz: (z0 + z1) / 2, gx: x1 - x0, gz: z1 - z0, farbe, hoehen };
}
/** Nimmt der Wiese alles weg, was im Tal frei bleibt: Straße, Wege, Fluss, Kies, Dorf, Schloss, fremde Höfe. Unter den Buchen steht sie dünn. */
function* talFreiTeile(g: CanvasRenderingContext2D): Generator<void> { g.save(); dorfKahl(g); g.restore(); g.getImageData(0, 0, 1, 1); yield;
  const S = 'rgba(0,0,0,', kreis = (q: CanvasRenderingContext2D, [x, z]: Ort, rx: number, rz = rx) => { q.beginPath(); q.ellipse(x, z, rx, rz, 0, 0, 7); q.fill(); }, zieh = (q: CanvasRenderingContext2D, p: Ort[], b: number, a = 1) => { q.strokeStyle = S + a + ')'; q.lineWidth = b; q.lineCap = q.lineJoin = 'round'; q.beginPath(); p.forEach(([x, z], i) => i ? q.lineTo(x, z) : q.moveTo(x, z)); q.stroke(); };
  weichMalen(g, .5, q => { q.fillStyle = S + '.8)'; kreis(q, WALD_ORT, 19.5); q.fillStyle = S + '.6)'; kreis(q, DORF_ORT, 14); q.fillStyle = S + '.55)'; kreis(q, WARTE_ORT, 3.9); for (const [x, z] of fernHoefe()) kreis(q, [x, z], 3); });
  g.fillStyle = S + '.86)'; g.fillRect(TURNIERWIESE.x0, TURNIERWIESE.z0 - .4, TURNIERWIESE.x1 - TURNIERWIESE.x0 + .4, TURNIERWIESE.z1 - TURNIERWIESE.z0 + .4);
  g.getImageData(0, 0, 1, 1); yield; weichMalen(g, .2, q => { q.fillStyle = '#000'; q.fillRect(-300, STRASSE_Z - .72, 600, 1.5); zieh(q, ALLEE, 1.6); q.beginPath(); for (let x = -140; x <= 190; x += 1) q.lineTo(x, flussZ(x) - flussBreit(x) + .62); for (let x = 190; x >= -140; x -= 1) q.lineTo(x, flussZ(x) + flussBreit(x) - .62); q.fill(); for (const w of WEGE) if (w.id !== 'strasse') zieh(q, w.p, w.b * 1.2); kreis(q, [SCHLOSS_ORT[0], SCHLOSS_ORT[2] + .8], 5.5, 4.6); for (const [x, z, a, b] of kiesbaenke()) kreis(q, [x, z], a * .9, b * .8); for (const p of TURNIERWEGE) zieh(q, p, 1.1); q.fillStyle = '#000'; q.fillRect(TRIBUENE[0] - 1.15, TRIBUENE[1] - 2.95, 2.3, 5.9); kreis(q, RICHTERTURM, 1); });
}
/** Alles auf einmal, für die Karte am Hof. */
function talFrei(g: CanvasRenderingContext2D): void { for (const _ of talFreiTeile(g)) void _; }
/** Karte des ganzen Reitgebiets für den Teppich. Sie entsteht in Häppchen, solange die Spielerin noch auf dem Hof ist. */
class WeiteKarte implements TeppichKarte {
  mx = 20; mz = 2; gx = 240; gz = 184; farbe: THREE.DataTexture; hoehen: THREE.DataTexture; fertig = false; private A: number; private B: number; private C: number; private D: number;
  constructor(grob: boolean) {
    [this.A, this.B, this.C, this.D] = grob ? [640, 480, 320, 240] : [1024, 768, 480, 368]; this.farbe = new THREE.DataTexture(new Uint8Array(this.A * this.B * 4), this.A, this.B); this.farbe.colorSpace = THREE.SRGBColorSpace; this.hoehen = new THREE.DataTexture(new Uint16Array(this.C * this.D * 4), this.C, this.D, THREE.RGBAFormat, THREE.HalfFloatType); for (const t of [this.farbe, this.hoehen]) t.magFilter = t.minFilter = THREE.LinearFilter;
  }
  *rechne(): Generator<void> {
    this.fertig = false; const { A, B, C, D, mx, mz, gx, gz } = this, H = THREE.DataUtils.toHalfFloat, h = new Float32Array(C * D), d = this.hoehen.image.data as Uint16Array, ex = gx / C, ez = gz / D, X = (i: number, n: number) => mx + ((i + .5) / n - .5) * gx, Z = (j: number, n: number) => mz + ((j + .5) / n - .5) * gz;
    for (let j = 0; j < D; j++) { for (let i = 0; i < C; i++) { h[j * C + i] = hoehe(X(i, C), Z(j, D)); if (i % 60 === 59) yield; } }
    for (let j = 0; j < D; j++) { for (let i = 0; i < C; i++) { const k = j * C + i, a = i ? k - 1 : k, b = i < C - 1 ? k + 1 : k, e = j ? k - C : k, f = j < D - 1 ? k + C : k; d[k * 4] = H(h[k]); d[k * 4 + 1] = H((h[a] - h[b]) / (2 * ex)); d[k * 4 + 2] = H((h[e] - h[f]) / (2 * ez)); d[k * 4 + 3] = H(1); } if (j % 4 === 3) yield; }
    const c = document.createElement('canvas'); c.width = A; c.height = B; const g = c.getContext('2d', { willReadFrequently: true })!, kx = A / gx, kz = B / gz, stelle = () => g.setTransform(kx, 0, 0, kz, A / 2 - mx * kx, B / 2 - mz * kz), aus = this.farbe.image.data as Uint8Array, T = 32;
    g.fillStyle = '#fff'; g.fillRect(0, 0, A, B); stelle(); felderMalen(g, true); yield; yield* talFreiTeile(g); yield; for (let y = 0; y < B; y += T) { const q = g.getImageData(0, y, A, T).data; for (let i = 0; i < A * T; i++) aus[(y * A + i) * 4 + 3] = q[i * 4]; yield; }
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, A, B); stelle(); felderMalen(g); g.getImageData(0, 0, 1, 1); yield; const M = A >> 3, N = (B >> 3) + 1, fz = new Uint8Array(M * N * 3), f = [0, 0, 0]; for (let j = 0; j < N; j++) { for (let i = 0; i < M; i++) { landFarbe3(mx + ((i * 8 + .5) / A - .5) * gx, mz + ((j * 8 + .5) / B - .5) * gz, f); fz.set(f, (j * M + i) * 3); } yield; }
    for (let y = 0; y < B; y += T) { const q = g.getImageData(0, y, A, T).data; for (let j = 0; j < T; j++) { const v = (y + j) / 8, b = Math.floor(v), w = v - b; for (let i = 0; i < A; i++) { const o = (j * A + i) * 4, z = ((y + j) * A + i) * 4, u = i / 8, a = Math.min(M - 2, Math.floor(u)), s = Math.min(1, u - a), n = (b * M + a) * 3, k = q[o + 3] / 255; for (let e = 0; e < 3; e++) aus[z + e] = ((fz[n + e] * (1 - s) + fz[n + 3 + e] * s) * (1 - w) + (fz[n + M * 3 + e] * (1 - s) + fz[n + M * 3 + 3 + e] * s) * w) * (1 - k) + q[o + e] * k; } if (j % 4 === 3) yield; } }
    this.hoehen.needsUpdate = true; yield; this.farbe.needsUpdate = true; this.fertig = true;
  }
  weg(): void { this.farbe.dispose(); this.hoehen.dispose(); }
}
/** Karte des Tals: Bodenfarbe und Dichte der Wiese in einem Bild, Höhe und Neigung im zweiten. */
class LandKarte implements TeppichKarte {
  readonly G = 104; readonly gx = 104; readonly gz = 104; farbe: THREE.DataTexture; hoehen: THREE.DataTexture; mx = 0; mz = 2; private A = 512; private B = 208; private c = document.createElement('canvas');
  constructor() {
    this.farbe = new THREE.DataTexture(new Uint8Array(this.A * this.A * 4), this.A, this.A); this.farbe.colorSpace = THREE.SRGBColorSpace; this.hoehen = new THREE.DataTexture(new Uint16Array(this.B * this.B * 4), this.B, this.B, THREE.RGBAFormat, THREE.HalfFloatType);
    for (const t of [this.farbe, this.hoehen]) { t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; } this.c.width = this.c.height = this.A;
  }
  /** Höhe und Farbe ändern sich nur mit dem Gelände. */
  gelaende(): void {
    this.mx = HOFBREITE / 2; const { B, G } = this, d = this.hoehen.image.data as Uint16Array, h = new Float32Array(B * B), H = THREE.DataUtils.toHalfFloat, e = G / B; for (let j = 0; j < B; j++) for (let i = 0; i < B; i++) h[j * B + i] = hoehe(this.mx + ((i + .5) / B - .5) * G, this.mz + ((j + .5) / B - .5) * G);
    for (let j = 0; j < B; j++) for (let i = 0; i < B; i++) { const q = (a: number, b: number) => h[klemm(j + b, 0, B - 1) * B + klemm(i + a, 0, B - 1)], k = (j * B + i) * 4; d[k] = H(h[j * B + i]); d[k + 1] = H((q(-1, 0) - q(1, 0)) / (2 * e)); d[k + 2] = H((q(0, -1) - q(0, 1)) / (2 * e)); d[k + 3] = H(1); } this.hoehen.needsUpdate = true;
  }
  /** Dichte: Wege, Bauten, Fluss und Dorf bleiben frei, auf dem Hof steht der Rasen kurz. */
  dichte(s: Spielstand): void {
    const { A, G } = this, g = this.c.getContext('2d', { willReadFrequently: true })!, br = HOFBREITE, k = A / G, w = (v: number) => `rgb(${v},${v},${v})`, r = (q: CanvasRenderingContext2D, x: number, z: number, b: number, t: number, v: number) => { q.fillStyle = w(v); q.fillRect(x, z, b, t); }, stelle = () => g.setTransform(k, 0, 0, k, A / 2 - this.mx * k, A / 2 - this.mz * k), zieh = (q: CanvasRenderingContext2D, p: [number, number][], b: number, a = 1) => { q.strokeStyle = `rgba(0,0,0,${a})`; q.lineWidth = b; q.lineCap = q.lineJoin = 'round'; q.beginPath(); p.forEach(([x, z], i) => i ? q.lineTo(x, z) : q.moveTo(x, z)); q.stroke(); };
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = '#fff'; g.fillRect(0, 0, A, A); stelle(); felderMalen(g, true); weichMalen(g, .5, q => r(q, -1.2, -1.2, br + 2.4, 15.2, 128));
    // Hohes Gras bleibt an Mauern und Zäunen stehen, wo keiner mäht
    for (const b of s.bauten) { if (b.art === 'koppel' || b.art === 'paddock' || b.art === 'platz' || b.art === 'tplatz') r(g, b.x - .16, b.y - .16, b.w + .32, b.h + .32, 235); else if (HOCH3[b.art] && !BAUTEN[b.art]?.deko) { r(g, b.x - .2, b.y - .16, b.w + .4, b.h * .8, 215); } }
    for (const b of s.bauten) if (b.art === 'koppel') r(g, b.x + .16, b.y + .16, b.w - .32, b.h - .32, 140);
    for (const b of s.bauten) if (!['koppel', 'baum', 'bank', 'blumen', 'laterne'].includes(b.art)) r(g, b.x + .02, b.y + .02, b.w - .04, b.h + .16, 0); else if (b.art !== 'koppel') { g.fillStyle = '#000'; g.beginPath(); g.arc(b.x + .5, b.y + .5, .24, 0, 7); g.fill(); }
    talFrei(g); weichMalen(g, .1, q => { for (const p of hofWege(s)) zieh(q, p, .62, .95); });
    const m = g.getImageData(0, 0, A, A).data; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, A, A); stelle(); felderMalen(g); const fd = g.getImageData(0, 0, A, A).data;
    const d = this.farbe.image.data as Uint8Array, N = 128, fz = new Float32Array(N * N * 3); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = this.mx + ((i + .5) / N - .5) * G, z = this.mz + ((j + .5) / N - .5) * G, f = parseInt(landFarbe(x, z).slice(1), 16), q = (j * N + i) * 3; fz[q] = f >> 16; fz[q + 1] = f >> 8 & 255; fz[q + 2] = f & 255; }
    for (let j = 0; j < A; j++) { const v = Math.min(N - 1.001, Math.max(0, (j + .5) / A * N - .5)), y = Math.floor(v), b = v - y; for (let i = 0; i < A; i++) { const u = Math.min(N - 1.001, Math.max(0, (i + .5) / A * N - .5)), x = Math.floor(u), a = u - x, p = (y * N + x) * 3, o = (j * A + i) * 4, fa = fd[o + 3] / 255; for (let c = 0; c < 3; c++) d[o + c] = ((fz[p + c] * (1 - a) + fz[p + 3 + c] * a) * (1 - b) + (fz[p + N * 3 + c] * (1 - a) + fz[p + N * 3 + 3 + c] * a) * b) * (1 - fa) + fd[o + c] * fa; d[o + 3] = m[o]; } } this.farbe.needsUpdate = true;
  }
}

const teppichGLSL = (blume: boolean, weit: boolean) => `vec2 g=mod(ort.xy*uFeld-uMitte+uFeld*.5,uFeld)-uFeld*.5,wo=g+uMitte;float h1=fract(ort.z*7.31),h2=fract(ort.w*5.17),h3=fract(ort.z*13.7+ort.w*3.1);
  float rand=1.-smoothstep(.36,.49,max(abs(g.x),abs(g.y))/uFeld);vec2 ku=(wo-uKM.xy)/uKM.zw+.5;vec4 kf=texture2D(uKF,ku),kh=texture2D(uKH,ku);${weit ? 'vec2 kr=min(ku,1.-ku);float ki=smoothstep(.02,.06,min(kr.x,kr.y));if(ki<1.){vec2 kv=(wo-uWM.xy)/uWM.zw+.5;vec4 wf=texture2D(uWF,kv);wf.a*=uWA;if(kv.x<.01||kv.x>.99||kv.y<.01||kv.y>.99)wf.a=0.;kf=mix(wf,kf,ki);kh=mix(texture2D(uWH,kv),kh,ki);}' : 'if(ku.x<.01||ku.x>.99||ku.y<.01||ku.y>.99)kf.a=0.;'}
  ${blume ? 'float bu=ns2(wo*.17+3.)*.65+ns2(wo*.6)*.35,gr=kf.a*rand*smoothstep(.4,.56,bu)*step(.5,kf.a)*uBl;float bd=distance(cameraPosition,vec3(wo.x,kh.r+.2,wo.y)),bn=smoothstep(2.4,3.6,bd)*mix(.4,1.,smoothstep(3.5,10.,bd));if(bn<.02)gr=0.;' : 'float gr=kf.a*rand*(.55+.75*h1*h1+.25*ns2(wo*.45));gr*=1.-uSchnee*.45;if(uBr>.95)gr*=smoothstep(uNah,uNah*1.64,distance(cameraPosition,vec3(wo.x,kh.r,wo.y)));'}
  float ca=cos(ort.z*6.283),sa=sin(ort.z*6.283),ho=${blume ? '(.75+.5*h1)*uHo*bn' : 'uHo*gr'},br=uBr*(.8+.45*h2)${blume ? '*bn' : ''};vec3 q=position;q.xz=wz+(q.xz-wz)*${blume ? '1.' : 'min(1.,.22+gr)'};vH=hoch${blume ? '' : '*mix(1.,.62,smoothstep(9.,26.,distance(cameraPosition,vec3(wo.x,kh.r,wo.y))))'};vA=vec3(h1,h2,h3);
  float boe=boeBei(wo)*min(1.4,.25+2.2*uWind.z),wi=(sin(uZeit*1.3+wo.x*.5+wo.y*.35)+.5*sin(uZeit*(2.7+2.*step(.6,uWind.z))+wo.x*1.7+h1*6.))*(.3+.5*uWind.z)+boe*1.5;wi=wi>1.?1.+(wi-1.)/(1.+.5*(wi-1.)):wi;vBoe=min(boe,1.2);
  vec3 tp=vec3((q.x*ca-q.z*sa)*br,q.y*ho,(q.x*sa+q.z*ca)*br);tp.xz+=uWind.xy*(wi*hoch*hoch*ho*.37);tp.y-=max(wi-.8,0.)*hoch*hoch*ho*.12;
  tp+=vec3(wo.x,kh.r-.015,wo.y);if(gr<.07)tp=vec3(0.,-90.,0.);vB=kf.rgb;vec3 transformed=tp;`;
type TeppichMass = { n: number; feld: number; breit: number; hoch: number; halme: number; glied: number };
class Teppich {
  netz: THREE.Mesh; private n: number; private u: Record<string, { value: unknown }>;
  constructor(karte: TeppichKarte, o: TeppichMass, blume = false, private weit: WeiteKarte | null = null) {
    this.n = o.n; const p: number[] = [], e: number[] = [], wz: number[] = [], z = (i: number) => rausch(i * 1.31 + (blume ? 50 : 0));
    if (blume) { const N = 5; p.push(-.09, 0, 0, .09, 0, 0, 0, 1, 0); e.push(0, 0, .3); for (let j = 0; j < N; j++) { const a = j / N * 6.283, b = (j + 1) / N * 6.283; p.push(0, .99, 0, Math.cos(b), 1.05, Math.sin(b), Math.cos(a), 1.05, Math.sin(a)); e.push(1, 1.4, 1.4); } }
    else for (let b = 0; b < o.halme; b++) { const a = b * 2.4 + z(b), r = Math.sqrt((b + .3) / o.halme) * .5, x = Math.cos(a) * r, y = Math.sin(a) * r, t = a + 1.2 + z(b + 9) * 2, c = Math.cos(t), s = Math.sin(t), w = .036 + z(b + 3) * .02, h = .62 + z(b + 5) * .5, k = .16 + z(b + 7) * .3, q = (i: number, l: number, v: number): [number, number, number, number] => [x + i * w * c + Math.cos(a) * k * l, v * h, y + i * w * s + Math.sin(a) * k * l, v], d = (...l: [number, number, number, number][]) => { for (const m of l) { p.push(m[0], m[1], m[2]); e.push(m[3]); wz.push(x, y); } };
      if (o.glied > 1) { const A = q(-1, 0, 0), B = q(1, 0, 0), C = q(-.72, .3, .55), D = q(.72, .3, .55), E = q(0, 1, 1); d(A, B, C, B, D, C, C, D, E); } else d(q(-1.15, 0, 0), q(1.15, 0, 0), q(0, .8, 1)); }
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('hoch', new THREE.Float32BufferAttribute(e, 1)); g.setAttribute('wz', new THREE.Float32BufferAttribute(blume ? e.flatMap(() => [0, 0]) : wz, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => i % 3 === 1 ? 1 : 0), 3));
    // Gleichmäßig verteilt ohne Raster: goldene Folge in zwei Richtungen
    const ort = new Float32Array(o.n * 4); for (let i = 0; i < o.n; i++) { ort[i * 4] = (.5 + i * .7548776662) % 1; ort[i * 4 + 1] = (.5 + i * .5698402909) % 1; ort[i * 4 + 2] = rausch(i * 3.7 + .2); ort[i * 4 + 3] = rausch(i * 5.9 + .4); } g.setAttribute('ort', new THREE.InstancedBufferAttribute(ort, 4)); g.instanceCount = o.n;
    this.u = { uFeld: { value: o.feld }, uNah: { value: 5.5 }, uMitte: { value: new THREE.Vector2() }, uKM: { value: new THREE.Vector4(karte.mx, karte.mz, karte.gx, karte.gz) }, uKF: { value: karte.farbe }, uKH: { value: karte.hoehen }, uBr: { value: o.breit }, uHo: { value: o.hoch }, uBl: { value: 1 }, uFa: { value: [0, 1, 2, 3].map(() => new THREE.Color()) }, uTip: { value: new THREE.Color('#d9dc7a') }, uDurch: { value: new THREE.Color() }, ...(weit ? { uWM: { value: new THREE.Vector4(weit.mx, weit.mz, weit.gx, weit.gz) }, uWF: { value: weit.farbe }, uWH: { value: weit.hoehen }, uWA: { value: 0 } } : {}) };
    const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }); m.onBeforeCompile = s => {
      Object.assign(s.uniforms, WETTERWERT, this.u); weltStoff(s); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute float hoch;attribute vec2 wz;attribute vec4 ort;uniform float uFeld,uNah,uZeit,uBr,uHo,uBl,uSchnee;uniform vec2 uMitte;uniform vec4 uKM;uniform sampler2D uKF,uKH;${weit ? 'uniform vec4 uWM;uniform sampler2D uWF,uWH;uniform float uWA;' : ''}varying float vH,vBoe;varying vec3 vB,vA;${FLACH_GLSL}${WIND_GLSL}`).replace('#include <beginnormal_vertex>', `${teppichGLSL(blume, !!weit)}vec3 objectNormal=normalize(vec3(kh.g,1.,kh.b));`).replace('#include <begin_vertex>', '');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vH,vBoe;varying vec3 vB,vA;uniform vec3 uFa[4],uTip,uDurch;uniform float uSchnee,uNass;').replace('#include <color_fragment>', blume ? 'int fi=int(vA.z*3.99);vec3 bf=fi==0?uFa[0]:fi==1?uFa[1]:fi==2?uFa[2]:uFa[3];diffuseColor.rgb=vH<.9?vB*.8:mix(vec3(.9,.7,.15),bf,smoothstep(1.05,1.16,vH));' : 'diffuseColor.rgb=mix(vB*(.84+.1*vA.x),mix(vB*1.3,uTip,.07+.2*vA.y),pow(clamp(vH,0.,1.),.85))*(1.+.16*vBoe*vH);diffuseColor.rgb=mix(diffuseColor.rgb*(1.-uNass*.2),vec3(.84,.89,.95),uSchnee*(.45+.5*vH));')
        .replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', '')).replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*uDurch*pow(max(dot(normalize(-vViewPosition),uSV),0.),4.)*min(vH,1.);');
    }; m.customProgramCacheKey = () => 'teppich' + blume + !!weit; this.netz = new THREE.Mesh(g, m); this.netz.frustumCulled = false; this.netz.renderOrder = 10; this.netz.receiveShadow = true;
  }
  stelle(x: number, z: number, karte: TeppichKarte, jz: number, durch: THREE.Color, dicht = 1, nah = 5.5): void { this.u.uNah.value = nah; if (this.weit) { const a = this.u.uWA as { value: number }; a.value = this.weit.fertig ? Math.min(1, a.value + .04) : 0; }
    (this.netz.geometry as THREE.InstancedBufferGeometry).instanceCount = Math.round(this.n * dicht);
    (this.u.uMitte.value as THREE.Vector2).set(x, z); (this.u.uKM.value as THREE.Vector4).set(karte.mx, karte.mz, karte.gx, karte.gz); (this.u.uTip.value as THREE.Color).set(['#cfe07a', '#dcd876', '#d9b45a', '#e8ecef'][jz]); (this.u.uDurch.value as THREE.Color).copy(durch); this.u.uBl.value = [1, 1, .0, 0][jz];
    const f = [['#ffffff', '#ffd93b', '#c9a0e8', '#ffffff'], ['#e23a4a', '#ffffff', '#6f86ec', '#ffd23b'], ['#d9a0c0', '#fff', '#fff', '#e0a030'], ['#fff', '#fff', '#fff', '#fff']][jz]; (this.u.uFa.value as THREE.Color[]).forEach((c, i) => c.set(f[i]));
  }
  /** Dreiecke bei voller Dichte. */
  get voll(): number { return this.n * this.netz.geometry.getAttribute('position').count / 3; }
  weg(): void { this.netz.parent?.remove(this.netz); this.netz.geometry.dispose(); (this.netz.material as THREE.Material).dispose(); }
}
