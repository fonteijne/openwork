---
type: Decision
title: "Na een mislukte verzending staat de eigen versie in Niet gedeeld"
description: "Mislukt het delen, of is er een conflict, dan staat de kopie van het team weer op de stand van het team en komt de eigen versie van de gebruiker in Niet gedeeld/ in zijn werkmap; er raakt niets kwijt."
tags: [breinen, delen, privacy]
decision_id: kennisbank/na-mislukt-delen-eigen-versie-bewaard
decision_status: genomen
sources:
  - id: plan
    resource: ../../../../to-do/delen-op-verzoek.md
    title: "Delen op verzoek: van altijd synchroniseren naar /delen"
  - id: afwijkingen
    resource: ../../../../to-do/delen-op-verzoek-afwijkingen.md
    title: "Delen op verzoek: afwijkingen tijdens de bouw"
generated: {by: claude-fable-5-2, at: 2026-12-15T20:21:11.331Z}
status: draft
---
# Na een mislukte verzending staat de eigen versie in Niet gedeeld

## Context

Het voorstel staat alleen bij de server ([Het voorstel staat bij de server](voorstel-staat-bij-de-server.md)). Mislukt de
verzending, dan mag er niets halfgeschreven in de kopie van het team achterblijven, en mag de gebruiker zijn tekst niet
kwijtraken. Het persoonlijke brein en de werkmap zijn van de gebruiker.[^afwijkingen]

## Besluit

- De kopie van het team ontvangt alleen. Na een mislukte of afgebroken verzending gaat ze terug naar de stand van het
  team: wat BonzaiWork er schreef en vastlegde blijft niet staan, tenzij het naar het team is gegaan. De server
  controleert vóór het versturen dat wat is vastgelegd gelijk is aan wat is goedgekeurd, en gaat anders terug.
- Wat niet gedeeld is (een conflict of een fout), komt als **eigen versie** in de werkmap van het project, in
  `Niet gedeeld/<stempel>/<pad>`. Dat is een eigen map: nooit over iets heen en nooit door een koppeling heen, en hij
  wordt heel geschreven of niet. De namen zijn die van `_bewaard`: geen naam die een engine als instructies laadt, en
  een bezette naam krijgt een nummer ([Kopieën in de werkmap](../../architectuur/delen.md#kopieën-in-de-werkmap)). Wat
  daar komt, gaat mee in de geschiedenis van het persoonlijke brein.
- Hetzelfde geldt voor een voorstel waar de gebruiker op klikte en dat de lijst op een andere manier verlaat
  ([Wat de gebruiker goedkeurde, verlaat de lijst nooit zonder kopie](goedgekeurd-nooit-zonder-kopie.md)).
- De kaart zegt waar de eigen versie staat.
- Lukt het bewaren in de werkmap niet, dan blijft de tekst in de opslag van de server en gaat hij niet na 24 uur weg:
  dan is dit de enige kopie. Is de gedeelde laag weggehaald terwijl een voorstel wachtte, dan faalt dat voorstel met
  de eigen versie in de werkmap.[^afwijkingen]

## Gevolgen

- De gebruiker kan na een conflict de notities zelf samenvoegen of opnieuw laten aanbieden.
- `Niet gedeeld/` stapelt zich op; een opruiming of grens is er niet (zoals bij `_bewaard/`).
- Zonder verbinding is dit niet nodig: het voorstel wacht en gaat mee zodra het kan.

Zie [Delen met het team](../../architectuur/delen.md).

[^afwijkingen]: Afwijkingen, P22 en P35 (fase 5).
