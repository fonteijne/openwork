---
type: Decision
title: "Delen kan niet op engine v1, omdat hij niet meestuurt uit welke chat een aanroep komt"
description: "brein_delen werkt alleen als de engine de chat meestuurt met de aanroep. Engine v2 doet dat; v1 niet, dus daar weigert het hulpmiddel met een zin en raadt de server niet uit welke chat het komt."
tags: [breinen, delen, engine]
decision_id: delen-op-verzoek/G64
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
# Delen kan niet op engine v1, omdat hij niet meestuurt uit welke chat een aanroep komt

## Context

Een voorstel hoort bij een chat en een project, en de kaart verschijnt in die chat. De AI mag dat niet zelf opgeven:
dan kan tekst die hij leest hem een voorstel in een andere chat laten doen. De server moet het dus van de engine weten.[^afwijkingen]

## Besluit

Engine v2 stuurt bij elke aanroep van een hulpmiddel mee uit welke chat hij komt. Daarmee weet de server zonder hulp van
de AI welke chat en welk project bij een voorstel horen (gemeten met engine v2.2.6). Engine v1 doet dat niet. Daar
**weigert `brein_delen` met een zin** ("Ik weet niet uit welke chat dit komt; delen lukt nu niet.") en er is geen terugval
die raadt uit welke chat het komt.[^afwijkingen]

## Gevolgen

- `/delen` werkt alleen op engine v2, de standaard ([Alleen engine v2](../platform/alleen-engine-v2.md)).
- Een verzoek groter dan een voorstel kan zijn (2 MiB) krijgt een fout van het protocol.

## Niet gekozen

- **Raden uit welke chat het komt** (de laatst actieve, de enige lopende): bij twee lopende chats kan het voorstel in
  de verkeerde chat of het verkeerde project belanden.[^afwijkingen]

Zie [Delen met het team](../../architectuur/delen.md).

[^afwijkingen]: Afwijkingen, G64 (fase 5).
