# Fase 6: de uitwerking van het contract (types, routes, verdeling)

Geschreven door de ontwerper, op de code van `34ed139bb`, bij de besluiten in `contract.md`. Bindend voor de bouwers,
samen met wat de regie onderaan `contract.md` over de open punten besliste.

## 0. Waar de besluiten niet precies op de code passen

1. **T3 tegenover de padregel.** `sharedPathRefusal` (`packages/bonzaiwork-brains/src/share.ts:226-249`) weigert ook paden die het team al heeft: `_system/…` behalve `_system/Index.md`, `harness/…`, de instructiebestanden en de mappen van de app. Een vakje in zo'n bestand staat wel in de lijst, maar kan niet via `sendToTeam`.
   - Kleinste alternatief: de lijst toont de taak, en afvinken geeft `409 refused_path` met een zin.
   - Geen uitzondering op de padregel.
2. **T2 tegenover `appendsTo`.** `appendsTo` (`share.ts:261`) geldt voor `taken.md`. Daardoor voegt `planNotes` (`sync.ts:1475-1483`) bij een gelijktijdige wijziging samen met `--union`, en dat houdt bij dezelfde gewijzigde regel beide versies over: een dubbele taak.
   - Oplossing zonder `sync.ts` te wijzigen: een actie zonder kaart stuurt altijd met `appends: false` en leest bij `conflict` zelf opnieuw (§1).
3. **H3, "intussen".** De server heeft een ijkpunt nodig voor wat de gebruiker zag. Ik voeg `seen` toe aan het verzoek: de commit bovenaan de gedeelde geschiedenis die de app toonde (§3). Dat staat niet in het contract van de regie (open punt 2).
4. **T8, toevoegen.** Na fase 6 heeft geen enkele invoer van `taak_toevoegen` de gedeelde laag als doel. Er valt dus niets te weigeren. De zin staat in de beschrijving van het hulpmiddel en in het antwoord.
5. **T9 past.** Het akkoord is `POST /bonzaiwork/brains/proposals/:proposalId` met `auth: "host-token"` (`server-hooks.ts:1240`). De POST-routes van Vandaag vragen al `host-token` (`today/src/hooks.ts:206-254`). De app stuurt de sleutel van de host mee (`live/today.ts`, `host: true`, en `X-OpenWork-Host-Token` in `live/http.ts:32`). Alle drie de nieuwe routes kunnen dus hetzelfde vragen.

---

## 1. De ene ingang naar het team zonder kaart: `shareToTeam`

**Waar:** een nieuw bestand `packages/bonzaiwork-brains/src/team-action.ts`. `server-hooks.ts` krijgt alleen de aansluiting (§3 van het bouwplan).

```ts
export type TeamActionKind = "todo_done" | "todo_open" | "todo_shared" | "note_restored";
export type TeamAction = {
  kind: TeamActionKind;
  /** Path in the shared layer, with "/". */
  path: string;
  /**
   * Makes the new text from the team's text now (null: the file is not there). Server code, pure and synchronous.
   * Called again on every re-read. null back: nothing to do (the line is gone, it is already so) → "changed".
   */
  apply(current: string | null): string | null;
};
export type TeamActionProblem = "secret" | "hidden_characters" | "too_large" | "unsafe_path" | "other";
export type TeamActionResult =
  | { ok: true; commit: string }
  | { ok: false; reason: "changed" | "offline" | "author_missing" | "no_layer" | "read_only" | "no_access" | "refused" | "failed";
      problem: TeamActionProblem | null; path: string | null; line: number | null };

export function createTeamActions(host: {
  layer(projectId: string): BrainSync | null;   // only kind "project"
  author(): Author | null;                       // registry.author, never a guess (T6)
  readOnly(): boolean;
  refresh(projectId: string): Promise<void>;     // access.refresh (≤3 s)
  log: Log;
}): { shareToTeam(projectId: string, action: TeamAction): Promise<TeamActionResult> };
```

**Wat de aanroeper meegeeft:** alleen de soort actie, het pad en `apply`. `apply` is servercode die de nieuwe tekst maakt uit de tekst van het team, uit de eigen `taken.md` of uit de geschiedenis van het team. Er gaat geen tekst uit een HTTP-verzoek in. De titel van de commit komt nooit van de aanroeper.

