// Regeln für das Langzeitspiel: Kapitel 5 bis 9, Nebengeschichten, Ereignisse, Strecken, Reisen, Lektionen, Serien, Hofkalender, Sammlungen, Wetter.

/** Aussehen eines Pferdes über die Farbe hinaus: Kopfabzeichen 0 bis 4, Stiefelhöhe je Bein, Fellmuster. */
interface Abzeichen { kopf: number; beine: number[]; muster: number }
interface Pferd { zeichen?: Abzeichen; kunst?: Record<string, number> }
interface FolgeStand { id: string; teil: number; neu: boolean; basis: number; ab: number }
interface Pokal { ebene: Ebene; tag: number }
interface Angebot { id: string; pferd: Pferd; preis: number }
interface Spielstand {
  saat: number; kapTag: number; folgen: FolgeStand[]; fertigeFolgen: string[]; folgeTag: number; freunde: Record<string, number>; ereignis: string; ereignisse: string[];
  funde: string[]; blaetter: string[]; laender: string[]; reiseTag: number; pech: number; serie: Partial<Record<Ebene, Record<string, number>>>; pokale: Pokal[]; kinder: Record<string, number>; kalender: number;
  hut: string; huete: string[]; frei: string[]; gratis: Record<string, number>; tiere: string[]; muster: string[]; rassen: string[]; erfolge: string[]; taten: number;
  gruesse: { tag: number; an: string[] }; angebote: Angebot[]; verein: string; talStufe: number; briefe: string[]; /** Echte Woche seit Beginn des Tals und die Taten in ihr */ woche: { n: number; z: number };
}
const ICH = '\u0001ich';

