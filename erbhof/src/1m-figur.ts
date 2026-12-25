// Die eigene Figur: was zur Wahl steht und wie es geprüft wird. Die Felder heißen wie in MenschBild (2c-mensch.ts), alle Werte sind Text.

type FigurFeld = 'groesse' | 'frisur' | 'brille' | 'sprossen' | 'oben' | 'unten' | 'hose';
type FigurWahl = Record<FigurFeld, string>;
interface Spielstand { figur: FigurWahl }
/** Leerer Text heißt „ohne“ oder „wie genäht“. */
const FIGUR: Record<FigurFeld | 'haar' | 'haut', Record<string, string>> = {
  groesse: { '0.92': 'Klein', '0.96': 'Eher klein', '1.0': 'Mittel', '1.04': 'Eher groß', '1.08': 'Groß' },
  frisur: { zopf: 'Flechtzopf', pferdeschwanz: 'Pferdeschwanz', zoepfe: 'Zwei Zöpfe', dutt: 'Dutt', bob: 'Bob', wellen: 'Wellen', lang: 'Lang und glatt', locken: 'Locken', afro: 'Afro', kurz: 'Kurz', undercut: 'Undercut', glatze: 'Glatze' },
  brille: { '': 'Keine', rund: 'Rund', eckig: 'Eckig', katze: 'Katzenauge', halb: 'Halbrand', gross: 'Groß' },
  sprossen: { '': 'Keine', ja: 'Sommersprossen' },
  oben: { jacke: 'Reitjacke', pulli: 'Pullover', hoodie: 'Kapuzenpulli', weste: 'Steppweste', bluse: 'Bluse', regenjacke: 'Regenjacke' },
  unten: { reithose: 'Reithose', jeans: 'Jeans', rock: 'Rock', shorts: 'Shorts' },
  hose: { '': 'Wie genäht', '#f4f0e4': 'Weiß', '#8a5a34': 'Rehbraun', '#5f646c': 'Grau', '#2b2b30': 'Schwarz', '#3d5878': 'Jeansblau', '#2f5b4a': 'Tannengrün', '#6b1d3a': 'Weinrot', '#7a5a96': 'Flieder', '#b58a34': 'Senfgelb' },
  haar: { '#17120f': 'Schwarz', '#2b1d18': 'Schwarzbraun', '#5a3a22': 'Dunkelbraun', '#8a4b24': 'Kastanie', '#a8693f': 'Haselnuss', '#b8502a': 'Rot', '#d9b05e': 'Blond', '#ecd9a2': 'Hellblond', '#8b8b90': 'Grau', '#eeeae2': 'Weiß', '#2f7f86': 'Petrol gefärbt', '#c0567e': 'Rosa gefärbt' },
  haut: { '#f8dcc4': 'Sehr hell', '#f3cfae': 'Hell', '#eebf9b': 'Hell und warm', '#dba67c': 'Goldbraun', '#c98d62': 'Mittelbraun', '#a8714a': 'Braun', '#8a5a3a': 'Dunkelbraun', '#5e3a24': 'Sehr dunkel' },
};
for (const t of [FIGUR, ...Object.values(FIGUR)] as object[]) Object.setPrototypeOf(t, null);
const FIGUR_START: FigurWahl = { groesse: '1.0', frisur: 'zopf', brille: '', sprossen: '', oben: 'jacke', unten: 'reithose', hose: '' };
/** Aus altem Stand, fremder Karte oder Anmeldung: Was nicht zur Wahl steht, wird zur Anfangsfigur. */
const figurSauber = (q: unknown): FigurWahl => Object.fromEntries(Object.entries(FIGUR_START).map(([k, v]) => { const w = (q as Record<string, unknown> | null | undefined)?.[k]; return [k, typeof w === 'string' && w in FIGUR[k as FigurFeld] ? w : v]; })) as FigurWahl;

Object.assign(BEFEHLE, {
  figur: (s, feld: string, wert: string) => { if (typeof feld !== 'string' || typeof wert !== 'string' || !(feld in FIGUR) || !(wert in FIGUR[feld as FigurFeld])) return { f: 'Das gibt es hier nicht' }; if (feld === 'haar' || feld === 'haut') s[feld] = wert; else s.figur[feld as FigurFeld] = wert; return {}; },
} as Record<string, (s: Spielstand, ...a: never[]) => Antwort>);
