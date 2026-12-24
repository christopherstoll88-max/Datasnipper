// Spiellogik ohne Grafik und ohne DOM. Alle Regeln und Zahlen der Phase 1 stehen hier.

type Bed = 'futter' | 'wasser' | 'sauber' | 'bewegung' | 'laune' | 'gesund';
type Wert = 'ausdauer' | 'tempo' | 'springen' | 'rittig' | 'gehorsam';
type Bauart = 'haus' | 'stall' | 'koppel' | 'wiese' | 'heuboden' | 'sattel' | 'mist' | 'wasser'
  | 'baum' | 'bank' | 'blumen' | 'laterne' | 'halle';

interface Pferd {
  id: string; name: string; rasse: string; alter: number; art: 'Stute' | 'Wallach';
  fell: string; maehne: string; blesse: boolean; socken: boolean; groesse: number; charakter: string;
  bed: Record<Bed, number>; bindung: number; hufe: number;
  wert: Record<Wert, number>; anlage: Record<Wert, number>;
  ort: 'stall' | 'koppel'; halfter: string;
}
interface Bau { id: string; art: Bauart; x: number; y: number; w: number; h: number; ok: boolean; arbeit: number; mist: number; reif: number }
interface Gast { id: string; name: string; art: 'schule' | 'pony'; lohn: number }
interface Auftrag { id: string; art: 'ausreiten' | 'fohlen' | 'heu'; von: string; text: string; lohn: number }
interface Spielstand {
  v: 1; tag: number; min: number; taler: number; gold: number; heu: number; ansehen: number; stufe: 1 | 2;
  name: string; haar: string; haut: string; jacke: string; hat: string[];
  pferde: Pferd[]; bauten: Bau[]; gaeste: Gast[]; auftraege: Auftrag[]; markt: Pferd[];
  bestellt: string[]; wetter: 'sonne' | 'wolken' | 'regen';
  tut: number; stat: Record<string, number>; gesehen: string[]; sperre: boolean; nr: number;
  heute: { ein: number; aus: number; ansehen: number; goldritt: boolean };
}

const RASTER = 16, WEG_Y = 14, ZIEL = 100, HALLE_PREIS = 1200;
const TAGE = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
const BED_NAME: Record<Bed, string> = { futter: 'Futter', wasser: 'Wasser', sauber: 'Sauberkeit', bewegung: 'Bewegung', laune: 'Laune', gesund: 'Gesundheit' };
const WERT_NAME: Record<Wert, string> = { gehorsam: 'Gehorsam', rittig: 'Rittigkeit', ausdauer: 'Ausdauer', tempo: 'Schnelligkeit', springen: 'Springvermögen' };
const BEDS = Object.keys(BED_NAME) as Bed[], WERTE = Object.keys(WERT_NAME) as Wert[];

interface BauInfo { name: string; w: number; h: number; preis: number; info: string; deko?: boolean; max?: number }
const BAUTEN: Record<Bauart, BauInfo> = {
  haus: { name: 'Bauernhaus', w: 3, h: 2, preis: 0, info: 'Das Haus der Großtante.' },
  stall: { name: 'Stall', w: 3, h: 2, preis: 320, info: 'Zwei weitere Boxen.', max: 2 },
  koppel: { name: 'Koppel', w: 4, h: 3, preis: 140, info: 'Weide für zwei weitere Pferde.' },
  wiese: { name: 'Heuwiese', w: 3, h: 3, preis: 110, info: 'Alle drei Tage 8 Ballen Heu.' },
  heuboden: { name: 'Heuboden', w: 2, h: 2, preis: 160, info: 'Platz für 40 statt 16 Ballen, 2 Ballen mehr je Mahd.', max: 1 },
  sattel: { name: 'Sattelkammer', w: 2, h: 1, preis: 180, info: 'Training wirkt um ein Viertel besser, Reitstunden bringen 5 Taler mehr.', max: 1 },
  mist: { name: 'Misthaufen', w: 1, h: 1, preis: 40, info: 'Misten geht fast doppelt so schnell.', max: 1 },
  wasser: { name: 'Wasserstelle', w: 1, h: 1, preis: 90, info: 'Pferde auf der Koppel trinken selbst.', max: 1 },
  baum: { name: 'Apfelbaum', w: 1, h: 1, preis: 35, info: 'Schatten für den Hof.', deko: true },
  bank: { name: 'Bank', w: 1, h: 1, preis: 25, info: 'Hier warten die Eltern.', deko: true },
  blumen: { name: 'Blumenkasten', w: 1, h: 1, preis: 15, info: 'Geranien, was sonst.', deko: true },
  laterne: { name: 'Laterne', w: 1, h: 1, preis: 30, info: 'Leuchtet am Abend.', deko: true },
  halle: { name: 'Reithalle', w: 5, h: 3, preis: HALLE_PREIS, info: 'Macht aus dem Bauernhof einen Reiterhof.', max: 1 },
};

