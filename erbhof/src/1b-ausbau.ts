// Regeln der Phasen 2 bis 4: Personal, Einsteller, Turniere, Zucht, Räume, Feste, Jahreszeiten.

interface Gene { e: number; a: number; c: number; m: number }           // Zahl der Anlagen je Farbort, 0 bis 2; m = alte Schlosslinie
interface Ahne { name: string; farbe: string; mu?: Ahne; va?: Ahne }
interface Kraft { id: string; rolle: Rolle; name: string; koennen: number; tempo: number; laune: number; art: string; tage: number; spezial: boolean }
interface Einsteller { id: string; name: string; pferd: string; fell: string; maehne: string; froh: number; versorgt: boolean }
interface Schleife { tag: number; ebene: Ebene; disz: Disz; platz: number; pferd: string }
interface Vater { zeichen?: Abzeichen; name: string; rasse: string; gene: Gene; anlage: Record<Wert, number>; preis: number; groesse: number; ahne: Ahne }
interface Moebel { art: string; stil: Stil; x: number; y: number }
interface Raum { id: string; stand: 0 | 1 | 2; rest: number; stil: Stil; moebel: Moebel[] }
interface Aufgabe { k: string; soll: number; ist: number }
interface Ergebnis { titel: string; platz: number; note: number; liste: [string, number][]; preis: number }
type Rolle = 'pflege' | 'lehrer' | 'meister' | 'bereiter' | 'arzt' | 'landwirt' | 'verwalter' | 'planer' | 'kutscher' | 'koch' | 'gaertner';
type Ebene = 'dorf' | 'kreis' | 'land' | 'schloss' | 'welt';
type Disz = 'springen' | 'dressur' | 'gelaende' | 'schau' | 'fahren';
type Stil = 'barock' | 'landhaus' | 'modern';

const STUFEN = ['', 'Bauernhof', 'Reiterhof', 'Gutshof und Gestüt', 'Schlossgestüt', 'Weltweites Gestüt', 'Haus Adelheid', 'Gestüt der großen Serie', 'Jubiläumsgestüt', 'Lebendes Erbe'];
/** Ab dieser Stufe ist die Hauptgeschichte erzählt. */
const STUFE_ENDE = 9;
const JAHR = ['Frühling', 'Sommer', 'Herbst', 'Winter'], SAISON = 14;
const jahreszeit = (s: Spielstand) => Math.floor((s.tag - 1) / SAISON) % 4;
const saisonTag = (s: Spielstand) => (s.tag - 1) % SAISON + 1;
const breite = (s: Spielstand) => [16, 16, 22, 28, 34, 34, 38, 38, 42, 42][s.stufe];
const rufMax = (s: Spielstand) => [100, 100, 200, 300, 400, 500, 600, 700, 800, 999][s.stufe];
const zahlBau = (s: Spielstand, a: Bauart) => s.bauten.filter(b => b.art === a && b.ok && !b.arbeit).length;

const ROLLEN: Record<Rolle, { name: string; stufe: number; lohn: number; max: number; info: string }> = {
  pflege: { name: 'Pferdepflegerin', stufe: 2, lohn: 24, max: 3, info: 'Füttert, tränkt, mistet, putzt und bringt die Pferde raus und rein.' },
  lehrer: { name: 'Reitlehrer', stufe: 2, lohn: 28, max: 2, info: 'Gibt um 17 Uhr allen Kindern Unterricht, die noch warten.' },
  meister: { name: 'Stallmeisterin', stufe: 3, lohn: 38, max: 1, info: 'Hält das Team bei Laune, die Einsteller zufrieden und das Heulager voll.' },
  bereiter: { name: 'Bereiter', stufe: 3, lohn: 40, max: 2, info: 'Trainiert jeden Tag Pferde.' },
  arzt: { name: 'Tierärztin', stufe: 3, lohn: 36, max: 1, info: 'Hält alle Pferde gesund, bestellt den Hufschmied und hilft beim Abfohlen.' },
  landwirt: { name: 'Landwirt', stufe: 3, lohn: 30, max: 1, info: 'Mäht reife Wiesen und bestellt die Haferfelder.' },
  verwalter: { name: 'Schlossverwalterin', stufe: 4, lohn: 48, max: 1, info: 'Führungen bringen die Hälfte mehr.' },
  planer: { name: 'Eventplanerin', stufe: 4, lohn: 48, max: 1, info: 'Feste kosten weniger und bringen ein Viertel mehr.' },
  kutscher: { name: 'Kutscher', stufe: 4, lohn: 36, max: 1, info: 'Fährt täglich Gäste durch den Park.' },
  koch: { name: 'Köchin', stufe: 4, lohn: 40, max: 1, info: 'Hotelgäste zahlen die Hälfte mehr.' },
  gaertner: { name: 'Gärtner', stufe: 4, lohn: 34, max: 1, info: 'Der Park bringt jeden Tag Ansehen.' },
};
const EIGENART: Record<string, string> = { frueh: 'steht vor den Hühnern auf', spaet: 'kommt gern zu spät', ruhig: 'beruhigt jedes schreckhafte Pferd', singt: 'singt im Stall', genau: 'nimmt es sehr genau' };
const WNAMEN = ['Wiebke', 'Aylin', 'Svenja', 'Marta', 'Jette', 'Nadja', 'Imke', 'Rosa', 'Tomma'], MNAMEN = ['Ole', 'Mats', 'Piet', 'Yusuf', 'Hannes', 'Jannik', 'Theo', 'Emil', 'Goran'];
const lohn = (k: Kraft) => Math.round(ROLLEN[k.rolle].lohn * (0.75 + k.koennen * 0.1) * (k.spezial ? 1.15 : 1));
const kraft = (s: Spielstand, r: Rolle) => s.personal.filter(k => k.rolle === r);
const schafft = (k: Kraft) => Math.max(1, Math.round((2 + k.tempo * 0.8 + k.koennen * 0.4 + (k.art === 'frueh' ? 1 : k.art === 'spaet' ? -1 : 0) + (k.spezial ? 2 : 0)) * (k.laune < 35 ? 0.6 : 1)));

