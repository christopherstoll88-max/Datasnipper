// Spielserver für Erbhof. Braucht nur Node.js ab Version 22.5, keine weiteren Pakete.
//   node server.mjs            Start auf Port 8080, Daten in ./daten/erbhof.db
//   PORT, DATEN, TESTSHOP=1    Einstellungen über Umgebungsvariablen
// Jeder Befehl eines Spielers läuft hier noch einmal durch dieselben Regeln wie im Browser. Es zählt das Ergebnis des Servers.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { randomBytes, scrypt, timingSafeEqual, createHash } from 'node:crypto'; import { promisify } from 'node:util'; import { gzipSync } from 'node:zlib'; import { DatabaseSync } from 'node:sqlite';
import { neuesSpiel, ladeStand, fuehreAus, standSumme, entpacke, mindestZeit, karte, karteSauber, talBild, talErreicht, nameOk, GRUSS, TUT_ENDE, wocheVon, RittUhr, lageSauber, inSicht, wegOk, pferdAussehen, parcoursSauber, parcoursFehler, parcoursSchwer, parcoursGleich, istPatin, patenAngebot, patenbriefAus } from './regeln.mjs';

const hier = path.dirname(fileURLToPath(import.meta.url)), PORT = +(process.env.PORT || 8080), DATEN = process.env.DATEN || path.join(hier, 'daten'), TESTSHOP = process.env.TESTSHOP === '1', VERTRAUE_PROXY = process.env.PROXY === '1', PRUEFTEMPO = +(process.env.PRUEFTEMPO || 1); // größer als 1 nur für automatische Tests
fs.mkdirSync(DATEN, { recursive: true }); const db = new DatabaseSync(path.join(DATEN, 'erbhof.db'));
db.exec(`PRAGMA journal_mode=WAL; PRAGMA synchronous=NORMAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=3000;
CREATE TABLE IF NOT EXISTS konto(id TEXT PRIMARY KEY, name TEXT NOT NULL, klein TEXT NOT NULL UNIQUE, salz BLOB NOT NULL, pw BLOB NOT NULL, notfall BLOB NOT NULL, erstellt INTEGER NOT NULL, gesperrt INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS sitzung(marke BLOB PRIMARY KEY, konto TEXT NOT NULL REFERENCES konto(id) ON DELETE CASCADE, zuletzt INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS stand(konto TEXT PRIMARY KEY REFERENCES konto(id) ON DELETE CASCADE, nr INTEGER NOT NULL, stand TEXT NOT NULL, karte TEXT, geaendert INTEGER NOT NULL, lauf TEXT, guthaben REAL NOT NULL, uhr INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS archiv(konto TEXT NOT NULL REFERENCES konto(id) ON DELETE CASCADE, zeit INTEGER NOT NULL, stand TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS post(id TEXT PRIMARY KEY, an TEXT NOT NULL REFERENCES konto(id) ON DELETE CASCADE, von TEXT NOT NULL, art TEXT NOT NULL, wert INTEGER NOT NULL, angebot TEXT, zeit INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS post_an ON post(an);
CREATE TABLE IF NOT EXISTS kauf(id TEXT PRIMARY KEY, kaeufer TEXT NOT NULL, preis INTEGER NOT NULL, zeit INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS angabe(name TEXT PRIMARY KEY, wert TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS meldung(id INTEGER PRIMARY KEY, von TEXT NOT NULL, hof TEXT NOT NULL, grund TEXT NOT NULL, zeit INTEGER NOT NULL, erledigt INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS parcours(id TEXT PRIMARY KEY, konto TEXT NOT NULL REFERENCES konto(id) ON DELETE CASCADE, daten TEXT NOT NULL, schwer INTEGER NOT NULL, zeit INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS lauf(parcours TEXT NOT NULL, konto TEXT NOT NULL REFERENCES konto(id) ON DELETE CASCADE, summe REAL NOT NULL, sek REAL NOT NULL, fehler INTEGER NOT NULL, spur TEXT NOT NULL, pferd TEXT NOT NULL, wann INTEGER NOT NULL, PRIMARY KEY(parcours, konto));
CREATE INDEX IF NOT EXISTS lauf_rang ON lauf(parcours, summe);
CREATE TABLE IF NOT EXISTS stempel(parcours TEXT NOT NULL, konto TEXT NOT NULL REFERENCES konto(id) ON DELETE CASCADE, art INTEGER NOT NULL, PRIMARY KEY(parcours, konto));`);
const Q = Object.fromEntries(Object.entries({
  kontoName: 'SELECT * FROM konto WHERE klein=?', kontoId: 'SELECT * FROM konto WHERE id=?', kontoNeu: 'INSERT INTO konto(id,name,klein,salz,pw,notfall,erstellt) VALUES(?,?,?,?,?,?,?)', kontoPw: 'UPDATE konto SET salz=?,pw=?,notfall=? WHERE id=?', kontoWeg: 'DELETE FROM konto WHERE id=?',
  sitzung: 'SELECT s.konto,s.zuletzt,k.gesperrt FROM sitzung s JOIN konto k ON k.id=s.konto WHERE s.marke=?', sitzungNeu: 'INSERT INTO sitzung VALUES(?,?,?)', sitzungZeit: 'UPDATE sitzung SET zuletzt=? WHERE marke=?', sitzungWeg: 'DELETE FROM sitzung WHERE marke=?', sitzungenWeg: 'DELETE FROM sitzung WHERE konto=?', sitzungAlt: 'DELETE FROM sitzung WHERE zuletzt<?',
  stand: 'SELECT * FROM stand WHERE konto=?', standSetz: 'INSERT INTO stand(konto,nr,stand,karte,geaendert,lauf,guthaben,uhr) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(konto) DO UPDATE SET nr=excluded.nr,stand=excluded.stand,karte=excluded.karte,geaendert=excluded.geaendert,lauf=excluded.lauf,guthaben=excluded.guthaben,uhr=excluded.uhr', karten: 'SELECT s.karte,s.geaendert FROM stand s JOIN konto k ON k.id=s.konto WHERE s.karte IS NOT NULL AND k.gesperrt=0', archivNeu: 'INSERT INTO archiv VALUES(?,?,?)', archive: 'SELECT zeit,stand FROM archiv WHERE konto=?',
  post: 'SELECT id,von,art,wert,angebot FROM post WHERE an=? ORDER BY zeit LIMIT 60', postEin: 'SELECT id,von,art,wert,angebot FROM post WHERE id=? AND an=?', postNeu: 'INSERT INTO post VALUES(?,?,?,?,?,?,?)', postWeg: 'DELETE FROM post WHERE id=?', postZahl: 'SELECT count(*) n FROM post WHERE an=?',
  kurs: 'SELECT p.*,k.name FROM parcours p JOIN konto k ON k.id=p.konto WHERE p.id=? AND k.gesperrt=0', kurse: 'SELECT p.id,p.konto,p.daten,p.schwer,p.zeit,k.name,(SELECT count(*) FROM lauf l WHERE l.parcours=p.id) laeufe,(SELECT count(*) FROM stempel t WHERE t.parcours=p.id) lob FROM parcours p JOIN konto k ON k.id=p.konto WHERE k.gesperrt=0 ORDER BY p.zeit DESC LIMIT 200', kursVon: 'SELECT id,daten FROM parcours WHERE konto=?', kursNeu: 'INSERT INTO parcours VALUES(?,?,?,?,?)', kursWeg: 'DELETE FROM parcours WHERE id=? AND konto=?', laeufeWeg: 'DELETE FROM lauf WHERE parcours=?', stempelWeg: 'DELETE FROM stempel WHERE parcours=?',
  lauf: 'SELECT * FROM lauf WHERE parcours=? AND konto=?', laufSetz: 'INSERT INTO lauf VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(parcours,konto) DO UPDATE SET summe=excluded.summe,sek=excluded.sek,fehler=excluded.fehler,spur=excluded.spur,pferd=excluded.pferd,wann=excluded.wann', rang: 'SELECT l.konto,l.summe,l.sek,l.fehler,k.name FROM lauf l JOIN konto k ON k.id=l.konto WHERE l.parcours=? AND k.gesperrt=0 ORDER BY l.summe,l.wann LIMIT ?', platz: 'SELECT count(*) n FROM lauf WHERE parcours=? AND summe<?', stempelSetz: 'INSERT INTO stempel VALUES(?,?,?) ON CONFLICT(parcours,konto) DO UPDATE SET art=excluded.art', stempel: 'SELECT art,count(*) n FROM stempel WHERE parcours=? GROUP BY art', stempelIch: 'SELECT art FROM stempel WHERE parcours=? AND konto=?',
  kauf: 'SELECT * FROM kauf WHERE id=?', kaufNeu: 'INSERT INTO kauf VALUES(?,?,?,?)', meldungNeu: 'INSERT INTO meldung(von,hof,grund,zeit) VALUES(?,?,?,?)', kaeufe: 'SELECT id FROM kauf',
}).map(([k, sql]) => [k, db.prepare(sql)]));

