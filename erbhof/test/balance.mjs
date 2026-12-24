// Spielt alle vier Phasen mit einem einfachen Vorgehen durch und prüft, dass sie ohne Shop zu schaffen sind.
import fs from 'node:fs'; import vm from 'node:vm'; import assert from 'node:assert';
const lies = f => fs.readFileSync(new URL('../build/' + f, import.meta.url), 'utf8'), code = lies('1-model.js') + '\n' + lies('1b-ausbau.js');
const lauf = (saat, guete) => vm.runInContext(code + `;(()=>{
  let r=saat;zufall=()=>{r=(r*16807)%2147483647;return r/2147483647};
  const s=neuesSpiel('Test','#5a3a22','#e8b896'),tu=(h,i,j)=>hindernis(s,h,i,j)?false:(handle(s,h,i,guete,j),tutorialWeiter(s),true);
  const log=[],auf={};for(const k of TUTORIAL)if(!tu(k.k,k.wo))throw Error('Tutorial hängt bei '+k.k);
  const bau=(a,rest=80)=>{if(bauHindernis(s,a)||s.taler<BAUTEN[a].preis+rest)return;const i=BAUTEN[a];for(let y=0;y<WEG_Y;y++)for(let x=0;x<breite(s);x++)if(!baue(s,a,x,y))return;throw Error('Kein Platz für '+a)};
  while(s.tag<260&&s.stufe<5){
    for(let z;z=naechsteSzene(s);)s.gesehen.push(z.id);
    const heu=()=>{while(s.heu<Math.min(8,heuMax(s)-5)&&s.taler>=60){geld(s,-30);s.heu+=5}};
    if(s.stufe===1){heu();for(const p of s.pferde){if(p.bed.futter<55)tu('futter',p.id);if(p.bed.wasser<50)tu('wasser',p.id)}}else{heu();if(s.pferde.some(p=>p.bed.futter<55||p.bed.wasser<45))tu('runde','')}
    tu('misten','b1');tu('einstell','');for(const b of s.bauten)if(b.art==='koppel'&&!b.ok)tu('zaun',b.id);
    const st=s.bauten.find(b=>b.id==='b1');if(!st.ok)stallReparieren(s,st);else for(const a of ['wasser','mist','sattel','blumen','bank','heuboden'])if(!s.bauten.some(b=>b.art===a))bau(a);
    if(s.stufe===1&&!bauHindernis(s,'halle'))bau('halle',0);
    if(s.stufe>1){
      const nimm=(a,m)=>{const k=s.bewerber.find(k=>k.rolle===a);if(k&&kraft(s,a).length<m&&s.taler>250)stelleEin(s,k.id)};
      nimm('pflege',s.stufe>2?2:1);nimm('lehrer',1);if(s.stufe>2){nimm('bereiter',1);nimm('arzt',1);nimm('landwirt',1)}if(s.stufe>3)for(const a of ['verwalter','koch','planer','gaertner'])nimm(a,1);
      for(const [f,a] of [[2,'estall'],[2,'platz'],[2,'paddock'],[2,'stueb'],[2,'parkplatz'],[2,'gutshaus'],[3,'zucht'],[3,'hengst'],[3,'laden'],[3,'koppel'],[3,'tplatz'],[4,'reitbahn'],[4,'marstall'],[4,'park'],[4,'remise']])if(s.stufe>=f&&(a==='koppel'?zahlBau(s,a)<2:!s.bauten.some(b=>b.art===a)))bau(a,250);
      if(s.pferde.length<Math.min(boxen(s)-(s.stufe>2?1:0),s.stufe*2)){const m=s.markt.filter(p=>marktPreis(p)<s.taler-300).sort((a,b)=>pferdGene(b).m-pferdGene(a).m)[0];if(m)kaufPferd(s,m.id)}
      for(const p of s.pferde){if(istFohlen(p)&&!linie(p)&&s.pferde.length>5&&!verkaufHindernis(s,p)){geld(s,verkaufsPreis(p));s.pferde=s.pferde.filter(q=>q!==p)}else if(p.art==='Stute'&&pferdGene(p).m){const v=deckhengste(s).find(v=>v.name==='Mondsänger');if(v&&!deckHindernis(s,p,v))decken(s,p.id,v.name)}}
      if(s.stufe===3&&!s.projekte.includes('allee')&&s.taler>ALLEE_PREIS+200&&(s.stat.linie||0)>0){geld(s,-ALLEE_PREIS);s.projekte.push('allee')}
      if(s.stufe===4)for(const x of SCHLOSSRAEUME)if(s.taler>RAEUME[x].preis+400&&!s.raeume.some(r=>r.stand===1))restauriere(s,x);
      for(const x of s.raeume)if(x.stand===2&&x.moebel.length<6&&s.taler>1200)for(const a of ['sofa','tisch','bild','leuchter','teppich','kamin']){geld(s,-MOEBEL[a].preis);x.moebel.push({art:a,stil:x.stil,x:1,y:1})}
      if(wochentag(s)===5)for(let i=0;i<2;i++){let best=null;for(const e of ['schloss','land','kreis','dorf'])for(const d of ['springen','dressur'])for(const p of s.pferde)if(!turnierHindernis(s,p.id,e+'-'+d)){const w=10*(eignung(p,d)/200+(p.bed.laune+p.bindung)/1000+.3*guete)-EBENEN[e].staerke;if(w>.2&&(!best||w*0+EBENEN[e].preis+w>best[0]))best=[EBENEN[e].preis+w,p.id,e+'-'+d]}if(best)tu('turnier',best[1],best[2])}
      for(const f of ['schlossturnier','eigen','schlossfest','hochzeit','schaubild','saison','kutschfahrt'])if(s.min<800&&tu('fest',f))break;
    }
    if(!kraft(s,'pflege').length)for(const p of s.pferde)if(p.bed.sauber<60)tu('putzen',p.id);
    if(s.stufe===1){for(const p of s.pferde)if(p.ort==='stall')tu('fuehren',p.id)}else if(!s.pferde.some(p=>p.ort==='koppel'))tu('raus','');
    for(const p of s.pferde){if(p.wert.gehorsam<45)tu('boden',p.id);else if(p.bed.bewegung<70&&s.min<900)tu('ausritt',p.id)}
    for(const b of s.bauten)if(b.art==='wiese')tu('maehen',b.id);for(const a of [...s.auftraege])if(a.art!=='heu'||s.heu>8)tu('auftrag',a.id);
    if(s.min<840)vergeht(s,840-s.min);if(!kraft(s,'lehrer').length)for(const g of [...s.gaeste])for(const p of [...s.pferde].sort((a,b)=>b.bed.laune-a.bed.laune))if(tu('stunde',g.id,p.id))break;
    if(!kraft(s,'arzt').length&&s.pferde.some(p=>p.hufe<30)&&s.taler>=SCHMIED){geld(s,-SCHMIED);s.bestellt.push('schmied')}
    if(s.min<1081)vergeht(s,1081-s.min);if(!kraft(s,'pflege').length)for(const p of s.pferde)if(p.ort==='koppel')tu('fuehren',p.id);
    if(s.tag%6===0)log.push([s.tag,'S'+s.stufe,Math.round(s.taler),'A'+Math.round(s.ansehen),'P'+s.pferde.length,'E'+s.einsteller.length,Math.round(Math.min(...s.pferde.map(zufrieden))),s.stufe>1?ziele2(s).filter(z=>!z.ok).map(z=>z.k).join('+'):''].join('/'));
    const b=schlafen(s);if(b.stufe)auf[b.stufe]=s.tag;
    if(![s.taler,s.ansehen,s.heu].every(Number.isFinite)||s.taler<0)throw Error('Kaputter Stand an Tag '+s.tag);
  }
  const {personal,bewerber,einsteller,schleifen,traechtig,raeume,zuchtbuch,projekte,aufgaben,punkte,starts,feste,ergebnis,meldung,decke,...alt}=neuesSpiel('Alt','#5a3a22','#e8b896');
  return {auf,log,laden:JSON.stringify(ladeStand(JSON.stringify(s)))===JSON.stringify(s),muell:ladeStand('{"v":1}'),altOk:!!ladeStand(JSON.stringify(alt))?.personal};
  })()`, vm.createContext({ Math, console, saat, guete }));
for (const g of [0.4, 0.6, 0.9]) {
  const t = [1, 2, 3, 4, 5, 6].map(x => lauf(x * 7919, g));
  console.log('Güte', g, 'Tag je Stufe', t.map(x => Object.values(x.auf).join('/')).join('  '));
  if (process.argv[2]) console.log(t[0].log.join('\n'));
  if (!process.argv[2]) for (const x of t) { assert(x.auf[5] < 200); assert(x.laden && x.altOk); assert.equal(x.muell, null); }
}
