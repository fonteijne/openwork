---
type: Decision
title: "De effort-standen komen uit LiteLLM"
description: "De effort-knop toont per model precies de standen die LiteLLM voor dat model geeft (supported_reasoning_efforts uit /model_group/info). Een model zonder standen krijgt geen knop; ontbreekt een stand, dan vult de beheerder hem aan in LiteLLM, niet in onze code."
tags: [modellen, litellm, ui-v3, composer]
decision_id: kennisbank/effort-standen-uit-litellm
decision_status: genomen
sources:
  - id: uiv3
    resource: ../../references/ui-v3.md
    title: "Bonzai: het ontwerpsysteem (v3)"
  - id: code
    resource: ../../../../../../packages/bonzaiwork-litellm/src/proxy.ts
    title: "proxy.ts (listLiteLLMEfforts)"
  - id: e2e
    resource: ../../../../../../packages/bonzaiwork-litellm/e2e/engine.e2e.ts
    title: "engine.e2e.ts (punt 7)"
generated: {by: claude-opus-5-5, at: 2026-12-18T15:18:27.295Z}
status: draft
---
# De effort-standen komen uit LiteLLM

## Context

Met een ander model dan Auto gekozen wordt de schuif van de modelkiezer de effort-knop
([Auto kiest uit vier Bonzai-modellen](modellen-auto.md)). De server kreeg van LiteLLM alleen de namen van de modellen,
dus de app wist niet welke standen een model heeft.[^uiv3] LiteLLM geeft ze wel: `GET /model_group/info` heeft per
model `supported_reasoning_efforts`, alleen voor de modellen van de vragende key. De beheerder kan ze per model
instellen (`reasoning_effort_levels`) en LiteLLM vertaalt de stand per aanbieder.

## Besluit

- **De standen komen uit LiteLLM.** De server leest ze per key naast `/v1/models` en geeft elk model in de engine
  precies die standen. De knop toont er niet meer en niet minder.[^code]
- **Een model zonder standen krijgt geen knop.** `null` en een lege lijst betekenen allebei: geen standen.[^code]
- **Ontbreekt een stand, dan vult de beheerder hem aan in de config van LiteLLM**, niet in onze code.
- De vier Bonzai-modellen krijgen geen stand: daar kiest de schuif van Auto het model.[^uiv3]

## Niet gekozen

- **Een eigen tabel per model in de app.** Die loopt achter op LiteLLM, en de standen verschillen per versie van een
  model (Sonnet 4.6 heeft geen `xhigh`, Sonnet 5 wel).
- **De engine laten raden.** Zonder lijst leidt de engine zelf standen af, ook voor een model dat ze niet heeft.

## Gevolgen

- Mag een key de modelinfo niet lezen (sommige versies van LiteLLM weigerden die aan een key die alleen modellen mag
  aanroepen), dan werken de modellen zonder knop; de server logt dat zonder key.[^code]
- De engine stuurt de stand als `reasoning_effort` naar LiteLLM; de e2e bewijst het tegen de echte v2-engine. De
  engine geeft een chat zelf een naam met een eigen verzoek op de laagste stand van het model.[^e2e]

[^uiv3]: `ui-v3.md`, V3-8.
[^code]: `packages/bonzaiwork-litellm/src/proxy.ts` (`listLiteLLMEfforts`) en `server-hooks.ts` (`refresh`).
[^e2e]: `packages/bonzaiwork-litellm/e2e/engine.e2e.ts`, punt 7.
