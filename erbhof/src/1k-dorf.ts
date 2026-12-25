// Das Dorf und seine Leute: Tagesablauf, Gespräche, kleine Gefallen. Ohne Grafik, läuft auch auf dem Server.
// Die Texte stehen in 1k2-dorftexte.ts, die Plätze in der Welt in 4g-dorfleute.ts.

type DorfStube = 'gasthaus' | 'schule' | 'schmiede' | 'kirche' | 'bahnhof' | 'laden';
type DorfHaltung = 'steht' | 'sitzt' | 'winkt' | 'arbeitet' | 'tisch' | 'trinkt' | 'liest' | 'fegt' | 'traegt' | 'haemmert' | 'betet' | 'singt' | 'zeigt' | 'schreibt' | 'lehnt' | 'geht';
/** ort: Stube, Platz im Freien (DORFPLAETZE) oder bei „daheim“ der Weg dorthin. platz: p1 bis p4 in der Stube, p1 ist der Arbeitsplatz des Hauses.
 *  Bei „weg“ ist ort das Ziel, von und nach nennen Anfang und Ende als „ort“ oder „ort:platz“, t läuft von 0 bis 1. */
interface LeuteLage { art: 'platz' | 'stube' | 'weg' | 'daheim'; ort: string; platz?: string; haltung: DorfHaltung; satz: string[]; von?: string; nach?: string; t?: number }

const STUBEN_NAME: Record<DorfStube, string> = { gasthaus: 'Gasthaus', schule: 'Schule', schmiede: 'Schmiede', kirche: 'Kirche', bahnhof: 'Bahnhof', laden: 'Bäckerei' };
/** Plätze im Freien, je einer für eine Person. */
const DORFPLAETZE = {
  brunnen: 'am Brunnen', saeule: 'an der Litfaßsäule', bank1: 'auf der Bank am Gasthaus', bank2: 'auf der Bank an der Bäckerei', bank3: 'auf der Bank an der Schule', bank4: 'auf der Bank an der Post', bank5: 'auf der Bank am Markt', bank6: 'auf der Bank an der Dorfstraße',
  stand1: 'am Blumenstand', stand2: 'am Käsestand', stand3: 'am Kuchenstand', schulhof: 'vor der Schule', kirchhof: 'vor der Kirche', schmiedetuer: 'vor der Schmiede', gasthoftuer: 'vor dem Gasthaus', anbinde1: 'am Anbindebalken', anbinde2: 'am Anbindebalken',
  trecker: 'am Trecker', dorfstrasse: 'an der Dorfstraße', buehne: 'an der Bühne', bahnsteig: 'am Gleis',
  feuer1: 'am Feuerkorb', feuer2: 'am Feuerkorb', feuer3: 'am Feuerkorb', feuer4: 'am Feuerkorb', feuer5: 'am Feuerkorb', feuer6: 'am Feuerkorb', feuer7: 'am Feuerkorb', feuer8: 'am Feuerkorb', feuer9: 'am Feuerkorb', feuer10: 'am Feuerkorb',
} as const;
type DorfPlatz = keyof typeof DORFPLAETZE;
/** Wohin jemand geht, der nicht im Dorf zu sehen ist: Haustür im Dorf oder ein Weg hinaus. */
const DAHEIM: Record<string, string> = { nebenan: 'daheim', post: 'daheim', schule: 'daheim', schmiede: 'daheim', muehlgasse: 'daheim', linden: 'daheim', obst: 'daheim', arzt: 'im Auto, sie schläft', hinrichs: 'daheim', schloss: 'daheim', hof: 'bei dir im Stall', unterwegs: 'im Landkreis unterwegs', training: 'beim Training', turnier: 'auf dem Turnier' };

