// Die Küste: Möwenhörn liegt am Ende der Kleinbahn. Hier stehen Lage, Wege, Gezeiten, Fahrplan und was das Meer anspült.
// Die Region liegt weit östlich vom Tal im selben Maß: x ab 460, das Meer im Norden (kleines z). Browser und Server rechnen dasselbe.

/** strand: gesammeltes Strandgut je Art, flut und weg: was von dieser Flut schon aufgehoben ist, turm: Besuche beim Leuchtturm */
interface Spielstand { strand?: { da: Record<string, number>; flut: number; weg: number[]; turm: number; fahrten: number; voll?: boolean } }

/** Nullpunkt der Region und ihr Rand. u ist im Folgenden immer x - KU: 0 am Hafen, 760 am Leuchtturm. */
const KU = 500, KUESTE_GRENZE = { x0: KU - 34, x1: KU + 792, z0: -150, z1: 92 };
const anKueste = (x: number): boolean => x > 300;
/** Grenze der Gegend, in der man gerade ist. */
const grenzeBei = (x: number) => anKueste(x) ? KUESTE_GRENZE : TAL_GRENZE;
const misch1 = (a: number, b: number, t: number) => a + (b - a) * t;
const weich = (a: number, b: number, v: number) => { const t = klemm((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** Verlauf der Küste: z der mittleren Hochwasserlinie. Buchten und am Ende das Kap mit dem Leuchtturm. */
const kLinie = (x: number): number => { const u = x - KU; return 8 * Math.sin(u * .0125 + .6) + 4.5 * Math.sin(u * .031 + 2) - 15 * weich(690, 775, u); };
/** Punkt u Einheiten östlich vom Hafen, q Einheiten landwärts der Hochwasserlinie. Negatives q liegt im Watt. */
const kOrt = (u: number, q: number): Ort => [KU + u, kLinie(KU + u) + q];

/** Der Priel kommt aus der Marsch, bricht durch die Dünen und läuft bei Ebbe über den Strand. x seiner Mitte an der Stelle q. */
const prielX = (q: number): number => KU + 394 + 9 * Math.sin(q * .05 + 1) + 5 * Math.sin(q * .11);
/** Mitte der Robbenplate und halbe Maße: die Sandbank draußen im Watt. */
const PLATE = { u: 512, q: -92, b: 46, t: 15 };
const TURM_ORT: Ort = kOrt(766, 27), KSTATION: Ort = [KU + 42, 52], HAFEN_ORT: Ort = [KU + 2, 6], PRIEL_Q = 34;
/** Hier steigt man aus und wieder ein. */
const KSTEIG: Ort = [KU + 47, 47.4];

// ---------------------------------------------------------------- Ebbe und Flut

/** Von Hochwasser zu Hochwasser vergehen 12 Stunden 25 Minuten, am nächsten Tag kommt es 50 Minuten später. */
const TIDE = 745, TIDE_MITTE = -.55, TIDE_HUB = .6;
const tideUhr = (tag: number, min: number): number => (tag * 1440 + min + 95) / TIDE;
/** Höhe des Wasserspiegels. Alle zwei Wochen ist Springflut, bei Sturm steht das Wasser höher. */
function tideHoehe(tag: number, min: number, wetter = ''): number { return TIDE_MITTE + TIDE_HUB * (1 + .14 * Math.cos(6.2832 * (tag + min / 1440) / 14.77)) * Math.cos(6.2832 * tideUhr(tag, min)) + (wetter === 'gewitter' ? .16 : wetter === 'regen' ? .05 : 0); }
const wasserstand = (s: { tag: number; min: number; wetter: string }): number => tideHoehe(s.tag, s.min, s.wetter);
/** Läuft das Wasser gerade auf? */
const auflaufend = (tag: number, min: number): boolean => { const p = tideUhr(tag, min) % 1; return p > .5; };
/** Hoch- und Niedrigwasser eines Tages: [Minute, ist Hochwasser]. */
function tiden(tag: number): [number, boolean][] { const l: [number, boolean][] = []; for (let n = Math.ceil(tideUhr(tag, 0) * 2); ; n++) { const m = n / 2 * TIDE - 95 - tag * 1440; if (m >= 1440) return l; l.push([Math.round(m), n % 2 === 0]); } }
/** Wie die See gerade steht, in Worten für Schild und Kopfleiste. */
function tideWort(tag: number, min: number): string { const [m, hoch] = tiden(tag).find(t => t[0] > min) || tiden(tag + 1).map(([a, b]) => [a + 1440, b] as [number, boolean])[0], u = m % 1440, wann = `${Math.floor(u / 60)}.${String(u % 60).padStart(2, '0')}`; return hoch ? `Flut bis ${wann}` : `Ebbe bis ${wann}`; }

// ---------------------------------------------------------------- Wege und Orte

/** Wo der Dünenweg an der Stelle u verläuft, in q. Am Priel führt er zur Brücke. */
const duenenweg = (u: number): number => misch1(41 + 4 * Math.sin(u * .045) + 3 * Math.sin(u * .017 + 1), PRIEL_Q, weich(26, 9, Math.abs(u - prielX(PRIEL_Q) + KU)));
/** Hier führen Bohlen vom Dünenweg an den Strand. */
const DUENENGASSEN = [150, 262, 350, 446, 566, 664];
/** Reitwege an der Küste, gebaut wie WEGE im Tal. */
const KUESTENWEGE: Weg[] = (() => {
  const lauf = (von: number, bis: number, q: (u: number) => number): Ort[] => { const l: Ort[] = [], n = Math.round((bis - von) / 12); for (let i = 0; i <= n; i++) { const u = von + (bis - von) * i / n; l.push(kOrt(u, q(u))); } return l; };
  const duene = duenenweg, quer = (u: number, i: number): Weg => ({ id: 'kq' + i, name: 'Strandübergang', art: 'holz', b: 1.1, p: [kOrt(u, duene(u)), kOrt(u, 31), kOrt(u, 22), kOrt(u, 12)] });
  return [
    { id: 'kstrand', name: 'Bohlenweg', art: 'holz', b: 1.5, p: [KSTEIG, [KU + 52, 42], kOrt(58, 32), kOrt(62, 23), kOrt(64, 12)] },
    { id: 'khafen', name: 'Hafenstraße', art: 'pflaster', b: 2.2, p: [[KU + 47, 45.6], [KU + 34, 40], [KU + 26, 31], [KU + 24, 22], [KU + 24, 15]] },
    { id: 'kduene', name: 'Dünenweg', art: 'erde', b: 1.1, p: [[KU + 52, 42], ...lauf(70, 736, duene), kOrt(750, 33), kOrt(757, 30)] },
    ...DUENENGASSEN.map(quer),
    { id: 'kturm', name: 'Turmweg', art: 'kies', b: 1.2, p: [kOrt(757, 30), kOrt(754, 22), kOrt(746, 12)] },
  ];
})();
/** Namen am Strand, von Westen nach Osten: bis zu welchem u sie gelten. */
const KUESTENNAMEN: [number, string][] = [[88, 'Hafen von Möwenhörn'], [200, 'Badestrand'], [300, 'Buhnenstrand'], [372, 'Am Wrack'], [432, 'Prielmündung'], [590, 'Robbenwatt'], [700, 'Hohe Dünen'], [999, 'Leuchtturm']];
function kuestenName(x: number, z: number): string { const u = x - KU, q = z - kLinie(x); if (Math.hypot(x - KSTATION[0], z - KSTATION[1]) < 13) return 'Bahnhof Möwenhörn'; if (Math.abs(u - PLATE.u) < PLATE.b && Math.abs(q - PLATE.q) < PLATE.t + 3) return 'Robbenplate'; return KUESTENNAMEN.find(n => u < n[0])![1]; }

// ---------------------------------------------------------------- Kleinbahn ans Meer

/** Fahrzeit in Spielminuten, Preis für Hin- und Rückfahrt mit Pferd, Abfahrten im Tal (wie FAHRPLAN in 2j-bahn.ts) und an der Küste. */
const BAHN_DAUER = 36, BAHN_PREIS = 10, BAHN_HIN = [444, 588, 748, 900, 1100], BAHN_HER = [520, 640, 760, 880, 1000, 1120, 1230];
const naechsterZug = (min: number, her: boolean): number | null => (her ? BAHN_HER : BAHN_HIN).find(t => t >= min) ?? null;

// ---------------------------------------------------------------- Strandgut

/** Was das Meer bringt. wo: am Spülsaum oder nur draußen im Watt, das bei Flut unter Wasser liegt. */
interface Strandgut { id: string; name: string; text: string; taler: number; oft: number; wo: 'saum' | 'watt' }
const STRANDGUT: Strandgut[] = [
  { id: 'herz', name: 'Herzmuschel', text: 'Beide Hälften, noch zusammen. Das ist selten, auch bei Menschen.', taler: 3, oft: 9, wo: 'saum' },
  { id: 'feder', name: 'Möwenfeder', text: 'Verloren beim Streit um ein Fischbrötchen.', taler: 3, oft: 8, wo: 'saum' },
  { id: 'glas', name: 'Seeglas', text: 'War einmal eine Flasche. Das Meer hat zwanzig Jahre daran geschliffen.', taler: 4, oft: 6, wo: 'saum' },
  { id: 'stern', name: 'Seestern', text: 'Ganz trocken und ganz vollständig.', taler: 4, oft: 6, wo: 'saum' },
  { id: 'stein', name: 'Hühnergott', text: 'Ein Stein mit Loch. Bringt Glück, sagt Wiebke. Sie hat elf davon und trotzdem Regen.', taler: 5, oft: 4, wo: 'saum' },
  { id: 'krebs', name: 'Krebspanzer', text: 'Der Besitzer ist ausgezogen.', taler: 4, oft: 4, wo: 'saum' },
  { id: 'bernstein', name: 'Bernstein', text: 'Leicht wie nichts und älter als alles. Jemand sitzt darin.', taler: 15, oft: 1.5, wo: 'saum' },
  { id: 'flasche', name: 'Flaschenpost', text: '„An alle: Hier ist es schön, aber das Essen ist kalt. Kommt nicht zu spät. Hein, 1974.“', taler: 12, oft: 1.5, wo: 'saum' },
  { id: 'wellhorn', name: 'Wellhornschnecke', text: 'Wer hineinhorcht, hört das Meer. Dreht man sich um, hört man es besser.', taler: 6, oft: 6, wo: 'watt' },
  { id: 'messer', name: 'Schwertmuschel', text: 'So lang wie ein Hufkratzer und fast so scharf.', taler: 5, oft: 7, wo: 'watt' },
  { id: 'donner', name: 'Donnerkeil', text: 'Ein versteinerter Tintenfisch. Onno nennt ihn den ersten Bleistift.', taler: 9, oft: 3, wo: 'watt' },
  { id: 'knopf', name: 'Kapitänsknopf', text: 'Messing, mit Anker. Irgendwo steht seit hundert Jahren eine Jacke offen.', taler: 14, oft: 1.5, wo: 'watt' },
];
const GUT_AM_SAUM = 7, GUT_IM_WATT = 3, STRANDLOHN = 150;
/** Nummer der letzten Flut. Jede bringt Neues und nimmt mit, was liegen blieb. */
const flutNr = (tag: number, min: number): number => Math.floor(tideUhr(tag, min));
/** Alles, was eine Flut hinterlassen hat, für alle Höfe gleich. */
function strandgutVon(flut: number): { nr: number; x: number; z: number; gut: Strandgut }[] {
  const zug = (nr: number, wo: Strandgut['wo']): Strandgut => { const l = STRANDGUT.filter(g => g.wo === wo), n = l.reduce((a, g) => a + g.oft, 0); let w = tagWurf(flut, 'gut' + nr, 1000) / 1000 * n; return l.find(g => (w -= g.oft) < 0) || l[0]; }, r = (nr: number, k: string) => tagWurf(flut, k + nr, 1000) / 1000;
  return Array.from({ length: GUT_AM_SAUM + GUT_IM_WATT }, (_, nr) => { const saum = nr < GUT_AM_SAUM; let u: number, q: number; if (saum) { u = 84 + (nr + .15 + r(nr, 'u') * .7) * (640 / GUT_AM_SAUM); if (Math.abs(u - 394) < 24) u += 40; q = -2.6 + 3.4 * r(nr, 'q'); } else { const a = (nr - GUT_AM_SAUM + .2 + r(nr, 'u') * .6) / GUT_IM_WATT; u = PLATE.u - 40 + 80 * a; q = nr === GUT_AM_SAUM + 1 ? PLATE.q + 2 + 7 * r(nr, 'q') : -46 - 14 * r(nr, 'q'); } const [x, z] = kOrt(u, q); return { nr, x, z, gut: zug(nr, saum ? 'saum' : 'watt') }; });
}
const strandNeu = (): NonNullable<Spielstand['strand']> => ({ da: {}, flut: 0, weg: [], turm: 0, fahrten: 0 });
/** Was für diesen Hof gerade noch daliegt. */
function strandgutHier(s: Spielstand): ReturnType<typeof strandgutVon> { const f = flutNr(s.tag, s.min), weg = s.strand?.flut === f ? s.strand.weg : []; return strandgutVon(f).filter(g => !weg.includes(g.nr)); }
const strandArten = (s: Spielstand): number => STRANDGUT.filter(g => s.strand?.da[g.id]).length;

// ---------------------------------------------------------------- Leute

interface Kuestenmensch { id: string; name: string; x: number; z: number; blick: number; sagt: string[] }
const KUESTENLEUTE: Kuestenmensch[] = [
  { id: 'wiebke', name: 'Wiebke', x: KU + 20.4, z: 13.4, blick: -.5, sagt: ['Moin. Pferd zählt als Beiboot.', 'Heute Schollen. Gestern auch.', 'Bei Ebbe liegt mein Kutter faul herum. Wie mein Mann.', 'Die Möwe da heißt Finanzamt.', 'Wer bei Flut rausreitet, kommt nass heim.'] },
  { id: 'schaffnerin', name: 'Frau Harms', x: KSTEIG[0] - 4.4, z: KSTEIG[1] + 1.1, blick: -1.2, sagt: ['Der letzte Zug fährt um halb neun.', 'Pferde bitte in den hinteren Wagen.', 'Wir warten auf niemanden. Außer auf Herrn Tamm.', 'Ihr Pferd hat aus dem Fenster geschaut. Das dürfen sie.'] },
  { id: 'fiete', name: 'Fiete', x: kOrt(138, 9)[0], z: kOrt(138, 9)[1], blick: 2.2, sagt: ['Mein Drachen war schon in Dänemark!', 'Darf das Pferd mal halten?', 'Ich darf bis zum Rettungsturm. Alleine.', 'Der Wind ist heute genau richtig!'] },
  { id: 'onno', name: 'Onno', x: TURM_ORT[0] - 4.2, z: TURM_ORT[1] - 2.6, blick: 2.6, sagt: ['Hundertsechzig Stufen. Oben gibt es Aussicht, unten Tee.', 'Ein Pferd war noch nie bei mir. Doch, einmal. Das war ein Esel.', 'Wenn die Robben gähnen, dreht der Wind.', 'Ich mache nachts das Licht an. Einer muss ja.'] },
];

Object.assign(BEFEHLE, {
  /** Einsteigen, hin oder her. Bis der nächste Zug fährt, vergeht die Zeit wie auf dem Hof. */
  bahn: (s, wohin: string) => {
    const p = s.ritt && pferd(s, s.ritt.p), her = wohin === 'her'; if (!s.ritt || !p) return { f: 'Nur vom Sattel aus' }; if (her !== (s.ritt.wo === 'kueste')) return { f: her ? 'Du bist im Tal' : 'Du bist schon am Meer' };
    const ab = naechsterZug(s.min, her); if (ab === null && !her) return { f: `Heute fährt kein Zug mehr ans Meer. Der nächste geht morgen um ${zugZeit(BAHN_HIN[0])} Uhr.` }; if (!her && s.taler < BAHN_PREIS) return { f: `Die Fahrkarte kostet ${BAHN_PREIS} Taler` };
    if (!her) { geld(s, -BAHN_PREIS); const k = s.strand ||= strandNeu(); k.fahrten++; zaehl(s, 'kueste'); s.ritt.wo = 'kueste'; } else delete s.ritt.wo; vergeht(s, Math.max(0, (ab ?? s.min) - s.min) + BAHN_DAUER); return { t: her ? 'Zurück im Tal.' : s.strand!.fahrten === 1 ? `${p.name} riecht zum ersten Mal das Meer.` : '' };
  },
  strandgut: (s, nr: number) => {
    if (s.ritt?.wo !== 'kueste') return { f: 'Nur am Strand' }; const g = strandgutHier(s).find(q => q.nr === nr); if (!g) return { f: 'Hier liegt nichts mehr' }; const k = s.strand ||= strandNeu(), f = flutNr(s.tag, s.min); if (k.flut !== f) { k.flut = f; k.weg = []; }
    k.weg = [...k.weg, nr]; const neu = !k.da[g.gut.id]; k.da[g.gut.id] = (k.da[g.gut.id] || 0) + 1; geld(s, g.gut.taler); zaehl(s, 'strandgut'); const voll = !k.voll && strandArten(s) === STRANDGUT.length; if (voll) { k.voll = true; geld(s, STRANDLOHN); ruf(s, 15); }
    return { t: neu ? '' : `${g.gut.name}: ${g.gut.taler} Taler.`, w: { gut: g.gut.id, neu, voll } };
  },
  leuchtturm: s => { if (s.ritt?.wo !== 'kueste') return { f: 'Nur an der Küste' }; const k = s.strand ||= strandNeu(), neu = !k.turm; k.turm++; zaehl(s, 'leuchtturm'); if (neu) { geld(s, 40); ruf(s, 10); } return { t: neu ? 'Onno schenkt dir eine Tasse Tee ein und deinem Pferd einen Eimer Wasser. Dazu 40 Taler, weil du die Post mitgebracht hast.' : '', w: { neu } }; },
} as typeof BEFEHLE);
const zugZeit = (min: number) => `${Math.floor(min / 60)}.${String(Math.round(min % 60)).padStart(2, '0')}`;

/** Unlesbares fliegt heraus, der Rest bleibt. */
function kuesteLaden(s: Spielstand): Spielstand {
  const zahl = (n: unknown) => typeof n === 'number' && isFinite(n) && n >= 0; if (s.ritt && 'wo' in s.ritt && s.ritt.wo !== 'kueste') delete s.ritt.wo; if (!('strand' in s)) return s; const k = s.strand as NonNullable<Spielstand['strand']>;
  if (!k || typeof k !== 'object' || Array.isArray(k)) { delete s.strand; return s; } const da: Record<string, number> = {}; for (const g of STRANDGUT) { const n = k.da && (k.da as Record<string, number>)[g.id]; if (zahl(n) && n > 0) da[g.id] = Math.floor(n); }
  s.strand = { da, flut: zahl(k.flut) ? k.flut : 0, weg: Array.isArray(k.weg) ? k.weg.filter(zahl).slice(0, 12) : [], turm: zahl(k.turm) ? Math.floor(k.turm) : 0, fahrten: zahl(k.fahrten) ? Math.floor(k.fahrten) : 0, ...(k.voll === true ? { voll: true } : {}) }; return s;
}
