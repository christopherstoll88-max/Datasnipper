// Werkzeuge für die 3D-Darstellung: Farben, Texturen, Körper aus Einzelteilen, weiche Formen aus Kegeln und Kugeln.
// Maß: 1 Einheit = 1 Feld auf dem Hof = etwa 2 Meter. x und z liegen am Boden, y zeigt nach oben.

type V3 = [number, number, number];
/** Schattenränder mit fester, glatter Kante. Die Vorlage dreht ihre Proben je Bildschirmpunkt nach einem Zufallsmuster, das bei bewegter Kamera sichtbar über Gras und Wände kriecht. Am Rand des Schattenbereichs läuft der Schatten weich aus. */
{
  const alt = THREE.ShaderChunk.shadowmap_pars_fragment, neu = alt.replace(/vec2 texelSize = vec2\( 1\.0 \) \/ shadowMapSize;\s*vec2 radius = shadowRadius \* texelSize;[\s\S]*?\) \* 0\.2;/, `vec2 tx=1./shadowMapSize,uv=shadowCoord.xy*shadowMapSize,bu=floor(uv+.5),st=uv+.5-bu;bu=(bu-.5)*tx;
        if(shadowRadius>1.5){vec3 wu=vec3(4.-3.*st.x,7.,1.+3.*st.x),wv=vec3(4.-3.*st.y,7.,1.+3.*st.y),du=vec3((3.-2.*st.x)/wu.x-2.,(3.+st.x)/7.,st.x/wu.z+2.)*tx.x,dv=vec3((3.-2.*st.y)/wv.x-2.,(3.+st.y)/7.,st.y/wv.z+2.)*tx.y;shadow=0.;
          for(int i=0;i<3;i++)for(int j=0;j<3;j++)shadow+=wu[i]*wv[j]*texture(shadowMap,vec3(bu+vec2(du[i],dv[j]),shadowCoord.z));shadow/=144.;}
        else{vec2 wu=vec2(3.-2.*st.x,1.+2.*st.x),wv=vec2(3.-2.*st.y,1.+2.*st.y),du=vec2((2.-st.x)/wu.x-1.,st.x/wu.y+1.)*tx.x,dv=vec2((2.-st.y)/wv.x-1.,st.y/wv.y+1.)*tx.y;
          shadow=(wu.x*wv.x*texture(shadowMap,vec3(bu+vec2(du.x,dv.x),shadowCoord.z))+wu.y*wv.x*texture(shadowMap,vec3(bu+vec2(du.y,dv.x),shadowCoord.z))+wu.x*wv.y*texture(shadowMap,vec3(bu+vec2(du.x,dv.y),shadowCoord.z))+wu.y*wv.y*texture(shadowMap,vec3(bu+vec2(du.y,dv.y),shadowCoord.z)))/16.;}
        vec2 ra=abs(shadowCoord.xy-.5)*2.;shadow=mix(shadow,1.,smoothstep(.86,.985,max(ra.x,ra.y)));`);
  if (neu === alt) console.error('Schattenfilter passt nicht mehr zur Grafikbibliothek.'); THREE.ShaderChunk.shadowmap_pars_fragment = neu;
}
const rausch = (n: number) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const misch = (a: number, b: number, t: number) => a + (b - a) * t;
const glatt = (a: number, b: number, v: number) => { const t = klemm((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function ton(hex: string, f: number): string {
  if (hex.length === 4) hex = '#' + [...hex.slice(1)].map(c => c + c).join(''); const n = parseInt(hex.slice(1), 16), k = (v: number) => Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f);
  return '#' + [n >> 16, (n >> 8) & 255, n & 255].map(v => k(v).toString(16).padStart(2, '0')).join('');
}
/** Weiches Rauschen, wiederholt sich nach per Feldern. */
function wolke(x: number, y: number, per = 0, saat = 0): number {
  const xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), m = (i: number) => per ? ((i % per) + per) % per : i;
  const h = (i: number, j: number) => rausch(m(i) * 1.37 + m(j) * 57.31 + saat * 13.7);
  return misch(misch(h(xi, yi), h(xi + 1, yi), a), misch(h(xi, yi + 1), h(xi + 1, yi + 1), a), b);
}
const wolken = (x: number, y: number, per = 0, saat = 0) => wolke(x, y, per, saat) * .5 + wolke(x * 2, y * 2, per * 2, saat + 1) * .3 + wolke(x * 4, y * 4, per * 4, saat + 2) * .2;
const farbe3 = (() => { const m = new Map<string, V3>(), c = { r: 0, g: 0, b: 0 }; void c; return (hex: string): V3 => { let f = m.get(hex); if (!f) { const q = new THREE.Color(hex); f = [q.r, q.g, q.b]; m.set(hex, f); } return f; }; })();

// ---------------------------------------------------------------- Texturen: Helligkeit und Höhe werden gerechnet, die Farbe kommt aus den Eckpunkten

type Muster = 'glatt' | 'putz' | 'brett' | 'balken' | 'ziegel' | 'backstein' | 'stein' | 'kies' | 'pflaster' | 'stroh' | 'stoff' | 'laub' | 'nadel' | 'metall' | 'glas' | 'licht' | 'wasser' | 'gras' | 'rinde' | 'parkett' | 'tapete' | 'schiefer' | 'hufe' | 'ranke';
/** Größe einer Kachel in Einheiten. */
const KACHEL: Partial<Record<Muster, number>> = { putz: 2, brett: 1.2, balken: 1, ziegel: 1, backstein: .8, stein: 1.6, kies: 1.4, pflaster: 1.5, stroh: .8, stoff: .13, gras: 2, rinde: .8, parkett: 1.2, schiefer: .9, tapete: 1.6, hufe: 2 };
const HOEHE: Partial<Record<Muster, (x: number, y: number) => [number, number]>> = {   // x, y von 0 bis 1 -> [Helligkeit, Höhe]
  putz: (x, y) => { const f = wolken(x * 6, y * 6, 6), k = wolke(x * 90, y * 90, 90); return [.86 + f * .16 + k * .05, f * .5 + k * .5]; },
  brett: (x, y) => { const n = 6, b = Math.floor(x * n), u = x * n - b, r = rausch(b * 7 + 3), m = wolken(x * 48, y * 3 + r * 9, 0, 4), fuge = glatt(0, .07, u) * glatt(1, .93, u); return [(.72 + r * .2 + m * .16) * (.45 + .55 * fuge), fuge * .8 + m * .2]; },
  balken: (x, y) => { const m = wolken(x * 3, y * 40, 0, 7); return [.75 + m * .3, m]; },
  ziegel: (x, y) => { const n = 5, m = 8, z = Math.floor(y * m), v = y * m - z, xx = x * n + (z % 2) * .5, b = Math.floor(xx), u = xx - b, r = rausch(((b % n) + n) % n * 5 + z * 17), rund = Math.sqrt(Math.max(0, 1 - (u * 2 - 1) ** 2)), kante = glatt(0, .16, v); return [(.62 + r * .3 + rund * .16) * (.55 + .45 * kante) * (.75 + .25 * glatt(0, .3, rund)), rund * .55 + (1 - v) * .45]; },
  backstein: (x, y) => { const m = 14, z = Math.floor(y * m), v = y * m - z, n = 5, xx = x * n + (z % 2) * .5, b = Math.floor(xx), u = xx - b, r = rausch(((b % n) + n) % n * 3 + z * 31), k = glatt(0, .045, u) * glatt(1, .955, u) * glatt(0, .13, v) * glatt(1, .87, v), w = wolken(x * 20, y * 20, 20); return [k > .5 ? .66 + r * .24 + w * .16 : .98, k * .8 + w * .2]; },
  schiefer: (x, y) => { const n = 7, m = 10, z = Math.floor(y * m), v = y * m - z, xx = x * n + (z % 2) * .5, b = Math.floor(xx), u = xx - b, r = rausch(((b % n) + n) % n * 5 + z * 17), k = glatt(0, .09, u) * glatt(1, .91, u) * glatt(0, .14, v); return [(.7 + r * .3) * (.55 + .45 * k), k * .6 + (1 - v) * .4]; },
  stein: (x, y) => { const m = 7, z = Math.floor(y * m), v = y * m - z, n = 4, xx = x * n + (z % 2) * .5 + rausch(z) * .2, b = Math.floor(xx), u = xx - b, r = rausch(((b % n) + n) % n * 3 + z * 31), k = glatt(0, .07, u) * glatt(1, .93, u) * glatt(0, .1, v) * glatt(1, .9, v), w = wolken(x * 16, y * 16, 16); return [(.74 + r * .18 + w * .16) * (.68 + .32 * k), k * .7 + w * .3]; },
  kies: (x, y) => { let h = 0, l = .74 + wolken(x * 4, y * 4, 4, 5) * .1; for (const [n, r0, s] of [[22, .62, 3], [40, .5, 11]]) { const xx = x * n, yy = y * n, i0 = Math.floor(xx), j0 = Math.floor(yy); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const a = i0 + i, b = j0 + j, k = ((a % n) + n) % n * 7.3 + ((b % n) + n) % n * 61.7 + s; if (rausch(k + 5) > .72) continue; const px = a + .5 + (rausch(k) - .5) * .8, py = b + .5 + (rausch(k + 9) - .5) * .8, r = r0 * (.45 + rausch(k + 2) * .55), d = Math.hypot(xx - px, (yy - py) * (.75 + rausch(k + 4) * .5)) / r; if (d < 1) { const g = Math.sqrt(1 - d * d) * (s > 9 ? .6 : 1); if (g > h) { h = g; l = (.62 + rausch(k + 3) * .4) * (.62 + .38 * glatt(0, .55, g)); } } } } return [l, h]; },
  hufe: (x, y) => { let h = 0; for (let i = 0; i < 15; i++) for (const o of [0, 1]) { const w = rausch(i * 3.1) * 6.283, px = rausch(i * 5.7 + 1) + Math.cos(w) * o * .13 - Math.sin(w) * o * .05, py = rausch(i * 9.3 + 2) + Math.sin(w) * o * .13 + Math.cos(w) * o * .05; let dx = x - px, dy = y - py; dx -= Math.round(dx); dy -= Math.round(dy); const u = (dx * Math.cos(w) + dy * Math.sin(w)) / .033, v = (-dx * Math.sin(w) + dy * Math.cos(w)) / .029, r = Math.hypot(u, v); if (r > 1.5) continue; h = Math.max(h, glatt(1.05, .95, r) * (u < -.45 && Math.abs(v) < .5 ? .3 : r > .6 ? 1 : .45) * (.6 + rausch(i) * .4)); } return [h, h]; },
  pflaster: (x, y) => { const n = 9, xx = x * n, yy = y * n; let d1 = 9, d2 = 9, id = 0; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const a = Math.floor(xx) + i, b = Math.floor(yy) + j, h = ((a % n) + n) % n * 7 + ((b % n) + n) % n * 61, px = a + .5 + (rausch(h) - .5) * .6, py = b + .5 + (rausch(h + 9) - .5) * .6, d = Math.hypot(xx - px, yy - py); if (d < d1) { d2 = d1; d1 = d; id = h; } else if (d < d2) d2 = d; } const k = glatt(.03, .22, d2 - d1); return [(.72 + rausch(id) * .28) * (.55 + .45 * k), k]; },
  stroh: (x, y) => { const a = wolken(x * 60 + y * 9, y * 9, 0, 1), b = wolken(x * 8, y * 60 + x * 11, 0, 2); return [.66 + Math.max(a, b) * .44, Math.max(a, b)]; },
  stoff: (x, y) => { const a = Math.sin(x * 50.27) * .5 + .5, b = Math.sin(y * 50.27) * .5 + .5; return [.86 + (a * b) * .16, a * b]; },
  gras: (x, y) => { const f = wolken(x * 5, y * 5, 5), k = wolke(x * 70, y * 70, 70), h = wolke(x * 140, y * 50, 140, 6); return [.7 + f * .22 + k * h * .3, k * h]; },
  rinde: (x, y) => { const m = wolken(x * 14, y * 4, 0, 8); return [.6 + m * .5, m]; },
  tapete: (x, y) => { const u = (x * 4 + (Math.floor(y * 3) % 2) * .5) % 1 - .5, v = (y * 3) % 1 - .5, r = Math.hypot(u * 1.5, v * 1.05), w = Math.atan2(v, u), b = r < .2 + .13 * Math.abs(Math.cos(w * 3)) && r > .05 || Math.abs(r - .43) < .022; return [b ? .98 : .9, b ? 1 : .6]; },
  parkett: (x, y) => { const n = 6, z = Math.floor(y * n), v = y * n - z, xx = x * 1.5 + rausch(z) * 3, b = Math.floor(xx), u = xx - b, r = rausch(b * 5 + z * 13), m = wolken(x * 5 + r * 7, y * 60, 0, 9), k = glatt(0, .05, v) * glatt(1, .95, v) * glatt(0, .012, u); return [(.76 + r * .2 + m * .14) * (.6 + .4 * k), k * .9 + m * .1]; },
};
const texturen = new Map<string, THREE.Texture>();
function textur(m: Muster, was: 'farbe' | 'relief'): THREE.Texture | null { if (!HOEHE[m]) return null; for (const _ of texturMalen(m)); return texturen.get(m + was)!; }
/** Malt das Muster in Häppchen, damit das Bild dabei nicht stockt. Danach hat textur es fertig. */
function* texturMalen(m: Muster): Generator<void> {
  const f = HOEHE[m]; if (!f || texturen.has(m + 'relief')) return;
  const N = m === 'stoff' ? 64 : 256, h = new Float32Array(N * N), farb = document.createElement('canvas'), rel = document.createElement('canvas'); farb.width = farb.height = rel.width = rel.height = N;
  const g = farb.getContext('2d')!, r = rel.getContext('2d')!, a = g.createImageData(N, N), b = r.createImageData(N, N);
  for (let y = 0; y < N; y++) { if (y % 12 === 11) yield; for (let x = 0; x < N; x++) { const [l, z] = f(x / N, 1 - y / N), i = y * N + x, v = klemm(l, 0, 1) * 255; h[i] = z; a.data[i * 4] = a.data[i * 4 + 1] = a.data[i * 4 + 2] = v; a.data[i * 4 + 3] = 255; } }
  for (let y = 0; y < N; y++) { if (y % 24 === 23) yield; for (let x = 0; x < N; x++) { const q = (i: number, j: number) => h[((j + N) % N) * N + (i + N) % N], dx = (q(x - 1, y) - q(x + 1, y)) * 2.2, dy = (q(x, y + 1) - q(x, y - 1)) * 2.2, l = Math.hypot(dx, dy, 1), i = (y * N + x) * 4; b.data[i] = (dx / l * .5 + .5) * 255; b.data[i + 1] = (dy / l * .5 + .5) * 255; b.data[i + 2] = (1 / l * .5 + .5) * 255; b.data[i + 3] = 255; } }
  yield; g.putImageData(a, 0, 0); r.putImageData(b, 0, 0);
  for (const [k, c] of [['farbe', farb], ['relief', rel]] as [string, HTMLCanvasElement][]) { const q = new THREE.CanvasTexture(c); q.wrapS = q.wrapT = THREE.RepeatWrapping; q.anisotropy = 4; if (k === 'farbe') q.colorSpace = THREE.SRGBColorSpace; texturen.set(m + k, q); }
}
/** Muster für die Bodenstoffe: rot die Helligkeit (linear), grün und blau ihre Neigung längs x und z, 1 = BODEN_G je Kachel. Fern mittelt sich die Neigung von selbst weg.
 *  Aus Bildschirmnachbarn geschätzt (dFdx) gälte sie immer für vier Bildpunkte zugleich und flimmerte beim Reiten. */
