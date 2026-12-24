// Alle Zeichnungen: Pferde, Figuren, Gebäude, Landschaft. Licht kommt von links oben.

type G = CanvasRenderingContext2D;
const KW = 32, KH = 16;
const P = (x: number, y: number, z = 0): [number, number] => [(x - y) * KW, (x + y) * KH - z];

function ton(hex: string, f: number): string {
  const n = parseInt(hex.slice(1), 16), k = (v: number) => Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f);
  return `rgb(${k(n >> 16)},${k((n >> 8) & 255)},${k(n & 255)})`;
}
function flaeche(g: G, punkte: [number, number][], farbe: string, rand = '') {
  g.beginPath(); punkte.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath();
  g.fillStyle = farbe; g.fill(); if (rand) { g.strokeStyle = rand; g.lineWidth = 1; g.stroke(); }
}
function oval(g: G, x: number, y: number, rx: number, ry: number, farbe: string, dreh = 0) {
  g.beginPath(); g.ellipse(x, y, rx, ry, dreh, 0, 7); g.fillStyle = farbe; g.fill();
}
function strich(g: G, p: [number, number][], b: number, farbe: string) {
  g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
  g.lineWidth = b; g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = farbe; g.stroke();
}
const rausch = (n: number) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

// ---------------------------------------------------------------- Pferd
// Seitenansicht nach rechts, Hufe bei y = 0, Widerrist etwa bei y = -64.

const RUMPF = new Path2D('M-37-57C-34-66-22-69-11-65C-2-62 8-61 17-67C24-73 30-86 38-95C41-99 46-100 50-97C57-92 63-82 69-75C73-71 72-65 66-64C61-63 57-68 51-71C47-73 45-71 44-66C42-56 40-47 33-40C25-33 12-31 0-31C-12-31-20-34-27-36C-37-39-41-48-37-57Z');
interface Haltung { gang?: number; phase?: number; kopf?: number; decke?: string; reiter?: { jacke: string; haar: string; haut: string } | null; sprung?: boolean; schmutz?: number }

function bein(g: G, x: number, y: number, a: number, k: number, farbe: string, socke: string, vorn: boolean) {
  const ox = x + Math.sin(a) * 19, oy = y + Math.cos(a) * 19, b = a - k, ux = ox + Math.sin(b) * 15, uy = oy + Math.cos(b) * 15;
  strich(g, [[x, y], [ox, oy]], vorn ? 9 : 11, farbe); strich(g, [[ox, oy], [ux, uy]], 5.5, farbe);
  if (socke) strich(g, [[ox + (ux - ox) * .5, oy + (uy - oy) * .5], [ux, uy]], 5.8, socke);
  g.save(); g.translate(ux, uy); g.rotate(-b); flaeche(g, [[-3, 0], [3, 0], [5, 6], [-4, 6]], '#2b211c'); g.restore();
}

function zeichnePferd(g: G, p: { fell: string; maehne: string; blesse: boolean; socken: boolean; halfter: string }, h: Haltung = {}) {
  const gang = h.gang || 0, ph = h.phase || 0, s = (o: number) => Math.sin(ph + o) * gang, k = (o: number) => Math.max(0, Math.cos(ph + o)) * gang * 1.5;
  const fern = ton(p.fell, -.34), so = p.socken ? '#f4efe6' : '', huf = Math.abs(Math.sin(ph)) * gang * 4;
  g.save(); g.translate(0, -huf);
  const sp = h.sprung;
  bein(g, -23, -42, sp ? -.9 : s(2.6), sp ? .3 : k(2.6), fern, '', false); bein(g, 26, -42, sp ? 1.1 : s(.4), sp ? 1.9 : k(.4), fern, '', true);
  const w = Math.sin(ph * .6) * (3 + gang * 6);
  g.beginPath(); g.moveTo(-35, -62); g.bezierCurveTo(-49 - gang * 9, -60 - gang * 6, -47 + w - gang * 16, -36 - gang * 10, -46 + w - gang * 16, -16 - gang * 14); g.bezierCurveTo(-40 + w, -26, -34, -42, -35, -54);
  g.fillStyle = p.maehne; g.fill();
  bein(g, -29, -44, sp ? -1.1 : s(3.6), sp ? .2 : k(3.6), p.fell, so, false); bein(g, 30, -42, sp ? 1.3 : s(1.2), sp ? 2.1 : k(1.2), p.fell, so, true);
  g.fillStyle = p.fell; g.fill(RUMPF);
  g.save(); g.clip(RUMPF);
  oval(g, 2, -26, 46, 14, ton(p.fell, -.22)); oval(g, -20, -66, 20, 7, ton(p.fell, .2), .1); oval(g, 27, -76, 5, 18, ton(p.fell, .12), .6);
  oval(g, 69, -67, 7, 6, ton(p.fell, -.4));
  if (p.blesse) strich(g, [[52, -96], [61, -84], [69, -73]], 4, '#f7f3ea');
  if (h.schmutz) for (let i = 0; i < 9; i++) if (i / 9 < h.schmutz) oval(g, -30 + rausch(i) * 62, -60 + rausch(i + 40) * 24, 5, 3.4, 'rgba(94,68,42,.62)', i);
  g.restore();
  flaeche(g, [[42, -96], [43, -107], [49, -97]], p.fell); flaeche(g, [[44, -97], [44.5, -103], [47, -97]], ton(p.fell, -.35));
  g.beginPath(); g.moveTo(46, -101); g.bezierCurveTo(32, -99, 22, -80, 14, -65); g.bezierCurveTo(18, -58, 22, -60, 25, -62); g.bezierCurveTo(26, -72, 33, -82, 41, -91); g.bezierCurveTo(47, -88, 52, -90, 53, -91); g.closePath();
  g.fillStyle = p.maehne; g.fill();
  oval(g, 54.5, -85, 2.1, 2.5, '#17100d'); oval(g, 55.2, -86, .7, .7, '#fff'); oval(g, 68, -70, 1.1, 1.5, '#17100d');
  strich(g, [[62.5, -83], [57, -70]], 2, p.halfter); strich(g, [[59.8, -76.5], [48, -78], [45, -94]], 2, p.halfter);
  if (h.reiter) {
    const r = h.reiter; flaeche(g, [[-8, -66], [16, -68], [17, -52], [-7, -50]], h.decke || '#f5f0e4'); flaeche(g, [[-6, -68], [14, -70], [10, -62], [-3, -61]], '#5b3420');
    strich(g, [[3, -72], [14, -56], [8, -40]], 7, '#ece3d0'); strich(g, [[12, -52], [8, -39], [14, -37]], 6, '#2a211e');
    strich(g, [[3, -74], [6, -94]], 13, r.jacke); strich(g, [[7, -91], [18, -82], [28, -80]], 5, ton(r.jacke, -.18)); strich(g, [[28, -80], [58, -75]], 1, '#3a2418');
    strich(g, [[2, -102], [-6 - gang * 5, -94]], 5, r.haar); oval(g, 8, -105, 7, 7.5, r.haut); oval(g, 6.5, -109, 8.5, 6.5, '#28304a'); strich(g, [[8, -107], [17, -107]], 2.4, '#28304a'); oval(g, 12, -103, 1, 1.2, '#17100d');
  }
  g.restore();
}

