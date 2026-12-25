// Wie sich Menschen bewegen: Mimik und Blick, Griffe, Haltungen mit Füßen am Boden, Sitz im Sattel, Dinge in der Hand. Der Körper steht in 2c-mensch.ts.
// Gelenke werden über Zielpunkte gerechnet: Knöchel und Handgelenk bekommen einen Ort, Knie und Ellbogen folgen. Alle Orte in Metern der Grundform.

type Miene = 'ruhig' | 'freut' | 'lacht' | 'staunt' | 'sorgt' | 'traurig' | 'streng';
type Griff = 'locker' | 'offen' | 'greift' | 'haelt' | 'zeigt' | 'faust';
type Haltung = 'steht' | 'geht' | 'reitet' | 'arbeitet' | 'winkt' | 'sitzt' | 'jubelt' | 'tisch' | 'trinkt' | 'liest' | 'fegt' | 'traegt' | 'eimer' | 'haemmert' | 'betet' | 'singt' | 'zeigt' | 'schreibt' | 'lehnt';
/** Um so viel stellt man eine sitzende Figur tiefer, in Welteinheiten: Die Sohlen liegen beim Sitzen so hoch über dem Fußpunkt der Figur. */
const SITZ_TIEF = .15;

// ---------------------------------------------------------------- Mimik

/** Je Miene die Werte aus uMi (siehe MENSCH_VS), dazu Kopf heben, Kopf neigen, Schultern heben, Brust aufrichten. Längen in Metern. */
const MIENEN: Record<Miene, number[]> = {
  //        Winkel  oben   unten  breit   Braue: innen außen Bogen zus.  Lid auf unten Wange schräg  Blick re. hoch Röte Falte  Form Pup. Dicke Zähne   Kopf  Seite Schult. Brust
  ruhig:   [.0085, 0, 0, .0325,            0, 0, 0, 0,                   1, .04, .2, 0,               0, 0, 0, 0,                .7, .45, 1.1, .0075,     0, 0, 0, 0],
  freut:   [.0165, .0016, .0088, .0405,    .0045, .0035, .0025, 0,       .96, .36, .95, 0,            0, 0, .35, 0,              .62, .5, 1.1, .0085,     .05, .05, .1, .03],
  lacht:   [.0155, .0045, .029, .0415,     .0105, .0065, .004, 0,        0, .95, 1.4, 0,             0, 0, .7, 0,               .55, .5, 1.1, .0088,     .15, .09, .35, .05],
  staunt:  [-.001, .0085, .0205, .0195,    .0165, .0135, .005, 0,        1.34, 0, -.15, 0,            0, .04, 0, .5,             .5, .34, 1.1, .0055,     .06, 0, .3, .06],
  sorgt:   [-.0085, .0008, .0038, .0265,   .0145, -.0045, -.002, .003,   .9, .16, -.2, -.2,           0, .02, 0, .85,            .8, .5, 1.1, .006,       -.03, .1, .35, -.05],
  traurig: [-.0135, 0, 0, .0265,           .0125, -.0085, -.001, .002,   .66, .06, -.3, -.24,         0, -.3, .1, .4,            .8, .55, 1.05, 0,        -.2, .07, -.25, -.12],
  streng:  [-.0075, 0, 0, .0305,           -.0155, .0075, -.001, .005,   .72, .26, -.1, .36,          0, .03, 0, 0,              .8, .4, 1.3, 0,          -.07, 0, .1, .04],
};
/** Zeigefinger, übrige Finger (Bogen im Winkel), Daumen eingeschlagen, Spreizung. */
const GRIFFE: Record<Griff, V4> = { locker: [.55, .85, .3, .1], offen: [.12, .16, -.25, .55], greift: [3.6, 3.8, 1.2, -.12], haelt: [1.9, 2.0, 1.0, 0], zeigt: [.06, 4.0, 1.5, 0], faust: [4.2, 4.3, 1.65, -.12] };
type V4 = [number, number, number, number];
interface MenschLeben {
  t: number; neu: boolean; v: number[]; ky: number; kz: number; ay: number; az: number; kw: number;
  haltung: string; alt: THREE.Quaternion[] | null; altP: THREE.Vector3; misch: number;
  sitz: SitzStand | null; ding: string; dinge: THREE.Object3D[]; schwung: V3;
}
const neuesLeben = (): MenschLeben => ({ t: -1, neu: true, v: MIENEN.ruhig.slice(), ky: 0, kz: 0, ay: 0, az: 0, kw: 0, haltung: '', alt: null, altP: new THREE.Vector3(), misch: 1, sitz: null, ding: '', dinge: [], schwung: [0, 0, 0] });
const mw = (f: MenschFigur) => f.stoffe.userData.u as FellWerte, MA = new THREE.Vector3(), MB = new THREE.Vector3(), MC = new THREE.Vector3(), MM = new THREE.Matrix4(), MQ = new THREE.Quaternion(), ME = new THREE.Euler();
const menschSaat = (f: MenschFigur) => (f.bild.jacke.charCodeAt(1) * 7 + f.bild.haar.charCodeAt(2) * 13 + f.bild.haut.charCodeAt(3) * 5) % 97;
/** Gesicht, Blinzeln, Blick und Sprechen. Läuft am Ende jeder Haltung und legt sich auf Kopf, Hals und Schultern. Das erste Mal ohne Übergang, damit Standbilder stimmen. */
function mimik(f: MenschFigur, zeit: number) {
  const L = f.leben, k = f.knochen, dt = L.neu ? 1 : klemm(zeit - L.t, 0, .1), saat = menschSaat(f), z = MIENEN[f.miene.art] || MIENEN.ruhig, r = MIENEN.ruhig, st = klemm(f.miene.st, 0, 1), zieh = 1 - Math.exp(-dt * 11), V = L.v, erst = L.neu; L.t = zeit; L.neu = false;
  for (let i = 0; i < 24; i++) V[i] += (misch(r[i], z[i], st) - V[i]) * (erst ? 1 : zieh);
  // Blick: Ziel im Raum des Halses, Augen sofort, Kopf hinterher
  let gy = 0, gz = 0, ziel = 0; if (f.blickZu) { k[2].updateWorldMatrix(true, false); const d = MA.set(...f.blickZu).applyMatrix4(MM.copy(k[2].matrixWorld).invert()).sub(MB.set(0, .19, 0)), y = Math.atan2(-d.z, d.x); if (Math.abs(y) < 2.3) { gy = y; gz = Math.atan2(d.y, Math.hypot(d.x, d.z)); ziel = 1; } }
  const s0 = Math.floor(zeit / 1.9 + saat), ruhe = erst || ziel ? 0 : 1, sy = (rausch(s0) - .5) * .5 * ruhe, sz = (rausch(s0 + 31) - .5) * .16 * ruhe, zk = erst ? 1 : 1 - Math.exp(-dt * 5), za = erst ? 1 : 1 - Math.exp(-dt * 26);
  L.kw += (ziel - L.kw) * zk; L.ky += (klemm(gy, -1.1, 1.1) * .82 - L.ky) * zk; L.kz += (klemm(gz, -.5, .5) * .75 - L.kz) * zk; const kopf = k[3].rotation; kopf.y = misch(kopf.y, L.ky, L.kw); kopf.z = misch(kopf.z, L.kz, L.kw); kopf.z += V[20]; kopf.x += V[21] * (saat % 2 ? 1 : -1);
  L.ay += (klemm(ziel ? -(gy - kopf.y) : -sy, -.5, .5) - L.ay) * za; L.az += (klemm(ziel ? gz - kopf.z : sz, -.38, .38) - L.az) * za;
  k[1].rotation.z += V[23]; const heb = V[22] * .03; k[4].position.y = MK[4][1][1] - MK[1][1][1] + heb; k[7].position.y = k[4].position.y;
  // Lidschlag etwa alle drei Sekunden, beim Sprechen bewegt sich der Mund in Silben
  const n = zeit / 3.3 + saat * .37, slot = Math.floor(n), auf = (n - slot) * 3.3 - rausch(slot + saat) * 2.7, bl = erst ? 0 : auf > 0 && auf < .2 ? Math.sin(Math.min(1, auf / .2) * Math.PI) : 0, sp = klemm(f.spricht, 0, 1), si = sp * (.25 + .75 * Math.abs(Math.sin(zeit * 8.7 + saat))) * (.55 + .45 * Math.sin(zeit * 3.1 + saat)), fern = f.fein === 2 ? 0 : 1, alt = f.bild.alt ? .07 : 0, M = mw(f).uMi.value as THREE.Vector4[];
  M[0].set(V[0] * (1 + .12 * fern), (V[1] + si * .0028) * (1 + .12 * fern), (V[2] + si * .0125) * (1 + .15 * fern), V[3] * (1 + .1 * fern) * (1 - .16 * si * (.5 + .5 * Math.sin(zeit * 5.3)))); const br = .0016 * sp * Math.sin(zeit * 2.3 + saat);
  M[1].set(V[4] * (1 + .25 * fern) + br, V[5] * (1 + .25 * fern) + br, V[6], V[7]); M[2].set(misch(V[8] - alt * (V[8] > .5 ? 1 : 0), 0, bl), V[9], V[10], V[11] * (1 - bl)); M[3].set(klemm(V[12] + L.ay, -.55, .55), klemm(V[13] + L.az, -.45, .42), V[14], V[15]); M[4].set(V[16], V[17], V[18] * (f.bild.bart ? 1.3 : 1) + .35 * fern, V[19]);
  if (sp) { kopf.z += Math.sin(zeit * 2.9 + saat) * .025 * sp; kopf.x += Math.sin(zeit * 1.7) * .02 * sp; }
}
/** Punkte des Gesichts in Kopfmaßen (Meter): so, wie der Shader sie gerade zeichnet. Für Prüfungen. */
function gesichtPunkte(f: MenschFigur): { mundwinkel: number; oberlippe: number; unterlippe: number; mundbreite: number; braueInnen: number; braueAussen: number; lidOben: number; lidUnten: number } {
  const M = mw(f).uMi.value as THREE.Vector4[], l = (w: number) => Math.sin(w) * LID_R[1]; return { mundwinkel: MUND_Y + M[0].x, oberlippe: MUND_Y + M[0].y, unterlippe: MUND_Y - M[0].z, mundbreite: M[0].w * 2, braueInnen: 1.6895 + M[1].x, braueAussen: 1.6895 + M[1].y, lidOben: AUGE_ORT[1] + l(lidOben(0, M[2].x, M[2].y, M[2].w)), lidUnten: AUGE_ORT[1] + l(lidUnten(0, M[2].y)) };
}

