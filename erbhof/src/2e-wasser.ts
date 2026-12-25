// Lampenlicht, Dunst und Wasser: gemeinsame Zutaten für alle Stoffe der Außenwelt.

const LAMPEN_ZAHL = 8;
/** Lampen und Fenster in der Nähe, im Raum der Kamera. Dazu Bodennebel und die Farbe des Dunstes vor der Sonne. */
const WELTLICHT = {
  uLP: { value: Array.from({ length: LAMPEN_ZAHL }, () => new THREE.Vector4(0, -99, 0, 1)) }, uLF: { value: Array.from({ length: LAMPEN_ZAHL }, () => new THREE.Color(0, 0, 0)) }, uLN: { value: 0 },
  uSV: { value: new THREE.Vector3(0, 1, 0) }, uSN: { value: new THREE.Color() }, uDunst: { value: 0 }, uDunstA: { value: 5 }, uDunstF: { value: new THREE.Color() },
  uWK: { value: null as THREE.Texture | null }, uWZ: { value: new THREE.Vector2() }, uWS: { value: 0 },
  /** Wind: Richtung x und z, Stärke mit Böen (Sturm über 1), zurückgelegter Weg. Geschrieben wird er in 2n-wind. */
  uWind: { value: new THREE.Vector4(.92, .38, .2, 0) },
  /** Nebel im Flusstal: Stärke, Weg der Schwaden, dazu y der Wasserfläche. Geschrieben wird er in 2n-wind. */
  uSchw: { value: new THREE.Vector3(0, 0, -.3) },
};
/** Derselbe Wert unter dem Namen des Wetters, damit ihn auch Stoffe finden, die nur WETTERWERT einbinden. */
Object.assign(WETTERWERT, { uWind: WELTLICHT.uWind });
/** Raureif: x wie viel nachts gefroren ist, y wie weit die Sonne ihn schon weggetaut hat. In Vorschaubildern und Stuben ist uAlt 0, dort bleibt alles blank. */
const REIF = new THREE.Vector2(), REIF_AUS = new THREE.Vector2(), REIF_U = { get value() { return WETTERWERT.uAlt.value ? REIF : REIF_AUS; } };
/** Liegt oben auf allem, was draußen steht, in feinen Flecken. Wände bekommen nur einen Hauch, und was zur Sonne zeigt, taut zuerst. */
const REIF_GLSL = `if(uReif.x>.004){vec3 rw=cameraPosition-vViewPosition*mat3(viewMatrix),rg3=normal;\n#ifndef FLAT_SHADED\nrg3=normalize(vNormal);\n#endif\nvec3 rn=rg3*mat3(viewMatrix);\n#ifdef DOUBLE_SIDED\nrn.y=abs(rn.y);\n#endif\nfloat rk=texture2D(uWK,rw.xz*.83+rw.y*.61).r,rg=texture2D(uWK,rw.xz*.047+.3).g,ra=uReif.x*(1.3-.5*rg)-uReif.y*(.35+.9*max(dot(rg3,uSV),0.)),rd=smoothstep(.1,1.25,ra+(rk-.5)*1.1)*mix(.25,1.,smoothstep(-.1,.6,rn.y));diffuseColor.rgb=mix(diffuseColor.rgb,max(diffuseColor.rgb,vec3(.62,.72,.8)),rd*.5);\n#ifdef STANDARD\nroughnessFactor=mix(roughnessFactor,.8,rd);\n#endif\n}\n`;
/** boeBei: wie stark die Bö gerade an dieser Stelle drückt, 0 bis 1. Böen laufen mit dem Wind durchs Tal. windLokal: Windrichtung im Raum einer gedrehten Pflanze. */
const WIND_GLSL = 'uniform vec4 uWind;float boeBei(vec2 p){float a=dot(p,uWind.xy)-uWind.w,b=dot(p,vec2(-uWind.y,uWind.x));return clamp((.5+.5*sin(a*.23+sin(b*.14+uWind.w*.02)*1.7))*(.62+.38*sin(a*.07+b*.05+2.))+.12*sin(a*.9+b*.4),0.,1.);}\n#ifdef USE_INSTANCING\nvec3 windLokal(){vec3 l=(vec4(uWind.x,0.,uWind.y,0.)*instanceMatrix).xyz;return l/max(length(l),.001);}\n#else\nvec3 windLokal(){return vec3(uWind.x,0.,uWind.y);}\n#endif\n';
/** Nebel über dem Fluss: vom Boden aus, über dem Wasser am dichtesten, in Schwaden. Der Sehstrahl wird auf den Streifen um den Fluss gekürzt und dort an vier Stellen befragt, die ersten drei Schritt vor dem Auge bleiben frei. Liefert, wie viel er verdeckt. */
const TAL_GLSL = `uniform vec3 uSchw;float talNebel(vec3 a,vec3 b){vec3 r=b-a;float za=a.z+5.-a.x*.03,zr=r.z-r.x*.03,t0=0.,t1=1.;if(abs(zr)>.001){float u=(-19.-za)/zr,v=(19.-za)/zr;t0=clamp(min(u,v),0.,1.);t1=clamp(max(u,v),0.,1.);}else if(abs(za)>19.)return 0.;
 float yr=r.y,yo=uSchw.z+5.5;if(a.y>yo){if(yr>=0.)return 0.;t0=max(t0,(yo-a.y)/yr);}float lr=max(length(r),.001);t0=max(t0,3.2/lr);if(t1<=t0)return 0.;float l=min((t1-t0)*lr,90.),s=0.;t1=t0+l/lr;
 for(int i=0;i<4;i++){vec3 p=a+r*mix(t0,t1,(float(i)+.5)*.25);float d=p.z+5.-sin(p.x*.13+1.)*1.6-p.x*.03,h=max(p.y-uSchw.z,0.),g=exp(-d*d*.007-h*.24),g2=g*g,n=sin(p.x*.36-uSchw.y*.7+p.z*.27+p.y*.6)*sin(p.z*.43-p.x*.17+1.7+uSchw.y*.2);s+=(g2*g2+.3*g/(1.+h*(1.26+h*.8)))*(.62+.5*n);}
 return 1.-exp(-s*.25*l*.3*uSchw.x);}`;
