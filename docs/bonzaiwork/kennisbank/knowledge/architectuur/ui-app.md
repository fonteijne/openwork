---
type: System
title: "De BonzaiWork-app"
description: "React-app in apps/bonzaiwork, sinds v3 naar het ontwerpsysteem: vensterbalk met sessies, zijbalk, op elke pagina de balk van 52px; één Backend-interface met live en demo, en capabilities die ontbrekende server-routes op slot zetten."
tags: [ui, frontend, react, ui-v2, ui-v3]
resource: ../../../../../apps/bonzaiwork
sources:
  - id: app
    resource: ../references/app-readme.md
    title: README van de BonzaiWork-app
  - id: uiv2
    resource: ../references/ui-v2.md
    title: "De nieuwe UI (v2)"
  - id: uiv3
    resource: ../references/ui-v3.md
    title: "Bonzai: het ontwerpsysteem (v3)"
  - id: routes
    resource: ../references/ontbrekende-server-routes.md
    title: "Ontbrekende server-routes"
  - id: readme
    resource: ../references/readme.md
    title: BonzaiWork README
  - id: delen
    resource: ../../../to-do/delen-op-verzoek.md
    title: "Delen op verzoek: van altijd synchroniseren naar /delen"
  - id: afwijkingen
    resource: ../../../to-do/delen-op-verzoek-afwijkingen.md
    title: "Delen op verzoek: afwijkingen tijdens de bouw"
  - id: mobiel
    resource: ../references/mobiele-app-plan.md
    title: "Mobiele app (iPhone): implementatieplan"
  - id: code
    resource: ../../../../../apps/bonzaiwork/src/features/chat/chat-view.tsx
    title: "De chat in de app"
  - id: fase6
    resource: ../../../to-do/delen-op-verzoek-fase6/contract.md
    title: "Fase 6: besluiten van de regie (het contract)"
  - id: tasks
    resource: ../../../../../apps/bonzaiwork/src/features/tasks/tick.ts
    title: "De vijf seconden in de app"
  - id: fase7
    resource: ../../../to-do/delen-op-verzoek-fase7/besluiten.md
    title: "Fase 7: besluiten van de regie"
  - id: problems
    resource: ../../../../../apps/bonzaiwork/src/copy/problems.ts
    title: "copy/problems.ts"
  - id: contract
    resource: ../references/frontend-contract.md
    title: "Frontend-contract"
  - id: release
    resource: ../../../specs/teamkennis/release-switch.md
    title: "Teamkennis in de eerste release"
  - id: connecties
    resource: ../../../specs/personal-connections/spec.md
    title: "Personal connections: specification"
  - id: rootplan
    resource: ../../../specs/project-chat-root/plan.md
    title: "Projectchats starten in de root van My agent: plan"
generated: {by: claude-sonnet-5-5, at: 2026-12-18T21:30:35.590Z}
status: draft
---
# De BonzaiWork-app

De werkapp: gesprekken met de agent, projecten, opnames, taken, routines en breinen. De opzet is die van UI v2, een
volledige vervanging van de opzet met "Vandaag". De app opent op **Voor jou**: wat op je wacht, wat loopt, wat gebeurde
terwijl je weg was, en je dag.[^app][^uiv2] Sinds v3 volgt de app het ontwerpsysteem en heet ze Bonzai: Engels, met de
tokens, de onderdelen en het donkere thema uit de export ([`ui-v3.md`](../references/ui-v3.md)).[^uiv3] De namen
tussen aanhalingstekens hieronder zijn deels nog die van v2; de Engelse woorden staan in `ui-v3.md` ("Woorden") en
in `copy/`.

## Het venster

- **Vensterbalk** bovenin: de knop voor de zijbalk (in een smal venster), de open **sessies** als tabbladen met "+", en
  de Bonzai Gateway-pil (op Windows en Linux links, waar macOS zijn knoppen heeft). Tabbladen blijven op dit apparaat
  bewaard (`bonzaiwork.tabs.v1`); het × archiveert niets.[^uiv2][^uiv3]
- **Elke pagina** begint met de balk van 52px (waar je bent, de acties) en een titel van 30px, ook een project
  ([Elke pagina heeft de balk van 52px](../besluiten/functies/kop-van-elke-pagina.md)).[^uiv3]
