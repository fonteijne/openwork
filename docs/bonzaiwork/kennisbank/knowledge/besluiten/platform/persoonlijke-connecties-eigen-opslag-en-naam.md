---
type: Decision
title: "Persoonlijke connecties hebben een eigen opslag en een eigen naam in de engine"
description: "Definities en de keuzes per project staan in personal-connections.json van BonzaiWork, niet in de gedeelde engine-config; de engine kent een connectie als my_<naam>, en aanmeldgegevens blijven in de eigen opslag van de engine."
tags: [connecties, opslag, beveiliging, engine, voorstel]
decision_id: kennisbank/persoonlijke-connecties-eigen-opslag-en-naam
decision_status: voorlopig
sources:
  - id: spec
    resource: ../../../../specs/personal-connections/spec.md
    title: "Personal connections: specification"
  - id: plan
    resource: ../../../../specs/personal-connections/plan.md
    title: "Personal connections: plan"
  - id: opslag
    resource: ../../../../../../packages/bonzaiwork-connections/src/store.ts
    title: "store.ts: de opslag"
generated: {by: claude-sonnet-5-5, at: 2026-12-18T20:42:36.608Z}
status: draft
---
# Persoonlijke connecties hebben een eigen opslag en een eigen naam in de engine

## Context

Twee valkuilen. Een oudere build leest de gedeelde engine-config voor elk project: stonden de persoonlijke definities daar, dan
registreerde hij ze overal, ook waar een project ze uitzette. En de engine bewaart een aanmelding per naam én adres: een
persoonlijke connectie met dezelfde naam en hetzelfde adres als een projectconnectie zou stilletjes één account delen
(M-5).[^plan][^spec]

## Besluit

- Definities en de lijst per project met wat uit staat, staan in `<state>/personal-connections.json`: alleen naam, soort,
  adres of commando en een tijdstip, alleen leesbaar voor de eigenaar, atomair geschreven door één schrijver. Een header,
  variabele of sleutel kan er niet in; wat zo'n geheim nodig heeft, blijft een projectconnectie.[^opslag]
- De engine kent een persoonlijke connectie als `my_<naam>`. De app maakt nooit een projectconnectie met een underscore, dus
  de naam botst nooit.
- Aanmeldgegevens blijven in de eigen opslag van de engine. Nooit in notities, Git, fixtures of logs; ook adressen en
  commando's komen niet in het logboek.[^spec]

## Gevolgen

- Schakelaar uit, of een oudere build: er wordt niets persoonlijks geregistreerd en dus niets aangezet in een project dat
  het uitzette (geen fail-open). Opslag en aanmeldingen blijven staan voor als hij weer aan gaat.[^plan]
- De naam van een hulpmiddel verandert (`my_notion_…`): goedkeuringsregels op de naam van een projectconnectie gelden niet
  voor de persoonlijke (BG-3); regels voor alle connecties en die van de organisatie wel.
- Een persoonlijke connectie weghalen laat de bewaarde aanmelding staan, voor als hij terugkomt (OV-2).[^spec]

## Niet gekozen

- **De gedeelde config van de engine voor alle projecten:** een oudere build laadt hem in elk project, en na een
  terugdraaiing kon een connectie dan opnieuw aan staan in een project dat hem uitzette.
- **Een uitgeschakelde kopie in elk project als schakelaar:** niet te onderscheiden van een eigen connectie met die naam,
  samengevoegd op naam, en hij blijft als kopie staan na het weghalen.
- **De gewone naam als naam in de engine:** dat deelt een aanmelding zonder dat iemand het ziet.

[^plan]: Plan, §2.1 (waar het staat), §2.2 (namen) en §3 (niet gekozen).
[^spec]: Specification, §6 (falen en terugdraaien), §7 (M-4 en M-5), §8 (BG-3) en §9 (OV-2).
[^opslag]: `packages/bonzaiwork-connections/src/store.ts`.
