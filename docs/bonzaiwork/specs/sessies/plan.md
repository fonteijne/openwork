# Sessies: plan zoals gebouwd

Hoe sessies gebouwd zijn: beginnen, lijsten, acties, status en opslag. Wat ze doen en waarom, staat in
[spec.md](spec.md); de nummers `FR-…`, `RG-…` en `BG-…` verwijzen daarheen.

| | |
|---|---|
| **Status** | Gebouwd, zonder eigen releaseschakelaar. Zoeken in berichten werkt alleen in de demo **[DEMO]**. Verplaatsen naar een ander project is niet gebouwd **[VOORSTEL]** |
| **Peildatum** | 25 december 2026, code gelezen op `986ab2457` |
| **Bouwdocumenten** | [`ui-v3.md`](../../ui-v3.md), [`ui-v2.md`](../../ui-v2.md), [`frontend-contract.md`](../../frontend-contract.md) §5.4, [`ontbrekende-server-routes.md`](../../ontbrekende-server-routes.md) |
| **Architectuur in de kennisbank** | [`ui-app.md`](../../kennisbank/knowledge/architectuur/ui-app.md), [`projectmodel.md`](../../kennisbank/knowledge/architectuur/projectmodel.md), [`engine-v2.md`](../../kennisbank/knowledge/architectuur/engine-v2.md), [`server-hooks.md`](../../kennisbank/knowledge/architectuur/server-hooks.md) |

## Hoe je dit leest

- Verwijzingen naar code noemen het bestand en de naam van een functie of constante, geen regelnummer: regels schuiven.
- Afkortingen voor paden:

  | Afkorting | Pad |
  |---|---|
  | `app/` | `apps/bonzaiwork/src/` |
  | `server/` | `apps/server/src/` (de OpenWork-server; upstream, met het aanhaakpunt voor hooks) |
  | `server-test/` | `apps/server/test/` |
  | `hooks/` | `packages/bonzaiwork-server-hooks/` |
  | `brains/` | `packages/bonzaiwork-brains/` |

- In de code heet een sessie `Chat` en haar id `chatId`. In de engine heet zij `session`. Een project heet op de server
  `workspace`; `projectId` is de id van die workspace.
- Dit onderwerp heeft geen eigen hulpmiddelen voor de AI. Een subtaak begint de AI met een hulpmiddel van de engine
  zelf; dat hoort bij [engine-en-toegang](../engine-en-toegang/spec.md).
- "Afgeleid uit de code" betekent: de reden of het gevolg staat niet in een document, maar volgt uit wat de code doet.
- De merktekens **[DEMO]**, **[OP SLOT]**, **[VLAG UIT]**, **[VOORSTEL]**, **[OPEN]** en **[NIET GEMETEN]** betekenen
  hetzelfde als in de specificatie.

## 1. Samenvatting

Een sessie staat in de engine (OpenCode v2). De app maakt, leest en verandert haar via de proxy van de lokale server,
`/workspace/<id>/opencode2`. De server legt vast bij welk project een sessie hoort (haar thuis) en laat alleen sessies van
dat project door.

- **Beginnen** gaat op de meeste plekken langs één functie, `startSession` in `app/features/chat/first-message.ts`: maken,
  bericht in beeld zetten, versturen op de achtergrond, openen.
- **De lijst van een project** staat in een store per project (`app/features/project/store.ts`), gevoed door één
  eventstroom. **De lijsten over projecten heen** (zijbalk, Sessions, tabbladen) komen uit één query, `useAllSessions`.
  `useMirrorSession` zet een verandering in de store meteen ook in die query.
- **Vier opslagplekken**: de engine (naam, model, berichten, ouder), SQLite van de lokale server (groepen, thuis),
  `localStorage` (speld, archief, notitie, mislukking, concept) en het geheugen van de app ("Done").
- **De status** komt uit drie bronnen: de events, de lijst van lopende sessies in de engine, en een onthouden mislukking op
  het apparaat.
- **Andere onderdelen** horen over beurten via `onSessionActivity` en `runningSessions` in
  `server/downstream-hooks.ts`. My agent wacht daarmee op stilte voordat hij wijzigingen vastlegt.

## 2. Technische context

| | |
|---|---|
| **Taal en runtime** | TypeScript 5. De server en de pakketten draaien op Bun, de app in de browser of in Electron |
| **App** | React, Vite 6, Tailwind 4, Base UI, TanStack Query 5 (lijsten over projecten heen), Zustand 5 (store per project, "Done", tabbladen, schermstand). Eigen router op het deel van het adres na `#` (`app/lib/router.ts`) |
| **Opslag** | SQLite van de engine; SQLite van de lokale server (`runtimeDbPath(config)`); `localStorage` van de app |
| **Engine** | OpenCode v2, versie `2.2.6` (`constants.json` › `opencodeV2Version`). Alle routes staan onder `/api/` |
| **Verbinding** | HTTP met een clienttoken; events als server-sent events op `GET /api/event` |
| **Testen** | Vitest in de app, `bun test` op de server en in de pakketten. De tests naast de code spelen de engine na |
| **Platformen** | Alles waar de app draait. Paden worden vergeleken na `canonical` (`server/opencode-v2-session-home.ts`); op Windows tellen hoofdletters en soort schuine streep niet (`brains/src/brain-activity.ts`, getest) |

## 3. Toets aan de harde eisen

| Eis | Hoe dit onderwerp eraan voldoet |
|---|---|
| **E1** zelfstandige app | Voldoet. Sessies hebben alleen de meegeleverde engine en server nodig |
| **E2** volledig eigen UI | Voldoet. Alle schermen staan in `apps/bonzaiwork`; er wordt niets uit `apps/app` ingevoerd |
| **E3** upstream mergebaar | Groepen en het thuis van een sessie zijn code van upstream, ongewijzigd gebruikt. Eigen wijzigingen zitten in `server/server.ts` en `server/downstream-hooks.ts` en staan in `PATCHES.md`: de plaatsing van een nieuwe sessie, de tekst vóór een beurt, het melden van beurten en de eigen database |
| **E4** LiteLLM enige provider | `createSession` en `setModel` in `app/backend/live/engine.ts` sturen altijd `providerID: "litellm"` |
| **E5** keys in de keychain | De app stuurt nooit een key mee. Zonder key blokkeert `chatBlocked` de composer; zie [litellm-en-keys](../litellm-en-keys/spec.md) |
| **E6** geen OpenWork-cloud | Alle verzoeken gaan naar de lokale server. Een sessie delen via een link bestaat niet, omdat dat aan die cloud hangt (`frontend-contract.md`) |
| **E7** geen code uit `/ee` | Voldoet; dit onderwerp voert niets uit `/ee` in |
| **Gouden regel** (importeren, niet aanpassen) | Voldoet voor groepen en thuis. Het aanhaakpunt zelf bevat geen logica van BonzaiWork |
| **`AGENTS.md`**: zichtbaar gedrag achter een schakelaar | Wijkt af. V3-1 maakt de nieuwe app een volledige vervanging zonder schakelaar (K13). Delen vanuit een sessie en de plaatsing in de map van My agent hebben wel een schakelaar, zie §10 |

## 4. Architectuur

```
 New session   Voor jou   project   palet          taak   opname   vaste opdracht
      \            |         |       /                |       |            |
       useStartSession -> startSession          chats.create + sendFirstMessage / chats.send
                         |                                     |
                         v                                     v
 +--------------------------------- app/ -------------------------------------------+
 |  store per project (project/store.ts)  <-- events --  Backend (backend/types.ts)  |
 |        | useMirrorSession                                |                        |
 |        v                                                 |  live/index.ts         |
 |  query ["sessions"] -> zijbalk, Sessions, tabbladen      |  live/engine.ts        |
 |  query ["recent-chats"] -> palet                         |  live/meta.ts -> localStorage
 +----------------------------------------------------------|------------------------+
                                                            v
 +-------------------------------- server/ -----------------------------------------+
 |  /workspace/:id/opencode2/*  proxyOpencodeV2Request                              |
 |      createV2SessionHomes  <-> opencode_v2_session_homes (SQLite)                |
 |      hooks: sessionPlacement, sessionContext, assertEngineWorkspace              |
 |  /workspace/:id/session-groups  <-> session_group_states (SQLite)                |
 |  downstream-hooks: onSessionActivity, runningSessions --> brain-activity, rondes |
 +--------------------------------------------|-------------------------------------+
                                              v
                     OpenCode v2 (/api/session, /api/event)  <-> opencode.db
```

**Wie wat doet**

| Onderdeel | Taak |
|---|---|
| `first-message.ts` | De ene weg om een sessie te beginnen en het eerste bericht te herstellen |
| `sessions-model.ts` | Zuivere functies: groeperen per dag, zoeken, startproject, naam en tijd |
| `project/store.ts`, `runtime.tsx` | Sessies, groepen, berichten en open vragen van één project; houdt de eventstroom vast |
| `session-cache.ts` | Brengt een verandering direct in de lijsten over projecten heen |
| `queries.ts` | Lijsten over projecten heen, met hun verversing |
| `live/index.ts` | Voegt engine, groepen, apparaat en routines samen tot één `Chat` |
| `live/engine.ts` | Kent de routes en events van de engine; vertaalt events naar `ProjectEvent` |
| `live/meta.ts` | Speld, archief en notitie op het apparaat |
| `server/server.ts` | Proxy: bepaalt de map, filtert op thuis, legt thuis vast, past events aan |
| `server/downstream-hooks.ts` | Meldt elke beurt één keer aan de hooks |
| `hooks/src/engine-history.ts` | Kiest de eigen database |
| `brains/src/brain-activity.ts` | Bepaalt wanneer My agent of de teamkennis van een project stil is |

**Hoe één `Chat` ontstaat** (`toChat` in `app/backend/live/index.ts`):

| Veld | Bron |
|---|---|
| `id`, `title`, `untitled`, `createdAt`, `updatedAt`, `parentId`, `model`, `revertMessageId` | de engine (`NativeSession`) |
| `groupId` | `session-groups` van de lokale server |
| `pinned`, `archived`, `note` | `ProjectMeta` op het apparaat |
| `status` | in een lijst eerst wat de engine als lopend meldt; anders `knownStatus`: de laatste stand uit de events (`liveStatus`), anders de onthouden mislukking, anders rustig |
| `routineId` | de laatste run van elke routine, elke keer dat de lijst van routines gelezen is (`routineOfChat`); er gaat niets uit, dus een eerdere laatste run houdt haar routine tot de app herstart (BG-06) |
| `preview` | live altijd `null` |

## 5. Opslag en schijfindeling

### 5.1 De engine

| Omgeving | Bestand |
|---|---|
| Desktop-app | `<userData>/bonzaiwork/opencode/opencode.db` |
| Met `BONZAIWORK_STATE_DIR` | `<BONZAIWORK_STATE_DIR>/opencode/opencode.db` |
| Anders | `~/.bonzaiwork/opencode/opencode.db` |

`engineHistoryDatabase` kiest het pad, `prepareEngineHistoryDatabase` maakt de map met rechten `0o700` (beide in
`hooks/src/engine-history.ts`). Welk bestand het wordt, gaat in deze volgorde (`resolveOpencodeHistoryDatabase` in
`server/opencode-history.ts`, `downstreamEngineHistoryEnvironment` in `server/downstream-hooks.ts`; getest in
`downstream-hooks.test.ts`):

1. een eigen v2-database van de server waar al sessies in staan;
2. `OPENCODE_DB` uit de omgeving;
3. de database van BonzaiWork uit de tabel.

De inhoud van het bestand is van de engine; BonzaiWork leest het nooit rechtstreeks.

### 5.2 De lokale server (SQLite, `runtimeDbPath(config)`)

