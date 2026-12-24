// Felder der Phasen 2 bis 4: Team, Turnier, Zucht, Räume, Feste, Ziele.

const HOCH: Partial<Record<Bauart, number>> = { haus: 88, stall: 74, halle: 104, heuboden: 74, sattel: 52, baum: 74, laterne: 60, mist: 28, wasser: 28, bank: 22, blumen: 18, estall: 74, zucht: 74, marstall: 104, wasch: 36, stueb: 64, gutshaus: 108, hengst: 70, laden: 60, remise: 72, hecke: 14, brunnen: 34, tplatz: 40 };
Object.assign(SYM, {
  team: '<circle cx="8" cy="8" r="3.600" stroke="currentColor" stroke-width="2.2"/><circle cx="17" cy="9" r="2.800" stroke="currentColor" stroke-width="2.2"/><path d="M2 20c0-8 12-8 12 0M16 15c4-1 6 2 6 5" stroke="currentColor" stroke-width="2.2"/>',
  turnier: '<circle cx="12" cy="9" r="6" stroke="currentColor" stroke-width="2.2"/><path d="m8.500 14-2 8 5.500-3 5.500 3-2-8M12 7v4" stroke="currentColor" stroke-width="2.2"/>',
  zucht: '<path d="M12 20C2 13 3 5 8 5c2.500 0 4 2.500 4 2.500S13.500 5 16 5c5 0 6 8-4 15z" stroke="currentColor" stroke-width="2.2"/>',
  schloss: '<path d="M3 21V8l2 2 2-2v5h3V5l2 2 2-2v8h3V8l2 2 2-2v13zM10 21v-4h4v4" stroke="currentColor" stroke-width="2"/>',
  stern: '<path d="m12 3 2.700 6 6.300.600-4.800 4.300 1.500 6.300L12 16.800 6.300 20.200l1.500-6.300L3 9.600 9.300 9z" fill="#ffc933" stroke="#a87512"/>', leer: '<path d="m12 3 2.700 6 6.300.600-4.800 4.300 1.500 6.300L12 16.800 6.300 20.200l1.500-6.300L3 9.600 9.300 9z" stroke="#b9a5ae" stroke-width="1.600"/>',
});
const sternZeile = (n: number) => `<span class="sterne" role="img" aria-label="${n} von 5 Sternen">${[1, 2, 3, 4, 5].map(i => sym(i <= n ? 'stern' : 'leer')).join('')}</span>`;
const zeile = (name: string, info: string, k: string) => `<li><div><b>${name}</b><p>${info}</p></div>${k}</li>`;

