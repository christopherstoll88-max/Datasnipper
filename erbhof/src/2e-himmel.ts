// Himmel und Ferne: gerechnete Wolkenkarte, Himmelskuppel mit beleuchteten Wolken, Bergketten am Rand der Welt.
// Dieselbe Karte liefert die Wolkenschatten, die über das Tal ziehen.

let wolkenBild: THREE.DataTexture | null = null;
/** Vier Muster in einem Bild, nahtlos: Haufenwolken, feine Ränder, Schleier, große Schatten. */
function wolkenKarte(): THREE.DataTexture {
  if (wolkenBild) return wolkenBild; const N = 256, d = new Uint8Array(N * N * 4), f = [0, 1, 2, 3].map(() => new Float32Array(N * N));
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N, v = y / N, i = y * N + x, b = (p: number, s: number) => Math.abs(wolke(u * p + wolke(u * p, v * p, p, s + 60) * .5, v * p, p, s) * 2 - 1);
    f[0][i] = wolke(u * 5, v * 5, 5, 21) * .62 + b(9, 22) * .24 + b(19, 23) * .15 + b(37, 24) * .08; f[1][i] = b(8, 31) * .45 + b(17, 32) * .32 + b(35, 33) * .23;
    const s = wolke(u * 6, v * 6, 6, 41) * .9; f[2][i] = wolke(u * 7 + s, v * 7, 7, 42) * .5 + wolke(u * 17 + s, v * 17, 17, 43) * .32 + wolke(u * 37, v * 37, 37, 44) * .18; f[3][i] = wolke(u * 5, v * 5, 5, 21) * .68 + wolke(u * 11, v * 11, 11, 52) * .32;
  }
  f.forEach((q, k) => { let a = 9, b = -9; for (const v of q) { if (v < a) a = v; if (v > b) b = v; } for (let i = 0; i < q.length; i++) d[i * 4 + k] = (q[i] - a) / (b - a) * 255; });
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return wolkenBild = t;
}
/** Grundfarbe des Himmels in einer Richtung: Blau oben, Farbband am Horizont, Glut um die Sonne. */
const HIMMEL_GLSL = `uniform vec3 uOben,uUnten,uSonne,uSF,uGlut;uniform float uWolken,uNacht,uT;uniform sampler2D uWK;uniform vec2 uWZ;
 float roete(){return clamp((uUnten.r-uUnten.b)*1.9,0.,1.)*(1.-uWolken*.7);}
 vec3 grund(vec3 d,out float seite){vec3 so=normalize(uSonne);float h=max(d.y,0.),tag=1.-smoothstep(.55,.95,uNacht),se=dot(normalize(d.xz+1e-4),normalize(so.xz+1e-4)),r=roete();seite=max(se,0.);
  vec3 c=mix(mix(uUnten,uUnten*mix(vec3(.86,.9,1.06),vec3(1.16,.86,1.2),r),.5-.5*se)*(1.+.22*r),uOben,pow(smoothstep(0.,.62,h),.72));
  c=mix(c,mix(uGlut,vec3(.95,.36,.42),.55)*.95,r*.5*exp(-(h-.13)*(h-.13)*64.)*(.45+.55*seite)*tag);
  return mix(c,uGlut*(1.+.25*r),pow(seite,2.5)*exp(-h*6.5)*(.8+.15*r)*tag*(1.-uWolken*.6));}`;
