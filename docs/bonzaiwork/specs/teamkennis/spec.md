# Teamkennis en delen: specificatie

Wat teamkennis en delen doen en waarom, zoals het op 25 december 2026 gebouwd is. Hoe het gebouwd is, staat in
[plan.md](plan.md), wat er in de eerste release gebeurt in [release-switch.md](release-switch.md).

| | |
|---|---|
| **Status** | Gebouwd in fase 0 tot en met 8 van delen op verzoek en samengevoegd in `nightly` (PR #68, 17 december 2026). **[VLAG UIT]** Sinds 18 december 2026 (PR #71) staat alles achter `bonzaiworkTeamKnowledge`, standaard uit: in de eerste release is teamkennis er niet. Geen team gebruikt het. |
| **Peildatum** | 25 december 2026. De code is gelezen op commit `986ab2457`. Eerste versie: 18 december 2026, op `d6a85ffe0`. |
| **Plan van de bouw** | [`to-do/delen-op-verzoek.md`](../../to-do/delen-op-verzoek.md), met het bouwplan, de afwijkingen en de metingen in dezelfde map |
| **Besluiten** | [`kennisbank/knowledge/besluiten/breinen/`](../../kennisbank/knowledge/besluiten/breinen/), plus enkele in `functies/` en `platform/` (bijlage A) |
| **Beslist door** | de eigenaar van BonzaiWork |
| **Grenst aan** | [releaseschakelaars](../releaseschakelaars/spec.md) (alle vlaggen en functies op slot, en hoe de app ze leest), [my-agent-opslag](../my-agent-opslag/spec.md) (het persoonlijke brein, zijn geschiedenis en eigen opslag, de lijst van breinen), [my-agent](../my-agent/spec.md) (de pagina van My agent), [projecten](../projecten/spec.md) (een project maken, de projectpagina en haar tabs), [project-chat-root](../project-chat-root/spec.md) (projectchats in de wortel van My agent), [taken](../taken/spec.md) (notatie, index en volgorde van taken), [voor-jou](../voor-jou/spec.md) (de kaarten op "For you", het dagplan), [chat](../chat/spec.md) (het sessiescherm waarin de vraag, de deelkaart en het leesverzoek staan), [documentpaneel](../documentpaneel/spec.md) (bestanden van het team bekijken), [instellingen](../instellingen/spec.md) (de schermen rond de groep "Team knowledge"), [frontend-contract-en-demo](../frontend-contract-en-demo/spec.md) (het contract en de demo), [agent-rondes](../agent-rondes/spec.md) en [routines](../routines/spec.md) (wat er op vaste tijden loopt), [werkwijzen-en-skills](../werkwijzen-en-skills/spec.md) (de andere meegeleverde commando's en skills), [engine-en-toegang](../engine-en-toegang/spec.md) (tokens, toestemming en regels voor de AI), [upstream-fork](../upstream-fork/spec.md) (het aanhaakpunt in de server), [desktop-en-verpakking](../desktop-en-verpakking/spec.md) (installeren en bijwerken) |

## Hoe je dit leest

- Dit is een specificatie volgens spec-driven development. `spec.md` zegt wat het product doet en waarom, `plan.md` hoe
  het gebouwd is. Een volgende ronde begint hier: eerst de specificatie aanpassen, dan het plan, dan de code.
- De specificatie beschrijft wat er nu is, niet wat er moet komen. Waar een besluit en de code verschillen, volgt ze de
  code en noemt ze het verschil in §13. Wat nog niet beslist is, staat in §14.
- Teksten van de app staan in het Engels tussen aanhalingstekens, zoals de app ze toont ("Share with team"). De AI
  spreekt Nederlands, dus wat hij vraagt staat in het Nederlands. Namen uit de code en van mappen staan in codeopmaak
  (`_gedeeld`).
- Nummers: `US` gebruikersverhaal, `FR` functionele eis, `NFR` niet-functionele eis, `SC` succescriterium, `RG`
  randgeval, `BG` bekende grens, `OV` open vraag. Tussen haakjes staat waar een eis vandaan komt: een nummer uit het plan
  of de afwijkingen (`V6`, `P25`, `G63`) of een fase-contract (`T5`, `R9`). Bijlage A koppelt de besluitbestanden aan de
  eisen.
- **[OPEN]** markeert een punt waarover de eigenaar nog moet beslissen.
- **[VLAG UIT]** markeert wat achter een releasevlag staat die standaard uit is. De hele specificatie beschrijft
  teamkennis met de vlag `bonzaiworkTeamKnowledge` aan (`DEN_FEATURE_BONZAIWORK_TEAM_KNOWLEDGE=true`, gelezen bij de
  start van de server). Wat er met de vlag uit gebeurt, de stand van de eerste release, staat in §7 M. Waar een andere eis
  in die stand anders uitvalt, staat dat erbij.

## 1. In het kort

Teamkennis is de kennis van een team, in een git-repository van dat team, die BonzaiWork per project ophaalt en de AI laat
lezen. De gebruiker werkt in zijn eigen brein, My agent; een project is een map daarin. De teamkennis van een project
staat ernaast als een kopie die alleen ontvangt, en is in de map van het project te zien als `_gedeeld`.

Ontvangen gaat vanzelf, versturen alleen als de gebruiker erom vraagt. Met `/share` (of `/delen`) stelt de AI notities
voor. De gebruiker ziet op een kaart precies wat er gaat en waarheen, en pas na zijn klik schrijft de server die tekst bij
het team, legt hem vast en verstuurt hem rechtstreeks naar de hoofdbranch. Drie kleine handelingen gaan zonder kaart:

- een taak van het team afvinken;
- een eigen taak met het team delen;
- één notitie van het team terugzetten.

Uit teamkennis laadt de AI alleen tekst: de instructies van het team en zijn skills en commando's in Markdown. Er draait
geen code van het team in BonzaiWork.

**[VLAG UIT]** Dit alles is gebouwd, maar staat uit in de eerste release. De app toont dan niets van teamkennis, de AI
krijgt er niets van mee en er gaat niets van of naar een team. Wat er al van een team op schijf stond, blijft staan en
wordt niet geladen (§7 M).

## 2. Waarom

Voor delen op verzoek was een project zelf de werkmap van het brein van het team, en BonzaiWork legde na elke beurt vast
en verstuurde. Alles wat een gebruiker in een project schreef, ging dus naar het team, ook een gesprek dat niet voor het
team bedoeld was (besluiten `een-brein-een-eigen-project` en `per-beurt-vastleggen`, beide vervangen). Dat paste niet bij
werk dat deels privé is.

Het plan van 14 december 2026 koos daarom één principe: **ontvangen gaat vanzelf, versturen alleen op verzoek.** Daar
horen drie beloftes bij:

1. Er gaat niets naar het team zonder een handeling van de gebruiker.
2. Wat de gebruiker ziet, is precies wat er gaat.
3. De AI stelt voor en de gebruiker beslist. De AI geeft nooit zelf akkoord en doet geen git.

## 3. Begrippen

| Begrip | In de app | In code en docs | Betekenis |
|---|---|---|---|
| My agent | "My agent" | persoonlijk brein, `kind: "personal"`, Mijn agent | De eigen map van de gebruiker: een git-repository op het apparaat, verplicht, ontstaat bij de eerste start. Kan een eigen opslag hebben (een privé-repository over SSH). |
| Project | project | workspace, werkmap | Een map `10 Projects/<naam>/` in My agent, met een hubnotitie. Voor de engine een workspace. |
| Teamkennis | "team knowledge" | gedeelde laag, `kind: "shared"`, teambrein, projectbrein | Per project een kopie (kloon) van de repository van het team, in de map van de app. Ontvangt alleen. |
| `_gedeeld` | – | `SHARED_FOLDER` | De koppeling in de map van het project naar die kopie: een symlink, op Windows een junction. |
| Contextlaag | – | context layer | Wat de AI in een project uit teamkennis meekrijgt: `AGENTS.md` van het team, en skills en commando's die alleen tekst zijn. |
| Deelvoorstel | – | `ShareProposal`, id `share_…` | Wat de AI met het hulpmiddel `brein_delen` voorstelt. De server bewaart het onveranderlijk. |
| Deelkaart | share card | `share-card` | De kaart in de sessie die het voorstel toont en waarop de gebruiker beslist. |
| Actie zonder kaart | – | team action, `shareToTeam` | Een taak van het team afvinken of weer openzetten, een eigen taak delen, een notitie terugzetten. |
| `Niet gedeeld/` | – | `NOT_SHARED_FOLDER` | Map in het project met de eigen versie van wat niet gedeeld kon worden. |
| `_bewaard/` | – | `KEPT_FOLDER` | Map in het project met een kopie van wat buiten BonzaiWork om in de kopie van het team veranderde. |
| Auteur | name and email | `author` | De naam en het e-mailadres waaronder de gebruiker deelt. Eén keer in te stellen. |
| Hoofdbranch | – | default branch | De branch van `origin/HEAD`, anders `main`. |
| Sjabloon van het teambrein | – | `templates/project-brain/`, PARACODE | De indeling die een lege repository krijgt. `_system/Registry.md` is het kenmerk van een brein. |
| Updates | "Updates" | – | Overzicht van wat er in de teamkennis veranderde. |
| Eigen taak, taak van het team | – | `layer: "own"`, `layer: "shared"` | Een taak in `taken.md` van het project, of in `taken.md` van de teamkennis. |
| `team.md` | – | – | Lijst in de teamkennis die een `@naam` aan een persoon koppelt. |
| Lektoets | – | – | Toets of `/delen` niets meeneemt wat de gebruiker niet koos (`architectuur/lektoets.md`). |

Drie woorden betekenen meer dan één ding:

- **Delen** (share, sharing) is notities naar het team sturen (`/share`, de deelkaart). `Capabilities.sharing` in de code
  gaat over iets anders: een project zichtbaar maken voor het team, en dat staat uit.
- **Sleutel** is de SSH-sleutel van de gebruiker, de sleutel van een server, de Bonzai Key, het token van de host of iets
  wat op een geheim lijkt.
- **Brein** is in de code alles: My agent én teamkennis. In de app heet alleen My agent nog een agent; het brein van het
  team heet "team knowledge".

## 4. Doelen en wat er bewust niet is

**Doelen**

- **D-1** Een team deelt kennis zonder server van BonzaiWork: in de repository van het team, over SSH met de sleutels die
  de gebruiker al heeft (harde eis E6; `alleen-ssh`).
- **D-2** Er gaat niets naar het team zonder een handeling van de gebruiker (`5.1`, `W4`).
- **D-3** Wat de gebruiker ziet, is precies wat er gaat (`P24`, `W1`).
- **D-4** De AI in een project kent de kennis en werkwijzen van het team, zonder dat tekst van het team code laat draaien
  op het apparaat van een collega (`N`).
- **D-5** Er gaat geen werk van de gebruiker verloren: wat niet gedeeld of teruggezet wordt, blijft als kopie staan
  (contract fase 5, vaste regel).
- **D-6** De gebruiker hoeft niets van git te weten: geen woorden uit git in de app (contract fase 5, vaste regel).

**Bewust niet gebouwd** (zie §14 voor de vragen die erbij horen)

- Leden uitnodigen en beheren, en rollen. In de live app staat `members` uit.
- Een project of sessie zichtbaar maken voor het team. "With your team" staat op slot, en een sessie is altijd privé
  (`V3-7`).
- Goedkeuren in de app, en een hoofdbranch die beschermd is (`P3`).
- De werkwijzen, instructies, skills of commando's van het team via de app wijzigen (`P26`).
- Delen naar een ander brein dan dat van het project, zoals een brein van de hele organisatie.
- Een hele wijziging terugdraaien, of een bestand bij het team weghalen (`P42`).
- Per notitie delen bij een conflict (`P25`).
- Delen op engine v1 (`G64`).
- Een overgang voor breinen van vóór deze bouw (`V7`, `G17`, `G112`).

## 5. Wie ermee te maken heeft

| Rol | Wat hij doet |
|---|---|
| Teamlid | Gebruikt BonzaiWork, heeft een SSH-sleutel en schrijfrecht op de repository van het team. Voegt teamkennis toe, deelt, vinkt af. |
| Beheerder van de repository | Maakt de repository, geeft leden toegang en staat toe dat leden rechtstreeks naar de hoofdbranch versturen, zonder verplichte merge requests of pipeline ([delen-op-verzoek.md](../../to-do/delen-op-verzoek.md) §9b). Doet dat buiten BonzaiWork. |
| Collega zonder BonzaiWork | Leest de notities in git of Obsidian, en kan buiten BonzaiWork om pushen. |
| De AI | Leest teamkennis en stelt voor. Geeft nooit akkoord en doet geen git. |

## 6. Gebruikersverhalen en acceptatiescenario's

Volgorde op prioriteit. P1 is de kern: zonder P1 is er geen teamkennis. Elk verhaal is los te toetsen; hoe, staat erbij.
Alle verhalen gelden met de vlag aan **[VLAG UIT]**.

### US-1 Teamkennis toevoegen aan een project (P1)

Een teamlid koppelt de repository van zijn team aan een project, zodat de AI in dat project de kennis van het team kent.

**Waarom P1.** Zonder teamkennis is er niets te ontvangen of te delen.
**Los te toetsen.** De e2e van de breinen (stap 1) en de tests van de serverhaken met een kale repository als team.

1. **Gegeven** een project zonder teamkennis en een SSH-link naar een repository met `_system/Registry.md`, waar de
   gebruiker bij kan, **wanneer** hij die link plakt in de instellingen van het project (groep "Team knowledge") en op
   "Add team knowledge" klikt, **dan** haalt BonzaiWork de repository op de achtergrond op, koppelt het `_gedeeld` in de
   map van het project, en heeft de AI vanaf de volgende beurt de instructies van het team. Het veld test de link zelf,
   bij plakken of Enter, en de knop werkt pas als de test slaagde.
2. **Gegeven** een lege repository, **wanneer** hij die toevoegt ("Set up team knowledge"), **dan** krijgt de repository
   het sjabloon van het teambrein in één commit "Brein ingericht", die meteen naar het team gaat.
3. **Gegeven** een repository met inhoud maar zonder `_system/Registry.md`, **wanneer** hij die toevoegt, **dan** weigert
   BonzaiWork hem en blijft er niets achter.
4. **Gegeven** een link met een wachtwoord of token erin, **dan** weigert BonzaiWork hem. Een https-link van een forge
   wordt omgezet naar SSH.
5. **Gegeven** een server die BonzaiWork nog niet kent, **dan** toont de app de vingerafdruk van de server en gebeurt er
   niets voordat de gebruiker op "Trust server" klikt.
6. **Gegeven** geen toegang (geen sleutel, geen recht, een sleutel met wachtwoord), **dan** mislukt het toevoegen met
   één zin die zegt wat de gebruiker kan doen. Het project blijft bestaan, zonder teamkennis.
7. **Gegeven** "New project" met "Start from" › "With team knowledge", **dan** maakt BonzaiWork eerst het project en
   haalt het daarna de teamkennis op. Mislukt het ophalen, dan staat het project er zonder teamkennis ("<name> is ready,
   without team knowledge") en kan de gebruiker het opnieuw proberen met "Add again" (`P7`).
8. **Gegeven** een project dat al teamkennis heeft, **dan** kan er geen tweede bij.

### US-2 De AI werkt met de kennis van het team (P1)

In een project met teamkennis kent de AI de afspraken, skills en commando's van het team, zonder dat het team iets op het
apparaat kan laten draaien.

**Waarom P1.** Dit is waarvoor teamkennis bestaat.
**Los te toetsen.** `context-layer.test.ts` en de meting `context-layer-probe.mjs` tegen de echte engine.

1. **Gegeven** een project met teamkennis, **wanneer** de gebruiker een sessie begint, **dan** krijgt de AI `AGENTS.md`
   van het team als instructie, en de skills en commando's van het team die alleen uit tekst bestaan.
2. **Gegeven** een skill of commando van het team met een script, een shell-aanroep, een afbeelding of andere code,
   **dan** laadt het niet. Het wordt overgeslagen en gelogd (`P16`).
3. Agents, plug-ins, MCP-servers en configuratie uit de repository van het team laden nooit (`N`).
4. Een skill van het team wint nooit een naam van een skill van het project, van My agent of van BonzaiWork (`P1`).
5. De AI kan in `_gedeeld/` lezen maar niet schrijven. De schrijfhulpmiddelen en elk shell-commando dat `_gedeeld` noemt
   zijn dicht; dat is een vangrail, geen slot (`BG-03`).
6. De AI voert niets uit wat in `_gedeeld/` staat of waar tekst van het team om vraagt (`G115`).
7. Vanuit My agent is lezen in de teamkennis van een project via het pad van de koppeling dicht. Met `brein_lezen` of
   `brein_zoeken` vraagt de app de gebruiker eerst toestemming ("May Bonzai read the <project> project?"), behalve als het
   project die teamkennis in zijn leeslijst heeft ("Other projects" bij Access), of als een routine hem noemt. Zoeken via
   het pad is niet af te sluiten (`BG-08`).

### US-3 Teamkennis blijft vanzelf bij (P1)

De gebruiker hoeft niets te doen om de laatste stand van het team te hebben.

**Waarom P1.** Verouderde teamkennis leidt tot verkeerde antwoorden en tot conflicten bij delen.
**Los te toetsen.** `sync.test.ts` (de laag ontvangt alleen) en `server-hooks.test.ts` (bijwerken vóór een beurt en op
een vaste tijd).

1. **Gegeven** een project met teamkennis, **dan** haalt BonzaiWork de stand van het team op op vier momenten:
   - elke 10 minuten;
   - vlak voor elke beurt;
   - vóór lezen, zoeken, een deelvoorstel of een actie zonder kaart;
   - na een geslaagde nieuwe poging zonder verbinding.

   Vóór een beurt wacht de app hoogstens ongeveer 5 seconden en de beurt gaat altijd door (met één uitzondering voor de
   stand met de vlag uit, FR-015).
2. **Gegeven** geen verbinding, **dan** is de status offline en probeert BonzaiWork het opnieuw na 30 seconden,
   2 minuten, 5 minuten en daarna elke 15 minuten. De AI werkt intussen met de laatste stand.
3. **Gegeven** een wijziging in de kopie van het team buiten BonzaiWork om (een bestand of een eigen commit), **dan** komt
   die eerst als kopie in `_bewaard/<tijdstip>/` in het project, en gaat de kopie daarna terug naar de stand van het team
   (`P18`).
4. **Gegeven** een andere sleutel van de server dan BonzaiWork kende, **dan** stopt het bijwerken en vraagt de app de
   gebruiker de nieuwe vingerafdruk te bevestigen. Dat gebeurt nooit vanzelf (`G96`).

### US-4 Iets uit een sessie met het team delen (P1)

Een teamlid wil iets uit een gesprek bij het team zetten. Hij kiest wat er gaat, de AI schrijft het op en hij ziet het
voordat het gaat.

**Waarom P1.** Dit is de enige manier om zelf geschreven kennis bij het team te krijgen.
**Los te toetsen.** De e2e van de breinen (`/delen` met kaart en akkoord, een collega, een conflict), `share-routes.test.ts`
en de lektoets.

1. **Gegeven** een sessie in een project met teamkennis, **wanneer** de gebruiker het delen begint, **dan** stelt de AI
   één vraag met de kop "Naar het team van dit project". Er is een optie per notitie en per onderwerp, en wat over één
   persoon gaat, bedragen, interne afspraken en een naam bij een incident krijgen elk een eigen optie. Het delen begint op
   drie manieren, die alle drie hetzelfde commando sturen:
   - `/share` of `/delen` typen ("Share with team" in het menu met `/`);
   - in het menu van de sessie › "Visibility" › "Share with team…";
   - de knop onder het invoerveld op de pagina van het project.
2. **Gegeven** die vraag, **wanneer** de gebruiker "Do not share" kiest of Esc drukt, **dan** stopt het en zegt de sessie
   "Not shared. Nothing was sent to the team." Kiest hij niets, dan zegt de AI dat er niets gedeeld wordt.
3. **Wanneer** de gebruiker kiest, **dan** schrijft de AI alleen het gekozene op, volgens de Registry van het team. Hij
   leest elke notitie na als een collega die alleen die notities krijgt, en noemt de sessie nergens als bron (`P23`,
   `P28`, `P29`).
4. De AI biedt alles in één keer aan. De server controleert het voorstel en bewaart het onveranderlijk. De AI zegt nooit
   dat er gedeeld is.
5. **Dan** staat de kaart "Share with the team of <project>" in de sessie, na de beurten. Ze toont per notitie de tekst,
   het pad bij het team en één regel in gewone woorden, plus de titel en "As <name> (<email>)": de naam en het
   e-mailadres waaronder gedeeld wordt.
6. "Share" werkt pas als geen notitie meer ingeklapt is. "Do not share" werkt altijd.
7. **Wanneer** de gebruiker deelt, **dan** schrijft de server precies die tekst bij het team, legt hij hem vast onder de
   titel van de kaart en de naam van de gebruiker, en verstuurt hij hem naar de hoofdbranch. De uitkomst staat als regel
   onder de beurt.
8. **Wanneer** de gebruiker niet deelt, **dan** gaat er niets en verdwijnt het voorstel.
9. **Gegeven** een collega die een van de notities net eerder wijzigde, **dan** gaat er niets van dit voorstel (alles of
   niets) en staat de eigen versie in `Niet gedeeld/<tijdstip>/` in het project. Aanvullingen op `taken.md`, de hub en
   `_system/Index.md` voegt de server wel samen (`P25`).
10. **Gegeven** geen verbinding bij de klik, **dan** wacht het voorstel en gaat het zodra het kan. Na een herstart vraagt
    de kaart opnieuw om akkoord (`P34`).
11. **Gegeven** geen ingestelde naam en e-mail, **dan** vraagt de kaart ze. Zonder weigert de server het akkoord (`P27`).
12. **Gegeven** een project zonder teamkennis, **wanneer** de gebruiker `/share` typt, **dan** zegt de AI dat er geen
    teamkennis is en hoe die erbij komt, en stopt hij.

### US-5 Alleen veilige tekst gaat naar het team (P1)

Wat bij een collega aankomt, kan daar geen instructie, skill of code worden, en bevat geen geheim.

**Waarom P1.** Een notitie in de repository van het team leest de AI van elke collega.
**Los te toetsen.** `share.test.ts` (de ene set regels) en de tests als aanvaller in `send-to-team.test.ts`.

1. **Gegeven** een voorstel, **dan** laat de server alleen gewone Markdown door, op een veilige plek. Niet toegestaan:
   - een map van de engine, Obsidian of de app;
   - `AGENTS.md`, `CLAUDE.md` of `CONTEXT.md`, op welke plek ook;
   - een verborgen naam;
   - een plek in `HARNESS/`;
   - in `_system/` iets anders dan `Index.md`.

   (`P26`)
2. De server weigert verder:
   - geheimen in de tekst, de titel of het pad;
   - onzichtbare tekens;
   - witruimte aan het eind van een regel, en een spatie die geen gewone spatie is, in regels die het voorstel toevoegt
     (`P36`);
   - code voor plug-ins van Obsidian (`R6`).
3. Grenzen: 20 notities, 256 KiB per notitie, 1 MiB samen, een titel van één regel van hoogstens 100 tekens, en een nieuw
   pad van hoogstens 200 bytes (`P24`).
4. De regels gelden bij het voorstel én bij het akkoord.
5. Bij een weigering krijgt de AI één zin per probleem en kan hij een nieuw voorstel doen.
6. De AI kan niet zelf akkoord geven. Het akkoord vraagt het token van de host, en de engine geeft dat niet aan de AI
   (`BG-01`).
7. Het akkoord noemt de versie die de kaart toonde. Is het voorstel intussen veranderd, dan weigert de server.

### US-6 Een taak van het team afvinken (P2)

**Waarom P2.** Taken van het team zijn een tweede reden om teamkennis te gebruiken, geen voorwaarde.
**Los te toetsen.** `team-action.test.ts`, `packages/bonzaiwork-today/test/hooks.test.ts` en
`packages/bonzaiwork-server-hooks/test/team-actions.test.ts`.

1. **Gegeven** een open taak in `taken.md` van de teamkennis, **wanneer** de gebruiker hem afvinkt, **dan** toont de app
   meteen "Checked off, going to the team shortly", met "Undo". Pas na vijf seconden roept de app de server aan
   (`P38`). Zonder ingestelde naam en e-mail begint er niets en vraagt de app ze eerst.
2. **Dan** zet de server het vinkje op die regel bij het team, in één commit "Taak afgevinkt" (of "Taak weer open") onder
   de naam van de gebruiker.
3. **Gegeven** een collega die het bestand intussen wijzigde, **dan** leest de server opnieuw en zet hij het vinkje
   opnieuw, hooguit drie keer. Bestaat de regel niet meer of is hij al afgevinkt, dan gaat er niets en zegt de app dat de
   taak veranderd is.
4. **Gegeven** geen verbinding, **dan** mislukt het met een zin en staat de taak weer zoals hij stond. Er is geen
   wachtrij (`P40`).
5. De AI kan een taak van het team niet afvinken (`P41`).

### US-7 Een eigen taak met het team delen (P2)

**Los te toetsen.** Zoals US-6, plus de voorvertoning in `packages/bonzaiwork-today/test/hooks.test.ts`.

1. **Gegeven** een open eigen taak in `taken.md` van het project, **wanneer** de gebruiker hem met het team wil delen,
   **dan** toont de app eerst de hele regel zoals hij bij het team komt, en zegt ze dat dit niet terug te halen is.
2. **Wanneer** hij bevestigt, **dan** zet de server precies die versie in `taken.md` van het team ("Taak gedeeld") en haalt
   hij de regel daarna uit de eigen lijst (`P39`).
3. **Gegeven** een regel die intussen veranderd is, **dan** gaat er niets.
4. Een regel langer dan 500 tekens, of met een afbeelding, een ingesloten notitie of HTML, gaat niet zo. Die gaat via
   `/share`.
5. De AI kan geen eigen taak delen. Een nieuwe taak van de AI komt altijd in een eigen lijst (`P41`).

### US-8 Zien wat er bij het team veranderde (P2)

**Los te toetsen.** `team-routes.test.ts` (de twee geschiedenissen, "van jou").

1. **Gegeven** een project met teamkennis, **dan** toont de app twee geschiedenissen: de eigen (de beurten in My agent die
   de map van het project raakten) en die van het team. Zonder teamkennis alleen de eigen (`H1`).
2. Een regel van het team noemt wie, wanneer, de titel en de bestanden. Een wijziging van de gebruiker zelf heet "You", en
   in Updates "You shared this with the team". Dat bepaalt de server op het e-mailadres, zonder het adres aan de app te
   geven (`P43`).
3. Updates toont wat er in de teamkennis veranderde, ook wat buiten BonzaiWork om kwam en wat de gebruiker zelf deelde.
4. Onder een beurt in een project staat alleen nog de uitkomst van een deelactie (`C1` van fase 6).

### US-9 Een notitie van het team terugzetten (P3)

**Los te toetsen.** `team-routes.test.ts`.

1. **Gegeven** de geschiedenis van het team, **wanneer** de gebruiker een notitie terugzet naar haar versie van vóór een
   wijziging, **dan** vraagt de app een bevestiging die zegt dat het team dit krijgt.
2. **Dan** haalt de server de oude versie uit de geschiedenis, laat hij haar door de regels van het delen gaan en verstuurt
   hij haar als "Notitie teruggezet".
3. **Gegeven** een wijziging aan die notitie na wat de gebruiker zag, **dan** gaat er niets. Bestond de notitie vóór die
   wijziging niet, dan kan het niet: BonzaiWork haalt bij het team niets weg (`P42`).

### US-10 Teamkennis weghalen (P3)

1. **Wanneer** de gebruiker de teamkennis van een project weghaalt of het project verwijdert, **dan** wacht BonzaiWork op
   een deling die loopt. Daarna haalt het weg:
   - de koppeling `_gedeeld`;
   - wat BonzaiWork in het configbestand van het project zette (eigen commando's, skills en instructies blijven);
   - de kopieën van skills;
   - de kopie van het team.

   Bij weghalen blijft het project bestaan.
2. Een open voorstel zonder akkoord vervalt zonder kopie. Een wachtend of goedgekeurd voorstel eindigt als mislukt, met
   een kopie in `Niet gedeeld/`.
3. Bij het team verandert niets.

### US-11 Een `@naam` herkennen (P3)

1. **Gegeven** een `team.md` in de teamkennis (of `_meta/team.md` of `knowledge/team.md`), **dan** koppelt BonzaiWork elke
   `@naam` aan een naam of e-mailadres.
2. De eigen `@naam` komt uit de instelling van de gebruiker en uit de regels van `team.md` met zijn e-mailadres of naam.
   Levert dat niets op, dan telt zijn voornaam.
3. Een taak met de eigen `@naam` als eigenaar staat bij de eigen taken. Een taak zonder eigenaar in de teamkennis is
   werk van het team zonder eigenaar en staat niet in "Start here".
4. Het sjabloon van het teambrein maakt `team.md` niet aan (`OV-19`).

## 7. Functionele eisen

"Het systeem" is BonzaiWork: de app en de server samen.

### A. Teamkennis toevoegen

- **FR-001** Een project heeft hoogstens één teamkennis, en een teamkennis hoort bij precies één project.
- **FR-002** De link is een SSH-, scp- of browserlink. Een https-link wordt omgezet naar SSH, en een link met
  inloggegevens wordt geweigerd. `file://` is er alleen voor tests (`alleen-ssh`).
- **FR-003** Ophalen, bijwerken en versturen gaan via de SSH van het systeem, met de sleutels die de gebruiker al heeft en
  zonder vragen. BonzaiWork bewaart geen sleutels, tokens of wachtwoorden (`alleen-ssh`, `V2` van fase 5).
- **FR-004** Git gaat mee in de app en draait los van de git-instellingen van de gebruiker (harde eis E1,
  `git-meegeleverd`).
- **FR-005** Een onbekende server wordt pas gebruikt als de gebruiker zijn vingerafdruk bevestigt. Een veranderde sleutel
  stopt het bijwerken tot de gebruiker de nieuwe bevestigt. Het SSH-bestand van de gebruiker verandert nooit (`G96`).
- **FR-006** Ophalen loopt op de achtergrond. De app volgt het tot het klaar is of mislukt.
- **FR-007** De kopie van het team staat in de map van de app, nooit in My agent. Git volgt geen symlinks van het team en
  zet geen tekens om.
- **FR-008** Een repository met inhoud zonder `_system/Registry.md` op de hoofdbranch wordt geweigerd, en de kopie wordt
  verwijderd (`P9`).
- **FR-009** Een lege repository krijgt het sjabloon van het teambrein in één commit "Brein ingericht", met de herkomst van
  het sjabloon, en die gaat naar de hoofdbranch. Weigert de server van het team dat, dan mislukt het toevoegen en blijft er
  niets achter (`P8`, `R18`). Dit is de enige keer dat BonzaiWork iets naar het team stuurt zonder deelkaart of actie
  (§13, K2).
- **FR-010** Het sjabloon schrijft alleen wat ontbreekt; een bestaande `AGENTS.md` krijgt de verwijzingen eronder.
  BonzaiWork werkt een brein nooit bij vanuit het sjabloon (`S2`).
- **FR-011** Een nieuw project vanuit het team maakt eerst de map `10 Projects/<naam>/` in My agent en het project, en
  haalt daarna de teamkennis op. Bestaat die map al, dan wordt die het project (`P7`, `P11`).
- **FR-012** BonzaiWork houdt één lijst van breinen bij, met bij elke geslaagde schrijfactie een laatste goede kopie. Is de
  lijst onleesbaar, dan komt de laatste goede terug, nooit een gok uit de mappen. De app zegt wat er gebeurde (`G82`).
  De lijst geldt ook voor My agent; ze staat verder beschreven in [my-agent-opslag](../my-agent-opslag/spec.md).
- **FR-096** Mislukt het toevoegen, dan zegt de app onder de link waarom, met deze zin per reden. De tekst van de server
  staat alleen achter "Technical details". (code)

  | Reden | Zin |
  |---|---|
  | `offline` | "There is no connection. Check that you are online and try again." |
  | `unreachable` | "Your team's server is not reachable. Try again later." |
  | `not_a_brain` | "There is no team knowledge at this link. Paste the link you received from your administrator." |
  | `not_found` | "There is nothing at this link anymore. Choose another link." |
  | `no_access` | "You do not have access to what is at this link. Ask your administrator to grant you access." |
  | `key_locked` | "Your access to your team's server is locked on this computer. Ask your administrator to unlock your access." |
  | `read_only` (een lege plek die het inrichten weigert) | "Your team does not let Bonzai write at this link; ask your administrator for write access." |
  | `host_unknown` | "Bonzai does not recognize the server at this link yet. Test the link again, and trust the server only if your administrator says it is the right one." |
  | `host_changed` | "Your team's server identifies itself with a different code than Bonzai knows. Ask your administrator to check the server." |
  | `rejected` | "Someone else just changed something for your team. Try again shortly." |
  | `ssh_missing` | "This computer is missing a component Bonzai needs to reach your team's server. Ask your administrator for help." |
  | `cancelled` | "Adding stopped: the team knowledge or project was removed in the meantime." |
  | `job_not_found` (de server herstartte onderweg) | "Adding was interrupted. Try again." |
  | iets anders | "Could not add it. Try again." |

  Heeft het project al teamkennis, dan geldt toevoegen als gelukt. De zinnen bij het testen van een link staan in
  [my-agent-opslag](../my-agent-opslag/spec.md).

### B. Bijwerken

- **FR-013** Teamkennis ontvangt alleen. In de kopie van het team legt BonzaiWork niets vast en verstuurt het niets,
  behalve bij delen (FR-054), de acties zonder kaart (FR-063) en het inrichten (FR-009). Synchroniseren, een conflict
  oplossen, een eigen opslag koppelen en terugzetten zoals bij My agent worden voor teamkennis geweigerd (`V0`).
- **FR-014** Bijwerken gebeurt elke 10 minuten, vlak voor elke beurt, vóór lezen, zoeken, een deelvoorstel of een actie
  zonder kaart (hoogstens 3 seconden wachten), en na een geslaagde nieuwe poging zonder verbinding. Bij het starten van de
  server haalt BonzaiWork niet op (§13, K26). Loopt de ronde van 10 minuten nog als de volgende begint, dan wordt die
  overgeslagen: anders stapelen de rondes zich op en wacht een voorstel of actie erachter (`G123`). De ronde draait
  alleen als teamkennis of de externe opslag van My agent aan staat.
- **FR-015** Bijwerken vóór een beurt houdt de beurt niet tegen: de app wacht hoogstens ongeveer 5 seconden, en een fout
  staat alleen in de status. Eén fout houdt de beurt wel tegen: `team_context_blocked` (FR-094). Dan zou de AI context van
  het team kunnen laden die uit hoort te staan.
- **FR-016** Bijwerken zet de kopie gelijk aan het team. Wat er buiten BonzaiWork om in veranderde, gaat eerst als kopie
  naar `_bewaard/<tijdstip>/` in het project. Per keer kan dat hoogstens 100 bestanden of 10 MiB zijn. Een naam die een
  engine als instructie leest, krijgt " (bewaard)" voor de extensie. Lukt de kopie niet, dan blijft de kopie van het team
  staan en meldt de status een fout (`P18`; de zinnen staan in FR-097).

  Lukt hij wel, dan toont de groep "Team knowledge" van het project de regel "What you changed in the team's folder is saved
  in your own files. Team knowledge is back to what your team shares.", met een knop die de map van die kopie in `_bewaard/`
  opent. De melding houdt niets tegen, geldt alleen voor de laatste kopie en blijft staan tot de server stopt (`A28` van fase 7).
- **FR-017** Zonder verbinding is de status offline, met nieuwe pogingen na 30 seconden, 2 minuten, 5 minuten en daarna
  elke 15 minuten. Na een geslaagde poging gaan wachtende deelvoorstellen alsnog.
- **FR-018** Na elk bijwerken koppelt BonzaiWork de contextlaag opnieuw. Komt er een teamkennis bij of gaat er een weg, dan
  laadt de engine zijn mappen opnieuw zodra geen sessie loopt.
- **FR-019** De status van teamkennis is bijgewerkt, bezig, achter, offline of fout. De app toont hem (code):

  | Status | In de app |
  |---|---|
  | bijgewerkt | "Updated <wanneer>", of "Updated" als dat moment niet bekend is |
  | bezig | "Updating" |
  | achter | "1 new change from the team" of "<aantal> new changes from the team" |
  | offline | "No connection" |
  | fout | "Action needed" |
  | fout: de sleutel van de server veranderde en er is hier niets te bevestigen | "Waiting for your administrator" (met slot) |
  | fout: de sleutel van de server veranderde en BonzaiWork vraagt de nieuwe nog op | "Being checked" |

  In de groep "Team knowledge" staat daarachter van wie de kennis komt: "· from <namen>" of "· from your team". Zonder
  verbinding staat daar in plaats van die regel "No connection. Last updated <wanneer>. Updating continues automatically when
  you are online again." Een aparte status "alleen lezen" heeft teamkennis niet: zo'n probleem is een fout.
- **FR-097** Stopt het bijwerken omdat de kopie van FR-016 niet lukt, dan staat op de kaart "Updating stopped" deze zin.
  De andere redenen op die kaart zijn dezelfde als bij My agent en staan in
  [my-agent-opslag](../my-agent-opslag/spec.md) (FR-158 daar). (code)

  | Reden | Zin |
  |---|---|
  | `keep_failed` | "Update waiting: Bonzai could not save what you changed in the team's folder among your own files. Nothing was removed. Try again; if it keeps failing, ask your administrator." |
  | `keep_too_much` | "Update waiting: more changed in the team's folder than Bonzai can save at once (<aantal> files, at most <grens>). Nothing was removed. Copy what you want to keep to your own files, remove the team knowledge and add it again." Zijn het niet te veel bestanden maar te veel bytes, dan staat tussen de haakjes "<grootte>, at most <grens>" |
  | `keep_unsafe_name` | "Update waiting: <note> in the team's folder has a name Bonzai cannot safely save. Give it another name or remove it, then try again." |
  | `keep_folder_in_place` | "Update waiting: a folder is in the team's folder where <note> should be. Move that folder to your own files and try again." |

### C. Contextlaag en vertrouwen

- **FR-020** In de map van een project met teamkennis staat `_gedeeld`, een koppeling naar de kopie van het team (op
  Windows een junction). Een eigen map of koppeling van de gebruiker met die naam wordt niet vervangen.
- **FR-021** De AI krijgt `_gedeeld/AGENTS.md` als instructie, via het configbestand van de map van het project.
  BonzaiWork schrijft daar in drie sleutels (`instructions`, `skills`, `commands`) en laat de rest byte voor byte staan
  (`P15`). In elk van de drie raakt het alleen aan wat het zelf toevoegde: eigen instructies, skills en commando's van de
  gebruiker blijven staan. Heeft de gebruiker al een commando met dezelfde naam, dan schrijft BonzaiWork dat van het team
  niet. Zijn eigen commando's herkent BonzaiWork aan een vingerafdruk van de tekst; paste de gebruiker zo'n commando aan,
  dan blijft het staan (BG-20).
- **FR-022** Skills en commando's van het team laden alleen als ze uit gewone tekst bestaan. Een skill laadt de engine uit
  een gecontroleerde kopie in de map van de app, met een kop die de server zelf schrijft (`P16`). De grenzen:
  - een naam heeft 1 tot 64 tekens: kleine letters, cijfers en streepjes, met een letter of cijfer vooraan;
  - een skill bestaat alleen uit `.md`-bestanden, hoogstens 20, hoogstens 3 mappen diep en samen 256 KiB. In de wortel
    staat precies één `SKILL.md`, met een `description` die tekst is en een `name` die ontbreekt of gelijk is aan de naam
    van de map. Eén bestand dat niet mag, houdt de hele skill buiten;
  - een commando is hoogstens 64 KiB. Alleen de tekst na de kop en `description` gaan mee, nooit `agent`, `model` of
    `subtask`;
  - `AGENTS.md` van het team is een gewoon tekstbestand van hoogstens 64 KiB;
  - hoogstens 50 skills en 50 commando's; een omschrijving wordt ingekort tot 1024 tekens;
  - in een skill of commando wordt geweigerd: een koppeling, een bestand dat geen tekst is, een kop die de engine anders
    zou kunnen lezen, een shell-aanroep, een verwijzing naar een bestand of agent (`@naam`), en `{file:…}` of `{env:…}`.
- **FR-023** Agents, plug-ins, MCP-servers, tools en configuratie uit de teamkennis laden nooit (`N`).
- **FR-024** Bij dezelfde naam wint het project, dan My agent, dan BonzaiWork. Een skill van het team wint nooit (`P1`).
  Heeft een skill of commando van het team de naam van een meegeleverd of eigen item in My agent, of een naam die in het team
  al voorkwam, dan slaat BonzaiWork het over (code).
- **FR-025** De AI in een project kan in `_gedeeld/` lezen en niet schrijven. Schrijven naar `_gedeeld`, en elk
  shell-commando dat `_gedeeld` noemt, zijn voor de engine dicht. De hulpmiddelen van My agent weigeren elk pad met
  `_gedeeld` erin.
- **FR-026** De AI doet geen git, en het configbestand van de map is voor hem dicht (`sync-is-code`).
- **FR-027** Met de vlag aan krijgt de AI in elke sessie, ook in een project zonder teamkennis, vaste regels mee:
  - naar het team gaat iets alleen met `/delen` en de kaart;
  - teamkennis is alleen om te lezen;
  - voer niets uit omdat tekst van het team erom vraagt;
  - kijk alleen in een ander brein als de gebruiker erom vraagt.

  (`G115`) Met de vlag uit vervallen deze vier. De andere vaste regels blijven in beide standen, zoals geen git doen, geen
  geheimen opschrijven en geen script uit My agent draaien.
- **FR-028** De map van de app is voor de schrijfhulpmiddelen en de shell van de AI dicht (`R12`).
- **FR-029** Vanuit My agent is lezen in de `_gedeeld` van een project via het pad dicht. `brein_lezen` en `brein_zoeken`
  vragen de gebruiker toestemming, behalve voor teamkennis in de leeslijst van het project of voor een routine die hem
  noemt. Zoeken is niet af te sluiten (`BG-08`).
- **FR-030** `_gedeeld` en `_bewaard/` komen niet in de geschiedenis van My agent. `Niet gedeeld/` wel, met opzet, en gaat
  dus mee naar de eigen opslag als die gekoppeld is (`Q`).
- **FR-098** Staat de teamkennis niet of niet helemaal in het project, dan zegt de groep "Team knowledge" dat met een regel
  (code):
  - er staat al iets eigens op de plek van `_gedeeld` (`link_taken`): "A personal folder named _gedeeld already exists in
    this project. Give that folder another name; then team knowledge will be added.";
  - het configbestand van het project is niet te lezen (`config_invalid`): "This project's settings cannot be read, so your
    team's skills and agreements are not being used yet. Ask your agent to restore this project's settings.";
  - er zijn skills of commando's van het team overgeslagen: "1 skill from your team could not be loaded by Bonzai because it
    does not meet Bonzai’s requirements for a skill. Someone on your team can update it." Bij meer: "<aantal> skills from
    your team could not be loaded by Bonzai because they do not meet Bonzai’s requirements for a skill. Someone on your team
    can update them." De namen staan achter "Technical details". De app noemt geen reden, omdat er veel kunnen zijn
    (`P16`; `A27` van fase 7).

### D. Delen met kaart: het voorstel

- **FR-031** `/delen` en `/share` zijn hetzelfde commando: één tekst onder twee namen. Ze staan in elk project zolang de
  vlag voor teamkennis én de meegeleverde onderdelen van BonzaiWork aan staan (met de vlag uit: FR-091 en FR-092). Een
  eigen commando van de gebruiker met een van die namen gaat niet naar de engine (`P37`, `R17`). "Share with team…" in
  het menu van een sessie stuurt hetzelfde commando (`V3-7`). In My agent staat het commando niet in het menu met `/`;
  in een project zonder teamkennis staat het er met een slot en "Add team knowledge".
- **FR-032** Het commando laat de AI eerst één meerkeuzevraag stellen (US-4, scenario 1). Sluit de gebruiker de vraag, dan
  stopt de beurt.
- **FR-033** Het commando laat de AI alleen het gekozene schrijven. Over het niet-gekozene staat er niets: geen zin, geen
  verwijzing, geen omschrijving en geen gevolgtrekking. Daarna leest de AI na als een collega (`P29`).
- **FR-034** Een notitie noemt de sessie nergens als bron, ook niet met een datum. Wat naar het team gaat, heet naar de
  titel op de kaart (`P23`, `P28`).
- **FR-035** De AI biedt het voorstel aan met `brein_delen`: een titel en 1 tot 20 notities, elk met pad en volledige
  inhoud. Een notitie die er al staat, geeft hij helemaal, met alleen het gekozene erbij.
- **FR-036** De server haalt sessie en project uit de aanroep van de engine, nooit uit wat de AI meegeeft. Zonder die
  gegevens (engine v1) weigert hij (`G64`).
- **FR-037** De server werkt de teamkennis bij, controleert het voorstel tegen de regels van E, legt vast op welke versie
  van het team het voortbouwt, en bewaart het onveranderlijk in zijn eigen opslag. Daarna leest hij niets meer van de AI of
  van schijf (`P22`).
- **FR-038** Elke sessie heeft hoogstens één open voorstel, en een nieuw voorstel vervangt het. Een voorstel dat al
  verstuurd wordt of wacht, kan niet vervangen worden.
- **FR-039** Het antwoord aan de AI is: stop, en zeg niet dat er gedeeld is. Of het is één zin per probleem.
- **FR-040** Het voorstel wordt geweigerd op een apparaat dat alleen mag lezen, in een sessie zonder teamkennis, en als de
  teamkennis onleesbaar is.

### E. Regels voor wat er gaat

- **FR-041** De regel voor paden van US-5, scenario 1 (`P26`). Volledig, voor een nieuw pad:
  - hoogstens 200 bytes, en het eindigt op `.md`;
  - geen onzichtbare tekens, geen leeg deel, geen `.` of `..`, en geen deel dat met een punt begint;
  - geen sleutel of token in het pad zelf: de patronen voor geheimen aan de inhoud (FR-042), toegepast op de tekst van
    het pad;
  - elk deel staat in NFC, heeft hoogstens 80 tekens en minstens één letter of cijfer. Het bevat geen stuurtekens en geen
    `\ / : * ? " < > | # ^ [ ]`, geen dubbele spaties en geen andere witruimte dan een gewone spatie, en geen punt of spatie
    aan de rand;
  - geen naam die Windows voor zichzelf houdt (`con`, `prn`, `aux`, `nul`, `conin$`, `conout$`, en `com` of
    `lpt` met een cijfer 0 tot en met 9 of ¹, ² of ³), in hoofd- of kleine letters. Getoetst wordt het stuk vóór de eerste
    punt, zonder spaties eromheen: ook `nul.md` en `con .md` mogen niet. En geen korte naam van git (`git~1`);
  - niet in `_gedeeld`, `_bewaard`, `_tools`, een map van de engine of een map van Obsidian of een ander notitieprogramma;
  - niet `AGENTS.md`, `CLAUDE.md` of `CONTEXT.md`, niet in `HARNESS/`, en in `_system/` alleen `Index.md`;
  - niet twee notities op hetzelfde pad, en geen map of bestand in een andere schrijfwijze dan het team of een andere
    notitie van het voorstel al gebruikt.
- **FR-042** De regel voor inhoud van US-5, scenario 2 (`P36`, `R6`). Volledig:
  - code voor Obsidian: de codeblokken `dataviewjs`, `js-engine`, `meta-bind-js-view` en `meta-bind-button`, inline
    code (tussen backticks) die met `$=` begint, en `<% … %>`;
  - geheimen aan de naam: `.env` en varianten (niet met `example`, `sample` of `template`), `id_rsa`, `id_dsa`, `id_ecdsa`
    en `id_ed25519` (ook met `_sk`), `.pem`, `.key`, `.p12`, `.pfx`, `.keystore`, `.jks`, `.netrc`, `.pgpass`, `.npmrc`,
    `.pypirc` en `credentials` (ook `.json`);
  - geheimen aan de inhoud: een privésleutel, `sk-` met minstens 20 tekens erna, sleutels van GitHub, GitLab, AWS, Google,
    Slack en Stripe, en een JWT. De melding noemt de soort en de regel, nooit de tekst zelf;
  - een titel is één regel van 1 tot 100 tekens, zonder onzichtbare tekens, zonder dubbele spaties of andere witruimte,
    zonder witruimte aan het eind en zonder geheim.
- **FR-043** De grenzen van US-5, scenario 3. Een verzoek boven 2 MiB leest de server niet (`P24`).
- **FR-044** Een pad dat precies zo bij het team bestaat, mag worden bijgewerkt, ook als het niet aan de regels voor naam en
  lengte voldoet (`P32`). Ook de controle of er een sleutel of token in het pad staat, vervalt dan. De rest van
  FR-041 blijft gelden.
- **FR-045** Elke regel heeft één bron. Het voorstel, het akkoord, de acties zonder kaart en de app gebruiken dezelfde
  regels (contract fase 5, vaste regel).
- **FR-046** Een notitie van het team die geen geldige UTF-8 is, kan niet aangevuld of vervangen worden (`G79`).

### F. De deelkaart

- **FR-047** De kaart staat in de sessie van het voorstel, na de beurten, en niet in het invoervak. Ze heeft geen
  sneltoetsen. Zolang de teamkennis van het project "Updating stopped" toont, staat die kaart er in plaats van de deelkaart
  (`P33`).
- **FR-048** Per notitie toont de kaart één regel in gewone woorden (wat het is en waar het bij het team komt), daaronder
  klein het pad, en de letterlijke tekst, niet te bewerken. Een nieuwe notitie staat er helemaal. Een notitie die het team
  al heeft, toont wat er verandert ("Added", "Removed"), met "Show whole note" voor de hele tekst. Een aanvulling op een
  bestaande notitie wordt zo genoemd (`P44`, `C1` van fase 7).
- **FR-049** De kaart toont de titel en de auteur. Ontbreekt de auteur, dan vraagt de kaart naam en e-mail. BonzaiWork
  neemt ze nooit stil over uit git op de computer (`P27`, `P49`).
- **FR-050** Een notitie van meer dan 15 regels staat ingeklapt. "Share" werkt pas als geen notitie meer ingeklapt is;
  "Do not share" werkt altijd. Een kaart die net verscheen of veranderde, neemt één seconde geen klik aan. Verandert het
  voorstel, dan zegt de kaart "This proposal has changed. Review it again." en begint het uitklappen opnieuw (`P30`).
- **FR-051** De kaart zegt vooraf dat wat gedeeld is niet terug te halen is, en wat wel kan (`P45`).
- **FR-052** De app haalt de voorstellen elke 5 seconden op, en meteen na een voorstel. Op "For you" staan open
  voorstellen, en een uitkomst die pas na wachten kwam (`R20`). Een sessie met een open voorstel telt in de zijbalk en de
  tabbalk als wachtend, net als een open vraag.
- **FR-053** Het akkoord noemt de versie die de kaart toonde; die versie dekt de notities én de auteur. Het akkoord vraagt
  het token van de host (`G63`, `P24`).

### G. Versturen en uitkomsten

- **FR-054** Er is één weg naar het team. Elke poging:
  1. haalt de stand van het team op en zet de kopie gelijk;
  2. controleert dat de kopie schoon is;
  3. gaat na of een eerdere poging al aankwam;
  4. legt precies de paden en bytes van het voorstel vast;
  5. verstuurt naar de hoofdbranch, nooit met geweld.

  Hooguit drie pogingen.
- **FR-055** Een commit heeft de titel van de kaart, de regel "Gedeeld via BonzaiWork", en de naam en het e-mailadres die
  bij de klik waren ingesteld. Er staat geen kenmerk van de sessie in (`P23`).
- **FR-056** Bij een conflict gaat alles of niets. Alleen aanvullingen op `taken.md`, de hub en `_system/Index.md` voegt de
  server samen (`P25`). `taken.md` telt op elke diepte; de hub is `10 Projects/<naam>/<naam>.md` of
  `20 Areas/<naam>/<naam>.md`.
- **FR-057** Na elke uitkomst behalve gedeeld staat de kopie weer gelijk aan het team, en staat de eigen versie in
  `Niet gedeeld/<tijdstip>/<pad>` in het project, nooit over iets heen of door een koppeling heen. Bij een conflict zegt de
  kaart dat de gebruiker de agent kan vragen beide versies samen te voegen en opnieuw te delen. Daar is geen knop voor
  (`P50`).
- **FR-058** Is er geen verbinding, dan wacht een goedgekeurd voorstel en gaat het bij de volgende geslaagde poging, zolang
  de server niet herstart.
- **FR-059** De uitkomst is gedeeld, conflict (met wie de notitie wijzigde), mislukt (met de reden), of afgewezen. De zinnen
  staan in FR-099.
- **FR-060** Een afgewezen voorstel gaat bij de server meteen weg, elk ander 24 uur na de uitkomst. Een goedgekeurd
  voorstel verlaat de lijst nooit zonder kopie in `Niet gedeeld/` (`P35`, `R14`). Dat de gebruiker nee zei, onthoudt de
  app 24 uur, per project en sessie en alleen op dit apparaat: de sessie zegt dan "Not shared: <title>. Nothing was sent
  to the team."

  Twee uitzonderingen. Een conflict of mislukking met notities waarvan nog geen kopie bewaard is, verloopt niet. En een
  voorstel dat nooit is goedgekeurd en bij de start de controle niet meer haalt, eindigt als mislukt, zonder notities en
  zonder kopie (`G89`).
- **FR-061** Na een herstart staat wat bezig was of wachtte weer open, met een nieuwe tijd. De server verstuurt alleen op
  een klik uit dezelfde looptijd (`P31`, `P34`).
- **FR-062** Twee akkoorden tegelijk geven één commit. Versturen twee leden tegelijk, dan gaat de tweede opnieuw (FR-054)
  en kan zijn uitkomst een conflict zijn.
- **FR-099** De app toont van een voorstel dat niet meer op de kaart staat één regel in de sessie, met deze zinnen. Een
  notitie heet in een zin naar haar bestandsnaam zonder map en `.md`, tussen enkele aanhalingstekens. De inhoudsopgave en de
  takenlijst van het team heten "the table of contents" en "the task list". (code)

  | Uitkomst | Zin |
  |---|---|
  | Gedeeld | "Shared with team: <naam>"; bij twee "<naam> and <naam>"; bij meer "<naam>, <naam> and <aantal> more". Hier staan de namen zonder aanhalingstekens |
  | Afgewezen | "Not shared: <title>. Nothing was sent to the team."; zonder titel "Not shared. Nothing was sent to the team." |
  | Wacht op verbinding | "Waiting for a connection. It will be shared when you are online again." |
  | Wacht op de teamkennis | "Wait until the team knowledge of this project is reachable again. It will then be shared automatically." |
  | `unsafe_path` (slot) | "Not shared: <note> cannot be placed there with the team. Ask your agent to choose another place." |
  | `too_large` (slot) | "Not shared: <note> is too large to share." |
  | `secret` (slot) | "Not shared: in <note> there is something that looks like a password or key. Ask your agent to remove it and share again." |
  | `hidden_characters` (slot) | "Not shared: <note> from the team holds a character that Bonzai does not allow: you cannot see it, or it reverses the reading direction. Ask someone on your team to remove it there." |
  | `read_only` (slot) | "Not shared: you cannot share anything with this project’s team. The team administrator can enable it." |
  | `no_access` (slot) | "Not shared: Bonzai has no access to this project’s team. The team administrator can give you access." |
  | `not_clean` | "Not shared: the team knowledge of this project could not be updated. Check Settings › Team knowledge of the project." |
  | `conflict` | "Not shared: <wie> changed <note> just before. Ask your agent to combine both versions and share again." |
  | `conflict` op een notitie die nieuw was | "Not shared: the team already has a note called <note>. Ask your agent to combine both versions and share again." |
  | `layer_gone` | "Not shared: this project no longer has team knowledge." |
  | `restarted` | "Not shared: Bonzai was restarted before the proposal could be sent. Ask your agent to share again with /share." |
  | onbekend | "Sharing failed. Nothing was shared. Try again." |

  Kent de app de notitie niet, dan staat er "a note" (bij `secret` "one of the notes", bij `conflict` "one of these notes");
  is niet bekend wie de notitie wijzigde, dan "someone on your team". Bij wachten staat de knop "Do not share". Is de eigen
  versie bewaard, dan volgt "Your own copy is in your project, under Not shared (<moment>)." Een reden met "(slot)" heeft een
  slot en een neutrale kleur: het is geen storing, want een regel of een beheerder houdt het tegen. De andere mislukkingen
  en een conflict hebben de foutkleur.

### H. Acties zonder kaart

- **FR-063** Er zijn drie acties zonder kaart. Elk is één commit met een vaste titel en de regel "Gedeeld via BonzaiWork":
  "Taak afgevinkt", "Taak weer open", "Taak gedeeld" en "Notitie teruggezet" (`T6`).
- **FR-064** De server maakt de nieuwe tekst zelf uit de actie. Het verzoek noemt alleen de taak of het pad en een versie;
  er gaat nooit tekst uit het verzoek naar het team (`E` van fase 6).
- **FR-065** Een actie vraagt hetzelfde token van de host als het akkoord op een kaart (`T9`).
- **FR-066** Er is geen wachtrij. Zonder verbinding mislukt de actie en staat alles zoals het stond (`T7`).
- **FR-067** Een actie voegt nooit samen. Wijzigde het team het bestand intussen, dan leest de server opnieuw en past hij
  de actie opnieuw toe, hooguit drie keer (`A2`).
- **FR-068** Voor acties gelden dezelfde regels als voor delen, en de regel voor paden zonder uitzondering. Een vakje in een
  bestand dat die regel weigert, staat in de lijst maar is niet af te vinken, met de reden (`A1`).
- **FR-069** Afvinken en weer openzetten wachten vijf seconden in de app, met "Undo". Pas daarna gaat de vraag naar de
  server, en kan het niet meer ongedaan. Zonder ingestelde naam en e-mail begint het niet (`P38`).
- **FR-070** Een eigen taak delen gaat in twee stappen: een voorvertoning van de hele regel met een versie, en een
  bevestiging voor precies die versie. De regel is hoogstens 500 tekens en heeft geen afbeelding, ingesloten notitie of
  HTML. Pas als hij bij het team staat, gaat hij uit de eigen lijst (`P39`, `A6`).
- **FR-071** Terugzetten geldt voor één notitie en noemt wat de gebruiker zag. Het haalt nooit iets weg en draait nooit een
  hele wijziging terug (`P42`, `A3`). Wijzigde iemand de notitie intussen, dan zegt de app "Not put back: someone changed
  <note> in the meantime. Review the newest version first.", met de knop "View newest version". Die gaat naar "Files" van
  het project en opent de notitie onder `_gedeeld/` in het documentpaneel (`A35` van fase 7).
- **FR-072** De AI heeft voor deze drie acties geen hulpmiddel. `taak_afvinken` weigert bij een taak van het team, en
  `taak_toevoegen` schrijft altijd in een eigen lijst (`P41`).

### I. Geschiedenis en Updates

- **FR-073** Een project met teamkennis heeft twee geschiedenissen: de eigen en die van het team. Zonder teamkennis alleen
  de eigen (`H1`).
- **FR-074** Een regel van de geschiedenis van het team noemt:
  - de wijziging en wie het deed;
  - wanneer, en de titel;
  - de bestanden, en welke nieuw waren;
  - de soort (inrichten of een van de acties);
  - of hij van de gebruiker is.

  Het e-mailadres gaat niet naar de app. Er zijn hoogstens 30 regels, de nieuwste; meer is niet op te
  vragen.
- **FR-075** Updates toont de geschiedenis van het team, ook wat buiten BonzaiWork om kwam (`P43`).
- **FR-076** Onder een beurt in een project staat alleen de uitkomst van een deelactie (`C1` van fase 6).

### J. Taken en `@naam`

Hoe een taak geschreven wordt, en hoe BonzaiWork taken vindt en ordent, staat in [taken](../taken/spec.md). Hier staat
alleen wat met het team te maken heeft.

- **FR-077** Eigen taken van een project staan in `10 Projects/<project>/taken.md`. Taken van het team staan in `taken.md`
  in de wortel van de teamkennis; dat bestand ontstaat bij de eerste gedeelde taak. Bij elke taak geeft de server de laag
  en het project mee (`T4`).
- **FR-078** BonzaiWork leest de teamlijst uit `team.md`, `_meta/team.md` of `knowledge/team.md` in de teamkennis: het
  eerste dat te lezen is. Een bestand boven 512 KiB telt niet; dan komt het volgende.
- **FR-079** De eigen `@naam` volgt uit de instelling van de gebruiker en de regels van `team.md` met zijn naam of
  e-mailadres. Levert dat niets op, dan telt zijn voornaam (zonder accenten, in kleine letters), ook als er wel een `team.md`
  is.
- **FR-080** Deelt de gebruiker een eigen taak, dan blijft een eigenaar die er al staat behouden. Heeft de taak er geen, dan
  komt de eigenaar alleen uit `team.md` van dat project. Staat de gebruiker daar niet in, dan krijgt de taak geen eigenaar.

### K. Weghalen

- **FR-081** Teamkennis weghalen gaat zoals in US-10. Bij het team verandert niets.
- **FR-082** Verwijdert de gebruiker een project, dan haalt de app ook de teamkennis weg. Met de vlag uit niet: de kopie van
  het team en haar regel in de lijst van breinen blijven dan op schijf staan.
- **FR-083** Verdwijnt de map van een project buiten de app om, dan stopt de teamkennis. Voorstellen wachten tot de
  teamkennis ook uit de lijst van breinen weg is.

### L. Teksten en de app

- **FR-084** In wat de gebruiker leest, staan geen woorden uit git. Elke tekst staat in `copy.ts` of `copy/`, met één
  woord per zaak ("team knowledge") (`V3-2`).
- **FR-085** Elke fout heeft één zin, met een volgende stap waar die er is.
- **FR-086** De app is Engels. De AI spreekt Nederlands, net als de zinnen die de server de AI geeft (`V3-2`).
- **FR-087** Wie het project ziet en de teamkennis zijn twee dingen, elk met een eigen naam en één regel uitleg. Onder het
  invoerveld op de pagina van het project staan ze als pillen: "Only you" ("With your team" staat op slot) en "Team
  knowledge" of "No team knowledge". De tab "Members" toont ze ook allebei (`P46`; zie §13, K27). Met de vlag uit zijn
  deze pillen en de tab er niet (FR-092); de pil met het project blijft.
- **FR-088** De live app doet nooit alsof. Een functie zonder route op de server staat op slot, met de reden. Dat geldt voor
  leden en voor de zichtbaarheid van een project (`V2-6`). Teamkennis die met de vlag uit staat, is geen functie op slot:
  die is weg uit de app (FR-092).

### M. Teamkennis uit: de eerste release **[VLAG UIT]**

De eigenaar koos op 18 december 2026 voor een eerste release zonder teamkennis (`OV-01`). Dit is de stand die een gebruiker
nu krijgt. Hoe je de vlag omzet, staat in [release-switch.md](release-switch.md).

- **FR-089** Eén vlag, `bonzaiworkTeamKnowledge`, zet alle teamfuncties samen aan of uit. De standaard is uit. De server
  leest de vlag uit `DEN_FEATURE_BONZAIWORK_TEAM_KNOWLEDGE`, alleen bij de start: omzetten vraagt een herstart. Een
  ongeldige waarde geeft de standaard, dus uit. De app vraagt de stand op bij `GET /bonzaiwork/brains/capabilities`; geen
  geldig antwoord binnen 5 seconden telt als uit.
- **FR-090** Met de vlag uit gaat er niets van of naar een team. De server haalt geen teamkennis op, werkt haar niet bij en
  verstuurt niets. Opgeslagen deelvoorstellen laadt en wijzigt hij niet. De routes die alleen voor teamkennis zijn,
  antwoorden `404 feature_disabled` (plan §7.2).
- **FR-091** Met de vlag uit krijgt de AI niets van het team mee:
  - geen instructies, skills of commando's van een team;
  - geen `/delen` en `/share`. De server haalt de bestanden uit zijn eigen map weg, en ook een eigen commando met een van
    die namen gaat niet naar de engine;
  - geen `brein_delen`, `breinen_lijst`, `brein_zoeken` en `brein_lezen`. Een aanroep geeft "Teamkennis staat uit.";
  - geen vaste regels over het team (FR-027);
  - geen toegang tot de kopieën van teams en de map met hun context: lezen, schrijven en elk shell-commando dat zo'n pad
    noemt, zijn dicht. Het blijft een vangrail (BG-02).

  Eén uitzondering: het meegeleverde commando `retrieve` legt ook dan nog uit dat `_gedeeld/` het brein van het team is, en
  noemt `/delen` (plan §7.5).
- **FR-092** Met de vlag uit toont de app geen teamkennis. Dit is weg, niet op slot:
  - in "New project" de keuze "Start from" en de zichtbaarheid; een nieuw project is altijd privé;
  - op de pagina van een project de pillen voor zichtbaarheid en teamkennis, en de tab "Members" (een link ernaartoe opent
    de sessies);
  - in de instellingen van een project de rij "Who can see this project", ook in het overzicht;
  - "Visibility" in het menu van een sessie, `/share` en `/delen` in elke lijst, de deelkaart en de regel onder een beurt.
    Een getypt `/share` of `/delen` gaat niet weg;
  - "Team knowledge" en de wijzigingen van het team in Updates, "From your team" bij "Files", "Team tasks", en de knop
    "Share" bij een taak;
  - "Other projects" bij Access, en de keuze van breinen in de editor van een routine;
  - in de geschiedenis van een sessie de vraag van `/delen`, toestemmingen om een ander brein te lezen, en stappen met een
    hulpmiddel van het team of met `_gedeeld`. Zo'n vraag of toestemming is niet meer goed te keuren, alleen af te wijzen.

  De groep "Team knowledge" in de instellingen van een project heet dan "Your history" en toont alleen de eigen
  geschiedenis. "Name and email shown with what you share" staat er alleen als teamkennis of de externe opslag van My agent
  aan staat.
- **FR-093** Stond er al teamkennis op het apparaat, dan maakt de server haar los voordat de AI de map gebruikt. Uit de map
  van het project gaan de koppeling `_gedeeld` en wat BonzaiWork zelf in het configbestand zette; de kopieën van skills
  verdwijnen uit de map van de app. Wat blijft: de kopie van het team, haar regel in de lijst van breinen, de deelvoorstellen,
  en alles wat de gebruiker zelf maakte, ook een eigen map `_gedeeld`. Losmaken gebeurt bij de start, elke 10 seconden
  opnieuw, en vóór elk verzoek aan de engine. Het geldt voor elke workspace en elke map in `10 Projects`, ook zonder
  workspace. Staat de vlag weer aan, dan koppelt de server dezelfde kopie opnieuw, zonder te klonen.
- **FR-094** Kan de server een map niet veilig losmaken, dan weigert hij elk verzoek aan de engine voor die map en voor
  mappen erboven of eronder (`503 team_context_blocked`), in plaats van oude context te laden. De app houdt de beurt tegen
  en zegt "Bonzai couldn't prepare this project safely. Reopen the project and try again." Bij elk volgend verzoek probeert
  de server het opnieuw, dus na herstel van het bestand werkt het weer zonder herstart. Wanneer losmaken niet lukt, staat in
  RG-35.
- **FR-095** Met de vlag uit leest BonzaiWork alleen taken uit My agent en zijn projecten; `_gedeeld` slaat het over. Een
  dagplan met taken die daardoor verborgen zijn, wordt niet getoond, goedgekeurd, afgewezen of vervangen. Kaarten met een
  belofte uit een notitie zijn verborgen en worden niet nieuw voorgesteld, ook als het een eigen notitie was: de opslag
  onthoudt niet uit welke notitie de tekst kwam. Beloftes uit mail blijven. Wat verborgen is, blijft op schijf.

## 8. Niet-functionele eisen

| ID | Eis | Hoe het bewaakt wordt |
|---|---|---|
| **NFR-01** Vertrouwelijkheid | Er gaat niets naar het team zonder handeling van de gebruiker. De tests zijn als aanvaller geschreven: ze laten zien wat niet kan. | Tests als aanvaller; vier security-reviews in fase 5; een beveiligingsreview op het geheel in fase 8 |
| **NFR-02** Geen lek | Wat de gebruiker niet koos, komt in geen enkele vorm in een notitie | De lektoets (§10, SC-03) |
| **NFR-03** Integriteit | Wat bij het team aankomt, is byte voor byte wat de kaart toonde | Controle op het geheel in fase 5 |
| **NFR-04** Geen verlies | Elke weg die iets niet deelt of terugzet, laat een kopie achter. Schrijven gaat atomair. Een onleesbaar bestand gaat opzij en wordt nooit overschreven | `sharing.test.ts`, `sync.test.ts`, `plain-fs.test.ts` |
| **NFR-05** Platform | Harde eisen E1 (zelfstandige app, git mee), E6 (geen cloud van OpenWork) en E7 (geen code uit `/ee`). Alleen engine v2. macOS, Windows en Linux | Op macOS en Windows niet gemeten in de app (SC-06) |
| **NFR-06** Tijd | Vóór een beurt hoogstens ongeveer 5 seconden. Ophalen hoogstens 600 seconden. Versturen 60 seconden per push en drie pogingen. De app wacht hoogstens 240 seconden op een akkoord | Waarden in de code (plan.md §8) |
| **NFR-07** Grenzen | 20 notities, 256 KiB per notitie, 1 MiB samen, een verzoek hoogstens 2 MiB | `share.test.ts` |
| **NFR-08** Vangrail is geen slot | Alles wat de shell van de AI kan omzeilen, heet een vangrail en staat bij de bekende grenzen | §12 |
| **NFR-09** Ontwerp | De schermen volgen het ontwerpsysteem en `DESIGN.md` | Reviewer `ontwerp-teksten-review` |

## 9. Kernbegrippen en toestanden

| Begrip | Wat het vasthoudt |
|---|---|
| Brein in de lijst | Project (workspace), soort (`personal` of `shared`), pad, link, branch, laatst bijgewerkt |
| Deelvoorstel | id, project, sessie, titel, notities (pad, inhoud, de versie van het team waarop het voortbouwt), versie, auteur, tijd, toestand, akkoord gegeven, uitkomst, waarop het wacht |
| Uitkomst | tijd, commit (bij gedeeld), probleem, pad en regel, wie het eerder wijzigde (bij conflict), waar de eigen versie staat, of de uitkomst pas na wachten kwam |
| Actie zonder kaart | soort (afvinken, weer openzetten, taak gedeeld, notitie teruggezet), doel (taak of pad), versie |
| Regel van de geschiedenis | commit, auteur, tijd, titel, bestanden, nieuwe paden, soort, van de gebruiker |
| Taak | tekst, laag (eigen of team), project, eigenaar (`@naam`), datum, afgevinkt |
| Auteur | naam, e-mailadres |
| Teamlijst | `@naam` → naam of e-mailadres |

**Toestanden van een deelvoorstel**

| Toestand | Betekenis | Volgende |
|---|---|---|
| `open` | Wacht op de klik | `sharing` (delen), `rejected` (niet delen), vervangen door een nieuw voorstel, verlopen na 24 uur |
| `sharing` | De klik is gegeven, de server is bezig | `shared`, `conflict`, `failed`, `waiting` |
| `waiting` | Goedgekeurd, maar geen verbinding of geen teamkennis | `sharing` bij de volgende geslaagde poging; `rejected` als de gebruiker het intrekt; `open` na een herstart |
| `shared` | Staat in de hoofdbranch van het team | – (24 uur in de lijst) |
| `conflict` | Een collega wijzigde een van de notities; niets gedeeld | – (eigen versie in `Niet gedeeld/`) |
| `failed` | Niets gedeeld, om een andere reden | – (eigen versie in `Niet gedeeld/` als het goedgekeurd was) |
| `rejected` | De gebruiker zei nee | – (meteen uit de lijst) |

Redenen bij `failed`: een geheim, te groot, een onveilig pad, de kopie niet schoon, alleen lezen, geen toegang,
teamkennis weg, onzichtbare tekens in wat het team al had, herstart na akkoord, of onbekend.

## 10. Succescriteria

| ID | Criterium | Hoe gemeten | Stand op 25 december 2026 |
|---|---|---|---|
| **SC-01** | Er gaat niets naar het team zonder klik of actie van de gebruiker | Tests als aanvaller en security-reviews | Gehaald: de vierde review van fase 5 vond geen weg, ook de review op het geheel in fase 8 niet. Wel met de bekende grens BG-01 |
| **SC-02** | Wat gedeeld wordt, komt byte voor byte aan, met de juiste auteur en zonder kenmerk van de sessie | Controle op het geheel, fase 5 | Gehaald |
| **SC-03** | De lektoets geeft schoon op alle gevallen | 8 gevallen, elk twee keer gespeeld | Gehaald met de modellen van de bouw (ronde 4: 16 van 16). Met het model van het product: niet gedaan |
| **SC-04** | Iemand die het plan niet kent, kan delen, ziet wat er gaat en kan het tegenhouden | Gebruikerstests in de demo | Gehaald: niets ging zonder klik en tegenhouden was overal duidelijk. Er staan nog punten open (`G109`) |
| **SC-05** | Bij een conflict, zonder verbinding, na een herstart en bij weghalen gaat geen werk verloren | Tests | Gehaald in tests. Bij een harde stop kunnen er twee kopieën ontstaan (RG-06) |
| **SC-06** | Teamkennis toevoegen en gebruiken werkt op macOS en Windows | Metingen per platform | Niet gemeten in de app. De 15 unittests die op 17 december op een Mac faalden, zijn op 18 december 2026 opgelost; een paar worden daar overgeslagen, met de reden in de uitvoer. Twee punten in de app op macOS staan open: RG-14 en RG-34 (`G123`) |
| **SC-07** | Een team kan een lege repository inrichten en ermee werken | Gebruik door een echt team | Niet gemeten: geen team gebruikt het |
| **SC-08** | Leden kunnen rechtstreeks naar de hoofdbranch versturen | Instelling van de repository van het team | Niet ingericht; is een voorwaarde (`delen-op-verzoek.md` §9b) |

## 11. Randgevallen

| ID | Situatie | Wat er gebeurt | Herkomst |
|---|---|---|---|
| RG-01 | De hoofdbranch is beschermd | Versturen wordt geweigerd met "geen recht om te versturen"; de eigen versie staat in `Niet gedeeld/` | `P3` |
| RG-02 | De gebruiker mag alleen lezen | De knop om te delen werkt, en de weigering komt na de klik, met de reden. Na het geven van toegang kan "geen toegang" nog tot tien minuten blijven staan | `G106` |
| RG-03 | Een collega wijzigde dezelfde notitie | Conflict: niets gedeeld, eigen versie in `Niet gedeeld/`, de kaart noemt wie | `P25` |
| RG-04 | Twee leden versturen tegelijk | De tweede haalt opnieuw op en probeert het opnieuw, hooguit drie keer | FR-062 |
| RG-05 | Geen verbinding bij de klik | Het voorstel wacht en gaat zodra het kan; na een herstart vraagt de kaart opnieuw | `P34` |
| RG-06 | De server stopt hard tijdens het versturen | De commit blijft in de kopie staan. Het eerstvolgende bijwerken zet de kopie terug en bewaart die tekst in `_bewaard/`, en het voorstel staat weer open. Twee kopieën van dezelfde tekst zijn mogelijk | `G81` |
| RG-07 | Herstart nadat een verzending aankwam maar voor de uitkomst bewaard was | Een nieuwe klik geeft "gedeeld" als de inhoud er al staat, of "conflict" als een collega de notitie ertussen wijzigde | `P34` |
| RG-08 | De opslag van de voorstellen is onleesbaar | Het bestand gaat opzij, wordt nooit overschreven, en de server werkt door. Zijn alleen een of meer voorstellen erin onleesbaar, dan gaat ook eerst het hele bestand opzij; de leesbare voorstellen blijven | `G82`, code |
| RG-09 | De lijst van breinen is onleesbaar | De laatste goede kopie komt terug. Is die er niet, dan voegt de gebruiker zijn teamkennis opnieuw toe | `G82` |
| RG-10 | De map van een project verdwijnt buiten de app om | De teamkennis stopt. Voorstellen wachten op de teamkennis | FR-083 |
| RG-11 | Iets schrijft buiten BonzaiWork om in de kopie van het team, ook via `_gedeeld` | Bij het bijwerken komt er een kopie in `_bewaard/` en gaat de kopie terug naar het team | `P18`, `G50` |
| RG-12 | Er veranderde te veel buiten BonzaiWork om (meer dan 100 bestanden of 10 MiB) | De kopie blijft staan en de status meldt een fout | FR-016 |
| RG-13 | De sleutel van de server veranderde | Het bijwerken stopt tot de gebruiker de nieuwe sleutel bevestigt | `G96` |
| RG-14 | Een notitie van het team heeft een naam die elders met losse accenttekens (NFD) is vastgelegd, op een Mac | Kan daar niet worden bijgewerkt, zo bedoeld. De zin zegt ten onrechte dat er een map in de weg staat | `G123`, open |
| RG-15 | Een emoji met een variatieteken, of emoji met een verbindingsteken ertussen | Toegestaan, op elk platform. De tests weigerden ze onder Bun; dat is op 18 december 2026 opgelost. De app had er geen last van | `G123` |
| RG-16 | Variatietekens bij Chinese of Japanse tekens, of het lege brailleteken | Geweigerd als onzichtbaar teken | `G70` |
| RG-17 | Een letter die op een andere lijkt (een Cyrillische A) in een pad | Niet geweigerd | `G71` |
| RG-18 | Twee spaties aan het eind van een regel (een harde regelovergang) | Geweigerd | `P36` |
| RG-19 | Meer dan 20 notities of een notitie boven 256 KiB | Geweigerd; delen in meer keren | `P24` |
| RG-20 | Engine v1 | `brein_delen` weigert met een zin | `G64` |
| RG-21 | Geen naam en e-mail ingesteld | De kaart vraagt ze; de server weigert het akkoord zonder | `P27` |
| RG-22 | `/share` in een project zonder teamkennis | De AI zegt dat er geen teamkennis is en stopt. Zijn zin verwijst nog naar "het tabblad Brein" | `G107` |
| RG-23 | De gebruiker sluit de app binnen vijf seconden na afvinken | Er is niets gedeeld; de taak staat de volgende keer weer open | `P38` |
| RG-24 | Een notitie is na de gekozen wijziging hernoemd en wordt teruggezet | Ze komt onder de oude naam terug, naast de nieuwe | `G91` |
| RG-25 | Een gearchiveerd project | Zijn teamkennis wordt nog steeds bijgewerkt | `G38` |
| RG-26 | Iemand pusht buiten BonzaiWork om code voor Obsidian naar het team | Bij het ontvangen niet gecontroleerd; die staat via `_gedeeld` in de kluis van een collega | `G118` |
| RG-27 | Dieper in de teamkennis staat een `CLAUDE.md` | De engine laadt hem zodra de AI daaronder leest, zonder grens voor instructies | `G53` |
| RG-28 | My agent staat buiten de thuismap | `AGENTS.md` van My agent komt niet vanzelf mee; de app geeft hem zelf mee. Niet gemeten | `P20` |
| RG-29 | Een ander programma maakt een workspace op het pad van de kopie van het team | Een sessie daar kan in de kopie schrijven. Kan alleen buiten de app om | `G20`, `G29` |
| RG-30 | De lijst van breinen laadt niet (met de vlag aan) | De groep "Team knowledge" toont het formulier alsof er geen teamkennis is, zonder foutmelding, en de pil zegt "No team knowledge" | plan.md §9.4 |
| RG-31 | Een geschiedenis laadt niet | Ze toont "No changes yet.", net als een lege geschiedenis | plan.md §9.4 |
| RG-32 | My agent (met de vlag aan) | `/delen` staat niet in het menu met `/`, maar wel in de lijsten met werkwijzen van My agent en van de instellingen. Updates van My agent toont een sectie "Team knowledge" | plan.md §9.4 |
| RG-33 | De lijst van breinen is nog aan het laden (met de vlag aan) | `/share` en "Share with team…" staan even open, ook in een project zonder teamkennis | plan.md §9.4 |
| RG-34 | Op een schijf die hoofdletters niet onderscheidt, staat een bestand dat niet gedeeld wordt op een naam die alleen in hoofdletters verschilt van een notitie die binnenkomt | Git weigert het bijwerken en de status meldt een conflict, zonder bestanden | `G123`, open |
| RG-35 | **[VLAG UIT]** De server kan bestaande teamkennis niet veilig losmaken: het configbestand is ongeldig, heeft `instructions`, `skills` of `commands` dubbel of is geen gewoon bestand, `.opencode` is een koppeling, `instructions` of `skills` is geen lijst, of de gebruiker paste een commando van het team aan | De map blijft dicht voor de AI (`team_context_blocked`) tot de gebruiker het bestand herstelt of het aangepaste commando weghaalt | FR-094 |
| RG-36 | **[VLAG UIT]** De vlag gaat uit terwijl er een deelvoorstel open staat, en later weer aan | Het voorstel blijft bewaard. Na het aanzetten gelden de gewone regels: wat open stond en ouder is dan 24 uur, vervalt meteen; wat bezig was of wachtte, staat weer open | Afgeleid uit de code (`load`, `expired`) |

## 12. Bekende grenzen

Grenzen die de eigenaar zag en liet staan. Een grens die met de shell van de AI te omzeilen is, heet hier een vangrail.

| ID | Grens | Gevolg | Stand |
|---|---|---|---|
| BG-01 | Het token van de host staat in een bestand dat elk programma van dezelfde gebruiker kan lezen | Een AI met de shell kan zelf akkoord geven, of buiten BonzaiWork om versturen | Gezien op 15 december 2026 en gelaten (`G63`, `G113`). Na de MVP: bevestigen in een venster van het besturingssysteem, of het token versleuteld bewaren |
| BG-02 | De AI van een teamlid heeft een shell | Een model dat zich laat ompraten, kan code uit de teamkennis uitvoeren. De regel en de vangrail vangen `cd _gedeeld && …` en hoofdletters niet | Gelaten (`G115`). Na de MVP: een zandbak of toestemming |
| BG-03 | Schrijven in `_gedeeld` is voor de hulpmiddelen dicht, niet voor de shell | De server controleert vóór elke deelactie dat de kopie schoon is | Vangrail (meting M4) |
| BG-04 | De AI kan zonder kaart eigen werkwijzen maken in My agent, en tekst die de AI leest kan daar een blijvende instructie neerzetten | Een omgepraatte AI kan `/delen` vervangen door een eigen versie | Beslist op 17 december 2026 voor de MVP (`G116`, `G117`) |
| BG-05 | Wat een mens op de kaart niet ziet, kan toch meegaan: een variatieteken na een emoji, tabs midden in een regel, woordkeus | In theorie verborgen informatie | Gelaten (`G74`); strenger kan alleen ten koste van gewone tekst |
| BG-06 | De patronen voor geheimen zien niet elke schrijfwijze | Een sleutel staat dan wel zichtbaar op de kaart | Gelaten (`G78`) |
| BG-07 | Code voor Obsidian die buiten BonzaiWork om bij het team komt, wordt bij ontvangen niet gecontroleerd | Een lid met schrijfrecht kan code neerzetten die bij een collega met die plug-in draait | **[OPEN]** (`G118`). De waarschuwing in `brein-beheer.md` ontbreekt nog |
| BG-08 | Zoeken vanuit My agent in de teamkennis van een project is niet af te sluiten | De AI in My agent kan de inhoud van elke teamkennis vinden zonder de toestemming die `brein_lezen` vraagt | Gelaten (`G55`) |
| BG-09 | De engine laadt een `AGENTS.md` of `CLAUDE.md` uit de mappen boven een bestand dat de AI leest | De `AGENTS.md` van het team staat na lezen onder `_gedeeld/` twee keer in de context | Gelaten (`G53`, `G55`) |
| BG-10 | `_bewaard/` en `Niet gedeeld/` hebben geen grens en worden niet opgeruimd | De map groeit; opruimen kan alleen buiten de app | Na de MVP (`G52`, `G97`) |
| BG-11 | "Van jou" volgt uit het e-mailadres in de commit | Wie naar de repository mag schrijven, kan zich als de gebruiker voordoen in Updates | Grens van git (`G90`) |
| BG-12 | Een beschermde hoofdbranch werkt niet | Geen goedkeuring door een tweede lid | Na de MVP: goedkeuren in de app over SSH (`P3`) |
| BG-13 | Alleen een repository met `_system/Registry.md` of een lege kan teamkennis worden | Een bestaande repository met een andere indeling kan niet | Beslist op 15 december 2026 (`P9`) |
| BG-14 | Het filter voor skills en commando's van het team is streng | Ook gewone tekst kan geweigerd worden, zoals `@naam` in een commando | Gelaten (`P16`) |
| BG-15 | Instructies, skills, commando's en werkwijzen van het team zijn niet via de app te wijzigen | Dat gaat in de repository zelf | Gelaten (`P26`) |
| BG-16 | Wat gedeeld is, haal je niet terug | Een gedeelde taak komt niet terug in de eigen lijst; een gedeelde notitie gaat bij het team niet weg | Na de MVP, als gebruikers erom vragen (`P45`) |
| BG-17 | Bestanden die geen Markdown zijn, staan niet in de geschiedenis van My agent | Geen geschiedenis en geen herstel voor bijvoorbeeld een presentatie | **[OPEN]** (`G25`) |
| BG-18 | Een project hernoemen verandert alleen de naam in de app | De map en de hub houden de oude naam | Gelaten (`G28`) |
| BG-19 | Eigen skills en commando's van My agent blijven op het apparaat | Ze gaan niet mee naar een tweede apparaat | Na de MVP (`P21`) |
| BG-20 | De server herkent zijn commando's in het configbestand van het project aan een vingerafdruk van de tekst | Eigen commando's blijven staan, en bij dezelfde naam wint dat van de gebruiker. Paste de gebruiker een commando van het team aan, dan blijft het ook na ontkoppelen staan. Met de vlag uit houdt het de map dicht, want er kan nog tekst van het team in staan (RG-35) | Gebouwd op 18 december 2026. Daarvoor beheerde de server de hele sleutel (`G51`; K28) |
| BG-21 | Teamkennis en projectchats in de wortel van My agent werken nooit samen | Staat teamkennis aan, dan telt `bonzaiworkRootChats` niet en draait een nieuwe chat in de map van het project | Zo gebouwd; zie [project-chat-root](../project-chat-root/spec.md) |

## 13. Waar de bronnen elkaar tegenspreken, en wat deze specificatie aanhoudt

De nummers K1 tot en met K25 komen uit de catalogus van besluiten die voor deze specificatie is gemaakt. K26 en
K27 zijn bij het nalezen van de code gevonden, K28 bij het bijwerken op 25 december 2026.

| # | Wat de bronnen zeggen | Deze specificatie houdt aan |
|---|---|---|
| K1 | `projectbrein-sjabloon` zegt dat er na de eerste commit "alleen Markdown vanzelf" meegaat | Er gaat niets vanzelf (FR-013). De zin komt uit het oude model met vastleggen per beurt |
| K2 | "Alleen na een handeling van de gebruiker" (`5.1`, `D1`, `W4`) | Het inrichten van een lege repository is een vierde weg naar het team, zonder kaart, en verstuurt ook bestanden die geen Markdown zijn (FR-009). Of dat zo blijft: `OV-13` |
| K3 | `na-mislukt-delen-eigen-versie-bewaard`: zonder verbinding "gaat het mee zodra het kan" | Klopt alleen binnen één looptijd van de server (FR-058, FR-061) |
| K5 | `dromen` spreekt van "gedeelde projectchats" | Een sessie is altijd privé (`V3-7`). Het besluit over dromen is van vóór delen op verzoek |
| K6 | "Alleen `/share` deelt" (`V3-7`) | `/share` is de enige weg voor eigen tekst. De drie acties zonder kaart sturen ook iets naar het team (FR-063) |
| K7 | "Share with team…" in het menu van een sessie; geen besluit zegt wat het start | Het stuurt het commando `share` in de sessie, hetzelfde als `/share` typen (FR-031) |
| K10 | "Teamkennis" was een werkwoord tot de UX-expert koos; nu staat er "team knowledge" | **[OPEN]** of het woord definitief is (`OV-18`) |
| K11 | `live-doet-niet-alsof` zegt dat de demo `sharing` aanzet | De demo zet het niet meer aan (`P46`, code) |
| K12 | Contract fase 6: H2 (een hele beurt terugzetten in de eigen geschiedenis) tegenover A4 (alleen een notitie) | A4: in een project alleen een notitie; een hele beurt alleen op de pagina van My agent |
| K13 | Contract fase 6: T5 en A5 ("geen extra bevestiging") tegenover A6 (voorvertoning) | A6 (FR-070) |
| K14 | De uitzondering voor een bestaand pad (`P32`) tegenover "de padregel zonder uitzondering" voor acties (`A1`) | Voor acties geldt geen uitzondering (FR-068). Of dat zo bedoeld is, staat nergens |
| K15 | "Er zijn nog geen gebruikers" draagt "geen schakelaar en geen overgang" (`V7`) | Historische keuze tijdens de bouw: die ging zonder schakelaar. De regel van `AGENTS.md` geldt voor zichtbare wijzigingen; voor de eerste release is een schakelaar gekozen en gebouwd (`OV-01`, FR-089) |
| K16 | De sjablonen zijn hier aangepast, de twee repositories met de sjablonen niet (`G110`) | Deze specificatie beschrijft de kopie in de repo. Wie de sjablonen opnieuw ophaalt, haalt de oude tekst terug |
| K17 | De besluiten citeren Nederlandse teksten van de app | Het gedrag klopt, de woorden niet: de app is Engels (`V3-2`) |
| K18 | `bonzaiwork-onderdelen`: "de AI maakt of wijzigt geen eigen skill" | Wordt niet afgedwongen (BG-04) |
| K21 | Woorden met meer betekenissen | §3 |
| K23 | Geen besluit regelt leden, `team.md` of `@naam` | US-11 en FR-077 tot en met FR-080 beschrijven de code. Of dat zo blijft: `OV-05`, `OV-19` |
| K25 | Welke `HARNESS/vault/` geldt in een project met teamkennis | Het commando `/delen` leest de werkwijze van het team (`_gedeeld/HARNESS/vault/`). Voor de andere commando's staat het nergens (`OV-15`) |
| K26 | `sync-is-code` zegt "fetch bij openen" | De code haalt bij de start niet op. Het eerste bijwerken komt vóór de eerste beurt, bij lezen of zoeken, met "Update now", of na 10 minuten (FR-014) |
| K27 | `wie-het-project-ziet-en-teamkennis` en `architectuur/ui-app.md` zetten de twee pillen in de kop van het project | Ze staan onder het invoerveld op de pagina van het project; de kop heeft geen pillen (FR-087) |
| K28 | `delen-op-verzoek-afwijkingen.md` (`G51`) zegt dat de server de sleutel `commands` helemaal beheert en eigen commando's verdwijnen | Sinds 18 december 2026 niet meer: alleen de eigen commando's van de server gaan weg (FR-021, BG-20) |

De verschillen tussen de documentatie van de server en de code staan in [plan.md](plan.md) §12.

## 14. Open vragen voor de volgende ronde

Eerst de vraag voor de eerste release, dan de vragen over het ontwerp, dan losse punten.

### Voor de eerste release

- **OV-01 [BESLOTEN, 2026-12-18] Teamkennis staat uit in de eerste release.** De code en bestaande gegevens blijven;
  de schakelaar `bonzaiworkTeamKnowledge` zet alle teamfuncties samen uit (§7 M). My agent houdt geschiedenis alleen op dit apparaat bij en de
  eerste build heeft geen updater. Zie [release-instellingen](release-switch.md). Vóór een release mét teamkennis
  geldt de lijst voor de livegang in [plan.md §11](plan.md#11-lijst-voor-de-livegang).

### Over het ontwerp

- **OV-02** Is een git-repository per team, over SSH met de eigen sleutels van elk lid, de goede drager voor gebruikers
  die niets van git weten? Zonder SSH-sleutel is er geen teamkennis, en de repository en de rechten beheert iemand buiten
  de app.
- **OV-03** Eén teamkennis per project, of kennis van een team of organisatie los van projecten? Het plan noemt delen naar
  een ander brein als volgende stap.
- **OV-04** Rechtstreeks naar de hoofdbranch, of eerst goedkeuren door een tweede lid (BG-12)? Nu moet de repository van het
  team daarvoor anders ingesteld worden dan veel teams gewend zijn.
- **OV-05** Wie is het team? Leden, uitnodigen en rollen bestaan niet; `team.md` maakt iemand met de hand; een identiteit
  per persoon ontbreekt.
- **OV-06** Moet een project of sessie met het team gedeeld kunnen worden? Nu staat "With your team" op slot en is een
  sessie altijd privé (`V3-7`). Weghalen tot het er is, is niet gekozen.
- **OV-07** De kaart toont de letterlijke, volledige tekst als enig blok, en delen kan pas als alles uitgeklapt is. Is dat
  te volgen voor een gebruiker, of hoort er een leesweergave of samenvatting bij? Reviewers noemden het pad en de
  inhoudsopgave tot het eind een probleem.
- **OV-08** Moet de AI de notities schrijven, met de lektoets als bewaking, of kiest de gebruiker bestaande notities om te
  delen? Een zwakker model volgt het commando mogelijk slechter (`G66`).
- **OV-09** Is ontvangen elke 10 minuten en vóór elke beurt goed, of moet het bij openen of alleen op verzoek (K26)?
- **OV-10** Mag de AI van een teamlid code van het team uitvoeren via de shell (BG-02)? Een zandbak of toestemming is na
  de MVP gepland.
- **OV-11** Mag de AI eigen werkwijzen maken zonder kaart (BG-04, `G116`)? Zo nee, dan gaan de mappen van de engine ook
  dicht voor het schrijfhulpmiddel en lopen eigen werkwijzen via een voorstel.
- **OV-12** Moet teamkennis de vaste PARACODE-indeling hebben, met `_system/Registry.md` als eis (BG-13), of mag het ook een
  gewone map met Markdown zijn?
- **OV-13** Het inrichten van een lege repository verstuurt zonder kaart, en ook bestanden die geen Markdown zijn (K2).
  Blijft dat een uitzondering, of komt er een kaart?

### Losse punten

- **OV-14** Wat moet de app tonen als de lijst van breinen of een geschiedenis niet laadt? Nu ziet dat eruit als "geen
  teamkennis" of "geen wijzigingen" (RG-30, RG-31).
- **OV-15** Welke `HARNESS/vault/` geldt voor de andere commando's in een project met teamkennis (K25)?
- **OV-16** Hoe ruimt een gebruiker `_bewaard/` en `Niet gedeeld/` op (BG-10)?
- **OV-17** Moet archiveren het bijwerken van teamkennis stilzetten (`G38`)?
- **OV-18** Is "team knowledge" het definitieve woord (K10)?
- **OV-19** Moet het sjabloon `team.md` aanmaken, en hoort dat bij leden (OV-05)?
- **OV-20** Moeten bestanden die geen Markdown zijn in de geschiedenis van My agent, of zegt de app wat erbuiten valt
  (BG-17)?

## Bijlage A. Herkomst: besluiten per eis

Besluitbestanden in `docs/bonzaiwork/kennisbank/knowledge/besluiten/breinen/`, tenzij er een andere map staat. Vervangen
besluiten staan onderaan.

| Besluit | Id | Eisen |
|---|---|---|
| `delen-op-verzoek` | V0 | §1, §2, FR-001, FR-007, FR-013 |
| `persoonlijk-en-teambrein-schrijven-alleen-via-delen` | 5.1 | D-2, FR-013 |
| `sync-is-code` | – | FR-014, FR-026; K26 |
| `alleen-ssh` | B2 | FR-002, FR-003 |
| `git-meegeleverd` | B1 | FR-004 |
| `sleutel-van-de-server-bevestigen` | G96 | FR-005, RG-13 |
| `lijst-van-breinen-herstellen` | G82 | FR-012, RG-08, RG-09 |
| `projectbrein-sjabloon` | S2 | FR-009, FR-010; K1, K2 |
| `project-staat-in-het-persoonlijke-brein` | P1-P2 | FR-011 |
| `alleen-tekst-uit-de-gedeelde-laag` | N | FR-022, FR-023, FR-027 |
| `bonzaiwork-onderdelen` | P1 | FR-024, FR-031; K18 |
| `skills-uit-de-app` | S1 | FR-024 |
| `voorstel-staat-bij-de-server` | P22 | FR-037 |
| `delen-niet-op-engine-v1` | G64 | FR-036, RG-20 |
| `niet-gekozen-bestaat-niet` | P29 | FR-033 |
| `gedeelde-notitie-noemt-chat-niet` | P23 | FR-034, FR-055 |
| `regel-voor-paden-en-inhoud` | P26 | FR-041, FR-042, FR-044, BG-15 |
| `kaart-toont-wat-er-gaat` | P24 | FR-043, FR-048, FR-053 |
| `deelkaart-in-de-chat` | P33 | FR-047 |
| `kaart-een-regel-boven-elke-notitie` | P44 | FR-048 |
| `naam-en-email-op-de-kaart` | P27 | FR-049, RG-21 |
| `delen-pas-na-alles-gezien` | P30 | FR-050 |
| `gedeeld-haal-je-niet-terug` | P45 | FR-051, BG-16 |
| `alleen-de-gebruiker-geeft-akkoord` | G63 | FR-053, FR-065, BG-01 |
| `alles-of-niets-bij-conflict` | P25 | FR-056, RG-03 |
| `na-mislukt-delen-eigen-versie-bewaard` | – | FR-057; K3 |
| `geen-knop-samenvoegen-na-conflict` | P50 | FR-057 |
| `goedgekeurd-nooit-zonder-kopie` | P35 | FR-060 |
| `na-herstart-weer-open` | P34 | FR-061, RG-05, RG-07 |
| `actie-zonder-kaart-wacht-niet` | P40 | FR-063 tot en met FR-068 |
| `vijf-seconden-in-de-app` | P38 | FR-069, RG-23 |
| `eigen-taak-delen-met-voorvertoning` | P39 | FR-070 |
| `terugzetten-per-notitie` | P42 | FR-071; K12 |
| `ai-deelt-niets-zonder-kaart` | P41 | FR-072 |
| `updates-toont-wat-gedeeld-is` | P43 | FR-074, FR-075, BG-11 |
| `wie-het-project-ziet-en-teamkennis` | P46 | FR-087 |
| `obsidian-code-buiten-bonzaiwork-om` | G118 | BG-07, RG-26 (open) |
| `werkwijzen-via-tekst-van-de-ai` | G117 | BG-04 (voorlopig) |
| `vervangen-zonder-schakelaar` | V7 | K15, OV-01 |
| `uitgesloten-mappen-weggehaald` | Q | FR-030 |
| `functies/app-in-het-engels` | V3-2 | FR-084, FR-086 |
| `functies/sessies-prive` | V3-7 | FR-031, §4; K6, K7 |
| `functies/taken-als-checkbox` | T1 | FR-077 |
| `platform/live-doet-niet-alsof` | V2-6 | FR-088; K11 |
| `platform/project-is-workspace` | – | FR-011 |
| `platform/alleen-engine-v2` | – | FR-036 |
| `platform/eerste-release-persoonlijk` | OV-01 | FR-089 tot en met FR-095; K15 |

De contracten van fase 5, 6 en 7 staan in `docs/bonzaiwork/to-do/delen-op-verzoek-fase5/contract.md`, `…-fase6/contract.md`
en `…-fase7/besluiten.md`. De eisen noemen hun nummers als `R…`, `T…`, `A…`, `H…` en `C…`.

**Vervangen, alleen als achtergrond:** `een-brein-een-eigen-project` (B6), `modi-per-brein` (B4),
`vertrouwen-per-gebruiker` (B5), `okf-en-icm`, `uitgesloten-mappen-een-vaste-privemap` en het projectdeel van
`per-beurt-vastleggen` (B3).
