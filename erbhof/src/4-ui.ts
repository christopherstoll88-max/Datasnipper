// Oberfläche: Leisten, Karten, Dialoge. Alles wird aus dem Spielstand erzeugt, Knöpfe tragen data-a="aktion:wert".

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const esc = (t: string) => t.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const SYM: Record<string, string> = {
  taler: '<circle cx="12" cy="12" r="9.5" fill="#ffc933" stroke="#a87512"/><path d="M8 8h8M12 8v9" stroke="#a87512" stroke-width="2.4"/>',
  gold: '<path d="M6 20c-7-9-1-17 6-17s13 8 6 17l-3-1c5-8 1-12-3-12s-8 4-3 12z" fill="#ffc933" stroke="#a87512"/>',
  heu: '<rect x="2.5" y="7" width="19" height="12" rx="3" fill="#e2b64a" stroke="#94701d"/><path d="M8 7v12M16 7v12" stroke="#94701d" stroke-width="2"/>',
  bauen: '<path d="M3 21 13 11M11 5l8 8 2-3-7-7z" stroke="currentColor" stroke-width="2.6" fill="none"/>',
  brett: '<rect x="3" y="4" width="18" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M7 9h7M7 13h10M8 18v3M16 18v3" stroke="currentColor" stroke-width="2.2"/>',
  markt: '<path d="M4 10v10h16V10M2 10l3-6h14l3 6zM10 20v-6h4v6" stroke="currentColor" stroke-width="2.2" fill="none"/>',
  shop: '<path d="M4 8h16l-1 12H5zM8 8c0-6 8-6 8 0" stroke="currentColor" stroke-width="2.2" fill="none"/>',
  menue: '<path d="M4 6h16M4 12h16M4 18h16" stroke="currentColor" stroke-width="2.6"/>',
  mond: '<path d="M19 15A8.500 8.500 0 0 1 9 5a8 8 0 1 0 10 10z" fill="currentColor"/>',
  zu: '<path d="m6 6 12 12M18 6 6 18" stroke="currentColor" stroke-width="2.8"/>', haken: '<path d="m4 12 6 6L20 6" stroke="currentColor" stroke-width="3.2" fill="none"/>',
  schnee: '<path d="M12 2v20M3.500 7l17 10M20.500 7l-17 10M9 4l3 3 3-3M9 20l3-3 3 3" stroke="#dfe9ee" stroke-width="2"/>',
  offen: '<circle cx="12" cy="12" r="8" stroke="currentColor" stroke-width="2.4" fill="none"/>',
  sonne: '<circle cx="12" cy="12" r="5" fill="#ffc933"/><path d="M12 1v4M12 19v4M1 12h4M19 12h4M4 4l3 3M17 17l3 3M20 4l-3 3M7 17l-3 3" stroke="#ffc933" stroke-width="2.2"/>',
  wolken: '<path d="M6 19a5 5 0 0 1 0-10 6 6 0 0 1 11-1 5.500 5.500 0 0 1 1 11z" fill="#dfe9ee"/>', regen: '<path d="M6 14a4 4 0 0 1 0-8 6 6 0 0 1 11-1 4.500 4.500 0 0 1 1 9z" fill="#dfe9ee"/><path d="m8 17-2 5M13 17l-2 5M18 17l-2 5" stroke="#8fd0f0" stroke-width="2.2"/>',
};
const sym = (n: string) => `<svg viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SYM[n]}</svg>`;
const knopf = (a: string, text: string, neben = '', grund: string | null = null, art = '') =>
  `<button data-a="${a}" class="${art}" ${grund ? 'disabled' : ''}><b>${text}</b>${grund || neben ? `<small>${grund || neben}</small>` : ''}</button>`;
const preis = (n: number) => `<span class="preis">${sym('taler')}${n.toLocaleString('de-DE')}</span>`;
const balken = (name: string, v: number, grenze = 0) => `<div class="bal"><span>${name}</span><i><u style="width:${v}%" class="${grenze ? 'w' : v < 30 ? 'rot' : v < 60 ? 'gelb' : ''}"></u>${grenze ? `<s style="left:${grenze}%"></s>` : ''}</i><em>${Math.round(v)}</em></div>`;

type Blatt = { art: 'pferd' | 'bau' | 'bauen' | 'brett' | 'markt' | 'shop' | 'menue' | 'ziele' | 'gast' | 'team' | 'turnier' | 'zucht' | 'schloss'; id?: string } | null;