let zufall: () => number = Math.random;
const klemm = (v: number, a = 0, b = 100) => Math.max(a, Math.min(b, v));
const waehle = <T,>(a: T[]): T => a[Math.floor(zufall() * a.length)];
const bed = (f: number, w: number, s: number, b: number, l: number, g: number): Record<Bed, number> =>
  ({ futter: f, wasser: w, sauber: s, bewegung: b, laune: l, gesund: g });
const werte = (g: number, r: number, a: number, t: number, s: number): Record<Wert, number> =>
  ({ gehorsam: g, rittig: r, ausdauer: a, tempo: t, springen: s });

function neuesSpiel(name: string, haar: string, haut: string): Spielstand {
  const bau = (id: string, art: Bauart, x: number, y: number, ok = true, w = BAUTEN[art].w, h = BAUTEN[art].h): Bau =>
    ({ id, art, x, y, w, h, ok, arbeit: 0, mist: 0, reif: 0 });
  const stall = bau('b1', 'stall', 6, 4, false, 4, 2); stall.mist = 70;
  const wiese = bau('b3', 'wiese', 12, 3); wiese.reif = 3;
  return {
    v: 1, tag: 1, min: 420, taler: 250, gold: 0, heu: 8, ansehen: 0, stufe: 1,
    name: name || 'Marie', haar, haut, jacke: '#2f6fb0', hat: ['#2f6fb0', '#c0392b'],
    pferde: [
      { id: 'p1', name: 'Rosalie', rasse: 'Freizeitpferd', alter: 21, art: 'Stute', fell: '#a9562b', maehne: '#c98a4b', blesse: true, socken: true, groesse: 1, charakter: 'verschmust',
        bed: bed(38, 45, 30, 40, 48, 78), bindung: 25, hufe: 55, wert: werte(62, 50, 35, 22, 20), anlage: werte(90, 75, 50, 40, 40), ort: 'stall', halfter: '#c0392b' },
      { id: 'p2', name: 'Moritz', rasse: 'Freizeitpferd', alter: 4, art: 'Wallach', fell: '#4a3126', maehne: '#1d1512', blesse: false, socken: true, groesse: 1.05, charakter: 'stur',
        bed: bed(42, 45, 34, 25, 40, 88), bindung: 8, hufe: 60, wert: werte(10, 12, 30, 40, 30), anlage: werte(80, 85, 85, 90, 88), ort: 'stall', halfter: '#c0392b' },
    ],
    bauten: [bau('b0', 'haus', 1, 8, true), stall, bau('b2', 'koppel', 8, 8, false, 5, 4), wiese, bau('b4', 'baum', 5, 8), bau('b5', 'baum', 14, 11)],
    gaeste: [], auftraege: [], markt: [], bestellt: [], wetter: 'sonne', tut: 0,
    stat: {}, gesehen: [], sperre: false, nr: 10, heute: { ein: 0, aus: 0, ansehen: 0, goldritt: false },
  };
}

const wochentag = (s: Spielstand) => (s.tag - 1) % 7;
const uhr = (s: Spielstand) => `${String(Math.floor(s.min / 60)).padStart(2, '0')}:${String(Math.floor(s.min % 60)).padStart(2, '0')}`;
const pferd = (s: Spielstand, id: string) => s.pferde.find(p => p.id === id);
const fertig = (s: Spielstand, art: Bauart) => s.bauten.some(b => b.art === art && b.ok && !b.arbeit);
const zufrieden = (p: Pferd) => BEDS.reduce((a, b) => a + p.bed[b], 0) / BEDS.length;
const boxen = (s: Spielstand) => s.bauten.reduce((a, b) => a + (b.art === 'stall' && !(b.arbeit && b.ok) ? (b.w === 4 ? (b.ok ? 3 : 2) : 2) : 0), 0);
const weide = (s: Spielstand) => s.bauten.reduce((a, b) => a + (b.art === 'koppel' && b.ok && !b.arbeit ? (b.w === 5 ? 3 : 2) : 0), 0);
const heuMax = (s: Spielstand) => fertig(s, 'heuboden') ? 40 : 16;
const dekoWert = (s: Spielstand) => Math.min(6, s.bauten.filter(b => BAUTEN[b.art].deko).length);