function neueBewerber(s: Spielstand) {
  const w: Rolle[] = ['pflege', 'meister', 'arzt', 'verwalter', 'planer', 'koch'];
  s.bewerber = (Object.keys(ROLLEN) as Rolle[]).filter(r => ROLLEN[r].stufe <= s.stufe && kraft(s, r).length < ROLLEN[r].max).flatMap(r => [0, 1].map(i => ({
    id: 'k' + s.nr++, rolle: r, name: waehle((w.includes(r) ? WNAMEN : MNAMEN).filter(n => !s.personal.some(k => k.name === n))), koennen: 1 + Math.floor(zufall() * 3) + i, tempo: 5 - Math.floor(zufall() * 3) - i, laune: 75, art: waehle(Object.keys(EIGENART)), tage: 0, spezial: false })));
}
function stelleEin(s: Spielstand, id: string): string | null {
  const k = s.bewerber.find(x => x.id === id); if (!k) return 'Schon vergeben';
  if (kraft(s, k.rolle).length >= ROLLEN[k.rolle].max) return 'Stelle besetzt'; if (s.taler < lohn(k) * 2) return 'Zu wenig Taler';
  s.personal.push(k); s.bewerber = s.bewerber.filter(x => x !== k && (x.rolle !== k.rolle || kraft(s, k.rolle).length < ROLLEN[k.rolle].max)); return null;
}
function versorge(s: Spielstand, p: Pferd, k: Kraft) {
  if (p.bed.futter < 72) { if (s.heu < 1 && s.taler >= HEU_KAUF * 5) { geld(s, -HEU_KAUF * 5); s.heu += 5; } if (s.heu > 0) { s.heu--; p.bed.futter = klemm(p.bed.futter + 45); } }
  p.bed.wasser = Math.max(p.bed.wasser, 90); p.bed.sauber = klemm(p.bed.sauber + 8 + k.koennen * 5);
  if (k.art === 'singt' || k.art === 'ruhig' && p.charakter === 'schreckhaft') p.bed.laune = klemm(p.bed.laune + 5);
}
function dienst(s: Spielstand, morgens: boolean): void {
  const team = kraft(s, 'pflege'); if (!team.length) return;
  let platz = team.reduce((a, k) => a + schafft(k), 0); const reihe = [...s.pferde].sort((a, b) => a.bed.futter + a.bed.wasser - b.bed.futter - b.bed.wasser);
  reihe.forEach((p, i) => { if (platz-- > 0) { versorge(s, p, team[i % team.length]); if (morgens) { if (p.ort === 'stall' && !nass(s) && s.pferde.filter(q => q.ort === 'koppel').length < weide(s)) p.ort = 'koppel'; } else p.ort = 'stall'; } });
  if (!morgens) absatteln(s);
  if (morgens) { for (const k of ['futter', 'runde', 'misten']) aufgabeZaehlen(s, k); s.bauten.forEach(b => { b.mist = 0; }); for (const e of s.einsteller) if (platz-- > -1) e.versorgt = true; }
}
function unterricht(s: Spielstand) {
  let n = kraft(s, 'lehrer').reduce((a, k) => a + schafft(k), 0), summe = 0, zahl = 0;
  for (const g of [...s.gaeste]) { if (n-- <= 0) break; const p = [...s.pferde].sort((a, b) => b.bed.laune - a.bed.laune).find(q => !hindernis({ ...s, min: 600 }, 'stunde', g.id, q.id)); if (!p) break;
    const l = Math.round(g.lohn * 0.95); summe += l; zahl++; s.gaeste = s.gaeste.filter(x => x !== g); p.bed.bewegung = klemm(p.bed.bewegung + 14); p.bed.laune = klemm(p.bed.laune - 3); ruf(s, 1); kindLernt(s, g.name); }
  if (summe) { geld(s, summe); if (!s.meldung) s.meldung = `Unterricht für ${zahl} ${zahl === 1 ? 'Kind' : 'Kinder'}: ${summe} Taler.`; }
}
function uhrwerk(s: Spielstand, vor: number) {
  if (vor < 720 && s.min >= 720 || vor < 1020 && s.min >= 1020) herdeZeit(s);
  if (vor < 1020 && s.min >= 1020) unterricht(s);
  if (vor < 1080 && s.min >= 1080) dienst(s, false);
}

// ---------------------------------------------------------------- Zucht