const WELT_GLSL = `uniform vec4 uLP[${LAMPEN_ZAHL}];uniform vec3 uLF[${LAMPEN_ZAHL}];uniform float uLN,uDunst,uDunstA;uniform vec3 uSV,uSN,uDunstF;uniform sampler2D uWK;uniform vec2 uWZ;uniform float uWS;` + TAL_GLSL;
/** Wolkenschatten: das Sonnenlicht wird schwächer, wo eine Wolke darüber zieht. */
const SCHATTEN_GLSL = THREE.ShaderChunk.lights_fragment_begin.replace('IncidentLight directLight;', 'IncidentLight directLight;float wsch=1.;if(uWS>0.){vec2 wq=(cameraPosition+(-vViewPosition)*mat3(viewMatrix)).xz;wsch=1.-uWS*smoothstep(.5,.66,texture2D(uWK,wq*.0098+uWZ).a);}').split('getDirectionalLightInfo( directionalLight, directLight );').join('getDirectionalLightInfo( directionalLight, directLight );directLight.color*=wsch;');
const LAMPEN_GLSL = `if(uLN>0.){vec3 lg=vec3(0.);for(int i=0;i<${LAMPEN_ZAHL};i++){vec3 ld=uLP[i].xyz+vViewPosition;float lq=dot(ld,ld),la=max(0.,1.-lq/(uLP[i].w*uLP[i].w));if(la>0.)lg+=uLF[i]*la*la/(.85+lq)*max(dot(normal,ld)*inversesqrt(lq)*.72+.28,0.);}reflectedLight.directDiffuse+=lg*uLN*diffuseColor.rgb;}`;
/** Ferne in der Farbe des Himmels, vor der Sonne wärmer, dazu Dunst, der am Boden liegt. */
const DUNST_GLSL = `#ifdef USE_FOG
 {vec3 wv=-vViewPosition;float wd=length(wv),wy=dot(viewMatrix[1].xyz,wv-viewMatrix[3].xyz),wf=smoothstep(fogNear,fogFar,vFogDepth);float du=uDunst*(1.-exp(-max(wd-uDunstA,0.)*.045))*exp(-max(wy+.3,0.)*.5);
 vec3 wc=mix(fogColor,uSN,pow(max(dot(wv/wd,uSV),0.),5.)*.55);gl_FragColor.rgb=mix(mix(gl_FragColor.rgb,wc,wf),uDunstF,clamp(du,0.,.9));if(uSchw.x>.01){vec3 tc=mix(uDunstF,uSN,pow(max(dot(wv/wd,uSV),0.),4.)*.4);gl_FragColor.rgb=mix(gl_FragColor.rgb,tc,talNebel(cameraPosition,cameraPosition+wv*mat3(viewMatrix))*.94);}}
#endif`;
/** Fahnen: Ecken mit u ab 1000 (Vorderseite) oder 2000 (Rückseite) hängen am Mast, der Rest von u ist ihr Abstand davon. Bei Flaute hängen sie, im Wind stehen sie und schlagen. Siehe fahnenUv. */
const FAHNEN_GLSL = `if(uv.x>=1000.){float se=uv.x>=2000.?-1.:1.,fd=mod(uv.x,1000.);vec3 fr=normalize(cross(vec3(0.,1.,0.),objectNormal))*se,ma=transformed-fr*fd,mw=(modelMatrix*vec4(ma.x,0.,ma.z,1.)).xyz,wl=normalize((vec4(uWind.x,0.,uWind.y,0.)*modelMatrix).xyz);float kr=uWind.z*(.55+.75*boeBei(mw.xz)),ha=mix(1.25,.05,smoothstep(.02,.55,kr)),ph=fd*8.-uZeit*(4.+7.*min(kr,1.5))+mw.x*3.;vec3 qu=cross(wl,vec3(0.,1.,0.));transformed=ma+wl*fd*cos(ha)-vec3(0.,fd*sin(ha),0.)+(qu*sin(ph)+vec3(0.,.35*sin(ph*.7+1.),0.))*fd*(.1+.1*min(kr,1.2));
#ifndef FLAT_SHADED
vNormal=normalize(normalMatrix*(qu*se+wl*cos(ph)*.7));
#endif
}
#include <project_vertex>`;
/** uv für ein Viereck einer Fahne, a und d am Mast im Abstand i, b und c im Abstand j. hinten für die Rückseite, deren Ecken andersherum laufen. */
const fahnenUv = (i: number, j: number, hinten = false): number[] => hinten ? [2000 + j, 0, 2000 + i, 0, 2000 + i, 0, 2000 + j, 0] : [1000 + i, 0, 1000 + j, 0, 1000 + j, 0, 1000 + i, 0];
/** Ein Stück Fahnentuch von beiden Seiten. a und d am Mast im Abstand i, b und c im Abstand j, das Tuch zeigt nach +x. */
function tuch(f: Form, farbe: string, a: V3, b: V3, c: V3, d: V3, i: number, j: number): void { const n = (z: number): V3[] => [0, 1, 2, 3].map(() => [0, 0, z]); f.viereck('glatt', farbe, a, b, c, d, fahnenUv(i, j), [1, 1, 1, 1], n(1)); f.viereck('glatt', farbe, b, a, d, c, fahnenUv(i, j, true), [1, 1, 1, 1], n(-1)); }
function weltStoff(s: { uniforms: Record<string, THREE.IUniform>; vertexShader?: string; fragmentShader: string }, fahnen = false): void {
  if (fahnen && s.vertexShader) { s.uniforms.uZeit = WETTERWERT.uZeit; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uZeit;' + WIND_GLSL).replace('#include <project_vertex>', FAHNEN_GLSL); }
  if (s.uniforms.uSchnee && !s.uniforms.uDach) { s.uniforms.uReif = REIF_U; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec2 uReif;').replace(/#include <lights_(physical|lambert)_fragment>/, q => REIF_GLSL + q); }
  Object.assign(s.uniforms, WELTLICHT); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + WELT_GLSL).replace('#include <lights_fragment_begin>', SCHATTEN_GLSL).replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + LAMPEN_GLSL).replace('#include <fog_fragment>', DUNST_GLSL);
}

