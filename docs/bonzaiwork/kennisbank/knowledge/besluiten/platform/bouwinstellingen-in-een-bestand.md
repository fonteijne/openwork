---
type: Decision
title: "Bouwinstellingen staan in één bestand buiten de repo"
description: "Wat een build inbakt (LiteLLM-URL, voorgestelde connecties, later het updatetoken) staat in ~/.config/bonzaiwork/build.env, buiten de openbare repo; de omgeving van één build wint."
tags: [build, instellingen, vertrouwelijkheid, release]
decision_id: kennisbank/bouwinstellingen-in-een-bestand
decision_status: voorlopig
sources:
  - id: plan
    resource: ../../../../specs/personal-connections/plan.md
    title: "Personal connections: plan"
  - id: lader
    resource: ../../../../../../apps/bonzaiwork/scripts/build-env.mjs
    title: "build-env.mjs: het bestand met de bouwinstellingen lezen"
  - id: voorbeeld
    resource: ../../../../../../apps/bonzaiwork/build.env.example
    title: "build.env.example: het voorbeeld met verzonnen adressen"
status: draft
generated: {by: claude-sonnet-5-5, at: 2026-12-19T07:57:34.557Z}
---
# Bouwinstellingen staan in één bestand buiten de repo

## Context

Een build bakt waarden in de app die van het team zelf zijn en niet in de openbare repo horen: de LiteLLM-URL
([LiteLLM-URL in de build](litellm-url-ingebakken.md)), sinds kort de connecties die *Add connection* voorstelt, later het
updatetoken. Als omgevingsvariabelen op de opdrachtregel worden dat er te veel, en een ervan is een JSON-lijst met adressen
die je niet bij elke build wilt plakken.[^plan]

## Besluit

- De waarden staan in **één bestand buiten de repo**: `~/.config/bonzaiwork/build.env` (of onder `XDG_CONFIG_HOME`, of het pad
  uit `BONZAIWORK_BUILD_ENV`; leeg betekent geen bestand). Elke worktree gebruikt zo hetzelfde bestand en `git add -A` kan het
  niet meenemen.
- Het formaat is het `.env`-formaat van Node zelf: regels `NAAM=waarde`, commentaar, aanhalingstekens, en een waarde tussen
  aanhalingstekens mag over meerdere regels staan. Een lijst connecties staat dus leesbaar, één regel per connectie.[^voorbeeld]
- Een variabele die al in de omgeving staat, wint. Eén build kan zo een waarde overschrijven, en de CI zet alleen wat de
  smoketest nodig heeft, zonder bestand.
- Alleen namen die met `BONZAIWORK_` beginnen worden gelezen: een bestand kan geen `NODE_OPTIONS` of tokens van andere
  programma's meegeven. Een andere naam, een bestand dat anderen op de machine kunnen lezen en een benoemd bestand dat
  ontbreekt stoppen de build. Meldingen noemen paden en namen, nooit waarden.[^lader]
- De repo bevat alleen `build.env.example`, met verzonnen `example.test`-adressen. Een test leest het voorbeeld zoals de build
  het leest en controleert dat er geen ander adres in staat.

## Gevolgen

- Een nieuwe instelling is één regel in het bestand en één regel uitleg in het voorbeeld; de scripts hoeven er niets van te weten.
- Het bestand staat alleen op de machine van wie bouwt. Een kopie hoort in een wachtwoordmanager, niet in een repo en niet in de
  releaserepo (privé): daar horen geen geheimen.
- Het releasecommando dat voor de eerste release gepland is, leest dit bestand en voegt het releasedoel en het updatetoken toe als
  twee regels, in plaats van een apart `release.env`.
- Voorlopig: de eigenaar stelde een bestand buiten de repo voor; de plek, de naam en de regels hierboven zijn een ontwerpkeuze.

## Niet gekozen

- **Alles als omgevingsvariabele bij elke build:** een lange JSON-lijst op de opdrachtregel is niet te beheren en blijft in de
  shellgeschiedenis staan.
- **Een door git genegeerd bestand in de repo:** elke worktree heeft een eigen kopie nodig, `git clean -x` wist het en
  `git add -f` of een hernoemde kopie publiceert het alsnog.
- **De lijst bij het opstarten van de app ophalen:** vraagt een dienst die het team nog niet heeft, en de adressen horen bij een
  build.

[^plan]: Plan, §2.8 en §3 (niet gekozen).
[^lader]: `apps/bonzaiwork/scripts/build-env.mjs` en `build-env.test.mjs`.
[^voorbeeld]: `apps/bonzaiwork/build.env.example`.
