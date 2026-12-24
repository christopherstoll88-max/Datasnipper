// Oberfläche, Grundlagen: Symbole, Knöpfe, Bilder, Abgleich des Seitenbaums. Dazu die Blätter für Pferd, Gebäude und Bauen.
// Alles entsteht aus dem Spielstand. Knöpfe tragen data-a="aktion:wert", Bilder data-b="art:kennung".

let netz: Netz = new LokalNetz();
const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const esc = (t: string) => t.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
/** Reihenfolge der Symbole auf dem Bogen src/bilder/symbole.webp, eingesetzt von bauen.mjs. */
const SYMBOLORT = '%SYMBOLE%'.split(','), SYMBOLREIHEN = Math.ceil(SYMBOLORT.length / 8), SYM: Record<string, string> = { zu: 'm6 6 12 12M18 6 6 18', links: 'M15 5a8 8 0 1 0 5 8M15 5l-1-4M15 5l-4 2', rechts: 'M9 5a8 8 0 1 1-5 8M9 5l1-4M9 5l4 2', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14' };
const symOrt = (n: string): [number, number] => { const i = Math.max(0, SYMBOLORT.indexOf(n)); return [i % 8, Math.floor(i / 8)]; };
/** Dieselben Symbole auf einer Zeichenfläche, für Sprechblasen und Minispiele. */
let symBogen: HTMLImageElement | undefined;
function symZeichne(g: CanvasRenderingContext2D, n: string, x: number, y: number, gr: number): void {
  if (!symBogen) { symBogen = new Image(); const e = document.createElement('i'); e.className = 'sy'; document.body.appendChild(e); symBogen.src = getComputedStyle(e).backgroundImage.replace(/^url\(["']?|["']?\)$/g, ''); e.remove(); }
  if (!symBogen.naturalWidth) return; const [a, b] = symOrt(n); g.imageSmoothingQuality = 'high'; g.drawImage(symBogen, a * 128, b * 128, 128, 128, x - gr / 2, y - gr / 2, gr, gr);
}
const sym = (n: string, art = '') => { if (SYM[n]) return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${SYM[n]}"/></svg>`; const [x, y] = symOrt(n); return `<i class="sy ${art}" style="background-position:${(x / 7 * 100).toFixed(2)}% ${(y / (SYMBOLREIHEN - 1) * 100).toFixed(2)}%" aria-hidden="true"></i>`; };
const knopf = (a: string, text: string, neben = '', grund: string | null = null, art = '') => `<button type="button" data-a="${a}" class="${art}" ${grund ? 'disabled' : ''}><b>${text}</b>${grund || neben ? `<small>${grund || neben}</small>` : ''}</button>`;
/** Symbole für Tätigkeiten, Werte und Reiter */
const TATSYM: Record<string, string> = { futter: 'futter', wasser: 'wasser', putzen: 'putzen', fuehren: 'tor', ausritt: 'reiten', boden: 'boden', aufsitzen: 'reiten', misten: 'misten', maehen: 'heu', zaun: 'bauen', runde: 'futter', raus: 'tor', einstell: 'pferde', schlafen: 'mond', turbo: 'blitz', turbofohlen: 'blitz', stallrep: 'bauen', versetz: 'plan', abriss: 'bauen', stunde: 'reiten', auftrag: 'brief', turnier: 'turnier', fest: 'geschenk', kunst: 'stern', reise: 'koffer', gruss: 'brief' };
const WERTSYM: Record<string, string> = { Futter: 'futter', Wasser: 'wasser', Sauberkeit: 'putzen', Bewegung: 'reiten', Laune: 'froh', Gesundheit: 'gesund', Bindung: 'herz', Hufe: 'huf', Gehorsam: 'buch', Rittigkeit: 'reiten', Ausdauer: 'uhr', Schnelligkeit: 'blitz', Springvermögen: 'boden', Mist: 'misten', Zufrieden: 'froh' };
const TABSYM: Record<string, string> = { heute: 'brett', kalender: 'kalender', team: 'team', bestellen: 'bestellen', strecken: 'karte', turnier: 'turnier', reisen: 'koffer', alle: 'pferde', zucht: 'zucht', markt: 'markt', buch: 'buch', geschichten: 'blase', menschen: 'team', funde: 'truhe', erfolge: 'erfolge', hoefe: 'dorf', woche: 'kalender', ziele: 'herz', rang: 'pokal', garderobe: 'reiten', shop: 'truhe', einstellungen: 'menue', pflege: 'herz', koennen: 'stern', bauten: 'bauen', raeume: 'raum', projekte: 'plan' };
/** Große Kachel für eine Tätigkeit, mit Symbol und wahlweise dem Stand des Werts, den sie auffüllt. */
const kachel = (a: string, text: string, neben = '', grund: string | null = null, wert = -1) => { const [k, x, y] = a.split(':'); return `<button type="button" data-a="${a}" class="tat" ${grund ? 'disabled' : ''}>${sym(k === 'zu' ? { team: 'team', raeume: 'raum', zucht: 'zucht', heute: 'geschenk', turnier: 'pokal' }[y] || 'stern' : TATSYM[k === 'tu' ? x : k] || 'stern')}<b>${text}</b><small>${grund || neben}</small>${wert >= 0 ? `<i class="fuell"><u class="${wert < 30 ? 'rot' : wert < 60 ? 'gelb' : ''}" style="width:${Math.round(wert)}%"></u></i>` : ''}</button>`; };
const zahlT = (n: number) => Math.floor(n).toLocaleString('de-DE');
const preis = (n: number) => `<span class="preis">${sym('taler')}${zahlT(n)}</span>`, goldPreis = (n: number) => `<span class="preis">${sym('gold')}${n}</span>`;
const balken = (name: string, v: number, grenze = 0) => `<div class="bal">${sym(WERTSYM[name] || 'stern')}<i><u style="width:${Math.round(v)}%" class="${name === 'Mist' ? v > 60 ? 'rot' : 'w' : grenze ? 'w' : v < 30 ? 'rot' : v < 60 ? 'gelb' : ''}"></u>${grenze ? `<s style="left:${Math.round(grenze)}%"></s>` : ''}<span>${name}</span><em>${Math.round(v)}</em></i></div>`;
const werteListe = (l: string[]) => `<div class="bals">${l.join('')}</div>`;
const zeile = (name: string, info: string, k = '', bild = '') => `<li>${bild}<div><b>${name}</b>${info ? `<p>${info}</p>` : ''}</div>${k}</li>`;
const sternZeile = (n: number) => `<span class="sterne" role="img" aria-label="${n} von 5 Sternen">${[1, 2, 3, 4, 5].map(i => sym('stern', i <= n ? '' : 'aus')).join('')}</span>`;
const mehrzahl = (n: number, eins: string, viele: string) => `${n} ${n === 1 ? eins : viele}`;
const fort = (ist: number, soll: number) => `<i class="fort"><u style="width:${Math.round(klemm(ist / soll, 0, 1) * 100)}%"></u></i>`;
/** Reiter im Kopf eines Blatts. Der gewählte steht in wahl[blatt]. */
const reiter = (blatt: string, l: [string, string, number?][], wahl: Record<string, string>) => { const an = l.some(x => x[0] === wahl[blatt]) ? wahl[blatt] : l[0][0]; wahl[blatt] = an; return `<div class="tabs" role="tablist">${l.map(([k, t, n]) => `<button type="button" role="tab" data-a="wahl:${blatt}:${k}" aria-selected="${k === an}">${sym(TABSYM[k] || 'stern')}<b>${t}</b>${n ? `<em>${n}</em>` : ''}</button>`).join('')}</div>`; };
const waehler = (feld: string, l: [string, string, string?, string?][], an: string) => `<div class="reiter">${l.map(([k, t, n, g]) => `<button type="button" data-a="wahl:${feld}:${k}" aria-pressed="${k === an}" ${g ? 'disabled' : ''}><b>${t}</b>${g || n ? `<small>${g || n}</small>` : ''}</button>`).join('')}</div>`;

// ---------------------------------------------------------------- Bilder: kleine Leinwände, die nach und nach gemalt werden

const bildchen = (was: string, w: number, h: number, kenn: unknown = '') => `<canvas data-b="${esc(was)}" data-k="${kenn === '' ? '' : summe32(JSON.stringify(kenn))}" width="${w}" height="${h}"></canvas>`;
const pferdKenn = (p: { fell: string; maehne: string; rasse?: string; halfter?: string; zeichen?: Abzeichen }) => [p.fell, p.maehne, p.rasse, p.halfter, p.zeichen];
const pferdImg = (p: Pferd, art: 'kopf' | 'ganz' | 'freikopf' | 'freiganz' = 'kopf') => bildchen(`${art}:${p.id}`, ...({ kopf: [128, 128], ganz: [216, 162], freikopf: [168, 168], freiganz: [384, 288] } as Record<string, [number, number]>)[art], pferdKenn(p));
/** Figur bis zur Hüfte, freigestellt, für Gespräche und den Start */
const figurImg = (wer: string, s?: Spielstand, w = 360, h = 460) => bildchen('figur:' + wer, w, h, wer === 'spielerin' && s ? [s.jacke, s.haar, s.haut, s.hut] : '');
const kopfImg = (wer: string, w = 144, h = 172, s?: Spielstand) => bildchen('mensch:' + wer, w, h, wer === 'spielerin' && s ? [s.jacke, s.haar, s.haut, s.hut] : '');
const kraftBild = (k: Kraft): MenschBild => { const n = parseInt(k.id.slice(1)) || 0; return { jacke: JACKEN_P[n % 4], haar: HAARE_P[n % 5], haut: HAUT_P[(n >> 1) % 4], frisur: WNAMEN.includes(k.name) ? (['zopf', 'lang', 'dutt', 'locken'] as const)[n % 4] : 'kurz', bart: !WNAMEN.includes(k.name) && n % 2 === 1, schuerze: k.rolle === 'koch' ? '#f4f0e4' : undefined }; };
const kindBild = (n: string): MenschBild => ({ jacke: ['#e0559a', '#2f8a5b', '#e58a2e'][n.length % 3], haar: ['#5a3a22', '#d9b05e', '#2b1d18'][n.charCodeAt(0) % 3], haut: ['#eebf9b', '#c98d62', '#f3cfae'][(n.length + 1) % 3], kind: true, helm: true, frisur: n.charCodeAt(1) % 2 ? 'zopf' : 'kurz' });
const kartenBild = (b: Karte['bild']): MenschBild => ({ jacke: b.jacke, haar: b.haar, haut: b.haut, frisur: 'zopf', ...(b.hut ? { hut: HUT_FARBE[b.hut] } : {}) });
/** Findet zu einer Bildkennung das passende 3D-Motiv. */
function motivZu(was: string, w: number, h: number, s: Spielstand): HTMLCanvasElement | null {
  const [art, ...r] = was.split(':'), id = r.join(':'), alle = () => [...s.pferde, ...s.markt, ...s.angebote.map(a => a.pferd)].find(p => p.id === id);
  switch (art) {
    case 'kopf': case 'ganz': case 'freikopf': case 'freiganz': { const p = alle(); return p ? motivPferd(pferdBild(p), w, h, art.endsWith('kopf') ? 'kopf' : 'ganz', art[0] === 'f') : null; } case 'figur': return motivFigur(id, w, h, s); case 'bau': return motivBau(id, w, h, s); case 'mensch': return motivKopf(id, w, h, s);
    case 'kraft': { const k = s.personal.concat(s.bewerber).find(x => x.id === id); return k ? motivMensch(kraftBild(k), w, h) : null; } case 'kind': return motivMensch(kindBild(id), w, h); case 'hof': { const k = netz.tal.hoefe.find(x => x.id === id); return k ? motivMensch(kartenBild(k.bild), w, h) : null; }
    case 'handel': { const p = netz.tal.markt.find(x => x.id === id)?.pferd; return p ? motivPferd({ ...pferdBild(p), id: 'x' }, w, h, 'ganz') : null; } case 'rang': { const p = netz.tal.rang.pferde[+id]?.pferd; return p ? motivPferd({ ...pferdBild(p as unknown as Pferd), id: 'x' }, w, h) : null; }
    case 'hengst': { const v = deckhengste(s)[+id], f = v && FARBEN[farbName(v.gene)]; return v ? motivPferd(pferdBild({ fell: f[0], maehne: f[1], rasse: v.rasse, name: v.name, id: v.name, ...(v.zeichen ? { zeichen: v.zeichen } : {}) }), w, h, 'ganz') : null; } case 'farbe': return motivPferd(pferdBild({ fell: FARBEN[id][0], maehne: FARBEN[id][1], id: 'f' }), w, h, 'ganz');
    case 'muster': return motivPferd({ ...pferdBild({ fell: '#8a4b28', maehne: '#2a1a14', id: 'm' }), zeichen: { kopf: id[0] === 'k' ? +id[1] : 0, beine: id === 'b4' ? [.5, .5, .5, .5] : [0, 0, 0, 0], muster: id[0] === 'm' ? +id[1] : 0 } }, w, h, id[0] === 'k' ? 'kopf' : 'ganz');
    case 'kurs': { const p = kursFinden(s, id); return p ? parcoursPlan(p, w, h) : null; } case 'sprung': return motivSprung(+r[0], +r[1], w, h);
    case 'raum': { const r = raum(s, id); return motivRaum(r?.stand === 2 ? r : { id, stand: 0, rest: 0, stil: 'landhaus', moebel: [] }, w, h); } case 'moebel': return motivMoebel(r[0], r[1] as Stil, w, h); default: return null;
  }
}
const motivMensch = (b: MenschBild, w: number, h: number): HTMLCanvasElement => { const k = 'mm' + summe32(JSON.stringify(b)); KOPFBILD[k] = b; return motivKopf(k, w, h); };
let bilderOffen = true;
/** Malt offene Bilder, aber nie länger als ein paar Millisekunden je Bild der Animation. */
function maleBilder(s: Spielstand, ms = 9) {
  if (!bilderOffen) return; const bis = performance.now() + ms; let versteckt = false; for (const c of document.querySelectorAll<HTMLCanvasElement>('canvas[data-b]:not([data-ok])')) { if (!c.offsetParent && c.offsetWidth === 0) { versteckt = true; continue; } const m = motivZu(c.dataset.b!, c.width, c.height, s), g = c.getContext('2d')!; g.clearRect(0, 0, c.width, c.height); if (m) g.drawImage(m, 0, 0); c.dataset.ok = '1'; if (performance.now() > bis) return; } bilderOffen = versteckt;
}

// ---------------------------------------------------------------- Abgleich: ändert nur, was sich geändert hat. Fokus, Eingaben, Bilder und Bildlauf bleiben.

const htmlAlt = new Map<string, string>();
function setz(id: string, html: string) { if (htmlAlt.get(id) === html) return; htmlAlt.set(id, html); const t = document.createElement('template'); t.innerHTML = html; gleiche($(id), t.content); bilderOffen = true; }
function gleiche(a: Node, n: Node) {
  const A = [...a.childNodes], N = [...n.childNodes]; for (let i = 0; i < Math.max(A.length, N.length); i++) {
    const x = A[i], y = N[i]; if (!y) { a.removeChild(x); continue; } if (!x) { a.appendChild(y); continue; }
    if (x.nodeType !== y.nodeType || x.nodeName !== y.nodeName) { a.replaceChild(y, x); continue; } if (x.nodeType !== 1) { if (x.nodeValue !== y.nodeValue) x.nodeValue = y.nodeValue; continue; }
    const X = x as HTMLElement, Y = y as HTMLElement; if (X.id !== Y.id) { a.replaceChild(Y, X); continue; }
    if (X.nodeName === 'CANVAS' && (X.dataset.b !== Y.dataset.b || X.dataset.k !== Y.dataset.k)) { a.replaceChild(Y, X); continue; }
    for (const q of [...X.attributes]) if (!Y.hasAttribute(q.name) && q.name !== 'data-ok') X.removeAttribute(q.name); for (const q of [...Y.attributes]) if (X.getAttribute(q.name) !== q.value) X.setAttribute(q.name, q.value);
    if (X.nodeName !== 'CANVAS' && X.nodeName !== 'TEXTAREA') gleiche(X, Y);
  }
}

// ---------------------------------------------------------------- Blätter

type BlattArt = 'pferd' | 'bau' | 'bauen' | 'brett' | 'reiten' | 'pferde' | 'dorf' | 'tal' | 'hof' | 'menue' | 'ziele' | 'gast' | 'parcours' | 'kurs';
type Blatt = { art: BlattArt; id?: string } | null;
interface BlattHtml { titel: string; kopf?: string; html: string }

const GEDANKE = (p: Pferd): string => {
  const b = p.bed; if (b.gesund < 45) return 'wirkt matt'; if (p.hufe < 20) return 'braucht den Hufschmied'; const k = (['futter', 'wasser', 'sauber', 'bewegung'] as const).slice().sort((x, y) => b[x] - b[y])[0];
  if (b[k] < 45) return { futter: 'hat Hunger', wasser: 'hat Durst', sauber: 'ist schmutzig', bewegung: 'will raus' }[k]; return b.laune > 75 ? 'ist glücklich' : 'ist zufrieden';
};
/** Was dem Pferd am meisten fehlt, als Symbol. Leer, wenn alles gut ist. */
const NOT = (p: Pferd): string => { const b = p.bed; if (b.gesund < 45) return 'gesund'; if (p.hufe < 20) return 'huf'; const k = (['futter', 'wasser', 'sauber', 'bewegung'] as const).slice().sort((x, y) => b[x] - b[y])[0]; return b[k] < 45 ? { futter: 'futter', wasser: 'wasser', sauber: 'putzen', bewegung: 'tor' }[k] : ''; };
/** Der größte Knopf auf dem Blatt: aufsitzen und selbst durchs Tal reiten. Vor dem Ende der Einführung gibt es ihn nicht. */
const freiReiten = (s: Spielstand, p: Pferd | undefined) => s.tut < TUT_ENDE ? '' : `<div class="akt eins frei">${knopf(`aufsitzen:${p?.id}`, `${sym('reiten')}Frei reiten`, 'Durchs ganze Tal, so weit du willst', p ? rittHindernis(s, p.id) : 'Kein Pferd', 'gelbk')}</div>`;
/** Die sechs festen Strecken für ein Pferd. */
const kurzeAusritte = (s: Spielstand, p: Pferd) => `<h3>Kurze Ausritte</h3><div class="akt">${Object.keys(STRECKEN).filter(x => !STRECKEN[x].reise).map(x => knopf(`tu:ausritt:${p.id}:${x}`, STRECKEN[x].name, `${dauer(s, 'ausritt', p.id)} Min.`, hindernis(s, 'ausritt', p.id, x), 'leise')).join('')}</div>`;
function pferdBlatt(s: Spielstand, p: Pferd, wahl: Record<string, string>): BlattHtml {
  const h = (k: Handlung, extra = '', id2 = '', name = HANDLUNG[k].name, wert = -1) => kachel(`tu:${k}:${p.id}${id2 ? ':' + id2 : ''}`, name, extra || `${dauer(s, k, p.id)} Min.`, hindernis(s, k, p.id, id2), wert), t = s.traechtig.find(x => x.stute === p.id), g = pferdGene(p), frei = s.stufe > 1;
  const kopf = `<div class="held weide">${pferdImg(p, 'freiganz')}<div><b>${p.rasse}</b><p>${p.art}, ${p.fohlen ? `Fohlen, noch ${mehrzahl(p.fohlen, 'Tag', 'Tage')}` : p.alter + ' Jahre'}, ${p.charakter}</p><strong>${sym(NOT(p) || 'froh')}${GEDANKE(p)}</strong></div></div>`;
  const tabs = frei ? reiter('pferd', [['pflege', 'Pflege'], ['koennen', 'Können'], ['buch', 'Zuchtbuch']], wahl) : '', tab = frei ? wahl.pferd : 'pflege', str = wahl.strecke && !streckeZu(s, wahl.strecke) ? wahl.strecke : 'dorf';
  if (tab === 'koennen') return { titel: p.name, kopf: tabs, html: `${kopf}${werteListe(WERTE.map(w => balken(WERT_NAME[w], p.wert[w], p.anlage[w])))}<p class="zeile">Der Strich zeigt die Anlage. Weiter kommt dieses Pferd nicht.</p><div class="akt taten">${h('boden')}${h('ausritt', STRECKEN[str].name, str)}</div>
    <h3>Lektionen</h3><ul class="li">${Object.entries(LEKTIONEN).map(([l, L]) => { const v = p.kunst?.[l] || 0; return zeile(L.name, L.info + (v ? fort(v, 100) : ''), knopf(`tu:kunst:${p.id}:${l}`, v >= 100 ? 'Zeigen' : 'Üben', '', hindernis(s, 'kunst', p.id, l), v >= 100 ? 'leise' : 'gelbk')); }).join('')}</ul>` };
  if (tab === 'buch') {
    const a = (x: Ahne | undefined, r: string) => x ? `<li><b>${x.name}</b><p>${r}, ${x.farbe}</p>${x.mu || x.va ? `<ul>${x.mu ? `<li>${x.mu.name}, ${x.mu.farbe}</li>` : ''}${x.va ? `<li>${x.va.name}, ${x.va.farbe}</li>` : ''}</ul>` : ''}</li>` : '', vk = verkaufHindernis(s, p), [von, bis] = preisRahmen(p);
    return { titel: p.name, kopf: tabs, html: `${kopf}<p class="zeile">${pferdFarbe(p)}, ${zeichenText(p)}. ${g.m === 2 ? 'Gehört zur alten Schlosslinie.' : g.m === 1 && s.gesehen.includes('tagebuch') ? 'Trägt das Mondsilber der Schlosslinie verdeckt.' : ''} ${t ? `Tragend, das Fohlen kommt in ${mehrzahl(t.tage, 'Tag', 'Tagen')}.` : ''} ${p.siege ? `Turniersiege: ${p.siege}.` : ''}</p>
      ${p.mutter || p.vater ? `<ul class="baumli">${a(p.mutter, 'Mutter')}${a(p.vater, 'Vater')}</ul>` : ''}${t ? `<div class="akt">${knopf(`turbofohlen:${p.id}`, 'Turbo: Fohlen morgen', '1 Goldhufeisen', s.gold < 1 ? 'Kein Goldhufeisen' : t.tage < 2 ? 'Kommt morgen' : null)}</div>` : ''}
      <form class="reihe"><label for="pname">Name</label><input id="pname" maxlength="14" autocomplete="off" placeholder="${p.name}"><button type="button" data-a="tauf:${p.id}"><b>Umbenennen</b></button></form>
      <h3>Verkaufen</h3><div class="akt">${knopf(`verkauf:${p.id}`, 'An den Händler', `${verkaufsPreis(p)} Taler`, vk, 'leise')}</div>${netz.art === 'lokal' ? '' : `<form class="reihe"><label for="ppreis">Im Talmarkt anbieten, ${von} bis ${bis} Taler</label><input id="ppreis" type="number" inputmode="numeric" min="${von}" max="${bis}" step="10" placeholder="${verkaufsPreis(p)}"><button type="button" data-a="anbieten:${p.id}" ${vk || s.angebote.length > 2 ? 'disabled' : ''}><b>Anbieten</b></button></form>`}` };
  }
  const los = s.tut >= TUT_ENDE; return { titel: p.name, kopf: tabs, html: `${kopf}${freiReiten(s, p)}<div class="akt taten">${h('futter', '', '', undefined, p.bed.futter)}${h('wasser', '', '', undefined, p.bed.wasser)}${h('putzen', '', '', undefined, p.bed.sauber)}${h('fuehren', '', '', p.ort === 'stall' ? 'Auf die Koppel' : 'In den Stall')}${los ? h('boden', '', '', undefined, p.bindung).replace('class="tat"', 'class="tat" style="grid-column:span 2"') : h('ausritt', '', '', undefined, p.bed.bewegung) + h('boden', '', '', undefined, p.bindung)}</div>${los ? kurzeAusritte(s, p) : ''}${werteListe([balken('Laune', p.bed.laune), balken('Gesundheit', p.bed.gesund), balken('Bewegung', p.bed.bewegung), balken('Bindung', p.bindung), balken('Hufe', p.hufe)])}${frei ? '' : `<h3>Können</h3>${werteListe(WERTE.map(w => balken(WERT_NAME[w], p.wert[w], p.anlage[w])))}`}` };
}
function bauBlatt(s: Spielstand, b: Bau): BlattHtml {
  const i = BAUTEN[b.art], h = (k: Handlung, id = b.id, name = HANDLUNG[k].name, neben = '') => kachel(`tu:${k}:${id}`, name, neben || `${dauer(s, k, id)} Min.`, hindernis(s, k, id)); let t = `<p class="zeile">${i.info}</p>`, a = '';
  if (b.arbeit) { t = '<p class="zeile">Baustelle. Morgen früh ist alles fertig.</p>'; if (s.tut >= TUT_ENDE) a = kachel(`turbo:${b.id}`, 'Turbo: sofort fertig', '1 Goldhufeisen', s.gold < 1 ? 'Kein Goldhufeisen' : null); }
  else switch (b.art) {
    case 'stall': t = `<p class="zeile">${b.ok ? `${b.w === 4 ? 'Drei' : 'Zwei'} Boxen, das Dach ist dicht.` : 'Das Dach ist undicht, eine Box ist nicht zu gebrauchen.'}</p>${balken('Mist', b.mist)}`; a = h('misten') + (b.ok ? '' : kachel(`stallrep:${b.id}`, 'Stall instand setzen', `${STALL_PREIS} Taler, über Nacht`, s.taler < STALL_PREIS ? `${STALL_PREIS} Taler nötig` : null)); break;
    case 'koppel': t = `<p class="zeile">${b.ok ? `Weide für ${b.w === 5 ? 'drei' : 'zwei'} Pferde. Hier grasen und laufen sie von allein.` : 'Der Zaun ist morsch, das Gras steht hüfthoch.'}</p>`; if (!b.ok) a = h('zaun', b.id, 'Zaun reparieren', `${ZAUN_PREIS} Taler, 60 Min.`); break;
    case 'wiese': t = `<p class="zeile">${b.reif >= 3 ? 'Das Gras steht hoch und trocken.' : `Reif in ${mehrzahl(3 - b.reif, 'Tag', 'Tagen')}.`}</p>`; a = h('maehen'); break;
    case 'halle': t = '<p class="zeile">Hier wird geritten, wenn es draußen regnet.</p>'; break; case 'haus': a = kachel('schlafen', 'Schlafen gehen', 'bis 6 Uhr', s.min < 1080 ? 'Ab 18 Uhr' : null); break;
    case 'estall': a = h('einstell', '', 'Einsteller versorgen', '40 Min.') + kachel('zu:brett:team', 'Alle Einsteller', `${s.einsteller.length} von ${zahlBau(s, 'estall') * 4} Boxen`); break; case 'gutshaus': a = kachel('zu:bauen:raeume', 'Räume ansehen', '', s.stufe < 3 ? 'Ab ' + STUFEN[3] : null); break;
    case 'zucht': case 'hengst': a = kachel('zu:pferde:zucht', 'Zur Zucht'); break; case 'tplatz': case 'reitbahn': case 'remise': a = kachel('zu:brett:heute', 'Feste ansehen'); break; case 'stueb': a = kachel('zu:reiten:turnier', 'Pokale ansehen'); break;
  }
  if (!b.arbeit && s.stufe > 1 && (b.art === 'stall' || b.art === 'marstall' || b.art === 'zucht')) a += h('runde', '', 'Stallrunde', 'Alle füttern und tränken, 30 Min.') + h('raus', '', 'Alle raus oder rein', '15 Min.');
  const fest = b.art === 'haus' || b.art === 'gutshaus' || b.arbeit; return { titel: i.name, html: `<div class="held bau">${bildchen('bau:' + b.art, 240, 200)}<div>${t}</div></div><div class="akt taten">${a}${fest || s.tut < TUT_ENDE ? '' : kachel(`versetz:${b.id}`, 'Versetzen', 'kostenlos') + kachel(`abriss:${b.id}`, 'Abreißen', i.preis ? `+${Math.floor(i.preis / 2)} Taler` : '', abrissHindernis(s, b))}</div>` };
}
const BAUGRUPPEN: [string, string, Bauart[]][] = [['stall', 'Stall und Weide', ['stall', 'koppel', 'wasser', 'mist', 'paddock', 'wasch', 'estall', 'zucht', 'hengst', 'schmiede', 'marstall']], ['reiten', 'Reiten', ['halle', 'sattel', 'platz', 'gelaende', 'tplatz', 'reitbahn', 'remise']], ['hof', 'Hof', ['gutshaus', 'wiese', 'heuboden', 'feld', 'stueb', 'parkplatz', 'laden', 'park']], ['schmuck', 'Schmuck', (Object.keys(BAUTEN) as Bauart[]).filter(a => BAUTEN[a].deko)]];
function bauenBlatt(s: Spielstand, wahl: Record<string, string>): BlattHtml {
  const kopf = s.stufe > 2 ? reiter('bauen', [['bauten', 'Gebäude'], ['raeume', s.stufe > 3 ? 'Schloss' : 'Räume'], ['projekte', 'Projekte']], wahl) : '', tab = kopf ? wahl.bauen : 'bauten';
  if (tab === 'raeume') return { titel: s.stufe > 3 ? 'Schloss' : 'Räume', kopf, html: `<p class="zeile">Verschiedene Möbel in einem Stil bringen Sterne, Sterne bringen Gäste.${s.stufe > 3 ? ` Im Schloss: ${schlossSterne(s)} von 40.` : ''}</p><ul class="raeume">${Object.keys(RAEUME).filter(r => RAEUME[r].stufe <= s.stufe + 1).map(id => { const r = raum(s, id), i = RAEUME[id], f = r?.stand === 2; return `<li class="${f ? '' : 'alt'}">${bildchen('raum:' + id, 400, 220, r)}<div><b>${i.name}</b>${f ? sternZeile(sterne(r!)) : `<p>${i.info}</p>`}</div>${f ? knopf(`raum:${id}`, 'Einrichten', '', null, 'gelbk') : r ? knopf(`turboraum:${id}`, 'Turbo: sofort fertig', `Noch ${mehrzahl(r.rest, 'Nacht', 'Nächte')}, 1 Goldhufeisen`, s.gold < 1 ? `Noch ${mehrzahl(r.rest, 'Nacht', 'Nächte')}` : null) : knopf(`restaurieren:${id}`, preis(i.preis), mehrzahl(i.naechte, 'Nacht', 'Nächte') + ' Arbeit', raumHindernis(s, id), 'gelbk')}</li>`; }).join('')}</ul>` };
  if (tab === 'projekte') return { titel: 'Projekte', kopf, html: `<p class="zeile">Große Vorhaben rund ums Schloss. Sie bleiben für immer und sind auch vom Tal aus zu sehen.</p><ul class="li">${zeile('Allee und Brücke', 'Der alte Weg vom Hof hinauf zum Schloss.', s.stufe > 3 || s.projekte.includes('allee') ? sym('haken') : knopf('allee', preis(ALLEE_PREIS), '', s.taler < ALLEE_PREIS ? 'Zu wenig Taler' : null, 'gelbk'))}${Object.entries(PROJEKTE).map(([id, p]) => zeile(p.name, p.info, s.projekte.includes(id) ? sym('haken') : knopf(`projekt:${id}`, preis(p.preis), '', projektHindernis(s, id), 'gelbk'))).join('')}</ul>` };
  const gr = BAUGRUPPEN.find(g => g[0] === wahl.baugruppe) || BAUGRUPPEN[0], k = (a: Bauart) => { const i = BAUTEN[a], g = bauHindernis(s, a), n = s.gratis['bau:' + a]; return `<li class="${g && g !== 'Zu wenig Taler' ? 'aus' : ''}">${bildchen('bau:' + a, 216, 180)}<div><b>${i.name}</b><p>${i.info}</p>${knopf(`setz:${a}`, n ? `Geschenkt, ${n} übrig` : preis(i.preis), '', g && g !== 'Zu wenig Taler' ? g : null, g ? 'knapp' : 'gelbk')}</div></li>`; };
  const l = gr[2].filter(a => (BAUTEN[a].stufe || 1) <= s.stufe + 1 && bauHindernis(s, a) !== 'Schon gebaut' && (!BAUTEN[a].frei || s.frei.includes('bau:' + a))), rest = gr[0] === 'schmuck' ? (Object.keys(BAUTEN) as Bauart[]).filter(a => BAUTEN[a].frei && !s.frei.includes('bau:' + a)).length : 0;
  return { titel: 'Bauen', kopf, html: `${waehler('baugruppe', BAUGRUPPEN.map(g => [g[0], g[1]]), gr[0])}<p class="zeile">${gr[0] === 'schmuck' ? `Schmuck steht sofort und macht den Hof bekannter.${rest ? ` ${rest} weitere Stücke stecken im Hofkalender und in den Geschichten des Dorfs.` : ''}` : 'Gebäude werden über Nacht fertig.'}</p><ul class="kat">${l.map(k).join('') || '<li><p>Hier steht schon alles.</p></li>'}</ul>` };
}
function gastBlatt(s: Spielstand, id: string): BlattHtml {
  const g = s.gaeste.find(x => x.id === id); if (!g) return { titel: 'Reitstunde', html: '<p class="zeile">Dieses Kind ist versorgt.</p>' }; const n = s.kinder[g.name] || 0, a = ABZEICHEN.find(x => x[1] > n);
  return { titel: g.name, html: `<div class="held">${bildchen('kind:' + g.name, 144, 162)}<p>${g.name} ${g.art === 'pony' ? 'möchte Pony reiten' : 'kommt zur Reitstunde'}. Gut gelaunte und gehorsame Pferde bringen mehr Taler.${n ? `<br><b>${mehrzahl(n, 'Stunde', 'Stunden')} bisher.${a ? ` Bis zum Abzeichen „${a[0]}“ fehlen ${a[1] - n}.` : ' Alle Abzeichen geschafft.'}</b>` : ''}</p></div><ul class="li">${s.pferde.filter(p => !istFohlen(p)).sort((x, y) => y.bed.laune + y.wert.gehorsam - x.bed.laune - x.wert.gehorsam).map(p => zeile(p.name, `Laune ${Math.round(p.bed.laune)}, Gehorsam ${Math.round(p.wert.gehorsam)}`, knopf(`stunde:${g.id}:${p.id}`, 'Los', '45 Min.', hindernis(s, 'stunde', g.id, p.id), 'gelbk'), pferdImg(p))).join('')}</ul>` };
}
const zielListe = (s: Spielstand) => `<ul class="ziel">${ziele(s).map(z => `<li class="${z.ok ? 'ok' : ''}">${z.ok ? sym('haken') : '<i class="offen"></i>'}<span>${z.text}</span>${z.stand && !z.ok ? `<em>${/^\d+$/.test(z.stand) ? Number(z.stand).toLocaleString('de-DE') : z.stand}</em>` : ''}</li>`).join('')}</ul>`;
function zieleBlatt(s: Spielstand): BlattHtml {
  const n = s.stufe, ende = n >= STUFE_ENDE; return { titel: ende ? 'Lebendes Erbe' : `Kapitel ${n}: ${KAPITEL[n]}`, html: `<p class="zeile">${ende ? 'Die große Geschichte ist erzählt. Diese Ziele bleiben, solange du magst.' : `Nächste Stufe: ${STUFEN[n + 1]}. ${n === 1 ? 'Sind alle Punkte erfüllt, steht die Reithalle unter „Bauen“ bereit.' : 'Sind alle Punkte erfüllt, beginnt sie am nächsten Morgen.'}`}</p>${zielListe(s)}<p class="zeile">Ansehen gibt es für zufriedene Pferde, Reitstunden, Aufträge, Turniere und einen schönen Hof.</p>` };
}
function blattHtml(s: Spielstand, bl: NonNullable<Blatt>, wahl: Record<string, string>): BlattHtml {
  switch (bl.art) {
    case 'pferd': { const p = pferd(s, bl.id!); return p ? pferdBlatt(s, p, wahl) : { titel: '', html: '' }; } case 'bau': { const b = s.bauten.find(x => x.id === bl.id); return b ? bauBlatt(s, b) : { titel: '', html: '' }; }
    case 'bauen': return bauenBlatt(s, wahl); case 'gast': return gastBlatt(s, bl.id!); case 'ziele': return zieleBlatt(s); case 'brett': return brettBlatt(s, wahl); case 'reiten': return reitenBlatt(s, wahl); case 'pferde': return pferdeBlatt(s, wahl); case 'dorf': return dorfBlatt(s, wahl);
    case 'tal': return talBlatt(s, wahl); case 'hof': return hofBlatt(s, bl.id!); case 'menue': return menueBlatt(s, wahl); case 'parcours': return parcoursBlatt(s, wahl); case 'kurs': return kursBlatt(s, bl.id!, wahl, s.ritt && pferd(s, s.ritt.p));
  }
}
