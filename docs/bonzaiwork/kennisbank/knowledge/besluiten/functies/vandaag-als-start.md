---
type: Decision
title: "De app opent op Vandaag"
description: "Vervangen door UI v2 (V2-1, V2-3): de app opende op Vandaag; nu op Voor jou."
tags: [ui, vandaag, navigatie]
decision_id: kennisbank/vandaag-als-start
decision_status: genomen
sources:
  - id: overhaul
    resource: ../../references/ui-ux-overhaul.md
    title: "UI/UX-overhaul: Vandaag"
  - id: app
    resource: ../../references/app-readme.md
    title: "README van de BonzaiWork-app"
generated: {by: claude-opus-5-5, at: 2026-12-04T13:58:45.091Z}
status: deprecated
---
# De app opent op Vandaag

> **Vervangen** door de nieuwe UI (v2): de app opent nu op **Voor jou** (`#/`), de taken staan op Taken. Zie
> [De nieuwe UI vervangt de oude volledig](../platform/ui-v2-volledige-vervanging.md) (V2-1) en
> [De zijbalk](zijbalk-voor-jou.md) (V2-3).

## Context

Een kenniswerker denkt niet in projecten maar in *wat wacht op mij, wat loopt, wat gebeurde terwijl ik
weg was, wat deed ik vandaag*.[^overhaul]

## Besluit

- De app opent op **Vandaag** (`#/`): één composer die werk start in elk project, daaronder **Voor jou**
  (elke open beslissing, ter plekke te beantwoorden), **Bezig**, **Terwijl je weg was** en de werkdag.
- Projecten zijn containers met tabbladen; de zijbalk heeft op elk scherm dezelfde vorm.
- Focusregel: het eerste wat jou nodig heeft is het focale element; is er niets, dan de
  composer.[^overhaul]

## Gevolgen

- De projectenlijst verhuisde naar `#/projecten`.[^overhaul]
- "Voor jou" komt uit één poll (`attention.list()`, elke 10 s) in plaats van vijf klokken.[^app]
- De [persoonlijke agent](../../architectuur/persoonlijke-agent.md) voegt later ook wat van de wereld op je wacht aan
  Vandaag toe.

Zie [De BonzaiWork-app](../../architectuur/ui-app.md).

[^overhaul]: UI/UX-overhaul §2 en §3.
[^app]: App-README, "Wat de live backend doet".
