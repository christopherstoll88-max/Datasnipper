// Spuren im Schnee: Hufabdrücke und Schlittenkufen, die einen Spieltag liegen bleiben. Auf nassem Boden halten Abdrücke nur kurz, am Strand bis zur nächsten Welle.
// Gemerkt werden alle, gezeichnet nur die in der Nähe, in einem einzigen Netz.

type SpurArt = 0 | 1 | 2 | 3 | 4;
/** Merkt sich so viele Abdrücke, die ältesten fallen heraus. Ein langer Ausritt hinterlässt etwa 3000. */
const SPUR_VORRAT = 9000, SPUR_ZAHL: Record<Guete, number> = { hoch: 3600, mittel: 1800, niedrig: 700 }, /** Werte je Abdruck, Bilder nebeneinander */ SPUR_W = 10, SPUR_BILDER = 5;
/** Wie lange ein Abdruck hält, in Spieltagen: Huf im Schnee, Kufe im Schnee, Huf auf nassem Boden, Huf im feuchten und im trockenen Sand. */
const SPUR_DAUER = [1, 1, .03, .6, .45];
/** Uhr der Spuren: ganze Tage und der Teil des Tages, der schon um ist. */
const spielTag = (s: { tag: number; min: number }) => s.tag + s.min / 1440;

/** Farbe mit Deckkraft und Relief: Huf im Schnee, Kufe, Huf im Matsch, Huf im feuchten Sand, weiche Mulde im trockenen Sand. Oben im Bild ist vorn, die Deckkraft des Reliefs trägt die Tiefe. */
function spurBilder(): [THREE.Texture, THREE.Texture] {
  const k = 'spurfarbe'; const da = texturen.get(k); if (da) return [da, texturen.get('spurrelief')!]; const N = 64, B = N * SPUR_BILDER, farb = document.createElement('canvas'), rel = document.createElement('canvas'); farb.width = rel.width = B; farb.height = rel.height = N; const g = farb.getContext('2d')!, r = rel.getContext('2d')!, a = g.createImageData(B, N), b = r.createImageData(B, N), h = new Float32Array(B * N);
  // Tiefe an einer Stelle: 0 außen, 1 am Grund, unter 0 der aufgeworfene Rand
  const huf = (u: number, v: number) => { const x = (u - .5) * 2, y = (v - .54) * 2, q = Math.hypot(x / .62, y / (y < 0 ? .7 : .62)), kante = 1 - glatt(.82, 1, q), strahl = glatt(.2, .02, Math.abs(x) - (y + .12) * .2) * glatt(-.18, .02, y) * kante, wall = glatt(.92, 1.06, q) * glatt(1.42, 1.1, q); return kante * (.72 + .28 * glatt(.5, .75, q)) - strahl * .5 - wall * .34 * (.6 + .4 * Math.sin(Math.atan2(y, x) * 5)); }, kufe = (u: number) => { const x = Math.abs(u - .5) * 2; return (1 - glatt(.3, .44, x)) - glatt(.46, .56, x) * glatt(.86, .62, x) * .4; }, mulde = (u: number, v: number) => { const x = (u - .5) * 2, y = (v - .52) * 2, w = Math.atan2(y, x), q = Math.hypot(x / .74, y / .8) * (1 + .07 * Math.sin(w * 3 + 1) + .05 * Math.sin(w * 7)); return (1 - glatt(.15, .92, q)) * .9 - glatt(.74, .98, q) * glatt(1.3, 1, q) * .42; };
  for (let y = 0; y < N; y++) for (let x = 0; x < B; x++) { const n = Math.floor(x / N), u = (x % N + .5) / N, v = (y + .5) / N, t = n === 1 ? kufe(u) : n === 4 ? mulde(u, v) : huf(u, v), i = y * B + x; h[i] = -t * (n === 4 ? 1.5 : 1); const rauh2 = .94 + rausch(i) * .12, c = n === 2 ? [58, 44, 30] : n === 3 ? t > 0 ? [100 - 22 * t, 84 - 20 * t, 64 - 16 * t] : [206, 188, 156] : n === 4 ? t > 0 ? [156 - 44 * t, 128 - 40 * t, 90 - 32 * t] : [232, 212, 176] : t > 0 ? [186 - 46 * t, 188 - 40 * t, 196 - 30 * t] : [244, 247, 252], al = n === 2 ? klemm(t, 0, 1) * .62 : n === 3 ? t > 0 ? klemm(t * 2.2, 0, 1) * .86 : klemm(-t * 2.6, 0, 1) * .72 : n === 4 ? t > 0 ? klemm(t * 1.15, 0, 1) * .8 : klemm(-t * 2, 0, 1) * .4 : t > 0 ? klemm(t * 1.5, 0, 1) * (n ? .62 : .92) : klemm(-t * 2.6, 0, 1) * .8; for (let e = 0; e < 3; e++) a.data[i * 4 + e] = Math.min(255, c[e] * rauh2); a.data[i * 4 + 3] = al * 255; }
  for (let y = 0; y < N; y++) for (let x = 0; x < B; x++) { const m = Math.floor(x / N) * N, q = (i: number, j: number) => h[klemm(j, 0, N - 1) * B + klemm(i, m, m + N - 1)], dx = (q(x - 1, y) - q(x + 1, y)) * 2.4, dy = (q(x, y + 1) - q(x, y - 1)) * 2.4, l = Math.hypot(dx, dy, 1), i = (y * B + x) * 4; b.data[i] = (dx / l * .5 + .5) * 255; b.data[i + 1] = (dy / l * .5 + .5) * 255; b.data[i + 2] = (1 / l * .5 + .5) * 255; b.data[i + 3] = 128 + 127 * klemm(-h[y * B + x], 0, 1); }
  g.putImageData(a, 0, 0); r.putImageData(b, 0, 0); const t1 = new THREE.CanvasTexture(farb), t2 = new THREE.CanvasTexture(rel); t1.colorSpace = THREE.SRGBColorSpace; t1.anisotropy = t2.anisotropy = 4; texturen.set(k, t1); texturen.set('spurrelief', t2); return [t1, t2];
}

