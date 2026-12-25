// Fahrplan für 24 Monate. Aus dieser Datei entstehen die Seite und das Dokument (bauen.mjs).
export const STAND = '25.12.2026', VERSION = 8;

export const SCHRITTE = [
  { nr: 1, art: 'Bild', zeit: 'Januar 2027', titel: 'Das Tal im neuen Licht', sym: 'sonne',
    ziel: 'Morgen, Mittag, Abend und Nacht sehen verschieden aus, in jeder Jahreszeit.',
    inhalt: ['Warmes Morgenlicht, klare Mittage, Abendsonne mit langen Schatten, blaue Nächte', 'Fenster und Laternen werfen Licht auf Hof und Wände', 'Fluss und Teich spiegeln Himmel, Ufer und Bäume', 'Wolken mit Licht am Rand, ihre Schatten ziehen über das Tal, dahinter Berge mit Schnee', 'Felder, Hecken, Wald, Nachbarhöfe und eine Windmühle rund um den Hof', 'Dichte Wiesen mit Blumen, die sich im Wind bewegen, hohes Gras an Zäunen und Mauern', 'Wege mit Kies, Fahrspuren, Hufabdrücken, Pfützen und Laub', 'Kletterrosen und Efeu, Moos auf den Dächern, Rauch aus den Kaminen, Laternen an Ställen und Tor', 'Vögel, Schmetterlinge, Glühwürmchen, fallende Blätter und Blüten', 'Im Winter Raureif an den Zweigen, Schnee auf Zäunen, Eiszapfen und Spuren im Schnee', 'Dorfplatz und Reitstrecken mit denselben Böden, Bäumen und Tieren', 'Figuren mit Haaransatz, Augenlidern, Kragen und eigenen Frisuren, Großtante Adelheid und Frau Petersen mit eigenem Aussehen', 'Am Handy im Hochformat füllt der Hof das Bild, dahinter steht das Schloss', 'Schatten in Ecken und unter Dächern, leuchtende helle Flächen, weiche Ferne in der Nahansicht', 'Anzeige der Bildrate in den Einstellungen'],
    fertig: ['16 Bilder liegen vor: vier Jahreszeiten zu je vier Tageszeiten', 'Auf dem Handy zeigt die Stufe Mittel mindestens 30 Bilder je Sekunde', 'Die Stufe Mittel zeichnet höchstens 400.000 Dreiecke je Bild (vorher bis 574.000), die Stufe Niedrig höchstens 150.000 (vorher bis 516.000)'], braucht: [],
    erledigt: '24.12.2026', geprueft: [[true, '16 Bilder liegen vor, alle in der Stufe Mittel'], [true, 'Mittel höchstens 385.449 Dreiecke, Niedrig höchstens 146.190, gemessen auf einem Hof mit 16 Pferden und 22 Leuten'], [false, '30 Bilder je Sekunde am Handy: abzulesen im Spiel unter Menü, Einstellungen, „Bildrate im Spiel anzeigen“']] },
  { nr: 2, art: 'Spiel', zeit: 'Februar und März 2027', titel: 'Freies Reiten', sym: 'reiten',
    ziel: 'Aufsitzen, durch das Hoftor reiten und das ganze Tal erkunden.',
    inhalt: ['Kamera hinter, neben und vor dem Pferd', 'Schritt, Trab, Galopp und Renngalopp als feste Gänge; ein Daumen lenkt, zwei Knöpfe schalten', 'Ein offenes Gebiet ohne Ladepause: Hof, Fluss, Schlosshügel, Dorf, Buchenwald und Flussauen', 'Baumstämme, Gräben und Furten; mit dem Können des Pferds öffnen sich neue Wege', 'Die Fundstücke liegen in der Landschaft, die sechs Strecken bleiben als kurze Ausritte', 'Andere Spielerinnen reiten sichtbar durch dasselbe Tal', 'Erster Klang im Spiel: Hufschlag je Untergrund, Schnauben, Vögel, Wind, Regen und ein Musikthema'],
    fertig: ['Vom Stall bis zum Dorfplatz geht es ohne Unterbrechung', 'Zwei Geräte sehen einander beim Reiten', 'Handy mit einem Daumen, Rechner mit Tasten, beides getestet'], braucht: [1],
    erledigt: '25.12.2026', geprueft: [[true, 'Ritt vom Stall über Tor, Landstraße und Brücke auf den Dorfplatz und zurück, ohne Ladepause und ohne Szenenwechsel'], [true, 'Rechner und Handy am selben Server: Jedes sieht Pferd und Reiterin des anderen, auch die Gangart'], [true, 'Am Handy genügt ein Finger zugleich, am Rechner genügen die Tasten'], [true, 'Mittel höchstens 372.793 Dreiecke, Niedrig höchstens 141.277, gemessen an 14 Stellen im Tal in je vier Richtungen']],
    bilder: [['tor', 'Aus dem Hoftor'], ['strasse', 'Galopp auf der Landstraße'], ['bruecke', 'Brücke ins Dorf, Herbst'], ['platz', 'Dorfplatz'], ['wald', 'Buchenwald am Morgen'], ['auen', 'Flussauen am Abend'], ['furt', 'Auf dem Weg zur Furt, Regen'], ['schnee', 'Uferweg im Winter']] },
  { nr: 3, art: 'Bild', zeit: 'April 2027', titel: 'Pferde, die leben', sym: 'pferde',
    ziel: 'Man sieht einem Pferd an, wie es ihm geht und welche Rasse es ist.',
    inhalt: ['Fell mit Glanz, Winterfell, Staub und Schweiß; eigener Körperbau je Rasse', 'Augen, Ohren, Nüstern und Maul zeigen die Stimmung', 'Alle Gangarten mit richtiger Fußfolge und klaren Übergängen', 'Mähne und Schweif schwingen mit; offen, geflochten, eingedreht oder als Stehmähne', 'Zwölf Ruhebewegungen, darunter Grasen, Wälzen, Dösen mit entlastetem Hinterbein und gegenseitige Fellpflege', 'Fohlen, Jungpferd und altes Pferd mit eigenen Proportionen'],
    fertig: ['Die Fußfolge jeder Gangart ist Bild für Bild geprüft', 'Eine Bildtafel zeigt alle 21 Rassen, unterscheidbar am Umriss', 'Zehn Pferde in Nahansicht bleiben in der Grenze von 400.000 Dreiecken'], braucht: [],
    erledigt: '25.12.2026', geprueft: [[true, 'Fußfolge aller Gangarten Bild für Bild geprüft, dazu Übergänge, Kurven und Ruhebewegungen, bei 60 und 15 Bildern je Sekunde'], [true, 'Bildtafel mit allen 21 Rassen, jede am Umriss zu unterscheiden'], [true, 'Zehn Pferde in Nahansicht: 341.954 Dreiecke in Mittel, 109.098 in Niedrig']],
    bilder: [['rassen', 'Alle 21 Rassen mit Umriss'], ['galopp', 'Galopp auf der Landstraße'], ['ruhe', 'Zwölf Ruhebewegungen'], ['laune', 'Acht Launen'], ['alter', 'Vom Fohlen zum alten Pferd'], ['fell', 'Sommerfell, Winterfell, Staub, Schweiß'], ['frisuren', 'Vier Mähnen'], ['gesicht', 'Augen, Nüstern und Maul']] },
  { nr: 4, art: 'Spiel', zeit: 'Mai und Juni 2027', titel: 'Jedes Pferd ein Charakter', sym: 'herz',
    ziel: 'Zwei Pferde mit gleichen Werten fühlen sich verschieden an.',
    inhalt: ['Vorlieben für Leckerli, Kraulstelle, Gelände und Wetter; man findet sie durch Ausprobieren heraus', 'Freundschaften und Rangordnung auf der Koppel; die Nachbarbox beeinflusst die Laune', 'Eigenwille beim Reiten: eilig, müde, neugierig oder wasserscheu; mit Vertrauen wird es leichter', 'Freiarbeit am Boden als neues Geschicklichkeitsspiel: Haltung und Abstand statt Takt', 'Sattelkammer: Sattel, Trense, Schabracke, Gamaschen, Halfter und Frisur einzeln wählbar; nach der Arbeit wird abgesattelt', 'Kapitel 9, „Der siebte Umschlag“: In Adelheids Adressbuch fehlt eine Seite'],
    fertig: ['Jede Vorliebe lässt sich in höchstens drei Spieltagen herausfinden', '40 Teile Sattelzeug sind am Pferd zu sehen', 'Kapitel 9 ist von Stufe 9 aus durchspielbar'], braucht: [2, 3],
    erledigt: '25.12.2026', geprueft: [[true, '1.296 Pferde kennengelernt: jede Vorliebe spätestens am dritten Spieltag bekannt'], [true, '61 Teile Sattelzeug sitzen am Pferd: 12 Sättel, 11 Trensen, 16 Schabracken, 12 Paar Gamaschen, 10 Halfter'], [true, 'Kapitel 9 von Stufe 9 aus durchgespielt: acht Szenen in 14 Spieltagen']],
    bilder: [['sattelkammer', 'Sattelkammer'], ['kraulen', 'Lieblingsstelle finden'], ['freiarbeit', 'Freiarbeit im Longierzirkel'], ['zeug-sattel', 'Zwölf Sättel'], ['zeug-schabracke', 'Sechzehn Schabracken'], ['zeug-trense', 'Elf Trensen']] },
  { nr: 5, art: 'Bild', zeit: 'Juli 2027', titel: 'Dorf und Leute', sym: 'dorf',
    ziel: 'Das Dorf wird ein Ort, an dem man ankommt, absteigt und jemanden trifft.',
    inhalt: ['Gesichter mit Mimik, greifende Hände, Kleidung mit Falten, zwölf Frisuren', 'Richtiger Sitz: Leichttraben, Aussitzen, leichter Sitz über dem Sprung', 'Gasthaus, Schule, Schmiede, Kirche, Bahnhof und Markt zum Hingehen', 'Häuser öffnen sich wie ein Puppenhaus', 'Die Dorfbewohner haben einen Tagesablauf', 'Die eigene Figur bekommt mehr Auswahl bei Größe, Frisur, Brille und Kleidung'],
    fertig: ['Alle zehn Dorffiguren haben sechs Gesichtsausdrücke', 'Sechs Gebäude sind von innen zu sehen', 'Jede Figur ist zu vier Tageszeiten an einem sinnvollen Ort'], braucht: [1],
    erledigt: '25.12.2026', geprueft: [[true, 'Alle zehn Dorffiguren zeigen sieben Mienen: ruhig, freut sich, lacht, staunt, sorgt sich, traurig, streng'], [true, 'Gasthaus, Schule, Schmiede, Kirche, Bäckerei und Bahnhof öffnen sich zum Hineingehen, höchstens 310.090 Dreiecke in Mittel und 88.400 in Niedrig'], [true, 'Tagesablauf über 806.400 Lagen aus Tag, Uhrzeit, Wetter und Dorfstufe geprüft: jede Figur hat einen Ort, keiner ist doppelt besetzt']],
    bilder: [['platz', 'Dorfplatz'], ['mienen', 'Zehn Dorffiguren mit je sieben Mienen'], ['schule', 'Dorfschule'], ['schmiede', 'Hufschmiede'], ['kirche', 'Dorfkirche mit Orgel'], ['bahnhof', 'Bahnhof mit Zug'], ['handy', 'Bäckerei, Gespräch und Figur am Handy']] },
  { nr: 6, art: 'Spiel', zeit: 'August und September 2027', titel: 'Parcoursbau und Geisterritte', sym: 'turnier',
    ziel: 'Eigene Parcours bauen, freigeben und gegen die Aufzeichnung anderer reiten.',
    inhalt: ['24 Hindernisse, dazu Wasser, Wälle und Blumen, auf dem Außenplatz und im Gelände', 'Vor der Freigabe reitet man den eigenen Parcours selbst fehlerfrei', 'Beim Nachreiten galoppiert die beste oder eine befreundete Reiterin durchsichtig mit', 'Jede Woche gibt es einen Parcours für das ganze Tal', 'Bewertet wird mit drei festen Stempeln, Schwierigkeit und Zeit rechnet der Server'],
    fertig: ['Ein gebauter Parcours erscheint auf einem zweiten Gerät und lässt sich dort reiten', 'Gefälschte Zeiten werden abgelehnt', 'Zwölf fertige Parcours liegen als Vorbild bei'], braucht: [2],
    erledigt: '25.12.2026', geprueft: [[true, 'Gerät A baut, reitet fehlerfrei und gibt frei, Gerät B findet den Parcours, reitet ihn mit der Mitreiterin und steht in der Rangliste, geprüft am Server und auf der Seite'], [true, 'Eine doppelt so schnelle Aufzeichnung wird abgelehnt, der ehrliche Ritt auf demselben Weg zählt'], [true, 'Zwölf Vorbilder liegen bei, acht auf dem Platz und vier im Gelände, jedes fehlerfrei zu reiten']],
    bilder: [['bau', 'Bauansicht am Rechner'], ['handy', 'Bauen, eigene Parcours und Vorbilder am Handy'], ['geist', 'Sprung mit durchsichtiger Mitreiterin'], ['gelaende', 'Baumstamm im Gelände']] },
  { nr: 7, art: 'Bild', zeit: 'Oktober 2027', titel: 'Herbststurm und tiefer Schnee', sym: 'schnee',
    ziel: 'Wetter verändert Boden, Bäume und Tiere, nicht nur den Himmel.',
    inhalt: ['Schneedecke mit Huf- und Schlittenspuren, Raureif, zugefrorener Teich', 'Winterbäume mit richtigem Astwerk und Schneelast', 'Atemwolken, Winterfell und Decken', 'Fallendes Laub, Pfützen mit Spiegelung, Nebel im Flusstal', 'Gewitter mit Wind in Bäumen, Fahnen und Mähnen', 'Lichterfest mit Kerzen, Lichterketten und Feuerkörben'],
    fertig: ['Spuren im Schnee bleiben einen Spieltag sichtbar', 'Alle sechs Wetterlagen sind im Tal und auf dem Hof abgenommen', 'Bildrate in der Stufe Mittel unverändert'], braucht: [1],
    erledigt: '25.12.2026', geprueft: [[true, 'Ein Abdruck bleibt einen Spieltag liegen, bei Schneefall schneit er früher zu; im Test lagen nach einem halben Tag alle 158, nach anderthalb Tagen keiner mehr'], [true, 'Sonne, Wolken, Regen, Gewitter, Nebel und Schnee im Tal und auf dem Hof in Mittel angesehen, hoch und quer; in Niedrig läuft jede Lage fehlerfrei'], [true, 'Rechenzeit je Bild in Mittel bei Schnee, Regen, Nebel und Sonne wie in Fassung 9; an Raureifmorgen 3 bis 7 Prozent mehr']],
    bilder: [['hof', 'Der Hof im Schnee, Pferde unter Decken'], ['lichterfest', 'Lichterfest auf dem Dorfplatz'], ['spuren', 'Schlitten- und Hufspuren auf der Landstraße'], ['reif', 'Raureif am Morgen'], ['gewitter', 'Gewitter über dem Hof'], ['pfuetzen', 'Ritt durch Pfützen'], ['nebel', 'Nebel an der Furt'], ['handy', 'Schnee, Lichterfest und Sturm am Handy']] },
  { nr: 8, art: 'Spiel', zeit: 'November und Dezember 2027', titel: 'Die Fohlenschule', sym: 'huf',
    ziel: 'Ein Fohlen von der ersten Stunde bis zum ersten Ritt begleiten.',
    inhalt: ['Sechs Abschnitte: Vertrauen, Halfter, Führen, Hufe geben, Longe, Anreiten', 'Das Fohlen wächst sichtbar in fünf Größen', 'Die Erziehung prägt Charakter und ein besonderes Talent', 'Mutterstute und Spielgefährten helfen beim Lernen', 'Patenschaft: Eine andere Spielerin darf das Fohlen pflegen und ihm etwas beibringen', 'Kapitel 10, „Das Winterfohlen“'],
    fertig: ['Zwei gleich gezogene Fohlen unterscheiden sich nach verschiedener Erziehung', 'Der ganze Weg dauert höchstens zehn Spieltage', 'Eine Patenschaft klappt zwischen zwei Geräten'], braucht: [3, 4],
    erledigt: '25.12.2026', geprueft: [[true, 'Gleiche Eltern, verschiedene Erziehung: Sanft wird verschmust mit dem Talent Seelenpferd, klar wird mutig und trittsicher, frech wird verspielt und ein Spaßvogel'], [true, 'Der Weg vom ersten Vertrauen bis zum ersten Ritt dauert acht bis zehn Spieltage, mit Patin sechs'], [true, 'Rechner und Handy am selben Server: Patin eingeladen, gepflegt, geübt, beide Geräte haben denselben Stand']],
    bilder: [['groessen', 'Fünf Größen eines Fohlens'], ['handy', 'Schulblatt, Longe und fertiges Talent am Handy'], ['halfter', 'Halfter'], ['hufe', 'Hufe geben'], ['longe', 'Longe'], ['anreiten', 'Anreiten']] },
  { nr: 9, art: 'Bild', zeit: 'Januar 2028', titel: 'Die Küste', sym: 'karte',
    ziel: 'Die Kleinbahn fährt weiter als bisher: Am Ende der Strecke liegt das Meer.',
    inhalt: ['Neue Region mit Strand, Dünen, Leuchtturm, Fischerhafen und Watt', 'Ebbe und Flut verändern, wo man reiten kann', 'Wellen, Gischt an den Pferdebeinen, nasser Sand mit Spuren', 'Möwen, Robben, Strandhafer und Sturmhimmel', 'Bahnhof mit Pferdewagen als Verbindung zum Tal'],
    fertig: ['Die Region lädt auf dem Handy in höchstens drei Sekunden', 'Ein Ritt am Wasser entlang dauert vom Bahnhof zum Leuchtturm mindestens zwei Minuten', 'Zwei Höfe treffen sich am Strand'], braucht: [1, 2],
    erledigt: '25.12.2026', geprueft: [[true, 'Auf einem vierfach gebremsten Rechner steht die Küste nach 2,3 Sekunden'], [true, 'Im schnellsten Tempo dauert der Ritt bei Flut 3 Minuten 4 und bei Ebbe 3 Minuten 19'], [true, 'Rechner und Handy am selben Server: Beide Reiterinnen sind am Strand und sehen einander']],
    bilder: [['saum', 'Ausritt am Wassersaum'], ['handy', 'Strand, Dünen und Karte am Handy'], ['bahnhof', 'Bahnhof Möwenhörn mit Pferdewagen'], ['hafen', 'Fischerhafen'], ['robben', 'Robben auf der Sandbank'], ['duenen', 'Dünen mit Strandhafer'], ['turm', 'Leuchtturm'], ['sturm', 'Gewitter über dem Strand']] },
  { nr: 10, art: 'Spiel', zeit: 'Februar und März 2028', titel: 'Wanderritte', sym: 'koffer',
    ziel: 'Mit gepackten Satteltaschen mehrere Tage unterwegs sein.',
    inhalt: ['Route auf der Karte planen, Taschen packen, Wetter abwägen', 'Entscheidungen unterwegs: Furt oder Umweg, weiter oder rasten', 'Am Abend Lager mit Feuer, Pferdepflege und einer Geschichte', 'Sechs Touren, jede verläuft durch Wetter und Begegnungen anders', 'Gemeinsame Tour: Bis zu vier Höfe reiten je eine Etappe', 'Kapitel 11, „Die Fähre kommt nicht“'],
    fertig: ['Dieselbe Tour bringt in fünf Durchgängen mindestens drei verschiedene Verläufe', 'Eine Etappe dauert höchstens vier Minuten', 'Abbrechen kostet nichts außer der Etappe'], braucht: [2, 9] },
  { nr: 11, art: 'Bild', zeit: 'April 2028', titel: 'Wald, Moor und wilde Tiere', sym: 'tal',
    ziel: 'Das Tal lebt auch dort, wo gerade niemand reitet.',
    inhalt: ['Nebelmoor und Alte Warte als neue Gebiete zum Durchreiten', '30 Tierarten, darunter Reh, Fuchs, Storch, Eisvogel und Kranich', 'Eine frei lebende Ponyherde mit Leitstute', 'Vogelschwärme, Glühwürmchen, Lichtstrahlen zwischen den Stämmen', 'Dichter Wald mit Farn, Moos und umgestürzten Bäumen'],
    fertig: ['Jede Tierart hat eigene Zeiten und Orte', 'Tiere reagieren auf Abstand und Gangart', 'Im Wald bleibt die Bildrate in der Stufe Mittel bei 30'], braucht: [2, 7] },
  { nr: 12, art: 'Spiel', zeit: 'Mai und Juni 2028', titel: 'Kamera und Naturbuch', sym: 'buch',
    ziel: 'Hinschauen lohnt sich: leise heranreiten, warten, das richtige Bild machen.',
    inhalt: ['Kamera mit Ausschnitt, Schärfe, Tageszeit und Rahmen, überall im Spiel', '120 Motive im Naturbuch, von der Rehmutter bis zum Regenbogen über dem Schloss', 'Ausstellung im Dorfmuseum mit Bildern aus allen Höfen', 'Gespeichert wird die Szene, nicht eine Datei; fremde Fotos können so nicht hineingeraten', 'Herdenwacht: die Ponyherde durch das Jahr begleiten, zählen, Zäune prüfen, kranke Tiere melden'],
    fertig: ['Ein Bild sieht auf einem zweiten Gerät genauso aus', '120 Motive werden sicher erkannt', 'Das eigene Bild lässt sich im Schloss aufhängen'], braucht: [11] },
  { nr: 13, art: 'Bild', zeit: 'Juli 2028', titel: 'Handwerk und Höfe', sym: 'bauen',
    ziel: 'Kein Hof sieht mehr aus wie der andere.',
    inhalt: ['Ställe, Heuboden und Schmiede von innen, das Dach blendet sich beim Näherkommen aus', 'Fassaden, Dächer, Tore, Zäune und Wege frei wählbar', '40 neue Bauten und Dekorationen', 'Erntefelder in vier Wachstumsstufen, Gespanne, Wagen und Maschinen', 'Kutschen aus drei Jahrhunderten'],
    fertig: ['Fünf Beispielhöfe sind auf den ersten Blick zu unterscheiden', 'Alle alten Spielstände laden ohne Verlust', 'Ein voll ausgebauter Hof bleibt in der Grenze von 400.000 Dreiecken'], braucht: [1] },
  { nr: 14, art: 'Spiel', zeit: 'August und September 2028', titel: 'Arbeitspferde und Warenwege', sym: 'markt',
    ziel: 'Höfe brauchen einander: Was der eine erntet, fährt der andere durchs Tal.',
    inhalt: ['Heuernte, Holzrücken und Pflügen mit Zugpferden als neue Geschicklichkeitsspiele', 'Jeder Hof wählt einen Schwerpunkt: Heu, Hafer, Honig, Äpfel, Holz oder Wolle', 'Eigene Postkutschenlinie: Route planen, Waren und Karten ausfahren', 'Große Talaufträge, die nur mehrere Höfe zusammen schaffen', 'Esel und Maultier als neue Hoftiere'],
    fertig: ['Der Tausch zwischen zwei Höfen stimmt auf beiden Seiten', 'Kein Hof kommt ohne Handel schlechter durch die Geschichte als heute', 'Simulation über 56 Tage ohne Ausreißer bei den Talern'], braucht: [2, 13] },
  { nr: 15, art: 'Bild', zeit: 'Oktober 2028', titel: 'Das Schloss als Bühne', sym: 'stern',
    ziel: 'Aus dem Ort auf dem Hügel wird der schönste Platz im Spiel.',
    inhalt: ['Fackeln, Scheinwerfer und Feuerwerk über dem Schlosshof', 'Publikum, das klatscht, aufsteht und Fahnen schwenkt', 'Ballsaal und Reitbahn mit spiegelndem Boden', 'Barocke Kostüme und Prunkgeschirr', 'Kamerafahrten für Einzug, Vorführung und Siegerehrung'],
    fertig: ['Eine Vorführung mit acht Pferden und 200 Zuschauern läuft in der Stufe Mittel mit 30 Bildern', 'Jede Siegerehrung hat eine eigene Kamerafahrt', 'Zwölf Kostüme und sechs Prunkgeschirre sind fertig'], braucht: [3, 5] },
  { nr: 16, art: 'Spiel', zeit: 'November und Dezember 2028', titel: 'Quadrille und Musikkür', sym: 'pokal',
    ziel: 'Acht Reiterinnen, eine Musik, ein Auftritt, auch wenn nicht alle zugleich da sind.',
    inhalt: ['Kür aus Lektionen, Hufschlagfiguren und Musik zusammenstellen', 'Quadrille: Jede reitet ihre Stimme ein, vier bis acht Aufzeichnungen ergeben den Auftritt', 'Vereinsmeisterschaft mit Vorrunden und Finale im Schlosshof', 'Zuschauen von der Tribüne, Beifall mit festen Sätzen', 'Kapitel 12, „Die Nacht der tausend Lichter“', 'Zum Schluss ein Film über den eigenen Hof mit seinen wichtigsten Stationen'],
    fertig: ['Vier Aufzeichnungen von vier Geräten laufen genau im Takt zusammen', 'Eine Kür lässt sich in fünf Minuten bauen', 'Das Finale läuft für das ganze Tal gleichzeitig'], braucht: [6, 15] },
];

