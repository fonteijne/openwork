# Het sessiescherm: plan zoals gebouwd

Hoe het sessiescherm, de composer, de kaarten en de verbinding met de engine gebouwd zijn. Wat ze doen en waarom, staat in
[spec.md](spec.md); de nummers `FR-…`, `NFR-…`, `RG-…`, `BG-…` en `OV-…` verwijzen daarheen.

| | |
|---|---|
| **Status** | Gebouwd en in gebruik in de live-app. Delen achter een vlag, op slot of niet gebouwd zijn gemarkeerd |
| **Peildatum** | 25 december 2026, code gelezen op `986ab2457` (branch `nightly`) |
| **Bouwdocumenten** | [`ui-v3.md`](../../ui-v3.md) (leidend, stappen 4 tot en met 6), [`frontend-contract.md`](../../frontend-contract.md) §5.4 (deels verouderd), [`ontbrekende-server-routes.md`](../../ontbrekende-server-routes.md), [werklijst fase 7](../../to-do/delen-op-verzoek-fase7/werklijst.md) (A-nummers), bevindingen [ronde 4](../../to-do/delen-op-verzoek-fase5/bevindingen-ronde4-app.md), [ronde 6](../../to-do/delen-op-verzoek-fase5/bevindingen-ronde6-app.md) en [ronde 8](../../to-do/delen-op-verzoek-fase5/bevindingen-ronde8.md) |
| **Architectuur in de kennisbank** | [`ui-app.md`](../../kennisbank/knowledge/architectuur/ui-app.md), [`engine-v2.md`](../../kennisbank/knowledge/architectuur/engine-v2.md) |

## Hoe je dit leest

- Verwijzingen naar code noemen het bestand en de naam van een functie of constante, geen regelnummer: regels schuiven.
- Alles hier is gelezen in de code. Er is voor dit plan niets gestart en geen test gedraaid. "Afgeleid" betekent: volgt uit de
  code, niet waargenomen.
- Afkortingen voor paden:

  | Afkorting | Pad |
  |---|---|
  | `app/` | `apps/bonzaiwork/src/` |
  | `chat/` | `apps/bonzaiwork/src/features/chat/` |
  | `project/` | `apps/bonzaiwork/src/features/project/` |
  | `lib/` | `apps/bonzaiwork/src/lib/` |
  | `ui/` | `apps/bonzaiwork/src/components/ui/` |
  | `live/` | `apps/bonzaiwork/src/backend/live/` |
  | `demo/` | `apps/bonzaiwork/src/backend/demo/` |
  | `server/` | `apps/server/src/` (de OpenWork-server; upstream) |

- `<engine>` staat voor `/workspace/<projectId>/opencode2`, de weg naar de engine door de server.
- Een sessie heet in de code `Chat`, in de engine `session`. "Vraag" is het bericht van de gebruiker, "beurt" alles wat de AI
  daarna doet.
- Merktekens: **[DEMO]** alleen in de demo, **[OP SLOT]** zichtbaar maar niet te gebruiken, **[VLAG UIT]** gebouwd maar standaard
  uit, **[VOORSTEL]** niet gebouwd, **[OPEN]** niet besloten, **[NIET GEMETEN]** niet vastgesteld.

## 1. Samenvatting

Het sessiescherm is een React-scherm dat leest uit één store per project. Die store wordt gevuld door leesacties en door de
gebeurtenisstroom van OpenCode v2. De app bewaart zelf geen berichten.

- **Eén scherm bindt alles**: `chat/chat-view.tsx` › `SessionView`. Het kiest wat er staat, waar de pagina staat, en voert de acties
  uit (versturen, stoppen, opnieuw, kopie, terugdraaien).
- **Eén store per project**: `project/store.ts` › `projectRuntime`. De stroom geeft hints, de geschiedenis van de engine is de
  waarheid: na elke beurt en na elke verbroken verbinding leest de store opnieuw.
- **Eén contract**: het scherm praat met `Backend` (`app/backend/types.ts`), nooit met de server. `live/` vertaalt naar de engine,
  `demo/` speelt hetzelfde na.
- **Eén regel voor stappen**: `lib/tools.ts` maakt van elke stap een gewone zin, en bepaalt welke stap telt en hoe hij eindigde.
- **Kaarten staan in de sessie**, aan het eind van het laatste antwoord. Hun toetsen horen bij de kaart (`lib/card-keys.ts`).
- **De wachtrij is van de app**, in het geheugen. De engine kent alleen bijsturen (`delivery: "steer"`).

## 2. Technische context

| Onderwerp | Hoe |
|---|---|
| Taal en runtime | TypeScript, React, Vite, in een Electron-venster; Node 24 voor bouwen en testen (`apps/bonzaiwork/package.json`) |
| Toestand | `zustand` voor de store per project en de wachtrij; TanStack Query voor lijsten, connecties en bestanden |
| Opmaak van antwoorden | `marked` (GFM) en `dompurify` |
| Onderdelen | Base UI (`Popover`, `Menu`), Tailwind, `lucide-react`, tokens uit het ontwerpsysteem |
| Engine | OpenCode v2, vastgezet op `2.2.6` (`constants.json` › `opencodeV2Version`), achter de lokale OpenWork-server |
| Provider | Alleen LiteLLM: `PROVIDER_ID = "litellm"` in `live/engine.ts` |
| Transport | `fetch` over HTTP naar `127.0.0.1`; gebeurtenissen als SSE, met `fetch` gelezen omdat er een kop met token mee moet |
| Opslag | Sessies in de database van de engine; concept, beslissingen en mislukte sessies in localStorage; bijlagen in de projectmap |
| Testen | `vitest` met `happy-dom`; `apps/bonzaiwork/scripts/smoke-packaged.mjs` voor de verpakte app |
| Platformen | macOS, Windows en Linux. ⌘ is op Windows en Linux Ctrl. Gedrag per platform **[NIET GEMETEN]** voor deze specificatie |

## 3. Toets aan de harde eisen

De eisen staan in [`harde-eisen.md`](../../kennisbank/knowledge/eisen/harde-eisen.md).

| Eis | Hoe dit onderwerp eraan voldoet |
|---|---|
| **E1** Zelfstandige app | Alles werkt met de lokale server; het scherm heeft geen cloud nodig |
| **E2** Eigen UI | Alle schermcode staat in `apps/bonzaiwork` |
| **E3** Upstream mergebaar | Voor dit onderwerp is geen upstream-bestand gewijzigd. De bijlagen gebruiken de bestaande route `inbox`, de engine de bestaande weg `/opencode2` |
| **E4** LiteLLM enige provider | De app zet alleen modellen van provider `litellm` op een sessie en komt nooit op `/opencode` (v1). Zie [litellm-en-keys](../litellm-en-keys/spec.md) |
| **E5** Keys veilig | Het scherm ziet nooit een key, alleen of er een is (`projectHasKey`) |
| **E6** Geen verkeer naar de OpenWork-cloud | Alle aanroepen gaan naar de lokale server. Skills met `openwork-cloud-` vooraan vallen uit de lijst |
| **E7** Geen code uit `/ee` | Geen import daaruit in de gelezen bestanden |
| Gouden regel: [importeren, niet aanpassen](../../kennisbank/knowledge/eisen/gouden-regel.md) | Schermcode staat in een eigen map (`apps/bonzaiwork`); voor dit onderwerp is geen upstream-bestand gewijzigd. De app gebruikt de bestaande routes `inbox` en `/opencode2` |
| `AGENTS.md`: zichtbaar gedrag achter een vlag | Afgeweken, volgens V3-1: v3 is een volledige vervanging. Terug kan alleen met een nieuwe release (§10) |

## 4. Architectuur

### 4.1 Wie wat aanroept

```text
project-page.tsx (key = chatId)
  └─ SessionView (chat/chat-view.tsx)
       ├─ SessionHeader, SessionTitle, ProjectCrumb        kop
       ├─ UserMessage                                      vraag met werkbalk
       ├─ AssistantTurn (chat/message-view.tsx)            antwoord
       │    ├─ StreamingTrace / WorkedTrace                werkspoor  ── lib/tools.ts ── copy/tools.ts
       │    ├─ Prose ── ProseHtml ── lib/markdown.ts       tekst
       │    ├─ PlanCard, DiffCard, SubagentCard            kaarten van stappen
       │    ├─ TurnError, FailedStep                       fouten
       │    └─ TurnFooter                                  Copy, ander model, tijd
       ├─ PermissionCard / QuestionCard / DecisionLine     beslissingen ── lib/card-keys.ts
       ├─ ChatShareCard (teamkennis) [VLAG UIT]
       ├─ BrainTurnLine (my-agent-opslag), ShareTurnLine (teamkennis) [VLAG UIT]
       ├─ TurnRail, Jump to latest                         navigeren
       └─ dock: BrainCards, QueueTray, Composer            invoer
            └─ Composer ── AppChips, ModelPicker, lijsten met / en @

SessionView ──lezen──▶ projectRuntime (project/store.ts) ◀──ProjectEvent── Backend.subscribe
SessionView ──doen───▶ Backend (app/backend/types.ts)
                          ├─ live/index.ts ─▶ live/engine.ts ─▶ live/http.ts ─▶ server ─▶ OpenCode v2 ─▶ LiteLLM
                          └─ demo/index.ts + demo/replies.ts [DEMO]
```

### 4.2 Een bericht, van toets tot antwoord

```mermaid
sequenceDiagram
  participant G as Gebruiker
  participant C as Composer
  participant S as SessionView
  participant R as Store
  participant B as Live-backend
  participant E as Engine v2
  G->>C: Enter
  C->>S: onSubmit(input), veld leeg
  S->>R: addLocalMessage (local-…)
  S->>B: chats.send
  B->>B: bijlagen naar inbox, project klaarzetten
  B->>E: model, agent, dan prompt of command
  E-->>B: session.execution.started
  B-->>R: chat.status running (local- wordt sent-)
  E-->>B: tekst, nadenken, stappen
  B-->>R: message.upserted, part.upserted, part.delta
  R-->>S: nieuwe weergave, pagina volgt het einde
  E-->>B: session.execution.succeeded
  B-->>R: chat.status idle, history.changed
  R->>B: chats.messages (waarheid)
```

### 4.3 Verdeling van verantwoordelijkheden

| Laag | Bestand | Weet wel | Weet niet |
|---|---|---|---|
| Scherm | `chat/chat-view.tsx` | Volgorde, scrolldoel, acties, welke kaart | Hoe de engine heet of praat |
| Onderdelen | `chat/message-view.tsx`, `worked-trace.tsx`, `tool-cards.tsx`, `composer.tsx`, `interaction-cards.tsx` | Weergave en toetsen van zichzelf | Andere sessies |
| Pure regels | `lib/tools.ts`, `chat/session-model.ts`, `lib/markdown.ts`, `chat/announce.ts` | Van gegevens naar zinnen en bronnen | React, netwerk (`announce.ts` heeft wel één hook) |
| Store | `project/store.ts` | Alle sessies van één project, live | Wat er in beeld is |
| Contract | `app/backend/types.ts` | Vormen en methoden | Live of demo |
| Vertaling | `live/engine.ts`, `live/prompt.ts` | Vormen van OpenCode 2.2.6 | Het scherm |
| Server | `server/server.ts`, `server/routes/files.ts` | Toegang, doorgeven, inbox | Wat een beurt betekent |

`QuestionCard` en `PermissionCard` roepen `Backend.interactions` zelf aan. Daardoor staan dezelfde kaarten ook op
[Voor jou](../voor-jou/spec.md), zonder het sessiescherm.

## 5. Opslag en schijfindeling

### 5.1 Overzicht

| Wat | Waar | Geschreven door | Opgeruimd |
|---|---|---|---|
| Sessies, berichten, stappen | Database van de engine. Nieuw: `<userData>/bonzaiwork/opencode/opencode.db` (zonder venster: `~/.bonzaiwork/opencode/opencode.db`); de omgevingsvariabele `OPENCODE_DB` gaat voor. Heeft `<runtime>/opencode-v2/state/opencode.db` al sessies, dan blijft die in gebruik. De server legt de keuze één keer vast (`server/engine-v2-preview.ts` › `selectHistoryDatabase`) | OpenCode v2 | Bij verwijderen van de sessie |
| Bijlagen | `<werkmap van het project>/.opencode/openwork/inbox/chat-attachments/<chatId>/<uniek>-<naam>` | `live/index.ts` › `uploadToInbox`, via de server | Nooit (BG-10) |
| Concept | localStorage `bonzaiwork.draft.<projectId>.<chatId of nieuw>` | `chat/composer.tsx`, `chat/first-message.ts` | Bij lege tekst en na verzenden |
| Beslissingen | localStorage `bonzaiwork.decisions.<chatId>` | `chat/decision-log.ts` | Boven 40 vervalt de oudste; niet bij verwijderen van de sessie |
| Mislukte sessies | localStorage `bonzaiwork.failedChats.<host>` | `live/index.ts` › `failedChatStore` | Zodra de sessie weer loopt, verwijderd is of niet meer op een fout eindigt |
| Modelkeuze per sessie | localStorage `bonzaiwork.session-choice.v1.<chatId>` | `chat/chat-view.tsx`, vorm in `chat/session-model.ts` | Niet; zie [modellen](../modellen/spec.md) |
| Projecten die de AI in een sessie mag lezen **[VLAG UIT]** | localStorage `bonzaiwork.brainReads` | `app/features/brain/brain-permission.tsx` | Niet; zie [engine-en-toegang](../engine-en-toegang/spec.md) |
| Live-toestand van een project | Geheugen, `Map` in `project/store.ts` | De store | Bij sluiten van de app |
| Wachtrij | Geheugen, `chat/queue.ts` › `useQueue` | Het scherm | Bij herladen of sluiten |
| Gestopte beurten (`stoppedTurns`), scrolldoel | Geheugen van het open scherm | `SessionView` | Bij wisselen van sessie |
| Bijlagen, commando en skills in het veld | Geheugen van de composer | `Composer` | Bij wisselen van sessie of project |
| Opgemaakte teksten | Geheugen, 200 teksten onder 20.000 tekens | `lib/markdown.ts` | Oudste eerst |
| Open vragen (`forms`) | Geheugen, `live/engine.ts` | De vertaler | Na een antwoord of "Stop" vanuit deze app; niet na `form.replied` of `form.cancelled` van elders |

`nieuw` in de sleutel van het concept is een vaste waarde voor "er is nog geen sessie". Voor jou, New session en de projectpagina
delen dat concept per project. localStorage gaat altijd via `lib/storage.ts`, dat geen fout gooit als opslaan niet lukt.

### 5.2 Vormen op het apparaat

