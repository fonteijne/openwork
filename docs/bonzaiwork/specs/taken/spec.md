# Taken: specificatie

Wat taken in BonzaiWork zijn en doen, en waarom: afvinkregels in de notities van de gebruiker, die BonzaiWork vindt, op
volgorde zet en op één pagina toont. Hoe het gebouwd is, staat in [plan.md](plan.md).

| | |
|---|---|
| **Status** | Gebouwd en in `nightly`. Alles staat uit tot de gebruiker de agent aanzet. Taken van het team en een taak delen zijn gebouwd, maar staan achter `bonzaiworkTeamKnowledge`, die standaard uit staat. Wanneer het pakket voor het eerst in `nightly` kwam, is in de gelezen (ondiepe) geschiedenis niet te zien; het plan noemt alle vier de fasen gebouwd en is van 13 november 2026. |
| **Peildatum** | 25 december 2026. De code is gelezen op commit `986ab2457`. |
| **Bronnen** | [`persoonlijke-agent-plan.md`](../../persoonlijke-agent-plan.md) §0, §1 en §2; [`frontend-contract.md`](../../frontend-contract.md) §7.5; [`ontbrekende-server-routes.md`](../../ontbrekende-server-routes.md); [contract van fase 6](../../to-do/delen-op-verzoek-fase6/contract.md); [werklijst van fase 7](../../to-do/delen-op-verzoek-fase7/werklijst.md); [afwijkingen](../../to-do/delen-op-verzoek-afwijkingen.md); [`architectuur/persoonlijke-agent.md`](../../kennisbank/knowledge/architectuur/persoonlijke-agent.md) (concept); [`ui-v2.md`](../../ui-v2.md) |
| **Besluiten** | [`taken-als-checkbox`](../../kennisbank/knowledge/besluiten/functies/taken-als-checkbox.md) en enkele in `besluiten/breinen/` en `besluiten/platform/` (bijlage A) |
| **Grenst aan** | [teamkennis](../teamkennis/spec.md) (leidend voor afvinken bij het team, een taak delen, `team.md` en de naam van de gebruiker), [voor-jou](../voor-jou/spec.md) ("Start here", "Not now", de focusregel, "Close the day", dagplan, parkeren, de regels op Voor jou), [agent-rondes](../agent-rondes/spec.md) (de schakelaar van de agent, rondes, beloftes, agenda en mail), [my-agent](../my-agent/spec.md) en [my-agent-opslag](../my-agent-opslag/spec.md) (de map en het vastleggen), [projecten](../projecten/spec.md) (de map van een project), [werkwijzen-en-skills](../werkwijzen-en-skills/spec.md) (de skills die taken opschrijven), [app-shell](../app-shell/spec.md) (zijbalk en palet), [releaseschakelaars](../releaseschakelaars/spec.md) (de vlaggen), [chat](../chat/spec.md) (de stappenlijst die de AI binnen een sessie bijhoudt; dat is iets anders) |
| **Beslist door** | de eigenaar van BonzaiWork |

## Hoe je dit leest

- Dit is een specificatie volgens spec-driven development. `spec.md` zegt wat het product doet en waarom, `plan.md` hoe
  het gebouwd is. Een volgende ronde begint hier: eerst de specificatie, dan het plan, dan de code.
- De specificatie beschrijft wat er nu is, niet wat er moet komen. Waar een document en de code verschillen, volgt ze de
  code en noemt ze het verschil in §13. Wat nog beslist moet worden, staat in §14.
- Teksten van de app staan in het Engels tussen aanhalingstekens, zoals de app ze toont ("Add task"). Zinnen van en voor
  de AI zijn Nederlands. `<tekst>` is een ingevulde waarde.
- De notatie gebruikt twee tekens: het **kalenderteken** (U+1F4C5) en de **zandloper** (U+23F3). Ze staan hier in
  woorden; in een bestand staat het teken zelf.
- Nummers: `US` gebruikersverhaal, `FR` functionele eis, `NFR` niet-functionele eis, `SC` succescriterium, `RG`
  randgeval, `BG` bekende grens, `K` tegenspraak, `OV` open vraag.
- Tussen haakjes staat waar een eis vandaan komt. Dezelfde letter betekent per document iets anders, daarom:
  - `agent T1`: een beslissing uit het plan van de persoonlijke agent; `agent-plan` §2.1: een paragraaf van dat plan;
  - `fase 6 T3`, `fase 6 A1`: het contract van fase 6 van delen op verzoek;
  - `fase 6 M4`, `fase 6 N1`, `fase 6 N2`, `fase 6 B2`: bevindingen uit de reviews van fase 6;
  - `A55`: een punt uit de werklijst van fase 7;
  - `P38`, `G67`: de afwijkingen van delen op verzoek;
  - `V2-6`, `V3-2`: een besluit uit `ui-v2.md` of `ui-v3.md`; `ui-v2`: dat document als geheel;
  - `DESIGN S5`: een regel uit `DESIGN.md`;
  - `eerste-release-persoonlijk`: de naam van een besluit in de kennisbank;
  - `test`: een test of het commentaar daarbij; `code`: alleen de code zegt het.
- "Afgeleid" betekent: de code laat het zien, maar geen test of document zegt het, en het is niet in de app nagebootst.
- Merktekens in deze specificatie:
  - **[VLAG UIT]** gebouwd, achter een schakelaar die standaard uit staat; staat er geen andere naam bij, dan is dat
    `bonzaiworkTeamKnowledge`;
  - **[OP SLOT]** zichtbaar, maar op slot;
  - **[DEMO]** komt alleen in de demo voor;
  - **[VOORSTEL]** niet gebouwd;
  - **[NIET GEMETEN]** niet getest op dat platform of met het echte systeem;
  - **[OPEN]** de eigenaar moet nog beslissen.

## 1. In het kort

Een taak is één regel met een vakje in een Markdown-bestand van de gebruiker:

```markdown
- [ ] Offerte versturen @naam <kalenderteken> 2026-11-20
- [ ] Antwoord van de leverancier <zandloper> 2026-11-19
- [x] Planning rondgestuurd
```

Er is geen database met taken. **De notities zijn de bron.** De server leest bij elke vraag alle Markdown-bestanden in
My agent, met daarin de mappen van de projecten, en maakt daar een lijst van. Daar komt geen AI aan te pas.

De pagina "Tasks" (`#/taken`) toont de open taken van de gebruiker in groepen: "Overdue", "Today", "This week" en
"Later", en daaronder wat geen datum heeft of verder dan 30 dagen weg is. De gebruiker voegt er taken toe, vinkt ze af en
zet ze weer open. Een nieuwe taak komt altijd in een eigen lijst: `taken.md` in My agent of `taken.md` in de map van een
project. De tekst, de datum of het project van een taak wijzigen kan niet in de app; dat gebeurt in de notitie of via een
sessie met de AI.

De AI kent dezelfde taken. Hij heeft drie hulpmiddelen: de lijst lezen, een taak toevoegen en een eigen taak afvinken.

Alles hangt aan één schakelaar: "Your agent works on For you and Tasks" in de instellingen. Die staat uit tot de gebruiker
hem aanzet. Zonder die schakelaar toont "Tasks" alleen hoe je hem aanzet.

**[VLAG UIT]** Met teamkennis aan leest BonzaiWork ook de taken in de teamkennis van elk project. Ze staan in een eigen
groep "Team tasks". Afvinken gaat dan na vijf seconden bedenktijd naar het team, en een eigen taak kan met "Share" naar de
lijst van het team. Staat teamkennis uit, zoals in de eerste release, dan is daar niets van te zien.

## 2. Waarom

Vandaag (nu Voor jou) toonde eerst alleen wat op de gebruiker wachtte van agents: toestemmingen, vragen en mislukte sessies.
Wat op hem wachtte van de wereld (taken, mail, afspraken, beloftes) stond er niet (`agent-plan` §0). Het plan richt zich op
iemand die moeite heeft met kiezen en beginnen. Voor hem is een overzicht alleen "een tweede inbox"; het doel is
"uitvoeren omzetten in beoordelen". Voor taken volgt daaruit:

1. **De notities zijn de bron, in één notatie** (`agent T1`). De agent moet taken kunnen vinden zonder eigen database en
   zonder model. Een regel in Markdown is te lezen in elke editor, ook in Obsidian, en de AI en de gebruiker schrijven
   hetzelfde.
2. **Een regel overal telt.** Een vakje in een verslag is net zo goed een taak als een regel in `taken.md`, en is ook
   daar af te vinken (`fase 6 T3`).
3. **Geen taak verdwijnt uit beeld.** Eerst toonde de lijst alleen taken met een datum binnen 30 dagen. Een nieuwe taak
   zonder datum verdween dan, terwijl de app "Added" zei. Daarom kwam er een groep voor de rest (`A57`).
4. **Eigen is eigen.** Een nieuwe taak komt nooit bij het team. Naar het team gaat alleen iets na een handeling van de
   gebruiker (`fase 6 T4`, `P41`).
5. **Eén regel per wijziging.** Afvinken of toevoegen verandert één regel; de rest van het bestand blijft zoals het was,
   ook de regeleinden. Het zijn de notities van de gebruiker of van zijn team.
6. **Uit tot de gebruiker het aanzet** (`agent T10`).

**Geschiedenis die een keuze verklaart.** Eerst was een project zelf het brein van het team, en stond een taak van een
project dus altijd bij het team. Sinds delen op verzoek (december 2026) is een project een map in My agent, met de
teamkennis ernaast. Een taak staat sindsdien op een van twee plekken: eigen, of van het team. In oudere documenten heet de
teamkennis nog "project-brein". Op 18 december 2026 is besloten dat de eerste release alleen persoonlijk is; teamkennis
ging achter een vlag (`eerste-release-persoonlijk`).

## 3. Begrippen

| Begrip | In de app | In code en docs | Betekenis |
|---|---|---|---|
| Taak | "task" | `Todo`, to-do | Een opsommingsregel met een vakje en tekst, in een Markdown-bestand dat BonzaiWork leest. |
| De notatie | – | `notation.ts` | De vorm van zo'n regel: vakje, tekst, hoogstens één eigenaar, hoogstens één datum. |
| Eigenaar | niet te zien in de lijst | `owner`, handle, `@naam` | Wie de taak doet of bijhoudt. |
| Deadline | een datum, "Mon 16 Nov" | `dueKind: "deadline"`, kalenderteken | De dag waarop de taak af moet zijn, of een belofte van de eigenaar. |
| Wachten op | "wait until Mon 16 Nov" | `dueKind: "waiting"`, zandloper | De dag tot wanneer de eigenaar op iemand anders wacht. Wie dat is, staat in de tekst. |
| Eigen lijst | "your own list" | `taken.md` | Het bestand in My agent of in de map van een project waar een nieuwe taak in komt. Taken in andere bestanden tellen ook. |
| Eigen taak | "Your tasks" | `layer: "own"` | Een taak in My agent, ook in de map van een project. |
| Taak van het team | "Team tasks", "Team task" | `layer: "shared"` | Een taak in de teamkennis van een project. |
| Mijn taak | – | `mine` | Een taak van de gebruiker: met zijn `@naam`, of zonder eigenaar in My agent. |
| Werk van het team zonder eigenaar | – | backlog | Een taak in de teamkennis zonder `@naam`. |
| Eigen `@naam` | "You @name in tasks" | `settings.handle`, `handles` | De namen waaronder de gebruiker in taken staat. |
| Emmer | "Overdue", "Today", "This week", "Later" | `bucket`: `late`, `today`, `week`, `later` | De groep van een taak op grond van zijn datum. |
| Zonder datum of ver weg | "Without a date or more than 30 days away" | `unlisted` | De open taken die in geen emmer passen. |
| Vandaag afgevinkt | "Checked off today" | `done` | Wat vandaag via BonzaiWork is afgevinkt. Dit lijstje staat los van de notities (FR-051). |
| Kenmerk | – | `todoId` | Het nummer waarmee app, server en AI dezelfde taak bedoelen. |
| Losse zin | – | prose todo | Een zin die op een taak lijkt maar geen vakje heeft ("actie: …"). |
| De agent | "Your agent" | `today`, Vandaag, MCP-server `vandaag` | Het onderdeel dat taken, mail en agenda bijhoudt. Taken hangen aan zijn schakelaar. |

