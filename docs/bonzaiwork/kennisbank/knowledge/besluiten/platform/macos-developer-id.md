---
type: Decision
title: "macOS-builds alleen met ons Developer ID, genotariseerd"
description: "Een mac-build tekent alleen met het Developer ID Application-certificaat van ons Apple Developer-account; dmg en zip worden genotariseerd met een notarytool-profiel in de sleutelhanger. Geen zelfgemaakt certificaat, ad hoc of Apple Development meer."
tags: [build, macos, signing, distributie]
decision_id: macos-signing/MS1
decision_status: genomen
sources:
  - id: signing
    resource: ../../references/macos-signing.md
    title: "macOS: tekenen en notariseren"
  - id: readme
    resource: ../../references/readme.md
    title: "BonzaiWork README"
generated: {by: claude-code, at: 2026-12-05T11:38:06.468Z}
status: draft
---
# macOS-builds alleen met ons Developer ID, genotariseerd

## Context

Signing was een open punt van O4.[^readme] Mac-builds werden getekend met een zelfgemaakt certificaat in de
sleutelhanger; testers moesten de app daardoor bij de eerste start zelf toestaan. Die workaround stond niet
in de repo: electron-builder neemt zonder melding elk geldig code-signing-certificaat uit de sleutelhanger
als er geen Developer ID is.[^signing] Inmiddels staat een Apple Developer-account in Xcode op de Mac van
de product owner.

## Besluit

- **MS1**: een mac-build tekent alleen met het certificaat "Developer ID Application" van ons account.
  `apps/bonzaiwork/scripts/package.mjs` kiest dat ene certificaat uit de sleutelhanger en zet de SHA-1 vast
  als `CSC_NAME`; de builder-config zet `type: "distribution"` en `forceCodeSigning`; `afterSignMac`
  (`apps/bonzaiwork/scripts/mac-signing.mjs`) stopt de build als de app anders getekend is.[^signing]
- **MS2**: een `.dmg` of `.zip` wordt genotariseerd en gestapeld, daarna gecontroleerd zoals Gatekeeper
  dat doet. Een `--dir`-build wordt alleen getekend.[^signing]
- **MS3**: notariseren gaat lokaal met een `notarytool`-profiel in de sleutelhanger (standaard
  `bonzaiwork-notary`). Upstream's route (`MACOS_NOTARIZE=true` met een App Store Connect API-key) blijft
  werken.[^signing]

## Gevolgen

- Zonder Developer ID in de sleutelhanger stopt elke mac-build, ook `--dir --mac`, met de stappen in Xcode.
  Een mac-build op een andere computer dan een Mac stopt ook.[^signing]
- Alles zit in eigen paden: geen upstream-bestand gewijzigd, niets in `PATCHES.md`.
- Testers krijgen geen Gatekeeper-waarschuwing meer. De eerste getekende build vraagt waarschijnlijk één
  keer toegang tot "OpenWork Safe Storage" in de sleutelhanger (andere handtekening dan de vorige build);
  daarna niet meer, want elke build heeft hetzelfde Developer ID.[^signing]
- Nog niet op een Mac geprobeerd; de controlelijst staat in de bron, §6. Tekenen in GitHub Actions en de
  updater-feed staan nog open.[^signing]
- Zie ook [App-naam BonzaiWork](app-naam.md) (O4) en [Builder-config als .mjs](builder-config-mjs.md).

## Niet gekozen

- **Ad hoc tekenen** (`identity: "-"`): start op Apple silicon, maar Gatekeeper waarschuwt bij elke tester,
  en de sleutelhanger vraagt bij elke nieuwe build opnieuw om toegang.
- **Notariseren met electron-builder's eigen `notarize`**: leest `APPLE_API_KEY` anders dan upstream's
  afterSign (een pad in plaats van de key-id), en zou ook `--dir`-builds notariseren.
- **Tekenen in GitHub Actions nu meteen**: vraagt het certificaat als `.p12` en een API-key als secrets; eerst
  lokaal bewijzen dat tekenen en notariseren slagen.

[^signing]: macos-signing.md, §1–§7.
[^readme]: README, "Genomen beslissingen" (O4).