- **Zijbalk**: zoeken (⌘K), "Nieuw gesprek" (⌘N), dan Voor jou, Taken, Projecten en Opnames,
  daaronder Vastgemaakt en Recente gesprekken, onderaan Instellingen en het gebruikersmenu.
  Onder 1024px een uitschuifpaneel.[^uiv2]
- **Inhoudskaart**: de pagina in een witte kaart naast de steenkleurige shell.[^uiv2]

Code: `src/features/shell/` (tabbalk, zijbalk, `tabs-model.ts`, `tabs-store.ts`).[^uiv2]

## Routes

Hash-routes in `src/lib/router.ts`; de adressen zijn niet hernoemd met de woorden (alle gesprekken staan op `#/sessies`), behalve de opnames, die onder `#/opnames` staan en niet ook onder het oude adres; oude adressen (`#/vandaag`, oude instellingen-secties, `#/p/:id/routines`)
komen op de nieuwe plek uit.[^uiv2]

| Route | Scherm |
|---|---|
| `#/`, `#/taken`, `#/sessies`, `#/nieuw[/:project]` | Voor jou, Taken, alle gesprekken, Nieuw gesprek |
| `#/opnames[/:id]`, `#/projecten` | Opnames, Projecten |
| `#/p/:id` en `#/p/:id/{opnames,bestanden,updates,leden,links,instellingen}` | een project en zijn tabbladen |
| `#/p/:id/c/:gesprek` | een gesprek |
| `#/instellingen[/:groep]`, `#/brein`, `#/routines`, `#/welkom` | instellingen, Jouw agent, Routines, eerste start |

## Eerste start

Het eerste scherm (`src/features/onboarding/`) vraagt naam, starter en de Bonzai Key (de key). Bij "Begin" maakt de app eerst het
persoonlijke brein ("Mijn agent") en dan het eerste project. De app vraagt de server telkens wat er al is, dus
een tweede poging na een fout gaat verder waar de eerste stopte. De poort naar de rest van de app gaat pas open
als er een persoonlijk brein is en een project naast Mijn agent.[^delen]

- Hangt de Bonzai Key aan een project, dan koppelt de eerste start dezelfde key aan Mijn agent en aan het eerste project.
- Een verse server kent nog geen standaardmap. De app vraagt dan de thuismap aan de desktop-app en gebruikt
  `<thuismap>/BonzaiWork/…`. Zonder desktop-app en zonder project kent de server geen map, en het scherm zegt dat.
- "Maak je agent" en "Loskoppelen" van het persoonlijke brein bestaan niet meer, en het persoonlijke project is
  in de app niet weg te halen, te archiveren of met het team te delen. Een bestaande map als
  persoonlijk brein kiezen kan niet. In de eerste desktopbuild blijft ook de geschiedenis van My agent op dit apparaat.

## Nieuw project en teamkennis

In de eerste release staat teamkennis uit: New project maakt een lokaal project, de deelacties en teamgegevens
blijven weg en My agent houdt zijn eigen geschiedenis. De app leest de twee aparte servercapabilities voor
teamkennis en externe persoonlijke opslag. Zonder een geldig antwoord staat geen van beide aan. Zie
[Teamkennis in de eerste release](../../../specs/teamkennis/release-switch.md).[^release]

[^release]: Teamkennis in de eerste release, "Wat blijft werken" en "De schakelaar proberen".

