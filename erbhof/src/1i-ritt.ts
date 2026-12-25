// Freies Reiten: aufsitzen, durch das Tal, absitzen. Hier steht, was heute draußen liegt, was ein Ritt bewirkt und wie der Server ihn prüft.

/** ritt: gesatteltes Pferd, Tag und Uhrzeit des Aufsitzens, war: Gegenden, die es dabei schon gesehen hat */
interface Spielstand { ritt?: { p: string; tag: number; min: number; war?: Revier[]; /** Mit der Kleinbahn am Meer */ wo?: 'kueste' } }
/** liegt: Fundstücke von heute („wald:3“), stueck: davon frei gefunden, eisen: aufgesammelte Hufeisen */
interface Heute { ein: number; aus: number; ansehen: number; goldritt: boolean; tausch?: boolean; liegt?: string[]; stueck?: number; eisen?: number[] }

/** Tempo der Gänge in Einheiten je Sekunde, je nach Tempowert des Pferds mal .93 bis 1.15. */
const GANG_TEMPO = [0, 1.05, 2.45, 4.4, 6.5];
/** Ein Ritt über RITT_GANZ wirkt wie ein Ausritt, ab RITT_ZAEHLT ist er einer, nach RITT_VOLL wird es nicht mehr mehr. */
const RITT_GANZ = 400, RITT_ZAEHLT = 200, RITT_VOLL = 1000, RITT_ENDE = 1260;
/** Schneller als RITT_TEMPO geht es nicht (der flotteste Renngalopp hat 7.5), und zwischen zwei Sprüngen liegt mindestens SPRUNG_WEG. */
const RITT_TEMPO = 8, SPRUNG_WEG = 25;
const STUECKE_AM_TAG = 2, HUFEISEN_AM_TAG = 8, HUFEISEN_TALER = 5;
const REVIERE = Object.keys(FUNDORTE) as Revier[]; Object.setPrototypeOf(FUNDORTE, null);

// ---------------------------------------------------------------- Was heute draußen liegt

/** Zahl von 0 bis n - 1 aus Tag und Stichwort. Ein eigener Würfel, damit Nachsehen den Zufall des Spielstands nicht verändert. */
const tagWurf = (tag: number, was: string, n: number): number => { let h = summe32(was + ':' + tag); h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39); return ((h ^ (h >>> 15)) >>> 0) % n; };
/** Das Hindernis vor einem Fundort, falls eines davor liegt. */
const huerdeVor = (r: Revier, nr: number): Huerde | undefined => { const id = FUNDORTE[r]?.[nr]?.hinter; return id ? HUERDEN.find(h => h.id === id) : undefined; };
/** Reicht der Wert des Pferds für das Hindernis? */
const kann = (p: Pferd, h: Huerde): boolean => p.wert[h.wert] >= h.ab;
/** In jedem Revier liegt an einem von drei Tagen etwas. Jeden dritten Tag kommt ein Stück dazu, das hinter einem Hindernis wartet. */
function legeFunde(s: Spielstand): string[] {
  const t = s.tag, rest = (r: Revier) => { const da = fundeVon(s, r); return FUNDORTE[r].map((_, i) => i).filter(i => !da.includes(i)); }, offen = REVIERE.filter(r => STRECKEN[r].ab <= s.stufe && rest(r).length), l: string[] = [];
  const hinten = offen.map(r => [r, rest(r).filter(i => huerdeVor(r, i))] as const).filter(x => x[1].length); if (t % 3 === 0 && hinten.length) { const [r, i] = hinten[tagWurf(t, 'hinten', hinten.length)]; l.push(`${r}:${i[0]}`); }
  const dran = offen.filter(r => tagWurf(Math.floor(t / 3), r, 3) === t % 3 && !l.some(x => x.startsWith(r + ':'))).sort((a, b) => tagWurf(t, a, 999) - tagWurf(t, b, 999));
  for (const r of dran.slice(0, 3 - l.length)) { const alle = rest(r), geht = alle.filter(i => { const h = huerdeVor(r, i); return !h || s.pferde.some(p => !istFohlen(p) && kann(p, h)); }), w = geht.length ? geht : alle; l.push(`${r}:${w[tagWurf(t, r + 'stück', w.length)]}`); }
  return l;
}
/** Fundstücke, die heute noch in der Landschaft liegen. */
const fundeHeute = (s: Spielstand): { revier: Revier; nr: number }[] => s.tut < TUT_ENDE || !offen(s, 'funde') || (s.heute.stueck || 0) >= STUECKE_AM_TAG ? [] : (s.heute.liegt || legeFunde(s)).filter(x => !s.funde.includes(x)).map(x => { const [r, i] = x.split(':'); return { revier: r as Revier, nr: +i }; });
let eisenTag = 0, eisenOrte: number[] = [];
/** Die Stellen eines Tages: Jede neue liegt möglichst weit weg von den schon gewählten. */
function hufeisenAm(tag: number): number[] {
  if (tag === eisenTag) return eisenOrte; const l = [tagWurf(tag, 'eisen', HUFEISEN_ORTE.length)], laune = HUFEISEN_ORTE.map((_, i) => .6 + tagWurf(tag, 'eisen' + i, 100) / 250);
  while (l.length < HUFEISEN_AM_TAG) { let weit = 0, wahl = 0; HUFEISEN_ORTE.forEach((o, i) => { const d = Math.min(...l.map(k => Math.hypot(o[0] - HUFEISEN_ORTE[k][0], o[1] - HUFEISEN_ORTE[k][1]))) * laune[i]; if (d > weit) { weit = d; wahl = i; } }); l.push(wahl); }
  eisenTag = tag; return eisenOrte = l;
}
/** Nummern der Hufeisen aus HUFEISEN_ORTE, die heute noch liegen. */
const hufeisenHeute = (s: Spielstand): number[] => hufeisenAm(s.tag).filter(i => !s.heute.eisen?.includes(i));