const GEDANKE = (p: Pferd): string => {
  const b = p.bed; if (b.gesund < 45) return 'wirkt matt'; if (p.hufe < 20) return 'braucht den Hufschmied';
  const k = (['futter', 'wasser', 'sauber', 'bewegung'] as const).slice().sort((x, y) => b[x] - b[y])[0];
  if (b[k] < 45) return { futter: 'hat Hunger', wasser: 'hat Durst', sauber: 'ist schmutzig', bewegung: 'will raus' }[k];
  return b.laune > 75 ? 'ist glücklich' : 'ist zufrieden';
};

function blattHtml(s: Spielstand, bl: NonNullable<Blatt>, wahl: Record<string, string> = {}): { titel: string; html: string } {
  const h = (k: Handlung, id: string, extra = '') => knopf(`tu:${k}:${id}`, HANDLUNG[k].name + extra, `${dauer(s, k, id)} Min.`, hindernis(s, k, id));
  switch (bl.art) {
    case 'pferd': {
      const p = pferd(s, bl.id!); if (!p) return { titel: '', html: '' };
      return { titel: p.name, html: `<p class="zeile">${p.rasse}, ${p.art}, ${p.fohlen ? 'Fohlen' : p.alter + ' Jahre'}, ${p.charakter}. ${p.name} ${GEDANKE(p)}.</p>
        <div class="akt">${h('futter', p.id)}${h('wasser', p.id)}${h('putzen', p.id)}${knopf(`tu:fuehren:${p.id}`, p.ort === 'stall' ? 'Auf die Koppel' : 'In den Stall', '5 Min.', hindernis(s, 'fuehren', p.id))}${h('ausritt', p.id)}${h('boden', p.id)}</div>
        <div class="zwei"><div>${BEDS.map(b => balken(BED_NAME[b], p.bed[b])).join('')}</div><div>${balken('Bindung', p.bindung)}${balken('Hufe', p.hufe)}${WERTE.map(w => balken(WERT_NAME[w], p.wert[w], p.anlage[w])).join('')}</div></div>${pferdMehr(s, p)}` };
    }
    case 'bau': {
      const b = s.bauten.find(x => x.id === bl.id); if (!b) return { titel: '', html: '' };
      const i = BAUTEN[b.art]; let t = `<p class="zeile">${i.info}</p>`, a = '';
      if (b.arbeit) { t = '<p class="zeile">Baustelle. Morgen früh ist alles fertig.</p>'; if (s.tut >= TUT_ENDE) a = knopf(`turbo:${b.id}`, 'Turbo: sofort fertig', '1 Goldhufeisen', s.gold < 1 ? 'Kein Goldhufeisen' : null); }
      else if (b.art === 'stall') {
        t = `<p class="zeile">${b.ok ? `${b.w === 4 ? 'Drei' : 'Zwei'} Boxen, das Dach ist dicht.` : 'Das Dach ist undicht, eine Box ist nicht zu gebrauchen.'}</p>${balken('Mist', b.mist, 1).replace('<s style="left:1%"></s>', '')}`;
        a = h('misten', b.id) + (b.ok ? '' : knopf(`stallrep:${b.id}`, 'Stall instand setzen', `${STALL_PREIS} Taler, über Nacht`, s.taler < STALL_PREIS ? `${STALL_PREIS} Taler nötig` : null));
      } else if (b.art === 'koppel') { t = `<p class="zeile">${b.ok ? `Weide für ${b.w === 5 ? 'drei' : 'zwei'} Pferde. Hier grasen und laufen sie von allein.` : 'Der Zaun ist morsch, das Gras steht hüfthoch.'}</p>`; if (!b.ok) a = knopf(`tu:zaun:${b.id}`, 'Zaun reparieren', `${ZAUN_PREIS} Taler, 60 Min.`, hindernis(s, 'zaun', b.id)); }
      else if (b.art === 'wiese') { t = `<p class="zeile">${b.reif >= 3 ? 'Das Gras steht hoch und trocken.' : `Reif in ${3 - b.reif} ${b.reif === 2 ? 'Tag' : 'Tagen'}.`}</p>`; a = h('maehen', b.id); }
      else if (b.art === 'halle') t = '<p class="zeile">Die Reithalle steht. Der Bauernhof ist jetzt ein Reiterhof.</p>';
      else if (b.art === 'haus') a = knopf('schlafen', 'Schlafen gehen', 'bis 6 Uhr', s.min < 1080 ? 'Ab 18 Uhr' : null);
      const fest = b.art === 'haus' || b.art === 'gutshaus' || b.arbeit;
      return { titel: i.name, html: `${t}<div class="akt">${a}${bauMehr(s, b)}${fest || s.tut < TUT_ENDE ? '' : knopf(`versetz:${b.id}`, 'Versetzen', 'kostenlos') + knopf(`abriss:${b.id}`, 'Abreißen', i.preis ? `+${Math.floor(i.preis / 2)} Taler` : '', abrissHindernis(s, b), 'leise')}</div>` };
    }
    case 'bauen': {
      const k = (a: Bauart) => { const i = BAUTEN[a], g = bauHindernis(s, a); return `<li class="${g ? 'aus' : ''}"><canvas data-bau="${a}" width="144" height="120"></canvas><div><b>${i.name}</b><p>${i.info}</p>${knopf(`setz:${a}`, preis(i.preis), '', g && g !== 'Zu wenig Taler' ? g : null, s.taler < i.preis ? 'knapp' : 'gelbk')}</div></li>`; };
      return { titel: 'Bauen', html: `<p class="zeile">Gebäude werden über Nacht fertig, Deko steht sofort.</p><ul class="kat">${BAULISTE.filter(a => (BAUTEN[a].stufe || 1) <= s.stufe && bauHindernis(s, a) !== 'Schon gebaut').map(k).join('')}</ul>` };
    }
    case 'brett': {
      const best = (k: string, n: string, info: string, pr: number) => `<li><div><b>${n}</b><p>${info}</p></div>${knopf(`bestell:${k}`, preis(pr), '', s.bestellt.includes(k) ? 'Kommt morgen' : s.taler < pr ? 'Zu wenig Taler' : null, 'gelbk')}</li>`;
      return { titel: 'Schwarzes Brett', html: `${s.stufe > 1 ? `<div class="akt">${knopf('blatt:markt', 'Pferdemarkt', s.markt.length ? `${s.markt.length} Pferde heute` : 'jeden Mittwoch')}${knopf('blatt:shop', 'Shop')}</div>` : ''}<h3>Heute auf dem Hof</h3><ul class="li">${s.gaeste.map(g => `<li><div><b>${g.name}</b><p>${g.art === 'pony' ? 'möchte Pony reiten' : 'kommt zur Reitstunde'}, etwa ${g.lohn} Taler</p></div>${knopf(`gast:${g.id}`, 'Pferd wählen', '', null, 'gelbk')}</li>`).join('') || `<li><p>${s.min < 840 ? 'Ab 14 Uhr kommen Reitkinder.' : 'Alle Kinder sind versorgt.'}</p></li>`}</ul>
        ${s.stufe > 1 ? festListe(s) + aufgabenListe(s) : ''}<h3>Aufträge der Nachbarn</h3><ul class="li">${s.auftraege.map(a => `<li><div><b>${a.von}</b><p>${a.text}</p></div>${knopf(`tu:auftrag:${a.id}`, preis(a.lohn), `${dauer(s, 'auftrag', a.id)} Min.`, hindernis(s, 'auftrag', a.id), 'gelbk')}</li>`).join('') || '<li><p>Gerade hängt nichts am Brett. Morgen kommt etwas Neues.</p></li>'}</ul>
        <h3>Bestellen</h3><ul class="li"><li><div><b>Futterhändler</b><p>5 Ballen Heu, Lager ${s.heu} von ${heuMax(s)}</p></div>${knopf('heukauf', preis(HEU_KAUF * 5), '', s.heu + 5 > heuMax(s) ? 'Lager voll' : s.taler < HEU_KAUF * 5 ? 'Zu wenig Taler' : null, 'gelbk')}</li>
        <li><div><b>Heu verkaufen</b><p>5 Ballen an den Händler</p></div>${knopf('heuverkauf', '+ ' + preis(HEU_VERKAUF * 5), '', s.heu < 5 ? '5 Ballen nötig' : null, 'gelbk')}</li>${best('schmied', 'Hufschmied', 'Macht alle Hufe, kommt morgen früh', SCHMIED)}${best('arzt', 'Tierärztin', 'Untersucht und behandelt alle Pferde, kommt morgen früh', TIERARZT)}</ul>` };
    }
    case 'markt': return { titel: 'Pferdemarkt', html: s.markt.length ? `<p class="zeile">Boxen belegt: ${s.pferde.length} von ${boxen(s)}.</p><ul class="kat">${s.markt.map(p => `<li><canvas data-pferd="${p.id}" width="144" height="120"></canvas><div><b>${p.name}</b><p>${p.rasse}, ${p.alter} Jahre, ${p.charakter}. Gehorsam ${p.wert.gehorsam}, Springanlage ${p.anlage.springen}.${s.stufe > 1 ? ` ${p.art}, ${pferdFarbe(p)}.` : ''}${s.gesehen.includes('tagebuch') && pferdGene(p).m ? ' Trägt die Schlosslinie.' : ''}</p>${knopf(`pferdkauf:${p.id}`, preis(marktPreis(p)), '', s.pferde.length >= boxen(s) ? 'Keine Box frei' : s.taler < marktPreis(p) ? 'Zu wenig Taler' : null, 'gelbk')}</div></li>`).join('')}</ul>` : `<p class="zeile">Der Markt ist jeden Mittwoch. ${wochentag(s) === 2 ? 'Für heute ist alles verkauft.' : `Heute ist ${TAGE[wochentag(s)]}.`}</p>` };
    case 'gast': { const g = s.gaeste.find(x => x.id === bl.id); if (!g) return { titel: 'Reitstunde', html: '<p class="zeile">Dieses Kind ist versorgt.</p>' };
      return { titel: g.name, html: `<p class="zeile">${g.name} ${g.art === 'pony' ? 'möchte Pony reiten' : 'kommt zur Reitstunde'}. Gut gelaunte und gehorsame Pferde bringen mehr Taler.</p><div class="akt">${s.pferde.map(p => knopf(`stunde:${g.id}:${p.id}`, p.name, `Laune ${Math.round(p.bed.laune)}, 45 Min.`, hindernis(s, 'stunde', g.id, p.id))).join('')}</div>` }; }
    case 'ziele': if (s.stufe > 1) return blatt2Html(s, bl, wahl); return { titel: 'Der Weg zum Reiterhof', html: `<ul class="ziel">${ziele(s).map(z => `<li class="${z.ok ? 'ok' : ''}">${sym(z.ok ? 'haken' : 'offen')}<span>${z.text}</span>${z.stand && !z.ok ? `<em>${Number(z.stand).toLocaleString('de-DE')}</em>` : ''}</li>`).join('')}</ul><p class="zeile">Ansehen gibt es für zufriedene Pferde, Reitstunden, Aufträge und einen schönen Hof. Sind alle Punkte erfüllt, steht die Reithalle unter „Bauen“ bereit.</p>` };
    case 'shop': {
      const aus = s.sperre ? 'Gesperrt' : null, farben: [string, string][] = [['#2f6fb0', 'Blau'], ['#c0392b', 'Rot'], ['#2f8a5b', 'Grün'], ['#7b4fa3', 'Violett'], ['#e0559a', 'Pink'], ['#2b2b30', 'Schwarz']];
      const f = (wo: string, akt: (c: string) => boolean) => `<div class="farb">${farben.map(([c, n]) => { const hat = s.hat.includes(c); return `<button data-a="${wo}:${c}" aria-label="${n}${hat ? '' : ', 1 Goldhufeisen'}" class="${akt(c) ? 'an' : ''}" ${!hat && s.gold < 1 ? 'disabled' : ''}><i style="background:${c}"></i><small>${hat ? n : '1 ' + 'Hufeisen'}</small></button>`; }).join('')}</div>`;
      return { titel: 'Shop', html: `<p class="zeile">Testfassung: Es wird nichts bezahlt, die Pakete werden nur gutgeschrieben. Der Hof ist ohne Shop vollständig spielbar.</p>
        <ul class="li"><li><div><b>Rosebud-Paket</b><p>500 Taler</p></div>${knopf('paket:rosebud', 'Testgutschrift', '', aus, 'gelbk')}</li><li><div><b>Motherlode-Paket</b><p>2.500 Taler</p></div>${knopf('paket:motherlode', 'Testgutschrift', '', aus, 'gelbk')}</li></ul>
        ${shopMehr(s, aus)}<h3>Reitjacke</h3>${f('jacke', c => s.jacke === c)}<h3>Halfter für alle Pferde</h3>${f('halfter', c => s.pferde.every(p => p.halfter === c))}<h3>Schabracke</h3>${f('decke', c => s.decke === c)}<p class="zeile">Freigeschaltete Farben gelten für Jacke, Halfter und Schabracke. Goldhufeisen gibt es im Spiel für fehlerfreie Ausritte, höchstens eines am Tag, dazu für Turniersiege und den Hofkalender.</p>
        <h3>Für Eltern</h3><p class="zeile">Kaufsperre: <b>${s.sperre ? 'an' : 'aus'}</b></p>${s.sperre ? '<form id="elternform" class="reihe"><label for="eltern">Wie viel ist 17 × 6?</label><input id="eltern" inputmode="numeric" autocomplete="off" size="4"><button data-a="sperreaus"><b>Sperre aufheben</b></button></form>' : `<div class="akt">${knopf('sperrean', 'Käufe sperren')}</div>`}` };
    }
    case 'menue': return { titel: 'Menü', html: `<p class="zeile">Das Spiel speichert laufend in diesem Browser.</p>
      <h3>Konsole</h3><form id="cheatform" class="reihe"><label for="cheat">Eingabe</label><input id="cheat" autocomplete="off" autocapitalize="off" spellcheck="false"><button data-a="cheat"><b>Ausführen</b></button></form><p id="cheataus" class="zeile" role="status"></p>
      <h3>Spielstand mitnehmen</h3><p class="zeile">Den Code kopieren und auf dem anderen Gerät hier einfügen.</p><div class="akt">${knopf('kopieren', 'Code kopieren')}</div><form id="ladeform" class="reihe"><label for="ladecode">Code</label><textarea id="ladecode" rows="2" spellcheck="false"></textarea><button data-a="laden"><b>Laden</b></button></form>
      <h3>Neu anfangen</h3><div class="akt">${knopf('neufrage', 'Neuen Hof beginnen', 'Der jetzige Stand geht verloren', null, 'leise')}</div>` };
    default: return blatt2Html(s, bl, wahl);
  }
}

