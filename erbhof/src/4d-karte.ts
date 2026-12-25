// Landkarte des Tals: einmal je Jahreszeit und Hofbreite gemalt, danach wird nur noch ausgeschnitten. Dazu Gegendnamen und das Funkeln über Fundstücken.

interface Kartenzeichen { x: number; z: number; art: 'ich' | 'fund' | 'hufeisen' | 'reiter' | 'zu' | 'ziel'; blick?: number; name?: string }
/** mass = Bildpunkte je Welteinheit, 0 zeigt so viel wie möglich. Gezeichnet wird in das Rechteck 0, 0, b, h; wer die Karte woanders braucht, verschiebt g vorher. */
interface Kartenblick { x: number; z: number; blick: number; b: number; h: number; mass: number; rund: boolean; zeichen: Kartenzeichen[]; hof?: string }

/** Ab Ausbau 7 steht die Mühle am Dorf, vorher auf dem Feld. */
const muehleOrt = (): Ort => dorfStufe < 7 ? [MUEHLE[0], MUEHLE[1]] : weltOrt(MUEHLE_ORT[0], MUEHLE_ORT[1]);

const { talKarte, kartenPunkt, kartenVorrat } = (() => {
  // Ein Bildpunkt der Vorlage ist ein Fünftel einer Einheit, die Vorlage reicht rundum etwas über TAL_GRENZE hinaus.
  const M = 5, X0 = -80, Z0 = -73, B = 200, H = 150, RAND = '#3d1a12', kx = (x: number) => (x - X0) * M, kz = (z: number) => (z - Z0) * M;
  /** Je Jahreszeit: Wiese, Wiese dunkel, Waldboden, drei Laubfarben, Nadelbaum, Wasser. */
  const FARBEN = [['#bfdc6c', '#9cc652', '#86b548', '#8fcf4e', '#a9db62', '#f3b9cc', '#4c8f4a', '#5cbcec'], ['#aed45a', '#8fbe45', '#74a83c', '#5fae3a', '#79c047', '#4f9a37', '#35774a', '#54b6ea'], ['#d6c869', '#bfae50', '#b39245', '#ea9a34', '#d96f2a', '#eebf42', '#4f7f4a', '#58abd8'], ['#f1f5f5', '#dde8ec', '#cddde3', '#e4eef1', '#d3e2e8', '#f4f9fa', '#7fa79b', '#a5d8ee']];
  const zahl = (f: string) => [16, 8, 0].map(s => parseInt(f.slice(1), 16) >> s & 255), blatt = (b: number, h: number) => { const c = document.createElement('canvas'); c.width = Math.ceil(b); c.height = Math.ceil(h); return [c, c.getContext('2d')!] as const; };
  const linie = (g: G, l: number[][], farbe = '', dick = 0) => { g.beginPath(); l.forEach(([x, z], i) => i ? g.lineTo(kx(x), kz(z)) : g.moveTo(kx(x), kz(z))); if (dick) { g.strokeStyle = farbe; g.lineWidth = dick; g.stroke(); } };
  /** Weg als weicher Zug durch seine Punkte. */
  const zug = (g: G, l: Ort[]) => { g.beginPath(); g.moveTo(kx(l[0][0]), kz(l[0][1])); for (let i = 1; i < l.length - 1; i++) g.quadraticCurveTo(kx(l[i][0]), kz(l[i][1]), kx((l[i][0] + l[i + 1][0]) / 2), kz((l[i][1] + l[i + 1][1]) / 2)); const e = l[l.length - 1]; g.lineTo(kx(e[0]), kz(e[1])); };
  const wald = (x: number, z: number) => Math.max(glatt(21, 15, Math.hypot((x - WALD_ORT[0]) * .85, z - WALD_ORT[1])), glatt(.49, .53, waldDichte(x, z))) * glatt(3, 5, hofAbstand(x, z)) * glatt(8, 10, schlossAbstand(x, z)) * glatt(18, 20, dorfAbstand(x, z)) * glatt(9, 12, Math.hypot(x - WARTE_ORT[0], z - WARTE_ORT[1]));

  /** Bäumchen, von der Seite für die große Karte, von oben für die runde, die sich dreht. */
  function baum(farbe: string, nadel: boolean, oben: boolean): HTMLCanvasElement {
    const [c, g] = blatt(30, 34), m = 15, y = oben ? 17 : 14, ball = (dx: number, dy: number, q: number, f: string) => { g.fillStyle = f; g.beginPath(); g.arc(m + dx, y + dy, q, 0, 7); g.fill(); }, dunkel = mischH(farbe, '#1c3018', .72), hell = mischH(farbe, '#fffbd0', .42);
    g.fillStyle = 'rgba(40,40,20,.25)'; g.beginPath(); g.ellipse(m + 2, y + (oben ? 3 : 12), 10, oben ? 9 : 4, 0, 0, 7); g.fill(); g.lineJoin = 'round';
    if (!oben) { g.fillStyle = dunkel; g.fillRect(m - 3, y + 4, 6, 12); g.fillStyle = '#9a6236'; g.fillRect(m - 1.4, y + 5, 2.8, 9.5); }
    if (nadel && !oben) for (const [f, d] of [[dunkel, 1.7], [farbe, 0], [hell, -1]] as [string, number][]) for (let i = 0; i < 3; i++) { const u = y + 8 - i * 6, w = 9 - i * 2 + d; g.fillStyle = f; g.beginPath(); if (d < 0) { g.moveTo(m - w * .8, u - .5); g.lineTo(m, u - 9); g.lineTo(m - 1, u - 1); } else { g.moveTo(m - w, u + d); g.lineTo(m, u - 10 - d * 1.4); g.lineTo(m + w, u + d); } g.fill(); }
    else if (nadel) for (const [f, q] of [[dunkel, 10.5], [farbe, 8.6], [hell, 4]] as [string, number][]) { g.fillStyle = f; g.beginPath(); for (let i = 0; i < 16; i++) { const w = i * Math.PI / 8, s = i % 2 ? q * .72 : q; g.lineTo(m + Math.cos(w) * s, y + Math.sin(w) * s); } g.fill(); }
    else { const l = [[-4.6, 1.5, 5], [4.6, 1.8, 5], [-2.6, -3.4, 5.2], [3, -3, 5.2], [0, 3, 5.2]]; for (const [a, b, q] of l) ball(a, b, q + 1.7, dunkel); for (const [a, b, q] of l) ball(a, b, q, farbe); if (oben) ball(0, 0, 4.4, hell); else for (const [a, b, q] of [[-3.4, -3.8, 3], [2.4, -4, 2.4], [-5, .6, 2]]) ball(a, b, q, hell); }
    return c;
  }
  /** Dach von oben, wirkt in jeder Drehung. */
  const dach = (g: G, x: number, z: number, b: number, t: number, dreh: number, farbe: string) => { g.save(); g.translate(kx(x), kz(z)); g.rotate(-dreh); if (t > b) { g.rotate(1.571); [b, t] = [t, b]; } b *= M; t *= M; g.fillStyle = 'rgba(40,30,10,.25)'; g.fillRect(-b / 2 + 2, -t / 2 + 3, b, t); g.fillStyle = farbe; g.fillRect(-b / 2, -t / 2, b, t); g.fillStyle = 'rgba(255,240,200,.35)'; g.fillRect(-b / 2, -t / 2, b, t / 2); g.strokeStyle = RAND; g.lineWidth = 1.6; g.strokeRect(-b / 2, -t / 2, b, t); g.beginPath(); g.moveTo(-b / 2, 0); g.lineTo(b / 2, 0); g.lineWidth = 1; g.stroke(); g.restore(); };

  /** Malt in kleinen Schritten, damit die Karte schon entstehen kann, während das Spiel läuft. */
  function* male(oben: boolean): Generator<void, HTMLCanvasElement> {
    const [c, g] = blatt(B * M, H * M), [wiese, wiese2, waldig, l1, l2, l3, tanne, wasser] = FARBEN[JZ3], winter = JZ3 === 3; g.lineCap = g.lineJoin = 'round';
    const wege: [Ort[], number, string][] = [...WEGE.map(w => [w.p, w.id === 'strasse' ? 2 : w.id === 'dorf' ? 1.9 : 1.35, { erde: '#e8c78a', laub: '#dfb274' }[w.art as string] || '#f8e6b6'] as [Ort[], number, string]), [ALLEE, 1.5, '#f8e6b6']];
    if (grund) g.drawImage(grund, 0, 0); else {
    // Gelände: Farbe nach Höhe und Bewuchs, dazu Licht von Nordwesten
    { const q = 1.6, n = B / q, m = Math.ceil(H / q), h = new Float32Array((n + 1) * (m + 1)), [k, K2] = blatt(n, m), d = K2.createImageData(n, m), A = zahl(wiese), C = zahl(wiese2), W = zahl(waldig), T = zahl(winter ? '#ffffff' : '#efe08a'), S = zahl(winter ? '#8fb0c8' : '#4f7a3c');
      for (let j = 0; j <= m; j++) { for (let i = 0; i <= n; i++) h[j * (n + 1) + i] = Math.max(0, hoehe(X0 + i * q, Z0 + j * q)); yield; }
      for (let j = 0; j < m; j++) { yield; for (let i = 0; i < n; i++) { const o = j * (n + 1) + i, x = X0 + (i + .5) * q, z = Z0 + (j + .5) * q, s = (h[o + 1] - h[o] + h[o + n + 2] - h[o + n + 1] + (h[o + n + 1] - h[o] + h[o + n + 2] - h[o + 1])) / q * .55, t = glatt(.35, .65, wolken(x * .09, z * .09, 0, 6)), w = wald(x, z), hoch = klemm(h[o] / 9, 0, .5), li = klemm(s, 0, .55), sc = klemm(-s, 0, .6);
        for (let e = 0; e < 3; e++) { let f = misch(misch(A[e], C[e], t), W[e], w * .8); f = misch(f, T[e], hoch * .5 + li); d.data[(j * n + i) * 4 + e] = misch(f, S[e], sc); } d.data[(j * n + i) * 4 + 3] = 255; } }
      K2.putImageData(d, 0, 0); g.imageSmoothingQuality = 'high'; g.drawImage(k, 0, 0, n, m, 0, 0, n * q * M, m * q * M);
      // Schraffur hangabwärts, wo es steil wird
      g.strokeStyle = winter ? 'rgba(70,100,130,.4)' : 'rgba(92,64,22,.42)'; g.lineWidth = 1.5; g.beginPath(); for (let j = 1; j < m - 1; j++) for (let i = 1 + j % 2; i < n - 1; i += 2) { const o = j * (n + 1) + i, a = (h[o + 1] - h[o - 1]) / q / 2, b = (h[o + n + 1] - h[o - n - 1]) / q / 2, s = Math.hypot(a, b); if (s < .24) continue; const x = X0 + (i + rausch(o) * .8) * q, z = Z0 + (j + rausch(o + 7) * .8) * q; if (Math.abs(z - flussZ(x)) < flussBreit(x) + 3) continue; const l = Math.min(1.9, .6 + s * 2.2), u = -a / s * l, v = -b / s * l; g.moveTo(kx(x), kz(z)); g.quadraticCurveTo(kx(x + u * .6 - v * .15), kz(z + v * .6 + u * .15), kx(x + u), kz(z + v)); } g.stroke(); yield; }
    // Felder
    for (const f of felder()) { const [grund, reihe] = FELD_BILD[f.art][JZ3], hell = winter ? .66 : .2, licht = winter ? '#f3f6f6' : '#fff6c8', b = f.b * M, t = f.t * M; g.save(); g.translate(kx(f.x), kz(f.z)); g.rotate(FELD_DREH); g.beginPath(); g.roundRect(-b / 2, -t / 2, b, t, 4); g.fillStyle = mischH(grund, licht, hell); g.fill(); g.strokeStyle = mischH(reihe, licht, hell * .6); g.lineWidth = 1.8; g.beginPath(); for (let y = -t / 2 + 4; y < t / 2 - 1; y += 4.4) { g.moveTo(-b / 2 + 3, y); g.lineTo(b / 2 - 3, y); } g.stroke(); g.beginPath(); g.roundRect(-b / 2, -t / 2, b, t, 4); g.strokeStyle = mischH(reihe, RAND, .55); g.lineWidth = 1.5; g.stroke(); g.restore(); if (f.nr % 3 === 0) yield; }
    // Fluss mit Sandsaum, Uferlinie und Wellen
    const ufer = (d: number) => { const o: number[][] = [], u: number[][] = []; for (let x = X0 - 2; x <= X0 + B + 2; x += 1.5) { const z = flussZ(x), b = flussBreit(x) + d + Math.sin(x * 1.1) * .16; o.push([x, z - b]); u.unshift([x, z + b]); } return [...o, ...u]; };
    for (const [d, f] of [[1.15, winter ? '#fbfdfd' : '#f3e0a2'], [.32, RAND], [0, wasser]] as [number, string][]) { linie(g, ufer(d)); g.fillStyle = f; g.fill(); }
    linie(g, ufer(-.62), 'rgba(255,255,255,.5)', 1.8); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 1.8; g.beginPath(); for (let i = 0; i < 46; i++) { const x = X0 + 2 + i * 4.3 + rausch(i) * 2, b = flussBreit(x), z = flussZ(x) + (rausch(i + 60) - .5) * (b * 2 - 2.6); g.moveTo(kx(x) - 6, kz(z)); g.quadraticCurveTo(kx(x) - 3, kz(z) - 4, kx(x), kz(z)); g.quadraticCurveTo(kx(x) + 3, kz(z) - 4, kx(x) + 6, kz(z)); } g.stroke();
    { const [x, z] = INSEL_ORT; for (const [r, f] of [[2.9, RAND], [2.6, '#f3e0a2'], [2, wiese2]] as [number, string][]) { g.fillStyle = f; g.beginPath(); g.ellipse(kx(x), kz(z), r * M, r * M * .86, 0, 0, 7); g.fill(); } }
    yield; // Schilf in den Auen
    for (let i = 0; i < 60; i++) { const x = 79 + rausch(i + 5) * 31, s = i % 2 ? 1 : -1, z = flussZ(x) + s * (flussBreit(x) - .5 + rausch(i + 90) * 1.7); if (Math.abs(x - 94.4) < 1.6 && s > 0) continue; g.strokeStyle = winter ? '#b59a5e' : '#4f8a34'; g.lineWidth = 1.5; g.beginPath(); for (const d of [-3, 0, 3]) { g.moveTo(kx(x) + d * .3, kz(z)); g.lineTo(kx(x) + d, kz(z) - 7); } g.stroke(); if (i % 3 === 0) { g.strokeStyle = '#7a4420'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(kx(x), kz(z) - 6); g.lineTo(kx(x), kz(z) - 9); g.stroke(); } }
    // Dorfgrund und Hof
    g.fillStyle = winter ? '#e9e4d4' : '#e6d79a'; g.beginPath(); for (let i = 0; i <= 40; i++) { const w = i / 40 * 6.283, r = 13.6 + Math.sin(w * 5) * .5; g.lineTo(kx(DORF_ORT[0] + Math.cos(w) * r), kz(DORF_ORT[1] + Math.sin(w) * r)); } g.fill(); g.strokeStyle = 'rgba(110,70,25,.5)'; g.lineWidth = 1.5; g.stroke();
    g.beginPath(); g.roundRect(kx(0), kz(0), HOFBREITE * M, 14 * M, 9); g.fillStyle = winter ? '#e6e9e2' : '#d5e38c'; g.fill(); g.strokeStyle = RAND; g.lineWidth = 3.6; g.stroke(); g.strokeStyle = '#d99a58'; g.lineWidth = 1.6; g.stroke();
    // Turnierwiese: gemähte Bahnen, weißer Zaun an Straße und Ostseite, drei bunte Sprünge, Turm und Tribüne
    { const { x0, x1, z0, z1 } = TURNIERWIESE, b = (x1 - x0) / 10, bunt = ['#e5404a', '#3f86d0', '#f0b323']; for (let i = 0; i < 10; i++) { g.fillStyle = (winter ? ['#e4eeec', '#f6fafa'] : ['#8ccf52', '#b6e874'])[i % 2]; g.fillRect(kx(x0 + i * b), kz(z0), b * M + .6, (z1 - z0) * M); } const L = [[-1.2, z0], [x0, z0]], R = [[1.9, z0], [x1, z0], [x1, z1]]; linie(g, [[x0, z0], [x0, z1], [x1, z1]], 'rgba(110,70,25,.45)', 1.5); for (const [f, d] of [[RAND, 4.4], ['#ffffff', 2.2]] as [string, number][]) { linie(g, L, f, d); linie(g, R, f, d); }
      [[-13, 25, .5], [-4.5, 31, -.6], [7, 25.5, .2]].forEach(([x, z, w], i) => { const a = Math.cos(w) * 2, c = Math.sin(w) * 2, l = [[x - a, z - c], [x + a, z + c]]; linie(g, l, RAND, 5.4); linie(g, l, '#ffffff', 3.2); g.setLineDash([4, 4]); linie(g, l, bunt[i], 3.2); g.setLineDash([]); for (const [u, v] of l) { g.fillStyle = RAND; g.beginPath(); g.arc(kx(u), kz(v), 3.2, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(kx(u), kz(v), 1.8, 0, 7); g.fill(); } }); dach(g, RICHTERTURM[0] + .6, RICHTERTURM[1], 2.2, 2.2, 0, '#d8404a'); dach(g, TRIBUENE[0] + .6, TRIBUENE[1], 2.4, 5.8, 0, '#d8404a'); }
    // Wege: erst alle Ränder, dann alle Bänder, damit Kreuzungen offen bleiben
    for (const [l, b] of wege) { zug(g, l); g.strokeStyle = '#7d4a20'; g.lineWidth = b * M + 3.2; g.stroke(); } for (const [l, b, f] of wege) { zug(g, l); g.strokeStyle = winter ? mischH(f, '#ffffff', .3) : f; g.lineWidth = b * M; g.stroke(); }
    // Kleinbahn: Schwellen unter zwei Schienen, an beiden Enden ein Tunnel
    { const s = (d: number, dick: number, f: string, strich: number[]) => { g.setLineDash(strich); g.lineCap = 'butt'; linie(g, GLEIS_FREI.map(([x, z]) => [x, z + d]), f, dick); g.setLineDash([]); g.lineCap = 'round'; }; s(0, 9.5, RAND, [2.6, 3.4]); s(-.42, 1.5, '#5b6470', []); s(.42, 1.5, '#5b6470', []); for (const [x, z] of [GLEIS_FREI[0], GLEIS_FREI[GLEIS_FREI.length - 1]]) { g.fillStyle = RAND; g.beginPath(); g.arc(kx(x), kz(z), 7.5, 0, 7); g.fill(); g.fillStyle = '#b9ae98'; g.beginPath(); g.arc(kx(x), kz(z), 5.5, 0, 7); g.fill(); g.fillStyle = '#3a2a24'; g.beginPath(); g.arc(kx(x), kz(z), 3, 0, 7); g.fill(); } }
    yield; // Furten: der Weg schimmert durchs Wasser. Brücken: Bohlen quer zum Weg
    for (const [x, z, d, t] of [[-10, flussZ(-10), 1.571, 4.6], ...HUERDEN.filter(h => h.art === 'furt').map(h => [h.x, h.z, h.dreh, 3.4])]) { g.save(); g.translate(kx(x), kz(z)); g.rotate(-d); g.fillStyle = wasser; g.globalAlpha = .72; g.fillRect(-t * M / 2, -6, t * M, 12); g.globalAlpha = 1; g.fillStyle = '#fff3cf'; g.strokeStyle = '#4d86a8'; g.lineWidth = 1; for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse((i - 1.5) * t * M / 4, i % 2 ? 1.6 : -1.6, 2.7, 2.2, 0, 0, 7); g.fill(); g.stroke(); } g.restore(); }
    for (const [x, b] of [[-3.3, 2], [66, 2.4], [-53, 1.3]]) { const z = flussZ(x), l = 3.1 * M; g.save(); g.translate(kx(x), kz(z)); g.fillStyle = RAND; g.fillRect(-b * M / 2 - 2.5, -l - 2, b * M + 5, l * 2 + 4); for (let y = -l; y < l - .5; y += 3.45) { g.fillStyle = rausch(y + x) > .5 ? '#d08a4a' : '#e0a262'; g.fillRect(-b * M / 2, y, b * M, 2.6); } g.fillStyle = '#f3cf92'; for (const s of [-1, 1]) g.fillRect(s * b * M / 2 - (s > 0 ? 0 : 1.6), -l, 1.6, l * 2); g.restore(); }
    // Gräben und Stämme
    for (const h of HUERDEN) { if (h.art !== 'graben' && h.art !== 'stamm' && h.art !== 'balken') continue; const s = Math.sin(h.dreh) * h.b / 2, k = Math.cos(h.dreh) * h.b / 2, l = [[h.x - s, h.z - k], [h.x + s, h.z + k]], gr = h.art === 'graben'; linie(g, l, gr ? 'rgba(96,66,28,.55)' : RAND, 6); linie(g, l, gr ? '#5a4524' : '#c98a4c', gr ? 2.6 : 3); }
    // Häuser: die echten, wenn das Dorf sie nennt, sonst ein Ring um den Platz
    const echt = (window as unknown as { dorfKloetze?: () => Klotz[] }).dorfKloetze?.().filter(k => (k.b || 0) > 1.4 && (k.t || 0) > 1.4) || [], haeuser = echt.length > 3 ? echt.map(k => [k.x, k.z, k.b!, k.t!, k.dreh || 0]) : Array.from({ length: 12 }, (_, i) => { const w = i * .5236 + .26, r = i % 2 ? 10.6 : 9.4; return [DORF_ORT[0] + Math.cos(w) * r, DORF_ORT[1] - Math.sin(w) * r, 2.6 + rausch(i) * 1.2, 3.4, w]; });
    haeuser.forEach(([x, z, b, t, d], i) => dach(g, x, z, b, t, d, ['#e05a34', '#c9482c', '#ee7a3e'][i % 3])); for (const [x, z, d] of fernHoefe()) { dach(g, x - 1.2, z, 3.2, 2, d, '#d9542f'); dach(g, x + 1.6, z - .8, 2, 3.4, d, '#94523a'); }
    const [k, q] = blatt(B * M, H * M); q.drawImage(c, 0, 0); grund = k; }
    // Bäume in Reihen von hinten nach vorn
    const teile = wege.flatMap(([l]) => l.slice(1).map((e, i) => [...l[i], ...e])), amWeg = (x: number, z: number, r: number) => teile.some(([a, b, u, v]) => x > Math.min(a, u) - r && x < Math.max(a, u) + r && z > Math.min(b, v) - r && z < Math.max(b, v) + r && strecke(x, z, a, b, u, v) < r);
    const laub = [l1, l2, l3].map(f => baum(f, false, oben)), nadel = baum(tanne, true, oben), fl = felder(), frei = (x: number, z: number) => Math.abs(z - flussZ(x)) > flussBreit(x) + 1.6 && !amWeg(x, z, 2) && wieseAbstand(x, z) > (x > 14 ? 5 : z > 30 && !oben ? 4 : 1.8) && (oben || !amWeg(x, z - 3.2, 2)) && Math.hypot(x - MUEHLE[0], z - MUEHLE[1]) > 5 && gleisNah(x, z - (oben ? 0 : 1.6))[0] > 3.2 && fernHoefe().every(([a, b]) => Math.hypot(x - a, z - b) > 4.4) && [LICHTUNG_ORT, GARTEN_ORT].every(([a, b]) => Math.hypot(x - a, z - b) > (z > b && !oben ? 7.4 : 5.6)) && fl.every(f => { const u = x - f.x, v = z - f.z, a = Math.cos(FELD_DREH), s = Math.sin(FELD_DREH); return Math.abs(u * a + v * s) > f.b / 2 + .9 || Math.abs(v * a - u * s) > f.t / 2 + .9; });
    const weit = oben ? 1 : 1.26; for (let z = Z0 + 3.5, j = 0; z < Z0 + H - 2; z += 2.7 * weit, j++) { yield; for (let x = X0 + 3 + j % 2 * 1.7 * weit, i = 0; x < X0 + B - 2; x += 3.4 * weit, i++) { const n = j * 97 + i, a = x + (rausch(n) - .5) * 1.6 * weit, b = z + (rausch(n + 3) - .5) * 1.2, w = wald(a, b); if (rausch(n + 11) > (w > .5 ? .94 : hofAbstand(a, b) > 4 && dorfAbstand(a, b) > 16 && schlossAbstand(a, b) > 8 ? .07 : 0) || !frei(a, b)) continue; const buche = Math.hypot((a - WALD_ORT[0]) * .85, b - WALD_ORT[1]) < 20, r = rausch(n + 21), q = (.86 + rausch(n + 31) * .3) * weit; g.drawImage(r < (buche ? .06 : .4) ? nadel : laub[r > .93 ? 2 : r > .66 ? 1 : 0], kx(a) - 15 * q, kz(b) - 20 * q, 30 * q, 34 * q); } }
    g.drawImage(laub[1], kx(INSEL_ORT[0]) - 12, kz(INSEL_ORT[1]) - 18, 24, 27);
    // Dickicht, Hecke, Mauer
    const busch = baum(mischH(tanne, l1, .35), false, true); [...DICKICHT.wald.filter((_, i) => i % 2), ...DICKICHT.hecke.filter((_, i) => i % 3 === 0)].forEach(([x, z], i) => { const q = .84 + rausch(i) * .3; g.drawImage(busch, kx(x) - 15 * q, kz(z) - 17 * q, 30 * q, 34 * q); }); for (const [f, r] of [[RAND, 3.6], ['#cfc3a4', 2.3]] as [string, number][]) for (const [x, z] of DICKICHT.mauer) { g.fillStyle = f; g.beginPath(); g.arc(kx(x), kz(z), r, 0, 7); g.fill(); }
    yield; // Papierfasern, dann der unbemalte Rand mit ausgefranster Farbe
    g.lineWidth = 1; for (let i = 0; i < 420; i++) { const x = rausch(i) * B * M, y = rausch(i + 500) * H * M, w = rausch(i + 900) * 6; g.strokeStyle = i % 2 ? 'rgba(255,250,225,.22)' : 'rgba(110,70,20,.1)'; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(w) * 7, y + Math.sin(w) * 7, x + Math.cos(w + .7) * 13, y + Math.sin(w + .7) * 13); g.stroke(); }
    const kante = (d: number) => { const l: number[][] = [], n = 200; for (let i = 0; i < n; i++) { const t = i / n * 4, s = Math.floor(t), q = t - s, w = d + rausch(i) * 5 + Math.sin(i * .7) * 2, bb = B * M, hh = H * M; l.push([[w + q * (bb - 2 * w), w], [bb - w, w + q * (hh - 2 * w)], [bb - w - q * (bb - 2 * w), hh - w], [w, hh - w - q * (hh - 2 * w)]][s]); } return l; }, pfad = (l: number[][]) => { l.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); };
    g.fillStyle = '#f7e8c2'; for (const [d, a] of [[20, .45], [15, .55], [11, 1]]) { g.globalAlpha = a; g.beginPath(); g.rect(0, 0, B * M, H * M); pfad(kante(d)); g.fill('evenodd'); } g.globalAlpha = 1; g.beginPath(); pfad(kante(11)); g.strokeStyle = 'rgba(122,72,28,.55)'; g.lineWidth = 1.6; g.stroke(); return c;
  }
  /** grund: Gelände ohne Bäume, das beide Vorlagen teilen. Wird weggeworfen, sobald beide fertig sind. */
  const lager = new Map<boolean, HTMLCanvasElement>(), werk = new Map<boolean, Generator<void, HTMLCanvasElement>>(); let fuer = '', grund: HTMLCanvasElement | null = null;
  /** Malt höchstens ms lang weiter und sagt, ob die Vorlage fertig ist. */
  function weiter(oben: boolean, ms: number): boolean { const k = JZ3 + '/' + HOFBREITE + '/' + dorfStufe, bis = performance.now() + ms; if (k !== fuer) { fuer = k; grund = null; lager.clear(); werk.clear(); } if (lager.has(oben)) return true; let w = werk.get(oben); if (!w) werk.set(oben, w = male(oben)); do { const e = w.next(); if (e.done) { lager.set(oben, e.value); werk.delete(oben); if (lager.size > 1) grund = null; return true; } } while (performance.now() < bis); return false; }
  const vorlage = (oben: boolean) => { weiter(oben, 1e9); return lager.get(oben)!; };

  /** Fertig verkleinerte Bilder, damit je Bild nur noch eins zu eins kopiert wird. */
  const klein = new Map<string, HTMLCanvasElement>();
  function stempel(g: G, n: string, x: number, y: number, gr: number, male2?: (q: G) => void): void {
    const f = g.getTransform(), s = Math.hypot(f.a, f.b) || 1, p = Math.max(4, Math.round(gr * s)), k = n + p; let c = klein.get(k);
    if (!c) { const [d, q] = blatt(p, p); if (male2) { q.scale(p / 40, p / 40); q.translate(20, 20); q.lineJoin = q.lineCap = 'round'; male2(q); } else { symZeichne(q, n, p / 2, p / 2, p); if (!symBogen?.naturalWidth) return; } if (klein.size > 90) klein.clear(); klein.set(k, c = d); }
    g.drawImage(c, x - gr / 2, y - gr / 2, gr, gr);
  }
  const doppelt = (q: G, f: string, d = 7) => { q.lineWidth = d; q.strokeStyle = RAND; q.stroke(); q.fillStyle = f; q.fill(); };
  /** Pfeil des Reiters, Spitze nach oben. */
  const pfeil = (f: string, hell: string) => (q: G) => { const w = () => { q.beginPath(); q.moveTo(0, -16); q.lineTo(12.5, 13); q.lineTo(0, 7); q.lineTo(-12.5, 13); q.closePath(); }; w(); doppelt(q, f); q.fillStyle = hell; q.beginPath(); q.moveTo(0, -16); q.lineTo(-12.5, 13); q.lineTo(0, 7); q.fill(); };
  const fahne = (q: G) => { q.beginPath(); q.arc(0, -6, 11.5, 2.5, .64); q.lineTo(0, 17); q.closePath(); doppelt(q, '#e8242f'); q.fillStyle = '#fff6df'; q.beginPath(); q.arc(0, -6, 5, 0, 7); q.fill(); };
  const zipfel = (f: string) => (q: G) => { q.beginPath(); q.moveTo(0, -15); q.lineTo(12, 8); q.quadraticCurveTo(0, 14, -12, 8); q.closePath(); doppelt(q, f); };
  const plus = (o: Ort, z: number): Ort => [o[0], o[1] + z];
  /** Orte als stehende Bilder: Symbol, Ort, Größe in Einheiten, kleinste Größe in Bildpunkten, Name. */
  const orte = (hof: string): [string, number, number, number, number, string][] => [['muehle', ...plus(muehleOrt(), -1.5), 13, 27, 'Windmühle'], ['dorf', DORF_ORT[0], DORF_ORT[1] - 1, 17, 38, 'Dorf'], ['tal', SCHLOSS_ORT[0], SCHLOSS_ORT[2] - 2, 18, 38, 'Schloss'], ['hof', HOFBREITE / 2, 6.6, 15, 36, hof], ['warte', WARTE_ORT[0], WARTE_ORT[1] - 1.5, 14, 32, 'Alte Warte']];

  /** Mitte und Maßstab der großen Karte: nie weiter als das Blatt, nie über den Rand hinaus. */
  const lagern = (o: Kartenblick) => { const m = Math.max(o.mass, o.b / B, o.h / H), u = o.b / 2 / m, v = o.h / 2 / m; return { m, x: klemm(o.x, X0 + u, X0 + B - u), z: klemm(o.z, Z0 + v, Z0 + H - v) }; };
  const schrift = (g: G, t: string, a: number, b: number, gr: number, f = '#fff') => { g.font = `${gr}px Lilita,"Arial Black",sans-serif`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = gr * .3; g.strokeStyle = RAND; g.strokeText(t, a, b); g.fillStyle = f; g.fillText(t, a, b); };
  let fest: { k: string; c: HTMLCanvasElement } | null = null;
  function gross(g: G, o: Kartenblick): void {
    const { m, x, z } = lagern(o), px = (a: number) => (a - x) * m + o.b / 2, pz = (a: number) => (a - z) * m + o.h / 2, f = g.getTransform(), s = Math.hypot(f.a, f.b) || 1, liste = orte(o.hof || 'Dein Hof'), gr = klemm(9.5 + m * 1.7, 12, 19), kl = klemm(9 + m * 3.6, 15, 24), k = [x, z, m, o.b, o.h, s, JZ3, HOFBREITE, dorfStufe, !!symBogen?.naturalWidth].join();
    // Alles, was stillsteht, liegt fertig bereit, solange niemand die Karte schiebt
    if (fest?.k !== k) {
      const [c, q] = blatt(o.b * s, o.h * s), r = klemm(Math.min(o.b, o.h) * .19, 44, 76); q.scale(s, s); q.beginPath(); q.roundRect(0, 0, o.b, o.h, 12); q.clip(); q.imageSmoothingQuality = 'high'; q.drawImage(vorlage(false), px(X0), pz(Z0), B * m, H * m); for (const [n, a, b, e, min] of liste) stempel(q, n, px(a), pz(b), Math.max(e * m, min)); stempel(q, 'rose', o.b - r * .62, o.h - r * .62, r, rose);
      q.beginPath(); q.roundRect(1.5, 1.5, o.b - 3, o.h - 3, 11); q.lineWidth = 8; q.strokeStyle = 'rgba(61,26,18,.2)'; q.stroke(); q.lineWidth = 3; q.strokeStyle = RAND; q.stroke(); fest = { k, c };
    }
    g.drawImage(fest!.c, 0, 0, o.b, o.h); g.save(); g.beginPath(); g.rect(3, 3, o.b - 6, o.h - 6); g.clip(); const da = o.zeichen.map(q => [q, px(q.x), pz(q.z)] as const).filter(([, a, b]) => a > -20 && b > -20 && a < o.b + 20 && b < o.h + 20);
    for (const [q, a, b] of da) if (q.art === 'ich') stempel(g, 'schein', a, b, 58, schein); else if (q.art === 'fund') stempel(g, 'stern', a, b, kl); else if (q.art === 'hufeisen') stempel(g, 'gold', a, b, kl * .92); else if (q.art === 'zu') stempel(g, 'schloss', a, b, kl * .92);
    for (const [n, a, b, e, min, name] of liste) schrift(g, name, px(a), Math.max(pz(b) + Math.max(e * m, min) / 2, n === 'hof' ? pz(17) : 0) + gr * .72, gr); schrift(g, 'Buchenwald', px(WALD_ORT[0]), pz(WALD_ORT[1] + 1), gr, '#e9ffd0'); if (dorfStufe > 9) schrift(g, 'Bahnhof', px(BAHNHOF_ORT[0] + 5), pz(BAHNHOF_ORT[1] - 5.6), gr); schrift(g, 'Flussauen', px(94), pz(-9.4), gr, '#d6f3ff'); schrift(g, 'Turnierwiese', px(-3), pz(TURNIERWIESE.z1 + .4) + gr * .7, gr);
    for (const [q, a, b] of da) { const ich = q.art === 'ich'; if (q.art === 'ziel') stempel(g, 'ziel', a, b - 12, 30, fahne); else if (ich || q.art === 'reiter') { g.save(); g.translate(a, b); g.rotate(1.571 - (q.blick || 0)); stempel(g, q.art, 0, 0, ich ? 28 : 20, ich ? pfeil('#d9202c', '#ff6a5a') : pfeil('#2478c8', '#6cc0f7')); g.restore(); if (q.name) schrift(g, q.name, a, b - 14, 12, ich ? '#ffe9a0' : '#d6f3ff'); } } g.restore();
  }
  const schein = (q: G) => { const v = q.createRadialGradient(0, 0, 4, 0, 0, 20); v.addColorStop(0, 'rgba(255,250,215,.95)'); v.addColorStop(.55, 'rgba(255,246,190,.6)'); v.addColorStop(1, 'rgba(255,240,160,0)'); q.fillStyle = v; q.fillRect(-20, -20, 40, 40); };
  /** Windrose mit acht Strahlen, der nördliche rot. */
  function rose(q: G): void { q.beginPath(); q.arc(0, 1, 10.5, 0, 7); q.lineWidth = 1.1; q.strokeStyle = '#7a4a22'; q.fillStyle = 'rgba(255,246,223,.82)'; q.fill(); q.stroke(); for (const [r, d, a] of [[9.5, 2.4, .785], [15, 3.6, 0]]) for (let i = 0; i < 4; i++) { q.save(); q.translate(0, 1); q.rotate(a + i * Math.PI / 2); for (const v of [-1, 1]) { q.beginPath(); q.moveTo(0, -r); q.lineTo(v * d, -d); q.lineTo(0, 0); q.closePath(); q.fillStyle = v < 0 ? !i && !a ? '#ff6a5a' : '#fff2cf' : !i && !a ? '#c8202c' : '#8a5630'; q.fill(); q.lineWidth = .9; q.strokeStyle = RAND; q.stroke(); } q.restore(); } q.font = '8px Lilita,"Arial Black",sans-serif'; q.textAlign = 'center'; q.lineWidth = 2.4; q.strokeStyle = RAND; q.strokeText('N', 0, -12.4); q.fillStyle = '#fff'; q.fillText('N', 0, -12.4); }

  function ringBild(q: G): void {
    const R = 17.2, um = (r: number, d: number, f: string | CanvasGradient) => { q.beginPath(); q.arc(0, 0, r, 0, 7); q.lineWidth = d; q.strokeStyle = f; q.stroke(); }, v = q.createLinearGradient(-14, -14, 14, 14); for (const [t, f] of [[0, '#fff0a8'], [.3, '#ffc93a'], [.5, '#f0a21e'], [.72, '#c9760f'], [1, '#ffd45c']] as [number, string][]) v.addColorStop(t, f);
    const s = q.createRadialGradient(0, 0, 11.5, 0, 0, 16.2); s.addColorStop(0, 'rgba(61,26,18,0)'); s.addColorStop(1, 'rgba(61,26,18,.42)'); q.fillStyle = s; q.beginPath(); q.arc(0, 0, 16.2, 0, 7); q.fill(); q.fillStyle = 'rgba(255,255,255,.16)'; q.beginPath(); q.arc(0, 0, 15.4, 3.5, 5.4); q.quadraticCurveTo(0, -9.5, -14.4, -5.4); q.fill();
    um(R, 4.6, RAND); um(R, 3, v); um(R + .75, .45, 'rgba(255,255,255,.65)'); um(R - 1.1, .4, 'rgba(110,50,0,.45)'); for (let i = 0; i < 4; i++) { const w = .785 + i * 1.571, x = Math.cos(w) * R, y = Math.sin(w) * R; q.fillStyle = '#8a4a10'; q.beginPath(); q.arc(x, y, .95, 0, 7); q.fill(); q.fillStyle = '#fff3b0'; q.beginPath(); q.arc(x - .15, y - .2, .6, 0, 7); q.fill(); }
  }
  function rund(g: G, o: Kartenblick): void {
    const d = o.b, r = d / 2, i = r * .81, m = o.mass || 2.3, dr = o.blick - Math.PI / 2, c = Math.cos(dr), s = Math.sin(dr), ort = (x: number, z: number): [number, number] => { const u = (x - o.x) * m, v = (z - o.z) * m; return [u * c - v * s, u * s + v * c]; }; g.save(); g.translate(r, r);
    g.save(); g.beginPath(); g.arc(0, 0, i, 0, 7); g.fillStyle = '#f7e8c2'; g.fill(); g.clip(); g.save(); g.rotate(dr); const w = i / m * 1.02, q = m / M, bild = vorlage(true), a0 = Math.max(0, kx(o.x - w)), b0 = Math.max(0, kz(o.z - w)), a1 = Math.min(B * M, kx(o.x + w)), b1 = Math.min(H * M, kz(o.z + w)); if (a1 > a0 && b1 > b0) g.drawImage(bild, a0, b0, a1 - a0, b1 - b0, (a0 - kx(o.x)) * q, (b0 - kz(o.z)) * q, (a1 - a0) * q, (b1 - b0) * q); g.restore();
    // Steht man mitten in einem Ort, wird sein Bild durchscheinend, sonst verdeckt es die Wege darunter
    for (const [n, x, z, e] of orte('')) { const [u, v] = ort(x, z), k = e * m * .95; if (Math.hypot(u, v) > i + k / 2) continue; g.globalAlpha = misch(.4, 1, glatt(.15, .5, Math.hypot(u, v) / k)); stempel(g, n, u, v, k); g.globalAlpha = 1; }
    g.fillStyle = 'rgba(255,255,255,.26)'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, i * .72, -2.05, -1.09); g.fill(); const rand: [number, number, number, string][] = [];
    for (const k of o.zeichen) { const [u, v] = ort(k.x, k.z), e = Math.hypot(u, v); if (k.art === 'ich') continue; if (e > i - 5) { if (k.art === 'fund' || k.art === 'ziel') rand.push([e, u / e, v / e, k.art]); if (e > i + 8 || k.art === 'ziel' || k.art === 'fund') continue; }
      if (k.art === 'fund') stempel(g, 'stern', u, v, 19); else if (k.art === 'hufeisen') stempel(g, 'gold', u, v, 17); else if (k.art === 'zu') stempel(g, 'schloss', u, v, 16); else if (k.art === 'ziel') stempel(g, 'ziel', u, v - 9, 24, fahne); else { g.save(); g.translate(u, v); g.rotate(dr + 1.571 - (k.blick || 0)); stempel(g, 'reiter', 0, 0, 17, pfeil('#2478c8', '#6cc0f7')); g.restore(); } }
    g.restore(); stempel(g, 'ring', 0, 0, d, ringBild); stempel(g, 'ich', 0, 0, r * .46, pfeil('#d9202c', '#ff6a5a'));
    // Am Rand nur die drei nächsten Funde aus verschiedenen Richtungen, sonst wird der Ring zum Igel
    const R = r * .86, schon: number[][] = []; for (const [e, u, v, art] of rand.sort((a, b) => a[0] - b[0])) { if (art === 'fund') { if (schon.length > 2 || schon.some(q => q[0] * u + q[1] * v > .93)) continue; schon.push([u, v]); } g.save(); g.translate(u * R, v * R); g.rotate(Math.atan2(v, u) + 1.571); const k = klemm(20 - (e / m - 20) * .1, 13, 19); stempel(g, 'zip' + art, 0, 0, art === 'fund' ? Math.round(k) : 21, zipfel(art === 'fund' ? '#ffd42e' : '#e8242f')); g.restore(); }
    { const w = dr - 1.571, x = Math.cos(w) * R, y = Math.sin(w) * R; stempel(g, 'nord', x, y, 21, q => { q.beginPath(); q.arc(0, 0, 14, 0, 7); doppelt(q, '#c8202c', 8); q.font = '22px Lilita,"Arial Black",sans-serif'; q.textAlign = 'center'; q.fillStyle = '#fff'; q.fillText('N', 0, 8); }); } g.restore();
  }
  return {
    talKarte(g: G, o: Kartenblick): void { (o.rund ? rund : gross)(g, o); },
    /** Welcher Punkt im Tal liegt auf der großen Karte unter (px, py)? Zum Antippen und Ziehen. */
    kartenPunkt(o: Kartenblick, px: number, py: number): Ort { const { m, x, z } = lagern(o); return [x + (px - o.b / 2) / m, z + (py - o.h / 2) / m]; },
    /** Malt beide Vorlagen im Voraus, höchstens ms je Aufruf. true: alles liegt bereit. */
    kartenVorrat(ms: number): boolean { return weiter(true, ms) && weiter(false, ms); },
  };
})();

