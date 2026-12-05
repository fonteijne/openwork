---
type: Decision
title: "App-naam BonzaiWork"
description: "App-naam BonzaiWork, prefix bonzaiwork; appId voorlopig nl.bonzaiwork.desktop. macOS-signing met ons Developer ID is besloten; de updater-host staat nog open."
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
generated: {by: claude-code, at: 2026-12-05T11:38:06.468Z}
status: draft
---
# App-naam BonzaiWork

## Context

Open beslissing O4: definitieve app-naam, `appId`, signing-certificaten en updater-host.[^referentie]

## Besluit

- App-naam **BonzaiWork**, map- en pakketprefix `bonzaiwork` (zoals `openwork`).
- `appId` voorlopig `nl.bonzaiwork.desktop`.[^readme]

## Gevolgen

- Signing op macOS is besloten: alleen ons Developer ID, genotariseerd
  ([macOS-builds alleen met ons Developer ID](macos-developer-id.md)). De updater-host is nog niet besloten.
  Tot er een updater-hook is, kan de upstream-updater zich naar OpenWork "updaten"; onze UI start nooit een
  updatecheck en `publish` staat uit.[^readme]
- De app heeft eigen iconen. Op macOS zet de UI na de start de naam in de menubalk op BonzaiWork, via
  upstream's `__applyBrandAppName`; bij het starten staat er even "OpenWork".[^readme]
- Vóór 'ready' blijft de naam "OpenWork": daaruit volgt het keychain-item "OpenWork Safe Storage" met de
  LiteLLM-keys. Dat item en `userData` (`com.differentai.openwork`) blijven bewust gedeeld met OpenWork;
  losmaken hoort bij het `appId`-besluit en betekent dat elke tester de key opnieuw invoert.[^readme] Zie
  [Keys in de OS-keychain](keys-keychain-proxy.md).
- De eerste workspace "OpenWork Chat", andere upstream-teksten met "OpenWork" en de juridische check op
  naam en logo (O5) staan open.[^readme]

[^referentie]: Referentie §8 (O4, O5).
[^readme]: README, "Genomen beslissingen" (O4) en "Bevindingen" (Updater, Branding).
