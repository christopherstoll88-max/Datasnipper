// Zwei Geräte reiten im selben Tal und sehen einander: ein Rechner und ein Handy am echten Server.
import { auf, neueSeite, ablage as S } from './lauf.mjs'; import { spieler, eintritt, druck } from './zwei.mjs';
const port = +(process.env.PORT0 || 18970), url = `http://127.0.0.1:${port}/`, a = await auf({ port, w: 800, h: 450, grafik: 'niedrig', spar: 30 }), { p, br } = a, t0 = Date.now(), uhr = () => `nach ${((Date.now() - t0) / 1000).toFixed(0)} s`; let schlecht = 0;
const pruef = (n, ok, was = '') => { if (!ok) schlecht++; console.log(`${ok ? 'gut     ' : 'SCHLECHT'} ${n}${was !== '' ? ': ' + was : ''}`); };
const foto = async (p, n) => { await p.evaluate(() => { window.alles = 1; }); await p.waitForTimeout(500); await p.screenshot({ path: `${S}/gemeinsam_${n}.png` }); await p.evaluate(() => { window.alles = 0; }); };
try {
  const c2 = await br.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true }), q = await neueSeite(c2, '', { spar: 30 }, a.fehler), [sa, sb] = await Promise.all([spieler(url)('Flora', 6, 3), spieler(url)('Kasimir', 6, 5)]);
  await Promise.all([p, q].map((x, i) => eintritt(url)(x, [...(i ? sb : sa), ['erbhof_rittneu', '1'], ['erbhof_reitbrief', '1']])));
  for (const x of [p, q]) { await x.evaluate(() => { document.querySelector('#herde [data-a^="pferd:"]').click(); }); const k = await x.waitForSelector('#blatt [data-a^="aufsitzen:"]', { timeout: 20000 }); await k.click(); await x.waitForFunction(() => !!ritt, null, { timeout: 5000 }); await x.evaluate(() => { ritt.x = 6.65; ritt.z = 13.9; ritt.blick = -Math.PI / 2; }); }
  pruef('Beide sitzen im Sattel', true, uhr());
  // Beide reiten selbst durchs Tor auf die Landstraße nach Osten, das Handy kommt etwas später
  const lenker = `(gang) => { window.reiter = setInterval(() => { const r = ritt; if (!r) return; const z = r.z < 13.8 ? [6.65, 14.2] : [60, 14.67], d = winkel(Math.atan2(-(z[1] - r.z), z[0] - r.x) - r.blick); document.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyA', bubbles: true })); document.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyD', bubbles: true })); if (Math.abs(d) > .1) document.dispatchEvent(new KeyboardEvent('keydown', { code: d > 0 ? 'KeyA' : 'KeyD', key: 'x', bubbles: true })); r.gang = Math.abs(d) > 1 ? 1 : r.x > 44 ? 0 : gang; }, 40); }`;
  await p.evaluate(`(${lenker})(3)`); await p.waitForTimeout(1500); await q.evaluate(`(${lenker})(3)`);
  await p.waitForFunction(() => ritt.x > 16, null, { timeout: 20000 });
  const lies = x => x.evaluate(() => ({ t: Date.now(), x: ritt.x, z: ritt.z, v: ritt.v, andere: [...mitreiter.l.keys()].map(id => mitreiter.bild(id, performance.now())) }));
  const ab = [[], []]; for (let i = 0; i < 14; i++) { const [m, n] = await Promise.all([lies(p), lies(q)]); for (const [k, ich, du] of [[0, m, n], [1, n, m]]) { const s = du.andere[0]; if (s) ab[k].push(Math.hypot(s.x - ich.x, s.z - ich.z)); } if (i === 7) await foto(q, 'handy'); await p.waitForTimeout(150); }
  const mw = l => l.length ? l.reduce((x, y) => x + y, 0) / l.length : 99; pruef('Das Handy sieht den Rechner', ab[0].length > 9 && mw(ab[0]) < 2.5, `${ab[0].length} von 14 Blicken, im Mittel ${mw(ab[0]).toFixed(2)} Einheiten daneben, höchstens ${Math.max(...ab[0]).toFixed(2)}`); pruef('Der Rechner sieht das Handy', ab[1].length > 9 && mw(ab[1]) < 2.5, `${ab[1].length} von 14 Blicken, im Mittel ${mw(ab[1]).toFixed(2)}, höchstens ${Math.max(...ab[1]).toFixed(2)}`);
  await q.waitForFunction(() => ritt.v < .1 && ritt.x > 38, null, { timeout: 20000 }).catch(() => { }); await Promise.all([foto(p, 'pc'), foto(q, 'handy2')]);
  await druck(p, 'heimreiten'); await q.waitForFunction(() => !mitreiter.l.size, null, { timeout: 8000 }).then(() => pruef('Wer heimreitet, verschwindet', true), () => pruef('Wer heimreitet, verschwindet', false));
} catch (e) { schlecht++; console.log('ABBRUCH', uhr(), e.message.slice(0, 400)); }
pruef('Keine Fehler', !a.fehler.length, a.fehler.slice(0, 3).join(' | ')); await a.zu(); process.exit(schlecht ? 1 : 0);
