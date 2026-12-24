// Jedes Pferd ein Charakter: Vorlieben und was man davon weiß, Freundschaft und Rang, Eigenwille im Sattel, Freiarbeit, Sattelkammer und Kapitel 9.
// Vorlieben liegen paarweise beieinander, darum grenzt auch ein falscher Versuch ein. Niemand muss länger als drei Tage raten.

type Leckerli = 'moehre' | 'apfel' | 'banane' | 'keks' | 'minze' | 'hagebutte';
type Stelle = 'stirn' | 'ohr' | 'maehne' | 'widerrist' | 'bauch' | 'kruppe';
type Eigenart = 'eilig' | 'muede' | 'neugierig' | 'wasserscheu';
type Vorliebe = 'leckerli' | 'stelle' | 'gelaende' | 'wetter' | 'bah';
/** staerke: wie sehr sich die Eigenart im Sattel zeigt, rang: Platz in der Herde. Beide 0 bis 100. */
interface Wesen { leckerli: Leckerli; bah: Leckerli; stelle: Stelle; gelaende: Revier; wetter: Wetter; art: Eigenart; staerke: number; rang: number }
type Zeugart = 'sattel' | 'trense' | 'schabracke' | 'gamaschen' | 'halfter';
type Zeug = Record<Zeugart, string>;
/** wissen: je Vorliebe ein Bit für jede Möglichkeit, die schon ausscheidet. folgt: wie weit das Pferd den Menschen als Chef anerkennt, 0 bis 100. decke: Farbe der Hofschabracke. */
interface Pferd { wesen: Wesen; wissen?: Partial<Record<Vorliebe, number>>; folgt?: number; zeug: Zeug; frisur: Frisur; decke?: string; gesattelt?: boolean }
interface Vater { wesen?: Wesen }
/** zeug: was in der Sattelkammer hängt, herde: wie oft zwei Pferde zusammen auf der Koppel standen („p1-p2“), umschlag: Stand von Kapitel 9 */
interface Spielstand { zeug: string[]; herde: Record<string, number>; umschlag?: { teil: number; neu: boolean; basis: number; ab: number } }
/** l Leckerli, k Kraulen, z zugesehen, f Freiarbeit, lieb: Vorlieben, die heute schon Freude gemacht haben */
interface Tagwerk { l?: number; k?: number; z?: number; f?: number; lieb?: Vorliebe[] }
interface Heute { wesen?: Record<string, Tagwerk>; frage?: boolean; neues?: string[] }

// ---------------------------------------------------------------- Vorlieben

const LECKERLI: Record<Leckerli, { name: string; preis: number }> = { moehre: { name: 'Möhre', preis: 2 }, apfel: { name: 'Apfel', preis: 2 }, banane: { name: 'Banane', preis: 3 }, keks: { name: 'Haferkeks', preis: 3 }, minze: { name: 'Pfefferminz', preis: 3 }, hagebutte: { name: 'Hagebutte', preis: 2 } };
/** Alle Möglichkeiten. Je zwei hintereinander gehören zusammen. */
const WAHL: Record<Vorliebe, readonly string[]> = {
  leckerli: ['moehre', 'apfel', 'banane', 'keks', 'minze', 'hagebutte'], bah: ['moehre', 'apfel', 'banane', 'keks', 'minze', 'hagebutte'], stelle: ['stirn', 'ohr', 'maehne', 'widerrist', 'bauch', 'kruppe'],
  gelaende: ['dorf', 'fluss', 'wald', 'ruine'], wetter: ['sonne', 'schnee', 'wolken', 'nebel', 'regen', 'gewitter'],
};
const WAHL_NAME: Record<string, string> = { moehre: 'Möhre', apfel: 'Apfel', banane: 'Banane', keks: 'Haferkeks', minze: 'Pfefferminz', hagebutte: 'Hagebutte', stirn: 'Stirn', ohr: 'Hinterm Ohr', maehne: 'Mähnenkamm', widerrist: 'Widerrist', bauch: 'Bauch', kruppe: 'Kruppe', dorf: 'Dorf', fluss: 'Fluss', wald: 'Wald', ruine: 'Alte Warte', sonne: 'Sonne', schnee: 'Schnee', wolken: 'Wolken', nebel: 'Nebel', regen: 'Regen', gewitter: 'Gewitter' };
const VORLIEBE_NAME: Record<Vorliebe, string> = { leckerli: 'Lieblingsleckerli', stelle: 'Kraulstelle', gelaende: 'Lieblingsgelände', wetter: 'Lieblingswetter', bah: 'Mag gar nicht' };
/** Was ein Fehlversuch verrät, je Paar. */
const NICHT: Record<Exclude<Vorliebe, 'bah'>, string[]> = { leckerli: ['Saftiges ist es nicht.', 'Süßes ist es nicht.', 'Würziges ist es nicht.'], stelle: ['Am Kopf ist es nicht.', 'Oben am Hals ist es nicht.', 'Weiter hinten ist es nicht.'], gelaende: ['Lieber dorthin, wo es still ist.', 'Lieber dorthin, wo etwas los ist.'], wetter: ['Helles Wetter ist es nicht.', 'Graues Wetter ist es nicht.', 'Nasses Wetter ist es nicht.'] };
const SAGT: Record<Vorliebe, { genau: string[]; nah: string[]; fern: string[] }> = {
  leckerli: { genau: ['{p} schließt die Augen und kaut ganz langsam.', '{p} sucht danach alle deine Taschen ab. Auch die ohne Leckerli.', '{p} brummt so tief, dass der Eimer mitbrummt.'], nah: ['{p} kaut, nickt und schaut, ob noch etwas Ähnliches kommt.', '{p} leckt dir die Hand sauber.'], fern: ['{p} kaut höflich.', '{p} frisst es, weil es nun mal da ist.', '{p} kaut und schaut dabei aus dem Fenster.'] },
  bah: { genau: ['{p} zieht die Oberlippe hoch und spuckt es dir auf den Schuh.', '{p} lässt es fallen und schiebt es mit der Nase weit weg.'], nah: [], fern: [] },
  stelle: { genau: ['{p} schließt die Augen. Die Unterlippe wird immer länger.', '{p} lehnt sich mit dem ganzen Gewicht an deine Hand.'], nah: ['{p} schiebt sich ein Stück weiter. Du bist dicht dran.', '{p} dreht den Hals. Ganz knapp daneben.'], fern: ['{p} steht still und wartet, was das werden soll.', '{p} zuckt mit dem Fell, als säße da eine Fliege.'] },
  gelaende: { genau: ['{p} spitzt die Ohren und will gar nicht mehr nach Hause.', '{p} schnaubt ab und wird mit jedem Schritt größer.'], nah: ['{p} geht gern hier, schaut aber immer wieder über die Schulter.'], fern: ['{p} geht brav mit. Mehr nicht.'] },
  wetter: { genau: ['{p} hebt die Nase in den Wind und steht da wie auf einem Gemälde.', '{p} macht einen Hüpfer, einfach so.'], nah: ['{p} blinzelt nach oben, als fehle noch eine Kleinigkeit.'], fern: ['{p} dreht dem Wetter den Hintern zu.', '{p} nimmt das Wetter zur Kenntnis.'] },
};
/** Freude über eine Vorliebe, einmal am Tag: Laune und Bindung. */
const FREUDE: Record<Vorliebe, [number, number]> = { leckerli: [10, 2], stelle: [8, 1.8], gelaende: [6, 1.5], wetter: [4, 1], bah: [0, 0] };
const NASCHEN = 2, KRAULEN = 2;
const EIGENART_INFO: Record<Eigenart, [string, string]> = { eilig: ['Eilig', 'Will nach vorn und hat den Weg schon im Kopf.'], muede: ['Gemütlich', 'Findet, dass Schritt eine vollwertige Gangart ist.'], neugierig: ['Neugierig', 'Muss an jeder Hecke nachsehen, was dahinter ist.'], wasserscheu: ['Wasserscheu', 'Traut keiner Pfütze, deren Boden man nicht sieht.'] };
const EIGENARTEN = Object.keys(EIGENART_INFO) as Eigenart[], NEIGUNG: Record<string, Eigenart> = { mutig: 'eilig', schreckhaft: 'wasserscheu', verspielt: 'neugierig', stur: 'muede' };
for (const t of [LECKERLI, WAHL, WAHL_NAME, EIGENART_INFO, SAGT, NICHT] as object[]) Object.setPrototypeOf(t, null);