const BODEN_G = 64;
function bodenTextur(m: Muster): THREE.Texture {
  const da = texturen.get(m + 'boden'); if (da) return da; const c = textur(m, 'farbe')!.image as HTMLCanvasElement, N = c.width, q = c.getContext('2d')!.getImageData(0, 0, N, N).data, l = new Float32Array(N * N), d = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const v = q[((N - 1 - y) * N + x) * 4] / 255; l[y * N + x] = v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }
  const w = (x: number, y: number) => l[(y & N - 1) * N + (x & N - 1)], g = (v: number) => klemm(v * N / 2 / BODEN_G * .5 + .5, 0, 1) * 255; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const o = (y * N + x) * 4; d[o] = l[y * N + x] * 255 + .5; d[o + 1] = g(w(x + 1, y) - w(x - 1, y)) + .5; d[o + 2] = g(w(x, y + 1) - w(x, y - 1)) + .5; d[o + 3] = 255; }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; texturen.set(m + 'boden', t); return t;
}
/** Neigung aus einer Bodentextur. h: Höhe des Reliefs, k: Kacheln je Einheit. neige kippt die Normale um die Neigung in der Ebene. */
const NEIGE_GLSL = `vec2 neigung(vec4 t,float h,float k){return (t.gb*2.-1.-.0039)*${BODEN_G}.*h*k;}vec3 neige(vec3 n,vec2 g,float m){g*=min(1.,m/max(length(g),1e-5));return normalize(n-(viewMatrix*vec4(g.x,0.,g.y,0.)).xyz);}`;
const stoffe = new Map<string, THREE.Material>();
/** Liegt Schnee, werden alle nach oben zeigenden Flächen weiß; Nässe macht sie dunkel und glänzend. */
const WETTERWERT = { uSchnee: { value: 0 }, uNass: { value: 0 }, uZeit: { value: 0 }, uAlt: { value: 0 } };
/** Gebrauchsspuren: Spritzer am Wandfuß, Laufspuren unter dem Dach, Moos auf den Ziegeln. */
const ALTER_GLSL: Partial<Record<Muster, string>> = (() => { const wand = 'if(uAlt>0.){float wn=texture2D(uWK,vec2(vWP.x+vWP.z,vWP.y)*.33).g,wk=texture2D(uWK,vec2(vWP.x-vWP.z,vWP.y*.35)*.12).r,fu=smoothstep(.62,.0,vWP.y+wn*.35-.1)*step(-.2,vWP.y);diffuseColor.rgb*=1.-uAlt*.42*fu*(1.-abs(vWN.y));diffuseColor.rgb*=mix(vec3(1.),vec3(.86,.84,.78),uAlt*smoothstep(.45,.8,wk)*(1.-abs(vWN.y)));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.1,.13,.05),uAlt*.5*fu*smoothstep(.5,.7,wk+wn*.2));}', dach = 'if(uAlt>0.){vec2 dp=vec2(abs(vWN.x)>abs(vWN.z)?vWP.z:vWP.x,vWP.y*1.35);float wn=texture2D(uWK,dp*.31).g,wk=texture2D(uWK,dp*.07+vWN.xz*.2).r,mo=smoothstep(.72,.95,wk*.7+wn*.5)*smoothstep(.2,.5,vWN.y);diffuseColor.rgb*=.88+.24*wk;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.12,.14,.05)*(.6+.9*wn),uAlt*mo*.5);}'; return { putz: wand, backstein: wand, brett: wand, stein: wand, balken: wand, ziegel: dach, schiefer: dach, stroh: undefined }; })();
function schneeig(m: THREE.Material, art: Muster = 'glatt') {
  m.onBeforeCompile = s => { Object.assign(s.uniforms, WETTERWERT); weltStoff(s, true);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWN;varying vec3 vWP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvec4 wpp=vec4(transformed,1.);vec3 wnn=objectNormal;\n#ifdef USE_INSTANCING\nwpp=instanceMatrix*wpp;wnn=mat3(instanceMatrix)*wnn;\n#endif\nvWP=(modelMatrix*wpp).xyz;vWN=normalize(mat3(modelMatrix)*wnn);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWN;varying vec3 vWP;uniform float uSchnee,uNass,uAlt;').replace('#include <map_fragment>', '#include <map_fragment>\nfloat lag=0.;').replace('#include <color_fragment>', '#include <color_fragment>\n' + (ALTER_GLSL[art] || '') + 'lag=uSchnee*smoothstep(.22,.5,vWN.y+.07*sin(vWP.x*5.+vWP.z*3.)*sin(vWP.z*6.-vWP.x*2.+vWP.y*4.));diffuseColor.rgb=mix(diffuseColor.rgb*(1.-uNass*.28*max(0.,vWN.y)),vec3(.9,.93,.97),lag);').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor*(1.-uNass*.5*max(0.,vWN.y)),.9,lag);'); };
  m.customProgramCacheKey = () => 'schnee' + (ALTER_GLSL[art] ? ['ziegel', 'schiefer'].includes(art) ? 'd' : 'w' : '');
}
/** Leuchtet nachts: Fenster und Lampen. */
const FENSTERLICHT = { value: 0 };
function stoff(m: Muster): THREE.Material {
  let q = stoffe.get(m); if (q) return q;
  if (m === 'glas') { const s = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .12, metalness: .1, emissive: '#ffb648', emissiveIntensity: 0 }); s.onBeforeRender = () => { s.emissiveIntensity = FENSTERLICHT.value; }; q = s; }
  else if (m === 'licht') { const s = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .4, emissive: '#ffd27a', emissiveIntensity: .1 }); s.onBeforeRender = () => { s.emissiveIntensity = .15 + FENSTERLICHT.value * 2.2; }; q = s; }
  else if (m === 'metall') q = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .32, metalness: .75 });
  else if (m === 'wasser') q = wasserStoff('teich');
  else if (m === 'ranke') q = blattStoff('ranke');
  else q = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: m === 'glatt' ? .62 : m === 'parkett' ? .42 : .88, map: textur(m, 'farbe'), normalMap: textur(m, 'relief'), side: m === 'stoff' ? THREE.DoubleSide : THREE.FrontSide });
  if (m !== 'licht' && m !== 'wasser' && m !== 'ranke') schneeig(q, m); q.name = m; stoffe.set(m, q); return q;
}

