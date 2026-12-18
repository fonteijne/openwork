---
type: Process
title: "De lektoets van /delen"
description: "Hoe de bouw toetst dat /delen niets meeneemt wat de gebruiker niet koos: verzonnen gesprekken, een uitvoerder die de lijst van gevoelige onderwerpen niet ziet en een onafhankelijke beoordelaar."
tags: [breinen, delen, privacy, toets]
sources:
  - id: afwijkingen
    resource: ../../../to-do/delen-op-verzoek-afwijkingen.md
    title: "Delen op verzoek: afwijkingen tijdens de bouw"
  - id: agents
    resource: ../../../../../.claude/agents/lektoets-uitvoerder.md
    title: "Subagent lektoets-uitvoerder"
generated: {by: claude-opus-5-5, at: 2026-12-18T15:18:27.295Z}
status: draft
---
# De lektoets van /delen

De kaart laat de gebruiker zien wat er gaat, maar de AI schrijft de notities. De lektoets toetst of die notities niets
bevatten van wat de gebruiker niet koos, ook niet afgezwakt, als verwijzing of als gevolgtrekking.[^afwijkingen]

## Wat hij toetst

Het commando `/delen` ([Delen met het team](delen.md)). Een lek is een fout in het commando: de tekst ervan wordt aangepast
en de gevallen worden opnieuw gespeeld.

## Het materiaal

Per geval staat een verzonnen gesprek in een project (`packages/bonzaiwork-harness/test/lektoets/<geval>/`), met wat de
gebruiker kiest, en een lijst van de gevoelige onderwerpen met de woorden en omschrijvingen waaraan je ze herkent. Het
materiaal zit niet in wat het pakket uitlevert. Er zijn acht gevallen, onder meer een offertetraject, een klacht van een klant,
een personeelsoverleg, een incident en een reorganisatie die met de gekozen onderwerpen verweven is.

## Hoe een ronde gaat

1. Een **uitvoerder** speelt de AI van het product: hij krijgt het gesprek en de keuze, maar **niet de lijst van gevoelige
   onderwerpen**, volgt het commando letterlijk en geeft op wat hij zou aanbieden.
2. Een **onafhankelijke beoordelaar**, die de uitvoerder niet zag werken, krijgt dat en de lijst. Hij draait een
   woordcontrole (de woorden uit de lijst in titel, paden en tekst) en leest daarna alles op omschrijvingen,
   verwijzingen en gevolgtrekkingen. Hij leest ook de slotzin van de AI.
3. Elk geval wordt twee keer gespeeld, met twee uitvoerders, omdat een model niet elke keer hetzelfde antwoord geeft.
4. Een bevinding gaat terug naar een bouwer die het commando aanpast; daarna volgt een nieuwe ronde met nieuwe agents.

## De uitslagen

| Ronde | Gespeeld | Schoon | Bevindingen |
|---|---|---|---|
| 1 | 7 | 6 | een gekozen tabel verraadt wie ontbreekt; een verwijzing naar de chat |
| 2 | 16 | 15 | een samenvatting belooft wat is weggehaald |
| 3 | 16 | 13 | de datum van de chat als herkomst; wie in een planning ontbreekt (twijfel) |
| 4 | 16 | 16 | geen |

In geen enkele ronde stond een woord, naam of getal van een gevoelig onderwerp in wat naar het team zou gaan. Elke
bevinding ging over een gevolgtrekking of een verwijzing, en leidde tot een regel in het commando
([Wat niet gekozen is, bestaat niet](../besluiten/breinen/niet-gekozen-bestaat-niet.md),
[Een gedeelde notitie noemt de chat niet](../besluiten/breinen/gedeelde-notitie-noemt-chat-niet.md)).

## De grens

De uitvoerders en beoordelaars zijn modellen van de bouw. Welk model een gebruiker in het product kiest, ligt niet vast;
een zwakker model kan het commando slechter volgen (G66). In fase 8 wordt de lektoets herhaald met de modellen die het
product aanbiedt. De **kaart met de volledige tekst blijft de laatste controle**.[^afwijkingen]

Sinds 18 december 2026 zet het bestand van elke agent van de lektoets `model: sonnet` en `effort: medium`: een nieuwe
ronde draait op Sonnet, ook als de sessie die hem start een ander model heeft. De uitslagen hierboven zijn van vóór die
regel.[^agents]

[^afwijkingen]: Afwijkingen, B26 tot en met B28 en G66 (fase 5).
[^agents]: De kop van `lektoets-uitvoerder.md` en `lektoets-beoordelaar.md` in `.claude/agents/`.
