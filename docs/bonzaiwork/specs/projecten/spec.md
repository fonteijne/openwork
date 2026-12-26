# Projecten: specificatie

Wat een project in BonzaiWork is, hoe een gebruiker het maakt, terugvindt, inricht en weer weghaalt, en waarom het zo
werkt, zoals het op 25 december 2026 gebouwd is. Hoe het gebouwd is, staat in [plan.md](plan.md).

| | |
|---|---|
| **Status** | Gebouwd en live; onderdeel van `nightly`. De delen over het team zitten achter `bonzaiworkTeamKnowledge`, die in de eerste release uit staat. Samenwerken in een project (zichtbaarheid en leden) staat overal op slot. Projectgegevens op de server zijn niet gebouwd. |
| **Peildatum** | 25 december 2026. De code is gelezen op commit `986ab2457`. |
| **Bronnen** | [`delen-op-verzoek.md`](../../to-do/delen-op-verzoek.md) (het projectmodel) met de [afwijkingen](../../to-do/delen-op-verzoek-afwijkingen.md) en de [werklijst](../../to-do/delen-op-verzoek-fase7/werklijst.md) en [werkbesluiten](../../to-do/delen-op-verzoek-fase7/besluiten.md) van fase 7, [`ui-v2.md`](../../ui-v2.md), [`ui-v3.md`](../../ui-v3.md), [`ui-ux-overhaul.md`](../../ui-ux-overhaul.md), [`frontend-contract.md`](../../frontend-contract.md), [`ontbrekende-server-routes.md`](../../ontbrekende-server-routes.md), en in de kennisbank [`projectmodel`](../../kennisbank/knowledge/architectuur/projectmodel.md) en [`project`](../../kennisbank/knowledge/begrippen/project.md) |
| **Besluiten** | [`project-staat-in-het-persoonlijke-brein`](../../kennisbank/knowledge/besluiten/breinen/project-staat-in-het-persoonlijke-brein.md), [`project-is-workspace`](../../kennisbank/knowledge/besluiten/platform/project-is-workspace.md), [`wie-het-project-ziet-en-teamkennis`](../../kennisbank/knowledge/besluiten/breinen/wie-het-project-ziet-en-teamkennis.md) en de andere in bijlage A |
| **Grenst aan** | [teamkennis](../teamkennis/spec.md): teamkennis ophalen, delen, en wat het team deelde. [my-agent](../my-agent/spec.md): de pagina van My agent. [my-agent-opslag](../my-agent-opslag/spec.md): de map en de geschiedenis van My agent. [sessies](../sessies/spec.md): de sessielijst en de sessie-acties. [chat](../chat/spec.md): de composer en wat er in een sessie gebeurt. [opnames](../opnames/spec.md): het tabblad Meetings. [documentpaneel](../documentpaneel/spec.md): een bestand bekijken. [instellingen](../instellingen/spec.md): de andere groepen van de projectinstellingen. [werkwijzen-en-skills](../werkwijzen-en-skills/spec.md): instructies, skills en commando's van een project. [connecties](../connecties/spec.md): de connecties van een project. [taken](../taken/spec.md): `taken.md` in de projectmap. [routines](../routines/spec.md). [voor-jou](../voor-jou/spec.md): de beslissingskaarten. [onboarding](../onboarding/spec.md): de eerste start en het eerste project. [litellm-en-keys](../litellm-en-keys/spec.md): de Bonzai Key. [modellen](../modellen/spec.md): het startmodel. [project-chat-root](../project-chat-root/spec.md): een sessie die in de map van My agent draait. [app-shell](../app-shell/spec.md): zijbalk, opdrachtenpalet, sneltoetsen. [releaseschakelaars](../releaseschakelaars/spec.md). [frontend-contract-en-demo](../frontend-contract-en-demo/spec.md): de demo. [engine-en-toegang](../engine-en-toegang/spec.md): waar de AI bij mag. [ontwerpsysteem-en-teksten](../ontwerpsysteem-en-teksten/spec.md) |
| **Beslist door** | de eigenaar van BonzaiWork |

## Hoe je dit leest

- `spec.md` zegt wat het product doet en waarom, `plan.md` hoe het gebouwd is. De specificatie beschrijft wat er is, niet
  wat er moet komen. Waar een document en de code verschillen, volgt ze de code en staat het verschil in §13.
- Teksten van de app staan in het Engels tussen aanhalingstekens, zoals de app ze toont ("New project").
- Nummers: `US` gebruikersverhaal, `D` doel, `FR` functionele eis, `NFR` niet-functionele eis, `SC` succescriterium, `RG`
  randgeval, `BG` bekende grens, `K` verschil tussen bronnen, `OV` open vraag.
- Tussen haakjes staat waar een eis vandaan komt: `P…` en `G…` staan in de afwijkingen van delen op verzoek, `V0` staat
  in de beslistabel van het plan [`delen-op-verzoek.md`](../../to-do/delen-op-verzoek.md), `A…` en `B2` in de werklijst van fase
  7, `C…` in de werkbesluiten van fase 7, `B1` in `ui-ux-overhaul.md`, `V3-…` in `ui-v3.md`, en `DESIGN P…` in
  `DESIGN.md`. `P1` en `P2` van het frontend-contract staan er voluit bij. `code` betekent dat alleen de code (of een
  opmerking of test daarin) het zegt.
- "Afgeleid" betekent: het volgt uit de code, maar is niet in een draaiende app bekeken en heeft geen test.
- "Zonder teamkennis" betekent: `bonzaiworkTeamKnowledge` staat uit, de stand van de eerste release.
- Merktekens: **[DEMO]** alleen in de demo, **[OP SLOT]** zichtbaar maar uitgeschakeld, **[VLAG UIT]** achter een
  schakelaar die standaard uit staat, **[VOORSTEL]** niet gebouwd, **[OPEN]** de eigenaar moet nog beslissen,
  **[NIET GEMETEN]** niet getest op dat platform of met het echte systeem.

## 1. In het kort

Een project is één map in My agent: `10 Projects/<naam>/`. Daarin staan de bestanden van een klus, met één hubnotitie die
zegt waar het project over gaat. Elke sessie, elke routine en elk bestand hoort bij een project; losse sessies zonder
project bestaan niet.

De gebruiker kiest "New project" en geeft een naam. Meer is niet nodig. BonzaiWork maakt de map, de hubnotitie en een
regel in de inhoudsopgave van My agent, en opent het project met de cursor in de composer. Een map kiezen kan niet: de
naam bepaalt de map. Kleur en icoon volgen uit de naam.

De pagina "Projects" toont alle projecten met hun stand: loopt er iets, wacht er iets op de gebruiker, is er iets
mislukt. Van daaruit kan de gebruiker een project hernoemen, vastmaken, archiveren of weghalen. Weghalen haalt het project
uit de app; de map en de bestanden blijven op de computer.

Een project zelf heeft tabbladen: "Sessions", "Meetings", "Files", "Updates", "Members", "Links" en "Settings". Het eerste
is het beginscherm: beslissingen die wachten, een groot invoerveld, de nieuwste bestanden en de sessies. My agent is ook
een project, met minder tabbladen en zonder de knoppen om hem weg te halen.

De naam, de map en de sessies staan op de server en de schijf. Wat de gebruiker er in de app aan toevoegt (beschrijving,
kleur, icoon, klant, links, vastgemaakt, archief) staat alleen op dit apparaat, omdat de server daar nog geen plek voor
heeft.

## 2. Waarom

**Het probleem.** Een gebruiker werkt aan meer dingen tegelijk. Zonder indeling lopen sessies, bestanden en instructies
door elkaar, en moet de AI bij elke sessie opnieuw horen waar het over gaat. Een project geeft een klus één plek waar
sessies, bestanden, instructies en routines bij elkaar staan.

**Waarom in My agent.** Tot december 2026 was een project een map die ergens op de computer stond, en was een project met
een teambrein de werkmap van git zelf. Alles wat daar ontstond, ging na elke beurt naar het team. Een notitie met iets
gevoeligs erin kon dus niet in het project staan zonder dat het team haar kreeg. Met "delen op verzoek" (V0) werd een
project een map in My agent van de gebruiker zelf. Wat daar ontstaat, blijft van hem, tot hij het deelt. Teamkennis komt
er als aparte laag naast ([teamkennis](../teamkennis/spec.md)).

De keuzes die daaruit volgen:

1. **Eén naam, één map.** De gebruiker hoeft niet te weten waar een map komt. Hij kiest geen map en koppelt er geen: dan
   zou een project buiten My agent kunnen staan, en gelden de geschiedenis en de regels voor delen er niet
   (frontend-contract P1 en P2).
2. **Dezelfde naam geeft op elke computer dezelfde map.** My agent reist mee tussen systemen. Een naam die op Windows niet
   kan, mag daarom ook op een Mac niet.
3. **Alleen toevoegen, nooit overschrijven.** Een map die er al staat, kan van de gebruiker of van de AI zijn. BonzaiWork
   zet er alleen bij wat ontbreekt (P11).
4. **De app doet niet alsof.** Wat de server niet kan, staat zichtbaar op slot met de reden, of de app zegt dat het alleen
   op dit apparaat staat ([`live-doet-niet-alsof`](../../kennisbank/knowledge/besluiten/platform/live-doet-niet-alsof.md)).
5. **Terugdraaien boven bevestigen.** Wat terug te draaien is, gebeurt meteen, met "Undo". Alleen weghalen vraagt eerst iets
   (DESIGN P8).
6. **Wie het project ziet en wat er met het team gedeeld wordt, zijn twee dingen**, met elk een eigen naam en één regel
   uitleg. Eén schakelaar voor beide zou iemand laten denken dat zijn sessies bij het team liggen, of juist dat er niets
   gedeeld wordt (P46, C3).

## 3. Begrippen

| Begrip | In de app | In code en docs | Betekenis |
|---|---|---|---|
| Project | "project", "Projects" | `Project`, workspace, werkmap | Eén map `10 Projects/<map>/` in My agent die bij de server als lokale workspace bekend is |
| Projectnaam | "Project name", "Name" | `displayName`, `name` | De naam die de app toont. Kan later wijzigen |
| Mapnaam | "Folder" (laatste deel van het pad) | `folderName` | De naam van de map op schijf. Volgt bij het maken uit de projectnaam en verandert daarna niet |
| Projectmap | "Project folder" | werkmap, `folderPath` | De map van het project met alles erin |
| Hubnotitie | – (staat bij "Files" onder haar titel) | hub, `<map>/<map>.md` | De notitie die zegt waar het project over gaat |
| Inhoudsopgave | – | `_system/Index.md` | De lijst in My agent waarin elk project één regel krijgt |
| Instructies | "Standing instructions" bij het maken, "Instructions" in de instellingen | `AGENTS.md` in de projectmap | Wat de AI in elke sessie van dit project meekrijgt |
| My agent | "My agent" | persoonlijk brein, `Mijn agent` op schijf | De map waar alle projecten in staan; voor de server zelf ook een project |
| Uiterlijk | "Appearance", "Color and icon" | `look` | Kleur en icoon van een project |
| Starter | "Start with" | `starter` | Een voorzet voor naam, uiterlijk en instructies |
| Klant | "Client" | `client` | Een vrije naam bij een project, om op te zoeken en te herkennen |
| Zichtbaarheid | "Who can see this project": "Only you" / "With your team" | `visibility`, `private`, `team` | Wie de sessies en bestanden van het project ziet |
| Teamkennis | "Team knowledge" | gedeelde laag, `_gedeeld` | Wat het team weet, als aparte laag naast de eigen map |
| Projectgegevens | – | `ProjectMeta`, `bonzaiwork.meta.v1.…` | Beschrijving, uiterlijk, klant, links, vastgemaakt en archief; ze staan op het apparaat |
| Beginscherm van het project | tabblad "Sessions" | projecthome | Wat de gebruiker ziet als hij een project opent |

Woorden die meer dan één ding betekenen:

- **Project** is in de code en bij de server ook My agent. In deze specificatie betekent "project" een map in
  `10 Projects`; waar My agent meetelt, staat dat er.
- **Naam**: de projectnaam en de mapnaam zijn na hernoemen verschillend.
- **Verwijderen**: "Remove from Bonzai" haalt het project uit de app. Het gooit geen bestand weg.
- **`10 Projects`, `_gedeeld` en `Mijn agent`** zijn namen van mappen op schijf. Het zijn gegevens, geen teksten: ze worden
  nooit vertaald.

## 4. Doelen en wat er bewust niet is

- **D-1** Iemand zonder technische kennis heeft met één naam een werkend project.
- **D-2** Alles van een klus staat op één plek: sessies, bestanden, instructies, routines en links.
- **D-3** De gebruiker ziet in de lijst meteen welk project hem nodig heeft.
- **D-4** Wat in een project ontstaat, blijft van de gebruiker tot hij het deelt.
- **D-5** Geen enkele handeling aan een project gooit bestanden weg of overschrijft ze.
- **D-6** De app zegt eerlijk wat alleen op dit apparaat staat en wat nog niet kan.

**Bewust niet gebouwd**

