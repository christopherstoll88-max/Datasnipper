// Minispiele: Putzen (rubbeln), Ausritt (springen und sammeln), Bodenarbeit (Takt treffen).
// Jedes liefert eine Güte zwischen 0 und 1 und lässt sich mit einem Knopf überspringen.

type MiniEnde = (guete: number) => void;
interface Mini { titel: string; hilfe: string; knopf: string; zeichne(g: G, w: number, h: number, dt: number): void; druck(x: number, y: number, neu: boolean): void; ende: MiniEnde }

function miniPutzen(p: Pferd, ende: MiniEnde): Mini {
  const n = Math.round(8 + (100 - p.bed.sauber) / 7);
  const flecken = Array.from({ length: n }, (_, i) => { const hals = i % 6 === 5; return { x: hals ? 27 + rausch(i) * 8 : -30 + rausch(i + 2) * 58, y: hals ? -78 + rausch(i + 4) * 20 : -59 + rausch(i + 8) * 23, r: 4 + rausch(i + 1) * 3, k: 1 }; });
  const staub: { x: number; y: number; vx: number; vy: number; t: number }[] = []; let b = { x: 0, y: -100 }, t = 0, m = 1, ox = 0, oy = 0, zu = false;
  return {
    titel: `${p.name} putzen`, hilfe: 'Mit der Bürste über die Flecken rubbeln.', knopf: 'Schnell drüberbürsten', ende,
    druck(x, y) { b = { x: (x - ox) / m, y: (y - oy) / m }; for (const f of flecken) if (f.k > 0 && Math.hypot(f.x - b.x, f.y - b.y) < f.r + 7) { f.k -= .14; staub.push({ x: f.x, y: f.y, vx: rausch(t + f.x) * 30 - 15, vy: -20 - rausch(t) * 20, t: 1 }); } },
    zeichne(g, w, h, dt) {
      t += dt; g.fillStyle = '#b98a58'; g.fillRect(0, 0, w, h); for (let i = 0; i < w; i += 46) { g.fillStyle = i / 46 % 2 ? '#b08050' : '#c29463'; g.fillRect(i, 0, 44, h * .8); }
      g.fillStyle = '#e2bf62'; g.fillRect(0, h * .8, w, h); for (let i = 0; i < 60; i++) strich(g, [[rausch(i) * w, h * (.8 + rausch(i + 5) * .2)], [rausch(i) * w + 14, h * (.8 + rausch(i + 5) * .2) - 5]], 2, i % 2 ? '#c79f3f' : '#f2d98a');
      m = Math.min(w / 140, h / 128); ox = w / 2 - 14 * m; oy = h * .9; oval(g, ox, oy, 52 * m, 6 * m, 'rgba(70,40,10,.3)');
      g.save(); g.translate(ox, oy); g.scale(m, m); zeichnePferd(g, p, { phase: t * 1.5 });
      for (const f of flecken) if (f.k > 0) { g.globalAlpha = Math.min(1, f.k + .25); oval(g, f.x, f.y, f.r, f.r * .55, 'rgba(86,66,46,.8)', .2); oval(g, f.x + f.r * .8, f.y + 2, f.r * .5, f.r * .32, 'rgba(86,66,46,.7)'); oval(g, f.x - f.r * .9, f.y - 1.5, f.r * .3, f.r * .22, 'rgba(86,66,46,.7)'); g.globalAlpha = 1; }
      for (const s of staub) { s.t -= dt * 2; s.x += s.vx * dt; s.y += s.vy * dt; if (s.t > 0) oval(g, s.x, s.y, 2.5, 2.5, `rgba(240,220,180,${s.t})`); }
      const rest = flecken.filter(f => f.k > 0).length;
      if (!rest) for (let i = 0; i < 6; i++) { const a = t * 2 + i; strich(g, [[-30 + i * 14 - 3, -62 + Math.sin(a) * 9], [-30 + i * 14 + 3, -62 + Math.sin(a) * 9]], 1.4, '#fff'); strich(g, [[-30 + i * 14, -65 + Math.sin(a) * 9], [-30 + i * 14, -59 + Math.sin(a) * 9]], 1.4, '#fff'); }
      g.translate(b.x, b.y); g.rotate(-.2); g.fillStyle = '#7a3f1d'; g.beginPath(); g.roundRect(-9, -6, 18, 7, 3); g.fill(); g.fillStyle = '#f0dfb4'; g.fillRect(-8, 1, 16, 4); g.restore();
      if (!rest && !zu) { zu = true; setTimeout(() => ende(1), 700); }
    },
  };
}