**Vaste titels (T6)**, als `TEAM_ACTION_TITLES` in `messages.ts`:
- `todo_done`: "Taak afgevinkt"
- `todo_open`: "Taak weer open"
- `todo_shared`: "Taak gedeeld"
- `note_restored`: "Notitie teruggezet"

Het bericht is `${title}\n\nGedeeld via BonzaiWork\n`, zoals bij `sharing.ts:312`.

**Volgorde van de controles.** Alleen bestaande bouwstenen, geen tweede set regels.
1. `host.readOnly()` → `read_only`.
2. `host.author()` is null → `author_missing`. Er gaat dan niets.
3. `host.layer(projectId)` ontbreekt → `no_layer`.
4. `await host.refresh(projectId)`.
5. Een lus van hooguit **3** keer:
   1. `layer.teamBase([path])`. Null geeft `failed`; een `refusal` geeft `refused` (`too_large` → `too_large`, anders `unsafe_path`).
   2. `sharedPathRefusal(path, base !== null)`. Een weigering geeft `refused`/`unsafe_path`.
   3. `content = action.apply(previous)`. Null geeft `changed`.
   4. `notesProblems([{ path, content, team: previous, merged: false }])`. Het eerste probleem geeft `refused`, met het soort probleem, het pad en de regel.
   5. `layer.sendToTeam({ notes: [{ path, content, base, appends: false }], message, author, sent, sending })`. `sent` is een lokale lijst per aanroep (B7).
   6. Uitkomst:
      - `shared` → `{ ok: true, commit }`.
      - `waiting` → `offline` (T7). Er komt niets in `shares`, niets in de wachtrij en niets in `Niet gedeeld/`.
      - `conflict` → **door naar de volgende keer in de lus**: opnieuw lezen en opnieuw `apply`.
      - `failed`:
        - `secret`, `hidden_characters`, `too_large` en `unsafe_path` → `refused`;
        - `read_only` en `no_access` → zichzelf;
        - `not_clean`, `layer_gone` en `unknown` → `failed`.
6. Na drie keer `conflict` → `changed`.

**Waarom er nooit een regel dubbel komt (T2):**
- Met `appends: false` komt `planNotes` nooit bij `merge-file --union`. Heeft het team het bestand sinds `base` gewijzigd, dan geeft het `conflict` terug, vóór `recordNotes`. Er is dan niets geschreven of gepusht.
- Wordt een push geweigerd, dan doet `sendToTeam` zelf `continue`. Daarna vindt `planNotes` een nieuwe `current` en geeft `conflict`. Onze lus leest dan opnieuw: `teamBase` leest de HEAD die `sendToTeam` net heeft bijgewerkt.
- `apply` werkt elke keer op de verse tekst. Afvinken zoekt de regel op zijn kenmerk en verandert alleen het vakje. Delen voegt een regel alleen toe als er nog geen open taak met dezelfde tekst staat; anders geeft het `current` ongewijzigd terug. `planNotes` slaat dan alles over en `sendToTeam` meldt `shared` met de HEAD. Het werkt dus ook als je het twee keer doet.
- Vinkte een collega dezelfde taak al af: is dat voor de eerste lezing, dan geeft `apply` null (`changed`). Is het tussen de lezing en het sturen, dan is `object === current`, wordt er niets gestuurd en is de uitkomst `shared`.
- `appendsTo` en `--union` blijven alleen gelden voor deelvoorstellen via `brein_delen` (open punt 1).

**Aansluiting in `server-hooks.ts`:**
- `const teamActions = createTeamActions({ layer, author: () => registry.author, readOnly, refresh: access.refresh, log })`, met dezelfde `layer` en `readOnly` als bij `createSharing`.
- `todayAccess.share = teamActions.shareToTeam`.
- De route uit §3 gebruikt dezelfde functie.
- `sync.ts` hoeft hiervoor niet te veranderen.

---

## 2. Taken (6A)

### Types, in `packages/bonzaiwork-today/src/types.ts`
```ts
export type TodoLayer = "own" | "shared";
export type Todo = { …as now…; layer: TodoLayer; /** The project the to-do belongs to; null: Mijn agent itself. */ projectId: string | null };
export type DoneEntry = { …as now…; layer: TodoLayer };   // reading an older store: "own"
```
- `brainKind` blijft voorlopig staan (open punt 9).
- Een eigen taak van een project houdt `brainId` = het persoonlijke brein. Daardoor blijft `todoId` voor bestaande eigen taken gelijk.
- `read.ts`: `readTodo` leest `layer` (ontbreekt het, dan afgeleid uit `brainKind`) en `projectId`. De lezer van `DoneEntry` leest `layer`.

