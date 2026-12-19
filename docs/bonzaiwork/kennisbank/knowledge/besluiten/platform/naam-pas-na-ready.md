---
type: Decision
title: "De app heet pas na 'ready' BonzaiWork"
description: "Op macOS zet de UI de naam in de menubalk na de start op BonzaiWork, via upstream's eigen brandingcommando; vóór 'ready' blijft de naam OpenWork, zodat de bewaarde LiteLLM-keys leesbaar blijven."
tags: [branding, macos, keychain, upstream]
decision_id: kennisbank/naam-pas-na-ready
decision_status: voorlopig
sources:
  - id: readme
    resource: ../../references/readme.md
    title: "README van docs/bonzaiwork"
  - id: naam
    resource: ../../../../../../apps/bonzaiwork/src/lib/native-app-name.ts
    title: native-app-name.ts
  - id: main
    resource: ../../../../../../apps/bonzaiwork/desktop-main/main.ts
    title: "desktop-main/main.ts"
  - id: sync
    resource: ../../../../../../scripts/bonzaiwork/upstream-sync-report.mjs
    title: upstream-sync-report.mjs
generated: {by: claude-opus-5-5, at: 2026-12-04T14:25:03.558Z}
status: draft
---
# De app heet pas na 'ready' BonzaiWork

## Context

De verpakte app heet in de bundel BonzaiWork, maar upstream zet de naam bij het starten op "OpenWork"
(`app.setName` vóór 'ready', en nog eens bij whenReady). Daardoor stond "OpenWork" in de macOS-menubalk.
Electron legt de naam van het keychain-item voor `safeStorage` vast aan het eind van het laden, vóór
'ready'. Bij bestaande installaties is dat "OpenWork Safe Storage", en daarin staan de LiteLLM-keys.[^readme]

## Besluit

- De naam verandert pas na 'ready'. De UI roept op macOS upstream's eigen brandingcommando
  `__applyBrandAppName` aan met "BonzaiWork", bij het laden en nog eens als de backend klaar is.[^naam]
- In `desktop-main/main.ts` verandert niets aan de naam vóór de upstream-import; een commentaar daar
  waarschuwt ervoor.[^main]
- Geen upstream-patch: `PATCHES.md` blijft gelijk.[^readme]

## Gevolgen

- Menubalk, Over/Verberg/Stop en de venstertitel zeggen BonzaiWork. Bij het starten staat er even
  "OpenWork"; hoe lang is nog niet op een Mac gemeten.[^readme]
- Bewaarde keys blijven werken; niemand hoeft een key opnieuw in te voeren.[^readme]
- Het keychain-item en `userData` (`com.differentai.openwork`) blijven gedeeld met OpenWork. Losmaken hoort
  bij het `appId`-besluit (O4) en betekent dat elke tester de key opnieuw invoert. Zie
  [App-naam](app-naam.md).[^readme]
- Op Windows en Linux verandert de naam niet: daar herschrijft hetzelfde commando snelkoppelingen.[^naam]
- Verdwijnt het commando bij een upstream-sync, dan blijft de menubalk stil "OpenWork". De smoketest roept
  het aan,[^readme] en `upstream-sync-report.mjs` let op de bestanden waar het van afhangt.[^sync]

## Niet gekozen

- **De naam vóór 'ready' zetten** (patch op `APP_NAME`, `app.setName` in `desktop-main`): het keychain-item
  wordt "BonzaiWork Safe Storage" en elke tester verliest de opgeslagen key.[^readme]
- **Een kleine patch in `main.mjs`** die de naam ook na 'ready' uit de builder-config haalt: geen flits, wel
  een extra rij in `PATCHES.md` en een test op Windows. Kan alsnog als de flits stoort.[^readme]
- **`desktop-bootstrap.json` met `brandAppName`**: vraagt een Den-adres, slaat de eerste workspace over en
  raakt de Den-aanmelding.[^readme]

[^readme]: README, "Bevindingen voor werkstroom C" › Branding.
[^naam]: `native-app-name.ts`, `applyNativeAppName`.
[^main]: `desktop-main/main.ts`, het commentaar boven de upstream-import.
[^sync]: `upstream-sync-report.mjs`, de `WATCH`-lijst.
