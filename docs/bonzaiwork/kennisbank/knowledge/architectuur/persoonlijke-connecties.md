---
type: System
title: "Persoonlijke connecties"
description: "Connecties die je één keer in My agent beheert en die in elk project aan staan, tenzij het project ze uitzet; de server registreert ze per projectmap onder de naam my_<naam>. Voorstel, nog niet uitgebracht, achter een schakelaar die standaard uit staat."
tags: [connecties, mcp, server, hooks, my-agent, voorstel]
resource: ../../../../../packages/bonzaiwork-connections
sources:
  - id: spec
    resource: ../../../specs/personal-connections/spec.md
    title: "Personal connections: specification"
  - id: plan
    resource: ../../../specs/personal-connections/plan.md
    title: "Personal connections: plan"
  - id: schakelaar
    resource: ../../../specs/personal-connections/release-switch.md
    title: "Personal connections: the release switch"
  - id: routes
    resource: ../../../../../packages/bonzaiwork-connections/src/hooks.ts
    title: "hooks.ts: de routes en engineMcp"
  - id: registratie
    resource: ../../../../../apps/server/src/engine-v2-preview.ts
    title: "engine-v2-preview.ts: de MCP-registratie per map"
  - id: bewijs
    resource: ../../../../../packages/bonzaiwork-connections/e2e/connections.e2e.ts
    title: "De end-to-end test op de echte engine"
  - id: suggesties
    resource: ../../../../../packages/bonzaiwork-connections/src/suggestions.ts
    title: "suggestions.ts: de voorgestelde connecties uit de build"
generated: {by: claude-sonnet-5-5, at: 2026-12-19T07:57:34.557Z}
status: draft
---
# Persoonlijke connecties

**Voorstel, niet uitgebracht** (18 december 2026): alleen op een lokale tak, achter de schakelaar
`bonzaiworkPersonalConnections`, standaard uit.[^schakelaar]

Een persoonlijke connectie (in de app een *Connection* onder My agent) beheer je één keer: toevoegen, aanmelden, opnieuw
verbinden, wijzigen en weghalen. Hij staat in elk project aan, ook in projecten die je later maakt, tenzij dat project
hem voor zichzelf uitzet. Er is geen schakelaar per chat.[^spec] Het begrip staat bij
[Persoonlijke connectie](../begrippen/persoonlijke-connectie.md).

## Waar het staat

| Wat | Waar |
|---|---|
| opslag, controle van invoer, routes en de hook | `packages/bonzaiwork-connections` |
| de naam `my_<naam>` en de regel voor namen | `packages/bonzaiwork-policy/src/personal-connections.ts` |
| de naad in de server: `engineMcp` en `syncEngineMcp` | `apps/server/src/downstream-hooks.ts`, `engine-v2-preview.ts` (`syncKnownMcp`) |
| de app: de sectie in My agent en de groep *From My agent* in Access | `apps/bonzaiwork/src/features/settings/personal-connections.tsx` |
| wat *Add connection* voorstelt: een instelling van de build | `packages/bonzaiwork-connections/src/suggestions.ts`, `apps/bonzaiwork/scripts/build-electron-entry.mjs`, `apps/bonzaiwork/desktop-main/main.ts` |
| het bewijs: de end-to-end test, de meting op de engine en de schermen | `packages/bonzaiwork-connections/e2e`, `scripts/bonzaiwork/spikes/connections/`, `docs/bonzaiwork/specs/personal-connections/screenshots/` |

## Hoe een connectie een project bereikt

- De definities (naam, adres of commando) en per project de lijst met wat uit staat, staan in
  `<state>/personal-connections.json` (alleen voor de eigenaar leesbaar). Niet in de gedeelde engine-config en niet in een
  project.[^plan]
- Bij elke registratie van een projectmap vraagt de server de hook `engineMcp({ workspaceId, directory })` om extra
  entries. De hook geeft `my_<naam>` voor elke connectie die dat project niet uitzette. De bestaande registratie per map
  registreert ze, en haalt weg wat niet meer gewenst is. Een eigen entry van het project wint altijd.[^registratie][^plan]
- Aanmelden gaat met de bestaande engine-aanmelding onder de naam `my_<naam>`. De engine bewaart een aanmelding per naam
  én adres, dus één aanmelding geldt voor elk project.[^spec]

## Uitzetten in één project

