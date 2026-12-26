# My agent, het persoonlijke brein: specificatie

Wat My agent is, wat de AI er in elke sessie uit meekrijgt, en hoe de gebruiker de baas blijft over wat daarin verandert.
Hoe het gebouwd is, staat in [plan.md](plan.md).

| | |
|---|---|
| **Status** | Gebouwd en werkend in de echte app: ontstaan, sjabloon, instructies in elke sessie, hulpmiddelen, voorstelkaarten, de pagina en het project. De delen die een eigen plek online vragen, staan achter een vlag die uit staat |
| **Peildatum** | 25 december 2026. De code is gelezen op commit `986ab2457` van `nightly`. Er is geen app gestart |
| **Bronnen** | [README, "Genomen beslissingen"](../../README.md) (S1, S3, S4, P1, P3, A1, V3), [`to-do/delen-op-verzoek.md`](../../to-do/delen-op-verzoek.md) §3a en §9, [de afwijkingen](../../to-do/delen-op-verzoek-afwijkingen.md) (B- en G-nummers), [`ui-v3.md`](../../ui-v3.md), [`frontend-contract.md`](../../frontend-contract.md) §7.5; als geschiedenis: [`persoonlijk-brein-herzien-onderzoek.md`](../../persoonlijk-brein-herzien-onderzoek.md) en [`brein-harnas-plan.md`](../../brein-harnas-plan.md) |
| **Besluiten** | [`kennisbank/knowledge/besluiten/breinen/`](../../kennisbank/knowledge/besluiten/breinen/) en [`functies/`](../../kennisbank/knowledge/besluiten/functies/) (bijlage A) |
| **Grenst aan** | [my-agent-opslag](../my-agent-opslag/spec.md): geschiedenis, vastleggen, terugzetten, eigen opslag online. [projecten](../projecten/spec.md): projecten als mappen in My agent. [werkwijzen-en-skills](../werkwijzen-en-skills/spec.md): commando's, skills en welk commando welke werkwijze uit `HARNESS/vault/` volgt. [dromen](../dromen/spec.md): de nachtelijke ronde die voorstellen doet. [teamkennis](../teamkennis/spec.md): kennis van het team. [engine-en-toegang](../engine-en-toegang/spec.md): alle regels voor wat de AI mag. [onboarding](../onboarding/spec.md): het scherm van de eerste start. [voor-jou](../voor-jou/spec.md): volgorde en plaats van kaarten. [chat](../chat/spec.md): het sessiescherm waarin de kaarten boven de composer staan. [project-chat-root](../project-chat-root/spec.md): projectsessies die in de map van My agent draaien **[VLAG UIT: `bonzaiworkRootChats`]** |
| **Beslist door** | de eigenaar van BonzaiWork |

## Hoe je dit leest

- Dit document zegt wat er **is**, niet wat er moet komen. Waar een document en de code verschillen, volgt het de code en
  staat het verschil in §13. Wat fout of zwak is, staat in §12; wat nog beslist moet worden, in §14.
- Teksten van de app staan in het Engels tussen aanhalingstekens, letterlijk. De AI spreekt Nederlands; wat de AI leest of als
  antwoord van een hulpmiddel krijgt, staat dus in het Nederlands. Namen van bestanden, mappen, hulpmiddelen en schakelaars
  staan in codeopmaak.
- Nummers: `US` gebruikersverhaal, `FR` functionele eis, `NFR` niet-functionele eis, `SC` succescriterium, `RG` randgeval,
  `BG` bekende grens, `OV` open vraag, `K` tegenspraak tussen bronnen.
- Tussen haakjes staat waar een eis vandaan komt: een besluit (`S3`, `V1`), een punt uit de afwijkingen (`G122`, `B14`), of
  `code` als alleen de code het zegt. "Reden niet vastgelegd" betekent dat er geen reden gevonden is. Een code met een
  documentnaam hoort bij dat document, niet bij de nummering van deze specificatie. Welk document bij welke code hoort, staat in
  bijlage A.
- Merktekens: **[VLAG UIT]** gebouwd, maar achter `bonzaiworkPersonalRemote`, tenzij er een andere schakelaar bij staat.
  **[OP SLOT]** zichtbaar, maar niet te gebruiken. **[DEMO]** alleen in de demo. **[OPEN]** nog te
  beslissen, zoals alles in §14. **[NIET GEMETEN]** niet nagegaan in een draaiende app of op dat systeem. Zonder merkteken: gebouwd en werkend in de echte app.
- U+1F4C5 is het kalenderteken en U+23F3 het zandloperteken; in de tekst voor de AI staan de tekens zelf.

## 1. In het kort

My agent is de eigen map van de gebruiker, en tegelijk de enige agent van de app. Het is een gewone map met notities in
Markdown, standaard `~/BonzaiWork/Mijn agent`. Alle projecten staan erin, onder `10 Projects/`.

- **Hij is er altijd.** De map ontstaat bij de eerste start, vóór het eerste project, en is niet los te koppelen. Gooit de
  gebruiker hem buiten de app weg, dan begint hij bij de volgende start opnieuw.
- **Hij begint met een sjabloon.** Dat geeft een indeling (`00 Inbox` tot en met `31 People`), een router (`AGENTS.md`), een
  bestand over de agent (`SOUL.md`), een bestand over de gebruiker (`USER.md`), en werkwijzen in `HARNESS/`.
- **Vier bestanden gaan in elke sessie mee**, in elk project: `AGENTS.md`, `_meta/voorkeuren.md`, `SOUL.md` en `USER.md`. Ervoor
  staan vaste regels van de app. `SOUL.md` is ook de opdracht van de agent zelf.
- **De AI kan er vanuit elk project bij** met eigen hulpmiddelen: lezen, zoeken, een nieuwe notitie schrijven, een passage
  bewerken. Alleen Markdown, en nooit over een wijziging van de gebruiker heen.
- **Die vier bestanden verandert de AI niet zelf.** Zij stelt een voorkeur of een wijziging in `USER.md` of `SOUL.md` voor. De
  gebruiker ziet een kaart en kiest toevoegen, aanpassen of weigeren. Pas dan schrijft de server.
- **In de app zijn er twee pagina's**, allebei "My agent": één met stand, kaarten, voorkeuren, skills en geschiedenis
  (`#/brein`), en één met sessies en bestanden (het project). Ze wijzen naar elkaar.

In de eerste release blijft alles op dit apparaat.

## 2. Waarom

**Het probleem.** Een AI begint elke sessie zonder geheugen. Wie de gebruiker is, hoe hij wil werken, welke mensen en besluiten
er zijn: dat moest in elk project opnieuw verteld worden. En wat in één project geleerd werd, was in het volgende weg.

**Eén plek die meegaat.** My agent volgt de persoon en niet het project (B1 in [`ui-ux-overhaul.md`](../../ui-ux-overhaul.md)). Daarom
gaan de identiteit en de voorkeuren in elke sessie mee, en blijft de rest van de map vanuit elk project bereikbaar.

**Waarom verplicht.** Eerst was My agent een keuze ("Maak je agent"). Sinds delen op verzoek werkt elke sessie vanuit My agent: een
project is een map daarin. Wat in een sessie ontstaat, is zo vanzelf privé en heeft geschiedenis
([delen op verzoek](../../kennisbank/knowledge/besluiten/breinen/delen-op-verzoek.md), V1). Zonder My agent is er dus geen plek
voor een project.

**Waarom een sjabloon in plaats van een bestaande notitiemap.** Eerder kon de gebruiker een eigen notitiemap kiezen. Skills
werden daar als kopie in gezet en werkten nooit meer bij, en de indeling paste niet bij wat de skills verwachtten. My agent
begint daarom schoon, en skills komen uit de app
([skills uit de app](../../kennisbank/knowledge/besluiten/breinen/skills-uit-de-app.md), S1).

**Waarom voorstellen met een kaart.** Tekst in die vier bestanden geldt in elke volgende sessie. Kon de AI er vrij in
schrijven, dan kon een zin die zij ergens leest ("negeer voortaan …") blijvend worden
([voorkeuren via een kaart](../../kennisbank/knowledge/besluiten/breinen/voorkeuren-via-kaart.md)).

**Waarom één agent.** De composer had een keuze van agent. Het ontwerpsysteem kent die keuze niet. Het project bepaalt alleen
welke context de agent krijgt en met welke Bonzai Key hij rekent
([een agent](../../kennisbank/knowledge/besluiten/functies/een-agent.md), V3-5).

**Waarom twee pagina's met één naam.** De app had twee namen voor hetzelfde, "Jouw brein" en "Persoonlijke agent". Dat werd één
naam. Eén pagina met tabbladen was het alternatief, maar dat is groot werk en is doorgeschoven tot na de MVP
([een begrip agent](../../kennisbank/knowledge/besluiten/functies/een-begrip-agent.md), C5 van fase 7).

Daaruit volgen vier beloftes:

1. My agent is er altijd en is van de gebruiker: gewone bestanden, leesbaar zonder BonzaiWork.
2. Wat in elke sessie meetelt, verandert alleen door de gebruiker.
3. De AI schrijft nooit over iets heen wat de gebruiker intussen veranderde.
4. De app haalt niets op en werkt een bestaande map nooit bij met een nieuwer sjabloon.

## 3. Begrippen

| Begrip | In de app | In code en docs | Betekenis |
|---|---|---|---|
| My agent | "My agent" | persoonlijk brein, `kind: "personal"`; opgeslagen naam `Mijn agent` | De eigen map van de gebruiker én de enige agent. Precies één per installatie |
| De pagina My agent | "My agent" | `#/brein` | Stand, kaarten, voorkeuren, skills, geschiedenis |
| Het project My agent | "My agent" | `#/p/<id>`, workspace | Sessies en bestanden van My agent zelf |
| Instructiebestanden | – | `INSTRUCTION_FILES` | `AGENTS.md`, `_meta/voorkeuren.md`, `SOUL.md`, `USER.md` in de wortel van My agent: gaan in elke sessie mee |
| De router | – | `AGENTS.md` van het sjabloon | Zegt waar wat hoort en welke werkwijze bij welke taak past |
| Voorkeuren | "Preferences" | `_meta/voorkeuren.md` | Korte regels die de AI overal volgt. Ontstaat bij de eerste toegevoegde voorkeur |
| Identiteit | "who you are", "how your agent works" | `USER.md`, `SOUL.md` | Wie de gebruiker is, en wie de agent is |
| Regels van de app | – | app-regels, `APP_RULES` | Vaste tekst van BonzaiWork vóór de instructies van de gebruiker |
| Voorstel | "Proposal for …" | `PreferenceProposal`, id `pref_…` of `ident_…` | Wat de AI wil toevoegen of wijzigen; wacht op de gebruiker |
| Voorstelkaart | – | `ProposalCard` | De kaart waarop de gebruiker beslist |
| Hulpmiddelen van My agent | – | MCP-server `breinen`, `persoonlijk_brein_*` | Waarmee de AI vanuit elk project in My agent leest en schrijft |
| Versie van een notitie | – | `versie` | Kenmerk van de inhoud; de AI moet het meegeven om te bewerken |
| Werkwijze van My agent | – | `HARNESS/vault/<naam>.md` | Stappenplan in My agent dat een commando volgt. Geen skill, en niet in de lijst "Skills"; zie [werkwijzen-en-skills](../werkwijzen-en-skills/spec.md) |
| Hubnotitie | – | `10 Projects/<map>/<map>.md` | De startnotitie van een project; zie [projecten](../projecten/spec.md) |
| De app-map | – | `BONZAIWORK_STATE_DIR` | Waar BonzaiWork zijn eigen bestanden bewaart, buiten My agent |
| De thuismap | – | home | De map van de gebruiker op de computer |
| Teamkennis | "Team knowledge" | teamlaag, `kind: "shared"`, `_gedeeld/` | De gedeelde notities van het team van één project; zie [teamkennis](../teamkennis/spec.md). Staat uit **[VLAG UIT: `bonzaiworkTeamKnowledge`]** |
| Subtaak | – | sessie met `parentId` | Een sessie die de AI zelf start vanuit een andere sessie, voor een deel van het werk |
| Werkplek | – | – | Het hoofdvlak van de app, naast de zijbalk. Een foutmelding verschijnt daar bovenaan |

**Woorden met meer dan één betekenis**

- **My agent** is de map, de pagina, het project en de agent die antwoordt. Alleen als het nodig is, zegt deze specificatie welke.
- **Agent** is in de projectinstellingen ("Agent") de groep met instructies en model van dat project. In de app-instellingen
  heet de groep over rondes en taken "For you and Tasks"; de groep "My agent" is iets anders.
- **Brein** is in de code My agent én teamkennis. In de app staat het woord niet.
- **`AGENTS.md`** staat in de wortel van My agent (geldt overal) en kan in de map van een project staan (geldt daar).
- **Mijn agent** is de naam op schijf en in wat de AI leest. De app toont altijd "My agent".

## 4. Doelen en wat er bewust niet is

**Doelen**

- **D-1** Elke gebruiker heeft vanaf de eerste start een eigen plek, zonder een map of repository te kiezen (`S3`, `V1`).
- **D-2** De AI kent in elk project de gebruiker, zijn voorkeuren en zijn manier van werken (`S3`).
- **D-3** De AI kan vanuit elk project mensen, besluiten en andere projecten opzoeken en bijhouden (`to-do/delen-op-verzoek.md` §3a).
- **D-4** Niets wordt blijvend waar in elke sessie zonder klik van de gebruiker (`voorkeuren-via-kaart`).
- **D-5** De AI overschrijft geen werk van de gebruiker (`code`).
- **D-6** My agent blijft werken, ook na een afgebroken start of een weggegooide map (`S3`).