// ---------------------------------------------------------------- Der Ritt

/** Sagt, warum dieses Pferd gerade nicht frei geritten werden kann, oder null. */
function rittHindernis(s: Spielstand, pid: string): string | null {
  const p = pferd(s, pid); return !p ? 'Kein Pferd' : s.tut < TUT_ENDE ? 'Frau Petersen wartet noch' : s.ritt ? s.ritt.p === pid ? 'Ist unterwegs' : 'Du bist schon unterwegs' : istFohlen(p) ? 'Noch ein Fohlen' : s.min >= RITT_ENDE ? 'Heute zu spät' : reitGrund(s, p);
}
/** Was ein Ritt am Pferd ändert. f = 1 ist ein ganzer Ausritt, springen steht für sich. */
function rittWirkung(s: Spielstand, p: Pferd, f: number, guete: number, springen: number) {
  const { lern, plus, bind } = pferdWirkung(s, p, true);
  plus('bewegung', 45 * f); plus('laune', (8 + 12 * guete) * f); plus('sauber', -10 * f); plus('futter', -8 * f); plus('wasser', -12 * f); bind((2 + 3 * guete) * f);
  lern('ausdauer', (2 + guete) * f); lern('tempo', 1.5 * f); lern('springen', springen); lern('rittig', 2 * f); p.hufe = klemm(p.hufe - 3 * f);
}
/** Zwei Meter je Einheit: So groß ist ein Pferd im Tal. */
const rittWeite = (m: number): string => m < 495 ? `${Math.round(m / 5) * 10} Meter` : `${(m / 500).toFixed(1).replace('.', ',')} Kilometer`;