function maleKataloge(wurzel: HTMLElement, s: Spielstand) {
  wurzel.querySelectorAll<HTMLCanvasElement>('canvas[data-bau]').forEach(c => {
    const a = c.dataset.bau as Bauart, i = BAUTEN[a], g = c.getContext('2d')!, hoch = HOCH[a] || 24, m = Math.min(1.7, 136 / ((i.w + i.h) * KW), 106 / ((i.w + i.h) * KH / 2 + hoch + i.h * KH / 2)); g.clearRect(0, 0, 144, 120); g.save();
    g.translate(72 - (i.w - i.h) * KW * m / 2, 112 - (i.w + i.h) * KH * m); g.scale(m, m); const b: Bau = { id: 'x', art: a, x: 0, y: 0, w: i.w, h: i.h, ok: true, arbeit: 0, mist: 0, reif: 3 };
    zeichneBoden2(g, b, s); if (MIT_ZAUN.has(a)) { zaun(g, 0, i.h, i.w, i.h, true); zaun(g, i.w, 0, i.w, i.h, true); } else if (!FLACH.has(a)) zeichneBau(g, b, { ...s, pferde: [], einsteller: [], bauten: [], heu: 20 }, false, 0); g.restore();
  });
  maleMehr(wurzel, s);
  wurzel.querySelectorAll<HTMLCanvasElement>('canvas[data-pferd]').forEach(c => { const p = [...s.markt, ...s.pferde].find(q => q.id === c.dataset.pferd), g = c.getContext('2d')!; if (!p) return; g.clearRect(0, 0, 144, 120); g.save(); g.translate(62, 110); const m = .98 * gr(p); g.scale(m, m); zeichnePferd(g, p); g.restore(); });
}
function malePortraet(c: HTMLCanvasElement, p: Pferd) { const g = c.getContext('2d')!; g.clearRect(0, 0, c.width, c.height); g.save(); g.scale(c.width / 60, c.height / 60); g.translate(-18, 109); zeichnePferd(g, p, { schmutz: 1 - p.bed.sauber / 60 }); g.restore(); }