// ---------------------------------------------------------------- Gegenden

/** Gegenden, die genauere zuerst. Der Wert ist der Abstand zur Grenze, innen negativ. */
const GEGENDEN: [string, (x: number, z: number) => number][] = (() => {
  const um = (o: Ort | number[], r: number) => (x: number, z: number) => Math.hypot(x - o[0], z - o[1]) - r, an = (id: string, b: number) => { const p = WEGE.find(w => w.id === id)!.p; return (x: number, z: number) => { let d = 99; for (let i = 0; i < p.length - 1; i++) d = Math.min(d, strecke(x, z, ...p[i], ...p[i + 1])); return d - b; }; }, fluss = (x: number, z: number) => Math.abs(z - flussZ(x)) - flussBreit(x);
  return [
    ['', (x, z) => Math.max(-x, x - HOFBREITE, -z, z - 13.4)], ['Dorfplatz', um(DORF_ORT, 6.5)], ['Pfarrgarten', um(GARTEN_ORT, 4)], ['Bahnhof', um(BAHNHOF_ORT, 6)], ['Windmühle', (x, z) => { const o = muehleOrt(); return Math.hypot(x - o[0], z - o[1]) - 5; }], ['Dorf', um(DORF_ORT, 16)], ['Verborgene Lichtung', um(LICHTUNG_ORT, 3.6)], ['Flussinsel', um(INSEL_ORT, 2.6)], ['Alte Warte', um(WARTE_ORT, 11)], ['Schlossbrücke', (x, z) => Math.max(Math.abs(x + 3.3) - 1.6, fluss(x, z) - .4)], ['Dorfbrücke', (x, z) => Math.max(Math.abs(x - 66) - 1.8, fluss(x, z) - .4)], ['Furt', (x, z) => Math.max(Math.abs(x + 10) - 3, fluss(x, z) - .6)],
    ['Turnierwiese', (x, z) => Math.max(TURNIERWIESE.x0 - x, x - TURNIERWIESE.x1 - .5, TURNIERWIESE.z0 - .5 - z, z - TURNIERWIESE.z1)], ['Landstraße', (x, z) => Math.abs(z - STRASSE_Z) - 1.9], ['Schlosshügel', um([SCHLOSS_ORT[0], SCHLOSS_ORT[2]], 9.5)], ['Buchenwald', (x, z) => Math.hypot((x - WALD_ORT[0]) * .85, z - WALD_ORT[1]) - 18], ['Flussauen', (x, z) => Math.max(77 - x, x - 111, Math.abs(z + .5) - 11.5)], ['Uferweg', an('ufer', 2.4)], ['Schlossallee', (x, z) => wegAbstand(x, z) - 1.8], ['Dorfstraße', an('dorf', 2.2)], ['Am Fluss', (x, z) => fluss(x, z) - 3.4], ['Wartenweg', an('warte', 2)],
    ['Nordhang', (_x, z) => z + 42], ['Felder', (_x, z) => 16 - z], ['Wiesen', () => -9],
  ];
})();
let gegendAlt = -1;
/** Name der Gegend. Die letzte Antwort gilt weiter, bis man die Grenze ein gutes Stück hinter sich hat. */
function revierName(x: number, z: number, hof: string): string {
  const d = GEGENDEN.map(([, f]) => f(x, z)), neu = d.findIndex(v => v < 0); if (gegendAlt < 0 || neu !== gegendAlt && (d[gegendAlt] > 1.4 || neu < gegendAlt && d[neu] < -.7)) gegendAlt = neu;
  return GEGENDEN[gegendAlt][0] || (/^Hof /.test(hof) ? hof : 'Hof ' + hof);
}

