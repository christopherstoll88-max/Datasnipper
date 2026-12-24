// Parcours reiten und bauen: der Ritt mit Absprung, die durchsichtige Mitreiterin, das Bild der Hindernisse und die Bauansicht. Regeln und Wertung stehen in 1l-parcours.ts.

interface LaufEreignis { art: 'start' | 'ziel' | 'frei' | 'abwurf' | 'verweigert' | 'verritten'; n: number; warum?: 'langsam' | 'schraeg' | 'schnell' | 'frueh' | 'spaet' | 'anders' }
/** Stelle vor der Startlinie, von der aus man anreitet. */
const startPlatz = (p: Parcours, weit = 3.4): [number, number, number] => { const d = drehVon(p.start[2]); return [p.start[0] - Math.cos(d) * weit, p.start[1] + Math.sin(d) * weit, d]; };
/** Ein Ritt durch einen Parcours. Führt das Pferd nicht selbst, sondern sieht dem Ritt zu, lässt abspringen und schreibt mit. */
class ParcoursLauf {
  spur!: SpurSchreiber; pruefer!: LaufPruefer; ereignisse: LaufEreignis[] = []; verweigert = 0; /** Güte des letzten Absprungs, 1 = genau richtig */ treffer = 0; private ab: number[] = []; private war = -1; private weit: number | null = null; private wert: { tempo: number; springen: number };
  constructor(public p: Parcours, public r: Ritt) { this.wert = { tempo: r.p.wert.tempo, springen: r.p.wert.springen }; r.leit = () => this.hilfe(); r.wendig = 1.35; this.neu(); }
  get n() { return this.pruefer.n; } get laeuft() { return this.pruefer.start >= 0 && !this.pruefer.fertig && !this.pruefer.grund; } get zeit() { return this.pruefer.zeit; } get vorbei() { return this.pruefer.fertig || !!this.pruefer.grund; }
  get fehler() { return this.pruefer.urteile.filter(u => u === 'abwurf').length; }
  private neu() { this.ab = []; this.spur = new SpurSchreiber(this.r.x, this.r.z, (x, z) => this.punkt(x, z)); this.pruefer = new LaufPruefer(this.p, this.wert, [this.spur.spur.x0, this.spur.spur.z0]); this.koerper(); }
  /** Beendet den Ritt und gibt das Pferd wieder frei. */
  ende() { this.r.leit = null; this.r.wendig = 1; this.r.raster.mit = null; }
  private punkt(x: number, z: number) {
    const P = this.pruefer, n = P.n, was = P.dazu(x, z, this.spur.spur.ab); if (P.grund) { this.ereignisse.push({ art: 'verritten', n }); this.koerper(); return; } if (!was) return; if (was === 'start' || was === 'ziel') { this.ereignisse.push({ art: was, n }); if (was === 'ziel') this.ende(); return; }
    const q = this.p.h[n], I = sprungInfo(q), gut = absprungGut(this.r.v), d = (this.weit ?? 0) - gut; this.treffer = this.weit === null ? 0 : klemm(1 - Math.abs(d) / absprungSpiel(this.wert.springen, sprungHoehe(q)), 0, 1); this.ereignisse.push({ art: was as 'frei', n, warum: was === 'abwurf' ? this.r.v > I.v[1] * 1.1 ? 'schnell' : this.r.v < I.v[0] * .9 ? 'langsam' : d > 0 ? 'frueh' : 'spaet' : undefined }); this.weit = null;
  }
  /** Alles außer dem nächsten Hindernis ist fest. Was gerade übersprungen wurde, wird erst fest, wenn das Pferd weg ist. */
  private koerper() { this.war = this.n; const nah = (q: Sprung) => Math.hypot(q.x - this.r.x, q.z - this.r.z) < 2.6; this.r.raster.mit = new Klotzraster([...sprungKloetze(this.p), ...this.p.h.filter((q, i) => i !== this.n && !nah(q) && sprungInfo(q).id !== 'wasser').map(q => { const I = sprungInfo(q); return { x: q.x, z: q.z, r: 0, b: I.t + .1, t: I.b, dreh: drehVon(q.d) }; })]); this.offen = this.p.h.some((q, i) => i !== this.n && nah(q)); }
  private offen = false;
  /** Lage zum nächsten Hindernis: Abstand zur Vorderkante, Abstand zur Mitte, Winkel zur geraden Linie. */
  lage(): { q: Sprung; I: SprungInfo; vorn: number; quer: number; schief: number } | null { const q = this.p.h[this.n]; if (!q) return null; const I = sprungInfo(q), d = drehVon(q.d), [a, s] = zuLinie(this.r.x, this.r.z, q.x, q.z, d); return { q, I, vorn: -a - I.t / 2, quer: s, schief: winkel(this.r.blick - d) }; }
  /** Der Absprungknopf. */
  spring() { const l = this.lage(), r = this.r; if (r.sprung || r.zurueck > 0) return; if (l && this.laeuft && l.I.id !== 'wasser' && Math.abs(l.quer) < l.I.b / 2 + .2 && Math.abs(l.schief) < .95 && l.vorn > -.1 && l.vorn < absprungGut(r.v) + 1.7 && r.v >= l.I.v[0] * .62) this.hinueber(l); else r.huepfe(); }
  private hinueber(l: NonNullable<ReturnType<ParcoursLauf['lage']>>) { const v = Math.max(this.r.v, 1); this.weit = l.vorn; this.r.springe(sprungHoehe(l.q) * 1.05 + .17, klemm((Math.max(0, l.vorn) + l.I.t + .55) / v, .38, 1.2)); this.r.blick = winkel(this.r.blick - klemm(l.schief, -.12, .12)); this.spur.absprung(); }
  /** Hält auf die Mitte des nächsten Hindernisses zu, sobald es ungefähr davor liegt und niemand lenkt. */
  private hilfe(): number { const l = this.lage(), r = this.r; if (!l || l.vorn < .2 || l.vorn > 6 || Math.abs(l.schief) > .7 || Math.abs(l.quer) > 1.6) return 0; const soll = drehVon(l.q.d) + klemm(Math.atan2(l.quer, Math.max(1.2, l.vorn)), -.5, .5); return klemm(-winkel(soll - r.blick) * 2, -.6, .6); }
  /** Vor dem Schritt des Pferds: springt von selbst, wenn niemand drückt, oder verweigert. */
  vor(): void {
    const r = this.r, l = this.lage(); if (this.war !== this.n || this.offen) this.koerper(); if (!l || r.sprung || r.zurueck > 0 || l.I.id === 'wasser' || !this.laeuft && this.pruefer.start < 0 && l.vorn > .5) return; const drin = Math.abs(l.quer) < l.I.b / 2 + .1; if (!drin || l.vorn > 2.4 || l.vorn < -l.I.t - .4) return;
    if (Math.abs(l.schief) > 1.571) { return; } const h = sprungHoehe(l.q), fehl = Math.max(0, .44 - this.wert.springen * .003 + (h - .24) * .9), selbst = Math.max(.34, absprungGut(r.v) - fehl), geht = r.v >= l.I.v[0] * .62 && Math.abs(l.schief) <= .95;
    if (geht && l.vorn <= selbst && l.vorn > -.1) this.hinueber(l); else if (!geht && l.vorn <= .5 && r.v > .05 && l.vorn > -.2) { r.verweigere(); this.verweigert++; this.ereignisse.push({ art: 'verweigert', n: this.n, warum: Math.abs(l.schief) > .95 ? 'schraeg' : 'langsam' }); }
  }
  /** Nach dem Schritt: schreibt mit. Vor der Startlinie fängt die Mitschrift alle vier Sekunden neu an. */
  nach(dt: number, ax: number, az: number): void { if (this.vorbei) return; this.spur.schritt(dt, ax, az, this.r.x, this.r.z); if (this.pruefer.start < 0 && this.spur.dauer > 4) { const p = this.pruefer; this.neu(); void p; } }
}