function pferdMehr(s: Spielstand, p: Pferd): string {
  if (s.stufe < 2) return ''; const g = pferdGene(p), vk = verkaufHindernis(s, p), t = s.traechtig.find(x => x.stute === p.id);
  const a = (x: Ahne | undefined, r: string) => x ? `<li><b>${x.name}</b><p>${r}, ${x.farbe}</p>${x.mu || x.va ? `<ul>${x.mu ? `<li>${x.mu.name}, ${x.mu.farbe}</li>` : ''}${x.va ? `<li>${x.va.name}, ${x.va.farbe}</li>` : ''}</ul>` : ''}</li>` : '';
  return `<h3>Zuchtbuch</h3><p class="zeile">Farbe ${pferdFarbe(p)}. ${g.m === 2 ? 'Gehört zur alten Schlosslinie.' : g.m === 1 && s.gesehen.includes('tagebuch') ? 'Trägt das Mondsilber der Schlosslinie verdeckt.' : ''} ${p.fohlen ? `Fohlen, ausgewachsen in ${p.fohlen} Tagen.` : ''} ${t ? `Tragend, das Fohlen kommt in ${t.tage} ${t.tage === 1 ? 'Tag' : 'Tagen'}.` : ''} ${p.siege ? `Turniersiege: ${p.siege}.` : ''}</p>
    ${p.mutter || p.vater ? `<ul class="baumli">${a(p.mutter, 'Mutter')}${a(p.vater, 'Vater')}</ul>` : ''}
    <form class="reihe"><label for="pname">Name</label><input id="pname" maxlength="14" autocomplete="off" placeholder="${p.name}"><button data-a="tauf:${p.id}"><b>Umbenennen</b></button></form>
    <div class="akt">${t ? knopf(`turbofohlen:${p.id}`, 'Turbo: Fohlen morgen', '1 Goldhufeisen', s.gold < 1 ? 'Kein Goldhufeisen' : t.tage < 2 ? 'Kommt morgen' : null) : ''}${knopf(`verkauf:${p.id}`, 'Verkaufen', `${verkaufsPreis(p)} Taler`, vk, 'leise')}</div>`;
}
function bauMehr(s: Spielstand, b: Bau): string {
  if (b.arbeit) return ''; switch (b.art) {
    case 'stall': case 'marstall': return s.stufe > 1 ? knopf('tu:runde:', 'Stallrunde', 'Alle füttern und tränken, 30 Min.', hindernis(s, 'runde', '')) + knopf('tu:raus:', 'Alle raus oder rein', '15 Min.', hindernis(s, 'raus', '')) : '';
    case 'estall': return knopf('tu:einstell:', 'Einsteller versorgen', '40 Min.', hindernis(s, 'einstell', '')) + knopf('blatt:team', 'Alle Einsteller', `${s.einsteller.length} von ${zahlBau(s, 'estall') * 4} Boxen`);
    case 'gutshaus': return knopf('blatt:schloss', 'Stube einrichten', '', s.stufe < 3 ? 'Ab ' + STUFEN[3] : null); case 'zucht': case 'hengst': return knopf('blatt:zucht', 'Zum Zuchtbuch');
    case 'tplatz': case 'reitbahn': case 'remise': return knopf('blatt:brett', 'Feste ansehen'); default: return '';
  }
}
const BAULISTE: Bauart[] = ['halle', 'gutshaus', 'marstall', 'reitbahn', 'remise', 'park', 'zucht', 'hengst', 'tplatz', 'gelaende', 'laden', 'feld', 'estall', 'platz', 'paddock', 'wasch', 'stueb', 'parkplatz', 'stall', 'koppel', 'wiese', 'wasser', 'mist', 'heuboden', 'sattel', 'brunnen', 'hecke', 'weg', 'blumen', 'bank', 'laterne', 'baum'];

function festListe(s: Spielstand): string {
  return `<h3>Feste und Veranstaltungen</h3><ul class="li">${Object.keys(FESTE).filter(f => FESTE[f].stufe <= s.stufe).map(f => zeile(festName(s, f), `${FESTE[f].info} Bringt etwa ${Math.round(FESTE[f].ein(s) / 10) * 10} Taler.`, knopf(`tu:fest:${f}`, preis(FESTE[f].preis), '4 Std.', hindernis(s, 'fest', f), 'gelbk'))).join('')}</ul>`;
}
const aufgabenListe = (s: Spielstand) => `<h3>Kleine Aufgaben</h3><ul class="li">${s.aufgaben.map(a => zeile(AUFGABEN[a.k][0], '25 Taler, verfällt nicht', `<b>${a.ist} / ${a.soll}</b>`)).join('')}</ul><p class="zeile">Hofkalender: Nach je fünf Aufgaben gibt es ein Goldhufeisen. Stand ${s.punkte % 5} von 5.</p>`;

