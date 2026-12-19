---
type: Decision
title: "Niets wat gedeeld wordt kan bij een collega als instructie, skill of code tellen"
description: "De regel voor paden en inhoud van een deelvoorstel: alleen gewone Markdown op een veilige plek, geen onzichtbare tekens of witruimte die de kaart niet toont, geen geheimen, geen code voor Obsidian. Dezelfde regel bij het voorstel en bij het akkoord."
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
  - id: ronde7
    resource: ../../../../to-do/delen-op-verzoek-fase5/bevindingen-ronde7-server.md
    title: "Fase 5: bevindingen van de reviews op de derde oplosronde van de server"
generated: {by: claude-fable-5-2, at: 2026-12-16T02:54:20.553Z}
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
  dubbele spatie, een naam die op een sleutel lijkt): anders kan zo'n notitie van het team nooit bijgewerkt worden.
  De regels hieronder gelden altijd.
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
- Geen witruimte die de kaart niet toont, in een regel die het voorstel toevoegt of wijzigt: geen spatie of tab aan
  het eind van een regel, en geen spatie die geen gewone spatie is (een harde spatie, de smalle en brede spaties uit
  `\p{Zs}`). Een regel die het team precies zo al heeft, telt niet. De titel krijgt dezelfde regel, en daarin ook geen
  twee spaties achter elkaar.
- Geen wachtwoorden of sleutels: dezelfde geheimenscan als bij het synchroniseren, in de tekst met de regel waarop het
  staat, in de titel en in een nieuw pad. Een pad dat het team precies zo heeft, staat al in zijn geschiedenis en wordt
  niet meer op geheimen gescand.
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
- Een actie zonder kaart volgt dezelfde regel, zonder uitzondering op de padregel. De regels voor de inhoud toetsen daar
  alleen wat de actie toevoegt of wijzigt, en bij terugzetten de hele oude versie behalve witruimte aan het eind van een
  regel ([Een actie zonder kaart wacht niet](actie-zonder-kaart-wacht-niet.md)).
- De regel tegen onzichtbare tekens weigert ook gewone tekst: variatietekens bij Chinese en Japanse tekens en het lege
  brailleteken. Versoepelen als een gebruiker ertegenaan loopt, zolang de kaart blijft tonen wat een mens ziet.
- Tekens die op een ander teken lijken (een Cyrillische А voor een Latijnse A) worden niet geweigerd; een nieuw pad kan
  er zo uitzien als een bestaande map.[^afwijkingen]
- De regel voor witruimte heeft een prijs: twee spaties aan het eind van een regel (in Markdown een harde
  regelovergang) en een regel met alleen witruimte kunnen niet gedeeld worden. De AI krijgt een zin die zegt wat hij
  moet weghalen, en biedt opnieuw aan.
- Wat een mens op de kaart niet ziet en toch meegaat, blijft een bekende grens: een variatieteken na een emoji en de lijm
  tussen twee emoji die niets aan het beeld veranderen, een combinerend teken na een letter dat een lettertype niet
  toont, tabs en dubbele spaties midden in een regel, en een regel van het team met bijzondere witruimte die elders in
  de notitie terugkomt. Strenger kan alleen ten koste van gewone tekst.[^afwijkingen]

## Niet gekozen

- **Witruimte doorlaten:** op de kaart is ze niet van een gewone spatie of van niets te onderscheiden. Een sleutel die
  als spaties en tabs aan het eind van de regels was gecodeerd, kwam langs de controle op geheimen bij het team aan.
  Ook regels die het team al had, beoordelen viel af: dan is een bestaande notitie met een harde spatie niet meer aan
  te vullen.[^afwijkingen][^ronde7]
- **Alleen binnen de kopie, niet in `.git` of `.opencode`:** te weinig. Een notitie die een collega als instructie of
  skill laadt, ligt gewoon in een map die er onschuldig uitziet.[^afwijkingen]

Zie [Delen met het team](../../architectuur/delen.md).

[^afwijkingen]: Afwijkingen, P26, P32, P36, G70, G71 en G74 (fase 5).
[^ronde7]: Bevindingen ronde 7, S2.