// ---------------------------------------------------------------- Figuren (etwa 40 hoch, Füße bei 0)

function zeichneFigur(g: G, f: { jacke: string; haar: string; haut: string; kind?: boolean; helm?: boolean; zopf?: boolean }, phase = 0, gang = 0) {
  g.save(); if (f.kind) g.scale(.78, .78);
  const s = Math.sin(phase) * 5 * gang; oval(g, 0, 0, 9, 3.5, 'rgba(30,40,20,.25)');
  strich(g, [[-2, -15], [-2 - s, -2]], 5, '#d9cbb0'); strich(g, [[2, -15], [2 + s, -2]], 5, '#ece3d0');
  strich(g, [[-2 - s * .7, -6], [-2 - s, -1.5]], 5.5, '#2f221c'); strich(g, [[2 + s * .7, -6], [2 + s, -1.5]], 5.5, '#2f221c');
  strich(g, [[0, -17], [0, -25]], 11, f.jacke); strich(g, [[-3, -18], [-3, -24]], 3, ton(f.jacke, .22));
  strich(g, [[-6, -26], [-7 + s, -17]], 4, ton(f.jacke, -.15)); strich(g, [[6, -26], [7 - s, -17]], 4, ton(f.jacke, -.15));
  if (f.zopf) strich(g, [[-4, -37], [-8, -27]], 4.5, f.haar);
  oval(g, 0, -35, 6.5, 7, f.haut); g.beginPath(); g.ellipse(-.5, -37.5, 7.2, 6, 0, Math.PI * .95, Math.PI * 2.05); g.fillStyle = f.helm ? '#28304a' : f.haar; g.fill();
  oval(g, 1, -34, .9, 1.2, '#17100d'); oval(g, 4.6, -34, .9, 1.2, '#17100d'); g.restore();
}

// ---------------------------------------------------------------- Bauten