/** Die beiden vom ersten Tag sind auf jedem Hof dieselben, denn Kapitel 9 erzählt von ihnen. */
const WESEN_FEST: Record<string, Wesen> = {
  p1: { leckerli: 'apfel', bah: 'minze', stelle: 'widerrist', gelaende: 'fluss', wetter: 'sonne', art: 'muede', staerke: 45, rang: 78 },
  p2: { leckerli: 'banane', bah: 'hagebutte', stelle: 'kruppe', gelaende: 'wald', wetter: 'schnee', art: 'neugierig', staerke: 85, rang: 34 },
};
/** Was nicht zusammenpasst, wird passend gemacht: Wasserscheue lieben keinen Regen, und niemand verabscheut, was er fast am liebsten mag. */
function stimmig(w: Wesen, saat: string, charakter: string): Wesen {
  const paar = WAHL.leckerli.indexOf(w.leckerli) >> 1; if (WAHL.bah.indexOf(w.bah) >> 1 === paar) w.bah = WAHL.bah.filter((_, i) => i >> 1 !== paar)[tagWurf(0, saat + 'bah', 4)] as Leckerli;
  if (w.art === 'wasserscheu') { if (w.gelaende === 'fluss') w.gelaende = 'wald'; if (w.wetter === 'regen' || w.wetter === 'gewitter') w.wetter = 'sonne'; } if (w.wetter === 'gewitter' && charakter === 'schreckhaft') w.wetter = 'nebel'; return w;
}
/** Das Wesen folgt allein aus Kennung und Aussehen, ohne den Zufall des Spielstands. So bekommen alte Stände überall dasselbe. */
function wesenAus(saat: string, charakter: string): Wesen {
  const w = (was: string, n: number) => tagWurf(0, saat + was, n), aus = (v: Vorliebe) => WAHL[v][w(v, WAHL[v].length)] as never;
  return stimmig({ leckerli: aus('leckerli'), bah: aus('bah'), stelle: aus('stelle'), gelaende: aus('gelaende'), wetter: aus('wetter'), art: w('neigung', 2) && NEIGUNG[charakter] || EIGENARTEN[w('art', 4)], staerke: 35 + w('staerke', 61), rang: 5 + w('rang', 91) }, saat, charakter);
}
const wesenSaat = (p: Pick<Pferd, 'id' | 'name' | 'fell'>) => p.id + p.name + p.fell;
/** Gibt einem neuen Pferd Wesen, einfaches Sattelzeug und offene Mähne. */
const mitWesen = (p: Omit<Pferd, 'wesen' | 'zeug' | 'frisur'>): Pferd => Object.assign(p, { wesen: WESEN_FEST[p.id] ? { ...WESEN_FEST[p.id] } : wesenAus(wesenSaat(p), p.charakter), zeug: { ...HOFZEUG }, frisur: 'offen' as Frisur });
/** Jede Eigenschaft kommt zur Hälfte von der Mutter, zur Hälfte vom Vater. Stärke und Rang liegen dazwischen. */
function erbWesen(p: Omit<Pferd, 'wesen' | 'zeug' | 'frisur'>, m: Pferd, v: Vater): Wesen {
  const saat = wesenSaat(p), a = m.wesen, b = v.wesen || wesenAus(v.name, 'mutig'), h = <K extends keyof Wesen>(k: K): Wesen[K] => (tagWurf(0, saat + 'erbe' + k, 2) ? a : b)[k], mitte = (k: 'staerke' | 'rang') => klemm(Math.round((a[k] + b[k]) / 2) + tagWurf(0, saat + k, 21) - 10, 5, 100);
  return stimmig({ leckerli: h('leckerli'), bah: h('bah'), stelle: h('stelle'), gelaende: h('gelaende'), wetter: h('wetter'), art: h('art'), staerke: mitte('staerke'), rang: mitte('rang') }, saat, p.charakter);
}
/** Ein Wesen aus fremder Hand oder altem Stand: Was nicht lesbar ist, wird neu bestimmt. */
function wesenSauber(q: Partial<Wesen> | undefined, saat: string, charakter: string): Wesen {
  const n = wesenAus(saat, charakter); if (!q || typeof q !== 'object') return n; const aus = <K extends 'leckerli' | 'bah' | 'stelle' | 'gelaende' | 'wetter'>(k: K): Wesen[K] => WAHL[k].includes(q[k] as string) ? q[k]! : n[k], z = (k: 'staerke' | 'rang') => typeof q[k] === 'number' ? Math.round(zahlR(q[k], 0, 100)) : n[k];
  return { leckerli: aus('leckerli'), bah: aus('bah'), stelle: aus('stelle'), gelaende: aus('gelaende'), wetter: aus('wetter'), art: EIGENARTEN.includes(q.art!) ? q.art! : n.art, staerke: z('staerke'), rang: z('rang') };
}

// ---- Wissen: was die Spielerin schon herausgefunden hat

const ALLE_BITS = (v: Vorliebe) => (1 << WAHL[v].length) - 1;
/** Was nach allen Versuchen noch in Frage kommt. */
const offeneWahl = (p: Pferd, v: Vorliebe): string[] => WAHL[v].filter((_, i) => !((p.wissen?.[v] || 0) >> i & 1));
/** Die Vorliebe, wenn sie bekannt ist, sonst leer. */
const weiss = (p: Pferd, v: Vorliebe): string => { const l = offeneWahl(p, v); return l.length === 1 ? l[0] : ''; };
/** Alles bekannt, was es zu wissen gibt? */
const kenntGanz = (p: Pferd) => (Object.keys(WAHL) as Vorliebe[]).every(v => weiss(p, v));
function merke(s: Spielstand, p: Pferd, v: Vorliebe, bits: number): boolean {
  const vor = p.wissen?.[v] || 0, kannte = !!weiss(p, v), n = vor | bits; if (n === vor) return false; (p.wissen = p.wissen || {})[v] = n; if (kannte || !weiss(p, v)) return false; zaehl(s, 'entdeckt'); p.bindung = klemm(p.bindung + 1.5); return true;
}
const tagwerk = (s: Spielstand, p: Pferd): Tagwerk => { const h = s.heute.wesen = s.heute.wesen || {}; return h[p.id] = h[p.id] || {}; };
/** So oft geht es heute noch. */
const nochNaschen = (s: Spielstand, p: Pferd) => NASCHEN - (s.heute.wesen?.[p.id]?.l || 0), nochKraulen = (s: Spielstand, p: Pferd) => KRAULEN - (s.heute.wesen?.[p.id]?.k || 0);
function freude(s: Spielstand, p: Pferd, v: Vorliebe) { const h = tagwerk(s, p); if (h.lieb?.includes(v)) return; h.lieb = [...(h.lieb || []), v]; const { plus, bind } = pferdWirkung(s, p); plus('laune', FREUDE[v][0]); bind(FREUDE[v][1]); }

