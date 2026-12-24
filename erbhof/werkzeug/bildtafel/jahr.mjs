// Die 16 Prüfbilder: vier Jahreszeiten, je Morgen, Mittag, Abend und Nacht, immer dieselbe Kamera. Zeiten folgen Sonnenauf- und -untergang.
const P = [{ x: 6, z: 12.2, b: .3, g: 'steht' }, { x: 8.4, z: 12.6, b: 2.9, g: 'steht' }], M = [{ x: 7.2, z: 13.2, b: 1.2 }], AUF = [360, 325, 395, 450], UNTER = [1170, 1280, 1110, 1020], l = [];
['fruehling', 'sommer', 'herbst', 'winter'].forEach((name, j) => { for (const [n, min] of [['1-morgen', AUF[j] + 30], ['2-mittag', AUF[j] + (UNTER[j] - AUF[j]) * .48], ['3-abend', UNTER[j] - 62], ['4-nacht', UNTER[j] + 110]]) l.push({ n: `${j + 1}-${name}-${n}`, min, jz: j, x: 7, z: 7, d: 16, yaw: .6, pferde: P, leute: M, w: 1280, h: 720, guete: 'mittel' }); });
export default l;