const FARBEN: Record<string, [string, string]> = {
  Fuchs: ['#a9562b', '#b86a3a'], Palomino: ['#d9a441', '#f5e6c0'], Cremello: ['#f1e4cc', '#fff6e2'], Brauner: ['#7a4424', '#1d1512'], Falbe: ['#cfa35c', '#2a1d14'],
  Perlino: ['#ecd9b8', '#c99b62'], Rappe: ['#2c2522', '#14100f'], Rauchrappe: ['#4f433b', '#2c231e'], Rauchcreme: ['#e4d2ba', '#b89a7a'], Mondsilber: ['#a3aec8', '#f6f8ff'],
};
const farbName = (g: Gene): string => g.m === 2 ? 'Mondsilber' : g.e === 0 ? ['Fuchs', 'Palomino', 'Cremello'][g.c] : g.a > 0 ? ['Brauner', 'Falbe', 'Perlino'][g.c] : ['Rappe', 'Rauchrappe', 'Rauchcreme'][g.c];
const gen = (e: number, a: number, c: number, m: number): Gene => ({ e, a, c, m });
const pferdGene = (p: Pferd): Gene => p.gene || gen(p.fell === '#4a3126' ? 2 : 0, 1, 0, 0);
const pferdFarbe = (p: Pferd) => p.gene ? farbName(p.gene) : p.fell === '#4a3126' ? 'Brauner' : 'Fuchs';
const linie = (p: Pferd) => pferdGene(p).m === 2;
const istFohlen = (p: Pferd) => (p.fohlen || 0) > 0;
const gr = (p: Pferd) => p.groesse * (1 - 0.045 * fohlenBild(p)); // wächst in fünf sichtbaren Größen
const PNAMEN_W = ['Alva', 'Birka', 'Cosima', 'Dunja', 'Elfe', 'Fanny', 'Gloria', 'Hedda', 'Iris', 'Juna', 'Kira', 'Lotte', 'Malve', 'Nelke', 'Ophelia', 'Perle', 'Quitte', 'Runa', 'Saga', 'Tilda', 'Undine', 'Vesta', 'Wanda', 'Yara', 'Zilla', 'Amsel', 'Bella', 'Flocke', 'Goldi', 'Holly', 'Kiki', 'Luna', 'Mücke', 'Paula', 'Senta'];
const PNAMEN_M = ['Askan', 'Baron', 'Caspar', 'Donner', 'Elmo', 'Falk', 'Graf', 'Hektor', 'Ikarus', 'Jasper', 'Konrad', 'Lord', 'Merlin', 'Nando', 'Oskar', 'Puck', 'Quintus', 'Ritter', 'Samson', 'Tarik', 'Urban', 'Viktor', 'Wotan', 'Xaver', 'Zeno', 'Anton', 'Bruno', 'Carlo', 'Fiete', 'Gustav', 'Hugo', 'Kasper', 'Leo', 'Pepe', 'Rocco'];
const freierName = (s: Spielstand, w: boolean): string => { const l = w ? PNAMEN_W : PNAMEN_M, f = l.filter(n => ![...s.pferde, ...s.markt, ...s.angebote.map(a => a.pferd)].some(p => p.name === n)); return f.length ? waehle(f) : waehle(l) + ' II'; };
const RASSEN: [number, string, number, Partial<Record<Wert, number>>][] = [
  [2, 'Hannoveraner', 1.08, { springen: 8, rittig: 5 }], [2, 'Deutsches Reitpony', 0.86, { gehorsam: 8 }], [2, 'Holsteiner', 1.1, { springen: 12 }],
  [3, 'Trakehner', 1.06, { rittig: 10, ausdauer: 6 }], [3, 'Araber', 0.98, { ausdauer: 14, tempo: 8 }], [3, 'Connemara', 0.9, { springen: 10 }],
  [4, 'Lipizzaner', 1.0, { rittig: 14, gehorsam: 8 }], [4, 'Friese', 1.06, { rittig: 8, gehorsam: 10 }], [4, 'Schleswiger Kaltblut', 1.12, { ausdauer: 12, gehorsam: 12 }],
];
function neuesPferd(s: Spielstand, o: { rasse?: string; stute?: boolean; gene?: Gene; bonus?: number } = {}): Pferd {
  const r = [...RASSEN, ...FERNRASSEN].find(x => x[1] === o.rasse) || waehle(RASSEN.filter(x => x[0] <= s.stufe)), z = (a: number, b: number) => Math.round(a + zufall() * (b - a)), w = o.stute ?? zufall() < 0.6, b = o.bonus || 0;
  const g = o.gene || (r[1] === 'Friese' ? gen(2, 0, 0, 0) : gen(z(0, 2), z(0, 2), zufall() < 0.3 ? 1 : 0, 0)), f = farbName(g), an = werte(0, 0, 0, 0, 0), we = werte(0, 0, 0, 0, 0);
  for (const k of WERTE) { an[k] = Math.min(99, z(66, 88) + (r[3][k] || 0) + b); we[k] = z(30, 52) + b; }
  return mitWesen({ id: 'p' + s.nr++, name: freierName(s, w), rasse: r[1], alter: z(5, 12), art: w ? 'Stute' : 'Wallach', fell: FARBEN[f][0], maehne: FARBEN[f][1], blesse: zufall() > 0.5, socken: zufall() > 0.5, groesse: r[2], charakter: waehle(['mutig', 'schreckhaft', 'verspielt', 'stur', 'verschmust']),
    bed: bed(75, 75, 65, 60, 65, 92), bindung: 5, hufe: z(60, 95), wert: we, anlage: an, ort: 'stall', halfter: '#c0392b', gene: g, zeichen: neueZeichen(r[1]) });
}
function marktAusbau(s: Spielstand) {
  s.markt = [0, 1, 2].map(() => neuesPferd(s)); if (s.laender.length) s.markt.push(neuesPferd(s, { rasse: STRECKEN[waehle(s.laender)].reise!.rasse, bonus: 4 }));
  if (s.gesehen.includes('tagebuch') && !s.pferde.some(p => p.art === 'Stute' && p.alter < 18 && pferdGene(p).m > 0)) s.markt[0] = neuesPferd(s, { rasse: 'Trakehner', stute: true, gene: gen(2, 1, 0, 1) });
}
function deckhengste(s: Spielstand): Vater[] {
  const v = (name: string, rasse: string, gene: Gene, q: number, preis: number, groesse: number): Vater => ({ name, rasse, gene, anlage: werte(q, q + 2, q + 1, q, q + 4), preis, groesse, ahne: { name, farbe: farbName(gene) } });
  const l = [v('Kornett', 'Holsteiner', gen(1, 1, 0, 0), 84, 180, 1.1), v('Goldstaub', 'Deutsches Reitpony', gen(0, 1, 1, 0), 78, 150, 0.86)];
  if (s.gesehen.includes('tagebuch')) l.push(v('Mondsänger', 'Trakehner', gen(1, 0, 0, 1), 86, 320, 1.06));
  for (const p of s.pferde) if (p.art === 'Hengst' && !istFohlen(p)) l.push({ name: p.name, rasse: p.rasse, gene: pferdGene(p), anlage: p.anlage, preis: 0, groesse: p.groesse, ahne: ahne(p), wesen: p.wesen, ...(p.zeichen ? { zeichen: p.zeichen } : {}) });
  return l;
}
const ahne = (p: Pferd): Ahne => ({ name: p.name, farbe: pferdFarbe(p), ...(p.mutter ? { mu: { name: p.mutter.name, farbe: p.mutter.farbe } } : {}), ...(p.vater ? { va: { name: p.vater.name, farbe: p.vater.farbe } } : {}) });
function deckHindernis(s: Spielstand, p: Pferd | undefined, v?: Vater): string | null {
  if (!p || p.art !== 'Stute') return 'Keine Stute'; if (istFohlen(p)) return 'Noch zu jung'; if (p.alter > 18) return 'Zu alt'; if (s.ritt?.p === p.id) return 'Ist unterwegs';
  if (s.traechtig.some(t => t.stute === p.id)) return 'Schon tragend'; if (!zahlBau(s, 'hengst') || !zahlBau(s, 'zucht')) return 'Zuchtstall und Hengststation nötig';
  if (s.pferde.length + s.traechtig.length >= boxen(s)) return 'Keine Box für das Fohlen'; if (p.bed.gesund < 50) return 'Erst gesund pflegen'; return v && s.taler < v.preis ? 'Zu wenig Taler' : null;
}
function decken(s: Spielstand, id: string, name: string): string | null {
  const p = pferd(s, id), v = deckhengste(s).find(x => x.name === name); if (!v) return 'Kein Hengst'; const g = deckHindernis(s, p, v); if (g) return g;
  geld(s, -v.preis); s.traechtig.push({ stute: id, vater: v, tage: 6 }); return null;
}
function fohlen(s: Spielstand, t: { stute: string; vater: Vater }): Pferd | null {
  const m = pferd(s, t.stute); if (!m) return null; const mg = pferdGene(m), vg = t.vater.gene, erbe = (n: number, pech = 0) => zufall() < n / 2 + (n ? pech : 0) ? 1 : 0;
  const beide = mg.m > 0 && vg.m > 0, pech = beide ? (s.stat.linieVersuch || 0) * 0.2 : 0, g = gen(erbe(mg.e) + erbe(vg.e), erbe(mg.a) + erbe(vg.a), erbe(mg.c) + erbe(vg.c), erbe(mg.m, pech) + erbe(vg.m, pech)), f = farbName(g), w = zufall() < 0.5, an = werte(0, 0, 0, 0, 0);
  if (beide) s.stat.linieVersuch = g.m === 2 ? 0 : (s.stat.linieVersuch || 0) + 1;
  const hilfe = kraft(s, 'arzt').length ? 3 : 0; for (const k of WERTE) an[k] = Math.round(klemm((m.anlage[k] + t.vater.anlage[k]) / 2 + zufall() * 16 - 5 + hilfe, 40, 99));
  const p = mitWesen({ id: 'p' + s.nr++, name: freierName(s, w), rasse: m.rasse === t.vater.rasse ? m.rasse : 'Deutsches Reitpferd', alter: 0, art: w ? 'Stute' : 'Hengst', fell: FARBEN[f][0], maehne: FARBEN[f][1], blesse: zufall() < 0.4, socken: zufall() < 0.4, groesse: (m.groesse + t.vater.groesse) / 2,
    charakter: zufall() < 0.5 ? m.charakter : waehle(['mutig', 'schreckhaft', 'verspielt', 'stur', 'verschmust']), bed: bed(90, 90, 85, 70, 90, 100), bindung: 20, hufe: 100, wert: werte(10, 12, 20, 25, 20), anlage: an, ort: 'stall', halfter: m.halfter, gene: g, mutter: ahne(m), vater: t.vater.ahne, fohlen: 10, zeichen: erbZeichen(m, t.vater) }); p.wesen = erbWesen(p, m, t.vater); einzug(s, p);
  s.pferde.push(p); if (!s.zuchtbuch.includes(f)) s.zuchtbuch.push(f); zaehl(s, 'fohlen'); merkeZeichen(s, p); merkeRasse(s, p); if (g.m === 2) { zaehl(s, 'linie'); ruf(s, 15); } else ruf(s, 4); return p;
}
const verkaufsPreis = (p: Pferd) => Math.round(marktPreis(p) * (istFohlen(p) ? 0.55 : 0.8 + (p.siege || 0) * 0.08) * (linie(p) ? 2 : 1) / 10) * 10;
function verkaufHindernis(s: Spielstand, p: Pferd) { return s.ritt?.p === p.id ? 'Ist unterwegs' : s.stufe < 2 ? 'Ab dem Reiterhof' : p.id === 'p1' || p.id === 'p2' || p.id === s.winter?.p ? 'Gehört zur Familie' : s.traechtig.some(t => t.stute === p.id) ? 'Tragend' : s.pferde.length < 3 ? 'Wird gebraucht' : null; }

