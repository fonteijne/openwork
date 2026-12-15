---
type: Decision
title: "Wat op de kaart staat, is wat er gaat"
description: "De kaart toont de volledige tekst van elke notitie en de auteur; de versie van het voorstel dekt beide, dus wat verandert na het tonen wordt geweigerd. De tekst is niet te bewerken."
tags: [breinen, delen, beveiliging, kaart]
decision_id: delen-op-verzoek/P24
decision_status: genomen
sources:
  - id: plan
    resource: ../../../../to-do/delen-op-verzoek.md
    title: "Delen op verzoek: van altijd synchroniseren naar /delen"
  - id: afwijkingen
    resource: ../../../../to-do/delen-op-verzoek-afwijkingen.md
    title: "Delen op verzoek: afwijkingen tijdens de bouw"
generated: {by: claude-fable-5-2, at: 2026-12-15T20:21:11.331Z}
status: draft
---
# Wat op de kaart staat, is wat er gaat

## Context

Een kaart die alleen samenvat ("3 notities") laat de gebruiker akkoord geven op iets wat hij niet las. En een
kaart die iets anders toont dan de server schrijft, is erger dan geen kaart.[^afwijkingen]

## Besluit

- De kaart toont **elke notitie met haar pad en haar hele tekst**. Een bestaande notitie toont het verschil met
  de versie van het team, met een knop voor de hele notitie. Een lange notitie is ingeklapt, nooit afgekapt, en
  "Delen" werkt pas als niets meer ingeklapt is ([Delen pas als alles gezien is](delen-pas-na-alles-gezien.md)). De
  kaart staat in de chat zelf en heeft geen sneltoetsen ([De deelkaart staat in de chat zelf](deelkaart-in-de-chat.md)).
- De tekst op de kaart zijn **precies de bytes die gaan**: regeleinden zijn genormaliseerd, de tekst eindigt op een
  regeleinde, en tekens die niets tonen of de leesrichting omdraaien komen er niet in voor, net als witruimte die de
  kaart niet toont in regels die het voorstel toevoegt of wijzigt ([De regel voor paden en inhoud](regel-voor-paden-en-inhoud.md)).
  Een verschil per regel zegt dus hetzelfde als de bytes. De tekst van het team waarmee de kaart vergelijkt, moet
  precies de versie zijn waarop het voorstel voortbouwt; een notitie van het team die geen geldige UTF-8 is, kan
  daarom niet aangevuld of vervangen worden.
- De kaart is **niet te bewerken**. Een bewerking zou iets sturen wat de controles bij het voorstel nooit zagen.
- De **versie** van een voorstel dekt de notities én de auteur op de kaart ([naam en e-mailadres](naam-en-email-op-de-kaart.md)).
  De klik stuurt die versie mee. Is het voorstel of de auteur intussen veranderd, dan weigert de server het akkoord en
  toont de kaart de nieuwe stand.
- Delen heeft **strengere grenzen** dan het gewone synchroniseren: 256 KiB per notitie, 20 notities per voorstel en
  1 MiB samen.[^afwijkingen]

## Gevolgen

- Een voorstel dat te groot is, krijgt een zin die de AI opdraagt het kleiner te maken of op te splitsen.
- Wie een grotere notitie wil delen, loopt hier tegenaan. Verruimen kan als teams ertegenaan lopen.[^afwijkingen]
- Een wijziging van de naam na het tonen maakt de kaart verouderd: de app haalt het voorstel opnieuw op.

## Niet gekozen

- **De grens van 10 MB van het synchroniseren:** te groot om op een kaart te lezen.[^afwijkingen]

Zie [Delen met het team](../../architectuur/delen.md).

[^afwijkingen]: Afwijkingen, P24, P30, P33, P36 en G79 (fase 5).
