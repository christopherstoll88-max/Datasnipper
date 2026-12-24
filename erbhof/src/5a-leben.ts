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

class Hofleben {
  ich = laeufer(6.5, 12.5); herde = new Map<string, Laeufer & { b: string }>(); private team = new Map<string, Laeufer>(); private tiere = new Map<string, Laeufer & { f: TierFigur; tut: number }>(); private bahn: THREE.Group | null = null; private zahl = 0;
  constructor(public w: HofWelt) { }
  leer() { this.herde.clear(); this.team.clear(); for (const t of this.tiere.values()) this.w.sz.remove(t.f); this.tiere.clear(); }
  koppelVon(s: Spielstand, p: Pferd): Bau | undefined { const alle = s.bauten.filter(b => b.art === 'koppel' && b.ok && !b.arbeit); let n = s.pferde.filter(q => q.ort === 'koppel').indexOf(p); for (const b of alle) { const c = b.w === 5 ? 3 : 2; if (n < c) return b; n -= c; } return alle[0]; }
  kinder(s: Spielstand) { return s.gaeste.map((g, i) => ({ g, x: 7.95 + i % 7 * .72, z: 13.35 - (i % 2) * .5 - Math.floor(i / 7) * .7 })); }
  /** Wo ein Pferd gerade steht. */
  pferdOrt(s: Spielstand, id: string): [number, number] | null { const q = this.herde.get(id); if (q) return [q.x, q.z]; const i = s.pferde.filter(p => p.ort === 'stall').findIndex(p => p.id === id), t = boxTueren(s)[i]; return t ? [t[0], t[1] - .34] : null; }
  private ziel(s: Spielstand, l: Bauart[]): [number, number] | null { const b = s.bauten.filter(q => l.includes(q.art) && !q.arbeit), q = b[Math.floor(Math.random() * b.length)]; if (!q) return null; return FLACH.has(q.art) && q.art !== 'koppel' ? [q.x + .4 + Math.random() * (q.w - .8), q.y + .4 + Math.random() * (q.h - .8)] : [q.x + .3 + Math.random() * (q.w - .6), q.y + q.h + .45]; }
  schritt(s: Spielstand, dt: number, zeit: number, o: { bild: MenschBild; haltung: Haltung; halt?: string; ruhe: boolean; gastgeber?: MenschBild; ohne?: string }) {
    const w = this.w, nachtruhe = s.min > 1140 || s.min < 375;
    // Herde
    for (const p of s.pferde) {
      if (p.id === o.ohne) { this.herde.delete(p.id); continue; } const bild = pferdBild(p), dreck = klemm(1 - p.bed.sauber / 55, 0, 1); if (p.ort !== 'koppel') { this.herde.delete(p.id); continue; } const b = this.koppelVon(s, p); if (!b) continue; let q = this.herde.get(p.id);
      const drin = (v: number, a: number, l: number) => klemm(v, a + .75, a + l - .75); if (!q || q.b !== b.id + b.x + ':' + b.y) { q = { ...laeufer(b.x + 1 + Math.random() * (b.w - 2), b.y + 1 + Math.random() * (b.h - 2), Math.random() * 6), b: b.id + b.x + ':' + b.y }; this.herde.set(p.id, q); }
      const jung = !!p.fohlen, gross = gr(p); let gang: Gang = 'grast'; if (o.halt === p.id) { q.ziel = []; q.warte = 1.5; gang = 'steht'; dreheZu(q, richtung(this.ich.x - q.x, this.ich.z - q.z), dt, 3); }
      else if (q.ziel.length) { const v = jung ? 1.5 : .62; gang = jung ? 'trab' : 'schritt'; if (geh(q, dt, v * gross, .92 / gross)) q.warte = 3 + Math.random() * 9; }
      else { gang = p.bed.futter > 92 || nachtruhe ? 'steht' : (q.warte % 5 < 3.6 ? 'grast' : 'steht'); if ((q.warte -= dt) < 0 && !o.ruhe) { const zx = drin(b.x + Math.random() * b.w, b.x, b.w), zz = drin(b.y + Math.random() * b.h, b.y, b.h); if (![...this.herde.values()].some(r => r !== q && Math.hypot(r.x - zx, r.z - zz) < .9)) q.ziel = [[zx, zz]]; else q.warte = 1; } }
      w.pferdStelle(p.id, bild, q.x, q.z, q.blick, { gang, phase: q.phase, seit: gang === 'steht' ? Math.sin(zeit * .3 + p.name.length) * .4 : 0 }, zeit + p.name.length * 3.1, dreck);
    }
    const t = boxTueren(s); s.pferde.filter(p => p.ort === 'stall').forEach((p, i) => { if (t[i] && p.id !== o.ohne) w.pferdStelle(p.id, pferdBild(p), t[i][0], t[i][1] - .27 * gr(p), -Math.PI / 2, { gang: 'steht', phase: 0, seit: Math.sin(zeit * .24 + i * 2) * .55, kopf: Math.sin(zeit * .4 + i) * .1 }, zeit + i * 2.7, klemm(1 - p.bed.sauber / 55, 0, 1), false, undefined, true); });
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
