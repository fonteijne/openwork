# Werkwijzen en skills: specificatie

Welke commando's, skill en agent met BonzaiWork meekomen, hoe een gebruiker eigen skills en instructies beheert, en waarom
het zo werkt, zoals het op 25 december 2026 gebouwd is. Hoe het gebouwd is, staat in [plan.md](plan.md).

| | |
|---|---|
| **Status** | Gebouwd en live. De meegeleverde onderdelen en de drie lagen kwamen op 8 december 2026 (fase 4, PR A van het harnasplan). De huidige versie van de onderdelen, 1.1.1, is van 18 december 2026. `/delen` en `/share` staan achter een vlag die uit staat. Commando's voor alle projecten maken kan alleen in de demo. |
| **Peildatum** | 25 december 2026. De code is gelezen op commit `986ab2457`. |
| **Bronnen** | [`brein-harnas-plan.md`](../../brein-harnas-plan.md), [`skills-in-drie-lagen.md`](../../to-do/skills-in-drie-lagen.md), [`README.md`](../../README.md) (S1, P1, P3), [`ui-v3.md`](../../ui-v3.md) (V3-2, V3-5), [`frontend-contract.md`](../../frontend-contract.md) (§5.5 en §7.5), [`delen-op-verzoek-afwijkingen.md`](../../to-do/delen-op-verzoek-afwijkingen.md), [`delen-op-verzoek-metingen.md`](../../to-do/delen-op-verzoek-metingen.md), en de [werklijst van fase 7](../../to-do/delen-op-verzoek-fase7/werklijst.md) |
| **Besluiten** | [`kennisbank/knowledge/besluiten/breinen/`](../../kennisbank/knowledge/besluiten/breinen/) en [`besluiten/functies/`](../../kennisbank/knowledge/besluiten/functies/) (bijlage A) |
| **Grenst aan** | [teamkennis](../teamkennis/spec.md): wat `/delen` doet, de lektoets, skills en commando's van het team. [my-agent](../my-agent/spec.md): `SOUL.md`, `USER.md`, het sjabloon met `HARNESS/vault/`, de hulpmiddelen van My agent. [my-agent-opslag](../my-agent-opslag/spec.md): geschiedenis en eigen opslag. [chat](../chat/spec.md): het menu met `/`, pillen en versturen. [projecten](../projecten/spec.md): een project maken en de projectpagina. [instellingen](../instellingen/spec.md): de indeling van de instellingen. [engine-en-toegang](../engine-en-toegang/spec.md): wat de AI mag. [releaseschakelaars](../releaseschakelaars/spec.md): de vlaggen. [project-chat-root](../project-chat-root/spec.md): projectchats in de root van My agent. [frontend-contract-en-demo](../frontend-contract-en-demo/spec.md): de demo |
| **Beslist door** | de eigenaar van BonzaiWork |

## Hoe je dit leest

- `spec.md` zegt wat het product doet en waarom, `plan.md` hoe het gebouwd is. De specificatie beschrijft wat er is, niet
  wat er moet komen. Waar een document en de code verschillen, volgt ze de code en staat het verschil in §13.
- Ook gedrag dat fout is, staat er zoals het is, met een verwijzing naar §12. Neem het bij een herbouw niet over zonder
  de open vraag in §14 te beantwoorden.
- Teksten van de app staan in het Engels tussen aanhalingstekens ("Use everywhere"). De AI spreekt Nederlands, en de
  teksten van de onderdelen zijn Nederlands.
- Nummers: `D` doel, `US` gebruikersverhaal, `FR` functionele eis, `NFR` niet-functionele eis, `SC` succescriterium, `RG`
  randgeval, `BG` bekende grens, `K` tegenspraak tussen bronnen, `OV` open vraag.
- Tussen haakjes staat waar een eis vandaan komt:
  - `S1`, `P1` en `P3`: besluiten uit de [README](../../README.md). "Antwoord O1" tot en met "antwoord O8" zijn de antwoorden in de
    rij van `P1` daar. In [`skills-in-drie-lagen.md`](../../to-do/skills-in-drie-lagen.md) betekenen dezelfde nummers deels iets
    anders, en de README heeft ook besluiten die `O1` tot en met `O5` heten en over iets anders gaan.
  - `H1` tot en met `H7`: het harnasplan. `E1` tot en met `E4`: vragen uit fase 0 van dat plan.
  - `V2-…` en `V3-…`: `ui-v2.md` en `ui-v3.md`.
  - `P19`, `P20`, `P21`, `P29`, `P37` en `G…`: de afwijkingen van delen op verzoek. `N`: het plan daarvan. `R12`: het
    [contract van fase 5](../../to-do/delen-op-verzoek-fase5/contract.md).
  - `A…`, `B1.11` en `W19`: de werklijst van fase 7.
  - `C7`, `C8` en codes zoals `m2.agents.own`: controles in `scripts/bonzaiwork/spikes/brains/context-layer-probe.mjs`.
  - `code`: alleen de code (of een opmerking of test daarin) zegt het.
- De test met de naam `M1` in de code hoort bij `G116`.
- "Afgeleid" betekent: het volgt uit de code, maar is niet in een draaiende app bekeken.
- Merktekens: **[VLAG UIT]** gebouwd, maar standaard uit; **[DEMO]** werkt alleen in de demo; **[OP SLOT]** zichtbaar maar
  op slot; **[VOORSTEL]** niet gebouwd; **[OPEN]** de eigenaar moet nog beslissen; **[NIET GEMETEN]** niet getest op dat
  platform of met het echte systeem.

## 1. In het kort

Een skill is een vaste manier van werken voor de AI. Er zijn twee soorten: een die de AI zelf kiest als hij past, en een
die de gebruiker start met `/naam`. In de app heten ze allebei "Skills".

Skills komen uit drie lagen:

1. **het project**: skills in de map van dat project, alleen daar geldig;
2. **de gebruiker**: eigen skills in My agent, geldig in elk project;
3. **BonzaiWork**: de meegeleverde onderdelen, geldig in elk project.

Bij dezelfde naam wint het project, dan de gebruiker, dan BonzaiWork.

BonzaiWork levert negen commando's, één skill (`brein-mensen`) en één agent mee. Met de commando's legt de gebruiker iets
vast, ordent hij, zoekt hij op, neemt hij notities door, legt hij een besluit vast, schrijft hij een stuk of sluit hij een
sessie af. De meeste bevatten de stappen niet zelf: ze sturen de AI naar een werkwijze in My agent, die de gebruiker kan
aanpassen. De onderdelen hebben samen één versie en gaan mee met een update van de app. Er komt geen kopie in My agent of
in een project.

In de instellingen van een project maakt, wijzigt en verwijdert de gebruiker skills, en brengt hij er een naar alle
projecten met "Use everywhere". Op de pagina "My agent" beheert hij zijn eigen skills en ziet hij wat BonzaiWork levert.
Daarnaast heeft elk project vaste instructies: een tekstvak dat zichzelf opslaat in `AGENTS.md` van de projectmap.

## 2. Waarom

**Kopieën verouderden.** Eerst kreeg elke My agent en elke teamkennis bij het inrichten een kopie van de skills. Een
verbeterde skill in een nieuwe build bereikte daardoor niets dat al bestond. Daarom komen de onderdelen uit de app en schrijft BonzaiWork ze bij
elke start opnieuw klaar (`S1`).

**De gebruiker had geen plek voor eigen skills die overal tellen.** Ze werkten alleen in het project My agent zelf, de
app toonde ze niet, en een skill uit een project was niet over te nemen. Daarom kwamen er drie lagen, met een lijst waarin
de herkomst staat (`P1`).

**Een commando schrijft geen indeling voor.** De indeling van My agent en de werkwijzen erin (`HARNESS/vault/`) horen bij
My agent. Een commando wijst daarnaar, zodat wie anders wil werken de werkwijze aanpast en niet het commando (`P1`).

Daaruit volgen vier principes:

1. Meegeleverd is meegeleverd: overal dezelfde versie, en alleen te lezen.
2. Wat dichter bij het werk staat, wint: project boven gebruiker, gebruiker boven BonzaiWork.
3. De gebruiker denkt in werk, niet in techniek. Skills en commando's zijn één lijst met een titel en wanneer hij geldt,
   zonder bestandsnamen (`code`; het ene woord: `W19`, nu "Skills" volgens `V3-2`).
4. De AI beslist niet over wat blijvend geldt. Voorkeuren stelt hij voor; een besluit wordt pas geaccepteerd na een ja.
   Voor eigen skills is dit een afspraak die niet wordt afgedwongen (BG-02).

## 3. Begrippen

| Begrip | In de app | In code en docs | Betekenis |
|---|---|---|---|
| Skill | "Skills" | `skill` en `command`; "werkwijze", `Method` | Het woord in de app voor beide soorten samen. |
| Skill die de AI kiest | "Your agent chooses" | `skill`, `SKILL.md` | Een map met `SKILL.md`. De AI kiest hem op de beschrijving. |
| Commando | "/naam" | `command` | Een Markdown-bestand dat de gebruiker start met `/naam`. |
| BonzaiWork-onderdelen | "From Bonzai 1.1.1" | harness, `bundled`, `packages/bonzaiwork-harness` | De meegeleverde commando's, skill en agent, met één versie. |
| Eigen skill | "From you" | `personal` | Een skill in `.opencode/skills/` van My agent. |
| Projectskill | – | `project`, `workspace` | Een skill in `.opencode/skills/` van de projectmap. |
| Overal gebruiken | "Use everywhere" | `adopt` | Een projectskill naar My agent brengen, als kopie of als verhuizing. |
| De agent | "My agent"; in de lijst "What your agent keeps" | `agent`, "Agent" | De ene agent waarmee elke sessie werkt. |
| Instructies | "Instructions" | `AGENTS.md` | Vaste tekst per project die de AI in elke sessie krijgt. |
| Werkwijze van My agent | – | `HARNESS/vault/<naam>.md` | De stappen die een commando volgt. Komt uit het sjabloon van My agent. |
| Tweede naam | "/delen or /share" | alias, `HARNESS_ALIASES` | Eén commando met twee namen. |
| Vingerafdruk | – | `harness.json` | De sha256 van een onderdeel in een uitgebrachte versie. |
| `$ARGUMENTS` | "$ARGUMENTS is replaced by what you type after /name" | idem | De plek in een commando waar de tekst van de gebruiker komt. |

Drie woorden betekenen meer dan één ding:

- **Skill** is in de app elke skill of elk commando; voor de engine alleen de soort die de AI zelf kiest.
- **Werkwijze** is in oudere documenten het woord voor een skill in de app, en ook een bestand in `HARNESS/vault/`. Deze
  specificatie gebruikt het alleen voor dat laatste.
- **Harnas** is in oudere documenten de set onderdelen van BonzaiWork. In de app staat dat woord nergens, en in de
  documenten hoort het alleen bij de map `HARNESS/` van het sjabloon (`P3`).

**De meegeleverde onderdelen.** De beschrijving in het bestand is Nederlands en voor de AI; de app toont haar eigen
Engelse naam en uitleg.

