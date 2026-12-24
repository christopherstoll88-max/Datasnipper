// Spielablauf: Welt zeichnen, Eingaben, Warteschlange der Handlungen, Speichern.
{
  const KEY = 'erbhof_v1';
  let s: Spielstand = neuesSpiel('Marie', '#8a4b24', '#eebf9b'), laeuft = false, blatt: Blatt = null, dialog = false, mini: Mini | null = null, imRaum = false; const wahl: Record<string, string> = {};
  let tempo = 1, zeit = 0, letzte = 0, gedrueckt = false, setzen: { art: Bauart; x: number; y: number; id?: string } | null = null;
  const ruhe = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cv = $<HTMLCanvasElement>('welt'), g = cv.getContext('2d')!, mc = $<HTMLCanvasElement>('minicv'), mg = mc.getContext('2d')!;
  let B = 0, H = 0, dpr = 1; const kam = { x: 90, y: 90, z: 1 };

  // ---- Speichern
  const speichern = () => { if (laeuft) try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* ohne Speicher läuft das Spiel weiter */ } };
  const gespeichert = (): Spielstand | null => { try { const t = localStorage.getItem(KEY); return t ? ladeStand(t) : null; } catch { return null; } };
  addEventListener('pagehide', speichern); document.addEventListener('visibilitychange', () => { if (document.hidden) speichern(); });

  // ---- Figuren in der Welt
  const ich = { x: 6.5, y: 12.5, ziel: [] as [number, number][], lauf: 0 };
  interface Job { h: Handlung; id: string; id2: string; phase: 'weg' | 'tun'; t: number }
  let jobs: Job[] = [];
  const herde = new Map<string, { x: number; y: number; zx: number; zy: number; warte: number; links: boolean; geht: boolean }>();
  const schweb: { x: number; y: number; t: number; text: string }[] = [];

  function koppelPlatz(p: Pferd) {
    const alle = s.bauten.filter(b => b.art === 'koppel' && b.ok && !b.arbeit), i = s.pferde.filter(q => q.ort === 'koppel').indexOf(p);
    let n = i; for (const b of alle) { const c = b.w === 5 ? 3 : 2; if (n < c) return b; n -= c; } return alle[0];
  }
  function herdeSchritt(dt: number) {
    for (const p of s.pferde) {
      if (p.ort !== 'koppel') { herde.delete(p.id); continue; }
      const b = koppelPlatz(p); if (!b) continue; let q = herde.get(p.id);
      const drin = (v: number, a: number, l: number) => klemm(v, a + .8, a + l - .8);
      if (!q) { q = { x: b.x + b.w / 2 + Math.random(), y: b.y + b.h / 2, zx: 0, zy: 0, warte: 1, links: false, geht: false }; herde.set(p.id, q); }
      if (q.x < b.x || q.x > b.x + b.w || q.y < b.y || q.y > b.y + b.h) { q.x = b.x + b.w / 2; q.y = b.y + b.h / 2; q.geht = false; }
      if (jobs[0]?.phase === 'tun' && jobs[0].id === p.id) { q.geht = false; continue; }
      if (q.geht) { const dx = q.zx - q.x, dy = q.zy - q.y, d = Math.hypot(dx, dy); if (d < .06) { q.geht = false; q.warte = 2 + Math.random() * 6; } else { q.x += dx / d * dt * .8; q.y += dy / d * dt * .8; q.links = dx - dy < 0; } }
      else if ((q.warte -= dt) < 0) { q.zx = drin(b.x + Math.random() * b.w, b.x, b.w); q.zy = drin(b.y + Math.random() * b.h, b.y, b.h); q.geht = !ruhe; }
    }
  }
  function weg(zx: number, zy: number): [number, number][] {
    const fest = (x: number, y: number) => s.bauten.some(b => !FLACH.has(b.art) && x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h);
    const n = breite(s) + 1, st = [klemm(Math.floor(ich.x), 0, breite(s) - 1), klemm(Math.floor(ich.y), 0, 15)], z = [klemm(Math.floor(zx), 0, breite(s) - 1), klemm(Math.floor(zy), 0, 15)];
    const von = new Map<number, number>([[st[1] * n + st[0], -1]]), q = [st];
    while (q.length) { const [x, y] = q.shift()!; if (x === z[0] && y === z[1]) break; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = x + a, v = y + b, k = v * n + u; if (u < 0 || v < 0 || u >= breite(s) || v > 15 || von.has(k) || (fest(u, v) && !(u === z[0] && v === z[1]))) continue; von.set(k, y * n + x); q.push([u, v]); } }
    const w: [number, number][] = [[zx, zy]]; let k = von.get(z[1] * n + z[0]); while (k !== undefined && k >= 0 && von.get(k)! >= 0) { w.unshift([k % n + .5, Math.floor(k / n) + .5]); k = von.get(k); } return w;
  }
  function ort(j: Job): [number, number] {
    if (j.h === 'stunde') return [9.3, 7.4]; if (j.h === 'auftrag' || j.h === 'turnier' || j.h === 'fest') return [6.6, 14.4]; if (j.h === 'runde' || j.h === 'raus') { const b = s.bauten.find(q => q.id === 'b1')!; return [b.x + 2, b.y + b.h + .4]; } if (j.h === 'einstell') { const b = s.bauten.find(q => q.art === 'estall'); return b ? [b.x + 2, b.y + b.h + .4] : [ich.x, ich.y]; }
    const p = pferd(s, j.id); if (p) { const q = herde.get(p.id); if (q) return [q.x + .5, q.y + .45]; const st = s.bauten.find(b => b.art === 'stall')!; return [st.x + .7 + s.pferde.filter(x => x.ort === 'stall').indexOf(p) % 3 * 1.2, st.y + st.h + .4]; }
    const b = s.bauten.find(x => x.id === j.id); return b ? [b.x + b.w / 2, FLACH.has(b.art) ? b.y + b.h / 2 : b.y + b.h + .4] : [ich.x, ich.y];
  }

  // ---- Meldungen und Dialoge
  let meldT = 0;
  const melde = (t: string) => { $('meld').textContent = t; $('meld').className = 'da'; meldT = 3.2; };
  function zeigeDialog(o: { wer?: string; titel: string; html: string; knoepfe: [string, () => void][]; breit?: boolean }) {
    dialog = true; const d = $('dialog');
    d.innerHTML = `<div class="karte ${o.breit ? 'breit' : ''}" role="dialog" aria-modal="true" aria-labelledby="dt">${o.wer ? '<canvas id="kopf" width="240" height="288"></canvas>' : ''}<div><h2 id="dt">${o.titel}</h2>${o.html}<div class="akt">${o.knoepfe.map(([t], i) => `<button data-d="${i}" class="${i ? '' : 'gelbk'}"><b>${t}</b></button>`).join('')}</div></div></div>`;
    d.hidden = false; if (o.wer) { const k = $<HTMLCanvasElement>('kopf').getContext('2d')!; k.scale(3, 3); zeichneKopf(k, o.wer, s); }
    d.querySelectorAll<HTMLButtonElement>('[data-d]').forEach(b => { b.onclick = () => { d.hidden = true; dialog = false; o.knoepfe[+b.dataset.d!][1](); male(); pruefe(); }; });
    d.querySelector<HTMLButtonElement>('[data-d]')?.focus();
  }
  function pruefe() {
    if (dialog || mini || !laeuft || setzen || imRaum) return;
    const z = naechsteSzene(s); if (z) { s.gesehen.push(z.id); speichern(); zeigeDialog({ wer: z.wer, titel: z.titel, html: `<p>${z.text}</p>`, knoepfe: z.antworten.map(a => [a, () => { }]) }); }
  }
  function nacht() {
    jobs = []; ich.ziel = []; blatt = null; setzen = null; const b = schlafen(s); ich.x = 2.5; ich.y = 10.6; speichern(); male();
    const summe = `<dl><div><dt>Einnahmen</dt><dd>${b.ein}</dd></div><div><dt>Ausgaben</dt><dd>${b.aus}</dd></div><div><dt>Ansehen</dt><dd>${b.ansehen > 0 ? '+' : ''}${b.ansehen}</dd></div></dl><ul class="nachtliste">${b.zeilen.map(z => `<li>${z}</li>`).join('')}</ul>`;
    zeigeDialog({ titel: `Tag ${b.tag} ist geschafft`, html: summe, knoepfe: [['Guten Morgen', () => { if (b.stufe) finale(b.stufe); }]] });
  }
  function finale(n: number) {
    grundKey = ''; const [wer, titel, text] = AUFSTIEG[n]; speichern();
    zeigeDialog({ wer, titel, html: `<p>${text.replace('{n}', () => esc(s.name))}</p><p><b>${n < 5 ? `${STUFEN[n]} erreicht an Tag ${s.tag}.` : `Die Geschichte ist geschafft an Tag ${s.tag}. Das Schlossgestüt gehört dir, solange du magst.`}</b></p>`, knoepfe: [['Weiterspielen', () => { }]] });
  }
  function zeigeErgebnis() {
    const e = s.ergebnis; if (!e) return; s.ergebnis = null;
    zeigeDialog({ titel: e.platz === 1 ? 'Sieg!' : e.platz <= 3 ? `Platz ${e.platz}, eine Schleife!` : `Platz ${e.platz}`, html: `<p>${e.titel}${e.preis ? `, ${e.preis} Taler Preisgeld` : ''}</p>${e.platz <= 3 ? `<i class="rosette gross r${e.platz}"></i>` : ''}<ol class="rang">${e.liste.map((x, i) => `<li class="${i + 1 === e.platz ? 'ich' : ''}"><b>${i + 1}</b><span>${esc(x[0])}</span><em>${x[1].toFixed(2).replace('.', ',')}</em></li>`).join('')}</ol>`, knoepfe: [['Zurück zum Hof', () => { }]] });
  }

  // ---- Handlungen
  function miniStart(m: Mini) { mini = m; $('minititel').textContent = m.titel; $('minihilfe').textContent = m.hilfe; $('miniweg').innerHTML = `<b>${m.knopf}</b>`; $('mini').hidden = false; groesse(); }
  function vollende(j: Job, guete: number) {
    const da = s.taler, t = handle(s, j.h, j.id, guete, j.id2); melde(t);
    const [px, py] = P(ich.x, ich.y); if (s.taler !== da) schweb.push({ x: px, y: py - 50, t: 1.6, text: `${s.taler > da ? '+' : ''}${s.taler - da}` });
    if (jobs[0] === j) jobs.shift();
    if (tutorialWeiter(s)) zeigeDialog({ wer: 'nachbarin', titel: 'Das kann sich sehen lassen', html: '<p>„Du hast ein Händchen dafür. Hier sind 50 Taler und ein Goldhufeisen, das hing noch bei mir im Schuppen. Ab jetzt kommen nachmittags um zwei Kinder zum Reiten.“</p><p>„Als Nächstes braucht der Stall ein dichtes Dach. Und wenn das Ansehen im Dorf stimmt, reden wir über eine Reithalle.“</p>', knoepfe: [['An die Arbeit', () => { }]] });
    speichern(); male(); if (s.ergebnis) zeigeErgebnis(); pruefe();
  }
  function jobSchritt(dt: number) {
    const j = jobs[0];
    if (ich.ziel.length) { const [zx, zy] = ich.ziel[0], dx = zx - ich.x, dy = zy - ich.y, d = Math.hypot(dx, dy), v = 6.5 * dt; ich.lauf += dt * 13; if (d <= v) { ich.x = zx; ich.y = zy; ich.ziel.shift(); } else { ich.x += dx / d * v; ich.y += dy / d * v; } return; }
    if (!j) return;
    if (j.phase === 'weg') {
      const g1 = hindernis(s, j.h, j.id, j.id2); if (g1) { melde(g1); jobs.shift(); male(); return; }
      const [x, y] = ort(j); if (Math.hypot(x - ich.x, y - ich.y) > .8) { ich.ziel = weg(x, y); return; }
      const m = miniFuer(s, j.h, j.id, j.id2, q => { if (jobs[0] !== j || !mini) return; $('mini').hidden = true; mini = null; vollende(j, q); }); if (m) { miniStart(m); return; }
      j.phase = 'tun'; j.t = 0;
    } else if ((j.t += dt / 1.1) >= 1) vollende(j, .7);
  }
  function auftragGeben(h: Handlung, id: string, id2 = '') {
    if (jobs.length >= 5) { melde('Eins nach dem anderen.'); return; }
    if (jobs.some(j => j.h === h && j.id === id)) return; const g1 = hindernis(s, h, id, id2); if (g1) { melde(g1); return; }
    if (h === 'ausritt' && s.tut < TUT_ENDE - 1) { melde('Erst die Arbeit, dann der Ausritt.'); return; }
    if (!jobs.length) ich.ziel = []; jobs.push({ h, id, id2, phase: 'weg', t: 0 }); if (tempo === 0) tempo = 1; male();
  }

  // ---- Welt zeichnen
  let grund: HTMLCanvasElement | null = null, grundKey = '';
  const GX = -1300, GY = -420, GB = 3000, GH = 1500;
  function untergrund(nachtAn: boolean) {
    JZ = jahreszeit(s); const br = breite(s), grad = schlossGrad(s), al = s.stufe > 3 || s.projekte.includes('allee'), k = [nachtAn, br, grad, al, JZ].join(); if (grund && grundKey === k) return grund; grundKey = k; grund = grund || document.createElement('canvas'); const m = 1.25; grund.width = GB * m; grund.height = GH * m;
    const q = grund.getContext('2d')!; q.setTransform(m, 0, 0, m, -GX * m, -GY * m); q.clearRect(GX, GY, GB, GH); zeichneLand(q, nachtAn, br, grad, al); if (JZ > 1) { q.globalCompositeOperation = 'source-atop'; q.fillStyle = JZ === 3 ? 'rgba(242,247,251,.62)' : 'rgba(205,130,40,.17)'; q.fillRect(GX, GY, GB, GH); q.globalCompositeOperation = 'source-over'; } zeichneBaumRand(q, false, br); return grund;
  }
  type Ding = { x0: number; y0: number; x1: number; y1: number; mal: () => void };
  function sortiert(d: Ding[]): Ding[] {
    d.sort((a, b) => a.x0 + a.x1 + a.y0 + a.y1 - b.x0 - b.x1 - b.y0 - b.y1); const raus: Ding[] = [], weg2 = new Set<Ding>(), offen = new Set<Ding>();
    const hinter = (a: Ding, b: Ding) => a.x1 <= b.x0 + .01 || a.y1 <= b.y0 + .01;
    const rein = (a: Ding) => { if (weg2.has(a) || offen.has(a)) return; offen.add(a); for (const b of d) if (b !== a && !weg2.has(b) && hinter(b, a) && !hinter(a, b)) rein(b); weg2.add(a); raus.push(a); };
    d.forEach(rein); return raus;
  }
  function kinder(): { g: Gast; x: number; y: number }[] { return s.gaeste.map((q, i) => ({ g: q, x: 7.9 + i * .8, y: 13.3 - (i % 2) * .5 })); }
  function zeichneWelt() {
    const dk = dunkel(s.min), nachtAn = s.min > 1110; g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const [c1, c2] = himmelFarben(s.min, s.wetter), hy = (-60 - kam.y) * kam.z + H / 2, hg = g.createLinearGradient(0, Math.min(0, hy - 300), 0, Math.max(10, hy)); hg.addColorStop(0, c1); hg.addColorStop(1, c2); g.fillStyle = hg; g.fillRect(0, 0, B, H);
    if (nachtAn) for (let i = 0; i < 40; i++) oval(g, rausch(i) * B, rausch(i + 70) * Math.max(0, hy - 60), 1.2, 1.2, 'rgba(255,255,255,.8)');
    g.save(); g.translate(B / 2, H / 2); g.scale(kam.z, kam.z); g.translate(-kam.x, -kam.y);
    for (let i = 0; i < (s.wetter === 'sonne' ? 3 : 8); i++) { const x = ((i * 370 + (ruhe ? 0 : zeit * 6)) % 2400) - 1200, y = -330 + rausch(i) * 120, f = s.wetter === 'regen' ? 'rgba(214,222,228,.9)' : 'rgba(255,255,255,.85)'; oval(g, x, y, 46, 15, f); oval(g, x - 18, y - 11, 24, 16, f); oval(g, x + 14, y - 15, 28, 20, f); }
    g.drawImage(untergrund(nachtAn), GX, GY, GB, GH);
    for (const b of s.bauten) if (FLACH.has(b.art)) { if (b.arbeit) zeichneBau(g, b, s, false, 0); else zeichneBoden2(g, b, s); }
    const d: Ding[] = [];
    for (const b of s.bauten) {
      if (FLACH.has(b.art) && (b.arbeit || !MIT_ZAUN.has(b.art) && b.art !== 'reitbahn')) continue;
      if (b.art === 'reitbahn') { d.push({ x0: b.x, y0: b.y + b.h - .3, x1: b.x + b.w, y1: b.y + b.h, mal: () => hecke(g, b.x, b.y + b.h - .3, b.w, .3) }, { x0: b.x + b.w - .3, y0: b.y + .3, x1: b.x + b.w, y1: b.y + b.h - .3, mal: () => hecke(g, b.x + b.w - .3, b.y + .3, .3, b.h - .6) }); continue; }
      if (MIT_ZAUN.has(b.art)) { d.push({ x0: b.x, y0: b.y + b.h, x1: b.x + b.w, y1: b.y + b.h, mal: () => zaun(g, b.x, b.y + b.h, b.x + b.w, b.y + b.h, b.ok) }, { x0: b.x + b.w, y0: b.y, x1: b.x + b.w, y1: b.y + b.h, mal: () => zaun(g, b.x + b.w, b.y, b.x + b.w, b.y + b.h, b.ok) }); }
      else d.push({ x0: b.x, y0: b.y, x1: b.x + b.w, y1: b.y + b.h, mal: () => zeichneBau(g, b, s, nachtAn, ruhe ? 0 : zeit) });
    }
    const punkt = (x: number, y: number, mal: () => void) => d.push({ x0: x, y0: y, x1: x, y1: y, mal: () => { const [a, b] = P(x, y); g.save(); g.translate(a, b); mal(); g.restore(); } });
    for (const p of s.pferde) { const q = herde.get(p.id); if (q) punkt(q.x, q.y, () => { oval(g, 0, 0, 22 * gr(p), 7, 'rgba(30,45,20,.25)'); g.scale((q.links ? -.5 : .5) * gr(p), .5 * gr(p)); zeichnePferd(g, p, { gang: q.geht ? .38 : 0, phase: zeit * (q.geht ? 7 : 1.4) + p.name.length, schmutz: 1 - p.bed.sauber / 60 }); }); }
    for (const k of kinder()) punkt(k.x, k.y, () => { zeichneFigur(g, { jacke: ['#e0559a', '#2f8a5b', '#e58a2e'][k.g.name.length % 3], haar: ['#5a3a22', '#d9b05e', '#2b1d18'][k.g.name.length % 3], haut: ['#eebf9b', '#c98d62', '#f3cfae'][(k.g.name.length + 1) % 3], kind: true, helm: true, zopf: true }); blase(0, -44, k.g.art === 'pony' ? 'Pony!' : 'Reiten!'); });
    punkt(ich.x, ich.y, () => zeichneFigur(g, { jacke: s.jacke, haar: s.haar, haut: s.haut, zopf: true }, ich.lauf, ich.ziel.length ? 1 : 0));
    if (s.min < 1140) s.personal.forEach((k, i) => { const w = ruhe ? 0 : Math.sin(zeit * .25 + i * 2), n = parseInt(k.id.slice(1)); punkt(6 + i % 3 * .45, 8.2 + i * .75 % 4.6 + w * .5, () => zeichneFigur(g, { jacke: ['#2f6b4f', '#3d6d86', '#8f3a2a', '#5b6b84'][n % 4], haar: ['#5a3a22', '#d9b05e', '#2b1d18', '#b8502a', '#8b8b90'][n % 5], haut: ['#f3cfae', '#eebf9b', '#c98d62', '#8a5a3a'][(n >> 1) % 4], zopf: WNAMEN.includes(k.name) }, zeit * 6, ruhe ? 0 : .5)); });
    d.push({ x0: 5.6, y0: 13.9, x1: 7.7, y1: 13.9, mal: () => zeichneTor(g, s.stufe) });
    for (const q of sortiert(d)) q.mal(); zeichneBaumRand(g, true, breite(s));
    for (const p of s.pferde) { const q = herde.get(p.id), m = Math.min(...BEDS.map(b => p.bed[b])); if (q && m < 35) { const [a, b] = P(q.x, q.y); blase(a, b - 58, GEDANKE(p)); } }
    if (setzen) { const i = BAUTEN[setzen.art], al = s.bauten.find(b => b.id === setzen!.id), w = al?.w || i.w, h = al?.h || i.h, ok = passt(s, setzen.x, setzen.y, w, h, setzen.id);
      g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1; for (let k = 0; k <= breite(s); k++) { g.beginPath(); g.moveTo(...P(k, 0)); g.lineTo(...P(k, WEG_Y)); if (k <= WEG_Y) { g.moveTo(...P(0, k)); g.lineTo(...P(breite(s), k)); } g.stroke(); }
      const { x, y } = setzen; flaeche(g, [P(x, y), P(x + w, y), P(x + w, y + h), P(x, y + h)], ok ? 'rgba(255,201,51,.6)' : 'rgba(214,40,50,.6)', '#fff'); g.globalAlpha = .75; const b: Bau = { ...(al || { id: 'x', art: setzen.art, w, h, ok: true, arbeit: 0, mist: 0, reif: 3 }), x, y }; if (FLACH.has(b.art)) { zeichneBoden2(g, b, s); } else zeichneBau(g, b, { ...s, pferde: [], einsteller: [] }, false, 0); g.globalAlpha = 1; }
    if (dk) { g.fillStyle = `rgba(20,24,70,${dk})`; g.fillRect(kam.x - B / kam.z, kam.y - H / kam.z, 2 * B / kam.z, 2 * H / kam.z); if (nachtAn) for (const b of s.bauten) { if (b.art !== 'laterne' && b.art !== 'haus') continue; const [x, y] = b.art === 'laterne' ? P(b.x + .5, b.y + .5, 46) : P(b.x + 1.6, b.y + 2, 30), r = b.art === 'laterne' ? 70 : 90, l = g.createRadialGradient(x, y, 2, x, y, r); l.addColorStop(0, 'rgba(255,216,115,.6)'); l.addColorStop(1, 'rgba(255,216,115,0)'); g.fillStyle = l; g.fillRect(x - r, y - r, 2 * r, 2 * r); } }
    const tu = laeuft && s.tut < TUT_ENDE && !jobs.length ? TUTORIAL[s.tut] : null;
    if (tu) { const b = s.bauten.find(q => q.id === tu.wo), [zx, zy] = b ? [b.x + b.w / 2, b.y + b.h / 2] : ort({ h: tu.k, id: tu.wo, id2: '', phase: 'weg', t: 0 }), [x, y] = P(zx, zy), o = ruhe ? 0 : Math.sin(zeit * 4) * 6, yy = y - (b?.art === 'koppel' ? 34 : b ? 96 : 66) + o; flaeche(g, [[x - 15, yy - 20], [x + 15, yy - 20], [x, yy]], '#ffc933', '#6b1d3a'); }
    const j = jobs[0]; if (j?.phase === 'tun') { const [x, y] = P(ich.x, ich.y); g.fillStyle = '#6b1d3a'; g.beginPath(); g.roundRect(x - 27, y - 60, 54, 11, 6); g.fill(); g.fillStyle = '#ffc933'; g.beginPath(); g.roundRect(x - 25, y - 58, Math.max(6, 50 * j.t), 7, 4); g.fill(); }
    for (const q of schweb) { g.globalAlpha = Math.min(1, q.t); g.font = '700 20px "Bree Serif",Georgia,serif'; g.textAlign = 'center'; g.lineWidth = 4; g.strokeStyle = '#fff'; g.strokeText(q.text, q.x, q.y - (1.6 - q.t) * 26); g.fillStyle = '#6b1d3a'; g.fillText(q.text, q.x, q.y - (1.6 - q.t) * 26); g.globalAlpha = 1; }
    g.restore();
    if (s.wetter === 'regen' && JZ === 3) { for (let i = 0; i < 130; i++) oval(g, (rausch(i) * B + Math.sin(zeit * .7 + i) * 16 + B) % B, ((rausch(i + 200) + (ruhe ? 0 : zeit * (.07 + rausch(i) * .06))) % 1) * H, 2 + rausch(i + 4) * 2, 2 + rausch(i + 4) * 2, 'rgba(255,255,255,.9)'); }
    else if (s.wetter === 'regen') { g.fillStyle = 'rgba(70,90,110,.16)'; g.fillRect(0, 0, B, H); g.strokeStyle = 'rgba(225,240,250,.55)'; g.lineWidth = 1.2; g.beginPath(); for (let i = 0; i < 110; i++) { const x = rausch(i) * (B + 60), y = ((rausch(i + 200) + (ruhe ? 0 : zeit * (1.1 + rausch(i) * .5))) % 1) * H; g.moveTo(x, y); g.lineTo(x - 5, y + 15); } g.stroke(); }
  }
  function blase(x: number, y: number, t: string) { g.font = '700 12px Nunito,system-ui,sans-serif'; g.textAlign = 'center'; const w = g.measureText(t).width + 14; g.fillStyle = '#fff'; g.beginPath(); g.roundRect(x - w / 2, y - 20, w, 19, 9); g.fill(); flaeche(g, [[x - 4, y - 2], [x + 4, y - 2], [x, y + 4]], '#fff'); g.fillStyle = '#3a1023'; g.fillText(t, x, y - 6); }

  // ---- Oberfläche erneuern (nur bei Änderung, nie während eines Tastendrucks)
  const alt: Record<string, string> = {};
  function setz(id: string, html: string): boolean {
    if (alt[id] === html) return false; const e = $(id), f = document.activeElement as HTMLElement | null, m = f && e.contains(f) ? (f.dataset.a ? `[data-a="${f.dataset.a}"]` : f.id ? '#' + f.id : '') : '';
    const werteAlt = [...e.querySelectorAll<HTMLInputElement>('input,textarea')].map(i => [i.id, i.value]), ansage = document.getElementById('cheataus')?.textContent; e.innerHTML = html; alt[id] = html;
    for (const [i, v] of werteAlt) { const n = document.getElementById(i) as HTMLInputElement | null; if (n) n.value = v; } if (ansage && document.getElementById('cheataus')) $('cheataus').textContent = ansage; if (m) e.querySelector<HTMLElement>(m)?.focus(); return true;
  }
  function male() {
    if (!laeuft || gedrueckt) return;
    setz('kasse', `<span title="Taler">${sym('taler')}<b>${Math.floor(s.taler).toLocaleString('de-DE')}</b></span><span title="Goldhufeisen">${sym('gold')}<b>${s.gold}</b></span><span title="Heu">${sym('heu')}<b>${s.heu}</b></span>`);
    setz('uhr', `${sym(s.wetter === 'regen' && jahreszeit(s) === 3 ? 'schnee' : s.wetter)}<span><b>${uhr(s).slice(0, 4)}0</b><small>${s.stufe > 1 ? `${TAGE[wochentag(s)].slice(0, 2)}, ${JAHR[jahreszeit(s)]} ${saisonTag(s)}` : `${TAGE[wochentag(s)]}, Tag ${s.tag}`}</small></span>`);
    setz('tempo', ([[0, 'Pause', 'II'], [1, 'Normal', '1×'], [4, 'Schnell', '4×']] as [number, string, string][]).map(([v, n, t]) => `<button data-a="tempo:${v}" aria-label="${n}" aria-pressed="${tempo === v}">${t}</button>`).join(''));
    setz('ruf', `<b>${s.stufe > 1 ? ['', '', 'Reiterhof', 'Gestüt', 'Schlossgestüt', 'Schlossgestüt'][s.stufe] + ', ' : ''}Ansehen ${Math.floor(s.ansehen)}</b><i><u style="width:${s.stufe > 4 ? Math.min(100, s.ansehen / 9.99) : s.ansehen - (s.stufe - 1) * 100}%"></u></i>`);
    if (setz('herde', s.pferde.map(p => { const z = zufrieden(p); return `<button data-a="pferd:${p.id}" aria-pressed="${blatt?.art === 'pferd' && blatt.id === p.id}"><canvas width="104" height="104"></canvas><span><b>${p.name}</b><small>${GEDANKE(p)}</small><i><u class="${z < 45 ? 'rot' : z < 65 ? 'gelb' : ''}" style="width:${Math.round(z)}%"></u></i></span></button>`; }).join(''))) document.querySelectorAll<HTMLCanvasElement>('#herde canvas').forEach((c, i) => malePortraet(c, s.pferde[i]));
    const lz = s.stufe, offen = s.gaeste.length + s.auftraege.length, frei = s.tut >= TUT_ENDE;
    setz('leiste', (frei ? ((lz < 2 ? [['bauen', 'Bauen', 0], ['brett', 'Brett', offen], ['markt', 'Markt', s.markt.length], ['shop', 'Shop', 0]] : [['bauen', 'Bauen', 0], ['brett', 'Brett', offen], ['team', 'Team', 0], ['turnier', 'Turnier', wochentag(s) === 5 ? 2 - s.starts : 0], ...(lz > 2 ? [['zucht', 'Zucht', s.traechtig.length], ['schloss', lz > 3 ? 'Schloss' : 'Räume', 0]] : [])]) as [string, string, number][]) : []).concat([['menue', 'Menü', 0]]).map(([a, t, n]) => `<button data-a="blatt:${a}" aria-pressed="${blatt?.art === a}">${sym(a)}<b>${t}</b>${n ? `<em>${n}</em>` : ''}</button>`).join('') + (s.min >= 1080 && frei ? `<button data-a="schlafen" class="gelbk">${sym('mond')}<b>Schlafen</b></button>` : ''));
    const tt = s.tut < TUT_ENDE ? TUTORIAL[s.tut] : null; $('tipp').hidden = !tt || !!blatt; if (tt && setz('tipp', `<canvas width="160" height="192"></canvas><p>${tt.text}</p>`)) { const k = $('tipp').querySelector('canvas')!.getContext('2d')!; k.scale(2, 2); zeichneKopf(k, 'nachbarin', s); }
    $('blatt').hidden = !blatt; document.body.classList.toggle('offen', !!blatt); document.body.classList.toggle('setzt', !!setzen); if (blatt) { const b = blattHtml(s, blatt, wahl); if (!b.titel) { blatt = null; male(); return; } if (setz('blatt', `<header><h2>${b.titel}</h2><button data-a="zu" aria-label="Schließen">${sym('zu')}</button></header><div class="rumpf">${b.html}</div>`)) maleKataloge($('blatt'), s); }
    $('setzen').hidden = !setzen; if (setzen) { const n = BAUTEN[setzen.art].name; setz('setzen', `<span><b>${n}</b> auf eine freie Stelle ziehen</span><button data-a="setznein"><b>Abbrechen</b></button><button data-a="setzja" class="gelbk"><b>${setzen.id ? 'Hierhin' : 'Bauen'}</b></button>`); }
    setz('warte', jobs.map((j, i) => `<li class="${i ? '' : 'an'}">${HANDLUNG[j.h].name}${pferd(s, j.id) ? ' · ' + pferd(s, j.id)!.name : ''}</li>`).join(''));
  }
  function oeffne(b: Blatt) { blatt = b; const r = document.querySelector('#blatt .rumpf'); if (r) r.scrollTop = 0; male(); }

  function aktion(a: string) {
    const [k, x, y, z] = a.split(':'); const b = s.bauten.find(q => q.id === x);
    const oder = (gr: string | null, ok: string) => { melde(gr || ok); if (!gr) speichern(); };
    switch (k) {
      case 'zu': blatt = null; break; case 'tempo': tempo = +x; break; case 'pferd': oeffne(blatt?.art === 'pferd' && blatt.id === x ? null : { art: 'pferd', id: x }); break;
      case 'blatt': oeffne(blatt?.art === x ? null : { art: x as 'shop' }); break; case 'ziele': if (s.tut >= TUT_ENDE) oeffne(blatt?.art === 'ziele' ? null : { art: 'ziele' }); break;
      case 'gast': oeffne({ art: 'gast', id: x }); break; case 'tu': auftragGeben(x as Handlung, y, z || ''); if (x === 'turnier' || x === 'fest') blatt = null; break; case 'wahl': wahl[x] = y; break;
      case 'einstellen': { const n = s.bewerber.find(q => q.id === x)?.name; oder(stelleEin(s, x), `${n} fängt morgen früh an.`); break; }
      case 'praemie': { const q = s.personal.find(c => c.id === x); if (q && s.taler >= 30) { geld(s, -30); q.laune = klemm(q.laune + 20); melde(`${q.name} freut sich.`); } break; }
      case 'entlassen': { const q = s.personal.find(c => c.id === x); if (q) zeigeDialog({ titel: `${q.name} entlassen?`, html: `<p>${ROLLEN[q.rolle].name}, seit ${q.tage} Tagen auf dem Hof.</p>`, knoepfe: [['Behalten', () => { }], ['Entlassen', () => { s.personal = s.personal.filter(c => c !== q); speichern(); }]] }); break; }
      case 'decken': { const gr1 = decken(s, x, y); oder(gr1, 'In sechs Tagen kommt ein Fohlen.'); break; }
      case 'tauf': { const p = pferd(s, x), n = $<HTMLInputElement>('pname').value.replace(/[<>&"]/g, '').trim().slice(0, 14); if (p && n) { p.name = n; $<HTMLInputElement>('pname').value = ''; melde(`Willkommen, ${n}.`); speichern(); } break; }
      case 'verkauf': { const p = pferd(s, x); if (p && !verkaufHindernis(s, p)) zeigeDialog({ titel: `${p.name} verkaufen?`, html: `<p>Ein gutes Zuhause zahlt ${verkaufsPreis(p)} Taler.</p>`, knoepfe: [['Behalten', () => { }], ['Verkaufen', () => { geld(s, verkaufsPreis(p)); s.pferde = s.pferde.filter(q => q !== p); jobs = jobs.filter(j => j.id !== p.id && j.id2 !== p.id); blatt = null; speichern(); }]] }); break; }
      case 'allee': if (s.stufe === 3 && !s.projekte.includes('allee') && s.taler >= ALLEE_PREIS) { geld(s, -ALLEE_PREIS); s.projekte.push('allee'); ruf(s, 5); melde('Der Weg zum Schloss ist wieder frei.'); speichern(); } break;
      case 'restaurieren': oder(restauriere(s, x), 'Die Restauratoren fangen an.'); break;
      case 'turboraum': { const q = raum(s, x); if (q?.stand === 1 && s.gold > 0) { s.gold--; q.stand = 2; q.rest = 0; ruf(s, 8); melde(`${RAEUME[x].name} ist fertig.`); speichern(); } break; }
      case 'turbofohlen': { const q = s.traechtig.find(c => c.stute === x); if (q && q.tage > 1 && s.gold > 0) { s.gold--; q.tage = 1; speichern(); } break; }
      case 'raum': { const q = raum(s, x); if (q?.stand === 2) { imRaum = true; raumEditor(s, q, melde, () => { imRaum = false; for (const c in alt) delete alt[c]; speichern(); male(); }); } break; }
      case 'premium': if (s.gold >= 4 && s.pferde.length + s.traechtig.length < boxen(s)) { s.gold -= 4; const p = neuesPferd(s, { rasse: waehle(['Lipizzaner', 'Friese', 'Araber']), bonus: 10 }); s.pferde.push(p); melde(`${p.name} zieht ein.`); speichern(); } break; case 'stunde': auftragGeben('stunde', x, y); blatt = null; break;
      case 'schlafen': if (s.min >= 1080 && s.tut >= TUT_ENDE) nacht(); else melde(s.tut < TUT_ENDE ? 'Frau Petersen wartet noch.' : 'Schlafenszeit ist ab 18 Uhr.'); break;
      case 'stallrep': if (b) oder(stallReparieren(s, b), 'Die Zimmerleute kommen heute Nacht.'); break;
      case 'turbo': if (b && b.arbeit && s.gold > 0) { s.gold--; bauFertig(s, b); melde('Fertig.'); speichern(); if (b.art === 'halle' && s.stufe === 2 && !s.stat.halleGefeiert) { zaehl(s, 'halleGefeiert'); finale(2); } } break;
      case 'setz': case 'versetz': { const art = k === 'setz' ? x as Bauart : b!.art, i = k === 'setz' ? BAUTEN[art] : b!; blatt = null;
        let best: [number, number] = [0, 0], bd = 1e9; const mx = kam.y / KH / 2 + kam.x / KW / 2, my = kam.y / KH / 2 - kam.x / KW / 2; for (let u = 0; u < breite(s); u++) for (let v = 0; v < WEG_Y; v++) if (passt(s, u, v, i.w, i.h, k === 'setz' ? '' : x)) { const q = Math.hypot(u + i.w / 2 - mx, v + i.h / 2 - my); if (q < bd) { bd = q; best = [u, v]; } }
        if (k === 'setz' && s.taler < BAUTEN[art].preis) { melde('Dafür fehlen noch Taler.'); break; } if (bd > 1e8) { melde('Auf dem Hof ist kein Platz mehr.'); break; }
        setzen = { art, x: best[0], y: best[1], id: k === 'setz' ? undefined : x }; if (setzen.id) { setzen.x = b!.x; setzen.y = b!.y; } break; }
      case 'setznein': setzen = null; break;
      case 'setzja': if (setzen) { const z = setzen; /* gewählter Platz */ if (z.id) { const q = s.bauten.find(c => c.id === z.id)!; if (!passt(s, z.x, z.y, q.w, q.h, q.id)) { melde('Hier ist kein Platz.'); break; } q.x = z.x; q.y = z.y; melde('Umgezogen.'); } else { const gr = baue(s, z.art, z.x, z.y); if (gr) { melde(gr); break; } melde(BAUTEN[z.art].deko ? 'Steht.' : 'Baustelle eingerichtet. Morgen ist es fertig.'); } setzen = null; speichern(); } break;
      case 'abriss': if (b) { oder(reissAb(s, b), 'Abgerissen.'); blatt = null; } break;
      case 'heukauf': if (s.taler >= HEU_KAUF * 5 && s.heu + 5 <= heuMax(s)) { geld(s, -HEU_KAUF * 5); s.heu += 5; } break; case 'heuverkauf': if (s.heu >= 5) { geld(s, HEU_VERKAUF * 5); s.heu -= 5; } break;
      case 'bestell': { const pr = x === 'schmied' ? SCHMIED : TIERARZT; if (s.taler >= pr && !s.bestellt.includes(x)) { geld(s, -pr); s.bestellt.push(x); melde('Bestellt für morgen früh.'); } break; }
      case 'pferdkauf': { const n = s.markt.find(q => q.id === x)?.name; oder(kaufPferd(s, x), `${n} zieht ein.`); break; }
      case 'paket': if (!s.sperre) { if (x === 'gold') s.gold += 5; else s.taler += x === 'rosebud' ? 500 : 2500; melde('Testgutschrift gebucht. Keine Zahlung.'); speichern(); } break;
      case 'jacke': case 'decke': case 'halfter': if (!s.hat.includes(x)) { if (s.gold < 1) break; s.gold--; s.hat.push(x); } if (k === 'jacke') s.jacke = x; else if (k === 'decke') s.decke = x; else s.pferde.forEach(p => { p.halfter = x; }); alt.herde = ''; speichern(); break;
      case 'sperrean': s.sperre = true; speichern(); break; case 'sperreaus': if ($<HTMLInputElement>('eltern').value.trim() === '102') { s.sperre = false; speichern(); } else melde('Das stimmt nicht.'); break;
      case 'cheat': { const e = $<HTMLInputElement>('cheat').value.trim().toLowerCase(); if (/^(rosebud|motherlode)\W*$/.test(e)) { if (s.tut < TUT_ENDE) $('cheataus').textContent = 'Dafür ist nach der Einführung Zeit.'; else oeffne({ art: 'shop' }); } else $('cheataus').textContent = e ? 'Unbekannter Befehl.' : ''; break; }
      case 'kopieren': { const t = JSON.stringify(s), f = $<HTMLTextAreaElement>('ladecode'); const hand = () => { f.value = t; f.select(); melde('Code steht im Feld und ist markiert.'); }; try { navigator.clipboard.writeText(t).then(() => melde('Code kopiert.'), hand); } catch { hand(); } break; }
      case 'laden': { const n = ladeStand($<HTMLTextAreaElement>('ladecode').value.trim()); if (!n) melde('Dieser Code passt nicht.'); else { start(n); melde('Spielstand geladen.'); } break; }
      case 'neufrage': zeigeDialog({ titel: 'Neuen Hof beginnen?', html: `<p>Der Hof von ${esc(s.name)} an Tag ${s.tag} wird dabei überschrieben.</p>`, knoepfe: [['Hof behalten', () => { }], ['Neu beginnen', () => { try { localStorage.removeItem(KEY); } catch { /* egal */ } laeuft = false; blatt = null; willkommen(); }]] }); break;
    }
    male();
  }

  // ---- Eingabe
  const zuWelt = (x: number, y: number): [number, number] => [(x - B / 2) / kam.z + kam.x, (y - H / 2) / kam.z + kam.y];
  const zuFeld = (x: number, y: number): [number, number] => { const [a, b] = zuWelt(x, y); return [(b / KH + a / KW) / 2, (b / KH - a / KW) / 2]; };
  const kamGrenzen = () => { kam.z = klemm(kam.z, .45, 2.2); kam.x = klemm(kam.x, -430, 500 + (breite(s) - 16) * 30); kam.y = klemm(kam.y, -200, 420 + (breite(s) - 16) * 16); };
  function tippWelt(x: number, y: number) {
    const [wx, wy] = zuWelt(x, y), [fx, fy] = zuFeld(x, y);
    for (const k of kinder()) { const [a, b] = P(k.x, k.y); if (Math.abs(wx - a) < 18 && wy < b + 8 && wy > b - 66) { oeffne({ art: 'gast', id: k.g.id }); return; } }
    for (const p of s.pferde) { const q = herde.get(p.id); if (!q) continue; const [a, b] = P(q.x, q.y); if (Math.abs(wx - a) < 36 && wy < b + 8 && wy > b - 54) { oeffne({ art: 'pferd', id: p.id }); return; } }
    const hoch = HOCH;
    const tr = s.bauten.filter(b => { const l = P(b.x, b.y + b.h)[0], r = P(b.x + b.w, b.y)[0]; if (wx < l || wx > r) return false; for (let z = 0; z <= (hoch[b.art] || 0); z += 6) { const u = ((wy + z) / KH + wx / KW) / 2, v = ((wy + z) / KH - wx / KW) / 2; if (u >= b.x && u <= b.x + b.w && v >= b.y && v <= b.y + b.h) return true; } return false; }).sort((a, b) => b.x + b.y + (b.w + b.h) / 2 - a.x - a.y - (a.w + a.h) / 2)[0];
    if (tr) {
      if (tr.art === 'stall' && !tr.arbeit) { const innen = s.pferde.filter(p => p.ort === 'stall'), n = tr.w === 4 ? 3 : 2, ab = tr.w === 4 ? 0 : 3; for (let i = 0; i < n; i++) { const [a, b] = P(tr.x + .25 + i * (tr.w - .3) / n, tr.y + tr.h); if (wx > a - 3 && wx < a + 31 && wy < b + 10 && wy > b - 34 && innen[i + ab]) { oeffne({ art: 'pferd', id: innen[i + ab].id }); return; } } }
      oeffne({ art: 'bau', id: tr.id }); return;
    }
    if (blatt) { oeffne(null); return; } if (!jobs.length && fx >= 0 && fy >= 0 && fx < breite(s) && fy < 15) ich.ziel = weg(fx, fy);
  }
  const zeiger = new Map<number, [number, number]>(); let weit = 0, zieht = false;
  cv.addEventListener('pointerdown', e => { try { cv.setPointerCapture(e.pointerId); } catch { /* egal */ } zeiger.set(e.pointerId, [e.offsetX, e.offsetY]); weit = zeiger.size > 1 ? 99 : 0; if (setzen && zeiger.size === 1) { const al = s.bauten.find(b => b.id === setzen!.id), i = al || BAUTEN[setzen.art], [x, y] = zuFeld(e.offsetX, e.offsetY); zieht = x > setzen.x - .7 && x < setzen.x + i.w + .7 && y > setzen.y - .7 && y < setzen.y + i.h + .7; } });
  cv.addEventListener('pointermove', e => {
    const v = zeiger.get(e.pointerId); if (!v) return; const n: [number, number] = [e.offsetX, e.offsetY], dx = n[0] - v[0], dy = n[1] - v[1];
    if (zeiger.size === 2) { const o = [...zeiger.entries()].find(([k]) => k !== e.pointerId)![1], d0 = Math.hypot(v[0] - o[0], v[1] - o[1]), d1 = Math.hypot(n[0] - o[0], n[1] - o[1]); if (d0 > 0) kam.z *= d1 / d0; kam.x -= dx / 2 / kam.z; kam.y -= dy / 2 / kam.z; }
    else { weit += Math.abs(dx) + Math.abs(dy); if (setzen && zieht) stelle(n[0], n[1]); else if (weit > 7) { kam.x -= dx / kam.z; kam.y -= dy / kam.z; } }
    zeiger.set(e.pointerId, n); kamGrenzen();
  });
  function stelle(x: number, y: number) { if (!setzen) return; const al = s.bauten.find(b => b.id === setzen!.id), i = al || BAUTEN[setzen.art], [fx, fy] = zuFeld(x, y); setzen.x = klemm(Math.round(fx - i.w / 2), 0, breite(s) - i.w); setzen.y = klemm(Math.round(fy - i.h / 2), 0, WEG_Y - i.h); }
  const los = (e: PointerEvent) => { if (!zeiger.delete(e.pointerId) || e.type === 'pointercancel') return; if (weit <= 7 && laeuft && !dialog) { gedrueckt = false; if (setzen) stelle(e.offsetX, e.offsetY); else tippWelt(e.offsetX, e.offsetY); } zieht = false; };
  cv.addEventListener('pointerup', los); cv.addEventListener('pointercancel', los);
  cv.addEventListener('wheel', e => { e.preventDefault(); const [x, y] = zuWelt(e.offsetX, e.offsetY); kam.z *= Math.exp(-e.deltaY * .0012); kamGrenzen(); const [a, b] = zuWelt(e.offsetX, e.offsetY); kam.x += x - a; kam.y += y - b; kamGrenzen(); }, { passive: false });
  addEventListener('pointerdown', () => { gedrueckt = true; }, true); for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => { setTimeout(() => { gedrueckt = false; }, 0); }, true);
  document.addEventListener('click', e => { const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-a]'); if (b && !b.disabled) { e.preventDefault(); gedrueckt = false; aktion(b.dataset.a!); } });
  document.addEventListener('submit', e => e.preventDefault());
  const mpos = (e: PointerEvent, neu: boolean) => mini?.druck(e.offsetX, e.offsetY, neu);
  mc.addEventListener('pointerdown', e => mpos(e, true)); mc.addEventListener('pointermove', e => mpos(e, false));
  $('miniweg').onclick = () => { const m = mini; if (m) m.ende(.5); };
  addEventListener('keydown', e => {
    const tippt = /INPUT|TEXTAREA/.test((e.target as HTMLElement).tagName);
    if (mini) { if ((e.code === 'Space' || e.code === 'ArrowUp') && !e.repeat) { e.preventDefault(); mini.druck(-999, -999, true); } else if (e.code === 'ArrowDown' && !e.repeat) { e.preventDefault(); mini.druck(-999, 1e6, true); } return; }
    if (dialog || !laeuft || tippt || imRaum) return;
    if (setzen && e.key.startsWith('Arrow')) { e.preventDefault(); const [dx, dy] = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, number[]>)[e.key], al = s.bauten.find(b => b.id === setzen!.id), i = al || BAUTEN[setzen.art]; setzen.x = klemm(setzen.x + dx, 0, breite(s) - i.w); setzen.y = klemm(setzen.y + dy, 0, WEG_Y - i.h); return; }
    if (e.key === 'Escape') { if (setzen) setzen = null; else blatt = null; male(); }
    else if (e.key.startsWith('Arrow')) { e.preventDefault(); kam.x += e.key === 'ArrowLeft' ? -40 : e.key === 'ArrowRight' ? 40 : 0; kam.y += e.key === 'ArrowUp' ? -40 : e.key === 'ArrowDown' ? 40 : 0; kamGrenzen(); }
    else if (e.key === '+' || e.key === '-') { kam.z *= e.key === '+' ? 1.15 : .87; kamGrenzen(); }
  });

  // ---- Start
  function start(neu: Spielstand) { s = neu; laeuft = true; blatt = null; setzen = null; jobs = []; herde.clear(); for (const k in alt) delete alt[k]; document.body.classList.add('spielt'); $('start').hidden = true; kam.y = hofBlick; male(); pruefe(); }
  const HAAR = ['#8a4b24', '#d9b05e', '#2b1d18', '#b8502a', '#5a3a22'], HAUT = ['#f3cfae', '#eebf9b', '#c98d62', '#8a5a3a'];
  function willkommen() {
    document.body.classList.remove('spielt'); $('start').hidden = false; let haar = HAAR[0], haut = HAUT[1]; const alter = gespeichert(); $('weiter').hidden = !alter; if (alter) $('weiter').innerHTML = `<b>Weiterspielen</b><small>${esc(alter.name)}, Tag ${alter.tag}</small>`;
    $('weiter').onclick = () => { const q = gespeichert(); if (q) start(q); };
    const mal = () => { const c = $<HTMLCanvasElement>('ichbild'), k = c.getContext('2d')!; k.setTransform(3, 0, 0, 3, 0, 0); k.clearRect(0, 0, 80, 96); zeichneKopf(k, 'spielerin', { ...s, haar, haut, jacke: '#2f6fb0' }); for (const [id, l, w] of [['haare', HAAR, haar], ['haut', HAUT, haut]] as [string, string[], string][]) { $(id).innerHTML = l.map((q, i) => `<button type="button" data-f="${q}" aria-label="Farbton ${i + 1}" aria-pressed="${q === w}"><i style="background:${q}"></i></button>`).join(''); } };
    $('haare').onclick = e => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-f]'); if (b) { haar = b.dataset.f!; mal(); } }; $('haut').onclick = e => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-f]'); if (b) { haut = b.dataset.f!; mal(); } };
    $<HTMLFormElement>('startform').onsubmit = e => { e.preventDefault(); const n = $<HTMLInputElement>('name').value.trim().slice(0, 16); start(neuesSpiel(n, haar, haut)); speichern();
      zeigeDialog({ wer: 'tante', titel: 'Ein Brief von Großtante Adelheid', html: `<p>„Liebe ${esc(s.name)}, der Hof gehört jetzt dir. Er sieht schlimmer aus, als er ist. Kümmere dich zuerst um Rosalie und Moritz, sie haben mir immer verziehen, wenn das Dach getropft hat.“</p><p>„Und das Schloss auf dem Hügel, das gehört auch dazu. Eins nach dem anderen.“</p>`, knoepfe: [['Hof betreten', () => { }]] }); }; mal();
  }
  function groesse() {
    dpr = Math.min(2, devicePixelRatio || 1); const r = $('spiel').getBoundingClientRect(); B = r.width; H = r.height; cv.width = B * dpr; cv.height = H * dpr;
    if (!$('mini').hidden) { const q = mc.getBoundingClientRect(); mc.width = q.width * dpr; mc.height = q.height * dpr; }
  }
  const ro = new ResizeObserver(groesse); ro.observe($('spiel')); groesse(); kam.z = klemm(Math.min((H - 130) / 780, B / 560), .6, 1.25); kam.x = B < 700 ? 40 : 60; kam.y = 62; kamGrenzen(); const hofBlick = kam.y; kam.y = Math.max(-200, hofBlick - 105 / kam.z);
  let sek = 0, sich = 0;
  function bild(t: number) {
    const dt = Math.min(.1, (t - letzte) / 1000 || 0); letzte = t; zeit += dt;
    if (mini) { mg.setTransform(dpr, 0, 0, dpr, 0, 0); mini.zeichne(mg, mc.width / dpr, mc.height / dpr, dt); }
    else {
      if (laeuft && !dialog && !setzen && !imRaum) { if (tempo) { jobSchritt(dt); if (s.tut >= TUT_ENDE && !jobs.length) vergeht(s, dt * 1.6 * tempo); } if (!dialog && !mini && s.min >= 1319 && !jobs.length) nacht(); }
      if (!dialog) herdeSchritt(dt); for (const q of schweb) q.t -= dt; while (schweb.length && schweb[0].t <= 0) schweb.shift(); zeichneWelt();
    }
    if (s.meldung && laeuft && !mini) { melde(s.meldung); s.meldung = ''; }
    if (meldT > 0 && (meldT -= dt) <= 0) $('meld').className = ''; if ((sek += dt) > .4) { sek = 0; male(); if (s.stufe === 1 || !dialog) pruefe(); } if ((sich += dt) > 8) { sich = 0; speichern(); }
    requestAnimationFrame(bild);
  }
  const wach = gespeichert(); if (wach) s = wach; willkommen(); requestAnimationFrame(bild); document.fonts?.ready.then(() => { grundKey = ''; });
}
