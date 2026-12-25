// Leute im Dorf ansprechen: Gespräch, ein Gefallen am Tag, Herzen und kleine Szenen. Texte in 1k2 und 1k3.

/** a: Nummer in DORFGEFALLEN, -1 ist ein Tipp zu p und v. an: Empfänger. s: 0 angeboten, 1 unterwegs, 2 erledigt. */
interface DorfTag { a: number; s: 0 | 1 | 2; an?: string; p?: string; v?: string }
interface Heute { dorf?: Record<string, DorfTag> }
/** nah: Punkte aus Gesprächen und Gefallen, szene: höchste schon erlebte Szene. Die Geschichten zählen über freunde mit. */
interface Spielstand { dorf?: { nah: Record<string, number>; szene: Record<string, number> } }

/** Ab so vielen Punkten gibt es das nächste Herz. */
const HERZ_AB = [1, 5, 11, 18, 26], GEFALLEN_LOHN = 8, GEFALLEN_BEZAHLT = 3;
const herzPunkte = (s: Spielstand, id: string) => (s.freunde[id] || 0) + (s.dorf?.nah[id] || 0), herzen = (s: Spielstand, id: string) => HERZ_AB.filter(n => herzPunkte(s, id) >= n).length;
/** Wie weit es zum nächsten Herz ist, 0 bis 1. */
const herzWeg = (s: Spielstand, id: string) => { const h = herzen(s, id), v = HERZ_AB[h - 1] || 0; return h > 4 ? 0 : (herzPunkte(s, id) - v) / (HERZ_AB[h] - v); };
const naeher = (s: Spielstand, id: string, n: number) => { const d = s.dorf = s.dorf || { nah: {}, szene: {} }; d.nah[id] = Math.min(HERZ_AB[4], (d.nah[id] || 0) + n); };
/** Die Szene, die beim nächsten Ansprechen kommt. */
const herzSzene = (s: Spielstand, id: string): 1 | 3 | 5 | 0 => ([1, 3, 5] as const).find(n => n > (s.dorf?.szene[id] || 0) && n <= herzen(s, id)) || 0;

/** Was auf dem eigenen Hof los ist. Leer heißt nein, sonst der Name, der in den Satz gehört. */
const HOFLAGE: Record<string, (s: Spielstand) => string> = (() => {
  const von = (l: Pferd[], f: (p: Pferd) => boolean) => l.find(f)?.name || '', p = (f: (p: Pferd) => boolean) => (s: Spielstand) => von(s.pferde, f), tier = (t: string) => (s: Spielstand) => s.tiere.includes(t) ? TIERE[t] : '', mist = (s: Spielstand) => s.bauten.some(b => b.art === 'stall' && b.mist > 60);
  return Object.assign(Object.create(null) as Record<string, (s: Spielstand) => string>, {
    krank: p(q => q.bed.gesund < 45), schmutz: p(q => q.bed.sauber < 35), hunger: p(q => q.bed.futter < 30), hufe: p(q => q.hufe < 20), fohlen: p(istFohlen), vertraut: p(q => q.bindung >= 70), fremd: p(q => q.bindung < 20), alt: p(q => q.alter >= 18),
    traechtig: (s: Spielstand) => pferd(s, s.traechtig[0]?.stute || '')?.name || '', schleife: (s: Spielstand) => { const l = s.schleifen.filter(q => q.platz === 1 && s.tag - q.tag < 8).pop(); return l && s.pferde.some(q => q.name === l.pferd) ? l.pferd : ''; },
    heu: (s: Spielstand) => s.heu < 6 ? 'Heu' : '', pleite: (s: Spielstand) => s.taler < 40 ? 'Taler' : '', bau: (s: Spielstand) => s.bauten.some(b => b.arbeit > 0) ? 'Bau' : '', mist: (s: Spielstand) => mist(s) ? 'Mist' : '', mistp: (s: Spielstand) => mist(s) ? von(s.pferde, q => q.ort === 'stall') : '',
    leute: (s: Spielstand) => s.personal[0]?.name || '', ...Object.fromEntries(['hund', 'katze', 'huehner', 'enten', 'ziege'].map(t => [t, tier(t)])),
  });
})();
/** Was jemand heute zu sagen hat, das Passendste zuerst: Lage auf dem Hof, Ort, Geschichte, Wetter. Der Tag mischt mit, damit es morgen anders klingt. */
function dorfGespraech(s: Spielstand, id: string, zahl = 3): DorfZeile[] {
  const l = dorfLage(s, id), h = herzen(s, id), da = (f: string) => s.fertigeFolgen.includes(f), o = { ort: l.art === 'weg' ? 'weg' : l.ort, zeit: dorfZeit(s.min), jz: jahreszeit(s), wetter: s.wetter, wt: (s.tag - 1) % 7 };
  const r = DORFSAETZE[id].flatMap(([m, t, w = {}], i): [number, DorfZeile][] => {
    const wer = w.l ? HOFLAGE[w.l](s) : ''; if (w.l && !wer || h < (w.h || 0) || s.stufe < (w.k || 0) || w.g && !da(w.g) || w.n && da(w.n) || !wennPasst(w, o)) return [];
    return [[(w.l ? 5 : 0) + (w.o ? 4 : 0) + (w.h || w.g || w.n || w.k ? 3 : 0) + (w.w || w.t !== undefined ? 2 : 0) + (w.j !== undefined || w.z ? 1 : 0) + tagWurf(s.tag, id + 'satz' + i, 7), [m, t.replaceAll('{p}', wer).replaceAll('{n}', s.name)]]];
  }).sort((a, b) => b[0] - a[0]).map(x => x[1]);
  if (l.art === 'weg') r.unshift(['ruhig', l.satz[tagWurf(s.tag, id + 'weg', l.satz.length)]]); return r.slice(0, zahl);
}