function kasten(g: G, x: number, y: number, w: number, h: number, z: number, links: string, rechts: string, oben = '') {
  flaeche(g, [P(x, y + h), P(x + w, y + h), P(x + w, y + h, z), P(x, y + h, z)], links);
  flaeche(g, [P(x + w, y + h), P(x + w, y), P(x + w, y, z), P(x + w, y + h, z)], rechts);
  if (oben) flaeche(g, [P(x, y, z), P(x + w, y, z), P(x + w, y + h, z), P(x, y + h, z)], oben);
}
/** Satteldach, First entlang x. */
function dach(g: G, x: number, y: number, w: number, h: number, z: number, hoch: number, farbe: string, giebel: string, loch = false) {
  const u = .18, m = y + h / 2, f = z + hoch, t = z - 4;
  flaeche(g, [P(x + w, y + h, z), P(x + w, y, z), P(x + w, m, f)], giebel);
  const a = P(x - u, y + h + u, t), b = P(x + w + u, y + h + u, t), c = P(x + w + u, m, f + 3), d = P(x - u, m, f + 3);
  flaeche(g, [a, b, c, d], farbe);
  g.strokeStyle = 'rgba(40,10,5,.16)'; g.lineWidth = 1;
  for (let i = 1; i < 7; i++) { const k = i / 7; g.beginPath(); g.moveTo(a[0] + (d[0] - a[0]) * k, a[1] + (d[1] - a[1]) * k); g.lineTo(b[0] + (c[0] - b[0]) * k, b[1] + (c[1] - b[1]) * k); g.stroke(); }
  strich(g, [d, c], 3, ton('#b5533a', .25)); strich(g, [c, b], 3, '#f1e6d2'); strich(g, [c, P(x + w + u, y - u, t)], 3, '#d9cbb3');
  if (loch) for (const [i, j, r] of [[.25, .55, 11], [.62, .35, 14], [.8, .7, 8]]) {
    const cx = a[0] + (b[0] - a[0]) * i + (d[0] - a[0]) * j, cy = a[1] + (b[1] - a[1]) * i + (d[1] - a[1]) * j;
    flaeche(g, [[cx - r, cy - r * .2], [cx - r * .2, cy - r * .7], [cx + r, cy - r * .1], [cx + r * .5, cy + r * .7], [cx - r * .5, cy + r * .5]], '#2b1a16');
    strich(g, [[cx - r * .8, cy + r * .4], [cx + r * .9, cy - r * .3]], 2.5, '#7a5a3c');
  }
}
/** Fläche auf der linken Wand (y = fest): von x1 bis x2, z1 bis z2. */
const wandL = (x1: number, x2: number, y: number, z1: number, z2: number): [number, number][] => [P(x1, y, z1), P(x2, y, z1), P(x2, y, z2), P(x1, y, z2)];
const wandR = (y1: number, y2: number, x: number, z1: number, z2: number): [number, number][] => [P(x, y1, z1), P(x, y2, z1), P(x, y2, z2), P(x, y1, z2)];
const FENSTER_AN = '#ffd873', FENSTER_AUS = '#7fa3b5';

function geruest(g: G, b: Bau, z: number) {
  for (let i = 0; i <= b.w; i++) strich(g, [P(b.x + i, b.y + b.h + .15), P(b.x + i, b.y + b.h + .15, z)], 2, '#9a7447');
  for (const k of [.45, .95]) strich(g, [P(b.x, b.y + b.h + .15, z * k), P(b.x + b.w, b.y + b.h + .15, z * k)], 3, '#c29a63');
}

