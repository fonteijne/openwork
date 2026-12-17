---
type: Decision
title: "Vertrouwen per gebruiker"
description: "Vervangen door delen op verzoek (fase 4): er is geen vraag om vertrouwen meer; uit de gedeelde laag laadt alleen tekst."
tags: [breinen, beveiliging]
decision_id: project-breinen/B5
decision_status: genomen
sources:
  - id: breinen
    resource: ../../references/project-breinen-plan.md
    title: "Project-breinen: implementatieplan"
  - id: fase0
    resource: ../../references/project-breinen-fase0.md
    title: "Project-breinen: fase 0"
  - id: plan
    resource: ../../../../to-do/delen-op-verzoek.md
    title: "Delen op verzoek: van altijd synchroniseren naar /delen"
generated: {by: claude-fable-5-2, at: 2026-12-15T07:26:35.068Z}
status: deprecated
---
# Vertrouwen per gebruiker

> **Vervangen** door [Uit de gedeelde laag laadt alleen tekst](alleen-tekst-uit-de-gedeelde-laag.md), gebouwd in
> fase 4 van [Delen op verzoek](delen-op-verzoek.md) (§9a N). De kaart "Toestaan", de toestand `needs_trust`, de
> sparse-checkout en de route zijn weg, ook voor het persoonlijke brein met een eigen repository. De app koppelt uit
> de gedeelde laag alleen skills en commando's die uit tekst bestaan; wat iets kan uitvoeren laadt niet.[^plan]
> Wat hieronder staat is de oude stand.

## Context

Een gedeelde repo is invoer van anderen die op ieders laptop draait. Fase 0 mat: een plugin in
`.opencode/plugins/` draait al bij het openen van de map, een MCP uit `opencode.json` start meteen, en
`` !` `` in een commando-sjabloon draait shell zonder toestemming.[^breinen][^fase0]

## Besluit

- Een **vertrouwensstap** bij het toevoegen: in gewone taal wat het brein meebrengt; elke gebruiker beslist
  zelf.[^breinen]
- Zonder akkoord staan die onderdelen op de **sparse-checkout-lijst** (wel in de repo, niet in de map), en
  krijgen MCP-namen een `integration.use`-deny in de globale policies.[^breinen]
- Verandert zo'n onderdeel via een pull, dan opnieuw vragen vóór het laadt.[^breinen]
- De keuzes staan per gebruiker in `brains.json`, niet in de repo.[^breinen]

## Gevolgen

- Werkt zonder upstream-patch.[^breinen]
- Scripts in werkwijzen draaien alleen in een vertrouwd brein en altijd met toestemming van de
  engine.[^breinen]

Zie [Breinen](../../architectuur/breinen.md).

[^plan]: Plan delen op verzoek, §9a (N).
[^breinen]: Breinenplan §7.1.
[^fase0]: Fase 0 §6.
