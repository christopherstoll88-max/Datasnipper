// Spielt die ganze Geschichte ohne Shop durch: Pacing der Stufen, Inhalt für 56 echte Tage, alte Spielstände.
import assert from 'node:assert'; import { raum } from './bot.mjs';
// Aufrufe: ohne Zusatz fünf Läufe, „viel“ für Vielspieler, „neuling“ für jemanden mit sehr ungeübten Fingern, „zeig <Güte> <Saat>“ mit Verlauf.
// FREI=0 lässt die freien Ritte weg, WESEN=0 Leckerli, Kraulen und Freiarbeit, zum Vergleich. Die Geschichte muss in 80 echten Tagen zu schaffen sein, die Zeit im Sattel zählt dabei nicht mit: Sie nimmt man sich freiwillig.
// Zwei Annahmen zur Spielzeit an einem echten Tag: 20 Minuten für die volle Prüfung und 67 Minuten (JIM-Studie 2026: Mädchen, werktags, alle digitalen Spiele zusammen).
const zeig = process.argv[2] === 'zeig', VIEL = 67, FREI = process.env.FREI !== '0', WESEN = process.env.WESEN !== '0';
const ein = (saat, guete, MIN_AM_TAG) => raum({ saat, guete, zeig })(`(()=>{
  const s=neuesSpiel('Test','#5a3a22','#eebf9b');s.saat=saat;const p=spieler(s,guete,{minAmTag:${MIN_AM_TAG},frei:${FREI},wesen:${WESEN}}),auf={},log=[];
  while(p.nat.sek/60<56*${MIN_AM_TAG}+30||s.stufe<STUFE_ENDE&&(p.nat.sek-(p.nat.ritt||0))/60<80*${MIN_AM_TAG}){const r=p.tag();if(r.stufe)auf[r.stufe]=[s.tag,Math.round(p.nat.sek/60)];if(zeig&&s.tag%8===0)log.push([s.tag,'S'+s.stufe,Math.round(p.nat.sek/60)+'min',Math.round(s.taler)+'T','G'+s.gold,'A'+Math.round(s.ansehen),'P'+s.pferde.length,'F'+s.fertigeFolgen.length,'K'+s.kalender,'Fu'+s.funde.length,'B'+s.blaetter.length,'L'+(s.stat.linie||0),'Kz'+kunstZahl(s),s.stufe>1?ziele2(s).filter(z=>!z.ok).map(z=>z.k+(z.stand?'='+z.stand:'')).join('+'):''].join(' '))}
  const zurueck=ladeStand(JSON.stringify(s)),alt=neuesSpiel('Alt','#5a3a22','#eebf9b');for(const k of Object.keys(dauerNeu({}))) delete alt[k];
  return {auf,log,tag:s.tag,stufe:s.stufe,min:p.nat.sek/60,neu:p.nat.neu,taler:Math.round(s.taler),gold:s.gold,talStuecke:s.funde.filter(f=>f.split(':')[0] in FUNDORTE).length,funde:s.funde.length,frei:p.nat.frei||0,weg:Math.round((p.nat.weg||0)/Math.max(1,p.nat.frei)),rittMin:(p.nat.ritt||0)/60,freiFund:p.nat.freiFund||0,saetze:s.stat.hufsatz||0,hufeisen:s.stat.hufeisen||0,laden:JSON.stringify(zurueck)===JSON.stringify(s),muell:ladeStand('{"v":1}'),altOk:!!ladeStand(JSON.stringify(alt))?.folgen,folgen:dorfFolgen(s),wochen:s.fertigeFolgen.length-dorfFolgen(s),alle:FOLGEN.length,groesse:JSON.stringify(s).length};
})()`);
const laeufe = (zeig ? [[+process.argv[4] || 7, +process.argv[3] || .6, +process.argv[5] || 20]] : process.argv[2] === 'viel' ? [[7, .6, VIEL]] : process.argv[2] === 'neuling' ? [[19, .1, 20]] : [[7, .4, 20], [11, .4, 20], [7, .6, 20], [23, .6, 20], [5, .9, 20]]).map(([a, g, m]) => [g, ein(a * 7919, g, m), m]);
for (const [g, r, MIN_AM_TAG] of laeufe) {
  console.log(`Güte ${g}: Stufen (Tag/Minuten) ${Object.entries(r.auf).map(([k, v]) => k + ':' + v.join('/')).join('  ')} | Ende Tag ${r.tag}, ${Math.round(r.min / 60)} Std., ${(r.min / r.tag).toFixed(1)} min je Spieltag, ${(r.min / MIN_AM_TAG).toFixed(0)} echte Tage zu ${MIN_AM_TAG} min, Geschichten ${r.folgen}/${r.alle}, Talwochen ${r.wochen}/8, Stand ${Math.round(r.groesse / 1024)} KB`);
  if (FREI) console.log(`  Freie Ritte: ${r.frei} zu je ${r.weg} Einheiten, ${Math.round(r.rittMin)} min, Stücke ${r.freiFund} von ${r.funde} (${r.talStuecke} von 20 im Tal), Hufeisen ${r.hufeisen} für ${r.hufeisen * 5} Taler, ${r.saetze} volle Sätze | am Ende ${r.taler} Taler, ${r.gold} Goldhufeisen`);
  if (zeig) console.log(r.log.join('\n'));
  const tage = Array(56).fill(0), arten = Array.from({ length: 8 }, () => ({})); for (const [k, [, sek]] of Object.entries(r.neu)) { const t = Math.floor(sek / 60 / MIN_AM_TAG); if (t < 56) { tage[t]++; const a = arten[Math.floor(t / 7)], n = k.split(':')[0]; a[n] = (a[n] || 0) + 1; } }
  console.log('  Neues je echter Woche:', arten.map((a, i) => tage.slice(i * 7, i * 7 + 7).reduce((x, y) => x + y, 0)).join(' '), '| Tage ohne Neues:', tage.filter(x => !x).length); if (zeig) arten.forEach((a, i) => console.log('  Woche', i + 1, JSON.stringify(a)));
  if (!zeig) { assert.equal(r.wochen, 8, 'Talwochen'); assert(arten.every(a => (a.geschichte || 0) > 0), 'Woche ohne neue Geschichte'); }
  if (!zeig) assert(r.stufe === 9, 'Geschichte nicht geschafft');
  if (!zeig && MIN_AM_TAG === 20) { assert(r.laden && r.altOk, 'Laden'); assert.equal(r.muell, null); assert(r.min / MIN_AM_TAG >= 56, 'weniger als acht Wochen'); assert(tage.every(x => x > 0), 'Tag ohne neuen Inhalt'); }
}
