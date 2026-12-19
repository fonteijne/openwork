---
type: Decision
title: "Het persoonlijke brein schrijft nooit naar het brein van het team, behalve via delen"
description: "Wat waar hoort bleef gelijk (teamkennis bij het team, voorkeuren bij het persoonlijke brein), maar naar het team gaat iets alleen met /delen en een klik; de AI schrijft er nooit zelf in. Volgt §5.1 van het breinenplan op."
tags: [breinen, delen, privacy]
decision_id: project-breinen/5.1
decision_status: genomen
sources:
  - id: breinen
    resource: ../../references/project-breinen-plan.md
    title: "Project-breinen: implementatieplan"
  - id: plan
    resource: ../../../../to-do/delen-op-verzoek.md
    title: "Delen op verzoek: van altijd synchroniseren naar /delen"
  - id: afwijkingen
    resource: ../../../../to-do/delen-op-verzoek-afwijkingen.md
    title: "Delen op verzoek: afwijkingen tijdens de bouw"
status: draft
generated: {by: claude-fable-5-2, at: 2026-12-16T20:14:47.535Z}
---
# Het persoonlijke brein schrijft nooit naar het brein van het team, behalve via delen

## Context

§5.1 van het breinenplan zei: teamkennis hoort in het projectbrein, persoonlijke voorkeuren en eigen werkwijzen in het
persoonlijke brein, en het persoonlijke brein schrijft nooit naar een projectbrein en omgekeerd. In dat model was een
project zelf het brein van het team en legde BonzaiWork er na elke beurt in vast.[^breinen]

## Besluit

- **Het scheiden blijft**, maar de lagen zijn anders: alles wat in een sessie ontstaat staat in het persoonlijke brein
  (de werkmap van het project) en is vanzelf privé. Het brein van het team is een gedeelde laag die alleen
  ontvangt.[^plan]
- **Naar het team gaat iets alleen na een handeling van de gebruiker**: een klik op de deelkaart van `/delen`, of een
  van de drie acties zonder kaart. De server schrijft het dan als volwaardige notitie in de gedeelde laag, legt vast
  en verstuurt. De AI doet geen git en schrijft niet zelf in de gedeelde laag ([Delen met het team](../../architectuur/delen.md)).[^plan][^afwijkingen]
- **Uit de gedeelde laag laadt alleen tekst**, en de sessie leest haar via `_gedeeld`
  ([Alleen tekst uit de gedeelde laag](alleen-tekst-uit-de-gedeelde-laag.md)).

## Gevolgen

- Er is geen "bij twijfel vraagt de AI het" meer voor teamkennis: de AI stelt voor met `brein_delen`, de gebruiker beslist
  ([De AI deelt niets zonder kaart](ai-deelt-niets-zonder-kaart.md)).
- Het persoonlijke brein houdt zijn eigen geschiedenis en synchronisatie ([Per beurt vastleggen en versturen](per-beurt-vastleggen.md)).

Zie [Delen op verzoek](delen-op-verzoek.md).

[^breinen]: Breinenplan §5.1, "Wat waar hoort".
[^plan]: Plan delen op verzoek, §3a, §9 (V0 en V3) en §9a K.
[^afwijkingen]: Afwijkingen, P22 (fase 5), P40 en P41 (fase 6).
