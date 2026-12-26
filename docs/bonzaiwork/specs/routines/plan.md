# Routines: plan zoals gebouwd

Hoe routines gebouwd zijn. Wat ze doen en waarom, staat in [spec.md](spec.md); de nummers `FR-…`, `RG-…`, `BG-…`, `K…`
en `OV-…` verwijzen daarheen.

| | |
|---|---|
| **Status** | Gebouwd en in `nightly`, zonder releaseschakelaar. Alleen de keuze van teamkennis per routine staat achter `bonzaiworkTeamKnowledge` (standaard uit) |
| **Peildatum** | 25 december 2026, code gelezen op `986ab2457` |
| **Bouwdocumenten** | [`frontend-contract.md`](../../frontend-contract.md) §5.6 en §7.4; [`ui-ux-overhaul.md`](../../ui-ux-overhaul.md) §8; [`ui-ux-overhaul-stand.md`](../../ui-ux-overhaul-stand.md); [`ui-v2.md`](../../ui-v2.md); [`ui-v3.md`](../../ui-v3.md); [`project-breinen-plan.md`](../../project-breinen-plan.md) §5.2; [`persoonlijke-agent-plan.md`](../../persoonlijke-agent-plan.md) §5 |
| **Architectuur in de kennisbank** | [`architectuur/routines.md`](../../kennisbank/knowledge/architectuur/routines.md) (concept), [`architectuur/server-hooks.md`](../../kennisbank/knowledge/architectuur/server-hooks.md), [`architectuur/persoonlijke-agent.md`](../../kennisbank/knowledge/architectuur/persoonlijke-agent.md) |

## Hoe je dit leest

- Verwijzingen naar code noemen het bestand en de naam van een functie of constante, geen regelnummer: regels schuiven.
- Afkortingen voor paden:

  | Afkorting | Pad |
  |---|---|
  | `routines/` | `packages/bonzaiwork-routines/` |
  | `types/` | `packages/types/src/` (upstream, MIT) |
  | `hooks/` | `packages/bonzaiwork-server-hooks/` |
  | `brains/` | `packages/bonzaiwork-brains/` |
  | `today/` | `packages/bonzaiwork-today/` |
  | `server/` | `apps/server/src/` (de OpenWork-server; upstream met één aanhaakpunt) |
  | `app/` | `apps/bonzaiwork/src/` |
  | `<state>` | de map met de toestand van BonzaiWork (§5) |

- In de engine heet een hulpmiddel met de naam van zijn MCP-server ervoor: `brein_lezen` is `breinen_brein_lezen`.
- "Afgeleid" betekent: de code laat het zien, maar geen test of document zegt het, en het is niet nagebootst.
- "Reden niet vastgelegd" betekent: de keuze staat in de code, maar geen document of opmerking legt haar uit.

## 1. Samenvatting

- **De planner** is één bestand, `routines/src/routines.ts`. `createRoutinesHooks` geeft routes, een klok en een interne
  API terug. Hij draait in het proces van de server, dus alleen met de app open.
- **Een run** is een gewone sessie. De planner maakt haar via dezelfde proxy als de app en stuurt er de opdracht in. De
  uitkomst komt uit de gebeurtenissen van de engine.
- **De regels voor tijd** op de server zijn die van OpenWork (`@openwork/types`). De app heeft een eigen berekening in
  `app/lib/schedule.ts` voor de voorbeelden in de editor en voor de demo.
- **Alles staat in één bestand**, `<state>/routines.json`, dat bij elke wijziging in zijn geheel vervangen wordt.
- **De app** heeft één pagina voor alle projecten en per project (`app/features/routines/`), en toont routines op zes
  andere plekken: Voor jou, de projectpagina, Updates, de projectenlijst, het palet en Session info.
- **Dromen en de rondes van de agent** zijn routines met een vaste sleutel. Andere pakketten houden ze bij via de interne
  API, niet via de routes.

## 2. Technische context

