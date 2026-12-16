---
type: Decision
title: "Alleen de gebruiker geeft akkoord, met het token van de host"
description: "Het akkoord op een deelvoorstel loopt over een route die alleen het token van de host aanneemt; de AI heeft geen hulpmiddel dat akkoord geeft of iets naar het team stuurt. Bekende grens: een AI met de shell kan het token lezen."
tags: [breinen, delen, beveiliging]
decision_id: delen-op-verzoek/G63
decision_status: genomen
sources:
  - id: plan
    resource: ../../../../to-do/delen-op-verzoek.md
    title: "Delen op verzoek: van altijd synchroniseren naar /delen"
  - id: afwijkingen
    resource: ../../../../to-do/delen-op-verzoek-afwijkingen.md
    title: "Delen op verzoek: afwijkingen tijdens de bouw"
  - id: bouwplan
    resource: ../../../../to-do/delen-op-verzoek-bouwplan.md
    title: "Delen op verzoek: het bouwplan"
generated: {by: claude-fable-5-2, at: 2026-12-16T02:54:20.553Z}
status: draft
---
# Alleen de gebruiker geeft akkoord, met het token van de host

## Context

Het hele model hangt aan één vraag: kan iets anders dan de gebruiker iets naar het team laten gaan? Tekst die de AI
ergens leest (een transcript, een notitie van een collega) kan hem iets laten aanbieden. Dat mag hooguit een
voorstel opleveren.[^afwijkingen]

## Besluit

- De AI heeft één hulpmiddel, `brein_delen`, dat een voorstel doet. Het geeft geen akkoord en verstuurt niets. De AI
  doet geen git ([Synchronisatie is code](sync-is-code.md)).
- Het akkoord is een aanroep van dezelfde route die de voorkeurskaarten gebruiken (`POST /bonzaiwork/brains/proposals/…`),
  met een id dat met `share_` begint, en die alleen het **token van de host** aanneemt. De chat en het project komen
  uit wat de engine meestuurt, niet uit wat de AI opgeeft.[^afwijkingen]
- Het akkoord stuurt de versie mee die de kaart toonde ([Wat op de kaart staat, is wat er gaat](kaart-toont-wat-er-gaat.md)).
- Dezelfde sleutel geldt voor de drie routes die zonder kaart iets naar het team sturen: een taak afvinken of weer
  openzetten, een eigen taak delen en een notitie terugzetten. De AI heeft daar geen hulpmiddel voor
  ([De AI deelt niets zonder kaart](ai-deelt-niets-zonder-kaart.md)).

## Gevolgen

- **Bekende grens (G63):** het token van de desktop-app staat in een bestand dat elk programma van dezelfde gebruiker kan
  lezen. Een AI die de shell gebruikt, kan daarmee zelf akkoord geven op een voorstel, of buiten BonzaiWork om naar
  het team versturen. De kaart beschermt tegen de hulpmiddelen van de AI en tegen tekst van het team die de AI iets
  laat aanbieden, niet tegen een AI die de shell misbruikt. Dit is niet opgelost. De gebruiker zag de bekende grenzen bij het stoppunt van fase 5 (15 december 2026) en gaf de
  fase vrij.[^bouwplan] Dezelfde grens geldt voor de bevestiging van een veranderde sleutel van de server
  ([hier](sleutel-van-de-server-bevestigen.md)).[^afwijkingen]
- Dezelfde grens geldt voor [Alleen de gebruiker verstuurt](../functies/alleen-gebruiker-verstuurt.md) en voor de regels
  van de engine in het algemeen: ze zijn een vangrail, geen slot.

Zie [Delen met het team](../../architectuur/delen.md).

[^afwijkingen]: Afwijkingen, G63 (fase 5), G113 (fase 8); plan §3.
[^bouwplan]: Bouwplan §2, "Beslist op 15 december 2026, einde fase 5".
