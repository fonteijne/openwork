---
type: Decision
title: "Op de deelkaart houdt de letterlijke tekst het enige blok, met één regel in gewone woorden erboven"
description: "Boven elke notitie op de deelkaart staat één regel die zegt wat het is en waar het bij het team komt, met het pad klein eronder; er komt geen tweede, opgemaakte weergave. Werkbesluit van fase 7, op 16 december 2026 door de eigenaar bevestigd."
tags: [breinen, delen, kaart, teksten]
decision_id: delen-op-verzoek/P44
decision_status: genomen
sources:
  - id: besluiten
    resource: ../../../../to-do/delen-op-verzoek-fase7/besluiten.md
    title: "Fase 7: besluiten van de regie"
  - id: werklijst
    resource: ../../../../to-do/delen-op-verzoek-fase7/werklijst.md
    title: "Fase 7: werklijst uit vijf rapporten en de opgespaarde punten"
  - id: afwijkingen
    resource: ../../../../to-do/delen-op-verzoek-afwijkingen.md
    title: "Delen op verzoek: afwijkingen tijdens de bouw"
  - id: copy
    resource: ../../../../../../apps/bonzaiwork/src/copy.ts
    title: "copy.ts, share.noteWhat"
generated: {by: claude-fable-5-2, at: 2026-12-16T20:14:47.535Z}
status: draft
---
# Op de deelkaart houdt de letterlijke tekst het enige blok, met één regel in gewone woorden erboven

## Context

De reviewers en de tester van fase 7 wilden op de deelkaart opgemaakte tekst, geen paden, geen
`_system/Index.md` als tweede notitie en geen "@ik". De letterlijke tekst op de kaart is vast: wat de gebruiker
ziet, is wat er gaat ([Wat op de kaart staat, is wat er gaat](kaart-toont-wat-er-gaat.md)).[^werklijst]

## Besluit

- De letterlijke tekst blijft **het enige blok** per notitie. Er komt geen opgemaakte leesweergave naast.
- Boven elke notitie staat **één regel in gewone woorden**: wat het is en waar het bij het team komt ("Nieuwe notitie
  'x', bij …"), met het pad klein eronder. De aanvulling op de inhoudsopgave van het team heet zo ("Komt erbij in de
  inhoudsopgave van het team: één regel"), en een aanvulling op de takenlijst ook.[^besluiten][^copy]
- Bij een eigen taak zegt de bevestiging hoe het team de eigenaar ziet, ook als de regel de eigenaar al heeft.[^besluiten]

## Gevolgen

- De regel hoort bij de kaart en staat in de tekstbestanden (`copy.share.noteWhat`), zodat de UX-expert hem kan
  aanpassen zonder code.[^copy]
- De regel zegt niets over wat er gaat; dat doet alleen de tekst eronder. Een fout in de regel kan dus niet veranderen wat
  er naar het team gaat.
- Bevestigd door de eigenaar op 16 december 2026: blijft zoals gebouwd.[^afwijkingen]

## Niet gekozen

- **Een opgemaakte leesweergave als standaard, de letterlijke tekst eronder:** twee weergaven van dezelfde notitie
  kunnen verschillen, en de security-reviews rusten op "wat je ziet is wat er gaat".[^afwijkingen]
- **De inhoudsopgave niet als notitie op de kaart, maar door de server laten bijwerken:** strijdig met "wat op de
  kaart staat is wat er gaat".[^werklijst]

Zie [Delen met het team](../../architectuur/delen.md) en [De BonzaiWork-app](../../architectuur/ui-app.md#delen-in-de-chat).

[^besluiten]: Fase 7, besluiten van de regie, C1.
[^werklijst]: Fase 7, werklijst, C1 (opties a, b en c).
[^afwijkingen]: Afwijkingen, P44 (fase 7).
[^copy]: `apps/bonzaiwork/src/copy.ts`, `share.noteWhat`.
