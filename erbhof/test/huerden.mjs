// Prüft jedes Hindernis im Tal von beiden Seiten: Wer es kann, kommt aus dem Stand im Trab hinüber. Wer es nicht kann, kommt nicht hinüber, auch nicht mit einem Sprung auf Zuruf.
import { auf } from './lauf.mjs'; const a = await auf({ datei: true, w: 400, h: 300, grafik: 'niedrig', spar: 100000 }), { p } = a; let schlecht = 0; await p.waitForFunction(() => typeof Ritt === 'function', null, { timeout: 60000 });
const l = await p.evaluate(() => {
  const K = new Klotzraster([...landKloetze({ stufe: 9, projekte: [], bauten: [] })]), aus = [], pf = v => ({ id: 'x', name: 'X', rasse: 'Freizeitpferd', groesse: 1, charakter: 'mutig', art: 'Stute', bed: {}, wert: { tempo: v, springen: v, ausdauer: v, rittig: v, gehorsam: v }, bindung: 50 });
  const lage = (r, h) => (r.x - h.x) * Math.cos(h.dreh) - (r.z - h.z) * Math.sin(h.dreh);
  for (const h of HUERDEN) for (const sg of [1, -1]) {
    const start = (v, d, gang) => { const r = new Ritt(pf(v), h.x - Math.cos(h.dreh) * sg * d, h.z + Math.sin(h.dreh) * sg * d, sg > 0 ? h.dreh : h.dreh + Math.PI, K); r.gang = gang; r.leit = () => { const q = lage(r, h) * sg, zx = h.x + Math.cos(h.dreh) * sg * (q + 3), zz = h.z - Math.sin(h.dreh) * sg * (q + 3); return Math.max(-1, Math.min(1, -winkel(richtung(zx - r.x, zz - r.z) - r.blick) * 2.4)); }; return r; }, drueben = r => lage(r, h) * sg > h.t / 2 + .3;
    // im Schritt heran, stehen bleiben lassen, dann höchstens dreimal antraben
    { const r = start(100, 3 + h.t / 2, 1); let t = 0, ruhe = 0, mal = 0; for (; t < 45 && !drueben(r); t += 1 / 30) { r.schritt(1 / 30, 0); r.ereignisse.length = 0; if (r.gang === 0) { ruhe += 1 / 30; if (ruhe > 2) { ruhe = 0; mal++; r.gang = 2; } } } aus.push([h.id, sg, 'kann', drueben(r), mal, +t.toFixed(1)]); }
    // zu schwach: aus jedem Gang, in jedem Abstand auf Zuruf gesprungen
    if (h.ab > 5) { let durch = 0; for (const g of [2, 3, 4]) for (let d = .3; d < 5; d += .1) { const r = start(5, 7 + h.t / 2, g); let huepf = false; for (let t = 0; t < 9 && !drueben(r); t += 1 / 30) { if (!huepf && -lage(r, h) * sg - h.t / 2 < d) { r.huepfe(); huepf = true; } r.schritt(1 / 30, 0); r.ereignisse.length = 0; } if (drueben(r)) durch++; } aus.push([h.id, sg, 'gesperrt', !durch, durch]); }
  }
  return aus;
});
for (const q of l) if (!q[3]) { schlecht++; console.log('SCHLECHT', JSON.stringify(q)); } console.log(`${l.filter(q => q[2] === 'kann').length} Anritte aus dem Stand, höchstens ${Math.max(...l.filter(q => q[2] === 'kann').map(q => q[4]))}-mal neu angetrabt; ${l.filter(q => q[2] === 'gesperrt').length} gesperrte Seiten`); if (a.fehler.length) { schlecht++; console.log(a.fehler.slice(0, 3)); } await a.zu(); process.exit(schlecht ? 1 : 0);