// ---------------------------------------------------------------- Turniere

const EBENEN: Record<Ebene, { name: string; stufe: number; staerke: number; preis: number; ruf: number }> = {
  dorf: { name: 'Dorfturnier', stufe: 2, staerke: 4.2, preis: 160, ruf: 6 }, kreis: { name: 'Kreisturnier', stufe: 2, staerke: 5.4, preis: 340, ruf: 10 },
  land: { name: 'Landesmeisterschaft', stufe: 3, staerke: 6.4, preis: 900, ruf: 20 }, schloss: { name: 'Internationales Turnier', stufe: 4, staerke: 7.2, preis: 1800, ruf: 25 }, welt: { name: 'Grand Prix', stufe: 7, staerke: 7.7, preis: 3000, ruf: 30 },
};
const DISZ: Record<Disz, { name: string; ab: Ebene[]; werte: Wert[] }> = {
  springen: { name: 'Springen', ab: ['dorf', 'kreis', 'land', 'schloss', 'welt'], werte: ['springen', 'tempo', 'gehorsam'] }, dressur: { name: 'Dressur', ab: ['dorf', 'kreis', 'land', 'schloss', 'welt'], werte: ['rittig', 'gehorsam', 'ausdauer'] },
  gelaende: { name: 'Vielseitigkeit', ab: ['land', 'schloss', 'welt'], werte: ['ausdauer', 'springen', 'rittig'] }, schau: { name: 'Fohlenschau', ab: ['land'], werte: WERTE }, fahren: { name: 'Kutschfahren', ab: ['schloss'], werte: ['gehorsam', 'ausdauer'] },
};
const eignung = (p: Pferd, d: Disz) => DISZ[d].werte.reduce((a, w) => a + (d === 'schau' ? p.anlage[w] : p.wert[w]), 0) / DISZ[d].werte.length;
const ebeneFrei = (s: Spielstand, e: Ebene) => EBENEN[e].stufe > s.stufe ? 'Ab ' + STUFEN[EBENEN[e].stufe] : e === 'kreis' && !s.schleifen.some(x => x.ebene === 'dorf') ? 'Erst eine Schleife im Dorf' : e === 'land' && !s.schleifen.some(x => x.ebene === 'kreis') ? 'Erst eine Schleife im Kreis' : e === 'welt' && !s.schleifen.some(x => x.ebene === 'schloss') ? 'Erst eine internationale Schleife' : null;
function turnierHindernis(s: Spielstand, id: string, wo: string): string | null {
  const [e, d] = wo.split('-') as [Ebene, Disz], p = pferd(s, id); if (!p || !EBENEN[e] || !DISZ[d]) return 'Nicht möglich';
  if (wochentag(s) !== 5) return 'Turniertag ist Samstag'; if (s.starts >= 2) return 'Zwei Starts sind genug'; const f = ebeneFrei(s, e); if (f) return f; if (d === 'gelaende' && s.wetter === 'schnee') return 'Strecke verschneit'; if (s.wetter === 'gewitter' && p.charakter === 'schreckhaft') return 'Fürchtet den Donner';
  if (d === 'schau') return istFohlen(p) ? null : 'Nur für Fohlen'; if (istFohlen(p)) return 'Noch ein Fohlen'; return p.bed.gesund < 50 || p.hufe < 15 ? 'Nicht fit' : p.wert.gehorsam < 35 ? 'Zu unerzogen' : null;
}
/** Wer auf einer Ebene noch nicht erreicht hat, was die Geschichte verlangt, sammelt mit jedem Start Erfahrung. So kommt jeder ans Ziel, auch ohne schnelle Finger. */
const erfahrung = (s: Spielstand, e: Ebene): number => (e === 'land' ? s.stat.landesmeister : e === 'welt' ? s.stat.podest_welt : s.schleifen.some(x => x.ebene === e)) ? 0 : Math.min(3.5, Math.round((s.stat['anlauf_' + e] || 0) * 12) / 100);
function turnier(s: Spielstand, p: Pferd, wo: string, guete: number): string {
  const [e, d] = wo.split('-') as [Ebene, Disz], E = EBENEN[e], plus = erfahrung(s, e); s.starts++; zaehl(s, 'anlauf_' + e);
  const note = Math.round(Math.min(10, plus + 10 * (0.5 * eignung(p, d) / 100 + 0.2 * (p.bed.laune + (d === 'schau' ? p.bed.sauber : p.bindung)) / 200 + 0.3 * (d === 'schau' ? 0.7 : guete))) * 100) / 100;
  const andere: [string, number][] = RIVALEN.map(([n, q, st]) => [`${n} mit ${q}`, Math.round(klemm(E.staerke + st + (zufall() + zufall() + zufall() - 1.5) * 1.1, 2, 9.8) * 100) / 100]);
  const liste = ([[ICH, note], ...andere] as [string, number][]).sort((a, b) => b[1] - a[1]), platz = liste.findIndex(x => x[1] === note) + 1, anteil = [0, 1, 0.55, 0.3][platz] || 0, preis = Math.round(E.preis * anteil);
  if (preis) { geld(s, preis); ruf(s, Math.ceil(E.ruf * anteil)); s.schleifen.push({ tag: s.tag, ebene: e, disz: d, platz, pferd: p.name }); if (platz === 1) { p.siege = (p.siege || 0) + 1; if (e !== 'dorf' && !s.schleifen.slice(0, -1).some(x => x.platz === 1 && x.ebene === e && x.disz === d)) s.gold += 2; if (e === 'land') zaehl(s, 'landesmeister'); } zaehl(s, 'schleife'); }
  wertePunkte(s, e, liste.map(x => x[0]));
  p.bed.bewegung = klemm(p.bed.bewegung + 35); p.bed.futter = klemm(p.bed.futter - 10); p.bindung = klemm(p.bindung + 3); if (!istFohlen(p)) for (const w of DISZ[d].werte) p.wert[w] = Math.min(p.anlage[w], p.wert[w] + 1.5);
  if (d !== 'schau') satteln(p);
  s.ergebnis = { titel: `${E.name}, ${DISZ[d].name}`, platz, note, liste: liste.map(x => x[0] === ICH ? [`${s.name} mit ${p.name}`, x[1]] : x), preis }; return platz <= 3 ? `Platz ${platz}!` : `Platz ${platz}.`;
}

// ---------------------------------------------------------------- Räume

