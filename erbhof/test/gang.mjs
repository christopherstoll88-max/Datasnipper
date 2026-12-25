// Prüft die Bewegung Bild für Bild aus den echten Knochen- und Netzlagen, ohne Browser. Erst bauen, dann: node test/gang.mjs [ausführlich]
// Je Gangart 96 Bilder im Takt: Reihenfolge des Auffußens, Stützen, Schwebe, Hufe über dem Boden, kein Rutschen. Danach Gangwechsel bei 60 und bei 15 Bildern je Sekunde.
import * as THREE from 'three'; import fs from 'node:fs'; const hier = new URL('..', import.meta.url).pathname, viel = process.argv.length > 2;
const js = fs.readdirSync(hier + 'build').filter(f => /^(1.*|2a-form|2b.*)\.js$/.test(f)).sort().map(f => fs.readFileSync(hier + 'build/' + f, 'utf8')).join('\n').replace(/"use strict";\n/g, '');
const { PferdFigur, schrittWeg, taktVor, gangStand, PFERD_MASS } = new Function('THREE', js + '\nreturn { PferdFigur, schrittWeg, taktVor, gangStand, PFERD_MASS };')(THREE);
/** Grenzen in Pferdemaßen (1 = ein Meter am Pferd der Größe 1): steht ab dieser Höhe, tiefster Punkt unter dem Boden, Rutschen je Stütze. */
const STEHT = .005, UNTER = -.004, RUTSCH = .004, BILDER = 96;
// Was die Gangart ausmacht: Reihenfolge ab dem hinteren linken Huf (VR vorn rechts, HL hinten links, + heißt zugleich), stehende Hufe [wenigste, meiste], Anteil Schwebe [von, bis]
const SOLL = {
  schritt: ['HL VL HR VR', [2, 3], [0, 0]], toelt: ['HL VL HR VR', [1, 2], [0, 0]], trab: ['HL+VR VL+HR', [0, 2], [.1, .35]], galopp: ['HL VL+HR VR', [0, 3], [.05, .3]], links: ['HR VR+HL VL', [0, 3], [.05, .3]], renn: ['HL HR VL VR', [0, 2], [.12, .36]],
  rueck: ['HL+VR VL+HR', [2, 4], [0, 0]], piaffe: ['HL+VR VL+HR', [2, 4], [0, 0]], passage: ['HL+VR VL+HR', [0, 2], [.02, .2]], spanisch: ['HL VL HR VR', [2, 3], [0, 0]],
};
const PFERDE = [['groß', { groesse: 1.12, rasse: 'Friese' }], ['Pony', { groesse: .72, rasse: 'Shetlandpony' }], ['Fohlen', { groesse: .6, rasse: 'Freizeitpferd', fohlen: 6 }]], NAME = ['VR', 'VL', 'HR', 'HL'], KNOCHEN = [9, 12, 16, 20];
let fehler = 0; const klage = [], v = new THREE.Vector3();
/** Kennzahl der Körperform: haben zwei Pferde dieselbe, unterscheiden sie sich nur im Maßstab, und die Zeilen unten prüfen zweimal dasselbe. */
const form = f => f.gelenk.map(q => q.map(w => w.toFixed(3)).join()).join('|'), FORMEN = new Set();
/** Liest die Sohlen aus dem Netz: Punkte der Hufe, die in Ruhe auf dem Boden liegen. */
function pferd(bild) {
  const f = new PferdFigur({ fell: '#a9562b', maehne: '#222222', blesse: false, socken: false, halfter: '#aa0000', id: 'p1', name: 'Test', ...bild }, 1), g = f.koerper.geometry, p = g.attributes.position, a = g.attributes.art, si = g.attributes.skinIndex, n = g.userData.schatten?.[0] ? Math.max(...Array.from(g.index.array.slice(0, g.userData.schatten[0]))) + 1 : p.count;
  const sohle = KNOCHEN.map(b => { const l = []; for (let i = 0; i < n; i++) if (a.getX(i) > 1.5 && a.getX(i) < 2.5 && si.getX(i) === b && p.getY(i) < .004) l.push(i); return l; }), zehe = sohle.map(l => l.reduce((m, i) => p.getX(i) > p.getX(m) ? i : m, l[0])), mass = PFERD_MASS * bild.groesse;
  const punkt = i => { v.fromBufferAttribute(p, i); f.koerper.applyBoneTransform(i, v); return v.applyMatrix4(f.koerper.matrixWorld); };
  return { f, mass, lage() { f.updateMatrixWorld(true); return sohle.map((l, k) => { let y = 9; for (const i of l) y = Math.min(y, punkt(i).y); const z = punkt(zehe[k]); return { y: y / mass, x: z.x / mass, z: z.z / mass }; }); } };
}
/** Weg der Zehe, solange der Huf steht, je Stütze zusammengezählt. */
class Rutsche { constructor() { this.alt = null; this.summe = [0, 0, 0, 0]; this.max = 0; this.wer = ''; } bild(l, wo) { l.forEach((q, i) => { const a = this.alt?.[i]; if (a && a.y < STEHT && q.y < STEHT) { this.summe[i] += Math.hypot(q.x - a.x, q.z - a.z); if (this.summe[i] > this.max) { this.max = this.summe[i]; this.wer = NAME[i] + ' ' + wo; } } else this.summe[i] = 0; }); this.alt = l; } }
const mm = w => (w * 1000).toFixed(1).padStart(6), pruefe = (ok, t) => { if (!ok) { fehler++; klage.push(t); } return ok ? ' ' : '!'; };