export const QUARTALE = [
  { jz: 'winter', zeit: 'Januar bis März 2027', titel: 'Aus dem Hof wird ein Tal', schritte: [1, 2], monate: [
    ['Januar', 'Schnee auf den Dächern', 'Noriker', 'Neujahrsritt'], ['Februar', 'Karneval im Stall', 'Schwarzwälder Fuchs', 'Rosenmontag, 8. Februar'], ['März', 'Der Fluss taut auf', 'Dülmener', 'Ostern, 28. März']] },
  { jz: 'fruehling', zeit: 'April bis Juni 2027', titel: 'Pferde mit eigenem Kopf', schritte: [3, 4], monate: [
    ['April', 'Die ersten Fohlen', 'Welsh Cob', 'Frühlingsmarkt'], ['Mai', 'Maibaum und Musik', 'Oldenburger', 'Tanz in den Mai'], ['Juni', 'Die kürzeste Nacht', 'Englisches Vollblut', 'Sommersonnenwende, 21. Juni']] },
  { jz: 'sommer', zeit: 'Juli bis September 2027', titel: 'Ein Dorf, das mitspielt', schritte: [5, 6], monate: [
    ['Juli', 'Reiterferien', 'Quarter Horse', 'Sommerfest im Dorf'], ['August', 'Himmel über dem Tal', 'Achal-Tekkiner', 'Sonnenfinsternis, 2. August'], ['September', 'Erntezeit', 'Rheinisch-Deutsches Kaltblut', 'Erntewagen-Umzug']] },
  { jz: 'herbst', zeit: 'Oktober bis Dezember 2027', titel: 'Winterfohlen', schritte: [7, 8], monate: [
    ['Oktober', 'Nebelmorgen', 'Exmoor-Pony', 'Erntedank, 3. Oktober'], ['November', 'Laternen unterwegs', 'Percheron', 'Martinsritt, 11. November'], ['Dezember', 'Vierundzwanzig Türen', 'Finnpferd', 'Lichterfest']] },
  { jz: 'winter', zeit: 'Januar bis März 2028', titel: 'Ans Meer', schritte: [9, 10], monate: [
    ['Januar', 'Sturm an der Küste', 'Gotlandpony', 'Neujahrsritt am Strand'], ['Februar', 'Der seltenste Tag', 'Lusitano', 'Schalttag, 29. Februar'], ['März', 'Zugvögel kommen heim', 'Kladruber', 'Frühlingsanfang, 20. März']] },
  { jz: 'fruehling', zeit: 'April bis Juni 2028', titel: 'Die wilde Seite', schritte: [11, 12], monate: [
    ['April', 'Eier, Enten, Nester', 'Paint Horse', 'Ostern, 16. April'], ['Mai', 'Wald voller Stimmen', 'Criollo', 'Himmelfahrtsritt, 25. Mai'], ['Juni', 'Glühwürmchennächte', 'Appaloosa', 'Johannisnacht, 24. Juni']] },
  { jz: 'sommer', zeit: 'Juli bis September 2028', titel: 'Viele Höfe, ein Tal', schritte: [13, 14], monate: [
    ['Juli', 'Reitersommer', 'Mustang', 'Talspiele zu den olympischen Reitwettbewerben bis 29. Juli'], ['August', 'Heu, Holz und Honig', 'Marwari', 'Sternschnuppennacht, 12. August'], ['September', 'Die Postkutsche fährt', 'Shire Horse', 'Erntewagen-Umzug']] },
  { jz: 'herbst', zeit: 'Oktober bis Dezember 2028', titel: 'Die große Vorstellung', schritte: [15, 16], monate: [
    ['Oktober', 'Kartoffelfeuer', 'New-Forest-Pony', 'Erntedank, 1. Oktober'], ['November', 'Proben im Schlosshof', 'Huzule', 'Martinsritt, 11. November'], ['Dezember', 'Tausend Lichter', 'Jütländer', 'Finale im Schloss']] },
];