const STILE: Record<Stil, string> = { barock: 'Barock', landhaus: 'Landhaus', modern: 'Modern' };
const RAEUME: Record<string, { name: string; stufe: number; preis: number; naechte: number; info: string }> = {
  stube: { name: 'Gutshaus-Stube', stufe: 3, preis: 300, naechte: 1, info: 'Der erste eigene Raum zum Einrichten.' },
  halle: { name: 'Eingangshalle', stufe: 4, preis: 1200, naechte: 2, info: 'Ab hier kommen Besucher zu Führungen.' }, rittersaal: { name: 'Rittersaal', stufe: 4, preis: 1500, naechte: 2, info: 'Platz für Schlossfeste.' },
  bibliothek: { name: 'Bibliothek', stufe: 4, preis: 1300, naechte: 2, info: 'Hier steht das alte Zuchtbuch.' }, ballsaal: { name: 'Ballsaal', stufe: 4, preis: 2000, naechte: 3, info: 'Platz für Hochzeiten.' }, gaeste: { name: 'Gästezimmer', stufe: 4, preis: 1400, naechte: 2, info: 'Hotelgäste zahlen jede Nacht.' },
  kueche: { name: 'Schlossküche', stufe: 5, preis: 9000, naechte: 5, info: 'Ein Herd, groß wie ein Pony. Der Hofladen verkauft das Doppelte.' }, adelheid: { name: 'Adelheids Zimmer', stufe: 6, preis: 14000, naechte: 6, info: 'Seit vierzig Jahren abgeschlossen.' }, wintergarten: { name: 'Wintergarten', stufe: 7, preis: 20000, naechte: 7, info: 'Zitronenbäume im Dezember. Zieht das ganze Jahr Besucher an.' },
};
const SCHLOSSRAEUME = ['halle', 'rittersaal', 'bibliothek', 'ballsaal', 'gaeste', 'kueche', 'adelheid', 'wintergarten'];
const MOEBEL: Record<string, { name: string; preis: number; wand?: boolean; frei?: boolean }> = {
  sofa: { name: 'Sofa', preis: 120 }, sessel: { name: 'Sessel', preis: 70 }, tisch: { name: 'Tisch', preis: 80 }, schrank: { name: 'Schrank', preis: 130 }, regal: { name: 'Bücherregal', preis: 110 }, bett: { name: 'Bett', preis: 160 }, kamin: { name: 'Kamin', preis: 180 }, teppich: { name: 'Teppich', preis: 60 }, pflanze: { name: 'Pflanze', preis: 30 }, lampe: { name: 'Stehlampe', preis: 45 },
  bild: { name: 'Bild', preis: 50, wand: true }, leuchter: { name: 'Leuchter', preis: 140, wand: true }, fenster: { name: 'Vorhang', preis: 70, wand: true }, spiegel: { name: 'Spiegel', preis: 65, wand: true },
  vase: { name: 'Vase', preis: 40, frei: true }, schaukel: { name: 'Schaukelpferd', preis: 90, frei: true }, standuhr: { name: 'Standuhr', preis: 150, frei: true }, globus: { name: 'Globus', preis: 110, frei: true }, lichterbaum: { name: 'Lichterbaum', preis: 90, frei: true }, vitrine: { name: 'Pokalvitrine', preis: 190, frei: true }, ruestung: { name: 'Ritterrüstung', preis: 220, frei: true }, buffet: { name: 'Buffet', preis: 170, frei: true }, portrait: { name: 'Porträt von Adelheid', preis: 160, wand: true, frei: true }, fluegel: { name: 'Flügel', preis: 380, frei: true },
};
const raum = (s: Spielstand, id: string) => s.raeume.find(r => r.id === id);
const raumFertig = (s: Spielstand, id: string) => raum(s, id)?.stand === 2;
/** 0 bis 5 Sterne: Vielfalt der Möbel und ein durchgehaltener Stil. */
function sterne(r: Raum): number {
  if (r.stand !== 2 || !r.moebel.length) return 0; const n = new Set(r.moebel.map(m => m.art)).size, st = r.moebel.filter(m => m.stil === r.stil).length / r.moebel.length;
  return Math.min(5, Math.floor(Math.min(8, n) / 2 + st * Math.min(1, n / 4) + 0.01));
}
const schlossSterne = (s: Spielstand) => s.raeume.filter(r => SCHLOSSRAEUME.includes(r.id)).reduce((a, r) => a + sterne(r), 0);
const schlossGrad = (s: Spielstand) => SCHLOSSRAEUME.filter(r => raumFertig(s, r)).length;
function raumHindernis(s: Spielstand, id: string) { const r = RAEUME[id]; return s.stufe < r.stufe ? 'Ab ' + STUFEN[r.stufe] : id === 'stube' && !zahlBau(s, 'gutshaus') ? 'Gutshaus nötig' : raum(s, id) ? 'Läuft schon' : s.taler < r.preis ? 'Zu wenig Taler' : null; }
function restauriere(s: Spielstand, id: string): string | null { const g = raumHindernis(s, id); if (g) return g; geld(s, -RAEUME[id].preis); s.raeume.push({ id, stand: 1, rest: RAEUME[id].naechte, stil: id === 'stube' ? 'landhaus' : 'barock', moebel: [] }); return null; }

// ---------------------------------------------------------------- Feste

const jahr = (s: Spielstand) => Math.floor((s.tag - 1) / (SAISON * 4));
interface Fest { name: string; stufe: number; preis: number; pause: number; info: string; fehlt: (s: Spielstand) => string | null; ein: (s: Spielstand) => number; ruf: number; mini?: 'dressur' | 'fahren' | 'springen' }
const saisonFest = (s: Spielstand) => SAISONFESTE[jahreszeit(s)][jahr(s) % 4];
const brauchtBau = (s: Spielstand, a: Bauart) => zahlBau(s, a) ? null : BAUTEN[a].name + ' nötig', brauchtRaum = (s: Spielstand, r: string) => raumFertig(s, r) ? null : RAEUME[r].name + ' nötig';
const FESTE: Record<string, Fest> = {
  saison: { name: 'Saisonfest', stufe: 2, preis: 80, pause: 8, info: 'Buden, Musik und das halbe Dorf auf dem Hof. Immer in der zweiten Woche der Jahreszeit.', fehlt: s => saisonTag(s) < 8 ? `Erst ab ${JAHR[jahreszeit(s)]} 8` : null, ein: s => 220 + s.ansehen * 1.2, ruf: 6 },
  eigen: { name: 'Eigenes Hofturnier', stufe: 3, preis: 200, pause: 7, info: 'Startgelder und Zuschauer auf dem eigenen Turnierplatz.', fehlt: s => brauchtBau(s, 'tplatz'), ein: s => 420 + s.ansehen * 1.6, ruf: 8 },
  kutschfahrt: { name: 'Kutschfahrt mit Gästen', stufe: 4, preis: 0, pause: 2, info: 'Eine Runde durch den Schlosspark.', fehlt: s => brauchtBau(s, 'remise'), ein: () => 320, ruf: 3, mini: 'fahren' },
  schaubild: { name: 'Quadrille', stufe: 4, preis: 100, pause: 4, info: 'Schaubild zur Musik auf der barocken Reitbahn.', fehlt: s => brauchtBau(s, 'reitbahn') || (s.pferde.length < 4 ? 'Vier Pferde nötig' : null), ein: () => 750, ruf: 8, mini: 'dressur' },
  hochzeit: { name: 'Hochzeit', stufe: 4, preis: 250, pause: 7, info: 'Feier im Ballsaal. Schöne Räume bringen mehr.', fehlt: s => brauchtRaum(s, 'ballsaal'), ein: s => 650 + schlossSterne(s) * 26, ruf: 6 },
  schlossfest: { name: 'Schlossfest', stufe: 4, preis: 300, pause: 7, info: 'Tafeln im Rittersaal, Feuerwerk im Park.', fehlt: s => brauchtRaum(s, 'rittersaal'), ein: s => 700 + schlossSterne(s) * 30, ruf: 10 },
  schlossturnier: { name: 'Großes Schlossturnier', stufe: 4, preis: 1000, pause: 14, info: 'Reiter aus aller Welt. Der Höhepunkt des Gestüts.', fehlt: s => brauchtBau(s, 'tplatz') || brauchtBau(s, 'marstall') || brauchtBau(s, 'reitbahn') || brauchtRaum(s, 'gaeste') || (s.ansehen < 380 ? 'Ansehen 380 nötig' : null), ein: s => 3200 + schlossSterne(s) * 40, ruf: 30, mini: 'springen' },
  kinderfest: { name: 'Ponyspiele', stufe: 3, preis: 120, pause: 9, info: 'Sackhüpfen, Hufeisenwerfen, und das Pony gewinnt.', fehlt: s => brauchtBau(s, 'stueb'), ein: s => 360 + s.ansehen, ruf: 5 },
  gala: { name: 'Gala der Lektionen', stufe: 5, preis: 400, pause: 9, info: 'Ein Abend im Fackelschein, jede gelernte Lektion bringt mehr Publikum.', fehlt: s => brauchtBau(s, 'reitbahn') || (kunstZahl(s) < 3 ? 'Drei Lektionen nötig' : null), ein: s => 700 + Math.min(20, kunstZahl(s)) * 45, ruf: 12, mini: 'dressur' },
  jubilaeum: { name: 'Dreihundert Jahre Schlossgestüt', stufe: 8, preis: 3000, pause: 28, info: 'Dreihundert Kerzen, eine Kuchentafel bis zum Schloss und ein Pferd ohne Reiter.', fehlt: s => ['k8_0', 'k8_22', 'k8_44', 'k8_66'].some(x => !s.gesehen.includes(x)) ? 'Die Vorbereitungen laufen noch' : null, ein: s => 6000 + schlossSterne(s) * 60, ruf: 60, mini: 'dressur' },
};
function festHindernis(s: Spielstand, id: string): string | null {
  const f = FESTE[id]; if (!f) return 'Unbekannt'; if (s.stufe < f.stufe) return 'Ab ' + STUFEN[f.stufe]; const x = f.fehlt(s); if (x) return x; const seit = s.tag - (s.feste[id] ?? -99); if (seit < f.pause) return `Wieder in ${f.pause - seit} ${f.pause - seit === 1 ? 'Tag' : 'Tagen'}`; return s.taler < f.preis ? 'Zu wenig Taler' : null;
}
/** Nach einem Fest braucht das Dorf Luft: Mit drei Tagen Abstand kommt wieder das volle Publikum. */
const festandrang = (s: Spielstand) => { const seit = s.tag - Math.max(-9, ...Object.values(s.feste)); return seit < 1 ? 0.35 : seit < 2 ? 0.5 : seit < 3 ? 0.75 : 1; };
const festName = (s: Spielstand, id: string) => id === 'saison' ? saisonFest(s)[0] : FESTE[id].name;

