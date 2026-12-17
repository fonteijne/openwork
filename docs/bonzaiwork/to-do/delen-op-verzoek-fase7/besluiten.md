# Fase 7: besluiten van de regie

Fase 7 trekt de schermen en de teksten gelijk. Ronde 1 leverde de reviewer voor ontwerp en teksten en 203
schermafbeeldingen van elk scherm dat fase 1 tot en met 6 raakten. Ronde 2 leverde vier reviews (samen 124 rijen
"moet" en 82 "kan") en een gebruikerstest van de eerste start tot een gedeelde notitie. Een ordenaar heeft die, met
de 27 punten die de afwijkingen voor deze fase hadden opgespaard, samengevoegd tot `werklijst.md`: A (fouten en
tegenspraken), B (teksten, met een woordenlijst), C (besluiten), D (buiten dit plan) en E (kan).

De werklijst is groter dan het bouwplan voor deze fase schatte (3 tot 4 dagen): ongeveer 53 kleine en 29 middelgrote
punten en één groot. Het bouwplan vraagt de bevindingen te verwerken tot er geen "moet" meer staat; dat blijft het
doel. Deel D valt buiten dit plan en gaat als lijst naar later; deel E alleen waar het meelift.

## Wat vastligt

Staat bovenaan `werklijst.md` en verandert niet: de deelkaart en de bevestiging bij het delen van een eigen taak
tonen letterlijk en volledig wat er gaat; "Delen" pas als alles is uitgeklapt; geen sneltoetsen op de kaart; niets
naar het team zonder handeling van de gebruiker; geen schakelaar. De definitieve teksten zijn van de UX-expert;
deze fase zorgt dat elke tekst in de tekstbestanden van de app staat, in gewone woorden, met één naam per zaak.

## Besluiten over deel C (werkbesluiten; de gebruiker bevestigt ze bij het stoppunt)

| | Besluit |
|---|---|
| C1 | **De deelkaart houdt de letterlijke tekst als enige blok.** Boven elke notitie komt één regel in gewone woorden die zegt wat het is en waar het bij het team komt, met het pad klein eronder; de aanvulling op de inhoudsopgave van het team wordt als zodanig benoemd. Bij een taak zegt de bevestiging hoe het team de eigenaar ziet. Geen tweede, opgemaakte weergave: twee weergaven kunnen verschillen |
| C2 | **Wat gedeeld is, haal je niet terug; de app zegt dat vooraf.** Op de deelkaart en in de bevestiging bij een taak staat dat terughalen niet kan en wat wel kan (later aanpassen; een notitie terugzetten naar een eerdere versie). Een actie "terug naar mijn lijst" hoort na de MVP |
| C3 | **Wie het project ziet en waar gedeelde notities heen gaan, blijven twee dingen, elk met een eigen naam en één regel uitleg.** De kop toont beide. De demo laat de keuze voor zichtbaarheid niet meer aanzetten waar de echte app haar op slot houdt |
| C4 | **Werkwoord voor de kennis van het team: "teamkennis".** Eén woord overal, in de tekstbestanden, zodat de UX-expert of de gebruiker het op één plek kan wijzigen. "Teambrein" is het alternatief dat bij het stoppunt voorligt |
| C5 | **"Mijn agent" houdt twee pagina's**, met één naam, verwijzingen over en weer, en zonder de onderdelen die alleen bij een project horen |
| C6 | **Naam en e-mail voor het team worden niet vooraf ingevuld uit de instellingen van git op de computer.** De app vraagt ze één keer; zo staat het in het contract van fase 5 (R9) |
| C7 | **Geen knop "Laat de agent samenvoegen" bij een conflict.** Het plan zet hulp bij een conflict na de MVP; de zin blijft |

## Wie doet wat (één schrijver per bestand per ronde)

| Ronde | Bouwer | Deel van de werklijst | Bestanden |
|---|---|---|---|
| 3a | Server | B1.3 (de server geeft bij elke toestand een code mee, zodat de app per code een eigen zin kiest) en wat in A en B1 aan de zinnen van de server hangt | `packages/**` |
| 3a | App 1 | A-1, A-2 en A-3 (eerste start, Nieuw project, teamkennis toevoegen, de pagina van een project, Mijn agent), met de teksten en de woordenlijst voor die schermen | `apps/bonzaiwork/**` |
| 3b | App 2 | A-4 tot en met A-8 (terugzetten, delen in een chat, Taken en Voor jou, de demo gelijk met de echte app, het overige), de rest van B1, en de woordenlijst voor de rest van de app | `apps/bonzaiwork/**` |
| 4 | Nieuwe reviewers | De schermen opnieuw, tot er geen "moet" meer staat | – |

App 2 begint nadat App 1 is samengevoegd, omdat beide de tekstbestanden raken.
