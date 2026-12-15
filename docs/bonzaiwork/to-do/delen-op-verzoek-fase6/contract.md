# Fase 6: besluiten van de regie (het contract)

Fase 6 zet taken, geschiedenis en Updates op de twee lagen: de werkmap in het persoonlijke brein (eigen) en de kloon
van het team (gedeeld). Dit bestand legt de keuzes vast waar het plan niets over zegt. De ontwerper werkt ze uit tot
types, routes en foutgevallen; de eerste bouwer zet die als code neer. Wat hier staat is bindend voor de bouwers;
wie ziet dat een besluit niet op de code past, meldt het en bouwt er niet omheen.

## Wat de verkenning liet zien

- Taken van het team zijn nu alleen te lezen: afvinken en toevoegen geven `409 read_only`. De app biedt het wel aan,
  de demo laat het toe.
- In de kloon mag niets geschreven worden: een wijziging daar wordt bij het bijwerken teruggezet en naar `_bewaard/`
  gekopieerd. Elke actie op de gedeelde laag loopt dus langs de ene schrijver, `sendToTeam`.
- De functie waarmee de server zonder voorstel deelt (`shareToTeam`, kaart van fase 5, D15) is in fase 5 weggehaald
  tot er een aanroeper is. Fase 6 zet hem terug.
- Een geschiedenis per werkmap bestaat niet; de beurten staan wel in het persoonlijke brein, onder het pad van de
  werkmap.
- Updates toont nu ook wijzigingen in de eigen werkmap, en laat weg wat de gebruiker zelf deelde.

## De vaste eis

Bij een actie zonder kaart maakt de server de inhoud zelf uit de actie: de tekst van het team met die ene regel
afgevinkt, de regel uit de eigen `taken.md`, de versie van een notitie uit de geschiedenis van het team. Er gaat
nooit tekst uit het verzoek naar het team. Het verzoek noemt alleen waar het om gaat (een taak, een pad en een
versie).

## Besluiten

| | Besluit |
|---|---|
| T1 | **De vijf seconden lopen in de app.** Na een klik op een taak van het team toont de app hem als afgevinkt, met "Ongedaan maken"; pas na vijf seconden roept ze de server aan. Sluit de gebruiker de app binnen die tijd, dan is er niets gedeeld en staat de taak bij de volgende keer weer open. De server kent geen wachtende vinkjes |
| T2 | **Afvinken in de gedeelde laag.** De server haalt de stand van het team op, zoekt de regel van de taak, zet daar het vinkje en stuurt dat ene bestand. Bestaat de regel niet meer of is hij al afgevinkt, dan wordt er niets gestuurd en zegt het antwoord dat de taak veranderd is. Komt een collega ertussen, dan leest de server opnieuw en zet het vinkje opnieuw; een regel mag nooit dubbel in het bestand komen. Terugzetten van een vinkje gaat op dezelfde manier |
| T3 | **Elke regel met een vakje die de lijst toont, kan afgevinkt worden**, ook buiten `taken.md`, met hetzelfde mechanisme |
| T4 | **Waar taken staan.** Eigen taken van een project: `10 Projects/<Project>/taken.md` in de werkmap. Taken van het team: `taken.md` in de wortel van het brein van het team, zoals de code nu al doet voor een brein; het bestand ontstaat bij de eerste gedeelde taak. De server geeft bij elke taak mee uit welke laag hij komt en bij welk project hij hoort |
| T5 | **Een eigen taak alsnog delen.** De server leest de regel uit de eigen `taken.md`, voegt hem toe aan `taken.md` van het team en haalt hem, als dat gelukt is, uit de eigen lijst. Heeft de regel geen eigenaar, dan zet de server de eigen naam erbij, zoals nu bij een taak die in een project wordt toegevoegd. De regel gaat door dezelfde controles als een gedeelde notitie (geheimen, onzichtbare tekens); weigert de controle, dan blijft de taak eigen en ziet de gebruiker waarom. Dat de taak daarna een ander kenmerk heeft en uit "Start hier" of een vastgezette plek valt, nemen we voor lief |
| T6 | **De commit van een actie zonder kaart** heeft een vaste titel per soort actie (een taak afgevinkt, een taak gedeeld, een notitie teruggezet), niet de tekst van de taak. De auteur is de ingestelde naam en e-mail; ontbreken die, dan gaat er niets en zegt de app waar je ze invult |
| T7 | **Geen wachtrij voor acties zonder kaart.** Is er geen verbinding, dan mislukt de actie met een duidelijke zin en staat de taak weer zoals hij stond. De uitkomst is het antwoord van de route; er komt niets in de lijst van deelvoorstellen |
| T8 | **De AI deelt niets zonder kaart.** `taak_afvinken` en `taak_toevoegen` weigeren in de gedeelde laag met een zin: afvinken doet de gebruiker in de app, iets nieuws voor het team gaat via `/delen`. In een chat in een project komt een nieuwe taak van de AI in de eigen `taken.md` van dat project |
| T9 | **Dezelfde sleutel als het akkoord.** De drie routes die iets naar het team sturen (afvinken, een eigen taak delen, terugzetten) vragen wat het akkoord op een deelvoorstel vraagt. De ontwerper gaat na of de app dat voor deze routes kan; kan het niet, dan meldt hij het |
| H1 | **Twee geschiedenissen op het tabblad Brein van een project.** Eigen: de beurten in het persoonlijke brein die de werkmap van dit project raakten. Gedeeld: de geschiedenis van de kloon. Een project zonder gedeelde laag toont alleen de eigen |
| H2 | **Terugzetten in de eigen geschiedenis** blijft zoals het is, voor een notitie en voor een hele beurt |
| H3 | **Terugzetten in de gedeelde laag is een deelactie**, alleen voor één notitie (niet een hele wijziging terugdraaien). De app vraagt een bevestiging die zegt dat het team dit krijgt. De server haalt de oude versie uit de geschiedenis van het team, laat haar door de regels van het delen gaan en stuurt haar. Wijzigde een collega de notitie intussen, dan gaat er niets en zegt de app dat. Een bestand weghalen door terug te zetten kan niet |
| U1 | **Updates toont van het brein alleen wat met het team gedeeld is**: de wijzigingen in het brein van het team, met wie het deed, ook die van de gebruiker zelf ("Jij deelde …"). Wijzigingen in de eigen werkmap staan er niet meer. De server zegt per regel of hij van de gebruiker zelf is (vergeleken op e-mailadres); het adres zelf gaat niet naar de app. Wat Updates verder toont en niet uit het brein komt (gesprekken, routines), blijft zoals het is |
| C1 | **De regel onder een beurt.** In een chat in een project verdwijnt de regel over bijwerken van het brein; onder een beurt staat alleen nog de uitkomst van een deelactie. In "Mijn agent" met een eigen repository blijft de regel, zonder het woord "gedeeld" |
| D1 | **De demo doet wat de server doet**: eigen taken per project, taken van het team met de vijf seconden, een eigen taak delen, de twee geschiedenissen, terugzetten met bevestiging, en de fouten. Paden in de demo volgen de indeling van nu. Nieuwe demogegevens noemen geen bedrijven of personen; rollen ("de boekhouder") mogen |

