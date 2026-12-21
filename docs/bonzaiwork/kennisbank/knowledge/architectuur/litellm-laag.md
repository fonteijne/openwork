---
type: System
title: "LiteLLM-laag"
description: "LiteLLM is de enige provider: een loopback-proxy injecteert de key per workspace, en de gate en de engine-policies laten geen andere provider toe."
tags: [litellm, provider, keys, beveiliging]
resource: ../../../../../packages/bonzaiwork-litellm
sources:
  - id: readme
    resource: ../references/readme.md
    title: BonzaiWork README
  - id: referentie
    resource: ../references/referentie.md
    title: "Referentie: de opdracht"
  - id: code
    resource: ../../../../../packages/bonzaiwork-litellm/src/proxy.ts
    title: "proxy.ts (listLiteLLMEfforts)"
  - id: rootplan
    resource: ../../../specs/project-chat-root/plan.md
    title: "Projectchats starten in de root van My agent: plan"
generated: {by: claude-sonnet-5-5, at: 2026-12-18T21:30:35.590Z}
status: draft
---
# LiteLLM-laag

De engine kent één provider, `litellm`, met als `baseURL` een loopback-route van de server
(`/bonzaiwork/litellm/v1`) en als `apiKey` een lokaal token. De route controleert dat token, zoekt bij
welke workspace de sessie hoort, voegt de echte LiteLLM-key toe en geeft het antwoord door, ook als
SSE-stream.[^readme]

## Afdwinging

Eis E4 vraagt afdwinging in de engine-config, de server-gate en de UI.[^referentie] De server doet het
op twee plekken, omdat één niet genoeg bleek:[^readme]

1. **Provider-gate**: `allowedProviderIds = ["litellm"]`; de mirror zet alleen litellm in de engine.
2. **Engine-policy**: `experimental.policies` met `provider.use * deny` en `litellm allow`. Zonder deze
   policy las de v2-engine een provider uit een project-`opencode.json` zelf in, en een chat via die
   provider slaagde ondanks de gate.

Daarnaast: geen modelcatalogus van `models.openworklabs.com` (`OPENCODE_DISABLE_MODELS_FETCH=1` en
`OPENCODE_MODELS_URL` op een loopback-adres), en `OPENCODE_CLAUDE_PATH` op een pad dat niet bestaat, zodat
de engine geen Claude Code start.[^readme]

## Welke workspace?

De v2-engine stuurt bij elk modelverzoek `x-opencode-session` mee. De route zoekt die sessie op en
vergelijkt de home-map met de workspace-paden, dezelfde controle als de eigen proxy van de server. De
koppeling wordt per sessie gecachet; een `baseURL` per workspace is niet nodig.[^readme] Dat is het thuis van de sessie en
nooit de map waarin de engine haar draait: een chat die voor een project in de root van My agent draait (vlag
`bonzaiworkRootChats`, een voorstel) gebruikt de key van dat project, en een project zonder key krijgt `401 litellm_key_missing`,
nooit de key van de root of van een ander project.[^rootplan]

## Keys

- Versleuteld met Electron `safeStorage` in `userData/bonzaiwork/litellm-keys.json`; de sleutel blijft in
  de OS-keychain. Zonder echte keychain blijven keys alleen in het geheugen, en de instellingen tonen
  dat.[^readme]
- De store staat in hetzelfde proces als de server; keys gaan niet via IPC, en nooit naar config, env,
  logs of foutmeldingen. LiteLLM-fouten worden vóór doorgifte opgeschoond.[^readme]
- Twee `KeyResolver`s: per gebruiker en per workspace; de build kiest met `BONZAIWORK_KEY_MODE`, en een andere
  waarde laat de build stoppen.[^readme]
- Modellen komen uit `GET /v1/models` met de gekoppelde key. Elke key houdt zijn eigen lijst; de engine krijgt de
  modellen van alle keys samen.[^readme]

## Effort-standen

Naast `/v1/models` leest de server met dezelfde key `GET /model_group/info`: per model de standen die LiteLLM kent
(`supported_reasoning_efforts`, van `none` tot `max`). Elk model krijgt in de engine precies die standen als
varianten (`{ reasoningEffort: <stand> }`), een model zonder standen een lege lijst, zodat de engine er zelf geen
verzint. De engine stuurt de gekozen stand als `reasoning_effort`; de loopback-route geeft de body ongewijzigd door.
Mislukt die lezing (een LiteLLM die de modelinfo aan zo'n key weigert), dan blijven de modellen werken, zonder
effort-knop. De e2e in `packages/bonzaiwork-litellm/e2e/` bewijst het tegen de echte v2-engine; de engine geeft een
chat zelf een naam met een eigen verzoek op de laagste stand van het model.[^code]

## Besluiten

- [LiteLLM is de enige provider](../besluiten/platform/litellm-enige-provider.md)
- [LiteLLM-URL in de build](../besluiten/platform/litellm-url-ingebakken.md)
- [Keys in de OS-keychain, injectie in de proxy](../besluiten/platform/keys-keychain-proxy.md)
- [Key per gebruiker of per project](../besluiten/platform/key-per-gebruiker-of-project.md)
- [Claude Code-integratie niet met een eigen route weigeren](../besluiten/platform/claude-agent-niet-weigeren.md)
- [Alle modellen van de key per project, sterren en Auto als standaard](../besluiten/functies/voorkeursmodellen.md)
- [De effort-standen komen uit LiteLLM](../besluiten/functies/effort-standen-uit-litellm.md)
- [Een nieuwe projectchat draait in de root van My agent](../besluiten/breinen/chat-draait-in-de-root-van-my-agent.md) (voorstel: de key volgt het thuis)

[^readme]: README, "Hoe het in elkaar zit", "Verificatie" en "Bevindingen voor werkstroom C".
[^code]: `packages/bonzaiwork-litellm/src/proxy.ts` (`listLiteLLMEfforts`), `packages/bonzaiwork-policy/src/index.ts` (`liteLLMProviderEntry`) en `e2e/engine.e2e.ts` (punt 7).
[^referentie]: Referentie §2 (E4, E5).
[^rootplan]: Plan van projectchats in de root, §3.7 en §8.2 (AC-3 tot en met AC-5 en AC-11).
