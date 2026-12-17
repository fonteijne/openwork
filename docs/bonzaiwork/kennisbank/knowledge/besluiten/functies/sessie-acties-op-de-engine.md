---
type: Decision
title: "Wat het ontwerp vraagt en de engine niet kan: terugdraaien, vervolgberichten, verplaatsen"
description: "Undo draait alles na een punt terug en zegt dat; Review again en Update sturen een vervolgbericht; komende stappen alleen bij een takenlijst; Move to project verplaatst; Always allow geldt voor het project; inloggen bij een app in de systeembrowser; HTML in de browser van de app; app-chips uit de verbindingen van het project."
tags: [ui-v3, engine, sessies]
decision_id: ui-v3/V3-9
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
# Wat het ontwerp vraagt en de engine niet kan

## Context

Het ontwerp heeft acties die de OpenCode-engine niet zo kent: één bewerking ongedaan maken, een gegeven antwoord of
toestemming herzien, een sessie naar een ander project verplaatsen.[^ds]

## Besluit

- **Undo op een bewerking** draait alles na dat punt terug, en de app zegt dat voordat het gebeurt.[^uiv3]
- **"Review again"** na weigeren en **"Update"** na een antwoord sturen een vervolgbericht; het antwoord zelf blijft.[^uiv3]
- **Komende stappen** staan er alleen als de agent een takenlijst maakte.[^uiv3]
- **"Move to project"** verplaatst de sessie naar het andere project.[^uiv3]
- **"Always allow"** geldt voor het project; de naam tussen haakjes is de naam van het project.[^uiv3]
- **Inloggen bij een app** gaat in de browser van het systeem, met een wachtvenster in de app.[^uiv3]
- **Het tabblad Browser** is de browser in de app; HTML-bestanden openen daarin.[^uiv3]
- **App-chips** zoeken in de verbindingen van het project.[^uiv3]

## Gevolgen

- Verplaatsen en terugdraaien raken de geschiedenis van de engine; hoe dat gebouwd is, staat in `ui-v3.md` zodra
  stap 6 klaar is.
- Waar de engine een antwoord of toestemming niet laat herzien, blijft het oude antwoord in de sessie staan en volgt het
  nieuwe als bericht.

[^uiv3]: `ui-v3.md`, V3-9.
[^ds]: `design-system/components/DiffCard/README.md`, `ApprovalCard`, `ClarifyCard`, `McpChip`, `PanelTab` en het sessiemenu in het prototype.