function geld(s: Spielstand, n: number) {
  s.taler += n; if (n > 0) s.heute.ein += n; else s.heute.aus -= n;
}
function ruf(s: Spielstand, n: number) {
  const v = s.ansehen; s.ansehen = klemm(v + n, 0, s.stufe === 1 ? ZIEL : 999); s.heute.ansehen += s.ansehen - v;
}
const zaehl = (s: Spielstand, k: string) => { s.stat[k] = (s.stat[k] || 0) + 1; };

/** Lässt Spielzeit vergehen. Der Tag endet um 22 Uhr; danach steht die Uhr, bis geschlafen wird. */
function vergeht(s: Spielstand, minuten: number) {
  const m = Math.min(minuten, 1320 - s.min); if (m <= 0) return;
  const vor = s.min; s.min += m;
  const traenke = fertig(s, 'wasser'), regen = s.wetter === 'regen', d = dekoWert(s);
  const mist = s.bauten.find(b => b.art === 'stall')?.mist || 0;
  for (const p of s.pferde) {
    const b = p.bed, k = p.ort === 'koppel';
    b.futter = klemm(b.futter + m * (k ? 0.012 : -0.065));
    b.wasser = klemm(b.wasser + m * (k && traenke ? 0.3 : -0.075));
    b.sauber = klemm(b.sauber - m * (k ? (regen ? 0.07 : 0.03) : 0.012 + mist * 0.0004));
    if (k ? b.bewegung < 75 : true) b.bewegung = klemm(b.bewegung + m * (k ? 0.08 : -0.045));
    const ziel = (b.futter + b.wasser + b.sauber + b.bewegung) / 4 + p.bindung * 0.1 + d - (k ? 0 : mist * 0.08);
    b.laune = klemm(b.laune + klemm(ziel - b.laune, -1, 1) * 0.04 * m);
    const not = Math.min(b.futter, b.wasser, b.sauber + 10, p.hufe + 10);
    b.gesund = klemm(b.gesund + m * (not < 15 ? -0.03 : not > 40 ? 0.012 : 0), 10);
  }
  for (const b of s.bauten) if (b.art === 'stall') b.mist = klemm(b.mist + m * 0.012 * s.pferde.filter(p => p.ort === 'stall').length);
  if (vor < 840 && s.min >= 840) gaesteKommen(s);
}

const KINDER = ['Lena', 'Mia', 'Emma', 'Jonas', 'Clara', 'Ida', 'Paul', 'Frieda', 'Leni', 'Ben', 'Hanna', 'Greta'];
function gaesteKommen(s: Spielstand) {
  if (s.tut < TUT_ENDE) return;
  const wo = wochentag(s) >= 5;
  let n = wo ? 3 : 1 + (s.ansehen > 30 ? 1 : 0) + (s.ansehen > 65 ? 1 : 0);
  if (s.wetter === 'regen') n = Math.max(1, n - 1);
  const namen = [...KINDER].sort(() => zufall() - 0.5);
  s.gaeste = Array.from({ length: n }, (_, i) => ({ id: 'g' + s.nr++, name: namen[i], art: wo ? 'pony' as const : 'schule' as const, lohn: wo ? 26 : 30 + Math.round(s.ansehen / 8) }));
}

const NACHBARN = ['Frau Petersen', 'Bauer Hinrichs', 'Familie Lorenz', 'Herr Tamm', 'Frau Okafor'];
function neuerAuftrag(s: Spielstand) {
  const art = waehle(['ausreiten', 'fohlen', 'heu'] as const), von = waehle(NACHBARN);
  const text = { ausreiten: 'Unser Pferd braucht Bewegung. Wer reitet es aus?', fohlen: 'Unser Fohlen soll zwei Stunden nicht allein sein.', heu: 'Uns fehlen 5 Ballen Heu.' }[art];
  s.auftraege.push({ id: 'a' + s.nr++, art, von, text, lohn: { ausreiten: 45, fohlen: 50, heu: 55 }[art] + Math.floor(zufall() * 4) * 5 });
}

