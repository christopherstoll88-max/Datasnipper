// Die sechs Spiele der Fohlenschule. Erst das Verhalten ohne Bilder, damit es sich rechnen und prüfen lässt, danach die Bühne dazu.
// Alle gehen mit einem Finger: halten, loslassen, ziehen. Mit Tasten: Leertaste halten, Pfeile ziehen.

/** Tempo, Länge der Zeitfenster, Gewicht eines Fehlers. Locken lässt Zeit, Spielen ist schneller, verzeiht aber mehr. */
const SCHUL_TAKT: Record<SchulArt, [number, number, number]> = { sanft: [.88, 1.3, 1], klar: [1, 1, 1], frech: [1.15, .92, .7] };
abstract class Schulspiel {
  uhr = 0; aus = false; fehler = 0; /** 0 gespitzt, 1 angelegt */ ohren = 0; /** 0 gelassen, 1 springt gleich weg */ unruhe = .1;
  /** Kurzer Zuruf für das Bild, gilt einen Schritt lang. gut: Farbe und Mimik dazu */
  meld = ''; gut = true; readonly tempo: number; readonly fenster: number; readonly streng: number; lang = 40; protected vorher = false;
  constructor(art: SchulArt, protected saat = 1) { [this.tempo, this.fenster, this.streng] = SCHUL_TAKT[art]; this.saat = Math.abs(Math.floor(saat)) % 99991 + 7; }
  protected wurf() { this.saat = (this.saat * 16807 + 11) % 2147483647; return this.saat / 2147483647; }
  protected ruf(t: string, gut: boolean) { this.meld = t; this.gut = gut; if (!gut) this.fehler++; }
  /** halt: Finger liegt auf. x: wie weit gezogen ist, -1 bis 1. */
  schritt(dt: number, halt: boolean, x: number) { if (this.aus) return; this.uhr += dt; this.meld = ''; this.tu(dt, halt, klemm(x, -1, 1)); this.vorher = halt; if (this.uhr > this.lang) this.aus = true; }
  protected abstract tu(dt: number, halt: boolean, x: number): void;
  /** Wie viel geschafft ist, 0 bis 1. */
  abstract get anteil(): number;
  get guete() { return klemm(this.anteil * (1 - .13 * this.streng * this.fehler), 0, 1); }
}

/** Halten heißt hingehen, je länger, desto schneller. Gehen die Ohren zurück, muss man stehen. */
class Vertrauensspiel extends Schulspiel {
  weit = 5.4; v = 0; mulmig = false; /** springt gerade weg */ scheut = 0; da = 0; private lauf = 0; private naechst = 1.3; private zuLang = 0; private ruhig = 0;
  protected tu(dt: number, halt: boolean) {
    this.lauf = halt ? this.lauf + dt : 0; const soll = halt && !this.da ? Math.min(1.2, .4 + .3 * this.lauf) * this.tempo : 0; this.v += klemm(soll - this.v, -dt * 5, dt * 2.2); this.scheut = Math.max(0, this.scheut - dt);
    if (this.weit <= .95) { this.da = halt ? Math.max(.01, this.da) : this.da + dt; this.ohren = 0; this.unruhe = Math.max(0, this.unruhe - dt * .2); if (this.da > 1.7) this.aus = true; return; }
    this.weit = Math.max(.95, this.weit - this.v * dt); if (!this.mulmig && (this.naechst -= dt * (.35 + this.v * 1.3)) <= 0) { this.mulmig = true; this.zuLang = this.ruhig = 0; }
    if (this.mulmig) {
      if (this.v > .12) this.zuLang += dt * (.6 + this.v * .6); else this.ruhig += dt; this.unruhe = klemm(.3 + this.zuLang, 0, 1);
      if (this.ruhig > .95 / this.fenster + .3) { this.mulmig = false; this.naechst = 1.1 + this.wurf() * 1.3; }
      else if (this.zuLang > .72 * this.fenster) { this.ruf('Zu schnell', false); this.weit = Math.min(5.4, this.weit + 1.4); this.scheut = .9; this.v = 0; this.mulmig = false; this.naechst = 1.2; this.lauf = 0; }
    } else this.unruhe = Math.max(.05, this.unruhe - dt * .5); this.ohren += ((this.mulmig || this.scheut > 0 ? 1 : 0) - this.ohren) * Math.min(1, dt * 9);
  }
  get anteil() { return this.da > 0 ? 1 : klemm((5.4 - this.weit) / 4.45, 0, 1) * .8; }
}

