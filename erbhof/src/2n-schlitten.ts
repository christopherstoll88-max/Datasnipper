// Der Dorfschlitten: Im Winter steht er am Rand des Dorfplatzes. Hat es geschneit, ist er früh um sieben schon die Landstraße gefahren, davon liegt die Spur da.

/** Hier steht er zwischen zwei Bäumen, vor keiner Tür, mit der Deichsel zum Platz: x, z, Richtung. */
const SCHLITTEN_ORT: [number, number, number] = [72.3, -17.2, 2.4];
/** Uhrzeit der Morgenfahrt. */
const SCHLITTEN_FRUEH = 420;

class Dorfschlitten {
  private gr: THREE.Group | null = null; private key = ''; private gefahren = -1;
  /** Fester Körper für das Reiten, nur im Winter. */
  kloetze(): Klotz[] { const [x, z, dreh] = SCHLITTEN_ORT; return JZ3 === 3 ? [{ x, z, r: .88, b: 1.6, t: .74, dreh }] : []; }
  /** Je Bild: stellt den Schlitten im Winter hin und legt an Schneetagen einmal die Spur des Morgens. */
  schritt(gr: THREE.Object3D, jz: number, wetter: Wetter3): void {
    const key = jz === 3 ? buehne.guete + dorfStufe : ''; if (key !== this.key) { this.key = key; if (this.gr) { this.gr.parent?.remove(this.gr); leere(this.gr); this.gr = null; } if (key) this.gr = this.baue(); }
    if (this.gr && this.gr.parent !== gr) gr.add(this.gr); if (jz !== 3 || wetter !== 'schnee') return;
    const h = SPUREN.heute, tag = Math.floor(h); if (tag < 1 || h - tag < SCHLITTEN_FRUEH / 1440 || this.gefahren === tag && SPUREN.anzahl) return; this.gefahren = tag; this.fahre(tag + SCHLITTEN_FRUEH / 1440);
  }
  /** Vom Dorfplatz über die Brücke und die Landstraße entlang bis hinter den Hof. Das Pferd davor hinterlässt seine Hufe zwischen den Kufen. */
  fahre(tag: number): void {
    const p: Ort[] = [[71.6, -18.1], [70, -17.1], [68, -15.5], [66.5, -13.7], ...WEGE.find(w => w.id === 'dorf')!.p.slice().reverse().filter(q => q[1] > -12 && q[1] < STRASSE_Z - 2), [57.4, STRASSE_Z - .5], [54, STRASSE_Z - .1], [-34, STRASSE_Z]]; let n = 0, rest = 0;
    for (let i = 0; i < p.length - 1; i++) { const [ax, az] = p[i], dx = p[i + 1][0] - ax, dz = p[i + 1][1] - az, l = Math.hypot(dx, dz), blick = Math.atan2(-dz, dx); let w = rest;
      for (; w < l; w += .4, n++) { const quer = Math.sin(n * .031) * .16 + Math.sin(n * .083) * .05, x = ax + dx * w / l - dz / l * quer, z = az + dz * w / l + dx / l * quer; if (n % 2 === 0) SPUREN.kufe(x, z, blick, tag, 'dorf'); const s = n % 2 ? .075 : -.075; SPUREN.huf(x - dz / l * s, z + dx / l * s, blick, .9, tag); } rest = w - l; }
  }
  private baue(): THREE.Group {
    const f = new Form(), [x, z, dreh] = SCHLITTEN_ORT, karg = buehne.guete === 'niedrig', eisen = '#33302d', rot = '#8e2a26', holz = '#6b4a2e'; const g = new THREE.Group();
    // Vorn ist +x. Kufe: hinten flach, vorn hochgebogen bis an den Wagenkasten
    const kufe: [number, number][] = karg ? [[-.72, .03], [.48, .03], [.74, .2], [.66, .46]] : [[-.74, .05], [-.62, .025], [.46, .025], [.64, .07], [.76, .2], [.77, .34], [.66, .46]];
    f.in(x, reitHoehe(x, z), z, dreh, () => {
      for (const s of [-1, 1]) { const q = s * .3; for (let i = 0; i < kufe.length - 1; i++) f.stab('glatt', eisen, [...kufe[i], q] as V3, [...kufe[i + 1], q] as V3, .02, 4); for (const k of [-.5, 0, .42]) f.stab('glatt', holz, [k, .03, q], [k, .24, q * .86], .022, 4);
        // Seitenwand: vorn niedrig, hinten hoch geschwungen, oben eine helle Leiste
        const u: [number, number][] = [[.6, .4], [.32, .4], [.02, .46], [-.3, .66], [-.62, .82]]; for (let i = 0; i < u.length - 1; i++) { const [a, b] = [u[i], u[i + 1]], A: V3 = [a[0], .24, q * .86], B: V3 = [b[0], .24, q * .86], C: V3 = [b[0], b[1], q], D: V3 = [a[0], a[1], q]; if (s > 0) { f.viereck('glatt', rot, B, A, D, C); f.viereck('glatt', holz, A, B, C, D); } else { f.viereck('glatt', rot, A, B, C, D); f.viereck('glatt', holz, B, A, D, C); } f.stab('glatt', '#d9b75c', D, C, .014, 4); }
        // Deichsel, vorn auf dem Schnee abgelegt
        f.stab('glatt', holz, [.6, .3, s * .2], [1.62, .05, s * .17], .02, 4); }
      f.kasten('brett', holz, -.62, .22, -.26, 1.22, .03, .52); f.viereck('glatt', rot, [-.62, .24, -.26], [-.62, .24, .26], [-.62, .82, .3], [-.62, .82, -.3]); f.viereck('glatt', holz, [-.61, .24, .26], [-.61, .24, -.26], [-.61, .82, -.3], [-.61, .82, .3]); f.viereck('glatt', rot, [.6, .24, .26], [.6, .24, -.26], [.6, .4, -.3], [.6, .4, .3]); f.stab('glatt', '#d9b75c', [-.62, .82, -.3], [-.62, .82, .3], .014, 4);
      // Bank mit Wolldecke, die vorn überhängt
      f.kasten('brett', holz, -.56, .25, -.25, .34, .2, .5); f.kasten('glatt', '#2f5a48', -.57, .45, -.23, .37, .035, .46); f.kasten('glatt', '#2f5a48', -.215, .3, -.23, .02, .16, .46);
    });
    g.add(f.gruppe(false)); return g;
  }
}
const DORFSCHLITTEN = new Dorfschlitten();
