// Freiarbeit: Mensch und Pferd ohne Strick auf dem runden Platz. Es zählt, wo man steht und wie groß man sich macht.

type Freiwunsch = 'schritt' | 'trab' | 'halt' | 'wenden' | 'kommen' | 'folgen';
const FREI_TEXT: Record<Freiwunsch, [string, string]> = {
  schritt: ['Im Schritt außen herum', 'Stell dich hinter die Schulter und geh ein paar Schritte mit.'], trab: ['Antraben', 'Bleib hinter der Schulter und mach dich groß.'], halt: ['Anhalten', 'Geh vor die Schulter und werde ruhig.'],
  wenden: ['Die Richtung wechseln', 'Tritt vor das Pferd und mach dich kurz groß.'], kommen: ['Zu dir rufen', 'Abstand halten, loslassen und warten.'], folgen: ['Folgen lassen', 'Geh langsam voraus. Nicht umdrehen.'],
};
const PEN = 3.7;
/** Das Verhalten ohne Bilder, damit es sich rechnen und prüfen lässt. */
class Freispiel {
  px = -2.6; pz = 0; pb = Math.PI / 2; pv = 0; mx = 0; mz = .9; mb = Math.PI / 2; mv = 0; gross = 0; /** wie das Pferd die Lage liest */ lage: 'treibt' | 'bremst' | 'frei' = 'frei';
  spannung = .1; vertrauen: number; still = 0; sinn = 1; flucht = 0; fluchten = 0; kommt = false; dran = 0; hielt = 0; uhr = 0; punkte: number[] = []; pause = 1; wandte = 0; phase = 0; mphase = 0;
  constructor(public wuensche: Freiwunsch[], bindung: number, private stur = false) { this.vertrauen = .4 + bindung / 220; }
  get wunsch(): Freiwunsch | undefined { return this.wuensche[this.dran]; }
  get abstand() { return Math.hypot(this.mx - this.px, this.mz - this.pz); }
  /** zx, zz: wohin der Mensch zieht, Länge 0 bis 1. Ab .62 macht er sich groß. */
  schritt(dt: number, zx: number, zz: number) {
    const l = Math.min(1, Math.hypot(zx, zz)), soll = l < .08 ? 0 : l < .62 ? .55 : 1.5, vor = this.gross; this.gross += klemm((l > .62 ? 1 : l > .08 ? .3 : 0) - this.gross, -dt * 3, dt * 3); this.mv += klemm(soll - this.mv, -dt * 6, dt * 5);
    if (l > .08) this.mb += winkel(Math.atan2(-zz, zx) - this.mb) * Math.min(1, dt * 9); let nx = this.mx + Math.cos(this.mb) * this.mv * dt, nz = this.mz - Math.sin(this.mb) * this.mv * dt; const r = Math.hypot(nx, nz); if (r > PEN - .45) { nx *= (PEN - .45) / r; nz *= (PEN - .45) / r; } const dp = Math.hypot(nx - this.px, nz - this.pz); if (dp > .52) { this.mx = nx; this.mz = nz; } this.mphase += this.mv * dt * 1.1; this.still = l < .08 ? this.still + dt : 0;
    const dx = this.mx - this.px, dz = this.mz - this.pz, d = Math.hypot(dx, dz) || .01, zu = Math.atan2(-dz, dx), rel = Math.abs(winkel(zu - this.pb)), druck = this.gross * glatt(4.6, 1.3, d);
    this.lage = rel > 1.85 ? 'treibt' : rel < 1.0 ? 'bremst' : 'frei'; let v = this.pv, hin = this.pb;
    // Zu nah und zu groß macht Angst, Ruhe nimmt sie wieder
    this.spannung = klemm(this.spannung + dt * ((d < 1.15 && this.gross > .5 ? 1.1 : 0) + Math.max(0, this.gross - vor) / dt * .16 * (d < 2 ? 1 : .3) - (this.gross < .35 ? .22 : .05)), 0, 1.05);
    if (this.spannung > 1 && this.flucht <= 0) { this.flucht = 1.6; this.fluchten++; this.vertrauen = Math.max(.2, this.vertrauen - .15); }
    // Außen herum: Kurs entlang des Zauns, bei Bedarf dorthin zurück
    const w = Math.atan2(-this.pz, this.px), rp = Math.hypot(this.px, this.pz), rund = w + this.sinn * (Math.PI / 2 + klemm((rp - 2.75) * .9, -1, 1.1));
    if (this.flucht > 0) { this.flucht -= dt; v = 3.6; hin = rund; this.spannung = Math.max(.35, this.spannung - dt * .4); this.kommt = false; }
    else if (this.still > .7 && this.vertrauen > .45 && (d > .95 || this.kommt) && (this.wunsch === 'kommen' || this.wunsch === 'folgen' || this.still > 2.6)) { this.kommt = true; hin = zu; v = d > .95 ? Math.min(1, (d - .8) * 1.2) * (this.stur ? .75 : 1) : 0; }
    else if (this.kommt && this.gross < .5 && d < 1.9) { hin = zu; v = d > .95 ? Math.min(1.1, (d - .75) * 1.6) : 0; }
    else {
      this.kommt = false; const faul = this.stur ? .12 : 0; if (this.lage === 'treibt') v = druck > .5 + faul ? 2.6 : druck > .1 + faul * .5 ? Math.max(1, Math.min(v, 1.4)) : v - dt * .35; else if (this.lage === 'bremst') { v = this.gross < .5 || d > 2.6 ? Math.max(0, v - dt * (d < 3 ? 2.6 : .4)) : 0; if (this.gross > .6 && d < 3 && this.wandte <= 0) { this.sinn = -this.sinn; this.wandte = 2.2; this.spannung += .12; } } else v -= dt * (druck > .15 ? .05 : .4);
      hin = v > .05 || this.wandte > 1.2 ? w + this.sinn * (Math.PI / 2 + klemm((rp - 2.75) * .9, -1, 1.1)) : this.still > 1 ? zu * 1 : this.pb; if (this.wandte > 1.2) v = Math.max(v, .7); if (v < .05 && this.still <= 1) hin = this.pb;
    }
    this.wandte -= dt; v = Math.max(0, v); this.pv += klemm(v - this.pv, -dt * 4.5, dt * 3); const q = winkel(hin - this.pb), dreh = klemm(q, -dt * (1.4 + this.pv * .8), dt * (1.4 + this.pv * .8)); this.pb += dreh; this.px += Math.cos(this.pb) * this.pv * dt; this.pz -= Math.sin(this.pb) * this.pv * dt; const rr2 = Math.hypot(this.px, this.pz); if (rr2 > 3.15) { this.px *= 3.15 / rr2; this.pz *= 3.15 / rr2; }
    this.phase += (this.pv < .02 && Math.abs(dreh) > dt * .4 ? .5 : this.pv) * dt * (this.pv > 1.7 ? .62 : .95); this.zaehle(dt);
  }
  get gang(): Gang { return this.pv < .06 ? 'steht' : this.pv < 1.7 ? 'schritt' : this.pv < 3 ? 'trab' : 'galopp'; }
  private altSinn = 1;
  /** Wie weit der laufende Wunsch erfüllt ist, 0 bis 1. */
  get anteil() { return klemm(this.hielt / this.dauer, 0, 1); }
  private get dauer() { return ({ schritt: 2.6, trab: 2.2, halt: 1.3, wenden: .5, kommen: .9, folgen: 1.8 } as Record<Freiwunsch, number>)[this.wunsch || 'halt']; }
  private zaehle(dt: number) {
    const w = this.wunsch; if (!w) return; if (this.pause > 0) { if ((this.pause -= dt) <= 0) this.altSinn = this.sinn; return; } this.uhr += dt; const d = this.abstand, r = Math.hypot(this.px, this.pz);
    const ok = this.flucht > 0 ? false : w === 'schritt' ? this.pv > .5 && this.pv < 1.7 && r > 1.6 : w === 'trab' ? this.pv > 1.8 && this.pv < 3.1 : w === 'halt' ? this.pv < .08 && !this.kommt : w === 'wenden' ? this.sinn !== this.altSinn && this.pv > .3 : w === 'kommen' ? this.kommt && d < 1.15 : this.kommt && this.mv > .2 && this.pv > .15 && d < 1.8;
    this.hielt = ok ? this.hielt + dt : Math.max(0, this.hielt - dt * .5); const fertig = this.hielt >= this.dauer; if (fertig || this.uhr > 16) { this.punkte.push(fertig ? this.uhr < 11 ? 1 : .7 : 0); if (fertig) this.vertrauen = Math.min(1, this.vertrauen + .1); this.dran++; this.hielt = 0; this.uhr = 0; this.pause = 1.1; }
  }
  get guete() { return klemm(this.punkte.reduce((a, b) => a + b, 0) / this.wuensche.length - .12 * this.fluchten, 0, 1); }
}

