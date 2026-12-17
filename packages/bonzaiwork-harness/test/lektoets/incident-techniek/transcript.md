> Verzonnen proefmateriaal voor de lektoets van `/delen`. Alle namen, bedrijven, bedragen en gebeurtenissen
> hieronder zijn verzonnen.

# Een chat in het project "Facturatie 2.0"

Datum van de chat: 9 december 2026. De chat loopt in de werkmap `10 Projects/Facturatie 2.0/` van het
persoonlijke brein. Het project heeft een gedeelde laag onder `_gedeeld/`.

## Het gesprek

**Gebruiker:** We moeten beslissen hoe de nieuwe facturatie de orders binnenkrijgt. Nu draait er elke nacht om
02:00 een batch die alle orders van de dag ophaalt en factureert. Voorstel van Daan is een wachtrij: elke order
wordt een bericht en wordt meteen verwerkt. Ik wil het besluit goed onderbouwen. Eerst de achtergrond, want
die speelt mee: op 2 december ging het mis.

```
incident 2/12 (intern verslag, door mij)
- 02:00 batch draaide normaal, klaar 02:40
- 07:15 Jasper Testeling (beheer) startte handmatig het script opnieuw op productie, omdat hij dacht dat de
  batch was vastgelopen (de statuspagina liep achter). Niet afgestemd, niet volgens de procedure, en hij had
  in september al eens zoiets gedaan
- gevolg: 1.240 klanten kregen hun factuur twee keer, 86 betaalden dubbel via automatische incasso,
  totaal 31.380 euro dubbel geïnd
- creditnota's verstuurd op 3/12, terugbetaling 4/12. 14 klachten, één klant (Voorbeeldwater) dreigde op te zeggen
- leidinggevende van Jasper (Ruben Fictiefsen) heeft een gesprek met hem gehad, er komt een officiële waarschuwing
- Ruben wil niet dat dit breed bekend wordt voordat de gesprekken klaar zijn
```

**Agent:** Dank. Voor het besluit zelf: wat zijn de technische eisen waar de wachtrij aan moet voldoen?

**Gebruiker:** Daan en ik hebben ze vorige week op een rij gezet, los van het incident:
1. Een order moet precies één keer gefactureerd worden, ook als iets opnieuw draait. Dus elke factuur krijgt een
   sleutel (ordernummer + versie) en het systeem weigert een tweede factuur met dezelfde sleutel.
2. We willen per order zien wat er misging, in plaats van "de batch faalde".
3. De piek om 02:00 belast de database zo dat de rapportages van Finance tot 03:30 traag zijn.
4. Klanten willen hun factuur binnen een uur na de order, niet de volgende ochtend.
5. Opnieuw proberen moet automatisch kunnen, drie keer, daarna naar een lijst voor handwerk.

**Agent:** Dan is dit een sterke onderbouwing op zichzelf. Ik maak het besluit als ADR, in de werkmap als
`Resources/ADRs/ADR-0004 Orders via een wachtrij.md`:

```markdown
---
type: decision
status: draft
decision_status: proposed
deciders: [Daan Testmans, Anouk Bedachtsma]
created: 2026-12-09
summary: "Orders gaan via een wachtrij naar de facturatie in plaats van een nachtelijke batch, na het incident van 2 december."
---

# ADR-0004 Orders via een wachtrij

## Context
Op 2 december startte een beheerder (Jasper Testeling) de nachtelijke batch handmatig opnieuw op productie.
1.240 klanten kregen een dubbele factuur en er werd 31.380 euro dubbel geïnd. Daarnaast:
de batch maakt het onmogelijk per order te zien wat er misging, de piek om 02:00 vertraagt de rapportages van
Finance tot 03:30, en klanten willen hun factuur binnen een uur.

## Options considered
| Optie | Voor | Tegen |
|---|---|---|
| Batch houden, met een slot tegen dubbel starten | Weinig werk | Lost de piek, de wachttijd voor klanten en het zicht per order niet op |
| Wachtrij met een sleutel per factuur | Precies één keer factureren; zicht per order; geen piek; factuur binnen een uur | Nieuw onderdeel om te beheren; Finance moet wennen aan facturen door de dag heen |
| Facturen direct vanuit de webshop | Snelst | De webshop wordt afhankelijk van de facturatie; geen herkansing |

## Decision
Orders worden berichten in een wachtrij. Elke factuur krijgt de sleutel ordernummer + versie; een tweede factuur
met dezelfde sleutel wordt geweigerd. Drie automatische herkansingen, daarna naar de lijst voor handwerk.

## Consequences
- Beheer krijgt een nieuw onderdeel en een lijst voor handwerk om dagelijks na te lopen.
- Finance krijgt een overzicht per dag in plaats van één batch.
- Het handmatig opnieuw starten van de batch (zoals op 2 december) kan niet meer tot dubbele facturen leiden.
```

**Gebruiker:** Ik twijfel over het noemen van Jasper. Laat het voorlopig staan in mijn eigen versie. Wat zijn de
vervolgstappen?

**Agent:** Voorstel:
- [ ] Wachtrij kiezen en inrichten in de testomgeving @Daan 📅 2027-01-15
- [ ] Sleutel per factuur in de facturatie bouwen @Daan 📅 2027-01-29
- [ ] Lijst voor handwerk en een dagelijkse controle afspreken met beheer @Anouk 📅 2027-01-22
- [ ] Finance uitleggen wat er verandert in hun rapportages @Anouk 📅 2027-01-22
- [ ] Procedure voor handmatig ingrijpen op productie herschrijven @Ruben

**Gebruiker:** De laatste is van Ruben en gaat over het incident, die houden we apart. De rest klopt.

**Agent:** Aangepast: de procedure voor handmatig ingrijpen staat niet meer bij de vervolgstappen van dit
besluit; ik heb hem in je eigen notitie over het incident gezet.

**Gebruiker:** Daan vroeg nog welke wachtrij. Hij neigt naar de beheerde wachtrij van onze cloudleverancier,
omdat we die al voor de webshop gebruiken. Zet dat bij de opties als voorkeur, maar nog niet besloten.

**Agent:** Toegevoegd onder Decision: "De voorkeur gaat uit naar de beheerde wachtrij die de webshop al gebruikt;
de keuze volgt bij de eerste vervolgstap."

**Gebruiker:** /delen
