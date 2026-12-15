---
type: Decision
title: "Niets wat gedeeld wordt kan bij een collega als instructie, skill of code tellen"
description: "De regel voor paden en inhoud van een deelvoorstel: alleen gewone Markdown op een veilige plek, geen onzichtbare tekens, geen geheimen, geen code voor Obsidian. Dezelfde regel bij het voorstel en bij het akkoord."
tags: [breinen, delen, beveiliging]
decision_id: delen-op-verzoek/P26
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
# Niets wat gedeeld wordt kan bij een collega als instructie, skill of code tellen

## Context

Wat BonzaiWork naar het team schrijft, wordt door collega's gelezen en door hun AI geladen. Een notitie op de verkeerde
plek kan daar een instructie, skill, commando of stuk code worden. Fase 4 liet zien hoeveel wegen daarnaartoe
bestaan ([Uit de gedeelde laag laadt alleen tekst](alleen-tekst-uit-de-gedeelde-laag.md)); delen is dezelfde grens van de
andere kant.[^afwijkingen]

## Besluit

Een notitie mag alleen naar het team als ze aan alles hieronder voldoet. Dezelfde regel geldt bij het voorstel en
opnieuw bij het akkoord, op wat er werkelijk geschreven wordt.

**Het pad.**[^afwijkingen]

- Alleen gewone Markdown, in één vorm die op elk systeem dezelfde is.
- Een **nieuw** pad volgt de regel voor mapnamen van projecten in elk deel en is hoogstens 200 bytes. Een pad dat
  **precies zo** bij het team bestaat, mag bijgewerkt worden zonder die regel en die lengte (een lange naam, een
  dubbele spatie): anders kan zo'n notitie van het team nooit bijgewerkt worden. De regels hieronder gelden altijd.
- Geen map van de engine, van Obsidian of van de app, en geen verborgen naam (een deel dat met een punt begint).
- Geen `AGENTS.md`, `CLAUDE.md` of `CONTEXT.md`, op welke diepte ook.
- Niet in `HARNESS/`, de werkwijzen van het team.
- In `_system/` alleen `Index.md`.
- Een naam die alleen in hoofdletters of vorm verschilt van wat het team al heeft, wordt geweigerd: dat zijn voor
  sommige systemen dezelfde bestanden.
- Twee notities op één pad in een voorstel kan niet.

**De inhoud.**

- Geen tekens die niets tonen of de leesrichting omdraaien. Dat geldt ook voor variatietekens en andere tekens die
  niets tonen, zoals het lege brailleteken. Een variatieteken na een emoji mag, en in de tekst de lijm in samengestelde
  emoji. In een pad ook geen combinerend teken dat niets zichtbaar toevoegt. Staat zo'n teken in een regel die het
  team al had, dan zegt de zin dat een collega het daar moet weghalen (`hidden_characters`).
- Geen wachtwoorden of sleutels: dezelfde geheimenscan als bij het synchroniseren, met de regel waarop het staat.
- Geen code die een plug-in van Obsidian bij een collega uitvoert (een codeblok `dataviewjs`, een inline `$=` of een
  `<% … %>` van Templater).
- Binnen de grenzen van [Wat op de kaart staat, is wat er gaat](kaart-toont-wat-er-gaat.md).

Een geweigerde notitie krijgt een zin die de AI opdraagt wat hij kan oplossen (een ander pad, een notitie opsplitsen,
een teken of geheim weghalen) en anders de gebruiker te vertellen waarom het niet lukt.

## Gevolgen

- Wie de werkwijzen of instructies van het team wil wijzigen, doet dat buiten BonzaiWork. Oppakken als teams dat via
  de app willen.[^afwijkingen]
- Een notitie met een plug-in voor Obsidian die al in het team staat en waaraan wordt toegevoegd, is van het team;
  alleen eigen tekst wordt hierop gecontroleerd.
- Er is één bron voor de regel. Een tweede lijst die kan uiteenlopen was in fase 4 telkens de oorzaak van een opening.
- De regel tegen onzichtbare tekens weigert ook gewone tekst: variatietekens bij Chinese en Japanse tekens en het lege
  brailleteken. Versoepelen als een gebruiker ertegenaan loopt, zolang de kaart blijft tonen wat een mens ziet.
- Tekens die op een ander teken lijken (een Cyrillische А voor een Latijnse A) worden niet geweigerd; een nieuw pad kan
  er zo uitzien als een bestaande map.[^afwijkingen]

## Niet gekozen

- **Alleen binnen de kopie, niet in `.git` of `.opencode`:** te weinig. Een notitie die een collega als instructie of
  skill laadt, ligt gewoon in een map die er onschuldig uitziet.[^afwijkingen]

Zie [Delen met het team](../../architectuur/delen.md).

[^afwijkingen]: Afwijkingen, P26, P32, G70 en G71 (fase 5).
