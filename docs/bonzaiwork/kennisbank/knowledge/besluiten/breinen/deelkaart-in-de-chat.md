---
type: Decision
title: "De deelkaart staat in de chat zelf, zonder sneltoetsen"
description: "De deelkaart staat na de beurten in de chat, niet in het vak onder de chat, en heeft geen sneltoetsen: akkoord kan alleen met de knop Delen onderaan de kaart, na alle notities."
tags: [breinen, delen, kaart, ui]
decision_id: delen-op-verzoek/P33
decision_status: genomen
sources:
  - id: plan
    resource: ../../../../to-do/delen-op-verzoek.md
    title: "Delen op verzoek: van altijd synchroniseren naar /delen"
  - id: afwijkingen
    resource: ../../../../to-do/delen-op-verzoek-afwijkingen.md
    title: "Delen op verzoek: afwijkingen tijdens de bouw"
generated: {by: claude-fable-5-2, at: 2026-12-15T16:13:54.482Z}
status: draft
---
# De deelkaart staat in de chat zelf, zonder sneltoetsen

## Context

De kaarten voor voorkeuren en vragen staan in het vak onder de chat en hebben sneltoetsen. Een deelkaart kan veel
langer zijn: tot twintig notities met hun hele tekst. In dat vak kreeg een lange notitie een eigen scrollbalk, en met
een sneltoets kon de gebruiker delen terwijl een notitie en de knop buiten beeld stonden. De kaart is het
akkoord.[^plan][^afwijkingen]

## Besluit

- De deelkaart staat **in de chat zelf, na de beurten**. Wie hem leest, scrollt de pagina.
- De kaart heeft **geen sneltoetsen** en neemt zelf geen focus. Akkoord kan alleen met de knop **"Delen" onderaan de
  kaart, na alle notities**.
- Staat de kaart niet in beeld (onder Bronnen), dan staat onder de chat één regel met "Bekijken en beslissen", die naar
  de kaart gaat. Er is geen tweede kaart om op te beslissen.
- De uitkomst staat als regel onder de beurt die het voorstel deed. Omdat de server een afgewezen voorstel meteen
  weggooit, onthoudt de app op het apparaat zelf dat het "Niet gedeeld" was, 24 uur lang.[^afwijkingen]

## Gevolgen

- Een deelkaart werkt anders dan de andere kaarten in de chat: geen Enter of Escape om te beslissen.
- Wie op "Delen" klikt, is langs alle notities gekomen ([Delen pas als alles gezien is](delen-pas-na-alles-gezien.md)).
- De regel "Niet gedeeld" staat alleen op het apparaat waar de gebruiker nee zei.

## Niet gekozen

- **De kaart in het vak onder de chat, zoals de andere kaarten:** een eigen scrollbalk en een knop die buiten beeld
  kan staan.
- **Sneltoetsen op de kaart:** akkoord geven op iets wat niet in beeld staat.[^afwijkingen]

Zie [Delen met het team](../../architectuur/delen.md) en [De BonzaiWork-app](../../architectuur/ui-app.md#delen-in-de-chat).

[^plan]: Plan delen op verzoek, §3.
[^afwijkingen]: Afwijkingen, P33 (fase 5).