Woorden die meer dan één ding betekenen:

- **Taak** is hier een regel in een notitie. De AI kan binnen een sessie ook een eigen lijstje met stappen bijhouden; dat
  is een kaart in de sessie, geen eigen lijst, en staat niet op "Tasks" ([chat](../chat/spec.md)).
- **Mijn** en **eigen** zijn niet hetzelfde. Eigen zegt waar de regel staat; mijn zegt voor wie hij is. Een taak van het
  team met de `@naam` van de gebruiker is van hem, maar niet eigen. Een regel in My agent met de `@naam` van een ander is
  eigen, maar niet van hem (BG-02).
- **Vandaag** is in oudere documenten de pagina die nu Voor jou heet, en in de lijst de emmer "Today".

## 4. Doelen en wat er bewust niet is

**Doelen**

- **D-1** BonzaiWork vindt elke taak in de notities zonder database en zonder model (`agent T1`).
- **D-2** De gebruiker ziet al zijn open taken op één pagina, op volgorde van dringendheid (`A57`).
- **D-3** Toevoegen, afvinken en weer openzetten kan zonder een notitie te openen (`ui-v2`).
- **D-4** Een wijziging raakt precies de bedoelde regel, of niets (`fase 6 T2`).
- **D-5** De AI schrijft en leest taken in dezelfde notatie, en brengt nooit zelf een taak naar het team (`P41`).
- **D-6** Er gebeurt niets tot de gebruiker de agent aanzet (`agent T10`).

**Bewust niet gebouwd**

- Een eigen database voor taken, of een model dat ze zoekt: één notatie die zonder model te vinden is, was de keuze
  (`agent T1`).
- Een nieuwe taak rechtstreeks bij het team zetten: eerst eigen en dan delen, of `/delen` (`fase 6 A5`, `P41`).
- Losse zinnen stil omzetten in taken: de AI stelt het voor en schrijft pas na een ja (`agent T9`).
- Een gedeelde taak terughalen naar de eigen lijst: dat raakt het werk van collega's. "Terug naar mijn lijst" komt na de
  MVP, als gebruikers erom vragen (`P45`).
- Een wachtrij voor vinkjes zonder verbinding (`P40`).

**Niet gebouwd, zonder vastgelegd besluit**

- **[VOORSTEL]** Een taak bewerken (tekst, datum, project) in de app. `ontbrekende-server-routes.md` stelt er een route
  voor voor; die bestaat niet (OV-03).
- Een taak verwijderen of verplaatsen, of een eigenaar kiezen, in de app. Reden niet vastgelegd.
- Filters, zoeken en een eigen sortering op "Tasks". Hetzelfde document noemt filters "eventueel".
- Werk van het team zonder eigenaar en taken van collega's tonen, en een knop om zo'n taak op te pakken (OV-05).
- Herhalende taken, prioriteiten, subtaken, tags en herinneringen. Ze staan in geen van de gelezen bronnen.

## 5. Wie ermee te maken heeft

| Rol | Wat hij doet |
|---|---|
| Gebruiker | Zet de agent aan, voegt taken toe, vinkt ze af, en schrijft of wijzigt ze in zijn notities. |
| De AI | Leest de lijst, zet een taak in een eigen lijst en vinkt een eigen taak af. Schrijft taken in notities in de notatie. Raakt taken van het team niet aan. |
| De server | Leest de notities, bepaalt van wie een taak is en in welke volgorde hij staat, en wijzigt de ene regel. |
| De app | Toont de lijst, en houdt bij een taak van het team de vijf seconden bedenktijd bij. |
| Beheerder van een installatie | Kan de hele agent, en dus ook "Tasks", uitzetten met `BONZAIWORK_TODAY=0`. |
| Teamlid **[VLAG UIT]** | Heeft taken in de teamkennis, vinkt ze af en deelt eigen taken. |
| Collega zonder BonzaiWork **[VLAG UIT]** | Ziet en wijzigt dezelfde regels in git of Obsidian. |

## 6. Gebruikersverhalen en acceptatiescenario's

Volgorde op prioriteit. P1 is de kern: opschrijven, terugzien, afvinken.

### US-1 Zien wat er te doen is (P1)

De gebruiker opent "Tasks" en ziet zijn open taken uit alle notities, de dringendste bovenaan.

**Waarom P1.** Dit is waarvoor de functie bestaat.
**Los te toetsen.** `units.test.ts` (rangorde en emmers), `hooks.test.ts` (de index) en `tasks-page.test.tsx` (de pagina).

1. **Gegeven** open taken met een datum, **wanneer** de gebruiker "Tasks" opent, **dan** ziet hij onder "Your tasks" de
   groepen "Overdue" (voor vandaag), "Today", "This week" (1 tot en met 7 dagen vooruit) en "Later" (8 tot en met
   30 dagen), elk met een aantal. Een lege groep staat er niet.
2. **Gegeven** een open taak zonder datum of met een datum over meer dan 30 dagen, **dan** staat hij onder "Without a date
   or more than 30 days away".
3. **Gegeven** een taak in een gewone notitie en niet in `taken.md`, **dan** staat hij net zo goed in de lijst.
4. **Gegeven** een open taak, **wanneer** de gebruiker "Tasks" opent, **dan** toont de rij een vakje, de tekst op één
   regel, het project of "My agent", en de datum. Een taak die te laat is, toont "Mon 16 Nov · late" in de
   waarschuwingskleur. Een taak die op een ander wacht, toont een zandloper en "wait until Mon 16 Nov".
5. **Gegeven** een taak waarvan de wachtdatum voorbij is, **dan** staat hij onder "Overdue", net als een deadline, met een
   zandloper en "wait until Mon 16 Nov · late" in de waarschuwingskleur.
6. **Gegeven** geen open taken, **dan** staat er "No open tasks" met "Add a task, or mark something as a task in a note:
   your agent will find it."
7. **Gegeven** wel open taken, maar geen met een datum binnen 30 dagen, **dan** staat er "No tasks dated in the next
   30 days." bij de rest van de lijst.
8. **Gegeven** taken die te laat zijn of vandaag vervallen, **dan** staat hun aantal bij "Tasks" in de zijbalk.
9. **Gegeven** een wijziging in een notitie buiten de app, **dan** laat de pagina die binnen ongeveer 15 seconden zien, en
   bij terugkeer naar het venster.
10. **Gegeven** een taak met de `@naam` van iemand anders, **dan** staat hij niet op "Tasks", ook niet als hij in My agent
    staat (BG-02).

### US-2 Een taak toevoegen (P1)

De gebruiker bedenkt iets en legt het vast, in My agent of bij een project.

**Waarom P1.** Zonder toevoegen in de app moet de gebruiker elke taak in een bestand typen.
**Los te toetsen.** `hooks.test.ts` (toevoegen gaat altijd in de eigen lijst) en `tasks-page.test.tsx` (een nieuwe taak
zonder datum blijft in beeld).

1. **Gegeven** "Tasks" met de agent aan, **wanneer** de gebruiker op "Add task" klikt, **dan** opent een venster "Add
   task" met "What needs to happen?", "Project" en "Date". De datum is niet verplicht.
2. **Wanneer** dat venster opent, **dan** staat "Project" op "My agent", met daaronder elk project dat niet gearchiveerd
   is.
3. **Wanneer** hij tekst invult en op "Add" klikt, **dan** komt de taak als laatste regel in `taken.md` van
   My agent, of in `10 Projects/<map>/taken.md` van het gekozen project. De app zegt "Added", het venster sluit en de taak
   staat in de lijst.
4. **Gegeven** geen tekst, **wanneer** hij op "Add" klikt, **dan** staat er "Write what needs to happen." onder het veld en
   gebeurt er niets.
5. **Gegeven** een project zonder eigen map in My agent, **wanneer** hij dat kiest, **dan** staat er "This project has no
   task list of its own in My agent." in het venster en blijft zijn tekst staan.
6. **Gegeven** een project met teamkennis, **dan** komt de taak toch in de eigen lijst. Het team ziet hem niet.
7. **Gegeven** een tekst van meer dan 500 tekens, **dan** kapt BonzaiWork hem af, zonder dat te zeggen (BG-03).
8. **Gegeven** een `taken.md` groter dan 512 KiB, **dan** overschrijft toevoegen de hele lijst met alleen de nieuwe taak
   (BG-01, een fout).

### US-3 Een eigen taak afvinken en weer openzetten (P1)

**Waarom P1.** Een lijst die je niet kunt bijwerken, is na een dag waardeloos.
**Los te toetsen.** `hooks.test.ts` ("een eigen taak afvinken verandert alleen die regel"), `scan.test.ts` (de hele regel)
en `tasks-page.test.tsx` (focus en weer openzetten).

1. **Gegeven** een open eigen taak, **wanneer** de gebruiker het vakje aanklikt, **dan** verandert in de notitie alleen
   dat vakje, zegt de app "Checked off" en verdwijnt de rij.
2. **Gegeven** een net afgevinkte eigen taak, **dan** staat hij onder "Checked off today · <n>" (dichtgeklapt bij het openen
   van de pagina), met de tijd en de naam "Mijn agent", ook als hij bij een project hoort (BG-17).
3. **Wanneer** hij daar het vakje weer uitzet, **dan** staat de taak weer open, zegt de app "Reopened" en verdwijnt hij uit
   die lijst.
4. **Gegeven** een gebruiker die met het toetsenbord afvinkt, **wanneer** de rij verdwijnt, **dan** staat de focus op de
   rij die ervoor in de plaats kwam, anders op de laatste rij, anders op de paginatitel.
5. **Gegeven** een regel waarvan de tekst net in een editor veranderde, **wanneer** hij afvinkt, **dan** verandert er niets en
   zegt de app "This task is no longer there. The list has been updated." Veranderde alleen de eigenaar of de datum, dan
   wordt de gewijzigde regel afgevinkt.
6. **Gegeven** twee regels met dezelfde tekst maar een andere datum of eigenaar, **dan** krijgt precies de aangeklikte
   regel het vinkje, zolang die regels niet verschoven ten opzichte van elkaar sinds de lijst gelezen werd (RG-19).
7. **[VLAG UIT]** (`bonzaiworkPersonalRemote`) **Gegeven** twee computers met dezelfde eigen opslag, **wanneer** ze allebei
   dezelfde regel afvinken, **dan** ontstaat er geen conflict ([my-agent-opslag](../my-agent-opslag/spec.md)).

### US-4 Taken in een notitie schrijven (P1)

De gebruiker of de AI schrijft een taak waar hij aan het werk is, en BonzaiWork vindt hem.

**Waarom P1.** De notities zijn de bron. Alles hierboven rust op de notatie.
**Los te toetsen.** `units.test.ts` ("de notatie (plan §2.1)") en `scan.test.ts`.

