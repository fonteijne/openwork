---
type: Decision
title: "Project is een workspace"
description: "Een BonzaiWork-project is een lokale OpenWork-workspace (één map); projectmetadata en overzichtsdata komen als dunne BonzaiWork-laag eromheen."
tags: [begrippen, projecten]
decision_id: kennisbank/project-is-workspace
decision_status: genomen
sources:
  - id: contract
    resource: ../../references/frontend-contract.md
    title: "Frontend-contract"
  - id: app
    resource: ../../references/app-readme.md
    title: "README van de BonzaiWork-app"
  - id: plan
    resource: ../../../../to-do/delen-op-verzoek.md
    title: "Delen op verzoek: van altijd synchroniseren naar /delen"
  - id: afwijkingen
    resource: ../../../../to-do/delen-op-verzoek-afwijkingen.md
    title: "Delen op verzoek: afwijkingen tijdens de bouw"
generated: {by: claude-fable-5-2, at: 2026-12-16T20:14:47.535Z}
status: draft
---
# Project is een workspace

## Context

Een workspace heeft in OpenWork al alles wat een project nodig heeft: een eigen map, eigen chats, skills
en connecties, een standaardmodel en (in BonzaiWork) een eigen key. Wat ontbreekt is projectmetadata
(beschrijving, kleur, gepinde en gearchiveerde chats) en overzichtsdata (aantallen, verbruik).[^contract]

## Besluit

Project = workspace (`workspaceType: "local"`). Metadata en overzicht bouwen we als een dunne
BonzaiWork-laag eromheen, zonder upstream-bestanden aan te passen. "Project first": elke chat start binnen
een project; losse chats bestaan niet.[^contract]

## Gevolgen

- De server maakt de map zelf aan, dus een project kan zonder mapkiezer.[^contract] Sinds fase 3 van
  [Delen op verzoek](../breinen/delen-op-verzoek.md) is dat `<Mijn agent>/10 Projects/<map>/` in het persoonlijke
  brein, met een hubnotitie en een `AGENTS.md`; de mapnaam volgt uit de projectnaam. Een map kiezen kan niet
  meer.[^plan][^afwijkingen] Een server zonder project kent de thuismap nog niet; dan vraagt de app hem aan de
  desktop-app, en zonder desktop-app zegt het eerste scherm dat er geen map is.
- Zolang `/bonzaiwork/projects` een 404 geeft, bewaart de app metadata per apparaat
  (`capabilities.projectMeta`).[^app]
- Een project is zelf geen brein meer: het is een map in het persoonlijke brein, en de workspace van dat
  persoonlijke brein ("Mijn agent") ligt erboven. Het brein van het team komt als gedeelde laag, in een aparte
  kloon die nooit een workspace is ([Het projectmodel](../../architectuur/projectmodel.md)).[^plan]
- De chats van een project tellen als activiteit van het persoonlijke brein ([Delen op verzoek](../breinen/delen-op-verzoek.md)).
- Een project hernoemen verandert alleen de naam in de app; een ander pad is voor de server een ander project (andere
  key, chats en routines).[^afwijkingen]

Zie [Project](../../begrippen/project.md), [Een project staat in het persoonlijke brein](../breinen/project-staat-in-het-persoonlijke-brein.md)
en [Een brein is altijd een eigen project](../breinen/een-brein-een-eigen-project.md) (vervangen).

[^contract]: Frontend-contract §2, "Waarom project = workspace".
[^app]: App-README, "Wat de live backend doet".
[^plan]: Plan delen op verzoek, §3a.
[^afwijkingen]: Afwijkingen, G28 (fase 3).