// ---------------------------------------------------------------- Mitreiterin

let GEIST_STOFF: THREE.MeshStandardMaterial | null = null;
/** Durchsichtiger Stoff: an den Rändern hell, in der Mitte fast klar. */
const geistStoff = (): THREE.MeshStandardMaterial => { if (GEIST_STOFF) return GEIST_STOFF; const m = GEIST_STOFF = new THREE.MeshStandardMaterial({ color: '#e8f4ff', emissive: '#8fc6ec', emissiveIntensity: .55, transparent: true, opacity: .8, roughness: 1 }); m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n float rand = 1.0 - abs(dot(normalize(vViewPosition), normal)); gl_FragColor.a *= mix(.2, 1.0, smoothstep(.15, .95, rand));'); }; return m; };
/** Reitet eine Aufzeichnung nach, vom Überqueren der Startlinie an. */
class Geist {
  private paar: Reitpaar; private l: Ort[]; private luft: [number, number][] = []; x = 0; z = 0; y = 0; phase = 0; private blick = 0; dauer: number;
  constructor(private sz: THREE.Scene, public name: string, p: Parcours, spur: Spur, private w: Wertung, pferd: PferdBild, mensch: MenschBild) {
    this.l = spurPunkte(spur) || [[0, 0], [0, 0]]; this.dauer = w.zeit; this.paar = new Reitpaar(sz, pferd, mensch, 0 as Detail); const s = geistStoff(); this.paar.f.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) { m.material = s; m.castShadow = m.receiveShadow = false; m.renderOrder = 3; } });
    for (const a of spur.ab) { const i = Math.min(this.l.length - 1, Math.floor(a)), [x, z] = this.l[i]; let q: Sprung | null = null, d = 4; for (const h of p.h) { const [u] = zuLinie(x, z, h.x, h.z, drehVon(h.d)), e = Math.hypot(h.x - x, h.z - z); if (u < 0 && e < d) { d = e; q = h; } } const v = this.tempo(a); this.luft.push([a, q ? klemm((d + sprungInfo(q).t / 2 + .55) / Math.max(1, v), .38, 1.2) * SPUR_TAKT : 4]); }
  }
  private bei(k: number): Ort { const i = klemm(Math.floor(k), 0, this.l.length - 2), t = klemm(k - i, 0, 1), a = this.l[i], b = this.l[i + 1]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }
  private tempo(k: number): number { const a = this.bei(k - 1), b = this.bei(k + 1); return Math.hypot(b[0] - a[0], b[1] - a[1]) * SPUR_TAKT / 2; }
  /** t: Sekunden seit dem eigenen Start. Vor dem Start wartet sie an der Linie. */
  stelle(t: number, zeit: number, dt: number) {
    const k = Math.min(this.w.von + Math.max(0, t) * SPUR_TAKT, this.l.length - 1), a = this.bei(k - 1.5), b = this.bei(k + 1.5), v = t > 0 && k < this.l.length - 1.01 ? this.tempo(k) : 0; [this.x, this.z] = this.bei(k); if (Math.hypot(b[0] - a[0], b[1] - a[1]) > .03) this.blick = Math.atan2(-(b[1] - a[1]), b[0] - a[0]); this.phase += dt * gangTakt(v); const s = this.luft.find(([q, d]) => k >= q && k < q + d), st = s ? (k - s[0]) / s[1] : undefined; this.y = reitHoehe(this.x, this.z);
    this.paar.stelle({ x: this.x, y: this.y + (st === undefined ? 0 : 1.6 * st * (1 - st)), z: this.z, blick: this.blick, gang: st === undefined ? GANG_BILD[gangVon(v)] : 'sprung', phase: this.phase, sprungT: st }, zeit, dt);
  }
  zeige(an: boolean) { this.paar.zeige(an); }
  weg() { this.paar.weg(); }
}