**`opencode_v2_session_homes`** (`server/opencode-v2-session-home.ts`): het thuis van elke sessie.

| Kolom | Type | Inhoud |
|---|---|---|
| `session_id` | TEXT, primaire sleutel | `ses_…` |
| `home_directory` | TEXT, niet leeg | de map van het project, na `canonical` |

De rij blijft staan als de sessie verwijderd wordt, zodat een laat event nog bij het juiste project aankomt.

**`session_group_states`** (`server/session-groups.ts`): één rij per workspace, met `state_json`, `schema_version` (1) en
het moment van wijzigen. Voorbeeld van `state_json`:

```json
{
  "groups": [{ "id": "grp_mb1x2k_a1b2", "label": "New clients" }],
  "assignments": { "ses_0123456789abcdef0123456789abcdef": "grp_mb1x2k_a1b2" }
}
```

De server ruimt bij lezen en schrijven op: dubbele id's, lege namen en toewijzingen aan een onbekende groep vervallen.
Schrijven gaat per workspace na elkaar.

### 5.3 Het apparaat (`localStorage`)

Lezen en schrijven gaat via `app/lib/storage.ts`, dat nooit een fout gooit. `<host>` is de host met poort van de lokale
server (BG-03).

| Sleutel | Vorm | Bestand |
|---|---|---|
| `bonzaiwork.meta.v1.<host>` | per project een `ProjectMeta`, zie onder | `app/backend/live/meta.ts` |
| `bonzaiwork.failedChats.<host>` | `{ [chatId]: { projectId, at, error: { kind, detail } of null } }` | `app/backend/live/index.ts` › `failedChatStore` |
| `bonzaiwork.draft.<projectId>.<chatId>` | tekst; `nieuw` in plaats van een id voor een nieuwe sessie | `app/features/chat/first-message.ts` › `draftKey` |
| `bonzaiwork.session-choice.v1.<chatId>` | `{ "model": { "id": string, "effort": string of null } of null }`; de oude vorm met alleen een id wordt nog gelezen | `app/features/chat/session-model.ts` › `sessionChoiceKey`, `parseSessionChoice` |
| `bonzaiwork.chatGroup.<projectId>` | id van de gekozen groep; ontbreekt bij "All" | `app/features/chat/chat-list.tsx` |
| `bonzaiwork.lastProject` | id van het project | `app/features/shell/ui-store.ts` |
| `bonzaiwork.tabs.v1` | `[{ projectId, chatId, title }]`, hoogstens 20 | `app/features/shell/tabs-store.ts`; zie [app-shell](../app-shell/spec.md) |

`ProjectMeta` heeft de velden `description`, `color`, `icon`, `pinned`, `archivedAt`, `pinnedChatIds`, `archivedChatIds`,
`chatNotes`, `client` en `links`. Alleen de drie met "chat" horen hier; de rest hoort bij
[projecten](../projecten/spec.md). Voorbeeld:

```json
{
  "ws_1": {
    "pinnedChatIds": ["ses_a"],
    "archivedChatIds": ["ses_b"],
    "chatNotes": { "ses_a": "Eerst de cijfers nakijken" }
  }
}
```

`readMeta` neemt voor alles wat ontbreekt of kapot is de lege waarde. Elke wijziging leest de hele sleutel, past één project
aan en schrijft alles terug. Twee vensters die tegelijk schrijven, kunnen elkaar dus overschrijven (BG-19, afgeleid uit de code).

De soorten van een onthouden mislukking (`ChatErrorKind`): `key_missing`, `key_rejected`, `budget_exceeded`,
`rate_limited`, `litellm_unreachable`, `model_unavailable`, `unknown`.

### 5.4 In de map van het project

Een bijlage gaat vóór het versturen naar `.opencode/openwork/inbox/chat-attachments/<chatId>/<uniek>-<naam>`
(`uploadToInbox` in `app/backend/live/index.ts`). Verwijderen van de sessie laat dit bestand staan (BG-11). Meer hierover:
[chat](../chat/spec.md).

### 5.5 Alleen in het geheugen

`useUnread` ("Done"), `liveStatus`, `projectOfChat`, `routineOfChat` en `assignmentsByProject` in de live-backend; de store per
project; de opengeklapte dagkoppen en "Show archived" op Sessions; de gesloten tabbladen; op de server `placedSessions`,
hoogstens 1000 id's van zelf geplaatste sessies.

## 6. Levensloop

### 6.1 Een sessie beginnen

`startSession(backend, project, input, …)` in `app/features/chat/first-message.ts`:

1. Staat teamkennis uit en is het bericht `/share` of `/delen`, dan stopt de functie met een melding (FR-010).
2. `chats.create(project.id, { model })`. De live-backend stuurt `POST /api/session` met model en effort. Er gaat geen naam mee.
3. De server zet de map op die van het project en legt het thuis vast (§6.9).
4. `sendFirstMessage`: de sessie en een voorlopig bericht (`local-…`) gaan in de store van het project; daarna loopt
   `chats.send` op de achtergrond.
5. Kwam de vraag uit een composer, dan gaat het concept `bonzaiwork.draft.<projectId>.nieuw` weg.
6. Het project wordt het laatst gebruikte (dat doet ook `app/features/shell/app-shell.tsx` bij elk project in het adres, FR-005), en de app opent `#/p/<projectId>/c/<chatId>`. De functie geeft `true` terug.

**Fout bij stap 2:** melding `newChatFailedWith`, de functie geeft `false`. De composer staat op `keepUntilSent` en houdt de tekst.

**Fout bij stap 4:** het voorlopige bericht gaat weg, de tekst (met `/<commando>` ervoor als er een commando was) wordt het
concept van de nieuwe sessie, en het event `bonzaiwork:draft-restored` met `{ projectId, chatId }` laat de composer hem
opnieuw lezen. De melding biedt "Resend": dezelfde poging met dezelfde invoer. Lukt die, dan gaat het concept weg. De bijlagen
staan alleen in die invoer, niet in het concept (BG-20).

Per startplek:

| Plek | Weg | Naam | Agent |
|---|---|---|---|
| New session, Voor jou, projectpagina | `startSession` met `fromComposer` | geen | `useSessionAgent` |
| Palet | `startSession` | geen | `null` |
| Taak of opruiming op Voor jou | `chats.create` en `sendFirstMessage` (`today-sections.tsx` › `useStartChat`) | van de server | `null` |
| Opname | `chats.create` en `sendFirstMessage` (`recording-detail-page.tsx`), met het verslag als Markdown-bijlage | "Meeting: `<titel>`", of de titel zelf als die al met "meeting", "recording" of "opname" begint (FR-015) | `null` |
| Vaste opdracht van My agent of teamkennis | `chats.create`, openen, dan `chats.send` (`brain/start-chat.ts` › `useStartChat`); een fout gaat naar de aanroeper | als de aanroeper er een geeft | `null` |
| "Ask your agent" bij een gedeelde taak **[VLAG UIT]** | dezelfde `useStartChat`, vanuit `AskAgent` (`tasks/team-tick-state.tsx`) en `ChangeTodo` (`tasks/share-todo-dialog.tsx`); de aanroeper vangt een fout niet op, dus er is geen melding | geen | `null` |
| Kopie | `chats.fork` (§6.7) | de app geeft er geen mee | bij "Try another model" `useSessionAgent` |
| Routine | op de server, zie [routines](../routines/spec.md) | zie daar | zie daar |

`useStartChat` zet het voorlopige bericht alleen in de store als de start gebeurt binnen een pagina van hetzelfde project
(`useOptionalRuntime` met dezelfde `projectId`), en haalt het bij een fout niet weg (BG-14, afgeleid).

Versturen vanaf het sessiescherm geeft altijd de agent van `useSessionAgent` mee, ook in een sessie die zonder agent begon.

### 6.2 Versturen (`chats.send` in de live-backend)

Dit is het deel dat de status raakt; de inhoud van een bericht hoort bij [chat](../chat/spec.md).

1. Weiger delen als teamkennis uit staat.
2. Upload de bijlagen.
3. `brains.prepare`: alleen de fout `team_context_blocked` houdt het bericht tegen.
4. `POST …/model`, en `POST …/agent` als er een agent gekozen is.
5. Zijn er skills gekozen en is er geen commando, dan eerst `POST …/permission` met `{ action: "skill", resources, save }`. Is het antwoord
   `ask`, dan stopt het versturen met `skill_permission`; is het iets anders dan `allow`, met `skill_denied`.
6. Met een commando `POST …/command`, anders `POST …/prompt`. Bij een commando gaan gekozen skills niet mee en wordt er niets nagevraagd,
   zonder melding: alleen `engine.prompt` krijgt `input.skills`.
7. Zet `liveStatus` op `running` en vergeet een onthouden mislukking.

### 6.3 Een project openen

1. `runtime.tsx` geeft de store van het project. De eerste gebruiker van die store start de eventstroom en `reload`.
2. `reload` leest de eerste pagina en de groepen, en vervangt de lijst. Berichten die al open waren, worden opnieuw gelezen.
3. Mislukt `reload`, dan wordt de stand `error`, tenzij de lijst al geladen was: dan blijft zij `ready` (FR-049).
4. Bij het verlaten blijft de store geparkeerd. Alleen de laatste drie projecten houden hun stroom; een venster dat verborgen
   wordt, laat de geparkeerde stromen los.
5. De store zelf blijft bestaan zolang de app draait.

### 6.4 Een sessie openen

1. Staat de sessie in de store, dan toont `SessionView` haar en leest `ensureMessages` de berichten.
2. Zo niet, dan bladert de app met `loadMore`, hoogstens `MAX_SEARCH_PAGES` keer, met een skelet in beeld.
3. Gevonden: verder als bij 1. Mislukt het laden: scherm `session-load-failed` met "Retry". Alles gelezen en niet
   gevonden: scherm `session-missing`.
4. `ActiveSessionTab` (`app/features/shell/tab-sync.tsx`) opent bij aankomst meteen een tabblad, ook als de sessie nog niet bekend
   is, behalve als een volledige lijst haar niet heeft. De titel is die van de sessie, anders die van het bewaarde tabblad, anders
   "New session". Stond de sessie bij aankomst niet in de lijst, dan leest de app die eerst opnieuw; ontbreekt zij dan nog, dan gaat
   het tabblad weg. Een zelf gesloten tabblad komt niet terug zolang de gebruiker op dezelfde sessie blijft (`wasClosed`, FR-128).

### 6.5 Een lijst lezen (`chats.list` in de live-backend)

1. `GET /api/session?limit=60`, met `cursor` voor een volgende pagina.
2. Alleen bij de eerste pagina: vraag wat er loopt, en welke lopende sessies op toestemming of een antwoord wachten.
3. Groepen van de server en `ProjectMeta` van het apparaat.
4. Een sessie die eerder liep en nu niet meer: lees haar berichten één keer. Eindigen zij op een fout, onthoud die dan.
5. `nextCursor` bestaat alleen als de pagina minstens 60 rijen heeft **en** de server een cursor gaf (BG-01).

`chats.recent(limit)` leest van elk niet-gearchiveerd project, ook My agent, de nieuwste `limit` sessies, laat subtaken en
gearchiveerde weg, voegt samen en houdt er `limit` over. Een project dat mislukt, telt als leeg (BG-08).

`chats.pinned(projectId, except)` leest elke vastgemaakte sessie die niet op de pagina stond op haar id. Bij 404 gaat de speld
eraf; bij een andere fout blijft de speld en ontbreekt de sessie deze keer.

### 6.6 Acties