const dauerNeu = (s: Partial<Spielstand>) => ({ saat: (Math.floor((s.tag || 1) * 7919 + (s.taler || 0) * 13) + (s.name || '').length * 101) | 0, kapTag: s.tag || 1, folgen: [], fertigeFolgen: [], folgeTag: 0, freunde: {}, ereignis: '', ereignisse: [], funde: [], blaetter: [], laender: [], reiseTag: 0, pech: 0, serie: {}, pokale: [], kinder: {}, kalender: 0, hut: '', huete: [], frei: [], gratis: {}, tiere: [], muster: [], rassen: [], erfolge: [], taten: 0, gruesse: { tag: 0, an: [] }, angebote: [], verein: '', talStufe: 0, briefe: [], woche: { n: 0, z: 0 }, zeug: [], herde: {} });
/** Passt ältere Stände an: Rassen- und Musterbuch aus dem Bestand. */
function nachruestung(s: Spielstand): Spielstand { for (const p of s.pferde || []) { merkeRasse(s, p); if (p.zeichen) merkeZeichen(s, p); } return s; }
function dauerOk(s: Spielstand): boolean {
  const zahl = (n: unknown) => typeof n === 'number' && isFinite(n), text = (l: unknown, wo: (x: string) => boolean) => Array.isArray(l) && l.every(x => typeof x === 'string' && wo(x)), zz = (o: unknown) => !!o && typeof o === 'object' && Object.values(o as object).every(zahl);
  return [s.saat, s.kapTag, s.folgeTag, s.reiseTag, s.pech, s.kalender, s.taten, s.talStufe, s.woche?.n, s.woche?.z].every(zahl) && ['sonne', 'wolken', 'regen', 'gewitter', 'schnee', 'nebel'].includes(s.wetter) && zz(s.freunde) && zz(s.kinder) && zz(s.gratis) && s.folgen.every(f => !!folge(f.id)?.teile[f.teil])
    && text(s.laender, x => x in STRECKEN) && text(s.blaetter, x => x in STRECKEN) && text(s.funde, x => x.split(':')[0] in STRECKEN) && text(s.huete, x => x in HUETE) && (s.hut === '' || s.hut in HUETE) && text(s.tiere, x => x in TIERE) && s.pferde.every(p => !p.zeichen || Array.isArray(p.zeichen.beine) && p.zeichen.beine.length === 4 && [...p.zeichen.beine, p.zeichen.kopf, p.zeichen.muster].every(zahl)) && Array.isArray(s.angebote) && s.angebote.every(a => zahl(a.preis) && /^#[0-9a-f]{6}$/i.test(a.pferd.fell) && /^#[0-9a-f]{6}$/i.test(a.pferd.maehne));
}

// ---------------------------------------------------------------- Wetter

const WETTER_NAME: Record<Wetter, string> = { sonne: 'Sonne', wolken: 'Wolken', regen: 'Regen', gewitter: 'Gewitter', schnee: 'Schnee', nebel: 'Nebel' };
const WETTER_INFO: Record<Wetter, string> = { sonne: '', wolken: '', regen: 'Der Außenreitplatz ist gesperrt, Heu bleibt stehen.', gewitter: 'Schreckhafte Pferde bleiben lieber im Stall.', schnee: 'Geländestrecken sind verschneit. Die Pferde lieben es.', nebel: 'Wer jetzt ausreitet, findet mehr.' };
function neuesWetter(s: Spielstand): Wetter {
  const w = zufall(), l: [Wetter, number][] = ([[['sonne', .5], ['wolken', .25], ['regen', .16], ['gewitter', .03], ['nebel', .06]], [['sonne', .62], ['wolken', .17], ['regen', .11], ['gewitter', .1]], [['sonne', .4], ['wolken', .25], ['regen', .16], ['gewitter', .04], ['nebel', .15]], [['sonne', .33], ['wolken', .29], ['schnee', .33], ['nebel', .05]]] as [Wetter, number][][])[jahreszeit(s)];
  let a = 0; for (const [n, p] of l) if (w < (a += p)) return n; return 'sonne';
}

// ---------------------------------------------------------------- Rassen, Abzeichen, Muster

const FERNRASSEN: typeof RASSEN = [
  [5, 'Camargue-Pferd', 0.95, { ausdauer: 14, gehorsam: 6 }], [5, 'Irish Cob', 1.02, { gehorsam: 16 }], [5, 'Knabstrupper', 1.04, { springen: 10, rittig: 8 }],
  [5, 'Andalusier', 1.04, { rittig: 18 }], [5, 'Isländer', 0.88, { ausdauer: 18, tempo: 6 }], [5, 'Konik', 0.88, { ausdauer: 16, gehorsam: 8 }],
];
const ALLE_RASSEN = () => [...new Set(['Freizeitpferd', ...MARKTPFERDE.map(m => m[1]), ...RASSEN.map(r => r[1]), 'Deutsches Reitpferd', ...FERNRASSEN.map(r => r[1])])];
const KOPF_NAME = ['ohne Abzeichen', 'Stern', 'Schnippe', 'Blesse', 'Laterne'], MUSTER_NAME = ['einfarbig', 'Schecke', 'Tigerschecke', 'Apfelung', 'Aalstrich'];
const RASSE_MUSTER: Record<string, number> = { Knabstrupper: 2, Konik: 4, Fjordpferd: 4, 'Irish Cob': 1 };
function neueZeichen(rasse: string): Abzeichen { const m = zufall(), b = () => zufall() < .42 ? Math.round((.12 + zufall() * .55) * 100) / 100 : 0; return { kopf: zufall() < .4 ? 0 : 1 + Math.floor(zufall() * 4), beine: [b(), b(), b(), b()], muster: RASSE_MUSTER[rasse] ?? (rasse === 'Friese' ? 0 : m < .8 ? 0 : m < .9 ? 1 : m < .97 ? 3 : 4) }; }
/** Jedes Merkmal kommt von Mutter oder Vater, selten entsteht etwas Neues. */
function erbZeichen(m: Pferd, v: Vater): Abzeichen {
  const a = m.zeichen || neueZeichen(m.rasse), b = v.zeichen || neueZeichen(v.rasse), n = neueZeichen(''), w = <T,>(x: T, y: T, z: T): T => { const r = zufall(); return r < .45 ? x : r < .9 ? y : z; };
  return { kopf: w(a.kopf, b.kopf, n.kopf), beine: [0, 1, 2, 3].map(i => w(a.beine[i], b.beine[i], n.beine[i])), muster: w(a.muster, b.muster, n.muster) };
}
const zeichenText = (p: Pferd): string => { const z = p.zeichen; if (!z) return p.blesse ? 'Blesse' : 'ohne Abzeichen'; const b = z.beine.filter(x => x > 0).length; return [z.muster ? MUSTER_NAME[z.muster] : '', KOPF_NAME[z.kopf], b ? `${['', 'ein weißes Bein', 'zwei weiße Beine', 'drei weiße Beine', 'vier weiße Beine'][b]}` : ''].filter(Boolean).join(', '); };
const merkeRasse = (s: Spielstand, p: Pferd) => { if (!s.rassen.includes(p.rasse)) s.rassen.push(p.rasse); };
function merkeZeichen(s: Spielstand, p: Pferd) { const z = p.zeichen; if (!z) return; for (const k of ['k' + z.kopf, 'm' + z.muster, ...(z.beine.every(b => b > 0) ? ['b4'] : [])]) if (!s.muster.includes(k)) s.muster.push(k); }
const MUSTERBUCH: [string, string][] = [['k1', 'Stern'], ['k2', 'Schnippe'], ['k3', 'Blesse'], ['k4', 'Laterne'], ['b4', 'Vier weiße Beine'], ['m1', 'Schecke'], ['m2', 'Tigerschecke'], ['m3', 'Apfelung'], ['m4', 'Aalstrich']];

// ---------------------------------------------------------------- Belohnungen

function lohnGeben(s: Spielstand, l: Lohn | undefined, wer = ''): string {
  if (!l) return ''; const t: string[] = [], z = (n: number) => (n > 0 ? '+' : '') + n;
  if (l.taler) { const n = Math.max(l.taler, -Math.max(0, Math.floor(s.taler))); geld(s, n); t.push(`${z(n)} Taler`); } if (l.ruf) { ruf(s, l.ruf); t.push(`Ansehen ${z(l.ruf)}`); } if (l.gold) { s.gold += l.gold; t.push(`${z(l.gold)} Goldhufeisen`); }
  if (l.heu) { s.heu = Math.max(0, Math.min(Math.max(heuMax(s), s.heu), s.heu + l.heu)); t.push(`${z(l.heu)} Heu`); } if (l.freund && wer) { s.freunde[wer] = (s.freunde[wer] || 0) + l.freund; t.push(`Freundschaft mit ${MENSCHEN[wer]?.name || wer}`); }
  if (l.bindung) { for (const p of s.pferde) p.bindung = klemm(p.bindung + l.bindung); t.push('Bindung ' + z(l.bindung)); } if (l.laune) { for (const p of s.pferde) p.bed.laune = klemm(p.bed.laune + l.laune); t.push(l.laune > 0 ? 'Die Pferde sind besser gelaunt' : 'Die Pferde schmollen'); }
  if (l.frei) { schenke(s, l.frei); t.push(geschenkName(l.frei)); } if (l.tier && !s.tiere.includes(l.tier)) { s.tiere.push(l.tier); t.push(TIERE[l.tier] + ' zieht ein'); } return t.join(', ');
}
const TIERE: Record<string, string> = { hund: 'Hofhund Krümel', katze: 'Die Katze', huehner: 'Sechs Hühner', enten: 'Die Enten', ziege: 'Ziege Kasimir' };
/** „bau:bank“, „hut:stroh“, „farbe:#d98a2b“, „moebel:vase“, „taler:60“, „heu:6“, „gold:1“ */
function schenke(s: Spielstand, was: string): void {
  const [k, v] = [was.slice(0, was.indexOf(':')), was.slice(was.indexOf(':') + 1)];
  if (k === 'taler') geld(s, +v); else if (k === 'gold') s.gold += +v; else if (k === 'heu') s.heu += +v; else if (k === 'hut') { if (!s.huete.includes(v)) s.huete.push(v); } else if (k === 'farbe') { if (!s.hat.includes(v)) s.hat.push(v); } else if (k === 'zeug') zeugDazu(s, v);
  else { if (!s.frei.includes(was)) s.frei.push(was); s.gratis[was] = (s.gratis[was] || 0) + 1; }
}
function geschenkName(was: string): string { const [k, v] = [was.slice(0, was.indexOf(':')), was.slice(was.indexOf(':') + 1)]; return k === 'taler' ? `${v} Taler` : k === 'gold' ? `${v} Goldhufeisen` : k === 'heu' ? `${v} Ballen Heu` : k === 'hut' ? HUETE[v] : k === 'farbe' ? `Farbe ${FARBTON[v]}` : k === 'moebel' ? MOEBEL[v].name : k === 'zeug' ? ZEUG[v].name : BAUTEN[v as Bauart].name; }

// ---------------------------------------------------------------- Hofkalender

const TUEREN = 96, TUER_KOSTET = 4;
const tuerFrei = (s: Spielstand) => s.kalender < TUEREN && s.punkte >= (s.kalender + 1) * TUER_KOSTET;
function oeffneTuer(s: Spielstand): string | null { if (!tuerFrei(s)) return null; const w = KALENDER[Math.floor(s.kalender / 8)][1][s.kalender % 8]; s.kalender++; schenke(s, w); if (s.kalender % 8 === 0) ruf(s, 5); return w; }

// ---------------------------------------------------------------- Strecken, Funde, Reisen

const streckeZu = (s: Spielstand, id: string): string | null => { const r = STRECKEN[id || 'dorf']; return !r ? 'Unbekannte Strecke' : r.reise ? 'Nur mit einer Reise' : r.ab > s.stufe ? 'Ab ' + STUFEN[r.ab] : s.wetter === 'schnee' && (id === 'moor' || id === 'ruine') ? 'Verschneit' : null; };
const fundeVon = (s: Spielstand, id: string) => s.funde.filter(f => f.startsWith(id + ':')).map(f => +f.split(':')[1]);
/** Ein Fundstück wandert in die Sammlung, egal ob vom Ausritt, von der Reise oder frei gefunden. */
function steckEin(s: Spielstand, id: string, i: number): string { s.funde.push(`${id}:${i}`); s.pech = 0; zaehl(s, 'fund'); ruf(s, 1); return ` Gefunden: ${STRECKEN[id].funde[i][0]}.`; }
/** Sind alle fünf Stücke einer Strecke da, liegt das Blatt aus dem Tagebuch dabei. */
function tagebuchblatt(s: Spielstand, id: string): string { if (s.blaetter.includes(id) || STRECKEN[id].funde.some((_, i) => !s.funde.includes(`${id}:${i}`))) return ''; s.blaetter.push(id); ruf(s, 6); s.gold++; return ' Dabei lag ein Blatt aus Adelheids Tagebuch.'; }
function erkunde(s: Spielstand, id: string, guete: number, mindestens = 0): string {
  zaehl(s, 'strecke_' + id); if (s.tut < TUT_ENDE || !offen(s, 'funde')) return ''; const da = fundeVon(s, id), rest = STRECKEN[id].funde.map((_, i) => i).filter(i => !da.includes(i)); let t = '';
  const n = Math.max(mindestens, zufall() < (.1 + .12 * guete + s.pech * .02) * (s.wetter === 'nebel' ? 2 : 1) ? 1 : 0); if (!n && rest.length) s.pech++;
  for (let k = 0; k < n && rest.length; k++) { t += steckEin(s, id, rest.splice(Math.floor(zufall() * rest.length), 1)[0]); }
  return t + tagebuchblatt(s, id);
}
const reisePreis = (s: Spielstand, id: string) => STRECKEN[id].reise!.preis * (s.stufe - 3);
const REISE_PAUSE = 10;
function hindernis3(s: Spielstand, h: Handlung, id: string, id2: string): string | null {
  const p = pferd(s, id); if (!p) return 'Kein Pferd'; if (h === 'freiarbeit') return freiHindernis(s, p);
  if (h === 'reise') { const r = STRECKEN[id2]; return !r?.reise ? 'Unbekanntes Ziel' : s.stufe < r.ab ? 'Ab ' + STUFEN[r.ab] : s.tag - s.reiseTag < REISE_PAUSE && s.reiseTag ? `Wieder in ${REISE_PAUSE - s.tag + s.reiseTag} ${REISE_PAUSE - s.tag + s.reiseTag === 1 ? 'Tag' : 'Tagen'}` : p.bed.gesund < 60 ? 'Nicht fit genug' : p.hufe < 20 ? 'Hufschmied nötig' : s.taler < reisePreis(s, id2) ? 'Zu wenig Taler' : null; }
  const l = LEKTIONEN[id2]; if (!l) return 'Unbekannte Lektion'; const v = p.kunst?.[id2] || 0;
  return s.stufe < 2 ? 'Ab dem Reiterhof' : p.wert.rittig < l.ab ? `Rittigkeit ${l.ab} nötig` : p.bed.gesund < 35 ? 'Krank' : p.bed.bewegung > 96 ? 'Müde' : p.bindung < 30 ? 'Bindung 30 nötig' : null;
}
function handle3(s: Spielstand, h: Handlung, id: string, guete: number, id2: string): string {
  const p = pferd(s, id)!, plus = (k: Bed, n: number) => { p.bed[k] = klemm(p.bed[k] + n); }; if (h === 'freiarbeit') return freiarbeit(s, p, guete);
  if (h === 'reise') {
    const r = STRECKEN[id2]; geld(s, -reisePreis(s, id2)); s.reiseTag = s.tag; plus('bewegung', 40); plus('laune', 25); plus('sauber', -25); p.bindung = klemm(p.bindung + 6); p.hufe = klemm(p.hufe - 6); let t = `${r.name}: ${p.name} hat die Reise genossen.`;
    if (!s.laender.includes(id2)) { s.laender.push(id2); ruf(s, 12); t += ` ${r.reise!.rasse} gibt es jetzt auch auf dem Markt.`; } else ruf(s, 5); return t + erkunde(s, id2, guete, 2);
  }
  if (id2 !== 'freiheit') satteln(p); const vor = p.kunst?.[id2] || 0, n = Math.min(100, vor + 18 + Math.round(22 * guete) + (p.charakter === 'verspielt' ? 5 : 0) + (kraft(s, 'bereiter').length ? 5 : 0)); (p.kunst = p.kunst || {})[id2] = n; plus('bewegung', 16); plus('laune', 5); p.bindung = klemm(p.bindung + 1.5); p.wert.rittig = Math.min(p.anlage.rittig, p.wert.rittig + 1);
  if (vor >= 100) { plus('laune', 6); return `${p.name} zeigt: ${LEKTIONEN[id2].name}.`; } if (n >= 100) { zaehl(s, 'kunst_fertig'); ruf(s, 6); s.gold += id2 === 'freiheit' ? 2 : 0; return `${p.name} kann jetzt: ${LEKTIONEN[id2].name}.`; } return `${LEKTIONEN[id2].name}: ${n} %.`;
}
const kunstZahl = (s: Spielstand) => s.pferde.reduce((a, p) => a + Object.values(p.kunst || {}).filter(v => v >= 100).length, 0);
const schmiedPreis = (s: Spielstand) => zahlBau(s, 'schmiede') ? Math.round(SCHMIED / 2) : SCHMIED;

// ---------------------------------------------------------------- Kinder, Serie, Personalgeschichten

function kindLernt(s: Spielstand, name: string) { const n = s.kinder[name] = (s.kinder[name] || 0) + 1, a = ABZEICHEN.find(x => x[1] === n); if (a) { geld(s, a[2]); ruf(s, 3); zaehl(s, 'abzeichen'); s.meldung = `${name} besteht das Abzeichen „${a[0]}“.`; } }
const kindAbzeichen = (s: Spielstand, name: string) => ABZEICHEN.filter(a => (s.kinder[name] || 0) >= a[1]).length;
const SERIENPUNKTE = [10, 7, 5, 3, 2, 1, 0, 0];
function wertePunkte(s: Spielstand, e: Ebene, liste: string[]) { const t = s.serie[e] = s.serie[e] || {}; liste.forEach((n, i) => { t[n] = (t[n] || 0) + (SERIENPUNKTE[i] || 0); }); }
const serienStand = (s: Spielstand, e: Ebene): [string, number][] => Object.entries(s.serie[e] || {}).sort((a, b) => b[1] - a[1] || (a[0] === ICH ? -1 : b[0] === ICH ? 1 : 0));
function serienEnde(s: Spielstand, z: string[]) {
  for (const [e, name] of SERIEN) { const l = serienStand(s, e), i = l.findIndex(x => x[0] === ICH); if (i < 0) continue; const pr = Math.round(EBENEN[e].preis * [1.2, .6, .3][i] || 0); if (i > 2) { z.push(`${name}: Platz ${i + 1} von ${l.length}.`); continue; }
    geld(s, pr); zaehl(s, 'podest_' + e); if (!i) { s.pokale.push({ ebene: e, tag: s.tag }); s.gold += 2; ruf(s, 10); } z.push(i ? `${name}: Platz ${i + 1}, ${pr} Taler.` : `${name} gewonnen! Der Pokal steht im Reiterstübchen, dazu ${pr} Taler.`); } s.serie = {};
}
const KRAFTTEXTE: Record<string, [number, string][]> = {
  frueh: [[4, '{n} war heute um vier da und hat den Pferden das Radio eingeschaltet. Es lief der Seewetterbericht.'], [20, '{n} hat zwölf Jahre in einer Bäckerei gearbeitet. „Die Uhrzeit ist geblieben, der Teig ist gegangen.“'], [40, '{n} übernimmt die Schlüssel zum ganzen Hof und ist zum ersten Mal zu spät. Vor Aufregung.']],
  spaet: [[4, '{n} kam um zehn. Mit einem Kuchen und einer Ausrede, die beide gut waren.'], [20, '{n} gesteht, jeden Morgen den Umweg über den Fluss zu nehmen. „Da steht ein Reiher. Der wartet auf mich.“'], [40, '{n} ist seit einer Woche pünktlich. Der Reiher sitzt jetzt auf dem Stalldach.']],
  ruhig: [[4, '{n} hat heute elf Wörter gesagt. Neun davon zu Moritz.'], [20, '{n} hat früher auf einem Leuchtturm gearbeitet. Das erklärt einiges.'], [40, '{n} hat vor dem ganzen Team eine Rede gehalten. Sie lautete: „Danke.“']],
  singt: [[4, '{n} singt beim Misten. Rosalie nickt im Takt, Moritz verlässt den Raum.'], [20, '{n} hat sich beim Schulchor beworben. Als Bass. Die Kinder haben abgestimmt und Ja gesagt.'], [40, '{n} hat dem Hof ein Lied geschrieben. Es hat sieben Strophen, und jedes Pferd kommt vor.']],
  genau: [[4, '{n} hat die Strohhalme in Box eins gerade gelegt. Rosalie hat sie danach ungerade gelegt.'], [20, '{n} führt eine Tabelle über die Lieblingsmöhren aller Pferde. Drei Spalten allein für die Form.'], [40, '{n} hat zum ersten Mal eine Heugabel stehen lassen. Mit Absicht. „Ich übe“, sagt {n}.']],
};
function kraftGeschichte(k: Kraft, z: string[]) { const t = KRAFTTEXTE[k.art]?.find(x => x[0] === k.tage); if (t) z.push(t[1].replace(/\{n\}/g, k.name)); if (k.tage === 40) { k.koennen = Math.min(6, k.koennen + 1); k.laune = 100; z.push(`${k.name} ist befördert und leitet jetzt den Bereich ${ROLLEN[k.rolle].name}.`); } }

// ---------------------------------------------------------------- Kapitel, Nebengeschichten, Ereignisse

const kapitelSzene = (s: Spielstand): Szene | undefined => { const k = KAPITELSZENEN.find(x => x[0] === s.stufe && s.tag - s.kapTag >= x[1] && !s.gesehen.includes(`k${x[0]}_${x[1]}`)); return k && { id: `k${k[0]}_${k[1]}`, wer: k[2], titel: k[3], text: k[4], antworten: k[5] }; };
const folge = (id: string): Folge => FOLGEN.find(f => f.id === id) || TALWOCHEN.find(f => f.id === id)!, dorfFolgen = (s: Spielstand) => s.fertigeFolgen.filter(x => !istTalwoche(x)).length;
const zielWert = (s: Spielstand, k: string): number => k === 'tage' ? s.tag : k === 'kunst' ? s.stat.kunst || 0 : s.stat[k] || 0;
/** Stand des laufenden Schritts: [erreicht, nötig, Beschreibung, muss übergeben werden] */
function folgeStand(s: Spielstand, f: FolgeStand): [number, number, string, boolean] {
  const z = folge(f.id).teile[f.teil].ziel; if (!z) return [s.tag - f.ab, 1, 'Morgen geht es weiter', false]; const [k, v] = z.split(':'), n = +v;
  if (k === 'bau') return [zahlBau(s, v as Bauart) || s.bauten.some(b => b.art === v && !b.arbeit) ? 1 : 0, 1, `${BAUTEN[v as Bauart].name} auf dem Hof`, false]; if (k === 'raum') return [raumFertig(s, v) ? 1 : 0, 1, `${RAEUME[v].name} restauriert`, false];
  if (k === 'bindung') { const m = Math.round(Math.max(...s.pferde.map(p => p.bindung))); return [m, n, `Bindung zu einem Pferd: ${n}`, false]; } if (k === 'gib_heu') return [Math.min(s.heu, n), n, `${n} Ballen Heu übergeben`, true]; if (k === 'gib_taler') return [Math.min(Math.floor(s.taler), n), n, `${n} Taler übergeben`, true];
  const name = k.startsWith('strecke_') ? `Ausritt: ${STRECKEN[k.slice(8)].name}` : ({ ausritt: 'Ausritte', putzen: 'Pferde putzen', boden: 'Bodenarbeit', stunde: 'Reitstunden', auftrag: 'Aufträge der Nachbarn', turnier: 'Turnierstarts', schleife: 'Schleifen gewinnen', kunst: 'Lektionen üben', fest: 'Feste geben', reise: 'Reisen', fund: 'Fundstücke finden', tage: 'Tage warten' } as Record<string, string>)[k] || k;
  return [Math.min(n, zielWert(s, k) - f.basis), n, name, false];
}
function folgeStart(s: Spielstand): FolgeStand | null {
  if (!offen(s, 'geschichten')) return null;
  const max = s.stufe < 2 ? 1 : s.stufe < 4 ? 2 : 3; if (s.folgen.filter(f => !istTalwoche(f.id)).length >= max || s.tag - s.folgeTag < 9) return null;
  const f = FOLGEN.find(x => x.ab <= s.stufe && folgeMoeglich(s, x) && (!x.nach || s.fertigeFolgen.includes(x.nach)) && !s.fertigeFolgen.includes(x.id) && !s.folgen.some(y => y.id === x.id) && !s.folgen.some(y => folge(y.id).wer === x.wer)); if (!f) return null;
  const st: FolgeStand = { id: f.id, teil: 0, neu: true, basis: 0, ab: s.tag }; s.folgen.push(st); s.folgeTag = s.tag; return st;
}
/** Der Schritt wurde gelesen (und beantwortet): Lohn geben, Ziel scharf stellen oder Geschichte abschließen. */
function folgeLesen(s: Spielstand, id: string, wahl: number): string {
  const f = s.folgen.find(x => x.id === id); if (!f || !f.neu) return ''; const F = folge(id), t = F.teile[f.teil]; f.neu = false; f.ab = s.tag; const w = t.wahl?.[wahl]; let l = lohnGeben(s, t.lohn, F.wer); if (w) l = [l, lohnGeben(s, w[2], F.wer)].filter(Boolean).join(', ');
  if (t.ziel) f.basis = zielWert(s, t.ziel.split(':')[0]); else if (f.teil === F.teile.length - 1) { s.folgen = s.folgen.filter(x => x !== f); s.fertigeFolgen.push(id); if (!istTalwoche(id)) s.folgeTag = s.tag; }
  return l;
}
function folgeGib(s: Spielstand, id: string): string | null { const f = s.folgen.find(x => x.id === id); if (!f || f.neu) return 'Nichts zu übergeben'; const [ist, soll, , gib] = folgeStand(s, f), z = folge(id).teile[f.teil].ziel!; if (!gib) return 'Nichts zu übergeben'; if (ist < soll) return z.startsWith('gib_heu') ? 'Zu wenig Heu' : 'Zu wenig Taler'; if (z.startsWith('gib_heu')) s.heu -= soll; else geld(s, -soll); folgeWeiter(s, f); return null; }
function folgeWeiter(s: Spielstand, f: FolgeStand) { const F = folge(f.id); if (f.teil < F.teile.length - 1) { f.teil++; f.neu = true; f.ab = s.tag; } else { s.folgen = s.folgen.filter(x => x !== f); s.fertigeFolgen.push(f.id); if (!istTalwoche(f.id)) s.folgeTag = s.tag; } }
const ereignis = (id: string) => EREIGNISSE.find(e => e[0] === id);
function ereignisWahl(s: Spielstand, i: number): string { const e = ereignis(s.ereignis); if (!e) return ''; s.ereignis = ''; s.ereignisse.push(e[0]); const w = e[3][i] || e[3][0]; return lohnGeben(s, w[2]); }

function dauerMorgen(s: Spielstand, z: string[]) {
  if (s.tut < TUT_ENDE) return; if (saisonTag(s) === 1) serienEnde(s, z); folgeStart(s); if (WETTER_INFO[s.wetter]) z.push(`${WETTER_NAME[s.wetter]}: ${WETTER_INFO[s.wetter]}`);
  if (s.tag > 3 && offen(s, 'geschichten') && !s.ereignis && zufall() < .2) { const moeglich = EREIGNISSE.filter(e => e[1] <= s.stufe); let l = moeglich.filter(e => !s.ereignisse.includes(e[0])); if (!l.length) { s.ereignisse = []; l = moeglich; } s.ereignis = (l.filter(e => e[1] === s.stufe)[0] && zufall() < .5 ? waehle(l.filter(e => e[1] === s.stufe)) : waehle(l))[0]; }
  if (s.tiere.includes('huehner') && zufall() < .5) { geld(s, 12); z.push('Die Hühner haben gelegt: 12 Taler für Eier.'); }
}

// ---------------------------------------------------------------- Schlossprojekte

const PROJEKTE: Record<string, { name: string; stufe: number; preis: number; info: string }> = {
  fahnen: { name: 'Fahnen an der Allee', stufe: 5, preis: 9000, info: 'Sechs Masten, weinrot und gold.' }, licht: { name: 'Beleuchtung des Schlosses', stufe: 5, preis: 14000, info: 'Abends sieht man es bis ins übernächste Dorf.' },
  rosen: { name: 'Rosengarten am Hang', stufe: 6, preis: 19000, info: 'Nach Adelheids Skizze, vierzig Stöcke.' }, pavillon: { name: 'Aussichtspavillon', stufe: 6, preis: 24000, info: 'Der schönste Platz für einen Sonnenuntergang.' },
  see: { name: 'Schlossteich mit Fontäne', stufe: 7, preis: 32000, info: 'Zwölf Meter hoch, wenn der Wind mitspielt.' }, bahn: { name: 'Die Kleinbahn fährt wieder', stufe: 8, preis: 42000, info: 'Von hier gingen die Pferde fort. Jetzt bringt sie Gäste.' },
};
const projektHindernis = (s: Spielstand, id: string) => { const p = PROJEKTE[id]; return !p ? 'Unbekannt' : s.projekte.includes(id) ? 'Fertig' : s.stufe < p.stufe ? 'Ab ' + STUFEN[p.stufe] : s.taler < p.preis ? 'Zu wenig Taler' : null; };

// ---------------------------------------------------------------- Erfolge

const ERFOLGE: [string, string, string, (s: Spielstand) => boolean][] = [
  ['e_tut', 'Eingezogen', 'Die ersten Handgriffe gelernt', s => s.tut >= TUT_ENDE], ['e_putz', 'Glanzstück', '50 Pferde geputzt', s => (s.stat.putzen || 0) >= 50], ['e_ritt', 'Sattelfest', '50 Ausritte', s => (s.stat.ausritt || 0) >= 50], ['e_ritt2', 'Tausend Meilen', '200 Ausritte', s => (s.stat.ausritt || 0) >= 200],
  ['e_stunde', 'Geduldsprobe', '50 Reitstunden selbst gegeben', s => (s.stat.stunde || 0) >= 50], ['e_abz', 'Reitschule mit Ruf', '20 Kinderabzeichen vergeben', s => (s.stat.abzeichen || 0) >= 20], ['e_abz2', 'Ein ganzes Dorf im Sattel', 'Alle zwölf Kinder mit Großem Hufeisen', s => KINDER.every(k => kindAbzeichen(s, k) >= 3)],
  ['e_hilfe', 'Gute Nachbarschaft', '30 Aufträge erledigt', s => (s.stat.auftrag || 0) >= 30], ['e_schl', 'Schleifenwand', '20 Turnierschleifen', s => s.schleifen.length >= 20], ['e_schl2', 'Platz wird eng', '60 Turnierschleifen', s => s.schleifen.length >= 60], ['e_pokal', 'Der erste Pokal', 'Eine Serie gewonnen', s => s.pokale.length > 0], ['e_pokal2', 'Pokalschrank', 'Zehn Pokale', s => s.pokale.length >= 10],
  ['e_fohlen', 'Kinderstube', 'Fünf Fohlen gezogen', s => (s.stat.fohlen || 0) >= 5], ['e_fohlen2', 'Zuchtstätte', '25 Fohlen gezogen', s => (s.stat.fohlen || 0) >= 25], ['e_silber', 'Wie Wasser bei Nacht', 'Das erste Pferd der Schlosslinie', s => (s.stat.linie || 0) > 0], ['e_farben', 'Farbenlehre', 'Alle zehn Farben im Zuchtbuch', s => s.zuchtbuch.length >= 10], ['e_muster', 'Musterbuch', 'Alle Abzeichen und Muster gezogen', s => MUSTERBUCH.every(m => s.muster.includes(m[0]))],
  ['e_rassen', 'Bunte Herde', 'Zwölf Rassen auf dem Hof gehabt', s => s.rassen.length >= 12], ['e_fund', 'Volle Taschen', '20 Fundstücke', s => s.funde.length >= 20], ['e_fund2', 'Museumsreif', 'Alle 60 Fundstücke', s => s.funde.length >= 60], ['e_blatt', 'Adelheids Stimme', 'Alle zwölf Tagebuchblätter', s => s.blaetter.length >= 12], ['e_welt', 'Sechs Adressen', 'Alle sechs Länder besucht', s => s.laender.length >= 6],
  ['e_kunst', 'Hohe Schule', 'Ein Pferd kann alle acht Lektionen', s => s.pferde.some(p => Object.values(p.kunst || {}).filter(v => v >= 100).length >= 8)], ['e_tiere', 'Arche', 'Alle fünf Hoftiere', s => s.tiere.length >= 5], ['e_folge', 'Gern gesehen', '15 Geschichten im Dorf erlebt', s => dorfFolgen(s) >= 15], ['e_folge2', 'Einer von hier', 'Alle Geschichten im Dorf erlebt', s => dorfFolgen(s) >= FOLGEN.length],
  ['e_sterne', 'Schlossherrschaft', '40 Sterne im Schloss', s => schlossSterne(s) >= 40], ['e_kal', 'Halbes Jahr', '48 Türen im Hofkalender', s => s.kalender >= 48], ['e_kal2', 'Alle Türen', '96 Türen im Hofkalender', s => s.kalender >= 96], ['e_fest', 'Gastgeber', '25 Feste gegeben', s => (s.stat.fest || 0) >= 25],
  ['e_gruss', 'Grüße übers Land', '30 Grüße an andere Höfe', s => (s.stat.gruss || 0) >= 30], ['e_tal', 'Gemeinsam', 'Fünf Talziele miterreicht', s => s.talStufe >= 5], ['e_ende', 'Weiterschreiben', 'Die Geschichte des Schlosses erlebt', s => s.stufe >= STUFE_ENDE], ['e_siebte', 'Nebenan', 'Den siebten Umschlag zugestellt', s => (s.umschlag?.teil || 0) >= UMSCHLAG.length],
  ['e_meer', 'Meeresluft', 'Mit einem Pferd ans Meer gefahren', s => (s.stat.kueste || 0) >= 1], ['e_strand', 'Strandräuber', 'Alle zwölf Arten Strandgut im Kasten', s => strandArten(s) >= STRANDGUT.length],
  ['e_kennt', 'Alte Freunde', 'Ein Pferd durch und durch kennen', s => s.pferde.some(kenntGanz)], ['e_kennt2', 'Menschenkenntnis für Pferde', '30 Vorlieben herausgefunden', s => (s.stat.entdeckt || 0) >= 30], ['e_folgt', 'Ohne Strick', 'Ein Pferd folgt dir überallhin', s => s.pferde.some(p => (p.folgt || 0) >= 100)], ['e_zeug', 'Ordnung in der Sattelkammer', '30 Teile Sattelzeug', s => s.zeug.length >= 30],
];
/** Nach jedem Befehl: erfüllte Schritte und neue Erfolge. */
function nachlauf(s: Spielstand) {
  wesenNachlauf(s);
  for (const f of [...s.folgen]) if (!f.neu) { const [ist, soll, , gib] = folgeStand(s, f); if (!gib && ist >= soll && s.tag > f.ab) folgeWeiter(s, f); }
  neuesNachlauf(s); if (offen(s, 'erfolge')) for (const e of ERFOLGE) if (!s.erfolge.includes(e[0]) && e[3](s)) { s.erfolge.push(e[0]); s.gold++; if (!s.meldung) s.meldung = `Erfolg: ${e[1]}. Dafür gibt es ein Goldhufeisen.`; }
}