// ---------------------------------------------------------------- Form: sammelt Flächen je Material und macht daraus wenige große Netze

/** Feinheit runder und kleiner Teile: 2 voll, 1 sparsam, 0 grob. */
let FEIN = 2;
const eck = (n: number, min = 3) => Math.max(min, Math.round(n * [.5, .74, 1][FEIN]));
/** Für den Schatten reicht ein Teil der Geometrie: alle Punkte im Bild, start und zahl nur im Schattenbild. */
function schattenTeil(o: THREE.Mesh, alle: number, start: number, zahl: number): void { o.geometry.userData.schatten = [alle, start, zahl]; o.geometry.setDrawRange(0, alle); schattenAn(o); }
/** Weicher dunkler Fleck unter Figuren, die keinen eigenen Schatten werfen. */
let fleckStoff: THREE.MeshBasicMaterial | null = null;
function schattenFleck(b: number, t: number): THREE.Mesh {
  if (!fleckStoff) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!, v = g.createRadialGradient(32, 32, 2, 32, 32, 32); v.addColorStop(0, 'rgba(0,0,0,.55)'); v.addColorStop(.55, 'rgba(0,0,0,.3)'); v.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = v; g.fillRect(0, 0, 64, 64); fleckStoff = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, fog: false }); }
  const g = new THREE.PlaneGeometry(b, t); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, fleckStoff); m.position.y = .03; m.visible = false; return m;
}
function schattenAn(o: THREE.Mesh): void { o.onBeforeShadow = () => { const q = o.geometry.userData.schatten; if (q) o.geometry.setDrawRange(q[1], q[2]); }; o.onAfterShadow = () => { const q = o.geometry.userData.schatten; if (q) o.geometry.setDrawRange(0, q[0]); }; }
interface Lage { p: number[]; n: number[]; u: number[]; c: number[] }
class Form {
  lagen = new Map<Muster, Lage>(); m = new THREE.Matrix4(); lichter: Lampe[] = []; kamine: V3[] = [];
  /** Merkt sich die Öffnung eines Kamins für den Rauch. */
  kamin(x: number, y: number, z: number) { const e = this.e.set(x, y, z).applyMatrix4(this.m); this.kamine.push([e.x, e.y, e.z]); return this; }
  /** Merkt sich eine Lampe, damit sie nachts ihre Umgebung beleuchtet. */
  leuchte(x: number, y: number, z: number, s = 1) { const e = this.e.set(x, y, z).applyMatrix4(this.m); this.lichter.push({ x: e.x, y: e.y, z: e.z, s }); return this; } private stapel: THREE.Matrix4[] = []; private e = new THREE.Vector3(); private nm = new THREE.Matrix3();
  /** Arbeitet in einem verschobenen, um y gedrehten und skalierten Raum. */
  in(x: number, y: number, z: number, dreh: number, tu: () => void, groesse = 1, neig: V3 = [0, 0, 0]) {
    this.stapel.push(this.m.clone()); this.m.multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(neig[0], dreh, neig[2], 'YXZ')), new THREE.Vector3(groesse, groesse, groesse))); tu(); this.m.copy(this.stapel.pop()!); return this;
  }
  lage(m: Muster): Lage { let l = this.lagen.get(m); if (!l) { l = { p: [], n: [], u: [], c: [] }; this.lagen.set(m, l); } return l; }
  private punkt(l: Lage, p: V3, n: V3, u: number, v: number, f: V3, d: number) {
    const e = this.e; e.set(...p).applyMatrix4(this.m); l.p.push(e.x, e.y, e.z); e.set(...n).applyMatrix3(this.nm).normalize(); l.n.push(e.x, e.y, e.z); l.u.push(u, v); l.c.push(f[0] * d, f[1] * d, f[2] * d);
  }
  /** Viereck gegen den Uhrzeigersinn. uv in Einheiten, schatten dunkelt je Ecke ab. */
  viereck(m: Muster, farbe: string, a: V3, b: V3, c: V3, d: V3, uv: number[] | null = null, schatten: number[] = [1, 1, 1, 1], nr: V3[] | null = null) {
    this.nm.getNormalMatrix(this.m); const l = this.lage(m), f = farbe3(farbe), k = 1 / (KACHEL[m] || 1), x1 = b[0] - a[0], y1 = b[1] - a[1], z1 = b[2] - a[2], x2 = d[0] - a[0], y2 = d[1] - a[1], z2 = d[2] - a[2];
    let n: V3 = [y1 * z2 - z1 * y2, z1 * x2 - x1 * z2, x1 * y2 - y1 * x2]; const q = Math.hypot(...n); if (q < 1e-9) { const u = c[0] - b[0], v = c[1] - b[1], w = c[2] - b[2]; n = [y1 * w - z1 * v, z1 * u - x1 * w, x1 * v - y1 * u]; }
    const br = Math.hypot(x1, y1, z1), ho = Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]), t = uv || [0, 0, br, 0, br, ho, 0, ho], e = [a, b, c, d]; for (const i of [0, 1, 2, 0, 2, 3]) this.punkt(l, e[i], nr ? nr[i] : n, t[i * 2] * k, t[i * 2 + 1] * k, f, schatten[i]); return this;
  }
  dreieck(m: Muster, farbe: string, a: V3, b: V3, c: V3, uv: number[] | null = null) { return this.viereck(m, farbe, a, b, c, c, uv); }
  /** Quader ab der Ecke (x, y, z). Wände werden nach unten hin dunkler. */
  kasten(m: Muster, farbe: string, x: number, y: number, z: number, w: number, h: number, d: number, ao = .16, seiten = 'nswoOU') {
    const X = x + w, Y = y + h, Z = z + d, u = 1 - ao, s = [u, u, 1, 1]; if (m === 'licht') this.leuchte(x + w / 2, y + h / 2, z + d / 2);
    if (seiten.includes('s')) this.viereck(m, farbe, [x, y, Z], [X, y, Z], [X, Y, Z], [x, Y, Z], [x, y, X, y, X, Y, x, Y], s); if (seiten.includes('n')) this.viereck(m, farbe, [X, y, z], [x, y, z], [x, Y, z], [X, Y, z], [x, y, X, y, X, Y, x, Y], s);
    if (seiten.includes('o')) this.viereck(m, farbe, [X, y, Z], [X, y, z], [X, Y, z], [X, Y, Z], [z, y, Z, y, Z, Y, z, Y], s); if (seiten.includes('w')) this.viereck(m, farbe, [x, y, z], [x, y, Z], [x, Y, Z], [x, Y, z], [z, y, Z, y, Z, Y, z, Y], s);
    if (seiten.includes('O')) this.viereck(m, farbe, [x, Y, Z], [X, Y, Z], [X, Y, z], [x, Y, z], [x, Z, X, Z, X, z, x, z]); if (seiten.includes('U')) this.viereck(m, farbe, [x, y, z], [X, y, z], [X, y, Z], [x, y, Z], null, [.6, .6, .6, .6]); return this;
  }
  /** Quader mit Mitte unten bei (x, y, z), frei gedreht. */
  block(m: Muster, farbe: string, x: number, y: number, z: number, w: number, h: number, d: number, dreh = 0, ao = .16) { return this.in(x, y, z, dreh, () => this.kasten(m, farbe, -w / 2, 0, -d / 2, w, h, d, ao)); }
  /** Drehkörper aus Profilpunkten [Radius, Höhe] von unten nach oben. */
  dreh(m: Muster, farbe: string, x: number, y: number, z: number, profil: [number, number][], seg = 14, ao = 0) { if (seg > 5) seg = eck(seg, 5); if (m === 'licht') this.leuchte(x, y + .05, z);
    for (let i = 0; i < profil.length - 1; i++) { const [r1, y1] = profil[i], [r2, y2] = profil[i + 1], l = Math.hypot(r2 - r1, y2 - y1) || 1, ny = (r1 - r2) / l, nr = (y2 - y1) / l;
      for (let k = 0; k < seg; k++) { const a = k / seg * Math.PI * 2, b = (k + 1) / seg * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), R = Math.max(r1, r2), na: V3 = [ca * nr, ny, sa * nr], nb: V3 = [cb * nr, ny, sb * nr], s1 = 1 - ao * (1 - i / profil.length), s2 = 1 - ao * (1 - (i + 1) / profil.length);
        this.viereck(m, farbe, [x + cb * r1, y + y1, z + sb * r1], [x + ca * r1, y + y1, z + sa * r1], [x + ca * r2, y + y2, z + sa * r2], [x + cb * r2, y + y2, z + sb * r2], [b * R, y1, a * R, y1, a * R, y2, b * R, y2], [s1, s1, s2, s2], [nb, na, na, nb]); } } return this;
  }
  kugel(m: Muster, farbe: string, x: number, y: number, z: number, r: number, ry = r, seg = 12, rz = r) { seg = eck(seg, r < .06 ? 4 : 5); if (m === 'licht') this.leuchte(x, y, z);
    const n = Math.max(FEIN < 2 ? 3 : 5, Math.round(seg * .6)), q = (i: number, k: number): V3 => { const t = -Math.PI / 2 + i / n * Math.PI, a = k / seg * Math.PI * 2; return [Math.cos(t) * Math.cos(a), Math.sin(t), Math.cos(t) * Math.sin(a)]; }, w = (v: V3): V3 => [x + v[0] * r, y + v[1] * ry, z + v[2] * rz], nn = (v: V3): V3 => [v[0] / r, v[1] / ry, v[2] / rz];
    for (let i = 0; i < n; i++) for (let k = 0; k < seg; k++) { const a = q(i, k + 1), b = q(i, k), c = q(i + 1, k), d = q(i + 1, k + 1); this.viereck(m, farbe, w(a), w(b), w(c), w(d), [k * r, i * r, k * r + r, i * r, k * r + r, i * r + r, k * r, i * r + r], [1, 1, 1, 1], [nn(a), nn(b), nn(c), nn(d)]); } return this;
  }
  /** Rundes Rohr entlang von Punkten, Radius je Punkt oder fest. */
  rohr(m: Muster, farbe: string, pkt: V3[], r: number | number[], seg = 7) { seg = eck(seg);
    const P3 = pkt.map(p => new THREE.Vector3(...p)), oben = new THREE.Vector3(0, 1, 0); let alt: [V3, V3][] | null = null, laenge = 0;
    P3.forEach((p, i) => { const t = new THREE.Vector3().subVectors(P3[Math.min(i + 1, P3.length - 1)], P3[Math.max(0, i - 1)]).normalize(), s = new THREE.Vector3().crossVectors(t, Math.abs(t.y) > .98 ? new THREE.Vector3(1, 0, 0) : oben).normalize(), o = new THREE.Vector3().crossVectors(s, t), rad = typeof r === 'number' ? r : r[i], ring: [V3, V3][] = [], l0 = laenge; if (i) laenge += p.distanceTo(P3[i - 1]);
      for (let k = 0; k <= seg; k++) { const a = k / seg * Math.PI * 2, n: V3 = [s.x * Math.cos(a) + o.x * Math.sin(a), s.y * Math.cos(a) + o.y * Math.sin(a), s.z * Math.cos(a) + o.z * Math.sin(a)]; ring.push([[p.x + n[0] * rad, p.y + n[1] * rad, p.z + n[2] * rad], n]); }
      if (alt) for (let k = 0; k < seg; k++) this.viereck(m, farbe, alt[k + 1][0], alt[k][0], ring[k][0], ring[k + 1][0], [(k + 1) * rad, l0, k * rad, l0, k * rad, laenge, (k + 1) * rad, laenge], [1, 1, 1, 1], [alt[k + 1][1], alt[k][1], ring[k][1], ring[k + 1][1]]); alt = ring; }); return this;
  }
  /** Gerader Rundstab. Dicke Stäbe bekommen helle Schnittflächen. */
  stab(m: Muster, farbe: string, a: V3, b: V3, r: number, seg = 7) {
    this.rohr(m, farbe, [a, b], r, seg); if (r < (FEIN ? .025 : .06)) return this; seg = eck(seg); const t = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)).normalize(), s = new THREE.Vector3().crossVectors(t, Math.abs(t.y) > .98 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0)).normalize(), o = new THREE.Vector3().crossVectors(s, t), holz = m === 'rinde', ring = (p: V3, k: number): V3 => { const w = k / seg * Math.PI * 2, c = Math.cos(w) * r, d = Math.sin(w) * r; return [p[0] + s.x * c + o.x * d, p[1] + s.y * c + o.y * d, p[2] + s.z * c + o.z * d]; };
    for (let k = 0; k < seg; k++) { this.dreieck(holz ? 'glatt' : m, holz ? '#d0a878' : farbe, a, ring(a, k), ring(a, k + 1)); this.dreieck(holz ? 'glatt' : m, holz ? '#d0a878' : farbe, b, ring(b, k + 1), ring(b, k)); } return this;
  }
  /** Balken mit eckigem Querschnitt zwischen zwei Punkten. */
  latte(m: Muster, farbe: string, a: V3, b: V3, bh: number, bd = bh) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), t = new THREE.Vector3().subVectors(B, A), l = t.length(); t.normalize(); const s = new THREE.Vector3().crossVectors(t, Math.abs(t.y) > .98 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0)).normalize(), o = new THREE.Vector3().crossVectors(s, t), alt = this.m; this.m = alt.clone().multiply(new THREE.Matrix4().makeBasis(t, o, s).setPosition(A)); this.kasten(m, farbe, 0, -bh / 2, -bd / 2, l, bh, bd, 0); this.m = alt; return this;
  }
  /** Fertige Netze je Muster. Flächen ohne Inhalt fallen weg, kleine Teile stehen hinten und werfen keinen Schatten. */
  netze(schatten = true): THREE.Mesh[] {
    const klein = [.4, .13, .07][FEIN], weg = FEIN ? 0 : .05;
    return [...this.lagen].map(([m, l]) => {
      const p = l.p, gross: number[] = [], rest: number[] = []; for (let i = 0; i < p.length; i += 9) { const ax = p[i + 3] - p[i], ay = p[i + 4] - p[i + 1], az = p[i + 5] - p[i + 2], bx = p[i + 6] - p[i], by = p[i + 7] - p[i + 1], bz = p[i + 8] - p[i + 2]; if (Math.hypot(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx) < 1e-7) continue; const k = Math.max(Math.hypot(ax, ay, az), Math.hypot(bx, by, bz), Math.hypot(ax - bx, ay - by, az - bz)); if (k > weg) (k > klein ? gross : rest).push(i / 3); }
      const folge = gross.concat(rest), feld = (q: number[], k: number) => { const f = new Float32Array(folge.length * 3 * k); folge.forEach((v, n) => { for (let c = 0; c < 3 * k; c++) f[n * 3 * k + c] = q[v * k + c]; }); return new THREE.BufferAttribute(f, k); };
      const g = new THREE.BufferGeometry(); g.setAttribute('position', feld(p, 3)); g.setAttribute('normal', feld(l.n, 3)); g.setAttribute('uv', feld(l.u, 2)); g.setAttribute('color', feld(l.c, 3)); const k = new THREE.Mesh(g, stoff(m)); k.receiveShadow = true; k.castShadow = schatten && m !== 'wasser' && gross.length > 0; if (k.castShadow) schattenTeil(k, folge.length * 3, 0, gross.length * 3); return k;
    });
  }
  gruppe(schatten = true): THREE.Group { const g = new THREE.Group(); g.userData.lichter = this.lichter; g.userData.kamine = this.kamine; const n = this.netze(schatten); if (n.length) g.add(...n); return g; }
}
const leere = (g: THREE.Object3D) => { g.traverse(o => { if (o instanceof THREE.Mesh && !(o as unknown as { teilt?: boolean }).teilt) o.geometry.dispose(); }); g.clear(); };