### `TodayBrains`, in `today/src/hooks.ts`
```ts
export type TodayBrains = {
  brains(): …as now…;                       // a layer keeps readOnly: true
  /** Every workspace whose folder sits directly in `<personal>/10 Projects/`, with or without a layer. */
  projects(): Promise<Array<{ id: string; name: string; /** "10 Projects/<map>", relative to the personal brain */ folder: string; shared: boolean }>>;
  /** The project of the engine session (its root chat), from the engine; null for Mijn agent or unknown. */
  projectOfSession(sessionId: string): Promise<string | null>;
  author(): Author | null;
  changed(brainId: string): Promise<void>;
  share(projectId: string, action: TeamAction): Promise<TeamActionResult>;
};
```
- `TeamAction` en `TeamActionResult` staan hier een tweede keer, structureel gelijk aan die in `team-action.ts`. De pakketten importeren elkaar niet.
- Of ze gelijk blijven, controleert de typecheck van `packages/bonzaiwork-server-hooks` (`createTodayHooks({ brains: brains.todayAccess })`, r.34).

**Implementatie in brains:**
- `projects` uit `host.workspaces()`, met dezelfde controle als `addShared` (`server-hooks.ts:985`). `shared` = `syncs.get(id)?.snapshot.kind === "project"`.
- `projectOfSession` = `chatOf(sessionId).workspaceId`, maar alleen als die in `projects()` staat.

### Taken lezen
In `service.scan` komt er per taak een laag en een project bij:
- **Persoonlijk brein**, pad begint met `${folder}/` van een project: `layer: "own"`, `projectId` = dat project.
- **Persoonlijk brein**, ander pad: `layer: "own"`, `projectId: null`.
- **Kloon**: `layer: "shared"`, `projectId` = het id van de laag.

`_gedeeld` wordt niet gevolgd; dat blijft zo.

### Routes
Alle routes `host-token`, behalve de GET. `403 read_only` op een apparaat dat alleen mag lezen, zoals nu.

| Methode en pad | Verzoek | Antwoord |
|---|---|---|
| `GET /bonzaiwork/today/todos` | – | `200 {items: Todo[]}` |
| `POST /bonzaiwork/today/todos` | `{text, projectId?: string\|null, owner?, due?, waiting?}` | `201 {todo}`, altijd `layer: "own"` |
| `POST /bonzaiwork/today/todos/:todoId/done` | `{done: boolean}` | `200 {todo}` |
| `POST /bonzaiwork/today/todos/:todoId/share` (nieuw) | `{}` | `200 {todo}`: de taak zoals hij bij het team staat, met een nieuw id |

**Toevoegen:**
- `projectId` null, of het id van het persoonlijke brein: `taken.md` in de wortel van het persoonlijke brein.
- Een project: `<folder>/taken.md` in het persoonlijke brein. Het bestand ontstaat als het er niet is.
- Geen eigenaar als standaard. Het veld heet nu `projectId`; `brainId` vervalt.
- `addTodo(brain, input, file = TODO_FILE)` krijgt het bestand als argument.
- Fouten: `400 invalid_todo`, `400 invalid_date`, `404 project_not_found`, `409 no_personal_brain`.

**Afvinken en terugzetten (`.../done`):**
- *Eigen taak:* zoals nu (`setTodoDone`, daarna `deps.changed`).
- *Taak van het team:* `deps.share(todo.projectId, { kind: done ? "todo_done" : "todo_open", path: todo.path, apply })`.
  - `apply`: `todosInText(projectId, path, current)`, zoek `id`. Niet gevonden, of `done` staat al zo: geef null. Anders verander alleen die regel met `setDone(line, done)` en behoud de regeleinden.
  - Geen `deps.changed`.
  - Het geheugen (`done`, `focus`, `pinned`, `steps`) gaat zoals bij een eigen taak.
- Het kenmerk is de hash van brein, pad, tekst en volgnummer. Daarmee vindt `apply` de regel terug, ook als een collega er regels boven zette.
- Fouten: `404 todo_not_found`, `409 todo_changed` en de foutcodes van het delen hieronder.
- `setDone(id, done, origin: "app" | "ai")`. Met `ai` en een taak van het team: `409 team_todo` met de zin uit T8, zonder dat `share` wordt aangeroepen.