// ---------------------------------------------------------------- Gelenke über Zielpunkte

const GQ = Array.from({ length: 16 }, () => new THREE.Quaternion()), GP = Array.from({ length: 16 }, () => new THREE.Vector3()), X1 = new THREE.Vector3(), Y1 = new THREE.Vector3(), Z1 = new THREE.Vector3(), B1 = new THREE.Matrix4(), Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion();
/** Lage eines Knochens im Raum der Figur, ohne Größe und Kopfmaß. */
function knochenLage(f: MenschFigur, i: number) { const e = MK[i][0], b = f.knochen[i]; if (e < 0) { GQ[i].copy(b.quaternion); GP[i].copy(b.position); return; } knochenLage(f, e); GP[i].copy(b.position).applyQuaternion(GQ[e]).add(GP[e]); GQ[i].copy(GQ[e]).multiply(b.quaternion); }
/** Drehung, die die Achse a (in Ruhe) nach X legt und die Beugeachse nach Z. */
function achsenDrehung(ziel: THREE.Quaternion, a: V3, quer: V3, X: THREE.Vector3, Z: THREE.Vector3) { const x = X1.set(...a).normalize(), z = Z1.set(...quer).addScaledVector(x, -punktV(quer, [x.x, x.y, x.z])).normalize(), y = Y1.crossVectors(z, x); Q1.setFromRotationMatrix(B1.makeBasis(x, y, z)).invert(); y.crossVectors(Z, X); return ziel.setFromRotationMatrix(B1.makeBasis(X, y, Z)).multiply(Q1); }
const GE = new THREE.Vector3(), GN = new THREE.Vector3(), GO = new THREE.Vector3(), GU = new THREE.Vector3(), GL = new THREE.Vector3(), abstandMK = (a: number, b: number): V3 => [MK[b][1][0] - MK[a][1][0], MK[b][1][1] - MK[a][1][1], MK[b][1][2] - MK[a][1][2]];
/** Arm oder Bein: i ist Schulter oder Hüfte, ziel der Ort von Handgelenk oder Knöchel, pol die Richtung, in die Ellbogen oder Knie zeigen. */
function glied(f: MenschFigur, i: number, ziel: V3, pol: V3) {
  const a = abstandMK(i, i + 1), b = abstandMK(i + 1, i + 2), la = Math.hypot(...a), lb = Math.hypot(...b), vz = i < 10 ? 1 : -1; knochenLage(f, i); const P = GP[i], e = GE.set(...ziel).sub(P), d = klemm(e.length(), Math.abs(la - lb) + .02, (la + lb) * .9985); e.normalize(); const q = GN.set(...pol); q.addScaledVector(e, -q.dot(e)).normalize(); const x = (la * la - lb * lb + d * d) / (2 * d), h = Math.sqrt(Math.max(0, la * la - x * x));
  GU.copy(e).multiplyScalar(x).addScaledVector(q, h).divideScalar(la); GL.copy(e).multiplyScalar(d - x).addScaledVector(q, -h).divideScalar(lb); GO.crossVectors(q, e).multiplyScalar(vz).normalize();
  achsenDrehung(Q2, a, [0, 0, 1], GU, GO); f.knochen[i].quaternion.copy(GQ[MK[i][0]]).invert().multiply(Q2); achsenDrehung(MQ, b, [0, 0, 1], GL, GO); f.knochen[i + 1].quaternion.copy(Q2).invert().multiply(MQ); GQ[i + 1].copy(MQ);
}
/** Hand drehen: Finger zeigen nach vorn, der Daumen nach daumen. */
function handDreh(f: MenschFigur, rechts: boolean, vorn: V3, daumen: V3) { const i = rechts ? 6 : 9, s = rechts ? 1 : -1; knochenLage(f, i - 1); const X = GU.set(...vorn).normalize(), D = GL.set(...daumen); D.addScaledVector(X, -D.dot(X)).normalize(); const Z = GO.crossVectors(X, D); achsenDrehung(MQ, [HAND.U[0], HAND.U[1], HAND.U[2] * s], kreuzV([HAND.U[0], HAND.U[1], HAND.U[2] * s], [HAND.V[0], HAND.V[1], HAND.V[2] * s]), X, Z); f.knochen[i].quaternion.copy(GQ[i - 1]).invert().multiply(MQ); }
/** Fuß drehen: neig hebt die Spitze, aussen dreht sie weg von der Mitte. */
function fussDreh(f: MenschFigur, rechts: boolean, neig: number, aussen = .1, kipp = 0) { const i = rechts ? 12 : 15; knochenLage(f, i - 1); f.knochen[i].quaternion.copy(GQ[i - 1]).invert().multiply(MQ.setFromEuler(ME.set(kipp, rechts ? -aussen : aussen, neig, 'YZX'))); }
/** Fuß auf den Boden: x und z der Knöchel, hoch der Abstand der Sohle vom Boden, neig hebt die Spitze. */
function fuss(f: MenschFigur, rechts: boolean, x: number, z: number, hoch = 0, neig = 0, aussen = .1, knie: V3 = [1, 0, 0]) { const s = rechts ? 1 : -1; glied(f, rechts ? 10 : 13, [x, .09 + hoch + Math.max(0, neig) * .02, z * s], [knie[0], knie[1], knie[2] * s + .06 * s]); fussDreh(f, rechts, neig, aussen); }
function arm(f: MenschFigur, rechts: boolean, ziel: V3, pol: V3, g?: Griff, vorn?: V3, daumen?: V3) { const s = rechts ? 1 : -1; glied(f, rechts ? 4 : 7, ziel, [pol[0], pol[1], pol[2] * s]); if (vorn) handDreh(f, rechts, vorn, daumen || [0, 1, 0]); else f.knochen[rechts ? 6 : 9].rotation.set(0, 0, 0); if (g) f.hand(rechts, g); }
/** Mitte der geschlossenen Faust in der Grundform: hier liegen Zügel und Stiele. */
const FAUST_M: V3 = (() => { const p = plusV(plusV(HAND.W, HAND.U, HAND.B + .006), HAND.N, HAND.L / 3.7); return plusV(p, HAND.V, .002); })();
/** Weltpunkt, an dem der Zügel in die Faust läuft. */
function zuegelHand(f: MenschFigur, rechts: boolean, aus: THREE.Vector3): THREE.Vector3 { const s = rechts ? 1 : -1, q = plusV(FAUST_M, HAND.V, -.026), i = rechts ? 6 : 9; return f.knochen[i].localToWorld(aus.set(q[0] - MK[i][1][0], q[1] - MK[i][1][1], q[2] * s - MK[i][1][2])); }
/** Wie stark Ellbogen, Hüfte und Knie gebeugt sind: danach werfen die Kleider Falten. */
function faltenStand(f: MenschFigur) { const w = (i: number) => 2 * Math.acos(Math.min(1, Math.abs(f.knochen[i].quaternion.w))); (mw(f).uFa.value as THREE.Vector4).set(klemm(w(5) / 1.7, 0, 1), klemm(w(8) / 1.7, 0, 1), klemm(Math.max(w(10), w(13)) / 1.3, 0, 1), klemm(Math.max(w(11), w(14)) / 1.3, 0, 1)); }