/** feuer: flackert. */
interface Lampe { x: number; y: number; z: number; s: number; feuer?: boolean }
/** Fasst dicht stehende Lichter zusammen, damit eine Hauswand mit sechs Fenstern als ein Schein zählt. */
function lampenGruppen(l: Lampe[], weite = 1.7): Lampe[] {
  const m = new Map<string, Lampe & { n: number }>(); for (const q of l) { const k = [q.x, q.y * .8, q.z].map(v => Math.floor(v / weite)).join(), a = m.get(k); if (a) { a.x += q.x * q.s; a.y += q.y * q.s; a.z += q.z * q.s; a.n += q.s; } else m.set(k, { x: q.x * q.s, y: q.y * q.s, z: q.z * q.s, s: 0, n: q.s }); }
  return [...m.values()].map(a => ({ x: a.x / a.n, y: a.y / a.n, z: a.z / a.n, s: Math.min(1.5, .35 + a.n * .5) }));
}
/** Sammelt alle Lampen und Fenster aus fertigen Bauten. */
function lampenAus(...os: THREE.Object3D[]): Lampe[] { const l: Lampe[] = [], v = new THREE.Vector3(); for (const o of os) { o.updateMatrixWorld(true); o.traverse(c => { for (const q of (c.userData.lichter || []) as Lampe[]) { v.set(q.x, q.y, q.z).applyMatrix4(c.matrixWorld); l.push({ x: v.x, y: v.y, z: v.z, s: q.s }); } }); } return lampenGruppen(l); }
/** Wählt die nächsten Lampen zum Blickpunkt. Am Rand der Auswahl werden sie leiser, damit beim Schieben nichts springt. */
const lampenWahl: Lampe[] = [];
function lampenNah(l: Lampe[], x: number, z: number): void {
  const d = (LICHTERFEST.lampen.length ? [...l, ...LICHTERFEST.lampen] : l).map(q => ({ q, d: Math.hypot(q.x - x, q.z - z) })).sort((a, b) => a.d - b.d), g = d[LAMPEN_ZAHL]?.d ?? 1e9; lampenWahl.length = 0; for (let i = 0; i < Math.min(LAMPEN_ZAHL, d.length); i++) lampenWahl.push({ ...d[i].q, s: d[i].q.s * (g > 1e8 ? 1 : glatt(g, g * .72, d[i].d)) });
}
const lampenV = new THREE.Vector3();
function lampenStellen(cam: THREE.Camera, sonne: THREE.Vector3): void {
  const m = cam.matrixWorldInverse; for (let i = 0; i < LAMPEN_ZAHL; i++) { const q = lampenWahl[i]; if (!q) { WELTLICHT.uLF.value[i].setRGB(0, 0, 0); WELTLICHT.uLP.value[i].set(0, 0, -999, 1); continue; } lampenV.set(q.x, q.y, q.z).applyMatrix4(m); WELTLICHT.uLP.value[i].set(lampenV.x, lampenV.y, lampenV.z, 5.6); const t = WETTERWERT.uZeit.value * 9 + i * 2, s = q.s * (q.feuer ? .86 + .1 * Math.sin(t) + .08 * Math.sin(t * 2.3) : 1); WELTLICHT.uLF.value[i].setRGB(2.5 * s, 1.16 * s, .36 * s); }
  WELTLICHT.uSV.value.copy(sonne).normalize().transformDirection(m);
}