1. **Gegeven** een regel `- [ ] Offerte versturen @naam <kalenderteken> 2026-11-20` in een Markdown-bestand, **dan** is
   dat een open taak "Offerte versturen" van `naam` met een deadline op die dag.
2. **Gegeven** een zandloper in plaats van het kalenderteken, **dan** is het een datum waarop de eigenaar op een ander
   wacht.
3. **Gegeven** een e-mailadres in de tekst, **dan** is dat geen eigenaar.
4. **Gegeven** een datum die niet bestaat, zoals 31 februari, **dan** heeft de taak geen datum en blijft de datum in de
   tekst staan.
5. **Gegeven** een regel met een vakje in een codeblok, in een verborgen map of in `_templates/`, **dan** is het geen taak.
6. **Gegeven** een sessie, **wanneer** de AI een taak in een notitie schrijft, **dan** kent hij de notatie uit de vaste
   regels die elke sessie meekrijgt. Daarin staat ook: "Verzin geen datum."
7. **Gegeven** de skills voor vastleggen en afsluiten, **dan** zetten die concrete acties en open punten als
   afvinkregel in `taken.md` ([werkwijzen-en-skills](../werkwijzen-en-skills/spec.md)).

### US-5 De agent aan- en uitzetten, en wat "Tasks" dan toont (P1)

**Waarom P1.** De agent staat standaard uit. De eerste keer ziet iedere gebruiker deze stand.
**Los te toetsen.** `tasks-page.test.tsx` (uit, op slot) en `hooks.test.ts` (aan, uit, `BONZAIWORK_TODAY=0`).

1. **Gegeven** een nieuwe installatie, **wanneer** de gebruiker "Tasks" opent, **dan** staat er "Your agent is off" met
   "Tasks come from your notes and projects, and your agent keeps track of them. Turn it on in Settings › For you and
   Tasks." en de knop "Set up agent", die naar die instelling gaat. "Add task" staat er niet.
2. **Wanneer** hij "Your agent works on For you and Tasks" aanzet, **dan** staan zijn taken in de lijst. Wat hij al in
   notities had staan, staat er meteen bij.
3. **Wanneer** hij de agent uitzet, **dan** verdwijnen de lijst en het aantal in de zijbalk, en verliest de AI de
   hulpmiddelen. De notities blijven zoals ze waren.
4. **Gegeven** een installatie met `BONZAIWORK_TODAY=0`, **dan** staat er "Tasks are off for this installation" met "Your
   administrator turned off the personal agent. That is why no tasks appear here." De gebruiker kan het niet aanzetten.
5. **Gegeven** een server die taken nog niet kent, **dan** staat er **[OP SLOT]** "Tasks are not available in this version
   yet" en blijft "Add task" zichtbaar met een slot en de reden.
6. **Gegeven** een lijst die niet geladen kan worden, **dan** staat er "Could not load your tasks." met "Retry".
7. **Gegeven** een gebruiker vóór de eerste start (My agent bestaat nog niet), **dan** is de lijst leeg en wordt een taak
   toevoegen geweigerd met "Your agent is not ready yet, so there is no place for this task."

### US-6 De AI met taken laten werken (P2)

De gebruiker vraagt de AI wat er ligt, laat hem iets noteren of iets afvinken.

**Waarom P2.** Het werkt ook zonder, maar een sessie is vaak de plek waar een taak ontstaat of af komt.
**Los te toetsen.** `hooks.test.ts` (de grenzen van de AI) en `team-actions.test.ts` (een taak uit een projectsessie).

1. **Gegeven** een sessie met de agent aan, **wanneer** de gebruiker vraagt wat er openstaat, **dan** krijgt de AI de open
   taken van de gebruiker op volgorde van dringendheid, met kenmerk, datum, eigenaar en bestand.
2. **Wanneer** de gebruiker in een projectsessie vraagt een taak te noteren, **dan** komt die in de eigen lijst van dat
   project. In een sessie van My agent komt hij in `taken.md` van My agent. Noemt de gebruiker een project, dan daar.
3. **Gegeven** een projectnaam die op geen of op meer dan één project past, **dan** voegt het hulpmiddel niets toe en zegt
   het: "Dat project ken ik niet. Noem het project zoals het in de app heet, of laat project leeg."
4. **Wanneer** de gebruiker zegt dat een eigen taak klaar is, **dan** kan de AI hem afvinken. Hij staat dan ook onder
   "Checked off today".
5. **[VLAG UIT] Gegeven** een taak van het team, **wanneer** de AI hem probeert af te vinken, **dan** weigert het
   hulpmiddel en vraagt het de AI de gebruiker te zeggen dat de taak klaar lijkt. Er gaat niets naar het team.
6. **Gegeven** de agent uit, **dan** heeft de AI deze hulpmiddelen niet.

### US-7 Taken van het team zien en afvinken (P2) [VLAG UIT]

Het koppelvlak met [teamkennis](../teamkennis/spec.md) (US-6 en US-11 daar), die leidend is. Hier staat wat "Tasks" toont.

**Waarom P2.** Taken van het team zijn een extra, geen voorwaarde. In de eerste release staan ze uit.
**Los te toetsen.** `tick.test.ts`, `tasks-page.test.tsx` en `hooks.test.ts`.

1. **Gegeven** teamkennis uit, **dan** toont "Tasks" geen "Team tasks", geen "Share" en geen teamtaken onder "Checked off
   today", ook niet als er nog een kopie van teamkennis op het apparaat staat.
2. **Gegeven** teamkennis aan en een taak in de teamkennis met de `@naam` van de gebruiker, **dan** staat die onder "Team
   tasks", na "Your tasks", in dezelfde emmers. In de groep zonder datum, die beide mengt, staat er "Team task" bij.
3. **Gegeven** een taak van het team zonder eigenaar of van een collega, **dan** staat hij niet op "Tasks".
4. **Wanneer** de gebruiker een taak van het team afvinkt, **dan** toont de rij het vinkje meteen met "Checked off, going
   to the team shortly" en "Undo". Na vijf seconden staat er "Sending to the team", en daarna meldt de app "Checked off
   for the team".
5. **Wanneer** hij binnen vijf seconden op "Undo" of weer op het vakje klikt, of de app sluit, **dan** gaat er niets naar
   het team en staat de taak weer open.
6. **Wanneer** hij binnen vijf seconden naar een andere pagina gaat, **dan** loopt de tijd door en gaat het vinkje toch.
7. **Gegeven** geen ingestelde naam, **dan** begint de tijd niet en zegt de app "Enter your name and email address first.
   Your team sees it when you share or put something back." met "Enter name".
8. **Gegeven** een vinkje dat niet aankomt, **dan** staat de taak weer zoals hij stond, met de reden in de rij tot de
   gebruiker die sluit (FR-063 en de tabel onder groep H).

### US-8 Een eigen taak met het team delen (P3) [VLAG UIT]

Ook hier is [teamkennis](../teamkennis/spec.md) (US-7 daar) leidend.

**Waarom P3.** `/delen` kan hetzelfde; dit is de korte weg voor één regel.
**Los te toetsen.** `tasks-page.test.tsx` (bevestiging en versie) en `hooks.test.ts` (elke weigering).

1. **Gegeven** een open eigen taak van een project met teamkennis, **dan** staat er "Share" op de rij. Bij een taak van My
   agent, van een project zonder teamkennis of van het team staat die knop er niet.
2. **Wanneer** hij daarop klikt, **dan** toont het venster "Share with the team of <project>?" de hele regel zoals het team
   hem krijgt, met eigenaar en datum, en dat hij niet terug te halen is.
3. **Wanneer** hij op "Share with team" klikt, **dan** gaat precies die regel naar het team, verdwijnt hij uit de eigen
   lijst en zegt de app "Shared with team". Staat precies deze regel al bij het team, dan komt er geen tweede bij (RG-25).
   Is de eigen regel intussen veranderd, dan blijft hij ook in de eigen lijst staan (RG-26).
4. **Gegeven** een regel die intussen veranderde, **dan** gaat er niets en zegt de app "Not shared: '<tekst>' changed in the
   meantime. Review the task and share it again."
5. **Gegeven** een regel die zo niet naar het team mag, **dan** zegt de titel van het venster waarom, en staat er waar dat
   helpt "Ask your agent".
6. **Gegeven** een taak zonder eigenaar, **wanneer** het venster opent, **dan** staat in de regel de eigen `@naam` van de
   gebruiker als die in de `team.md` van dat project staat, en anders geen naam (FR-088).
7. **Gegeven** geen ingestelde naam, **wanneer** het venster opent, **dan** staat de hele regel er wel, met eronder "Enter
   your name and email address first. Your team sees it when you share or put something back.", en staat er "Enter name" op
   de plek van "Share with team".
8. **Gegeven** geen verbinding met het team, **wanneer** hij op "Share with team" klikt, **dan** sluit het venster, blijft de
   taak in de eigen lijst en zegt een melding "Not shared: there is no connection to the team. Try again when you are
   online." met "Retry".

### US-9 Losse zinnen opruimen (P3)

De gebruiker heeft notities vol "TODO: …" en "actie: …" en wil dat het taken worden.

**Waarom P3.** Het is eenmalig werk.
**Los te toetsen.** `units.test.ts` (welke zinnen) en `hooks.test.ts` ("opruimen").

1. **Gegeven** zulke zinnen in My agent, **dan** toont Voor jou "<n> tasks in <naam> aren’t on your task list yet" met
   "Clean up" ([voor-jou](../voor-jou/spec.md)).
2. **Wanneer** de gebruiker daarop klikt, **dan** begint een sessie "Taken opruimen" waarin de AI eerst één overzicht geeft
   van oude zin en nieuwe regel, en vraagt of het zo goed is.
3. **Wanneer** de gebruiker ja zegt, **dan** vervangt de AI elke zin op zijn eigen plek. Dat hij daarop wacht, staat in de
   opdracht aan de AI; de server dwingt het niet af (BG-12).

## 7. Functionele eisen

"Het systeem" is BonzaiWork: de app en de server samen.

### A. De notatie

- **FR-001** Een taak is een opsommingsregel (`-`, `*`, `+`, `1.` of `1)`, ook ingesprongen) met een vakje `[ ]`, `[x]` of
  `[X]`, witruimte en tekst (`agent T1`).
- **FR-002** De eigenaar is de eerste `@naam` aan het begin van de tekst of na een spatie. De naam begint met een letter of
  cijfer en mag daarna ook `.`, `_` en `-` bevatten. Een e-mailadres is dus geen eigenaar (`agent-plan` §2.1).
- **FR-003** Namen worden vergeleken zonder `@`, zonder leesteken aan het eind (`.,;:!?`) en zonder op hoofdletters te
  letten (`code`).
- **FR-004** De datum is het eerste kalenderteken of de eerste zandloper met een datum `JJJJ-MM-DD` erachter. Het
  kalenderteken is een deadline of een belofte van de eigenaar, de zandloper betekent wachten op een ander (`agent-plan`
  §2.1). Tussen het teken en de datum mag witruimte staan of niets. Een onzichtbare variatiekiezer (U+FE0F) direct na het
  teken, die sommige toetsenborden en editors meesturen, telt niet mee (`code`).
- **FR-005** Een datum die niet bestaat, telt niet en blijft in de tekst staan (`test`).
- **FR-006** De tekst van de taak is de regel zonder eigenaar en datum. Blijft er geen tekst over, dan is het geen taak. Een
  tweede naam of datum blijft in de tekst staan, net als een leesteken direct na de naam: "Vraag @naam, morgen" wordt de
  tekst "Vraag , morgen" (`code`, nagebootst met een los script).
