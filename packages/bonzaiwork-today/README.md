# @bonzaiwork/today

De persoonlijke agent op Vandaag: de taken over de breinen, deadlines en beloftes, agenda en mail op één plek, en de
rondes van de agent als routines. Ontwerp en stand: [`docs/bonzaiwork/persoonlijke-agent-plan.md`](../../docs/bonzaiwork/persoonlijke-agent-plan.md);
de taken op twee lagen staan in de kennisbank ([Persoonlijke agent](../../docs/bonzaiwork/kennisbank/knowledge/architectuur/persoonlijke-agent.md)).

Twee ingangen:

- `@bonzaiwork/today`: de server-hooks (`createTodayHooks`): routes onder `/bonzaiwork/today`, de MCP-server van de agent,
  de opslag (`today.json`) en de koppeling met Microsoft 365. Gebruikt Node.
- `@bonzaiwork/today/model`: het zuivere deel voor de app en haar demo, zonder I/O en zonder Node: de typen van de routes,
  de notatie van een taakregel, het kiezen en groeperen (`rankTodos`, `pickStart`, `upcomingRows`, `unlistedTodos`,
  `visibleItems`) en het lezen van antwoorden (`readView`, `readTodo`). Server en demo gebruiken dezelfde functies, dus
  ze lezen, rangschikken en groeperen gelijk.

## Wat het leest en waar het schrijft

Een taak is een regel met een vakje in een Markdown-bestand, in het persoonlijke brein of in de gedeelde laag van een
project (`Todo.layer`: `own` of `shared`; `brainKind` staat er nog naast, afwijking G91). Het doorloopt de mappen bij elke
aanvraag; wat de breinen als bewaarde kopieën noemen (`kept`) en mappen met een punt slaat het over. Schrijven verandert
één regel en niets anders in het bestand.

- Een **nieuwe taak** komt altijd in een eigen lijst (`taken.md` in de werkmap van het project, of in Mijn agent zelf).
- Een taak in de gedeelde laag **afvinken** en een eigen taak **delen** gaan zonder kaart naar het team, langs één ingang
  die de brains-hooks geven (`TodayBrains.share`, in de brains `shareToTeam`). Dat pakket importeert dit niet en andersom;
  de typen zijn structureel gelijk en de typecheck van `@bonzaiwork/server-hooks` houdt ze bij elkaar.
- Een taak langer dan `TODO_TEXT_MAX` tekens, of met een afbeelding of HTML erin (`NOT_A_PLAIN_LINE`), deelt Vandaag niet
  zonder `/delen` (uit `@bonzaiwork/policy`).

## Twee lijsten

`TodayView` heeft naast "Start hier" twee lijsten met de open taken van de gebruiker:

| Veld | Wat | Titel in de app |
|---|---|---|
| `upcoming` | taken met een datum binnen 30 dagen (ook achterstallige), en afspraken, op volgorde | "Komt eraan" |
| `unlisted` | de open taken van de gebruiker die `upcoming` weglaat: zonder datum, of over meer dan 30 dagen (`unlistedTodos`) | "Zonder datum of over meer dan 30 dagen" |

Samen zijn het `counts.mine`. Zo verdwijnt geen taak uit beeld doordat ze geen datum heeft.

`pnpm --filter @bonzaiwork/today test` en `typecheck`.
