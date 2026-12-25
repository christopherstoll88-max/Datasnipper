// Das Blatt, wenn man im Dorf jemanden anspricht: Gesicht mit Miene, Sprechblase, Herzen und der Gefallen des Tages.
// Wie weit das Gespräch ist, steht in wahl.leute: „jule.2.s5“ heißt Jule, dritter Satz, beim Suchen sind die Verstecke 0 und 2 offen.

/** Was gerade gesagt wird. Bleibt liegen, damit sich mitten im Gespräch nichts ändert, wenn die Uhr weiterläuft. */
interface Rede { id: string; tag: number; zeilen: [DorfMiene | '', string][]; ab: number; szene: number; stand: number; offen: string[]; tipp?: DorfZeile; schluss?: DorfZeile; bei?: string }
let rede: Rede | null = null;
/** Vor dem Öffnen aufrufen, dann fängt das Gespräch vorn an. */
const redeNeu = (wahl: Record<string, string>) => { rede = null; wahl.leute = ''; };
const herzZeile = (s: Spielstand, id: string) => { const n = herzen(s, id); return `<span class="herzen" role="img" aria-label="${n} von 5 Herzen">${[1, 2, 3, 4, 5].map(i => sym('herz', i <= n ? '' : 'ohne')).join('')}</span>`; };
const dorfName = (id: string) => MENSCHEN[id].name, versteck = (s: Spielstand, id: string) => tagWurf(s.tag, id + 'versteck', 6);
/** Drei laufen los, der Sieger kommt gut eine Viertelsekunde vor dem Nächsten an. Zeiten in Sekunden. */
function rennen(s: Spielstand, id: string): { zeit: number[]; sieger: number; mitte: number[] } { const sieger = tagWurf(s.tag, id + 'sieger', 3), k = tagWurf(s.tag, id + 'zweiter', 2); return { sieger, zeit: [0, 1, 2].map(i => i === sieger ? 4.2 : (i + 3 - sieger) % 3 - 1 === k ? 4.55 : 4.95), mitte: [0, 1, 2].map(i => 24 + tagWurf(s.tag, id + 'lauf' + i, 34)) }; }

function redeStand(s: Spielstand, id: string, w: string): Rede {
  const t = s.heute.dorf?.[id], n = +w.split('.')[1] || 0; let r = rede; if (!r || r.id !== id || r.tag !== s.tag || r.szene && !herzSzene(s, id)) { const sz = herzSzene(s, id); r = rede = { id, tag: s.tag, ab: r?.id === id ? n : 0, szene: sz, stand: t?.s || 0, offen: [], zeilen: sz ? HERZSZENEN[id][sz].map(([m, x]) => [m, x.replaceAll('{n}', s.name)]) : dorfGespraech(s, id, 4).filter(z => satzPasst(z[1])).slice(0, 3) }; }
  // Hat sich seit dem letzten Bild etwas erledigt, antwortet die Person darauf
  const sag = (z?: DorfZeile) => { if (z) { r.schluss = z; r.bei = w; } }; for (const von of r.offen) { const q = s.heute.dorf?.[von], g = q && DORFGEFALLEN[von][q.a]; if (q?.s === 2 && g?.art === 'bringen') sag(g.empfang); }
  const G = t && DORFGEFALLEN[id][t.a]; if (t?.s === 2 && r.stand !== 2) sag(t.a < 0 ? r.tipp : G?.art === 'suchen' ? G.dank : undefined); if (r.schluss && r.bei !== w) delete r.schluss; r.stand = t?.s || 0; r.offen = dabeiFuer(s, id).map(q => q[0]); if (t && t.a < 0 && !t.s) r.tipp = tippText(s, id, t); return r;
}
/** Die Miene, mit der die Figur in der Welt dazu dasteht. */
const redeMiene = (): Miene => rede?.schluss?.[0] || (rede?.zeilen.find(z => z[0])?.[0] as Miene) || 'ruhig';