| Naam | Soort | In de app | Uitleg in de app | Beschrijving in het bestand |
|---|---|---|---|---|
| `capture` | commando | "Capture" | "Note something down to work out later" | Iets vastleggen om later uit te werken |
| `triage` | commando | "Triage" | "Work out what you noted down and put it in the right place" | Wat je vastlegde uitwerken en op de goede plek zetten |
| `retrieve` | commando | "Retrieve" | "Answer a question from your notes and show where it is written" | Een vraag beantwoorden uit je notities, met waar het staat |
| `review` | commando | "Review" | "Check your notes for what is out of date or belongs nowhere" | Je notities nalopen op wat verouderd is of nergens bij hoort |
| `record-decision` | commando | "Record decision" | "Record a decision, with why and who made it" | Een besluit vastleggen, met waarom en wie het nam |
| `express` | commando | "Write" | "Write a piece from what your notes know" | Een stuk schrijven uit wat je notities weten |
| `session-close` | commando | "Close session" | "Close this session: what happened, the tasks and what is still open" | Dit gesprek afsluiten: wat er gebeurde, de taken en wat nog open staat |
| `onthoud` | commando | "Remember" | "Keep what in this session also counts outside this project" | Vastleggen uit dit gesprek wat ook buiten dit project telt |
| `delen`, tweede naam `share` **[VLAG UIT]** | commando | "Share with team" | "Share something from this session with the project’s team: you choose what goes and see it first" | Iets uit dit gesprek delen met het team van dit project; jij kiest wat er gaat en ziet het voordat het gaat |
| `brein-mensen` | skill | "People" | "Look someone up or update them: who they are, what you agreed with them, or something to remember about them" | Iemand opzoeken of bijwerken: wie iemand is, wat je met iemand afsprak, of iets over iemand onthouden |
| `agent` | agent | "What your agent keeps" | "Knows what you recorded about yourself, your people, your projects and your decisions, and keeps it up to date" | Je agent. Weet wat je over jezelf, je mensen, je projecten en je besluiten hebt vastgelegd en houdt dat bij. |

## 4. Doelen en wat er bewust niet is

**Doelen**

- **D-1** De meegeleverde onderdelen werken in elk project zonder inrichting, in de versie van de app (`S1`, `P1`).
- **D-2** Een eigen skill van de gebruiker telt in elk project (`P1`).
- **D-3** De gebruiker ziet van elke skill voor alle projecten waar hij vandaan komt en van elke skill hoe hij begint (`P1`, `code`).
- **D-4** De gebruiker past aan hoe de AI werkt zonder een bestandsnaam te kennen (opmerkingen in de code).
- **D-5** Wat de gebruiker in de instructies typt, gaat niet verloren (`code`). Niet helemaal gehaald: RG-13 en RG-14.

**Bewust niet gebouwd**

- **Kopieën van de onderdelen in elk project**, met een stempel en een kaart die een nieuwere versie aanbiedt (`H3`,
  PR B). Niet gekozen: het past niet bij een sjabloon waarin de werkwijzen zelf in `HARNESS/vault/` staan (`P1`).
- **Een eigen repository met skills van het team** en een versie erbij (`H1`, PR C). Skills van het team komen uit
  teamkennis, alleen als tekst: [teamkennis](../teamkennis/spec.md).
- **Een overstap van oude versies van My agent** (PR D). Er was er nog geen in gebruik.
- **Een hub voor skills en MCP-servers via LiteLLM** (`H6`) **[VOORSTEL]**. Uitgesteld naar een eigen ontwerp.
- **Een keuze van agent.** My agent is de enige agent; het project bepaalt de context en de key (`V3-5`).
- **Eigen agents in elk project.** BonzaiWork geeft ze niet door: een sessie zou er een kunnen schrijven die daarna
  overal draait (`code`).
- **Eigen skills op een tweede apparaat.** Tussen apparaten gaan alleen notities heen en weer (`P21`).
- **Een voorstel met kaart voor eigen skills en werkwijzen.** Voor de MVP een bekende grens; daarna gepland (`G116`, `G117`).

Van deze twee is geen reden vastgelegd: een skill hernoemen kan niet, en de app kan geen eigen commando voor alle projecten
maken, wijzigen of verwijderen.

## 5. Wie ermee te maken heeft

| Rol | Wat hij doet |
|---|---|
| Gebruiker | Typt een commando, schrijft instructies, maakt en beheert skills in een project en in My agent. |
| De AI | Kiest een skill, volgt een commando, leest en schrijft in My agent. Hoort geen eigen skill te maken (`P1`), maar kan het wel (BG-02). |
| De server | Zet de onderdelen bij de start klaar, stelt ze samen met de eigen skills en geeft het geheel aan de engine. |
| De engine | Laadt wat de server klaarzet en leest de projectmap zelf. Laat het project winnen. |
| Het team | Levert skills en commando's via teamkennis, alleen als tekst. Wint nooit een naam ([teamkennis](../teamkennis/spec.md)). |
| Beheerder | Kan de onderdelen uitzetten met `BONZAIWORK_HARNESS=0`. |
| Bouwer van een build | Wijzigt een onderdeel, verhoogt de versie en legt de vingerafdruk vast. |

## 6. Gebruikersverhalen en acceptatiescenario's

P1 is de kern: zonder P1 kent de AI de werkwijzen van BonzaiWork en het project niet.

### US-1 De onderdelen werken in elk project (P1)

Een gebruiker opent een project en kan meteen `/capture` of een ander commando gebruiken.

**Waarom P1.** De onderdelen zijn hoe de gebruiker zijn notities bijhoudt.
**Los te toetsen.** `packages/bonzaiwork-brains/test/harness.test.ts`, en stap 6b van de end-to-endtest
`packages/bonzaiwork-brains/e2e/brains.e2e.ts` met de echte engine.

1. **Gegeven** een nieuwe installatie, **wanneer** de server start, **dan** staan de onderdelen klaar en kent de engine
   ze in elk project, zonder dat er een bestand bij komt in My agent of in een project.
2. **Gegeven** een nieuwe versie van de app met andere onderdelen, **wanneer** de server voor het eerst start, **dan** gelden
   overal de nieuwe teksten en is de map van de vorige versie weg. De app vraagt of meldt niets.
3. **Gegeven** iemand die een klaargezet bestand met de hand wijzigde, **wanneer** de server de onderdelen opnieuw klaarzet,
   **dan** staat de tekst van BonzaiWork er weer.
4. **Gegeven** nog geen My agent, **dan** werken de meegeleverde onderdelen al, en gebruikt de agent zijn meegeleverde tekst.
5. **Gegeven** een project met een eigen skill `brein-mensen`, **dan** gebruikt de engine in dat project die van het project.
6. **Gegeven** `bonzaiworkTeamKnowledge` uit (de standaard), **dan** bestaan `/delen` en `/share` niet: niet bij de engine,
   niet in een lijst en niet in het menu met `/`. **Gegeven** de vlag aan **[VLAG UIT]**, **dan** komen ze er na een
   herstart bij.

### US-2 Eén agent met het karakter van de gebruiker (P1)

**Waarom P1.** Elke sessie loopt met deze agent.
**Los te toetsen.** `harness.test.ts` (de tekst van `SOUL.md` in de agent).

1. **Gegeven** een sessie in een willekeurig project, **wanneer** de gebruiker een bericht stuurt, **dan** werkt de sessie met
   My agent. Er is geen keuze van agent.
2. **Gegeven** een `SOUL.md` met tekst in My agent, **dan** is die tekst de opdracht van de agent. Alleen de kop van het
   meegeleverde bestand blijft.
3. **Gegeven** een lege of ontbrekende `SOUL.md`, **dan** geldt de meegeleverde tekst.
4. **Gegeven** een wijziging in `SOUL.md`, **dan** geldt ze vanaf de volgende beurt.
5. **Gegeven** een engine die de agent niet kent, **dan** kiest de app geen agent en geldt de standaard van de engine.

### US-3 Notities bijhouden met een commando (P1)

Een gebruiker legt vast, ordent, zoekt op, neemt door, besluit, schrijft en sluit af. Hij beslist over alles wat weggaat,
geaccepteerd wordt of naar buiten gaat.

**Waarom P1.** Dit is waarvoor de commando's bestaan.
**Los te toetsen.** `packages/bonzaiwork-harness/test/harness.test.ts` toetst de verwijzingen in de teksten. Of de AI ze
volgt, is alleen met de hand te toetsen, in een project en in My agent (SC-05).

1. **Gegeven** een sessie, **wanneer** de gebruiker een van de zeven commando's `/capture`, `/triage`, `/retrieve`,
   `/review`, `/record-decision`, `/express` of `/session-close` start, **dan** leest de AI `AGENTS.md` en
   `HARNESS/vault/<naam>.md` in My agent en volgt hij die stappen letterlijk. `_system/Registry.md` bepaalt typen, velden en
   mappen. In een sessie van een project is "deze map" `10 Projects/<project>/`.
2. **Gegeven** een vraag waar de werkwijze niet bij past, **dan** zegt de AI dat en stopt hij. Hij bedenkt geen eigen stappen.
3. **Wanneer** de gebruiker `/capture <tekst>` start, **dan** legt de AI het vast met `captured_from` en `created`, zonder te ordenen. Een concrete actie
   wordt een afvinkregel in `taken.md`. Hij noemt de paden en wat nog verwerkt moet worden.
4. **Wanneer** de gebruiker `/triage` start, **dan** krijgt elk item in `00 Inbox/` een plek, wordt het heropend of blijft het met een reden. Weggooien
   gebeurt pas na één gezamenlijke vraag met een tabel. Aan het eind staat een tabel met item, actie en bestemming.
5. **Wanneer** de gebruiker `/retrieve <vraag>` start, **dan** zoekt de AI eerst in de goedkoopste laag (`_system/Index.md`, de velden `summary:`, de
   hubs) en pas daarna in hele notities. Hij geeft het antwoord, dan de bronnen (`pad:regel`, met de `status` van elke
   bron), dan wat de notities niet weten. Staat er in de projectmap een map `_gedeeld/` (teamkennis), dan leest de AI die wel maar
   schrijft hij er nooit in; naar het team gaat iets alleen met `/delen` (die zin staat ook in de tekst als de vlag uit is, BG-16).
6. **Wanneer** de gebruiker `/review` start, **dan** neemt de AI de afgelopen week door in vijf tabellen: wat verdicht kan worden, kandidaat-besluiten,
   wat nagekeken moet worden, de gezondheid per gebied, en wat naar het archief kan. Hij vraagt één akkoord per tabel en voert
   alleen de goedgekeurde rijen uit.
7. **Wanneer** de gebruiker `/record-decision <besluit>` start, **dan** komt er een besluitnotitie in de map van het project dat het aangaat, anders in
   `30 Resources/ADRs/`. Zonder bewijs legt de AI eerst de bron vast. Het besluit begint als `proposed` en wordt pas
   geaccepteerd na een uitdrukkelijk ja.
8. **Wanneer** de gebruiker `/express <opdracht>` start, **dan** schrijft de AI een stuk op basis van notities met status `active` en geaccepteerde
   besluiten, en legt hij het vast als `type: output` met `derived_from`. Hij toont het concept. Publiceren, versturen of
   uploaden gebeurt pas na een uitdrukkelijk ja.
9. **Wanneer** de gebruiker `/session-close` start, **dan** schrijft de AI alleen zijn eigen blok in `01 Journal/<datum>.md` en zet hij open punten in
   `taken.md`. Wat hij over mensen, projecten of besluiten leerde, legt hij vast met deze sessie als bron. Een voorkeur stelt
   hij voor.

