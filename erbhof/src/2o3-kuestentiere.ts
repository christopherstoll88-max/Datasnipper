// Das Leben an der Küste: Robben, Möwen, Strandläufer, Deichschafe, Fietes Drachen und das Wasser, das ein Pferd aufwirft.
// Jede Art ist ein Netz, das für alle Tiere der Art auf einmal gezeichnet wird. Die Haltung rechnet die Grafikkarte aus drei Vierervektoren je Tier, hier werden nur Ort und Laune bewegt.
// Alle Tiere blicken in ihrem eigenen Raum nach +x, y zeigt nach oben, z nach rechts.

interface TierRing { x: number; y: number; ry: number; rz: number }

// ---------------------------------------------------------------- Baukasten

/** Sammelt Punkte mit Farbe und Zuordnung. teil: Körperteil, dazu drei Werte, die Haltung und Zeichnung brauchen. zu: Ort bei gefaltetem Flügel. */
class TierForm {
  p: number[] = []; c: number[] = []; t: number[] = []; z: number[] = []; ix: number[] = []; kern = 0;
  get n() { return this.p.length / 3; }
  punkt(p: V3, f: V3, t: V4, zu: V3 = p): number { this.p.push(...p); this.c.push(...f); this.t.push(...t); this.z.push(...zu); return this.n - 1; }
  eck(a: number, b: number, c: number) { this.ix.push(a, b, c); }
  vier(a: number, b: number, c: number, d: number) { this.ix.push(a, b, c, a, c, d); }
  /** Schlauch aus ovalen Ringen entlang x. w läuft von -PI bis PI, 0 ist oben, die Naht liegt am Bauch. lage rückt ihn an seinen Platz. */
  schlauch(l: TierRing[], seg: number, farbe: (i: number, w: number) => V3, teil: (i: number, w: number, r: TierRing) => V4, lage: (p: V3) => V3 = p => p, beule: (i: number, k: number) => number = () => 1) {
    const o = this.n; l.forEach((r, i) => { for (let k = 0; k <= seg; k++) { const w = -Math.PI + k / seg * 6.28319, b = beule(i, k % seg); this.punkt(lage([r.x, r.y + Math.cos(w) * r.ry * b, Math.sin(w) * r.rz * b]), farbe(i, w), teil(i, w, r)); } });
    for (let i = 0; i < l.length - 1; i++) for (let k = 0; k < seg; k++) { const a = o + i * (seg + 1) + k, b = a + 1, c = a + seg + 1, d = c + 1; if (l[i].ry > 1e-4) this.eck(a, b, c); if (l[i + 1].ry > 1e-4) this.eck(b, d, c); }
  }
  /** Kugel oder Ei. teil bekommt die Höhe auf der Kugel, -1 bis 1. */
  ei(m: V3, r: V3, seg: number, farbe: V3, teil: (h: number, v: V3) => V4) { const n = Math.max(3, Math.round(seg * .6)), l: TierRing[] = []; for (let i = 0; i <= n; i++) { const t = i / n * Math.PI; l.push({ x: -Math.cos(t), y: 0, ry: Math.max(1e-5, Math.sin(t)), rz: Math.max(1e-5, Math.sin(t)) }); } this.schlauch(l, seg, () => farbe, (i, w, q) => teil(Math.cos(w) * q.ry, [q.x, Math.cos(w) * q.ry, Math.sin(w) * q.rz]), p => [m[0] + p[0] * r[0], m[1] + p[1] * r[1], m[2] + p[2] * r[2]]); }
  /** Alles ab Punkt von noch einmal, an der Mittelebene gespiegelt. */
  spiegel(von: number, teil: (t: V4) => V4 = t => t) {
    const o = this.n, a = this.ix.length; for (let i = von; i < o; i++) this.punkt([this.p[i * 3], this.p[i * 3 + 1], -this.p[i * 3 + 2]], [this.c[i * 3], this.c[i * 3 + 1], this.c[i * 3 + 2]], teil([this.t[i * 4], this.t[i * 4 + 1], this.t[i * 4 + 2], this.t[i * 4 + 3]]), [this.z[i * 3], this.z[i * 3 + 1], -this.z[i * 3 + 2]]);
    for (let i = 0; i < a; i += 3) if (this.ix[i] >= von) this.eck(this.ix[i] - von + o, this.ix[i + 2] - von + o, this.ix[i + 1] - von + o);
  }
  /** Ab hier kommt nur noch, was keinen Schatten wirft. */
  schattenBis() { this.kern = this.ix.length; }
  netz(): THREE.BufferGeometry {
    const { p, ix } = this, n = this.n, s = new Map<string, V3>(), k: string[] = []; for (let i = 0; i < n; i++) k.push(`${Math.round(p[i * 3] * 4e3)},${Math.round(p[i * 3 + 1] * 4e3)},${Math.round(p[i * 3 + 2] * 4e3)},${Math.floor(this.t[i * 4])}`);
    for (let i = 0; i < ix.length; i += 3) { const [a, b, c] = [ix[i] * 3, ix[i + 1] * 3, ix[i + 2] * 3], x1 = p[b] - p[a], y1 = p[b + 1] - p[a + 1], z1 = p[b + 2] - p[a + 2], x2 = p[c] - p[a], y2 = p[c + 1] - p[a + 1], z2 = p[c + 2] - p[a + 2], x = y1 * z2 - z1 * y2, y = z1 * x2 - x1 * z2, z = x1 * y2 - y1 * x2; for (const v of [ix[i], ix[i + 1], ix[i + 2]]) { const q = s.get(k[v]); if (q) { q[0] += x; q[1] += y; q[2] += z; } else s.set(k[v], [x, y, z]); } }
    const nr = new Float32Array(n * 3); for (let i = 0; i < n; i++) { let q = s.get(k[i]) || [0, 1, 0], l = Math.hypot(...q); if (l < 1e-9) { q = [0, 1, 0]; l = 1; } nr[i * 3] = q[0] / l; nr[i * 3 + 1] = q[1] / l; nr[i * 3 + 2] = q[2] / l; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nr, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('teil', new THREE.Float32BufferAttribute(this.t, 4)); if (this.z.some((v, i) => v !== p[i])) g.setAttribute('zu', new THREE.Float32BufferAttribute(this.z, 3)); g.setIndex(ix); g.userData.schatten = [ix.length, 0, this.kern || ix.length]; g.setDrawRange(0, ix.length); return g;
  }
}
const vEins: V3 = [1, 1, 1], ringe = (l: number[][]): TierRing[] => l.map(([x, y, ry, rz]) => ({ x, y, ry, rz })), grau3 = (v: number): V3 => [v, v, v];
/** Achsen für ein Teil, das von o in Richtung d wächst. h zeigt zu seiner flachen Oberseite. */
function tierLage(o: V3, d: V3, h: V3): (p: V3) => V3 { const D = new THREE.Vector3(...d).normalize(), H = new THREE.Vector3(...h); H.addScaledVector(D, -H.dot(D)).normalize(); const B = new THREE.Vector3().crossVectors(D, H); return p => [o[0] + D.x * p[0] + H.x * p[1] + B.x * p[2], o[1] + D.y * p[0] + H.y * p[1] + B.y * p[2], o[2] + D.z * p[0] + H.z * p[1] + B.z * p[2]]; }

/** Zeichnung für Fell und Wolle: r Flecken, g Locken, b feines Korn. */
let fellBild: THREE.DataTexture | null = null;
function* fellMalen(): Generator<void> {
  if (fellBild) return; const N = 128, d = new Uint8Array(N * N * 4), punkte = (n: number, s: number) => Array.from({ length: n * n }, (_, i) => [(i % n + .5 + (rausch(i * 3.1 + s) - .5) * .9) / n, (Math.floor(i / n) + .5 + (rausch(i * 5.7 + s) - .5) * .9) / n, .45 + rausch(i * 7.9 + s) * .75]), F = punkte(9, 3), L = punkte(12, 40);
  const nah = (P: number[][], n: number, u: number, v: number): [number, number] => { let a = 9, b = 9; const i0 = Math.floor(u * n), j0 = Math.floor(v * n); for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const q = P[((j0 + j + n) % n) * n + (i0 + i + n) % n]; let x = Math.abs(u - q[0]), y = Math.abs(v - q[1]); if (x > .5) x = 1 - x; if (y > .5) y = 1 - y; const e = Math.hypot(x, y) * n / q[2]; if (e < a) { b = a; a = e; } else if (e < b) b = e; } return [a, b]; };
  for (let j = 0; j < N; j++) { for (let i = 0; i < N; i++) { const u = i / N, v = j / N, w = (wolke(u * 14, v * 14, 14, 5) - .5) * .05, f = nah(F, 9, (u + w + 1) % 1, (v - w + 1) % 1), l = nah(L, 12, (u + w * .8 + 1) % 1, (v + w * .8 + 1) % 1), o = (j * N + i) * 4; d[o] = 255 * glatt(.86, .3, f[0]); d[o + 1] = 255 * klemm(1.12 - l[0] * .85 + .16 * Math.sin(l[0] * 13), 0, 1) * glatt(0, .4, l[1] - l[0]); d[o + 2] = 255 * (wolke(u * 40, v * 12, 0, 8) * .5 + wolke(u * 64, v * 64, 64, 9) * .5); d[o + 3] = 255; } if (j % 10 === 9) yield; }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; fellBild = t;
}

// ---------------------------------------------------------------- Haltung auf der Grafikkarte