**Concept**: platte tekst, bijvoorbeeld `Maak een samenvatting van @notities/overleg.md`.

**Beslissingen**: een lijst. `exchange` is het id van de vraag waar de beslissing onder staat.

| Veld | Type | Bij |
|---|---|---|
| `id` | tekst, het id van het verzoek | beide |
| `kind` | `"denied"` of `"answered"` | beide |
| `exchange` | tekst, berichtid | beide |
| `label` | tekst, handeling en bestand | `denied` |
| `question`, `answer` | tekst | `answered` |

```json
[
  { "id": "per_1", "kind": "denied", "exchange": "msg_1", "label": "Change files prijslijst.md" },
  { "id": "frm_2", "kind": "answered", "exchange": "msg_4", "question": "Welke toon?", "answer": "Zakelijk" }
]
```

Een regel die niet klopt, slaat `isRecord` over; de rest blijft.

**Mislukte sessies**: per server, `chatId` naar `{ projectId, at, error }`.

```json
{ "ses_1": { "projectId": "ws_1", "at": 1798200000000, "error": { "kind": "rate_limited", "detail": "<tekst van de engine>" } } }
```

`error` is `{ kind, detail }` of `null`. Er staat `null` zolang de reden niet uit de geschiedenis gelezen is, en een onbekende `kind`
wordt ook als `null` gelezen. `<host>` in de sleutel is de host met de poort van de lokale server.

Reden om dit lokaal te bewaren: de lijst van de engine zegt niet dat een beurt mislukte.

**Modelkeuze**: `{ "model": { "id": "<model>", "effort": "high" } }` of `{ "model": null }`. Een oude opgeslagen losse tekst wordt nog
als model gelezen (`parseSessionChoice`).

### 5.3 Vormen in het geheugen (`app/backend/types.ts`, `project/store.ts`)

| Vorm | Velden |
|---|---|
| `Chat` | `id`, `projectId`, `title`, `untitled`, `createdAt`, `updatedAt`, `model` (`{ id, effort }` of leeg), `parentId`, `groupId`, `pinned`, `archived`, `note`, `status` (`idle`, `running`, `waiting`, `failed`), `revertMessageId`, `routineId`, `preview` |
| `Message` | `id`, `chatId`, `role` (`user`, `assistant`), `createdAt`, `completedAt`, `parts`, `model`, `tokens` (`input`, `output`, `reasoning`, `cacheRead`, `cacheWrite`), `error` (`{ kind, detail }` of leeg) |
| Onderdeel `text` | `id`, `text` |
| Onderdeel `reasoning` | `id`, `text`, `startedAt`, `endedAt` |
| Onderdeel `tool` | `id`, `tool`, `status` (`pending`, `running`, `completed`, `error`), `input`, `output`, `error`, `startedAt`, `endedAt`, `childChatId` |
| Onderdeel `file` | `id`, `filename`, `mime`, `url` |
| `PermissionRequest` | `id`, `chatId`, `action`, `resources[]`, `canAlways`, `message`, `scope` |
| `QuestionRequest` | `id`, `chatId`, `fields[]` met `key`, `title`, `description`, `multiple`, `custom`, `options[]` (`value`, `label`, `description`) |
| `SendInput` | `text`, `model`, `agent`, `attachments[]` (`name`, `mime`, `size`, `file`), `command`, `skills[]` |
| `ProjectState` | `chats`, `chatsState` (`loading`, `ready`, `error`), `nextCursor`, `loadingMore`, `groups`, `assignments`, `messages` (per sessie `{ state, list }`), `permissions`, `questions`, `connection` (`open`, `reconnecting`) |
| `QueuedMessage` | `id` (`q<n>`), `input` (`text`, `attachments`, `command`, `skills`) |

Ids van onderdelen uit de engine: `<bericht>:<n>` voor tekst, `<bericht>:reasoning:<n>`, `<bericht>:file:<n>`; een stap heeft het
`callID` van de engine. Stroom en geschiedenis geven dezelfde ids. Daardoor verdubbelt opnieuw lezen niets.

### 5.4 Tekst van een bericht met bijlagen (`live/prompt.ts`)

De engine krijgt alleen tekst. Bijlagen staan er als namen in, met een blok dat de app bij het lezen weer weghaalt
(`encodePrompt`, `decodePrompt`):

```text
Vat dit samen<attachment>verslag.pdf</attachment>

<openwork-context>
Attached files were copied into this worker workspace for tool access:
- verslag.pdf (20 KB): .opencode/openwork/inbox/chat-attachments/ses_1/ab12-verslag.pdf (file:///…)
Use these paths with Read/Bash/MCP/Docling when a tool needs the file bytes.
</openwork-context>
```

De namen staan direct achter de tekst, daarna één lege regel en het blok. Geplakte tekst uit OpenWork staat in
`<pasted-text>` en wordt bij lezen uitgepakt. Het is dezelfde vorm als in OpenWork, zodat sessies in beide apps leesbaar blijven.

## 6. Levensloop

### 6.1 De start: van leeg venster tot sessie

1. De live-backend zoekt de lokale server (`live/index.ts` › `resolveConnection`, via `readServerInfo` en `restartServer` uit
   `live/desktop.ts`): 20 keer, met 500 ms ertussen, en één herstart. Hoort bij [desktop-en-verpakking](../desktop-en-verpakking/spec.md).
2. `live/index.ts` › `waitForEngine` vraagt elke 1,5 s de stand van engine v2. Staat v2 uit, dan zet het hem één keer aan. Meldt de
   server na 20 s nog een fout, of is er na 120 s niets klaar, dan is het `engine_failed`. "Retry" begint opnieuw.
3. `project/project-page.tsx` toont `SessionView` met `key={chatId}`, binnen `ProjectRuntimeProvider`. Die houdt de store vast
   (`retain`).
4. **Eerste houder**: de store meldt zich aan op de gebeurtenissen en doet `reload()`. Dat leest de eerste pagina sessies (60) en
   de groepen. Mislukt de groepenlijst, dan blijft de oude. Mislukt de sessielijst, dan wordt `chatsState` `error`, tenzij er al een
   lijst stond.
5. `SessionView` roept `ensureMessages(chatId)` aan. Die leest de geschiedenis en daarna `ensureInteractions` (open toestemmingen en
   vragen; fouten daarvan worden genegeerd).
6. Staat de sessie niet in de lijst, dan roept het scherm `loadMore()` aan tot ze er is, met een grens van `MAX_SEARCH_PAGES` (20).
7. Zijn de berichten er, dan kiest `place()` waar de pagina staat (§6.8).

| Fout | Wat het scherm toont | Herstel |
|---|---|---|
| Lijst laden of zoeken mislukt | `session-load-failed` met "Retry" | Tellers op nul, `runtime.reload()` |
| Niet gevonden na zoeken | `session-missing` | "Close tab" of "Go to project" |
| Berichten laden mislukt, niets in beeld | "This session could not be loaded." | `ensureMessages(chatId, true)` |
| Berichten opnieuw lezen mislukt, wel iets in beeld | Wat er stond blijft staan | Volgende leesactie |

### 6.2 Een bericht versturen in een sessie

1. `Composer` › `submit` controleert `canSend`: tekst of commando, een model, geen `blocked`, geen open beslissing, niet al aan het
   verzenden, geen deelopdracht met teamkennis uit. Een losse `@` telt niet als tekst.
2. Het veld wordt leeg. `SessionView` › `send` zet het bericht in de store (`addLocalMessage`) en het scrolldoel op `follow`.
3. `backend.chats.send`. Live, in deze volgorde (`live/index.ts`):

   | Stap | Wat | Bij een fout |
   |---|---|---|
   | 1 | Deelopdracht en teamkennis uit | `unsupported`, er gaat niets weg |
   | 2 | Bij bijlagen: de map lezen waar de sessie draait, dan elk bestand na elkaar naar de inbox | Map niet te lezen: het pad telt vanaf de projectmap en het versturen gaat door. Upload mislukt: stopt; wat al gekopieerd is blijft staan |
   | 3 | `brains.prepare`, als de server breinen kent (ook met teamkennis uit) | Alleen `team_context_blocked` stopt; andere fouten tellen niet |
   | 4 | Model en effort op de sessie zetten | Stopt |
   | 5 | De agent op de sessie zetten, als er een is | Stopt |
   | 6a | Met commando: `/command` met naam en tekst. Gekozen skills gaan niet mee (BG-04) | Stopt |
   | 6b | Met skills: eerst de toestemming van de engine vragen | `ask` geeft `skill_permission`, alles behalve `allow` geeft `skill_denied` |
   | 7 | Zonder commando: `/prompt` met `delivery: "steer"` | Stopt |
   | 8 | Status `running`; een bewaarde mislukking van deze sessie gaat weg | – |

   De app vraagt de toestemming voor een skill zelf, omdat meegestuurde skills de toets van het skill-hulpmiddel overslaan
   (commentaar bij `live/engine.ts` › `prompt`).
4. Gelukt: `revertMessageId` wordt leeg als het gevuld was (tot dan is het nieuwe bericht verborgen, BG-29) en de lijsten met wat op
   de gebruiker wacht worden ververst.
5. Mislukt: `removeLocalMessage`, de melding "Your message was not sent. <reden>", en `submit` zet tekst, bijlagen, commando en
   skills terug. Wat de gebruiker intussen typte wordt overschreven (BG-04).

### 6.3 Het eerste bericht van een sessie (`chat/first-message.ts`)

1. `startSession` weigert een deelopdracht met teamkennis uit.
2. `chats.create(projectId, { model })`. Mislukt dat, dan staat er "The session could not be started. <reden>" en geeft de functie
   `false`; de composer houdt de tekst, want die staat op `keepUntilSent`.
3. `sendFirstMessage` zet sessie en bericht in de store vóór de pagina opent en verstuurt op de achtergrond.
4. Het concept `nieuw` gaat weg als de tekst uit een composer kwam, het project wordt onthouden, en de sessie opent.
5. Mislukt het versturen alsnog, dan komt de tekst (met `/commando` ervoor) als concept in die sessie. `DRAFT_RESTORED_EVENT` laat een
   al open composer het concept opnieuw lezen. De melding heeft "Resend": dat verstuurt dezelfde invoer, ook de bijlagen. Lukt het
   dan, dan wordt het teruggezette concept gewist.

Aanroepers van `startSession`: Voor jou (`app/features/home/home-composer.tsx`), New session (`app/features/sessions/new-session-page.tsx`),
de projectpagina (`chat/project-home.tsx`) en het opdrachtenvenster (`app/features/shell/command-palette.tsx`). Alleen
`sendFirstMessage`: `app/features/recordings/recording-detail-page.tsx` en `app/features/today/today-sections.tsx`.

### 6.4 Tijdens de beurt

1. `session.execution.started` zet de status op `running`; elk `local-`-bericht van die sessie wordt `sent-`.
2. Tekst, nadenken en stappen komen als losse stukjes. Komt er een onderdeel van een bericht dat de store niet kent, dan begint hij
   een leeg bericht van de AI. Dat gebeurt alleen voor sessies waarvan de berichten geopend zijn. Een bericht zonder onderdelen wist
   de onderdelen die er al zijn niet.
3. Een gebruikersbericht van de engine vervangt het voorlopige als de tekst gelijk is (witruimte aan de randen telt niet) en de tijd
   vanaf 15.000 ms vóór het voorlopige ligt (`confirmedBy`).
4. Verstuurt de gebruiker met ⏎, dan gaat het bericht naar de wachtrij. Met ⌘⏎ gaat het direct naar de engine, die het meeneemt.
5. `SessionView` toont de beurt live: `liveTurn` is de laatste beurt zolang de status `running` of `waiting` is.

### 6.5 Het einde van een beurt

| Hoe | Gebeurtenis | Status | Daarna |
|---|---|---|---|
| Klaar | `session.execution.succeeded` | `idle` | Geschiedenis en sessie opnieuw lezen |
| Gestopt | `session.execution.interrupted`; `chats.abort` zet hem ook in de eigen stand van de live-backend, voor de lijsten; het scherm wacht op de gebeurtenis | `idle` | Idem. "Stopped by you" als `stoppedTurns` de beurt kent of `isStoppedTurn` een afgebroken stap vindt. `stop` onthoudt de beurt alleen als er al een `liveTurn` is (BG-15) |
| Mislukt | `session.execution.failed` | `failed` | Idem. De reden komt uit de geschiedenis (`readChatError`) en gaat naar `failedChats` |

De vertaler zet de sessie na het einde op "retired": late stukjes tekst en stappen tellen niet meer tot de volgende
`session.execution.started`. Daarna haalt het scherm het oudste bericht uit de wachtrij en verstuurt het (§6.6).

### 6.6 De wachtrij

1. `Composer` › `queue` roept `onQueue` aan; `useQueue.add` zet het achteraan bij de sessie; het veld wordt leeg.
2. Een effect in `SessionView` kijkt naar het eerste bericht en naar `running`. Is de sessie niet bezig, dan **haalt het het bericht
   uit de rij en verstuurt het daarna**. Mislukt dat, dan is het bericht weg (BG-01). Voor een herbouw: eerst versturen, dan
   verwijderen, en één tegelijk (§15.3).
3. "Niet bezig" is ook na "Stop" en na een mislukte beurt (OV-04). Het effect loopt alleen in het open scherm (BG-13).
4. "Send now" haalt het eruit en verstuurt het. "Edit" haalt het eruit en zet alleen de tekst in het veld. "Remove" gooit het weg.

### 6.7 Een beslissing

1. `permission.asked` of `form.created` zet het verzoek in de store en de status op `waiting`.
2. `SessionView` toont de eerste toestemming, anders de eerste vraag, aan het eind van de laatste vraag met antwoord
   (`data-open-decision`). Het scrolldoel wordt `follow`, met de bovenkant van de kaart in beeld (`keepDecisionTop`).
3. De kaart neemt de focus (`useCardFocus` › `focusCard`), tenzij de gebruiker in een ander bruikbaar veld typt.
4. Het antwoord gaat via `interactions.replyPermission`, `replyQuestion` of `rejectQuestion`. Zolang dat loopt zijn de knoppen uit.
5. Gelukt: het scherm haalt het verzoek uit de store zonder op de stroom te wachten, schrijft zo nodig een `DecisionRecord`, ververst
   wat op de gebruiker wacht en geeft de composer focus.
6. Mislukt: de kaart blijft, met de fout erin (`useFailure`). Een vraag die al weg is geeft `question_answered`.
7. `permission.replied`, `form.replied` en `form.cancelled` ruimen het verzoek ook op als het elders beantwoord is, en zetten de status
   op `running` (BG-18 voor de volgorde).

