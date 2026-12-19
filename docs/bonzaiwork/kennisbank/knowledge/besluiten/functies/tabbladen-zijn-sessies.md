---
type: Decision
title: "De tabbladen bovenin zijn sessies"
description: "Open sessies staan als tabbladen in de tabbalk en blijven op dit apparaat bewaard na een herstart; het × haalt alleen het tabblad weg en archiveert niets."
tags: [ui, ui-v2, navigatie, tabbladen]
decision_id: ui-v2/V2-4
decision_status: genomen
sources:
  - id: uiv2
    resource: ../../references/ui-v2.md
    title: "De nieuwe UI (v2)"
  - id: routes
    resource: ../../references/ontbrekende-server-routes.md
    title: "Ontbrekende server-routes"
  - id: store
    resource: ../../../../../../apps/bonzaiwork/src/features/shell/tabs-store.ts
    title: tabs-store.ts
  - id: actions
    resource: ../../../../../../apps/bonzaiwork/src/features/chat/chat-actions.tsx
    title: chat-actions.tsx
generated: {by: claude-opus-5-5, at: 2026-12-04T13:58:45.091Z}
status: draft
---
# De tabbladen bovenin zijn sessies

## Context

De oude UI had een pagina-bovenbalk. De schetsen zetten bovenin een tabbalk met de open sessies, zoals in een
browser.[^uiv2]

## Besluit

De tabbladen bovenin zijn **sessies**. Ze blijven bewaard na een herstart, op dit apparaat. Het × haalt alleen het
tabblad weg: de sessie wordt niet gearchiveerd. Archiveren is een aparte actie in het sessiemenu.[^uiv2]

## Gevolgen

- De tabbladen staan in `localStorage` onder `bonzaiwork.tabs.v1`, hooguit 20 (`MAX_TABS`). Een nieuw tabblad
  boven die grens laat het meest linkse andere tabblad vallen.[^store]
- `close` in `useTabs` haalt alleen het tabblad weg, ook via ⌘⇧W.[^store] Archiveren staat in het sessiemenu
  (`apps/bonzaiwork/src/features/chat/chat-actions.tsx`), met ongedaan maken.[^actions]
- De regels zijn pure functies in `tabs-model.ts`: openen voegt achteraan toe en verschuift nooit, sluiten zegt
  waar je heen gaat (rechterbuur, anders linkerbuur). Verplaatsen kan door te slepen of met het toetsenbord.[^uiv2]
- Tabbladen gaan niet mee naar een ander apparaat; daar is een route per gebruiker voor nodig. Er is geen
  nep-synchronisatie.[^routes]
- Rechts in de tabbalk staat de Bonzai Gateway-pil; links de knop voor de zijbalk en terug en vooruit. Er is geen
  pagina-bovenbalk meer.[^uiv2]

Zie [De BonzaiWork-app](../../architectuur/ui-app.md).

[^uiv2]: UI v2, "Besluiten" (V2-4), "Opbouw van het venster", "Code" en "Bewust anders dan DESIGN.md".
[^routes]: Ontbrekende server-routes, "Open sessietabs tussen apparaten".
[^store]: `tabs-store.ts`: `TABS_KEY`, `useTabs` en `MAX_TABS` uit `tabs-model.ts`.
[^actions]: `chat-actions.tsx`, `setArchived` (melding met ongedaan maken).
