// Stellt die Dorfleute nach ihrem Tagesablauf (1k-dorf.ts) ins Bild: Plätze, Wege, Stuben. Wer angetippt wird, sagt dorfTipp.

type DorfStelle = { x: number; z: number; blick: number; y?: number };
/** So viel braucht dieses Bild von einer Stube (2k-stuben.ts, STUBEN): Tür und Plätze innen. */
type StubenOrt = { id: string; vor: { x: number; z: number; blick: number }; plaetze: { id: string; x: number; y: number; z: number; blick: number }[] };
/** Wer im Haus ist, hat innen. Bei geschlossenem Haus steht er nicht im Bild. */
interface DorfFigur { id: string; x: number; z: number; y: number; innen: string }

/** Welcher Platz der Stube zu p1 bis p4 gehört: [im Sitzen, im Stehen]. */
const STUBENPLATZ: Record<string, [string, string][]> = {
  gasthaus: [['theke', 'theke'], ['stamm1', 'tresen'], ['tisch1', 'mitte'], ['stamm2', 'mitte']], schule: [['tafel', 'tafel'], ['zimmer', 'karte'], ['pult1', 'fernrohr'], ['pult4', 'karte']], schmiede: [['amboss', 'amboss'], ['trog', 'trog'], ['werkbank', 'werkbank'], ['tor', 'tor']],
  kirche: [['orgel', 'orgel'], ['chor1', 'chor1'], ['chor2', 'chor2'], ['bank2', 'altar']], laden: [['theke', 'theke'], ['kaffee', 'kunde'], ['sessel', 'schlange'], ['kuchen', 'ofen']], bahnhof: [['telegraf', 'schalter'], ['kammer', 'gepaeck'], ['bank2', 'kunde'], ['bank1', 'ofen']],
};
const SITZT = new Set<string>(['sitzt', 'tisch', 'trinkt', 'liest']), STUBENTUER: Record<string, string> = { gasthaus: 'gasthof', schule: 'schule', schmiede: 'schmiede', laden: 'baecker' }, HAUSTUER = new Set(['post', 'schule', 'schmiede', 'muehlgasse', 'linden', 'obst', 'arzt']);
const DORFSTELLE: Record<string, () => DorfStelle> = (() => {
  const w = weltOrt, zu = (o: Ort, dreh = 0): DorfStelle => ({ x: o[0], z: o[1], blick: zuMitte(o) + dreh }), bank = (i: number) => () => zu(w(...pol(BANK_A[i], 5.44))), stand = (i: number) => () => zu(w(...ausLokal([...pol(STAENDE[i][0], 9.4), STAENDE[i][0] + Math.PI], 0, .85)), Math.PI), balken = (x: number) => () => zu(w(...ausLokal(ANBINDE_ORT, x, .85)), Math.PI);
  return {
    brunnen: () => zu(w(1.5, 1.75)), saeule: () => { const l = Math.hypot(...LITFASS), k = 1 - .95 / l; return zu(w(LITFASS[0] * k, LITFASS[1] * k), Math.PI); }, bank1: bank(0), bank2: bank(1), bank3: bank(2), bank4: bank(3), bank5: bank(4), bank6: bank(5), stand1: stand(0), stand2: stand(1), stand3: stand(2),
    schulhof: () => zu(vorTuer('schule', .3, .75)), kirchhof: () => zu(w(...ausLokal(KIRCHE_ORT, .5, 2.35))), schmiedetuer: () => zu(vorTuer('schmiede', .25)), gasthoftuer: () => zu(vorTuer('gasthof', .35)), anbinde1: balken(-1.1), anbinde2: balken(.35),
    trecker: () => { const o = w(-9.3, 13.2); return { x: o[0], z: o[1], blick: blickNach(-1, -.7) }; }, dorfstrasse: () => { const o = w(2.6, 8.4); return { x: o[0], z: o[1], blick: -Math.PI / 2 }; }, buehne: () => zu(w(...ausLokal(BUEHNE_ORT, .5, 1.45))), bahnsteig: () => ({ x: BAHNHOF_ORT[0] + 4.6, z: BAHNHOF_ORT[1] - 1.35, blick: Math.PI / 2 }), hinaus: () => zu(w(.6, 17)),
    ...Object.fromEntries(Array.from({ length: 10 }, (_, i) => ['feuer' + (i + 1), () => { const [u, v] = FEUER_DORF[i >> 1], l = Math.hypot(u, v), q = i % 2 ? 1 : -1, x = u - u / l * .42 - v / l * .66 * q, z = v - v / l * .42 + u / l * .66 * q, o = w(x, z), f = w(u, v); return { x: o[0], z: o[1], blick: blickNach(f[0] - o[0], f[1] - o[1]) }; }])),
  };
})();
/** Tür einer Stube, eines Wohnhauses oder der Weg aus dem Dorf hinaus. */
function dorfTuer(ort: string, stuben: readonly StubenOrt[]): DorfStelle {
  const S = stuben.find(q => q.id === ort), an = (o: Ort): DorfStelle => ({ x: o[0], z: o[1], blick: zuMitte(o) }); if (S) return { x: S.vor.x, z: S.vor.z, blick: S.vor.blick + Math.PI };
  return ort === 'kirche' ? an(weltOrt(...ausLokal(KIRCHE_ORT, 0, 2.3))) : ort === 'bahnhof' ? DORFSTELLE.bahnsteig() : ort in STUBENTUER ? an(vorTuer(STUBENTUER[ort])) : HAUSTUER.has(ort) ? an(vorTuer(ort)) : DORFSTELLE.hinaus();
}
/** Ort aus dorfOrt („bank2“, „gasthaus:p3“, „post“) als Stelle draußen. Ohne Stuben stehen die Leute nebeneinander vor der Tür, damit man sie trotzdem trifft. */
function dorfStelle(ort: string, stuben: readonly StubenOrt[]): DorfStelle {
  const [o, p] = ort.split(':'); if (o in DORFPLAETZE) return DORFSTELLE[o](); const t = dorfTuer(o, stuben); if (!p || stuben.some(q => q.id === o)) return t; const x = [-.8, .75, -1.5, 1.45][+p[1] - 1] || 0, z = [.25, .3, .75, .8][+p[1] - 1] || 0, b = t.blick; return { x: t.x + Math.sin(b) * x + Math.cos(b) * z, z: t.z + Math.cos(b) * x - Math.sin(b) * z, blick: b };
}
function stubenStelle(S: StubenOrt, platz: string, haltung: string): DorfStelle & { y: number } { const i = +platz[1] - 1, n = STUBENPLATZ[S.id]?.[i]?.[SITZT.has(haltung) ? 0 : 1], q = S.plaetze.find(k => k.id === n) || S.plaetze[i % S.plaetze.length]; return { x: q.x, z: q.z, blick: q.blick, y: q.y + (SITZT.has(haltung) ? .28 : 0) }; }

