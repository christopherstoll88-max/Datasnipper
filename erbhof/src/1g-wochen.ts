// Talwochen: Jede echte Woche öffnet sich im ganzen Tal ein neues Thema mit drei Szenen und einem Stück für den Hof.
// Nichts verfällt: Wer später kommt, spielt die früheren Wochen nach. Ab der neunten Woche läuft nur die Wochenwertung weiter.

interface Talwoche extends Folge { wort: string }
const WOCHE_MS = 6048e5, wocheVon = (start: number, zeit: number) => zeit < start ? 0 : 1 + Math.floor((zeit - start) / WOCHE_MS);
const istTalwoche = (id: string) => id.startsWith('tw');

const TALWOCHEN: Talwoche[] = [
  { id: 'tw1', wer: 'tamm', ab: 1, titel: 'Der Wegweiser', wort: 'Herr Tamm zeichnet eine Karte mit allen Höfen.', teile: [
    { text: '„An der Kreuzung stand früher ein Wegweiser mit elf Namen. Dann waren es zehn, dann vier, und am Ende hat ihn jemand als Regal benutzt.“ Herr Tamm breitet eine Karte aus, auf der fast nichts steht. „Jetzt brennt wieder Licht im Tal. Reite die Wege ab, ich schreibe mit.“', ziel: 'ausritt:3' },
    { text: '„Drei Wege, zwei Pfützen und ein Hund, den ich noch nicht kannte.“ Er trägt alles ein, auch den Hund. „Auf einen Wegweiser gehören Häuser, in denen man klopfen darf. Hilf zwei Nachbarn, dann weiß ich, wo aufgemacht wird.“', ziel: 'auftrag:2' },
    { text: 'An der Kreuzung steht ein neuer Pfosten, noch hell vom Hobeln. „Für deinen Hof habe ich auch einen gemacht“, sagt Herr Tamm. „Er zeigt in alle Richtungen. Man weiß ja nie, woher jemand kommt.“', lohn: { frei: 'bau:wegweiser', ruf: 5, freund: 1 } } ] },
  { id: 'tw2', wer: 'nachbarin', ab: 1, titel: 'Die lange Tafel', wort: 'Frau Petersen deckt für das ganze Tal.', teile: [
    { text: '„Alle Höfe an einem Tisch, das gab es zuletzt, als mein Mann noch Haare hatte.“ Frau Petersen zählt Stühle und kommt auf sechs. „Heuballen gehen auch. Vier von dir, dann sitzt schon mal der Gesangverein.“', ziel: 'gib_heu:4' },
    { text: '„Der Gesangverein sitzt und hat Heu am Hosenboden. Jetzt fehlt der Einmarsch.“ Sie wischt sich Mehl von der Stirn. „Pferde mit glänzendem Fell, das gehört sich so bei einer Tafel. Viermal putzen, ich backe solange.“', ziel: 'putzen:4' },
    { text: 'Der Tisch reicht vom Brunnen bis zur Kirche. Es gibt neun Kuchen und eine Suppe, von der niemand weiß, wer sie gebracht hat. Am Abend trägt dir Frau Petersen ein Stück vom Tisch nach Hause. „Der war sowieso zu lang.“', lohn: { frei: 'bau:tafel', ruf: 5, freund: 1 } } ] },
  { id: 'tw3', wer: 'okafor', ab: 1, titel: 'Wo es ganz dunkel ist', wort: 'Die Dorfschule sucht den dunkelsten Platz im Tal.', teile: [
    { text: '„Meine Klasse will Sterne zählen. Im Dorf kommen wir bis vierzig, dann geht bei Hinrichs das Stalllicht an.“ Frau Okafor hält eine Taschenlampe mit roter Folie hoch. „Finde uns einen Platz ohne eine einzige Lampe. Zu Pferd siehst du mehr.“', ziel: 'ausritt:4' },
    { text: '„Hinter der Kuppe also. Einunddreißig Kinder, einunddreißig Decken, ein Fernrohr.“ Sie sieht zu deinen Pferden. „Und jemand, der im Dunkeln ruhig bleibt und die Decken trägt. Übt ein bisschen am Boden, ich übe mit den Kindern.“', ziel: 'boden:2' },
    { text: 'Die Kinder kommen bis eintausendzweihundertsechs, dann schläft der Letzte ein. „Das alte Fernrohr hat an der Schule nur Tauben gesehen“, sagt Frau Okafor. „Bei dir hat es mehr zu tun.“', lohn: { frei: 'bau:fernrohr', ruf: 5, freund: 1 } } ] },
  { id: 'tw4', wer: 'hinrichs', ab: 1, titel: 'Vier Hufe, ein Takt', wort: 'Der Gesangverein sucht einen Taktgeber.', teile: [
    { text: '„Der Gesangverein ist zu langsam. Beim letzten Lied war die zweite Reihe schon beim Bier.“ Hinrichs kratzt sich unter der Mütze. „Ein Pferd im Trab läuft doch immer gleich. Reit mal an der Probe vorbei, dreimal, schön laut.“', ziel: 'ausritt:3' },
    { text: '„Es klappt! Nur wiehern darf keins, da setzen die Tenöre falsch ein.“ Er hat ein Notenblatt voller Hufeisen gemalt. „Mach sie hübsch für den Auftritt. Und sag ihnen, sie sollen nicht im Refrain äppeln.“', ziel: 'putzen:3' },
    { text: 'Das ganze Tal klatscht im Trab. Hinrichs hat aus den alten Eisen etwas gebaut, das im Wind klimpert, „immer ein bisschen zu spät, wie die zweite Reihe. Das ist für dich.“', lohn: { frei: 'bau:windspiel', ruf: 5, freund: 1 } } ] },
  { id: 'tw5', wer: 'nachbarin', ab: 1, titel: 'Wäsche auf Reisen', wort: 'Im Tal verschwinden Socken. Immer nur eine.', teile: [
    { text: '„Meine Socke ist weg. Die von Tamm auch. Bei Hinrichs waren es drei, der hatte aber auch drei verschiedene an.“ Frau Petersen verschränkt die Arme. „Das ist kein Wind. Reite herum und halte die Augen offen.“', ziel: 'ausritt:4' },
    { text: '„Eine Elster? Nein, die nimmt Löffel.“ Sie denkt nach. „Frag bei den Nachbarn herum, wo zuletzt eine Leine leer war. Du hilfst ja sowieso überall, da fällt das nicht auf.“', ziel: 'auftrag:2' },
    { text: 'In der alten Weide sitzt ein Igel in einem Nest aus siebzehn Socken und schläft. Niemand will seine zurück. Frau Petersen strickt aus dem Rest einen Drachen mit Sockenschwanz. „Damit er sieht, wo er hinmuss, wenn ihm kalt ist.“', lohn: { frei: 'bau:drachen', ruf: 5, freund: 1 } } ] },
  { id: 'tw6', wer: 'tamm', ab: 1, titel: 'Post auf dem Wasser', wort: 'Eine Flasche mit Brief treibt den Fluss herunter.', teile: [
    { text: '„Vierzig Jahre Zustellung, aber Flaschenpost hatte ich nie.“ Herr Tamm hält einen nassen Zettel ans Licht. „An alle, die flussabwärts wohnen. Wer das liest, soll einen Gruß zurückschicken. Den Fluss hinauf! Das geht nur zu Pferd.“', ziel: 'ausritt:3' },
    { text: '„Oben an der Quelle sitzt ein Mädchen und wartet seit April auf Antwort.“ Er räuspert sich lange. „Wir schicken ihr mehr als einen Gruß. Ein Boot voller Blumen. Fünfzig Taler für Lack, den Rest mache ich.“', ziel: 'gib_taler:50' },
    { text: 'Das Boot fährt auf einem Pferdewagen flussaufwärts, und ein zweites steht plötzlich vor deinem Stall. „Ich hatte Lack übrig“, sagt Herr Tamm. Im Bug steckt eine Flasche mit einem Zettel: Angekommen.', lohn: { frei: 'bau:blumenboot', ruf: 5, freund: 1 } } ] },
  { id: 'tw7', wer: 'okafor', ab: 1, titel: 'Tag der offenen Tore', wort: 'Alle Höfe im Tal öffnen für einen Tag ihr Tor.', teile: [
    { text: '„Die Kinder dürfen sich einen Hof aussuchen und alles fragen. Letztes Jahr war die häufigste Frage: Wer macht das weg?“ Frau Okafor verteilt Klemmbretter. „Putz deine Pferde. Und überleg dir eine Antwort.“', ziel: 'putzen:5' },
    { text: '„Emma will wissen, ob Pferde träumen. Paul will wissen, was ein Stall kostet. Greta will hier einziehen.“ Sie blättert um. „Zeig ihnen, wie man mit einem Pferd spricht, ohne zu reden. Zwei Übungen am Boden reichen.“', ziel: 'boden:2' },
    { text: 'Greta zieht nicht ein, aber sie lässt ihr Schild da. Die ganze Klasse hat daran geschnitzt, darum hat das Pferd fünf Beine. „Eins ist der Schweif“, sagt Frau Okafor. „Wir haben abgestimmt.“', lohn: { frei: 'bau:hofschild', ruf: 5, freund: 1 } } ] },
  { id: 'tw8', wer: 'hinrichs', ab: 1, titel: 'Ein Stein von jedem Hof', wort: 'Auf dem Dorfplatz entsteht ein Bild aus Steinen.', teile: [
    { text: '„Der Platz hat ein Loch, seit der Kran da war. Teeren ist teuer.“ Hinrichs dreht einen Kiesel zwischen den Fingern. „Meine Frau hat immer gesagt, aus Resten wird das Schönste. Jeder Hof bringt einen Stein. Such dir unterwegs einen aus, der nach dir aussieht.“', ziel: 'ausritt:5' },
    { text: '„Der ist gut. Der hat eine Macke, wie wir alle.“ Er legt ihn zu den anderen. „Drei Leute kommen allein nicht her, der Rücken. Geh mal bei ihnen vorbei und hol die Steine ab.“', ziel: 'auftrag:3' },
    { text: 'Aus der Nähe sind es nur Steine. Von der Kirchturmtreppe aus ist es ein Pferd, das über einen Fluss springt, und mittendrin liegt deiner. „Für dich hab ich ein kleines gelegt“, brummt Hinrichs. „Damit du nicht dauernd auf den Turm musst.“', lohn: { frei: 'bau:mosaik', ruf: 8, freund: 1 } } ] },
];

/** Welche Talwochen dieser Hof beginnen darf, älteste zuerst. */
const talwocheOffen = (s: Spielstand): number[] => !offen(s, 'talwoche') ? [] : TALWOCHEN.map((_, i) => i + 1).filter(n => n <= s.woche.n && !s.fertigeFolgen.includes('tw' + n) && !s.folgen.some(f => f.id === 'tw' + n));
const talwocheLaeuft = (s: Spielstand) => s.folgen.find(f => istTalwoche(f.id));
