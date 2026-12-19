---
type: Decision
title: "De grenzen van een chat in de root: sessieregels, een zoekplugin, en niet plaatsen zonder bevestiging"
description: "Een chat in de root van My agent krijgt per chat regels die lezen en schrijven tot het project beperken en een engine-plugin voor grep en glob; bevestigt de engine de plugin niet, dan start de chat in de projectmap. De shell blijft een bekende grens. Voorstel achter een vlag."
tags: [breinen, beveiliging, chats, vlag]
decision_id: kennisbank/grenzen-van-een-chat-in-de-root
decision_status: voorlopig
sources:
  - id: spec
    resource: ../../../../specs/project-chat-root/spec.md
    title: "Projectchats starten in de root van My agent: specificatie"
  - id: plan
    resource: ../../../../specs/project-chat-root/plan.md
    title: "Projectchats starten in de root van My agent: plan"
  - id: plugin
    resource: ../../../../../../packages/bonzaiwork-brains/src/engine-scope.plugin.mjs
    title: "engine-scope.plugin.mjs: de zoekbeperking"
generated: {by: claude-sonnet-5-5, at: 2026-12-18T21:30:35.590Z}
status: draft
---
# De grenzen van een chat in de root: sessieregels, een zoekplugin, en niet plaatsen zonder bevestiging

## Context

De regels van de server voor het persoonlijke brein zijn absolute paden. Een chat in de root krijgt van de engine een pad binnen
zijn uitvoermap relatief gemeld, dus die regels raken hem niet meer: zonder meer las en schreef hij elk project, `USER.md` en
`00 Inbox/` (gemeten). `grep` en `glob` kijken bovendien niet naar leesregels; ze vragen alleen om hun patroon en vonden een
ander project en `USER.md`. En een plugin die niet laadt is voor de engine geen fout: de lijst van plugins zegt het, niemand
anders.[^plan]

## Besluit

Een voorstel achter de vlag `bonzaiworkRootChats`, naast [het besluit over waar zo'n chat draait](chat-draait-in-de-root-van-my-agent.md):

- **Sessieregels per chat**, bij het maken meegegeven (`permissions`): `read` en `edit` zijn in de root dicht, paden buiten de
  root blijven bij de eigen regels van de engine, het project is te lezen en te schrijven, `HARNESS/` en `_system/` alleen te
  lezen. De harde regels van de server (`.git`, `opencode.json`) gaan voor. Sub-taken en forks nemen de regels over.[^plan]
- **Een kleine engine-plugin** vult voor `grep` en `glob` de map van het project in en weigert een andere map van My agent. Kan ze
  de chat niet lezen, dan weigert ze.[^plugin]
- **Geen plaatsing zonder bevestiging.** De server vraagt de engine zelf of de plugin draait (`GET /api/plugin` voor My agent; de
  eerste vraag voor een map geeft een lege lijst, dus hij vraagt opnieuw, hoogstens vijf seconden). Is de plugin mislukt, staat
  hij niet in de lijst of antwoordt de engine niet, dan start de chat in de projectmap en staat er een waarschuwing in het
  log.[^spec]
- **Clients wijzigen de regels niet** (`403 engine_permissions_managed`). De plugin blijft geladen nadat de vlag uit ging, zodat
  chats die al in de root draaien beperkt blijven.[^plan]
- **Windows:** geen plaatsing, want daar zijn de regels niet gemeten.[^spec]

## Gevolgen

- Een chat met hulpmiddelen in de root mag niet meer dan een chat in de projectmap: gemeten voor lezen, schrijven, `grep`, `glob`,
  sub-taken en forks. **De shell is nooit beperkt geweest** en begint nu in de root: `ls` of `find` zonder pad ziet alle
  projecten (BG-1, open vraag OV-3).[^spec]
- Bevestigt de engine de plugin niet (gemeten met een mutatie van het plugin-id), dan wordt geen enkele chat geplaatst. De
  end-to-end-proef controleert dat het log in een gewone run geen waarschuwing hierover bevat.[^plan]
- Een nieuwe pin van de engine: eerst de proef `scripts/bonzaiwork/spikes/brains/root-first-probe.mjs` (M1 tot en met M17); een
  gewijzigd antwoord geeft `UNEXPECTED`.[^plan]
- Deze vlag en de vlag voor persoonlijke verbindingen (een aparte wijziging) worden niet samen uitgerold zolang niet is nagegaan
  wat een chat in de root van project-specifieke toegang ziet. Zo afgesproken op 18 december 2026.

## Niet gekozen

- **Alleen sessieregels:** `grep` en `glob` lekken dan.[^plan]
- **Een vraag bij elke zoekopdracht:** dat verbetert niets voor de gebruiker.[^plan]
- **Doorlaten als de plugin niet draait:** dan werkt een chat in de root zonder dat iemand het merkt.[^spec]
- **De shell in de projectmap laten beginnen:** dat maakt `cat HARNESS/…` in de shell weer relatief kapot; aan de eigenaar (OV-3).[^spec]

[^spec]: Specificatie, §5 (FR-5, FR-6, FR-10), §7, §8 (BG-1, BG-3) en §10 (OV-3).
[^plan]: Plan, §2 (M5 tot en met M9, M12, M15 tot en met M17), §3.3, §3.4, §3.9, §3.10 en §8.4.
[^plugin]: `packages/bonzaiwork-brains/src/engine-scope.plugin.mjs`: `decide` en de haken `execute.before` en `permission.evaluate`.
