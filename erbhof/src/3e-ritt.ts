// Freies Reiten: Zusammenstöße, Gänge, Lenkung, Hindernisse und die Kamera am Pferd. Ohne Bedienung und ohne Spielstand, damit es sich allein prüfen lässt.

/** Feste Körper in Zellen von 4 Einheiten, damit je Bild nur die nächsten geprüft werden. */
class Klotzraster {
  private z = new Map<number, Klotz[]>(); zahl = 0;
  constructor(l: Klotz[]) { this.dazu(l); }
  private static key = (i: number, k: number) => (i + 200) * 1000 + k + 200;
  dazu(l: Klotz[]) { this.zahl += l.length; for (const k of l) { const r = (k.b ? Math.hypot(k.b, k.t || 0) / 2 : k.r) + 1; for (let i = Math.floor((k.x - r) / 4); i <= Math.floor((k.x + r) / 4); i++) for (let j = Math.floor((k.z - r) / 4); j <= Math.floor((k.z + r) / 4); j++) { const q = Klotzraster.key(i, j), a = this.z.get(q); if (a) a.push(k); else this.z.set(q, [k]); } } }
  /** Bewegliche Körper, etwa die Hindernisse eines Parcours. */
  mit: Klotzraster | null = null;
  nah(x: number, z: number): Klotz[] { const k = Klotzraster.key(Math.floor(x / 4), Math.floor(z / 4)), l = this.z.get(k) || LEER_KLOTZ, m = this.mit?.z.get(k); return m ? l === LEER_KLOTZ ? m : l.concat(m) : l; }
  /** Schiebt einen Kreis aus allen Körpern heraus. nx, nz zeigt vom letzten Körper weg, tief ist 0, wenn nichts im Weg war. */
  schiebe(x: number, z: number, r: number): { x: number; z: number; nx: number; nz: number; tief: number } {
    let nx = 0, nz = 0, tief = 0;
    for (let n = 0; n < 2; n++) for (const k of this.nah(x, z)) {
      const dx = x - k.x, dz = z - k.z; let ax: number, az: number, t: number;
      if (k.b) { const c = Math.cos(k.dreh || 0), s = Math.sin(k.dreh || 0), u = dx * c - dz * s, v = dx * s + dz * c, hb = k.b / 2, ht = (k.t || k.b) / 2, eu = u - klemm(u, -hb, hb), ev = v - klemm(v, -ht, ht), d = Math.hypot(eu, ev); let lu: number, lv: number; if (d > 1e-6) { t = r - d; lu = eu / d; lv = ev / d; } else if (hb - Math.abs(u) < ht - Math.abs(v)) { t = r + hb - Math.abs(u); lu = Math.sign(u) || 1; lv = 0; } else { t = r + ht - Math.abs(v); lu = 0; lv = Math.sign(v) || 1; } ax = lu * c + lv * s; az = -lu * s + lv * c; }
      else { const d = Math.hypot(dx, dz); t = r + k.r - d; ax = d > 1e-6 ? dx / d : 1; az = d > 1e-6 ? dz / d : 0; }
      if (t > 0) { x += ax * t; z += az * t; nx = ax; nz = az; tief = Math.max(tief, t); }
    }
    return { x, z, nx, nz, tief };
  }
  frei(x: number, z: number, r: number, gross = false): boolean { for (const k of this.nah(x, z)) { if (gross && !k.b && k.r < 1) continue; const dx = x - k.x, dz = z - k.z; if (k.b) { const c = Math.cos(k.dreh || 0), s = Math.sin(k.dreh || 0), u = Math.abs(dx * c - dz * s) - k.b / 2, v = Math.abs(dx * s + dz * c) - (k.t || k.b) / 2; if (Math.hypot(Math.max(u, 0), Math.max(v, 0)) < r) return false; } else if (Math.hypot(dx, dz) < r + k.r) return false; } return true; }
}
const LEER_KLOTZ: Klotz[] = [];

/** Alle Reitwege mit der Allee, für die leise Hilfe beim Lenken. */
const REITWEGE = () => [...WEGE, ...KUESTENWEGE, { id: 'allee', name: 'Allee', art: 'kies' as Bodenart, b: 1.2, p: ALLEE as Ort[] }];
const winkel = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** Tempo je Gang in Einheiten je Sekunde (eine Einheit sind knapp zwei Meter). */
const GANG_V = [0, 1.05, 2.45, 4.4, 6.5], REIT_R = .42;
/** Gang nach dem wirklichen Tempo, für Haltung, Klang und Netz. */
const gangVon = (v: number): Gangart => v < .12 ? 0 : v < 1.8 ? 1 : v < 3.4 ? 2 : v < 5.35 ? 3 : 4, GANG_BILD: Gang[] = ['steht', 'schritt', 'trab', 'galopp', 'renn'];
/** Schritte je Sekunde bei diesem Tempo. */
type RittEreignis = { art: 'absprung' | 'landung' | 'wasser' | 'verweigert' | 'rand' | 'tief' | 'anlauf' | 'puste' | 'dorf' | 'eilig' | 'muede' | 'neugierig' | 'scheu' | 'mutig' | 'hoert'; h?: Huerde };

