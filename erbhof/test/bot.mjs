// Ein einfacher Spieler, der ausschließlich Befehle benutzt. Dient für Balance-, Inhalts- und Servertests.
import fs from 'node:fs'; import vm from 'node:vm';
const lies = f => fs.readFileSync(new URL('../build/' + f, import.meta.url), 'utf8');
export const regeln = fs.readdirSync(new URL('../src/', import.meta.url)).filter(f => /^1.*\.ts$/.test(f)).sort().map(f => lies(f.replace('.ts', '.js'))).join('\n').replace(/"use strict";\n/g, '');
/** Zeitbedarf in echten Sekunden. Minispiele nach ihrer Streckenlänge, Lesen mit 15 Zeichen je Sekunde, ein Tipp mit Weg und Balken 5 s. */
const bot = `
const SEK={ausritt:23,putzen:10,boden:9,turnier:24,fest:14,kunst:12,reise:26,freiarbeit:15},LESEN=15;
function spieler(s,guete,o={}){
  const nat={sek:0,neu:{},tagSek:[],befehle:0},merk=(art,id)=>{const k=art+':'+id;if(!nat.neu[k])nat.neu[k]=[s.tag,nat.sek]},protokoll=[];
  const b=(...a)=>{const r=fuehreAus(s,a);nat.befehle++;if(o.protokoll)protokoll.push(a);if(!r.f&&a[0]!=='zeit')nat.sek+=a[0]==='tu'?(SEK[a[1]]||5):a[0]==='schlaf'?8:4;if(s.taler<0||![s.taler,s.ansehen,s.heu,s.gold].every(Number.isFinite))throw Error('Kaputter Stand nach '+JSON.stringify(a)+' an Tag '+s.tag);return r};
  const tu=(h,i,j)=>{if(hindernis(s,h,i,j||''))return false;const r=b('tu',h,i,guete,j||'');if(!r.f)merk('handlung',h+(h==='turnier'?j:h==='kunst'||h==='reise'||h==='fest'?(j||i):''));lesen();return !r.f};
  // Neuheiten: Wer vorbeikommt, wird angehört. Was nur gezeigt wird, schaut sich der Spieler gleich an.
  const lerne=()=>{for(let q,n=0;(q=naechsteNeuheit(s))&&n++<5;){nat.sek+=(q.text.length+q.so.map(x=>x[1]).join('').length)/LESEN;o.vorNeu?.(q.id,JSON.stringify(s));const r=b('neues',q.id);if(r.f)throw Error('Neuheit '+q.id+': '+r.f);merk('neuheit',q.id);(nat.lern||=[]).push([q.id,s.tag,s.min]);if(q.sieh)b('gelernt',q.id)}};
  const lesen=()=>{lerne();for(let z,n=0;(z=naechsteSzene(s))&&n++<9;){nat.sek+=z.text.length/LESEN;merk('szene',z.id);b('szene',z.id)}for(const f of [...s.folgen])if(f.neu){const t=folge(f.id).teile[f.teil];nat.sek+=t.text.length/LESEN;merk('geschichte',f.id+f.teil);b('folge',f.id,Math.floor(guete*10)%2)}if(s.ereignis){const e=ereignis(s.ereignis);nat.sek+=e[2].length/LESEN;merk('ereignis',e[0]);b('ereignis',s.tag%2)}
    for(const f of [...s.folgen])if(!f.neu){const x=folgeStand(s,f);if(x[3]&&x[0]>=x[1]&&(!folge(f.id).teile[f.teil].ziel.startsWith('gib_taler')||s.taler>x[1]+200))b('folge_gib',f.id)}while(tuerFrei(s)){merk('tuer',s.kalender);b('tuer')}};
  const bau=(a,rest=80)=>{if(bauHindernis(s,a)||s.taler<BAUTEN[a].preis+rest)return;const i=BAUTEN[a];for(let y=0;y<WEG_Y;y++)for(let x=0;x<breite(s);x++)if(passt(s,x,y,i.w,i.h)){if(!b('setz',a,x,y).f)merk('bau',a);return}};
  const warte=m=>{const n=Math.ceil((m-s.min)/TICK);if(n>0){for(let i=n;i>0;i-=100){b('zeit',Math.min(i,100));lerne()}nat.sek+=n/4}};
  const will=()=>{const z=new Set();for(const f of s.folgen)if(!f.neu){const q=folge(f.id).teile[f.teil].ziel;if(q)z.add(q)}for(const a of s.aufgaben)z.add(a.k+':1');return [...z].map(x=>x.split(':'))};
  // Freier Ritt: erst zu den Fundstücken, die das Pferd erreicht, dann von Hufeisen zu Hufeisen, bis es Zeit für den Heimweg ist
  const TOR=[6.65,13.85],frei=()=>{const p=s.pferde.filter(p=>!rittHindernis(s,p.id)).sort((a,c)=>c.wert.springen-a.wert.springen)[0];if(!p||b('aufsitzen',p.id).f)return false;merk('handlung','frei');
    let ort=TOR,weg=0;const geh=o=>{const d=Math.hypot(o[0]-ort[0],o[1]-ort[1])*1.25,t=d/(3+2*guete);weg+=d;ort=o;nat.sek+=t;nat.ritt=(nat.ritt||0)+t;b('zeit',Math.max(1,Math.round(t/4)))};
    const u=umschlagOrt(s);if(u){geh([u.x,u.z]);const r=b('ort',u.id);if(r.f)throw Error('Ort: '+r.f)}if(o.wesen!==false&&!weiss(p,'gelaende')){const g=REVIERE[s.tag%4];geh({dorf:DORF_ORT,wald:[-48,-24],fluss:[8,-11],ruine:[31,47]}[g]);const r=b('gebiet',g);if(r.f)throw Error('Gebiet: '+r.f)}
    for(const f of fundeHeute(s)){const h=huerdeVor(f.revier,f.nr),o=FUNDORTE[f.revier][f.nr];if(h&&!kann(p,h)||(s.heute.stueck||0)>=2)continue;geh([o.x,o.z]);const r=b('fund',f.revier,f.nr);if(r.f)throw Error('Fund: '+r.f);nat.freiFund=(nat.freiFund||0)+1}
    const soll=s.tag%3===0?9999:300+300*guete;for(let l;weg<soll&&(l=hufeisenHeute(s)).length;){const n=l.sort((i,k)=>Math.hypot(HUFEISEN_ORTE[i][0]-ort[0],HUFEISEN_ORTE[i][1]-ort[1])-Math.hypot(HUFEISEN_ORTE[k][0]-ort[0],HUFEISEN_ORTE[k][1]-ort[1]))[0];geh(HUFEISEN_ORTE[n]);const r=b('hufeisen',n);if(r.f)throw Error('Hufeisen: '+r.f);}
    geh(TOR);const r=b('absitzen',weg,Math.floor(weg/90*guete));if(r.f)throw Error('Absitzen: '+r.f);nat.frei=(nat.frei||0)+1;nat.weg=(nat.weg||0)+weg;lesen();return true};
  // Ein Pferd nach dem anderen kennenlernen: probieren, kraulen, zusehen, Frau Petersen fragen
  const kenne=p=>{const l=()=>weiss(p,'leckerli')?offeneWahl(p,'bah'):offeneWahl(p,'leckerli').filter((x,i,a)=>a.length<3||WAHL.leckerli.indexOf(x)%2===0);while(nochNaschen(s,p)>0&&s.taler>60&&(!weiss(p,'leckerli')||!weiss(p,'bah')))if(b('leckerli',p.id,l()[0]).f)break;while(nochKraulen(s,p)>0&&!weiss(p,'stelle'))if(b('kraulen',p.id,offeneWahl(p,'stelle')[0]).f)break;
    if(!weiss(p,'wetter')){if(!zusehHindernis(s,p))b('zusehen',p.id);if(!frageHindernis(s,p,'wetter'))b('fragen',p.id,'wetter')}else if(!frageHindernis(s,p,'gelaende'))b('fragen',p.id,'gelaende');for(const v in WAHL)if(weiss(p,v))merk('vorliebe',p.id+v)};
  for(const k of TUTORIAL)if(k.k==='absatteln'?b(k.k,k.wo).f:!tu(k.k,k.wo))throw Error('Tutorial hängt bei '+k.k);
  // Was erklärt wurde und im Tagesablauf nicht vorkommt, wird einmal ausprobiert
  const uebe=()=>{const o=s.neues?.offen||{};if('leute' in o){const l=Object.keys(MENSCHEN).find(x=>!ansprechHindernis(s,x));if(l)b('ansprechen',l)}
    if('parcours' in o&&s.min<1000){const p=s.pferde.find(p=>!rittHindernis(s,p.id)),q=wochenParcours(s.woche.n||1);if(p&&!b('aufsitzen',p.id).f){const r=b('parcoursritt','w'+(s.woche.n||1),vorreiterSpur(q,{v:3.6}));b('absitzen',60,0);if(r.f)throw Error('Parcours: '+r.f)}}
    if('kursbau' in o)b('parcoursmerken',0,VORBILDER[0]);if('schmuck' in o)bau('blumen',0);if('schule' in o){const p=s.pferde.find(p=>istFohlen(p)&&!schulHindernis(s,p,0));if(p)b('schule',p.id,0,'sanft',guete)}};
  const tag=()=>{
    const start=nat.sek;lesen();if(o.minAmTag){const w=1+Math.floor(nat.sek/60/o.minAmTag/7);if(w>s.woche.n)b('woche',w);const z=talwocheOffen(s)[0];if(z&&!talwocheLaeuft(s)){b('talwoche',z);lesen()}}const heu=()=>{while(s.heu<Math.min(8,heuMax(s)-5)&&s.taler>=60)if(b('heukauf').f)break};heu();
    if(s.stufe===1){for(const p of s.pferde){if(p.bed.futter<55)tu('futter',p.id);if(p.bed.wasser<50)tu('wasser',p.id)}}else if(s.pferde.some(p=>p.bed.futter<55||p.bed.wasser<45))tu('runde','');
    tu('misten','b1');tu('einstell','');for(const q of s.bauten)if(q.art==='koppel'&&!q.ok)tu('zaun',q.id);
    const st=s.bauten.find(q=>q.id==='b1');if(!st.ok)b('stallrep','b1');else for(const a of ['wasser','mist','sattel','blumen','bank','heuboden'])if(!s.bauten.some(q=>q.art===a))bau(a);
    if(s.stufe===1&&!bauHindernis(s,'halle'))bau('halle',0);
    for(const g in s.gratis)if(s.gratis[g]&&g.startsWith('bau:'))bau(g.slice(4),0);
    if(s.stufe>1){
      const nimm=(a,m)=>{const k=s.bewerber.find(k=>k.rolle===a);if(k&&kraft(s,a).length<m&&s.taler>250&&!b('einstellen',k.id).f)merk('team',a)};
      nimm('pflege',s.stufe>4?3:s.stufe>2?2:1);nimm('lehrer',1);if(s.stufe>2){nimm('meister',1);nimm('bereiter',1);nimm('arzt',1);nimm('landwirt',1)}if(s.stufe>3)for(const a of ['verwalter','koch','planer','gaertner','kutscher'])nimm(a,1);
      for(const [f,a] of [[2,'estall'],[2,'platz'],[2,'paddock'],[2,'stueb'],[2,'parkplatz'],[2,'gutshaus'],[3,'zucht'],[3,'hengst'],[3,'laden'],[3,'koppel'],[3,'tplatz'],[3,'schmiede'],[2,'teich'],[3,'gelaende'],[3,'feld'],[4,'reitbahn'],[4,'marstall'],[4,'park'],[4,'remise'],[4,'wasch'],[2,'baum']])if(s.stufe>=f&&(a==='koppel'?zahlBau(s,a)<2:!s.bauten.some(q=>q.art===a)))bau(a,250);
      if(s.stufe===4)bau('marstall',50);
      if(boxen(s)-s.pferde.length-s.traechtig.length<2&&!s.bauten.some(q=>q.arbeit&&['marstall','zucht','stall'].includes(q.art)))for(const a of ['marstall','stall','zucht'])if(!bauHindernis(s,a)&&s.taler>BAUTEN[a].preis+300){bau(a,300);break}
      if(s.pferde.length<Math.min(boxen(s)-(s.stufe>2?2:0),3+s.stufe*2,14)){const m=s.markt.filter(p=>marktPreis(p)<s.taler-300).sort((a,c)=>pferdGene(c).m-pferdGene(a).m||(s.rassen.includes(a.rasse)?1:0)-(s.rassen.includes(c.rasse)?1:0))[0];if(m&&!b('pferdkauf',m.id).f)merk('rasse',m.rasse)}
      if(s.stufe>=3&&!s.pferde.some(p=>p.art==='Stute'&&pferdGene(p).m&&p.alter<18)){const m=s.markt.find(p=>pferdGene(p).m&&p.art==='Stute');if(m){if(s.pferde.length+s.traechtig.length>=boxen(s)){const p=[...s.pferde].filter(p=>!verkaufHindernis(s,p)).sort((a,c)=>wertung(a)-wertung(c))[0];if(p)b('verkauf',p.id)}b('pferdkauf',m.id)}}
      for(const p of [...s.pferde])if(istFohlen(p)&&!linie(p)&&s.pferde.length>7&&!verkaufHindernis(s,p))b('verkauf',p.id);
      // Fast voll oder pleite: Das schwächste Pferd zieht aus. Zwanzig hungrige Pferde ohne einen Taler hält kein Mensch durch
      if((s.pferde.length>=boxen(s)-1||s.taler<60&&s.heu<10)&&s.pferde.length>6){const p=[...s.pferde].filter(p=>!verkaufHindernis(s,p)&&!(linie(p)&&s.pferde.filter(linie).length<4)).sort((a,c)=>wertung(a)-wertung(c))[0];if(p)b('verkauf',p.id)}
      const bunt=s.stufe>4&&s.tag%3===0;for(const p of s.pferde)if(p.art==='Stute'&&!istFohlen(p)){const hs=deckhengste(s),v=pferdGene(p).m&&!bunt?hs.find(v=>v.gene.m):bunt?hs.find(v=>v.gene.c)||hs[0]:s.tag%5===0?hs[s.tag%hs.length]:null;if(v&&!deckHindernis(s,p,v)){b('decken',p.id,v.name);break}}
      for(const x in PROJEKTE)if(!projektHindernis(s,x)&&s.taler>PROJEKTE[x].preis+(s.stufe===8?9000:1500)){if(!b('projekt',x).f)merk('projekt',x)}
      if(s.stufe===3&&!s.projekte.includes('allee')&&s.taler>ALLEE_PREIS+200&&(s.stat.linie||0)>0)b('allee');
      if(s.stufe>=3)for(const x of Object.keys(RAEUME))if(!raumHindernis(s,x)&&s.taler>RAEUME[x].preis+400&&!s.raeume.some(r=>r.stand===1)){if(!b('restaurieren',x).f)merk('raum',x)}
      for(const x of s.raeume)if(x.stand===2&&x.moebel.length<9&&s.taler>1200)for(const a of ['sofa','tisch','bild','leuchter','teppich','kamin','pflanze','regal','spiegel'])if(s.taler>600&&x.moebel.length<9)b('moebel_kauf',x.id,a,x.stil);
      if(wochentag(s)===5)for(let i=0;i<2;i++){let best=null;const muss=s.stufe===7&&!s.stat.podest_welt?['welt','schloss']:s.stufe===3&&!s.stat.landesmeister?['land','kreis','dorf']:[],hier=muss.find(e=>!ebeneFrei(s,e));for(const e of ['welt','schloss','land','kreis','dorf'])for(const d of ['springen','dressur','gelaende'])for(const p of s.pferde)if(!turnierHindernis(s,p.id,e+'-'+d)){const w=10*(eignung(p,d)/200+(p.bed.laune+p.bindung)/1000+.3*guete)+erfahrung(s,e)-EBENEN[e].staerke;if((w>.2||e===hier&&EBENEN[e].preis)&&(!best||EBENEN[e].preis+w>best[0]))best=[EBENEN[e].preis+w,p.id,e+'-'+d]}if(best)tu('turnier',best[1],best[2]);else if(will().some(z=>z[0]==='turnier')){const p=s.pferde.find(p=>!turnierHindernis(s,p.id,'dorf-springen'));if(p)tu('turnier',p.id,'dorf-springen')}}
      for(const f of ['jubilaeum','schlossturnier','gala','eigen','schlossfest','hochzeit','schaubild','kinderfest','saison','kutschfahrt'])if(s.min<800&&!(f==='jubilaeum'&&s.taler<3200)&&tu('fest',f)){if(f==='saison')merk('saisonfest',saisonFest(s)[0]);break}
      if(s.stufe>=5&&s.min<800&&s.taler>900){const w=will().find(z=>z[0].startsWith('strecke_')&&STRECKEN[z[0].slice(8)].reise),z=Object.keys(STRECKEN).filter(x=>STRECKEN[x].reise&&(fundeVon(s,x).length<5||will().some(z=>z[0]==='reise'||z[0]==='strecke_'+x))).sort((x,y)=>(will().some(z=>z[0]==='strecke_'+y)?1:0)-(will().some(z=>z[0]==='strecke_'+x)?1:0));if(z.length){const x=w?w[0].slice(8):z.find(x=>!s.laender.includes(x))||z[0];for(const p of s.pferde)if(tu('reise',p.id,x))break}}
      let kunstHeute=0;if(s.stufe>=2&&(s.stufe>4||s.tag%4===0||will().some(z=>z[0]==='kunst')))for(const p of [...s.pferde].filter(p=>!istFohlen(p)).sort((a,c)=>c.wert.rittig-a.wert.rittig)){const l=Object.keys(LEKTIONEN).find(l=>(p.kunst?.[l]||0)<100&&!hindernis(s,'kunst',p.id,l));if(l&&s.min<1000){tu('kunst',p.id,l);if(s.stufe<5||kunstHeute++>0)break}}
      if(will().some(z=>z[0]==='kunst'))for(const p of s.pferde){const l=Object.keys(LEKTIONEN).find(l=>!hindernis(s,'kunst',p.id,l));if(l&&s.min<1000){tu('kunst',p.id,l);break}}
    }
    if(!kraft(s,'pflege').length||will().some(z=>z[0]==='putzen'))for(const p of s.pferde)if(p.bed.sauber<(will().some(z=>z[0]==='putzen')?90:60)){tu('putzen',p.id);if(s.stufe>1)break}
    if(s.stufe===1){for(const p of s.pferde)if(p.ort==='stall')tu('fuehren',p.id)}else if(!s.pferde.some(p=>p.ort==='koppel'))tu('raus','');
    let ritte=0;if(o.frei!==false&&s.tag%5<2&&s.min<1000&&frei())ritte++;for(const p of [...s.pferde].sort((a,c)=>c.bindung-a.bindung)){if(p.wert.gehorsam<45||will().some(z=>z[0]==='boden')&&s.min<1000)tu('boden',p.id);if(ritte<3&&p.bed.bewegung<85&&s.min<1000){const w=will().find(z=>z[0].startsWith('strecke_')),off=Object.keys(STRECKEN).filter(x=>!streckeZu(s,x)&&fundeVon(s,x).length<5),x=w&&!streckeZu(s,w[0].slice(8))?w[0].slice(8):off[s.tag%Math.max(1,off.length)]||'dorf';if(tu('ausritt',p.id,x)){ritte++;merk('strecke',x)}}}
    if(o.wesen!==false&&s.tag%2){const p=s.pferde.find(p=>!istFohlen(p)&&!kenntGanz(p));if(p)kenne(p);const q=s.pferde[0];if(s.tag%3===0&&s.min<1000)tu('freiarbeit',q.id)}else if(umschlagAufgabe(s))kenne(s.pferde[0]);if(umschlagAufgabe(s)?.text.includes('Freiarbeit'))tu('freiarbeit',s.pferde[0].id);uebe();for(const z of s.zeug)merk('zeug',z);
    if(!kraft(s,'pflege').length&&s.pferde.some(p=>p.gesattelt))b('absatteln','');
    for(const q of s.bauten)if(q.art==='wiese')tu('maehen',q.id);for(const a of [...s.auftraege])if(a.art!=='heu'||s.heu>8)tu('auftrag',a.id);for(const f of s.funde)merk('fund',f);for(const f of s.blaetter)merk('blatt',f);for(const f of s.laender)merk('land',f);
    // Wer morgens blank war, kauft Heu vom ersten Verdienst des Tages. Sonst hungert die Herde, obwohl Geld hereinkommt.
    heu();if(s.min<842)warte(842);const eigen=!kraft(s,'lehrer').length||will().some(z=>z[0]==='stunde');if(eigen)for(const g of [...s.gaeste].slice(0,3))for(const p of [...s.pferde].sort((a,c)=>c.bed.laune-a.bed.laune))if(tu('stunde',g.id,p.id))break;
    if(!kraft(s,'arzt').length&&s.pferde.some(p=>p.hufe<30))b('bestell','schmied');for(const f of s.zuchtbuch)merk('farbe',f);for(const f of s.muster)merk('muster',f);for(const f of s.erfolge)merk('erfolg',f);for(const f of s.pokale)merk('pokal',f.ebene);for(const k in s.kinder)for(let i=0;i<kindAbzeichen(s,k);i++)merk('abzeichen',k+i);
    for(const p of s.pferde)for(const l in p.kunst||{})if(p.kunst[l]>=100)merk('lektion',l);
    warte(1082);if(!kraft(s,'pflege').length)for(const p of s.pferde)if(p.ort==='koppel')tu('fuehren',p.id);
    const r=b('schlaf');if(r.f)throw Error('Schlaf: '+r.f);nat.tagSek.push(nat.sek-start);if(r.w.stufe)merk('stufe',r.w.stufe);return r.w;
  };
  return {s,nat,tag,b,protokoll};
}`;
export const raum = extra => { const c = vm.createContext({ Math, console, JSON, ...extra }); vm.runInContext(regeln + bot, c); return code => vm.runInContext(code, c); };
