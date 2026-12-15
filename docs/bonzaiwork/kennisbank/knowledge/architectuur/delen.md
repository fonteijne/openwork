---
type: System
title: "Delen met het team"
description: "Met /delen kiest de gebruiker wat naar het team gaat, de AI stelt het voor met brein_delen, een kaart toont de volledige tekst, en pas na de klik schrijft en verstuurt de server precies dat. Gebouwd in fase 5."
tags: [breinen, delen, beveiliging, kaart]
resource: ../../../../../packages/bonzaiwork-brains
sources:
  - id: plan
    resource: ../../../to-do/delen-op-verzoek.md
    title: "Delen op verzoek: van altijd synchroniseren naar /delen"
  - id: afwijkingen
    resource: ../../../to-do/delen-op-verzoek-afwijkingen.md
    title: "Delen op verzoek: afwijkingen tijdens de bouw"
  - id: contract
    resource: ../references/frontend-contract.md
    title: "Frontend-contract"
generated: {by: claude-fable-5-2, at: 2026-12-15T13:37:44.164Z}
status: draft
---
# Delen met het team

Wat een project in een chat maakt, staat in het persoonlijke brein van de gebruiker en is dus privé. Naar het team
gaat alleen wat de gebruiker daarvoor kiest: met het commando `/delen` (of `/share`, dezelfde tekst onder een
tweede naam). De AI stelt voor, de gebruiker beslist op een kaart, en de **server** doet het werk. De AI doet geen
git en kan zelf geen akkoord geven.[^plan][^afwijkingen]

## Hoe het gaat

1. De gebruiker typt `/delen`, eventueel met een aanwijzing ("alleen de besluiten"). Het commando hoort bij de
   BonzaiWork-onderdelen en komt uit `packages/bonzaiwork-harness`.
2. Heeft het project geen gedeelde laag (`_gedeeld/_system/Registry.md` ontbreekt), dan zegt de AI dat de gebruiker er
   een kan toevoegen en stopt.
3. De AI zet op een rij wat het team uit deze chat kan gebruiken en stelt één **vraag** met een optie per notitie
   of onderwerp. Wat over één persoon gaat, bedragen en interne afspraken, en namen bij een fout krijgen een eigen optie.
   De gebruiker kiest; sluit hij de vraag of kiest hij niets, dan wordt er niets gedeeld.
4. De AI schrijft per gekozen onderdeel een volledige notitie volgens de werkwijze van het brein van het team
   (`HARNESS/vault/`). Wat niet gekozen is, bestaat voor die notities niet, en de AI leest ze daarna na als een
   collega ([Wat niet gekozen is, bestaat niet](../besluiten/breinen/niet-gekozen-bestaat-niet.md)).
5. De AI biedt alles in één keer aan met het hulpmiddel **`brein_delen`**: een titel van één regel en per notitie het
   pad in de gedeelde laag en de volledige tekst. Hij schrijft niets zelf in `_gedeeld/`.
6. De server controleert het voorstel en **bevriest** het in zijn eigen opslag ([Het voorstel staat bij de server](../besluiten/breinen/voorstel-staat-bij-de-server.md)).
7. In de chat verschijnt **één kaart** met alles wat er gaat: per notitie het pad en de hele tekst (bij een
   bestaande notitie het verschil met de versie van het team), de titel, waar het heen gaat, en onder welke naam en
   welk e-mailadres het wordt gedeeld ([Wat op de kaart staat, is wat er gaat](../besluiten/breinen/kaart-toont-wat-er-gaat.md), [De naam en het e-mailadres](../besluiten/breinen/naam-en-email-op-de-kaart.md)).
   De tekst op de kaart is niet te bewerken.
8. De gebruiker klikt **Delen** of **Niet delen**. De klik gaat met het token van de host naar de server ([Alleen de
   gebruiker geeft akkoord](../besluiten/breinen/alleen-de-gebruiker-geeft-akkoord.md)).
