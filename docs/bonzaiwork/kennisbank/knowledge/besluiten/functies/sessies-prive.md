---
type: Decision
title: "Een sessie is privé; alleen /share deelt met het team"
description: "In de MVP is een sessie alleen voor de gebruiker; Everyone in project bestaat niet. Alleen /delen (in de app /share) zet gekozen notities in de gedeelde teamkennis van het project. De pil Only you is een status."
tags: [ui-v3, delen, sessies]
decision_id: ui-v3/V3-7
decision_status: genomen
sources:
  - id: uiv3
    resource: ../../references/ui-v3.md
    title: "Bonzai: het ontwerpsysteem (v3)"
  - id: routes
    resource: ../../references/ontbrekende-server-routes.md
    title: "Ontbrekende server-routes"
generated: {by: claude-opus-5-5, at: 2026-12-17T23:30:00.000Z}
status: draft
---
# Een sessie is privé; alleen /share deelt met het team

## Context

Het ontwerp laat een sessie zichtbaar maken voor "Everyone in project". Sessies staan op de Mac van de gebruiker, en
`ontbrekende-server-routes.md` liet open of een sessie ooit een eigen zichtbaarheid krijgt.[^routes][^uiv3]

## Besluit

- **Een sessie is alleen voor de gebruiker (MVP).** "Everyone in project" bestaat niet.[^uiv3]
- **Alleen `/delen` deelt**, in de Engelse app als `/share`: de gekozen notities gaan naar de gedeelde teamkennis van het
  project, zoals bij delen op verzoek (D1).[^uiv3]
- De pil "Only you" in de kop is een status. In het sessiemenu start "Share with team…" het delen.[^uiv3]

## Gevolgen

- Er komt geen zichtbaarheid per sessie en geen route daarvoor; de open vraag in `ontbrekende-server-routes.md` is
  hiermee beantwoord.[^routes]

[^uiv3]: `ui-v3.md`, V3-7.
[^routes]: Ontbrekende server-routes, "Zichtbaarheid en delen met het team".