const BEGINN = Date.now(), jetzt = () => Date.now(), hash = t => createHash('sha256').update(t).digest(), kennung = (n = 9) => randomBytes(n).toString('base64url').replace(/[-_]/g, 'x'), schluessel = promisify(scrypt), pwHash = (pw, salz) => schluessel(pw.normalize('NFKC'), salz, 32, { N: 16384, r: 8, p: 1 });
const notfallCode = () => Array.from(randomBytes(12), b => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b & 31]).join('').replace(/(.{4})(?=.)/g, '$1-'), codeForm = c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
// ---- Talwochen: Beginn aus TALSTART (Datum mit Uhrzeit) oder der Montag der Woche, in der dieser Server zum ersten Mal lief
if (!db.prepare('SELECT 1 FROM angabe WHERE name=?').get('talstart')) { const t = new Date(); t.setHours(0, 0, 0, 0); t.setDate(t.getDate() - (t.getDay() + 6) % 7); db.prepare('INSERT INTO angabe VALUES(?,?)').run('talstart', String(+t)); }
const TALSTART = Date.parse(process.env.TALSTART || '') || +db.prepare('SELECT wert FROM angabe WHERE name=?').get('talstart').wert, woche = () => wocheVon(TALSTART, jetzt());
class Nein extends Error { constructor(s, t) { super(t); this.s = s; } }