/** Eine Zeile gilt ab der Minute. Die letzten drei Angaben gelten, wenn es nass ist oder schneit und jemand sonst sitzen müsste. */
type PlanZeile = [ab: number, ort: string, platz: string, tut: DorfHaltung, nassOrt?: string, nassPlatz?: string, nassTut?: DorfHaltung];
type Plan = { werk: PlanZeile[]; sa: PlanZeile[]; so: PlanZeile[]; mi?: PlanZeile; fr?: PlanZeile };
const ABEND = 1110;
/** Lichterfest: An den letzten sieben Winterabenden stehen alle zu zweit an den Feuerkörben, solange es trocken von oben ist oder schneit. */
const FESTZEIT = [1050, 1225], FESTPLATZ: Record<string, [platz: number, tut: DorfHaltung]> = { nachbarin: [1, 'trinkt'], hinrichs: [2, 'steht'], tamm: [3, 'zeigt'], okafor: [4, 'trinkt'], jonas: [5, 'winkt'], jule: [6, 'steht'], knut: [7, 'steht'], aydin: [8, 'trinkt'], mira: [9, 'singt'], helene: [10, 'steht'] };
const DORFPLAN: Record<string, Plan> = (() => {
  const petersenAbend: PlanZeile[] = [[ABEND, 'gasthaus', 'p1', 'steht'], [1290, 'nebenan', '', 'steht']], tammSpaet: PlanZeile[] = [[860, 'bahnsteig', '', 'steht', 'bahnhof', 'p1', 'steht'], [935, 'bank6', '', 'sitzt', 'bahnhof', 'p1', 'liest'], [ABEND, 'gasthaus', 'p4', 'trinkt'], [1270, 'post', '', 'steht']];
  const jonasSpaet: PlanZeile[] = [[870, 'dorfstrasse', '', 'steht', 'bahnhof', 'p3', 'steht'], [980, 'schmiedetuer', '', 'steht', 'schmiede', 'p3', 'steht'], [1068, 'bank5', '', 'liest', 'bahnhof', 'p3', 'liest'], [1150, 'muehlgasse', '', 'steht']], juleSpaet: PlanZeile[] = [[1085, 'dorfstrasse', '', 'winkt', 'schmiede', 'p2', 'lehnt'], [1200, 'linden', '', 'steht']];
  const knutTag: PlanZeile[] = [[400, 'schmiede', 'p1', 'haemmert'], [730, 'gasthaus', 'p3', 'tisch'], [800, 'schmiede', 'p1', 'haemmert'], [1080, 'schmiedetuer', '', 'lehnt', 'schmiede', 'p1', 'steht'], [1130, 'gasthaus', 'p3', 'trinkt'], [1260, 'schmiede', '', 'steht']];
  const hinrichsSpaet: PlanZeile[] = [[830, 'trecker', '', 'arbeitet', 'schmiede', 'p4', 'lehnt'], [1010, 'anbinde2', '', 'lehnt', 'schmiede', 'p4', 'lehnt'], [ABEND, 'gasthaus', 'p2', 'trinkt'], [1300, 'hinrichs', '', 'steht']];
  const aydinTag: PlanZeile[] = [[430, 'laden', 'p2', 'trinkt'], [500, 'anbinde2', '', 'arbeitet', 'schmiede', 'p2', 'arbeitet'], [680, 'bank4', '', 'sitzt', 'bahnhof', 'p4', 'sitzt'], [795, 'unterwegs', '', 'steht'], [980, 'laden', 'p4', 'trinkt'], [1100, 'bahnhof', 'p4', 'liest'], [1210, 'arzt', '', 'steht']];
  return {
    nachbarin: { werk: [[420, 'laden', 'p1', 'steht'], [690, 'gasthaus', 'p1', 'steht'], [850, 'stand3', '', 'steht', 'laden', 'p2', 'steht'], [1020, 'bank2', '', 'sitzt', 'laden', 'p2', 'steht'], ...petersenAbend], mi: [ABEND, 'kirche', 'p2', 'singt'],
      sa: [[420, 'stand3', '', 'steht', 'laden', 'p1', 'steht'], [780, 'gasthaus', 'p1', 'steht'], [1290, 'nebenan', '', 'steht']], so: [[550, 'kirche', 'p2', 'singt'], [660, 'gasthaus', 'p1', 'steht'], [870, 'bank2', '', 'sitzt', 'gasthaus', 'p1', 'steht'], [1060, 'gasthaus', 'p1', 'steht'], [1260, 'nebenan', '', 'steht']] },
    tamm: { werk: [[430, 'bahnhof', 'p1', 'steht'], [670, 'saeule', '', 'steht', 'bahnhof', 'p1', 'steht'], [728, 'gasthaus', 'p4', 'tisch'], ...tammSpaet], mi: [ABEND, 'kirche', 'p3', 'singt'],
      sa: [[430, 'bahnhof', 'p1', 'steht'], [600, 'bank6', '', 'sitzt', 'bahnhof', 'p1', 'steht'], [728, 'gasthaus', 'p4', 'tisch'], ...tammSpaet], so: [[480, 'bank6', '', 'sitzt', 'bahnhof', 'p1', 'steht'], [552, 'kirche', 'p3', 'singt'], [660, 'saeule', '', 'steht', 'bahnhof', 'p1', 'steht'], [740, 'gasthaus', 'p4', 'tisch'], [860, 'bahnsteig', '', 'steht', 'bahnhof', 'p1', 'steht'], [940, 'gasthaus', 'p4', 'tisch'], [1240, 'post', '', 'steht']] },
    okafor: { werk: [[440, 'schule', 'p1', 'schreibt'], [720, 'schulhof', '', 'steht', 'schule', 'p1', 'steht'], [790, 'schule', 'p1', 'schreibt'], [880, 'schule', 'p2', 'liest'], [990, 'stand1', '', 'steht', 'laden', 'p3', 'steht'], [1080, 'bank3', '', 'liest', 'schule', 'p2', 'liest'], [1140, 'schule', 'p2', 'liest'], [1230, 'schule', '', 'steht']], mi: [ABEND, 'kirche', 'p4', 'singt'],
      sa: [[490, 'laden', 'p3', 'steht'], [570, 'stand2', '', 'steht', 'laden', 'p3', 'steht'], [700, 'bank3', '', 'liest', 'schule', 'p2', 'liest'], [960, 'schule', 'p2', 'liest'], [1080, 'buehne', '', 'zeigt', 'schule', 'p2', 'liest'], [1200, 'schule', '', 'steht']], so: [[554, 'kirche', 'p4', 'singt'], [662, 'kirchhof', '', 'steht', 'kirche', 'p4', 'steht'], [730, 'bank3', '', 'liest', 'schule', 'p2', 'liest'], [900, 'buehne', '', 'zeigt', 'schule', 'p2', 'liest'], [1060, 'schule', 'p2', 'liest'], [1200, 'schule', '', 'steht']] },
    jonas: { werk: [[465, 'schule', 'p3', 'tisch'], [720, 'brunnen', '', 'steht', 'schule', 'p3', 'liest'], [790, 'schule', 'p3', 'tisch'], ...jonasSpaet], sa: [[480, 'schulhof', '', 'steht', 'bahnhof', 'p3', 'steht'], [620, 'saeule', '', 'steht', 'bahnhof', 'p3', 'steht'], [720, 'brunnen', '', 'steht', 'bahnhof', 'p3', 'liest'], ...jonasSpaet], so: [[540, 'brunnen', '', 'steht', 'bahnhof', 'p3', 'steht'], [720, 'dorfstrasse', '', 'steht', 'bahnhof', 'p3', 'liest'], [900, 'schulhof', '', 'steht', 'bahnhof', 'p3', 'steht'], [1050, 'bank5', '', 'liest', 'bahnhof', 'p3', 'liest'], [1140, 'muehlgasse', '', 'steht']] },
    jule: { werk: [[480, 'schule', 'p4', 'tisch'], [720, 'anbinde1', '', 'arbeitet', 'schule', 'p4', 'lehnt'], [790, 'schule', 'p4', 'tisch'], [850, 'anbinde1', '', 'arbeitet', 'schmiede', 'p2', 'steht'], [960, 'hof', '', 'steht'], ...juleSpaet], sa: [[420, 'hof', '', 'steht'], [690, 'anbinde1', '', 'arbeitet', 'schmiede', 'p2', 'lehnt'], [850, 'hof', '', 'steht'], ...juleSpaet], so: [[420, 'hof', '', 'steht'], [780, 'anbinde1', '', 'arbeitet', 'schmiede', 'p2', 'lehnt'], [930, 'hof', '', 'steht'], ...juleSpaet] },
    knut: { werk: knutTag, fr: [1130, 'schmiedetuer', '', 'lehnt', 'schmiede', 'p1', 'steht'], sa: knutTag, so: [[580, 'schmiedetuer', '', 'lehnt', 'schmiede', 'p1', 'steht'], [720, 'gasthaus', 'p3', 'tisch'], [840, 'bank4', '', 'sitzt', 'schmiede', 'p1', 'steht'], [1000, 'schmiedetuer', '', 'lehnt', 'schmiede', 'p1', 'steht'], [ABEND, 'gasthaus', 'p3', 'trinkt'], [1240, 'schmiede', '', 'steht']] },
    hinrichs: { werk: [[370, 'trecker', '', 'arbeitet', 'schmiede', 'p4', 'lehnt'], [600, 'bank1', '', 'sitzt', 'laden', 'p4', 'steht'], [700, 'gasthaus', 'p2', 'tisch'], ...hinrichsSpaet], sa: [[370, 'trecker', '', 'arbeitet', 'schmiede', 'p4', 'lehnt'], [450, 'stand1', '', 'steht', 'laden', 'p4', 'steht'], [720, 'gasthaus', 'p2', 'tisch'], ...hinrichsSpaet], so: [[370, 'trecker', '', 'arbeitet', 'schmiede', 'p4', 'lehnt'], [556, 'kirchhof', '', 'lehnt', 'schmiede', 'p4', 'lehnt'], [645, 'bank1', '', 'sitzt', 'gasthaus', 'p2', 'steht'], [700, 'gasthaus', 'p2', 'tisch'], [840, 'bank1', '', 'sitzt', 'gasthaus', 'p2', 'tisch'], [1040, 'anbinde2', '', 'lehnt', 'gasthaus', 'p2', 'trinkt'], [ABEND, 'gasthaus', 'p2', 'trinkt'], [1270, 'hinrichs', '', 'steht']] },
    aydin: { werk: aydinTag, sa: aydinTag, so: [[590, 'bank4', '', 'sitzt', 'bahnhof', 'p4', 'sitzt'], [800, 'anbinde2', '', 'arbeitet', 'schmiede', 'p3', 'arbeitet'], [1000, 'unterwegs', '', 'steht'], [1100, 'bahnhof', 'p4', 'liest'], [1210, 'arzt', '', 'steht']] },
    mira: { werk: [[440, 'laden', 'p3', 'trinkt'], [560, 'training', '', 'steht'], [700, 'stand2', '', 'steht', 'laden', 'p3', 'steht'], [800, 'gasthoftuer', '', 'lehnt', 'bahnhof', 'p2', 'lehnt'], [870, 'training', '', 'steht'], [960, 'saeule', '', 'liest', 'bahnhof', 'p2', 'liest'], [1120, 'gasthoftuer', '', 'lehnt', 'bahnhof', 'p2', 'lehnt'], [1230, 'obst', '', 'steht']], fr: [1120, 'gasthaus', 'p3', 'singt'],
      sa: [[440, 'laden', 'p3', 'trinkt'], [485, 'turnier', '', 'steht'], [900, 'saeule', '', 'liest', 'bahnhof', 'p2', 'liest'], [1120, 'gasthoftuer', '', 'lehnt', 'bahnhof', 'p2', 'lehnt'], [1230, 'obst', '', 'steht']], so: [[590, 'dorfstrasse', '', 'steht', 'bahnhof', 'p2', 'steht'], [700, 'gasthoftuer', '', 'lehnt', 'bahnhof', 'p2', 'lehnt'], [800, 'saeule', '', 'liest', 'bahnhof', 'p2', 'liest'], [940, 'training', '', 'steht'], [1060, 'gasthoftuer', '', 'lehnt', 'bahnhof', 'p2', 'lehnt'], [1200, 'obst', '', 'steht']] },
    helene: { werk: [[500, 'kirche', 'p1', 'tisch'], [680, 'stand3', '', 'steht', 'kirche', 'p1', 'tisch'], [790, 'bahnhof', 'p4', 'liest'], [860, 'schule', 'p4', 'schreibt'], [1030, 'kirchhof', '', 'steht', 'kirche', 'p1', 'tisch'], [1150, 'schloss', '', 'steht']], mi: [1100, 'kirche', 'p1', 'tisch'],
      sa: [[500, 'kirche', 'p1', 'tisch'], [680, 'bank1', '', 'liest', 'kirche', 'p1', 'tisch'], [810, 'bahnhof', 'p4', 'liest'], [970, 'kirchhof', '', 'steht', 'kirche', 'p1', 'tisch'], [1150, 'schloss', '', 'steht']], so: [[530, 'kirche', 'p1', 'tisch'], [680, 'bank5', '', 'liest', 'kirche', 'p1', 'tisch'], [840, 'bahnhof', 'p4', 'liest'], [1000, 'kirchhof', '', 'steht', 'kirche', 'p1', 'tisch'], [1140, 'schloss', '', 'steht']] },
  };
})();
/** Alle zehn, in fester Reihenfolge. */
Object.setPrototypeOf(DORFPLAN, null);
const DORFLEUTE = Object.keys(DORFPLAN);
const istStube = (o: string): o is DorfStube => o in STUBEN_NAME, istPlatz = (o: string): o is DorfPlatz => o in DORFPLAETZE;
/** So lange braucht jemand von einem Ort zum nächsten, in Spielminuten. */
const WEGZEIT = 12;
type DorfZeit = 'morgen' | 'mittag' | 'nachmittag' | 'abend';
const dorfZeit = (min: number): DorfZeit => min < 660 ? 'morgen' : min < 840 ? 'mittag' : min < 1080 ? 'nachmittag' : 'abend';
const nassDraussen = (w: Wetter) => w === 'regen' || w === 'gewitter';