// ---------------------------------------------------------------- Wasser

const FLUSS_WASSER = -.3, TEICH_Y = .03;
const SPIEGEL = {
  uSp: { value: null as THREE.Texture | null }, uSpM: { value: new THREE.Matrix4() }, uSpAn: { value: 0 }, uSpY: { value: FLUSS_WASSER }, uSo: { value: new THREE.Vector3(0, 1, 0) }, uSoF: { value: new THREE.Color('#fff1da') }, uOb: { value: new THREE.Color('#3f86cc') }, uUn: { value: new THREE.Color('#cfe4ef') }, uHell: { value: 1 }, uNebF: { value: new THREE.Color() }, uNebN: { value: 40 }, uNebW: { value: 130 }, uPf: { value: 0 },
};
const FLACH_GLSL = 'float hs2(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}float ns2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs2(i),hs2(i+vec2(1.,0.)),f.x),mix(hs2(i+vec2(0.,1.)),hs2(i+vec2(1.,1.)),f.x),f.y);}';
/** Eis: wie dick es an der Stelle ist (0 offen, 1 fest), dazu Risse, Reif und Schneewehen. rand ist 1 am Ufer und 0 in der Mitte. */
const EIS_GLSL = `vec2 zelle(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;vec2 m=vec2(0.);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(float(x),float(y)),r=g+vec2(hs2(i+g),hs2(i+g+17.3))*.8+.1-f;float d=dot(r,r);if(d<a){a=d;m=r;}}for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(float(x),float(y)),r=g+vec2(hs2(i+g),hs2(i+g+17.3))*.8+.1-f,u=r-m;float l=dot(u,u);if(l>.001)b=min(b,dot(.5*(m+r),u/sqrt(l)));}return vec2(b,sqrt(a));}
vec3 eisFarbe(vec2 q,vec3 hi,float rand,float nah,float fern){float tr=ns2(q*.9+4.)*.6+ns2(q*3.1)*.4;float ri=0.,we=smoothstep(.42,.62,rand*.72+ns2(q*1.3+20.)*.46+ns2(q*5.)*.12-.06);if(we<.95&&fern<34.){vec2 kn=(vec2(ns2(q*2.6),ns2(q*2.6+9.))-.5)*.5;float w=.006+.016*ns2(q*1.9)+.014*(1.-nah);ri=smoothstep(w+.012,w*.5,zelle(q*.62+kn).x)*(.55+.45*ns2(q*2.3+7.));float fe=smoothstep(.45,.65,ns2(q*.8+31.))*nah;if(fe>.02)ri+=smoothstep(.03,.008,zelle(q*1.7+kn*1.4+3.).x)*.5*fe;}
 vec3 c=mix(vec3(.2,.34,.42),vec3(.5,.66,.74),tr);c=mix(c,hi,.3);c=mix(c,vec3(.86,.93,.97),clamp(ri,0.,1.)*.8);c+=vec3(.05)*smoothstep(.62,.8,ns2(q*17.))*nah;
 return mix(c,vec3(.86,.9,.96)*(.93+.1*ns2(q*9.)),we);}`;