const MARKTPFERDE: [string, string, 'Stute' | 'Wallach', string, string, number, string][] = [
  ['Flocke', 'Haflinger', 'Stute', '#c98a45', '#f2e3c2', 0.92, 'verspielt'],
  ['Sturmwind', 'Freizeitpferd', 'Wallach', '#b9bcc2', '#7d828c', 1.03, 'mutig'],
  ['Krümel', 'Shetlandpony', 'Wallach', '#3b2b24', '#6b5140', 0.72, 'stur'],
  ['Luna', 'Welsh-Pony', 'Stute', '#e9e4da', '#cfc7b8', 0.85, 'schreckhaft'],
  ['Kastanie', 'Freizeitpferd', 'Stute', '#7d3f22', '#2a1a14', 1, 'verschmust'],
  ['Fjell', 'Fjordpferd', 'Wallach', '#d8bd8a', '#4d4338', 0.9, 'mutig'],
];
function marktTag(s: Spielstand) {
  const frei = MARKTPFERDE.filter(m => !s.pferde.some(p => p.name === m[0])).sort(() => zufall() - 0.5).slice(0, 3);
  s.markt = frei.map(m => {
    const r = (a: number, b: number) => Math.round(a + zufall() * (b - a));
    return { id: 'p' + s.nr++, name: m[0], rasse: m[1], alter: r(5, 13), art: m[2], fell: m[3], maehne: m[4], blesse: zufall() > 0.5, socken: zufall() > 0.5, groesse: m[5], charakter: m[6],
      bed: bed(70, 70, 60, 55, 60, 90), bindung: 5, hufe: r(50, 90), wert: werte(r(35, 60), r(30, 50), r(25, 50), r(25, 50), r(20, 50)),
      anlage: werte(r(65, 95), r(60, 95), r(60, 95), r(55, 95), r(55, 95)), ort: 'stall' as const, halfter: '#c0392b' };
  });
}
const marktPreis = (p: Pferd) => Math.round((260 + WERTE.reduce((a, w) => a + p.wert[w] * 0.6 + p.anlage[w] * 0.3, 0)) / 10) * 10;

// ---------------------------------------------------------------- Handlungen

type Handlung = 'futter' | 'wasser' | 'putzen' | 'fuehren' | 'ausritt' | 'boden' | 'misten' | 'maehen' | 'zaun'
  | 'stunde' | 'auftrag';
const HANDLUNG: Record<Handlung, { name: string; min: number }> = {
  futter: { name: 'Füttern', min: 10 }, wasser: { name: 'Tränken', min: 5 }, putzen: { name: 'Putzen', min: 20 },
  fuehren: { name: 'Führen', min: 5 }, ausritt: { name: 'Ausreiten', min: 60 }, boden: { name: 'Bodenarbeit', min: 40 },
  misten: { name: 'Misten', min: 30 }, maehen: { name: 'Heu machen', min: 60 }, zaun: { name: 'Zaun reparieren', min: 60 },
  stunde: { name: 'Reitstunde', min: 45 }, auftrag: { name: 'Auftrag', min: 60 },
};
const ZAUN_PREIS = 60, STALL_PREIS = 150;

function dauer(s: Spielstand, h: Handlung, id: string): number {
  if (h === 'misten' && fertig(s, 'mist')) return 15;
  if (h === 'auftrag') return { ausreiten: 60, fohlen: 120, heu: 20 }[s.auftraege.find(a => a.id === id)?.art || 'heu'];
  return HANDLUNG[h].min;
}

/** Sagt, warum etwas gerade nicht geht, oder null, wenn es geht. */
function hindernis(s: Spielstand, h: Handlung, id: string, id2 = ''): string | null {
  if (s.min + dauer(s, h, id) > 1320) return 'Heute zu spät';
  const p = pferd(s, h === 'stunde' ? id2 : id), b = s.bauten.find(x => x.id === id);
  const reitbar = (q: Pferd) => q.bed.gesund < 35 ? 'Krank' : q.hufe < 12 ? 'Hufschmied nötig' : q.bed.futter < 15 ? 'Zu hungrig' : q.bed.bewegung > 96 ? 'Müde' : null;
  switch (h) {
    case 'futter': return !p ? 'Kein Pferd' : s.heu < 1 ? 'Kein Heu' : p.bed.futter > 88 ? 'Satt' : null;
    case 'wasser': return !p ? 'Kein Pferd' : p.bed.wasser > 88 ? 'Kein Durst' : null;
    case 'putzen': return !p ? 'Kein Pferd' : p.bed.sauber > 92 ? 'Blitzblank' : null;
    case 'fuehren': return !p ? 'Kein Pferd' : p.ort === 'koppel' ? null : !weide(s) ? 'Zaun kaputt' : s.pferde.filter(q => q.ort === 'koppel').length >= weide(s) ? 'Koppel voll' : null;
    case 'ausritt': return !p ? 'Kein Pferd' : reitbar(p) || (p.wert.gehorsam < 25 ? 'Erst Bodenarbeit' : null);
    case 'boden': return !p ? 'Kein Pferd' : p.bed.gesund < 35 ? 'Krank' : p.bed.bewegung > 96 ? 'Müde' : p.wert.gehorsam >= p.anlage.gehorsam ? 'Ausgelernt' : null;
    case 'misten': return !b || b.art !== 'stall' ? 'Kein Stall' : b.mist < 8 ? 'Sauber' : null;
    case 'maehen': return !b || b.art !== 'wiese' || b.arbeit ? 'Keine Wiese' : b.reif < 3 ? 'Wächst noch' : s.wetter === 'regen' ? 'Zu nass' : s.heu >= heuMax(s) ? 'Kein Platz' : null;
    case 'zaun': return !b || b.art !== 'koppel' || b.ok ? 'Zaun steht' : s.taler < ZAUN_PREIS ? 'Zu wenig Taler' : null;
    case 'stunde': return !s.gaeste.some(g => g.id === id) ? 'Schon weg' : !p ? 'Kein Pferd' : reitbar(p) || (p.wert.gehorsam < 40 ? 'Zu unerzogen' : p.bed.laune < 40 ? 'Schlechte Laune' : p.bed.sauber < 30 ? 'Zu schmutzig' : null);
    case 'auftrag': { const a = s.auftraege.find(x => x.id === id); return !a ? 'Erledigt' : a.art === 'heu' && s.heu < 5 ? '5 Ballen nötig' : null; }
  }
}