| Actie | Volgorde | Bij een fout |
|---|---|---|
| Hernoemen | engine, dan store en tabblad, dan lijsten | venster blijft open, of oude naam blijft in de kop |
| Vastmaken, archiveren (menu) | store, dan opslag, dan lijsten | melding; de store wordt niet teruggezet (FR-083, BG-09) |
| Bestaande groep kiezen (menu en Session info) | store, dan `groups.assign`, dan `reloadGroups`; de lijsten over projecten heen niet | melding; de store wordt niet teruggezet (FR-083, BG-09) |
| "Unarchive" in de kop | store, dan opslag, dan lijsten | store terug, melding |
| Nieuwe groep | groep maken, sessie toewijzen, store, groepen opnieuw lezen | venster blijft open |
| Groep hernoemen | server, dan groepen opnieuw lezen | venster blijft open |
| Groep verwijderen | venster dicht, filter "All", server, dan `reload` | melding |
| Notitie | opslag bij verlaten van het veld, dan store | melding |

De store krijgt bij vastmaken, archiveren en groeperen de hele `Chat` zoals het menu die had, met één veld anders. "Undo" doet hetzelfde
met die oude `Chat`. Kwam er intussen een andere naam of status binnen, dan is die even weg (afgeleid uit de code).

**Verwijderen** (`remove` in `app/features/chat/chat-actions.tsx`):

1. `chats.remove`: `DELETE /api/session/<id>`, daarna `liveStatus`, de onthouden mislukking, speld, archiefstand en notitie weg.
2. `runtime.removeChat`, dan `dropSession`: weg uit `["recent-chats"]` en de lijst van het project, en de overige lijsten verversen.
3. `useTabs.close` geeft de rechterbuur, anders de linker, anders niets.
4. Melding. Was de sessie open, dan vervangt de app het adres door dat van de buur of het project.

Mislukt stap 1, dan gebeurt de rest niet.

### 6.7 Een kopie

- **"Continue from here in a copy"** (`fork` in `chat-view.tsx`): `POST …/fork` met `before` = het gekozen bericht; de kopie in de store;
  de tekst van de vraag als concept van de kopie; lijsten verversen; melding; openen.
- **"Try another model"** (`rerunTurn`): dezelfde kopie, dan meteen `chats.send` met de tekst en het gekozen model, zonder bijlagen,
  commando of skills. Pas na het versturen opent de kopie. Mislukt het versturen, dan blijft de kopie bestaan en opent zij niet.

De server legt het thuis van de kopie vast als dat van de bron, ook als het event vóór het antwoord komt.

### 6.8 Van event naar status

1. `followEvents` leest `GET /api/event`. `createTranslator` negeert events van andere mappen en leest een event
   `session.next.<naam>` als `session.<naam>`.
2. Vertaling:

   | Event van de engine | In de app |
   |---|---|
   | `session.execution.started` | `chat.status` running |
   | `session.execution.succeeded`, `…interrupted` | `chat.status` idle, `history.changed`, sessie opnieuw lezen |
   | `session.execution.failed` | `chat.status` failed, `history.changed`, sessie opnieuw lezen |
   | `session.created`, `…renamed`, `…forked`, `…moved`, `…metadata.updated` | sessie opnieuw lezen, dan `chat.upserted` |
   | `session.revert.*` | `history.changed`, sessie opnieuw lezen |
   | `session.deleted` | `chat.deleted` |
   | `session.status` | `chat.status`: type `idle` wordt idle, elk ander type running |
   | `session.idle` | `chat.status` idle, `history.changed`, sessie opnieuw lezen |
   | `permission.asked`, `permission.v2.asked` | `permission.*`, met status waiting |
   | `form.created`, alleen met `metadata.kind` = `question` | `question.*`, met status waiting |
   | `permission.replied`, `permission.v2.replied`, `form.replied`, `form.cancelled` | de kaart gaat weg, met status running |

3. Een status `failed` gaat in de opslag van het apparaat; een andere status dan rustig haalt haar daar weg. Zolang de tekst van de fout nog
   ontbreekt, leest de app de sessie na; eindigt zij niet meer op een fout, dan vergeet de app de mislukking. Dat doet zij ook bij elke
   leesfout, omdat `getSession` in dat geval `null` geeft (BG-18).
4. De store past het event toe. `useMirrorSession` zet alleen de open sessie meteen in `["sessions"]`; elke andere sessie volgt bij de
   volgende verversing van `useAllSessions` (FR-146, BG-17).
5. `useTrackUnread` in de zijbalk vergelijkt twee opeenvolgende lezingen van `["sessions"]`. Ging een sessie van `running` naar `idle` en was
   zij niet open, dan krijgt zij "Done". Van `waiting` naar `idle` telt niet.
6. Valt de stroom weg, dan meldt de backend `connection: reconnecting` en probeert hij het opnieuw (§8). Na `open` leest de store de
   eerste pagina opnieuw. Mislukt het opzoeken van het project al vóór de stroom opent, dan blijft de stand `reconnecting` zonder nieuwe
   poging, tot het project opnieuw geopend wordt (afgeleid uit de code).

### 6.9 De server: het thuis van een sessie

**Maken** (`proxyOpencodeV2Request` in `server/server.ts`, een schil om `forwardOpencodeV2Request`, die het werk doet):

1. Is de body geen object: 400 `invalid_body`.
2. Zonder hook, of als de hook niets teruggeeft: de map in de body wordt die van de workspace. Het thuis wordt na het antwoord
   vastgelegd.
3. Geeft de hook `sessionPlacement` een andere map, dan kiest de server zelf het id (`ses_` en 32 hexadecimale tekens), legt hij het
   thuis vast **vóór** het verzoek, en haalt hij `id`, `location`, `permissions` en `metadata` van de client weg. Alleen met
   `bonzaiworkRootChats` aan en teamkennis uit **[VLAG UIT]** (`projectRootChats && !teamKnowledge` in `brains/src/server-hooks.ts`), en
   alleen voor een project direct onder `10 Projects` van My agent, niet op Windows (`rootPlacement` in `brains/src/project-root.ts`); zie [project-chat-root](../project-chat-root/spec.md).

**Elk verzoek op een sessie:** is haar thuis niet de map van de workspace, dan 404 `session_not_found`.

**Een thuis afleiden dat er nog niet is** (`resolve` in `createV2SessionHomes`), in deze volgorde:

1. de rij in SQLite;
2. het thuis van de ouder, tot 256 ouders diep;
3. de map in de oude v1-geschiedenis;
4. de map van vóór de eerste verplaatsing: `previous.location.directory` van het eerste bericht `location-switched` in de geschiedenis van
   de sessie, van oud naar nieuw, per 200 gelezen;
5. haar huidige map.

De uitkomst wordt bewaard zonder een bestaande rij te overschrijven.

**Een lijst:** de server haalt een pagina bij de engine, zoekt van elke rij het thuis op en houdt alleen die van de workspace over.
Een rij waarvan het thuis niet te lezen is, valt weg, met "Left an unreadable chat out of the v2 session list" in het logboek. De
cursor van de engine gaat ongewijzigd mee. Draait een sessie buiten haar thuis, dan krijgt haar rij `openworkHomeDirectory`.

**Vóór een beurt** (`prompt`, `command` en `generate`):

1. De server maakt de uitvoering klaar en vraagt `GET /api/mcp` (hoogstens 10 s).
2. De hook `sessionContext` levert de tekst van BonzaiWork. Mislukt de hook, dan komt dat in het logboek en gaat de beurt door.
3. Daarna schrijft de server tegelijk twee ingangen met `PUT /api/experimental/session/:sid/instructions/entries/<sleutel>`:
   `openwork.context` met de instructies van OpenWork en `downstream.context` met de tekst van de hook (alleen als de hook iets teruggeeft), elk hoogstens 15 s. Mislukt er een, dan
   antwoordt de server 502 `engine_instruction_sync_failed` en begint de beurt niet. De ingestelde instructies
   (`openwork.configured-instructions`) gaan mee als het lukt; een fout daarbij houdt niets tegen.

Een client die zelf iets op deze ingangen schrijft (alles behalve `GET` en `HEAD`), krijgt 403 `engine_instructions_managed`.

**Lopend en openstaand:** `GET /api/session/active` geeft alleen sessies met de workspace als thuis; een onleesbare sessie valt weg, zonder regel in
het logboek. `/api/form` en `/api/permission/request` filtert de server ook op thuis, door alle sessies per 200 te doorlopen; een sessie die
buiten haar thuis draait, vraagt hij apart.

**Events:** bij `session.created` van een sessie die de server zelf in een andere map plaatste (stap 3 bij het maken), blijft het vooraf vastgelegde
thuis staan, want de map in dat event is de plek waar de sessie draait en niet haar project. De server onthoudt daarvoor de laatste 1000
geplaatste id's in het geheugen (`rememberPlacedSession`); is er toch geen thuis vastgelegd, dan slaat hij het event over. Bij elke andere
`session.created` wordt het thuis dat van de ouder, anders de map uit het event. Bij `session.forked` zonder bekend thuis wordt het dat van de
bron. De map in het event wordt voor de app die van de workspace.

### 6.10 Beurten melden aan andere onderdelen

`onSessionActivity` in `server/downstream-hooks.ts`:

1. Eén eventstroom per lokale workspace. Elke stroom ziet elke beurt, dus telt een beurt alleen bij de workspace waarvan de map
   precies het thuis is.
2. Is het thuis niet te lezen, dan volgen twee nieuwe pogingen, na 250 ms en na 1 s.
3. De luisteraar krijgt `{ workspaceId, sessionId, state, outcome? }`: eerst `running`, dan `idle` met uitkomst.
4. `runningSessions(workspaceId)` vraagt `GET /api/session/active` en filtert zelf op thuis. Vragen die samenvallen, delen één
   verzoek. Is het niet bekend, dan is het antwoord `null`, niet "niets".
5. Blijft het thuis van een lopende sessie onleesbaar, dan telt zij 10 minuten als lopend in elk project.

`createBrainActivity` in `brains/src/brain-activity.ts` wacht 15 s na de laatste beurt in My agent of in de teamkennis van een project, vraagt dan of er echt niets loopt, en
meldt stilte. Loopt er nog iets, dan kijkt hij later opnieuw, zonder de engine vaak te vragen. Wat er bij stilte gebeurt, staat in
[my-agent-opslag](../my-agent-opslag/spec.md).

### 6.11 De start van de app

1. De app leest `/bonzaiwork/projects`. Geen server heeft die route, dus gebruikt zij `deviceMetaStore` en staat zoeken in berichten uit.
2. `engineReady` vraagt elke 1,5 s `GET /experimental/engine-v2-preview/status` (`running`, `enabled`, `lastError`) en stuurt hoogstens één keer
   `PUT /experimental/engine-v2-preview` met `{ enabled: true }` als v2 uit staat; zie [engine-en-toegang](../engine-en-toegang/spec.md). Een verzoek dat 503
   `engine_v2_preview_not_running` of `starting` krijgt, wacht daarop en gaat hoogstens twee keer opnieuw.
3. Draait de engine na 120 s niet, of meldt hij na 20 s een fout, dan is de stand `failed`. Elk verzoek dat op de engine wacht,
   mislukt dan direct, tot de gebruiker het opnieuw laat proberen.
4. Tabbladen komen uit `localStorage`. `useTabsHousekeeping` haalt tabbladen van verdwenen of gearchiveerde projecten weg en past namen aan.

## 7. Contracten

### 7.1 Wie mag wat

| Wat | Wie |
|---|---|
| Lezen en veranderen van sessies via `/workspace/:id/opencode2/*` | een client met een geldig token (`Authorization: Bearer`), en alleen sessies met die workspace als thuis |
| Groepen lezen | een client met een geldig token |
| Groepen veranderen | idem, met bereik `collaborator`, en alleen als de server niet alleen-lezen is (`ensureWritable`) |
| Beurten volgen (`onSessionActivity`, `runningSessions`) | alleen code in hetzelfde proces, via de hooks |