Een toestemming om in een ander project te lezen (`isBrainRead`) krijgt `BrainPermissionCard` **[VLAG UIT]**. Die wijkt af van stap 3
tot en met 6:

- noemde de gebruiker het project in zijn laatste bericht (`userNamedBrain`), of koos hij eerder "Always in this session"
  (`bonzaiwork.brainReads`), dan antwoordt de app zelf `once`, zonder kaart;
- staat het andere project anders op de leeslijst van dit project (`useReads`, `brains.reads`; "Projects this project may consult without
  asking" in de projectinstellingen), dan toont de app geen kaart en stuurt ze ook geen antwoord: de server staat het toe
  (`answerProjectReads`, elke 1,5 s). Zolang het verzoek in de store staat, blijft de composer wachten. Is de leeslijst nog niet geladen,
  dan staat de kaart er wel;
- ze schrijft geen `DecisionRecord` en geeft de composer geen focus;
- mislukt het antwoord, dan komt er een melding via `reportFailure`. De kaart blijft staan, maar `answered` wordt niet teruggezet, dus
  haar knoppen doen niets meer (afgeleid; BG-36).

Haar regels staan in [engine-en-toegang](../engine-en-toegang/spec.md), FR-063 tot en met FR-065.

### 6.8 Waar de pagina staat

Eén doel tegelijk, in een `ref`: `open`, `card`, `question`, `follow`, `free`. `place()` brengt de pagina naar het doel en loopt bij
nieuwe inhoud, een andere hoogte van het dock en elke maatverandering (`ResizeObserver` op het scrollvak en de inhoud).

| Van | Door | Naar |
|---|---|---|
| `open` | Berichten geladen en er is een deelkaart | `card` |
| `open` | Geladen, sessie bezig | `follow` |
| `open` | Geladen, sessie klaar | `question` |
| `open`, `card`, `question` | Wiel, aanraking, toets of muisknop (`released`) | `free` |
| `question` | Het einde is in beeld | `follow` |
| `card` | De kaart is weg | `follow` als de sessie bezig is, anders `free` |
| `follow` | Weg van het einde gescrold | `free` |
| `free` | Terug bij het einde, of "Jump to latest" | `follow` |
| elk | Versturen | `follow` |
| elk behalve `open` | Nieuwe toestemming of vraag | `follow` |
| elk | Er verschijnt een deelkaart (`onShareCard`) | `open`, dan `card` |
| elk | Een vraag kiezen in de beurtenbalk (`TurnRail` › `onJump`); die vraag komt 32px onder de rand | `free` |

- `card` en `question` zetten hun onderdeel op 32px onder de rand met `lib/scroller.ts` › `scrollToTop`.
- `onScroll` maakt een vastgehouden doel niet vrij als het onderdeel nog op zijn plek staat (minder dan 2px verschil) of als de
  sessie te kort is om het daar te zetten. Zo telt een verschuiving door de browser niet als scrollen door de gebruiker (A52).
- Het doel begint alleen opnieuw doordat het scherm per sessie opnieuw wordt opgebouwd. Een herstel in een effect wiste eerder de
  plek van de deelkaart (Y3).

### 6.9 Opnieuw, ander model, kopie en terugdraaien

| Actie | Stappen | Bij een fout |
|---|---|---|
| "Retry" (`retryTurn`) | Punt lokaal zetten; `chats.revert` tot de vraag; `send` met alleen de tekst, op het `model` dat `SessionView` op dat moment toont (`effectiveChoice`, anders `chat.model` via `fitChoice`, anders `startModel`); "Started again" | Terugdraaien mislukt: oud punt terug en melding. Versturen mislukt: alleen de melding van `send`; het punt blijft (BG-16) |
| "Try another model" (`rerunTurn`) | `chats.fork` tot de vraag; de kopie in de store; `chats.send` met het gekozen model op zijn beginstand; "Started again in a copy"; openen | Alleen een melding. Mislukt pas het versturen, dan bestaat de kopie al en blijft de gebruiker in de oude sessie (BG-16) |
| "Continue from here in a copy" (`fork`) | `chats.fork`; tekst als concept van de kopie; "Copy made"; openen | Melding |
| "Undo back to here" (`revert`) | Punt lokaal zetten, het scherm knipt meteen; `chats.revert`; "Undone" met "Restore" | Oud punt terug en melding |
| "Undo" op een wijziging | Eerst bevestigen, dan `revert` vanaf het bericht met de wijziging | Idem |
| "Restore" (`unrevert`) | Punt lokaal leeg; `chats.unrevert`; "Restored" | Alleen een melding; het punt komt niet terug (BG-16) |

Bij "Retry" wist `send` het punt niet: het ziet de sessie van vóór de klik. Dat gebeurt pas als de sessie na de gebeurtenis van de
engine opnieuw gelezen is; tot dan kan ook het nieuwe voorlopige bericht verborgen zijn (afgeleid, BG-29). "Retry" bij een oudere
mislukte beurt draait alles daarna mee terug, zonder bevestiging (BG-27). "Undo" op een wijziging van een eerdere beurt blijft staan
terwijl een latere beurt loopt, want `live` geldt per beurt (BG-26).

Alleen de tekst van een vraag gaat mee, geen bijlagen, commando of skills (BG-02). Met teamkennis uit doen "Retry" en "Try another
model" niets op een vraag die met `/delen` of `/share` begint.

### 6.10 Een verbinding die wegvalt

1. De stroom eindigt of breekt. `followEvents` meldt `connection: "reconnecting"` en wacht 1, 2, 4, 8 en daarna steeds 15 s. Er is
   geen maximum aan pogingen.
2. Het scherm toont "Reconnecting…". Een bericht dat nog `local-` is, blijft op 70% staan.
3. De stroom is terug: `connection: "open"`. Was hij eerder open, dan doet de store `reload()`: de eerste pagina sessies en de
   berichten van elke geopende sessie. Verder geladen pagina's vallen weg: `reload` vervangt de hele
   lijst. Een open oudere sessie wordt daardoor opnieuw gezocht, en `searchedPages` telt door (BG-33).
4. Lukt pas de tweede poging van een net geopend project, dan volgt er geen extra leesactie (afgeleid).
5. Kan de app het project zelf niet vinden om op te luisteren, dan meldt ze één keer `reconnecting` en probeert het niet opnieuw
   (BG-25).

### 6.11 Sluiten en terugkomen

De laatste houder van een store meldt zich af; de gegevens blijven in het geheugen. `project/runtime.tsx` houdt de laatste drie
gesloten projecten nog luisterend (`PARKED_MAX`). Bij een vierde stopt de oudste. Gaat het venster naar de achtergrond
(`visibilitychange`), dan stoppen alle geparkeerde projecten. Projecten in beeld tellen niet mee.

## 7. Contracten

### 7.1 Methoden van `Backend` die dit onderwerp gebruikt

Alle methoden geven een `Promise`. Een fout is een `BackendError` met `code`, zin, HTTP-status en ruwe tekst.

| Methode | Invoer | Uitvoer | Gebruikt door |
|---|---|---|---|
| `chats.list` | `projectId`, cursor | Pagina van `Chat` | Store |
| `chats.create` | `projectId`, `{ model }` | `Chat` | `startSession` |
| `chats.rename` | `projectId`, `chatId`, titel | – | Kop |
| `chats.setArchived` | `projectId`, `chatId`, waar of onwaar | – | Kop ("Unarchive"), sessiemenu |
| `chats.messages` | `projectId`, `chatId` | `Message[]`, op tijd | Store |
| `chats.send` | `projectId`, `chatId`, `SendInput` | – (het antwoord komt als gebeurtenis) | Scherm, `sendFirstMessage` |
| `chats.abort` | `projectId`, `chatId` | – | "Stop" |
| `chats.fork` | `projectId`, `chatId`, berichtid | Nieuwe `Chat` met alles vóór dat bericht | Kopie, ander model |
| `chats.revert` | `projectId`, `chatId`, berichtid | – | "Retry", "Undo" |
| `chats.unrevert` | `projectId`, `chatId` | – | "Restore" |
| `interactions.permissions` | `projectId`, `chatId` | `PermissionRequest[]` | Store |
| `interactions.replyPermission` | …, id, `"once"`, `"always"` of `"reject"` | – | `PermissionCard` |
| `interactions.questions` | `projectId`, `chatId` | `QuestionRequest[]` | Store |
| `interactions.replyQuestion` | …, id, `string[][]`: per veld de gekozen labels of eigen tekst | – | `QuestionCard` |
| `interactions.rejectQuestion` | …, id | – | `QuestionCard` ("Stop") |
| `subscribe` | `projectId`, luisteraar | Afmeldfunctie (geen `Promise`) | Store |
| `composer.agents` | `projectId` | Agents (`mode` `primary` of `all`, niet verborgen) als `{ id, name, description }`; `build`, `plan` en `agent` heten "Build", "Plan" en "My agent", elke andere naar zijn id met een hoofdletter | `useSessionAgent` |
| `composer.entries` | `projectId` | `{ name, description, kind: "command" of "skill" }[]`; commando's eerst, en een skill met de naam van een commando valt weg | Lijst met `/` |
| `composer.upload` | `projectId`, bestand | `{ path }` | Niet de composer: `project/files-tab.tsx` |
| `config.files` | `projectId` | `ProjectFile[]` | Lijst met `@` |
| `config.connections` | `projectId` | Connecties met hun stand | `AppChips` |
| `desktop.openUrl` | Adres | – | Weblinks en webbronnen |
| `groups.list` | `projectId` | Groepen en welke sessie waar hoort | Store |
| `brains.shares` **[VLAG UIT]** | – | Deelvoorstellen; zie [teamkennis](../teamkennis/spec.md) | `useShares` |
| `engine?` | – | `current`, `subscribe`, `error`, `retry` | Balk over de startende engine; ontbreekt in de demo |

`chats.remove`, `setPinned`, `pinned`, `setNote`, `search` en `recent` horen bij [sessies](../sessies/spec.md).

### 7.2 Routes van de server

Elke aanroep heeft `Authorization: Bearer <token>`. Is het token van de host bekend, dan gaat het mee als
`X-OpenWork-Host-Token`. Wie zonder dat token een actie doet die het vraagt, krijgt in de app `read_only`.

| Methode en pad | Wie | Invoer | Uitvoer | Fouten |
|---|---|---|---|---|
| `POST /workspace/:id/inbox` | Client, minstens rol `collaborator` | Formulier met `file` en `path` (submap mag); of het bestand als inhoud met `?path=` | `{ ok, path, bytes }` | 404 `inbox_disabled`; 400 `file_required`, `path_required`; 413 `file_too_large` (formulier boven 250 MB). Alleen-lezen server weigert |
| `GET /experimental/engine-v2-preview/status` | Client | – | Stand van engine v2, met `lastError` | – |
| `PUT /experimental/engine-v2-preview` | Client, minstens `collaborator` | `{ enabled: true }` | De nieuwe stand | 400 `invalid_payload`; 409 `engine_active_sessions` als v1 nog bezig is |
| `POST /bonzaiwork/brains/:id/pull` | Token van de host; zie [my-agent-opslag](../my-agent-opslag/spec.md) | `{ sessionId }` | Stand van het brein | `team_context_blocked` houdt het bericht tegen. Elke andere fout niet, ook niet `read_only` als het token van de host ontbreekt |
| `<engine>/*` | Client; een alleen-lezen server laat alleen lezen toe | Zie §7.3 | Antwoord van de engine | 503 `engine_v2_preview_not_running`; 502 als de engine niet antwoordt; 403 op `config`, `credential` en wijzigen van `mcp` |

De server zet bij elke aanroep naar `/api/` zelf `location[directory]` op de map van het project en vervangt het token door het
wachtwoord van de engine (`server/server.ts` › `proxyOpencodeV2Request`). Een client kan dus geen andere map kiezen.

### 7.3 Routes van de engine, onder `<engine>`

| Methode en pad | Invoer | Uitvoer of effect |
|---|---|---|
| `GET /api/session?limit&cursor` | – | Sessies en `cursor.next`; een korte pagina is de laatste |
| `GET /api/session/:sid` | – | Eén sessie |
| `POST /api/session` | `{ model: { providerID, id, variant? }, title?, location: { directory } }` | Nieuwe sessie |
| `PATCH /api/session/:sid` | `{ title }` | Hernoemd |
| `GET /api/session/active` | – | `{ "<sid>": { type: "running" } }` |
| `GET /api/session/:sid/message?limit&cursor` | – | Berichten, nieuwste pagina eerst |
| `POST /api/session/:sid/model` | `{ model: { providerID: "litellm", id, variant } }` | `variant` is de effort, of `default` om hem weg te halen |
| `POST /api/session/:sid/agent` | `{ agent }` | De agent van de sessie |
| `POST /api/session/:sid/prompt` | `{ text, delivery: "steer", skills?: [{ id }] }` | Begint een beurt, of stuurt een lopende bij |
| `POST /api/session/:sid/command` | `{ name, text }` | Begint een commando |
| `POST /api/session/:sid/interrupt` | `{}` | Stopt de beurt |
| `POST /api/session/:sid/fork` | `{ before }` of `{}` | Kopie met alles vóór `before` |
| `POST /api/session/:sid/revert/stage` | `{ messageID, files: true }` | Terugdraaien, ook bestanden |
| `DELETE /api/session/:sid/revert` | – | Herstellen |
| `GET /api/session/:sid/permission` | – | Open toestemmingen |
| `POST /api/session/:sid/permission` | `{ action: "skill", resources, save }` | `{ effect: "allow" }`, `"ask"` of iets anders |
| `POST /api/session/:sid/permission/:rid/reply` | `{ decision, reply }`, tweemaal dezelfde waarde | Beantwoord. v2 vanaf 2.0.26 leest `decision`, ouder leest `reply` |
| `GET /api/session/:sid/form` en `/form/:fid` | – | Open formulieren; de app gebruikt alleen `metadata.kind = "question"` |
| `POST /api/session/:sid/form/:fid/reply` | `{ answer: { "<veld>": waarde of lijst } }` | Beantwoord |
| `DELETE /api/session/:sid/form/:fid` | – | Vraag gesloten; de beurt stopt |
| `GET /api/agent`, `/api/command`, `/api/skill`, `/api/mcp`, `/api/info` | – | Agents, commando's, skills, connecties, versie |
| `GET /api/event` | – | Gebeurtenissen als SSE |

### 7.4 Gebeurtenissen van de engine en van de app

`live/engine.ts` › `createTranslator`. Het voorvoegsel `session.next.` telt als `session.`. Een gebeurtenis van een andere map wordt
genegeerd.

| Van de engine | Naar de store |
|---|---|
| `session.execution.started` | `chat.status` `running` |
| `session.execution.succeeded`, `.interrupted` | `chat.status` `idle`, `history.changed`, sessie opnieuw lezen |
| `session.execution.failed` | `chat.status` `failed`, `history.changed`, sessie opnieuw lezen |
| `session.status`, `session.idle` | `chat.status`; bij `session.idle` ook opnieuw lezen |
| `session.created`, `.renamed`, `.forked`, `.moved`, `.metadata.updated` | Sessie opnieuw lezen, `chat.upserted` |
| `session.revert.*` | Geschiedenis en sessie opnieuw lezen |
| `session.deleted` | `chat.deleted` |
| `permission.asked`, `permission.v2.asked` | `permission.asked`, `chat.status` `waiting` |
| `permission.replied`, `permission.v2.replied` | `permission.resolved`, `chat.status` `running` |
| `form.created` | `question.asked`, `chat.status` `waiting` |
| `form.replied`, `form.cancelled` | `question.resolved`, `chat.status` `running` |
| `session.text.*`, `session.reasoning.*` (`started`, `delta`, `ended`) | Bij `started` eerst `message.upserted` met een leeg bericht van de AI; dan `part.upserted` en `part.delta`; bij `ended` de volledige tekst |
| `session.tool.input.started`, `.input.ended`, `.called`, `.progress`, `.success`, `.failed` | Bij `input.started` eerst `message.upserted` met een leeg bericht van de AI; dan `part.upserted`: `pending`, invoer, `running`, sessie van de subagent, `completed`, `error` |

De store kent 14 soorten: `chat.upserted`, `chat.deleted`, `chat.status`, `message.upserted`, `message.removed`, `part.upserted`,
`part.delta`, `history.changed`, `permission.asked`, `permission.resolved`, `question.asked`, `question.resolved`, `groups.changed`,
`connection`. Geen backend verstuurt `message.removed`; alleen de demo verstuurt `groups.changed`.

### 7.5 Hulpmiddelen van de AI

Dit onderwerp geeft de AI geen eigen hulpmiddel. Het leest de aanroepen van alle andere. Van deze invoer hangt de weergave af:

| Hulpmiddel | Velden die de app leest | Waarvoor |
|---|---|---|
| `read`, `write`, `edit`, `multiedit` | Eerste gevulde van `filePath`, `file_path`, `path`, `filename` | Zin, bron, document |
| `edit` | `oldString` of `old_string`, `newString` of `new_string` | `DiffCard` |
| `patch`, `apply_patch` | `patchText`, `patch` of `diff`, met regels `*** Add File:`, `*** Update File:`, `*** Delete File:`, `*** Move to:` | Bestanden van de stap |
| `bash` (`shell`) | `description`, `command` of `cmd` | Zin |
| `grep`, `search` | `pattern` of `query` | Zin |
| `glob`, `list`, `ls` | `path` of `pattern` | Zin |
| `skill` | `name` of `skill` | Zin |
| `todowrite` | `todos[]` met `content` (de tekst) en `status` (`completed`, `in_progress`, `cancelled`, anders open); de laatste aanroep telt, een punt zonder `content` valt weg | `PlanCard`; de stap zelf is verborgen (OV-01) |
| `task` (`subagent`) | `description` of `prompt`; de sessie van de subagent uit de voortgang | `SubagentCard` |
| `webfetch`, `fetch` | `url` en de uitvoer | Zin, bron |
| `websearch`, `web_search` | `query` of `q` | Zin, bron |
| `execute`, `openwork_execute` | `code`: aanroepen `tools.<dienst>.<actie>(` en `search({ query, namespace })` | Zin over connecties |
| `breinen_brein_lezen` **[VLAG UIT]**, `breinen_persoonlijk_brein_lezen` | `pad`, `brein` | Zin, bron |
| `breinen_brein_zoeken` **[VLAG UIT]**, `breinen_persoonlijk_brein_zoeken` | `vraag`, `brein` | Zin |
| `breinen_persoonlijk_brein_schrijven`, `breinen_persoonlijk_brein_bewerken` | `pad` | Zin |
| `breinen_brein_delen` **[VLAG UIT]** | Alleen of de stap klaar is | Deelvoorstellen verversen |
| `breinen_breinen_lijst` **[VLAG UIT]** | Alleen de naam | Zin "Viewed other projects" |
| `breinen_voorkeur_voorstellen` | Alleen de naam | Zin "Set a preference" |
| `browser_open` | Alleen de naam | Zin "Opened the browser" |
| `browser_act` | Alleen de naam | Zin "Worked in the browser" |
| `browser_observe` | Alleen de naam | Zin "Viewed the web page" |
| `browser_extract` | Alleen de naam | Zin "Collected information from the web page" |
| `browser_tabs` | Alleen de naam | Zin "Viewed the tabs" |
| `browser_handoff` | Alleen de naam | Zin "Handed the browser to you" |
| `openwork_gmail_draft`, `openwork_outlook_draft` | Alleen de naam | Zin "Created a draft in Gmail" of "… in Outlook"; dienst Gmail of Outlook |
| `openwork_drive_upload` | Alleen de naam | Zin "Uploaded a file to Drive"; dienst Google Drive |
| Elke naam die met `drive_` begint | Alleen het voorvoegsel | Zin "Worked with files in Drive"; dienst Drive |
| Elke naam die met `computer_` begint | Alleen het voorvoegsel | Zin "Worked on your computer" |
| Elk ander hulpmiddel met een `_` in de naam | De naam zelf: het deel vóór de eerste `_` is de dienst, de rest de actie. Na `my_` telt de eerste `_` na dat voorvoegsel | Zin "Used <dienst>: <actie>" (FR-043) |

`live/engine.ts` maakt van `shell` `bash` en van `subagent` `task`, zodat er één naam per hulpmiddel is. De zinnen staan in de tabel
bij FR-042 in [spec.md](spec.md) en in `app/copy/tools.ts`.

### 7.6 Vaste zinnen van de app aan de AI

| Aanleiding | Tekst | Verstuurd |
|---|---|---|
| "Continue" na een stop | "Continue where you left off." | Direct |
| "Review again" | "I denied your request for this step: <handeling>. Ask me again, I want to review it." | Direct |
| "Update" | "About “<vraag>”: " | Nee, begin in de composer |
| Bijlagen | Het blok uit §5.4 | Met het bericht |

### 7.7 Herkennen van fouten van een beurt (`live/engine.ts` › `readChatError`)

De eerste treffer telt.

| # | Soort | Herkend aan |
|---|---|---|
| 0 | Geen fout, gestopt | Type `aborted` |
| 1 | `key_missing` | "key_missing", "no key" |
| 2 | `budget_exceeded` | "budget" |
| 3 | `key_rejected` | Status 401 of 403, "key_rejected", "invalid api key", "authentication" |
| 4 | `rate_limited` | Status 429, "rate limit" |
| 5 | `model_unavailable` | "model" met status 404 of 400, "not found" of "invalid model" |
| 6 | `litellm_unreachable` | Status 502, 503 of 504, "litellm_unreachable", "econnrefused", "fetch failed" |
| 7 | `unknown` | Al het andere |

### 7.8 Foutcodes van een verzoek (`app/backend/errors.ts`, `app/copy/server.ts`)

| Code | Zin |
|---|---|
| `skill_permission` | "This skill asks for permission first. Nothing was sent; allow the skill and send again." |
| `skill_denied` | "This skill is not allowed in this project. Nothing was sent." |
| `question_answered` | "This question has already been answered." |
| `team_context_blocked` | "Bonzai couldn't prepare this project safely. Reopen the project and try again." |
| `engine_failed` | "Bonzai could not start. Close Bonzai and open it again." |
| `network` | "The local server is not reachable. Check that Bonzai is still running." |
| Onbekend | De zin van de server als die er een meegeeft, anders "The local server refused this request (error <n>)." |

### 7.9 Afspraken binnen de app

| Afspraak | Waarde | Gebruikt door |
|---|---|---|
| `DRAFT_RESTORED_EVENT` | `bonzaiwork:draft-restored`, detail `{ projectId, chatId }` | Composer leest zijn concept opnieuw |
| `FOCUS_COMPOSER_EVENT` (`lib/shortcuts.ts`) | Geef de composer focus | Voor jou, New session en de projectpagina luisteren ernaar. Het sessiescherm niet: dat geeft de focus zelf via `ComposerHandle` |
| Handvat `ComposerHandle` | `focus()`, `addFiles(files)`, `setText(text)` | Scherm: slepen, "Edit", "Update", na een beslissing |
| Kenmerken | `data-scroller`, `data-open-decision`, `data-role="user"` en `"assistant"`, `data-stuck` | Scrollen, tests, stijl |
| Testids voor de rooktest | `composer-input`, `composer-send` | `scripts/smoke-packaged.mjs`; niet hernoemen |
| Overige testids | `session-view`, `session-title`, `session-menu`, `session-visibility`, `session-archived`, `session-document-toggle`, `session-missing`, `session-load-failed`, `turn-live`, `turn-steps`, `turn-failed-step`, `turn-error`, `turn-delivered`, `turn-footer`, `turn-continue`, `turn-rail`, `chat-announce`, `plan-card`, `diff-card`, `diff-undo`, `subagent-card`, `permission-card`, `permission-allow`, `question-card`, `question-answer`, `decision-line`, `queue-tray`, `queue-row`, `composer`, `composer-dock`, `composer-plus`, `composer-mic`, `composer-stop`, `composer-apps`, `composer-slash-list`, `composer-mention-list`, `composer-park` | Tests |

## 8. Achtergrondwerk en tijden

### 8.1 Verbinding en engine

| Wat | Waarde | Naam en bestand |
|---|---|---|
| Opnieuw verbinden met de stroom | `min(15.000, 500 × 2^min(poging, 5))` ms: 1, 2, 4, 8, 15 s, zonder maximum aan pogingen | `followEvents`, `live/engine.ts` |
| Gewoon verzoek | 30 s | `live/http.ts` |
| Upload van een bijlage | 120 s | `uploadToInbox`, `live/index.ts` |
| Versie van de engine; controle of de server antwoordt | 5 s | `live/engine.ts`; `live/http.ts` |
| Startende engine (503) | De live-backend wacht op `waitForEngine`, hooguit 2 keer per verzoek. Alleen een verbinding zonder `whenStarting` wacht zelf 45 s, met `min(500 × 2^n, 2.000)` ms ertussen; de live-backend zet `whenStarting` altijd | `request`, `STARTING_PATIENCE_MS`, `live/http.ts` |
| Project klaarzetten vóór het versturen | 15 s | `prepare`, `live/brains.ts` |
| Stand van de engine | Elke 1,5 s, per vraag 10 s; fout na 20 s met `lastError`, opgeven na 120 s | `waitForEngine`, `live/index.ts` |
| Lege lijst met commando's opnieuw vragen | Na 250 en 750 ms | `commands`, `live/engine.ts` |
| Geparkeerde projecten | 3 | `PARKED_MAX`, `project/runtime.tsx` |
| Voorlopig bericht herkennen | 15.000 ms | `confirmedBy`, `project/store.ts` |

### 8.2 Scherm en invoer

| Wat | Waarde | Naam en bestand |
|---|---|---|
| Concept opslaan | 250 ms na de laatste toets | `chat/composer.tsx` |
| Uitgesproken stapwissel | Hooguit elke 5.000 ms | `THROTTLE_MS`, `chat/announce.ts` |
| ⏎ na focus door de app | Pas na 300 ms | `SCRIPT_FOCUS_GRACE_MS`, `lib/card-keys.ts` |
| "Copied" | 1.500 ms | `useCopy`, `chat/turn-result.tsx`; `components/prose-html.tsx` |
| Melding | 3,5 s; met knop 6 s; hooguit 3 tegelijk | `ui/toast.tsx` |
| Stip en cursor | 1,3 s en 0,9 s; stil bij minder beweging | `.bw-pulse`, `.bw-streaming`, `app/styles.css` |

### 8.3 Grenzen

| Wat | Waarde | Naam en bestand |
|---|---|---|
| Sessies per pagina, pagina's bij zoeken | 60, 20 | `listSessions`, `live/engine.ts`; `MAX_SEARCH_PAGES`, `chat/chat-view.tsx` |
| Berichten per pagina, pagina's | 200, 20 | `messages`, `live/engine.ts` en `live/index.ts` |
| Bijlage | 25 MB per bestand, 10 per bericht | `MAX_FILE_BYTES`, `addFiles`, `chat/composer.tsx` |
| Upload op de server | 250 MB per formulier, met 1 MB omlijsting; algemeen 10 GB of `OPENWORK_INBOX_MAX_BYTES` | `INBOX_MULTIPART_MAX_BYTES`, `INBOX_MULTIPART_FRAMING_BYTES`, `server/routes/files.ts`; `resolveInboxMaxBytes`, `server/server.ts` |
| Rijen in de lijst met `/` en `@` | 8 | `chat/composer.tsx`; `mentionFiles`, `chat/session-model.ts` |
| Beslissingen per sessie | 40 | `KEEP`, `chat/decision-log.ts` |
| Afgeronde stappen live | 3 | `LIVE_DONE_SHOWN`, `chat/worked-trace.tsx` |
| Kleinste duur in beeld | 1.000 ms | `stepDuration`, `chat/worked-trace.tsx`; `runDuration`, `chat/message-view.tsx` |
| Regels van een wijziging | 14, met 1 regel context per kant | `DIFF_SHOWN`, `diffLines`, `chat/tool-cards.tsx` |
| Afkappen van een zin | Commando 56, zoekvraag 40, webzoekvraag 48, actie uit een script 48, opdracht van een subagent 60 tekens; de actie van een rechtstreeks connectiehulpmiddel wordt niet afgekapt | `truncate`, met de grens per aanroep, `lib/tools.ts` |
| Samenvatting van een bron | Alinea vanaf 12 tekens, hooguit 160; wordt berekend maar niet getoond (§15.5) | `documentSummary`, `chat/session-model.ts` |
| Deel van de naam van een connectie | Minstens 4 letters, zonder `GENERIC_PARTS` | `connectionWords`, `chat/session-model.ts` |
| Opgemaakte teksten bewaard | 200, elk onder 20.000 tekens | `CACHE_LIMIT`, `renderMarkdown`, `lib/markdown.ts` |

### 8.4 Maten van het scherm

| Wat | Waarde | Naam en bestand |
|---|---|---|
| Kop | 52px | `--bw-header-height`, `app/styles.css` |
| Leeskolom | 720px; 780px vanaf 900px; 840px vanaf 1120px werkvlak | `COLUMN`, `chat/chat-view.tsx` |
| Zijmarge | 40px; 18px in een werkvlak smaller dan 520px (`@max-[520px]` is in Tailwind 4 `width < 520px`) | `GUTTER`, idem |
| Vraag of kaart onder de rand | 32px | `QUESTION_OFFSET_PX`, idem |
| Beslissing onder de vaste vraag | 12px | `DECISION_GAP_PX`, idem |
| "Bij het einde" | Minder dan 80px | `atBottom`, idem |
| Vraag plakt | 10px onder de rand | `chat/message-view.tsx` › `UserMessage` |
| Beurtenbalk: huidige vraag | Bovenkant op 60px of hoger; binnen 24px van het einde de laatste | `trackQuestions`, `chat/chat-view.tsx` |
| Paneel naast de sessie | Vanaf 448 + 380 + 22 = 850px werkvlak | `CHAT_MIN_PX`, `PANEL_MIN_PX`, `chat/side-panel.tsx`; `PANEL_CHROME_PX`, `chat/chat-view.tsx` |
| Hoogte logboek van stappen | 280px | `--bw-worked-max-h`, `app/styles.css` |
| Hoogte werkbak | 164px | `chat/queue-tray.tsx` |
| Hoogte van het tekstveld | Tot 40% van het venster | `chat/composer.tsx` |
| Lijst met `/` en `@` | 28rem breed, 20rem hoog | idem |

## 9. De app

### 9.1 Schermen en onderdelen per toestand

| Onderdeel | Leeg | Laden | Fout | Op slot |
|---|---|---|---|---|
| Sessiescherm (`SessionView`) | Geen berichten: alleen het dock, of de losse kaart (RG-03) | `SessionSkeleton`, `aria-busy`, ook tijdens het zoeken | `session-load-failed` of "This session could not be loaded." met "Retry"; `session-missing` | – |
| Kop (`SessionHeader`, `SessionTitle`) | "New session" zonder naam | Alleen het project | Hernoemen mislukt: melding, oude naam | – |
| Vraag (`UserMessage`) | – | Voorlopig: 70% dekking, geen werkbalk | Verzenden mislukt: het bericht verdwijnt | – |
| Antwoord (`AssistantTurn`) | – | `ThinkingLine`, `StreamingTrace`, `Prose` met cursor | `TurnError`, `FailedStep` | – |
| Werkspoor (`WorkedTrace`) | Ontbreekt zonder stappen | Zie `StreamingTrace` | Regel met ✕ en "failed" | – |
| `PlanCard`, `DiffCard`, `SubagentCard` | Ontbreken | `PlanCard` ook live; de andere pas na de beurt | Mislukte subagent: geen "Done", fout als stap erboven | – |
| `TurnFooter` | Ontbreekt zonder tekst en zonder keuze van model | Ontbreekt tijdens de beurt | Klembord mislukt: niets zichtbaars | – |
| `Composer` | Tekst per toestand (tabel bij FR-093) | Draaiende verzendknop; zonder open sessie alleen-lezen | Invoer terug en melding | Zonder key: `KeyBlocked` en `KeyLink`; bij een open beslissing uit |
| Lijst met `/` | "No skills in this project" | Zelfde tekst tot de lijst er is (afgeleid) | Idem (afgeleid) | `/delen` met slot en "Add team knowledge" **[VLAG UIT]** |
| Lijst met `@` | "No files found" | Idem (afgeleid) | Idem (afgeleid) | – |
| Microfoon | – | – | – | **[OP SLOT]** altijd, met uitleg |
| `AppChips` | Ontbreken zonder genoemde connectie | "<naam> is connecting" | "Sign in to <naam> in this project's connections" | Uitgezet: doorgestreept |
| `QueueTray` | Tekst per tabblad (FR-133); geheel weg als niets loopt en niets wacht | – | – | "Send now" uit zonder beurt of bij een beslissing |
| `PermissionCard`, `QuestionCard` | – | Knoppen uit | Fout in de kaart, kaart blijft | "Confirm" uit tot elk veld een antwoord heeft |
| `TurnRail` | Weg onder twee vragen | – | – | Weg in een werkvlak smaller dan 520px |

### 9.2 Hoe de grote onderdelen in elkaar zitten

**`SessionView`** rekent bij elke wijziging uit: `messages` (met teamkennis uit zonder teamstappen), `visible` (tot het punt van
terugdraaien), `items` (vraag of beurt; `toItems` voegt opeenvolgende berichten van de AI samen), `exchanges` (vraag met antwoord),
`running`, `liveTurn` en `model`. Het model is de keuze op het apparaat, anders dat van de sessie, anders het startmodel.

**`AssistantTurn`** verdeelt de beurt met `segmentsOf` in reeksen stappen en stukken tekst. Na de beurt staat onder een reeks, in deze
volgorde: de regel "Worked" met bronnen, de niet herstelde fouten, het plan (alleen na de eerste reeks; is er geen reeks, dan bovenaan
het antwoord), de wijzigingen, de subagents. Onder de beurt: de fout, de gemaakte of gewijzigde bestanden, de voet.

**`Composer`** heeft deze eigenschappen:

| Eigenschap | Betekenis |
|---|---|
| `project`, `chatId` | Waar het bericht heen gaat; `chatId` leeg is "nog geen sessie" |
| `running`, `decisionPending` | De sessie is bezig; `false`, `"permission"` of `"question"` |
| `model`, `models`, `onModelChange` | De modelpil; zonder de laatste twee ontbreekt hij |
| `onSubmit` | Geeft `true` of `false`. Bij `false` of een fout komt de invoer terug |
| `onStop`, `onQueue` | Stoppen; wachtrij. Zonder `onQueue` stuurt ⏎ tijdens een beurt bij |
| `blocked` | Reden dat er niets kan, onder het veld |
| `keepUntilSent` | De tekst blijft staan tot `onSubmit` klaar is: er is nog geen sessie om hem in te tonen |
| `autoFocus` | Focus bij binnenkomst, alleen bij een muis of trackpad (`pointer: fine`). Het sessiescherm geeft hem altijd mee, New session vanaf 640px (`SMALL_UP`), Voor jou niet. De projectpagina geeft `false` en zet de focus zelf in `project-home.tsx`, met dezelfde voorwaarden en alleen als er geen beslissing van het project wacht (FR-196) |
| `placeholder`, `size`, `leading` | Weergave per pagina; `leading` is de projectpil |
| `onPark` | Dode weg: geen scherm geeft hem mee (§15.5) |

Een lijst met `/` geldt als de hele tekst voldoet aan `/^\/([^\s]*)$/`; een lijst met `@` als vlak voor de cursor
`/(^|\s)@([^\s@]*)$/` past (`mentionAt`). `dismissed` houdt een gesloten lijst dicht tot het woord weg is.

**`lib/tools.ts`** heeft deze regels, in volgorde van gebruik:

1. `isTurnStep`: telt deze stap? Nadenken telt met tekst of zolang het loopt; een hulpmiddel als `isVisibleTool` waar is. Verborgen:
   `todowrite`, `todoread`, `invalid`, `openwork_context`, `openwork_query`, `question`, en het lezen van systeembestanden van
   teamkennis (`isTeamSystemFile`).
2. `describeTool`: de zin, het object, en de dienst. Verleden tijd bij `completed` en `error`.
3. `serviceName`: naam van een dienst. Eerst valt `my_` weg (`PERSONAL_CONNECTION_PREFIX`), dan de naam uit de build
   (`lib/service-labels.ts`), dan een vaste tabel, dan de naam met een hoofdletter.
4. `isStoppedStep` (fouttekst begint met `gestopt`, `aborted`, `interrupted`, `cancel`), `isDeclinedStep` (`geweigerd`, `denied`,
   `rejected`), `isFailedStep` (elke andere fout).
5. `unresolvedFailures`: mislukt en niet hersteld. Hersteld is een mislukte wijziging waarvan alle bestanden later in de beurt wel
   gewijzigd zijn; zonder bekend bestand nooit.
6. `stepFixKind`: de oorzaak, eerste treffer wint:

   | # | Oorzaak | Herkend aan |
   |---|---|---|
   | 1 | `locked` | wachtwoord, password, encrypted, beveiligd, het hele woord "locked" |
   | 2 | `missing` | ENOENT, not found, no such file, bestaat niet, niet gevonden |
   | 3 | `access` | EACCES, EPERM, permission denied, geen toegang, not permitted |
   | 4 | `signIn` | unauthorized, 401, 403, token expired of invalid, sign in, inloggen, authenticat |
   | 5 | `timeout` | timeout, ETIMEDOUT, ECONNRESET, ECONNREFUSED, unreachable, niet bereikbaar |
   | 6 | `tooLarge` | too large, te groot, exceeds, limit exceeded, context length |

   "locked" is een heel woord, omdat de engine een stap weigert met "Blocked by configuration policy".

**Opmaak en links.** `renderMarkdown` maakt HTML met `marked` en schoont op met DOMPurify: geen `style`, `form`, `input`, `button`,
`iframe`, `img` en geen kenmerk `style`. Het adres van een weblink gaat van het anker af naar `data-external-href`, omdat de
desktopshell klikken op https-ankers naar een browserpaneel stuurt dat Bonzai niet heeft. `components/prose-html.tsx` vangt de klik
en opent het adres met `desktop.openUrl`. `components/external-link.tsx` is om dezelfde reden een knop.

**Kaarten.** `cardKeys` hangt aan het element van de kaart, nooit aan het venster. `focusCard` onthoudt dat de app de focus gaf;
`ownCardFocus`, bij een druk op de kaart, wist dat. Esc telt pas daarna, behalve met `escapeSafe` (de deelvraag).

### 9.3 Capabilities

| Capability | Invloed op dit scherm |
|---|---|
| `teamKnowledge` **[VLAG UIT]** | Zie §10 |
| `brains` | Uit: geen `brains.prepare` vóór het versturen |
| `harness` | Aan en agent `agent` bestaat: die antwoordt. Anders de standaard van de engine |
| `routines` | "Turn this into a routine" |
| `usage`, `contentSearch` | Geen invloed op dit scherm |

### 9.4 Querysleutels

De berichten staan niet in TanStack Query, maar in de store: tijdens het schrijven verandert er zo alleen iets kleins (commentaar in
`project/store.ts`).

| Sleutel | Wat | Vers |
|---|---|---|
| `["composer", projectId, "entries"]` | Lijst met `/`; met teamkennis uit een eigen sleutel met `"personal-only"` erachter | 60 s |
| `["config", projectId, "files"]` | Lijst met `@` | 15 s |
| `["config", projectId, "connections"]` | `AppChips` | 60 s |
| `["composer", projectId, "agents"]` | `useSessionAgent` | 5 minuten |
| `["status"]` | Key, modellen | 30 s |
| `["brain-shares"]` | Deelvoorstellen; ververst zodra de AI er een klaarzet **[VLAG UIT]** | Zie teamkennis |
| `keys.allSessions`, `keys.recent`, `keys.attention`, `keys.summaries` | Lijsten buiten dit scherm; `useRefreshSessions` maakt ze ongeldig (`SESSION_LIST_KEYS`) | Zie [sessies](../sessies/spec.md) |

`useMirrorSession` schrijft elke wijziging van de open sessie in de sessielijst van het project, zodat de zijbalk niet op de volgende
ronde wacht.

### 9.5 Wat op het apparaat staat

Zie §5.1. Niets daarvan gaat naar een ander apparaat: concept, beslissingen, modelkeuze en mislukte sessies horen bij deze computer.

### 9.6 De demo **[DEMO]**

`demo/index.ts` en `demo/replies.ts` spelen hetzelfde contract na, zonder server en zonder model.

| Onderwerp | Demo |
|---|---|
| Antwoord | `replies.ts` kiest een verhaal op trefwoorden: delen, samenvoegen, een ander project raadplegen ("retour" of "#brein"), offerte, mail, onderzoek, samenvatten, een plan, of een gewoon antwoord |
| Fouten oproepen | "#budget" of "budget op" geeft `budget_exceeded`; "#fout" geeft `litellm_unreachable` |
| Tempo | Begin na 450 ms; 3 woorden per 28 tot 58 ms; lezen 30 tot 60 ms, schrijven 240 tot 480 ms |
| Kaarten | Een mail geeft een vraag, een schrijfstap een toestemming. "Always allow" geldt per project en actie, in het geheugen, en is er altijd. In de stand "run-everything" vraagt de demo niets |
| Stoppen en weigeren | Fouttekst "Gestopt" en "Geweigerd" |
| Kopie | Heet "Kopie van <naam>" |
| Terugdraaien | Verbergt berichten; bestanden blijven zoals ze zijn. Een nieuw bericht gooit het verborgen deel weg |
| Bijlage | Komt als `inbox/<naam>` in de lijst met bestanden; de inhoud wordt niet gelezen |
| Bericht tijdens een beurt | Breekt de lopende beurt af in plaats van bij te sturen |
| Voorbeeldsessie | Eén sessie heeft een takenlijst, een wijziging en een subagent (`demo/seed.ts`) |
| Taal | De nagespeelde AI schrijft Nederlands |

Leid live-gedrag nooit af uit de demo: teamkennis staat daar aan, en sessies in de root van My agent speelt de demo niet na.

## 10. Schakelaars en koppelpunten

### 10.1 Schakelaars

| Schakelaar | Standaard | Uit | Aan |
|---|---|---|---|
| `bonzaiworkTeamKnowledge` | Uit; demo aan | Teamstappen, teamtoestemmingen, de deelvraag en wachtende deelopdrachten zijn verborgen; `/delen` en `/share` ontbreken en gaan niet weg; een teamtoestemming geven weigert de backend, weigeren kan wel | Deelkaart in de sessie, `/delen` in de lijst (met slot zonder teamkennis), "Share with team…" in het menu |
| `bonzaiworkRootChats` | Uit; de demo kent de vlag niet | Een sessie draait in de map van het project | Alleen zonder teamkennis en niet op Windows: een nieuwe sessie van een project draait in de root van My agent. `attachmentToolPath` geeft het pad van een bijlage dan vanaf die root. `projectRelativePath` hangt niet van de vlag af: een relatief pad dat met `10 Projects/<map>/` van het project begint, is altijd een bestand van het project. Zie [project-chat-root](../project-chat-root/spec.md) |
| `bonzaiworkPersonalConnections` | Uit; demo aan | Er zijn geen hulpmiddelen met `my_` vooraan | Ze heten naar hun eigen naam. Zie [personal-connections](../personal-connections/spec.md) |
| `bonzaiworkPersonalRemote` | Uit; demo aan | Geen regel over bewaren onder de laatste beurt | In een sessie van My agent met eigen opslag online staat `BrainTurnLine` onder de laatste beurt (FR-195). Zie [my-agent-opslag](../my-agent-opslag/spec.md) |

De filters voor "uit" zijn zelf live gedrag, en staan op twee plekken: in de live-backend (berichten, gebeurtenissen, verzoeken) en
in het scherm. Zo tonen ook gegevens van vóór het uitzetten niets van teamkennis.

Het scherm zelf, de wachtrij, de kaarten en het werkspoor hebben **geen schakelaar** (V3-1). Terugdraaien van een fout daarin kan
alleen met een nieuwe release. Een herbouw volgens `AGENTS.md` zet nieuw zichtbaar gedrag wel achter een vlag.

### 10.2 Koppelpunten met andere onderwerpen

| Onderwerp | Wat het geeft of krijgt | Waar |
|---|---|---|
| [sessies](../sessies/spec.md) | Sessiemenu en Session info; krijgt `useMirrorSession` en `useRefreshSessions` | `chat/chat-actions.tsx`, `session-info.tsx`, `session-cache.ts` |
| [modellen](../modellen/spec.md) | Modelpil, `choosableModels`, `fitChoice`, `startModel` | `chat/model-picker.tsx`, `starred-models.ts`, `app/backend/models.ts` |
| [documentpaneel](../documentpaneel/spec.md) | Paneel, `DocumentCard`, `useOpenLink`, `ProjectFileLinks` | `chat/document-panel.tsx`, `file-link.tsx`, `side-panel.tsx`, `sidecar.tsx` |
| [teamkennis](../teamkennis/spec.md) | `ChatShareCard`, `useShareLines`, `useShareCommand`; krijgt `onShareCard` voor het scrollen | `app/features/brain/`, `chat/share-command.ts` |
| [my-agent](../my-agent/spec.md) | `BrainCards` boven de composer, één tegelijk: eerst de beslissing over het brein van het project zelf, dan het oudste open voorstel (voorkeur, of een wijziging in `USER.md` of `SOUL.md`). Wijkt voor een open beslissing van de engine. Zolang de eerste openstaat, is er geen deelkaart (`useChatShare`, B11) | `app/features/brain/cards.tsx` |
| [my-agent-opslag](../my-agent-opslag/spec.md) | `BrainTurnLine` onder de laatste beurt, als de sessie niet loopt **[VLAG UIT]** | `app/features/brain/turn-line.tsx` |
| [voor-jou](../voor-jou/spec.md) | Gebruikt `Composer`, `PermissionCard`, `QuestionCard`, `startSession` | `app/features/home/` |
| [projecten](../projecten/spec.md) | Projectpagina met composer; "Connect Bonzai Key" leidt naar de instellingen | `chat/project-home.tsx` |
| [routines](../routines/spec.md) | Editor met de tekst van de vraag; het model van de sessie alleen als het van het startmodel van het project afwijkt, anders leeg | `routineFrom` in `chat/chat-view.tsx` |
| [connecties](../connecties/spec.md) | Stand per connectie voor de chips | `chat/app-chips.tsx` |
| [werkwijzen-en-skills](../werkwijzen-en-skills/spec.md) | Namen en uitleg (`methodName`, `methodAbout`), agent `agent` | `app/features/brain/harness-model.ts` |
| [engine-en-toegang](../engine-en-toegang/spec.md) | Starten van de engine, regels voor toestemming; `BrainPermissionCard` **[VLAG UIT]** | `server/engine-v2-preview.ts`; `app/features/brain/brain-permission.tsx` |
| [app-shell](../app-shell/spec.md) | Adres `#/p/<projectId>/c/<chatId>`, tabbladen, sneltoetsen | `lib/router.ts` |

## 11. Ontwerpkeuzes en wat niet gekozen is

| Keuze | Waarom | Niet gekozen, en waarom | Bron |
|---|---|---|---|
| Alleen OpenCode v2, via `/opencode2` | De afdwinging van LiteLLM als enige provider zit in de regels van v2 | v1 via `/opencode`: dwingt de provider niet af | [alleen engine v2](../../kennisbank/knowledge/besluiten/platform/alleen-engine-v2.md) |
| Eigen database voor v2 | Anders toont de app sessies uit een losse installatie van OpenCode, en zet ze die om | `OPENCODE_DB` voor het hele proces: v1 kan dat bestand niet openen | [eigen v2-geschiedenis](../../kennisbank/knowledge/besluiten/platform/eigen-v2-geschiedenis.md) |
| Gebeurtenissen zijn hints, de geschiedenis is de waarheid | De stroom herhaalt niets na een onderbreking | Alleen op de stroom vertrouwen: gemiste stukjes blijven dan weg (afgeleid) | Commentaar in `live/engine.ts` en `project/store.ts` |
| Live-toestand in een eigen store | Elk stukje tekst is een kleine wijziging | Alles in TanStack Query | Commentaar in `project/store.ts` |
| Eén regel voor welke stap telt | Tonen, tellen en uitspreken lopen anders uiteen | – | `lib/tools.ts` › `isTurnStep`; `chat/announce.test.ts` |
| Bronnen afgeleid uit stappen, per reeks | De server kent geen bronnen; ze staan bij het werk waar ze uit komen | Een apart tabblad met bronnen (v2), vervallen in v3 | [`ui-v3.md`](../../ui-v3.md) stap 4b; [`ontbrekende-server-routes.md`](../../ontbrekende-server-routes.md) |
| Eerst een gewone zin, techniek erachter | Gebruikers zijn niet technisch | Namen van hulpmiddelen, parameters en exitcodes in beeld, zoals het ontwerp toonde | V3-3 |
| Undo draait alles na een punt terug, en zegt dat vooraf | De engine draait per bericht terug | Eén wijziging terugdraaien: de engine kan het niet | [V3-9](../../kennisbank/knowledge/besluiten/functies/sessie-acties-op-de-engine.md) |
| Terugkomen op een beslissing met een nieuw bericht | De engine draait een antwoord niet terug en houdt niets bij om een kaart uit te herbouwen | Een echte ongedaan-maken op de kaart | V3-9 |
| "Always allow" alleen met een bekend bereik, voor het project | De gebruiker moet weten wat er voortaan mag | De knop altijd tonen | V3-9; `readPermission` |
| Eén agent, geen keuze | Het project bepaalt alleen context en key | Een keuze van agent in de composer (v2) | [V3-5](../../kennisbank/knowledge/besluiten/functies/een-agent.md) |
| ⏎ zet in de wachtrij, ⌘⏎ stuurt bij | Volgt het ontwerpsysteem; verdere reden niet vastgelegd | v2: ⏎ stuurde bij, ⌘⏎ na afloop | `ui-v3.md`, "De wachtrij" |
| Wachtrij in het geheugen van de app | Reden niet vastgelegd | Bewaren op het apparaat of in de engine: niet beschreven | `chat/queue.ts` |
| Een kaart staat in de sessie, aan het eind van het antwoord | Een lange kaart lees je door de pagina te scrollen (`S4`) | In een vast vak boven de composer: een lange kaart kreeg een eigen scrollbalk | [P33](../../kennisbank/knowledge/besluiten/breinen/deelkaart-in-de-chat.md), voor de deelkaart; `DESIGN.md` `S4` |
| De knop op een vraag heet "Stop" | Sluiten stopt de beurt, gemeten op de engine | "Overslaan": wekte de verwachting dat de AI verder ging | G1; `chat/question-card.test.tsx` |
| Esc telt niet na focus door de app | Weigeren is niet terug te draaien | Undo op "geweigerd": de engine kan het niet | [`ui-ux-overhaul-stand.md`](../../ui-ux-overhaul-stand.md), `P8` |
| Alleen het eigen scrollvak verplaatsen | `scrollIntoView` schoof ook de kop en de pagina weg, en die kwamen niet terug | `scrollIntoView` | V1, ronde 4 |
| Geen "Jump to latest" over de deelkaart | De knop ving klikken op tekst van de kaart | De knop ergens anders zetten | V7, ronde 4 |
| Een fout staat op haar plek, een toast bevestigt alleen | Een fout die vanzelf verdwijnt, neemt haar oplossing mee | Een rode toast; elke fout bij haar knop: een menu dat sluit heeft geen plek | [fouten op hun plek](../../kennisbank/knowledge/besluiten/functies/fouten-op-hun-plek.md) |
| Tekst is 16px, ook tijdens het schrijven | Anders verspringt alles aan het einde | 15,5px tijdens het schrijven, zoals het ontwerp | V3-13 |
| Microfoon zichtbaar maar uit | Dicteren komt later, mogelijk met een lokaal model | Nu al een route voor transcriptie | [V2-5](../../kennisbank/knowledge/besluiten/functies/microfoon-is-dicteren.md) |
| Bijlagen als bestand in de projectmap, met pad in de tekst | De hulpmiddelen van de AI lezen een pad; het is de vorm van OpenWork | De inhoud meesturen in het bericht: niet beschreven | Commentaar in `live/prompt.ts` |
| Geen schakelaar voor het scherm | v3 vervangt v2 in één keer | Een vlag volgens `AGENTS.md` | V3-1, [ontwerpsysteem leidend](../../kennisbank/knowledge/besluiten/platform/ontwerpsysteem-leidend.md) |
| 25 MB, 10 bijlagen, 8 rijen, 40 beslissingen, 14 regels, 3 stappen, 3 projecten, 15 s, 80px | Reden niet vastgelegd | – | De code |

## 12. Verschillen tussen documentatie en code

De verschillen die de gebruiker raken staan in [spec.md](spec.md) §13 (K1 tot en met K22; K18 is vervallen). Voor wie bouwt komen deze erbij:

| Bron | Zegt | De code |
|---|---|---|
| `frontend-contract.md` §5.4 | `session.promptAsync`, keuze van agent, sidecar | `/prompt` met `delivery: "steer"`, geen keuze, een paneel |
| Kop van `app/copy.ts`, commentaar in `lib/tools.ts` | Teksten zijn Nederlands | Alle schermteksten zijn Engels |
| Commentaar in `chat/chat-view.tsx`, `chat/composer.tsx`, `chat/first-message.ts` | "Vandaag", "Voor jou", "Opnieuw", "Naar nieuwste bericht", "Gestopt door jou" | De app heeft daar Engelse tekst |
| Commentaar bij `stored` in `chat/chat-view.tsx` | Het model kies je in het menu ··· | In de composer |
| Commentaar in `lib/markdown.ts` | Groeiende tekst komt niet in de cache | Alles onder 20.000 tekens komt erin |
| Commentaar bij de wachtrij in `chat/chat-view.tsx` | Eén bericht per beurt | Waarschijnlijk meer vlak na elkaar (BG-05) |
| `ontbrekende-server-routes.md` | Een sessie op id is op te vragen | De route bestaat en de live-backend gebruikt haar, maar het scherm bladert door de lijst |
| `ui-app.md` | Nederlandse schermnamen | Engelse |
| README van de app | De kaart staat boven de composer | Aan het eind van het laatste antwoord |

**Niet gebouwd uit het ontwerpsysteem** **[VOORSTEL]**: fasen in het werkspoor, "Retry" op één stap, `CommandPart`, `FileOutputCard`,
`MediaCard` met viewer, `CompactionDivider`, `EmptySession`, en de bestandsnaam boven een codeblok.

## 13. Tests en metingen

**De tests zijn voor deze specificatie niet opnieuw gedraaid.** De tabel zegt wat ze volgens hun tekst bewijzen, niet dat ze op de
peildatum slaagden.

Draaien, vanuit de hoofdmap van de repository:

```bash
pnpm --dir apps/bonzaiwork test                                   # alles
pnpm --dir apps/bonzaiwork exec vitest run src/features/chat      # dit scherm
pnpm --dir apps/bonzaiwork exec vitest run src/backend/live       # verbinding met de engine
pnpm --dir apps/bonzaiwork typecheck
```

### 13.1 Wat elk testbestand bewijst

| Bestand | Bewijst |
|---|---|
| `chat/chat-view.test.tsx` | Nooit `scrollIntoView` (V1); openen bij de deelkaart in beide laadvolgordes (V4, Y3) en anders bij de laatste vraag (Y4); een verstuurde vraag volgen (Y5); de deelkaart direct na het antwoord op de deelvraag (U1); geen focus door de kaart bij openen (Y2); "Jump to latest" bij de kaart (V7); de deelregel onder de juiste beurt, niet na terugdraaien (V5); een kaart in een korte sessie, scrollen vóór het laden, focus naar de composer (A52); "Review again" stuurt een bericht (V3-9) |
| `chat/composer.test.tsx` | `/delen` op slot met reden en weg (A40); niet op My agent; met teamkennis uit is een deelopdracht niet te versturen; `/delen` met één keer kiezen (A51) |
| `chat/question-card.test.tsx` | "Stop" sluit de vraag (G1); "Do not share" (A43); Esc op de deelvraag, ook uit het eigen antwoord (A51) |
| `chat/first-message.test.ts` | Sessie maken, project onthouden, openen; concept `nieuw` alleen wissen uit een composer; `false` als de sessie niet te maken is |
| `chat/announce.test.ts` | De uitgesproken telling is dezelfde als op het scherm |
| `chat/session-model.test.ts` | Titels, samenvatting, geschreven documenten, bronnen, `@`, modelkeuze lezen, connecties in de tekst |
| `chat/tool-cards.test.ts` | Regels van een wijziging, welke stap een wijzigingskaart krijgt, laatste takenlijst |
| `chat/session-cache.test.ts` | Spiegelen van de open sessie in de lijsten (hoort bij sessies) |
| `lib/tools.test.ts` | Zinnen voor connecties in een script, persoonlijke connecties, verborgen systeembestanden, deelvoorstel |
| `lib/tools.outcome.test.ts` | Gestopt tegenover mislukt, raad per oorzaak, gewijzigde bestanden, patches, herstelde wijziging |
| `lib/markdown.test.ts` | Halve opmaak sluiten; welke adressen naar buiten mogen |
| `lib/file-links.test.ts` | Welke links in het paneel openen; pad binnen het project, ook vanuit de root van My agent |
| `components/prose-html.test.tsx` | Eén kopieerknop per codeblok, geen tijdens het schrijven |
| `live/engine.test.ts` | Berichten lezen, fouten herkennen, tekst en stappen uit de stroom, toestemming en vraag, andere mappen negeren, waar een sessie draait, effort |
| `live/prompt.test.ts` | Bijlagen heen en terug, geplakte tekst, pad per map |
| `live/index.test.ts` | `team_context_blocked` stopt vóór de engine; met teamkennis uit geen teamroutes; de rest hoort bij projecten |
| `live/http.test.ts` | Zinnen bij codes, wachten op een startende engine, 404 |
| `app/backend/knowledge.test.ts` | Hoort bij teamkennis en My agent: een mislukte lokale geschiedenis blijft zichtbaar, een dagplan met verborgen teamtaken niet. De regels die dit scherm filteren toetst het niet |
| `demo/index.test.ts` | Een beantwoord punt verdwijnt uit wat op de gebruiker wacht |
| `apps/bonzaiwork/scripts/smoke-packaged.mjs` | In de verpakte app wordt het veld bruikbaar (60 s), gaat een bericht weg en komt het antwoord (120 s). Vraagt een verpakte build; zie [desktop-en-verpakking](../desktop-en-verpakking/spec.md) |

### 13.2 Wat niet getoetst is

- `project/store.ts`: herladen, voorlopige berichten, volgorde van gebeurtenissen. `project/runtime.tsx`: parkeren.
- `followEvents`: opnieuw verbinden. `waitForEngine`: de tijden.
- Wachtrij en werkbak, inclusief een bericht dat niet weggaat (BG-01) en twee berichten achter elkaar (BG-05).
- Concept opslaan, 25 MB en 10 bestanden, plakken en slepen.
- De 300 ms voor ⏎, en de toetsen en de knoppen "Allow" en "Always allow" van de toestemmingskaart ("Deny" loopt mee in
  `chat-view.test.tsx`).
- `sendFirstMessage` als het versturen mislukt, en "Resend".
- De volgorde van de kaarten boven de composer, en focus bij binnenkomst.
- Hernoemen, kopie, "Retry", ander model, terugdraaien en herstellen.
- Het tekenen van werkspoor, voet, beurtenbalk en fouten; het verbod op elementen in de opmaak.
- `AppChips` als onderdeel; `decision-log.ts`.

**[NIET GEMETEN]**: gedrag tegen een echte engine 2.2.6 (woorden voor gestopt en geweigerd, takenlijst, commando als tekst), het
scrollen in een echte browser (de tests bootsen maten na), schermlezers, macOS en Windows, en heel lange sessies.

## 14. Code-kaart en herleidbaarheid

### 14.1 Waar wat staat

**Het scherm**

| Bestand | Wat |
|---|---|
| `chat/chat-view.tsx` | `SessionView` (ook als `ChatView`): kop, sessie, scrolldoel, acties, wachtrij legen, plaats van kaarten |
| `project/project-page.tsx`, `lib/router.ts` | Toont `SessionView` per sessie (`key={chatId}`); adressen |
| `chat/message-view.tsx` | `UserMessage`, `AssistantTurn`, `Prose`, `TurnError`, `FailedStep` |
| `chat/worked-trace.tsx` | `ThinkingLine`, `StreamingTrace`, `WorkedTrace`, bronchips, ruwe gegevens |
| `chat/tool-cards.tsx` | `PlanCard`, `DiffCard`, `SubagentCard`, `latestPlan`, `editOf`, `diffLines` |
| `chat/turn-result.tsx` | `TurnFooter`, `CopyButton`, `useCopy` |
| `chat/turn-rail.tsx` | `TurnRail` |
| `chat/announce.ts` | `turnSentence`, `useTurnAnnouncement` |
| `chat/blocked.tsx` | `chatBlocked`, `KeyBlocked`, `KeyLink` |
| `chat/session-model.ts` | Bronnen, geschreven documenten, `@`, connecties in de tekst, modelkeuze |
| `lib/scroller.ts` | `scrollToTop`, `inView` |
| `lib/markdown.ts`, `components/prose-html.tsx`, `components/external-link.tsx` | Opmaak, opschonen, links, kopieerknop |

**Invoer en kaarten**

| Bestand | Wat |
|---|---|
| `chat/composer.tsx` | `Composer`, `ComposerHandle`, `ComposerSubmit` |
| `chat/app-chips.tsx` | `AppChips` |
| `chat/queue.ts`, `chat/queue-tray.tsx` | `useQueue`, `useSessionQueue`; `QueueTray` |
| `chat/first-message.ts` | `startSession`, `sendFirstMessage`, `useStartModel`, `draftKey` |
| `chat/interaction-cards.tsx` | `PermissionCard`, `QuestionCard`, `DecisionLine`, `permissionState`, `permissionLabel` |
| `chat/decision-log.ts` | `useDecisionLog` |
| `lib/card-keys.ts` | `cardKeys`, `focusCard`, `ownCardFocus` |
| `ui/callout.tsx`, `ui/radio-cards.tsx`, `ui/failure.tsx`, `ui/toast.tsx`, `ui/disclosure.tsx` | Kaart, keuzerijen, melding, bevestiging, uitklappen |
| `app/features/home/home-composer.tsx`, `attention-cards.tsx`, `attention-section.tsx` | Dezelfde composer en kaarten op Voor jou |
| `app/features/sessions/new-session-page.tsx`, `chat/project-home.tsx` | Dezelfde composer op New session en de projectpagina |
| `app/features/recordings/recording-detail-page.tsx`, `app/features/today/today-sections.tsx` | Starten een sessie met `sendFirstMessage` |
| `app/features/brain/turn-line.tsx` | `BrainTurnLine` **[VLAG UIT]**, met `turn-line.test.tsx` |
| `app/features/brain/cards.tsx`, `app/features/brain/brain-permission.tsx` | `BrainCards`, `ChatShareCard`; `BrainPermissionCard` |

**Stappen, toestand en verbinding**

| Bestand | Wat |
|---|---|
| `lib/tools.ts`, `app/copy/tools.ts` | Zinnen, zichtbaarheid, afloop, raad |
| `lib/pick.ts`, `lib/service-labels.ts` | Veilig opzoeken; namen van connecties uit de build |
| `lib/file-links.ts` | `markdownLinkTarget`, `projectRelativePath` |
| `lib/format.ts`, `lib/errors.ts`, `lib/storage.ts`, `lib/shortcuts.ts` | Duur en grootte, foutzinnen, localStorage, sneltoetsen |
| `project/store.ts`, `project/runtime.tsx` | Store per project; vasthouden en parkeren |
| `app/backend/types.ts` | Het contract |
| `app/backend/queries.ts`, `app/backend/models.ts` | Querysleutels, `useSessionAgent`, `useComposerEntries`, startmodel |
| `app/backend/errors.ts` | Codes en `BackendError` |
| `app/backend/knowledge.ts`, `knowledge-backend.ts` | Regels voor teamkennis uit |
| `live/index.ts` | Live-backend: versturen, stoppen, verzoeken, `subscribe`, starten van de engine |
| `live/engine.ts` | Client, vertaler, `followEvents`, `readChatError` |
| `live/prompt.ts`, `live/http.ts`, `live/read.ts`, `live/desktop.ts` | Tekst van een bericht, verzoeken, veilig lezen, adres en token |
| `demo/index.ts`, `demo/replies.ts`, `demo/seed.ts`, `demo/seeded-chats.ts` | De demo **[DEMO]** |
| `server/server.ts`, `server/engine-v2-preview.ts`, `server/routes/files.ts` | Doorgeven, engine starten, inbox (upstream) |
| `constants.json` | Versies van de engine |

**Teksten en stijl**: `app/copy.ts` (`chat`, `permission`, `question`, `attention`, `errors.chat`), `app/copy/session.ts`,
`app/copy/server.ts`, `app/copy/home.ts`, `app/copy/shell.ts`, `app/copy/project.ts`, `app/styles.css` (`bw-prose-lg`,
`bw-streaming`, `bw-pulse`, `bw-code-copy`).

**Tests en scripts**: alle bestanden uit §13.1.

**In dezelfde map, maar van een ander onderwerp**: `chat/chat-actions.tsx`, `chat-list.tsx`, `session-info.tsx`, `session-cache.ts`
en `session-cache.test.ts` ([sessies](../sessies/spec.md)); `model-picker.tsx`, `model-picker.test.tsx`, `starred-models.ts`
([modellen](../modellen/spec.md)); `document-panel.tsx`, `document-panel.test.tsx`, `file-link.tsx`, `file-link.test.ts`,
`side-panel.tsx`, `sidecar.tsx` ([documentpaneel](../documentpaneel/spec.md)); `project-home.tsx`, `project-home.test.tsx`
([projecten](../projecten/spec.md)); `share-command.ts` ([teamkennis](../teamkennis/spec.md)).

### 14.2 Van eis naar code en test

"Geen" betekent: geen geautomatiseerde test gevonden.

| Eisen | Code | Test |
|---|---|---|
| FR-001 | `project/project-page.tsx` (`key`), `lib/router.ts` | Geen |
| FR-002 tot en met FR-004 | `chat/chat-view.tsx` › `searching`, `closeTab`; `project/store.ts` › `loadMore`, `reload`, `ensureMessages` | Geen |
| FR-005 tot en met FR-010 | `chat/chat-view.tsx` › `SessionHeader`, `SessionTitle`, `ProjectCrumb`; `chat/session-cache.ts`; `live/engine.ts` › `readSession` | `session-cache.test.ts` voor de lijsten |
| FR-011 tot en met FR-013 | `chat/chat-view.tsx`; `latestDocument` in `chat/session-model.ts` | Geen |
| FR-014 tot en met FR-019 | `chat/chat-view.tsx` › `COLUMN`, `GUTTER`, `dockHeight`, `areaWidth`; `chat/side-panel.tsx` | Geen |
| FR-020 tot en met FR-027 | `chat/message-view.tsx` › `UserMessage`; `chat/turn-result.tsx` › `CopyButton`; `project/store.ts` › `isOptimistic` | Geen |
| FR-028 tot en met FR-030 | `chat/chat-view.tsx` › `toItems`; `chat/message-view.tsx` › `segmentsOf`, `Prose` | Geen |
| FR-031 | `lib/markdown.ts` › `closeOpenMarkdown` | `lib/markdown.test.ts` |
| FR-032 | `lib/markdown.ts` › `renderMarkdown` | Geen voor het verbod zelf |
| FR-033 | `components/prose-html.tsx` | `prose-html.test.tsx` |
| FR-034 tot en met FR-036 | `lib/markdown.ts` › `externalLinkHref`; `lib/file-links.ts` › `markdownLinkTarget`; `chat/file-link.tsx`; `components/prose-html.tsx` | `lib/markdown.test.ts`, `lib/file-links.test.ts` |
| FR-037 | `chat/session-model.ts` › `deliveredDocuments`; `lib/tools.ts` › `CHANGE_TOOLS`, `touchedFiles`; `chat/message-view.tsx` | `session-model.test.ts` |
| FR-038 tot en met FR-041 | `lib/tools.ts` › `isTurnStep`, `HIDDEN_TOOLS`, `isTeamSystemFile` | `announce.test.ts`, `lib/tools.test.ts` |
| FR-042 tot en met FR-044 | `lib/tools.ts` › `describeTool`; `app/copy/tools.ts` | `lib/tools.test.ts`, een deel van de zinnen |
| FR-045 tot en met FR-046 | `chat/worked-trace.tsx` › `ThinkingLine`, `StreamingTrace` | Geen |
| FR-047 tot en met FR-054 | `chat/message-view.tsx` › `runDuration`; `chat/worked-trace.tsx` › `WorkedTrace`, `RawDetails`; `lib/format.ts` | Geen |
| FR-055 tot en met FR-056 | `lib/tools.ts` › `serviceName`; `lib/service-labels.ts` | `lib/tools.test.ts` |
| FR-057 tot en met FR-064 | `chat/session-model.ts` › `sessionSources`; `chat/worked-trace.tsx` › `SourceChip`, `sourceText`, `hostOf` | `session-model.test.ts`, `lib/tools.test.ts` |
| FR-065 tot en met FR-069 | `lib/tools.ts` › `isStoppedStep`, `isDeclinedStep`, `unresolvedFailures`, `stepFixKind`; `chat/message-view.tsx` › `FailedStep` | `lib/tools.outcome.test.ts` |
| FR-070 | `live/engine.ts` › `readChatError`; `chat/message-view.tsx` › `TurnError` | `live/engine.test.ts` voor de soorten |
| FR-071 tot en met FR-072 | `chat/message-view.tsx`; `chat/chat-view.tsx` › `stoppedTurns`, `onContinue`; `lib/tools.ts` › `isStoppedTurn` | `lib/tools.outcome.test.ts` voor het herkennen |
| FR-073 tot en met FR-075 | `chat/message-view.tsx` › `showFooter`; `chat/turn-result.tsx` › `TurnFooter` | Geen |
| FR-076 tot en met FR-082 | `chat/chat-view.tsx` › `rerunTurn`, `retryTurn`, `fork`, `revert`, `unrevert`; `itemsBefore` | `chat-view.test.tsx` voor de deelregel na terugdraaien; verder geen |
| FR-083 tot en met FR-084 | `chat/tool-cards.tsx` › `latestPlan`, `PlanCard` | `tool-cards.test.ts` |
| FR-085 tot en met FR-088 | `chat/tool-cards.tsx` › `editOf`, `diffLines`, `DiffCard`; `chat/chat-view.tsx` › `undoFrom` | `tool-cards.test.ts` voor de regels; Undo geen |
| FR-089 | `chat/tool-cards.tsx` › `SubagentCard` | Geen |
| FR-090 tot en met FR-094 | `chat/composer.tsx` › `canSend`, `placeholder`; de vier pagina's met een composer | Geen |
| FR-095 tot en met FR-099 | `chat/composer.tsx` › `onKeyDown`, `queue` | Geen |
| FR-100 tot en met FR-102 | `chat/composer.tsx` › `addFiles`; slepen in `chat/chat-view.tsx` | Geen |
| FR-103 | `live/index.ts` › `uploadToInbox`; `live/prompt.ts`; `server/routes/files.ts` | `live/prompt.test.ts` |
| FR-104 tot en met FR-106 | `chat/composer.tsx` › `suggestions`, `pickEntry` | `composer.test.tsx`, alleen voor `/delen` |
| FR-107 | `live/engine.ts` › `prompt` | Geen |
| FR-108 tot en met FR-110 | `chat/session-model.ts` › `mentionAt`, `mentionFiles`, `insertMention`; `chat/composer.tsx` | `session-model.test.ts` |
| FR-111 tot en met FR-112 | `chat/composer.tsx` › `onKeyDown` | Geen |
| FR-113 tot en met FR-114 | `chat/composer.tsx`; `chat/first-message.ts` › `draftKey` | `first-message.test.ts` voor het wissen |
| FR-115 tot en met FR-116 | `chat/chat-view.tsx` › `send`; `project/store.ts` › `addLocalMessage`; `chat/composer.tsx` › `submit` | Geen |
| FR-117 tot en met FR-119 | `chat/first-message.ts` › `startSession`, `sendFirstMessage` | `first-message.test.ts` voor maken en niet kunnen maken |
| FR-120 | `chat/composer.tsx`, `composer-mic` | Geen |
| FR-121 | `chat/composer.tsx` › `showStop`; `chat/chat-view.tsx` › `stop` | Geen |
| FR-122 | `chat/blocked.tsx`; `app/backend/queries.ts` › `projectHasKey` | Geen |
| FR-123 | `app/backend/queries.ts` › `useSessionAgent` | `session-model.test.ts`: een oude opgeslagen agent telt niet |
| FR-124 tot en met FR-125 | `chat/session-model.ts` › `namedConnections`, `GENERIC_PARTS` | `session-model.test.ts` |
| FR-126 tot en met FR-127 | `chat/app-chips.tsx` | Geen |
| FR-128 tot en met FR-135 | `chat/queue.ts`, `chat/queue-tray.tsx`; het legen in `chat/chat-view.tsx` | Geen |
| FR-136 tot en met FR-142 | `chat/interaction-cards.tsx` › `PermissionCard`, `permissionState`, `PermissionDetails`; `live/engine.ts` › `readPermission` | `live/engine.test.ts` voor het lezen; van de kaart alleen "Deny", in `chat-view.test.tsx` |
| FR-143 tot en met FR-146 | `chat/interaction-cards.tsx` › `QuestionCard`; `live/engine.ts` › `readForm`, `replyQuestion` | `live/engine.test.ts` voor het lezen |
| FR-147 | `chat/interaction-cards.tsx` › `skip`; `rejectQuestion` | `question-card.test.tsx` |
| FR-148 | `live/engine.ts`; `app/copy/server.ts` | Geen |
| FR-149 tot en met FR-151 | `chat/chat-view.tsx` › `decisionCard`, `openDecision`; `chat/composer.tsx` › `inert` | Geen |
| FR-152 tot en met FR-157 | `lib/card-keys.ts`; `chat/interaction-cards.tsx` › `useCardFocus`; `onDone` in `chat/chat-view.tsx` | `question-card.test.tsx`, alleen Esc |
| FR-158 tot en met FR-161 | `chat/interaction-cards.tsx` › `DecisionLine`; `chat/chat-view.tsx` | `chat-view.test.tsx` voor "Review again" |
| FR-162 | `chat/decision-log.ts` › `KEEP` | Geen |
| FR-163 tot en met FR-171 | `chat/chat-view.tsx` › `place`, `held`, `onScroll`, `released`, `offerJump`, `keepDecisionTop`; `lib/scroller.ts` | `chat-view.test.tsx`; niet voor de afstand van 12px en de grens van 80px |
| FR-172 tot en met FR-173 | `chat/turn-rail.tsx`; `trackQuestions` in `chat/chat-view.tsx` | Geen |
| FR-174 tot en met FR-177 | `chat/announce.ts` | `announce.test.ts` voor de telling |
| FR-178 | `live/engine.ts` › `base` (alleen v2; zie [engine-en-toegang](../engine-en-toegang/plan.md)) en `PROVIDER_ID` (alleen LiteLLM; zie [litellm-en-keys](../litellm-en-keys/plan.md)) | Geen eigen test hier |
| FR-179 tot en met FR-180 | `live/index.ts` › `chats.send` | `live/index.test.ts` voor het tegenhouden |
| FR-181 tot en met FR-182 | `live/engine.ts` › `createTranslator`; `project/store.ts` | `live/engine.test.ts` |
| FR-183 | `project/store.ts` › `confirmedBy` | Geen |
| FR-184 tot en met FR-185 | `live/engine.ts` › `followEvents`; `project/store.ts` › `reload` | Geen |
| FR-186 | `project/runtime.tsx` › `PARKED_MAX` | Geen |
| FR-187 | `live/index.ts` › `failedChatStore`, `syncStates` | Geen |
| FR-188 tot en met FR-190 | `app/backend/knowledge.ts`; filters in `chat/chat-view.tsx`, `chat/composer.tsx` en `live/index.ts` | `composer.test.tsx`, `live/index.test.ts` |
| FR-191 tot en met FR-192 | `chat/composer.tsx` › `pickEntry`; `chat/share-command.ts` | `composer.test.tsx` |
| FR-193 | `chat/composer.tsx` | Geen |
| FR-194 | `chat/interaction-cards.tsx` › `sharing`; `lib/card-keys.ts` › `escapeSafe` | `question-card.test.tsx` |
| FR-195 | `app/features/brain/turn-line.tsx` › `BrainTurnLine`; plaats in `chat/chat-view.tsx` | `turn-line.test.tsx` |
| FR-196 | `chat/composer.tsx` › `autoFocus`; `app/features/sessions/new-session-page.tsx`; `chat/project-home.tsx` | Geen |
| FR-197 | `app/features/brain/cards.tsx` › `BrainCards`, `ProposalCards`, `useChatShare`; `decisionPending` in `chat/chat-view.tsx` | Geen gevonden voor de volgorde |

## 15. Herbouwen: volgorde, afhankelijkheden en valkuilen

### 15.1 Wat eerst moet bestaan

1. [engine-en-toegang](../engine-en-toegang/spec.md): een draaiende engine v2 achter de server, met regels voor toestemming.
2. [litellm-en-keys](../litellm-en-keys/spec.md) en [modellen](../modellen/spec.md): een key en een model. Zonder die twee is niets te
   versturen.
3. [frontend-contract-en-demo](../frontend-contract-en-demo/spec.md): het type `Backend` en de keuze tussen live en demo.
4. [projecten](../projecten/spec.md): een project met een werkmap. [app-shell](../app-shell/spec.md): adressen en tabbladen.
5. [ontwerpsysteem-en-teksten](../ontwerpsysteem-en-teksten/spec.md): tokens, knoppen, kaart, melding.

Later aan te sluiten: documentpaneel, sessies, connecties, my-agent, teamkennis, routines.

### 15.2 Volgorde van bouwen

1. Vormen in `app/backend/types.ts`, en een demo die één antwoord schrijft. Daarmee is het scherm te bouwen zonder engine.
2. De client en de vertaler voor de engine, met tests op vastgelegde berichten en gebeurtenissen. Meet eerst de echte vormen van de
   vastgezette versie.
3. De store: laden, stroom toepassen, voorlopige berichten, opnieuw lezen na een beurt en na een onderbreking. **Schrijf hier de
   tests die nu ontbreken** (§13.2).
4. Kop, vraag, antwoord met opgeschoonde opmaak, versturen, stoppen.
5. `lib/tools.ts` met zijn tests, dan het werkspoor, de bronnen en de fouten.
6. Kaarten voor toestemming en vraag, met toetsen en focus. Daarna het logboek van beslissingen.
7. Scrollen: eerst openen, volgen en vrij; daarna de kaart en de vraag die hun plaats houden.
8. Composer: concept, bijlagen, lijsten met `/` en `@`, eerste bericht zonder sessie, op slot zonder key.
9. Wachtrij. Kopie, "Retry", ander model, terugdraaien. Kaarten voor plan, wijziging en subagent.
10. Schermlezer, beurtenbalk, chips van connecties.
11. De filters voor teamkennis uit, en de rooktest in de verpakte app.

### 15.3 Valkuilen uit de eerste bouw

- **Plek herstellen in een effect** draait na het effect van de deelkaart en wist haar plek (Y3). Begin opnieuw door het scherm per
  sessie op te bouwen (`key`).
- **`scrollIntoView`** verplaatst ook vakken die niet mogen scrollen, en die komen niet terug (V1).
- **Een verschuiving van de browser** ziet eruit als scrollen. Laat een vastgehouden doel alleen los bij invoer van de gebruiker of
  als het onderdeel echt weg is van zijn plek (A52).
- **Een weblink als gewoon anker** doet niets in de desktopshell. Gebruik `ProseHtml`, `ExternalLink` of `desktop.openUrl`.
- **Skills bij een bericht** gaan langs de toestemming van de engine heen. De app moet die eerst vragen.
- **Het antwoord op een toestemming** heet per versie `decision` of `reply`. Stuur beide.
- **Een patch heeft geen pad.** Zonder `patchFiles` lijkt een gelukte patch niets te wijzigen.
- **"Blocked by configuration policy"** is geen vergrendeld bestand: zoek "locked" als heel woord.
- **Late stukjes tekst** na het einde van een beurt zetten een sessie anders weer in beweging (`retired`).
- **De querysleutel van de lijst met `/`** hangt af van teamkennis (`knowledgeKey`); anders blijft een lijst van vóór het uitzetten staan.

Fouten die nog in de code zitten en bij een herbouw meteen goed kunnen:

- Haal een wachtend bericht pas uit de rij als het verstuurd is, en stuur het volgende pas na de volgende beurt (BG-01, BG-05).
- Neem bijlagen, commando en skills mee bij "Edit", "Retry", ander model en kopie, of zeg dat ze vervallen (BG-02).
- Verplaats een beslissing mee als de vraag haar echte id krijgt (BG-03).
- Toon een vraag met een onbekend veld als melding met "Stop", in plaats van niets (BG-06).
- Haal een sessie op met `GET /api/session/:sid` in plaats van te bladeren (FR-002, BG-12).
- Wis het punt van terugdraaien in beeld vóór je het voorlopige bericht toevoegt, en zet het terug als versturen mislukt (BG-29).
- Voeg bij herladen samen met wat er al is, of haal de open sessie apart op met `GET /api/session/:sid` (BG-33).
- Vraag bij "Retry" op een oudere beurt eerst om bevestiging, en verberg "Undo" op elke wijziging zolang de sessie bezig is (BG-26,
  BG-27).
- Laat "Use skill" en "Update" de getypte tekst staan (BG-28), en bewaar het concept bij het sluiten van het veld (BG-34).
- Zoek in de lijst met `/` ook op de getoonde naam (BG-30).
- Geef een gestopte, geweigerde en mislukte stap ook tijdens de beurt en in de werkbak hun eigen teken (BG-31), en een gestopte beurt
  een eigen zin voor schermlezers (BG-32).
- Verbied ook `audio`, `video`, `source`, `picture`, `textarea` en `select` in de opmaak, of werk met een lijst van wat wel mag (BG-35).
- Zet `answered` in `BrainPermissionCard` terug als het antwoord mislukt (BG-36).
- Zet het punt van terugdraaien terug als "Restore" mislukt, en open de kopie ook als het versturen daarin mislukt (BG-16).
- Laat een keyfout bij één key per gebruiker naar de instellingen van de app leiden (BG-11).
- Herken gestopt en geweigerd aan een veld van de engine als dat er is, niet aan woorden (BG-08).

### 15.4 Wat de tests als aanvaller bewaken

- Een oude kaart of oude lijst waarmee teamkennis gebruikt wordt terwijl ze uit staat (`composer.test.tsx`, `live/index.test.ts`).
- Een bericht dat naar de engine gaat terwijl het project niet veilig klaargezet is (`live/index.test.ts`).
- Een gebeurtenis van een andere map (`live/engine.test.ts`).
- Een adres in tekst van het model dat iets anders is dan `http`, `https` of `mailto` (`lib/markdown.test.ts`).
- Een link naar een bestand buiten het project (`lib/file-links.test.ts`).

Niet door een test bewaakt, wel door de code: het verbod op scripts, afbeeldingen en ingebedde pagina's in een antwoord; een toets die
een net verschenen kaart beantwoordt; een skill die zonder toestemming meegaat; een naam van een bijlage met `../` (de server houdt
het pad binnen de inbox, `resolveSafeChildPath`). Schrijf die tests bij een herbouw.

### 15.5 Wat je niet overneemt

- `onPark`, de knop "Park" en ⌥⏎ in `chat/composer.tsx`: geen scherm geeft `onPark` mee.
- De eigenschap `trailing` van `WorkedTrace`, de samenvatting bij een webbron (`SourceChip` toont haar niet) en de stand "Working" van
  `SubagentCard`, die pas na de beurt verschijnt.
- `usedCapabilities` in `lib/tools.ts`: geen aanroeper.
- `message.removed` in de store: geen backend verstuurt het.
- De teksten `document.pill` en `document.source` in `app/copy/session.ts`.
- De tweede naam `ChatView`, en de dubbele teksten `copy.permission.allow` en `deny` naast `copy.attention.permission`.
- Nederlandse resten: "Agenda" als naam van een agendadienst en "Mislukt" als fout zonder tekst (BG-23).
- "<naam> delete" als naam van een verwijderknop (BG-24).

## 16. Open werk

De volledige lijst van grenzen en vragen staat in [spec.md](spec.md) §12 en §14. Voor de bouwer, in volgorde van gevolg:

| Wat | Verwijzing | Soort |
|---|---|---|
| Wachtrij verliest een bericht bij een mislukte verzending | BG-01, BG-05 | Fout herstellen, met test |
| Meten met welke woorden engine 2.2.6 stoppen en weigeren meldt | BG-08, OV-03 | Meting |
| Een vraag met een onbekend veld is onzichtbaar | BG-06 | Fout herstellen |
| Bijlagen, commando en skills vallen stil weg | BG-02, BG-04 | Fout herstellen |
| Een beslissing raakt haar vraag kwijt | BG-03 | Meten, dan herstellen |
| "Retry" op een oudere beurt en "Undo" tijdens een lopende beurt draaien ongevraagd veel terug | BG-26, BG-27 | Fout herstellen |
| Getypte tekst gaat verloren bij "Use skill", "Update" en snel wegklikken | BG-28, BG-34 | Fout herstellen |
| Audio en video in een antwoord kunnen van buiten laden | BG-35 | Meten, dan herstellen, met test |
| De leeskaart blijft hangen na een mislukt antwoord | BG-36 | Fout herstellen |
| Een nieuwe vraag blijft verborgen na terugdraaien; een oudere sessie verdwijnt na een onderbreking | BG-29, BG-33 | Meten, dan herstellen |
| Zoeken op de getoonde naam; tekens tijdens de beurt; de zin bij een gestopte beurt | BG-30 tot en met BG-32 | Fout herstellen |
| Het scherm loopt voor op de engine na een mislukte "Restore", "Retry" of kopie | BG-16 | Fout herstellen |
| Keyfout leidt naar de verkeerde instellingen | BG-11 | Fout herstellen |
| Tests voor store, herverbinden, wachtrij en toestemmingskaart | §13.2 | Tests |
| Stuurt de engine een takenlijst; herkent hij een commando als tekst | OV-01, OV-02 | Meting |
| Wachtrij na stoppen of mislukken; taal van de vaste zinnen | OV-04, OV-05 | Besluit |
| Aanmelden of uitzetten vanaf een chip; dicteren; meer wachtende beslissingen; opruimen van bijlagen; afbeeldingen | OV-06 tot en met OV-10 | Besluit |
| Sessie op id ophalen | BG-12, K10 | Verbetering |
