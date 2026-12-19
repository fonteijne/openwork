# Fase 5: bevindingen van de gebruikerstest op de demo (stand `ca0cf4c31`), voor de app

Een tester die het plan niet kent liep `/delen` in de demo drie keer door (een deel delen, tegenhouden bij de vraag,
tegenhouden bij de kaart). De schermafdrukken staan in
de scratchpad van die sessie (niet bewaard) (de namen staan bij elk punt).

## Moet

U1. **Na tegenhouden leest het scherm alsof er gedeeld is** (blokkeert; `g2.png`, `h3.png`). Na "Stoppen" bij de
vraag of "Niet delen" op de kaart staat onder de beurt nog steeds de regel "Gedeeld met het team: 2 notities" van
een eerdere keer; nergens staat dat deze poging is tegengehouden of dat er niets is verstuurd ("Niet delen" geeft
alleen een korte melding rechtsonder die verdwijnt). Eis: de regel over een deelpoging hoort bij de beurt waarin het
voorstel gedaan is, niet bij de laatste beurt van de chat; en na "Niet delen" staat er blijvend in de chat dat er
niets naar het team is gegaan. (De server haalt een afgewezen voorstel meteen weg; het antwoord op de beslissing
geeft het nog één keer terug.)

U2. **De gebruiker kan delen zonder alles gezien te hebben, en lezen is lastig** (blokkeert; `e2.png`, `e3.png`,
`e4.png`, `e5.png`, `e7.png`). Een lange notitie zit in een vak van ongeveer zeven regels met een eigen scrollbalk;
na "Alles tonen" is er nog steeds een scrollbalk; het tweede bestand heeft weer een eigen vak. De knop "Delen" is
altijd actief. **Besluit van de regie** (dit vervangt het eerdere "blijft voorlopig zo"):
- geen vak met een eigen scrollbalk in de kaart: een lange notitie toont zijn eerste regels en een knop
  "Alles tonen" die hem helemaal uitklapt, in de pagina zelf;
- "Delen" werkt pas als geen enkele notitie nog ingeklapt is; tot die tijd zegt de kaart bij de knop wat er nog te
  bekijken is (bijvoorbeeld "Bekijk eerst alle notities: nog 2 ingeklapt"), en die regel brengt de gebruiker met één
  klik naar de eerste ingeklapte notitie; "Niet delen" werkt altijd;
- bij een gewijzigde notitie geldt het verschil als gezien als de gewijzigde regels helemaal zichtbaar zijn
  (uitgeklapt); "Hele notitie tonen" blijft een keuze, geen plicht;
- verandert het voorstel (de regel van B3), dan is alles weer ingeklapt wat lang genoeg is om in te klappen.
Met tests: delen kan niet met een ingeklapte notitie, ook niet met Enter; na uitklappen wel.

U3. **`---` staat op de kaart als `--`** (`e2.png`). Wat de kaart toont moet teken voor teken zijn wat er gaat: toon
de tekst van een notitie in een lettertype en met instellingen die niets samenvoegen of vervangen (geen ligaturen,
geen typografische vervanging), en toets dat drie streepjes als drie streepjes in de pagina staan en te zien zijn.

## Ook

U4. De labels "Nieuw", "Gewijzigd" en "Aanvulling" zijn niet uitgelegd, en het pad leest als techniek. Geef elk label
een uitleg (een `title` is niet genoeg voor wie niet zweeft: één korte regel onder het pad, bijvoorbeeld "Aanvulling:
deze regels komen erbij in een bestand van het team") en toon de naam van de notitie groot met de map klein
erboven; de volledige plek blijft te lezen.

U5. Na een geslaagd delen zegt de regel "Gedeeld met het team: 2 notities" niet welke. Noem de namen (bij veel:
de eerste twee en het aantal).

U6. Demo: in een project zonder gedeelde laag stelt de demo eerst de vraag wat er gaat en zegt pas daarna dat er
niets te delen is (`c1.png`, `c4.png`). Het echte commando stopt bij stap 1, vóór de vraag. Laat de demo hetzelfde
doen: geen vraag, meteen de zin dat dit project nog geen gedeelde laag heeft en waar je die toevoegt.

U7. Demo: de speelronde biedt in elke chat dezelfde opties over een overleg over een lancering aan, ook in een chat
over een offerte (`e1.png`); de optie "de notitie helemaal" bevat alle andere opties. Laat de opties aansluiten op
de chat waarin `/delen` getypt wordt (de titel en een of twee onderwerpen van die chat volstaan), en geef geen optie
die de andere omvat. Een tweede `/delen` in dezelfde chat voegt de regel in `_system/Index.md` niet nog een keer toe
(`h2.png`).

## Voor fase 7 (niet nu; alleen ter kennisgeving)

- Na het kiezen van `/delen` staat er een blauw blokje in het invoerveld en moet de gebruiker nog een keer op Enter
  drukken.
- Weigert het hulpmiddel, dan staat er "Gebruikte Breinen: brein delen · mislukt" en "Technische details".
- Escape sloot de vraagkaart niet toen de tester het probeerde.
- De optie "Wat er over een collega is gezegd: een eigen keuze" begreep de tester niet.

## Besluit van de regie, geen werk

- Geen markering op de kaart van wat over een persoon gaat (R7).
- De zin van de AI "De kaart staat klaar; daar beslis jij wat er gaat." blijft na het delen in de chat staan: dat is
  de beurt van de AI; de regel eronder zegt wat er daarna gebeurde.

## Stand bij de overdracht

Geen van deze punten is opgelost: de bouwer is gestopt vóór zijn eerste wijziging. Wat hij in de code zag:

- **U1:** `ShareTurnLine` in `features/chat/chat-view.tsx` staat onder de laatste beurt van de chat en kiest één
  voorstel via `shareForLine`. De regel moet aan de beurt van het voorstel hangen (bijvoorbeeld de laatste beurt
  waarvan het eerste bericht vóór `share.at` gemaakt is). Een afgewezen voorstel is weg van de server, dus voor "er
  is niets gedeeld" moet de app zelf een blijvende notitie bewaren (id, chat, tijd, titel), gevuld uit het antwoord
  van `decideShare` met de staat `rejected`.
- **U2:** de scrollbalk komt niet uit het ingeklapte deel (`Folded`) maar uit de `Callout`: het vak heeft
  `overflow-y-auto` omdat de dock in `chat-view.tsx` `max-h-full` heeft. Zonder eigen scrollbalk moet de deelkaart
  in de pagina staan (de scroller van de chat) in plaats van in de dock; alleen `Folded` aanpassen is niet genoeg.
- **U6 en U7:** `share()` in `backend/demo/replies.ts` stelt altijd eerst de vraag, met vaste onderwerpen;
  `offerShare` in `backend/demo/brains.ts` weigert pas na de vraag als er geen gedeelde laag is.
