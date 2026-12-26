# Taken: plan zoals gebouwd

Hoe taken gebouwd zijn: de notatie, het lezen, de routes, de hulpmiddelen van de AI en de pagina "Tasks". Wat ze doen en
waarom, staat in [spec.md](spec.md); de nummers `FR-…`, `RG-…`, `BG-…`, `K…` en `OV-…` verwijzen daarheen.

| | |
|---|---|
| **Status** | Gebouwd. Het deel over het team staat achter een vlag die standaard uit staat (§10) |
| **Peildatum** | 25 december 2026, code gelezen op `986ab2457` |
| **Bouwdocumenten** | [persoonlijke-agent-plan.md](../../persoonlijke-agent-plan.md) (T1 tot en met T11), [contract van fase 6](../../to-do/delen-op-verzoek-fase6/contract.md), [werklijst van fase 7](../../to-do/delen-op-verzoek-fase7/werklijst.md), [afwijkingen](../../to-do/delen-op-verzoek-afwijkingen.md) (P38 tot en met P45, G91 tot en met G95), [ui-v2.md](../../ui-v2.md) |
| **Architectuur in de kennisbank** | [persoonlijke-agent](../../kennisbank/knowledge/architectuur/persoonlijke-agent.md), [server-hooks](../../kennisbank/knowledge/architectuur/server-hooks.md), [projectmodel](../../kennisbank/knowledge/architectuur/projectmodel.md), [ui-app](../../kennisbank/knowledge/architectuur/ui-app.md) |

## Hoe je dit leest

- Verwijzingen naar code noemen het bestand en de naam van een functie of constante, geen regelnummer.
- Afkortingen voor paden:

  | Afkorting | Pad |
  |---|---|
  | `today/` | `packages/bonzaiwork-today/src/` |
  | `brains/` | `packages/bonzaiwork-brains/src/` |
  | `policy/` | `packages/bonzaiwork-policy/src/` |
  | `hooks/` | `packages/bonzaiwork-server-hooks/` |
  | `harness/` | `packages/bonzaiwork-harness/` |
  | `server/` | `apps/server/src/` (de OpenWork-server; upstream, met één aanhaakpunt) |
  | `app/` | `apps/bonzaiwork/src/` |

- `<state>` is de map met de stand van BonzaiWork: `BONZAIWORK_STATE_DIR`, anders `~/.bonzaiwork`.
- `<kalenderteken>` is het teken U+1F4C5 en `<zandloper>` het teken U+23F3. In een echt bestand staat het teken zelf.
- In de engine heet een hulpmiddel met de naam van zijn MCP-server ervoor: `taken_lijst` is `vandaag_taken_lijst`.
- **Vandaag** is de naam van dit deel in de code (`today`). In de app heet het "For you and Tasks".
- De bundel `today` bevat ook wat bij andere specificaties hoort: kaarten, focus, parkeren, dagplan en afsluiten
  ([voor-jou](../voor-jou/spec.md)), rondes, mail en agenda ([agent-rondes](../agent-rondes/spec.md)). Hier staat daarvan
  alleen wat taken raakt.

## 1. Samenvatting

- **Een taak heeft geen eigen opslag.** Hij is een regel met een vakje in een Markdown-bestand. `today/scan.ts` loopt bij
  elke vraag alle bestanden langs en `today/notation.ts` leest de regels. Er is geen index, geen cache en geen model.
- **`today/service.ts`** kent de regels: van wie een taak is, in welke laag hij staat, hoe hij erbij komt, hoe hij
  afgevinkt wordt en hoe hij gedeeld wordt. `today/hooks.ts` zet daar routes omheen, `today/mcp.ts` hulpmiddelen voor de AI.
- **`today/rank.ts`** is de vaste rangorde en de indeling in emmers, zonder I/O. Server en demo gebruiken dezelfde functies.
- **Schrijven in een eigen lijst** doet `today/scan.ts` zelf: één regel, de rest van het bestand blijft gelijk. **Schrijven
  bij het team** doet `today` nooit: het geeft een functie `apply` aan `share`, de ene ingang van `brains/team-action.ts`.
- **De app** (`app/features/tasks/`) toont de lijst en houdt één opslag in het geheugen bij (`useTickStore`) voor de vijf
  seconden wachttijd bij een taak van het team.
- **Eén vlag** (`bonzaiworkTeamKnowledge`) haalt het team weg, op de server en nog een keer in de app.

## 2. Technische context

| Onderwerp | Hoe |
|---|---|
| Taal en runtime | TypeScript. De hooks draaien in de OpenWork-server, in het hoofdproces van Electron. Node 24 (`engines` in `package.json`) |
| Pakket | `@bonzaiwork/today`, privé, met twee ingangen: `.` (server-hooks, met Node) en `./model` (het zuivere deel, zonder Node). Enige afhankelijkheid: `@bonzaiwork/policy` |
| App | React, Vite 6, TanStack Query 5, Zustand 5, in Electron |
| Engine | OpenCode v2. De engine geeft bij een aanroep van een hulpmiddel de sessie mee in `_meta["ai.opencode/sessionID"]` |
| Opslag | Markdown-bestanden in My agent en in de teamkennis; `<state>/today.json` voor de stand eromheen |
| Testen | `bun test` voor de pakketten, `vitest` voor de app, een e2e-script tegen de echte server en engine |
| Tijdzone in tests | `packages/bonzaiwork-today/bunfig.toml` laadt `test/setup.ts`, dat `TZ=Europe/Amsterdam` zet: emmers hangen af van de lokale dag |
| Platformen | macOS, Windows, Linux. Regeleinden `\n` en `\r\n` blijven zoals ze waren |

## 3. Toets aan de harde eisen

De eisen staan in [harde-eisen](../../kennisbank/knowledge/eisen/harde-eisen.md) en
[gouden-regel](../../kennisbank/knowledge/eisen/gouden-regel.md).

| Eis | Hoe taken eraan voldoen | Kanttekening |
|---|---|---|
| **E1** Zelfstandige app | Lezen en schrijven gaat met Node. Geen extra programma nodig | – |
| **E2** Eigen UI | Alle schermen staan in `apps/bonzaiwork` | – |
| **E3** Upstream blijft mergebaar | De logica staat in `packages/bonzaiwork-*`. De server heeft één aanhaakpunt, `server/downstream-hooks.ts`, dat in `PATCHES.md` staat | – |
| **E4** LiteLLM enige provider | Lezen, rangschikken en afvinken gebruiken geen model. Een sessie die uit een taak begint ("Clean up", "Change task") loopt langs dezelfde weg als elke sessie | [litellm-en-keys](../litellm-en-keys/spec.md) |
| **E5** Keys via virtual keys en keychain | Dit deel ziet geen provider-key. Het token van de MCP-server staat alleen in het geheugen | – |
| **E6** Geen verkeer naar de OpenWork-cloud | Routes en MCP-server draaien op `127.0.0.1`. Naar buiten gaat alleen wat naar het team gaat, naar de server van het team | – |
| **E7** Geen code uit `/ee` | Er wordt niets uit `/ee` geïmporteerd | – |
| Gouden regel: importeren, niet aanpassen | Nieuwe code in eigen mappen; upstream via hooks | – |
| `AGENTS.md`: zichtbaar gedrag achter een schakelaar | De agent staat uit tot de gebruiker hem aanzet, en een beheerder kan hem voor een installatie uitzetten. Het team staat achter `bonzaiworkTeamKnowledge` | De pagina "Tasks" zelf heeft geen eigen vlag: ze hangt aan de instelling van de hele agent (OV-06) |

## 4. Architectuur

### 4.1 Schema

```
app/features/tasks, app/features/today          AI in een sessie
        | useToday, useTick, useTodayAction            | vandaag_taken_lijst, _taak_toevoegen, _taak_afvinken
        v                                              v
app/backend (live, of demo in de browser)       engine (OpenCode v2)
        | HTTP met client- of host-token               | MCP over HTTP met een eigen token
        v                                              v
+------------------------ OpenWork-server -------------------------+
| today/hooks.ts  ----routes---->  today/service.ts  <---- today/mcp.ts |
|                                   |      |      |                |
|                    today/scan.ts  |      |      | today/store.ts |
|                    notation, rank |      |      v                |
|                                   |      |   <state>/today.json  |
|                                   v      v                       |
|                 brains.todayAccess (brains/server-hooks.ts)       |
|                 brains, author, projects, changed | share, check  |
+---------------------------------------------------+--------------+
        | leest en schrijft                          | shareToTeam
        v                                            v
  My agent: taken.md en alle .md               teamkennis (kloon) -> server van het team
```

### 4.2 Onderdelen en wie wat aanroept

| Onderdeel | Taak | Roept aan |
|---|---|---|
| `hooks/src/server-hooks.ts` | Zet de hooks van breinen, routines en Vandaag bij elkaar: `createTodayHooks({ brains: brains.todayAccess, routines, … })`. Start alle hooks tegelijk; een dubbele route is een fout | `brains/`, `today/`, routines |
| `hooks/src/release-features.ts` | Leest de vlag voor teamkennis uit de omgeving (§10) | `packages/features` |
| `today/hooks.ts` | Routes, tokens, de MCP-server in de engine hangen | `today/service.ts`, `today/mcp.ts`, `today/store.ts` |
| `today/service.ts` | De regels: `scan`, `view`, `add`, `setDone`, `sharePreview`, `shareTodo`, `cleanupStart` | `today/scan.ts`, `today/rank.ts`, `today/store.ts`, de functies uit `TodayDeps` |
| `today/scan.ts` | Bestanden lopen, taken lezen, één regel toevoegen, wijzigen of weghalen | `today/notation.ts` |
| `today/notation.ts` | Eén regel lezen en schrijven, losse zinnen herkennen, `team.md` lezen, eigen namen bepalen | – |
| `today/rank.ts` | Rangorde, emmers, `upcoming` en `unlisted` | – |
| `today/read.ts` | Antwoorden en opgeslagen stand veilig teruglezen; server en app gebruiken hetzelfde | – |
| `brains/server-hooks.ts`, `todayAccess` | Geeft de mappen, de naam, de projecten, het project van een sessie, en de weg naar het team | `brains/team-action.ts`, `brains/sync.ts` |
| `app/backend/live/today.ts` | De aanroepen van de app, met lezers uit `@bonzaiwork/today/model` | `app/backend/live/http.ts` |
| `app/features/tasks/tick.ts` | De enige weg om af te vinken in de app (`useTick`) | `useTodayAction`, `useTickStore` |

`today` importeert de breinen niet en de breinen `today` niet. De typen (`TodayBrains`) zijn structureel gelijk en de
typecheck van `@bonzaiwork/server-hooks` houdt ze bij elkaar (`packages/bonzaiwork-today/README.md`).

### 4.3 Wat de breinen aan taken geven (`todayAccess`)

| Veld | Vorm | Inhoud |
|---|---|---|
| `teamKnowledge` | boolean | De stand van de vlag. In `TodayDeps` is de standaard `true`; de hooks geven altijd de echte stand mee |
| `brains()` | `BrainFolder[]`: `{ id, name, kind, root, kept, readOnly }` | My agent (`kind: "personal"`) en elke teamkennis (`kind: "shared"`). `kept` is `["_bewaard", "Niet gedeeld"]`; `readOnly` is waar voor `shared` |
| `author` | `{ name, email }` of `null` | De ingestelde naam van de gebruiker |
| `projects()` | `{ id, name, folder, shared }[]` | Elke werkmap die direct in `10 Projects/` van My agent staat, met of zonder teamkennis |
| `projectOfSession(id)` | project-id of `null` | Van de engine; `null` voor My agent of onbekend |
| `share(projectId, action)` | `TeamActionResult` | `shareToTeam`: de actie bij het team uitvoeren |
| `check(projectId, action)` | uitkomst zonder versturen | `checkToTeam`: de regels van `share` voor pad, inhoud en grootte, op de teamkennis zoals die nu op de schijf staat. Werkt de kloon niet eerst bij, en toetst geen schrijfrecht (`read_only`) en geen naam (`author_missing`): dat doet alleen `share` |
| `changed(brainId)` | – | Een eigen wijziging vastleggen in de geschiedenis van My agent |

### 4.4 Gegevensstroom

- **Lezen**: app → `GET /bonzaiwork/today` → `service.view()` → `scan()` (alle bestanden) → `rankTodos` → `pickStart`,
  `upcomingRows`, `unlistedTodos` → `TodayView`. De app verdeelt `upcoming` in lagen en emmers.
