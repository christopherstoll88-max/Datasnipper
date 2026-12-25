// Verbindung zur gemeinsamen Welt. Drei Wege, eine Schnittstelle:
//   server    eigener Spielserver (server/server.mjs), hat bei jeder Regel das letzte Wort
//   artifact  gehostete Seite mit gemeinsamer Datenbank und Raum, Spielstand liegt beim Konto des Betrachters
//   lokal     Datei ohne Netz, Spielstand nur auf diesem Gerät

/** Ein anderer Hof, der gerade unterwegs ist, in Weltkoordinaten. t ist die Uhr des Absenders in ms, nur ihre Abstände zählen. */
interface PlatzGast { id: string; name: string; bild: Karte['bild']; pferd: Karte['pferde'][number] | null; x: number; z: number; blick: number; gang: Gangart; reitet: boolean; satz: number; seit: number; t?: number }
interface Konto { id: string; name: string; notfall?: string }
type Neu = { name: string; haar: string; haut: string; figur?: Partial<FigurWahl> & { jacke?: string }; pw?: string };
interface Netz {
  art: 'server' | 'artifact' | 'lokal'; ich: string; testshop: boolean; lage: 'gut' | 'wartet' | 'weg'; post: Brief[]; tal: Tal; konto: boolean;
  /** Der Server hat einen anderen Stand als dieses Gerät. */
  beiErsatz: (s: Spielstand, grund: string) => void; beiPost: () => void; beiTal: () => void; /** Die Nächsten und die Zahl aller anderen, die gerade draußen sind. */ beiPlatz: (l: PlatzGast[], zahl: number) => void;
  /** Eigener Stand oder null, wenn es noch keinen Hof gibt. */
  lade(): Promise<Spielstand | null>;
  neu(n: Neu): Promise<{ stand: Spielstand; notfall?: string } | { fehler: string }>;
  anmelden(name: string, pw: string, notfall?: string): Promise<{ fehler?: string; notfall?: string }>;
  abmelden(): void;
  nimm(b: Befehl, s: Spielstand): void; raus(s: Spielstand, sofort?: boolean): Promise<void>;
  holeTal(): void; hof(id: string): Promise<Karte | null>;
  /** Sagt den anderen, wo man ist. Darf in jedem Bild kommen: Das Netz drosselt selbst, die letzte Lage gewinnt. */
  reitlage(l: Reitlage, k: Karte): void; reitlageWeg(): void;
  melden(hof: string, grund: string): Promise<boolean>;
  /** Freigegebene Parcours aus dem Tal, neueste zuerst. */
  kurse(): Promise<KursKarte[]>; kursRang(kenn: string): Promise<KursRang | null>; /** Aufzeichnung der Besten oder eines bestimmten Hofs. */ kursGeist(kenn: string, hof?: string): Promise<KursGeist | null>;
  /** Gibt den Entwurf auf diesem Platz frei. Liefert den Grund, falls es nicht geht. */
  kursFrei(platz: number, s: Spielstand): Promise<string | null>; kursWeg(id: string): Promise<void>; kursStempel(kenn: string, art: number): Promise<void>;
  /** Ein gewerteter Ritt. Der eigene Server hat ihn schon aus dem Befehl, die anderen Wege tragen ihn hier ein. */
  kursLauf(kenn: string, spur: Spur, w: Wertung, p: Pferd, s: Spielstand): void;
  /** Sichert ein Angebot im Talmarkt, bevor bezahlt wird. */
  reserviere(h: Handel, name: string): Promise<boolean>;
  /** Alles, was über den Spieler gespeichert ist, als Text. */
  daten(): Promise<string | null>;
  /** Löscht alles. Liefert den Grund, falls es nicht ging. */
  loesche(pw: string): Promise<string | null>;
}
interface KursKarte { id: string; hof: string; von: string; p: Parcours; schwer: number; laeufe: number; lob: number }
interface KursRang { rang: { id: string; name: string; zeit: number; fehler: number; summe: number }[]; platz: number; ich: { zeit: number; fehler: number; summe: number } | null; stempel: number[]; meiner: number }
interface KursGeist { hof: string; name: string; spur: Spur; pferd: Karte['pferde'][number]; bild: Karte['bild'] | null }
/** Fremde Parcours und Spuren prüfen. */
const kursSauber = (q: unknown): KursKarte | null => { const k = q as KursKarte, p = parcoursSauber(k?.p); return p && !parcoursFehler(p) ? { id: kurz(k.id, 40), hof: kurz(k.hof, 60), von: nameOk(kurz(k.von, 16)) ? kurz(k.von, 16) : 'Nachbarhof', p: { ...p, name: nameOk(p.name) ? p.name : 'Ohne Namen' }, schwer: parcoursSchwer(p), laeufe: Math.round(zahlR(k.laeufe, 0, 1e6)), lob: Math.round(zahlR(k.lob, 0, 1e6)) } : null; };
const geistSauber = (q: unknown): KursGeist | null => { const g = q as KursGeist; if (!g?.spur || !spurPunkte(g.spur) || !g.pferd) return null; const k = karteSauber({ id: g.hof, name: g.name, bauten: [], pferde: [g.pferd], bild: g.bild }); return k && { hof: k.id, name: k.name, spur: g.spur, pferd: k.pferde[0], bild: g.bild ? k.bild : null }; };
const KEY = 'erbhof_v1';
const speicher = { hol(k: string) { try { return localStorage.getItem(k); } catch { return null; } }, setz(k: string, v: string | null) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* ohne Speicher läuft das Spiel weiter */ } } };
const zufallsId = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), b => 'abcdefghijkmnpqrstuvwxyz23456789'[b & 31]).join('');
const GERAET = zufallsId();
const warteMs = (ms: number) => new Promise<void>(r => setTimeout(r, ms));
const mitFrist = <T,>(p: Promise<T>, ms: number): Promise<T | null> => Promise.race([p, warteMs(ms).then(() => null)]);

