---
type: Decision
title: "De AI deelt niets zonder kaart"
description: "De hulpmiddelen voor taken weigeren in de gedeelde laag: de AI vinkt geen taak van het team af, en een nieuwe taak van de AI komt altijd in een eigen lijst, in een chat in een project in die van dat project."
tags: [taken, delen, ai, beveiliging]
decision_id: delen-op-verzoek/P41
decision_status: genomen
sources:
  - id: contract
    resource: ../../../../to-do/delen-op-verzoek-fase6/contract.md
    title: "Fase 6: besluiten van de regie (het contract)"
  - id: afwijkingen
    resource: ../../../../to-do/delen-op-verzoek-afwijkingen.md
    title: "Delen op verzoek: afwijkingen tijdens de bouw"
  - id: mcp
    resource: ../../../../../../packages/bonzaiwork-today/src/mcp.ts
    title: "De hulpmiddelen van Vandaag"
generated: {by: claude-fable-5-2, at: 2026-12-16T02:54:20.553Z}
status: draft
---
# De AI deelt niets zonder kaart

## Context

De AI heeft hulpmiddelen om taken te lezen, toe te voegen en af te vinken. Een taak afvinken of toevoegen in de
gedeelde laag is iets naar het team sturen. Naar het team gaat alleen iets na een handeling van de gebruiker: een
klik op een deelkaart, of een actie in de app.[^contract][^afwijkingen]

## Besluit

- **`taak_afvinken`** vinkt alleen een eigen taak af. Bij een taak van het team weigert het met een zin: afvinken doet
  de gebruiker zelf in de app, zeg de gebruiker dat de taak klaar lijkt, en iets nieuws voor het team gaat via
  `/delen`. De server roept dan de ingang naar het team niet eens aan.[^mcp]
- **`taak_toevoegen`** zet een taak altijd in een eigen lijst: in het genoemde project, anders in het project van deze
  chat, anders in `taken.md` van het persoonlijke brein. Bij een project is dat `taken.md` in de werkmap. Het project
  van de chat komt uit wat de engine bij de aanroep meestuurt, niet uit wat de AI opgeeft.[^mcp]
- De AI heeft geen hulpmiddel om een eigen taak te delen of een notitie bij het team terug te zetten.[^contract]

## Gevolgen

- `taken_lijst` zegt per taak of hij eigen of van het team is, zodat de AI weet wat hij niet kan afvinken.[^mcp]
- Een belofte die de gebruiker op een kaart aanneemt, komt ook in een eigen lijst.
- De shell blijft de bekende grens: een AI met de shell kan het token van de host lezen
  ([Alleen de gebruiker geeft akkoord](alleen-de-gebruiker-geeft-akkoord.md)).

## Niet gekozen

- **Een taak van de AI rechtstreeks in de lijst van het team:** dan gaat er iets naar het team zonder handeling van
  de gebruiker.[^afwijkingen]

Zie [Persoonlijke agent](../../architectuur/persoonlijke-agent.md#de-ai-en-de-taken).

[^contract]: Contract van fase 6, T8.
[^afwijkingen]: Afwijkingen, P41 (fase 6).
[^mcp]: `mcp.ts`, `TODAY_TOOLS` en `callTodayTool`; de weigering is `TEAM_TODO_REFUSAL` in `service.ts`.