// ---------------------------------------------------------------- Haken für die Grundregeln

function hindernis2(s: Spielstand, h: Handlung, id: string, id2: string): string | null {
  switch (h) {
    case 'runde': return s.heu < 1 && s.pferde.some(p => p.bed.futter < 80) ? 'Kein Heu' : s.pferde.every(p => p.bed.futter >= 80 && p.bed.wasser >= 80) ? 'Alle satt' : null;
    case 'raus': return s.pferde.some(p => p.ort === 'stall') && s.pferde.filter(p => p.ort === 'koppel').length < weide(s) || s.pferde.some(p => p.ort === 'koppel') ? null : 'Zaun kaputt';
    case 'einstell': return !s.einsteller.length ? 'Keine Einsteller' : s.einsteller.every(e => e.versorgt) ? 'Alle versorgt' : null;
    case 'turnier': return turnierHindernis(s, id, id2); case 'fest': return festHindernis(s, id); default: return hindernis3(s, h, id, id2);
  }
}
function handle2(s: Spielstand, h: Handlung, id: string, guete: number, id2: string): string {
  switch (h) {
    case 'runde': for (const p of s.pferde) { if (p.bed.futter < 80 && s.heu > 0) { s.heu--; p.bed.futter = klemm(p.bed.futter + 45); } p.bed.wasser = Math.max(p.bed.wasser, 95); p.bindung = klemm(p.bindung + 0.3); } return 'Alle Pferde haben gefressen und getrunken.';
    case 'raus': { const rein = !s.pferde.some(p => p.ort === 'stall') || s.pferde.filter(p => p.ort === 'koppel').length >= weide(s) || s.min >= 1050; if (rein) s.pferde.forEach(p => { p.ort = 'stall'; }); else for (const p of s.pferde) if (p.ort === 'stall' && s.pferde.filter(q => q.ort === 'koppel').length < weide(s)) p.ort = 'koppel'; return rein ? 'Alle Pferde stehen im Stall.' : 'Die Pferde sind auf der Koppel.'; }
    case 'einstell': s.einsteller.forEach(e => { e.versorgt = true; }); return 'Alle Einstellpferde sind versorgt.';
    case 'turnier': return turnier(s, pferd(s, id)!, id2, guete);
    case 'fest': { const f = FESTE[id], pl = kraft(s, 'planer').length > 0; geld(s, -Math.round(f.preis * (pl ? 0.7 : 1))); const e = Math.round(f.ein(s) * festandrang(s) * (f.mini ? 0.6 + guete * 0.6 : 1) * (pl ? 1.25 : 1)); geld(s, e); ruf(s, f.ruf); s.feste[id] = s.tag; zaehl(s, 'fest_' + id); if (id === 'schlossturnier') s.gold++; return `${festName(s, id)}: ${e} Taler Einnahmen.`; }
    default: return handle3(s, h, id, guete, id2);
  }
}

const AUFGABEN: Record<string, [string, number]> = { putzen: ['Pferde putzen', 2], ausritt: ['Ausreiten', 1], boden: ['Bodenarbeit machen', 1], stunde: ['Reitstunden geben', 2], auftrag: ['Nachbarn helfen', 1], futter: ['Pferde füttern', 3], runde: ['Stallrunden machen', 2], maehen: ['Heu machen', 1], misten: ['Stall misten', 1], kunst: ['Lektionen üben', 1], fest: ['Ein Fest geben', 1] };
const AUFGABE_AB: Record<string, number> = { runde: 2, kunst: 4, fest: 3 };
/** Jeden Morgen kommt eine Aufgabe dazu, bis drei warten. Keine verfällt. */
function neueAufgaben(s: Spielstand, n = 1) { if (!offen(s, 'kalender')) return; while (n-- > 0 && s.aufgaben.length < 3) { const k = waehle(Object.keys(AUFGABEN).filter(a => (AUFGABE_AB[a] || 1) <= s.stufe && offen(s, TU_NEU[a as Handlung] || '') && !s.aufgaben.some(x => x.k === a) && !(['futter', 'runde', 'misten'].includes(a) && kraft(s, 'pflege').length) && !(a === 'maehen' && kraft(s, 'landwirt').length) && (a !== 'kunst' || s.pferde.some(p => Object.keys(LEKTIONEN).some(l => p.wert.rittig >= LEKTIONEN[l].ab))))); s.aufgaben.push({ k, soll: AUFGABEN[k][1], ist: 0 }); } }
function aufgabeZaehlen(s: Spielstand, k: string) {
  const a = s.aufgaben.find(x => x.k === k); if (!a || ++a.ist < a.soll) return; s.aufgaben = s.aufgaben.filter(x => x !== a); const l = 20 + s.stufe * 5; geld(s, l); ruf(s, 1); s.punkte++; s.meldung = tuerFrei(s) ? 'Aufgabe geschafft. Im Hofkalender ist eine Tür offen.' : `Aufgabe geschafft: ${l} Taler.`;
}

