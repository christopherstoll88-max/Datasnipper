// Nach und nach: Was der Hof kann, kommt einzeln dazu. Jemand kommt vorbei, erklärt es, und erst dann ist es da.
// Die Sperre gilt in den Regeln, also auch auf dem Server. Stände ohne das Feld „neues“ sind älter und haben alles offen.

/** kann: was schon erklärt wurde. offen: erklärt, aber noch nicht probiert, mit dem Zählerstand von damals. tag, min, n: wann zuletzt und wie oft an diesem Tag. */
interface Spielstand { neues?: Lernstand }
interface Lernstand { kann: string[]; offen: Record<string, number>; tag: number; min: number; n: number }
interface Neuheit {
  id: string; name: string; wer: string; titel: string; text: string; /** So geht es: [Symbol, Satz] */ so: [string, string][]; tipp: string;
  /** Hoftag, ab Stufe 2 Tage seit dem Aufstieg, und Uhrzeit in Minuten */
  tag: number; ab: number; stufe?: number; nach?: string; wenn?: (s: Spielstand) => boolean; warten?: string; /** Nur wo es andere Höfe gibt */ online?: boolean; eilig?: (s: Spielstand) => boolean;
  /** Knöpfe auf dem Weg dorthin, ein Stern am Ende steht für alles Weitere. welt: Gebäude oder Pferd auf dem Hof. */
  weg: string[]; welt?: (s: Spielstand) => string;
  /** Zählt, ob es probiert wurde. Ohne mass genügt es, das Blatt „sieh“ aufzuschlagen. */
  mass?: (s: Spielstand) => number; sieh?: string; beginn?: (s: Spielstand) => void;
}
const st = (k: string) => (s: Spielstand) => s.stat[k] || 0, erstesHaus = (a: Bauart) => (s: Spielstand) => s.bauten.find(b => b.art === a)?.id || '';
/** An welchem Pferd etwas gezeigt wird: am liebsten an diesem, sonst an einem, bei dem es gerade geht. */
const zeigPferd = (lieb: string, geht: (s: Spielstand, p: Pferd) => boolean = () => true) => (s: Spielstand): string => { const l = s.pferde.filter(p => !istFohlen(p)), g = l.filter(p => geht(s, p)); return (g.find(p => p.id === lieb) || g[0] || l.find(p => p.id === lieb) || l[0])?.id || ''; };
const hatFohlen = (s: Spielstand) => s.pferde.some(p => istFohlen(p) && inSchule(p));
const LERNLOHN = 10;

