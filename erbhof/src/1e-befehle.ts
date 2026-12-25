// Jede Änderung am Spielstand ist ein Befehl. Browser und Server führen denselben Code aus, der Server hat das letzte Wort.

/** f = warum es nicht ging, t = Satz für die Meldung, w = Ergebnis für die Oberfläche */
interface Antwort { f?: string; t?: string; w?: unknown }
type Wertart = string | number | boolean | Brief | Handel;
type Befehl = [string, ...Wertart[]];
interface Brief { id: string; art: 'karte' | 'moehren' | 'heu' | 'erloes' | 'patin'; von: string; wert: number; angebot?: string }
interface Handel { id: string; hof: string; von: string; preis: number; pferd: Pferd }

// Nachschlagetabellen ohne geerbte Eigenschaften, damit ein Befehl nie an „toString“ oder „constructor“ gerät
for (const t of [BAUTEN, RAEUME, MOEBEL, STILE, FESTE, STRECKEN, LEKTIONEN, PROJEKTE, TIERE, HUETE, FARBTON, EBENEN, DISZ, ROLLEN, HANDLUNG, MENSCHEN, FARBEN, AUFGABEN] as object[]) Object.setPrototypeOf(t, null);

const MAX_TICKS = 400, TICK = 1.6;
/** Zufall aus dem Spielstand: gleicher Stand, gleiche Folge. */
function wuerfel(s: Spielstand) { zufall = () => { s.saat = (s.saat + 0x6D2B79F5) | 0; let t = Math.imul(s.saat ^ (s.saat >>> 15), 1 | s.saat); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const kurz = (v: unknown, n = 24) => typeof v === 'string' ? v.replace(/[<>&"\u0000-\u001f]/g, '').trim().slice(0, n) : '';
const NAMENSPERRE = ['arsch', 'fick', 'hure', 'nazi', 'hitler', 'penis', 'sex', 'schlampe', 'scheiß', 'scheiss', 'wichs', 'fotze', 'porno', 'fuck', 'shit', 'bitch'];
/** Namen dürfen nur aus Buchstaben, Leerzeichen, Bindestrich und Apostroph bestehen und nichts Beleidigendes enthalten. */
const nameOk = (n: string) => /^[\p{L}][\p{L} '’-]{0,15}$/u.test(n) && !NAMENSPERRE.some(x => n.toLowerCase().replace(/[^\p{L}]/gu, '').includes(x));
const nurWenn = (grund: string | null | false, t: string, w?: unknown): Antwort => grund ? { f: grund } : { t, w };
const zahlR = (v: unknown, a: number, b: number) => typeof v === 'number' && isFinite(v) ? klemm(v, a, b) : a;
const farbeOk = (c: unknown): c is string => typeof c === 'string' && c in FARBTON;

const BEFEHLE: Record<string, (s: Spielstand, ...a: never[]) => Antwort> = {
  zeit: (s, n: number) => { if (s.tut < TUT_ENDE) return { f: 'Noch in der Einführung' }; for (let i = 0; i < Math.floor(zahlR(n, 0, MAX_TICKS)); i++) vergeht(s, TICK); return {}; },
  tu: (s, h: Handlung, id: string, guete: number, id2 = '') => {
    if (!(h in HANDLUNG)) return { f: 'Unbekannt' }; const g = hindernis(s, h, id, id2); if (g) return { f: g };
    return { t: handle(s, h, id, zahlR(guete, 0, 1), id2) };
  },
  schlaf: s => s.tut < TUT_ENDE ? { f: 'Frau Petersen wartet noch.' } : s.min < 1080 ? { f: 'Schlafenszeit ist ab 18 Uhr.' } : { w: schlafen(s) },
  szene: (s, id: string) => { const z = naechsteSzene(s); if (z?.id !== id) return { f: 'Schon gesehen' }; const l = id[0] === 'u' ? umschlagGelesen(s) : ''; s.gesehen.push(id); return l ? { t: l } : {}; },
  folge: (s, id: string, wahl: number) => ({ t: folgeLesen(s, id, zahlR(wahl, 0, 3)) }),
  folge_gib: (s, id: string) => nurWenn(folgeGib(s, id), 'Übergeben.'),
  ereignis: (s, i: number) => ({ t: ereignisWahl(s, zahlR(i, 0, 3)) }),
  tausch: (s, i: number) => { const a = s.aufgaben[i]; if (!a || s.heute.tausch) return { f: 'Morgen wieder' }; s.heute.tausch = true; const alt = a.k; s.aufgaben.splice(i, 1); const andere = s.aufgaben.map(x => x.k); let n = 0; do { s.aufgaben = s.aufgaben.filter(x => andere.includes(x.k)); neueAufgaben(s); } while (s.aufgaben.some(x => x.k === alt) && n++ < 9); return { t: 'Dann eben etwas anderes.' }; },
  tuer: s => { const w = oeffneTuer(s); return w ? { t: geschenkName(w), w } : { f: 'Noch keine Tür offen' }; },
  einstellen: (s, id: string) => { const n = s.bewerber.find(q => q.id === id)?.name; return nurWenn(stelleEin(s, id), `${n} fängt morgen früh an.`); },
  praemie: (s, id: string) => { const k = s.personal.find(x => x.id === id); if (!k || s.taler < 30) return { f: 'Zu wenig Taler' }; geld(s, -30); k.laune = klemm(k.laune + 20); return { t: `${k.name} freut sich.` }; },
  entlassen: (s, id: string) => { s.personal = s.personal.filter(k => k.id !== id); return {}; },
  decken: (s, id: string, v: string) => nurWenn(decken(s, id, v), 'In sechs Tagen kommt ein Fohlen.'),
  tauf: (s, id: string, name: string) => { const p = pferd(s, id), n = kurz(name, 14); if (!p || !nameOk(n)) return { f: 'Dieser Name geht nicht.' }; p.name = n; return { t: `Willkommen, ${n}.` }; },
  verkauf: (s, id: string) => { const p = pferd(s, id); if (!p) return { f: 'Kein Pferd' }; const g = verkaufHindernis(s, p); if (g) return { f: g }; const pr = verkaufsPreis(p); geld(s, pr); s.pferde = s.pferde.filter(q => q !== p); return { t: `${p.name} hat ein neues Zuhause. ${pr} Taler.` }; },
  allee: s => { if (s.stufe !== 3 || s.projekte.includes('allee') || s.taler < ALLEE_PREIS) return { f: 'Geht gerade nicht' }; geld(s, -ALLEE_PREIS); s.projekte.push('allee'); ruf(s, 5); return { t: 'Der Weg zum Schloss ist wieder frei.' }; },
  projekt: (s, id: string) => { const g = projektHindernis(s, id); if (g) return { f: g }; geld(s, -PROJEKTE[id].preis); s.projekte.push(id); ruf(s, 12); return { t: `${PROJEKTE[id].name}: fertig.` }; },
  restaurieren: (s, id: string) => id in RAEUME ? nurWenn(restauriere(s, id), 'Die Restauratoren fangen an.') : { f: 'Unbekannt' },
  turboraum: (s, id: string) => { const r = raum(s, id); if (r?.stand !== 1 || s.gold < 1) return { f: 'Geht gerade nicht' }; s.gold--; r.stand = 2; r.rest = 0; ruf(s, 8); return { t: `${RAEUME[id].name} ist fertig.` }; },
  turbofohlen: (s, id: string) => { const t = s.traechtig.find(x => x.stute === id); if (!t || t.tage < 2 || s.gold < 1) return { f: 'Geht gerade nicht' }; s.gold--; t.tage = 1; return { t: 'Morgen früh ist es so weit.' }; },
  turbo: (s, id: string) => { const b = s.bauten.find(x => x.id === id); if (!b?.arbeit || s.gold < 1) return { f: 'Geht gerade nicht' }; const vor = s.stufe; s.gold--; bauFertig(s, b); return { t: 'Fertig.', w: s.stufe > vor ? s.stufe : 0 }; },
  premium: s => { if (s.stufe < 3 || s.gold < 4 || s.pferde.length + s.traechtig.length >= boxen(s)) return { f: 'Geht gerade nicht' }; s.gold -= 4; const p = neuesPferd(s, { rasse: waehle(['Lipizzaner', 'Friese', 'Araber']), bonus: 10 }); einzug(s, p); s.pferde.push(p); merkeRasse(s, p); return { t: `${p.name} zieht ein.` }; },
  stallrep: (s, id: string) => { const b = s.bauten.find(x => x.id === id && x.art === 'stall'); return b ? nurWenn(stallReparieren(s, b), 'Die Zimmerleute kommen heute Nacht.') : { f: 'Kein Stall' }; },
  setz: (s, art: Bauart, x: number, y: number) => art in BAUTEN && Number.isInteger(x) && Number.isInteger(y) ? nurWenn(baue(s, art, x, y), BAUTEN[art].deko ? 'Steht.' : 'Baustelle eingerichtet. Morgen ist es fertig.') : { f: 'Geht nicht' },
  versetz: (s, id: string, x: number, y: number) => { const b = s.bauten.find(q => q.id === id); if (!b || !Number.isInteger(x) || !Number.isInteger(y) || !passt(s, x, y, b.w, b.h, id)) return { f: 'Hier ist kein Platz.' }; b.x = x; b.y = y; zaehl(s, 'versetzt'); return { t: 'Umgezogen.' }; },
  abriss: (s, id: string) => { const b = s.bauten.find(q => q.id === id); return b ? nurWenn(reissAb(s, b), 'Abgerissen.') : { f: 'Schon weg' }; },
  heukauf: s => { if (s.taler < HEU_KAUF * 5 || s.heu + 5 > heuMax(s)) return { f: 'Geht gerade nicht' }; geld(s, -HEU_KAUF * 5); s.heu += 5; return {}; },
  heuverkauf: s => { if (s.heu < 5) return { f: '5 Ballen nötig' }; geld(s, HEU_VERKAUF * 5); s.heu -= 5; return {}; },
  bestell: (s, k: string) => { const pr = k === 'schmied' ? schmiedPreis(s) : TIERARZT; if (!['schmied', 'arzt'].includes(k) || s.taler < pr || s.bestellt.includes(k)) return { f: 'Geht gerade nicht' }; geld(s, -pr); s.bestellt.push(k); return { t: 'Bestellt für morgen früh.' }; },
  pferdkauf: (s, id: string) => { const p = s.markt.find(q => q.id === id), g = kaufPferd(s, id); if (!g && p) { merkeRasse(s, p); merkeZeichen(s, p); } return nurWenn(g, `${p?.name} zieht ein.`); },
  paket: (s, k: string) => { if (s.sperre) return { f: 'Gesperrt' }; if (k === 'gold') s.gold += 5; else if (k === 'rosebud') s.taler += 500; else if (k === 'motherlode') s.taler += 2500; else return { f: 'Unbekannt' }; return { t: 'Testgutschrift gebucht. Keine Zahlung.' }; },
  farbe: (s, wo: string, c: string, pid = '') => { if (!farbeOk(c)) return { f: 'Unbekannt' }; if (!s.hat.includes(c)) { if (s.gold < 1 || !SHOPFARBEN.includes(c)) return { f: 'Kein Goldhufeisen' }; s.gold--; s.hat.push(c); } if (wo === 'jacke') { s.jacke = c; return {}; } if (wo === 'decke' && !pid) s.decke = c; for (const p of s.pferde) if (!pid || p.id === pid) if (wo === 'decke') p.decke = c; else p.halfter = c; return {}; },
  hut: (s, h: string) => { if (h && !s.huete.includes(h)) return { f: 'Noch nicht gefunden' }; s.hut = h; return {}; },
  sperre: (s, an: boolean) => { s.sperre = !!an; return {}; },
  moebel_kauf: (s, id: string, art: string, stil: Stil) => {
    const r = raum(s, id), m = MOEBEL[art]; if (r?.stand !== 2 || !m || !(stil in STILE) || r.moebel.length >= 24) return { f: 'Geht nicht' }; const k = 'moebel:' + art; if (m.frei && !s.frei.includes(k)) return { f: 'Noch nicht verdient' }; if (s.gratis[k]) s.gratis[k]--; else if (s.taler < m.preis) return { f: 'Zu wenig Taler' }; else geld(s, -m.preis);
    const n = r.moebel.length; r.moebel.push({ art, stil, x: 200 + n * 173 % 640, y: m.wand ? 150 : art === 'teppich' ? 500 : 420 + n * 37 % 130 }); return { t: `${m.name} aufgestellt.`, w: n };
  },
  moebel_zieh: (s, id: string, i: number, x: number, y: number) => { const m = raum(s, id)?.moebel[i]; if (!m) return { f: 'Geht nicht' }; m.x = Math.round(zahlR(x, 60, 940)); m.y = Math.round(MOEBEL[m.art].wand ? zahlR(y, 95, 250) : zahlR(y, 385, 590)); return {}; },
  moebel_weg: (s, id: string, i: number) => { const r = raum(s, id), m = r?.moebel[i]; if (!r || !m) return { f: 'Geht nicht' }; geld(s, Math.floor(MOEBEL[m.art].preis / 2)); r.moebel.splice(i, 1); return {}; },
  raum_stil: (s, id: string, stil: Stil) => { const r = raum(s, id); if (!r || !(stil in STILE)) return { f: 'Geht nicht' }; r.stil = stil; return {}; },
  // ---- Gemeinsame Welt
  gruss: (s, hof: string, art: string) => { const id = kurz(hof, 40); if (s.gruesse.tag !== s.tag) s.gruesse = { tag: s.tag, an: [] }; if (!id || s.gruesse.an.includes(id)) return { f: 'Heute schon gegrüßt' }; if (s.gruesse.an.length >= 8) return { f: 'Für heute ist die Post weg' }; if (!(art in GRUSS)) return { f: 'Unbekannt' }; if (art === 'heu') { if (s.heu < 3) return { f: '3 Ballen nötig' }; s.heu -= 3; } if (art === 'moehren') { if (s.taler < 5) return { f: '5 Taler nötig' }; geld(s, -5); } s.gruesse.an.push(id); zaehl(s, 'gruss'); if (s.gruesse.an.length <= 3) ruf(s, 1); return { t: `${GRUSS[art][0]} ist unterwegs.` }; },
  brief: (s, b: Brief) => { if (!b || s.briefe.includes(b.id)) return { f: 'Schon gelesen' }; s.briefe.push(b.id); if (s.briefe.length > 120) s.briefe.shift(); const von = kurz(b.von, 16) || 'Jemand';
    if (b.art === 'erloes') { const a = s.angebote.find(x => x.id === b.angebot); if (!a) return { f: 'Unbekanntes Angebot' }; s.angebote = s.angebote.filter(x => x !== a); geld(s, a.preis); return { t: `${von} hat ${a.pferd.name} gekauft: ${a.preis} Taler.` }; }
    for (const p of s.pferde) p.bed.laune = klemm(p.bed.laune + (b.art === 'moehren' ? 8 : 4)); if (b.art === 'heu') s.heu += 3; return { t: `${von}: ${GRUSS[b.art]?.[1] || 'Viele Grüße!'}` }; },
  anbieten: (s, id: string, preis: number) => { const p = pferd(s, id); if (!p) return { f: 'Kein Pferd' }; const g = verkaufHindernis(s, p); if (g) return { f: g }; if (s.angebote.length >= 3) return { f: 'Drei Angebote sind genug' }; const pr = Math.round(zahlR(preis, ...preisRahmen(p)) / 10) * 10; s.pferde = s.pferde.filter(q => q !== p); s.angebote.push({ id: 'h' + s.nr++, pferd: p, preis: pr }); return { t: `${p.name} steht für ${pr} Taler im Talmarkt.` }; },
  zurueck: (s, id: string) => { const a = s.angebote.find(x => x.id === id); if (!a) return { f: 'Schon verkauft' }; if (s.pferde.length + s.traechtig.length >= boxen(s)) return { f: 'Keine Box frei' }; s.angebote = s.angebote.filter(x => x !== a); s.pferde.push(a.pferd); return { t: `${a.pferd.name} ist wieder zu Hause.` }; },
  kaufe: (s, h: Handel) => { const g = handelHindernis(s, h); if (g) return { f: g }; const p: Pferd = { ...pferdSauber(h.pferd), id: 'p' + s.nr++, ort: 'stall', bindung: 5 }; einzug(s, p); geld(s, -Math.round(h.preis)); s.pferde.push(p); merkeRasse(s, p); merkeZeichen(s, p); zaehl(s, 'handel'); return { t: `${p.name} zieht ein.` }; },
  verein: (s, n: string) => { if (n && !VEREINE.includes(n)) return { f: 'Unbekannter Verein' }; s.verein = n; return { t: n ? `Du reitest jetzt für den ${n}.` : 'Verein verlassen.' }; },
  woche: (s, n: number) => { if (!Number.isInteger(n) || n <= s.woche.n || n > 9999) return { f: 'Schon gezählt' }; s.woche = { n, z: 0 }; return {}; },
  talwoche: (s, n: number) => { const f = TALWOCHEN[n - 1]; if (!f || s.tut < TUT_ENDE || !talwocheOffen(s).includes(n)) return { f: 'Noch nicht offen' }; if (talwocheLaeuft(s)) return { f: 'Erst die laufende Talwoche beenden' }; s.folgen.push({ id: f.id, teil: 0, neu: true, basis: 0, ab: s.tag }); return {}; },
  talziel: (s, n: number) => { if (n !== s.talStufe + 1 || !TALZIELE[n - 1]) return { f: 'Schon abgeholt' }; s.talStufe = n; geld(s, 60 + n * 30); s.gold++; ruf(s, 3); return { t: `${TALZIELE[n - 1][0]}: ${60 + n * 30} Taler und ein Goldhufeisen.` }; },
} as Record<string, (s: Spielstand, ...a: never[]) => Antwort>;

function fuehreAus(s: Spielstand, b: Befehl): Antwort {
  const f = Object.prototype.hasOwnProperty.call(BEFEHLE, b[0]) ? BEFEHLE[b[0]] : null; if (!f) return { f: 'Unbekannter Befehl' };
  const g = sperre(s, b); if (g) return { f: g };
  wuerfel(s); s.meldung = ''; s.ergebnis = null; const a = f(s, ...(b.slice(1) as never[])); if (s.tut < TUT_ENDE && tutorialWeiter(s)) a.w = true; nachlauf(s); return a;
}
const summe32 = (t: string): number => { let h = 0x811c9dc5; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 0x01000193); return h >>> 0; };
/** Text eines Standes mit sortierten Feldern: gleich, egal in welcher Reihenfolge er entstanden ist. */
const geordnet = (v: unknown): string => {
  if (Array.isArray(v)) return '[' + v.map(geordnet).join() + ']'; if (!v || typeof v !== 'object') return JSON.stringify(v) ?? 'null';
  const o = v as Record<string, unknown>; return '{' + Object.keys(o).filter(k => o[k] !== undefined).sort().map(k => JSON.stringify(k) + ':' + geordnet(o[k])).join() + '}';
};
const standSumme = (s: Spielstand) => summe32(geordnet(s));

/** Gleiche Zeitbefehle hintereinander werden für die Leitung zu einem Eintrag mit Anzahl. */
function packe(l: Befehl[]): Befehl[] { const r: Befehl[] = []; for (const b of l) { const v = r[r.length - 1]; if (b[0] === 'zeit' && v?.[0] === 'zeit' && v[1] === b[1]) v[2] = (v[2] as number) + 1; else r.push(b[0] === 'zeit' ? ['zeit', b[1], 1] : b); } return r; }
function entpacke(l: Befehl[]): Befehl[] { const r: Befehl[] = []; for (const b of l) if (b[0] === 'zeit') for (let i = Math.floor(zahlR(b[2] ?? 1, 0, 2000)); i > 0; i--) r.push(['zeit', b[1]]); else r.push(b); return r; }
/** Handlungen mit Minispiel. Wer dort eine eigene Leistung meldet, muss auch gespielt haben. */
const MIT_SPIEL = new Set<string>(['putzen', 'ausritt', 'boden', 'turnier', 'fest', 'kunst', 'reise', 'freiarbeit']);
/** So viele echte Sekunden vergehen mindestens, bis ein Mensch diesen Befehl geben kann. Der Server rechnet damit gegen Zeitraffer. */
const mindestZeit = (b: Befehl): number => b[0] === 'zeit' ? zahlR(b[1], 0, MAX_TICKS) / 4 : b[0] === 'tu' ? MIT_SPIEL.has(b[1] as string) && b[3] !== .5 ? 5 : .8 : b[0] === 'schule' ? b[4] !== .5 ? 5 : .8 : b[0] === 'patendienst' ? b[3] !== 'pflege' && b[4] !== .5 ? 5 : .8 : b[0] === 'schlaf' || b[0] === 'bahn' ? 2 : b[0] === 'absitzen' ? zahlR(b[1], 0, RITT_VOLL) / RITT_TEMPO : b[0] === 'parcoursritt' ? Math.min(180, String((b[2] as unknown as Spur)?.w || '').length / 2 / SPUR_TAKT) : b[0] === 'gefallen' && b[2] === 'ab' || b[0] === 'dorfszene' ? 1 : .05;

// ---------------------------------------------------------------- Das Tal: Karten der Höfe, gemeinsame Ziele, Vereine, Handel

const SHOPFARBEN = ['#2f6fb0', '#c0392b', '#2f8a5b', '#7b4fa3', '#e0559a', '#2b2b30'];
const GRUSS: Record<string, [string, string, string]> = { karte: ['Die Karte', 'Viele Grüße von meinem Hof an deinen!', 'kostenlos'], moehren: ['Ein Bund Möhren', 'Ein Bund Möhren für deine Pferde.', '5 Taler'], heu: ['Das Heu', 'Drei Ballen Heu, falls es knapp wird.', '3 Ballen'] };
const SAETZE = ['Hallo zusammen!', 'Schönes Pferd!', 'Wer reitet mit?', 'Glückwunsch!', 'Danke!', 'Mir nach!', 'Tolle Farbe.', 'Bis morgen!', 'Viel Glück beim Turnier!', 'Schaut mal auf meinem Hof vorbei.'];
const VEREINE = ['Mondsilber', 'Morgentau', 'Donnerhuf', 'Apfelschimmel', 'Lindenallee', 'Nordwind', 'Silberbach', 'Goldhafer', 'Nebelmoor', 'Wildrose', 'Sternschnuppe', 'Hufschlag'].map(n => 'Reitverein ' + n);
Object.setPrototypeOf(GRUSS, null);
/** Gemeinsame Ziele laufen nicht ab. Ist eines erreicht, beginnt das nächste. [Name, Text] */
const TALZIELE: [string, string][] = [['Ein Brunnen für den Dorfplatz', 'Alle Taten auf allen Höfen zählen zusammen.'], ['Bänke am Fluss', 'Für die, die nur zusehen wollen.'], ['Neue Glocke für die Kirche', 'Die alte hatte einen Sprung und eine Meinung.'], ['Ein Dach für den Schulhof', 'Die Klasse 3b hat es gezeichnet.'], ['Laternen auf der Dorfstraße', 'Damit man abends noch nach Hause findet.'], ['Ein Storchennest auf dem Rathaus', 'Der Storch hat schon zugesagt.'], ['Die alte Mühle', 'Sie dreht sich wieder.'], ['Ein Bootssteg', 'Mit Platz für drei Boote und eine Angel.'], ['Das Dorfmuseum', 'Alle Fundstücke bekommen eine Vitrine.'], ['Ein Bahnhof für die Kleinbahn', 'Herr Tamm fährt die erste Runde.'], ['Obstbäume entlang der Straße', 'Wer vorbeikommt, darf pflücken.'], ['Die Freilichtbühne', 'Eröffnet mit einem Stück über einen Drachen.']];
const talGrenze = (n: number, hoefe: number) => Math.round(40 * n * (n + 1) / 2 * (1 + (Math.max(1, hoefe) - 1) * .7));
const talErreicht = (summe: number, hoefe: number) => { let n = 0; while (n < TALZIELE.length && summe >= talGrenze(n + 1, hoefe)) n++; return n; };
const preisRahmen = (p: Pferd): [number, number] => [Math.round(verkaufsPreis(p) * .5), Math.round(verkaufsPreis(p) * 2.5)];
const wertung = (p: Pferd): number => istFohlen(p) ? 0 : Math.round((Object.keys(DISZ) as Disz[]).filter(d => d !== 'schau').reduce((a, d) => Math.max(a, eignung(p, d)), 0) * 10 + (p.siege || 0) * 12 + Object.values(p.kunst || {}).filter(v => v >= 100).length * 15);
interface Karte { /** Fohlen, für die ein anderer Hof Patin ist */ paten?: Patenkind[]; id: string; name: string; stufe: number; tag: number; ansehen: number; bild: { jacke: string; haar: string; haut: string; hut: string } & FigurWahl; pferde: (Pick<Pferd, 'id' | 'name' | 'rasse' | 'art' | 'fell' | 'maehne' | 'blesse' | 'socken' | 'halfter' | 'groesse'> & { zeichen?: Abzeichen; fohlen?: number; zeug?: Partial<Zeug>; frisur?: Frisur; decke?: string; w: number })[]; bauten: [string, number, number, number, number, number][]; raeume: string[]; projekte: string[]; tiere: string[]; sterne: number; pokale: number; funde: number; geschichten: number; taten: number; woche: [number, number]; verein: string; angebote: Angebot[]; zeit?: number }
const kartenPferd = (p: Pferd): Karte['pferde'][number] => ({ id: p.id, name: p.name, rasse: p.rasse, art: p.art, fell: p.fell, maehne: p.maehne, blesse: p.blesse, socken: p.socken, halfter: p.halfter, groesse: p.groesse, ...(p.zeichen ? { zeichen: p.zeichen } : {}), ...(p.fohlen ? { fohlen: p.fohlen } : {}), ...zeugKarte(p), w: wertung(p) });
/** Die sechs besten Pferde des Hofs. Das gerade gerittene ist immer dabei. */
function kartenPferde(s: Spielstand): Pferd[] { const l = [...s.pferde].sort((a, b) => wertung(b) - wertung(a)), r = l.findIndex(p => p.id === s.ritt?.p); if (r > 5) l[5] = l[r]; return l.slice(0, 6); }
/** Was andere vom eigenen Hof sehen. Nichts darüber hinaus verlässt den Spielstand. */
const karte = (s: Spielstand, id: string): Karte => ({ id, ...(patenkinder(s).length ? { paten: patenkinder(s) } : {}), name: s.name, stufe: s.stufe, tag: s.tag, ansehen: Math.floor(s.ansehen), bild: { jacke: s.jacke, haar: s.haar, haut: s.haut, hut: s.hut, ...s.figur }, pferde: kartenPferde(s).map(kartenPferd), bauten: s.bauten.map(b => [b.art, b.x, b.y, b.w, b.h, b.ok && !b.arbeit ? 1 : 0]), raeume: s.raeume.filter(r => r.stand === 2).map(r => r.id), projekte: s.projekte, tiere: s.tiere, sterne: schlossSterne(s), pokale: s.pokale.length, funde: s.funde.length, geschichten: dorfFolgen(s), taten: s.taten, woche: [s.woche.n, s.woche.z], verein: s.verein, angebote: s.angebote });
/** Daten anderer Spieler sind fremde Daten: Form prüfen, Texte säubern, Zahlen begrenzen. */
function karteSauber(k: unknown): Karte | null {
  try {
    const q = k as Karte, f = (c: unknown, d: string) => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c) ? c : d, n = (v: unknown, a: number, b: number) => Math.round(zahlR(v, a, b)), name = kurz(q.name, 16); if (!name || !Array.isArray(q.bauten) || !Array.isArray(q.pferde)) return null;
    return { id: kurz(q.id, 60), ...(Array.isArray(q.paten) && q.paten.length ? { paten: q.paten.slice(0, 4).map(patenkindSauber) } : {}), name: nameOk(name) ? name : 'Nachbarhof', stufe: n(q.stufe, 1, 9), tag: n(q.tag, 1, 99999), ansehen: n(q.ansehen, 0, 999), bild: { jacke: f(q.bild?.jacke, '#2f6fb0'), haar: f(q.bild?.haar, '#5a3a22'), haut: f(q.bild?.haut, '#eebf9b'), hut: q.bild?.hut in HUETE ? q.bild.hut : '', ...figurSauber(q.bild) },
      pferde: q.pferde.slice(0, 6).map(p => ({ ...pferdAussehen(p as unknown as Pferd), w: n(p.w, 0, 2000) })), bauten: q.bauten.slice(0, 160).filter(b => Array.isArray(b) && b[0] in BAUTEN).map(b => [b[0], n(b[1], 0, 41), n(b[2], 0, 13), n(b[3], 1, 5), n(b[4], 1, 4), b[5] ? 1 : 0]), raeume: (q.raeume || []).filter(r => r in RAEUME), projekte: (q.projekte || []).filter(x => x === 'allee' || x in PROJEKTE), tiere: (q.tiere || []).filter(t => t in TIERE),
      sterne: n(q.sterne, 0, 45), pokale: n(q.pokale, 0, 999), funde: n(q.funde, 0, 60), geschichten: n(q.geschichten, 0, 99), taten: n(q.taten, 0, 1e6), woche: [n(q.woche?.[0] ?? 0, 0, 9999), n(q.woche?.[1] ?? 0, 0, 1e6)], verein: VEREINE.includes(q.verein) ? q.verein : '', angebote: (Array.isArray(q.angebote) ? q.angebote : []).slice(0, 3).map(a => ({ id: kurz(a.id, 12), preis: n(a.preis, 10, 99999), pferd: pferdSauber(a.pferd) })), zeit: n(q.zeit, 0, 9e15) };
  } catch { return null; }
}
const pferdAussehen = (p: Pferd) => { const f = (c: unknown, d: string) => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c) ? c : d, z = p.zeichen, na = kurz(p.name, 14); return { id: /^p\d{1,7}$/.test(p.id) ? p.id : 'p0', name: nameOk(na) ? na : 'Pferd', rasse: ALLE_RASSEN().includes(p.rasse) ? p.rasse : 'Freizeitpferd', art: (['Stute', 'Wallach', 'Hengst'] as const).find(a => a === p.art) || 'Stute', fell: f(p.fell, '#a9562b'), maehne: f(p.maehne, '#c98a4b'), blesse: !!p.blesse, socken: !!p.socken, halfter: f(p.halfter, '#c0392b'), groesse: zahlR(p.groesse, .7, 1.2), ...(z && Array.isArray(z.beine) ? { zeichen: { kopf: Math.round(zahlR(z.kopf, 0, 4)), beine: [0, 1, 2, 3].map(i => zahlR(z.beine[i], 0, 1)), muster: Math.round(zahlR(z.muster, 0, 4)) } } : {}), ...(p.fohlen ? { fohlen: Math.round(zahlR(p.fohlen, 0, 10)) } : {}), ...zeugKarte(p) }; };
function pferdSauber(p: Pferd): Pferd {
  const z = (o: Partial<Record<Wert, number>> | undefined, m = 0) => Object.fromEntries(WERTE.map(w => [w, Math.round(zahlR(o?.[w], m, 99))])) as Record<Wert, number>, g = p.gene, q = (v: unknown) => Math.round(zahlR(v, 0, 2)), an = z(p.anlage, 20), we = z(p.wert, 5); for (const w of WERTE) we[w] = Math.min(we[w], an[w]);
  const ah = (a: Ahne | undefined, tief = 1): Ahne | undefined => a && { name: kurz(a.name, 14) || 'Unbekannt', farbe: a.farbe in FARBEN ? a.farbe : 'Fuchs', ...(tief && a.mu ? { mu: ah(a.mu, 0) } : {}), ...(tief && a.va ? { va: ah(a.va, 0) } : {}) }; const ku = Object.fromEntries(Object.keys(LEKTIONEN).filter(l => p.kunst?.[l]).map(l => [l, Math.round(zahlR(p.kunst![l], 0, 100))]));
  const b = pferdAussehen(p), charakter = ['mutig', 'schreckhaft', 'verspielt', 'stur', 'verschmust'].includes(p.charakter) ? p.charakter : 'mutig'; delete b.zeug; delete b.frisur; delete b.decke; // Das Sattelzeug bleibt beim alten Hof, das Wesen kommt mit
  return { ...b, wesen: wesenSauber(p.wesen, b.name + b.fell, charakter), zeug: { ...HOFZEUG }, frisur: 'offen', alter: Math.round(zahlR(p.alter, 0, 30)), charakter, bed: bed(75, 75, 70, 65, 70, 90), bindung: 5, hufe: Math.round(zahlR(p.hufe, 20, 100)), wert: we, anlage: an, ort: 'stall', ...(g ? { gene: gen(q(g.e), q(g.a), q(g.c), q(g.m)) } : {}), ...(p.mutter ? { mutter: ah(p.mutter) } : {}), ...(p.vater ? { vater: ah(p.vater) } : {}), ...(p.siege ? { siege: Math.round(zahlR(p.siege, 0, 999)) } : {}), ...(Object.keys(ku).length ? { kunst: ku } : {}), ...schulMit(p) } as Pferd;
}
const handelHindernis = (s: Spielstand, h: Handel): string | null => !h?.pferd ? 'Schon verkauft' : s.stufe < 2 ? 'Ab dem Reiterhof' : s.pferde.length + s.traechtig.length >= boxen(s) ? 'Keine Box frei' : !(h.preis >= 10 && h.preis <= 99999) ? 'Falscher Preis' : s.taler < h.preis ? 'Zu wenig Taler' : null;
