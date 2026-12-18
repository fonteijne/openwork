---
type: System
title: "Routines"
description: "Een prompt die op een schema in een project draait en een nieuwe sessie oplevert; de planner draait in het serverproces, dus alleen als de app open is."
tags: [routines, planner]
resource: ../../../../../packages/bonzaiwork-routines
sources:
  - id: contract
    resource: ../references/frontend-contract.md
    title: Frontend-contract
  - id: readme
    resource: ../references/readme.md
    title: BonzaiWork README
  - id: code
    resource: ../../../../../packages/bonzaiwork-routines/src/routines.ts
    title: routines.ts
  - id: uiv2
    resource: ../references/ui-v2.md
    title: "De nieuwe UI (v2)"
  - id: uiv3
    resource: ../references/ui-v3.md
    title: "Bonzai: het ontwerpsysteem (v3)"
generated: {by: claude-opus-5-5, at: 2026-12-18T15:18:27.295Z}
status: draft
---
# Routines

Een routine is een prompt die op een schema in een project draait en een nieuwe
[sessie](../begrippen/sessie.md) oplevert; een lokale variant van een automation.[^contract] De planner (`packages/bonzaiwork-routines`) draait in
het serverproces: opslag, schema, runs als chat, en breinen per routine.[^readme]

## Gedrag

- Alleen terwijl de app open is. Een run die viel terwijl de app dicht was, telt als **gemist** en wordt
  niet ingehaald (beslissing R1, `skipped` met `app_closed`).[^contract] De UI toont "Nu uitvoeren".
- Een routine kan breinen noemen die hij zonder klik mag lezen; de planner beantwoordt de vraag van de
  engine dan voor die breinen, en alleen voor zijn eigen runs.[^code]
- Een routine zonder eigen model ("Default model") start op het standaardmodel van het project, met zijn
  effort-stand; de planner leest het bij elke run via de host (`workspaceDefaultModel`). Zo volgt hij het project als
  dat een ander standaardmodel krijgt. Eerder startte zo'n run zonder model en koos de engine er zelf een. Een routine
  met een eigen model start zonder stand, dus op de eigen stand van het model.[^code]
- De routes staan in contract §7.4 (`/bonzaiwork/routines`); zonder die routes toont de UI de
  vergrendelde staat.[^contract]
- In de UI staan de routines van een project in het tabblad Updates (het oude `#/p/:id/routines` komt daar uit), en
  alle routines op `#/routines`, via het gebruikersmenu.[^uiv2]
- Waarom een run mislukte of een routine aandacht nodig heeft, bewaart de planner als **code**, niet als zin
  (`RunProblem` in `routines.ts`: `run_interrupted`, `run_start_failed`, `run_prompt_failed`, `run_lost`,
  `workspace_not_found`), in de velden `error` en `needsAttentionReason`. Wat de engine erover zei, gaat naar het log.
  De app zegt de code in haar eigen woorden (`copy/server.ts`); een oudere run met een zin in dat veld krijgt de
  algemene zin van het scherm.[^code][^uiv3]

## Zie ook

- [Server-hooks](server-hooks.md)
- [Persoonlijke agent](persoonlijke-agent.md): de rondes van de agent zijn routines.

[^contract]: Frontend-contract §2 (Routine), §5.6, §7.4 en §8 (R1).
[^readme]: README, "Wat er staat".
[^code]: Commentaar bovenaan `routines.ts`.
[^uiv2]: UI v2, "Opbouw van het venster", "Schermen" en "Waar oude functies naartoe zijn".
[^uiv3]: `ui-v3.md`, V3-2 en "Na de reviews van stap 4".
