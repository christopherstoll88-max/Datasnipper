// Jule reitet vor: ein gerechneter Ritt über jeden Parcours, als Gegnerin für alle, die allein üben. Ihre Spur wird gewertet wie jede andere.

type Pose3 = [number, number, number];
/** Kürzester Weg aus Bogen, Gerade, Bogen, in Punkten zu je ds. Winkel wie überall: 0 = Osten, Richtung (cos, −sin). */
function bogenWeg([x0, z0, b0]: Pose3, [x1, z1, b1]: Pose3, r: number, ds: number): Pose3[] | null {
  const M = (a: number) => (a % 6.283185307 + 6.283185307) % 6.283185307, dx = (x1 - x0) / r, dy = -(z1 - z0) / r, D = Math.hypot(dx, dy), th = Math.atan2(dy, dx), a = M(b0 - th), b = M(b1 - th), sa = Math.sin(a), sb = Math.sin(b), ca = Math.cos(a), cb = Math.cos(b), cab = Math.cos(a - b), w: [number, number][][] = [];
  { const p = 2 + D * D - 2 * cab + 2 * D * (sa - sb); if (p >= 0) { const t = Math.atan2(cb - ca, D + sa - sb); w.push([[1, M(t - a)], [0, Math.sqrt(p)], [1, M(b - t)]]); } }
  { const p = 2 + D * D - 2 * cab + 2 * D * (sb - sa); if (p >= 0) { const t = Math.atan2(ca - cb, D - sa + sb); w.push([[-1, M(a - t)], [0, Math.sqrt(p)], [-1, M(t - b)]]); } }
  { const p = -2 + D * D + 2 * cab + 2 * D * (sa + sb); if (p >= 0) { const q = Math.sqrt(p), t = Math.atan2(-ca - cb, D + sa + sb) - Math.atan2(-2, q); w.push([[1, M(t - a)], [0, q], [-1, M(t - b)]]); } }
  { const p = -2 + D * D + 2 * cab - 2 * D * (sa + sb); if (p >= 0) { const q = Math.sqrt(p), t = Math.atan2(ca + cb, D - sa - sb) - Math.atan2(2, q); w.push([[-1, M(a - t)], [0, q], [1, M(b - t)]]); } }
  const lang = (p: [number, number][]) => p.reduce((s, e) => s + e[1], 0), best = w.sort((p, q) => lang(p) - lang(q))[0], l: Pose3[] = []; if (!best) return null; let x = x0, z = z0, h = b0, rest = 0;
  for (const [dr, wie] of best) { let s = wie * r; while (s > 1e-9) { const e = Math.min(s, ds - rest); h += dr * e / r / 2; x += Math.cos(h) * e; z -= Math.sin(h) * e; h += dr * e / r / 2; s -= e; rest += e; if (rest >= ds - 1e-9) { l.push([x, z, h]); rest = 0; } } } l.push([x1, z1, b1]); return l;
}
/** Weg über alle Hindernisse, von drei Einheiten vor dem Start bis hinter das Ziel. */
function parcoursWeg(p: Parcours, r = 3.2, ds = .1): Pose3[] | null {
  const zu = (x: number, z: number, d: number, v: number): Pose3 => [x + Math.cos(d) * v, z - Math.sin(d) * v, d], s = drehVon(p.start[2]), e = drehVon(p.ziel[2]), l = [zu(p.start[0], p.start[1], s, -3), zu(p.start[0], p.start[1], s, .4), ...p.h.flatMap(q => { const d = drehVon(q.d); return [zu(q.x, q.z, d, -1.6), zu(q.x, q.z, d, .9)]; }), zu(p.ziel[0], p.ziel[1], e, -.3), zu(p.ziel[0], p.ziel[1], e, 1.5)], aus = [l[0]]; for (let i = 1; i < l.length; i++) { const b = bogenWeg(l[i - 1], l[i], r, ds); if (!b) return null; aus.push(...b); } return aus;
}
/** Spur eines gerechneten Ritts mit gleichmäßigem Tempo. fehlt: springt um so viel zu früh ab. */
function vorreiterSpur(p: Parcours, { v = 4, r = 3.2, fehlt = 0 } = {}): Spur | null {
  const l = parcoursWeg(p, r, .05); if (!l) return null; const dt = 1 / 30, S = new SpurSchreiber(l[0][0], l[0][1]), lang = [0]; for (let i = 1; i < l.length; i++) lang.push(lang[i - 1] + Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1])); let s = 0, k = 0, n = 0, tempo = 0, [x, z] = l[0]; const ende = lang[lang.length - 1];
  while (s < ende) { const q = p.h[n], halt = q ? SPRUENGE[q.a].v[1] : 9; tempo += klemm(Math.min(v, halt) - tempo, -4 * dt, 3.2 * dt); s += tempo * dt; while (k < l.length - 2 && lang[k + 1] < s) k++; const t = Math.min(1, (s - lang[k]) / (lang[k + 1] - lang[k] || 1)), X = l[k][0] + (l[k + 1][0] - l[k][0]) * t, Z = l[k][1] + (l[k + 1][1] - l[k][1]) * t; S.schritt(dt, x, z, X, Z); x = X; z = Z; if (q) { const [w, seit] = zuLinie(x, z, q.x, q.z, drehVon(q.d)); if (Math.abs(seit) < 1 && w < 0 && -w - SPRUENGE[q.a].t / 2 <= absprungGut(tempo) + fehlt) { S.absprung(); n++; } } } return S.fertig();
}
