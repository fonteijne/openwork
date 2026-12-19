---
type: Glossary Term
title: "Opname"
description: "Een opgenomen vergadering met transcript en verslag, eventueel gekoppeld aan een project; in de code een recording, in het adres #/opnames. Live nog op slot."
tags: [begrippen, opnames, meetings]
sources:
  - id: uiv2
    resource: ../references/ui-v2.md
    title: "De nieuwe UI (v2)"
  - id: routes
    resource: ../references/ontbrekende-server-routes.md
    title: "Ontbrekende server-routes"
  - id: afwijkingen
    resource: ../../../to-do/delen-op-verzoek-afwijkingen.md
    title: "Delen op verzoek: afwijkingen tijdens de bouw"
  - id: router
    resource: ../../../../../apps/bonzaiwork/src/lib/router.ts
    title: "router.ts"
generated: {by: claude-fable-5-2, at: 2026-12-16T13:40:00.872Z}
status: draft
---
# Opname

Een opgenomen vergadering met transcript en verslag. Je ziet ze op Opnames (`#/opnames`) en in het projecttabblad Opnames;
per opname het verslag, het transcript, "gecontroleerd" en een project koppelen.[^uiv2] Tot en met UI v2 heette dit
"gesprek"; sinds fase 7 is dat het woord voor een gesprek met de agent, en een opgenomen vergadering heet overal opname,
ook in het adres.[^afwijkingen][^router]

- In de code heet een opname `recording` (`Recording`, `capabilities.recordings`).[^routes]
- Live staat het op slot tot de server opnames ondersteunt; de demo heeft voorbeeldopnames.[^routes]
- Niet hetzelfde als een [gesprek](gesprek.md) met de agent.

Zie [Eén woord per zaak in de app](../besluiten/functies/woorden-in-de-app.md) en, voor de transcriptie,
[Transcriptie via Whisper in LiteLLM](../besluiten/platform/transcriptie-via-litellm.md).

[^uiv2]: UI v2, "Schermen".
[^routes]: Ontbrekende server-routes, "Gesprekken (opnames met transcript en verslag)".
[^afwijkingen]: Afwijkingen, P51 (fase 7).
[^router]: `apps/bonzaiwork/src/lib/router.ts`, de routes `recordings` en `recording`.