export const PROBEN = [
  { id: 'abend', start: 42, titel: 'Sommerabend, 18:30 Uhr', text: 'Warme Sonne, lange Schatten, Dunst über den Hügeln.' },
  { id: 'nacht', start: 24, titel: 'Regennacht im Herbst', text: 'Fenster und Laternen beleuchten Hof und Wände.' },
  { id: 'ritt', start: 40, titel: 'Frühlingsmorgen vor dem Hoftor', text: 'Dichte Blumenwiese, die Ferne liegt im Dunst.' },
  { id: 'fluss', start: 20, titel: 'Der Fluss am frühen Abend', text: 'Das Wasser spiegelt Himmel und Bäume.' },
];

export const GRAFIK = [
  ['Licht und Himmel', 'Tages- und Jahreszeiten sind klar verschieden, dazu Gewitter mit Blitz und Böen, Nebel im Flusstal und das Lichterfest; Feuerwerk fehlt', '15'],
  ['Wasser und Wiese', 'Das Wasser spiegelt, die Wiesen sind dicht und blühen, am Meer laufen Wellen mit Gischt auf und die Flut verdeckt das Watt', 'fertig'],
  ['Pferde', 'Eigener Körperbau je Rasse, Fell mit Glanz, Staub und Winterfell, bewegliches Gesicht, Fohlen in fünf Größen; Zuschauer und große Vorführungen fehlen', '15'],
  ['Menschen', 'Eigene Gesichter mit sieben Mienen, zwölf Frisuren, Kleidung mit Falten, richtiger Sitz; Publikum und Kostüme fehlen', '15'],
  ['Landschaft', 'Fluss, Schlosshügel, Dorf, Buchenwald, Auen und Warte liegen in einem Tal, durch das man reitet, am Ende der Bahnstrecke die Küste; das Moor fehlt', '11'],
  ['Winter', 'Raureif am Morgen, Schnee auf Bäumen und Zäunen, Eiszapfen, Huf- und Schlittenspuren, Pferde unter Decken', 'fertig'],
  ['Gebäude', 'Schloss und sechs Häuser im Dorf sind von innen zu sehen; weitere Baustile für den eigenen Hof fehlen', '13'],
  ['Klang', 'Hufschlag je Boden, Schnauben, Vögel, Wind, Regen und ein Musikthema; Stimmen und weitere Musik fehlen', 'in jedem Schritt'],
];

