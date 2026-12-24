// Wie sich das Pferd bewegt: Fußfolge der Gänge, Haltung, Ruhebewegungen. Der Körper steht in 2b-pferd.ts.

type Gang = 'steht' | 'grast' | 'schritt' | 'trab' | 'galopp' | 'renn' | 'sprung' | 'piaffe' | 'verbeugen' | 'steigt' | 'spanisch' | 'rueck' | 'liegt';
interface Pose { gang: Gang; phase: number; steig?: number; seit?: number; kopf?: number; sprungT?: number }
const TAKT: Partial<Record<Gang, { ab: [number, number, number, number]; stand: number; weit: number; hub: number; wipp: number }>> = {   // Reihenfolge der Beine: vorn rechts, vorn links, hinten rechts, hinten links
  schritt: { ab: [.25, .75, 0, .5], stand: .62, weit: .42, hub: .66, wipp: .012 }, rueck: { ab: [.5, 0, 0, .5], stand: .6, weit: .2, hub: .5, wipp: .01 }, trab: { ab: [0, .5, .5, 0], stand: .42, weit: .44, hub: 1.05, wipp: .045 }, galopp: { ab: [.62, .36, .3, .02], stand: .34, weit: .72, hub: 1.25, wipp: .06 }, renn: { ab: [.62, .4, .16, 0], stand: .25, weit: .88, hub: 1.35, wipp: .05 }, piaffe: { ab: [0, .5, .5, 0], stand: .5, weit: .07, hub: 1.15, wipp: .03 }, spanisch: { ab: [0, .5, .5, 0], stand: .55, weit: .3, hub: .5, wipp: .015 },
};
/** Stellt alle Knochen. phase zählt Schritte, zeit läuft immer weiter. */
function stellePferd(f0: PferdFigur, o: Pose, zeit: number) {
  const k = f0.knochen, dreh = (i: number, z: number, y = 0, x = 0) => { k[i].rotation.set(x, y, z); }, T = TAKT[o.gang], ph = o.phase - Math.floor(o.phase); (f0.stoffe.userData.u as FellWerte).uWind.value = zeit * 2.2 + o.phase * 4;
  let neig = 0, hoch = 0, hals = 0, kopf = 0; const atem = Math.sin(zeit * 1.6) * .012, B = [7, 10, 13, 17];
  for (let i = 0; i < 4; i++) {
    const vorn = i < 2; let a = 0, f = 0;
    if (T) { const q = (ph + 1 - T.ab[i]) % 1, d = T.stand; if (q < d) a = T.weit * (1 - 2 * q / d); else { const t = (q - d) / (1 - d); a = -T.weit + 2 * T.weit * t * t * (3 - 2 * t); f = Math.sin(t * Math.PI) * T.hub; } if (o.gang === 'rueck') a = -a; if (o.gang === 'spanisch' && vorn && q >= d) { const t = Math.sin((q - d) / (1 - d) * Math.PI); a = 1.15 * t + a * (1 - t); f = (1 - t) * .5; } a -= vorn ? .02 : -.03; }
    else if (o.gang === 'sprung') { const t = o.sprungT ?? .5, tuck = Math.sin(klemm(t, 0, 1) * Math.PI); if (vorn) { a = .35 + .55 * tuck - t * .2; f = 1.9 * tuck; } else { a = t < .5 ? -.75 * (1 - t) : -.5 * (1 - t) + .4 * t; f = .3 + 1.1 * glatt(.3, .75, t) * (1 - glatt(.85, 1, t)); } }
    else if (o.gang === 'verbeugen' && vorn) { const t = o.sprungT ?? 1; a = i ? .95 * t : -.35 * t; f = i ? 0 : 1.7 * t; }
    else if (o.gang === 'steigt') { const t = o.sprungT ?? 1; if (vorn) { a = (.7 + .15 * Math.sin(zeit * 6 + i)) * t; f = 1.5 * t; } else a = .5 * t; }
    else if (o.gang === 'grast' && vorn) a = i ? .2 : -.12; else if (o.gang === 'steht') { a = [0, .02, -.03, .05][i]; if (i === 3) f = .12 * (Math.sin(zeit * .13 + (f0.bild.name?.length || 1)) > .3 ? 1 : 0); }
    const b = B[i]; if (vorn) { dreh(b, a + f * .22); dreh(b + 1, -f); dreh(b + 2, -f * .55 - Math.min(0, a) * .3); } else { dreh(b, a * .85 + f * .5); dreh(b + 1, -f * .75 + a * .1); dreh(b + 2, f * .78); dreh(b + 3, -f * .7 - Math.min(0, a) * .25); }
  }
  const w = ph * Math.PI * 2;
  if (T) { hoch = Math.abs(Math.sin(w + .6)) * T.wipp; if (o.gang === 'schritt') { hals = Math.sin(w * 2) * .05; kopf = -hals * .4; } if (o.gang === 'galopp') { neig = Math.sin(w + 1.1) * .085; hoch = (Math.sin(w - .7) * .5 + .5) * T.wipp * 1.6; hals = -neig * .9 - .16; kopf = .1; } if (o.gang === 'renn') { neig = Math.sin(w + 1.1) * .1; hoch = (Math.sin(w - .7) * .5 + .5) * T.wipp * 1.4 - .035; hals = -neig * .8 - .34; kopf = .2; } if (o.gang === 'trab') { hals = .02; } if (o.gang === 'piaffe' || o.gang === 'spanisch') { hals = .14; kopf = -.42; } }
  if (o.gang === 'steht') { hals = Math.sin(zeit * .5 + 1) * .03 - .04; kopf = Math.sin(zeit * .37) * .05; } if (o.gang === 'grast') { hals = -1.18 + Math.sin(zeit * .7) * .04; kopf = .32 + Math.sin(zeit * 5) * .025; hoch = -.02; }
  if (o.gang === 'sprung') { const t = o.sprungT ?? .5; neig = misch(.42, -.36, glatt(.15, .85, t)); hals = -.25 + .1 * t - neig * .4; kopf = .15; } if (o.gang === 'verbeugen') { const t = o.sprungT ?? 1; neig = -.36 * t; hoch = -.2 * t; hals = -.85 * t; kopf = -.25 * t; } if (o.gang === 'steigt') { const t = o.sprungT ?? 1; neig = .75 * t; hoch = .28 * t; hals = -.25 * t; kopf = -.2 * t; }
  hals += o.kopf || 0; dreh(0, neig + (o.steig || 0), 0, 0); k[0].position.y = PK[0][1][1] + hoch + atem; const s = o.seit || 0; dreh(1, hals * .55 + atem, s * .5); dreh(2, hals * .45, s * .5); dreh(3, kopf, s * .4);
  const sw = Math.sin(zeit * 1.3 + (f0.bild.name?.length || 0)) * .12 + (Math.sin(zeit * .41) > .8 ? Math.sin(zeit * 9) * .35 : 0), tr = o.gang === 'renn' ? -1.05 : o.gang === 'galopp' ? -.75 : o.gang === 'trab' ? -.35 : o.gang === 'sprung' || o.gang === 'steigt' ? -.6 : o.gang === 'schritt' ? -.08 : 0; dreh(4, tr, 0, sw * .5); dreh(5, tr * .55 + Math.sin(w) * .06, 0, sw); dreh(6, tr * .3, 0, sw * 1.2);
  if (o.gang === 'verbeugen') for (const i of [13, 17]) k[i].rotation.z -= neig * .9; if (o.gang === 'steigt') for (const i of [13, 17]) { k[i].rotation.z = -.25 * (o.sprungT ?? 1); k[i + 1].rotation.z = -.45 * (o.sprungT ?? 1); k[i + 2].rotation.z = .1; }
}