/** Höchstens eine Meldung ist unterwegs, dazwischen zählt nur die letzte Lage. Eine Warteschlange gibt es nicht. */
class LageDrossel {
  /** Zuletzt gewünschte Lage, null wenn man nicht draußen ist. */ will: Reitlage | null = null; private alt: Reitlage | null = null; private frei = 0; private uhr: ReturnType<typeof setTimeout> | undefined; private laeuft: Promise<void> | null = null;
  constructor(private sende: (l: Reitlage) => Promise<unknown>) { }
  nimm(l: Reitlage) { this.will = { ...l, x: zwei(l.x), z: zwei(l.z), blick: zwei(l.blick) }; this.plane(); }
  /** Hört auf zu melden. weg geht sofort hinaus und noch einmal, falls eine alte Lage es überholen könnte. */
  aus(weg: () => Promise<unknown>) { this.will = this.alt = null; this.frei = 0; clearTimeout(this.uhr); const w = () => this.will ? null : weg().catch(() => { }); void w(); void this.laeuft?.then(w); }
  private plane() {
    clearTimeout(this.uhr); if (this.laeuft || !this.will) return; const a = this.alt, l = this.will, gleich = !!a && (Object.keys(l) as (keyof Reitlage)[]).every(k => a[k] === l[k]), wechsel = !!a && (a.gang !== l.gang || a.satz !== l.satz || a.reitet !== l.reitet);
    const rest = this.frei + (!a ? 0 : gleich ? 15000 : wechsel ? 150 : 360) - Date.now(); if (rest > 0) { this.uhr = setTimeout(() => this.plane(), rest); return; }
    this.alt = l; this.frei = Date.now(); this.laeuft = this.sende(l).then(() => { }, () => { this.alt = null; this.frei = Date.now() + 2000; }).then(() => { this.laeuft = null; this.plane(); });
  }
}

type Bildgang = 'steht' | 'schritt' | 'trab' | 'galopp' | 'renn';
interface Bahn { x: number; z: number; blick: number; v: number; dreh: number; alt: number }
interface Mitreiterstand { g: PlatzGast; ziel: Bahn; x: number; z: number; blick: number; v: number; q: number; gang: Gangart; phase: number; geht: boolean; uhr: number; t: number; versatz: number }
const BILDGANG: Bildgang[] = ['steht', 'schritt', 'trab', 'galopp', 'renn'], wende = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** Schritte je Sekunde bei Tempo v, dieselben wie beim eigenen Pferd. */
const schrittzahl = (g: Gangart, v: number): number => [0, .4 + v * .78, .95 + v * .23, 1.05 + v * .185, 1.3 + v * .155][g];
/** Lässt andere flüssig reiten, obwohl nur zwei bis drei Meldungen je Sekunde kommen. Zwischen den Meldungen läuft das Ziel mit Gang und Bogen
 *  weiter, das gezeigte Pferd holt es in etwa .4 Sekunden ein, immer vorwärts. jetzt ist performance.now(), also Millisekunden. */
class Mitreiter {
  private l = new Map<string, Mitreiterstand>();
  stelle(l: PlatzGast[], jetzt: number) {
    const da = new Set(l.map(g => g.id)); for (const id of this.l.keys()) if (!da.has(id)) this.l.delete(id);
    for (const g of l) {
      const m = this.l.get(g.id), t = g.t ?? jetzt; if (!m) { this.l.set(g.id, { g, ziel: { x: g.x, z: g.z, blick: g.blick, v: g.reitet ? GANG_TEMPO[g.gang] : 0, dreh: 0, alt: 0 }, x: g.x, z: g.z, blick: g.blick, v: 0, q: 0, gang: g.reitet ? g.gang : 0, phase: 0, geht: false, uhr: jetzt, t, versatz: jetzt - t }); continue; }
      const a = m.g; if (a.x === g.x && a.z === g.z && a.blick === g.blick && a.gang === g.gang && a.reitet === g.reitet) { m.g = g; continue; }
      // Die schnellste Meldung zeigt, wie weit die Uhren auseinanderliegen; was später kommt, ist entsprechend älter
      this.laufe(m, jetzt); m.versatz = Math.abs(jetzt - t - m.versatz) > 3000 ? jetzt - t : Math.min(m.versatz + 2, jetzt - t); const dt = (t - m.t) / 1000, T = GANG_TEMPO[g.gang], folgt = g.reitet && a.reitet && g.gang > 0 && dt > .12 && dt < 1.6;
      m.ziel = { x: g.x, z: g.z, blick: g.blick, v: !g.reitet ? 0 : folgt && a.gang === g.gang ? (m.ziel.v + klemm(Math.hypot(g.x - a.x, g.z - a.z) / dt, 0, T * 1.2)) / 2 : T, dreh: folgt ? klemm(wende(g.blick - a.blick) / dt, -2.5, 2.5) : 0, alt: 0 };
      m.g = g; m.t = t; for (let r = klemm((jetzt - t - m.versatz) / 1000, 0, 1); r > 0; r -= .04) this.weiter(m.ziel, Math.min(r, .04));
    }
  }
  /** Bild eines anderen für diesen Augenblick, null wenn er nicht (mehr) da ist. */
  bild(id: string, jetzt: number): { x: number; z: number; blick: number; gang: Bildgang; phase: number } | null { const m = this.l.get(id); if (!m) return null; this.laufe(m, jetzt); return { x: m.x, z: m.z, blick: m.blick, gang: BILDGANG[m.gang], phase: m.phase }; }
  /** Rechnet das Ziel weiter. Bleiben Meldungen aus, läuft es nach einer Sekunde aus. */
  private weiter(z: Bahn, d: number) { z.alt += d; z.blick += z.dreh * d * Math.exp(-z.alt / .6); const v = this.tempo(z); z.x += Math.cos(z.blick) * v * d; z.z -= Math.sin(z.blick) * v * d; }
  private tempo(z: Bahn) { return z.v * klemm(1 - (z.alt - 1) / .6, 0, 1); }
  private laufe(m: Mitreiterstand, jetzt: number) { let r = (jetzt - m.uhr) / 1000; if (r <= 0) return; m.uhr = jetzt; if (r > 1.5) { r = 1.5; } for (; r > 1e-6; r -= .034) this.schritt(m, Math.min(r, .034)); }
  private schritt(m: Mitreiterstand, d: number) {
    const z = m.ziel; this.weiter(z, d); const dx = z.x - m.x, dz = z.z - m.z, weit = Math.hypot(dx, dz); if (weit > 14) { m.x = z.x; m.z = z.z; m.blick = z.blick; return; }
    const c = Math.cos(m.blick), s = -Math.sin(m.blick), vor = dx * c + dz * s, quer = dz * c - dx * s; let v = 0, vq = 0, gang: Gangart = 0, hin = z.blick;
    if (m.g.reitet && m.g.gang) { const w = this.tempo(z); v = klemm(w + vor / .16, 0, w * 1.5 + 3); vq = klemm(quer / .16, -.35 * v - .4, .35 * v + .4); gang = m.g.gang; m.geht = false; }
    // Steht der andere, geht das Pferd die letzten Schritte zu ihm hin. Ist es nur etwas zu weit gelaufen, bleibt es stehen, statt umzudrehen.
    else if (weit > (m.geht ? .08 : m.g.reitet && vor < 0 ? 1.8 : .35)) { m.geht = true; hin = Math.atan2(-dz, dx); const k = Math.max(0, Math.cos(wende(hin - m.blick))); v = Math.min(weit / .3, m.g.reitet ? 2.4 : 3) * k; vq = klemm(quer / .16, -v, v); gang = m.g.reitet && v > 1.6 ? 2 : 1; } else m.geht = false;
    m.v = klemm(v, m.v - 26 * d, m.v + 26 * d); m.q = klemm(vq, m.q - 40 * d, m.q + 40 * d); if (!gang && m.v > .3) gang = m.v > 1.6 ? 2 : 1; m.gang = gang; m.blick += wende(hin - m.blick) * (1 - Math.exp(-d / .11)); m.phase += schrittzahl(gang, m.v) * d; m.x += (c * m.v - s * m.q) * d; m.z += (s * m.v + c * m.q) * d;
  }
}

