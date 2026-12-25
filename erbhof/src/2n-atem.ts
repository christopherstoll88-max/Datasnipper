// Atemwolken: kleine Dampfstöße vor Nüstern und Mündern, wenn es kalt ist. Ein Netz für alle.

const ATEM_VORRAT = 160, MUND: V3 = [.135, 1.548, 0];
interface Atmer { f: PferdFigur | MenschFigur; ort: THREE.Vector3; v: number; takt: number; aus: number }
/** Sucht sich die sichtbaren Pferde und Menschen in der Nähe selbst. Wie schnell sie atmen, liest er an ihrem Tempo ab. */
class Atem {
  private netz: THREE.Mesh | null = null; private a = new Float32Array(ATEM_VORRAT * 4).fill(-99); private b = new Float32Array(ATEM_VORRAT * 4); private n = 0; private leute = new Map<THREE.Object3D, Atmer>(); private suche = 0; private zeit = 0; private p = new THREE.Vector3(); private q = new THREE.Vector3();
  /** Wie deutlich man den Atem sieht: im Winter immer, im Frühling und Herbst nur in der Kühle des Morgens. */
  static kaelte(jz: number, wetter: Wetter3, min: number): number { if (jz === 3 || wetter === 'schnee') return 1; if (jz === 1) return 0; const A = SONNE_AUF[jz]; return .6 * Math.max(1 - glatt(A + 60, A + 170, min), glatt(1300, 1420, min)); }
  private stoss(ort: THREE.Vector3, hin: THREE.Vector3, tempo: number, gr: number, vx: number, vz: number) { const i = this.n++ % ATEM_VORRAT, z = (k: number) => rausch(this.n * 3.7 + k) - .5; this.a.set([ort.x, ort.y, ort.z, this.zeit], i * 4); this.b.set([(hin.x + z(1) * .3) * tempo + vx * .62, (hin.y + z(2) * .2) * tempo, (hin.z + z(3) * .3) * tempo + vz * .62, gr * (.85 + z(4) * .5)], i * 4); }
  schritt(gr: THREE.Object3D, jz: number, wetter: Wetter3, x: number, z: number, d: number, min: number): void {
    const k = d > 15 ? 0 : Atem.kaelte(jz, wetter, min), t = WETTERWERT.uZeit.value, dt = klemm(t - this.zeit, 0, .1); this.zeit = t; if (k < .03) { if (this.netz) this.netz.visible = false; return; }
    if (!this.netz) this.netz = this.baue(); if (this.netz.parent !== gr) gr.add(this.netz); this.netz.visible = true; (this.netz.material as THREE.ShaderMaterial).uniforms.uStark.value = k; if (!dt) return;
    this.suche -= dt; if (this.suche < 0 && gr.parent) { this.suche = .6; const da = new Set<THREE.Object3D>(); gr.parent.traverseVisible(o => { if (!(o instanceof PferdFigur || o instanceof MenschFigur)) return; const e = o.matrixWorld.elements; if (Math.hypot(e[12] - x, e[14] - z) > 10) return; da.add(o); if (!this.leute.has(o)) this.leute.set(o, { f: o, ort: new THREE.Vector3(e[12], e[13], e[14]), v: 0, takt: rausch(e[12] * 7 + e[14] * 3), aus: 0 }); }); for (const o of this.leute.keys()) if (!da.has(o)) this.leute.delete(o); }
    let neu = false; for (const w of this.leute.values()) {
      const pferd = w.f instanceof PferdFigur, e = w.f.matrixWorld.elements, vx = (e[12] - w.ort.x) / dt, vz = (e[14] - w.ort.z) / dt, v = Math.min(8, Math.hypot(vx, vz)); w.ort.set(e[12], e[13], e[14]); w.v += (v - w.v) * Math.min(1, dt * 4);
      // Im Galopp ein Atemzug je Sprung, im Stand einer alle drei Sekunden
      const rate = pferd ? .34 + .5 * glatt(.3, 1.2, w.v) + .9 * glatt(1.4, 4, w.v) : .36 + .3 * (w.f as MenschFigur).spricht; w.takt += dt * rate; if (w.takt >= 1) { w.takt %= 1; w.aus = 3; } if (w.aus < 1 || w.takt < (3 - w.aus) * .07) continue;
      const kn = w.f.knochen[3], kraft = 1 + .5 * glatt(1, 4, w.v); kn.updateWorldMatrix(true, false); this.p.setFromMatrixPosition(kn.matrixWorld); w.aus--; neu = true;
      if (pferd) { const nu = (w.f as unknown as { netz: PferdNetze }).netz.nuester, g = w.f instanceof PferdFigur ? w.f.gelenk[3] : MUND; for (const s of [-1, 1]) { const o = this.q.set(nu[0] - g[0], nu[1] - g[1], nu[2] * s).applyMatrix4(kn.matrixWorld), ort = o.clone(); this.stoss(ort, o.sub(this.p).normalize().add(new THREE.Vector3(0, 0, s * .55).transformDirection(kn.matrixWorld).multiplyScalar(.5)), .66 * kraft, .15 * kraft, vx, vz); } }
      else { const m = MK[3][1], o = this.q.set(MUND[0] - m[0], MUND[1] - m[1], 0).applyMatrix4(kn.matrixWorld), ort = o.clone(); this.stoss(ort, o.set(1, -.15, 0).transformDirection(kn.matrixWorld), .42, .085, vx, vz); }
    }
    if (neu) for (const n of ['a', 'b']) (this.netz.geometry.getAttribute(n) as THREE.BufferAttribute).needsUpdate = true;
  }
  private baue(): THREE.Mesh {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); for (const [n, f] of [['a', this.a], ['b', this.b]] as const) { const q = new THREE.InstancedBufferAttribute(f, 4); q.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, q); } g.instanceCount = ATEM_VORRAT;
    // Der Stoß wird schnell langsamer, steigt dann und treibt mit dem Wind davon. Der Rand franst mit der Wolkenkarte aus
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uZeit: WETTERWERT.uZeit, uWind: WELTLICHT.uWind, uF: WELTLICHT.uDunstF, uWK: { value: wolkenKarte() }, uStark: { value: 1 } }, transparent: true, depthWrite: false,
      vertexShader: 'attribute vec4 a,b;uniform vec4 uWind;uniform float uZeit;varying vec2 vU;varying float vA,vS;void main(){float t=(uZeit-a.w)/(1.15+.5*fract(b.w*91.7));vU=position.xy;vA=0.;vS=fract(b.w*57.3);if(t<0.||t>1.){gl_Position=vec4(2.,2.,2.,1.);return;}vA=smoothstep(0.,.1,t)*pow(1.-t,1.6);float s=t*1.4;vec3 c=a.xyz+b.xyz*(1.-exp(-s*3.2))*.42+vec3(uWind.x,0.,uWind.y)*uWind.z*s*s*.35;c.y+=s*s*.07;float w=vS*6.3+s*.6;vec2 q=mat2(cos(w),sin(w),-sin(w),cos(w))*position.xy*b.w*(.35+1.5*sqrt(t));gl_Position=projectionMatrix*(viewMatrix*vec4(c,1.)+vec4(q,0.,0.));}',
      fragmentShader: 'uniform sampler2D uWK;uniform vec3 uF;uniform float uStark;varying vec2 vU;varying float vA,vS;void main(){float d=length(vU)*2.,n=texture2D(uWK,vU*.22+vS*7.).r;float al=smoothstep(1.,.15,d+(n-.5)*.9)*vA*uStark*.5;if(al<.004)discard;gl_FragColor=vec4(uF,al);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })); m.frustumCulled = false; m.renderOrder = 6; return m;
  }
}
const ATEM = new Atem();
