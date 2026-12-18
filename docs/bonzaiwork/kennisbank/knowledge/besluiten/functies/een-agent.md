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
generated: {by: claude-opus-5-5, at: 2026-12-17T23:30:00.000Z}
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
- Dit vervangt [Eén begrip Agent](een-begrip-agent.md) voor de namen in de app: in het Engels heet het My agent.

[^uiv3]: `ui-v3.md`, V3-5 en "Woorden".
[^readme]: README, "Genomen beslissingen" (P1, P3).