De app stuurt ook `X-OpenWork-Host-Token` mee als zij dat heeft; geen route van dit onderwerp vraagt erom.

### 7.2 Routes van de engine, via `/workspace/:id/opencode2`

| Methode en pad | Invoer | Uitvoer die de app gebruikt |
|---|---|---|
| `GET /api/session?limit=60&cursor=` | – | `data[]` met sessies, `cursor.next` |
| `GET /api/session/:sid` | – | één sessie |
| `POST /api/session` | `{ model: { providerID: "litellm", id, variant? }, title?, location: { directory } }` | de nieuwe sessie |
| `PATCH /api/session/:sid` | `{ title }` | de sessie; ontbreekt zij, dan leest de app haar opnieuw |
| `DELETE /api/session/:sid` | – | – |
| `GET /api/session/active` | – | per sessie een `type`; de app telt `running` |
| `GET /api/session/:sid/message?limit=200` | `cursor` voor de volgende pagina | berichten, hoogstens 20 pagina's |
| `POST /api/session/:sid/model` | model met `variant`, of `"default"` zonder effort | – |
| `POST /api/session/:sid/agent` | de agent | – |
| `POST /api/session/:sid/prompt` | `{ text, delivery: "steer", skills?: [{ id }] }` | – |
| `POST /api/session/:sid/command` | `{ name, text }` | – |
| `POST /api/session/:sid/permission` | `{ action: "skill", resources, save }` | het effect `allow`, `ask` of `deny`, vóór een bericht met skills en zonder commando |
| `GET /api/session/:sid/permission`, `GET /api/session/:sid/form` | – | open vragen van een lopende sessie; is er een, dan wacht zij |
| `GET /api/agent` | – | de agents van de engine (`useSessionAgent`) |
| `POST /api/session/:sid/interrupt` | `{}` | – |
| `POST /api/session/:sid/fork` | `{ before? }`: het bericht waar de kopie vóór stopt | de nieuwe sessie |
| `POST /api/session/:sid/revert/stage` | `{ messageID, files: true }` | – |
| `DELETE /api/session/:sid/revert` | – | – |
| `GET /api/event` | – | server-sent events, zie §6.8 |

Wat de app uit een sessie leest (`readSession` in `app/backend/live/engine.ts`): `id`, `title`, de tijden, `parentID`, `model` (`id`,
`variant`), `revert.messageID`, `location.directory` en `openworkHomeDirectory`. Een lege titel, of een titel die met
`New session - <vier cijfers>-` begint, telt als geen titel.

**Fouten**

| Status en code | Wanneer |
|---|---|
| 400 `invalid_body` | De body bij het maken is geen object |
| 403 `read_only` | De server laat schrijven niet toe |
| 403 `engine_instructions_managed` | Een client schrijft een instructie-ingang van de server (§6.9) |
| 404 `session_not_found` | De sessie hoort bij een ander project |
| `session_unavailable`, met de status van de engine | De server kon de sessie niet bij de engine lezen, ook als zij niet bestaat (dan 404) |
| 502 `opencode_unreachable` | De engine antwoordt niet |
| 502 `invalid_engine_response` | Het antwoord van de engine is geen bruikbare sessie of lijst |
| 502 `engine_instruction_sync_failed` | De instructies vóór een beurt konden niet weg |
| 503 `engine_v2_preview_not_running`, `starting` | De engine start nog; de app wacht en probeert opnieuw |
| `engine_failed` | Alleen in de app: de engine kwam niet op tijd op gang |
| `network` | Alleen in de app: geen antwoord |
| `invalid_response` | Alleen in de app: het antwoord is geen bruikbare sessie |
| `skill_permission` | Alleen in de app: de skill vraagt eerst toestemming; er is niets verstuurd |
| `skill_denied` | Alleen in de app: de skill mag niet in dit project; er is niets verstuurd |

De app zoekt bij elke code een zin in `copy.errors.server` (`app/backend/errors.ts`).

### 7.3 Groepen op de lokale server

`server/routes/session-groups.ts` (upstream). Elk antwoord is `{ state: { groups, assignments }, updatedAt }`.

| Methode en pad | Invoer | Bijzonder |
|---|---|---|
| `GET /workspace/:id/session-groups` | – | – |
| `POST /workspace/:id/session-groups` | `{ label, id? }` | de groep komt altijd achteraan. Een meegegeven id (tot 128 tekens) geldt als het vrij is; anders, of zonder id, maakt de server `grp_…` |
| `PATCH /workspace/:id/session-groups/:groupId` | `{ label }` | naam tot 120 tekens, de rest valt weg |
| `DELETE /workspace/:id/session-groups/:groupId` | `?destinationGroupId=` | zonder doel verliezen de sessies hun groep |
| `PATCH /workspace/:id/session-groups/assignments/:sessionId` | `{ groupId }`, `null` voor geen groep | een onbekende groep wist de toewijzing |
| `PATCH /workspace/:id/session-groups/reorder` | `{ groupIds }` | de app heeft er een methode voor, geen scherm |
| `PUT /workspace/:id/session-groups` | `{ state }` | niet gebruikt door de app |
| `GET /workspace/:id/session-groups/events` | `?since=` | niet gebruikt door de app |

Fout: 400 `invalid_payload`, bijvoorbeeld "label is required". Omdat de app de events van de groepen niet volgt, ziet een ander venster een
nieuwe groep pas na opnieuw lezen (afgeleid uit de code).

### 7.4 De backend-interface van de app (`app/backend/types.ts`)

**`Chat`**

| Veld | Type | Betekenis |
|---|---|---|
| `id`, `projectId` | string | – |
| `title` | string | leeg als er geen naam is |
| `untitled` | boolean | de engine gaf nog geen naam |
| `createdAt`, `updatedAt` | getal (ms) | – |
| `model` | `{ id, effort }` of `null` | het model van de sessie |
| `parentId` | string of `null` | gevuld bij een subtaak |
| `groupId` | string of `null` | – |
| `pinned`, `archived` | boolean | – |
| `note` | string of `null` | – |
| `status` | `idle`, `running`, `waiting`, `failed` | – |
| `revertMessageId` | string of `null` | verborgen vanaf dit bericht |
| `routineId` | string of `null` | de routine waarvan deze sessie de laatste run is, of was sinds de app startte (BG-06) |
| `preview` | string of `null` | laatste antwoord als één regel; live altijd `null` |

**`chats`**

| Methode | Geeft | Live |
|---|---|---|
| `list(projectId, cursor)` | `{ items, nextCursor }` | §6.5 |
| `create(projectId, { model, title? })` | `Chat` | §6.1 |
| `rename(projectId, chatId, title)` | `Chat` | engine |
| `remove(projectId, chatId)` | – | §6.6 |
| `setPinned`, `setArchived` (`…, boolean`) | – | apparaat |
| `pinned(projectId, except)` | `Chat[]` | §6.5 |
| `setNote(projectId, chatId, note)` | – | apparaat; `null` of leeg wist |
| `messages(projectId, chatId)` | `Message[]` | engine |
| `send(projectId, chatId, SendInput)` | – | §6.2 |
| `abort(projectId, chatId)` | – | engine; zet de status op rustig |
| `fork(projectId, chatId, beforeMessageId)` | `Chat` | §6.7 |
| `revert(…, messageId)`, `unrevert(…)` | – | engine |
| `search(projectId, query)` | `{ chatId, title, snippet }[]` | altijd leeg **[DEMO]** |
| `recent(limit)` | `Chat[]` | §6.5 |

`SendInput` is `{ text, model, agent, attachments, command, skills }`.

**`groups`**: `list(projectId)` geeft `{ groups, assignments }`; `create(projectId, label)` geeft de groep; `rename`, `remove`, `reorder` en
`assign(projectId, chatId, groupId of null)` geven niets.

**`ProjectEvent`** voor dit onderwerp: `chat.upserted`, `chat.deleted`, `chat.status`, `history.changed`, `groups.changed` en `connection`
(`open`, `reconnecting`). `groups.changed` stuurt alleen de demo; live leest de app de groepen zelf opnieuw. `permission.*` en `question.*` zetten de status, maar horen bij [chat](../chat/spec.md).

**`capabilities.contentSearch`** zegt of zoeken in berichten kan.

### 7.5 Voor andere onderdelen op de server (`server/downstream-hooks.ts`)

| Naam | Vorm | Gebruik |
|---|---|---|
| `onSessionActivity(listener)` | `{ workspaceId, sessionId, state: "running" of "idle", outcome? }` | elke beurt één keer |
| `followSessions(workspaceId)` | `true` zodra de eventstroom van die workspace open is, anders `false` | vóór een beurt aanroepen: de engine speelt gemiste events niet opnieuw af |
| `runningSessions(workspaceId)` | een lijst van id's, of `null` als het niet bekend is | wat loopt er nu |
| `workspaceForSession(sessionId)` | de workspace van het thuis | toeschrijven |
| `sessionInfo(sessionId)` | `{ id, title, parentId }` of `null` | naam en ouder opzoeken |
| `engineRequest(workspaceId, method, path, body?)` | `{ status, body }`, via de eigen proxy | een sessie beginnen op de achtergrond, bijvoorbeeld een routine |
| hook `sessionPlacement`, `sessionContext` | waar een sessie draait; tekst vóór een beurt | [project-chat-root](../project-chat-root/plan.md) |
| hook `engineHistoryDatabase` | pad van de database | §5.1 |

### 7.6 Routes die de app kent en geen server heeft

`GET /bonzaiwork/projects`, `GET` en `PATCH /bonzaiwork/projects/:id` (`serverMetaStore` in `app/backend/live/meta.ts`) en
`GET /bonzaiwork/projects/:id/chats/search?q=`. De app probeert alleen de eerste, bij de start. **[VOORSTEL]** in
[`ontbrekende-server-routes.md`](../../ontbrekende-server-routes.md).

## 8. Achtergrondwerk en tijden

### 8.1 In de app

| Wat | Waarde | Naam en bestand |
|---|---|---|
| Alle sessies verversen | elke 30 s en bij aandacht voor het venster; vers voor 10 s | `useAllSessions`, `app/backend/queries.ts` |
| Recente sessies (palet) | elke 30 s; vers voor 10 s; hoogstens 24 | `useRecentChats`, `RECENT_LIMIT`, idem |
| Aandachtslijst | elke 10 s; vers voor 5 s | `useAttention`, idem |
| Samenvatting per project | elke 20 s; vers voor 10 s; over 100 sessies | `app/features/projects/use-listed-projects.ts`; `summary` in `app/backend/live/index.ts` |
| Agent van de sessie | vers voor 5 minuten | `useSessionAgent`, `app/backend/queries.ts` |
| Sessies per pagina | 60 | `listSessions`, `app/backend/live/engine.ts` |
| Berichten | 200 per pagina, 20 pagina's | `messages`, idem |
| Zoeken naar een oude sessie | 20 pagina's | `MAX_SEARCH_PAGES`, `app/features/chat/chat-view.tsx` |
| Events opnieuw verbinden | 1, 2, 4, 8 en dan telkens 15 s; na een geslaagde verbinding begint het opnieuw | `followEvents`, `app/backend/live/engine.ts` |
| Geparkeerde projecten met live verbinding | 3 | `PARKED_MAX`, `app/features/project/runtime.tsx` |
| Voorlopig bericht herkennen | zelfde tekst binnen 15 s | `app/features/project/store.ts` |
| Gewoon verzoek | 30 s | `attemptRequest`, `app/backend/live/http.ts` |
| Bijlage uploaden | 120 s | `uploadToInbox`, `app/backend/live/index.ts` |
| Vraag bij de start welke routes er zijn | 5 s | `probe`, `app/backend/live/http.ts` |
| Wachten op de engine | elke 1,5 s; mislukt na 120 s, of na 20 s met een gemelde fout; per vraag 10 s | `waitForEngine`, `app/backend/live/index.ts` |
| Verzoek herhalen na dat wachten | 2 keer | `request`, `app/backend/live/http.ts` |
| Wachten zonder `whenStarting` | 0,5 s, verdubbelend tot 2 s, samen 45 s; de live-backend gebruikt dit niet | `STARTING_PATIENCE_MS`, idem |
| Zoeken in berichten, projectlijst | na 220 ms **[DEMO]** | `app/features/chat/chat-list.tsx` |
| Zoeken in berichten, palet | na 300 ms, vanaf 2 tekens **[DEMO]** | `CONTENT_SEARCH_DELAY`, `app/features/shell/command-palette.tsx` |
| Datums in de projectlijst bijwerken | elke 60 s | `useNow`, `app/features/chat/chat-list.tsx` |
| Relatieve tijd | onder 45 s "just now", onder 1 uur minuten, onder 6 uur of op dezelfde dag uren, onder 7 kalenderdagen dagen, daarna een datum | `relativeTime`, `app/lib/format.ts` |

