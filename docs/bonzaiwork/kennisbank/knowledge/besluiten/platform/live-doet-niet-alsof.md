---
type: Decision
title: "Demo werkt volledig, live doet nooit alsof"
description: "De demo laat alles zien met voorbeelddata; live staat een functie zonder server-route zichtbaar op slot met de reden, gestuurd door capabilities in backend/types.ts."
tags: [ui, ui-v2, backend, capabilities]
decision_id: ui-v2/V2-6
decision_status: genomen
sources:
  - id: uiv2
    resource: ../../references/ui-v2.md
    title: "De nieuwe UI (v2)"
  - id: routes
    resource: ../../references/ontbrekende-server-routes.md
    title: "Ontbrekende server-routes"
  - id: types
    resource: ../../../../../../apps/bonzaiwork/src/backend/types.ts
    title: backend/types.ts
generated: {by: claude-opus-5-5, at: 2026-12-04T13:58:45.091Z}
status: draft
---
# Demo werkt volledig, live doet nooit alsof

## Context

De schetsen tonen functies die de OpenWork-server nog niet kan leveren: gesprekken, leden, delen met het team,
links op de server en meer.[^routes]

## Besluit

De **demo** werkt volledig met voorbeelddata. **Live** doet de app nooit alsof iets werkt: een functie zonder
route staat zichtbaar op slot, met de reden (DESIGN P4).[^uiv2]

## Gevolgen

- `Capabilities` in `apps/bonzaiwork/src/backend/types.ts` kreeg `recordings`, `members` en `sharing` (aan of uit)
  en `links` (`"server"`, `"device"` of uit).[^types][^uiv2]
- De demo zet ze allemaal aan (`backend/demo/index.ts`), met de voorbeelddata vooral in `backend/demo/extras.ts`.
  Live staan `recordings`, `members` en `sharing` uit, en `links` is `"device"` zolang `/bonzaiwork/projects` er
  niet is (`backend/live/index.ts`).[^routes]
- Live antwoordt eerlijk leeg of met de fout `unsupported`, nooit met nepdata (`backend/live/extras.ts`). Een
  project is live altijd `"private"`; een meegestuurde `visibility` wordt genegeerd.[^routes]
- Wat de app uit bestaande routes kan afleiden, leidt hij af (bronnen uit tool-stappen, de Updates-feed). Wat daar
  aan ontbreekt en welke route nodig is, staat per functie in de bron.[^routes]
- Zelfde lijn als metadata per apparaat in [Project is een workspace](project-is-workspace.md).

Zie [De BonzaiWork-app](../../architectuur/ui-app.md).

[^uiv2]: UI v2, "Besluiten" (V2-6) en "Code".
[^routes]: Ontbrekende server-routes, spelregels, overzicht en de secties per functie.
[^types]: `backend/types.ts`, type `Capabilities`.