/** Ergebnis eines Versuchs. neu: Danach weiß man mehr als vorher, gefunden: Jetzt ist die Vorliebe bekannt. */
interface Versuch { art: 'genau' | 'nah' | 'fern'; neu: boolean; gefunden: boolean; t: string }
function probiere(s: Spielstand, p: Pferd, v: Vorliebe, x: string): Versuch {
  const l = WAHL[v], i = l.indexOf(x), z = l.indexOf(p.wesen[v as 'leckerli']), art = i === z ? 'genau' : v !== 'bah' && i >> 1 === z >> 1 ? 'nah' : 'fern', vor = p.wissen?.[v] || 0;
  const gefunden = merke(s, p, v, art !== 'fern' ? ALLE_BITS(v) & ~(1 << z) : v === 'bah' ? 1 << i : 3 << (i & ~1)), neu = (p.wissen?.[v] || 0) !== vor, rest = weiss(p, v), saetze = SAGT[v][art]; if (art === 'genau') freude(s, p, v);
  const folgt = art === 'genau' ? gefunden ? v === 'stelle' ? 'Hier ist es richtig.' : v === 'bah' ? `Nie wieder ${WAHL_NAME[x]}.` : v === 'leckerli' ? `Gefunden: ${WAHL_NAME[x]}.` : '' : '' : !neu ? '' : rest ? `Dann bleibt nur: ${WAHL_NAME[rest]}.` : v === 'bah' ? '' : NICHT[v][i >> 1];
  return { art, neu, gefunden, t: saetze.length ? [saetze[tagWurf(s.tag, p.id + v + x, saetze.length)].replace('{p}', p.name), folgt].filter(Boolean).join(' ') : '' };
}
/** Unterwegs erlebt: Gegend und Wetter. Gesagt wird nur, was neu ist oder Freude macht. */
function erlebe(s: Spielstand, p: Pferd, v: 'gelaende' | 'wetter', x: string): string { const schon = s.heute.wesen?.[p.id]?.lieb?.includes(v), r = probiere(s, p, v, x); return r.neu || r.art === 'genau' && !schon ? ' ' + r.t : ''; }
/** Welche Gegend eine Strecke ist. Reisen zählen nicht. */
const STRECKENART: Record<string, Revier> = { dorf: 'dorf', wald: 'wald', moor: 'wald', fluss: 'fluss', kueste: 'fluss', ruine: 'ruine' };

/** Frau Petersen sieht vom Küchenfenster auf die Koppel. Beim ersten Fragen nennt sie die Richtung, beim nächsten Mal weiß sie es genau. */
const PETERSEN: Record<Exclude<Vorliebe, 'bah'>, string[]> = {
  leckerli: ['Etwas Saftiges, da wette ich meine Kuchenform.', 'Etwas Süßes. Da sind wir uns ähnlich.', 'Etwas Würziges. Frag mich nicht, warum.'], stelle: ['Irgendwo am Kopf. Da hält jeder still, der gern zuhört.', 'Oben am Hals, wo man selbst nicht hinkommt.', 'Weiter hinten. Mehr sage ich als Dame nicht.'],
  gelaende: ['Wo etwas los ist. Wie bei meinem Mann, der musste auch auf jedes Fest.', 'Wo es still ist. Dreh das Radio aus, dann merkst du es.'], wetter: ['Bei hellem Wetter am längsten am Zaun. Ich seh das vom Küchenfenster.', 'Bei grauem Wetter am längsten draußen. Ich seh das vom Küchenfenster.', 'Wenn es nass wird, steht da einer draußen, und das ist nicht Hinrichs.'],
};
const paarOffen = (p: Pferd, v: Vorliebe) => { const l = offeneWahl(p, v).map(x => WAHL[v].indexOf(x) >> 1); return l.length === 2 && l[0] === l[1]; };
const naheGrund = (s: Spielstand, p: Pferd | undefined): string | null => !p ? 'Kein Pferd' : s.tut < TUT_ENDE ? 'Frau Petersen wartet noch' : s.ritt?.p === p.id ? 'Ist unterwegs' : s.min > 1315 ? 'Heute zu spät' : null;
const leckerliPreis = (s: Spielstand, x: Leckerli) => zahlBau(s, 'laden') ? 0 : LECKERLI[x].preis;
const leckerliHindernis = (s: Spielstand, p: Pferd | undefined, x: string): string | null => naheGrund(s, p) || (!(x in LECKERLI) ? 'Unbekannt' : nochNaschen(s, p!) < 1 ? 'Für heute genug genascht' : s.taler < leckerliPreis(s, x as Leckerli) ? 'Zu wenig Taler' : null);
const kraulHindernis = (s: Spielstand, p: Pferd | undefined): string | null => naheGrund(s, p) || (nochKraulen(s, p!) < 1 ? 'Für heute genug gekrault' : null);
const zusehHindernis = (s: Spielstand, p: Pferd | undefined): string | null => naheGrund(s, p) || (p!.ort !== 'koppel' ? 'Steht nicht auf der Koppel' : s.heute.wesen?.[p!.id]?.z ? 'Morgen wieder' : null);
const frageHindernis = (s: Spielstand, p: Pferd | undefined, v: string): string | null => !p ? 'Kein Pferd' : s.tut < TUT_ENDE ? 'Frau Petersen wartet noch' : !(v in NICHT) ? 'Das weiß sie auch nicht' : weiss(p, v as Vorliebe) ? 'Das weißt du schon' : s.heute.frage ? 'Eine Frage am Tag, sonst brennt der Kuchen an' : null;

// ---------------------------------------------------------------- Herde

const paarName = (a: string, b: string) => a < b ? `${a}-${b}` : `${b}-${a}`;
/** Wie gut zwei Pferde zusammenpassen, von -1 bis 1. Verwandte und die beiden Alteingesessenen mögen sich, zwei Chefs selten. */
function passung(a: Pferd, b: Pferd): number {
  const verwandt = a.mutter?.name === b.name || b.mutter?.name === a.name || a.vater?.name === b.name || b.vater?.name === a.name, paar = paarName(a.id, b.id);
  return paar === 'p1-p2' ? .8 : klemm((tagWurf(0, 'paar' + paar, 1001) / 500 - 1) * .8 + (a.wesen.gelaende === b.wesen.gelaende ? .15 : 0) + (verwandt ? .8 : 0) - (Math.min(a.wesen.rang, b.wesen.rang) > 65 ? .3 : 0), -1, 1);
}
/** So viele gemeinsame Halbtage braucht es, bis zwei sich wirklich kennen. */
const KENNEN = 6, FREUND_AB = .3;
const zuneigung = (s: Spielstand, a: Pferd, b: Pferd) => passung(a, b) * Math.min(1, (s.herde[paarName(a.id, b.id)] || 0) / KENNEN);
/** Wer diesem Pferd wichtig ist, der beste Freund zuerst, zuletzt, wen es nicht leiden kann. wert über 0 heißt Freund, unter 0 Abneigung. */
function freunde(s: Spielstand, id: string): { p: Pferd; wert: number }[] { const a = pferd(s, id); return !a ? [] : s.pferde.filter(q => q !== a).map(q => ({ p: q, wert: zuneigung(s, a, q) })).filter(x => Math.abs(x.wert) >= FREUND_AB).sort((x, y) => y.wert - x.wert); }
const rangwert = (s: Spielstand, p: Pferd) => (p.wesen.rang * .6 + Math.min(p.alter, 20) * 1.2 + Math.min(12, Math.max(0, ...s.pferde.map(q => s.herde[paarName(p.id, q.id)] || 0)))) * (istFohlen(p) ? .4 : 1);
/** Die Herde vom Chef bis zum Letzten. Rang kommt aus Wesen, Alter und der Zeit in der Herde. */
const rangfolge = (s: Spielstand): Pferd[] => [...s.pferde].sort((a, b) => rangwert(s, b) - rangwert(s, a));
/** Zu welchem Gebäude jede Box gehört, in der Reihenfolge der Boxentüren. Das Pferd an Stelle i der Liste wohnt in Box i. */
function boxBau(s: Spielstand): string[] {
  const l: string[] = [], dazu = (b: Bau, n: number) => { for (let i = 0; i < n; i++) l.push(b.id); };
  for (const b of s.bauten) if (b.art === 'stall' && !(b.arbeit && b.ok)) dazu(b, b.w === 4 && b.ok ? 3 : 2); for (const art of ['zucht', 'marstall'] as Bauart[]) for (const b of s.bauten) if (b.art === art && b.ok && !b.arbeit) dazu(b, art === 'zucht' ? 3 : 6); return l;
}
/** Die Pferde in den Boxen links und rechts. */
function nachbarn(s: Spielstand, id: string): Pferd[] { const i = s.pferde.findIndex(p => p.id === id), b = boxBau(s); return i < 0 || !b[i] ? [] : [i - 1, i + 1].filter(j => s.pferde[j] && b[j] === b[i]).map(j => s.pferde[j]); }
/** Mittags und am späten Nachmittag: Wer zusammen draußen steht, lernt sich kennen. Freunde tun der Laune gut. */
function herdeZeit(s: Spielstand) {
  const l = s.pferde.filter(p => p.ort === 'koppel' && s.ritt?.p !== p.id), froh = new Set<Pferd>();
  l.forEach((a, i) => { for (const b of l.slice(i + 1)) { const k = paarName(a.id, b.id), n = s.herde[k] = Math.min(12, (s.herde[k] || 0) + 1), w = passung(a, b); if (n === KENNEN && Math.abs(w) >= FREUND_AB) (s.heute.neues = s.heute.neues || []).push(w > 0 ? `${a.name} und ${b.name} sind Freunde geworden. Sie wedeln sich gegenseitig die Fliegen weg.` : `${a.name} und ${b.name} können sich nicht leiden. Sie stehen an verschiedenen Enden der Koppel.`); if (zuneigung(s, a, b) >= FREUND_AB) { froh.add(a); froh.add(b); } } });
  for (const p of froh) p.bed.laune = klemm(p.bed.laune + 2);
}
/** Nachts zählt, wer nebenan steht, und ob jemand den Sattel vergessen hat. */
function nachtruhe(s: Spielstand, z: string[]) {
  for (const p of s.pferde) if (p.ort === 'stall') { const w = nachbarn(s, p.id).filter(q => q.ort === 'stall').map(q => zuneigung(s, p, q)); p.bed.laune = klemm(p.bed.laune + (w.some(x => x >= FREUND_AB) ? 4 : 0) - (w.some(x => x <= -FREUND_AB) ? 3 : 0)); }
  const l = s.pferde.filter(p => p.gesattelt); for (const p of l) { p.bed.laune = klemm(p.bed.laune - 6); delete p.gesattelt; } if (l.length) z.push(`${l.map(p => p.name).slice(0, 3).join(' und ')} ${l.length > 1 ? 'haben' : 'hat'} mit Sattel geschlafen. Beim nächsten Mal bitte absatteln.`);
  z.push(...(s.heute.neues || []).slice(0, 3)); const da = new Set(s.pferde.map(p => p.id)); for (const k in s.herde) if (k.split('-').some(id => !da.has(id))) delete s.herde[k];
}