/** Ist jemand jetzt und noch eine Weile im Dorf anzutreffen? */
const dorfDa = (s: Spielstand, id: string, noch = 0) => dorfBekannt(s, id) && dorfLage(s, id).art !== 'daheim' && dorfLage(s, id, Math.min(1318, s.min + noch)).art !== 'daheim';
/** Was noch niemand über ein Pferd weiß. */
const tippOffen = (s: Spielstand) => s.pferde.flatMap(p => (Object.keys(TIPPSATZ) as Exclude<Vorliebe, 'bah'>[]).filter(v => !weiss(p, v)).map(v => [p.id, v] as [string, Exclude<Vorliebe, 'bah'>]));
/** Sucht aus, worum jemand heute bittet: reihum, damit sich nichts am nächsten Tag wiederholt. An einem von vier Tagen ist es ein Tipp, sofern es noch etwas zu wissen gibt. */
function gefallenWahl(s: Spielstand, id: string): DorfTag {
  const o = tippOffen(s), l = DORFGEFALLEN[id], ab = s.tag + tagWurf(0, id + 'gefallen', l.length); if (o.length && tagWurf(s.tag, id + 'tipp', 4) === 0) { const [p, v] = o[tagWurf(s.tag, id + 'was', o.length)]; return { a: -1, s: 0, p, v }; }
  for (let i = 0; i < l.length; i++) { const a = (ab + i) % l.length, g = l[a]; if (g.art !== 'bringen') return { a, s: 0 }; if (dorfDa(s, g.an, 60)) return { a, s: 0, an: g.an }; } return { a: l.length - 1, s: 0 };
}
/** Der Tipp in Worten. Bleiben nur noch zwei ähnliche Möglichkeiten, legt sich die Person fest. */
function tippText(s: Spielstand, id: string, t: DorfTag): DorfZeile {
  const p = pferd(s, t.p || ''), v = t.v as Exclude<Vorliebe, 'bah'>; if (!p) return ['ruhig', 'Ach, das hat sich erledigt.']; const [m, w] = TIPPWORTE[id]; return [m, `${w.replaceAll('{p}', p.name)} ${paarOffen(p, v) ? `Ich lege mich fest: ${WAHL_NAME[p.wesen[v]]}.` : TIPPSATZ[v][WAHL[v].indexOf(p.wesen[v]) >> 1]}`];
}
/** Alles, was gerade für jemanden in der Tasche steckt: [von wem, Gefallen]. */
const dabeiFuer = (s: Spielstand, an?: string): [string, Gefallen & { art: 'bringen' }][] => Object.entries(s.heute.dorf || {}).flatMap(([von, t]): [string, Gefallen & { art: 'bringen' }][] => { const g = DORFGEFALLEN[von]?.[t.a]; return t.s === 1 && g?.art === 'bringen' && (!an || g.an === an) ? [[von, g]] : []; });
const ansprechHindernis = (s: Spielstand, id: string): string | null => s.tut < TUT_ENDE ? 'Frau Petersen wartet noch' : !dorfBekannt(s, id) ? 'Kennst du noch nicht' : !dorfDa(s, id) ? 'Gerade nicht im Dorf' : null;

