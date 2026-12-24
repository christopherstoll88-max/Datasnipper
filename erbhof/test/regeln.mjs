// Prüft die Befehle: gleicher Stand gibt gleiches Ergebnis, Schummeln wird abgelehnt, Handel und Post stimmen.
import assert from 'node:assert'; import { raum } from './bot.mjs';
const R = raum({ assert });
console.log(R(`(()=>{
  // Wiederholung: aufgezeichnete Befehle ergeben auf einem zweiten Rechner denselben Stand
  const a=neuesSpiel('Test','#5a3a22','#eebf9b');a.saat=42;const p=spieler(a,.7,{protokoll:true});const start=JSON.stringify(neuesSpiel('Test','#5a3a22','#eebf9b'));while(a.tag<150)p.tag();
  const b=JSON.parse(start);b.saat=42;for(const x of JSON.parse(JSON.stringify(p.protokoll)))fuehreAus(b,x);assert.equal(standSumme(a),standSumme(b));
  // Zeit in Stücken ist gleich Zeit am Stück
  const c=JSON.parse(JSON.stringify(a)),d=JSON.parse(JSON.stringify(a));fuehreAus(c,['zeit',300]);for(let i=0;i<30;i++)fuehreAus(d,['zeit',10]);assert.equal(standSumme(c),standSumme(d));
  // Unsinn und Schummeln
  const vorher=()=>{const z=JSON.parse(JSON.stringify(a));return z},nein=(...x)=>{const z=vorher(),t=z.taler,g=z.gold,r=fuehreAus(z,x);assert(r.f||z.taler<=t&&z.gold<=g,'angenommen: '+JSON.stringify(x));};
  nein('constructor');nein('__proto__');nein('toString');nein('tu','ausritt',a.pferde[0].id,99,'camargue');nein('tu','reise',a.pferde[0].id,1,'dorf');nein('tu','kunst',a.pferde[0].id,1,'zaubern');nein('tuer');nein('talziel',5);nein('setz','teich',-3,2);nein('setz','constructor',1,1);nein('moebel_kauf','halle','thron2','barock');nein('farbe','jacke','red;}');nein('tauf',a.pferde[0].id,'<b>x</b>!');nein('tauf',a.pferde[0].id,'Hitler');nein('hut','krone2');nein('szene','k8_0');nein('brief',{id:'x',art:'erloes',von:'a',wert:9999,angebot:'h999'});nein('zurueck','h1');nein('projekt','toString');nein('verein','Unfug');nein('zeit',NaN);nein('zeit',-5);
  {const z=vorher();fuehreAus(z,['zeit',1e9]);assert(z.tag===a.tag&&z.min<=1320)}
  // Handel: ein Pferd wechselt den Hof, das Geld auch
  const v=vorher(),k=vorher(),pf=v.pferde.find(q=>!verkaufHindernis(v,q));let r=fuehreAus(v,['anbieten',pf.id,1e9]);assert(!r.f,r.f);const an=v.angebote[0];assert(an.preis<=preisRahmen(pf)[1]+5);k.taler=99999;k.pferde=k.pferde.slice(0,3);k.traechtig=[];r=fuehreAus(k,['kaufe',{id:'n:'+an.id,hof:'n',von:'Nora',preis:an.preis,pferd:an.pferd}]);assert(!r.f,r.f);assert.equal(Math.round(99999-k.taler),an.preis);
  const t=v.taler;r=fuehreAus(v,['brief',{id:'q1',art:'erloes',von:'Kai',wert:0,angebot:an.id}]);assert(!r.f&&v.angebote.length===0&&Math.round(v.taler-t)===an.preis);r=fuehreAus(v,['brief',{id:'q1',art:'erloes',von:'Kai',wert:0,angebot:an.id}]);assert(r.f);
  // gefälschtes Pferd wird begrenzt
  const f=pferdSauber({...pf,name:'<img src=x>',fell:'url(x)',wert:{tempo:9999},anlage:{tempo:1e9,springen:NaN},groesse:50,kunst:{levade:900}});assert(!/[<>]/.test(f.name)&&f.fell==='#a9562b'&&f.wert.tempo<=99&&f.anlage.springen===20&&f.groesse<=1.2);
  // Hofkarte: nur Bekanntes, Fremdes wird geprüft
  const ka=karte(a,'u1'),ks=karteSauber(JSON.parse(JSON.stringify(ka)));assert(ks&&ks.pferde.length===Math.min(6,a.pferde.length)&&!('taler' in ks));assert.equal(karteSauber({name:'x'}),null);assert.equal(karteSauber(null),null);assert.equal(karteSauber({...ka,name:'fick dich'}).name,'Nachbarhof');
  // Grüße: einmal je Hof und Spieltag, höchstens acht
  const g=vorher();for(let i=0;i<8;i++)assert(!fuehreAus(g,['gruss','u'+i,'karte']).f);assert(fuehreAus(g,['gruss','u1','karte']).f&&fuehreAus(g,['gruss','u99','karte']).f);
  return 'Regeln: '+p.protokoll.length+' Befehle deterministisch, Schummeln abgelehnt, Handel, Post und Karten geprüft. Karte '+JSON.stringify(ka).length+' Bytes';
})()`));
