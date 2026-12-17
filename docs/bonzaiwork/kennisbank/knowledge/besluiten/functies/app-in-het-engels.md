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
generated: {by: claude-opus-5-5, at: 2026-12-17T23:30:00.000Z}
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
  skill (een werkwijze), access code (de key), Share with team (`/share`). In code, routes en docs blijven de oude
  namen.[^uiv3]
- **Elke tekst die een gebruiker ziet, staat in `copy.ts` of `copy/`**, als hele zin.[^uiv3]

## Gevolgen

- Dit vervangt de Nederlandse woorden van [Eén woord per zaak in de app](woorden-in-de-app.md); de regel over de
  tekstbestanden blijft.
- De copytests en de reviewer `ontwerp-teksten-review` toetsen Engelse teksten.

## Niet gekozen

- **Het Nederlands van het prototype overnemen waar het dat schreef** ("Bonzai is bezig", "Stappen"): dan spreekt één
  scherm twee talen.[^ds]

[^uiv3]: `ui-v3.md`, V3-2 en "Woorden".
[^ds]: `design-system/README.md`, "Content fundamentals".