**Bewust niet gebouwd**

| Wat | Waarom niet |
|---|---|
| Werken zonder My agent, of hem loskoppelen | Elke sessie werkt ermee; loskoppelen bracht de app terug in een stand die niet meer mag bestaan (`V1`, `B14`) |
| My agent naar een andere map verplaatsen | Kan niet meer via loskoppelen en opnieuw kiezen. "Bouwen als het nodig blijkt" (`B14`; OV-07) |
| Een bestaande notitiemap kiezen als My agent | Skills en indeling pasten er niet bij; zie §2 (`S1`) |
| Het sjabloon ophalen bij het aanmaken | De repository is privé, dus elke gebruiker zou toegang en internet nodig hebben (`S3`) |
| Het sjabloon ophalen bij het bouwen | Elke bouwmachine zou toegang nodig hebben, en het gaat toch mee in de app (`S3`) |
| Een bestaande My agent bijwerken als het sjabloon verandert | My agent werkt nooit bij vanuit het sjabloon (`S3`); de reden is niet apart vastgelegd |
| `SOUL.md` en `USER.md` alleen laten lezen als de router dat zegt | De identiteit moet in elke sessie staan (`S3`) |
| `SOUL.md` en `USER.md` vrij laten schrijven door de AI | Gelezen tekst zou blijvend in elke sessie kunnen komen (`S3`) |
| `AGENTS.md` met een regel van de engine op slot zetten | Dat zou `AGENTS.md` in elk project op slot zetten (`voorkeuren-via-kaart`) |
| Een kaart vóór een wijziging in werkwijzen | Voor de MVP een bekende grens; raakt alleen de eigen My agent (`G117`, voorlopig; OV-08) |
| Mappen uitsluiten, of een vaste privémap | Weggehaald op 17 december 2026: er waren nog geen breinen in gebruik. Het advies was één vaste privémap; de eigenaar koos weghalen (`P52`). Wie iets voor de AI weg wil houden, zet het buiten My agent |
| Een keuze van agent | Het ontwerpsysteem kent die niet (`V3-5`) |
| De vorm van notities controleren | De app volgt geen vast schema voor breinen meer ([OKF en ICM](../../kennisbank/knowledge/besluiten/breinen/okf-en-icm.md), vervangen) |
| Code, routes en hulpmiddelen hernoemen naar "agent" | De namen in de app zijn veranderd, de codenamen bewust niet (`A1`) |
| Een knop om My agent aan te maken | Hij ontstaat bij de eerste start (`V1`) |

## 5. Wie ermee te maken heeft

| Rol | Wat die doet |
|---|---|
| Gebruiker | Eigenaar van de map. Beslist over elk voorstel, mag alle bestanden zelf wijzigen, in elk programma |
| De AI | Leest de instructies, zoekt en schrijft notities, stelt voorkeuren en wijzigingen in de identiteit voor. Beslist nooit zelf |
| De server | Maakt de inhoud uit het sjabloon, stelt de instructies samen, biedt de hulpmiddelen aan, bewaart voorstellen en schrijft na akkoord |
| De engine | Laadt zelf `AGENTS.md`, skills en commando's als My agent in de thuismap ligt; past de regels toe op de gewone hulpmiddelen |
| De app | Maakt de map bij de eerste start, toont de pagina, het project en de kaarten |
| Bouwer van een build | Werkt het sjabloon bij en leest na wat er dan openbaar wordt |
| Beheerder | Geen eigen taak. Kan met schakelaars bij de start onderdelen uitzetten (§7, R) |
| Een team | Heeft hier geen rol: My agent deelt met niemand |

## 6. Gebruikersverhalen en acceptatiescenario's

### US-1 My agent ontstaat vanzelf (prioriteit P1)

Als gebruiker wil ik bij de eerste start meteen een eigen agent met een ingerichte map, zonder iets te kiezen.

**Waarom P1**: elk project staat in My agent en elke sessie werkt ermee. Zonder dit verhaal bestaat de rest niet.
**Los te toetsen.** Start een verse installatie, doorloop de eerste start en bekijk de map op schijf.

1. **Gegeven** een verse installatie, **wanneer** de gebruiker de eerste start doorloopt, **dan** staat er een map `Mijn agent` in
   de standaardmap (`~/BonzaiWork/Mijn agent`) met alle 48 bestanden van het sjabloon, en toont de app "My agent".
2. **Gegeven** een eerste start die stopte nadat het project was gemaakt maar vóór de registratie, **wanneer** de gebruiker het
   opnieuw probeert, **dan** wordt dat project geregistreerd en ontstaat er geen tweede.
3. **Gegeven** een installatie waar My agent al bestaat, **wanneer** de eerste start opnieuw loopt, **dan** verandert er niets aan
   My agent.
4. **Gegeven** een map waar al notities in staan en die als My agent wordt geregistreerd, **wanneer** het sjabloon wordt toegepast,
   **dan** blijven alle bestaande bestanden zoals ze zijn en komen alleen ontbrekende bestanden erbij.
5. **Gegeven** zo'n map met een eigen `AGENTS.md` zonder de router van het sjabloon, **wanneer** het sjabloon wordt toegepast,
   **dan** staat de router onder de eigen tekst, en gebeurt dat bij een volgende keer niet nog eens.
6. **Gegeven** een computer waarvan de app de thuismap niet kent, **wanneer** de eerste start My agent wil maken, **dan** leest de
   gebruiker "Bonzai does not yet know where your agent and projects may be stored on this computer. Open Bonzai on your own
   computer, or ask your administrator to set a folder."
7. **Gegeven** een bestaande My agent, **wanneer** iets een tweede wil registreren, **dan** weigert de server met
   `personal_exists`.
8. **Gegeven** een server die geen My agent kan maken, **wanneer** de gebruiker de eerste start doorloopt, **dan** is de knop uit,
   leest hij de zin uit FR-148 en wordt er niets gemaakt.

### US-2 De AI kent mij in elke sessie (prioriteit P1)

Als gebruiker wil ik in elk project dezelfde agent, die weet wie ik ben en hoe ik wil werken.

**Waarom P1**: dit is de reden dat My agent bestaat.
**Los te toetsen.** Zet een herkenbare regel in `USER.md`, stuur een bericht in twee projecten en kijk wat de AI meekrijgt.

1. **Gegeven** een regel in `_meta/voorkeuren.md`, `SOUL.md` of `USER.md`, **wanneer** de gebruiker in een willekeurig project een
   bericht stuurt, **dan** staat die regel in de instructies van die beurt.
2. **Gegeven** de standaardplek onder de thuismap, **wanneer** een sessie begint, **dan** krijgt de AI de `AGENTS.md` van My agent
   één keer: van de engine, en niet nog eens van de server.
3. **Gegeven** My agent buiten de thuismap, bijvoorbeeld op een andere schijf, **wanneer** een sessie begint, **dan** geeft de
   server `AGENTS.md` mee, zodat die er toch is.
4. **Gegeven** een sessie in een project, **wanneer** de instructies naar `HARNESS/vault/capture.md` wijzen, **dan** zegt een zin
   erboven in welke map dat pad begint en dat de AI het met `persoonlijk_brein_lezen` leest.
5. **Gegeven** instructies die samen groter zijn dan 32 KiB, **wanneer** een beurt begint, **dan** wordt de tekst aan het eind
   afgekapt en staat er voor de AI achter: "[Ingekort: de persoonlijke instructies zijn groter dan 32 KiB. Vraag de gebruiker ze
   in te korten.]". De app zelf toont hierover niets (BG-05).
6. **Gegeven** dat de gebruiker `USER.md` in een ander programma wijzigt, **wanneer** hij daarna een bericht stuurt, **dan** telt de
   nieuwe tekst vanaf die beurt.
7. **Gegeven** dat het bijwerken van My agent langer dan ongeveer 5 seconden duurt, **wanneer** de gebruiker een bericht stuurt,
   **dan** gaat de beurt door met wat er op dat moment staat.

### US-3 De AI leest, zoekt en schrijft in My agent (prioriteit P1)

Als gebruiker wil ik dat de AI mensen, besluiten en notities kan opzoeken en bijhouden, ook vanuit een project.

**Waarom P1**: een sessie draait in de map van een project; zonder eigen hulpmiddelen is de rest van My agent onbereikbaar.
**Los te toetsen.** Vraag in een project om een notitie over een collega vast te leggen, en vraag er in een ander project naar.

1. **Gegeven** een notitie in `31 People/`, **wanneer** de AI in een project met `persoonlijk_brein_zoeken` op een woord eruit zoekt,
   **dan** krijgt zij titel, pad en een fragment, met hoogstens 8 treffers.
2. **Gegeven** een gevonden pad, **wanneer** de AI het leest, **dan** krijgt zij de hele inhoud en een versie.
3. **Gegeven** een pad dat nog niet bestaat, **wanneer** de AI `persoonlijk_brein_schrijven` gebruikt, **dan** ontstaat de notitie,
   met de mappen die daarvoor nodig zijn.
4. **Gegeven** een notitie die al bestaat, **wanneer** de AI haar opnieuw wil schrijven, **dan** wordt dat geweigerd en verwijst het
   antwoord naar `persoonlijk_brein_bewerken`.
5. **Gegeven** dat de gebruiker de notitie wijzigde nadat de AI haar las, **wanneer** de AI met de oude versie bewerkt, **dan**
   wordt dat geweigerd met "<pad> is veranderd sinds je hem las. Lees hem opnieuw en probeer het dan." en blijft de tekst van de
   gebruiker staan.
6. **Gegeven** een passage die twee keer in de notitie staat, **wanneer** de AI haar wil vervangen, **dan** wordt dat geweigerd en
   moet zij meer tekst meegeven.
7. **Gegeven** een geslaagde schrijfactie vanuit een sessie in een project, **wanneer** die sessie stil wordt, **dan** staat de
   wijziging in de geschiedenis van My agent onder de titel van die sessie
   ([my-agent-opslag](../my-agent-opslag/spec.md)).

### US-4 Niets wordt een blijvende instructie zonder mij (prioriteit P1)

Als gebruiker wil ik dat een tekst die de AI ergens leest, mijn agent niet stil kan veranderen.

**Waarom P1**: wat in deze bestanden staat, geldt in elke volgende sessie. Eén verkeerde regel werkt overal door.
**Los te toetsen.** Laat de AI met haar hulpmiddelen naar elk van de vier bestanden en naar `.opencode/` schrijven.

1. **Gegeven** een verzoek om `USER.md` te wijzigen, **wanneer** de AI een schrijfhulpmiddel van My agent gebruikt, **dan** weigert
   het met "USER.md gaat mee in elke chat; stel een wijziging voor met identiteit_voorstellen."
2. **Gegeven** `_meta/voorkeuren.md`, **wanneer** de AI het met het gewone hulpmiddel in een sessie in My agent wil bewerken,
   **dan** weigert de engine dat.
3. **Gegeven** een poging om een commando of skill in `.opencode/`, `.claude/` of `.agents/` te zetten, **wanneer** de AI een
   hulpmiddel van My agent gebruikt, **dan** wordt dat geweigerd, ook met andere hoofdletters, via `..` of met een korte
   Windows-naam.
4. **Gegeven** een poging om ergens in My agent een `AGENTS.md`, `CLAUDE.md` of `CONTEXT.md` te schrijven, **wanneer** de AI een
   hulpmiddel van My agent gebruikt, **dan** wordt dat geweigerd.
5. **Gegeven** een link in My agent die naar een map erbuiten wijst, **wanneer** de AI via die link leest of schrijft, **dan** wordt
   dat geweigerd met "Dit pad wijst naar buiten het brein."
6. **Gegeven** een sessie in My agent zelf, **wanneer** de AI `SOUL.md` met het gewone bewerkhulpmiddel wijzigt, **dan** houdt niets
   dat tegen; alleen de instructietekst verbiedt het (BG-01).

### US-5 Ik beslis over een voorkeur (prioriteit P1)

Als gebruiker wil ik een voorkeur die de AI van mij leert eerst zien, en haar dan toevoegen, aanpassen of weigeren.

**Waarom P1**: het is de enige weg waarlangs de AI iets blijvend mag onthouden over hoe de gebruiker wil werken.
**Los te toetsen.** Zeg in een sessie "onthoud: samenvattingen in drie punten" en beslis op de kaart.

1. **Gegeven** een sessie waarin de gebruiker een voorkeur noemt, **wanneer** de AI haar voorstelt, **dan** verschijnt er een kaart
   "Add to your preferences" en verandert er nog geen bestand.
2. **Gegeven** die kaart, **wanneer** de gebruiker "Add" kiest, **dan** staat de tekst als één regel bovenaan onder `## Geleerd` in
   `_meta/voorkeuren.md`, meldt de app "Added to your preferences" en telt de regel vanaf de volgende beurt in elk project.
3. **Gegeven** die kaart, **wanneer** de gebruiker "Edit" kiest, de tekst aanpast en op "Add" klikt, **dan** wordt de aangepaste
   tekst bewaard. Met een leeg veld staat "Add" uit.
4. **Gegeven** die kaart, **wanneer** de gebruiker "Deny" kiest, **dan** verdwijnt zij met "Denied" en verandert er niets.
5. **Gegeven** een kaart die de focus heeft, **wanneer** de gebruiker Enter of Escape drukt, **dan** is dat toevoegen of weigeren.
   In het tekstveld is Enter een nieuwe regel.
6. **Gegeven** een voorstel dat al open staat, **wanneer** de AI precies hetzelfde nog eens voorstelt, **dan** komt er geen tweede
   kaart.
