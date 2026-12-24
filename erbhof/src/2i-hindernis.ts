// Was beim Reiten zählt: Brücken und Steg, Wassertiefe, Untergrund für den Hufschlag und feste Körper im Tal.

/** Eine Brücke läuft von Süd nach Nord. b und l sind die halbe Breite und Länge, y die Höhe der Fahrbahn an der Stelle v von -1 bis 1. */
interface Bruecke { id: 'schloss' | 'dorf' | 'steg'; x: number; z: number; b: number; l: number; art: Bodenart; y(v: number): number }
const BRUECKEN: Bruecke[] = [
  { id: 'schloss', x: -3.25, z: flussZ(-3.25), b: .62, l: 2.3, art: 'pflaster', y: v => .06 + (1 - v * v) * .34 },
  { id: 'dorf', x: 66, z: flussZ(66), b: 1.2, l: 3.7, art: 'pflaster', y: v => .06 + (1 - v * v) * .52 },
  { id: 'steg', x: -53, z: flussZ(-53), b: .5, l: 2.95, art: 'holz', y: () => .13 },
];
/** Die Schlossbrücke trägt erst, wenn die Allee fertig ist. landschaft() setzt den Wert mit jedem Umbau. */
let schlossbrueckeHeil = false;
const brueckeBei = (x: number, z: number): Bruecke | null => { for (const b of BRUECKEN) if (Math.abs(x - b.x) < b.b && Math.abs(z - b.z) < b.l && (b.id !== 'schloss' || schlossbrueckeHeil)) return b; return null; };
/** Höhe, auf der Hufe stehen: der Boden oder die Fahrbahn einer Brücke. */
function reitHoehe(x: number, z: number): number { const b = brueckeBei(x, z), h = hoehe(x, z); return b ? Math.max(h, b.y((z - b.z) / b.l)) : h; }
/** Wassertiefe über dem Boden, 0 an Land und auf Brücken. Gräben sind trocken. */
function flussTiefe(x: number, z: number): number { return Math.abs(z - flussZ(x)) > flussBreit(x) + .3 || brueckeBei(x, z) ? 0 : Math.max(0, FLUSS_Y - hoehe(x, z)); }
/** Liest eine gemalte Bodenkarte: Kies, Erde, Pflaster oder Laub, Spuren. */
function planWert(p: Bodenplan | null, x: number, z: number, k: number): number { if (!p) return 0; const b = p.bild.image as { data: Uint8Array; width: number; height: number }, i = Math.floor(((x - p.ort.x) / p.ort.z + .5) * b.width), j = Math.floor(((z - p.ort.y) / p.ort.w + .5) * b.height); return i < 0 || j < 0 || i >= b.width || j >= b.height ? 0 : b.data[(j * b.width + i) * 4 + k] / 255; }
/** Untergrund für Hufklang und Tempo. Liest dieselben Karten, aus denen der Boden gezeichnet wird. */
function bodenArt(x: number, z: number): Bodenart {
  const b = brueckeBei(x, z); if (b) return b.art; if (flussTiefe(x, z) > .02) return 'wasser'; if (dorfAbstand(x, z) < 9) return 'pflaster';
  if (planWert(BODEN.hof, x, z, 2) > .5) return 'pflaster'; if (Math.max(planWert(BODEN.hof, x, z, 0), planWert(BODEN.tal, x, z, 0)) > .5) return 'kies'; const laub = ortAbstand(WALD_ORT, x, z) < 19.5; if (Math.max(planWert(BODEN.hof, x, z, 1), planWert(BODEN.tal, x, z, 1)) > .55) return laub ? 'laub' : 'erde'; return laub || planWert(BODEN.tal, x, z, 2) > .6 ? 'laub' : 'gras';
}
/** Turm der Alten Warte. Er steht im Mauerring, dem Tor gegenüber. */
const WARTE_TURM: Ort = [WARTE_ORT[0] + 1.5, WARTE_ORT[1] + 1.75];
/** Kästen in einem gedrehten Raum um (x, z): je Kasten [Mitte x, Mitte z, Breite, Tiefe]. */
const gedreht = (x: number, z: number, dreh: number, l: [number, number, number, number][]): Klotz[] => { const c = Math.cos(dreh), s = Math.sin(dreh); return l.map(([a, b, w, t]) => ({ x: x + a * c + b * s, z: z - a * s + b * c, r: Math.hypot(w, t) / 2, b: w, t, dreh })); };
const SCHLOSS_KAESTEN: [number, number, number, number][] = [[0, -.05, 9.8, 2.1], [-3.8, 1.75, 1.3, 2.4], [3.8, 1.75, 1.3, 2.4], [0, 3.78, 9.6, .3], [-4.62, 3.3, .2, 1], [4.62, 3.3, .2, 1]];
/** Feste Körper der Landschaft. Die Hindernisse zum Springen behandelt die Reitsteuerung selbst, Hofgebäude und Dorf kommen von dort. */
function landKloetze(s: Spielstand): Klotz[] {
  const l: Klotz[] = []; for (const p of bestandAlle(s)) { const r = WUCHS[p.art].klotz * p.g; if (p.art === 'hecke') l.push({ x: p.x, z: p.z, r: 1.15 * p.g, b: 2.2 * p.g, t: .5, dreh: p.dreh }); else if (r > .05) l.push({ x: p.x, z: p.z, r }); }
  for (const [x, z, r] of [...DICKICHT.hecke, ...DICKICHT.mauer]) l.push({ x, z, r: r * .9 });
  l.push(...gedreht(SCHLOSS_ORT[0], SCHLOSS_ORT[2], .16, SCHLOSS_KAESTEN), { x: MUEHLE[0], z: MUEHLE[1], r: 1.35 }, { x: WARTE_TURM[0], z: WARTE_TURM[1], r: 1.2 });
  for (const [x, z, d] of fernHoefe()) l.push(...gedreht(x, z, d, [[0, 0, 2.7, 1.7], [2.75, .1, 1.8, 3.1]]));
  for (const b of BRUECKEN) if (b.id !== 'schloss' || s.stufe > 3 || s.projekte.includes('allee')) for (const k of [-1, 1]) l.push({ x: b.x + k * b.b, z: b.z, r: b.l, b: .1, t: b.l * 2, dreh: 0 });
  for (const z of zaunListe()) l.push({ x: z.x, z: z.z, r: z.l / 2, b: z.l, t: .12, dreh: z.dreh }); for (const w of WEGWEISER) l.push({ x: w.x, z: w.z, r: .12 }); for (const o of SEHENSWERT) l.push({ x: o.x, z: o.z, r: o.r });
  return l;
}
/** Wegweiser an den Abzweigen: Standort und wohin die Bretter zeigen. */
const WEGWEISER: { x: number; z: number; bretter: [string, number][] }[] = [
  { x: 57.6, z: 13.1, bretter: [['Dorf', 1.1], ['Erbhof', 3.14]] }, { x: -9.4, z: 13.0, bretter: [['Schloss', 1.55], ['Buchenwald', 2.0], ['Erbhof', 0]] }, { x: -54.5, z: 13.0, bretter: [['Steg', 1.6], ['Erbhof', 0]] },
  { x: 25.6, z: 16.3, bretter: [['Alte Warte', -1.5], ['Erbhof', 2.9]] }, { x: 67.7, z: 1.2, bretter: [['Auen', -.5], ['Dorf', 1.571], ['Erbhof', -2.1]] }, { x: 64.5, z: -9.2, bretter: [['Schloss', 2.95], ['Dorf', 1.571]] }, { x: 67.7, z: -9.4, bretter: [['Schilfpfad', -.1]] },
  { x: -8.6, z: -9.0, bretter: [['Schloss', 1.2], ['Buchenwald', 2.7]] }, { x: -37.4, z: -25.6, bretter: [['Waldrunde', 2.7], ['Schloss', -.5]] }, { x: 112.4, z: 12.9, bretter: [['Auen', 2.3], ['Dorf', 3.14]] },
];
interface Zaun3 { x: number; z: number; l: number; dreh: number }
let zaunCache: Zaun3[] | null = null;
/** Weidezäune in kurzen Stücken entlang der Wege, immer nur auf einer Seite und mit Lücken. */
function zaunListe(): Zaun3[] {
  if (zaunCache) return zaunCache; const l: Zaun3[] = zaunCache = [], frei = (x: number, z: number) => hofAbstand(x, z) > 8 && dorfAbstand(x, z) > 19 && ortAbstand(WALD_ORT, x, z) > 22 && neuWegAbstand(x, z) > 1 && Math.abs(z - STRASSE_Z) > 1.3 && wegAbstand(x, z) > 2.5 && Math.abs(z - flussZ(x)) > flussBreit(x) + 1.4 && ortAbstand(WARTE_ORT, x, z) > 9 && istFrei(x, z, .5) && !WEGWEISER.some(w => Math.hypot(w.x - x, w.z - z) < 1.6) && Math.abs(hoehe(x + .8, z) - hoehe(x - .8, z)) < .9;
  const lauf = (p: Ort[], ab: number, von: number, bis: number) => { let s = 0; for (let i = 0; i < p.length - 1; i++) { const [ax, az] = p[i], [bx, bz] = p[i + 1], L = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / L, nz = (bx - ax) / L; for (let k = Math.max(0, Math.ceil((von - s) / 1.6)); (k + 1) * 1.6 < L && s + (k + 1) * 1.6 < bis; k++) { const t = (k + .5) * 1.6 / L, x = misch(ax, bx, t) + nx * ab, z = misch(az, bz, t) + nz * ab; if (frei(x, z)) l.push({ x, z, l: 1.6, dreh: Math.atan2(-(bz - az), bx - ax) }); } s += L; } };
  const weg = (id: string) => WEGE.find(w => w.id === id)!.p; lauf(weg('strasse'), -1.55, 27, 46); lauf(weg('strasse'), 1.6, 58, 66); lauf(weg('strasse'), 1.55, 118, 131); lauf(weg('strasse'), -1.6, 146, 160); lauf(weg('strasse'), 1.6, 172, 186); lauf(weg('furt'), 1.35, 1.5, 9); lauf(weg('dorf'), -1.7, 2, 11); lauf(weg('auen'), -1.5, 3, 15); lauf(weg('ufer'), 1.5, 22, 33); lauf(weg('warte'), 1.45, 3, 12); lauf(weg('steg'), -1.4, 2, 11); return l;
}