**Delen (`.../share`):**
1. De taak moet `layer: "own"` hebben, anders `409 not_own`.
2. Er moet een `projectId` zijn, anders `409 no_project`.
3. Het project moet een laag hebben (`projects().shared`), anders `409 no_layer`.
4. De regel wordt opnieuw gemaakt uit wat de verse scan van de eigen `taken.md` las: `formatTodoLine({text, owner: todo.owner ?? handles[0] ?? null, due, dueKind, done})`.
5. `share(projectId, { kind: "todo_shared", path: "taken.md", apply })`.
   - `apply`: staat er al een open taak met dezelfde tekst (zonder hoofdletters), geef `current`. Anders `current` (of `"# Taken\n"`) met de regel erachter, zoals `addTodo` het opbouwt.
6. Bij `ok`: `removeTodo(personal, id, path)` (nieuw in `scan.ts`, haalt die ene regel weg) en `deps.changed(personal.id)`.
   - Lukt het weghalen niet omdat de regel intussen veranderd is, dan is het antwoord toch `200`. De gedeelde taak staat er, en de eigen regel blijft staan.
7. Weigert de controle, dan blijft de eigen lijst onaangeroerd.

**Foutcodes van het delen**, voor `done` en `share` hetzelfde:

| `reason` | Antwoord |
|---|---|
| `changed` | `409 todo_changed` |
| `offline` | `503 offline` |
| `author_missing` | `409 author_missing` |
| `no_layer` | `409 no_layer` |
| `read_only` | `403 read_only` |
| `no_access` | `403 no_access` |
| `refused` | `409 refused_secret` / `refused_hidden_characters` / `refused_too_large` / `refused_path` / `refused` |
| `failed` | `502 share_failed` |

- Het probleem zit in de code zelf, zodat `BackendError` niet hoeft te veranderen.
- De body blijft `{code, message, userMessage}`.
- De app wacht hooguit 240 s, zoals bij `decideShare`.

### Hulpmiddelen van de AI (`mcp.ts`, T8)

`handleTodayMcp` leest `_meta["ai.opencode/sessionID"]`, net als `brains/src/mcp.ts:347`, en geeft dat door aan `callTodayTool`.

**`taak_toevoegen`**
- Het argument `brein` wordt `project`.
- Beschrijving: *"Zet een taak in de eigen lijst van de gebruiker (taken.md). In een chat in een project komt hij in de eigen lijst van dat project; met project: in dat project; anders in het persoonlijke brein. Je zet nooit zelf een taak in de gedeelde lijst van het team: een taak delen doet de gebruiker in de app, en iets nieuws voor het team gaat via /delen. eigenaar is de @naam van wie het doet; datum als JJJJ-MM-DD; wacht_op=true als de gebruiker op iemand anders wacht."*
- Antwoord: *"Taak {id} staat in de eigen lijst van {project of Mijn agent} ({pad}). Alleen de gebruiker ziet hem; delen met het team doet de gebruiker in de app."*

**`taak_afvinken`**
- Beschrijving: *"Vink een eigen taak af. Alleen als de gebruiker dat vraagt of als je de taak aantoonbaar zelf hebt afgerond. Een taak van het team vink je niet af: dat doet de gebruiker in de app."*
- Weigering bij een taak van het team: *"Deze taak staat in de gedeelde lijst van het team. Afvinken doet de gebruiker zelf in de app (Taken of Vandaag); zeg de gebruiker dat de taak klaar lijkt. Iets nieuws voor het team gaat via /delen."*

**`taken_lijst`:** elke regel krijgt `· eigen` of `· team`.

**Verder:**
- `acceptCommitment` en `proposeCommitment` kijken in `projects()` en schrijven in de eigen lijst van het project.
- `startFocus` gebruikt `projectId ?? brainId` als project van de chat.

---

## 3. Geschiedenis (6B)

**Type.** Overal `BrainHistoryEntry = { commit, author, at, title, chatId, files, mine: boolean }`.
- `mine`: het e-mailadres van de commit (`%ae`) is gelijk aan `registry.author.email`, zonder hoofdletters. Zonder ingestelde auteur is het `false`.
- Het adres gaat niet naar de app.
- `sync.history(limit, under: string | null = null)` geeft `HistoryEntry & { email }` terug en zet bij `under` `-- <under>` achter `git log`. De route haalt `email` eraf.

