# Fase 5: besluiten van de regie (het contract)

Dit bestand hoort bij `docs/bonzaiwork/to-do/delen-op-verzoek-fase5/kaart.md` (de kaart en het voorstel).
Het voorstel in de kaart (D1 tot en met D21 en de tabel "Dreigingen en hoe het ontwerp ze dicht") **geldt als
contract**, met de besluiten hieronder. Waar dit bestand en de kaart elkaar tegenspreken, geldt dit bestand.
Waar de code anders blijkt dan de kaart zegt: bouw wat het doel haalt, en meld het verschil.

Stand van de code: `b3942a316` op `claude/laughing-thompson-1ta5vn`.

## Het doel in één alinea

De gebruiker typt `/delen` (of `/share`) in een chat in een project. De AI stelt met het hulpmiddel
`brein_delen` voor welke notities naar het team gaan, met hun volledige inhoud en hun pad in de gedeelde
laag. De gebruiker ziet in die chat één kaart met precies wat er gaat en waarheen, en klikt. Pas dan schrijft
de **server** precies die inhoud in de kopie van het team, legt het vast en verstuurt het naar de
hoofdbranch van het team. De AI doet geen git en kan zelf geen akkoord geven. Niets anders dan wat op de
kaart stond, gaat naar het team.

## Besluiten (R1 tot en met R20 uit de kaart)

| | Besluit |
|---|---|
| R1 | Het concept staat vanaf het voorstel bevroren in de opslag van de server, niet in de werkmap. Alleen als het niet gedeeld wordt (afgewezen, mislukt, conflict) komt de eigen versie in de werkmap, zodat er niets kwijtraakt |
| R2 | Het onderwerp van wat naar het team gaat is de titel die de AI voorstelt en die op de kaart staat, niet de titel van de chat. Geen chat-id in de geschiedenis van het team |
| R3 | Grenzen: 256 KiB per notitie, 20 notities per voorstel, 1 MiB samen, als constanten op één plek |
| R4 | Conflict: alles of niets per voorstel |
| R5 | De padregel is de regel die er al is (alleen gewone Markdown, geen map van de engine, de naamvergelijking van fase 4) met daarbovenop: geen `AGENTS.md`, `CLAUDE.md` of `CONTEXT.md` op welke diepte ook, geen verborgen namen, niet in `HARNESS/`, en in `_system/` alleen `Index.md` |
| R6 | Een notitie met code voor een plug-in van Obsidian (een codeblok `dataviewjs`, inline `$=`, Templater `<% … %>`) wordt geweigerd, bij het voorstel en bij het akkoord |
| R7 | Geen markering van verwijzingen op de kaart in deze fase |
| R8 | Engine v1: meten of de sessie meekomt met de aanroep van het hulpmiddel. Komt hij niet mee, dan weigert `brein_delen` op v1 met een zin; geen terugval die raadt uit welke chat het komt |
| R9 | Delen vraagt een ingestelde naam en e-mail. De kaart toont ze en laat ze invullen als ze ontbreken. Nooit een stille terugval op wat er toevallig op de computer is ingesteld |
| R10 | De knop bij de vraagkaart heet voorlopig "Stoppen" in plaats van "Overslaan", en het commentaar en de demo kloppen met wat de engine doet (de beurt stopt). De definitieve tekst volgt in fase 7 |
| R11 | 5A schrijft de e2e in ronde 2; de controleur draait hem in ronde 3 |
| R12 | De hele map van de app is voor de schrijfhulpmiddelen van de AI dicht (`edit:<stateDir>/*` deny). 5A meet met de probe dat de regel werkt en niets breekt wat de AI daar hoort te kunnen |
| R13 | Dat het token van de host leesbaar is voor een proces van dezelfde gebruiker (en de AI dus met de shell zelf akkoord zou kunnen geven) blijft zo en staat als bekende grens in de PR en de afwijkingen. De security-review van ronde 3 weegt het |
| R14 | Een afgewezen voorstel gaat meteen weg; elk ander na 24 uur |
| R15 | Weghalen van de laag wacht op een lopende deelactie. Het afbreekbaar maken van het ophalen (G43) blijft liggen |
| R16 | **Anders dan het advies:** de bestaande commando's die sinds fase 3 niet meer kloppen (stap 1 zoekt `HARNESS/MAP.md` in de werkmap; `onthoud.md` zegt dat het projectbrein vanzelf wordt bijgehouden) past 5C nu aan, in dezelfde versie van de harness. Een commando dat de AI de verkeerde kant op stuurt, wacht niet tot fase 7 |
| R17 | `/delen` en `/share`: twee bestanden met dezelfde inhoud en een test die eist dat ze gelijk zijn |
| R18 | Het inrichten van een lege repository verstuurt via hetzelfde stuk code als het delen: één weg naar het team |
| R19 | Drie bestanden voor de bouw in `.claude/agents/`: de uitvoerder en de beoordelaar van de lektoets, en de gebruikerstest |
| R20 | "Voor jou" toont open deelvoorstellen, en een conflict of fout die pas na het wachten kwam |