/** bieg: Alles vor o wird auf der Länge l um den Winkel w gebogen, ohne Knick. */
const BIEG_GLSL = `vec2 dreh2(vec2 v,float a){float c=cos(a),s=sin(a);return vec2(c*v.x-s*v.y,s*v.x+c*v.y);}
void bieg(inout vec2 p,inout vec2 n,vec2 o,float l,float w){float d=p.x-o.x;if(d<=0.)return;float k=(abs(w)<.004?.004:w)/l,a=k*min(d,l);vec2 c=vec2(sin(a),1.-cos(a))/k+max(d-l,0.)*vec2(cos(a),sin(a));p=o+c+(p.y-o.y)*vec2(-sin(a),cos(a));n=dreh2(n,a);}`;
type TierArt = 'robbe' | 'vogel' | 'schaf';
const TIERHALTUNG: Record<TierArt, string> = {
  // pa: Hals hoch, Kopf zur Seite, Kopf nicken, Schwanz hoch. pb: Kratzen, Auge zu, Fächer hinten, Schritt. pc: Saat, nass, Höhe des Buckels, Atem
  robbe: `vec2 a,b;if(teil.x>.5&&teil.x<2.5){float s=teil.x<1.5?1.:-1.,h=teil.x<1.5?max(pb.x,0.):max(-pb.x,0.);vec3 o=vec3(.17,.07,s*.115);p-=o;n.xy=dreh2(n.xy,-h*2.5);p.xy=dreh2(p.xy,-h*2.5);float g=h*s*-.5;p.yz=dreh2(p.yz,g);n.yz=dreh2(n.yz,g);p+=o;}
   if(teil.x>5.5&&teil.x<6.5)p.z=p.z*(.55+pb.z);p.yz=vec2(.06,0.)+(p.yz-vec2(.06,0.))*(1.+.022*sin(pc.w)*smoothstep(.32,.05,abs(p.x)));
   a=p.xz;b=n.xz;bieg(a,b,vec2(.27,0.),.12,pa.y);p.xz=a;n.xz=b;a=p.xy;b=n.xy;bieg(a,b,vec2(.33,.13),.08,pa.z);bieg(a,b,vec2(.10,.09),.24,pa.x);
   a.x=-a.x;b.x=-b.x;bieg(a,b,vec2(.10,.07),.3,pa.w);p.xy=vec2(-a.x,a.y);n.xy=vec2(-b.x,b.y);float hu=sin(pb.w-p.x*5.);p.y+=pc.z*(max(0.,hu)+.35*smoothstep(.0,.5,p.x)*max(0.,sin(pb.w-.6)));`,
  // pa: Hals hoch, Kopf zur Seite, Kopf nicken, Beine draußen. pb: Flügel auf, Schlag am Körper, Schlag der Hand, Schwanz auf. pc: Saat, Schritt, Schrittweite, Ton
  vogel: `vec2 a,b;if(teil.x>.5&&teil.x<2.5){float s=p.z<0.?-1.:1.,u=pb.x*pb.x*(3.-2.*pb.x);a=vec2(abs(p.z),p.y);b=vec2(n.z*s,n.y);bieg(a,b,vec2(ARM,0.),ARM*.75,pb.z);bieg(a,b,vec2(ARM*.17,0.),ARM*.4,pb.y);vec3 f=vec3(p.x+(1.-u)*-.05*smoothstep(ARM,ARM*2.,abs(p.z)),a.y,a.x*s);p=mix(zu,f,u);n=mix(normalize(vec3(0.,zu.y+.012,zu.z+s*.004)),vec3(n.x,b.y,b.x*s),u);}
   else if(teil.x>3.5&&teil.x<4.5){vec2 o=teil.zy;float w=mix(-1.5,0.,pa.w)+sin(pc.y+teil.w*1.5708)*pc.z;p.xy=o+(p.xy-o)*mix(.42,1.,pa.w);p.y=o.y+(p.y-o.y)*(1.-.16*pc.z*max(0.,cos(pc.y+teil.w*1.5708)));p.xy=o+dreh2(p.xy-o,w);p.y+=.012*(1.-pa.w);n.xy=dreh2(n.xy,w);}
   else if(teil.x>5.5){p.z*=.45+.75*pb.w;}
   else{a=p.xz;b=n.xz;bieg(a,b,vec2(HALS*1.25,0.),HALS*.3,pa.y);p.xz=a;n.xz=b;a=p.xy;b=n.xy;bieg(a,b,vec2(HALS*1.3,.012),HALS*.4,pa.z);bieg(a,b,vec2(HALS*.75,.0),HALS*.45,pa.x);p.xy=a;n.xy=b;}`,
  // pa: Hals, Kopf zur Seite, Kopf nicken, Schrittweite. pb: Schritt, Ohren, Atem, liegt. pc: Saat, dunkles Gesicht, Farbzeichen, Lamm
  schaf: `vec2 a,b;if(teil.x>3.5&&teil.x<4.5){vec2 o=vec2(teil.z,.215);float w=sin(pb.x+teil.y)*pa.w,h=max(0.,cos(pb.x+teil.y))*pa.w;p.y=o.y+(p.y-o.y)*(1.+pc.w*.25)*(1.-.22*h)*(1.-.72*pb.w);p.xy=o+dreh2(p.xy-o,w);n.xy=dreh2(n.xy,w);}
   else{if(teil.x>1.5&&teil.x<2.5){float s=teil.w;vec3 o=vec3(.375,.432,s*.04);p-=o;float g=s*(.25+pb.y);p.yz=dreh2(p.yz,-g);n.yz=dreh2(n.yz,-g);p+=o;}
   if(teil.x>.5){float k=1.+pc.w*.32;p=mix(p,vec3(.33,.4,0.)+(p-vec3(.33,.4,0.))*k,smoothstep(.28,.34,p.x));a=p.xz;b=n.xz;bieg(a,b,vec2(.2,0.),.14,pa.y);p.xz=a;n.xz=b;a=p.xy;b=n.xy;bieg(a,b,vec2(.36,.4),.05,pa.z);bieg(a,b,vec2(.17,.345),.15,pa.x);p.xy=a;n.xy=b;}
   else{p.y+=.006*sin(pb.z)*smoothstep(.2,.4,p.y);p.z*=1.+.02*sin(pb.z);}}`,
};
/** Farbe und Glanz je Art. g: Rauheit, l: eigenes Licht. */
const ZEICHNUNG: Record<TierArt, string> = {
  robbe: `if(vT.x<.5||vT.x>4.5||(vT.x>.5&&vT.x<2.5)){vec2 q=vT.x<.5||vT.x>6.5?vT.yz:vO.xz;q+=(texture2D(uFK,q*.9+vI.x).b-.5)*.03;vec3 f1=texture2D(uFK,q*vec2(1.9,1.35)+vI.x*vec2(3.1,1.7)).rgb,f2=texture2D(uFK,q*vec2(3.7,2.9)+vI.x*vec2(5.3,2.9)).rgb,f3=texture2D(uFK,q*vec2(.5,.4)+vI.x*vec2(1.3,4.9)).rgb;float wo=smoothstep(.25,.6,f3.b),fl=smoothstep(.72,.93,f1.r)*wo,ri=smoothstep(.2,.5,f1.r)*(1.-fl)*wo,kl=smoothstep(.7,.92,f2.r),ob=vT.x<.5?1.-smoothstep(1.5,2.5,abs(vT.w)):.4;
    float ge=smoothstep(.34,.43,vO.x);fl*=1.-ge*.75;diffuseColor.rgb*=mix(1.,.4,fl*(.35+.65*ob))*mix(1.,1.22,ri*ob)*mix(1.,.6,kl*(1.-fl)*ob*(1.-ge*.7))*(.86+.28*texture2D(uFK,q*vec2(2.,5.)).b);
    vec3 e=vec3(vO.x-.451,vO.y-.184,abs(vO.z)-.066);float de=length(e);diffuseColor.rgb*=mix(.22,1.,smoothstep(.023,.034,de))*(1.+.35*smoothstep(.058,.04,de)*smoothstep(.032,.04,de));de=length(vec3(vO.x-.368,(vO.y-.178)*1.2,abs(vO.z)-.104));diffuseColor.rgb*=mix(.25,1.,smoothstep(.004,.011,de));
    diffuseColor.rgb*=mix(1.,.5,vI.y);g=mix(.86,.3,vI.y);diffuseColor.rgb+=(1.-vI.y)*.05*pow(1.-max(dot(normalize(vNormal),normalize(vViewPosition)),0.),2.);}
   else if(vT.x<3.5){float zu=step(1.-2.2*vJ.y,vT.y),li=smoothstep(.16,.0,abs(vT.y-1.+2.2*vJ.y))*step(.02,vJ.y);vec3 lid=vColor.rgb*vec3(1.6,1.5,1.4);diffuseColor.rgb=mix(vec3(.012,.008,.006),mix(vLid*.55,vec3(.015),li),zu);g=mix(.09,.8,zu);l+=vec3(1.)*smoothstep(.966,.982,dot(normalize(vNormal),vec3(-.32,.55,.771)))*(1.-zu)*uHell*.9+vec3(.16,.13,.1)*smoothstep(.72,.95,dot(normalize(vNormal),vec3(.3,-.45,.84)))*(1.-zu)*uHell*.35;}
   else{diffuseColor.rgb=vColor.rgb;g=mix(.5,.2,vI.y);}`,
  vogel: `if(vT.x>.5&&vT.x<1.5){float s=vT.y,t=vT.z;vec3 o=mix(vec3(.235,.275,.33),vec3(.24,.2,.155)*(.6+.8*texture2D(uFK,vO.xz*9.).r),vI.w);o=mix(o,vec3(.86),smoothstep(.8,.9,t)*smoothstep(.12,.3,s)*(1.-vI.w*.6));float sp=smoothstep(.7,.76,s+(t-.5)*.12);o=mix(o,vec3(.022),sp);o=mix(o,vec3(.9),smoothstep(.028,.016,length(vec2(s-.945,(t-.45)*.12)))*(1.-vI.w));o=mix(o,vec3(.9),smoothstep(.1,.05,abs(t-.62))*vI.w*step(.15,s)*step(s,.8));diffuseColor.rgb=o*(.93+.14*texture2D(uFK,vec2(s*7.,t*.6)).b);l+=diffuseColor.rgb*uHell*.07;}
   else if(vT.x>1.5&&vT.x<2.5){float s=vT.y;diffuseColor.rgb=mix(vec3(.74,.77,.8),vec3(.16),smoothstep(.74,.84,s)*(1.-vI.w*.4));l+=diffuseColor.rgb*uHell*.26;}
   else if(vT.x>2.5&&vT.x<3.5){diffuseColor.rgb=mix(vec3(.75,.55,.12),vec3(.01),max(vI.w,smoothstep(.62,.7,vT.y)));g=.1;l+=vec3(.8)*smoothstep(.9,.96,dot(normalize(vNormal),vec3(-.3,.6,.74)))*uHell;}
   else if(vT.x<.5&&vI.w>.5)diffuseColor.rgb*=mix(1.,.45+1.1*texture2D(uFK,vO.xz*vec2(7.,9.)+vO.y*3.).r,smoothstep(.0,.02,vO.y));
   else if(vT.x>4.5&&vT.x<5.5&&vI.w<.5)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.6,.03,.015),smoothstep(.009,.004,length(vec2(vT.y-.72,vT.z+.35)*vec2(.045,.02))));g=min(g,.75);`,
  schaf: `if(vT.x<.5||vT.x>4.5||(vT.x>.5&&vT.x<1.5&&vT.w<.5)){vec2 wq=vT.yz*vec2(1.,1.25);wq+=(texture2D(uFK,wq*.8+vI.x).rb-.5)*.03;vec3 f=texture2D(uFK,wq*3.1+vI.x).rgb,f2=texture2D(uFK,wq*.93+vI.x*3.).rgb;float hi=smoothstep(-.19,-.255,vO.x);if(hi>0.){vec2 w2=vO.zy*vec2(1.,1.1)+(f2.rb-.5)*.03;f=mix(f,texture2D(uFK,w2*3.1+vI.x+.4).rgb,hi);f2=mix(f2,texture2D(uFK,w2*.93+vI.x*3.).rgb,hi);}float lo=f.g*.62+f2.g*.38;diffuseColor.rgb*=mix(vec3(.5,.46,.4),vec3(1.12,1.1,1.06),smoothstep(.05,.7,lo))*(.94+.12*f.b);float z=smoothstep(.11,.075,length((vec2(vO.x+.17,vT.z*.42)+(f2.rb-.5)*.05)*vec2(1.,1.)))*step(.5,vI.z);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.07,.2,.5)*(.4+.8*lo),z*.78);diffuseColor.rgb*=mix(.72,1.,smoothstep(.14,.26,vO.y));g=.95;l+=diffuseColor.rgb*.1*pow(1.-max(dot(normalize(vNormal),normalize(vViewPosition)),0.),2.)*uHell;}
   else if(vT.x>2.5&&vT.x<3.5){diffuseColor.rgb=vec3(.02,.014,.01);g=.12;l+=vec3(.7)*smoothstep(.9,.96,dot(normalize(vNormal),vec3(-.3,.6,.74)))*uHell;}
   else if(vT.x<5.5&&vT.w<1.5){vec3 h=mix(vec3(.72,.65,.55),vec3(.035,.03,.028),vI.y);diffuseColor.rgb=vColor.rgb*h*(.85+.3*texture2D(uFK,vO.xy*4.).b);g=.82;}`,
};
/** Stoff und Schattenstoff einer Art. Beide biegen das Netz gleich. */
function tierStoff(art: TierArt, mass: Record<string, number> = {}): [THREE.MeshStandardMaterial, THREE.MeshDepthMaterial] {
  const def = Object.entries(mass).map(([k, v]) => `#define ${k} ${v.toFixed(4)}\n`).join(''), kopf = `#include <common>\n${def}attribute vec4 teil,pa,pb,pc;${art === 'vogel' ? 'attribute vec3 zu;' : ''}${BIEG_GLSL}void haltung(inout vec3 p,inout vec3 n){${TIERHALTUNG[art]}}`;
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, side: art === 'vogel' ? THREE.DoubleSide : THREE.FrontSide }), t = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
  m.onBeforeCompile = s => { weltStoff(s); s.uniforms.uFK = { value: fellBild }; s.uniforms.uHell = SPIEGEL.uHell;
    s.vertexShader = s.vertexShader.replace('#include <common>', kopf + 'varying vec4 vT,vI,vJ;varying vec3 vO,vLid;').replace('#include <beginnormal_vertex>', 'vec3 tp=position,objectNormal=normal;haltung(tp,objectNormal);objectNormal/=max(length(objectNormal),1e-4);').replace('#include <begin_vertex>', 'vec3 transformed=tp;vT=teil;vO=position;vI=pc;vJ=pb;vLid=vec3(.3);\n#ifdef USE_INSTANCING_COLOR\nvLid=instanceColor;\n#endif\n');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uFK;uniform float uHell;varying vec4 vT,vI,vJ;varying vec3 vO,vLid;').replace('#include <color_fragment>', `#include <color_fragment>\nfloat g=roughness;vec3 l=vec3(0.);{${ZEICHNUNG[art]}}`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=g;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=l;'); };
  m.customProgramCacheKey = () => 'tier' + art + def; t.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', kopf).replace('#include <begin_vertex>', 'vec3 transformed=position,tn=normal;haltung(transformed,tn);'); }; t.customProgramCacheKey = () => 'tierS' + art + def; return [m, t];
}
/** Alle Tiere einer Art in ein bis zwei Feinheiten. Je Bild leeren, setzen, fertig. */
class Herde {
  netze: THREE.InstancedMesh[]; private a: THREE.InstancedBufferAttribute[][]; zahl: number[];
  constructor(art: TierArt, geos: THREE.BufferGeometry[], private max: number, mass: Record<string, number> = {}, schatten = true) {
    const [m, t] = tierStoff(art, mass); this.zahl = geos.map(() => 0); this.a = geos.map(g => ['pa', 'pb', 'pc'].map(n => { const q = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); q.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, q); return q; }));
    this.netze = geos.map((g, i) => { const n = new THREE.InstancedMesh(g, m, max); n.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3).fill(1), 3); n.instanceMatrix.setUsage(THREE.DynamicDrawUsage); n.instanceColor.setUsage(THREE.DynamicDrawUsage); n.customDepthMaterial = t; n.frustumCulled = false; n.receiveShadow = true; n.castShadow = schatten && !i; if (n.castShadow) schattenAn(n); n.count = 0; n.name = 'tier'; return n; });
  }
  leer() { this.zahl.fill(0); }
  setz(stufe: number, m: THREE.Matrix4, f: V3, a: V4, b: V4, c: V4) { const i = this.zahl[stufe]; if (i >= this.max) return; this.zahl[stufe]++; const n = this.netze[stufe]; n.setMatrixAt(i, m); n.instanceColor!.setXYZ(i, f[0], f[1], f[2]); const q = this.a[stufe]; q[0].setXYZW(i, ...a); q[1].setXYZW(i, ...b); q[2].setXYZW(i, ...c); }
  fertig() { this.netze.forEach((n, i) => { const z = n.count = this.zahl[i]; n.visible = z > 0; if (!z) return; for (const q of [n.instanceMatrix, n.instanceColor!, ...this.a[i]]) { q.clearUpdateRanges(); q.addUpdateRange(0, z * q.itemSize); q.needsUpdate = true; } }); }
  weg() { for (const n of this.netze) { n.parent?.remove(n); n.geometry.dispose(); (n.material as THREE.Material).dispose(); n.customDepthMaterial?.dispose(); n.dispose(); } }
}

// ---------------------------------------------------------------- Die Körper

/** Seehund, 1,1 lang: runder Leib, kurzer Hals, großer Kopf mit dunklen Augen, Schnauze mit Tasthaaren. */
function robbenForm(fein: number): THREE.BufferGeometry {
  const f = new TierForm(), seg = [7, 12, 18][fein], l = ringe([[-.48, .052, .0001, .0001], [-.465, .053, .028, .04], [-.40, .06, .048, .062], [-.30, .08, .075, .09], [-.18, .108, .106, .125], [-.05, .13, .128, .15], [.07, .137, .135, .155], [.17, .135, .126, .14], [.235, .133, .107, .112], [.285, .14, .095, .096], [.33, .151, .1, .102], [.375, .157, .104, .108], [.415, .157, .1, .104], [.448, .15, .087, .09], [.475, .139, .068, .072], [.496, .13, .046, .052], [.507, .127, .0001, .0001]]), r = fein ? l : l.filter((_, i) => ![2, 4, 6, 9, 11, 13, 15].includes(i));
  const hell = (w: number) => glatt(1.55, 2.6, Math.abs(w)), farbe = (i: number, w: number): V3 => { const x = r[i].x, h = hell(w), s = glatt(.42, .48, x) * .5, v = .95 + h * .55 + s; return [v, v * (1 - .02 * h), v * (1 - .05 * h)]; };
  f.schlauch(r, seg, farbe, (_i, w, q) => [0, q.x, w * .15 * 1.1, w]);
  // Vorderflossen: liegen am Leib und zeigen nach hinten außen
  const vf = f.n, fl = tierLage([.18, .07, .112], [-.62, -.33, .36], [0, .55, 1]); f.schlauch(ringe([[-.03, 0, .02, .03], [.03, 0, .022, .04], [.09, 0, .015, .046], [.14, 0, .008, .04], [.165, 0, .0001, .0001]]), fein ? 8 : 5, () => [.72, .7, .68], () => [1, 0, 0, 0], fl);
  if (fein) for (let i = 0; i < 4; i++) { const z = -.03 + i * .02, a = f.punkt(fl([.148 - Math.abs(i - 1.5) * .006, .004, z - .004]), [.09, .08, .07], [1.2, 0, 0, 0]), b = f.punkt(fl([.148 - Math.abs(i - 1.5) * .006, .004, z + .004]), [.09, .08, .07], [1.2, 0, 0, 0]), c = f.punkt(fl([.178 - Math.abs(i - 1.5) * .006, .002, z]), [.09, .08, .07], [1.2, 0, 0, 0]); f.eck(a, c, b); f.eck(a, b, c); } f.spiegel(vf, t => [t[0] + 1, t[1], t[2], t[3]]);
  // Hinterflossen: zwei Fächer mit Zehen
  const hf = f.n; f.schlauch(ringe([[-.02, 0, .022, .024], [.04, 0, .018, .034], [.1, 0, .012, .05], [.155, 0, .007, .058], [.175, 0, .004, .04], [.18, 0, .0001, .0001]]), fein ? 8 : 5, (_i, w) => grau3(.66 + .14 * Math.cos(w * 5)), () => [6, 0, 0, 0], tierLage([-.45, .055, .022], [-1, .05, .3], [0, 1, 0])); f.spiegel(hf); f.schattenBis(); if (!fein) return f.netz();
  // Gesicht
  const s2 = fein > 1 ? 10 : 8, g = f.n; f.ei([.488, .119, .0235], [.033, .026, .029], s2, [1.75, 1.68, 1.56], (h, v) => [7, .5 + v[0] * .03, .4 + v[2] * .03, h]); f.ei([.451, .184, .066], [.0235, .0245, .0225], s2, vEins, h => [3, h, 0, 0]);
  for (let i = 0; i < 6; i++) { const o: V3 = [.5 - (i % 3) * .009, .124 - Math.floor(i / 3) * .012, .046 + (i % 3) * .003], w = .1 - i * .16, ln = .062 + rausch(i + 2) * .035, e: V3 = [o[0] + ln * (.12 - (i % 3) * .3), o[1] + ln * w - .008, o[2] + ln * .86], a = f.punkt([o[0], o[1] - .0011, o[2]], [.78, .73, .64], [4.2, 0, 0, 0]), b = f.punkt([o[0], o[1] + .0011, o[2]], [.78, .73, .64], [4.2, 0, 0, 0]), c = f.punkt(e, [.85, .8, .72], [4.2, 0, 0, 0]); f.eck(a, b, c); f.eck(a, c, b); } f.spiegel(g);
  f.ei([.474, .096, 0], [.031, .017, .028], s2, [1.4, 1.33, 1.24], () => [7, .5, .4, -1]); f.ei([.515, .1415, 0], [.0125, .0115, .0185], s2, [.028, .022, .02], () => [4, 0, 0, 0]); return f.netz();
}

