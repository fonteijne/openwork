---
type: Decision
title: "Kennis in OKF, acties in ICM"
description: "Vervangen door delen op verzoek (V8): een brein volgt OKF en ICM niet meer en de app controleert dat niet meer; de kennisbank van deze repo volgt OKF nog wel."
tags: [breinen, okf, icm, kennis]
decision_id: kennisbank/okf-en-icm
decision_status: genomen
sources:
  - id: breinen
    resource: ../../references/project-breinen-plan.md
    title: "Project-breinen: implementatieplan"
  - id: readme
    resource: ../../references/readme.md
    title: "BonzaiWork README"
  - id: plan
    resource: ../../../../to-do/delen-op-verzoek.md
    title: "Delen op verzoek: van altijd synchroniseren naar /delen"
generated: {by: claude-fable-5-2, at: 2026-12-14T17:03:37.145Z}
status: deprecated
---
# Kennis in OKF, acties in ICM

> **Vervangen** door [Delen op verzoek](delen-op-verzoek.md) (V8, uitgewerkt in §9a van het plan): een brein
> volgt OKF en ICM niet meer. De app schrijft geen `knowledge/` of `workflows/` voor, controleert de vorm
> van de notities niet bij het vastleggen, en kent geen werkwijzen in stappen met een stapcontract. Een nieuw
> brein begint met een [projectbrein-](projectbrein-sjabloon.md) of
> [persoonlijk-brein-sjabloon](persoonlijk-brein-sjabloon.md).[^plan]
>
> **Wat blijft:** de kennisbank van deze repo (`docs/bonzaiwork/kennisbank/`) volgt OKF nog. Dat is geen
> onderdeel van het product meer, wel van deze repo: `okf.ts` blijft in `packages/bonzaiwork-brains` voor
> `scripts/bonzaiwork/kennisbank.ts` en de hook, en de typen en velden staan in `_meta/schema.md`.[^plan]

## Context

Een brein moet leesbaar en aanpasbaar zijn voor het team zelf, zonder code, en een agent moet weten wat hij
moet lezen en wat niet.[^breinen]

## Besluit

| | Standaard | Waar |
|---|---|---|
| Weten | Open Knowledge Format (OKF) v0.2 van Google Cloud: concepten met type, herkomst, vertrouwen en houdbaarheid | `knowledge/` |
| Doen | Interpretable Context Methodology (ICM): werkwijzen als genummerde stappen met een contract | `workflows/`, routering in `AGENTS.md` |

Verwijzingen gaan één kant op: werkwijzen verwijzen naar kennis, nooit andersom. Links zijn relatief;
geen `[[wikilinks]]`.[^breinen]

## Gevolgen

- BonzaiWork dwingt de vorm af in code vóór elke commit (`okf.ts`, `icm.ts`): een `type` per concept,
  `generated` (AI en mens apart), `index.md` per map, `log.md`, onveranderlijke `references/`.[^breinen]
- De knop "Klopt" in de UI voegt `verified` toe en zet een `draft` op `stable`.[^breinen]
- Ook deze kennisbank volgt OKF, met dezelfde code als controle.
- Een **nieuw** gedeeld projectbrein begint sinds S2 met het PARACODE-sjabloon, een nieuw persoonlijk brein
  sinds S3 met het sjabloon uit fonteijne/bonzaiwork-brain, beide zonder `knowledge/` en `workflows/`. Zie
  [Een nieuw projectbrein begint met het PARACODE-sjabloon](projectbrein-sjabloon.md) en
  [Een nieuw persoonlijk brein begint met het bonzaiwork-brain-sjabloon](persoonlijk-brein-sjabloon.md).[^readme]

[^breinen]: Breinenplan §6, §6.1, §6.2 en §6.5.
[^readme]: README, "Genomen beslissingen" (S2 en S3).
[^plan]: Plan delen op verzoek, §9 (V8) en §9a (A tot en met J).
