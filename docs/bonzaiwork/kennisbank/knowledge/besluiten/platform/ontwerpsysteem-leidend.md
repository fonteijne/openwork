---
type: Decision
title: "Het ontwerpsysteem is leidend, als volledige vervanging zonder flag"
description: "Het ontwerpsysteem in design-system/ (een export uit Claude Design) gaat voor op ui-v2.md, DESIGN.md en de app zoals die was; de app bouwt de onderdelen zelf en verandert de map niet, behalve verzonnen namen in de voorbeelden."
tags: [ui, ui-v3, ontwerpsysteem, vormgeving]
decision_id: ui-v3/V3-1
decision_status: genomen
sources:
  - id: uiv3
    resource: ../../references/ui-v3.md
    title: "Bonzai: het ontwerpsysteem (v3)"
  - id: ds
    resource: ../../references/ontwerpsysteem.md
    title: "Het ontwerpsysteem (export uit Claude Design)"
  - id: agents
    resource: ../../../../../../AGENTS.md
    title: "AGENTS.md van de repo"
generated: {by: claude-opus-5-5, at: 2026-12-17T23:30:00.000Z}
status: draft
---
# Het ontwerpsysteem is leidend, als volledige vervanging zonder flag

## Context

Er kwam een nieuw ontwerp uit Claude Design: tokens, veertig onderdelen met hun regels en een prototype van de shell en
de sessieweergave. De eigenaar ziet het als de volgende generatie van de app.[^uiv3][^ds]

## Besluit

- **Het ontwerpsysteem is leidend.** Waar het botst met `ui-v2.md`, `DESIGN.md` of de app, wint het ontwerpsysteem
  (V3-1). Er komt geen feature flag; de bouw gaat in stappen.[^uiv3]
- **De map blijft van Claude Design.** Claude Design wordt aan `design-system/` gekoppeld; we veranderen er niets in,
  behalve verzonnen namen in de voorbeelden. Correcties en keuzes staan in `ui-v3.md` (V3-6).[^uiv3]
- **Waar de export zichzelf tegenspreekt**, gaan `tokens.css` en de README voor op de bundel en het prototype. De bundel
  is alleen naslag: de app bouwt de onderdelen zelf, met React 19, Tailwind en Base UI (V3-6).[^uiv3]

## Gevolgen

- Een gewone zin bovenaan elke kaart, de technische details eronder (V3-3).[^uiv3]
- Schermen zonder ontwerp krijgen de nieuwe onderdelen; de pagina "Design system" uit het prototype komt niet in de app
  (V3-4). Staten zonder ontwerp en onderdelen zonder documentatie maken we uit de tokens en het prototype (V3-12).[^uiv3]
- Een donker thema maken we zelf uit de tokens (V3-10). Onder 920px opent een menuknop de zijbalk; een telefoonweergave
  komt later (V3-11).[^uiv3]
- Fouten in het ontwerp lossen we op (V3-13), en op Windows en Linux staat de Gateway-pil links (V3-15).[^uiv3]
- Dit wijkt af van de regel dat zichtbare veranderingen achter een feature flag gaan, net als bij v2.[^agents] Het
  vervangt [De nieuwe UI vervangt de oude volledig, zonder flag](ui-v2-volledige-vervanging.md).

## Niet gekozen

- **De bundel uit de export in de app laden:** die gebruikt React 18 als globale variabele en 137 KB gestapelde CSS met
  de klassen van het prototype; de app heeft React 19, Tailwind en eigen onderdelen.[^ds]
- **Achter een flag uitrollen:** de eigenaar koos opnieuw voor één vervanging.[^uiv3]

[^uiv3]: `ui-v3.md`, inleiding en "Besluiten" (V3-1, V3-3, V3-4, V3-6, V3-10 tot en met V3-13, V3-15).
[^ds]: `design-system/README.md`, "Using the components"; `components/bundle.css` en `bundle.js`.
[^agents]: `AGENTS.md`, "Coding": wijzigingen die gebruikers zien achter een feature flag.
