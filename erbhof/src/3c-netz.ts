interface Reitlage { x: number; z: number; blick: number; gang: Gangart; reitet: boolean; pferd: string; satz: number }
// Verbindung zur gemeinsamen Welt. Drei Wege, eine Schnittstelle:
//   server    eigener Spielserver (server/server.mjs), hat bei jeder Regel das letzte Wort
//   artifact  gehostete Seite mit gemeinsamer Datenbank und Raum, Spielstand liegt beim Konto des Betrachters
//   lokal     Datei ohne Netz, Spielstand nur auf diesem Gerät

interface PlatzGast { id: string; name: string; bild: Karte['bild']; pferd: Karte['pferde'][number] | null; x: number; z: number; satz: number; seit: number; blick?: number; gang?: number; reitet?: boolean }
interface Konto { id: string; name: string; notfall?: string }
type Neu = { name: string; haar: string; haut: string; pw?: string };
interface Netz {
  art: 'server' | 'artifact' | 'lokal'; ich: string; testshop: boolean; lage: 'gut' | 'wartet' | 'weg'; post: Brief[]; tal: Tal; konto: boolean;
  /** Der Server hat einen anderen Stand als dieses Gerät. */
  beiErsatz: (s: Spielstand, grund: string) => void; beiPost: () => void; beiTal: () => void; beiPlatz: (l: PlatzGast[]) => void;
  /** Eigener Stand oder null, wenn es noch keinen Hof gibt. */
  lade(): Promise<Spielstand | null>;
  neu(n: Neu): Promise<{ stand: Spielstand; notfall?: string } | { fehler: string }>;
  anmelden(name: string, pw: string, notfall?: string): Promise<{ fehler?: string; notfall?: string }>;
  abmelden(): void;
  nimm(b: Befehl, s: Spielstand): void; raus(s: Spielstand, sofort?: boolean): Promise<void>;
  holeTal(): void; hof(id: string): Promise<Karte | null>;
  platz(x: number, z: number, satz: number, bild: Karte): void; platzWeg(): void; lageStumm?(l: Reitlage, k: Karte): void; lageWeg?(): void;
  melden(hof: string, grund: string): Promise<boolean>;
  /** Sichert ein Angebot im Talmarkt, bevor bezahlt wird. */
  reserviere(h: Handel, name: string): Promise<boolean>;
  /** Alles, was über den Spieler gespeichert ist, als Text. */
  daten(): Promise<string | null>;
  /** Löscht alles. Liefert den Grund, falls es nicht ging. */
  loesche(pw: string): Promise<string | null>;
}
const KEY = 'erbhof_v1';
const speicher = { hol(k: string) { try { return localStorage.getItem(k); } catch { return null; } }, setz(k: string, v: string | null) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* ohne Speicher läuft das Spiel weiter */ } } };
const zufallsId = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), b => 'abcdefghijkmnpqrstuvwxyz23456789'[b & 31]).join('');
const GERAET = zufallsId();
const warteMs = (ms: number) => new Promise<void>(r => setTimeout(r, ms));
const mitFrist = <T,>(p: Promise<T>, ms: number): Promise<T | null> => Promise.race([p, warteMs(ms).then(() => null)]);

/** Gemeinsames Grundgerüst; ohne Netz ist das auch schon alles. */
class LokalNetz implements Netz {
  art: Netz['art'] = 'lokal'; ich = 'ich'; testshop = true; lage: Netz['lage'] = 'weg'; post: Brief[] = []; tal: Tal = LEERES_TAL; konto = false; beiErsatz: Netz['beiErsatz'] = () => { }; beiPost = () => { }; beiTal = () => { }; beiPlatz: Netz['beiPlatz'] = () => { }; protected neues = 0;
  async lade(): Promise<Spielstand | null> { const t = speicher.hol(KEY); return t ? ladeStand(t) : null; }
  async neu(n: Neu): ReturnType<Netz['neu']> { const s = neuesSpiel(n.name, n.haar, n.haut); speicher.setz(KEY, JSON.stringify(s)); return { stand: s }; }
  async anmelden(_n: string, _p: string, _c?: string): Promise<{ fehler?: string; notfall?: string }> { return { fehler: 'Hier gibt es keine Konten.' }; }
  abmelden() { }
  nimm(_b: Befehl, _s: Spielstand) { this.neues++; }
  async raus(s: Spielstand) { if (this.neues) { this.neues = 0; speicher.setz(KEY, JSON.stringify(s)); } }
  holeTal() { } async hof(id: string): Promise<Karte | null> { return this.tal.hoefe.find(k => k.id === id) || null; }
  platz(_x: number, _z: number, _satz: number, _b: Karte) { } platzWeg() { }
  async melden(_h: string, _g: string) { return false; } async reserviere(_h: Handel, _n: string) { return true; } async daten(): Promise<string | null> { return null; }
  async loesche(_pw: string): Promise<string | null> { speicher.setz(KEY, null); return null; }
}

