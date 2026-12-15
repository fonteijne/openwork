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
generated: {by: claude-fable-5-2, at: 2026-12-15T07:26:35.068Z}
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
| `@bonzaiwork/today` | taakindex, kaarten, rondes ([Persoonlijke agent](persoonlijke-agent.md)) |
| `@bonzaiwork/feedback` | `/bonzaiwork/feedback/*` ([Feedback](feedback.md)) |

## Besluiten

- [Een eigen aanhaakpunt voor server-uitbreidingen](../besluiten/platform/server-hooks-aanhaakpunt.md)
- [Delen op verzoek](../besluiten/breinen/delen-op-verzoek.md): een beurt hoort bij één workspace
- [Uit de gedeelde laag laadt alleen tekst](../besluiten/breinen/alleen-tekst-uit-de-gedeelde-laag.md)

[^readme]: README, "Wat er staat" en "Hoe het in elkaar zit".
[^patches]: PATCHES.md, rij `apps/server/src/downstream-hooks.ts`.
[^feedback]: Feedback §4, "Compositie" en "Rechten".
[^breinen]: Breinenplan §3.
[^metingen]: Metingen §2.1 (`m6.active.*`) en §2.3.
[^afwijkingen]: Afwijkingen, G11 (fase 2), P17, P20, B21, G50 en G55 (fase 4).