### 8.2 Grenzen van de lijsten

| Wat | Waarde | Naam en bestand |
|---|---|---|
| Rijen per dagkop | 50 | `GROUP_LIMIT`, `app/features/sessions/sessions-page.tsx` |
| Recent op New session, snelkeuzes | 5 en 6 | `RECENT_ROWS`, `QUICK_PICKS`, `app/features/sessions/new-session-page.tsx` |
| Recent in de zijbalk | 8 | `MAX_RECENT_SESSIONS`, `app/features/shell/sidebar.tsx` |
| Zoekveld in de projectlijst | bij meer dan 8 sessies | `SEARCH_THRESHOLD`, `app/features/chat/chat-list.tsx` |
| Tabbladen | 20 | `MAX_TABS`, `app/features/shell/tabs-model.ts` |
| Regels per groep in het palet | wachtend, lopend en recent: 5 zonder zoektekst, 8 met; berichten: 0 en 8 | `LIMITS`, `app/features/shell/command-palette.tsx` |
| Sessies op My agent | 5 | `MAX_CHATS`, `app/features/brain/personal-page.tsx` |
| Open vraag van de nieuwste sessie | tot en met 120 tekens; een langere geeft geen link | `trailingQuestion`, `app/features/chat/project-home.tsx` |
| Voorbeeldtekst | 120 tekens **[DEMO]** | `PREVIEW_LIMIT`, `app/backend/preview.ts` |

### 8.3 Op de server

| Wat | Waarde | Naam en bestand |
|---|---|---|
| Thuis opzoeken voor een lijst | 8 sessies tegelijk | `SESSION_LIST_HOME_CONCURRENCY`, `server/server.ts` |
| Geschiedenissen lezen voor een thuis | 4 tegelijk, 200 regels per pagina | `HISTORY_SCAN_CONCURRENCY`, `server/opencode-v2-session-home.ts` |
| Ouders volgen | 256 | `resolve`, idem |
| Sessie lezen bij de engine | 10 s | `readNative`, `server/server.ts` |
| Instructies vóór een beurt | 15 s | idem |
| Zelf geplaatste sessies onthouden | 1000 | `placedSessions`, idem |
| Luisteraar opnieuw verbinden | na 2 s | `onSessionActivity`, `server/downstream-hooks.ts` |
| Lijst van workspaces bijwerken | elke 5 s | idem |
| Wachten tot een workspace gevolgd wordt | 3 s, daarna antwoord `false` | `followSessions`, idem |
| Verzoek van de luisteraar aan de engine | 10 s; `engineRequest` 60 s | idem |
| Onleesbaar thuis opnieuw proberen | na 250 ms en 1 s | `SESSION_HOME_RETRY_DELAYS_MS`, idem |
| Onleesbaar thuis telt als lopend | 10 minuten | `UNREADABLE_SESSION_BUSY_MS`, idem |
| Groepsnaam, groeps-id, sessie-id | 120, 128 en 256 tekens | `server/session-groups.ts`, `server/routes/session-groups.ts` |
| Events van groepen in het geheugen | 500 per workspace | `SessionGroupEventStore`, `server/session-groups.ts` |
| My agent of teamkennis stil | 15 s na de laatste beurt | `quietMs`, `brains/src/server-hooks.ts` |
| Aangekondigde beurt die nog moet beginnen | 10 s | `announcedGraceMs`, idem |
| Opnieuw kijken als er nog een sessie loopt | na 4 stille perioden, ongeveer 1 minuut | `BUSY_RECHECK_QUIET_PERIODS`, `brains/src/brain-activity.ts` |

## 9. De app

### 9.1 Schermen en onderdelen

| Onderdeel | Bestand | Toont en doet |
|---|---|---|
| New session, `#/nieuw` en `#/nieuw/<projectId>` | `app/features/sessions/new-session-page.tsx` | Composer van het gekozen project, projectpil, "Start in", "Recent sessions". Kan `FOCUS_COMPOSER_EVENT` ontvangen |
| Sessions, `#/sessies` | `app/features/sessions/sessions-page.tsx` | Zoekveld, "Show archived", dagkoppen, "Show `<N>` more" |
| Lijst van een project | `app/features/chat/chat-list.tsx` › `SessionList` | Zoekveld, groepspillen, rijen, "Archived (`<N>`)", "Load more" |
| Actiemenu | `app/features/chat/chat-actions.tsx` › `ChatActions` | In de rij en in de kop. De kop geeft `session` mee en krijgt daardoor "Session info" en, met teamkennis, "Visibility"; "Rename" maakt daar de titel zelf een veld in plaats van een venster te openen |
| Kop van een sessie | `app/features/chat/chat-view.tsx` › `SessionHeader`, `SessionTitle` | "`<project>` / `<naam>`", naamveld, "Archived" met "Unarchive", "Only you", menu, en, bij `documentPath` of `opened`, de knop voor het [documentpaneel](../documentpaneel/spec.md). Geen status |
| Session info | `app/features/chat/session-info.tsx` › `SessionInfo` | Feiten, groep, notitie, routine, ouder en subtaken. Een venstertje van 292 px (hoogstens de beschikbare breedte), onder het menu van de kop, rechts uitgelijnd |
| Sessies van My agent | `app/features/brain/personal-page.tsx` › `ChatsSection`, `NewChatButton` | De 5 nieuwste, met `ChatRow`. "New session" maakt nog niets: het opent de projectpagina van My agent met de cursor in de composer |
| Projectpagina | `app/features/chat/project-home.tsx` › `ProjectHome` | Composer, open beslissingen, link naar de open vraag |
| Voor jou | `app/features/home/home-composer.tsx` › `HomeComposer` | Composer met doorzoekbare projectpil |
| Zijbalk | `app/features/shell/sidebar.tsx` | "Pinned", "Recent sessions"; volgorde uit `RISE` |
| Palet | `app/features/shell/command-palette.tsx` | Groepen `waiting`, `busy`, `recent`, `content`; de regel "Start a session in …" |
| Statusteken | `app/components/session-status.tsx` › `sessionGlyph`, `SessionStatusIcon` | Het teken in de zijbalk, de tabbladen, New session en Sessions; volgorde fout, wacht, loopt, klaar, rustig |
| Status met woord | `app/components/ui/chip.tsx` › `StatusChip` | In de projectlijst, op de projectpagina en My agent, in Session info en het palet |

### 9.2 Toestanden per scherm

| Scherm | Laden | Leeg | Fout | Op slot |
|---|---|---|---|---|
| New session | twee skeletten | "No projects yet" met "New project"; onder Recent "No sessions yet. Your first question above starts one." | "Could not load sessions" onder Recent; "Not all sessions loaded" als een deel mist | geen key: `KeyBlocked` met "Connect Bonzai Key" |
| Sessions | zes rijen | "No sessions yet"; geen treffer: `No session found for "<zoektekst>"` | "Could not load sessions" met "Retry"; deels: een regel met "Retry" | – |
| Lijst van een project | drie rijen | FR-048 | "Could not load sessions." met "Retry", alleen als er geen rijen zijn | – |
| Een sessie | `SessionSkeleton` | – | `session-load-failed` met "Retry"; `session-missing` met "Go to project" en "Close tab" | – |
| Palet | "Starting session" tijdens het maken | de regel om te beginnen | mislukte projecten vallen stil weg | "No Bonzai Key" |
| Zijbalk | drie grijze rijen | "Your sessions appear here" | "Could not load sessions", "Not all sessions loaded" | – |
| My agent, lijst van sessies | twee grijze regels | één regel tekst (`copy.brain.personal.chatsNone`) | – | – |

### 9.3 Poorten

| Capability | Effect hier |
|---|---|
| `contentSearch` | Zoeken in berichten, in de projectlijst en het palet. Live altijd uit **[DEMO]** |
| `teamKnowledge` | "Visibility", `/share`, en een open deelkaart die als wachtend telt **[VLAG UIT]** |
| `brains` | Alleen dan `brains.prepare` vóór het versturen |

### 9.4 Gegevens

| Query-sleutel | Inhoud | Bijgewerkt door |
|---|---|---|
| `["sessions"]` (`keys.allSessions`) | de voorvoegsleutel van alle projecten | hernoemen, vastmaken, archiveren, kopie, verwijderen |
| `["sessions", projectId]` (`keys.sessions`) | eerste pagina plus oudere vastgemaakte | polling, `useMirrorSession`, `dropSession` |
| `["recent-chats"]` | `chats.recent(24)` | polling, `dropSession`, en zie onder |
| `["attention"]` | de aandachtslijst | polling, en zie onder |
| `["summary", projectId]` | aantallen per project | polling, en zie onder |
| `["composer", projectId, "agents"]` | de agents van de engine | – |

`SESSION_LIST_KEYS` in `app/features/chat/session-cache.ts` noemt de vier lijsten die verversen na hernoemen, vastmaken, archiveren, kopiëren
en verwijderen. De laatste drie uit de tabel verversen ook na versturen vanaf het sessiescherm, stoppen en het beantwoorden van een vraag of toestemming
(`ATTENTION_KEYS`). Een groep kiezen, een notitie en terugdraaien verversen geen van deze lijsten. `CHAT_FIELDS` in hetzelfde
bestand dwingt bij het compileren af dat een nieuw veld van `Chat` ook wordt vergeleken.

De store per project (`createProjectRuntime`) houdt `chats`, `chatsState` (`loading`, `ready`, `error`), `nextCursor`, `loadingMore`,
`groups`, `assignments`, `messages`, `permissions`, `questions` en `connection` vast. `useAllSessions` laat My agent, gearchiveerde
projecten en subtaken weg; `sessionsWithPinned` vraagt alleen naar oudere vastgemaakte sessies als er een volgende pagina is.

### 9.5 Wat de demo naspeelt

`app/backend/demo/index.ts` houdt sessies in `localStorage` en antwoordt via dezelfde interface. Verschillen met live:

- `list` geeft alles in één pagina; "Load more" en de melding over oudere sessies komen dus niet voor.
- `search` zoekt in namen en tekst, met 40 tekens vóór en 60 na de treffer; `preview` is gevuld.
- `remove` haalt de subtaken mee en stopt een lopende beurt.
- `fork` heet "Kopie van `<titel>`" en houdt de groep. Live krijgt een kopie geen groep.
- Een gedeeld project toont met teamkennis aan "With your team" in de rij van elke sessie (`visibilityLabel` in `app/features/project/frame.tsx`). Live is de
  zichtbaarheid altijd "Only you" (K16).
- Speld, archief en notitie staan in dezelfde demogegevens en niet in `bonzaiwork.meta.v1`.

`app/backend/demo/seeded-chats.ts` geeft tests vaste sessies.

### 9.6 Gaten in de app

