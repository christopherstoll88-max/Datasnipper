// Rechnet Bilder aus dem Spiel mit fester Kamera. Aufruf: node bild.mjs liste.mjs zielordner [namen,…]
import { auf } from '../../test/lauf.mjs'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const Q = fileURLToPath(new URL('.', import.meta.url)), [, , liste, ziel, nur] = process.argv; fs.mkdirSync(ziel, { recursive: true });
const L = (await import(path.resolve(liste))).default.filter(q => !nur || nur.split(',').includes(q.n)), stand = fs.readFileSync(Q + '../grafikprobe/stand6.json', 'utf8');
const a = await auf({ datei: true, w: 640, h: 360, grafik: 'niedrig', spar: 100000 }), { p } = a; await p.waitForSelector('#name', { timeout: 20000 }); await p.addScriptTag({ content: fs.readFileSync(Q + '../grafikprobe/nah.js', 'utf8') });
for (const q of L) { const t = Date.now(), r = await p.evaluate(q => { try { return window.NAH(q); } catch (e) { return { fehler: e.stack.slice(0, 700) }; } }, { w: 1280, h: 720, ...q, stand }); if (r.fehler) { console.log(q.n, r.fehler); continue; } fs.writeFileSync(path.join(ziel, q.n + '.jpg'), Buffer.from(r.bild.split(',')[1], 'base64')); console.log(q.n, q.guete || 'hoch', 'Dreiecke', r.dreiecke, 'Aufrufe', r.ruf, Date.now() - t + ' ms'); }
if (a.fehler.length) console.log(a.fehler.slice(0, 4).map(f => String(f).slice(0, 900))); await a.zu(); process.exit();