/** Deichschaf, .42 hoch: Wolle aus runden Buckeln, Gesicht und Beine glatt. */
function schafForm(fein: number): THREE.BufferGeometry {
  const f = new TierForm(), seg = [8, 14, 18][fein], voll = fein > 0; let l = ringe([[-.3, .315, .0001, .0001], [-.29, .315, .055, .055], [-.255, .312, .104, .1], [-.2, .306, .133, .13], [-.13, .302, .146, .146], [-.05, .3, .15, .152], [.03, .302, .149, .151], [.11, .307, .142, .142], [.18, .315, .126, .122], [.235, .328, .098, .09], [.265, .338, .055, .05], [.275, .34, .0001, .0001]]); if (!voll) l = l.filter((_, i) => ![1, 4, 6, 8, 10].includes(i));
  const bu = (i: number, k: number) => voll ? .93 + .13 * rausch(i * 7.3 + k * 3.1) + .05 * ((i + k) % 2) : 1; f.schlauch(l, seg, (_i, w) => grau3(1 - .22 * glatt(1.7, 2.9, Math.abs(w))), (_i, w, q) => [0, q.x, w * .15, 0], undefined, bu);
  f.schlauch(ringe([[.12, .335, .09, .085], [.2, .355, .088, .075], [.27, .377, .072, .062], [.325, .397, .06, .053], [.355, .407, .046, .042]]), voll ? 10 : 6, () => vEins, (_i, w, q) => [1, q.x, w * .1, 0], undefined, (i, k) => voll ? .95 + .12 * rausch(i * 5.1 + k * 2.3 + 40) : 1);
  // Kopf: Stirn, Nase, Maul
  f.schlauch(ringe([[.33, .412, .04, .038], [.365, .418, .049, .046], [.405, .414, .047, .043], [.445, .402, .037, .032], [.48, .391, .031, .027], [.505, .384, .025, .024], [.518, .381, .0001, .0001]]), voll ? 10 : 6, (i, w) => grau3(i > 4 ? .62 : 1 - .15 * glatt(1.8, 2.8, Math.abs(w))), (_i, w, q) => [1, q.x, w * .05, 1]);
  const b = f.n; for (const [hx, ph] of [[.155, 0], [-.185, 3.1416]] as const) { f.schlauch(ringe(voll ? [[-.02, 0, .04, .036], [.04, 0, .032, .028], [.09, 0, .0185, .0175], [.155, 0, .0145, .014], [.185, 0, .0165, .0165], [.1851, 0, .019, .018], [.213, 0, .0205, .019], [.215, 0, .0001, .0001]] : [[-.02, 0, .036, .034], [.09, 0, .017, .016], [.213, 0, .018, .017]]), voll ? 6 : 4, i => grau3(voll && i > 4 ? .16 : 1), () => [4, ph, hx, .5], tierLage([hx, .215, .072], [0, -1, 0], [1, 0, 0])); } f.spiegel(b, t => [4, t[1] + 3.1416, t[2], t[3]]);
  if (voll) f.schlauch(ringe([[0, 0, .03, .034], [.06, 0, .027, .03], [.12, 0, .016, .018], [.13, 0, .0001, .0001]]), 7, () => grau3(.92), (_i, w, q) => [0, q.x * 2, w * .06, 0], tierLage([-.285, .355, 0], [-.35, -1, 0], [-1, .3, 0]), (i, k) => .92 + .16 * rausch(i * 3 + k)); f.schattenBis();
  const o = f.n; f.schlauch(ringe([[-.008, 0, .009, .013], [.03, 0, .009, .021], [.06, 0, .006, .017], [.082, 0, .0001, .0001]]), voll ? 6 : 4, () => [1, .93, .88], () => [2, 0, 0, 1], tierLage([.375, .432, .04], [-.22, -.02, 1], [-.2, 1, 0])); if (voll) { const p = tierLage([.375, .432, .04], [-.22, -.02, 1], [-.2, 1, 0]), k = [[.03, .012, -.004], [.048, .012, -.004], [.048, .012, .012], [.03, .012, .012]].map(q => f.punkt(p(q as V3), [.95, .62, .03], [2.2, 0, 0, 2])); f.vier(k[0], k[1], k[2], k[3]); f.vier(k[3], k[2], k[1], k[0]); } f.spiegel(o, t => [t[0], t[1], t[2], t[3] > 1.5 ? -2 : -1]);
  if (voll) { const g = f.n; f.ei([.418, .425, .0385], [.0115, .0115, .009], 7, vEins, h => [3, h, 0, 0]); f.spiegel(g); f.ei([.507, .391, 0], [.012, .012, .017], 6, [.45, .33, .3], () => [1, 0, 0, 1]); } return f.netz();
}

/** Vogel nach Maß: Rumpf, Hals, Kopf, Schnabel, Beine, Schwanz und zwei Flügel, die sich falten. */
interface VogelMass { ringe: number[][]; farbe: (x: number, w: number) => V3; schnabel: number[][]; schnabelF: string; auge: [V3, number]; bein: { x: number; y: number; z: number; l: number; r: number; f: string; fuss: number }; schwanz: { x: number; l: number; b: number; f: V3 }; fluegel: number[][]; zu: { vorn: number; hinten: number; ry: number; rz: number; y: number } }
const MOEWE: VogelMass = {
  ringe: [[-.15, .004, .0001, .0001], [-.135, .004, .013, .02], [-.09, 0, .028, .032], [-.035, -.004, .041, .044], [.025, -.005, .045, .047], [.07, .001, .037, .039], [.1, .01, .027, .028], [.12, .015, .0235, .024], [.138, .018, .025, .0245], [.156, .0195, .023, .022], [.172, .018, .016, .0155], [.18, .016, .0001, .0001]],
  farbe: (x, w) => x < .055 && x > -.12 && Math.abs(w) < .9 ? [.44, .495, .555] : [.9, .9, .89], schnabel: [[.165, .016, .0105, .009], [.19, .015, .0085, .007], [.208, .0125, .0085, .006], [.222, .006, .003, .003], [.225, .002, .0001, .0001]], schnabelF: '#f0b429', auge: [[.162, .0245, .0185], .0052],
  bein: { x: .002, y: -.036, z: .017, l: .062, r: .0034, f: '#d9a294', fuss: .03 }, schwanz: { x: -.12, l: .075, b: .036, f: [.9, .9, .9] },
  fluegel: [[.024, .06, -.04], [.08, .068, -.044], [.15, .084, -.024], [.21, .07, -.026], [.27, .044, -.03], [.325, .01, -.04], [.372, -.036, -.05]], zu: { vorn: .072, hinten: -.205, ry: .046, rz: .049, y: -.004 },
};
const LAEUFER: VogelMass = {
  ringe: [[-.062, .004, .0001, .0001], [-.052, .003, .009, .011], [-.025, 0, .021, .022], [.005, -.001, .0255, .0265], [.03, .003, .021, .022], [.045, .009, .0155, .016], [.056, .0135, .0145, .0145], [.068, .0155, .014, .0135], [.08, .0135, .008, .008], [.084, .012, .0001, .0001]],
  farbe: (x, w) => Math.abs(w) < 1.35 ? [.36, .29, .22] : x > .05 && Math.abs(w) < 1.8 ? [.5, .43, .35] : [.92, .92, .9], schnabel: [[.077, .013, .0042, .004], [.095, .0115, .0026, .0024], [.114, .0085, .0001, .0001]], schnabelF: '#17130f', auge: [[.071, .0185, .0112], .0033],
  bein: { x: .002, y: -.019, z: .009, l: .045, r: .0024, f: '#1b1713', fuss: .015 }, schwanz: { x: -.045, l: .034, b: .012, f: [.3, .26, .22] },
  fluegel: [[.012, .032, -.02], [.045, .036, -.018], [.075, .03, -.015], [.105, .012, -.018], [.135, -.018, -.028]], zu: { vorn: .036, hinten: -.078, ry: .0265, rz: .0275, y: 0 },
};
function vogelForm(v: VogelMass, fein: number): THREE.BufferGeometry {
  const f = new TierForm(), voll = fein > 0, seg = [5, 8, 12][fein]; let r = ringe(v.ringe); if (!voll) r = r.filter((_, i) => i === 0 || i === r.length - 1 || i % 2 === 0); f.schlauch(r, seg, (i, w) => v.farbe(r[i].x, w), () => [0, 0, 0, 0]);
  // Flügel: oben gewölbt, unten flach. y im Teil ist der Weg zur Spitze, z der Weg von der Vorderkante nach hinten
  const F = v.fluegel, o = f.n, S0 = F[0][0], S1 = F[F.length - 1][0], q = voll ? F : F.filter((_, i) => i % 2 === 0), Z = v.zu, ort = (s: number, a: number, b: number, t: number): [V3, V3] => { const k = (s - S0) / (S1 - S0), y = Math.sin(Math.min(1, t * 1.45) * Math.PI) * .13 * (a - b) * (1 - k * .5), x = misch(Z.vorn, Z.hinten, k ** .8), e = glatt(.1, .75, k), an = glatt(-.12, .2, k), w = 1 + (misch(2.05 - e * .9, .1, t) - 1) * (.35 + .65 * an), rr = (.86 + .22 * an) - .55 * glatt(.45, 1, k); return [[misch(a, b, t), y, s], [x - t * .02, Z.y + Math.cos(w) * Z.ry * rr + e * .008, Math.sin(w) * Z.rz * rr]]; };
  const T = [0, .4, 1], oben = q.map(([s, a, b]) => T.map(t => { const [p, z] = ort(s, a, b, t); return f.punkt(p, vEins, [1, (s - S0) / (S1 - S0), t, 1], z); })), unten = q.map(([s, a, b]) => [0, 1].map(t => { const [p, z] = ort(s, a, b, t); return f.punkt([p[0], p[1] - .001, p[2]], vEins, [2, (s - S0) / (S1 - S0), t, 1], [z[0], z[1] * .98 - .001, z[2] * .96]); }));
  for (let i = 0; i < q.length - 1; i++) { for (let j = 0; j < 2; j++) f.vier(oben[i][j], oben[i][j + 1], oben[i + 1][j + 1], oben[i + 1][j]); f.vier(unten[i][0], unten[i + 1][0], unten[i + 1][1], unten[i][1]); } f.spiegel(o); f.schattenBis();
  const w = v.schwanz, sw = [[0, .012, -w.b * .45], [0, .012, w.b * .45], [-w.l, .006, w.b], [-w.l * 1.08, .006, 0], [-w.l, .006, -w.b]].map(p => f.punkt([w.x + p[0], p[1] * v.ringe[4][2] * 20, p[2]], w.f, [6, 0, 0, 0])); f.eck(sw[0], sw[3], sw[1]); f.eck(sw[1], sw[3], sw[2]); f.eck(sw[0], sw[4], sw[3]);
  const sf = farbe3(v.schnabelF), S = v.schnabel, x0 = S[0][0], xl = S[S.length - 1][0] - x0; f.schlauch(ringe(voll ? S : [S[0], S[S.length - 1]]), voll ? 6 : 3, () => sf, (_i, a, p) => [5, (p.x - x0) / xl, Math.cos(a), 0]);
  if (voll) { const e = f.n; f.ei(v.auge[0], [v.auge[1], v.auge[1], v.auge[1] * .7], 6, vEins, (_h, p) => [3, Math.abs(p[2]), 0, 0]); f.spiegel(e); }
  const B = v.bein, bf = farbe3(B.f), l = f.n, t: V4 = [4, B.y, B.x, 1]; if (voll) f.schlauch(ringe([[-.012, 0, B.r * 2.2, B.r * 2], [B.l * .35, 0, B.r, B.r], [B.l, 0, B.r * .8, B.r * .8]]), 4, () => bf, () => t, tierLage([B.x, B.y, B.z], [0, -1, 0], [1, 0, 0])); else { const a = [[-B.r * 1.4, 0], [B.r * 1.4, 0], [B.r, -B.l], [-B.r, -B.l]].map(p => f.punkt([B.x + p[0], B.y + p[1], B.z], bf, t)); f.vier(a[0], a[1], a[2], a[3]); }
  const fu = [[-.004, 0], [B.fuss, -B.fuss * .5], [B.fuss * 1.1, 0], [B.fuss, B.fuss * .5]].map(p => f.punkt([B.x + p[0], B.y - B.l + .003, B.z + p[1]], bf, t)); f.eck(fu[0], fu[2], fu[1]); f.eck(fu[0], fu[3], fu[2]); f.spiegel(l, q => [4, q[1], q[2], -1]); const g = f.netz(); if (!g.getAttribute('zu')) g.setAttribute('zu', new THREE.Float32BufferAttribute(f.z, 3)); return g;
}

// ---------------------------------------------------------------- Welle und Wind auf dem Rechner, gleich wie in WELLEN_GLSL

/** Wie hoch der letzte Auslauf einer Welle gerade über dem Wasserspiegel steht. */
const kAuflauf = (x: number, t = WETTERWERT.uZeit.value): number => (.055 + .05 * SEE.sturm) * (Math.sin(t * .7 + Math.sin(x * .09) * 2.1) * .6 + Math.sin(t * .43 + x * .13) * .4) * (1 - SEE_U.uFlach.value * .8);
/** Höhe der Wellen über dem Spiegel, wo das Wasser D tief ist. */
function kWelle(x: number, z: number, D: number, t = WETTERWERT.uZeit.value): number {
  const q = z - kLin(x) + Math.sin(x * .11 + t * .13) * 1.3 + Math.sin(x * .037) * 2.6, f = q / 9 - t * .2, n = Math.floor(f), a = f - n, z1 = Math.sin(n * 12.9898) * 4375.5453, r = .45 + .75 * (z1 - Math.floor(z1)), k = .62 + .38 * Math.sin(x * .16 + n * 2.7) * Math.sin(x * .071 + n * 1.3), hoch = r * k * (1 + 1.5 * SEE.sturm) * (1 - SEE_U.uFlach.value * .82);
  return kAuflauf(x, t) * glatt(.5, .05, D) + 2.1 * Math.max(0, 1 - Math.abs(a - .72) / (a > .72 ? .12 : .42)) ** 2.2 * glatt(0, .3, D) * (.055 + .12 * glatt(1.6, .45, D)) * hoch;
}
/** z, an dem der Strand gerade die Höhe y hat, von der Düne aus gesucht. */
function kUfer(x: number, y: number): number { let a = kLin(x) + 14, b = a; for (let i = 0; i < 60; i++) { b = a - 1.6; if (kHoehe(x, b) < y) break; a = b; } for (let i = 0; i < 6; i++) { const m = (a + b) / 2; if (kHoehe(x, m) < y) b = m; else a = m; } return a; }
let kWurfNr = 1; const kWurf = (): number => rausch(kWurfNr++ * 1.713 + .3), kHin = (a: number, b: number, dt: number, n: number): number => a + (b - a) * (1 - Math.exp(-dt * n));
const kTierM = new THREE.Matrix4(), kTierQ = new THREE.Quaternion(), kTierE = new THREE.Euler(0, 0, 0, 'YZX'), kTierP = new THREE.Vector3(), kTierS = new THREE.Vector3();
/** Lage eines Tiers: Ort, Blick, Nase hoch, Neigung nach rechts, Größe. */
const kTierLage = (x: number, y: number, z: number, blick: number, nick: number, roll: number, g: number): THREE.Matrix4 => kTierM.compose(kTierP.set(x, y, z), kTierQ.setFromEuler(kTierE.set(roll, blick, nick, 'YZX')), kTierS.set(g, g, g));
/** Weiche dunkle Flecken, wo ein Tier den Boden berührt. Der Schatten der Sonne setzt erst ein Stück daneben ein. */
class Bodenflecken {
  netz: THREE.InstancedMesh; private n = 0; private stark: THREE.InstancedBufferAttribute;
  constructor(private max: number) { const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); this.stark = new THREE.InstancedBufferAttribute(new Float32Array(max), 1); this.stark.setUsage(THREE.DynamicDrawUsage); g.setAttribute('stark', this.stark); this.netz = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, vertexShader: 'attribute float stark;varying vec2 vU;varying float vS;void main(){vU=uv*2.-1.;vS=stark;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 vU;varying float vS;void main(){float d=max(0.,1.-length(vU));gl_FragColor=vec4(.02,.022,.035,smoothstep(0.,.75,d)*vS);}' }), max); this.netz.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.netz.frustumCulled = false; this.netz.renderOrder = 2; this.netz.count = 0; this.netz.name = 'flecken'; }
  leer() { this.n = 0; }
  /** l lang, b breit, um blick gedreht. Folgt dem Hang. */
  setz(x: number, y: number, z: number, blick: number, l: number, b: number, stark: number) { if (this.n >= this.max || stark < .02) return; const e = .15, nx = (kHoehe(x + e, z) - kHoehe(x - e, z)) / (2 * e), nz = (kHoehe(x, z + e) - kHoehe(x, z - e)) / (2 * e), c = Math.cos(blick), s = -Math.sin(blick); this.stark.setX(this.n, stark); this.netz.setMatrixAt(this.n++, kTierM.set(c * l, 0, -s * b, x, (nx * c + nz * s) * l, 1, (-nx * s + nz * c) * b, y + .006, s * l, 0, c * b, z, 0, 0, 0, 1)); }
  fertig() { this.netz.count = this.n; this.netz.visible = this.n > 0; for (const q of [this.stark, this.netz.instanceMatrix]) { q.clearUpdateRanges(); q.addUpdateRange(0, this.n * q.itemSize); q.needsUpdate = true; } }
  weg() { this.netz.parent?.remove(this.netz); this.netz.geometry.dispose(); (this.netz.material as THREE.Material).dispose(); this.netz.dispose(); }
}
interface Reiter { x: number; y: number; z: number; v: number }
type KuestenRuf = { art: 'moewe' | 'robbe' | 'schaf'; x: number; z: number };
/** Was alle Tiere in diesem Bild wissen müssen. fern: Größe des Kreises, in dem Tiere stehen. */
interface TierUm { cam: THREE.Vector3; r: Reiter | null; t: number; dt: number; wind: number; wx: number; wz: number; rufe: KuestenRuf[]; neu: boolean; blick: [number, number]; nah: number; fleck: Bodenflecken }
const kSicht = (u: TierUm, x: number, z: number): [number, boolean] => { const dx = x - u.cam.x, dz = z - u.cam.z, d = Math.hypot(dx, dz); return [d, d < 3 || dx * u.blick[0] + dz * u.blick[1] > -.15 * d - 1.5]; };