**`GET /bonzaiwork/brains/:workspaceId/history?layer=own|shared`** (H1)
- *Id van het persoonlijke brein:* zoals nu. `layer` doet niets. Dit gebruikt de pagina van Mijn agent.
- *Project* (een workspace direct in `10 Projects/`, met of zonder laag):
  - `layer=own`: de geschiedenis van het persoonlijke brein onder `<folder>/`. `files` zijn de paden in het persoonlijke brein en alleen die onder die map. Zonder persoonlijk brein: `409 personal_missing`.
  - `layer=shared` (de standaard): de kloon. Zonder laag: `409 not_shared`.
- Anders `404 brain_not_found`.
- Antwoord: `200 {entries}`.

**H2:** `POST /:workspaceId/restore` blijft zoals het is (`personalOnly`). De app zet een regel uit de eigen geschiedenis terug met het **id van het persoonlijke brein**.

**H3, nieuw: `POST /bonzaiwork/brains/:workspaceId/shared/restore`** (`host-token`), met verzoek `{commit, path, seen}`:
1. `400 invalid_body` als een van de drie velden ontbreekt.
2. `409 not_shared` als er geen laag is.
3. `access.refresh(id)`.
4. `commit` moet in de geschiedenis van de laag staan, anders `404 commit_not_found`.
5. `seen` moet een voorouder zijn van HEAD, en `git log seen..HEAD -- path` moet leeg zijn. Anders `409 note_changed`.
6. De oude versie is de blob op `${commit}^:path`. Lezen gaat via een nieuwe methode op `BrainSync`, zoals `teamVersion(commit, path)`:
   - geen blob: `409 would_remove`;
   - geen tekst, of groter dan `SHARE_LIMITS.noteBytes`: `409 refused_too_large` of `refused`.
7. `expected` = de tekst op HEAD nu.
8. `shareToTeam(id, { kind: "note_restored", path, apply: (current) => current === expected ? old : null })`.
9. `200 {commit}`. Foutcodes zoals in §2, met `note_changed` waar daar `todo_changed` staat.

Een hele wijziging terugdraaien en een bestand weghalen kan niet; zo staat het in het contract van de regie.

**Vandaag:** `todayAccess.projects`, `projectOfSession` en `share` zoals in §2.

---

## 4. Updates (U1)
- Updates haalt alleen `brains.history(projectId, "shared")` op, met `mine`.
- `buildUpdates` houdt als bronnen `chats`, `brainHistory`, `audit` en `routines`.
- **`files`, `changedIn` en `you` vervallen**:
  - het soort gebeurtenis `"file"` verdwijnt;
  - `useProjectFiles` verdwijnt uit `updates-tab.tsx`;
  - het filter op de eigen naam (`project-model.ts:97-99`) verdwijnt.
- Elke commit van de kloon telt, ook een commit die niet via BonzaiWork kwam.
- `mine` toont de regel als "Jij …".
- Een project zonder laag heeft van het brein niets in Updates.
- Er komt geen route voor Updates op de server.

---

## 5. De app (6C)

**Types (`backend/types.ts`):**
- `BrainHistoryEntry.mine`.
- `brains.history(projectId, layer?: "own" | "shared")`.
- `brains.restoreShared(projectId, {commit, path, seen}): Promise<{commit}>`.
- `TodayBackend.addTodo({text, projectId, due})`.
- `TodayBackend.shareTodo(todoId): Promise<Todo>`.
- `keys.brainHistory(projectId, layer)`.
- Live: wachttijd 240 s voor `done`, `share` en `shared/restore`.

**De vijf seconden (T1):**
- Eén opslag in de app zelf, niet per pagina, zodat een andere pagina openen niets stopt. Bijvoorbeeld `features/tasks/team-tick.ts`, met een hook die zowel Taken als Vandaag gebruiken.
- Een klik op een taak van het team, ook om hem weer open te zetten:
  - de taak staat meteen in de nieuwe stand, met "Ongedaan maken";
  - pas na 5 s volgt `setDone`;
  - binnen die tijd terugdraaien stuurt niets;
  - sluit de app binnen die tijd, dan is er niets gedeeld.
- Een fout zet de taak terug zoals hij stond, met een zin per foutcode. Bij `todo_changed` haalt de app de lijst opnieuw op. Bij `author_missing` zegt de zin waar je naam en e-mail invult.
- Een eigen taak gaat direct, zoals nu.