/** Führt eine Handlung aus. guete (0 bis 1) kommt aus dem Minispiel. Liefert den Satz für die Meldung. */
function handle(s: Spielstand, h: Handlung, id: string, guete = 0.6, id2 = ''): string {
  const grund = hindernis(s, h, id, id2); if (grund) return grund;
  const zeit = dauer(s, h, id), p = pferd(s, h === 'stunde' ? id2 : id)!, b = s.bauten.find(x => x.id === id)!;
  const lern = (w: Wert, n: number) => { p.wert[w] = Math.min(p.anlage[w], p.wert[w] + n * (fertig(s, 'sattel') ? 1.25 : 1)); };
  const plus = (k: Bed, n: number) => { p.bed[k] = klemm(p.bed[k] + n); };
  const bind = (n: number) => { p.bindung = klemm(p.bindung + n * (p.charakter === 'verschmust' ? 1.3 : p.charakter === 'stur' ? 0.8 : 1)); };
  let t = '';
  vergeht(s, zeit); zaehl(s, h);
  switch (h) {
    case 'futter': s.heu--; plus('futter', 45); plus('laune', 3); bind(0.6); t = `${p.name} frisst.`; break;
    case 'wasser': plus('wasser', 70); bind(0.3); t = `${p.name} trinkt.`; break;
    case 'putzen': plus('sauber', 45 + 35 * guete); plus('laune', 4 + 6 * guete); bind(1.5 + 1.5 * guete); t = `${p.name} glänzt.`; break;
    case 'fuehren': p.ort = p.ort === 'stall' ? 'koppel' : 'stall'; if (p.ort === 'koppel') plus('laune', 6); t = p.ort === 'koppel' ? `${p.name} ist auf der Koppel.` : `${p.name} steht in der Box.`; break;
    case 'ausritt':
      plus('bewegung', 45); plus('laune', 8 + 12 * guete); plus('sauber', -10); plus('futter', -8); plus('wasser', -12); bind(2 + 3 * guete);
      lern('ausdauer', 2 + guete); lern('tempo', 1.5); lern('springen', 1 + 2 * guete); lern('rittig', 2); p.hufe = klemm(p.hufe - 3);
      t = `Ausritt mit ${p.name}: ${Math.round(guete * 100)} %.`;
      if (guete > 0.95 && !s.heute.goldritt) { s.heute.goldritt = true; s.gold++; t += ' Goldhufeisen gefunden!'; }
      break;
    case 'boden': plus('bewegung', 18); plus('laune', p.charakter === 'stur' ? 1 : 4); bind(1 + 2 * guete); lern('gehorsam', 5 + 6 * guete); lern('rittig', 2 + 2 * guete); t = `${p.name} hat dazugelernt.`; break;
    case 'misten': b.mist = 0; t = 'Der Stall ist ausgemistet.'; break;
    case 'maehen': { const n = Math.min(heuMax(s) - s.heu, fertig(s, 'heuboden') ? 10 : 8); s.heu += n; b.reif = 0; t = `${n} Ballen Heu eingebracht.`; break; }
    case 'zaun': geld(s, -ZAUN_PREIS); b.ok = true; ruf(s, 6); t = 'Der Zaun steht wieder.'; break;
    case 'stunde': {
      const g = s.gaeste.find(x => x.id === id)!; s.gaeste = s.gaeste.filter(x => x !== g);
      const lohn = Math.round(g.lohn * (0.7 + 0.5 * (p.bed.laune + p.wert.gehorsam) / 200)) + (fertig(s, 'sattel') ? 5 : 0);
      geld(s, lohn); ruf(s, p.bed.laune > 65 ? 2 : 1); plus('bewegung', 20); plus('laune', -4); plus('sauber', -5); plus('futter', -4); p.hufe = klemm(p.hufe - 1.5);
      lern('gehorsam', 0.5); t = `${g.name} strahlt. ${lohn} Taler.`; break;
    }
    case 'auftrag': {
      const a = s.auftraege.find(x => x.id === id)!; s.auftraege = s.auftraege.filter(x => x !== a);
      if (a.art === 'heu') s.heu -= 5;
      const lohn = a.art === 'ausreiten' ? Math.round(a.lohn * (0.7 + 0.5 * guete)) : a.lohn;
      geld(s, lohn); ruf(s, 2); t = `${a.von} dankt mit ${lohn} Talern.`; break;
    }
  }
  return t;
}