function zeichneBau(g: G, b: Bau, s: Spielstand, nacht: boolean, t: number) {
  const { x, y, w, h } = b, fen = nacht ? FENSTER_AN : FENSTER_AUS;
  if (!BAUTEN[b.art].deko && !FLACH.has(b.art) && b.art !== 'wasch') flaeche(g, [P(x, y + h), P(x + w, y + h), P(x + w + .5, y + .1), P(x + w + .5, y + h + .35), P(x + .4, y + h + .35)], 'rgba(30,45,20,.2)');
  if (b.arbeit && b.ok) {
    flaeche(g, [P(x, y), P(x + w, y), P(x + w, y + h), P(x, y + h)], '#b08d5e', '#8a6a40');
    kasten(g, x + .1, y + .1, w - .2, h - .2, 9, '#cbb28a', '#b0946a', '#d9c49e'); geruest(g, b, 34); return;
  }
  switch (b.art) {
    case 'haus':
      kasten(g, x, y, w, h, 44, '#f4ead6', '#dccdb0');
      for (const i of [0, .75, 1.5, 2.25, 3]) strich(g, [P(x + i, y + h), P(x + i, y + h, 44)], 3, '#6b4329');
      for (const z of [2, 23, 43]) { strich(g, [P(x, y + h, z), P(x + w, y + h, z)], 3, '#6b4329'); strich(g, [P(x + w, y + h, z), P(x + w, y, z)], 3, '#573520'); }
      strich(g, [P(x, y + h, 2), P(x + .75, y + h, 22)], 2.5, '#6b4329'); strich(g, [P(x + 3, y + h, 2), P(x + 2.25, y + h, 22)], 2.5, '#6b4329');
      flaeche(g, wandL(x + 1.7, x + 2.1, y + h, 0, 21), '#2f6b4f');
      for (const i of [.2, .95, 1.7, 2.45]) flaeche(g, wandL(x + i, x + i + .36, y + h, 27, 39), fen, '#fff'); flaeche(g, wandL(x + .95, x + 1.3, y + h, 8, 19), fen, '#fff');
      flaeche(g, wandR(y + 1.6, y + 1.2, x + w, 27, 39), fen, '#fff'); flaeche(g, wandR(y + .8, y + .4, x + w, 27, 39), fen, '#fff');
      dach(g, x, y, w, h, 44, 42, '#b5533a', '#e6d8bd');
      { const [cx, cy] = P(x + .7, y + .7, 84); flaeche(g, [[cx - 6, cy], [cx + 6, cy + 3], [cx + 6, cy - 16], [cx - 6, cy - 16]], '#8d4a38');
        for (let i = 0; i < 4; i++) { const k = (t * .25 + i / 4) % 1; oval(g, cx + Math.sin(k * 5 + i) * 5 + k * 12, cy - 20 - k * 44, 4 + k * 9, 4 + k * 7, `rgba(255,255,255,${.4 * (1 - k)})`); } }
      break;
    case 'stall': {
      const holz = b.ok ? '#a8322d' : '#8c6a55';
      kasten(g, x, y, w, h, 36, holz, ton(b.ok ? '#a8322d' : '#8c6a55', -.25));
      g.strokeStyle = 'rgba(0,0,0,.14)'; g.lineWidth = 1; for (let i = .2; i < w; i += .2) { const [a, c] = P(x + i, y + h), d = P(x + i, y + h, 36); g.beginPath(); g.moveTo(a, c); g.lineTo(...d); g.stroke(); }
      const n = w === 4 ? 3 : 2, innen = s.pferde.filter(p => p.ort === 'stall'), ab = w === 4 ? 0 : 3 + (s.bauten.filter(q => q.art === 'stall' && q.w === 3).indexOf(b)) * 2;
      for (let i = 0; i < n; i++) {
        const x1 = x + .25 + i * (w - .3) / n, x2 = x1 + .78; flaeche(g, wandL(x1, x2, y + h, 0, 30), '#2a1814'); strich(g, [P(x1, y + h), P(x1, y + h, 30), P(x2, y + h, 30), P(x2, y + h)], 2.5, '#f6eee0');
        flaeche(g, wandL(x1, x2, y + h, 0, 13), ton('#a8322d', b.ok ? .1 : -.3), '#f6eee0');
      }
      flaeche(g, wandR(y + h - .5, y + .5, x + w, 0, 28), b.ok ? '#7d221f' : '#5d4738', '#f6eee0'); strich(g, [P(x + w, y + h - .5), P(x + w, y + .5, 28)], 2, '#f6eee0'); strich(g, [P(x + w, y + .5), P(x + w, y + h - .5, 28)], 2, '#f6eee0');
      dach(g, x, y, w, h, 36, 38, b.ok ? '#6f5a52' : '#77685c', b.ok ? '#8f2a26' : '#75594a', !b.ok);
      for (let i = 0; i < n; i++) {
        const q = innen[i + ab]; if (!q) continue; const x1 = x + .25 + i * (w - .3) / n, x2 = x1 + .78, [px, py] = P(x1, y + h);
        g.save(); g.beginPath(); g.rect(px + 1, py - 60, 70, 72); g.clip(); g.translate(px - 7, py + 21); g.scale(.5 * gr(q), .5 * gr(q)); zeichnePferd(g, q, { phase: t * 1.5 + i, schmutz: 1 - q.bed.sauber / 60 }); g.restore();
        flaeche(g, wandL(x1, x2, y + h, 0, 13), ton('#a8322d', b.ok ? .1 : -.3), '#f6eee0');
      }
      if (b.arbeit) geruest(g, b, 48);
      if (b.mist > 45) for (let i = 0; i < 4; i++) { const [mx, my] = P(x + .6 + i * .9, y + h + .3); oval(g, mx, my, 7, 3.5, '#6b4d2c'); oval(g, mx - 1, my - 2, 4, 2.4, '#87663c'); }
      break; }
    case 'heuboden':
      for (const [i, j] of [[0, 2], [2, 2], [2, 0]]) strich(g, [P(x + i, y + j), P(x + i, y + j, 40)], 5, '#7a5533');
      kasten(g, x + .25, y + .25, 1.5, 1.5, Math.min(34, 6 + s.heu * .8), '#d9b14e', '#bd943a', '#ecca6d');
      strich(g, [P(x, y + 2), P(x, y + 2, 40)], 5, '#8a6440'); strich(g, [P(x + 2, y + 2), P(x + 2, y + 2, 40)], 5, '#8a6440');
      dach(g, x, y, w, h, 40, 34, '#9c7a4a', '#7a5533'); break;
    case 'sattel':
      kasten(g, x, y, w, h, 28, '#c99a62', '#a87b48'); flaeche(g, wandL(x + .2, x + .65, y + h, 0, 23), '#2f6b4f', '#f6eee0'); flaeche(g, wandL(x + 1.1, x + 1.7, y + h, 11, 21), fen, '#fff');
      dach(g, x, y, w, h, 28, 24, '#3d6d86', '#b98a53'); break;
    case 'mist': {
      kasten(g, x + .1, y + .1, .8, .8, 5, '#a79c8c', '#8d8374', '#6b4d2c'); const [cx, cy] = P(x + .5, y + .5, 6);
      g.beginPath(); g.moveTo(cx - 21, cy + 2); g.quadraticCurveTo(cx - 8, cy - 24, cx + 2, cy - 21); g.quadraticCurveTo(cx + 13, cy - 18, cx + 21, cy + 2); g.quadraticCurveTo(cx, cy + 12, cx - 21, cy + 2); g.fillStyle = '#7a5833'; g.fill();
      for (let i = 0; i < 9; i++) strich(g, [[cx - 13 + i * 3, cy - 3 - rausch(i) * 9], [cx - 9 + i * 3, cy - 6 - rausch(i) * 9]], 1.5, '#d9b14e');
      strich(g, [[cx + 8, cy - 10], [cx + 19, cy - 37]], 2, '#a87b48'); break; }
    case 'wasser': {
      kasten(g, x + .15, y + .2, .7, .6, 13, '#b9b4aa', '#969085', '#d3cec3'); flaeche(g, [P(x + .22, y + .27, 13), P(x + .78, y + .27, 13), P(x + .78, y + .73, 13), P(x + .22, y + .73, 13)], '#58a9cf');
      const [cx, cy] = P(x + .22, y + .25, 12); strich(g, [[cx, cy], [cx, cy - 23], [cx + 8, cy - 21], [cx + 8, cy - 16]], 4, '#33584a'); strich(g, [[cx, cy - 22], [cx - 9, cy - 14]], 2.5, '#33584a'); break; }
    case 'baum': {
      const [cx, cy] = P(x + .5, y + .5); oval(g, cx + 9, cy + 2, 27, 10, 'rgba(30,45,20,.22)'); strich(g, [[cx, cy], [cx - 1, cy - 30]], 8, '#73502f'); baumkrone(g, cx, cy - 48, 25, laub('#4f8a35', b.x * 7 + b.y), b.x * 7 + b.y);
      if (JZ !== 3) for (let i = 0; i < 6; i++) oval(g, cx - 17 + rausch(i + b.x) * 34, cy - 60 + rausch(i + 9 + b.y) * 28, 2.8, 2.8, '#d8332c'); break; }
    case 'bank': {
      const [cx, cy] = P(x + .5, y + .5); oval(g, cx, cy + 2, 18, 6, 'rgba(30,45,20,.22)'); for (const i of [-11, 11]) strich(g, [[cx + i, cy + 2 + i * .4], [cx + i, cy - 8 + i * .4]], 3, '#3d3a38');
      flaeche(g, [[cx - 16, cy - 14], [cx + 12, cy], [cx + 16, cy - 3], [cx - 12, cy - 17]], '#b5763f'); flaeche(g, [[cx - 11, cy - 30], [cx + 17, cy - 16], [cx + 17, cy - 8], [cx - 11, cy - 22]], '#c98a4f', '#8a5a30'); break; }
    case 'blumen': {
      kasten(g, x + .2, y + .3, .6, .4, 9, '#a8673a', '#87502b', '#4a3423'); const [cx, cy] = P(x + .5, y + .5, 10);
      for (let i = 0; i < 12; i++) { const a = cx - 13 + rausch(i + b.x) * 26, c = cy - 8 + rausch(i + 5) * 9; oval(g, a, c + 3, 4, 3, '#4f8a35'); oval(g, a, c, 3.3, 3, ['#e5386d', '#f7f3ea', '#e5386d', '#ffc933'][i % 4]); } break; }
    case 'laterne': {
      const [cx, cy] = P(x + .5, y + .5); oval(g, cx, cy, 7, 3, 'rgba(30,45,20,.25)'); strich(g, [[cx, cy], [cx, cy - 40]], 3, '#2e3834'); flaeche(g, [[cx - 5, cy - 40], [cx + 5, cy - 40], [cx + 7, cy - 53], [cx - 7, cy - 53]], nacht ? '#ffe9a6' : '#cfdbd8', '#2e3834'); flaeche(g, [[cx - 9, cy - 53], [cx + 9, cy - 53], [cx, cy - 61]], '#2e3834'); break; }
    default: zeichneBau2(g, b, s, nacht, t); break;
    case 'halle':
      kasten(g, x, y, w, h, 42, '#c99a62', '#a87b48'); for (let i = 0; i < 5; i++) flaeche(g, wandL(x + .15 + i, x + .85 + i, y + h, 20, 36), fen, '#fff'); flaeche(g, wandR(y + 2.1, y + .9, x + w, 0, 32), '#6b1d3a', '#fff');
      dach(g, x, y, w, h, 42, 62, '#6b1d3a', '#dfc08d'); { const [cx, cy] = P(x + w, y + h / 2, 62); oval(g, cx, cy, 8, 10, '#ffc933'); } break;
  }
}
function baumkrone(g: G, x: number, y: number, r: number, farbe: string, saat: number) {
  oval(g, x + r * .2, y + r * .35, r, r * .72, ton(farbe, -.25));
  for (let i = 0; i < 5; i++) oval(g, x - r * .6 + rausch(saat + i) * r * 1.2, y - r * .5 + rausch(saat + i + 20) * r * .8, r * .6, r * .52, farbe);
  oval(g, x - r * .35, y - r * .45, r * .45, r * .36, ton(farbe, .2));
}
function tanne(g: G, x: number, y: number, r: number, farbe: string) {
  strich(g, [[x, y], [x, y - r]], r * .22, '#5d4630');
  for (let i = 0; i < 3; i++) { const b = r * (.85 - i * .2), o = y - r * (.35 + i * .55); flaeche(g, [[x - b, o], [x, o - r * 1.05], [x + b, o]], farbe); flaeche(g, [[x, o - r * 1.05], [x + b, o], [x + b * .15, o]], ton(farbe, -.22)); }
}