- **FR-007** Regels in een codeblok (tussen drie of meer backticks of tildes) zijn geen taken. Een codeblok dat open blijft,
  neemt alles erna mee (`agent-plan` §2.1, `fase 6 N1`).
- **FR-008** Het systeem schrijft een taak altijd in deze volgorde: `- [ ]`, tekst, `@eigenaar`, datumteken, datum. Alle
  witruimte en regeleinden in de tekst worden één spatie, en een vakje aan het begin van de tekst gaat weg, zodat het
  altijd één regel met één vakje blijft (`code`).
- **FR-009** Elke sessie krijgt de notatie mee in de vaste regels voor de AI, ook met teamkennis of de agent uit, zodat hij
  nieuwe taken meteen goed schrijft. Daar staat bij: laat de naam weg als je hem niet weet, en verzin geen datum
  (`agent-plan` §2.1).

### B. Waar taken gevonden worden

- **FR-010** Het systeem leest elk bestand dat eindigt op `.md` (hoofdletters maken niet uit), op elke diepte, in My agent;
  met teamkennis aan ook in de kopie van de teamkennis van elk project. Niet alleen `taken.md` telt (`fase 6 T3`).
- **FR-011** Het leest niet in mappen die met een punt beginnen, in `node_modules`, in `_templates`, en in `_bewaard` en
  `Niet gedeeld` in welke schrijfwijze ook. In de laatste twee staan kopieën; hun taken zouden dubbel verschijnen (`G67`).
- **FR-012** Het volgt geen koppelingen (symlinks). Zo komt een taak van het team niet nog een keer via `_gedeeld` in de map
  van een project (`test`).
- **FR-013** Een bestand groter dan 512 KiB wordt overgeslagen. Na 5000 bestanden in My agent, of in de teamkennis van één
  project, stopt het lezen daar. Reden van deze waarden: niet vastgelegd (`code`).
- **FR-014** Bij elke vraag leest het systeem opnieuw van schijf, zonder model en zonder bewaarde index (`agent T1`).
- **FR-015** Elke taak heeft een kenmerk dat afhangt van waar het bestand staat (My agent of welke teamkennis), het bestand
  en de tekst (zonder op hoofdletters te letten). Het blijft gelijk als de regel verschuift of als alleen vakje, eigenaar of
  datum verandert; het verandert als de tekst of het bestand verandert. Dezelfde tekst vaker in één bestand krijgt een
  volgnummer op volgorde in het bestand, ook als datum, eigenaar of vakje verschilt. Verdwijnt of verschuift zo'n regel, dan
  schuiven de kenmerken van de andere gelijke regels mee: focus, "Start here", de keuze voor morgen en "Checked off today"
  wijzen dan naar een andere regel (`code`).

### C. Van wie een taak is, en waar hij bij hoort

- **FR-016** Een taak in My agent is eigen. Staat het bestand in `10 Projects/<map>/` van een project, dan hoort hij bij dat
  project (zonder op hoofdletters te letten); anders bij My agent. Een taak in de teamkennis is van het team en hoort bij het
  project van die teamkennis (`fase 6 T4`).
- **FR-017** Een taak is van de gebruiker als er een van zijn eigen namen in staat, of als hij geen eigenaar heeft en in My
  agent staat (`agent T3`).
- **FR-018** De eigen namen zijn de naam uit de instelling "You @name in tasks" (hoogstens 60 tekens) en, met teamkennis
  aan, elke `@naam` in de `team.md` van een project die bij de ingestelde naam of het e-mailadres van de gebruiker past.
  Levert dat niets op, dan telt zijn voornaam, zonder accenten en in kleine letters (`agent-plan` §2.2). Hoe `team.md` werkt:
  [teamkennis](../teamkennis/spec.md) (FR-078 tot en met FR-080 daar). Een naam met een koppelteken wordt daar niet herkend
  (BG-19).
- **FR-019** **[VLAG UIT]** Een taak van het team zonder eigenaar is werk van het team. Hij staat niet op "Tasks" en niet in
  "Start here", tot iemand zijn `@naam` erbij zet (`agent T3`).

### D. Volgorde en groepen

- **FR-020** De volgorde van de open taken van de gebruiker, voor "Start here" en voor de AI, staat vast en komt zonder
  model tot stand:
  1. deadline voorbij, de oudste eerst;
  2. deadline vandaag;
  3. wachten op een ander, en die datum is vandaag of voorbij: tijd voor een herinnering;
  4. de top van het dagplan van vandaag, ook als de gebruiker het nog niet goedkeurde (`code`);
  5. deadline binnen 7 dagen, de eerste eerst;
  6. de rest, zoals gevonden, ook deadlines verder dan 7 dagen;
  7. wachten op een ander met een datum in de toekomst.

  (`agent T4`)
- **FR-021** Wat "Start here" daarmee doet, "Not now" en een taak die bij het afsluiten van de dag gekozen is, staat in
  [voor-jou](../voor-jou/spec.md) (`agent T4`).
- **FR-022** De emmers op "Tasks" volgen alleen uit de datum, in hele dagen op de klok van de computer: "Overdue" voor
  vandaag, "Today" vandaag, "This week" 1 tot en met 7 dagen, "Later" 8 tot en met 30 dagen. Een wachtdatum telt net als een
  deadline (`code`).
- **FR-023** Binnen een emmer staat de eerste datum bovenaan; bij gelijke datum geldt de volgorde waarin de taken gevonden
  zijn (`code`).
- **FR-024** Elke open taak van de gebruiker staat in een emmer of in de groep zonder datum of verder dan 30 dagen, nooit in
  geen van beide. In die groep is de volgorde die waarin ze gevonden zijn (`A57`).

### E. De pagina "Tasks"

- **FR-025** De pagina staat op `#/taken` en is te openen met "Tasks" in de zijbalk en "Go to Tasks" in het palet, dat ook
  gevonden wordt met "tasks", "to-do" en "todo" (`ui-v2`, `code`).
- **FR-026** Van boven naar beneden toont de pagina: de focusregel, "Close the day" en "Start here" als die er zijn
  ([voor-jou](../voor-jou/spec.md)), "Your tasks", "Team tasks" **[VLAG UIT]**, "Without a date or more than 30 days away"
  en "Checked off today · <n>". Elke groep met taken noemt haar aantal; een lege groep staat er niet (`A57`, `code`).
- **FR-027** Een rij toont het vakje, de tekst op één regel, het project met zijn pictogram of "My agent", "Start here" als
  het die taak is, "Team task" bij een taak van het team in de groep zonder datum, de datum, en "Share" waar delen kan. De
  eigenaar staat er niet bij (`test`, `code`).
- **FR-028** Datums staan als "Mon 16 Nov". Te laat is "<datum> · late" in de waarschuwingskleur; wachten is "wait until
  <datum>" met een zandloper. Is de wachtdatum voorbij, dan staat er beide: "wait until <datum> · late", in de
  waarschuwingskleur en met de zandloper (`test`, `code`).
- **FR-029** Afspraken staan niet op "Tasks", maar op Voor jou (`code`).
- **FR-030** Zonder open taken toont de pagina "No open tasks" met uitleg. Zijn er wel taken maar geen met een datum binnen
  30 dagen, dan staat onder die groep "No tasks dated in the next 30 days." (`code`)
- **FR-031** De pagina heeft de standen op slot, laden, fout, uit, uitgezet door de beheerder en lijst (§9). Alleen in de
  stand lijst werkt "Add task". Bij laden staat de knop er al, uitgeschakeld, zodat de kop niet verspringt (`code`).
- **FR-032** Op een server die taken niet kent, blijft de plek zichtbaar **[OP SLOT]** met "Not available in this version
  yet" en de uitleg "This server does not keep track of tasks yet. Update Bonzai; your tasks will appear here afterwards."
  De knop "Add task" zegt "Not available in this version yet: update Bonzai to add tasks." (`V2-6`, `test`)
- **FR-033** De app haalt de lijst elke 15 seconden op, bij terugkeer naar het venster en na elke eigen handeling. Tijdens
  het ophalen blijft de vorige lijst staan (`code`).
- **FR-034** Het aantal bij "Tasks" in de zijbalk telt de open taken van de gebruiker die te laat zijn of vandaag vervallen,
  uit beide plekken samen. De voorleestekst is "Tasks, <n> due today or late". Met de agent uit is het nul (`test`,
  `code`).
- **FR-035** Voor jou toont per plek één regel "Your tasks" of "Team tasks" met "<n> late" en "<n> due today", die naar
  "Tasks" gaat ([voor-jou](../voor-jou/spec.md)) (`test`, `code`).

### F. Toevoegen

- **FR-036** Het venster "Add task" vraagt "What needs to happen?", "Project" en "Date" (niet verplicht), met "Cancel" en
  "Add". Enter hoort ook op te slaan, maar doet dat vermoedelijk niet (BG-16). Er is geen keuze voor een eigenaar of voor
  wachten op een ander; een wachtdatum ontstaat in de app alleen door een belofte van een ander aan te nemen
  ([agent-rondes](../agent-rondes/spec.md)). Hetzelfde venster opent met "Add task" bij "Start here" op Voor jou
  ([voor-jou](../voor-jou/spec.md)) (`code`).
- **FR-037** De keuzelijst "Project" heeft "My agent" als eerste en standaard, en daarna elk project dat niet gearchiveerd
  is (`code`).
- **FR-038** Een nieuwe taak komt altijd in een eigen lijst: `taken.md` in de wortel van My agent, of
  `10 Projects/<map>/taken.md` van het project. Nooit in de teamkennis, ook niet als het project die heeft (`fase 6 T4`,
  `P41`).
- **FR-039** Het systeem zet er geen eigenaar bij: zonder eigenaar in een eigen lijst is de taak van de gebruiker (`agent
  T3`).
- **FR-040** Typt de gebruiker zelf een `@naam` of een datumteken met datum in de tekst, dan telt die als eigenaar of datum.
  Vult hij ook "Date" in, dan wint de datum in de tekst, omdat die vooraan staat (`code`, nagebootst met een los script).
- **FR-041** De regel komt onderaan het bestand. Alleen lege regels aan het eind gaan weg; de rest blijft zoals het was en de
  nieuwe regel volgt het regeleinde van het bestand (`fase 6 N2`).
- **FR-042** Bestaat `taken.md` niet, dan maakt het systeem het, met de kop `# Taken`, een lege regel en de taak (`code`).
- **FR-043** De tekst is hoogstens 500 tekens; wat langer is, wordt afgekapt zonder melding (BG-03) (`code`).
- **FR-044** Lege tekst weigert de app met "Write what needs to happen.". Ook de server weigert lege tekst (`invalid_todo`)
  en een ongeldige datum (`invalid_date`); de app toont dan "A task needs text." of "This date is not valid. Choose another
  day." (`code`)
- **FR-045** Gelukt: de app zegt "Added", sluit het venster en maakt tekst en datum leeg. Het gekozen project blijft staan
  zolang de pagina open is. Mislukt: de reden staat onder het tekstveld en het venster blijft open, met de tekst erin. Sluit
  de gebruiker het venster zonder te bewaren, dan staan tekst, datum en een foutzin er bij het volgende openen nog, zolang de
  pagina open is (`code`).

### G. Afvinken en weer openzetten

