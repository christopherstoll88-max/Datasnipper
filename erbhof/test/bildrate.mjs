// Prüft die Anzeige der Bildrate über echte Knöpfe und die Automatik: bei zu wenig Bildern sinkt erst die Auflösung, dann die Stufe.
import { auf, ablage as S } from './lauf.mjs'; import fs from 'node:fs'; import assert from 'node:assert';
const a = await auf({ datei: true, w: 1180, h: 700, grafik: 'auto', spar: 60, stand: fs.readFileSync(`${S}/stand6.json`, 'utf8') }), { p } = a;
try {
  await p.waitForSelector('[data-a="weiter"]', { timeout: 20000 }); await p.click('[data-a="weiter"]'); await p.waitForTimeout(900); for (let i = 0; i < 8 && await p.evaluate(() => { const d = document.querySelector('#dialog'); if (d.hidden) return false; d.querySelector('[data-d]').click(); return true; }); i++) await p.waitForTimeout(250);
  assert(await p.isHidden('#rate')); await p.click('[data-a="blatt:menue"]'); await p.waitForTimeout(200); await p.evaluate(() => [...document.querySelectorAll('#blatt .tabs [data-a]')].find(b => /einstellungen/.test(b.dataset.a)).click()); await p.waitForTimeout(200);
  await p.click('[data-a="wahl:rate:an"]'); await p.waitForTimeout(1200); assert(await p.isVisible('#rate')); const text = (await p.innerText('#rate')).replace(/\n+/g, ' '); assert.match(text, /^\d+ Bilder\/s (Hoch|Mittel|Niedrig) · tiefster Wert \d+ [\d.]+ Dreiecke$/); assert.equal(await p.evaluate(() => localStorage.getItem('erbhof_rate')), 'an'); console.log('Anzeige:', text);
  // Langsame Geräte nachstellen: die Zeit zwischen zwei Bildern künstlich vorgeben, erst 25, dann 10 Bilder je Sekunde
  const weg = await p.evaluate(async () => { const r = [], merk = () => { const z = `${buehne.guete} ${buehne.skala}`; if (r.at(-1) !== z) r.push(z); }, roh = window.requestAnimationFrame.bind(window), t0 = Date.now(); let u = performance.now() + 1e6, takt = 40; window.requestAnimationFrame = f => roh(() => { u += takt; f(u); });
    while (Date.now() - t0 < 40000 && buehne.guete !== 'niedrig') { merk(); if (buehne.skala < 1) takt = 100; await new Promise(f => setTimeout(f, 20)); } merk(); return r; });
  console.log('Automatik:', weg.join(' → ')); assert.equal(weg[0], 'hoch 1'); assert.equal(weg[1], 'hoch 0.85'); assert(weg.at(-1).startsWith('niedrig'));
  await p.click('[data-a="wahl:rate:aus"]'); assert(await p.isHidden('#rate')); assert.deepEqual(a.fehler, []);
} catch (e) { process.exitCode = 1; console.log('ABBRUCH', e.message.slice(0, 400), a.fehler.slice(0, 2)); }
await a.zu(); process.exit();