/** Gemeinsames Grundgerüst; ohne Netz ist das auch schon alles. */
class LokalNetz implements Netz {
  art: Netz['art'] = 'lokal'; ich = 'ich'; testshop = true; lage: Netz['lage'] = 'weg'; post: Brief[] = []; tal: Tal = LEERES_TAL; konto = false; beiErsatz: Netz['beiErsatz'] = () => { }; beiPost = () => { }; beiTal = () => { }; beiPlatz: Netz['beiPlatz'] = () => { }; protected neues = 0;
  async lade(): Promise<Spielstand | null> { const t = speicher.hol(KEY); return t ? ladeStand(t) : null; }
  async neu(n: Neu): ReturnType<Netz['neu']> { const s = neuStart(n.name, n.haar, n.haut, n.figur); speicher.setz(KEY, JSON.stringify(s)); return { stand: s }; }
  async anmelden(_n: string, _p: string, _c?: string): Promise<{ fehler?: string; notfall?: string }> { return { fehler: 'Hier gibt es keine Konten.' }; }
  abmelden() { }
  nimm(_b: Befehl, _s: Spielstand) { this.neues++; }
  async raus(s: Spielstand) { if (this.neues) { this.neues = 0; speicher.setz(KEY, JSON.stringify(s)); } }
  holeTal() { } async hof(id: string): Promise<Karte | null> { return this.tal.hoefe.find(k => k.id === id) || null; }
  reitlage(_l: Reitlage, _k: Karte) { } reitlageWeg() { }
  async melden(_h: string, _g: string) { return false; } async reserviere(_h: Handel, _n: string) { return true; } async daten(): Promise<string | null> { return null; }
  async loesche(_pw: string): Promise<string | null> { speicher.setz(KEY, null); return null; }
  async kurse(): Promise<KursKarte[]> { return []; } async kursRang(_k: string): Promise<KursRang | null> { return null; } async kursGeist(_k: string, _h?: string): Promise<KursGeist | null> { return null; }
  async kursFrei(_p: number, _s: Spielstand): Promise<string | null> { return 'Freigeben geht nur mit Verbindung zum Tal.'; } async kursWeg(_id: string) { } async kursStempel(_k: string, _a: number) { } kursLauf(_k: string, _q: Spur, _w: Wertung, _p: Pferd, _s: Spielstand) { }
}

// ---------------------------------------------------------------- Eigener Server

/** Was der Server über die anderen schickt: Aussehen nur einmal, danach kurze Zeilen [Nummer, x, z, blick, gang, reitet, satz, seit, Uhr]. */
interface Talfunk { wer?: [number, string, string, Karte['bild'], PlatzGast['pferd']][]; l?: [number, number, number, number, Gangart, 0 | 1, number, number, number][]; weg?: number[]; zahl: number }

