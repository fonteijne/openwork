---
type: System
title: "Server-hooks"
description: "Alle BonzaiWork-serverlogica draait als één hookbundel (OPENWORK_SERVER_HOOKS) in het OpenWork-serverproces; downstream-hooks.ts is de enige brug."
tags: [server, hooks]
resource: ../../../../../packages/bonzaiwork-server-hooks
sources:
  - id: readme
    resource: ../references/readme.md
    title: BonzaiWork README
  - id: patches
    resource: ../references/patches.md
    title: PATCHES.md
  - id: feedback
    resource: ../references/feedback.md
    title: Feedback sturen
  - id: breinen
    resource: ../references/project-breinen-plan.md
    title: "Project-breinen: implementatieplan"
  - id: metingen
    resource: ../../../to-do/delen-op-verzoek-metingen.md
    title: "Delen op verzoek: metingen voor het omgekeerde model"
  - id: afwijkingen
    resource: ../../../to-do/delen-op-verzoek-afwijkingen.md
    title: "Delen op verzoek: afwijkingen tijdens de bouw"
  - id: pakket
    resource: ../../../../../packages/bonzaiwork-brains/README.md
    title: "README van @bonzaiwork/brains"
  - id: fase7
    resource: ../../../to-do/delen-op-verzoek-fase7/besluiten.md
    title: "Fase 7: besluiten van de regie"
  - id: werklijst
    resource: ../../../to-do/delen-op-verzoek-fase7/werklijst.md
    title: "Fase 7: werklijst uit vijf rapporten en de opgespaarde punten"
  - id: contract
    resource: ../references/frontend-contract.md
    title: "Frontend-contract"
  - id: history
    resource: ../../../../../packages/bonzaiwork-brains/src/sync.ts
    title: "sync.ts, HistoryKind en BrainSync.history"
  - id: today7
    resource: ../../../../../packages/bonzaiwork-today/src/rank.ts
    title: "rank.ts, unlistedTodos"
  - id: policy
    resource: ../../../../../packages/bonzaiwork-policy/src/index.ts
    title: "@bonzaiwork/policy"
  - id: today
    resource: ../../../../../packages/bonzaiwork-today/src/hooks.ts
    title: "De routes van Vandaag"
  - id: release
    resource: ../../../specs/teamkennis/release-switch.md
    title: "Teamkennis in de eerste release"
  - id: connecties
    resource: ../../../specs/personal-connections/plan.md
    title: "Personal connections: plan"
  - id: rootspec
    resource: ../../../specs/project-chat-root/spec.md
    title: "Projectchats starten in de root van My agent: specificatie"
  - id: rootplan
    resource: ../../../specs/project-chat-root/plan.md
    title: "Projectchats starten in de root van My agent: plan"
generated: {by: claude-sonnet-5-5, at: 2026-12-19T15:06:59.930Z}
status: draft
---
# Server-hooks

De server laadt bij het starten het bestand uit `OPENWORK_SERVER_HOOKS`. De build bundelt
`packages/bonzaiwork-server-hooks` daarvoor als `server-hooks.js`; `createCombinedHooks` voegt de hooks
van litellm, breinen, routines, today en feedback samen.[^readme][^feedback]

## Wat een hook kan

`apps/server/src/downstream-hooks.ts` definieert wat de server aanbiedt, en verder niets:[^patches]

- **routes** onder `/bonzaiwork/*`, gestart nadat de server zijn poort heeft gebonden;
- een **provider-allowlist** die vóór het Den-beleid gaat, en **engine-policies** en
  -toestemmingsregels die in de engine-config komen;
- **host-methodes**: sessie-activiteit volgen, MCP-entries en de globale instructies en skills van de
  engine zetten, een chat starten of een vraag beantwoorden via de eigen `/opencode2`-proxy, engine-mappen
  herladen, en de database van de v2-geschiedenis kiezen (`engineHistoryDatabase`);
