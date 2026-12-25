// Bilder vom freien Reiten aus dem echten Spiel, ohne Anzeigen. Aufruf: node ritt.mjs zielordner [gruppe,…]
import { auf } from '../../test/lauf.mjs'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const Q = fileURLToPath(new URL('.', import.meta.url)), [, , ziel, nur] = process.argv; fs.mkdirSync(ziel, { recursive: true }); const guete = process.env.GRAFIK || 'mittel';
// Gruppe: [Spieltag, Minute, Wetter, Pferd, [Name, x, z, Blick in Grad, Gang, Ansicht, Sekunden Anlauf]…]
const G = {
  sommer: [22, 660, 'sonne', 1, ['strasse', 30, 14.67, 2, 3, 'neben', .7], ['platz', 66.5, -19, 288, 1, 'vor', .5]], herbst: [40, 690, 'sonne', 3, ['bruecke', 66, 6.5, 90, 2, 'hinter', .3]],
  morgen: [12, 450, 'sonne', 0, ['tor', 6.65, 13.6, 280, 2, 'vor', .7], ['wald', -47, -31, 150, 2, 'neben', .6]],
  abend: [24, 1190, 'sonne', 2, ['auen', 88.5, 9.3, 12, 3, 'neben', .8], ['schloss', -9.6, .5, 96, 2, 'neben', 1.1]],
  regen: [26, 760, 'regen', 1, ['furt', -10, 1.6, 95, 2, 'vor', .9]], winter: [54, 640, 'sonne', 0, ['schnee', 20, -11.6, 0, 3, 'vor', .7]],
};
for (const [g, [tag, min, wetter, wer, ...L]] of Object.entries(G).filter(([g]) => !nur || nur.split(',').includes(g))) {
  const st = JSON.parse(fs.readFileSync(Q + '../grafikprobe/stand6.json', 'utf8')); Object.assign(st, { tag, min, wetter }); for (const p of st.pferde) { Object.assign(p.bed, { futter: 90, wasser: 90, sauber: 95, bewegung: 40, gesund: 100 }); p.krank = 0; p.sperre = 0; }
  const a = await auf({ datei: true, w: 1280, h: 720, grafik: guete, stand: JSON.stringify(st), spar: 100000 }), { p } = a; p.setDefaultTimeout(60000); await p.evaluate(() => localStorage.setItem('erbhof_rittneu', '1')); await p.waitForSelector('[data-a=weiter]'); await p.click('[data-a=weiter]'); await p.waitForTimeout(500);
  await p.evaluate(wer => { for (let i = 0; i < 8; i++) document.querySelectorAll('#dialog [data-d]').forEach(b => b.click()); const l = document.querySelectorAll('#herde [data-a^="pferd:"]'), b = document.createElement('button'); b.dataset.a = 'aufsitzen:' + l[wer % l.length].dataset.a.split(':')[1]; document.body.append(b); b.click(); b.remove(); }, wer); await p.waitForFunction(() => !!ritt);
  for (const [n, x, z, grad, gang, kam, sek] of L) {
    await p.evaluate(([x, z, g, gang, sek]) => { document.querySelectorAll('#dialog [data-d]').forEach(b => b.click()); ritt.x = x; ritt.z = z; ritt.blick = g * Math.PI / 180; ritt.y = reitHoehe(x, z); ritt.gang = gang; ritt.v = GANG_V[gang]; for (let i = 0; i < sek * 30; i++) ritt.schritt(1 / 30, 0); ritt.gang = 0; ritt.schritt = () => { }; }, [x, z, grad, gang, sek]);
    for (let i = 0; i < 3; i++) { if ((await p.evaluate(() => localStorage.getItem('erbhof_kamera') || 'hinter')) === kam) break; await p.keyboard.press('c'); await p.waitForTimeout(150); }
    await p.waitForTimeout(+(process.env.WARTE || 9000)); await p.addStyleTag({ content: '#ritt,#oben,#unten,#meld,#tipp,#warte,#banner{visibility:hidden!important}#ritt *,#minicv{visibility:hidden!important}' }); await p.evaluate(() => { window.alles = true; }); await p.waitForTimeout(1500); const d = await p.evaluate(() => buehne.zahl.dreiecke); await p.screenshot({ path: path.join(ziel, n + '.png'), timeout: 60000 }); await p.evaluate(() => { window.alles = false; delete ritt.schritt; }); console.log(g, n, 'Dreiecke', d);
  }
  if (a.fehler.length) console.log(a.fehler.slice(0, 3)); await a.zu();
}
process.exit();