// ---------------------------------------------------------------- Bauen und Handel

const belegt = (b: Bau, x: number, y: number, w: number, h: number) => x < b.x + b.w && x + w > b.x && y < b.y + b.h && y + h > b.y;
function passt(s: Spielstand, x: number, y: number, w: number, h: number, ohne = '') {
  return x >= 0 && y >= 0 && x + w <= RASTER && y + h <= WEG_Y && !s.bauten.some(b => b.id !== ohne && belegt(b, x, y, w, h));
}
function bauHindernis(s: Spielstand, art: Bauart): string | null {
  const i = BAUTEN[art];
  if (i.max && s.bauten.filter(b => b.art === art).length >= i.max) return 'Schon gebaut';
  if (art === 'halle' && ziele(s).some(z => !z.ok && z.k !== 'taler')) return 'Ziele noch offen';
  return s.taler < i.preis ? 'Zu wenig Taler' : null;
}
function baue(s: Spielstand, art: Bauart, x: number, y: number): string | null {
  const i = BAUTEN[art], g = bauHindernis(s, art) || (passt(s, x, y, i.w, i.h) ? null : 'Kein Platz');
  if (g) return g;
  geld(s, -i.preis);
  s.bauten.push({ id: 'b' + s.nr++, art, x, y, w: i.w, h: i.h, ok: true, arbeit: i.deko ? 0 : 1, mist: 0, reif: 0 });
  ruf(s, i.deko ? 1 : 3); return null;
}
function abrissHindernis(s: Spielstand, b: Bau): string | null {
  if (b.art === 'haus' || b.art === 'halle') return 'Bleibt stehen';
  if (b.art === 'stall' && (b.w === 4 || boxen(s) - 2 < s.pferde.length && !b.arbeit)) return 'Boxen werden gebraucht';
  if (b.art === 'koppel' && (b.w === 5 || s.pferde.some(p => p.ort === 'koppel'))) return b.w === 5 ? 'Bleibt stehen' : 'Pferde stehen darauf';
  return null;
}
function reissAb(s: Spielstand, b: Bau): string | null {
  const g = abrissHindernis(s, b); if (g) return g;
  s.bauten = s.bauten.filter(x => x !== b); geld(s, Math.floor(BAUTEN[b.art].preis / 2)); ruf(s, BAUTEN[b.art].deko ? -1 : -3); return null;
}
function stallReparieren(s: Spielstand, b: Bau): string | null {
  if (b.ok || b.arbeit) return 'Läuft schon'; if (s.taler < STALL_PREIS) return 'Zu wenig Taler';
  geld(s, -STALL_PREIS); b.arbeit = 1; return null;
}
function bauFertig(s: Spielstand, b: Bau) {
  b.arbeit = 0; if (!b.ok) { b.ok = true; ruf(s, 8); }
  if (b.art === 'halle') s.stufe = 2;
}
function kaufPferd(s: Spielstand, id: string): string | null {
  const p = s.markt.find(x => x.id === id); if (!p) return 'Verkauft';
  if (s.pferde.length >= boxen(s)) return 'Keine Box frei'; if (s.taler < marktPreis(p)) return 'Zu wenig Taler';
  geld(s, -marktPreis(p)); s.markt = s.markt.filter(x => x !== p); s.pferde.push(p); ruf(s, 4); return null;
}
const HEU_KAUF = 6, HEU_VERKAUF = 4, SCHMIED = 45, TIERARZT = 70;

// ---------------------------------------------------------------- Ziele, Einführung, Geschichte