console.log(`Grenzen: steht bis ${STEHT * 1000} mm Höhe, nie tiefer als ${-UNTER * 1000} mm unter dem Boden, Rutschen je Stütze höchstens ${RUTSCH * 1000} mm (gerechnet am Pferd der Größe 1)\n`);
console.log('Pferd    Gang       Fußfolge            Stützen  Schwebe   tiefster  Rutschen   Schritt');
for (const [name, bild] of PFERDE) {
  const P = pferd(bild), { f } = P; FORMEN.add(form(f));
  for (const [g, [folge, [min, max], [s0, s1]]] of Object.entries(SOLL)) {
    const gang = g === 'links' ? 'galopp' : g, hand = g === 'links' ? -1 : 1, weg = schrittWeg(gang, bild.groesse), r = new Rutsche(), steht = []; let tief = 9;
    gangStand(f).neu = true; for (let i = 0; i <= BILDER * 2; i++) { const p = i / BILDER; f.position.set(p * weg, 0, 0); f.pose({ gang, hand, phase: p }, i / BILDER); const l = P.lage(); r.bild(l, 'bei ' + (p % 1).toFixed(2)); tief = Math.min(tief, ...l.map(q => q.y)); if (i > BILDER) steht.push(l.map(q => q.y < STEHT)); }
    // Auffußen: Bild, in dem der Huf nach der Luft wieder steht. Was näher als 3,5 Hundertstel Takt liegt, gilt als zugleich.
    const auf = NAME.map((n, i) => [steht.findIndex((q, k) => q[i] && !steht[(k + BILDER - 1) % BILDER][i]) / BILDER, n]), hin = auf[hand < 0 ? 2 : 3][0], l = auf.map(([a, n]) => [(a - hin + 1.04) % 1 - .04, n]).sort((a, b) => a[0] - b[0]); let ist = l[0][1]; for (let i = 1; i < 4; i++) ist += (l[i][0] - l[i - 1][0] < .035 ? '+' : ' ') + l[i][1];
    const ordne = t => t.split(' ').map(q => q.split('+').sort().join('+')).join(' '), zahl = steht.map(q => q.filter(Boolean).length), lo = Math.min(...zahl), hi = Math.max(...zahl), luft = zahl.filter(n => !n).length / BILDER, w = `${name} ${g}: `;
    console.log(name.padEnd(8), g.padEnd(9), pruefe(ordne(ist) === ordne(folge), w + `Fußfolge ${ist} statt ${folge}`) + ist.padEnd(18), pruefe(lo >= min && hi <= max, w + `${lo} bis ${hi} Hufe am Boden, erlaubt ${min} bis ${max}`) + `${lo} bis ${hi}`, pruefe(luft >= s0 && luft <= s1, w + `Schwebe ${luft.toFixed(2)}, erwartet ${s0} bis ${s1}`) + `${(luft * 100).toFixed(0).padStart(4)} % `, pruefe(tief >= UNTER, w + `Huf ${mm(tief)} mm unter dem Boden`) + mm(tief) + ' mm', pruefe(r.max <= RUTSCH, w + `${r.wer} rutscht ${mm(r.max)} mm`) + mm(r.max) + ' mm', `${(weg / P.mass).toFixed(2)} m`);
    if (viel) for (let i = 0; i < 4; i++) console.log('   ', NAME[i], steht.map(q => q[i] ? '█' : '·').join(''));
  }
}