### US-4 Onthouden wat buiten het project telt, en wie iemand is (P2)

**Waarom P2.** Zonder dit blijft kennis in één project hangen, maar de rest werkt.
**Los te toetsen.** Met de hand: `/onthoud` in een sessie waarin een collega en een besluit ter sprake kwamen.

1. **Wanneer** de gebruiker `/onthoud` typt, **dan** kijkt de AI terug op de sessie en loopt hij vier dingen langs:
   - mensen: één profiel per persoon in `31 People/<Naam>.md`, een bestaand profiel per passage bijgewerkt;
   - dit project: de stand en de volgende stap in de hub;
   - besluiten die later nog gelden: als `proposed`, met de sessie als bron;
   - voorkeuren: alleen als voorstel, nooit rechtstreeks in `USER.md`.
2. **Gegeven** een project zonder hub, **dan** stelt de AI voor er een te maken en wacht hij op akkoord.
3. **Dan** krijgen nieuwe notities `status: draft` en `captured_from: chat`, en sluit de AI af met drie regels: wat nieuw is,
   wat bijgewerkt is en welke voorstellen openstaan.
4. **Gegeven** een vraag wie iemand is of om iets over iemand te onthouden, **dan** kiest de AI zelf de skill `brein-mensen`:
   hij zoekt eerst, maakt zo nodig een profiel met `type: person`, en noemt bij elke nieuwe bewering de bron en de datum onder
   *Interactions*. Hij vervangt nooit een heel profiel.
5. **Gegeven** gezondheidsgegevens, privégegevens of andere gevoelige gegevens, ook als de gebruiker ze zelf noemt, **dan**
   legt de skill ze niet vast en zegt de AI dat.

### US-5 Vaste instructies voor een project (P1)

De gebruiker schrijft één keer op wat de AI in elke sessie van dit project moet weten.

**Waarom P1.** Het is de eenvoudigste manier om de AI bij te sturen, en ze geldt in elke sessie.
**Los te toetsen.** Met de hand in de instellingen van een project. Er is geen test van dit onderdeel.

1. **Gegeven** de instellingen van een project, groep "Agent", **wanneer** de gebruiker onder "Instructions" typt, **dan** staat
   er "Not saved yet", slaat de app 800 ms na de laatste toets op ("Saving…") en staat er daarna "Saved just now". Er is geen
   knop om op te slaan.
2. **Wanneer** hij na het opslaan op "Undo" klikt, **dan** komt de tekst van vóór de laatste opslag terug, is die meteen
   opgeslagen en zegt de app "Restored". Een tweede "Undo" zet hem weer terug: er is één stap, heen en weer.
3. **Wanneer** hij onder het vak op een zin klikt (bijvoorbeeld "Write formally"), **dan** komt `- Write formally` op een
   nieuwe regel aan het eind en staat de cursor in het vak. De knop is uit zolang de tekst die zin bevat.
4. **Wanneer** hij binnen die 800 ms de groep verlaat, **dan** slaat de app de tekst meteen op.
5. **Gegeven** een server die het opslaan weigert, **dan** staat de fout boven de werkplek en gaat de regel terug naar "Not
   saved yet". De app probeert het pas opnieuw bij de volgende toets (RG-14).
6. **Gegeven** een project zonder `AGENTS.md`, **dan** is het vak leeg, met als voorbeeld "What should your agent know in every
   session of this project? For example: write formally, mention amounts including tax."

### US-6 Een skill voor één project (P2)

**Waarom P2.** De meegeleverde onderdelen en de instructies dekken het begin; eigen skills komen bij herhaald werk.
**Los te toetsen.** Met de hand in de instellingen van een project. Er is geen test van de schermen.

1. **Gegeven** de groep "Agent" van een project, **wanneer** de gebruiker "New skill" en dan "Skill chosen by your agent" kiest,
   **dan** opent een venster met "Title", "When does your agent use this?" en "Steps". "Steps" begint met "1. First step" en
   "2. Second step".
2. **Wanneer** hij als titel "Offerte schrijven" typt, **dan** staat eronder "Saved as offerte-schrijven". Na "Save" zegt de app
   "Skill saved", staat de skill in `.opencode/skills/offerte-schrijven/SKILL.md` van het project en staat hij in de lijst.
3. **Gegeven** geen titel, of een titel zonder letters of cijfers, **dan** zegt het venster "Give the skill a title." en gebeurt
   er niets.
4. **Gegeven** een leeg veld "When does your agent use this?", **wanneer** hij in een project opslaat, **dan** weigert de server
   en blijft het venster open met "The local server refused this request (error 422)." (BG-06).
