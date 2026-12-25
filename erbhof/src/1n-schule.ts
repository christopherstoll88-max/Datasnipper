// Die Fohlenschule: sechs Abschnitte von der ersten Stunde bis zum ersten Ritt, drei Arten zu erziehen, acht Talente und die Patenschaft.
// Wer nicht übt, verliert nichts: Das Fohlen wird nach seinen zehn Tagen groß wie immer, nur ohne Talent.

/** locken, zeigen, spielen: So kann jede Übung geführt werden. */
type SchulArt = 'sanft' | 'klar' | 'frech';
type TalentId = 'seele' | 'lehrer' | 'trittsicher' | 'springfeder' | 'taenzer' | 'spassvogel' | 'fels' | 'spuernase';
/** stand: die sechs Abschnitte, 0 bis 100. art: wie oft auf welche Art geübt wurde. neig: wohin der Charakter zieht, in der Reihenfolge von CHARAKTERE.
 *  heute gilt nur für den Tag in tag. pate: Hof der Patin, patTag und pflTag: Tag ihrer letzten Übung und Pflege. amme: Stute, die das Fohlen angenommen hat. */
interface Schule { stand: number[]; art: Record<SchulArt, number>; neig: number[]; tag: number; heute: number; pate?: string; patTag?: number; pflTag?: number; amme?: string; talent?: TalentId }
interface Pferd { schule?: Schule }
/** paten: Dienste als Patin auf fremden Höfen, an einem Tag. Einträge „hof:pferd:u“ für eine Übung, „…:p“ für Pflege. */
interface Spielstand { paten?: { tag: number; an: string[] } }