/** Flacher Boden von Koppel und Wiese, dazu die hinteren Zäune. */
function zeichneBoden(g: G, b: Bau) {
  const { x, y, w, h } = b, ecke: [number, number][] = [P(x, y), P(x + w, y), P(x + w, y + h), P(x, y + h)];
  if (b.art === 'wiese') {
    flaeche(g, ecke, JZ === 3 ? '#dfe5dc' : b.reif >= 3 ? '#d6bd55' : b.reif >= 1 ? '#a8bd52' : '#c5bf7d');
    for (let i = 0; i < w * h * 9; i++) { const [cx, cy] = P(x + .1 + rausch(i + b.x) * (w - .2), y + .1 + rausch(i + 77) * (h - .2)), l = 3 + b.reif * 3.2; strich(g, [[cx, cy], [cx + 2, cy - l]], 1.6, i % 3 ? (b.reif >= 3 ? '#e9d77c' : '#8aa83c') : '#b59a35'); }
  } else if (b.art === 'koppel') {
    flaeche(g, ecke, JZ === 3 ? '#e2eaee' : b.ok ? '#8fc255' : '#7d9a47');
    for (let i = 0; i < w * h * 3; i++) { const [cx, cy] = P(x + .2 + rausch(i + 3) * (w - .4), y + .2 + rausch(i + 31) * (h - .4)); if (b.ok) { strich(g, [[cx - 2, cy], [cx - 3, cy - 4]], 1.3, '#6ea63d'); strich(g, [[cx, cy], [cx + 1, cy - 5]], 1.3, '#6ea63d'); } else { strich(g, [[cx, cy], [cx - 3, cy - 13]], 2, '#5d7a30'); strich(g, [[cx, cy], [cx + 4, cy - 11]], 2, '#6b8a38'); if (i % 4 === 0) oval(g, cx - 3, cy - 14, 3, 3, '#a673b8'); } }
    zaun(g, x, y, x + w, y, b.ok); zaun(g, x, y, x, y + h, b.ok);
  }
}
function zaun(g: G, x1: number, y1: number, x2: number, y2: number, ok: boolean) {
  const n = Math.max(1, Math.round(Math.hypot(x2 - x1, y2 - y1))), f = ok ? '#fbf6ea' : '#9a8063', d = ok ? '#cfc4ae' : '#6f5a44';
  for (let i = 0; i < n; i++) {
    const a = [x1 + (x2 - x1) * i / n, y1 + (y2 - y1) * i / n], b = [x1 + (x2 - x1) * (i + 1) / n, y1 + (y2 - y1) * (i + 1) / n], r = rausch(i + x1 * 3 + y1);
    if (ok || r > .35) strich(g, [P(a[0], a[1], 17), P(b[0], b[1], ok ? 17 : 17 - r * 16)], 3, f); if (ok || r < .7) strich(g, [P(a[0], a[1], 9), P(b[0], b[1], ok ? 9 : r * 9)], 3, d);
  }
  for (let i = 0; i <= n; i++) { const a = x1 + (x2 - x1) * i / n, b = y1 + (y2 - y1) * i / n, q = P(a, b), z = ok ? 21 : 13 + rausch(i + y1) * 8; strich(g, [q, [q[0] + (ok ? 0 : rausch(i) * 6 - 3), q[1] - z]], 4, f); }
}

