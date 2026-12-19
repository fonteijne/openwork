---
type: Decision
title: "Mijn agent is de enige agent; de projectkeuze bepaalt context en key"
description: "Er is geen keuze van agent meer: elke sessie gebruikt Mijn agent. Het gekozen project bepaalt alleen de context die de agent krijgt en de key waarmee hij bij LiteLLM rekent."
tags: [ui, ui-v3, agent, projecten]
decision_id: ui-v3/V3-5
decision_status: genomen
sources:
  - id: uiv3
    resource: ../../references/ui-v3.md
    title: "Bonzai: het ontwerpsysteem (v3)"
  - id: readme
    resource: ../../references/readme.md
    title: "BonzaiWork README"
  - id: code
    resource: ../../../../../../apps/bonzaiwork/src/backend/queries.ts
    title: "queries.ts (useSessionAgent)"
generated: {by: claude-opus-5-5, at: 2026-12-18T06:56:41.433Z}
status: draft
---
# Mijn agent is de enige agent; de projectkeuze bepaalt context en key

## Context

De composer had een keuze van agent, met "Agent" (de agent van de BonzaiWork-onderdelen, met `SOUL.md` als prompt) als
standaard (P1, P3). Het ontwerpsysteem kent geen keuze van agent.[^readme][^uiv3]

## Besluit

**Mijn agent is de standaard- en enige agent.** De projectkeuze bepaalt de context die de agent krijgt en de key waarmee
hij bij LiteLLM rekent (V3-5).[^uiv3]

## Gevolgen

- De keuze van agent verdwijnt uit de composer en de sessie-info.
- De BonzaiWork-onderdelen blijven zoals ze zijn: de agent "Agent" met `SOUL.md` als prompt is wat elke sessie gebruikt.
  Het harnas zet hem (`agents/agent.md`) in de config van de engine voor elk project, dus elke sessie in elk project
  start met de agent `agent`. Zolang de engine hem in een project niet kent (een oudere server), krijgt de sessie de
  standaard van de engine. Eén hook kiest dat voor de chat, de projectpagina, New session en For you
  (`useSessionAgent`).[^code][^uiv3]
- Dit vervangt [Eén begrip Agent](een-begrip-agent.md) voor de namen in de app: in het Engels heet het My agent.
- **Nog open:** een sessie in het project My agent staat niet in Recent sessions en niet op Sessions
  ([Sessies van My agent in de lijsten](sessies-van-mijn-agent.md)).

[^uiv3]: `ui-v3.md`, V3-5, "Woorden" en "Gedrag op de engine (stap 6)".
[^code]: `useSessionAgent` in `src/backend/queries.ts`.
[^readme]: README, "Genomen beslissingen" (P1, P3).
