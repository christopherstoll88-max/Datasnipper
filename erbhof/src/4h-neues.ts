// Nach und nach, die Seite zum Ansehen: welche Reiter und Knöpfe es schon gibt, die Lernszene, der Zeiger und das Hofbuch.

/** Der Stand, für den gerade ein Blatt gebaut wird. */
let blickStand: Spielstand | null = null;
const gelernt = (id: string): boolean => !blickStand || offen(blickStand, id);
/** Welcher Reiter welche Neuheit braucht. Was hier fehlt, ist immer da. */
const TAB_NEU: Record<string, string> = {
  'brett:heute': 'kinder', 'brett:kalender': 'kalender', 'brett:team': 'team', 'brett:bestellen': 'bestellen', 'reiten:strecken': 'frei', 'reiten:turnier': 'turnier', 'reiten:reisen': 'reise', 'pferde:alle': 'markt', 'pferde:zucht': 'zucht', 'pferde:markt': 'markt', 'pferde:buch': 'sammlung',
  'dorf:geschichten': 'geschichten', 'dorf:menschen': 'leute', 'dorf:funde': 'funde', 'dorf:erfolge': 'erfolge', 'tal:hoefe': 'tal', 'tal:woche': 'talwoche', 'tal:ziele': 'gemeinsam', 'tal:rang': 'rang', 'tal:markt': 'talmarkt', 'bauen:bauten': 'bauen', 'bauen:raeume': 'raeume', 'bauen:projekte': 'projekte',
  'menue:figur': 'garderobe', 'menue:garderobe': 'garderobe', 'menue:shop': 'gold', 'pferd:schule': 'schule', 'pferd:wesen': 'kraulen', 'pferd:zeug': 'zeug', 'pferd:koennen': 'kunst', 'pferd:buch': 'buch', 'parcours:vorbild': 'kursbau', 'parcours:tal': 'kursbau', 'parcours:eigene': 'kursbau',
  'wesen:naschen': 'leckerli', 'wesen:draussen': 'fragen', 'wesen:fragen': 'fragen', 'wesen:reiten': 'freiarbeit', 'wesen:herde': 'herde',
};
const tabDa = (blatt: string, k: string): boolean => gelernt(TAB_NEU[blatt + ':' + k] || '');
/** Steht dieser Knopf schon auf dem Balken? Er kommt mit dem ersten Reiter, den es dort gibt. */
const balkenDa = (s: Spielstand, art: string): boolean => art === 'menue' || s.tut >= TUT_ENDE && Object.keys(TAB_NEU).some(k => k.startsWith(art + ':') && offen(s, TAB_NEU[k]));
/** Gibt es diese Tätigkeit schon? In der Einführung nur bis zum Schritt, der gerade dran ist. */
const tatDa = (s: Spielstand, h: Handlung | 'absatteln'): boolean => { if (s.tut < TUT_ENDE) { const n = TUTORIAL.findIndex(t => t.k === h); return n >= 0 && n <= s.tut; } return offen(s, TU_NEU[h as Handlung] || ''); };

const lernListe = (q: Neuheit) => `<ul class="lern">${q.so.map(([y, t]) => `<li>${sym(y)}<span>${t}</span></li>`).join('')}</ul>`;
const werName = (wer: string) => wer === 'tante' ? 'Großtante Adelheid' : MENSCHEN[wer]?.name || '';