**Taken en Vandaag:**
- Twee groepen, per `todo.layer`: eigen en team.
- `BrainName` noemt het project via `projectId`, anders Mijn agent.
- De actie "Delen met het team" staat alleen bij een eigen taak met `projectId` van een project met laag. Of er een laag is, leest de app uit `useBrains`.
- `AddTodoDialog` biedt Mijn agent en elk project aan, altijd de eigen lijst.
- `DoneItem` gebruikt de vijf seconden als `entry.layer === "shared"`.

**Tabblad Brein (`brain-tab.tsx`, `history.tsx`):**
- *Met laag:* twee keer `HistorySection`.
  - **Eigen:** `layer: "own"`. Terugzetten zoals nu (notitie en beurt), op het id van het persoonlijke brein.
  - **Gedeeld:** `layer: "shared"`. Alleen "Zet deze notitie terug", na een bevestiging die zegt dat het team dit krijgt. `seen` = `entries[0].commit`.
- *Zonder laag:* `AddShared` en alleen de eigen geschiedenis.
- "Jij" komt uit `entry.mine`, niet meer uit de naam.

**Updates:** zoals in §4.

**De regel onder een beurt (C1):**
- `BrainTurnLine` staat alleen nog in de chat van Mijn agent, en alleen als het persoonlijke brein een eigen repository heeft. De teksten zonder "gedeeld" (vervangen `copy.ts:1151-1152`).
- In een projectchat staat alleen `ShareTurnLine`.

**Demo (D1):**
- Eigen taken per project in `10 Projects/<map>/taken.md` van Mijn agent (`brainId` = het persoonlijke brein). Taken van het team in `taken.md` van de laag.
- Toevoegen nooit in de laag.
- Afvinken, delen en terugzetten zetten een commit in de gedeelde geschiedenis van de demo, met de vaste titel en `mine: true`.
- Eigen geschiedenis gefilterd op de werkmap. De paden in de nagespeelde geschiedenis volgen de indeling van nu (geen `knowledge/…`).
- Nieuwe versies van de opslag:
  - `DemoToday`: 3;
  - `DemoBrains`: 5.
- Schakelaars in de adresbalk:
  - `?taak=`: `veranderd`, `offline`, `geen-auteur`, `geweigerd` (geeft `refused_secret`), `geen-laag`;
  - `?terugzetten=`: `veranderd`, `offline`, `weghalen`.
- Geen namen van bedrijven of personen; rollen mogen.

**Teksten die nodig zijn (in `copy.ts`):**
- de twee groepen;
- "Ongedaan maken" en de melding tijdens het wachten;
- "Delen met het team" en de melding dat het gelukt is;
- een zin per foutcode: `todo_changed`, `note_changed`, `offline`, `author_missing` met de plek om naam en e-mail in te vullen, `no_layer`, `read_only`, `no_access`, `refused_*` (vijf), `share_failed`, `would_remove`, `commit_not_found`;
- de titels "Eigen geschiedenis" en "Gedeelde geschiedenis";
- de tekst van de bevestiging bij terugzetten in de gedeelde laag;
- de regel "Jij …" en de regel "<naam> …" in Updates;
- de nieuwe teksten van `BrainTurnLine`.

**`docs/bonzaiwork/frontend-contract.md`:** rijen voor de vier routes uit §2 en de twee uit §3.

---

## 6. Wie schrijft wat

**Ronde 1: één bouwer vooraf.** Daarna slagen de typecheck en de bestaande tests van elk pakket, en verandert er nog niets aan het gedrag.

*Today:*
- `types.ts`: `TodoLayer`, `Todo.layer` en `Todo.projectId`, `DoneEntry.layer`.
- `read.ts`: de lezers.
- `store.ts`: `layer` lezen, met `"own"` als standaard.
- `hooks.ts`:
  - `TodayBrains`, `TeamAction`, `TeamActionResult`;
  - de route `POST /todos/:todoId/share` → `501 not_built`.
- `scan.ts`: zet de eenvoudige stand.
  - Bij een laag: `layer: "shared"`, `projectId = brain.id`.
  - Anders: `layer: "own"`, `projectId: null`.

*Brains:*
- `team-action.ts` met de types en een `createTeamActions` waarvan `shareToTeam` `{ok: false, reason: "failed", problem: null, path: null, line: null}` teruggeeft.
- `messages.ts`: `TEAM_ACTION_TITLES`.
- `server-hooks.ts`:
  - `todayAccess.projects` → `[]`;
  - `todayAccess.projectOfSession` → `null`;
  - `todayAccess.share` → de lege versie;
  - de route `POST /:workspaceId/shared/restore` → `501 not_built`;
  - de geschiedenis met `mine: false`.