class ServerNetz extends LokalNetz {
  art: Netz['art'] = 'server'; konto = true; private marke = speicher.hol('erbhof_marke') || ''; private nr = 0; private offen: Befehl[] = []; private unterwegs: { lauf: string; nr: number; b: Befehl[]; h: number } | null = null; private laeuft: Promise<void> | null = null; private strom: AbortController | null = null; private fehlversuche = 0; private rundum = new Map<number, PlatzGast>(); /** Die erste Meldung bittet um das ganze Bild. */ private frisch = true; private drossel = new LageDrossel(async l => { if (!(await this.ruf('platz', this.frisch ? { ...l, neu: 1 } : l)).ok) throw Error('Platz'); this.frisch = false; });
  constructor(testshop: boolean) { super(); this.testshop = testshop; this.lage = 'gut'; }
  private async ruf<T>(weg: string, daten?: unknown, bleib = false): Promise<{ ok: boolean; s: number; d: T }> {
    const r = await fetch('api/' + weg, { method: daten === undefined ? 'GET' : 'POST', headers: { ...(this.marke ? { authorization: 'Bearer ' + this.marke } : {}), ...(daten === undefined ? {} : { 'content-type': 'application/json' }) }, body: daten === undefined ? undefined : JSON.stringify(daten), keepalive: bleib, cache: 'no-store' });
    return { ok: r.ok, s: r.status, d: await r.json().catch(() => ({})) as T };
  }
  private merke(m: string) { this.marke = m; speicher.setz('erbhof_marke', m || null); }
  async lade() { if (!this.marke) return null; const r = await this.ruf<{ id: string; nr: number; stand: Spielstand; post: Brief[] }>('stand'); if (r.s === 401) { this.merke(''); return null; } if (!r.ok) throw Error('Server'); this.ich = r.d.id; this.nr = r.d.nr; this.post = r.d.post; this.offen = []; this.unterwegs = null; this.hoere(); return r.d.stand; }
  async neu(n: Neu) { const r = await this.ruf<{ token: string; id: string; nr: number; stand: Spielstand; notfall: string; fehler: string }>(this.marke ? 'neu' : 'konto', n); if (!r.ok) return { fehler: r.d.fehler || 'Der Server antwortet nicht.' }; if (r.d.token) this.merke(r.d.token); this.ich = r.d.id; this.nr = r.d.nr; this.post = []; this.offen = []; this.unterwegs = null; this.hoere(); return { stand: r.d.stand, notfall: r.d.notfall }; }
  async anmelden(name: string, pw: string, notfall = '') { const r = await this.ruf<{ token: string; fehler: string; notfall?: string }>(notfall ? 'notfall' : 'anmelden', { name, pw, ...(notfall ? { code: notfall } : {}) }).catch(() => null); if (!r) return { fehler: 'Der Server antwortet nicht.' }; if (!r.ok) return { fehler: r.d.fehler || 'Das hat nicht geklappt.' }; this.merke(r.d.token); return { notfall: r.d.notfall }; }
  abmelden() { void this.ruf('abmelden', {}).catch(() => { }); this.merke(''); this.strom?.abort(); this.strom = null; }
  nimm(b: Befehl, _s: Spielstand) { this.offen.push(b); }
  /** Schickt alles Offene. Kommt keine Antwort, geht dasselbe Paket später noch einmal raus; der Server erkennt es wieder. */
  raus(s: Spielstand, sofort = false): Promise<void> {
    if (this.laeuft) return sofort ? this.laeuft.then(() => this.raus(s)) : this.laeuft; if (!this.unterwegs) { if (!this.offen.length || !this.marke) return Promise.resolve(); this.unterwegs = { lauf: zufallsId(), nr: this.nr, b: packe(this.offen), h: standSumme(s) }; this.offen = []; }
    const u = this.unterwegs; return this.laeuft = (async () => {
      try {
        const r = await this.ruf<{ nr: number; stand?: Spielstand; grund?: string; post?: Brief[] }>('befehle', { ...u, geraet: GERAET }, sofort && JSON.stringify(u).length < 50000); if (r.s === 401) { this.lage = 'weg'; this.merke(''); this.beiErsatz(s, 'abgemeldet'); return; } if (r.s >= 500 || r.s === 429) throw Error('' + r.s);
        this.unterwegs = null; this.lage = 'gut'; this.fehlversuche = 0; this.nr = r.d.nr; if (r.d.post) this.nimmPost(r.d.post); if (r.d.stand) { this.offen = []; this.beiErsatz(r.d.stand, r.d.grund || ''); }
      } catch { this.lage = ++this.fehlversuche > 2 ? 'weg' : 'wartet'; } finally { this.laeuft = null; }
    })();
  }
  private nimmPost(l: Brief[]) { const neu = l.filter(b => !this.post.some(q => q.id === b.id)); if (neu.length) { this.post.push(...neu); this.beiPost(); } }
  holeTal() { void this.ruf<Tal>('tal').then(r => { if (r.ok) { this.tal = { ...r.d, hoefe: r.d.hoefe.map(karteSauber).filter((k): k is Karte => !!k) }; this.beiTal(); } }).catch(() => { }); }
  async kurse() { const r = await this.ruf<{ l: unknown[] }>('parcours').catch(() => null); return r?.ok ? r.d.l.map(kursSauber).filter((k): k is KursKarte => !!k) : []; }
  async kursRang(kenn: string) { const r = await this.ruf<KursRang>('parcours/' + encodeURIComponent(kenn)).catch(() => null); return r?.ok ? r.d : null; }
  async kursGeist(kenn: string, hof?: string) { const r = await this.ruf<unknown>('geist', { kenn, hof }).catch(() => null); return r?.ok ? geistSauber(r.d) : null; }
  async kursFrei(platz: number, s: Spielstand) { await this.raus(s, true); const r = await this.ruf<{ fehler?: string }>('parcoursfrei', { platz }).catch(() => null); return !r ? 'Der Server antwortet nicht.' : r.ok ? null : r.d.fehler || 'Das hat nicht geklappt.'; }
  async kursWeg(id: string) { await this.ruf('parcoursweg', { id }).catch(() => null); } async kursStempel(kenn: string, art: number) { await this.ruf('stempel', { kenn, art }).catch(() => null); }
  async hof(id: string) { const r = await this.ruf<unknown>('hof/' + encodeURIComponent(id)).catch(() => null); return r?.ok ? karteSauber(r.d) : null; }
  private hoere() {
    this.strom?.abort(); const ab = this.strom = new AbortController(); void (async () => {
      while (!ab.signal.aborted) {
        try {
          const r = await fetch('api/strom', { headers: { authorization: 'Bearer ' + this.marke }, signal: ab.signal }); if (!r.ok || !r.body) throw Error(); this.rundum.clear(); const l = r.body.pipeThrough(new TextDecoderStream()).getReader(); let rest = '';
          for (; ;) { const { done, value } = await l.read(); if (done) break; rest += value; for (let i; (i = rest.indexOf('\n\n')) >= 0; rest = rest.slice(i + 2)) { const m = /^data: (.*)$/m.exec(rest.slice(0, i)); if (!m) continue; const d = JSON.parse(m[1]) as { post?: Brief[]; tal?: Talfunk }; if (d.post) this.nimmPost(d.post); if (d.tal) this.nimmFunk(d.tal); } }
        } catch { /* neuer Versuch unten */ } await warteMs(4000 + Math.random() * 3000);
      }
    })();
  }
  private nimmFunk(d: Talfunk) {
    if (!this.drossel.will) return; for (const [k, id, name, bild, pferd] of d.wer || []) this.rundum.set(k, { x: 0, z: 0, blick: 0, gang: 0, reitet: false, satz: -1, seit: 0, ...this.rundum.get(k), id, name, bild, pferd });
    for (const [k, x, z, blick, gang, reitet, satz, seit, t] of d.l || []) { const g = this.rundum.get(k); if (g) this.rundum.set(k, { ...g, x, z, blick, gang, reitet: !!reitet, satz, seit, t }); } for (const k of d.weg || []) this.rundum.delete(k); this.beiPlatz([...this.rundum.values()], d.zahl);
  }
  reitlage(l: Reitlage) { this.drossel.nimm(l); } reitlageWeg() { this.rundum.clear(); this.frisch = true; this.drossel.aus(() => this.ruf('platz', { weg: true }, true)); }
  async melden(hof: string, grund: string) { return !!(await this.ruf('melden', { hof, grund }).catch(() => null))?.ok; }
  async daten() { const r = await this.ruf<unknown>('auskunft').catch(() => null); return r?.ok ? JSON.stringify(r.d, null, 1) : null; }
  async loesche(pw: string) { const r = await this.ruf<{ fehler?: string }>('loeschen', { pw }).catch(() => null); if (!r?.ok) return r?.d.fehler || 'Der Server antwortet nicht.'; this.merke(''); this.strom?.abort(); return null; }
}