/** Bänke gibt es erst ab dem zweiten Dorfausbau, den Bahnhof ab dem zehnten, die Bühne ab dem zwölften. Vorher steht man dort, und niemand redet davon. */
const ohneBank = (l: LeuteLage) => dorfStufe < 2 && l.art === 'platz' && l.ort.startsWith('bank'), satzPasst = (x: string) => dorfStufe > 1 || !/diese[r]? Bank/i.test(x);
const dorfWoHier = (l: LeuteLage): string => ohneBank(l) ? dorfWo(l).replace('auf der Bank ', '') : l.ort === 'buehne' && l.art === 'platz' && dorfStufe < 12 ? 'auf dem Dorfplatz' : l.ort === 'bahnhof' && l.art === 'stube' && dorfStufe < 10 ? 'am Gleis' : dorfWo(l);
/** soll: wohin die Figur gerade will. Wechselt das, geht sie dorthin, statt zu springen. */
const dorfGang = new Map<string, Laeufer & { soll: string }>();
/** Zeigt alle, die gerade im Dorf sind. offen ist die Stube, in die man hineinsieht. Nimmt die Uhrzeit, wie sie ist: Wer unterwegs ist, geht zu Ende, auch wenn die Uhr steht. */
function dorfMenschen(w: HofWelt, zeit: number, dt: number, s: Spielstand, stuben: readonly StubenOrt[] = [], offen = '', spricht: { id: string; miene: Miene; zu: V3 } | null = null): DorfFigur[] {
  const r: DorfFigur[] = []; for (const [i, id] of DORFLEUTE.entries()) {
    if (!dorfBekannt(s, id)) continue; const l = dorfLage(s, id), ziel = l.art === 'weg' ? l.nach! : l.platz ? `${l.ort}:${l.platz}` : l.ort; let g = dorfGang.get(id); const S = stuben.find(q => q.id === l.ort);
    const zu = dorfStelle(ziel, stuben); if (!g) { if (l.art === 'daheim') continue; g = { x: zu.x, z: zu.z, blick: zu.blick, ziel: [], warte: 0, phase: i * .3, soll: ziel }; if (l.art === 'weg') { const v = dorfStelle(l.von!, stuben), weg = [[v.x, v.z] as Ort, ...dorfWeg(v.x, v.z, zu.x, zu.z)]; let rest = l.t! * weg.reduce((n, o, k) => k ? n + Math.hypot(o[0] - weg[k - 1][0], o[1] - weg[k - 1][1]) : 0, 0), k = 1; g.x = v.x; g.z = v.z; while (k < weg.length) { const d = Math.hypot(weg[k][0] - g.x, weg[k][1] - g.z); if (d > rest) { g.x += (weg[k][0] - g.x) * rest / d; g.z += (weg[k][1] - g.z) * rest / d; break; } rest -= d; g.x = weg[k][0]; g.z = weg[k][1]; k++; } g.ziel = weg.slice(k); } dorfGang.set(id, g); }
    if (g.soll !== ziel) { g.soll = ziel; g.ziel = dorfWeg(g.x, g.z, zu.x, zu.z); } let h: Haltung = 'geht', y = 0, o: DorfStelle = g, innen = ''; const redet = spricht?.id === id;
    if (redet && g.ziel.length) { h = 'steht'; dreheZu(g, richtung(spricht!.zu[0] - g.x, spricht!.zu[2] - g.z), dt, 5); } else if (geh(g, dt, 1.05, 1.05)) {
      if (l.art === 'daheim') { dorfGang.delete(id); continue; } if (S && l.platz) { innen = l.ort; if (offen === l.ort) { const q = stubenStelle(S, l.platz, l.haltung); y = q.y; h = l.haltung as Haltung; if (redet && !SITZT.has(h)) dreheZu(g, richtung(spricht!.zu[0] - q.x, spricht!.zu[2] - q.z), dt, 5); else g.blick = q.blick; o = { x: q.x, z: q.z, blick: g.blick }; } else { r.push({ id, x: S.vor.x, z: S.vor.z, y: DORF_Y, innen }); continue; } }
      else { h = l.art === 'weg' ? 'steht' : l.haltung as Haltung; if (Math.hypot(zu.x - g.x, zu.z - g.z) < .9) { g.x += (zu.x - g.x) * Math.min(1, dt * 3); g.z += (zu.z - g.z) * Math.min(1, dt * 3); } if ((l.art === 'stube' || ohneBank(l)) && SITZT.has(h)) h = 'steht'; dreheZu(g, redet && !SITZT.has(h) ? richtung(spricht!.zu[0] - g.x, spricht!.zu[2] - g.z) : zu.blick, dt, 5); }
    }
    const sitzt = SITZT.has(h), m = w.menschStelle({ id: 'dorf' + id, bild: KOPFBILD[id], x: o.x, z: o.z, blick: o.blick, haltung: h, phase: h === 'geht' ? g.phase : zeit + i, ...(redet ? { miene: spricht!.miene, spricht: 1, blickZu: spricht!.zu } : {}) }, zeit + i * 1.7); (m.stoffe.userData.u as FellWerte).uStube.value = innen ? 1 : 0; if (innen) m.position.y = y; else if (sitzt) m.position.y -= .15; r.push({ id, x: o.x, z: o.z, y: innen ? y : hoehe(o.x, o.z) - (sitzt ? .17 : 0), innen });
  } return r;
}
/** Wen ein Tipp auf den Schirm meint: die nächste Figur im Umkreis von 44 Punkten. Wer in einem geschlossenen Haus ist, zählt nicht. */
function dorfTipp(w: HofWelt, l: DorfFigur[], x: number, y: number, offen = ''): string { let best = '', m = 44; for (const q of l) { if (q.innen && q.innen !== offen) continue; const [a, b] = w.aufSchirm(q.x, q.y + .7, q.z), d = Math.hypot(a - x, (b - y) * .75); if (d < m) { m = d; best = q.id; } } return best; }
/** Zuruf im Vorbeigehen, passend zu Ort, Tageszeit und Wetter. */
const dorfZuruf = (s: Spielstand, id: string, n: number): string | undefined => { const l = dorfLage(s, id).satz.filter(satzPasst); return l.length ? l[n % l.length] : undefined; };