const NEUHEITEN: Neuheit[] = [
  // ---- Bauernhof: die erste Woche
  { id: 'kinder', name: 'Reitstunden', wer: 'okafor', titel: 'Kinder am Zaun', tag: 1, ab: 840, text: '„Seit heute früh wissen einunddreißig Kinder, dass hier wieder Pferde stehen. Ich habe es ihnen nicht gesagt. Es war Plus, das Meerschweinchen, behaupten sie.“ Frau Okafor schiebt jemanden mit Reithelm durchs Tor. „Darf ich?“',
    so: [['brett', 'Unten gibt es jetzt das Brett. Dort steht, wer heute reiten möchte. Kinder kommen jeden Tag ab 14 Uhr.'], ['reiten', 'Tipp auf ein Kind und wähle ein Pferd. Die Reitstunde dauert 45 Minuten.'], ['taler', 'Gut gelaunte Pferde, die gut hören, bringen mehr Taler. Moritz hört noch auf niemanden, nimm Rosalie.']],
    tipp: 'Am Brett steht, wer heute reiten möchte.', weg: ['blatt:brett', 'wahl:brett:heute', 'gast:*', 'stunde:*'], mass: st('stunde'), beginn: s => { if (!s.gaeste.length) gaesteKommen(s); } },
  { id: 'nacht', name: 'Schlafen gehen', wer: 'nachbarin', titel: 'Feierabend', tag: 1, ab: 1080, eilig: s => s.min >= 1080, text: '„Es ist sechs, und du hast Stroh in den Haaren. So sah Adelheid auch immer aus, abends.“ Frau Petersen stellt dir einen Teller auf die Treppe. „Kartoffelsuppe. Morgen ist auch noch ein Tag.“',
    so: [['mond', 'Ab 18 Uhr kannst du schlafen gehen: unten rechts am Mond oder im Bauernhaus.'], ['futter', 'Schau vorher noch einmal nach den Pferden. Über Nacht bekommen sie Hunger und Durst.'], ['stern', 'Geht es ihnen gut, spricht sich das herum und dein Ansehen wächst.']],
    tipp: 'Wenn für heute alles getan ist, tipp auf den Mond.', weg: ['schlafen'], welt: erstesHaus('haus'), mass: s => s.tag },
  { id: 'ziele', name: 'Ziele des Hofs', wer: 'tante', titel: 'Der Zettel am Küchenschrank', tag: 1, ab: 650, text: 'Hinter der Kaffeedose klebt ein Zettel in Adelheids Schrift. „Dach. Dorf. Halle. In dieser Reihenfolge, {n}. Ich habe es andersherum versucht und saß im Regen.“',
    so: [['stern', 'Tipp oben links auf den Stern. Dort steht, was der Hof für die nächste Stufe braucht.'], ['herz', 'Ansehen gibt es für zufriedene Pferde, Reitstunden und alles, was du im Dorf tust.'], ['buch', 'Im Hofbuch daneben steht alles, was dir schon jemand erklärt hat, zum Nachlesen.']],
    tipp: 'Oben links am Stern stehen deine Ziele.', weg: ['ziele'], sieh: 'ziele' },
  { id: 'frei', name: 'Frei reiten', wer: 'tamm', titel: 'Das Hoftor steht offen', tag: 2, ab: 560, wenn: s => s.tag > 5 || s.pferde.some(p => !rittHindernis(s, p.id)), warten: 'sobald ein Pferd ausgeruht ist', text: '„Vierzig Jahre Post, da kennt man jeden Weg. Und alle fangen an deinem Tor an.“ Herr Tamm zieht eine Karte aus der Jacke, die mehr Klebeband ist als Papier. „Nimm sie. Ich weiß ja, wo ich wohne.“',
    so: [['reiten', 'Tipp unten auf „Reiten“ und dann auf „Frei reiten“. Du lenkst selbst und reitest, wohin du willst.'], ['karte', 'Oben rechts ist die Karte. Sie zeigt dir den Weg und alles, was heute im Tal liegt.'], ['huf', `Jeden Tag liegen ${HUFEISEN_AM_TAG} Hufeisen herum, je ${HUFEISEN_TALER} Taler. Für alle zusammen beschlägt Knut zwei Pferde.`], ['heimweg', 'Um halb zehn trägt dich dein Pferd von allein nach Hause.']],
    tipp: 'Sattle ein Pferd und reite durchs Tor hinaus.', weg: ['blatt:reiten', 'wahl:reiten:strecken', 'aufsitzen:*'], mass: s => s.ritt ? 1 : 0 },
  { id: 'heu', name: 'Heu machen', wer: 'hinrichs', titel: 'Das Gras steht hoch', tag: 2, ab: 900, wenn: s => !nass(s) && s.wetter !== 'schnee' || s.tag > 6, eilig: s => s.tag > 1 && s.heu <= 3 && s.min >= 480 && !nass(s) && s.wetter !== 'schnee', text: 'Bauer Hinrichs zählt deine Heuballen. Dann zählt er noch einmal, es werden nicht mehr. „Und dahinten steht dir das Gras bis zum Knie. Bei mir hieße das Winterfutter. Bei dir heißt es Aussicht.“',
    so: [['heu', 'Jedes Füttern kostet einen Ballen Heu. Oben siehst du, wie viele noch da sind.'], ['misten', 'Tipp auf die Heuwiese und auf „Heu machen“. Das bringt acht Ballen.'], ['regen', 'Danach wächst das Gras drei Tage nach. Bei Regen und Schnee wird nicht gemäht.']],
    tipp: 'Tipp auf die Heuwiese und mach Heu.', weg: ['tu:maehen:*'], welt: erstesHaus('wiese'), mass: st('maehen') },
  { id: 'boden', name: 'Bodenarbeit', wer: 'nachbarin', titel: 'Moritz hat eine Meinung', tag: 3, ab: 480, text: '„Moritz hat heute früh deine Schubkarre umgeworfen. Dreimal. Beim dritten Mal hat er sich umgesehen, ob ich auch gucke.“ Frau Petersen hält dir einen Strick hin. „Der ist nicht böse. Dem hat nur nie jemand gesagt, was er soll.“',
    so: [['boden', 'Bei jedem Pferd gibt es jetzt „Bodenarbeit“. Ihr übt am Strick, 40 Minuten lang.'], ['stern', 'Das bringt vor allem Gehorsam. Was ein Pferd kann, steht weiter unten im selben Blatt.'], ['reiten', 'Ab Gehorsam 25 lässt Moritz dich reiten, ab 40 auch die Kinder.']],
    tipp: 'Tipp auf {p} und mach Bodenarbeit.', weg: ['pferd:{p}', 'wahl:pferd:pflege', 'tu:boden:{p}'], welt: zeigPferd('p2', (s, p) => !hindernis(s, 'boden', p.id)), mass: st('boden') },
  { id: 'dach', name: 'Stalldach', wer: 'hinrichs', titel: 'Es tropft', tag: 3, ab: 780, wenn: s => s.taler >= STALL_PREIS || s.tag > 5, text: '„Den Eimer in der dritten Box wollte ich dir ausleeren. Da saß eine Ente drin.“ Hinrichs schaut durch das Loch im Dach in den Himmel. „Ich hab sie sitzen lassen. Sie wirkte zufrieden.“',
    so: [['bauen', `Tipp auf den Stall und auf „Stall instand setzen“. Das kostet ${STALL_PREIS} Taler.`], ['mond', 'Die Zimmerleute kommen über Nacht, am Morgen ist das Dach dicht.'], ['pferde', 'Dann gibt es drei Boxen, also Platz für ein weiteres Pferd. Und auf Adelheids Zettel ist der erste Punkt erledigt.']],
    tipp: 'Tipp auf den Stall und bestell die Zimmerleute.', weg: ['stallrep:*'], welt: erstesHaus('stall'), mass: s => s.bauten.some(b => b.art === 'stall' && (b.ok || b.arbeit)) ? 1 : 0 },
  { id: 'bestellen', name: 'Bestellen', wer: 'tamm', titel: 'Drei Nummern', tag: 4, ab: 480, eilig: s => s.tag > 1 && s.heu < 2 && s.min >= 420, text: '„In vierzig Jahren habe ich mir drei Nummern gemerkt: Futterhändler, Hufschmied, Tierärztin. Die von meiner Schwester steht auf einem Zettel.“ Herr Tamm schreibt sie dir ans Brett.',
    so: [['bestellen', `Am Brett gibt es den Reiter „Bestellen“. Fünf Ballen Heu kosten ${HEU_KAUF * 5} Taler und sind sofort da.`], ['huf', 'Knut macht alle Hufe, Dr. Aydin behandelt kranke Pferde. Beide kommen am nächsten Morgen.'], ['taler', 'Heu, das zu viel ist, nimmt der Futterhändler zurück.']],
    tipp: 'Am Brett kannst du jetzt bestellen.', weg: ['blatt:brett', 'wahl:brett:bestellen'], sieh: 'brett:bestellen' },
  { id: 'auftrag', name: 'Aufträge der Nachbarn', wer: 'hinrichs', titel: 'Ein Zettel am Brett', tag: 5, ab: 540, text: '„Früher hing am Brett immer was. Kuh weg, Zaun kaputt, suche Kartenspieler.“ Hinrichs pinnt einen Zettel an und tritt einen Schritt zurück. „So. Jetzt sieht das hier wieder nach Nachbarschaft aus.“',
    so: [['brief', 'Am Brett hängen jetzt Aufträge: ein Pferd bewegen, bei einem Fohlen helfen, Heu liefern.'], ['taler', 'Der Lohn steht auf dem Zettel. Ansehen gibt es dazu.'], ['uhr', 'Kein Zettel verfällt. Fast jeden Morgen kommt einer nach, bis drei dort hängen.']],
    tipp: 'Am Brett wartet ein Auftrag.', weg: ['blatt:brett', 'wahl:brett:heute', 'tu:auftrag:*'], mass: st('auftrag'), beginn: s => { if (!s.auftraege.length) neuerAuftrag(s); } },
  { id: 'kraulen', name: 'Kraulen', wer: 'nachbarin', titel: 'Die Stelle', tag: 6, ab: 600, text: '„Rosalie hat eine Stelle, wenn du die erwischst, fängt sie an zu schielen.“ Frau Petersen senkt die Stimme. „Adelheid kannte sie. Mir hat sie es nie verraten. Vierzig Jahre Nachbarin, und dann so was.“',
    so: [['herz', 'Beim Pferd gibt es jetzt den Reiter „Wesen“. Tipp auf Stirn, Ohren, Mähne oder Bauch und kraule.'], ['hand', 'Jedes Pferd mag eine Stelle am liebsten. Was es sagt, bringt dich näher heran.'], ['uhr', 'Zweimal am Tag, dann hat ein Pferd genug davon. Es bringt Laune und Bindung.']],
    tipp: 'Kraule {p}. Welche Stelle ist die liebste?', weg: ['pferd:{p}', 'wahl:pferd:wesen', 'wahl:wesen:kraulen', 'kraulen:*'], welt: zeigPferd('p1', (s, p) => nochKraulen(s, p) > 0), mass: st('kraulen') },
  { id: 'geschichten', name: 'Geschichten im Dorf', wer: 'okafor', titel: 'Du kennst sie alle noch nicht', tag: 7, ab: 480, text: '„Eine Woche hier und noch mit niemandem richtig geredet?“ Frau Okafor schüttelt den Kopf. „Im Dorf hat jeder etwas auf dem Herzen. Manche seit vierzig Jahren. Ich sage einfach mal Bescheid, dass du zuhörst.“',
    so: [['blase', 'Unten gibt es jetzt „Dorf“. Ab und zu klopft jemand an und erzählt etwas.'], ['haken', 'Meist hilfst du dabei: ein Ritt, ein paar Ballen Heu, etwas Geduld. Was fehlt, steht im Dorf-Blatt.'], ['geschenk', 'Dafür gibt es Taler, Ansehen und Dinge, die man nicht kaufen kann.']],
    tipp: 'Unter „Dorf“ stehen die Geschichten, die gerade laufen.', weg: ['blatt:dorf', 'wahl:dorf:geschichten'], sieh: 'dorf:geschichten', beginn: s => { s.folgeTag = Math.min(s.folgeTag, s.tag - 9); folgeStart(s); } },
  // ---- Bauernhof: die zweite Woche
  { id: 'bauen', name: 'Gebäude', wer: 'hinrichs', titel: 'Bretter von damals', tag: 8, ab: 480, text: '„Hinter meiner Scheune liegen Bretter für dich. Adelheid hat sie bestellt und nie abgeholt, 1987 war das. Ich hab sie zweimal gestrichen, damit sie frisch aussehen.“',
    so: [['bauen', 'Unten gibt es jetzt „Bauen“. Such dir etwas aus, zieh es an eine freie Stelle und tipp auf „Bauen“.'], ['mond', 'Gebäude werden über Nacht fertig.'], ['wasser', 'Gut für den Anfang: eine Wasserstelle, dann trinken die Pferde auf der Koppel selbst. Oder ein Misthaufen, dann geht das Misten schneller.']],
    tipp: 'Unter „Bauen“ stehen die ersten Gebäude.', weg: ['blatt:bauen', 'wahl:bauen:bauten', 'wahl:baugruppe:stall', 'setz:*', 'setzja'], mass: s => s.bauten.length },
  { id: 'gold', name: 'Goldhufeisen', wer: 'nachbarin', titel: 'Was im Schuppen hängt', tag: 9, ab: 540, text: '„Goldene Hufeisen gab es hier früher für alles, was besonders war. Ein Dreibeinrennen. Eine Hochzeit. Einmal für einen Kürbis.“ Frau Petersen legt dir zwei in die Hand. „Verkaufen kann man die nicht. Aber der Zimmermann nimmt sie.“',
    so: [['gold', 'Goldhufeisen stehen jetzt oben neben den Talern.'], ['blitz', 'Auf einer Baustelle macht „Turbo“ für ein Goldhufeisen alles sofort fertig.'], ['truhe', 'Farben und besondere Sättel gibt es auch dafür. Alles Weitere steht im Menü unter „Shop“.']],
    tipp: 'Im Menü unter „Shop“ steht, was man damit anfängt.', weg: ['blatt:menue', 'wahl:menue:shop'], sieh: 'menue:shop', beginn: s => { s.gold += 2; } },
  { id: 'markt', name: 'Pferdemarkt', wer: 'hinrichs', titel: 'Mittwoch ist Markt', tag: 10, ab: 420, wenn: s => wochentag(s) === 2, warten: 'am Mittwoch', text: '„Mittwochs ist Pferdemarkt. Ich geh immer nur gucken.“ Hinrichs steht in Sonntagshosen am Tor. „Elf Kühe hab ich so gekauft. Beim Gucken.“',
    so: [['pferde', 'Unten gibt es jetzt „Pferde“: alle, die bei dir wohnen, und der Markt.'], ['markt', 'Jeden Mittwoch stehen dort neue Pferde. Rasse, Charakter und Anlagen sind bei jedem anders.'], ['hof', 'Wer eins kauft, braucht eine freie Box. Eilig ist es nicht, der Markt kommt jede Woche.']],
    tipp: 'Unter „Pferde“ siehst du, wer heute auf dem Markt steht.', weg: ['blatt:pferde', 'wahl:pferde:markt'], sieh: 'pferde:markt', beginn: s => { if (wochentag(s) === 2 && !s.markt.length) { if (s.stufe === 1) marktTag(s); else marktAusbau(s); } } },
  { id: 'funde', name: 'Fundstücke', wer: 'tamm', titel: 'Augen auf', tag: 11, ab: 600, nach: 'frei', text: '„Man glaubt nicht, was die Leute alles verlieren. Handschuhe, Löffel, einmal ein Gebiss. Das habe ich zugestellt.“ Herr Tamm klopft auf deine Satteltasche. „Da passen zwei Sachen am Tag hinein.“',
    so: [['truhe', 'Im Tal liegen jetzt Fundstücke. Beim freien Reiten siehst du sie auf der Karte.'], ['sprung', 'Reite nah heran, dann steckst du sie ein. Manche liegen hinter einer Hecke oder einem Stamm, da braucht es ein Pferd, das springt.'], ['buch', 'Was du findest, steht im Dorf-Blatt unter „Funde“. Wer alle fünf Stücke einer Gegend hat, bekommt ein Blatt aus Adelheids Tagebuch.']],
    tipp: 'Reite hinaus und such das erste Fundstück.', weg: ['blatt:reiten', 'wahl:reiten:strecken', 'aufsitzen:*'], mass: s => s.funde.length, beginn: s => { s.heute.liegt = legeFunde(s); } },
  { id: 'kalender', name: 'Hofkalender und Aufgaben', wer: 'nachbarin', titel: 'Sechsundneunzig Türen', tag: 12, ab: 480, text: '„Den hat Adelheid jedes Jahr gebastelt. Sechsundneunzig Türen, weil ihr vierundzwanzig zu wenig waren.“ Frau Petersen hängt ihn neben das Brett. „Schummeln geht nicht. Ich habe es versucht.“',
    so: [['brett', 'Am Brett stehen jetzt kleine Aufgaben, zum Beispiel zwei Pferde putzen. Jede bringt Taler.'], ['kalender', 'Vier erledigte Aufgaben öffnen eine Tür im Reiter „Kalender“. Was dahinter steckt, steht schon dran.'], ['uhr', 'Keine Aufgabe und keine Tür verfällt. Eine Aufgabe am Tag darfst du tauschen.']],
    tipp: 'Schau dir am Brett den Kalender an.', weg: ['blatt:brett', 'wahl:brett:kalender'], sieh: 'brett:kalender', beginn: s => neueAufgaben(s, 2) },
  { id: 'leute', name: 'Dorfplatz und Leute', wer: 'tamm', titel: 'Komm mal mit', tag: 13, ab: 600, nach: 'geschichten', text: '„Im Dorf fragen sie, ob du stumm bist. Ich habe gesagt, du bist fleißig.“ Herr Tamm setzt die Mütze auf. „Komm vorbei und sag guten Tag. Mehr braucht es hier nicht.“',
    so: [['dorf', 'Zum Dorfplatz geht es über „Dorf“ und „Menschen“, oder du reitest hin und sitzt dort ab.'], ['blase', 'Tipp jemanden an und rede. Wer wo ist, hängt von Tag, Uhrzeit und Wetter ab.'], ['herz', 'Wer oft kommt und kleine Gefallen erledigt, gewinnt Freunde. Die erzählen mehr und schenken gern.']],
    tipp: 'Geh auf den Dorfplatz und sprich jemanden an.', weg: ['blatt:dorf', 'wahl:dorf:menschen', 'platz'], mass: st('ansprechen') },
  { id: 'zeug', name: 'Sattelkammer', wer: 'tante', titel: 'Der Schlüssel im Stiefel', tag: 14, ab: 540, text: 'In Adelheids linkem Reitstiefel steckt ein Schlüssel, daran ein Zettel: „Für die Truhe in der Sattelkammer. Falls du ihn suchst, {n}: Er ist im rechten.“',
    so: [['sattel', 'Beim Pferd gibt es jetzt den Reiter „Sattel“: Sättel, Trensen, Schabracken, Gamaschen, Halfter.'], ['frisur', 'Auch Mähne und Schweif kannst du dort frisieren.'], ['taler', 'Vieles gibt es für Taler, manches verdient man sich. Schneller macht kein Teil ein Pferd, nur schöner.']],
    tipp: 'Sieh dir beim Pferd die Sattelkammer an.', weg: ['pferd:{p}', 'wahl:pferd:zeug'], welt: zeigPferd('p1'), sieh: 'pferd:zeug' },
  // ---- Bauernhof: ab der dritten Woche
  { id: 'leckerli', name: 'Leckerli', wer: 'nachbarin', titel: 'Der Korb', tag: 15, ab: 540, nach: 'kraulen', text: '„Ich habe Hagebutten übrig, und mein Mann isst keine. Der isst nichts, was einen Kern hat.“ Frau Petersen hebt das Tuch vom Korb. Äpfel, Möhren, Bananen, Kekse, Minze. „Probier aus, wer was mag. Und wer was ausspuckt.“',
    so: [['apfel', 'Unter „Wesen“ gibt es jetzt „Leckerli“, sechs Sorten für ein paar Taler.'], ['herz', 'Jedes Pferd hat eine Lieblingssorte und eine, die es gar nicht mag. Beides findest du durch Probieren heraus.'], ['uhr', 'Zweimal am Tag, sonst gibt es Bauchweh.']],
    tipp: 'Gib einem Pferd ein Leckerli.', weg: ['pferd:{p}', 'wahl:pferd:wesen', 'wahl:wesen:naschen', 'leckerli:*'], welt: zeigPferd('p1', (s, p) => nochNaschen(s, p) > 0), mass: st('leckerli') },
  { id: 'strecken', name: 'Kurze Ausritte', wer: 'tamm', titel: 'Meine alten Touren', tag: 16, ab: 540, nach: 'frei', text: '„Die Dorfrunde kannst du inzwischen im Schlaf, dein Pferd auch. Ich habe dir meine anderen Touren aufgeschrieben. Buchenwald, Flussauen, Nebelmoor. Beim Moor bitte die Bohlen benutzen, ich weiß, wovon ich rede.“',
    so: [['karte', 'Unter „Reiten“ stehen jetzt feste Strecken. Jede dauert eine Stunde, weitere kommen mit der Hofstufe.'], ['truhe', 'Auch hier liegt manchmal ein Fundstück am Weg, bei Nebel öfter.'], ['wald', 'Manche Pferde sind im Wald lieber als im Dorf. Das merkst du beim Reiten.']],
    tipp: 'Reite eine der neuen Strecken.', weg: ['blatt:reiten', 'wahl:reiten:strecken', 'tu:ausritt:*:wald'], mass: s => Object.keys(STRECKEN).filter(x => x !== 'dorf').reduce((a, x) => a + (s.stat['strecke_' + x] || 0), 0) },
  { id: 'parcours', name: 'Turnierwiese', wer: 'hinrichs', titel: 'Meine schlechteste Wiese', tag: 17, ab: 540, nach: 'frei', text: '„Am Bach hab ich eine Wiese, da wächst nichts außer Disteln und guter Laune. Früher standen da Hindernisse.“ Hinrichs zeigt mit der ganzen Hand. „Knut hat sie wieder aufgestellt. Ich hab eins getestet. Zu Fuß. Frag nicht.“',
    so: [['parcours', 'Unter „Reiten“ geht es jetzt zur Turnierwiese. Jede Woche steht dort ein neuer Parcours.'], ['sprung', 'Reite die Hindernisse der Reihe nach an und tipp zum Springen. Ein Abwurf kostet Zeit.'], ['taler', `Mitreiten bringt ${WOCHENLOHN[0][0]} Taler, unter der Vorgabezeit ${WOCHENLOHN[1][0]}, ohne Fehler ${WOCHENLOHN[2][0]}. Du darfst es so oft versuchen, wie du magst.`]],
    tipp: 'Reite den Parcours der Woche.', weg: ['blatt:reiten', 'wahl:reiten:strecken', 'blatt:parcours', 'wahl:parcours:woche', 'kurs:*', 'kursritt:*'], mass: st('parcours') },
  { id: 'tal', name: 'Andere Höfe und Grüße', wer: 'tamm', titel: 'Licht im Tal', tag: 18, ab: 480, online: true, text: '„Drüben brennt wieder Licht. Und dahinter auch.“ Herr Tamm zählt an den Fingern ab. „Du bist hier nicht der einzige Hof, auf dem jemand neu angefangen hat. Schreib ihnen mal. Ich trage auch noch aus, wenn man mich lässt.“',
    so: [['tal', 'Unten gibt es jetzt „Tal“. Dort stehen die Höfe der anderen Spielerinnen und Spieler.'], ['hof', 'Du kannst sie besuchen und dir ansehen, wie sie bauen und welche Pferde sie haben.'], ['brief', 'Eine Karte kostet nichts, Möhren und Heu freuen die Pferde drüben. Was für dich ankommt, liegt auch dort.']],
    tipp: 'Unter „Tal“ stehen die anderen Höfe.', weg: ['blatt:tal', 'wahl:tal:hoefe'], sieh: 'tal' },
  { id: 'freiarbeit', name: 'Freiarbeit', wer: 'nachbarin', titel: 'Ohne Strick', tag: 19, ab: 600, nach: 'boden', text: '„Adelheid ging über den Hof, und Silberpfeil ging hinterher. Kein Strick, kein Halfter. Beim Bäcker hat er draußen gewartet.“ Frau Petersen nimmt dir den Strick aus der Hand. „Probier es mal ohne.“',
    so: [['freiarbeit', 'Beim Pferd gibt es jetzt „Freiarbeit“, 30 Minuten ohne Strick.'], ['herz', 'Zeig mit deiner Stellung, wohin es gehen soll, und lass dem Pferd Zeit. Das bringt viel Bindung.'], ['pferde', 'Wer oft übt, dem folgt das Pferd irgendwann über den ganzen Hof.']],
    tipp: 'Versuch Freiarbeit mit {p}.', weg: ['pferd:{p}', 'wahl:pferd:pflege', 'tu:freiarbeit:{p}'], welt: zeigPferd('p1', (s, p) => !hindernis(s, 'freiarbeit', p.id)), mass: st('freiarbeit') },
  { id: 'garderobe', name: 'Figur und Stallfarben', wer: 'okafor', titel: 'Klassenfoto', tag: 20, ab: 540, text: '„Am Freitag ist Klassenfoto, und die Kinder wollen dich drauf haben. Mit Pferd.“ Frau Okafor mustert dich freundlich von unten bis oben. „Vielleicht vorher einmal in den Spiegel?“',
    so: [['kamm', 'Im Menü kannst du jetzt deine Figur umziehen und frisieren, so oft du willst.'], ['halfter', 'Unter „Stallfarben“ bekommen alle Pferde Halfter und Schabracken in deiner Farbe.'], ['geschenk', 'Neue Farben und Hüte stecken im Hofkalender und in den Geschichten des Dorfs.']],
    tipp: 'Im Menü wartet der Spiegel.', weg: ['blatt:menue', 'wahl:menue:figur'], sieh: 'menue:figur' },
  { id: 'talwoche', name: 'Talwoche', wer: 'tamm', titel: 'Diese Woche im Tal', tag: 21, ab: 480, online: true, nach: 'tal', wenn: s => TALWOCHEN.some((_, i) => i + 1 <= s.woche.n), warten: 'sobald die Talwoche beginnt', text: '„Einmal in der Woche macht das ganze Tal zusammen etwas. Letztes Mal war es ein Wegweiser. Das Mal davor eine Tafel, die war zu lang.“ Herr Tamm hängt einen Zettel ans Tor. „Wer mitmacht, ist dabei. So einfach ist das.“',
    so: [['kalender', 'Im Tal-Blatt gibt es jetzt „Talwoche“. Jede Woche erzählt dort eine neue Geschichte in drei Teilen.'], ['haken', 'Tipp auf „Mitmachen“ und erledige, was gebraucht wird: reiten, putzen, helfen.'], ['geschenk', 'Am Ende bekommt dein Hof ein Stück, das es nirgends zu kaufen gibt. Frühere Wochen kannst du nachholen.']],
    tipp: 'Schau, was diese Woche im Tal los ist.', weg: ['blatt:tal', 'wahl:tal:woche'], sieh: 'tal:woche' },
  { id: 'schmuck', name: 'Schmuck für den Hof', wer: 'nachbarin', titel: 'Geranien', tag: 22, ab: 480, nach: 'bauen', text: '„Der Hof ist ordentlich. Ordentlich ist das, was man sagt, wenn einem sonst nichts einfällt.“ Frau Petersen drückt dir einen Topf in die Hand. „Fang mit Geranien an. Der Rest kommt von allein.“',
    so: [['bauen', 'Unter „Bauen“ gibt es jetzt „Schmuck“: Blumen, Bänke, Laternen, Bäume.'], ['stern', 'Schmuck steht sofort. Je schöner der Hof, desto besser die Laune der Pferde und dein Ansehen.'], ['geschenk', 'Geschenke aus Kalender und Geschichten stehen auch hier und kosten nichts.']],
    tipp: 'Stell etwas Schönes auf den Hof.', weg: ['blatt:bauen', 'wahl:bauen:bauten', 'wahl:baugruppe:schmuck', 'setz:blumen', 'setzja'], mass: s => s.bauten.filter(b => BAUTEN[b.art].deko).length },
  { id: 'fragen', name: 'Beobachten und Fragen', wer: 'nachbarin', titel: 'Vom Küchenfenster aus', tag: 23, ab: 600, nach: 'kraulen', text: '„Ich spioniere nicht, ich koche. Das Fenster ist zufällig da.“ Frau Petersen wird ein bisschen rot. „Aber wenn du wissen willst, wer bei welchem Wetter draußen steht und wo es wem gefällt: Eine Frage am Tag, dann muss ich an den Herd.“',
    so: [['blase', 'Unter „Wesen“ kannst du Frau Petersen jetzt fragen, einmal am Tag.'], ['fernglas', 'Unter „Draußen“ siehst du einem Pferd auf der Koppel zu. Das verrät, welches Wetter es mag.'], ['herz', 'Kennst du ein Pferd durch und durch, macht ihm alles mehr Freude, was es mag.']],
    tipp: 'Sieh nach, was du über {p} noch nicht weißt.', weg: ['pferd:{p}', 'wahl:pferd:wesen', 'wahl:wesen:fragen'], welt: zeigPferd('p1'), sieh: 'pferd:wesen:fragen' },
  { id: 'kursbau', name: 'Eigene Parcours bauen', wer: 'hinrichs', titel: 'Der Schuppen an der Wiese', tag: 24, ab: 540, nach: 'parcours', text: '„Im Schuppen liegen vierundzwanzig Hindernisse. Knut hat eins gebaut, das sieht aus wie meine Schwiegermutter.“ Hinrichs überlegt. „Da ist noch jedes Pferd drüber. Freiwillig.“',
    so: [['bauen', 'Auf der Turnierwiese gibt es jetzt „Eigene“. Zieh Hindernisse an ihren Platz, dreh sie und stell die Höhe ein.'], ['stern', 'Reite deinen Parcours einmal ohne Fehler, dann kannst du ihn für das ganze Tal freigeben.'], ['pokal', 'Unter „Vorbilder“ und „Aus dem Tal“ reitest du, was andere gebaut haben, und misst dich mit ihren Zeiten.']],
    tipp: 'Bau deinen ersten Parcours.', weg: ['blatt:reiten', 'wahl:reiten:strecken', 'blatt:parcours', 'wahl:parcours:eigene', 'kursneu:*'], mass: s => s.parcours?.entwurf.length || 0 },
  { id: 'gemeinsam', name: 'Gemeinsame Ziele und Vereine', wer: 'okafor', titel: 'Alle zusammen', tag: 25, ab: 480, online: true, nach: 'tal', text: '„Der Dorfplatz hatte einen Brunnen. Jetzt hat er eine Pfütze.“ Frau Okafor rollt einen Plan aus, gemalt mit Wachsstiften. „Allein schafft das kein Hof. Aber wenn jeder tut, was er sowieso tut, reicht es.“',
    so: [['herz', 'Im Tal-Blatt gibt es jetzt „Gemeinsam“. Jede erledigte Arbeit auf jedem Hof zählt dort mit.'], ['geschenk', 'Ist ein Ziel erreicht, steht es für alle auf dem Dorfplatz, und du holst dir deinen Dank ab.'], ['team', 'Dort trittst du auch einem Reitverein bei. Er sammelt die Taten seiner Mitglieder.']],
    tipp: 'Schau, woran das Tal gerade zusammen baut.', weg: ['blatt:tal', 'wahl:tal:ziele'], sieh: 'tal:ziele' },
  { id: 'herde', name: 'Herde und Boxen', wer: 'nachbarin', titel: 'Wer mit wem', tag: 26, ab: 600, nach: 'kraulen', text: '„Moritz hat die halbe Nacht gegen die Wand geklopft. Rosalie hat zurückgeklopft. Ich glaube, die haben ein System.“ Frau Petersen gähnt. „Schau dir mal an, wer neben wem stehen will.“',
    so: [['pferde', 'Unter „Wesen“ gibt es jetzt „Herde“: Freundschaften, Rangfolge und die Nachbarn im Stall.'], ['tor', 'Pferde lernen sich kennen, wenn sie zusammen auf der Koppel stehen.'], ['herz', 'Ein Freund in der Nachbarbox macht jede Nacht gute Laune. Boxen tauschst du mit einem Tipp.']],
    tipp: 'Sieh dir an, wen {p} mag.', weg: ['pferd:{p}', 'wahl:pferd:wesen', 'wahl:wesen:herde'], welt: zeigPferd('p1'), sieh: 'pferd:wesen:herde' },
  { id: 'erfolge', name: 'Erfolge', wer: 'nachbarin', titel: 'Die Kerben im Türrahmen', tag: 27, ab: 480, nach: 'geschichten', text: '„Siehst du die Kerben im Türrahmen? Eine für jedes Mal, wenn Adelheid etwas geschafft hatte.“ Frau Petersen fährt mit dem Daumen darüber. „Ich habe bei dir schon mal mitgezählt.“',
    so: [['erfolge', 'Im Dorf-Blatt stehen jetzt deine Erfolge, große und kleine.'], ['gold', 'Jeder bringt ein Goldhufeisen. Was du schon geschafft hast, zählt sofort.']],
    tipp: 'Unter „Dorf“ stehen deine Erfolge.', weg: ['blatt:dorf', 'wahl:dorf:erfolge'], sieh: 'dorf:erfolge' },
  { id: 'rang', name: 'Rangliste', wer: 'tamm', titel: 'Am Stammtisch', tag: 28, ab: 480, online: true, nach: 'tal', text: '„Am Stammtisch streiten sie, wer das beste Pferd im Tal hat. Ich habe gesagt, das kann man nachsehen. Da war es erst mal still.“',
    so: [['pokal', 'Im Tal-Blatt gibt es jetzt die Rangliste: Pferde, Schlösser, Funde, Taten und Vereine.'], ['froh', 'Es geht dabei um nichts außer um die Ehre.']],
    tipp: 'Schau, wo dein Hof steht.', weg: ['blatt:tal', 'wahl:tal:rang'], sieh: 'tal:rang' },
  { id: 'umbau', name: 'Versetzen und Abreißen', wer: 'hinrichs', titel: 'Das steht da falsch', tag: 29, ab: 480, nach: 'bauen', text: '„Ich will ja nichts sagen.“ Hinrichs sagt dann doch etwas. „Aber die Heuwiese stünde drüben besser. Ich hab einen Trecker und nichts vor.“',
    so: [['plan', 'Tipp ein Gebäude an: Mit „Versetzen“ zieht es um, das kostet nichts.'], ['taler', 'Beim Abreißen kommt die Hälfte des Preises zurück. Der Stall, in dem Pferde stehen, bleibt.']],
    tipp: 'Tipp ein Gebäude an und versetze es.', weg: ['versetz:*', 'setzja'], welt: erstesHaus('wiese'), sieh: 'bau', mass: st('versetzt') },
  // ---- Reiterhof
  { id: 'runde', name: 'Stallrunde', wer: 'nachbarin', titel: 'Einmal rundherum', stufe: 2, tag: 0, ab: 420, text: '„Ein Reiterhof, und du fütterst immer noch jedes Pferd einzeln?“ Frau Petersen klappert mit zwei Eimern. „Ich zeig dir, wie Adelheid das gemacht hat. Mit Schwung und einer Schubkarre.“',
    so: [['futter', 'Tipp auf den Stall: Mit der „Stallrunde“ fütterst und tränkst du alle auf einmal, in 30 Minuten.'], ['tor', '„Alle raus oder rein“ bringt die ganze Herde auf die Koppel oder zurück.'], ['heu', 'Jedes hungrige Pferd braucht auch hier einen Ballen Heu.']],
    tipp: 'Tipp auf den Stall und mach eine Stallrunde.', weg: ['tu:runde:*'], welt: erstesHaus('stall'), mass: st('runde') },
  { id: 'team', name: 'Team', wer: 'nachbarin', titel: 'Drei Bewerbungen und ein Kuchen', stufe: 2, tag: 1, ab: 480, text: '„An deinem Tor hängen Bewerbungen. Eine ist mit Kaffee geschrieben, glaube ich.“ Frau Petersen reicht sie dir. „Such dir Hilfe, {n}. Adelheid hat das zu spät gemacht.“',
    so: [['team', 'Am Brett gibt es jetzt „Team“. Jeden Montag kommen neue Bewerbungen.'], ['taler', 'Pflegerinnen versorgen die Pferde, Reitlehrer geben Unterricht. Dafür bekommen sie jeden Abend Gehalt.'], ['froh', 'Achte auf die Laune im Team. Wer unzufrieden ist, kündigt. Eine Prämie hilft.']],
    tipp: 'Am Brett hängen die Bewerbungen.', weg: ['blatt:brett', 'wahl:brett:team'], sieh: 'brett:team', beginn: s => { if (!s.bewerber.length) neueBewerber(s); } },
  { id: 'turnier', name: 'Turniere', wer: 'mira', titel: 'Samstag, zehn Uhr', stufe: 2, tag: 1, ab: 420, wenn: s => wochentag(s) === 5, warten: 'am Samstag', text: '„Du bist also der neue Hof.“ Die Frau am Tor hat eine Schleife in jeder Tasche. „Mira Falkenberg. Samstags ist Turnier. Ich gewinne fast immer.“ Sie verzieht das Gesicht. „Fast. Ein schreckliches Wort.“',
    so: [['turnier', 'Unter „Reiten“ gibt es jetzt „Turnier“. Gestartet wird samstags, höchstens zweimal.'], ['stern', 'Springen, Dressur oder Gelände: Die Eignung des Pferds zählt, dazu Laune, Bindung und dein Ritt.'], ['pokal', 'Die ersten drei bekommen Preisgeld und eine Schleife. Eine Schleife steht auch auf deiner Zielliste.']],
    tipp: 'Melde ein Pferd für das Dorfturnier an.', weg: ['blatt:reiten', 'wahl:reiten:turnier', 'tu:turnier:*'], mass: st('turnier') },
  { id: 'einst', name: 'Einsteller', wer: 'tamm', titel: 'Eine Dame mit Koffer und Pferd', stufe: 2, tag: 0, ab: 420, wenn: s => fertig(s, 'estall'), warten: 'sobald der Einstellerstall steht', text: '„Vor deinem Tor steht jemand mit einem Pferd und fragt, was eine Box kostet.“ Herr Tamm strahlt. „Ich habe gesagt: Frühstück extra. War das richtig?“',
    so: [['hof', 'Im Einstellerstall mieten andere Leute Boxen für ihre Pferde. Neue Kunden kommen über Nacht.'], ['pferde', 'Tipp auf den Einstellerstall und versorge einmal am Tag alle zusammen, 40 Minuten.'], ['taler', 'Jede Box bringt jeden Abend Miete. Wer vergessen wird, zieht aus. Paddock, Waschplatz und Stübchen machen Kunden zufriedener.']],
    tipp: 'Versorge das erste Einstellpferd.', weg: ['tu:einstell:*'], welt: erstesHaus('estall'), mass: st('einstell'), beginn: s => { if (!s.einsteller.length) einstellerKommt(s); } },
  { id: 'kunst', name: 'Können und Lektionen', wer: 'jule', titel: 'Der kann das bestimmt', stufe: 2, tag: 4, ab: 480, text: '„Ich hab ein Buch gefunden, da steht, wie man einem Pferd das Verbeugen beibringt.“ Jule hält es verkehrt herum. „Rosalie hat die Bilder schon angeguckt. Seite zwölf fand sie blöd.“',
    so: [['stern', 'Beim Pferd gibt es jetzt den Reiter „Können“ mit allen Werten und acht Lektionen.'], ['herz', 'Für den Anfang braucht ein Pferd Bindung 30 und etwas Rittigkeit. Jede Übung bringt es weiter, bei 100 sitzt die Lektion.'], ['boden', 'Rittigkeit wächst beim Reiten und bei der Bodenarbeit.']],
    tipp: 'Sieh nach, was deine Pferde lernen können.', weg: ['pferd:{p}', 'wahl:pferd:koennen'], welt: zeigPferd('p1'), sieh: 'pferd:koennen' },
  { id: 'fest', name: 'Feste', wer: 'okafor', titel: 'Ein Grund zum Feiern', stufe: 2, tag: 6, ab: 480, text: '„Mein Kollegium hat abgestimmt: Dein Hof braucht ein Fest. Das Kollegium bin ich, aber es war knapp.“ Frau Okafor hat schon eine Girlande dabei.',
    so: [['geschenk', 'Am Brett stehen jetzt Feste. Jede Jahreszeit hat ihr eigenes, gefeiert wird in der zweiten Woche.'], ['taler', 'Ein Fest kostet erst etwas und dauert vier Stunden. Dann kommen Gäste, Taler und Ansehen.'], ['uhr', 'Zwischen zwei Festen sollten drei Tage liegen, sonst kommt nur das halbe Dorf.']],
    tipp: 'Am Brett steht, welches Fest als Nächstes geht.', weg: ['blatt:brett', 'wahl:brett:heute'], sieh: 'brett:heute' },
  { id: 'buch', name: 'Zuchtbuch und Verkauf', wer: 'aydin', titel: 'Papiere, bitte', stufe: 2, tag: 8, ab: 480, text: 'Dr. Aydin klappt auf der Motorhaube einen Ordner auf und schläft kurz im Stehen ein. „Hm? Ja. Jedes Pferd braucht Papiere. Wer die Mutter war, wer der Vater, wie es heißt. Moritz ist hier als Moritz eingetragen, mit Ausrufezeichen.“',
    so: [['buch', 'Beim Pferd gibt es jetzt den Reiter „Zuchtbuch“ mit Farbe, Abzeichen und Eltern.'], ['brief', 'Dort kannst du ein Pferd umbenennen.'], ['taler', 'Und du kannst es verkaufen. Rosalie und Moritz gehören zur Familie, die bleiben.']],
    tipp: 'Schlag das Zuchtbuch von {p} auf.', weg: ['pferd:{p}', 'wahl:pferd:buch'], welt: zeigPferd('p1'), sieh: 'pferd:buch' },
  { id: 'sammlung', name: 'Sammlung', wer: 'jonas', titel: 'Käfer und Pferde', stufe: 2, tag: 10, ab: 540, nach: 'markt', text: 'Jonas steht am Zaun, mit Abstand und einem Heft. „Ich sammle Käfer. Hundertzwölf. Man muss sie alle aufschreiben, sonst gilt es nicht.“ Er sieht zu deinen Pferden. „Bei dir würde ich mit den Farben anfangen.“',
    so: [['buch', 'Unter „Pferde“ gibt es jetzt „Sammlung“: alle Farben, Abzeichen und Rassen, die es gibt.'], ['pferde', 'Eingetragen wird jedes Pferd, das einmal bei dir gewohnt hat, und jedes Fohlen.']],
    tipp: 'Unter „Pferde“ liegt jetzt dein Sammelheft.', weg: ['blatt:pferde', 'wahl:pferde:buch'], sieh: 'pferde:buch' },
  { id: 'talmarkt', name: 'Talmarkt', wer: 'jule', titel: 'Tausche Pferd gegen Taler', stufe: 2, tag: 12, ab: 540, online: true, nach: 'tal', text: '„Die vom Nachbarhof verkaufen ihr Pony, weil es Gardinen frisst. Das ist doch kein Grund!“ Jule ist empört. „Man kann da jetzt alles sehen, was im Tal zu haben ist. Und selber was anbieten. Ohne Gardinen.“',
    so: [['markt', 'Im Tal-Blatt gibt es jetzt den Talmarkt. Dort verkaufen Höfe ihre Pferde untereinander.'], ['taler', 'Eigene Pferde bietest du im Zuchtbuch des Pferds an, den Preis bestimmst du.'], ['heimweg', 'Bis jemand kauft, kannst du dein Pferd jederzeit zurückholen.']],
    tipp: 'Schau, wer im Tal ein Pferd verkauft.', weg: ['blatt:tal', 'wahl:tal:markt'], sieh: 'tal:markt' },
  // ---- Gutshof und Gestüt
  { id: 'raeume', name: 'Räume einrichten', wer: 'nachbarin', titel: 'Leere Zimmer hallen', stufe: 3, tag: 1, ab: 480, wenn: s => zahlBau(s, 'gutshaus') > 0, warten: 'sobald das Gutshaus steht', text: '„Ein Gutshaus, und drin steht ein Klappstuhl.“ Frau Petersen ruft etwas in die Stube und wartet auf das Echo. „Da fehlt mindestens ein Sofa. Und eine Gardine, durch die man gucken kann.“',
    so: [['raum', 'Unter „Bauen“ gibt es jetzt „Räume“. Die Stube wird über Nacht hergerichtet.'], ['bauen', 'Danach richtest du sie ein: Möbel kaufen, verschieben, einen Stil wählen.'], ['stern', 'Verschiedene Möbel in einem Stil bringen bis zu fünf Sterne.']],
    tipp: 'Lass die Stube herrichten.', weg: ['blatt:bauen', 'wahl:bauen:raeume', 'restaurieren:*'], mass: s => s.raeume.length },
  { id: 'zucht', name: 'Zucht', wer: 'aydin', titel: 'Zwei Dinge braucht ein Fohlen', stufe: 3, tag: 3, ab: 480, text: '„Ein Fohlen braucht zwei Dinge: eine Mutter und eine Tierärztin, die wach ist.“ Dr. Aydin reibt sich die Augen. „An einem davon arbeite ich.“',
    so: [['zucht', 'Unter „Pferde“ gibt es jetzt „Zucht“. Dafür braucht der Hof einen Zuchtstall und eine Hengststation.'], ['pferde', 'Wähle eine Stute und einen Hengst. Nach sechs Tagen kommt das Fohlen, nach zehn weiteren ist es erwachsen.'], ['buch', 'Farbe, Abzeichen und Anlagen kommen von beiden Eltern. Manche Farben schlummern und zeigen sich erst bei den Enkeln.']],
    tipp: 'Sieh dir die Hengste an.', weg: ['blatt:pferde', 'wahl:pferde:zucht'], sieh: 'pferde:zucht' },
  { id: 'projekte', name: 'Projekte', wer: 'tante', titel: 'Der Weg nach oben', stufe: 3, tag: 6, ab: 480, text: 'In der Truhe liegt eine Zeichnung: Bäume links und rechts, eine Brücke, oben das Schloss. Am Rand steht: „Die Allee zuerst, {n}. Man repariert kein Schloss, zu dem man nicht hinkommt.“',
    so: [['plan', 'Unter „Bauen“ gibt es jetzt „Projekte“, die großen Vorhaben rund ums Schloss.'], ['taler', `Die Allee mit der Brücke kostet ${ALLEE_PREIS.toLocaleString('de-DE')} Taler und öffnet den Weg zum Schloss.`], ['stern', 'Projekte bleiben für immer, man sieht sie im ganzen Tal. Weitere kommen mit den nächsten Stufen.']],
    tipp: 'Unter „Bauen“ liegt der Plan für die Allee.', weg: ['blatt:bauen', 'wahl:bauen:projekte'], sieh: 'bauen:projekte' },
  { id: 'schule', name: 'Fohlenschule', wer: 'jule', titel: 'Erster Schultag', stufe: 3, tag: 0, ab: 420, eilig: hatFohlen, wenn: hatFohlen, warten: 'sobald das erste Fohlen da ist', text: '„Es steht! Es steht auf eigenen Beinen, und zwar auf allen vieren gleichzeitig!“ Jule hat eine Tafel und Kreide geholt. „Darf ich die Lehrerin sein? Gut, dann die Klassensprecherin.“',
    so: [['huf', 'Beim Fohlen gibt es jetzt den Reiter „Schule“ mit sechs Abschnitten, von Vertrauen bis Anreiten.'], ['hand', 'Üben kannst du auf drei Arten: Locken, Zeigen oder Spielen. Was du oft wählst, prägt den Charakter.'], ['stern', 'Wer alle Abschnitte schafft, bekommt ein Talent, das ein Leben lang bleibt.']],
    tipp: 'Fang mit dem Fohlen die Schule an.', weg: ['pferd:*', 'wahl:pferd:schule', 'ueben:*'], welt: s => s.pferde.find(p => istFohlen(p) && inSchule(p))?.id || '', mass: st('schule') },
  { id: 'paten', name: 'Patinnen', wer: 'jule', titel: 'Vier Hände', stufe: 3, tag: 0, ab: 480, online: true, nach: 'schule', wenn: s => hatFohlen(s) && s.neues!.tag < s.tag - 1, warten: 'sobald wieder ein Fohlen da ist', text: '„Bei mir im Kindergarten hatte jeder eine Patin aus der Schule. Meine hat mir das Schuhebinden beigebracht.“ Jule schaut auf ihre Gummistiefel. „Na ja. Fast.“',
    so: [['team', 'In der Schule deines Fohlens kannst du eine Patin von einem anderen Hof bitten.'], ['brief', 'Sie besucht dein Fohlen, pflegt es und übt mit ihm. Du bekommst einen Brief darüber.'], ['tal', 'Umgekehrt hilfst du auf anderen Höfen, wenn du sie besuchst. Das bringt Ansehen.']],
    tipp: 'In der Fohlenschule steht jetzt, wer Patin werden kann.', weg: ['pferd:*', 'wahl:pferd:schule'], welt: s => s.pferde.find(p => istFohlen(p) && inSchule(p))?.id || '', sieh: 'pferd:schule' },
  // ---- Schlossgestüt und weiter
  { id: 'schloss', name: 'Das Schloss', wer: 'nachbarin', titel: 'Der Schlüsselbund', stufe: 4, tag: 0, ab: 420, text: '„Den hat mir Adelheid gegeben, für den Tag, an dem jemand oben ankommt.“ Der Schlüsselbund ist schwer wie ein Hufeisen. „Siebenunddreißig Schlüssel. Zwölf passen. Ich habe nie herausgefunden, wohin die anderen gehören.“',
    so: [['raum', 'Unter „Bauen“ steht jetzt „Schloss“. Raum für Raum wird restauriert, das dauert ein paar Nächte.'], ['stern', 'Eingerichtete Räume bringen Sterne. Mit ihnen kommen Führungen, Hotelgäste und große Feste.'], ['taler', 'Große Häuser kosten jeden Tag Unterhalt. Fang mit der Eingangshalle an, sie bringt Besucher.']],
    tipp: 'Lass den ersten Schlossraum restaurieren.', weg: ['blatt:bauen', 'wahl:bauen:raeume', 'restaurieren:*'], mass: s => s.raeume.filter(r => SCHLOSSRAEUME.includes(r.id)).length },
  { id: 'reise', name: 'Reisen', wer: 'tamm', titel: 'Sechs Adressen', stufe: 5, tag: 2, ab: 480, text: 'Herr Tamm blättert in dem dünnen Heft, als wäre es aus Glas. „Adelheids Adressbuch. Sechs Länder. Da habe ich die Karten hingeschickt, all die Jahre, und nie gefragt, wer dort wohnt.“',
    so: [['koffer', 'Unter „Reiten“ gibt es jetzt „Reisen“. Eine Reise dauert den ganzen Tag, danach sind zehn Tage Pause.'], ['pferde', 'Jedes Land bringt eine neue Rasse auf den Markt.'], ['truhe', 'Auch dort liegen Fundstücke und je ein Blatt aus Adelheids Tagebuch.']],
    tipp: 'Such dir das erste Ziel aus.', weg: ['blatt:reiten', 'wahl:reiten:reisen'], sieh: 'reiten:reisen' },
];
const NEU_VON: Record<string, Neuheit> = Object.assign(Object.create(null), Object.fromEntries(NEUHEITEN.map(q => [q.id, q])));

