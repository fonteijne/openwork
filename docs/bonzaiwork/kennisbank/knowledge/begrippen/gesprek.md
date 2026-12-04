---
type: Glossary Term
title: "Gesprek"
description: "Een opgenomen overleg met transcript en verslag, eventueel gekoppeld aan een project; in de code een recording. Live nog op slot."
tags: [begrippen, gesprekken, meetings]
sources:
  - id: uiv2
    resource: ../references/ui-v2.md
    title: "De nieuwe UI (v2)"
  - id: routes
    resource: ../references/ontbrekende-server-routes.md
    title: "Ontbrekende server-routes"
generated: {by: claude-opus-5-5, at: 2026-12-04T13:58:45.091Z}
status: draft
---
# Gesprek

Een opgenomen overleg met transcript en verslag. Je ziet ze op Gesprekken (`#/gesprekken`) en in het projecttabblad
Gesprekken; per gesprek het verslag, het transcript, "gecontroleerd" en een project koppelen.[^uiv2]

- In de code heet een gesprek `recording` (`Recording`, `capabilities.recordings`).[^routes]
- Live staat het op slot tot de server opnames ondersteunt; de demo heeft voorbeeldgesprekken.[^routes]
- Niet hetzelfde als een [sessie](sessie.md), ook al start de knop "Nieuw gesprek" een sessie.[^uiv2]

Zie [Een sessie is een gesprek met de AI, een gesprek is een opgenomen overleg](../besluiten/functies/sessie-en-gesprek.md)
en, voor de transcriptie, [Transcriptie via Whisper in LiteLLM](../besluiten/platform/transcriptie-via-litellm.md).

[^uiv2]: UI v2, "Besluiten" (V2-2) en "Schermen".
[^routes]: Ontbrekende server-routes, "Gesprekken (opnames met transcript en verslag)".
