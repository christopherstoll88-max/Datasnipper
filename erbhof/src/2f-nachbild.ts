// Nachbild: die Szene wird erst in ein Bild mit hohem Kontrastumfang gezeichnet und dann entwickelt wie ein Foto.
// Schatten in Ecken, Schein um helle Flächen, Sonnenstrahlen, weiche Ferne in der Nahansicht, Farbstimmung der Tageszeit.

interface Stimmung { tief: string; hoch: string; sat: number; kon: number; bel: number; schein: number; schwelle: number; strahl: number; strahlF: string; ecken: number; rand: number }
const INNEN_S: Stimmung = { tief: '#83798c', hoch: '#fff3e0', sat: 1.08, kon: .16, bel: 1.04, schein: .5, schwelle: 1, strahl: 0, strahlF: '#ffffff', ecken: .8, rand: .55 };
interface Blick { stimmung: Stimmung; sonne?: THREE.Vector3; tiefe?: number; fok?: number; radius?: number }
/** Was sich je Stufe unterscheidet: Kantenglättung, Proben für Eckschatten, Strahlen und Unschärfe. */
interface NachbildArt { ms: number; ecken: number; strahl: number; tiefe: number; scharf: boolean; stufen: number[] }

class Nachbild {
  private quad: THREE.Mesh; private sz = new THREE.Scene(); private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); private m: Record<'ecken' | 'weich' | 'hell' | 'strahl' | 'aus', THREE.ShaderMaterial>;
  private bild!: THREE.WebGLRenderTarget; private e!: THREE.WebGLRenderTarget[]; private s!: THREE.WebGLRenderTarget[]; private b!: THREE.WebGLRenderTarget[][]; private B = 0; private H = 0; private v = new THREE.Vector3();
  constructor(private r: THREE.WebGLRenderer, private art: NachbildArt) {
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.sz.add(this.quad);
    const st = (fs: string, un: Record<string, unknown>) => new THREE.ShaderMaterial({ vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 u;' + fs, uniforms: Object.fromEntries(Object.entries(un).map(([k, v]) => [k, { value: v }])), depthTest: false, depthWrite: false }), V2 = () => new THREE.Vector2(), M4 = () => new THREE.Matrix4(), N = Math.max(1, art.ecken), T = Math.max(1, art.tiefe), R = Math.max(1, art.strahl);
    this.m = {
      ecken: st(`uniform sampler2D tT;uniform mat4 uI,uP;uniform vec2 uR;uniform float uRad;vec3 vp(vec2 q){vec4 p=uI*vec4(vec3(q,texture2D(tT,q).x)*2.-1.,1.);return p.xyz/p.w;}
        void main(){vec3 p=vp(u);if(-p.z>70.){gl_FragColor=vec4(1.);return;}vec2 e=1./uR;vec3 a=vp(u+vec2(e.x,0.))-p,b=p-vp(u-vec2(e.x,0.)),c=vp(u+vec2(0.,e.y))-p,d=p-vp(u-vec2(0.,e.y));vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
        float o=0.,r=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00583))))*6.283;for(int i=0;i<${N};i++){float f=(float(i)+.5)/${N}.,w=r+float(i)*2.4;vec3 v=p+vec3(cos(w),sin(w),0.)*sqrt(f)*uRad*(.25+.75*f)+n*uRad*.3;vec4 q=uP*vec4(v,1.);float dz=vp(q.xy/q.w*.5+.5).z-v.z;o+=step(.02,dz)*smoothstep(uRad*3.,uRad*.5,dz);}
        gl_FragColor=vec4(vec3(mix(1.-o/${N}.,1.,smoothstep(45.,70.,-p.z))),1.);}`, { tT: null, uI: M4(), uP: M4(), uR: V2(), uRad: .45 }),
      weich: st('uniform sampler2D t;uniform vec2 d;void main(){vec4 c=texture2D(t,u)*.2270;c+=(texture2D(t,u+d*1.3846)+texture2D(t,u-d*1.3846))*.3162;c+=(texture2D(t,u+d*3.2308)+texture2D(t,u-d*3.2308))*.0703;gl_FragColor=c;}', { t: null, d: V2() }),
// Vier Proben, helle Einzelpunkte zählen weniger. Sonst blitzt der Schein bei jeder kleinen Bewegung.
      hell: st('uniform sampler2D t;uniform float s;uniform vec2 e;vec4 h(vec2 q){vec3 c=texture2D(t,q).rgb;c=c.r+c.g+c.b<1e6?clamp(c,0.,12.):vec3(0.);float g=1./(1.+max(c.r,max(c.g,c.b)));return vec4(c*g,g);}void main(){vec4 a=h(u+e)+h(u-e)+h(u+vec2(e.x,-e.y))+h(u+vec2(-e.x,e.y));vec3 c=a.rgb/a.a;if(s>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(s,s+.8,l);}gl_FragColor=vec4(c,1.);}', { t: null, s: 1.05, e: V2() }),
      strahl: st(`uniform sampler2D t,tT;uniform vec2 m;void main(){vec2 d=(m-u)/${R}.*.85,q=u;float a=0.,g=1.;for(int i=0;i<${R};i++){q+=d;if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){vec3 c=min(texture2D(t,q).rgb,vec3(3.));a+=step(.9999,texture2D(tT,q).x)*max(c.r,c.g)*g*smoothstep(.75,0.,length(q-m));}g*=${Math.pow(.18, 1 / R).toFixed(4)};}gl_FragColor=vec4(vec3(a/${R}.),1.);}`, { t: null, tT: null, m: V2() }),
      aus: st(`uniform sampler2D t,tA,b1,b2,b3,tS,tT;uniform vec3 uSF,uTief,uHoch;uniform float uBl,uSt,uSat,uKon,uVig,uTiefe,uFok,uBel,uAO;uniform vec2 uR;uniform mat4 uI;
        float zd(vec2 q){vec4 p=uI*vec4(vec3(q,texture2D(tT,q).x)*2.-1.,1.);return -p.z/p.w;}
        void main(){vec3 c;float k=0.,z=1.;if(uTiefe>0.){z=zd(u);k=uTiefe*clamp(abs(1./uFok-1./z)*uFok*1.6-.25,0.,1.);}
        if(k>.02){vec3 s=vec3(0.);float n=0.;for(int i=0;i<${T};i++){float f=sqrt((float(i)+.5)/${T}.),w=float(i)*2.4;vec2 q=u+vec2(cos(w),sin(w))*f*k*uR.y*.0125/uR;float zz=zd(q);float g=zz<z-1.5&&zz<uFok+1.5?0.:1.;s+=min(texture2D(t,q).rgb,vec3(8.))*g;n+=g;}c=n>0.?s/n:texture2D(t,u).rgb;}
        else{c=max(texture2D(t,u).rgb,0.);${art.scharf ? 'vec2 e=1./uR;vec3 m=(texture2D(t,u+vec2(e.x,0.)).rgb+texture2D(t,u-vec2(e.x,0.)).rgb+texture2D(t,u+vec2(0.,e.y)).rgb+texture2D(t,u-vec2(0.,e.y)).rgb)*.25;c=max(c+clamp(c-m,-.25,.25)*.2,0.);' : ''}}
        ${art.ecken ? 'float ao=mix(1.,texture2D(tA,u).r,uAO);c*=mix(vec3(ao),vec3(ao)*.8+vec3(.2)*uTief*1.4,.35*(1.-ao));' : ''}
        c+=(texture2D(b1,u).rgb*.6+texture2D(b2,u).rgb*${art.stufen.length > 2 ? '.8+texture2D(b3,u).rgb*1.' : '1.2'})*uBl;${art.strahl ? 'if(uSt>0.)c+=uSF*texture2D(tS,u).r*uSt;' : ''}gl_FragColor=vec4(c*uBel,1.);
        #include <tonemapping_fragment>
        c=gl_FragColor.rgb;float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,uSat);c=mix(c,c*c*(3.-2.*c),uKon);c*=mix(uTief*1.9,uHoch*1.05,smoothstep(0.,.55,l));vec2 v=u-.5;c*=1.-uVig*dot(v,v)*1.5;gl_FragColor=vec4(max(c,0.),1.);
        #include <colorspace_fragment>
        gl_FragColor.rgb+=(fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00583))))-.5)/255.;}`, { t: null, tA: null, b1: null, b2: null, b3: null, tS: null, tT: null, uSF: new THREE.Color(), uTief: new THREE.Color(), uHoch: new THREE.Color(), uBl: .5, uSt: .5, uSat: 1.1, uKon: .3, uVig: .5, uTiefe: 0, uFok: 8, uBel: 1, uAO: 1, uR: V2(), uI: M4() }),
    };
  }
  static geht(r: THREE.WebGLRenderer): boolean { return r.extensions.has('EXT_color_buffer_float') || r.extensions.has('EXT_color_buffer_half_float'); }
  private flaeche(b: number, h: number, o: object = {}) { return new THREE.WebGLRenderTarget(Math.max(1, Math.round(b)), Math.max(1, Math.round(h)), { type: THREE.HalfFloatType, depthBuffer: false, ...o }); }
  private masse(b: number, h: number) {
    if (b === this.B && h === this.H) return; this.weg(); this.B = b; this.H = h; this.bild = this.flaeche(b, h, { depthBuffer: true, samples: this.art.ms, depthTexture: new THREE.DepthTexture(b, h) }); this.e = this.art.ecken ? [0, 1].map(() => this.flaeche(b / 2, h / 2, { type: THREE.UnsignedByteType })) : []; this.s = this.art.strahl ? [0, 1].map(() => this.flaeche(b / 4, h / 4)) : []; this.b = this.art.stufen.map(q => [0, 1].map(() => this.flaeche(b / q, h / q)));
  }
  weg() { if (!this.B) return; this.bild.depthTexture?.dispose(); for (const t of [this.bild, ...this.e, ...this.s, ...this.b.flat()]) t.dispose(); this.B = 0; }
  private setz(m: THREE.ShaderMaterial, o: Record<string, unknown>) { for (const k in o) { const u = m.uniforms[k], v = o[k]; if (v instanceof THREE.Matrix4 || v instanceof THREE.Vector2) u.value.copy(v); else if (typeof v === 'string') u.value.setStyle(v, THREE.LinearSRGBColorSpace); else u.value = v; } }
  private zieh(m: THREE.ShaderMaterial, z: THREE.WebGLRenderTarget | null) { this.quad.material = m; this.r.setRenderTarget(z); this.r.render(this.sz, this.cam); }
  private wisch(a: THREE.WebGLRenderTarget[], f = 1) { const [p, q] = a, m = this.m.weich; this.setz(m, { t: p.texture, d: new THREE.Vector2(f / p.width, 0) }); this.zieh(m, q); this.setz(m, { t: q.texture, d: new THREE.Vector2(0, f / p.height) }); this.zieh(m, p); }
  /** Zeichnet Szene und Nachbild. b und h sind Bildpunkte. */
  zeige(sz: THREE.Scene, cam: THREE.PerspectiveCamera, b: number, h: number, o: Blick) {
    this.masse(b, h); const { r, m, bild } = this, T = bild.depthTexture, q = o.stimmung, takt = r.shadowMap.needsUpdate; r.shadowMap.needsUpdate = takt; r.setRenderTarget(bild); r.clear(); r.render(sz, cam); r.shadowMap.needsUpdate = false;
    if (this.art.ecken) { this.setz(m.ecken, { tT: T, uI: cam.projectionMatrixInverse, uP: cam.projectionMatrix, uR: new THREE.Vector2(b / 2, h / 2), uRad: o.radius || .45 }); this.zieh(m.ecken, this.e[0]); this.wisch(this.e); }
    this.b.forEach((a, i) => { const v = i ? this.b[i - 1][0] : bild; this.setz(m.hell, { t: v.texture, s: i ? 0 : q.schwelle, e: new THREE.Vector2(v.width / a[0].width / 4 / v.width, v.height / a[0].height / 4 / v.height) }); this.zieh(m.hell, a[0]); for (let j = 0; j < (this.art.stufen.length > 2 ? 2 : 1); j++) this.wisch(a, 1 + j * .7); });
    let st = 0; if (this.art.strahl && q.strahl > 0 && o.sonne) { const d = this.v.copy(o.sonne).normalize().multiplyScalar(500).add(cam.position).project(cam); if (d.z < 1) { st = q.strahl * glatt(1.7, 1.05, Math.max(Math.abs(d.x), Math.abs(d.y))); if (st > .01) { this.setz(m.strahl, { t: bild.texture, tT: T, m: new THREE.Vector2(d.x * .5 + .5, d.y * .5 + .5) }); this.zieh(m.strahl, this.s[0]); this.wisch(this.s); } } }
    this.setz(m.aus, { t: bild.texture, tA: this.e[0]?.texture || null, b1: this.b[0][0].texture, b2: this.b[1][0].texture, b3: this.b[2]?.[0].texture || null, tS: this.s[0]?.texture || null, tT: T, uSF: new THREE.Color(q.strahlF), uTief: q.tief, uHoch: q.hoch, uBl: q.schein, uSt: st, uSat: q.sat, uKon: q.kon, uVig: q.rand, uTiefe: this.art.tiefe ? o.tiefe || 0 : 0, uFok: o.fok || 8, uBel: q.bel, uAO: q.ecken, uR: new THREE.Vector2(b, h), uI: cam.projectionMatrixInverse }); this.zieh(m.aus, null);
  }
}
