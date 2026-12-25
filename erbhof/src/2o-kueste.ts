// Die Küste als Landschaft: Höhen, Sand, Meer und Dünen. Lage und Gezeiten stehen in 1o2-kueste.ts, Bauten in 2o2, Tiere in 2o3.

/** Wasserspiegel, bis wohin der Sand noch feucht ist und wo zuletzt Hochwasser stand. Geschrieben je Bild aus der Spieluhr. */
const SEE = { y: -.5, feucht: -.3, saum: .05, sturm: 0, min: 720, wetter: 'sonne' as Wetter3 };
/** So tief liegt ein schwimmendes Pferd im Wasser, und so tief darf es hinein, solange es nicht zum Land zurück will. */
const KSCHWIMM = .74, KTIEF = .56;
/** Wie merkWolken, aber für beliebig weite Strecken: Jeder Gitterpunkt teilt sich seinen Merkplatz mit denen, die 256 Schritte weiter liegen. */
function merkWolkenWeit(saat: number): (x: number, y: number) => number {
  const g = [0, 1, 2].map(() => new Float32Array(65536)), m = [0, 1, 2].map(() => new Int32Array(65536).fill(-2147483648));
  const okt = (x: number, y: number, k: number): number => {
    const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), q = g[k], w = m[k], f = (saat + k) * 13.7;
    const hol = (i: number, j: number): number => { const n = (j & 255) << 8 | i & 255, s = i * 32768 + j; if (w[n] !== s) { w[n] = s; q[n] = rausch(i * 1.37 + j * 57.31 + f); } return q[n]; };
    const o0 = hol(i, j), o1 = hol(i + 1, j), n0 = hol(i, j + 1), n1 = hol(i + 1, j + 1), o = o0 + (o1 - o0) * a, n = n0 + (n1 - n0) * a; return o + (n - o) * b; };
  return (x, y) => okt(x, y, 0) * .5 + okt(x * 2, y * 2, 1) * .3 + okt(x * 4, y * 4, 2) * .2;
}
const kWolken = merkWolkenWeit(9), kHuegel = merkWolkenWeit(14);
/** kLinie mit Gedächtnis: Das Gelände fragt dasselbe x für viele z. */
let klX = NaN, klZ = 0; const kLin = (x: number): number => x === klX ? klZ : (klX = x, klZ = kLinie(x));

// ---------------------------------------------------------------- Höhen

/** Bühnen: Hafenbecken westlich der Mole, Mole von MOLE[0] bis MOLE[1], Kai an der Linie q = KAI. */
const MOLE: [number, number] = [17.5, 22], KAI = 8, HAFEN_TIEF = -2.6, MOLE_ENDE = -46, KAI_Y = 1.15;
function kHoehe(x: number, z: number): number {
  const u = x - KU, q = z - kLin(x), n = kWolken(x * .05, z * .09 + 20) - .45; let h: number;
  if (q < 0) {
    // Vorstrand mit Rinne und Riff, dahinter das flache Watt, ganz draußen fällt es ab
    h = q > -40 ? q * .027 : q > -112 ? -1.08 + (q + 40) * .0047 : -1.418 - 1.9 * weich(112, 150, -q); if (q > -60) h += -.13 * Math.exp(-(((q + 27) / 5) ** 2)) + .08 * Math.exp(-(((q + 37) / 4.5) ** 2)); h += n * .26 * weich(5, 30, -q);
    if (u > 425 && u < 605) { const d = Math.abs(q + 72 + 2 * Math.sin(u * .07)); if (d < 7) h = Math.min(h, misch(-1.5, h, weich(2.4, 6.4, d) + (1 - weich(428, 448, u) * weich(602, 582, u)))); const r = Math.hypot((u - PLATE.u) / PLATE.b, (q - PLATE.q) / PLATE.t); if (r < 1.1) h = Math.max(h, misch(-.58 + n * .16, -1.55, weich(.5, 1.08, r))); }
  } else {
    h = q < 16 ? q * .058 : .928 + .35 * weich(16, 32, q); if (q > 92) h = misch(h, .62, weich(92, 104, q)); h += n * .12 * weich(4, 20, q);
    // Dünen: ein hoher Wall vorn, ein zweiter dahinter, dazwischen die Gasse mit dem Dünenweg
    const dn = weich(74, 106, u) * weich(744, 716, u); if (dn > 0 && q > 12 && q < 78) {
      let frei = weich(1.7, 7, Math.abs(q - duenenweg(u))); if (q < 44) for (const g of DUENENGASSEN) if (Math.abs(u - g) < 6) frei = Math.min(frei, Math.max(.04, weich(.9, 5.4, Math.abs(u - g)))); if (Math.abs(u - 61) < 9) frei = 0;
      const a = 1.35 + 1.5 * kHuegel(u * .035, 3) + 2 * weich(588, 625, u) * weich(720, 684, u), b1 = kHuegel(x * .12, z * .12), b2 = kHuegel(x * .19 + 7, z * .16 + 5), w1 = Math.exp(-(((q - 26.5 - 2.4 * Math.sin(u * .06)) / 5.4) ** 2)), w2 = Math.exp(-(((q - 56 - 3 * Math.sin(u * .04 + 1)) / 7.5) ** 2));
      h += dn * frei * (a * (w1 * (.45 + b1 * .95) + w2 * (.35 + b2)) + (b2 - .4) * .7 * weich(14, 22, q) * weich(76, 66, q));
    }
    if (q > 62 && q < 98 && u > 92) h = Math.max(h, misch(h, 3.75, weich(92, 132, u) * weich(13, 1.8, Math.abs(q - 80))));
  }
  // Der Priel schneidet durch Düne und Strand
  if (q > -66 && q < 66 && Math.abs(u - 394) < 36) { const d = Math.abs(x - prielX(q)), w = 2.8 + 6 * weich(12, -34, q), t = misch(-1.5, -1.36, weich(18, 4, q)) - .06 * weich(-30, -55, q); if (h > t) h = misch(t, h, Math.max(weich(w, w + 3.4, d), weich(-48, -64, q), weich(56, 64, q))); }
  // Hafen: tiefes Becken, senkrechter Kai, Mole
  if (u < 78) {
    if (q >= KAI - .4 || u >= MOLE[0] && u <= MOLE[1] && q > MOLE_ENDE) { const ost = q < 16 ? weich(MOLE[1] + 6, MOLE[1], u) : weich(78, 62, u); if (ost > 0) h = Math.max(h, misch(h, KAI_Y, ost)); }
    else if (u < MOLE[0]) h = Math.min(h, misch(HAFEN_TIEF, h, weich(MOLE_ENDE - 30, -120, q))); else if (u < MOLE[1] + 8) h = Math.max(h, misch(KAI_Y, h, weich(MOLE[1], MOLE[1] + 3.2, u) + weich(MOLE_ENDE, MOLE_ENDE - 3, q)));
  }
  // Kap mit der Warft, auf der der Turm steht. Im Osten ist wieder Wasser
  if (u > 735) { const r = Math.hypot(x - TURM_ORT[0], z - TURM_ORT[1]); if (r < 18) h = misch(3.3, h, weich(8, 17.5, r)); const e = 797 - u; if (e < 16) h = Math.min(h, e < 0 ? Math.max(-3, e * .09) : e * .19); }
  return h;
}
const KBRUECKE = { x: prielX(PRIEL_Q), z: kLinie(prielX(PRIEL_Q)) + PRIEL_Q, l: 7.6, b: 1.35 };
/** Fahrbahn der Holzbrücke über den Priel, sonst weit unten. */
const kBruecke = (x: number, z: number): number => { const t = (x - KBRUECKE.x) / KBRUECKE.l; return Math.abs(t) < 1 && Math.abs(z - KBRUECKE.z) < KBRUECKE.b ? 1.36 + .42 * (1 - t * t) : -99; };
const kTiefe = (x: number, z: number): number => Math.max(0, SEE.y - Math.max(kHoehe(x, z), kBruecke(x, z)));
function kBodenArt(x: number, z: number): Bodenart {
  if (kBruecke(x, z) > -9) return 'holz'; if (kTiefe(x, z) > .02) return 'wasser'; const u = x - KU, q = z - kLin(x); if (u < 34 && q > KAI - 1 && q < 36 || u >= MOLE[0] && u <= MOLE[1] && q < KAI) return 'pflaster'; if (Math.abs(x - KSTATION[0]) < 9 && Math.abs(z - 47) < 2.4) return 'pflaster';
  if (Math.abs(u - 61) < 4 && q > 14 && q < 40 && strecke(x, z, ...KUESTENWEGE[0].p[2], ...KUESTENWEGE[0].p[4]) < .8) return 'holz'; if (q > 12 && q < 42 && DUENENGASSEN.some(g => Math.abs(u - g) < .75)) return 'holz'; if (Math.hypot(x - TURM_ORT[0], z - TURM_ORT[1]) < 7) return 'kies'; return q > 63 || u < 72 && q > 18 ? 'gras' : 'sand';
}