function blatt2Html(s: Spielstand, bl: NonNullable<Blatt>, wahl: Record<string, string>): { titel: string; html: string } {
  switch (bl.art) {
    case 'ziele': return { titel: s.stufe >= 5 ? 'Schlossgestüt' : `Der Weg: ${STUFEN[s.stufe + 1] === STUFEN[s.stufe] ? 'das Schloss retten' : STUFEN[s.stufe + 1]}`, html: `<ul class="ziel">${ziele(s).map(z => `<li class="${z.ok ? 'ok' : ''}">${sym(z.ok ? 'haken' : 'offen')}<span>${z.text}</span>${z.stand && !z.ok ? `<em>${Number(z.stand).toLocaleString('de-DE')}</em>` : ''}</li>`).join('')}</ul>
      ${s.stufe === 3 && !s.projekte.includes('allee') ? `<ul class="li">${zeile('Allee und Brücke', 'Der alte Weg vom Hof hinauf zum Schloss.', knopf('allee', preis(ALLEE_PREIS), '', s.taler < ALLEE_PREIS ? 'Zu wenig Taler' : null, 'gelbk'))}</ul>` : ''}<p class="zeile">${s.stufe >= 5 ? 'Die Geschichte ist erzählt. Diese Sammelziele bleiben.' : 'Sind alle Punkte erfüllt, beginnt am nächsten Morgen die nächste Stufe.'}</p>${s.schleifen.length ? `<h3>Schleifen</h3><ul class="li">${s.schleifen.slice(-8).reverse().map(x => zeile(`Platz ${x.platz}, ${DISZ[x.disz].name}`, `${EBENEN[x.ebene].name}, ${x.pferd}, Tag ${x.tag}`, `<i class="rosette r${x.platz}"></i>`)).join('')}</ul>` : ''}` };
    case 'team': {
      const l = s.personal.reduce((a, k) => a + lohn(k), 0), zeig = (k: Kraft, neu: boolean) => `<li><canvas data-kraft="${k.id}" width="120" height="144"></canvas><div><b>${k.name}, ${ROLLEN[k.rolle].name}</b><p>${neu ? ROLLEN[k.rolle].info + ' ' : ''}${k.name} ${EIGENART[k.art]}. Können ${k.koennen}, Tempo ${k.tempo}, ${lohn(k)} Taler am Tag${k.spezial ? ', weitergebildet' : ''}.</p>${neu ? knopf(`einstellen:${k.id}`, 'Einstellen', '', s.taler < lohn(k) * 2 ? 'Zu wenig Taler' : null, 'gelbk') : `${balken('Laune', k.laune)}<div class="akt">${knopf(`praemie:${k.id}`, 'Prämie', '30 Taler', s.taler < 30 ? 'Zu wenig Taler' : k.laune > 95 ? 'Rundum froh' : null)}${knopf(`entlassen:${k.id}`, 'Entlassen', '', null, 'leise')}</div>`}</div></li>`;
      return { titel: 'Team und Kunden', html: `<p class="zeile">${s.personal.length ? `Gehälter: ${l} Taler am Tag.` : 'Noch arbeitest du allein.'}</p><ul class="kat">${s.personal.map(k => zeig(k, false)).join('')}</ul>
        ${zahlBau(s, 'estall') ? `<h3>Einsteller</h3><ul class="li">${s.einsteller.map(e => `<li><div><b>${e.pferd}</b><p>${e.name}${e.versorgt ? ', heute versorgt' : ', wartet auf Pflege'}</p>${balken('Zufrieden', e.froh)}</div></li>`).join('') || '<li><p>Noch ist keine Box vermietet. Neue Kunden kommen über Nacht.</p></li>'}</ul><div class="akt">${knopf('tu:einstell:', 'Alle versorgen', '40 Min.', hindernis(s, 'einstell', ''))}</div>` : ''}
        <h3>Bewerbungen</h3><ul class="kat">${s.bewerber.map(k => zeig(k, true)).join('') || '<li><p>Diese Woche ist niemand mehr da. Montag kommen neue Bewerbungen.</p></li>'}</ul>` };
    }
    case 'turnier': {
      const eb = (wahl.ebene && ebeneFrei(s, wahl.ebene as Ebene) === null ? wahl.ebene : 'dorf') as Ebene, ds = (Object.keys(DISZ) as Disz[]).filter(d => DISZ[d].ab.includes(eb)), d = (ds.includes(wahl.disz as Disz) ? wahl.disz : ds[0]) as Disz;
      return { titel: 'Turnier', html: `<p class="zeile">${wochentag(s) === 5 ? `Heute ist Turniertag. Starts: ${s.starts} von 2.` : `Turniertag ist Samstag. Heute ist ${TAGE[wochentag(s)]}.`}</p>
        <div class="reiter">${(Object.keys(EBENEN) as Ebene[]).filter(e => EBENEN[e].stufe <= s.stufe).map(e => `<button data-a="wahl:ebene:${e}" aria-pressed="${e === eb}" ${ebeneFrei(s, e) ? 'disabled' : ''}><b>${EBENEN[e].name}</b><small>${ebeneFrei(s, e) || `Sieg ${EBENEN[e].preis} Taler`}</small></button>`).join('')}</div>
        <div class="reiter">${ds.map(x => `<button data-a="wahl:disz:${x}" aria-pressed="${x === d}"><b>${DISZ[x].name}</b></button>`).join('')}</div>
        <p class="zeile">Zählt: ${d === 'schau' ? 'Anlagen, Laune und ein sauberes Fell' : DISZ[d].werte.map(w => WERT_NAME[w]).join(', ') + ', dazu Laune, Bindung und dein Ritt'}.</p>
        <ul class="li">${s.pferde.filter(p => d === 'schau' ? istFohlen(p) : !istFohlen(p)).sort((a, b) => eignung(b, d) - eignung(a, d)).map(p => zeile(p.name, `Eignung ${Math.round(eignung(p, d))}, Laune ${Math.round(p.bed.laune)}`, knopf(`tu:turnier:${p.id}:${eb}-${d}`, 'Starten', '', hindernis(s, 'turnier', p.id, `${eb}-${d}`), 'gelbk'))).join('') || '<li><p>Kein passendes Pferd im Stall.</p></li>'}</ul>` };
    }
    case 'zucht': {
      const st = s.pferde.filter(p => p.art === 'Stute' && !istFohlen(p)), p = st.find(x => x.id === wahl.stute) || st.find(x => !deckHindernis(s, x)) || st[0], hs = deckhengste(s), kennt = s.gesehen.includes('tagebuch');
      return { titel: 'Zucht', html: `${!zahlBau(s, 'zucht') || !zahlBau(s, 'hengst') ? '<p class="zeile">Für die Zucht braucht der Hof einen Zuchtstall und eine Hengststation.</p>' : ''}
        <h3>Stute</h3><div class="reiter">${st.map(x => `<button data-a="wahl:stute:${x.id}" aria-pressed="${x === p}"><b>${x.name}</b><small>${deckHindernis(s, x) || pferdFarbe(x)}${kennt && pferdGene(x).m === 1 ? ', Trägerin' : ''}</small></button>`).join('')}</div>
        <h3>Hengst</h3><ul class="kat">${hs.map((v, i) => `<li><canvas data-hengst="${i}" width="144" height="120"></canvas><div><b>${v.name}</b><p>${v.rasse}, ${farbName(v.gene)}, Anlagen um ${Math.round(WERTE.reduce((a, w) => a + v.anlage[w], 0) / 5)}.${kennt && v.gene.m ? ' Trägt die Schlosslinie.' : ''}</p>${p ? knopf(`decken:${p.id}:${v.name}`, v.preis ? preis(v.preis) : 'Eigener Hengst', '', deckHindernis(s, p, v), 'gelbk') : ''}</div></li>`).join('')}</ul>
        <p class="zeile">Ein Fohlen kommt nach sechs Tagen und ist nach zehn weiteren ausgewachsen.${kennt ? ' Mondsilber erscheint nur, wenn Stute und Hengst die Linie tragen.' : ''}</p>
        <h3>Farben im Zuchtbuch</h3><ul class="farben">${Object.keys(FARBEN).map(f => s.zuchtbuch.includes(f) ? `<li><canvas data-farbe="${f}" width="120" height="100"></canvas>${f}</li>` : `<li class="aus"><span>?</span>${f === 'Mondsilber' && !kennt ? 'Unbekannt' : f}</li>`).join('')}</ul>` };
    }
    case 'schloss': return { titel: s.stufe > 3 ? 'Schloss' : 'Räume', html: `<p class="zeile">Mehr verschiedene Möbel in einem Stil bringen Sterne. Sterne bringen Gäste.</p><ul class="kat">${Object.keys(RAEUME).filter(r => RAEUME[r].stufe <= s.stufe).map(id => { const r = raum(s, id), i = RAEUME[id]; return `<li><canvas data-raum="${id}" width="200" height="120"></canvas><div><b>${i.name}</b>${r?.stand === 2 ? sternZeile(sterne(r)) : `<p>${i.info}</p>`}${r?.stand === 2 ? knopf(`raum:${id}`, 'Einrichten', '', null, 'gelbk') : r ? knopf(`turboraum:${id}`, 'Turbo: sofort fertig', `Noch ${r.rest} ${r.rest === 1 ? 'Nacht' : 'Nächte'}, 1 Goldhufeisen`, s.gold < 1 ? `Noch ${r.rest} ${r.rest === 1 ? 'Nacht' : 'Nächte'}` : null) : knopf(`restaurieren:${id}`, preis(i.preis), '', raumHindernis(s, id), 'gelbk')}</div></li>`; }).join('')}</ul>` };
    default: return { titel: '', html: '' };
  }
}
const shopMehr = (s: Spielstand, aus: string | null) => `<ul class="li">${zeile('Goldhufeisen', '5 Stück', knopf('paket:gold', 'Testgutschrift', '', aus, 'gelbk'))}${s.stufe > 2 ? zeile('Premiumpferd', 'Lipizzaner, Friese oder Araber mit hohen Anlagen, 4 Goldhufeisen', knopf('premium', 'Tauschen', '', s.gold < 4 ? 'Zu wenig Hufeisen' : s.pferde.length + s.traechtig.length >= boxen(s) ? 'Keine Box frei' : null, 'gelbk')) : ''}</ul>`;