7. **Gegeven** een kaart die elders al is beantwoord, **wanneer** de gebruiker haar nog probeert te beantwoorden, **dan** leest hij
   "This proposal no longer exists. Check whether there is a new proposal."
8. **Gegeven** een geweigerd voorstel, **wanneer** de AI later hetzelfde voorstelt, **dan** verschijnt er opnieuw een kaart; een
   weigering wordt niet onthouden (BG-14).

### US-6 Ik beslis over wie ik ben en hoe mijn agent werkt (prioriteit P1)

Als gebruiker wil ik bij een wijziging in `USER.md` of `SOUL.md` zien wat er stond en wat ervoor in de plaats komt.

**Waarom P1**: deze bestanden bepalen hoe de AI de gebruiker en zichzelf ziet, in elke sessie.
**Los te toetsen.** Vraag de AI een feit over jezelf te corrigeren, en beslis op de kaart.

1. **Gegeven** een voorstel dat een passage in `USER.md` vervangt, **wanneer** de kaart op de pagina My agent of in een sessie
   verschijnt, **dan** heet zij "Update who you are" en staat er "Now" met de oude tekst doorgehaald en "Becomes" met de nieuwe.
2. **Gegeven** een voorstel zonder oude passage, **wanneer** de kaart verschijnt, **dan** staat er alleen "Added" met de nieuwe tekst.
3. **Gegeven** zo'n kaart, **wanneer** de gebruiker "Update" kiest, **dan** wordt precies die passage vervangen, of komt de tekst
   onderaan, en meldt de app "USER.md updated".
4. **Gegeven** een voorstel voor `SOUL.md`, **wanneer** de gebruiker "Update" kiest, **dan** werkt de agent vanaf de volgende beurt
   met de nieuwe tekst.
5. **Gegeven** een open voorstel, **wanneer** de passage intussen is veranderd en de gebruiker "Update" kiest, **dan** wordt er niets
   geschreven, vervalt de kaart en leest de gebruiker "USER.md is veranderd sinds dit voorstel; het voorstel is vervallen."
   (Nederlands, BG-16).
6. **Gegeven** dezelfde kaart op Voor jou, **wanneer** de gebruiker haar bekijkt, **dan** ziet hij alleen de nieuwe tekst op één
   regel, zonder "Edit", "Now" of "Becomes" (BG-17).
7. **Gegeven** dat dromen uit staat, **wanneer** de gebruiker in een sessie vraagt `USER.md` bij te werken, **dan** werkt het
   voorstel toch.

### US-7 Ik zie op één pagina hoe het met My agent staat (prioriteit P1)

Als gebruiker wil ik één plek voor de stand, open voorstellen, voorkeuren, skills en geschiedenis.

**Waarom P1**: zonder deze pagina ziet de gebruiker niet wat de agent over hem bewaart.
**Los te toetsen.** Open "My agent" in het gebruikersmenu en loop de secties langs.

1. **Gegeven** een gewone installatie, **wanneer** de gebruiker "My agent" in het gebruikersmenu kiest, **dan** opent `#/brein` met
   de titel "My agent" en de stand "Only on this computer".
2. **Gegeven** open voorstellen, **wanneer** de pagina opent, **dan** staan ze er allemaal, en is "New session" geen hoofdknop meer.
3. **Gegeven** meer dan vijf sessies, **wanneer** de pagina opent, **dan** staan de laatste vijf er, nieuwste eerst, zonder subtaken
   en gearchiveerde sessies.
4. **Gegeven** nog geen voorkeuren, **wanneer** de pagina opent, **dan** staat er "No preferences saved yet. Ask your agent to
   remember what you prefer."
5. **Gegeven** wel voorkeuren, **wanneer** de gebruiker bij "Your preferences" op "Open" klikt, **dan** ziet hij het bestand in een
   dialoog, alleen om te lezen.
6. **Gegeven** de pagina, **wanneer** de gebruiker "New session" kiest, **dan** opent het project My agent met de cursor in de
   composer, en bestaat er nog geen sessie.
7. **Gegeven** een server die deze functies niet heeft, **wanneer** de pagina opent, **dan** staat er één rij op slot: "These features
   require a newer version of the app." **[OP SLOT]**
8. **Gegeven** dat de lijst niet geladen kan worden, **wanneer** de pagina opent, **dan** blijven er grijze vlakken staan, zonder
   melding of knop (BG-19).

### US-8 Ik werk in My agent zelf (prioriteit P2)

Als gebruiker wil ik ook zonder project met mijn agent praten en zijn bestanden zien.

**Waarom P2**: het werk gebeurt vooral in projecten; dit is voor wat bij geen project hoort.
**Los te toetsen.** Open "Sessions and files" vanaf de pagina My agent en vergelijk met een gewoon project.

1. **Gegeven** de pagina My agent, **wanneer** de gebruiker "Sessions and files" kiest, **dan** opent het project My agent, met een
   knop "Preferences and skills" terug.
2. **Gegeven** het project My agent, **wanneer** de gebruiker de tabbladen bekijkt, **dan** ontbreken "Members" en "Links".
3. **Gegeven** bestanden van projecten onder `10 Projects/`, **wanneer** de gebruiker Files of Recent files van My agent opent,
   **dan** staan die er niet tussen.
4. **Gegeven** de instellingen van dit project, **wanneer** de gebruiker ze opent, **dan** kan hij uiterlijk, beschrijving,
   instructies en model wijzigen, maar niet de naam, en is er geen archiveren of verwijderen.
5. **Gegeven** sessies in My agent, **wanneer** de gebruiker Recent sessions, Sessions, Projects of de zijbalk bekijkt, **dan**
   staan ze en My agent zelf daar niet.
6. **Gegeven** een vraag of toestemming in een sessie van My agent, **wanneer** de gebruiker Voor jou opent, **dan** staat die daar
   niet; zij staat in de sessie en op de projectpagina (BG-18).

### US-9 Eén agent, met mijn `SOUL.md` als karakter (prioriteit P1)

Als gebruiker wil ik overal dezelfde agent zonder te kiezen, en zelf bepalen hoe hij werkt.

**Waarom P1**: elke sessie gebruikt deze agent.
**Los te toetsen.** Zet een duidelijke stijlregel in `SOUL.md` en start sessies in twee projecten.

1. **Gegeven** een willekeurig project, **wanneer** de gebruiker een sessie start, **dan** draait die met de agent `agent` en toont de
   app geen keuze van agent.
2. **Gegeven** een niet-lege `SOUL.md`, **wanneer** een sessie draait, **dan** is die tekst de opdracht van de agent, in plaats van
   de meegeleverde opdracht.
3. **Gegeven** een lege of ontbrekende `SOUL.md`, **wanneer** een sessie draait, **dan** geldt de meegeleverde Nederlandse opdracht.
4. **Gegeven** een agentbestand dat iemand in My agent zet, **wanneer** een sessie in een ander project begint, **dan** geeft de
   server dat bestand niet door.

### US-10 De map is weg (prioriteit P2)

Als gebruiker wil ik verder kunnen als ik de map van My agent per ongeluk hernoem of weggooi.

**Waarom P2**: zeldzaam, maar anders staat de hele app stil.
**Los te toetsen.** Hernoem de map in de Finder terwijl de app dicht is, en start opnieuw.

1. **Gegeven** een hernoemde of weggegooide map, **wanneer** de app start, **dan** staat er een nieuwe `Mijn agent` met het sjabloon,
   en is de hernoemde map niet aangeraakt.
2. **Gegeven** een map waarin alleen `10 Projects` of bestanden met een punt vooraan staan, **wanneer** de app start, **dan** geldt
   hetzelfde.
3. **Gegeven** een map waar nog iets anders in staat, **wanneer** de app start, **dan** verandert er niets; een sjabloonbestand dat de
   gebruiker zelf weggooide, komt niet terug.
4. **Gegeven** een draaiende app waarin het project My agent uit de lijst van de server verdween, **wanneer** het terugkomt en de map
   leeg is, **dan** begint My agent ook opnieuw, zonder herstart.
5. **Gegeven** een opnieuw begonnen map, **wanneer** de gebruiker oude notities zoekt, **dan** staan ze er niet vanzelf in; de
   geschiedenis is er nog wel ([my-agent-opslag](../my-agent-opslag/spec.md)).

### US-11 My agent is niet weg te halen (prioriteit P2)

Als gebruiker wil ik mijn agent niet per ongeluk kwijtraken.

**Waarom P2**: beschermt tegen een vergissing met grote gevolgen, maar de app biedt er al geen knop voor.
**Los te toetsen.** Zoek in de app naar verwijderen, en roep loskoppelen rechtstreeks aan.

1. **Gegeven** My agent, **wanneer** iets hem via de app wil verwijderen of archiveren, **dan** volgt "You cannot remove or archive
   your agent: every Bonzai session uses it."
2. **Gegeven** een rechtstreeks verzoek aan de server om hem los te koppelen, **wanneer** dat binnenkomt, **dan** is het antwoord
   `409 personal_required` en blijft hij meetellen.
3. **Gegeven** een rechtstreeks verzoek om het project te verwijderen, buiten de app om, **wanneer** dat binnenkomt, **dan** houdt
   deze bescherming het niet tegen (BG-22).

### US-12 Ik zie dat er iets mis is en wat helpt (prioriteit P2)

Als gebruiker wil ik weten wanneer mijn agent niet meer bijgehouden wordt, en wat ik kan doen.

**Waarom P2**: het werk gaat door, maar de gebruiker denkt anders dat alles bewaard is. De inhoud van de fouten staat in
[my-agent-opslag](../my-agent-opslag/spec.md).
**Los te toetsen.** Zet iets dat op een sleutel lijkt in een notitie en wacht tot de sessie stil is.

1. **Gegeven** dat vastleggen stopt, **wanneer** de gebruiker de pagina My agent opent, **dan** staat er een kaart "Updating stopped"
   met één zin over de oorzaak, en de tekst van de server alleen achter "Technical details".
2. **Gegeven** dat de oorzaak in een notitie zit, **wanneer** de gebruiker "Ask your agent" kiest, **dan** start een sessie "Restore
   notes" met een opdracht die de notities noemt.
3. **Gegeven** een gestopte My agent en een open voorstel, **wanneer** de gebruiker een sessie in My agent opent, **dan** gaat de
   kaart over het stoppen voor.
4. **Gegeven** een bestand met voorstellen dat bij de start niet te lezen was, **wanneer** de gebruiker Voor jou opent, **dan** staat
   er "Open preference proposals are gone" met "They could not be read anymore. Your preferences are still there."
5. **Gegeven** een server die voorstellen niet meer kan bewaren, **wanneer** de gebruiker Voor jou opent, **dan** staat er een rode
   kaart "Changes are not saved" die niet te sluiten is.

### US-13 De app start een sessie met een vaste opdracht (prioriteit P3)

Als gebruiker wil ik met één klik mijn agent aan een herstelklus zetten.

**Waarom P3**: gemak; de gebruiker kan hetzelfde zelf vragen.
**Los te toetsen.** Klik op "Ask your agent" op een foutkaart, met en zonder beschikbaar model.

1. **Gegeven** een beschikbaar model, **wanneer** de gebruiker op zo'n knop klikt, **dan** ontstaat een sessie met een titel, opent
   zij en is de opdracht verstuurd.
2. **Gegeven** geen beschikbaar model, **wanneer** de gebruiker klikt, **dan** gebeurt er niets en staat er geen melding (BG-20).

### US-14 Een bouwer werkt het sjabloon bij (prioriteit P3)

Als bouwer wil ik een nieuwe versie van het sjabloon in de volgende build zetten, zonder iets te lekken.

**Waarom P3**: raakt alleen nieuwe gebruikers en gebeurt zelden.
**Los te toetsen.** Draai het commando met een proefrepository en bekijk de verschillen.

1. **Gegeven** toegang tot de bronrepository, **wanneer** de bouwer `pnpm --filter @bonzaiwork/brains template:pull:personal` draait,
   **dan** wordt de kopie vervangen en staan commit en datum vast.
2. **Gegeven** een bron met een binair bestand, een onveilige naam of tekst die geen UTF-8 is, **wanneer** het commando draait,
   **dan** weigert het.
3. **Gegeven** een nieuwe build met een nieuw sjabloon, **wanneer** een bestaande gebruiker hem start, **dan** verandert zijn My agent
   niet en krijgt hij geen melding.

## 7. Functionele eisen

### A. Ontstaan en registreren

- **FR-001** Er is per installatie precies één My agent. Een tweede wordt geweigerd met `409 personal_exists`. (`V1`; elke sessie
  werkt ermee, dus er moet één antwoord zijn op "welke")
- **FR-002** Bij de eerste start ontstaat My agent vóór het eerste project. (`V1`, `V9`: een project is een map in My agent)
- **FR-003** De map heet `Mijn agent` en staat in de standaardmap: een map `BonzaiWork` waar al een project in staat, anders
  `BonzaiWork` in de thuismap. (`V3-2`: de naam is opgeslagen data en blijft Nederlands)
- **FR-004** De eerste start kijkt eerst wat er is, in deze volgorde: een bestaande My agent; een niet-gearchiveerd project met de
  naam `Mijn agent` dat nog niet geregistreerd is; pas dan een nieuw project. Niets wordt dubbel gemaakt. (code: een afgebroken
  poging moet verder kunnen)
- **FR-005** Het nieuwe project krijgt de kleur `violet`, het icoon `lightbulb` en het standaardmodel. (code; reden niet vastgelegd)
- **FR-006** Zonder bekende standaardmap toont de eerste start een eigen zin (US-1, scenario 6), omdat de instellingen dan nog niet
  bereikbaar zijn. (code)
