// Rund um die Turnierwiese: Torbogen am Einritt, Richterturm, kleine Tribüne, Anbindebalken, Fahnen und Laternen.
// Alles Feste steht nördlich und östlich des Zauns. Nach Süden und Westen reiten die Geländeparcours hinaus, dort stecken nur Fähnchen.

const RICHTERTURM: Ort = [15.9, 20.9], TRIBUENE: Ort = [16.1, 29.2], ANBINDE: Ort = [16.2, 18.5];
/** Masten in der Hecke: x, z, Fahne oder Laterne. */
const WIESENMASTEN: [number, number, 'f' | 'l'][] = [[-19.7, 17.3, 'f'], [-16.2, 17.3, 'l'], [-12.6, 17.3, 'f'], [-9, 17.3, 'l'], [-5.4, 17.3, 'f'], [4.6, 17.3, 'f'], [7.6, 17.3, 'l'], [11, 17.3, 'f'], [14.6, 17.3, 'l'], [14.7, 24.4, 'f'], [14.7, 33.8, 'l'], [14.7, 36.8, 'f']];
const turnierKloetze = (): Klotz[] => [{ x: RICHTERTURM[0], z: RICHTERTURM[1], r: .9, b: 1.25, t: 1.25, dreh: 0 }, { x: RICHTERTURM[0] + .95, z: RICHTERTURM[1], r: .5, b: .7, t: .5, dreh: 0 }, { x: TRIBUENE[0], z: TRIBUENE[1], r: 3, b: 2.3, t: 5.9, dreh: 0 }, { x: ANBINDE[0], z: ANBINDE[1], r: 1, b: 2, t: .16, dreh: 0 }, { x: ANBINDE[0] + 1.5, z: ANBINDE[1], r: .4, b: .8, t: .42, dreh: 0 }, ...[-1, 1].map(k => ({ x: EINRITT.x + k * (EINRITT.b / 2 + .1), z: EINRITT.z, r: .15 }))];
/** Kies vor Turm und Tribüne, Wege dorthin. */
const TURNIERWEGE: Ort[][] = [[[16.6, STRASSE_Z], [16.4, 17.4], [16.1, 19.4]], [[15.1, 26.4], [15.0, 29.2], [15.1, 32]]];

