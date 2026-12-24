// Das Tal: Aus den Karten aller Höfe entstehen Nachbarn, Ranglisten, Markt und gemeinsame Ziele. Server und Browser rechnen gleich.

interface RangZeile { hof: string; name: string; n: number; pferd?: Karte['pferde'][number] }
interface Tal { hoefe: Karte[]; zahl: number; taten: number; /** Echte Woche seit Beginn des Tals, 0 ohne Tal */ woche: number; rang: { pferde: RangZeile[]; sterne: RangZeile[]; funde: RangZeile[]; taten: RangZeile[]; woche: RangZeile[]; wochenVereine: { name: string; n: number; hoefe: number }[]; vereine: { name: string; n: number; hoefe: number }[] }; markt: Handel[] }
const LEERES_TAL: Tal = { hoefe: [], zahl: 0, taten: 0, woche: 0, rang: { pferde: [], sterne: [], funde: [], taten: [], woche: [], wochenVereine: [], vereine: [] }, markt: [] };

/** verkauft: Angebote, die schon einen Käufer haben („hof:angebot“). */
function talBild(karten: Karte[], ich: string, verkauft: (id: string) => boolean = () => false, woche = 0, max = 40): Tal {
  const oben = (wert: (k: Karte) => number) => karten.map(k => ({ hof: k.id, name: k.name, n: wert(k) })).filter(z => z.n > 0).sort((a, b) => b.n - a.n || a.name.localeCompare(b.name)).slice(0, 20);
  const pferde: RangZeile[] = []; for (const k of karten) for (const p of k.pferde) if (p.w > 0) pferde.push({ hof: k.id, name: k.name, n: p.w, pferd: p }); pferde.sort((a, b) => b.n - a.n);
  const inWoche = (k: Karte) => woche && k.woche[0] === woche ? k.woche[1] : 0, vereine = (wert: (k: Karte) => number) => { const v = new Map<string, { name: string; n: number; hoefe: number }>(); for (const k of karten) if (k.verein) { const q = v.get(k.verein) || { name: k.verein, n: 0, hoefe: 0 }; q.n += wert(k); q.hoefe++; v.set(k.verein, q); } return [...v.values()].sort((a, b) => b.n - a.n); };
  const markt: Handel[] = []; for (const k of karten) if (k.id !== ich) for (const a of k.angebote) { const id = k.id + ':' + a.id; if (!verkauft(id)) markt.push({ id, hof: k.id, von: k.name, preis: a.preis, pferd: a.pferd }); }
  return { hoefe: karten.filter(k => k.id !== ich).sort((a, b) => (b.zeit || 0) - (a.zeit || 0)).slice(0, max), zahl: karten.length, taten: karten.reduce((a, k) => a + k.taten, 0), woche, rang: { pferde: pferde.slice(0, 20), sterne: oben(k => k.sterne), funde: oben(k => k.funde), taten: oben(k => k.taten), woche: oben(inWoche), wochenVereine: vereine(inWoche).filter(v => v.n > 0), vereine: vereine(k => k.taten) }, markt: markt.slice(0, 40) };
}
