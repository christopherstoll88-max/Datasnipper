// Die Kleinbahn am Nordrand des Dorfs: wo das Gleis liegt und wie das Gelände ihm Platz macht. Bauten und Zug stehen in 2j-bahn.ts.
// Der Zug kommt im Osten aus dem Berg, hält am Bahnhof und verschwindet nach einem Bogen im Nordwesten wieder im Berg.

/** Länge des Gleises zwischen den beiden Tunneln, Beginn des Bogens, sein Halbmesser und sein Winkel. */
const GLEIS_L = 36, GLEIS_BOGEN = 22.5, GLEIS_R = 9, GLEIS_W = .96, GLEIS_O: Ort = [77.5, -47.7], BAHNHOF_ORT: Ort = [57.7, -44.8];
/** Stelle nach s Einheiten ab dem Osttunnel, auch darüber hinaus: x, y, z und Fahrtrichtung (wie blick). */
function gleisPunkt(s: number): [number, number, number, number] {
  const y = .3 + 1.3 * glatt(23, GLEIS_L, s), [x0, z0] = GLEIS_O, xb = x0 - GLEIS_BOGEN; if (s <= GLEIS_BOGEN) return [x0 - s, y, z0, Math.PI];
  const w = Math.min(GLEIS_W, (s - GLEIS_BOGEN) / GLEIS_R), r = Math.max(0, s - GLEIS_BOGEN - GLEIS_W * GLEIS_R); return [xb - Math.sin(w) * GLEIS_R - Math.cos(w) * r, y, z0 - (1 - Math.cos(w)) * GLEIS_R - Math.sin(w) * r, Math.PI - w];
}
const GLEIS_PUNKTE: [number, number, number][] = Array.from({ length: GLEIS_L + 13 }, (_, i) => { const [x, , z] = gleisPunkt(i - 6); return [x, z, i - 6]; });
/** Der Teil unter freiem Himmel. */
const GLEIS_FREI: Ort[] = GLEIS_PUNKTE.filter(p => p[2] > -2 && p[2] < GLEIS_L + 2).map(([x, z]) => [x, z]);
/** Abstand zum Gleis und die nächste Stelle darauf. */
function gleisNah(x: number, z: number): [number, number] {
  let d = 99, s = 0; for (let i = 1; i < GLEIS_PUNKTE.length; i++) { const [ax, az, as] = GLEIS_PUNKTE[i - 1], [bx, bz] = GLEIS_PUNKTE[i], dx = bx - ax, dz = bz - az, t = klemm(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1), q = Math.hypot(x - ax - dx * t, z - az - dz * t); if (q < d) { d = q; s = as + t; } } return [d, s];
}
const amGleis = (x: number, z: number): boolean => x > 34 && x < 90 && z > -68 && z < -39;
/** Hält Bäume, Wald und Felder von Gleis und Bahnhof fern. */
function gleisFrei(x: number, z: number): boolean { if (!amGleis(x, z)) return true; if (x > 53 && x < 69.5 && z > -49.5 && z < -41) return false; const [d, s] = gleisNah(x, z); return d > 2.7 || s < -1.8 || s > GLEIS_L + 1.8; }
/** Ebener Platz für den Bahnhof, dazu ein Einschnitt für das Gleis. Hinter den Tunnelportalen reicht der Boden bis zur Mauerkrone und steigt von dort sanft in den Berg. */
function gleisBett(x: number, z: number, h: number): number {
  if (!amGleis(x, z)) return h; h = misch(.3, h, glatt(0, 2.6, Math.hypot(Math.max(55 - x, x - 67.6, 0), Math.max(-47.4 - z, z + 42, 0)))) + .06 * glatt(.3, 0, Math.hypot(Math.max(55.4 - x, x - 67.2, 0), Math.max(-47 - z, z + 45.7, 0)));
  const [d, s] = gleisNah(x, z); if (d > 9) return h; const t = Math.max(-s, s - GLEIS_L) - .6, breit = .8 + Math.max(0, d - 2.4) * 1.1, y = gleisPunkt(s)[1] + (t > 0 ? 3 * glatt(0, breit, t) + Math.max(0, t - breit) * .85 : 0), tief = Math.max(0, h - y), g = misch(y, h, glatt(1.2, 2.1 + tief * .95, d)); return t > 0 ? Math.min(h, g) : g;
}
