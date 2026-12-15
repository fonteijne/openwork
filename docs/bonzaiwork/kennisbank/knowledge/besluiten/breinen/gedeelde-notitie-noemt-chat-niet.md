---
type: Decision
title: "Een gedeelde notitie noemt de chat nergens als bron"
description: "Wat naar het team gaat heet naar de titel op de kaart, niet naar de chat, en een notitie verwijst nergens naar de chat, ook niet met een datum. Een veld dat het team eist maar waarvoor geen notitie bestaat, blijft leeg."
tags: [breinen, delen, privacy]
decision_id: delen-op-verzoek/P23
decision_status: genomen
sources:
  - id: plan
    resource: ../../../../to-do/delen-op-verzoek.md
    title: "Delen op verzoek: van altijd synchroniseren naar /delen"
  - id: afwijkingen
    resource: ../../../../to-do/delen-op-verzoek-afwijkingen.md
    title: "Delen op verzoek: afwijkingen tijdens de bouw"
generated: {by: claude-fable-5-2, at: 2026-12-15T13:37:44.164Z}
status: draft
---
# Een gedeelde notitie noemt de chat nergens als bron

## Context

Het plan legde wat naar het team gaat vast "met de naam van de sessie", en het eerste commando noemde als bron "het
gesprek met zijn datum". Maar de titel van een chat kan precies het gevoelige onderwerp noemen dat de gebruiker niet
wilde delen, en de gebruiker ziet hem bij het delen niet. De chat zelf staat niet in de gedeelde laag en bevat juist
wat niet gekozen is. De lektoets meldde de verwijzing naar de chat als twijfel, en later als lek
([De lektoets](../../architectuur/lektoets.md)).[^afwijkingen]

## Besluit

- Wat naar het team gaat, heet naar de **titel die de AI voorstelt en die op de kaart staat**. Er komt geen chat-id en geen
  kenmerk van de chat in de geschiedenis van het team (P23).
- Een gedeelde notitie **noemt de chat nergens als bron**: niet met zijn titel, niet met alleen de dag of het moment
  ("de stand van 3 mei", "zoals vandaag besproken"). Een datum van het gekozene zelf (een overleg, een deadline) of van de
  notitie blijft staan.
- Een veld dat de regels van het team verplicht stellen maar waarvoor in de gedeelde laag geen notitie bestaat, blijft
  leeg. De regels van het team eisen het veld, niet dat het gevuld is, zolang de notitie een voorstel is (P28).[^afwijkingen]

## Gevolgen

- Een collega kan niet zien uit welke chat een notitie komt, en dus ook niet dat er iets bij weggelaten is.
- De bron van een notitie is wat de notitie zelf zegt, niet het gesprek.

## Niet gekozen

- **De titel van de chat als onderwerp:** hij kan het gevoelige onderwerp noemen.
- **Alleen de datum van de chat als bron:** ook een datum verraadt dat er een gesprek was, en waarover.[^afwijkingen]

Zie [Delen met het team](../../architectuur/delen.md).

[^afwijkingen]: Afwijkingen, P23 en P28 (fase 5).