Object.assign(BEFEHLE, {
  aufsitzen: (s, pid: string) => { const g = rittHindernis(s, pid); if (g) return { f: g }; s.ritt = { p: pid, tag: s.tag, min: s.min }; s.heute.liegt = s.heute.liegt || legeFunde(s); return { t: `${pferd(s, pid)!.name} ist gesattelt.` }; },
  absitzen: (s, meter: number, spruenge: number) => {
    const p = s.ritt && pferd(s, s.ritt.p); delete s.ritt; if (!p) return { f: 'Du sitzt gar nicht im Sattel' }; const m = zahlR(meter, 0, 99999), f = m < RITT_GANZ ? m / RITT_GANZ : 1 + (Math.min(m, RITT_VOLL) - RITT_GANZ) / 2400, n = Math.min(6, Math.floor(zahlR(spruenge, 0, m / SPRUNG_WEG)));
    satteln(p); rittWirkung(s, p, f, .7, .4 * f + .5 * n); if (m >= RITT_ZAEHLT) { zaehl(s, 'ausritt'); getan(s, 'ausritt'); }
    return { t: m < 20 ? `${p.name} steht wieder am Tor.` : `${p.name} war ${rittWeite(m)} unterwegs.${m >= RITT_ZAEHLT ? erlebe(s, p, 'wetter', s.wetter) : ''}${s.stat.absatteln ? '' : ' Zum Schluss noch absatteln.'}`, w: { zaehlt: m >= RITT_ZAEHLT } };
  },
  fund: (s, revier: Revier, nr: number) => {
    const p = s.ritt && pferd(s, s.ritt.p), h = huerdeVor(revier, nr); if (!p) return { f: 'Nur vom Sattel aus' }; if ((s.heute.stueck || 0) >= STUECKE_AM_TAG) return { f: 'Die Satteltasche ist voll. Morgen wieder.' }; if (!fundeHeute(s).some(x => x.revier === revier && x.nr === nr)) return { f: 'Hier liegt heute nichts' };
    if (h && !kann(p, h)) return { f: `${WERT_NAME[h.wert]} ${h.ab} nötig` };
    s.heute.stueck = (s.heute.stueck || 0) + 1; const t = steckEin(s, revier, nr), blatt = tagebuchblatt(s, revier); return { t: (t + blatt).trim(), w: { stueck: STRECKEN[revier].funde[nr], blatt: !!blatt } };
  },
  hufeisen: (s, nr: number) => {
    if (!s.ritt) return { f: 'Nur vom Sattel aus' }; if (!hufeisenHeute(s).includes(nr)) return { f: 'Hier liegt keins' }; const l = s.heute.eisen = [...(s.heute.eisen || []), nr]; geld(s, HUFEISEN_TALER); zaehl(s, 'hufeisen');
    if (l.length < HUFEISEN_AM_TAG) return { t: `Hufeisen: ${HUFEISEN_TALER} Taler.`, w: { rest: HUFEISEN_AM_TAG - l.length, neu: [] } };
    // Acht Eisen sind genau zwei Pferde: Der Schmied nimmt die beiden, die es am nötigsten haben
    const neu = [...s.pferde].filter(p => !istFohlen(p)).sort((a, b) => a.hufe - b.hufe).slice(0, 2); for (const p of neu) p.hufe = 100; zaehl(s, 'hufsatz'); return { t: `Acht Stück. Knut beschlägt dafür ${neu.map(p => p.name).join(' und ')}.`, w: { rest: 0, neu: neu.map(p => p.id) } };
  },
} as typeof BEFEHLE);

/** Ein offener Ritt überlebt das Laden nur am selben Tag und mit vorhandenem Pferd. Unlesbare Tageszähler beginnen neu. */
function rittLaden(s: Spielstand): Spielstand {
  const r = s.ritt, h = s.heute, zahl = (n: unknown) => typeof n === 'number' && isFinite(n); if ('ritt' in s && !(r && r.tag === s.tag && zahl(r.min) && Array.isArray(s.pferde) && pferd(s, r.p))) delete s.ritt; if (s.ritt && 'war' in s.ritt && !Array.isArray(s.ritt.war)) delete s.ritt.war; if (!h) return s;
  if ('stueck' in h && !zahl(h.stueck)) delete h.stueck; if ('eisen' in h && !(Array.isArray(h.eisen) && h.eisen.every(zahl))) delete h.eisen; if ('liegt' in h && !(Array.isArray(h.liegt) && h.liegt.every(x => { const [a, i] = String(x).split(':'); return !!FUNDORTE[a as Revier]?.[+i]; }))) delete h.liegt; return s;
}

/** Zeit eines Ritts für den Server. Uhr und Weg laufen nebeneinander, deshalb zählt nur, was länger dauert, ohne das schon Bezahlte.
 *  Ein ehrlicher Ritt kostet so nie mehr, als er gedauert hat; wer Stücke oder Strecke erfindet, muss die Zeit trotzdem abwarten. */
