// Strandgut als Körper im Sand, dazu Platzhalter, bis Bauten und Tiere eingebaut sind.

/** Ein Fundstück, halb im Sand, etwas größer als in Wirklichkeit, damit man es vom Sattel aus sieht. */
function gutForm(id: string): THREE.Group {
  const f = new Form(), rippen = (farbe: string, r: number, x = 0) => { for (let i = 0; i < 7; i++) { const w = (i - 3) * .34; f.stab('glatt', i % 2 ? farbe : ton(farbe, .3), [x, .03, -.1], [x + Math.sin(w) * r, .07 + .03 * Math.cos(w), -.1 + Math.cos(w) * r], .035, 6); } };
  if (id === 'herz') { rippen('#e6b48a', .24, -.12); rippen('#f1dcbc', .24, .14); }
  else if (id === 'feder') { f.stab('glatt', '#d9c9a0', [-.3, .03, 0], [.3, .08, .04], .012, 5); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) f.stab('stoff', i > 6 ? '#4a4e5a' : '#f4f4f0', [-.16 + i * .05, .05, .01], [-.08 + i * .05, .055, s * .09], .017, 4); }
  else if (id === 'glas') { f.kugel('glas', '#4cc49a', 0, .05, 0, .14, .06, 8); f.kugel('glas', '#8fd8ee', .2, .04, .1, .09, .05, 8); f.kugel('glas', '#e8f4ea', .06, .04, -.17, .08, .045, 8); }
  else if (id === 'stern') { for (let i = 0; i < 5; i++) { const w = i * 1.2566; f.stab('glatt', '#ee7d38', [0, .05, 0], [Math.cos(w) * .25, .035, Math.sin(w) * .25], .05, 7); } f.kugel('glatt', '#f59a55', 0, .06, 0, .09, .05, 8); }
  else if (id === 'stein') { for (let i = 0; i < 9; i++) { const w = i * .698; f.kugel('stein', '#9aa0a8', Math.cos(w) * .13, .06, Math.sin(w) * .12, .085, .07, 7); } }
  else if (id === 'krebs') { f.kugel('glatt', '#e2553a', 0, .08, 0, .17, .08, 9, .13); for (const s of [-1, 1]) { f.stab('glatt', '#e2553a', [.1, .06, s * .1], [.24, .06, s * .2], .03, 6); f.kugel('glatt', '#f07a50', .29, .07, s * .2, .065, .05, 7); for (let i = 0; i < 3; i++) f.stab('glatt', '#c8432c', [-.02 - i * .05, .06, s * .1], [-.06 - i * .07, .015, s * .26], .018, 5); } }
  else if (id === 'bernstein') { f.kugel('glas', '#ffa21c', 0, .07, 0, .16, .1, 7); f.leuchte(0, .1, 0, .12); }
  else if (id === 'flasche') { f.in(0, .09, 0, .4, () => { f.stab('glas', '#58c39a', [-.22, 0, 0], [.1, .02, 0], .085, 10); f.stab('glas', '#58c39a', [.1, .02, 0], [.24, .05, 0], .035, 8); f.stab('rinde', '#c08a50', [.24, .05, 0], [.3, .06, 0], .032, 7); f.stab('stoff', '#fff4d8', [-.16, .02, .05], [.04, .03, .05], .045, 7); }); }
  else if (id === 'wellhorn') { for (let i = 0; i < 6; i++) f.kugel('glatt', i % 2 ? '#c9925f' : '#f0d8b4', -.14 + i * .07, .08 - i * .006, 0, .1 - i * .015, .09 - i * .013, 8); f.kugel('glatt', '#ffb09a', -.17, .06, .06, .06, .05, 7); }
  else if (id === 'messer') { f.in(0, .03, 0, .5, () => { f.kasten('glatt', '#8a5a3a', -.26, 0, -.05, .52, .035, .07, 0); f.kasten('glatt', '#e8d2a0', -.24, .01, .03, .5, .03, .07, 0); }); }
  else if (id === 'donner') { f.kugel('stein', '#8b929c', 0, .05, 0, .2, .09, 8); f.stab('glatt', '#c07a3e', [-.14, .13, 0], [.12, .15, .03], .045, 8); f.kugel('glatt', '#c07a3e', .15, .153, .034, .045, .03, 7); }
  else { f.kugel('metall', '#ffcf4a', 0, .05, 0, .15, .05, 14); f.kugel('metall', '#e8a02a', 0, .085, 0, .07, .03, 10); }
  const g = f.gruppe(); g.scale.setScalar(1.25); return g;
}
/** Platzhalter bis zum Einbau der Bauten. */
const kuestenKloetze = (): Klotz[] => [];