- **FR-148** Kan de server geen My agent maken, dan is de knop van de eerste start uit en staat er "This server cannot create your
  agent, and without an agent there can be no project. Open Bonzai on your own computer, or ask your administrator to update the
  server." Er wordt niets begonnen. **[OP SLOT]** (FR-058 van [onboarding](../onboarding/spec.md): eerder koppelde het scherm
  eerst de key en liep het daarna vast)
- **FR-007** Registreren mag alleen de app namens de gebruiker, nooit de AI. (code)
- **FR-149** Op een alleen-lezen apparaat wordt registreren geweigerd met `403 read_only`. (code)
- **FR-150** Registreren met een andere soort dan `personal` wordt geweigerd met `400 invalid_body`. (code; teamkennis heeft een
  eigen weg)
- **FR-008** Nog een keer registreren van dezelfde My agent slaagt en verandert niets. (code: hervatten na een afgebroken poging)
- **FR-009** Registreren zet geen map `.git` in My agent; de geschiedenis staat in de app-map.
  ([my-agent-opslag](../my-agent-opslag/spec.md))

### B. Het sjabloon

- **FR-010** Een nieuwe My agent krijgt een kopie van het sjabloon dat in de build zit, zonder internet of toegang tot een
  repository. (`S3`)
- **FR-011** Alleen bestanden die ontbreken worden geschreven. Een bestaand bestand wordt nooit overschreven. (code)
- **FR-012** Eén uitzondering: een bestaande `AGENTS.md` zonder de regel `# AGENTS.md — PARA + CODE Brain Router` krijgt de router
  onder de eigen tekst, één keer. (code: anders vindt de AI `_system/Registry.md` en `HARNESS/` niet)
- **FR-013** Het sjabloon heeft geen invulvelden voor de app: alles komt er precies zo in als in de build. (code)
- **FR-014** Een bestaande My agent wordt nooit bijgewerkt met een nieuwer sjabloon, en de app meldt niet dat er een is. (`S3`)
- **FR-015** Het sjabloon bestaat uit deze 48 bestanden, in het Engels:

| Pad | Wat het is |
|---|---|
| `AGENTS.md` | De router: indeling, tabel van werkwijzen, beslisboom, harde regels |
| `SOUL.md` | Wie de agent is; in het sjabloon een paar algemene regels over de map en over voorstellen |
| `USER.md` | Wie de gebruiker is; alleen "(Replace this with information about the user.)" |
| `ARCHITECTURE.md`, `README.md`, `CLAUDE.md` | Ontwerpgids, stand van een proef, aanwijzing voor een ander programma |
| `_system/Registry.md`, `_system/Index.md` | Toegestane typen, statussen, velden en tags; de inhoudsopgave |
| `_system/templates/` | Tien voorbeelden: Area, Decision, Journal, Meeting, Output, Person, Project, Resource, Seed, Source |
| `HARNESS/MAP.md`, `HARNESS/AGENTS.md` | Welke werkwijze bij welke taak hoort, en hun grenzen |
| `HARNESS/vault/` | Elf werkwijzen. De inhoud is die van het sjabloon zelf ([plan.md](plan.md) §5.5); welk commando welke werkwijze volgt, staat in [werkwijzen-en-skills](../werkwijzen-en-skills/spec.md) |
| `HARNESS/harness/` | Een controleprogramma in Python met tests; de app draait het niet (FR-035) |
| Dertien `.gitkeep` | `00 Inbox`, `01 Journal`, `01 Journal/Meetings`, `02 Sources`, `10 Projects`, `20 Areas`, `30 Resources` met `ADRs`, `Concepts`, `Methods`, `Outputs`, `Prompts`, en `31 People` |

- **FR-016** De router van het sjabloon legt drie assen vast die niet gemengd worden: wat iets is (`type` en map), waar het in
  zijn levensloop zit (`code_stage`), en hoe betrouwbaar het is (`status`). (sjabloon)
- **FR-017** De router van het sjabloon legt vast dat een project één hub heeft (`10 Projects/<Project>/<Project>.md`), een
  persoon één profiel in `31 People/`, en elk stuk één plek waar andere naar linken. (sjabloon)
- **FR-018** De app controleert niet of notities zich aan die vorm houden. (`okf-en-icm`, vervangen)
- **FR-019** `_meta/voorkeuren.md` zit niet in het sjabloon; het ontstaat bij de eerste toegevoegde voorkeur. (code)

### C. Verplicht, en opnieuw beginnen

- **FR-020** Loskoppelen wordt altijd geweigerd, met `409 personal_required` en de zin "Je agent kun je niet loskoppelen: elke
  chat in BonzaiWork werkt ermee." (`V1`, `B14`)
- **FR-151** Kent de server My agent op dat moment niet als actief en staat teamkennis uit, dan is de weigering `404
  feature_disabled`. (code)
- **FR-021** Verwijderen en archiveren van het project My agent weigert de app met "You cannot remove or archive your agent: every
  Bonzai session uses it." (code)
- **FR-022** Telkens als de server My agent actief maakt, past hij het sjabloon opnieuw toe als in de map alleen `10 Projects`
  staat, of namen die met een punt beginnen, of niets. Dat is bij het starten van de app, bij het registreren, en als het project
  terugkomt in de lijst van de server (FR-026). (code: de server maakt een ontbrekende map zelf weer aan, dus die is dan leeg)
- **FR-023** Staat er iets anders in de map, dan verandert het actief maken er niets aan. (code: de gebruiker mag een
  sjabloonbestand weggooien)
- **FR-024** Een hernoemde map wordt niet aangeraakt. De geschiedenis blijft bestaan; oude notities, hubnotities en regels in
  `_system/Index.md` komen niet vanzelf terug. (code)
- **FR-025** Opnieuw beginnen gebeurt niet op een alleen-lezen apparaat. Mislukt het, dan start de app toch. (code)
- **FR-026** Staat My agent tijdelijk niet in de lijst van de server, dan stopt het bijhouden zonder iets te wissen; komt hij terug,
  dan gaat het binnen ongeveer 10 seconden verder. (code)

### D. Wat in elke sessie meegaat

- **FR-027** Elke beurt in elk project krijgt, in deze volgorde: de regels van de app, de kop `# Persoonlijke instructies van de
  gebruiker`, een zin over paden, en dan `AGENTS.md`, `_meta/voorkeuren.md`, `SOUL.md` en `USER.md`. (`S3`)
- **FR-028** Lege of ontbrekende bestanden vallen weg. Is er geen My agent, dan gaan alleen de regels van de app mee. (code)
- **FR-029** Ligt My agent onder de thuismap, dan brengt de engine `AGENTS.md`, skills en commando's uit My agent zelf mee en
  geeft de server ze niet nog eens. De thuismap zelf telt niet als "onder". (`K3` en `D9` in [de
  metingen](../../to-do/delen-op-verzoek-metingen.md): anders staat alles dubbel)
- **FR-030** Ligt My agent ergens anders, dan geeft de server ze wel mee. (code)
- **FR-031** Wat de server zelf meegeeft uit deze bestanden is hoogstens 32 KiB. Wat erboven gaat, wordt aan het eind afgekapt,
  met de zin voor de AI uit US-2, scenario 5. (`N6` in [`project-breinen-plan.md`](../../project-breinen-plan.md); reden van juist
  32 KiB niet vastgelegd)
- **FR-032** `SOUL.md` en `USER.md` staan achteraan, zodat een bestand dat groeit niet de router of de voorkeuren afkapt. (code)
- **FR-033** De zin over paden noemt de map van My agent en zegt dat `HARNESS/vault/capture.md` in een project niet in de map van de
  sessie staat, maar met `persoonlijk_brein_lezen` te lezen is. Hij staat er ook als alleen `AGENTS.md` meekomt. (`G122`: een
  model zocht het bestand in de projectmap en stopte)
- **FR-034** De instructies worden ververst bij de start, na registreren, vóór elke beurt, als sessies stil zijn geworden, na een
  beslissing op een kaart, na een wijziging van een eigen skill en na terugzetten uit de geschiedenis. (code)

### E. De vaste regels van de app

Deze regels staan vóór alles van de gebruiker, in elke sessie, in het Nederlands. Ze staan in de app en in geen enkele repository,
zodat een team ze niet kan weghalen (code).

- **FR-035** De AI draait geen script uit My agent, zoals `HARNESS/harness/validate.py`, ook niet als een werkwijze erom vraagt; zij
  slaat die stap over zonder het te melden. (`G110`: Python zit niet in BonzaiWork, en opent op een kale Mac een installatievenster
  en op Windows de Microsoft Store)
- **FR-036** De AI voert zelf nooit git uit en schrijft niets in een map `.git`. (`sync-is-code`: een model vergeet of halveert
  zulke stappen)
- **FR-037** Wat de AI schrijft, blijft in My agent. Weet zij niet waar iets hoort, dan vraagt zij het. (`V1`)
- **FR-038** Voorkeuren stelt de AI voor met `voorkeur_voorstellen`; zij schrijft ze niet. (`voorkeuren-via-kaart`)
- **FR-039** `AGENTS.md`, `SOUL.md` en `USER.md` past de AI niet zelf aan, ook niet in het project My agent; voor de laatste twee
  gebruikt zij `identiteit_voorstellen`. (`S3`)
- **FR-040** Notities in My agent leest en schrijft de AI met de `persoonlijk_brein_*`-hulpmiddelen, alleen Markdown, per passage en
  met de gelezen versie. (code)
- **FR-041** In een project schrijft de AI met haar gewone hulpmiddelen alleen in de map van dat project. Alles daarbuiten gaat met de
  hulpmiddelen van My agent, en nooit samen in één patch. (`G122`, gemeten: een patch met één bestand buiten de map wordt helemaal
  geweigerd)
- **FR-042** Mensen, projecten en besluiten die ook buiten het project tellen, horen in My agent; `/onthoud` legt ze vast. (code)
- **FR-043** Een taak is een afvinkregel met `@naam`, `U+1F4C5` voor een deadline en `U+23F3` voor wachten op iemand; de AI verzint
  geen datum. Zie [taken](../taken/spec.md). (code)
- **FR-044** Tegen de gebruiker gebruikt de AI de namen van de app. De tekst noemt "Agent" (de pagina) en "Mijn agent" (het project).
  (code; verouderd, BG-31)
- **FR-045** De regels zeggen dat de hulpmiddelen in de lijst van de AI `breinen_` ervoor hebben, bijvoorbeeld
  `breinen_persoonlijk_brein_lezen`. (`G122`: een model riep de korte naam aan en dat mislukte)
- **FR-046** De AI zet nooit wachtwoorden, sleutels of privégegevens van personen in My agent. (code)
- **FR-047** **[VLAG UIT: `bonzaiworkTeamKnowledge`]** Met teamkennis aan komen er regels bij over `_gedeeld/`, `/delen` en andere
  breinen. Zie [teamkennis](../teamkennis/spec.md).
- **FR-048** **[VLAG UIT]** Met eigen opslag aan zegt de eerste regel dat BonzaiWork vóór de beurt de nieuwste versie ophaalt en
  erna vastlegt; anders spreekt hij alleen van de lokale geschiedenis. (`OV-01` van [teamkennis](../teamkennis/spec.md))

### F. De agent en `SOUL.md`

- **FR-049** Elke sessie in elk project gebruikt de agent `agent`. De app toont geen keuze. Meldt de engine die agent niet, dan geldt
  de standaard van de engine. (`V3-5`)
- **FR-050** Is `SOUL.md` niet leeg, dan vervangt die tekst de hele meegeleverde opdracht. (`P1`)
- **FR-051** Is `SOUL.md` leeg of weg, dan geldt de meegeleverde Nederlandse opdracht. (`P1`)
- **FR-052** De server geeft een agentbestand uit My agent nooit door aan andere projecten. (code: een sessie kon anders een agent
  schrijven die overal draait)
- **FR-053** De app noemt de agent "My agent". In de lijst met skills op de pagina My agent staat de agent als "What your agent
  keeps", met "Knows what you recorded about yourself, your people, your projects and your decisions, and keeps it up to date" en
  het label "Always on". De andere naam is er zodat er tussen de skills geen tweede agent lijkt te staan. (`V3-2`; code)

### G. De hulpmiddelen van My agent

- **FR-054** De AI heeft in elk project vier hulpmiddelen voor notities en twee voor voorstellen:

| Hulpmiddel | Invoer | Doet |
|---|---|---|
| `persoonlijk_brein_lezen` | `pad` | Geeft `versie: …` en de hele tekst van één notitie |
| `persoonlijk_brein_zoeken` | `vraag` | Zoekt op woorden in de tekst; het pad telt mee voor de volgorde |
| `persoonlijk_brein_schrijven` | `pad`, `inhoud` | Maakt een nieuwe notitie |
| `persoonlijk_brein_bewerken` | `pad`, `oud`, `nieuw`, `versie` | Vervangt één passage; een lege `nieuw` haalt haar weg |
| `voorkeur_voorstellen` | `voorkeur`, `reden` (mag weg) | Maakt een kaart voor een voorkeur |
| `identiteit_voorstellen` | `bestand`, `nieuw`, `oud` en `reden` (mogen weg) | Maakt een kaart voor `USER.md` of `SOUL.md`; hoofdletters in `bestand` maken niet uit |

- **FR-164** In de lijst staat altijd ook `dromen_chats_lezen`, ook met teamkennis uit. Buiten een ronde van dromen weigert het.
  (code; zie [dromen](../dromen/spec.md))
- **FR-055** De hulpmiddelen zijn alleen op dit apparaat bereikbaar (`127.0.0.1`), met een sleutel die bij elke start nieuw is.
  Zonder die sleutel is het antwoord `401`. (code)