/** Der Kopf geht hoch und runter. Tippen, wenn er unten und ruhig ist. Manchmal tut er nur so. */
class Halfterspiel extends Schulspiel {
  /** 0 hoch, 1 tief */ kopf = 0; teil = 0; /** steigt nach jedem Handgriff kurz an */ griff = 0; private t = 1.4; private lage: 'hoch' | 'tief' | 'halb' = 'hoch'; lang = 36;
  protected tu(dt: number, halt: boolean) {
    this.t -= dt * (this.lage === 'hoch' ? this.tempo : 1); this.griff = Math.max(0, this.griff - dt * 1.4);
    if (this.t <= 0) { if (this.lage !== 'hoch') { this.lage = 'hoch'; this.t = 1.3 + this.wurf() * 1.5; } else { this.lage = this.wurf() < .38 ? 'halb' : 'tief'; this.t = this.lage === 'tief' ? .3 + .62 * this.fenster : .8; } }
    this.kopf += ((this.lage === 'tief' ? 1 : this.lage === 'halb' ? .45 : 0) - this.kopf) * Math.min(1, dt * 9); this.unruhe = Math.max(.05, this.unruhe - dt * .25); this.ohren = Math.max(0, this.ohren - dt * .8);
    if (this.teil > 3) { if (this.griff <= 0) this.aus = true; return; } if (!halt || this.vorher || this.griff > .55) return;
    if (this.kopf > .72) { this.teil++; this.griff = 1; this.lage = 'hoch'; this.t = 2 + this.wurf() * 1.4; this.ruf(['Die Nase ist drin', 'Ein Ohr', 'Beide Ohren', 'Schnalle zu'][this.teil - 1], true); }
    else { this.ruf('Zu früh', false); this.lage = 'hoch'; this.t = 1.9; this.ohren = 1; this.unruhe = Math.min(1, this.unruhe + .35); }
  }
  /** Der richtige Moment, 0 bis 1. */
  get ruhig() { return this.teil > 3 ? 0 : glatt(.5, .8, this.kopf); }
  get anteil() { return this.teil / 4; }
}

/** Nebeneinander gehen, obwohl das Fohlen bummelt, eilt und stehen bleibt. Ziehen stellt das eigene Tempo ein. */
class Fuehrspiel extends Schulspiel {
  /** wie weit der Mensch voraus ist, in Metern */ vor = .8; weg = 0; vf = 0; vm = 0; laune: 'bummelt' | 'geht' | 'eilt' | 'steht' = 'geht'; private t = 3; private gutT = 0; private zerr = 0; lang = 27;
  protected tu(dt: number, _halt: boolean, x: number) {
    if ((this.t -= dt * this.tempo) <= 0) { const l = (['bummelt', 'geht', 'eilt', 'steht'] as const).filter(q => q !== this.laune), n = Math.floor(this.wurf() * l.length); this.laune = l[n]; this.t = this.laune === 'steht' ? 2.2 : 3.2 + this.wurf() * 1.6; }
    const zug = this.vor > 1.5 ? .55 : 1, soll = { bummelt: .5, geht: 1, eilt: 1.65, steht: 0 }[this.laune] * zug; this.vf += klemm(soll - this.vf, -dt * 1.3, dt * 1.3); this.vm += klemm(1 + x - this.vm, -dt * 3.4, dt * 3.4); this.vor = klemm(this.vor + (this.vm - this.vf) * dt, -.5, 1.9); this.weg += this.vf * dt;
    // Der Strick reicht anderthalb Meter. Zu weit vorn zieht er, zu weit hinten tritt einem das Fohlen auf die Füße.
    if (this.straff < .6) this.gutT += dt; this.zerr = this.straff >= 1 ? this.zerr + dt : Math.max(0, this.zerr - dt * 2); if (this.zerr > 1.3 * this.fenster) { this.zerr = 0; this.ruf(this.vor > .8 ? 'Nicht ziehen' : 'Es überholt dich', false); }
    this.ohren += ((this.straff >= 1 ? 1 : 0) - this.ohren) * Math.min(1, dt * 5); this.unruhe = this.straff * .5;
  }
  /** 0 der Strick hängt durch, 1 und mehr: er ist straff oder liegt am Boden */
  get straff() { return Math.abs(this.vor - .8) / (.34 + .2 * this.fenster); }
  get anteil() { return klemm(this.gutT / (this.lang * .86), 0, 1); }
}

/** Das Bein in der Mitte halten, während das Fohlen mal hierhin und mal dorthin zieht. */
class Hufspiel extends Schulspiel {
  /** Auslenkung, ab 1 ist der Huf weg */ q = 0; huf = 0; sauber = 0; /** Zeit, bis das nächste Bein in der Hand liegt */ pause = 1.1; private zug = 0; private ziel = .5; private t = .8; lang = 38;
  protected tu(dt: number, _halt: boolean, x: number) {
    this.ohren = Math.max(0, this.ohren - dt); if (this.pause > 0) { this.pause -= dt; this.q *= 1 - Math.min(1, dt * 6); return; }
    if ((this.t -= dt * this.tempo) <= 0) { this.ziel = (this.wurf() < .5 ? -1 : 1) * (.45 + this.wurf() * .55); this.t = .9 + this.wurf() * 1.2; } this.zug += (this.ziel - this.zug) * Math.min(1, dt * 2.6);
    this.q += (this.zug * .95 / this.fenster + x * 1.7) * dt; const a = Math.abs(this.q); this.unruhe = klemm(a * .8, 0, 1); if (a > .6) this.ohren = Math.max(this.ohren, (a - .6) * 2);
    if (a >= 1) { this.ruf('Weg ist er', false); this.pause = 1.5; this.sauber = Math.max(0, this.sauber - .35); this.zug = 0; this.ohren = 1; } else if (a < .45) { this.sauber += dt / 3.4; if (this.sauber >= 1) { this.huf++; this.sauber = 0; this.pause = 1.2; this.zug = 0; this.ruf(['Vorne links', 'Hinten links', 'Hinten rechts', 'Vorne rechts'][this.huf - 1] + ' ist sauber', true); if (this.huf > 3) this.aus = true; } }
  }
  get anteil() { return Math.min(1, (this.huf + this.sauber * .8) / 4); }
}