function gefallenKarte(s: Spielstand, id: string, r: Rede, n: number, f: string): string {
  const t = s.heute.dorf?.[id]; if (!t) return ''; const G = DORFGEFALLEN[id][t.a], geh = (x: string) => `wahl:leute:${id}.${n}.${x}`, knopf1 = (a: string, x: string, neben = '') => `<div class="akt eins">${knopf(a, x, neben, null, 'gelbk')}</div>`, sagt = (z: DorfZeile) => `<p class="bitte">„${z[1]}“</p>`;
  const karte = (y: string, titel: string, inhalt: string) => `<section class="gefallen"><h3>${sym(y)}${titel}</h3>${inhalt}</section>`, da = dabeiFuer(s, id).map(([von, g]) => karte('geschenk', `Dabei: ${g.ding}`, `<p>Von ${dorfName(von)}</p>${knopf1(`gefallen:${von}:ab`, 'Übergeben')}`)).join('');
  if (t.s === 2) return da || '<p class="zeile fertig">Morgen gibt es wieder etwas zu tun.</p>';
  if (t.a < 0) return da + karte('blase', 'Ein Tipp', `<p>${dorfName(id)} weiß etwas über ${esc(pferd(s, t.p!)?.name || 'eins deiner Pferde')}.</p>${knopf1(`gefallen:${id}:ab`, 'Erzähl')}`);
  if (G.art === 'bringen') {
    const l = dorfLage(s, G.an), weg = !dorfDa(s, G.an), wo = l.art === 'weg' ? 'gerade unterwegs' : `gerade ${dorfWoHier(l)}`;
    return da + (t.s ? karte('geschenk', `Dabei: ${G.ding}`, weg ? sagt(ZU_SPAET) + knopf1(`gefallen:${id}:ab`, 'Zurückgeben') : `<p>Für ${dorfName(G.an)}, ${wo}</p>${knopf1(`hin:${G.an}`, 'Hingehen')}`) : karte('geschenk', 'Bringst du etwas vorbei?', sagt(G.bitte) + `<p>${G.ding} für ${dorfName(G.an)}, ${wo}</p>` + knopf1(`gefallen:${id}:an`, 'Mach ich')));
  }
  if (G.art === 'suchen') {
    if (f[0] !== 's') return da + karte('truhe', 'Suchst du mit?', sagt(G.bitte) + knopf1(geh('s0'), 'Mitsuchen')); const auf = +f.slice(1) || 0, hier = versteck(s, id);
    return da + karte('truhe', `Gesucht: ${G.ding}`, `<ul class="verstecke">${G.orte.map(([o, fund], i) => `<li>${auf >> i & 1 ? `<div><b>${o}</b><small>${fund}</small></div>` : `<button type="button" data-a="${i === hier ? `gefallen:${id}:ab` : geh('s' + (auf | 1 << i))}"><b>${o}</b><small>Nachsehen</small></button>`}</li>`).join('')}</ul>`);
  }
  const { zeit, sieger, mitte } = rennen(s, id), wahl1 = f[1] ? +f[1] - 1 : -1; if (f[0] !== 'z') return da + karte('fernglas', 'Schaust du zu?', sagt(G.bitte) + knopf1(geh('z'), 'Zusehen'));
  return da + karte('fernglas', wahl1 < 0 ? 'Gut aufpassen' : G.wer[sieger], `<div class="rennen${wahl1 < 0 ? '' : ' aus'}">${G.wer.map((x, i) => `<div class="${wahl1 >= 0 && i === sieger ? 'da' : ''}"><b>${x}</b><i style="--t:${zeit[i]}s;--m:${mitte[i]}%"></i><small>${String(zeit[i]).replace('.', ',')} s</small></div>`).join('')}</div>
    ${wahl1 < 0 ? `<div class="frage"><p>${G.frage}</p><div class="akt drei">${G.wer.map((x, i) => `<button type="button" data-a="${geh('z' + (i + 1))}"><b>${x}</b></button>`).join('')}</div></div>` : sagt(wahl1 === sieger ? G.dank : G.daneben) + knopf1(`gefallen:${id}:ab`, 'Gern geschehen')}`);
}
function leuteBlatt(s: Spielstand, id: string, wahl: Record<string, string>): BlattHtml {
  if (!MENSCHEN[id]) return { titel: '', html: '' }; const w = (wahl.leute || '').startsWith(id + '.') ? wahl.leute : id + '.0.', [, n0, f] = w.split('.'), n = +n0 || 0, r = redeStand(s, id, w), i = Math.min(n - r.ab, r.zeilen.length - 1), z = r.schluss || r.zeilen[Math.max(0, i)], letzte = i >= r.zeilen.length - 1;
  const mi = z[0] || ([...r.zeilen.slice(0, Math.max(0, i))].reverse().find(q => q[0])?.[0]) || 'ruhig', l = dorfLage(s, id), geh = `wahl:leute:${id}.${n + 1}.`;
  const weiter = r.szene ? knopf(letzte ? `dorfszene:${id}` : geh, 'Weiter', '', null, 'gelbk') : letzte ? '' : knopf(geh + (f || ''), 'Und sonst?');
  return { titel: dorfName(id), html: `<div class="leute${f && s.heute.dorf?.[id]?.s === 0 ? ' neben' : ''}"><div class="gesicht">${bildchen(`mensch:${id}:${mi}`, 220, 262)}${herzZeile(s, id)}<small>${dorfWoHier(l)}</small></div><div class="sagt"><p class="${z[0] ? '' : 'erzaehlt'}" aria-live="polite">${esc(z[1])}</p>${weiter ? `<div class="akt eins">${weiter}</div>` : ''}</div></div>${r.szene ? '' : gefallenKarte(s, id, r, n, f || '')}` };
}