// ---------------------------------------------------------------- Robben

interface Robbe { x: number; z: number; b: number; g: number; f: V3; s: number; hx: number; hz: number; hb: number; art: 'liegt' | 'geht' | 'treibt'; zx: number; zz: number; heim: boolean; t: number; laune: number; weg: number; tauch: number; ph: number; nass: number; tempo: number; y: number; /** hals, dreh, nick, schwanz, roll, auge, fächer, buckel, aufrecht im Wasser, abgetaucht, kratzen */ ist: number[]; soll: number[] }
const ROBBENFELL: V3[] = [[.34, .31, .265], [.27, .235, .19], [.43, .39, .32], [.19, .175, .16], [.37, .29, .2], [.3, .29, .28]], ROBBENTEMPO = [3.2, 3.4, 3.4, 2.6, 2.4, 6, 3, 5, 2.4, 3.2, 5];
class Robben {
  l: Robbe[] = []; private scheu = 0; private still = 0;
  constructor(private h: Herde, n: number) {
    for (let i = 0; this.l.length < n && i < 400; i++) { const w = rausch(i * 3.7 + 1) * 6.283, k = Math.sqrt(rausch(i * 5.1 + 2)), [x, z] = kOrt(PLATE.u - 2 + Math.cos(w) * k * 15, PLATE.q + 1 + Math.sin(w) * k * 5.5), g = [1.12, .92, 1.02, .8, 1.18, .72][this.l.length % 6]; if (this.l.some(r => Math.hypot(r.hx - x, r.hz - z) < .95 + .25 * rausch(i))) continue;
      const hb = Math.PI * .5 + (rausch(i * 9.1) - .5) * 4.4; this.l.push({ x, z, b: hb, g, f: ROBBENFELL[(this.l.length * 5 + 2) % 6], s: rausch(i * 2.3 + 9), hx: x, hz: z, hb, art: 'liegt', zx: x, zz: z, heim: true, t: rausch(i) * 6, laune: this.l.length % 5, weg: 0, tauch: 0, ph: i, nass: 0, tempo: 0, y: 0, ist: [.3, 0, 0, .3, 0, 0, .3, 0, 0, 0, 0], soll: [.3, 0, 0, .3, 0, 0, .3, 0, 0, 0, 0] }); }
  }
  /** Nächste tiefe Stelle, weg vom Reiter. */
  private wasser(r: Robbe, um: Reiter | null, weit: number): boolean {
    let best = 1e9; for (let i = 0; i < 48; i++) { const w = i * 2.4 + r.s * 6, k = 2 + weit * Math.sqrt((i + .5) / 48), x = r.x + Math.cos(w) * k, z = r.z + Math.sin(w) * k; if (SEE.y - kHoehe(x, z) < .36 || this.l.some(q => q !== r && q.art !== 'liegt' && Math.hypot(q.zx - x, q.zz - z) < 1.3)) continue; let c = Math.abs(k - weit * .45); if (um) { const d = Math.hypot(x - um.x, z - um.z), a = ((x - r.x) * (um.x - r.x) + (z - r.z) * (um.z - r.z)) / k / Math.max(.5, Math.hypot(um.x - r.x, um.z - r.z)); c = k * .7 + Math.max(0, 13 - d) * 1.6 + Math.max(0, a) * 14; } if (c < best) { best = c; r.zx = x; r.zz = z; } } return best < 1e9;
  }
  private stimmung(r: Robbe) { r.laune = Math.floor(kWurf() * 7); r.t = [7, 9, 3.4, 5, 9, 6, 8][r.laune] * (.7 + kWurf() * .8); const s = r.soll, z = kWurf() - .5; const L: number[][] = [[.02, z * .5, -.05, .12, 0, 1, .1], [.72, z, -.3, .95, .12, 0, .75], [.42, .75, -.1, .35, -.42, .35, .3], [.95, z * 2.1, -.62, .5, 0, 0, .35], [.38, z * .6, .1, .62, 1.15 * Math.sign(z || 1), .5, .6], [.16, z * 1.4, 0, .3, .25, .75, .25], [.55, z * 1.2, -.4, .7, 0, .2, .55]]; L[r.laune].forEach((v, i) => { s[i] = v; }); s[7] = s[8] = s[9] = 0; }
  stelle(u: TierUm) {
    const { dt, r: R, t } = u; this.h.leer(); this.scheu = Math.max(0, this.scheu - dt * .25); this.still += dt; const [mx, mz] = kOrt(PLATE.u, PLATE.q); if (Math.hypot(u.cam.x - mx, u.cam.z - mz) > 150) { this.h.fertig(); return; }
    for (const r of this.l) {
      const s = r.soll, d = R ? Math.hypot(R.x - r.x, R.z - r.z) : 99, tief = SEE.y - kHoehe(r.x, r.z), zu = R ? winkel(Math.atan2(-(R.z - r.z), R.x - r.x) - r.b) : 0; r.t -= dt;
      if (u.neu) { r.x = r.hx; r.z = r.hz; r.b = r.hb; r.art = 'liegt'; r.tauch = 0; r.nass = 0; if (SEE.y - kHoehe(r.x, r.z) > .1) { r.art = 'treibt'; r.nass = 1; if (this.wasser(r, null, 9)) { r.x = r.zx; r.z = r.zz; } } this.stimmung(r); }
      if (r.art === 'liegt') {
        r.nass = Math.max(0, r.nass - dt * .012); s[7] = s[8] = s[9] = 0; if (tief > .13) { r.art = 'treibt'; r.t = 2; } const flieht = d < 8 + (r.s - .5) * 2.4 + this.scheu;
        if (flieht) { r.weg += dt * (1 + (R!.v > 2 ? 1.4 : 0)); s[0] = 1; s[1] = klemm(-zu, -1.15, 1.15); s[2] = -.5; s[4] = 0; s[5] = 0; if (r.weg > .15 + r.s * .9) { r.weg = 0; if (this.wasser(r, R, 26)) { r.art = 'geht'; r.heim = false; this.scheu = Math.min(3, this.scheu + .8); this.still = 0; u.rufe.push({ art: 'robbe', x: r.x, z: r.z }); } } }
        else if (d < 16 + r.s * 2) { if (r.weg === 0 && r.laune >= 0) { r.laune = -1; if (kWurf() < .3) u.rufe.push({ art: 'robbe', x: r.x, z: r.z }); } s[0] = .92 + r.s * .2; s[1] = klemm(-zu, -1.15, 1.15); s[2] = -.52; s[3] = .45 + .3 * r.s; s[4] = 0; s[5] = 0; s[6] = .5; if (Math.abs(zu) > 1.3) { r.b += Math.sign(zu) * dt * .5; s[7] = .02; r.ph += dt * 5; } }
        else { r.weg = 0; if (r.t < 0 || r.laune < 0) { this.stimmung(r); if (kWurf() < .05 && d < 45) u.rufe.push({ art: 'robbe', x: r.x, z: r.z }); } }
        s[10] = r.laune === 2 && d > 16 ? .72 + .2 * Math.sin(t * 9 + r.s * 9) : 0;
      } else {
        const schwimmt = tief > .26, dx = r.zx - r.x, dz = r.zz - r.z, w = Math.hypot(dx, dz); s[10] = 0; if (schwimmt) { r.nass = 1; } let v = 0;
        if (r.art === 'geht') {
          if (w < .25) { r.art = r.heim ? 'liegt' : 'treibt'; r.t = 5 + kWurf() * 6; if (r.heim) { r.laune = 0; } r.tauch = 0; }
          else { const h = winkel(Math.atan2(-dz, dx) - r.b); r.b += klemm(h, -1, 1) * dt * (schwimmt ? 2.6 : 2.2); v = (schwimmt ? r.tauch > 0 ? 2.1 : r.heim ? .7 : 1.1 : (r.heim ? .5 : 1.35) * (.35 + .9 * Math.max(0, Math.sin(r.ph - .4)))) * klemm(1.3 - Math.abs(h), .1, 1); }
        } else {
          if (R && d < 34) r.b += klemm(zu, -1, 1) * dt * 1.4; else if (r.t < 0) { r.t = 6 + kWurf() * 9; r.zx = r.x; r.zz = r.z; if (this.wasser(r, null, 7)) { r.art = 'geht'; r.heim = false; r.tauch = kWurf() < .4 ? 1 : 0; } }
          if (R && d < 5) { if (this.wasser(r, R, 20)) { r.art = 'geht'; r.heim = false; r.tauch = 1; } } if (this.still > 20 + r.s * 25 && (d > 24 || !R) && kHoehe(r.hx, r.hz) > SEE.y + .05) { r.art = 'geht'; r.heim = true; r.zx = r.hx; r.zz = r.hz; r.tauch = 0; }
        }
        // Platscht hinein und taucht erst einmal weg
        if (r.art === 'geht' && !r.heim && !r.tauch && schwimmt && r.tempo && r.ist[8] < .1) { r.tauch = 1; GISCHT.platsch(r.x, r.z, SEE.y, r.b, 1.1 * r.g); } if (r.art !== 'geht' || w < 1.6) r.tauch = 0;
        r.tempo = v; r.x += Math.cos(r.b) * v * dt; r.z -= Math.sin(r.b) * v * dt; const auf = schwimmt ? Math.asin(klemm((tief - .1) / (.62 * r.g), 0, .8)) : 0, unten = r.tauch > 0 ? 1 : 0, b = auf * (1 - unten * .9) * (v > .5 ? .45 : 1);
        s[8] = b; s[9] = unten; s[4] = 0; s[5] = 0; s[3] = schwimmt ? .05 : .15; s[6] = schwimmt ? .3 : .5; s[7] = schwimmt ? 0 : .055; r.ph += dt * (schwimmt ? 3 : r.heim ? 6.5 : 10.5); if (schwimmt) { s[0] = -b * .55 + (1 - unten) * .1; s[2] = -b * .5; s[1] = r.art === 'treibt' && R ? klemm(-zu, -1, 1) : 0; } else { s[0] = .75; s[2] = -.5; s[1] = 0; }
      }
      for (let i = 0; i < 11; i++) r.ist[i] = u.neu ? s[i] : kHin(r.ist[i], s[i], dt, ROBBENTEMPO[i] * (r.art === 'liegt' && i < 5 ? .8 : 1));
      const a = r.ist, bo = kHoehe(r.x, r.z), ne = Math.atan2(kHoehe(r.x + Math.cos(r.b) * .4, r.z - Math.sin(r.b) * .4) - kHoehe(r.x - Math.cos(r.b) * .4, r.z + Math.sin(r.b) * .4), .8), D = SEE.y - bo, nass = glatt(.16, .34, D), we = D > .05 ? kWelle(r.x, r.z, D) * .8 : 0, nk = ne * (1 - nass) + a[8] + a[9] * -.12;
      // Der Hals liegt im Wasser, das Gesicht darüber
      const oben = SEE.y + we + .012 * Math.sin(t * 1.3 + r.s * 20) - .02 * r.g - a[9] * .55 - Math.sin(nk) * .31 * r.g - Math.cos(nk) * .1 * r.g, y = Math.max(bo - .024 + .012 * Math.abs(Math.sin(a[4])) * r.g, misch(bo - .024, oben, nass)); r.y = y; const [dk, da] = kSicht(u, r.x, r.z); if (!da || dk > 130) continue;
      if (dk < u.nah * 1.6) u.fleck.setz(r.x, bo, r.z, r.b, .98 * r.g, .52 * r.g, .8 * (1 - nass)); const wach = a[5] > .6 || (t * .23 + r.s * 7) % 1 > .035 ? a[5] : 1; this.h.setz(dk < u.nah * .8 ? 0 : 1, kTierLage(r.x, y, r.z, r.b, nk, a[4], r.g), r.f, [a[0] + .02 * Math.sin(t * .9 + r.s * 30), a[1] + .05 * Math.sin(t * .37 + r.s * 12), a[2], a[3] + .05 * Math.sin(t * .6 + r.s * 40)], [a[10] * (r.s > .5 ? 1 : -1), wach, a[6] + .1 * Math.sin(t * .8 + r.s * 17), r.ph], [r.s, r.nass, a[7] * r.g, t * 1.5 + r.s * 6]);
    } this.h.fertig();
  }
}

// ---------------------------------------------------------------- Möwen