// ---------------------------------------------------------------- Eigener Server

class ServerNetz extends LokalNetz {
  art: Netz['art'] = 'server'; konto = true; private marke = speicher.hol('erbhof_marke') || ''; private nr = 0; private offen: Befehl[] = []; private unterwegs: { lauf: string; nr: number; b: Befehl[]; h: number } | null = null; private laeuft: Promise<void> | null = null; private strom: AbortController | null = null; private fehlversuche = 0;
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
  async hof(id: string) { const r = await this.ruf<unknown>('hof/' + encodeURIComponent(id)).catch(() => null); return r?.ok ? karteSauber(r.d) : null; }
  private hoere() {
    this.strom?.abort(); const ab = this.strom = new AbortController(); void (async () => {
      while (!ab.signal.aborted) {
        try {
          const r = await fetch('api/strom', { headers: { authorization: 'Bearer ' + this.marke }, signal: ab.signal }); if (!r.ok || !r.body) throw Error(); const l = r.body.pipeThrough(new TextDecoderStream()).getReader(); let rest = '';
          for (; ;) { const { done, value } = await l.read(); if (done) break; rest += value; for (let i; (i = rest.indexOf('\n\n')) >= 0; rest = rest.slice(i + 2)) { const m = /^data: (.*)$/m.exec(rest.slice(0, i)); if (!m) continue; const d = JSON.parse(m[1]) as { post?: Brief[]; platz?: PlatzGast[] }; if (d.post) this.nimmPost(d.post); if (d.platz) this.beiPlatz(d.platz); } }
        } catch { /* neuer Versuch unten */ } await warteMs(4000 + Math.random() * 3000);
      }
    })();
  }
  platz(x: number, z: number, satz: number) { void this.ruf('platz', { x, z, satz }).catch(() => { }); } platzWeg() { void this.ruf('platz', { weg: true }, true).catch(() => { }); }
  async melden(hof: string, grund: string) { return !!(await this.ruf('melden', { hof, grund }).catch(() => null))?.ok; }
  async daten() { const r = await this.ruf<unknown>('auskunft').catch(() => null); return r?.ok ? JSON.stringify(r.d, null, 1) : null; }
  async loesche(pw: string) { const r = await this.ruf<{ fehler?: string }>('loeschen', { pw }).catch(() => null); if (!r?.ok) return r?.d.fehler || 'Der Server antwortet nicht.'; this.merke(''); this.strom?.abort(); return null; }
}

// ---------------------------------------------------------------- Gehostete Seite: gemeinsame Datenbank und Raum

interface DbSnap { id: string; exists: boolean; data(): Record<string, unknown> | undefined; metadata: { fromCache: boolean } }
interface DbDoc { get(): Promise<DbSnap>; set(d: unknown): Promise<void>; delete(): Promise<void>; acquire(o: { holder: string; ttlMs?: number }): Promise<{ acquired: boolean }>; onSnapshot(f: (s: DbSnap) => void, e?: (e: { code: string }) => void): () => void }
interface DbListe { docs: DbSnap[]; metadata: { fromCache: boolean } }
interface Db { doc(p: string): DbDoc; collection(p: string): { limit(n: number): { onSnapshot(f: (s: DbListe) => void, e?: (e: { code: string }) => void): () => void } } }
interface RaumKanal { presence(p: Record<string, unknown>): Promise<void>; onPeers(f: (c: { peers: readonly { peer: string; by: string | null; isMe: boolean; sameTab: boolean; kind: string; presence: Record<string, unknown> }[] }) => void, e?: () => void): () => void; leave(): Promise<void> }
interface ClaudeSeite { use(n: 'db'): Promise<Db | null>; use(n: 'user'): Promise<{ id(): Promise<string | null> } | null>; use(n: 'room'): Promise<{ join(n: string): Promise<RaumKanal> } | null> }
const seite = () => (window as unknown as { claude?: ClaudeSeite }).claude;