function miniAusritt(p: Pferd, s: Spielstand, ende: MiniEnde, parcours = ''): Mini {
  const LAENGE = parcours ? 2600 : 3000, tempo = 128 + p.wert.tempo * .35, sprung = 235 + p.wert.springen * .25;
  const hind: { x: number; art: number; ok?: boolean }[] = [], fund: { x: number; y: number; da: boolean }[] = [];
  for (let x = 420, i = 0; x < LAENGE - 200; i++) { const d = 230 + rausch(s.tag * 13 + i + p.name.length) * 150; hind.push({ x, art: parcours ? 1 : i % 3 }); if (!parcours) { for (let j = -1; j < 2; j++) fund.push({ x: x + d / 2 + j * 24, y: 26, da: true }); fund.push({ x, y: 100, da: true }); } x += d; }
  let x = 0, y = 0, vy = 0, stolper = 0, t = 0, zu = false;
  const guete = () => parcours ? hind.filter(h => h.ok).length / hind.length : .7 * hind.filter(h => h.ok).length / hind.length + .3 * Math.min(1, fund.filter(f => !f.da).length / (fund.length * .85));
  return {
    titel: parcours || `Ausritt mit ${p.name}`, hilfe: 'Tippen oder Leertaste: springen.', knopf: parcours ? 'Ohne Spiel reiten' : 'Gemütlich im Schritt reiten', ende,
    druck(_x, _y, neu) { if (neu && y <= 0 && !zu) vy = sprung; },
    zeichne(g, w, h, dt) {
      dt = Math.min(dt, .04); t += dt; const m = Math.max(.75, Math.min(1.5, h / 330)), W = w / m, H = h / m, boden = H * .78, px = Math.min(150, W * .3);
      if (!zu) x += tempo * dt * (stolper > 0 ? .45 : 1); stolper -= dt; vy -= 560 * dt; y = Math.max(0, y + vy * dt); if (!y && vy < 0) vy = 0;
      for (const o of hind) if (o.ok === undefined && x > o.x) { o.ok = y > 16; if (!o.ok) stolper = .7; }
      for (const f of fund) if (f.da && Math.abs(f.x - x - 20) < 24 && Math.abs(f.y - y - 40) < 46) f.da = false;
      const hg = g.createLinearGradient(0, 0, 0, h), [c1, c2] = himmelFarben(s.min, s.wetter); hg.addColorStop(0, c1); hg.addColorStop(1, c2); g.fillStyle = hg; g.fillRect(0, 0, w, h);
      g.save(); g.scale(m, m);
      for (const [f, v, a, yy, q] of [['#a9cfd0', .08, 22, 90, 120], ['#86b886', .2, 18, 52, 90], ['#6fa04a', .4, 11, 22, 70]] as [string, number, number, number, number][]) { g.beginPath(); g.moveTo(0, H); for (let i = 0; i <= W + 20; i += 20) g.lineTo(i, boden - yy - Math.sin((i + x * v) / q) * a); g.lineTo(W + 20, H); g.fillStyle = f; g.fill(); }
      g.save(); const sx = W * .82 - x * .03; g.translate(sx, boden + 16); g.scale(.5, .5); zeichneSchloss(g, false); schlossAusbau(g, schlossGrad(s), false); g.restore();
      if (parcours) publikum(g, W, boden + 2, t); else for (let i = 0; i < 40; i++) { const bx = i * 210 + rausch(i) * 90 - x * .7; if (bx > -60 && bx < W + 60) { if (i % 3) { strich(g, [[bx, boden], [bx, boden - 40]], 8, '#6b4b2e'); baumkrone(g, bx, boden - 66, 32, laub(i % 2 ? '#4a8236' : '#5b9340', i), i); } else tanne(g, bx, boden, 38, '#2f6b4a'); } }
      g.fillStyle = JZ === 3 ? '#e6edf0' : '#7fb04e'; g.fillRect(0, boden - 6, W, H); g.fillStyle = '#d9c28c'; g.fillRect(0, boden + 4, W, 24); g.fillStyle = parcours ? '#e6d3a0' : JZ === 3 ? '#d5dfe4' : '#6d9c40'; g.fillRect(0, boden + 28, W, H);
      for (let i = 0; i < 100; i++) { const bx = i * 40 + rausch(i) * 30 - x; if (bx > -10 && bx < W + 10) { strich(g, [[bx, boden + 36], [bx - 3, boden + 28]], 2, '#8fc255'); if (i % 3 === 0) oval(g, bx + 8, boden + 34, 3, 3, '#fffbe8'); } }
      for (const o of hind) { const ox = o.x - x + px; if (ox < -60 || ox > W + 60) continue; const f = o.ok === false;
        if (o.art === 0) { g.save(); g.translate(ox, boden + 14); if (f) g.rotate(.3); strich(g, [[-9, -7], [9, -11]], 17, '#7a5533'); oval(g, 10, -11, 7, 9, '#d9b483'); oval(g, 10, -11, 3.5, 5, '#b98f5c'); g.restore(); }
        else if (o.art === 1) { for (const i of [-10, 12]) strich(g, [[ox + i, boden + 16], [ox + i, boden - 20]], 5, '#fbf6ea'); strich(g, [[ox - 10, boden - 9], [ox + 12, boden - (f ? -8 : 13)]], 5, '#c0392b'); strich(g, [[ox - 4, boden - 10], [ox + 5, boden - (f ? 0 : 12)]], 5, '#fff'); }
        else { oval(g, ox, boden + 16, 27, 7, '#4f94b8'); oval(g, ox - 4, boden + 14, 17, 3, '#9fd4e8'); } }
      for (const f of fund) if (f.da) { const fx = f.x - x + px, fy = boden + 10 - f.y; if (fx > -10 && fx < W + 10) { oval(g, fx, fy, 6.5, 6.5, '#d8332c'); oval(g, fx - 2, fy - 2, 2, 2, '#ff8d7c'); strich(g, [[fx, fy - 6], [fx + 2, fy - 10]], 1.8, '#5d4630'); } }
      const zx = LAENGE - x + px; if (zx < W + 60) { strich(g, [[zx, boden + 16], [zx, boden - 92]], 5, '#6b4329'); flaeche(g, [[zx, boden - 92], [zx + 48, boden - 78], [zx, boden - 62]], '#6b1d3a'); }
      oval(g, px, boden + 17, 34, 5, 'rgba(40,40,10,.25)'); g.save(); g.translate(px, boden + 16 - y); g.scale(.8 * p.groesse, .8 * p.groesse); if (y > 0) g.rotate(-vy / 900); zeichnePferd(g, p, { gang: zu ? 0 : .65, phase: x / 13, sprung: y > 8, decke: s.decke, reiter: { jacke: s.jacke, haar: s.haar, haut: s.haut } }); g.restore();
      g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.roundRect(16, 14, W - 32, 9, 5); g.fill(); g.fillStyle = '#6b1d3a'; g.beginPath(); g.roundRect(16, 14, Math.max(9, (W - 32) * Math.min(1, x / LAENGE)), 9, 5); g.fill(); g.restore();
      if (x >= LAENGE && !zu) { zu = true; const q = guete(); setTimeout(() => ende(q), 600); }
    },
  };
}

