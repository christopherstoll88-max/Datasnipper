// Die eigene Figur auswählen: große Vorschau zum Drehen, Kacheln mit Bild, Farben. Dasselbe Blatt beim Anlegen des Hofs und im Menü.

type FigurQuelle = { jacke: string; haar: string; haut: string; hut?: string; figur?: FigurWahl } & Partial<FigurWahl>;
/** Aus Spielstand oder Karte wird das Bild der Figur. Im Sattel trägt sie Reithose und Helm. */
function figurMensch(q: FigurQuelle, sattel = false): MenschBild {
  const g = figurSauber(q.figur || q), unten = sattel ? 'reithose' : g.unten, hose = g.hose || { jeans: '#3d5878', shorts: '#7a6a4c' }[unten];
  return { jacke: q.jacke, haar: q.haar, haut: q.haut, frisur: g.frisur, groesse: +g.groesse, unten, ...(hose ? { hose } : {}), oben: g.oben, ...(g.brille ? { brille: true, brillenform: g.brille } : {}), ...(g.sprossen ? { sprossen: true } : {}), ...(sattel ? { helm: true } : q.hut ? { hut: HUT_FARBE[q.hut] } : {}) } as unknown as MenschBild;
}
/** Alles, was das Bild der Figur ändert, für die Kennung der kleinen Bilder. */
const ichKenn = (s: Spielstand) => [s.jacke, s.haar, s.haut, s.hut, s.figur];

/** Blick auf die Figur: Höhe des Blickpunkts, Öffnungswinkel, Drehung. */
const ICHBLICK: Record<string, [y: number, fov: number, dreh: number]> = { kopf: [.8, 7.3, .6], brille: [.812, 4.9, .3], oben: [.605, 8.4, .4], unten: [.255, 12.8, .45], ganz: [.478, 23.6, .35], nah: [.762, 9.4, .35], halb: [.68, 12.6, .35], voll: [.482, 23.4, .35] };
/** „kopf:frisur:bob“ zeigt die Figur mit dieser Frisur, „voll:d3“ die ganze Figur, um drei Achtel gedreht. */
function motivIch(was: string, w: number, h: number, s: Spielstand): HTMLCanvasElement {
  const [art, feld = '', wert = ''] = was.split(':'), [y, fov, dreh] = ICHBLICK[art] || ICHBLICK.ganz, q = { jacke: s.jacke, haar: s.haar, haut: s.haut, hut: s.hut, figur: { ...s.figur } }, dr = feld[0] === 'd' ? +feld.slice(1) || 0 : 0;
  if (feld === 'hut') q.hut = wert; else if (feld in q.figur) q.figur[feld as FigurFeld] = wert; if (feld === 'frisur' || feld === 'brille') q.hut = ''; const b = figurMensch(q), hoch = y > .65 && (!!b.hut || q.figur.frisur === 'afro' || q.figur.frisur === 'dutt'), ziel = (y > .5 ? y * +q.figur.groesse : y) + (hoch ? .025 : 0);
  return buehne.motiv('ich' + art + dr + JSON.stringify(b), w, h, () => { const m = new MenschFigur(b, 2); m.pose('steht', 0, 1); m.rotation.y = -Math.PI / 2 + dreh + dr * Math.PI / 4; return m; }, { von: [0, ziel + (art === 'unten' ? .3 : .1), 2.6], auf: [0, ziel, 0], fov: fov * (hoch ? 1.17 : 1), grund: 'frei' });
}