const wasserStoffe = new Map<string, THREE.ShaderMaterial>();
/** Fluss mit Strömung, Tiefe und Schaum am Ufer; Teich mit stehenden Wellen. Beide spiegeln, was darüber liegt. */
function wasserStoff(art: 'fluss' | 'teich'): THREE.ShaderMaterial {
  let m = wasserStoffe.get(art); if (m) return m; const fluss = art === 'fluss';
  m = new THREE.ShaderMaterial({ transparent: fluss, uniforms: { ...SPIEGEL, ...WETTERWERT, uSchw: WELTLICHT.uSchw, uDunstF: WELTLICHT.uDunstF }, vertexShader: (fluss ? 'attribute float tiefe;varying float vT;' : 'varying float vR;') + 'varying vec3 p;void main(){' + (fluss ? 'vT=tiefe;' : 'vR=min(uv.y*1e3,1.);') + 'vec4 q=modelMatrix*vec4(position,1.);p=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
    fragmentShader: `${fluss ? 'varying float vT;' : '/* 0 am Rand, 1 in der Mitte: f.dreh legt die Höhe der flachen Scheibe in uv ab */varying float vR;'}varying vec3 p;uniform sampler2D uSp;uniform mat4 uSpM;uniform float uSpAn,uSpY,uZeit,uSchnee,uNass,uHell,uNebN,uNebW;uniform vec3 uSo,uSoF,uOb,uUn,uNebF,uDunstF;${TAL_GLSL}${FLACH_GLSL}${EIS_GLSL}
    float hh(vec2 q){float T=uZeit;return ${fluss ? 'ns2(q*vec2(1.1,2.6)+vec2(-T*.5,T*.2))*.6+ns2(q*vec2(3.1,6.)+vec2(-T*1.1,-T*.3))*.28+ns2(q*vec2(9.,14.)+vec2(-T*1.7,T*.5))*.12' : 'ns2(q*2.2+vec2(T*.22,-T*.17))*.5+ns2(q*5.+vec2(-T*.3,T*.26))*.3+ns2(q*13.+vec2(T*.5,T*.4))*.2'};}
    void main(){vec2 q=p.xz;float e=.03,h=hh(q),k=${fluss ? '.10' : '.055'}*(1.+uNass*.8)*(1.-uSchnee*.85)/(1.+max(0.,length(cameraPosition-p)-9.)*.055);vec3 n=normalize(vec3((h-hh(q+vec2(e,0.)))/e*k,1.,(h-hh(q+vec2(0.,e)))/e*k)),v=normalize(cameraPosition-p);
    ${fluss ? 'float ti=smoothstep(.12,.44,vT+(ns2(q*2.)-.5)*.1),wt=vT+(ns2(q*1.3)-.5)*.05+sin(uZeit*.8+q.x*1.7+ns2(q)*5.)*.012*(1.-uSchnee);' : 'float ti=.7,ab=0.;'}
    vec3 r=reflect(-v,n);r.y=abs(r.y);vec3 hi=mix(uUn,uOb,pow(smoothstep(0.,.62,r.y),.75));if(uSpAn>.5&&abs(p.y-uSpY)<.12){vec4 s=uSpM*vec4(p,1.);vec2 uv=s.xy/s.w+n.xz*vec2(.12,.17);hi=texture2D(uSp,clamp(uv,.002,.998)).rgb;}
    float f=.04+.96*pow(1.-clamp(dot(n,v),0.,1.),5.);f=clamp(f*1.25+.1,0.,.94);vec3 so=normalize(uSo),g=mix(vec3(.21,.47,.35),vec3(.012,.1,.12),ti)*uHell;vec3 c=mix(g,hi,f);c+=uSoF*pow(max(dot(n,normalize(v+so)),0.),420.)*7.*(1.-uNass)*(1.-uSchnee);
    ${fluss ? 'float nah=smoothstep(34.,10.,length(cameraPosition-p)),wz=ns2(q*vec2(5.,7.)+vec2(-uZeit*.5,0.)),li=smoothstep(.016,.03,wt)*smoothstep(.075,.035,wt)*smoothstep(.3,.6,wz)+smoothstep(.1,.12,wt+sin(uZeit*.5+q.x*.6)*.03)*smoothstep(.15,.125,wt+sin(uZeit*.5+q.x*.6)*.03)*smoothstep(.5,.75,wz)*.55;li+=smoothstep(.05,.1,vT)*smoothstep(.26,.14,vT)*smoothstep(.66,.8,ns2(q*vec2(2.6,7.)+vec2(-uZeit*.9,0.))*.6+ns2(q*vec2(9.,15.)+vec2(-uZeit*1.6,0.))*.45)*.5;c=mix(c,vec3(.82,.9,.88)*uHell,li*.7*nah*(1.-uSchnee));' : ''}
    float eis=0.;if(uSchnee>.01){float na=smoothstep(26.,9.,length(cameraPosition-p));${fluss
      // Der Fluss friert vom Ufer her zu, in der Strömung und an der Furt bleibt eine Rinne offen
      ? 'float fu=smoothstep(5.5,2.5,abs(p.x+10.)),st=smoothstep(74.,86.,p.x)*smoothstep(112.,104.,p.x),kante=vT+(ns2(q*vec2(1.1,1.6))-.5)*.16+(ns2(q*5.)-.5)*.05;float dick=mix(mix(.24,.08,fu),2.,st);eis=uSchnee*smoothstep(dick+.012,dick-.012,kante);c=mix(c,vec3(.9,.95,.98)*uHell,uSchnee*smoothstep(.03,.0,abs(kante-dick-.006))*.8*na);if(eis>0.)c=mix(c,eisFarbe(q,hi,1.-smoothstep(.05,.3,vT),na,length(cameraPosition-p))*uHell,eis*.96);'
      : 'eis=uSchnee;c=mix(c,eisFarbe(q*1.5,hi,smoothstep(.36,.0,vR),na,length(cameraPosition-p))*vec3(.72,.77,.85)*uHell,eis*.97);'}}
    float d=length(cameraPosition-p);c=mix(c,uNebF,smoothstep(uNebN,uNebW,d));if(uSchw.x>.01)c=mix(c,uDunstF,talNebel(cameraPosition,p)*.94);gl_FragColor=vec4(c,${fluss ? 'clamp(max(smoothstep(.0,.045,wt)*.42+smoothstep(.03,.3,wt)*.56,max(li*.8*nah,eis*smoothstep(0.,.03,wt))),0.,1.)' : '1.'});
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` }); m.name = 'wasser' + art; wasserStoffe.set(art, m); return m;
}
const spiegelV = new THREE.Vector3();
/** Kamera unter der Wasserfläche. Alles unterhalb der Fläche wird abgeschnitten. */
function spiegelKamera(cam: THREE.PerspectiveCamera, k: THREE.PerspectiveCamera, y: number): void {
  k.near = cam.near; k.far = cam.far; k.position.copy(cam.position); k.position.y = 2 * y - k.position.y; const ziel = spiegelV.set(0, 0, -1).applyQuaternion(cam.quaternion).add(cam.position); ziel.y = 2 * y - ziel.y; k.up.set(0, -1, 0); k.lookAt(ziel); k.updateMatrixWorld(); k.matrixWorldInverse.copy(k.matrixWorld).invert(); k.projectionMatrix.copy(cam.projectionMatrix);
  const pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), -y - .02).applyMatrix4(k.matrixWorldInverse), c = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), e = k.projectionMatrix.elements, q = new THREE.Vector4((Math.sign(c.x) + e[8]) / e[0], (Math.sign(c.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); c.multiplyScalar(2 / c.dot(q)); e[2] = c.x; e[6] = c.y; e[10] = c.z + 1; e[14] = c.w; k.projectionMatrixInverse.copy(k.projectionMatrix).invert();
  SPIEGEL.uSpM.value.set(-.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
}