const CHARAKTERE = ['mutig', 'schreckhaft', 'verspielt', 'stur', 'verschmust'];
/** Ab diesem Stand ist ein Abschnitt geschafft und der nächste offen. */
const SCHUL_REICHT = 60, SCHUL_AM_TAG = 2, SCHUL_MIN = 25;
/** tut: der eine Satz vor dem Spiel. danach: gut, geht so, ging daneben. */
const SCHULSTUFEN: { name: string; tut: string; gross?: boolean; danach: [string, string, string] }[] = [
  { name: 'Vertrauen', tut: 'Geh langsam hin. Gehen die Ohren zurück, bleib stehen.', danach: ['{p} pustet dir in den Kragen. Das heißt auf Pferdisch: Du darfst bleiben.', '{p} schnuppert an deiner Hand und tut danach, als wäre nichts gewesen.', '{p} steht am anderen Ende und betrachtet dich wie einen Staubsauger.'] },
  { name: 'Halfter', tut: 'Warte, bis der Kopf ruhig und tief ist. Dann streif das Halfter über.', gross: true, danach: ['Halfter drauf, Ohren heil. {p} hat es erst hinterher gemerkt.', 'Das Halfter sitzt. Ein Ohr war kurz anderer Meinung.', 'Das Halfter hing heute vor allem an dir.'] },
  { name: 'Führen', tut: 'Geh so schnell wie das Fohlen. Der Strick soll durchhängen.', danach: ['Der Strick hing die ganze Zeit durch. Ihr seid einfach in dieselbe Richtung gegangen.', '{p} ist mitgegangen, mit einer Pause für Löwenzahn.', 'Einer von euch hat gezogen. Es war nicht {p}.'] },
  { name: 'Hufe geben', tut: 'Halte das Bein ruhig in der Mitte, bis der Huf sauber ist.', gross: true, danach: ['Vier Hufe, viermal Ruhe. Knut hätte genickt.', 'Drei Hufe waren einverstanden. Der vierte denkt noch nach.', '{p} wollte den Huf zurückhaben. Dein Zeh weiß jetzt Bescheid.'] },
  { name: 'Longe', tut: 'Ruf den nächsten Gang, wenn {p} zu dir herhört.', danach: ['Schritt, Trab, Halt, alles auf ein Wort. Lauter musst du nie werden.', 'Der Kreis war stellenweise ein Ei, aber die Richtung hat gestimmt.', 'Am meisten hast du dich gedreht. {p} hat zugesehen.'] },
  { name: 'Anreiten', tut: 'Erst den Bauch auflegen, dann sitzen, dann drei Schritte. Immer erst, wenn {p} ausatmet.', danach: ['Drei Schritte mit dir im Sattel. {p} hat sich kurz umgedreht und nachgesehen, wer da sitzt.', 'Ein Bauch, ein Rücken, ein Seufzer. Für heute reicht das.', '{p} war noch nicht so weit. Du bist ganz normal abgestiegen, nur schneller.'] },
];
const SCHULARTEN: Record<SchulArt, { name: string; info: string }> = { sanft: { name: 'Locken', info: 'Abwarten, bis es von selbst kommt' }, klar: { name: 'Zeigen', info: 'Einmal vormachen, dann ist es dran' }, frech: { name: 'Spielen', info: 'Lernen, ohne dass es jemand merkt' } };
const TALENTE: Record<TalentId, { name: string; info: string }> = {
  seele: { name: 'Seelenpferd', info: 'Bindung wächst doppelt so schnell.' }, lehrer: { name: 'Lehrmeister', info: 'Reitstunden bringen sechs Taler mehr.' }, trittsicher: { name: 'Trittsicher', info: 'Ausritte machen nur halb so müde.' }, springfeder: { name: 'Springfeder', info: 'Lernt Springen anderthalbmal so schnell.' },
  taenzer: { name: 'Tänzer', info: 'Jede Lektion sitzt schneller.' }, spassvogel: { name: 'Spaßvogel', info: 'Kommt es auf die Koppel, haben dort alle bessere Laune.' }, fels: { name: 'Fels in der Brandung', info: 'Sein Eigensinn im Sattel ist nur noch halb so stark.' }, spuernase: { name: 'Spürnase', info: 'Findet unter jedem Hufeisen noch vier Taler.' },
};
/** Was aus Charakter und überwiegender Art wird. Reihenfolge wie CHARAKTERE. */
const TALENT_AUS: Record<SchulArt, TalentId[]> = { sanft: ['lehrer', 'spuernase', 'spuernase', 'fels', 'seele'], klar: ['trittsicher', 'fels', 'taenzer', 'fels', 'lehrer'], frech: ['springfeder', 'spuernase', 'spassvogel', 'springfeder', 'spassvogel'] };
/** So lernt dieser Charakter am leichtesten. */
const SCHUL_LIEB: Record<string, SchulArt> = { mutig: 'klar', schreckhaft: 'sanft', verspielt: 'frech', stur: 'frech', verschmust: 'sanft' };
Object.setPrototypeOf(SCHULARTEN, null); Object.setPrototypeOf(TALENTE, null);

const schuleNeu = (tag = 0): Schule => ({ stand: [0, 0, 0, 0, 0, 0], art: { sanft: 0, klar: 0, frech: 0 }, neig: [0, 0, 0, 0, 0], tag, heute: 0 });
const schuleVon = (p: Pferd): Schule => p.schule || schuleNeu();
/** Darf noch lernen: jedes Fohlen, und wer die Schule angefangen hat, auch danach noch. */
const inSchule = (p: Pferd) => !schuleVon(p).talent && (istFohlen(p) || !!p.schule);
const talentVon = (p: Pferd | undefined): TalentId | '' => p?.schule?.talent || '';
/** Der Abschnitt, der gerade dran ist, 0 bis 5. 6 heißt ausgelernt. */
const schulStufe = (p: Pferd): number => { const i = schuleVon(p).stand.findIndex(v => v < SCHUL_REICHT); return i < 0 ? SCHULSTUFEN.length : i; };
const schulNoch = (s: Spielstand, p: Pferd): number => { const q = schuleVon(p); return SCHUL_AM_TAG - (q.tag === s.tag ? q.heute : 0); };
/** Größe von 1 (neugeboren) bis 5 (fast fertig), 0 für Erwachsene. */
const fohlenGroesse = (p: { fohlen?: number }): number => p.fohlen ? klemm(6 - Math.ceil(p.fohlen / 2), 1, 5) : 0;
/** Wert für das 3D-Bild: Bisher sahen die ersten fünf Tage gleich aus, jetzt hat jede Größe ihre eigene Gestalt. */
const fohlenBild = (p: { fohlen?: number }): number => p.fohlen ? 6 - 1.2 * (fohlenGroesse(p) - 1) : 0;
const FOHLEN_WORT = ['Ausgewachsen', 'Neugeboren', 'Wackelig, aber schnell', 'Halbstark', 'Fast so hoch wie die Boxentür', 'Beinahe erwachsen'];