function maleMehr(w: HTMLElement, s: Spielstand) {
  const mit = (sel: string, f: (g: G, c: HTMLCanvasElement) => void) => w.querySelectorAll<HTMLCanvasElement>(`canvas[data-${sel}]`).forEach(c => { const g = c.getContext('2d')!; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); f(g, c); });
  const pf = (g: G, f: string, gr0 = 1) => { g.translate(56, 108); g.scale(.95 * gr0, .95 * gr0); zeichnePferd(g, { fell: FARBEN[f][0], maehne: FARBEN[f][1], blesse: false, socken: false, halfter: '#6b1d3a' }); };
  mit('hengst', (g, c) => { const v = deckhengste(s)[+c.dataset.hengst!]; if (v) pf(g, farbName(v.gene), v.groesse); }); mit('farbe', (g, c) => { g.scale(.84, .84); pf(g, c.dataset.farbe!); });
  mit('kraft', (g, c) => { const k = s.personal.concat(s.bewerber).find(x => x.id === c.dataset.kraft); if (!k) return; g.scale(1.5, 1.5); const n = parseInt(k.id.slice(1)); maleGesicht(g, n, WNAMEN.includes(k.name)); });
  mit('raum', (g, c) => { const id = c.dataset.raum!, r = raum(s, id); g.scale(.2, .2); zeichneRaum(g, id, r?.stand === 2 ? r : { id, stand: 0, rest: 0, stil: 'modern', moebel: [] }); if (r?.stand !== 2) { g.fillStyle = 'rgba(70,55,45,.72)'; g.fillRect(0, 0, 1000, 600); g.lineWidth = 7; g.strokeStyle = '#241a15'; for (const [x, y] of [[180, 60], [620, 30], [820, 160]]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 40, y + 70); g.lineTo(x + 15, y + 110); g.lineTo(x + 70, y + 190); g.stroke(); } for (let i = 0; i < 14; i++) oval(g, 100 + rausch(i) * 800, 480 + rausch(i + 5) * 100, 40, 22, i % 2 ? '#6d5d50' : '#8a7867'); } });
}
function maleGesicht(g: G, n: number, frau: boolean) {
  const haar = ['#5a3a22', '#d9b05e', '#2b1d18', '#b8502a', '#8b8b90'][n % 5], haut = ['#f3cfae', '#eebf9b', '#c98d62', '#8a5a3a'][(n >> 1) % 4]; oval(g, 40, 92, 34, 30, ['#2f6b4f', '#3d6d86', '#8f3a2a', '#5b6b84'][n % 4]); flaeche(g, [[32, 56], [48, 56], [46, 70], [34, 70]], ton(haut, -.12)); if (frau) oval(g, 40, 46, 25, 29, haar);
  oval(g, 40, 40, 20, 23, haut); g.beginPath(); g.moveTo(18, 40); g.bezierCurveTo(16, 8, 64, 8, 62, 40); g.bezierCurveTo(58, 28, 46, 24, 34, 25); g.bezierCurveTo(26, 27, 21, 32, 18, 40); g.fillStyle = haar; g.fill(); if (!frau && n % 2) { g.beginPath(); g.moveTo(22, 46); g.quadraticCurveTo(40, 80, 58, 46); g.quadraticCurveTo(40, 58, 22, 46); g.fillStyle = haar; g.fill(); }
  oval(g, 33, 40, 2.3, 3, '#1f1613'); oval(g, 48, 40, 2.3, 3, '#1f1613'); g.beginPath(); g.moveTo(33, 51); g.quadraticCurveTo(40, 58, 48, 51); g.lineWidth = 2.2; g.strokeStyle = '#8a3a34'; g.stroke();
}