// ---------------------------------------------------------------- Karten der Region: Bewuchs und Höhen, einmal gerechnet

/** Wie dicht hier Strandhafer steht, 0 bis 1, und ob dahinter Marschwiese beginnt. */
function kBewuchs(x: number, z: number, y = kHoehe(x, z)): [number, number] {
  const u = x - KU, q = z - kLin(x); if (q < 14 || u > 790) return [0, 0]; const wiese = u < 74 || u > 735 ? weich(17, 24, q) * weich(3, 0, u > 735 && q < 22 ? 4 : 0) : weich(66, 72, q);
  if (SEE_TIEF(x, z) || q < 40 && u < 34 || u > 735 && Math.hypot(x - TURM_ORT[0], z - TURM_ORT[1]) < 7) return [0, wiese];
  let frei = q < 60 ? weich(.7, 2, Math.abs(q - duenenweg(u))) : 1; if (q < 44) for (const g of DUENENGASSEN) if (Math.abs(u - g) < 4) frei = Math.min(frei, weich(.8, 2.4, Math.abs(u - g)));
  if (u < 74) {
    frei = Math.min(frei, weich(9.5, 11, Math.hypot((x - KSTATION[0]) * .8, z - 49))); if (Math.abs(u - 60) < 8) for (let i = 1; i < 4; i++) frei = Math.min(frei, weich(.95, 1.9, strecke(x, z, ...KBOHLEN[i], ...KBOHLEN[i + 1])));
    if (u < 52 && frei > 0) for (let i = 1; i < KPFLASTER.length; i++) frei = Math.min(frei, weich(1.35, 2.2, strecke(x, z, ...KPFLASTER[i - 1], ...KPFLASTER[i])));
    if (frei > 0 && x < KPRELL[0] + 2 && Math.abs(z - KPRELL[1]) < 34) { if (!kSchienen.length) for (let s = 0; s <= KG_L; s += 8) { const g = kGleis(s); kSchienen.push([g[0], g[2]]); } for (let i = 1; i < kSchienen.length; i++) frei = Math.min(frei, weich(.75, 1.5, strecke(x, z, ...kSchienen[i - 1], ...kSchienen[i]))); }
  }
  if (frei <= 0) return [0, wiese]; let halm = 0; if (wiese < 1) { const n = kHuegel(x * .1 + 3, z * .1), m = kWolken(x * .23, z * .23); halm = klemm(weich(1.15, 2, y) * .95 + weich(.42, .6, n) * .7, 0, 1) * weich(.3, .52, m * .6 + n * .4) * weich(15, 22, q) * (1 - wiese); } return [Math.max(halm, wiese * .8) * frei, wiese];
}
/** Bett des Priels: Dort wächst nichts. */
const SEE_TIEF = (x: number, z: number): boolean => { const q = z - kLin(x); return q < 66 && Math.abs(x - prielX(q)) < 5.4; };
/** Wie sehr hier Pflaster liegt: Kai, Mole, Hafenstraße, Bahnsteig und der Hof um den Turm. */
const KPFLASTER = KUESTENWEGE.find(w => w.id === 'khafen')!.p, KTURMWEG = KUESTENWEGE.find(w => w.id === 'kturm')!.p, KBOHLEN = KUESTENWEGE.find(w => w.id === 'kstrand')!.p, kSchienen: Ort[] = [];
function kPflaster(x: number, z: number): number {
  const u = x - KU, q = z - kLin(x); if (u > 735) { let d = Math.hypot(x - TURM_ORT[0], z - TURM_ORT[1]) - 6; for (let i = 0; i < KTURMWEG.length - 1; i++) d = Math.min(d, strecke(x, z, ...KTURMWEG[i], ...KTURMWEG[i + 1]) - .6); return weich(.7, -.5, d); } if (u > 74 || q > 70) return 0;
  let d = Math.max(Math.abs(x - KSTATION[0] - 1) - 8.6, Math.abs(z - 48) - 1.6); for (let i = 0; i < KPFLASTER.length - 1; i++) d = Math.min(d, strecke(x, z, ...KPFLASTER[i], ...KPFLASTER[i + 1]) - 1.5); d = Math.min(d, Math.max(u - 30, KAI - q, q - KAI - 13)); if (u >= MOLE[0] - .3 && u <= MOLE[1] + .4 && q > MOLE_ENDE) d = Math.min(d, q - KAI); return weich(.7, -.5, d);
}
class Kuestenkarte implements TeppichKarte {
  mx = KU + 384; mz = 6; gx = 896; gz = 224; farbe: THREE.DataTexture; hoehen: THREE.DataTexture; fertig = false; A: number; B: number; hoehe = new Float32Array(0); bewuchs = new Float32Array(0); /** Wiese positiv, Pflaster negativ. */ art = new Float32Array(0);
  constructor(grob: boolean) { [this.A, this.B] = grob ? [640, 160] : [1024, 256]; this.farbe = new THREE.DataTexture(new Uint8Array(this.A * this.B * 4), this.A, this.B); this.farbe.colorSpace = THREE.SRGBColorSpace; this.hoehen = new THREE.DataTexture(new Uint16Array(this.A * this.B * 4), this.A, this.B, THREE.RGBAFormat, THREE.HalfFloatType); const wiese = new THREE.DataTexture(new Uint8Array(this.A * this.B * 4), this.A, this.B); wiese.colorSpace = THREE.SRGBColorSpace; for (const t of [this.farbe, this.hoehen, wiese]) t.magFilter = t.minFilter = THREE.LinearFilter; this.gras = { mx: this.mx, mz: this.mz, gx: this.gx, gz: this.gz, farbe: wiese, hoehen: this.hoehen }; }
  *rechne(): Generator<void> {
    const { A, B, mx, mz, gx, gz } = this, H = THREE.DataUtils.toHalfFloat, h = this.hoehe = new Float32Array(A * B), bw = this.bewuchs = new Float32Array(A * B), ar = this.art = new Float32Array(A * B), d = this.hoehen.image.data as unknown as Uint16Array, gr = this.gras.farbe.image.data as unknown as Uint8Array, f = this.farbe.image.data as unknown as Uint8Array, ex = gx / A, ez = gz / B, X = (i: number) => mx + ((i + .5) / A - .5) * gx, Z = (j: number) => mz + ((j + .5) / B - .5) * gz;
    for (let i = 0; i < A; i++) { const x = X(i); for (let j = 0; j < B; j++) h[j * A + i] = kHoehe(x, Z(j)); if (i % 8 === 7) yield; }
    // Strandhafer blaugrün mit Stroh, Marschwiese satter
    const halm = [[128, 153, 116], [136, 156, 114], [178, 166, 104], [176, 170, 128]][JZ3], stroh = [198, 184, 128], wiese = [[122, 158, 74], [126, 156, 76], [146, 150, 78], [146, 156, 108]][JZ3];
    // Die Tönung ist weich, sie wird nur an jedem vierten Punkt neu gewürfelt und dazwischen gemittelt
    const TB = (B >> 2) + 2; let t0 = new Float32Array(TB), t1 = new Float32Array(TB); const toenung = (i: number, l: Float32Array) => { const x = X(i) * .16 + 40; for (let j = 0; j < TB; j++) l[j] = kWolken(x, Z(j * 4) * .16); }; toenung(0, t1);
    for (let i = 0; i < A; i++) { const x = X(i), ti = (i & 3) / 4; if (!(i & 3)) { [t0, t1] = [t1, t0]; toenung(i + 4, t1); } for (let j = 0; j < B; j++) { const o = j * A + i, k = o * 4, y = h[o], z = Z(j); d[k] = H(y); d[k + 1] = H((h[i ? o - 1 : o] - h[i < A - 1 ? o + 1 : o]) / (2 * ex)); d[k + 2] = H((h[j ? o - A : o] - h[j < B - 1 ? o + A : o]) / (2 * ez)); const [w, wi] = kBewuchs(x, z, y), tj = (j & 3) / 4, J = j >> 2, n = (t0[J] * (1 - tj) + t0[J + 1] * tj) * (1 - ti) + (t1[J] * (1 - tj) + t1[J + 1] * tj) * ti, s = klemm(n * 1.5 - .35, 0, 1), g = .8 + .4 * n; d[k + 3] = H(ar[o] = misch(wi, -1, kPflaster(x, z))); bw[o] = w; for (let r = 0; r < 3; r++) { const m = gr[k + r] = wiese[r] * g, a = halm[r] + (stroh[r] - halm[r]) * s; f[k + r] = a + (m - a) * wi; } f[k + 3] = klemm(w, 0, 1) * 255; const wd = klemm(w * wi, 0, 1); if (wd > 0) { const q = z - kLin(x); gr[k + 3] = wd * (1 - .4 * weich(64, 70, q) * weich(100, 94, q)) * 255; } } if (i % 16 === 15) yield; }
    this.farbe.needsUpdate = this.hoehen.needsUpdate = this.gras.farbe.needsUpdate = true; this.fertig = true;
  }
  /** Dieselbe Karte nur mit der Marschwiese, für die Grasteppiche. Auf dem Deich ist das Gras kurz, dort weiden die Schafe. */
  gras!: TeppichKarte;
  weg() { this.farbe.dispose(); this.hoehen.dispose(); this.gras.farbe.dispose(); }
}

