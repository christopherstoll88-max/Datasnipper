// Bewegung auf dem Hof: Wege, Herde, Team, Besucher, Kinder und Hoftiere. Gilt für den eigenen Hof und für Höfe, die man besucht.

const FLACH = new Set<string>(['koppel', 'wiese', 'platz', 'paddock', 'parkplatz', 'tplatz', 'gelaende', 'feld', 'reitbahn', 'park', 'weg']);
interface Laeufer { x: number; z: number; blick: number; ziel: [number, number][]; warte: number; phase: number }
const laeufer = (x: number, z: number, blick = -Math.PI / 2): Laeufer => ({ x, z, blick, ziel: [], warte: Math.random() * 3, phase: Math.random() });
const dreheZu = (l: { blick: number }, a: number, dt: number, v = 8) => { const d = a - l.blick; l.blick += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * v); };
const richtung = (dx: number, dz: number) => Math.atan2(-dz, dx);
const istFest = (s: Spielstand, x: number, z: number) => s.bauten.some(b => !FLACH.has(b.art) && x > b.x - .12 && x < b.x + b.w + .12 && z > b.y - .12 && z < b.y + b.h + .12);
const sicht = (s: Spielstand, a: [number, number], b: [number, number]) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(d / .22); for (let i = 1; i < n; i++) if (istFest(s, a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n)) return false; return true; };
/** Kürzester Weg um die Gebäude herum, danach geglättet. */
function wegVon(s: Spielstand, ax: number, az: number, zx: number, zz: number): [number, number][] {
  if (sicht(s, [ax, az], [zx, zz])) return [[zx, zz]]; const br = breite(s), n = br + 1, voll = new Set<number>(); for (const b of s.bauten) if (!FLACH.has(b.art)) for (let i = b.x; i < b.x + b.w; i++) for (let k = b.y; k < b.y + b.h; k++) voll.add(k * n + i);
  const kl = (v: number, m: number) => klemm(Math.floor(v), 0, m), st = kl(az, 15) * n + kl(ax, br - 1), ende = kl(zz, 15) * n + kl(zx, br - 1), von = new Map<number, number>([[st, -1]]), q = [st];
  for (let i = 0; i < q.length && q[i] !== ende; i++) { const k = q[i], x = k % n, z = (k - x) / n; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = x + a, v = z + b, m = v * n + u; if (u < 0 || v < 0 || u >= br || v > 15 || von.has(m) || voll.has(m) && m !== ende) continue; von.set(m, k); q.push(m); } }
  const roh: [number, number][] = [[zx, zz]]; let k = von.get(ende); while (k !== undefined && k >= 0 && von.get(k)! >= 0) { roh.unshift([k % n + .5, Math.floor(k / n) + .5]); k = von.get(k); }
  const w: [number, number][] = []; let p: [number, number] = [ax, az]; for (let i = 0; i < roh.length;) { let j = roh.length - 1; while (j > i && !sicht(s, p, roh[j])) j--; w.push(p = roh[j]); i = j + 1; } return w;
}
/** Ein Schritt auf dem Weg. Liefert true, sobald das Ziel erreicht ist. */
function geh(l: Laeufer, dt: number, v: number, takt = .85): boolean {
  if (!l.ziel.length) return true; const [zx, zz] = l.ziel[0], dx = zx - l.x, dz = zz - l.z, d = Math.hypot(dx, dz), w = v * dt; if (d <= w) { l.x = zx; l.z = zz; l.ziel.shift(); } else { l.x += dx / d * w; l.z += dz / d * w; } if (d > .02) dreheZu(l, richtung(dx, dz), dt); l.phase += Math.min(d, w) * takt; return !l.ziel.length;
}
const WOHIN: Record<Rolle, Bauart[]> = { pflege: ['stall', 'marstall', 'zucht', 'koppel', 'mist', 'wasser'], lehrer: ['platz', 'halle', 'sattel', 'koppel'], meister: ['stall', 'heuboden', 'estall', 'sattel'], bereiter: ['platz', 'reitbahn', 'tplatz', 'gelaende', 'halle'], arzt: ['stall', 'zucht', 'estall'], landwirt: ['wiese', 'feld', 'heuboden'], verwalter: ['gutshaus', 'park'], planer: ['tplatz', 'gutshaus', 'park'], kutscher: ['remise', 'marstall'], koch: ['gutshaus', 'stueb', 'haus'], gaertner: ['park', 'beet' as Bauart, 'rosenbogen' as Bauart, 'baum'] };

// ---------------------------------------------------------------- Herde

