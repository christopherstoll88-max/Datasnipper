// Lichterfest: In den letzten sieben Tagen des Winters hängen Lichterketten an Traufen und über dem Dorfplatz, in den Fenstern stehen Kerzen, auf dem Platz und am Hof brennen Feuerkörbe.

/** Die letzten sieben Tage des Winters. */
const lichterfest = (s: Spielstand): boolean => jahreszeit(s) === 3 && (s.tag - 1) % SAISON >= SAISON - 7;
/** Feuerkörbe auf dem Dorfplatz, im Dorfmaß. Frei von Bänken, Kübeln und Ständen, die Einfahrt bleibt offen. */
const FEUER_DORF: Ort[] = [pol(.27, 7), pol(2.2, 7.1), pol(3.22, 6.7), pol(4, 7), pol(5.0, 6.5)];
/** Ketten quer über den Platz, von Haus zu Haus. */
const KETTEN_DORF: [string, string][] = [['gasthof', 'obst'], ['baecker', 'arzt'], ['linden', 'waesche'], ['schmiede', 'post'], ['schule', 'kraemer']];
interface Funde { traufen: [THREE.Vector3, THREE.Vector3][]; fenster: { p: THREE.Vector3; n: THREE.Vector3 }[] }
/** Liest aus einem fertigen Bauteil heraus, wo Traufen und Fensterscheiben sind. So hängt alles auch an Häusern, die später dazukommen. vorn: Richtung, aus der man schaut. */
function traufenUndFenster(f: Form, vorn: (x: number, z: number) => [number, number]): Funde {
  const aus: Funde = { traufen: [], fenster: [] }, v = (q: number[], i: number) => new THREE.Vector3(q[i * 3], q[i * 3 + 1], q[i * 3 + 2]);
  for (const m of ['ziegel', 'schiefer', 'stroh', 'glas'] as Muster[]) { const l = f.lagen.get(m); if (!l) continue; const n = l.p.length / 3; for (let i = 0; i + 5 < n;) {
    const a = v(l.p, i), b = v(l.p, i + 1), c = v(l.p, i + 2); if (a.distanceToSquared(v(l.p, i + 3)) > 1e-8 || c.distanceToSquared(v(l.p, i + 4)) > 1e-8) { i += 3; continue; } i += 6; const no = b.clone().sub(a).cross(c.clone().sub(a)).normalize(), mi = a.clone().add(c).multiplyScalar(.5), [vx, vz] = vorn(mi.x, mi.z), zu = no.x * vx + no.z * vz;
    if (m === 'glas') { if (Math.abs(no.y) < .2 && zu > .5 && c.y - a.y > .2 && b.distanceTo(a) > .1) { const p = a.clone().add(b).multiplyScalar(.5); if (!aus.fenster.some(q => q.p.distanceTo(p) < .3)) aus.fenster.push({ p, n: no }); } } else if (Math.abs(a.y - b.y) < .02 && c.y > a.y + .3 && zu > .3 && a.distanceTo(b) > .9) aus.traufen.push([a, b]); } }
  return aus;
}
class Lichterfest {
  gr: THREE.Group | null = null; lampen: Lampe[] = []; an = false; private key = ''; private klotz: Klotz[] = []; private u = { uZeit: WETTERWERT.uZeit, uWind: WELTLICHT.uWind, uWK: { value: null as THREE.Texture | null }, uAn: { value: 1 } };
  /** Baut auf und ab. Aufruf bei jedem Abgleich mit dem Spielstand, gerechnet wird nur bei Änderung. */
  baue(s: Spielstand): void {
    this.an = lichterfest(s); const key = this.an ? [buehne.guete, dorfStufe, HOFBREITE, s.bauten.map(b => [b.art, b.x, b.y, b.ok, b.arbeit].join(':')).join()].join('|') : ''; if (key === this.key) return; this.key = key; if (this.gr) { this.gr.parent?.remove(this.gr); leere(this.gr); this.gr = null; } this.lampen = []; this.klotz = []; if (!key) return;
    this.u.uWK.value = wolkenKarte(); this.gr = new THREE.Group(); this.gr.add(...this.dorf(), ...this.hof(s));
  }
  /** Feuerkörbe als feste Körper für das Reiten. */
  kloetze(): Klotz[] { return this.klotz; }
  private teil(tu: (t: { f: Form; licht: (p: THREE.Vector3 | V3, gr: number, art: 0 | 1 | 2 | 3) => void; kette: (a: V3, b: V3, durch: number, draht?: boolean) => void; kerze: (p: V3, boden?: boolean) => void; feuer: (x: number, y: number, z: number) => void }) => void): THREE.Object3D[] {
    const f = new Form(), a: number[] = [], b: number[] = [], karg = buehne.guete === 'niedrig', weit = karg ? .34 : .21; let n = 0;
    const licht = (p: THREE.Vector3 | V3, gr: number, art: 0 | 1 | 2 | 3) => { const [x, y, z] = Array.isArray(p) ? p : p.toArray(); a.push(x, y, z, gr); b.push(...farbe3(art ? '#ffa640' : ['#ffd078', '#ffc05a', '#ffdc9a'][n % 3]), art + rausch(n * 3.3) * .98); n++; };
    const kette = (p: V3, q: V3, durch: number, draht = true) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]), N = Math.max(3, Math.round(l / weit)), o = (t: number): V3 => [misch(p[0], q[0], t), misch(p[1], q[1], t) - 4 * t * (1 - t) * durch, misch(p[2], q[2], t)]; if (draht) { const D = karg ? 6 : Math.ceil(l / 1.3); for (let i = 0; i < D; i++) f.stab('glatt', '#3a3a36', o(i / D), o((i + 1) / D), .011, 3); } for (let i = 0; i < N; i++) { const e = o((i + .5) / N); licht([e[0], e[1] - .035, e[2]], .17, 0); } for (let i = 1; i < l / 3; i++) { const e = o(i * 3 / l); this.lampen.push({ x: e[0], y: e[1], z: e[2], s: .26 }); } };
    const kerze = (p: V3, boden = false) => { const h = boden ? .13 : .085, r = boden ? .034 : .02; f.dreh('glatt', '#f6eeda', p[0], p[1], p[2], [[r, 0], [r * .94, h], [0, h]], 5); licht([p[0], p[1] + h, p[2]], boden ? .15 : .12, 1); };
    const feuer = (x: number, y: number, z: number) => { f.dreh('glatt', '#2a2723', x, y, z, [[.05, .16], [.17, .2], [.2, .24]], 8); for (let i = 0; i < 8; i++) { const w = i / 8 * 6.283, c = Math.cos(w), t = Math.sin(w); if (i % 2 === 0) f.stab('glatt', '#2a2723', [x + c * .2, y, z + t * .2], [x + c * .1, y + .2, z + t * .1], .014, 3); f.stab('glatt', '#2a2723', [x + c * .17, y + .2, z + t * .17], [x + c * .24, y + .48, z + t * .24], .012, 3); } f.dreh('glatt', '#2a2723', x, y, z, [[.225, .46], [.245, .46], [.245, .49], [.225, .49]], 8);
      for (let i = 0; i < 5; i++) { const w = i * 1.3 + x, c = Math.cos(w) * .13, t = Math.sin(w) * .13; f.stab('glatt', i % 2 ? '#5a3a22' : '#3c2a1c', [x - c, y + .25 + i * .035, z - t], [x + c, y + .31 + i * .035, z + t], .04, 5); } f.kugel('glatt', '#ff7a1e', x, y + .29, z, .13, .06, 6); licht([x, y + .3, z], .72, 2); licht([x + .05, y + .3, z - .04], .5, 2); if (!karg) for (let i = 0; i < 7; i++) licht([x + (rausch(i + x) - .5) * .2, y + .5, z + (rausch(i * 3 + z) - .5) * .2], .035, 3); this.lampen.push({ x, y: y + 1.05, z, s: .58, feuer: true }); this.klotz.push({ x, z, r: .3 }); };
    tu({ f, licht, kette, kerze, feuer }); const g = f.gruppe(false), sp = new THREE.InstancedBufferGeometry(); sp.setAttribute('position', new THREE.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], 3)); sp.setIndex([0, 1, 2, 0, 2, 3]); sp.setAttribute('a', new THREE.InstancedBufferAttribute(new Float32Array(a), 4)); sp.setAttribute('b', new THREE.InstancedBufferAttribute(new Float32Array(b), 4)); sp.instanceCount = n;
    const box = new THREE.Box3(); for (let i = 0; i < n; i++) box.expandByPoint(new THREE.Vector3(a[i * 4], a[i * 4 + 1], a[i * 4 + 2])); sp.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); sp.boundingSphere.radius += 1; sp.boundingBox = box; const m = new THREE.Mesh(sp, this.stoff()); m.renderOrder = 7; return [g, m];
  }
  private st: THREE.ShaderMaterial | null = null;
  /** Ein Stoff für Birnchen, Kerzenflamme, Feuer und Funken, unterschieden durch die ganze Zahl in b.w. Kern deckt, Schein kommt dazu. */
  private stoff(): THREE.ShaderMaterial {
    return this.st ||= new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: `attribute vec4 a,b;uniform vec4 uWind;uniform float uZeit;varying vec2 vU;varying vec3 vF;varying float vP,vK;void main(){vK=floor(b.w);vP=fract(b.w);vF=b.rgb;vec3 c=a.xyz,r=vec3(viewMatrix[0].x,viewMatrix[1].x,viewMatrix[2].x),h=vK<.5||vK>2.5?vec3(viewMatrix[0].y,viewMatrix[1].y,viewMatrix[2].y):vec3(0.,1.,0.);vec2 q=position.xy;float s=a.w;vU=q*2.;
        if(vK<.5){c.xz+=uWind.xy*sin(uZeit*1.7+c.x*1.3+c.z*.9)*.03*uWind.z;s*=1.+max(0.,length(cameraPosition-c)-9.)*.035;}
        else if(vK<2.5){q.y+=.36;c.xz+=uWind.xy*max(q.y,0.)*s*uWind.z*(vK>1.5?.55:.2);}
        else{float t=fract(uZeit*(.22+.3*vP)+vP*7.);c.y+=t*1.25;c.xz+=uWind.xy*uWind.z*t*t*1.4+vec2(sin(uZeit*2.+vP*40.),cos(uZeit*1.7+vP*31.))*.1*t;s*=1.-t*.7;vP=t;}
        gl_Position=projectionMatrix*viewMatrix*vec4(c+(r*q.x+h*q.y)*s,1.);}`,
      fragmentShader: `uniform sampler2D uWK;uniform float uZeit,uAn;varying vec2 vU;varying vec3 vF;varying float vP,vK;void main(){float d=length(vU);vec3 c;float al;
        if(vK<.5){float k=smoothstep(.34,.22,d),w=.88+.12*sin(uZeit*2.3+vP*40.);al=k;c=mix(vF*1.25,vec3(1.5,1.35,1.05),smoothstep(.24,.02,d))*k+vF*pow(max(0.,1.-d),2.6)*uAn*.55*w*(1.-k);}
        else if(vK<2.5){float g=step(1.5,vK),y=(vU.y+.72)/mix(1.15,1.6,g),n=texture2D(uWK,vec2(vU.x*.22+vP*5.,y*.2-uZeit*mix(.1,.34,g))).r-.5;float x=vU.x+n*mix(.25,1.1,g)*max(y,0.)+sin(uZeit*7.+vP*50.)*.05*max(y,0.);float br=mix(.2,.52,g)*pow(clamp(y,0.,1.),.45)*(1.-clamp(y,0.,1.))*1.75,f=y<0.||y>1.?0.:smoothstep(0.,mix(.09,.2,g),br-abs(x)+n*.12*g);float hei=clamp(f*(1.15-y*.75),0.,1.);
          al=f*mix(.95,.75*(1.-y*.5),g);c=mix(vec3(1.5,.36,.05),vec3(1.7,1.3,.6),hei)*al+vF*pow(max(0.,1.-length(vU-vec2(0.,-.3))),2.4)*uAn*mix(.8,.62,g)*(.86+.14*sin(uZeit*11.+vP*30.)*sin(uZeit*6.3+vP*9.));}
        else{al=0.;c=vec3(1.6,.7,.2)*smoothstep(1.,.2,d)*(1.-vP);}
        if(al+c.r<.004)discard;gl_FragColor=vec4(c,al);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
  }
  private dorf(): THREE.Object3D[] {
    return this.teil(({ f, licht, kette, kerze, feuer }) => {
      const lage: DorfLage = { jz: 3, n: i => dorfStufe >= i }, alt = FEIN, wo = (u: number, y: number, v: number): V3 => { const [x, z] = weltOrt(u, v); return [x, DORF_Y + y, z]; }, fern = new Form(), bau = (o: V3, tu: DorfBauer) => { FEIN = 0; for (const q of tu(fern, true, lage)) { const [x, z] = weltOrt(o[0], o[1]); fern.in(x, DORF_Y, z, o[2], q); } FEIN = alt; };
      for (const H of DORF_HAEUSER) bau(hausOrt(H), hausBauer(H)); bau(RATHAUS_ORT, rathausBauer); const [mx, mz] = DORF_ORT, q = traufenUndFenster(fern, (x, z) => { const l = Math.hypot(mx - x, mz - z) || 1; return [(mx - x) / l, (mz - z) / l]; });
      for (const [a, b] of q.traufen) if (a.y < DORF_Y + 3.4) kette([a.x, a.y - .03, a.z], [b.x, b.y - .03, b.z], .05, false); for (const e of q.fenster) if (e.p.y < DORF_Y + 3) kerze([e.p.x + e.n.x * .055, e.p.y - .01, e.p.z + e.n.z * .055]);
      const mitte = (id: string): V3 => { const H = DORF_HAEUSER.find(q => q.id === id)!, [u, v] = ausLokal(hausOrt(H), 0, H.t / 2 + .14); return wo(u, H.h + .12, v); }; for (const [a, b] of KETTEN_DORF) kette(mitte(a), mitte(b), .34);
      for (const [u, v] of FEUER_DORF) feuer(...wo(u, 0, v)); const rand = dorfStufe >= 1 ? .55 : .16; for (let i = 0; i < 11; i++) { const [u, v] = pol(i / 11 * 6.283 + .2, 1.3); kerze(wo(u, rand, v), true); }
      // Der Festbaum trägt seine Kette in Spiralen, oben sitzt der größte Schein
      const [bx, bz] = weltOrt(...FESTBAUM), g = .98 * (.88 + rausch(bx + bz * 7) * .26), n = buehne.guete === 'niedrig' ? 40 : 84; for (let i = 0; i < n; i++) { const t = i / (n - 1), w = i * .52, r = (.84 * (1 - t) + .12) * g; licht([bx + Math.cos(w) * r, DORF_Y + (.42 + 2.36 * t) * g, bz + Math.sin(w) * r], .16, 0); } licht([bx, DORF_Y + 2.98 * g, bz], .5, 0); for (const k of [-1, 1]) this.lampen.push({ x: bx + k * 1.1, y: DORF_Y + 1.4, z: bz + k * .6, s: .18 });
    });
  }
  private hof(s: Spielstand): THREE.Object3D[] {
    return this.teil(({ f, licht, kette, kerze, feuer }) => {
      void f; const alt = FEIN, frei = (x: number, z: number, r: number) => !s.bauten.some(b => x > b.x - r && x < b.x + b.w + r && z > b.y - r && z < b.y + b.h + r), wege = hofWege(s), amWeg = (x: number, z: number) => wege.some(p => p.some(([a, b]) => Math.hypot(a - x, b - z) < .55));
      for (const b of s.bauten) { if (b.arbeit || !b.ok) continue; if (b.art === 'baum') { for (let i = 0; i < 16; i++) { const w = i * 2.4, h = (i + .5) / 16; licht([b.x + .5 + Math.cos(w) * .56 * Math.sin(h * 3), .82 + h * .72, b.y + .5 + Math.sin(w) * .56 * Math.sin(h * 3)], .15, 0); } continue; }
        if (!HOCH3[b.art] || BAUTEN[b.art]?.deko) continue; const q = new Form(); FEIN = 0; q.in(b.x, 0, b.y, 0, () => BAUBILD[b.art]?.(q, b.w, b.h, b, s)); FEIN = alt; const e = traufenUndFenster(q, () => [0, 1]); for (const [a, c] of e.traufen) if (a.y > .6 && a.y < 3) kette([a.x, a.y - .03, a.z], [c.x, c.y - .03, c.z], .04, false); for (const w of e.fenster) if (w.p.y < 2.6) kerze([w.p.x + w.n.x * .055, w.p.y - .01, w.p.z + w.n.z * .055]);
        for (const k of [-.42, .42]) { const x = b.x + b.w / 2 + k, z = b.y + b.h + .1; if (frei(x, z + .1, 0)) kerze([x, 0, z], true); } }
      // Drei Feuerkörbe: beiderseits des Tors und vor dem Wohnhaus, dort, wo Platz ist
      const h = s.bauten.find(b => b.art === 'haus'), orte: Ort[] = []; for (const [x0, z0] of [[5.2, 13.2], [8.4, 13.2], h ? [h.x + h.w + .5, h.y + h.h + .5] : [4, 12]]) { let best: Ort | null = null, d = 9; for (let i = 0; i < 60; i++) { const r = Math.sqrt(i / 60) * 2.6, w = i * 2.4, x = x0 + Math.cos(w) * r, z = Math.min(13.4, z0 + Math.sin(w) * r), e = Math.hypot(x - x0, z - z0); if (e < d && x > .5 && z > .5 && x < HOFBREITE - .5 && frei(x, z, .34) && !amWeg(x, z) && Math.abs(x - 6.7) > 1 && !orte.some(o => Math.hypot(o[0] - x, o[1] - z) < 1.6)) { d = e; best = [x, z]; } } if (best) { orte.push(best); feuer(best[0], 0, best[1]); } }
    });
  }
  /** Je Bild: hängt sich in die Szene und leuchtet nachts heller als am Tag. */
  schritt(gr: THREE.Object3D, l: Licht): void { if (!this.gr) return; if (this.gr.parent !== gr) gr.add(this.gr); this.u.uAn.value = .3 + .75 * l.nacht; }
}
const LICHTERFEST = new Lichterfest();
