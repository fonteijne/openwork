---
type: System
title: "Persoonlijke agent"
description: "Taken, mail, beloftes en afspraken op Voor jou en Taken, elk met de eerste stap al gedaan; de agent leest en stelt voor, de gebruiker verstuurt."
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
  - id: afwijkingen
    resource: ../../../to-do/delen-op-verzoek-afwijkingen.md
    title: "Delen op verzoek: afwijkingen tijdens de bouw"
generated: {by: claude-fable-5-2, at: 2026-12-15T16:13:54.482Z}
status: draft
---
# Persoonlijke agent

Vandaag toonde eerst alleen wat op je wacht van agents. De persoonlijke agent voegt toe wat op je wacht
van de wereld: taken, mail, afspraken en beloftes. Het doel is **uitvoeren omzetten in
beoordelen**: elk item komt binnen met de eerste stap al gedaan.[^plan]

Sinds de nieuwe UI heet Vandaag **Voor jou** (`#/`): daar staan de kaarten, "Start hier" en de taken voor vandaag.
De to-do's staan op **Taken** (`#/taken`). In de instellingen heet het "Agent (Voor jou en Taken)". De UI-code staat
in `apps/bonzaiwork/src/features/home/`, `tasks/` en `today/`.[^uiv2] Live toont Taken alleen eigen open to-do's met
een datum, tot 30 dagen vooruit; de rest telt de pagina alleen.[^routes]

## Opbouw

- `packages/bonzaiwork-today` (server): een taakindex over de breinen, "Start hier", kaarten voor mail,
  beloftes en afspraken, en de tools en rondes van de agent. `./model` deelt de logica met de UI.
- Taken zijn Markdown-checkboxen in het persoonlijke brein en in project-breinen (nu nog de gedeelde laag, zie [Het projectmodel](projectmodel.md)); de server indexeert ze
  zonder model. De mappen waar BonzaiWork kopieën bewaart, `_bewaard` en `Niet gedeeld`, slaat de index over (zonder op
  hoofdletters te letten), zodat taken uit zo'n kopie niet dubbel verschijnen ([Delen met het team](delen.md#kopieën-in-de-werkmap)).[^afwijkingen]
- Vandaag en de rondes van de agent werken van het persoonlijke brein uit. Dat brein is verplicht en ontstaat bij
  de eerste start. Vóór de eerste start, als de app de gebruiker nog niet doorlaat, is Vandaag leeg, zijn er nog
  geen rondes en wordt een gedachte parkeren geweigerd.
- Outlook-agenda en -mail lopen via een lokale koppeling, niet via de OpenWork-cloud.
- Alles staat uit tot de gebruiker het per onderdeel aanzet; `BONZAIWORK_TODAY=0` zet het voor een
  installatie uit.[^plan]

De koppeling met Microsoft 365 is alleen tegen een nagebouwde tegenhanger getest.[^plan]

## Besluiten

- [Taken als Markdown-checkbox in de breinen](../besluiten/functies/taken-als-checkbox.md)
- [De agent kiest één taak](../besluiten/functies/agent-kiest-taak.md)
- [Alleen de gebruiker verstuurt](../besluiten/functies/alleen-gebruiker-verstuurt.md)

[^plan]: Plan persoonlijke agent, status, §0, §1 en §7.
[^uiv2]: UI v2, "Schermen", "Waar oude functies naartoe zijn" en "Code".
[^routes]: Ontbrekende server-routes, "Taken".
[^afwijkingen]: Afwijkingen, G67 (fase 5).