| Wat | Waarom | Waar besloten |
|---|---|---|
| Een map kiezen, of een bestaande map als project koppelen | Een project buiten My agent valt buiten zijn geschiedenis en buiten de regels voor delen. Voor de eerste versie is er één manier | [`project-staat-in-het-persoonlijke-brein`](../../kennisbank/knowledge/besluiten/breinen/project-staat-in-het-persoonlijke-brein.md) (frontend-contract P1 en P2) |
| Losse sessies zonder project | Een sessie draait altijd in een map; zonder project is er geen plek voor bestanden en instructies | [`project-is-workspace`](../../kennisbank/knowledge/besluiten/platform/project-is-workspace.md) |
| De map mee hernoemen met het project | Een ander pad is voor de server een ander project, met een andere Bonzai Key, andere sessies en andere routines | G28 |
| Een te lange naam inkorten | De ingekorte naam kan ongemerkt een andere map raken | `code` |
| De map weggooien bij verwijderen | De bestanden zijn van de gebruiker | frontend-contract P3 noemt de vraag; de keuze staat in de code en in de tekst van de bevestiging |
| Submappen klaarzetten in een nieuw project | Reden niet vastgelegd. Het sjabloon noemt de mappen onder `Resources/`; ze ontstaan als er iets in komt | `code` |
| Een instelling voor de map waar BonzaiWork alles bewaart | Ze telde alleen bij de eerste start, maar meldde daarna nog een wijziging die niets deed | A20 |
| Een model, map, kleur of icoon kiezen in "New project" | Het model volgt uit de Bonzai Key; kleur en icoon volgen uit de naam en zijn later te wijzigen | [`modellen-auto`](../../kennisbank/knowledge/besluiten/functies/modellen-auto.md), `code` |
| Een toegestane lijst modellen per project | Elk project heeft alle modellen van zijn key | [`modellen-auto`](../../kennisbank/knowledge/besluiten/functies/modellen-auto.md) (V3-8) |
| Zichtbaarheid per sessie | Sessies zijn altijd privé; delen gaat met teamkennis | [`sessies-prive`](../../kennisbank/knowledge/besluiten/functies/sessies-prive.md) (V3-7) |
| Gewijzigde eigen bestanden in "Updates" | De tijdlijn laat zien wat gedeeld is; wat de gebruiker zelf bewaarde, staat in zijn eigen geschiedenis en bij "Files" | [`updates-toont-wat-gedeeld-is`](../../kennisbank/knowledge/besluiten/breinen/updates-toont-wat-gedeeld-is.md) (P43) |
| My agent in de lijst "Projects" | Hij heeft een eigen plek in de zijbalk en is geen klus | B1 |
| Samenwerken in een project (leden, "With your team") **[OP SLOT]** | De server heeft er geen routes voor | [`live-doet-niet-alsof`](../../kennisbank/knowledge/besluiten/platform/live-doet-niet-alsof.md), [`eerste-release-persoonlijk`](../../kennisbank/knowledge/besluiten/platform/eerste-release-persoonlijk.md) |
| Projectgegevens, samenvatting en verbruik op de server **[VOORSTEL]** | Beschreven in `frontend-contract.md` §7.1 tot en met §7.3, nooit gebouwd. De app vraagt bij de start of de route er is en valt anders terug op het apparaat | [`ontbrekende-server-routes.md`](../../ontbrekende-server-routes.md) |

## 5. Wie ermee te maken heeft

| Rol | Wat hij doet of merkt |
|---|---|
| De gebruiker | Maakt projecten, richt ze in, archiveert ze en haalt ze weg. Is de enige die een project ziet |
| De beheerder | Geeft de Bonzai Key en, met teamkennis, de link naar de kennis van het team. Kan de computer op alleen-lezen zetten |
| De AI | Werkt in de projectmap, leest de instructies en de hubnotitie, en maakt er bestanden. Kan zelf ook een map in `10 Projects` maken; dat is pas een project als de gebruiker er een met die naam maakt |
| De server | Maakt de projectmap, bewaart welke projecten er zijn, en weigert een naam die niet kan |
| De app | Toont de projecten, bewaart de projectgegevens op dit apparaat, en bewaakt dat My agent niet weg kan |
| Het team | Merkt niets van een project, tot de gebruiker iets deelt |
| Een teamlid | Kan een project van een ander niet openen **[OP SLOT]** |

## 6. Gebruikersverhalen en acceptatiescenario's

### US-1 Een project maken met alleen een naam (P1)

Een gebruiker begint aan iets nieuws en wil meteen aan het werk.

**Waarom P1:** zonder project is er geen sessie. Dit is de eerste handeling van elke klus.

**Los te toetsen:** `apps/bonzaiwork/src/features/projects/new-project-dialog.test.tsx`,
`apps/bonzaiwork/src/backend/live/index.test.ts`, `packages/bonzaiwork-brains/test/project-folder.test.ts` en
`packages/bonzaiwork-brains/test/server-hooks.test.ts`.

1. **Gegeven** een gebruiker met My agent, **wanneer** hij "New project" kiest, **dan** opent een venster met alleen de
   titel "New project" en de cursor in "Project name". De knop "Create project" is uit zolang er geen naam staat.
2. **Gegeven** de naam `Teamdag 2026`, **wanneer** hij "Create project" kiest, **dan** staat in My agent de map
   `10 Projects/Teamdag 2026/` met daarin `Teamdag 2026.md`, en onder `## Projects` in `_system/Index.md` de regel
   `- [[Teamdag 2026]]`. Er zijn geen submappen.
3. **Gegeven** een gelukt project, **wanneer** het venster sluit, **dan** meldt de app "Project created" en opent ze het
   project. Met een muis staat de cursor in de composer; op een aanraakscherm niet.
4. **Gegeven** een gebruiker die twee keer op Enter drukt, **wanneer** het eerste verzoek nog loopt, **dan** ontstaat er
   één project. De knop zegt intussen "Creating project…".
5. **Gegeven** een naam zonder letter of cijfer, of een naam die Windows zelf gebruikt (`nul.txt`), **wanneer** hij het
   project maakt, **dan** staat onder de naam "This name cannot be used for a folder. Use letters or numbers.", blijft de
   rest van het formulier staan en is er geen map gemaakt.
6. **Gegeven** een naam die al bij een project hoort, ook een gearchiveerd project, **wanneer** hij het project maakt,
   **dan** staat onder de naam "A project with this name already exists, perhaps among the archived projects. Choose another
   name."
7. **Gegeven** dat My agent nog niet klaar is, **wanneer** hij een project maakt, **dan** staat onder het formulier "Your
   agent is not ready yet. Refresh the page and try again." en is er niets gemaakt.
8. **Gegeven** een computer op alleen-lezen, **wanneer** het venster open is, **dan** staat er "This device is read-only.
   Ask this computer’s administrator for access." en is de knop uit; ook Enter doet niets.
9. **Gegeven** een nieuw project, **wanneer** er op dat moment geen sessie loopt, **dan** staat er in de geschiedenis van
   My agent één wijziging "Project gemaakt". Loopt er wel een sessie, dan komt de wijziging daarna als "Eigen wijzigingen"
   en niet onder die sessie.

### US-2 Een map die er al staat, wordt het project (P1)

De gebruiker of de AI maakte de map al, of een eerste poging stopte halverwege.

**Waarom P1:** hier kan BonzaiWork werk van de gebruiker overschrijven. Dat mag nooit.

**Los te toetsen:** `packages/bonzaiwork-brains/test/project-folder.test.ts`.

1. **Gegeven** een map `10 Projects/teamdag/` die de gebruiker zelf maakte en waar geen project aan hangt, **wanneer** hij
   een project `Teamdag` maakt, **dan** wordt die map het project, met de schrijfwijze die er al stond. Alles wat erin
   stond, blijft; alleen de hubnotitie, de regel in de inhoudsopgave en `AGENTS.md` komen erbij als ze ontbreken.
2. **Gegeven** dat het project eerder uit Bonzai is gehaald, **wanneer** de gebruiker er opnieuw een met dezelfde naam
   maakt, **dan** staan de bestanden er weer. Sessies, routines en de Bonzai Key horen dan ook weer bij het project;
   beschrijving, kleur, icoon, klant, links en archief zijn weg. Afgeleid, **[NIET GEMETEN]**.
3. **Gegeven** een link of een bestand op de plek van de map, **wanneer** hij het project maakt, **dan** krijgt hij de fout
   dat de naam al bestaat en is er niets geschreven, ook niet op de plek waar de link heen wijst.
4. **Gegeven** een map waar al een `AGENTS.md` in staat, **wanneer** hij in het venster vaste instructies invult, **dan**
   blijft het bestaande bestand staan en vervallen de nieuwe instructies. De app zegt dat niet (BG-07). Afgeleid.
5. **Gegeven** dat de map gemaakt is maar de server het project daarna niet kon opslaan, **wanneer** hij het met dezelfde
   naam nog eens probeert, **dan** gaat het verder met dezelfde map en ontstaat er niets dubbel. Afgeleid.

### US-3 Een project maken met een Bonzai Key (P1)

**Waarom P1:** zonder key kan een project niets. Een verkeerde key mag het project niet laten verdwijnen.

**Los te toetsen:** `apps/bonzaiwork/src/features/projects/new-project-dialog.test.tsx`. Hoe keys werken staat in
[litellm-en-keys](../litellm-en-keys/spec.md).

1. **Gegeven** een installatie met één key per project, **wanneer** het venster opent, **dan** staat er altijd een optioneel
   veld "Bonzai Key" ("sk-…"), in het zicht en niet onder "More options".
2. **Gegeven** een installatie met één key per gebruiker, **wanneer** er al een key gekoppeld is, **dan** is het veld er
   niet. Is er nog geen, dan is het er wel.
3. **Gegeven** één key per gebruiker en een verkeerde key, **wanneer** hij het project maakt, **dan** staat onder de key
   "This Bonzai Key is rejected. Ask your administrator for a new one." en bestaat er nog geen project: de key wordt eerst
   gekeurd.
4. **Gegeven** één key per project en een verkeerde key, **wanneer** hij het project maakt, **dan** bestaat het project al,
   staat de fout onder de key, en koppelt een volgende poging alleen de key. Er komt geen tweede project.
5. **Gegeven** die toestand, **wanneer** hij het venster sluit, **dan** staat het project in de lijst met "No Bonzai Key" en
   een link om er een te koppelen.
6. **Gegeven** dat de AI-dienst niet antwoordt, **wanneer** hij de key koppelt, **dan** staat er "The AI service is not
   reachable. Try again later."

### US-4 Een project maken met wat het team al weet (P2) **[VLAG UIT]**

Achter `bonzaiworkTeamKnowledge`. Met de vlag uit bestaan deze keuzes niet in het venster.

**Waarom P2:** het team is er niet in de eerste release. Staat de vlag aan, dan is dit de weg naar teamkennis.

**Los te toetsen:** `apps/bonzaiwork/src/features/projects/new-project-dialog.test.tsx`. Wat er bij het ophalen gebeurt,
staat in [teamkennis](../teamkennis/spec.md).

1. **Gegeven** het venster, **wanneer** het opent, **dan** staat "Start from" met "Empty project" en "With team knowledge"
   in het zicht, met daaronder één regel over de gekozen stand.
2. **Gegeven** "With team knowledge", **wanneer** de link nog niet getest is, **dan** is "Create project" uit en staat
   ernaast waarom, bijvoorbeeld "Test the link first: press Enter".
3. **Gegeven** een geteste link en een lege naam, **wanneer** de test slaagt, **dan** vult de app de naam uit de link in.
4. **Gegeven** een goede link, **wanneer** hij het project maakt, **dan** maakt de app eerst het project en haalt dan de
   teamkennis op. Ze meldt "Project created with team knowledge" (of "Project created, team knowledge set up" als er nog
   niets stond) en opent de instellingengroep "Team knowledge".
5. **Gegeven** dat het ophalen mislukt, **wanneer** het project al bestaat, **dan** heet het venster "<naam> is ready,
   without team knowledge". Naam, klant en zichtbaarheid staan er als tekst, de link kan nog wijzigen, en de knoppen zijn
   "Close" en "Add again" (bij een lege plek "Set up again"). Een tweede poging maakt geen tweede project. Lukt ze, dan
   meldt de app "Team knowledge added", bij een lege plek "Team knowledge set up".
6. **Gegeven** dat hij het venster sluit tijdens het ophalen, **wanneer** de server klaar is, **dan** is de teamkennis toch
   gekoppeld en ververst de app haar lijst meteen.

### US-5 Zien welk project mij nodig heeft (P1)

**Waarom P1:** de lijst is er om te kiezen waar de gebruiker verder gaat. Een vraag die blijft wachten, houdt de AI stil.

**Los te toetsen:** met de hand op `#/projecten`, live en in de demo. Er is geen test gevonden voor de volgorde, de tweede
regel, de status en het menu.

1. **Gegeven** een project waar precies één sessie op een antwoord wacht, **wanneer** de gebruiker op de rij klikt, **dan**
   opent die sessie. Wachten er meer, dan opent het project.
2. **Gegeven** een project met een vraag, een mislukte routine en een lopende sessie, **wanneer** de rij getoond wordt,
   **dan** toont de tweede regel de titel van de sessie met de vraag, als link, en is de status "Waiting for you": het
   dringendste gaat voor.
3. **Gegeven** een project waar niets aan de hand is, **wanneer** de rij getoond wordt, **dan** staat er het aantal sessies
   en wanneer er iets gebeurde, bijvoorbeeld "4 sessions · <tijd>", of "No sessions yet".
4. **Gegeven** hooguit acht actieve projecten, **wanneer** hij de pagina opent, **dan** zijn er geen zoekveld en geen
   sorteerkeuze. Vanaf negen zijn ze er.
5. **Gegeven** een zoekvraag zonder treffer, **wanneer** hij typt, **dan** staat er `No project found for "<vraag>"`.
6. **Gegeven** sorteren op "Last active" en een trage engine, **wanneer** de pagina opent, **dan** staan er lege rijen tot
   alle projecten hun laatste activiteit kennen, maar hooguit 1,2 seconde. Daarna verschijnt de lijst met wat bekend is.
7. **Gegeven** dat de server niet antwoordt, **wanneer** de lijst niet geladen kan worden, **dan** staat er "The local
   server is not reachable. Check that Bonzai is still running." met "Retry".
8. **Gegeven** nog geen enkel project, **wanneer** hij de pagina opent, **dan** staat er "Start with your first project" met
   één knop "New project".

### US-6 Opruimen zonder iets kwijt te raken (P1)

**Waarom P1:** een gebruiker durft alleen op te ruimen als hij weet dat zijn bestanden blijven.

**Los te toetsen:** `apps/bonzaiwork/src/backend/demo/brains.test.ts` (archiveren, weghalen, de weigering voor My agent) en
`apps/bonzaiwork/src/backend/live/index.test.ts` (de volgorde bij weghalen). Het menu met de hand.

