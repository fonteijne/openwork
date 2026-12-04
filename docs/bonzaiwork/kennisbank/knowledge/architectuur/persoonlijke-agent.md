---
type: System
title: "Persoonlijke agent"
description: "Taken, mail, Slack, beloftes en afspraken op Voor jou en Taken, elk met de eerste stap al gedaan; de agent leest en stelt voor, de gebruiker verstuurt."
tags: [vandaag, voor-jou, agent, taken]
resource: ../../../../../packages/bonzaiwork-today
sources:
  - id: plan
    resource: ../references/persoonlijke-agent-plan.md
    title: Persoonlijke agent op Vandaag
  - id: uiv2
    resource: ../references/ui-v2.md
    title: "De nieuwe UI (v2)"
  - id: routes
    resource: ../references/ontbrekende-server-routes.md
    title: "Ontbrekende server-routes"
generated: {by: claude-opus-5-5, at: 2026-12-04T16:21:03.000Z}
status: draft
---
# Persoonlijke agent

Vandaag toonde eerst alleen wat op je wacht van agents. De persoonlijke agent voegt toe wat op je wacht
van de wereld: taken, mail, Slack, afspraken en beloftes. Het doel is **uitvoeren omzetten in
beoordelen**: elk item komt binnen met de eerste stap al gedaan.[^plan]

Sinds de nieuwe UI heet Vandaag **Voor jou** (`#/`): daar staan de kaarten, "Start hier" en de taken voor vandaag.
De to-do's staan op **Taken** (`#/taken`). In de instellingen heet het "Agent (Voor jou en Taken)". De UI-code staat
in `apps/bonzaiwork/src/features/home/`, `tasks/` en `today/`.[^uiv2] Live toont Taken alleen eigen open to-do's met
een datum, tot 30 dagen vooruit; de rest telt de pagina alleen.[^routes]

## Opbouw

- `packages/bonzaiwork-today` (server): een taakindex over de breinen, "Start hier", kaarten voor mail,
  Slack, beloftes en afspraken, en de tools en rondes van de agent. `./model` deelt de logica met de UI.
- Taken zijn Markdown-checkboxen in het persoonlijke brein en in project-breinen; de server indexeert ze
  zonder model.
- Outlook, agenda en Slack lopen via lokale koppelingen, niet via de OpenWork-cloud.
- De eigen Slack-to-do's staan als aparte lijst op Taken en worden daar in Slack afgevinkt, via het
  Slack-script en Slacks interne `saved.*`-methodes (er is geen openbare API).[^plan]
- Alles staat uit tot de gebruiker het per onderdeel aanzet; `BONZAIWORK_TODAY=0` zet het voor een
  installatie uit.[^plan]

De koppelingen met Microsoft 365 en Slack zijn alleen tegen nagebouwde tegenhangers getest.[^plan]

## Besluiten

- [Taken als Markdown-checkbox in de breinen](../besluiten/functies/taken-als-checkbox.md)
- [De agent kiest één taak](../besluiten/functies/agent-kiest-taak.md)
- [Alleen de gebruiker verstuurt](../besluiten/functies/alleen-gebruiker-verstuurt.md)
- [Slack-to-do's als eigen lijst op Taken](../besluiten/functies/slack-todos-op-vandaag.md)

[^plan]: Plan persoonlijke agent, status, §0, §1 (T12), §3.1 en §7.
[^uiv2]: UI v2, "Schermen", "Waar oude functies naartoe zijn" en "Code".
[^routes]: Ontbrekende server-routes, "Taken".