// ---------------------------------------------------------------- Landschaft

const BAEUME: [number, number, number, number][] = [];
for (let i = 0; i < 46; i++) { const a = rausch(i) * 24 - 5, seite = i % 2; BAEUME.push(seite ? [-1.6 - rausch(i + 60) * 5, a, i, 0] : [a * 1.7, -1.6 - rausch(i + 80) * 5, i, 0]); }
for (let i = 0; i < 12; i++) BAEUME.push(i % 2 ? [17.4 + rausch(i + 5) * 3, 1 + i, i + 60, 1] : [1 + i * 1.1, 17.8 + rausch(i) * 2, i + 60, 1]);
BAEUME.sort((a, b) => a[0] + a[1] - b[0] - b[1]);

function zeichneSchloss(g: G, nacht: boolean) {
  // Hügel, darauf die Ruine: Hauptbau mit Treppengiebel, zwei Türme, eingestürzter Flügel
  g.beginPath(); g.moveTo(-430, -60); g.bezierCurveTo(-260, -80, -190, -196, -60, -206); g.bezierCurveTo(60, -214, 150, -190, 230, -130); g.bezierCurveTo(300, -84, 380, -66, 470, -60); g.lineTo(470, 0); g.lineTo(-430, 0); g.fillStyle = '#6fa04a'; g.fill();
  g.beginPath(); g.moveTo(470, 0); g.lineTo(470, -60); g.bezierCurveTo(380, -66, 300, -84, 230, -130); g.bezierCurveTo(150, -190, 80, -206, 10, -209); g.bezierCurveTo(70, -150, 120, -90, 110, 0); g.fillStyle = '#5f8f42'; g.fill();
  g.beginPath(); g.moveTo(14, -204); g.bezierCurveTo(80, -170, -60, -140, 10, -108); g.bezierCurveTo(60, -86, 20, -50, 0, -30); g.lineWidth = 9; g.strokeStyle = '#d9c796'; g.stroke();
  const st = '#d8cdbd', sch = '#b1a493', f = nacht ? '#1d2338' : '#4a4450', dz = '#5b6b84';
  const turm = (x: number, y: number, b: number, h: number, kappe: number) => {
    flaeche(g, [[x - b, y], [x + b, y], [x + b, y - h], [x - b, y - h]], st); flaeche(g, [[x + b * .2, y], [x + b, y], [x + b, y - h], [x + b * .2, y - h]], sch);
    flaeche(g, [[x - b - 3, y - h], [x + b + 3, y - h], [x + b + 3, y - h - 6], [x - b - 3, y - h - 6]], '#c4b8a6');
    if (kappe) { flaeche(g, [[x - b - 5, y - h - 6], [x, y - h - 6 - kappe], [x + b + 5, y - h - 6]], dz); flaeche(g, [[x + 1, y - h - 6], [x, y - h - 6 - kappe], [x + b + 5, y - h - 6]], ton(dz, -.25)); strich(g, [[x, y - h - 6 - kappe], [x, y - h - 20 - kappe]], 1.5, '#3b4358'); }
    else flaeche(g, [[x - b - 3, y - h - 6], [x - b + 3, y - h - 17], [x - 2, y - h - 9], [x + 5, y - h - 21], [x + b + 3, y - h - 6]], sch);
    for (let i = 0; i < 3; i++) flaeche(g, [[x - 3, y - h * (.25 + i * .25)], [x + 3, y - h * (.25 + i * .25)], [x + 3, y - h * (.25 + i * .25) - 9], [x, y - h * (.25 + i * .25) - 13], [x - 3, y - h * (.25 + i * .25) - 9]], f);
  };
  turm(-62, -198, 13, 82, 0);
  flaeche(g, [[-52, -198], [52, -200], [52, -262], [22, -262], [16, -250], [6, -262], [-14, -258], [-20, -244], [-34, -250], [-52, -238]], st);
  flaeche(g, [[-8, -262], [52, -262], [44, -290], [30, -294], [20, -282], [8, -288]], dz); strich(g, [[8, -288], [16, -264]], 2, '#6b4d35'); strich(g, [[20, -282], [26, -264]], 2, '#6b4d35');
  for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) { if (r && i < 2) continue; const x = -40 + i * 16, y = -212 - r * 24; flaeche(g, [[x, y], [x + 7, y], [x + 7, y - 11], [x + 3.5, y - 15], [x, y - 11]], f); }
  flaeche(g, [[-7, -199], [7, -199], [7, -214], [0, -221], [-7, -214]], '#3d2b22');
  turm(66, -198, 15, 104, 52); flaeche(g, [[81, -197], [128, -188], [128, -206], [116, -203], [108, -218], [98, -214], [81, -236]], sch); turm(-22, -199, 8, 88, 30);
  for (let i = 0; i < 16; i++) oval(g, -76 + rausch(i) * 34, -200 - rausch(i + 12) * 56, 6, 5, i % 2 ? '#4d7d3a' : '#5f9145');
  for (let i = 0; i < 9; i++) oval(g, 88 + rausch(i + 3) * 44, -192 - rausch(i + 30) * 14, 8, 6, i % 2 ? '#4d7d3a' : '#5f9145');
}