// ---------------------------------------------------------------- Eigenwille und Freiarbeit

/** Was das Pferd im Sattel lieber täte, Stärke 0 bis 1. Bindung, Gehorsam und Freiarbeit machen es leichter, bis nichts mehr davon zu merken ist. */
function eigenwille(s: Spielstand, p: Pferd): { art: Eigenart | 'keiner'; staerke: number } {
  const w = p.wesen, tag = w.art === 'eilig' ? (50 - p.bed.bewegung) / 250 : w.art === 'muede' ? (p.bed.bewegung - 50) / 250 : w.art === 'wasserscheu' && nass(s) ? .1 : 0;
  const n = Math.round(klemm(w.staerke / 100 * (1 - p.bindung * .0045 - p.wert.gehorsam * .003 - (p.folgt || 0) * .0025) * (1 + tag), 0, 1) * 100) / 100; return n < .12 ? { art: 'keiner', staerke: 0 } : { art: w.art, staerke: n };
}
const freiHindernis = (s: Spielstand, p: Pferd | undefined): string | null => !p ? 'Kein Pferd' : s.tut < TUT_ENDE ? 'Frau Petersen wartet noch' : p.bed.gesund < 35 ? 'Krank' : p.bed.bewegung > 96 ? 'Müde' : s.heute.wesen?.[p.id]?.f ? 'Morgen wieder' : null;
function freiarbeit(s: Spielstand, p: Pferd, guete: number): string {
  const { lern, plus, bind } = pferdWirkung(s, p), vor = p.folgt || 0; tagwerk(s, p).f = 1; plus('bewegung', 12); plus('laune', 5 + 5 * guete); bind(2 + 3 * guete); lern('gehorsam', 3 + 4 * guete); const n = p.folgt = klemm(Math.round(vor + 5 + 12 * guete));
  return vor < 60 && n >= 60 ? `${p.name} folgt dir jetzt ohne Strick über den ganzen Hof.` : guete > .8 ? `${p.name} lässt dich nicht aus den Augen.` : guete > .45 ? `${p.name} bleibt an deiner Seite.` : `${p.name} hat zwischendurch ein Gänseblümchen gefunden. Morgen wieder.`;
}

// ---------------------------------------------------------------- Sattelkammer