- **Eigen lijst wijzigen**: route of hulpmiddel → `service` → opnieuw `scan()` → `scan.ts` schrijft → `changed(brainId)`.
- **Team wijzigen**: route → `service` → `share(projectId, { kind, path, apply })`. `apply` krijgt de tekst van het team
  zoals hij nu is en geeft de nieuwe tekst terug. Uit het verzoek van de app komt nooit tekst mee, alleen een kenmerk en
  een versie.

## 5. Opslag en schijfindeling

### 5.1 De takenbestanden

| Bestand | Wie schrijft | Wat |
|---|---|---|
| `<My agent>/taken.md` | server, AI, gebruiker | Eigen taken zonder project |
| `<My agent>/10 Projects/<map>/taken.md` | server, AI, gebruiker | Eigen taken van een project |
| `taken.md` in de wortel van de teamkennis | op dit apparaat alleen via het delen: `shareToTeam` (vinkje, eigen taak delen, terugzetten) of een deelkaart (`/delen`); het team ook buiten BonzaiWork | Taken van het team |
| elk ander `.md`-bestand daarin | gebruiker, AI; de server alleen het vakje | Een vakje buiten `taken.md` telt ook als taak |
| `team.md`, anders `_meta/team.md`, anders `knowledge/team.md` in de teamkennis | het team | Wie welke `@naam` heeft. Het eerste leesbare bestand telt (`TEAM_FILES`) |

Vorm van `taken.md`:

```markdown
# Taken

- [ ] Offerte versturen @naam <kalenderteken> 2026-11-20
- [ ] Antwoord van de leverancier <zandloper> 2026-11-19
- [x] Planning rondgestuurd
```

Vorm van `team.md`: per regel buiten een codeblok tellen de eerste `@naam` en het eerste e-mailadres. Een regel zonder `@naam`
telt niet. Van wat overblijft, worden de tekens `|`, `<`, `>`, `(`, `)`, `[`, `]`, `*`, `_`, een backtick, `:`, `–`, `—` en `-`
een spatie, en wordt witruimte samengevoegd; dat is de naam. De ingestelde naam van de gebruiker krijgt die behandeling niet,
dus een naam met een koppelteken past nooit (BG-19). Een lijst en een tabel werken allebei. Staat een `@naam` er twee keer in,
dan telt de eerste regel.

```markdown
- @gebruiker: Naam van de gebruiker <gebruiker@example.invalid>
- @collega: Naam van de collega <collega@example.invalid>
```

### 5.2 Welke bestanden gelezen worden

`markdownFiles` in `today/scan.ts` loopt een brein af in de volgorde van `localeCompare`:

1. Alleen echte mappen en echte bestanden; een symlink telt niet. Zo wordt `_gedeeld` in een werkmap niet gevolgd.
2. Overgeslagen: mappen die met een punt beginnen, `node_modules`, `_templates` (`SKIPPED_FOLDERS`), en de namen in `kept`,
   zonder op hoofdletters te letten. Met teamkennis uit komt `_gedeeld` bij `kept`. `node_modules` en `_templates` tellen
   alleen in precies deze schrijfwijze; `_system/templates/` wordt wel gelezen.
3. Bestanden die op `.md` eindigen, hoofdletters maken niet uit.
4. Na 5000 bestanden stopt het lopen. Een bestand groter dan 512 KiB geeft `null` (`readSmall`) en wordt overgeslagen.

Elk vakje met tekst in een gelezen bestand telt, ook een controlelijst. De README uit het sjabloon van teamkennis
(`packages/bonzaiwork-brains/templates/project-brain/README.md`) heeft er een; staat die in de teamkennis, dan geeft
`taken_lijst` met `alles` die punten als werk van het team zonder eigenaar (afgeleid, niet nagebootst).

### 5.3 `<state>/today.json`

Eén bestand voor heel Vandaag, `version: 1`, rechten `0600`, geschreven via een tijdelijk bestand (`.tmp-<8 hex>`) dat
daarna hernoemd wordt. Opslaan gebeurt na elkaar; een fout bij opslaan komt alleen in het logboek. Een ontbrekend of kapot
bestand geeft een lege stand, geen fout.

| Veld | Type | Voor taken |
|---|---|---|
| `settings.enabled` | boolean | De agent aan of uit; standaard `false` |
| `settings.handle` | string of `null` | De eigen `@naam`, zonder `@`, hoogstens 60 tekens |
| `done` | `{ todoId, text, brainName, at, layer }[]` | Wat via BonzaiWork is afgevinkt. `brainName` is de naam van het brein, dus bij elke eigen taak die van My agent; het project staat er niet bij (BG-17). Ontbreekt `layer`, dan `own`. Bewaard: hoogstens 200 en hoogstens 14 dagen |
| `steps` | `{ [todoId]: { step, why, at } }` | De eerste stap van de AI; weg na een vinkje |
| `focus` | `{ todoId, … }` of `null` | Weg na afvinken van die taak |
| `pinned` | `{ todoId, after }` of `null` | De keuze voor morgen; weg na afvinken van die taak |
| `skips` | `{ date, ids }` | "Not now" van vandaag |
| `plan` | dagplan of `null` | De top van het dagplan van vandaag telt mee in de rangorde, ook vóór goedkeuring |
| `items`, `dismissed`, `later`, `seen`, `sent`, `closed` | – | Horen bij [voor-jou](../voor-jou/spec.md) en [agent-rondes](../agent-rondes/spec.md) |

Voorbeeld, alleen de velden voor taken:

```json
{
  "version": 1,
  "settings": { "enabled": true, "handle": "gebruiker" },
  "done": [{ "todoId": "3f9a1c07be42", "text": "Planning rondgestuurd", "brainName": "Mijn agent", "at": 1794840000000, "layer": "own" }],
  "steps": {},
  "focus": null,
  "pinned": null,
  "skips": { "date": "2026-11-16", "ids": [] },
  "plan": null
}
```

De taken zelf staan hier niet in, alleen de tekst van wat afgevinkt is. Met teamkennis uit blijft bewaarde stand over
taken van het team staan; hij wordt alleen niet getoond.

### 5.4 Op het toestel in de app

De app bewaart niets over taken op schijf. In het geheugen staan de cache van TanStack Query en `useTickStore`. Alleen de
demo gebruikt `localStorage`, onder `<sleutel>.today.<stand>` met `version: 3`; ze begint elke dag opnieuw.

## 6. Levensloop

### 6.1 Bij de start van de server

1. `createTodayHooks` maakt een nieuw token voor de MCP-server (`bwt_` met 32 willekeurige bytes) en leest
   `BONZAIWORK_TODAY`. Is dat precies `0`, dan is `killed` waar.
2. `start(host)` leest `today.json`. Een fout bij het starten van hooks komt in het logboek; de server zelf draait door.
3. `reconcile` hangt de MCP-server `vandaag` in de engine als de agent aan staat, of haalt hem weg als hij uit staat. Dat
   gebeurt bij de start, na 5 seconden nog een keer, daarna elke 30 seconden, en meteen na het opslaan van de instellingen.
4. Er worden bij de start geen taken gelezen. Dat gebeurt pas bij de eerste vraag.

### 6.2 De lijst lezen (`scan` en `view`)

1. `scan()` haalt de mappen en de projecten op. Met teamkennis uit blijven alleen persoonlijke mappen over, met `_gedeeld`
   bij de over te slaan namen, en is `shared` van elk project onwaar.
2. Het leest de teamlijst van elke teamkennis en bepaalt met `ownHandles` de eigen namen:
   de naam uit de instelling, plus elke rij in een teamlijst met hetzelfde e-mailadres of dezelfde naam. Levert dat
   niets op, dan de voornaam in kleine letters zonder accenten.
3. Per brein leest `scanBrain` elk bestand en elke regel buiten een codeblok, met de patronen van §7.4. Per taak: tekst,
   eigenaar, datum, vakje, het
   hoeveelste voorkomen (`occurrence`), het kenmerk, de laag en het project (`placeOf`), en `mine`.
4. Losse zinnen (`proseLines`) telt het per brein, behalve in `inbox.md`.
5. `view()` geeft met de agent uit meteen `enabled: false` met lege lijsten, ook zonder eigen namen. Anders ruimt het eerst
   oude stand op (`prune`) en roept dan `scan()` aan (stap 1 tot en met 4). Is er nog geen My agent, dan geeft het
   `enabled: true` met lege lijsten; de eigen namen (`handles`) staan er dan wel in.
6. Anders: rangschikken (`rankTodos`), `upcoming` en `unlisted` maken, "Checked off
   today" uit `done` van vandaag (de laatste eerst), en de kandidaten voor opruimen (alleen mappen die niet alleen-lezen zijn).

`placeOf`: een bestand in een `shared`-brein hoort bij het project met dat brein-id. Een bestand in My agent hoort bij het
project waarvan de map het begin van het pad is, zonder op hoofdletters te letten; anders is `projectId` `null`.

### 6.3 De rangorde

`rankTodos` geeft elke open taak van de gebruiker een rang; binnen een rang geldt, tenzij er iets anders staat, de
volgorde van de scan
(plaats gedeeld door 100.000). `days` is het aantal hele dagen vanaf vandaag.

| Rang | Reden | Wanneer |
|---|---|---|
| 0 | te laat | deadline vóór vandaag; de oudste eerst (`(days + 10000) / 100000`) |
| 1 | vandaag | deadline vandaag |
| 2 | wachten voorbij | `dueKind: "waiting"` met een datum van vandaag of eerder |
| 3 | dagplan | staat in de top van het dagplan van vandaag, in die volgorde; ook als de gebruiker het nog niet goedkeurde |
| 4 | binnenkort | deadline binnen 7 dagen; de eerste eerst |
| 5 | de rest | geen datum, of een deadline verder weg |
| 6 | wacht nog | wachten met een datum in de toekomst |

De emmers komen uit `bucketOf`: onder 0 dagen `late`, 0 `today`, tot en met 7 `week`, tot en met 30 `later`, daarna geen
emmer. `unlistedTodos` geeft precies de open taken van de gebruiker die in geen emmer staan. Samen zijn ze altijd
`counts.mine` (FR-024).

`pickStart` neemt voor "Start here" de eerste van deze rangorde die vandaag niet is overgeslagen, en anders de eerste. Een taak
die bij "Close the day" gekozen is (`pinned`) gaat daar in `view()` nog voor, tot hij klaar of overgeslagen is; zie
[voor-jou](../voor-jou/plan.md).

### 6.4 Een taak toevoegen

1. De app: `AddTodoDialog` weigert lege tekst zelf en stuurt `text`, `projectId` (`null` voor My agent) en `due`.
2. `service.add`: spaties samenvoegen, afkappen op 500 tekens, lege tekst weigeren (`400 invalid_todo`), een datum die niet
   bestaat weigeren (`400 invalid_date`).
3. Opnieuw `scan()`. Onbekend project: `404 project_not_found`. Geen My agent: `409 no_personal_brain`. Het id van My agent
   zelf telt als "geen project".
4. Het bestand is `taken.md` of `10 Projects/<map>/taken.md`. Met teamkennis uit controleert `personalPath` dat geen deel
   van het pad een symlink of `..` is (`409 unsafe_note`).
5. `addTodo` in `today/scan.ts`: bestand lezen, of beginnen met `# Taken` als het niet te lezen is; lege regels aan het eind
   weghalen; een lege regel ertussen als er nog geen vakje staat; de regel erbij in het regeleinde van het bestand;
   schrijven; daarna in de nieuwe tekst de laatste taak met dezelfde tekst zoeken en haar kenmerk teruggeven. Is er geen:
   `409 changed`. Stond er al een taak met die tekst en komt de nieuwe regel zelf niet als taak terug (open codeblok), dan
   meldt het systeem toch succes, met het kenmerk van de oude taak (hoort bij BG-06; afgeleid uit de code).
6. `changed(brainId)` legt de wijziging vast in My agent: meteen, of zodra alle sessies stil zijn (§6.8).
7. De app meldt "Added", sluit het venster en haalt de lijst opnieuw op. Bij een fout blijft het venster open.

Een belofte aannemen op Voor jou (`acceptCommitment`) gebruikt dezelfde `add`. Heeft een ander de belofte gedaan, dan is de
tekst "<persoon>: <tekst>", of "Wacht op: <tekst>" zonder persoon, met `dueKind: "waiting"`. Het contract en de teksten staan in
[agent-rondes](../agent-rondes/plan.md).

Let op bij stap 5: "niet te lezen" is ook "te groot". Dat is BG-01: het oude bestand wordt dan overschreven.

### 6.5 Een eigen taak afvinken of weer openzetten