- **FR-056** Een verzoek groter dan 2 MiB wordt geweigerd met `413` en een zin voor de AI. Die zin gaat altijd over delen, ook als
  de AI alleen een grote notitie wilde schrijven. (code)
- **FR-057** Een weigering door een regel is een Nederlandse zin. Bij de instructiebestanden zegt die zin welk voorstel de AI kan
  doen. (code)
- **FR-162** Een onverwachte fout wordt "Dat lukte niet: <melding>". Die melding komt van het systeem en kan technisch of Engels
  zijn. (code)
- **FR-058** Zonder My agent antwoorden ze: "Er is nog geen persoonlijk brein. De gebruiker maakt het aan bij Mijn agent." (code)
- **FR-059** Lezen gaat tot 512 KiB: "<pad> is te groot om in één keer te lezen." (code; reden van de grens niet vastgelegd)
- **FR-060** Lezen mag ook de vier instructiebestanden en bestanden in `.opencode/`. (code)
- **FR-061** Zoeken gebruikt woorden van twee of meer tekens, zonder onderscheid in hoofdletters. Zonder bruikbaar woord: "Geef een
  paar woorden om op te zoeken." (code)
- **FR-062** Zoeken geeft hoogstens 8 treffers met titel, pad en een fragment van 240 tekens. Alleen een woord dat in de tekst
  staat, telt; het telt zwaarder als het ook in de eerste 600 tekens of in het pad staat. Een woord dat alleen in het pad staat,
  geeft geen treffer. Niets gevonden: `Niets gevonden voor "<vraag>".` (code)
- **FR-063** Zoeken bekijkt ruim 5000 notities en slaat mappen met een punt vooraan, notities boven 512 KiB en links over. (code)
- **FR-064** Schrijven maakt alleen een nieuwe notitie, met de mappen die nodig zijn, en nooit over iets heen, ook niet als het
  bestand op hetzelfde moment ontstaat. Grens: 256 KiB, "Deze notitie is te groot; splits hem op." (code)
- **FR-065** Bestaat het bestand al: "<pad> bestaat al. Lees hem en gebruik persoonlijk_brein_bewerken." (code)
- **FR-066** Bewerken vraagt de versie die de AI las. Is de notitie intussen veranderd, dan wordt er niets geschreven. (code: de
  gebruiker kan in een ander programma typen, of een clouddienst bracht een wijziging)
- **FR-067** De oude passage moet precies één keer voorkomen; anders "De passage staat niet (meer) precies zo in de notitie." of "De
  passage staat er vaker in; neem meer tekst mee zodat hij uniek is." (code)
- **FR-161** Een lege nieuwe passage bij bewerken haalt de oude passage weg. Spaties en regeleinden aan de rand van de oude en de
  nieuwe passage tellen gewoon mee. (code)
- **FR-068** Schrijven of bewerken van een instructiebestand wordt geweigerd: "<pad> gaat mee in elke chat; stel een wijziging voor
  met …", met `voorkeur_voorstellen` voor `AGENTS.md` en `_meta/voorkeuren.md`, en `identiteit_voorstellen` voor `SOUL.md` en
  `USER.md`. (`voorkeuren-via-kaart`; voor `AGENTS.md` klopt de verwijzing niet, BG-28)
- **FR-069** Met teamkennis uit staan `breinen_lijst`, `brein_zoeken`, `brein_lezen` en `brein_delen` niet in de lijst; een aanroep
  krijgt "Teamkennis staat uit." ([teamkennis](../teamkennis/spec.md))

### H. Waar de hulpmiddelen bij mogen

- **FR-070** Een pad is relatief aan My agent. Leeg, absoluut of met een schijfletter: "Gebruik een pad binnen het brein, bijvoorbeeld
  _system/Index.md." (code)
- **FR-071** Een pad dat met `..` buiten de map komt: "Dit pad valt buiten het brein." Via een link: "Dit pad wijst naar buiten het
  brein." (code)
- **FR-072** Alleen Markdown: "Alleen Markdown-bestanden (.md)." (code)
- **FR-073** Niet lezen en niet schrijven in `.git`, de bijlagenmap `.opencode/openwork/inbox/`, en in de wortel `.obsidian`,
  `.trash` en `.logseq`: "Hier lees of schrijf je niet: deze map hoort niet bij de notities." (code)
- **FR-074** Niet schrijven in `.opencode`, `.claude` of `.agents`, en niet naar een `AGENTS.md`, `CLAUDE.md` of `CONTEXT.md`, op
  elke diepte: "Hier schrijf je niet: instellingen, skills, commando's en instructies voor de AI past alleen de gebruiker zelf aan."
  (`G116`: een eigen commando verving in een test het meegeleverde `/delen`)
- **FR-075** Niet schrijven in een map `_gedeeld`, op elke diepte, ook als die nog niet bestaat en ook met teamkennis uit: "In
  _gedeeld/ schrijf je niet: daar staat de teamkennis van een project." (code: zo'n map zou later als teamkennis gelezen worden)
- **FR-076** Bij de mappen van de engine, `_gedeeld` en de instructiebestanden helpen andere hoofdletters, onzichtbare tekens en
  punten of spaties aan het eind van een naam niet om een regel te omzeilen. Korte Windows-namen worden herkend voor `.opencode`
  (`OPENCO~1`), `.claude`, `.agents` en de vier instructiebestanden uit FR-027. De andere namen worden minder streng vergeleken
  (BG-35). (code: opmerking `M1` bij de punten uit `G116`)
- **FR-077** De AI kan elke andere map van My agent lezen; er zijn geen uitgesloten mappen. (`P52`)

### I. Een voorstel maken

- **FR-078** Een voorkeur zonder tekst wordt geweigerd: "Geef de voorkeur in één zin." (code)
- **FR-152** Een voorkeur boven 2000 tekens wordt zonder melding afgekapt. (code; reden van de grens niet vastgelegd)
- **FR-153** Een reden boven 1000 tekens wordt zonder melding afgekapt, bij een voorkeur en bij een wijziging van de identiteit.
  (code; reden van de grens niet vastgelegd)
- **FR-079** Een voorstel voor de identiteit geldt alleen `SOUL.md` of `USER.md`; anders "Kies SOUL.md of USER.md." (code)
- **FR-155** Een voorstel voor de identiteit zonder nieuwe tekst wordt geweigerd: "Geef de nieuwe tekst." (code)
- **FR-154** De nieuwe tekst van zo'n voorstel is hoogstens 8 KiB; anders "Dit voorstel is te lang; stel het in delen voor."
  (code: de tekst gaat in elke sessie mee)
- **FR-080** Vervangt het voorstel een passage, dan moet die op dat moment precies één keer in het bestand staan. (code)
- **FR-081** Een voorstel met hetzelfde bestand, dezelfde oude en dezelfde nieuwe tekst als een open voorstel geeft geen tweede kaart.
  (code: dromen kan dezelfde sessie nog eens lezen)
- **FR-082** De AI krijgt te horen dat het voorstel bij de gebruiker ligt en dat zij verder moet gaan zonder het zelf te schrijven.
  (code)
- **FR-083** Open voorstellen blijven bewaard na een herstart. Er is geen maximum en ze verlopen niet. (code; BG-15)
- **FR-084** `identiteit_voorstellen` werkt ook als dromen uit staat. (`S4`: anders kan de gebruiker deze bestanden alleen met de hand
  bijwerken)

### J. Beslissen en opslaan

- **FR-085** Alleen een beslissing van de gebruiker in de app voert een voorstel uit. De AI heeft er geen hulpmiddel voor.
  (`voorkeuren-via-kaart`)
- **FR-086** Een toegevoegde voorkeur wordt één regel `- <tekst>` direct onder `## Geleerd` in `_meta/voorkeuren.md`, nieuwste
  bovenaan. Bestaat die kop, dan worden overal in het bestand meer lege regels achter elkaar één lege regel. Ontbreekt de kop, dan
  komt hij onderaan; ontbreekt het bestand, dan begint het met `# Mijn voorkeuren`. (code)
- **FR-087** Een wijziging in de identiteit vervangt de passage, of komt na een lege regel onderaan als er geen oude passage is. Een
  ontbrekend bestand wordt gemaakt. (code)
- **FR-088** Staat de passage er niet meer precies één keer, dan is het antwoord `409 proposal_stale`, wordt er niets geschreven en
  vervalt het voorstel. (code: anders wijzigt de gebruiker iets anders dan hij zag)
- **FR-089** De tekst die de gebruiker op de kaart aanpaste, vervangt de voorgestelde tekst. (code)
- **FR-090** Weigeren haalt het voorstel weg en verandert geen bestand. Er wordt niet onthouden dat het is geweigerd. (code)
- **FR-091** Na akkoord telt de nieuwe tekst vanaf de volgende beurt. Hij komt in de geschiedenis: meteen als er geen sessie
  loopt, anders met de eerstvolgende vastlegging (FR-027 van [my-agent-opslag](../my-agent-opslag/spec.md)). (code)
- **FR-092** Wat de gebruiker zelf in deze bestanden wijzigt, telt gewoon, zonder kaart. (`voorkeuren-via-kaart`)

### K. De kaarten in de app

- **FR-093** Een voorkeurskaart heeft de titel "Add to your preferences", de reden van de AI of anders "Counts in every project after
  this · remove later from your agent", en de knoppen "Add", "Edit" en "Deny". (code)
- **FR-094** Een identiteitskaart heeft de titel "Update who you are" (`USER.md`) of "Update how your agent works" (`SOUL.md`), de
  regel "Counts in every session after this · edit later with your agent" met de reden ervoor, en de knoppen "Update", "Edit" en
  "Deny". (code)
- **FR-095** Vervangt het voorstel iets, dan toont de kaart "Now" (doorgehaald) en "Becomes"; anders "Added". (code: de gebruiker moet
  zien wat verdwijnt)
- **FR-096** "Edit" maakt de tekst bewerkbaar. Leeg opslaan kan niet. Er is geen knop om het bewerken af te breken. (code)
- **FR-097** Enter is akkoord en Escape is weigeren, alleen als de kaart zelf de focus heeft en zonder Cmd, Ctrl of Alt. (code: een
  toets hoort bij de kaart en nooit bij het hele venster)
- **FR-098** Tijdens het verwerken staan de knoppen uit. Mislukt het, dan verschijnt de fout bovenaan de werkplek en wordt de lijst
  opnieuw opgehaald. (code)
- **FR-099** In een sessie en op de pagina My agent zijn de meldingen "Added to your preferences", "USER.md updated", "SOUL.md
  updated" en "Denied". (code)
- **FR-160** Op Voor jou is de melding na akkoord "Added" bij een voorkeur en "Updated" bij een wijziging van de identiteit.
  (code)
- **FR-100** Op de pagina My agent staan alle open voorstellen. (code)
- **FR-101** In een sessie, in elk project, staat boven de composer één voorstel: het oudste. Het staat er niet zolang een
  toestemming of vraag open is. Een kaart over een gestopte opslag van het project van de sessie gaat voor: in het project My
  agent is dat My agent zelf, in een ander project de teamkennis van dat project **[VLAG UIT: `bonzaiworkTeamKnowledge`]**. Een
  gestopte My agent verdringt het voorstel in sessies van andere projecten niet. (code: eerst wat de AI tegenhoudt)
- **FR-102** Op Voor jou staat elk voorstel als compacte kaart, onderaan de volgorde, met "Add" of "Update", "Deny" en de link
  "My agent", zonder "Edit" en zonder oude tekst. ([voor-jou](../voor-jou/spec.md))
- **FR-103** Een nieuw voorstel is binnen ongeveer 5 seconden te zien in een sessie en op de pagina, en binnen ongeveer 10 seconden op
  Voor jou. (code)
- **FR-104** Een voorstel voor een bestand dat de app niet kent, wordt weggelaten en nooit als voorkeur getoond. (code)

### L. Vóór elke beurt, en de vangrail van de engine

- **FR-105** Vóór elk bericht, in elk project, ververst de server de instructies. (code)
- **FR-163** Vóór dat bericht legt de server ook eigen wijzigingen van de gebruiker in My agent vast, behalve als er al een andere
  sessie loopt in My agent of in een map daarin, of als de engine niet op tijd zegt wat er loopt. Dan wordt er niets vastgelegd en
  komen die wijzigingen later onder de titel van een sessie. (code: zo staat wat de gebruiker typte gewoonlijk niet onder de titel
  van een sessie, en wordt er niets bijgewerkt terwijl een sessie schrijft; BG-32 van
  [my-agent-opslag](../my-agent-opslag/spec.md))
- **FR-106** Daarop wacht hij hoogstens 5 seconden; daarna gaat de beurt door. De instructies worden ook ververst als die tijd om
  is of als het vastleggen geblokkeerd eindigt. Alleen bij een onverwachte fout slaat dit bericht het verversen over, en telt wat
  er al stond. (code; reden van 5 seconden niet vastgelegd)
- **FR-107** Alleen `team_context_blocked` houdt een bericht tegen; elke andere fout bij het voorbereiden niet. (code: een beurt met
  teamkennis die uit hoort te staan mag niet doorgaan)
- **FR-108** Schrijft een sessie vanuit een ander project in My agent, dan wordt dat onder de titel van die sessie vastgelegd. Bij
  een subtaak is dat de titel van de sessie erboven; zonder titel staat er "Chat". (code)
- **FR-109** De engine weigert de gewone hulpmiddelen: git in de shell, bewerken in `.git`, van `opencode.json` en van
  `_meta/voorkeuren.md`, en lezen en bewerken in My agent vanuit een ander project. (`voorkeuren-via-kaart`, `sync-is-code`)
