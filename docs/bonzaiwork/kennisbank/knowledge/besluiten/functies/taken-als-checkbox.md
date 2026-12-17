---
type: Decision
title: "Taken als Markdown-checkbox in de breinen"
description: "Taken staan als Markdown-checkbox in het persoonlijke brein en in het brein van het team, met een eigenaar; zonder eigenaar is het team-backlog. Sinds delen op verzoek: eigen taken in de werkmap, taken van het team in de gedeelde laag."
tags: [taken, vandaag, breinen]
decision_id: persoonlijke-agent/T1
decision_status: genomen
sources:
  - id: agent
    resource: ../../references/persoonlijke-agent-plan.md
    title: "Persoonlijke agent op Vandaag"
generated: {by: claude-fable-5-2, at: 2026-12-16T02:54:20.553Z}
status: draft
---
# Taken als Markdown-checkbox in de breinen

## Context

De persoonlijke agent moet taken vinden zonder een eigen database of model, en taken van een team moeten
gedeeld zijn.[^agent]

## Besluit

- Taken staan als **Markdown-checkbox** in het persoonlijke brein en in project-breinen; één notatie (T1).
- Taken in een project-brein zijn gedeeld en kunnen een teamgenoot als eigenaar hebben (T2).
- Taken zonder eigenaar in een project-brein zijn team-backlog; ze staan niet in "Start hier" tot iemand
  ze oppakt (T3).[^agent]

## Gevolgen

- **Sinds [Delen op verzoek](../breinen/delen-op-verzoek.md)** is een project een werkmap in het persoonlijke brein en
  het brein van het team een gedeelde laag. Eigen taken van een project staan in `taken.md` in de werkmap, taken van het
  team in `taken.md` van de gedeelde laag; "project-brein" hierboven is die gedeelde laag. Een nieuwe taak komt altijd in
  een eigen lijst, en een taak van het team afvinken of een eigen taak delen gaat als actie zonder kaart naar het team
  ([Persoonlijke agent](../../architectuur/persoonlijke-agent.md#taken-op-twee-lagen),
  [Een actie zonder kaart wacht niet](../breinen/actie-zonder-kaart-wacht-niet.md)).

- De server indexeert taken zonder model.[^agent]
- Privétaken blijven in het persoonlijke brein.[^agent]
- Verspreide taken in proza krijgen een eenmalige opruiming per brein, pas na jouw ja (T9).[^agent]

Zie [Persoonlijke agent](../../architectuur/persoonlijke-agent.md).

[^agent]: Plan persoonlijke agent §1 (T1–T3, T9) en §2.