/** Beginn der ersten Talwoche in der gehosteten Fassung: Montag, 21. Dezember 2026, 0 Uhr. Der eigene Server führt seinen Beginn selbst. */
const TALSTART = Date.UTC(2026, 11, 20, 23);
class ArtifactNetz extends LokalNetz {
  art: Netz['art'] = 'artifact'; private nr = 0; private spiel = ''; /** Beginn der Sitzung, die zuletzt übernommen hat: die jüngste gilt. */ private seit = 0; private meine = false; private verdraengt = false; private gelesen = false; private laeuft = false; private raumTreff: RaumKanal | null = null; private karten = new Map<string, Karte>(); private verkauft = new Map<string, { von: string; verkaeufer: string; angebot: string; an: string }>(); private gruesse: { id: string; an: string; art: string; von: string }[] = []; private karteAlt = ''; private karteZeit = 0; private abos: (() => void)[] = []; private raumWill = false; private letzterStand: Spielstand | null = null;
  constructor(private db: Db, ich: string) { super(); this.ich = ich; this.lage = 'gut'; }
  private get eigen() { return this.db.doc(`data/users/${this.ich}/stand`); }
  private spiegel(s: Spielstand) { speicher.setz(KEY + '_netz', JSON.stringify({ ich: this.ich, nr: this.nr, spiel: this.spiel, seit: this.seit, stand: s })); }
  async lade() {
    let snap = await mitFrist(this.eigen.get(), 10000); if (snap && !snap.exists && snap.metadata.fromCache) snap = await mitFrist(this.eigen.get(), 6000); if (!snap || !snap.exists && snap.metadata.fromCache) throw Error('Datenbank antwortet nicht'); this.gelesen = true; this.meine = false; this.verdraengt = false; this.hoere();
    const d = snap.data() as { nr: number; spiel: string; seit?: number; stand: string } | undefined; let s = d ? ladeStand(d.stand) : null; if (d) { this.nr = d.nr; this.spiel = d.spiel; this.seit = d.seit || 0; this.neues = 1; }
    try { const m = JSON.parse(speicher.hol(KEY + '_netz') || 'null') as { ich: string; nr: number; spiel: string; seit?: number; stand: Spielstand } | null; if (m?.ich === this.ich && m.spiel === this.spiel && (m.seit || 0) === this.seit && m.nr > this.nr) { const l = ladeStand(JSON.stringify(m.stand)); if (l) { s = l; this.nr = m.nr; } } } catch { /* Spiegel unlesbar: der Stand aus der Datenbank gilt */ }
    if (!s && !d) { const alt = await super.lade(); if (alt) { s = alt; this.spiel = zufallsId(); this.neues++; } } return s;
  }
  async neu(n: Neu): ReturnType<Netz['neu']> { const s = neuesSpiel(n.name, n.haar, n.haut); this.spiel = zufallsId(); this.nr = 0; this.neues = 1; this.verdraengt = false; await this.raus(s, true); return { stand: s }; }
  nimm(b: Befehl, s: Spielstand) {
    this.neues++; if (b[0] === 'gruss') { this.gruesse.push({ id: zufallsId(), an: b[1] as string, art: b[2] as string, von: s.name }); if (this.gruesse.length > 40) this.gruesse.shift(); void this.db.doc('gruesse/' + this.ich).set({ l: this.gruesse }).catch(() => { }); }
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
    this.abos.push(this.db.collection('gruesse').limit(300).onSnapshot(l => { for (const d of l.docs) { const q = (d.data() as { l?: unknown[] })?.l; if (!Array.isArray(q)) continue; if (d.id === this.ich) { if (!this.gruesse.length) this.gruesse = q as typeof this.gruesse; continue; } for (const b of q.slice(-40) as { id: unknown; an: unknown; art: unknown; von: unknown }[]) if (b && b.an === this.ich && typeof b.art === 'string' && b.art in GRUSS) this.brief({ id: kurz(b.id, 20), art: b.art as Brief['art'], von: nameOk(kurz(b.von, 16)) ? kurz(b.von, 16) : 'Ein Nachbarhof', wert: 0 }); } }));
  }
  private brief(b: Brief) { if (this.post.some(q => q.id === b.id)) return; this.post.push(b); this.beiPost(); }
  private rechne() { this.tal = talBild([...this.karten.values()], this.ich, id => this.verkauft.has(id), wocheVon(TALSTART, Date.now())); this.beiTal(); }
  holeTal() { this.rechne(); } async hof(id: string) { return this.karten.get(id) || null; }
  /** Wer zuerst zugreift, bekommt das Pferd: kurze Sperre, nachsehen, eintragen. */
  async reserviere(h: Handel, name: string): Promise<boolean> { const d = this.db.doc('kaeufe/' + h.id.replace(':', '~')); try { if (!(await d.acquire({ holder: this.ich + GERAET, ttlMs: 8000 })).acquired) return false; const s = await d.get(); if (s.data()?.kaeufer) return false; await d.set({ kaeufer: this.ich, von: name, hof: h.hof, angebot: h.id.split(':')[1], preis: h.preis, zeit: Date.now() }); return true; } catch { return false; } }
  async loesche() { try { this.abos.forEach(a => a()); this.abos = []; this.platzWeg(); await this.db.doc('hoefe/' + this.ich).delete(); await this.db.doc('gruesse/' + this.ich).delete(); await this.eigen.delete(); speicher.setz(KEY + '_netz', null); speicher.setz(KEY, null); this.neues = 0; this.nr = 0; this.spiel = ''; this.letzterStand = null; return null; } catch { return 'Das hat nicht geklappt. Bitte später noch einmal versuchen.'; } }
  private async treff() { if (this.raumTreff) return this.raumTreff; const r = await seite()?.use('room'); if (!r) return null; const k = this.raumTreff = await r.join('dorfplatz'); k.onPeers(c => this.beiPlatz(c.peers.filter(p => p.kind === 'viewer' && !p.sameTab && p.presence.da).map(p => platzGast(p.presence, p.peer)).filter((g): g is PlatzGast => !!g))); return k; }
  platz(x: number, z: number, satz: number, k: Karte) { this.raumWill = true; void this.treff().then(t => { if (this.raumWill) return t?.presence({ da: 1, x, z, satz, seit: Date.now(), name: k.name, bild: k.bild, pferd: k.pferde[0] || null }); }).catch(() => { this.raumTreff = null; }); }
  platzWeg() { this.raumWill = false; void this.raumTreff?.presence({ da: null }).catch(() => { }); }
}
/** Angaben anderer Spieler auf dem Dorfplatz prüfen. */
function platzGast(q: Record<string, unknown>, id: string): PlatzGast | null {
  const k = karteSauber({ id, name: q.name, bauten: [], pferde: q.pferd ? [q.pferd] : [], bild: q.bild }); return k && { id, name: k.name, bild: k.bild, pferd: k.pferde[0] || null, x: zahlR(q.x, -9, 9), z: zahlR(q.z, -9, 9), satz: Math.round(zahlR(q.satz ?? -1, -1, SAETZE.length - 1)), seit: zahlR(q.seit, 0, 9e15) };
}

/** Sucht den besten Weg in die gemeinsame Welt. */
async function verbinde(): Promise<Netz> {
  const c = seite(); if (c?.use) { const [db, user] = await Promise.all([mitFrist(c.use('db'), 12000), mitFrist(c.use('user'), 12000)]).catch(() => [null, null] as const), id = user ? await mitFrist(user.id(), 6000).catch(() => null) : null; return db && id ? new ArtifactNetz(db, id) : new LokalNetz(); }
  if (/^https?:$/.test(location.protocol)) try { const r = await mitFrist(fetch('api/da', { cache: 'no-store' }), 6000), d = r?.ok ? await r.json() as { spiel?: string; testshop?: boolean } : null; if (d?.spiel === 'erbhof') return new ServerNetz(!!d.testshop); } catch { /* kein Spielserver unter dieser Adresse */ }
  return new LokalNetz();
}