- **FR-046** Elke open taak die de lijst toont, is er af te vinken, ook buiten `taken.md` (`fase 6 T3`). De uitzondering
  voor bestanden van het team staat in FR-065.
- **FR-047** Afvinken en weer openzetten veranderen alleen het teken in het vakje. De rest van de regel en van het bestand
  blijft gelijk, ook de regeleinden (`fase 6 T2`).
- **FR-048** De app noemt alleen het kenmerk. Het systeem leest bij het afvinken opnieuw, zoekt daarin de taak met dat kenmerk,
  en verandert precies die regel zoals die lezing hem zag: tekst, eigenaar, datum, soort datum, vakje, en de hoeveelste van
  gelijke regels. Is de regel tussen die lezing en het schrijven veranderd, of heeft het team hem anders dan de kopie op dit
  apparaat, dan verandert er niets. Zoeken op alleen de tekst zou een andere regel met dezelfde tekst kunnen raken (`fase 6
  M4`). Wat tussen het tonen van de lijst en de klik verandert, valt buiten deze bescherming (`code`, nagebootst met een los
  script):
  - verandert de tekst, dan bestaat het kenmerk niet meer en gebeurt er niets;
  - verandert alleen de eigenaar of de datum, dan wordt de gewijzigde regel afgevinkt;
  - komt er een regel met dezelfde tekst boven, dan kan het vinkje op die regel komen (RG-19).
- **FR-049** Een eigen taak gaat meteen, met "Checked off" of "Reopened". Er gaat niets naar het team. Zolang het loopt, is
  het vakje van die rij uit; andere rijen werken gewoon door (`test`, `code`).
- **FR-050** Staat een eigen taak al zoals gevraagd, dan is dat geen fout en verandert het bestand niet. Wel
  komt een taak die al afgevinkt was en nog eens wordt afgevinkt (bijvoorbeeld door de AI) in "Checked off today", met de
  tijd van nu (`code`).
- **FR-051** "Checked off today" toont wat vandaag via BonzaiWork is afgevinkt, de laatste eerst, met tekst, plek en tijd. Als
  plek staat er een bewaarde naam: bij een taak van het team de naam van de map van het project, bij elke eigen taak de naam
  van My agent ("Mijn agent", in het Nederlands), ook als de taak bij een project hoort; het project wordt niet bewaard
  (BG-17). Weer openzetten haalt de regel eruit. De lijst is dichtgeklapt als de pagina opent. Het systeem vergelijkt dit
  lijstje niet met de notities (RG-23, RG-24) (`test`, `code`).
- **FR-052** Een vinkje dat buiten BonzaiWork om gezet is (in een editor, door een collega, door de AI met een gewoon
  schrijfhulpmiddel), staat niet in "Checked off today". De taak verdwijnt wel uit de open lijst (`code`).
- **FR-053** Afvinken laat ook de focus en de keuze voor morgen vervallen als ze over die taak gingen. De eerste stap die de
  agent erbij schreef, vervalt bij afvinken en bij weer openzetten ([voor-jou](../voor-jou/spec.md)) (`code`).
- **FR-054** Verdwijnt een rij door een vinkje en ging de focus daardoor verloren, dan gaat de focus naar de rij die ervoor in
  de plaats kwam, anders de laatste, anders de paginatitel. Dat geldt tot 5 seconden na het vinkje. Een rij die om een andere
  reden verdwijnt, verplaatst de focus nooit. Zo houdt een toetsenbordgebruiker zijn plek (`DESIGN S5`, `fase 6 B2`).
- **FR-055** Een toegevoegde of afgevinkte eigen taak wordt vastgelegd in de geschiedenis van My agent: meteen, of zodra alle
  sessies stil zijn als er een sessie loopt. Liep er een sessie in My agent of in een project in zijn map, of schreef een
  sessie erbuiten in My agent, dan staat de wijziging onder de titel van die sessie; anders staat zij apart als eigen
  wijziging ([my-agent-opslag](../my-agent-opslag/spec.md), FR-027 en BG-32 daar) (`agent-plan` §2.3, `code`, `test`).

### H. Taken van het team en delen [VLAG UIT]

De regels voor wat naar het team gaat, staan in [teamkennis](../teamkennis/spec.md) (FR-063 tot en met FR-072 daar). Hier
staat wat "Tasks" doet.

- **FR-056** Staat teamkennis uit, dan leest het systeem alleen My agent, en verdwijnt alles van het team: "Team tasks",
  "Team task", "Share", en taken van het team in "Checked off today", het dagplan en de focus. Bewaarde gegevens daarover
  worden verborgen, niet gewist, zodat ze er weer zijn als de vlag aan gaat (`eerste-release-persoonlijk`).
- **FR-057** Staat teamkennis uit, dan weigert het systeem elke actie op een taak van het team, ook met een oud kenmerk, en
  schrijft het nooit door een koppeling heen naar een kopie van teamkennis die nog op het apparaat staat (`test`).
- **FR-058** De groepen "Your tasks" en "Team tasks" staan apart, de eigen eerst, elk met eigen emmers (`fase 6 T4`).
- **FR-059** Een vinkje bij een taak van het team wacht vijf seconden in de app. De rij toont meteen de nieuwe stand met
  "Checked off, going to the team shortly" of "Reopened, going to the team shortly" en "Undo". Daarna gaat het vinkje, met
  "Sending to the team", en kan het niet meer terug. Een misklik is zo te herstellen voordat het team iets merkt (`P38`).
- **FR-060** De vijf seconden lopen door op een andere pagina, en elke plek toont dezelfde stand. Sluit de gebruiker de app
  in die tijd, dan is er niets verstuurd (`P38`).
- **FR-061** Zonder ingestelde naam begint de tijd niet; de app vraagt eerst om de naam, met "Enter name" (`A37`).
- **FR-062** Gelukt: de app zegt "Checked off for the team" of "Reopened for the team", zodat duidelijk is dat het team het
  weet (`A64`).
- **FR-063** Mislukt: de taak staat weer zoals hij stond. De reden staat in de rij tot de gebruiker haar met het kruisje
  sluit (voorleesnaam "Close"), want een melding die verdwijnt, werd gemist (`A58`). Is de rij niet in beeld, of is de
  taak bij het team veranderd of weg, dan komt de reden in een melding. De melding noemt de tekst van de taak als die bij het
  team veranderd is, en bij de oorzaken uit de eerste tabel onder deze groep. Bij elke andere reden staat de zin er zonder de
  tekst van de taak, ook bij een taak die weg is: "This task is no longer there. The list has been updated." (`code`).
- **FR-064** "Retry" staat er alleen als opnieuw proberen kan helpen: geen verbinding, of versturen mislukt (`A62`). In de rij
  begint het opnieuw met vijf seconden; vanuit een melding gaat het direct, omdat daar geen "Undo" bij staat.
- **FR-065** Een vakje in een bestand van het team dat niet via BonzaiWork te wijzigen is (zoals in `_system/`, `harness/` of
  een instructiebestand), staat wel in de lijst, maar afvinken wordt geweigerd met de reden (`fase 6 A1`).
- **FR-066** Weigert het systeem de tekst van een taak, dan staat er "Ask your agent". Dat begint een sessie "Change task" in
  het project, met de tekst van de taak en de mededeling dat delen of afvinken zo niet kan. De precieze reden (zoals een
  onzichtbaar teken) gaat niet mee (`A59`, `A60`, `code`).
- **FR-067** "Share" staat alleen op een open eigen taak van een project met teamkennis. Het woord staat naast het
  pictogram: het pictogram alleen las als "al gedeeld" (`A63`).
- **FR-068** Delen toont eerst de hele regel, letterlijk en nooit afgekapt, en stuurt alleen precies die versie. De lijst kapt
  de tekst af en laat de eigenaar weg; daar zou iets in verstopt kunnen zitten (`P39`).
- **FR-069** Alleen een taak in `taken.md` van het project kan zo gedeeld worden, met hoogstens 500 tekens, één naam, één
  datum en zonder afbeelding, ingesloten notitie of HTML. De rest gaat via `/delen` (`P39`). HTML is hier een `<` met direct
  erachter een letter, `!`, `/` of `?`; een `<` met een spatie of cijfer erachter mag (`code`).
- **FR-088** Heeft een eigen taak geen eigenaar, dan zet het systeem er bij het delen de `@naam` van de gebruiker bij uit de
  `team.md` van dat project. Staat hij daar niet in, dan gaat de regel zonder eigenaar en is hij bij het team werk zonder
  eigenaar (FR-019). Alleen de lijst van dit project telt, zodat er geen naam uit een ander project meegaat (`fase 6 T5`,
  `fase 6 A6`; [teamkennis](../teamkennis/spec.md), FR-080 daar).
- **FR-089** Weigert het systeem de regel zelf, voor of na de klik, dan zegt het venster waarom en blijft het open. Lukt het
  na de klik om een andere reden niet, dan sluit het venster en komt er een melding. In beide gevallen blijft de taak in de
  eigen lijst. Zolang het delen loopt, kan het venster niet dicht (`A60`, `A62`, `code`).

**Zinnen bij een vinkje dat niet doorging.** De rij begint met "Not checked off: " of "Not reopened: "; een melding met
"'<tekst>' was not checked off: " of "'<tekst>' was not reopened: ".

| Oorzaak | Zin | Knop |
|---|---|---|
| Geen verbinding | "there is no connection to the team. Try again when you are online." | "Retry" |
| Versturen mislukt | "this could not be sent to the team. Try again." | "Retry" |
| Lijkt op een wachtwoord of sleutel | "this task contains something that looks like a password or key. Ask your agent to change the task." | "Ask your agent" |
| Onzichtbaar teken | "this task contains a character you cannot see and Bonzai will not allow. Ask your agent to change the task." | "Ask your agent" |
| Andere inhoud die niet mag | "this task contains something Bonzai will not send to the team as written. Ask your agent to change the task." | "Ask your agent" |
| Geweigerd, zonder nadere reden | "Bonzai will not send this text to the team. Ask your agent to change the task." | "Ask your agent" |
| Lijst te groot | "the team's task list is too large to change. Ask someone on your team to make the list smaller." | – |
| Bestand dat niet via BonzaiWork gaat | "Bonzai will not send this task list to the team. Ask someone on your team to change the task there." | – |

Vijf oorzaken hebben een eigen, hele zin:

| Oorzaak | Zin | Knop |
|---|---|---|
| De taak veranderde bij het team (melding) | "Not checked off: '<tekst>' changed on the team. Check the list to see whether the task is still open." Bij weer openzetten: "Not reopened: '<tekst>' changed on the team. Check the list to see whether the task is checked off." | – |
| Geen naam ingesteld | "Not checked off: your team does not have your name yet." | "Enter name" |
| Project zonder teamkennis | "Not checked off: <project> no longer has team knowledge." | "Add team knowledge" (gaat naar de instellingen van het project) |
| Alleen lezen | "You cannot send anything to this project's team. The team administrator can turn that on." | – |
| Geen toegang | "Bonzai has no access to this project's team. The team administrator can grant you access." | – |

De laatste vier zien eruit als een slot en niet als een rode fout, omdat er niets kapot is.

**Zinnen bij delen.** Zodra het venster opent, haalt de app de voorvertoning op. Mislukt die, om welke
reden ook, dan zegt de titel van het venster waarom, met "Close" en verder niets dan een knop die helpt.