// ---- Grenzen gegen Dauerfeuer: so viele Versuche je Schlüssel und Minute
const zaehler = new Map(); setInterval(() => { zaehler.clear(); Q.sitzungAlt.run(jetzt() - 180 * 864e5); }, 60000).unref();
const bremse = (k, max) => { const n = (zaehler.get(k) || 0) + 1; zaehler.set(k, n); if (n > max) throw new Nein(429, 'Zu viele Versuche. Bitte warte eine Minute.'); };

// ---- Spielstände: im Speicher, solange jemand spielt; jede Änderung geht sofort in die Datenbank
const offen = new Map(), GUTHABEN_START = 60, GUTHABEN_MAX = 600;
// Alte Stände bekommen hier dieselben Ergänzungen wie im Browser, sonst wären sich beide nie einig
function hole(id) { let o = offen.get(id); if (!o) { const z = Q.stand.get(id); if (!z) return null; o = { id, s: ladeStand(z.stand) || JSON.parse(z.stand), nr: z.nr, lauf: z.lauf, guthaben: z.guthaben, uhr: z.uhr }; offen.set(id, o); } o.benutzt = jetzt(); return o; }
setInterval(() => { for (const [k, o] of offen) if (jetzt() - o.benutzt > 15 * 60000) offen.delete(k); }, 60000).unref();
function sichere(o) { const t = jetzt(), k = o.s.tut >= TUT_ENDE ? { ...karte(o.s, o.id), zeit: t } : null; Q.standSetz.run(o.id, o.nr, JSON.stringify(o.s), k && JSON.stringify(k), t, o.lauf ?? null, o.guthaben, o.uhr); if (k) karten.set(o.id, karteSauber(JSON.parse(JSON.stringify(k)))); talAlt = true; }
const karten = new Map(), verkauft = new Set(); for (const z of Q.karten.iterate()) { const k = karteSauber(JSON.parse(z.karte)); if (k) karten.set(k.id, k); } for (const z of Q.kaeufe.iterate()) verkauft.add(z.id);
let talAlt = true, talZeit = 0, talSumme = [0, 0]; const summen = () => { if (talAlt && jetzt() - talZeit > 5000) { talSumme = [[...karten.values()].reduce((a, k) => a + k.taten, 0), karten.size]; talAlt = false; talZeit = jetzt(); } return talSumme; };
const brief = (an, von, art, angebot = null) => { if (Q.postZahl.get(an).n >= 200) return; const b = { id: 'p' + kennung(), von, art, wert: 0, ...(angebot ? { angebot } : {}) }; Q.postNeu.run(b.id, an, von, art, 0, angebot, jetzt()); nachher.push(() => sende(an, { post: [b] })); };
let nachher = []; const postVon = id => Q.post.all(id).map(b => ({ id: b.id, art: b.art, von: b.von, wert: b.wert, ...(b.angebot ? { angebot: b.angebot } : {}) }));
const amStueck = tu => { db.exec('BEGIN IMMEDIATE'); nachher = []; try { const r = tu(); db.exec('COMMIT'); const l = nachher; nachher = []; l.forEach(f => f()); return r; } catch (e) { db.exec('ROLLBACK'); throw e; } };