1. De app roept `useTick` aan. De laag is `own`, dus de aanroep gaat meteen.
2. `service.setDone`: opnieuw `scan()` en de taak op kenmerk zoeken (`404 todo_not_found`). `lineOf` neemt de hele regel uit
   déze lezing. Wat er tussen het tonen van de lijst en de klik aan eigenaar, datum of volgorde veranderde, merkt de server
   dus niet: het verzoek noemt alleen het kenmerk (FR-048, RG-19).
3. Staat hij al goed, dan wordt het bestand niet aangeraakt. Anders zoekt `setTodoDone` in de tekst van nu de regel met
   dezelfde tekst, eigenaar, datum, soort datum, vakje en hetzelfde voorkomen, en verandert alleen het teken in het vakje.
   Is het bestand weg of te groot: `409 not_found`. Staat de regel er niet meer: `409 changed`.
4. Bij afvinken vervallen `focus` en `pinned` als ze over deze taak gingen. De eerste stap vervalt altijd. `done` krijgt een
   nieuwe regel, of verliest hem bij weer openzetten. Dat hangt niet af van stap 3: een taak die al afgevinkt was, komt er
   (opnieuw) in met de tijd van nu.
5. `today.json` opslaan, dan `changed(brainId)`. Dat gebeurt ook als stap 3 niets schreef.

### 6.6 Een taak van het team afvinken [VLAG UIT]

1. De app: `useTick` ziet de laag `shared`, of een taak waarvan hij de laag niet kent. Ontbreekt de naam van de gebruiker,
   dan begint er niets en vraagt een melding om de naam, met "Enter name".
2. `startTeamTick` zet de taak op `waiting` in `useTickStore` en start één timer van 5 seconden. De rij toont de nieuwe stand
   met "Undo". Een tweede klik of "Undo" roept `undoTeamTick` aan: timer weg, niets gestuurd.
3. Na 5 seconden: `sending`, en één `POST …/done`. Terug kan nu niet meer.
4. De server: `setDone` met `origin: "app"` roept `share` aan met `todo_done` of `todo_open`. `apply` zet het vakje om in de
   tekst van het team van dat moment, of geeft `{ skip: "changed" }`.
5. `shareToTeam` haalt de stand van het team op, controleert pad en gewijzigde regel, maakt één commit met een vaste titel
   en verstuurt hem. Kwam er iets tussen, dan begint hij opnieuw, hoogstens drie keer.
6. Gelukt: `today.json` bijwerken; de app meldt "Checked off for the team" en haalt de lijst op.
7. Mislukt: niets in `today.json`; de rij gaat terug en toont de reden. Hoort de reden bij een verouderde lijst
   (`todo_changed`, `todo_not_found`), of staat er geen rij meer op het scherm, dan komt de reden in een melding.
   `tickFailureText` zet de tekst van de taak alleen in de zin bij `todo_changed` en bij een code uit
   `copy.team.tick.causes`; elke andere code, ook `todo_not_found`, krijgt de gewone zin van `teamErrorText`, zonder de tekst.

| Van | Gebeurtenis | Naar |
|---|---|---|
| – | klik, naam bekend | `waiting` |
| – | klik, geen naam | –, met "Enter name" |
| `waiting` | "Undo" of tweede klik | –, niets gestuurd |
| `waiting` | app dicht | –, niets gestuurd |
| `waiting` | 5 seconden voorbij | `sending` |
| `sending` | gelukt | –, lijst opnieuw |
| `sending` | mislukt | –, met de reden |
| mislukt | "Retry" in de rij | `waiting` |
| mislukt | "Retry" in de melding | `sending` |

### 6.7 Een eigen taak met het team delen [VLAG UIT]

1. "Share" opent `ShareTodoDialog`, dat meteen de voorvertoning ophaalt en de hele regel toont. Is er geen naam ingesteld, dan
   staat de regel er ook, met eronder "Enter your name and email address first. Your team sees it when you share or put
   something back.", en staat "Enter name" op de plek van "Share with team".
2. `GET …/share` → `shareLine` controleert in deze volgorde: vlag uit (`404 feature_disabled`), taak weg
   (`404 todo_not_found`), al van het team (`not_own`), geen project (`no_project`), geen teamkennis (`no_layer`), afgevinkt
   (`not_open`), niet uit de eigen lijst van het project (`not_in_list`), te lang (`refused_too_long`), twee namen of twee
   datums (`refused_content`), een plaatje, ingesloten notitie of HTML (`refused_content`). Alle zonder status hierboven
   zijn `409`.
   Dat laatste is `NOT_A_PLAIN_LINE` in `policy/index.ts`: `/!\[|<[A-Za-z!/?]/`. Dus `![` (plaatje of ingesloten notitie), of
   `<` direct gevolgd door een letter, `!`, `/` of `?`. Een `<` met een spatie of cijfer erachter mag.
3. De regel wordt opnieuw opgebouwd. Heeft de taak geen eigenaar, dan komt de eigen `@naam` erbij als die in de teamlijst van
   dít project staat. De versie is `sha256` over project, pad en regel.
4. `check` past de regels voor pad, inhoud en grootte toe op de teamkennis zoals die nu op de schijf staat, zonder te
   versturen. Zo'n weigering komt dus vóór de klik (G94). Het werkt de kloon niet eerst bij en vraagt geen naam en geen
   schrijfrecht; die toetst alleen `share` (`read_only`, `author_missing`). Daardoor kan het venster de regel ook zonder naam
   tonen. Wat het team intussen veranderde, blijkt pas bij het delen.
5. Het venster toont de hele regel. De klik stuurt `POST …/share` met die versie. Wijkt de versie nu af: `409 todo_changed`.
6. `share` met `todo_shared` op `taken.md` van het team. Staat precies dezelfde regel er al, dan komt er geen tweede. Leest de
   server de regel in de nieuwe tekst niet terug als taak (open codeblok), dan gaat er niets (`refused_content`).
7. Pas daarna haalt `removeTodo` de eigen regel weg, als die nog precies zo is. Lukt dat niet, dan blijft hij staan en komt er
   een waarschuwing in het logboek; het antwoord is toch `200` (RG-26).
8. Mislukt stap 5 of 6, dan kiest `useShareTodo` de plek. Een weigering van de regel zelf (`LINE_REFUSALS`: `refused_secret`,
   `refused_hidden_characters`, `refused_content`, `refused`, `refused_too_long`, `not_in_list`, `not_open`, `no_layer`) gaat
   terug naar het venster. Bij al het andere sluit het venster en komt er een melding: `todo_changed` met de tekst van de taak,
   waarna de lijst opnieuw komt; `offline` en `share_failed` met "Retry"; `author_missing` met "Enter name". "Retry" stuurt
   meteen dezelfde versie. Weigert de server dan de regel zelf, dan gaat die uitkomst verloren: het venster is al dicht.

"Ask your agent" (FR-066) begint met `useStartChat` (`app/features/brain/start-chat.ts`) een sessie "Change task" in het
project en stuurt meteen deze opdracht (`changeTodoPrompt` in `app/copy/team.ts`):

- bij delen: "Bonzai cannot share this task with the team as written:", een lege regel, de tekst van de taak, een lege regel,
  "Change the task in this project's own task list so it can be shared.";
- bij afvinken: "Bonzai cannot check off this team task because it contains something that will not be sent to the team as
  written:", een lege regel, de tekst van de taak, een lege regel, "Change the task in the team's task list so it can be
  checked off afterwards."

De opdracht noemt de precieze reden van de weigering niet: `changeTodoPrompt` krijgt alleen de tekst en `share` of `tick`.

Heeft het project geen model om mee te starten, dan doet de knop niets en zegt de app niets.

### 6.8 Vastleggen in de geschiedenis van My agent

`todayAccess.changed` doet alleen iets voor My agent.

- **Er loopt geen sessie**: de wijziging wordt meteen vastgelegd (`sync.recordOwn()`).
- **Er loopt nog een sessie, waar dan ook**: de wijziging wacht (`personalOwnPending`) tot alles stil is. `finish` in
  `brains/server-hooks.ts` legt eerst de beurt vast (`finishTurn`). Liep die sessie in My agent of in een project in zijn
  map, of schreef een sessie erbuiten in My agent, dan zit de wijziging daar al in, onder de titel van die sessie, en vindt
  `recordOwn()` daarna niets meer (BG-32 van [my-agent-opslag](../my-agent-opslag/spec.md)). Anders legt `recordOwn()` haar
  apart vast als eigen wijziging.

Mislukt het vastleggen, dan staat dat alleen in het logboek; de taak zelf is al geschreven.
[my-agent-opslag](../my-agent-opslag/spec.md) beschrijft wat er daarna gebeurt.

### 6.9 De AI gebruikt een hulpmiddel

1. De engine roept `POST /bonzaiwork/today/mcp` aan met het token en de sessie in `_meta`.
2. `callTodayTool` controleert eerst of de agent aan staat. Uit: een antwoord met `isError` en de zin waar hij aan gaat.
3. `taak_toevoegen` kiest het project: het genoemde (`projectNamed`), anders dat van de sessie (`projectOfSession`), anders
   My agent. Daarna dezelfde `service.add` als de app.
4. `taak_afvinken` roept `setDone` aan met `origin: "ai"`. Een taak van het team geeft `team_todo`, vóór `share`.
5. Een fout komt als tekst terug bij de AI, niet als HTTP-fout: de zin van de server bij een bekende fout (§7.6), anders "Dat
   lukte niet: <fout>". Een onbekend hulpmiddel geeft "Onbekend hulpmiddel <naam>."

### 6.10 Losse zinnen opruimen

Voor jou toont de regel; "Clean up" stuurt `POST /bonzaiwork/today/cleanup`. De server geeft een titel ("Taken opruimen") en
een opdracht terug, en de app begint daarmee een sessie. De server schrijft zelf niets. Dat de AI eerst een overzicht geeft en
pas na een ja schrijft, staat alleen in de opdracht (`cleanupPrompt` in `today/agent.ts`; BG-12). Die luidt voor My agent:

```text
Ruim de taken in dit brein (<naam>) op. Veel taken staan nu als gewone zinnen ("TODO: …", "actie: …", "nog doen: …") verspreid door de notities.

Doe het in twee stappen:
1. Zoek alle taakachtige zinnen in de Markdown-bestanden. Laat me in één overzicht zien wat je vond: per bestand de oude zin en de nieuwe regel. Verander nog niets en vraag of het zo goed is.
2. Pas na mijn ja: vervang elke zin op zijn eigen plek door een taakregel in deze notatie, en laat de rest van het bestand zoals het is.

De notatie:
- `- [ ] Wat er moet gebeuren @<eigen naam> <kalenderteken> 2026-11-20`
- `@naam` is wie het doet; in dit persoonlijke brein mag de naam weg.
- `<kalenderteken> datum` voor een deadline of een belofte van de eigenaar, `<zandloper> datum` als de eigenaar op iemand anders wacht. Alleen een datum die er echt staat; verzin er geen.
- Een taak die al gedaan is wordt `- [x]`.
```

`@<eigen naam>` is de eerste van de eigen namen, op alfabet; zijn er geen, dan staat er `@naam`.

## 7. Contracten

### 7.1 Wie mag wat

| Niveau | Wat de server vraagt |
|---|---|
| **Client (C)** | `Authorization: Bearer <clienttoken>`. Lezen |
| **Host (H)** | De header `x-openwork-host-token`. Alles wat iets verandert |
| **Eigen token (N)** | `Authorization: Bearer bwt_…`, per start nieuw, vergeleken in vaste tijd. Alleen de MCP-route |

Voor alle routes geldt:

- Een fout is `{ code, message, userMessage }`. Antwoorden hebben `cache-control: no-store`.
- Een onverwachte fout is `500 today_failed` ("Dat lukte niet. Probeer het opnieuw.").
- Een body groter dan 64 KiB, of die geen JSON is, telt als leeg.
- Op een apparaat dat alleen mag lezen geeft elke route die geen `GET` is `403 read_only` ("Dit apparaat is
  alleen-lezen."), behalve de MCP-route (BG-10).
- Met de agent uit geeft elke route in §7.2 `409 today_off` ("De agent op Vandaag staat uit."), behalve `GET
  /bonzaiwork/today`, de instellingen en de MCP-route.

### 7.2 Routes

| Route | Wie | Invoer | Uitvoer | Eigen fouten |
|---|---|---|---|---|
| `GET /bonzaiwork/today` | C | – | `TodayView` (§7.4) | – |
| `GET /bonzaiwork/today/settings` | C | – | `{ settings, killed }` | – |
| `PUT /bonzaiwork/today/settings` | H | een deel van `settings`; voor taken `enabled` en `handle` | `{ settings, killed }` | Zie [agent-rondes](../agent-rondes/spec.md) |
| `GET /bonzaiwork/today/todos` | C | – | `{ items: Todo[] }`: alles, ook afgevinkt en van anderen. De app gebruikt hem niet | – |
| `POST /bonzaiwork/today/todos` | H | `{ text, projectId?, owner?, due?, waiting? }`; alleen `waiting: true` telt | `201 { todo }`, altijd `layer: "own"` | `400 invalid_todo`, `400 invalid_date`, `404 project_not_found`, `409 no_personal_brain`, `403 read_only` (alleen-lezen apparaat), `409 changed`, `409 unsafe_note` |
| `POST /bonzaiwork/today/todos/:todoId/done` | H | `{ done }`; alles behalve `false` is afvinken | `{ todo }` | `404 todo_not_found`, `409 not_found`, `409 changed`, `403 read_only` (alleen-lezen apparaat), `409 unsafe_note`; bij het team §7.5 |
| `GET /bonzaiwork/today/todos/:todoId/share` | C | – | `{ line, version }` | `404 feature_disabled` (gaat vóór `today_off`), `404 todo_not_found`, `409` met `not_own`, `no_project`, `no_layer`, `not_open`, `not_in_list`, `refused_too_long`, `refused_content`; §7.5 |
| `POST /bonzaiwork/today/todos/:todoId/share` | H | `{ version }` | `{ todo }` zoals hij bij het team staat, met een nieuw kenmerk | `400 invalid_body` ("Stuur de versie van de regel mee."), `403 read_only`, `409 todo_changed`, en alles van de voorvertoning |
| `POST /bonzaiwork/today/cleanup` | H | `{ brainId }` | `{ projectId, title, prompt, model: null }` | `404 brain_not_found`, `403 read_only` |
| `POST /bonzaiwork/today/mcp` | N | JSON-RPC | JSON-RPC | `401` zonder geldig token; `400` met `-32700` bij onleesbare JSON |
| `GET` en `DELETE /bonzaiwork/today/mcp` | N | – | `405`; `204` | – |

De dienst kent ook een `409 read_only` ("Dit brein is alleen-lezen."). Die komt niet voor: alleen teamkennis is een alleen-lezen
brein, en daar schrijft de dienst nooit rechtstreeks in.

De andere routes onder `/bonzaiwork/today` staan in [voor-jou](../voor-jou/spec.md) en [agent-rondes](../agent-rondes/spec.md).

### 7.3 Hulpmiddelen van de AI

MCP-server `vandaag`, versie `0.1.0`, type `remote`, `codemode: false`. Protocolversie: die van de vrager, anders
`2025-06-18`. `initialize` meldt `capabilities: { tools: { listChanged: false } }` en `serverInfo: { name: "vandaag", version:
"0.1.0" }`. `ping` geeft een leeg object. `tools/list` geeft de hulpmiddelen, `tools/call` voert er een uit. Onbekende methode:
`-32601` ("Method not found"). De route neemt één bericht of een lijst van berichten en antwoordt in dezelfde vorm. Een bericht
zonder id krijgt geen antwoord; is er niets te antwoorden: `202`. Geen van deze drie vraagt de gebruiker om
toestemming. Een onbekend veld in de invoer wordt genegeerd.

| Hulpmiddel | Invoer | Uitvoer |
|---|---|---|
| `taken_lijst` | `alles` (boolean, niet verplicht) | "Vandaag is <datum>. Open taken van de gebruiker (<aantal>):" en per taak één regel; hoogstens 80. Met `alles` ook "Van het team, zonder eigenaar (<aantal>):", hoogstens 40. Niets: "Er staan geen open taken." |
| `taak_toevoegen` | `tekst` (verplicht), `project`, `eigenaar`, `datum` (`JJJJ-MM-DD`), `wacht_op` (boolean) | "Taak <kenmerk> staat in de eigen lijst van <project of Mijn agent> (<pad>). Alleen de gebruiker ziet hem; delen met het team doet de gebruiker in de app." Met teamkennis uit eindigt de zin na "ziet hem" |
| `taak_afvinken` | `id` (verplicht) | "Afgevinkt: <tekst>" |

- Een regel in `taken_lijst`: `- <kenmerk> · <tekst> · datum <datum> · <brein> · @<eigenaar> · <pad> · team` (of `eigen`). Bij
  wachten staat er "wacht op, tot <datum>". Datum en eigenaar vallen weg als ze er niet zijn. Het aantal in de kop is het
  totaal, ook als de lijst is afgekapt. `<brein>` is bij een eigen taak altijd de naam van My agent ("Mijn agent"), ook bij een
  taak van een project; het project blijkt alleen uit `<pad>`.
- `project` in `taak_toevoegen` (`projectNamed`): een naam die begint met "persoonlijk", "mijn" of "eigen"
  (`/^(persoonlijk|mijn|eigen)/`, zonder woordgrens) is My agent, nog vóór er gezocht wordt (BG-18); anders kenmerk, dan de
  hele naam, dan een deel van de naam als er precies één past. Anders: "Dat project ken ik niet. Noem het project zoals het
  in de app heet, of laat project leeg."
- Fouten komen terug met `isError: true`. Agent uit: "De agent op Vandaag staat uit. De gebruiker zet hem aan bij
  Instellingen → Agent op Vandaag." Taak van het team: "Deze taak staat in de gedeelde lijst van het team. Afvinken doet de
  gebruiker zelf in de app (Taken of Vandaag); zeg de gebruiker dat de taak klaar lijkt. Iets nieuws voor het team gaat via
  /delen."

De beschrijvingen sturen wat de AI doet. Letterlijk, per stand van teamkennis:

| Hulpmiddel | Teamkennis aan | Teamkennis uit |
|---|---|---|
| `taken_lijst` | "De open taken van de gebruiker uit alle breinen, in volgorde van urgentie, met id, brein, eigenaar en datum. Met alles=true ook de taken van het team zonder eigenaar." | "De open taken van de gebruiker in de eigen lijsten, in volgorde van urgentie, met id, brein, eigenaar en datum." |
| `taak_toevoegen` | "Zet een taak in de eigen lijst van de gebruiker (taken.md). In een chat in een project komt hij in de eigen lijst van dat project; met project: in dat project; anders in het persoonlijke brein. Je zet nooit zelf een taak in de gedeelde lijst van het team: een taak delen doet de gebruiker in de app, en iets nieuws voor het team gaat via /delen. eigenaar is de @naam van wie het doet; datum als JJJJ-MM-DD; wacht_op=true als de gebruiker op iemand anders wacht." | "Zet een taak in de eigen lijst van de gebruiker (taken.md), in het genoemde of huidige project, anders in het persoonlijke brein." |
| `taak_afvinken` | "Vink een eigen taak af. Alleen als de gebruiker dat vraagt of als je de taak aantoonbaar zelf hebt afgerond. Een taak van het team vink je niet af: dat doet de gebruiker in de app." | "Vink een eigen taak af. Alleen als de gebruiker dat vraagt of als je de taak aantoonbaar zelf hebt afgerond." |

Het schema van de invoer is in beide standen gelijk; ook `alles` blijft er dus staan, maar geeft met teamkennis uit niets extra.
Eén invoerveld heeft een eigen beschrijving: `project`, "Naam van het project; leeg voor het project van deze chat, of het
persoonlijke brein". De andere velden hebben alleen een type.

Daarnaast staat de notatie in de vaste regels van elke sessie (`brains/personal.ts`). Die regel staat er ook met de agent of
teamkennis uit, want ze hangt niet aan de MCP-server. Letterlijk:

```text
- Een taak schrijf je als afvinkregel: `- [ ] wat er moet gebeuren @naam <kalenderteken> JJJJ-MM-DD`. `@naam` is wie het doet (weet je het niet, laat hem weg), `<kalenderteken>` een deadline, `<zandloper>` een datum waarop de eigenaar op iemand anders wacht. Verzin geen datum.
```

### 7.4 Vormen

Patronen van de notatie (`today/notation.ts`). `<U+1F4C5>`, `<U+23F3>` en `<U+FE0F>` staan voor de tekens zelf.

| Wat | Constante | Patroon |
|---|---|---|
| Vakje | `CHECKBOX` | `^(\s*(?:[-*+]\|\d+[.)])\s+)\[([ xX])\]\s+(.*\S)\s*$` |
| Eigenaar | `OWNER` | `(^\|\s)@([\p{L}\p{N}][\p{L}\p{N}._-]*)`, met de vlag `u`; de eerste treffer |
| Datum | `DATE` | `(<U+1F4C5>\|<U+23F3>)<U+FE0F>?\s*(\d{4}-\d{2}-\d{2})`, met de vlag `u`; de eerste treffer. Witruimte tussen teken en datum mag, maar hoeft niet |
| Losse zin | `PROSE` | `^\s*(?:[-*+]\s+)?(?:\*\*)?(?:to[- ]?do\|actie(?:punt)?\|nog doen\|te doen\|follow[- ]?up\|opvolgen)(?:\*\*)?\s*[:：-]\s*\S`, met de vlag `i`; ook de brede dubbele punt (U+FF1A) telt |
| Codeblok | in `proseLines` | een regel die `^\s*` en dan drie of meer backticks of tildes heeft, opent of sluit; alleen een regel met hetzelfde teken sluit. Het aantal tekens hoeft niet gelijk te zijn |

In de tabel staat `\|` voor een gewone `|`. De volgorde bij het lezen (`parseTodoLine`): eerst de datum uit de tekst, als ze
bestaat; dan de eigenaar; dan witruimte samenvoegen. Leestekens direct na `@naam` blijven in de tekst staan, behalve `.`, `_`
en `-`: die horen bij de naam, waarna een punt aan het eind vervalt (`normalizeHandle`).

`Todo` (`today/types.ts`):

| Veld | Type | Inhoud |
|---|---|---|
| `id` | string | 12 hextekens van `sha256` over brein, pad en tekst in kleine letters, met een nulteken ertussen. Komt dezelfde tekst vaker voor in het bestand, dan krijgt de tweede `-2`, de derde `-3`, enzovoort |
| `brainId`, `brainName`, `brainKind` | string, string, `personal` of `shared` | Waar hij staat. `brainKind` is een rest van vóór `layer` (G91) |
| `path`, `line` | string, getal | Pad binnen het brein en regel vanaf 1 |
| `text`, `done` | string, boolean | De tekst zonder eigenaar en datum |
| `owner` | string of `null` | Zonder `@`, genormaliseerd |
| `due`, `dueKind` | `JJJJ-MM-DD` of `null`; `deadline`, `waiting` of `null` | |
| `mine` | boolean | Van de gebruiker (FR-017) |
| `layer`, `projectId` | `own` of `shared`; string of `null` | `null` is My agent zelf |

`TodayView`, voor zover taken hem gebruiken: `enabled`, `handles`, `start`, `focus`, `upcoming` (rijen `{ kind, key, bucket,
date, todo }` of een afspraak), `unlisted: Todo[]`, `counts: { mine, backlog, inbox }`, `done: { todoId, text, brainName, at,
layer }[]`, `cleanup: { brainId, brainName, brainKind, lines }[]`. `counts.backlog` gebruikt geen scherm.

`SharePreview` is `{ line, version }`. `TodoLine` (alleen op de server) is `{ text, owner, due, dueKind, done, occurrence }`:
de hele regel zoals hij gelezen is. Daarop zoekt elke wijziging.

### 7.5 Uitkomsten van een actie bij het team

`teamActionError` in `policy/team-action.ts` is de ene tabel, ook voor de breinen en de demo.

| Uitkomst | Status en code |
|---|---|
| regel weg, veranderd of al zo; of drie keer iets ertussen | `409 todo_changed` |
| geen verbinding | `503 offline` |
| geen naam ingesteld | `409 author_missing` |
| geen teamkennis | `409 no_layer` |
| alleen-lezen; geen toegang | `403 read_only`; `403 no_access` |
| geheim, onzichtbaar teken, te groot, beschermd pad, inhoud, anders | `409` met `refused_secret`, `refused_hidden_characters`, `refused_too_large`, `refused_path`, `refused_content`, `refused` |
| mislukt | `502 share_failed` |

`TeamAction` is `{ kind, path, apply }`; `apply(tekst van het team)` geeft de nieuwe tekst of `{ skip: "changed" | "already" |
"content" }`. De titels van de commit staan in `policy/team-action-titles.ts`: "Taak afgevinkt", "Taak weer open", "Taak
gedeeld", met de zin "Gedeeld via BonzaiWork" eronder. De tekst van de taak staat er nooit in.

### 7.6 Welke zin de gebruiker ziet

De app zoekt eerst een eigen zin bij de code (`app/copy/server.ts`, en voor het team `app/copy/team.ts` via
`app/features/tasks/team-errors.ts`). Anders toont ze `userMessage` van de server.

| Code | Zin in de app |
|---|---|
| `invalid_todo` | "A task needs text." |
| `invalid_date` | "This date is not valid. Choose another day." |
| `project_not_found` | "This project has no task list of its own in My agent." |
| `no_personal_brain` | "Your agent is not ready yet, so there is no place for this task." |
| `todo_not_found` | "This task is no longer there. The list has been updated." |
| `not_found` | "This no longer exists. Refresh the list." |
| `read_only` | "This computer is read-only."; bij een vinkje voor het team en bij delen "You cannot send anything to this project's team. The team administrator can turn that on." |
| `not_own` | "This task is already with the team." |
| `no_project` | "This task does not belong to a project, so there is no team to share with." |
| `today_off` | "Your agent is off. Turn it on in Settings › For you and Tasks." |
| `changed`, `unsafe_note` | Geen eigen zin: de app toont de Nederlandse zin van de server (BG-09) |

De Nederlandse zinnen van de server. De AI krijgt ze als antwoord bij een fout; de app toont ze alleen bij een code zonder eigen
zin.

| Code | Zin van de server |
|---|---|
| `invalid_todo` | "Een taak heeft tekst nodig." |
| `invalid_date` | "Gebruik een datum als 2026-11-20." |
| `project_not_found` | "Dit project heeft geen eigen takenlijst in Mijn agent." |
| `no_personal_brain` | "Je agent is er nog niet, dus er is nog geen plek voor deze taak." |
| `todo_not_found` | "Deze taak staat niet meer in het brein." |
| `changed` bij toevoegen | "De taak kon niet worden opgeslagen." |
| `changed` of `not_found` bij een eigen vinkje | "Deze taak is intussen veranderd; kijk opnieuw." |
| `unsafe_note` | "Deze notitie staat niet in de eigen lijst." |
| `team_todo` (alleen voor de AI) | de zin in §7.3 |
| `brain_not_found` | "Dat brein staat niet op deze laptop." |
| `today_off` | "De agent op Vandaag staat uit." |
| `feature_disabled` | "Teamkennis staat uit." |
| `not_own` | "Deze taak staat al bij het team." |
| `no_project` | "Deze taak hoort bij geen project, dus er is geen team om mee te delen." |
| `no_layer` | "Dit project wordt niet gedeeld met een team." |
| `not_open` | "Een afgevinkte taak wordt niet gedeeld." |
| `not_in_list` | "Alleen een taak uit de eigen takenlijst van het project kan zo gedeeld worden; deel de rest via /delen." |
| `refused_too_long` | "Deze taak is te lang om zo te delen; deel haar via /delen." |
| `refused_content`, twee namen of datums | "In deze taak staan twee namen of twee datums; bij het team zou ze iets anders zeggen. Pas de taak aan of deel haar via /delen." |
| `refused_content`, plaatje of HTML | "Hier staat een plaatje, een ingesloten notitie of HTML in; deel dit via /delen." |

Wat uit de actie bij het team zelf komt (§7.5), heeft de zinnen van `SHARE_SENTENCES` in `today/service.ts`. `(regel
<n>)` staat er
alleen als de regel bekend is.

| Code | Zin van de server |
|---|---|
| `todo_changed` | "Deze taak is intussen veranderd; kijk opnieuw." |
| `offline` | "Er is geen verbinding met het team. Er is niets gedeeld; probeer het straks opnieuw." |
| `author_missing` | "Vul eerst je naam en e-mailadres in bij Instellingen › Mijn agent; zonder die gaat er niets naar het team." |
| `no_layer` | "Dit project wordt niet gedeeld met een team." |
| `read_only` | "Dit apparaat is alleen-lezen." |
| `no_access` | "Je hebt geen schrijfrechten op het brein van het team." |
| `refused_secret` | "Dit lijkt een geheim te bevatten (regel <n>). Er is niets gedeeld." |
| `refused_hidden_characters` | "Hier staan onzichtbare tekens in (regel <n>). Er is niets gedeeld." |
| `refused_too_large` | "Het bestand is te groot om te delen. Er is niets gedeeld." |
| `refused_content` | "Hier staat code, een plaatje of HTML in, of de lijst van het team eindigt in een codeblok dat niet gesloten is; zo gaat het niet naar het team. Er is niets gedeeld." |
| `refused_path` | "Dit bestand kan niet via BonzaiWork naar het team; pas het aan in het brein van het team zelf." |
| `refused` | "Het delen werd geweigerd. Er is niets gedeeld." |
| `share_failed` | "Delen met het team lukte niet. Probeer het opnieuw." |

### 7.7 Backend-interface van de app

Uit `TodayBackend` in `app/backend/types.ts` horen hierbij:

| Methode | Invoer | Uitvoer | Live |
|---|---|---|---|
| `view()` | – | `TodayView` | `GET /bonzaiwork/today` |
| `settings()` | – | `{ settings, killed }` | `GET …/settings` |
| `setSettings(patch)` | een deel van de instellingen | `{ settings, killed }` | `PUT …/settings` |
| `addTodo(input)` | `{ text, projectId, due }` (`null` mag) | `Todo` | `POST …/todos` |
| `setDone(todoId, done)` | – | – | `POST …/todos/:id/done` |
| `shareTodoPreview(todoId)` | – | `{ line, version }` | `GET …/todos/:id/share` |
| `shareTodo(todoId, version)` | – | `Todo` | `POST …/todos/:id/share` |
| `cleanup(brainId)` | – | een start voor een sessie | `POST …/cleanup` |

De app stuurt bij toevoegen nooit `owner` of `waiting`. Fouten van de app zelf: `today_unavailable` (`404`, de server kent de
routes niet) en `invalid_response` (het antwoord is niet te lezen). Gebeurtenissen van de server naar de app zijn er niet: de
app haalt de lijst zelf op.

## 8. Achtergrondwerk en tijden

| Wat | Waarde | Constante | Bestand |
|---|---|---|---|
| Wachttijd van een vinkje bij het team | 5.000 ms | `TEAM_TICK_MS` | `app/features/tasks/tick.ts` |
| Hoe lang de focus na een vinkje nog verplaatst mag worden | 5.000 ms | `TICK_FOCUS_MS` | `app/features/tasks/tasks-page.tsx` |
| Lijst opnieuw ophalen | elke 15.000 ms, en bij terugkeer naar het venster | `refetchInterval` in `useToday` | `app/backend/queries.ts` |
| Lijst telt als vers | 5.000 ms | `staleTime` in `useToday` | `app/backend/queries.ts` |
| Instellingen tellen als vers | 30.000 ms | `staleTime` in `useTodaySettings` | `app/backend/queries.ts` |
| Wachten op een gewoon antwoord | 30.000 ms | standaard in `live/http.ts` | `app/backend/live/http.ts` |
| Wachten op afvinken en delen | 240.000 ms | in de aanroep | `app/backend/live/today.ts` |
| Geduld met een server die nog start (`503` met `starting` of `engine_v2_preview_not_running`) | wachten op de engine, hoogstens 120.000 ms (20.000 ms als de engine een fout meldt), en dan opnieuw; hoogstens 2 keer. Alleen een verbinding zonder `whenStarting` probeert het zelf opnieuw, tot 45.000 ms; de verzoeken voor taken hebben `whenStarting` altijd | `whenStarting`, `waitForEngine`, `STARTING_PATIENCE_MS` | `app/backend/live/http.ts`, `app/backend/live/index.ts` |
| Kent de server deze routes? | 5.000 ms | `probe` | `app/backend/live/http.ts` |
| MCP-server inhangen of weghalen | elke 30.000 ms, 5.000 ms na de start, en na elke instelling | `reconcileEveryMs` | `today/hooks.ts` |
| Pogingen bij het team | 3 | `TEAM_ACTION_ATTEMPTS` | `brains/team-action.ts` |
| Bijwerken vóór een actie bij het team | hoogstens 3.000 ms; daarna gaat de actie verder | in `access.refresh` | `brains/server-hooks.ts` |
| "Deze week", "later" | 7 en 30 dagen | in `bucketOf` | `today/rank.ts` |
| Grootste bestand | 512 KiB | `MAX_FILE_BYTES` | `today/scan.ts` |
| Meeste bestanden per brein | 5.000 | `MAX_FILES` | `today/scan.ts` |
| Langste tekst | 500 tekens | `TODO_TEXT_MAX` | `policy/index.ts` |
| Grootste verzoek | 64 KiB | `BODY_LIMIT` | `today/hooks.ts` |
| Taken per antwoord aan de AI | 80 eigen, 40 van het team | in `callTodayTool` | `today/mcp.ts` |
| Afgevinkte taken bewaren | 14 dagen, hoogstens 200 | `KEEP_SEEN_MS` en `prune` | `today/store.ts` |

Er is geen achtergrondwerk dat taken leest of verandert. De rondes van de agent doen dat alleen met dezelfde hulpmiddelen
([agent-rondes](../agent-rondes/spec.md)). Een eigen vinkje of toevoeging wordt niet vanzelf opnieuw geprobeerd.

## 9. De app

### 9.1 Schermen en onderdelen

| Onderdeel | Bestand | Toont en doet |
|---|---|---|
| Route `#/taken` | `app/lib/router.ts`, `app/app.tsx` | `{ name: "tasks" }`; `TasksPage` wordt pas geladen als hij nodig is |
| `TasksPage` | `app/features/tasks/tasks-page.tsx` | Kop "Tasks" met "Add task", en daaronder één van de standen uit §9.2 |
| `TaskList` | idem | Van boven naar beneden: `FocusLine`, `DayCloseCard`, `StartSection`, per laag `LayerSection` met emmers, de groep zonder datum of verder weg, de lege tekst, en "Checked off today" (dichtgeklapt) |
| `TaskItem`, `DoneItem` | idem | Een rij met vakje, tekst op één regel, plek, datum, "Start here" en "Share"; en een afgevinkte rij met tijd, die weer open kan |
| `TeamTickState`, `TeamTickFailed` | `app/features/tasks/team-tick-state.tsx` | Onder een rij: wachten met "Undo", versturen, of de reden van een fout met "Retry", "Ask your agent", "Enter name" of "Add team knowledge", en altijd een kruisje (voorleesnaam "Close") |
| `ShareTodoDialog` | `app/features/tasks/share-todo-dialog.tsx` | De hele regel (letterlijk, `VERBATIM_TEXT`), wie de eigenaar wordt en dat terughalen niet kan; of de reden waarom delen niet kan, met "Ask your agent" of "Add team knowledge" |
| `AddTodoDialog` | `app/features/today/today-sections.tsx` | Tekst, project (standaard "My agent") en datum. Ook te openen bij "Start here" op Voor jou. Sluiten zonder bewaren maakt de velden niet leeg. Het formulier heeft `onSubmit`, maar geen verzendknop: `Button` is standaard `type="button"` en staat in de voet van het venster (BG-16) |
| `FocusLine`, `StartSection`, `DayCloseCard`, `CleanupRow` | idem | Horen bij [voor-jou](../voor-jou/spec.md). De vinkjes van `FocusLine` en `StartSection` lopen ook langs `useTick`; `DayCloseCard` en `CleanupRow` hebben geen vinkje en gebruiken `useTodayAction` |
| Zijbalk | `app/features/shell/sidebar.tsx` | "Tasks" met het aantal te late taken en taken van vandaag (`useTaskCount`) |
| Palet | `app/features/shell/command-palette.tsx` | "Go to Tasks", ook te vinden met "to-do" en "todo" |
| Voor jou | `app/features/home/sections.tsx` (`TasksLine`) | Eén regel per laag met aantallen, naar `#/taken` |
| Instelling | `app/features/today/agent-settings.tsx` | De schakelaar van de agent en "You @name in tasks" |

### 9.2 Toestanden van de pagina

In deze volgorde; de eerste die past, wint.

| Stand | Voorwaarde | Wat er staat |
|---|---|---|
| Op slot | capability `today` is onwaar | "Tasks are not available in this version yet" met uitleg; "Add task" zichtbaar maar op slot |
| Laden | nog geen antwoord | Lege rijen ("Loading tasks") |
| Fout | geen antwoord en geen eerdere gegevens | "Could not load your tasks." met "Retry" |
| Uitgezet | `enabled: false` en `killed: true` | "Tasks are off for this installation" |
| Uit | `enabled: false` | "Your agent is off" met "Set up agent" |
| Leeg | geen open taken | "No open tasks" met uitleg |
| Niets met een datum | geen emmers (`groups` leeg), wel een taak in `unlisted` of "Start here" | "No tasks dated in the next 30 days." onder de groep zonder datum of verder weg, boven "Checked off today" |
| Lijst | anders | De groepen |

Tijdens een ophaalronde blijft de vorige lijst staan (`placeholderData`).

### 9.3 Afvinken in de app (`useTick`)

- Eén functie kiest de weg; elke plek met een vinkje gebruikt haar: rijen, "Checked off today", "Start here", focusregel.
- `useTickStore` staat buiten elke pagina: `ticks` (per kenmerk `waiting` of `sending`, met de nieuwe stand) en `failures`.
  De timers staan in een gewone tabel in de module (`timers`). Een andere pagina openen stopt dus niets.
- Een rij meldt zich aan met `useTickFailure`. Zo weet `finish` of de reden in een rij kan of in een melding moet.
- Een laag van `null` (een taak die de app niet in het overzicht vindt) telt als team. Die keuze is veilig voor het team,
  maar geeft BG-07: `todoInView` in `app/features/today/model.ts` zoekt niet in `unlisted`.
- Na een vinkje verplaatst `useTickFocus` de focus naar de volgende rij als de rij die focus had verdwenen is. Weer openzetten
  vanuit "Checked off today" verplaatst de focus niet: `DoneItem` geeft geen `onLeave` mee.
- "Enter name" opent de instellingen, groep `breinen` (My agent). "Add team knowledge" opent de instellingen van het project,
  groep `brein`.
- Voorleesnamen: "Undo: <tekst>", "Share with team: <tekst>", "Check off: <tekst>", "Reopen: <tekst>", en "The task as the team
  will receive it" bij de regel in het deelvenster.

### 9.4 Capabilities, query-sleutels en caches

| Naam | Betekenis |
|---|---|
| `Capabilities.today` | De server kent `/bonzaiwork/today/settings` (`probe`; alleen `404`, `405` of geen verbinding is "nee") |
| `Capabilities.teamKnowledge` | Uit `GET /bonzaiwork/brains/capabilities`; onleesbaar is "uit" |
| `["today"]` | De `TodayView`; met teamkennis uit gaat er `personalToday` overheen |
| `["today", "settings"]` | Instellingen en `killed` |
| `["brains"]`, `["brain-author"]` | Projecten met teamkennis, en de naam van de gebruiker |
| `["share-todo-preview", <kenmerk>]` | De voorvertoning; nooit bewaard (`staleTime` en `gcTime` 0) en nooit vanzelf herhaald |

`useTodayAction` laat per plek die hem gebruikt (rij, afgevinkte rij, kaart, focusregel) één actie tegelijk toe; de vlag
staat in
die plek zelf, dus verschillende rijen kunnen tegelijk. Hij toont een melding en haalt na succes `["today"]` en `["brains"]` op.
Bij een fout haalt hij niets op (K14).

### 9.5 Teamkennis uit

De app vertrouwt de server niet blind. `personalToday` (`app/backend/knowledge.ts`) haalt alles met `layer: "shared"` weg uit
het antwoord en uit de cache. `limitToday` (`app/backend/knowledge-backend.ts`) kijkt vóór een vinkje of de taak in dat
gefilterde overzicht staat (anders `todo_not_found`), laat opruimen alleen toe voor een aangeboden kandidaat, en weigert de
twee methodes om te delen. Ook de focus, "Not now", "Close the day" met een gekozen taak en het beslissen over het dagplan gaan
alleen door voor wat in dat overzicht staat ([voor-jou](../voor-jou/spec.md)).

### 9.6 Wat de demo naspeelt

`app/backend/demo/today.ts` begint elke dag met tien voorbeeldtaken en gebruikt de rangorde, de emmers en de lezers van
`@bonzaiwork/today/model`. `app/backend/demo/team-layer.ts` speelt het team na.

- `?agent=uit`, `?agent=leeg` en `?agent=avond` kiezen de stand van de agent.
- `?taak=veranderd`, `offline`, `geen-auteur`, `geweigerd` of `geen-laag` laat een actie bij het team mislukken. `geweigerd`
  geldt ook al voor de voorvertoning.
- Anders dan op de server: kenmerken `t-…`, geen afkappen op 500 tekens, gelijke tekst telt bij delen als dubbel, en
  opruimen staat bij een gedeeld brein (BG-15). `killed` is altijd onwaar.

### 9.7 Gaten in de app

Geen scherm voor bewerken, verwijderen of een eigenaar (BG-08), voor werk zonder eigenaar (BG-13) of voor overgeslagen
bestanden (BG-05). `GET /bonzaiwork/today/todos` wordt niet gebruikt.

## 10. Schakelaars en koppelpunten

| Schakelaar | Soort | Standaard | Effect |
|---|---|---|---|
| `settings.enabled` | instelling, "Your agent works on For you and Tasks" | uit | Uit: lege pagina met uitleg, `409 today_off`, geen hulpmiddelen in de engine. De notities blijven |
| `settings.handle` | instelling, "You @name in tasks" | leeg | De eigen `@naam`, naast wat uit de teamlijsten komt |
| `BONZAIWORK_TODAY=0` | omgevingsvariabele van de server | niet gezet | Wint van de instelling; `killed: true` |
| `bonzaiworkTeamKnowledge` | releasevlag | uit | Uit: alleen eigen taken. `resolveReleaseFeatures` leest hem uit `DEN_FEATURE_BONZAIWORK_TEAM_KNOWLEDGE`. Zie [releaseschakelaars](../releaseschakelaars/spec.md) |
| `BONZAIWORK_STATE_DIR` | omgevingsvariabele van de server | `~/.bonzaiwork` | Waar `today.json` staat |

Wat de vlag voor teamkennis op de server uitzet: het lezen van andere mappen dan My agent, `project.shared`, de weg naar het
team (`404 feature_disabled`), oude kenmerken (`404 todo_not_found`), en het tonen van oude stand over het team. Er komt een
controle bij: `personalPath` weigert schrijven door een koppeling heen.

Van het aanhaakpunt van de server (`server/downstream-hooks.ts`) gebruikt dit deel:

| Aanhaakpunt | Waarvoor |
|---|---|
| `routes` | De routes uit §7.2, met `auth` `client`, `host-token` of geen |
| `start(host)` | `today.json` laden en beginnen met `reconcile` |
| `host.updateEngineMcp` | De MCP-server `vandaag` inhangen of weghalen |
| `host.readOnly`, `host.port` | Weigeren op een alleen-lezen apparaat; het adres van de MCP-server |
| `enginePermissions` | Alleen voor agenda en mail; niet voor taken |

## 11. Ontwerpkeuzes en wat niet gekozen is

| Keuze | Waarom | Wat afviel, en waarom | Bron |
|---|---|---|---|
| Een taak is een vakje in Markdown | Eén notatie, de server vindt ze zonder model, en de taak staat waar het werk staat | Een ander alternatief is niet vastgelegd | [taken-als-checkbox](../../kennisbank/knowledge/besluiten/functies/taken-als-checkbox.md), `agent T1` |
| Geen index: elke vraag leest opnieuw van schijf | Reden niet vastgelegd. Afgeleid uit de code: een index zou verouderen als een editor, git of de AI een notitie wijzigt | – | `code`, `agent-plan` §2.3 |
| Het kenmerk volgt uit brein, bestand en tekst | Reden niet vastgelegd. Afgeleid uit de code: er komt niets extra's in de notitie, en vakje, datum en eigenaar kunnen veranderen zonder nieuw kenmerk | – | `code` |
| Zoeken op de hele regel bij een wijziging | Een andere regel met dezelfde tekst mag niet afgevinkt worden. Dat beschermt alleen tussen de verse lezing en het schrijven (RG-19) | Alleen op tekst of regelnummer: dan kan een andere regel geraakt worden | `fase 6 M4`, `scan.test.ts` |
| Een vaste rangorde zonder model | De agent kiest, niet de gebruiker; een lijst alleen is een tweede inbox | De gebruiker laten kiezen | [agent-kiest-taak](../../kennisbank/knowledge/besluiten/functies/agent-kiest-taak.md), `T4` |
| Een nieuwe taak komt altijd in een eigen lijst | Iets nieuws voor het team gaat eerst langs de gebruiker | Rechtstreeks bij het team toevoegen | `fase 6 T8`, `A5` |
| Alles uit tot je het aanzet | Besluit T10; een reden staat er niet bij | – | `agent T10` |
| De vijf seconden lopen in de app | Een misklik is terug te draaien zonder dat er iets bij het team kwam | Een wachtrij op de server: ingewikkelder, en de misklik ligt dan al bij de server | [vijf-seconden-in-de-app](../../kennisbank/knowledge/besluiten/breinen/vijf-seconden-in-de-app.md), `P38` |
| Delen in twee stappen, met de hele regel en een versie | De rij kapt af en noemt de eigenaar niet; een AI die is omgepraat kan daar iets in verstoppen | De klik op "Share" als akkoord: het eerste besluit, na een security-review herzien | [eigen-taak-delen-met-voorvertoning](../../kennisbank/knowledge/besluiten/breinen/eigen-taak-delen-met-voorvertoning.md), `P39`, `A6` |
| Geen wachtrij en nooit samenvoegen | Een regel mag niet dubbel komen; de gebruiker kan het zelf opnieuw doen | Een tweede wachtrij; samenvoegen zoals bij een deelkaart | [actie-zonder-kaart-wacht-niet](../../kennisbank/knowledge/besluiten/breinen/actie-zonder-kaart-wacht-niet.md), `P40` |
| Een vaste titel per soort actie | De tekst van een taak hoort niet in de titel van een wijziging | – | `P40`, `fase 6 T6` |
| De AI vinkt niets af en zet niets neer bij het team | Naar het team gaat alleen iets na een handeling van de gebruiker | Een taak van de AI rechtstreeks in de lijst van het team | [ai-deelt-niets-zonder-kaart](../../kennisbank/knowledge/besluiten/breinen/ai-deelt-niets-zonder-kaart.md), `P41` |
| Een gedeelde taak komt niet terug | Weghalen bij het team raakt het werk van collega's | "Terug naar mijn lijst": na de MVP, als gebruikers erom vragen | [gedeeld-haal-je-niet-terug](../../kennisbank/knowledge/besluiten/breinen/gedeeld-haal-je-niet-terug.md), `P45` |
| Een eigen groep voor taken zonder datum of verder weg | Een nieuwe taak zonder datum verdween uit beeld terwijl de app "Added" zei | Een link naar My agent, die niet naar de taak leidde | `A57` |
| De fout staat in de rij | Een melding verdwijnt, en dan staat de rij zonder uitleg weer open | Alleen een melding | `A58` |
| "Share" als woord naast het pictogram | Het pictogram alleen las als "al gedeeld" | Alleen een tooltip | `A63` |
| Teamkennis achter een vlag, uit | De eerste uitgave is persoonlijk | – | [eerste-release-persoonlijk](../../kennisbank/knowledge/besluiten/platform/eerste-release-persoonlijk.md) |
| Op slot in plaats van verborgen | De app doet live niet alsof iets werkt | – | [live-doet-niet-alsof](../../kennisbank/knowledge/besluiten/platform/live-doet-niet-alsof.md) |

Van deze waarden is de reden niet vastgelegd: 500 tekens, 512 KiB, 5.000 bestanden, 7 en 30 dagen, 80 en 40 taken voor de
AI, 12 hextekens, en dat toevoegen afkapt terwijl delen weigert.

## 12. Verschillen tussen documentatie en code

Wat de bronnen onderling anders zeggen, staat in spec §13 (K1 tot en met K14). Alleen voor wie de code leest:

| Document of commentaar | Code |
|---|---|
| `ontbrekende-server-routes.md` stelt `PATCH /bonzaiwork/today/todos/:id` met `{ text?, due?, brainId? }` voor | Bestaat niet |
| `frontend-contract.md` en `ontbrekende-server-routes.md`: taken komen uit `taken.md` | `markdownFiles` leest elk Markdown-bestand |
| Commentaar in `app/copy/home.ts` noemt `#/tasks` | De route is `#/taken` |
| De README van `@bonzaiwork/today` geeft als titels "Komt eraan" en "Zonder datum of over meer dan 30 dagen" | De app is Engels; "Komt eraan" bestaat niet meer als titel |
| Commentaar bij de focusregel: een taak die niet in het overzicht staat, is van het team | Sinds `unlisted` kan het ook een eigen taak zijn (BG-07) |
| `cleanupPrompt` heeft een tak voor een gedeeld brein | De lijst met kandidaten laat gedeelde breinen weg, maar `cleanupStart` weigert ze niet (K7) |
| De opdracht van de avondronde: een taak "in het brein waar hij hoort" | `taak_toevoegen` schrijft altijd in een eigen lijst (K8) |

## 13. Tests en metingen

De tests zijn voor deze specificatie gelezen op naam en inhoud, **niet opnieuw gedraaid**.

| Testbestand | Bewijst | Draaien |
|---|---|---|
| `packages/bonzaiwork-today/test/units.test.ts` | Notatie heen en terug, e-mailadres en onmogelijke datum, losse zinnen, `team.md`, rangorde, emmers, `unlisted`, een kapot `today.json`, en dat `./model` geen Node binnenhaalt | `pnpm --filter @bonzaiwork/today test` |
| `packages/bonzaiwork-today/test/scan.test.ts` | `_gedeeld` niet volgen, bewaarmappen in elke schrijfwijze overslaan, één regel weghalen, zoeken op de hele regel, een regel toevoegen met het regeleinde van het bestand | idem |
| `packages/bonzaiwork-today/test/hooks.test.ts` | Alles via de routes: aan en uit, alleen-lezen, `mine`, laag en project, toevoegen, afvinken, delen met elke foutcode, de grenzen van de AI, en teamkennis uit met oude stand en oude kenmerken | idem |
| `packages/bonzaiwork-brains/test/todos.test.ts` | De notatie komt door de geheimencontrole; een vinkje wordt vastgelegd; twee computers met dezelfde regel, andere regels, en een conflict | `pnpm --filter @bonzaiwork/brains test` |
| `packages/bonzaiwork-brains/test/team-action.test.ts` | Eén commit met vaste titel, een collega ertussen, stoppen na drie keer, alle weigeringen, geen verbinding, de padregel | idem |
| `packages/bonzaiwork-brains/test/server-hooks.test.ts` | Een eigen wijziging terwijl een sessie buiten de map van My agent loopt, wordt vastgelegd zodra alles stil is, apart van die sessie; `todayAccess` met teamkennis uit. Niet getoetst voor een taak: een sessie in My agent of in een project in zijn map (§6.8) | idem |
| `packages/bonzaiwork-policy/test/policy.test.ts` | De grens van 500 tekens en wat geen gewone regel is | `pnpm --filter @bonzaiwork/policy test` |
| `packages/bonzaiwork-server-hooks/test/team-actions.test.ts` | Het geheel via HTTP tegen een echte bare repository: afvinken, delen met versie, weigeren vóór de klik, de AI in een sessie van een project | `pnpm --filter @bonzaiwork/server-hooks test` |
| `app/features/tasks/model.test.ts` | Emmers, teller, de twee groepen, waar "Share" mag | `pnpm --dir apps/bonzaiwork test` |
| `app/features/tasks/tick.test.ts` | De vijf seconden, één verzoek bij dubbel klikken, geen weg terug na versturen, een zin per code | idem |
| `app/features/tasks/tasks-page.test.tsx` | De pagina tegen de demo: standen, focus, groepen, afvinken bij het team, delen, naam eerst | idem |
| `app/features/today/model.test.ts` | Datumweergave en welke projecten in het venster staan | idem |
| `app/backend/demo/team.test.ts`, `app/backend/knowledge.test.ts`, `app/backend/live/index.test.ts` | De demo doet wat de server doet; de app filtert het team weg en weigert delen met teamkennis uit | idem |
| `app/lib/router.test.ts` | De pagina heeft een adres | idem |
| `packages/bonzaiwork-brains/e2e/brains.e2e.ts`, stap 9 | Tegen de echte server en engine: de agent staat uit, gaat aan, een sessie voegt een taak toe in de notatie, en "Start here" biedt hem aan | `pnpm --filter @bonzaiwork/brains e2e` |

Typen: `pnpm --filter @bonzaiwork/today typecheck`, en voor de aansluiting op de breinen
`pnpm --filter @bonzaiwork/server-hooks typecheck`.

**Niet gevonden in de gelezen tests:**

- een te groot bestand of meer dan 5.000 bestanden, en dus BG-01 en BG-05 (BG-01 is met een los script nagebootst);
- het afkappen op 500 tekens bij toevoegen (BG-03);
- een eigen taak met de naam van een ander (BG-02);
- twee wijzigingen tegelijk in dezelfde eigen lijst (BG-04);
- een regel die tussen het tonen van de lijst en de klik verschuift tussen gelijke regels, of van eigenaar of datum verandert
  (FR-048, RG-19; nagebootst met een los script), en RG-23 en RG-24;
- Enter in het venster "Add task" (BG-16; nagebootst met een los formulier in headless Chromium);
- een project waarvan de naam met "mijn", "eigen" of "persoonlijk" begint (BG-18), en een naam met een koppelteken in `team.md`
  (BG-19);
- een eigen taak als focus die alleen in `unlisted` staat (BG-07). Een bestaande test legt juist vast dat een onbekende taak
  van het team is;
- de hulpmiddelen van de AI op een alleen-lezen apparaat (BG-10);
- snelheid met een grote My agent (SC-06). Er is geen meting.

## 14. Code-kaart en herleidbaarheid

### 14.1 Waar wat staat

| Bestand | Wat |
|---|---|
| `packages/bonzaiwork-today/README.md`, `package.json`, `tsconfig.json`, `bunfig.toml` | Uitleg, de twee ingangen, typen, tijdzone voor de tests |
| `today/notation.ts` | De notatie: `parseTodoLine`, `formatTodoLine`, `setDone`, `isProseTodo`, `proseLines`, `parseTeam`, `ownHandles` |
| `today/scan.ts` | `markdownFiles`, `scanBrain`, `todoId`, `placeOf`, `findLine`, `withTodoDone`, `appendTodoLine`, `addTodo`, `setTodoDone`, `removeTodo`, `readTeam`; ook de inbox van voor-jou |
| `today/rank.ts` | `rankTodos`, `pickStart`, `bucketOf`, `upcomingRows`, `unlistedTodos` |
| `today/types.ts` | De vormen en vaste waarden |
| `today/read.ts` | Veilig inlezen op server en in de app |
| `today/store.ts` | `today.json` |
| `today/service.ts` | De regels: `scan`, `view`, `add`, `setDone`, `shareLine`, `sharePreview`, `shareTodo`, `cleanupStart`, `TodayError` |
| `today/hooks.ts` | Routes, tokens, `reconcile` |
| `today/mcp.ts` | De hulpmiddelen van de AI |
| `today/agent.ts` | `cleanupPrompt`; de rest hoort bij agent-rondes en voor-jou |
| `today/model.ts`, `today/index.ts` | De twee ingangen |
| `today/connectors.ts`, `today/link.ts` | Horen bij agent-rondes en voor-jou; niet nodig voor taken |
| `policy/index.ts` | `TODO_TEXT_MAX`, `NOT_A_PLAIN_LINE`, namen van mappen |
| `policy/team-action.ts`, `policy/team-action-titles.ts` | Soorten acties, foutentabel, titels |
| `brains/server-hooks.ts` | `todayAccess` |
| `brains/team-action.ts` | `shareToTeam`, `checkToTeam` |
| `brains/personal.ts` | De notatie in de vaste regels van elke sessie |
| `brains/share.ts` | `appendsTo`: bij een deelkaart blijven in `taken.md` beide toevoegingen staan ([teamkennis](../teamkennis/spec.md)) |
| `harness/harness/commands/capture.md`, `harness/harness/commands/session-close.md` | Twee opdrachten die acties als afvinkregel in `taken.md` laten zetten ([werkwijzen-en-skills](../werkwijzen-en-skills/spec.md)) |
| `hooks/src/server-hooks.ts`, `hooks/src/release-features.ts` | Samenvoegen; de vlag |
| `packages/features/src/registry.ts` | De vlag `bonzaiworkTeamKnowledge` |
| `server/downstream-hooks.ts` | Het aanhaakpunt (upstream, in `PATCHES.md`) |
| `app/features/tasks/tasks-page.tsx`, `model.ts` | De pagina; groepen, emmers en teller |
| `app/features/tasks/tick.ts`, `team-tick-state.tsx`, `team-errors.ts` | Afvinken, wachten en de zinnen per fout |
| `app/features/tasks/share-todo.ts`, `share-todo-dialog.tsx` | Delen met het team |
| `app/features/today/today-sections.tsx`, `today-action.ts`, `model.ts`, `agent-settings.tsx` | Venster om toe te voegen, focusregel, "Start here", opruimen; één actie tegelijk per plek; datums en projecten; de instelling |
| `app/features/home/sections.tsx`, `app/features/shell/sidebar.tsx`, `app/features/shell/command-palette.tsx` | Regels op Voor jou, teller, palet |
| `app/features/brain/start-chat.ts` | `useStartChat`: begint de sessie "Change task" |
| `app/features/brain/share-card.tsx` | `VERBATIM_TEXT`: de letterlijke weergave van de regel in het deelvenster; de rest hoort bij [teamkennis](../teamkennis/spec.md) |
| `app/features/brain/model.ts` | `noteName`: toont `taken.md` in de geschiedenis als lijst, niet als notitie |
| `app/app.tsx`, `app/lib/router.ts` | De pagina en haar adres |
| `app/backend/types.ts`, `queries.ts`, `knowledge.ts`, `knowledge-backend.ts` | Interface, ophalen, filteren zonder teamkennis |
| `app/backend/live/today.ts`, `live/http.ts`, `live/index.ts` | Aanroepen, time-outs, capabilities |
| `app/backend/demo/today.ts`, `demo/team-layer.ts` | De demo |
| `app/copy.ts`, `app/copy/home.ts`, `team.ts`, `server.ts`, `shell.ts` | De teksten |
| `packages/bonzaiwork-today/test/setup.ts`, `scan.test.ts`, `units.test.ts`, `hooks.test.ts` | Tests van het pakket |
| `packages/bonzaiwork-today/test/connectors.test.ts`, `test/fixtures/fake-ms365.mjs` | Horen bij [agent-rondes](../agent-rondes/spec.md) |
| `packages/bonzaiwork-brains/test/todos.test.ts`, `team-action.test.ts`, `server-hooks.test.ts`, `packages/bonzaiwork-brains/e2e/brains.e2e.ts` | Tests bij de breinen |
| `packages/bonzaiwork-policy/test/policy.test.ts`, `hooks/test/team-actions.test.ts` | Grenzen; het geheel via HTTP |
| `app/features/tasks/model.test.ts`, `tick.test.ts`, `tasks-page.test.tsx`, `app/features/today/model.test.ts`, `app/backend/demo/team.test.ts`, `app/backend/knowledge.test.ts`, `app/backend/live/index.test.ts`, `app/lib/router.test.ts` | Tests van de app |

### 14.2 Van eis naar code en test

"–" betekent dat er in de gelezen tests geen toets voor gevonden is.

| Eisen in spec.md | Code | Tests |
|---|---|---|
| FR-001 tot en met FR-006 | `today/notation.ts`: `parseTodoLine`, `normalizeHandle`, `isDate` | `units.test.ts` |
| FR-007 | `today/scan.ts` (`todosInText`), `today/notation.ts` (`proseLines`) | `hooks.test.ts` (codeblok, open codeblok) |
| FR-008 | `today/notation.ts`: `formatTodoLine` | `units.test.ts` |
| FR-009 | `brains/personal.ts` | `brains.e2e.ts` toetst alleen dat een sessie de notatie via het hulpmiddel schrijft |
| FR-010 tot en met FR-012 | `today/scan.ts`: `markdownFiles`, `SKIPPED_FOLDERS`, `kept` | `scan.test.ts`, `hooks.test.ts` |
| FR-013 | `today/scan.ts`: `MAX_FILE_BYTES`, `MAX_FILES`, `readSmall` | – |
| FR-014 | `today/service.ts`: `scan` | `hooks.test.ts` (indirect) |
| FR-015 | `today/scan.ts`: `todoId` | `scan.test.ts`, `hooks.test.ts` (deels) |
| FR-016 | `today/scan.ts`: `placeOf` | `hooks.test.ts` (laag en project) |
| FR-017, FR-018 | `today/scan.ts` (`scanBrain`), `today/notation.ts` (`ownHandles`, `parseTeam`), `today/read.ts` | `units.test.ts`, `hooks.test.ts`; 60 tekens – |
| FR-019 | `today/scan.ts`, `today/mcp.ts` | `hooks.test.ts` |
| FR-020, FR-021 | `today/rank.ts`: `rankTodos`, `pickStart` | `units.test.ts`, `hooks.test.ts` |
| FR-022 tot en met FR-024 | `today/rank.ts`: `bucketOf`, `upcomingRows`, `unlistedTodos` | `units.test.ts`, `features/tasks/model.test.ts` |
| FR-025 | `app/lib/router.ts`, `app/features/shell/sidebar.tsx`, `command-palette.tsx` | `router.test.ts`; palet – |
| FR-026, FR-027 | `app/features/tasks/tasks-page.tsx` | `tasks-page.test.tsx` |
| FR-028 | `app/features/today/model.ts` (`formatDay`), `tasks-page.tsx` | `features/today/model.test.ts` |
| FR-029 | `app/features/tasks/model.ts`: `taskRows` | `features/tasks/model.test.ts` |
| FR-030, FR-031 | `tasks-page.tsx` | `tasks-page.test.tsx` (op slot en uit); laden en fout – |
| FR-032 | `tasks-page.tsx`, `app/backend/live/index.ts` | `tasks-page.test.tsx`, `live/index.test.ts` |
| FR-033 | `app/backend/queries.ts`: `useToday` | – |
| FR-034, FR-035 | `app/features/tasks/model.ts` (`taskCounts`), `app/features/home/sections.tsx` | `features/tasks/model.test.ts` |
| FR-036, FR-037 | `today-sections.tsx` (`AddTodoDialog`), `app/features/today/model.ts` (`addTargets`) | `features/today/model.test.ts` |
| FR-038 tot en met FR-040 | `today/service.ts`: `add` | `hooks.test.ts` |
| FR-041, FR-042 | `today/scan.ts`: `appendTodoLine`, `addTodo` | `scan.test.ts`, `hooks.test.ts` |
| FR-043 | `today/service.ts` (`add`), `policy/index.ts` | – bij toevoegen; `policy.test.ts` alleen de waarde |
| FR-044, FR-045 | `today/service.ts`, `today-sections.tsx`, `app/copy/server.ts` | `hooks.test.ts`, `tasks-page.test.tsx` (deels) |
| FR-046 tot en met FR-048 | `today/scan.ts`: `lineOf`, `findLine`, `withTodoDone` | `scan.test.ts`, `hooks.test.ts` |
| FR-049 | `app/features/tasks/tick.ts`: `useTick` | `tasks-page.test.tsx` |
| FR-050 | `today/service.ts`: `setDone` | – |
| FR-051 tot en met FR-053 | `today/service.ts` (`setDone`, `view`), `today/store.ts` | `hooks.test.ts` |
| FR-054 | `tasks-page.tsx`: `useTickFocus` | `tasks-page.test.tsx` |
| FR-055 | `brains/server-hooks.ts`: `todayAccess.changed`, `finish` | `todos.test.ts`, `packages/bonzaiwork-brains/test/server-hooks.test.ts` |
| FR-056, FR-057 | `today/service.ts`, `app/backend/knowledge.ts`, `knowledge-backend.ts` | `hooks.test.ts`, `knowledge.test.ts`, `team.test.ts`, `live/index.test.ts`, `tasks-page.test.tsx` |
| FR-058 | `app/features/tasks/model.ts`: `layerTasks` | `features/tasks/model.test.ts`, `tasks-page.test.tsx` |
| FR-059 tot en met FR-064 | `tick.ts`, `team-tick-state.tsx`, `team-errors.ts` | `tick.test.ts`, `tasks-page.test.tsx` |
| FR-065 | `brains/team-action.ts` | `team-action.test.ts`, `hooks.test.ts` |
| FR-066 | `team-tick-state.tsx`, `share-todo-dialog.tsx` | `tasks-page.test.tsx` |
| FR-067 | `app/features/tasks/model.ts`: `canShareTodo` | `features/tasks/model.test.ts`, `tasks-page.test.tsx` |
| FR-068, FR-069 | `today/service.ts` (`shareLine`, `shareTodo`), `share-todo-dialog.tsx`, `policy/index.ts` (`NOT_A_PLAIN_LINE`) | `hooks.test.ts`, `team-actions.test.ts`, `tasks-page.test.tsx`, `team.test.ts` |
| FR-088 | `today/service.ts`: `shareLine` | `hooks.test.ts` (de eigenaar komt alleen uit de teamlijst van dit project) |
| FR-089 | `app/features/tasks/share-todo.ts` (`useShareTodo`), `share-todo-dialog.tsx`, `team-errors.ts` (`LINE_REFUSALS`, `RETRYABLE`) | `tasks-page.test.tsx` (geweigerde regel, veranderde regel); "Retry" na delen – |
| FR-070 tot en met FR-076 | `today/mcp.ts`, `today/service.ts` (`projectNamed`, `add`) | `hooks.test.ts`, `team-actions.test.ts`, `brains.e2e.ts`; de grenzen 80 en 40 – |
| FR-077, FR-078 | `today/mcp.ts`, `today/service.ts` (`TEAM_TODO_REFUSAL`) | `hooks.test.ts` |
| FR-079 | `today/mcp.ts`: de lijst met hulpmiddelen | – |
| FR-080, FR-081 | `today/notation.ts` (`isProseTodo`), `today/scan.ts`, `today/service.ts` | `units.test.ts`, `hooks.test.ts` |
| FR-082 | `today/service.ts` (`cleanupStart`), `today/agent.ts` | `hooks.test.ts` |
| FR-083 tot en met FR-085 | `today/hooks.ts`: `needsOn`, `killed`, `reconcile` | `hooks.test.ts`, `units.test.ts`, `tasks-page.test.tsx` |
| FR-086 | `today/hooks.ts` | `hooks.test.ts` |
| FR-087 | `today/hooks.ts` (`auth: "host-token"`, eigen token), `server/downstream-hooks.ts` | `apps/server/test/downstream-hooks.test.ts` hoort bij het aanhaakpunt; geen toets per route van taken gevonden |

## 15. Herbouwen: volgorde, afhankelijkheden en valkuilen

### 15.1 Wat er eerst moet zijn

1. Het aanhaakpunt van de server met routes en tokens ([engine-en-toegang](../engine-en-toegang/spec.md),
   [upstream-fork](../upstream-fork/spec.md)).
2. My agent met zijn mappen, en projecten als map daarin ([my-agent](../my-agent/spec.md), [projecten](../projecten/spec.md)).
3. Het vastleggen van een eigen wijziging ([my-agent-opslag](../my-agent-opslag/spec.md)).
4. De schil van de app en de backend-interface ([app-shell](../app-shell/spec.md),
   [frontend-contract-en-demo](../frontend-contract-en-demo/spec.md)).
5. Voor het team: de vlag en de ene ingang naar het team ([releaseschakelaars](../releaseschakelaars/spec.md),
   [teamkennis](../teamkennis/spec.md)).

### 15.2 Volgorde

1. `notation.ts` met heen-en-terugtests. Alles hangt hieraan.
2. `scan.ts`: lopen, kenmerk, `placeOf`, daarna schrijven per regel. Los BG-01 hier meteen op: maak onderscheid tussen "is er
   niet" en "te groot of niet te lezen", en schrijf alleen een nieuw bestand in het eerste geval.
3. `rank.ts` en de lezers, zonder Node, zodat app en demo ze ook gebruiken.
4. `store.ts` en `service.ts` met eigen taken: `view`, `add`, `setDone`.
5. De routes en de instelling aan of uit.
6. De demo-backend, dan de pagina: standen, emmers, toevoegen, afvinken. Dan de live-backend.
7. De teller, het palet en de regels op Voor jou.
8. De MCP-server met de drie hulpmiddelen, en de notatie in de vaste regels van elke sessie.
9. Opruimen.
10. Pas daarna het team, achter de vlag: lezen, afvinken met de vijf seconden, delen met voorvertoning.

### 15.3 Valkuilen van de eerste bouw

- **Kopieën telden mee.** Een kopie van `taken.md` in `_bewaard` of `Niet gedeeld` gaf elke taak dubbel (G67). Laat de
  breinen de namen van die mappen aanleveren.
- **Zoeken op tekst alleen vinkte een andere regel af.** Zoek op de hele regel zoals de lijst hem las (`fase 6 M4`).
  Nu is dat de lijst die de server bij de klik leest, niet die van de gebruiker. Laat de app ook de getoonde regel of een
  versie meesturen, zoals bij het delen, als RG-19 weg moet.
- **Delen met één klik was fout.** Een security-review vond dat de rij niet toont wat er gaat (P39).
- **De voorvertoning weigerde eerst minder dan het delen** (G94). Laat beide dezelfde functie gebruiken.
- **Een regel met twee namen of twee datums** zegt bij het team iets anders dan bij de gebruiker. Bouw de regel op, lees hem
  terug en vergelijk.
- **Een open codeblok onderaan de lijst van het team** slikt de nieuwe taak in. Controleer of de regel als taak terugkomt.
- **De eigenaar bij delen** mag alleen uit de teamlijst van dit project komen, niet uit alle lijsten samen.
- **Een taak zonder datum verdween** na "Added" (A57). Daarom bestaat `unlisted`.
- **Toen `unlisted` erbij kwam, is `todoInView` niet meegegaan.** Dat is BG-07. Zoek daar ook in `unlisted`.
- **Een fout alleen in een melding** was weg voordat de gebruiker hem las (A58).
- **Enter in "Add task" doet vermoedelijk niets** (BG-16). Zet in het formulier een verzendknop (`type="submit"`) en
  toets Enter.
- **"Checked off today" kent het project niet** (BG-17). Bewaar bij `done` ook `projectId` en gebruik dezelfde naamregel als de
  open rijen (`BrainName`).
- **"Mijn …" gaat vóór de naam van een project** (BG-18). Zoek eerst op kenmerk en hele naam, en pas daarna op die woorden.
- **De naam in `team.md` en de naam uit de instelling** moeten dezelfde bewerking krijgen voor je ze vergelijkt (BG-19).
- **De tijdzone van de tests.** Emmers hangen af van de lokale dag; zet `TZ` vast.

### 15.4 Wat de tests als aanvaller bewaken

- Een omgepraate AI die iets bij het team wil zetten of afvinken (`hooks.test.ts`, `team-actions.test.ts`).
- Een regel met een geheim, een onzichtbaar teken, een plaatje, HTML of code voor een notitie-app.
- Een regel die verandert tussen de voorvertoning en de klik, ook alleen in eigenaar, datum of vakje.
- Een verzoek dat zelf tekst meestuurt bij het delen: die wordt genegeerd.
- Een oud kenmerk van een taak van het team met teamkennis uit.
- Een collega die tegelijk schrijft: geen regel dubbel, geen werk weg.
- Twee klikken in hetzelfde ogenblik: één verzoek.

### 15.5 Niet overnemen

- `brainKind` naast `layer` (G91), en `counts.backlog` zolang geen scherm het toont.
- De tak voor een gedeeld brein in `cleanupPrompt`.
- `GET /bonzaiwork/today/todos` zonder gebruiker, tenzij OV-03 er een geeft.
- De afwijkingen van de demo uit §9.6.
- De verwijzing naar "Instellingen → Agent op Vandaag" in teksten voor de AI; zo heet het niet in de app.
- Vastleggen als een vinkje niets veranderde (§6.5, stap 5); er is geen reden voor vastgelegd.

## 16. Open werk

Er is geen planning vastgelegd. De volgorde hieronder komt uit de ernst van het gevolg, niet uit een besluit.

| Wat | Waarom | Verwijzing |
|---|---|---|
| Toevoegen aan een te grote `taken.md` mag nooit de lijst vervangen | Gegevensverlies, ook zonder teamkennis | BG-01, OV-01 |
| De focusregel: een eigen taak zonder datum als eigen herkennen | De app zegt nu dat het team iets weet, wat niet zo is | BG-07 |
| Beslissen of te lange tekst geweigerd of gemeld wordt | De gebruiker merkt niet dat er iets wegviel | BG-03, OV-01 |
| Beslissen wat er met een eigen taak met een andere naam gebeurt | De taak is weg uit beeld na "Added" | BG-02, OV-02 |
| Engelse zinnen voor `changed` en `unsafe_note` | Nederlands in een Engelse app | BG-09 |
| Eerst controleren, dan schrijven bij toevoegen; veilig schrijven via een tijdelijk bestand | Fout terwijl er wel iets staat; kans op een verloren wijziging | BG-04, BG-06 |
| De hulpmiddelen van de AI op een alleen-lezen apparaat | De weigering geldt nu alleen voor de app | BG-10 |
| Enter in "Add task", de naam van het project onder "Checked off today", een project met een naam op "mijn", en namen met een koppelteken | Kleine fouten uit de eerste bouw | BG-16 tot en met BG-19 |
| Bewerken en verwijderen in de app | Er ligt een voorstel, geen besluit | OV-03 |
| De eigenaar tonen; werk van het team oppakken | Niet besloten | OV-04, OV-05 |
| Taken los van de schakelaar van de hele agent | Niet besloten | OV-06 |
| De grenzen onderbouwen en de snelheid meten | Geen reden en geen meting | OV-07, SC-06 |
| Melden dat er bestanden zijn overgeslagen | Taken ontbreken zonder uitleg | BG-05, OV-08 |