const himmelFarben = (min: number, wetter: string): [string, string] =>
  min < 420 ? ['#8fb6dc', '#ffd9b0'] : min > 1200 ? ['#1b2547', '#4b4a78'] : min > 1080 ? ['#6f86bd', '#ffb988'] : wetter === 'regen' ? ['#8b9aa6', '#c3ccd0'] : wetter === 'wolken' ? ['#8fb4cc', '#dbe8ea'] : ['#58b0e6', '#cfeefb'];
/** Wie dunkel es ist, 0 am Tag bis 0,55 am späten Abend. */
const dunkel = (min: number) => min > 1080 ? Math.min(.55, (min - 1080) / 240 * .6) : min < 400 ? .12 : 0;

function zeichneLand(g: G, nacht: boolean, br = RASTER, grad = 0, allee = false) {
  for (const [y, f, a, q] of [[-150, '#a9cfd0', 24, 130], [-112, '#8fbf8e', 18, 95]] as [number, string, number, number][]) { g.beginPath(); g.moveTo(-2600, 0); for (let x = -2600; x <= 2600; x += 40) g.lineTo(x, y - Math.sin(x / q) * a - Math.sin(x / 47) * a * .35); g.lineTo(2600, 0); g.fillStyle = f; g.fill(); }
  zeichneSchloss(g, nacht); if (allee) zeichneAllee(g); schlossAusbau(g, grad, nacht);
  g.fillStyle = '#7fb04e'; g.fillRect(-2600, -62, 5200, 2600);
  for (const [x, y, w, h, f] of [[-15, 2, 9, 9, '#c9c05f'], [4, -12, 8, 7, '#93bd57'], [Math.max(18, br + 2), -8, 10, 12, '#d6c45e'], [-14, 13, 11, 10, '#93bd57'], [Math.max(19, br + 3), 6, 12, 7, '#93bd57'], [4, 19, 12, 9, '#c9c05f']] as [number, number, number, number, string][]) if (P(x, y)[1] > -62) flaeche(g, [P(x, y), P(x + w, y), P(x + w, y + h), P(x, y + h)], f);
  flaeche(g, [P(-30, 14), P(46, 14), P(46, 15.2), P(-30, 15.2)], '#dcc692'); strich(g, [P(-30, 14.4), P(46, 14.4)], 2, '#c7ae76'); strich(g, [P(-30, 14.9), P(46, 14.9)], 2, '#c7ae76');
  flaeche(g, [P(0, 0), P(br, 0), P(br, WEG_Y), P(0, WEG_Y)], '#96c65b');
  for (let i = 0; i < br * 9; i++) { const [x, y] = P(rausch(i) * br, rausch(i + 200) * WEG_Y); strich(g, [[x, y], [x - 2, y - 4]], 1.3, '#79ad44'); strich(g, [[x + 2, y], [x + 3, y - 5]], 1.3, '#79ad44'); if (i % 6 === 0) oval(g, x + 1, y - 5, 2, 2, i % 4 ? '#fffbe8' : '#ffd84a'); }
  // Hofweg vom Tor zum Stall und Haus
  flaeche(g, [P(5, 6.2), P(11, 6.2), P(11, 7.6), P(7.4, 7.6), P(7.4, 14), P(5.9, 14), P(5.9, 7.6), P(5, 7.6)], '#dcc692');
  for (let i = 0; i < 30; i++) { const [x, y] = P(5.9 + rausch(i) * 1.4, 7 + rausch(i + 9) * 7); oval(g, x, y, 2.4, 1.3, '#c7ae76'); }
}
function zeichneBaumRand(g: G, vorn: boolean, br = RASTER) {
  for (const [x0, y, n, v] of BAEUME) if (!!v === vorn) { const x = v && x0 >= 17 ? x0 + br - RASTER : x0; const [a, b] = P(x, y); if (b < -58 || Math.abs(a) < 60 && b < 20) continue; oval(g, a + 7, b, 20, 7, 'rgba(30,45,20,.2)'); if (n % 3) { strich(g, [[a, b], [a, b - 24]], 7, '#6b4b2e'); baumkrone(g, a, b - 42, 22 + rausch(n) * 8, laub(n % 2 ? '#4a8236' : '#5b9340', n), n); } else tanne(g, a, b, 24 + rausch(n) * 9, JZ === 3 ? '#7fa092' : '#2f6b4a'); }
}
function zeichneTor(g: G, stufe: number) {
  const a = P(5.6, 13.9), b = P(7.7, 13.9); for (const q of [a, b]) strich(g, [q, [q[0], q[1] - 58]], 6, '#6b4329');
  strich(g, [[a[0] - 6, a[1] - 57], [b[0] + 6, b[1] - 57]], 5, '#7d5233'); const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2 - 46;
  g.save(); g.transform(1, .5, 0, 1, mx, my); g.fillStyle = '#6b1d3a'; g.fillRect(-30, -8, 60, 17); g.strokeStyle = '#ffc933'; g.lineWidth = 1.5; g.strokeRect(-28, -6, 56, 13); g.fillStyle = '#fff'; g.font = '700 10px "Bree Serif",Georgia,serif'; g.textAlign = 'center'; g.fillText(['', 'Erbhof', 'Reiterhof', 'Gestüt', 'Gestüt', 'Gestüt'][stufe], 0, 4); g.restore();
}