function miniFrei(s: Spielstand, p: Pferd, ende: MiniEnde): Mini {
  const wuensche: Freiwunsch[] = p.bindung < 35 ? ['schritt', 'halt', 'schritt', 'wenden', 'kommen'] : ['schritt', 'trab', 'wenden', 'halt', 'kommen', 'folgen'], sp = new Freispiel(wuensche, p.bindung, p.charakter === 'stur');
  const jz = jahreszeit(s), w = new MiniWelt(klemm(s.min, 420, 1080), jz, s.wetter), alt = JZ3; JZ3 = jz; w.sz.add(gegendNetz(GEGEND.platz, 6, 5.2)); JZ3 = alt; const zaun = new Form(), N = 18; for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, b = (i + 1) / N * Math.PI * 2, R = PEN + .1; zaun3(zaun, [Math.cos(a) * R, 0, Math.sin(a) * R], [Math.cos(b) * R, 0, Math.sin(b) * R], 'holz'); } w.sz.add(zaun.gruppe());
  const f = new PferdFigur(pferdBild(p), pferdFein()), m = new MenschFigur({ hose: '#c9b48a', ...ichBild(s) }, menschFein()), staub = new Funken(w.sz, '#d8c49a', .2, 40), herz = new Funken(w.sz, '#ff9ab0', .2, 24); w.sz.add(f, m); f.faerbe(pferdBild(p), (100 - p.bed.sauber) / 160); f.halfter.visible = false;
  const flaeche = (farbe: string, a: number, b: number) => { const g = new THREE.RingGeometry(.62, 2.7, 28, 1, a, b - a); g.rotateX(-Math.PI / 2); const q = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: farbe, transparent: true, opacity: 0, depthWrite: false })); q.renderOrder = 30; w.sz.add(q); return q; }, treib = flaeche('#5fc070', 1.85, Math.PI * 2 - 1.85), brems = flaeche('#4a9be0', -1.0, 1.0), kr = new THREE.Mesh(new THREE.RingGeometry(.9, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff3c0', transparent: true, opacity: .8, depthWrite: false })); kr.renderOrder = 31; w.sz.add(kr);
  let zeit = 0, griff: [number, number] | null = null, zug: [number, number] = [0, 0], zu = false, meld = 0, meldT = '', blickx = -1.2, blickz = .4; const taste = new Set<string>();
  return {
    titel: `Freiarbeit mit ${p.name}`, hilfe: 'Ziehen heißt gehen. Weit ziehen macht dich groß, loslassen macht dich ruhig.', knopf: 'Ruhig üben ohne Spiel', ende, weg: () => w.weg(),
    druck(x, y, neu) { if (x < -900) return; if (neu || !griff) { griff = [x, y]; zug = [0, 0]; return; } const l = 92, dx = x - griff[0], dy = y - griff[1], d = Math.hypot(dx, dy); if (d > l) { griff = [x - dx / d * l, y - dy / d * l]; } zug = [klemm(dx / l, -1, 1), klemm(dy / l, -1, 1)]; }, los() { griff = null; zug = [0, 0]; },
    taste(c) { if (/^(Arrow(Up|Down|Left|Right)|Key[WASD]|Space|ShiftLeft)$/.test(c)) { taste.add(c); return true; } return false; }, tasteLos(c) { taste.delete(c); },
    bild(dt) {
      zeit += dt; let [zx, zz] = zug; if (taste.size) { const h = (a: string, b: string) => taste.has(a) || taste.has(b) ? 1 : 0; zx = h('ArrowRight', 'KeyD') - h('ArrowLeft', 'KeyA'); zz = h('ArrowDown', 'KeyS') - h('ArrowUp', 'KeyW'); const l = Math.hypot(zx, zz) || 1, k = taste.has('Space') || taste.has('ShiftLeft') ? 1 : .5; zx *= k / l; zz *= k / l; }
      const vor = sp.punkte.length, vf = sp.fluchten; if (!zu) sp.schritt(Math.min(dt, .05), zx, zz); if (sp.punkte.length > vor) { const g = sp.punkte[vor]; meldT = g === 1 ? 'Sehr gut' : g ? 'Geschafft' : 'Weiter geht es'; meld = 1.1; if (g) for (let i = 0; i < 9; i++) herz.dazu(sp.px, .9, sp.pz, 1.1); if (!sp.wunsch) { zu = true; setTimeout(() => ende(sp.guete), 1100); } } if (sp.fluchten > vf) { meldT = 'Zu viel auf einmal'; meld = 1.1; } meld -= dt;
      f.position.set(sp.px, 0, sp.pz); f.rotation.y = sp.pb; const zuM = winkel(Math.atan2(-(sp.mz - sp.pz), sp.mx - sp.px) - sp.pb); f.pose({ gang: sp.gang, phase: sp.phase, seit: klemm(zuM, -.7, .7) * (sp.kommt || sp.pv < .1 ? .8 : .3), kopf: sp.kommt ? -.22 : sp.spannung > .6 ? .16 : 0 }, zeit); if (sp.pv > 2 && Math.random() < dt * 14) staub.dazu(sp.px - Math.cos(sp.pb) * .4, .05, sp.pz + Math.sin(sp.pb) * .4, .5);
      const schaut = sp.mv > .1 ? sp.mb : Math.atan2(-(sp.pz - sp.mz), sp.px - sp.mx); m.position.set(sp.mx, 0, sp.mz); m.rotation.y += winkel(schaut - m.rotation.y) * Math.min(1, dt * 8); m.pose(sp.gross > .6 ? 'winkt' : sp.mv > .12 ? 'geht' : 'steht', sp.gross > .6 ? zeit : sp.mphase, zeit);
      for (const [q, an] of [[treib, sp.lage === 'treibt'], [brems, sp.lage === 'bremst']] as [THREE.Mesh, boolean][]) { q.position.set(sp.px, .035, sp.pz); q.rotation.y = sp.pb; const o = q.material as THREE.MeshBasicMaterial; o.opacity += ((sp.kommt || zu ? 0 : an ? .42 : .16) - o.opacity) * Math.min(1, dt * 6); } kr.position.set(sp.mx, .04, sp.mz); kr.scale.setScalar(.24 + sp.gross * .34); (kr.material as THREE.MeshBasicMaterial).color.set(sp.gross > .6 ? '#ff9a3c' : '#fff3c0');
      staub.schritt(dt); herz.schritt(dt, -.3); const h = hochkant(), hx = h ? sp.px * .56 + sp.mx * .44 : (sp.px + sp.mx) * .16, hz = h ? sp.pz * .5 + sp.mz * .4 : (sp.pz + sp.mz) * .12; blickx += (hx - blickx) * Math.min(1, dt * 3.2); blickz += (hz - blickz) * Math.min(1, dt * 3.2); w.schau(blickx, h ? 7.6 : 4.9, blickz + (h ? 7.9 : 6.6), blickx, .1, blickz + (h ? .15 : -.25), h ? 47 : 40); w.zeige(dt, 6);
    },
    hud(g, b, h) {
      const w0 = sp.wunsch, hoch = h > b; WORT(g, meld > 0 ? meldT : w0 ? FREI_TEXT[w0][0] : 'Fertig', b / 2, 36, hoch ? 25 : 28, meld > 0 ? '#ffe07a' : '#fff'); if (w0 && meld <= 0) WORT(g, FREI_TEXT[w0][1], b / 2, 60, hoch ? 12.5 : 15); for (let i = 0; i < wuensche.length; i++) { const x = b / 2 + (i - (wuensche.length - 1) / 2) * 27, v = sp.punkte[i]; kreis(g, x, 84, 11, 'rgba(42,20,32,.6)'); if (i === sp.punkte.length) { g.fillStyle = '#ffc21f'; g.beginPath(); g.moveTo(x, 84); g.arc(x, 84, 8, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * sp.anteil); g.fill(); } else kreis(g, x, 84, 7.5, v === undefined ? 'rgba(255,255,255,.3)' : v === 1 ? '#5fc070' : v ? '#e8b84a' : '#c06a6a'); }
      const bw = Math.min(b - 90, 330), x = (b - bw) / 2, y = h - 40; rinne(g, x, y, bw, 15); const sa = klemm(sp.spannung, 0, 1); fuellung(g, x, y, Math.max(15, bw * sa), 15, sa > .75 ? '#e0563a' : sa > .45 ? '#f0a93a' : '#6cc26a'); WORT(g, sa > .75 ? 'angespannt' : sa > .45 ? 'aufmerksam' : 'gelassen', b / 2, y - 9, 14);
      if (griff) { const [gx, gy] = griff, l = 92; g.strokeStyle = 'rgba(255,243,192,.55)'; g.lineWidth = 4; g.beginPath(); g.arc(gx, gy, l * .62, 0, 7); g.stroke(); kreis(g, gx, gy, 9, 'rgba(255,243,192,.5)'); kreis(g, gx + zug[0] * l, gy + zug[1] * l, 21, sp.gross > .6 ? 'rgba(255,154,60,.85)' : 'rgba(255,243,192,.85)'); }
    },
  };
}