/** Wer beim Lernen hilft: die Mutter oder Amme in der Nachbarbox, ein zweites Fohlen auf der Koppel. */
function schulHelfer(s: Spielstand, p: Pferd): { mutter?: Pferd; freund?: Pferd } {
  const a = p.schule?.amme, mutter = nachbarn(s, p.id).find(q => q.id === a || !!p.mutter && q.art === 'Stute' && q.name === p.mutter.name), freund = p.ort === 'koppel' ? s.pferde.find(q => q !== p && q.ort === 'koppel' && istFohlen(q)) : undefined;
  return { ...(mutter ? { mutter } : {}), ...(freund ? { freund } : {}) };
}
function schulHindernis(s: Spielstand, p: Pferd | undefined, i: number, pate = false): string | null {
  if (!p) return 'Kein Pferd'; const q = schuleVon(p); if (q.talent) return 'Hat ausgelernt'; if (!inSchule(p)) return 'Schon erwachsen'; if (!SCHULSTUFEN[i]) return 'Unbekannt';
  if (s.ritt?.p === p.id) return 'Ist unterwegs'; if (i && q.stand[i - 1] < SCHUL_REICHT) return `Erst ${SCHULSTUFEN[i - 1].name}`; if (q.stand[i] >= 100) return 'Sitzt';
  if (pate) return null; return s.tut < TUT_ENDE ? 'Frau Petersen wartet noch' : s.min + SCHUL_MIN > 1320 ? 'Heute zu spät' : p.bed.gesund < 35 ? 'Krank' : p.bed.futter < 15 ? 'Zu hungrig' : p.bed.bewegung > 96 ? 'Müde' : schulNoch(s, p) <= 0 ? 'Genug für heute' : null;
}
/** So viel bringt eine Übung. Gut geübt reichen drei (kurze Abschnitte zwei), schlecht geübt braucht es eine mehr. */
const schulPlus = (s: Spielstand, p: Pferd, i: number, art: SchulArt, guete: number): number => { const h = schulHelfer(s, p); return Math.round((SCHULSTUFEN[i].gross ? 30 : 15) + 8 * guete + (h.mutter ? 3 : 0) + (h.freund ? 3 : 0) + (SCHUL_LIEB[p.charakter] === art ? 1 : 0)); };

/** Der Charakter, auf den es gerade hinausläuft: Was mitgebracht wurde, wiegt so viel wie gut sechs Übungen. Wer immer gleich übt, setzt sich durch, wer wechselt, behält das Alte. */
const schulWaage = (p: Pferd): number[] => { const q = schuleVon(p); return CHARAKTERE.map((c, i) => q.neig[i] + (c === p.charakter ? 6 : 0)); };
const schulCharakter = (p: Pferd): string => { const w = schulWaage(p); return CHARAKTERE[w.indexOf(Math.max(...w))]; };
const schulTalent = (p: Pferd): TalentId => { const q = schuleVon(p), a = (Object.keys(SCHULARTEN) as SchulArt[]).sort((x, y) => q.art[y] - q.art[x])[0]; return TALENT_AUS[a][CHARAKTERE.indexOf(schulCharakter(p))]; };

