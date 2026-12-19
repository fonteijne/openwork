---
type: Decision
title: "Transcriptie via Whisper in LiteLLM"
description: "Meeting-transcriptie loopt via een Whisper-model achter LiteLLM; de splitsing ik/anderen komt uit aparte audiosporen, niet uit diarization."
tags: [meetings, transcriptie, litellm]
decision_id: referentie/O2
decision_status: genomen
sources:
  - id: referentie
    resource: ../../references/referentie.md
    title: "Referentie: de opdracht"
  - id: readme
    resource: ../../references/readme.md
    title: "BonzaiWork README"
  - id: uiv2
    resource: ../../references/ui-v2.md
    title: "De nieuwe UI (v2)"
  - id: routes
    resource: ../../references/ontbrekende-server-routes.md
    title: "Ontbrekende server-routes"
generated: {by: claude-fable-5-2, at: 2026-12-16T13:40:00.872Z}
status: draft
---
# Transcriptie via Whisper in LiteLLM

## Context

Open beslissing O2: moet transcriptie ook via LiteLLM lopen (E4 strikt), of mag een aparte
transcriptie-API?[^referentie]

## Besluit

Transcriptie loopt via een Whisper-model in LiteLLM (`/v1/audio/transcriptions`). Besloten door de
gebruiker.[^readme]

## Gevolgen

- Whisper doet geen diarization. De splitsing "ik versus de anderen" komt uit de aparte sporen (mic en
  systeemaudio). Echte sprekerherkenning vraagt een model met diarization achter LiteLLM of een aparte
  stap.[^readme]
- De proxyroute stuurt `audio/transcriptions` al door.[^readme]
- Op de server is werkstroom D (meetings) nog niet gebouwd; die komt achter een eigen feature-flag.[^readme]
- Sinds UI v2 bestaan de schermen voor opnames (toen nog Gesprekken); de demo heeft voorbeeldopnames. Live staan ze op slot via
  `capabilities.recordings`; de UI heeft er geen eigen feature-flag voor.[^uiv2] Opnemen of uploaden en verwerken
  tot transcript en verslag hebben nog geen server-route.[^routes] Zie [Opname](../../begrippen/opname.md) en
  [Demo werkt volledig, live doet nooit alsof](live-doet-niet-alsof.md).

[^referentie]: Referentie §8 (O2).
[^readme]: README, "Genomen beslissingen" (O2) en "Volgende stappen".
[^uiv2]: UI v2, "Besluiten" (V2-1 en V2-6), "Schermen" en "Code".
[^routes]: Ontbrekende server-routes, "Gesprekken (opnames met transcript en verslag)".