// ---------------------------------------------------------------- Haltungen

/** Alles, was eine Haltung braucht. d setzt einen Knochen direkt: hoch, seit, dreh. w ist der Schrittwinkel, t die Zeit. */
interface HaltungsLage { f: MenschFigur; k: THREE.Bone[]; t: number; p: number; d(i: number, z: number, x?: number, y?: number): void; steh(breit?: number, vor?: number): void; sitz(tief?: number, vor?: number): void }
const HALTUNG: Record<Haltung, (o: HaltungsLage) => void> = {
  steht({ f, t, d, steh }) { const at = Math.sin(t * 1.7 + f.bild.jacke.charCodeAt(2)); steh(); d(4, .02 * at, .07); d(5, .2); d(7, -.02 * at, -.07); d(8, .2); },
  geht({ f, k, p, d }) {
    const w = p * Math.PI * 2, c = Math.cos(w), s = Math.sin(w); k[0].position.y = .93 - .02 * Math.cos(2 * w - .6); d(0, -.05, .025 * s, .1 * c); d(1, .02, -.02 * s, -.17 * c); k[3].rotation.y += .07 * c;
    for (const r of [true, false]) { const q0 = p + (r ? 0 : .5), q = q0 - Math.floor(q0), D = .6, W = .37; if (q < D) { const u = q / D, a = glatt(.62, 1, u); fuss(f, r, W * (1 - 2 * u) + a * .03, .1, a * .085, .32 * (1 - glatt(0, .18, u)) - a * .75, .1); } else { const u = (q - D) / (1 - D), g = u * u * (3 - 2 * u); fuss(f, r, -W + .03 + (2 * W - .03) * g, .1, .085 * (1 - u) ** 2 + .09 * Math.sin(u * Math.PI), misch(-.75, .32, glatt(0, .85, u)), .1); } }
    d(4, -c * .48, .07); d(5, .38 + c * -.14); d(7, c * .48, -.07); d(8, .38 + c * .14);
  },
  reitet({ f, p, t }) { sitzKern(f, { gang: 'schritt', phase: p }, t, 0); },
  arbeitet({ f, k, t, d, steh }) { const s = Math.sin(t * 3.4), v = s * .5 + .5; k[0].position.y = .86; k[0].position.x = -.05; d(0, -.3 - .1 * v); d(1, -.22 - .12 * v); k[3].rotation.z += .16; steh(.13, .16); arm(f, true, [.5 + .1 * s, .92 - .12 * v, .1], [-.6, -.3, 1], 'greift', [.6, -.7, -.1], [.7, .6, 0]); arm(f, false, [.38 + .08 * s, .78 - .1 * v, .06], [-.7, .1, 1], 'greift', [.6, -.7, .1], [.7, .6, 0]); },
  winkt({ f, t, d, steh }) { steh(); d(4, 0, .07); const s = Math.sin(t * 7); arm(f, true, [.1, 1.66, .42 + s * .05], [-.2, -1, 1], 'offen', [.05, 1, .12 + s * .32], [.1, .1, -1]); d(7, 0, -.07); d(8, .2); d(1, .02, -.03); },
  sitzt({ f, t, sitz }) { sitz(); const s = Math.sin(t * 1.1) * .004; for (const r of [true, false]) arm(f, r, [.34, 1.045 + s, r ? .13 : -.11], [-.5, -.7, .9], 'locker', [.9, -.25, r ? -.35 : .35], [.1, 1, r ? -.7 : .7]); },
  jubelt({ f, k, t, d, steh }) { const s = Math.abs(Math.sin(t * 6)); k[0].position.y = .95 + s * .09; d(1, .1); k[3].rotation.z += .12; for (const r of [true, false]) { const v = r ? 1 : -1; fuss(f, r, 0, .11, Math.max(0, s * .09 - .02), -s * .5); arm(f, r, [.02, 1.86 + s * .03, (.32 + .05 * s) * v], [0, -.3, 1], 'faust', [0, 1, .12 * v], [.2, 0, -v]); } void steh; },
  tisch({ f, t, sitz, k }) { sitz(0, -.1); k[3].rotation.z -= .04; const s = Math.sin(t * .9) * .01; arm(f, true, [.44, 1.13, .02], [-.3, -.5, 1], 'locker', [.35, -.12, -1], [.4, 1, 0]); arm(f, false, [.4 + s, 1.13, -.1], [-.3, -.5, 1], 'locker', [.5, -.12, .9], [.4, 1, 0]); },
  trinkt({ f, t, sitz, k }) { const u = (t * .16) % 1, m = glatt(.12, .3, u) * glatt(.72, .56, u), n = glatt(.3, .38, u) * glatt(.6, .5, u); sitz(0, -.08); k[3].rotation.z += .2 * n; k[3].rotation.y *= 1 - m; arm(f, true, [misch(.44, .25, m), misch(1.16, 1.462, m), misch(.14, .085, m)], [-.3, -.8, 1], 'haelt', [misch(.8, .1, m), misch(-.05, .55, m), misch(-.5, -.85, m)], [-.55 * n - .1 * m, 1, .25 * m]); arm(f, false, [.4, 1.13, -.09], [-.3, -.5, 1], 'locker', [.5, -.12, .9], [.4, 1, 0]); },
  liest({ f, t, sitz, k }) { sitz(0, -.03); const s = Math.sin(t * .8) * .006, b = (t * .11) % 1, um = glatt(.86, .9, b) * glatt(.99, .95, b); k[3].rotation.z -= .3; k[3].rotation.y = Math.sin(t * 1.3) * .05; arm(f, true, [.31, 1.12 + s + um * .05, .125 - um * .1], [-.3, -.9, .7], 'haelt', [.75, .35, -.55], [-.2, 1, .5]); arm(f, false, [.31, 1.12 + s, -.125], [-.3, -.9, .7], 'haelt', [.75, .35, .55], [-.2, 1, -.5]); },
  fegt({ f, k, t, d, steh }) { const s = Math.sin(t * 2.6), c = Math.cos(t * 2.6); k[0].position.set(-.02, .91, 0); d(0, -.1, .04 * s, .2 * s); d(1, -.16, 0, .28 * s); k[3].rotation.z += .1; k[3].rotation.y = -.3 * s; steh(.13, .13); const fu: V3 = [.6, .015 + Math.max(0, c) * .05, .16 - .34 * s], ob: V3 = [.3, 1.24, -.07 - .05 * s], g = normV(plusV(ob, fu, -1)); stiel(f, true, plusV(ob, g, -.42), g, [-.4, -.6, 1]); stiel(f, false, plusV(ob, g, -.04), g, [-.4, -.3, 1]); },
  traegt({ f, t, d, steh }) { const s = Math.sin(t * 1.5) * .004; steh(); d(0, .03); d(1, .09); for (const r of [true, false]) arm(f, r, [.3, 1.05 + s, r ? .185 : -.185], [-.7, -.8, .6], 'haelt', [1, .05, r ? -.35 : .35], [0, 1, r ? .5 : -.5]); },
  eimer({ f, t, d, steh }) { steh(); d(0, 0, -.03); d(1, 0, -.09); d(3, -.02, .08); arm(f, true, [.03, .83, .3], [-1, 0, .3], 'greift', [0, -1, .08], [1, 0, 0]); arm(f, false, [.02, .98, -.42], [-1, .1, .5], 'offen', [.1, -.8, -.6], [1, .1, 0]); void t; },
  haemmert({ f, k, t, d, steh }) { const u = (t * 1.15) % 1, h = u < .62 ? glatt(0, .55, u) : 1 - ((u - .62) / .13), hoch = klemm(u > .75 ? .0 + .05 * Math.sin((u - .75) * 12) : h, 0, 1); k[0].position.set(-.03, .905, 0); d(0, -.1 + hoch * .06, 0, -.1); d(1, -.24 + hoch * .22, 0, -.1 + hoch * -.2); k[3].rotation.z -= .06; k[3].rotation.y = .1; steh(.13, .14); arm(f, true, [misch(.42, .16, hoch), misch(1.02, 1.6, hoch), misch(.1, .28, hoch)], [-.6, -.7, 1], 'greift', [misch(.85, .3, hoch), misch(-.35, .75, hoch), misch(-.25, .1, hoch)], [misch(.55, -.75, hoch), misch(.85, .6, hoch), 0]); arm(f, false, [.42, 1.0, -.06], [-.4, -.5, 1], 'greift', [.9, -.2, .3], [0, 1, 0]); },
  betet({ f, t, d, k, steh }) { steh(.085); d(1, -.05); k[3].rotation.set(0, 0, -.26); const s = Math.sin(t * 1.2) * .003; for (const r of [true, false]) { arm(f, r, [.235, 1.2 + s, r ? .032 : -.032], [-.4, -.7, 1], 'offen', [.55, .85, r ? -.04 : .04], [-.8, .5, 0]); hand4(f, r, [.0, .0, -.35, -.25]); } },
  singt({ f, t, d, k, steh }) { steh(.1); d(1, .05 + .015 * Math.sin(t * 1.4)); k[3].rotation.z += .05; k[3].rotation.x += .03 * Math.sin(t * .9); if (!f.spricht) f.leben.v[2] = Math.max(f.leben.v[2], .012 + .008 * Math.sin(t * 2.1)); for (const r of [true, false]) arm(f, r, [.31, 1.2, r ? .125 : -.125], [-.3, -.9, .7], 'haelt', [.75, .35, r ? -.55 : .55], [-.2, 1, r ? .5 : -.5]); },
  zeigt({ f, t, d, k, steh }) { steh(); const s = Math.sin(t * 1.6) * .01; d(1, 0, 0, -.12); k[3].rotation.y = -.22; arm(f, true, [.47, 1.4 + s, .3], [-.2, -1, .5], 'zeigt', [1, .06, .16], [.05, 1, -.1]); d(7, .1, -.1); d(8, .3); },
  schreibt({ f, t, d, k, steh }) { steh(.1, .05); const x = (t * .22) % 1, zz = misch(-.06, .34, x), y = 1.5 + Math.sin(t * 9) * .018 - .06 * (Math.floor(t * .22) % 3), ab = glatt(.93, 1, x); d(1, .03, 0, -.12 - zz * .4); k[3].rotation.z += .1; k[3].rotation.y = -.1 - zz * .7; arm(f, true, [.42 - ab * .08, y, zz + .02], [-.2, -.8, 1], 'haelt', [.7, .55, -.1], [-.1, .4, -1]); d(7, .05, -.1); d(8, .7); d(9, 0, .3); },
  lehnt({ f, k, t, d }) { const at = Math.sin(t * 1.4) * .012; k[0].position.set(-.12, .9, 0); d(0, .14); d(1, .03 + at); k[3].rotation.z -= .1; fuss(f, true, .1, .09, 0, 0, .16); fuss(f, false, .22, -.0, 0, 0, -.1, [1, 0, -.3]); arm(f, true, [.19, 1.15, -.045], [-.4, -.6, 1], 'haelt', [-.3, .12, -1], [.3, 1, 0]); arm(f, false, [.215, 1.2, .045], [-.4, -.6, 1], 'haelt', [-.35, .05, 1], [.3, 1, 0]); },
};
const hand4 = (f: MenschFigur, rechts: boolean, v: V4) => { (mw(f).uHa.value as THREE.Vector4[])[rechts ? 0 : 1].set(...v); };
/** Faust um einen Stiel: ort ist die Mitte der Faust, richt zeigt nach oben entlang des Stiels. */
function stiel(f: MenschFigur, rechts: boolean, ort: V3, richt: V3, pol: V3) { const s = rechts ? 1 : -1; let vorn = normV([1, 0, -.35 * s]); vorn = normV(plusV(vorn, richt, -punktV(vorn, richt))); const N = kreuzV(richt, vorn), M: V3 = [HAND.U[0], HAND.U[1], HAND.U[2]], F = plusV(FAUST_M, HAND.W, -1), u = punktV(F, M), v = punktV(F, HAND.V), n = punktV(F, HAND.N) * s; arm(f, rechts, plusV(plusV(plusV(ort, vorn, -u), richt, -v), N, -n), pol, 'greift', vorn, richt); }
/** Was eine Haltung in der Hand oder vor sich hat. */
const HALTUNG_DING: Partial<Record<Haltung, DingArt>> = { fegt: 'besen', traegt: 'korb', eimer: 'eimer', haemmert: 'hammer', trinkt: 'becher', liest: 'buch', singt: 'buch', schreibt: 'kreide' };
const SITZEND: ReadonlySet<Haltung> = new Set<Haltung>(['sitzt', 'tisch', 'trinkt', 'liest']);
/** Stellt alle Knochen. Wechselt die Haltung, blendet sie in einem Drittel einer Sekunde über. */
function stelleMensch(f: MenschFigur, h: Haltung, phase: number, zeit: number) {
  const L = f.leben, k = f.knochen, saat = f.bild.haar.charCodeAt(3), wechsel = L.haltung !== h; if (wechsel) { if (!L.neu && Math.abs(zeit - L.t) < .5) { L.alt = k.map(b => b.quaternion.clone()); L.altP.copy(k[0].position); L.misch = 0; } else L.alt = null; L.haltung = h; nimm(f, HALTUNG_DING[h]); if (!['fegt', 'reitet'].includes(h)) { f.hand(true, 'locker'); f.hand(false, 'locker'); } }
  const dt = klemm(zeit - L.t, 0, .1), at = Math.sin(zeit * 1.7 + f.bild.jacke.charCodeAt(2)) * .02, alt = f.bild.alt ? -.12 : 0, d = (i: number, z: number, x = 0, y = 0) => { k[i].rotation.set(x + (i === 4 ? .24 : i === 7 ? -.24 : 0), y, z); if (i === 1) k[1].rotation.z += alt; };
  k[0].position.set(0, .95, 0); for (let i = 0; i < 16; i++) d(i, 0); d(1, at * .5); d(3, Math.sin(zeit * .6) * .04 - alt * .85, 0, Math.sin(zeit * .37 + saat) * .25);
  HALTUNG[h]({ f, k, t: zeit, p: phase, d, steh: (breit = .1, vor = 0) => { const b = k[0]; if (!vor && b.position.y === .95) { const g = Math.sin(zeit * .43 + saat); b.position.set(0, .942, g * .014); b.rotation.x = -g * .02; } fuss(f, true, -.01 - vor, breit); fuss(f, false, -.01 + vor, breit); }, sitz: (tief = 0, vor = 0) => { k[0].position.set(-.02, .95 - tief, 0); d(0, .04 + vor); d(1, at * .5 - .02); for (const r of [true, false]) { const s = r ? 1 : -1; glied(f, r ? 10 : 13, [.4 + (r ? .03 : -.03), SITZ_TIEF / f.mass + .09, .115 * s], [.4, 1, .12 * s]); fussDreh(f, r, 0, .12); } } });
  if (L.alt) { L.misch = Math.min(1, L.misch + dt / .33); const w = glatt(0, 1, L.misch); k.forEach((b, i) => { b.quaternion.copy(MQ.copy(L.alt![i]).slerp(b.quaternion, w)); }); k[0].position.lerpVectors(MC.copy(L.altP), MB.copy(k[0].position), w); if (L.misch >= 1) L.alt = null; }
  const sch = mw(f).uSch.value as THREE.Vector3; if (h === 'geht') sch.set(-.012 - .008 * Math.cos(phase * 12.57), 0, .03 * Math.sin(phase * 6.283 - .8)); else if (h !== 'reitet') sch.set(0, 0, .003 * Math.sin(zeit * 1.1)); if (h !== 'reitet') faltenStand(f); mimik(f, zeit);
}