/** Pferd und Reiterin unterwegs. schritt() rechnet ein Bild weiter, alles andere liest nur. */
class Ritt {
  x: number; z: number; blick: number; y = 0; v = 0; gang: Gangart = 0; phase = 0; puste = 1; /** Wie verschwitzt das Pferd ist, 0 bis 1 */ warm = 0; neigung = 0; steigung = 0; boden: Bodenart = 'gras'; weite = 0; spruenge = 0;
  sprung: { t: number; dauer: number; h: number } | null = null; zurueck = 0; ereignisse: RittEreignis[] = []; private weg = -1; private lenkt = 0; private klemmt = 0; private stumm = new Map<string, number>(); private zeit = 0; private nass = false; private dorf = false;
  /** Eigenart im Sattel. staerke 0 bis 1 sinkt im Lauf des Ritts, wenn man darauf eingeht. reiz ist, was das Pferd gerade sieht. */
  eigen = { art: 'keiner', staerke: 0 }; reiz: Ort | null = null; schaut = 0; private eigenT = 7; private eben = 0; private mut = 0; private satt = 0; private traut = 0;
  constructor(public p: Pferd, x: number, z: number, blick: number, public raster: Klotzraster) { this.x = x; this.z = z; this.blick = blick; this.y = reitHoehe(x, z); this.boden = bodenArt(x, z); }
  get flott() { return .93 + this.p.wert.tempo * .0022; }
  /** Gang im Bild, nach dem wirklichen Tempo. */
  get bildGang(): Gang { return this.sprung ? 'sprung' : this.zurueck > 0 ? 'rueck' : this.v < .12 && Math.abs(this.lenkt) > .15 ? 'schritt' : GANG_BILD[gangVon(this.v)]; }
  schalte(n: 1 | -1) { if (this.eben > 0 && n === (this.eigen.art === 'eilig' ? -1 : 1)) { this.eben = 0; this.eigen.staerke *= .72; this.eigenT += 5; this.sage('hoert', undefined, 20); } const g = klemm(this.gang + n, 0, 4) as Gangart; if (g === 4 && this.puste < .12) { this.sage('puste'); return; } this.gang = g; }
  /** Kleiner Sprung auf Wunsch, erst ab Trab. */
  huepfe() {
    if (this.sprung || this.v <= 1.8 || this.zurueck > 0) return; // Über ein Hindernis, das es noch nicht kann, springt das Pferd auch auf Zuruf nicht
    const zu = HUERDEN.find(h => { if (kann(this.p, h) || Math.abs(h.x - this.x) > 9 || Math.abs(h.z - this.z) > 9) return false; const [q, l, r] = this.lage(h), rand = -q * Math.sign(r) - h.t / 2; return Math.abs(l) < h.b / 2 + .5 && Math.abs(r) > .2 && rand > -h.t && rand < this.v * .6 + 1; }); if (zu) { this.gang = 0; this.v = 0; this.zurueck = .7; this.sage('verweigert', zu, 3); return; } this.abheben(.34);
  }
  /** Springt über ein Hindernis des Parcours: so hoch und so lange, wie es verlangt. */
  springe(h: number, dauer: number) { if (this.sprung) return; this.sprung = { t: 0, dauer, h }; this.spruenge++; this.ereignisse.push({ art: 'absprung' }); }
  /** Bleibt vor einem Hindernis stehen und tritt zurück. */
  verweigere() { this.gang = 0; this.v = 0; this.zurueck = 1.3; this.weiter = 1.6; }
  /** Rückt nach dem Verweigern weiter zurück, damit der Anlauf für den nächsten Versuch reicht. */
  private weiter = 1; /** Seite, auf der es gerade um etwas herumgeht, und wie lange es dabei bleibt. */ private um = 1; private umT = 0; /** Wie eng es sich wenden lässt. Im Parcours ist das Pferd versammelt. */ wendig = 1;
  /** Im Parcours: hilft statt des Wegs beim Geradeausreiten. Liefert die Lenkung von -1 bis 1. */
  leit: (() => number) | null = null;
  private sage(art: RittEreignis['art'], h?: Huerde, pause = 4) { const k = art + (h?.id || ''); if ((this.stumm.get(k) ?? -99) > this.zeit - pause) return; this.stumm.set(k, this.zeit); this.ereignisse.push({ art, h }); }
  /** Eilig legt zu, müde wird langsamer, neugierig zieht zu dem hin, was es sieht, wasserscheu prüft erst das Ufer. Liefert, wohin es von selbst lenkt. */
  private eigensinn(dt: number, lenkt: boolean): number {
    const e = this.eigen; this.eben -= dt; this.schaut = Math.max(0, this.schaut - dt); if (e.staerke < .08 || this.sprung || this.zurueck > 0) return 0; const wach = .4 + e.staerke;
    if (e.art === 'eilig' || e.art === 'muede') {
      if (this.gang < (e.art === 'eilig' ? 1 : 2) || this.gang > (e.art === 'eilig' ? 2 : 4) || this.dorf || flussTiefe(this.x, this.z) > .02) return 0; this.eigenT -= dt * wach; if (this.eigenT > 0) return 0; this.eigenT = 6 + Math.random() * 5; this.eben = 3.5; this.gang = this.gang + (e.art === 'eilig' ? 1 : -1) as Gangart; this.sage(e.art, undefined, 14); return 0;
    }
    if (e.art === 'neugierig') {
      this.satt -= dt; const r = this.reiz; if (!r || lenkt || this.satt > 0 || this.gang < 1) return 0; const dx = r[0] - this.x, dz = r[1] - this.z, d = Math.hypot(dx, dz), a = winkel(richtung(dx, dz) - this.blick); if (d > 10 || Math.abs(a) > 1.5) return 0;
      if (d < 1.6) { this.satt = 14; this.schaut = 1.4; this.gang = 0; e.staerke *= .85; return 0; } if (this.gang > 2) this.gang = 2; this.sage('neugierig', undefined, 14); return klemm(-a * 2 * wach, -.8, .8);
    }
    if (e.art === 'wasserscheu') {
      this.traut -= dt; const w = .75 + this.v * .3, vor = flussTiefe(this.x + Math.cos(this.blick) * w, this.z - Math.sin(this.blick) * w) > .03; if (!vor || this.nass || this.traut > 0) { if (this.nass) { e.staerke *= Math.exp(-dt * .35); } return 0; }
      if (this.mut >= .4 + e.staerke * 1.6) { this.mut = 0; e.staerke *= .6; this.traut = 9; if (!this.gang) this.gang = 1; this.ereignisse.push({ art: 'mutig' }); return 0; } if (this.gang > 0 && this.v > .2) { this.gang = 0; this.v *= .2; this.mut += .55; this.zurueck = .35; this.sage('scheu', undefined, 5); } else this.mut += dt * .5; this.schaut = .5;
    }
    return 0;
  }
  private abheben(h: number) { this.sprung = { t: 0, dauer: .44 + h * .34, h }; this.ereignisse.push({ art: 'absprung' }); }
  schritt(dt: number, lenk: number) {
    const blick0 = this.blick; this.warm = klemm(this.warm + dt * [-.012, -.006, .006, .014, .03][this.gang], 0, 1);
    this.zeit += dt; const flott = this.flott;
    // Atem: Renngalopp zehrt, alles unter Galopp füllt auf
    if (this.gang === 4 && this.v > 4.7) { this.puste -= dt / (7 + this.p.wert.ausdauer * .16); if (this.puste <= 0) { this.puste = 0; this.gang = 3; this.sage('puste'); } } else this.puste = Math.min(1, this.puste + dt * (this.gang < 3 ? .11 : .03));
    const tief = flussTiefe(this.x, this.z), platz = Math.hypot(this.x - DORF_ORT[0], this.z - DORF_ORT[1]) < 11.5; if (platz && this.gang > 2) { this.gang = 2; this.sage('dorf', undefined, 60); } this.dorf = platz;
    if (tief > .02) { if (!this.nass) this.ereignisse.push({ art: 'wasser' }); this.nass = true; } else this.nass = false;
    // Lenken: der Daumen geht vor, sonst hilft das Pferd auf dem Weg und weicht Bäumen aus
    const sinn = this.leit ? 0 : this.eigensinn(dt, Math.abs(lenk) >= .06); let soll = klemm(lenk, -1, 1); const vx = Math.cos(this.blick), vz = -Math.sin(this.blick); if (Math.abs(soll) < .06) { soll = 0; if (this.gang > 0) soll = this.leit ? this.leit() : sinn || this.wegHilfe(); }
    if (this.v > .6 && Math.abs(soll) < .55) { const w = .9 + this.v * .34; if (!this.raster.frei(this.x + vx * w, this.z + vz * w, REIT_R) && !this.huerdeVoraus(w)) for (const a of [.35, .7]) { const g = [a, -a].map(q => q * (this.umT > 0 ? -this.um : soll > 0 ? -1 : 1)).find(q => this.raster.frei(this.x + Math.cos(this.blick + q) * w, this.z - Math.sin(this.blick + q) * w, REIT_R + .06)); if (g) { this.um = -Math.sign(g); this.umT = .22; break; } } }
    this.umT -= dt; if (this.umT > 0 && Math.abs(lenk) < .55 && this.gang > 0) soll = klemm(Math.abs(lenk) < .06 ? this.um * .8 : soll + this.um * .8, -1, 1);
    const G = grenzeBei(this.x), rx = this.x < G.x0 + 8 ? 1 : this.x > G.x1 - 8 ? -1 : 0, rz = this.z < G.z0 + 8 ? 1 : this.z > G.z1 - 8 ? -1 : 0; if ((rx || rz) && this.gang > 0 && vx * rx + vz * rz < .15) { const d = winkel(richtung(rx || vx * .2, rz || vz * .2) - this.blick); soll = -Math.sign(d || 1); this.sage('rand', undefined, 12); }
    this.lenkt += (soll - this.lenkt) * Math.min(1, dt * 9); if (!this.sprung) this.blick = winkel(this.blick - this.lenkt * dt * (this.v < .5 ? 1.9 : this.wendig * misch(1.95, .82, klemm(this.v / GANG_V[4], 0, 1))));
    // Tempo
    const berg = klemm(this.steigung, -.6, 1), ziel = GANG_V[this.gang] * flott * (tief > .05 ? klemm(1 - tief * (this.x > 300 ? 1.15 : 1.7), .35, 1) : this.x > 300 && this.boden === 'sand' && this.y > SEE.feucht + .06 ? .92 : 1) * (berg > 0 ? 1 - berg * .4 : 1); if (this.zurueck > 0) { this.zurueck -= dt; this.v = -.75 * this.weiter; if (this.zurueck <= 0) this.weiter = 1; } else { if (this.v < 0) this.v = 0; if (!this.sprung) this.v += klemm(ziel - this.v, -dt * (this.gang ? 5 : 7.5), dt * (3.1 + this.p.wert.tempo * .012)); }
    // Hindernisse, danach der Schritt nach vorn
    if (!this.sprung && this.v > .05) this.huerden(); const w = this.v * dt, ax = this.x, az = this.z, nx = Math.cos(this.blick), nz = -Math.sin(this.blick); let x = ax + nx * w, z = az + nz * w;
    const s = this.raster.schiebe(x, z, REIT_R); if (s.tief > 0) { x = s.x; z = s.z; const frontal = -(nx * s.nx + nz * s.nz); if (frontal > .2) this.v *= Math.max(0, 1 - dt * (frontal > .8 ? 9 : 2.5 * frontal)); if (frontal > .3) { if (this.umT <= 0) this.um = Math.abs(soll) > .2 ? Math.sign(soll) : nx * s.nz - nz * s.nx >= 0 ? -1 : 1; this.umT = .3; this.blick = winkel(this.blick - this.um * dt * 2.6 * frontal); } this.klemmt = Math.hypot(x - ax, z - az) < w * .3 ? this.klemmt + dt : 0; if (this.klemmt > .9) { this.gang = 0; this.klemmt = 0; } }
    x = klemm(x, G.x0, G.x1); z = klemm(z, G.z0, G.z1);
    const sperre = (X: number, Z: number) => { const t = flussTiefe(X, Z), meer = ax > 300; if (t > (meer ? KTIEF : .36) && t >= flussTiefe(ax, az) && !(meer && Z > az + 1e-4 && flussTiefe(ax, az) > KTIEF - .08)) return 1; const d = Math.hypot(X - ax, Z - az); const e = Math.max(d, .3); return d > .002 && !this.sprung && this.boden !== 'holz' && (hoehe(ax + (X - ax) / d * e, az + (Z - az) / d * e) - hoehe(ax, az)) / e > (anFurt ? 2.2 : 1.35) ? 2 : 0; }, anFurt = HUERDEN.some(h => { if (h.art !== 'furt' || Math.abs(h.x - ax) > 4 || Math.abs(h.z - az) > 4) return false; const [q, l] = this.lage(h); return Math.abs(q) < h.t / 2 + 1 && Math.abs(l) < h.b / 2 + .6; }), g = sperre(x, z);
    if (g) { if (!sperre(x, az)) { z = az; this.v *= Math.max(0, 1 - dt * 3); } else if (!sperre(ax, z)) { x = ax; this.v *= Math.max(0, 1 - dt * 3); } else { x = ax; z = az; this.v *= Math.max(0, 1 - dt * 12); if (this.v < .4) this.gang = 0; } if (g === 1) this.sage('tief', undefined, 15); }
    const weg = Math.hypot(x - ax, z - az); this.x = x; this.z = z; if (this.v > 0) this.weite += weg;
    // Boden, Sprungbogen, Haltung
    if (this.sprung) { this.sprung.t += dt / this.sprung.dauer; if (this.sprung.t >= 1) { this.sprung = null; this.ereignisse.push({ art: 'landung' }); } } this.boden = tief > .02 ? 'wasser' : bodenArt(x, z);
    const h = reitHoehe(x, z), vorn = reitHoehe(x + nx * .42, z + nz * .42), hint = reitHoehe(x - nx * .42, z - nz * .42), st = klemm((vorn - hint) / .84, -.75, .75); this.steigung += (st - this.steigung) * Math.min(1, dt * 9); const bodenY = Math.max(h, (vorn + hint) / 2 - .05); this.y += (bodenY - this.y) * Math.min(1, dt * 16); if (Math.abs(this.y - bodenY) > .5) this.y = bodenY;
    this.neigung += (this.lenkt * this.v * .034 - this.neigung) * Math.min(1, dt * 6); if (Math.abs(this.lenkt) > .35) this.hand = this.lenkt > 0 ? 1 : -1; this.phase += taktVor(this.bildGang, gr(this.p), this.v, dt, winkel(this.blick - blick0) / Math.max(dt, .001));
  }
  /** Handgalopp: 1 führt vorn rechts, -1 vorn links, je nach der letzten Wendung. */
  hand: 1 | -1 = 1;
  get sprungY() { return this.sprung ? 4 * this.sprung.h * this.sprung.t * (1 - this.sprung.t) : 0; }
  get imDorf() { return this.dorf; }
  private lage(h: Huerde): [number, number, number] { const c = Math.cos(h.dreh), s = Math.sin(h.dreh), dx = this.x - h.x, dz = this.z - h.z; return [dx * c - dz * s, dx * s + dz * c, Math.cos(this.blick) * c + Math.sin(this.blick) * s]; }
  private huerdeVoraus(w: number) { return HUERDEN.some(h => { if (Math.abs(h.x - this.x) > 9 || Math.abs(h.z - this.z) > 9) return false; const [q, l, r] = this.lage(h); return Math.abs(l) < h.b / 2 + .2 && Math.abs(r) > .5 && q * r < 0 && Math.abs(q) < w + 1.6; }); }
  private huerden() {
    for (const h of HUERDEN) {
      if (Math.abs(h.x - this.x) > 10 || Math.abs(h.z - this.z) > 10) continue; const [q, l, r] = this.lage(h), sg = Math.sign(r) || 1, rand = -q * sg - h.t / 2; if (Math.abs(l) > h.b / 2 + .15 || rand < -.05 || rand > 1 + this.v * .3 || Math.abs(r) < .25) continue;
      const gut = kann(this.p, h), fest = h.art !== 'furt' && h.art !== 'steg'; if (!gut) { if (rand < .62 + this.v * .1) { this.gang = 0; this.v = 0; this.zurueck = .7; this.sage('verweigert', h, 3); } continue; } if (!fest) { if (this.gang > 2) this.gang = 2; continue; }
      if (rand < .42 + this.v * .2) { if (this.v > 1.7 || h.ab === 0 && h.h < .35) { this.v = Math.max(this.v, h.art === 'graben' ? 3 : 2.4); this.abheben(h.art === 'graben' ? .3 : h.h * .8 + .12); this.spruenge++; const d = winkel((sg > 0 ? h.dreh : h.dreh + Math.PI) - this.blick); this.blick = winkel(this.blick + klemm(d, -.3, .3)); } else if (rand < .5) { this.verweigere(); this.sage('anlauf', h, 5); } }
    }
  }
  /** Auf einem Weg folgt das Pferd von selbst seinem Verlauf, solange niemand lenkt. */
  private wegHilfe(): number {
    let best = 1e9, ziel: Ort | null = null; const blickX = Math.cos(this.blick), blickZ = -Math.sin(this.blick), w = 1.3 + this.v * .5; let neu = -1; REITLISTE ||= REITWEGE();
    REITLISTE.forEach((g, n) => {
      for (let i = 0; i < g.p.length - 1; i++) {
        const [ax, az] = g.p[i], [bx, bz] = g.p[i + 1], lx = bx - ax, lz = bz - az, L = Math.hypot(lx, lz), t = klemm(((this.x - ax) * lx + (this.z - az) * lz) / (L * L), 0, 1), d = Math.hypot(this.x - ax - lx * t, this.z - az - lz * t); if (d > g.b * .5 + 1.1) continue; const c = (lx * blickX + lz * blickZ) / L, sg = c >= 0 ? 1 : -1; if (Math.abs(c) < .5) continue;
        const wert = d + (1 - Math.abs(c)) * 3 - (n === this.weg ? .55 : 0); if (wert >= best) continue; let k = i, rest = w, s = t * L; const vor = sg > 0; let x = ax + lx * t, z = az + lz * t, ende = false; for (;;) { const [px, pz] = g.p[k], [qx, qz] = g.p[k + 1], M = Math.hypot(qx - px, qz - pz), frei = vor ? M - s : s; if (rest <= frei) { s += vor ? rest : -rest; x = px + (qx - px) * s / M; z = pz + (qz - pz) * s / M; break; } rest -= frei; k += vor ? 1 : -1; if (k < 0 || k > g.p.length - 2) { ende = rest > w * .55; [x, z] = vor ? g.p[g.p.length - 1] : g.p[0]; break; } s = vor ? 0 : Math.hypot(g.p[k + 1][0] - g.p[k][0], g.p[k + 1][1] - g.p[k][1]); }
        if (ende) continue; best = wert; ziel = [x, z]; neu = n;
      }
    });
    this.weg = neu; if (!ziel) return 0; const d = winkel(richtung(ziel[0] - this.x, ziel[1] - this.z) - this.blick); return Math.abs(d) > 1.2 ? 0 : klemm(-d * 2.4, -.85, .85);
  }
}
let REITLISTE: ReturnType<typeof REITWEGE> | null = null;
/** Der laufende Ritt, null auf dem Hof. */
const mitreiter = new Mitreiter();
let ritt: Ritt | null = null;