// ---------------------------------------------------------------- Bild des Parcours

interface SprungBild { q: string; g: THREE.Group; st: { netz: THREE.Object3D; ab: number }[]; t: number; faellt: boolean }
/** Hindernisse, Start, Ziel und Nummern in der Landschaft. Baut nur neu, was sich geändert hat. */
class ParcoursBild {
  gruppe = new THREE.Group(); private l: (SprungBild | null)[] = []; private tore: { k: string; g: THREE.Group }[] = []; private zone: THREE.Mesh; private pfeil: THREE.Mesh;
  constructor(private sz: THREE.Scene, private jz: number) {
    sz.add(this.gruppe); const z = new THREE.PlaneGeometry(1, 1, 6, 4); z.rotateX(-Math.PI / 2); this.zone = new THREE.Mesh(z, new THREE.MeshBasicMaterial({ map: zonenBild(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); this.zone.renderOrder = 2; this.zone.visible = false; this.zone.frustumCulled = false; sz.add(this.zone);
    const s = new THREE.Shape([[0, -.24], [.26, .1], [.1, .1], [.1, .3], [-.1, .3], [-.1, .1], [-.26, .1]].map(([x, y]) => new THREE.Vector2(x, y))), g = new THREE.ExtrudeGeometry(s, { depth: .07, bevelEnabled: true, bevelSize: .025, bevelThickness: .025, bevelSegments: 2 }); g.translate(0, 0, -.035); this.pfeil = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#ffc62e', emissive: '#c77b00', emissiveIntensity: .5, roughness: .4 })); this.pfeil.visible = false; sz.add(this.pfeil);
  }
  baue(p: Parcours) {
    p.h.forEach((q, i) => { const k = JSON.stringify([q, i]), alt = this.l[i]; if (alt?.q === k) return; if (alt) { this.gruppe.remove(alt.g); leere(alt.g); } const { netz, stangen } = sprungForm(q, this.jz), n = nummerForm(i + 1); netz.add(n); n.position.set(-sprungInfo(q).t / 2 - .1, 0, sprungInfo(q).b / 2 + .42); netz.position.set(q.x, hoehe(q.x, q.z), q.z); netz.rotation.y = drehVon(q.d); this.gruppe.add(netz); this.l[i] = { q: k, g: netz, st: stangen, t: 0, faellt: false }; });
    for (const a of this.l.splice(p.h.length)) if (a) { this.gruppe.remove(a.g); leere(a.g); }
    [p.start, p.ziel].forEach((o, i) => { const k = o.join(), alt = this.tore[i]; if (alt?.k === k) return; if (alt) { this.gruppe.remove(alt.g); leere(alt.g); } const g = linieForm(i === 1); g.position.set(o[0], hoehe(o[0], o[1]), o[1]); g.rotation.y = drehVon(o[2]); this.gruppe.add(g); this.tore[i] = { k, g }; });
  }
  /** Eine Stange fällt. */
  wirf(n: number) { const b = this.l[n]; if (b) b.faellt = true; }
  /** Alle Stangen liegen wieder auf. */
  richte() { for (const b of this.l) if (b) { b.faellt = false; b.t = 0; for (const s of b.st) stangenFall(s, 0); } }
  schritt(dt: number, zeit: number, lauf: ParcoursLauf | null) {
    for (const b of this.l) if (b?.faellt && b.t < 1) { b.t = Math.min(1, b.t + dt / .75); b.st.slice(-1).forEach(s => stangenFall(s, b.t)); } const l = lauf && !lauf.vorbei ? lauf.lage() : null; this.zone.visible = this.pfeil.visible = false; if (!lauf || lauf.vorbei) return;
    const ziel = l ? l.q : { x: lauf.p.ziel[0], z: lauf.p.ziel[1] }, los = lauf.pruefer.start >= 0, o = los ? ziel : { x: lauf.p.start[0], z: lauf.p.start[1] }; this.pfeil.visible = !lauf.r.sprung; this.pfeil.position.set(o.x, hoehe(o.x, o.z) + (!los ? 3.35 : l ? 1.55 : 3.35) + Math.sin(zeit * 4) * .09, o.z); this.pfeil.rotation.y = zeit * 1.6;
    if (l && los && l.I.id !== 'wasser' && l.vorn > -.2 && l.vorn < 9) { const v = Math.max(lauf.r.v, l.I.v[0]), g = absprungGut(v), s = absprungSpiel(lauf.r.p.wert.springen, sprungHoehe(l.q)), d = drehVon(l.q.d), c = Math.cos(d), n = Math.sin(d), P = this.zone.geometry.attributes.position as THREE.BufferAttribute; for (let i = 0; i < P.count; i++) { const u = i % 7 / 6 - .5, w = Math.floor(i / 7) / 4 - .5, a = -l.I.t / 2 - g + u * s * 2, b = w * l.I.b, x = l.q.x + a * c + b * n, z = l.q.z - a * n + b * c; P.setXYZ(i, x, hoehe(x, z) + .035, z); } P.needsUpdate = true; this.zone.visible = true; (this.zone.material as THREE.MeshBasicMaterial).opacity = klemm((9 - l.vorn) / 3, 0, 1) * (.75 + .25 * Math.sin(zeit * 7)); }
  }
  weg() { this.sz.remove(this.gruppe, this.zone, this.pfeil); leere(this.gruppe); this.zone.geometry.dispose(); this.pfeil.geometry.dispose(); }
}
let ZONE_T: THREE.CanvasTexture | null = null;
/** Goldenes Feld für den Absprung, zur Mitte hin kräftiger. */
const zonenBild = () => { if (ZONE_T) return ZONE_T; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')!, v = g.createLinearGradient(0, 0, 128, 0); v.addColorStop(0, 'rgba(255,214,80,0)'); v.addColorStop(.12, 'rgba(255,214,80,.25)'); v.addColorStop(.5, 'rgba(255,240,150,.95)'); v.addColorStop(.88, 'rgba(255,214,80,.25)'); v.addColorStop(1, 'rgba(255,214,80,0)'); g.fillStyle = v; rr(g, 0, 6, 128, 116, 20, v as unknown as string); ZONE_T = new THREE.CanvasTexture(c); ZONE_T.colorSpace = THREE.SRGBColorSpace; return ZONE_T; };

// ---------------------------------------------------------------- Bauen

type BauWahl = number | 'start' | 'ziel' | null;
/** Entwurf in Arbeit. Kennt Auswahl und Griffe, aber keine Knöpfe. */
class ParcoursBau {
  wahl: BauWahl = null; private greift: [number, number] | null = null; geaendert = 0; kam = { x: -3, z: 28, d: 22 };
  constructor(public p: Parcours) { const G = this.feld; this.kam.x = p.ort === 'platz' ? (G.x0 + G.x1) / 2 : p.start[0]; this.kam.z = p.ort === 'platz' ? (G.z0 + G.z1) / 2 : p.start[1]; }
  get feld() { return this.p.ort === 'platz' ? TURNIERWIESE : GELAENDE; }
  private ort(w: BauWahl): [number, number, number] | null { if (w === null) return null; if (typeof w === 'number') { const q = this.p.h[w]; return q ? [q.x, q.z, q.d] : null; } return this.p[w]; }
  private setz(w: BauWahl, x: number, z: number, d: number) { const G = this.feld, r = (n: number, a: number, b: number) => Math.round(klemm(n, a + 1, b - 1) * 4) / 4; x = r(x, G.x0, G.x1); z = r(z, G.z0, G.z1); d = (d % 24 + 24) % 24; if (typeof w === 'number') Object.assign(this.p.h[w], { x, z, d }); else if (w) this.p[w] = [x, z, d]; this.geaendert++; }
  /** Was unter dem Finger liegt. */
  unter(x: number, z: number): BauWahl { let best: BauWahl = null, d = 1.7; const nimm = (w: BauWahl) => { const o = this.ort(w)!, e = Math.hypot(o[0] - x, o[1] - z) - (w === this.wahl ? .5 : 0); if (e < d) { d = e; best = w; } }; this.p.h.forEach((_, i) => nimm(i)); nimm('start'); nimm('ziel'); return best; }
  greif(x: number, z: number): boolean { const w = this.unter(x, z); if (w === null) return false; this.wahl = w; const o = this.ort(w)!; this.greift = [o[0] - x, o[1] - z]; return true; }
  zieh(x: number, z: number) { const o = this.ort(this.wahl); if (!o || !this.greift) return; const nx = x + this.greift[0], nz = z + this.greift[1]; if (Math.hypot(nx - o[0], nz - o[1]) > .13) this.setz(this.wahl, nx, nz, o[2]); }
  los() { this.greift = null; }
  dreh(n: number) { const o = this.ort(this.wahl); if (o) this.setz(this.wahl, o[0], o[1], o[2] + n); }
  private an(f: (q: Sprung) => void) { if (typeof this.wahl === 'number' && this.p.h[this.wahl]) { f(this.p.h[this.wahl]); this.geaendert++; } }
  hoch(n: number) { this.an(q => { q.s = klemm(q.s + n, 1, 5); }); }
  farbe() { this.an(q => { q.f = (q.f + 1) % sprungInfo(q).farben; }); }
  /** Tauscht die Reihenfolge. */
  reihe(n: number) { const w = this.wahl; if (typeof w !== 'number' || !this.p.h[w + n]) return; const l = this.p.h; [l[w], l[w + n]] = [l[w + n], l[w]]; this.wahl = w + n; this.geaendert++; }
  weg() { if (typeof this.wahl !== 'number') return; this.p.h.splice(this.wahl, 1); this.wahl = null; this.geaendert++; }
  /** Neues Hindernis an der nächsten freien Stelle hinter dem letzten, in dessen Richtung. */
  dazu(a: number): boolean {
    if (this.p.h.length >= PARCOURS_MAX) return false; const G = this.feld, l = this.p.h[this.p.h.length - 1], [x0, z0, d0] = l ? [l.x, l.z, l.d] : this.p.start, b = drehVon(d0), frei = (x: number, z: number) => x > G.x0 + 1.4 && x < G.x1 - 1.4 && z > G.z0 + 1.4 && z < G.z1 - 1.4 && [...this.p.h.map(q => [q.x, q.z]), this.p.start, this.p.ziel].every(o => Math.hypot(o[0] - x, o[1] - z) > 2.4);
    for (const w of [5.5, 7, 4, 9, 11, 14]) for (const n of [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6]) { const r = b + n * .52, x = x0 + Math.cos(r) * w, z = z0 - Math.sin(r) * w; if (frei(x, z)) { this.p.h.push({ a, x: 0, z: 0, d: 0, s: 2, f: this.p.h.length % SPRUENGE[a].farben }); this.wahl = this.p.h.length - 1; this.setz(this.wahl, x, z, d0 + n * 2); return true; } } return false;
  }
}
const parcoursLeer = (ort: ParcoursOrt, name: string): Parcours => ort === 'platz' ? { name, ort, start: [-13, 33, 0], ziel: [8, 33, 0], h: [] } : { name, ort, start: [-8, 40, 12], ziel: [-8, 46, 0], h: [] };
/** Weg über alle Hindernisse als weiche Linie, für Bauansicht und Karte. */
function parcoursLinie(p: Parcours): Ort[] { const l: [number, number, number][] = [p.start, ...p.h.map(q => [q.x, q.z, q.d] as [number, number, number]), p.ziel], aus: Ort[] = []; for (let i = 0; i < l.length - 1; i++) { const [x0, z0, d0] = l[i], [x1, z1, d1] = l[i + 1], a = drehVon(d0), b = drehVon(d1), w = Math.hypot(x1 - x0, z1 - z0) * .95, ax = Math.cos(a) * w, az = -Math.sin(a) * w, bx = Math.cos(b) * w, bz = -Math.sin(b) * w; for (let k = 0; k < 14; k++) { const t = k / 14, t2 = t * t, t3 = t2 * t; aus.push([(2 * t3 - 3 * t2 + 1) * x0 + (t3 - 2 * t2 + t) * ax + (3 * t2 - 2 * t3) * x1 + (t3 - t2) * bx, (2 * t3 - 3 * t2 + 1) * z0 + (t3 - 2 * t2 + t) * az + (3 * t2 - 2 * t3) * z1 + (t3 - t2) * bz]); } } aus.push([p.ziel[0], p.ziel[1]]); return aus; }
/** Der laufende Parcoursritt und der Entwurf in der Bauansicht. */
let kurs: { lauf: ParcoursLauf; bild: ParcoursBild; geist: Geist | null; kenn: string; p: Parcours; aus: number; tick: number } | null = null, bau: { b: ParcoursBau; bild: ParcoursBild; platz: number; stand: number } | null = null;
