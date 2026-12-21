---
type: Decision
title: "Een nieuwe projectchat draait in de root van My agent, en het gesprek blijft van het project"
description: "Voorstel achter de vlag bonzaiworkRootChats (standaard uit): de uitvoermap van een nieuwe projectchat is de root van My agent, het thuis blijft het project en de server geeft de hub van het project als instructie-ingang mee. Niet uitgebracht."
tags: [breinen, projecten, chats, vlag]
decision_id: kennisbank/chat-draait-in-de-root
decision_status: voorlopig
sources:
  - id: spec
    resource: ../../../../specs/project-chat-root/spec.md
    title: "Projectchats starten in de root van My agent: specificatie"
  - id: plan
    resource: ../../../../specs/project-chat-root/plan.md
    title: "Projectchats starten in de root van My agent: plan"
  - id: code
    resource: ../../../../../../packages/bonzaiwork-brains/src/project-root.ts
    title: "project-root.ts: plaatsing, regels en context"
generated: {by: claude-sonnet-5-5, at: 2026-12-19T15:06:59.930Z}
status: draft
---
# Een nieuwe projectchat draait in de root van My agent, en het gesprek blijft van het project

## Context

Een chat in een project draait in de map van dat project (`10 Projects/<map>/`). De werkwijzen van My agent staan
daarboven: `HARNESS/vault/capture.md`, `_system/Registry.md` en de sjablonen. In de alpha las een chat die paden als
relatief pad en kreeg twee keer "file not found". De zin in de instructies (lees ze met de `persoonlijk_brein_*`-hulpmiddelen)
bestond al en het model volgde hem niet ([Server-hooks](../../architectuur/server-hooks.md#de-contextlaag-en-de-regels-van-de-engine)).[^spec]
De server scheidt voor chats die naar een worktree verhuizen al het *thuis* (wie de chat bezit, `opencode_v2_session_homes`)
van de *uitvoermap* (waar de engine hem draait, `location.directory`).[^plan]

## Besluit

Een voorstel, nog niet uitgebracht: de eigenaar legde de richting vast; het prototype staat achter de vlag
`bonzaiworkRootChats` (standaard uit, alleen zonder teamkennis, niet op Windows).[^spec]

- **Uitvoermap en thuis zijn gescheiden.** Een nieuwe chat in een project draait in de root van My agent; het thuis blijft het
  project. Lijst, gebeurtenissen, bijlagen, uitvoer en de key volgen het thuis, nooit de uitvoermap, de tekst van het verzoek of
  meegestuurde workspace-gegevens. Een project zonder key krijgt een weigering, geen key van de root of van een ander
  project.[^spec]
- **De server beslist, niet de app.** Hij kiest het chat-id, legt het thuis vast vóór de engine de chat maakt en neemt niets
  over van wat de client over id, map, regels of labels meestuurt. `session.created` en een fork schrijven het thuis nooit om
  naar de root.[^plan][^code]
- **De hub komt als instructie-ingang van de engine** (`downstream.context`): het pad van het project, de standaardmap voor wat
  de chat maakt, de `AGENTS.md` van het project en de hub, elk begrensd en als aangehaald materiaal. Er komt geen bericht van
  de gebruiker bij; de hub is achtergrond en geen toestemming.[^plan]
- **Bestaande chats blijven waar ze zijn.**

## Gevolgen

- Een gewone `read` van de werkwijzen, het Registry en het vergadersjabloon werkt in een nieuwe projectchat. Gemeten met de
  vastgezette engine 2.2.6 en een stand-in voor het model, plus één korte proef met een echt model (plan §8.7).[^plan]
- Vlag uit en herstart: nieuwe chats starten weer in de projectmap; chats die in de root zijn gemaakt blijven werken, met hun
  context en key.[^spec]
- Wat zo'n chat mag (alles in My agent, met de harde regels van de server): [De grenzen van een chat in de root](grenzen-van-een-chat-in-de-root.md). Skills, commando's en
  MCP uit de projectmap laden er niet (BG-2).[^spec]
- De eigenaar beantwoordde de open vragen op 19 december 2026 (spec §10): routines in een project starten ook in de root, geen
  project-skills of MCP in de alpha, geen aanduiding in de app, en teamkennis valt buiten de alpha.[^spec]

## Niet gekozen

- **Een chat in de projectmap maken en daarna naar de root verplaatsen** (`move`): een zichtbaar bericht in de geschiedenis,
  regels alleen achteraf te zetten en een tussenstand.[^plan]
- **Het thuis uit de uitvoermap afleiden of in de `metadata` van de chat zetten:** het eerste is de fout die dit voorkomt (de key
  van de root voor een project), het tweede een label dat iedereen kan wijzigen.[^plan]
- **Koppelingen in de projectmap naar `HARNESS` en `_system`:** schrijft in bestanden van de gebruiker en verandert het
  project.[^plan]
- **Alleen een betere tekst in de instructies:** die bestond al en werkte niet.[^spec]

Zie [Het projectmodel](../../architectuur/projectmodel.md) en [Een project staat in het persoonlijke brein](project-staat-in-het-persoonlijke-brein.md).

[^spec]: Specificatie, §2, §5 (FR-1 tot en met FR-9), §8 en §10.
[^plan]: Plan, §2 (M1, M2, M11, M14), §3.2, §3.5, §3.6, §6 en §8.
[^code]: `packages/bonzaiwork-brains/src/project-root.ts`: `rootPlacement` en `projectContext`.
