---
type: Decision
title: "Een project staat in het persoonlijke brein, in precies één map"
description: "Een project is precies één map, onder 10 Projects in het persoonlijke brein; de gebruiker kiest geen map, en een bestaande map koppelen komt niet in de MVP. Vervangt de open vragen P1 en P2 van het frontend-contract."
tags: [breinen, projecten]
decision_id: frontend-contract/P1-P2
decision_status: genomen
sources:
  - id: contract
    resource: ../../references/frontend-contract.md
    title: "Frontend-contract"
  - id: plan
    resource: ../../../../to-do/delen-op-verzoek.md
    title: "Delen op verzoek: van altijd synchroniseren naar /delen"
  - id: afwijkingen
    resource: ../../../../to-do/delen-op-verzoek-afwijkingen.md
    title: "Delen op verzoek: afwijkingen tijdens de bouw"
status: draft
generated: {by: claude-fable-5-2, at: 2026-12-16T20:14:47.535Z}
---
# Een project staat in het persoonlijke brein, in precies één map

## Context

Het frontend-contract liet twee vragen open: is een project altijd precies één map (P1), en waar komen nieuwe projecten
standaard, mag de gebruiker een bestaande map kiezen (P2)? Het contract ging uit van één map en van een standaardmap
zoals `~/BonzaiWork/<naam>`.[^contract]

## Besluit

- **Een project is precies één map.** Chats horen bij die map.[^contract]
- **Nieuwe projecten staan onder `10 Projects/` in het persoonlijke brein**, met een hubnotitie en een `AGENTS.md`. De
  mapnaam volgt uit de projectnaam; de gebruiker kiest geen map. De standaardmap `~/BonzaiWork/<naam>` bestaat niet meer.[^plan][^afwijkingen]
- **Een bestaande map als project of als extra map koppelen komt niet in de MVP.** Het scherm "Nieuw project" kent alleen
  "Leeg project" en "Van je team". Dat een project niet op een map buiten het persoonlijke brein kan staan, dwingt alleen
  de app af.[^afwijkingen]

## Gevolgen

- De server maakt de map zelf, dus een project kan zonder mapkiezer ([Project is een workspace](../platform/project-is-workspace.md)).
- Tot een extra map bestaat, kan werk in een map buiten het persoonlijke brein niet aan een project hangen.
  Er is alleen de lijst "Mappen buiten dit project", een toestemming die voor alle projecten tegelijk geldt.[^afwijkingen]
- Een server zonder project kent de thuismap nog niet: de app vraagt hem aan de desktop-app.

## Niet gekozen

- **Een bestaande map kiezen met een mapkiezer:** het project staat dan buiten het persoonlijke brein en heeft geen
  geschiedenis daarin ([Delen op verzoek](delen-op-verzoek.md)).[^plan]

Zie [Het projectmodel](../../architectuur/projectmodel.md) en [Een brein is altijd een eigen project](een-brein-een-eigen-project.md) (vervangen).

[^contract]: Frontend-contract §2 en §8 (P1, P2).
[^plan]: Plan delen op verzoek, §3a en §9 (V9).
[^afwijkingen]: Afwijkingen, P2 (fase 0) en G28 (fase 3).
