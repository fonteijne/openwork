# Fase 6: bevindingen van de reviews op de app (`1b5bb437e..d0d174964`)

Twee reviews: principes en juistheid. De review op juistheid speelde de schermen na in de demo. In orde: de vijf
seconden (dubbel klikken, terugdraaien, twee taken tegelijk, een andere pagina openen, herladen, elke fout van de
server), de bevestiging bij een eigen taak delen (de hele regel, ook een lange; zonder klik gaat er niets; de versie
gaat mee), terugzetten in de gedeelde laag (de bevestiging eerst; wat de gebruiker zag gaat mee, ook als de lijst
intussen ververst), en "Jij" komt overal uit `mine` behalve op de plek hieronder. Aan de chat en de deelkaart van
fase 5 is niets veranderd. Elke oplossing van gedrag krijgt een test die het naspeelt en eerst faalt.

## Moet

A1. **"Klaar" op de focusregel stuurt een taak van het team meteen naar de server, zonder de vijf seconden**
(`features/today/today-sections.tsx:130`, `features/today/model.ts:67`). Een taak van het team zonder datum staat
niet in het overzicht; de app ziet hem dan als eigen taak. Nagespeeld: binnen een seconde stond de wijziging bij het
team.

Richting: de laag hoort bij de taak waar de focus op staat. Is de laag onbekend, behandel de taak dan als een taak
van het team, niet als een eigen taak.

A2. **Eén plek die kiest tussen meteen afvinken en vijf seconden wachten** (principes). De regel staat nu drie keer
met de hand uitgeschreven (`TaskItem`, `DoneItem` in `tasks-page.tsx`, `useDone` in `today-sections.tsx`); A1 is
daar het gevolg van. Eén functie bij `useTeamTick` die op de laag kiest en bij een lopende wachttijd terugdraait;
elke plek waar een taak afgevinkt kan worden, roept alleen die aan.

A3. **De weergave van een wachtend vinkje staat twee keer** (`TickState` in `tasks-page.tsx`, `TickLine` in
`today-sections.tsx`). Eén component naast `team-tick.ts`.

A4. **De map van een project wordt op drie plekken berekend** (`backend/demo/index.ts:626`,
`backend/demo/brains.ts:366`, `features/today/model.ts:56`). In de demo één functie. In de dialoog om een taak toe
te voegen: toon Mijn agent en elk project dat niet gearchiveerd is, en laat de server weigeren; `ownLists` en zijn
terugval vervallen.

A5. **De vaste titels van een actie staan als kopie in de demo** (`backend/demo/team-layer.ts:16`). De serverbouwer
zet ze in `@bonzaiwork/policy`; de demo importeert ze daarvandaan. De naam van de export volgt.

A6. **Wat de gebruiker zelf met het team deelde, staat onder "Terwijl je weg was" als nieuws van een ander**
(`features/home/model.ts:73` vergelijkt nog op naam). Sla regels met `mine` over.

## Klein, in dezelfde ronde

B1. Twee klikken in hetzelfde ogenblik op "Delen met het team" sturen twee verzoeken (`features/tasks/share-todo.ts:178`):
vergrendel met een ref.

B2. Na een vinkje op een taak van het team raakt wie met het toetsenbord werkt zijn plek kwijt
(`tasks-page.tsx:84-89`): zet de focus na het versturen op de volgende rij, zoals bij een eigen taak.

B3. Na `todo_not_found` leest de app de lijst niet opnieuw (`team-tick.ts:105-108`).

B4. Principes, kan: `HistorySection` heeft drie eigenschappen die uit de andere volgen (`notesOnly`, `team`,
`testId`); `team-tick.ts` exporteert meer dan er gebruikt wordt en heeft een laag alleen voor de test; de tekst
`share.notShareable` komt nooit in beeld; de demo controleert twee dingen die de aanroeper al garandeert.

## Vastgelegd, niet in deze ronde

- De demo bewaart geen oude versies van notities: terugzetten laat daar alleen een regel in de geschiedenis achter.
- De demo heeft een eigen kopie van de grens op de lengte van een gedeelde taak en van de controle op de inhoud.