| Oorzaak | Zin | In het venster, ook na de klik | Knop |
|---|---|---|---|
| Lijkt op een wachtwoord of sleutel | "Not shared: this task contains something that looks like a password or key. Ask your agent to change the task." | ja | "Ask your agent" |
| Onzichtbaar teken | "Not shared: this task contains a character you cannot see and Bonzai will not allow. Ask your agent to change the task." | ja | "Ask your agent" |
| Andere inhoud die niet mag, ook twee namen of twee datums | "Not shared: this task contains something Bonzai will not send to the team as written. Ask your agent to change the task." | ja | "Ask your agent" |
| Geweigerd, zonder nadere reden | "Not shared: Bonzai will not send this text to the team. Ask your agent to change the task." | ja | "Ask your agent" |
| Te lang | "Not shared: this task is too long to share as one line. Ask your agent to make the task shorter." | ja | "Ask your agent" |
| Niet uit `taken.md` van het project | "This task is in another note, not in the project's task list. It cannot be shared this way." | ja | "Ask your agent" |
| Al afgevinkt | "A checked-off task is not shared. Reopen it first." | ja | "Ask your agent" |
| Project zonder teamkennis | "<project> no longer has team knowledge" | ja | "Add team knowledge" (gaat naar de instellingen van het project) |
| Geen verbinding | "Not shared: there is no connection to the team. Try again when you are online." | nee, melding | "Retry" |
| Versturen mislukt | "Not shared: this could not be sent to the team. Try again." | nee, melding | "Retry" |
| De regel veranderde | "Not shared: '<tekst>' changed in the meantime. Review the task and share it again." De app haalt de lijst opnieuw op | nee, melding | – |
| Geen naam ingesteld (blijkt pas bij versturen) | "Not shared: your team does not have your name yet." | nee, melding | "Enter name" |
| Lijst van het team te groot | "Not shared: the file is too large to share with the team." | nee, melding | – |
| Bestand dat niet via BonzaiWork gaat | "Bonzai will not send this file to the team, so this cannot be done here. Ask someone on your team to change it there." | nee, melding | – |
| Alleen lezen | "You cannot send anything to this project's team. The team administrator can turn that on." | nee, melding | – |
| Geen toegang | "Bonzai has no access to this project's team. The team administrator can grant you access." | nee, melding | – |

"Retry" in die melding stuurt meteen dezelfde versie, zonder het venster opnieuw te tonen. Weigert het systeem dan alsnog de
regel zelf, dan ziet de gebruiker niets (afgeleid uit de code).

Onder de regel die wel kan, staat: "This task goes to the team's task list; everyone on the team can see it. It leaves your own
list. You cannot bring it back to your own list; you can change or check it off with the team later." Tussen de tweede en de
derde zin staat, als de regel een eigenaar noemt, "Your team sees @<naam> as <naam van de gebruiker>." of "@<naam> remains the
owner of this task for the team."

### I. De AI

- **FR-070** Met de agent aan heeft de AI drie hulpmiddelen voor taken: `taken_lijst`, `taak_toevoegen` en `taak_afvinken` (in
  de engine met `vandaag_` ervoor). Ze werken zonder toestemming te vragen. Het zijn handelingen in eigen bestanden; een
  uitdrukkelijke reden is niet vastgelegd (`code`).
- **FR-071** `taken_lijst` geeft de open taken van de gebruiker in de volgorde van FR-020, zonder het dagplan mee te tellen,
  hoogstens 80. Per taak: kenmerk, tekst, datum, brein, eigenaar, bestand en of hij "eigen" of "team" is. Het brein is bij
  elke eigen taak "Mijn agent", ook bij een taak van een project; welk project het is, blijkt alleen uit het pad van het
  bestand. Het totaal staat erboven, ook als de lijst is ingekort; dat er is ingekort, staat er niet (`test`, `code`).
- **FR-072** **[VLAG UIT]** Met `alles` geeft `taken_lijst` ook de open taken van het team zonder eigenaar, hoogstens 40. Dat
  is de enige plek waar die te zien zijn (`code`).
- **FR-073** `taak_toevoegen` neemt `tekst`, en als het bekend is `project`, `eigenaar`, `datum` en `wacht_op`. De taak komt
  altijd in een eigen lijst: van het genoemde project, anders van het project van de sessie, anders van My agent (`P41`).
- **FR-074** Het project van de sessie komt van de engine, niet van de AI; de AI kan het dus niet anders voordoen (`P41`).
- **FR-075** Een projectnaam die begint met "persoonlijk", "mijn" of "eigen" betekent My agent. Dat gaat vóór het zoeken en
  geldt ook als er meer letters volgen (BG-18). Elke andere naam wordt gezocht op kenmerk, dan op de hele naam, dan op een
  deel van de naam, zonder op hoofdletters te letten, en telt alleen als er precies één past. Anders weigert het hulpmiddel
  (US-6, scenario 3) (`code`).
- **FR-076** Na toevoegen hoort de AI in welke lijst de taak staat en dat alleen de gebruiker hem ziet: "Taak <kenmerk> staat
  in de eigen lijst van <project> (<bestand>). Alleen de gebruiker ziet hem." Met teamkennis aan staat erbij dat delen met het
  team door de gebruiker in de app gebeurt (`code`).
- **FR-077** `taak_afvinken` vinkt alleen een eigen taak af. De aanwijzing aan de AI is: alleen als de gebruiker het vraagt of
  als hij de taak aantoonbaar zelf heeft afgerond. Dat is een aanwijzing, geen slot (`fase 6 T8`, `code`).
- **FR-078** **[VLAG UIT]** Bij een taak van het team weigert `taak_afvinken` met: "Deze taak staat in de gedeelde lijst van
  het team. Afvinken doet de gebruiker zelf in de app (Taken of Vandaag); zeg de gebruiker dat de taak klaar lijkt. Iets nieuws
  voor het team gaat via /delen." (`P41`)
- **FR-079** De AI heeft geen hulpmiddel om een taak weer open te zetten, te bewerken, te verwijderen of te delen. Met zijn
  gewone schrijfhulpmiddelen kan hij een regel in een eigen notitie wel wijzigen (`code`).

### J. Losse zinnen opruimen

- **FR-080** Een losse zin is een regel zonder vakje die begint met todo, to-do, to do, actie, actiepunt, nog doen, te doen,
  follow-up of opvolgen, dan een dubbele punt of een streepje, en dan tekst. Een opsommingsteken of vet ervoor mag. Het is geen
  taak en staat niet op "Tasks" (`agent T9`, `test`).
- **FR-081** Het systeem telt zulke regels in My agent, behalve in `inbox.md`. In de teamkennis biedt het opruimen niet aan:
  die ontvangt alleen (`agent-plan` §2.4).
- **FR-082** "Clean up" begint een sessie "Taken opruimen" in My agent. De opdracht vraagt eerst één overzicht, per bestand de
  oude zin en de nieuwe regel, en pas na een ja te schrijven: elke zin op zijn eigen plek, zonder verzonnen datum, en wat al
  gedaan is als afgevinkt (`agent T9`).

### K. Schakelaars en toegang

- **FR-083** Taken werken alleen met "Your agent works on For you and Tasks" aan. Die staat standaard uit (`agent T10`). De
  schakelaar zelf hoort bij [agent-rondes](../agent-rondes/spec.md).
- **FR-084** Met de agent uit weigert het systeem elke handeling op taken met "Your agent is off. Turn it on in Settings › For
  you and Tasks." Notities worden niet gewijzigd (`agent T10`, `code`).
- **FR-085** `BONZAIWORK_TODAY=0` zet de agent voor de hele installatie uit en wint van de instelling. "Tasks" toont dan
  "Turned off by your administrator; only they can turn it on." (`agent T10`, `test`)
- **FR-086** Op een apparaat dat alleen mag lezen, weigert het systeem toevoegen, afvinken en delen in de app. Bij toevoegen en
  bij een eigen taak zegt de app "This computer is read-only."; bij een vinkje voor het team en bij delen "You cannot send
  anything to this project's team. The team administrator can turn that on." (`test`, `code`)
- **FR-087** De AI van een ander programma, of een pagina buiten de app, kan via de app geen taak wijzigen: wijzigen vraagt het
  token van de host, lezen de gewone sleutel van de app ([teamkennis](../teamkennis/spec.md), BG-01 daar, over de grens van dat
  token) (`code`).

## 8. Niet-functionele eisen

| ID | Eis | Hoe het bewaakt wordt |
|---|---|---|
| **NFR-01** Privacy | De index is gewoon lezen op de eigen computer: geen model en geen netwerk. Eigen taken gaan nergens heen, tenzij de gebruiker deelt of zijn eigen opslag gebruikt | `hooks.test.ts`: bij een eigen taak krijgt het team niets |
| **NFR-02** Juiste regel | Een wijziging raakt hoogstens één regel: de regel die bij de klik het gevraagde kenmerk heeft. Elke andere byte in het bestand blijft. Dat het ook de regel is die de gebruiker zag, geldt niet altijd (FR-048, RG-19) | `scan.test.ts` (M4, N2, regeleinden) |
| **NFR-03** Geen verlies | Geen handeling wist andere regels. **Wordt niet gehaald** bij een `taken.md` groter dan 512 KiB (BG-01) en is niet bewaakt bij gelijktijdig schrijven (BG-04) | Geen test |
| **NFR-04** Grenzen | 512 KiB per bestand, 5000 bestanden in My agent en per teamkennis, 500 tekens per taak, 80 en 40 taken per antwoord aan de AI, een verzoek hoogstens 64 KiB | Alleen de 500 tekens bij delen zijn getest |
| **NFR-05** Tijden | Verversen elke 15 seconden; bedenktijd bij het team 5 seconden; de app wacht hoogstens 30 seconden op toevoegen en hoogstens 240 seconden op afvinken en delen, omdat dat ook bij het team kan gebeuren | `tick.test.ts` voor de 5 seconden |
| **NFR-06** Bewaren | Van een afgevinkte taak bewaart het systeem tekst, plek en tijd, hoogstens 14 dagen en 200 regels. De taken zelf staan alleen in de notities | Code |
| **NFR-07** Platform | Werkt zonder cloud (harde eisen E1 en E6). Leest en bewaart Windows-regeleinden | `scan.test.ts`. Op een echte Mac of Windows-computer **[NIET GEMETEN]** voor deze specificatie |
| **NFR-08** Toegankelijkheid | Elk vakje heeft een voorleesnaam ("Check off: <tekst>", "Reopen: <tekst>"), de focus blijft in de lijst, een fout in de rij wordt voorgelezen, en te laat staat er in woorden en niet alleen in kleur | `tasks-page.test.tsx` (focus); de rest in de code |
| **NFR-09** Ontwerp en taal | De pagina volgt `DESIGN.md` en het [ontwerpsysteem](../ontwerpsysteem-en-teksten/spec.md). Teksten zijn Engels, de hulpmiddelen van de AI Nederlands | Reviewer `ontwerp-teksten-review` |
| **NFR-10** Eén bron | De server en de demo gebruiken dezelfde regels voor notatie, volgorde en emmers | `units.test.ts` (dat deel gebruikt geen onderdelen van de server) |

## 9. Kernbegrippen en toestanden

| Begrip | Wat het vasthoudt |
|---|---|
| Taak | kenmerk, tekst, afgevinkt of niet, eigenaar, datum en soort datum, bestand en regel, eigen of van het team, project (of My agent), van de gebruiker of niet |
| Overzicht van vandaag | "Start here", de taken met datum (en afspraken), de taken zonder datum of ver weg, vandaag afgevinkt, eigen namen, kandidaten om op te ruimen |
| Vandaag afgevinkt | kenmerk, tekst, naam van de plek (geen project), tijd, eigen of van het team |
| Voorvertoning bij delen **[VLAG UIT]** | de hele regel zoals het team hem krijgt, en een versie |

