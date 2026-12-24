// läuft in der Seite: eigene Welt, eigene Kamera
window.NAH=(o)=>{const s=JSON.parse(o.stand);s.min=o.min;s.wetter=o.wetter||'sonne';if(o.jz!=null){s.tag+=((o.jz-jahreszeit(s)+4)%4)*28;for(let i=0;i<120&&jahreszeit(s)!==o.jz;i++)s.tag++}
 const w=window.__w||(window.__w=new HofWelt());buehne.guete=o.guete||'hoch';buehne.groesse(o.w,o.h);w.baue(s);
 const pf=s.pferde;(o.pferde||[]).forEach((q,i)=>w.kam.d=o.d,0);w.kam={x:o.x,z:o.z,d:o.d,yaw:o.yaw,nei:o.nei||0};
 w.kamera(0);for(let n=0;n<2;n++){ (o.pferde||[]).forEach((q,i)=>{const p=pf[(q.i??i)%pf.length];const f=w.pferdStelle(p.id+(i<pf.length?'':'_'+i),pferdBild(p),q.x,q.z,q.b,{gang:q.g||'steht',phase:q.p||0,seit:0},o.t||3,0,!!q.r);if(q.r){const m=new MenschFigur({...ichBild(s,true),hose:'#efe8d8'},2);m.scale.setScalar(1/PFERD_MASS/(f.bild.groesse||1));m.position.y=-.9;m.pose('reitet',0,0);f.sitz.clear();f.sitz.add(m)}});
 (o.leute||[]).forEach((q,i)=>w.menschStelle({id:i?'n'+i:'ich',bild:q.bild||ichBild(s),x:q.x,z:q.z,blick:q.b,haltung:q.h||'steht',phase:q.p||0},o.t||3));w.raeumeAuf()}
 WETTERWERT.uZeit.value=o.t||3;w.kamera(0);if(o.cam){w.cam.position.set(...o.cam.von);w.cam.lookAt(...o.cam.auf);w.cam.fov=o.cam.fov||40}
 window.alles=1;buehne.takt=0;WETTERWERT.uZeit.value=o.t||3;for(let n=0;n<(o.mal||1);n++){buehne.takt=0;w.zeichne(s.min,jahreszeit(s),s.wetter)}window.alles=0;if(o.nach)o.nach(w);const i=buehne.r.info;return {bild:buehne.canvas.toDataURL('image/jpeg',.92),ruf:i.render.calls,dreiecke:i.render.triangles,geo:i.memory.geometries,tex:i.memory.textures}};
