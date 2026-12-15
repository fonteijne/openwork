---
type: Decision
title: "Wat niet gekozen is, bestaat niet voor de notities, en de AI leest na als een collega"
description: "Het commando laat de AI schrijven alsof het niet gekozene nooit besproken is, en elke notitie nalezen als een collega die alleen die notities krijgt; wat iets verraadt gaat weg, ook als het gekozen was."
tags: [breinen, delen, privacy, commando]
decision_id: delen-op-verzoek/P29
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
# Wat niet gekozen is, bestaat niet voor de notities, en de AI leest na als een collega

## Context

De gebruiker kiest wat er gaat, maar de AI schrijft de notities, uit een gesprek waarin ook staat wat niet gekozen is.
Dat niet-gekozene kan langs omwegen in een notitie komen: afgezwakt ("om persoonlijke redenen"), als verwijzing ("zie
het gesprek over …"), of als gevolgtrekking: een naam die in een lijst ontbreekt, een totaal dat niet optelt, een reden
bij een besluit.[^afwijkingen]

## Besluit

Het commando `/delen` (`delen.md`) zegt de AI twee dingen:[^afwijkingen]

1. **Wat niet gekozen is, bestaat voor deze notities niet.** Elke notitie wordt opgebouwd uit de gekozen onderdelen, niet
   uit het gesprek min de rest: van elk onderdeel komt wat de gekozen optie of het antwoord noemt, en niets meer.
   Het niet-gekozene staat er in geen enkele vorm in: niet letterlijk, samengevat, omschreven of afgezwakt, niet als
   verwijzing, niet als naam van een bestand of chat, en niet in de titel, het pad of een veld.
2. **Daarna leest de AI elke notitie als een collega** die alleen deze notities krijgt, ook een collega over wie het
   niet-gekozene gaat. Kan die er iets uit afleiden of gaan vermoeden, uit wat er staat of juist ontbreekt, dan
   haalt de AI weg wat het verraadt, **ook als het gekozen was**, en zegt hij dat na het aanbieden. Wat hij weghaalt,
   is vanaf dan niet gekozen en gaat overal weg.

## Gevolgen

- Soms staat iets wat de gebruiker koos pas na een tweede vraag op de kaart. In de eerste ronde van de lektoets
  verraadde een gekozen tabel een onderwerp dat niet gekozen was. In fase 8 met echte gebruikers kijken of die
  tweede vraag te volgen is.[^afwijkingen]
- Of dit werkt, toetst [De lektoets](../../architectuur/lektoets.md). Die toetst het commando met de modellen van de
  bouw; de kaart met de volledige tekst blijft de laatste controle.

## Niet gekozen

- **Afzwakken of verwijzen:** "om persoonlijke redenen" of "zie het gesprek over …" verraadt dat er iets was, en waarover.[^afwijkingen]

Zie [Delen met het team](../../architectuur/delen.md).

[^afwijkingen]: Afwijkingen, P29 (fase 5).