interface Platz { x: number; y: number; z: number; pfahl: boolean }
interface Moewe { x: number; y: number; z: number; vx: number; vy: number; vz: number; b: number; roll: number; nick: number; art: 'sitzt' | 'geht' | 'fliegt' | 'landet'; t: number; s: number; g: number; auf: number; bein: number; ph: number; fl: number; cx: number; cz: number; R: number; H: number; um: number; p: Platz | null; kopf: number; kopfZ: number; hals: number; halsZ: number; schritt: number; lauf: number; alarm: number; /** So weit dreht sie sich noch */ rest: number }
class Moewen {
  l: Moewe[] = []; private stangen: Platz[] = []; private ruf = 3;
  constructor(private h: Herde, private n: number) {
    // Pfahlreihen der Buhnen, die Molenkante und ihr Kopf
    for (const u of BUHNEN) buhnenLage(u).forEach((m, i) => { if (i % 5 === 2) this.stangen.push({ x: m.elements[12], y: m.elements[13] + .012, z: m.elements[14], pfahl: true }); });
    for (let q = 4; q > -45; q -= 2.3) for (const u of [18.2, 21.8]) { const [x, z] = kOrt(u, q); this.stangen.push({ x, y: Math.max(kHoehe(x, z), KAI_Y), z, pfahl: true }); }
    for (let i = 0; i < n; i++) this.l.push({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, b: 0, roll: 0, nick: 0, art: 'fliegt', t: 0, s: rausch(i * 3.3 + 7), g: 1.08 + .14 * rausch(i * 9.7), auf: 1, bein: 0, ph: i * 1.7, fl: 0, cx: 0, cz: 0, R: 9, H: 5, um: 1, p: null, kopf: 0, kopfZ: 0, hals: .3, halsZ: .3, schritt: 0, lauf: 0, alarm: 0, rest: 0 });
  }
  /** Freier Platz zwischen von und bis Einheiten vom Reiter: auf Pfählen oder in einem Trupp am Wasser. */
  private platz(x: number, z: number, von: number, bis: number): Platz | null {
    const frei = (p: Platz) => { const d = Math.hypot(p.x - x, p.z - z); return d > von && d < bis && p.y > SEE.y + .06 && !this.l.some(m => m.p && Math.hypot(m.p.x - p.x, m.p.z - p.z) < .75); };
    if (kWurf() < .5) { const l = this.stangen.filter(p => frei(p) && p.y > SEE.y + .25); if (l.length) return l[Math.floor(kWurf() * l.length)]; }
    for (let i = 0; i < 8; i++) { const n = Math.round((x - KU + (kWurf() - .5) * 2 * bis) / 27), u = n * 27 + rausch(n * 3.1) * 15; if (u < 70 || u > 748 || Math.abs(u - 394) < 14) continue; const w = kWurf() * 6.283, k = .7 + 2.4 * Math.sqrt(kWurf()), px = KU + u + Math.cos(w) * k, pz = kUfer(px, SEE.y + .09) + .7 + Math.max(-.5, Math.sin(w) * k * .7) + rausch(n) * 1.2, p = { x: px, y: kHoehe(px, pz), z: pz, pfahl: false }; if (frei(p)) return p; } return null;
  }
  private kreis(m: Moewe, x: number, z: number) { const w = kWurf() * 6.283, k = 9 + kWurf() * 26; m.cx = x + Math.cos(w) * k; m.cz = Math.min(kLin(x) + 26, z * .4 + (kLin(x) - 14) * .6 + Math.sin(w) * k * .7); m.R = 5 + kWurf() * 8; m.H = 3.2 + kWurf() * 5.5; m.um = kWurf() < .5 ? -1 : 1; m.t = 14 + kWurf() * 26; m.art = 'fliegt'; m.p = null; }
  private setz(m: Moewe, x: number, z: number, von: number, bis: number, sitzt: boolean) {
    const p = sitzt ? this.platz(x, z, von, bis) : null; m.vx = m.vy = m.vz = 0; m.roll = m.nick = 0; m.alarm = 0; if (p) { m.art = 'sitzt'; m.p = p; m.x = p.x; m.y = p.y; m.z = p.z; m.auf = 0; m.bein = 1; m.t = 10 + kWurf() * 50; m.b = Math.atan2(WELTLICHT.uWind.value.y, -WELTLICHT.uWind.value.x) + (kWurf() - .5) * 1.6; return; }
    this.kreis(m, x, z); const w = kWurf() * 6.283, k = von + kWurf() * (bis - von); m.x = x + Math.cos(w) * k; m.z = Math.min(kLin(x) + 40, z + Math.sin(w) * k); if (von > 30) { m.cx = misch(m.cx, m.x, .4); m.cz = misch(m.cz, m.z, .4); } m.y = Math.max(kHoehe(m.x, m.z), SEE.y) + m.H; m.auf = 1; m.bein = 0; m.b = w; m.vx = Math.cos(w) * 3; m.vz = -Math.sin(w) * 3;
  }
  stelle(u: TierUm) {
    const { dt, r: R, t } = u, X = R ? R.x : u.cam.x, Z = R ? R.z : u.cam.z, sturm = glatt(.75, 1.2, u.wind), wk = .3 + 2.3 * u.wind, WX = u.wx * wk, WZ = u.wz * wk; this.h.leer(); if ((this.ruf -= dt) < 0) { this.ruf = 2.5 + kWurf() * 6; const l = this.l.filter(m => m.art === 'fliegt' && Math.hypot(m.x - X, m.z - Z) < 34); if (l.length) { const m = l[Math.floor(kWurf() * l.length)]; u.rufe.push({ art: 'moewe', x: m.x, z: m.z }); } }
    this.l.forEach((m, i) => {
      let d = Math.hypot(m.x - X, m.z - Z); if (u.neu) this.setz(m, X, Z, 9, 62, i % 5 > 1); else if (d > 84) { this.setz(m, X, Z, 66, 80, i % 5 > 1); d = Math.hypot(m.x - X, m.z - Z); }
      m.t -= dt; const bo = Math.max(kHoehe(m.x, m.z), SEE.y); let schlag = 0, halsH = .75;
      if (m.art === 'sitzt' || m.art === 'geht') {
        const p = m.p!, nah = R ? d < 5 + m.s * 1.4 + R.v * .35 : false, hx = m.x - X, hz = m.z - Z, hl = Math.max(.01, Math.hypot(hx, hz)); let v = 0, zu = m.b;
        if (nah) { m.alarm += dt; halsH = 1.05; if (!p.pfahl && d > 1.8 && m.alarm < .5 + m.s * .7 && R!.v < 2.6) { zu = Math.atan2(-hz, hx); v = 1.15; } else if (m.alarm > .1 + m.s * .35) { m.art = 'fliegt'; this.kreis(m, m.x + hx / hl * 14, m.z + hz / hl * 14); m.vy = 1.7; m.vx = hx / hl * 1.6; m.vz = hz / hl * 1.6; m.fl = 1; m.t = 9 + kWurf() * 14; if (kWurf() < .4) u.rufe.push({ art: 'moewe', x: m.x, z: m.z }); } }
        else { m.alarm = Math.max(0, m.alarm - dt * .3);
          if (!p.pfahl && kHoehe(m.x, m.z) < SEE.y + kAuflauf(m.x) + .02) { zu = -Math.PI / 2 + (m.s - .5); v = .7; } else if (m.art === 'geht') { v = .3; zu = m.b + (m.s - .5) * dt; if (m.t % 3 < 1.4) { v = 0; } } else zu = winkel(Math.atan2(WZ, -WX) + (m.s - .5) * 1.1);
          if (m.t < 0) { if (!p.pfahl && kWurf() < .55) { m.art = m.art === 'geht' ? 'sitzt' : 'geht'; m.t = 4 + kWurf() * 12; m.rest = (kWurf() - .5) * 1.2; } else { this.kreis(m, X, Z); m.vy = 1.4; m.fl = 1; } } if (kWurf() < dt * .5) m.kopfZ = (kWurf() - .5) * 2.2; if (kWurf() < dt * .3) m.halsZ = .5 + kWurf() * .5; halsH = m.halsZ; }
        if (m.art === 'sitzt' || m.art === 'geht') { const dr = klemm(m.rest, -dt * 2, dt * 2); m.rest -= dr; m.b += dr + klemm(winkel(zu - m.b), -1, 1) * dt * (v ? 5 : .9); m.x += Math.cos(m.b) * v * dt; m.z -= Math.sin(m.b) * v * dt; if (!p.pfahl) { p.x = m.x; p.z = m.z; m.y = kHoehe(m.x, m.z); } m.schritt += v * dt * 26; m.lauf = kHin(m.lauf, v ? .55 : 0, dt, 9); m.auf = Math.max(0, m.auf - dt * 2.6); m.bein = Math.min(1, m.bein + dt * 4); m.roll = kHin(m.roll, 0, dt, 8); m.nick = kHin(m.nick, .1, dt, 6); m.fl = kHin(m.fl, 0, dt, 9); }
      }
      if (m.art === 'fliegt' || m.art === 'landet') {
        let gx: number, gz: number, gy: number; m.lauf = 0;
        if (m.art === 'landet') {
          const p = m.p!, dx = p.x - m.x, dz = p.z - m.z, w = Math.hypot(dx, dz), v = klemm(w * .95, .25, 3.4); gx = dx / Math.max(.01, w) * v; gz = dz / Math.max(.01, w) * v; gy = p.y + w * .34 - m.y; if (!p.pfahl && w > 1) p.y = kHoehe(p.x, p.z); if (w < .3) { const k = 1 - Math.exp(-dt * 7); m.x += dx * k; m.z += dz * k; m.y += (p.y - m.y) * k; gx = gz = gy = 0; m.vx *= 1 - k; m.vz *= 1 - k; }
          if (w < .05 && Math.abs(m.y - p.y) < .05) { m.art = 'sitzt'; m.x = p.x; m.z = p.z; m.y = p.y; m.t = 14 + kWurf() * 46; } if (R && Math.hypot(p.x - X, p.z - Z) < 6.5) this.kreis(m, X, Z); schlag = glatt(6, 1.5, w); m.bein = kHin(m.bein, w < 3.4 ? 1 : 0, dt, 4); halsH = .35;
        } else {
          // Kreisen: der Mitte entlang der Tangente folgen. Im Sturm hängen sie über einer Stelle im Wind
          const dx = m.x - m.cx, dz = m.z - m.cz, w = Math.max(.1, Math.hypot(dx, dz)), aus = klemm((m.R - w) * .35, -1.2, 1.2), v = 3.5; gx = (-dz / w * m.um + dx / w * aus) * v; gz = (dx / w * m.um + dz / w * aus) * v; const l = Math.hypot(gx, gz) / v; gx /= l; gz /= l;
          const sx = klemm((m.cx + Math.sin(t * .13 + m.s * 9) * 6 - m.x) * .4, -1.5, 1.5), sz = klemm((m.cz + Math.sin(t * .17 + m.s * 20) * 5 - m.z) * .4, -1.5, 1.5); gx = misch(gx, sx, sturm); gz = misch(gz, sz, sturm); gy = bo + m.H + Math.sin(t * .31 + m.s * 30) * 1.1 - m.y; if (R && d < 5 && m.y - (R.y || 0) < 2.4) gy += 2; m.bein = kHin(m.bein, 0, dt, 2.5);
          if (m.t < 0) { const p = kWurf() < .7 ? this.platz(X, Z, 12, 56) : null; if (p) { m.p = p; m.art = 'landet'; } else { const h = m.H; this.kreis(m, X, Z); m.H = h; } }
        }
        const k = 1 - Math.exp(-dt * (m.art === 'landet' ? 2.6 : 1.5)); m.vx += (gx - m.vx) * k; m.vz += (gz - m.vz) * k; m.vy = kHin(m.vy, klemm(gy * .9, -1.5, 1.5), dt, 2.2); m.x += m.vx * dt; m.z += m.vz * dt; m.y = Math.max(m.y + m.vy * dt, m.art === 'landet' ? m.p!.y : Math.min(bo + .25, m.y + dt * 1.5));
        const ax = m.vx - WX, az = m.vz - WZ, h = klemm(winkel(Math.atan2(-az, ax) - m.b), -1.2, 1.2) * 2.6; m.b += h * dt; m.roll = kHin(m.roll, (klemm(-h * .55, -.85, .85) + Math.sin(t * 1.7 + m.s * 40) * (.05 + .16 * sturm)) * (m.art === 'landet' ? glatt(.1, 1.2, m.y - m.p!.y) : 1), dt, m.art === 'landet' ? 6 : 4); m.nick = kHin(m.nick, klemm(m.vy * .22, -.3, .4) + (m.art === 'landet' ? schlag * .45 : 0) + .04, dt, 4);
        // Beim Steigen schlagen sie, sonst gleiten sie und schlagen nur ab und zu
        schlag = Math.max(schlag, glatt(.15, .8, m.vy), .85 * glatt(.45, .75, Math.sin(t * .5 + m.s * 50) * .5 + .5) * (1 - sturm * .8), .12 * sturm); m.fl = kHin(m.fl, schlag, dt, 3.5); m.auf = Math.min(1, m.auf + dt * 3.4); m.halsZ = .5; m.kopfZ = Math.sin(t * .4 + m.s * 60) * .5; if (m.art === 'fliegt') halsH = .12;
      }
      m.ph += dt * (13 + 5 * (m.art === 'landet' ? 1 : 0)) * (.5 + .5 * m.fl); m.kopf = kHin(m.kopf, m.kopfZ, dt, 7); m.hals = kHin(m.hals, halsH, dt, 5); const [dk, da] = kSicht(u, m.x, m.z), g = m.g * glatt(83, 68, d); if (!da || g < .02) return;
      if (dk < u.nah && m.art !== 'fliegt' && m.p && !m.p.pfahl) u.fleck.setz(m.x, m.y, m.z, m.b, .3 * g, .17 * g, .5 * glatt(.5, .05, m.y - kHoehe(m.x, m.z))); const st = .062 * m.bein + .036, /* Am Boden gehen die Flügel nur nach oben auf */ frei = m.p ? glatt(.05, .7, m.y - m.p.y) : glatt(.1, .8, m.y - bo), a1 = misch(.62 + .2 * m.fl * Math.sin(m.ph), m.fl * Math.sin(m.ph) * .72 + misch(.16, .05, sturm) + m.fl * .1, frei), a2 = misch(-.15, m.fl * Math.sin(m.ph - 1.15) * .62 - misch(.2, .42, sturm), frei);
      this.h.setz(dk < u.nah ? 0 : 1, kTierLage(m.x, m.y + st * g, m.z, m.b, m.nick, m.roll, g), vEins, [m.hals, -m.kopf * (1 - .5 * m.auf), -m.hals * .92 + (m.art === 'fliegt' ? -.12 : 0), m.bein], [m.auf * misch(1, .86, sturm), a1, a2, m.auf * (m.art === 'landet' ? 1.2 : .6)], [m.s, m.schritt, m.lauf, 0]);
    }); this.h.fertig();
  }
}

// ---------------------------------------------------------------- Strandläufer

