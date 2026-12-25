// Prüft Roadmap Schritt 5, Leute: Tagesablauf der zehn Dorffiguren, Sätze, Gefallen und Herzen, eigene Figur.
import assert from 'node:assert'; import { raum } from './bot.mjs';
const R = raum({ assert });
for (const [name, code] of Object.entries({
  Tagesablauf: `(()=>{
    // Wo jemand hingehört: Arbeit an einem Werktag, je Tageszeit eine Auswahl sinnvoller Orte
    const soll={nachbarin:['laden','gasthaus','laden stand3','gasthaus bank2 laden kirche'],hinrichs:['trecker schmiede','gasthaus','trecker schmiede','gasthaus'],tamm:['bahnhof','gasthaus','bahnsteig bahnhof','gasthaus kirche'],okafor:['schule','schule schulhof','schule laden stand1','schule kirche'],jonas:['schule','schule brunnen','dorfstrasse bahnhof schmiede schmiedetuer','bank5 bahnhof'],jule:['schule','schule anbinde1','anbinde1 schmiede hof','dorfstrasse schmiede'],knut:['schmiede','gasthaus','schmiede','gasthaus schmiedetuer schmiede'],aydin:['anbinde2 schmiede','bank4 bahnhof','unterwegs laden','bahnhof'],mira:['training','stand2 laden','training saeule bahnhof','gasthoftuer bahnhof gasthaus'],helene:['kirche','stand3 kirche','schule','kirchhof kirche schloss']};
    const WE=['sonne','wolken','regen','gewitter','schnee','nebel'],ZEIT=[570,745,930,1140],DRAUSSEN=new Set(Object.keys(DORFPLAETZE));
    assert.deepEqual([...DORFLEUTE].sort(),Object.keys(MENSCHEN).sort());let n=0,wege=0;const orte={};
    for(const id of DORFLEUTE)for(let w=0;w<5;w++)for(const wet of WE)ZEIT.forEach((m,i)=>{const l=dorfOrt(id,m,15+w,1,wet),o=l.ort;assert(soll[id][i].split(' ').includes(o),id+' '+m+' '+wet+' Tag '+w+': '+o)});
    for(let tag=1;tag<=14;tag++)for(const wet of WE)for(let m=360;m<=1319;m++){const da=new Map;for(const id of DORFLEUTE){const l=dorfOrt(id,m,tag,(tag>>2)%4,wet),wo=id+' Tag '+tag+' '+m+' '+wet;n++;
      assert(['platz','stube','weg','daheim'].includes(l.art),wo);assert(l.haltung,wo);
      if(l.art==='stube'){assert(l.ort in STUBEN_NAME,wo);assert(/^p[1-4]$/.test(l.platz),wo)}else if(l.art==='platz')assert(DRAUSSEN.has(l.ort),wo);else if(l.art==='daheim')assert(l.ort in DAHEIM,wo+l.ort);
      if(l.art==='weg'){wege++;assert(l.t>=0&&l.t<1&&l.von!==l.nach,wo);for(const o of [l.von,l.nach]){const q=o.split(':')[0];assert(q in STUBEN_NAME||DRAUSSEN.has(q)||q in DAHEIM,wo+o)}}
      else if(l.art!=='daheim'){const k=l.ort+(l.platz||'');assert(!da.has(k),wo+' steht auf '+da.get(k)+': '+k);da.set(k,id);(orte[id]=orte[id]||new Set).add(l.ort);if(nassDraussen(wet))assert(l.art==='stube'||l.ort==='kirchhof',wo+' steht im Regen: '+l.ort)}
      if(l.art!=='daheim'){assert(l.satz.length>1,wo+' sagt nichts');for(const x of l.satz)assert(!/[{}–—<>]|undefined/.test(x),x)}}}
    // Nachts daheim, Sonntag anders als Montag, Bruchteile von Minuten laufen glatt, gleich auf jedem Gerät
    for(const id of DORFLEUTE){for(let t=1;t<8;t++){assert.equal(dorfOrt(id,1318,t,0,'sonne').art,'daheim',id);assert.equal(dorfOrt(id,360,t,0,'sonne').art,'daheim',id)}const tag=t=>ZEIT.map(m=>dorfOrt(id,m,t,0,'sonne').ort).join();assert(tag(1)!==tag(7),id+' macht sonntags dasselbe');assert(new Set(ZEIT.map(m=>dorfOrt(id,m,1,0,'sonne').ort)).size>=2,id);
      for(const z of tagesplan(id,1)){const a=dorfOrt(id,z[0]+3,1,0,'sonne'),b=dorfOrt(id,z[0]+3.5,1,0,'sonne');if(a.art==='weg')assert(Math.abs(b.t-a.t-.5/WEGZEIT)<1e-9)}for(let i=1,l=tagesplan(id,3);i<l.length;i++)assert(l[i][0]>=l[i-1][0]+WEGZEIT*2,id+' hetzt '+l[i]);for(const t of [1,3,5,6,7])tagesplan(id,t).forEach((z,i,l)=>i&&assert(z[0]>=l[i-1][0]+WEGZEIT*2,id+' Tag '+t+' '+z))}
    // Zu jeder Stunde des Tages ist im Dorf jemand zu treffen, und jeder Ort mit Dach hat seinen Menschen
    for(let t=1;t<8;t++)for(let m=t===7?600:480;m<1200;m+=30)assert(DORFLEUTE.filter(id=>['platz','stube','weg'].includes(dorfOrt(id,m,t,0,'sonne').art)).length>=5,'Tag '+t+' '+m+' leer');
    const p1={schule:'okafor',schmiede:'knut',bahnhof:'tamm',laden:'nachbarin',kirche:'helene',gasthaus:'nachbarin'};for(const o in p1)assert(DORFLEUTE.some(id=>id===p1[o]&&[...Array(960).keys()].some(m=>{const l=dorfOrt(id,360+m,1,0,'sonne');return l.ort===o&&l.platz==='p1'})),o);
    const s=neuesSpiel('Test','#5a3a22','#eebf9b');assert.equal(hofImDorf(s,1040),null);s.personal=[{id:'k9',name:'Ole',art:'singt'}];assert.equal(hofImDorf(s,1040).name,'Ole');assert.equal(hofImDorf(s,700),null);
    return n+' Lagen geprüft, '+wege+' davon unterwegs, keine zwei auf einem Platz; Orte je Figur: '+DORFLEUTE.map(id=>orte[id].size).join(' ')})()`,
})) console.log(name + ':', R(code));