const KUPPEL_VS = 'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const kuppelFS = () => `varying vec3 v;${HIMMEL_GLSL}${RAUSCH_GLSL}
 void main(){vec3 d=normalize(v),so=normalize(uSonne);float seite,h=max(d.y,0.),s=max(dot(d,so),0.),tag=1.-smoothstep(.55,.95,uNacht),r=roete();vec3 c=grund(d,seite);c+=uSF*(pow(s,1400.)*9.+pow(s,60.)*.35+pow(s,9.)*.16)*tag*(1.-uWolken*.75);
 if(uNacht>.3){vec3 qs=d*170.,q=floor(qs);float r1=hsh(q),n=(uNacht-.3)*1.4*(1.-uWolken*.8);c+=vec3(.9,.95,1.)*step(.9962,r1)*smoothstep(.5,.12,length(qs-q-.5))*1.7*n*(.45+.55*sin(uT*2.+r1*900.))*smoothstep(.04,.2,h);float mi=dot(d,normalize(vec3(.5,.35,-.8)));c+=vec3(.16,.2,.36)*exp(-mi*mi*26.)*fbm(d*5.)*n*smoothstep(.05,.4,h);
  vec3 mo=normalize(vec3(-.62,.44,-.66));float md=dot(d,mo),mr=smoothstep(.99885,.99905,md);vec3 fl=vec3(1.,.97,.88)*(.95-.3*smoothstep(.45,.65,fbm(d*46.)));c=mix(c,fl*2.1,mr*n*1.02);c+=vec3(.5,.6,.95)*(pow(max(md,0.),420.)*.5+pow(max(md,0.),30.)*.14)*n;}
 // Wolkenfarben: beschienene Seite, Schattenseite
 vec3 hell=mix(mix(uUnten,vec3(1.03),.72),mix(uSF*1.12,uGlut*1.25,r*.42),.28+.55*r)*(1.-uNacht*.8)*mix(1.12,.8,uWolken*uWolken);hell=mix(hell,uUnten*(1.18-.2*uNacht),smoothstep(.83,.95,uWolken)*.85);vec3 dkl=mix(mix(uUnten,uOben,.42),vec3(.56,.4,.58),r*.45)*mix(.98,.66,uWolken)*(1.-uNacht*.35);
 // Schleier hoch oben
 vec2 p=d.xz/(h+.26);float zi=texture2D(uWK,vec2(p.x*.05+p.y*.02,p.y*.19-p.x*.05)+uWZ*.35).b*texture2D(uWK,p*.03+.2).a,zw=smoothstep(.27,.62,zi)*smoothstep(.05,.3,h)*(1.-uWolken*.8)*(1.-uNacht*.75);c=mix(c,mix(hell,uGlut*1.15,r*.45*(1.-h)),zw*.5);
 // Haufenwolken über dem Tal
 vec2 q=d.xz/(h+.58)*.36+uWZ*1.6;vec2 zs=normalize(so.xz+1e-4)*.022;vec4 a=texture2D(uWK,q);float fe=texture2D(uWK,q*3.3+.31).g,n=a.r*.68+fe*.32,n2=texture2D(uWK,q+zs).r*.68+texture2D(uWK,(q+zs)*3.3+.31).g*.32,th=mix(.76,.2,uWolken)+smoothstep(.42,.72,h)*.2*(1.-uWolken),w=smoothstep(th,th+.09,n)*smoothstep(.07,.22,h),li=clamp(.7+(n-n2)*3.4,0.,1.)*(1.-.55*smoothstep(th+.06,th+.36,n));
 vec3 wf=mix(dkl,hell,li);wf+=uSF*pow(s,6.)*(1.1-.8*w)*.5*tag*(1.-uWolken);c=mix(c,wf,w*.95);
 // Wolkentürme am Horizont
 float az=atan(d.z,d.x)*.1591549,saz=atan(so.z,so.x)*.1591549,da=saz-az;da-=floor(da+.5);vec2 k=vec2(az*4.+uWZ.x*.22,h*2.3+.1);vec2 ko=vec2(clamp(sin(da*6.28318)*1.43,-1.,1.)*.75,.9)*.02;float m=textureLod(uWK,k,0.).r*.64+textureLod(uWK,k*3.+.17,0.).g*.36,m2=textureLod(uWK,k+ko,0.).r*.64+textureLod(uWK,(k+ko)*3.+.17,0.).g*.36;
 float gr=textureLod(uWK,vec2(az*2.+.4,.77),3.).a,tb=mix(.62,.16,uWolken)+max(h-.05,0.)*mix(1.7,.9,uWolken)-gr*.42,bw=smoothstep(tb,tb+.07,m)*smoothstep(.0,.05,h),bl=clamp(.6+(m-m2)*3.6,0.,1.)*mix(.7,1.,smoothstep(.02,.16,h));
 vec3 bf=mix(dkl,hell,bl);bf=mix(bf,uGlut*1.3,pow(seite,3.)*.55*r*bl);bf+=uSF*pow(s,7.)*.35*tag*(1.-uWolken);c=mix(c,mix(grund(vec3(d.x,h*.4,d.z),seite),bf,smoothstep(.0,.13,h)*.6+.4),bw*(1.-w)*.94);
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`;

// ---------------------------------------------------------------- Bergketten

const BERG_FEIN = () => buehne?.guete === 'niedrig' ? 84 : 168;
const bergFormen = new Map<number, THREE.BufferGeometry>();
/** Ring aus zwei Ketten: bewaldete Vorberge und dahinter ein Kamm mit Fels und Schnee. */
function bergForm(N: number): THREE.BufferGeometry {
  let g = bergFormen.get(N); if (g) return g; const p: number[] = [], art: number[] = [], idx: number[] = [], M = N > 120 ? 7 : 4;
  for (const [k, r0, r1, h0, h1, f, sa] of [[0, 148, 176, 9, 50, 17, 3], [1, 120, 148, 6, 17, 11, 8]] as number[][]) {
    const an = p.length / 3, gip = Array.from({ length: k ? 0 : 26 }, (_, i) => ({ a: (i + (rausch(i * 3.3) - .5) * .8) / 26, h: .3 + .7 * rausch(i * 5.1 + 2) ** 1.3, s: 9 + rausch(i * 7.7) * 9 })), grat = (a: number) => { let m = .3; for (const q of gip) { let d = Math.abs(a - q.a); d = Math.min(d, 1 - d); m = Math.max(m, q.h - d * q.s * (1 + d * 6)); } return m; }, kamm = (a: number, t: number) => { const u = a * f, z = t * 1.7, g1 = 1 - Math.abs(wolke(u, z, f, sa) * 2 - 1), g2 = 1 - Math.abs(wolke(u * 3 + .5, z * 2.6, f * 3, sa + 1) * 2 - 1), g3 = wolke(u * 8, z * 6, f * 8, sa + 2), gr = wolke(a * 5, .5, 5, sa + 4); return k ? h0 + (h1 - h0) * (gr * .62 + g3 * .22 + g1 * .16) : h0 + (h1 - h0) * klemm(grat(a) * (.8 + .2 * g1) + (g2 - .55) * .26 + (g3 - .5) * .16, 0, 1.1); };
    for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) { const a = i / N, t = j / M, r = misch(r0, r1, t), pr = Math.sin(Math.min(1, t * 1.12) * Math.PI * .5) ** (k ? .9 : 1.25), h = -9 + (kamm(a, t) + 9) * pr, w = a * 6.283185; p.push(Math.cos(w) * r, h, Math.sin(w) * r); art.push(k); }
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = an + i * (M + 1) + j, b = a + M + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  }
  g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('art', new THREE.Float32BufferAttribute(art, 1)); g.setIndex(idx); g.computeVertexNormals(); bergFormen.set(N, g); return g;
}
function bergNetz(u: FellWerte): THREE.Mesh {
  const m = new THREE.Mesh(bergForm(BERG_FEIN()), new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: u as Record<string, THREE.IUniform>, vertexShader: 'attribute float art;varying vec3 v,n;varying float vA;void main(){v=position;n=normal;vA=art;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 v,n;varying float vA;uniform float uBD,uWS2;${HIMMEL_GLSL}
    void main(){float seite;vec3 N=normalize(n);if(N.y<0.)N=-N;vec3 so=normalize(uSonne);float az=atan(v.z,v.x)*.1591549;vec2 pa=vA>.5?v.xz*.017:vec2(az*10.,v.y*.008+.3),pb=vA>.5?v.xz*.05:vec2(az*17.,v.y*.012+.1);vec4 a=textureLod(uWK,pa,1.),b=textureLod(uWK,pb,1.);float rel=vA>.5?(a.r-.5)*.7+(b.g-.5)*.4:.22-abs(b.r-.5)*1.5+(a.r-.5)*.3;{vec2 qz=normalize(v.xz);N=normalize(N+vec3(-qz.y,0.,qz.x)*rel*.6+vec3(0.,rel*.35,0.));}
     float sl=uWS2>.5?-6.:23.,sn=smoothstep(sl,sl+7.,v.y+rel*7.)*smoothstep(.2,.42,N.y)*(1.-vA*(uWS2>.5?.45:1.))*(uWS2>.5?.86:1.);vec3 wald=mix(vec3(.05,.1,.055),vec3(.1,.16,.07),a.g),fels=vec3(.2,.205,.24)*(1.+rel*1.1),matte=vec3(.2,.27,.1);
     vec3 c=vA>.5?mix(wald,matte,smoothstep(.4,.75,a.a)*.6):mix(mix(wald,matte*.9,smoothstep(.45,.65,a.a)),fels,smoothstep(9.,19.,v.y+rel*8.)*.9);c=mix(c,vec3(.82,.87,.95),sn);
     float ta=1.-smoothstep(.55,.95,uNacht),l=max(dot(N,so),0.);c*=(uSF*l*(1.9*(1.-uWolken*.8)+.1)*(1.-uNacht*.72)+mix(uUnten,uOben,.45)*(.62+.25*N.y));
     vec3 d=normalize(vec3(v.x,max(v.y,0.)*.35,v.z)),hg=grund(d,seite);hg=mix(hg,mix(hg,uOben,.55)*.92,(1.-uBD)*(1.-uNacht)*.62);float du=mix(mix(.27,.18,vA)-.06*uWS2,1.,uBD)+(1.-smoothstep(1.,mix(17.,10.,vA),v.y))*.22;c=mix(c,hg*(1.-uNacht*.12),clamp(du,0.,1.));gl_FragColor=vec4(c,1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }` })); m.layers.enable(1); m.renderOrder = 30; m.frustumCulled = false; (m as unknown as { teilt: boolean }).teilt = true; return m;
}
