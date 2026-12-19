# Fase 6: bevindingen van de reviews op de server (`34ed139bb..02434073b`)

Drie reviews op de taken en de breinen: principes, juistheid en security. De AI kan zonder shell langs zijn
hulpmiddelen niets bij het team krijgen, er gaat geen tekst uit een verzoek naar het team, en terugzetten houdt zich
aan de regels van het delen. Wat hieronder staat, moet in één oplosronde. Elke oplossing van gedrag krijgt een test
die het naspeelt en eerst faalt.

## Moet

M1. **De controle vóór de push faalt op de samengevoegde boom.** De e2e van de breinen
(`packages/bonzaiwork-brains/e2e/brains.e2e.ts`, de stap "the to-do stands in the personal brain, in the notation")
kijkt in `taken.md` in de wortel van het persoonlijke brein; een taak die de AI in een chat van een project toevoegt,
staat nu in `10 Projects/<map>/taken.md`. Pas de stap aan op het nieuwe gedrag.

M2. **Een eigen taak delen toont eerst de hele regel (besluit A6 in `contract.md`).** Bouw de server ervoor:
- `GET /bonzaiwork/today/todos/:todoId/share` geeft `200 {line, version}`: de regel precies zoals hij in `taken.md`
  van het team komt, en een versie van die regel. Fouten: `404 todo_not_found`, `409 not_own`, `409 no_project`,
  `409 no_layer`, `409 not_open` (een afgevinkte taak wordt niet gedeeld), `409 refused_too_long` (langer dan een
  taak die de AI mag toevoegen), `409 refused_content` (er staat een plaatje of ingesloten notitie `![`, of HTML in),
  en `409 not_in_list` (de taak staat niet in `taken.md` van de werkmap van het project).
- `POST …/share` krijgt de body `{version}`. De server maakt de regel opnieuw uit wat er nu op schijf staat; wijkt de
  versie af (ook alleen de eigenaar, de datum of het vinkje), dan `409 todo_changed` en gaat er niets. Dezelfde
  weigeringen als de voorvertoning gelden hier opnieuw.
- De eigenaar die de server erbij zet, komt alleen uit de gegevens van dit project (de eigen naam in de lijst van het
  team van dít project). Kan dat niet zonder de namen uit andere projecten te gebruiken, zet er dan geen eigenaar bij
  en meld het.
- De regel komt bij het team alleen niet opnieuw als precies dezelfde regel er al staat; dezelfde tekst met een
  andere eigenaar, datum of stand is een andere regel.
- Na het versturen controleert de server in de tekst die naar het team ging dat de regel daar als taak gelezen
  wordt (een bestand dat eindigt in een niet afgesloten codeblok slikt hem anders in). Is dat niet zo, dan wordt er
  niets gestuurd (`409 refused_content`). De eigen regel gaat pas weg als de taak bij het team staat, en alleen als
  hij nog precies de regel van de versie is.

M3. **Een actie wordt getoetst op het hele bestand van het team in plaats van op wat ze verandert**
(`team-action.ts:81`). Een taak met een spatie aan het eind van de regel is nooit af te vinken, een codeblok voor
Obsidian of iets wat op een sleutel lijkt elders in `taken.md` van het team blokkeert elke taak in dat bestand, en
terugzetten naar een versie met harde regelovergangen wordt geweigerd; de gebruiker hoort alleen "geweigerd".

Richting: toets bij een actie alleen de regels die ze toevoegt of wijzigt. Een regel waarvan alleen het vakje
verandert, telt als een regel van het team. Bij terugzetten gelden de regels voor de hele oude versie wel, want die
tekst komt nieuw bij het team; de witruimteregel aan het eind van een regel geldt daar niet voor regels die het team
in die versie al zo had (de oude versie ís tekst van het team). Geen tweede set regels: breid de bestaande functies
uit met wat ze nodig hebben. Een eigen onzichtbaar teken of witruimte die de kaart niet toont, geeft
`refused_hidden_characters` met de regel; code voor Obsidian geeft `refused_content`.

M4. **Het vinkje kan op een andere regel landen dan de gebruiker zag.** Het kenmerk is een hash van brein, pad en
tekst met een volgnummer; zet een collega een regel met dezelfde tekst erboven, of wijkt de kloon op schijf af van
wat het team heeft, dan vinkt `withTodoDone` de verkeerde regel af.

Richting: `apply` zoekt de hele regel zoals de scan hem las (tekst, eigenaar, datum, stand), en het volgnummer telt
alleen tussen regels die helemaal gelijk zijn. Vindt hij die regel niet, dan is de taak veranderd.

M5. **Terugzetten controleert niet of de gekozen wijziging de notitie raakte** (`sync.ts`, `teamVersion`). Een
verzoek met een wijziging die een ander bestand raakte, draait ongemerkt een latere wijziging aan deze notitie terug;
een samenvoeg-commit zet de kant van de tweede ouder terug. Eis dat de wijziging precies één ouder heeft en dit pad
veranderde; anders `404 commit_not_found`. Staat de notitie al zo, dan `409 nothing_to_restore` in plaats van een
antwoord met de commit van een ander.

M6. **Principes, moet.** Eén vakje omzetten staat twee keer in `scan.ts` (`withTodoDone` en `setTodoDone`, met een
verschillende omgang met regeleinden): laat `setTodoDone` lezen, `withTodoDone` aanroepen en schrijven. De vorm van
een project staat drie keer in het pakket van de taken en nog eens uitgeschreven in `server-hooks.ts`: één type
`Project` in `types.ts` van de taken, en in de breinen het type dat er al is (`ProjectEntry`).

M7. **Een test die het geheel doorloopt** met de echte taken en de echte breinen, in
`packages/bonzaiwork-server-hooks/test`: een taak van het team afvinken via HTTP geeft één commit bij het team met
de vaste titel; een eigen taak delen met voorvertoning en versie; en de AI die in een chat van een project een taak
toevoegt, schrijft in de eigen lijst van dat project.

## Klein, in dezelfde ronde

K1. De chat die bij een eigen taak van een project start, krijgt een pad dat vanuit de werkmap niet klopt
(`service.ts:314`): noem het pad ten opzichte van de map waar de chat draait.

K2. Principes, kan: de tabel van foutcodes staat in beide pakketten (zet bij beide een verwijzing naar de ander en
naar `uitwerking.md` §2); `restoreSharedNote` werkt de laag twee keer bij en controleert het pad twee keer;
`projectsOf` krijgt vijf functies mee voor één aanroeper; nieuwe exports zonder aanroeper buiten het pakket;
`readTodo` leidt een ontbrekende laag af uit `brainKind` (een overgang die het plan niet vraagt); `taak_toevoegen`
scant twee keer en controleert het project van de chat dubbel; `removeTodo` herhaalt hoe een regel op zijn nummer
gevonden wordt.

## Vastgelegd, niet in deze ronde (afwijkingen)

- Wie naar de repository van het team mag schrijven, kan een wijziging maken met het e-mailadres van de gebruiker;
  Updates toont die dan als "Jij …".
- Een projectmap die de gebruiker zelf anders spelt dan de app haar maakte (hoofdletters), geeft op een schijf die
  daar geen onderscheid in maakt een lege eigen geschiedenis.
- Terugzetten van een notitie die daarna hernoemd is, zet haar onder de oude naam terug naast de nieuwe.