/** Große Häuser kosten: Heizung, Glühbirnen, Dachziegel. */
const unterhalt = (s: Spielstand) => s.stufe < 3 ? 0 : Math.round(s.bauten.filter(b => !BAUTEN[b.art].deko && !b.arbeit).length * 6 * (s.stufe - 1) + s.raeume.filter(r => r.stand === 2).length * 34 * Math.min(4, s.stufe - 2) + Math.max(0, s.pferde.length - 4) * 20);
/** Abrechnung am Abend: laufende Einnahmen und Gehälter. */
function abrechnung(s: Spielstand, z: string[]) {
  const buch = (n: number, t: string) => { n = Math.round(n); if (n > 0) { geld(s, n); z.push(`${t}: ${n} Taler`); } }, meister = kraft(s, 'meister').length > 0;
  const komfort = (['paddock', 'wasch', 'stueb', 'platz', 'halle'] as Bauart[]).filter(a => zahlBau(s, a)).length;
  buch(s.einsteller.length * (24 + komfort * 3), 'Boxenmiete');
  if (zahlBau(s, 'laden')) buch((45 + Math.min(400, s.ansehen) * 0.3 + zahlBau(s, 'feld') * 15) * (raumFertig(s, 'kueche') ? 2 : 1), 'Hofladen');
  if (zahlBau(s, 'hengst')) buch(s.pferde.filter(p => p.art === 'Hengst' && !istFohlen(p)).length * 45, 'Deckgebühren');
  if (raumFertig(s, 'halle')) buch((60 + schlossSterne(s) * 14) * (kraft(s, 'verwalter').length ? 1.5 : 1), 'Schlossführungen');
  if (raumFertig(s, 'wintergarten')) buch(120, 'Wintergarten');
  const gz = raum(s, 'gaeste'); if (gz?.stand === 2) buch((90 + sterne(gz) * 30) * (kraft(s, 'koch').length ? 1.5 : 1), 'Hotelgäste');
  if (zahlBau(s, 'remise') && kraft(s, 'kutscher').length) buch(95, 'Kutschfahrten'); if (zahlBau(s, 'park')) ruf(s, kraft(s, 'gaertner').length ? 2 : 1);
  for (const e of [...s.einsteller]) { e.froh = klemm(e.froh + (e.versorgt ? 5 : -16) + komfort + (meister ? 3 : 0) - 3); e.versorgt = false; if (e.froh < 20) { s.einsteller = s.einsteller.filter(x => x !== e); z.push(`${e.name} kündigt die Box von ${e.pferd}.`); ruf(s, -2); } }
  const uh = unterhalt(s); if (uh) { geld(s, -Math.min(uh, Math.max(0, Math.floor(s.taler)))); z.push(`Unterhalt für Hof und Schloss: ${uh} Taler`); }
  const l = s.personal.reduce((a, k) => a + lohn(k), 0); if (l) { const da = s.taler >= l; geld(s, -Math.min(l, Math.max(0, Math.floor(s.taler)))); z.push(da ? `Gehälter: ${l} Taler` : 'Das Geld reicht nicht für die Gehälter.');
    const last = s.pferde.length + s.einsteller.length > kraft(s, 'pflege').reduce((a, k) => a + schafft(k), 0);
    for (const k of [...s.personal]) { k.tage++; k.laune = klemm(k.laune + (da ? 1 : -25) + (meister ? 2 : 0) + (k.rolle === 'pflege' && last ? -4 : 0)); if (!k.spezial && k.tage >= 14) { k.spezial = true; k.koennen = Math.min(5, k.koennen + 1); z.push(`${k.name} hat sich weitergebildet und schafft jetzt mehr.`); } kraftGeschichte(k, z); if (k.laune < 10) { s.personal = s.personal.filter(x => x !== k); z.push(`${k.name} kündigt.`); } } }
}
/** Morgen: neue Einsteller, Geburten, Bauarbeiten in Räumen, Dienst des Personals. */
function einstellerKommt(s: Spielstand): string {
  const f = waehle(Object.values(FARBEN).slice(0, 8)), n = waehle(['Frau Sommer', 'Herr Yilmaz', 'Familie Brandt', 'Frau Lind', 'Herr Nowak', 'Frau Ahrens', 'Familie Costa', 'Herr Behrens'].filter(x => !s.einsteller.some(e => e.name === x)));
  const e = { id: 'e' + s.nr++, name: n, pferd: freierName(s, zufall() < 0.5), fell: f[0], maehne: f[1], froh: 60, versorgt: false }; s.einsteller.push(e); return `${n} stellt ${e.pferd} bei uns ein.`;
}
function morgen(s: Spielstand, z: string[]) {
  const jz = jahreszeit(s); s.starts = 0; s.ergebnis = null;
  if (saisonTag(s) === 1) { z.push(`Es wird ${JAHR[jz]}.`); if (jz === 0) s.pferde.forEach(p => { p.alter++; }); }
  if (s.stufe >= 2) {
    const frei = zahlBau(s, 'estall') * 4 - s.einsteller.length, kom = (['paddock', 'wasch', 'stueb', 'platz'] as Bauart[]).filter(a => zahlBau(s, a)).length;
    if (frei > 0 && offen(s, 'einst') && zufall() < 0.5 + kom * 0.12) z.push(einstellerKommt(s));
    if ((s.tag - 1) % 7 === 0 || !s.bewerber.length) neueBewerber(s); if (wochentag(s) === 2 && offen(s, 'markt')) marktAusbau(s); if (wochentag(s) === 5 && offen(s, 'turnier')) z.push('Heute ist Turniertag.');
    if (s.tag > 20 && zufall() < 0.07) { const k = s.bauten.find(b => b.art === 'koppel' && b.ok && !b.arbeit); if (k) { k.ok = false; s.pferde.forEach(p => { p.ort = 'stall'; }); z.push('In der Nacht hat der Sturm einen Koppelzaun umgeworfen.'); } }
    else if (s.tag > 16 && zufall() < 0.06) { const p = waehle(s.pferde); p.bed.sauber = klemm(p.bed.sauber - 30); p.bed.bewegung = klemm(p.bed.bewegung + 25); z.push(`${p.name} ist ausgebüxt und stand morgens in Frau Petersens Garten.`); }
  }
  for (const t of [...s.traechtig]) if (--t.tage <= 0) { s.traechtig = s.traechtig.filter(x => x !== t); const f = fohlen(s, t); if (f) z.push(`${pferd(s, t.stute)!.name} hat ein Fohlen: ${f.name}, ${pferdFarbe(f)}.${linie(f) ? ' Die alte Schlosslinie lebt!' : ''}`); }
  for (const p of s.pferde) if (p.fohlen) { p.fohlen--; if (!p.fohlen) { p.alter = Math.max(3, p.alter); z.push(`${p.name} ist groß genug für die Ausbildung.`); } }
  for (const r of s.raeume) if (r.stand === 1 && --r.rest <= 0) { r.stand = 2; ruf(s, 8); z.push(`${RAEUME[r.id].name} ist restauriert und kann eingerichtet werden.`); }
  dienst(s, true);
  for (const k of kraft(s, 'bereiter')) for (const p of [...s.pferde].filter(q => !istFohlen(q)).sort((a, b) => WERTE.reduce((x, w) => x + b.anlage[w] - b.wert[w] - a.anlage[w] + a.wert[w], 0)).slice(0, Math.ceil(schafft(k) / 2))) { for (const w of WERTE) p.wert[w] = Math.min(p.anlage[w], p.wert[w] + 0.8 + k.koennen * 0.25); p.bed.bewegung = klemm(p.bed.bewegung + 25); }
  if (kraft(s, 'arzt').length) { for (const p of s.pferde) p.bed.gesund = klemm(p.bed.gesund + 15); if (s.pferde.some(p => p.hufe < 30) && s.taler > 200) { geld(s, -schmiedPreis(s)); s.pferde.forEach(p => { p.hufe = 100; }); z.push('Die Tierärztin hat den Hufschmied kommen lassen.'); } }
  if (kraft(s, 'landwirt').length) { for (const b of s.bauten) if (b.art === 'wiese' && b.reif >= 3) { aufgabeZaehlen(s, 'maehen'); s.heu = Math.min(heuMax(s), s.heu + 10); b.reif = 0; } s.heu = Math.min(heuMax(s), s.heu + zahlBau(s, 'feld') * 4); }
  if (kraft(s, 'meister').length) while (s.heu < Math.min(20, heuMax(s) - 5) && s.taler > 400) { geld(s, -HEU_KAUF * 5); s.heu += 5; }
  neueAufgaben(s);
}
function ziele2(s: Spielstand): { k: string; text: string; ok: boolean; stand?: string }[] {
  const an = (n: number) => ({ k: 'ansehen', text: `Ansehen ${n}`, ok: s.ansehen >= n, stand: String(Math.floor(s.ansehen)) }), linien = s.pferde.filter(linie).length;
  if (s.stufe === 2) return [{ k: 'schleife', text: 'Erste Turnierschleife gewonnen', ok: s.schleifen.length > 0 }, { k: 'einst', text: 'Einstellerstall voll belegt', ok: s.einsteller.length >= 4, stand: String(s.einsteller.length) }, an(200), { k: 'gut', text: 'Gutshaus gebaut', ok: zahlBau(s, 'gutshaus') > 0 }];
  if (s.stufe === 3) return [{ k: 'land', text: 'Landesmeisterschaft gewonnen', ok: (s.stat.landesmeister || 0) > 0 }, { k: 'linie', text: 'Ein Fohlen der alten Schlosslinie gezogen', ok: (s.stat.linie || 0) > 0 }, an(300), { k: 'allee', text: 'Allee und Brücke zum Schloss repariert', ok: s.projekte.includes('allee') }];
  const sz = (n: number) => ({ k: 'geschichte', text: `Kapitel „${KAPITEL[n]}“ erlebt`, ok: KAPITELSZENEN.every(k => k[0] !== n || s.gesehen.includes(`k${k[0]}_${k[1]}`)), stand: `${KAPITELSZENEN.filter(k => k[0] === n && s.gesehen.includes(`k${k[0]}_${k[1]}`)).length}` }), fertigR = (id: string) => ({ k: 'raum_' + id, text: `${RAEUME[id].name} restauriert`, ok: raumFertig(s, id) }), meister = Math.max(0, ...s.pferde.map(p => Object.values(p.kunst || {}).filter(v => v >= 100).length));
  if (s.stufe === 4) return [{ k: 'raum', text: 'Fünf Schlossräume restauriert', ok: schlossGrad(s) >= 5, stand: String(schlossGrad(s)) }, { k: 'linie2', text: 'Zwei Pferde der Schlosslinie im Stall', ok: linien >= 2, stand: String(linien) }, { k: 'gross', text: 'Großes Schlossturnier ausgerichtet', ok: (s.stat.fest_schlossturnier || 0) > 0 }, an(400)];
  if (s.stufe === 5) return [sz(5), { k: 'laender', text: 'Vier Länder aus dem Adressbuch besucht', ok: s.laender.length >= 4, stand: String(s.laender.length) }, fertigR('kueche'), { k: 'kunst', text: 'Drei Lektionen gelernt', ok: kunstZahl(s) >= 3, stand: String(kunstZahl(s)) }, an(500)];
  if (s.stufe === 6) return [sz(6), fertigR('adelheid'), { k: 'blaetter', text: 'Acht Tagebuchblätter gefunden', ok: s.blaetter.length >= 8, stand: String(s.blaetter.length) }, { k: 'linie4', text: 'Vier Fohlen der Schlosslinie gezogen', ok: (s.stat.linie || 0) >= 4, stand: String(s.stat.linie || 0) }, an(600)];
  if (s.stufe === 7) return [sz(7), { k: 'welt', text: 'Eine Jahreszeit in der Grand-Prix-Serie auf dem Treppchen beendet', ok: (s.stat.podest_welt || 0) > 0 }, { k: 'meister', text: 'Ein Pferd mit sechs Lektionen', ok: meister >= 6, stand: String(meister) }, fertigR('wintergarten'), an(700)];
  if (s.stufe === 8) return [sz(8), { k: 'blaetter2', text: 'Alle zwölf Tagebuchblätter gefunden', ok: s.blaetter.length >= 12, stand: String(s.blaetter.length) }, { k: 'jubel', text: 'Das Jubiläum gefeiert', ok: (s.stat.fest_jubilaeum || 0) > 0 }, an(800)];
  const u = umschlagStand(s).teil; return [{ k: 'umschlag', text: `Kapitel „${KAPITEL[9]}“ erlebt`, ok: u >= UMSCHLAG.length, stand: `${u} von ${UMSCHLAG.length}` }, ...winterZiel(s), { k: 'farben', text: 'Alle zehn Farben im Zuchtbuch', ok: s.zuchtbuch.length >= 10, stand: String(s.zuchtbuch.length) }, { k: 'sterne', text: '40 Sterne im Schloss', ok: schlossSterne(s) >= 40, stand: String(schlossSterne(s)) }, { k: 'pokale', text: 'Alle fünf Pokale gewonnen', ok: new Set(s.pokale.map(p => p.ebene)).size >= 5, stand: String(new Set(s.pokale.map(p => p.ebene)).size) }, { k: 'erfolge', text: `Alle ${ERFOLGE.length} Erfolge`, ok: s.erfolge.length >= ERFOLGE.length, stand: String(s.erfolge.length) }];
}
function aufstieg(s: Spielstand): boolean { if (s.stufe < 2 || s.stufe >= STUFE_ENDE || ziele2(s).some(z => !z.ok)) return false; s.stufe++; neueBewerber(s); return true; }
const ALLEE_PREIS = 2000;

/** Ergänzt Felder, die ältere Spielstände noch nicht kennen, und entfernt Sonderzeichen aus allen Texten. */
function ergaenze(s: Spielstand): Spielstand {
  const neu = { personal: [], bewerber: [], einsteller: [], schleifen: [], traechtig: [], raeume: [], zuchtbuch: [], projekte: [], aufgaben: [], punkte: 0, starts: 0, feste: {}, ergebnis: null, meldung: '', decke: '#f5f0e4', ...dauerNeu(s) };
  const sauber = (v: unknown): unknown => typeof v === 'string' ? v.replace(/[<>&"]/g, '') : Array.isArray(v) ? v.map(sauber) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, w]) => [k, sauber(w)])) : v;
  return neuesLaden(kuesteLaden(winterLaden(schuleLaden(dorfLaden(parcoursLaden(wesenLaden(rittLaden(nachruestung({ ...neu, ...(sauber(s) as Spielstand), figur: figurSauber(s.figur) })), !Array.isArray(s.zeug))))))));
}
