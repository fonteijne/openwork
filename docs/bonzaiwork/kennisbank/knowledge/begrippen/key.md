---
type: Glossary Term
title: "Key"
description: "Een LiteLLM virtual key, per gebruiker of per project; staat in de OS-keychain en is in de UI alleen als hint zichtbaar."
tags: [begrippen, keys]
sources:
  - id: contract
    resource: ../references/frontend-contract.md
    title: "Frontend-contract"
generated: {by: claude-opus-5-5, at: 2026-12-18T15:18:27.295Z}
status: draft
---
# Key

Een LiteLLM virtual key, per project of per gebruiker (zie
[Key per gebruiker of per project](../besluiten/platform/key-per-gebruiker-of-project.md)). Staat in de
OS-keychain en is nooit zichtbaar in de UI, alleen als hint ("…a1b2"). Elke key heeft een eigen modellenlijst uit
LiteLLM; een project krijgt die van zijn key.[^contract]

In de app heet een key **Bonzai Key** ("Connect Bonzai Key"; sinds 18 december 2026, daarvoor access code en in de
Nederlandse app toegangscode); de code en de documenten zeggen key
([De app is Engels](../besluiten/functies/app-in-het-engels.md)). Een waarschuwing over een geheim in een tekst zegt
"a password or key".

[^contract]: Frontend-contract §2.