const FIGURFACH: [string, string, string][] = [['haare', 'Haare', 'kamm'], ['gesicht', 'Gesicht', 'brille'], ['oben', 'Oberteil', 'pulli'], ['unten', 'Hose', 'hose'], ['groesse', 'Größe', 'mass'], ['hut', 'Hut', 'hut']];
/** Vorschau, Fächer und Kacheln. start: Der Hof ist noch nicht angelegt, es gibt keine Hüte und die sechs Grundfarben kosten nichts. */
function figurFeld(s: Spielstand, wahl: Record<string, string>, start = false): string {
  const faecher = FIGURFACH.filter(f => !start || f[0] !== 'hut'), fach = faecher.some(f => f[0] === wahl.figurfach) ? wahl.figurfach : 'haare', g = s.figur, nah = fach === 'haare' || fach === 'gesicht' || fach === 'hut', dr = (+wahl.figurdreh || 0) & 7, kenn = ichKenn(s);
  const name = (f: FigurFeld | 'haar' | 'haut', v: string) => FIGUR[f][v] || 'Eigene Farbe', kacheln = (f: FigurFeld, art: string, drei = true) => `<ul class="teile ich ${art}${drei ? '' : ' zwei'}">${Object.entries(FIGUR[f]).map(([v, n]) => `<li><button type="button" data-a="figur:${f}:${v}" aria-pressed="${g[f] === v}">${bildchen(`ich:${art}:${f}:${v}`, 132, art === 'ganz' || art === 'unten' ? 168 : 132, kenn)}<b>${n}</b></button></li>`).join('')}</ul>`;
  const toene = (f: 'haar' | 'haut' | 'hose') => { const an = f === 'hose' ? g.hose : s[f]; return `<h3>${{ haar: 'Haarfarbe', haut: 'Hautton', hose: 'Farbe' }[f]}<small>${name(f, an)}</small></h3><div class="toene t${{ haar: 6, haut: 8, hose: 5 }[f]}" role="group">${Object.entries(FIGUR[f]).map(([v, n]) => `<button type="button" data-a="figur:${f}:${v}" aria-label="${n}" aria-pressed="${an === v}"><i style="background:${v || 'conic-gradient(#f4f0e4 0 25%,#3d5878 0 50%,#e8dfcc 0 75%,#7a6a4c 0)'}"></i></button>`).join('')}</div>`; };
  const jacke = start ? `<h3>Farbe<small>${FARBTON[s.jacke]}</small></h3><div class="toene t6" role="group">${SHOPFARBEN.map(c => `<button type="button" data-a="figur:jacke:${c}" aria-label="${FARBTON[c]}" aria-pressed="${s.jacke === c}"><i style="background:${c}"></i></button>`).join('')}</div>` : `<h3>Farbe</h3>${farbWahl(s, 'jacke', c => s.jacke === c)}`;
  const inhalt = fach === 'haare' ? toene('haar') + kacheln('frisur', 'kopf') : fach === 'gesicht' ? toene('haut') + `<h3>Brille</h3>${kacheln('brille', 'brille')}<h3>Sommersprossen</h3>${kacheln('sprossen', 'brille', false)}` : fach === 'oben' ? jacke + kacheln('oben', 'oben') : fach === 'unten' ? toene('hose') + kacheln('unten', 'unten', false) + '<p class="zeile">Im Sattel trägst du immer Reithose, Stiefel und Helm.</p>'
    : fach === 'groesse' ? kacheln('groesse', 'ganz') : `<ul class="teile ich kopf">${[['', 'Ohne'], ...Object.entries(HUETE)].map(([k, n]) => { const da = !k || s.huete.includes(k); return `<li class="${da ? '' : 'zu'}"><button type="button" data-a="hut:${k}" aria-pressed="${s.hut === k}" ${da ? '' : 'disabled'}>${bildchen(`ich:kopf:hut:${k}`, 132, 132, kenn)}<b>${n}</b>${da ? '' : sym('schluessel', 'marke')}</button></li>`; }).join('')}</ul><p class="zeile">Neue Hüte und Farben stecken im Hofkalender und in den Geschichten des Dorfs.</p>`;
  const unter = fach === 'haare' ? name('frisur', g.frisur) : fach === 'gesicht' ? g.brille ? 'Brille: ' + name('brille', g.brille) : 'Ohne Brille' : fach === 'oben' ? name('oben', g.oben) : fach === 'unten' ? name('unten', g.unten) : fach === 'groesse' ? name('groesse', g.groesse) : s.hut ? HUETE[s.hut] : 'Ohne Hut';
  return `<div class="weide probe ichschau${nah || fach === 'oben' ? ' nah' : ''}"><p>${esc(start ? 'Deine Figur' : s.name)}<small>${unter}</small></p>${bildchen(`ich:${nah ? 'nah' : fach === 'oben' ? 'halb' : 'voll'}:d${dr}`, 420, 420, kenn)}<button type="button" class="dreh l" data-a="wahl:figurdreh:${dr + 7 & 7}" aria-label="Nach links drehen">${sym('drehl')}</button><button type="button" class="dreh r" data-a="wahl:figurdreh:${dr + 1 & 7}" aria-label="Nach rechts drehen">${sym('drehr')}</button></div>
    <div class="faecher f${faecher.length}" role="tablist">${faecher.map(([k, n, y]) => `<button type="button" role="tab" data-a="wahl:figurfach:${k}" aria-selected="${k === fach}">${sym(y)}<b>${n}</b></button>`).join('')}</div>${inhalt}`;
}
/** Beim Anlegen des Hofs steht die Auswahl in der Anmeldung, mit einem Knopf zurück zum Namen. */
const figurStart = (s: Spielstand, wahl: Record<string, string>) => `<div class="figurwahl">${figurFeld(s, wahl, true)}</div><button type="button" class="gelbk" data-a="start:neu"><b>So bleibt es</b></button>`;
/** Vor dem ersten Speichern ändert ein Tipp nur den Entwurf. Dieselbe Prüfung wie im Spiel. */
function figurEntwurf(s: Spielstand, feld: string, wert: string): void { if (feld === 'zufall') { const w = (l: string[]) => l[Math.floor(Math.random() * l.length)]; for (const k in FIGUR) if (k !== 'brille' && k !== 'sprossen' || Math.random() < .35) BEFEHLE.figur(s, k as never, w(Object.keys(FIGUR[k as FigurFeld])) as never); else BEFEHLE.figur(s, k as never, '' as never); s.jacke = w(SHOPFARBEN); } else if (feld === 'jacke') { if (SHOPFARBEN.includes(wert)) s.jacke = wert; } else BEFEHLE.figur(s, feld as never, wert as never); }
/** Was beim Anlegen mitgeschickt wird. */
const figurNeu = (s: Spielstand) => ({ ...s.figur, jacke: s.jacke });