class RittUhr {
  private uhr = 0; private weg = 0; private nah = 0; private ort: Ort | null;
  /** mitten: Der Server ist während des Ritts neu gestartet und kennt den Weg bis hier nicht. */
  constructor(private mitten = false) { this.ort = mitten ? null : [6.65, 13.85]; }
  /** Echte Sekunden, die dieser Befehl kostet. */
  kostet(b: Befehl): number {
    const vor = Math.max(this.uhr, this.weg), kap = b[0] === 'ort' ? UMSCHLAG_ORTE[b[1] as string] : undefined, zu = kap ? kap : b[0] === 'fund' ? FUNDORTE[b[1] as Revier]?.[b[2] as number] : b[0] === 'hufeisen' ? HUFEISEN_ORTE[b[1] as number] : b[0] === 'leuchtturm' ? TURM_ORT : undefined;
    if (zu) { const o: Ort = Array.isArray(zu) ? zu : [zu.x, zu.z]; if (this.ort) this.weg += Math.max(0, (Math.hypot(o[0] - this.ort[0], o[1] - this.ort[1]) - (kap ? kap.r : 3)) / RITT_TEMPO - this.nah); this.nah = kap ? Math.max(0, kap.r - 3) / RITT_TEMPO : 0; this.ort = o; }
    // Eine Gegend hat keinen genauen Ort: Der Weg bis an ihren Rand zählt, wird aber auf das nächste Ziel angerechnet
    else if (b[0] === 'gebiet') { if (this.ort && REVIERE.includes(b[1] as Revier)) { const n = Math.max(0, gegendWeite(b[1] as Revier, ...this.ort)) / RITT_TEMPO; if (n > this.nah) { this.weg += n - this.nah; this.nah = n; } } }
    else if (b[0] === 'bahn') { this.uhr += mindestZeit(b); this.ort = b[1] === 'hin' ? KSTEIG : [60, -43]; this.nah = 0; }
    else if (b[0] !== 'absitzen') this.uhr += mindestZeit(b); else if (!this.mitten) this.weg = Math.max(this.weg, mindestZeit(b));
    return Math.max(this.uhr, this.weg) - vor;
  }
}

// ---------------------------------------------------------------- Andere im Tal

/** Wo jemand gerade ist. blick 0 = Osten, satz = Nummer aus SAETZE oder -1, pferd = Kennung aus dem eigenen Stall. */
interface Reitlage { x: number; z: number; blick: number; gang: Gangart; reitet: boolean; pferd: string; satz: number }
/** So weit und so viele sieht man. Schneller als SPRUNG_TEMPO bewegt sich niemand. */
const SICHT = 90, SICHT_ZAHL = 24, SPRUNG_TEMPO = 12;
const zwei = (n: number) => Math.round(n * 100) / 100;
/** Lage aus fremder Hand: Zahlen begrenzen und runden. Ohne Ort gibt es keine. */
function lageSauber(q: Record<string, unknown>): Omit<Reitlage, 'pferd'> | null {
  if (![q.x, q.z].every(n => typeof n === 'number' && isFinite(n))) return null; const g = grenzeBei(q.x as number), b = typeof q.blick === 'number' && isFinite(q.blick) ? q.blick : 0;
  return { x: zwei(zahlR(q.x, g.x0 - 2, g.x1 + 2)), z: zwei(zahlR(q.z, g.z0 - 2, g.z1 + 2)), blick: zwei(Math.atan2(Math.sin(b), Math.cos(b))), gang: Math.round(zahlR(q.gang, 0, 4)) as Gangart, reitet: !!q.reitet, satz: Number.isInteger(q.satz) && (q.satz as number) in SAETZE ? q.satz as number : -1 };
}
/** Die Nächsten im Umkreis. Wer schon zu sehen war, bleibt es ein Stück weiter, damit am Rand niemand flackert. */
function inSicht<T extends { x: number; z: number }>(alle: Iterable<T>, x: number, z: number, schonDa: (g: T) => boolean): T[] {
  const l: [number, T][] = []; for (const g of alle) { const d = Math.hypot(g.x - x, g.z - z) - (schonDa(g) ? 5 : 0); if (d <= SICHT) l.push([d, g]); } return l.sort((a, b) => a[0] - b[0]).slice(0, SICHT_ZAHL).map(q => q[1]);
}
/** Darf jemand von a nach b? Der Spielraum füllt sich mit der Zeit und reicht für zwei Sekunden am Stück; wer springt, ist schneller. */
function wegOk(a: { x: number; z: number; raum: number; uhr: number }, x: number, z: number, jetzt: number): boolean {
  if (anKueste(x) !== anKueste(a.x)) { const [bx, bz] = anKueste(x) ? KSTEIG : [60, -43]; if (Math.hypot(x - bx, z - bz) > 30) return false; a.uhr = jetzt; a.raum = 0; return true; } // mit der Kleinbahn, also am Bahnsteig
  a.raum = Math.min(SPRUNG_TEMPO * 2, a.raum + (jetzt - a.uhr) / 1000 * SPRUNG_TEMPO); a.uhr = jetzt; const d = Math.hypot(x - a.x, z - a.z); if (d > a.raum) return false; a.raum -= d; return true;
}