9. Pas dan schrijft de server precies die inhoud in de kopie van het team, legt die vast onder de titel van de kaart
   en verstuurt naar de hoofdbranch van het team. Daarna meldt de AI in één zin dat de kaart klaarstond; hij zegt
   nooit dat er iets gedeeld is.[^plan][^afwijkingen]

## Wat de server doet bij het akkoord

De server leest niets meer van de AI of van schijf: hij werkt met wat bevroren is.

- Hij werkt de kopie van het team bij en gaat alleen verder als die schoon is.
- Hij controleert elke notitie opnieuw: de regel voor paden en inhoud, de grenzen en geheimen
  ([De regel voor paden en inhoud](../besluiten/breinen/regel-voor-paden-en-inhoud.md)).
- Heeft een collega een van de notities sinds het voorstel gewijzigd, dan gaat er niets heen
  ([Alles of niets bij een conflict](../besluiten/breinen/alles-of-niets-bij-conflict.md)).
- Hij schrijft de notities en legt precies die paden vast; daarna controleert hij dat wat is vastgelegd gelijk is aan
  wat op de kaart stond. Is dat niet zo, dan stopt hij.
- Hij verstuurt naar de hoofdbranch van het team, nooit met geweld. Was een collega net eerder, dan werkt hij bij en
  probeert hij het opnieuw, hoogstens drie keer.
- Mislukt het, dan staat de kopie van het team weer op de stand van het team en staat de eigen versie van de
  gebruiker in `Niet gedeeld/` in zijn werkmap ([Na een mislukte verzending](../besluiten/breinen/na-mislukt-delen-eigen-versie-bewaard.md)).

Wat naar het team gaat heet naar de titel op de kaart, met de zin "Gedeeld via BonzaiWork". Er komt geen kenmerk
van de chat in de geschiedenis van het team ([Een gedeelde notitie noemt de chat niet](../besluiten/breinen/gedeelde-notitie-noemt-chat-niet.md)).

## Grenzen

| Wat | Grens |
|---|---|
| Notities per voorstel | 20 |
| Grootte van één notitie | 256 KiB |
| Samen | 1 MiB |
| Titel | één regel, hoogstens 100 tekens |

Dat is strenger dan het gewone synchroniseren (10 MB): de gebruiker moet kunnen lezen wat er gaat.[^afwijkingen]

## Uitkomsten en bewaren

Een voorstel heeft de toestanden open, bezig, wachtend, gedeeld, conflict, mislukt en afgewezen.

- **Wachtend:** er was geen verbinding. Het voorstel gaat vanzelf mee zodra de gedeelde laag weer bijgewerkt kan
  worden. Na een herstart van de server staat een wachtend voorstel weer open en vraagt de kaart opnieuw om akkoord.
- **Conflict of mislukt:** niets is gedeeld; de kaart zegt waarom en waar de eigen versie staat.
- **Afgewezen:** het voorstel en zijn inhoud gaan meteen weg. Elk ander voorstel gaat 24 uur na de uitkomst weg, op
  twee na: wat nog onderweg is, en wat niet gedeeld kon worden en ook niet in de werkmap bewaard kon worden (dan is de
  opslag van de server de enige kopie).
- Een nieuw voorstel in dezelfde chat vervangt het open voorstel; het oude id bestaat dan niet meer.
- "Voor jou" toont open voorstellen, en een conflict of fout die pas na het wachten kwam.

De routes en velden staan in het [frontend-contract](../references/frontend-contract.md): `GET /bonzaiwork/brains/shares`
en `POST /bonzaiwork/brains/proposals/share_…`. De zinnen die de gebruiker leest staan voorlopig in `copy.ts`; de
definitieve tekst volgt in fase 7.[^contract]

## Welke chat en welk project

