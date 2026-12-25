// Gemeinsamer Anlauf der Oberflächentests: startet den Server mit eigener Datenablage und öffnet eine Seite.
// raff: Spielzeit je Bild in ms, spar: die Welt nur in jedem n-ten Bild zeichnen, Porträts immer. Beides macht Tests ohne Grafikkarte schnell.
import { createRequire } from 'node:module'; import { spawn } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const vor = ([g, st, k, raff, spar]) => { if (spar) { const z = setInterval(() => { try { if (buehne?.r) { clearInterval(z); const o = buehne.zeige.bind(buehne); let n = 0; buehne.zeige = (...q) => { if (window.alles || n++ % spar === 0) o(...q); }; } } catch { } }, 5); } if (raff) { const r = window.requestAnimationFrame.bind(window); let u = 0; window.requestAnimationFrame = f => r(() => { u += raff; f(u); }); } if (k) { const r = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = f => setTimeout(() => r(f), k); } if (g) localStorage.setItem('erbhof_grafik', g); if (st) localStorage.setItem('erbhof_v1', st); };
export const hier = new URL('..', import.meta.url).pathname, ablage = process.env.ABLAGE || path.join(os.tmpdir(), 'erbhof-test'); fs.mkdirSync(ablage, { recursive: true });
export const neueSeite = async (ctx, url, o, fehler = []) => { const p = await ctx.newPage(); p.setDefaultNavigationTimeout(90000); p.on('pageerror', e => fehler.push('SEITE ' + (e.stack || e.message).slice(0, 400))); await p.addInitScript(vor, [o.grafik || 'niedrig', o.stand || null, 0, o.raff || 0, o.spar || 0]); if (url) await p.goto(url); return p; };
export async function auf({ port = 18950, w = 1280, h = 760, handy = false, grafik = 'mittel', stand = null, datei = false, takt = 0, raff = 0, spar = 0 } = {}) {
  let srv = null; if (!datei) { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'erbhof-')); srv = spawn('node', ['--no-warnings', hier + 'server/server.mjs'], { env: { ...process.env, PORT: port, DATEN: d, TESTSHOP: '1', PRUEFTEMPO: '1000000' }, stdio: ['ignore', 'ignore', 'inherit'] }); process.on('exit', () => srv.kill()); for (const x of ['SIGTERM', 'SIGINT']) process.on(x, () => process.exit(124)); await new Promise(r => setTimeout(r, 900)); }
  const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await br.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: handy, hasTouch: handy }); const p = await ctx.newPage(), fehler = []; p.setDefaultNavigationTimeout(90000);
  p.on('pageerror', e => fehler.push('SEITE ' + (e.stack || e.message).slice(0, 400))); p.on('console', m => { if (m.type() === 'error' || /not an instance/.test(m.text())) if (!/fonts\.g|ERR_|Failed to load/.test(m.text())) fehler.push('KONSOLE ' + m.text().slice(0, 300)); });

  if (process.env.STRENG) await p.addInitScript(fs.readFileSync(hier + 'test/streng.js', 'utf8')); // rechnet wie eine echte Grafikkarte und sucht ungültige Bildpunkte
  await p.addInitScript(vor, [grafik, stand, takt, raff, spar]);
  await p.goto(datei ? 'file://' + hier + 'dist/index.html' : `http://127.0.0.1:${port}/`); return { p, br, ctx, fehler, zu: async () => { await br.close(); srv?.kill(); } };
}