- De lijst van een project kan te vroeg stoppen (BG-01); een oude sessie wordt gezocht door te bladeren (BG-12).
- Een mislukte wijziging vanuit het menu blijft in beeld (BG-09).
- Een lege groep is niet te beheren (RG-06); de volgorde van groepen ook niet (FR-097).
- De status van een sessie die niet open is, loopt tot 30 s achter (BG-17), en een leesfout wist "Failed" (BG-18).
- Bijlagen van een mislukt eerste bericht komen niet terug in de composer (BG-20).
- `useChatStatus` in `app/features/brain/share-model.ts` heeft geen aanroeper; zijbalk en tabbladen gebruiken `chatStatusWithShare`.
- "Done" hangt aan de zijbalk (BG-05). De pagina Sessions geeft `sessionGlyph` altijd `false` mee (FR-138).

## 10. Schakelaars en koppelpunten

| Naam | Soort | Stand | Effect hier |
|---|---|---|---|
| `bonzaiworkTeamKnowledge` | releaseschakelaar | uit | "Visibility", `/share`, deelkaart in de status. Zie [releaseschakelaars](../releaseschakelaars/spec.md) |
| `bonzaiworkRootChats` | releaseschakelaar | uit | Nieuwe sessies van projecten direct onder `10 Projects` draaien in de map van My agent; doet niets op Windows en niet zolang `bonzaiworkTeamKnowledge` aan staat |
| `BONZAIWORK_STATE_DIR` | omgevingsvariabele | de desktop-app zet haar | Plaats van de eigen database |
| `OPENCODE_DB` | omgevingsvariabele | leeg | Gaat voor de database van BonzaiWork, maar niet voor een v2-database van de server waar al sessies in staan (§5.1) |
| `OPENWORK_SERVER_HOOKS` | omgevingsvariabele | de bundel van BonzaiWork | Laadt de hooks |
| `BONZAIWORK_TEST_QUIET_MS` | omgevingsvariabele, voor tests | leeg | Kortere stilte voor My agent en teamkennis |

Gebruikte hooks: `engineHistoryDatabase`, `sessionPlacement`, `sessionContext`, `assertEngineWorkspace`, en de host-methodes van §7.5.
Er is geen schakelaar om de sessieschermen zelf uit te zetten (V3-1).

## 11. Ontwerpkeuzes en wat niet gekozen is

| Keuze | Waarom | Wat afviel en waarom | Bron |
|---|---|---|---|
| Een sessie is alleen voor de gebruiker; "Only you" is een status | Alleen een bewuste deelactie deelt iets | "Everyone in project", zichtbaarheid per sessie | [V3-7](../../kennisbank/knowledge/besluiten/functies/sessies-prive.md) |
| My agent niet in Recent en Sessions (voorlopig) | Daar draaien ook automatische runs | Wel tonen zonder de runs; de eigenaar komt erop terug **[OPEN]** | [sessies van My agent](../../kennisbank/knowledge/besluiten/functies/sessies-van-mijn-agent.md) |
| Geen "Move to project" | Alleen in de app verplaatsen laat de AI in de oude map en met de oude key werken | Verplaatsen alleen in de app | [V3-9](../../kennisbank/knowledge/besluiten/functies/sessie-acties-op-de-engine.md) |
| Eén agent in elke sessie | Het project bepaalt context en key | Een keuze van agent | [V3-5](../../kennisbank/knowledge/besluiten/functies/een-agent.md) |
| Een tabblad sluiten archiveert niet | Twee verschillende bedoelingen | Archiveren bij het sluiten | [V2-4](../../kennisbank/knowledge/besluiten/functies/tabbladen-zijn-sessies.md) |
| Sessions toont het nieuwste per project | Live is er geen route voor alle sessies over projecten heen; de app leest van elk project de eerste pagina (`ontbrekende-server-routes.md`) | Een projectlijst met chats in de zijbalk | [V2-3](../../kennisbank/knowledge/besluiten/functies/zijbalk-voor-jou.md) |
| Eigen database voor de engine | Geen sessies van een andere OpenCode-installatie tonen of omzetten | `OPENCODE_DB` voor het hele proces: v1 kan dat bestand niet openen | [eigen v2-geschiedenis](../../kennisbank/knowledge/besluiten/platform/eigen-v2-geschiedenis.md) |
| Live biedt geen zoeken in berichten | De app doet niet alsof | Een zoekveld dat niets vindt | [live doet niet alsof](../../kennisbank/knowledge/besluiten/platform/live-doet-niet-alsof.md) |
| Een fout staat op de plek waar hij hoort; de rest van de lijst blijft | Eén project mag de pagina niet legen | Reden voor andere vormen niet vastgelegd | [fouten op hun plek](../../kennisbank/knowledge/besluiten/functies/fouten-op-hun-plek.md) |
| De app zegt "session" | De app is in het Engels | "gesprek" als woord in de app | [V3-2](../../kennisbank/knowledge/besluiten/functies/app-in-het-engels.md) |
| De sessie opent vóór het bericht aankomt | Een pagina opent nooit leeg (P11) | Alternatief niet vastgelegd | opmerking in `first-message.ts` |
| Eén actiemenu op twee plekken | Eén actie heeft één plek (S6) | Alternatief niet vastgelegd | opmerking in `chat-actions.tsx` |
| Geen voorbeeldtekst in live-lijsten | De sessielijst draagt geen tekst; ophalen kost een verzoek per sessie | Elke geschiedenis lezen | opmerking bij `preview` in `types.ts` |
| `chats.recent` vraagt de engine wat loopt | Een eventstroom kan stilstaan als het venster verborgen is | Vertrouwen op de events | opmerking in `live/index.ts` |
| Het thuis staat los van de map waarin een sessie draait | Een sessie kan van map wisselen | De huidige map als project | `opencode-v2-session-home.ts` |
| Bij plaatsing kiest de server het id en legt hij het thuis eerst vast | Het event van de engine noemt de map waarin de sessie draait; noch de engine noch de client bepaalt van wie een sessie is | Vastleggen na het antwoord | opmerking in `server/server.ts`; `opencode-v2-session-placement.test.ts` |
| Speld, archief en notitie op het apparaat | Er is geen serverroute; de code gaat ervan uit dat de engine niet kan archiveren (K3) | Een route op de server is voorgesteld, niet gebouwd | `ontbrekende-server-routes.md` |
| Een onleesbaar thuis telt 10 minuten als lopend | Liever te lang wachten dan te vroeg vastleggen | Meteen als stil tellen | opmerking in `downstream-hooks.ts` |

## 12. Verschillen tussen documentatie en code

| Nr. | Document | Code |
|---|---|---|
| **V1** | V3-9 noemt "Move to project" | Niet gebouwd; het besluit zegt dat zelf bij de gevolgen (K1) |
| **V2** | `ui-v3.md` zegt dat de engine niet kan verplaatsen | De meting M14 in het [plan van project-chat-root](../project-chat-root/plan.md) zegt dat `POST /api/session/:id/move` bestaat (K2) |
| **V3** | `frontend-contract.md` en een opmerking bij `setArchived` zeggen dat de engine niet kan archiveren | De adapter van OpenWork (`apps/app/src/app/lib/opencode-v2-adapter.ts` › `engineCanArchive`) zegt van wel, vanaf 2.1; `2.2.6` is vastgezet (K3) **[NIET GEMETEN]** |
| **V4** | `frontend-contract.md` noemt vastmaken, archief en notities nog te bouwen | Gebouwd, op het apparaat (K4) |
| **V5** | Het besluit over My agent noemt het palet niet | `chats.recent` neemt My agent mee (K5) |
| **V6** | `ui-v2.md`, `release-notes.md` en `ontbrekende-server-routes.md` hebben Nederlandse namen en een ouder sessiemenu | Engelse teksten, menu van §9.1 (K6) |
| **V7** | `ui-v3.md` toont "Visibility" altijd | Alleen met teamkennis aan (K7) |
| **V8** | Opmerkingen in `copy/shell.ts` noemen `#/sessions` en `#/new` | `#/sessies` en `#/nieuw` (K10) |
| **V9** | De opmerking bij `chats.recent` in `types.ts` zegt dat er geen loopstand gelezen wordt | De live-backend leest die wel, per project |
| **V10** | De app zegt "moved to another project" bij een verdwenen sessie | Verplaatsen bestaat niet (K9) |
| **V11** | V2-6 wil een functie zonder route zichtbaar op slot | Zoeken in berichten ontbreekt live gewoon (K15) |
| **V12** | V3-7: een sessie is alleen van de gebruiker | De rij in de projectlijst toont de zichtbaarheid van het project; alleen in de demo kan dat "With your team" zijn (K16) |

## 13. Tests en metingen

De tests zijn voor deze specificatie **niet opnieuw gedraaid**. De app is niet gestart en er is niets gemeten tegen de echte engine.

**De app** (in `apps/bonzaiwork`; alles met `pnpm test`, één bestand met `pnpm exec vitest run <pad vanaf src/>`):

| Bestand onder `app/` | Bewijst |
|---|---|
| `features/sessions/sessions-model.test.ts` | Kalenderdagen, archief verborgen of op verzoek, elk woord zonder accenten, startproject, tijden, naam van een sessie zonder titel |
| `features/chat/first-message.test.ts` | Maken, project onthouden, openen; concept alleen gewist bij een composer; mislukt maken geeft `false` en opent niets |
| `features/chat/session-cache.test.ts` | Nieuwe sessie vooraan, bekende bijgewerkt, zelfde lijst als er niets verandert, verwijderde meteen weg, welke lijsten verversen |
| `backend/queries.test.ts` | Oudere vastgemaakte sessies komen erbij, op datum |
| `features/shell/tab-sync.test.tsx` | Een verouderde lijst laat geen tabblad vallen, een volledige wel; een gesloten tabblad blijft dicht |
| `features/shell/tabs-model.test.ts` | Maximum, buren, verplaatsen, kapotte opslag |
| `features/chat/session-model.test.ts` | De modelkeuze per sessie lezen, ook de oude vorm en kapotte waarden |
| `features/brain/share-model.test.ts` | Een open deelkaart maakt een rustige sessie wachtend (`chatStatusWithShare`) |
| `features/chat/project-home.test.tsx` | Knoppen onder de composer en de projectwisselaar |
| `features/chat/chat-view.test.tsx` | Deelkaart, scrollen, focus en beslissingen; niets over kop, hernoemen, archief of een verdwenen sessie |
| `lib/router.test.ts` | Adressen heen en terug, ook `#/sessies` en `#/nieuw` |
| `backend/live/engine.test.ts` | Events naar berichten en status, andere mappen genegeerd, `runsIn`, effort lezen en sturen |
| `backend/live/index.test.ts` | Delen geweigerd zonder teamkennis; `team_context_blocked` houdt het bericht tegen vóór de engine. Niets over lijst, speld, archief, recent of groepen |
| `backend/live/meta.test.ts` | Oude en kapotte waarden lezen |
| `backend/live/http.test.ts` | Zinnen per code; wachten terwijl de engine start; kale 404 |
| `backend/demo/index.test.ts` | Recent over projecten heen, met voorbeeldtekst; een mislukte sessie telt in de samenvatting |
| `backend/preview.test.ts` | Voorbeeldtekst en knippen |

**De server** (in `apps/server`, met `bun test --conditions=development test/<bestand>`):

| Bestand onder `server-test/` | Bewijst |
|---|---|
| `opencode-v2-session-list.test.ts` | Een onleesbare sessie valt weg zonder de lijst te legen; honderden sessies over meer pagina's; hoogstens enkele geschiedenissen tegelijk |
| `opencode-v2-session-placement.test.ts` | De server kiest id en map en legt het thuis vooraf vast; subtaak bij de ouder; kopie bij de bron; events vóór en na het antwoord; een ander project bereikt de sessie niet |
| `downstream-hooks.test.ts` | Elke beurt één keer bij het juiste thuis, ook met geneste mappen; onleesbaar thuis; 10 minuten; één verzoek voor meer workspaces; de eigen database |
| `openwork-session-groups.test.ts` | Groepen maken, lezen en veranderen; de brug van upstream (alleen de namen van de tests gelezen) |