/** Führt einen Befehl mit den Prüfungen aus, die nur der Server machen kann. Liefert true, wenn der Browser dasselbe Ergebnis haben muss. */
function wende(o, b) {
  const s = o.s, art = b[0];
  if (art === 'woche' && !(b[1] <= woche() && b[1] >= woche() - 1)) return false; // die Vorwoche gilt noch, falls das Paket um Mitternacht unterwegs war
  if (art === 'paket' && !TESTSHOP) return false; if (art === 'talziel') { const [t, n] = summen(); if (!(b[1] <= talErreicht(t, n))) return false; }
  // Patenschaft: Der Dienst zählt nur, wenn der andere Hof diesen Hof wirklich zur Patin gemacht hat. Zu Hause kommt er als Post an.
  if (art === 'patendienst') { const ziel = String(b[1]), p = ziel !== o.id && hole(ziel)?.s.pferde.find(q => q.id === b[2]); if (!p || !istPatin(p, o.id)) return false; const r = fuehreAus(s, b); if (!r.f) brief(ziel, s.name, 'patin', patenAngebot(o.id, b[2], b[3], b[4])); return true; }
  if (art === 'patenbrief') { const p = b[1] && Q.postEin.get(String(b[1].id), o.id); if (p?.art !== 'patin') return false; Q.postWeg.run(p.id); fuehreAus(s, ['patenbrief', patenbriefAus(p)]); return true; }
  if (art === 'brief') { const p = b[1] && Q.postEin.get(String(b[1].id), o.id); if (!p || p.art === 'patin') return false; const echt = { id: p.id, art: p.art, von: p.von, wert: p.wert, ...(p.angebot ? { angebot: p.angebot } : {}) }; Q.postWeg.run(p.id); fuehreAus(s, ['brief', echt]); return true; }
  if (art === 'zurueck' && verkauft.has(o.id + ':' + b[1])) return false;
  if (art === 'kaufe') {
    const id = String(b[1]?.id), [hof, ang] = id.split(':'); if (hof === o.id || Q.kauf.get(id)) return false; const v = hole(hof), a = v?.s.angebote.find(x => x.id === ang); if (!a || Q.kontoId.get(hof)?.gesperrt) return false;
    const r = fuehreAus(s, ['kaufe', { id, hof, von: v.s.name, preis: a.preis, pferd: a.pferd }]); if (r.f) return true; Q.kaufNeu.run(id, o.id, a.preis, jetzt()); nachher.push(() => verkauft.add(id)); brief(hof, s.name, 'erloes', ang); return true;
  }
  if (art === 'parcoursritt') {
    // Zwischen Aufsitzen oder letztem Ritt und diesem muss die gerittene Zeit wirklich vergangen sein. Zwei Sekunden Luft für das Netz.
    const kenn = String(b[1]), kurs = kenn[0] === 't' ? Q.kurs.get(kenn) : null; if (kurs) b[3] = JSON.parse(kurs.daten); const p = s.pferde.find(q => q.id === s.ritt?.p), r = fuehreAus(s, b.slice(0, 4)); if (r.f) return true; const dauer = String(b[2].w).length / 2 / 10, t = jetzt(); if ((t - (o.kursZeit || 0)) * PRUEFTEMPO < (dauer - 2) * 1000) return false; o.kursZeit = t;
    if (kurs || kenn[0] === 'w') laufMerken(kenn, o.id, r.w, b[2], p); if (kenn[0] === 'e' && !r.w.fehler) { const e = parcoursSauber(s.parcours.entwurf[+kenn.slice(1)]); if (e && (!o.probe || r.w.summe < o.probe.w.summe || !parcoursGleich(o.probe.e, e))) o.probe = { e, w: r.w, spur: b[2], pferd: pferdAussehen(p) }; } return true;
  }
  const r = fuehreAus(s, b); if (art === 'aufsitzen' && !r.f) o.kursZeit = jetzt(); if (art === 'gruss' && !r.f && Q.kontoId.get(b[1])) brief(b[1], s.name, b[2]); return true;
}
/** Der beste Ritt je Hof und Parcours zählt für die Rangliste und als Aufzeichnung. */
function laufMerken(kenn, konto, w, spur, p, aussehen = pferdAussehen(p)) { const alt = Q.lauf.get(kenn, konto); if (!alt || w.summe < alt.summe) Q.laufSetz.run(kenn, konto, w.summe, w.zeit, w.fehler, JSON.stringify({ x0: spur.x0, z0: spur.z0, w: spur.w, ab: spur.ab }), JSON.stringify(aussehen), jetzt()); }
const kursKenn = v => { const k = nurText(v, 40); if (!/^(t[\w-]{4,30}|w[1-9]\d{0,3})$/.test(k)) throw new Nein(404, 'Diesen Parcours gibt es nicht'); return k; }, FREI_MAX = 3;
function befehle(id, d) {
  const o = hole(id); if (!o) throw new Nein(404, 'Noch kein Hof'); if (!Array.isArray(d.b) || d.b.length > 3000 || !Number.isInteger(d.nr)) throw new Nein(400, 'Unverständlich');
  const antwort = grund => ({ nr: o.nr, post: postVon(id), ...(grund ? { stand: o.s, grund } : {}) }); if (d.lauf && d.lauf === o.lauf) return antwort(); if (d.nr !== o.nr) return antwort('geraet');
  const t = jetzt();
  try {
    return amStueck(() => {
      o.guthaben = Math.min(GUTHABEN_MAX, o.guthaben + (t - o.uhr) / 1000 * PRUEFTEMPO); o.uhr = t; let grund = '';
      for (const b of entpacke(d.b)) { if (!Array.isArray(b) || typeof b[0] !== 'string') { grund = 'abgelehnt'; break; } if (!o.s.ritt) o.ritt = b[0] === 'aufsitzen' ? new RittUhr() : null; const z = o.s.ritt ? (o.ritt ||= new RittUhr(true)).kostet(b) : mindestZeit(b); if (o.guthaben < z) { grund = 'zeit'; break; } o.guthaben -= z; if (!wende(o, b)) { grund = 'abgelehnt'; break; } }
      o.nr += d.b.length || 1; o.lauf = String(d.lauf || '').slice(0, 40); if (!grund && standSumme(o.s) !== d.h) grund = 'abgleich'; if (grund) console.log(new Date().toISOString(), 'Abgleich', id, grund); sichere(o); return antwort(grund);
    });
  } catch (e) { offen.delete(id); throw e; } // die Datenbank hat noch den letzten guten Stand
}

