---
type: Decision
title: "App-naam Bonzai (was BonzaiWork)"
description: "App-naam Bonzai (sinds V3-14; was BonzaiWork), prefix bonzaiwork; appId voorlopig nl.bonzaiwork.desktop. Signing en updater-host staan nog open."
tags: [naam, build, distributie]
decision_id: referentie/O4
decision_status: voorlopig
sources:
  - id: referentie
    resource: ../../references/referentie.md
    title: "Referentie: de opdracht"
  - id: readme
    resource: ../../references/readme.md
    title: "BonzaiWork README"
  - id: uiv3
    resource: ../../references/ui-v3.md
    title: "Bonzai: het ontwerpsysteem (v3)"
generated: {by: claude-opus-5-5, at: 2026-12-04T14:25:03.558Z}
status: draft
---
# App-naam Bonzai (was BonzaiWork)

## Context

Open beslissing O4: definitieve app-naam, `appId`, signing-certificaten en updater-host.[^referentie]

## Besluit

- App-naam **Bonzai** (V3-14), niet "Bonzai Work"; tot v3 heette de app **BonzaiWork**. Het icoon blijft het huidige.[^uiv3]
- Map- en pakketprefix `bonzaiwork` (zoals `openwork`); technische namen (mappen, pakketten, routes, variabelen, opslag) blijven.
- `appId` voorlopig `nl.bonzaiwork.desktop`.[^readme]

## Gevolgen

- Signing en de updater-host zijn nog niet besloten. Tot er een updater-hook is, kan de upstream-updater
  zich naar OpenWork "updaten"; onze UI start nooit een updatecheck en `publish` staat uit.[^readme]
- De app heeft eigen iconen. Op macOS zet de UI na de start de naam in de menubalk op BonzaiWork, via
  upstream's `__applyBrandAppName`; bij het starten staat er even "OpenWork".[^readme]
- Vóór 'ready' blijft de naam "OpenWork": daaruit volgt het keychain-item "OpenWork Safe Storage" met de
  LiteLLM-keys. Dat item en `userData` (`com.differentai.openwork`) blijven bewust gedeeld met OpenWork;
  losmaken hoort bij het `appId`-besluit en betekent dat elke tester de key opnieuw invoert.[^readme] Zie
  [Keys in de OS-keychain](keys-keychain-proxy.md).
- De eerste workspace "OpenWork Chat", andere upstream-teksten met "OpenWork" en de juridische check op
  naam en logo (O5) staan open.[^readme]

[^uiv3]: `ui-v3.md`, V3-14.
[^referentie]: Referentie §8 (O4, O5).
[^readme]: README, "Genomen beslissingen" (O4) en "Bevindingen" (Updater, Branding).
