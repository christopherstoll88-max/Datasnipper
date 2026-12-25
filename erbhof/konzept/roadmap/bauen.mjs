// Baut aus daten.mjs die Seite (dist/) und den Text für das Dokument. Aufruf: node bauen.mjs
import fs from 'node:fs'; import { fileURLToPath } from 'node:url';
import { STAND, VERSION, SCHRITTE, QUARTALE, PROBEN, GRAFIK, BESTAND, GRUENDE } from './daten.mjs';
const hier = fileURLToPath(new URL('.', import.meta.url)), aus = hier + 'dist/', S = JSON.parse(fs.readFileSync(hier + '../../src/bilder/symbole.json', 'utf8'));
fs.rmSync(aus, { recursive: true, force: true }); fs.mkdirSync(aus + 'bilder', { recursive: true });
for (const f of fs.readdirSync(hier + 'bilder')) fs.copyFileSync(hier + 'bilder/' + f, aus + 'bilder/' + f);
fs.copyFileSync(hier + '../../src/bilder/symbole.webp', aus + 'bilder/symbole.webp');
const SP = S.spalten, ZE = Math.ceil(S.namen.length / SP);
const sym = n => { const i = S.namen.indexOf(n); if (i < 0) throw Error('Symbol fehlt: ' + n); return `<i class="sym" aria-hidden="true" style="--x:${(i % SP) / (SP - 1) * 100}%;--y:${Math.floor(i / SP) / (ZE - 1) * 100}%"></i>`; };
const befehl = n => `Schritt ${n} ausführen`, SPIEL = 'https://claude.ai/artifact/DjQ3hSERbGRhPUBww8tqyU';
const JAHR = [['fruehling', 'Frühling', 360, 1170], ['sommer', 'Sommer', 325, 1280], ['herbst', 'Herbst', 395, 1110], ['winter', 'Winter', 450, 1020]].map(([id, name, a, u]) => ({ id, name, zeiten: [['morgen', 'Morgen', a + 30], ['mittag', 'Mittag', a + (u - a) * .48], ['abend', 'Abend', u - 62], ['nacht', 'Nacht', u + 110]].map(([z, n, m]) => ({ z, n, uhr: `${Math.floor(m / 60)}:${String(Math.floor(m % 60)).padStart(2, '0')} Uhr` })) }));
const dran = SCHRITTE.find(s => !s.erledigt);
const vor = s => s.braucht.filter(n => !SCHRITTE[n - 1].erledigt).length ? 'Baut auf Schritt ' + s.braucht.filter(n => !SCHRITTE[n - 1].erledigt).join(' und ') + ' auf' : 'Kann sofort beginnen';
const li = a => '<ul>' + a.map(x => `<li>${x}</li>`).join('') + '</ul>';
const jahr = (j, q) => `<h3 class="jahr" id="j${j}">${j}</h3><ol class="weg">${q.map(x => `<li class="q ${x.jz}"><p class="wann">${x.zeit.replace(/ \d{4}$/, '')}</p><h4>${x.titel}</h4>
<div class="zuege">${x.schritte.map(n => { const s = SCHRITTE[n - 1]; return `<a href="#schritt-${n}">${sym(s.sym)}<span><b>${n}. ${s.titel}</b><small>${s.art === 'Bild' ? 'Grafik' : 'Spielprinzip'}</small></span></a>`; }).join('')}</div>
<dl>${x.monate.map(m => `<div><dt>${m[0]}</dt><dd><b>${m[1]}</b><span>${m[3]}</span><span>Neue Rasse: ${m[2]}</span></dd></div>`).join('')}</dl></li>`).join('')}</ol>`;
const tab = (k, z) => `<table><thead><tr>${k.map(x => `<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>${z.map(r => `<tr>${r.map((c, i) => i ? `<td data-k="${k[i]}">${c}</td>` : `<th scope="row">${c}</th>`).join('')}</tr>`).join('')}</tbody></table>`;
const html = `<!DOCTYPE html>
<html lang="de"><head><meta charset="utf-8"><title>Roadmap Erbhof 2027 und 2028</title>
<meta name="claude:search" content="Roadmap für das Online-Pferdespiel Erbhof über 24 Monate, Januar 2027 bis Dezember 2028, Stand ${STAND}: 16 Schritte zur Freigabe, abwechselnd Grafik und Spielprinzip, Monatsthemen, Pferderassen, Ereignisse, Bildvergleich heute und Ziel.">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bree+Serif&family=Nunito:wght@400;600;800&display=swap">
<style>
:root{color-scheme:light dark;--grund:light-dark(#fffaf0,#1d1218);--flaeche:light-dark(#f6ecdb,#2b1b23);--ink:light-dark(#2a1420,#f3e8e2);--leise:light-dark(#6d5862,#bba7ae);--rot:light-dark(#6b1d3a,#f0a9bd);--linie:light-dark(#e2d2ba,#46303a);--gelb:#ffc933;
--winter:light-dark(#dfe9f3,#22303f);--fruehling:light-dark(#e2efd2,#26361f);--sommer:light-dark(#fdebb6,#41341a);--herbst:light-dark(#f8dcc4,#43281c);--wk:light-dark(#3d6b99,#9cc3e8);--fk:light-dark(#4b7a2b,#a9d484);--sk:light-dark(#8a6100,#f3cc62);--hk:light-dark(#a24a17,#f3a878)}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}html{scroll-behavior:smooth;scroll-padding-top:20px;-webkit-text-size-adjust:100%}
body{margin:0;background:var(--grund);color:var(--ink);font:400 17px/1.55 Nunito,system-ui,sans-serif;overflow-wrap:break-word}
h1,h2,h3,h4{font-family:"Bree Serif",Georgia,serif;font-weight:400;line-height:1.14;text-wrap:balance;margin:0}p{margin:0}
a{color:var(--rot);text-underline-offset:3px}:focus-visible{outline:3px solid var(--gelb);outline-offset:3px;border-radius:6px}
.sym{flex:none;display:inline-block;width:44px;height:44px;background:url(bilder/symbole.webp) var(--x) var(--y)/${SP * 100}% ${ZE * 100}%}
.breite{max-width:1240px;margin:0 auto;padding-inline:28px}section{padding-top:64px}
h2{font-size:clamp(1.65rem,3.4vw,2.25rem);color:var(--rot)}.unter{margin:8px 0 24px;max-width:66ch;color:var(--leise)}
.kopf{position:relative;min-height:min(74vh,680px);display:flex;align-items:end;color:#fff;background:#141a33 url(bilder/nacht-jetzt.webp) 50% 42%/cover}
.kopf::before{content:"";position:absolute;inset:0;background:linear-gradient(#0d102400 34%,#0d1024d9 78%,#0d1024f2)}.kopf .breite{position:relative;width:100%;padding-block:120px 38px}
h1{font-size:clamp(2.4rem,6.4vw,4.4rem);max-width:14ch}.kopf p{margin-top:12px;max-width:58ch;font-size:1.08rem;color:#f1ebf4}.kopf .knoepfe{display:flex;flex-wrap:wrap;gap:12px;margin-top:22px}
.kopf .knoepfe a{display:inline-flex;align-items:center;min-height:46px;padding:0 20px;border-radius:12px;font-weight:800;text-decoration:none;background:var(--gelb);color:#2a1420}.kopf .knoepfe a+a{background:#ffffff24;color:#fff}.kopf .knoepfe a:hover{filter:brightness(1.08)}
.proben{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:26px 22px}.probe figcaption{margin-top:9px}.probe figcaption b{display:block}.probe figcaption span{color:var(--leise);font-size:.94rem}figure{margin:0}
.vgl{--p:50%;position:relative;aspect-ratio:16/9;border-radius:14px;overflow:hidden;background:var(--flaeche);touch-action:pan-y}.vgl img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}.vgl img.heute{clip-path:inset(0 calc(100% - var(--p)) 0 0)}
.vgl::after{content:"";position:absolute;inset-block:0;left:var(--p);width:4px;margin-left:-2px;background:#fff;box-shadow:0 0 8px #0009;pointer-events:none}
.vgl .griff{position:absolute;z-index:2;top:50%;left:var(--p);width:42px;height:42px;margin:-21px;border-radius:50%;background:#fff;box-shadow:0 2px 10px #0008;pointer-events:none;display:grid;place-items:center}.vgl .griff svg{width:24px;height:24px}
.vgl input{position:absolute;inset:0;z-index:3;width:100%;height:100%;margin:0;opacity:0;cursor:ew-resize;touch-action:pan-y}.vgl:has(input:focus-visible){outline:3px solid var(--gelb);outline-offset:3px}
.vgl em{position:absolute;bottom:10px;font-style:normal;font-weight:800;font-size:.86rem;padding:3px 11px;border-radius:99px;background:#1a0f16cc;color:#fff;pointer-events:none}.vgl .l{left:10px}.vgl .r{right:10px}
.jahr{font-size:1.5rem;margin:34px 0 14px}.weg{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px}
.q{border-radius:16px;padding:20px 18px 8px;display:grid;grid-row:span 4;grid-template-rows:subgrid;row-gap:0;background:var(--f);--k:var(--ink)}.q.winter{--f:var(--winter);--k:var(--wk)}.q.fruehling{--f:var(--fruehling);--k:var(--fk)}.q.sommer{--f:var(--sommer);--k:var(--sk)}.q.herbst{--f:var(--herbst);--k:var(--hk)}
.q .wann{font-weight:800;font-size:.92rem;color:var(--k)}.q h4{font-size:1.32rem;margin:2px 0 14px}
.zuege{display:grid;gap:8px;margin-bottom:12px}.zuege a{display:flex;align-items:center;gap:10px;min-height:66px;padding:8px 12px 8px 9px;border-radius:12px;background:var(--grund);color:var(--ink);text-decoration:none;line-height:1.22}.zuege a:hover b{text-decoration:underline}.zuege b{display:block}.zuege small{font-size:.86rem;color:var(--leise)}
.q dl{margin:0;align-self:start}.q dl div{padding:10px 0;border-top:1px solid color-mix(in srgb,var(--k) 32%,transparent)}.q dt{font-size:.88rem;font-weight:800;color:var(--k)}.q dd{margin:0;line-height:1.34}.q dd b,.q dd span{display:block}.q dd span{font-size:.92rem;color:color-mix(in srgb,var(--ink) 82%,transparent)}
.schritte{display:grid;gap:12px}.schritt{border:1px solid var(--linie);border-radius:16px;background:var(--flaeche);scroll-margin-top:14px}.schritt[open]{background:var(--grund);border-color:var(--rot)}
summary{list-style:none;cursor:pointer;display:grid;grid-template-columns:52px minmax(0,1fr) auto 22px;gap:4px 16px;align-items:center;padding:14px 20px 14px 16px;border-radius:16px}summary::-webkit-details-marker{display:none}summary .sym{width:52px;height:52px}
summary h3{font-size:1.3rem}summary .ziel{color:var(--leise);line-height:1.4}summary .wann{text-align:right;font-size:.92rem;color:var(--leise);line-height:1.35}summary .wann b{display:block;color:var(--ink)}
summary .auf{width:12px;height:12px;border:solid var(--rot);border-width:0 3px 3px 0;transform:rotate(45deg) translate(-3px,-3px);justify-self:center}.schritt[open] .auf{transform:rotate(225deg) translate(-3px,-3px)}
.inhalt{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);gap:8px 44px;padding:4px 24px 24px 84px}.inhalt h4{font-size:1.06rem;color:var(--rot);margin:10px 0 6px}ul{margin:0;padding-left:1.1em}li{margin:.3em 0}ul li::marker{color:var(--rot)}
.start{grid-column:1/-1;display:flex;flex-wrap:wrap;align-items:center;gap:10px 18px;margin-top:14px}.start button{font:800 1rem Nunito,system-ui,sans-serif;min-height:46px;padding:0 20px;border:0;border-radius:12px;background:var(--gelb);color:#2a1420;cursor:pointer}.start button:hover{filter:brightness(1.05)}.start span{color:var(--leise);font-size:.94rem}
table{width:100%;border-collapse:collapse;font-size:.98rem;line-height:1.42}thead th{text-align:left;font-weight:800;font-size:.92rem;color:var(--leise);padding:0 14px 8px 0;vertical-align:bottom}tbody th{text-align:left;font-weight:800;width:24%}tbody th,tbody td{padding:11px 14px 11px 0;vertical-align:top;border-top:1px solid var(--linie)}
.zwei{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);gap:20px 64px}.zahlen td,.zahlen th{font-variant-numeric:tabular-nums}.zahlen tbody th{width:44%}
.quellen{list-style:none;padding:0;max-width:900px;margin-top:18px}.quellen li{padding:12px 0;margin:0;border-top:1px solid var(--linie)}.quellen b{display:block}footer{padding:56px 0 48px;color:var(--leise);font-size:.94rem}
h3.jz{font-size:1.2rem;margin:24px 0 10px}.tage{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}.tag{padding:0;border:0;background:none;color:inherit;font:inherit;text-align:left;cursor:zoom-in}.tag img{display:block;width:100%;height:auto;aspect-ratio:16/9;border-radius:12px}.tag:hover img{filter:brightness(1.06)}.tag span{display:block;margin-top:6px;font-size:.94rem;color:var(--leise)}.tag b{color:var(--ink)}.szenen{grid-column:1/-1;margin-top:12px}.szenen b{font-weight:600;color:var(--leise)}
#gross{border:0;padding:0;width:min(1280px,96vw);max-width:none;max-height:none;border-radius:16px;overflow:hidden;background:var(--grund);color:var(--ink)}#gross[open]{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center}#gross::backdrop{background:#120a10d9}#gross img{grid-column:1/-1;display:block;width:100%;height:auto}#gross p{padding:0 18px;font-weight:800}#gross button{font:800 1rem Nunito,system-ui,sans-serif;min-height:46px;margin:10px;padding:0 20px;border:0;border-radius:12px;background:var(--gelb);color:#2a1420;cursor:pointer}
.pruef{grid-column:1/-1;margin-top:10px;border-top:1px solid var(--linie);padding-top:6px}.pruef ul{list-style:none;padding:0}.pruef li{display:grid;grid-template-columns:84px minmax(0,1fr);gap:12px;margin:.45em 0}.pruef b{color:var(--fk)}.pruef .offen b{color:var(--hk)}
@media(max-width:1080px){.weg{grid-template-columns:repeat(2,minmax(0,1fr))}.zwei{grid-template-columns:minmax(0,1fr)}.zwei>div+div{padding-top:36px}}
@media(max-width:720px){body{font-size:16px}.tage{grid-template-columns:repeat(2,minmax(0,1fr))}.breite{padding-inline:16px}section{padding-top:48px}.proben,.weg,.inhalt{grid-template-columns:minmax(0,1fr)}.kopf{min-height:560px;background-position:26% 40%}.kopf .breite{padding-block:90px 28px}
summary{grid-template-columns:46px minmax(0,1fr) 20px;padding:13px 14px;gap:3px 12px}summary .sym{width:46px;height:46px;grid-row:1/3;align-self:start}summary .wann{grid-column:2;grid-row:2;text-align:left}summary .wann b{display:inline}summary .auf{grid-column:3;grid-row:1}summary h3{font-size:1.18rem}summary .ziel{margin-top:3px}.inhalt{padding:2px 16px 20px}.start button{width:100%}
.breit thead{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}.breit tr,.breit th,.breit td{display:block;width:auto}.breit tr{border-top:1px solid var(--linie);padding:11px 0}.breit tbody th,.breit tbody td{border:0;padding:0 0 3px;width:auto}.breit td::before{content:attr(data-k) ": ";color:var(--leise)}}
@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}}
</style></head><body>
<header class="kopf"><div class="breite"><h1>Erbhof: Roadmap 2027 und 2028</h1><p>16 Schritte für 24 Monate. In jedem Quartal kommt zuerst ein Grafikschritt, danach ein neues Spielprinzip. Schritt 1 ist im Spiel.</p><div class="knoepfe"><a target="_blank" rel="noopener" href="${SPIEL}">Zum Spiel</a><a href="#schritt-${dran.nr}">Schritt ${dran.nr} ansehen</a></div></div></header>
<main>
<section class="breite" id="grafik"><h2>So sieht das Spiel jetzt aus</h2><p class="unter">Links vor Schritt 1, rechts danach: gleicher Hof, gleiche Uhrzeit, gleiche Kamera. Bilder aus dem Spiel in der Stufe Hoch. Der Regler lässt sich ziehen.</p>
<div class="proben">${PROBEN.map(p => `<figure class="probe"><div class="vgl" style="--p:${p.start}%"><img src="bilder/${p.id}-jetzt.webp" alt="${p.titel}, nach Schritt 1" width="1280" height="720"><img class="heute" src="bilder/${p.id}-vorher.webp" alt="${p.titel}, vor Schritt 1" width="1280" height="720"><em class="l">Vorher</em><em class="r">Jetzt</em><span class="griff"><svg viewBox="0 0 24 24" fill="none" stroke="#6b1d3a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M8 6l-5 6 5 6M16 6l5 6-5 6"/></svg></span><input type="range" min="0" max="100" value="${p.start}" aria-label="Vergleich ${p.titel}"></div><figcaption><b>${p.titel}</b><span>${p.text}</span></figcaption></figure>`).join('')}</div></section>
<section class="breite" id="jahr"><h2>Das Jahr in 16 Bildern</h2><p class="unter">Vier Jahreszeiten zu je vier Tageszeiten, aus dem Spiel in der Stufe Mittel. Antippen vergrößert.</p>
${JAHR.map(j => `<h3 class="jz">${j.name}</h3><div class="tage">${j.zeiten.map(z => `<button type="button" class="tag" data-g="bilder/jahr-${j.id}-${z.z}.webp" data-t="${j.name}, ${z.n}, ${z.uhr}"><img src="bilder/jahr-${j.id}-${z.z}.webp" alt="${j.name}, ${z.n}" width="1280" height="720" loading="lazy"><span><b>${z.n}</b> ${z.uhr}</span></button>`).join('')}</div>`).join('')}
<dialog id="gross" aria-label="Bild vergrößert"><img alt="" width="1280" height="720"><p></p><button type="button" data-zu>Schließen</button></dialog></section>
<section class="breite" id="fahrplan"><h2>Der Fahrplan</h2><p class="unter">Jeder Monat bringt ein Thema, ein Ereignis, eine neue Pferderasse und vier bis fünf Talwochen. Die Monate sagen, wann etwas im Spiel erscheint. Gebaut wird ein Schritt, sobald er freigegeben ist.</p>
${jahr(2027, QUARTALE.slice(0, 4))}${jahr(2028, QUARTALE.slice(4))}</section>
<section class="breite" id="schritte"><h2>Die 16 Schritte</h2><p class="unter">Zum Starten den Befehl kopieren und in den Chat schicken. Jeder Schritt endet mit einer spielbaren Fassung, Bildern davon und einer Prüfung der Punkte unter „Fertig, wenn“.</p>
<div class="schritte">${SCHRITTE.map(s => `<details class="schritt" id="schritt-${s.nr}"${s.nr === dran.nr ? ' open' : ''}${s.erledigt ? ' data-fertig' : ''}><summary>${sym(s.sym)}<div><h3>${s.nr}. ${s.titel}</h3><p class="ziel">${s.ziel}</p></div><p class="wann"><b>${s.art === 'Bild' ? 'Grafik' : 'Spielprinzip'}</b> ${s.erledigt ? 'Im Spiel seit ' + s.erledigt : s.zeit}</p><i class="auf" aria-hidden="true"></i></summary>
<div class="inhalt"><div><h4>Was dazukommt</h4>${li(s.inhalt)}</div><div><h4>Fertig, wenn</h4>${li(s.fertig)}</div>${s.erledigt ? `<div class="pruef"><h4>Geprüft am ${s.erledigt}</h4><ul>${s.geprueft.map(([ok, x]) => `<li class="${ok ? 'ok' : 'offen'}"><b>${ok ? 'Erfüllt' : 'Offen'}</b><span>${x}</span></li>`).join('')}</ul></div>${s.bilder ? `<div class="tage szenen">${s.bilder.map(([f, x]) => `<button type="button" class="tag" data-g="bilder/s${s.nr}-${f}.webp" data-t="${x}"><img src="bilder/s${s.nr}-${f}.webp" alt="${x}" width="1280" height="720" loading="lazy"><span><b>${x}</b></span></button>`).join('')}</div>` : ''}` : `<div class="start"><button type="button" data-b="${befehl(s.nr)}">„${befehl(s.nr)}“ kopieren</button><span>${vor(s)}</span></div>`}</div></details>`).join('')}</div></section>
<section class="breite zwei" id="stand"><div class="breit"><h2>Wo die Grafik heute steht</h2><p class="unter">Aus Bildern des laufenden Spiels, Stand ${STAND}.</p>${tab(['Bereich', 'Heute', 'Schritte'], GRAFIK)}</div>
<div class="zahlen"><h2>Umfang des Spiels</h2><p class="unter">Heute und nach Schritt 16.</p>${tab(['', 'Heute', 'Ende 2028'], BESTAND.map(r => [r[0], r[1] || '–', r[2]]))}</div></section>
<section class="breite" id="quellen"><h2>Worauf sich die Auswahl stützt</h2><ul class="quellen">${GRUENDE.map(g => `<li><b>${g[0]}</b>${g[1]} (<a target="_blank" rel="noopener" href="${g[2]}">${new URL(g[2]).hostname.replace('www.', '')}</a>)</li>`).join('')}</ul></section>
</main><footer class="breite">Stand ${STAND}, Fassung ${VERSION}. Christopher Stoll.</footer>
<script>
document.querySelectorAll('.vgl input').forEach(i=>i.addEventListener('input',()=>i.parentNode.style.setProperty('--p',i.value+'%')));
const auf=()=>{const e=location.hash.startsWith('#schritt-')&&document.getElementById(location.hash.slice(1));if(e){e.open=true;e.scrollIntoView()}};addEventListener('hashchange',auf);auf();
const gross=document.getElementById('gross');gross.addEventListener('click',e=>{if(e.target===gross||e.target.closest('[data-zu]'))gross.close()});
document.addEventListener('click',async e=>{const g=e.target.closest('.tag');if(g){const i=gross.querySelector('img');i.src=g.dataset.g;i.alt=g.dataset.t;gross.querySelector('p').textContent=g.dataset.t;gross.showModal();return}const a=e.target.closest('a[href^="#schritt-"]');if(a){document.getElementById(a.hash.slice(1)).open=true;return}const b=e.target.closest('button[data-b]');if(!b)return;const t=b.dataset.b;let ok=false;try{await navigator.clipboard.writeText(t);ok=true}catch{const f=document.createElement('textarea');f.value=t;f.style.cssText='position:fixed;opacity:0';document.body.append(f);f.select();try{ok=document.execCommand('copy')}catch{}f.remove();b.focus()}
b.textContent=ok?'Kopiert':'Im Chat schreiben: '+t;setTimeout(()=>b.textContent='„'+t+'“ kopieren',2200)});
</script></body></html>`;
fs.writeFileSync(aus + 'index.html', html);
// Text für das Dokument
const mdt = (k, z) => `| ${k.join(' | ')} |\n|${k.map(() => ' --- |').join('')}\n${z.map(r => `| ${r.join(' | ')} |`).join('\n')}\n`;
const kopf = (titel, satz) => `# ${titel}\n\nStand ${STAND}, Christopher Stoll\n\n${satz}\n`, art = s => s.art === 'Bild' ? 'Grafik' : 'Spielprinzip';
const PROBE1 = `Links vor dem Schritt, rechts danach: gleicher Hof, gleiche Uhrzeit, gleiche Kamera. Bilder aus dem Spiel in der Stufe Hoch.\n\n${PROBEN.map(p => `![${p.titel}. ${p.text}](paare/${p.id}.jpg)`).join('\n\n')}\n`;
const schritt = s => `## ${s.nr}. ${s.titel}\n\n${art(s)}, ${s.erledigt ? 'im Spiel seit ' + s.erledigt : s.zeit + '. ' + vor(s)}.\n\n${s.ziel}\n\n${s.inhalt.map(x => '- ' + x).join('\n')}\n\nFertig, wenn:\n\n${s.fertig.map(x => '- ' + x).join('\n')}\n${s.erledigt ? `\nGeprüft am ${s.erledigt}:\n\n${s.geprueft.map(([ok, x]) => `- ${ok ? 'Erfüllt' : 'Offen'}: ${x}`).join('\n')}\n${s.nr === 1 ? '\n' + PROBE1 : s.bilder ? `\n![${s.titel}](paare/s${s.nr}.jpg)\n` : ''}` : ''}`;
// Drei Dokumente: Fahrplan, Schritte 2027, Schritte 2028. Jeder Schritt behält seinen Platz, auch wenn er fertig wird.
const inJahr = j => SCHRITTE.filter(s => s.zeit.endsWith(j)), TEILE = { Teil1_Fahrplan: `${kopf('Erbhof: Roadmap 2027 und 2028', '16 Schritte für 24 Monate. In jedem Quartal kommt zuerst ein Grafikschritt, danach ein neues Spielprinzip.')}
## Die 16 Schritte

${mdt(['Schritt', 'Art', 'Monat', 'Stand'], SCHRITTE.map(s => [`${s.nr}. ${s.titel}`, art(s), s.zeit, s.erledigt ? 'Im Spiel seit ' + s.erledigt : vor(s)]))}
Zum Starten genügt der Befehl im Chat, zum Beispiel „${befehl(dran.nr)}“.

## Der Fahrplan

Jeder Monat bringt ein Thema, ein Ereignis, eine neue Pferderasse und vier bis fünf Talwochen. Die Monate sagen, wann etwas im Spiel erscheint. Gebaut wird ein Schritt, sobald er freigegeben ist.

${mdt(['Monat', 'Schritt', 'Thema', 'Ereignis', 'Neue Rasse'], QUARTALE.flatMap(q => q.monate.map((m, i) => [m[0] + ' ' + q.zeit.slice(-4), (n => `${n}. ${SCHRITTE[n - 1].titel}`)(q.schritte[i ? 1 : 0]), m[1], m[3], m[2]])))}
## Das Jahr in 16 Bildern

Vier Jahreszeiten zu je vier Tageszeiten, aus dem Spiel in der Stufe Mittel.

![Frühling, Sommer, Herbst und Winter, jeweils Morgen, Mittag, Abend und Nacht](paare/jahr-klein.jpg)

## Wo die Grafik heute steht

${mdt(['Bereich', 'Heute', 'Schritte'], GRAFIK)}
## Umfang des Spiels

${mdt(['Umfang', 'Heute', 'Ende 2028'], BESTAND.map(r => [r[0], r[1] || '–', r[2]]))}
## Worauf sich die Auswahl stützt

${GRUENDE.map(g => `- ${g[0]}: ${g[1]} ([${new URL(g[2]).hostname.replace('www.', '')}](${g[2]}))`).join('\n')}
` };
for (const [n, j] of [[2, '2027'], [3, '2028']]) { const l = inJahr(j), f = l.filter(s => s.erledigt).length; TEILE[`Teil${n}_Schritte_${j}`] = `${kopf(`Erbhof: Roadmap, Schritte ${j}`, `Schritte ${l[0].nr} bis ${l.at(-1).nr}. ${f === l.length ? 'Alle sind' : f === 1 ? `Schritt ${l[0].nr} ist` : `Die Schritte ${l[0].nr} bis ${l[f - 1].nr} sind`} im Spiel.`)}\n${l.map(schritt).join('\n')}`; }
if (inJahr('2027').length + inJahr('2028').length !== SCHRITTE.length) throw Error('Ein Schritt fehlt in den Teilen.');
for (const [n, md] of Object.entries(TEILE)) fs.writeFileSync(hier + `../2026-12-25_Roadmap_Erbhof_v${VERSION}_${n}.md`, md.replaceAll('](paare/', '](roadmap/paare/'));
console.log(Math.round(html.length / 1024) + ' KB', Object.values(TEILE).join(' ').split(/\s+/).length + ' Wörter');