In de CI van BonzaiWork draaien van deze vier alleen `downstream-hooks` en `opencode-v2-session-placement`. De andere twee staan in
`.github/workflows/ci-tests.yml`, van upstream.

**De pakketten** (in de map van het pakket, met `bun test`):

| Bestand | Bewijst |
|---|---|
| `brains/test/brain-activity.test.ts` | Welk brein een map bevat, ook op Windows en via een koppeling; een spooksessie; een lange beurt; tien werkmappen kosten één verzoek |
| `hooks/test/server-hooks.test.ts` | De eigen database, nooit de gedeelde van OpenCode; de map bestaat vóór de engine start |

**Niet getoetst**

- De pagina's Sessions en New session als scherm, de sessies in zijbalk en palet, de projectlijst, het actiemenu, "Session info" en "Done".
- De grens van 8 sessies tegelijk (NFR-07) en de tijden van 2 s en 5 s (NFR-08): alleen in de code.
- Een mislukt eerste bericht en "Resend"; een mislukte wijziging in het menu.
- Het bladeren in de lijst van een project met veel sessies in andere projecten (BG-01) **[NIET GEMETEN]**. Wel gemeten: de engine zelf
  scheidt haar lijst niet per map (`m2.sessions.up` en `m2.sessions.down` in `scripts/bonzaiwork/spikes/brains/context-layer-probe.mjs`).
- De rechten `0700` van de databasemap: geen test gevonden die ze controleert.
- Wat de engine doet als een lopende sessie of een sessie met subtaken verwijderd wordt.

## 14. Code-kaart en herleidbaarheid

### 14.1 Waar wat staat

| Bestand | Wat |
|---|---|
| `app/features/sessions/sessions-page.tsx` | De pagina Sessions |
| `app/features/sessions/new-session-page.tsx` | De pagina New session |
| `app/features/sessions/sessions-model.ts`, `sessions-model.test.ts` | Groeperen, zoeken, startproject, naam, tijd |
| `app/features/chat/first-message.ts`, `first-message.test.ts` | Een sessie beginnen, eerste bericht, concept |
| `app/features/chat/chat-list.tsx` | De lijst van een project en haar groepen |
| `app/features/chat/chat-actions.tsx` | Het actiemenu |
| `app/features/chat/session-info.tsx` | Session info |
| `app/features/chat/session-cache.ts`, `session-cache.test.ts` | Lijsten over projecten heen bijwerken |
| `app/features/chat/share-command.ts` | Alleen: `useShareCommand` (`open`, `locked`, `hidden`) voor "Share with team…" in het sessiemenu, het menu met `/` en de knoppen onder het invoerveld; zie [teamkennis](../teamkennis/plan.md) §9.2. `/share` herkennen zit in `app/backend/knowledge.ts` |
| `app/features/chat/session-model.ts`, `session-model.test.ts` | Alleen: modelkeuze per sessie op het apparaat; de rest hoort bij [chat](../chat/spec.md) |
| `app/features/chat/chat-view.tsx`, `chat-view.test.tsx` | Kop, naamveld, zoeken naar een sessie, kopie; de rest hoort bij [chat](../chat/spec.md) |
| `app/features/chat/project-home.tsx`, `project-home.test.tsx` | Beginnen vanuit een project, link naar de open vraag |
| `app/features/chat/blocked.tsx` | Geen Bonzai Key |
| `app/features/home/home-composer.tsx` | Beginnen op Voor jou |
| `app/features/today/today-sections.tsx` | Beginnen uit een taak of opruiming |
| `app/features/recordings/recording-detail-page.tsx` | Beginnen over een opname |
| `app/features/brain/start-chat.ts` | Beginnen met een vaste opdracht |
| `app/features/tasks/team-tick-state.tsx`, `share-todo-dialog.tsx` | Alleen: "Ask your agent"; zie [taken](../taken/spec.md) |
| `app/features/brain/personal-page.tsx` | Alleen: de 5 nieuwste sessies van My agent |
| `app/features/brain/share-model.ts`, `share-model.test.ts` | Alleen: `chatStatusWithShare`, `chatsWithOpenShare` |
| `app/features/project/store.ts`, `runtime.tsx` | Store en eventstroom per project |
| `app/features/project/frame.tsx`, `project-model.ts` | Alleen: `visibilityLabel` en `shortDate` in de rij van een sessie |
| `app/features/projects/use-listed-projects.ts` | Projecten in lijsten, met samenvatting |
| `app/features/shell/app-shell.tsx` | Alleen: het project in het adres onthouden |
| `app/features/shell/unread.ts` | "Done" |
| `app/features/shell/session-tabs.ts`, `tab-sync.tsx`, `tab-sync.test.tsx` | Tabblad en sessie gelijk houden |
| `app/features/shell/tabs-store.ts`, `tabs-model.ts`, `tabs-model.test.ts`, `tab-bar.tsx` | Tabbladen; zie [app-shell](../app-shell/spec.md) |
| `app/features/shell/sidebar.tsx`, `command-palette.tsx`, `ui-store.ts` | Zijbalk, palet, `setNewChat`, laatst gebruikte project |
| `app/components/session-status.tsx` | De statustekens |
| `app/components/ui/chip.tsx` | Alleen: `StatusChip`, status met een woord |
| `app/components/prompt-dialog.tsx` | Venster voor één naam |
| `app/lib/router.ts`, `router.test.ts` | Adressen |
| `app/lib/storage.ts` | `localStorage` zonder fouten |
| `app/lib/format.ts` | Alleen: tijden en zoeken zonder accenten (`relativeTime`, `formatTime`, `fold`) |
| `app/lib/shortcuts.ts` | Alleen: `FOCUS_COMPOSER_EVENT` |
| `app/backend/types.ts` | Het contract |
| `app/backend/queries.ts`, `queries.test.ts` | Queries, sleutels, vastgemaakte erbij |
| `app/backend/errors.ts` | Zinnen per foutcode |
| `app/backend/models.ts` | Alleen: het startmodel; zie [modellen](../modellen/spec.md) |
| `app/backend/knowledge.ts` | Alleen: `isShareInput`, `isShareText` |
| `app/backend/live/index.ts`, `index.test.ts` | De live-backend |
| `app/backend/live/engine.ts`, `engine.test.ts` | Routes en events van de engine |
| `app/backend/live/prompt.ts`, `read.ts` | Tekst en bijlagen omzetten naar een bericht en terug; antwoorden veilig lezen |
| `app/backend/live/meta.ts`, `meta.test.ts` | Speld, archief en notitie |
| `app/backend/live/http.ts`, `http.test.ts` | Verzoeken, wachten op de engine |
| `app/backend/demo/index.ts`, `seeded-chats.ts`, `index.test.ts` | De demo |
| `app/backend/preview.ts`, `preview.test.ts` | Voorbeeldtekst, alleen demo |
| `app/copy.ts`, `copy/session.ts`, `copy/shell.ts`, `copy/project.ts` | Teksten |
| `server/server.ts` | De proxy voor sessies en events |
| `server/opencode-v2-session-home.ts` | Het thuis van een sessie |
| `server/opencode-history.ts` | De keuze van de database (`resolveOpencodeHistoryDatabase`) |
| `server/session-groups.ts`, `server/routes/session-groups.ts` | Groepen (upstream) |
| `server/runtime-db.ts`, `server/workspace-kv-store.ts` | De SQLite-database van de server en een tabel met één rij per workspace (upstream) |
| `server/downstream-hooks.ts` | Beurten melden, plaatsing, eigen database |
| `server-test/opencode-v2-session-list.test.ts`, `opencode-v2-session-placement.test.ts`, `downstream-hooks.test.ts`, `openwork-session-groups.test.ts` | Servertests |
| `hooks/src/engine-history.ts`, `hooks/test/server-hooks.test.ts` | De eigen database |
| `brains/src/brain-activity.ts`, `brains/test/brain-activity.test.ts` | Stilte van My agent en teamkennis |
| `brains/src/server-hooks.ts` | Alleen: de wachttijden van de stilte |

Dit onderwerp heeft geen scripts en geen sjablonen.

### 14.2 Van eis naar code en test

"–" betekent: geen test gevonden.