/** Trägt eine Übung ein und liefert den Satz danach. */
function ueben(s: Spielstand, p: Pferd, i: number, art: SchulArt, guete: number): { t: string; w: { stand: number; neu: boolean; talent?: TalentId; charakter?: string } } {
  const q = p.schule ||= schuleNeu(s.tag), h = schulHelfer(s, p), vor = q.stand[i], { lern, plus, bind } = pferdWirkung(s, p);
  q.stand[i] = klemm(vor + schulPlus(s, p, i, art, guete)); q.art[art]++;
  // Gut geübt prägt die Art. Daneben gegangen wird ein klares Wort zum Machtkampf und alles andere zum Schreck.
  const nach = guete >= .4 ? { sanft: 4, klar: 0, frech: 2 }[art] : art === 'klar' ? 3 : 1; q.neig[nach] = +(q.neig[nach] + (guete >= .4 ? guete : .8)).toFixed(2);
  plus('laune', guete >= .4 ? 2 + 5 * guete : -3); plus('bewegung', 6); bind(.5 + 2 * guete); lern('gehorsam', .5 + 1.2 * guete); zaehl(s, 'schule'); getan(s, 'boden');
  const neu = vor < SCHUL_REICHT && q.stand[i] >= SCHUL_REICHT, satz = SCHULSTUFEN[i].danach[guete >= .7 ? 0 : guete >= .4 ? 1 : 2].replace(/\{p\}/g, p.name);
  let t = satz + (h.mutter ? ` ${h.mutter.name} hat von nebenan zugesehen, das hilft.` : h.freund ? ` ${h.freund.name} hat alles nachgemacht. Das spornt an.` : '');
  if (neu && i < 5) t += ` ${SCHULSTUFEN[i].name} sitzt, weiter geht es mit ${SCHULSTUFEN[i + 1].name}.`; if (!neu || i < 5) return { t, w: { stand: q.stand[i], neu } };
  // Der erste Ritt: Aus Art und Charakter wird ein Talent, und am nächsten Morgen ist das Fohlen groß
  const alt = p.charakter; q.talent = schulTalent(p); p.charakter = schulCharakter(p); if (p.fohlen) p.fohlen = 1; if (q.talent === 'fels') p.wesen.staerke = Math.round(p.wesen.staerke / 2); lern('rittig', 6); lern('gehorsam', 6); bind(5); zaehl(s, 'talent'); ruf(s, 4);
  return { t: `${t} ${p.name} hat ausgelernt${p.charakter === alt ? '' : ` und ist ${p.charakter} geworden`}: ${TALENTE[q.talent].name}. ${TALENTE[q.talent].info}`, w: { stand: q.stand[i], neu, talent: q.talent, charakter: p.charakter } };
}

// ---------------------------------------------------------------- Patenschaft: Ein anderer Hof darf pflegen und einmal am Tag etwas beibringen

