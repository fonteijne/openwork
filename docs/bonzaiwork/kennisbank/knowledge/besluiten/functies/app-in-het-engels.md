---
type: Decision
title: "De app is Engels, de agent spreekt Nederlands"
description: "Alles wat de app zelf zegt is Engels, ook datums en getallen; wat de agent schrijft en de gebruiker maakt blijft in de taal van de gebruiker. De agent spreekt standaard Nederlands via SOUL.md. Eén Engels woord per zaak; elke tekst blijft in copy.ts of copy/."
tags: [ui, ui-v3, copy, begrippen, taal]
decision_id: ui-v3/V3-2
decision_status: genomen
sources:
  - id: uiv3
    resource: ../../references/ui-v3.md
    title: "Bonzai: het ontwerpsysteem (v3)"
  - id: ds
    resource: ../../references/ontwerpsysteem.md
    title: "Het ontwerpsysteem (export uit Claude Design)"
generated: {by: claude-opus-5-5, at: 2026-12-18T15:18:27.295Z}
status: draft
---
# De app is Engels, de agent spreekt Nederlands

## Context

Het ontwerpsysteem zet de app in het Engels en de inhoud in de taal van de gebruiker ("Two languages, two jobs"). Het
schreef zelf ook statusregels en datums in een mengvorm.[^ds]

## Besluit

- **Alles wat de app zelf zegt is Engels**: knoppen, kopjes, meldingen, lege staten, fouten, datums en getallen.[^uiv3]
- **De agent spreekt standaard Nederlands**, via `SOUL.md` van Mijn agent; de gebruiker kan dat daar veranderen. Wat de
  agent schrijft en wat de gebruiker maakt, blijft in de taal van de gebruiker.[^uiv3]
- **Eén Engels woord per zaak**: session (een gesprek met de agent), meeting (een opname), My agent, team knowledge,
  skill (een werkwijze), Bonzai Key (de key; tot 18 december 2026 access code), Share with team (`/share`). In code, routes en docs blijven de oude
  namen.[^uiv3]
- **Elke tekst die een gebruiker ziet, staat in `copy.ts` of `copy/`**, als hele zin.[^uiv3]

## Gevolgen

- Dit vervangt de Nederlandse woorden van [Eén woord per zaak in de app](woorden-in-de-app.md); de regel over de
  tekstbestanden blijft.
- De copytests en de reviewer `ontwerp-teksten-review` toetsen Engelse teksten.
- Een zin van een backend komt ook uit `copy/`: de live- en de demo-backend geven alleen een code, en één tabel
  (`backend/errors.ts`) kiest de zin. De planner van routines bewaart waarom een run mislukte ook als code
  ([Routines](../../architectuur/routines.md)).[^uiv3]
- Het project My agent houdt op schijf de opgeslagen naam "Mijn agent" (`PERSONAL_PROJECT_NAME`, data); de app noemt
  het overal My agent, en de naam is geen instelling.[^uiv3]
- De werkwijzen van Bonzai (de commando's, de skill en de agent zelf) hebben in de app een Engelse naam en
  beschrijving uit `copy` (`copy.settings.methods`), in het `/`-menu, de pillen, de instellingen en bij My agent. De
  `description:` in hun eigen bestand blijft Nederlands: die is voor de agent. Een eigen werkwijze van de gebruiker
  houdt zijn eigen beschrijving.[^uiv3]
- **Tot na de eerste release:** de serverpakketten van de breinen en Vandaag schrijven nog enkele zinnen voor de
  gebruiker in het Nederlands; de app toont ze zoals ze komen. Beter: de server stuurt een code en de app zegt de zin.
  Op 18 december 2026 besloot de eigenaar dat die verbetering tot na de release wacht.[^uiv3]

## Niet gekozen

- **Het Nederlands van het prototype overnemen waar het dat schreef** ("Bonzai is bezig", "Stappen"): dan spreekt één
  scherm twee talen.[^ds]

[^uiv3]: `ui-v3.md`, V3-2, "Woorden", "Mijn agent op schijf", "Na de reviews van stap 4", "Nog open na stap 5" en "Na de reviews van stap 6".
[^ds]: `design-system/README.md`, "Content fundamentals".