| Eisen in spec.md | Code | Tests |
|---|---|---|
| FR-001 tot en met FR-007 | `first-message.ts` › `startSession`; `new-session-page.tsx`; `live/engine.ts` › `createSession`; `ui-store.ts` › `rememberProject`; `app-shell.tsx` | `first-message.test.ts` |
| FR-008, FR-009 | `first-message.ts` › `sendFirstMessage`; `store.ts` › `removeLocalMessage` | – |
| FR-010 | `first-message.ts` › `startSession`; `live/index.ts` › `send` | `live/index.test.ts` (het versturen) |
| FR-011 | `blocked.tsx` › `KeyLink`, `KeyBlocked`, `chatBlocked` | – |
| FR-012 | `queries.ts` › `useSessionAgent`; `chat-view.tsx`; de startplekken van §6.1 | – |
| FR-013 | `live/http.ts` › `request`; `live/index.ts` › `engineReady`, `waitForEngine` | `live/http.test.ts` (alleen de weg zonder `whenStarting`) |
| FR-014 tot en met FR-016 | `today-sections.tsx` › `useStartChat`; `recording-detail-page.tsx` › `startSession`; `brain/start-chat.ts`; `tasks/team-tick-state.tsx` › `AskAgent`; `tasks/share-todo-dialog.tsx`; `command-palette.tsx` › `startChat` | – |
| FR-020 | `sessions-model.ts` › `startProject` | `sessions-model.test.ts` |
| FR-021 | `use-listed-projects.ts` › `useSidebarProjects` | – |
| FR-022 tot en met FR-028 | `new-session-page.tsx`; `ui-store.ts` › `setNewChat` | – |
| FR-029 | `new-session-page.tsx` › `RecentRow`; `session-status.tsx` › `sessionGlyph`, `sessionGlyphWord`; `sessions-model.ts` › `sessionTitle`, `sessionWhen` | `sessions-model.test.ts` (naam en tijd) |
| FR-030 | `home-composer.tsx` › `HomeComposer`, `ProjectPill` | – |
| FR-031, FR-032 | `project-home.tsx` › `ProjectHome`, `useOpenQuestion`, `trailingQuestion`, `ContinueLink`; `blocked.tsx` › `chatBlocked`; `knowledge.ts` › `isShareText` | – |
| FR-033 | `first-message.ts` › `useStartModel` | – |
| FR-040 tot en met FR-049 | `chat-list.tsx` › `SessionList`, `SessionRow`; `project/frame.tsx` › `visibilityLabel`; `store.ts` › `reload`, `loadMore`; `live/index.ts` › `list` | – |
| FR-050 | `queries.ts` › `useAllSessions`, `sessionsWithPinned` | `queries.test.ts` (vastgemaakte erbij) |
| FR-051, FR-054 tot en met FR-056 | `sessions-model.ts` › `dayBucket`, `sessionWhen`, `groupSessions`; `lib/format.ts` › `relativeTime` | `sessions-model.test.ts` |
| FR-052, FR-053, FR-057 tot en met FR-059 | `sessions-page.tsx` | – |
| FR-060 tot en met FR-062 | `sidebar.tsx` › `Sidebar`, `RISE` | – |
| FR-063 tot en met FR-067 | `command-palette.tsx`; `live/index.ts` › `recent` | `demo/index.test.ts` (`recent` in de demo) |
| FR-070 tot en met FR-082 | `chat-actions.tsx` › `ChatActions`; `chat-view.tsx` › `SessionTitle`, `setArchived`; `live/index.ts` › `rename`, `remove`, `setPinned`, `setArchived` | `session-cache.test.ts`, `tabs-model.test.ts` (lijsten en buren na verwijderen) |
| FR-083 | `chat-actions.tsx` › `ChatActions`; `session-info.tsx` › `SessionInfo` | – |
| FR-090 tot en met FR-097 | `chat-list.tsx` › `GroupMenu`; `chat-actions.tsx`; `live/index.ts` › `groups`; `server/routes/session-groups.ts` | `openwork-session-groups.test.ts` |
| FR-100 tot en met FR-106 | `session-info.tsx` › `SessionInfo`, `RoutineFacts`, `RelatedFacts` | – |
| FR-110 tot en met FR-112 | `chat-view.tsx` › `fork`, `rerunTurn`; `live/engine.ts` › `fork` | – |
| FR-113 | `server/server.ts` › `proxyOpencodeV2Request` | `opencode-v2-session-placement.test.ts` |
| FR-114 | `chat-view.tsx` › `revert`, `unrevert`, `undoFrom` (alleen de wijzigingskaart vraagt eerst); `live/engine.ts` › `revert` | – |
| FR-120 tot en met FR-122 | `chat-view.tsx` › `SessionHeader`, `ProjectCrumb`; `sessions-model.ts` › `sessionTitle` | `sessions-model.test.ts` (de naam) |
| FR-123 tot en met FR-125 | `chat-view.tsx` › `SessionView`, `MAX_SEARCH_PAGES` | – |
| FR-126 | `live/engine.ts` › `followEvents` | – |
| FR-127, FR-128 | `tab-sync.tsx` › `ActiveSessionTab`; `tabs-store.ts` › `wasClosed`, `clearClosed` | `tab-sync.test.tsx` |
| FR-130, FR-131 | `session-status.tsx` › `sessionGlyph`, `SessionStatusIcon`; `chip.tsx` › `StatusChip`; `chat-list.tsx`; `sidebar.tsx`; `tab-bar.tsx`; `sessions-page.tsx`; `new-session-page.tsx` › `RecentRow` | – |
| FR-132, FR-134 | `live/engine.ts` › `createTranslator`; `live/index.ts` › `runStates`, `abort` | `live/engine.test.ts` |
| FR-133 | `unread.ts` › `useTrackUnread` | – |
| FR-135, FR-136 | `live/index.ts` › `failedChatStore`, `syncStates` | – |
| FR-137 | `share-model.ts` › `chatStatusWithShare` | `share-model.test.ts` |
| FR-138 | `sessions-page.tsx` | – |
| FR-140 | `queries.ts` › `useAllSessions` | – |
| FR-141, FR-142 | `session-cache.ts` › `withSession`, `useMirrorSession`, `useRefreshSessions` | `session-cache.test.ts` |
| FR-143, FR-144 | `store.ts` › `apply`, `reload`; `live/index.ts` › `subscribe` | `live/engine.test.ts` (de vertaling) |
| FR-145 | `runtime.tsx` › `PARKED_MAX` | – |
| FR-146 | `session-cache.ts` › `useMirrorSession`; `queries.ts` › `useAllSessions` | – |
| FR-150 tot en met FR-152 | `chat-view.tsx`; `chat-actions.tsx` › `VisibilityMenu` | – |
| FR-153 tot en met FR-155 | `queries.ts` › `useAllSessions`; `personal-page.tsx` › `ChatsSection`; `live/index.ts` › `recent`; `tab-sync.tsx` › `useTabsHousekeeping` | `demo/index.test.ts` (alleen `recent`) |
| FR-160 tot en met FR-164 | `opencode-v2-session-home.ts` › `createV2SessionHomes`; `server/server.ts` › `proxyOpencodeV2Request` | `opencode-v2-session-placement.test.ts`, `opencode-v2-session-list.test.ts` |
| FR-165, FR-166 | `downstream-hooks.ts` › `onSessionActivity`, `runningSessions` | `downstream-hooks.test.ts` |
| FR-167 | `brain-activity.ts` › `createBrainActivity` | `brain-activity.test.ts` |
| FR-168 | `server/server.ts`, hook `sessionPlacement`; `brains/src/server-hooks.ts`; `brains/src/project-root.ts` › `rootPlacement` | `opencode-v2-session-placement.test.ts`, `brains/test/project-root.test.ts` |
| FR-170, FR-171 | `engine-history.ts` › `engineHistoryDatabase`, `prepareEngineHistoryDatabase`; `opencode-history.ts` › `resolveOpencodeHistoryDatabase` | `server-hooks.test.ts`, `downstream-hooks.test.ts` |
| FR-172, FR-173 | §5; `live/meta.ts` › `deviceMetaStore`; `failedChatStore`; `session-groups.ts` | `live/meta.test.ts` (alleen lezen) |
| FR-174 | `live/index.ts` › `pinned` | – |

## 15. Herbouwen: volgorde, afhankelijkheden en valkuilen

### 15.1 Wat er eerst moet zijn

1. De engine, de proxy en het token: [engine-en-toegang](../engine-en-toegang/spec.md), en het aanhaakpunt:
   [upstream-fork](../upstream-fork/spec.md).
2. Een project met map: [projecten](../projecten/spec.md).
3. Een key en een startmodel: [litellm-en-keys](../litellm-en-keys/spec.md), [modellen](../modellen/spec.md).
4. Het contract en de demo: [frontend-contract-en-demo](../frontend-contract-en-demo/spec.md).
5. De shell met router en tabbladen: [app-shell](../app-shell/spec.md).

De composer en de berichten ([chat](../chat/spec.md)) groeien samen met dit onderwerp op.

### 15.2 Volgorde

1. De eigen database, vóór de eerste sessie bestaat.
2. Het thuis op de server: maken, 404 over projecten heen, de lijst, events. Schrijf eerst de tests die een ander project laten proberen.
3. Meet wat de lijst over alle mappen heen met het bladeren doet, met meer dan 60 sessies over meer projecten (OV-01), en bepaal daarna hoe de lijst haar einde kent.
4. `Chat`, `chats.*` en de vertaling van events in de live-backend, met de demo ernaast.
5. De store per project, dan `startSession`.
6. De lijst van een project, dan de lijst over projecten heen en `useMirrorSession`.
7. Acties en Session info, dan "Done" en de andere startplekken.
8. `onSessionActivity` voor My agent, rondes en routines.

### 15.3 Valkuilen

- **Een korte pagina is niet de laatste.** De server haalt rijen weg uit een pagina. Let op de cursor, niet op het aantal (BG-01).
- **De engine geeft bij elke niet-lege pagina een cursor** (opmerking bij `listSessions`), ook bij de laatste. Blader door tot er geen cursor
  meer komt; een pagina die leeg is na het filteren, kan nog een vervolg hebben (afgeleid uit de code).
- **De lijst van sessies, `/api/session/active` en de events zijn bij de engine niet per map** (gemeten, FR-022 van
  [engine-en-toegang](../engine-en-toegang/spec.md)). De proxy filtert ze voor de app. Code op de server die de engine rechtstreeks vraagt, zoals
  `runningSessions`, ziet elke beurt en moet zelf op thuis filteren.
- **`session.created` kan vóór het antwoord op het maken komen.** Leg het thuis dan al vast als de map niet die van het project is, en laat het event
  dat thuis niet overschrijven (§6.9).
- **Gebruik nooit de map waarin een sessie draait als haar project.** Zij kan wisselen.
- **De engine speelt events niet opnieuw af.** Lees na een herverbinding opnieuw, en volg een workspace vóór een beurt begint.
- **De sessielijst zegt niets over een mislukking.** Zonder eigen geheugen verdwijnt "Failed" bij een herstart.
- **Een leesfout is geen verwijderde sessie.** Vergeet een mislukking pas bij 404, niet als de engine even niet bereikbaar is (BG-18).
- **Schrijf bij een actie alleen het veld dat verandert.** Een hele `Chat` terugzetten brengt een oude naam of status terug (BG-09).
- **Gestopt is niet mislukt.** Zet de status zelf op rustig na stoppen: een geparkeerde stroom doet het niet.
- **Verouderde lijsten.** Haal een tabblad pas weg op grond van een volledige lijst die na aankomst gelezen is.
- **Wis het concept vóór je de sessie opent**, anders staat de vraag er bij terugkeren nog een keer.
- **Twee vensters, één sleutel.** De metagegevens gaan als één geheel terug naar `localStorage` (§5.3, BG-19).
- **Zet `OPENCODE_DB` niet voor het hele proces:** v1 kan het bestand van v2 niet openen.

### 15.4 Wat de tests als aanvaller bewaken

- Een client stuurt zelf een id, map, rechten of metagegevens mee bij een geplaatste sessie: de server negeert ze.
- Een ander project vraagt, wijzigt of verstuurt naar een sessie die niet van hem is: 404.
- Een client schrijft de instructie-ingang die de hooks vullen: geweigerd.
- Eén kapotte sessie mag de lijst van elk project niet legen.
- Een verouderde lijst mag geen tabblad sluiten, en een zelf gesloten tabblad mag niet terugkomen.
- Een sessie die eeuwig als lopend telt, mag het vastleggen door My agent niet voorgoed tegenhouden.
- De database van een andere OpenCode-installatie mag nooit gekozen worden.

### 15.5 Niet overnemen

- `serverMetaStore` en de zoekroute onder `/bonzaiwork/projects`: geen server heeft ze.
- `useChatStatus` in `app/features/brain/share-model.ts`: geen aanroeper.
- `groups.reorder` zonder scherm, en `copy.chat.fork` ("Make a copy to continue"): geen aanroeper in een scherm.
- "Nieuwe chat" in de aandachtslijst en "Kopie van" in de demo: Nederlandse resten in een Engelse app.
- `chatPreview` buiten de demo: live is `preview` altijd leeg.
- Vier wegen om een sessie te beginnen (OV-08): één weg met een naam en een agent als invoer is genoeg, als de eigenaar het verschil niet
  bedoelt.
- De naam `setNewChat(open, …)`: `false` doet niets.

## 16. Open werk

| Wat | Waar het vandaan komt |
|---|---|
| Meten wat de lijst over alle mappen heen met het bladeren doet, met meer dan 60 sessies over meer projecten, en daarna het einde van de lijst herstellen | OV-01, BG-01. Eerst: het raakt of oude sessies terug te vinden zijn |
| Een sessie op haar id openen in plaats van bladeren | OV-01, BG-12 |
| Een vaste plek voor spelden, archief en notities | OV-02, BG-02, BG-03 |
| Sessies van My agent in de lijsten en het palet **[OPEN]** | OV-03 |
| Move to project **[OPEN]** | OV-04 |
| Een mislukte wijziging terugdraaien, en alleen het veld schrijven dat verandert | OV-05, BG-09 |
| De status van sessies die niet open zijn sneller bijwerken | BG-17 |
| Een mislukking alleen vergeten als de sessie echt weg is | BG-18 |
| Twee vensters die elkaars spelden, archief en notities overschrijven | BG-19; vervalt met een serverroute (OV-02) |
| Bijlagen terugzetten na een mislukt eerste bericht | BG-20 |
| Bijlagen, concept en groepstoewijzing opruimen bij verwijderen; meten wat de engine met subtaken en een lopende beurt doet | OV-06, BG-11 |
| Kleine keuzes: tekst bij een verdwenen sessie, één manier van zoeken, lege groepen, melding zonder model | OV-07 |
| Eén weg om te beginnen | OV-08 |
| Tests voor de schermen, het actiemenu, "Done", een mislukt eerste bericht en "Resend" | §13 |