- **extra MCP-entries per projectmap** (`engineMcp({ workspaceId, directory })`): connecties die een hook een map geeft en
  die de registratie per map registreert zonder ze in een config te schrijven, met de host-methode `syncEngineMcp` om
  die registratie nu uit te voeren en af te wachten ([Persoonlijke connecties](persoonlijke-connecties.md)).[^connecties]
- **plaatsing en context van een chat** (voorstel, achter een vlag): `sessionPlacement` zegt waar een nieuwe chat van een
  workspace draait (alleen de map, zonder eigen regels), `sessionContext` geeft per beurt de tekst voor een eigen
  instructie-ingang. Geeft een workspace geen plaatsing, dan is alles zoals het was.[^rootplan]

Het breinenplan had als doel 0 nieuwe patches voor alle breinenfuncties; dat lukte met deze
host-methodes plus één regel in een bestaande hook.[^breinen]

## De eerste release

`createCombinedHooks` leest via `@openwork/features` of teamkennis en externe persoonlijke opslag aan staan.
De app leest de twee uitkomsten op `GET /bonzaiwork/brains/capabilities`. Als teamkennis uit staat, haalt de
server de beheerde contextlaag uit de werkmap zonder de kloon of registratie te wissen. De OpenCode-proxy
vraagt de downstream-hook of hij de werkmap veilig kan openen. Dat geldt ook voor een achtergrondtaak die
door de proxy loopt. Bij een mislukte ontkoppeling krijgt de werkmap `503 team_context_blocked`.
My agent gebruikt dan nog steeds lokale Git-geschiedenis; daarvoor is geen van de twee vlaggen nodig.[^release]
Een derde schakelaar, `bonzaiworkPersonalConnections`, bepaalt of de hook van de persoonlijke connecties iets registreert of
beantwoordt; hij staat standaard uit en laat opslag en aanmeldingen staan.[^connecties]

## Beurten per workspace

De eventstroom van de engine is niet per map. De host geeft daarom elke beurt (`session.execution.*`) één keer
door, aan de workspace van de thuismap van de sessie; een kindsessie telt bij zijn ouder, en een thuismap
zonder workspace geeft niets. Een beurt in een workspace is dus nooit activiteit van een andere, ook niet van
een workspace in wiens map ze ligt. Dat een brein een workspace in zijn map meetelt, regelt de
breinenlaag zelf ([Breinen](breinen.md)): een project telt als activiteit van het persoonlijke brein, en een
gedeelde laag heeft geen activiteit.[^metingen]

## Routes voor projecten

De breinenhook heeft drie routes voor het projectmodel ([Het projectmodel](projectmodel.md)):
`POST /bonzaiwork/brains/project-folder` maakt de werkmap van een project in het persoonlijke brein (de
workspace maakt de app daarna zelf), en `POST /bonzaiwork/brains/:workspaceId/shared` haalt de gedeelde laag op,
als job. Weghalen van de gedeelde laag haalt eerst de contextlaag weg en gooit dan de kloon weg. Beide vragen het
host-token. De derde, `GET /bonzaiwork/brains/:workspaceId/files`, geeft de bestanden van de gedeelde laag voor het
tabblad Bestanden van de app: wat het team vastlegde, zonder koppelingen te volgen.[^afwijkingen]

## Een server met een nieuwe sleutel

Twee routes van de breinenhook zetten de sleutel van een server vast, en beide vragen het host-token:
`POST /bonzaiwork/brains/trust-host` voor een server die nog niemand kent, en `POST /bonzaiwork/brains/:workspaceId/host-key`
voor een brein waarvan de status `host_changed` meldt. `trust-host` weigert een server waarvoor ssh al een sleutel kent
(`409 host_known`). De status geeft bij `host_changed` de vingerafdrukken die de server nu aanbiedt en die bekend waren
(`errorData.hostKeys`), en vraagt dat op de achtergrond na: een statusvraag wacht er niet op. Zie
[De gebruiker bevestigt een nieuwe sleutel van de server](../besluiten/breinen/sleutel-van-de-server-bevestigen.md).[^contract]

