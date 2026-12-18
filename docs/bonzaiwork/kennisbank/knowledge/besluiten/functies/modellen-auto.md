---
type: Decision
title: "Auto kiest uit vier Bonzai-modellen; een ander model krijgt de effort-knop"
description: "Executor, Analyst, Explorer en Architect zijn de LiteLLM-modellen bonzai-executor, -analyst, -explorer en -architect, in de app Auto · Executor enzovoort. Auto op Executor is de standaard en de schuif kiest er één; een klik op Auto opent de andere modellen, en dan wordt de schuif de effort-knop met de standen van LiteLLM."
tags: [modellen, litellm, ui-v3, composer]
decision_id: ui-v3/V3-8
decision_status: genomen
sources:
  - id: uiv3
    resource: ../../references/ui-v3.md
    title: "Bonzai: het ontwerpsysteem (v3)"
  - id: ds
    resource: ../../references/ontwerpsysteem.md
    title: "Het ontwerpsysteem (export uit Claude Design)"
generated: {by: claude-opus-5-5, at: 2026-12-18T15:18:27.295Z}
status: draft
---
# Auto kiest uit vier Bonzai-modellen; een ander model krijgt de effort-knop

## Context

De modelkiezer van het ontwerp toont "Auto · Explorer" met een schuif van vier standen, Faster naar Smarter, en een lijst
met andere modellen achter één klik. De engine kiest zelf geen model.[^ds][^uiv3]

## Besluit

- **De vier standen zijn vier modellen in LiteLLM**: `bonzai-executor`, `bonzai-analyst`, `bonzai-explorer` en
  `bonzai-architect`, in de app overal "Auto · Executor" enzovoort. Auto is de standaard, op Executor; de schuif kiest
  het model.[^uiv3]
- **Een klik op "Auto" opent de andere modellen van de key.** Met zo'n model gekozen wordt de schuif de effort-knop,
  met precies de standen die LiteLLM voor dat model geeft ([De effort-standen komen uit
  LiteLLM](effort-standen-uit-litellm.md)).[^uiv3]
- **Biedt de key de vier niet allemaal**, dan staat Auto grijs in de lijst, met een regel die zegt welke
  ontbreken.[^uiv3]

## Gevolgen

- De vier modellen moeten in LiteLLM bestaan; de app maakt ze niet aan.
- De lijst met andere modellen zijn alle modellen van de key, gesterde eerst ([Alle modellen van de key per project,
  sterren en Auto als standaard](voorkeursmodellen.md)).

[^uiv3]: `ui-v3.md`, V3-8.
[^ds]: `design-system/components/ModelPicker/README.md`.