type Longengang = 'steht' | 'schritt' | 'trab';
/** Gerufen wird, wenn das innere Ohr zuhört: kurz und munter für schneller, lang und ruhig für langsamer. */
class Longenspiel extends Schulspiel {
  readonly folge: Longengang[] = ['schritt', 'trab', 'schritt', 'trab', 'schritt', 'steht']; dran = 0; gang: Longengang = 'steht'; hoert = false; v = 0; w = 0; /** Länge des laufenden Rufs */ stimme = 0; /** nach einem Ruf zu sehen: das Wort */ wort = ''; punkte = 0; private t = 1.6; private amOhr = false; private gerufen = false; private warte = 0; lang = 40;
  /** true: Der nächste Gang ist schneller, also kurz rufen. */
  get kurz() { const r = ['steht', 'schritt', 'trab']; return r.indexOf(this.folge[this.dran]) > r.indexOf(this.gang); }
  protected tu(dt: number, halt: boolean) {
    this.warte += dt; if ((this.t -= dt * (this.hoert ? 1 : this.tempo)) <= 0) { this.hoert = !this.hoert; this.t = this.hoert ? .35 + .7 * this.fenster : 1.6 + this.wurf() * 1.5; }
    this.v += klemm({ steht: 0, schritt: 1, trab: 2.3 }[this.gang] - this.v, -dt * 1.8, dt * 1.8); this.w += this.v * dt / 2.75; this.ohren = Math.max(0, this.ohren - dt * .8); this.unruhe = Math.max(.05, this.unruhe - dt * .2); if (this.dran >= this.folge.length) { if (this.v < .05) this.aus = true; return; }
    if (halt && !this.vorher) { this.amOhr = this.hoert; this.stimme = 0; this.gerufen = false; } if (halt) this.stimme += dt;
    if (!this.gerufen && (halt ? this.stimme >= .5 : this.vorher)) { this.gerufen = true; this.rufe(this.stimme >= .5); }
    if (this.warte > 9) { this.warte = 0; this.weiter(); }
  }
  private weiter() { this.gang = this.folge[this.dran++]; this.hoert = false; this.t = 2.7 + this.wurf() * 1.3; }
  private rufe(lang: boolean) {
    const ziel = this.folge[this.dran]; this.wort = lang ? ziel === 'steht' ? 'Haaalt' : 'Scheeeritt' : ziel === 'trab' ? 'Te-rab!' : 'Komm!'; if (!this.amOhr) { this.ruf('Es hört gerade nicht her', false); this.ohren = .6; return; }
    if (lang === this.kurz) { this.ruf(lang ? 'Zu lang, es schläft ein' : 'Zu kurz, es wird munter', false); this.ohren = 1; this.unruhe = .8; return; } this.ruf(this.wort, true); this.punkte++; this.warte = 0; this.weiter();
  }
  get anteil() { return this.punkte / this.folge.length; }
}

/** Beim Ausatmen halten, beim Einatmen loslassen. So kommt man Atemzug für Atemzug höher. */
class Anreitspiel extends Schulspiel {
  /** 0 daneben, 1 Arm, 2 Bauch, 3 sitzt, 4 bis 6 Schritte */ stufe = 0; atem = 0; aus1 = false; spannung = .1; private deck = 0; private zeitAus = 0; lang = 40; private mitte = .46;
  get dauer() { return 3.5 / this.tempo; }
  protected tu(dt: number, halt: boolean) {
    this.atem += dt / this.dauer; const aus = this.atem > this.mitte; if (this.atem >= 1) { this.atem -= 1; if (this.stufe < 6 && this.zeitAus && this.deck / this.zeitAus > .88 - .23 * this.fenster) { this.stufe++; this.ruf(['Arm auf den Rücken', 'Bauch über den Sattel', 'Du sitzt', 'Ein Schritt', 'Zwei Schritte', 'Drei Schritte'][this.stufe - 1], true); } this.deck = this.zeitAus = 0; if (this.stufe > 5) this.aus = true; }
    this.aus1 = aus; if (aus) { this.zeitAus += dt; if (halt) this.deck += dt; } this.spannung = klemm(this.spannung + dt * (!aus && halt ? 1.05 / this.fenster : -.24), 0, 1); this.unruhe = this.spannung; this.ohren += ((this.spannung > .6 ? 1 : 0) - this.ohren) * Math.min(1, dt * 6);
    if (this.spannung >= 1) { this.ruf('Zu hastig', false); this.spannung = .25; this.stufe = Math.max(0, this.stufe - 1); this.deck = 0; }
  }
  /** Brustkorb, 0 leer bis 1 voll. */
  get brust() { return this.atem < this.mitte ? glatt(0, 1, this.atem / this.mitte) : 1 - glatt(0, 1, (this.atem - this.mitte) / (1 - this.mitte)); }
  get anteil() { return this.stufe / 6; }
}
const SCHULSPIELE = [Vertrauensspiel, Halfterspiel, Fuehrspiel, Hufspiel, Longenspiel, Anreitspiel];

// ---------------------------------------------------------------- Die Bühne: Pferd und Mensch reagieren sichtbar