// ---------------------------------------------------------------- Dinge in der Hand

type DingArt = 'besen' | 'korb' | 'eimer' | 'hammer' | 'becher' | 'buch' | 'kreide';
const dingForm = new Map<DingArt, THREE.Group>();
/** Baut ein Ding in Metern. Was in der Faust steckt, liegt mit dem Griff im Ursprung, y zeigt zum Daumen, x in Richtung der Finger. */
function dingBau(a: DingArt): THREE.Group {
  let g = dingForm.get(a); if (g) return g; const F = new Form(), alt = FEIN; FEIN = 2; // sonst fielen auf niedriger Stufe die kleinen Flächen weg
  if (a === 'besen') { F.stab('glatt', '#b98a58', [0, .46, 0], [0, -.64, 0], .0125, 8); F.kasten('glatt', '#8a5a34', -.032, -.68, -.135, .064, .05, .27); for (let i = 0; i < 11; i++) F.latte('stroh', i % 2 ? '#d9b867' : '#c8a452', [0, -.66, (i / 10 - .5) * .24], [(i % 3 - 1) * .022, -.83, (i / 10 - .5) * .31], .05, .036); }
  if (a === 'hammer') { F.stab('glatt', '#a9774a', [0, -.08, 0], [0, .25, 0], .013, 8); F.kasten('metall', '#6a6e74', -.062, .225, -.026, .124, .052, .052); }
  if (a === 'kreide') F.stab('glatt', '#ffffff', [.045, .012, .004], [.098, .05, -.012], .0085, 7);
  if (a === 'becher') { F.dreh('glatt', '#c8643a', 0, -.055, 0, [[.001, 0], [.034, 0], [.038, .012], [.038, .1], [.0345, .1], [.0335, .03], [.001, .03]], 18); F.rohr('glatt', '#c8643a', [[-.036, .032, 0], [-.066, .022, 0], [-.066, -.022, 0], [-.036, -.032, 0]], .006, 6); F.dreh('glatt', '#4a2f1c', 0, .034, 0, [[.034, 0], [.001, .0005]], 14); }
  if (a === 'eimer') { F.dreh('metall', '#8c98a0', 0, -.42, 0, [[.001, 0], [.1, 0], [.135, .27], [.143, .275], [.143, .286], [.13, .286], [.097, .012], [.001, .012]], 22); F.dreh('glatt', '#5f93ad', 0, -.2, 0, [[.122, 0], [.001, .0005]], 18); F.rohr('metall', '#6a6e74', Array.from({ length: 11 }, (_, i) => { const w = i / 10 * Math.PI; return [Math.cos(w) * .139, -.142 + Math.sin(w) * .14, 0] as V3; }), .0055, 6); F.stab('glatt', '#a9774a', [-.045, 0, 0], [.045, 0, 0], .011, 8); }
  if (a === 'korb') { for (let i = 0; i < 6; i++) F.dreh('stroh', i % 2 ? '#c49a58' : '#a97c40', 0, i * .032, 0, [[.128 + i * .0075, 0], [.142 + i * .0075, .016], [.134 + i * .0075, .033]], 20); F.dreh('stroh', '#8f6a38', 0, 0, 0, [[.001, .004], [.128, .004]], 18); F.rohr('stroh', '#a97c40', Array.from({ length: 13 }, (_, i) => { const w = i / 12 * Math.PI; return [0, .17 + Math.sin(w) * .2, Math.cos(w) * .165] as V3; }), .011, 6); for (const [x, z, f] of [[.05, .04, '#c8382c'], [-.05, .05, '#d9a23c'], [.0, -.06, '#b8402e'], [-.06, -.04, '#c8382c'], [.065, -.045, '#8fae4a']] as [number, number, string][]) F.kugel('glatt', f, x, .16, z, .05, .047, 12); }
  if (a === 'buch') { const L = '#7a2f3a'; for (const s of [1, -1]) F.in(0, 0, 0, 0, () => { F.viereck('glatt', L, [-.105, -.004, 0], [.105, -.004, 0], [.105, .03, s * .15], [-.105, .03, s * .15]); for (let i = 0; i < 4; i++) { const h = [.012, .02, .024, .036][i], z0 = i * .045, z1 = z0 + .046; F.viereck('glatt', '#f3ead6', [-.098, h - (i ? .002 : .012), s * z0], [.098, h - (i ? .002 : .012), s * z0], [.098, [.02, .024, .036, .036][i], s * z1], [-.098, [.02, .024, .036, .036][i], s * z1]); } for (let i = 0; i < 8; i++) F.viereck('glatt', '#6b5a48', [-.08 + i * .021, .0385, s * .03], [-.076 + i * .021, .0385, s * .03], [-.076 + i * .021, .0425, s * (i % 3 ? .125 : .1)], [-.08 + i * .021, .0425, s * (i % 3 ? .125 : .1)]); }); }
  g = F.gruppe(); FEIN = alt; if (a === 'eimer') { g.rotation.z = Math.PI / 2; const q = new THREE.Group(); q.add(g); g = q; } g.traverse(o => { (o as unknown as { teilt: boolean }).teilt = true; }); dingForm.set(a, g); return g;
}
/** Legt ein Ding in die Hand oder vor die Brust, oder nimmt es weg. */
function nimm(f: MenschFigur, a?: DingArt) {
  const L = f.leben; if (L.ding === (a || '')) return; for (const o of L.dinge) o.removeFromParent(); L.dinge = []; L.ding = a || ''; if (!a) return; const g = dingBau(a).clone(); g.traverse(o => { (o as unknown as { teilt: boolean }).teilt = true; if (o instanceof THREE.Mesh) schattenAn(o); });
  if (a === 'korb') { g.position.set(.35, 1.03 - MK[1][1][1], 0); g.rotation.z = -.05; f.knochen[1].add(g); } else if (a === 'buch') { g.position.set(.375, 1.185 - MK[1][1][1], 0); g.rotation.z = -.62; f.knochen[1].add(g); }
  else { const m = MK[6][1]; g.position.set(FAUST_M[0] - m[0], FAUST_M[1] - m[1], FAUST_M[2] - m[2]); g.quaternion.setFromRotationMatrix(B1.makeBasis(X1.set(...HAND.U), Y1.set(...HAND.V), Z1.set(...kreuzV(HAND.U, HAND.V)))); f.knochen[6].add(g); }
  L.dinge.push(g);
}