De server weet uit welke chat een aanroep van `brein_delen` komt doordat de engine dat bij elke aanroep meestuurt;
de AI geeft het niet zelf op. Engine v2 doet dat; engine v1 niet, dus daar kan niet gedeeld worden
([Delen kan niet op engine v1](../besluiten/breinen/delen-niet-op-engine-v1.md)). Het doel is altijd de gedeelde laag
van het project van die chat.[^afwijkingen]

## De lektoets

Of `/delen` niets meeneemt wat de gebruiker niet koos, toetst de bouw met een eigen proef: [De lektoets](lektoets.md).

## De bekende grens

Het token van de desktop-app staat in een bestand dat elk programma van dezelfde gebruiker kan lezen. Een AI die de
shell gebruikt, kan daarmee zelf akkoord geven op een voorstel, of buiten BonzaiWork om naar het team versturen
(G63). De kaart beschermt tegen de hulpmiddelen van de AI en tegen tekst van het team die de AI iets laat aanbieden,
niet tegen een AI die de shell misbruikt. Dat is niet opgelost en staat in de PR; de regels van de engine zijn hier
een vangrail, geen slot ([Server-hooks](server-hooks.md)). De hele map van de app is dicht voor de
schrijfhulpmiddelen van de AI, zodat het voorstel en de kopie van het team daar niet via die weg te wijzigen zijn.[^afwijkingen]

## Wat nog niet vaststaat

- Een bevinding van de reviews op de server wordt nog opgelost; wat daaruit volgt voor details staat hier pas als het vastligt.
- Het commando en de zinnen op de kaart krijgen in fase 7 hun definitieve tekst.
- Taken, geschiedenis en Updates per laag komen in fase 6.

## Code

`packages/bonzaiwork-brains`: `share.ts` (het contract, de grenzen en de regels), `sharing.ts` (opslag en stappen van
een voorstel), `sync.ts` (het schrijven en versturen), `mcp.ts` (het hulpmiddel) en `messages.ts` (de zinnen voor
de AI). `packages/bonzaiwork-harness`: `harness/commands/delen.md` en `share.md` (`/share` is een kopie met dezelfde
tekst; een test eist dat ze gelijk zijn). De kaart: `apps/bonzaiwork/src/features/brain/share-card.tsx`.

## Besluiten

- [Het voorstel staat bij de server, niet in de werkmap](../besluiten/breinen/voorstel-staat-bij-de-server.md)
- [Wat op de kaart staat, is wat er gaat](../besluiten/breinen/kaart-toont-wat-er-gaat.md)
- [De naam en het e-mailadres staan op de kaart](../besluiten/breinen/naam-en-email-op-de-kaart.md)
- [Alleen de gebruiker geeft akkoord, met het token van de host](../besluiten/breinen/alleen-de-gebruiker-geeft-akkoord.md)
- [Alles of niets bij een conflict](../besluiten/breinen/alles-of-niets-bij-conflict.md)
- [De regel voor paden en inhoud](../besluiten/breinen/regel-voor-paden-en-inhoud.md)
- [Een gedeelde notitie noemt de chat niet](../besluiten/breinen/gedeelde-notitie-noemt-chat-niet.md)
- [Wat niet gekozen is, bestaat niet](../besluiten/breinen/niet-gekozen-bestaat-niet.md)
- [Na een mislukte verzending staat de eigen versie in Niet gedeeld](../besluiten/breinen/na-mislukt-delen-eigen-versie-bewaard.md)
- [Delen kan niet op engine v1](../besluiten/breinen/delen-niet-op-engine-v1.md)

Zie ook [Het projectmodel](projectmodel.md) en [Breinen](breinen.md).

[^plan]: Plan delen op verzoek, §2 en §3.
[^afwijkingen]: Afwijkingen, P22 tot en met P29, B26 tot en met B28 en G62 tot en met G66 (fase 5).
[^contract]: Frontend-contract, de routes voor deelvoorstellen.
