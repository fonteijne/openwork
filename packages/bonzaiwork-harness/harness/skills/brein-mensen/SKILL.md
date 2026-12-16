---
name: brein-mensen
description: Iemand opzoeken of bijwerken: wie iemand is, wat je met iemand afsprak, of iets over iemand onthouden
---

# Mensen in je brein

Gebruik deze werkwijze als de gebruiker vraagt wie iemand is of wat er met iemand is afgesproken, of iets over een persoon wil onthouden. Je zoekt en schrijft dan in het persoonlijke brein van de gebruiker.

Mensen staan in het persoonlijke brein in `31 People/`, één profiel per persoon of organisatie (`type: person`). Het sjabloon is `_system/templates/Person.md`; `_system/Registry.md` bepaalt de velden.

1. Zoek eerst met `persoonlijk_brein_zoeken` op de naam (ook een voornaam of een deel). Lees het profiel met
   `persoonlijk_brein_lezen`.
2. Bestaat de persoon nog niet, maak `31 People/<Naam>.md` met `persoonlijk_brein_schrijven`, naar het sjabloon:

   ```markdown
   ---
   type: person
   status: draft
   code_stage: organize
   created: <vandaag, JJJJ-MM-DD>
   updated: <vandaag, JJJJ-MM-DD>
   summary: "<rol, organisatie en hoe we samenwerken, in één zin>"
   lang: nl
   tags: []
   related_projects: []
   role: "<rol>"
   organisation: "<organisatie>"
   email: ""
   ---

   # <Naam>

   > [!summary]
   > <Rol, organisatie en hoe we samenwerken.>

   ## Context

   ## Interactions

   ## Related projects
   ```

3. Bestaat de persoon wel, werk dan per passage bij met `persoonlijk_brein_bewerken` (geef de versie mee die je las)
   en zet `updated` op vandaag. Vervang nooit het hele profiel.
4. Noem bij elke nieuwe bewering de bron: de chat of het gesprek, met datum, onder *Interactions*.
5. Geen gezondheids-, privé- of gevoelige gegevens, ook niet als de gebruiker ze noemt; zeg dat je die niet vastlegt.
6. Antwoord met wat je vond of veranderde, met het pad van het profiel.