const AUFSTIEG: Record<number, [string, string, string]> = {
  2: ['tante', 'Aus dem Hof ist ein Reiterhof geworden', 'In der neuen Halle steckt ein Umschlag am Balken: „{n}, wenn du das liest, steht die Halle. Dann kannst du auch den Rest. Such dir Hilfe, allein schafft das niemand. A.“ Ab jetzt gibt es Personal, Einstellpferde und samstags Turniere.'],
  3: ['nachbarin', 'Das Gutshaus ist bezogen', '„Ein eigenes Gestüt, {n}! Auf dem Dachboden steht übrigens noch eine Truhe von deiner Großtante. Die solltest du öffnen.“ Ab jetzt gibt es Zucht, die Landesmeisterschaft und den ersten Raum zum Einrichten.'],
  4: ['nachbarin', 'Der Weg zum Schloss ist frei', '„Die Brücke hält! Ich bin heute Morgen als Erste drübergegangen, das musste sein.“ Das Schloss kann jetzt Raum für Raum restauriert und eingerichtet werden. Dazu kommen Marstall, Reitbahn, Kutschen und große Feste.'],
  5: ['rabenau', 'Das Schloss erwacht', 'Die Tribüne ist voll bis auf den letzten Platz, und in der Mitte der Reitbahn steht ein mondsilbernes Pferd. Von Rabenau nimmt den Hut ab. „Meine Familie hat dieses Gestüt damals aufgegeben. Sie haben es zurückgeholt.“ Er geht, und diesmal kommt er nicht wieder. In der Bibliothek trägt {n} die neue Linie ins alte Zuchtbuch ein.'],
};