Met teamkennis aan vraagt "Nieuw project" een titel en kent het twee bronnen, "Leeg project" en "Van je team", die zichtbaar boven de link staan.
Er is geen rij meer om een map te kiezen: de server maakt de werkmap in Mijn agent, onder `10 Projects`
([Het projectmodel](projectmodel.md)). Bij "Van je team" maakt de app eerst het project en haalt dan de teamkennis op.
Tijdens het ophalen blijven titel, velden en link staan. Mislukt het, dan staat het project er en verandert het venster:
het heet "Teamkennis ophalen voor <project>", zegt dat het project klaarstaat zonder teamkennis, en de knoppen zijn
"Opnieuw ophalen" en "Sluiten". Een lege plek wordt ingericht in plaats van opgehaald.[^afwijkingen][^fase7] Op het tabblad
Teamkennis van een project (in de route nog `brein`) staat de sectie met toevoegen en
weghalen (het project blijft). Wat de teamkennis van een project is, zegt zijn kop met twee pillen: wie het project ziet
(Alleen jij of Met je team, op slot) en de teamkennis zelf, elk met een eigen naam en één regel uitleg ([Wie een project ziet
en de teamkennis zijn twee dingen](../besluiten/breinen/wie-het-project-ziet-en-teamkennis.md)). Wat de teamkennis niet
helemaal in het project laat komen, staat bij de teamkennis: een eigen map `_gedeeld` die in de weg staat, onleesbare
instellingen van het project, en hoeveel werkwijzen van het team niet meedoen, met de namen achter "Technische
details" (`link` in de lijst van breinen).[^contract] Er is geen vraag om vertrouwen of kaart "Toestaan" meer: uit de gedeelde laag laadt
alleen tekst ([Uit de gedeelde laag laadt alleen tekst](../besluiten/breinen/alleen-tekst-uit-de-gedeelde-laag.md)).
Het tabblad Bestanden van een project toont de bestanden van het team als aparte groep "Van je team", uit de route
`GET /bonzaiwork/brains/:workspaceId/files`; het laat de bestanden weg die BonzaiWork en de AI voor zichzelf houden en toont
geen mapnaam.[^afwijkingen] "Als brein synchroniseren", "Deel als nieuw brein" en de modi per brein zijn
weg.[^delen]

## Project en sessie

- Een **project** heeft de tabbladen Gesprekken (de projecthome: composer met suggesties, recente bestanden en
  gesprekken), Opnames, Bestanden, Updates (wat het team deelde, gesprekken en routines), Leden, Links en Instellingen (Project, Agent,
  Toegang, Teamkennis, Technisch).[^uiv2][^fase7]
- **Verbindingen** (Access → Connections): **Sign in again** start de aanmelding bij de OpenCode v2-engine van het
  project. De desktopshell opent de link in de standaardbrowser. De engine verwerkt de aanmelding; de app wacht op
  de uitkomst en leest daarna de verbindingsstatus opnieuw.[^contract] Staat de schakelaar `bonzaiworkPersonalConnections` aan
  (standaard uit), dan staat daaronder de groep *From My agent* met een schakelaar per persoonlijke connectie, in het project
  My agent op slot, en heeft My agent zelf een sectie *Connections* waar ze beheerd worden
  ([Persoonlijke connecties](persoonlijke-connecties.md)).[^connecties]
- Een **sessie** (v3) heeft een balk van 52px met het kruimelpad (de naam hernoem je met een klik), de pil Only you en
  een menu ···. Elke vraag blijft bovenaan staan terwijl je het antwoord leest; de stappen staan ingeklapt onder
  Worked, met de bronnen als chips; een takenlijst, een wijziging (met View en Undo) en een subagent staan als kaart in
  het antwoord; een toestemming of vraag van de agent staat als kaart aan het eind. De composer heeft de modelkeuze
  (Auto met de Bonzai-modellen, of een ander model), een wachtrij voor berichten tijdens een run en de app-chips. Het
  zijpaneel naast het antwoord heeft tabbladen: documenten in Markdown en webpagina's in het tabblad Browser. Een
  beslissing blijft als regel onder haar beurt, met Review again of Update
  ([Wat het ontwerp vraagt en de engine niet kan](../besluiten/functies/sessie-acties-op-de-engine.md)).
  Code: `src/features/chat/`.[^uiv3]
- **Waar een sessie draait** (voorstel, achter de vlag `bonzaiworkRootChats`): de server kan een sessie van een project in de
  root van Mijn agent laten draaien en meldt dat naast de projectmap (`openworkHomeDirectory`). De app leest het (`runsIn` in
  `engine.ts`) en noemt in de bijlagenotitie dan het pad vanaf die map (`attachmentToolPath`); een link in de chat die met het
  pad van het project in Mijn agent begint, opent hetzelfde bestand in het project (`projectRelativePath`). Voor elke andere sessie
  verandert er niets.[^rootplan]
- **Mijn agent heeft twee pagina's met één naam** (voorkeuren, werkwijzen en geschiedenis; en gesprekken en bestanden), die
  naar elkaar wijzen en zonder onderdelen die alleen bij een project horen ([Eén begrip Agent](../besluiten/functies/een-begrip-agent.md)).

## De zin kiest de app per code