`PUT /bonzaiwork/connections/projects/:workspaceId/:name` (host-token) bewaart de keuze, voert de registratie meteen uit
en wacht tot de engine de connectie voor die map heeft weggehaald. Lukt dat niet, dan wordt de keuze teruggedraaid
(`502 connection_not_turned_off`) en blijft de schakelaar aan. Daarna weigert de engine elke aanroep vanaf de volgende
beurt, ook in een chat die al open was, en de dienst ziet niets. Andere projecten en de aanmelding blijven zoals ze
waren; weer aanzetten brengt hem terug zonder opnieuw aanmelden.[^spec][^routes]

Beschikbaar is niet toegestaan: een regel die eerst vraagt, vraagt nog steeds.[^spec]

## Wat *Add connection* voorstelt

De lijst met voorgestelde connecties (een naam, een label en een vast adres) komt uit de build, niet uit de repo:
`BONZAIWORK_SUGGESTED_CONNECTIONS` bij het bouwen (uit het [bouwbestand buiten de repo](../besluiten/platform/bouwinstellingen-in-een-bestand.md) of de omgeving), ingebakken in `build-config.json` en door de server meegestuurd met de
capabilities, ook als de schakelaar uit staat. Eén tik voegt zo'n connectie toe; daarna meldt de gebruiker zich aan met de
knop op de rij. Wat al in de lijst staat, wordt niet opnieuw voorgesteld, en zonder lijst vraagt het scherm om een naam en een
adres.[^suggesties]

## Wat dicht blijft

- **Schakelaar uit:** geen scherm, de routes antwoorden `404 feature_disabled` en niets is geregistreerd. Opslag en
  aanmeldingen blijven staan voor als hij weer aan gaat.[^schakelaar]
- **Onleesbare opslag:** niets geregistreerd en elke wijziging geweigerd (`503 connections_store_unreadable`); het bestand
  blijft zoals het was.[^routes]
- **Een oudere build:** kent de opslag niet, registreert dus niets en kan een connectie nooit aanzetten in een project dat
  hem uitzette.[^plan]
- **Twee projecten in één map:** de engine registreert per map, dus uit in één project haalt hem voor beide weg
  ([Uitzetten haalt de connectie uit de engine](../besluiten/platform/uitzetten-haalt-de-connectie-uit-de-engine.md)).[^spec]

## Hoe het bewezen is

De end-to-end test draait de echte server, de echte hookbundel en de vastgezette engine (2.2.6) met synthetische diensten:
uit in één project geeft een door de engine geweigerde aanroep in een open chat, zonder dat de dienst iets ziet, terwijl het
andere project de connectie blijft gebruiken.[^bewijs] Wat wel en niet bewezen is, staat per acceptatiegeval in
[het plan, §9](../../../specs/personal-connections/plan.md#9-results).[^plan]

## Besluiten

- [Een persoonlijke connectie beheer je één keer en staat in elk project aan](../besluiten/functies/persoonlijke-connecties-staan-overal-aan.md)
- [Uitzetten haalt de connectie uit de engine van dat project](../besluiten/platform/uitzetten-haalt-de-connectie-uit-de-engine.md)
- [Persoonlijke connecties hebben een eigen opslag en een eigen naam in de engine](../besluiten/platform/persoonlijke-connecties-eigen-opslag-en-naam.md)
- [De voorgestelde connecties komen uit de build, niet uit de repo](../besluiten/functies/voorgestelde-connecties-komen-uit-de-build.md)

Zie ook [Server-hooks](server-hooks.md) en [Engine v2](engine-v2.md#connecties-per-map).

[^spec]: Specification, §2 (gewenst gedrag), §5 (acceptatiegevallen) en §7 (gemeten op de engine).
[^plan]: Plan, §2 (ontwerp), §6 (uitrol en terugdraaien) en §9 (resultaten).
[^schakelaar]: Release switch, de tabel en "What stays when it is off".
[^routes]: `packages/bonzaiwork-connections/src/hooks.ts`: de routes en `engineMcp`.
[^registratie]: `apps/server/src/engine-v2-preview.ts`: `reconcileWorkspaceMcp` en `syncKnownMcp`.
[^bewijs]: `packages/bonzaiwork-connections/e2e/connections.e2e.ts`.
[^suggesties]: `packages/bonzaiwork-connections/src/suggestions.ts`; Specification AC-19; Plan §2.8.