// ---------------------------------------------------------------- Gehostete Seite: gemeinsame Datenbank und Raum

interface DbSnap { id: string; exists: boolean; data(): Record<string, unknown> | undefined; metadata: { fromCache: boolean } }
interface DbDoc { get(): Promise<DbSnap>; set(d: unknown): Promise<void>; delete(): Promise<void>; acquire(o: { holder: string; ttlMs?: number }): Promise<{ acquired: boolean }>; onSnapshot(f: (s: DbSnap) => void, e?: (e: { code: string }) => void): () => void }
interface DbListe { docs: DbSnap[]; metadata: { fromCache: boolean } }
interface Db { doc(p: string): DbDoc; collection(p: string): { limit(n: number): { onSnapshot(f: (s: DbListe) => void, e?: (e: { code: string }) => void): () => void } } }
interface Raumgast { peer: string; by: string | null; isMe: boolean; sameTab: boolean; kind: string; presence: Record<string, unknown> }
interface RaumKanal { presence(p: Record<string, unknown>): Promise<void>; onPeers(f: (c: { peers: readonly Raumgast[] }) => void, e?: () => void): () => void; leave(): Promise<void> }
interface ClaudeSeite { use(n: 'db'): Promise<Db | null>; use(n: 'user'): Promise<{ id(): Promise<string | null> } | null>; use(n: 'room'): Promise<{ join(n: string): Promise<RaumKanal> } | null> }
const seite = () => (window as unknown as { claude?: ClaudeSeite }).claude;