## Wie schrijft wat (één schrijver per bestand per ronde)

Zoals D21 van de kaart. Ronde 1: één contractbouwer. Ronde 2: 5A (`packages/bonzaiwork-brains/**`,
`docs/bonzaiwork/frontend-contract.md`), 5B (`apps/bonzaiwork/**`), 5C (`packages/bonzaiwork-harness/**`,
`.claude/agents/**`). `PATCHES.md`, de kennisbank en `docs/bonzaiwork/to-do/**` zijn van de regie.

## Vaste regels voor elke bouwer

- Alleen pnpm. TypeScript zonder `any`, zonder typecasts en zonder `as` tenzij het echt niet anders kan.
- Een wijziging of nieuw bestand buiten de eigen mappen van BonzaiWork vraagt een rij in `PATCHES.md`
  (`node scripts/bonzaiwork/check-patches.mjs`); meld de rij, de regie zet hem erin.
- Geen schakelaar en geen oud pad ernaast.
- **De AI in het product doet geen git en BonzaiWork bewaart geen tokens: alles wat vastlegt of verstuurt is
  code op de server, over SSH.**
- Wat je weghaalt, volg je tot de laatste lezer en de laatste schrijver (ook tests, de demo,
  `docs/bonzaiwork/frontend-contract.md` en de README van het pakket).
- Elk nieuw gedrag en elke oplossing krijgt een test die eerst faalt.
- De repo is openbaar: geen namen van klanten, prospects, partners of buitenstaanders; testmateriaal en
  demogegevens zijn verzonnen.
- Het persoonlijke brein en de werkmap zijn van de gebruiker: er mag nooit werk verloren gaan. Een regel of
  aanwijzing die gedeelde code kan raken, mag het persoonlijke brein nooit anders laten werken dan hier staat.
- Weggooien of kopiëren gaat nooit door een koppeling heen.
- Eén bron voor elke regel (de padregel, de naamvergelijking, de grenzen, de zinnen): geen tweede lijst die
  kan uiteenlopen. Dit was in fase 4 telkens de oorzaak van een opening.
- Geen woorden uit git in wat de gebruiker leest. UI volgt `DESIGN.md`.

## Wat fase 4 leerde, en wat dat hier betekent

De reviews van fase 4 vonden zeven wegen langs de grens, telkens op een plek waar inhoud van een ander op de
computer van de gebruiker kwam. Delen is dezelfde grens van de andere kant. Bouw daarom zo dat een test laat
zien wat er **niet** kan: dat de server niets schrijft buiten wat op de kaart stond, dat de AI geen akkoord
kan geven, dat een pad niet buiten de regel kan vallen. Schrijf die tests als aanvaller.