/** Ein Pferd auf der Weide oder in der Box. tut und dauer: wie lange die Ruhebewegung schon läuft und wie lange sie dauern soll. mit: Partner bei der Fellpflege, platz: wo und wie herum es dafür steht. */
interface Weidepferd extends Laeufer { b: string; v: number; dreh: number; tempo: number; ruhe?: Ruhe; tut: number; dauer: number; zuletzt?: Ruhe; mit?: string; platz?: [number, number, number]; bock: number; geht: number }
const weidepferd = (x: number, z: number, blick: number, b: string): Weidepferd => ({ ...laeufer(x, z, blick), b, v: 0, dreh: 0, tempo: .6, tut: 0, dauer: 1 + Math.random() * 6, bock: 0, geht: 0 });
const RUHE_DAUER: Record<Ruhe, [number, number]> = { grasen: [10, 26], doesen: [16, 45], waelzen: [WAELZ_DAUER, WAELZ_DAUER], fellpflege: [12, 26], schuetteln: [2.2, 2.4], scharren: [3, 6], kratzen: [3, 6], fliegen: [5.2, 10.4], gaehnen: [4, 4.2], flehmen: [5, 7], liegen: [25, 70], schauen: [5, 12] };
/** Was ein Pferd als Nächstes tut, ausgelost nach Laune, Uhrzeit, Wetter und Nachbarschaft. Ohne Ergebnis steht es einfach da. */
function ruheWahl(p: Pferd, st: PferdStimmung, o: { min: number; wetter: Wetter; jz: number; box?: boolean; frei?: boolean; freund?: boolean; zuletzt?: Ruhe }, los = Math.random()): Ruhe | undefined {
  const nass = o.wetter === 'regen' || o.wetter === 'gewitter', schnee = o.wetter === 'schnee', nacht = o.min > 1200 || o.min < 330, hell = !nass && !schnee && !nacht, warm = hell && o.wetter !== 'nebel' && (o.jz === 1 ? 1 : o.jz === 3 ? 0 : .35), ruhig = 1 - st.aengstlich, w = !o.box;
  const g: [Ruhe | undefined, number][] = [[undefined, nass ? 5 : 1.4], ['doesen', (.4 + 6 * st.muede + (nass ? 1.2 : 0)) * ruhig], ['schauen', (.7 + 2 * st.neugierig + 4 * st.aengstlich) * (nacht ? .3 : 1)], ['gaehnen', .25 + 1.3 * st.muede], ['schuetteln', .3 + (nass ? 1.6 : 0)], ['flehmen', p.art === 'Hengst' ? .5 : .15], ['fliegen', (warm || 0) * (1.3 + st.genervt)], ['scharren', o.box ? 0 : .08 + 1.6 * st.hungrig + .7 * st.genervt + (schnee ? 1.4 : 0)], ['kratzen', w ? .4 : 0],
    ['grasen', w ? (p.bed.futter > 95 && !st.hungrig ? 2 : 6 + 5 * st.hungrig) * (nacht ? .25 : nass ? .5 : 1) * (1 - st.krank * .7) : 0], ['liegen', w && !nass && !schnee ? (.1 + 2.2 * st.muede + (p.fohlen ? .7 : 0) + st.krank) * ruhig : 0], ['waelzen', w && hell && o.frei ? .35 + .4 * st.verspielt + (p.bed.sauber > 60 ? .25 : 0) : 0], ['fellpflege', w && o.freund && !nass ? 1.1 * ruhig * (1 - st.genervt) * (1 - st.krank) : 0]];
  let summe = 0; for (const q of g) { if (q[0] && q[0] === o.zuletzt && q[0] !== 'grasen') q[1] *= .15; summe += q[1]; } let x = los * summe; for (const [k, n] of g) if ((x -= n) < 0) return k; return undefined;
}
/** Ein Stück auf dem Weg, in Bögen und mit weichem An- und Auslaufen. Weicht den anderen aus. Liefert true am Ziel. */
function weideGeh(q: Weidepferd, dt: number, gross: number, b: Bau, andere: Weidepferd[]): boolean {
  let da = false; if (q.ziel.length) {
    const [zx, zz] = q.ziel[0], d = Math.hypot(zx - q.x, zz - q.z), letzt = q.ziel.length === 1; let ax = (zx - q.x) / (d || 1), az = (zz - q.z) / (d || 1); for (const n of andere) { if (q.mit && d < .8) continue; const ex = q.x - n.x, ez = q.z - n.z, e = Math.hypot(ex, ez), nah = .85 * gross + .25 + q.v * .15; if (e < nah && e > .01) { const k = (nah - e) * 3.4 / e; ax += ex * k; az += ez * k; } }
    const zaun = (v: number, a: number, l: number) => (Math.max(0, a + .62 - v) - Math.max(0, v - a - l + .62)) * 7; ax += zaun(q.x, b.x, b.w); az += zaun(q.z, b.y, b.h);
    const w0 = richtung(ax, az) - q.blick, w = Math.atan2(Math.sin(w0), Math.cos(w0)); let soll = q.tempo * Math.max(.22, Math.cos(w)); if (letzt) soll = Math.min(soll, .1 + d * 1.7); q.v += klemm(soll - q.v, -dt * 4, dt * 2); q.dreh += klemm(klemm(w * 3.2, -2.4 - q.v * .5, 2.4 + q.v * .5) - q.dreh, -dt * 12, dt * 12);
    q.geht += dt; if (d < (letzt ? .1 : .32) || letzt && d < .3 && Math.abs(w) > 1.4 || q.geht > 12) { q.ziel.shift(); q.geht = 0; da = !q.ziel.length; }
  } else { q.v = Math.max(0, q.v - dt * 3); q.dreh *= Math.exp(-dt * 9); }
  q.blick += q.dreh * dt; q.x = klemm(q.x + Math.cos(q.blick) * q.v * dt, b.x + .45, b.x + b.w - .45); q.z = klemm(q.z - Math.sin(q.blick) * q.v * dt, b.y + .45, b.y + b.h - .45); return da;
}
/** Gang zum Tempo auf der Weide. Kleine Pferde galoppieren früher an. */
const weideGang = (v: number, gross: number): Gang => { const u = v / Math.sqrt(gross); return u < .06 ? 'steht' : u < 1.05 ? 'schritt' : u < 1.7 ? 'trab' : 'galopp'; };
const liegtGerade = (q: Weidepferd) => q.ruhe === 'liegen' || q.ruhe === 'waelzen';
/** Wer liegt, steht erst ordentlich auf. Liefert true, solange das dauert. */
function aufstehen(q: Weidepferd): boolean { if (!liegtGerade(q)) return false; if (q.ruhe === 'waelzen') { if (q.tut > 10.4) return true; if (q.tut < 2) return false; q.ruhe = 'liegen'; q.tut = 9; q.dauer = 11.6; } else if (q.tut < 1.4 && q.dauer > 3) return false; else q.dauer = Math.min(q.dauer, q.tut + 2.6); return true; }