1. **Gegeven** een actief project, **wanneer** hij "Archive" kiest, **dan** verdwijnt het meteen naar "Archived (n)" en
   meldt de app "Project archived" met "Undo". Sessies, bestanden en routines blijven bestaan, en routines blijven lopen.
2. **Gegeven** een gearchiveerd project, **wanneer** hij "Restore" kiest, **dan** staat het terug met "Project restored".
   Was het vastgemaakt, dan is het dat weer.
3. **Gegeven** een project, **wanneer** hij "Remove from Bonzai" kiest, **dan** vraagt de app om een bevestiging die zegt
   dat de map en alle bestanden op de computer blijven en dat de sessies en routines hier niet meer te zien zijn.
4. **Gegeven** een project met teamkennis **[VLAG UIT]**, **wanneer** hij het weghaalt, **dan** zegt de bevestiging ook dat
   de teamkennis van deze computer verdwijnt en dat er voor het team niets verandert. De teamkennis gaat als eerste weg.
   Lukt dat niet, dan blijft het project staan.
5. **Gegeven** een geopende sessie van een project, **wanneer** hij dat project archiveert of weghaalt, **dan** sluit ook
   het tabblad van die sessie bovenin.
6. **Gegeven** My agent, **wanneer** iets hem wil archiveren of weghalen, **dan** weigert de app met "You cannot remove or
   archive your agent: every Bonzai session uses it." Er staat ook geen knop voor.

### US-7 Een project openen en verdergaan (P1)

**Waarom P1:** dit is het scherm waar elke sessie begint.

**Los te toetsen:** `apps/bonzaiwork/src/features/chat/project-home.test.tsx` en
`apps/bonzaiwork/src/features/project/project-model.test.ts`.

1. **Gegeven** een project zonder open beslissing, **wanneer** hij het op een breed scherm met een muis opent, **dan** staat
   de cursor in "What would you like to work on in <naam>?".
2. **Gegeven** een beslissing die wacht, **wanneer** hij het project opent, **dan** staat die kaart bovenaan onder "For
   you" en krijgt de composer geen focus: de kaart is het middelpunt.
3. **Gegeven** drie kaarten, **wanneer** hij er een beantwoordt, **dan** verdwijnt die meteen en gaat de focus naar de
   volgende, en na de laatste naar de composer.
4. **Gegeven** een vraag in het laatste antwoord van de AI in de nieuwste sessie, ook als het antwoord na die vraag
   doorgaat, **wanneer** hij het project opent, **dan** staat er "Continue with: <vraag>" als link naar die sessie.
5. **Gegeven** een smal scherm, **wanneer** hij het project opent, **dan** staat de composer onderaan, met de suggesties
   als strook erboven.
6. **Gegeven** een project zonder bruikbare Bonzai Key, **wanneer** hij het opent, **dan** zegt de app wat er nodig is en
   waar, en zijn er geen suggesties en geen open vraag.
7. **Gegeven** een adres van een project dat niet meer bestaat, **wanneer** hij het opent, **dan** staat er "This project no
   longer exists" met de knop "All projects".
8. **Gegeven** een project dat hij net verliet, **wanneer** hij teruggaat, **dan** staat het er meteen. Dat geldt voor de
   laatste drie verlaten projecten.

### US-8 Een project herkenbaar maken (P2)

**Waarom P2:** het helpt bij terugvinden, maar een project werkt ook zonder.

**Los te toetsen:** `apps/bonzaiwork/src/features/projects/look.test.ts`,
`apps/bonzaiwork/src/features/settings/group-project.test.tsx`, `apps/bonzaiwork/src/backend/live/meta.test.ts`.

1. **Gegeven** een nieuw project met "offerte" in de naam, **wanneer** het gemaakt is, **dan** heeft het een aktetas in
   groen, zonder dat de gebruiker iets koos.
2. **Gegeven** een project, **wanneer** hij in de instellingen een andere naam opslaat, **dan** toont de app die overal,
   met "Name changed" en "Undo". Hernoemt hij vanaf "Projects", dan meldt de app "Saved", zonder "Undo". De map op schijf
   houdt haar oude naam.
3. **Gegeven** een lege naam in de instellingen, **wanneer** hij opslaat, **dan** staat er "Give the project a name." en
   verandert er niets. In het venster "Rename" vanaf "Projects" is "Save" dan uit.
4. **Gegeven** een kleur of icoon in de instellingen, **wanneer** hij erop klikt, **dan** is het meteen bewaard.
5. **Gegeven** een klant bij een project, **wanneer** hij bij een ander project een klant invult, **dan** stelt de app de
   bekende namen voor.
6. **Gegeven** een andere computer met dezelfde My agent, **wanneer** hij het project daar opent, **dan** ziet hij de
   beschrijving, de kleur, het icoon, de klant, de links, de speld en het archief van de eerste computer niet.

### US-9 Bestanden van het project vinden (P2)

**Waarom P2:** de AI maakt bestanden. De gebruiker moet ze kunnen vinden zonder de map te openen.

**Los te toetsen:** `apps/bonzaiwork/src/features/project/files-tab.test.tsx` en
`apps/bonzaiwork/src/features/project/project-model.test.ts`.

1. **Gegeven** een project met notities, **wanneer** hij "Files" opent, **dan** staan ze er met hun titel, nieuwste eerst,
   zonder de bestanden die BonzaiWork en de AI voor zichzelf bijhouden.
2. **Gegeven** teamkennis **[VLAG UIT]**, **wanneer** hij "Files" opent, **dan** staan zijn eigen bestanden onder "Your
   files" en die van het team onder "From your team". Staat een naam in beide, dan zegt elke rij waar ze vandaan komt.
3. **Gegeven** een project zonder bestanden, **wanneer** hij "Files" opent, **dan** staat er "No files in this project yet"
   met "Upload".
4. **Gegeven** meer dan veertig bestanden, **wanneer** hij doorvraagt, **dan** komen er veertig bij.
5. **Gegeven** een bestand dat hij met "Upload" toevoegt, **wanneer** het binnen is, **dan** meldt de app "1 file uploaded",
   maar staat het bestand niet in de lijst: het komt in een verborgen map (BG-09). Afgeleid.
6. **Gegeven** dat de lijst niet geladen kan worden, **wanneer** hij "Files" opent, **dan** staat er "Could not load
   files." met "Retry".

### US-10 Zien wat er gebeurde (P2)

**Waarom P2:** handig na een paar dagen weg, maar niet nodig om te werken.

**Los te toetsen:** `apps/bonzaiwork/src/features/project/project-model.test.ts` en
`apps/bonzaiwork/src/features/project/updates-tab.test.ts`.

1. **Gegeven** een project met sessies en een routine, **wanneer** hij "Updates" opent, **dan** staat er onder "What
   happened in this project" een tijdlijn per dag, nieuwste eerst.
2. **Gegeven** iets wat hij met het team deelde **[VLAG UIT]**, **wanneer** hij kijkt, **dan** staat er "You shared this
   with the team"; bij een ander "<naam> shared this with the team".
3. **Gegeven** dat één bron niet antwoordt, **wanneer** de tijdlijn laadt, **dan** staat er "Not everything could be
   loaded. What is available is below." met de rest eronder.
4. **Gegeven** een nieuw project, **wanneer** hij kijkt, **dan** staat er "Nothing has happened in this project yet. What
   you and your agent do here appears here."

### US-11 Links bij een project bewaren (P3)

**Waarom P3:** losse hulp naast het werk; het project werkt zonder.

**Los te toetsen:** `apps/bonzaiwork/src/backend/links.test.ts` en `apps/bonzaiwork/src/backend/live/extras.test.ts`. Voor
het scherm is geen test gevonden.

1. **Gegeven** het tabblad "Links", **wanneer** hij "Add link" kiest en `example.com` invult, **dan** bewaart de app
   `https://example.com/`, met de host als titel als hij er geen gaf, en meldt ze "Link added".
2. **Gegeven** een adres dat geen webadres is, zoals `javascript:1`, **wanneer** hij toevoegt, **dan** staat er "This is not
   a valid link. Use a web address that starts with https://." en is er niets bewaard.
3. **Gegeven** een link, **wanneer** hij "Delete" kiest, **dan** is hij meteen weg, met "Link removed" en "Undo". "Undo"
   zet hem bovenaan terug met de datum van nu.
4. **Gegeven** de echte app, **wanneer** hij het tabblad opent, **dan** staat er "Only on this computer: these links are not
   sent to the server."
5. **Gegeven** een project zonder links, **wanneer** hij het tabblad opent, **dan** staat er "No links yet" met één regel
   uitleg en de knop "Add link".
6. **Gegeven** dat de links niet geladen kunnen worden, **wanneer** hij het tabblad opent, **dan** staat er "Could not load
   links." met "Retry".

### US-12 Zien wie het project ziet (P3) **[VLAG UIT]**

Achter `bonzaiworkTeamKnowledge`. Met de vlag uit bestaan het tabblad "Members", de pillen en de rij in de instellingen
niet; de rij op "Projects" zegt dan altijd "Only you".

**Waarom P3:** er valt nog niets te kiezen. De app zegt alleen hoe het is.

**Los te toetsen:** `apps/bonzaiwork/src/features/project/members-tab.test.tsx`.

1. **Gegeven** een project, **wanneer** hij "Members" opent, **dan** ziet hij "Only you" gekozen en "With your team"
   **[OP SLOT]** met de reden: "Working together in a project is not available in this version yet. Ask your administrator
   when it will be available."
2. **Gegeven** hetzelfde tabblad, **wanneer** hij naar de leden kijkt, **dan** staat alleen hijzelf er, als "Owner", met
   daaronder "Invite team members" op slot.
3. **Gegeven** hetzelfde tabblad, **wanneer** hij verder kijkt, **dan** staat er apart of het project van een team ontvangt
   en ermee deelt: met teamkennis een link "Open team knowledge", zonder teamkennis een knop "Add team knowledge".

## 7. Functionele eisen

### A. Wat een project is

- **FR-001** Een project is precies één map, direct in `10 Projects/` van My agent, die bij de server als lokale
  workspace bekend is (V0, frontend-contract P1;
  [`project-is-workspace`](../../kennisbank/knowledge/besluiten/platform/project-is-workspace.md)).
- **FR-002** Elke sessie, routine en elk bestand hoort bij een project. Een sessie zonder project bestaat niet
  ([`project-is-workspace`](../../kennisbank/knowledge/besluiten/platform/project-is-workspace.md)).
- **FR-003** De identiteit van een project volgt uit het pad van zijn map. Hetzelfde pad is hetzelfde project; een ander pad
  is een ander project, met een eigen Bonzai Key, eigen sessies en eigen routines (G28, `code`).
- **FR-004** My agent is voor de server ook een project. De app toont hem als "My agent", ook al heet de map en de bewaarde
  naam `Mijn agent` ([`een-agent`](../../kennisbank/knowledge/besluiten/functies/een-agent.md), V3-2).
- **FR-005** Een map die dieper of ergens anders staat dan direct in `10 Projects/`, telt niet als project voor Taken en
  teamkennis, en ook niet voor de AI als die een taak bij een project zet. Op Voor jou komen de beslissingen van elke
  niet-gearchiveerde workspace op deze computer, waar de map ook staat (`code`).
- **FR-006** De app toont geen workspaces die niet op deze computer staan, en niet de workspace waarvan de naam én de
  mapnaam allebei "OpenWork Chat" zijn: zo maakt OpenWork zijn eigen eerste workspace (A18, G41). De plek telt niet. Ook
  een eigen project met precies die naam valt daardoor weg (BG-23). Een project met die naam maar een andere mapnaam
  blijft zichtbaar (`code`).

### B. Van naam naar map

- **FR-007** De mapnaam volgt altijd uit de projectnaam. De gebruiker kiest geen map en koppelt geen bestaande map
  (frontend-contract P1 en P2).
- **FR-008** De regel is op elk platform dezelfde, omdat My agent meereist tussen systemen (`code`). Achtereenvolgens:
  tekens worden in één vorm gezet (Unicode NFC); elke reeks van `\ / : * ? " < > | # ^ [ ]` en onzichtbare stuurtekens
  (U+0000 tot en met U+001F en U+007F) wordt één koppelteken; elke reeks witruimte wordt één spatie; punten en spaties
  aan het begin en het eind vallen weg.
- **FR-009** De tekens `# ^ [ ]` worden vervangen omdat ze links tussen notities breken (`code`).
- **FR-010** Een naam zonder letter of cijfer is ongeldig. Letters en cijfers van elk schrift tellen (`code`).
- **FR-011** Een naam die Windows zelf gebruikt, is ongeldig: con, prn, aux, nul, conin$, conout$, com0 tot en met com9,
  lpt0 tot en met lpt9, en com en lpt met ¹, ² of ³. Het deel vóór de eerste punt telt, ongeacht hoofdletters (`code`).
- **FR-012** Een mapnaam telt hooguit 80 tekens. Een langere naam wordt geweigerd en nooit ingekort, omdat een ingekorte
  naam ongemerkt een andere map kan raken (`code`; waarom juist 80 is niet vastgelegd).
- **FR-013** Twee mapnamen zijn gelijk als ze na Unicode NFC en in kleine letters gelijk zijn (`code`).

Voorbeelden die de regel vastleggen:

| Projectnaam | Map |
|---|---|
| `A/B` en `A-B` | allebei `A-B` |
| `.verborgen` | `verborgen` |
| `naam. . .` | `naam` |
| een tab in de naam | een koppelteken op die plek |
| `nul.txt`, `con .txt` | ongeldig |
| `com10`, `Console`, `日本`, `2026` | ongewijzigd |
| 80 tekens / 81 tekens | goed / te lang |

### C. De projectmap maken

- **FR-014** Het maken van een project levert drie dingen op schijf: de map, de hubnotitie `<map>/<map>.md` en één regel in
  `_system/Index.md`. Vulde de gebruiker vaste instructies in, dan komt er ook `AGENTS.md` in de projectmap (V0).