function miniBoden(p: Pferd, ende: MiniEnde): Mini {
  const LEKTION = ['Antreten', 'Halten', 'Rückwärts', 'Wenden']; const br = .13 + p.bindung / 100 * .12 + (p.charakter === 'stur' ? 0 : .04), punkte: number[] = [];
  let t = 0, ziel = .55, pause = 0, zu = false, treff = 0;
  const pos = () => .5 + .5 * Math.sin(t * (2 + punkte.length * .35));
  return {
    titel: `Bodenarbeit mit ${p.name}`, hilfe: 'Tippen, wenn die Marke im gelben Feld steht.', knopf: 'Ruhig üben ohne Spiel', ende,
    druck(_x, _y, neu) { if (!neu || pause > 0 || zu) return; const d = Math.abs(pos() - ziel); treff = d < br / 2 ? 1 : d < br ? .5 : 0; punkte.push(treff); pause = .9; },
    zeichne(g, w, h, dt) {
      if (pause > 0) { pause -= dt; if (pause <= 0) { if (punkte.length >= 4) { zu = true; setTimeout(() => ende(punkte.reduce((a, b) => a + b, 0) / 4), 200); } else ziel = .2 + rausch(punkte.length * 9 + p.bindung) * .6; } } else if (!zu) t += dt;
      g.fillStyle = '#bfe3f2'; g.fillRect(0, 0, w, h); g.fillStyle = '#6fa04a'; g.fillRect(0, h * .42, w, h); g.fillStyle = '#e2cd98'; g.beginPath(); g.ellipse(w / 2, h * .68, w * .56, h * .2, 0, 0, 7); g.fill();
      for (let i = 0; i < 12; i++) { const a = i * w / 11; strich(g, [[a, h * .5], [a, h * .37]], 5, '#fbf6ea'); } strich(g, [[0, h * .4], [w, h * .4]], 5, '#fbf6ea'); strich(g, [[0, h * .45], [w, h * .45]], 5, '#e5dcc8');
      const m = Math.min(w / 210, h / 185), l = pause > 0 && treff > 0 ? punkte.length - 1 : -1, dx = l === 0 ? (1 - pause) * 16 : l === 2 ? -(1 - pause) * 16 : 0;
      g.save(); g.translate(w / 2 + (18 + dx) * m, h * .75); g.scale(m, m); oval(g, 0, 0, 44, 6, 'rgba(90,60,20,.3)'); if (l === 3) g.scale(-1, 1); if (pause > 0 && !treff) g.rotate(Math.sin(pause * 20) * .04); zeichnePferd(g, p, { gang: l === 0 || l === 2 ? .3 : 0, phase: l >= 0 ? pause * 9 : 0 }); g.restore();
      g.save(); g.translate(w / 2 - 62 * m, h * .76); g.scale(m * 1.6, m * 1.6); zeichneFigur(g, { ...figurSpielerin, zopf: true }); g.restore();
      const bx = 24, bw = w - 48, by = h - 46; g.textAlign = 'center'; g.fillStyle = '#2a1420'; g.font = '700 20px "Bree Serif",Georgia,serif'; g.fillText(pause > 0 ? ['Nicht verstanden', 'Fast', 'Sehr gut'][treff * 2] : LEKTION[Math.min(3, punkte.length)], w / 2, 30);
      for (let i = 0; i < 4; i++) oval(g, w / 2 - 36 + i * 24, 48, 7, 7, i < punkte.length ? ['#9a5a5a', '#e8b84a', '#3f8a4c'][punkte[i] * 2] : 'rgba(42,20,32,.2)');
      g.fillStyle = '#6b1d3a'; g.beginPath(); g.roundRect(bx, by, bw, 26, 13); g.fill(); g.fillStyle = '#c99a2a'; g.beginPath(); g.roundRect(bx + (ziel - br) * bw, by + 3, br * 2 * bw, 20, 8); g.fill(); g.fillStyle = '#ffc933'; g.beginPath(); g.roundRect(bx + (ziel - br / 2) * bw, by + 3, br * bw, 20, 8); g.fill();
      const q = bx + 8 + pos() * (bw - 16); strich(g, [[q, by - 5], [q, by + 31]], 6, '#fff'); strich(g, [[q, by - 5], [q, by + 31]], 2.5, '#2a1420');
    },
  };
}
let figurSpielerin = { jacke: '#2f6fb0', haar: '#5a3a22', haut: '#eebf9b' };