Object.assign(BEFEHLE, {
  /** Das erste Ansprechen am Tag bringt die Leute näher und legt fest, worum sie heute bitten. */
  ansprechen: (s, id: string) => {
    if (typeof id !== 'string') return { f: 'Unbekannt' }; const g = ansprechHindernis(s, id); if (g) return { f: g }; const h = s.heute.dorf = s.heute.dorf || {}; if (h[id]) return {};
    h[id] = gefallenWahl(s, id); naeher(s, id, 1); zaehl(s, 'ansprechen'); return {};
  },
  /** an: etwas zum Bringen einstecken. ab: erledigt; id ist immer, wer gebeten hat. */
  gefallen: (s, id: string, was: string) => {
    const t = typeof id === 'string' && Object.prototype.hasOwnProperty.call(s.heute.dorf || {}, id) ? s.heute.dorf![id] : undefined; if (!t || t.s === 2) return { f: 'Für heute erledigt' }; const g = DORFGEFALLEN[id][t.a];
    if (was === 'an') { if (g?.art !== 'bringen' || t.s) return { f: 'Geht nicht' }; t.s = 1; return { t: `Eingesteckt: ${g.ding}` }; } if (was !== 'ab') return { f: 'Unbekannt' };
    if (g?.art === 'bringen') { if (t.s !== 1) return { f: 'Noch nicht eingesteckt' }; if (!dorfDa(s, g.an)) { t.s = 2; naeher(s, id, 1); return {}; } naeher(s, g.an, 1); }
    else { const h = ansprechHindernis(s, id); if (h) return { f: h }; if (g) vergeht(s, 5); }
    t.s = 2; naeher(s, id, 2); zaehl(s, 'gefallen'); if (t.a < 0) { const p = pferd(s, t.p || ''), v = t.v as Exclude<Vorliebe, 'bah'>; if (p) { const z = WAHL[v].indexOf(p.wesen[v]); merke(s, p, v, ALLE_BITS(v) & ~(paarOffen(p, v) ? 1 << z : 3 << (z & ~1))); } return {}; }
    if (Object.values(s.heute.dorf!).filter(q => q.s === 2 && q.a >= 0).length > GEFALLEN_BEZAHLT) return { t: 'Erledigt' }; return { t: lohnGeben(s, { taler: GEFALLEN_LOHN, ruf: 1 }) };
  },
  /** Eine Szene ist zu Ende gelesen. */
  dorfszene: (s, id: string) => {
    const n = typeof id === 'string' && id in HERZSZENEN && !ansprechHindernis(s, id) ? herzSzene(s, id) : 0; if (!n) return { f: 'Gibt es gerade nicht' }; const d = s.dorf = s.dorf || { nah: {}, szene: {} }; d.szene[id] = n; zaehl(s, 'dorfszene');
    return n === 1 ? {} : { t: lohnGeben(s, n === 5 ? { gold: 1, ruf: 4 } : HERZGABE[id]) };
  },
} as Record<string, (s: Spielstand, ...a: never[]) => Antwort>);

/** Nach dem Laden: nur bekannte Leute und brauchbare Zahlen bleiben. */
function dorfLaden(s: Spielstand): Spielstand {
  const obj = (q: unknown): q is Record<string, unknown> => !!q && typeof q === 'object' && !Array.isArray(q), nur = (q: unknown, ok: (n: unknown) => boolean) => Object.fromEntries(Object.entries(obj(q) ? q : {}).filter(([k, n]) => k in DORFPLAN && ok(n))) as Record<string, never>;
  if ('dorf' in s) { if (obj(s.dorf)) s.dorf = { nah: nur(s.dorf.nah, n => typeof n === 'number' && n >= 0 && n <= HERZ_AB[4]), szene: nur(s.dorf.szene, n => n === 1 || n === 3 || n === 5) }; else delete s.dorf; }
  if (s.heute && 'dorf' in s.heute) s.heute.dorf = nur(s.heute.dorf, q => obj(q) && [0, 1, 2].includes(q.s as number) && (q.a === -1 ? typeof q.p === 'string' && (q.v as string) in TIPPSATZ : Number.isInteger(q.a) && (q.a as number) >= 0 && (q.a as number) < 4)); return s;
}