const plaene = new Map<string, PlanZeile[]>();
/** Der Plan eines Tages. Eine Sonderzeile (mittwochs Chor, freitags Singen) ersetzt alles ab ihrer Minute bis zum Heimweg. */
function tagesplan(id: string, tag: number, fest = false): PlanZeile[] {
  if (fest) { const k = id + 'fest' + (tag - 1) % 7, da = plaene.get(k); if (da) return da; const l = tagesplan(id, tag), heim = l[l.length - 1], neu: PlanZeile[] = [...l.slice(0, -1).filter(z => z[0] <= FESTZEIT[0] - 2 * WEGZEIT), [FESTZEIT[0], 'feuer' + FESTPLATZ[id][0], '', FESTPLATZ[id][1]], [Math.max(heim[0], FESTZEIT[1]), ...heim.slice(1)] as unknown as PlanZeile]; plaene.set(k, neu); return neu; }
  const w = (tag - 1) % 7, P = DORFPLAN[id], k = id + w; let l = plaene.get(k); if (l) return l; l = w === 6 ? P.so : w === 5 ? P.sa : P.werk; const x = w === 2 ? P.mi : w === 4 ? P.fr : undefined;
  if (x) { const heim = l[l.length - 1]; l = [...l.filter(z => z[0] < x[0]), x, [Math.max(heim[0], 1230), ...heim.slice(1)] as unknown as PlanZeile]; } plaene.set(k, l); return l;
}
/** Wo jemand aus dem Dorf gerade ist und was er dort tut. Nur aus der Spielzeit gerechnet, also auf allen Geräten gleich. min darf Bruchteile haben. */
function dorfOrt(id: string, min: number, tag: number, jz: number, wetter: Wetter): LeuteLage {
  const plan = tagesplan(id, tag, jz === 3 && (tag - 1) % SAISON >= SAISON - 7 && !nassDraussen(wetter)), heim = plan[plan.length - 1]; let i = -1; while (i + 1 < plan.length && min >= plan[i + 1][0]) i++;
  const nass = nassDraussen(wetter), da = (z: PlanZeile): [string, string, DorfHaltung] => z[4] && (nass || wetter === 'schnee' && istPlatz(z[1]) && z[1].startsWith('bank')) ? [z[4], z[5] || '', z[6] || 'steht'] : [z[1], z[2], z[3]];
  const [ort, platz, haltung] = da(i < 0 ? heim : plan[i]), art = istStube(ort) && platz ? 'stube' : istPlatz(ort) ? 'platz' : 'daheim', satz = dorfSaetze(id, art === 'daheim' ? 'daheim' : ort, jz, wetter, dorfZeit(min), (tag - 1) % 7);
  if (i >= 0 && min < plan[i][0] + WEGZEIT) { const [vo, vp] = da(i ? plan[i - 1] : heim), a = vp ? `${vo}:${vp}` : vo, b = platz ? `${ort}:${platz}` : ort; if (a !== b && !(art === 'daheim' && !istPlatz(vo) && !vp)) return { art: 'weg', ort, ...(platz ? { platz } : {}), haltung: 'geht', satz: dorfSaetze(id, 'weg', jz, wetter), von: a, nach: b, t: (min - plan[i][0]) / WEGZEIT }; }
  return { art, ort, ...(platz ? { platz } : {}), haltung, satz };
}
/** Kurze Beschreibung für Listen: „im Gasthaus“, „am Brunnen“, „bei dir im Stall“. */
function dorfWo(l: LeuteLage): string { return l.art === 'weg' ? 'unterwegs' : l.art === 'stube' ? ({ gasthaus: 'im Gasthaus', schule: 'in der Schule', schmiede: 'in der Schmiede', kirche: 'in der Kirche', bahnhof: 'im Bahnhof', laden: 'in der Bäckerei' })[l.ort as DorfStube] : l.art === 'platz' ? DORFPLAETZE[l.ort as DorfPlatz] : DAHEIM[l.ort] || 'daheim'; }
/** Wer die Leute aus der Geschichte schon kennt, trifft sie auch im Dorf. */
const dorfBekannt = (s: Spielstand, id: string) => id in DORFPLAN && MENSCHEN[id].ab <= s.stufe;
const dorfLage = (s: Spielstand, id: string, min = s.min): LeuteLage => dorfOrt(id, min, s.tag, jahreszeit(s), s.wetter);