- **FR-015** Het systeem voegt alleen toe wat ontbreekt en overschrijft niets. Nog eens hetzelfde project maken, maakt niets
  dubbel (P11).
- **FR-016** Bestaat er in `10 Projects/` al een map met dezelfde naam, ongeacht hoofdletters, en hangt er geen project aan,
  dan wordt die map het project, met haar eigen schrijfwijze en met alles wat erin staat. Een gebruiker of de AI kan haar
  gemaakt hebben, en een eerste poging kan halverwege gestopt zijn (P11).
- **FR-017** De naam wordt geweigerd als "bestaat al" als er een project aan die map hangt (ook een gearchiveerd
  project), als de mapnaam gelijk is aan de mapnaam van My agent (anders staan er twee projecten met dezelfde titel), of
  als er op die plek een link of een bestand staat. In al die gevallen is er niets geschreven (`code`).
- **FR-018** Een link op de plek van de projectmap wordt nooit gevolgd, omdat BonzaiWork dan buiten My agent kan schrijven
  (`code`).
- **FR-019** De hubnotitie komt uit `_system/templates/Project.md` in My agent van de gebruiker zelf. Ontbreekt dat bestand,
  dan uit het meegeleverde sjabloon. Alleen de datum van vandaag (in de tijdzone van de server), de titel en de samenvatting
  worden ingevuld; andere sjablooncode blijft staan (`code`).
- **FR-020** Het meegeleverde sjabloon heeft de koppen Desired outcome, Current status, Next action, People and roles, Open
  decisions, Decisions, Meetings, Key sources, Resources and notes en Outputs, en in de kop van het bestand onder meer
  `type: project` en `status: active` (`code`).
- **FR-021** De regel in de inhoudsopgave is `- [[<map>]]`, met ` — <eerste regel van de beschrijving>` erachter als er een
  beschrijving is. Hij komt onder `## Projects`, na de laatste regel van dat deel; ontbreekt die kop, dan komt hij onderaan.
  Bestaat `_system/Index.md` niet, dan maakt het systeem het niet (`code`).
- **FR-022** Staat er al een link naar het project in de inhoudsopgave, met of zonder pad, kop of andere tekst, dan komt er
  geen tweede regel. Een link naar iets met dezelfde naam op een andere plek telt niet (`code`).
- **FR-023** Het systeem maakt één projectmap tegelijk, omdat van twee aanvragen tegelijk anders één regel in de
  inhoudsopgave verdwijnt (`code`).
- **FR-024** Alles van één nieuw project staat als één wijziging "Project gemaakt" in de geschiedenis van My agent. Loopt er
  een sessie, dan wacht het vastleggen tot het stil is en heet de wijziging "Eigen wijzigingen". Is er niets geschreven, dan
  is er geen wijziging (`code`).
- **FR-025** Alleen de app op deze computer kan een projectmap laten maken. Een server op alleen-lezen weigert het (`code`).
- **FR-026** De app meldt het project pas aan bij de server als de map er is. Weigert de server de map, dan ontstaat er geen
  project (`code`).

### D. Het venster "New project"

- **FR-027** Het venster is te openen vanaf "Projects", de projectwisselaar, het opdrachtenpalet en met ⌘/Ctrl+Shift+N.
  Is er nog geen project, dan staat de knop ook bij een nieuwe sessie en op Voor jou. Bij alleen-lezen zijn de knoppen
  uit, doet de sneltoets niets en ontbreekt de actie in het palet; de projectwisselaar opent het venster dan wel, met het
  slot (`code`).