// ---------------------------------------------------------------- Was gesperrt ist

/** Ist das schon erklärt? Ältere Stände haben alles offen. */
const offen = (s: Spielstand, id: string): boolean => !id || !s.neues || s.neues.kann.includes(id);
const sperrText = (id: string): string => { const w = NEU_VON[id]?.wer; return `Das zeigt dir ${w === 'tante' ? 'Adelheid' : MENSCHEN[w]?.name || 'jemand'} noch`; };
const zu = (s: Spielstand, id: string): string | null => offen(s, id) ? null : sperrText(id);
const TU_NEU: Partial<Record<Handlung, string>> = { boden: 'boden', maehen: 'heu', stunde: 'kinder', auftrag: 'auftrag', runde: 'runde', raus: 'runde', einstell: 'einst', turnier: 'turnier', fest: 'fest', kunst: 'kunst', reise: 'reise', freiarbeit: 'freiarbeit' };
const BEFEHL_NEU: Record<string, string> = Object.assign(Object.create(null), {
  schlaf: 'nacht', stallrep: 'dach', aufsitzen: 'frei', fund: 'funde', leckerli: 'leckerli', kraulen: 'kraulen', zusehen: 'fragen', fragen: 'fragen', box_tausch: 'herde', zeugkauf: 'zeug', zeug: 'zeug', frisur: 'zeug', ansprechen: 'leute', gefallen: 'leute', dorfszene: 'leute', parcoursritt: 'parcours', parcoursmerken: 'kursbau', parcoursweg: 'kursbau',
  schule: 'schule', patin: 'paten', patendienst: 'paten', figur: 'garderobe', hut: 'garderobe', tausch: 'kalender', tuer: 'kalender', einstellen: 'team', praemie: 'team', entlassen: 'team', decken: 'zucht', verkauf: 'buch', allee: 'projekte', projekt: 'projekte', turbo: 'gold', turboraum: 'gold', turbofohlen: 'gold', premium: 'gold', versetz: 'umbau', abriss: 'umbau',
  heukauf: 'bestellen', heuverkauf: 'bestellen', bestell: 'bestellen', pferdkauf: 'markt', raum_stil: 'raeume', moebel_kauf: 'raeume', gruss: 'tal', anbieten: 'talmarkt', kaufe: 'talmarkt', verein: 'gemeinsam', talziel: 'gemeinsam', talwoche: 'talwoche',
});
const bauNeu = (a: string) => BAUTEN[a as Bauart]?.deko ? 'schmuck' : 'bauen', raumNeu = (id: string) => SCHLOSSRAEUME.includes(id) ? 'schloss' : 'raeume';
/** Warum es diesen Befehl noch nicht gibt, oder null. */
function sperre(s: Spielstand, b: Befehl): string | null {
  const [k, x] = b as [string, string];
  if (s.tut < TUT_ENDE) { const n = TUTORIAL.findIndex(t => t.k === (k === 'tu' ? x : k)); return n < 0 ? k === 'tu' ? 'Frau Petersen wartet noch' : null : n > s.tut ? 'Eins nach dem anderen.' : null; }
  if (!s.neues) return null; if (k === 'tu') return zu(s, TU_NEU[x as Handlung] || '') || (x === 'ausritt' && b[4] && b[4] !== 'dorf' ? zu(s, 'strecken') : null);
  return k === 'paket' ? x === 'gold' ? zu(s, 'gold') : null : k === 'setz' ? zu(s, bauNeu(x)) : k === 'restaurieren' ? zu(s, raumNeu(x)) : k === 'farbe' ? offen(s, 'zeug') ? null : zu(s, 'garderobe') : zu(s, BEFEHL_NEU[k] || '');
}
/** Welche Neuheit ein Ziel einer Geschichte braucht. Leer: geht von Anfang an. */
function zielNeu(ziel: string | undefined): string {
  const [k, v] = (ziel || '').split(':'); return k === 'bau' ? bauNeu(v) : k === 'raum' ? raumNeu(v) : k === 'gib_heu' ? 'heu' : k === 'schleife' ? 'turnier' : k === 'fund' ? 'funde' : k.startsWith('strecke_') ? v === 'dorf' ? '' : 'strecken' : k === 'stelle' ? 'kraulen' : k === 'ort' ? 'frei' : TU_NEU[k as Handlung] || '';
}
const folgeMoeglich = (s: Spielstand, f: Folge) => !s.neues || f.teile.every(t => offen(s, zielNeu(t.ziel)));

