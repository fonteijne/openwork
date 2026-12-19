---
type: System
title: "Engine v2"
description: "De UI praat alleen met OpenCode v2 via /workspace/:id/opencode2; v1 draait mee maar handhaaft LiteLLM-only niet. v2 krijgt een eigen geschiedenisdatabase."
tags: [engine, opencode, geschiedenis]
sources:
  - id: readme
    resource: ../references/readme.md
    title: BonzaiWork README
  - id: contract
    resource: ../references/frontend-contract.md
    title: Frontend-contract
  - id: patches
    resource: ../references/patches.md
    title: PATCHES.md
  - id: connecties
    resource: ../../../specs/personal-connections/spec.md
    title: "Personal connections: specification"
  - id: rootplan
    resource: ../../../specs/project-chat-root/plan.md
    title: "Projectchats starten in de root van My agent: plan"
generated: {by: claude-sonnet-5-5, at: 2026-12-19T15:06:59.930Z}
status: draft
---
# Engine v2

De agent-engine is OpenCode. Per project (workspace) bereikt de UI hem op
`<baseUrl>/workspace/<id>/opencode2`: chats, berichten, prompts en de live eventstream (SSE). Het pad
`/opencode` gaat naar de v1-engine, die LiteLLM-only niet afdwingt; de UI gebruikt het nooit.[^contract]

## v1 draait mee

Upstream heeft v1 teruggezet: de server start bij het opstarten weer een v1-engine. De afdwinging van
LiteLLM zit in de gate en de v2-policies, dus de BonzaiWork-UI blijft bij `/opencode2`. Niet nagelopen
is of v1 via `/opencode` andere providers kan gebruiken; elk proces met het owner-token kan daar
komen.[^readme]

## Model per gesprek

v2 kent geen `model` in de runtime-config. De UI kiest het model per gesprek, met
`/bonzaiwork/status.defaultModel` als standaard (ingebakken `BONZAIWORK_DEFAULT_MODEL`, anders het
eerste model).[^readme]

## Eigen geschiedenis

De server-hook `engineHistoryDatabase` geeft v2 `userData/bonzaiwork/opencode/opencode.db` zolang de
eigen v2-database van de server nog geen chats heeft. Zo toont BonzaiWork geen chats uit een losse
OpenCode-installatie en zet het die gedeelde database niet om. Een expliciete `OPENCODE_DB` gaat voor. De
patch is één regel in `engine-v2-preview.ts`.[^readme][^patches]

## Connecties per map

De engine registreert een connectie (MCP) per map, niet per workspace: dezelfde naam in twee mappen zijn twee registraties,
en weghalen in de ene laat de andere staan. Een chat die al open was, merkt een weggehaalde registratie bij zijn volgende
beurt: de aanroep wordt geweigerd en de dienst krijgt niets; registreert de server opnieuw, dan werkt hij weer in dezelfde
chat. Een aanmelding bewaart de engine per naam én adres, voor elke map, en houdt hem na het weghalen. Een connectie die de
server zelf registreert, gebruikt het model standaard via één scripthulpmiddel (Code Mode, `tools.<naam>.<hulpmiddel>()`);
de instructies van een chat die al open was, kunnen de naam daarna nog noemen. Een regel per chat die één hulpmiddel
weigert (`PATCH /api/session/{id}`) werkt ook. Gemeten op OpenCode 2.2.6 met synthetische diensten.[^connecties]
Wat dat voor persoonlijke connecties betekent: [Persoonlijke connecties](persoonlijke-connecties.md).
## Waar een chat draait en van wie hij is

De engine kent per chat een uitvoermap (`location.directory`). De server legt daarnaast het **thuis** vast
(`opencode_v2_session_homes`) en laat de proxy het als `openworkHomeDirectory` tonen. Lijst, gebeurtenissen en key volgen het
thuis, want de lijst en de eventstroom van de engine zijn niet per map. Meestal zijn thuis en uitvoermap dezelfde map; ze
verschillen voor een chat die naar een worktree verhuisde en, met de vlag `bonzaiworkRootChats` (uit; een voorstel), voor een
chat die voor een project in de root van My agent draait. Wat de engine daar doet is gemeten op 2.2.6 met
`scripts/bonzaiwork/spikes/brains/root-first-probe.mjs` (§2 van het plan): een pad binnen de uitvoermap meldt hij relatief, zodat
absolute padregels niet meer raken (daarom is een chat in de root open voor lezen en schrijven; de harde regels van de server
blijven); een eventstroom herhaalt `session.created` niet.[^rootplan]

## Besluiten

- [Alleen de v2-engine](../besluiten/platform/alleen-engine-v2.md)
- [Eigen database voor de v2-geschiedenis](../besluiten/platform/eigen-v2-geschiedenis.md)
- [Uitzetten haalt de connectie uit de engine van dat project](../besluiten/platform/uitzetten-haalt-de-connectie-uit-de-engine.md)
- [De grenzen van een chat in de root](../besluiten/breinen/grenzen-van-een-chat-in-de-root.md) (voorstel)

[^connecties]: Specification van personal-connections, §7 (M-1 tot M-7) en §8 (BG-8).
[^contract]: Frontend-contract §3.
[^readme]: README, "Afwijkingen" punten 4 en 5, "Bevindingen", "Eigen chatgeschiedenis".
[^patches]: PATCHES.md, rij `engine-v2-preview.ts`.
[^rootplan]: Plan van projectchats in de root, §2 (de gemeten feiten).