// ---------------------------------------------------------------- Wellen, gemeinsam für Sand, Meer und Gischt

const SEE_U = { uSee: { value: new THREE.Vector4(-.5, -.3, .05, 0) }, uKK: { value: null as THREE.Texture | null }, uKH: { value: null as THREE.Texture | null }, uKO: { value: new THREE.Vector4(KU + 384, 6, 896, 224) }, uTritt: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, 0, 0)) }, uFlach: { value: 0 } };
const LINIE_GLSL = `float kLin(float x){float u=x-${KU}.;return 8.*sin(u*.0125+.6)+4.5*sin(u*.031+2.)-15.*smoothstep(690.,775.,u);}`;
/** uSee: Wasserstand, feucht bis, Spülsaum, Sturm. Eine Welle läuft in neun Einheiten Abstand auf den Strand zu. */
const WELLEN_GLSL = `uniform vec4 uSee,uKO;uniform sampler2D uKH;uniform float uFlach;${LINIE_GLSL}
 float kH(vec2 p){return texture2D(uKH,clamp((p-uKO.xy)/uKO.zw+.5,.001,.999)).r;}
 float auflauf(vec2 p,float t){return (.055+.05*uSee.w)*(sin(t*.7+sin(p.x*.09)*2.1)*.6+sin(t*.43+p.x*.13)*.4)*(1.-uFlach*.8);}
 /* x: Höhe, y: Schaum vorn, z: Schleppe dahinter */
 vec3 brandung(vec2 p,float D,float t){float q=p.y-kLin(p.x)+sin(p.x*.11+t*.13)*1.3+sin(p.x*.037)*2.6,f=q/9.-t*.2,n=floor(f),a=fract(f),r=.45+.75*fract(sin(n*12.9898)*4375.5453),k=.62+.38*sin(p.x*.16+n*2.7)*sin(p.x*.071+n*1.3);float hoch=r*k*(1.+1.5*uSee.w)*(1.-uFlach*.82);
  float g=smoothstep(.0,.3,D)*(.055+.12*smoothstep(1.6,.45,D)),kamm=pow(max(0.,1.-abs(a-.72)/(a>.72?.12:.42)),2.2);float bricht=smoothstep(.02,.1,D)*smoothstep(.62,.34,D)*hoch;return vec3(kamm*g*hoch,bricht*smoothstep(.6,.74,a)*smoothstep(.88,.76,a),bricht*smoothstep(.1,.7,a)*smoothstep(.8,.7,a));}`;