export const BESTAND = [
  ['Kapitel', '10', '12'], ['Talwochen', '8', '104'], ['Pferderassen', '21', '45'], ['Gebiete zum Reiten', 'das ganze Tal mit Dorf, Buchenwald und Flussauen, dazu die Küste', 'dazu das Moor'], ['Neue Spielprinzipien', '4', '8'], ['Bauten und Dekorationen', '63', '103'], ['Tierarten neben den Pferden', '9', '39'],
];

export const GRUENDE = [
  ['Vorlieben, Herde, Eigenwille, Absatteln (Schritte 3 und 4)', 'The Mane Quest nennt genau diese Punkte, damit Pferde im Spiel lebendig wirken', 'https://www.themanequest.com/blog/2026/1/9/living-creatures-vs-meat-motorcycles-how-to-make-horses-in-games-feel-alive'],
  ['Feste Gangarten, Seitenansicht, Kamera, Sattelzeug (Schritte 2, 4 und 12)', 'Empfehlungen derselben Fachseite für Reitsteuerung und Kamera', 'https://www.themanequest.com/blog/2024/7/16/adding-horses-to-your-game-tips-resources-dos-and-donts'],
  ['Fußfolge und Longe (Schritte 3 und 8)', 'Kritik an The Ranch of Rivershine: Gangarten richtig, aber steif; das Longieren überzeugt nicht', 'https://www.themanequest.com/blog/2025/11/16/review-the-ranch-of-rivershine-an-almost-perfect-horse-game-and-what-we-can-learn-from-it'],
  ['Sattelzeug und Springen (Schritte 4 und 6)', 'Star Stable hat Ende 2025 sein Sattelzeug neu gebaut und arbeitet an dauerhaftem Springreiten', 'https://www.starstable.com/blog/december-2025'],
  ['Neue Mechanik immer mit einem Ereignis verbinden (Monatsthemen)', 'GameRefinery führt den Rekordumsatz von Hay Day im April 2026 auch darauf zurück', 'https://www.gamerefinery.com/mobile-game-market-review-april-2026/'],
];
