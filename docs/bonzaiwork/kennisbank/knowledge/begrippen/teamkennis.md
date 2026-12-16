---
type: Glossary Term
title: "Teamkennis"
description: "In de app de kennis van het team die een project ontvangt en waarin op verzoek gedeeld wordt: het brein van het team. In code, plan en de map _gedeeld/ heet het de gedeelde laag; kind: shared."
tags: [begrippen, breinen, teksten]
sources:
  - id: besluiten
    resource: ../../../to-do/delen-op-verzoek-fase7/besluiten.md
    title: "Fase 7: besluiten van de regie"
  - id: afwijkingen
    resource: ../../../to-do/delen-op-verzoek-afwijkingen.md
    title: "Delen op verzoek: afwijkingen tijdens de bouw"
  - id: problems
    resource: ../../../../../apps/bonzaiwork/src/copy/problems.ts
    title: "copy/problems.ts, TEAM_KNOWLEDGE"
generated: {by: claude-fable-5-2, at: 2026-12-16T20:14:47.535Z}
status: draft
---
# Teamkennis

Het woord dat de gebruiker leest voor het [brein](brein.md) van het team dat een project ontvangt: de notities, de
inhoudsopgave, de takenlijst en de werkwijzen van het team. Een project heeft teamkennis of niet ("Geen teamkennis"); met
teamkennis ontvangt het van het team en deelt het er op verzoek mee ([Delen met het team](../architectuur/delen.md)).[^besluiten]

- Het woord staat op één plek, `TEAM_KNOWLEDGE` in `copy/problems.ts`, en is een werkbesluit van fase 7 dat de eigenaar op
  16 december 2026 bevestigde als werkwoord, tot de UX-expert het definitieve woord kiest ([Eén woord per zaak in de app](../besluiten/functies/woorden-in-de-app.md)).[^problems][^afwijkingen]
- In code, tools, plannen en documenten, en in de map `_gedeeld/` van een werkmap, heet het nog **gedeelde laag**
  (`kind: "shared"`; tot fase 8 stond daar `project`, zoals een project nu iets anders is, de werkmap). De server leest een
  brein met de oude soort niet meer, zonder overgang: breinen zijn nog niet in gebruik (G37, G112).[^afwijkingen]
- Niet hetzelfde als wie een project ziet: dat is "Alleen jij" of "Met je team" ([Wie een project ziet en de teamkennis
  zijn twee dingen](../besluiten/breinen/wie-het-project-ziet-en-teamkennis.md)).

[^besluiten]: Fase 7, besluiten van de regie, C3 en C4.
[^afwijkingen]: Afwijkingen, P47 (fase 7), G37 en G112 (fase 8).
[^problems]: `apps/bonzaiwork/src/copy/problems.ts`.