/** Der Weg zum nächsten Handgriff: in der Einführung der Schritt, danach die Neuheit, die gerade gezeigt wird. */
interface Zeigt { weg: string[]; welt: string; text: string; wer: string }
function zeigtAuf(s: Spielstand, id: string): Zeigt | null {
  if (s.tut < TUT_ENDE) { const t = TUTORIAL[s.tut]; return { weg: [`pferd:${t.wo}`, t.k === 'absatteln' ? `absatteln:${t.wo}` : `tu:${t.k}:${t.wo}`], welt: t.wo, text: t.text, wer: 'nachbarin' }; }
  const q = s.neues && id in s.neues.offen ? NEU_VON[id] : null; if (!q) return null; const w = q.welt?.(s) || '', p = pferd(s, w); return { weg: q.weg.map(x => x.replace('{p}', w)), welt: w, text: q.tipp.replace('{p}', p?.name || ''), wer: q.wer };
}
let zeigEl: HTMLElement | null = null;
/** Hebt den letzten Knopf auf dem Weg hervor, der gerade zu sehen und noch nicht gedrückt ist. Liefert, ob es einen gibt. */
function zeigeWeg(z: Zeigt | null): boolean {
  let el: HTMLElement | null = null; if (z) for (const w of [...z.weg].reverse()) { const l = [...document.querySelectorAll<HTMLButtonElement>('#spiel ' + w.split('*').map((q, i) => !q ? '' : w.includes('*') ? `[data-a${i ? '$' : '^'}="${q}"]` : `[data-a="${q}"]`).join(''))].filter(b => b.offsetParent); if (!l.length) continue; const an = l.filter(b => !b.disabled); if (!an.length || an.some(b => b.getAttribute('aria-selected') === 'true' || b.getAttribute('aria-pressed') === 'true')) break; el = an[0]; break; }
  if (zeigEl && zeigEl !== el) zeigEl.classList.remove('zeig'); if (el) { if (el !== zeigEl) { const e = el, hin = () => { if (e.isConnected && zeigEl === e) e.scrollIntoView({ block: e.closest('.rumpf') ? 'center' : 'nearest', inline: 'nearest' }); }; setTimeout(hin, 60); setTimeout(hin, 400); } el.classList.add('zeig'); } zeigEl = el; return !!el;
}
/** Was gerade aufgeschlagen ist, zum Vergleich mit „sieh“ einer Neuheit. */
const blickKenn = (bl: Blatt, wahl: Record<string, string>): string => !bl ? '' : [bl.art, wahl[bl.art], bl.art === 'pferd' && wahl.pferd === 'wesen' ? wahl.wesen || 'kraulen' : ''].filter(Boolean).join(':');
const angesehen = (s: Spielstand, bl: Blatt, wahl: Record<string, string>): string => { const k = blickKenn(bl, wahl) + ':'; return k === ':' || !s.neues ? '' : Object.keys(s.neues.offen).find(id => { const w = NEU_VON[id]?.sieh; return !!w && k.startsWith(w + ':'); }) || ''; };

/** Alles zum Nachlesen: wer es erklärt hat, wie es geht, was noch aussteht. */
function hofbuch(s: Spielstand, wahl: Record<string, string>): string {
  const l = NEUHEITEN.filter(q => q.stufe === undefined || q.stufe <= s.stufe).filter(q => offen(s, q.id)), n = s.neues; if (n) l.sort((a, b) => n.kann.indexOf(b.id) - n.kann.indexOf(a.id)); const b = naechsterBesuch(s), wann = b ? b.wann[0].toUpperCase() + b.wann.slice(1) + (b.wann.startsWith('sobald') ? ',' : '') : '', was = !b ? '' : !b.wer ? 'kommt wieder etwas dazu' : b.wer === 'tante' ? 'findet sich im Haus ein Zettel von Adelheid' : `kommt ${werName(b.wer)} vorbei`;
  return `${b ? `<section class="kommt">${b.wer && b.wer !== 'tante' ? kopfImg(b.wer, 96, 115) : sym('blase')}<div><b>Als Nächstes</b><p>${wann} ${was}.</p></div></section>` : ''}
    <ul class="hofbuch">${l.map(q => { const auf = wahl.hofbuch === q.id, neu = !!n && q.id in n.offen; return `<li class="${auf ? 'auf' : ''}"><button type="button" data-a="wahl:hofbuch:${auf ? '' : q.id}" aria-expanded="${auf}">${sym(q.so[0][0])}<b>${q.name}</b>${neu ? '<em>noch nicht probiert</em>' : ''}</button>${auf ? `${lernListe(q)}<p class="von">Erklärt von ${werName(q.wer)}</p>${neu ? `<div class="akt eins">${knopf(`zeigmir:${q.id}`, 'Zeig mir das', '', null, 'gelbk')}</div>` : ''}` : ''}</li>`; }).join('')}</ul>${n ? `<p class="zeile">${mehrzahl(n.kann.length, 'Eintrag', 'Einträge')} im Hofbuch.</p>` : ''}`;
}
