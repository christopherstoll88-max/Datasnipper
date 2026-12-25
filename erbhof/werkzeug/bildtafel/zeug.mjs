// Bildtafeln der Sattelkammer: jedes Teil am Pferd, dazu die Kachelbilder der einzelnen Teile.
// Aufruf: node zeug.mjs zielordner [sattel,trense,schabracke,gamaschen,halfter,kacheln] [mittel|hoch|niedrig]   (vorher bauen, es wird dist/index.html benutzt)
import { auf } from '../../test/lauf.mjs'; import fs from 'node:fs'; import path from 'node:path';
const [, , ziel, was = 'sattel,trense,schabracke,gamaschen,halfter,kacheln', guete = 'mittel'] = process.argv; fs.mkdirSync(ziel, { recursive: true });
const a = await auf({ datei: true, w: 640, h: 360, grafik: 'niedrig', spar: 100000 }), { p } = a; await p.waitForSelector('#name', { timeout: 40000 });
await p.evaluate(guete => {
  window.requestAnimationFrame = () => 0; window.alles = true;   // das Spiel steht, nur die Tafel malt
  /** Blick, Rasse und Begleitung je Art: was sonst noch am Pferd hängt, damit das Teil so aussieht wie im Spiel. */
  window.ZSCHAU = { sattel: [[[.9, 1.15, 2.6], [.02, .63, 0], 16], ['Hannoveraner', '#5f3520', '#1a120f'], { schabracke: 'd_hof', trense: 't_hof' }], trense: [[[1.7, 1.05, 1.9], [.64, .85, 0], 12], ['Trakehner', '#8a4a26', '#1d1512'], {}], schabracke: [[[.5, 1.1, 2.7], [-.02, .62, 0], 15], ['Hannoveraner', '#7a4424', '#1d1512'], { sattel: 's_hof', trense: 't_hof' }], gamaschen: [[[1.5, .5, 2.1], [.02, .2, 0], 19], ['Deutsches Reitpferd', '#8a4a26', '#1d1512'], {}], halfter: [[[1.7, 1.05, 1.9], [.64, .85, 0], 12], ['Connemara', '#b9bcc2', '#d8d8da'], {}] };
  window.ZTEIL = id => { const { form, farbe, farbe2, muster } = ZEUG[id]; return { form, farbe, farbe2, muster }; }; window.ZIDS = art => Object.keys(ZEUG).filter(id => ZEUG[id].art === art);
  window.ZBLATT = (sp, n, B, H, kopf, f = '#f7f4ec') => { const c = document.createElement('canvas'); c.width = B * sp; c.height = (H + kopf) * Math.ceil(n / sp); const g = c.getContext('2d'); g.fillStyle = f; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#2b2620'; window.ZBL = { c, g, sp, B, H, kopf }; };
  window.ZFELD = (i, bild, text, n = 20) => { const { g, sp, B, H, kopf } = ZBL, x = i % sp * B, y = Math.floor(i / sp) * (H + kopf); g.drawImage(bild, x, y + kopf, B, H); g.font = `600 ${n}px system-ui, sans-serif`; g.fillText(text, x + 10, y + kopf * .72); };
  window.ZAUFBAU = (b, h) => { buehne.guete = guete; buehne.groesse(b, h); const sz = new THREE.Scene(), l = new Licht(sz); l.frei = false; l.stelle(660, 1, 'sonne', new THREE.Vector3(), 6, 2048); l.berge.visible = false; const boden = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.MeshStandardMaterial({ color: '#7d9a4e', roughness: 1 })); boden.rotation.x = -Math.PI / 2; boden.receiveShadow = true; sz.add(boden); const cam = new THREE.PerspectiveCamera(20, b / h, .1, 400); window.ZATL = { sz, schuss(von, nach, fov) { cam.position.set(...von); cam.fov = fov; cam.updateProjectionMatrix(); cam.lookAt(...nach); l.mit(cam); for (let i = 0; i < (this.warm ? 1 : 2); i++) { this.warm = true; buehne.takt = 0; buehne.zeige(sz, cam, { stimmung: l.stimmung, sonne: l.richtung }); } return buehne.canvas; } }; };
}, guete);
const schreib = async n => { const r = await p.evaluate(() => ZBL.c.toDataURL('image/jpeg', .9)), d = path.join(ziel, n + '.jpg'); fs.writeFileSync(d, Buffer.from(r.split(',')[1], 'base64')); console.log(d); };
for (const art of ['sattel', 'trense', 'schabracke', 'gamaschen', 'halfter']) if (was.includes(art)) {
  const B = 560, H = 440, sp = 4, ids = await p.evaluate(([art, sp, B, H]) => { const l = ZIDS(art); ZBLATT(sp, l.length, B, H, 34); ZAUFBAU(B, H); return l; }, [art, sp, B, H]);
  for (let i = 0; i < ids.length; i += 4) await p.evaluate(([l, i0, art]) => l.forEach((id, j) => { const [blick, [rasse, fell, maehne], mit] = ZSCHAU[art], zeug = Object.fromEntries(Object.entries({ ...mit, [art]: id }).map(([a, t]) => [a, ZTEIL(t)])), f = new PferdFigur({ fell, maehne, halfter: '#c0392b', blesse: false, socken: false, id: 'zeug', name: 'zeug', groesse: 1, rasse, zeichen: { kopf: 0, beine: [0, 0, 0, 0], muster: 0 }, zeug }, 2); f.pose({ gang: 'steht', phase: 0 }, 1.2); ZATL.sz.add(f); ZFELD(i0 + j, ZATL.schuss(...blick), ZEUG[id].name); ZATL.sz.remove(f); }), [ids.slice(i, i + 4), i, art]);
  await schreib('zeug-' + art);
}
if (was.includes('kacheln')) {
  const B = 240, H = 180, sp = 9, ids = await p.evaluate(([B, H, sp]) => { const l = Object.keys(ZEUG); ZBLATT(sp, l.length, B, H, 24, '#e9d9b4'); return l; }, [B, H, sp]);
  for (let i = 0; i < ids.length; i += 8) await p.evaluate(([l, i0, B, H]) => l.forEach((id, j) => ZFELD(i0 + j, motivZeug(id, B, H), ZEUG[id].name.slice(0, 30), 14)), [ids.slice(i, i + 8), i, B, H]); await schreib('zeug-kacheln');
}
if (a.fehler.length) console.log(a.fehler.slice(0, 4).map(f => String(f).slice(0, 900))); await a.zu(); process.exit();
