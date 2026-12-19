---
type: Decision
title: "De grenzen van een chat in de root: open lezen en schrijven in My agent, de harde regels van de server blijven"
description: "Een chat in de root van My agent leest, zoekt en schrijft overal in My agent, zodat de werkwijzen werken; er zijn geen sessieregels en geen zoekplugin. De harde regels van de server (.git, opencode.json, de configmap) blijven. De shell was al onbeperkt. Voorstel achter een vlag."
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
generated: {by: claude-sonnet-5-5, at: 2026-12-19T15:06:59.930Z}
status: draft
---
# De grenzen van een chat in de root: open lezen en schrijven in My agent, de harde regels van de server blijven

## Context

De eerste versie van dit voorstel beperkte een chat in de root tot zijn project: sessieregels voor `read` en `edit`, een
engine-plugin voor `grep` en `glob` en een controle van vijf seconden of die plugin draaide. De werkwijzen van My agent hebben
juist de hele root nodig: `HARNESS/vault/capture.md` leest `SOUL.md`, `USER.md`, `HARNESS/` en `_system/`, zoekt in het hele brein,
maakt een ontbrekende persoon in `31 People/` en schrijft naar `00 Inbox/`, `01 Journal/` en `10 Projects/<Project>/…`. Een
chat in de projectmap kon dat al niet; de beperking maakte de werkwijzen in de root even onbruikbaar.[^spec]

## Besluit

De eigenaar besliste op 19 december 2026 (OV-7), naast [het besluit over waar zo'n chat draait](chat-draait-in-de-root-van-my-agent.md):

- **Lezen, zoeken en schrijven staan open binnen heel My agent.** Geen sessieregels, geen zoekplugin en geen controle of die draait.
  `grep` en `glob` zoeken in de hele root; een sub-taak of fork doet hetzelfde als zijn ouder.[^spec]
- **De harde regels van de server blijven**: `.git`, `opencode.json` en de configmap zijn niet te bewerken, ook niet vanuit de
  root (gemeten in de end-to-end-proef).[^plan]
- **Het thuis, de key, de hub-ingang en de vlagregels blijven**: de chat blijft van het project, de key volgt het project, de
  hub komt als instructie-ingang van de engine, en de vlag staat uit, werkt niet op Windows en niet met teamkennis.[^spec]
- **Aanvaard voor de alpha** (OV-2, OV-3, OV-4): geen skills of MCP uit de projectmap, zichtbaarheid over projecten heen in het
  persoonlijke My agent, en geen aanduiding in de app.[^spec]

## Gevolgen

- Een chat in de root ziet en schrijft alle projecten van de gebruiker. Dat is aanvaard omdat het het persoonlijke brein is en er
  in de alpha geen teamgedeelde projectkennis in zit (OV-3, OV-5). Met teamkennis aan doet de vlag niets.[^spec]
- Het prototype is eenvoudiger: een plaatsing is alleen een map; er schrijft niets een plugin naar schijf, de engine-config
  is ongewijzigd en `PATCH` met `permissions` hoeft niet meer te worden geweigerd.[^plan]
- Een korte proef met een echt model (plan §8.7) bevestigt dat het de werkwijzen leest en de vergadernotitie in het project
  schrijft.[^plan]
- Een nieuwe pin van de engine: eerst de proef `scripts/bonzaiwork/spikes/brains/root-first-probe.mjs`; een gewijzigd antwoord geeft
  `UNEXPECTED`. De metingen over regels en plugins zijn uit de proef gehaald.[^plan]
- Deze vlag en de vlag voor persoonlijke verbindingen (een aparte wijziging) worden niet samen uitgerold zolang niet is nagegaan
  wat een chat in de root van project-specifieke toegang ziet. Zo afgesproken op 18 december 2026.

## Niet gekozen

- **Sessieregels en een zoekplugin** (de eerste versie): ze braken de werkwijzen en voegden een bewegend deel toe dat de server
  moest bewaken.[^plan]
- **De shell in de projectmap laten beginnen:** dat maakt `cat HARNESS/…` in de shell weer relatief kapot (OV-3: niet gekozen).[^spec]

[^spec]: Specificatie, §4 (D-4), §5 (FR-5), §8 (BG-1, BG-2, BG-3, BG-8) en §10 (OV-1 tot en met OV-7).
[^plan]: Plan, §2, §3.3, §6 en §8.