/** Ein Teil für die Sattelkammer. frei: Weg dorthin, wenn man es nicht kaufen kann („sieg:land“). Nichts davon macht ein Pferd besser, nur schöner. */
interface ZeugInfo { art: Zeugart; name: string; form: string; farbe: string; farbe2?: string; muster?: string; preis?: number; gold?: number; frei?: string; ab?: number; info?: string }
const HOFZEUG: Zeug = { sattel: 's_hof', trense: 't_hof', schabracke: 'd_hof', gamaschen: 'g_ohne', halfter: 'h_hof' };
const ZEUGARTEN: [Zeugart, string][] = [['sattel', 'Sattel'], ['trense', 'Trense'], ['schabracke', 'Decke'], ['gamaschen', 'Beine'], ['halfter', 'Halfter']];
const FRISUREN: Record<Frisur, string> = { offen: 'Offen', geflochten: 'Geflochten', gedreht: 'Gedreht', steh: 'Stehmähne' };
const ZEUG: Record<string, ZeugInfo> = {
  s_hof: { art: 'sattel', name: 'Hofsattel', form: 'vielseitig', farbe: '#7a4526', info: 'Hat schon Adelheid getragen. Also umgekehrt.' },
  s_schwarz: { art: 'sattel', name: 'Schulsattel', form: 'vielseitig', farbe: '#2e2724', preis: 90, info: 'Verzeiht alles.' },
  s_pony: { art: 'sattel', name: 'Ponysattel', form: 'pony', farbe: '#a0562c', preis: 80, info: 'Mit Griff. Nur für den Fall.' },
  s_dressur: { art: 'sattel', name: 'Dressursattel', form: 'dressur', farbe: '#1f1b1c', preis: 320, ab: 2, info: 'Setzt einen gerade hin, ob man will oder nicht.' },
  s_cognac: { art: 'sattel', name: 'Dressursattel in Cognac', form: 'dressur', farbe: '#9a5a2c', farbe2: '#e8c48a', frei: 'freund:mira:5', info: 'Von Mira. „Ich hatte noch einen übrig.“' },
  s_spring: { art: 'sattel', name: 'Springsattel', form: 'spring', farbe: '#8a4a22', preis: 320, ab: 2, info: 'Vorn dick gepolstert, aus Erfahrung.' },
  s_sieger: { art: 'sattel', name: 'Springsattel mit Lackrand', form: 'spring', farbe: '#2a2022', farbe2: '#8b1e3f', frei: 'sieg:kreis', info: 'Glänzt schon vor dem Putzen.' },
  s_western: { art: 'sattel', name: 'Westernsattel', form: 'western', farbe: '#a4683a', preis: 420, ab: 2, info: 'Ein Sofa mit Horn.' },
  s_punziert: { art: 'sattel', name: 'Westernsattel mit Rosen', form: 'western', farbe: '#5e3420', farbe2: '#d9b36a', muster: 'blumen', gold: 3, ab: 2, info: 'Jede Rose von Hand geschlagen.' },
  s_barock: { art: 'sattel', name: 'Andalusischer Barocksattel', form: 'barock', farbe: '#3a2220', farbe2: '#d8b04a', frei: 'land:andalusien', info: 'Fühlt sich an wie eine Loge im Theater.' },
  s_island: { art: 'sattel', name: 'Islandsattel', form: 'islandsattel', farbe: '#4a3226', frei: 'land:island', info: 'Flach, leicht und wetterfest wie seine Heimat.' },
  s_dame: { art: 'sattel', name: 'Adelheids Damensattel', form: 'damensattel', farbe: '#6b2a34', farbe2: '#e6cf9a', frei: 'umschlag', info: 'Sie ist nie so geritten. Sie hat ihn trotzdem geputzt.' },
  t_hof: { art: 'trense', name: 'Hoftrense', form: 'englisch', farbe: '#6e3f24', info: 'Eine Schnalle klemmt. Man gewöhnt sich.' },
  t_schwarz: { art: 'trense', name: 'Schwarze Trense', form: 'englisch', farbe: '#25211f', preis: 45, info: 'Passt zu allem, auch zu Matsch.' },
  t_hann: { art: 'trense', name: 'Hannoversche Trense', form: 'hannoversch', farbe: '#25211f', farbe2: '#f1ece0', preis: 95, ab: 2, info: 'Mit weiß unterlegtem Nasenriemen.' },
  t_hannbraun: { art: 'trense', name: 'Hannoversche in Kastanie', form: 'hannoversch', farbe: '#7b3d1e', preis: 95, ab: 2, info: 'So braun, dass man Durst auf Kakao bekommt.' },
  t_micklem: { art: 'trense', name: 'Micklem-Trense', form: 'micklem', farbe: '#5a3320', preis: 130, ab: 2, info: 'Sieht schief aus und sitzt genau richtig.' },
  t_ohne: { art: 'trense', name: 'Gebisslose Zäumung', form: 'gebisslos', farbe: '#8a5530', preis: 70, info: 'Für Pferde, die auch so zuhören.' },
  t_seil: { art: 'trense', name: 'Seilzaum', form: 'gebisslos', farbe: '#2f8a5b', farbe2: '#f0e6d2', frei: 'freund:jule:4', info: 'Von Jule geknotet, statt Mathe.' },
  t_western: { art: 'trense', name: 'Westernzaum', form: 'western', farbe: '#a4683a', farbe2: '#cfd3d8', preis: 140, ab: 2, info: 'Mit Silberblüten an den Ohren.' },
  t_gold: { art: 'trense', name: 'Barockzaum mit Goldband', form: 'barock', farbe: '#2a1f1c', farbe2: '#d8b04a', gold: 2, ab: 3, info: 'Das Stirnband sieht man bis ins Dorf.' },
  t_silber: { art: 'trense', name: 'Barockzaum der Rabenaus', form: 'barock', farbe: '#34405e', farbe2: '#cfd6e2', frei: 'sieg:schloss', info: 'Hing sechzig Jahre im falschen Haus.' },
  t_perlen: { art: 'trense', name: 'Trense mit Flussperlen', form: 'englisch', farbe: '#3a2a28', farbe2: '#efe7dc', muster: 'borte', frei: 'fund:fluss', info: 'Klein, schief und echt.' },
  d_hof: { art: 'schabracke', name: 'Hofschabracke', form: 'rund', farbe: '#f5f0e4', info: 'Die Farbe bestimmst du.' },
  d_marine: { art: 'schabracke', name: 'Marineblaue Schabracke', form: 'eckig', farbe: '#243a63', farbe2: '#f3efe4', preis: 40, info: 'Für Tage, an denen man ordentlich aussehen will.' },
  d_streif: { art: 'schabracke', name: 'Gestreifte Schabracke', form: 'rund', farbe: '#d8574a', farbe2: '#f7efdc', muster: 'gestreift', preis: 45, info: 'Wie ein Liegestuhl, nur schneller.' },
  d_minze: { art: 'schabracke', name: 'Schabracke in Minze', form: 'eckig', farbe: '#8fcdb4', farbe2: '#f7f3e6', muster: 'gestreift', preis: 45, info: 'Moritz hat versucht, sie zu essen.' },
  d_wiese: { art: 'schabracke', name: 'Blumenwiese', form: 'rund', farbe: '#6fa35a', farbe2: '#f4c6d8', muster: 'blumen', preis: 60, info: 'Bienen schauen zweimal hin.' },
  d_kariert: { art: 'schabracke', name: 'Karierte Schabracke', form: 'eckig', farbe: '#c0392b', farbe2: '#f7efdc', muster: 'kariert', frei: 'freund:nachbarin:4', info: 'War einmal Frau Petersens gute Tischdecke.' },
  d_schotte: { art: 'schabracke', name: 'Schottenkaro', form: 'rund', farbe: '#2f5a48', farbe2: '#c9a227', muster: 'kariert', preis: 70, ab: 2, info: 'Riecht nach Regen, auch neu.' },
  d_dressur: { art: 'schabracke', name: 'Weiße Dressurschabracke', form: 'dressur', farbe: '#faf7ef', farbe2: '#26242a', muster: 'borte', preis: 85, ab: 2, info: 'Sauber bis zum ersten Pferd.' },
  d_nacht: { art: 'schabracke', name: 'Nachtblau mit Goldborte', form: 'dressur', farbe: '#1c2340', farbe2: '#d8b04a', muster: 'borte', preis: 120, ab: 3, info: 'Für den Abend, an dem alle hinsehen.' },
  d_lamm: { art: 'schabracke', name: 'Lammfell', form: 'lammfell', farbe: '#efe4cc', preis: 130, ab: 2, info: 'Das Pferd steht gern darunter. Du sitzt gern darauf.' },
  d_graufell: { art: 'schabracke', name: 'Graues Lammfell', form: 'lammfell', farbe: '#8f9297', frei: 'land:connemara', info: 'Von einem Schaf mit eigener Meinung.' },
  d_barock: { art: 'schabracke', name: 'Barockdecke in Weinrot', form: 'barock', farbe: '#7a1f33', farbe2: '#d8b04a', muster: 'borte', preis: 180, ab: 4, info: 'Schwer, samtig und ein bisschen eingebildet.' },
  d_mond: { art: 'schabracke', name: 'Mondsilberdecke', form: 'barock', farbe: '#2b3557', farbe2: '#dfe5ee', muster: 'wappen', frei: 'sieg:schloss', info: 'Mit dem steigenden Pferd der alten Linie.' },
  d_wappen: { art: 'schabracke', name: 'Schabracke mit Hofwappen', form: 'eckig', farbe: '#2f8a5b', farbe2: '#f7efdc', muster: 'wappen', frei: 'woche:7', info: 'Fünf Beine. Eins ist der Schweif.' },
  d_sieger: { art: 'schabracke', name: 'Meisterdecke', form: 'dressur', farbe: '#8b1e3f', farbe2: '#f3d98a', muster: 'wappen', frei: 'sieg:land', info: 'Wird nur für besondere Tage gewaschen.' },
  d_socken: { art: 'schabracke', name: 'Sockendecke', form: 'rund', farbe: '#7b4fa3', farbe2: '#e58a2e', muster: 'gestreift', frei: 'woche:5', info: 'Aus sechzehn einzelnen Socken. Die siebzehnte hat der Igel.' },
  g_ohne: { art: 'gamaschen', name: 'Ohne', form: 'keine', farbe: '#000000', info: 'Nackte Beine, frische Luft.' },
  g_braun: { art: 'gamaschen', name: 'Braune Gamaschen', form: 'gamaschen', farbe: '#7a4526', preis: 35, info: 'Vier Stück. Eine liegt immer woanders.' },
  g_schwarz: { art: 'gamaschen', name: 'Schwarze Gamaschen', form: 'gamaschen', farbe: '#26221f', farbe2: '#6d6a68', preis: 35, info: 'Mit Klettverschluss, den alle Hunde fürchten.' },
  g_weiss: { art: 'gamaschen', name: 'Weiße Bandagen', form: 'bandagen', farbe: '#f7f3ea', preis: 25, info: 'Wickeln dauert länger als reiten.' },
  g_rot: { art: 'gamaschen', name: 'Rote Bandagen', form: 'bandagen', farbe: '#c0392b', preis: 25, info: 'Rot macht nicht schneller. Fühlt sich aber so an.' },
  g_blau: { art: 'gamaschen', name: 'Blaue Bandagen', form: 'bandagen', farbe: '#2f6fb0', preis: 25, info: 'Passen zum Himmel und zu Dienstagen.' },
  g_schleife: { art: 'gamaschen', name: 'Goldene Bandagen', form: 'bandagen', farbe: '#d9ab3c', frei: 'sieg:dorf', info: 'Für den ersten Sieg im Dorf.' },
  g_zirkus: { art: 'gamaschen', name: 'Zirkusbandagen', form: 'bandagen', farbe: '#d8574a', farbe2: '#f7efdc', muster: 'gestreift', frei: 'land:knabstrup', info: 'Durch Reifen springen ist freiwillig.' },
  g_glocken: { art: 'gamaschen', name: 'Hufglocken', form: 'glocken', farbe: '#2b2b30', preis: 20, info: 'Läuten nicht. Alle sind enttäuscht.' },
  g_pink: { art: 'gamaschen', name: 'Hufglocken in Pink', form: 'glocken', farbe: '#e0559a', preis: 20, info: 'Man findet sie auch im hohen Gras.' },
  g_fell: { art: 'gamaschen', name: 'Fellgamaschen', form: 'fell', farbe: '#d9c8a4', farbe2: '#7a4526', preis: 60, ab: 2, info: 'Wie Hausschuhe, nur für draußen.' },
  g_winter: { art: 'gamaschen', name: 'Fellgamaschen in Schiefer', form: 'fell', farbe: '#5f646c', farbe2: '#2a2a2e', frei: 'freund:knut:4', info: 'Von Knut. Er hat dazu nichts gesagt.' },
  h_hof: { art: 'halfter', name: 'Stallhalfter', form: 'einfarbig', farbe: '#c0392b', info: 'Die Farbe bestimmst du.' },
  h_himmel: { art: 'halfter', name: 'Halfter in Himmelblau', form: 'zweifarbig', farbe: '#4f9bd0', farbe2: '#f7f3ea', preis: 20, info: 'Mit weißem Nasenstück.' },
  h_beere: { art: 'halfter', name: 'Halfter in Beere', form: 'zweifarbig', farbe: '#a03468', farbe2: '#f2a9c4', preis: 20, info: 'Färbt nicht ab. Meistens.' },
  h_sonne: { art: 'halfter', name: 'Halfter in Sonnengelb', form: 'zweifarbig', farbe: '#e5b32c', farbe2: '#2f8a5b', preis: 20, info: 'Hebt an grauen Tagen die Stimmung.' },
  h_leder: { art: 'halfter', name: 'Lederhalfter', form: 'leder', farbe: '#7a4526', farbe2: '#c9a24a', preis: 65, ab: 2, info: 'Mit Messingschnallen und eigenem Knarzen.' },
  h_silber: { art: 'halfter', name: 'Halfter mit Silberschild', form: 'leder', farbe: '#2e2320', farbe2: '#dfe3ea', frei: 'fund:masuren', info: 'Auf dem Schild steht: Silberpfeil.' },
  h_strick: { art: 'halfter', name: 'Strickhalfter', form: 'strick', farbe: '#e8dcc0', farbe2: '#8a5a34', preis: 15, info: 'Ein Seil, vier Knoten, fertig.' },
  h_bunt: { art: 'halfter', name: 'Buntes Strickhalfter', form: 'strick', farbe: '#d8574a', farbe2: '#2f8a9b', frei: 'freund:jonas:4', info: 'Von Jonas. Die Käfer hat er vorher herausgenommen.' },
  h_blumen: { art: 'halfter', name: 'Blumenhalfter', form: 'blumen', farbe: '#5f8f4a', farbe2: '#f4c6d8', muster: 'blumen', preis: 45, info: 'Zum Anbeißen. Deshalb bitte beeilen.' },
  h_klasse: { art: 'halfter', name: 'Kranzhalfter der Klasse 3b', form: 'blumen', farbe: '#d98a2b', farbe2: '#fff2b0', muster: 'blumen', frei: 'freund:okafor:4', info: 'Einunddreißig Kinder haben daran geflochten.' },
};
Object.setPrototypeOf(ZEUG, null); Object.setPrototypeOf(FRISUREN, null);
/** Wege zu Teilen, die es nicht zu kaufen gibt: Beschreibung und Bedingung. */
const ZEUGWEGE: Record<string, [(x: string, n: number) => string, (s: Spielstand, x: string, n: number) => boolean]> = {
  sieg: [x => `Sieg: ${EBENEN[x as Ebene].name}`, (s, x) => s.schleifen.some(q => q.platz === 1 && q.ebene === x)], freund: [x => `Freundschaft mit ${MENSCHEN[x].name}`, (s, x, n) => (s.freunde[x] || 0) >= n], land: [x => `Reise: ${STRECKEN[x].name}`, (s, x) => s.laender.includes(x)],
  fund: [x => `Alle fünf Funde: ${STRECKEN[x].name}`, (s, x) => s.blaetter.includes(x)], woche: [x => `Talwoche „${TALWOCHEN[+x - 1].titel}“`, (s, x) => s.fertigeFolgen.includes('tw' + x)], umschlag: [() => `Kapitel 9: ${KAPITEL[9]}`, s => (s.umschlag?.teil || 0) >= UMSCHLAG.length],
};
const zeugWeg = (id: string): string => { const [k, x, n] = ZEUG[id].frei!.split(':'); return ZEUGWEGE[k][0](x, +n); };
const VERDIENT = Object.entries(ZEUG).filter(([, z]) => z.frei).map(([id, z]) => [id, ...z.frei!.split(':')]);
/** Gehört das Teil schon dem Hof? Das einfache Zeug ist immer da. */
const zeugDa = (s: Spielstand, id: string) => s.zeug.includes(id) || Object.values(HOFZEUG).includes(id);
/** Sagt, warum ein Teil gerade nicht zu kaufen ist, oder null. */
const zeugHindernis = (s: Spielstand, id: string): string | null => { const z = ZEUG[id]; return !z ? 'Unbekannt' : zeugDa(s, id) ? 'Hängt schon in der Sattelkammer' : z.frei ? zeugWeg(id) : (z.ab || 1) > s.stufe ? 'Ab ' + STUFEN[z.ab!] : z.gold ? s.gold < z.gold ? 'Zu wenig Hufeisen' : null : s.taler < z.preis! ? 'Zu wenig Taler' : null; };
function zeugDazu(s: Spielstand, id: string) { if (id in ZEUG && !zeugDa(s, id)) s.zeug.push(id); }
/** Hängt alles auf, was inzwischen verdient ist, und nennt die neuen Teile. */
function zeugVerdient(s: Spielstand): string[] { const neu = VERDIENT.filter(([id, k, x, n]) => !s.zeug.includes(id) && ZEUGWEGE[k][1](s, x, +n)).map(q => q[0]); s.zeug.push(...neu); return neu; }