const OHR = new THREE.Vector3();
class Hofleben {
  ich = laeufer(6.5, 12.5); herde = new Map<string, Weidepferd>(); private box = new Map<string, Weidepferd>(); private team = new Map<string, Laeufer>(); private tiere = new Map<string, Laeufer & { f: TierFigur; tut: number }>(); private bahn: THREE.Group | null = null; private zahl = 0;
  constructor(public w: HofWelt) { }
  leer() { this.herde.clear(); this.box.clear(); this.team.clear(); for (const t of this.tiere.values()) this.w.sz.remove(t.f); this.tiere.clear(); }
  koppelVon(s: Spielstand, p: Pferd): Bau | undefined { const alle = s.bauten.filter(b => b.art === 'koppel' && b.ok && !b.arbeit); let n = s.pferde.filter(q => q.ort === 'koppel').indexOf(p); for (const b of alle) { const c = b.w === 5 ? 3 : 2; if (n < c) return b; n -= c; } return alle[0]; }
  kinder(s: Spielstand) { return s.gaeste.map((g, i) => ({ g, x: 7.95 + i % 7 * .72, z: 13.35 - (i % 2) * .5 - Math.floor(i / 7) * .7 })); }
  /** Wo ein Pferd gerade steht. */
  pferdOrt(s: Spielstand, id: string): [number, number] | null { const q = this.herde.get(id); if (q) return [q.x, q.z]; const i = s.pferde.findIndex(p => p.id === id && p.ort === 'stall'), t = boxTueren(s)[i]; return t ? [t[0], t[1] - .34] : null; }
  private ziel(s: Spielstand, l: Bauart[]): [number, number] | null { const b = s.bauten.filter(q => l.includes(q.art) && !q.arbeit), q = b[Math.floor(Math.random() * b.length)]; if (!q) return null; return FLACH.has(q.art) && q.art !== 'koppel' ? [q.x + .4 + Math.random() * (q.w - .8), q.y + .4 + Math.random() * (q.h - .8)] : [q.x + .3 + Math.random() * (q.w - .6), q.y + q.h + .45]; }
  schritt(s: Spielstand, dt: number, zeit: number, o: { bild: MenschBild; haltung: Haltung; halt?: string; ruhe: boolean; gastgeber?: MenschBild; ohne?: string }) {
    const w = this.w, nachtruhe = s.min > 1140 || s.min < 375;
    // Herde
    const jz = jahreszeit(s), nass = s.wetter === 'regen' || s.wetter === 'gewitter'; FELL_JAHR.winter = jz === 3 ? 1 : jz === 2 ? .35 : 0; PFERDEWIND.k = { sonne: .18, wolken: .32, regen: .55, gewitter: .95, schnee: .3, nebel: .08 }[s.wetter];
    for (const p of s.pferde) if (p.id === o.ohne || p.ort !== 'koppel') this.herde.delete(p.id); else {
      const b = this.koppelVon(s, p); if (!b) continue; const kenn = b.id + b.x + ':' + b.y, gross = gr(p); let q = this.herde.get(p.id); if (!q || q.b !== kenn) { let x = 0, z = 0, weit = -1; for (let n = 0; n < 14 && weit < 1.15; n++) { const u = b.x + .85 + Math.random() * (b.w - 1.7), v = b.y + .85 + Math.random() * (b.h - 1.7), e = Math.min(9, ...[...this.herde.values()].filter(r => r.b === kenn).map(r => Math.hypot(r.x - u, r.z - v))); if (e > weit) { x = u; z = v; weit = e; } } q = weidepferd(x, z, Math.random() * 6, kenn); if (s.min > 330 && s.min < 1200) { q.ruhe = 'grasen'; q.dauer = 3 + Math.random() * 15; } this.herde.set(p.id, q); }
      const st = stimmungVon(p, { min: s.min, wetter: s.wetter, nah: o.ohne ? 9 : Math.hypot(this.ich.x - q.x, this.ich.z - q.z) }), halt = o.halt === p.id, pose = this.weideSchritt(s, p, q, b, st, dt, zeit, o.ruhe, halt, nass, jz);
      w.pferdStelle(p.id, pferdBild(p), q.x, q.z, q.blick, { ...pose, stimmung: st, zu: o.ohne ? undefined : [this.ich.x, this.ich.z] }, zeit, klemm(1 - p.bed.sauber / 55, 0, 1));
    }
    // Stall: dösen, herausschauen, gähnen
    const t = boxTueren(s); s.pferde.forEach((p, i) => {
      if (p.ort !== 'stall' || !t[i] || p.id === o.ohne) return; let q = this.box.get(p.id); if (!q) this.box.set(p.id, q = weidepferd(0, 0, 0, '')); const z = t[i][1] - .27 * gr(p), st = stimmungVon(p, { min: s.min, wetter: s.wetter === 'gewitter' ? 'gewitter' : 'wolken', nah: o.ohne ? 9 : Math.hypot(this.ich.x - t[i][0], this.ich.z - z) });
      if (!o.ruhe && (q.tut += dt) > q.dauer || o.halt === p.id && q.ruhe) { q.zuletzt = q.ruhe; q.ruhe = o.halt === p.id ? undefined : ruheWahl(p, st, { min: s.min, wetter: 'wolken', jz: 3, box: true, zuletzt: q.zuletzt }); const [c, d] = q.ruhe ? RUHE_DAUER[q.ruhe] : [3, 8]; q.tut = 0; q.dauer = c + Math.random() * (d - c); }
      const f = w.pferdStelle(p.id, pferdBild(p), t[i][0], z - q.z, -Math.PI / 2, { gang: 'steht', phase: 0, ruhe: q.ruhe, tut: q.tut, rest: q.dauer - q.tut, seit: q.ruhe ? 0 : Math.sin(zeit * .24 + i * 2) * .45, kopf: q.ruhe === 'schauen' || q.ruhe === 'flehmen' ? -.34 : -.1, stimmung: st, zu: o.ohne ? undefined : [this.ich.x, this.ich.z] }, zeit, klemm(1 - p.bed.sauber / 55, 0, 1), false, undefined, true);
      // Unter dem schrägen Dach ist vorn weniger Platz: Große Pferde stehen etwas tiefer im Stroh (das verdeckt die untere Türhälfte) und so weit hinten, dass die Ohren frei bleiben
      if (f.knochen[22]) { const tief = klemm((gr(p) - .9) * .7, 0, .15); f.position.y -= tief; let eng = -9; for (const o of [21, 22]) { f.knochen[o].updateWorldMatrix(true, false); OHR.set(0, .17, 0).applyMatrix4(f.knochen[o].matrixWorld); eng = Math.max(eng, OHR.y - f.position.y - tief - 1.31 + (OHR.z - t[i][1]) * 1.14); } const neu = q.z === 0; q.z = Math.max(1e-6, q.z + klemm(eng / 1.14 + (eng < 0 ? .03 : 0), -1, 1) * (neu ? 1 : 1 - Math.exp(-dt * (eng > 0 ? 9 : .8)))); }
    });
    // Menschen
    if (!o.ohne) w.menschStelle({ id: 'ich', bild: o.bild, x: this.ich.x, z: this.ich.z, blick: this.ich.blick, haltung: this.ich.ziel.length ? 'geht' : o.haltung, phase: this.ich.ziel.length ? this.ich.phase : zeit }, zeit);
    const lauf = (id: string, bild: MenschBild, start: () => [number, number], hin: () => [number, number] | null, v: number, tut: Haltung) => {
      let l = this.team.get(id); if (!l) { const p = start(); l = laeufer(p[0], p[1]); this.team.set(id, l); } let h: Haltung = 'geht'; if (geh(l, dt, v, 1.05)) { h = tut; if ((l.warte -= dt) < 0) { l.warte = 5 + Math.random() * 9; const z = o.ruhe ? null : hin(); if (z) l.ziel = wegVon(s, l.x, l.z, z[0], z[1]); } else if (tut === 'arbeitet') dreheZu(l, Math.PI / 2, dt, 3); }
      w.menschStelle({ id, bild, x: l.x, z: l.z, blick: l.blick, haltung: h, phase: h === 'geht' ? l.phase : zeit + l.phase }, zeit);
    };
    if (!nachtruhe) {
      for (const k of s.personal) lauf(k.id, kraftBild(k), () => [6 + Math.random(), 11 + Math.random()], () => this.ziel(s, WOHIN[k.rolle]) || this.ziel(s, ['stall', 'haus', 'gutshaus']), 1.25, 'arbeitet');
      const besuch = s.min > 600 && s.min < 1080 && s.stufe > 1 ? Math.min(buehne.guete === 'niedrig' ? 2 : 7, s.stufe - 1 + (wochentag(s) > 4 ? 2 : 0)) : 0; for (let i = 0; i < besuch; i++) lauf('besuch' + i, { jacke: ['#7a8fb0', '#c98a5a', '#5f8a6a', '#a06a8a', '#d8b45a'][i % 5], haar: HAARE_P[(i + s.tag) % 5], haut: HAUT_P[(i * 3 + s.tag) % 4], hose: ['#3a4256', '#5a4a3e', '#6a6f7a'][i % 3], frisur: (['kurz', 'lang', 'dutt', 'locken'] as const)[(i + s.tag) % 4] }, () => [6.6, 14.6], () => Math.random() < .6 ? this.ziel(s, ['koppel', 'platz', 'tplatz', 'reitbahn', 'park', 'stueb', 'laden']) : [1 + Math.random() * (breite(s) - 2), 12.6 + Math.random()], .95, 'steht');
    }
    this.kinder(s).forEach(k => w.menschStelle({ id: k.g.id, bild: kindBild(k.g.name), x: k.x, z: k.z, blick: richtung(this.ich.x - k.x, this.ich.z - k.z), haltung: 'winkt', phase: zeit + k.x }, zeit + k.x));
    if (o.gastgeber) { const h = s.bauten.find(b => b.art === 'gutshaus') || s.bauten.find(b => b.art === 'haus'); if (h) w.menschStelle({ id: 'gastgeber', bild: o.gastgeber, x: h.x + h.w / 2, z: h.y + h.h + .7, blick: richtung(this.ich.x - h.x, this.ich.z - h.y), haltung: 'winkt', phase: zeit }, zeit); }
    w.raeumeAuf(); if (this.team.size > 40) this.team.clear();
    this.tierSchritt(s, dt, zeit, o.ruhe);
    if (s.projekte.includes('bahn') && s.min > 480 && s.min < 1200) { if (!this.bahn) { this.bahn = kleinbahn(); w.sz.add(this.bahn); } const L = HOFBREITE + 60, x = -30 + (o.ruhe ? 12 : zeit * 2.6 % (L + 90)); this.bahn.visible = x < HOFBREITE + 30; this.bahn.position.set(x, .06, 18.58); } else if (this.bahn) { w.sz.remove(this.bahn); leere(this.bahn); this.bahn = null; }
  }
  /** Lässt ein Weidepferd weitermachen: ausruhen, gehen, spielen, sich pflegen lassen. Liefert die Haltung dazu. */
  private weideSchritt(s: Spielstand, p: Pferd, q: Weidepferd, b: Bau, st: PferdStimmung, dt: number, zeit: number, ruhe: boolean, halt: boolean, nass: boolean, jz: number): Pose {
    const gross = gr(p), rand = .55 + .2 * gross, inX = (x: number) => klemm(x, b.x + rand, b.x + b.w - rand), inZ = (z: number) => klemm(z, b.y + rand, b.y + b.h - rand), alle = [...this.herde], nachbarn = alle.filter(([, r]) => r !== q && r.b === q.b), mit = q.mit ? this.herde.get(q.mit) : undefined;
    const tu = (r: Ruhe | undefined, dauer?: number) => { const [c, d] = r ? RUHE_DAUER[r] : [3, 9]; q.zuletzt = q.ruhe; q.ruhe = r; q.tut = 0; q.dauer = dauer ?? c + Math.random() * (d - c); q.mit = q.platz = undefined; q.bock = 0; }, frei = (x: number, z: number, weit: number, ohne?: Weidepferd) => !nachbarn.some(([, r]) => r !== ohne && Math.hypot(r.x - x, r.z - z) < weit);
    if (q.mit && (!mit || mit.mit !== p.id)) { q.ziel = []; tu(undefined, 2); } q.tut += dt; let gang: Gang = 'steht', seit = 0, kopf = 0;
    if (halt) { // Wird versorgt: bleibt stehen und wendet sich der Spielfigur zu
      q.ziel = []; if (q.v > .01) weideGeh(q, dt, gross, b, []); if (!aufstehen(q) || q.tut >= q.dauer) { if (q.ruhe || q.mit) tu(undefined); q.tut = 0; q.dauer = 1.5; dreheZu(q, richtung(this.ich.x - q.x, this.ich.z - q.z), dt, 2.5); }
    } else if (q.ziel.length) { if (weideGeh(q, dt, gross, b, nachbarn.map(r => r[1]))) { if (q.platz) { q.tut = 0; q.dauer = 9; } else if (q.tempo > 1.2) { q.bock = st.verspielt > .3 ? 2 + Math.floor(Math.random() * 3) : 0; q.ruhe = undefined; q.dauer = q.tut + 1.6; } else tu(Math.random() < .75 && !nass && s.min > 330 && s.min < 1200 ? 'grasen' : undefined); } }
    else if (q.platz && mit) { // Neben dem Partner einrichten, dann knabbern beide
      const [x, z, a] = q.platz, e = 1 - Math.exp(-dt * 3); q.v = 0; q.x += (x - q.x) * e; q.z += (z - q.z) * e; dreheZu(q, a, dt, 3); if (q.ruhe !== 'fellpflege' && Math.hypot(x - q.x, z - q.z) < .04 && Math.abs(Math.sin((a - q.blick) / 2)) < .05) { const d = 12 + Math.random() * 14; for (const r of [q, mit]) { r.ruhe = 'fellpflege'; r.tut = 0; r.dauer = d; } }
    } else if (q.bock > 0) { weideGeh(q, dt, gross, b, []); if (q.v < .55) { gang = 'bockt'; q.v = frei(q.x + Math.cos(q.blick) * .4, q.z - Math.sin(q.blick) * .4, .85) ? .5 * Math.sqrt(gross) : 0; const vor = q.phase; q.phase += taktVor('bockt', gross, q.v, dt); if (Math.floor(q.phase) > Math.floor(vor) && --q.bock <= 0) { q.v = 0; tu('schuetteln'); } if (inX(q.x) !== q.x || inZ(q.z) !== q.z) dreheZu(q, richtung(b.x + b.w / 2 - q.x, b.y + b.h / 2 - q.z), dt, 2.5); } }
    else weideGeh(q, dt, gross, b, []);
    // Niemand läuft in den anderen hinein: wer ausweichen muss, sucht bald ein neues Ziel. Wer zu dicht steht, macht dem Nachbarn Platz
    if (!liegtGerade(q)) for (const [k, r] of nachbarn) {
      const ex = q.x - r.x, ez = q.z - r.z, e = Math.hypot(ex, ez), eng = .3 + .34 * gross; if (r.mit === p.id || q.mit === k || e >= eng) continue; if (q.v > .02) { const k = Math.min(eng - e, dt * (.3 + q.v)) / (e || 1); q.x += ex * k; q.z += ez * k; q.geht += dt * 9; }
      else if (!halt && !ruhe && !q.mit && !q.ziel.length && !q.bock && !r.ziel.length) { const a0 = Math.atan2(ez, ex); for (const a of [0, .5, -.5, 1, -1, 1.6, -1.6, 2.3, -2.3]) { const x = q.x + Math.cos(a0 + a) * .9, z = q.z + Math.sin(a0 + a) * .9; if (inX(x) === x && inZ(z) === z && frei(x, z, .9)) { tu(undefined); q.tempo = .6 * Math.sqrt(gross); q.ziel = [[x, z]]; break; } } }
    }
    if (!halt && !q.ziel.length && q.tut >= q.dauer && !ruhe && !q.bock) { // Was kommt als Nächstes?
      q.v = 0; const los = Math.random(), toben = st.verspielt > .25 && los < st.verspielt * .4 || st.aengstlich > .4 && los < .3;
      if (toben && !nachbarn.some(([, r]) => liegtGerade(r) || r.mit || r.ziel.length)) { // Eine Runde um die Koppel, danach wird gebuckelt
        const mx = b.x + b.w / 2, mz = b.y + b.h / 2, rx = b.w / 2 - rand, rz = b.h / 2 - rand, w0 = Math.atan2((q.z - mz) / rz, (q.x - mx) / rx), sinn = Math.sin(w0) * Math.cos(q.blick) + Math.cos(w0) * Math.sin(q.blick) < 0 ? 1 : -1, n = 7 + Math.floor(Math.random() * 9); tu(undefined); q.tempo = (Math.random() < .5 ? 1.45 : 1.95) * Math.sqrt(gross); q.ziel = Array.from({ length: n }, (_, i) => { const a = w0 + sinn * (i + 1) * .62; return [mx + Math.cos(a) * rx, mz + Math.sin(a) * rz] as [number, number]; });
        for (const k of q.ziel) for (const [, r] of nachbarn) { const e = Math.hypot(k[0] - r.x, k[1] - r.z), c = Math.hypot(mx - r.x, mz - r.z) || 1; if (e < .95) { k[0] = r.x + (mx - r.x) / c * .95; k[1] = r.z + (mz - r.z) / c * .95; } } if (q.ziel.some(k => !frei(k[0], k[1], .8))) { q.ziel = []; q.bock = 3; } // kein Platz: auf der Stelle buckeln
      } else if (Math.random() < (q.ruhe === 'grasen' ? .4 : .22) * (nass ? .4 : 1) * (1 - st.krank * .8)) { // Ein paar Schritte weiter, Fohlen gern zu einem Großen
        const m = p.fohlen ? nachbarn.find(([k]) => !s.pferde.find(r => r.id === k)?.fohlen)?.[1] : undefined, wa = Math.random() * 6.3, x = inX(m && Math.random() < .6 ? m.x + Math.cos(wa) * .95 : b.x + Math.random() * b.w), z = inZ(m ? m.z + Math.sin(wa) * .95 : b.y + Math.random() * b.h); if (frei(x, z, .8) && Math.hypot(x - q.x, z - q.z) > .5) { tu(undefined); q.tempo = (p.fohlen && Math.random() < .5 ? 1.4 : .6 + st.verspielt * .15 - st.muede * .12) * Math.sqrt(gross); q.ziel = [[x, z]]; } else tu(undefined, 1.5);
      } else {
        const fr = nachbarn.find(([k, r]) => !r.ziel.length && !r.mit && !r.bock && !liegtGerade(r) && r.v < .05 && !s.pferde.find(t => t.id === k)?.fohlen), wahl = ruheWahl(p, st, { min: s.min, wetter: s.wetter, jz, frei: frei(q.x, q.z, 1.25), freund: !!fr && !p.fohlen, zuletzt: q.zuletzt === q.ruhe ? q.zuletzt : q.ruhe });
        if (wahl === 'fellpflege' && fr) { const [k, r] = fr, g2 = gross + gr(s.pferde.find(t => t.id === k)!), c = Math.cos(r.blick), n = Math.sin(r.blick), dx = .31 * g2, dz = -.17 * g2, x = r.x + dx * c + dz * n, z = r.z - dx * n + dz * c; tu(undefined, 14); if (Math.abs(x - inX(x)) + Math.abs(z - inZ(z)) < .25 && frei(x, z, .7, r)) { q.mit = k; q.platz = [x, z, r.blick + Math.PI]; q.tempo = .6 * Math.sqrt(gross); const vor = .55 * gross; q.ziel = [[inX(x + Math.cos(r.blick) * vor), inZ(z - Math.sin(r.blick) * vor)], [x, z]]; r.mit = p.id; r.ruhe = undefined; r.tut = 0; r.dauer = 15; r.platz = undefined; } else tu('schauen'); }
        else tu(wahl);
      }
    }
    if (gang === 'steht' && q.v > .02) { gang = weideGang(q.v, gross); if (gang !== 'steht') { q.phase += q.v * dt / schrittWeg(gang, gross, q.v); return { gang, phase: q.phase, tempo: q.v, hand: q.dreh > 0 ? -1 : 1 }; } }
    if (gang === 'bockt') return { gang, phase: q.phase, tempo: q.v }; if (ruhe && !q.ruhe) return { gang: s.min > 1140 || s.min < 375 ? 'steht' : 'grast', phase: 0 };
    if (q.ruhe === 'grasen' && !halt) { const v = .035 * Math.max(0, Math.sin(q.tut * .97)), x = q.x + Math.cos(q.blick) * v * dt, z = q.z - Math.sin(q.blick) * v * dt; if (inX(x) === x && inZ(z) === z && frei(x, z, .7)) { q.x = x; q.z = z; } } else if (nass && !halt && !q.mit && (!q.ruhe || q.ruhe === 'doesen')) dreheZu(q, richtung(PFERDEWIND.x, PFERDEWIND.z) + (p.name.length % 3 - 1) * .25, dt, .9); // Hinterteil in den Wind
    if (q.ruhe === 'fellpflege') seit = -1; else if (!q.ruhe) { seit = halt || q.mit ? 0 : Math.sin(zeit * .3 + p.name.length) * .3; kopf = nass ? -.42 : 0; }
    return { gang: 'steht', phase: q.phase, ruhe: q.ruhe, tut: q.tut, rest: q.dauer - q.tut, seit, kopf };
  }
  private tierSchritt(s: Spielstand, dt: number, zeit: number, ruhe: boolean) {
    const soll: [string, string][] = []; for (const t of s.tiere) { const n = { huehner: 6, enten: 4 }[t] || 1; for (let i = 0; i < n; i++) soll.push([t + i, ({ huehner: 'huhn', enten: 'ente' } as Record<string, string>)[t] || t]); }
    if (this.zahl !== soll.length) { this.zahl = soll.length; for (const [k, t] of this.tiere) if (!soll.some(x => x[0] === k)) { this.w.sz.remove(t.f); this.tiere.delete(k); } }
    const h = s.bauten.find(b => b.art === 'haus') || s.bauten[0]; soll.forEach(([k, art], i) => {
      const heim: [number, number, number] = art === 'huhn' ? [h.x + h.w + .8, h.y + h.h + 1.1, 1.9] : art === 'ziege' ? [4, 12.7, 2.2] : art === 'katze' ? [h.x + h.w / 2, h.y + h.h + 1, 3.4] : [this.ich.x, this.ich.z, 1.7];
      let q = this.tiere.get(k); if (!q) { const f = new TierFigur(art, i); f.name = k; q = { ...laeufer(heim[0] + (Math.random() - .5) * 2, heim[1] + Math.random()), f, tut: 0 }; this.tiere.set(k, q); this.w.sz.add(f); }
      if (art === 'ente') { q.phase += ruhe ? 0 : dt; const u = q.phase * .12 + i * 1.7, x = 5 + Math.sin(u) * 5 + (i % 2) * .5, z = flussZ(x) + (i % 3 - 1) * .32, x2 = 5 + Math.sin(u + .05) * 5; q.f.position.set(x, FLUSS_Y + .02, z); q.f.rotation.y = x2 > x ? 0 : Math.PI; q.f.pose(q.phase, 0, 0, zeit); return; }
      const v = { hund: 2.6, katze: 1.0, ziege: .7, huhn: .55 }[art] || 1; let geht = 0; const weit = Math.hypot(this.ich.x - q.x, this.ich.z - q.z);
      if (q.ziel.length) { geht = 1; const vx = q.x, vz = q.z; geh(q, dt, v, art === 'huhn' ? 5 : art === 'katze' ? 3.4 : art === 'hund' ? 1.9 : 1.6); if (istFest(s, q.x, q.z) && !istFest(s, vx, vz)) { q.x = vx; q.z = vz; q.ziel = []; } if (!q.ziel.length) { q.warte = 1.5 + Math.random() * 6; q.tut = Math.random() < .7 ? 1 : 0; } }
      else if (!ruhe && ((q.warte -= dt) < 0 || art === 'hund' && weit > 3.2)) { for (let n = 0; n < 6; n++) { const x = klemm(heim[0] + (Math.random() - .5) * 2 * heim[2], .3, breite(s) - .3), z = klemm(heim[1] + (Math.random() - .5) * 2 * heim[2], .3, 14.6); if (!istFest(s, x, z) && (art === 'hund' || sicht(s, [q.x, q.z], [x, z]))) { q.ziel = art === 'hund' ? wegVon(s, q.x, q.z, x, z) : [[x, z]]; break; } } q.warte = 1; }
      q.f.position.set(q.x, hoehe(q.x, q.z), q.z); q.f.rotation.set(0, q.blick, 0); q.f.pose(q.phase, geht, geht ? 0 : q.tut, zeit + i * 1.3);
    });
  }
  /** Welches Tier liegt unter diesem Punkt? */
  tierUnter(p: (x: number, y: number, z: number) => [number, number, boolean], px: number, py: number): string | null { for (const [k, t] of this.tiere) { const [x, y] = p(t.f.position.x, t.f.position.y + .15, t.f.position.z); if (Math.hypot(x - px, y - py) < 20) return k.replace(/\d+$/, ''); } return null; }
}