5. **Wanneer** hij "Skill you type with /name" kiest, **dan** opent "New skill to type" met "Title" ("You type /<naam> in the
   session"), een optioneel "When does your agent use this?" en "Instruction". Zonder instructie zegt het venster "Write the
   skill instruction."
6. **Wanneer** hij bij een rij "Edit" kiest, **dan** opent hetzelfde venster met de titel op slot: de naam verandert nooit.
7. **Wanneer** hij "Delete" kiest, **dan** vraagt de app "<titel> delete?" met "The skill disappears from this project. Sessions
   that used it remain." en verwijdert ze pas na "Delete" ("Skill deleted").
8. **Gegeven** een skill die in de lijst staat maar uit een hogere map komt, bijvoorbeeld uit My agent, **wanneer** hij die
   verwijdert, **dan** is de skill weg in die hogere map en dus in elk project (BG-04).

### US-7 Eigen skills voor alle projecten (P2)

**Waarom P2.** Het bespaart herhaling zodra iemand meer projecten heeft.
**Los te toetsen.** `harness.test.ts` voor de server; de schermen met de hand.

1. **Gegeven** de pagina "My agent", **wanneer** de gebruiker onder "Skills" op "New skill" klikt en opslaat, **dan** staat de
   skill in `.opencode/skills/<naam>/` van My agent, met de chips "From you" en "Your agent chooses", en telt hij in elk
   project: uiterlijk vanaf de volgende beurt als My agent buiten de thuismap ligt, anders zodra de engine hem zelf ziet (FR-011).
2. **Gegeven** een leeg "When does your agent use this?", **dan** lukt het opslaan hier wel: de naam wordt de beschrijving.
3. **Wanneer** hij "Delete" kiest, **dan** vraagt de app "<naam> remove from your agent?" met "The skill disappears from every
   project. Your agent keeps its history." Na "Delete" is de hele map weg. Terughalen kan niet, anders dan die zin doet denken
   (BG-07).
4. **Gegeven** een eigen commando in `.opencode/commands/<naam>.md` van My agent, **dan** staat het in de lijst met "/naam",
   alleen om te lezen.
5. **Gegeven** nog geen eigen skills, **dan** staat er "No personal skills yet. Choose Use everywhere for a skill in a project,
   or create one here."
6. **Gegeven** "For all projects" in de instellingen van de app, **dan** staan dezelfde eigen skills en die van BonzaiWork daar in
   één lijst, en zijn de eigen skills er te wijzigen en te verwijderen.
7. **Gegeven** een apparaat dat alleen mag lezen, **dan** staat "New skill" op "My agent" uit en heeft geen rij een menu.

### US-8 Een skill overal gebruiken (P2)

**Waarom P2.** Skills ontstaan in een project en blijken daarna breder nuttig.
**Los te toetsen.** `harness.test.ts` (overnemen met een script, een plaatje en verhuizen).

1. **Gegeven** een skill in een project, **wanneer** de gebruiker "Use everywhere" kiest, **dan** vraagt de app "<naam> use
   everywhere?" met "The skill is added to My agent and then counts in every project. Choose whether it also stays in this
   project."
2. **Wanneer** hij "Keep here" kiest (de hoofdknop), **dan** komt er een kopie in My agent en blijft de skill in het project.
3. **Wanneer** hij "Remove here" kiest, **dan** staat de skill alleen nog in My agent.
4. **Dan** zegt de app "Now in My agent and counted in every project". Scripts gaan mee, een plaatje of ander binair bestand niet;
   de app meldt dat niet. Bij "Remove here" zijn die bestanden daarna weg (BG-08).
5. **Gegeven** een eigen skill met dezelfde naam in My agent, **dan** vervangt de nieuwe hem zonder vraag (BG-08).
6. **Gegeven** een commando, **dan** staat "Use everywhere" niet in het menu.

### US-9 Zien wat er geldt en waar het vandaan komt (P2)

**Waarom P2.** Zonder herkomst weet de gebruiker niet wat hij kan wijzigen.
**Los te toetsen.** `features/brain/model.test.ts` en `features/brain/harness-model.test.ts` in `apps/bonzaiwork/src`.

1. **Gegeven** de pagina "My agent", **dan** staan onder "Skills" eerst de eigen skills en dan die van BonzaiWork, met de chip
   "From Bonzai 1.1.1", de Engelse naam en uitleg, en hoe ze beginnen. De agent staat daar ook, als "What your agent keeps" met
   "Always on". Van BonzaiWork is niets te wijzigen.
2. **Gegeven** teamkennis aan **[VLAG UIT]**, **dan** staan `/delen` en `/share` als één rij "Share with team" met "/delen or
   /share".
3. **Gegeven** de lijst van een project, **dan** staat daar alleen wat in de mappen gevonden is, niet wat BonzaiWork levert.
4. **Gegeven** de instellingen van My agent zelf, **dan** staat er geen "Skills" bij: die tellen in elk project en staan op de
   pagina "My agent" (`A19`).
5. **Gegeven** nog geen enkel project, **dan** staat "For all projects" op slot met "Skills for all projects appear once there is a
   project" **[OP SLOT]**.
6. **Gegeven** een skill met een kop die niet te lezen is, **dan** toont de rij in het project de fout in rood.

### US-10 Een eigen commando neemt niets over (P2)

**Waarom P2.** Een nagemaakt `/delen` zou in elk project in de plaats komen van het echte.
**Los te toetsen.** De test met de naam `M1` in `harness.test.ts`, als aanvaller geschreven, en `context-layer-probe.mjs` (`C7`).

1. **Gegeven** My agent buiten de thuismap en een eigen commando met de naam van een meegeleverd commando, ook met andere
   hoofdletters of onder de tweede naam, **dan** gebruikt de engine het meegeleverde.
2. **Gegeven** een eigen commando met een shell-aanroep, een verwijzing met `@`, `{file:…}`, `{env:…}` of een onleesbare kop,
   **dan** gaat het niet naar de engine. Het verdwijnt zonder melding uit de lijst (BG-03).
3. **Gegeven** My agent in de thuismap (de standaardplek), **dan** laadt de engine eigen commando's zelf en wint een eigen
   commando wel. De lijst toont het dan als eigen (BG-01).

### US-11 Een skill kiezen in een sessie (P2)

Het menu, de pillen en het versturen staan in [chat](../chat/spec.md); hier staat alleen wat dit onderwerp erin brengt.

**Waarom P2.** Typen van `/naam` in het menu is de gewone weg naar een commando.
**Los te toetsen.** Met de hand. `features/chat/composer.test.tsx` en `features/chat/project-home.test.tsx` toetsen alleen het
gedrag rond `/delen`.

1. **Wanneer** de gebruiker in een leeg invoerveld `/` typt, **dan** toont de app onder "Skills" hooguit 8 commando's en skills
   die de engine in dat project kent, uit alle lagen. Verder typen filtert op de naam. Een skill heeft "Your agent chooses", een commando "/naam".
2. **Wanneer** hij er een kiest en verstuurt, **dan** gaat een commando als commando naar de engine, en een skill als skill bij het
   bericht.
3. **Gegeven** een skill die in dit project niet mag, **dan** gaat er niets weg en zegt de app "This skill is not allowed in this
   project. Nothing was sent."
4. **Gegeven** de projectpagina, **dan** staan er hooguit drie commando's als knop onder het invoerveld. Een klik zet
   `/<naam> ` in het veld. Verstuurt de gebruiker dat, dan gaat het als gewone tekst weg (BG-09).
5. **Gegeven** een skill waarvoor de engine eerst toestemming vraagt, **wanneer** de gebruiker hem meestuurt, **dan** gaat er niets
   naar de AI en zegt de app "This skill asks for permission first. Nothing was sent; allow the skill and send again."

### US-12 De onderdelen uitzetten (P3)

**Waarom P3.** Een noodschakelaar voor een beheerder, niet voor dagelijks gebruik.
**Los te toetsen.** De test met `BONZAIWORK_HARNESS=0` in `harness.test.ts`.

1. **Gegeven** `BONZAIWORK_HARNESS=0` bij het starten van de server, **dan** zijn er geen meegeleverde commando's, skill en agent.
   Eigen skills blijven in elk project werken; eigen commando's geeft de server niet door.
2. **Dan** toont "My agent" geen "Skills", bestaat "Use everywhere" niet, is "For all projects" alleen te lezen ("You can edit per
   project; here you see what applies to all projects") en krijgt een sessie de standaardagent van de engine.
   "For all projects" toont dan de globale skills van OpenWork (bijvoorbeeld uit `~/.config/opencode/skills` en `~/.claude/skills`),
   niet de eigen skills van My agent. Die blijven werken, maar zijn alleen nog in de lijst van een project te zien.
3. **Dan** blijven instructies en skills per project gewoon werken.

### US-13 Een onderdeel wijzigen in een nieuwe build (P3)

**Waarom P3.** Dit raakt alleen wie BonzaiWork bouwt.
**Los te toetsen.** `pnpm --filter @bonzaiwork/harness test`.

1. **Gegeven** een gewijzigd Markdown-bestand onder `packages/bonzaiwork-harness/harness/`, **wanneer** de bouwer `version` in
   `harness.json` verhoogt en `pnpm --filter @bonzaiwork/harness manifest` draait, **dan** staat de nieuwe tekst in de bundel en
   de vingerafdruk van de nieuwe versie in `harness.json`. Die van oudere versies blijven staan.
2. **Gegeven** een wijziging zonder dat commando, **dan** faalt de test. De controle met `--check` stopt met code 1 en "harness:
   src/files.ts or harness.json is stale; run pnpm --filter @bonzaiwork/harness manifest".
3. **Gegeven** een wijziging zonder nieuwe versie, **dan** overschrijft het commando de vingerafdruk van de huidige versie zonder
   waarschuwing (BG-14).

## 7. Functionele eisen

"Het systeem" is BonzaiWork: de app en de server samen.

### A. De onderdelen en hun versie

- **FR-001** Het systeem levert één agent, één skill en negen commando's mee, met de namen uit §3; `share` is een tweede naam van
  `delen` met dezelfde tekst (`P1`, `P37`).
- **FR-002** Alle onderdelen samen hebben één versie, nu 1.1.1. Die staat in `harness.json` (`P1`).
- **FR-003** Per onderdeel houdt `harness.json` de sha256 van elke uitgebrachte versie bij. Een onderdeel dat verdwijnt, blijft
  erin staan als verwijderd. De reden was dat een ongewijzigde oude kopie dan te herkennen is (`H3`); niets in het product
  gebruikt dat nu (BG-13).
- **FR-004** De teksten zitten in de app. Het systeem haalt er niets voor van internet (`S1`).
- **FR-005** De beschrijving van een meegeleverde skill of commando is in gewone woorden: geen "brein", geen mapnaam, geen woorden
  uit git of de bouw. De gebruiker en de AI lezen haar los van de context (`code`, test).
- **FR-006** Geen meegeleverd commando voert zelf een shell-opdracht uit (`code`, test).

### B. Klaarzetten

- **FR-007** Bij elke start schrijft het systeem de onderdelen naar `harness/<versie>/` in de map van de app
  (`BONZAIWORK_STATE_DIR`; in de desktop-app is dat standaard de map `bonzaiwork` in de gebruikersmap van de app, zonder desktop-app
  `~/.bonzaiwork`). Het schrijft alleen wat verschilt en herstelt zo een aangepast bestand (`S1`).
- **FR-008** Het systeem verwijdert de mappen van andere versies, zodat er altijd precies één versie is (`code`).
- **FR-009** My agent en de projecten krijgen geen kopie van een onderdeel (`S1`, `P1`).
- **FR-010** Het systeem geeft de engine de onderdelen en de eigen skills en commando's zo dat ze in elk project gelden, zonder
  bestand in de projectmap (`P1`).
- **FR-011** Het systeem kijkt bij de start, vóór en na een beurt en na elke wijziging via de app of er iets veranderde. Een wijziging in
  `SOUL.md` telt uiterlijk vanaf de volgende beurt. Ligt My agent buiten de thuismap, dan geldt dat ook voor een eigen skill of
  commando. Gaf het systeem de engine vóór een beurt iets nieuws, dan wacht het 500 ms, omdat de engine even nodig heeft om het te zien
  (`code`; gemeten in fase 0). Ligt My agent in de thuismap (de standaard), dan vindt de engine een gewijzigde eigen skill of commando
  zelf; het systeem bewaakt dat niet en wacht er niet op. Hoe snel dat gaat, is **[NIET GEMETEN]**.
- **FR-012** Ruimt het systeem op in de map met skills van de engine, dan haalt het alleen zijn eigen koppelingen weg. Iets anders
  blijft staan, met een waarschuwing in het log. In de mappen met commando's en agents verwijdert het elk `.md`-bestand dat het niet
  zelf aanlevert (`code`).

### C. Drie lagen en voorrang

- **FR-013** Bij dezelfde naam en soort wint het project, dan de gebruiker, dan BonzaiWork (`P1`, antwoord O1).
- **FR-081** **[VLAG UIT: `bonzaiworkRootChats`]** In een projectchat die in de root van My agent draait, laden de skills, commando's en
  agents uit `.opencode/` van de projectmap niet, want de engine laadt ze uit de map waarin de sessie draait. De eigen skills en
  commando's van My agent en de onderdelen van BonzaiWork werken er wel. Met de vlag uit starten nieuwe chats in de projectmap en geldt
  FR-013. Zie [project-chat-root](../project-chat-root/spec.md) (BG-2 en OV-9 daar) (`code`; BG-23).
- **FR-014** Eigen skills staan in `.opencode/skills/<naam>/SKILL.md` van My agent, eigen commando's in
  `.opencode/commands/<naam>.md`. Een map zonder `SKILL.md` telt niet (`P1`, antwoord O2 en O3).
- **FR-015** Eigen agents uit My agent geeft het systeem nooit door aan andere projecten (`code`).
- **FR-016** Een eigen commando met de naam van een meegeleverd commando geeft het systeem niet door, in welke hoofdletters ook en
  ook niet onder een tweede naam. Anders kon een nagemaakt `/delen` in elk project het echte vervangen (`G116`, `code`).
- **FR-017** Een eigen commando met een shell-aanroep, een verwijzing met `@`, `{file:…}` of `{env:…}`, of een kop die niet te lezen
  is, geeft het systeem niet door. Het is dezelfde toets als voor tekst van het team (`G116`, `code`).
- **FR-018** Ligt My agent in de thuismap, dan geeft het systeem eigen skills en commando's niet nog eens door, want de engine vindt
  ze zelf. De lijst noemt ze zoals ze zijn, en een meegeleverd onderdeel met dezelfde naam wijkt. FR-016 en FR-017 werken daar
  dus niet (`P20`, `C7`; BG-01).
- **FR-019** Een skill of commando van het team krijgt nooit een naam van een meegeleverd of eigen onderdeel. Zie
  [teamkennis](../teamkennis/spec.md) (FR-022 tot en met FR-024 daar) (`N`).

### D. Wat de onderdelen de AI laten doen

- **FR-020** De zeven commando's `capture`, `triage`, `retrieve`, `review`, `record-decision`, `express` en `session-close` sturen de
  AI naar `AGENTS.md` en `HARNESS/vault/<naam>.md` van My agent, ook in een sessie van een project. Geen commando zoekt zo'n
  indeling in de projectmap, want een project is een map in My agent. Een commando dat `_gedeeld/` noemt, noemt ook `/delen` (`P1`,
  `G62`, test).
- **FR-021** Past de werkwijze niet, dan zegt de AI dat en stopt hij (`code`, tekst van de commando's).
- **FR-022** Per commando geldt het gedrag van US-3, scenario 3 tot en met 9; elk scenario is één toets (`code`, tekst van de
  commando's).
- **FR-023** Weggooien, een besluit accepteren, en iets publiceren, versturen of uploaden gebeurt pas na een uitdrukkelijk ja van
  de gebruiker (`code`, tekst van de commando's).
- **FR-024** `/onthoud` legt vast wat buiten het project telt, volgens US-4, scenario 1 tot en met 3; elk scenario is één toets.
  Voorkeuren gaan alleen via een voorstel (`P1`; de kaart staat in [my-agent](../my-agent/spec.md)).
- **FR-025** `brein-mensen` werkt per passage, met de bron erbij, en legt geen gezondheids-, privé- of gevoelige gegevens vast
  (`code`, tekst van de skill).
- **FR-026** Wat de gebruiker achter `/naam` typt, komt op de plek van `$ARGUMENTS` in het commando (`code`).
- **FR-027** **[VLAG UIT: `bonzaiworkTeamKnowledge`]** `/delen` en `/share` bestaan alleen met de vlag aan. Met de vlag uit zijn hun
  bestanden weg en tonen de lijsten ook geen eigen commando met die naam. Wat het commando doet, staat in
  [teamkennis](../teamkennis/spec.md) (US-4) (`eerste-release-persoonlijk`; inhoud `P29`).

### E. De agent

- **FR-028** Er is één agent, voor elk project: `agent`, in de app "My agent". De app kiest hem in een sessie, op New session, op de
  projectpagina en op Voor jou, zodra de onderdelen aan staan en de engine hem kent (`V3-5`).
- **FR-029** Heeft `SOUL.md` van My agent tekst, dan is dat de opdracht van de agent. Anders geldt de meegeleverde tekst. Het karakter
  is van de gebruiker, de kop van BonzaiWork (`P1`). Het sjabloon van My agent levert een `SOUL.md` met tekst, dus in een gewone
  installatie geldt de meegeleverde tekst niet. `SOUL.md` staat ook in de algemene instructies van elke sessie (zie
  [my-agent](../my-agent/spec.md)), en staat in een sessie met deze agent dus twee keer in de context (`code`).
- **FR-030** De meegeleverde tekst laat de agent aan het begin `SOUL.md`, `USER.md` en `AGENTS.md` lezen, de werkwijzen van My agent
  volgen, nieuwe kennis vastleggen als `status: draft` met een bron, voorkeuren alleen voorstellen, niets verzinnen, en afsluiten
  met wat hij veranderde (`code`).

### F. Wat de AI mag

- **FR-031** De AI kan in elk project de bijlagen lezen van de skills van BonzaiWork en van eigen skills die in de configmap van de engine
  gekoppeld zijn (My agent buiten de thuismap), en `HARNESS/` en `_system/` van My agent. Zonder dat stopte een commando omdat het lezen
  geweigerd werd. Bewerken met het gewone schrijfhulpmiddel is daar dicht (`G122`, `code`). Voor eigen skills
  geldt dit niet met My agent in de thuismap, en ook niet met `BONZAIWORK_HARNESS=0`: BG-20.
- **FR-032** De AI kan niet schrijven in de map van de app, dus ook niet in de klaargezette onderdelen, en niet in de map van de
  engine waar ze gekoppeld staan (`R12`, zie [engine-en-toegang](../engine-en-toegang/spec.md)).
- **FR-033** De hulpmiddelen van My agent weigeren te schrijven in de mappen van de engine en in instructiebestanden: skills,
  commando's en instructies past de gebruiker zelf aan (`G116`). Voor het gewone schrijfhulpmiddel en de shell geldt dat niet
  (BG-02).

### G. De lijst van een project

- **FR-034** De instellingen van een project tonen in de groep "Agent" onder "Skills" één lijst van skills en commando's, op titel
  gesorteerd. Een rij toont de titel, wanneer hij geldt en hoe hij begint: "Your agent chooses" of "/naam" (`code`;
  het ene woord: `W19`, nu "Skills" volgens `V3-2`).
- **FR-035** De lijst heeft "New skill" met "Skill chosen by your agent" en "Skill you type with /name", en per rij "Edit", "Use
  everywhere" (alleen bij een skill, als My agent er is) en "Delete" (`code`).
- **FR-036** De lijst toont geen meegeleverde onderdelen (`code`).
- **FR-037** De server zoekt vanaf de projectmap omhoog tot een map met `.git` of de wortel, in `.opencode/skills` en
  `.claude/skills`, en noemt alles wat hij vindt van het project. Omdat projecten in My agent liggen, staan eigen skills dus ook in
  deze lijst, zonder herkomst (`code`; BG-04).
- **FR-038** In de groep "Agent" van de instellingen van My agent staat geen "Skills" (`A19`). De "Overview" van My agent toont de rij
  "Skills" wel (`code`; BG-21).
- **FR-039** Een lege lijst zegt "No skills in this project yet" (`code`).
- **FR-040** De uitklapper "Overview" van de instellingen toont het aantal regels instructies ("1 line", "3 lines") en het aantal
  skills en commando's samen ("1 skill", "3 skills"), "None" bij nul en "…" tijdens het laden, met een link naar de groep "Agent". De
  rijen van een groep staan er niet als die groep zelf open is (`code`).

### H. Skills voor alle projecten

- **FR-041** De pagina "My agent" toont onder "Skills" eerst de eigen skills en commando's, dan de onderdelen van BonzaiWork met hun
  versie, en daarbij de agent met "Always on". Ze houdt de volgorde van de server aan: eerst agents, dan commando's, dan skills, en
  daarbinnen op bestandsnaam (`P1`, antwoord O4 en O8; de volgorde: `code`).
- **FR-042** "For all projects" in de instellingen van de app toont dezelfde eigen en meegeleverde skills en commando's in één lijst,
  met de herkomst als chip en zonder de agent. Deze lijst en die van een project staan op titel, volgens de Nederlandse
  sorteervolgorde (`code`).
- **FR-043** Alleen eigen skills zijn te wijzigen en te verwijderen. Onderdelen van BonzaiWork en eigen commando's zijn alleen te
  lezen. Voor eigen commando's is geen reden vastgelegd (`code`).
- **FR-044** Zonder project staat "For all projects" op slot met "Skills for all projects appear once there is a project". Kan de
  gebruiker er niets wijzigen, dan staat er "You can edit per project; here you see what applies to all projects" **[OP SLOT]** (`V2-6`).
- **FR-045** Een leeg "For all projects" zegt "No skills for all projects yet"; een lege eigen lijst op "My agent" de zin van US-7,
  scenario 5 (`code`).
- **FR-046** **[DEMO]** In de demo kan de gebruiker bij "For all projects" ook een commando maken. In de echte app weigert de app dat
  met "This is not available in this version of Bonzai yet." en staat de keuze niet in het menu (`V2-6`).

### I. Een skill maken, wijzigen en verwijderen

- **FR-047** De naam volgt uit de titel: accenten weg, kleine letters, elk ander teken dan `a` tot en met `z` en cijfers een
  streepje, streepjes aan begin en eind weg, en daarna afgekapt op 63 tekens. Na het afkappen kan er weer een streepje aan het eind
  staan (RG-04). Het venster toont de naam tijdens het typen (`code`).
- **FR-048** De naam van een bestaande skill of commando ligt vast. Hernoemen kan niet (`code`, reden niet vastgelegd).
- **FR-049** Een skill opslaan vraagt een titel; een commando een titel en een instructie. Zonder zegt het venster "Give the skill a
  title." of "Write the skill instruction." (`code`)
- **FR-050** Begint de tekst van een skill niet met `#`, dan zet de app er `# <titel>` en een lege regel boven, zodat de titel leesbaar
  in het bestand staat (`code`).
- **FR-051** Bij het opslaan schrijft de server de kop van het bestand, met de naam en de beschrijving. In My agent schrijft hij die zo
  dat een dubbele punt of aanhalingsteken in de beschrijving geen kwaad kan, op één regel en hoogstens 1024 tekens; zonder
  beschrijving wordt dat de naam. In een project is de beschrijving voor een skill verplicht, 1 tot 1024 tekens (`code`).
- **FR-052** Mislukt het opslaan, dan blijft het venster open met de fout erin (`fouten-op-hun-plek`). Mislukt "Delete" of
  "Use everywhere", dan is het bevestigingsvenster al dicht en staat de fout boven de werkplek; de lijst blijft zoals hij was (`code`).
- **FR-053** Bestaat de naam al, dan vervangt de nieuwe skill of het nieuwe commando de oude zonder vraag. Andere bestanden in de map
  van een skill blijven staan (`code`; BG-08).
- **FR-054** Verwijderen vraagt altijd een bevestiging en haalt bij een skill de hele map weg (`code`).
- **FR-055** De server vraagt voor het wijzigen van eigen skills het token van de host, en weigert elke wijziging op een apparaat dat
  alleen mag lezen (`code`).
- **FR-056** Eigen skills en commando's blijven op het apparaat waar ze gemaakt zijn: niet in de geschiedenis van My agent en niet in
  een eigen opslag. Tussen apparaten gaan alleen notities heen en weer. De app meldt dit niet (`P21`; zie
  [my-agent-opslag](../my-agent-opslag/spec.md)).

### J. Overal gebruiken

- **FR-057** "Use everywhere" brengt een skill uit de eigen map van het project naar My agent. De gebruiker kiest of hij ook in het
  project blijft ("Keep here", de hoofdknop) of niet ("Remove here"), of "Cancel" (`P1`, antwoord O5).
- **FR-058** Alleen tekstbestanden gaan mee, ook scripts. Een bestand met een NUL-teken in de eerste 8 KiB telt niet als tekst
  (`P1`, antwoord O7).
- **FR-059** Een eigen skill met dezelfde naam wordt eerst helemaal weggehaald, zonder vraag (`code`; BG-08).
- **FR-060** "Remove here" haalt daarna de hele map uit het project, ook wat niet meeging (`code`; BG-08).

### K. Namen en herkomst

- **FR-061** De meegeleverde onderdelen hebben in de app een Engelse naam en uitleg (§3), overal dezelfde: in de lijsten en op de
  knoppen van de projectpagina. De app is Engels en de beschrijving in het bestand is voor de Nederlandstalige AI (`V3-2`, `B1.11`).
- **FR-062** Elke andere naam wordt leesbaar gemaakt: `klantmail-schrijven` heet "Klantmail schrijven", met zijn eigen beschrijving
  (`code`).
- **FR-063** `/delen` en `/share` staan in de lijsten als één rij, "/delen or /share". Alleen meegeleverde commando's worden zo
  samengevoegd. Beide namen blijven te typen (`A26`).
- **FR-064** De herkomst is een chip: "From you" of "From Bonzai <versie>". Het woord "harnas" komt niet in de app voor (`P3`; `P1`, antwoord O8).

### L. Instructies van een project

- **FR-065** De groep "Agent" van elk project, ook van My agent, heeft "Instructions": een tekstvak met de inhoud van `AGENTS.md` in de
  projectmap. De naam van het bestand staat er niet bij. In My agent is dit de `AGENTS.md` van My agent zelf: de router uit het
  sjabloon, die in elk project meetelt en die de commando's als eerste laten lezen (`code`; BG-22).
- **FR-066** De app slaat 800 ms na de laatste toets op, en meteen als de gebruiker de groep verlaat terwijl er nog een opslag wacht
  (`code`).
- **FR-067** De stand staat naast de titel: het aantal niet-lege regels, "Not saved yet", "Saving…" of "Saved just now"
  (`code`).
- **FR-068** Na het opslaan is er "Undo", één stap terug (US-5, scenario 2) (`code`).
- **FR-069** Onder het vak staan vier zinnen om toe te voegen: "Write formally", "Mention amounts including tax", "Answer briefly and
  clearly" en "Ask follow-up questions when something is unclear". Een zin die er al staat, is uitgeschakeld (`code`).
- **FR-070** De app overschrijft `AGENTS.md` altijd en kijkt niet of het intussen buiten de app veranderde (`code`; RG-15).
- **FR-071** De engine leest `AGENTS.md` van de map van de sessie. Valt die onder de thuismap, dan leest hij ook die van de mappen erboven,
  tot de thuismap. Zo gelden de instructies in elke sessie van het project, ook als My agent buiten de thuismap ligt. Gemeten op Linux
  met OpenCode v2.2.6 (`m2.agents.own`, `c4.agents.outside-home.own`; [metingen](../../to-do/delen-op-verzoek-metingen.md) §2.1 en
  §7.1); op macOS en Windows **[NIET GEMETEN]**. Voor sessies in de root van My agent **[VLAG UIT: `bonzaiworkRootChats`]** geeft de
  server ze zelf mee: [project-chat-root](../project-chat-root/spec.md).
- **FR-072** Bij een nieuw project kan de gebruiker de instructies meteen meegeven. Die komen alleen in `AGENTS.md` als dat bestand er
  nog niet is. Zie [projecten](../projecten/spec.md) (`code`).

### M. In een sessie

- **FR-073** Het menu met `/` toont wat de engine in dat project kent, uit alle lagen: hooguit 8 regels, gefilterd op de getypte naam.
  Heeft een skill dezelfde naam als een commando, dan staat alleen het commando er. Skills van de OpenWork-cloud (id begint met
  `openwork-cloud-`) staan er niet in. Zijn de skills niet te lezen, dan toont het menu alleen de commando's (`code`; zie
  [chat](../chat/spec.md)).
- **FR-074** De projectpagina toont hooguit drie commando's als knop: de eerste drie in de volgorde van de engine; skills tellen niet
  mee. `/delen` en `/share` tellen alleen mee als delen in dit project openstaat. De knop draagt de naam zoals de lijst die toont, met
  de uitleg als tooltip. Een klik zet `/<naam> ` in het invoerveld. Zonder commando's staan er geen knoppen (`code`; BG-09).

### N. Schakelaars

- **FR-075** `BONZAIWORK_HARNESS=0` zet de meegeleverde onderdelen uit. Alleen de waarde `0` doet dat. Eigen skills blijven werken,
  eigen commando's geeft de server dan niet door (`P1`; vervangt `BONZAIWORK_MANAGED_SKILLS=0`).
- **FR-076** Staan de onderdelen uit, dan verbergt de app wat ervan afhangt (US-12, scenario 2) (`code`).
- **FR-077** Er is geen schakelaar per skill: een skill is er of is er niet (`code`).

### O. Voor de bouwer

- **FR-078** `pnpm --filter @bonzaiwork/harness manifest` werkt de bundel en `harness.json` bij, en laat vingerafdrukken van oudere
  versies staan. `--check` wijzigt niets en faalt als er iets verouderd is (`code`).
- **FR-079** Een tweede naam staat niet als bestand in de bron. Staat hij er toch, of ontbreekt de bron ervan, dan stopt het commando
  met een fout (`code`).
- **FR-080** De server, het script en de demo maken de lijst van onderdelen met dezelfde regels, zodat ze niet uit elkaar lopen
  (`code`).

## 8. Niet-functionele eisen

| ID | Eis | Hoe het bewaakt wordt |
|---|---|---|
| **NFR-01** Veiligheid | Een eigen commando kan geen meegeleverd commando vervangen en geen shell starten, zolang My agent buiten de thuismap ligt | De test met de naam `M1`, als aanvaller geschreven. In de thuismap niet: BG-01 |
| **NFR-02** Eén bron | De app, de server en de demo gebruiken dezelfde bestanden en regels | `apps/bonzaiwork/src/backend/demo/harness.test.ts` en `packages/bonzaiwork-harness/test/harness.test.ts` |
| **NFR-03** Tijd | Instructies opslaan 800 ms na de laatste toets. Vóór een beurt hoogstens 500 ms extra, en alleen na een wijziging. Een route wacht hoogstens 30 s op een server die start | Waarden in de code (plan) |
| **NFR-04** Grenzen | Naam in de app 1 tot 63 tekens, op de server 1 tot 64. Beschrijving hoogstens 1024 tekens. Een verzoek voor een eigen skill hoogstens 65.536 tekens (geteld in tekens, niet in bytes). `AGENTS.md` hoogstens 5.000.000 bytes. Geen grens aan het aantal skills | Controle op de server |
| **NFR-05** Rechten op schijf | De klaargezette onderdelen zijn alleen voor de gebruiker zelf leesbaar (map 0700, bestand 0600) | Code; geen eigen test |
| **NFR-06** Platform | Skills zijn gekoppeld met een soort koppeling die op Windows geen extra rechten vraagt | Fase 0 mat op Linux. Op macOS en Windows **[NIET GEMETEN]** |
| **NFR-07** Toegankelijkheid | De stand van de instructies wordt voorgelezen als hij verandert. Fouten in een venster zijn een melding voor schermlezers. Elk menu van een rij noemt de skill | Code; geen test |
| **NFR-08** Taal | Alle teksten van de app staan in de copy-bestanden, in het Engels. De teksten van de onderdelen zijn Nederlands | `features/brain/model.test.ts` eist een Engelse uitleg voor elk meegeleverd onderdeel; de namen toetst hij steekproefsgewijs |
| **NFR-09** Upstream | Dit onderwerp vraagt geen wijziging in de code van OpenWork: eigen routes voor My agent in plaats van de lijst van OpenWork aanpassen | Harnasplan §1.3 en §1.4; zie [upstream-fork](../upstream-fork/spec.md) |

## 9. Kernbegrippen en toestanden

| Begrip | Wat het vasthoudt |
|---|---|
| Onderdeel | Soort (skill, commando, agent), naam, tekst, beschrijving, vingerafdruk per versie |
| Regel in de lijst voor alle projecten | Soort, naam, herkomst (BonzaiWork of eigen), versie (alleen bij BonzaiWork), beschrijving |
| Skill op schijf | Een map met `SKILL.md` (kop met `name` en `description`, dan de tekst) en eventueel andere bestanden |
| Commando op schijf | Een bestand `<naam>.md` met een beschrijving in de kop en de instructie als tekst |
| Instructies | De tekst van `AGENTS.md`, en in het scherm de tekst van vóór de laatste opslag |

**Waar een skill staat**

| Toestand | Geldt in | Volgende |
|---|---|---|
| Alleen in het project | Dat project, behalve in een chat in de root van My agent (FR-081) | "Keep here": ook in My agent. "Remove here": alleen in My agent. "Delete": weg |
| In het project en in My agent | Overal; in dat project wint de versie van het project | Elk van de twee is los te wijzigen en te verwijderen |
| Alleen in My agent | Overal | "Delete": weg. Terug naar een project kan niet met een knop |
| Van BonzaiWork | Overal | Wijzigt alleen met een nieuwe versie van de app |

**Wat de engine krijgt**

| Toestand | Wat er is |
|---|---|
| Onderdelen aan, geen My agent | De onderdelen, de agent met de meegeleverde tekst |
| Onderdelen aan, My agent buiten de thuismap | Onderdelen, eigen skills en gecontroleerde eigen commando's, de agent met `SOUL.md` |
| Onderdelen aan, My agent in de thuismap | Onderdelen zonder die met een eigen naamgenoot; de engine vindt de eigen skills en commando's zelf |
| Onderdelen uit | Alleen eigen skills. In de thuismap vindt de engine ook eigen commando's nog zelf |
| Teamkennis uit (standaard) | Als hierboven, zonder `delen` en `share` |

**De instructies in het scherm**

| Toestand | In beeld | Volgende |
|---|---|---|
| Rust | Aantal regels, of niets | Typen: niet opgeslagen |
| Niet opgeslagen | "Not saved yet" | Na 800 ms: opslaan |
| Opslaan | "Saving…" | Gelukt: opgeslagen. Mislukt: niet opgeslagen, met een fout |
| Opgeslagen | "Saved just now · Undo" | Typen, of "Undo": opslaan |

## 10. Succescriteria

Voor deze specificatie zijn op 25 december 2026 alleen de tests van `packages/bonzaiwork-harness` gedraaid (20 geslaagd) en de
controle met `--check` (actueel). De andere tests zijn gelezen.

| ID | Criterium | Hoe gemeten | Stand op de peildatum |
|---|---|---|---|
| **SC-01** | De commando's, de skill en de agent zijn in elk project bekend bij de engine | De end-to-endtest `brains.e2e.ts`, stap 6b | De controle bestaat; niet opnieuw gedraaid |
| **SC-02** | Bij dezelfde naam wint project, dan eigen, dan BonzaiWork | Fase 0 (`E3`; herhaalbaar als `skills.clash` in `engine-probe.mjs`) en `harness.test.ts` | Project boven config-map gemeten voor een skill; voor de rest is de test aanwezig |
| **SC-03** | Een eigen commando kan een meegeleverd commando niet vervangen | De test met de naam `M1` en probe `C7` | Buiten de thuismap getest. In de thuismap niet gehaald (BG-01) |
| **SC-04** | Na een update gelden overal de nieuwe teksten, zonder handeling | `harness.test.ts` (oude versie opgeruimd) | Test aanwezig. In een verpakte app **[NIET GEMETEN]** |
| **SC-05** | De AI volgt de werkwijze van My agent vanuit een project, van begin tot eind | Gebruik met het model van het product | **[NIET GEMETEN]** |
| **SC-06** | Een skill maken, wijzigen en verwijderen geeft wat de gebruiker verwacht | Gebruik; er is geen test van de schermen | Niet gehaald: wijzigen stapelt koppen (BG-05) en verwijderen kan te ver gaan (BG-04) |
| **SC-07** | Instructies gelden in elke sessie van het project | `m2.agents.own` en `c4.agents.outside-home.own` in `context-layer-probe.mjs` | Gemeten op de engine (Linux); in de app niet |
| **SC-08** | De onderdelen werken op macOS en Windows | Metingen per platform | **[NIET GEMETEN]** |

## 11. Randgevallen

| ID | Situatie | Wat er gebeurt |
|---|---|---|
| **RG-01** | Een eigen skill heet als een meegeleverde (`brein-mensen`) | De eigen wint in elk project; de meegeleverde verdwijnt uit de lijst. De app waarschuwt niet |
| **RG-02** | Een eigen skill (geen commando) heet als een meegeleverd commando, bijvoorbeeld `review` | Niet geweigerd (`G116`). Het menu met `/` toont dan alleen het commando |
| **RG-03** | Een skill van een project of van de gebruiker heet als een onderdeel van BonzaiWork | In de instellingen krijgt hij toch de naam en uitleg van BonzaiWork, want die tabel kijkt alleen naar de naam. Op "My agent" toont een eigen skill wel zijn eigen beschrijving |
| **RG-04** | De titel levert een naam van 63 tekens op die op een streepje eindigt | De app keurt hem goed; in een project weigert de server een skill met "Use lowercase letters, numbers and hyphens in the name." Een commando neemt hij wel aan |
| **RG-05** | Een skill in een project heeft geen beschrijving, of een andere `name` in de kop dan zijn map | Hij staat niet in de lijst van het project, zonder melding |
| **RG-06** | "Edit" op een projectskill met een kop die niet te lezen is | "Steps" begint met "ERROR: This skill has invalid YAML frontmatter and may not load correctly.", met daaronder het hele bestand. Ook "When does your agent use this?" bevat een foutzin, die begint met "ERROR: Invalid skill frontmatter:". Wie opslaat, bewaart beide als inhoud (afgeleid) |
| **RG-07** | "Edit" en meteen "Save" voordat de inhoud geladen is, of als het laden mislukte | "Steps" is leeg en "Save" werkt: de inhoud wordt vervangen door alleen de titel. Dit gebeurt altijd bij een eigen skill zonder `description`, of met een naam die OpenWork afwijst (een streepje aan het eind of twee achter elkaar): My agent toont hem, maar de leesroute van OpenWork geeft 404. Wie dan "Steps" invult en opslaat, overschrijft de oude tekst (afgeleid) |
| **RG-08** | "Edit" op een skill die niet in `.opencode/skills/<naam>/` van de projectmap staat: uit een hogere map, uit `.claude/skills` of genest (`skills/<map>/<naam>/`) | Er ontstaat een kopie in `.opencode/skills/<naam>/` van het project; het origineel verandert niet (afgeleid) |
| **RG-09** | "Use everywhere" op zo'n skill (uit een hogere map, uit `.claude/skills` of genest) | "This skill no longer exists.", want overnemen kijkt alleen in `.opencode/skills/<naam>/` van de projectmap (afgeleid) |
| **RG-10** | De lijst met skills laadt niet | De app toont de lege tekst, geen fout (afgeleid) |
| **RG-11** | My agent is nog niet klaar en de gebruiker slaat een skill voor alle projecten op | "Your agent is not ready yet. Refresh the page and try again." Dit kan alleen als My agent verdwijnt tussen tonen en opslaan; anders zijn de knoppen er niet (afgeleid) |
| **RG-12** | De beschrijving van een oude eigen skill bevat een dubbele punt zonder aanhalingstekens | De lijst toont haar toch: het systeem leest dan de regel zelf (`code`) |
| **RG-13** | De instructies laden niet | Het vak is leeg en te bewerken, zonder melding. Typen vervangt het hele bestand (afgeleid) |
| **RG-14** | Opslaan van de instructies mislukt | Bij verlaten met een wachtende opslag ziet de gebruiker de fout niet. Mislukte de opslag al eerder en gaat hij dan weg zonder te typen, dan probeert de app het niet meer en is de tekst weg. Mislukt "Undo", dan verschijnt de fout én "Restored". Typt de gebruiker door terwijl een opslag loopt, dan staat er daarna kort "Saved just now", terwijl de nieuwste tekst nog wacht (afgeleid) |
| **RG-15** | `AGENTS.md` verandert buiten de app terwijl het scherm open staat | Wie het laatst opslaat, wint. Er komt geen waarschuwing |
| **RG-16** | Een apparaat dat alleen mag lezen | In de instellingen blijven de velden en knoppen van "Instructions" en "Skills" aan; de server weigert |
| **RG-17** | Een eigen skill met een bestand dieper dan drie mappen onder zijn map | Een wijziging daarin merkt het systeem niet op |
| **RG-18** | Een skill in My agent met een naam die de engine niet krijgt, bijvoorbeeld met een spatie | Hij staat in de lijst, maar buiten de thuismap geeft het systeem hem niet door, zonder melding |
| **RG-19** | Een skill die al uit My agent zelf komt, overnemen met een rechtstreeks verzoek aan de server | Bron en doel zijn dezelfde map en de skill gaat verloren. De app biedt dit niet aan (`A19`) (afgeleid) |
| **RG-20** | De onderdelen staan uit en de lijst "For all projects" valt terug op de lijst van OpenWork | De globale commando's ontbreken zonder melding, omdat die lijst het token van de host vraagt (afgeleid) |
| **RG-21** | Zoeken in het menu met `/` op de Engelse naam ("remember") | Vindt `onthoud` niet: het menu zoekt op de naam van het commando |
| **RG-22** | Teamkennis aan **[VLAG UIT]**, menu met `/` | `/delen` en `/share` staan er als twee regels; alleen de lijsten voegen ze samen (`ui-v3.md` noemt dit open) |
| **RG-23** | Oude adressen van de instellingen (`instructions`, `skills`, `commands`) | Openen de groep "Agent" |
| **RG-24** | Teamkennis uit, en de gebruiker heeft een eigen skill (geen commando) die `delen` of `share` heet | De app verbergt hem in haar lijsten en weigert opslaan onder die naam, want ze kijkt alleen naar de naam. De server geeft hem wel aan de engine (afgeleid) |
| **RG-25** | Een commando van een project wijzigen in de app | De kop wordt opnieuw geschreven met alleen de naam, de beschrijving en `subtask: false`. Stonden er `agent`, `model` of `subtask: true` in, dan zijn die weg, zonder melding (afgeleid) |
| **RG-26** | Een bestaand commando heeft een naam die OpenWork toestaat maar de app niet (hoofdletters of `_`), of een bestaande skill een naam van 64 tekens | Hij staat in de lijst, maar opslaan lukt niet. Het venster zegt "Give the skill a title.", terwijl de titel gevuld is en vaststaat. Alleen het bestand zelf wijzigen helpt (afgeleid) |
| **RG-27** | De `name` in de kop van een projectcommando wijkt af van zijn bestandsnaam | De lijst toont de naam uit de kop. Na "Delete" zegt de app "Skill deleted" en blijft het commando staan. "Edit" maakt een tweede bestand met de naam uit de kop (afgeleid) |

## 12. Bekende grenzen

| ID | Grens | Gevolg | Stand |
|---|---|---|---|
| **BG-01** | Ligt My agent in de thuismap (de standaardplek), dan wint een eigen commando van een meegeleverd commando met dezelfde naam, en geldt de toets op shell-aanroepen niet | Een nagemaakt `/delen` kan het echte vervangen. De lijst toont het wel als eigen | Gemeten (C7); gelaten voor de MVP op 17 december 2026 (`G116`) |
| **BG-02** | De AI kan met het gewone schrijfhulpmiddel en de shell in `.opencode/` en in `AGENTS.md` van een project schrijven. Een plug-in of agent die daar in My agent komt te staan, vindt de engine in de thuismap ook zelf | De AI kan zonder kaart een skill of blijvende instructie maken | Gelaten (`G56`, `G116`): afsluiten sluit ook het maken van skills in een sessie af |
| **BG-03** | Een geweigerd eigen commando verdwijnt zonder melding uit de lijst | De gebruiker weet niet waarom het niet werkt | Gezien (`G116`) en gelaten |
| **BG-04** | De lijst van een project bevat skills uit hogere mappen, en "Delete" wist ze daar. Dat geldt voor My agent en, zonder `.git` ertussen, ook voor `~/.claude/skills` in de thuismap | De app zegt "The skill disappears from this project.", maar hij verdwijnt uit elk project en mogelijk uit een ander programma | Fout in de code, nagedaan met de serverfuncties op een tijdelijke map, niet in de draaiende app. **[OPEN]** OV-01 |
| **BG-05** | Een bestaande skill wijzigen stapelt koppen: "Steps" toont het hele bestand met kop, de app zet er een titel boven en de server schrijft een nieuwe kop | Na twee keer opslaan staan er drie koppen en drie titels in `SKILL.md` | Fout in de code; voor een project nagedaan met de serverfuncties, voor My agent afgeleid. **[OPEN]** OV-02 |
| **BG-06** | "When does your agent use this?" is in een project verplicht, maar het venster zegt dat niet | Een algemene fout met "error 422" | Fout in de app. **[OPEN]** OV-03 |
| **BG-07** | Twee teksten bij het verwijderen kloppen niet. Voor alle projecten staat er "disappears from this project". Op "My agent" staat er "Your agent keeps its history", terwijl eigen skills niet in de geschiedenis staan | De gebruiker denkt dat hij een skill kan terughalen. Weg is weg | De teksten zijn blijven staan na `P21`. **[OPEN]** OV-04 |
| **BG-08** | Opslaan onder een bestaande naam en "Use everywhere" vervangen zonder vraag. "Remove here" wist ook de bestanden die niet meegingen | Verlies van een skill of een bijlage, zonder herstel | **[OPEN]** OV-05 |
| **BG-09** | Een knop op de projectpagina, en `/naam tekst` die de gebruiker zelf typt, gaan als gewone tekst naar de engine en niet als commando | Of de engine er toch een commando van maakt, is niet vastgesteld | **[OPEN]** OV-06 |
| **BG-10** | De werkwijzen in `HARNESS/vault/` en `_system/Registry.md` zijn voor de AI te wijzigen zonder kaart, en de commando's volgen ze | Tekst die de AI leest (een notitie, een mail) kan een blijvende instructie neerzetten | Bekende grens voor de MVP, 17 december 2026 (`G117`); een voorstel met kaart is gepland |
| **BG-11** | De werkwijzen in My agent komen uit het sjabloon en veranderen niet mee met de app | Een nieuw commando kan een oude werkwijze volgen | Gelaten; zie [my-agent](../my-agent/spec.md) |
| **BG-12** | Eigen skills en commando's gaan niet mee naar een ander apparaat, en de app zegt dat niet | De gebruiker mist ze op een tweede apparaat | Besloten (`P21`) |
| **BG-13** | Niets in de app herkent een oude kopie van een onderdeel of biedt een nieuwere aan | De vingerafdrukken hebben nu geen gebruiker buiten de tests | Na de livegang (`G105`) |
| **BG-14** | De tests van de onderdelen draaien niet in de pipeline van BonzaiWork, en een wijziging zonder nieuwe versie geeft geen waarschuwing | Een verouderde bundel of een vergeten versie valt alleen lokaal op | Zie [ontwikkelproces](../ontwikkelproces/spec.md). **[OPEN]** OV-10 |
| **BG-15** | De kop van `brein-mensen` en van `session-close` heeft een dubbele punt in de beschrijving zonder aanhalingstekens. Strikte YAML weigert dat | De engine kent beide onder hun naam, maar of hij de beschrijving van `brein-mensen` goed leest, waarop de AI kiest, is niet getest | **[NIET GEMETEN]** OV-08 |
| **BG-16** | `/retrieve` noemt `/delen`, ook met teamkennis uit | De AI kan verwijzen naar een commando dat er niet is | Gezien bij het lezen |
| **BG-17** | Een sessie die BonzaiWork zelf start (vanuit het opdrachtenpalet, een opname, Taken, My agent, of opnieuw versturen op Voor jou) noemt geen agent | Of ze toch My agent krijgt, hangt af van de standaard van de engine | **[NIET GEMETEN]** OV-09 |
| **BG-18** | Andere bestanden in de map van een skill zijn in de app niet te zien of te wijzigen | Dat gaat alleen via de map zelf | Gelaten |
| **BG-19** | De demo wijkt af: "Use everywhere" maakt een lege plaatsvervanger en laat de skill altijd in het project, "Edit" op een eigen skill toont geen stappen, een nieuw commando voor alle projecten staat niet in de lijst, en in het menu met `/` ontbreken `brein-mensen` en de eigen skills van My agent | Schermafbeeldingen uit de demo tonen niet het echte gedrag **[DEMO]** | Zie [frontend-contract-en-demo](../frontend-contract-en-demo/spec.md) |
| **BG-20** | Ligt My agent in de thuismap (de standaard), dan vindt de engine een eigen skill op `<My agent>/.opencode/skills/`. Die map valt in een project onder het leesverbod op My agent en gaat niet weer open. Met `BONZAIWORK_HARNESS=0` ontbreekt de opening ook als My agent buiten de thuismap ligt | De skill laadt, maar de AI kan in een project zijn bijlagen en scripts niet lezen. In een sessie van My agent zelf wel | Afgeleid uit de code; **[NIET GEMETEN]**. **[OPEN]** OV-17 |
| **BG-21** | De "Overview" in de instellingen van My agent toont de rij "Skills" met een aantal en een link naar de groep "Agent", waar voor My agent geen onderdeel "Skills" staat | De link leidt naar een groep zonder skills | Fout in de app (afgeleid) |
| **BG-22** | "Instructions" in de instellingen van My agent wijzigt de `AGENTS.md` in de wortel van My agent: de router van het sjabloon | Leegmaken of overschrijven raakt elk project en haalt de router onder de commando's weg. De app waarschuwt niet, en haar tekst spreekt over "this project" | **[OPEN]** OV-18 |
| **BG-23** | **[VLAG UIT: `bonzaiworkRootChats`]** In een projectchat in de root van My agent haalt de app het menu met `/` op met de projectmap, terwijl de engine de sessie in de root draait (FR-081) | Het menu kan een skill of commando van het project aanbieden dat in die chat niet laadt, en iets wat alleen de root kent kan ontbreken. Wat er gebeurt als de gebruiker zo'n regel kiest, is niet vastgesteld | Afgeleid uit de code, **[NIET GEMETEN]**. Aanvaard voor de alpha; of dat zo blijft is **[OPEN]**: [project-chat-root](../project-chat-root/spec.md) (OV-2 en OV-9 daar) |

## 13. Waar de bronnen elkaar tegenspreken, en wat deze specificatie aanhoudt

| # | Wat de bronnen zeggen | Deze specificatie houdt aan |
|---|---|---|
| K1 | README (P1), het harnasplan en de README van het pakket noemen versie 1.1.0; `begrippen/werkwijze.md` in de kennisbank noemt 1.2.0 | 1.1.1, uit `harness.json` |
| K2 | `skills-uit-de-app`: `BONZAIWORK_MANAGED_SKILLS=0` zet de oude opzet terug | Die schakelaar bestaat niet meer; het is `BONZAIWORK_HARNESS=0` (P1) |
| K3 | `release-notes.md`: `BONZAIWORK_HARNESS=0` geeft de oude opzet van skills en My agent terug, zonder eigen skills in elk project | Alleen de onderdelen gaan uit. Het sjabloon blijft, en eigen skills blijven tellen (FR-075) |
| K4 | README (P1, antwoord O7), het harnasplan en `release-notes.md`: eigen skills gaan mee in de geschiedenis en naar een tweede laptop | Nee, sinds P21 (FR-056) |
| K5 | `bonzaiwork-onderdelen` en `release-notes.md`: een commando volgt de werkwijze van het brein waarin de sessie loopt | Altijd die van My agent (FR-020). Alleen `/delen` leest ook die van het team |
| K6 | `begrippen/werkwijze.md`: de app heeft geen eigen tabel met beschrijvingen en toont Nederlandse namen | De app heeft een tabel met Engelse namen en uitleg (V3-2, FR-061) |
| K7 | P1, P3, `release-notes.md` en het contract: "Agent" staat in de agent-kiezer en is standaard in My agent | Er is geen kiezer; elke sessie gebruikt My agent (V3-5, FR-028) |
| K8 | Contract §7.5, P1 en P3 noemen "Werkwijzen en skills", "Van BonzaiWork" en "Overal gebruiken" | "Skills", "From Bonzai" en "Use everywhere" (V3-2) |
| K9 | P1 (O6): de AI maakt of wijzigt geen eigen skill | Een afspraak. Alleen de hulpmiddelen van My agent dwingen haar af (FR-033, BG-02) |
| K10 | Voorrang "project, eigen, BonzaiWork" (P1) tegenover "een eigen commando neemt geen meegeleverde naam over" (G116) | G116 is de uitzondering voor commando's, buiten de thuismap (FR-016 en FR-018) |
| K11 | `skills-in-drie-lagen.md` beschrijft de derde laag als plan | Gebouwd op 8 december 2026; het document beschrijft de stand ervoor |
| K12 | Het harnasplan beschrijft een kaart voor verouderde kopieën, een repository met skills van het team en een overstap | Niet gebouwd (§4). Het script kan nog een manifest maken voor een repository van een team; niets leest dat |
| K13 | Een opmerking in de code: de bestandsnaam van de instructies staat onder "Technical" | Daar staat alleen de projectmap. `AGENTS.md` staat nergens in de app |
| K14 | Contract §5.5: nog na te gaan of de engine `AGENTS.md` in de projectmap laadt. Een opmerking in de server zegt van wel | Gemeten: ja (metingen §2.1 en §7.1, FR-071); het contract loopt achter |
| K15 | De app kent nog meldingen voor een eigen skill die niet meegaat naar andere apparaten (`A30`) | De server geeft die redenen niet meer; de meldingen komen nooit in beeld. Niet overnemen |
| K16 | `brein-mensen` schrijft een profiel met `status: draft` en `lang: nl`; het sjabloon `_system/templates/Person.md` in My agent heeft `active` en `en` | De skill zegt letterlijk wat de AI schrijft. Welke van de twee de AI volgt, is niet gemeten |
| K17 | Het sjabloon van My agent vraagt om een controlescript te draaien; de regels van de app verbieden dat | De regels van de app gaan voor (`G119`); zie [my-agent](../my-agent/spec.md) |
| K18 | De werkwijzen `capture` en `session-close` uit het sjabloon sturen taken naar een taakmanager via een CLI, en `session-close` vraagt ook om een lock, tijdregistratie via een CLI en een regel operationeel geheugen. De commando's, die zeggen de werkwijze letterlijk te volgen, vragen een afvinkregel in `taken.md` | Het commando: `taken.md`. De vaste regels van de app vragen ook een afvinkregel (zie [my-agent](../my-agent/spec.md)). Welke van de twee de AI volgt, is niet gemeten |

## 14. Open vragen

- **OV-01** **[OPEN]** Moet een skill uit een hogere map in de lijst van een project staan? Zo ja, dan met "From you" en alleen om te
  lezen. Verwijderen in een project mag in elk geval niets buiten dat project wissen (BG-04).
- **OV-02** **[OPEN]** Wat toont "Steps" bij het wijzigen: alleen de tekst zonder kop? Nu groeit het bestand bij elke opslag (BG-05).
- **OV-03** **[OPEN]** Is "When does your agent use this?" verplicht, ook voor alle projecten? De AI kiest een skill op die zin (BG-06).
- **OV-04** **[OPEN]** Welke tekst hoort bij het verwijderen van een skill voor alle projecten, en moet zo'n skill terug te halen zijn (BG-07)?
- **OV-05** **[OPEN]** Vraagt de app een bevestiging voordat ze een skill met dezelfde naam vervangt, en zegt ze welke bestanden niet
  meegaan (BG-08)?
- **OV-06** **[OPEN]** Moeten de knoppen op de projectpagina en een getypt `/naam tekst` een echt commando versturen (BG-09)?
- **OV-07** Vervallen: gemeten, het antwoord is ja (FR-071). Het nummer wordt niet opnieuw gebruikt.
- **OV-08** Leest de engine de beschrijving van `brein-mensen` goed (BG-15)? Te meten; aanhalingstekens in de kop lossen het op.
- **OV-09** Welke agent krijgt een sessie die BonzaiWork zelf start (BG-17)? Te meten.
- **OV-10** **[OPEN]** Horen de tests van de onderdelen in de pipeline (BG-14)?
- **OV-11** **[OPEN]** Blijven de vingerafdrukken en het herkennen van kopieën, of vervallen ze? Er zijn geen kopieën meer, en niets
  gebruikt ze (BG-13, `G105`).
- **OV-12** **[OPEN]** Mag de AI eigen skills en werkwijzen maken zonder kaart (BG-02, BG-10)? Dezelfde vraag staat in
  [teamkennis](../teamkennis/spec.md) als `OV-11`.
- **OV-13** **[OPEN]** Welke werkwijzen gelden voor de andere commando's in een project met teamkennis: die van My agent of die van het
  team? Zie [teamkennis](../teamkennis/spec.md), `OV-15`. Nu die van My agent.
- **OV-14** **[OPEN]** Moet de app eigen commando's voor alle projecten kunnen maken, wijzigen en verwijderen? Nu toont ze ze alleen (FR-043).
- **OV-15** **[OPEN]** Wat toont de app als skills of instructies niet laden (RG-07, RG-10, RG-13)?
- **OV-16** **[OPEN]** Moet de meegeleverde tekst van de agent blijven, nu `SOUL.md` uit het sjabloon haar altijd vervangt (FR-029)?
- **OV-17** **[OPEN]** Openen we `<My agent>/.opencode/skills/` voor lezen in elk project, zodat eigen skills hun bijlagen kunnen
  gebruiken (BG-20)? Eerst te meten: een eigen skill met een bijlage, My agent in de thuismap, gelezen vanuit een project.
- **OV-18** **[OPEN]** Tonen we "Instructions" in de instellingen van My agent, en met welke tekst (BG-22)?

## Bijlage A. Herkomst: besluiten per eis

| Besluit | Id | Eisen |
|---|---|---|
| [`breinen/skills-uit-de-app`](../../kennisbank/knowledge/besluiten/breinen/skills-uit-de-app.md) | S1 | D-1, FR-004, FR-007, FR-009; K2 |
| [`breinen/bonzaiwork-onderdelen`](../../kennisbank/knowledge/besluiten/breinen/bonzaiwork-onderdelen.md) | P1 | D-1 tot en met D-3, FR-001, FR-002, FR-009, FR-010, FR-013, FR-014, FR-020, FR-024, FR-029, FR-041, FR-057, FR-058, FR-064, FR-075; K5, K9 |
| README, "Genomen beslissingen" | P3 | FR-064; K8 |
| [`breinen/alleen-tekst-uit-de-gedeelde-laag`](../../kennisbank/knowledge/besluiten/breinen/alleen-tekst-uit-de-gedeelde-laag.md) | N, P21 | FR-019, FR-056; K4 |
| [`breinen/niet-gekozen-bestaat-niet`](../../kennisbank/knowledge/besluiten/breinen/niet-gekozen-bestaat-niet.md) | P29 | FR-027 (inhoud in teamkennis) |
| [`breinen/werkwijzen-via-tekst-van-de-ai`](../../kennisbank/knowledge/besluiten/breinen/werkwijzen-via-tekst-van-de-ai.md) | G117 (voorlopig) | BG-10, OV-12 |
| [`breinen/voorkeuren-via-kaart`](../../kennisbank/knowledge/besluiten/breinen/voorkeuren-via-kaart.md) | – | FR-024 |
| [`functies/een-agent`](../../kennisbank/knowledge/besluiten/functies/een-agent.md) | V3-5 | FR-028; K7 |
| [`functies/app-in-het-engels`](../../kennisbank/knowledge/besluiten/functies/app-in-het-engels.md) | V3-2 | FR-061, NFR-08; K6, K8 |
| [`functies/fouten-op-hun-plek`](../../kennisbank/knowledge/besluiten/functies/fouten-op-hun-plek.md) | – | FR-052 |
| [`platform/live-doet-niet-alsof`](../../kennisbank/knowledge/besluiten/platform/live-doet-niet-alsof.md) | V2-6 | FR-044, FR-046 |
| [`platform/eerste-release-persoonlijk`](../../kennisbank/knowledge/besluiten/platform/eerste-release-persoonlijk.md) | – | FR-027 |
| Afwijkingen van delen op verzoek | P20, P37, G56, G62, G105, G116, G119, G122 | FR-016 tot en met FR-018, FR-020, FR-031, FR-033; BG-01 tot en met BG-03, BG-13; K10, K17. FR-016 en FR-017 steunen op G116 en op de code |
| Werklijst van fase 7 | A19, A26, B1.11, W19 | FR-038, FR-061, FR-063; W19 alleen voor het ene woord in FR-034 |
| Contract van fase 5 van delen op verzoek | R12 | FR-032 |
| [Metingen van delen op verzoek](../../to-do/delen-op-verzoek-metingen.md) | `m2.agents.own`, `c4.agents.outside-home.own` | FR-071, SC-07; K14 |
| Specificatie [project-chat-root](../project-chat-root/spec.md) | OV-2 en OV-9 daar | FR-081, BG-23 |
| Harnasplan | H1, H3, H6 | FR-003, NFR-09, §4 |
| Alleen de code | – | de overige eisen |

**Vervangen, alleen als achtergrond:** het antwoord O7 bij P1 (eigen skills in de geschiedenis) door P21; de inhoudscontrole van P19
door P21; [`functies/een-begrip-agent`](../../kennisbank/knowledge/besluiten/functies/een-begrip-agent.md) door V3-5; H2, H4 en H5 van
het harnasplan door latere besluiten over [dromen](../dromen/spec.md) en [my-agent](../my-agent/spec.md).