/** Brief der Patin an den Hof des Fohlens. was: Pflege oder die Art der Übung. id ist einmalig, damit nichts doppelt zählt. */
interface Patenbrief { id: string; hof: string; von: string; pid: string; was: 'pflege' | SchulArt; guete: number }
/** In der Post reist der Dienst einer Patin im Feld angebot: Hof|Fohlen|Dienst|Güte in Prozent. */
const patenAngebot = (hof: string, pid: string, was: string, guete: number) => [kurz(hof, 60), kurz(pid, 12), kurz(was, 8), Math.round(zahlR(guete, 0, 1) * 100)].join('|');
const patenbriefAus = (b: { id: string; von: string; angebot?: string }): Patenbrief => { const [hof = '', pid = '', was = '', g = 0] = String(b.angebot || '').split('|'); return { id: b.id, von: b.von, hof, pid, was: was as Patenbrief['was'], guete: zahlR(+g / 100, 0, 1) }; };
const istPatin = (p: Pferd, hof: string) => !!hof && p.schule?.pate === hof;
/** Ernennt einen Hof zur Patin, '' beendet die Patenschaft. Liefert den Grund, wenn es nicht geht. */
function patin(p: Pferd, hof: string): string | null { if (hof && !inSchule(p)) return p.schule?.talent ? 'Hat ausgelernt' : 'Schon erwachsen'; if (!hof) { if (p.schule) delete p.schule.pate; return null; } (p.schule ||= schuleNeu()).pate = hof; return null; }
/** Auf dem Hof des Fohlens: eine Übung oder Pflege der Patin, einmal je Tag und zusätzlich zu den eigenen beiden. */
function patenuebung(s: Spielstand, p: Pferd, b: Patenbrief): Antwort {
  const q = p.schule, von = kurz(b.von, 16) || 'Jemand', g = zahlR(b.guete, 0, 1); if (!q || !istPatin(p, b.hof)) return { f: 'Keine Patenschaft' }; if (b.was !== 'pflege' && q.patTag === s.tag) return { f: 'Die Patin war heute schon da' };
  if (b.was === 'pflege') { if (q.pflTag === s.tag) return { f: 'Heute schon geputzt' }; q.pflTag = s.tag; const { plus, bind } = pferdWirkung(s, p); plus('sauber', 25); plus('laune', 6); bind(1); return { t: `${von} hat ${p.name} geputzt und gekrault.` }; }
  if (!(b.was in SCHULARTEN)) return { f: 'Unbekannt' }; const i = schulStufe(p), h = schulHindernis(s, p, i, true); if (h) return { f: h }; q.patTag = s.tag; const r = ueben(s, p, i, b.was, g); return { t: `${von} hat mit ${p.name} geübt: ${SCHULSTUFEN[i].name}. ${r.t}`, w: r.w };
}
/** Was fremde Höfe von einem Patenfohlen sehen dürfen. Gehört in die Karte des Hofs, denn Fohlen stehen dort sonst nicht. */
interface Patenkind { pferd: ReturnType<typeof pferdAussehen>; pate: string; stand: number[]; charakter: string; offen: boolean }
const patenkinder = (s: Spielstand): Patenkind[] => s.pferde.filter(p => p.schule?.pate && inSchule(p)).slice(0, 4).map(p => ({ pferd: pferdAussehen(p), pate: p.schule!.pate!, stand: [...p.schule!.stand], charakter: p.charakter, offen: p.schule!.patTag !== s.tag }));
const patenkindSauber = (k: Patenkind): Patenkind => ({ pferd: pferdAussehen(k.pferd as unknown as Pferd), pate: kurz(k.pate, 60), stand: [0, 1, 2, 3, 4, 5].map(i => Math.round(zahlR(k.stand?.[i], 0, 100))), charakter: CHARAKTERE.includes(k.charakter) ? k.charakter : 'mutig', offen: !!k.offen });

/** Fremde und alte Stände: Nur eine heile Schule bleibt. */
function schuleSauber(q: Schule | undefined): Schule | undefined {
  if (!q || typeof q !== 'object' || !Array.isArray(q.stand)) return undefined; const n = (l: unknown, k: number, b: number) => Array.from({ length: k }, (_, i) => zahlR((l as number[] | undefined)?.[i], 0, b)), a = (q.art || {}) as Record<SchulArt, number>, r = schuleNeu(Math.floor(zahlR(q.tag, 0, 1e6)));
  r.stand = n(q.stand, 6, 100).map(Math.round); r.neig = n(Array.isArray(q.neig) ? q.neig : [], 5, 99); for (const k of Object.keys(r.art) as SchulArt[]) r.art[k] = Math.floor(zahlR(a[k], 0, 999)); r.heute = Math.floor(zahlR(q.heute, 0, SCHUL_AM_TAG));
  const pate = kurz(q.pate, 60); if (pate) r.pate = pate; if (typeof q.patTag === 'number' && isFinite(q.patTag)) r.patTag = Math.floor(q.patTag); if (typeof q.pflTag === 'number' && isFinite(q.pflTag)) r.pflTag = Math.floor(q.pflTag); if (/^p\d{1,7}$/.test(String(q.amme))) r.amme = q.amme; if (typeof q.talent === 'string' && q.talent in TALENTE) r.talent = q.talent; return r;
}
/** Beim Umzug auf einen anderen Hof bleibt das Gelernte, Patin und Amme bleiben zurück. */
const schulMit = (p: Pferd): { schule?: Schule } => { const q = schuleSauber(p.schule); if (!q) return {}; delete q.pate; delete q.patTag; delete q.pflTag; delete q.amme; if (q.stand.some(v => v < SCHUL_REICHT)) delete q.talent; return { schule: q }; };
function schuleLaden(s: Spielstand): Spielstand {
  for (const p of [...(s.pferde || []), ...(s.angebote || []).map(a => a.pferd)]) if (p && 'schule' in p) { const q = schuleSauber(p.schule); if (q) p.schule = q; else delete p.schule; }
  if ('paten' in s && !(s.paten && typeof s.paten.tag === 'number' && Array.isArray(s.paten.an))) delete s.paten; return s;
}