// Gangwechsel: ein Ritt mit allen Übergängen, dazu Anhalten aus jedem Gang. Hufe dürfen nicht rutschen, kein Knochen darf springen.
console.log('\nGangwechsel    Bilder/s   tiefster   Rutschen   schnellste Drehung je Bild, im Vergleich zum gleichmäßigen Gang');
const RITT = [['steht', 0, 1], ['schritt', 1.05, 2], ['trab', 2.4, 2], ['galopp', 4.4, 2.5], ['renn', 6.5, 2], ['galopp', 4.4, 1.5], ['trab', 2.4, 1.5], ['schritt', 1.05, 1.5], ['steht', 0, 1.5], ['trab', 2.4, 1.5], ['steht', 0, 1.5], ['galopp', 4.4, 2], ['steht', 0, 2], ['schritt', 1.05, 1], ['galopp', 4.4, 1.6], ['schritt', 1.05, 1.6], ['rueck', -.6, 1.4], ['steht', 0, 1]];
const nachTempo = u => u < -.05 ? 'rueck' : u < .12 ? 'steht' : u < 1.8 ? 'schritt' : u < 3.4 ? 'trab' : u < 5.35 ? 'galopp' : 'renn';
const drehung = (f, alt, melde) => f.knochen.forEach((k, i) => { if (i < 21) { const d = 2 * Math.acos(Math.min(1, Math.abs(k.quaternion.dot(alt[i])))); melde(d, i); } alt[i].copy(k.quaternion); });
for (const [name, bild] of PFERDE) for (const fps of [60, 15]) {
  const P = pferd(bild), { f } = P, r = new Rutsche(), wu = Math.sqrt(bild.groesse), dt = 1 / fps, alt = f.knochen.map(k => k.quaternion.clone()); let t = 0, u = 0, x = 0, ph = 0, tief = 9, schnell = 0, wer = '', normal = 0;
  for (const v of [1.6, 3.2, 5.2, 6.5]) { const u = v * wu, gang = nachTempo(v), w = schrittWeg(gang, bild.groesse, u); gangStand(f).neu = true; for (let i = 0; i < 300; i++) { f.position.set(i * dt * u, 0, 0); f.pose({ gang, phase: i * dt * u / w, tempo: u }, i * dt); drehung(f, alt, d => { if (i > 5) normal = Math.max(normal, d); }); } }
  gangStand(f).neu = true;
  for (const [, soll, dauer] of RITT) for (let e = t + dauer; t < e;) {
    t += dt; u += Math.max(-dt * 7, Math.min(dt * 3.6, soll * wu - u)); const gang = nachTempo(u / wu); x += u * dt; if (gang !== 'steht') ph += Math.abs(u * dt / schrittWeg(gang, bild.groesse, u)); f.position.set(x, 0, 0); f.pose({ gang, phase: ph, tempo: u }, t); const l = P.lage(); r.bild(l, `${gang} bei ${t.toFixed(1)} s`); tief = Math.min(tief, ...l.map(q => q.y)); drehung(f, alt, (d, i) => { if (t > .2 && d > schnell) { schnell = d; wer = `Knochen ${i}, ${gang} bei ${t.toFixed(2)} s`; } });
  }
  const w = `${name} Wechsel ${fps}/s: `; console.log(name.padEnd(14), String(fps).padEnd(9), pruefe(tief >= UNTER * 2, w + `Huf ${mm(tief)} mm tief`) + mm(tief) + ' mm', pruefe(r.max <= RUTSCH * 3, w + `${r.wer} rutscht ${mm(r.max)} mm`) + mm(r.max) + ' mm', pruefe(schnell < normal * 1.35, w + `${wer} dreht ${(schnell * 57.3).toFixed(0)}° in einem Bild, sonst ${(normal * 57.3).toFixed(0)}°`) + `${(schnell * 57.3).toFixed(0).padStart(4)}° statt ${(normal * 57.3).toFixed(0)}° (${wer})`);
}
// Kurven: Geradeaus sieht man nicht, ob die stehenden Hufe auch die Drehung mitmachen. Lenken wie im Ritt, im Galopp mit Handwechsel, dazu Wenden auf der Stelle, Pirouette und Piaffe ohne Angabe des Tempos, wie im Minispiel. Der Huf dreht sich um die Zehe, ein Punkt daneben wandert dabei etwas mit: hier gilt die doppelte Grenze.
console.log('\nKurven                           Bilder/s   tiefster   Rutschen');
const KURVEN = [['Volte im Schritt', 1.05, () => 1.8], ['Schlangen im Trab', 2.45, t => 1.4 * Math.sin(t * 1.3)], ['Schlangen im Galopp', 4.4, t => 1.1 * Math.sin(t * .9)], ['Wenden im Stand', 0, t => t % 3 > 2.5 ? 0 : Math.floor(t / 3) % 2 ? -1.8 : 1.8], ['Pirouette', 0, () => 2.2, 'galopp'], ['Piaffe auf der Stelle', 0, () => 0, 'piaffe']];
for (const [name, bild] of PFERDE) for (const [n, v, dreh, fest] of KURVEN) for (const fps of [60, 15]) {
  const P = pferd(bild), { f } = P, r = new Rutsche(), u = v * Math.sqrt(bild.groesse), dt = 1 / fps; let x = 0, z = 0, b = 0, ph = 0, hand = 1, tief = 9;
  for (let i = 0; i < 14 * fps; i++) { const t = i * dt, d = dreh(t), gang = fest || (v ? nachTempo(v) : d ? 'schritt' : 'steht'); if (Math.abs(d) > .4) hand = d < 0 ? 1 : -1; b += d * dt; x += Math.cos(b) * u * dt; z -= Math.sin(b) * u * dt; ph += taktVor(gang, bild.groesse, u, dt, d); f.position.set(x, 0, z); f.rotation.y = b; f.pose({ gang, phase: ph, tempo: fest ? undefined : u, hand }, t); const l = P.lage(); r.bild(l, `${gang} bei ${t.toFixed(1)} s`); tief = Math.min(tief, ...l.map(q => q.y)); }
  const w = `${name} ${n} ${fps}/s: `; console.log(name.padEnd(8), n.padEnd(23), String(fps).padEnd(9), pruefe(tief >= UNTER, w + `Huf ${mm(tief)} mm tief`) + mm(tief) + ' mm', pruefe(r.max <= RUTSCH * 2, w + `${r.wer} rutscht ${mm(r.max)} mm`) + mm(r.max) + ' mm');
}
// Ruhebewegungen und Verbeugung, ganz durchgespielt aus dem Schritt und wieder in den Schritt. Beim Scharren zieht der Huf mit Absicht über den Boden, beim Wälzen liegen die Beine auf. Beim Aufrichten aus dem Liegen und aus der Verbeugung darf ein Huf ein paar Zentimeter nachziehen, beim Dösen stellt er sich auf die Spitze.
console.log('\nRuhebewegung                     tiefster   Rutschen');
const DAUER = { grasen: 6, doesen: 8, waelzen: 15.5, fellpflege: 6, schuetteln: 3, scharren: 5, kratzen: 5, fliegen: 8, gaehnen: 4, flehmen: 5, liegen: 9, schauen: 5, verbeugen: 3 }, ERLAUBT = { scharren: 9, waelzen: 9, liegen: .06, verbeugen: .06, doesen: .02 };
for (const [name, bild] of PFERDE) { const P = pferd(bild), { f } = P;
  for (const [ruhe, d] of Object.entries(DAUER)) {
    const r = new Rutsche(), dt = 1 / 30, u = .8 * Math.sqrt(bild.groesse); let x = 0, ph = 0, tief = 9; gangStand(f).neu = true;
    for (let i = 0; i < (d + 4) * 30; i++) { const t = i * dt, an = t >= 1.5 && t < 1.5 + d, gang = !an ? 'schritt' : ruhe === 'verbeugen' ? 'verbeugen' : 'steht'; if (!an) { x += u * dt; ph += taktVor('schritt', bild.groesse, u, dt); } f.position.set(x, 0, 0); f.pose({ gang, phase: ph, sprungT: Math.min(1, (t - 1.5) * 1.6), ruhe: an && gang === 'steht' ? ruhe : undefined, tut: an ? t - 1.5 : 0, rest: an ? 1.5 + d - t : 0 }, t); const l = P.lage(); r.bild(l, `bei ${t.toFixed(1)} s`); tief = Math.min(tief, ...l.map(q => q.y)); }
    const w = `${name} ${ruhe}: `; console.log(name.padEnd(8), ruhe.padEnd(23), pruefe(tief >= UNTER, w + `Huf ${mm(tief)} mm tief`) + mm(tief) + ' mm', pruefe(r.max <= (ERLAUBT[ruhe] || RUTSCH * 2), w + `${r.wer} rutscht ${mm(r.max)} mm`) + mm(r.max) + ' mm');
  }
}
if (klage.length) console.log('\n' + klage.join('\n')); console.log(`\nVerschiedene Körperformen geprüft: ${FORMEN.size} von ${PFERDE.length}${FORMEN.size < PFERDE.length ? ' (der Rest ist nur anders groß)' : ''}`); console.log(fehler ? `\n${fehler} Fehler` : '\nAlles in Ordnung'); process.exit(fehler ? 1 : 0);
