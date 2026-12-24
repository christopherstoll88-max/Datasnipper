// Spielt Phase 1 mit einem einfachen, fleißigen Vorgehen durch und prüft, ob das Ziel ohne Shop erreichbar ist.
import fs from 'node:fs'; import vm from 'node:vm'; import assert from 'node:assert';
const code = fs.readFileSync(new URL('../build/1-model.js', import.meta.url), 'utf8');
const lauf = (saat, guete) => {
  const c = vm.createContext({ Math, console, saat, guete });
  return vm.runInContext(code + `;(()=>{
  let r=saat;zufall=()=>{r=(r*16807)%2147483647;return r/2147483647};
  const s=neuesSpiel('Test','#5a3a22','#e8b896');const tu=(h,i,j)=>hindernis(s,h,i,j)?false:(handle(s,h,i,guete,j),tutorialWeiter(s),true);
  const log=[];let halle=0;
  for(const k of TUTORIAL)if(!tu(k.k,k.wo))throw Error('Tutorial hängt bei '+k.k);
  while(s.tag<60&&!halle){
    const versorg=()=>{for(const p of s.pferde){if(p.bed.futter<55){if(s.heu<1&&s.taler>=30){geld(s,-30);s.heu+=5}tu('futter',p.id)}if(p.bed.wasser<50)tu('wasser',p.id)}};
    versorg();tu('misten','b1');for(const p of s.pferde)if(p.bed.sauber<60)tu('putzen',p.id);
    for(const p of s.pferde)if(p.ort==='stall')tu('fuehren',p.id);
    const st=s.bauten.find(b=>b.id==='b1');if(!st.ok)stallReparieren(s,st);
    if(st.ok)for(const [a,x,y] of [['wasser',8,7],['mist',10,4],['sattel',3,4],['blumen',5,11],['bank',6,11]])if(s.taler>BAUTEN[a].preis+60)baue(s,a,x,y);
    for(const p of s.pferde){if(p.wert.gehorsam<45)tu('boden',p.id);else if(p.bed.bewegung<60)tu('ausritt',p.id)}
    for(const b of s.bauten)if(b.art==='wiese')tu('maehen',b.id);
    for(const a of [...s.auftraege])if(a.art!=='heu'||s.heu>8)tu('auftrag',a.id);
    if(s.min<840)vergeht(s,840-s.min);versorg();
    for(const g of [...s.gaeste])for(const p of [...s.pferde].sort((a,b)=>b.bed.laune-a.bed.laune))if(tu('stunde',g.id,p.id))break;
    if(s.pferde.some(p=>p.hufe<30)&&s.taler>=SCHMIED){geld(s,-SCHMIED);s.bestellt.push('schmied')}
    versorg();for(const p of s.pferde)if(p.ort==='koppel')tu('fuehren',p.id);
    if(!bauHindernis(s,'halle'))baue(s,'halle',0,0);
    log.push([s.tag,Math.round(s.taler),Math.round(s.ansehen),Math.round(Math.min(...s.pferde.map(zufrieden))),Math.round(s.min)].join('/'));
    if(schlafen(s).halle)halle=s.tag;
  }
  const kopie=ladeStand(JSON.stringify(s));
  return {halle,log,laden:!!kopie,muell:ladeStand('{"v":1}')};
  })()`, c);
};
for (const g of [0.3, 0.6, 1]) {
  const t = [1, 2, 3, 4, 5, 6].map(x => lauf(x * 7919, g));
  console.log('Güte', g, 'Halle fertig an Tag', t.map(x => x.halle).join(', '));
  if (g === 0.6) console.log('Tag/Taler/Ansehen/Zufriedenheit/Uhrzeit:', t[0].log.join('  '));
  for (const x of t) { assert(x.halle > 7 && x.halle < 30); assert(x.laden); assert.equal(x.muell, null); }
}