function ziele(s: Spielstand): { k: string; text: string; ok: boolean; stand?: string }[] {
  const zf = Math.min(...s.pferde.map(zufrieden));
  return [
    { k: 'stall', text: 'Stall instand gesetzt', ok: s.bauten.some(b => b.art === 'stall' && b.w === 4 && b.ok) },
    { k: 'koppel', text: 'Koppel eingezäunt', ok: s.bauten.some(b => b.art === 'koppel' && b.ok) },
    { k: 'pferde', text: 'Alle Pferde zufrieden (ab 65)', ok: zf >= 65, stand: String(Math.floor(zf)) },
    { k: 'ansehen', text: `Ansehen ${ZIEL}`, ok: s.ansehen >= ZIEL || s.stufe > 1, stand: String(Math.floor(s.ansehen)) },
    { k: 'taler', text: `${HALLE_PREIS} Taler für die Reithalle`, ok: s.taler >= HALLE_PREIS || s.bauten.some(b => b.art === 'halle'), stand: String(Math.floor(s.taler)) },
  ];
}

const TUTORIAL: { k: Handlung; text: string; wo: string }[] = [
  { k: 'futter', text: 'Da bist du ja! Ich bin Frau Petersen von nebenan. Die beiden haben Hunger. Tipp auf ein Pferd und gib ihm Heu.', wo: 'p1' },
  { k: 'misten', text: 'Puh, hier hat lange keiner gemistet. Tipp auf den Stall und nimm die Gabel.', wo: 'b1' },
  { k: 'putzen', text: 'Nun das Fell. Rosalie liebt es, geputzt zu werden. Rubbel die Flecken weg.', wo: 'p1' },
  { k: 'zaun', text: 'Der Zaun an der Koppel ist morsch. Bretter kosten 60 Taler, dann können die Pferde endlich raus.', wo: 'b2' },
  { k: 'ausritt', text: 'Und jetzt das Schönste: Reite mit Rosalie aus. Moritz braucht vorher noch Bodenarbeit.', wo: 'p1' },
];
const TUT_ENDE = TUTORIAL.length;
function tutorialWeiter(s: Spielstand): boolean {
  const vor = s.tut;
  while (s.tut < TUT_ENDE && s.stat[TUTORIAL[s.tut].k]) s.tut++;
  if (s.tut === TUT_ENDE && vor < TUT_ENDE) { geld(s, 50); s.gold++; neuerAuftrag(s); return true; }
  return false;
}

interface Szene { id: string; wer: 'tante' | 'nachbarin' | 'rabenau'; titel: string; text: string; antworten: string[] }
const SZENEN: (Szene & { wann: (s: Spielstand) => boolean })[] = [
  { id: 'r1', wer: 'rabenau', wann: s => s.tag >= 3, titel: 'Besuch vom Nachbardorf', antworten: ['Der Hof ist unverkäuflich', 'Ich denke nicht mal darüber nach'],
    text: 'Ein dunkler Wagen hält am Tor. „Von Rabenau, mir gehört das Land ringsum. Ein junger Mensch, zwei Pferde, ein kaputtes Dach. Ich biete 5.000 Taler für alles, das Schloss inklusive. Ein großzügiges Angebot.“' },
  { id: 'n1', wer: 'nachbarin', wann: s => s.tag >= 5, titel: 'Frau Petersen erzählt', antworten: ['Was ist dort oben passiert?'],
    text: '„Schau mal zum Hügel. Als ich klein war, brannte im Schloss abends in jedem Fenster Licht. Deine Großtante hat dort reiten gelernt. Sie hat immer gesagt: Erst der Hof, dann die Halle, dann das Schloss.“' },
  { id: 'r2', wer: 'rabenau', wann: s => s.ansehen >= 50, titel: 'Von Rabenau kommt wieder', antworten: ['Dann viel Spaß beim Zuschauen', 'Nein. Und schönen Tag noch'],
    text: '„Man redet im Dorf über den Hof. Rührend. 8.000 Taler, mein letztes Wort. Eine Reithalle bekommt hier ohnehin niemand hoch.“ Moritz schnappt nach seinem Hut.' },
  { id: 'n2', wer: 'nachbarin', wann: s => s.ansehen >= 80, titel: 'Fast geschafft', antworten: ['Ich bin bereit'],
    text: '„Die Kinder im Dorf fragen schon, wann es im Winter weitergeht. Mit einer Halle wärst du ein richtiger Reiterhof. Deine Großtante wäre stolz.“' },
];
const naechsteSzene = (s: Spielstand) => s.tut < TUT_ENDE ? undefined : SZENEN.find(z => !s.gesehen.includes(z.id) && z.wann(s));

