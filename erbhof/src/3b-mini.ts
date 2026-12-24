// Minispiele der späteren Phasen: Dressur im Takt, Kutschfahrt, Parcours. Dazu die Zuordnung Handlung zu Minispiel.

const HIMMEL: [string, string] = ['#58b0e6', '#cfeefb'];
function publikum(g: G, w: number, y: number, t: number) {
  g.fillStyle = '#8f2236'; g.fillRect(0, y - 46, w, 46); for (let i = 0; i < w / 15; i++) { const h = Math.abs(Math.sin(t * 3 + i * 1.7)) * 3; oval(g, 8 + i * 15, y - 34 - i % 2 * 12 - h, 5, 6, ['#eebf9b', '#c98d62', '#f3cfae', '#8a5a3a'][i % 4]); strich(g, [[8 + i * 15, y - 24 - i % 2 * 12 - h], [8 + i * 15, y - 12]], 10, ['#e0559a', '#2f6fb0', '#ffc933', '#2f8a5b', '#f5f0e4'][i % 5]); }
  g.fillStyle = '#fbf6ea'; g.fillRect(0, y - 14, w, 14); for (let x = 0; x < w; x += 60) { g.fillStyle = '#6b1d3a'; g.fillRect(x + 12, y - 10, 34, 6); }
}
function miniDressur(p: Pferd, s: Spielstand, titel: string, ende: MiniEnde): Mini {
  const lekt = ['Trab', 'Volte', 'Galopp', 'Halten', 'Traversale', 'Piaffe', 'Schulterherein', 'Gruß'], takt: { t: number; ok?: number }[] = []; let u = 2.2; for (let i = 0; i < 16; i++) { takt.push({ t: u }); u += [1, .75, 1, .6, .6, 1.1][(i + s.tag) % 6]; }
  let t = 0, zu = false, blitz = 0, wort = '';
  return {
    titel, hilfe: 'Tippen oder Leertaste, wenn ein Hufeisen den Ring trifft.', knopf: 'Ohne Spiel vorreiten', ende,
    druck(_x, _y, neu) { if (!neu || zu) return; const n = takt.filter(k => k.ok === undefined).sort((a, b) => Math.abs(a.t - t) - Math.abs(b.t - t))[0]; if (!n || Math.abs(n.t - t) > .32) return; const d = Math.abs(n.t - t); n.ok = d < .1 ? 1 : d < .2 ? .6 : .2; blitz = .35; wort = d < .1 ? 'Im Takt!' : d < .2 ? 'Gut' : 'Knapp'; },
    zeichne(g, w, h, dt) {
      t += Math.min(dt, .05); blitz -= dt; for (const k of takt) if (k.ok === undefined && t - k.t > .32) { k.ok = 0; wort = 'Verpasst'; blitz = .3; }
      const hg = g.createLinearGradient(0, 0, 0, h * .4); hg.addColorStop(0, HIMMEL[0]); hg.addColorStop(1, HIMMEL[1]); g.fillStyle = hg; g.fillRect(0, 0, w, h); publikum(g, w, h * .42, t); g.fillStyle = '#e6d3a0'; g.fillRect(0, h * .42, w, h); for (let i = 0; i < 40; i++) oval(g, rausch(i) * w, h * (.46 + rausch(i + 7) * .3), 6, 2, '#d8c288');
      const m = Math.min(w / 260, h / 260), n = takt.filter(k => k.ok !== undefined).length, L = lekt[Math.floor(n / 2) % 8], dreh = L === 'Volte' || L === 'Traversale' ? Math.sin(t * 1.3) * w * .13 : 0;
      g.save(); g.translate(w / 2 + dreh, h * .72); g.scale(m, m); oval(g, 0, 0, 44, 6, 'rgba(90,60,20,.3)'); g.scale(p.groesse, p.groesse); zeichnePferd(g, p, { gang: L === 'Halten' || L === 'Gruß' ? 0 : L === 'Galopp' ? .55 : .36, phase: t * (L === 'Piaffe' ? 12 : 8), reiter: { jacke: '#28304a', haar: s.haar, haut: s.haut } }); g.restore();
      g.textAlign = 'center'; g.fillStyle = '#2a1420'; g.font = '700 22px "Bree Serif",Georgia,serif'; g.fillText(L, w / 2, 32); const y = h - 48, rx = Math.min(110, w * .24); rr(g, 14, y - 26, w - 28, 52, 26, '#6b1d3a'); g.beginPath(); g.arc(rx, y, 21, 0, 7); g.lineWidth = 5; g.strokeStyle = blitz > 0 ? '#fff' : '#ffc933'; g.stroke();
      for (const k of takt) { const x = rx + (k.t - t) * 150; if (k.ok !== undefined || x > w - 30) continue; g.beginPath(); g.arc(x, y - 1, 11, 2.2, 7.2); g.lineWidth = 7; g.strokeStyle = '#ffc933'; g.stroke(); }
      if (blitz > 0) { g.fillStyle = '#2a1420'; g.fillText(wort, rx + 6, y - 36); } if (!zu && takt.every(k => k.ok !== undefined)) { zu = true; const q = takt.reduce((a, k) => a + k.ok!, 0) / takt.length; setTimeout(() => ende(q), 700); }
    },
  };
}
function miniFahren(p: Pferd, s: Spielstand, titel: string, ende: MiniEnde): Mini {
  const LAENGE = 3400, tore: { x: number; l: number; ok?: boolean }[] = [], block: { x: number; l: number; art: number; ok?: boolean }[] = []; let l = 1; for (let i = 0; i < 12; i++) { l = klemm(l + (rausch(i + s.tag) < .5 ? -1 : 1), 0, 2); tore.push({ x: 420 + i * 240, l }); block.push({ x: 420 + i * 240, l: (l + 1 + i % 2) % 3, art: i % 3 }); }
  let x = 0, spur = 1, y = 1, t = 0, hh = 400, zu = false;
  return {
    titel, hilfe: 'Oben oder unten tippen (oder Pfeiltasten), um die Spur zu wechseln. Durch die Tore fahren.', knopf: 'Den Kutscher fahren lassen', ende,
    druck(_x, yy, neu) { if (neu && !zu) spur = klemm(spur + (yy < hh / 2 ? -1 : 1), 0, 2); },
    zeichne(g, w, h, dt) {
      dt = Math.min(dt, .05); hh = h; t += dt; const m = klemm(h / 380, .75, 1.4), W = w / m, H = h / m, o = H * .48, sp = (H - o - 30) / 3, px = Math.min(210, W * .52); if (!zu) x += 165 * dt; y += klemm(spur - y, -dt * 5, dt * 5);
      for (const q of tore) if (q.ok === undefined && x > q.x) q.ok = Math.abs(y - q.l) < .5; for (const q of block) if (q.ok === undefined && x > q.x) q.ok = Math.abs(y - q.l) > .5;
      const hg = g.createLinearGradient(0, 0, 0, h * .5); hg.addColorStop(0, HIMMEL[0]); hg.addColorStop(1, HIMMEL[1]); g.fillStyle = hg; g.fillRect(0, 0, w, h); g.save(); g.scale(m, m); g.save(); g.translate(W * .7 - x * .03, o + 20); g.scale(.55, .55); zeichneSchloss(g, false); schlossAusbau(g, Math.max(1, schlossGrad(s)), false); g.restore();
      g.fillStyle = '#8fcb5e'; g.fillRect(0, o - 8, W, H); for (let i = 0; i < 40; i++) { const bx = i * 150 - x * .8; if (bx > -50 && bx < W + 50) { strich(g, [[bx, o], [bx, o - 30]], 7, '#6b4b2e'); baumkrone(g, bx, o - 50, 24, laub('#4f8a35', i), i); } }
      g.fillStyle = '#ecdfc0'; g.fillRect(0, o + 12, W, sp * 3); for (let i = 1; i < 3; i++) for (let k = -1; k < W / 60 + 1; k++) { g.fillStyle = '#d6c69c'; g.fillRect(k * 60 - x % 60, o + 11 + sp * i, 32, 3); }
      const yy = (q: number) => o + 12 + sp * (q + .82), dinge: [number, () => void][] = [];
      for (const q of tore) { const a = q.x - x + px + 60; if (a > -40 && a < W + 40) dinge.push([q.l - .4, () => { for (const k of [-.62, .1]) { const c = yy(q.l + k); strich(g, [[a, c], [a, c - 34]], 5, q.ok === false ? '#9a8f80' : '#ffc933'); flaeche(g, [[a, c - 34], [a + 17, c - 28], [a, c - 21]], '#6b1d3a'); } }]); }
      for (const q of block) { const a = q.x - x + px + 60; if (a > -40 && a < W + 40) dinge.push([q.l, () => { const c = yy(q.l); if (q.art === 0) { strich(g, [[a - 12, c - 8], [a + 12, c - 8]], 17, '#7a5533'); oval(g, a + 13, c - 8, 6, 8, '#d9b483'); } else if (q.art === 1) oval(g, a, c - 5, 27, 9, '#4f94b8'); else { rr(g, a - 16, c - 23, 32, 23, 5, '#d9b14e'); strich(g, [[a - 6, c - 23], [a - 6, c]], 2, '#94701d'); strich(g, [[a + 6, c - 23], [a + 6, c]], 2, '#94701d'); } }]); }
      dinge.push([y, () => { const c = yy(y); g.save(); g.translate(px - 74, c); oval(g, 40, 0, 120, 7, 'rgba(60,40,10,.22)'); g.save(); g.scale(.85, .85); kutsche(g, '#6b1d3a', x / 16); g.save(); g.translate(20, -40); g.scale(1.1, 1.1); zeichneFigur(g, { jacke: s.jacke, haar: s.haar, haut: s.haut, zopf: true }); g.restore(); for (const k of [-24, -6]) { g.save(); g.translate(k, -44); zeichneFigur(g, { jacke: k < -20 ? '#e0559a' : '#3d6d86', haar: '#5a3a22', haut: '#eebf9b' }); g.restore(); } g.restore(); g.translate(98, 0); strich(g, [[-62, -30], [14, -34]], 4, '#5b3420'); g.scale(.68, .68); zeichnePferd(g, p, { gang: zu ? 0 : .4, phase: x / 13 }); g.restore(); }]);
      dinge.sort((a, b) => a[0] - b[0]).forEach(d => d[1]()); rr(g, 16, 14, W - 32, 9, 5, 'rgba(255,255,255,.55)'); rr(g, 16, 14, Math.max(9, (W - 32) * Math.min(1, x / LAENGE)), 9, 5, '#6b1d3a'); g.restore();
      if (x >= LAENGE && !zu) { zu = true; const q = .75 * tore.filter(k => k.ok).length / 12 + .25 * block.filter(k => k.ok).length / 12; setTimeout(() => ende(q), 500); }
    },
  };
}
/** Welches Minispiel gehört zu einer Handlung? null heißt: Fortschrittsbalken. */
function miniFuer(s: Spielstand, h: Handlung, id: string, id2: string, ende: MiniEnde): Mini | null {
  const p = pferd(s, id), a = s.auftraege.find(q => q.id === id), bestes = (d: Disz) => [...s.pferde].filter(q => !istFohlen(q)).sort((x, y) => eignung(y, d) - eignung(x, d))[0];
  if (h === 'putzen' && p) return miniPutzen(p, ende); if (h === 'ausritt' && p) return miniAusritt(p, s, ende); if (h === 'boden' && p) { figurSpielerin = s; return miniBoden(p, ende); }
  if (h === 'auftrag' && a?.art === 'ausreiten') { const m = MARKTPFERDE[s.tag % MARKTPFERDE.length]; return miniAusritt({ ...s.pferde[0], name: 'Nachbars ' + m[0], fell: m[3], maehne: m[4], groesse: m[5], halfter: '#2f6fb0', gene: undefined }, s, ende); }
  if (h === 'turnier' && p) { const [e, d] = id2.split('-') as [Ebene, Disz], t = `${DISZ[d].name} mit ${p.name}`; void e; return d === 'springen' ? miniAusritt(p, s, ende, t) : d === 'gelaende' ? miniAusritt(p, s, ende) : d === 'dressur' ? miniDressur(p, s, t, ende) : d === 'fahren' ? miniFahren(p, s, t, ende) : null; }
  if (h === 'fest') { const f = FESTE[id].mini; return f === 'dressur' ? miniDressur(bestes('dressur'), s, 'Quadrille auf der Reitbahn', ende) : f === 'fahren' ? miniFahren(bestes('fahren'), s, 'Kutschfahrt durch den Park', ende) : f === 'springen' ? miniAusritt(bestes('springen'), s, ende, 'Eröffnung des Schlossturniers') : null; }
  return null;
}