// ---------------------------------------------------------------- Raum einrichten

interface Editor { zeige(zeit: number, ruhe: boolean): void; ab(x: number, y: number): void; zieh(x: number, y: number, dx: number): void; los(): void; taste(k: string): boolean; klick(a: string): void }
/** Der Raum wird als Kopie gezeigt; jede Änderung läuft als Befehl durch den Spielstand. */
function raumEditor(s: () => Spielstand, id: string, gib: (...b: Befehl) => Antwort, zu: () => void): Editor {
  if (!raumWelt) raumWelt = new RaumWelt(); const w = raumWelt; let r: Raum = structuredClone(raum(s(), id)!), wahl = -1, stil: Stil = r.stil, zieht = false, ab: [number, number] = [0, 0], gruppe = 'moebel'; w.schwenk = 0;
  const neu = () => { r = structuredClone(raum(s(), id)!); if (!r.moebel[wahl]) wahl = -1; w.baue(r, wahl, s().funde.length); rahmen(); };
  const rahmen = () => {
    const st = s(), m = r.moebel[wahl]; $('raumtitel').innerHTML = `${RAEUME[id].name} ${sternZeile(sterne(r))}`; $('raumkasse').innerHTML = preis(st.taler); const stile = Object.keys(STILE) as Stil[];
    setz('raumwahl', m ? `<b>${MOEBEL[m.art].name}, ${STILE[m.stil]}</b><button type="button" data-r="weg"><b>Verkaufen</b><small>+${Math.floor(MOEBEL[m.art].preis / 2)} Taler</small></button><button type="button" data-r="ok"><b>Fertig</b></button>` : `<div class="reiter">${[['moebel', 'Möbel'], ['wand', 'Wände und Boden']].map(([k, n]) => `<button type="button" data-r="gruppe:${k}" aria-pressed="${gruppe === k}"><b>${n}</b></button>`).join('')}</div>`);
    setz('raumstil', stile.map(x => `<button type="button" data-r="${gruppe === 'wand' ? 'stil' : 'kat'}:${x}" aria-pressed="${(gruppe === 'wand' ? r.stil : stil) === x}"><b>${STILE[x]}</b></button>`).join(''));
    setz('raumkat', gruppe === 'wand' ? `<p>${r.moebel.length} von 24 Möbeln stehen im Raum. Fünf verschiedene Stücke in einem Stil bringen die meisten Sterne.</p>` : Object.keys(MOEBEL).filter(a => !MOEBEL[a].frei || st.frei.includes('moebel:' + a)).map(a => { const n = st.gratis['moebel:' + a]; return `<button type="button" data-r="kauf:${a}" ${!n && st.taler < MOEBEL[a].preis || r.moebel.length >= 24 ? 'disabled' : ''}>${bildchen(`moebel:${a}:${stil}`, 150, 130)}<b>${MOEBEL[a].name}</b><small>${n ? `Geschenkt, ${n}` : MOEBEL[a].preis + ' Taler'}</small></button>`; }).join(''));
  };
  const grenze = (m: Moebel) => { m.x = klemm(m.x, 60, 940); m.y = MOEBEL[m.art].wand ? klemm(m.y, 95, 250) : klemm(m.y, 385, 590); }, fest = () => { const m = r.moebel[wahl]; if (m) gib('moebel_zieh', id, wahl, Math.round(m.x), Math.round(m.y)); }; neu();
  return {
    zeige: (z, ruhe) => w.zeige(z, ruhe),
    ab(x, y) { wahl = w.treffer(r, x, y); const m = r.moebel[wahl]; if (m) { zieht = true; const [a, b] = w.ort(x, y, m.art); ab = [m.x - a, m.y - b]; } w.baue(r, wahl, s().funde.length); rahmen(); },
    zieh(x, y, dx) { const m = r.moebel[wahl]; if (zieht && m) { const [a, b] = w.ort(x, y, m.art); m.x = a + ab[0]; m.y = b + ab[1]; grenze(m); w.baue(r, wahl, s().funde.length); } else w.schwenk -= dx * .008; },
    los() { if (zieht) { zieht = false; fest(); neu(); } },
    taste(k) { if (k === 'Escape') { zu(); return true; } const m = r.moebel[wahl]; if (!m || !k.startsWith('Arrow')) return false; m.x += k === 'ArrowLeft' ? -15 : k === 'ArrowRight' ? 15 : 0; m.y += k === 'ArrowUp' ? -12 : k === 'ArrowDown' ? 12 : 0; grenze(m); fest(); neu(); return true; },
    klick(a) { const [k, x] = a.split(':'); if (k === 'zu') { zu(); return; } if (k === 'ok') wahl = -1; if (k === 'gruppe') gruppe = x; if (k === 'kat') stil = x as Stil; if (k === 'stil') gib('raum_stil', id, x); if (k === 'weg') { gib('moebel_weg', id, wahl); wahl = -1; } if (k === 'kauf') { const b = gib('moebel_kauf', id, x, stil); if (typeof b.w === 'number') wahl = b.w; } neu(); },
  };
}