// ---------------------------------------------------------------- Befehle

const PATEN_AM_TAG = 4;
/** Was gegen einen Dienst als Patin spricht. Den Stand des Fohlens prüft der Hof, auf dem es steht. */
const patenHindernis = (s: Spielstand, hof: string, pid: string, was: string): string | null => { const l = s.paten?.tag === s.tag ? s.paten.an : [], k = `${hof}:${pid}:${was === 'pflege' ? 'p' : 'u'}`; return s.tut < TUT_ENDE ? 'Frau Petersen wartet noch' : s.min + SCHUL_MIN > 1320 ? 'Heute zu spät' : l.includes(k) ? 'Heute schon da gewesen' : l.length >= PATEN_AM_TAG ? 'Genug besucht für heute' : null; };
Object.assign(BEFEHLE, {
  schule: (s, pid: string, i: number, art: SchulArt, guete: number) => { const p = pferd(s, pid), g = schulHindernis(s, p, i); if (g || !p) return { f: g || 'Kein Pferd' }; if (!(art in SCHULARTEN)) return { f: 'Unbekannt' }; vergeht(s, SCHUL_MIN); const q = p.schule ||= schuleNeu(s.tag); if (q.tag !== s.tag) { q.tag = s.tag; q.heute = 0; } q.heute++; return ueben(s, p, i, art, zahlR(guete, 0, 1)); },
  patin: (s, pid: string, hof = '') => { const p = pferd(s, pid), h = kurz(hof, 60); if (!p) return { f: 'Kein Pferd' }; const g = patin(p, h); return g ? { f: g } : { t: h ? `${p.name} hat jetzt eine Patin.` : `${p.name} lernt wieder nur bei dir.` }; },
  /** Kommt nur mit einem Brief, den der Server geprüft hat. */
  patenbrief: (s, b: Patenbrief) => { if (!b || s.briefe.includes(b.id)) return { f: 'Schon gelesen' }; s.briefe.push(b.id); if (s.briefe.length > 120) s.briefe.shift(); const p = pferd(s, String(b.pid)); return p ? patenuebung(s, p, b) : { f: 'Das Fohlen wohnt nicht mehr hier' }; },
  /** Auf dem Hof der Patin: zählt den Dienst und kostet Zeit. Der Server schreibt daraus den Patenbrief. */
  patendienst: (s, hof: string, pid: string, was: string, _guete: number) => { const h = kurz(hof, 60), k = kurz(pid, 12); if (!h || !k || was !== 'pflege' && !(was in SCHULARTEN)) return { f: 'Unbekannt' }; const g = patenHindernis(s, h, k, was); if (g) return { f: g }; vergeht(s, SCHUL_MIN); if (s.paten?.tag !== s.tag) s.paten = { tag: s.tag, an: [] }; s.paten!.an.push(`${h}:${k}:${was === 'pflege' ? 'p' : 'u'}`); zaehl(s, 'patin'); if (s.paten!.an.length < 3) ruf(s, 1); return { t: was === 'pflege' ? 'Das Fohlen glänzt. Zu Hause werden sie sich wundern.' : 'Die Übung ist auf dem Weg zum anderen Hof.' }; },
} as typeof BEFEHLE);