// ---------------------------------------------------------------- Wann was drankommt

const neuTage = (s: Spielstand, q: Neuheit) => q.stufe ? s.stufe > q.stufe ? 99 : s.stufe < q.stufe ? -99 : s.tag - s.kapTag : s.tag;
function neuheitDran(s: Spielstand, q: Neuheit): boolean {
  const n = s.neues!; if (n.kann.includes(q.id) || q.online && !s.woche.n || s.stufe < (q.stufe || 1) || q.nach && !n.kann.includes(q.nach)) return false; if (q.eilig?.(s)) return true;
  const t = neuTage(s, q); return (t > q.tag ? s.min >= 420 : t === q.tag && s.min >= q.ab) && (!q.wenn || q.wenn(s));
}
/** Am ersten Tag drei Neuigkeiten, dann zwei, ab dem vierten Tag eine. Nur was drängt, darf dazwischen. Wer mehr als drei Dinge noch nicht probiert hat, bekommt dazwischen einen Tag Ruhe. */
function naechsteNeuheit(s: Spielstand): Neuheit | undefined {
  const n = s.neues; if (!n || s.tut < TUT_ENDE || s.ritt) return undefined; const l = NEUHEITEN.filter(q => neuheitDran(s, q)); if (!l.length) return undefined;
  const heute = n.tag === s.tag, eil = l.find(q => q.id === 'nacht') || l.find(q => q.eilig?.(s)); if (eil && (eil.id === 'nacht' || !(heute && s.min - n.min < 30))) return eil; if (s.min >= 1260) return undefined;
  if (heute && (n.n >= (s.tag < 2 ? 3 : s.tag < 4 ? 2 : 1) || s.min - n.min < 150) || Object.keys(n.offen).length > 3 && s.tag - n.tag < 2) return undefined;
  return l.sort((a, b) => (b.stufe || 1) - (a.stufe || 1))[0];
}
/** Was als Nächstes kommt, ohne es zu verraten: wer vorbeischaut und wann. */
function naechsterBesuch(s: Spielstand): { wer: string; wann: string } | null {
  const n = s.neues; if (!n) return null; const l = NEUHEITEN.filter(q => !n.kann.includes(q.id) && !(q.online && !s.woche.n) && s.stufe >= (q.stufe || 1) && (!q.nach || n.kann.includes(q.nach))).map(q => ({ q, t: q.tag - neuTage(s, q), geht: !q.wenn || q.wenn(s) || !q.warten })).sort((a, b) => +b.geht - +a.geht || Math.max(0, a.t) - Math.max(0, b.t))[0];
  if (!l) return s.stufe < 5 ? { wer: '', wann: `mit der Stufe ${STUFEN[s.stufe + 1]}` } : null; const t = l.t;
  return { wer: l.q.wer, wann: t > 1 ? `in ${t} Tagen` : t === 1 ? 'morgen' : l.geht ? 'heute oder morgen' : l.q.warten! };
}
const neuesLeer = (): Lernstand => ({ kann: [], offen: {}, tag: 0, min: 0, n: 0 });
/** So beginnt ein neuer Hof im Spiel: mit zwei Pferden und einer Nachbarin, die alles der Reihe nach zeigt. */
const neuStart = (name: string, haar: string, haut: string, wahl?: Partial<FigurWahl>): Spielstand => Object.assign(neuesSpiel(name, haar, haut, wahl), { neues: neuesLeer() });