## Delen met het team

Voor `/delen` ([Delen met het team](delen.md)) heeft de breinenhook een hulpmiddel en twee routes.[^afwijkingen]

- **`brein_delen`** is een hulpmiddel van de MCP-server "breinen" (`/bonzaiwork/brains/mcp`, met een eigen token; de
  engine toont het als `breinen_brein_delen`). De AI geeft een `titel` en per notitie een `pad` en een `inhoud`; de
  server bevriest het voorstel (`sharing.ts`) of antwoordt met een zin per probleem. Een verzoek boven 2 MiB leest de
  server niet verder en beantwoordt hij met een JSON-RPC-fout met een zin voor de AI.
- **`GET /bonzaiwork/brains/shares`** (een gewoon clienttoken) geeft de deelvoorstellen van alle chats: open, bezig,
  wachtend, en wat de laatste 24 uur afliep. Per voorstel het project, de chat, de titel, de notities (pad, tekst,
  de tekst van het team, of het een aanvulling is), de `version`, de auteur, de toestand en de uitkomst. Na een
  afwijzing en 24 uur na de uitkomst zijn de notities leeg.
- **`POST /bonzaiwork/brains/proposals/:id`** (alleen het host-token) is dezelfde route als voor de voorstelkaarten
  van voorkeuren. Een id met `share_` ervoor is een deelvoorstel: de body is `{ decision: "accept" | "reject", version }`
  met de `version` die de kaart toonde. Het antwoord is `200 { share }`, ook bij een conflict, een fout of wachten;
  dat is een uitkomst. Is de gedeelde laag geregistreerd maar even niet actief, dan is de uitkomst wachten; alleen
  bij een laag die is losgekoppeld `layer_gone`. Fouten van de route: `400 invalid_decision` en `version_missing`, `404 proposal_not_found`
  (ook als een nieuw voorstel het verving), `409 share_changed`, `share_decided` en `author_missing`, en `403 read_only`.

**De chat en het project komen uit `_meta`.** Bij `tools/call` stuurt engine v2 in `params._meta["ai.opencode/sessionID"]`
mee welke sessie aanroept; dat staat buiten de argumenten, dus de AI kan het niet zetten. Ontbreekt het (engine v1),
dan weigert `brein_delen` ([Delen kan niet op engine v1](../besluiten/breinen/delen-niet-op-engine-v1.md)). De server
zoekt daarbij de chat die de gebruiker ziet (een deeltaak telt als zijn ouder) en de workspace: uit de beurten die hij
volgt, anders uit de lopende chats van elk project met een gedeelde laag. Het doel is de gedeelde laag van die
workspace; zonder gedeelde laag weigert het hulpmiddel.[^afwijkingen]

De voorstellen staan in het geheugen van de server, met `shares.json` in de map van de app als bewaring. De hele map
van de app is dicht voor de schrijfhulpmiddelen van de AI (`edit:<stateDir>` in de regels van de engine). Haalt de
gebruiker een gedeelde laag weg, dan wacht dat tot een lopende deelactie klaar is; een open voorstel zonder akkoord
vervalt en een voorstel waar de gebruiker op klikte (ook wachtend) mislukt met de eigen versie in de werkmap
([Wat de gebruiker goedkeurde](../besluiten/breinen/goedgekeurd-nooit-zonder-kopie.md)). Terwijl de route een laag
loskoppelt, start `reconcile` hem niet opnieuw, en de route wacht ook op een laag die `reconcile` al op de achtergrond
sluit: git kan dan nog in de kloon werken.[^afwijkingen][^pakket]

## Acties zonder kaart