// ---------------------------------------------------------------- Bild

let ZUEGEL_G: THREE.BufferGeometry | null = null, ZUEGEL_S: THREE.Material | null = null; const ZA = new THREE.Vector3(), ZB = new THREE.Vector3(), ZO = new THREE.Vector3(0, 1, 0);
/** Ein Reitpaar im Tal: die eigene Reiterin oder jemand von einem anderen Hof. */
class Reitpaar {
  f: PferdFigur; r: MenschFigur; private key: string; private zuegel: THREE.Mesh[] = []; private phase = 0; private alt: [number, number, number] | null = null;
  constructor(private sz: THREE.Scene, public bild: PferdBild, mensch: MenschBild, fein: Detail) { this.f = new PferdFigur(bild, fein); this.f.rotation.order = 'YZX'; this.r = reiterAuf(this.f, mensch); this.key = Reitpaar.kenn(bild, mensch); sz.add(this.f); ZUEGEL_G ||= new THREE.CylinderGeometry(.007, .007, 1, 4); ZUEGEL_S ||= new THREE.MeshStandardMaterial({ color: '#3a2015', roughness: .7 }); this.zuegel = [1, -1].map(() => { const m = new THREE.Mesh(ZUEGEL_G!, ZUEGEL_S!); m.frustumCulled = false; sz.add(m); return m; }); }
  static kenn(b: PferdBild, m: MenschBild) { return [b.rasse, b.groesse, b.fell, b.maehne, JSON.stringify(b.zeug), JSON.stringify(m)].join(); }
  passt(b: PferdBild, m: MenschBild) { return this.key === Reitpaar.kenn(b, m); }
  stelle(o: { x: number; y: number; z: number; blick: number; gang: Gang; /** Fehlt er, zählt das Paar seine Takte selbst aus dem Weg. */ phase?: number; sprungT?: number; steigung?: number; neigung?: number; tempo?: number; hand?: 1 | -1; stimmung?: PferdStimmung; kopf?: number; seit?: number }, zeit: number, dt: number, dreck = 0, decke?: string) {
    const { f, r } = this, a = this.alt; if (o.phase !== undefined) this.phase = o.phase; else if (a) this.phase += taktVor(o.gang, this.bild.groesse || 1, Math.hypot(o.x - a[0], o.z - a[1]) / Math.max(dt, .001), dt, winkel(o.blick - a[2]) / Math.max(dt, .001)); this.alt = [o.x, o.z, o.blick]; const phase = this.phase; f.faerbe(this.bild, dreck, decke); f.position.set(o.x, o.y, o.z); f.rotation.set(o.neigung || 0, o.blick, (o.steigung || 0) * .82); posierePferd(f, { gang: o.gang, phase, sprungT: o.sprungT, seit: o.seit, kopf: o.kopf, tempo: o.tempo, hand: o.hand, stimmung: o.stimmung }, zeit, dt);
    sitzPose(r, { gang: o.gang, phase: phaseVon(f), sprungT: o.sprungT, steigung: o.steigung, neigung: o.neigung, pferd: f }, zeit, dt);
    if (o.sprungT === undefined) hufAbdruck(f); f.updateWorldMatrix(true, true); this.zuegel.forEach((m, i) => { const s = i ? -1 : 1, a = zuegelHand(r, !i, ZA), b = ZB.set(f.gebiss[0], f.gebiss[1], f.gebiss[2] * s); f.knochen[3].localToWorld(b); m.position.addVectors(a, b).multiplyScalar(.5); b.sub(a); m.scale.set(1, b.length(), 1); m.quaternion.setFromUnitVectors(ZO, b.normalize()); });
  }
  zeige(an: boolean) { this.f.visible = an; for (const z of this.zuegel) z.visible = an; }
  weg() { this.sz.remove(this.f, ...this.zuegel); leere(this.f); }
}