*Server-hooks:* niets veranderen; alleen de typecheck draaien.

*App:*
- de types uit §5;
- de lezer in `live/brains.ts` met `mine` (standaard `false`);
- `history` en `restoreShared` live (klein);
- `addTodo` en `shareTodo` live;
- in de demo `BackendError("not_built", …, 501)`.

**Ronde 2:**

| Bouwer | Bestanden |
|---|---|
| 6A | `packages/bonzaiwork-today/**`: `scan.ts`, `service.ts`, `hooks.ts`, `mcp.ts`, `read.ts`, `store.ts`, `test/**` |
| 6B | `packages/bonzaiwork-brains/**`: `team-action.ts`, `server-hooks.ts`, `sync.ts` (`history(limit, under)`, `teamVersion`), `messages.ts`, `test/**`. `packages/bonzaiwork-server-hooks/**` is alleen van 6B als het daar iets moet veranderen; naar verwachting niets |
| 6C | `apps/bonzaiwork/**` en `docs/bonzaiwork/frontend-contract.md` |

- Na ronde 1 verandert niemand nog de types uit §2 en §3.
- Moet het toch, dan meldt de bouwer dat aan de regie. Hij bouwt er niet omheen.

---

## 7. Tests

**6A** (met een nagemaakte `TodayBrains.share`):
- **Lezen:**
  - werkmap-taken krijgen `own` met het project;
  - taken uit de kloon krijgen `shared` met het project;
  - taken in de wortel van het persoonlijke brein krijgen `projectId: null`.
- **Toevoegen:**
  - met een project komt de taak in `<folder>/taken.md` van het persoonlijke brein, en er komt nooit iets in de kloon;
  - een onbekend project geeft `404`.
- **Afvinken in de gedeelde laag:**
  - roept `share` één keer aan, met `todo_done` en het pad;
  - `apply` vinkt precies die regel af, en de rest van de tekst en de regeleinden blijven gelijk;
  - `apply` vindt de regel ook als er regels boven kwamen;
  - `apply` geeft null als de regel weg is of al afgevinkt; dat geeft `409 todo_changed`;
  - `apply` voegt nooit een regel toe.
- **Delen:**
  - zonder eigenaar komt de eigen handle erbij;
  - na `ok` is de regel weg uit de eigen `taken.md`;
  - bij `refused` met een geheim blijft de eigen lijst gelijk en is het antwoord `409 refused_secret`;
  - staat dezelfde open taak al bij het team, dan geeft `apply` de tekst ongewijzigd terug.
- **De AI:**
  - `taak_afvinken` op een taak van het team geeft de zin uit T8, zonder `share` aan te roepen;
  - `taak_toevoegen` in een sessie van een project komt in de eigen lijst van dat project;
  - zonder sessie komt de taak in het persoonlijke brein.
- **Verder:**
  - een apparaat dat alleen mag lezen geeft `403`;
  - `hooks.test.ts` herschreven: er is geen schrijfbaar projectbrein meer.

**6B** (met een echte laag en een kale remote):
- **Eén bestand:** afvinken stuurt precies één commit met één pad, met de vaste titel. Het bericht bevat geen tekst van de taak; de auteur is `registry.author`.
- **Een collega ertussen:** de eerste keer dat `apply` loopt, pusht de test een collega-wijziging in hetzelfde bestand.
  - `apply` loopt dan twee keer;
  - het resultaat heeft de regel van de collega en ons vinkje;
  - geen regel staat dubbel.
- **Twee tegelijk:** twee klonen vinken twee regels in hetzelfde bestand af. Beide staan afgevinkt, elke regel één keer.
- **Al afgevinkt:** een collega vinkte dezelfde regel al af. Uitkomst `changed`, en er wordt niets gestuurd.
- **Zonder auteur:** er gaat niets (`author_missing`).
- **Remote niet bereikbaar:**
  - de uitkomst is `offline`;
  - de kloon staat weer op de stand van het team;
  - `shares` is leeg.
- **Geheimen:**
  - een geheim in onze inhoud geeft `refused`/`secret`;
  - een geheim in de tekst van een collega ook.