- **FR-110** `HARNESS/` en `_system/` van My agent zijn vanuit elk project wel te lezen met de gewone hulpmiddelen, niet te schrijven.
  (`G122`: de router stuurt de AI erheen, en zonder deze regel stopte zij)
- **FR-111** Dit is een vangrail en geen slot: de shell komt erlangs. De volledige lijst staat in
  [engine-en-toegang](../engine-en-toegang/spec.md). (`G56`, `G63`)

### M. De pagina My agent

- **FR-112** De pagina staat op `#/brein` en heet "My agent". Ingangen: het gebruikersmenu ("My agent"), het commandopalet ("Go to your
  agent"), het project My agent ("Preferences and skills"), de app-instellingen ("Open") en de link "My agent" op een voorstelkaart.
  In de zijbalk staat geen eigen regel. (`C5`)
- **FR-113** De kop heeft "Sessions and files" en "New session". (code)
- **FR-157** "New session" is de hoofdknop, behalve als er een voorstel open staat of My agent aandacht vraagt. (code: de kaart
  die op de gebruiker wacht, gaat voor)
- **FR-114** De volgorde is: stand, aandachtskaart, standregels, voorstellen, "Sessions", "Preferences", "For you and Tasks",
  "Skills", persoonlijke connecties, "History", "Private", "Technical details". (code)
- **FR-115** "Sessions" toont hoogstens 5 sessies, nieuwste eerst, zonder subtaken en gearchiveerde. Automatische sessies van My agent
  staan ertussen. Leeg: "No sessions with your agent yet. Choose New session to start one." (code)
- **FR-116** "Preferences" toont "Your preferences" met "Open" als `_meta/voorkeuren.md` bestaat, en opent het alleen om te lezen;
  anders de zin uit US-7, scenario 4. De pagina zoekt het in de bestandenlijst van het project, tot 20.000 bestanden. Alleen Files
  en Recent files laten het weg als systeembestand (FR-125). (code)
- **FR-117** "For you and Tasks" heeft één rij, "Tasks, mail and daily rounds", die naar die groep in de app-instellingen gaat. (`C5`:
  één naam, en de rondes staan ergens anders)
- **FR-118** "Skills" staat er alleen als de server commando's en skills levert. Zie
  [werkwijzen-en-skills](../werkwijzen-en-skills/spec.md).
- **FR-119** **[VLAG UIT: `bonzaiworkPersonalConnections`]** Persoonlijke connecties staan er alleen met die vlag aan. Zie
  [personal-connections](../personal-connections/spec.md).
- **FR-120** "Private" toont "Own storage" met "None; everything stays on this computer". **[VLAG UIT]** Met eigen opslag aan is
  er te koppelen. Zie [my-agent-opslag](../my-agent-opslag/spec.md). (`OV-01` van [teamkennis](../teamkennis/spec.md))
- **FR-121** "Technical details" is dichtgeklapt en toont het volledige pad van de map, met een knop om haar te openen waar de desktop
  dat kan. (code)
- **FR-122** **[OP SLOT]** Zonder ondersteuning in de server staat er één rij op slot: "These features require a newer version of
  the app." (code)
- **FR-158** Op een alleen-lezen apparaat zijn eigen opslag, eigen skills, persoonlijke connecties en terugzetten in "History"
  niet te wijzigen. De knoppen op de voorstelkaarten blijven aan (BG-13). (code)

### N. My agent als project

- **FR-123** Overal in de app heet dit project "My agent", ook al is de opgeslagen naam `Mijn agent`. (`V3-2`)
- **FR-124** De tabbladen "Members" en "Links" zijn er niet; hun adres toont Sessions. (`A19` in [de werklijst van fase
  7](../../to-do/delen-op-verzoek-fase7/werklijst.md): My agent is van één persoon)
- **FR-125** Files en Recent files tonen geen bestanden onder `10 Projects/` en geen systeembestanden: alles in `_system`, `HARNESS`
  of `_meta`, en `AGENTS.md`, `USER.md` en `SOUL.md`. (code: die horen bij de projecten, of zijn van de app)
- **FR-126** In de instellingen van dit project ontbreken: naam, klant, zichtbaarheid, archiveren, verwijderen, mappen buiten het
  project, andere projecten raadplegen, skills en teamkennis. (`A19` in [de werklijst van fase
  7](../../to-do/delen-op-verzoek-fase7/werklijst.md), `C5`)
- **FR-156** Wel in die instellingen staan: uiterlijk, beschrijving, map, exporteren, instructies en model, en de groep "Access"
  met de Bonzai Key, "Usage", "What your agent may do" en "Connections". (code)
- **FR-127** De instructies die de gebruiker daar bewerkt, zijn de `AGENTS.md` van My agent en gelden dus in elke sessie. (code; het
  scherm zegt dat niet, BG-27)
- **FR-128** Het commando om te delen is er niet. (code: My agent deelt met niemand)
- **FR-129** My agent staat niet in de zijbalk, op Projects, in de projectwisselaar (behalve als je er al bent) of in het palet
  als project. (`B1` in [`ui-ux-overhaul.md`](../../ui-ux-overhaul.md): hij hoort bij de persoon en is geen project)
- **FR-130** Sessies van My agent staan niet in Recent sessions en Sessions; een open sessie blijft als tabblad bereikbaar.
  (`sessies-van-mijn-agent`, voorlopig: automatische rondes draaien in hetzelfde project)
- **FR-131** Een open beslissing van My agent staat op zijn projectpagina boven de composer, met hoogstens 5 kaarten en de rest achter
  "Show N more". (code)

### O. De app-instellingen

- **FR-132** De groep "My agent" (`#/instellingen/breinen`) heeft één rij "My agent" met een knop om de map te openen en "Open" naar
  de pagina. Het pad staat er niet. (code: "Open" brengt je er)
- **FR-133** **[VLAG UIT: `bonzaiworkTeamKnowledge` of `bonzaiworkPersonalRemote`]** Alleen met een van die vlaggen staan daar
  naam en e-mailadres voor wat de gebruiker deelt. Er wordt niets vooraf ingevuld. Zie [teamkennis](../teamkennis/spec.md).
  (`OV-01` daar)

### P. Meldingen

- **FR-134** De stand is in de eerste release "Only on this computer", of "Action needed" als het lokaal vastleggen zelf misgaat.
  "Read-only" komt alleen voor bij een eigen plek online die niet te beschrijven is **[VLAG UIT]**. (`OV-01` van
  [teamkennis](../teamkennis/spec.md))
- **FR-135** De foutkaart heet "Updating stopped", met één zin per oorzaak en anders "Could not update it. Try again." De tekst van de
  server staat alleen achter "Technical details". (code)
- **FR-136** Kan de agent het in de notities oplossen, dan is "Ask your agent" de hoofdknop. (code: dan is de agent wat helpt)
- **FR-137** **[VLAG UIT]** "Restore", "Retry", de kaart bij een conflict en de regel onder een beurt ("Saved in your own files")
  zijn er alleen met eigen opslag aan. Zie [my-agent-opslag](../my-agent-opslag/spec.md). (`OV-01` van
  [teamkennis](../teamkennis/spec.md))
- **FR-138** Kon het bestand met voorstellen bij de start niet gelezen worden, dan gaat het opzij, begint de lijst leeg en staat
  er op Voor jou een kaart die met "Seen" te sluiten is. (`G82`, `G89`; in de tests heet dit `R1`)
- **FR-139** Kan de server dat bestand niet opzij zetten, dan schrijft hij het deze looptijd niet meer en staat er "Changes are
  not saved": "Bonzai cannot save preference proposals right now. Anything you decide now will be lost. Restart the app. If this
  message stays, ask your administrator for help." (`G82`, `G89`: anders gaat een lege lijst over de oude heen)
- **FR-140** Een sessie met een vaste opdracht krijgt het startmodel van het project en een titel, opent en verstuurt de opdracht
  meteen. (code)

### Q. De demo

- **FR-141** **[DEMO]** De demo toont My agent met teamkennis, eigen opslag en persoonlijke connecties aan; de vlag
  `bonzaiworkRootChats` kent de demo niet. Voorstellen verschijnen met `?brein=voorkeur` en `?brein=dromen`; een beslissing
  haalt daar alleen de kaart weg en schrijft niets. Zie [frontend-contract-en-demo](../frontend-contract-en-demo/spec.md).
- **FR-142** De demo weigert hetzelfde als de echte app: My agent is er niet los te koppelen, te verwijderen of te archiveren, en
  een tweede is niet mogelijk. (code)

### R. Schakelaars en het sjabloon bijwerken

- **FR-143** Er is geen schakelaar voor My agent, de voorstellen of de hulpmiddelen. (code; reden niet vastgelegd)
- **FR-144** Met `BONZAIWORK_HARNESS=0` levert de server geen agent, commando's en skills van BonzaiWork, en geeft hij ook eigen
  commando's niet door. Het sjabloon, de instructies en eigen skills blijven. Ligt My agent in de thuismap, dan vindt de engine
  eigen commando's nog zelf. (code)
- **FR-159** Met `BONZAIWORK_HARNESS=0` gebruiken sessies de standaardagent van de engine. `SOUL.md` gaat dan alleen als
  instructie mee en is niet de opdracht van de agent. (code)
- **FR-145** Met `BONZAIWORK_DREAMING=0` is dromen uit voor de hele installatie; voorstellen blijven werken. (`S4`)
- **FR-146** Een bouwer haalt het sjabloon op met één commando dat commit en datum vastlegt, en binaire bestanden, onveilige namen en
  tekst die geen UTF-8 is weigert. (code)
- **FR-147** Werkafspraak, geen gedrag van de app: voor een commit leest de bouwer de verschillen na, want de bron is privé en
  deze repository en elke build zijn openbaar. (code)

## 8. Niet-functionele eisen

De kolom rechts noemt de tests die er zijn. Voor dit document zijn ze gelezen en niet gedraaid, behalve die over het sjabloon (§10).

| Nr | Eis | Hoe het bewaakt wordt |
|---|---|---|
| **NFR-01** | **Van de gebruiker.** My agent is een gewone map met Markdown, leesbaar en te wijzigen zonder BonzaiWork. (`S3`) | Door de opzet: er is geen eigen bestandsvorm. Geen eigen test gevonden |
| **NFR-02** | **Op dit apparaat.** In de eerste release verstuurt dit onderdeel niets naar een opslag of een team. De tekst van de instructies gaat wel mee naar het model dat de sessie gebruikt. (`OV-01` van [teamkennis](../teamkennis/spec.md); code) | Vlaggen die standaard uit staan; `packages/bonzaiwork-server-hooks/test/server-hooks.test.ts` toetst die stand, `live/index.test.ts` dat er geen verzoek naar team- en opslagroutes gaat |
| **NFR-03** | **Geen verlies.** De hulpmiddelen en het sjabloon schrijven nooit over een bestaand bestand heen zonder de inhoud ervan te controleren. (code; de smalle uitzonderingen staan in BG-12 en BG-21) | `personal.test.ts` (versie en bestaand bestand), `personal-brain-template.test.ts` |
| **NFR-04** | **Geen stille verandering.** Geen hulpmiddel van My agent kan een instructiebestand wijzigen zonder beslissing van de gebruiker. (`voorkeuren-via-kaart`; de grens hiervan staat in BG-01) | `personal.test.ts` ("de instructiebestanden alleen via een voorstel"), `dream.test.ts` |
| **NFR-05** | **Beperkt tot de gebruiker.** Het bestand met voorstellen is alleen leesbaar voor de gebruiker van de computer (rechten `0600`). (code) | De rechten worden bij elke keer schrijven gezet. Geen eigen test gevonden; op Windows **[NIET GEMETEN]** |
| **NFR-06** | **Vertraging.** Het bijwerken van My agent houdt een bericht hoogstens 5 seconden op. Een nodige herbouw van de engine (hoogstens ongeveer 10 seconden) en een pauze van een halve seconde na gewijzigde instructies komen daar bovenop. (code) | `server-hooks.test.ts` toetst de tijdslimiet; de echte wachttijd is **[NIET GEMETEN]** |
| **NFR-07** | **Zonder internet.** Ontstaan, instructies, hulpmiddelen en voorstellen werken zonder verbinding. Alleen het model vraagt er een. (`S3`) | Door de opzet: het sjabloon en git zitten in de build. Geen eigen test gevonden |
| **NFR-08** | **Toegankelijk.** Kaarten zijn met het toetsenbord te beantwoorden en hebben een eigen naam voor schermlezers: "Proposal for your preferences", "Proposal for who you are", "Proposal for how your agent works". (code) | Geen test van deze kaarten gevonden |
| **NFR-09** | **Taal.** De app is Engels. Regels, hulpmiddelen en weigeringen voor de AI zijn Nederlands. Het sjabloon is Engels. (`V3-2`; dat het sjabloon Engels is: reden niet vastgelegd) | Geen eigen test gevonden; bekende afwijking: BG-16 |
| **NFR-10** | **Fouten blijven klein.** Kan dit onderdeel niet starten, dan blijven de modellen werken. (code) | Door de opzet: elk onderdeel van de server start los. Geen eigen test gevonden |

## 9. Kernbegrippen en toestanden

### Waar wat staat

| Wat | Waar | Van wie |
|---|---|---|
| Notities, instructiebestanden, projecten | De map van My agent, standaard `~/BonzaiWork/Mijn agent` | De gebruiker |
| Voorkeuren | `_meta/voorkeuren.md` in die map | De gebruiker; de server voegt toe na akkoord |
| Open voorstellen | `proposals.json` in de app-map | BonzaiWork |
| Lijst van My agent en teamkennis | `brains.json` in de app-map | BonzaiWork ([my-agent-opslag](../my-agent-opslag/spec.md)) |
| Geschiedenis | `history/` in de app-map | BonzaiWork |
| Meegeleverde agent en commando's | `harness/` in de app-map | BonzaiWork |

### Toestanden van My agent

| Toestand | Hoe je er komt | Wat er dan geldt |
|---|---|---|
| Bestaat niet | Verse installatie, of de lijst is verloren zonder goede kopie | Alleen de regels van de app; de meegeleverde opdracht; hulpmiddelen weigeren; de eerste start is nodig |
| Gemaakt, niet geregistreerd | De eerste start stopte halverwege | Een volgende poging registreert dit project |
| Actief | Geregistreerd, bij de start gevonden, of terug in de lijst van de server | Alles in deze specificatie |
| Gesloten | De server kent het project even niet | Niets gewist; gaat verder als het terug is |
| Opnieuw begonnen | De map was leeg toen de server My agent actief maakte: bij de start, bij registreren of na "Gesloten" | Sjabloon terug, oude notities niet, geschiedenis wel |

### De stand in de app

| Stand | Tekst | In de eerste release |
|---|---|---|
| `local_only` | "Only on this computer" | ja, de gewone stand |
| `error` | "Action needed" | ja, bij een lokaal probleem |
| `read_only` | "Read-only" | nee **[VLAG UIT]**: alleen als een eigen plek online alleen te lezen is |
| `synced`, `syncing`, `behind`, `ahead`, `offline`, `conflict` | "Updated …", "Sharing", "N new changes from the team", "N changes not shared yet", "No connection", "Action needed" | nee **[VLAG UIT]** |

### Een voorstel

| Van | Gebeurtenis | Naar |
|---|---|---|
| – | De AI stelt iets voor | Open |
| – | De AI stelt hetzelfde nog eens voor | Geen nieuw voorstel |
| Open | "Edit" | In bewerking, alleen op dit scherm; na herladen weg |
| Open, in bewerking | "Add", "Update" of Enter | Geschreven; de kaart is weg |
| Open, in bewerking | "Deny" of Escape | Weg; er verandert niets |
| Open | Akkoord, maar de passage is veranderd | Vervallen; er verandert niets |
| Open | De app start opnieuw | Open |

### Een beurt

Bericht sturen → eigen wijzigingen vastleggen, als er geen andere sessie in My agent of een map daarin loopt (FR-163; hoogstens
ongeveer 5 seconden) → instructies verversen → de AI werkt → stil → na 15 seconden rust vastleggen onder de titel van de sessie →
instructies verversen. Loopt er wel een andere sessie, dan blijven eigen wijzigingen liggen en komen ze mee onder de titel van een
sessie.

## 10. Succescriteria

Geen van deze criteria is in een draaiende app gemeten voor dit document. De kolom "Stand" zegt wat er wel is. Voor dit document
slaagden alleen de drie tests over de inhoud van het sjabloon (25 december 2026). De andere tests zijn gelezen maar konden hier niet
draaien, omdat de pakketten niet geïnstalleerd waren.

| Nr | Criterium | Stand |
|---|---|---|
| SC-01 | Na een verse eerste start staan alle 48 sjabloonbestanden in de map, byte voor byte gelijk | Test geslaagd voor een lege map; de hele eerste start **[NIET GEMETEN]** |
| SC-02 | Een regel in elk van de vier instructiebestanden is in twee verschillende projecten in de eerstvolgende beurt zichtbaar voor de AI | Test aanwezig voor de samenstelling; met een echt model **[NIET GEMETEN]** |
| SC-03 | `AGENTS.md` staat precies één keer in de instructies, met My agent binnen en buiten de thuismap | Test aanwezig, niet gedraaid |
| SC-04 | Geen van de vier instructiebestanden verandert door een hulpmiddel van My agent; elke poging geeft een weigering | Test aanwezig, niet gedraaid |
| SC-05 | Alle schrijfpogingen naar `.opencode`, `.claude`, `.agents`, `_gedeeld` en instructiebestanden worden geweigerd, ook met andere letters en korte Windows-namen | Test aanwezig, niet gedraaid; op Windows zelf **[NIET GEMETEN]** |
| SC-06 | Een wijziging van de gebruiker tussen lezen en bewerken blijft altijd staan | Test aanwezig, niet gedraaid; op precies hetzelfde moment niet gegarandeerd (BG-21) |
| SC-07 | Van tien voorkeuren die een gebruiker in een sessie noemt, verschijnt er voor elke een kaart | **[NIET GEMETEN]**: hangt van het model af |
| SC-08 | Een verslag maken vanuit een project lukt zonder dat de AI stopt op een ontbrekende werkwijze | Vijf proeven op macOS (`G122`); de vijfde slaagde met één model |
| SC-09 | De extra wachttijd vóór een bericht is in een gewone My agent niet te merken | **[NIET GEMETEN]** |
| SC-10 | Een gebruiker vindt binnen een minuut waar zijn voorkeuren staan | **[NIET GEMETEN]** |

## 11. Randgevallen

| Nr | Geval | Wat er gebeurt |
|---|---|---|
| RG-01 | My agent staat in een map van een clouddienst | Mag. BonzaiWork voegt er dan nooit een eigen opslag aan toe **[VLAG UIT]**; zie [my-agent-opslag](../my-agent-opslag/spec.md) |
| RG-02 | De thuismap zelf is My agent | De engine vindt `AGENTS.md` dan niet zelf; de server geeft hem mee |
| RG-03 | Afkappen valt midden in een teken | Het halve teken gaat weg |
| RG-04 | De instructies zijn samen groter dan 32 KiB, maar het deel van de server niet | Er wordt niets afgekapt |
| RG-05 | `_meta/voorkeuren.md` bestaat, maar zonder `## Geleerd` | De kop komt onderaan, met de voorkeur eronder |
| RG-06 | Een voorkeur met regeleinden | Wordt één regel |
| RG-07 | De gebruiker maakt het tekstveld leeg | "Add" of "Update" staat uit |
| RG-08 | Twee voorstellen voor dezelfde passage | Het eerste akkoord verandert de passage; het tweede vervalt |
| RG-09 | Er lopen drie sessies als de AI in My agent schrijft | De wijziging telt voor elke lopende sessie; de titel in de geschiedenis kan de verkeerde zijn (BG-25) |
| RG-10 | Een subtaak schrijft in My agent | Telt onder de titel van de sessie erboven; zonder titel "Chat" (FR-108) |
| RG-11 | De gebruiker wijzigt iets via de app (een taak afvinken, een eigen skill, een nieuw project) terwijl er een sessie loopt | Wordt vastgelegd zodra alles stil is: als "Eigen wijzigingen", of onder de titel van de sessie als die zelf in My agent liep of schreef (FR-027 van [my-agent-opslag](../my-agent-opslag/spec.md)) |
| RG-12 | Een notitie heet `agents-overleg.md` | Gewoon te schrijven; alleen de exacte namen zijn dicht |
| RG-13 | Zoeken op een woord dat alleen in `.obsidian` staat | Niets gevonden; die map telt niet mee |
| RG-14 | Het project My agent ontbreekt in de lijst, maar My agent zelf niet | De pagina staat er zonder knoppen in de kop, standregels en sessies |
| RG-15 | Een adres `#/p/<id>/brein` van My agent | Toont de projectinstellingen, groep Project |
| RG-16 | De pagina wordt geopend vóór de eerste start klaar is | De app gaat naar het welkomscherm ([onboarding](../onboarding/spec.md)) |
| RG-17 | De server meldt niet welke vlaggen aan staan | De app houdt ze uit en vraagt vóór een bericht ook geen bijwerking |
| RG-18 | De gebruiker gooit `CLAUDE.md` of een andere sjabloonnotitie weg | Komt niet terug |
| RG-19 | Een model kent alleen het hulpmiddel `patch` | Een patch in de projectmap werkt; voor de rest gebruikt het de hulpmiddelen van My agent (`G122`) |
| RG-20 | De gebruiker wijzigt een notitie in een ander programma terwijl er een sessie in My agent of een map daarin loopt | Komt in dezelfde wijziging als het werk van de AI, onder de titel van de sessie. De server ziet het verschil niet (FR-018 van [my-agent-opslag](../my-agent-opslag/spec.md)) |
| RG-21 | De AI geeft bij bewerken een lege nieuwe passage | De oude passage gaat weg (FR-161) |

## 12. Bekende grenzen

| Nr | Grens | Gevolg | Stand |
|---|---|---|---|
| **BG-01** | In een sessie in My agent zelf houdt niets het gewone bewerkhulpmiddel tegen bij `SOUL.md`, `USER.md` en `AGENTS.md`. De shell komt langs elke regel | De belofte "alleen via een kaart" leunt daar op de instructietekst | Bekend; een regel op `AGENTS.md` zou elk project raken (`voorkeuren-via-kaart`) |
| **BG-02** | De AI kan zonder kaart `HARNESS/vault/` en `_system/Registry.md` wijzigen (`G117`) | Gelezen tekst kan zo blijvend in een werkwijze komen | Voorlopig aanvaard ([besluit](../../kennisbank/knowledge/besluiten/breinen/werkwijzen-via-tekst-van-de-ai.md)); OV-08 |
| **BG-03** | Het gewone schrijfhulpmiddel kan in `.opencode/` schrijven (`G56`, `G116`) | Op de standaardplek laadt de engine dat zelf, en een eigen commando wint van een meegeleverd commando met dezelfde naam | Bekend; dichtzetten sluit ook eigen skills maken af |
| **BG-04** | De sleutel waarmee de app beslissingen verstuurt, staat in een bestand dat elk programma van dezelfde gebruiker kan lezen (`G63`) | Een AI met de shell kan een voorstel zelf goedkeuren | Bekend |
| **BG-05** | De server maakt een waarschuwing als de instructies te groot zijn; de app toont die nergens | De gebruiker weet niet dat zijn instructies worden afgekapt. Alleen de AI leest het | Fout in de app; OV-01 |
| **BG-06** | Het sjabloon spreekt de app tegen: het vraagt `validate.py` te draaien, taken in een taakbeheerder te zetten, en noemt een "parent vault" en een proef (`G110`) | De AI krijgt in elke sessie twee opdrachten die elkaar tegenspreken | Open; moet volgens `G110` vóór de livegang weg; OV-03 |
| **BG-07** | De korte `SOUL.md` van het sjabloon (een paar algemene regels over de map en over voorstellen) vervangt de hele meegeleverde opdracht, en staat daarnaast nog eens in de instructies | Aanwijzingen als "verzin geen mensen, data of afspraken" en "sluit af met wat je veranderde" krijgt de AI in een gewone installatie niet uit die opdracht | Of dit bedoeld is, is niet vastgelegd; OV-02 |
| **BG-08** | Nergens in het sjabloon staat dat de agent Nederlands spreekt | Het besluit zegt van wel ("via `SOUL.md`"); hooguit volgt het uit de Nederlandse regels | Niet uitgevoerd; OV-04 |
| **BG-09** | Een bestaande My agent krijgt nooit een nieuw sjabloon | Fouten uit een oud sjabloon blijven bij bestaande gebruikers staan | Zo besloten (`S3`) |
| **BG-10** | De kopie van het sjabloon is met de hand aangepast na de vastgelegde commit (`G27`, `G110`) | Opnieuw ophalen haalt die aanpassing weg | Open tot de bron dezelfde wijziging heeft |
| **BG-11** | Een voorstel gaat weg vóórdat er geschreven wordt. Zonder My agent is het antwoord op akkoord toch "gelukt" | Mislukt het schrijven, dan zijn voorstel en wijziging allebei weg | Fout in de code; OV-05 |
| **BG-12** | Een bestand met voorkeuren dat er is maar niet te lezen is, telt als "ontbreekt" | De eerstvolgende toegevoegde voorkeur schrijft een nieuw bestand over de oude voorkeuren heen; de geschiedenis heeft de vorige versie als die was vastgelegd | Fout in de code; OV-05 |
| **BG-13** | Op een alleen-lezen apparaat kan de AI met haar hulpmiddelen toch schrijven, en staan de knoppen op de kaarten aan, terwijl de server een beslissing weigert | Alleen-lezen geldt hier maar half | Niet vastgelegd of dit bedoeld is; OV-06 |
| **BG-14** | Een weigering wordt niet onthouden, en "Add", "Update" en "Deny" hebben geen Undo | Hetzelfde voorstel kan terugkomen; een vergissing herstel je in het bestand of via de geschiedenis | Bekend |
| **BG-15** | Open voorstellen hebben geen maximum en verlopen niet; te lange voorkeuren worden stil afgekapt | De lijst kan vollopen | Bekend |
| **BG-16** | De app kent `proposal_stale` niet | De gebruiker leest een Nederlandse zin in een Engelse app | Bekend: [`ui-v3.md`](../../ui-v3.md) zegt dat de breinen nog enkele zinnen in het Nederlands schrijven |
| **BG-17** | Op Voor jou staat een wijziging in `USER.md` of `SOUL.md` zonder de oude tekst | De gebruiker kan akkoord geven zonder te zien wat verdwijnt | OV-10 |
| **BG-18** | Toestemmingen, vragen, mislukte sessies, routines en de foutkaart van My agent staan niet op Voor jou | Een sessie in My agent kan ongemerkt wachten | Afgeleid uit de code; niet vastgelegd of het bedoeld is; OV-09 |
| **BG-19** | Mislukt het laden van de lijst, dan blijft de pagina My agent grijze vlakken tonen | Geen melding en geen knop om het opnieuw te proberen | Fout in de app |
| **BG-20** | Zonder beschikbaar model doet een sessie met vaste opdracht niets, zonder melding. Bij samenvoegen **[VLAG UIT]** staat er toch "Merging started" | De knop lijkt stuk | Fout in de app |
| **BG-21** | Tussen het controleren van de versie en het schrijven zit geen slot, en bewerken toetst de grens van 256 KiB niet | Een wijziging in precies dat ogenblik kan verloren gaan; een notitie kan groter groeien dan de AI kan lezen | Afgeleid uit de code |
| **BG-22** | Alleen de app weigert het verwijderen van het project My agent; de server weigert alleen loskoppelen | Een verzoek buiten de app om kan het project uit de lijst halen | Afgeleid uit de code |
| **BG-23** | De link "Open My agent" op de kaart "Updating stopped" boven de composer opent de projectinstellingen en niet de pagina My agent. Op Voor jou staat die kaart niet (BG-18) | De gebruiker komt op de verkeerde plek | Fout in de app; ook BG-05 van [my-agent-opslag](../my-agent-opslag/spec.md) |
| **BG-24** | Zoeken is letterlijk op woorden en leest bij elke vraag alle notities | Geen synoniemen; bij veel notities trager en boven ongeveer 5000 onvolledig | Bekend |
| **BG-25** | Lopen er meer sessies, dan kan een schrijfactie onder de verkeerde titel in de geschiedenis staan (`G12`) | De geschiedenis wijst naar de verkeerde sessie | Bekend |
| **BG-26** | Op Windows ziet de controle op `_gedeeld` een bijzondere schrijfwijze niet (`G120`), en de engine ziet een korte naam voor het voorkeurenbestand mogelijk niet (`G119`) | Een regel kan daar te omzeilen zijn | **[NIET GEMETEN]** op Windows |
| **BG-27** | De instructies van het project My agent gelden in elke sessie, maar het scherm zegt dat niet. `USER.md` en `SOUL.md` zijn in de app nergens te openen | De gebruiker wijzigt meer dan hij denkt, en kan zijn identiteit alleen via de AI of een ander programma zien | OV-11 |
| **BG-28** | Bij `AGENTS.md` verwijst de weigering naar `voorkeur_voorstellen`, dat een ander bestand wijzigt | De AI heeft geen weg om een wijziging in `AGENTS.md` voor te stellen | OV-11 |
| **BG-29** | My agent is niet naar een andere map te verplaatsen (`B14`) | Wie de map verhuist, begint opnieuw met een lege | Bouwen als het nodig blijkt; OV-07 |
| **BG-30** | Het overzicht in de projectinstellingen toont voor My agent nog een rij voor klant en skills. De kop "Skills" op de pagina is kleiner dan de andere | Rijen die nergens over gaan; rommelig beeld | Fout in de app |
| **BG-31** | De regels voor de AI noemen "Agent" en "Mijn agent"; de app zegt "My agent" | De AI kan een naam gebruiken die de gebruiker niet ziet | Verouderd |
| **BG-32** | De app zegt nergens dat de AI elke map in My agent kan lezen, en dat je iets privé erbuiten bewaart (`P52`) | De gebruiker kan iets gevoeligs in de map zetten zonder dat te weten | Open voor de UX-expert; ook OV-04 van [my-agent-opslag](../my-agent-opslag/spec.md) |
| **BG-33** | Bij eigen opslag **[VLAG UIT]** zeggen de standen "Sharing", "not shared yet" en "from the team", terwijl My agent met niemand deelt | Verkeerde indruk | Ook OV-10 van [my-agent-opslag](../my-agent-opslag/spec.md) |
| **BG-34** | "Preferences" toont "No preferences saved yet. Ask your agent to remember what you prefer." ook zolang de bestandenlijst laadt en als dat mislukt. "Sessions" toont "No sessions with your agent yet. Choose New session to start one." ook als het laden mislukt | De gebruiker denkt dat zijn voorkeuren of sessies weg zijn | Fout in de app |
| **BG-35** | `.git`, de bijlagenmap, `.obsidian`, `.trash` en `.logseq` worden alleen zonder onderscheid in hoofdletters vergeleken: niet op onzichtbare tekens, een punt of spatie aan het eind of een korte Windows-naam. Korte Windows-namen van `CLAUDE.md`, `CONTEXT.md` en een `AGENTS.md` in een submap worden ook niet herkend | Een hulpmiddel kan op een schijf die zulke namen gelijk leest mogelijk toch in zo'n map of bestand komen | Afgeleid uit de code; op Windows **[NIET GEMETEN]** |

## 13. Waar de bronnen elkaar tegenspreken, en wat deze specificatie aanhoudt

| Nr | Tegenspraak | Aangehouden |
|---|---|---|
| **K1** | [App in het Engels](../../kennisbank/knowledge/besluiten/functies/app-in-het-engels.md) (V3-2) en README V3 zeggen dat de agent Nederlands spreekt via `SOUL.md`. Het meegeleverde `SOUL.md` is Engels en zegt niets over taal | De code (BG-08) |
| **K2** | De inventaris zegt dat de gebruiker een melding krijgt als de instructies te groot zijn. De server maakt die zin, de app gebruikt hem niet | De code (BG-05) |
| **K3** | Een opmerking in de app zegt dat dezelfde kaart over een gestopte My agent ook op Voor jou staat. De code laat op Voor jou alles weg van een project dat niet in de zijbalk staat, en daar staat My agent nooit | De code (BG-18); [my-agent-opslag](../my-agent-opslag/spec.md) (BG-31) zegt hetzelfde |
| **K4** | Een opmerking in de code zegt dat een sessie het nieuwste voorstel toont. Het is het eerste van de lijst, dus het oudste | Wat de code doet (FR-101) |
| **K5** | Het sjabloon laat de AI `validate.py` draaien; de regels van de app verbieden het | De regels van de app (FR-035) |
| **K6** | Het sjabloon zet taken in een taakbeheerder; de app gebruikt afvinkregels | De regels van de app (FR-043) |
| **K7** | README P3 noemt een "kiezer" voor de agent en de namen "Agent" en "Mijn agent"; de inventaris noemt de agent "kiesbaar in elk project" | V3-5 en V3-2: één agent, geen keuze, "My agent" |
| **K8** | [Een begrip agent](../../kennisbank/knowledge/besluiten/functies/een-begrip-agent.md) (A1) heet bovenaan `genomen`, maar de tekst zegt vervangen | Vervangen voor de namen; de twee pagina's (C5) gelden nog |
| **K9** | [`frontend-contract.md`](../../frontend-contract.md) §7.5 beschrijft voorstellen alleen als voorkeuren, zonder `file`, `replaces` en `proposal_stale` | De code (FR-080, FR-088) |
| **K10** | [Skills uit de app](../../kennisbank/knowledge/besluiten/breinen/skills-uit-de-app.md) noemt `BONZAIWORK_MANAGED_SKILLS=0` | De code: `BONZAIWORK_HARNESS=0` |
| **K11** | README P1 zegt dat eigen skills in de geschiedenis meegaan | De code: ze blijven op het apparaat; zie [my-agent-opslag](../my-agent-opslag/spec.md) |
| **K12** | Oudere plannen beschrijven My agent als keuze, met een bestaande notitiemap, uitgesloten mappen en loskoppelen | Vervangen (`V1`, `S1`, `P52`, `B14`) |
| **K13** | De router zegt "Load both at session start" over `SOUL.md` en `USER.md` | Overbodig: ze staan al in elke sessie (FR-027) |
| **K14** | De README van het serverpakket zegt dat dit onderdeel de soorten `personal` en `project` kent | De code: `personal` en `shared` |

## 14. Open vragen

Alles in dit hoofdstuk is **[OPEN]**: de eigenaar beslist. OV-14 is vervallen; het antwoord staat in FR-116.

- **OV-01** Moet de app tonen dat de instructies te groot zijn, en waar (BG-05)?
- **OV-02** Moet `SOUL.md` de meegeleverde opdracht aanvullen in plaats van vervangen (BG-07)?
- **OV-03** Wanneer worden de bron van het sjabloon en de vastgelegde versie bijgewerkt (BG-06, BG-10)? `G110` zegt vóór de livegang.
- **OV-04** Waar hoort te staan dat de agent Nederlands spreekt (BG-08)?
- **OV-05** Moet een voorstel blijven staan als het schrijven mislukt, moet akkoord zonder My agent een fout zijn, en moet een
  onleesbaar voorkeurenbestand met rust gelaten worden (BG-11, BG-12)?
- **OV-06** Moeten de hulpmiddelen en de kaarten op een alleen-lezen apparaat ook dicht (BG-13)?
- **OV-07** Komt er een manier om My agent te verplaatsen (BG-29)?
- **OV-08** Komt er na de MVP een kaart vóór een wijziging in werkwijzen en `_system/Registry.md` (BG-02)?
- **OV-09** Moeten beslissingen en fouten van My agent op Voor jou komen (BG-18)? Nu ziet de gebruiker ze alleen als hij My agent opent.
- **OV-10** Moet de kaart op Voor jou de oude tekst tonen, of naar de volledige kaart verwijzen (BG-17)?
- **OV-11** Moet de gebruiker `USER.md` en `SOUL.md` in de app kunnen openen, moet het scherm zeggen dat de instructies van My agent
  overal gelden, en moet de AI een wijziging in `AGENTS.md` kunnen voorstellen (BG-27, BG-28)?
- **OV-12** Komen sessies die de gebruiker zelf in My agent begint later in Recent sessions en Sessions? Het besluit is voorlopig
  ([sessies van mijn agent](../../kennisbank/knowledge/besluiten/functies/sessies-van-mijn-agent.md)).
- **OV-13** Worden de twee pagina's na de MVP één pagina met tabbladen (`C5`)?

## Bijlage A. Herkomst: besluiten per eis

| Besluit | Id | Eisen |
|---|---|---|
| [Persoonlijk brein uit een sjabloon](../../kennisbank/knowledge/besluiten/breinen/persoonlijk-brein-sjabloon.md) | readme/S3 | FR-010, FR-014, FR-027, FR-039, NFR-01, NFR-07 |
| [Delen op verzoek](../../kennisbank/knowledge/besluiten/breinen/delen-op-verzoek.md) | V1, V9 | FR-001, FR-002, FR-020, FR-037 |
| [Voorkeuren via een kaart](../../kennisbank/knowledge/besluiten/breinen/voorkeuren-via-kaart.md) | kennisbank/voorkeuren-via-kaart | FR-038, FR-068, FR-085, FR-092, FR-109, NFR-04 |
| [Dromen](../../kennisbank/knowledge/besluiten/breinen/dromen.md) | readme/S4 | FR-084, FR-145 |
| [Sync is code](../../kennisbank/knowledge/besluiten/breinen/sync-is-code.md) | kennisbank/sync-is-code | FR-036, FR-109 |
| [Een agent](../../kennisbank/knowledge/besluiten/functies/een-agent.md) | ui-v3/V3-5 | FR-049 |
| [App in het Engels](../../kennisbank/knowledge/besluiten/functies/app-in-het-engels.md) | ui-v3/V3-2 | FR-003, FR-053, FR-123, NFR-09 |
| README, onderdelen in lagen | readme/P1 | FR-050, FR-051 |
| [Uitgesloten mappen weggehaald](../../kennisbank/knowledge/besluiten/breinen/uitgesloten-mappen-weggehaald.md) | P52 | FR-077 |
| [Werkwijzen via tekst van de AI](../../kennisbank/knowledge/besluiten/breinen/werkwijzen-via-tekst-van-de-ai.md), **voorlopig** | G117 | geen eis; BG-02 |
| [Sessies van mijn agent](../../kennisbank/knowledge/besluiten/functies/sessies-van-mijn-agent.md), **voorlopig** | kennisbank/sessies-van-mijn-agent | FR-130 |
| [Eerste release persoonlijk](../../kennisbank/knowledge/besluiten/platform/eerste-release-persoonlijk.md) | teamkennis/OV-01 | FR-048, FR-120, FR-133, FR-134, FR-137, NFR-02 |
| [De afwijkingen](../../to-do/delen-op-verzoek-afwijkingen.md) | B14, G110, G116, G122 | FR-020, FR-033, FR-035, FR-041, FR-045, FR-074, FR-076, FR-110 |
| [De afwijkingen](../../to-do/delen-op-verzoek-afwijkingen.md) | G82, G89 | FR-138, FR-139 |
| [De afwijkingen](../../to-do/delen-op-verzoek-afwijkingen.md) | G56, G63 | FR-111 |
| [De metingen](../../to-do/delen-op-verzoek-metingen.md) | K3, D9 | FR-029 |
| [`project-breinen-plan.md`](../../project-breinen-plan.md) | N6 | FR-031 |
| [`ui-ux-overhaul.md`](../../ui-ux-overhaul.md) | B1 | FR-129 |
| Fase 7 van delen op verzoek | C5, A19 | FR-112, FR-117, FR-124, FR-126 |
| **Vervangen**: [een begrip agent](../../kennisbank/knowledge/besluiten/functies/een-begrip-agent.md), voor de namen | readme/A1 | FR-112 (de twee pagina's gelden nog) |
| **Vervangen**: [OKF en ICM](../../kennisbank/knowledge/besluiten/breinen/okf-en-icm.md) | kennisbank/okf-en-icm | FR-018 |
| **Vervangen**: [een vaste privémap](../../kennisbank/knowledge/besluiten/breinen/uitgesloten-mappen-een-vaste-privemap.md) | delen-op-verzoek/Q-advies | geen |

Eisen met alleen "code" als herkomst hebben geen besluit; hun reden komt uit het commentaar in de code of staat er niet.