type KamArt = 'hinter' | 'neben' | 'vor';
const KAM_NAME: Record<KamArt, string> = { hinter: 'Kamera hinter dem Pferd', neben: 'Kamera neben dem Pferd', vor: 'Kamera vor dem Pferd' };
/** Weiche Kamerafahrt von der alten Lage in die neue, egal welche Ansicht danach die Kamera stellt. */
class Kamerafahrt {
  private von: { p: THREE.Vector3; auf: THREE.Vector3; f: number; t: number; d: number } | null = null; private a = new THREE.Vector3(); private b = new THREE.Vector3();
  los(cam: THREE.PerspectiveCamera, dauer = 1.3) { const r = cam.getWorldDirection(this.a), w = r.y < -.04 ? klemm((cam.position.y - .6) / -r.y, 3, 60) : 6; this.von = { p: cam.position.clone(), auf: cam.position.clone().add(r.multiplyScalar(w)), f: cam.fov, t: 0, d: dauer }; }
  get laeuft() { return !!this.von; }
  /** Kreist um die Mitte (das Pferd, die Figur) in die neue Lage, statt sich auf der Stelle zu drehen. */
  wende(cam: THREE.PerspectiveCamera, dt: number, mx: number, my: number, mz: number) {
    const v = this.von; if (!v) return; v.t += dt / v.d; if (v.t >= 1) { this.von = null; return; } const g = v.t * v.t * (3 - 2 * v.t), neu = cam.position, weit = Math.hypot(v.p.x - neu.x, v.p.z - neu.z), auf = this.b.copy(neu).add(cam.getWorldDirection(this.a).multiplyScalar(Math.max(3, Math.hypot(neu.x - mx, neu.z - mz)))); auf.lerpVectors(v.auf, auf, 1 - (1 - g) * (1 - g));
    if (weit > 45) { neu.lerpVectors(v.p, neu, g); neu.y += Math.sin(Math.PI * g) * (weit - 24) * .16; } else { const a0 = Math.atan2(v.p.z - mz, v.p.x - mx), r0 = Math.hypot(v.p.x - mx, v.p.z - mz), a1 = Math.atan2(neu.z - mz, neu.x - mx), r1 = Math.hypot(neu.x - mx, neu.z - mz), a = a0 + winkel(a1 - a0) * g, r = misch(r0, r1, g), y = misch(v.p.y, neu.y, g) + Math.sin(Math.PI * g) * .5; neu.set(mx + Math.cos(a) * r, y, mz + Math.sin(a) * r); }
    neu.y = Math.max(neu.y, hoehe(neu.x, neu.z) + .9, my + .8); cam.lookAt(auf); cam.fov = misch(v.f, cam.fov, g); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  }
}
/** Kamera am Pferd. Folgt weich, bleibt über dem Boden und rückt vor Hauswänden näher. */
class RittKamera {
  art: KamArt = 'hinter'; yaw = 0; private y = 0; private auf = new THREE.Vector3(); private pos = new THREE.Vector3(); private frisch = true; private weit = 1; private um = 0; private ums = 0; private seite = 1; private winkel = 0; private hoehe = 1.7; private abstand = 3.7;
  neu() { this.frisch = true; }
  weiter() { this.art = this.art === 'hinter' ? 'neben' : this.art === 'neben' ? 'vor' : 'hinter'; }
  stelle(cam: THREE.PerspectiveCamera, r: Ritt, dt: number, hoch: boolean) {
    const k = (n: number) => this.frisch ? 1 : 1 - Math.exp(-dt * n), renn = klemm(r.v / GANG_V[4], 0, 1), w = this.art === 'hinter' ? 0 : this.art === 'neben' ? 1.45 * this.seite : Math.PI - .42 * this.seite; if (this.frisch) { this.yaw = r.blick; this.y = r.y; this.winkel = w; }
    this.yaw = winkel(this.yaw + winkel(r.blick - this.yaw) * k(this.art === 'hinter' ? 3.4 : 5)); this.winkel += (w - this.winkel) * k(4.2); this.y += (r.y - this.y) * k(5.5); const D = (this.art === 'hinter' ? hoch ? 4.1 : 3.7 : this.art === 'neben' ? hoch ? 4.3 : 3.6 : hoch ? 4.4 : 3.8) + renn * .55, H = this.art === 'hinter' ? 1.98 : this.art === 'neben' ? 1.25 : 1.3; this.abstand += (D - this.abstand) * k(4); this.hoehe += (H - this.hoehe) * k(4);
    const vorX = Math.cos(this.yaw), vorZ = -Math.sin(this.yaw), freiBis = (a: number) => { for (let i = 2; i <= 10; i++) { const t = i / 10; if (!r.raster.frei(r.x - Math.cos(a) * this.abstand * t, r.z + Math.sin(a) * this.abstand * t, .18, true)) return Math.max(.42, t - .12); } return 1; };
    // Steht etwas dicht hinter dem Pferd, geht die Kamera zur freien Seite, statt steil nach oben zu kippen
    const a0 = this.yaw + this.winkel; let um = 0; if (freiBis(a0) < .72) { let best = freiBis(a0) + .1; for (const q of [.45, .85, 1.25]) for (const v of [this.ums || 1, -(this.ums || 1)]) { const f = freiBis(a0 + q * v) - q * .12; if (f > best + .02) { best = f; um = q * v; } } } if (um) this.ums = Math.sign(um); this.um += (um - this.um) * k(um ? 4.5 : 1.6);
    const a = a0 + this.um, rx = -Math.cos(a), rz = Math.sin(a), frei = freiBis(a); this.weit += (frei - this.weit) * k(frei < this.weit ? 14 : 2.5);
    const eng = 1 - this.weit, d = this.abstand * this.weit, px = r.x + rx * d, pz = r.z + rz * d, voraus = this.art === 'hinter' ? 2.3 + renn * .8 : this.art === 'neben' ? .5 : .1, bodenK = reitHoehe(px, pz); this.pos.set(px, Math.max(this.y + this.hoehe + eng * .8, Math.max(bodenK, px > 300 ? SEE.y : FLUSS_Y) + .6), pz);
    this.auf.set(r.x + vorX * (voraus + eng * 1.5), this.y + (this.art === 'hinter' ? hoch ? .98 : .92 : .78) + eng * .3, r.z + vorZ * (voraus + eng * 1.5)); cam.position.copy(this.pos); cam.lookAt(this.auf); cam.fov = (hoch ? 54 : 42) + renn * 7; this.frisch = false;
    cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  }
}