// ---------------------------------------------------------------- Raum-Editor

function raumEditor(s: Spielstand, r: Raum, melde: (t: string) => void, zu: () => void) {
  const c = $<HTMLCanvasElement>('raumcv'), g = c.getContext('2d')!; let wahl = -1, stil = r.stil, zieht = false, ab: [number, number] = [0, 0], kat = false;
  const mal = () => { const b = c.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); if (!b.width) return; c.width = b.width * d; c.height = b.height * d; g.scale(c.width / 1000, c.height / 600); zeichneRaum(g, r.id, r, wahl); };
  const rahmen = () => {
    $('raumtitel').innerHTML = `${RAEUME[r.id].name} ${sternZeile(sterne(r))}`; $('raumkasse').innerHTML = preis(Math.floor(s.taler)); const m = r.moebel[wahl];
    $('raumwahl').innerHTML = m ? `<b>${MOEBEL[m.art].name}, ${STILE[m.stil]}</b><button data-r="weg"><b>Verkaufen</b><small>+${Math.floor(MOEBEL[m.art].preis / 2)} Taler</small></button><button data-r="ok"><b>Fertig</b></button>` : `<span>Raum</span>${(Object.keys(STILE) as Stil[]).map(x => `<button data-r="stil:${x}" aria-pressed="${r.stil === x}"><b>${STILE[x]}</b></button>`).join('')}`;
    $('raumkat').innerHTML = Object.keys(MOEBEL).map(a => `<button data-r="kauf:${a}" ${s.taler < MOEBEL[a].preis || r.moebel.length >= 24 ? 'disabled' : ''}><canvas data-m="${a}" width="150" height="130"></canvas><b>${MOEBEL[a].name}</b><small>${MOEBEL[a].preis} Taler</small></button>`).join('');
    $('raumstil').innerHTML = '<span>Möbel</span>' + (Object.keys(STILE) as Stil[]).map(x => `<button data-r="kat:${x}" aria-pressed="${stil === x}"><b>${STILE[x]}</b></button>`).join('');
    document.querySelectorAll<HTMLCanvasElement>('#raumkat canvas').forEach(k => { const q = k.getContext('2d')!, a = k.dataset.m!, [x1, y1, x2, y2] = kiste(a), m2 = Math.min(140 / (x2 - x1), 120 / (y2 - y1)); q.translate(75 - (x1 + x2) / 2 * m2, 65 - (y1 + y2) / 2 * m2); q.scale(m2, m2); zeichneMoebel(q, a, stil); }); mal(); void kat;
  };
  const ort = (e: PointerEvent): [number, number] => { const b = c.getBoundingClientRect(); return [e.offsetX / b.width * 1000, e.offsetY / b.height * 600]; };
  const grenze = (m: Moebel) => { m.x = klemm(m.x, 60, 940); m.y = MOEBEL[m.art].wand ? klemm(m.y, 95, 250) : klemm(m.y, 385, 590); };
  c.onpointerdown = e => { const [x, y] = ort(e); let best = -1, by = -1e9; r.moebel.forEach((m, i) => { const [a, b, d, f] = kiste(m.art), w = MOEBEL[m.art].wand, k = w ? 1 : .78 + (m.y - 370) / 230 * .34, t = m.art === 'teppich' ? -500 : w ? -1000 : m.y; if (x > m.x + a * k && x < m.x + d * k && y > m.y + b * k && y < m.y + f * k && t >= by) { best = i; by = t; } }); wahl = best; if (best >= 0) { zieht = true; ab = [r.moebel[best].x - x, r.moebel[best].y - y]; try { c.setPointerCapture(e.pointerId); } catch { /* egal */ } } rahmen(); };
  c.onpointermove = e => { if (!zieht || wahl < 0) return; const [x, y] = ort(e), m = r.moebel[wahl]; m.x = x + ab[0]; m.y = y + ab[1]; grenze(m); mal(); }; c.onpointerup = c.onpointercancel = () => { zieht = false; };
  const box = $('raum'); box.hidden = false; const ende = () => { box.hidden = true; box.onclick = null; ro.disconnect(); document.removeEventListener('keydown', taste, true); zu(); };
  const taste = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); ende(); return; } const m = r.moebel[wahl]; if (!m || !e.key.startsWith('Arrow')) return; e.preventDefault(); e.stopPropagation(); m.x += e.key === 'ArrowLeft' ? -15 : e.key === 'ArrowRight' ? 15 : 0; m.y += e.key === 'ArrowUp' ? -12 : e.key === 'ArrowDown' ? 12 : 0; grenze(m); mal(); }; document.addEventListener('keydown', taste, true);
  box.onclick = e => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-r]'); if (!b || b.disabled) return; const [k, x] = b.dataset.r!.split(':');
    if (k === 'zu') { ende(); return; } if (k === 'ok') wahl = -1; if (k === 'stil') r.stil = x as Stil; if (k === 'kat') stil = x as Stil;
    if (k === 'weg' && r.moebel[wahl]) { geld(s, Math.floor(MOEBEL[r.moebel[wahl].art].preis / 2)); r.moebel.splice(wahl, 1); wahl = -1; }
    if (k === 'kauf') { if (s.taler < MOEBEL[x].preis || r.moebel.length >= 24) return; geld(s, -MOEBEL[x].preis); const n = r.moebel.length, m = { art: x, stil, x: 200 + n * 173 % 640, y: MOEBEL[x].wand ? 150 : x === 'teppich' ? 500 : 420 + n * 37 % 130 }; r.moebel.push(m); wahl = n; melde(`${MOEBEL[x].name} gekauft.`); }
    const l = $('raumkat').scrollLeft; rahmen(); $('raumkat').scrollLeft = l;
  };
  const ro = new ResizeObserver(mal); ro.observe(c); rahmen();
}