/** Strick zwischen zwei Punkten. durch: wie weit er in der Mitte durchhängt. */
class Strick3 {
  private m: THREE.Mesh; constructor(private sz: THREE.Scene, farbe = '#d8c49a') { this.m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: farbe, roughness: .85 })); this.m.castShadow = true; this.m.frustumCulled = false; sz.add(this.m); }
  lege(a: THREE.Vector3, b: THREE.Vector3, durch: number) { const l = Array.from({ length: 9 }, (_, i) => { const u = i / 8, q = new THREE.Vector3().lerpVectors(a, b, u); q.y = Math.max(.03, q.y - 4 * u * (1 - u) * durch); return q; }); this.m.geometry.dispose(); this.m.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(l), 16, .011, 5); }
  weg() { this.m.geometry.dispose(); this.sz.remove(this.m); }
}
/** Bild des Fohlens in seiner Größe, auch wenn pferdBild sie noch nicht kennt. Unter den Sattel kommt es nur in der letzten. */
const schulBild = (p: Pferd, hoechstens = 9): PferdBild => { const f = Math.min(hoechstens, fohlenBild(p)); return { ...pferdBild(p), fohlen: f || undefined, groesse: p.groesse * (1 - .045 * f) }; };
/** Hand an einen Weltpunkt führen, nachdem die Haltung steht. */
const greifZu = (m: MenschFigur, rechts: boolean, ort: THREE.Vector3, griff: Griff = 'greift') => { m.updateWorldMatrix(true, false); const q = m.worldToLocal(ort.clone()).divideScalar(m.mass); arm(m, rechts, [q.x, q.y, q.z], [-.5, -.8, .8], griff); };

