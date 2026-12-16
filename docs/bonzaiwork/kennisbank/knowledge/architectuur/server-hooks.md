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
  - id: today
    resource: ../../../../../packages/bonzaiwork-today/src/hooks.ts
    title: "De routes van Vandaag"
generated: {by: claude-fable-5-2, at: 2026-12-16T02:54:20.553Z}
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
  herladen, en de database van de v2-geschiedenis kiezen (`engineHistoryDatabase`).

Het breinenplan had als doel 0 nieuwe patches voor alle breinenfuncties; dat lukte met deze
host-methodes plus één regel in een bestaande hook.[^breinen]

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
| `GET /bonzaiwork/brains/:workspaceId/history?layer=own\|shared` (clienttoken) | de eigen of de gedeelde geschiedenis van een project, met `mine` per regel |

De taken en de breinen importeren elkaar niet. De breinenhook geeft de takenhook via `todayAccess` de projecten (elke
workspace direct in `10 Projects/` van het persoonlijke brein), het project van een chat (uit de engine) en `share`, de
ene ingang naar het team (`shareToTeam`). De types van een actie staan daarom in beide pakketten; de typecheck van
`packages/bonzaiwork-server-hooks` houdt ze gelijk. De tabel van foutcodes staat ook twee keer (`teamActionError` en
`shareFailure`).[^today][^pakket]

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

Voor de gebruiker betekent een onleesbaar `brains.json` dat de server met een lege lijst start: alle breinen zijn weg
uit de app, ook het persoonlijke, tot ze opnieuw worden toegevoegd. Zonder persoonlijk brein stuurt de app naar het
eerste scherm (`needsFirstStart`). De mappen en klonen staan nog op schijf, en de oude lijst staat in het bestand
ernaast. Een herstelweg in de app is er nog niet.[^afwijkingen]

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

Ook de vraag "welke chats lopen er in deze map" filtert de engine niet: het antwoord is voor elke map alle
lopende chats van de hele engine. De server filtert daarom zelf op de thuismap van de sessie
(`location.directory`), op de precieze map en niet op een voorvoegsel. Een lopende chat waarvan de thuismap
niet te lezen is, telt hoogstens tien minuten als lopend in elke workspace: liever te lang wachten dan
vastleggen terwijl hij nog schrijft.[^metingen][^afwijkingen]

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

## Besluiten

- [Een eigen aanhaakpunt voor server-uitbreidingen](../besluiten/platform/server-hooks-aanhaakpunt.md)
- [Delen op verzoek](../besluiten/breinen/delen-op-verzoek.md): een beurt hoort bij één workspace
- [Uit de gedeelde laag laadt alleen tekst](../besluiten/breinen/alleen-tekst-uit-de-gedeelde-laag.md)
- [Alleen de gebruiker geeft akkoord, met het token van de host](../besluiten/breinen/alleen-de-gebruiker-geeft-akkoord.md)
- [Na een herstart staat alles wat onderweg was weer open](../besluiten/breinen/na-herstart-weer-open.md)
- [Wat de gebruiker goedkeurde, verlaat de lijst nooit zonder kopie](../besluiten/breinen/goedgekeurd-nooit-zonder-kopie.md)
- [Een actie zonder kaart wacht niet op verbinding en voegt nooit samen](../besluiten/breinen/actie-zonder-kaart-wacht-niet.md)

[^readme]: README, "Wat er staat" en "Hoe het in elkaar zit".
[^patches]: PATCHES.md, rij `apps/server/src/downstream-hooks.ts`.
[^feedback]: Feedback §4, "Compositie" en "Rechten".
[^breinen]: Breinenplan §3.
[^metingen]: Metingen §2.1 (`m6.active.*`) en §2.3.
[^afwijkingen]: Afwijkingen, G11 (fase 2), P17, P20, B21, G50 en G55 (fase 4), P22, P31, P34, P35, G63, G64 en G82 (fase 5).
[^pakket]: README van `@bonzaiwork/brains`, alinea "Delen": "De bestanden van de server" en het weghalen van de laag; alinea "Acties zonder kaart".
[^today]: `packages/bonzaiwork-today/src/hooks.ts` (`TodayBrains` en de routes) en `todayAccess` in `packages/bonzaiwork-brains/src/server-hooks.ts`.