Drie routes sturen iets naar de gedeelde laag zonder deelkaart, en één route geeft de geschiedenissen
([Delen met het team](delen.md#acties-zonder-kaart)). De routes die iets sturen vragen het host-token, net als het
akkoord op een deelvoorstel; een alleen-lezen-installatie krijgt `403 read_only`.[^today][^pakket]

| Route | Wat |
|---|---|
| `POST /bonzaiwork/today/todos/:todoId/done` | een taak afvinken of weer openzetten; bij een taak van het team als actie zonder kaart |
| `GET /bonzaiwork/today/todos/:todoId/share` (clienttoken) | de voorvertoning van een eigen taak die gedeeld wordt: `{line, version}` |
| `POST /bonzaiwork/today/todos/:todoId/share` | die taak delen, met `{version}` |
| `POST /bonzaiwork/brains/:workspaceId/shared/restore` | één notitie in de gedeelde laag terugzetten, met `{commit, path, seen}` |
| `GET /bonzaiwork/brains/:workspaceId/history?layer=own\|shared` (clienttoken) | de eigen of de gedeelde geschiedenis van een project, met `mine`, `kind` en `created` per regel ([hieronder](#de-geschiedenis-van-een-brein)) |

De taken en de breinen importeren elkaar niet. De breinenhook geeft de takenhook via `todayAccess` de projecten (elke
workspace direct in `10 Projects/` van het persoonlijke brein), het project van een chat (uit de engine) en `share`, de
ene ingang naar het team (`shareToTeam`). De types van een actie staan daarom in beide pakketten; de types van een actie, de soorten en de tabel van foutcodes
(`teamActionError`) staan één keer, in `@bonzaiwork/policy` (G95); de brein-routes en Vandaag (`shareFailure`) gebruiken
dezelfde tabel. De breinenhook geeft Vandaag ook `check` (`checkToTeam`): de regels van het delen op een regel, zonder
te versturen (G94).[^today][^pakket]

## De bestanden van de server

De breinenhook bewaart drie bestanden in de map van de app: `brains.json` (de breinen en lagen), `proposals.json` (de
voorstelkaarten van voorkeuren) en `shares.json` (de deelvoorstellen). Bij de start leest hij ze met `readKeptJson`
(`plain-fs.ts`):[^pakket]

- Een bestand dat er niet is, is een gewone lege start.
- Een bestand met kapotte inhoud gaat opzij als `<naam>.onleesbaar-<stempel>` en wordt nooit met een lege lijst
  overschreven. Lukt opzij zetten niet, of lukt het lezen zelf even niet, dan blijft het staan en schrijft de server
  het in die looptijd niet.
- Houdt `shares.json` een voorstel dat deze versie niet kan lezen, dan gaat het hele bestand eerst zo opzij en gaat de
  rest door.

Elke geslaagde schrijfactie zet dezelfde lijst ook in `brains.json.laatste-goede`. Is `brains.json` bij de start onleesbaar,
dan gaat hij opzij en gebruikt de server die laatste goede versie en schrijft hem meteen terug. Hij raadt nooit uit de
mappen welke breinen er waren ([De lijst van breinen komt terug uit de laatste goede versie](../besluiten/breinen/lijst-van-breinen-herstellen.md)).
`GET /bonzaiwork/brains` meldt wat de start vond in `storage`, per bestand een code (`restored`, `lost`, `kept_aside`,
`not_saved`); de app meldt het één keer.[^afwijkingen][^contract]

## De contextlaag en de regels van de engine

De breinenhook trekt de contextlaag van een project gelijk (`syncContextLayer`, [Het projectmodel](projectmodel.md#de-contextlaag)):
na het toevoegen van de gedeelde laag, vóór een beurt, periodiek, na herstellen en bij starten. De globale context
voor de engine (instructies, skills, commando's en de agent) geeft het persoonlijke brein niet een tweede keer mee
als de engine het zelf vindt, omdat het in de thuismap ligt.

`BASE_ENGINE_POLICIES` zet de regels die voor elke workspace gelden: de AI doet geen git en schrijft niet in `.git`,
schrijven in `_gedeeld` is dicht, elk configuratiebestand van de engine (`opencode.json*`) is dicht voor de AI, en
lezen, de lijst opvragen en zoeken in de gedeelde laag van een ander project via de koppeling is dicht. Zoeken vanuit
Mijn agent kan de engine niet afsluiten: de zoekhulpmiddelen toetsen de regel op het patroon, niet op het pad. De
regels zijn een vangrail: de shell gaat erlangs, en de bestandsroutes van upstream volgen een koppeling.[^afwijkingen]

Sinds fase 8 (G115) is ook een shell-commando dicht waarin `_gedeeld` of de map van de app voorkomt, zodat de AI niets uitvoert
wat van het team komt. Dat is een vangrail naast de regel in de instructies van elke chat, geen slot: hij vangt niet
`cd _gedeeld && …`, niet hoofdletters op een schijf zonder hoofdletterverschil (macOS, Windows) en niet een patroon dat de
shell zelf uitvouwt ([Uit de gedeelde laag laadt alleen tekst](../besluiten/breinen/alleen-tekst-uit-de-gedeelde-laag.md)).[^afwijkingen]

Elk brein, ook het persoonlijke, is voor het gewone lees- en schrijfhulpmiddel van de engine dicht op zijn absolute pad;
een chat leest zijn eigen werkmap met een kort pad en de rest van het persoonlijke brein met de `persoonlijk_brein_*`-hulpmiddelen.
Daarop staat één uitzondering: `HARNESS/` en `_system/` van het persoonlijke brein (de werkwijzen, het Registry, de Index
en de sjablonen) zijn leesbaar, als regel die na de weigering komt. De `AGENTS.md` van het persoonlijke brein stuurt een
chat in elk project daarheen, en een model leest die bestanden met het gewone hulpmiddel; dicht stopte de chat zonder
notitie. Schrijven daar en lezen van andere notities blijft dicht (G122, gemeten met de probe, C8).[^afwijkingen]
Een model met een GPT-naam krijgt van de engine alleen het schrijfhulpmiddel `patch`; een patch die ook één bestand
buiten de werkmap raakt, wordt helemaal geweigerd. De vaste regels voor de AI (`APP_RULES`) zeggen daarom dat hij buiten
de werkmap alleen met de `persoonlijk_brein_*`-hulpmiddelen schrijft, en die twee niet in één patch zet (G122).[^afwijkingen]
Een pad in die `AGENTS.md` (`HARNESS/vault/capture.md`) begint in de wortel van het persoonlijke brein. Een model las het in
een project met een kort pad, vond het niet in de werkmap en stopte (met de vlag `bonzaiworkRootChats` aan draait een nieuwe
chat in de wortel en leest hij zulke paden gewoon: [hieronder](#chats-in-de-root-van-my-agent-voorstel-niet-uitgebracht)). De instructies van elke chat noemen daarom de map van het
persoonlijke brein en zeggen dat zo'n pad niet in de werkmap staat en met `persoonlijk_brein_lezen` gelezen wordt, ook als de
engine die `AGENTS.md` zelf meebrengt. De engine toont de hulpmiddelen van de breinen met de naam van de MCP-server ervoor
(`breinen_persoonlijk_brein_lezen`). Een model riep de korte naam aan en kreeg een fout; de vaste regels zeggen dat daarom
één keer, en de rest van de tekst houdt de korte naam (G122).[^afwijkingen]

Ook de vraag "welke chats lopen er in deze map" filtert de engine niet: het antwoord is voor elke map alle
lopende chats van de hele engine. De server filtert daarom zelf op de thuismap van de sessie
(`location.directory`), op de precieze map en niet op een voorvoegsel. Een lopende chat waarvan de thuismap
niet te lezen is, telt hoogstens tien minuten als lopend in elke workspace: liever te lang wachten dan
vastleggen terwijl hij nog schrijft.[^metingen][^afwijkingen]

## Chats in de root van My agent (voorstel, niet uitgebracht)

Achter de vlag `bonzaiworkRootChats` (standaard uit, alleen zonder teamkennis, niet op Windows) geeft de breinenhook een nieuwe
chat van een project de root van My agent als uitvoermap, terwijl het gesprek van het project blijft.[^rootspec] De proxy
(`forwardOpencodeV2Request`) kiest dan zelf het chat-id, legt het thuis vast vóór de engine de chat maakt en onthoudt in het
geheugen welke chats hij plaatste, zodat het `session.created` van de engine (met de root als map) het thuis niet omschrijft;
een fork neemt het thuis van zijn bron. Vóór elke beurt zet hij de ingang `downstream.context` (de hub en de instructies van het
project). Een client kan die ingang niet schrijven en neemt geen `permissions` of `location` over bij het maken van zo'n chat. De key volgt het thuis
([LiteLLM-laag](litellm-laag.md#welke-workspace)). Een chat in de root leest en schrijft in heel My agent; de
harde regels van de server blijven.[^rootplan]

## Codes in plaats van zinnen

De server zegt bij elke toestand van een brein en bij elke fout die de app toont wat er is, met een **code**; de app kiest
per code een hele zin uit haar tekstbestanden (`copy/problems.ts`, `copy/server.ts`, `copy/team.ts`, `copy.ts`). De zin van
de server blijft meekomen als terugval voor een code die de app niet kent, en staat dan alleen achter "Technische
details". Reden: zinnen van de server spraken van git, van een "repo" of van de gedeelde laag, en een UX-expert moet elke
zin kunnen aanpassen zonder code te raken.[^fase7][^contract] Bestaande codes en routes zijn niet hernoemd.

- **`errorCode` met `errorData`** op de status van een brein (`GET /bonzaiwork/brains/:workspaceId/status`): de code van
  `error` (bijvoorbeeld `no_access`, `key_locked`, `conflict`, `secret`, `incoming_refused`, `keep_too_much`) en de
  gegevens die de zin noemt (paden, een aantal, een grens, bij een geheim het pad en nooit de sleutel zelf). De
  toestand `state` volgt uit de code. De volledige tabel staat in het contract.
- **`notices`**: advies dat niets blokkeert, als code met een gegeven, zonder zin: `kept_copies` en `kept_shared` met de
  map waar kopieën staan, en `not_restored`, `not_reverted` en `revert_conflict` als een weg terug niet genomen wordt.
- **`link` in `GET /bonzaiwork/brains`**, per project: hoe de gedeelde laag de laatste keer in de werkmap is gekoppeld.
  `state` is `linked`, `unlinked` of `blocked`; `blockedBy` is `link_taken` (er staat al een eigen map `_gedeeld`) of
  `config_invalid` (de `opencode.jsonc` van de werkmap is onleesbaar); `skipped` noemt de skills en commando's van het team
  die niet geladen worden, met naam en soort. Waarom een skill is overgeslagen, staat alleen in het logboek. `link` is
  `null` voor het persoonlijke brein en zolang er nog niet gekoppeld is.[^werklijst]
- **Een deelvoorstel** zegt waarop het wacht (`waitingFor`: `connection` of `layer`) en kent de uitkomst `restarted`
  ([Delen met het team](delen.md#uitkomsten-en-bewaren)).

## De geschiedenis van een brein

Elke regel van de geschiedenis (`GET /bonzaiwork/brains/:workspaceId/history`) heeft naast de titel en de bestanden:[^contract][^history]

- **`kind`**, de soort van de wijziging, zodat de app de regel zelf maakt met de naam van de notitie. In het persoonlijke
  brein: `own` (een eigen wijziging buiten een gesprek), `project_made` ("Project gemaakt"), `note_restored` en
  `turn_reverted`, uit een regel in het bericht van de commit. In de gedeelde laag: `setup`, `todo_done`, `todo_open`,
  `todo_shared` en `note_restored`, uit de vaste titels van de acties. Een beurt van een gesprek, een deling van een kaart
  of iets anders heeft `kind: null`; de app toont dan de titel.
- **De titel van een teruggedraaide beurt** is de titel van de beurt zelf. De commit heet "Teruggedraaid: <titel>"; de
  server haalt dat voorvoegsel weg (`REVERTED_PREFIX`, op één plek) en de app knipt niets.
- **`created`**: de paden uit `files` die deze wijziging nieuw maakte, een nieuwe notitie of de nieuwe naam van een
  notitie die van naam veranderde. Vóór die wijziging stond daar niets, dus terugzetten van zo'n notitie naar vóór de
  wijziging geeft in de gedeelde laag `would_remove`; de app zet "Zet deze notitie terug" daar op slot, zonder het zelf af
  te leiden ([Terugzetten gaat alleen per notitie](../besluiten/breinen/terugzetten-per-notitie.md)).

## Taken die "Komt eraan" niet noemt

`GET /bonzaiwork/today` geeft naast `upcoming` (taken met een datum tot 30 dagen vooruit, en afspraken) ook
`unlisted`: de open taken van de gebruiker zonder datum of meer dan 30 dagen vooruit, in de volgorde van de scan, in
dezelfde vorm als een taak in `upcoming`. Samen tellen ze als `counts.mine`. De app toont ze in een eigen groep, "Zonder
datum of later" ([Persoonlijke agent](persoonlijke-agent.md#taken-op-twee-lagen)). Reden: een nieuwe taak zonder
datum was na het toevoegen nergens meer te zien.[^today7]

## Wat gedeeld wordt tussen server en app

Regels waar server en app hetzelfde van moeten vinden, staan in `@bonzaiwork/policy` en worden door beide gelezen,
in plaats van twee keer geschreven:[^policy]

| Constante | Wat |
|---|---|
| `PROJECTS_FOLDER` | de map `10 Projects` in het persoonlijke brein, waar de werkmappen staan |
| `TODO_TEXT_MAX` | de langste taak (500 tekens) die Vandaag bewaart en zonder `/delen` met het team deelt |
| `NOT_A_PLAIN_LINE` | een regel die meer is dan gewone tekst (een plaatje of ingesloten notitie, of HTML); Vandaag deelt hem niet zonder `/delen` |
| `SHARE_QUESTION_HEADER` | de kop van de ene vraag van `/delen` ("Naar het team van dit project"), waaraan de app die kaart herkent |
| `isAuthorEmail` | het e-mailadres van de auteur: iets voor en na één `@`, zonder spaties; de server weigert al het andere en de app keurt hetzelfde |

Ook `SHARED_FOLDER` (`_gedeeld`) staat er, en `TEAM_ACTION_TITLES`, de vaste titels van de acties zonder kaart waaruit
`kind` volgt (`TeamActionKind`). Het bestand `team-action.ts` van het pakket zet daar ook de rest van de acties zonder
kaart neer: `TeamAction`, de uitkomsten (`TeamActionResult`, `TeamActionCheck`) en `teamActionError`, de ene tabel die een
uitkomst vertaalt naar een status en een foutcode (G95).

## Rechten

Routes die iets veranderen vragen het host-token; een alleen-lezen-installatie krijgt `403 read_only`.
Feedback vraagt ook voor het verzamelen het host-token, omdat het een screenshot en logs van de host
leest.[^feedback]

## Pakketten

| Pakket | Hooks |
|---|---|
| `@bonzaiwork/litellm` | proxy, keys, status, provider-gate ([LiteLLM-laag](litellm-laag.md)) |
| `@bonzaiwork/brains` | `/bonzaiwork/brains/*`, sync, MCP "breinen" ([Breinen](breinen.md)) |
| `@bonzaiwork/routines` | planner en `/bonzaiwork/routines` ([Routines](routines.md)) |
| `@bonzaiwork/today` | taakindex op twee lagen, kaarten, rondes ([Persoonlijke agent](persoonlijke-agent.md)) |
| `@bonzaiwork/feedback` | `/bonzaiwork/feedback/*` ([Feedback](feedback.md)) |
| `@bonzaiwork/connections` | `/bonzaiwork/connections/*` en `engineMcp` ([Persoonlijke connecties](persoonlijke-connecties.md)) |

## Besluiten

- [Een eigen aanhaakpunt voor server-uitbreidingen](../besluiten/platform/server-hooks-aanhaakpunt.md)
- [Een nieuwe projectchat draait in de root van My agent](../besluiten/breinen/chat-draait-in-de-root-van-my-agent.md) (voorstel)
- [De grenzen van een chat in de root](../besluiten/breinen/grenzen-van-een-chat-in-de-root.md) (voorstel)
- [Delen op verzoek](../besluiten/breinen/delen-op-verzoek.md): een beurt hoort bij één workspace
- [Uit de gedeelde laag laadt alleen tekst](../besluiten/breinen/alleen-tekst-uit-de-gedeelde-laag.md)
- [Alleen de gebruiker geeft akkoord, met het token van de host](../besluiten/breinen/alleen-de-gebruiker-geeft-akkoord.md)
- [Na een herstart staat alles wat onderweg was weer open](../besluiten/breinen/na-herstart-weer-open.md)
- [Wat de gebruiker goedkeurde, verlaat de lijst nooit zonder kopie](../besluiten/breinen/goedgekeurd-nooit-zonder-kopie.md)
- [Een actie zonder kaart wacht niet op verbinding en voegt nooit samen](../besluiten/breinen/actie-zonder-kaart-wacht-niet.md)
- [De gebruiker bevestigt een nieuwe sleutel van de server](../besluiten/breinen/sleutel-van-de-server-bevestigen.md)
- [De lijst van breinen komt terug uit de laatste goede versie](../besluiten/breinen/lijst-van-breinen-herstellen.md)
- [Uitzetten haalt de connectie uit de engine van dat project](../besluiten/platform/uitzetten-haalt-de-connectie-uit-de-engine.md)
- [Persoonlijke connecties hebben een eigen opslag en een eigen naam in de engine](../besluiten/platform/persoonlijke-connecties-eigen-opslag-en-naam.md)

[^readme]: README, "Wat er staat" en "Hoe het in elkaar zit".
[^patches]: PATCHES.md, rij `apps/server/src/downstream-hooks.ts`.
[^feedback]: Feedback §4, "Compositie" en "Rechten".
[^breinen]: Breinenplan §3.
[^metingen]: Metingen §2.1 (`m6.active.*`) en §2.3.
[^afwijkingen]: Afwijkingen, G11 (fase 2), P17, P20, B21, G50 en G55 (fase 4), P22, P31, P34, P35, G63, G64 en G82 (fase 5), G82, G89, G95, G96, G113 en G115 (fase 8), G122 (na fase 8).
[^pakket]: README van `@bonzaiwork/brains`, alinea "Delen": "De bestanden van de server" en het weghalen van de laag; alinea "Acties zonder kaart".
[^fase7]: Fase 7, besluiten van de regie, ronde 3a (de server geeft bij elke toestand een code), en afwijkingen B32.
[^contract]: Frontend-contract §7.5, "Codes voor de zinnen van de app (fase 7, B1.3)" en de routes voor geschiedenis en taken.
[^werklijst]: Frontend-contract §7.5, `GET /bonzaiwork/brains`, en werklijst A27 en A29.
[^history]: `packages/bonzaiwork-brains/src/sync.ts`: `HistoryKind`, `historyKind` en `BrainSync.history`.
[^today7]: `packages/bonzaiwork-today/src/rank.ts` (`unlistedTodos`) en `service.ts`.
[^policy]: `packages/bonzaiwork-policy/src/index.ts`.
[^today]: `packages/bonzaiwork-today/src/hooks.ts` (`TodayBrains` en de routes) en `todayAccess` in `packages/bonzaiwork-brains/src/server-hooks.ts`.
[^release]: Teamkennis in de eerste release, "Wat blijft werken" en "De schakelaar proberen".
[^connecties]: Plan van personal-connections, §2.3 (de ene naad in de server) en §2.6 (de schakelaar).
[^rootspec]: Specificatie van projectchats in de root, §1, §5 en §8.
[^rootplan]: Plan van projectchats in de root, §3.2, §3.5, §3.6, §3.9 en §3.10.