// ---- Leitung zu allen, die gerade spielen, und wer im Tal unterwegs ist
const leitungen = new Map(), platz = new Map();
const sende = (id, d) => { for (const r of leitungen.get(id) || []) r.write('data: ' + JSON.stringify(d) + '\n\n'); };
setInterval(() => { for (const l of leitungen.values()) for (const r of l) r.write(': da\n\n'); for (const [id, g] of platz) if (jetzt() - g.zuletzt > 60000) { platz.delete(id); platzNeu = true; } }, 20000).unref();
/** Jeder bekommt die Nächsten um sich herum: Aussehen einmal, danach nur, was sich geändert hat. Steht alles still, geht nichts hinaus. */
let platzNeu = false, platzNr = 0; setInterval(() => {
  if (!platzNeu) return; platzNeu = false;
  for (const g of platz.values()) {
    if (!leitungen.has(g.id)) continue; const alt = g.sieht, nah = inSicht((function* () { for (const q of platz.values()) if (q !== g) yield q; })(), g.x, g.z, q => alt.has(q.k)), wer = [], l = [], sieht = new Map(), zahl = platz.size - 1;
    for (const q of nah) { const a = alt.get(q.k); if (a?.[0] !== q.kopf) wer.push([q.k, q.id, q.name, q.bild, q.pferd]); if (a?.[1] !== q.stand) l.push([q.k, q.x, q.z, q.blick, q.gang, q.reitet ? 1 : 0, q.satz, q.seit, q.t]); sieht.set(q.k, [q.kopf, q.stand]); }
    const weg = [...alt.keys()].filter(k => !sieht.has(k)); g.sieht = sieht; if (!wer.length && !l.length && !weg.length && g.zahl === zahl) continue; g.zahl = zahl; sende(g.id, { tal: { ...(wer.length ? { wer } : {}), ...(l.length ? { l } : {}), ...(weg.length ? { weg } : {}), zahl } });
  }
}, 200).unref();