interface Saumvogel { x: number; z: number; b: number; v: number; s: number; ufer: number; pick: number; pause: number; schritt: number; sx: number; sz: number; sy: number; ex: number; ez: number; y: number }
/** Ein Schwarm, der am Saum der Wellen lebt: hinunter, wenn das Wasser geht, und mit schnellen Beinen herauf, wenn es kommt. */
class Saumschwarm {
  l: Saumvogel[] = []; private cx = NaN; private flug = 0; private dauer = 6; private seite = 1; private gx = 0; private z0 = 0; private z1 = 0;
  constructor(private h: Herde, n: number) { for (let i = 0; i < n; i++) this.l.push({ x: 0, z: 0, b: 0, v: 0, s: rausch(i * 4.7 + 3), ufer: 0, pick: 0, pause: 0, schritt: 0, sx: 0, sz: 0, sy: 0, ex: 0, ez: 0, y: 0 }); }
  private setz(x: number) { x = klemm(x, KU + 84, KU + 740); if (Math.abs(x - KU - 394) < 16) x += 34; this.cx = x; this.flug = 0; for (const q of this.l) { q.x = x + (q.s - .5) * 7 + (kWurf() - .5) * 1.6; q.ufer = kUfer(q.x, SEE.y + .02); q.z = q.ufer + .3 + kWurf() * .9; q.v = 0; q.b = kWurf() * 6.28; } }
  stelle(u: TierUm) {
    const { dt, r: R, t } = u, X = R ? R.x : u.cam.x, Z = R ? R.z : u.cam.z; this.h.leer(); if (u.neu || !(Math.abs(this.cx - X) < 72)) this.setz(X + (u.neu ? 13 : 62) * (u.blick[0] < -.2 ? -1 : 1)); if (Math.abs(Z - kLin(this.cx)) > 90 && !this.flug) { this.h.fertig(); return; }
    let nah = 99; for (const q of this.l) if (R) nah = Math.min(nah, Math.hypot(q.x - R.x, q.z - R.z)); if (!this.flug && R && nah < 4.6 + R.v * .4) { this.flug = 1e-4; this.seite = this.cx > R.x ? 1 : -1; if (kWurf() < .25) this.seite *= -1; this.gx = klemm(this.cx + this.seite * (20 + kWurf() * 12), KU + 84, KU + 740); if (Math.abs(this.gx - KU - 394) < 16) this.gx += 34; if (Math.abs(this.gx - this.cx) < 12) this.gx = this.cx - this.seite * 24; this.dauer = 5.6 + Math.abs(this.gx - this.cx) * .11; for (const q of this.l) { q.sx = q.x; q.sz = q.z; q.sy = q.y; q.ex = this.gx + (q.s - .5) * 7 + (kWurf() - .5) * 1.6; q.ufer = kUfer(q.ex, SEE.y + .02); q.ez = q.ufer + .5 + kWurf() * .8; } this.z0 = this.l.reduce((a, q) => a + q.z, 0) / this.l.length; this.z1 = this.l.reduce((a, q) => a + q.ez, 0) / this.l.length; }
    const f = this.flug, ox = this.cx; if (f) { this.flug = Math.min(1, f + dt / this.dauer); }
    const mitte = (k: number): V3 => { const e = k * k * (3 - 2 * k), x = misch(ox, this.gx, e); return [x, SEE.y + .7 + 1.7 * Math.sin(Math.min(1, k * 1.05) * Math.PI) + .35 * Math.sin(k * 14), misch(this.z0, this.z1, e) - Math.sin(k * Math.PI) * 7 + Math.sin(k * 9) * 1.2]; }; const m0 = mitte(f), m1 = mitte(Math.min(1, f + .01));
    for (const q of this.l) {
      let y: number, auf = 0, nick = 0, roll = 0, a1 = 0, a2 = 0, bein = 1, hals = .5;
      if (f) {
        const o = (n: number) => Math.sin(t * (.9 + .7 * q.s) + q.s * 40 + n * 2.1), st = klemm(f * this.dauer - q.s * .45, 0, 9), s0 = glatt(0, 2, st), hoch = glatt(0, 1.1, st), s1 = glatt(1, .8, f + (q.s - .5) * .05), px = m0[0] + (q.s - .5) * 4.4 + o(0) * .5, py = m0[1] + o(1) * .45 + (rausch(q.s * 91) - .5) * .9, pz = m0[2] + (rausch(q.s * 57) - .5) * 2.6 + o(2) * .4, ax = q.x, az = q.z;
        q.x = misch(q.ex, misch(q.sx, px, s0), s1); q.z = misch(q.ez, misch(q.sz, pz, s0), s1); const bo = Math.max(kHoehe(q.x, q.z), SEE.y); q.y = y = Math.max(bo, misch(kHoehe(q.ex, q.ez), misch(q.sy, py, hoch), s1)); if (dt > 0) { const vx = (q.x - ax) / dt, vz = (q.z - az) / dt; if (Math.hypot(vx, vz) > .3) q.b += winkel(Math.atan2(-vz, vx) - q.b) * (1 - Math.exp(-dt * 9)); q.v = Math.hypot(vx, vz); } auf = glatt(0, .1, st) * glatt(1, .985, f); bein = 1 - auf; hals = .1;
        const gl = glatt(.6, .8, Math.sin(t * 1.1 + f * 20)); a1 = (Math.sin(t * 46 + q.s * 9) * .85 * (1 - gl * .8) + .15) * auf; a2 = (Math.sin(t * 46 + q.s * 9 - 1) * .5 * (1 - gl * .8) - .12) * auf; roll = Math.sin(f * this.dauer * 1.25) * .75 * s0 * s1; nick = klemm((m1[1] - m0[1]) * 3, -.3, .3);
      } else {
        for (const o of this.l) { const dx = q.x - o.x, dz = q.z - o.z, w = Math.hypot(dx, dz); if (o !== q && w < .34 && w > .001) { q.x += dx / w * dt * .3; q.z += dz / w * dt * .12; } } // Keiner steht im anderen
        // Wo das Wasser gerade steht, wird je Bild ein Stück nachgeführt
        const see = SEE.y + kAuflauf(q.x), hu = kHoehe(q.x, q.ufer), ne = Math.max(.015, (kHoehe(q.x, q.ufer + .3) - kHoehe(q.x, q.ufer - .3)) / .6); q.ufer += klemm((see - hu) / ne, -1.5, 1.5) * Math.min(1, dt * 12); const kommt = Math.cos(t * .7 + Math.sin(q.x * .09) * 2.1) > -.1, ziel = q.ufer + (kommt ? .5 + q.s * .5 : .16 + q.s * .3), dz = ziel - q.z; let v = 0, zu = q.b; q.pause -= dt; q.pick -= dt;
        if (q.z < q.ufer + .1 || Math.abs(dz) > .3 && q.pause < 0) { v = klemm(Math.abs(dz) * 3, .45, 1.5); zu = Math.atan2(-dz, (rausch(q.s * 77 + Math.floor(t * .4)) - .5) * .9 + (this.cx - q.x) * .06); } else if (q.pause < -1.5) { q.pause = .5 + kWurf() * 1.4; q.pick = q.pause * (.4 + .5 * kWurf()); if (kWurf() < .5) q.b += (kWurf() - .5) * 1.4; }
        if (R) { const dr = Math.hypot(q.x - R.x, q.z - R.z); if (dr < 8) { v = Math.max(v, .9); zu = Math.atan2(-dz * .8, Math.sign(q.x - R.x) * 1.2); } } q.b += klemm(winkel(zu - q.b), -1, 1) * dt * 8; q.v = kHin(q.v, v, dt, 14); q.x += Math.cos(q.b) * q.v * dt; q.z -= Math.sin(q.b) * q.v * dt; q.schritt += q.v * dt * 62; q.y = y = Math.max(kHoehe(q.x, q.z), see - .02); const pi = q.pick > 0 && q.v < .2; hals = pi ? -.55 : .45; nick = pi ? -.42 - .22 * Math.sin(t * 17 + q.s * 9) : -.04;
      }
      const [dk, da] = kSicht(u, q.x, q.z); if (!da || dk > 46) continue; if (dk < u.nah * .6 && !f) u.fleck.setz(q.x, q.y, q.z, q.b, .15, .08, .45); const g = 1.16 * glatt(46, 36, dk), st = .043 * bein + .02; this.h.setz(dk < u.nah * .55 ? 0 : 1, kTierLage(q.x, y + st * g, q.z, q.b, nick, roll, g), vEins, [hals, 0, -hals * .8, bein], [auf, a1, a2, .3 + auf * .5], [q.s, q.schritt, Math.min(.75, q.v * .9) * (1 - auf), 1]);
    }
    if (this.flug >= 1) { this.flug = 0; this.cx = this.gx; for (const q of this.l) { q.v = 0; q.pause = kWurf() * .6; } } this.h.fertig();
  }
}

// ---------------------------------------------------------------- Schafe

interface Schaf { x: number; z: number; b: number; g: number; s: number; hx: number; hz: number; zx: number; zz: number; art: 0 | 1 | 2 | 3; t: number; v: number; ph: number; hals: number; dreh: number; nick: number; liegt: number; ohr: number; lamm: boolean; mutter: number; nickIst: number; drehIst: number }
class Schafherde {
  l: Schaf[] = []; private ruf = 6;
  constructor(private h: Herde, dicht: number) {
    [165, 238, 306, 478, 560, 672].forEach((u, k) => { const n = Math.round((6 + rausch(k * 3) * 4) * dicht); for (let i = 0; i < n; i++) { const a = rausch(k * 17 + i * 3.3), [x, z] = kOrt(u + (a - .5) * 19 + i % 3, 80 + (rausch(k * 7 + i * 5.9) - .5) * 13), s = rausch(k * 13 + i * 2.9 + 1), lamm = JZ3 === 0 && i % 5 > 2 && i > 0, m = this.l.length - 1; this.l.push({ x, z, b: a * 6.28, g: lamm ? .5 + s * .08 : .94 + s * .18, s, hx: x, hz: z, zx: x, zz: z, art: s > .78 && !lamm ? 2 : 0, t: s * 9, v: 0, ph: s * 6, hals: -1, dreh: 0, nick: 0, liegt: s > .78 && !lamm ? 1 : 0, ohr: 0, lamm, mutter: lamm ? m : -1, nickIst: 0, drehIst: 0 }); } });
  }
  stelle(u: TierUm) {
    const { dt, r: R, t } = u; this.h.leer(); if ((this.ruf -= dt) < 0) { this.ruf = 5 + kWurf() * 11; const l = this.l.filter(q => Math.hypot(q.x - u.cam.x, q.z - u.cam.z) < 46); if (l.length) { const q = l[Math.floor(kWurf() * l.length)]; q.art = 1; q.t = 2.5; u.rufe.push({ art: 'schaf', x: q.x, z: q.z }); } }
    for (const q of this.l) {
      const [dk, da] = kSicht(u, q.x, q.z); if (dk > 118) continue; const d = R ? Math.hypot(q.x - R.x, q.z - R.z) : 99; q.t -= dt; let v = 0, hals = -1.35, dreh = 0, nick = -.12; if (q.lamm && q.mutter >= 0 && kWurf() < dt * .2) { const m = this.l[q.mutter]; q.hx = m.x + (kWurf() - .5) * 2.4; q.hz = m.z + (kWurf() - .5) * 2; }
      if (d < 4 && R) { q.art = 3; q.t = 1.4; const l = Math.max(.1, d); q.zx = q.x + (q.x - R.x) / l * 4; q.zz = klemm(q.z + (q.z - R.z) / l * 3, kLin(q.x) + 70, kLin(q.x) + 90); } else if (d < 12 && q.art !== 3 && R && (q.s > .35 || R.v > 1.5)) { if (q.art !== 2) q.art = 1; q.t = Math.max(q.t, .8); }
      if (q.t < 0) { const w = kWurf(); if (q.art === 2) { if (w < .3) q.art = 0; } else q.art = w < .5 ? 0 : w < .72 ? 1 : w < .93 || q.lamm ? 3 : 2; q.t = [7, 3.5, 34, 5][q.art] * (.6 + kWurf() * .9); if (q.art === 3) { q.zx = q.hx + (kWurf() - .5) * 7; q.zz = klemm(q.hz + (kWurf() - .5) * 6, kLin(q.hx) + 70, kLin(q.hx) + 90); } q.dreh = (kWurf() - .5) * 1.4; }
      if (q.art === 3) { const dx = q.zx - q.x, dz = q.zz - q.z, w = Math.hypot(dx, dz); if (w < .2) { q.art = 0; q.t = 4 + kWurf() * 6; } else { v = d < 6 ? 1.5 : q.lamm ? .9 : .36; q.b += klemm(winkel(Math.atan2(-dz, dx) - q.b), -1, 1) * dt * 2.2; hals = v > 1 ? .1 : -.25; nick = .05; } }
      else if (q.art === 1 || q.art === 2) { hals = q.art === 2 ? .05 : .22; nick = -.05; dreh = q.dreh; if (R && d < 14) dreh = klemm(-winkel(Math.atan2(-(R.z - q.z), R.x - q.x) - q.b), -1.25, 1.25); } else { hals += .06 * Math.sin(t * 2.1 + q.s * 40); dreh = .28 * Math.sin(t * .6 + q.s * 30); nick += .07 * Math.sin(t * 7 + q.s * 9); if ((t * .21 + q.s * 5) % 1 > .86) v = .16; }
      if (u.neu) { q.hals = hals; q.liegt = q.art === 2 ? 1 : 0; } q.v = kHin(q.v, v, dt, 4); q.x += Math.cos(q.b) * q.v * dt; q.z -= Math.sin(q.b) * q.v * dt; q.ph += q.v * dt * (13 / q.g); q.hals = kHin(q.hals, hals, dt, 2.6); q.nickIst = kHin(q.nickIst, nick, dt, 5); q.drehIst = kHin(q.drehIst, dreh, dt, 3); q.liegt = kHin(q.liegt, q.art === 2 ? 1 : 0, dt, 1.4); if (!da) continue;
      const e = .22, cb = Math.cos(q.b), sb = Math.sin(q.b), y = kHoehe(q.x, q.z), nk = Math.atan2(kHoehe(q.x + cb * e, q.z - sb * e) - kHoehe(q.x - cb * e, q.z + sb * e), 2 * e), ro = Math.atan2(kHoehe(q.x - sb * e, q.z - cb * e) - kHoehe(q.x + sb * e, q.z + cb * e), 2 * e), ohr = .7 * Math.max(0, Math.sin(t * 13 + q.s * 9)) * ((t * .17 + q.s * 3.7) % 1 > .93 ? 1 : 0);
      if (dk < u.nah * 1.6) u.fleck.setz(q.x, y, q.z, q.b, .78 * q.g, .42 * q.g, .4 + .2 * q.liegt); this.h.setz(dk < u.nah * 1.05 ? 0 : 1, kTierLage(q.x, y - q.liegt * .148 * q.g - .004, q.z, q.b, nk + .025 * Math.sin(q.ph * 2) * Math.min(1, q.v), ro * .6, q.g), q.s > .9 ? [.5, .42, .34] : [.86, .815, .71], [q.hals * (1 - q.liegt * .1), q.drehIst, q.nickIst, Math.min(.62, .22 + q.v * .34) * glatt(.02, .16, q.v)], [q.ph, ohr, t * 1.9 + q.s * 9, q.liegt], [q.s, rausch(q.s * 7.7) > .66 ? 1 : 0, rausch(q.s * 3.1) > .5 && !q.lamm ? 1 : 0, q.lamm ? 1 : 0]);
    } this.h.fertig();
  }
}

// ---------------------------------------------------------------- Fietes Drachen

