---
type: Decision
title: "Wat het ontwerp vraagt en de engine niet kan: terugdraaien, vervolgberichten, verplaatsen"
description: "Undo draait alles na een punt terug en zegt dat; Review again en Update sturen een vervolgbericht; komende stappen alleen bij een takenlijst; Move to project verplaatst; Always allow geldt voor het project; elke aanmeldpagina in de systeembrowser; HTML in de browser van de app; app-chips uit de verbindingen van het project."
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
  - id: code
    resource: ../../../../../../apps/bonzaiwork/src/features/chat/chat-view.tsx
    title: "De sessie in de app (chat-view.tsx)"
generated: {by: claude-opus-5-5, at: 2026-12-18T15:18:27.295Z}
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
- **Inloggen bij een app** gaat in de browser van het systeem, met een wachtvenster in de app. Dat geldt voor elke
  aanmeldpagina, ook als weblinks later in de browser van de app openen: een aanmeldpagina opent nooit in BonzaiWork
  zelf.[^uiv3]
- **Het tabblad Browser** is de browser in de app; HTML-bestanden openen daarin.[^uiv3]
- **App-chips** zoeken in de verbindingen van het project.[^uiv3]

## Gevolgen

- Waar de engine een antwoord of toestemming niet laat herzien, blijft het oude antwoord in de sessie staan en volgt het
  nieuwe als bericht.
- **Undo** op een wijziging draait de sessie terug vanaf het bericht met die wijziging, want de engine draait per
  bericht terug. Eerst vraagt de app of dat mag, en de vraag noemt dat alles daarna ook teruggaat, ook latere
  wijzigingen aan bestanden; de melding erna biedt Restore. Undo staat er pas als de beurt klaar is.[^uiv3][^code]
- **Review again en Update** staan als regel onder de beurt waarin beslist is. De engine houdt geen spoor bij waaruit
  de app de kaart kan terugbouwen: een beantwoorde vraag is een verborgen stap, een weigering alleen een fout op haar
  stap. Daarom bewaart de app de beslissingen per sessie op dit apparaat (`decision-log.ts`). Review again stuurt
  meteen een vervolgbericht dat de agent vraagt het opnieuw te vragen; Update zet "About “<vraag>”: " in de composer,
  zodat het vervolgbericht van de gebruiker het nieuwe antwoord geeft.[^uiv3]
- **De browser in de app** opent HTML-bestanden van het project in het tabblad Browser van het zijpaneel, in een
  sandbox met een eigen oorsprong: de scripts van de pagina werken, maar bereiken niets van de app (geen cookies,
  opslag of venster). De pagina is werk van de agent en dus niet te vertrouwen.[^uiv3]
- **Nog niet gebouwd:** Move to project, want de engine heeft geen route om een sessie naar een andere map te
  verplaatsen, en een verplaatsing alleen in de app laat de agent in de map en met de key van het oude project werken.
  Tot de engine het kan, toont Move to de groepen. Zolang er geen opzet is voor hoe het verplaatsen werkt, biedt de
  app Move to project nergens aan (de eigenaar, 18 december 2026). Een weblink opent nog in de browser van het systeem: een willekeurige
  website laadt niet in een frame in de app; daarvoor is een browservenster in de desktop-shell nodig.[^uiv3]

[^uiv3]: `ui-v3.md`, V3-9, "Gedrag op de engine (stap 6)" en "Nog open na stap 6".
[^code]: `revert` en de `ConfirmDialog` van Undo in `chat-view.tsx`; de engine draait terug met `revert/stage` per bericht.
[^ds]: `design-system/components/DiffCard/README.md`, `ApprovalCard`, `ClarifyCard`, `McpChip`, `PanelTab` en het sessiemenu in het prototype.