// ---------------------------------------------------------------- Sand

/** Trockener Sand mit Windrippeln, feuchter Sand, der den Himmel spiegelt, Watt mit Pfützen, Spülsaum, Düne und Marsch in einem Stoff. */
function sandStoff(fein: boolean, kachel: Record<string, THREE.IUniform>): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ roughness: .95, vertexColors: true }), u = { uDetail: { value: bodenTextur('gras') }, uKies: { value: bodenTextur('kies') }, uPfl: { value: bodenTextur('pflaster') }, ...SEE_U, ...kachel }; m.userData.werte = { uTal: {}, uTM: {}, uHof: {}, uHM: {}, uFeld: {} };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, WETTERWERT, { uOb: SPIEGEL.uOb, uUn: SPIEGEL.uUn, uHell: SPIEGEL.uHell, uSp: SPIEGEL.uSp, uSpM: SPIEGEL.uSpM, uSpAn: SPIEGEL.uSpAn }, u); weltStoff(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;varying vec3 vWN;' + KACHEL_VS.kopf).replace('#include <color_vertex>', 'vColor=vec4(1.);float ' + KACHEL_VS.farbe.split('float ')[1].split(';')[0] + ';').replace('#include <beginnormal_vertex>', KACHEL_VS.normale).replace('#include <begin_vertex>', KACHEL_VS.ort + 'vWP=transformed;vWN=objectNormal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vWP;varying vec3 vWN;uniform sampler2D uDetail,uKies,uPfl,uKK,uSp;uniform vec3 uOb,uUn;uniform mat4 uSpM;uniform float uSchnee,uNass,uZeit,uHell,uSpAn;${FLACH_GLSL}${NEIGE_GLSL}${WELLEN_GLSL}
      /* x: Höhe 0 bis 1, y: Steigung quer zur Rippel. Der Grat ist nie schmaler als gut ein Bildpunkt. */
      vec2 rippel(vec2 p,float l){float a=(p.x*.35+p.y*.94+ns2(p*.55)*1.5+ns2(p*2.1)*.32)/l,v=fract(a),b=clamp(fwidth(a)*1.2,.05,.32),auf=smoothstep(-b,b,v)*(1.-smoothstep(.68-b,.68+b,v))+smoothstep(1.-b,1.+b,v);return vec2(v<.68?v/.68:(1.-v)/.32,mix(-3.125,1.47,auf)/l*(1.-smoothstep(.25,.5,fwidth(a))));}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec2 w=vWP.xz;float di=length(vViewPosition),steil=smoothstep(.86,.66,vWN.y),nah=smoothstep(30.,9.,di);vec4 no=texture2D(uWK,w*.031),ng=texture2D(uWK,w*.0071+.2),nf=texture2D(uWK,w*.23);vec4 tD=texture2D(uDetail,w*.9);float d1=tD.r,kd=texture2D(uKies,w*1.7).r;
      vec4 K=texture2D(uKK,clamp((w-uKO.xy)/uKO.zw+.5,.001,.999));float wi=texture2D(uKH,clamp((w-uKO.xy)/uKO.zw+.5,.001,.999)).a,innen=step(abs(w.x-uKO.x),uKO.z*.499)*step(abs(w.y-uKO.y),uKO.w*.499);float pl=smoothstep(.42,.58,-wi+(no.a-.5)*.25)*innen;wi=clamp(mix(step(uKO.y,w.y),wi,innen),0.,1.);
      float q=w.y-kLin(w.x),y=vWP.y+(no.r-.5)*.07+(nf.r-.5)*.03,see=uSee.x+auflauf(w,uZeit);
      // trocken, feucht, nass: Der Sand trocknet von oben her
      float feucht=1.-smoothstep(uSee.y-.05,uSee.y+.1,y),film=(1.-smoothstep(see+.012,see+.085,y))*step(q,60.),watt=smoothstep(-34.,-50.,q);
      vec3 tr=mix(vec3(.60,.465,.285),vec3(.72,.585,.385),no.r)*(.84+.24*d1)*(.9+.18*ng.g);vec3 fe=mix(vec3(.27,.2,.125),vec3(.34,.255,.165),no.g)*(.84+.24*d1);fe=mix(fe,vec3(.2,.172,.13)*(.85+.3*no.r),watt*.75);
      vec3 c=mix(tr,fe,feucht);vec2 ng2=neigung(tD,.004,.9);
      ${fein ? `vec2 r1=rippel(w,.21),r2=rippel(w*vec2(.6,1.)+3.,.34);float rw=r1.x,rn=r2.x,tro=(1.-pl)*(1.-feucht)*smoothstep(.35,.6,no.b+.2)*smoothstep(26.,10.,di)*(1.-steil*.7),nar=feucht*max(watt,smoothstep(-6.,-16.,q)*.6)*smoothstep(34.,12.,di);ng2+=vec2(.35,.94)*r1.y*.013*tro+vec2(.21,.94)*r2.y*.022*nar;c*=1.-.1*tro*(1.-rw)-.12*nar*(1.-rn);
       // Muschelbruch und Steinchen
       if(di<22.){vec2 mz=floor(w*9.),mf=fract(w*9.)-.5-(vec2(hs2(mz+2.),hs2(mz+6.))-.5)*.5;float mh=hs2(mz),md=length(mf*vec2(1.,1.5+hs2(mz+3.))),dicht=.016+.16*smoothstep(.1,.0,abs(y-uSee.z+.02));if(mh<dicht&&q<20.){vec3 mc=mh<dicht*.45?vec3(.93,.88,.8):mh<dicht*.7?vec3(.78,.6,.5):vec3(.3,.31,.36);float ma=smoothstep(.2,.13,md)*smoothstep(22.,12.,di);c=mix(c,mc*(.8+.3*d1),ma);}}` : ''}
      // Spülsaum: Tang und Holzstückchen, wo das letzte Hochwasser stand
      float sq=q-uSee.z/.045+(ns2(vec2(w.x*.35,3.))-.5)*2.2+(ns2(vec2(w.x*1.7,7.))-.5)*.6,s2=ns2(w*vec2(9.,19.))*.45+ns2(w*vec2(26.,41.))*.55,sa=max(smoothstep(.5,.0,abs(sq))*smoothstep(.42,.66,s2+.22*ns2(w*vec2(.9,.4))),smoothstep(.25,.0,abs(sq+2.6))*smoothstep(.5,.68,s2)*.8)*step(-14.,q)*step(q,16.)*smoothstep(46.,20.,di);sa=max(sa,smoothstep(.55,.1,abs(sq))*.4*smoothstep(20.,46.,di)*step(-14.,q)*step(q,16.));c=mix(c,mix(vec3(.05,.036,.018),vec3(.12,.085,.03),nf.g)*(.6+.8*d1),sa*.85);
      // Düne und Marsch: unter den Halmen ist es nie nackt
      float gr=K.a*innen;c=mix(c,mix(K.rgb*.62,tr*.72,.35)*(.62+.6*d1),smoothstep(.05,.7,gr)*(1.-wi)*.8);vec3 wc=mix(vec3(.17,.255,.075),vec3(.26,.31,.1),no.r)*(.5+.75*d1);wc=mix(wc,wc*vec3(1.3,1.12,.7),smoothstep(.4,.75,ng.g)*.5);wc=mix(vec3(.36,.29,.19)*(.7+.5*kd),wc,smoothstep(.12,.5,gr+.35*(1.-innen)));c=mix(c,wc,wi*smoothstep(15.,20.,q));
      // Pflaster am Hafen: Sand hat sich in die Fugen gesetzt
      if(pl>.01){vec4 tP=texture2D(uPfl,w*1.35);float ps=tP.r,pf2=smoothstep(.45,.75,ps);vec3 pc=mix(tr*.72,mix(vec3(.30,.27,.24),vec3(.42,.36,.30),no.b)*(.55+.6*ps),pf2);pc=mix(pc,tr*.95,smoothstep(.62,.8,no.g*.6+nf.r*.4)*.7);c=mix(c,pc,pl);ng2=mix(ng2,neigung(tP,.012,1.35),pl);}
      // Schlick an steilen Ufern
      c=mix(c,vec3(.13,.115,.09)*(.7+.5*d1),steil*feucht*.7);c*=1.-uNass*.28*(1.-feucht);
      float sn=uSchnee*smoothstep(uSee.y+.12,uSee.y+.4,y)*(1.-steil*.8)*smoothstep(.12,.5,nf.r*.5+no.r*.6);c=mix(c,vec3(.84,.88,.94)*(.86+.18*d1),sn*.94);
      // Pfützen im Watt: tiefe Stellen halten Wasser
      float pf=feucht*smoothstep(.52,.66,no.r*.62+no.a*.4+${fein ? '(1.-rn)*.12*nar' : '0.'})*max(watt,smoothstep(-12.,-24.,q)*.7)*(1.-steil),glanz=max(film*.92,pf);glanz=max(glanz,feucht*.24*smoothstep(uSee.y+.0,uSee.x,y));glanz*=1.-sn;c=mix(c,c*.66,glanz*.8);diffuseColor.rgb=c;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(mix(roughness,.62,feucht),.16,glanz);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${fein ? 'normal=neige(normal,ng2*(1.-glanz*.85)*smoothstep(30.,7.,di),.6);' : ''}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\nif(glanz>.01){vec3 vd=normalize(cameraPosition-vWP);float fr=.05+.95*pow(1.-clamp(vd.y,0.,1.),4.);vec2 rz=(vec2(ns2(w*1.7+uZeit*.2),ns2(w*1.9+7.-uZeit*.17))-.5);vec3 ps=mix(uUn,uOb,.6*clamp(vd.y/.55,0.,1.));if(uSpAn>.5&&abs(vWP.y-uSee.x)<.42){vec4 sp=uSpM*vec4(vWP.x,uSee.x,vWP.z,1.);ps=texture2D(uSp,clamp(sp.xy/sp.w+rz*vec2(.02,.03),.002,.998)).rgb;}else ps*=uHell;ps=mix(ps,vec3(dot(ps,vec3(.3,.55,.15))),.5);totalEmissiveRadiance+=ps*glanz*clamp(fr*1.1+.02,0.,.8);diffuseColor.rgb*=1.-.55*glanz*clamp(fr*1.4,0.,1.);}`);
  };
  m.customProgramCacheKey = () => 'sand' + fein; return m;
}
const KUESTENLAND: Landstrich = { x0: KU - 118, z0: -201, wx: 11, wz: 5, stoff: (_k, f, u) => sandStoff(f, u) };

// ---------------------------------------------------------------- Das Meer

/** Netz ums Auge: innen gleichmäßig, nach außen gröber. */
function seeNetz(m: number, innen: number, aussen: number, weite: number): THREE.BufferGeometry {
  const l: number[] = [0]; for (let i = 1; i <= innen; i++) l.push(i * m); let v = m, f = 1.02; for (; f < 2; f += .004) { let s = innen * m, w = m; for (let i = 0; i < aussen; i++) s += w *= f; if (s >= weite) break; } for (let i = 0; i < aussen; i++) l.push(l[l.length - 1] + (v *= f));
  const a = [...l.slice(1).reverse().map(q => -q), ...l], n = a.length, p = new Float32Array(n * n * 3), ix: number[] = []; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { p[(j * n + i) * 3] = a[i]; p[(j * n + i) * 3 + 2] = a[j]; } for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const o = j * n + i; ix.push(o, o + n, o + 1, o + 1, o + n, o + n + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(ix), 1)); return g;
}
class Meer {
  netz: THREE.Mesh; private m: number; u: Record<string, THREE.IUniform>;
  constructor(g: Guete) {
    this.m = g === 'hoch' ? .5 : g === 'mittel' ? .7 : 1.1; const geo = seeNetz(this.m, g === 'hoch' ? 40 : g === 'mittel' ? 24 : 12, g === 'hoch' ? 34 : g === 'mittel' ? 24 : 18, 176); this.u = { ...SPIEGEL, ...WETTERWERT, ...SEE_U, uSF: { value: new THREE.Color(1, 1, 1) }, uDunstF: WELTLICHT.uDunstF };
    this.netz = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.u, vertexShader: `varying vec3 p;varying float vD;uniform float uZeit;${WELLEN_GLSL}void main(){vec3 q=(modelMatrix*vec4(position,1.)).xyz;float h=kH(q.xz),D=uSee.x-h,d=distance(q.xz,cameraPosition.xz);vD=D;float y=uSee.x;if(d<120.){y+=auflauf(q.xz,uZeit)*smoothstep(.5,.05,D)+brandung(q.xz,D,uZeit).x*2.1*smoothstep(120.,60.,d);y=max(y,h+.014*step(-.16,D));}q.y=y;p=q;gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);}`,
      fragmentShader: `varying vec3 p;varying float vD;uniform sampler2D uSp;uniform mat4 uSpM;uniform float uSpAn,uSpY,uZeit,uSchnee,uNass,uHell,uNebN,uNebW;uniform vec3 uSo,uSoF,uOb,uUn,uNebF,uSF;uniform vec4 uTritt[6];${FLACH_GLSL}${WELLEN_GLSL}
      float hh(vec2 q){float T=uZeit;return ns2(q*vec2(.55,1.)+vec2(-T*.25,T*.55))*.5+ns2(q*vec2(1.4,2.3)+vec2(T*.3,T*.9))*.32+ns2(q*vec2(4.,5.5)+vec2(-T*.7,T*1.3))*.18;}
      float spitze(vec2 q){float a=ns2(q),b=ns2(q*2.3+5.);return smoothstep(.12,.0,abs(a-.5))*.6+smoothstep(.1,.0,abs(b-.5))*.55;}
      void main(){vec2 q=p.xz;float dist=length(cameraPosition-p),T=uZeit,D=uSee.x-kH(q),af=auflauf(q,T),Ds=D+af*smoothstep(.5,.05,D);if(Ds<-.004)discard;vec3 br=brandung(q,D,T);
       float e=.05,h=hh(q),kr=(.15+.17*uSee.w)*(.45+.55*smoothstep(.0,.5,D))/(1.+max(0.,dist-8.)*.035);vec3 n=normalize(vec3((h-hh(q+vec2(e,0.)))/e*kr,1.,(h-hh(q+vec2(0.,e)))/e*kr));
       vec3 b2=brandung(q+vec2(0.,.4),D-.01,T);n=normalize(n+vec3(0.,0.,(br.x-b2.x)*5.2*smoothstep(110.,40.,dist)*smoothstep(1.1,.25,fwidth(q.y))));vec3 v=normalize(cameraPosition-p),so=normalize(uSo);
       vec3 r=reflect(-v,n);r.y=abs(r.y);vec3 hi=mix(uUn,uOb,pow(smoothstep(0.,.62,r.y),.75))*mix(1.,.62,uSee.w);if(uSpAn>.5){vec4 s=uSpM*vec4(q.x,uSee.x,q.y,1.);vec2 uv=s.xy/s.w+n.xz*vec2(.10,.15);vec3 sp=texture2D(uSp,clamp(uv,.002,.998)).rgb;hi=mix(hi,sp,smoothstep(110.,60.,dist));}
       float ti=smoothstep(.0,1.5,Ds),f=.03+.97*pow(1.-clamp(dot(n,v),0.,1.),5.);f=clamp(f*.9+.02,0.,mix(.4,.6,ti));
       vec3 g=mix(mix(vec3(.2,.27,.19),vec3(.045,.2,.2),smoothstep(.08,.6,Ds)),vec3(.010,.072,.105),ti);g=mix(g,vec3(.045,.085,.08)+g*.25,uSee.w*.8)*uHell;g+=vec3(.05,.22,.17)*uHell*br.x*4.*smoothstep(.2,.9,D);
       vec3 c=mix(g,hi,f);c+=uSoF*pow(max(dot(n,normalize(v+so)),0.),260.)*5.*(1.-uNass)*(1.-uSee.w)*smoothstep(.05,.4,D);
       // Schaum: Spitzen auf der Welle, die Schleppe dahinter, der Saum, der den Strand hinaufläuft
       float nah=smoothstep(150.,60.,dist),ko=ns2(q*vec2(1.3,2.2)+vec2(T*.12,-T*.4)),fz=dist<60.?spitze(q*vec2(1.5,2.1)+vec2(sin(T*.3)*.4,-T*.32)):.45,fk=ns2(q*vec2(3.1,4.7)+vec2(T*.5,-T*1.1))*.6+ns2(q*vec2(7.7,9.3)+vec2(-T*.6,T*.9))*.4,li=br.y*smoothstep(.18,.62,fk+br.y*.35)*1.3;li+=br.z*smoothstep(.3,.9,fz+ko*.45-.2)*.72;li=min(li,.35+.75*fk+br.y*.2);
       float saum=smoothstep(.052,.012,Ds)*smoothstep(.0,.006,Ds)*(.55+.5*ns2(q*vec2(3.,5.)))*(1.-uFlach*.5)+smoothstep(.11,.03,Ds)*smoothstep(.45,.9,fz)*.5*(1.-uFlach*.7);li=max(li,saum);
       li+=smoothstep(.68,.86,ns2(q*vec2(.09,.3)+vec2(T*.05,-T*.12))*.55+ns2(q*vec2(.5,1.3)+vec2(-T*.2,-T*.5))*.5)*smoothstep(.8,1.6,D)*(uSee.w*1.1+.12)*(.4+fz);
       // Ringe um Pferdebeine
       for(int i=0;i<6;i++){vec4 t=uTritt[i];if(t.z<=0.)continue;float r=distance(q,t.xy),al=T-t.w;if(al<0.||al>1.6||r>2.2)continue;float ri=smoothstep(.09,.0,abs(r-.15-al*.95))*(1.-al/1.6)*t.z;li+=ri*.85*(.6+.5*ko)+smoothstep(.3,.0,r)*(1.-al/.8)*t.z*step(al,.8)*.7*fz;c+=hi*ri*.3;}
       li=clamp(li,0.,1.)*nah;c=mix(c,vec3(.93,.96,.95)*(.55+.45*uHell)*mix(1.,.8,uSee.w)*(.86+.14*ko),li*.92);
       float a=max(smoothstep(.0,.05,Ds)*.34+smoothstep(.03,.42,Ds)*.6+f*.2,li);c=mix(c,uNebF,smoothstep(uNebN,uNebW,dist));
       gl_FragColor=vec4(c,clamp(a,0.,1.));
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
      }` })); this.netz.frustumCulled = false; this.netz.renderOrder = 22; this.netz.name = 'meer';
  }
  stelle(x: number, z: number) { const r = this.m * 2; this.netz.position.set(Math.round(x / r) * r, 0, Math.round(z / r) * r); this.netz.updateMatrixWorld(); }
  weg() { this.netz.parent?.remove(this.netz); this.netz.geometry.dispose(); (this.netz.material as THREE.Material).dispose(); }
}

// ---------------------------------------------------------------- Die ganze Region

/** Alles, was nur an der Küste steht. Es entsteht erst, wenn jemand hinfährt, und bleibt danach liegen. */
class KuestenWelt {
  gruppe = new THREE.Group(); fertig = false; karte: Kuestenkarte; land: Gelaende; meer: Meer; /** Was in diesem Bild an Halmen gezeichnet wird: Marschgras, Strandhafer oder beides */ halme: Pick<Teppich, 'netz' | 'voll' | 'stelle' | 'weg'>[]; private gras: Teppich[]; private hafer: Strandhafer[]; lampen: Lampe[] = []; kamine: V3[] = []; lauf: Generator<void> | null = null; tiere: KuestenTiere; bau: KuestenBau; private jz = JZ3; private zeit = -1; private reiter: [number, number] | null = null;
  constructor(public g: Guete) {
    const q = GUETEN[g]; this.karte = new Kuestenkarte(g === 'niedrig'); SEE_U.uKK.value = this.karte.farbe; SEE_U.uKH.value = this.karte.hoehen; this.land = new Gelaende(q, g, null as unknown as BodenWerte, KUESTENLAND); this.meer = new Meer(g);
    this.gras = q.teppiche.map((t, i) => new Teppich(this.karte.gras, { ...t, n: Math.round(t.n * (i ? .8 : .9)), feld: t.feld * (i ? 1 : 1.05), breit: t.breit * (i ? .9 : .85), hoch: i ? .34 : .29 })); this.hafer = [new Strandhafer(this.karte, g, false), new Strandhafer(this.karte, g, true)]; this.halme = [...this.gras, ...this.hafer];
    this.tiere = new KuestenTiere(g); this.bau = new KuestenBau(g); this.gruppe.add(this.bau.gruppe, this.land.gruppe, this.meer.netz, ...this.halme.map(t => t.netz), this.tiere.gruppe);
  }
  passt(g: Guete) { return this.g === g && this.jz === JZ3; }
  /** Rechnet die Region fertig. Läuft in Häppchen, während der Zug fährt. */
  *rechne(): Generator<void> { yield* this.karte.rechne(); yield; yield* strandkarteBau(this.karte); yield; yield* this.bau.rechne(); this.lampen = this.bau.lampen; this.kamine = this.bau.kamine; yield; yield* this.tiere.rechne(); this.fertig = true; }
  /** Rückt Meer und Halme unter die Kamera, stellt die Bauten auf Kamera und Spielminute und bewegt die Tiere. vx, vz ist die Blickrichtung. um: genaue Lage für die Tiere. Fehlt sie, kommt sie aus dem, was ohnehin je Bild geschrieben wird. */
  stelle(px: number, pz: number, vx: number, vz: number, jz: number, durch: THREE.Color, um?: { cam: THREE.Vector3; reiter: Reiter | null; min: number; wetter: Wetter3 }) {
    this.meer.stelle(px + vx * 6, pz + vz * 6); const u = px - KU, q = pz - kLin(px); this.halme = [];
    for (const l of [this.gras, this.hafer]) l.forEach((t, i) => { const a = i ? 30 : 9.4, r = i ? 46 : 15, h = l === this.hafer, an = h ? q + vz * a > 10 - r && q + vz * a < 68 + r && u + vx * a > 68 - r && u + vx * a < 742 + r : q + vz * a > 64 - r || u + vx * a < 78 + r || u + vx * a > 732 - r; t.netz.visible = an; if (!an) return; this.halme.push(t); t.stelle(px + vx * a, pz + vz * a, h ? this.karte : this.karte.gras, jz, durch, buehne.dicht, 8); });
    const t = WETTERWERT.uZeit.value, dt = this.zeit < 0 ? 0 : klemm(t - this.zeit, 0, .1), o = SICHTFREI.uRitt.value, a = this.reiter; this.zeit = t; let r: Reiter | null = um ? um.reiter : null; if (!um && o.w > 0) { r = { x: o.x, y: o.y - .85, z: o.z, v: a && dt ? Math.min(8, Math.hypot(o.x - a[0], o.z - a[1]) / dt) : 0 }; this.reiter = [o.x, o.z]; }
    const auge = um ? um.cam : this.auge.set(px, r ? r.y + 1.9 : kHoehe(px, pz) + 1.9, pz), min = um ? um.min : SEE.min; this.bau.stelle(auge, t, dt, min); this.tiere.blick = [vx, vz]; this.tiere.stelle(auge, r, t, dt, min, um ? um.wetter : SEE.wetter);
  }
  private auge = new THREE.Vector3();
  weg() { this.land.leeren(); this.meer.weg(); this.bau.weg(); this.tiere.weg(); for (const t of [...this.gras, ...this.hafer]) t.weg(); this.karte.weg(); this.gruppe.parent?.remove(this.gruppe); }
}

/** Stellt das Meer auf die Spieluhr. dt 0 springt, sonst gleitet der Spiegel. */
function seeStelle(s: { tag: number; min: number; wetter: string }, dt: number): void {
  SEE.min = s.min; SEE.wetter = s.wetter as Wetter3;
  const y = wasserstand(s), k = dt ? 1 - Math.exp(-dt * .8) : 1; SEE.y += (y - SEE.y) * k; let f = SEE.y; for (let i = 1; i < 16; i++) f = Math.max(f, tideHoehe(s.tag, s.min - i * 30, s.wetter) - i * .027); SEE.feucht += (f + .05 - SEE.feucht) * k; SEE.saum = tideHoehe(0, flutNr(s.tag, s.min) * TIDE - 95) + .06;
  SEE.sturm += ((s.wetter === 'gewitter' ? 1 : s.wetter === 'regen' ? .5 : s.wetter === 'wolken' ? .18 : 0) - SEE.sturm) * k; SEE_U.uSee.value.set(SEE.y, SEE.feucht, SEE.saum, SEE.sturm); SEE_U.uFlach.value = glatt(-.75, -1.1, SEE.y);
}

/** Wie die Leute an der Küste aussehen. */
Object.assign(KOPFBILD, {
  wiebke: { jacke: '#f2c230', haar: '#d9b06a', haut: '#eebf9b', hose: '#2f4f6a', unten: 'jeans', oben: 'regenjacke', frisur: 'zopf', schuerze: undefined, tuch: '#c8332c', breit: 1.08, sprossen: true, stiefel: '#2f6a4a' },
  schaffnerin: { jacke: '#23365a', haar: '#8a8f98', haut: '#e8b98f', hose: '#23262e', oben: 'jacke', frisur: 'kurz', hut: '#23365a', brille: true, alt: true, kragen: '#fff4df' },
  fiete: { jacke: '#e0533a', haar: '#e9c070', haut: '#f0c6a4', kind: true, oben: 'hoodie', unten: 'shorts', hose: '#3f6fa8', frisur: 'locken', sprossen: true },
  onno: { jacke: '#2f4f6a', haar: '#eceae4', haut: '#d9a27c', hose: '#4a3a30', oben: 'pulli', unten: 'jeans', bart: true, alt: true, hut: '#23262e', breit: 1.12, frisur: 'kurz' },
} as Record<string, MenschBild>);