// ---------------------------------------------------------------- Weiche Körper: verschmolzene Kegel, daraus ein glattes Netz mit Knochengewichten

interface Kegel { a: V3; b: V3; ra: number; rb: number; k: number; bein: number; zone: number; flach: number }
/** Kegel mit runden Enden. flach staucht seitlich, k ist die Weichheit des Übergangs. */
const kegelTeil = (a: V3, ra: number, b: V3, rb: number, k: number, bein: number, zone: number, flach = 1): Kegel => ({ a, b, ra, rb, k, bein, zone, flach });
const spiegelTeil = (t: Kegel, bein = t.bein): Kegel => ({ ...t, a: [t.a[0], t.a[1], -t.a[2]], b: [t.b[0], t.b[1], -t.b[2]], bein });
function abstandTeil(t: Kegel, x: number, y: number, z: number): number {
  const mz = (t.a[2] + t.b[2]) / 2; if (t.flach !== 1) z = mz + (z - mz) / t.flach;
  const bx = t.b[0] - t.a[0], by = t.b[1] - t.a[1], bz = t.b[2] - t.a[2], px = x - t.a[0], py = y - t.a[1], pz = z - t.a[2], l2 = bx * bx + by * by + bz * bz;
  let d: number; if (l2 < 1e-8) d = Math.sqrt(px * px + py * py + pz * pz) - t.ra; else { const h = klemm((px * bx + py * by + pz * bz) / l2, 0, 1), dx = px - bx * h, dy = py - by * h, dz = pz - bz * h; d = Math.sqrt(dx * dx + dy * dy + dz * dz) - (t.ra + (t.rb - t.ra) * h); }
  return t.flach < 1 ? d * (.5 + t.flach * .5) : d;
}
class Koerper {
  constructor(public teile: Kegel[]) { }
  d(x: number, y: number, z: number): number { let d = 9; for (const t of this.teile) { const e = abstandTeil(t, x, y, z), k = t.k, h = Math.max(0, k - Math.abs(d - e)); d = Math.min(d, e) - h * h / (4 * k); } return d; }
  n(x: number, y: number, z: number, e = .004): V3 { const a = this.d(x + e, y, z) - this.d(x - e, y, z), b = this.d(x, y + e, z) - this.d(x, y - e, z), c = this.d(x, y, z + e) - this.d(x, y, z - e), l = Math.hypot(a, b, c) || 1; return [a / l, b / l, c / l]; }
  /** Schiebt einen Punkt auf die Oberfläche, plus Abstand. */
  auf(p: V3, plus = 0): V3 { let [x, y, z] = p; for (let i = 0; i < 6; i++) { const d = this.d(x, y, z) - plus, n = this.n(x, y, z); x -= n[0] * d; y -= n[1] * d; z -= n[2] * d; } return [x, y, z]; }
  gewicht(x: number, y: number, z: number, s = 28): [number, number][] { const m = new Map<number, number>(); let k = 9; for (const t of this.teile) { const d = abstandTeil(t, x, y, z); if (d < (m.get(t.bein) ?? 9)) m.set(t.bein, d); if (d < k) k = d; } const w = [...m].map(([b, d]) => [b, Math.exp(-(d - k) * s)] as [number, number]).sort((a, b) => b[1] - a[1]).slice(0, 4), q = w.reduce((a, b) => a + b[1], 0); return w.map(([b, v]) => [b, v / q]); }
  zone(x: number, y: number, z: number): number { let k = 9, r = 0; for (const t of this.teile) { const d = abstandTeil(t, x, y, z); if (d < k) { k = d; r = t.zone; } } return r; }
  /** Netz aus einem Raster der Weite w. */
  netz(w: number, min: V3, max: V3): { p: number[]; n: number[]; i: number[] } {
    const N = [0, 1, 2].map(i => Math.ceil((max[i] - min[i]) / w) + 1), [nx, ny, nz] = N, v = new Float32Array(nx * ny * nz).fill(1), id = (i: number, j: number, k: number) => (k * ny + j) * nx + i, G = 4;
    for (let k = 0; k < nz; k += G) for (let j = 0; j < ny; j += G) for (let i = 0; i < nx; i += G) { const h = G * w / 2, m = this.d(min[0] + i * w + h, min[1] + j * w + h, min[2] + k * w + h); if (Math.abs(m) > h * 1.9 + .05) { if (m < 0) for (let c = k; c < Math.min(nz, k + G); c++) for (let b = j; b < Math.min(ny, j + G); b++) for (let a = i; a < Math.min(nx, i + G); a++) v[id(a, b, c)] = -1; continue; } for (let c = k; c < Math.min(nz, k + G); c++) for (let b = j; b < Math.min(ny, j + G); b++) for (let a = i; a < Math.min(nx, i + G); a++) v[id(a, b, c)] = this.d(min[0] + a * w, min[1] + b * w, min[2] + c * w); }
    const p: number[] = [], n: number[] = [], idx: number[] = [], nr = new Int32Array(nx * ny * nz).fill(-1);
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { let sx = 0, sy = 0, sz = 0, c = 0; const e = (a: number[], b: number[]) => { const va = v[id(i + a[0], j + a[1], k + a[2])], vb = v[id(i + b[0], j + b[1], k + b[2])]; if (va < 0 === vb < 0) return; const t = va / (va - vb); sx += a[0] + (b[0] - a[0]) * t; sy += a[1] + (b[1] - a[1]) * t; sz += a[2] + (b[2] - a[2]) * t; c++; };
      const s = v[id(i, j, k)] < 0; let gleich = true; for (let q = 1; q < 8 && gleich; q++) if (v[id(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))] < 0 !== s) gleich = false; if (gleich) continue;
      for (const a of [0, 1]) for (const b of [0, 1]) { e([0, a, b], [1, a, b]); e([a, 0, b], [a, 1, b]); e([a, b, 0], [a, b, 1]); }
      let q: V3 = [min[0] + (i + sx / c) * w, min[1] + (j + sy / c) * w, min[2] + (k + sz / c) * w]; for (let r = 0; r < 2; r++) { const d = this.d(...q), m = this.n(...q); q = [q[0] - m[0] * d * .9, q[1] - m[1] * d * .9, q[2] - m[2] * d * .9]; } nr[id(i, j, k)] = p.length / 3; p.push(...q); n.push(...this.n(...q, w * .35)); }
    const flaeche4 = (a: number, b: number, c: number, d: number, um: boolean) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (um) idx.push(a, c, b, a, d, c); else idx.push(a, b, c, a, c, d); };
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const s = v[id(i, j, k)] < 0; if (s !== v[id(i + 1, j, k)] < 0) flaeche4(nr[id(i, j - 1, k - 1)], nr[id(i, j, k - 1)], nr[id(i, j, k)], nr[id(i, j - 1, k)], !s); if (s !== v[id(i, j + 1, k)] < 0) flaeche4(nr[id(i - 1, j, k - 1)], nr[id(i - 1, j, k)], nr[id(i, j, k)], nr[id(i, j, k - 1)], !s); if (s !== v[id(i, j, k + 1)] < 0) flaeche4(nr[id(i - 1, j - 1, k)], nr[id(i, j - 1, k)], nr[id(i, j, k)], nr[id(i - 1, j, k)], !s); }
    return { p, n, i: idx };
  }
}