class Spuren {
  /** Je Abdruck: x, z, Richtung, Breite, Länge, Tag, Art, Höhe des Bodens und seine Neigung in x und z. Die letzten drei kommen beim ersten Zeichnen dazu. */
  private d = new Float64Array(SPUR_VORRAT * SPUR_W); private n = 0; private kopf = 0; private netz: THREE.InstancedMesh | null = null; private alter: THREE.InstancedBufferAttribute | null = null; private voll = 0; private ort: [number, number] = [1e9, 1e9]; private jetzt = 0; private stand = 0; private jz = -1; private letzte = new Map<string, [number, number, number]>(); /** Welcher Abdruck auf welchem Platz im Netz liegt */ private zeile: Int32Array = new Int32Array(0); private wasch = 0; private zug = 0;
  /** Setzt das Wetter in Natur.stelle: fällt Schnee, verweht alles schneller. */
  schneit = false; nassJetzt = false;
  private get schnee() { return JZ3 === 3; }
  get anzahl() { return this.n; }
  /** So viele Abdrücke sind an der Stelle im Umkreis noch zu sehen. */
  zahlBei(x: number, z: number, r: number): number { let k = 0; for (let i = 0; i < this.n; i++) { const o = i * SPUR_W; if (Math.hypot(this.d[o] - x, this.d[o + 1] - z) < r && this.kraft(o) > .02) k++; } return k; }
  /** Deckkraft: voll, im letzten Drittel der Dauer schwindend. */
  private kraft(o: number): number { const t = this.d[o + 5], a = (this.jetzt - t) / SPUR_DAUER[this.d[o + 6]]; return a < -.001 || a >= 1 ? 0 : 1 - glatt(.66, 1, a); }
  private merke(x: number, z: number, blick: number, b: number, l: number, tag: number, art: SpurArt) {
    if (tag >= this.jetzt || tag < this.jetzt - 1 || JZ3 !== this.jz) this.uhr(tag); /* Ältere Abdrücke vom selben Tag lassen die Uhr stehen */ const o = this.kopf * SPUR_W, d = this.d; d[o] = x; d[o + 1] = z; d[o + 2] = blick; d[o + 3] = b; d[o + 4] = l; d[o + 5] = tag; d[o + 6] = art; d[o + 7] = NaN; const alt = this.kopf < this.n; this.kopf = (this.kopf + 1) % SPUR_VORRAT; this.n = Math.min(SPUR_VORRAT, this.n + (alt ? 0 : 1));
    if (this.netz && Math.hypot(x - this.ort[0], z - this.ort[1]) < (x > 300 ? 70 : 40) && this.voll < this.netz.instanceMatrix.count) { this.leg(this.voll++, o); this.netz.count = this.voll; } }
  /** Ein Hufabdruck. groesse ist die Größe des Pferds, 1 ist ein Großpferd. */
  huf(x: number, z: number, blick: number, groesse: number, tag: number): void {
    const meer = x > 300; if (!meer && !this.schnee && !this.nassJetzt) return; const a = bodenArt(x, z), y = meer ? kHoehe(x, z) : 0; if (a === 'wasser' || !(meer && a === 'sand') && !this.schnee && (!this.nassJetzt || a !== 'erde' && a !== 'gras' && a !== 'laub')) return;
    // Am Strand zählt, wie feucht der Sand ist. Unter der Flutmarke bleibt auch im Winter kein Schnee liegen
    const art: SpurArt = meer && a === 'sand' ? y < SEE.feucht + .13 ? 3 : this.schnee && y > SEE.feucht + .22 ? 0 : 4 : this.schnee ? 0 : 2, b = .15 * groesse * (art === 4 ? 1.32 : 1); for (let i = 1; i <= Math.min(12, this.n); i++) { const o = ((this.kopf - i + SPUR_VORRAT) % SPUR_VORRAT) * SPUR_W; if (Math.hypot(this.d[o] - x, this.d[o + 1] - z) < b * .35) return; }
    this.merke(x, z, blick, b, b * 1.12, tag, art);
  }
  /** Beide Kufen eines Schlittens, der bei (x, z) in Richtung blick fährt. wer unterscheidet mehrere Schlitten. */
  kufe(x: number, z: number, blick: number, tag: number, wer = '', spur = .3): void {
    if (!this.schnee) return; const a = this.letzte.get(wer), w = a ? Math.hypot(x - a[0], z - a[1]) : 9; if (w < .34) return; this.letzte.set(wer, [x, z, blick]); if (!a || w > 2.4) return; const mx = (x + a[0]) / 2, mz = (z + a[1]) / 2, r = Math.atan2(-(z - a[1]), x - a[0]); if (bodenArt(mx, mz) === 'wasser') return;
    for (const s of [-1, 1]) this.merke(mx - Math.sin(r) * spur * s, mz - Math.cos(r) * spur * s, r, .085, w * 1.06, tag, 1);
  }
  /** Stellt die Uhr und räumt weg, was älter ist als ein Spieltag. Fällt Schnee, altert alles anderthalbmal so schnell. */
  tag(tag: number): void { this.uhr(tag); }
  /** Der zuletzt gemeldete Spieltag, für alle, die nur Figuren stellen und den Spielstand nicht kennen. */
  get heute(): number { return this.jetzt; }
  private uhr(tag: number) {
    if (JZ3 !== this.jz) { this.jz = JZ3; this.n = this.kopf = this.voll = 0; if (this.netz) this.netz.count = 0; }
    const dt = tag - this.jetzt; if (dt < -.5) { this.n = this.kopf = this.voll = 0; this.jetzt = tag; return; } if (dt <= 0) return; if (this.schneit && dt < 3) for (let i = 0; i < this.n; i++) this.d[i * SPUR_W + 5] -= dt * .5; this.jetzt = tag;
    if (tag - this.stand > .02) { this.stand = tag; let k = 0; const m = this.n, von = m === SPUR_VORRAT ? this.kopf : 0, neu = new Float64Array(this.d.length); for (let i = 0; i < m; i++) { const o = ((von + i) % SPUR_VORRAT) * SPUR_W; if (this.kraft(o) > 0) neu.set(this.d.subarray(o, o + SPUR_W), k++ * SPUR_W); } this.d = neu; this.n = k; this.kopf = k % SPUR_VORRAT; this.ort[0] = 1e9; }
  }
  private M = new THREE.Matrix4(); private X = new THREE.Vector3(); private Y = new THREE.Vector3(); private Z = new THREE.Vector3();
  /** Legt Abdruck o auf Platz i des Netzes, flach auf den Hang. */
  private leg(i: number, o: number) {
    const d = this.d, x = d[o], z = d[o + 1], e = .12; if (d[o + 7] !== d[o + 7]) { d[o + 7] = reitHoehe(x, z); d[o + 8] = reitHoehe(x - e, z) - reitHoehe(x + e, z); d[o + 9] = reitHoehe(x, z - e) - reitHoehe(x, z + e); } const y = d[o + 7], Y = this.Y.set(d[o + 8], 2 * e, d[o + 9]).normalize(), X = this.X.set(Math.cos(d[o + 2]), 0, -Math.sin(d[o + 2])); X.addScaledVector(Y, -X.dot(Y)).normalize(); const Z = this.Z.crossVectors(X, Y), l = d[o + 4], b = d[o + 3];
    this.M.set(X.x * l, Y.x, Z.x * b, x, X.y * l, Y.y, Z.y * b, y + .012, X.z * l, Y.z, Z.z * b, z, 0, 0, 0, 1); this.netz!.setMatrixAt(i, this.M); this.netz!.instanceMatrix.needsUpdate = true; this.alter!.setXY(i, d[o + 6], this.kraft(o)); this.alter!.needsUpdate = true; this.zeile[i] = o;
  }
  /** Das Meer wischt weg, was es erreicht: Was im Bild liegt, verläuft in einer halben Sekunde, der Rest wird nach und nach durchgesehen. */
  private wische(): void {
    const d = this.d, t = WETTERWERT.uZeit.value; if (t === this.zug) return; const dt = klemm(t - this.zug, 0, .1); this.zug = t; let neu = false; if (this.alter) for (let i = 0; i < this.voll; i++) { const o = this.zeile[i]; if (d[o + 6] < 3 || d[o] < 300) continue; const k = this.alter.getY(i); if (k <= 0 || d[o + 7] > SEE.y + .12 || d[o + 7] > SEE.y + kAuflauf(d[o], t) - .004) continue; const w = Math.max(0, k - dt * 2.2); this.alter.setY(i, w); neu = true; if (!w) d[o + 5] = -99; } if (neu) this.alter!.needsUpdate = true;
    for (let k = Math.min(160, this.n); k > 0; k--) { this.wasch = (this.wasch + 1) % this.n; const o = this.wasch * SPUR_W; if (d[o + 6] > 2 && d[o + 7] < SEE.y - .06) d[o + 5] = -99; }
  }
  /** Sucht heraus, was um (x, z) liegt. Läuft je Bild, rechnet aber nur, wenn sich der Ort oder die Uhr merklich ändert. */
  stelle(gr: THREE.Object3D, x: number, z: number, d: number): void {
    const max = SPUR_ZAHL[buehne.guete]; if (!this.n) { if (this.netz) this.netz.visible = false; return; } if (this.netz && (this.netz.parent !== gr || this.netz.instanceMatrix.count !== max)) { this.netz.parent?.remove(this.netz); this.netz.geometry.dispose(); this.netz.dispose(); this.netz = null; }
    if (!this.netz) { const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); g.rotateY(-Math.PI / 2); this.alter = new THREE.InstancedBufferAttribute(new Float32Array(max * 2), 2); this.alter.setUsage(THREE.DynamicDrawUsage); g.setAttribute('spur', this.alter); this.zeile = new Int32Array(max); this.netz = new THREE.InstancedMesh(g, spurStoff(), max); this.netz.frustumCulled = false; this.netz.receiveShadow = true; this.netz.renderOrder = 1; gr.add(this.netz); this.ort[0] = 1e9; }
    this.netz.visible = true; const meer = x > 300; if (meer) this.wische(); if (Math.hypot(x - this.ort[0], z - this.ort[1]) < (meer ? 7 : 4) && this.voll < max) return; this.ort = [x, z]; const R = meer ? buehne.guete === 'niedrig' ? 46 : 74 : klemm(d * 1.6, 20, 34); let k = 0; const l: [number, number][] = []; for (let i = 0; i < this.n; i++) { const o = i * SPUR_W, w = Math.hypot(this.d[o] - x, this.d[o + 1] - z); if (w < R) l.push([w, o]); } if (l.length > max * .9) l.sort((a, b) => a[0] - b[0]); for (const [, o] of l) { if (k >= max * .9) break; if (this.kraft(o) > 0) this.leg(k++, o); } this.voll = k; this.netz.count = k;
  }
}
/** Durchsichtige Abdrücke, die Licht, Schatten und Dunst wie der Boden bekommen. */
function spurStoff(): THREE.Material {
  const [f, r] = spurBilder(), m = new THREE.MeshStandardMaterial({ map: f, normalMap: r, roughness: .9, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
  // Im feuchten Sand steht das Wasser im Abdruck: je näher am Saum, desto voller, und es spiegelt den Himmel
  m.onBeforeCompile = s => { weltStoff(s); Object.assign(s.uniforms, { uSee: SEE_U.uSee, uOb: SPIEGEL.uOb, uUn: SPIEGEL.uUn, uHell: SPIEGEL.uHell }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 spur;varying float vStark,vArt;varying vec3 vSo;').replace('#include <uv_vertex>', `#include <uv_vertex>\nvStark=spur.y;vArt=spur.x;vMapUv.x=(clamp(vMapUv.x,.01,.99)+spur.x)/${SPUR_BILDER}.;vNormalMapUv.x=vMapUv.x;`).replace('#include <project_vertex>', '#include <project_vertex>\nvSo=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vStark,vArt;varying vec3 vSo;uniform vec4 uSee;uniform vec3 uOb,uUn;uniform float uHell;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a*=vStark;float tiefe=max(0.,texture2D(normalMap,vNormalMapUv).a*2.-1.),voll=vArt>2.5&&vArt<3.5?smoothstep(.2,.05,vSo.y-uSee.x)*smoothstep(.5,.72,tiefe-.55*(.42-vMapUv.y)+.22*smoothstep(.12,.0,vSo.y-uSee.x)):0.;diffuseColor.a=mix(diffuseColor.a,min(1.,vStark),voll*.8);diffuseColor.rgb*=1.-.45*voll;').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.08,voll);').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize(mix(normal,normalize(vNormal),voll));').replace('#include <emissivemap_fragment>', 'if(voll>.01){float vy=clamp(normalize(cameraPosition-vSo).y,0.,1.);vec3 hi=mix(uUn,uOb,.6*clamp(vy/.55,0.,1.))*uHell;totalEmissiveRadiance+=mix(hi,vec3(dot(hi,vec3(.3,.55,.15))),.55)*voll*(.07+.7*pow(1.-vy,3.));}'); };
  m.customProgramCacheKey = () => 'spur'; return m;
}
const SPUREN = new Spuren();

const hufV = new THREE.Vector3(), HUF_OBEN = new WeakMap<PferdFigur, number>();
/** Wird für jeden Huf gerufen, der gerade aufsetzt, auch im Wasser. Wer es braucht, trägt sich hier ein. */
let beiTritt: ((x: number, z: number, f: PferdFigur) => void) | null = null;
/** Prüft je Bild, welcher Huf gerade aufgesetzt hat, und drückt ihn ein. Nach f.pose aufrufen, tag kommt aus spielTag(s). Die Hufknochen ruhen in fester Höhe über der Sohle. */
function hufAbdruck(f: PferdFigur, spuren: Spuren = SPUREN, tag = spuren.heute): void {
  if (JZ3 !== 3 && !spuren.nassJetzt && f.position.x < 300) return; let oben = HUF_OBEN.get(f) ?? 0; const alt = oben, m = f.children[0]?.scale.x || PFERD_MASS; f.updateMatrixWorld(true);
  [9, 12, 16, 20].forEach((k, i) => { const v = hufV.setFromMatrixPosition(f.knochen[k].matrixWorld), wx = v.x, wz = v.z; f.worldToLocal(v); const h = v.y / m - f.gelenk[k][1], bit = 1 << i; if (h > .03) oben |= bit; else if (h < .012 && oben & bit) { oben &= ~bit; const c = Math.cos(f.rotation.y), s = Math.sin(f.rotation.y), vor = .07 * m; spuren.huf(wx + c * vor, wz - s * vor, f.rotation.y + (rausch(wx * 7 + wz) - .5) * .16, m / PFERD_MASS * (i > 1 ? .94 : 1), tag); beiTritt?.(wx + c * vor, wz - s * vor, f); } }); if (oben !== alt) HUF_OBEN.set(f, oben);
}
