---
type: Decision
title: "De microfoon in de composer is dicteren, en staat nog uit"
description: "De microfoonknop in de composer is voor dicteren; hij is zichtbaar maar uitgeschakeld, in demo en live. Later eventueel een lokaal spraakmodel."
tags: [ui, ui-v2, composer, dicteren]
decision_id: ui-v2/V2-5
decision_status: genomen
sources:
  - id: uiv2
    resource: ../../references/ui-v2.md
    title: "De nieuwe UI (v2)"
  - id: routes
    resource: ../../references/ontbrekende-server-routes.md
    title: "Ontbrekende server-routes"
  - id: composer
    resource: ../../../../../../apps/bonzaiwork/src/features/chat/composer.tsx
    title: composer.tsx
  - id: referentie
    resource: ../../references/referentie.md
    title: "Referentie: de opdracht"
generated: {by: claude-fable-5-2, at: 2026-12-16T13:40:00.872Z}
status: draft
---
# De microfoon in de composer is dicteren, en staat nog uit

## Context

In de composer staat een microfoon. Een opgenomen overleg is in de nieuwe UI een
[opname](../../begrippen/opname.md) (toen nog gesprek genoemd), met een eigen plek.[^uiv2] De microfoon had dus ook voor opnemen kunnen zijn.

## Besluit

De microfoon in de composer is **dicteren**. Hij is zichtbaar maar staat uit. Later komt er eventueel een lokaal
spraakmodel.[^uiv2]

## Gevolgen

- De knop heeft `aria-disabled` en de tooltip "Dicteren komt later, eventueel met een lokaal model"
  (`copy/session.ts`); een klik doet niets. Zo zegt hij waarom hij niet werkt (DESIGN P4).[^composer]
- Dat geldt in demo en live: ook de demo doet niet alsof dicteren werkt.[^routes]
- Lokaal dicteren, met een optioneel spraakmodel in de desktop-shell, vraagt geen server-route. Anders is er een
  transcriptieroute nodig, bijvoorbeeld het voorstel `POST /bonzaiwork/transcribe`.[^routes]
- Open punt, dat nog geen bron bespreekt: of een lokaal spraakmodel past bij [E4](../../eisen/harde-eisen.md) en bij
  [Transcriptie via Whisper in LiteLLM](../platform/transcriptie-via-litellm.md). Voor meeting-transcriptie noemt de
  referentie lokaal whisper.cpp al als latere optie, achter een flag.[^referentie]

[^uiv2]: UI v2, "Besluiten" (V2-2 en V2-5).
[^routes]: Ontbrekende server-routes, "Dicteren".
[^composer]: `composer.tsx`, de knop `composer-mic`.
[^referentie]: Referentie §6, werkstroom D (D2).
