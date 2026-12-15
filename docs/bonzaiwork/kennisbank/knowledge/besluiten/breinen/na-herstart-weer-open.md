---
type: Decision
title: "Na een herstart staat alles wat onderweg was weer open"
description: "Na een herstart van de server staat een deelvoorstel dat bezig was of wachtte weer open en vraagt de kaart opnieuw om akkoord; de server verstuurt alleen op een klik uit dezelfde looptijd en gaat bij de start niet na of een eerdere verzending aankwam."
tags: [breinen, delen, beveiliging]
decision_id: delen-op-verzoek/P34
decision_status: genomen
sources:
  - id: afwijkingen
    resource: ../../../../to-do/delen-op-verzoek-afwijkingen.md
    title: "Delen op verzoek: afwijkingen tijdens de bouw"
generated: {by: claude-fable-5-2, at: 2026-12-15T16:13:54.482Z}
status: draft
---
# Na een herstart staat alles wat onderweg was weer open

## Context

Een voorstel waarop de gebruiker klikte, kan bij een herstart van de server nog onderweg zijn: bezig met versturen, of
wachtend op verbinding. Het contract van fase 5 liet een wachtend voorstel later vanzelf gaan.[^afwijkingen] Maar een voorstel staat
ook in het bewaarbestand van de server (`shares.json`), en wat daar bij de start "wachtend" staat, zou dan zonder klik
verstuurd worden. Dat maakt de bekende grens groter dat een programma met het token van de host zelf akkoord kan
geven ([Alleen de gebruiker geeft akkoord](alleen-de-gebruiker-geeft-akkoord.md)).[^afwijkingen]

Een controle bij de start (kwam een eerdere verzending al aan?) bleek zelf een risico: mislukte ze, dan bleef een
voorstel op "bezig" hangen, en een bewaarbestand kon er een valse "gedeeld" mee laten zien.[^afwijkingen]

## Besluit

- Bij de start gaat **alles wat onderweg was (bezig of wachtend) weer open**, met een nieuwe tijd, zodat het niet
  meteen verloopt. De kaart komt terug en vraagt opnieuw om akkoord.
- De server **verstuurt alleen op een klik die hij in dezelfde looptijd zag**. Wie klikte en wat er verstuurd is
  zonder antwoord, onthoudt hij alleen in het geheugen, nooit in `shares.json`.
- Er is **geen controle bij de start**. Klikt de gebruiker opnieuw en staat de inhoud al precies zo bij het team, dan
  is er niets te schrijven en is de uitkomst "gedeeld".
- Wat bij de start nog kan gaan, gaat opnieuw door dezelfde controles als bij het voorstel; wat ze niet haalt, blijft
  weg.[^afwijkingen]

## Gevolgen

- Er gaat niets verloren en niets gaat zonder klik naar het team.
- In het zeldzame geval dat een verzending wel aankwam maar de server het antwoord niet meer zag, ziet de gebruiker één
  keer een kaart voor iets wat al bij het team staat.
- Bewerkt een collega dezelfde notitie tussen de herstart en de tweede klik, dan is de uitkomst "conflict", met een
  kopie in `Niet gedeeld/`, terwijl de eerste verzending wel aankwam.[^afwijkingen]

## Niet gekozen

- **Wat wachtte na de herstart vanzelf versturen:** dan gaat er iets zonder klik van deze looptijd, op grond van een
  bestand op schijf.
- **Bij de start nagaan of een eerdere verzending aankwam:** een voorstel kan dan op "bezig" blijven hangen, of ten
  onrechte "gedeeld" tonen.[^afwijkingen]

Zie [Delen met het team](../../architectuur/delen.md) en [Het voorstel staat bij de server](voorstel-staat-bij-de-server.md).

[^afwijkingen]: Afwijkingen, P31 en P34 (fase 5).
