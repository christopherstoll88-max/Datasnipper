// Fell, Langhaar, Auge und Hufe in einem Stoff. Alle Zeichnungen rechnen in der Grundform, darum sitzen Blesse, Stiefel und Schecken bei jeder Rasse richtig.

const RAUSCH_GLSL = `float hsh(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float nse(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hsh(i),hsh(i+vec3(1,0,0)),f.x),mix(hsh(i+vec3(0,1,0)),hsh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hsh(i+vec3(0,0,1)),hsh(i+vec3(1,0,1)),f.x),mix(hsh(i+vec3(0,1,1)),hsh(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return nse(p)*.55+nse(p*2.1)*.28+nse(p*4.3)*.17;}
vec2 zell(vec3 p){vec3 i=floor(p),f=fract(p);float a=9.,b=9.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){vec3 g=vec3(x,y,z);vec3 o=vec3(hsh(i+g),hsh(i+g+7.7),hsh(i+g+3.1));float d=length(g+o-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}return vec2(a,b);}`;
interface FellWerte { [k: string]: { value: unknown } }
/** Fell im Lauf des Jahres, gilt für alle Pferde: 0 Sommerfell, 1 Winterfell (länger, matter, Bart an Kinn und Beinen). */
const FELL_JAHR = { get winter() { return FELL_WINTER.value; }, set winter(v: number) { FELL_WINTER.value = klemm(v, 0, 1); } }, FELL_WINTER = { value: 0 };
const zahlGL = (v: number) => v.toFixed(4), vecGL = (v: number[]) => `vec${v.length}(${v.map(zahlGL).join()})`;
/** Glanz entlang des Haars statt eines runden Lichtflecks, der wie Plastik wirkt. */
const HAARLICHT = THREE.ShaderChunk.lights_physical_pars_fragment.replace('vec3 specularBRDF = BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );', 'vec3 specularBRDF=gAn>.5?strich(directLight.direction,geometryViewDir,geometryNormal):BRDF_GGX(directLight.direction,geometryViewDir,geometryNormal,material);');
const muskelGLSL = () => RILLEN.map(([ax, ay, bx, by, b, t]) => { const dx = bx - ax, dy = by - ay; return `{vec2 e=r.xy-${vecGL([ax, ay])};float h=clamp(dot(e,${vecGL([dx / (dx * dx + dy * dy), dy / (dx * dx + dy * dy)])}),0.,1.);e-=${vecGL([dx, dy])}*h;h=2.*h-1.;h*=h;mk+=${zahlGL(t * 60)}*exp(-dot(e,e)*${zahlGL(1 / (b * b * 1.3))})*(1.-h*h);}`; }).join('');