/** So sieht ein Teil am Pferd aus. */
interface ZeugTeil { form: string; farbe: string; farbe2?: string; muster?: string }
/** Alles, was ein Pferd trägt, fertig zum Zeichnen. Fehlende Angaben meinen das einfache Zeug vom Hof. */
function zeugBild(p: { zeug?: Partial<Zeug>; halfter?: string; decke?: string }): Record<Zeugart, ZeugTeil> {
  const teil = (a: Zeugart): ZeugTeil => { const id = p.zeug?.[a] || HOFZEUG[a], z = ZEUG[id] || ZEUG[HOFZEUG[a]], farbe = id === 'h_hof' ? p.halfter || z.farbe : id === 'd_hof' ? p.decke || z.farbe : z.farbe; return { form: z.form, farbe, ...(z.farbe2 ? { farbe2: z.farbe2 } : {}), ...(z.muster ? { muster: z.muster } : {}) }; };
  return { sattel: teil('sattel'), trense: teil('trense'), schabracke: teil('schabracke'), gamaschen: teil('gamaschen'), halfter: teil('halfter') };
}
/** Was das Pferd gerade am Leib hat: gesattelt oder nur im Halfter. Was fehlt, wird nicht gezeichnet. */
function zeugAm(p: { zeug?: Partial<Zeug>; halfter?: string; decke?: string }, gesattelt: boolean): Partial<Record<Zeugart, ZeugTeil>> { const { halfter, gamaschen, ...rest } = zeugBild(p); return gesattelt ? { ...rest, ...(gamaschen.form === 'keine' ? {} : { gamaschen }) } : { halfter }; }
/** Sattelzeug aus fremder Hand: nur bekannte Teile an der richtigen Stelle. voll ergänzt das einfache Zeug. */
function zeugSauber(q: Partial<Zeug> | undefined, voll: boolean): Partial<Zeug> { const l = ZEUGARTEN.map(([a]) => { const id = q?.[a]; return [a, typeof id === 'string' && ZEUG[id]?.art === a ? id : HOFZEUG[a]] as const; }); return Object.fromEntries(voll ? l : l.filter(([a, id]) => id !== HOFZEUG[a])); }
const frisurOk = (f: unknown): f is Frisur => typeof f === 'string' && f in FRISUREN;
/** Was andere vom Zeug eines Pferds wissen müssen. Das Einfache wird weggelassen. */
const zeugKarte = (p: Pferd) => { const z = zeugSauber(p.zeug, false), d = p.decke; return { ...(Object.keys(z).length ? { zeug: z } : {}), ...(frisurOk(p.frisur) && p.frisur !== 'offen' ? { frisur: p.frisur } : {}), ...(typeof d === 'string' && /^#[0-9a-f]{6}$/i.test(d) ? { decke: d } : {}) }; };
/** Ein Pferd zieht ein und bekommt die Farben des Hofs. */
function einzug(s: Spielstand, p: Pferd) { if (s.decke !== ZEUG.d_hof.farbe) p.decke = s.decke; else delete p.decke; }
/** Nach der Arbeit trägt das Pferd noch den Sattel. */
const satteln = (p: Pferd) => { p.gesattelt = true; };
const absatteln = (s: Spielstand) => { for (const p of s.pferde) delete p.gesattelt; };

/** Alte und fremde Stände: Jedes Pferd bekommt Wesen und Zeug. alt heißt, der Stand kennt die Sattelkammer noch nicht. */
function wesenLaden(s: Spielstand, alt: boolean): Spielstand {
  const obj = (o: unknown) => !!o && typeof o === 'object' && !Array.isArray(o), zahl = (n: unknown) => typeof n === 'number' && isFinite(n); if (!Array.isArray(s.zeug)) s.zeug = []; if (s.zeug.some(id => !(id in ZEUG))) s.zeug = s.zeug.filter(id => id in ZEUG); if (!obj(s.herde) || !Object.values(s.herde).every(zahl)) s.herde = {};
  for (const p of [...(s.pferde || []), ...(s.markt || []), ...(s.angebote || []).map(a => a.pferd)]) {
    if (!p) continue; const w = p.wesen; if (!obj(w) || (['leckerli', 'bah', 'stelle', 'gelaende', 'wetter'] as const).some(k => !WAHL[k].includes(w[k])) || !EIGENARTEN.includes(w.art) || !zahl(w.staerke) || !zahl(w.rang)) p.wesen = WESEN_FEST[p.id] ? { ...WESEN_FEST[p.id] } : wesenSauber(w, wesenSaat(p), p.charakter);
    if (!obj(p.zeug) || ZEUGARTEN.some(([a]) => ZEUG[p.zeug[a]]?.art !== a)) p.zeug = zeugSauber(obj(p.zeug) ? p.zeug : undefined, true) as Zeug; if (!frisurOk(p.frisur)) p.frisur = 'offen'; if ('wissen' in p && !(obj(p.wissen) && Object.entries(p.wissen!).every(([k, n]) => k in WAHL && zahl(n)))) delete p.wissen; if ('folgt' in p && !zahl(p.folgt)) delete p.folgt; if ('decke' in p && !/^#[0-9a-f]{6}$/i.test(String(p.decke))) delete p.decke;
  }
  const h = s.heute; if (h && 'wesen' in h && !(obj(h.wesen) && Object.values(h.wesen!).every(obj))) delete h.wesen; if (h && 'neues' in h && !Array.isArray(h.neues)) delete h.neues; const u = s.umschlag; if ('umschlag' in s && !(obj(u) && [u!.teil, u!.basis, u!.ab].every(zahl))) delete s.umschlag;
  if (alt && Array.isArray(s.schleifen)) { for (const p of s.pferde || []) einzug(s, p); zeugVerdient(s); } return s;
}

// ---------------------------------------------------------------- Kapitel 9: Der siebte Umschlag

/** Stellen im Tal, an denen das Kapitel spielt. r: so nah muss das Pferd heran. */
const UMSCHLAG_ORTE: Record<string, { name: string; x: number; z: number; r: number }> = { schule: { name: 'Dorfplatz', x: DORF_ORT[0], z: DORF_ORT[1], r: 7 }, furt: { name: 'Furt', x: -10.2, z: -2.4, r: 3.2 }, warte: { name: 'Alte Warte', x: 31.8, z: 48.8, r: 3.6 }, buche: { name: 'Hohle Buche', x: -47.6, z: -36.8, r: 4 }, bruecke: { name: 'Schlossbrücke', x: -3.3, z: -2.6, r: 3.4 } };
Object.setPrototypeOf(UMSCHLAG_ORTE, null);
/** Nach so vielen Tagen rückt jemand mit der Lösung heraus. */
const TIPP_NACH = 2;
const umschlagStand = (s: Spielstand) => s.umschlag || { teil: 0, neu: true, basis: 0, ab: s.tag };
const umschlagLaeuft = (s: Spielstand) => s.stufe >= 9 && s.gesehen.includes('k9_0') && s.tag - s.kapTag >= 3;
const umschlagSzene = (s: Spielstand): Szene | undefined => { const u = umschlagStand(s), t = UMSCHLAG[u.teil]; return umschlagLaeuft(s) && t && u.neu ? { id: 'u' + u.teil, wer: t.wer, titel: t.titel, text: t.text, antworten: t.antworten } : undefined; };
/** Wie weit das Ziel des laufenden Schritts ist: [erreicht, nötig] */
function umschlagZiel(s: Spielstand): [number, number] { const u = umschlagStand(s), [k, x] = (UMSCHLAG[u.teil]?.ziel || '').split(':'); if (k === 'stelle') { const p = pferd(s, x); return [!p || weiss(p, 'stelle') ? 1 : 0, 1]; } return k === 'ort' ? [u.basis, 1] : k ? [Math.min(+x, zielWert(s, k) - u.basis), +x] : [0, 1]; }
/** Was gerade zu tun ist, für die Zielliste. null, solange nichts läuft oder eine Szene wartet. */
function umschlagAufgabe(s: Spielstand): { text: string; tipp: string; ist: number; soll: number } | null { const u = umschlagStand(s), t = UMSCHLAG[u.teil]; if (!umschlagLaeuft(s) || !t || u.neu || !t.aufgabe) return null; const [ist, soll] = umschlagZiel(s); return { text: t.aufgabe, tipp: t.tipp && s.tag - u.ab >= TIPP_NACH ? t.tipp : '', ist, soll }; }
/** Der Ort im Tal, der gerade gesucht wird. geheim: Er ist noch zu erraten und gehört nicht auf die Karte. */
function umschlagOrt(s: Spielstand): { id: string; name: string; x: number; z: number; r: number; geheim: boolean } | null { const u = umschlagStand(s), t = UMSCHLAG[u.teil], [k, id] = (t?.ziel || '').split(':'); return k !== 'ort' || u.neu || !umschlagLaeuft(s) ? null : { id, ...UMSCHLAG_ORTE[id], geheim: !!t.tipp && s.tag - u.ab < TIPP_NACH }; }
function umschlagGelesen(s: Spielstand): string { const u = umschlagStand(s), t = UMSCHLAG[u.teil], [k] = (t.ziel || '').split(':'), l = lohnGeben(s, t.lohn, t.wer); s.umschlag = t.ziel ? { teil: u.teil, neu: false, basis: k === 'ort' || k === 'stelle' ? 0 : zielWert(s, k), ab: s.tag } : { teil: UMSCHLAG.length, neu: false, basis: 0, ab: s.tag }; return l; }
/** Nach jedem Befehl: verdientes Zeug aufhängen und Kapitel 9 weiterrücken. */
function wesenNachlauf(s: Spielstand) {
  const u = s.umschlag; if (u && !u.neu && u.teil < UMSCHLAG.length) { const [ist, soll] = umschlagZiel(s); if (ist >= soll) s.umschlag = { teil: u.teil + 1, neu: true, basis: 0, ab: s.tag }; }
  const neu = zeugVerdient(s); if (neu.length && !s.meldung) s.meldung = `Neu in der Sattelkammer: ${ZEUG[neu[0]].name}${neu.length > 1 ? ` und ${neu.length - 1} weitere Teile` : ''}.`;
}

// ---------------------------------------------------------------- Befehle

/** Gegend, in der das Pferd steht, für die Vorliebe. null dazwischen: Hof, Felder, Landstraße. */
function gegendBei(x: number, z: number): Revier | null { for (const g of REVIERE) if (gegendWeite(g, x, z) <= 0) return g; return null; }
/** Wie weit es bis an den Rand einer Gegend ist, 0 oder weniger heißt mittendrin. */
function gegendWeite(g: Revier, x: number, z: number): number {
  if (g === 'dorf') return Math.hypot(x - DORF_ORT[0], z - DORF_ORT[1]) - 16; if (g === 'wald') return Math.hypot(x - WALD_ORT[0], z - WALD_ORT[1]) - 17; if (g === 'ruine') return Math.hypot(x - WARTE_ORT[0], z - WARTE_ORT[1]) - 11;
  return Math.min(Math.hypot(x + 10, z + 5) - 4, Math.hypot(x - klemm(x, 77, 111), z - klemm(z, -11.5, 10.5)), ...[-4, 8, 20, 32, 44, 56].map(q => Math.hypot(x - q, z + 10.8) - 6.5));
}
Object.assign(BEFEHLE, {
  leckerli: (s, id: string, x: Leckerli) => {
    const p = pferd(s, id), g = leckerliHindernis(s, p, x); if (g || !p) return { f: g || 'Kein Pferd' }; const pr = leckerliPreis(s, x); if (pr) geld(s, -pr); const h = tagwerk(s, p); h.l = (h.l || 0) + 1; vergeht(s, 5); zaehl(s, 'leckerli');
    const bah = probiere(s, p, 'bah', x), v = probiere(s, p, 'leckerli', x), { plus, bind } = pferdWirkung(s, p); if (bah.art !== 'genau') { plus('laune', 3); bind(.5); } return { t: bah.art === 'genau' ? bah.t : v.t, w: { art: bah.art === 'genau' ? 'bah' : v.art, gefunden: v.gefunden || bah.gefunden } };
  },
  kraulen: (s, id: string, x: Stelle) => { const p = pferd(s, id), g = kraulHindernis(s, p) || (WAHL.stelle.includes(x) ? null : 'Unbekannt'); if (g || !p) return { f: g || 'Kein Pferd' }; const h = tagwerk(s, p); h.k = (h.k || 0) + 1; vergeht(s, 5); zaehl(s, 'kraulen'); const { plus, bind } = pferdWirkung(s, p); plus('laune', 3); bind(.5); const v = probiere(s, p, 'stelle', x); return { t: v.t, w: { art: v.art, gefunden: v.gefunden } }; },
  zusehen: (s, id: string) => {
    const p = pferd(s, id), g = zusehHindernis(s, p); if (g || !p) return { f: g || 'Kein Pferd' }; tagwerk(s, p).z = 1; vergeht(s, 5); p.bed.laune = klemm(p.bed.laune + 2); const v = probiere(s, p, 'wetter', s.wetter), da = freunde(s, id).filter(q => q.p.ort === 'koppel');
    return { t: `${v.t}${da.length ? da[0].wert > 0 ? ` Daneben steht ${da[0].p.name}, wie immer.` : ` Um ${da[0].p.name} macht ${p.name} einen Bogen.` : ''}`, w: { art: v.art, gefunden: v.gefunden } };
  },
  fragen: (s, id: string, v: Exclude<Vorliebe, 'bah'>) => {
    const p = pferd(s, id), g = frageHindernis(s, p, v); if (g || !p) return { f: g || 'Kein Pferd' }; s.heute.frage = true; const z = WAHL[v].indexOf(p.wesen[v]);
    if (paarOffen(p, v)) { merke(s, p, v, ALLE_BITS(v) & ~(1 << z)); return { t: `Frau Petersen: „${WAHL_NAME[p.wesen[v]]}! Es ist mir beim Abwasch eingefallen.“`, w: { art: 'genau', gefunden: true } }; }
    const fund = merke(s, p, v, ALLE_BITS(v) & ~(3 << (z & ~1))); return { t: `Frau Petersen: „${p.name}? ${PETERSEN[v][z >> 1]}“`, w: { art: 'nah', gefunden: fund } };
  },
  box_tausch: (s, a: string, b: string) => { const i = s.pferde.findIndex(p => p.id === a), j = s.pferde.findIndex(p => p.id === b); if (i < 0 || j < 0 || i === j) return { f: 'Geht nicht' }; const p = s.pferde[i], q = s.pferde[j]; s.pferde[i] = q; s.pferde[j] = p; return { t: `${p.name} und ${q.name} haben die Boxen getauscht.` }; },
  absatteln: (s, id = '') => { const l = s.pferde.filter(p => p.gesattelt && (!id || p.id === id)); if (!l.length) return { f: 'Trägt keinen Sattel' }; if (l.some(p => s.ritt?.p === p.id)) return { f: 'Ist unterwegs' }; for (const p of l) { delete p.gesattelt; p.bed.laune = klemm(p.bed.laune + 2); } zaehl(s, 'absatteln'); return { t: l.length > 1 ? 'Alle abgesattelt.' : `${l[0].name} schüttelt sich vom Kopf bis zum Schweif.` }; },
  zeugkauf: (s, id: string, pid = '') => { const g = zeugHindernis(s, id); if (g) return { f: g }; const z = ZEUG[id], p = pferd(s, pid); if (z.gold) s.gold -= z.gold; else geld(s, -z.preis!); s.zeug.push(id); if (p) p.zeug[z.art] = id; return { t: p ? `${z.name}: Steht ${p.name} gut.` : `${z.name} hängt jetzt in der Sattelkammer.` }; },
  zeug: (s, pid: string, id: string) => { if (!(id in ZEUG) || !zeugDa(s, id)) return { f: 'Hängt nicht in der Sattelkammer' }; const l = pid === 'alle' ? s.pferde : s.pferde.filter(p => p.id === pid); if (!l.length) return { f: 'Kein Pferd' }; for (const p of l) p.zeug[ZEUG[id].art] = id; return pid === 'alle' ? { t: `${ZEUG[id].name} für alle.` } : {}; },
  frisur: (s, pid: string, f: Frisur) => { const l = pid === 'alle' ? s.pferde : s.pferde.filter(p => p.id === pid); if (!l.length || !frisurOk(f)) return { f: 'Geht nicht' }; for (const p of l) p.frisur = f; return {}; },
  // ---- Vom Sattel aus
  gebiet: (s, g: Revier) => { const p = s.ritt && pferd(s, s.ritt.p); if (!p) return { f: 'Nur vom Sattel aus' }; if (!REVIERE.includes(g)) return { f: 'Unbekannt' }; if (s.ritt!.war?.includes(g)) return { f: 'Hier warst du heute schon' }; (s.ritt!.war = s.ritt!.war || []).push(g); const r = probiere(s, p, 'gelaende', g); return r.neu || r.art === 'genau' ? { t: r.t, w: { art: r.art, gefunden: r.gefunden } } : {}; },
  ort: (s, id: string) => { const o = umschlagOrt(s); if (!s.ritt) return { f: 'Nur vom Sattel aus' }; if (!o || o.id !== id) return { f: 'Hier ist nichts' }; const t = UMSCHLAG[umschlagStand(s).teil]; s.umschlag!.basis = 1; return { t: t.fund || 'Hier ist es.', w: { ort: id } }; },
} as typeof BEFEHLE);
