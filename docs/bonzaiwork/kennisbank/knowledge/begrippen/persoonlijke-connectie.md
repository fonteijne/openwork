---
type: Glossary Term
title: "Persoonlijke connectie"
description: "In de app een Connection onder My agent die in elk project aan staat, tenzij het project hem uitzet. In de code een persoonlijke connectie, voor de engine my_<naam>; een connectie van één project blijft een projectconnectie."
tags: [begrippen, connecties, my-agent]
sources:
  - id: spec
    resource: ../../../specs/personal-connections/spec.md
    title: "Personal connections: specification"
  - id: namen
    resource: ../../../../../packages/bonzaiwork-policy/src/personal-connections.ts
    title: "personal-connections.ts: de naam my_<naam>"
  - id: copy
    resource: ../../../../../apps/bonzaiwork/src/copy.ts
    title: "copy.ts, settings.connections.personal"
generated: {by: claude-sonnet-5-5, at: 2026-12-18T20:42:36.608Z}
status: draft
---
# Persoonlijke connectie

Een connectie met een dienst (Notion, Linear, een mailservice, een programma op de computer) die je één keer in My agent
beheert en die in al je projecten beschikbaar is. Zie [Persoonlijke connecties](../architectuur/persoonlijke-connecties.md).[^spec]

- In de app heet hij **Connection**; in My agent staat hij onder *Connections*, in een project onder
  *Access → Connections* in de groep *From My agent*. De Nederlandse tekst van deze kennisbank zegt ook wel
  *verbinding* ([De BonzaiWork-app](../architectuur/ui-app.md)). "MCP" staat alleen onder *Technical details*.[^copy]
- In code en plannen heet hij **persoonlijke connectie** of centrale connectie. Voor de engine is hij `my_<naam>`: het
  voorvoegsel is gereserveerd, zodat hij nooit dezelfde aanmelding deelt met een connectie van een project met dezelfde naam
  en hetzelfde adres.[^namen]
- Niet hetzelfde als een **projectconnectie**: die hoort bij één project, blijft er en werkt alleen daar. Een bestaande
  projectconnectie wordt nooit stilletjes persoonlijk.[^spec]

[^spec]: Specification, §2 (gewenst gedrag) en §4 (begrippen).
[^namen]: `packages/bonzaiwork-policy/src/personal-connections.ts`.
[^copy]: `apps/bonzaiwork/src/copy.ts`, `settings.connections.personal`.