// ---------------------------------------------------------------- Sitz im Sattel

/** Gang und Taktpunkt wie beim Pferd. leicht: Leichttraben (sonst aussitzen). hand: 1 rechte, -1 linke Hand, sonst aus der Neigung. pferd: gibt Bügel, Maul und Rumpfneigung genau vor. */
interface SitzLage { gang: Gang; phase: number; sprungT?: number; steigung?: number; neigung?: number; leicht?: boolean; hand?: 1 | -1; pferd?: PferdFigur }
interface SitzStand { lehn: number; hub: number; zur: number; auf: number; aus: number; gal: number; renn: number; vor: number; hoch: number; hand: number; warte: number; off: number; will: number; mx: number; my: number; mz: number; frisch: boolean; seit: number; tempo: number }
const BUEGEL: V3 = [.12, .945, .385], buegelMerk = new WeakMap<THREE.BufferGeometry, V3>();
/** Trittfläche des rechten Bügels in Pferdemaßen, aus dem Sattelzeug gemessen. */
function buegelOrt(p: PferdFigur): V3 {
  const g = p.sattel.geometry; let r = buegelMerk.get(g); if (r) return r; const P = g.getAttribute('position'), A = g.getAttribute('art'), S = g.getAttribute('skinIndex'); let n = 0, x = 0, z = 0, y = 9; if (P && A && S) for (let i = 0; i < P.count; i++) if (Math.round(A.getX(i)) === 7 && S.getX(i) === 0 && P.getZ(i) > 0 && P.getY(i) < 1.3) { n++; x += P.getX(i); z += P.getZ(i); y = Math.min(y, P.getY(i)); }
  r = n ? [x / n, y + .02, z / n] : BUEGEL; if (n) buegelMerk.set(g, r); return r;
}
/** Setzt die Reiterin in den Sattel. f hängt in sitz des Pferdes, wie reiterAuf es macht. Ort und Drehung der Figur gehören danach dieser Funktion. */
function sitzPose(f: MenschFigur, o: SitzLage, zeit: number, dt = klemm(zeit - f.leben.t, 0, .1)) {
  f.rotation.set(0, 0, 0); f.position.set(0, -.065 - .835 * f.mass * f.scale.y, 0); if (f.leben.haltung !== 'reitet') { f.leben.haltung = 'reitet'; f.leben.alt = null; nimm(f); } sitzKern(f, o, zeit, dt); mimik(f, zeit);
}
/** Um so viel eines Taktes später hebt sich der Rücken des Pferdes, gemessen an der Bewegung der Reiterin. */
const SITZ_TAKT: Partial<Record<Gang, number>> = { schritt: .109, trab: .276, galopp: .126, renn: .063 };
const SITZ_ART: Partial<Record<Gang, { lehn: number; hub: number; zur: number; auf: number; aus: number; gal: number; renn: number; vor: number; hoch: number; tempo: number }>> = {
  steht: { lehn: .02, hub: 0, zur: 0, auf: 0, aus: 0, gal: 0, renn: 0, vor: 0, hoch: 0, tempo: 0 }, schritt: { lehn: .03, hub: 0, zur: 0, auf: 0, aus: 0, gal: 0, renn: 0, vor: 0, hoch: 0, tempo: .15 },
  trab: { lehn: .15, hub: .012, zur: 0, auf: 1, aus: 0, gal: 0, renn: 0, vor: .01, hoch: .01, tempo: .4 }, galopp: { lehn: .1, hub: .012, zur: .01, auf: 0, aus: 0, gal: 1, renn: 0, vor: .03, hoch: .01, tempo: .75 }, renn: { lehn: .92, hub: .07, zur: .125, auf: 0, aus: 0, gal: .45, renn: 1, vor: .13, hoch: -.01, tempo: 1.15 }, sprung: { lehn: .6, hub: .1, zur: .06, auf: 0, aus: 0, gal: 0, renn: 1, vor: .16, hoch: .02, tempo: .8 },
};
function sitzKern(f: MenschFigur, o: SitzLage, zeit: number, dt: number) {
  const L = f.leben, k = f.knochen, W = Math.PI * 2, takt = o.phase + (SITZ_TAKT[o.gang] || 0), ph = takt - Math.floor(takt), art = SITZ_ART[o.gang] || (['toelt', 'piaffe', 'passage', 'spanisch', 'rueck'] as string[]).includes(o.gang) && SITZ_ART.schritt || SITZ_ART.steht!, neu = !L.sitz, neig = o.neigung || 0;
  const S = L.sitz ||= { ...art, hand: 1, warte: 0, off: 0, will: 0, mx: 0, my: 0, mz: 0, frisch: true, seit: 0 }, q = neu ? 1 : 1 - Math.exp(-dt * 8), aussitzen = o.gang === 'trab' && o.leicht === false || ['piaffe', 'passage'].includes(o.gang), zu = (a: keyof typeof art, z: number) => { S[a] += (z - S[a]) * q; };
  // Sprung: beim Abdruck in die Hüfte knicken, über dem Hindernis ganz im leichten Sitz, bei der Landung wieder aufrichten
  let lehn = art.lehn, hub = art.hub, zur = art.zur, vor = art.vor, hoch = art.hoch; if (o.gang === 'sprung') { const t = klemm(o.sprungT ?? .5, 0, 1), m = glatt(0, .3, t) * glatt(.98, .6, t); lehn = misch(.2, 1.05, m); hub = misch(.045, .09, m); zur = misch(.03, .14, m); vor = misch(.05, .2, m); hoch = misch(0, .05, m); }
  zu('lehn', aussitzen ? -.02 : lehn); zu('hub', aussitzen ? 0 : hub); zu('zur', zur); zu('auf', aussitzen ? 0 : art.auf); zu('aus', aussitzen ? 1 : 0); zu('gal', art.gal); zu('renn', art.renn); zu('vor', vor); zu('hoch', hoch); zu('tempo', art.tempo);
  // Leichttraben auf dem richtigen Fuß: aufstehen, wenn das äußere Vorderbein vorgeht. Beim Handwechsel einmal sitzen bleiben.
  const kurve = o.hand || (Math.abs(neig) > .035 ? Math.sign(neig) : S.hand); if (kurve !== S.hand) { S.warte += dt; if (S.warte > .9 || neu) { S.hand = kurve; S.warte = 0; } } else S.warte = 0;
  const ziel = S.hand > 0 ? .5 : 0, hebe = (a: number) => .5 - .5 * Math.cos(W * (o.phase - .05 - a)); let steh = hebe(S.off); if (S.off !== ziel) { if (S.will === 0 && steh < .04) S.will = 1; if (S.will) { steh = 0; if (hebe(ziel) < .04) { S.off = ziel; S.will = 0; } } } if (neu) { S.off = ziel; steh = hebe(ziel); }
  steh = Math.pow(steh, .85) * S.auf;
  // Rumpf des Pferdes: gemeinsame Neigung aus Gang, Absprung und Hang
  const pf = o.pferd, nick = pf ? k0Nick(pf) : 0, hang = pf ? pf.rotation.z : (o.steigung || 0) * .82, sprung = o.gang === 'sprung', c2 = Math.cos(W * (2 * ph - .38)), schrittA = o.gang === 'schritt' || o.gang === 'spanisch' || o.gang === 'rueck' ? 1 : 0, gal = Math.cos(W * (ph - (o.gang === 'renn' ? .32 : .33)));
  const lot = nick * (sprung ? .3 + .5 * glatt(.55, .85, o.sprungT ?? .5) : .7) + hang * .85, vorn = S.lehn + steh * .07 - hang * .1, rumpf = -vorn - lot, becken = rumpf * (.35 + .25 * S.renn) + S.gal * (1 - S.renn) * .13 * gal + S.aus * .085 * c2 + schrittA * .035 * c2 - S.aus * .04;
  k[0].position.set(-.02 - S.zur + steh * .075 + S.gal * (1 - S.renn) * .018 * gal, .95 + S.hub + steh * .098 + S.gal * .016 * (gal * .5 + .5) + S.aus * .012 * (c2 * .5 + .5), schrittA * .012 * Math.sin(W * ph)); k[0].rotation.set(schrittA * .035 * Math.sin(W * ph) - neig * .2, schrittA * .05 * Math.sin(W * ph), becken);
  const brust = rumpf - becken + S.aus * -.05 * c2, alt = f.bild.alt ? -.05 : 0; k[1].rotation.set(-neig * .3 - schrittA * .03 * Math.sin(W * ph), -neig * .35 - schrittA * .05 * Math.sin(W * ph), brust * .8 + alt); k[2].rotation.set(-neig * .12, -neig * .2, brust * .2 - rumpf * .4); k[3].rotation.set(-neig * .2, -neig * .75 + Math.sin(zeit * .31) * .05, -rumpf * .45 - alt - .03 * S.aus * c2 - S.renn * .02);
  // Raum der Figur: Pferdemaße um sitz herum in Meter der Grundform
  const gr = f.mass * f.scale.y, py = f.position.y, B = pf ? buegelOrt(pf) : BUEGEL, si: V3 = pf ? [pf.sitz.position.x + pf.gelenk[0][0], pf.sitz.position.y + PK_Y(pf), 0] : [-.02, 1.62, 0], breit = 1 / (f.bild.breit || 1), raum = (p: V3): V3 => [(p[0] - si[0]) / gr * breit, (p[1] - si[1] - py) / gr, p[2] / gr * breit];
  // Füße in den Bügeln, Absatz tief. Reicht das Bein nicht, kommt die Hüfte tiefer: Aus dem Bügel rutscht der Fuß nie.
  const n = .17 + .1 * steh + .08 * S.renn, c = Math.cos(n), v = Math.sin(n), dx = .078 * c + .086 * v, dy = .078 * v - .086 * c, orte = [1, -1].map((s): V3 => { const t = raum([B[0], B[1], B[2] * s]); return [t[0] - dx, t[1] - dy, t[2] - .008 * s]; }), hp = k[0].position;
  for (const [i, o] of orte.entries()) { const w = abstandMK(0, 10), h = MA.set(w[0], w[1], i ? -w[2] : w[2]).applyQuaternion(k[0].quaternion), q = .792 ** 2 - (hp.x + h.x - o[0]) ** 2 - (hp.z + h.z - o[2]) ** 2; hp.y = Math.max(Math.min(hp.y, .95), Math.min(hp.y, o[1] + Math.sqrt(Math.max(0, q)) - h.y)); }
  for (const r of [true, false]) { const s = r ? 1 : -1; glied(f, r ? 10 : 13, orte[r ? 0 : 1], [1, .16, (.5 + Math.max(0, B[2] - .36) * 9) * s]); fussDreh(f, r, n, .1, .05 * s); }
  // Hände folgen dem Maul: Sie schwingen mit, um was es sich gegen seine mittlere Lage bewegt
  let mx = 0, my = 0, mz = 0, wx = .95, wy = 1.0; if (pf) { const g = (pf as unknown as { gebiss?: V3 }).gebiss || [.27, -.29, .075], m = pf.knochen[3].localToWorld(MA.set(g[0], g[1], 0)); pf.knochen[0].worldToLocal(m); const l = [m.x - pf.sitz.position.x, m.y - pf.sitz.position.y, m.z]; wx = l[0] / gr; wy = (l[1] - py) / gr; if (S.frisch) { S.mx = l[0]; S.my = l[1]; S.mz = l[2]; S.frisch = false; } const e = 1 - Math.exp(-dt * 1.6); S.mx += (l[0] - S.mx) * e; S.my += (l[1] - S.my) * e; S.mz += (l[2] - S.mz) * e; mx = klemm(l[0] - S.mx, -.12, .12) / gr * .7; my = klemm(l[1] - S.my, -.12, .12) / gr * .45; mz = klemm(l[2], -.3, .3) * .25; }
  for (const r of [true, false]) { const s = r ? 1 : -1, h: V3 = [.255 + S.vor + mx, 1.085 + S.hoch + my + S.hub * .25, .07 * s + mz], zm = normV([wx - h[0], (wy - h[1]) * .8, mz * 2]); glied(f, r ? 4 : 7, h, [-.5, -1, .42 * s]); knochenLage(f, r ? 5 : 8); handDreh(f, r, normV([zm[0] + .4, zm[1] + .12, zm[2] - .12 * s]), [-.12, 1, -.22 * s]); f.hand(r, 'greift'); }
  // Zopf und lange Haare wehen nach hinten und wippen gegen die Bewegung
  const wipp = o.gang === 'trab' ? Math.cos(W * (2 * ph - .1)) : o.gang === 'galopp' || o.gang === 'renn' ? Math.cos(W * (ph - .05)) * 1.5 : schrittA * .25 * c2; (mw(f).uSch.value as THREE.Vector3).set(-.07 * S.tempo + .012 * wipp * S.tempo, (.05 * S.tempo + .035 * wipp) * Math.min(1, S.tempo * 2), -neig * .12 + .012 * Math.sin(W * ph + .6)); faltenStand(f);
}
/** Neigung und Höhe des Pferderumpfs aus seinem ersten Knochen. */
const k0Nick = (p: PferdFigur): number => { const e = ME.setFromQuaternion(p.knochen[0].quaternion, 'YXZ'); return e.z; }, PK_Y = (p: PferdFigur): number => p.gelenk[0][1];
