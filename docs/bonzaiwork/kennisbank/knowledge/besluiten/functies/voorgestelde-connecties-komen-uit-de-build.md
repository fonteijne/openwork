---
type: Decision
title: "De voorgestelde connecties komen uit de build, niet uit de repo"
description: "Wat Add connection voorstelt, is een instelling van de build (BONZAIWORK_SUGGESTED_CONNECTIONS): vaste adressen van het team zelf, ingebakken zoals de LiteLLM-URL. De openbare repo bevat er geen; de vijf oude voorstellen zijn weg."
tags: [connecties, build, vertrouwelijkheid, instellingen, voorstel]
decision_id: kennisbank/voorgestelde-connecties-komen-uit-de-build
decision_status: voorlopig
sources:
  - id: spec
    resource: ../../../../specs/personal-connections/spec.md
    title: "Personal connections: specification"
  - id: plan
    resource: ../../../../specs/personal-connections/plan.md
    title: "Personal connections: plan"
  - id: suggesties
    resource: ../../../../../../packages/bonzaiwork-connections/src/suggestions.ts
    title: "suggestions.ts: de voorgestelde connecties uit de build"
status: draft
generated: {by: claude-sonnet-5-5, at: 2026-12-19T07:57:34.557Z}
---
# De voorgestelde connecties komen uit de build, niet uit de repo

## Context

Het scherm *Add connection* stelde vijf diensten voor uit een lijst in de broncode. Die worden niet ondersteund. De eigenaar
wil dat het scherm voortaan een vaste lijst van het team zelf voorstelt: één tik voegt een connectie toe met een vast adres,
daarna meldt de gebruiker zich aan met de knop op de rij.[^spec] De adressen zijn van het team zelf en deze repo is openbaar.

## Besluit

- De lijst is een **instelling van de build**: `BONZAIWORK_SUGGESTED_CONNECTIONS`, een JSON-lijst van `{ name, label, url }`. De
  build controleert hem, bakt hem in `build-config.json` en de desktop-start geeft hem aan de server; die stuurt hem mee met
  de capabilities. Hetzelfde patroon als de LiteLLM-URL
  ([LiteLLM-URL in de build](../platform/litellm-url-ingebakken.md)); hij staat in het
  [bouwbestand buiten de repo](../platform/bouwinstellingen-in-een-bestand.md), naast de LiteLLM-URL.[^plan]
- **Geen echt adres in de repo, de tests of de schermafbeeldingen**: die gebruiken verzonnen `example.test`-adressen.
- Een onbruikbare regel laat de build stoppen en wordt op de server weggelaten; in het logboek staat alleen hoeveel.
- De lijst staat los van de schakelaar `bonzaiworkPersonalConnections`: hij is ook de lijst van *Add connection* in een
  project.[^suggesties]

## Gevolgen

- Zonder lijst vraagt het scherm om een naam en een adres. Een connectie die onder een oude voorgestelde naam is toegevoegd
  (`notion`, `linear`, `github`, `atlassian`, `hubspot`) behoudt haar naam.[^plan]
- Een build met een andere lijst is een andere build; de eigenaar zet de echte lijst in het bouwbestand op de eigen machine (`~/.config/bonzaiwork/build.env`).
- Voorlopig: de **manier** (een bouwinstelling) is een ontwerpkeuze om geen adressen te publiceren; de eigenaar bepaalde
  **wat** er voorgesteld wordt en dat de adressen vast zijn.

## Niet gekozen

- **De adressen in de broncode:** de repo is openbaar en een gepubliceerd adres is niet terug te halen.
- **Een bestand naast de app dat de gebruiker kan aanpassen:** de adressen horen bij de installatie, niet bij de persoon.

[^spec]: Specification, §2 punt 10 en AC-19.
[^plan]: Plan, §2.8 (de voorgestelde connecties) en §3 (niet gekozen).
[^suggesties]: `packages/bonzaiwork-connections/src/suggestions.ts`.