- **Geschiedenis:**
  - `own` laat een commit weg die alleen een ander project raakte, en `files` staan alleen onder de map van het project;
  - een project zonder laag: `own` werkt, `shared` geeft `409 not_shared`;
  - `mine` vergelijkt op e-mailadres (ook bij een andere naam);
  - er staat geen e-mailadres in het antwoord.
- **Terugzetten:**
  - zet de versie van vóór `commit` terug in één commit;
  - een latere wijziging na `seen` geeft `409 note_changed`, en er gaat niets;
  - een collega die pusht ná de controle op `seen` geeft `note_changed`;
  - niets vóór `commit` geeft `409 would_remove`;
  - een geweigerd pad geeft `refused_path`;
  - terugzetten in het persoonlijke brein werkt nog als voorheen.
- **`todayAccess`:** `projects` geeft projecten met en zonder laag; `projectOfSession` werkt.

**6C:**
- **Vijf seconden** (met nagemaakte timers):
  - binnen 5 s terugdraaien roept `setDone` niet aan;
  - na 5 s één keer;
  - een fout zet de taak terug, met de zin per code;
  - een andere pagina openen stopt de wachttijd niet.
- **Groepen en delen:**
  - twee groepen;
  - de deelactie staat alleen waar dat mag;
  - bij `refused_secret` blijft de taak eigen en verschijnt de zin.
- **Tabblad Brein:**
  - twee geschiedenissen;
  - zonder laag alleen de eigen;
  - terugzetten in de gedeelde laag vraagt eerst een bevestiging en stuurt dan `seen`.
- **Updates:** `buildUpdates` maakt geen gebeurtenissen voor bestanden, en `mine` geeft "Jij …".
- **Regel onder een beurt:** geen `BrainTurnLine` in een projectchat.
- **Demo:** de schakelaars, en het weigeren van toevoegen aan de laag.

**Controleur (ronde 3):** één test die het geheel doorloopt met de echte today en de echte brains in `packages/bonzaiwork-server-hooks/test`: afvinken via HTTP geeft één commit op de remote.

---

## 8. Open punten voor de regie

1. **`brein_delen` op `taken.md` gebruikt nog `--union`.** Een kaart en een collega die dezelfde regel wijzigen, kunnen nog een dubbele regel geven. Advies: zo laten (zeldzaam, en buiten deze fase). Prijs: één bekend randgeval.
2. **`seen` bij H3** is een veld dat het contract van de regie niet noemt. Advies: aannemen. Prijs: de app stuurt de commit bovenaan de lijst mee, en een lijst die oud is wordt geweigerd. Daar is "intussen" voor bedoeld.
3. **Een push die tijdens "offline" toch aankwam (B7).** De gebruiker ziet dan "niet gelukt", maar na de volgende update staat de taak toch afgevinkt. Advies: accepteren (T7). Prijs: zeldzame verwarring.
4. **"Draai deze beurt terug" in de eigen geschiedenis van een project** draait de hele commit van het persoonlijke brein terug, ook wat er buiten de werkmap veranderde (H2: zoals het is). Advies: zo laten. Wil de regie het strakker, dan toont het project alleen het terugzetten van een notitie.
5. **Volgnummer van het kenmerk.** Zet een collega een regel met dezelfde tekst erboven, dan kan het vinkje op de andere gelijke regel komen. Advies: accepteren.
6. **Geen bevestiging bij "Delen met het team".** De klik is het akkoord, zoals bij afvinken; T5 vraagt er niet om. Prijs: geen.
7. **Iets nieuws direct voor het team toevoegen kan niet.** Dat gaat met eerst eigen en dan delen, of met `/delen`. Advies: zo laten, zodat er drie routes naar het team blijven (T9).
8. **De auteur bij een actie zonder kaart** is alleen `registry.author`. `todayAccess.author()` (de handles) blijft de suggestie gebruiken. Prijs: geen.
9. **`brainKind` en `layer` zeggen hetzelfde.** Advies: `brainKind` in fase 7 weghalen. Prijs: nu wat dubbele informatie.
10. **G63.** Drie nieuwe routes met de sleutel van de host. Het is dezelfde soort risico als het akkoord, geen nieuwe; noteren in de afwijkingen.
11. **G40 (1000 bestanden).** Valt buiten dit contract. Advies: de controleur meet het in ronde 3 met meer dan 1000 bestanden in de werkmap.
12. **Twee vensters.** Vijf seconden lang kunnen ze een andere stand tonen. Accepteren.