/** Kopfbilder für Dialoge. */
function zeichneKopf(g: G, wer: string, s: Spielstand | null) {
  const f = { tante: ['#cfd3da', '#efc9a8', '#7a5a8c'], nachbarin: ['#b9683a', '#f0c8a4', '#3f7d58'], rabenau: ['#2b2b30', '#e2b999', '#31323c'], spielerin: [s?.haar || '#5a3a22', s?.haut || '#eebf9b', s?.jacke || '#2f6fb0'] }[wer] || ['#555', '#eebf9b', '#777'];
  g.save(); oval(g, 40, 92, 34, 30, f[2]); flaeche(g, [[32, 56], [48, 56], [46, 70], [34, 70]], ton(f[1], -.12));
  if (wer === 'tante') oval(g, 40, 14, 11, 9, f[0]); if (wer === 'spielerin') strich(g, [[60, 34], [66, 56], [61, 74]], 10, f[0]); if (wer === 'nachbarin') { oval(g, 40, 44, 26, 25, f[0]); }
  oval(g, 40, 40, 20, 23, f[1]); g.beginPath(); g.moveTo(18, 40); g.bezierCurveTo(16, 8, 64, 8, 62, 40); g.bezierCurveTo(58, 28, 46, 24, 34, 25); g.bezierCurveTo(26, 27, 21, 32, 18, 40); g.fillStyle = f[0]; g.fill();
  if (wer === 'rabenau') { flaeche(g, [[14, 23], [66, 23], [66, 18], [14, 18]], '#1c1c22'); flaeche(g, [[24, 19], [56, 19], [53, -2], [27, -2]], '#26262e'); strich(g, [[30, 52], [39, 49], [50, 52]], 3.5, '#2b2b30'); strich(g, [[28, 32], [36, 35]], 2.5, '#2b2b30'); strich(g, [[52, 32], [45, 35]], 2.5, '#2b2b30'); flaeche(g, [[34, 66], [46, 66], [40, 84]], '#f5f0e4'); flaeche(g, [[38, 68], [42, 68], [40, 84]], '#8c1f2b'); }
  oval(g, 33, 40, 2.3, 3, '#1f1613'); oval(g, 48, 40, 2.3, 3, '#1f1613'); oval(g, 27, 48, 4, 2.6, 'rgba(222,96,88,.3)'); oval(g, 54, 48, 4, 2.6, 'rgba(222,96,88,.3)');
  if (wer === 'tante') { g.strokeStyle = '#4a3a55'; g.lineWidth = 1.6; g.beginPath(); g.arc(33, 40, 6.5, 0, 7); g.moveTo(54.5, 40); g.arc(48, 40, 6.5, 0, 7); g.moveTo(39, 40); g.lineTo(42, 40); g.stroke(); }
  g.beginPath(); if (wer === 'rabenau') { g.moveTo(34, 57); g.lineTo(46, 56); } else { g.moveTo(33, 51); g.quadraticCurveTo(40, 58, 48, 51); } g.lineWidth = 2.2; g.lineCap = 'round'; g.strokeStyle = '#8a3a34'; g.stroke(); g.restore();
}
