// Kapitel 10: Das Winterfohlen. Öffnet, wenn der siebte Umschlag zugestellt ist. Jeder Teil wartet darauf, was das Fohlen in der Schule lernt.

/** winter: teil ist die zuletzt gelesene Szene, ab der Tag dazu, p das Winterfohlen */
interface Spielstand { winter?: { teil: number; ab: number; p?: string } }
KAPITEL[10] = 'Das Winterfohlen';
/** Ziele: „box“ will eine freie Box und eine Nacht, „stufe:3“ drei Hufeisen auf der Tafel des Winterfohlens. {p} ist das Fohlen, {r} die Amme. */
const WINTER: Umschlagteil[] = [
  { wer: 'aydin', titel: 'Licht im Kofferraum', antworten: ['Wir machen Platz', 'Den Zettel brauchst du nicht mehr'], ziel: 'box', aufgabe: 'Halte bis morgen eine Box frei.', tipp: 'Frau Petersen: „Unter ‚Bauen‘ gibt es Ställe. Oder du redest mit dem Händler, der hat gute Weiden.“',
    text: 'Heute Nacht um drei stand Dr. Aydins Auto am Tor. Im Kofferraum brennt Licht, und unter der Wolldecke liegt ein Fohlen mit Beinen wie Klappstühle. „Drei Wochen zu früh, und die Stute hat keine Milch“, sagt sie. „Ich habe eine Liste mit fünf Höfen.“ Auf dem Zettel steht fünfmal deiner.' },
  { wer: 'rabenau', titel: 'Ein Winterfohlen', antworten: ['{p}. Die kommen auch durch den Schnee', 'Einfach {p}'], ziel: 'stufe:1', aufgabe: 'Gewinne das Vertrauen von {p}. Die Schule steht auf dem Pferdeblatt.', tipp: 'Frau Petersen: „Zweimal am Tag reicht. Ein Fohlen ist kein Vokabelheft.“',
    text: '{r} schaut über die Boxenwand, sagt nichts und schiebt dem Kleinen Heu hinüber. Für Heu ist es drei Monate zu jung, aber die Geste zählt. Von Rabenau bleibt in der Stallgasse stehen. „Ein Winterfohlen. So hießen bei uns die, die kamen, wenn keiner sie brauchen konnte. Auch im Juli.“ Er nimmt den Hut ab. „Hat es schon einen Namen?“' },
  { wer: 'helene', titel: 'Vier Striche', antworten: ['Dann zählen wir weiter'], ziel: 'stufe:2', aufgabe: 'Bring {p} bei, das Halfter zu tragen, statt es zu essen.',
    text: 'Helene bleibt vor der Schultafel stehen. „Woher habt ihr die?“ Aus Adelheids Schuppen, sagt Frau Petersen, sie lag unter den Gartenstühlen. Helene dreht sie um. Hinten ist das Wappen der Rabenaus eingebrannt, daneben sind vier Striche. „Großvater sagt, als Junge hat er mit keinem Fohlen mehr als vier Eisen geschafft. Gezählt hat Adelheid.“' },
  { wer: 'jonas', titel: 'Die Stelle am Zaun', antworten: ['Ich gehe hinter euch', 'Die Katze gewinnt'], ziel: 'stufe:3', aufgabe: 'Übe mit {p} das Führen, bis der Strick durchhängt.',
    text: '{p} steht am Zaun und traut sich nicht weiter. Jonas kennt die Stelle. „Hier habe ich auch gestanden“, sagt er. „Man sieht alles und kann nichts falsch machen.“ Er nimmt den Strick in beide Hände und geht los, so langsam, dass die Katze überholt. „Man darf sich nur nicht umdrehen. Sonst denkt es, man hätte selber Angst.“' },
  { wer: 'rabenau', titel: 'Die gute Hose', antworten: ['Ihr Fuß ist eingeschlafen'], ziel: 'stufe:5', aufgabe: 'Hufe geben und Longe: Zwei Eisen fehlen, dann hat {p} mehr als Leopold.',
    text: 'Von Rabenau kniet im Stroh, in der guten Hose, und hält einen Huf, der in eine Teetasse passt. „Das Kleine von damals hat mir die Hufe nie gegeben. Ich habe gezogen. Adelheid hat gewartet.“ {p} überlegt lange und legt ihm dann das ganze Bein in die Hand, samt Gewicht. „Sehen Sie“, sagt er und rührt sich eine halbe Stunde nicht. „Man wird eingeladen.“' },
  { wer: 'tante', titel: 'Hinter dem fünften Nagel', antworten: ['Eins fehlt noch'], ziel: 'stufe:6', aufgabe: 'Bring {p} bis zum sechsten Eisen. Dann zeigt sich das Talent.',
    text: 'Beim fünften Hufeisen fällt der Nagel heraus. Im Loch steckt ein gerollter Zettel: „Man kann einem Pferd nichts beibringen, was es nicht schon ein bisschen ist. Man steht daneben, bis es das selber merkt. A.“ Von Rabenau liest ihn dreimal. „Sechzig Jahre hängt der da. Und ich bin nie bis zum fünften gekommen.“' },
  { wer: 'aydin', titel: 'Der siebte Nagel', antworten: ['Das Tor bleibt offen'], lohn: { ruf: 15, gold: 2, bindung: 5, laune: 10 },
    text: '{p} trägt dich einmal um den Hof und tut, als wäre das eine eigene Idee gewesen. Dr. Aydin macht ein Foto, auf dem vor allem ihr Daumen zu sehen ist. Am Abend hängt das sechste Eisen. Von Rabenau ritzt hinten einen fünften Strich ein und einen sechsten, und niemand sagt etwas. Frau Petersen schlägt daneben noch einen Nagel in die Wand. „Wofür ist der?“, fragt Jonas. „Fürs nächste Auto“, sagt sie.' },
];
const winterStand = (s: Spielstand) => s.winter || { teil: -1, ab: s.umschlag?.ab ?? s.tag };
const winterOffen = (s: Spielstand) => !!s.winter || (s.umschlag?.teil || 0) >= UMSCHLAG.length && s.tag - s.umschlag!.ab >= 2;
const winterKind = (s: Spielstand): Pferd | undefined => s.winter?.p ? pferd(s, s.winter.p) : undefined;
/** Wer nebenan steht: Rosalie, sonst irgendeine erwachsene Stute. */
const winterAmme = (s: Spielstand): Pferd | undefined => { const l = s.pferde.filter(p => p.art === 'Stute' && !istFohlen(p) && p.id !== s.winter?.p); return l.find(p => p.id === 'p1') || l[0]; };
/** Stand und Soll der laufenden Aufgabe. Fehlt das Fohlen in einem beschädigten Stand, läuft die Geschichte trotzdem weiter. */
function winterZahl(s: Spielstand): [number, number] {
  const u = winterStand(s), [k, n] = (WINTER[u.teil]?.ziel || '').split(':'), p = winterKind(s); if (k === 'box') return [s.pferde.length + s.traechtig.length < boxen(s) ? 1 : 0, 1]; return k ? [p ? Math.min(+n, schulStufe(p)) : +n, +n] : [0, 1];
}
const winterText = (s: Spielstand, t: string) => t.replace(/\{p\}/g, winterKind(s)?.name || 'Krokus').replace(/\{r\}/g, winterAmme(s)?.name || 'Das Pferd nebenan');
/** Die nächste ungelesene Szene, wenn sie dran ist. Hängt in naechsteSzene hinter Kapitel 9. */
function winterSzene(s: Spielstand): Szene | undefined {
  if (!winterOffen(s)) return undefined; const u = winterStand(s), t = WINTER[u.teil + 1]; if (!t) return undefined;
  if (u.teil >= 0) { const [ist, soll] = winterZahl(s); if (ist < soll || u.teil === 0 && s.tag <= u.ab) return undefined; }
  return { id: 'w' + (u.teil + 1), wer: t.wer, titel: t.titel, text: winterText(s, t.text), antworten: t.antworten.map(a => winterText(s, a)) };
}
function winterAufgabe(s: Spielstand): { text: string; tipp: string; ist: number; soll: number } | null {
  const u = winterStand(s), t = WINTER[u.teil]; if (!t?.aufgabe || winterSzene(s)) return null; const [ist, soll] = winterZahl(s);
  return { text: u.teil === 0 && ist ? 'Die Box ist frei. Morgen früh kommt Dr. Aydin wieder.' : winterText(s, t.aufgabe), tipp: t.tipp && s.tag - u.ab >= TIPP_NACH ? t.tipp : '', ist, soll };
}
/** Das Fohlen zieht neben die Amme. Wer dort stand, wechselt in die freie Box. */
function winterEinzug(s: Spielstand): Pferd {
  const f = mitWesen({ id: 'p' + s.nr++, name: 'Krokus', rasse: 'Fjordpferd', alter: 0, art: 'Stute', fell: '#d8bd8a', maehne: '#4d4338', blesse: false, socken: false, groesse: .9, charakter: 'schreckhaft', bed: bed(70, 80, 55, 60, 45, 70), bindung: 10, hufe: 100, wert: werte(8, 10, 22, 22, 16), anlage: werte(84, 78, 88, 70, 72), ort: 'stall', halfter: '#2f6fb0', gene: gen(1, 1, 1, 0), fohlen: 10, zeichen: { kopf: 1, beine: [0, 0, 0, 0], muster: 4 } });
  const a = winterAmme(s), i = s.pferde.findIndex(p => p === a), b = boxBau(s), j = [i + 1, i - 1].find(k => i >= 0 && k >= 0 && k <= s.pferde.length && !!b[k] && b[k] === b[i]); f.schule = schuleNeu(s.tag); if (a) f.schule.amme = a.id;
  if (j !== undefined && s.pferde[j]) { s.pferde.push(s.pferde[j]); s.pferde[j] = f; } else s.pferde.push(f); einzug(s, f); merkeRasse(s, f); merkeZeichen(s, f); return f;
}
function winterGelesen(s: Spielstand): string { const teil = winterStand(s).teil + 1, p = s.winter?.p; s.winter = { teil, ab: s.tag, ...(p ? { p } : {}) }; if (teil === 1) { s.winter.p = winterEinzug(s).id; return ''; } return lohnGeben(s, WINTER[teil].lohn, WINTER[teil].wer); }
/** Zeile für die Ziele der letzten Stufe */
const winterZiel = (s: Spielstand) => { const n = winterStand(s).teil + 1; return [{ k: 'winter', text: `Kapitel „${KAPITEL[10]}“ erlebt`, ok: n >= WINTER.length, stand: `${n} von ${WINTER.length}` }]; };
function winterLaden(s: Spielstand): Spielstand {
  const w = s.winter; if (!('winter' in s)) return s; if (!w || typeof w !== 'object' || !isFinite(w.teil) || !isFinite(w.ab)) { delete s.winter; return s; }
  const p = /^p\d{1,7}$/.test(String(w.p)) ? w.p : undefined; s.winter = { teil: Math.floor(zahlR(w.teil, 0, WINTER.length - 1)), ab: Math.floor(zahlR(w.ab, 0, 1e6)), ...(p ? { p } : {}) }; return s;
}
const szeneOhneWinter = BEFEHLE.szene as unknown as (s: Spielstand, id: string) => Antwort;
Object.assign(BEFEHLE, { szene: (s: Spielstand, id: string) => { if (!/^w\d$/.test(String(id))) return szeneOhneWinter(s, id); if (winterSzene(s)?.id !== id) return { f: 'Schon gesehen' }; const l = winterGelesen(s); s.gesehen.push(id); return l ? { t: l } : {}; } } as typeof BEFEHLE);
