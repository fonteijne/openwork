---
type: Decision
title: "Een brein is altijd een eigen project"
description: "Vervangen door delen op verzoek: een project is een werkmap in het persoonlijke brein en het brein van het team is een gedeelde laag ernaast, geen project."
tags: [breinen, projecten]
decision_id: project-breinen/B6
decision_status: genomen
sources:
  - id: breinen
    resource: ../../references/project-breinen-plan.md
    title: "Project-breinen: implementatieplan"
  - id: plan
    resource: ../../../../to-do/delen-op-verzoek.md
    title: "Delen op verzoek: van altijd synchroniseren naar /delen"
  - id: afwijkingen
    resource: ../../../../to-do/delen-op-verzoek-afwijkingen.md
    title: "Delen op verzoek: afwijkingen tijdens de bouw"
status: deprecated
generated: {by: claude-fable-5-2, at: 2026-12-16T20:14:47.535Z}
---
# Een brein is altijd een eigen project

> **Vervangen** door [Delen op verzoek](delen-op-verzoek.md), gebouwd in fase 3. Een brein is geen project meer. Een
> project is een werkmap in het persoonlijke brein, en het brein van het team is een gedeelde laag die ernaast ligt en
> alleen ontvangt ([Het projectmodel](../../architectuur/projectmodel.md)). Wat hieronder staat is de oude stand.[^plan]

## Context

Een brein kon een project zijn of een extra map bij een project. Het plan koos één van beide.[^breinen]

## Besluit

Een brein is altijd een **eigen project**, gedeeld met teamleden. Daarnaast heeft elke gebruiker één **persoonlijk
brein** dat in elk project meetelt. Andere al-geclonede breinen zijn in een chat te raadplegen, alleen om te lezen.[^breinen]

## Gevolgen

- De map van het project was zelf de git-werkmap van het brein, dus alles wat in een project ontstond ging mee naar het
  team ([Delen op verzoek](delen-op-verzoek.md), "Context").[^plan]
- Sinds fase 3 is het persoonlijke brein verplicht en is elk project een map erin. Het persoonlijke brein is zelf ook
  een project, "Mijn agent".[^plan][^afwijkingen]
- Een brein als extra map bij een project komt niet in de MVP ([Een project staat in het persoonlijke brein](project-staat-in-het-persoonlijke-brein.md)).[^afwijkingen]

## Niet gekozen

- Het brein als extra map bij een bestaand project: een tweede plek voor dezelfde kennis, en het
  project houdt dan geen eigen geschiedenis.[^breinen]

Zie [Breinen](../../architectuur/breinen.md) en [Project is een workspace](../platform/project-is-workspace.md).

[^breinen]: Breinenplan §9, B6.
[^plan]: Plan delen op verzoek, §3a, §9 (V0) en "Besluiten die dit raakt".
[^afwijkingen]: Afwijkingen, P2 (fase 0) en G28 (fase 3).
