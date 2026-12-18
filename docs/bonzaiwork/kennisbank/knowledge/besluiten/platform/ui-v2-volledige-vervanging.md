---
type: Decision
title: "De nieuwe UI vervangt de oude volledig, zonder flag"
description: "UI v2 vervangt de hele UI van apps/bonzaiwork; er is geen feature flag voor de oude UI, en elke oude functie heeft een nieuwe plek."
tags: [ui, ui-v2, navigatie]
decision_id: ui-v2/V2-1
decision_status: genomen
sources:
  - id: uiv2
    resource: ../../references/ui-v2.md
    title: "De nieuwe UI (v2)"
  - id: agents
    resource: ../../../../../../AGENTS.md
    title: "AGENTS.md van de repo"
generated: {by: claude-opus-5-5, at: 2026-12-04T13:58:45.091Z}
status: deprecated
---
# De nieuwe UI vervangt de oude volledig, zonder flag

> **Vervangen** door [Het ontwerpsysteem is leidend](ontwerpsysteem-leidend.md) (V3-1). Opnieuw een volledige vervanging zonder flag, nu naar het ontwerpsysteem. De tekst hieronder is de stand van vóór v3.

## Context

De UI is opnieuw gebouwd naar vijf schetsen. Schermen die niet geschetst zijn, kregen dezelfde stijl. De oude
opzet met "Vandaag" als startpagina en een pagina-bovenbalk paste daar niet meer bij.[^uiv2]

## Besluit

**Volledige vervanging.** Er is geen feature flag voor de oude UI. Niets dat werkte verdwijnt stil: elke functie
heeft een nieuwe plek.[^uiv2]

## Gevolgen

- Vandaag heet nu **Voor jou** (`#/`); de taken staan op een eigen pagina Taken. De tabel "Waar oude functies
  naartoe zijn" in de bron is de lijst van oud naar nieuw.[^uiv2]
- Oude adressen blijven werken en komen op de nieuwe plek uit: `#/vandaag`, de oude instellingen-secties en
  `#/p/:id/routines` (nu in het tabblad Updates). Dat staat in `parse` in `apps/bonzaiwork/src/lib/router.ts`.[^uiv2]
- Dit wijkt af van de regel dat zichtbare veranderingen achter een feature flag gaan.[^agents] Terug naar de oude
  UI kan dus alleen met een nieuwe release.
- Waar de schetsen afwijken van `DESIGN.md` (grotere type, steenkleurige shell met witte kaart, tabbalk in plaats
  van bovenbalk), zijn de schetsen leidend. `DESIGN.md` is niet aangepast.[^uiv2]
- [De app opent op Vandaag](../functies/vandaag-als-start.md) is hiermee vervangen. `ui-ux-overhaul.md` blijft
  staan als achtergrond.[^uiv2]

Zie [De BonzaiWork-app](../../architectuur/ui-app.md).

[^uiv2]: UI v2, inleiding, "Besluiten" (V2-1), "Schermen", "Waar oude functies naartoe zijn" en "Bewust anders dan DESIGN.md".
[^agents]: `AGENTS.md`, "Coding": wijzigingen die gebruikers zien achter een feature flag.
