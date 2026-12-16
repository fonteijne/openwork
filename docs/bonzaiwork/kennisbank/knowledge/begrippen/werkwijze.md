---
type: Glossary Term
title: "Werkwijze"
description: "In de app een skill of commando van de agent, zoals Vastleggen of /delen. Eén naam in het /-menu, de knoppen en de instellingen; de beschrijving staat in de kop van het bestand in de harness."
tags: [begrippen, skills, harnas, teksten]
sources:
  - id: model
    resource: ../../../../../apps/bonzaiwork/src/features/brain/harness-model.ts
    title: "harness-model.ts"
  - id: harness
    resource: ../../../../../packages/bonzaiwork-harness/harness.json
    title: "harness.json"
generated: {by: claude-fable-5-2, at: 2026-12-16T13:40:00.872Z}
status: draft
---
# Werkwijze

Wat de gebruiker in de app een werkwijze noemt, is een skill of een commando van de agent: de meegeleverde van BonzaiWork
(`/capture`, `/triage`, `/delen` en de andere, uit `packages/bonzaiwork-harness`), de eigen van de gebruiker en die van een
project. Ze staan onder Werkwijzen in de instellingen, in het `/`-menu en als knopjes onder het invoerveld.[^model]

- **Eén naam overal.** De app heeft alleen een eigen Nederlandse naam waar de naam van het commando geen gewoon
  Nederlands woord is (`capture` heet Vastleggen, `triage` Ordenen, `session-close` Gesprek afsluiten); de commando's
  `delen` en `onthoud` houden hun naam. `/delen` en `/share` staan als één werkwijze met beide namen.[^model]
- **Eén beschrijving.** Die van een meegeleverde werkwijze staat in de kop (`description:`) van haar eigen bestand in de
  harness; er is geen tweede tabel in de app. De demo geeft dezelfde beschrijvingen als de server.[^model]
- **Harnas 1.2.0.** De nieuwe beschrijvingen van de commando's en de skill `brein-mensen` zijn een nieuwe versie van het
  harnas. De vingerafdrukken van 1.1.0 zijn weer zoals ze waren; een kopie van 1.1.0 telt dus als ongewijzigd en krijgt
  de nieuwe versie aangeboden, niet als "aangepast door de gebruiker".[^harness]
- Niet te verwarren met de bestanden in `HARNESS/vault/` van een brein, die in de documenten over het sjabloon ook
  werkwijzen van het brein heten ([BonzaiWork-onderdelen](../besluiten/breinen/bonzaiwork-onderdelen.md)).

Zie [Eén woord per zaak in de app](../besluiten/functies/woorden-in-de-app.md) en [Breinen](../architectuur/breinen.md#de-bonzaiwork-onderdelen-en-eigen-skills).

[^model]: `apps/bonzaiwork/src/features/brain/harness-model.ts` (`methodName`, `mergeAliases`) en `copy.settings.methods.names`.
[^harness]: `packages/bonzaiwork-harness/harness.json` en de test in `test/harness.test.ts`.
