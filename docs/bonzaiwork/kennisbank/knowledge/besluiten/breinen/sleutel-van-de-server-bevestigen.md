---
type: Decision
title: "De gebruiker bevestigt een nieuwe sleutel van de server in de app, met de vingerafdruk die hij zag"
description: "Verandert de sleutel van de server van een brein, dan bevestigt de gebruiker de nieuwe in de app, nooit vanzelf. De oude route weigert een server die al bekend is; het SSH-bestand van de gebruiker verandert nooit. Bekende grens: een AI met de shell kan het token van de app lezen."
tags: [breinen, ssh, beveiliging, teamkennis]
decision_id: delen-op-verzoek/G96
decision_status: genomen
sources:
  - id: afwijkingen
    resource: ../../../../to-do/delen-op-verzoek-afwijkingen.md
    title: "Delen op verzoek: afwijkingen tijdens de bouw"
  - id: contract
    resource: ../../../../frontend-contract.md
    title: "Frontend-contract"
generated: {by: claude-sonnet-5-5, at: 2026-12-16T21:30:02.000Z}
status: draft
---
# De gebruiker bevestigt een nieuwe sleutel van de server in de app, met de vingerafdruk die hij zag

## Context

BonzaiWork gebruikt de SSH van het systeem ([Alleen SSH met de sleutels die er al zijn](alleen-ssh.md)) en bewaart zelf de
sleutel van een server die de gebruiker eenmaal bevestigde. Verandert die sleutel, dan stopt het bijwerken, en bij de
teamkennis het delen. Tot fase 8 had de app daar geen route voor: ze zei alleen dat de beheerder het moest oplossen
(G96).[^afwijkingen]

## Besluit

- **De gebruiker bevestigt de nieuwe sleutel in de app**, met de vingerafdrukken die hij zag. De status van het brein
  noemt bij `host_changed` wat de server nu aanbiedt en wat bekend was (`errorData.hostKeys`); de knop roept
  `POST /bonzaiwork/brains/:workspaceId/host-key` aan met precies die vingerafdrukken. Het geldt voor de teamkennis van
  een project en voor de eigen opslag van Mijn agent.[^contract]
- **Nooit vanzelf.** De route werkt alleen als de status `host_changed` is (anders `409 host_not_changed`), alleen voor de
  server van dat brein, en alleen als de server nu precies die vingerafdrukken aanbiedt. Biedt hij intussen iets anders aan,
  dan verandert er niets (`409 host_key_mismatch`) en toont de app wat hij nu aanbiedt, om opnieuw te vergelijken.[^contract]
- **De route voor een nieuwe server weigert een server die al bekend is.** `trust-host` werkt alleen als ssh nog geen
  sleutel kent: niet in de lijst van BonzaiWork, niet in `~/.ssh/known_hosts` van de gebruiker (ook niet gehasht) en niet
  bij de meegeleverde sleutels van github.com en gitlab.com. Anders `409 host_known`. Een veranderde sleutel gaat alleen
  via `host-key`, met de vergelijking.[^contract]
- **BonzaiWork verandert het SSH-bestand van de gebruiker nooit.** De nieuwe sleutel vervangt de oude in de eigen lijst
  van BonzaiWork; `~/.ssh/known_hosts` blijft zoals het is.[^contract]
- Na de bevestiging wordt het brein meteen bijgewerkt; Mijn agent verstuurt dan ook wat wachtte, als er geen chat loopt.[^contract]
- Een statusvraag wacht niet op het nagaan van de sleutel: dat gaat op de achtergrond en het antwoord blijft een minuut staan.
  De app vraagt opnieuw. De bevestiging zelf gaat altijd opnieuw na.[^afwijkingen]

## Gevolgen

- **Bekende grens (G113):** de route vraagt het token van de host. De engine geeft de AI dat niet en de hulpmiddelen van
  BonzaiWork bieden de route niet aan. Een AI die met de shell het tokenbestand van de app van schijf leest, kan haar toch
  aanroepen: dezelfde grens als bij het goedkeuren van een deelvoorstel ([Alleen de gebruiker geeft akkoord](alleen-de-gebruiker-geeft-akkoord.md)).
  Het contract zegt dat zo. Het tokenbestand wordt bovendien geschreven zonder dat alleen de eigen gebruiker het mag lezen
  (upstream). Mogelijke oplossing na de MVP: bevestigen in een eigen venster van het besturingssysteem, of het token
  versleuteld bewaren.[^afwijkingen]
- Kleine punten die bleven staan (G114): de vingerafdrukken komen bij een nieuwe sleutel pas bij een volgende statusvraag, en
  de kaart "Bijwerken is gestopt" op Voor jou noemt de algemene zin en verwijst naar het tabblad Teamkennis.[^afwijkingen]

## Niet gekozen

- **Alleen de beheerder laten oplossen** (de stand tot fase 8): de gebruiker kan dan niet verder en weet niet wat er aan de
  hand is.[^afwijkingen]
- **Het `known_hosts`-bestand van de gebruiker aanpassen:** BonzaiWork blijft van dat bestand af.

Zie [Server-hooks](../../architectuur/server-hooks.md#een-server-met-een-nieuwe-sleutel).

[^afwijkingen]: Afwijkingen, G96, G113 en G114 (fase 8).
[^contract]: Frontend-contract, `POST /bonzaiwork/brains/trust-host`, `POST /bonzaiwork/brains/:workspaceId/host-key` en de rij `host_changed`.