function geuebt(s: Spielstand, id: string) { delete s.neues!.offen[id]; geld(s, LERNLOHN); if (!s.meldung) s.meldung = `Ins Hofbuch eingetragen: ${NEU_VON[id].name}. ${LERNLOHN} Taler.`; }
/** Nach jedem Befehl: Hat jemand probiert, was gerade erklärt wurde? */
function neuesNachlauf(s: Spielstand) { const n = s.neues; if (n) for (const id in n.offen) { const m = NEU_VON[id]?.mass; if (m && m(s) > n.offen[id]) geuebt(s, id); } }
Object.assign(BEFEHLE, {
  neues: (s, id: string) => { const q = naechsteNeuheit(s), n = s.neues; if (!n || !q || q.id !== id) return { f: 'Noch nicht so weit' }; n.kann.push(id); n.n = n.tag === s.tag ? n.n + 1 : 1; n.tag = s.tag; n.min = s.min; q.beginn?.(s); n.offen[id] = q.mass ? q.mass(s) : 0; return {}; },
  gelernt: (s, id: string) => { const q = NEU_VON[String(id)]; if (!s.neues || !q?.sieh || !(q.id in s.neues.offen)) return { f: 'Schon eingetragen' }; geuebt(s, q.id); return {}; },
} as typeof BEFEHLE);

/** Ältere Stände: Wer die Einführung hinter sich hat, behält alles. Wer mittendrin war, fängt sie neu an und überspringt, was er schon getan hat. */
function neuesLaden(s: Spielstand): Spielstand {
  const n = s.neues as Lernstand | undefined, zahl = (x: unknown) => typeof x === 'number' && isFinite(x);
  if (!n) { if (s.tut >= 5) s.tut = TUT_ENDE; else if (s.taten) { s.neues = neuesLeer(); s.tut = 0; tutorialWeiter(s); } return s; }
  if (!Array.isArray(n.kann) || !n.offen || typeof n.offen !== 'object' || ![n.tag, n.min, n.n].every(zahl)) { delete s.neues; s.tut = TUT_ENDE; return s; }
  n.kann = [...new Set(n.kann.filter(x => typeof x === 'string' && x in NEU_VON))]; for (const k of Object.keys(n.offen)) if (!n.kann.includes(k) || !zahl(n.offen[k])) delete n.offen[k]; return s;
}