// ---- Wege
const nurText = (v, n) => typeof v === 'string' ? v.trim().slice(0, n) : '', farbe = (c, d) => /^#[0-9a-f]{6}$/i.test(c) ? c : d;
const anmeldung = id => { const m = randomBytes(32).toString('base64url'); Q.sitzungNeu.run(hash(m), id, jetzt()); return m; };
const pruefePw = pw => { if (typeof pw !== 'string' || pw.length < 8 || pw.length > 200) throw new Nein(400, 'Das Passwort braucht mindestens 8 Zeichen.'); return pw; };
const neuerHof = (id, name, d) => { const o = { id, s: ladeStand(JSON.stringify(neuesSpiel(name, farbe(d.haar, '#8a4b24'), farbe(d.haut, '#eebf9b'), d.figur && typeof d.figur === 'object' ? d.figur : undefined))), nr: 0, lauf: null, guthaben: GUTHABEN_START, uhr: jetzt(), benutzt: jetzt() }; offen.set(id, o); sichere(o); return o; };
const wege = {
  'GET da': () => ({ spiel: 'erbhof', testshop: TESTSHOP, hoefe: karten.size }),
  'POST konto': async (d, _k, ip) => {
    bremse('neu' + ip, 5); const name = nurText(d.name, 16), klein = name.toLowerCase(); if (name.length < 2 || !nameOk(name)) throw new Nein(400, 'Dieser Name geht nicht.'); pruefePw(d.pw); if (Q.kontoName.get(klein)) throw new Nein(409, 'Diesen Namen gibt es schon.');
    const salz = randomBytes(16), pw = await pwHash(d.pw, salz), code = notfallCode(), id = kennung(); let token, o; amStueck(() => { if (Q.kontoName.get(klein)) throw new Nein(409, 'Diesen Namen gibt es schon.'); Q.kontoNeu.run(id, name, klein, salz, pw, hash(codeForm(code)), jetzt()); token = anmeldung(id); o = neuerHof(id, name, d); }); return { token, id, nr: o.nr, stand: o.s, notfall: code };
  },
  'POST anmelden': async (d, _k, ip) => {
    const klein = nurText(d.name, 16).toLowerCase(); bremse('an' + ip, 20); bremse('an:' + klein, 10); const k = Q.kontoName.get(klein), h = await pwHash(String(d.pw || '').slice(0, 200), k ? k.salz : Buffer.alloc(16)); if (!k || !timingSafeEqual(h, k.pw)) throw new Nein(401, 'Name oder Passwort stimmt nicht.'); if (k.gesperrt) throw new Nein(403, 'Dieses Konto ist gesperrt.'); return { token: anmeldung(k.id), id: k.id };
  },
  'POST notfall': async (d, _k, ip) => {
    const klein = nurText(d.name, 16).toLowerCase(); bremse('no' + ip, 5); bremse('no:' + klein, 5); const k = Q.kontoName.get(klein); if (!k || !timingSafeEqual(hash(codeForm(d.code)), k.notfall)) throw new Nein(401, 'Name oder Rettungscode stimmt nicht.'); if (k.gesperrt) throw new Nein(403, 'Dieses Konto ist gesperrt.');
    const salz = randomBytes(16), pw = await pwHash(pruefePw(d.pw), salz), code = notfallCode(); Q.kontoPw.run(salz, pw, hash(codeForm(code)), k.id); Q.sitzungenWeg.run(k.id); return { token: anmeldung(k.id), id: k.id, notfall: code };
  },
  'POST abmelden': (_d, k) => { Q.sitzungWeg.run(k.marke); return {}; },
  'GET stand': (_d, k) => { const o = hole(k.id); if (!o) throw new Nein(404, 'Noch kein Hof'); return { id: k.id, nr: o.nr, stand: o.s, post: postVon(k.id) }; },
  'POST neu': (d, k) => { bremse('hof' + k.id, 3); const o = hole(k.id); return amStueck(() => { if (o) Q.archivNeu.run(k.id, jetzt(), JSON.stringify(o.s)); const n = neuerHof(k.id, Q.kontoId.get(k.id).name, d); n.nr = (o?.nr || 0) + 1; sichere(n); return { id: k.id, nr: n.nr, stand: n.s }; }); },
  'POST befehle': (d, k) => { bremse('be' + k.id, 120); return befehle(k.id, d); },
  'GET tal': (_d, k) => { bremse('tal' + k.id, 30); return talBild([...karten.values()], k.id, id => verkauft.has(id), woche()); },
  'GET hof': (_d, k, _ip, id) => { bremse('ho' + k.id, 60); const h = karten.get(id); if (!h) throw new Nein(404, 'Kein Hof'); return h; },
  'POST platz': (d, k) => {
    bremse('pl' + k.id, 400); if (d.weg) { if (platz.delete(k.id)) platzNeu = true; return {}; } const h = karten.get(k.id), l = lageSauber(d), t = jetzt(); if (!h) throw new Nein(403, 'Erst nach der Einführung'); if (!l) throw new Nein(400, 'Unverständlich'); let g = platz.get(k.id);
    if (!g) { bremse('pn' + k.id, 20); g = { id: k.id, k: ++platzNr, ...l, satz: -1, seit: 0, raum: 0, uhr: t, gut: t, stand: 0, kopf: 0, sieht: new Map(), zahl: -1 }; platz.set(k.id, g); platzNeu = true; } else if (d.neu) { g.sieht = new Map(); platzNeu = true; }
    // Wer springt, bleibt für die anderen, wo er war. Nach fünf Sekunden am neuen Ort gilt er als neu angekommen.
    g.zuletzt = t; if (!wegOk(g, l.x, l.z, t)) { if (t - g.gut < 5000) return { verworfen: true }; g.raum = 0; } g.gut = t;
    if (!g.stand || ['x', 'z', 'blick', 'gang', 'reitet', 'satz'].some(q => g[q] !== l[q])) { if (g.satz !== l.satz) g.seit = l.satz < 0 ? 0 : t; Object.assign(g, l, { t: t - BEGINN, stand: g.stand + 1 }); platzNeu = true; }
    // Das Pferd kommt aus dem Spielstand des Servers, der Browser nennt nur die Kennung
    if (g.karte !== h || g.wahl !== d.pferd) { g.karte = h; g.wahl = d.pferd; const p = hole(k.id)?.s.pferde.find(p => p.id === d.pferd && !p.fohlen), neu = { name: h.name, bild: h.bild, pferd: p ? { ...pferdAussehen(p), w: 0 } : h.pferde[0] || null }; if (JSON.stringify(neu) !== JSON.stringify({ name: g.name, bild: g.bild, pferd: g.pferd })) { Object.assign(g, neu); g.kopf++; platzNeu = true; } }
    return {};
  },
  'GET parcours': (_d, k, _ip, id) => {
    bremse('pa' + k.id, 60); if (!id) return { l: Q.kurse.all().map(z => ({ id: z.id, hof: z.konto, von: z.name, p: JSON.parse(z.daten), schwer: z.schwer, laeufe: z.laeufe, lob: z.lob })) }; const kenn = kursKenn(id), ich = Q.lauf.get(kenn, k.id), st = [0, 0, 0]; for (const z of Q.stempel.all(kenn)) st[z.art] = z.n;
    return { rang: Q.rang.all(kenn, 20).map(z => ({ id: z.konto, name: z.name, zeit: z.sek, fehler: z.fehler, summe: z.summe })), platz: ich ? Q.platz.get(kenn, ich.summe).n + 1 : 0, ich: ich ? { zeit: ich.sek, fehler: ich.fehler, summe: ich.summe } : null, stempel: st, meiner: Q.stempelIch.get(kenn, k.id)?.art ?? -1 };
  },
  'POST geist': (d, k) => { bremse('ge' + k.id, 60); const kenn = kursKenn(d.kenn), l = d.hof ? [Q.lauf.get(kenn, nurText(d.hof, 40))].filter(Boolean) : Q.rang.all(kenn, 2).map(z => Q.lauf.get(kenn, z.konto)), z = l[0]; if (!z) return {}; return { hof: z.konto, name: Q.kontoId.get(z.konto).name, spur: JSON.parse(z.spur), pferd: JSON.parse(z.pferd), bild: karten.get(z.konto)?.bild || null }; },
  // Freigeben darf man nur, was man selbst fehlerfrei geritten ist. Das steht im Spielstand des Servers. Der Probelauf dieser Sitzung zählt gleich für die Rangliste, damit die Nächsten jemanden vor sich haben.
  'POST parcoursfrei': (d, k) => {
    bremse('pf' + k.id, 10); if (!karten.has(k.id)) throw new Nein(403, 'Erst nach der Einführung'); const s = hole(k.id).s, q = s.parcours?.entwurf[d.platz], p = q && parcoursSauber(q); if (!p || parcoursFehler(p)) throw new Nein(404, 'Diesen Entwurf gibt es nicht'); if (!q.gut) throw new Nein(403, 'Erst selbst fehlerfrei reiten.'); if (p.name === 'Ohne Namen' || !nameOk(p.name)) throw new Nein(400, 'Gib dem Parcours erst einen Namen.');
    const alt = Q.kursVon.all(k.id); if (alt.some(z => parcoursGleich(JSON.parse(z.daten), p))) throw new Nein(409, 'Diesen Parcours reitet das Tal schon.'); if (alt.length >= FREI_MAX) throw new Nein(409, `Höchstens ${FREI_MAX} Parcours je Hof. Nimm erst einen zurück.`); const id = 't' + kennung(); Q.kursNeu.run(id, k.id, JSON.stringify(p), parcoursSchwer(p), jetzt()); const o = hole(k.id).probe; if (o && parcoursGleich(o.e, p)) laufMerken(id, k.id, o.w, o.spur, null, o.pferd); return { id };
  },
  'POST parcoursweg': (d, k) => { const id = nurText(d.id, 40); return amStueck(() => { if (Q.kursWeg.run(id, k.id).changes) { Q.laeufeWeg.run(id); Q.stempelWeg.run(id); } return {}; }); },
  'POST stempel': (d, k) => { bremse('st' + k.id, 30); const kenn = kursKenn(d.kenn), z = Q.kurs.get(kenn); if (!z || z.konto === k.id || !Q.lauf.get(kenn, k.id) || ![0, 1, 2].includes(d.art)) throw new Nein(403, 'Erst reiten, dann stempeln.'); Q.stempelSetz.run(kenn, k.id, d.art); return {}; },
  'POST melden': (d, k) => { bremse('me' + k.id, 5); if (!Q.kontoId.get(nurText(d.hof, 40))) throw new Nein(404, 'Kein Hof'); Q.meldungNeu.run(k.id, nurText(d.hof, 40), nurText(d.grund, 200), jetzt()); return {}; },
  'GET auskunft': (_d, k) => { bremse('au' + k.id, 5); const z = Q.kontoId.get(k.id), o = hole(k.id); return { konto: { id: z.id, name: z.name, erstellt: new Date(z.erstellt).toISOString() }, hof: o?.s || null, aeltereHoefe: Q.archive.all(k.id).map(a => ({ zeit: new Date(a.zeit).toISOString(), hof: JSON.parse(a.stand) })), post: postVon(k.id) }; },
  'POST loeschen': async (d, k, ip) => { bremse('lo' + ip, 5); const z = Q.kontoId.get(k.id); if (!timingSafeEqual(await pwHash(String(d.pw || '').slice(0, 200), z.salz), z.pw)) throw new Nein(401, 'Das Passwort stimmt nicht.'); Q.kontoWeg.run(k.id); offen.delete(k.id); karten.delete(k.id); platz.delete(k.id); talAlt = true; for (const r of leitungen.get(k.id) || []) r.end(); return {}; },
};
const FREI = new Set(['GET da', 'POST konto', 'POST anmelden', 'POST notfall']);
const wer = req => { const m = /^Bearer ([\w-]{20,80})$/.exec(req.headers.authorization || ''); if (!m) throw new Nein(401, 'Nicht angemeldet'); const marke = hash(m[1]), z = Q.sitzung.get(marke); if (!z || z.gesperrt) throw new Nein(401, 'Nicht angemeldet'); if (jetzt() - z.zuletzt > 36e5) Q.sitzungZeit.run(jetzt(), marke); return { id: z.konto, marke }; };
const lies = req => new Promise((ja, nein) => { let n = 0; const l = []; req.on('data', c => { n += c.length; if (n > 262144) { nein(new Nein(413, 'Zu groß')); req.destroy(); } else l.push(c); }).on('end', () => { try { const d = n ? JSON.parse(Buffer.concat(l).toString()) : {}; if (!d || typeof d !== 'object' || Array.isArray(d)) throw 0; ja(d); } catch { nein(new Nein(400, 'Unverständlich')); } }).on('error', nein); });