De server geeft bij elke toestand van een brein een code (`errorCode` met `errorData`, `notices`, en `link` in de lijst
van breinen; zie [Server-hooks](server-hooks.md#codes-in-plaats-van-zinnen)). De app kiest per code een hele zin uit
haar tekstbestanden (`copy/problems.ts` en `copy/server.ts`), met de gegevens op hun plek; een tabel zonder die code,
of een code die de app niet kent, geeft de algemene zin (`pick` in `copy/problems.ts`). De zin van de server staat alleen
nog achter "Technische details". Iets dat niet mag door een slot of een beheerder (geen toegang, een vergrendelde sleutel)
staat in neutrale inkt met een slot en zegt wie het oplost, niet in rood: rood is voor een fout.[^problems][^fase7]

Een fout van een backend werkt zo ook: live en demo geven alleen de code, de status en voor het logboek wat ze weten, en
één tabel kiest de zin (`backend/errors.ts`, met `serverError` en `sentenceFor`). Een fout staat niet in een toast maar
op haar plek, of zonder eigen plek bovenaan de werkplek met de oplossing ernaast
([Een toast bevestigt alleen](../besluiten/functies/fouten-op-hun-plek.md)).[^uiv3]

Alle teksten die een gebruiker ziet staan in `copy.ts` en `copy/`, als hele zinnen, in dezelfde woorden
([Eén woord per zaak in de app](../besluiten/functies/woorden-in-de-app.md)). De demo kent dezelfde codes en heeft
geen namen van personen of organisaties ([De demo en de tests noemen geen personen of organisaties](../besluiten/platform/demo-zonder-namen-van-personen.md)).

## Delen in de chat

Een deelvoorstel van `/delen` ([Delen met het team](delen.md)) verschijnt als **deelkaart in de chat zelf**, na de
beurten, niet in het vak onder de chat. Een lange notitie lees je door de pagina te scrollen; de kaart heeft geen vak
met een eigen scrollbalk. Code: `src/features/brain/` (`share-card.tsx`, `share-model.ts`, `share-declined.ts`, en
`ChatShareCard` in `cards.tsx`).[^afwijkingen]

- **De kaart komt met de zin van de AI.** De app haalt de voorstellen elke 5 seconden op, en meteen zodra in de chat
  een aanroep van `brein_delen` klaar is (`sharesOffered` in `src/features/chat/session-model.ts`, in `chat-view.tsx`).
  Zo staat de kaart er als de AI zegt dat hij klaarstaat, en zet de gewone plaatsing zijn kop in beeld; de gebruiker
  leest niet dat de kaart klaarstaat zonder hem te vinden.[^code]
- **Wat erop staat:** per notitie één regel in gewone woorden die zegt wat het is en waar het bij het team komt (een nieuwe
  notitie, een wijziging, wat erbij komt; de aanvulling op de inhoudsopgave en de takenlijst van het team heten zo), het pad
  klein eronder, en de tekst letter voor letter in een vaste letter als enige blok ([Op de deelkaart houdt de letterlijke
  tekst het enige blok](../besluiten/breinen/kaart-een-regel-boven-elke-notitie.md)). De kaart zegt vooraf dat de
  naam en het adres ook later in de geschiedenis van het team staan en dat terughalen niet kan, met wat wel kan
  ([Wat gedeeld is, haal je niet terug](../besluiten/breinen/gedeeld-haal-je-niet-terug.md)). Een gewijzigde notitie toont het verschil met de
  versie van het team, met een knop voor de hele notitie. Een notitie die op de kaart meer dan 15 regels inneemt, is ingeklapt, nooit
  afgekapt. Ontbreken naam of e-mailadres, dan vraagt de kaart ze, zonder ze uit git op de computer te halen; het adres keurt de app met dezelfde regel als de server ([De naam en het e-mailadres](../besluiten/breinen/naam-en-email-op-de-kaart.md)).
- **"Delen" pas als niets meer ingeklapt is.** Zolang er een notitie ingeklapt is, staat "Delen" uit en toont de kaart
  "Bekijk eerst alle notities: nog N ingeklapt", een knop die naar de eerste ingeklapte notitie gaat. "Niet delen"
  werkt altijd ([Delen pas als alles gezien is](../besluiten/breinen/delen-pas-na-alles-gezien.md)).
- **Geen sneltoetsen.** De kaart heeft geen eigen toetsen en neemt zelf geen focus. Akkoord kan alleen met de knop
  "Delen" onderaan de kaart, na alle notities; Tab brengt hem in beeld
  ([De deelkaart staat in de chat zelf](../besluiten/breinen/deelkaart-in-de-chat.md)).
- **Een kaart die verandert of net verschijnt** wacht een seconde (zolang hij te zien is) voordat een klik telt.
  Verandert het voorstel, dan zegt de kaart dat en begint het uitklappen opnieuw. De klik stuurt de `version` mee
  die de kaart toonde.
- **De uitkomst staat als regel onder de beurt die het voorstel deed**, niet aan het eind van de chat: gedeeld (met
  de namen van de notities), wacht (met "Niet meer delen", en de zin zegt waarop: geen verbinding, of de teamkennis is er
  even niet), of waarom niets gedeeld is en waar de eigen versie staat. Was het voorstel goedgekeurd vóór een herstart en
  daarna niet verstuurd, dan staat er dat BonzaiWork werd herstart. Een conflict op een nieuwe notitie zegt dat het team
  er intussen een met die naam heeft. Er is geen knop om de agent te laten samenvoegen ([Geen knop](../besluiten/breinen/geen-knop-samenvoegen-na-conflict.md)). Een mislukte poging verdwijnt zodra er een nieuwer voorstel op de kaart staat.
- **"Niet gedeeld" onthoudt de app zelf.** De server gooit een afgewezen voorstel meteen weg; de app bewaart op dit
  apparaat (`localStorage`, per project en chat) dat dit voorstel is afgewezen, zodat de regel "Niet gedeeld: … Er is
  niets naar het team gegaan." ook na een herstart onder de beurt blijft, 24 uur lang. Kent de server het voorstel nog,
  dan geldt de server.
- **Voor jou** toont een open voorstel met "Bekijken en beslissen", en een conflict of fout die pas na het wachten
  kwam.

## Taken op twee lagen

Taken en Voor jou tonen de taken in twee groepen, "Eigen taken" en "Taken van het team" (`todo.layer`), en Taken heeft daaronder een groep "Zonder datum of later" voor de taken die "Komt eraan" niet noemt (`unlisted`: zonder datum, of meer dan 30 dagen vooruit); wat dat op de
server betekent staat in [Persoonlijke agent](persoonlijke-agent.md#taken-op-twee-lagen). Code:
`src/features/tasks/` en `src/features/today/`.[^fase6]

- **Een taak van het team afvinken of weer openzetten** toont de rij meteen in de nieuwe stand ("Afgevinkt · gaat zo naar
  het team"), met "Ongedaan maken". Pas na vijf seconden gaat de vraag naar de server; sluit de app binnen die tijd, dan
  is er niets gedeeld ([De vijf seconden lopen in de app](../besluiten/breinen/vijf-seconden-in-de-app.md)). De wachttijd
  staat in één opslag voor de hele app (`tick.ts`), niet per pagina. Eén functie, `useTick`, kiest voor elke plek
  die kan afvinken (Taken, Klaar vandaag, Start hier, de focusregel): een eigen taak meteen, een taak van het team of een
  taak waarvan de laag niet bekend is na vijf seconden. Een wachtend vinkje heeft één weergave
  (`team-tick-state.tsx`).[^tasks]
- **Een fout** zet de taak terug zoals hij stond, met een zin per foutcode (`team-errors.ts`, teksten in `copy/team.ts`).
  Is de taak bij het team veranderd of weg, dan haalt de app de lijst opnieuw op.[^tasks]
- **"Delen met het team"** staat alleen bij een open eigen taak van een project met teamkennis. Het opent een
  bevestiging met de hele regel zoals het team hem krijgt, letterlijk en in een vaste letter, met hoe het team de eigenaar
  ziet en dat terughalen naar de eigen lijst niet kan; alleen haar knop deelt, met
  de versie die ze toonde. Kan de regel zo niet gedeeld worden, dan zegt de bevestiging waarom en heeft ze geen knop om
  te delen ([Een eigen taak delen](../besluiten/breinen/eigen-taak-delen-met-voorvertoning.md)). Code:
  `share-todo.ts`, `share-todo-dialog.tsx`.
- **Een taak toevoegen** kan in Mijn agent of in elk project dat niet gearchiveerd is, altijd in de eigen lijst.

## Geschiedenis, Updates en de regel onder een beurt

- **Het tabblad Teamkennis van een project** toont de eigen geschiedenis en, met teamkennis, ook die van het team
  (`project-history.tsx`). Elke regel maakt de app zelf uit de soort van de wijziging (`kind`) en de naam van de notitie;
  een teruggedraaide beurt heet naar de beurt zelf, en een systeembestand als `AGENTS.md` staat niet als notitie in de
  lijst. In de eigen kan alleen "Zet deze notitie terug"; in die van het team ook, na een bevestiging
  ("… terugzetten voor het team?") die zegt dat het team de versie van vóór de wijziging krijgt. Een notitie die een
  wijziging nieuw maakte (`created`) kan niet terug naar vóór die wijziging: de knop staat dan op slot, met de reden. De app stuurt de
  bovenste regel van de lijst mee als wat de gebruiker zag ([Het projectmodel](projectmodel.md#geschiedenis-en-updates)).
  "Jij" komt uit `mine`, niet uit de naam.[^fase6]
- **Updates** toont van het brein alleen de geschiedenis van de gedeelde laag: "Jij deelde dit met het team" of
  "<naam> deelde dit met het team". "Terwijl je weg was" op Voor jou slaat over wat de gebruiker zelf deelde
  ([Updates toont wat gedeeld is](../besluiten/breinen/updates-toont-wat-gedeeld-is.md)).
- **De regel onder een beurt.** In een chat in een project staat onder een beurt alleen de uitkomst van een deelvoorstel
  ([Delen in de chat](#delen-in-de-chat)). De stille regel over bewaren (`BrainTurnLine`) staat alleen in een chat van
  Mijn agent met een eigen repository, zonder het woord "gedeeld": "Bezig met bewaren", "Bewaard in je eigen opslag",
  "Wordt bewaard zodra je weer online bent".[^fase6]

De demo doet hetzelfde en speelt dezelfde codes en dezelfde slotjes: eigen taken per project, taken van het team met de vijf seconden, een eigen taak delen, de twee
geschiedenissen en terugzetten met een bevestiging. Met `?taak=` (`veranderd`, `offline`, `geen-auteur`, `geweigerd`,
`geen-laag`) en `?terugzetten=` (`veranderd`, `offline`, `weghalen`) in het adres speelt ze de fouten na. Ze bewaart geen
oude versies van notities: terugzetten laat daar alleen een regel in de geschiedenis achter.[^afwijkingen]

## Twee backends, één interface

Alle schermen praten met `Backend` (`src/backend/types.ts`); `src/backend/select.ts` kiest er één.[^app]

| Backend | Wanneer | Wat |
|---|---|---|
| Live (`src/backend/live/`) | in de desktopshell, of in dev met `?server=…&token=…` | de lokale OpenWork-server, de v2-engine per project en de `/bonzaiwork/*`-routes |
| Demo (`src/backend/demo/`) | overal anders | draait in de browser met voorbeelddata, ook voor wat live nog op een route wacht (dicteren staat ook in de demo uit), in `localStorage` |

`Capabilities` zegt wat de backend kan. Live staan `recordings`, `members` en `sharing` uit en is `links`
`"device"` zolang `/bonzaiwork/projects` ontbreekt. Een functie zonder route staat zichtbaar op slot met de reden (DESIGN P4); de app doet nooit alsof. Ontbreekt
`/bonzaiwork/projects`, dan bewaart de app projectmetadata per apparaat.[^routes][^app] Welke functie op welke route
wacht: [`ontbrekende-server-routes.md`](../references/ontbrekende-server-routes.md).

## Los van de upstream-UI

De UI importeert niets uit `apps/app`; de server- en engineclient zijn eigen code. Upstream-wijzigingen
in hun UI raken deze app dus niet.[^app][^readme]

## Stack

Vite, React 19, TypeScript strict zonder `any` of `as`, Tailwind CSS v4, Base UI, TanStack Query,
zustand. Alle teksten in `copy.ts` en `copy/*.ts`, in het Nederlands; serverfouten worden Nederlandse zinnen per
`code` (`http.ts`). Vormgeving volgt `DESIGN.md`, behalve waar de schetsen bewust afwijken.[^app][^uiv2]

Er ligt een voorstel voor een iPhone-app die alleen deze UI draait, via Tailscale naar je Mac; nog niet gebouwd of
besloten.[^mobiel]

## Besluiten

- [Eén woord per zaak in de app](../besluiten/functies/woorden-in-de-app.md) (fase 7)
- [Op de deelkaart houdt de letterlijke tekst het enige blok](../besluiten/breinen/kaart-een-regel-boven-elke-notitie.md) (fase 7)
- [Wat gedeeld is, haal je niet terug](../besluiten/breinen/gedeeld-haal-je-niet-terug.md) (fase 7)
- [Wie een project ziet en de teamkennis zijn twee dingen](../besluiten/breinen/wie-het-project-ziet-en-teamkennis.md) (fase 7)
- [Geen knop "Laat de agent samenvoegen"](../besluiten/breinen/geen-knop-samenvoegen-na-conflict.md) (fase 7)
- [Een eigen UI zonder imports uit apps/app](../besluiten/platform/eigen-ui.md)
- [Project is een workspace](../besluiten/platform/project-is-workspace.md)
- [De nieuwe UI vervangt de oude volledig, zonder flag](../besluiten/platform/ui-v2-volledige-vervanging.md) (V2-1)
- [Een sessie is een gesprek met de AI, een gesprek is een opgenomen overleg](../besluiten/functies/sessie-en-gesprek.md) (V2-2, vervangen)
- [De zijbalk begint bij Voor jou](../besluiten/functies/zijbalk-voor-jou.md) (V2-3)
- [De tabbladen bovenin zijn sessies](../besluiten/functies/tabbladen-zijn-sessies.md) (V2-4)
- [De microfoon in de composer is dicteren](../besluiten/functies/microfoon-is-dicteren.md) (V2-5)
- [Demo werkt volledig, live doet nooit alsof](../besluiten/platform/live-doet-niet-alsof.md) (V2-6)
- [Eén begrip Agent](../besluiten/functies/een-begrip-agent.md)
- [De app opent op Vandaag](../besluiten/functies/vandaag-als-start.md) (vervangen)
- [Delen pas als alles op de kaart gezien is](../besluiten/breinen/delen-pas-na-alles-gezien.md)
- [De deelkaart staat in de chat zelf, zonder sneltoetsen](../besluiten/breinen/deelkaart-in-de-chat.md)
- [De vijf seconden bij een taak van het team lopen in de app](../besluiten/breinen/vijf-seconden-in-de-app.md)
- [Een eigen taak delen toont eerst de hele regel](../besluiten/breinen/eigen-taak-delen-met-voorvertoning.md)
- [Updates toont van het brein alleen wat het team heeft](../besluiten/breinen/updates-toont-wat-gedeeld-is.md)
- [Een nieuwe projectchat draait in de root van My agent](../besluiten/breinen/chat-draait-in-de-root-van-my-agent.md) (voorstel)

[^app]: App-README, inleiding, "Twee backends", "Wat de live backend doet" en "Stack".
[^uiv2]: UI v2, "Besluiten", "Opbouw van het venster", "Schermen", "Code" en "Bewust anders dan DESIGN.md".
[^routes]: Ontbrekende server-routes, spelregels, overzicht en "Dicteren".
[^readme]: README, "Merge-test" (laatste alinea) en "Afwijkingen" punt 2.
[^mobiel]: Mobiele-appplan, status en §0.
[^delen]: Plan delen op verzoek, §3a (eerste start), §9 (V1 en V9) en §9a (P).
[^afwijkingen]: Afwijkingen, P7 (fase 3), P19 en B21 (fase 4), P30 en P33 (fase 5), G92 (fase 6).
[^fase6]: Contract van fase 6, T1, H1, H3, U1, C1 en D1.
[^tasks]: `src/features/tasks/tick.ts` (`useTick`), `team-errors.ts` en `team-tick-state.tsx`.
[^fase7]: Fase 7, besluiten van de regie, C1 tot en met C5.
[^problems]: `apps/bonzaiwork/src/copy/problems.ts` en `copy/server.ts`; het contract, "Codes voor de zinnen van de app".
[^contract]: Frontend-contract §5.5 (opnieuw inloggen) en §7.5, `GET /bonzaiwork/brains` (`link`).
[^code]: `apps/bonzaiwork/src/features/chat/chat-view.tsx` en `session-model.ts` (`sharesOffered`); `src/backend/queries.ts` (`refetchInterval`).
[^uiv3]: `ui-v3.md`, de besluiten V3-1 tot V3-16 en "Keuzes tijdens de bouw".
[^connecties]: Specification van personal-connections, §2 (gewenst gedrag) en AC-1, AC-2, AC-9, AC-12 en AC-13.
[^rootplan]: Plan van projectchats in de root, §3.8.
