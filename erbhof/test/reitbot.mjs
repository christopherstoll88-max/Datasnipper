// Reitet einen Parcours als Rechnung: kürzeste Bögen zwischen den Hindernissen, gleichmäßiges Tempo, Absprung an der besten Stelle.
const W = a => Math.atan2(Math.sin(a), Math.cos(a)), M2 = a => (a % 6.283185307 + 6.283185307) % 6.283185307;
/** Kürzester Weg aus zwei Bögen und einer Geraden (oder drei Bögen), in Punkten zu je ds. Winkel wie im Spiel: 0 = Osten, Richtung (cos, −sin). */
export function bogen([x0, z0, b0], [x1, z1, b1], r, ds) {
  const dx = (x1 - x0) / r, dy = -(z1 - z0) / r, D = Math.hypot(dx, dy), th = Math.atan2(dy, dx), a = M2(b0 - th), b = M2(b1 - th), sa = Math.sin(a), sb = Math.sin(b), ca = Math.cos(a), cb = Math.cos(b), cab = Math.cos(a - b), w = [];
  { const p = 2 + D * D - 2 * cab + 2 * D * (sa - sb); if (p >= 0) { const t = Math.atan2(cb - ca, D + sa - sb); w.push([[1, M2(t - a)], [0, Math.sqrt(p)], [1, M2(b - t)]]); } }
  { const p = 2 + D * D - 2 * cab + 2 * D * (sb - sa); if (p >= 0) { const t = Math.atan2(ca - cb, D - sa + sb); w.push([[-1, M2(a - t)], [0, Math.sqrt(p)], [-1, M2(t - b)]]); } }
  { const p = -2 + D * D + 2 * cab + 2 * D * (sa + sb); if (p >= 0) { const q = Math.sqrt(p), t = Math.atan2(-ca - cb, D + sa + sb) - Math.atan2(-2, q); w.push([[1, M2(t - a)], [0, q], [-1, M2(t - b)]]); } }
  { const p = -2 + D * D + 2 * cab - 2 * D * (sa + sb); if (p >= 0) { const q = Math.sqrt(p), t = Math.atan2(ca + cb, D - sa - sb) - Math.atan2(2, q); w.push([[-1, M2(a - t)], [0, q], [1, M2(b - t)]]); } }
  const best = w.sort((p, q) => p.reduce((s, e) => s + e[1], 0) - q.reduce((s, e) => s + e[1], 0))[0], l = []; let x = x0, z = z0, h = b0, rest = 0; if (!best) return null;
  for (const [dr, wie] of best) { let s = wie * r; while (s > 0) { const e = Math.min(s, ds - rest); h += dr * e / r / 2; x += Math.cos(h) * e; z -= Math.sin(h) * e; h += dr * e / r / 2; s -= e; rest += e; if (rest >= ds - 1e-9) { l.push([x, z, h]); rest = 0; } } } l.push([x1, z1, b1]); return l;
}
/** Weg über alle Hindernisse, von drei Einheiten vor dem Start bis hinter das Ziel. */
export function weg(R, p, r = 3.2, ds = .1) { const zu = (q, d, v) => [q[0] + Math.cos(d) * v, q[1] - Math.sin(d) * v, d], s = R.drehVon(p.start[2]), e = R.drehVon(p.ziel[2]), l = [zu(p.start, s, -3), zu(p.start, s, .4), ...p.h.flatMap(q => { const d = R.drehVon(q.d); return [zu([q.x, q.z], d, -1.6), zu([q.x, q.z], d, .9)]; }), zu(p.ziel, e, -.3), zu(p.ziel, e, 1.5)], aus = [l[0]]; for (let i = 1; i < l.length; i++) { const b = bogen(l[i - 1], l[i], r, ds); if (!b) return null; aus.push(...b); } return aus; }
/** Liefert die Spur eines Ritts. fehlt: Absprung um so viel zu früh. */
export function reite(R, p, { v = 4, r = 3.2, fehlt = 0 } = {}) {
  const l = weg(R, p, r, .05), dt = 1 / 30, st = v * dt, S = new R.SpurSchreiber(l[0][0], l[0][1]); let s = 0, k = 0, [x, z] = l[0]; const lang = [0]; for (let i = 1; i < l.length; i++) lang.push(lang[i - 1] + Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1])); let n = 0, tempo = 0;
  while (s < lang[lang.length - 1]) { tempo = Math.min(v, tempo + 3.4 * dt); s += tempo * dt; while (k < l.length - 2 && lang[k + 1] < s) k++; const t = Math.min(1, (s - lang[k]) / (lang[k + 1] - lang[k] || 1)), X = l[k][0] + (l[k + 1][0] - l[k][0]) * t, Z = l[k][1] + (l[k + 1][1] - l[k][1]) * t; S.schritt(dt, x, z, X, Z); x = X; z = Z; void st; const q = p.h[n]; if (q) { const d = R.drehVon(q.d), a = x - q.x, b = z - q.z, w = a * Math.cos(d) - b * Math.sin(d), seit = a * Math.sin(d) + b * Math.cos(d); if (Math.abs(seit) < 1 && -w - R.SPRUENGE[q.a].t / 2 <= R.absprungGut(tempo) + fehlt && w < 0) { S.absprung(); n++; } } }
  return S.fertig();
}