/** Ein Netz für Tuch, Schwanz und Schnur. teil: 0 Tuch, 1 Schwanz, 2 Schnur; dazu der Weg entlang und die Seite. */
class Drachen {
  netz: THREE.Mesh; /** Wie viel Schnur draußen ist, 0 bis 1 */ raus = 0; private u = { uDh: { value: new THREE.Vector3() }, uDd: { value: new THREE.Vector3() }, uDu: { value: new THREE.Vector3(0, 1, 0) }, uDr: { value: new THREE.Vector3(1, 0, 0) }, uDn: { value: new THREE.Vector3(0, 0, 1) }, uDg: { value: 1 }, uZeit: WETTERWERT.uZeit, uWind: WELTLICHT.uWind }; private wo = new THREE.Vector3(); private az = 0;
  constructor() {
    const f = new TierForm(), F = (h: string) => farbe3(h), o: V3 = [0, .46, 0], m: V3 = [0, .12, .05], l: V3 = [-.34, .12, -.05], r: V3 = [.34, .12, -.05], b: V3 = [0, -.52, 0], z: V4 = [0, 0, 0, 0], eck = (h: string, ...q: V3[]) => { const i = q.map(p => f.punkt(p, F(h), z)); f.eck(i[0], i[1], i[2]); };
    eck('#e8322f', o, l, m); eck('#ffc21f', o, m, r); eck('#2ba84a', l, b, m); eck('#1f86d8', m, b, r); // Kreuz aus Holz und ein weißer Kreis als Bauch
    for (const [p, q] of [[o, b], [l, r]]) { const s = p === o ? [.008, 0] : [0, .008], i = [[p, -1], [p, 1], [q, 1], [q, -1]].map(([v, w]) => f.punkt([(v as V3)[0] + s[0] * (w as number), (v as V3)[1] + s[1] * (w as number), (v as V3)[2] + .012], F('#7a5230'), z)); f.vier(i[0], i[1], i[2], i[3]); }
    // Lachgesicht: zwei Augen und ein Mund, wie Fiete es gemalt hat
    const kreis = (x: number, y: number, r0: number, h: string, dz: number) => { const c = f.punkt([x, y, dz], F(h), z); let a = -1; for (let i = 0; i <= 10; i++) { const w = i / 10 * 6.283, e = f.punkt([x + Math.cos(w) * r0, y + Math.sin(w) * r0, dz], F(h), z); if (a >= 0) f.eck(c, a, e); a = e; } }; for (const s of [-1, 1]) { kreis(s * .085, .17, .05, '#ffffff', .056); kreis(s * .08, .165, .024, '#20202a', .062); }
    for (let i = 0; i < 6; i++) { const w = (k: number) => { const a = Math.PI * (1.15 + .7 * k / 6); return [Math.cos(a), Math.sin(a)]; }, [a, e] = [w(i), w(i + 1)], q = [[a, .1], [a, .13], [e, .13], [e, .1]].map(([v, r0]) => f.punkt([(v as number[])[0] * (r0 as number), .11 + (v as number[])[1] * (r0 as number), .058], F('#20202a'), z)); f.vier(q[0], q[1], q[2], q[3]); }
    const N = 18; let a: number[] = []; for (let i = 0; i <= N; i++) { const s = i / N, q = [-1, 1].map(w => f.punkt([w * .011, 0, 0], F('#f4efe2'), [1, s, w, 0])); if (a.length) f.vier(a[0], a[1], q[1], q[0]); a = q; } const bu = ['#e8322f', '#2ba84a', '#ffc21f', '#1f86d8', '#f07ab0', '#f08a24'];
    for (let i = 0; i < 6; i++) { const s = (i + 1) / 6.3, h = F(bu[i]), t: V4 = [1, s, 0, 0], c = f.punkt([0, 0, .004], h, t); for (const w of [-1, 1]) { const p = f.punkt([w * .1, .045, .01], h, t), q = f.punkt([w * .1, -.045, -.01], h, t); f.eck(c, p, q); } }
    a = []; for (let i = 0; i <= 14; i++) { const q = [-1, 1].map(w => f.punkt([0, 0, 0], [.82, .8, .74], [2, i / 14, w, 0])); if (a.length) f.vier(a[0], a[1], q[1], q[0]); a = q; }
    const s = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7, side: THREE.DoubleSide }); s.onBeforeCompile = q => { weltStoff(q); Object.assign(q.uniforms, this.u, { uHell: SPIEGEL.uHell }); q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 teil;uniform vec3 uDh,uDd,uDu,uDr,uDn;uniform float uDg,uZeit;uniform vec4 uWind;varying float vTl;').replace('#include <beginnormal_vertex>', 'vec3 objectNormal=normalize(uDn+uDr*position.x*.6);').replace('#include <begin_vertex>', `vec3 c=uDd,o=position*uDg;vTl=teil.x;float s=teil.y;if(teil.x>1.5){c=mix(uDh,uDd+uDu*.05*uDg,s)-vec3(0.,(.12+.05*sin(uZeit*1.7))*uDg*4.*s*(1.-s)*(1.6-min(1.,uWind.z)),0.);vec3 q=cross(uDd-uDh,cameraPosition-c);o=q/max(length(q),1e-4)*teil.z*max(.0028,distance(c,cameraPosition)*.0011);}
      else if(teil.x>.5){float w=min(1.,uWind.z*1.5);vec3 W=vec3(uWind.x,0.,uWind.y),Q=vec3(-uWind.y,0.,uWind.x),R=W*(.35+.75*w)+vec3(0.,-.95+.35*w,0.);c+=(-uDu*.5+R/max(length(R),.01)*s*2.7+(Q*sin(s*7.5-uZeit*5.2)*.2+uDu*sin(s*5.-uZeit*3.7+1.)*.12)*s)*uDg;float d=sin(s*9.-uZeit*6.)*.7;o=vec3(o.x*cos(d)-o.y*sin(d),o.x*sin(d)+o.y*cos(d),o.z);o=uDr*o.x+uDu*o.y+uDn*o.z;}else{o.z+=.03*uDg*sin(uZeit*9.+o.y*7.)*abs(o.x)*2.;o=uDr*o.x+uDu*o.y+uDn*o.z;}vec3 transformed=c+o;`);
      q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vTl;uniform float uHell;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*uHell*(vTl<1.5?.38:.1);'); }; s.customProgramCacheKey = () => 'drachen';
    this.netz = new THREE.Mesh(f.netz(), s); this.netz.frustumCulled = false; this.netz.visible = false; this.netz.name = 'drachen';
  }
  /** hand: Fietes Hand. ziel 1 heißt fliegen, 0 einholen. */
  stelle(u: TierUm, hand: V3, ziel: number) {
    this.raus = u.neu ? ziel : klemm(this.raus + klemm(ziel - this.raus, -.4 * u.dt, .16 * u.dt), 0, 1); const an = this.raus > .02 && Math.hypot(hand[0] - u.cam.x, hand[2] - u.cam.z) < 130; this.netz.visible = an; if (!an) return; const { t, wind: w } = u, k = glatt(0, 1, this.raus), L = .5 + 9.9 * k, U = this.u;
    this.az = kHin(this.az, (Math.sin(t * .43) * .3 + Math.sin(t * .97 + 1) * .16) * (.6 + .7 * Math.min(1, w)), u.neu ? 1e3 : u.dt, 1.6); const el = .42 + .5 * k + .22 * Math.min(1, w) + .07 * Math.sin(t * .71 + 2), a = Math.atan2(u.wz, u.wx) + this.az, H = U.uDh.value.set(...hand), D = this.wo.set(H.x + Math.cos(a) * Math.cos(el) * L, H.y + Math.sin(el) * L, H.z + Math.sin(a) * Math.cos(el) * L); U.uDd.value.copy(D); U.uDg.value = .55 + .45 * k;
    const N = U.uDn.value.copy(H).sub(D).normalize(); N.y -= .25; N.normalize(); const X = U.uDr.value.set(-Math.sin(a), 0, Math.cos(a)).multiplyScalar(-1), nei = this.az * 1.1 + .16 * Math.sin(t * 2.3); X.addScaledVector(N, -X.dot(N)).normalize(); const V = U.uDu.value.crossVectors(N, X).normalize(); if (V.y < 0) { V.negate(); X.negate(); } X.applyAxisAngle(N, nei); V.applyAxisAngle(N, nei);
  }
  weg() { this.netz.parent?.remove(this.netz); this.netz.geometry.dispose(); (this.netz.material as THREE.Material).dispose(); }
}

// ---------------------------------------------------------------- Gischt

/** Drei Bilder nebeneinander: aufgeworfener Wasserschleier, Tropfen, Nebel. Rot ist die Dichte, grün das Muster, nach dem der Schleier in Tropfen zerreißt. */
function* gischtBild(): Generator<void, THREE.DataTexture> {
  const N = 128, d = new Uint8Array(N * 3 * N * 4), z = (i: number) => rausch(i * 1.91 + 5), tab = Float32Array.from({ length: 1024 }, (_, i) => rausch(i * 3.7 + 3)), g2 = (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), h = (p: number, q: number) => tab[p * 37 + q * 101 & 1023]; return misch(misch(h(i, j), h(i + 1, j), a), misch(h(i, j + 1), h(i + 1, j + 1), a), b); };
  const wolk: [number, number, number][] = []; for (let i = 0; i < 26; i++) { const a = z(i + 800) * 6.283, r = Math.sqrt(z(i + 900)) * .23; wolk.push([.5 + Math.cos(a) * r, .5 + Math.sin(a) * r, .11 + z(i + 950) * .14]); }
  for (let y = 0; y < N; y++) { if (y && y % 6 === 0) yield; for (let x = 0; x < N; x++) {
    const u = (x + .5) / N, v = (y + .5) / N, dx = (u - .5) * 2, w = Math.atan2(dx, v), r = Math.hypot(dx, v), rand = .52 + .3 * g2(w * 2.6 + 9, 2.5) + .2 * g2(w * 8 + 30, 7.5), ader = .55 * g2(w * 9 + 60, r * 2.2) + .45 * g2(w * 23 + 90, r * 4.5), flock = g2(u * 13, v * 13) * .55 + g2(u * 27 + 40, v * 27) * .45;
    // Unten geschlossener Schleier, nach außen Adern und Lappen, am Rand lose Tropfen
    const f = glatt(rand, rand * .45, r) * (.2 + .8 * glatt(.3, .72, ader)) * (.55 + .45 * flock) * glatt(1.35, .95, Math.abs(w));
    let i = (y * N * 3 + x) * 4; d[i] = 255 * klemm(f, 0, 1); d[i + 1] = 255 * flock; const q = Math.hypot(u - .5, v - .5); i += N * 4; d[i] = 255 * glatt(.46, .12, q); i += N * 4; let n = 1; for (const [a, b, s] of wolk) n *= 1 - .17 * Math.max(0, 1 - Math.hypot(u - a, v - b) / s); d[i] = 255 * (1 - n);
  } } yield;
  for (let i = 0; i < 150; i++) { const w = (z(i + 400) - .5) * 2.5, r = .3 + .66 * Math.sqrt(z(i + 500)), a = (.5 + Math.sin(w) * r * .5) * N, b = Math.cos(w) * r * N, s = (.004 + .013 * z(i + 600) ** 2) * N, k = 255 * (.45 + .55 * z(i + 700)), e = Math.ceil(s * 1.6); for (let y = Math.max(0, Math.floor(b - e)); y <= Math.min(N - 1, b + e); y++) for (let x = Math.max(0, Math.floor(a - e)); x <= Math.min(N - 1, a + e); x++) { const o = (y * N * 3 + x) * 4; d[o] = Math.max(d[o], k * glatt(s * 1.6, s * .4, Math.hypot(x + .5 - a, y + .5 - b))); } }
  const q = new THREE.DataTexture(d, N * 3, N); q.generateMipmaps = true; q.minFilter = THREE.LinearMipmapLinearFilter; q.magFilter = THREE.LinearFilter; q.needsUpdate = true; return q;
}
/** Vorrat an Wasserteilchen für Pferde und Robben. Jedes fliegt nach seinem Start von allein. */
class Gischt {
  netz: THREE.Mesh | null = null; private a: THREE.InstancedBufferAttribute[] = []; private n = 0; private max = 0; private bis = -9; private neu = 0; private wx = 1; private wz = 0; private alt: [number, number] | null = null;
  baue(max: number, bild: THREE.Texture): THREE.Mesh {
    this.weg(); this.max = max; const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.a = ['a', 'b', 'c'].map(k => { const q = new THREE.InstancedBufferAttribute(new Float32Array(max * 4).fill(-99), 4); q.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, q); return q; }); g.instanceCount = max;
    // a: Ort, Startzeit. b: Richtung und Schwung, Größe. c: Art, Dauer, Saat, Wasserspiegel
    const m = this.netz = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uZeit: WETTERWERT.uZeit, uWind: WELTLICHT.uWind, uF: WELTLICHT.uDunstF, uSN: WELTLICHT.uSN, uSV: WELTLICHT.uSV, uHell: SPIEGEL.uHell, uB: { value: bild } }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: `attribute vec4 a,b,c;uniform vec4 uWind;uniform float uZeit;varying vec2 vU;varying vec4 vC;varying vec3 vV;void main(){float t=uZeit-a.w,k=t/max(c.y,.01);vC=vec4(0.);vU=vec2(0.);vV=vec3(0.,0.,1.);if(t<0.||k>=1.){gl_Position=vec4(2.,2.,2.,1.);return;}
        vec2 q=position.xy;vec3 w;float al=1.;if(c.x<.5){vec3 A=b.xyz/max(length(b.xyz),.001);float l=b.w*(1.-exp(-k*4.5));vec3 o=a.xyz+vec3(b.x,0.,b.z)*(1.-exp(-t*2.4))*.42;o.y-=1.7*t*t;vec3 X=cross(A,cameraPosition-o);X/=max(length(X),.001);if(c.z>.5)X=-X;A.y-=k*k*.5;w=o+A*(q.y+.5)*l+X*q.x*l*(1.1+.5*k);al=smoothstep(0.,.07,k)*pow(1.-k,.85);}
        else if(c.x<1.5){vec3 v=b.xyz*exp(-t*.7)-vec3(0.,4.9*t,0.);w=a.xyz+b.xyz*(1.-exp(-t*.7))/.7-vec3(0.,2.45*t*t,0.)+vec3(uWind.x,0.,uWind.y)*uWind.z*t*t*.3;float s=length(v);vec3 A=v/max(s,.001),X=cross(A,cameraPosition-w);X/=max(length(X),.001);al=step(c.w-.01,w.y)*smoothstep(1.,.75,k);w+=A*q.y*b.w*(1.4+s*.55)+X*q.x*b.w;}
        else{w=a.xyz+b.xyz*(1.-exp(-t*2.6))/2.6+vec3(uWind.x,0.,uWind.y)*uWind.z*t*t*.5;w.y+=.05*t;float r=c.z*6.283+t*.5,s=b.w*(.45+1.2*sqrt(k));q=vec2(q.x*cos(r)-q.y*sin(r),q.x*sin(r)+q.y*cos(r))*s;w+=vec3(viewMatrix[0].x,viewMatrix[1].x,viewMatrix[2].x)*q.x+vec3(viewMatrix[0].y,viewMatrix[1].y,viewMatrix[2].y)*q.y;al=smoothstep(0.,.18,k)*pow(1.-k,1.3)*.8;}
        vU=position.xy+.5;vC=vec4(c.x,k,al,w.y-c.w);vec4 e=viewMatrix*vec4(w,1.);vV=e.xyz;gl_Position=projectionMatrix*e;}`,
      fragmentShader: `uniform sampler2D uB;uniform vec3 uF,uSN,uSV;uniform float uHell;varying vec2 vU;varying vec4 vC;varying vec3 vV;void main(){if(vC.z<.004)discard;float art=floor(vC.x+.5);vec2 B=texture2D(uB,vec2((clamp(vU.x,.015,.985)+art)/3.,clamp(vU.y,.01,.99))).rg;float f=B.r;if(art<.5)f*=smoothstep(vC.y*.85-.28,vC.y*.85+.02,B.g)*(1.+.5*vC.y)*smoothstep(0.,.05,vU.y+.01);f=clamp(f*vC.z*(art<.5?smoothstep(-.005,.045,vC.w):art<1.5?1.:smoothstep(-.05,.12,vC.w)),0.,1.);if(f<.004)discard;float ge=pow(max(dot(normalize(vV),uSV),0.),3.);float ob=art<.5?smoothstep(.0,.7,vU.y+.25*f):art<1.5?.75:.7;vec3 c=mix(mix(uF,vec3(.42,.56,.66)*uHell,.55)*.8,mix(uF,vec3(1.,1.,.98)*uHell,.75)*1.16,ob)+uSN*ge*.6;gl_FragColor=vec4(c,f);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\ngl_FragColor.rgb*=f;}` })); m.frustumCulled = false; m.renderOrder = 23; m.visible = false; m.name = 'gischt'; return m;
  }
  private leg(x: number, y: number, z: number, vx: number, vy: number, vz: number, gr: number, art: number, dauer: number, see: number, spaet = 0) { const i = this.n++ % this.max, t = WETTERWERT.uZeit.value + spaet; this.a[0].setXYZW(i, x, y, z, t); this.a[1].setXYZW(i, vx, vy, vz, gr); this.a[2].setXYZW(i, art, dauer, kWurf(), see); this.neu++; this.bis = Math.max(this.bis, t + dauer); }
  /** Merkt sich, wohin das Pferd läuft, und lädt neue Teilchen hoch. */
  stelle(r: Reiter | null, t: number) {
    if (!this.netz) return; if (r) { const a = this.alt; if (a) { const dx = r.x - a[0], dz = r.z - a[1], w = Math.hypot(dx, dz); if (w > .012 && w < 2) { const k = Math.min(1, w * 6); this.wx = misch(this.wx, dx / w, k); this.wz = misch(this.wz, dz / w, k); } if (w > .012) this.alt = [r.x, r.z]; } else this.alt = [r.x, r.z]; } else this.alt = null;
    if (this.bis > t + 9) this.bis = t; this.netz.visible = this.bis > t; if (!this.neu) return; for (const q of this.a) { q.clearUpdateRanges(); if (this.neu < this.max) { const e = this.n % this.max, s = e - this.neu; if (s >= 0) q.addUpdateRange(s * 4, this.neu * 4); else { q.addUpdateRange(0, e * 4); q.addUpdateRange((s + this.max) * 4, -s * 4); } } q.needsUpdate = true; } this.neu = 0;
  }
  /** Ein Huf im Wasser. tiefe in Einheiten, tempo in Einheiten je Sekunde. */
  huf(x: number, z: number, tiefe: number, tempo: number) {
    if (!this.netz || tiefe < .004) return; const s = glatt(.4, 5.2, tempo), T = glatt(0, .1, tiefe) * (1 - .35 * glatt(.35, .75, tiefe)), y = SEE.y + kAuflauf(x) * glatt(.5, .05, tiefe), W = kWurf, l = Math.max(.01, Math.hypot(this.wx, this.wz)), fx = this.wx / l, fz = this.wz / l, viel = this.max > 300 ? 1 : .55; if (tempo < .15) return;
    // Zur Seite und nach vorn aufgeworfenes Wasser: im Schritt ein Kräuseln, im Galopp Fächer bis an den Bauch
    const n = s > .3 ? 4 : 1 + Math.round(W()); for (let i = 0; i < n; i++) { const q = i === 0 ? 1 : i === 1 ? -1 : (W() - .5) * 1.1, se = q * (.7 + .4 * W()), vo = (.3 + .8 * W()) * (.35 + 1.15 * s), ho = .4 + .5 * s + .3 * W(); this.leg(x + fx * .05, y - .015, z + fz * .05, fx * vo - fz * se, ho, fz * vo + fx * se, (.17 + .2 * s + .5 * s * W()) * (.35 + .65 * T) + .05 * T, 0, .32 + .34 * s + .12 * W(), y, i > 1 ? W() * .05 : 0); }
    for (let i = 0, k = Math.round((6 + 14 * s) * viel * (.4 + .6 * T)); i < k; i++) { const q = (W() - .5) * 2, vo = tempo * (.15 + .6 * W() * W()), ho = (.6 + 2.1 * s * W()) * (.6 + .4 * T) + .25; this.leg(x + (W() - .5) * .1, y + .01, z + (W() - .5) * .1, fx * vo - fz * q * (.5 + 1.2 * s), ho, fz * vo + fx * q * (.5 + 1.2 * s), .009 + .017 * W() * W() + .005 * s, 1, .45 + .5 * s, y, W() * .06); }
    if (s > .35 && W() < .9 * viel) this.leg(x, y + .1, z, fx * tempo * .45 - fz * (W() - .5) * .7, .4 + .35 * W(), fz * tempo * .45 + fx * (W() - .5) * .7, (.42 + .4 * W()) * s, 2, .75 + .4 * W(), y);
  }
  /** Etwas Schweres rutscht ins Wasser. */
  platsch(x: number, z: number, y: number, b: number, g: number) { if (!this.netz) return; const c = Math.cos(b), s = -Math.sin(b), W = kWurf; for (let i = 0; i < 6; i++) { const q = i / 2.5 - 1, v = .3 + .6 * W(); this.leg(x + c * .3 * g, y, z + s * .3 * g, c * v - s * q, .55 + .35 * W(), s * v + c * q, (.24 + .2 * W()) * g, 0, .5 + .15 * W(), y, i * .02); } for (let i = 0; i < 14; i++) { const q = (W() - .5) * 2; this.leg(x + c * .3 * g, y + .01, z + s * .3 * g, c * W() * 1.2 - s * q, .7 + 1.2 * W(), s * W() * 1.2 + c * q, .009 + .012 * W(), 1, .7, y, W() * .08); } }
  weg() { const n = this.netz; if (!n) return; n.parent?.remove(n); n.geometry.dispose(); const m = n.material as THREE.ShaderMaterial; (m.uniforms.uB.value as THREE.Texture).dispose(); m.dispose(); this.netz = null; this.neu = 0; this.bis = -9; }
}
const GISCHT = new Gischt();
/** Für jeden Huf, der ins flache Wasser tritt. tiefe: kTiefe an der Stelle, tempo: Einheiten je Sekunde. */
function hufGischt(x: number, z: number, tiefe: number, tempo: number): void { GISCHT.huf(x, z, tiefe, tempo); }

// ---------------------------------------------------------------- Alles zusammen

const TIERZAHL: Record<Guete, { robben: number; moewen: number; laeufer: number; schafe: number; nah: number; fein: number; gischt: number }> = { hoch: { robben: 12, moewen: 34, laeufer: 14, schafe: 1.1, nah: 26, fein: 2, gischt: 800 }, mittel: { robben: 11, moewen: 26, laeufer: 12, schafe: 1, nah: 17, fein: 1, gischt: 460 }, niedrig: { robben: 9, moewen: 15, laeufer: 8, schafe: .7, nah: 8, fein: 1, gischt: 170 } };
class KuestenTiere {
  gruppe = new THREE.Group(); /** Was in diesem Bild einen Laut gibt. Wer es abspielt, leert die Liste. */ rufe: KuestenRuf[] = []; /** Blickrichtung der Kamera, damit hinter ihr nichts gezeichnet wird */ blick: [number, number] = [0, 0]; /** Fietes Hand. Wer ihn bewegt, schreibt sie je Bild */ hand: V3;
  private fleck: Bodenflecken | null = null; private teile: { robben: Robben; moewen: Moewen; laeufer: Saumschwarm; schafe: Schafherde; drachen: Drachen } | null = null; private herden: Herde[] = []; private neu = true; private min = 0; private ort: [number, number] = [0, 0]; /** Rechenzeit des Aufbaus in ms */ bauzeit = 0;
  constructor(private g: Guete) { const f = KUESTENLEUTE.find(q => q.id === 'fiete')!; this.hand = [f.x + Math.sin(f.blick) * .134, kHoehe(f.x, f.z) + .62, f.z + Math.cos(f.blick) * .134]; // die gehobene rechte Hand
    this.gruppe.name = 'kuestentiere'; }
  *rechne(): Generator<void> {
    let t = performance.now(); const z = TIERZAHL[this.g], tick = () => { this.bauzeit += performance.now() - t; }, los = () => { t = performance.now(); }; for (const _ of fellMalen()) { tick(); yield; los(); } const F = z.fein, H: Herde[] = this.herden, neu = (art: TierArt, geos: THREE.BufferGeometry[], max: number, mass = {}, schatten = this.g !== 'niedrig') => { const h = new Herde(art, geos, max, mass, schatten); H.push(h); this.gruppe.add(...h.netze); return h; };
    const rn = robbenForm(F); tick(); yield; los(); const r = neu('robbe', [rn, robbenForm(0)], z.robben); tick(); yield; los(); const sn = schafForm(F); tick(); yield; los(); const s = neu('schaf', [sn, schafForm(0)], 64); tick(); yield; los();
    const mo = neu('vogel', [vogelForm(MOEWE, F), vogelForm(MOEWE, 0)], z.moewen, { ARM: .15, HALS: .08 }); tick(); yield; los(); const la = neu('vogel', [vogelForm(LAEUFER, F), vogelForm(LAEUFER, 0)], z.laeufer, { ARM: .055, HALS: .035 }, false); tick(); yield; los();
    const gb = gischtBild(); let bild = gb.next(); while (!bild.done) { tick(); yield; los(); bild = gb.next(); } const d = new Drachen(); this.fleck = new Bodenflecken(48); this.gruppe.add(d.netz, GISCHT.baue(z.gischt, bild.value), this.fleck.netz); tick(); yield; los(); const robben = new Robben(r, z.robben), schafe = new Schafherde(s, z.schafe); tick(); yield; los(); this.teile = { robben, schafe, moewen: new Moewen(mo, z.moewen), laeufer: new Saumschwarm(la, z.laeufer), drachen: d }; tick();
  }
  stelle(cam: THREE.Vector3, reiter: Reiter | null, zeit: number, dt: number, min: number, wetter: Wetter3): void {
    const T = this.teile; if (!T) return; const sprung = Math.hypot(cam.x - this.ort[0], cam.z - this.ort[1]) > 40 || Math.abs(min - this.min) > 25 && Math.abs(min - this.min) < 1415; this.ort = [cam.x, cam.z]; this.min = min; dt = klemm(dt, 0, .1); const w = WELTLICHT.uWind.value, u: TierUm = { cam, r: reiter, t: zeit, dt, wind: w.z, wx: w.x, wz: w.y, rufe: this.rufe, neu: this.neu || sprung, blick: this.blick, nah: TIERZAHL[this.g].nah, fleck: this.fleck! }; u.fleck.leer(); this.neu = false; if (this.rufe.length > 12) this.rufe.length = 0;
    T.robben.stelle(u); T.moewen.stelle(u); T.laeufer.stelle(u); T.schafe.stelle(u); u.fleck.fertig(); GISCHT.stelle(reiter, zeit); T.drachen.stelle(u, this.hand, wetter === 'gewitter' || wetter === 'regen' || wetter === 'nebel' || min < Math.max(395, SONNE_AUF[JZ3] + 40) || min > Math.min(1215, SONNE_UNTER[JZ3] - 15) ? 0 : 1);
  }
  weg(): void { for (const h of this.herden) h.weg(); this.herden = []; this.teile?.drachen.weg(); this.fleck?.weg(); GISCHT.weg(); this.teile = null; this.gruppe.parent?.remove(this.gruppe); }
}

// ---------------------------------------------------------------- Strandhafer

/** Horste aus schmalen, überhängenden Halmen, dazwischen steife Stängel mit Ähren. Sie wandern mit der Kamera wie die Wiese und lesen dieselbe Karte. */
class Strandhafer {
  netz: THREE.Mesh; private n: number; private u: Record<string, THREE.IUniform>; private ecken: number;
  constructor(karte: TeppichKarte, g: Guete, fern: boolean) {
    const [n, feld, halme, aehren, zeilen] = ({ hoch: [[1900, 27, 13, 2, 4], [2300, 92, 6, 1, 2]], mittel: [[900, 24, 11, 2, 3], [1350, 84, 5, 1, 2]], niedrig: [[300, 21, 7, 1, 2], [330, 60, 4, 1, 2]] } as Record<Guete, number[][]>)[g][fern ? 1 : 0]; this.n = n; const p: number[] = [], h: number[] = [], ix: number[] = [], z = (i: number) => rausch(i * 2.13 + (fern ? 60 : 7));
    // p: Seite, Weg vom Boden zur Spitze, Breite. h: Richtung, Bogen, Länge, 0 Halm oder 1 Ähre
    const halm = (i: number, v: number[][], bogen: number, l: number, art: number) => { const o = p.length / 3; for (const [w, b] of v) for (const s of [-1, 1]) { p.push(s, w, b); h.push(i * 2.4 + z(i) * 1.6, bogen, l, art); } for (let k = 0; k < v.length - 1; k++) { const q = o + k * 2; ix.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } };
    const Z = zeilen > 3 ? [[0, 1], [.35, .95], [.65, .72], [.86, .4], [1, .06]] : zeilen > 2 ? [[0, 1], [.42, .92], [.76, .55], [1, .06]] : [[0, 1], [.55, .8], [1, .08]], A = fern ? [[0, .5], [.8, .55], [.9, 2], [1, .3]] : [[0, .42], [.5, .4], [.76, .4], [.82, 1.35], [.92, 1.2], [1, .2]];
    for (let i = 0; i < halme; i++) halm(i, Z, .25 + z(i + 20) * .95, .62 + z(i + 40) * .42, 0); for (let i = 0; i < aehren; i++) halm(i * 1.7 + 30, A, .1 + z(i + 70) * .16, 1.12 + z(i + 80) * .2, 1); this.ecken = ix.length;
    const geo = new THREE.InstancedBufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); geo.setAttribute('halm', new THREE.Float32BufferAttribute(h, 4)); geo.setIndex(ix); const ort = new Float32Array(n * 4); for (let i = 0; i < n; i++) { ort[i * 4] = (.5 + i * .7548776662) % 1; ort[i * 4 + 1] = (.5 + i * .5698402909) % 1; ort[i * 4 + 2] = rausch(i * 3.7 + .2); ort[i * 4 + 3] = rausch(i * 5.9 + .4); } geo.setAttribute('ort', new THREE.InstancedBufferAttribute(ort, 4)); geo.instanceCount = n;
    this.u = { uFeld: { value: feld }, uMitte: { value: new THREE.Vector2() }, uKM: { value: new THREE.Vector4(karte.mx, karte.mz, karte.gx, karte.gz) }, uKF: { value: karte.farbe }, uKH: { value: karte.hoehen }, uDurch: { value: new THREE.Color() }, uFern: { value: fern ? 1 : 0 }, uPunkt: { value: 1 / 700 }, uAehre: { value: new THREE.Color('#d8bf86') } };
    const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }); m.onBeforeCompile = s => { Object.assign(s.uniforms, WETTERWERT, this.u); weltStoff(s);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 halm,ort;uniform float uFeld,uZeit,uFern,uSchnee,uPunkt;uniform vec2 uMitte;uniform vec4 uKM;uniform sampler2D uKF,uKH;varying float vH,vBoe,vArt,vVoll;varying vec3 vB,vA;${FLACH_GLSL}${WIND_GLSL}`).replace('#include <beginnormal_vertex>', `vec2 g=mod(ort.xy*uFeld-uMitte+uFeld*.5,uFeld)-uFeld*.5,wo=g+uMitte;wo+=(vec2(ns2(wo*.9),ns2(wo*.9+31.))-.5)*1.1;float h1=ort.z,h2=ort.w,h3=fract(ort.z*7.3+ort.w*3.1);vec2 ku=(wo-uKM.xy)/uKM.zw+.5;vec4 kf=texture2D(uKF,ku),kh=texture2D(uKH,ku);if(ku.x<.01||ku.x>.99||ku.y<.01||ku.y>.99)kf.a=0.;
        float rand=1.-smoothstep(.38,.49,max(abs(g.x),abs(g.y))/uFeld),di=distance(cameraPosition,vec3(wo.x,kh.r+.3,wo.y)),gr=kf.a*(1.-kh.a)*smoothstep(.3,.52,ns2(wo*.42+9.)*.62+ns2(wo*1.3)*.2+kf.a*.38);gr=gr<.1?0.:(.5+.5*gr)*rand*(uFern>.5?smoothstep(6.5,10.5,di):smoothstep(.7,1.5,di));
        float v=position.y,ho=(.40+.24*h1+.1*h3)*gr*(uFern>.5?1.08:1.),l=halm.z*ho,a=halm.x+h2*6.283,bo=halm.y*(.75+.5*h3),br=(uFern>.5?.0125:.0068)*(.8+.5*h1)*max(1.,di*(uFern>.5?.09:.17))*min(1.,gr*2.);vec3 d=vec3(cos(a),0.,sin(a));
        float wz=boeBei(wo),st=min(1.3,.2+1.9*uWind.z),wi=(wz*1.15+.22*sin(uZeit*2.3+wo.x*1.1+wo.y*.7+h1*6.+halm.x)*(.4+uWind.z)+.07*sin(uZeit*7.+halm.x*9.)*uWind.z)*st;wi=wi>.9?.9+(wi-.9)/(1.+1.5*(wi-.9)):wi;wi*=halm.w>.5?.62:1.;
        vec3 p=d*(.03+.1*fract(halm.x*3.7))*(.6+gr*.7)+d*bo*l*v*v*.62;p.y=l*(v-.3*bo*v*v);p.xz+=uWind.xy*wi*l*v*v*.72;p.y-=wi*wi*l*v*v*.3;p.y=max(p.y,.01);if(halm.w>.5)p.xz+=uWind.xy*smoothstep(.76,1.,v)*.05;
        vec3 mp=vec3(wo.x,kh.r-.02,wo.y)+p,t=normalize(d*bo*v*1.24+vec3(uWind.x,0.,uWind.y)*wi*v*1.4+vec3(0.,max(.12,1.-.6*bo*v-.6*wi*wi*v),0.)),q=cross(t,cameraPosition-mp);q/=max(length(q),1e-3);vec3 fl=vec3(-d.z,0.,d.x);q=normalize(mix(fl*sign(dot(fl,q)+1e-4),q,.7));// Kein Halm wird schmaler als ein Bildpunkt, sonst blitzt er beim Reiten auf und weg. Dafür verliert er Kontrast zum Boden
        float bb=br*position.z,bm=di*uPunkt/projectionMatrix[1][1]*mix(1.05,.6,smoothstep(.75,1.,v));vVoll=min(1.,bb/bm);mp+=q*position.x*max(bb,bm*min(1.,gr*3.));if(gr<=0.)mp=vec3(0.,-90.,0.);
        vH=v;vBoe=min(wz*st,1.2);vArt=halm.w;vB=kf.rgb;vA=vec3(h1,h2,fract(halm.x*5.3+h3));vec3 objectNormal=normalize(vec3(kh.g,1.1,kh.b)+d*.55*v+q*position.x*.35);`).replace('#include <begin_vertex>', 'vec3 transformed=mp;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vH,vBoe,vArt,vVoll;varying vec3 vB,vA;uniform vec3 uDurch,uAehre;uniform float uSchnee,uNass;').replace('#include <color_fragment>', 'vec3 hg=vB*mix(.5,1.12,smoothstep(0.,.7,vH));hg=mix(hg,vec3(.60,.50,.29)*(.5+.6*vH),step(.74,vA.z)*.8);hg=mix(hg,hg*vec3(1.22,1.16,.98)+.03,smoothstep(.55,1.,vH)*.6+.35*vBoe*vH);if(vArt>.5)hg=mix(vec3(.5,.46,.27)*(.55+.5*vH),uAehre*(.85+.25*vA.x),smoothstep(.74,.8,vH));hg=mix(vB*.92,hg,.35+.65*vVoll);diffuseColor.rgb=mix(hg*(1.-uNass*.22),vec3(.84,.89,.95),uSchnee*(.2+.55*vH));').replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', '')).replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*uDurch*pow(max(dot(normalize(-vViewPosition),uSV),0.),4.)*vH*.8;'); }; m.customProgramCacheKey = () => 'strandhafer';
    this.netz = new THREE.Mesh(geo, m); this.netz.frustumCulled = false; this.netz.renderOrder = 10; this.netz.receiveShadow = true; this.netz.name = 'strandhafer';
  }
  stelle(x: number, z: number, _karte: TeppichKarte, jz: number, durch: THREE.Color, dicht = 1): void { (this.netz.geometry as THREE.InstancedBufferGeometry).instanceCount = Math.round(this.n * dicht); this.u.uPunkt.value = 1 / Math.max(200, buehne.canvas.height); (this.u.uMitte.value as THREE.Vector2).set(x, z); (this.u.uDurch.value as THREE.Color).copy(durch); (this.u.uAehre.value as THREE.Color).set(['#b9bd84', '#dcc68c', '#d2b67a', '#c2ab7c'][jz]); }
  /** Dreiecke bei voller Dichte. */
  get voll(): number { return this.n * this.ecken / 3; }
  weg(): void { this.netz.parent?.remove(this.netz); this.netz.geometry.dispose(); (this.netz.material as THREE.Material).dispose(); }
}
