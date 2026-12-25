// Das Blatt der Fohlenschule: eine Holztafel mit sechs Hufeisen, Messlatte, Charakterwaage und dem Knopf zum Üben.

/** Ein Hufeisen, das sich von unten her vergoldet. art: fertig, dran oder zu */
const hufeisenBild = (n: number, art: 'fertig' | 'dran' | 'zu', i: number) => {
  const id = `he${i}`, voll = Math.round(klemm(n)), a = art === 'zu' ? '#6b4a35' : '#a9a19b', b = art === 'fertig' ? '#ffcf2e' : '#f0a93a';
  return `<svg viewBox="0 0 64 66" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="1" x2="0" y2="0"><stop offset="${voll}%" stop-color="${b}"/><stop offset="${voll}%" stop-color="${a}"/></linearGradient></defs><path d="M9 60C2 40 2 20 13 10C24 0 40 0 51 10C62 20 62 40 55 60L43 60C48 44 49 30 42 22C36 16 28 16 22 22C15 30 16 44 21 60Z" fill="url(#${id})" stroke="#3d1a12" stroke-width="3" stroke-linejoin="round" ${art === 'zu' ? 'opacity=".55"' : ''}/>${art === 'zu' ? '' : `<path d="M15 16C24 5 40 5 49 16" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="3" stroke-linecap="round"/>`}${[[11, 46], [9.5, 33], [14, 20], [50, 20], [54.5, 33], [53, 46]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.3" fill="#3d1a12"/>`).join('')}</svg>`;
};
/** Balkenwaage: Links hängt, wohin es das Fohlen am meisten zieht, rechts, was gleich danach kommt. */
function charakterWaage(p: Pferd): string {
  const w = schulWaage(p).map((n, i) => [CHARAKTERE[i], n] as [string, number]).sort((a, b) => b[1] - a[1]), [[a, na], [b, nb]] = w, k = klemm((na - nb) / 8, .06, 1) * 13, dy = Math.sin(k * Math.PI / 180) * 88;
  const schale = (x: number, y: number, f: string) => `<path d="M${x} ${y}L${x - 24} ${y + 26}M${x} ${y}L${x + 24} ${y + 26}" stroke="#3d1a12" stroke-width="2"/><path d="M${x - 29} ${y + 26}H${x + 29}C${x + 25} ${y + 41} ${x - 25} ${y + 41} ${x - 29} ${y + 26}Z" fill="${f}" stroke="#3d1a12" stroke-width="3"/>`;
  return `<div class="waage" role="img" aria-label="Charakter: eher ${a}, dann ${b}"><svg viewBox="0 0 260 92"><path d="M122 88L127 17H133L138 88Z" fill="#a8683a" stroke="#3d1a12" stroke-width="3"/><path d="M42 ${22 + dy}L218 ${22 - dy}" stroke="#3d1a12" stroke-width="11" stroke-linecap="round"/><path d="M42 ${22 + dy}L218 ${22 - dy}" stroke="#c98a4b" stroke-width="6" stroke-linecap="round"/><circle cx="130" cy="22" r="7" fill="#ffcf2e" stroke="#3d1a12" stroke-width="3"/>${schale(42, 22 + dy, '#ffcf2e')}${schale(218, 22 - dy, '#e9d3a4')}</svg><b>${a}</b><b>${b}</b></div>`;
}
const ART_SYM: Record<SchulArt, string> = { sanft: 'hand', klar: 'fernglas', frech: 'huf' };
/** Locken, Zeigen oder Spielen */
const artWahl = (art: SchulArt) => `<div class="arten" role="radiogroup" aria-label="Wie willst du üben?">${(Object.keys(SCHULARTEN) as SchulArt[]).map(a => `<button type="button" role="radio" data-a="wahl:schulart:${a}" aria-checked="${a === art}">${sym(ART_SYM[a])}<b>${SCHULARTEN[a].name}</b></button>`).join('')}</div>`;
/** Fünf Kerben am Türpfosten, die erreichte ist mit Kreide nachgezogen. */
const messlatte = (n: number) => `<ol class="latte" aria-label="Größe ${n || 5} von 5">${[5, 4, 3, 2, 1].map(i => `<li class="${n === i || !n && i === 5 ? 'jetzt' : i < n || !n ? 'war' : ''}"></li>`).join('')}</ol>`;

/** Der Reiter „Schule“ auf dem Pferdeblatt. wahl.schulart: gewählte Art, wahl.schulsatz: „Pferd|Tag|Satz“ nach der letzten Übung. hoefe: wer Patin werden kann. */
function schulTeil(s: Spielstand, p: Pferd, wahl: Record<string, string>, hoefe: { id: string; name: string }[] = []): string {
  const q = schuleVon(p), dran = schulStufe(p), fertig = !!q.talent, gr0 = fohlenGroesse(p), art = (wahl.schulart in SCHULARTEN ? wahl.schulart : SCHUL_LIEB[p.charakter]) as SchulArt, i = Math.min(dran, 5), grund = schulHindernis(s, p, i), noch = Math.max(0, schulNoch(s, p)), h = schulHelfer(s, p);
  const [wer, tag, was] = (wahl.schulsatz || '').split('|'), satz = wer === p.id && +tag === s.tag ? was : '', text = satz ? satz : fertig ? '' : SCHULSTUFEN[i].tut.replace(/\{p\}/g, p.name);
  const eisen = `<ol class="eisen">${SCHULSTUFEN.map((x, k) => { const z = q.stand[k] >= SCHUL_REICHT ? 'fertig' : k === dran ? 'dran' : 'zu'; return `<li class="${z}" title="${x.name}: ${z === 'fertig' ? 'sitzt' : z === 'dran' ? 'ist dran' : 'kommt später'}">${hufeisenBild(z === 'fertig' ? 100 : q.stand[k] / SCHUL_REICHT * 100, z, k)}<b>${x.name.split(' ')[0]}</b></li>`; }).join('')}</ol>`;
  const bild = `<div class="stall">${messlatte(gr0)}<span class="fohl g${gr0 || 5}">${pferdImg(p, 'freiganz')}</span><p>${fertig ? 'Ausgelernt' : FOHLEN_WORT[gr0]}</p></div>`;
  const tafel = `<div class="schultafel"><h3>Fohlenschule</h3>${bild}${eisen}</div>`;
  if (fertig) { const t = TALENTE[q.talent!]; return `${tafel}<div class="kreide"><b>${t.name}</b><p>${satz || `${t.info} Das kann nur ${p.name}, und es steht auf keinem Markt.`}</p></div>${fach('Charakter', charakterWaage(p), p.charakter)}`; }
  const helfer = `<ul class="helfer">${[[h.mutter, 'herz', h.mutter ? `${h.mutter.name} sieht von nebenan zu` : p.mutter ? `Box neben ${p.mutter.name}: lernt leichter` : 'Neben einer Mutterstute lernt es sich leichter'], [h.freund, 'pferde', h.freund ? `${h.freund.name} macht alles mit` : 'Zu zweit auf der Koppel: spornt an']].map(([da, y, t]) => `<li class="${da ? 'da' : ''}">${sym(y as string)}<span>${t}</span></li>`).join('')}</ul>`;
  const pate = hoefe.find(k => k.id === q.pate), kind = fach('Patin', q.pate ? `<p class="zeile">${pate ? pate.name : 'Ein anderer Hof'} darf ${p.name} pflegen und einmal am Tag mit dem Fohlen üben.</p><div class="akt eins">${knopf(`patin:${p.id}:`, 'Patenschaft beenden', '', null, 'leise')}</div>` : hoefe.length ? `<p class="zeile">Jemand aus dem Tal darf ${p.name} pflegen und einmal am Tag etwas beibringen.</p><div class="koepfe klein">${hoefe.slice(0, 8).map(k => `<button type="button" data-a="patin:${p.id}:${k.id}">${bildchen('hof:' + k.id, 104, 96)}<b>${k.name}</b></button>`).join('')}</div>` : '<p class="zeile">Sobald andere Höfe im Tal stehen, kannst du hier eine Patin aussuchen.</p>');
  return `${tafel}<div class="kreide"><b>${satz ? 'Eben geübt' : SCHULSTUFEN[i].name}</b><p>${text}</p></div>${artWahl(art)}<p class="zeile">${SCHULARTEN[art].info}.${SCHUL_LIEB[p.charakter] === art ? ` Das liegt ${p.name}.` : ''}</p>
    <div class="akt eins ueben">${knopf(`ueben:${p.id}:${i}:${art}`, `${sym('huf')}Üben`, noch ? `Heute noch ${noch} Mal, je ${SCHUL_MIN} Min.` : '', grund, 'gelbk')}</div>${fach('Charakter', `${charakterWaage(p)}<p class="zeile">Locken macht verschmust, Zeigen mutig, Spielen verspielt. Was ${p.name} mitbringt, wiegt am Anfang schwerer.</p>`)}${fach('Wer mithilft', helfer)}${kind}`;
}
const schulReiter = (p: Pferd) => inSchule(p) || !!p.schule?.talent;
/** Auf der Pflegeseite eines Fohlens steht statt „Frei reiten“ der Weg zur Schule. */
const schulKachel = (s: Spielstand, p: Pferd) => { const n = Math.max(0, schulNoch(s, p)); return `<div class="akt eins frei">${knopf('wahl:pferd:schule', `${sym('huf')}Fohlenschule`, `${SCHULSTUFEN[Math.min(schulStufe(p), 5)].name}, ${n ? `heute noch ${n} Mal` : 'morgen wieder'}`, null, 'gelbk')}</div>`; };
/** Was die Patin auf dem Hofblatt eines anderen Hofs sieht. */
function patenTeil(s: Spielstand, hof: string, kinder: Patenkind[], ich: string, wahl: Record<string, string>): string {
  const l = kinder.filter(k => k.pate === ich); if (!l.length) return ''; const art = (wahl.schulart in SCHULARTEN ? wahl.schulart : 'sanft') as SchulArt;
  return `<h3>Deine Patenkinder</h3>${artWahl(art)}<ul class="kat">${l.map(k => { const i = k.stand.findIndex(v => v < SCHUL_REICHT), g = i < 0 ? 'Hat ausgelernt' : !k.offen ? 'Heute war schon Schule' : patenHindernis(s, hof, k.pferd.id, art); return `<li>${bildchen(`pate:${hof}:${k.pferd.id}`, 144, 128, pferdKenn(k.pferd as unknown as Pferd))}<div><b>${k.pferd.name}</b><p>${i < 0 ? 'Fertig' : SCHULSTUFEN[i].name}, eher ${k.charakter}</p><div class="akt">${knopf(`patenueben:${hof}:${k.pferd.id}:${art}`, 'Üben', '', g, 'gelbk')}${knopf(`patenpflege:${hof}:${k.pferd.id}`, 'Putzen', '', patenHindernis(s, hof, k.pferd.id, 'pflege'), 'leise')}</div></div></li>`; }).join('')}</ul>`;
}
/** Das Patenfohlen, wie das Spiel es braucht: nur Aussehen, Größe und Charakter. */
const patenPferd = (k: Patenkind): Pferd => ({ ...(k.pferd as unknown as Pferd), alter: 0, charakter: k.charakter, bindung: 40, ort: 'stall', bed: bed(80, 80, 80, 80, 80, 95) });
/** Ein kurzes Fest, wenn das Fohlen ausgelernt hat. */
function schulFest(s: Spielstand, p: Pferd, w: unknown, zeige: (o: { wer?: string; titel: string; html: string; knoepfe: [string, () => void, string?][] }) => void) {
  const q = w as { talent?: TalentId } | undefined; if (!q?.talent) return; const t = TALENTE[q.talent];
  zeige({ titel: `${p.name} hat ausgelernt`, html: `<div class="held weide">${pferdImg(p, 'freiganz')}<div><b>${t.name}</b><p>${p.name} ist ${p.charakter} geworden.</p></div></div><p>${t.info} Alle sechs Hufeisen glänzen. ${p.fohlen ? 'Morgen früh ist die Kinderbox zu klein.' : ''}</p>`, knoepfe: [['Gut gemacht', () => { }]] });
}
/** Kapitel 10 in den Zielen und bei den Geschichten. */
function winterKarte(s: Spielstand): string {
  const a = winterAufgabe(s); if (!a) return ''; const u = winterStand(s), t = WINTER[u.teil], p = winterKind(s);
  return `<ul class="kat"><li>${kopfImg(t.wer)}<div><b>Kapitel 10: ${KAPITEL[10]}</b><p>Teil ${u.teil + 1} von ${WINTER.length}</p><p><b>${a.text}</b></p>${a.soll > 1 ? fort(a.ist, a.soll) : ''}${a.tipp ? `<p class="gut">${a.tipp}</p>` : ''}${p && inSchule(p) ? knopf(`schule:${p.id}`, 'Zur Schultafel', '', null, 'gelbk') : ''}</div></li></ul>`;
}