- **FR-028** Het venster heeft alleen een titel, geen kruimelpad en geen beschrijving (A70, DESIGN P2).
- **FR-029** De velden zijn "Project name" (verplicht, voorbeeld "e.g. Refresh the team setup"), "Client" (optioneel,
  "Search for a client") en onder "More options" "Start with" en "Standing instructions" (optioneel, "For example, write
  formally. Use our house style."). Naam en klant nemen hooguit 80 tekens aan (`code`).
- **FR-030** Met teamkennis **[VLAG UIT]** staan ook "Start from" en "Who can see this project" in het venster, in het
  zicht. "Start from" stond eerder onder "More options"; daar zag niemand dat een project van het team kon komen (A6,
  G31).
- **FR-031** Onder "Start from" staat één regel: "Without team knowledge; you can add it later." of "Get what your team
  knows; you choose what to share." **[VLAG UIT]** (P46).
- **FR-032** Onder "Who can see this project" **[VLAG UIT]** staat "Only you can see your sessions and files."; "With
  your team" is **[OP SLOT]** met zijn reden (P46, A69).
- **FR-033** Het veld "Bonzai Key" staat er altijd bij één key per project, en bij één key per gebruiker alleen zolang er
  geen gekoppeld is. Het staat in het zicht, omdat het dan geen zeldzaam veld is (`code`).
- **FR-034** Bewaart de computer keys niet blijvend, dan staat bij het veld "Bonzai Keys stay in memory only until the app
  stops." (`code`).
- **FR-035** De knop "Create project" en de Enter-toets volgen dezelfde voorwaarde: een naam, niet alleen-lezen, niet bezig,
  en bij teamkennis een geslaagde linktest (`code`).
- **FR-036** Wacht de knop op de link **[VLAG UIT]**, dan staat ernaast waarom: "First paste the link your administrator
  gave you", "Test the link first: press Enter", "Testing…", "The link must work first", "Trust the server first", "Your
  administrator must check the server first" of "Test a different link first" (A7).
- **FR-037** Er loopt één poging tegelijk; een tweede Enter maakt geen tweede project (`code`).
- **FR-038** Een fout staat bij het veld waar ze over gaat, en de rest van het formulier blijft staan
  ([`fouten-op-hun-plek`](../../kennisbank/knowledge/besluiten/functies/fouten-op-hun-plek.md)):

| Wat er mis is | Waar | Tekst |
|---|---|---|
| Geen naam | naam | "Give the project a name." |
| Naam kan geen map zijn | naam | "This name cannot be used for a folder. Use letters or numbers." |
| Naam te lang | naam | "This name is too long. Keep it to 80 characters or fewer." |
| Naam bestaat al | naam | "A project with this name already exists, perhaps among the archived projects. Choose another name." |
| Key geweigerd | key | "This Bonzai Key is rejected. Ask your administrator for a new one." |
| Key leeg of onleesbaar | key | "Paste the Bonzai Key your administrator gave you." |
| AI-dienst onbereikbaar | key | "The AI service is not reachable. Try again later." |
| My agent ontbreekt | onder het formulier | "Your agent is not ready yet. Refresh the page and try again." |
| De server kan geen projecten maken | onder het formulier | "This is not available in this version of Bonzai yet." |

- **FR-039** Bij één key per gebruiker wordt de key gekeurd voordat er iets gemaakt wordt. Bij één key per project wordt de
  key gekoppeld nadat het project bestaat; wordt ze geweigerd, dan koppelt de volgende poging alleen de key (`code`).
- **FR-040** In dat laatste geval ververst de app de projectenlijst pas als het venster sluit. Bij de eerste start zou de
  app anders van het scherm springen vóór de fout te lezen is (`code`).
- **FR-041** Het startmodel van een nieuw project is Auto · Executor ([modellen](../modellen/spec.md)). Zijn de vier
  Auto-modellen er niet allemaal, dan is het het standaardmodel van de build, en anders het eerste model. Bij een key per
  project kijkt de app daarvoor naar de modellen van alle gekoppelde keys, niet naar die van het nieuwe project. Is er geen
  enkel model bekend, dan bewaart de app er geen. Kan het startmodel niet worden opgeslagen, dan is het project toch gemaakt
  en zegt de app er niets over (`code`).
- **FR-042** Na het maken sluit het venster, meldt de app "Project created" en opent ze het project met de focus in de
  composer, alleen bij een muis of een andere fijne aanwijzer: op een aanraakscherm zou het toetsenbord opspringen (`code`).
- **FR-043** Met teamkennis **[VLAG UIT]** maakt de app eerst het project en haalt daarna de teamkennis op (P7). De
  meldingen zijn "Project created with team knowledge" en "Project created, team knowledge set up"; daarna opent de
  instellingengroep "Team knowledge" (A5).
- **FR-044** Mislukt het ophalen **[VLAG UIT]**, dan verandert het venster in "<naam> is ready, without team knowledge",
  met naam, klant en zichtbaarheid als vaste tekst en alleen de link nog open. De knoppen zijn "Close" en "Add again",
  bij een lege plek "Set up again". Een venster dat nog "New project" heet, zou zeggen dat er nog niets gemaakt is (A1,
  A3, A4). Lukt de tweede poging, dan meldt de app "Team knowledge added", bij een lege plek "Team knowledge set up"
  (`code`).
- **FR-045** Het venster sluit ook als het adres van de app verandert. Sluiten stopt het wachten, niet het ophalen van
  teamkennis **[VLAG UIT]** op de server (A13).
- **FR-046** Elke keer dat het venster opent, is het formulier leeg (`code`).

### E. Uiterlijk, starters en klant

- **FR-047** Een project heeft één kleur en één icoon. De rangorde bij het maken is: eigen keuze, dan starter, dan naam
  (`code`). In "New project" kan de gebruiker niet zelf kiezen; bij de eerste start wel
  ([onboarding](../onboarding/spec.md)).
- **FR-048** De kleuren zijn "Jade", "Gray", "Blue", "Violet", "Amber", "Orange", "Red", "Pink" en "Cyan". De iconen zijn
  "Folder", "Briefcase", "Document", "Chart", "Megaphone", "People", "Scale", "Lightbulb", "Book", "Calendar", "Email" en
  "Code". Een kleur is altijd een van deze negen, nooit een vrije waarde (`frontend-contract.md` §7.1).
- **FR-049** De naam bepaalt het uiterlijk met twaalf regels in vaste volgorde. Een regel treft als een van zijn woorden
  ergens in de naam staat, ongeacht hoofdletters; de eerste treffer wint (`code`):

| Nr. | Woorden in de naam | Icoon | Kleur |
|---|---|---|---|
| 1 | offerte, prijsvoorstel, aanbieding, verkoop, quote, proposal, offer, sales, deal | Briefcase | Jade |
| 2 | marketing, campagne, campaign, social, nieuwsbrief, newsletter, webinar, reclame, advert, brand | Megaphone | Violet |
| 3 | klant, customer, client, service, support, helpdesk, klacht, complaint, ticket | People | Blue |
| 4 | financi, financ, factu, invoice, btw, vat (aan het eind van een woord), boekhoud, accounting, administratie, administration, budget, begroting, kosten, costs | Chart | Amber |
| 5 | website, webtekst, tekst, text, content, blog, copy, redactie, editorial | Document | Pink |
| 6 | mail, nieuwsbrief, inbox, correspondentie | Email | Cyan |
| 7 | planning, agenda, rooster, schedule, kalender, calendar, evenement, event | Calendar | Orange |
| 8 | juridisch, legal, contract, recht, voorwaarden, terms, privacy, compliance | Scale | Gray |
| 9 | idee, idea, brainstorm, innovatie, innovation, strategie, strategy, visie, vision | Lightbulb | Amber |
| 10 | code, software, app, ontwikkel, develop, api, data | Code | Blue |
| 11 | notitie, note, kennis, knowledge, boek, book, onderzoek, research, studie, study, handboek, handbook, wiki | Book | Violet |
| 12 | team, personeel, staff, hr, mensen, people, collega, colleague, werving, recruit | People | Cyan |

- **FR-050** Treft geen regel, dan krijgt het project een map in een kleur die bij dezelfde naam altijd dezelfde is,
  zodat de tegel niet verspringt tijdens het typen. "Gray" doet niet mee, omdat dat leest als uitgeschakeld. Zonder naam
  is het een map in "Jade" (`code`).
- **FR-051** Een project zonder bewaard uiterlijk (bijvoorbeeld op een tweede computer) toont een map in een vaste kleur die
  uit zijn identiteit volgt. Anders dan bij de naam (FR-050) doet "Gray" daar wel mee (`code`).
- **FR-052** Er zijn vier starters. Hooguit één is gekozen; nog eens klikken wist de keuze (`code`):

| Starter | Uiterlijk | Instructies die hij invult |
|---|---|---|
| "Quotes" | Briefcase, Jade | "This project is about quotes and price proposals for clients." / "Write in a professional tone and address the reader informally. Name amounts excluding VAT and round to whole euros." / "Save each quote as its own Markdown file with the client name and date in the file name." |
| "Customer support" | People, Blue | "This project is about answers to customer questions and complaints." / "Write in a friendly, concise and concrete way. Say first what the customer gets, then what we need from the customer." / "Never promise a discount or compensation without my approval." |
| "Marketing" | Megaphone, Violet | "This project is about newsletters, social posts and campaigns." / "Write directly to the reader, actively and without jargon. Keep posts under 280 characters unless I ask otherwise." / "Give two versions for every text: a short one and a longer one." |
| "Finance" | Chart, Amber | "This project is about invoices, VAT returns and month-end closing." / "Use amounts in euros and always say whether an amount includes VAT or excludes VAT." / "Include the source (file and line) with every calculation, so I can check it." |

- **FR-053** Een starter vult de naam alleen als die leeg is of nog van een starter kwam, en de instructies alleen zolang de
  gebruiker ze niet zelf aanpaste. De naam die hij invult is het woord van de starter zelf, dus "Quotes", "Customer
  support", "Marketing" of "Finance". Wist de gebruiker de keuze, dan worden de voorgestelde naam en de niet zelf
  aangepaste instructies weer leeg. Kiest hij een andere starter, dan komen die van de nieuwe ervoor in de plaats (`code`).
- **FR-054** De starters staan alleen in de app en zijn verborgen als het project met teamkennis begint. De server krijgt
  gewone instructies (`code`).
- **FR-055** Een klant is vrije tekst. Bij het bewaren vallen spaties aan de randen en dubbele spaties weg; een lege
  klant is geen klant (`code`).
- **FR-056** De suggesties voor een klant komen uit alle projecten op dit apparaat, ook gearchiveerde. Elke naam staat er
  één keer, ongeacht hoofdletters, in de schrijfwijze die het eerst voorkomt, op alfabet (`code`).

### F. De pagina "Projects"

- **FR-057** De pagina staat op `#/projecten`, met de titel "Projects" en de knop "New project". De knop is uit bij
  alleen-lezen; op een smal scherm toont hij alleen een plusteken (`code`).
- **FR-058** My agent staat niet in de lijst. Hij heeft een eigen plek in de zijbalk (B1).
- **FR-059** De volgorde is: vastgemaakte projecten eerst, onderling op naam; daarna op laatste activiteit (standaard, "Last
  active") of op naam ("Name"). Namen volgen de Nederlandse sorteerregels (`code`).
- **FR-060** Zoeken ("Search for a project") en sorteren ("Sort") verschijnen bij meer dan acht actieve projecten. Zoeken
  kijkt in naam, beschrijving en klant, ongeacht hoofdletters (`code`; waarom acht is niet vastgelegd).
- **FR-061** De sorteerkeuze blijft op dit apparaat bewaard en blijft gelden als de keuzelijst niet zichtbaar is (`code`).
- **FR-062** Gearchiveerde projecten staan onderaan in de ingeklapte groep "Archived (n)", altijd op naam. Een zoekvraag
  geldt ook daar (`code`).
- **FR-063** Een rij toont het icoon, de naam, een speld bij een vastgemaakt project ("Pinned"), de klant, wie het ziet
  (altijd "Only you"), een tweede regel, een status en het menu (`code`).
- **FR-064** De tweede regel toont het eerste dat past: een sessie die op toestemming of een antwoord wacht; iets wat
  gedeeld kan worden of niet gedeeld is ("Share with team · …" of "Not shared · …") **[VLAG UIT]**; een mislukte sessie;
  een routine ("<naam> · needs attention", "failed" of "missed", in die volgorde); een probleem met de teamkennis **[VLAG
  UIT]**; "Archived <hoe lang geleden>"; een link om een Bonzai Key te koppelen; anders het aantal sessies met de laatste
  activiteit. Binnen één soort gaat het nieuwste voor. De eerste vijf zijn links naar de plek waar de gebruiker iets kan
  doen; bij een sessie is de tekst haar titel (`code`).
- **FR-065** De status is de eerste die geldt: "No Bonzai Key", "Waiting for you", "Failed", "Running". Is er niets aan de
  hand, dan staat er geen status. Een sessie wacht op de gebruiker bij een toestemming, een vraag of een openstaand
  deelvoorstel **[VLAG UIT]** (`code`).
- **FR-066** Een klik op de rij opent het project, of, als er precies één sessie op de gebruiker wacht, die sessie. Wachten
  betekent hier hetzelfde als in FR-065, dus ook een openstaand deelvoorstel **[VLAG UIT]** telt mee (`code`).
- **FR-067** Het menu "Project actions" heeft "Rename", "Pin" of "Unpin", "Project settings", "Archive" of "Restore", en
  "Remove from Bonzai". Bij alleen-lezen zijn alleen "Rename" en "Remove from Bonzai" uit (`code`; of dat bedoeld is:
  OV-03).
- **FR-068** De app ververst de stand van elk actief project elke 20 seconden zolang de pagina open is, en van een
  gearchiveerd project niet (`code`).
- **FR-069** Bij sorteren op activiteit wacht de lijst tot elk project zijn stand kent, hooguit 1,2 seconde, met hooguit
  acht lege rijen. Zonder dat wachten verspringt de volgorde onder de muis van de gebruiker (`code`).
- **FR-070** **[DEMO]** Bij één key per project toont de rij op een breed scherm het bedrag van deze maand, als dat
  groter is dan nul, en vanaf 90% van het budget in een waarschuwingskleur. In de echte app is het er niet: de server
  geeft geen verbruik ([`ontbrekende-server-routes.md`](../../ontbrekende-server-routes.md)).
- **FR-071** De pagina heeft een laadstand (vier lege rijen), een foutstand ("The local server is not reachable. Check that
  Bonzai is still running." met "Retry") en een lege stand ("Start with your first project" met "New project"). Zijn alle
  projecten gearchiveerd, dan staat er alleen de ingeklapte groep (`code`, het laatste afgeleid).

### G. Hernoemen, vastmaken, archiveren en weghalen

- **FR-072** Hernoemen verandert alleen de naam die de app toont. De map, de hubnotitie, de regel in de inhoudsopgave en de
  identiteit blijven (G28). De oude mapnaam blijft dus bezet; de nieuwe naam is nog vrij voor een ander project.
- **FR-073** Een nieuwe naam mag niet leeg zijn. Andere regels gelden er niet: de naam hoeft geen map te kunnen zijn en mag
  gelijk zijn aan die van een ander project (`code`).
- **FR-136** Hernoemen kan op twee plekken, met een andere vorm. Vanaf "Projects" opent "Rename" een venster met het veld
  "Name" en de knop "Save", die uit is bij een leeg veld. Daarna meldt de app "Saved", zonder "Undo"; een fout blijft in
  het venster staan. In de instellingen is het een rij (FR-141): een lege naam geeft "Give the project a name.", na
  opslaan staat er "Name changed" met "Undo", en daarna "Name restored" (`code`; reden voor het verschil niet
  vastgelegd).
- **FR-074** Vastmaken zet het project vooraan in de lijst en onder "Pinned" in de zijbalk. De eerste negen vastgemaakte
  projecten, op naam, openen met ⌘/Ctrl+1 tot en met 9 (`code`).
- **FR-075** Archiveren gebeurt zonder vraag. Vanaf "Projects" heeft de melding "Project archived" een "Undo" (DESIGN P8).
- **FR-076** Archiveren is alleen een kenmerk op dit apparaat. De sessies blijven bestaan, routines blijven lopen en
  teamkennis **[VLAG UIT]** blijft bijgewerkt worden (G38, `code`).
- **FR-077** Wat de app van een gearchiveerd project niet toont: beslissingen op Voor jou, een plek in de zijbalk en de
  projectwisselaar, en een open tabblad van een sessie. Openen via zijn rij of adres kan nog (`code`, het laatste afgeleid).
- **FR-078** "Remove from Bonzai" vraagt om een bevestiging met de titel "<naam> remove from Bonzai?" en de tekst "The
  folder and all files stay on your computer. You will no longer see this project’s sessions and routines here." Daarna
  meldt de app "Project removed from Bonzai" (`code`).
- **FR-079** Heeft het project teamkennis **[VLAG UIT]**, dan zegt de bevestiging ook "Your team’s team knowledge will be
  removed from this computer. Nothing changes for your team." (`code`).
- **FR-080** Weghalen gaat in deze volgorde: eerst de teamkennis **[VLAG UIT]** (ook als ze nog wordt opgehaald), dan het
  project bij de server, dan de projectgegevens op het apparaat. Mislukt een stap, dan blijven de volgende achterwege en
  toont de app een foutmelding. Vanaf "Projects" blijft het bevestigingsvenster dan open; in de projectinstellingen sluit
  het al vóór de poging (`code`).
- **FR-081** Na weghalen staan de map, alle bestanden, de hubnotitie, de regel in de inhoudsopgave en de geschiedenis er nog
  (`code`).
- **FR-082** My agent kan niet gearchiveerd en niet weggehaald worden: "You cannot remove or archive your agent: every
  Bonzai session uses it." (`delen-op-verzoek.md` §3a).

### H. De projectpagina

- **FR-083** Een project heeft zeven tabbladen, elk met een eigen adres (`ui-v2.md`):

| Tabblad | Adres | Waar het beschreven staat |
|---|---|---|
| "Sessions" | `#/p/<id>` | hier (I) en [sessies](../sessies/spec.md) |
| "Meetings" **[OP SLOT]** | `#/p/<id>/opnames` | [opnames](../opnames/spec.md) |
| "Files" | `#/p/<id>/bestanden` | hier (J) |
| "Updates" | `#/p/<id>/updates` | hier (K); routines op `#/p/<id>/routines` |
| "Members" **[VLAG UIT]** | `#/p/<id>/leden` | hier (L) |
| "Links" | `#/p/<id>/links` | hier (M) |
| "Settings" | `#/p/<id>/instellingen`, met een groep erachter | hier (N) en [instellingen](../instellingen/spec.md) |

- **FR-084** My agent heeft geen "Members" en geen "Links": hij is geen klus met een team (A19, C5). "Members" is er ook
  niet zonder teamkennis.
- **FR-085** Het adres van een tabblad dat er niet is, toont "Sessions" (`code`).
- **FR-086** Elk tabblad heeft dezelfde kop: een balk van 52 pixels met "Projects" en de projectnaam (bij My agent alleen
  de naam, FR-088), en daaronder het icoon en de naam als titel van 30 pixels. Het icoon staat hier in een neutraal vlak,
  niet in de kleur van het project (`code`; reden niet vastgelegd). Op een telefoon beslaat de titel hooguit twee regels
  ([`kop-van-elke-pagina`](../../kennisbank/knowledge/besluiten/functies/kop-van-elke-pagina.md)).
- **FR-087** De projectnaam in de balk opent de projectwisselaar, ook met ⌘/Ctrl+Shift+P. Die toont het huidige project
  met een vinkje, de andere met hun stand, "All projects" en "New project". Er staat nooit meer dan één wisselaar open
  (`code`).
- **FR-088** Bij My agent staat in de balk alleen de naam met de projectwisselaar, zonder "Projects", omdat hij niet in die
  lijst staat ([`kop-van-elke-pagina`](../../kennisbank/knowledge/besluiten/functies/kop-van-elke-pagina.md)). Rechts staat
  "Preferences and skills", naar zijn eigen pagina. Die pagina wijst terug met "Sessions and files" (P48, C5).
- **FR-089** Passen de tabbladen niet naast elkaar, dan schuift de strook en vervaagt de rand aan de kant waar er meer staan
  (`code`).
- **FR-090** Een bestand dat de gebruiker opent, staat naast de pagina en in het adres, zodat het herladen overleeft. Een
  ander tabblad sluit het, omdat het hoort bij de plek waar het geopend is (`code`;
  [documentpaneel](../documentpaneel/spec.md)).
- **FR-091** Een onbekend project toont "This project no longer exists" met "All projects" (`code`).
- **FR-092** De laatste drie verlaten projecten blijven in de app bijgewerkt, zodat teruggaan meteen gaat. Bij het vierde
  stopt het oudste. Gaat het venster naar de achtergrond, dan stoppen ze alle drie. Wat al geladen was, blijft staan
  (DESIGN P11, `code`).

### I. Het beginscherm van een project

- **FR-093** De volgorde is: kop, beslissingen, composer, pillen, open vraag, recente bestanden, tabbladen, sessielijst.
  Op een smal scherm staat de composer onderaan, binnen bereik van de duim (`code`).
- **FR-094** Onder "For you" staan de beslissingen van dit project, met dezelfde kaarten als op [Voor
  jou](../voor-jou/spec.md): hooguit vijf, de rest achter "Show <n> more" (`code`).
- **FR-095** De composer ("What would you like to work on in <naam>?") krijgt bij aankomst de focus zonder dat de pagina
  verschuift, alleen op een breed scherm met een fijne aanwijzer, en niet als er een beslissing wacht: één middelpunt per
  scherm (DESIGN P7 en T4).
- **FR-096** Versturen opent een nieuwe sessie met het bericht er al in. Is er geen model om mee te starten, dan gebeurt er
  niets (`code`).
- **FR-097** Onder de composer staat het project als pil, die de wisselaar opent. Met teamkennis **[VLAG UIT]** staan er ook
  wie het ziet (naar "Members") en "Team knowledge" of "No team knowledge" (naar de instellingen), niet bij My agent (P46).
- **FR-098** Daarnaast staan de eerste drie commando's van het project. Een klik zet `/<naam> ` in de composer. Het
  commando om te delen staat er alleen als het project teamkennis **[VLAG UIT]** heeft (`code`).
- **FR-099** Staat in het laatste antwoord van de nieuwste sessie een vraag, dan staat er "Continue with: <vraag>" als
  link naar die sessie. De nieuwste is de sessie met de laatste activiteit; gearchiveerde sessies en subtaken tellen niet
  mee. Het is de laatste zin die op een vraagteken eindigt, ook als het antwoord daarna doorgaat. Telt die zin meer dan
  120 tekens, dan is de link er niet. De link ontbreekt ook als het project geen bruikbare Bonzai Key heeft, en als
  teamkennis uit staat en het laatste bericht van de gebruiker een opdracht om te delen was (`/delen` of `/share`)
  (`code`).
- **FR-100** "Recent files" toont de drie nieuwste bestanden, zonder systeembestanden. Een klik opent het bestand naast
  de pagina. Zijn er geen, dan is het deel er niet; lukt het laden niet, dan staat er "Could not load files." met "Retry".
  Een kaart toont de titel (bij Markdown de eerste kop, anders of zonder kop de bestandsnaam) en daaronder "Changed
  <tijd>". Is het geen Markdown, dan staat het type erachter. Met teamkennis **[VLAG UIT]** kunnen er ook bestanden van het
  team tussen staan; die tonen "From your team · read-only" in plaats van de tijd (`code`; A15, B2).

### J. Bestanden

- **FR-101** "Files" toont het aantal bestanden, "Show folder" (alleen in de desktop-app) en "Upload" (uit bij alleen-lezen)
  (`code`).
- **FR-102** De eigen bestanden staan onder "Your files", die van het team **[VLAG UIT]** onder "From your team". Elke groep
  staat op nieuwste eerst, 40 per keer. Een lege groep valt weg (`code`).
- **FR-103** Een rij toont de titel: bij een notitie (Markdown) de eerste kop, bij elk ander bestand, ook een webpagina,
  de bestandsnaam. De lijst leest alleen Markdown; het documentpaneel toont wel de titel van een webpagina. Daarnaast
  wanneer het bestand gewijzigd is en, voor zover bekend, in welke sessie. In de desktop-app heeft de rij van een eigen
  bestand ook de knop "Show in folder" ([documentpaneel](../documentpaneel/spec.md), FR-063) (`code`).
- **FR-104** Staat dezelfde naam in beide groepen, dan zegt elke rij "your file" of "from your team" (A15).
- **FR-105** Bestanden van het team zijn alleen te lezen en hebben geen knop om ze in de map te tonen (`code`).
- **FR-106** Verborgen zijn alles onder `_system`, `HARNESS` en `_meta`, de bestanden `AGENTS.md`, `USER.md` en
  `SOUL.md`, en elk pad met een deel dat met een punt begint. Dit zijn bestanden van BonzaiWork en de AI, geen werk van
  de gebruiker (A10, A15).
- **FR-107** My agent toont hier alleen zijn eigen bestanden, niet die in `10 Projects/` (A19).
- **FR-108** Upload neemt meer bestanden aan en verstuurt ze één voor één. Een fout stopt de rest; wat al binnen was, blijft
  (`code`).
- **FR-109** De lijst haalt meer bestanden op dan de server in één keer geeft, tot hooguit 20.000 (A17, G40). Een lijst
  die daar ophoudt, zegt dat niet (BG-10).

### K. Updates

- **FR-110** "What happened in this project" toont per dag ("Today", "Yesterday", anders voluit), nieuwste eerst, 40
  regels per keer: gestarte sessies en hun laatste stand, wat er met het team gedeeld is **[VLAG UIT]**, gewijzigde
  instellingen, en de laatste run per routine (`code`).
- **FR-111** Een sessie waar niets mee is, krijgt alleen een regel bij de start, tenzij haar laatste activiteit minstens
  vijf minuten later was. Subtaken staan er niet in (`code`).
- **FR-112** Van teamkennis **[VLAG UIT]** staat er wat het team deelde, ook wat de gebruiker zelf deelde en wat niet via
  BonzaiWork kwam (P43).
- **FR-113** Eigen bestanden die alleen gewijzigd zijn, staan er niet in (P43).
- **FR-114** Lukt één bron niet, dan zegt de pagina "Not everything could be loaded. What is available is below." en
  toont ze de rest. Een fout bij de routines staat apart, in het deel "Routines" (`code`).
- **FR-115** Naast de tijdlijn staan "Routines" (de eerstvolgende met "Run now", of "Schedule routine") en met teamkennis
  **[VLAG UIT]** de stand van "Team knowledge" ([routines](../routines/spec.md), [teamkennis](../teamkennis/spec.md)).
- **FR-139** Elke regel van de tijdlijn zegt wat het is, wat er gebeurde en hoe laat (`code`):

| Regel | Wat vooraan staat | Wat eronder staat, vóór de tijd |
|---|---|---|
| Sessie, gestart of later nog bijgewerkt | De titel, als link naar de sessie | "Session started" of "Session updated" |
| Sessie die loopt, wacht of mislukte | De titel als link, met de status "Running", "Waiting for you" of "Failed" ernaast | "Session": de stand staat er maar één keer |
| Wat het team deelde **[VLAG UIT]** | De titel van de wijziging | "You shared this with the team" of "<naam> shared this with the team" |
| Instelling | De omschrijving van de wijziging | "Setting changed" en "by <wie>" |
| Routine | "Routine <naam>", als link naar de sessie van die run als die er is | "Queued", "Running", "Done", "Failed", "Stopped" of "Skipped" |

Meer regels laden gaat met "Show more". Zonder regels staat er "Nothing has happened in this project yet. What you and your
agent do here appears here."

- **FR-140** Het blok "Routines" toont de eerstvolgende routine met haar naam, "Next time <wanneer>", het schema en "Run
  now". Na "Run now" meldt de app "Started", met "Open session" als de sessie al bekend is. Is er geen routine gepland,
  dan staat er "No routine scheduled" met "Have your agent do something at set times, such as a weekly overview." en
  "Schedule routine". Bovenaan het blok staat "All routines", met het aantal routines die niet gearchiveerd zijn
  (`code`).

### L. Wie het project ziet **[VLAG UIT]**

- **FR-116** Een project is altijd privé. De app beweert nooit iets anders, ook niet als er ergens een andere waarde bewaard
  staat ([`live-doet-niet-alsof`](../../kennisbank/knowledge/besluiten/platform/live-doet-niet-alsof.md)).
- **FR-117** "With your team" is **[OP SLOT]** op elke plek waar de keuze staat, in de echte app en in de demo, steeds met
  dezelfde zin (P46, A69).
- **FR-118** "Members" toont alleen de gebruiker zelf, met de naam en het e-mailadres die bij zijn wijzigingen staan, of
  "You", en de rol "Owner". Achter een echte naam staat "(you)"; staat er al "You", dan niet (`code`).
- **FR-119** "Invite team members" is **[OP SLOT]**: "Not available in this version yet. Ask your administrator when it
  will be available." (`code`).
- **FR-120** Zichtbaarheid en teamkennis staan apart, elk met een eigen naam en één regel: "Receives from and shares with
  the team of <project>." of "This project receives nothing from a team and shares nothing." (P46, C3). Eronder staat met
  teamkennis haar stand met de link "Open team knowledge", en zonder teamkennis de knop "Add team knowledge". Beide gaan
  naar de instellingengroep "Team knowledge" (`code`).

### M. Links

- **FR-121** Een project kan webpagina's bewaren, met een adres en een titel. De nieuwste staat bovenaan, met titel, host en
  datum. Een klik opent de pagina in de browser (`code`).
- **FR-122** Alleen `http` en `https` mogen, met een punt in de host of `localhost`, zonder spaties. Begint het adres
  niet met iets dat op een schema lijkt, dan komt er `https://` bij. Een host met een poort zonder `http://` of
  `https://` ervoor (`localhost:3000`, `example.com:8080`) wordt geweigerd (OV-10). Een link mag bij het openen nooit
  iets op de computer starten (`code`).
- **FR-123** Zonder titel wordt het de host, zonder `www.` (`code`).
- **FR-124** Verwijderen vraagt niets en heeft "Undo" (DESIGN P8). Waar die melding nu staat: BG-24.
- **FR-125** Staan de links alleen op het apparaat, dan zegt het tabblad dat. Kan de server helemaal geen links bewaren, dan
  staat er "Saving links is not available in this version of the app yet." (`code`).
- **FR-126** Bij alleen-lezen kan de gebruiker geen links toevoegen of verwijderen en staat er "This computer is read-only:
  links cannot be added or deleted here." (`code`).
- **FR-137** Het venster "Add link" zegt "Save a web page that belongs to this project, such as a design, folder or
  plan." en heeft de velden "Web address" (hint "https://") en "Title" (optioneel, hint "e.g. Plan in the shared
  folder"). Zonder adres is de knop "Add link" uit. Een fout staat bij het adres. Na toevoegen meldt de app "Link added".
  Het menu van een link heeft "Open" en "Delete". Na "Delete" staat er "Link removed" met "Undo", en daarna "Link
  restored" (`code`). "Link removed" staat nu in de foutmelding bovenaan (BG-24).
- **FR-138** Het tabblad heeft een lege stand, "No links yet" met "Save the places that belong to this project here, so
  you and your agent can find them again." (zie OV-08) en de knop "Add link"; lege rijen tijdens het laden; en een
  foutstand, "Could not load links." met "Retry" (`code`).

### N. De instellingengroep "Project"

- **FR-127** De groep heeft deze rijen (`code`):

| Rij | Gedrag | My agent | Bij alleen-lezen |
|---|---|---|---|
| "Name" | Verplicht; "Name changed" met "Undo" | niet | uit |
| "Appearance" | "Choose color and icon"; elke klik bewaart | wel | uit |
| "Description" | Meer regels; leeg is "No description"; "Description changed" met "Undo" | wel | blijft aan |
| "Client" | Met suggesties; leeg is "No client"; "Client changed" met "Undo" | niet | uit |
| "Who can see this project" **[VLAG UIT]** | Zie L | niet | uit |
| "Folder" | De mapnaam; in de desktop-app met een knop die de map opent | wel | aan |
| "Export" | Bewaart `<naam>.json` (FR-142) | wel | aan |
| "Archive" / "Restore" | Meteen, zonder "Undo" | niet | blijft aan |
| "Remove from Bonzai" | Met bevestiging; daarna naar "Projects" | niet | uit |

- **FR-141** Een tekstrij ("Name", "Description", "Client") opent met "Edit" en heeft dan "Save" en een knop om te
  annuleren. Enter bewaart, bij "Description" ⌘/Ctrl+Enter; Esc annuleert. Een ongewijzigde waarde sluit zonder te
  bewaren, en een fout blijft bij de rij staan. "Description" heeft de hint "What is this project about?". Na "Undo"
  staat er "Name restored", "Description restored" of "Client restored". Na een keuze bij "Appearance" meldt de app
  "Appearance changed", zonder "Undo". "Export", "Archive" of "Restore" en "Remove from Bonzai" staan onder een
  uitklapper "More", die standaard dicht is: het zijn zeldzame handelingen (`code`).
- **FR-142** "Export" bewaart `<projectnaam>.json` (`code`). Er is geen besluit over gevonden.
  - Erin: het id van het project en het moment van de export; uit de engine-instellingen van het project alleen de delen
    agents, commando's, instructies, connecties, rechten, plug-ins, delen, hulpmiddelen en bestandsbewaking; de instellingen
    die de server van het project bewaart; de skills en commando's van het project; en, als ze er zijn, de bestanden onder
    `.opencode/agents/`, `.opencode/plugins/` en `.opencode/tools/`. Bij de skills horen ook die uit een hogere map, zoals
    My agent ([werkwijzen-en-skills](../werkwijzen-en-skills/spec.md), FR-037).
  - Er niet in: de werkbestanden, `AGENTS.md`, de sessies, en wat alleen op het apparaat staat (FR-131). De app kan het
    bestand niet weer importeren.
  - Lijkt iets in de engine-instellingen of in een bestand onder `.opencode/plugins/` of `.opencode/tools/` op een geheim,
    dan weigert de server de export. De app biedt geen keuze om het weg te laten of mee te nemen, en meldt "The local
    server refused this request (error 409)." (afgeleid; BG-25). In skills, commando's en agents zoekt de server niet.
- **FR-128** De beschrijving in de app en de samenvatting in de hubnotitie zijn twee dingen. Een beschrijving die de
  gebruiker later invult, komt niet in de hubnotitie (`code`; OV-06).
- **FR-129** De andere groepen zijn "Agent", "Access", "Team knowledge" en "Technical". "Team knowledge" heet zonder
  teamkennis "Your history" en ontbreekt bij My agent ([instellingen](../instellingen/spec.md)). Het adres van een groep
  "Team knowledge" die er niet is, toont de groep "Project" (`code`).
- **FR-130** Instructies van een project staan in `AGENTS.md` van de projectmap en zijn in de groep "Agent" te wijzigen.
  Opslaan vervangt het hele bestand, ook als het intussen buiten de app gewijzigd is (`code`).

### O. Wat op het apparaat staat

- **FR-131** Beschrijving, kleur, icoon, klant, links, vastgemaakt en archief staan alleen op dit apparaat. De server
  heeft er geen route voor; die route is alleen een plan **[VOORSTEL]**
  ([`ontbrekende-server-routes.md`](../../ontbrekende-server-routes.md)).
- **FR-132** Een beschadigd of onbekend gegeven maakt een project nooit onbruikbaar: een onbekende kleur of icoon valt
  terug op de standaard, een kapotte link valt weg (`code`).
- **FR-133** Bij de start vraagt de app of de server projectgegevens kan bewaren. Kan de server dat ooit, dan gebruikt
  de app hem zonder dat er een nieuwe versie van de app nodig is (`code`).

### P. De demo

- **FR-134** **[DEMO]** De demo volgt voor projecten dezelfde regels als de echte app: dezelfde namen, dezelfde
  weigeringen, dezelfde sloten. Ze heeft teamkennis aan, en toont verbruik en bewaart projectgegevens alsof de server dat
  kan ([`live-doet-niet-alsof`](../../kennisbank/knowledge/besluiten/platform/live-doet-niet-alsof.md), A69).
- **FR-135** **[DEMO]** De demo heeft geen echte schijf. Een map die blijft staan na weghalen, en het hergebruiken van
  zo'n map, zijn daar niet te zien. Weghalen wist in de demo ook de sessies, routines, leden en links van het project, en
  maakt zijn opnames los van het project. In de echte app blijven sessies en routines bestaan (BG-08). Opnieuw maken met
  dezelfde naam geeft in de demo dus een leeg project (`code`).

## 8. Niet-functionele eisen

| | Eis | Hoe het bewaakt wordt |
|---|---|---|
| **NFR-01** | Een project maken schrijft nooit buiten My agent en overschrijft nooit een bestand | Tests in `packages/bonzaiwork-brains/test/project-folder.test.ts`: link of bestand op de plek, bestaande `AGENTS.md` |
| **NFR-02** | De mapnaam is op Mac, Windows en Linux dezelfde, en geldig op alle drie | `packages/bonzaiwork-policy/test/project-folder-name.test.ts` |
| **NFR-03** | Dezelfde aanvraag twee keer geeft hetzelfde resultaat als één keer | Test met twee dezelfde aanvragen: één hub, één regel, één `AGENTS.md` |
| **NFR-04** | Een link start nooit iets op de computer: alleen `http` en `https` | `apps/bonzaiwork/src/backend/links.test.ts` |
| **NFR-05** | De naam van een project komt niet in de logs van de server; er staat alleen dat er een map klaar is en hoeveel bestanden er geschreven zijn | `code`; geen test gevonden |
| **NFR-06** | De mapnaam telt hooguit 80 tekens; de velden naam en klant in "New project" nemen er hooguit 80 aan. Bij wijzigen in de instellingen en bij "Rename" is er geen grens (`code`, BG-15) | Test op 80 en 81 tekens voor de mapnaam |
| **NFR-07** | De stand van een project is hooguit ongeveer 20 seconden oud op "Projects" en in de zijbalk; binnen 10 seconden vraagt de app niet opnieuw | `code`; geen test gevonden |
| **NFR-08** | De lijst laat een trage server de volgorde niet langer dan 1,2 seconde ophouden | `code`; geen test gevonden |
| **NFR-09** | Hooguit 3 verlaten projecten blijven bijgewerkt | `code`; geen test gevonden |
| **NFR-10** | Grenzen aan wat de app leest: 100 sessies per samenvatting, 1.000 bestanden per keer en hooguit 20 keer, 50 regels uit het logboek van instellingen | `code`; alleen de bestanden zijn getoetst |
| **NFR-11** | Een export mag 60 seconden duren, een upload 120 seconden | `code` |
| **NFR-12** | Kleur- en icoonkeuze en andere keuzegroepen werken met het toetsenbord: één tabstop, pijltjes verplaatsen de keuze. In de instellingen is de kiezer los gebouwd en geldt dit niet zeker (BG-20) | Ontwerpregel DESIGN P5; geen test gevonden |
| **NFR-13** | Wat op slot staat, noemt de reden, ook voor een schermlezer | Test in `new-project-dialog.test.tsx` voor "With your team" |
| **NFR-14** | De app werkt op een smal scherm: knoppen passen, de composer staat onder de duim, de tabbladen schuiven | Met de hand |
| **NFR-15** | De app en de demo tonen geen namen van echte personen of bedrijven | [`demo-zonder-namen-van-personen`](../../kennisbank/knowledge/besluiten/platform/demo-zonder-namen-van-personen.md) |

## 9. Kernbegrippen en toestanden

**Wat er van een project bewaard wordt**

| Gegeven | Waar | Gaat mee naar een andere computer |
|---|---|---|
| De map met bestanden, hubnotitie, `AGENTS.md` | `10 Projects/<map>/` in My agent | Als My agent meegaat ([my-agent-opslag](../my-agent-opslag/spec.md)) |
| De regel in de inhoudsopgave | `_system/Index.md` in My agent | Ja, zo ook |
| Welke projecten er zijn, met naam en pad | De server op deze computer | Nee |
| Sessies | De engine op deze computer | Nee |
| Bonzai Key en startmodel | De server op deze computer | Nee |
| Routines | De server op deze computer | Nee |
| Beschrijving, kleur, icoon, klant, links, vastgemaakt, archief | De opslag van de app, onder `bonzaiwork.meta.v1.<adres van de server>` | Nee |
| Sorteerkeuze en laatst geopend project | De opslag van de app, onder `bonzaiwork.projectSort` en `bonzaiwork.lastProject` | Nee |
| Sessies die als mislukt onthouden zijn | De opslag van de app | Nee |

**Een project**

| Van | Gebeurtenis | Naar |
|---|---|---|
| er is niets, of alleen een map | "Create project" | actief |
| actief | "Pin" / "Unpin" | actief, wel of niet vastgemaakt |
| actief | "Archive" | gearchiveerd (de speld wordt onthouden) |
| gearchiveerd | "Restore" of "Undo" | actief |
| actief of gearchiveerd | "Remove from Bonzai" | alleen nog een map |
| alleen nog een map | een project maken met dezelfde naam | actief, met dezelfde identiteit |

**De status in de lijst.** De eerste die geldt, wint.

| Rang | Status | Wanneer |
|---|---|---|
| 1 | "No Bonzai Key" | Het project kan niets, dus de rest doet er niet toe |
| 2 | "Waiting for you" | Een toestemming, een vraag of een openstaand deelvoorstel **[VLAG UIT]** |
| 3 | "Failed" | Een sessie die op dit apparaat mislukte en niet meer loopt |
| 4 | "Running" | Er loopt een sessie |
| 5 | geen tekst | Anders: het project is in rust |

In de zijbalk staan alleen de tekens voor wachten, mislukt en bezig; zonder key of in rust staat er niets
([app-shell](../app-shell/spec.md), FR-052).

**Het venster "New project"**

| Van | Gebeurtenis | Naar |
|---|---|---|
| invullen | "Create project" | bezig |
| bezig | naam geweigerd | invullen, met de fout bij de naam; er is niets gemaakt |
| bezig | key geweigerd, één key per gebruiker | invullen, met de fout bij de key; er is niets gemaakt |
| bezig | key geweigerd, één key per project | invullen, met de fout bij de key; het project bestaat |
| bezig | alles gelukt | dicht, project open |
| bezig | teamkennis mislukt **[VLAG UIT]** | klaar zonder teamkennis |
| klaar zonder teamkennis | "Add again" of "Set up again" | bezig, alleen met ophalen |
| klaar zonder teamkennis | "Close" | dicht; het project staat in de lijst |

**De schakelaars**

| Schakelaar | Aan | Uit (eerste release) |
|---|---|---|
| `bonzaiworkTeamKnowledge` | "Start from", "Who can see this project", "Members", de pillen, bestanden en updates van het team, "Team knowledge" | Dat alles is er niet; "Projects" zegt "Only you"; de instellingengroep heet "Your history" |
| `bonzaiworkRootChats` | Zie [project-chat-root](../project-chat-root/spec.md) | Een sessie draait in de projectmap |
| `bonzaiworkPersonalRemote`, `bonzaiworkPersonalConnections` | Geen invloed op projecten zelf | – |

De schermen voor projecten hebben zelf geen schakelaar. Geeft de server geen geldig antwoord over zijn schakelaars, dan telt
teamkennis als uit. Hoe de schakelaars werken, staat in [releaseschakelaars](../releaseschakelaars/spec.md).

## 10. Succescriteria

De tests zijn voor deze specificatie niet opnieuw gedraaid, op `project-folder-name.test.ts` na: die is tijdens het
onderzoek gedraaid en slaagde (14 tests).

| | Criterium | Hoe gemeten | Stand op de peildatum |
|---|---|---|---|
| **SC-01** | Met alleen een naam heeft de gebruiker een project waar hij in kan typen | Test van het venster; test van de server | De losse delen zijn getoetst; het geheel is niet met een echte gebruiker gemeten |
| **SC-02** | Geen enkel bestand van de gebruiker wordt overschreven of weggegooid bij maken, hernoemen, archiveren of weghalen | Tests van de projectmap | Maken is getoetst. Dat de map na weghalen blijft, volgt uit de code; geen test die de schijf controleert gevonden |
| **SC-03** | Dezelfde naam geeft op Mac, Windows en Linux dezelfde map | Test van de naamregel | Regel getoetst; **[NIET GEMETEN]** op een echte Mac en Windows-pc |
| **SC-04** | Twee projecten die tegelijk gemaakt worden, staan allebei in de inhoudsopgave | Test met twee aanvragen tegelijk | Getoetst |
| **SC-05** | Een project dat op de gebruiker wacht, is in de lijst te herkennen zonder het te openen | Met de hand | Geen test gevonden; geen meting met gebruikers |
| **SC-06** | Teruggaan naar een van de laatste drie projecten toont meteen de oude inhoud | Met de hand | **[NIET GEMETEN]** |
| **SC-07** | Met teamkennis uit is er in het hele project geen keuze voor het team te zien, op "Only you" in de lijst na | Tests van het venster en van "Files" | Getoetst voor die twee. Voor "Members" (het tabblad verdwijnt) en de rest uit de code afgeleid |
| **SC-08** | **[DEMO]** De demo weigert dezelfde namen en houdt dezelfde sloten als de echte app | Tests van de demo | Getoetst |

## 11. Randgevallen

| | Situatie | Wat er gebeurt |
|---|---|---|
| **RG-01** | `A/B` bestaat en de gebruiker maakt `A-B` | Dezelfde map, dus "bestaat al" |
| **RG-02** | De gebruiker maakt een project met de naam `Mijn agent` | Geweigerd als "bestaat al" |
| **RG-03** | De gebruiker hernoemt `A` naar `B` en maakt daarna een nieuw project `A` | Geweigerd: de map `A` hoort nog bij het hernoemde project |
| **RG-04** | De gebruiker hernoemt `A` naar `B` en maakt daarna een nieuw project `B` | Mag. Er staan dan twee projecten die `B` heten |
| **RG-05** | De naam telt 80 tekens volgens de regel, maar bevat tekens die de computer als twee telt (sommige schriften, emoji) | Het invoerveld stopt eerder dan de regel. Afgeleid |
| **RG-06** | `_system/Index.md` of de kop `## Projects` ontbreekt | Zonder bestand geen regel; zonder kop komt de kop onderaan |
| **RG-07** | De gebruiker veranderde het sjabloon voor de hubnotitie | Zijn sjabloon wordt gebruikt |
| **RG-08** | De gebruiker sluit het venster terwijl het project nog gemaakt wordt | Het maken loopt door en de app opent het project toch. Afgeleid |
| **RG-09** | De gebruiker kiest een starter en daarna "With team knowledge" | De starters verdwijnen, maar de ingevulde naam en instructies blijven gelden. Afgeleid |
| **RG-10** | De naam bevat een kort woord uit de lijst, zoals "app" in `Stappenplan` | De regel treft toch, midden in het woord |
| **RG-11** | Een project op "Projects" zegt dat er iets wacht, in de zijbalk staat niets | Kan: de zijbalk kijkt alleen naar sessies, "Projects" ook naar gedeelde zaken |
| **RG-12** | Alle projecten zijn gearchiveerd | Alleen "Archived (n)", geen lege stand. Afgeleid |
| **RG-13** | De gebruiker zoekt iets en archiveert dan tot acht projecten | Het zoekveld verdwijnt en de zoekvraag geldt niet meer |
| **RG-14** | De app start en My agent is nog niet herkend | My agent kan even als gewoon project in de lijst staan. Afgeleid |
| **RG-15** | Een routine is aan de beurt van een weggehaald project | De run mislukt en de routine vraagt aandacht ([routines](../routines/spec.md)) |
| **RG-16** | De gebruiker hernoemt of verplaatst de projectmap buiten de app | Het project wijst nog naar het oude pad. De nieuwe map is geen project tot hij er een met die naam maakt, en dat is dan een ander project (BG-06) |
| **RG-17** | Het adres noemt een tabblad dat het project niet heeft | "Sessions" staat er; het adres blijft. Afgeleid |
| **RG-18** | Een bestand kan niet getoond worden (te groot of geen tekst) | Het paneel zegt "No preview is available for this file" ([documentpaneel](../documentpaneel/spec.md)) |
| **RG-19** | Twee vensters voegen tegelijk een link toe | De laatste wint; de link uit het andere venster kan weg zijn. Afgeleid |
| **RG-20** | De gebruiker maakt een link met een poort zonder schema (`localhost:3000`) | Geweigerd. Met `http://` ervoor mag hij |
| **RG-21** | Het uploaden van het derde van vijf bestanden mislukt | De eerste twee zijn binnen, de rest niet; de lijst wordt niet ververst. Afgeleid |
| **RG-22** | "Undo" na het verwijderen van een link | Een nieuwe link met dezelfde titel, bovenaan |
| **RG-23** | De app kan bij een nieuwe server geen projecten laten maken (oude server) | "This is not available in this version of Bonzai yet."; er is niets gemaakt |

## 12. Bekende grenzen

| | Grens | Gevolg | Stand |
|---|---|---|---|
| **BG-01** | Projectgegevens staan op één apparaat | Archief, speld, klant, links, uiterlijk en beschrijving gaan niet mee, en verdwijnen als de opslag van de app gewist wordt | Wacht op een serverroute (OV-01) |
| **BG-02** | De plek van die gegevens hangt aan het adres van de server, met de poort | Start de server op een andere poort, dan lijken ze leeg. Afgeleid | **[NIET GEMETEN]**; reden voor de poort niet vastgelegd |
| **BG-03** | Dat een project in My agent staat, dwingt alleen de app af | De route van OpenWork die een workspace maakt, neemt elk pad aan | Bekend (P10); een wijziging aan een OpenWork-bestand is niet gemaakt |
| **BG-04** | Dat My agent niet weg kan, dwingt alleen de app af | Wie de server rechtstreeks aanspreekt, kan hem afmelden | Vangrail, geen slot |
| **BG-05** | Naam en map lopen uiteen na hernoemen | De gebruiker zoekt op schijf naar een map die anders heet. "Folder" in de instellingen toont de echte naam | Bewust (G28) |
| **BG-06** | De app volgt een projectmap niet die buiten de app hernoemd of verplaatst is | Het project wijst naar niets | Bekend; niets voor gebouwd |
| **BG-07** | Nieuwe vaste instructies vervallen stil als er al een `AGENTS.md` staat | De gebruiker denkt dat zijn instructies gelden | In de code gevonden (OV-05) |
| **BG-08** | Weghalen ruimt de routines niet op, en voor zover gevonden ook de Bonzai Key van het project niet | Een routine blijft mislukken. Maakt de gebruiker het project opnieuw, dan geldt de oude key weer | In de code gevonden (OV-04) |
| **BG-09** | Een bestand uit "Upload" komt in de verborgen map `.opencode/openwork/inbox/` van het project, en "Files" toont geen verborgen mappen | De melding zegt dat het gelukt is, maar het bestand staat niet in de lijst en niet bij "Recent files". Afgeleid uit de code | Fout in de code (OV-02) |
| **BG-10** | De app rekent met hooguit 100 sessies en 20.000 bestanden, zonder dat te zeggen | Een groot project telt te weinig sessies | Bekend; reden voor 100 niet vastgelegd |
| **BG-11** | Een mislukte sessie wordt alleen onthouden op het apparaat waar ze mislukte | Elders toont het project geen status, alsof er niets mislukte | Bekend |
| **BG-12** | De geschiedenis van My agent bewaart alleen notities in Markdown | Een presentatie of rekenblad in een projectmap is niet terug te halen | Bekend (G25) |
| **BG-13** | Is een projectmap op schijf anders gespeld dan de app haar kent, op een schijf die hoofdletters niet onderscheidt | De eigen geschiedenis van het project lijkt leeg | Bekend (G91) |
| **BG-14** | Een gearchiveerd project blijft teamkennis **[VLAG UIT]** ophalen | Netwerkverkeer voor een project dat de gebruiker wegzette | Te beslissen (G38, OV-07) |
| **BG-15** | Hernoemen heeft geen grens aan de lengte en geen controle op dubbele namen | Twee projecten kunnen hetzelfde heten | In de code gevonden |
| **BG-16** | Wordt bij één key per project de key geweigerd, dan bestaat het project al. Wijzigt de gebruiker daarna naam, klant of instructies en probeert hij opnieuw, dan worden die wijzigingen niet bewaard | Het project houdt de eerste naam. Afgeleid | Fout in de code |
| **BG-17** | Het adresveld bij "Add link" laat waarschijnlijk de browser zelf controleren als de gebruiker Enter gebruikt | `example.com` met Enter wordt dan door de browser tegengehouden, terwijl de knop wel werkt. Afgeleid | **[NIET GEMETEN]** |
| **BG-18** | Archiveren vanuit de instellingen heeft geen "Undo", vanaf "Projects" wel | De gebruiker moet zelf "Restore" kiezen | In de code gevonden |
| **BG-19** | De zijbalk toont vastgemaakte projecten met een mapje, niet met hun eigen icoon | Uiterlijk helpt daar niet bij het herkennen | Zo gebouwd; reden niet vastgelegd |
| **BG-20** | De kleur- en icoonkiezer bestaat twee keer. In de instellingen noemt een schermlezer het icoon met zijn technische naam, zoals `file-text` | Minder toegankelijk dan bij de eerste start | Fout in de code |
| **BG-21** | Sommige zinnen zijn krom Engels ("<naam> remove from Bonzai?", "Your team’s team knowledge", "Add…" als bezig-tekst) of nog Nederlands ("Jij" in "Updates" bij een gewijzigde instelling) | Slordig voor de gebruiker | Neem ze bij herbouw niet over als eis; de regels staan in [ontwerpsysteem-en-teksten](../ontwerpsysteem-en-teksten/spec.md) |
| **BG-22** | "Updates" is geen volledige geschiedenis: alleen de geladen sessies, de laatste run per routine en de laatste 50 wijzigingen van instellingen | Oudere dingen ontbreken zonder melding | Bekend |
| **BG-23** | Een eigen project met precies de naam "OpenWork Chat" valt weg, omdat het op de workspace lijkt die OpenWork zelf maakt (FR-006) | De map en de workspace worden gemaakt, maar het venster meldt dat het project niet bestaat en het komt niet in de lijst. Een tweede poging zegt dat de naam al bestaat. Afgeleid, **[NIET GEMETEN]** | In de code gevonden |
| **BG-24** | Na "Delete" van een link staat "Link removed" met "Undo" in de foutmelding bovenaan, niet in een toast. Mislukt het terugzetten, dan staat die fout juist in een toast | Een gelukte handeling leest als een fout en komt in het foutenlogboek; een echte fout verdwijnt vanzelf | Vermoedelijk een vergissing; zie BG-01 en OV-04 van [ontwerpsysteem-en-teksten](../ontwerpsysteem-en-teksten/spec.md) |
| **BG-25** | De export weigert bij alles wat op een geheim lijkt (FR-142). Daar valt ook een webadres in de engine-instellingen onder, in een tekst van meer dan 32 tekens, zoals het adres van een connectie | De gebruiker krijgt geen bestand en leest niet waarom of wat hij eraan kan doen. Afgeleid, **[NIET GEMETEN]** | In de code gevonden |

## 13. Waar de bronnen elkaar tegenspreken, en wat deze specificatie aanhoudt

| | Wat de bronnen zeggen | Deze specificatie houdt aan |
|---|---|---|
| K1 | `frontend-contract.md` §5.3: de gebruiker kan een map kiezen, er is een instelbare standaardmap, en de app schrijft `AGENTS.md`. §8 noemt P1 en P2 nog open | De code en het besluit: geen mapkeuze, geen instelling, de server schrijft `AGENTS.md`. P1 en P2 zijn beslist |
| K2 | `frontend-contract.md` §7.1: projectgegevens staan in een bestand van de server en kennen geen klant of links | De code: ze staan op het apparaat, met klant en links |
| K3 | Het besluit [`project-staat-in-het-persoonlijke-brein`](../../kennisbank/knowledge/besluiten/breinen/project-staat-in-het-persoonlijke-brein.md) en [`project`](../../kennisbank/knowledge/begrippen/project.md): elk project heeft een `AGENTS.md` | De code: alleen als de gebruiker vaste instructies invulde |
| K4 | [`een-brein-een-eigen-project`](../../kennisbank/knowledge/besluiten/breinen/een-brein-een-eigen-project.md): een teambrein is een eigen project | Vervangen door V0: teamkennis is een laag naast het project |
| K5 | [`projectmodel`](../../kennisbank/knowledge/architectuur/projectmodel.md) noemt als grens dat een gebruiker de map `10 Projects` kan uitsluiten (G26) | Uitsluiten bestaat niet meer ([`uitgesloten-mappen-weggehaald`](../../kennisbank/knowledge/besluiten/breinen/uitgesloten-mappen-weggehaald.md)) |
| K6 | [`live-doet-niet-alsof`](../../kennisbank/knowledge/besluiten/platform/live-doet-niet-alsof.md): in de demo werkt alles, ook opnames, leden en delen in een project | De code: die drie staan ook in de demo op slot (A69) |
| K7 | [`ontbrekende-server-routes.md`](../../ontbrekende-server-routes.md): "Updates" toont gewijzigde bestanden, en de demo heeft leden en delen | De code: geen gewijzigde eigen bestanden (P43), en op slot in de demo |
| K8 | `ui-v2.md`: titels van 40 pixels, een zandkleurige band met "Nieuw project" op de projectpagina, de herkomst onder "Meer opties", een modelkeuze in het venster | De code en [`kop-van-elke-pagina`](../../kennisbank/knowledge/besluiten/functies/kop-van-elke-pagina.md): 30 pixels, geen band, geen knop daar, de herkomst in het zicht, geen modelkeuze |
| K9 | Het besluit [`wie-het-project-ziet-en-teamkennis`](../../kennisbank/knowledge/besluiten/breinen/wie-het-project-ziet-en-teamkennis.md): beide staan in de kop van het project, met Nederlandse namen | De code: als pillen onder de composer, met Engelse namen (V3-2) |
| K10 | De kennisbank en de README van `packages/bonzaiwork-brains` noemen Nederlandse tabbladen ("Gesprekken", "Leden") en soms een tabblad "Brein" | De code: "Sessions", "Members"; er is geen tabblad voor het brein, wel een instellingengroep |
| K11 | Het sjabloon voor My agent en zijn werkwijze voor een nieuw project noemen vaste submappen onder `Resources/` | De app maakt ze niet. De AI kan ze maken als hij die werkwijze volgt |

## 14. Open vragen

- **OV-01** **[OPEN]** Moeten projectgegevens naar de server, zodat archief, klant, links en uiterlijk meegaan en niet
  verdwijnen? Het contract beschrijft de routes, zonder klant en links. Bij een herbouw is dit de eerste keuze.
- **OV-02** **[OPEN]** Waar hoort een bestand uit "Upload" te komen? Nu staat het in een verborgen map en ziet de
  gebruiker het niet terug (BG-09).
- **OV-03** **[OPEN]** Bij alleen-lezen kan de gebruiker nog vastmaken, archiveren, terugzetten en de beschrijving
  wijzigen. Is dat de bedoeling, omdat het alleen op het apparaat staat? De reden is niet vastgelegd.
- **OV-04** **[OPEN]** Moet weghalen ook de routines en de Bonzai Key van het project opruimen (BG-08)?
- **OV-05** **[OPEN]** Moet de app zeggen dat er al een map met die naam stond en dat die nu het project is? En dat nieuwe
  instructies niet zijn overgenomen (P11, BG-07)?
- **OV-06** **[OPEN]** Moet de beschrijving uit de app in de hubnotitie komen? Nu blijft de samenvatting daar leeg, ook
  bij het maken, omdat het venster geen beschrijving vraagt.
- **OV-07** **[OPEN]** Moet archiveren het bijwerken van teamkennis en de routines stilzetten (G38)?
- **OV-08** **[OPEN]** De lege stand van "Links" belooft dat ook de agent ze terugvindt ("so you and your agent can find
  them again"). In de code is niets gevonden dat links aan de AI geeft. Moet de belofte waar worden of weg?
- **OV-09** Herkent de engine een commando dat als gewone tekst in de composer is gezet (`/<naam> `, FR-098)? Dit is niet
  nagegaan. Zo niet, dan doen die pillen niet wat ze lijken te doen. Hoort ook bij [chat](../chat/spec.md).
- **OV-10** **[OPEN]** Moet een link als `localhost:3000` zonder `http://` toegestaan zijn? Nu leest de app het deel vóór
  de dubbele punt als schema en weigert ze. Waarschijnlijk is dat niet bedoeld; geen test legt het vast.
- **OV-11** **[OPEN]** Moet de app merken dat een projectmap buiten de app hernoemd of verplaatst is (BG-06)?

## Bijlage A. Herkomst: besluiten per eis

| Besluit | Id | Eisen |
|---|---|---|
| [`delen-op-verzoek`](../../kennisbank/knowledge/besluiten/breinen/delen-op-verzoek.md) | V0, en §3a van [het plan](../../to-do/delen-op-verzoek.md) | FR-001, FR-014, FR-043, FR-082 |
| [`project-staat-in-het-persoonlijke-brein`](../../kennisbank/knowledge/besluiten/breinen/project-staat-in-het-persoonlijke-brein.md) | frontend-contract P1 en P2 | FR-001, FR-007 |
| [`project-is-workspace`](../../kennisbank/knowledge/besluiten/platform/project-is-workspace.md) | – | FR-001 tot en met FR-003 |
| [`wie-het-project-ziet-en-teamkennis`](../../kennisbank/knowledge/besluiten/breinen/wie-het-project-ziet-en-teamkennis.md) | P46, C3 | FR-031, FR-032, FR-097, FR-116, FR-117, FR-120 |
| [`updates-toont-wat-gedeeld-is`](../../kennisbank/knowledge/besluiten/breinen/updates-toont-wat-gedeeld-is.md) | P43 | FR-110, FR-112, FR-113 |
| [`kop-van-elke-pagina`](../../kennisbank/knowledge/besluiten/functies/kop-van-elke-pagina.md) | – | FR-086, FR-088 |
| [`live-doet-niet-alsof`](../../kennisbank/knowledge/besluiten/platform/live-doet-niet-alsof.md) | V2-6 | FR-070, FR-116, FR-117, FR-119, FR-125, FR-131, FR-134 |
| [`eerste-release-persoonlijk`](../../kennisbank/knowledge/besluiten/platform/eerste-release-persoonlijk.md) | – | FR-030 tot en met FR-032, FR-043, FR-079, FR-084, FR-102, FR-116 tot en met FR-120 |
| [`een-agent`](../../kennisbank/knowledge/besluiten/functies/een-agent.md) | V3-5 | FR-004, FR-088 |
| [`app-in-het-engels`](../../kennisbank/knowledge/besluiten/functies/app-in-het-engels.md) | V3-2 | FR-004 en alle teksten |
| [`modellen-auto`](../../kennisbank/knowledge/besluiten/functies/modellen-auto.md) | V3-8 | FR-041 |
| [`sessies-prive`](../../kennisbank/knowledge/besluiten/functies/sessies-prive.md) | V3-7 | FR-116 |
| [`fouten-op-hun-plek`](../../kennisbank/knowledge/besluiten/functies/fouten-op-hun-plek.md) | – | FR-038 |
| [`key-per-gebruiker-of-project`](../../kennisbank/knowledge/besluiten/platform/key-per-gebruiker-of-project.md) | – | FR-033, FR-039 |
| [Afwijkingen van delen op verzoek](../../to-do/delen-op-verzoek-afwijkingen.md) | P7, P10, P11, P48, G25, G28, G31, G38, G40, G41, G91 | FR-003, FR-006, FR-015, FR-016, FR-030, FR-043, FR-072, FR-076, FR-088, FR-109; BG-03, BG-05, BG-12 tot en met BG-14 |
| [Werklijst van fase 7](../../to-do/delen-op-verzoek-fase7/werklijst.md) | A1, A3 tot en met A7, A10, A13, A15, A17 tot en met A20, A69, A70, B2 | FR-006, FR-028, FR-030, FR-032, FR-036, FR-043 tot en met FR-045, FR-084, FR-100, FR-104, FR-106, FR-107, FR-109, FR-117, FR-134 |
| [Werkbesluiten van fase 7](../../to-do/delen-op-verzoek-fase7/besluiten.md) | C3, C5 | FR-084, FR-088, FR-120 |
| [`ui-ux-overhaul.md`](../../ui-ux-overhaul.md) §14 | B1 | FR-058 |
| `DESIGN.md` | P2, P5, P7, P8, P11, T4 | FR-028, FR-075, FR-092, FR-095, FR-124; NFR-12 |
| Alleen de code | `code` | De eisen met `code` erachter. Voor een aantal waarden is geen reden vastgelegd: 80 tekens, meer dan acht projecten, 40 rijen, 100 sessies, 90% van het budget |

**Vervangen besluiten**

- [`een-brein-een-eigen-project`](../../kennisbank/knowledge/besluiten/breinen/een-brein-een-eigen-project.md) (B6):
  vervangen door V0.
- [`een-begrip-agent`](../../kennisbank/knowledge/besluiten/functies/een-begrip-agent.md): vervangen door
  [`een-agent`](../../kennisbank/knowledge/besluiten/functies/een-agent.md). Dat My agent twee pagina's houdt (C5, P48),
  geldt nog.
- [`uitgesloten-mappen-een-vaste-privemap`](../../kennisbank/knowledge/besluiten/breinen/uitgesloten-mappen-een-vaste-privemap.md):
  vervangen door
  [`uitgesloten-mappen-weggehaald`](../../kennisbank/knowledge/besluiten/breinen/uitgesloten-mappen-weggehaald.md).