const KOPF = { 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'x-frame-options': 'DENY' }, seiteWeg = [path.join(hier, 'index.html'), path.join(hier, '../dist/index.html')].find(f => fs.existsSync(f)), seite = seiteWeg ? fs.readFileSync(seiteWeg) : Buffer.from('Erst "node bauen.mjs" ausführen.'), seiteKlein = gzipSync(seite), seiteMarke = '"' + hash(seite).toString('base64url').slice(0, 16) + '"';
const CSP = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; font-src data:; img-src data: blob:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
export const server = http.createServer(async (req, res) => {
  const json = (s, d) => { let t = Buffer.from(JSON.stringify(d)); const z = t.length > 1500 && /gzip/.test(req.headers['accept-encoding'] || ''); if (z) t = gzipSync(t, { level: 4 }); res.writeHead(s, { ...KOPF, 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'content-length': t.length, ...(z ? { 'content-encoding': 'gzip' } : {}) }).end(t); };
  try {
    const u = new URL(req.url, 'http://x'), ip = (VERTRAUE_PROXY && String(req.headers['x-forwarded-for'] || '').split(',').pop().trim()) || req.socket.remoteAddress;
    if (!u.pathname.startsWith('/api/')) {
      if (u.pathname !== '/' && u.pathname !== '/index.html') return void res.writeHead(404, KOPF).end(); if (req.headers['if-none-match'] === seiteMarke) return void res.writeHead(304, { etag: seiteMarke }).end();
      const z = /gzip/.test(req.headers['accept-encoding'] || ''); return void res.writeHead(200, { ...KOPF, 'content-security-policy': CSP, 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache', etag: seiteMarke, ...(z ? { 'content-encoding': 'gzip' } : {}) }).end(req.method === 'HEAD' ? undefined : z ? seiteKlein : seite);
    }
    const [, , name, rest] = u.pathname.split('/');
    if (req.method === 'GET' && name === 'strom') { const k = wer(req), l = leitungen.get(k.id) || new Set(); if (l.size > 5) throw new Nein(429, 'Zu viele Fenster'); l.add(res); leitungen.set(k.id, l); const g = platz.get(k.id); if (g) { g.sieht = new Map(); platzNeu = true; } res.writeHead(200, { ...KOPF, 'content-type': 'text/event-stream', 'cache-control': 'no-store', 'x-accel-buffering': 'no' }); res.write(': da\n\n'); req.on('close', () => { l.delete(res); if (!l.size) { leitungen.delete(k.id); if (platz.delete(k.id)) platzNeu = true; } }); return; }
    const weg = req.method + ' ' + name, f = Object.hasOwn(wege, weg) ? wege[weg] : null; if (!f) throw new Nein(404, 'Gibt es nicht'); const k = FREI.has(weg) ? null : wer(req); if (!k) bremse('ip' + ip, 60); json(200, await f(req.method === 'POST' ? await lies(req) : {}, k, ip, rest && decodeURIComponent(rest)) ?? {});
  } catch (e) { if (res.headersSent) return void res.end(); if (e instanceof Nein) json(e.s, { fehler: e.message }); else { console.error(new Date().toISOString(), req.method, req.url.split('?')[0], e); json(500, { fehler: 'Da ist etwas schiefgegangen.' }); } }
});
server.requestTimeout = 30000; server.headersTimeout = 15000;
server.listen(PORT, () => console.log(`Erbhof läuft auf Port ${server.address().port}, ${karten.size} Höfe, Testshop ${TESTSHOP ? 'an' : 'aus'}`));
const ende = () => { for (const l of leitungen.values()) for (const r of l) r.end(); server.close(() => { db.close(); process.exit(0); }); setTimeout(() => process.exit(0), 3000).unref(); }; process.on('SIGTERM', ende); process.on('SIGINT', ende);