**Een taak**

| Van | Gebeurtenis | Naar |
|---|---|---|
| – | toevoegen in de app, door de AI, een belofte aannemen op Voor jou ([agent-rondes](../agent-rondes/spec.md)), of een regel in een notitie | open, eigen |
| open | afvinken | afgevinkt |
| afgevinkt | weer openzetten | open |
| open, eigen, in `taken.md` van een project | delen met het team **[VLAG UIT]** | open, van het team, met een nieuw kenmerk; andersom kan niet |
| elke stand | de regel in de notitie wissen | weg |

Een open taak schuift vanzelf naar een andere emmer als de dag om middernacht wisselt, bij de eerstvolgende keer ophalen.

**De pagina**

| Stand | Wanneer | "Add task" |
|---|---|---|
| Op slot | de server kent taken niet | zichtbaar, op slot |
| Laden | eerste keer ophalen ("Loading tasks") | zichtbaar, uitgeschakeld |
| Fout | er is nog geen lijst opgehaald | weg |
| Uit | de gebruiker heeft de agent niet aan | weg |
| Uitgezet door de beheerder | `BONZAIWORK_TODAY=0` | weg |
| Lijst | anders | werkt |

**Een vinkje bij een taak van het team [VLAG UIT]**

| Van | Gebeurtenis | Naar |
|---|---|---|
| rust | klik, naam bekend | wachten |
| rust | klik, geen naam | rust, met "Enter name" |
| wachten | "Undo", tweede klik, of app gesloten | rust, niets verstuurd |
| wachten | vijf seconden voorbij | versturen, niet meer terug te draaien |
| versturen | gelukt | rust, in de nieuwe stand |
| versturen | mislukt | rust, in de oude stand, met de reden |

## 10. Succescriteria

De tests zijn voor deze specificatie gelezen, niet gedraaid.

| ID | Criterium | Hoe gemeten | Stand op de peildatum |
|---|---|---|---|
| **SC-01** | Elke open taak van de gebruiker staat precies één keer op "Tasks" | Tests op de index, de emmers en de rest | Bewaakt in tests, met BG-02 en BG-05 als uitzondering. RG-23 toont een open taak ook nog onder "Checked off today" |
| **SC-02** | Een vinkje verandert één teken in één regel | `scan.test.ts`, `hooks.test.ts` | Bewaakt in tests |
| **SC-03** | Een nieuwe taak komt nooit bij het team, ook niet via de AI | `hooks.test.ts`, `team-actions.test.ts` | Bewaakt in tests |
| **SC-04** | Met teamkennis uit is er niets van het team te zien of te wijzigen | `hooks.test.ts` en `tasks-page.test.tsx` met de vlag uit | Bewaakt in tests |
| **SC-05** | Toevoegen verliest nooit andere taken | Geen test; nagebootst met een los script op 25 december 2026 | **Niet gehaald** bij een lijst boven 512 KiB (BG-01) |
| **SC-06** | De lijst blijft snel met een grote My agent | – | Niet gemeten |
| **SC-07** | De AI schrijft taken in de juiste notatie en vinkt niet te snel af | – | Niet gemeten met het model van het product |
| **SC-08** | Gebruikers houden hun taken zo bij | Gebruik in de praktijk | Niet gemeten |

## 11. Randgevallen

| ID | Situatie | Wat er gebeurt | Herkomst |
|---|---|---|---|
| RG-01 | Dezelfde tekst staat twee keer in één bestand | Twee taken met een eigen kenmerk; de aangeklikte verandert, zolang hun volgorde sinds het lezen gelijk bleef (RG-19) | FR-015, FR-048 |
| RG-02 | De tekst van een taak wordt gewijzigd | Voor BonzaiWork een nieuwe taak: "Start here", focus en de keuze voor morgen kennen hem niet meer | FR-015 |
| RG-03 | De gebruiker typt alleen `@naam` als tekst | De regel wordt geschreven, maar is geen taak; het venster toont "De taak kon niet worden opgeslagen." Nog een keer proberen geeft een tweede regel | nagebootst met een los script; BG-06 |
| RG-04 | `taken.md` eindigt in een codeblok dat open staat | De nieuwe regel komt in het codeblok en telt niet; dezelfde melding als RG-03 | nagebootst met een los script; BG-06 |
| RG-05 | Twee namen of twee datums in een regel | De eerste telt, de tweede blijft in de tekst. Delen met het team wordt geweigerd | FR-006, FR-069 |
| RG-06 | Een datum die niet bestaat in de tekst, met "Date" ingevuld | De taak heeft geen datum: alleen het eerste datumteken wordt bekeken | nagebootst met een los script |
| RG-07 | De AI geeft `wacht_op` zonder `datum` | Er staat niet meer dat er gewacht wordt: dat zit in het datumteken | afgeleid |
| RG-08 | Een afvinkregel in `inbox.md` | Is een taak in My agent, net als elders | code |
| RG-09 | Een map in `10 Projects/` die bij geen project hoort | De taken horen bij My agent | code |
| RG-10 | Een taak in de map van een gearchiveerd project | Blijft in de lijst: het lezen van de notities kent geen archief. Toevoegen kan er niet meer | afgeleid |
| RG-11 | Een project waarvan de map niet in My agent staat | Staat in de keuzelijst bij toevoegen, maar wordt geweigerd | US-2 |
| RG-12 | Een vinkje op een taak die al weg is | "This task is no longer there. The list has been updated." Bij een eigen taak haalt de app de lijst niet meteen op, maar bij de volgende ronde van 15 seconden | code, afgeleid |
| RG-13 | Alles is al afgevinkt, maar er is vandaag iets gedaan | "No open tasks", met daaronder "Checked off today" | code |
| RG-14 | De lijst is geladen en de server valt daarna weg | De laatste lijst blijft staan | code |
| RG-15 | De instelling van de beheerder is nog niet geladen | Bij een uitgezette installatie staat er even "Your agent is off" | afgeleid |
| RG-16 | Een notitie heeft Windows-regeleinden | Lezen werkt en schrijven houdt ze | FR-041, FR-047 |
| RG-17 | Teamkennis gaat uit terwijl er een dagplan met een taak van het team is | Het hele dagplan verdwijnt, zonder uitleg, en komt niet deels in beeld | [voor-jou](../voor-jou/spec.md) |
| RG-18 | Met teamkennis uit is de map van een project of een bestand een koppeling | Schrijven wordt geweigerd met "Deze notitie staat niet in de eigen lijst." | FR-057 |
| RG-19 | Er komt een regel met dezelfde tekst boven de taak nadat de lijst gelezen is, ook met een andere eigenaar of datum: in een editor, door de AI of door een collega | Het kenmerk hoort dan bij de bovenste regel en het vinkje komt daarop. Dat geldt in een eigen lijst en bij het team | bij het team aanvaard, `fase 6 A5`; in de eigen lijst nagebootst met een los script |
| RG-20 **[VLAG UIT]** | Geen verbinding na het versturen van een vinkje | De app zegt dat het niet lukte, terwijl het bij het team kan zijn aangekomen; dat blijkt na het bijwerken | aanvaard, `fase 6 A5` |
| RG-21 **[VLAG UIT]** | Twee vensters open | Ze kunnen vijf seconden iets anders tonen | aanvaard, `fase 6 A5` |
| RG-22 **[VLAG UIT]** | Weer openzetten vanuit "Checked off today" wordt om de tekst geweigerd | De reden staat er, maar zonder "Ask your agent", omdat die lijst het project niet kent | code |
| RG-23 | Een vandaag afgevinkte taak wordt in een editor weer open gezet | Hij staat in de open lijst en tot middernacht ook nog onder "Checked off today". Het vakje daar uitzetten haalt hem uit dat lijstje, zonder de notitie te wijzigen | afgeleid |
| RG-24 | De tekst van een vandaag afgevinkte taak wordt gewijzigd of gewist | Weer openzetten geeft "This task is no longer there. The list has been updated.", en de regel blijft tot middernacht onder "Checked off today" staan | afgeleid |
| RG-25 **[VLAG UIT]** | Precies dezelfde open regel staat al in de lijst van het team | Er komt geen tweede. De eigen regel gaat wel weg en de app zegt "Shared with team". Dezelfde tekst met een andere eigenaar, datum of stand is een andere regel en komt er wel bij | `test` |
| RG-26 **[VLAG UIT]** | De eigen regel veranderde terwijl het delen liep | De taak staat bij het team en blijft ook in de eigen lijst; de app zegt "Shared with team" en alleen het logboek weet het | `test` |
| RG-27 | Het bestand met de stand van de agent is weg of kapot | De app begint zonder foutmelding met een lege stand: de agent staat uit, en de ingestelde `@naam` en "Checked off today" zijn leeg. De notities blijven. Zodra er weer iets bewaard wordt, komt er een nieuw bestand | `test`, code |

## 12. Bekende grenzen