| Onderwerp | Hoe |
|---|---|
| Taal en runtime | TypeScript. De server draait in het hoofdproces van Electron; tests van het pakket draaien met Bun (1.3.13 in CI) |
| App | React met Vite, TanStack Query 5 en Base UI, in Electron |
| Afhankelijkheden | `@bonzaiwork/routines` hangt alleen af van `@openwork/types` (schema's met Zod, berekening van tijden met `Intl`). Geen cron-bibliotheek en geen database |
| Opslag | Eén JSON-bestand; geen migraties (`version: 1` wordt geschreven maar niet gelezen) |
| Engine | OpenCode v2, bereikt via `/workspace/<id>/opencode2` op de eigen server |
| Bundel | `apps/bonzaiwork/scripts/build-electron-entry.mjs` bundelt `hooks/src/server-hooks.ts` met `bun build` tot `dist-electron/server-hooks.js` in de app. Het pakket kan los ook `dist/server-hooks.js` bouwen; de app gebruikt dat niet |
| Testen | `bun test` in het pakket, Vitest in de app, en een deel van het e2e-script van `brains/` |
| Platformen | macOS, Windows, Linux. Windows is niet gemeten (`windows.md`, W16 en W22) |

## 3. Toets aan de harde eisen

| Eis | Hoe routines eraan voldoen | Kanttekening |
|---|---|---|
| **E1** Zelfstandige app | De planner zit in de app; er is geen losse dienst of taakplanner van het systeem nodig | Daardoor draait er niets met de app dicht (BG-01) |
| **E2** Eigen UI | Alle schermen staan in `apps/bonzaiwork`; niets komt uit `apps/app` | – |
| **E3** Upstream blijft mergebaar | De logica staat in een eigen pakket en komt binnen via het bestaande aanhaakpunt `server/downstream-hooks.ts`, dat in `PATCHES.md` staat | – |
| **E4** LiteLLM is de enige provider | Een run krijgt alleen een model met provider `litellm`. Een standaardmodel van een andere provider wordt niet meegegeven (FR-024) | De gate van de server blijft de echte bewaker; zie [litellm-en-keys](../litellm-en-keys/spec.md) |
| **E5** Keys via LiteLLM | De planner kent geen keys. De proxy zet de key van het project erbij, zoals bij elke sessie | – |
| **E6** Geen verkeer naar de OpenWork-cloud | De planner praat alleen met de eigen server op `127.0.0.1` | – |
| **E7** Geen code uit `/ee` | Alleen `@openwork/types` wordt geïmporteerd, en dat is MIT | Het schemasoort `calendar`, dat bij de cloud hoort, wordt geweigerd |
| Gouden regel: importeren, niet aanpassen | De schema's en de berekening worden geïmporteerd, niet gewijzigd | De app importeert ze niet, maar rekent zelf (BG-10) |
| `AGENTS.md`: zichtbaar gedrag achter een schakelaar | **Afgeweken.** Routines hebben geen schakelaar | Reden niet vastgelegd (K1, `OV-12`). Teamkennis per routine staat er wel achter |

## 4. Architectuur

```
app (venster)                        server (hoofdproces van Electron)
-------------                        ---------------------------------
RoutinesPage, RoutineEditor          downstream-hooks.ts  (aanhaakpunt)
Voor jou, Updates, palet ...              |  host: workspaces, engineRequest, onSessionActivity,
      |                                   |        runningSessions, workspaceDefaultModel, log
      v                                   v
backend/queries.ts (TanStack)        hooks: createCombinedHooks
      |                                   |-- brains   (dromen, antwoorden op leesvragen)
      v                                   |-- routines (planner)  <---- dit onderwerp
Backend.routines                          |-- today    (rondes van de agent)
  live: HTTP  --- /bonzaiwork/routines -->|
  demo: localStorage                      |-- <state>/routines.json
                                          |
                                          v
                              /workspace/<id>/opencode2  (eigen proxy: key, policy, map)
                                          v
                                     OpenCode v2  --- /api/event ---> uitkomst van de run
```

Wie roept wat aan:

| Onderdeel | Roept aan | Waarvoor |
|---|---|---|
| `server/downstream-hooks.ts` › `startDownstreamServerHooks` | `start(host)` van de gebundelde hooks | De planner starten met een host |
| `hooks/src/server-hooks.ts` › `createCombinedHooks` | `createRoutinesHooks({ answerBrainReads })` | De planner maken, zijn routes registreren en hem aan `brains` en `today` geven |
| `routines.ts` › `start` (intern) | `host.workspaceDefaultModel`, `host.engineRequest` | Een sessie maken en de opdracht sturen |
| `routines.ts` › `onActivity` | luistert via `host.onSessionActivity` | De uitkomst van een run vastleggen |
| `routines.ts` › `pruneLive` | `host.runningSessions` | Een run afsluiten waarvan het einde gemist is |
| `routines.ts` › `answerBrainQuestions` | `brains.answerBrainReads` | Leesvragen voor de teamkennis in `brains` van de routine beantwoorden |
| `brains/src/dream.ts` | `started`, `systemRoutines`, `ensureSystem`, `removeSystem`, `runSystem`, `liveSystemRuns` | De routine voor dromen bijhouden; zie [dromen](../dromen/spec.md) |
| `today/src/hooks.ts` | `systemRoutines`, `ensureSystem`, `removeSystem`, `setSystemModel`, `runSystem`, `liveSystemRuns` | De drie rondes bijhouden; zie [agent-rondes](../agent-rondes/spec.md) |
| `app/backend/live/index.ts` | de routes van §7.1 | De pagina's voeden |

Elk pakket beschrijft de host structureel in zijn eigen type (`RoutinesHost`), zodat het niets uit `apps/server` hoeft te
importeren.

## 5. Opslag en schijfindeling

### 5.1 De map

`createRoutinesHooks` kiest de map in deze volgorde: de optie `stateDirectory`, dan `BONZAIWORK_STATE_DIR`, dan
`~/.bonzaiwork`. `apps/bonzaiwork/desktop-main/main.ts` zet de variabele op `<userData>/bonzaiwork` als ze leeg is.

### 5.2 `routines.json`

Rechten `0600`, twee spaties inspringen, een regeleinde aan het slot.

```json
{
  "version": 1,
  "routines": [
    {
      "workspaceId": "ws_voorbeeld",
      "name": "Weekoverzicht",
      "prompt": "Maak een overzicht van deze week.",
      "model": null,
      "schedule": { "kind": "weekly", "timezone": "Europe/Amsterdam", "daysOfWeek": [1], "hour": 9, "minute": 0 },
      "state": "active",
      "brains": [],
      "system": null,
      "id": "rtn_0a1b2c3d4e5f",
      "needsAttentionReason": null,
      "nextRunAt": 1798444800000,
      "createdAt": 1798185600000,
      "updatedAt": 1798185600000
    }
  ],
  "runs": [
    {
      "id": "run_5f4e3d2c1b0a",
      "routineId": "rtn_0a1b2c3d4e5f",
      "trigger": "manual",
      "status": "succeeded",
      "skippedReason": null,
      "chatId": "ses_voorbeeld",
      "scheduledAt": 1798185700000,
      "startedAt": 1798185700000,
      "finishedAt": 1798185760000,
      "error": null
    }
  ]
}
```

| Veld van een routine | Type | Betekenis | Bij het lezen als het ontbreekt of niet klopt |
|---|---|---|---|
| `id` | tekst | `rtn_` en 12 hexadecimale tekens | routine valt weg |
| `workspaceId` | tekst | het project | routine valt weg |
| `schedule` | object | §5.3 | routine valt weg |
| `name`, `prompt` | tekst | naam en opdracht | lege tekst |
| `model` | tekst of `null` | eigen model; `null` is "Default model" | `null` |
| `state` | `active`, `inactive`, `needs_attention`, `archived` | stand | `inactive` |
| `needsAttentionReason` | tekst of `null` | code, alleen `workspace_not_found` | `null` |
| `nextRunAt` | milliseconden of `null` | volgende keer | `null`; bij `active` rekent de start een nieuwe uit |
| `brains` | lijst van workspace-ids | projecten waarvan de teamkennis zonder klik gelezen mag worden, of My agent (dromen) | lege lijst; wat geen tekst is, valt eruit |
| `system` | tekst of `null` | sleutel van een systeemroutine | `null` |
| `createdAt`, `updatedAt` | milliseconden | – | nu |

| Veld van een run | Type | Betekenis | Bij het lezen als het ontbreekt of niet klopt |
|---|---|---|---|
| `id`, `routineId` | tekst | `run_` en 12 hexadecimale tekens; de routine | run valt weg |
| `trigger` | `scheduled`, `manual`, `recovery` | aanleiding; `recovery` komt nooit voor | `scheduled` |
| `status` | `queued`, `running`, `succeeded`, `failed`, `cancelled`, `skipped` | stand; `queued` wordt nooit geschreven | `failed`. `running` en `queued` worden `cancelled` met `error: "run_interrupted"` |
| `skippedReason` | `app_closed` of `null` | alleen bij `skipped` | `null` |
| `chatId` | tekst of `null` | de sessie | `null` |
| `scheduledAt` | milliseconden | geplande tijd; bij `manual` het moment van de klik | `0` |
| `startedAt`, `finishedAt` | milliseconden of `null` | bij `skipped` allebei `null` | `null`; een onderbroken run krijgt nu als eind |
| `error` | code of `null` | §7.5; oude runs kunnen een zin bevatten | `null` |

`lastRun` staat niet in het bestand. `view` rekent het bij elk antwoord uit: de laatste run in de lijst van die routine.

### 5.3 De schema's

Uit `types/automations.ts` (`automationScheduleSchema`). `timezone` is een geldige IANA-zone van 1 tot en met 120 tekens.

| `kind` | Velden | Voorbeeld |
|---|---|---|
| `once` | `timezone`, `at` (geheel getal in milliseconden, minstens 0) | `{ "kind": "once", "timezone": "UTC", "at": 1798185600000 }` |
| `daily` | `timezone`, `hour` 0–23, `minute` 0–59 | `{ "kind": "daily", "timezone": "UTC", "hour": 8, "minute": 0 }` |
| `weekly` | als `daily`, plus `daysOfWeek`: 1 tot en met 7 dagen, 0 is zondag; ontdubbeld en gesorteerd | zie §5.2 |
| `interval` | `timezone`, `everyHours` 1–24, `startHour` 0–23 (standaard 0), `endHour` 1–24 (standaard 24, later dan `startHour`), `daysOfWeek` (standaard alle) | `{ "kind": "interval", "timezone": "UTC", "everyHours": 2, "startHour": 9, "endHour": 17, "daysOfWeek": [1,2,3,4,5] }` |
| `calendar` | alleen voor de cloud van OpenWork | `parseSchedule` weigert het |

### 5.4 Andere bestanden

- `<state>/routines.json.tmp-<8 hexadecimale tekens>` bestaat kort tijdens het opslaan. Na een crash kan er een blijven
  liggen; niets ruimt het op (afgeleid).
- De planner leest het standaardmodel van een project via de host uit de tabel `workspace_default_models`
  (`server/workspace-default-model.ts`). Dat bestand hoort bij [modellen](../modellen/spec.md).
- De demo bewaart routines en runs in de toestand die ze in `localStorage` zet (`app/backend/demo/seed.ts`, velden
  `routines`, `runs` en `lastSeenAt`).

## 6. Levensloop

### 6.1 Starten

1. De server roept `start(host)` van de gebundelde hooks aan, vóór `engineV2Preview.start()` in `server/server.ts`.
2. `litellm`, `brains`, `routines`, `today` en `connections` starten tegelijk. Een fout van de planner wordt gevangen:
   het log zegt "Routines failed to start" en de rest gaat door (FR-011).
3. De planner leest `routines.json`. Een ontbrekend of onleesbaar bestand telt als leeg. Een bestand met kapotte JSON
   gooit een fout, en dan stopt het starten hier.
4. Runs die liepen, worden `cancelled` met `run_interrupted` (FR-029).
5. `started()` geeft vanaf nu `true`. Actieve routines zonder volgende keer krijgen er een.
6. De planner luistert naar sessies, zet twee klokken (§8) en doet meteen één ronde.

Omdat de eerste ronde vóór de engine komt, krijgt een run die dan start van de proxy waarschijnlijk
`503 engine_v2_preview_not_running` en mislukt (RG-01, afgeleid).

Lukt stap 3 niet, dan zijn de routes er wel, met een lege lijst, maar de klokken en de luisteraar ontbreken. De eerste
wijziging schrijft dan een bestand zonder de oude routines (RG-21, BG-06), en het einde van een run uit "Run now" wordt
niet gevolgd (afgeleid). Ook routines die daarna gemaakt worden, draaien niet op schema, en `dream.ts` › `reconcile`
wacht op `started()` en houdt de routine van dromen dus niet bij.

### 6.2 Een ronde van de planner (`tick`)

1. Loopt er nog een ronde, dan stopt deze meteen (`ticking`).
2. `pruneLive` sluit runs af die meer dan 60 seconden geleden startten en die de engine niet meer noemt: `failed` met
   `run_lost`. Kan de engine het niet zeggen, dan gebeurt er niets.
3. Voor elke actieve routine waarvan `nextRunAt` bereikt is:
   1. eerst de volgende keer uitrekenen, vanaf nu; een eenmalige routine wordt daarbij `inactive`;
   2. is ze meer dan 10 minuten te laat, dan een run `skipped` met `app_closed` en de oude tijd als `scheduledAt`;
   3. anders een run starten zonder erop te wachten.
4. Opslaan.

Doordat stap 3.1 vóór de start komt, vindt een volgende ronde dezelfde keer niet nog eens.

### 6.3 Een run starten (`start` in `routines.ts`)

1. Een run `running` toevoegen; is dat de 51e van de routine, dan vervalt de oudste.
2. Bestaat het project niet meer, dan `failed` met `workspace_not_found`, en de routine wordt `needs_attention` met
   dezelfde code. De volgende keer blijft staan, maar de planner slaat haar over zolang ze niet actief is.
3. Het model kiezen (`runModel`): het eigen model zonder stand, anders het standaardmodel van het project met zijn stand,
   anders niets.
4. `POST /api/session` met `title`, `location.directory` en zo nodig `model`. Een status vanaf 400 of een antwoord zonder
   id geeft `run_start_failed`.
5. De sessie onthouden in `live` (alleen in het geheugen).
6. Is `brains` van de routine niet leeg, dan wachten, ook met `bonzaiworkTeamKnowledge` uit, tot de MCP-server `breinen`
   verbonden is: elke 500 milliseconden vragen, hooguit 20 seconden. Daarna gaat de run hoe dan ook door.
7. `POST /api/session/<id>/prompt` met `{ text, delivery: "steer" }`. Een status vanaf 400 geeft `run_prompt_failed`;
   een verbinding die wegvalt of de limiet van 60 seconden geeft `run_start_failed`.
8. Bij een fout: uit `live`, de run `failed`, en een regel in het log met de id van de routine, de code en wat er
   misging.
9. Opslaan en de run teruggeven.

Met `bonzaiworkRootChats` aan vervangt de proxy de map uit stap 4 door de root van My agent (`sessionPlacement`); de
planner merkt daar niets van. `sessionPlacement` geeft `null`, en de map van het project blijft dan staan, als teamkennis
aan staat (`projectRootChats` in `brains/src/server-hooks.ts`), op Windows, en voor een project dat niet direct onder
`10 Projects` staat (`rootPlacement` in `brains/src/project-root.ts`). Zie
[project-chat-root](../project-chat-root/spec.md).

### 6.4 Een run eindigt

`onActivity` kijkt alleen naar `idle` met een uitkomst, voor een sessie in `live`. `succeeded` blijft `succeeded`,
`interrupted` wordt `cancelled`, en `failed` wordt `failed` zonder code. De app toont dan alleen "Failed" (FR-030). De
sessie gaat uit `live`, dus latere beurten tellen niet mee (FR-026). Wachten op toestemming is geen einde: de run blijft
`running`.

### 6.5 Maken en wijzigen

1. De route leest de inhoud en controleert in deze volgorde: project, schema, naam en opdracht (§7.1).
2. Naam en opdracht worden bijgeknipt en afgekapt op 120 en 20.000 tekens. `brains` wordt ontdubbeld.
3. Bij een wijziging blijft staan wat niet genoemd is. Zonder `state` wordt `needs_attention` `active`; andere standen
   blijven.
4. `needsAttentionReason` wordt leeg, `updatedAt` nu, en de volgende keer wordt vanaf nu berekend.
5. Opslaan. Mislukt dat, dan staat alleen in het log "Routines could not be saved"; de route antwoordt met succes
   (RG-20).

### 6.6 Verwijderen en stoppen

- `DELETE` haalt de routine en haar runs weg en antwoordt altijd `{ ok: true }`, ook voor een onbekende id. Een lopende
  sessie blijft lopen en blijft in `live` tot haar einde.
- `stop()` ruimt de luisteraar en de twee klokken op. Een run die net bezig is te starten, wordt niet afgebroken.

### 6.7 Systeemroutines

`ensureSystem(spec)` zoekt op `system`. Bestaat de routine niet, dan maakt hij haar actief en plant haar. Bestaat ze
wel, dan werkt hij alleen opdracht, naam, project en `brains` bij; schema, model en stand blijven van de gebruiker. Hij
plant niet opnieuw en wist geen `needs_attention`. Eén uitzondering voor het model: verandert de gebruiker het model van
de agent in de instellingen (de route `/bonzaiwork/today/settings` in `today/src/hooks.ts`), dan zet `setSystemModel`
het op alle drie de rondes, ook op een ronde met een eigen keuze. Een verwijderde ronde komt terug met het
standaardschema en het model uit die instellingen.

| Wie | Sleutel | Wanneer bijgewerkt | Wacht op `started()` |
|---|---|---|---|
| `brains/src/dream.ts` | `brein.dromen` | elke 10 seconden en na de schakelaar | ja |
| `today/src/hooks.ts` | `agent.ochtend`, `agent.tussendoor`, `agent.avond` | gecontroleerd bij de start, na 5 seconden en elke 30 seconden, en meteen na het bewaren van een instelling van de agent; `ensureSystem` loopt alleen in de gevallen hieronder | nee (BG-07) |

`reconcile` in `today/src/hooks.ts` onthoudt een handtekening (`roundsSignature`) van de id van My agent, de id's van de
gedeelde breinen en de drie opdrachten. Is die gelijk en zijn alle rondes er, dan doet de controle niets. `ensureSystem`
loopt dus alleen als een van die drie verandert, als er een ronde ontbreekt, na het bewaren van een instelling (de route
maakt de handtekening leeg) en bij de eerste controle na de start. Daarom blijft een naam of opdracht die de gebruiker
wijzigde, tot dat moment staan (RG-26). Loopt hij, dan gaat hij langs alle drie de rondes.

Dromen haalt als enige een gemiste nacht in: `dream.ts` ziet een laatste run `skipped` met `app_closed` en roept
`runSystem` aan, op zijn vroegst 2 minuten na de start. Die run krijgt `trigger: "manual"`, niet `recovery`.

### 6.8 De app opent de pagina

1. Bij het verbinden vraagt `probe` de route op, hooguit 5 seconden. Alleen 404, 405 of geen antwoord zet
   `capabilities.routines` uit; elke andere status zet het aan.
2. `useRoutines` haalt de lijst, `useRunChats` de sessies erachter, `useRoutineRuns` de runs van een open routine.
3. `groupRoutines` verdeelt de lijst; `runOutcome` combineert de run met de sessie.
4. Na een handeling worden de betrokken sleutels ongeldig, zodat alle plekken meteen kloppen.

## 7. Contracten

### 7.1 Routes

Alle antwoorden zijn JSON met `cache-control: no-store`. Fouten zijn `{ code, message }`, met een Engelse zin voor
ontwikkelaars; de app kiest haar zin op de code. "client" is het gewone token, "host" vraagt ook het token van de host
(de desktop-app).

| Methode en pad | Wie | Invoer | Uitvoer | Fouten |
|---|---|---|---|---|
| `GET /bonzaiwork/routines` | client | `?workspaceId=` (mag weg) | `{ items: Routine[] }`, in volgorde van maken | – |
| `POST /bonzaiwork/routines` | host | `workspaceId`, `name`, `prompt`, `schedule`; mag: `model`, `brains`, `state` | `201` met de routine | `403 read_only`, `400 invalid_workspace`, `400 invalid_schedule`, `400 invalid_routine` |
| `POST /bonzaiwork/routines/preview` | client | `{ schedule }` | `{ schedule, generatedAt, occurrences, warnings }`, hooguit 5 keren | `400 invalid_schedule` |
| `PATCH /bonzaiwork/routines/:routineId` | host | elk deel van de invoer van `POST` | de routine | als `POST`, en `404 routine_not_found` |
| `DELETE /bonzaiwork/routines/:routineId` | host | – | `{ ok: true }` | `403 read_only` |
| `POST /bonzaiwork/routines/:routineId/run` | host | – | `{ data: RoutineRun }`, status 200 ook als de start mislukte (dan `status: "failed"`) | `403 read_only`, `404 routine_not_found` |
| `GET /bonzaiwork/routines/:routineId/runs` | client | – | `{ items: RoutineRun[] }`, nieuwste eerst; leeg voor een onbekende id | – |

- `Routine` in een antwoord heeft de velden van §5.2 plus `lastRun` (een run of `null`).
- Een `state` buiten `active`, `inactive` en `archived` wordt genegeerd, niet geweigerd. Een `model` dat geen tekst is,
  wordt `null`. `system` in de invoer wordt genegeerd (FR-058).
- Het aanhaakpunt vangt de token-controle af vóór deze code.

### 7.2 Wat de planner van de host vraagt (`RoutinesHost`)

| Lid | Vorm | Gebruik |
|---|---|---|
| `readOnly` | ja of nee | Wijzigen weigeren. De klok kijkt er niet naar (RG-22) |
| `workspaces()` | `{ id, path }[]` | Het project en zijn map vinden |
| `engineRequest(workspaceId, method, path, body?)` | `{ status, body }` | Verzoek via de eigen proxy; limiet 60 seconden; gooit een fout voor een project dat niet lokaal is |
| `onSessionActivity(listener)` | geeft een functie om te stoppen | `{ workspaceId, sessionId, state: "running" of "idle", outcome? }` |
| `runningSessions?(workspaceId)` | lijst van sessies of `null` | `null` betekent: niet te zeggen |
| `workspaceDefaultModel?(workspaceId)` | `{ providerID, modelID, variant? }` of `null` | Het model van een routine op "Default model" |
| `log(level, message, fields?)` | – | – |

### 7.3 Wat de planner van de engine gebruikt

| Verzoek of gebeurtenis | Waarvoor |
|---|---|
| `POST /api/session` | Een sessie maken: `{ model?: { providerID: "litellm", id, variant? }, title, location: { directory } }`. De id mag in `id` of in `data.id` staan |
| `POST /api/session/<id>/prompt` | De opdracht: `{ text, delivery: "steer" }` |
| `GET /api/mcp` | Wachten tot in de lijst (`data`, of de body zelf) een item `{ name: "breinen", status: { status: "connected" } }` staat; elke 500 milliseconden, hooguit 20 seconden, daarna gaat de run toch door |
| `session.execution.started`, `.succeeded`, `.failed`, `.interrupted` op `/api/event` | Begin en einde van een beurt. `server/downstream-hooks.ts` leest de stroom en geeft ze door per project. De engine herhaalt gemiste gebeurtenissen niet; daarom bestaat `pruneLive` |
| `GET /api/session/active` | Welke sessies lopen, achter `runningSessions` |

### 7.4 De interne API

| Lid | Doet |
|---|---|
| `routes` | De routes van §7.1 |
| `start(host)`, `stop()` | Begin en einde |
| `started()` | Zijn de bewaarde routines geladen? |
| `ensureSystem(spec)` | Systeemroutine maken of bijwerken. `spec`: `system`, `workspaceId`, `name`, `prompt`, `schedule`, `model`, `brains` |
| `removeSystem(prefix)` | Systeemroutines met deze sleutel of dit begin van de sleutel weghalen, met hun runs |
| `setSystemModel(prefix, model)` | Hun model zetten; loopt als het model in de instellingen van de agent verandert (§6.7) |
| `runSystem(system)` | Nu draaien; `null` als ze niet bestaat |
| `systemRoutines(prefix)` | Lijst, met `lastRun` |
| `liveSystemRuns()` | `{ sessionId, workspaceId, system }[]` van lopende runs |
| `tick()`, `answerBrainQuestions()` | Eén ronde van elke klok, voor tests |

`createRoutinesHooks` kent de opties `stateDirectory`, `environment`, `now`, `tickMs`, `mcpWaitMs`, `permissionPollMs`,
`providerId` en `answerBrainReads`. In de app is alleen de laatste gezet; de andere zijn er voor tests.

### 7.5 Foutcodes van een run

| Code | Wanneer | Zin in de app |
|---|---|---|
| `run_start_failed` | Geen sessie, of een fout onderweg | "This run could not start. Try again." |
| `run_prompt_failed` | De engine weigerde de opdracht | staat in `app/copy/server.ts`; zie FR-030 |
| `run_lost` | Het einde is gemist | idem |
| `run_interrupted` | De app sloot tijdens de run | wordt niet getoond, omdat de run op `cancelled` staat (RG-11) |
| `workspace_not_found` | Het project bestaat niet meer | idem; ook de reden bij "Needs attention" |

`readRun` en `readRoutine` in `app/backend/live/index.ts` halen de code door `sentenceFor` (`app/backend/errors.ts`). Een
code die de app niet kent, wordt `null`.

### 7.6 Hulpmiddelen van de AI

Dit onderwerp voegt geen hulpmiddel toe: de AI kan geen routine maken of wijzigen. Wel beantwoordt
`brains/src/answers.ts` (`answerBrainReads`) vragen van een run over `breinen_brein_lezen` en `breinen_brein_zoeken`,
steeds voor één keer (`once`), als het project van de gevraagde teamkennis in `brains` van de routine staat. Los daarvan
beantwoordt `answerProjectReads` in `brains/src/server-hooks.ts` met dezelfde functie de vragen van elke lopende sessie
van een project, ook die van een run, voor de leeslijst van dat project (`registry.allReads`); dat gebeurt elke 1,5
seconde (`readsEveryMs`) en alleen met `teamKnowledge` aan. Een vraag die in geen van beide lijsten past, blijft open.
De invoer en uitvoer van die hulpmiddelen staan in [het plan van engine-en-toegang](../engine-en-toegang/plan.md) §7.5;
wat ze doen en wanneer ze weigeren, staat in [het plan van teamkennis](../teamkennis/plan.md) §7.5.

### 7.7 De backend-interface van de app (`app/backend/types.ts`)

| Methode | Live | Demo |
|---|---|---|
| `routines.list(projectId of null)` | `GET`, met `?workspaceId=`; leeg zonder de route | uit de toestand |
| `routines.create(RoutineInput)` | `POST`; `brains` is altijd leeg zonder `teamKnowledge` | bewaart zonder controle van het schema |
| `routines.update(id, RoutinePatch)` | `PATCH`; `projectId` wordt `workspaceId`; `brains` alleen met `teamKnowledge` | wist `needs_attention` alleen als de wijziging `model` of `schedule` bevat, ook met dezelfde waarde; de editor stuurt beide altijd mee |
| `routines.remove(id)` | `DELETE` | haalt ook de runs weg |
| `routines.run(id)` | `POST …/run`, leest `data` | speelt een run na |
| `routines.runs(id)` | `GET …/runs`; leeg zonder de route | uit de toestand |

- `RoutineInput`: `projectId`, `name`, `prompt`, `model`, `schedule`, `brains`. `RoutinePatch`: elk deel daarvan, plus
  `state` zonder `needs_attention`.
- `Routine` in de app heeft `projectId` in plaats van `workspaceId`, en geen `system`.
- Zonder de route gooien schrijvende methoden `unsupported`. Een antwoord dat niet te lezen is, geeft `done_unread`: het
  is gelukt, maar de lijst moet ververst worden.
- `readRun` maakt van een onbekende status `queued` ("In the queue"). Zo'n status stuurt de huidige server niet.
- `attention.list()` geeft voor een routine `{ kind: "routine", projectId, routineId, name, reason, detail, model, at }`,
  met `reason` `needs_attention`, `failed` of `missed`, voor routines die niet gearchiveerd zijn.

## 8. Achtergrondwerk en tijden

| Wat | Waarde | Naam | Waar |
|---|---|---|---|
| Ronde van de planner | 30 seconden | `tickMs` | `routines/src/routines.ts` |
| Leesvragen van runs beantwoorden | 1,5 seconde | `permissionPollMs` | idem |
| Leesvragen beantwoorden voor de leeslijst van een project, ook in runs | 1,5 seconde | `readsEveryMs` | `brains/src/server-hooks.ts` |
| Te laat telt als gemist | 10 minuten | `MISSED_AFTER_MS` | idem |
| Run kan als kwijt gelden | 60 seconden na het begin | los getal in `pruneLive` | idem |
| Wachten op de MCP-server `breinen` | 20 seconden, elke 500 milliseconden | `mcpWaitMs` | idem |
| Runs per routine | 50 | `RUNS_KEPT` | idem |
| Naam en opdracht | 120 en 20.000 tekens | losse getallen in `input` | idem |
| Vooruit zoeken | 370 dagen; 5 keren per berekening | lus in `automationOccurrences` | `types/automation-schedule.ts` |
| Verzoek aan de engine | 60 seconden | `AbortSignal.timeout` in `engineRequest` | `server/downstream-hooks.ts` |
| Stroom van gebeurtenissen | opnieuw verbinden na 2 seconden; projecten bijwerken elke 5 seconden | losse getallen in `createSessionActivityFeed` | idem |
| Sessie met onleesbare map telt als lopend | 10 minuten | `UNREADABLE_SESSION_BUSY_MS` | idem |
| Rondes controleren (§6.7) | 30 seconden, en 5 seconden na de start | `reconcileEveryMs` | `today/src/hooks.ts` |
| Verzoek van de app | 30 seconden | `timeoutMs` | `app/backend/live/http.ts` |
| Wachten op een server die nog start | de app wacht tot de engine klaar is (hooguit 120 seconden) en probeert het verzoek hooguit 2 keer opnieuw. Alleen een verbinding zonder `whenStarting`, zoals de vragen van `waitForEngine` zelf, herhaalt tot 45 seconden | `whenStarting`, `waitForEngine`, `STARTING_PATIENCE_MS` | `app/backend/live/http.ts`, `app/backend/live/index.ts` |
| Is de route er? | 5 seconden | `probe` | `app/backend/live/index.ts` |
| Lijst verversen | 30 seconden | `useRoutines` | `app/backend/queries.ts` |
| Runs van een routine verversen | 15 seconden | `useRoutineRuns` | idem |
| Aandacht verversen | 10 seconden | `useAttention` | idem |
| Sessies achter de runs | 15 seconden; 60 sessies zonder project | `useRunChats` | `app/features/routines/routines-page.tsx` |
| Klok van de demo | 15 seconden | `setInterval` | `app/backend/demo/index.ts` |

- Er is geen nieuwe poging na een mislukte run (FR-010) en geen grens aan runs tegelijk (FR-009).
- Alle klokken van de planner zijn `unref`: ze houden het proces niet open.
- Een computer die slaapt, zet de klok stil. Na het wakker worden geldt dezelfde grens van 10 minuten (RG-02).

## 9. De app

### 9.1 Schermen en hun toestanden

| Scherm | Leeg | Laden | Fout | Op slot |
|---|---|---|---|---|
| Lijst (`RoutinesPage`) | `StartersEmpty` met drie starters | `ListSkeleton` | de foutzin met een knop om opnieuw te proberen | titel met `Locked` en de tekst uit `copy.routines.locked`; geen "New"-knop |
| Detail (`RoutineDetail`) | geen runs: de lege tekst onder "Results" | `DetailSkeleton`; skelet bij de runs | "This routine no longer exists", ook als alleen de lijst niet laadt (RG-27); mislukken alleen de runs, dan de lege tekst onder "Results" (RG-30) | idem (RG-27) |
| Editor (`RoutineEditor`) | sjabloon of standaardschema | – | per veld; een fout van de server onderin | niet te openen zonder de route |
| Updates, zijkolom (`RoutinesSection`) | tekst met een link naar de lijst | skelet | de foutzin met de knop "Retry" (RG-31) | `Locked` (RG-31) |
| Voor jou (`RoutineCard`, `NextRoutineLine`) | de regel met de volgende routine | die van Voor jou | een mislukte lijst telt als geen routines (RG-31) | geen kaarten |
| Projectpagina, tabblad Sessions (`ProjectAttention` in `project-home.tsx`) | het blok ontbreekt | niets | niets | geen kaarten |
| Session info (`RoutineFacts`) | niets zonder routine bij de sessie | alleen de link, met "Started by a routine" als naam (RG-32) | idem | niets |

Wat wacht komt overal uit dezelfde lijst (`attentionList`, gelezen met `useAttention`), maar niet elke plek filtert
hetzelfde. Dat maakt uit voor de routines van My agent (dromen en de rondes van de agent):

| Plek | Leest | Routines van My agent |
|---|---|---|
| Teller in het gebruikersmenu | `useAttentionCounts().routines`: elk item met `kind: "routine"` | tellen mee (FR-065) |
| Palet | `useAttention` zonder filter op project, en `useRoutines(null)` | staan erin (FR-077) |
| Kaarten op Voor jou en de teller in de zijbalk | `useVisibleAttention` met de projecten uit `useSidebarProjects`, dat My agent weglaat | vallen weg (FR-075 a) |
| Volgende routine op Voor jou | `nextRoutine` over `useRoutines(null)` | tellen mee (FR-075 d en e); `DaySection` vindt er geen project bij |
| Projectpagina (`ProjectAttention`) | `useAttention`, alleen het eigen project | staan op de pagina van My agent (FR-075 f) |

### 9.2 Onderdelen

| Onderdeel | Wat het doet |
|---|---|
| `grouping.ts` | Zuivere regels: `routineGroup`, `groupRoutines`, `runOutcome`, `whenPhrase`, `runAt`, `suggestName` |
| `routines-page.tsx` | `RoutineRow`, `RunLine`, `OutcomeChip`, `RoutineMenu`, `ActiveSwitch`, `FixControl`, `RoutineDetail`, en `useRoutineActions` voor alle handelingen |
| `routine-editor.tsx` | `ScheduleEditor` met de zin, `UpcomingLine` met drie keren, `defaultSchedule`, en de velden onder "More options" |
| `starters.ts` | De drie starters; de teksten staan in `app/copy/starters.ts` |
| `app/lib/schedule.ts` | `nextOccurrences`, `missedOccurrence`, `resolveWallTime`, `describeSchedule`, `localTimezone` |
| `app/features/brain/brain-picker.tsx` | De keuze van teamkennis; toont niets als er geen andere teamkennis is |

De pagina is dezelfde voor alle projecten en voor één project; alleen `projectId` verschilt. In een project staat ze in
het tabblad Updates. `Frame` toont `PageHeader` met de titel alleen zonder `TopBarHost`; de projectpagina levert die
host altijd, dus daar staat geen titel boven de lijst en wordt `copy.routines.projectTitle` nooit getoond. De adressen
staan in `app/lib/router.ts` als `routines` en `project-routines`.

"Turn this into a routine" in de sessie opent de editor met de tekst van het bericht. Het model gaat alleen mee als het
afwijkt van het startmodel van het project, zodat een gewone sessie een routine op "Default model" geeft.

### 9.3 Capabilities

| Capability | Live | Demo | Wat ze poort |
|---|---|---|---|
| `routines` | `probe` van de route | aan | De pagina, de tellers, "Turn this into a routine", de zijkolom van Updates |
| `brains` | `probe` van `/bonzaiwork/brains` | aan | Samen met `teamKnowledge`: de keuze van teamkennis in de editor |
| `teamKnowledge` | de vlag `bonzaiworkTeamKnowledge` van de server | aan | De keuze van teamkennis en het meesturen van `brains` |

### 9.4 Sleutels en verversen

| Sleutel | Inhoud | Ongeldig na |
|---|---|---|
| `["routines", <projectId of "all">]` | lijst | elke handeling, op elke plek (`["routines"]` maakt alle varianten ongeldig) |
| `["runs", <routineId>]` | runs | handelingen op de pagina |
| `["routine-chats", <projectId of "all">]` | sessies achter de runs | handelingen op de pagina |
| `["attention"]` | wat er wacht | elke handeling, ook in de editor, behalve pauzeren vanuit Session info |
| `["summary", <projectId>]` | volgende keer per project | handelingen op de pagina en in de editor; vanuit Voor jou, Updates en het palet via `useRefreshAttention`, dat alle samenvattingen ververst |

### 9.5 Wat op het apparaat staat

Live bewaart de app zelf niets over routines. De koppeling van een sessie naar haar routine (`routineOfChat`) staat in
het geheugen en komt uit `lastRun`; daarom kent ze na herladen alleen de laatste sessie per routine (BG-09).

### 9.6 De demo

De demo speelt de planner na in het venster: `runRoutine`, `recordRun` en `refreshNextRun` in
`app/backend/demo/index.ts`. `seed.ts` zet vier routines klaar, zodat elke toestand te zien is:

| Id | Toestand |
|---|---|
| `r-week` | actief, laatste run geslaagd |
| `r-inbox` | actief, laatste run gemist |
| `r-closing` | aandacht nodig: het model bestaat niet meer |
| `r-social` | gepauzeerd, met een schema meerdere keren per dag |

De verschillen met de server staan in K11 en K13. De modelkeuze en "Connect Bonzai Key" zijn live in de praktijk niet te
zien: de server zet `needs_attention` alleen voor een verdwenen project, `FixControl` geeft zonder project `null`, en
`attentionList` slaat routines over waarvan het project er niet is (BG-05; uitzondering: RG-33). De vergrendelde "Run
now" met "Choose another model first" is live wel te zien.

### 9.7 Gaten in de app

- "Run now" op de pagina Routines gaat tijdens het starten niet uit (RG-04). `useRunRoutine` in Updates en `RoutineCard`
  op Voor jou doen dat wel.
- Buiten de pagina Routines kijkt niemand naar `status` van het antwoord op "Run now" (RG-15).
- Terugzetten uit het archief gebruikt `copy.projects.restored` (BG-11).
- Het detail onderscheidt "bestaat niet" niet van "niet geladen" en "op slot" (RG-27).
- `RoutineDetail` kijkt niet naar `runs.isError`: runs die niet laden, lijken op geen runs (RG-30).
- `chat-view.tsx` geeft `template` als nieuw object bij elke keer tekenen, en `RoutineEditor` vult zijn velden opnieuw
  als `template` verandert. Wat de gebruiker in de editor wijzigde, gaat dan verloren (RG-28, afgeleid).
- "More options" gaat bij een nieuwe routine niet open voor een meegegeven model: `defaultOpen` kijkt alleen naar
  `props.routine` en naar een model dat er niet meer is (FR-033).
- `startModel` valt terug op een ander model als het project geen standaardmodel heeft; de server doet dat niet (RG-29).

## 10. Schakelaars en koppelpunten

| Schakelaar | Standaard | Effect op routines |
|---|---|---|
| Een eigen releaseschakelaar | bestaat niet | – (K1) |
| `bonzaiworkTeamKnowledge` | uit | Uit: de keuze ontbreekt, `answerBrainReads` antwoordt niet. Bewaarde `brains` blijven staan, en een run wacht er nog steeds hooguit 20 seconden op (FR-063) |
| `bonzaiworkRootChats` | uit | Aan: een run start in de root van My agent, als teamkennis uit staat, niet op Windows en voor een project direct onder `10 Projects` (§6.3) |
| `BONZAIWORK_STATE_DIR` | door de desktop-app gezet | De map van `routines.json` |
| `BONZAIWORK_DREAMING=0` | niet gezet | De routine voor dromen verdwijnt, ook als de gebruiker dromen aan heeft |
| Dromen in de instellingen | uit | Aan: de routine `brein.dromen` bestaat meteen. Uit: ze bestaat niet |
| `BONZAIWORK_TODAY=0` | niet gezet | De drie rondes verdwijnen, ook als de gebruiker de agent aan heeft (kanttekening: BG-09 van [agent-rondes](../agent-rondes/spec.md)) |
| De agent in de instellingen van Voor jou | keuze van de gebruiker | Uit: de drie rondes verdwijnen |

Koppelpunten voor wie iets toevoegt:

- **Een nieuwe systeemroutine**: kies een sleutel met een eigen begin, roep `ensureSystem` pas aan als `started()` waar
  is, en ruim op met `removeSystem` als de functie uitgaat.
- **Een releaseschakelaar**: laat de routes weg in `createCombinedHooks`; de app zet zichzelf dan op slot. De
  systeemroutines hebben de planner wel nodig, dus die moet blijven draaien (afgeleid). Let op: dan blijven ook de eigen
  routines van de gebruiker op schema starten, zonder dat hij ze kan zien of pauzeren. Een schakelaar die de functie
  echt uitzet, moet in `tick` ook de routines zonder `system` overslaan. **[VOORSTEL]**
- **Een nieuwe foutcode**: `RunProblem` in `routines.ts` en een zin in `app/copy/server.ts`.

## 11. Ontwerpkeuzes en wat niet gekozen is

| Keuze | Waarom | Wat afviel, en waarom | Bron |
|---|---|---|---|
| De planner draait in het proces van de server | Bestanden, keys en engine zijn lokaal; er is geen eigen cloud | De planner in de cloud van OpenWork: `E6` en `E7` verbieden dat | `frontend-contract.md` §5.6, `eisen/harde-eisen.md` |
| Een gemiste keer vastleggen, niet inhalen | De gebruiker beslist zelf met "Run now" | Vanzelf inhalen bij het openen | R1: `frontend-contract.md` §7.4, `apps/bonzaiwork/README.md` |
| Dromen haalt wel in | Een droom dekt alles sinds de vorige | Gemiste nachten overslaan, zoals bij andere routines | [`dromen`](../../kennisbank/knowledge/besluiten/breinen/dromen.md) |
| Een run die toestemming nodig heeft, wacht | Een routine krijgt geen extra rechten | Vooraf alles toestaan, of na een tijd afbreken: geen motivering gevonden | R2: `frontend-contract.md` §8 (als vraag), `apps/bonzaiwork/README.md` |
| Een run is een gewone sessie via de eigen proxy | Connecties, providers en instructies zijn dan gelijk aan een sessie uit de app | Rechtstreeks naar de engine: dan ontbreken die stappen | opmerking bij `engineRequest` in `server/downstream-hooks.ts` |
| Eerst de volgende keer zetten, dan starten, en één ronde tegelijk | Een trage engine startte anders dezelfde keer nog eens | De volgende keer na de run zetten | opmerking "review #5" in `tick`, en de vierde test |
| "Default model" volgt het project op het moment van de run | Eén keuze per project, ook als ze verandert | Het model vastleggen bij het maken | [`voorkeursmodellen`](../../kennisbank/knowledge/besluiten/functies/voorkeursmodellen.md) (M1) |
| De server bewaart een code, de app maakt de zin | De app is Engels en de woorden staan op één plek | Zinnen van de server tonen | `ui-v3.md`, [`app-in-het-engels`](../../kennisbank/knowledge/besluiten/functies/app-in-het-engels.md) |
| Leesvragen automatisch beantwoorden per aangevinkt project en per run | De gebruiker koos het project vooraf; al het andere blijft vragen | Een algemene toestemming in de regels van de engine | `project-breinen-plan.md` §5.2; waarom het alternatief afviel: afgeleid uit de code, die per vraag `once` antwoordt |
| Wijzigen vraagt het token van de host | Een kijker met alleen het gewone token mag niets wijzigen | Alleen het gewone token | opmerking "review #5" bij `writable` |
| De schema's van OpenWork gebruiken | Getest en MIT, met zomertijd | Cron-uitdrukkingen: geen document overweegt ze | `frontend-contract.md` §5.6 |
| De app rekent voorbeelden zelf uit | Voorbeelden zijn er meteen, ook in de demo zonder server (afgeleid) | De route `/preview`, die bestaat maar niet gebruikt wordt | reden niet vastgelegd (K5) |
| Eén JSON-bestand | Reden niet vastgelegd | Een database: niet overwogen in een document | code |
| Grenzen van 10 minuten, 60 seconden, 50 runs, 120 en 20.000 tekens | Reden niet vastgelegd | – | code |
| Routines staan in het gebruikersmenu en in Updates | De zijbalk houdt alleen wat dagelijks nodig is | Een eigen plek in de zijbalk en een eigen tabblad, zoals in de vorige opzet | [`zijbalk-voor-jou`](../../kennisbank/knowledge/besluiten/functies/zijbalk-voor-jou.md), `ui-v2.md` |
| Resultaten eerst, de oplossing op de rij, de editor als zin | De pagina gaat over wat er gebeurde, niet over instellingen | Een lijst van instellingen | `ui-ux-overhaul.md` §8 |

## 12. Verschillen tussen documentatie en code

De tegenspraken met gevolgen voor het product staan in spec §13 (K1 tot en met K15). Voor wie de code leest, komt erbij:

| Waar | Wat het zegt | Wat de code doet |
|---|---|---|
| `frontend-contract.md` §7.4 | `Routine` en `RoutineRun` zonder `system` en `scheduledAt` | Beide velden bestaan (K4) |
| `frontend-contract.md` §5.6 | De app gebruikt `previewAutomationSchedule` en `formatAutomationSchedule` | De server gebruikt de eerste alleen voor `/preview`; de tweede gebruikt niemand hier (K5) |
| `apps/bonzaiwork/README.md` | Routines wachten op de routes en staan tot dan op slot | De routes zijn er |
| Opmerking bij `request` in `app/backend/live/http.ts` | Fouten krijgen "a Dutch sentence" | De zinnen zijn Engels |
| Opmerkingen bij de rij in `attention-cards.tsx` en bij `runSystem` in `routines.ts` | "Nu uitvoeren", "Nu bijwerken" | De knoppen zijn Engels |
| Opmerking in `routines.ts` bij `start` | "Missed while closed: recorded at the next tick, never run late" | Tot 10 minuten te laat start een run toch (K8) |
| `schedule.ts` in de app tegenover `types/automation-schedule.ts` | Zelfde regels | Twee uitwerkingen; geen test vergelijkt ze (BG-10) |

## 13. Tests en metingen

De tests zijn voor deze specificatie **niet opnieuw gedraaid**. Eén poging met het testbestand van het pakket stopte vóór
de eerste test, omdat de afhankelijkheden in de gelezen kopie niet geïnstalleerd waren.

| Bestand | Wat het bewijst | Draaien |
|---|---|---|
| `routines/test/routines.test.ts` (4 tests) | (1) plannen, op tijd starten met het juiste verzoek, uitkomst volgen, gemist na uren te laat, teruglezen na een herstart, pauzeren, 5 keren in de voorvertoning, onbekend project geweigerd; (2) leesvragen alleen voor eigen runs met `brains`, en niet meer na het einde; (3) het standaardmodel met stand, het eigen model zonder, een andere provider niet; (4) een engine die blijft hangen start één keer | `pnpm --filter @bonzaiwork/routines test` |
| Test van OpenWork in `@openwork/automations`: `packages/automations/src/schedule.test.ts` | De berekening van de server, met zomertijd en meerdere keren per dag; niet in de CI van BonzaiWork | `pnpm --filter @openwork/automations test` |
| `apps/server/test/downstream-hooks.test.ts`, `apps/server/test/opencode-v2-session-placement.test.ts` | De host van de planner: gebeurtenissen per project, lopende sessies, ook met een onleesbare map, het standaardmodel met stand, en waar een sessie hoort | `cd apps/server && bun test --conditions=development test/downstream-hooks.test.ts test/opencode-v2-session-placement.test.ts` |
| `hooks/test/server-hooks.test.ts` | De hooks gaan samen zonder dubbele route. De routes van routines worden er niet apart in genoemd | `pnpm --filter @bonzaiwork/server-hooks test` |
| `today/test/hooks.test.ts` | De rondes op de echte planner | `pnpm --filter @bonzaiwork/today test` |
| `brains/test/dream.test.ts` | Dromen op nagespeelde routines, met inhalen en wachten op `started()` | `pnpm --filter @bonzaiwork/brains test` |
| `brains/e2e/brains.e2e.ts`, stap 7 | Met de echte server en engine en een nagespeeld model: een routine leest de teamkennis in haar `brains` zonder klik en eindigt als geslaagd; een routine zonder blijft wachten. Verderop: dromen aan maakt de routine `brein.dromen` (03:00, elke dag, `gpt-6-luna`), die met een ander model draait | `pnpm --filter @bonzaiwork/brains e2e` |
| `app/features/routines/grouping.test.ts` (6 tests) | Groepen en volgorde, gepauzeerd is niet gemist, de uitkomst met een wachtende sessie, tijden in woorden, naam uit de opdracht | `pnpm --filter @bonzaiwork/app test` |
| `app/lib/schedule.test.ts` (8 tests) | Volgende keren, zomertijd, eenmalig, alleen de laatste gemiste keer (demo), schema's in woorden | idem |
| `app/backend/demo/index.test.ts` | De volgorde van aandacht en de routines uit de voorbeelddata | idem |
| `app/backend/live/brains.test.ts` | De routine van dromen in de instellingen | idem |
| `app/features/home/model.test.ts`, `app/features/project/project-model.test.ts`, `app/lib/router.test.ts` | Volgende routine, de regel in Updates, de adressen | idem |

CI (`.github/workflows/bonzaiwork.yml`) draait de typecheck en de tests van het pakket en van de app, de
servertests uit de tabel en de e2e van `brains/`.

**Niet getest:**

- op de server: `run_lost`, `run_interrupted`, `run_prompt_failed`, `workspace_not_found`, een kapot bestand, een
  alleen-lezen apparaat, een eenmalige routine, de grens van 10 minuten zelf, 50 runs, afkappen van naam en opdracht;
- de systeemroutines in het eigen pakket; met de echte planner zijn ze alleen via `today/test/hooks.test.ts` (de rondes)
  en `brains.e2e.ts` (dromen) getest;
- `routines-page.tsx` en `routine-editor.tsx`: geen test van de schermen;
- gelijke uitkomst van de twee berekeningen van tijd;
- een geplande run met een echt model, en Windows.

Er zijn geen metingen van hoe snel een run na zijn tijd begint.

## 14. Code-kaart en herleidbaarheid

### 14.1 Waar wat staat

| Bestand | Wat |
|---|---|
| `routines/src/routines.ts` | De planner: typen, opslag, klok, runs, controle, routes, systeemroutines |
| `routines/src/index.ts` | Wat het pakket naar buiten geeft |
| `routines/test/routines.test.ts` | De tests van de planner |
| `routines/package.json`, `routines/tsconfig.json` | Het pakket `@bonzaiwork/routines` |
| `types/automations.ts` | De schema's (Zod), upstream |
| `types/automation-schedule.ts` | De berekening van keren, upstream |
| `packages/automations/src/schedule.test.ts` | De tests daarvan, upstream |
| `hooks/src/server-hooks.ts`, `hooks/test/server-hooks.test.ts` | De planner koppelen aan `brains/` en `today/` |
| `hooks/src/release-features.ts` | De vlag `bonzaiworkTeamKnowledge` op de server |
| `server/downstream-hooks.ts`, `apps/server/test/downstream-hooks.test.ts`, `apps/server/test/opencode-v2-session-placement.test.ts` | De host: verzoeken, gebeurtenissen, lopende sessies, standaardmodel, de plaats van een sessie, met tests |
| `server/workspace-default-model.ts` | Het standaardmodel van een project |
| `server/server.ts` | De volgorde van starten, en de proxy met `sessionPlacement` |
| `brains/src/answers.ts` | Leesvragen beantwoorden, voor runs en voor de leeslijst van een project |
| `brains/src/dream.ts`, `brains/src/server-hooks.ts`, `brains/test/dream.test.ts` | De routine voor dromen; `server-hooks.ts` ook de leeslijst van een project (`answerProjectReads`) |
| `brains/src/project-root.ts` | `rootPlacement`: wanneer een run in de root van My agent start (`bonzaiworkRootChats`) |
| `brains/e2e/brains.e2e.ts` | Stap 7: routines met en zonder `brains`; verderop de routine van dromen |
| `today/src/agent.ts`, `today/src/hooks.ts`, `today/test/hooks.test.ts` | De rondes van de agent |
| `apps/bonzaiwork/desktop-main/main.ts` | Zet `BONZAIWORK_STATE_DIR` |
| `apps/bonzaiwork/scripts/build-electron-entry.mjs` | Neemt de hooks mee in de app |
| `.github/workflows/bonzaiwork.yml` | Typecheck en tests in CI |
| `app/features/routines/routines-page.tsx` | Lijst, detail en handelingen |
| `app/features/routines/routine-editor.tsx` | De editor |
| `app/features/routines/grouping.ts`, `app/features/routines/grouping.test.ts` | Groepen, uitkomsten en namen, met tests |
| `app/features/routines/starters.ts`, `app/copy/starters.ts` | De drie starters |
| `app/lib/format.ts` | Tijden en duur in woorden |
| `app/components/top-bar.tsx`, `app/components/ui/callout.tsx` | De kop van de pagina; de kaart in het detail en op Voor jou |
| `app/lib/schedule.ts`, `app/lib/schedule.test.ts` | Tijden en zinnen in de app, met tests |
| `app/lib/router.ts`, `app/lib/router.test.ts`, `app/app.tsx` | De adressen |
| `app/backend/types.ts`, `app/backend/queries.ts`, `app/backend/errors.ts` | Typen, sleutels en zinnen bij codes |
| `app/backend/live/index.ts`, `app/backend/live/http.ts`, `app/backend/live/brains.test.ts` | De live-backend |
| `app/backend/models.ts` | De keuzelijst en het startmodel achter "Default model (<naam>)" |
| `app/backend/live/brains.ts`, `app/backend/demo/brains.ts` | De routine van dromen lezen voor de instellingen; de demo speelt haar na als `r-dromen` en zet haar niet in de lijst met routines |
| `app/backend/demo/index.ts`, `app/backend/demo/seed.ts`, `app/backend/demo/index.test.ts` | De demo |
| `app/features/brain/brain-picker.tsx` | De keuze van teamkennis |
| `app/features/brain/dreaming-settings.tsx`, `app/features/today/agent-settings.tsx` | Instellingen die naar systeemroutines verwijzen |
| `app/features/chat/chat-view.tsx`, `app/features/chat/message-view.tsx` | "Turn this into a routine" |
| `app/features/chat/session-info.tsx`, `app/features/chat/chat-list.tsx`, `app/features/chat/project-home.tsx`, `app/features/chat/session-cache.ts` | Een sessie die van een routine komt; `project-home.tsx` toont ook de kaarten van het project |
| `app/features/project/updates-tab.tsx`, `app/features/project/project-model.ts`, `app/features/project/project-model.test.ts`, `app/features/project/project-page.tsx` | Updates van een project |
| `app/features/home/visible.ts`, `app/features/home/model.ts`, `app/features/home/model.test.ts`, `app/features/home/attention-cards.tsx`, `app/features/home/attention-section.tsx`, `app/features/home/sections.tsx`, `app/features/home/home-page.tsx` | Voor jou |
| `app/features/projects/use-listed-projects.ts`, `app/features/projects/projects-page.tsx` | De teller en de redenen in de projectenlijst |
| `app/features/shell/command-palette.tsx`, `app/features/shell/user-menu.tsx` | Het palet en het gebruikersmenu |
| `app/features/settings/app-settings.tsx`, `app/features/settings/models.tsx` | Verwijzingen in de instellingen |
| `app/copy.ts`, `app/copy/server.ts`, `app/copy/project.ts`, `app/copy/session.ts`, `app/copy/shell.ts`, `app/copy/global.ts`, `app/copy/home.ts` | De teksten |

### 14.2 Van eis naar code en test

"geen" betekent: geen test gevonden die deze eis bewaakt.

| Eisen in spec.md | Code | Tests |
|---|---|---|
| FR-001, FR-002 | `routines.ts` › `start`, `tick` | `routines.test.ts` (1), met de klok met de hand |
| FR-003, FR-004 | `tick`, `ticking`, `void start` | `routines.test.ts` (4) |
| FR-005, FR-006 | `tick`, `MISSED_AFTER_MS` | `routines.test.ts` (1): gemist; één run na meer uitgevallen keren: geen |
| FR-007 | `tick` | alleen 30 seconden te laat, in `routines.test.ts` (1) |
| FR-008 | `schedule` in `routines.ts` | `routines.test.ts` (1) voor pauzeren; eenmalig: geen |
| FR-009, FR-010 | geen grens en geen herhaling in `start` en `tick`; `dream.ts` › `reconcile` | `dream.test.ts` voor het inhalen; de rest geen |
| FR-011 | `hooks/src/server-hooks.ts` › `start` | geen |
| FR-012 tot en met FR-016 | `types/automations.ts`, `types/automation-schedule.ts`, `parseSchedule` | `schedule.test.ts` van OpenWork; `app/lib/schedule.test.ts`; de grens van 370 dagen: geen |
| FR-017 | `app/lib/schedule.ts` › `nextOccurrences`; `UpcomingLine` | elk heeft eigen tests; gelijkheid: geen |
| FR-018 | `describeSchedule`; `copy.routines.scheduleWords` | `app/lib/schedule.test.ts` |
| FR-019, FR-020, FR-025 | `start` in `routines.ts`; `engineRequest` | `routines.test.ts` (1); `brains.e2e.ts` stap 7 |
| FR-021 | `server/downstream-hooks.ts` › `downstreamSessionPlacement`, aangeroepen door de proxy in `server/server.ts`; `brains/src/server-hooks.ts` › `sessionPlacement`; `brains/src/project-root.ts` › `rootPlacement` | `routines.test.ts` (1) voor de map van het project; de root bij [project-chat-root](../project-chat-root/spec.md) |
| FR-022 tot en met FR-024 | `runModel` | `routines.test.ts` (3) |
| FR-026 | `onActivity` | `routines.test.ts` (1) voor geslaagd; `brains.e2e.ts` stap 7; gestopt en mislukt: geen |
| FR-027 | `onActivity` (wachten is geen einde); `runModeState` in `server/server.ts` (de projectinstelling op slot) | `brains.e2e.ts` stap 7: de vraag blijft open |
| FR-028 | `pruneLive`; `runningSessions` | geen in dit pakket |
| FR-029 | `load` | geen |
| FR-030 | `RunProblem`, `RunProblemError`; `sentenceFor`, `app/copy/server.ts` | geen voor de codes van runs |
| FR-031 | `start` in `routines.ts` | geen |
| FR-032, FR-033, FR-035 tot en met FR-040 | `routine-editor.tsx` › `RoutineEditor`, `ScheduleEditor`, `defaultSchedule`, `ZONES` | geen |
| FR-034 | `suggestName` | `grouping.test.ts` |
| FR-041 | `input` in `routines.ts` | `routines.test.ts` (1) alleen voor het project |
| FR-042 | `input` | geen |
| FR-043 | route `POST /bonzaiwork/routines` | `routines.test.ts` (1) |
| FR-044, FR-045 | route `PATCH`; `input` | `routines.test.ts` (1) voor pauzeren; de rest geen |
| FR-046 | `starters.ts`, `StartersEmpty` | geen |
| FR-047 | `chat-view.tsx`, `message-view.tsx` | geen |
| FR-048, FR-049 | `useRoutineActions`, `ActiveSwitch`, `RoutineMenu`; `PATCH` met `state` | `routines.test.ts` (1) voor pauzeren op de server |
| FR-050 | route `DELETE`; `useRoutineActions` › `remove` | geen |
| FR-051 | route `/run`; `runNow`; `start` (verdwenen project) | `routines.test.ts` (2); een verdwenen project: geen |
| FR-052 | `RoutineDetail`, `LockedButton` | geen |
| FR-053 | `auth: "host-token"`; `headers` in `http.ts` | geen in dit pakket; het e2e-script gebruikt het token van de host |
| FR-083 | `RoutineMenu` in `routines-page.tsx` | geen |
| FR-054 | `ensureSystem`; `setSystemModel`, aangeroepen in `today/src/hooks.ts` | `today/test/hooks.test.ts` |
| FR-055, FR-056 | `today/src/agent.ts`, `today/src/hooks.ts`, `brains/src/dream.ts`; `removeSystem` | `today/test/hooks.test.ts`, `dream.test.ts` |
| FR-057 | `started`; `dream.ts` › `reconcile` | `dream.test.ts`; de rondes wachten niet (BG-07) |
| FR-058 | `input` (neemt `system` niet over); `readRoutine` (geeft het niet door) | geen |
| FR-059 | `liveSystemRuns` | `today/test/hooks.test.ts`, `dream.test.ts` |
| FR-060 | `answerBrainQuestions`; `brains/src/answers.ts`; `brains/src/server-hooks.ts` › `answerProjectReads` | `routines.test.ts` (2); `brains.e2e.ts` stap 7; de leeslijst alleen met een gewone sessie, verderop in `brains.e2e.ts` |
| FR-061 | `brain-picker.tsx`; `RoutineEditor` | geen |
| FR-062 | `brainToolsReady` | indirect: `brains.e2e.ts` stap 7; de grens van 20 seconden: geen |
| FR-063 | `brains/src/server-hooks.ts` › `answerBrainReads`; `app/backend/live/index.ts` › `create`, `update` | geen gevonden voor routines met de vlag uit |
| FR-064 | `router.ts`, `project-page.tsx`, `RoutinesPage`, `Frame`; `app.tsx` › `needsOnboarding` | `router.test.ts` voor de adressen |
| FR-065 | `user-menu.tsx`, `useAttentionCounts` (laat My agent niet weg, §9.1), `app-settings.tsx` | geen |
| FR-066 | `grouping.ts` › `routineGroup`, `groupRoutines` | `grouping.test.ts` |
| FR-067, FR-068 | `runOutcome`, `RunLine`, `OutcomeChip` | `grouping.test.ts` |
| FR-069, FR-070 | `FixControl`, `RoutineDetail` | geen |
| FR-071 | `queries.ts`, `useRunChats` | geen |
| FR-072 | `useRoutineActions`, `RoutineEditor` | geen |
| FR-073 | `probe`; `capabilities.routines` | geen gevonden voor routines |
| FR-084 | `app/features/home/attention-cards.tsx` › `RoutineCard`, `Context`; `app/lib/format.ts` › `formatTime`, `formatWhen`, `formatDateTime`, `relativeTime`, `formatDuration`; `grouping.ts` › `whenPhrase`, `runAt` | `grouping.test.ts` voor `whenPhrase`; de rest geen in dit onderwerp |
| FR-074 | `updates-tab.tsx` › `RoutinesSection`; `buildUpdates`; `nextRoutine` | `project-model.test.ts`, `app/features/home/model.test.ts` |
| FR-075 | `attentionList` (live), `useVisibleAttention` en `useSidebarProjects` (laten My agent weg, §9.1), `nextRoutine`, `RoutineCard`, `NextRoutineLine`; `project-home.tsx` › `ProjectAttention` | `app/backend/demo/index.test.ts` (volgorde), `app/features/home/model.test.ts` |
| FR-076 | `projects-page.tsx`; `copy.projects.routineReason` | geen |
| FR-077 | `command-palette.tsx`, met `useAttention` zonder filter op My agent (§9.1) | geen |
| FR-078 | `chat-list.tsx`, `session-info.tsx` › `RoutineFacts`, `routineOfChat` | geen voor live |
| FR-079 | `createRoutinesHooks` (map en bestand); `apps/bonzaiwork/desktop-main/main.ts` | `routines.test.ts` (1): teruglezen |
| FR-080 | `addRun`, `RUNS_KEPT` | geen |
| FR-081 | `save` | geen voor de rechten of een fout tijdens het schrijven |
| FR-082 | `load` | geen |

## 15. Herbouwen: volgorde, afhankelijkheden en valkuilen

### 15.1 Wat er eerst moet zijn

1. De server met zijn aanhaakpunt en de engine: `engineRequest`, `onSessionActivity` en `runningSessions`. Zonder
   gebeurtenissen per project is geen uitkomst vast te leggen.
2. [LiteLLM en keys](../litellm-en-keys/spec.md): zonder key start geen beurt.
3. [Modellen](../modellen/spec.md), voor het standaardmodel van een project, en [projecten](../projecten/spec.md).
4. [Sessies](../sessies/spec.md) en [chat](../chat/spec.md) in de app, omdat een run daar leesbaar wordt en daar om
   toestemming vraagt.
5. [Teamkennis](../teamkennis/spec.md), alleen voor groep G van de spec.
6. Pas daarna: [dromen](../dromen/spec.md) en [agent-rondes](../agent-rondes/spec.md), die op de interne API staan.

### 15.2 Bouwvolgorde

1. De typen en het bestand: `load`, `save`, `view`. Test met een kapot bestand voordat je verdergaat.
2. De klok, met `now` en `tickMs` als opties, zodat tests de tijd zelf zetten.
3. `start`, `onActivity`, `pruneLive`, tegen een nagespeelde host.
4. De routes met controle, en het token van de host.
5. De koppeling in `createCombinedHooks`.
6. In de app: `app/lib/schedule.ts` en `grouping.ts` als zuivere functies met tests, dan de backend (demo en live), dan
   de pagina en de editor, dan de zes andere plekken.
7. De interne API voor systeemroutines, met `started()`.
8. De teamkennis per routine, achter de vlag. Het wachten op de hulpmiddelen (`brainToolsReady`) hoort niet achter de
   vlag (FR-062).

### 15.3 Valkuilen

| Valkuil | Wat er gebeurt | Wat de code doet, of zou moeten doen |
|---|---|---|
| De volgende keer pas na de run zetten | Een trage engine start dezelfde keer nog eens | Eerst plannen, dan starten (review #5) |
| Vertrouwen op het einde uit de stroom van gebeurtenissen | Na een herstart van de engine blijft een run voor altijd lopen | `pruneLive` |
| De hulpmiddelen van `breinen` meteen verwachten | De engine verbindt MCP-servers per map pas na het eerste verzoek; een routine is vaak de eerste sessie na het openen | `brainToolsReady` |
| Een systeemroutine maken vóór het laden | De eerste opslag wist de routines van de gebruiker | `started()`. Dromen gebruikt het, de rondes nog niet (BG-07) |
| Een kapot bestand | De planner start niet, en de eerste wijziging wist alles | Niet opgelost (BG-06). Bij herbouw: het kapotte bestand opzij zetten en het melden |
| De planner vóór de engine starten | Een run binnen de 10 minuten mislukt bij het openen | Niet opgelost (RG-01, `OV-03`) |
| Zinnen bewaren in plaats van codes | Oude zinnen blijven in de verkeerde taal in het bestand staan | Codes; de lezer verdraagt een oude zin, maar toont haar niet |
| Het model van het project vastleggen bij "Turn this into a routine" | De routine volgt het project niet meer | Het model gaat alleen mee als het afwijkt |
| Rekenen met een vaste dag van 24 uur | Rond de zomertijd draait 09:00 een uur te vroeg of te laat | Rekenen in kloktijd per zone |
| Een antwoord 200 op "Run now" lezen als gestart | De app zegt "Started" bij een mislukte start | Alleen de pagina Routines kijkt naar `status` (RG-15) |
| De editor opnieuw vullen als `template` verandert | Vanuit een sessie verliest de gebruiker wat hij typte zodra de sessie opnieuw tekent | Niet opgelost (RG-28). Bij herbouw: vul de velden alleen bij het openen |

### 15.4 Wat de tests als aanvaller bewaken

- Een engine die nooit antwoordt: de vierde test van `routines.test.ts` laat `POST /api/session` hangen en doet drie
  rondes; er mag één sessie zijn.
- Een run die leest wat hij niet noemde: de tweede test geeft een routine zonder `brains` dezelfde kans en verwacht geen
  antwoord. Stap 7 van `brains.e2e.ts` doet dat met de echte engine en verwacht een vraag die open blijft.
- Een standaardmodel van een andere provider: de derde test verwacht dat er geen model meegaat.

### 15.5 Niet overnemen

- De status `queued` en de aanleiding `recovery`, met hun teksten (BG-12).
- De eigenschap `onSaved` van `RoutineEditor`: niemand geeft haar mee.
- De dubbele controle op `readOnly` in de route om te maken; `writable` doet het al.
- `/bonzaiwork/routines/preview`, als de app zelf blijft rekenen; of juist andersom, met één berekening.
- De modelkeuze en "Connect Bonzai Key" bij aandacht nodig, zolang de server die toestanden niet zet, en "Choose another
  model first" op de vergrendelde "Run now": bij een verdwenen project past die tekst niet (BG-05, `OV-08`).
- `copy.routines.projectTitle` ("Routines in <project>"): nergens te zien (FR-064).
- `copy.projects.restored` bij een routine (BG-11).
- Van upstream: `recoverableAutomationOccurrence`, dat bij inhalen hoort.

## 16. Open werk

| Wat | Waarom | Spec |
|---|---|---|
| Het bestand beschermen: kapotte JSON opzij zetten, en de rondes laten wachten op `started()` | Een gebruiker kan nu al zijn routines verliezen | BG-06, BG-07, `OV-09` |
| Wachten op de engine bij het starten | Een run bij het openen mislukt waarschijnlijk | RG-01, `OV-03` |
| Een mislukte start overal als fout tonen | De app zegt nu "Started" | RG-15, `OV-07` |
| Beslissen over model en key als aandacht nodig, en de schermen daarop aanpassen | De schermen bestaan, de toestand niet | BG-05, `OV-08` |
| Beslissen over dubbele runs, eenmalige routines en gepauzeerde routines op Voor jou | Nu alleen gevolg van de code | `OV-01`, `OV-02`, `OV-04` |
| Beslissen wat er met routines van een verwijderd project gebeurt | Ze blijven staan | BG-08, `OV-10` |
| Systeemroutines herkenbaar maken, en alleen-lezen ook voor de klok beslissen | Wijzigingen worden ongemerkt teruggezet; geplande runs gaan door | `OV-05`, `OV-06` |
| R1 en R2 in de kennisbank zetten | Ze staan alleen in het contract en de README | `OV-11` |
| Beslissen over een schakelaar | `AGENTS.md` vraagt erom | K1, `OV-12` |
| De tests uit "Niet getest" (§13), te beginnen met een kapot bestand, `run_lost`, eenmalig en de gelijkheid van de twee berekeningen | Dit zijn de plekken waar gegevens of tijden stil fout gaan | BG-06, BG-10 |
| Meten op Windows: opslaan met een virusscanner, en tijdzones | Niet gemeten | NFR-09 |
| Kleine fouten in de app: "Run now" tijdens het starten, "Project restored", het detail bij een mislukte lijst of mislukte runs, en de editor die vanuit een sessie zijn velden terugzet | Verkeerde tekst, dubbele run, of verloren invoer | RG-04, BG-11, RG-27, RG-28, RG-30 |