## Niet in deze fase

- Een hele wijziging in de gedeelde laag terugdraaien.
- Een wachtrij voor acties zonder kaart als er geen verbinding is.
- Uitgesloten mappen van het persoonlijke brein: die blijven zoals ze zijn (bouwplan, fase 6).

## De uitwerking, en wat de regie over de open punten besliste

De ontwerper heeft de besluiten uitgewerkt in `uitwerking.md`: de ene ingang naar het team zonder kaart
(`shareToTeam`), de types en routes, wat de app per scherm krijgt, wie welk bestand schrijft en welke tests er
moeten bestaan. Dat bestand is bindend, met deze aanvullingen:

| | Besluit |
|---|---|
| A1 | **Een vakje in een bestand dat de padregel weigert** (`_system/…` behalve de index, `harness/…`, een instructiebestand) staat wel in de lijst maar kan niet afgevinkt worden; de app zegt waarom. Geen uitzondering op de padregel |
| A2 | **Een actie zonder kaart voegt nooit samen.** Ze stuurt het bestand als gewone wijziging; wijzigde het team het bestand intussen, dan leest de server opnieuw en past hij de actie opnieuw toe, hooguit drie keer. Het samenvoegen van aanvullingen blijft alleen voor een deelvoorstel met kaart |
| A3 | **Terugzetten in de gedeelde laag noemt wat de gebruiker zag** (`seen`: de bovenste regel van de gedeelde geschiedenis in de app). Kwam er daarna iets bij voor die notitie, dan gaat er niets |
| A4 | **In de eigen geschiedenis van een project kan alleen een notitie teruggezet worden.** Een hele beurt terugdraaien raakt ook wat buiten de werkmap veranderde; dat blijft op de pagina van "Mijn agent" |
| A5 | **Aangenomen zoals geadviseerd:** bij "geen verbinding" kan een verzending toch zijn aangekomen en ziet de gebruiker dat pas na het bijwerken; een collega die een regel met dezelfde tekst erboven zet, kan het vinkje op de andere regel laten komen; twee vensters kunnen vijf seconden iets anders tonen; iets nieuws rechtstreeks voor het team toevoegen kan niet (eerst eigen, dan delen, of `/delen`); "Delen met het team" bij een taak vraagt geen extra bevestiging; `brainKind` blijft naast `layer` tot fase 7 |

## Gewijzigd na de security-review: een eigen taak delen

| | Besluit |
|---|---|
| A6 | **Een eigen taak delen toont eerst de hele regel, en de klik geldt voor precies die regel.** Dit vervangt in T5 en A5 "geen extra bevestiging". De app vraagt de server om een voorvertoning: de regel zoals hij in `taken.md` van het team komt, met een versie daarvan. De bevestiging toont die regel letterlijk en volledig. Het verzoek om te delen noemt de versie; is de regel intussen veranderd (ook alleen de eigenaar, de datum of het vinkje), dan gaat er niets. De server neemt de regel alleen uit `taken.md` van de werkmap, niet uit een andere notitie. Een regel die langer is dan een taak die de AI mag toevoegen, of waar een plaatje, een ingesloten notitie of HTML in staat, kan zo niet gedeeld worden: dat gaat via `/delen`, met een kaart. De eigenaar die de server erbij zet, komt alleen uit de gegevens van dit project |

Waarom: de rij in de lijst kapt de tekst af en toont de eigenaar niet, terwijl de hele regel naar het team gaat. Een
AI die is omgepraat, kan in de eigen lijst een regel zetten met een gewoon begin en daarachter iets wat een collega
schaadt (een plaatje op afstand met gegevens in het adres). Zonder dat de gebruiker de hele regel ziet, is de klik
geen akkoord op wat er gaat; dat is dezelfde eis als bij de deelkaart.