interface Bericht { tag: number; ein: number; aus: number; ansehen: number; zeilen: string[]; halle: boolean }
/** Nacht: Baustellen werden fertig, Bestellte kommen, ein neuer Tag beginnt um 6 Uhr. */
function schlafen(s: Spielstand): Bericht {
  const z: string[] = [];
  const mittel = s.pferde.reduce((a, p) => a + zufrieden(p), 0) / s.pferde.length;
  if (s.tut >= TUT_ENDE) {
    const r = mittel >= 75 ? 4 : mittel >= 60 ? 2 : mittel >= 40 ? 0 : -3;
    ruf(s, r + (r > 0 ? dekoWert(s) / 3 : 0));
    z.push(r > 2 ? 'Die Pferde sind rundum zufrieden.' : r > 0 ? 'Den Pferden geht es gut.' : r === 0 ? 'Die Pferde hätten mehr Pflege verdient.' : 'Die Pferde wurden vernachlässigt. Das spricht sich herum.');
  }
  const ber = { tag: s.tag, ein: s.heute.ein, aus: s.heute.aus, ansehen: Math.round(s.heute.ansehen), zeilen: z, halle: false };
  for (const b of s.bauten) {
    if (b.arbeit) { const neu = b.ok; bauFertig(s, b); z.push(neu ? `${BAUTEN[b.art].name} ist fertig gebaut.` : 'Das Stalldach ist dicht. Jetzt gibt es drei Boxen.'); if (b.art === 'halle') ber.halle = true; }
    if (b.art === 'wiese') { b.reif = Math.min(3, b.reif + 1); if (b.reif === 3) z.push('Die Heuwiese ist reif.'); }
    if (b.art === 'stall') b.mist = klemm(b.mist + 9 * s.pferde.filter(p => p.ort === 'stall').length);
  }
  for (const p of s.pferde) {
    const k = p.ort === 'koppel';
    p.bed.futter = klemm(p.bed.futter - (k ? 8 : 18)); p.bed.wasser = klemm(p.bed.wasser - 15); p.bed.sauber = klemm(p.bed.sauber - (k ? 14 : 6));
    p.bed.bewegung = klemm(p.bed.bewegung - 16); p.hufe = klemm(p.hufe - 1.5);
    if (Math.min(p.bed.futter, p.bed.wasser) < 10) p.bindung = klemm(p.bindung - 2);
  }
  if (s.bestellt.includes('schmied')) { s.pferde.forEach(p => { p.hufe = 100; }); z.push('Der Hufschmied war da. Alle Hufe sind gemacht.'); }
  if (s.bestellt.includes('arzt')) { s.pferde.forEach(p => { p.bed.gesund = 100; }); z.push('Die Tierärztin war da. Alle Pferde sind gesund.'); }
  s.bestellt = []; s.gaeste = []; s.tag++; s.min = 360; s.heute = { ein: 0, aus: 0, ansehen: 0, goldritt: false };
  const w = zufall(); s.wetter = w < 0.55 ? 'sonne' : w < 0.8 ? 'wolken' : 'regen';
  if (s.tut >= TUT_ENDE && s.auftraege.length < 3) { neuerAuftrag(s); z.push('Am Brett hängt ein neuer Auftrag.'); }
  s.markt = []; if (wochentag(s) === 2) { marktTag(s); z.push('Heute ist Pferdemarkt im Dorf.'); }
  if (wochentag(s) === 5) z.push('Wochenende: Am Nachmittag kommen Dorfkinder zum Ponyreiten.');
  return ber;
}

/** Prüft einen gespeicherten Stand, bevor er geladen wird. */
function ladeStand(text: string): Spielstand | null {
  try {
    const s = JSON.parse(text) as Spielstand, zahl = (n: unknown) => typeof n === 'number' && isFinite(n);
    const farbe = (c: unknown) => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c), id = (c: unknown) => typeof c === 'string' && /^[a-z]\d+$/.test(c);
    if (s.v !== 1 || ![s.tag, s.min, s.taler, s.gold, s.heu, s.ansehen, s.tut, s.nr].every(zahl)) return null;
    if (![s.haar, s.haut, s.jacke, ...s.hat].every(farbe) || !s.pferde.length || typeof s.name !== 'string') return null;
    if (![...s.pferde, ...s.markt].every(p => id(p.id) && farbe(p.fell) && farbe(p.maehne) && farbe(p.halfter) && zahl(p.bindung) && BEDS.every(b => zahl(p.bed[b])) && WERTE.every(w => zahl(p.wert[w]) && zahl(p.anlage[w])))) return null;
    if (!s.bauten.every(b => id(b.id) && b.art in BAUTEN && zahl(b.x) && zahl(b.y))) return null;
    if (![...s.gaeste, ...s.auftraege].every(g => id(g.id) && zahl(g.lohn)) || !s.heute || !s.stat || !Array.isArray(s.gesehen) || !Array.isArray(s.bestellt)) return null;
    return s;
  } catch { return null; }
}