/** Feste Körper des eigenen Hofs für das Pferd: Gebäude, Zäune der Koppeln, Torpfosten. */
function hofKloetze(s: Spielstand): Klotz[] {
  const l: Klotz[] = [{ x: 5.6, z: 13.85, r: .14 }, { x: 7.7, z: 13.85, r: .14 }]; for (const b of s.bauten) { if (['weg', 'beet'].includes(b.art)) continue; if (FLACH.has(b.art) && !['koppel', 'paddock'].includes(b.art)) continue; if (b.art === 'baum') { l.push({ x: b.x + .5, z: b.y + .5, r: .22 }); continue; } l.push({ x: b.x + b.w / 2, z: b.y + b.h / 2, r: 0, b: b.w - .16, t: b.h - .16 }); } return l;
}
/** Freie Stelle nahe [zx, zz], von der man durch das Hoftor kommt, mit der Blickrichtung zum Tor. */
function startStelle(r: Klotzraster, br: number, zx: number, zz: number): [number, number, number] {
  const K = .5, nx = Math.ceil((br + 4) / K), nz = 36, id = (i: number, k: number) => k * nx + i, von = new Map<number, number>(), q: number[] = [], i0 = Math.round(8.65 / K), k0 = Math.round(15.2 / K); von.set(id(i0, k0), -1); q.push(id(i0, k0)); let best = q[0], bd = 1e9;
  for (let n = 0; n < q.length; n++) { const i = q[n] % nx, k = (q[n] - i) / nx, x = i * K - 2, z = k * K - 1.5, v0 = von.get(q[n])!, vx = v0 < 0 ? x : v0 % nx * K - 2, vz = v0 < 0 ? z : Math.floor(v0 / nx) * K - 1.5, dv = Math.hypot(vx - x, vz - z) || 1, d = Math.hypot(x - zx, z - zz) + (z > 13.4 ? 3 : 0) + (r.frei(x - (vx - x) / dv * 3, z - (vz - z) / dv * 3, .3) && r.frei(x - (vx - x) / dv * 1.6, z - (vz - z) / dv * 1.6, .3) ? 0 : 2.5); if (d < bd) { bd = d; best = q[n]; } for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = i + a, v = k + b, m = id(u, v); if (u < 0 || v < 0 || u >= nx || v >= nz || von.has(m) || !r.frei(u * K - 2, v * K - 1.5, REIT_R + .1)) continue; von.set(m, q[n]); q.push(m); } }
  let m = best; for (let i = 0; i < 4 && (von.get(m) ?? -1) >= 0; i++) m = von.get(m)!; const ort = (n: number): [number, number] => [n % nx * K - 2, Math.floor(n / nx) * K - 1.5], [x, z] = ort(best), [a, b] = ort(m); return [x, z, m === best ? -Math.PI / 2 : richtung(a - x, b - z)];
}