/** Kette bunter Wimpel zwischen zwei Punkten, in der Mitte hängt sie durch. */
function wimpelkette(f: Form, a: V3, b: V3, durch: number, n: number): void {
  if (!FEIN) n = Math.round(n * .6); const p = (t: number): V3 => [misch(a[0], b[0], t), misch(a[1], b[1], t) - Math.sin(t * Math.PI) * durch, misch(a[2], b[2], t)]; f.rohr('glatt', '#f2ead6', Array.from({ length: 7 }, (_, i) => p(i / 6)), .007, 3);
  for (let i = 0; i < n; i++) { const t = (i + .2) / n, u = (i + .8) / n, c = p(t), d = p(u), m: V3 = [(c[0] + d[0]) / 2, (c[1] + d[1]) / 2 - .17, (c[2] + d[2]) / 2], fa = ['#d8364a', '#f0c93a', '#3f7fc0', '#ffffff', '#4f9a4a'][i % 5]; f.dreieck('glatt', fa, c, d, m); f.dreieck('glatt', fa, d, c, m); }
}
/** Weißer Turm mit Pyramidendach. Vorn ist Westen, dort liegt die Wiese. */
function richterturmForm(f: Form): void {
  const [x, z] = RICHTERTURM, y0 = hoehe(x, z), R = '#b8323f', y1 = 1.24; f.in(x, y0, z, 0, () => {
    for (const a of [-1, 1]) for (const b of [-1, 1]) { f.latte('glatt', LACK, [a * .56, -.12, b * .56], [a * .49, y1, b * .49], .085); f.block('stein', '#a59a86', a * .56, -.12, b * .56, .2, .17, .2); f.kasten('glatt', LACK, a * .5 - .035, y1, b * .5 - .035, .07, .98, .07, 0, 'nswo'); }
    for (const b of [-1, 1]) for (const [u, v] of [[-1, 1], [1, -1]]) f.latte('glatt', R, [u * .53, .22, b * .535], [v * .5, y1 - .1, b * .505], .045, .03);
    f.kasten('brett', '#b98f5e', -.64, y1 - .06, -.64, 1.28, .07, 1.28, .1); f.kasten('glatt', R, -.66, y1 - .1, -.66, 1.32, .05, 1.32, 0, 'nswoU');
    // Brüstung aus Brettern, nach Osten offen für die Treppe
    const br = (ax: number, az: number, w: number, t: number) => { f.kasten('brett', LACK, ax, y1 + .02, az, w, .36, t, .12); f.kasten('glatt', R, ax - .02, y1 + .38, az - .02, w + .04, .045, t + .04, 0); }; br(-.53, -.53, .035, 1.06); br(-.5, -.53, 1.02, .035); br(-.5, .495, 1.02, .035); wappen(f, -.555, y1 + .2, 0, .27); f.kasten('brett', '#a57c4e', -.46, y1 + .3, -.4, .26, .03, .8); f.kasten('glatt', '#fffdf4', -.42, y1 + .332, -.12, .14, .006, .2, 0); f.kasten('glatt', '#fffdf4', -.4, y1 + .332, .16, .14, .006, .18, 0);
    f.in(0, y1 + .96, 0, Math.PI / 4, () => { f.dreh('schiefer', '#a8323c', 0, 0, 0, [[1.06, 0], [.5, .38], [0, .78]], 4); f.dreh('glatt', LACK, 0, -.05, 0, [[1.07, 0], [1.07, .06]], 4); f.dreh('glatt', '#d8c6a2', 0, -.03, 0, [[0, 0], [1.04, .005]], 4); }); flagge(f, 0, y1 + 1.7, 0, .72, WAPPEN_F, .5);
    // Glocke für den Start, Uhr über der Wiese
    f.latte('metall', '#3a3d42', [-.5, y1 + .86, .42], [-.8, y1 + .86, .42], .025); f.dreh('metall', '#e0b04a', -.74, y1 + .62, .42, [[.1, 0], [.085, .03], [.055, .13], [.03, .17], [0, .18]], 9); f.kugel('metall', '#7a5a2a', -.74, y1 + .61, .42, .02, .02, 5);
    for (let i = 0; i < 6; i++) f.kasten('brett', '#b98f5e', .62 + (5 - i) * .13, .06 + i * .2, -.22, .17, .035, .44, 0); for (const s of [-.24, .24]) { f.latte('glatt', LACK, [1.4, -.02, s], [.6, y1, s], .06, .035); f.latte('glatt', LACK, [1.4, .42, s], [.56, y1 + .44, s], .035); f.latte('glatt', LACK, [1.4, 0, s], [1.4, .42, s], .035); } laternchen(f, .5, y1 + .7, -.5, 1.1);
  });
}
/** Drei Bankreihen unter gestreiftem Sonnendach. */
function tribueneForm(f: Form): void {
  const [x, z] = TRIBUENE, y0 = hoehe(x, z), L = 2.8, R = '#b8323f'; f.in(x, y0, z, 0, () => {
    for (let i = 0; i < 3; i++) { const u = -.72 + i * .62, h = .26 + i * .25; for (const [a, b] of [[-L, -.32], [.32, L]]) { f.kasten('brett', '#b98f5e', u - .02, h, a, .34, .045, b - a, 0); f.kasten('brett', LACK, u + .3, h - .22, a, .03, .2 + .03, b - a, .15, 'wo'); f.kasten('brett', '#9a7650', u - .3, h - .25, a, .3, .035, b - a, 0, 'wO'); for (const v of [a + .1, (a + b) / 2, b - .1]) f.kasten('balken', '#8a6a48', u + .06, -.12, v - .035, .09, h + .12, .07, .2, 'nsw'); } if (i) f.kasten('brett', '#a5835c', u - .3, h - .25, -.32, .62, .04, .64, 0); f.kasten('brett', '#a5835c', u - .56, h - .37, -.3, .28, .04, .6, 0); }
    for (const b of [-L, L]) { brettseite(f, b, LACK, R); f.latte('glatt', LACK, [-1.0, .62, b], [.95, 1.18, b], .05); f.latte('glatt', LACK, [-1.0, -.1, b], [-1.0, .64, b], .06); }
    f.kasten('brett', LACK, .98, -.1, -L, .035, 1.36, L * 2, .2, 'wo'); f.kasten('glatt', R, .96, 1.25, -L - .02, .075, .05, L * 2 + .04, 0);
    // Dach
    const n = 14, yv = 2.0, yh = 2.42, xv = -1.25, xh = 1.1; for (const b of [-L, 0, L]) { f.latte('glatt', LACK, [-.98, -.1, b], [-.98, yv + .02, b], .065); f.latte('glatt', LACK, [1.0, -.1, b], [1.0, yh - .04, b], .065); } for (let i = 0; i < n; i++) { const a = -L - .15 + (L * 2 + .3) * i / n, b = a + (L * 2 + .3) / n, fa = i % 2 ? '#f8f3e6' : R, m = (a + b) / 2, sy = (yv + yh) / 2 - .05; f.viereck('stoff', fa, [xv, yv, b], [0, sy, b], [0, sy, a], [xv, yv, a]); f.viereck('stoff', fa, [0, sy, b], [xh, yh, b], [xh, yh, a], [0, sy, a]); f.viereck('stoff', ton(fa, -.2), [xv, yv - .012, a], [0, sy - .012, a], [0, sy - .012, b], [xv, yv - .012, b]); f.viereck('stoff', ton(fa, -.2), [0, sy - .012, a], [xh, yh - .012, a], [xh, yh - .012, b], [0, sy - .012, b]); for (const [q, o] of [[xv, yv], [xh, yh]]) { f.dreieck('stoff', fa, [q, o, a], [q, o - .2, m], [q, o, b]); f.dreieck('stoff', fa, [q, o, b], [q, o - .2, m], [q, o, a]); } }
    for (const b of [-L - .1, L + .1]) flagge(f, xh - .05, yh - .02, b, .62, b < 0 ? '#e0b84a' : '#3f7fc0', .42);
    // Kissen, Decke und Korb liegen schon da
    for (let i = 0; i < 11; i++) { const r = i % 3, v = (i % 2 ? 1 : -1) * (.55 + rausch(i * 3) * 2.0); f.in(-.58 + r * .62, .31 + r * .25, v, rausch(i) - .5, () => f.kasten('stoff', ['#3f7fc0', '#e0b84a', '#c8505f', '#5f9a5a'][i % 4], -.12, 0, -.13, .24, .05, .26, 0, 'nswoO')); } f.dreh('stroh', '#b98a4a', -.52, .305, 2.35, [[.09, 0], [.12, .12], [.11, .13], [0, .11]], 9); f.rohr('stroh', '#a57a3c', [[-.52, .42, 2.24], [-.52, .54, 2.35], [-.52, .42, 2.46]], .012, 5);
    laternchen(f, -.98, yv - .3, -L + .16, 1.1); laternchen(f, -.98, yv - .3, L - .16, 1.1);
  });
}
/** Schräge Seitenwange der Tribüne. */
function brettseite(f: Form, z: number, farbe: string, rand: string): void { const p: V3[] = [[-1.0, -.1, z], [1.0, -.1, z], [1.0, 1.0, z], [-1.0, .34, z]]; f.viereck('brett', farbe, p[0], p[1], p[2], p[3]); f.viereck('brett', farbe, p[1], p[0], p[3], p[2]); f.latte('glatt', rand, p[3], p[2], .05, .06); }
/** Anbindebalken mit Halfterringen, Tränke und Heusack. */
function anbindeForm(f: Form): void {
  const [x, z] = ANBINDE, y0 = hoehe(x, z); f.in(x, y0, z, 0, () => { for (const a of [-.95, 0, .95]) { f.stab('rinde', '#8a6a4c', [a, -.15, 0], [a, .66, 0], .055, 7); f.dreh('glatt', '#d8b98a', a, .66, 0, [[.055, 0], [0, .012]], 7); } f.rohr('rinde', '#9a7a58', [[-1.1, .55, 0], [0, .56, .01], [1.1, .55, 0]], [.05, .047, .042], 8); for (const a of [-.62, -.3, .34, .66]) { for (let i = 0; i < 6; i++) { const w = i * 1.047, v = w + 1.047; f.latte('metall', '#8f9296', [a, .47 + Math.sin(w) * .035, -.052 + Math.cos(w) * .035], [a, .47 + Math.sin(v) * .035, -.052 + Math.cos(v) * .035], .011); } }
    f.rohr('stoff', '#3f7fc0', [[-.3, .44, -.05], [-.29, .2, -.09], [-.24, .02, -.14], [-.1, .012, -.2]], .011, 4); f.kasten('brett', '#8a6a48', 1.12, -.05, -.2, .78, .3, .4, .2, 'nswo'); for (const v of [.02, .2]) f.kasten('metall', '#6d7276', 1.11, v, -.21, .8, .02, .42, 0, 'nswo'); f.kasten('wasser', '#ffffff', 1.15, .2, -.17, .72, .01, .34, 0, 'O'); f.kasten('glatt', '#6d543c', 1.1, .245, -.22, .82, .02, .05, 0); f.kasten('glatt', '#6d543c', 1.1, .245, .17, .82, .02, .05, 0); f.kugel('stroh', '#b7b45a', -.95, .36, -.13, .12, .17, 8, .1); f.stab('stoff', '#c9a86a', [-.95, .52, -.12], [-.95, .62, -.05], .01, 4); eimer(f, .15, .22, '#3f7fc0', 1.4); });
}
/** Bogen über dem Einritt. */
function einrittForm(f: Form): void {
  const W = EINRITT.b / 2 + .1, y0 = hoehe(EINRITT.x, EINRITT.z), n = FEIN ? 10 : 6; f.in(EINRITT.x, y0, EINRITT.z, 0, () => { for (const k of [-1, 1]) { f.kasten('stein', '#cfc6b2', k * W - .15, -.1, -.15, .3, .42, .3, .2); f.kasten('glatt', LACK, k * W - .055, .3, -.055, .11, 1.95, .11, .1); f.kasten('glatt', '#b8323f', k * W - .075, 2.22, -.075, .15, .06, .15, 0); f.dreh('glatt', GOLD_F, k * W, 2.28, 0, [[.05, 0], [.06, .05], [0, .13]], 7); f.in(k * W, .32, .16, 0, () => laubwand(f, .26, .5, 1.5)); f.in(k * W, .32, -.16, Math.PI, () => laubwand(f, .26, .5, 1.5)); f.latte('glatt', LACK, [k * W, 1.75, 0], [k * (W - .34), 2.1, 0], .05); laternchen(f, k * (W + .0), 1.36, -.13, 1.25); }
    for (let i = 0; i < n; i++) { const p = (t: number): V3 => [misch(-W, W, t), 2.44 + Math.sin(t * Math.PI) * .3, 0]; f.latte('glatt', LACK, p(i / n), p((i + 1) / n), .06, .08); if (i % 2 === 0) f.latte('glatt', LACK, [p((i + .5) / n)[0], 2.3, 0], p((i + .5) / n), .03); } f.kasten('glatt', LACK, -W, 2.08, -.03, W * 2, .05, .06, 0); });
}
/** Schrift über dem Einritt, von der Straße und von der Wiese aus zu lesen. */
function einrittSchrift(): THREE.Object3D {
  const m = schildStoff('turnierwiese', 512, 80, g => { g.fillStyle = WAPPEN_F; g.fillRect(0, 0, 512, 80); g.strokeStyle = GOLD_F; g.lineWidth = 5; g.strokeRect(6, 6, 500, 68); g.fillStyle = '#fbeecb'; g.font = '700 46px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Turnierwiese', 256, 43); g.strokeStyle = GOLD_F; g.lineWidth = 7; for (const x of [62, 450]) { g.beginPath(); g.arc(x, 38, 13, 2.4, 7); g.stroke(); } }), g = new THREE.Group(); g.add(schildNetz(m, 0, 2.13, 2.1, .33, .07, [0, 0, 1, 1])); g.position.set(EINRITT.x, hoehe(EINRITT.x, EINRITT.z), EINRITT.z); g.rotation.y = Math.PI / 2; return g;
}
const richterSchrift = (): THREE.Object3D => { const m = schildStoff('richter', 256, 64, g => { g.fillStyle = '#fffaf0'; g.fillRect(0, 0, 256, 64); g.strokeStyle = '#b8323f'; g.lineWidth = 6; g.strokeRect(4, 4, 248, 56); g.fillStyle = '#5a1a2a'; g.font = '700 34px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Richter', 128, 35); }), n = schildNetz(m, 0, .86, .92, .23, .02, [0, 0, 1, 1]); n.position.set(RICHTERTURM[0] - .57, hoehe(...RICHTERTURM), RICHTERTURM[1]); return n; };
/** Fahnen und Laternen in der Hecke. */
function mastForm(f: Form, x: number, z: number, art: 'f' | 'l', i: number): void { const y = hoehe(x, z); if (art === 'f') { f.dreh('glatt', LACK, x, y - .1, z, [[.045, 0], [.032, 2.7], [0, 2.7]], 7); flagge(f, x, y + 2.05, z, .75, ['#b8323f', '#3f7fc0', '#e0b84a', '#4f9a4a', WAPPEN_F][i % 5], .62); } else { f.dreh('metall', '#2a2c31', x, y - .1, z, [[.07, 0], [.07, .2], [.035, .28], [.028, 1.5], [.05, 1.52], [0, 1.53]], 8); laternchen(f, x, y + 1.42, z, 1.7); } }
/** Fähnchen an den offenen Seiten, dünn genug zum Vorbeireiten. */
function randForm(f: Form): void { const T = TURNIERWIESE; for (let x = T.x0; x < T.x1 - 2; x += 5.6) wimpel(f, x, T.z1, hoehe(x, T.z1) - .1, .62, x === T.x0, .18); for (let z = T.z1 - 4.8; z > T.z0 + 2; z -= 4.8) wimpel(f, T.x0, z, hoehe(T.x0, z) - .1, .62, true, .18); }
/** Alles für die Liste der Landmarken. */
function turnierMarken(): Landmarke[] {
  const l: Landmarke[] = [{ x: RICHTERTURM[0], z: RICHTERTURM[1], weit: 120, bau: f => { richterturmForm(f); const y = hoehe(...RICHTERTURM); wimpelkette(f, [RICHTERTURM[0] - .72, y + 2.12, RICHTERTURM[1] + .72], [TRIBUENE[0] - 1.2, y + 2.0, TRIBUENE[1] - 2.9], .3, 16); }, dazu: richterSchrift }, { x: TRIBUENE[0], z: TRIBUENE[1], weit: 120, bau: tribueneForm }, { x: ANBINDE[0], z: ANBINDE[1], weit: 46, bau: anbindeForm }, { x: EINRITT.x, z: EINRITT.z, weit: 80, bau: einrittForm, dazu: einrittSchrift }, { x: -3, z: 32, weit: 46, bau: randForm }];
  for (let i = 0; i < WIESENMASTEN.length; i += 3) { const q = WIESENMASTEN.slice(i, i + 3); l.push({ x: q[1][0], z: q[1][1], weit: 80, bau: f => q.forEach(([x, z, a], k) => mastForm(f, x, z, a, i + k)) }); } return l;
}
