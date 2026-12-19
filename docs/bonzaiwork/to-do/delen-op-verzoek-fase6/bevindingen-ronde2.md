# Fase 6: bevindingen van de slotreviews op de oplosrondes (`8e15372f6..cdcdd4050`)

Twee reviews: principes, en één reviewer met de blik van juistheid en veiligheid. In orde: de weigeringen bij een
eigen taak delen houden stand tegen varianten; "alleen toetsen wat een actie verandert" laat geen nieuwe tekst
ongetoetst door; het delen met een kaart volgt nog precies de oude regels; afvinken kiest de juiste regel; elke plek
in de app die kan afvinken loopt via één functie; de bevestiging toont en verstuurt wat de voorvertoning gaf. Elke
oplossing van gedrag krijgt een test die het naspeelt en eerst faalt.

## Moet

N1. **(middel) Een gedeelde taak kan bij het team iets anders betekenen dan de voorvertoning bedoelt, en de gebruiker
krijgt een fout terwijl de taak al gedeeld en uit de eigen lijst gehaald is** (`packages/bonzaiwork-today/src/service.ts`
bij `formatTodoLine`, `removeTodo` en de controle achteraf; de oorzaak in `notation.ts:32-56`). Een regel met twee
namen of twee datums wordt bij het opnieuw opbouwen anders geordend: uit `@collega vraag @gebruiker om review` wordt
`vraag @gebruiker om review @collega`, en het team leest dan een andere eigenaar. De controle achteraf vindt de regel
niet terug en geeft `502`, ná het versturen en het weghalen.

Besluit van de regie: een regel die na opbouwen niet dezelfde tekst, eigenaar en datum teruggeeft als ervoor, kan
niet op deze manier gedeeld worden: de voorvertoning en het delen weigeren hem met `refused_content`. De controle of
de regel bij het team als taak gelezen wordt, gebeurt op de tekst die gestuurd gaat worden, vóór het versturen; na
het versturen kan het delen niet meer mislukken op iets wat vooraf te weten was.

N2. **(laag tot middel) Delen past de laatste regel van het team aan** (`scan.ts:145`, `appendTodoLine`). Het haalt
witruimte aan het eind van het bestand weg, dus ook van de laatste regel van het team, en maakt van `\r\n` een `\n`.
Die regel telt daardoor als gewijzigd en kan het delen blokkeren, en er verandert iets wat de gebruiker niet zag.
Laat de bytes van de laatste regel zoals ze waren: haal alleen lege regels aan het eind weg en gebruik het regeleinde
van het bestand.

N3. **(laag) Terugzetten kan ten onrechte zeggen dat de notitie al zo staat** (`team-history.ts:107`): de vraag
wordt beantwoord op de kloon vóór het bijwerken. Beslis `nothing_to_restore` op de bijgewerkte tekst, in dezelfde
stap waar de actie wordt toegepast.

N4. **Principes, moet.** In de app herhaalt `own` in `features/tasks/team-tick.ts` regel voor regel `act` uit
`useTodayAction` (met als gevolg twee bezig-vlaggen in `useDone`): één functie. In `team-action.ts` wordt
`problemOf` niet meer aangeroepen terwijl dezelfde voorwaarde ernaast is uitgeschreven: gebruik haar of haal haar
weg. In `service.ts` staat het pad van de eigen lijst van een project twee keer letterlijk: één functie.

## Klein, in dezelfde ronde

N5. De dialoog om een taak toe te voegen krijgt bij een project zonder eigen lijst de zin "Dat project staat niet op
deze laptop" (`service.ts:236`): zeg wat er aan de hand is (dit project heeft geen eigen lijst in Mijn agent).

N6. Principes, kan: het afknippen van een schuine streep aan het eind van een projectmap dient een geval dat niet
bestaat; twee vertalingen van een probleem naar een code (`refusalOf` naast `noteOutcome`); de soorten acties staan
in de breinen uitgeschreven waar ze uit `TEAM_ACTION_TITLES` kunnen volgen; de focus na een vinkje loopt via een
effect met een uitzondering voor de linter waar een callback volstaat; `useTeamTick` kiest nu voor elke taak en kan
zo heten; de laag in `team-tick.ts` die alleen de test dient.

## Vastgelegd, niet in deze ronde

- De voorvertoning weigert niet alles wat het delen weigert: een geheim, een onzichtbaar teken of code voor Obsidian
  in de regel komt pas na de klik aan het licht, met de reden erbij. Het is niet onveilig; de pakketten van de taken
  en de breinen delen die regels niet (afwijkingen G94).

## De controle op het geheel

De controleur speelde de acties zonder kaart na tegen de echte server, met een kale repository als team, liep de demo
headless door en draaide daarna alle controles. In orde: één commit per actie met alleen dat ene bestand, de vaste
titel en de ingestelde auteur; de sleutel van de client wordt geweigerd; een collega ertussen geeft het vinkje en
zijn regel, zonder dubbele regel; een eigen taak komt byte voor byte gelijk aan de voorvertoning bij het team en
verdwijnt uit de eigen lijst; een verouderde versie stuurt niets; terugzetten in elk foutgeval; zonder verbinding
gaat er niets en staat alles weer zoals het stond; de AI kan een taak van het team niet afvinken en zet een nieuwe
taak in de eigen lijst van het project; wat iemand rechtstreeks in de kloon schrijft, gaat nooit mee en komt in
`_bewaard/`. Alle tests, de e2e, de vier probes en de typechecks slaagden.

Wat hij vond, gaat naar fase 7 (afwijkingen G40 en G94): de lijst Bestanden houdt op bij 1000, gemeten met 1500
notities in één werkmap; en het contract tussen app en server en de demo zeggen dat de voorvertoning van een eigen
taak een geheim al weigert, terwijl de server dat pas bij het delen doet.