| ID | Grens | Gevolg | Stand |
|---|---|---|---|
| BG-01 | Een `taken.md` groter dan 512 KiB geldt bij toevoegen als een bestand dat niet bestaat | **Gegevensverlies.** Een taak toevoegen, in de app of door de AI, vervangt de hele lijst door een nieuw bestand met alleen die taak. Nagebootst: 80.000 regels werden er één, met "gelukt" als antwoord. Of een eerdere versie uit de geschiedenis terug te halen is, is niet nagegaan | Fout, niet eerder vastgelegd. **[OPEN]** (OV-01) |
| BG-02 | Een regel in My agent met de `@naam` van een ander is niet van de gebruiker | De taak staat nergens op "Tasks" en ook niet in `taken_lijst`. De gebruiker kan zo'n taak maken door `@naam` te typen, de AI met `eigenaar`; de app zegt dan "Added" | **[OPEN]** (OV-02) |
| BG-03 | Tekst boven 500 tekens wordt stil afgekapt | De gebruiker en de AI horen niet dat er iets wegviel | **[OPEN]** (OV-01) |
| BG-04 | Een eigen notitie wordt gelezen en meteen teruggeschreven, zonder slot en zonder tijdelijk bestand | Schrijft een editor of de AI op hetzelfde moment in dat bestand, dan kan een wijziging verloren gaan | Afgeleid, niet nagebootst |
| BG-05 | Een te groot bestand, en alles na 5000 bestanden, wordt overgeslagen zonder melding | Taken daarin ontbreken en de gebruiker weet het niet | Gelaten; reden niet vastgelegd |
| BG-06 | Toevoegen kijkt pas ná het schrijven of de regel een taak is | Een foutmelding terwijl er wel een regel in het bestand staat (RG-03, RG-04) | Fout, niet eerder vastgelegd |
| BG-07 | De focusregel herkent een eigen taak zonder datum of verder dan 30 dagen niet, als die niet ook "Start here" is | "Check off" behandelt hem als taak van het team: vijf seconden wachten, "Checked off for the team", en zonder ingestelde naam vraagt de app eerst om die naam. Dat gebeurt ook met teamkennis uit | Fout; afgeleid uit de code, niet in de app geprobeerd |
| BG-08 | Bewerken, verwijderen, verplaatsen en een eigenaar kiezen kan niet in de app | De gebruiker opent de notitie of vraagt het de AI | **[OPEN]** (OV-03) |
| BG-09 | Een paar fouten hebben geen Engelse zin: bij toevoegen "De taak kon niet worden opgeslagen.", bij een eigen taak die net veranderde "Deze taak is intussen veranderd; kijk opnieuw." en RG-18 | De gebruiker ziet Nederlands in een Engelse app | Fout tegen `V3-2` |
| BG-10 | Op een apparaat dat alleen mag lezen, geldt de weigering voor de app en niet voor de hulpmiddelen van de AI | De AI kan daar nog een eigen taak toevoegen of afvinken | Afgeleid, niet geprobeerd |
| BG-11 | "Checked off today" kent alleen vinkjes via BonzaiWork | Wat in een editor is afgevinkt, telt niet mee | Gelaten (FR-052) |
| BG-12 | "Eerst voorstellen, dan schrijven" bij opruimen, en "alleen als het echt klaar is" bij afvinken, zijn aanwijzingen aan de AI | Een model dat ze niet volgt, schrijft meteen of vinkt te vroeg af | Vangrail, geen slot |
| BG-13 **[VLAG UIT]** | Werk van het team zonder eigenaar staat nergens in de app | Alleen de AI kan het laten zien, met `alles`. Er is geen knop om iets op te pakken | **[OPEN]** (OV-05) |
| BG-14 **[VLAG UIT]** | De eigen namen uit de `team.md` van alle projecten gelden samen voor alle taken | Heet een collega in het ene project zoals de gebruiker in het andere, dan staan zijn taken bij de gebruiker. Bij delen telt alleen de lijst van dat project | Afgeleid uit de code |
| BG-15 | De demo wijkt af: andere kenmerken, geen afkappen op 500 tekens, en bij delen telt gelijke tekst al als dubbel **[DEMO]** | Leid gedrag van taken niet af uit de demo | Gelaten |
| BG-16 | Enter in het venster "Add task" bewaart niet: de knop "Add" staat buiten het formulier en de keuzelijst "Project" voegt een verborgen tekstveld toe, en dan verstuurt Chromium een formulier zonder verzendknop niet vanzelf | De gebruiker moet op "Add" klikken | Fout, niet eerder vastgelegd. Nagebootst met een los formulier, niet in de app geprobeerd |
| BG-17 | "Checked off today" noemt bij een eigen taak van een project niet het project maar "Mijn agent" | De gebruiker ziet niet bij welk project de taak hoorde, en leest een Nederlandse naam in een Engelse app. In de open lijst staat de naam van het project wel | Fout, niet eerder vastgelegd |
| BG-18 | Een project waarvan de naam begint met "persoonlijk", "mijn" of "eigen" is voor de AI niet te noemen, ook niet als het woord langer is | De taak komt zonder weigering in My agent. Het antwoord noemt wel de lijst. In een sessie van dat project zelf werkt het wel, als de AI geen project noemt | Afgeleid uit de code, niet eerder vastgelegd |
| BG-19 **[VLAG UIT]** | Bij het lezen van `team.md` wordt een koppelteken in een naam een spatie, in de ingestelde naam van de gebruiker niet | Een naam met een koppelteken wordt niet herkend; dan telt alleen het e-mailadres | Afgeleid uit de code en nagebootst met een los script |

## 13. Waar de bronnen elkaar tegenspreken, en wat deze specificatie aanhoudt

| # | Wat de bronnen zeggen | Deze specificatie houdt aan |
|---|---|---|
| K1 | `ontbrekende-server-routes.md` zegt dat de lijst uit de `taken.md`-bestanden komt; het contract en het besluit noemen voor het team ook alleen `taken.md` | Elk Markdown-bestand telt (FR-010) |
| K2 | `ontbrekende-server-routes.md` wil "Tasks" op een lijst met alle taken laten draaien, met filters, en een route om te bewerken | Niet gebouwd. De lijst met alle taken bestaat op de server, maar de app gebruikt hem niet (OV-03) |
| K3 | Het plan beschrijft taken op Vandaag met "Komt eraan" en "Klaar" en een projectlijst | Taken staan op "Tasks", in emmers, met "Check off". Voor jou toont aantallen (FR-035) |
| K4 | Het plan zegt bij `agent T2` en `T3` "project-brein" | Dat is de teamkennis van een project. Een project zelf heeft een eigen lijst in My agent (FR-016) |
| K5 | Het plan (§2.1) noemt alleen `_bewaard/` als map die niet telt | `Niet gedeeld` telt ook niet, in welke schrijfwijze ook (FR-011) |
| K6 | Het plan en het contract noemen de grens van 500 tekens alleen bij delen | Toevoegen kapt ook af op 500, zonder melding (FR-043) |
| K7 | Het plan (§2.4) zegt dat opruimen de gedeelde laag niet raakt | De app biedt het daar niet aan, maar de server weigert het niet als erom gevraagd wordt, en de opdracht aan de AI heeft er nog een zin voor. De demo biedt het voor een gedeeld brein wel aan (FR-081) |
| K8 | De opdracht van de avondronde zegt met teamkennis aan een taak "in het brein waar hij hoort" te zetten | `taak_toevoegen` schrijft altijd in een eigen lijst (FR-073; [agent-rondes](../agent-rondes/spec.md)) |
| K9 | Teksten voor de AI verwijzen naar "Instellingen → Agent op Vandaag"; het plan naar "Persoonlijke agent" | In de app heet het "For you and Tasks" |
| K10 | Commentaar in de code noemt `#/tasks` | Het adres is `#/taken` (FR-025) |
| K11 | Commentaar en een test zeggen dat een focus die niet in de lijst staat, van het team is (`fase 6 A1`) | Dat klopte tot er een groep zonder datum kwam; sindsdien kan het ook een eigen taak zijn (BG-07) |
| K12 | De kennisbank en de plannen citeren Nederlandse teksten ("Te laat", "Zonder datum of later", "Ongedaan maken") | Het gedrag klopt, de woorden niet: de app is Engels (`V3-2`) |
| K13 | `frontend-contract.md` noemt een takenlijst van de agent "niet ontwerpen" | Dat gaat over de stappenlijst van de AI in een sessie, niet over deze taken (§3) |
| K14 | De melding bij een verdwenen taak zegt "The list has been updated." | Bij een eigen taak klopt dat pas na de volgende keer ophalen (RG-12) |

## 14. Open vragen

- **OV-01** Hoe hoort toevoegen om te gaan met een te grote lijst (BG-01) en een te lange tekst (BG-03)? Voor de herbouw is
  het minste: nooit een bestaand bestand vervangen. Weigeren met een zin ligt voor de hand, maar is niet besloten.
- **OV-02** Hoort een eigen taak met een andere eigenaar op "Tasks" te staan (BG-02), bijvoorbeeld in een eigen groep of met
  de naam erbij?
- **OV-03** Komt er bewerken in de app (tekst, datum, project), en verwijderen? Er ligt een voorstel voor een route, geen
  besluit en geen datum.
- **OV-04** Waarom kapt de lijst de tekst af op één regel en toont ze de eigenaar niet? De reden is niet vastgelegd. Bij delen
  is dat opgelost met de voorvertoning (FR-068), bij een taak van het team afvinken niet.
- **OV-05** Moet werk van het team zonder eigenaar te zien en op te pakken zijn (BG-13)? `agent T3` spreekt van "tot iemand ze
  oppakt", maar dat kan alleen in de notitie.
- **OV-06** Blijven taken hangen aan de schakelaar van de hele agent? Een gebruiker die alleen taken wil bijhouden, zet nu ook
  de rest van de agent aan ([agent-rondes](../agent-rondes/spec.md)). Reden van de koppeling niet vastgelegd.
- **OV-07** Zijn 7 en 30 dagen, 5000 bestanden en 512 KiB bewuste keuzes? Er is geen reden vastgelegd, en de snelheid met een
  grote My agent is niet gemeten (SC-06).
- **OV-08** Moet de app melden dat ze bestanden oversloeg (BG-05)?

## Bijlage A. Herkomst: besluiten per eis

De besluiten staan in `docs/bonzaiwork/kennisbank/knowledge/besluiten/`; daarna volgen andere documenten.

| Besluit | Id | Eisen |
|---|---|---|
| [`functies/taken-als-checkbox`](../../kennisbank/knowledge/besluiten/functies/taken-als-checkbox.md) | agent T1, T2, T3, T9 | D-1, FR-001, FR-014, FR-017, FR-019, FR-039, FR-080, FR-082 |
| [`functies/agent-kiest-taak`](../../kennisbank/knowledge/besluiten/functies/agent-kiest-taak.md) | agent T4 | FR-020, FR-021 |
| [`functies/app-in-het-engels`](../../kennisbank/knowledge/besluiten/functies/app-in-het-engels.md) | V3-2 | NFR-09; BG-09, K12 |
| [`breinen/ai-deelt-niets-zonder-kaart`](../../kennisbank/knowledge/besluiten/breinen/ai-deelt-niets-zonder-kaart.md) | P41 | D-5, FR-038, FR-073, FR-074, FR-078 |
| [`breinen/vijf-seconden-in-de-app`](../../kennisbank/knowledge/besluiten/breinen/vijf-seconden-in-de-app.md) | P38 | FR-059, FR-060 |
| [`breinen/eigen-taak-delen-met-voorvertoning`](../../kennisbank/knowledge/besluiten/breinen/eigen-taak-delen-met-voorvertoning.md) | P39 | FR-068, FR-069 |
| [`breinen/actie-zonder-kaart-wacht-niet`](../../kennisbank/knowledge/besluiten/breinen/actie-zonder-kaart-wacht-niet.md) | P40 | FR-065, §4 |
| [`breinen/gedeeld-haal-je-niet-terug`](../../kennisbank/knowledge/besluiten/breinen/gedeeld-haal-je-niet-terug.md) | P45 | §4, §9 |
| [`platform/eerste-release-persoonlijk`](../../kennisbank/knowledge/besluiten/platform/eerste-release-persoonlijk.md) | – | FR-056, FR-057 |
| [`platform/live-doet-niet-alsof`](../../kennisbank/knowledge/besluiten/platform/live-doet-niet-alsof.md) | V2-6 | FR-032 |
| [`persoonlijke-agent-plan.md`](../../persoonlijke-agent-plan.md) §1 en §2 | agent T10, §2.1 tot en met §2.4 | FR-002, FR-004, FR-007, FR-009, FR-018, FR-055, FR-081, FR-083, FR-084, FR-085 |
| [Contract van fase 6](../../to-do/delen-op-verzoek-fase6/contract.md) | T2, T3, T4, T5, T8, A1, A5, A6 | FR-010, FR-016, FR-038, FR-046, FR-047, FR-058, FR-065, FR-077, FR-088; RG-19 tot en met RG-21 |
| Bevindingen van fase 6 (genoemd in code en tests) | M4, N1, N2, B2 | FR-007, FR-041, FR-048, FR-054 |
| [`DESIGN.md`](../../../../DESIGN.md) | S5 | FR-054 |
| [`ui-v2.md`](../../ui-v2.md) | – | D-3, FR-025 |
| [Werklijst van fase 7](../../to-do/delen-op-verzoek-fase7/werklijst.md) | A37, A57 tot en met A64 | FR-024, FR-026, FR-061, FR-062, FR-063, FR-064, FR-066, FR-067, FR-089 |
| [Afwijkingen](../../to-do/delen-op-verzoek-afwijkingen.md) | G67 | FR-011 |

**Vervangen, alleen als achtergrond:** het deel van `taken-als-checkbox` waarin een project zelf het brein van het team is; het
besluit zegt onder "Gevolgen" wat er sinds delen op verzoek geldt.