/** Beginn der ersten Talwoche in der gehosteten Fassung: Montag, 21. Dezember 2026, 0 Uhr. Der eigene Server führt seinen Beginn selbst. */
const TALSTART = Date.UTC(2026, 11, 20, 23);
class ArtifactNetz extends LokalNetz {
  art: Netz['art'] = 'artifact'; private nr = 0; private spiel = ''; /** Beginn der Sitzung, die zuletzt übernommen hat: die jüngste gilt. */ private seit = 0; private meine = false; private verdraengt = false; private gelesen = false; private laeuft = false; private raumTreff: RaumKanal | null = null; private karten = new Map<string, Karte>(); private verkauft = new Map<string, { von: string; verkaeufer: string; angebot: string; an: string }>(); private gruesse: { id: string; an: string; art: string; von: string; angebot?: string }[] = []; private karteAlt = ''; private karteZeit = 0; private abos: (() => void)[] = []; private kopf = ''; private koepfe = 0; private satz = [-1, 0]; private meineKarte: Karte | null = null; private leute: Raumgast[] = []; private leuteUhr = false; private gesehen = new Map<string, { wer: unknown; g: PlatzGast }>(); private drossel = new LageDrossel(l => this.funke(l)); private letzterStand: Spielstand | null = null;
  constructor(private db: Db, ich: string) { super(); this.ich = ich; this.lage = 'gut'; }
  private get eigen() { return this.db.doc(`data/users/${this.ich}/stand`); }
  private spiegel(s: Spielstand) { speicher.setz(KEY + '_netz', JSON.stringify({ ich: this.ich, nr: this.nr, spiel: this.spiel, seit: this.seit, stand: s })); }
  /** Trägt der gespeicherte Hof das Zeichen „neuanfang“, wurde er zurückgesetzt: Es geht wieder auf die Startseite, auch alte Stände im Browser zählen dann nicht mehr. */
  async lade() {
    let snap = await mitFrist(this.eigen.get(), 10000); if (snap && !snap.exists && snap.metadata.fromCache) snap = await mitFrist(this.eigen.get(), 6000); if (!snap || !snap.exists && snap.metadata.fromCache) throw Error('Datenbank antwortet nicht'); this.gelesen = true; this.meine = false; this.verdraengt = false; this.hoere();
    const d = snap.data() as { nr: number; spiel: string; seit?: number; stand: string; neuanfang?: boolean } | undefined; let s = d && !d.neuanfang ? ladeStand(d.stand) : null; if (d) { this.nr = d.nr; this.spiel = d.spiel; this.seit = d.seit || 0; this.neues = 1; }
    try { const m = JSON.parse(speicher.hol(KEY + '_netz') || 'null') as { ich: string; nr: number; spiel: string; seit?: number; stand: Spielstand } | null; if (m?.ich === this.ich && m.spiel === this.spiel && (m.seit || 0) === this.seit && m.nr > this.nr) { const l = ladeStand(JSON.stringify(m.stand)); if (l) { s = l; this.nr = m.nr; } } } catch { /* Spiegel unlesbar: der Stand aus der Datenbank gilt */ }
    if (!s && !d) { const alt = await super.lade(); if (alt) { s = alt; this.spiel = zufallsId(); this.neues++; } } return s;
  }
  async neu(n: Neu): ReturnType<Netz['neu']> { const s = neuStart(n.name, n.haar, n.haut, n.figur); this.spiel = zufallsId(); this.nr = 0; this.neues = 1; this.verdraengt = false; await this.raus(s, true); return { stand: s }; }
  nimm(b: Befehl, s: Spielstand) {
    this.neues++; if (b[0] === 'gruss' || b[0] === 'patendienst') { this.gruesse.push({ id: zufallsId(), an: b[1] as string, ...(b[0] === 'gruss' ? { art: b[2] as string } : { art: 'patin', angebot: patenAngebot(this.ich, b[2] as string, b[3] as string, b[4] as number) }), von: s.name }); if (this.gruesse.length > 40) this.gruesse.shift(); void this.db.doc('gruesse/' + this.ich).set({ l: this.gruesse }).catch(() => { }); }
    if (b[0] === 'zurueck' || b[0] === 'anbieten') this.karteAlt = '';
  }
  async raus(s: Spielstand, sofort = false) {
    this.letzterStand = s; if (!this.neues || this.laeuft || !this.gelesen || this.verdraengt) return; this.laeuft = true; if (!this.meine) { this.meine = true; this.seit = Math.max(Date.now(), this.seit + 1); } const n = this.neues; this.neues = 0; this.nr += n; this.spiegel(s);
    try { await this.eigen.set({ nr: this.nr, spiel: this.spiel, geraet: GERAET, seit: this.seit, zeit: Date.now(), stand: JSON.stringify(s) }); this.lage = 'gut'; } catch { this.neues += n; this.nr -= n; this.lage = 'wartet'; }
    try { const k = karte(s, this.ich), t = JSON.stringify(k); if (s.tut >= TUT_ENDE && t !== this.karteAlt && (sofort || Date.now() - this.karteZeit > 60000)) { this.karteAlt = t; this.karteZeit = Date.now(); await this.db.doc('hoefe/' + this.ich).set({ ...JSON.parse(t), zeit: Date.now() }); } } catch { this.karteAlt = ''; } this.laeuft = false;
  }
  private hoere() {
    if (this.abos.length) return; const weg = () => { this.lage = 'weg'; };
    this.abos.push(this.eigen.onSnapshot(sn => { const d = sn.data() as { nr: number; geraet: string; seit?: number; stand: string; spiel: string } | undefined; if (!d || sn.metadata.fromCache || d.geraet === GERAET || this.verdraengt || !this.meine || (d.seit || 0) <= this.seit) return; const s = ladeStand(d.stand); if (s && this.letzterStand) { this.verdraengt = true; this.nr = d.nr; this.spiel = d.spiel; this.seit = d.seit || 0; this.neues = 0; this.spiegel(s); this.beiErsatz(s, 'geraet'); } }, weg));
    this.abos.push(this.db.collection('hoefe').limit(300).onSnapshot(l => { this.karten.clear(); for (const d of l.docs) { const k = karteSauber({ ...d.data(), id: d.id }); if (k) this.karten.set(k.id, k); } this.rechne(); }));
    this.abos.push(this.db.collection('kaeufe').limit(1000).onSnapshot(l => { this.verkauft.clear(); for (const d of l.docs) { const q = d.data() as { von?: unknown; hof?: unknown; angebot?: unknown; kaeufer?: unknown }; const e = { von: kurz(q.von, 16), verkaeufer: kurz(q.hof, 60), angebot: kurz(q.angebot, 12), an: kurz(q.kaeufer, 60) }; this.verkauft.set(d.id.replace('~', ':'), e); if (e.verkaeufer === this.ich) this.brief({ id: 'e' + d.id, art: 'erloes', von: e.von, wert: 0, angebot: e.angebot }); } this.rechne(); }));
    this.abos.push(this.db.collection('gruesse').limit(300).onSnapshot(l => { for (const d of l.docs) { const q = (d.data() as { l?: unknown[] })?.l; if (!Array.isArray(q)) continue; if (d.id === this.ich) { if (!this.gruesse.length) this.gruesse = q as typeof this.gruesse; continue; } for (const b of q.slice(-40) as { id: unknown; an: unknown; art: unknown; von: unknown; angebot?: unknown }[]) if (b && b.an === this.ich && typeof b.art === 'string' && (b.art in GRUSS || b.art === 'patin' && String(b.angebot).startsWith(d.id + '|'))) this.brief({ ...(b.art === 'patin' ? { angebot: kurz(b.angebot, 90) } : {}), id: kurz(b.id, 20), art: b.art as Brief['art'], von: nameOk(kurz(b.von, 16)) ? kurz(b.von, 16) : 'Ein Nachbarhof', wert: 0 }); } }));
  }
  private brief(b: Brief) { if (this.post.some(q => q.id === b.id)) return; this.post.push(b); this.beiPost(); }
  private rechne() { this.tal = talBild([...this.karten.values()], this.ich, id => this.verkauft.has(id), wocheVon(TALSTART, Date.now())); this.beiTal(); }
  holeTal() { this.rechne(); } async hof(id: string) { return this.karten.get(id) || null; }
  /** Wer zuerst zugreift, bekommt das Pferd: kurze Sperre, nachsehen, eintragen. */
  async reserviere(h: Handel, name: string): Promise<boolean> { const d = this.db.doc('kaeufe/' + h.id.replace(':', '~')); try { if (!(await d.acquire({ holder: this.ich + GERAET, ttlMs: 8000 })).acquired) return false; const s = await d.get(); if (s.data()?.kaeufer) return false; await d.set({ kaeufer: this.ich, von: name, hof: h.hof, angebot: h.id.split(':')[1], preis: h.preis, zeit: Date.now() }); return true; } catch { return false; } }
  async loesche() { try { this.abos.forEach(a => a()); this.abos = []; this.reitlageWeg(); await this.db.doc('hoefe/' + this.ich).delete(); await this.db.doc('gruesse/' + this.ich).delete(); await this.db.doc('parcours/' + this.ich).delete(); await this.eigen.delete(); speicher.setz(KEY + '_netz', null); speicher.setz(KEY, null); this.neues = 0; this.nr = 0; this.spiel = ''; this.letzterStand = null; return null; } catch { return 'Das hat nicht geklappt. Bitte später noch einmal versuchen.'; } }
  private async treff() { if (this.raumTreff) return this.raumTreff; const r = await seite()?.use('room'); if (!r) return null; const k = this.raumTreff = await r.join('dorfplatz'); k.onPeers(c => { this.leute = c.peers.filter(p => p.kind === 'viewer' && !p.sameTab && !!p.presence.da); if (this.leuteUhr) return; this.leuteUhr = true; setTimeout(() => { this.leuteUhr = false; this.zeigeLeute(); }, 90); }, () => { this.raumTreff = null; this.kopf = ''; }); return k; }
  /** Name, Bild und Pferd gehen nur hinaus, wenn sich daran etwas geändert hat; wer zählt mit. */
  private async funke(l: Reitlage) {
    try {
      const t = await this.treff(), k = this.meineKarte; if (!t || !k || !this.drossel.will) return; const pferd = k.pferde.find(p => p.id === l.pferd) || k.pferde[0] || null, kopf = JSON.stringify([k.name, k.bild, pferd]), neu = kopf !== this.kopf; if (this.satz[0] !== l.satz) this.satz = [l.satz, Date.now()];
      this.kopf = kopf; await t.presence({ da: 1, x: l.x, z: l.z, blick: l.blick, gang: l.gang, reitet: l.reitet ? 1 : 0, satz: l.satz, seit: this.satz[1], t: Date.now(), ...(neu ? { name: k.name, bild: k.bild, pferd, wer: ++this.koepfe } : {}) });
    } catch (e) { this.raumTreff = null; this.kopf = ''; throw e; }
  }
  private zeigeLeute() {
    const ich = this.drossel.will; if (!ich) return; const orte = this.leute.map(p => ({ p, l: lageSauber(p.presence) })).flatMap(q => q.l ? [{ ...q.l, p: q.p }] : []), nah = inSicht(orte, ich.x, ich.z, q => this.gesehen.has(q.p.peer)), neu = new Map<string, { wer: unknown; g: PlatzGast }>();
    for (const { p, ...l } of nah) { const q = p.presence, a = this.gesehen.get(p.peer), g = a && a.wer === q.wer ? a.g : platzGast(q, p.peer); if (g) neu.set(p.peer, { wer: q.wer, g: { ...g, ...l, seit: zahlR(q.seit, 0, 9e15), t: zahlR(q.t, 0, 9e15) } }); } this.gesehen = neu; this.beiPlatz([...neu.values()].map(q => q.g), orte.length);
  }
  reitlage(l: Reitlage, k: Karte) { this.meineKarte = k; this.drossel.nimm(l); }
  // Parcours: jeder Hof schreibt nur sein eigenes Blatt. Jede fremde Spur wird hier noch einmal gewertet, eine erfundene Zeit fällt heraus.
  private blaetter = new Map<string, TalKurse>(); private blattDa: Promise<void> | null = null; private kursGut = new Map<string, Wertung | null>();
  private kurseHoeren(): Promise<void> { return this.blattDa ||= new Promise(ja => { this.abos.push(this.db.collection('parcours').limit(300).onSnapshot(l => { for (const d of l.docs) { const q = d.data() as { t?: string }; try { const b = JSON.parse(String(q?.t || '{}')) as TalKurse; this.blaetter.set(d.id, { frei: Array.isArray(b.frei) ? b.frei.slice(0, 3) : [], lauf: b.lauf && typeof b.lauf === 'object' ? b.lauf : {}, lob: b.lob && typeof b.lob === 'object' ? b.lob : {}, name: b.name, bild: b.bild }); } catch { /* unlesbares Blatt */ } } ja(); })); setTimeout(ja, 6000); }); }
  private get meinBlatt(): TalKurse { let b = this.blaetter.get(this.ich); if (!b) this.blaetter.set(this.ich, b = { frei: [], lauf: {}, lob: {} }); return b; }
  private async schreibBlatt(s?: Spielstand) { const b = this.meinBlatt; if (s) { b.name = s.name; b.bild = karte(s, this.ich).bild; } const k = Object.keys(b.lauf); for (const x of k.slice(0, Math.max(0, k.length - 30))) delete b.lauf[x]; await this.db.doc('parcours/' + this.ich).set({ t: JSON.stringify(b), zeit: Date.now() }); }
  private kursVon(kenn: string): Parcours | null { if (kenn[0] === 'w') return wochenParcours(+kenn.slice(1)); for (const b of this.blaetter.values()) for (const f of b.frei) if (f?.id === kenn) return parcoursSauber(f.p); return null; }
  private wert(kenn: string, hof: string): Wertung | null { const l = this.blaetter.get(hof)?.lauf[kenn], p = l && this.kursVon(kenn); if (!l || !p) return null; const k = kenn + hof + summe32(JSON.stringify(l)); if (!this.kursGut.has(k)) { const w = laufWerten(p, l.spur, { tempo: zahlR(l.wert?.[0], 0, 100), springen: zahlR(l.wert?.[1], 0, 100) }); this.kursGut.set(k, w.ok ? w : null); } return this.kursGut.get(k)!; }
  private rangliste(kenn: string) { return [...this.blaetter.keys()].flatMap(h => { const w = this.wert(kenn, h), n = kurz(this.blaetter.get(h)!.name, 16); return w ? [{ id: h, name: n && nameOk(n) ? n : 'Nachbarhof', zeit: w.zeit, fehler: w.fehler, summe: w.summe }] : []; }).sort((a, b) => a.summe - b.summe); }
  async kurse() { await this.kurseHoeren(); return [...this.blaetter].flatMap(([hof, b]) => b.frei.map(f => ({ hof, zeit: zahlR(f?.zeit, 0, 9e15), k: kursSauber({ id: f?.id, hof, von: b.name, p: f?.p, laeufe: this.rangliste(String(f?.id)).length, lob: [...this.blaetter.values()].filter(q => q.lob[String(f?.id)] !== undefined).length }) }))).filter(q => q.k).sort((a, b) => b.zeit - a.zeit).map(q => q.k!); }
  async kursRang(kenn: string) { await this.kurseHoeren(); const l = this.rangliste(kenn), i = l.findIndex(q => q.id === this.ich), st = [0, 0, 0]; for (const b of this.blaetter.values()) if (b.lob[kenn] in st) st[b.lob[kenn]]++; return { rang: l.slice(0, 20), platz: i + 1, ich: l[i] || null, stempel: st, meiner: this.meinBlatt.lob[kenn] ?? -1 }; }
  async kursGeist(kenn: string, hof?: string) { await this.kurseHoeren(); const h = hof || this.rangliste(kenn)[0]?.id, b = h ? this.blaetter.get(h) : null; return b?.lauf[kenn] && this.wert(kenn, h!) ? geistSauber({ hof: h, name: b.name, spur: b.lauf[kenn].spur, pferd: b.lauf[kenn].pferd, bild: b.bild }) : null; }
  async kursFrei(platz: number, s: Spielstand) { await this.kurseHoeren(); const q = s.parcours?.entwurf[platz], p = q && parcoursSauber(q), b = this.meinBlatt; if (!p || parcoursFehler(p)) return 'Diesen Entwurf gibt es nicht.'; if (!q.gut) return 'Erst selbst fehlerfrei reiten.'; if (p.name === 'Ohne Namen' || !nameOk(p.name)) return 'Gib dem Parcours erst einen Namen.'; if (b.frei.some(f => parcoursGleich(f.p, p))) return 'Diesen Parcours reitet das Tal schon.'; if (b.frei.length >= 3) return 'Höchstens 3 Parcours je Hof. Nimm erst einen zurück.'; const id = 't' + zufallsId(); b.frei.push({ id, p, zeit: Date.now() }); if (this.probe && parcoursGleich(this.probe.e, p)) b.lauf[id] = this.probe.l; try { await this.schreibBlatt(s); return null; } catch { b.frei.pop(); delete b.lauf[id]; return 'Das hat nicht geklappt. Bitte später noch einmal versuchen.'; } }
  async kursWeg(id: string) { await this.kurseHoeren(); const b = this.meinBlatt; b.frei = b.frei.filter(f => f.id !== id); await this.schreibBlatt().catch(() => { }); }
  async kursStempel(kenn: string, art: number) { await this.kurseHoeren(); this.meinBlatt.lob[kenn] = art; await this.schreibBlatt().catch(() => { }); }
  /** Der beste fehlerfreie Probelauf dieser Sitzung über einen eigenen Entwurf. Beim Freigeben steht er gleich in der Rangliste, damit die Nächsten jemanden vor sich haben. */
  private probe: { e: Parcours; summe: number; l: TalKurse['lauf'][string] } | null = null;
  kursLauf(kenn: string, spur: Spur, w: Wertung, p: Pferd, s: Spielstand) {
    const lauf: TalKurse['lauf'][string] = { spur, pferd: kartenPferd(p), wert: [p.wert.tempo, p.wert.springen] }, e = kenn[0] === 'e' && !w.fehler ? parcoursSauber(s.parcours?.entwurf[+kenn.slice(1)]) : null; if (e && (!this.probe || w.summe < this.probe.summe || !parcoursGleich(this.probe.e, e))) this.probe = { e, summe: w.summe, l: lauf };
    if (kenn[0] !== 't' && kenn[0] !== 'w') return; void this.kurseHoeren().then(() => { const alt = this.wert(kenn, this.ich); if (alt && alt.summe <= w.summe) return; const l = this.meinBlatt.lauf; delete l[kenn]; l[kenn] = lauf; return this.schreibBlatt(s); }).catch(() => { });
  }
  reitlageWeg() { this.kopf = ''; this.gesehen.clear(); this.drossel.aus(async () => this.raumTreff?.presence({ da: null })); }
}
interface TalKurse { frei: { id: string; p: Parcours; zeit: number }[]; lauf: Record<string, { spur: Spur; pferd: Karte['pferde'][number]; wert: [number, number] }>; lob: Record<string, number>; name?: string; bild?: Karte['bild'] }
/** Aussehen eines anderen prüfen. Es ist fremde Hand, der Ort kommt aus lageSauber. */
function platzGast(q: Record<string, unknown>, id: string): PlatzGast | null {
  const k = karteSauber({ id, name: q.name, bauten: [], pferde: q.pferd ? [q.pferd] : [], bild: q.bild }); return k && { id, name: k.name, bild: k.bild, pferd: k.pferde[0] || null, x: 0, z: 0, blick: 0, gang: 0, reitet: false, satz: -1, seit: 0 };
}

/** Sucht den besten Weg in die gemeinsame Welt. */
async function verbinde(): Promise<Netz> {
  const c = seite(); if (c?.use) { const [db, user] = await Promise.all([mitFrist(c.use('db'), 12000), mitFrist(c.use('user'), 12000)]).catch(() => [null, null] as const), id = user ? await mitFrist(user.id(), 6000).catch(() => null) : null; return db && id ? new ArtifactNetz(db, id) : new LokalNetz(); }
  if (/^https?:$/.test(location.protocol)) try { const r = await mitFrist(fetch('api/da', { cache: 'no-store' }), 6000), d = r?.ok ? await r.json() as { spiel?: string; testshop?: boolean } : null; if (d?.spiel === 'erbhof') return new ServerNetz(!!d.testshop); } catch { /* kein Spielserver unter dieser Adresse */ }
  return new LokalNetz();
}