// ---------------------------------------------------------------- Bilder der Hindernisse und Orte

const STAMM_ART: Record<string, [string, Muster]> = { stamm1: ['#e2ddd0', 'rinde'], stamm2: ['#6a5442', 'rinde'], stamm3: ['#969b8e', 'glatt'], stamm4: ['#6b4a36', 'rinde'], stamm5: ['#b5aa98', 'balken'], lichtung: ['#5a4838', 'rinde'] };
/** Bild eines Hindernisses im eigenen Raum: x zeigt in Reitrichtung, z quer dazu, y = 0 liegt in der Mitte am Boden. */
function huerdeForm(f: Form, h: Huerde): void {
  const c = Math.cos(h.dreh), s = Math.sin(h.dreh), y0 = hoehe(h.x, h.z), hoch = (u: number, v: number) => hoehe(h.x + u * c + v * s, h.z - u * s + v * c) - y0, B = h.b / 2;
  f.in(h.x, y0, h.z, h.dreh, () => {
    if (h.art === 'stamm') {
      const [fa, mu] = STAMM_ART[h.id], r = h.h * .52, l = B + .35, p = (v: number): V3 => [Math.sin(v * 1.4 + h.x) * .04, hoch(0, v) + r * .92, v]; f.rohr(mu, fa, [p(-l), p(-l * .4), p(l * .3), p(l)], [r * 1.08, r, r * .96, r * .86], 11);
      for (const [v, k] of [[-l, -1], [l, 1]]) f.in(...p(v), 0, () => { const q = r * (k < 0 ? 1.08 : .86); f.dreh('glatt', '#d8b98a', 0, 0, 0, [[q * .98, 0], [q * .62, .012], [0, .016]], 11); f.dreh('glatt', '#b08a5c', 0, .004, 0, [[q * .55, .012], [q * .5, .016]], 11); }, 1, [k * Math.PI / 2, 0, 0]);
      for (let i = 0; i < 5; i++) { const v = -l * .8 + i * l * .4, a = .5 + rausch(i + h.x) * 2.1, e = p(v), L = r * (1.5 + rausch(i + 3) * 1.4); f.stab(mu, ton(fa, -.12), [e[0] + Math.cos(a) * r * .7, e[1] + Math.sin(a) * r * .7, v], [e[0] + Math.cos(a) * L, e[1] + Math.sin(a) * L * .8, v + .1], r * .2, 5); }
      if (h.id !== 'stamm5') for (let i = 0; i < 12; i++) { const v = (rausch(i * 3 + h.z) * 2 - 1) * l * .92, a = 1.0 + rausch(i + 7) * 1.2, e = p(v); f.kugel('laub', i % 3 ? '#6f9440' : '#86a850', e[0] + Math.cos(a) * r * .86, e[1] + Math.sin(a) * r * .86, v, .11 + rausch(i) * .08, .035, 7); }
      if (h.id === 'stamm1') for (let i = 0; i < 12; i++) { const v = -l + (i + .5) * l / 6, a = rausch(i) * 3.1, e = p(v); f.kasten('glatt', '#3a332c', e[0] + Math.cos(a) * r - .04, e[1] + Math.sin(a) * r - .04, v, .08, .08, .022 + rausch(i + 4) * .03, 0); }
      // Windwurf und Eiche liegen noch an ihrer Wurzelscheibe
      if (h.id === 'stamm2' || h.id === 'lichtung') { const e = p(l + .1); f.kugel('putz', '#5b4030', e[0], e[1] + .12, e[2] + .12, r * 2.4, r * 2.6, 10, .16); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, q = r * (2.4 + rausch(i) * 1.6); f.rohr('rinde', '#4e3a2b', [[e[0], e[1], e[2]], [e[0] + Math.cos(a) * r * 1.6, e[1] + .12 + Math.sin(a) * r * 1.6, e[2] + .16], [e[0] + Math.cos(a) * q, e[1] + .12 + Math.sin(a) * q, e[2] + .1 + rausch(i + 5) * .4]], [r * .4, r * .26, r * .07], 5); } }
    } else if (h.art === 'balken') {
      for (const k of [-1, 1]) { f.block('stein', '#a59a86', 0, hoch(0, k * (B + .24)) - .3, k * (B + .24), .56, 2.1 + (k > 0 ? .5 : 0), .5, 0, .3); f.block('stein', '#b8ad98', 0, hoch(0, k * (B + .24)) + 1.8 + (k > 0 ? .5 : 0), k * (B + .24), .66, .1, .6); f.kasten('metall', '#3a3a3a', -.12, h.h - .2, k * B - .05, .24, .05, .1, 0); }
      f.latte('balken', '#7a5a3c', [0, h.h - .08, -B - .05], [0, h.h - .08, B + .05], .15); f.latte('balken', '#6a4c32', [.02, h.h * .45, -B - .05], [-.02, h.h * .4, B + .05], .11);
    } else if (h.art === 'hecke') {
      for (const k of [-1, 1]) f.block('stein', '#bdb29c', 0, hoch(0, k * (B + .16)) - .1, k * (B + .16), .34, 1.05, .34, 0, .25), f.kugel('stein', '#cfc6b2', 0, hoch(0, k * (B + .16)) + 1.08, k * (B + .16), .15, .15, 10);
    } else if (h.art === 'graben') {
      for (let i = 0; i < h.b * 2.2; i++) { const v = (rausch(i * 3 + h.x) - .5) * h.b, u = (i % 2 ? 1 : -1) * (.45 + rausch(i + 9) * .5), q = .05 + rausch(i + 2) * .09; if (Math.abs(v) < 1 && q > .1) continue; f.kugel('putz', ton('#8f897b', (rausch(i) - .5) * .3), u, hoch(u, v) + q * .2, v, q, q * .7, 6); }
    } else if (h.art === 'furt') for (let i = 0; i < 8; i++) { const u = -2.3 + i * .62, v = (i % 2 ? 1 : -1) * (B + .1) + (rausch(i) - .5) * .25; f.dreh('putz', ton('#a29a8a', (rausch(i + 3) - .5) * .2), u, FLUSS_Y - y0 - .34, v, [[.3, 0], [.27, .34], [.2, .4], [0, .41]], 9, .4); }
  });
}
/** Brücke im Dorf aus Bruchstein: ein flacher Bogen, breit genug für zwei Pferde nebeneinander. */
function dorfBruecke(f: Form): void {
  const b = BRUECKEN[1], B = b.b, L = b.l, n = 18, bogen = (v: number) => Math.abs(v) < .62 ? -.8 + 1.02 * Math.sqrt(1 - (v / .62) ** 2) : -.8, st = '#b9ae98', ho = '#cfc6b2'; f.in(b.x, 0, b.z, 0, () => {
    for (let i = 0; i < n; i++) { const t = i / n * 2 - 1, u = (i + 1) / n * 2 - 1, z0 = t * L, z1 = u * L, y0 = b.y(t), y1 = b.y(u); f.viereck('pflaster', '#b7ad99', [-B, y1, z1], [B, y1, z1], [B, y0, z0], [-B, y0, z0]); f.viereck('stein', '#8f8674', [B, bogen(u), z1], [-B, bogen(u), z1], [-B, bogen(t), z0], [B, bogen(t), z0]);
      for (const s of [1, -1]) { const x = s * (B + .16), a: V3 = [x, bogen(u), z1], c: V3 = [x, bogen(t), z0], d: V3 = [x, y0 + .4, z0], e: V3 = [x, y1 + .4, z1], uv = [z1, a[1], z0, c[1], z0, d[1], z1, e[1]]; if (s > 0) f.viereck('stein', st, a, c, d, e, uv, [.8, .8, 1, 1]); else f.viereck('stein', st, c, a, e, d, [z0, c[1], z1, a[1], z1, e[1], z0, d[1]], [.8, .8, 1, 1]);
        const xi = s * B; if (s > 0) f.viereck('stein', st, [xi, y0, z0], [xi, y1, z1], [xi, y1 + .4, z1], [xi, y0 + .4, z0]); else f.viereck('stein', st, [xi, y1, z1], [xi, y0, z0], [xi, y0 + .4, z0], [xi, y1 + .4, z1]); f.latte('stein', ho, [s * (B + .08), y0 + .43, z0 - .02], [s * (B + .08), y1 + .43, z1 + .02], .24, .09); } }
    // Schlusssteine über dem Bogen und Pfeiler an den Enden
    for (const s of [1, -1]) { for (let k = -5; k <= 5; k++) { const w = k / 5 * 1.35, z = Math.sin(w) * .62 * L, y = -.8 + 1.02 * Math.cos(w); f.in(s * (B + .17), y + .09, z, 0, () => f.block('stein', k ? ho : '#e0d8c4', 0, -.1, 0, .07, .24, .3, 0, 0), 1, [w, 0, 0]); } for (const e of [-1, 1]) { f.block('stein', st, s * (B + .1), -.2, e * L, .44, 1.0, .44, 0, .3); f.block('stein', ho, s * (B + .1), .8, e * L, .54, .09, .54); if (s * e > 0) laternchen(f, s * (B + .1), .89, e * L, 1.6); else f.kugel('stein', ho, s * (B + .1), 1.0, e * L, .13, .13, 10); } } });
}
/** Schmaler Steg aus Bohlen mit dünnem Geländer. */
function stegForm(f: Form): void {
  const b = BRUECKEN[2], y = b.y(0); f.in(b.x, 0, b.z, 0, () => { for (let i = 0; i < 34; i++) { const z = -b.l + (i + .5) * b.l * 2 / 34; f.kasten('brett', ton('#a5835c', (rausch(i) - .5) * .28), -b.b + (rausch(i + 4) - .5) * .04, y - .05 + rausch(i + 9) * .012, z - .078, b.b * 2, .05, .155, .1); } for (const s of [-1, 1]) { f.latte('balken', '#6d543c', [s * .36, y - .1, -b.l], [s * .36, y - .1, b.l], .1, .12);
    for (let i = 0; i < 6; i++) { const z = -b.l + .12 + i * (b.l * 2 - .24) / 5; f.latte('balken', '#7a5f44', [s * (b.b - .02), i % 5 ? -1 : -.3, z], [s * (b.b + .02), y + .62, z], .065); } f.latte('balken', '#8a6c4c', [s * (b.b + .02), y + .6, -b.l], [s * (b.b + .02), y + .6, b.l], .05, .035); f.latte('balken', '#8a6c4c', [s * (b.b + .02), y + .33, -b.l], [s * (b.b + .02), y + .33, b.l], .035, .025); } });
}
/** Alte Warte: Turm ohne Dach, Mauerring mit Lücken in der Krone, Efeu und herabgefallene Steine. */
function warteForm(f: Form): void {
  const st = '#c9bea6', [tx, tz] = WARTE_TURM, ty = hoehe(tx, tz) - .4; f.in(tx, ty, tz, .5, () => {
    f.dreh('stein', st, 0, 0, 0, [[1.42, 0], [1.26, .55], [1.18, .7], [1.12, 4.9], [1.3, 5.1], [1.3, 5.3]], 20, .22); f.dreh('stein', '#6b6354', 0, 0, 0, [[1.3, 5.3], [.98, 5.3], [.98, 4.2], [0, 4.2]], 20); f.dreh('stein', '#c4baa4', 0, 2.55, 0, [[1.17, 0], [1.22, .05], [1.2, .14], [1.15, .16]], 20);
    // Die Krone ist auf einer Seite herausgebrochen
    for (let k = 0; k < 10; k++) { const a = k * .628, h = [.52, .5, .5, .3, .06, 0, .1, .34, .52, .5][k]; if (h) f.in(0, 5.3, 0, a, () => f.kasten('stein', ton(st, (rausch(k) - .5) * .16), .97, -.02, -.22, .34, h, .44, .1)); }
    f.in(0, 0, 0, 2.4, () => { f.kasten('glatt', '#1d1814', -.3, .1, 1.16, .6, 1.25, .1, 0); f.kasten('stein', '#cfc6b2', -.42, .1, 1.14, .13, 1.3, .16); f.kasten('stein', '#cfc6b2', .29, .1, 1.14, .13, 1.3, .16); f.kasten('stein', '#d8ceb8', -.46, 1.4, 1.12, .92, .17, .2); }); for (const [a, y] of [[2.4, 2.9], [.6, 1.7], [4.4, 2.3], [5.6, 3.4], [1.5, 3.7], [3.6, 3.8]]) f.in(0, y, 0, a, () => { f.kasten('glatt', '#1d1814', -.09, 0, 1.1, .18, .56, .06, 0); f.kasten('stein', '#cfc6b2', -.16, -.07, 1.08, .32, .08, .12); f.kasten('stein', '#cfc6b2', -.16, .55, 1.08, .32, .09, .12); });
    for (const [a, b, h] of [[1.1, 1.5, 3.4], [5.2, 1.2, 2.2], [3.1, 1, 1.6]]) f.in(0, 0, 0, a, () => ranke(f, 0, .3, 1.13, 's', b, h, 1.1)); });
  const m = DICKICHT.mauer, [wx, wz] = WARTE_ORT; for (let i = 0; i < m.length; i++) { const [x, z] = m[i], a = Math.atan2(-(z - wz), x - wx), y = hoehe(x, z), h = 1.05 + Math.sin(i * 1.9) * .34 + (rausch(i * 3) - .5) * .5; f.in(x, y - .25, z, a, () => { f.kasten('stein', ton(st, (rausch(i) - .5) * .14), -.2, 0, -.46, .4, h + .25, .92, .28); if (h > 1.1) f.kasten('stein', '#c4baa4', -.23, h + .25, -.4, .46, .08, .5 + rausch(i) * .3, 0); else f.kasten('stein', ton(st, .06), -.16, h + .24, -.3, .32, .16, .3, 0); if (i % 5 === 2) ranke(f, 0, .2, .2, 'o', .9, .9, .9); if (i % 5 === 4) ranke(f, .21, .2, 0, 'o', .9, h, 1); }); }
  for (let i = 0; i < 22; i++) { const a = i * 2.4, r = i % 3 ? 4.7 + rausch(i) * 1.6 : 3.2 + rausch(i) * .5, x = wx + Math.cos(a) * r, z = wz - Math.sin(a) * r, q = .1 + rausch(i + 4) * .17; if (Math.hypot(x - 33.6, z - 50.6) < 2) continue; f.in(x, hoehe(x, z) - .02, z, a * 3, () => f.block('stein', ton(st, (rausch(i + 2) - .5) * .24), 0, 0, 0, q * 1.7, q, q * 1.2, 0, .2), 1, [(rausch(i) - .5) * .5, 0, (rausch(i + 1) - .5) * .5]); }
  // Bank mit Aussicht nach Norden über das Tal
  f.in(wx - 1.7, hoehe(wx - 1.7, wz + 1.9), wz + 1.9, 2.4, () => { for (const s of [-.45, .45]) f.block('stein', '#a59a86', s, 0, 0, .14, .26, .26); f.kasten('brett', '#8a6a48', -.62, .26, -.15, 1.24, .05, .3); });
}
/** Pfarrgarten: gestutzte Hecke rundum, Beete im Kreuz, Sonnenuhr und Rosenbogen. */
function gartenForm(f: Form): void {
  const [x0, z0] = GARTEN_ORT, fa = ['#5a8536', '#4f7a32', '#7d7a3a', '#6f7a5a'][JZ3];
  f.in(x0, hoehe(x0, z0), z0, 0, () => { f.dreh('kies', '#cbb98f', 0, -.02, 0, [[1.1, 0], [1.1, .035], [0, .035]], 18); const bl = [['#d8364a', '#fff', '#f07a9a'], ['#ffd23b', '#fff', '#f08a3a'], ['#7a62c8', '#c9a0e8', '#fff'], ['#e86a9a', '#ffd93b', '#d8364a']]; for (let k = 0; k < 4; k++) f.in(0, 0, 0, k * 1.571 + .785, () => { f.in(2.05, 0, 0, 0, () => { f.kasten('stein', '#b8ad98', -.78, -.08, -.58, 1.56, .17, 1.16, .2); beet(f, -.72, -.52, 1.44, 1.04, JZ3 === 3 ? ['#e8ecef', '#8a7a5a'] : bl[k], FEIN > 1 ? 34 : 20, .24); for (const s of [-1, 1]) busch(f, .5, s * .34, .17, fa, .08); }); });
    // Steinerne Sonnenuhr in der Mitte steht neben dem Fundort
    f.in(.0, 0, -1.35, 0, () => { f.dreh('stein', '#cfc6b2', 0, 0, 0, [[.24, 0], [.24, .07], [.1, .12], [.085, .5], [.2, .58], [.2, .64], [0, .64]], 12, .2); f.dreieck('metall', '#8a7a4a', [-.1, .64, 0], [.12, .64, 0], [.12, .8, 0]); f.dreieck('metall', '#8a7a4a', [.12, .8, 0], [.12, .64, 0], [-.1, .64, 0]); }); f.in(1.3, 0, 1.2, -.7, () => { for (const s of [-.4, .4]) f.block('stein', '#a59a86', s, 0, 0, .1, .24, .24); f.kasten('brett', '#e9e4d6', -.55, .24, -.14, 1.1, .045, .28); f.kasten('brett', '#e9e4d6', -.55, .36, -.16, 1.1, .22, .035); }); });
}
/** Furt am Furtweg: Findlinge links und rechts der Spur, flache Steine im Wasser und ein Pegel. */
function furtForm(f: Form): void {
  const fz = flussZ(-10); for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1, z = fz - 2.7 + (i >> 1) * .45 + rausch(i) * .2, x = -10 + s * (1.75 + rausch(i + 5) * .55), r = .13 + rausch(i + 8) * .2; stein3(f, x, Math.max(hoehe(x, z), FLUSS_Y - .2), z, r, i); } for (let i = 0; i < 26; i++) { const x = -10 + (rausch(i * 3) - .5) * 3, z = fz + (rausch(i * 5) - .5) * 5.4; stein3(f, x, hoehe(x, z) - .02, z, .04 + rausch(i) * .06, i); }
  const px = -8.0, pz = fz - 1.9; f.in(px, hoehe(px, pz) - .1, pz, 0, () => { for (let k = 0; k < 7; k++) f.kasten('glatt', k % 2 ? '#c8433a' : '#f4f0e6', -.045, .1 + k * .13, -.045, .09, .13, .09, 0); f.dreh('glatt', '#c8433a', 0, 1.0, 0, [[.07, 0], [0, .08]], 4); });
}
/** Kantiger Feldstein: eine verbeulte Kugel mit flachen Seiten. */
function stein3(f: Form, x: number, y: number, z: number, r: number, nr: number, farbe = '#989182'): void {
  const n = FEIN > 1 ? 9 : 7, m = FEIN > 1 ? 5 : 4, p = (i: number, k: number): V3 => { const t = -.9 + i / m * 2.47, a = k % n / n * 6.283, q = r * (.78 + rausch(nr * 7 + i * 13 + k % n * 5) * .4) * (i === m ? 0 : 1), c = Math.max(0, Math.cos(t)); return [x + Math.cos(a) * c * q * 1.25, y + (Math.sin(t) * .62 + .2) * r * (.85 + rausch(nr + (i === m ? 0 : k % n) * 3 + i) * .3), z + Math.sin(a) * c * q]; }, fa = ton(farbe, (rausch(nr * 3) - .5) * .24); for (let i = 0; i < m; i++) for (let k = 0; k < n; k++) f.viereck('putz', fa, p(i, k + 1), p(i, k), p(i + 1, k), p(i + 1, k + 1), null, i ? [1, 1, 1.05, 1.05] : [.6, .6, .95, .95]);
}
/** Dinge am Weg, damit unterwegs immer etwas zu sehen ist. r ist der Halbmesser zum Dagegenreiten. */
const SEHENSWERT: { art: 'hochsitz' | 'bienen' | 'bildstock' | 'bank' | 'boot' | 'heu' | 'holz' | 'brunnen'; x: number; z: number; r: number; dreh: number }[] = [
  { art: 'hochsitz', x: -26.4, z: -15.2, r: .7, dreh: 2.4 }, { art: 'bienen', x: 38.6, z: -14.2, r: .8, dreh: 0 }, { art: 'bildstock', x: -13.4, z: 12.7, r: .3, dreh: .4 }, { art: 'bank', x: 12, z: -9.4, r: .5, dreh: 0 }, { art: 'boot', x: 76.6, z: 3.1, r: .8, dreh: .5 }, { art: 'heu', x: 20.6, z: 24.5, r: .9, dreh: 0 }, { art: 'heu', x: -57.8, z: 5.2, r: .9, dreh: 1 },
  { art: 'holz', x: -38.6, z: -18.9, r: .8, dreh: .5 }, { art: 'holz', x: -30.6, z: -31.6, r: .8, dreh: 1.4 }, { art: 'hochsitz', x: 27.4, z: 33.4, r: .7, dreh: .4 }, { art: 'bank', x: 101.6, z: 5.2, r: .5, dreh: 0 }, { art: 'bildstock', x: 63.4, z: 8.7, r: .3, dreh: 1.9 }, { art: 'heu', x: 86.6, z: 10.2, r: .9, dreh: 2 }, { art: 'bank', x: 50.6, z: -8.3, r: .5, dreh: 0 }, { art: 'brunnen', x: -45.6, z: -25.4, r: .7, dreh: .6 },
];
function sehenswertForm(f: Form, o: typeof SEHENSWERT[number]): void {
  f.in(o.x, hoehe(o.x, o.z), o.z, o.dreh, () => {
    if (o.art === 'hochsitz') { for (const a of [-1, 1]) for (const b of [-1, 1]) f.latte('balken', '#8a6a48', [a * .62, -.15, b * .62], [a * .4, 2.5, b * .4], .09); f.kasten('brett', '#9a7650', -.52, 1.95, -.52, 1.04, .06, 1.04); for (const [x, z, w, t] of [[-.52, -.52, 1.04, .05], [-.52, .47, 1.04, .05], [-.52, -.52, .05, 1.04]]) f.kasten('brett', '#a07c54', x, 2.0, z, w, .46, t, .1); f.viereck('brett', '#6d5438', [-.68, 2.98, .68], [.72, 2.72, .68], [.72, 2.72, -.68], [-.68, 2.98, -.68]); f.viereck('brett', '#4d3a28', [-.68, 2.95, -.68], [.72, 2.69, -.68], [.72, 2.69, .68], [-.68, 2.95, .68]); for (const s of [-.17, .17]) f.latte('balken', '#8a6a48', [1.15, -.1, s], [.5, 2.0, s], .05); for (let k = 0; k < 8; k++) f.latte('balken', '#a07c54', [1.12 - k * .078, .12 + k * .25, -.2], [1.12 - k * .078, .12 + k * .25, .2], .04); f.latte('balken', '#7a5c3e', [-.6, .2, .6], [.45, 1.8, .45], .05); f.latte('balken', '#7a5c3e', [-.6, .2, -.6], [.45, 1.8, -.45], .05); }
    else if (o.art === 'bienen') for (let i = 0; i < 4; i++) { const x = -.9 + i * .6; f.kasten('balken', '#6d543c', x - .2, 0, -.2, .4, .16, .4); f.kasten('brett', ['#e8c25a', '#7fa4c4', '#e6dcc6', '#a8c47a'][i], x - .22, .16, -.22, .44, .42, .44, .12); f.kasten('glatt', '#2a221c', x - .12, .2, .222, .24, .035, .01, 0); f.kasten('metall', '#9aa2a8', x - .26, .58, -.26, .52, .05, .52); }
    else if (o.art === 'bildstock') { f.block('stein', '#a59a86', 0, -.1, 0, .42, .3, .42); f.block('stein', '#b8ad98', 0, .2, 0, .24, .85, .24, 0, .2); f.block('stein', '#c4baa4', 0, 1.05, 0, .4, .46, .34); f.kasten('glatt', '#4a7ab0', -.12, 1.12, .172, .24, .3, .012, 0); f.kugel('glatt', '#e8c25a', 0, 1.3, .186, .05, .05, 8, .01); f.kasten('glatt', '#f2ead6', -.04, 1.13, .178, .08, .13, .012, 0); f.dreh('schiefer', '#5a4a3a', 0, 1.51, 0, [[.34, 0], [0, .3]], 4); for (let i = 0; i < 5; i++) blume(f, -.24 + i * .12, .3 + rausch(i) * .1, ['#d8364a', '#fff', '#ffd23b'][i % 3], .2); }
    else if (o.art === 'bank') { for (const s of [-.45, .45]) { f.block('balken', '#6d543c', s, 0, 0, .09, .27, .26); f.latte('balken', '#6d543c', [s, .2, -.12], [s, .62, -.2], .06); } f.kasten('brett', '#a5835c', -.62, .27, -.15, 1.24, .045, .32); f.kasten('brett', '#a5835c', -.62, .42, -.2, 1.24, .16, .035); }
    else if (o.art === 'boot') { const q = (t: number, r: number, y: number): [V3, V3] => { const w = Math.sqrt(Math.max(0, 1 - t * t * .92)) * r; return [[t * 1.05, y + t * t * .12, -w], [t * 1.05, y + t * t * .12, w]]; }; f.in(0, .16, 0, 0, () => { for (let i = 0; i < 8; i++) { const t = i / 4 - 1, u = (i + 1) / 4 - 1, [a, b] = q(t, .34, .22), [c, d] = q(u, .34, .22), [e, g] = q(t, .2, -.06), [h, k] = q(u, .2, -.06); f.viereck('brett', '#4f7a94', g, k, d, b); f.viereck('brett', '#4f7a94', h, e, a, c); f.viereck('brett', '#c4a478', k, g, b, d); f.viereck('brett', '#c4a478', e, h, c, a); f.viereck('brett', '#a5835c', e, g, k, h); f.latte('glatt', '#f2ead6', a, c, .04); f.latte('glatt', '#f2ead6', b, d, .04); } for (const x of [-.4, .35]) f.kasten('brett', '#b08c62', x, .1, -.3, .2, .035, .6); }, 1, [.1, 0, .06]); f.latte('balken', '#8a6a48', [-.2, .42, .5], [1.2, .02, .75], .035); }
    else if (o.art === 'heu') { f.dreh('stroh', '#d2b45e', 0, -.05, 0, [[.86, 0], [.98, .3], [.86, .85], [.5, 1.35], [.1, 1.6], [0, 1.62]], 14, .3); f.stab('balken', '#7a5c3e', [0, 1.4, 0], [.02, 1.95, 0], .03, 5); f.latte('balken', '#8a6a48', [.9, .02, .35], [.45, 1.25, .2], .035); }
    else if (o.art === 'holz') { for (const s of [-.75, .75]) f.latte('balken', '#6d543c', [s, 0, 0], [s, .95, 0], .07); for (let j = 0; j < 4; j++) for (let i = 0; i < 7 - j % 2; i++) { const x = -.6 + i * .2 + (j % 2) * .1, y = .1 + j * .175; f.stab('rinde', ton('#8a7a66', (rausch(i * 3 + j) - .5) * .24), [x, y, -.5], [x, y, .5], .098, 8); for (const s of [-1, 1]) f.in(x, y, s * .5, 0, () => f.dreh('glatt', '#d8b98a', 0, 0, 0, [[.092, 0], [0, .006]], 8), 1, [s * Math.PI / 2, 0, 0]); } }
    else { for (let i = 0; i < 12; i++) f.in(0, 0, 0, i * .524, () => f.kasten('stein', ton('#a59a86', (rausch(i) - .5) * .2), .42, -.1, -.13, .2, .44 + rausch(i + 3) * .06, .26, .3)); f.dreh('wasser', '#fff', 0, .24, 0, [[.46, 0], [0, .001]], 12); f.rohr('metall', '#6a6a5a', [[-.75, -.1, 0], [-.75, .75, 0], [-.45, .8, 0], [-.4, .68, 0]], [.05, .045, .04, .035], 7); f.kugel('laub', '#6f9440', .5, .32, .2, .14, .06, 7); }
  });
}
/** Wegweiserbretter mit gemalter Schrift: ein Bild für alle, je Name eine Zeile, links und rechts zeigend. */
function schilderNetz(): THREE.Mesh {
  const namen = [...new Set(WEGWEISER.flatMap(w => w.bretter.map(b => b[0])))], Z = 40, W = 512, c = document.createElement('canvas'); c.width = W; c.height = 512; const g = c.getContext('2d')!; namen.forEach((n, i) => { for (const s of [0, 1]) { g.save(); g.translate(s * W / 2, i * Z); g.fillStyle = '#b98f5e'; g.beginPath(); const k = (x: number) => s ? 254 - x : x + 2; for (const [x, y] of [[0, 4], [218, 4], [250, 19], [218, 35], [0, 35], [8, 19]]) g.lineTo(k(x), y); g.fill(); for (let q = 0; q < 7; q++) { g.fillStyle = 'rgba(80,50,20,.16)'; g.fillRect(12, 7 + q * 4 + rausch(q + i) * 2, 216, 1); } g.strokeStyle = 'rgba(70,42,18,.8)'; g.lineWidth = 2.4; g.stroke(); g.fillStyle = '#3a2413'; g.font = '700 23px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, s ? 140 : 116, 20.5, 186); g.restore(); } });
  const p: number[] = [], u: number[] = [], nn: number[] = [], L = .95, H = L * Z / 256; for (const w of WEGWEISER) w.bretter.forEach(([n, a], k) => { const i = namen.indexOf(n), y = hoehe(w.x, w.z) + 1.22 - k * .19, dx = Math.cos(a), dz = -Math.sin(a); for (const s of [0, 1]) { const o = s ? -1 : 1, nx = -dz * o, nz = dx * o, e = (t: number, h: number): [V3, [number, number]] => [[w.x + dx * (t * L - .14) + nx * .052, y + h * H, w.z + dz * (t * L - .14) + nz * .052], [(s * 256 + (s ? 1 - t : t) * 256) / W, 1 - (i + 1 - h) * Z / 512]], q = s ? [e(1, 0), e(0, 0), e(0, 1), e(1, 1)] : [e(0, 0), e(1, 0), e(1, 1), e(0, 1)]; for (const m of [0, 1, 2, 0, 2, 3]) { p.push(...q[m][0]); u.push(...q[m][1]); nn.push(nx, 0, nz); } } });
  const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); m.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); m.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const st = new THREE.MeshStandardMaterial({ map: t, alphaTest: .5, roughness: .85, side: THREE.DoubleSide }); st.onBeforeCompile = s => weltStoff(s); st.customProgramCacheKey = () => 'schild'; const n = new THREE.Mesh(m, st); n.receiveShadow = true; return n;
}
/** Schwan auf dem Wasser und Reiher im Flachen. */
const schwan = (f: Form) => { f.kugel('glatt', '#fbfaf5', 0, .06, 0, .27, .15, 12, .16); f.kugel('glatt', '#f2f0e8', -.13, .14, 0, .2, .12, 9, .13); f.in(-.28, .12, 0, 0, () => f.kugel('glatt', '#fbfaf5', 0, 0, 0, .1, .05, 7, .06), 1, [0, 0, -.5]); f.rohr('glatt', '#fbfaf5', [[.2, .1, 0], [.31, .24, 0], [.25, .42, 0], [.3, .53, 0], [.37, .5, 0]], [.07, .045, .036, .042, .038], 8); f.dreh('glatt', '#e8843a', .39, .48, 0, [[.028, 0], [.02, .02], [0, .024]], 6); f.stab('glatt', '#e8843a', [.38, .5, 0], [.47, .455, 0], .02, 5); f.kugel('glatt', '#241c18', .385, .525, .03, .009, .009, 4); f.kugel('glatt', '#241c18', .385, .525, -.03, .009, .009, 4); };
const reiher = (f: Form) => { for (const s of [-.035, .035]) f.stab('glatt', '#8a7a4a', [s, -.25, s], [s, .42, s * .5], .01, 4); f.in(0, .52, 0, 0, () => f.kugel('glatt', '#a9b2ba', 0, 0, 0, .2, .1, 10, .09), 1, [0, 0, .35]); f.kugel('glatt', '#7f8a94', -.14, .47, 0, .15, .06, 8, .08); f.rohr('glatt', '#e4e6e6', [[.14, .57, 0], [.22, .68, 0], [.15, .82, 0], [.2, .95, 0]], [.05, .032, .026, .034], 7); f.kugel('glatt', '#eceeee', .21, .97, 0, .045, .036, 7, .034); f.stab('glatt', '#2a2a30', [.17, 1.0, 0], [.02, .96, 0], .01, 4); f.stab('glatt', '#d9a03a', [.24, .97, 0], [.4, .94, 0], .014, 4); };
interface Landmarke { x: number; z: number; weit: number; bau: (f: Form) => void; spiegel?: boolean }
/** Feste Bilder draußen im Tal. Sie entstehen nach und nach und zeigen sich erst ab ihrer Sichtweite. */
class Landmarken {
  gruppe = new THREE.Group(); private da: { m: Landmarke; g: THREE.Group }[] = []; private tiere: { g: THREE.Group; x: number; z: number; r: number; nr: number }[] = []; fertig = false;
  constructor(private g: Guete) {}
  private liste(): Landmarke[] {
    const l: Landmarke[] = [{ x: 66, z: flussZ(66), weit: 95, bau: dorfBruecke, spiegel: true }, { x: -53, z: flussZ(-53), weit: 60, bau: stegForm, spiegel: true }, { x: WARTE_ORT[0], z: WARTE_ORT[1], weit: 170, bau: warteForm }, { x: GARTEN_ORT[0], z: GARTEN_ORT[1], weit: 48, bau: gartenForm }, { x: -10, z: flussZ(-10), weit: 42, bau: furtForm }];
    for (const h of HUERDEN) if (h.art !== 'steg') l.push({ x: h.x, z: h.z, weit: 38, bau: f => huerdeForm(f, h) }); for (const o of SEHENSWERT) l.push({ x: o.x, z: o.z, weit: o.art === 'hochsitz' || o.art === 'heu' ? 60 : 34, bau: f => sehenswertForm(f, o) });
    for (const w of WEGWEISER) l.push({ x: w.x, z: w.z, weit: 42, bau: f => { const y = hoehe(w.x, w.z); f.latte('balken', '#7a5c3e', [w.x, y - .1, w.z], [w.x, y + 1.5, w.z], .1); f.dreh('balken', '#6a4e34', w.x, y + 1.5, w.z, [[.08, 0], [0, .09]], 4); w.bretter.forEach(([, a], k) => f.in(w.x, y + 1.22 - k * .19, w.z, a, () => f.kasten('brett', '#a57c4e', -.12, .015, -.045, .8, .115, .09, 0))); stein3(f, w.x + .16, y, w.z + .1, .1, w.x); stein3(f, w.x - .14, y, w.z + .12, .08, w.z); } });
    // Zäune in Abschnitten von etwa zwanzig Metern
    const z = new Map<string, Zaun3[]>(); for (const q of zaunListe()) { const k = Math.floor(q.x / 12) + '|' + Math.floor(q.z / 12); z.set(k, [...(z.get(k) || []), q]); } for (const q of z.values()) l.push({ x: q[0].x, z: q[0].z, weit: 44, bau: f => { for (const e of q) { const c = Math.cos(e.dreh) * e.l / 2, s = -Math.sin(e.dreh) * e.l / 2, P = (k: number): V3 => [e.x + c * k, hoehe(e.x + c * k, e.z + s * k), e.z + s * k]; zaun3(f, P(-1), P(1), rausch(e.x) > .86 ? 'morsch' : 'holz'); } } });
    return l;
  }
  *rechne(): Generator<void> {
    this.leeren(); this.fertig = false; for (const m of this.liste()) { const alt = FEIN, f = new Form(); m.bau(f); FEIN = alt; const g = f.gruppe(); g.visible = false; if (m.spiegel) g.traverse(o => o.layers.enable(1)); this.gruppe.add(g); this.da.push({ m, g }); yield; }
    const s = schilderNetz(); this.gruppe.add(s); yield; for (const [i, art] of ['s', 's', 's', 'r', 'r', 'r'].entries()) { const f = new Form(); (art === 's' ? schwan : reiher)(f); const g = f.gruppe(), x = art === 's' ? 87 + i * 1.6 : [83.6, 100.4, 91.5][i - 3], u = art === 's' ? -2.6 + i * .8 : [3.9, -3.7, -4.3][i - 3], z = flussZ(x) + u; g.position.set(x, art === 's' ? FLUSS_Y : hoehe(x, z) + .22, z); g.rotation.y = i * 2.1; g.traverse(o => o.layers.enable(1)); g.visible = false; this.gruppe.add(g); this.tiere.push({ g, x, z, r: art === 's' ? 1 : 0, nr: i }); } this.fertig = true;
  }
  stelle(c: THREE.Vector3, zeit: number, nah = true) { const k = (this.g === 'niedrig' ? .7 : 1) * (nah ? 1 : .75); for (const { m, g } of this.da) g.visible = Math.hypot(m.x - c.x, m.z - c.z) < m.weit * k; for (const t of this.tiere) { t.g.visible = Math.hypot(t.x - c.x, t.z - c.z) < 46 * k; if (!t.g.visible || !t.r) continue; const a = zeit * .07 + t.nr * 2.1; t.g.position.set(t.x + Math.cos(a) * 1.3, FLUSS_Y + Math.sin(zeit * 1.3 + t.nr) * .008, t.z + Math.sin(a) * .6); t.g.rotation.y = Math.atan2(-Math.cos(a) * .6, -Math.sin(a) * 1.3); } }
  get lichter(): Lampe[] { return this.da.flatMap(d => (d.g.userData.lichter as Lampe[]) || []); }
  leeren() { for (const c of [...this.gruppe.children]) { this.gruppe.remove(c); leere(c); } this.da = []; this.tiere = []; }
}