/** Winterdecke: Abstand zum Saum in der Grundform, über null liegt Stoff. Vorn läuft sie schräg vom Widerrist zur Brust, ein Gurt hält sie unter dem Bauch. */
const DECKE_GLSL = `float deckeAb(vec3 r){float d=min(min(r.x+.8,.5-r.x+(1.5-r.y)*.32),r.y-.95-.05*smoothstep(.1,.45,r.x));float g=.024-abs(r.x+.02+(r.y-.8)*.35);return max(d,min(g,min(r.y-.6,.36-abs(r.z))));}`;
const DECKENFARBEN = ['#7d2f2c', '#2c4a6e', '#3d5a40', '#6a3f5e', '#8a5a24', '#2f5f66'];
function fellStoff(): THREE.MeshStandardMaterial {
  const f = (v: number) => ({ value: v }), c = () => ({ value: new THREE.Color() }), u: FellWerte = { uFell: c(), uMaehne: c(), uHalfter: c(), uIris: c(), uHaut: c(), uBeine: { value: new THREE.Vector4() }, uKopf: f(0), uMuster: f(0), uPunkt: f(0), uDreck: f(0), uSaat: f(0), uWind: f(0), uLid: f(0), uNuester: f(0), uSchweiss: f(0), uGrau: f(0), uFlaum: f(0), uWinter: FELL_WINTER, uWDecke: { value: new THREE.Vector4(0, 0, 0, 0) }, uAuge: { value: new THREE.Vector3() }, uAugeA: { value: new THREE.Vector3(1, 0, 0) }, uSchwung: { value: new THREE.Vector3() }, uLot: { value: new THREE.Vector4() } };
  const m = new THREE.MeshStandardMaterial({ roughness: .5, metalness: 0, side: THREE.DoubleSide }); m.userData.u = u;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u); weltStoff(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 ur,art,haar;varying vec4 vArt,vHaar;varying vec3 vR;uniform float uWind,uLid,uNuester,uWinter;uniform vec3 uAuge,uAugeA,uSchwung;uniform vec4 uLot,uWDecke;${DECKE_GLSL}`).replace('#include <begin_vertex>', `#include <begin_vertex>
      vArt=vec4(art.x,art.y/127.5,art.z/127.5,art.w/255.);vR=ur.xyz*2.5;vHaar=vec4(haar.xyz,haar.w*1.4);
      if(vArt.z>.001){float s=transformed.z<0.?-1.:1.,w=vArt.z*uLid,c=cos(w);vec3 q=vec3(transformed.xy,transformed.z*s)-uAuge;q=q*c+cross(uAugeA,q)*sin(w)+uAugeA*dot(uAugeA,q)*(1.-c);q+=uAuge;transformed=vec3(q.xy,q.z*s);}
      if(art.x<.5){vec3 q=vec3(vR.xy,abs(vR.z))-${vecGL(NUESTER)};transformed+=objectNormal*(exp(-dot(q,q)*1100.)*uNuester*.011+uWinter*.009*smoothstep(.55,1.1,vR.y)*smoothstep(1.25,1.0,vR.x));if(uWDecke.w>.5)transformed+=objectNormal*.017*smoothstep(-.02,.03,deckeAb(vR));}
      transformed.y+=vArt.w/6.*(1.-uWinter);
      if(vHaar.w>.002){float th=0.,t=vHaar.y,l=vHaar.w,st=art.x>1.5&&art.x<11.5||art.x>13.5?.45:1.;for(int k=0;k<4;k++){float i=skinIndex[k];th+=skinWeight[k]*(i<.5?uLot.x:i<1.5?uLot.y:i<2.5?uLot.z:i<3.5||i>20.5?uLot.w:0.);}
        if(skinIndex.x>3.5&&skinIndex.x<6.5||art.x>11.5&&art.x<12.5)th=0.;float sn=sin(th),cs=cos(th);transformed.xy+=l*.75*vec2(-sn,1.-cs);
        vec3 w=uSchwung*min(1.,l*3.5);w+=vec3(cos(uWind*.8+vR.y*4.+vHaar.x*9.),0.,sin(uWind+vR.y*5.+vR.x*3.+vHaar.z*9.))*.018*min(1.,l*2.);w*=t*(.4+.6*t)*st;transformed+=vec3(w.x*cs+w.y*sn,w.y*cs-w.x*sn,w.z);}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec4 vArt,vHaar;varying vec3 vR;uniform vec4 uWDecke;${DECKE_GLSL}uniform vec3 uFell,uMaehne,uHalfter,uIris,uHaut;uniform vec4 uBeine;uniform float uKopf,uMuster,uPunkt,uDreck,uSaat,uSchweiss,uGrau,uFlaum,uWinter;
      float gRau,gSchein,gHoch,gAn,gEx,gSpek;vec3 gT,gGl,gGl2,gLicht;${RAUSCH_GLSL}
      float quad(float x){return x*x;}
      vec3 strich(vec3 L,vec3 V,vec3 N){vec3 H=normalize(L+V);float a=dot(normalize(gT+N*.1),H),b=dot(normalize(gT-N*.16),H);return gGl*pow(max(0.,1.-a*a),gEx)+gGl2*pow(max(0.,1.-b*b),gEx*.22);}`)
      .replace('#include <lights_physical_pars_fragment>', HAARLICHT)
      .replace('#include <color_fragment>', `
      vec3 c=uFell,r=vR;float z=vArt.x,hell=vArt.y;gRau=.62;gSchein=1.;gHoch=0.;gAn=0.;gEx=20.;gSpek=1.;gT=vec3(0.,-1.,0.);gGl=gGl2=gLicht=vec3(0.);vec3 weiss=vec3(.8,.775,.73);
      vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),fn=normalize(vNormal),q1=cross(py,fn),q2=cross(fn,px);float qd=dot(px,q1);qd=abs(qd)<1e-12?1e-12:qd;float fern=length(fwidth(r));
      float ks=dot(r.xy-${vecGL([KOPF_A[0], KOPF_A[1]])},${vecGL(KOPF_D)}),kh=dot(r.xy-${vecGL([KOPF_A[0], KOPF_A[1]])},${vecGL([-KOPF_D[1], KOPF_D[0]])}),kopf=smoothstep(-.06,.06,ks)*smoothstep(-.26,-.17,kh);
      if(z<.5||z>10.5&&z<11.5||z>17.5){
        float korn=fbm(r*14.+uSaat),mus=nse(r*vec3(6.,4.,6.)+3.),mk=0.;if(fern<.03&&z<.5){${muskelGLSL()}}
        float bh=smoothstep(.98,.72,r.y);float kfd=smoothstep(-.2,.12,ks)*smoothstep(-.36,-.1,kh);vec3 fd=mix(mix(vec3(-.86,-.5,0.),vec3(.62,-.785,0.),kfd),vec3(0.,-1.,0.),bh);fd=normalize(fd+vec3(.25*(mus-.5),0.,0.));gT=normalize(((dot(fd,dFdx(r)))*q1+(dot(fd,dFdy(r)))*q2)/qd+1e-6);
        float nah=smoothstep(.005,.001,fern),fs=.5;if(nah>.01){vec2 f=kopf>.5?vec2(.62,-.785):bh>.5?vec2(0.,-1.):vec2(-.86,-.5);float q=dot(r.xy,vec2(-f.y,f.x))+.02*mus;fs=mix(.5,nse(vec3(q*330.,dot(r.xy,f)*30.,r.z*330.)),smoothstep(.0,.16,abs(kopf-.5))*(kopf>.5?1.:smoothstep(.0,.16,abs(bh-.5))));}
        gHoch=mus*.012+korn*.002-mk*.004+(fs-.5)*.0005*nah*(1.+2.*uWinter);c*=.94+.12*mus;c*=.93+.14*korn;c*=1.+(fs-.5)*(.14+.1*uWinter)*nah;
        c=mix(c,c*c*1.05+c*.1,.22*smoothstep(1.05,.8,r.y)*step(abs(r.x),.4));c=mix(c,c*1.16+.012,smoothstep(1.02,.88,r.y)*smoothstep(.42,.2,abs(r.x))*.6);
        if(uMuster>2.5&&uMuster<3.5){vec2 k=zell(r*8.5+uSaat);float a=smoothstep(.12,.5,k.x)*smoothstep(.7,1.1,r.y)*smoothstep(1.0,.55,r.x);c=mix(c*1.12,c*.8,a*.85);c=mix(c,c*.55,smoothstep(.62,.35,r.y));}
        if(uPunkt>.01){float b=r.x>-.2?smoothstep(.66,.5,r.y+.05*korn):smoothstep(.74,.56,r.y+.06*korn);c=mix(c,uMaehne*1.1,b*uPunkt);c=mix(c,uMaehne*1.3,smoothstep(.44,.6,ks+.04*korn)*kopf*.7*uPunkt);if(z>17.5)c=mix(c,uMaehne*1.2,smoothstep(.55,1.,vHaar.y)*.8*uPunkt);}
        float mu=smoothstep(.5,.62,ks+.03*korn-1.1*min(0.,kh+.05))*kopf;c=mix(c,mix(c*.45,uHaut,.55),mu*.85*(1.-uPunkt*.5));
        if(uMuster>3.5){c=mix(c,uMaehne*.9,smoothstep(.034,.014,abs(r.z)+.006*korn)*step(1.35,r.y)*step(r.x,.42));float st=smoothstep(.35,.7,sin(r.y*62.+korn*4.))*smoothstep(.78,.7,r.y)*smoothstep(.48,.56,r.y);c=mix(c,uMaehne,st*.55);c=mix(c,c*1.25+.04,smoothstep(1.,.88,r.y)*smoothstep(.4,.2,abs(r.x))*.7);}
        if(uMuster>.5&&uMuster<1.5){float f=fbm(r*vec3(2.3,1.9,1.6)+uSaat*3.);c=mix(c,weiss,smoothstep(.485,.505,f+.12*smoothstep(.75,.4,r.y)-.2*kopf+.012*(fs-.5)));}
        if(uMuster>1.5&&uMuster<2.5){vec2 k=zell(r*vec3(7.,7.5,7.)+uSaat);float f=smoothstep(.36,.3,k.x+.1*nse(r*20.));c=mix(weiss,uFell*.5,f*(1.-.5*kopf));c=mix(c,vec3(.3,.2,.19),mu*.6*nse(r*46.));}
        float bein=r.x>-.2?(r.z>0.?uBeine.x:uBeine.y):(r.z>0.?uBeine.z:uBeine.w);if(bein>.01){float h=.1+bein*.42;c=mix(c,weiss,smoothstep(h+.014,h-.014,r.y+.035*(korn-.5)+.01*(fs-.5)));}
        if(uKopf>.5&&kh>-.03&&ks>.0){float q=abs(r.z),w=0.,ra=.012*(nse(r*40.)-.5)+.004*(fs-.5);
          if(uKopf<1.5)w=smoothstep(.034,.027,length(vec2(ks-.15,q*1.25))+ra);else if(uKopf<2.5)w=max(smoothstep(.03,.023,length(vec2(ks-.15,q*1.25))+ra),smoothstep(.026,.019,length(vec2((ks-.56)*.6,q))+ra));else if(uKopf<3.5)w=smoothstep(.031+.011*sin(ks*9.),.024+.011*sin(ks*9.),q+ra)*smoothstep(.08,.12,ks);else w=smoothstep(.066,.058,q+ra)*smoothstep(.06,.12,ks);w*=smoothstep(-.005,.025,kh);c=mix(c,weiss,w);c=mix(c,vec3(.52,.3,.27),w*smoothstep(.6,.64,ks)*.7);}
        if(uGrau>.01&&kopf>.01){vec2 a=vec2(ks-.15,kh-.035);float g=smoothstep(.085,.035,length(a*vec2(.8,1.))+.05*(korn-.4))*.8+smoothstep(.38,.62,ks+.08*korn)*.62+.22*smoothstep(.03,.07,kh);float ge=min(.8,g)*uGrau*(.35+.65*smoothstep(.3,.65,nse(vec3(ks*130.,kh*420.,r.z*420.))*nah+.48*(1.-nah)))*kopf;c=mix(c,max(c,vec3(.33,.31,.29)),ge*mix(.5,.8,smoothstep(.02,.15,dot(c,vec3(.4,.45,.15)))));}
        c=mix(c,vec3(dot(c,vec3(.4,.45,.15)))*vec3(1.12,1.,.86)+.015,uWinter*.24+uFlaum*.12);float zo=max(uWinter,uFlaum*.8)*smoothstep(.0052,.0018,fern);if(zo>.02){vec2 f=kopf>.5?vec2(.62,-.785):bh>.5?vec2(0.,-1.):vec2(-.8,-.6);float zw=nse(vec3((dot(r.xy,vec2(-f.y,f.x))+.03*mus)*110.,dot(r.xy,f)*16.,r.z*110.));c*=1.+zo*(zw-.5)*.34;gHoch+=zo*zw*.003;}
        // Nüster: ein Komma, das sich weitet
        if(kopf>.5&&z<.5){vec2 a=vec2(ks-.594,kh-.017);a=vec2(a.x*.88+a.y*.47,-a.x*.47+a.y*.88);a.x+=a.y*a.y*14.;float n=smoothstep(1.,.62,length(a/vec2(.026+.004*uNue,.0125+.01*uNue)))*step(.02,abs(r.z));c=mix(c,vec3(.018,.009,.009),n);gHoch-=n*.004;gRau=mix(gRau,.95,n);gSchein*=1.-n;float li=smoothstep(.006,.001,abs(kh+.042))*smoothstep(.49,.52,ks);c*=1.-.55*li;}
        c*=1.-.3*clamp(mk,0.,1.);c*=mix(1.,.72,smoothstep(1.0,.84,r.y)*smoothstep(.5,.3,abs(r.x+.02))*.6);
        float gl=(1.-.75*uWinter)*(1.-.8*uFlaum)*(1.-.5*uGrau),lu=dot(c,vec3(.3,.6,.1)),sw=0.;
        if(uSchweiss>.01){float a=max(max(exp(-dot((r.xy-vec2(.72,1.5))*vec2(2.6,2.6),(r.xy-vec2(.72,1.5))*vec2(2.6,2.6))),exp(-dot((r.xy-vec2(.5,1.22))*vec2(4.,3.),(r.xy-vec2(.5,1.22))*vec2(4.,3.)))),max(exp(-dot((r.xy-vec2(.02,1.35))*vec2(3.2,4.),(r.xy-vec2(.02,1.35))*vec2(3.2,4.))),exp(-dot((r.xy-vec2(-.36,1.08))*vec2(5.,5.),(r.xy-vec2(-.36,1.08))*vec2(5.,5.)))));sw=smoothstep(1.02-uSchweiss*.85,1.3-uSchweiss*.85,a+.5*korn);c=mix(c,c*c*.7+c*.28,sw*.85);float sm=smoothstep(.75,1.,uSchweiss)*smoothstep(.5,.8,nse(r*vec3(120.,70.,120.)))*(exp(-quad((r.x-.36)*22.+(r.y-1.3)*3.)-quad((r.y-1.32)*6.))+exp(-quad((r.x+.7)*14.)-quad((r.y-1.02)*9.)));c=mix(c,vec3(.62,.6,.56),sm*.3);gl=mix(gl,1.7,sw);}
        gAn=1.;gEx=mix(16.,34.,sw);float be=mix(1.,.45,bh)*(1.-2.4*kfd*(1.-kfd));gGl=(vec3(.014)+c*.05)*gl*be*mix(1.25,.35,smoothstep(.25,.7,lu));gGl2=(c*.2+.004)*gl*be;gGl*=.75+.5*fs*nah+.25*(1.-nah);gSpek=.5*gl;gRau=mix(.62,.46,sw);
        if(uDreck>.01){float f=fbm(r*6.+uSaat)+.18*smoothstep(1.1,.2,r.y),w=smoothstep(.68-uDreck*.3,.9-uDreck*.3,f+.08*(korn-.5))*(.75+.25*smoothstep(.35,.6,nse(r*60.))),st=uDreck*(.25+.35*smoothstep(1.2,1.6,r.y))*(.5+korn);c=mix(c,vec3(.36,.29,.21),st*.45);c=mix(c,vec3(.2,.135,.08)*(.75+korn*.6),w*.8);gRau=mix(gRau,.95,w);gSchein*=1.-w;gSpek*=1.-w;gGl*=(1.-w)*(1.-st*.8);gGl2*=(1.-w)*(1.-st*.6);}
        if(z>10.5&&z<11.5){float ra=smoothstep(.88,1.,vHaar.y);c=mix(c*(1.-.18*smoothstep(.2,.8,vHaar.y)),uHaut*.3,.1*uPunkt*smoothstep(.2,.6,vHaar.y)+.8*ra);c*=.8+.4*nse(r*120.);gGl*=.4;gGl2*=.4;gHoch=.0015*sin(vHaar.y*14.);}
        if(z>17.5&&!gl_FrontFacing){c=mix(c*.55,vec3(.24,.17,.15),.4)*(.55+.45*vHaar.y);float hb=smoothstep(.45,.7,nse(vec3(vHaar.x*60.,vHaar.y*7.,1.)));c=mix(c,uFell*.8+.05,hb*.5);gGl=gGl2=vec3(0.);gSpek=.1;gSchein=.2;}
        if(uWDecke.w>.5&&z<.5){float d=deckeAb(r),w=max(fwidth(d),.002),an=smoothstep(-w,w,d);if(d>-.03){vec2 q=vec2(r.x+r.y*.9,r.x-r.y*.9)*9.;vec2 n=abs(fract(q)-.5);float na=smoothstep(.03,.1,min(n.x,n.y)),sa=1.-smoothstep(.026-w,.026+w,d),gu=step(r.y,.93);vec3 dc=mix(uWDecke.rgb*(.72+.28*na)*(.92+.16*nse(r*90.)),vec3(.62,.56,.45),max(sa,gu)*(1.-.75*gu));c=mix(c*mix(1.,.45,smoothstep(-.03,0.,d)),dc,an);gHoch=mix(gHoch,(na*.004)*smoothstep(.02,.004,fern),an);gRau=mix(gRau,.86,an);gSpek*=1.-.7*an;gGl*=1.-an;gGl2*=1.-an;gSchein*=1.-.6*an;}}
        c*=hell;
      }else if(z<1.5||z>11.5&&z<12.5||z>16.5&&z<17.5){
        float u=vHaar.x,t=vHaar.y,id=vHaar.z,l=vHaar.w,fu=fwidth(u),nah=smoothstep(.0035,.0012,fu),nah2=smoothstep(.0011,.0004,fu);vec3 g=vec3(id*37.+uSaat,0.,0.);u+=.004*sin(l*21.+id*30.)*t;
        u+=.012*(nse(vec3(u*22.,l*5.,id*9.))-.5)*t;float bu=nse(vec3(u*64.,t*1.1,3.)+g),st=mix(.5,nse(vec3(u*150.,t*2.2,7.)+g),nah),fe=nah2>.02?mix(.5,nse(vec3(u*480.,t*3.,1.)+g),nah2):.5,str=smoothstep(.22,.78,st)*.6+smoothstep(.22,.78,fe)*.4,la=nse(vec3(u*11.,5.,1.)+g),sp=mix(-.05,1.02,smoothstep(.4,1.02,t+.9*(.5-la)*(1.-t)));
        if(t>.02){float fa=.34*smoothstep(.45,.95,t)*nah,w=smoothstep(.2,.8,bu)*(.6-fa)+smoothstep(.25,.75,st)*.4+smoothstep(.25,.75,fe)*fa-sp;if(z>11.5&&z<12.5)w+=.12;if(w<0.)discard;}
        c=z>11.5&&z<12.5?mix(uFell,uMaehne,uPunkt*smoothstep(.7,.5,r.y)):uMaehne;if(z>16.5)c=mix(vec3(.78,.7,.55),uFell*1.15,.3);
        if(z>11.5&&z<12.5){float be=r.x>-.2?(r.z>0.?uBeine.x:uBeine.y):(r.z>0.?uBeine.z:uBeine.w);if(uMuster>.5&&uMuster<1.5&&be<.05)be=.2;if(be>.05&&r.y<.5)c=mix(c,weiss,smoothstep(.1+be*.42+.2,.1+be*.42+.1,r.y));}
        if(uMuster>.5&&uMuster<1.5&&z<1.5)c=mix(c,weiss,smoothstep(.49,.52,fbm(vec3(r.x*2.3,1.6*1.9,.1)+uSaat*3.)));
        if(uMuster>1.5&&uMuster<2.5)c=mix(c,weiss*.9,.35*bu);
        float tief=mix(.74,1.,smoothstep(.2,.75,bu))*mix(.7,1.12,str);c*=hell*tief*mix(.78,1.,smoothstep(0.,.12,t));c=mix(c,c*vec3(1.25,1.12,1.)+.01,.35*smoothstep(.5,1.,t));c=mix(c,vec3(dot(c,vec3(.4,.45,.15))),uGrau*.35);
        vec2 dt=vec2(dFdx(vHaar.y),dFdy(vHaar.y));gT=normalize((dt.x*q1+dt.y*q2)/qd+1e-6);gAn=1.;gEx=46.;float lu=dot(c,vec3(.3,.6,.1));gGl=(vec3(.012)+c*.05)*(.25+1.1*str)*mix(1.,.4,smoothstep(.2,.7,lu))*(1.-.5*uWinter);gGl2=(c*.24+.004)*(.5+bu)*(1.-.4*uWinter);gHoch=(str-.5)*.003+bu*.006;gRau=.6;gSpek=.45;gSchein=.7;
        if(z>11.5&&z<12.5){gGl*=.35;gGl2*=.5;if(vArt.w>0.)c*=mix(.42,.74,smoothstep(.1,.5,lu))*mix(1.,.45,smoothstep(.55,.9,u));}if(z>16.5){gGl*=.3;}if(uFlaum>.1){gGl*=.25;}
        if(uDreck>.3)c=mix(c,vec3(.17,.105,.055),(uDreck-.3)*smoothstep(.4,.9,t)*bu);
      }else if(z<2.5){float be=r.x>-.2?(r.z>0.?uBeine.x:uBeine.y):(r.z>0.?uBeine.z:uBeine.w),hu=step(.02,be);if(uMuster>1.5&&uMuster<2.5)hu=step(.5,nse(vec3(atan(r.z-.155*sign(r.z),r.x)*3.,0.,uSaat)));c=mix(vec3(.05,.042,.038),vec3(.42,.32,.22),hu);c*=(.85+.3*nse(vec3(r.x*60.,r.y*9.,r.z*60.)))*(1.-.12*sin(r.y*190.+2.*nse(r*20.)));c*=mix(.7,1.,smoothstep(.0,.03,r.y));c=mix(c,vec3(.2,.15,.1),.35*smoothstep(.03,0.,r.y));if(r.y<.002)c=vec3(.09,.07,.055);gRau=.62;gSpek=.5;gSchein=.3;c*=hell;}
      else if(z<3.5){vec3 v=normalize(vec3(r.xy,abs(r.z))-${vecGL(AUGE_M)});float a=dot(v,${vecGL(AUGE_A)}),o=dot(v,${vecGL(AUGE_O)}),i=length(vec2(a*.92,o));vec3 ir=uIris*(.55+.7*nse(vec3(atan(o,a)*9.,i*9.,1.)))*mix(1.25,.45,smoothstep(.2,.7,i));float pu=smoothstep(1.12,.88,length(vec2(a/.4,o/.19)));c=mix(ir,vec3(.004,.003,.004),pu);c=mix(c,mix(vec3(.028,.018,.015),vec3(.4,.34,.3),smoothstep(.86,1.,abs(a))*.6),smoothstep(.72,.8,i));c*=mix(.35,1.,smoothstep(.62,.2,o));gRau=.06;gSchein=0.;
        vec3 vd=normalize(vViewPosition),hn=normalize(vd+normalize((viewMatrix*vec4(.25,.95,.15,0.)).xyz)*.75);gLicht=vec3(1.,.98,.94)*smoothstep(.1,.4,abs(dot(fn,vd)))*(smoothstep(.985,.992,dot(fn*(dot(fn,vd)<0.?-1.:1.),hn))*.95+.06*smoothstep(.75,1.,dot(fn,hn)));}
      else if(z<10.5){c=uHalfter;gRau=.6;}
      else if(z<13.5){c=mix(vec3(.02,.007,.007),vec3(.27,.1,.095),smoothstep(.3,1.15,hell))*(.85+.3*nse(r*80.));gRau=.3;gSchein=0.;}
      else if(z<14.5){float a=vHaar.x*2.,k=vHaar.w*26.+floor(fract(a)*2.)*.5,q=abs(fract(k+abs(fract(a)-.5)*1.1)-.5)*2.,sc=smoothstep(.45,.12,fwidth(vHaar.w)*26.+fwidth(vHaar.x)*1.6);q=mix(.55,q,sc);c=uMaehne*hell*mix(mix(.42,.7,smoothstep(.1,.6,uMaehne.g)),1.03,smoothstep(.05,.6,q))*(.84+.3*nse(vec3(vHaar.x*90.,vHaar.w*20.+q*2.,1.)));gHoch=smoothstep(0.,.7,q)*.012*sc;gRau=.55;gSpek=.5;gSchein=.8;}
      else if(z<15.5){if(vHaar.y>.08&&(fract(vHaar.x*26.+vHaar.y*1.6)>.52-.3*vHaar.y||vHaar.y>.2&&fwidth(vHaar.x)*26.>.5))discard;c=vec3(.02,.015,.013);gRau=.7;gSchein=0.;}
      else{c=vec3(.74,.66,.5)*mix(.35,1.,smoothstep(0.,.14,abs(fract(vHaar.x*6.)-.5)*2.-.05))*hell;gRau=.3;gSchein=0.;}
      diffuseColor.rgb=c;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gRau;').replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', 'if(vArt.x>17.5||vArt.x>12.5&&vArt.x<13.5)normal*=faceDirection;') + 'vec3 bg=sign(qd)*(dFdx(gHoch)*q1+dFdy(gHoch)*q2);normal=normalize(abs(qd)*normal-bg*.5);')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColor*=gSpek;material.specularF90*=gSpek;')
      .replace('#include <emissivemap_fragment>', 'float rand=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);totalEmissiveRadiance+=diffuseColor.rgb*rand*(.28+.2*uWinter+.25*uFlaum)*gSchein+gLicht;');
    s.fragmentShader = s.fragmentShader.replace(/uNue\b/g, 'uNuester').replace('uniform float uKopf,', 'uniform float uNuester,uKopf,');
  }; m.customProgramCacheKey = () => 'fell'; return m;
}
function abzeichenVon(p: PferdBild): Abzeichen {
  if (p.zeichen) return p.zeichen; const n = [...(p.name || p.fell)].reduce((a, c) => a + c.charCodeAt(0), 0), hell = p.fell === FARBEN.Mondsilber[0] || p.fell === '#b9bcc2' ? 3 : 0;
  return { kopf: p.blesse ? 3 : n % 3 === 0 ? 1 : 0, beine: p.socken ? [n % 2 ? .35 : 0, .3, .55, n % 3 ? .5 : .1] : [0, 0, 0, 0], muster: (p.rasse && RASSE_BILD[p.rasse]?.muster) || hell };
}