function miniSchule(s: Spielstand, p: Pferd, i: number, art: SchulArt, ende: MiniEnde): Mini {
  const sp = new SCHULSPIELE[i](art, s.tag * 31 + schuleVon(p).stand[i] * 7 + p.id.charCodeAt(1)), stall = i === 1 || i === 3, jz = jahreszeit(s), w = stall ? new MiniWelt(660, 1, 'sonne') : new MiniWelt(klemm(s.min, 420, 1080), jz, s.wetter), altJ = JZ3, PF = i === 4 ? 2.3 : 3.4;
  if (stall) { w.sz.add(stallGasse()); w.licht.nebel.near = 90; }
  else { JZ3 = jz; w.sz.add(i === 2 ? gegendNetz(GEGEND.dorf, 24, 2.3) : gegendNetz(GEGEND.platz, 6, 5.2)); JZ3 = altJ; if (i !== 2) { const zaun = new Form(), N = 18; for (let k = 0; k < N; k++) { const a = k / N * Math.PI * 2, b = (k + 1) / N * Math.PI * 2; if (Math.sin(a) < .75 || i === 4) zaun3(zaun, [Math.cos(a) * PF, 0, Math.sin(a) * PF], [Math.cos(b) * PF, 0, Math.sin(b) * PF], 'holz'); } w.sz.add(zaun.gruppe()); } }
  const pb: PferdBild = i === 5 ? { ...schulBild(p, 1.2), zeug: zeugAm(p, true) } : schulBild(p), f = new PferdFigur(pb, pferdFein()), m = new MenschFigur({ hose: i === 5 ? '#efe8d8' : '#c9b48a', ...ichBild(s, i === 5) }, menschFein()), herz = new Funken(w.sz, '#ff9ab0', .2, 24), hauch = new Funken(w.sz, '#ffffff', .22, 30), strick = i === 2 || i === 4 ? new Strick3(w.sz) : null; w.sz.add(f, m); f.faerbe(pb, (100 - p.bed.sauber) / 160); f.halfter.visible = i > 1;
  const kopfOrt = new THREE.Vector3(), hand = new THREE.Vector3(), maul = new THREE.Vector3(), huf3 = new THREE.Vector3(), reiter = i === 5 ? reiterAuf(f, ichBild(s, true)) : null; if (reiter) reiter.visible = false;
  // Halfter in der Hand, bis es sitzt; Hufkratzer für die Hufe
  const ding = new Form(); if (i === 1) { const ring = (r: number, y: number, kipp: number) => ding.rohr('stoff', p.halfter, Array.from({ length: 7 }, (_, k): V3 => { const a = k / 6 * Math.PI * 2; /* Kürzere Stücke fallen auf der Stufe niedrig weg */ return [Math.cos(a) * r, y + Math.sin(a) * kipp, Math.sin(a) * r]; }), .007, 6); ring(.075, -.03, 0); ring(.09, -.17, 0); for (const k of [1, -1]) ding.stab('stoff', p.halfter, [.0375 * k, -.03, .065 * k], [.045 * k, -.17, .078 * k], .007, 6); } else if (i === 3) { ding.stab('stoff', '#c0392b', [0, 0, 0], [.09, 0, 0], .013, 6); ding.stab('metall', '#8f98a0', [.09, 0, 0], [.13, -.03, 0], .006, 5); } const dg = ding.gruppe(); if (i === 1 || i === 3) w.sz.add(dg);
  let zeit = 0, halt = false, griff: [number, number] | null = null, zug = 0, tx = 0, zu = 0, meld = 0, meldT = '', gut = true, ph = 0, mph = 0, x = 0, weg5 = 0, geht5 = 0, teil5 = 0, drueckt = false, vorbei = false; const taste = new Set<string>(), st = SCHULSTUFEN[i], name = (t: string) => t.replace(/\{p\}/g, p.name);
  const laune = (o: Partial<PferdStimmung> = {}): PferdStimmung => ({ zufrieden: klemm(.8 - sp.unruhe - sp.ohren, 0, 1), neugierig: .5, muede: 0, hungrig: 0, aengstlich: klemm(sp.unruhe * .8 - .1, 0, 1), genervt: sp.ohren, verspielt: art === 'frech' ? .45 : .1, krank: 0, ...o });
  const orte = () => { f.updateWorldMatrix(true, true); f.knochen[3].getWorldPosition(kopfOrt); f.knochen[3].localToWorld(maul.set(...f.gebiss).setZ(0)); };
  const szenen: ((dt: number, h: boolean) => void)[] = [
    (dt, h) => { // Vertrauen: Das Fohlen sieht der Kamera entgegen, der Mensch kommt von vorn
      const q = sp as Vertrauensspiel, z0 = -1.5, sch = q.scheut > 0 ? Math.sin(Math.min(1, q.scheut / .9) * Math.PI) : 0, mz = z0 + .55 + q.weit * .56; ph += dt * (sch > .1 ? 1.9 : 0); f.position.set(.08 + sch * .25, 0, z0 - sch * .45 + .34 * glatt(.2, 1.1, q.da)); f.rotation.y = -Math.PI / 2 + .42 + sch * .7; f.pose({ gang: sch > .12 ? 'galopp' : 'steht', phase: ph, stimmung: laune({ neugierig: q.da ? 1 : .6 }), zu: [-.13, mz], kopf: q.da ? -.22 * Math.min(1, q.da * 2) : 0 }, zeit); orte();
      mph += q.v * .62 * dt * 1.25; m.position.set(-.13, 0, mz); m.rotation.y = Math.PI / 2; m.pose(q.v > .1 ? 'geht' : 'steht', mph, zeit); if (q.da > .25) greifZu(m, true, hand.copy(maul).add(new THREE.Vector3(.02, -.06, .05)), 'offen'); w.schau(h ? .8 : 1.7, h ? 1.5 : 1.35, mz + (h ? 2.2 : 1.9), h ? .1 : -.1, h ? .52 : .5, misch(z0, mz, h ? .3 : .35), h ? 40 : 38);
    },
    (dt, h) => { // Halfter: nah am Kopf
      const q = sp as Halfterspiel; f.position.set(0, 0, -.35); f.rotation.y = -.75; f.pose({ gang: 'steht', phase: 0, kopf: misch(.2, -.34, q.kopf), stimmung: laune(), zu: [.9, .8], seit: q.kopf < .3 ? Math.sin(zeit * 2.3) * .12 : 0 }, zeit); f.halfter.visible = q.teil > 0; orte();
      m.position.set(maul.x + .25, 0, maul.z + .27); m.position.y = -.04; m.rotation.y = Math.PI - .85; m.pose('steht', 0, zeit); const nah = Math.max(q.griff, q.ruhig * .55); hand.set(misch(m.position.x - .13, maul.x, nah), misch(.62, maul.y + .02, nah), misch(m.position.z - .1, maul.z + .03, nah)); greifZu(m, true, hand); greifZu(m, false, hand.clone().add(new THREE.Vector3(-.04, .03, -.1))); dg.visible = q.teil < 1; m.knochen[6].getWorldPosition(dg.position); dg.rotation.set(.75, 0, -.35); w.schau(maul.x + (h ? .1 : .3), h ? .92 : .8, maul.z + (h ? 2.15 : 1.75), maul.x + (h ? -.02 : -.1), h ? .62 : .6, -.1, h ? 40 : 36);
    },
    (dt, h) => { // Führen: nebeneinander die Dorfstraße entlang
      const q = sp as Fuehrspiel, g: Gang = q.vf < .06 ? 'steht' : q.vf < 1.25 ? 'schritt' : 'trab', k = .72, fx = q.weg * k; ph += taktVor(g, f.bild.groesse || 1, q.vf * k, dt); f.position.set(fx, 0, -.12); f.rotation.y = .04 * Math.sin(zeit); f.pose({ gang: g, phase: ph, stimmung: laune({ neugierig: q.laune === 'steht' ? 0 : .4, hungrig: q.laune === 'steht' ? .6 : 0 }), kopf: q.straff >= 1 && q.vor > .8 ? .2 : q.laune === 'steht' && q.vf < .3 ? -.5 : 0, zu: [fx + 1, .4] }, zeit); orte();
      mph += q.vm * k * dt * 1.25; m.position.set(fx + .2 + q.vor * k, 0, .42); m.rotation.y = 0; m.pose(q.vm > .08 ? 'geht' : 'steht', mph, zeit); m.updateWorldMatrix(true, true); greifZu(m, false, hand.set(m.position.x + .02, .52, m.position.z - .17)); strick!.lege(hand, maul, .3 * klemm(1.15 - (q.vor > .8 ? q.straff : -q.straff * .4), 0, 1.4)); w.schau(fx + (h ? 1.5 : .8), h ? 1.25 : 1.2, h ? 4.3 : 3.7, fx + (h ? .42 : .45), h ? .6 : .55, 0, h ? 38 : 36);
    },
    (dt, h) => { // Hufe: erst die linke Seite, dann die rechte
      const q = sp as Hufspiel, n = Math.min(3, q.huf), links = n < 2, vorn = n === 0 || n === 3, b = links ? vorn ? 10 : 17 : vorn ? 7 : 13, hoch = q.pause > 0 ? 0 : 1; x += (hoch - x) * Math.min(1, dt * 6); f.position.set(0, 0, 0); f.rotation.y = links ? Math.PI : 0; f.pose({ gang: 'steht', phase: 0, stimmung: laune(), zu: [m.position.x, m.position.z], seit: q.ohren > .3 ? .1 : 0 }, zeit);
      const ruck = q.q * .22, k = f.knochen; if (vorn) { k[b].rotation.z += x * (.62 + ruck); k[b + 1].rotation.z -= x * (1.75 - ruck); k[b + 2].rotation.z -= x * .5; } else { k[b].rotation.z += x * (.8 + ruck * .6); k[b + 1].rotation.z -= x * (.2 - ruck); k[b + 2].rotation.z -= x * (1.35 - ruck); k[b + 3].rotation.z -= x * .5; } orte(); k[vorn ? b + 2 : b + 3].getWorldPosition(huf3);
      const dir = f.rotation.y ? -1 : 1, vx = huf3.x - dir * .27; m.position.set(m.position.x === 0 ? vx : misch(m.position.x, vx, Math.min(1, dt * 5)), 0, .4); m.rotation.y = dir < 0 ? Math.PI - .3 : .3; m.pose('steht', 0, zeit); m.knochen[0].position.y = .56; m.knochen[0].rotation.z = -.3; m.knochen[1].rotation.z -= .3; m.knochen[3].rotation.z += .2; fuss(m, true, .2, .15, 0, 0, .2, [1, 0, .4]); fuss(m, false, -.24, .13, .03, -.35, .1, [1, -.5, .1]); if (x > .4) { const rub = Math.sin(zeit * 9) * .02 * +(q.pause <= 0 && Math.abs(q.q) < .45); greifZu(m, dir > 0, hand.copy(huf3).add(new THREE.Vector3(dir * .02, -.05, .03))); dg.position.copy(huf3).add(new THREE.Vector3(-dir * .13 + rub, .07, .06)); greifZu(m, dir < 0, dg.position); dg.rotation.set(0, dir > 0 ? 0 : Math.PI, -.35); } dg.visible = x > .4; w.schau(huf3.x * .5 + (h ? 0 : .3), h ? .78 : .7, h ? 3.1 : 2.4, huf3.x * .5, h ? .5 : .45, 0, h ? 38 : 36);
    },
    (dt, h) => { // Longe: der Mensch in der Mitte, das Fohlen auf dem Kreis
      const q = sp as Longenspiel, R = 1.32, g: Gang = q.v < .06 ? 'steht' : q.v < 1.5 ? 'schritt' : 'trab', a = 1.2 - q.w; ph += taktVor(g, f.bild.groesse || 1, q.v * R / 2.75, dt); f.position.set(Math.cos(a) * R, 0, Math.sin(a) * R); f.rotation.y = -a + Math.PI / 2 + .06; f.pose({ gang: g, phase: ph, stimmung: laune({ neugierig: q.hoert ? 1 : 0, zufrieden: .5 }), zu: q.hoert ? [0, 0] : [Math.cos(a) * 4, Math.sin(a) * 4], seit: q.hoert ? -.3 : .06, kopf: q.hoert ? -.12 : .04 }, zeit); orte();
      m.position.set(0, 0, 0); m.rotation.y = -Math.atan2(kopfOrt.z, kopfOrt.x) + .1; m.pose('steht', 0, zeit); m.spricht = halt && q.stimme > 0 ? 1 : Math.max(0, m.spricht - dt * 3); greifZu(m, true, hand.set(maul.x, 0, maul.z).normalize().multiplyScalar(.24).setY(.6)); strick!.lege(hand, maul, .28 + .1 * q.unruhe); w.schau(0, h ? 3.7 : 2.5, h ? 5.6 : 4.4, 0, h ? .2 : .25, h ? .1 : -.1, h ? 45 : 38);
    },
    (dt, h) => { // Anreiten: danebenstehen, auflegen, sitzen, drei Schritte
      const q = sp as Anreitspiel, r = reiter!; if (q.stufe > teil5 && q.stufe > 3) geht5 = 1.1; teil5 = q.stufe; if (geht5 > 0) { geht5 -= dt; weg5 += dt * .55; ph += taktVor('schritt', f.bild.groesse || 1, .55, dt); } f.position.set(-weg5 + .5, 0, 0); f.rotation.y = Math.PI; f.pose({ gang: geht5 > 0 ? 'schritt' : 'steht', phase: ph, stimmung: laune({ neugierig: .7 }), zu: q.stufe < 3 ? [m.position.x + .2, .7] : [f.position.x, .4], kopf: q.aus1 ? -.1 : .05 }, zeit);
      orte(); const sitz = f.sitz.getWorldPosition(new THREE.Vector3()), oben = q.stufe > 2, auf = oben ? 0 : q.stufe === 2 ? 1 : 0; r.visible = oben; m.visible = !oben; x += (auf - x) * Math.min(1, dt * 5); if (oben) sitzPose(r, { gang: geht5 > 0 ? 'schritt' : 'steht', phase: ph, pferd: f }, zeit, dt); else {
        m.position.set(sitz.x, x * (sitz.y + .02 - .93 * m.mass), misch(.46, .27, x)); m.rotation.y = Math.PI / 2; m.pose('steht', 0, zeit); if (x > .05) { m.knochen[1].rotation.z -= 1.35 * x; m.knochen[3].rotation.z += .5 * x; if (x > .6) for (const re of [true, false]) greifZu(m, re, hand.set(sitz.x + (re ? .11 : -.11), sitz.y - .06, -.24), 'locker'); } else if (q.stufe === 1) for (const re of [true, false]) greifZu(m, re, hand.set(sitz.x + (re ? .12 : -.1), sitz.y + .03, -.02), 'locker'); else if (halt) greifZu(m, true, hand.set(sitz.x, sitz.y, .12), 'offen'); }
      if (q.aus1 && Math.random() < dt * 9) hauch.dazu(maul.x - .08, maul.y, maul.z, .25); w.schau(f.position.x + (h ? -.55 : -.7), h ? 1.15 : 1.05, h ? 4.0 : 3.1, f.position.x - .12, h ? .72 : .66, 0, h ? 40 : 37);
    },
  ];
  /** Die Anzeige unten: für jedes Spiel nur das, was man gerade braucht. */
  const anzeige: ((g: G, b: number, h: number) => void)[] = [
    (g, b, h) => { const a = klemm(sp.ohren > .5 ? .55 + sp.unruhe * .45 : sp.unruhe * .8, 0, 1), bw = Math.min(b - 90, 330), x0 = (b - bw) / 2, y = h - 40; rinne(g, x0, y, bw, 15); fuellung(g, x0, y, Math.max(15, bw * a), 15, a > .55 ? '#e0563a' : a > .3 ? '#f0a93a' : '#6cc26a'); WORT(g, (sp as Vertrauensspiel).da ? 'Loslassen und warten' : a > .55 ? 'Ohren zurück' : 'gelassen', b / 2, y - 10, 15, a > .55 ? '#ffd0a0' : '#fff'); },
    (g, b, h) => { const q = sp as Halfterspiel, r = 40, y = h - 74; kreis(g, b / 2, y, r + 5, '#3d1a12'); kreis(g, b / 2, y, r, '#6e3a1e'); kreis(g, b / 2, y, Math.max(3, r * q.ruhig), q.ruhig > .85 ? '#6cc26a' : '#f0a93a'); g.strokeStyle = 'rgba(255,243,192,.8)'; g.lineWidth = 4; g.beginPath(); g.arc(b / 2, y, r * .82, 0, 7); g.stroke(); for (let k = 0; k < 4; k++) kreis(g, b / 2 + (k - 1.5) * 22, h - 17, 6.5, k < q.teil ? '#5fc070' : 'rgba(255,255,255,.4)'); },
    (g, b, h) => { const q = sp as Fuehrspiel, y = h - 62, l = Math.min(b - 110, 250), a = b / 2 - l / 2, e = a + l * klemm(.5 + (q.vor - .8) * .5, .12, 1), f0 = q.straff >= 1 ? '#e0563a' : q.straff > .6 ? '#f0a93a' : '#f7e3b0', tief = q.vor > .8 ? 34 * klemm(1 - q.straff, 0, 1) : 34 + 10 * Math.min(1, q.straff); for (const [w0, fa] of [[11, '#3d1a12'], [6, f0]] as [number, string][]) { g.strokeStyle = fa; g.lineWidth = w0; g.lineCap = 'round'; g.beginPath(); g.moveTo(a, y); g.quadraticCurveTo((a + e) / 2, y + tief * 2, e, y); g.stroke(); } kreis(g, a, y, 9, '#3d1a12'); kreis(g, a, y, 6, '#c98a4b'); kreis(g, e, y, 9, '#3d1a12'); kreis(g, e, y, 6, s.jacke); WORT(g, q.vor < .8 && q.straff > .6 ? 'Schneller' : q.straff > .6 ? 'Langsamer' : 'So ist es gut', b / 2, y - 16, 15, q.straff >= 1 ? '#ffd0a0' : '#fff'); },
    (g, b, h) => { const q = sp as Hufspiel, bw = Math.min(b - 70, 320), x0 = (b - bw) / 2, y = h - 52, mi = b / 2 + q.q * bw * .46; rinne(g, x0, y, bw, 18); rr(g, b / 2 - bw * .207, y, bw * .414, 18, 9, '#6cc26a'); const r = 15, an = Math.abs(q.q) < .45; kreis(g, mi, y + 9, r + 3, '#3d1a12'); kreis(g, mi, y + 9, r, an ? '#fff3c0' : '#e0563a'); g.fillStyle = '#5fc070'; g.beginPath(); g.moveTo(mi, y + 9); g.arc(mi, y + 9, r - 3, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * q.sauber); g.fill(); for (let k = 0; k < 4; k++) kreis(g, b / 2 + (k - 1.5) * 22, h - 13, 6, k < q.huf ? '#5fc070' : 'rgba(255,255,255,.4)'); WORT(g, q.pause > 0 ? 'Bein aufnehmen' : an ? 'Ruhig halten' : 'Dagegenhalten', b / 2, y - 12, 15); },
    (g, b, h) => { const q = sp as Longenspiel, ziel = q.folge[q.dran], y = h - 58, bw = 150; if (!ziel) return; rr(g, b / 2 - bw / 2 - 3, y - 27, bw + 6, 47, 23, '#3d1a12'); rr(g, b / 2 - bw / 2, y - 24, bw, 41, 20, q.hoert ? '#fff3c0' : '#b9a684'); if (drueckt) { g.save(); g.beginPath(); g.roundRect(b / 2 - bw / 2, y - 24, bw, 41, 20); g.clip(); g.fillStyle = q.kurz ? '#f0a93a' : '#6cc26a'; g.fillRect(b / 2 - bw / 2, y - 24, bw * klemm(q.stimme / .5, 0, 1), 41); g.restore(); } g.textAlign = 'center'; g.font = '21px Lilita,"Arial Black",sans-serif'; g.fillStyle = '#3d1a12'; g.fillText(ziel === 'trab' ? 'Te-rab!' : ziel === 'steht' ? 'Haaalt' : q.gang === 'trab' ? 'Scheeeritt' : 'Komm!', b / 2, y + 4); WORT(g, q.hoert ? q.kurz ? 'Kurz rufen' : 'Lang rufen, halten' : 'Warte auf das Ohr', b / 2, y - 37, 15, q.hoert ? '#ffe07a' : '#fff'); for (let k = 0; k < q.folge.length; k++) kreis(g, b / 2 + (k - 2.5) * 20, h - 17, 6, k < q.dran ? '#5fc070' : 'rgba(255,255,255,.4)'); },
    (g, b, h) => { const q = sp as Anreitspiel, y = h - 80, r = 22 + 24 * q.brust; kreis(g, b / 2, y, 51, 'rgba(42,20,32,.45)'); kreis(g, b / 2, y, r + 4, '#3d1a12'); kreis(g, b / 2, y, r, q.aus1 ? '#6cc26a' : '#9ec4dc'); if (drueckt) { g.strokeStyle = q.aus1 ? '#fff3c0' : '#e0563a'; g.lineWidth = 5; g.beginPath(); g.arc(b / 2, y, 51, 0, 7); g.stroke(); } const bw = Math.min(b - 150, 200); rinne(g, (b - bw) / 2, h - 20, bw, 10); fuellung(g, (b - bw) / 2, h - 20, Math.max(10, bw * q.spannung), 10, q.spannung > .6 ? '#e0563a' : '#f0a93a'); WORT(g, q.aus1 ? 'Atmet aus: halten' : 'Atmet ein: loslassen', b / 2, y - 60, 15, q.aus1 ? '#d8f5c8' : '#fff'); },
  ];
  return {
    titel: `${st.name} mit ${p.name}`, hilfe: name(st.tut), knopf: 'Ohne Spiel üben', ende, weg: () => { vorbei = true; strick?.weg(); w.weg(); },
    druck(px, py, neu) { if (px < -900) { halt = true; return; } if (neu || !griff) { griff = [px, py]; halt = true; zug = 0; return; } zug = klemm((px - griff[0]) / 90, -1, 1); }, los() { halt = false; griff = null; zug = 0; },
    taste(c) { if (/^(Space|Arrow(Up|Left|Right)|Key[WAD]|Enter)$/.test(c)) { taste.add(c); return true; } return false; }, tasteLos(c) { taste.delete(c); },
    bild(dt) {
      zeit += dt; const links = taste.has('ArrowLeft') || taste.has('KeyA'), rechts = taste.has('ArrowRight') || taste.has('KeyD'), an = halt || taste.has('Space') || taste.has('ArrowUp') || taste.has('KeyW') || taste.has('Enter'); tx += ((rechts ? 1 : 0) - (links ? 1 : 0) - tx) * Math.min(1, dt * 7); const alt = halt; halt = an; sp.schritt(Math.min(dt, .05), an, griff ? zug : tx);
      if (sp.meld) { meldT = sp.meld; gut = sp.gut; meld = 1.2; if (gut) for (let k = 0; k < 6; k++) herz.dazu(kopfOrt.x, kopfOrt.y + .1, kopfOrt.z, .7); } meld -= dt; if (sp.aus && !zu) { zu = zeit; if (sp.guete >= .4) for (let k = 0; k < 14; k++) herz.dazu(kopfOrt.x, kopfOrt.y, kopfOrt.z, 1); setTimeout(() => { if (!vorbei) ende(+sp.guete.toFixed(3)); }, 1300); }
      for (const q of [m, reiter]) if (q) { q.blickZu = [kopfOrt.x, kopfOrt.y, kopfOrt.z]; q.miene = zu ? { art: sp.guete >= .7 ? 'lacht' : sp.guete >= .4 ? 'freut' : 'sorgt', st: 1 } : meld > 0 ? { art: gut ? 'freut' : 'staunt', st: 1 } : { art: sp.ohren > .5 ? 'sorgt' : 'ruhig', st: .8 }; }
      drueckt = an; szenen[i](dt, hochkant()); halt = alt; herz.schritt(dt, -.3); hauch.schritt(dt, -.15); w.zeige(dt, 5);
    },
    hud(g, b, h) { strecke3(g, b, sp.anteil); if (zu) WORT(g, sp.guete >= .7 ? 'Sehr gut' : sp.guete >= .4 ? 'Geschafft' : 'Morgen noch einmal', b / 2, 70, 27, '#ffe9a0'); else { if (meld > 0) WORT(g, meldT, b / 2, 70, 24, gut ? '#ffe07a' : '#ffb59a'); anzeige[i](g, b, h); } },
  };
}
