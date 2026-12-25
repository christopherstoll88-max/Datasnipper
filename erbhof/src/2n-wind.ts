// Wind und Gewitter. Eine Stärke, eine Richtung und ein Weg, den der Wind schon zurückgelegt hat, gelten für Bäume, Gras, Regen, Flocken, Laub und Rauch.

/** Richtung über dem Tal: aus Westen, leicht aus Norden. Bleibt fest, damit nichts springt. */
const WINDZUG = new THREE.Vector2(.92, .38).normalize(), WINDKRAFT: Record<Wetter3, number> = { sonne: .22, wolken: .44, regen: .62, gewitter: 1.3, schnee: .36, nebel: .06 };
/** Schreibt je Bild WETTERWERT.uWind: Richtung x und z, Stärke mit Böen, Weg. Bei ruhigem Bild steht die Uhr, dann steht auch der Wind. */
class Wind {
  k = .22; private zeit = 0; private lot = new THREE.Vector3(WINDZUG.y, 0, -WINDZUG.x); private q = new THREE.Quaternion(); private eins = new THREE.Quaternion();
  /** Böen: lange Atemzüge, darauf kurze Stöße. Im Sturm reißt es dazwischen fast ab. */
  static boe(t: number, k: number): number { const lang = .5 + .5 * Math.sin(t * .31 + Math.sin(t * .13) * 2.3), kurz = .5 + .5 * Math.sin(t * 1.07 + Math.sin(t * .41) * 1.9); return misch(.82, .5, klemm(k, 0, 1)) + (.34 + .34 * k) * lang * lang + .22 * kurz * lang; }
  /** Nebel im Flusstal: im Frühling und Herbst von der Dämmerung bis in den Vormittag, bei Regen dünner, im Sturm keiner. Am Nebeltag liegt er den ganzen Tag. */
  nebel(jz: number, wetter: Wetter3, min: number): void { const A = SONNE_AUF[jz], t = glatt(A - 110, A - 20, min) * (1 - glatt(A + 95, A + 215, min)), u = WELTLICHT.uSchw.value; u.x = Math.max([.72, .1, .8, 0][jz] * t * { sonne: 1, wolken: .85, regen: .4, gewitter: 0, schnee: .5, nebel: 1.2 }[wetter], wetter === 'nebel' ? .6 : 0); u.y = WETTERWERT.uZeit.value * .16 + WELTLICHT.uWind.value.w * .05; }
  /** Raureif: in klaren Nächten im Winter und in der zweiten Hälfte des Herbsts. Mit der Sonne taut er, um zehn ist er weg. */
  reif(jz: number, wetter: Wetter3, min: number): void { const kalt = jz === 3 ? 1 : jz === 2 && (Math.floor(SPUREN.heute) - 1) % SAISON >= SAISON / 2 ? .9 : 0; REIF.set(kalt * { sonne: 1, wolken: .55, nebel: .8, regen: 0, gewitter: 0, schnee: 0 }[wetter] * (1 - glatt(530, 600, min)), glatt(SONNE_AUF[jz] + 15, 610, min)); }
  schritt(l: Licht, wetter: Wetter3): number {
    const t = WETTERWERT.uZeit.value, dt = klemm(t - this.zeit, 0, .1), w = WELTLICHT.uWind.value; this.zeit = t; const ziel = WINDKRAFT[wetter]; this.k += (ziel - this.k) * (dt ? 1 - Math.exp(-dt * .8) : 1); const s = this.k * Wind.boe(t, this.k); w.set(WINDZUG.x, WINDZUG.y, s, w.w + (1.4 + 13 * s) * dt); PFERDEWIND.x = WINDZUG.x; PFERDEWIND.z = WINDZUG.y; PFERDEWIND.k = Math.min(1.25, s); // Mähne und Schweif gehen mit
    // Regen und Flocken treibt es schräg
    const neig = (o: THREE.Object3D, wi: number) => { if (o.visible) o.quaternion.copy(this.eins).multiply(this.q.setFromAxisAngle(this.lot, wi)); }; neig(l.nieder, Math.min(.62, s * .42)); neig(l.flocken, Math.min(.7, s * .8)); return dt;
  }
}
const WIND = new Wind();

