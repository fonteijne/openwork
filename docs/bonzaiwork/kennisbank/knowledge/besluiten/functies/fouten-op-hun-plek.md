---
type: Decision
title: "Een toast bevestigt alleen; een fout staat op haar plek"
description: "Fouten staan niet meer in een toast: een fout met een eigen plek (een kaart, een formulier) staat daar, een fout zonder eigen plek bovenaan de werkplek met de oplossing ernaast, tot je hem sluit of oplost."
tags: [ui, ui-v3, fouten, meldingen]
decision_id: kennisbank/fouten-op-hun-plek
decision_status: genomen
sources:
  - id: uiv3
    resource: ../../references/ui-v3.md
    title: "Bonzai: het ontwerpsysteem (v3)"
  - id: ds
    resource: ../../references/ontwerpsysteem.md
    title: "Het ontwerpsysteem (export uit Claude Design)"
  - id: code
    resource: ../../../../../../apps/bonzaiwork/src/components/ui/failure.tsx
    title: "failure.tsx (de melding bovenaan de werkplek)"
generated: {by: claude-opus-5-5, at: 2026-12-18T05:00:00.000Z}
status: draft
---
# Een toast bevestigt alleen; een fout staat op haar plek

## Context

In v2 meldde de app een mislukte actie in een toast: een donkere pil die na een paar seconden verdwijnt. De Toast
van het ontwerpsysteem is alleen voor bevestigingen, "never errors or anything that needs a decision".[^ds] Een fout
die vanzelf verdwijnt, neemt ook haar oplossing mee.

## Besluit

- **Een toast bevestigt alleen**, in de woorden van de knop, met Undo waar dat kan. De functie `toast()` kent geen
  toon voor fouten meer.[^uiv3]
- **Een fout met een eigen plek staat daar** (`InlineError`): een kaart van een toestemming of een vraag zegt het in
  de kaart, een formulier bij het veld.[^uiv3]
- **Een fout zonder eigen plek staat bovenaan de werkplek** (`reportFailure`), in de kleuren van ToolError (rode tint,
  het teken van gevaar) en met de oplossing ernaast. Ze blijft tot je haar sluit, de oplossing gebruikt of er een
  nieuwere komt. Een andere pagina ruimt haar op, behalve een fout die net op weg naar die pagina gemeld is.[^code]
- **Wat hier niet kan**, zoals eerst je naam invullen, staat op dezelfde plek met een slot in neutrale inkt, niet in
  rood.[^code]

## Gevolgen

- Elke foutmelding komt in het logboek van recente fouten, dat de feedback meestuurt; ook een fout in een kaart.
- Een nieuwe functie die iets laat mislukken, kiest eerst een eigen plek voor de fout; de melding bovenaan is voor wat
  er geen heeft.

## Niet gekozen

- **De toast houden en hem rood maken**: hij verdwijnt nog steeds, met de oplossing, en het ontwerp wil er geen fouten in.[^ds]
- **Elke fout bij haar knop**: een actie uit een menu dat sluit of een hook zonder scherm heeft geen plek; daarvoor is
  de melding bovenaan.[^uiv3]

[^uiv3]: `ui-v3.md`, "Meldingen (toast)" en "Fouten (stap 5)".
[^ds]: `design-system/components/Toast/README.md` en `ToolError/README.md`.
[^code]: `reportFailure`, `clearFailure` en `FailureNotice` in `src/components/ui/failure.tsx`.
