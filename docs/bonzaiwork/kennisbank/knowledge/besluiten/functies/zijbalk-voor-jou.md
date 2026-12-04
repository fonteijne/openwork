---
type: Decision
title: "De zijbalk begint bij Voor jou"
description: "Bovenaan de zijbalk Voor jou, Taken, Projecten en Gesprekken; daaronder Vastgemaakt en Recente sessies. Sessies toont de nieuwste sessies van elk project, oudere staan in het project."
tags: [ui, ui-v2, navigatie, zijbalk]
decision_id: ui-v2/V2-3
decision_status: genomen
sources:
  - id: uiv2
    resource: ../../references/ui-v2.md
    title: "De nieuwe UI (v2)"
  - id: routes
    resource: ../../references/ontbrekende-server-routes.md
    title: "Ontbrekende server-routes"
  - id: sidebar
    resource: ../../../../../../apps/bonzaiwork/src/features/shell/sidebar.tsx
    title: sidebar.tsx
generated: {by: claude-opus-5-5, at: 2026-12-04T13:58:45.091Z}
status: draft
---
# De zijbalk begint bij Voor jou

## Context

De oude zijbalk had de projectlijst met de chats per project. In de nieuwe UI staan sessies als tabbladen bovenin
en hebben projecten een eigen pagina.[^uiv2]

## Besluit

- Bovenaan **Voor jou**, **Taken**, **Projecten** en **Gesprekken**.
- Daaronder **Vastgemaakt** (vastgemaakte projecten en sessies) en **Recente sessies**.
- Op **Sessies** staan de nieuwste sessies van elk project; oudere sessies vind je in het project zelf.[^uiv2]

## Gevolgen

- De app opent op Voor jou (`#/`); dat vervangt [De app opent op Vandaag](vandaag-als-start.md).[^uiv2]
- Voor jou, Taken en Gesprekken hebben een teller. Daarboven staan merk en zoeken (⌘K) en de knop "Nieuw gesprek"
  (⌘N); daaronder de agenda-statusregel, Instellingen en het gebruikersmenu (Jouw agent, Routines, Sneltoetsen,
  Feedback sturen, Over BonzaiWork). Het oude Help-menu zit in dat gebruikersmenu.[^uiv2]
- Recente sessies toont er hooguit 8 (`MAX_RECENT_SESSIONS` in `apps/bonzaiwork/src/features/shell/sidebar.tsx`);
  "Alles" ernaast opent Sessies (`#/sessies`).[^sidebar]
- Live is er geen route voor alle sessies over projecten heen. De app haalt per project de eerste pagina op;
  sessies die ouder zijn, ontbreken op Sessies. Faalt een project, dan meldt de zijbalk "Niet alle sessies
  geladen".[^routes]
- Onder 1024px is de zijbalk een uitschuifpaneel. Op telefoons vervangt dat de oude onderste tabbalk.[^uiv2]

Zie [De BonzaiWork-app](../../architectuur/ui-app.md).

[^uiv2]: UI v2, "Besluiten" (V2-3), "Opbouw van het venster", "Schermen" en "Waar oude functies naartoe zijn".
[^routes]: Ontbrekende server-routes, "Alle sessies over projecten heen en Vastgemaakt".
[^sidebar]: `sidebar.tsx`, `MAX_RECENT_SESSIONS`.