/** Passt ein Satz zu Ort, Tageszeit, Jahreszeit, Wetter und Wochentag? undefined heißt: unbekannt, zählt als passend. */
const wennPasst = (w: SatzWenn, o: { ort: string; zeit?: DorfZeit; jz: number; wetter: Wetter; wt?: number }) => (!w.o || w.o.split(' ').includes(o.ort)) && (!w.z || !o.zeit || w.z.split(' ').includes(o.zeit)) && (w.j === undefined || w.j === o.jz) && (!w.w || w.w.split(' ').includes(o.wetter)) && (w.t === undefined || o.wt === undefined || w.t === o.wt);
const satzMerk = new Map<string, string[]>();
/** Zurufe, die ohne den Spielstand stimmen: ohne Herzen, Kapitel, Geschichte und Hoflage. Was zum Ort oder Wetter gehört, steht vorn. */
function dorfSaetze(id: string, ort: string, jz: number, wetter: Wetter, zeit?: DorfZeit, wt?: number): string[] {
  if (ort === 'daheim') return []; if (ort === 'weg') return WEGSAETZE[id]; const k = [id, ort, jz, wetter, zeit, wt].join(); let l = satzMerk.get(k); if (l) return l;
  l = DORFSAETZE[id].filter(([, , w = {}]) => !w.h && !w.k && !w.g && !w.n && !w.l && wennPasst(w, { ort, zeit, jz, wetter, wt }) && !(w.z && !zeit) && !(w.t !== undefined && wt === undefined)).sort((a, b) => +!a[2]?.o - +!b[2]?.o || +!a[2]?.w - +!b[2]?.w).map(z => z[1]); satzMerk.set(k, l); return l;
}
/** Nach Feierabend holt jeden Tag jemand vom eigenen Hof Brötchen für morgen. */
function hofImDorf(s: Spielstand, min = s.min): { id: string; name: string; platz: DorfPlatz; haltung: DorfHaltung; satz: string[] } | null {
  const l = s.personal; if (!l.length || (s.tag - 1) % 7 > 4 || min < 1000 || min > 1100 || nassDraussen(s.wetter)) return null; const k = l[s.tag % l.length]; return { id: k.id, name: k.name, platz: 'brunnen', haltung: 'traegt', satz: HOFSATZ[k.art] || HOFSATZ.ruhig };
}