// ---------------------------------------------------------------- Funkeln über Fundstücken

/** Schein, Strahlen, kreisende Sternchen und die Blase mit dem Symbol. (x, y) ist der Punkt über dem Fund, groesse der Durchmesser der Blase. Unter 24 bleibt nur ein Stern. */
function funkelMalen(g: CanvasRenderingContext2D, x: number, y: number, art: 'fund' | 'hufeisen', groesse: number, zeit: number): void {
  const nah = groesse >= 24, r = groesse / 2, m = nah ? y - r * 1.42 + Math.sin(zeit * 3.2 + x * .02) * r * .1 : y, s = g.createRadialGradient(x, m, r * .3, x, m, r * 2.3); g.save(); g.lineJoin = 'round';
  s.addColorStop(0, 'rgba(255,240,150,.85)'); s.addColorStop(.45, 'rgba(255,214,70,.38)'); s.addColorStop(1, 'rgba(255,200,40,0)'); g.fillStyle = s; g.beginPath(); g.arc(x, m, r * 2.3, 0, 7); g.fill();
  g.fillStyle = 'rgba(255,248,190,.5)'; g.beginPath(); for (let i = 0; i < 8; i++) { const w = zeit * .5 + i * .7854, l = r * (i % 2 ? 1.75 : 2.15); g.moveTo(x + Math.cos(w - .13) * r * .7, m + Math.sin(w - .13) * r * .7); g.lineTo(x + Math.cos(w) * l, m + Math.sin(w) * l); g.lineTo(x + Math.cos(w + .13) * r * .7, m + Math.sin(w + .13) * r * .7); } g.fill();
  const stern = (a: number, b: number, q: number, dreh: number) => { g.beginPath(); for (let i = 0; i < 8; i++) { const w = dreh + i * .7854, l = i % 2 ? q * .36 : q; g.lineTo(a + Math.cos(w) * l, b + Math.sin(w) * l); } g.closePath(); g.lineWidth = Math.max(2, q * .55); g.strokeStyle = '#3d1a12'; g.stroke(); g.fillStyle = '#fff7b8'; g.fill(); };
  if (nah) { const p = () => { g.beginPath(); g.arc(x, m, r, 1.92, 1.22 + Math.PI * 2); g.lineTo(x, m + r * 1.4); g.closePath(); }; p(); g.lineWidth = r * .26; g.strokeStyle = '#3d1a12'; g.stroke(); p(); g.fillStyle = '#ffd23a'; g.fill(); g.beginPath(); g.arc(x, m, r * .84, 0, 7); g.fillStyle = '#fff6d2'; g.fill(); symZeichne(g, art === 'fund' ? 'truhe' : 'gold', x, m, r * 1.62); } else symZeichne(g, art === 'fund' ? 'stern' : 'gold', x, m, groesse * 1.25);
  for (let i = 0; i < (nah ? 4 : 2); i++) { const w = zeit * 1.5 + i * (nah ? 1.571 : 3.142), a = x + Math.cos(w) * r * 1.38, b = m + Math.sin(w) * r * 1.12; stern(a, b, r * (.2 + .1 * Math.sin(zeit * 5 + i * 1.9)) + (nah ? 1 : 2), zeit * 2 + i); } g.restore();
}
