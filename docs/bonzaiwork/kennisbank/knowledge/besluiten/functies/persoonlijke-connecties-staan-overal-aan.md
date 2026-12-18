---
type: Decision
title: "Een persoonlijke connectie beheer je één keer en staat in elk project aan"
description: "Persoonlijke connecties beheer je één keer in My agent en staan standaard in elk project aan, ook in latere; een project zet ze alleen voor zichzelf uit. Geen schakelaar per chat, en bestaande projectconnecties blijven in hun project."
tags: [connecties, my-agent, projecten, voorstel]
decision_id: kennisbank/persoonlijke-connecties-staan-overal-aan
decision_status: genomen
sources:
  - id: spec
    resource: ../../../../specs/personal-connections/spec.md
    title: "Personal connections: specification"
  - id: schakelaar
    resource: ../../../../specs/personal-connections/release-switch.md
    title: "Personal connections: the release switch"
  - id: copy
    resource: ../../../../../../apps/bonzaiwork/src/copy.ts
    title: "copy.ts, settings.connections.personal"
generated: {by: claude-sonnet-5-5, at: 2026-12-18T20:42:36.608Z}
status: draft
---
# Een persoonlijke connectie beheer je één keer en staat in elk project aan

## Context

Wie in vijf projecten werkt, meldt zich vijf keer aan bij dezelfde dienst, en een nieuw project begint zonder. De
eigenaar besloot in de alpha-feedback van 18 december 2026 dat zulke connecties van de persoon zijn, niet van een
project.[^spec]

## Besluit

- Je voegt een persoonlijke connectie toe, meldt je aan, verbindt opnieuw, wijzigt en haalt weg op één plek: My agent →
  Connections. Je meldt je één keer aan.
- Hij staat in elk project aan, ook in projecten die je later maakt. Een project zet hem voor zichzelf uit onder
  Project settings → Access → Connections; andere projecten en de aanmelding blijven zoals ze waren. Er is geen
  schakelaar per chat: de eenheid is het project.
- Vóór het verbinden, nog voor je een dienst kiest, zegt het scherm waar de connectie komt ("Available in all your
  projects, including new ones. You can turn it off in any project’s settings.") en dat connecties die je al in een project
  hebt, daar blijven.[^copy]
- Uit betekent: de hulpmiddelen van de connectie zijn weg en een aanroep wordt geweigerd, vanaf de volgende beurt, ook in een
  chat die al open was ([Uitzetten haalt de connectie uit de engine](../platform/uitzetten-haalt-de-connectie-uit-de-engine.md)).
- Beschikbaar is niet toegestaan: elke regel die eerst vraagt, blijft gelden.
- Een bestaande projectconnectie blijft waar hij werkt. Hij wordt nooit samengevoegd omdat de namen gelijk zijn en krijgt
  nooit de aanmelding van een ander project.
- Connecties van het product zelf en door een organisatie beheerde connecties blijven buiten dit, en teamkennis blijft
  uit.[^spec]
- In het project My agent, waar je je aanmeldt, staat de schakelaar op slot: aan, met de reden. Voorlopig (OV-1).[^spec]

## Gevolgen

- Het zit achter de schakelaar `bonzaiworkPersonalConnections`, standaard uit; uit is de app als voorheen.[^schakelaar]
- Een bestaande projectconnectie "persoonlijk maken" is een later, eigen besluit: het raakt aanmelding en bereik (OV-3).
- Wie uitzet in een project, ziet de connectie daar niet meer; zijn andere projecten merken niets.

## Niet gekozen

- **Een schakelaar per chat:** nog een plek om te vergeten, en het project is de eenheid die je overziet.
- **Standaard uit, per project aanzetten:** dat is het probleem dat dit oplost; elk nieuw project begint dan weer zonder.
- **Bestaande projectconnecties automatisch omhoog tillen:** dat zou aanmelding en bereik stilletjes veranderen.

[^spec]: Specification, §2 (gewenst gedrag), §3 (niet-doelen) en §9 (open vragen).
[^schakelaar]: Release switch, de tabel en "What stays when it is off".
[^copy]: `apps/bonzaiwork/src/copy.ts`, `settings.connections.personal.reach` en `staysInProject`.