/** Ein gezackter Blitz weit draußen, dahinter der helle Himmel. Er zeigt sich nur, während es leuchtet. */
class Gewitter {
  private netz: THREE.Mesh | null = null; private t = 9; private bis = 6; private warte: { t: number; abstand: number }[] = []; private uhr = 0; private alt = 0; private saat = 1; private u = { uHelle: { value: 0 } };
  /** Abstand des letzten Blitzes in Metern. */
  abstand = 0;
  private zuend(auge: THREE.Vector3 | null) {
    this.t = 0; this.saat++; const z = (i: number) => rausch(this.saat * 31.7 + i * 3.1); this.abstand = Math.round(400 + z(1) * z(2) * 3200); this.warte.push({ t: this.uhr + .5 + this.abstand / 340, abstand: this.abstand }); this.warte.sort((a, b) => a.t - b.t); if (!this.netz || !auge) return; const p: number[] = [], h: number[] = [], B = .34;
    const ast = (x: number, y: number, bis: number, b: number, zug: number, n: number) => { let k = 0; while (y > bis && k < 26) { const dy = 1.5 + z(n + k * 5) * 2.6, nx = x + (z(n + k * 7 + 2) - .5) * 4.4 + zug, ny = y - dy; p.push(x - b, y, 0, x + b, y, 0, nx + b, ny, 0, x - b, y, 0, nx + b, ny, 0, nx - b, ny, 0); for (let i = 0; i < 6; i++) h.push(1); if (b > .2 && z(n + k * 3 + 9) > .72) ast(nx, ny, ny - 6 - z(n + k) * 9, b * .45, (z(n + k + 4) > .5 ? 1 : -1) * 1.5, n + k * 13 + 60); x = nx; y = ny; b *= .96; k++; } };
    ast(0, 48, 2, B, (z(3) - .5) * .9, 11); p.push(-46, -6, -.5, 46, -6, -.5, 46, 78, -.5, -46, -6, -.5, 46, 78, -.5, -46, 78, -.5); for (let i = 0; i < 6; i++) h.push(0); const g = this.netz.geometry; g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('hell', new THREE.Float32BufferAttribute(h, 1));
    // Meist im Blickfeld, manchmal nur als Schein am Rand
    const v = this.blick, w = Math.atan2(v.z, v.x) + (z(5) - .5) * 1.1; this.netz.position.set(auge.x + Math.cos(w) * 88, -2, auge.z + Math.sin(w) * 88); this.netz.rotation.y = -w - Math.PI / 2;
  }
  private auge: THREE.Vector3 | null = null; private blick = new THREE.Vector3(0, 0, -1);
  /** Leuchtkurve: zwei kurze Schläge, dann ein Nachglimmen. */
  private static helle(t: number) { return t > .62 ? 0 : t < .07 ? 1 : t < .13 ? .25 : t < .22 ? .9 : .9 * Math.pow(1 - (t - .22) / .4, 2); }
  schritt(gr: THREE.Object3D, l: Licht, an: boolean, dt: number): void {
    this.uhr += dt; if (an && !this.netz) { this.netz = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'attribute float hell;varying float vH;varying vec2 vP;void main(){vH=hell;vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float uHelle;varying float vH;varying vec2 vP;void main(){float s=pow(max(0.,1.-length((vP-vec2(0.,34.))/vec2(44.,42.))),2.);gl_FragColor=vec4(mix(vec3(.42,.46,.72)*s*.55,vec3(2.6,2.7,3.2),vH)*uHelle,1.);}' })); this.netz.frustumCulled = false; this.netz.renderOrder = 41; }
    if (this.netz) { if (this.netz.parent !== gr) gr.add(this.netz); const c = l.kuppel.position; (this.auge ||= new THREE.Vector3()).copy(c); }
    // Wer von außen l.blitz hochsetzt, löst einen Schlag aus, sonst zählt die eigene Uhr
    if (dt > 0 && an) { this.bis -= dt; if (this.bis < 0 || l.blitz > this.alt + .5 && this.t > 1) { this.bis = 5 + rausch(this.saat * 7.7) * 13; this.zuend(this.auge); } } if (dt > 0) this.t += dt; const h = dt > 0 ? Gewitter.helle(this.t) : 0; this.alt = l.blitz = an ? h : 0; this.u.uHelle.value = h; if (this.netz) this.netz.visible = an && h > .01;
    // Der Donner kommt mit Verspätung, je weiter weg, desto leiser. Den Klang macht, wer zuhört
    while (this.warte.length && this.warte[0].t < this.uhr) { const d = this.warte.shift()!; window.dispatchEvent(new CustomEvent('donner', { detail: { abstand: d.abstand, laut: klemm(1.15 - d.abstand / 3600, .15, 1) } })); }
  }
  /** Blickrichtung der Kamera, damit die meisten Blitze zu sehen sind. */
  schau(x: number, z: number) { if (Math.hypot(x, z) > .01) this.blick.set(x, 0, z); }
}
const GEWITTER = new Gewitter();