// ---------------------------------------------------------------- Talente wirken an den Befehlen, die es schon gibt

/** Legt sich um einen Befehl: vorher wird gemerkt, nachher kommt das Talent dazu. Ein abgelehnter Befehl bleibt, wie er ist. */
function mitTalent(befehl: string, wer: (s: Spielstand, b: string[]) => string | undefined) {
  const alt = BEFEHLE[befehl] as unknown as (s: Spielstand, ...a: unknown[]) => Antwort;
  BEFEHLE[befehl] = ((s: Spielstand, ...a: string[]) => {
    const id = wer(s, a), p = id ? pferd(s, id) : undefined, t = talentVon(p); if (!p || !t) return alt(s, ...a); const bind = p.bindung, matt = p.bed.bewegung, spr = p.wert.springen, ort = p.ort, k = a[3], kunst = p.kunst?.[k] || 0, r = alt(s, ...a); if (r.f) return r; const satz = (x: string) => { r.t = `${r.t || ''} ${x}`.trim(); };
    if (t === 'seele' && p.bindung > bind) p.bindung = klemm(2 * p.bindung - bind);
    if (t === 'springfeder' && p.wert.springen > spr) p.wert.springen = Math.min(p.anlage.springen, p.wert.springen + (p.wert.springen - spr) / 2);
    if (t === 'trittsicher' && (befehl === 'absitzen' || a[0] === 'ausritt' || a[0] === 'reise') && p.bed.bewegung > matt) p.bed.bewegung = (p.bed.bewegung + matt) / 2;
    if (t === 'lehrer' && a[0] === 'stunde') { geld(s, 6); satz(`${p.name} hat dabei fast alles selbst erklärt: 6 Taler extra.`); }
    if (t === 'taenzer' && a[0] === 'kunst' && p.kunst && kunst < 100 && p.kunst[k] < 99) p.kunst[k] = Math.min(99, p.kunst[k] + 9);
    if (t === 'spuernase' && befehl === 'hufeisen') { geld(s, 4); satz(`${p.name} hat noch tiefer gewühlt: 4 Taler extra.`); }
    if (t === 'spassvogel' && ort === 'stall' && p.ort === 'koppel') { const l = s.pferde.filter(q => q !== p && q.ort === 'koppel'); for (const q of l) q.bed.laune = klemm(q.bed.laune + 5); if (l.length) satz(`${l.length === 1 ? l[0].name : 'Die ganze Koppel'} hat jetzt bessere Laune.`); }
    return r;
  }) as (typeof BEFEHLE)[string];
}
mitTalent('tu', (_s, a) => a[0] === 'stunde' ? a[3] : a[0] === 'raus' ? _s.pferde.find(p => talentVon(p) === 'spassvogel')?.id : a[1]); for (const k of ['kraulen', 'leckerli']) mitTalent(k, (_s, a) => a[0]); for (const k of ['absitzen', 'hufeisen', 'parcoursritt']) mitTalent(k, s => s.ritt?.p);
/** Die Mutter bleibt die Mutter, auch wenn sie umgetauft wird. */
{ const alt = BEFEHLE.tauf as unknown as (s: Spielstand, id: string, n: string) => Antwort; BEFEHLE.tauf = ((s: Spielstand, id: string, n: string) => { const p = pferd(s, id), vor = p?.name, r = alt(s, id, n); if (!r.f && p?.art === 'Stute') for (const q of s.pferde) if (istFohlen(q) && q.mutter?.name === vor) q.mutter = { ...q.mutter!, name: p.name }; return r; }) as (typeof BEFEHLE)[string]; }
