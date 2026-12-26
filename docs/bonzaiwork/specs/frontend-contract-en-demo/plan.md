# Het contract tussen app en backend, en de demo: plan zoals gebouwd

Hoe de ene interface `Backend` gebouwd is, hoe de echte uitvoering (live) met de lokale server praat, en hoe de demo
alles in de browser naspeelt. Wat het doet en waarom, staat in [spec.md](spec.md); de nummers `FR-…`, `NFR-…`, `RG-…`,
`BG-…`, `K…` en `OV-…` verwijzen daarheen.

| | |
|---|---|
| **Status** | Gebouwd. Live draait via de server en engine v2; de demo draait in de browser **[DEMO]**. Op slot: verbruik, zoeken in berichten, opnames, leden en samen werken **[OP SLOT]**. Achter een vlag: teamkennis, eigen online opslag en persoonlijke connecties **[VLAG UIT]** |
| **Peildatum** | 25 december 2026, code gelezen op `986ab2457` |
| **Bouwdocumenten** | [`frontend-contract.md`](../../frontend-contract.md) (deels verouderd, zie §12), [`ontbrekende-server-routes.md`](../../ontbrekende-server-routes.md), [`ui-v2.md`](../../ui-v2.md) (V2-6), [`ui-v3.md`](../../ui-v3.md) (V3-2, V3-5), [contract van fase 6](../../to-do/delen-op-verzoek-fase6/contract.md) (D1), [besluiten](../../to-do/delen-op-verzoek-fase7/besluiten.md) en [werklijst](../../to-do/delen-op-verzoek-fase7/werklijst.md) van fase 7 |
| **Architectuur in de kennisbank** | [`ui-app`](../../kennisbank/knowledge/architectuur/ui-app.md), [`engine-v2`](../../kennisbank/knowledge/architectuur/engine-v2.md), [`server-hooks`](../../kennisbank/knowledge/architectuur/server-hooks.md), [`overzicht`](../../kennisbank/knowledge/architectuur/overzicht.md) |

## Hoe je dit leest

- Verwijzingen naar code noemen het bestand en de naam van een functie of constante, geen regelnummer: regels schuiven.
- Afkortingen voor paden:

  | Afkorting | Pad |
  |---|---|
  | `app/` | `apps/bonzaiwork/src/` |
  | `backend/` | `apps/bonzaiwork/src/backend/` |
  | `live/` | `apps/bonzaiwork/src/backend/live/` |
  | `demo/` | `apps/bonzaiwork/src/backend/demo/` |
  | `policy/` | `packages/bonzaiwork-policy/` |
  | `today/` | `packages/bonzaiwork-today/` |
  | `harness/` | `packages/bonzaiwork-harness/` |
  | `server-hooks/` | `packages/bonzaiwork-server-hooks/` |

- In routes staat `W` voor `/workspace/:id` en `E` voor `/workspace/:id/opencode2`. `H` betekent: de app eist hier het
  host-token.
- "Workspace" is in de code een project, "chat" een sessie, "brein" of `brain` is My agent of teamkennis, "harness" zijn de
  meegeleverde skills en opdrachten.
- "Afgeleid" betekent: het volgt uit de code, maar is niet in een draaiend systeem gezien.
- Dit onderwerp heeft geen eigen hulpmiddelen van de AI. Waar er een genoemd wordt, is dat de naam in de engine, zoals
  `breinen_brein_delen`: de naam van de MCP-server, een laag streepje, de naam van het hulpmiddel.
- De lange lijsten die de gebruiker raken (alle zinnen per code, de demoschakelaars, het zaad) staan in spec.md §9 en worden
  hier niet herhaald. Dit plan zegt waar ze in de code staan en hoe ze werken.

## 1. Samenvatting

Alle schermen praten met één TypeScript-interface: `Backend` in `backend/types.ts`. Er zijn twee uitvoeringen. Bij de start
kiest `backend/select.ts` er één en laadt alleen die.

- **Live** (`live/`) vertaalt elke methode naar een vraag aan de lokale OpenWork-server, met de BonzaiWork-routes
  (`/bonzaiwork/…`), de routes van OpenWork zelf en engine v2. Wat de server niet kan bewaren, staat in `localStorage`.
- **De demo** (`demo/`) houdt één toestand in het geheugen en in `localStorage` en speelt een AI na met vaste plannen.
- **`Capabilities`** zegt per functie of iets hier kan. Schermen kijken daarnaar, niet naar de uitvoering.
- **`backend/knowledge.ts` en `backend/knowledge-backend.ts`** liggen om beide uitvoeringen heen en houden alles over teamkennis
  en eigen online opslag weg als die uit staan.
- **`backend/queries.ts`** bevat de gedeelde querysleutels en ververstijden; enkele schermen hebben er zelf een (§8.2,
  §9.3).
- **`backend/errors.ts` en `app/copy/server.ts`** geven elke foutcode één Engelse zin, in beide uitvoeringen.

## 2. Technische context

| Onderwerp | Hoe |
|---|---|
| Taal en runtime | TypeScript (`^5.6.3`), in de browserlaag van Electron (`^43.7.5`) of in een gewone browser. Node `>=24.22.1 <25` om te bouwen |
| Pakket | `@bonzaiwork/app` in `apps/bonzaiwork`; scripts `dev`, `build`, `test`, `typecheck` |
| App | React met Vite (`^6.4.4`), TanStack Query (`^5.96.2`), Zustand (`^5.0.12`), `@base-ui/react` (`^1.4.1`) |
| Bouwen | `vite.config.ts`: poort 5183 vast (`strictPort`), `PORT` gaat voor; `base: "./"`; `__APP_VERSION__` uit `package.json`; doel es2022; losse chunks voor `react` en `markdown`; `live` en `demo` worden vanzelf eigen chunks door de dynamische import |
| Server | De OpenWork-server op het eigen apparaat, met de hooks uit `server-hooks/` |
| Engine | OpenCode v2 via `/workspace/:id/opencode2`. Engine v1 (`/workspace/:id/opencode`) wordt nooit gebruikt |
| Verkeer | `fetch` met JSON; gebeurtenissen als server-sent events, gelezen met `fetch` omdat een token mee moet |
| Opslag | `localStorage` van de app; verder het geheugen |
| Gedeelde pakketten | `@bonzaiwork/policy` (vaste namen, regels, foutcodes van teamacties), `@bonzaiwork/today/model` (keuzes van de dag), `@bonzaiwork/harness/items` (meegeleverde onderdelen). Alle drie zonder Node in het deel dat de app laadt |
| Testen | Vitest (`^5.0.5`), standaard in de Node-omgeving; schermtests met happy-dom (`21.0.4`) |
| Platformen | macOS, Windows, Linux. Paden worden met beide soorten schuine strepen gelezen |

## 3. Toets aan de harde eisen

De eisen staan in [`harde-eisen.md`](../../kennisbank/knowledge/eisen/harde-eisen.md) en
[`gouden-regel.md`](../../kennisbank/knowledge/eisen/gouden-regel.md).

| Eis | Hoe dit onderwerp eraan voldoet |
|---|---|
| E1 Zelfstandige app | Niets extra te installeren. De demo heeft zelfs geen server nodig |
| E2 Eigen UI | `apps/bonzaiwork` importeert niets uit `apps/app`; de clients voor server, engine en desktop zijn eigen code in `live/` |
| E3 Upstream mergebaar | Dit onderwerp wijzigt geen upstream-bestand. De prijs: een route van OpenWork die verandert, geeft hier geen compileerfout maar pas een fout bij het draaien (§15) |
| E4 LiteLLM enige provider | `PROVIDER_ID = "litellm"` in `live/engine.ts`; elk model gaat met die provider mee; de app gebruikt alleen engine v2, waar de server het afdwingt |
| E5 Virtual keys | De app stuurt een key één keer naar de server en krijgt daarna alleen een hint terug (`KeyState.keyHint`). De demo bewaart een getypte key wel leesbaar in `localStorage` (§5.3) |
| E6 Geen OpenWork-cloud | Geen verzoek van de app naar `*.openworklabs.com`. De ingebouwde connectie `openwork-cloud` en skills die met `openwork-cloud-` beginnen, worden verborgen |
| E7 Geen code uit `/ee` | Geen import |
| Gouden regel "importeren, niet aanpassen" | Gaat verder: er wordt ook niets geïmporteerd uit de app van OpenWork ([eigen-ui](../../kennisbank/knowledge/besluiten/platform/eigen-ui.md)) |
| `AGENTS.md`: gedrag achter een vlag | **Wijkt af.** Het contract, de demo en de metadata per apparaat hebben geen schakelaar; reden niet vastgelegd. De delen die de eigenaar uit de eerste release hield, hebben er wel een (§10) |

## 4. Architectuur

### 4.1 Overzicht

```text
 scherm (app/features/*)
    |  useBackend(), hooks uit backend/queries.ts
    v
 Backend (backend/types.ts)  ---- capabilities, mode, engine?
    |
    |  gekozen door backend/select.ts, met een dynamische import
    +-------------------------------+--------------------------------+
    v                               v
 live/index.ts                    demo/index.ts
    |- http.ts    request, probe     |- seed.ts        gezaaide toestand
    |- engine.ts  engine v2, SSE     |- replies.ts     de nagespeelde AI
    |- brains.ts  /bonzaiwork/brains |- brains.ts, team-layer.ts
    |- today.ts   /bonzaiwork/today  |- today.ts, extras.ts
    |- meta.ts, extras.ts            |- personal-connections.ts, harness.ts
    |- desktop.ts brug van Electron  |
    v                               v
 lokale server en engine v2        localStorage van de browser

 om beide heen: knowledge-backend.ts (limitBrains, limitToday), errors.ts, copy/server.ts,
                personal.ts, links.ts, @bonzaiwork/policy, @bonzaiwork/today/model
```

### 4.2 De onderdelen en wie wie aanroept

| Onderdeel | Taak | Aangeroepen door |
|---|---|---|
| `app/main.tsx` | Start: fouten bijhouden, thema, `createBackend()`, dan pas tekenen | de browser |
| `app/app.tsx` › `App` | Poort: geraamte, "niet bereikbaar", eerste start of de app | `main.tsx` |
| `backend/select.ts` › `wantsLive`, `createBackend` | Kiezen en laden | `main.tsx` |
| `backend/context.tsx` › `BackendProvider`, `useBackend` | De backend doorgeven. Zonder provider: `BackendProvider is missing`, een programmeerfout | alle schermen |
| `backend/types.ts` | Alle typen, `BackendError`, `ATTENTION_ORDER`, `sortAttention`, `storageAttention`, `shareAttention`, kleuren en iconen | iedereen |
| `backend/queries.ts` | Sleutels (`keys`), hooks, ververstijden, verversen na een wijziging | alle schermen |
| `live/index.ts` › `createLiveBackend` | Verbinding zoeken, vragen wat er kan, de interface samenstellen | `select.ts` |
| `live/http.ts` | Eén manier van vragen: kopregels, tijdslimiet, wachten op een startende server, fouten vertalen | alle bestanden in `live/` |
| `live/read.ts` | Velden lezen zonder typecast: `rec`, `field`, `str`, `num`, `bool`, `list`, `strings`, `data`, `items` | alle lezers in `live/` |
| `live/engine.ts` | Sessies, berichten, toestemmingen, vragen, aanmelden, gebeurtenissen van engine v2 | `live/index.ts` |
| `live/meta.ts`, `live/extras.ts` | Gegevens per project op dit apparaat; links, klanten, en eerlijk leeg voor opnames en leden | `live/index.ts` |
| `demo/index.ts` › `createDemoBackend` | De hele demo, met de andere bestanden in `demo/` als onderdelen | `select.ts` en ongeveer 28 testbestanden |
| `backend/knowledge.ts` | Pure functies: wat hoort bij het team, wat blijft zichtbaar | `knowledge-backend.ts`, `queries.ts`, beide uitvoeringen |
| `backend/knowledge-backend.ts` › `limitBrains`, `limitToday` | De grens om `brains` en `today` heen | beide uitvoeringen |
| `backend/errors.ts` › `serverError`, `sentenceFor` | Een code met zijn zin | beide uitvoeringen |
| `app/lib/storage.ts` | `localStorage` die nooit een fout geeft | live, demo en schermen |

### 4.3 Hoe `Backend` is ingedeeld

`mode` (`"demo"` of `"live"`), `capabilities` en `engine?` (alleen live), dan de groepen `keys`, `projects`, `chats`,
`attention`, `groups`, `interactions`, `composer`, `config`, `personalConnections`, `routines`, `brains`, `settings`,
`desktop`, `today`, `recordings`, `members`, `links`, `clients` en `feedback`, en de losse functies `status()` en
`subscribe()`. De methoden staan in §7. `reset()` hoort niet bij het contract: alleen de demo geeft het erbij terug
(§7.10), en `TechnicalGroup` kijkt met `"reset" in backend` of het er is.

### 4.4 De grens rond teamkennis en eigen online opslag

`limitBrains(brains, capabilities, verified)` geeft een nieuw object terug: een kopie van `brains` met controles ervoor.

- Een methode die alleen bij het team hoort (`addShared`, `job`, `unregister`, `setReads`, `restoreShared`, `decideShare`)
  gooit `unsupported` 501 zonder `teamKnowledge`. `reads` en `shares` geven een lege lijst.
- Een methode die alleen bij eigen online opslag hoort (`share`, `mergeWithAi`, `keepMineApart`, `attachRemote`) gooit
  hetzelfde zonder `remotePersonalStorage`.
- `checkRemote` en `trustHost` kijken naar de meegegeven soort. `confirmHostKey`, `repair` en `prepare` zonder sessie zoeken
  de soort eerst op als maar één van de twee aan staat.
- `prepare` op een niet bevestigde server antwoordt zelf `{waited: "updated", status: null}`.
- `list`, `history`, `harness`, `restore`, `adoptSkill`, `savePersonalSkill` en `decide` laten het teamdeel weg of weigeren
  het. Een voorstel met een id dat met `share_` begint, is een deelvoorstel.

`limitToday(today, teamKnowledge)` geeft `today` ongewijzigd terug als teamkennis aan staat. Anders geeft het een kopie
die het overzicht filtert met `personalToday`, `shareTodoPreview` en `shareTodo` altijd weigert met `unsupported`, en
vóór `setDone`, `focus`, `skip`, `closeDay`, `decidePlan` en `cleanup` controleert of de taak, het plan of het project
nog zichtbaar is. Een verborgen taak geeft `todo_not_found` 404; een verborgen plan of project geeft `unsupported`.
Beide functies werken op elke aanroep, ook een die niet van een scherm komt.

Wat over teamkennis gaat, bepaalt `backend/knowledge.ts`. Een toestemming is dat als de handeling `breinen_lijst`,
`brein_lezen`, `brein_zoeken` of `brein_delen` heet, met of zonder `breinen_` ervoor, of als een van de paden of de
reikwijdte (`scope`) een map `_gedeeld` bevat. Hoofdletters tellen niet en beide soorten schuine strepen worden gelezen.
Een vraag gaat over delen als een veld precies de titel `SHARE_QUESTION_HEADER` uit `@bonzaiwork/policy` heeft.

## 5. Opslag en schijfindeling

Dit onderwerp schrijft geen bestanden op schijf. Alles staat in `localStorage`, of in het geheugen.

### 5.1 De laag eronder: `app/lib/storage.ts`

`readLocal`, `writeLocal` (`null` wist), `readLocalJson`, `parseLocalJson`, `writeLocalJson`, `removeLocalPrefix` en
`subscribeLocal(voorvoegsel, luisteraar)`. Lezen geeft `null` als het niet lukt; schrijven gaat dan stil verloren.
`subscribeLocal` hoort wijzigingen uit dit venster en, via het `storage`-event, uit andere vensters.

### 5.2 Live, per apparaat

| Sleutel | Vorm | Waar |
|---|---|---|
| `bonzaiwork.meta.v1.<host met poort>` | `{ <projectId>: ProjectMeta }` | `live/meta.ts` › `DEVICE_KEY` |
| `bonzaiwork.failedChats.<host met poort>` | `{ <chatId>: { projectId, at, error: { kind, detail } of null } }` | `live/index.ts` › `failedChatStore` |
| `bonzaiwork.moved-to-auto.v1` | lijst van project-ids die de eenmalige overgang naar Auto gehad hebben | `live/index.ts` › `MOVED_TO_AUTO_KEY` |
| `bonzaiwork.share-declined.v1.<…>` | afgewezen deelvoorstellen; zie [teamkennis](../teamkennis/plan.md) | `lib/storage.ts` › `DECLINED_SHARES_PREFIX` |
| `bonzaiwork.starred-models.v1` | lijst van model-ids; zie [modellen](../modellen/plan.md) | `lib/storage.ts` › `STARRED_MODELS_KEY` |

`ProjectMeta`:

| Veld | Type | Leeg |
|---|---|---|
| `description` | tekst of null | null |
| `color`, `icon` | een van `PROJECT_COLORS`, een van `PROJECT_ICONS`, of null | null |
| `pinned` | boolean | false |
| `archivedAt` | tijd in ms of null | null |
| `pinnedChatIds`, `archivedChatIds` | lijst van ids | leeg |
| `chatNotes` | `{ <chatId>: tekst }` | leeg |
| `client` | tekst of null, zonder dubbele spaties | null |
| `links` | lijst van `{ id, title, url, addedAt }` | leeg |

Voorbeeld van `bonzaiwork.meta.v1.127.0.0.1:4096` (de poort is een voorbeeld):

```json
{
  "ws_abc": {
    "description": "Offertes voor dit jaar",
    "color": "jade",
    "icon": "briefcase",
    "pinned": true,
    "archivedAt": null,
    "pinnedChatIds": ["ses_1"],
    "archivedChatIds": [],
    "chatNotes": { "ses_1": "Wacht op de prijslijst" },
    "client": "Een bakkerij",
    "links": [{ "id": "l-mb1x2y3z-a1b2c3d4", "title": "Planning", "url": "https://voorbeeld.test/planning", "addedAt": 1766620800000 }]
  }
}
```

- `readMeta` leest elk veld apart en vult ontbrekende velden aan uit `EMPTY_META`. Een link zonder id of zonder geldig
  webadres valt weg. `withoutModelLists` haalt het oude veld `allowedModels` één keer weg.
- `serverMetaStore` doet hetzelfde via `GET /bonzaiwork/projects`, `GET /bonzaiwork/projects/:id` en `PATCH`. Geen enkel pakket
  heeft die routes, dus deze tak draait nooit (BG-01).
- De host in de sleutel bevat de poort. Krijgt de server een andere poort, dan vindt de app de oude gegevens niet. Of dat in
  de praktijk gebeurt, is niet vastgesteld **[NIET GEMETEN]**.
- Andere sleutels van de app (`tabs.v1`, `theme`, `draft.`, `lastSeenAt` en meer, alle met `bonzaiwork.` ervoor) horen bij hun
  eigen onderwerp, zoals [app-shell](../app-shell/plan.md) en [chat](../chat/plan.md).

### 5.3 De demo

| Sleutel | Vorm en versie | Opnieuw gezaaid als |
|---|---|---|
| `bonzaiwork.demo.v8.<leeg of vol>.<user of workspace>` | `DemoState`, versie 11 (`demo/seed.ts`) | de versie anders is, of bij herstarten |
| dezelfde plus `.brains.<brein of normaal>`, daarna waar nodig `.delen-<x>`, `.geen-auteur`, `.opslag-<x>` | `DemoBrains`, versie 9 (`demo/brains.ts`) | de versie anders is; niet bij herstarten (BG-20) |
| dezelfde plus `.today.<agent of normaal>` | `DemoToday`, versie 3 (`demo/today.ts`) | de versie anders is, bij herstarten, of als `skips.date` niet vandaag is |
| `bonzaiwork.demo.extras.v1.<leeg of vol>` | `DemoExtras`, versie 2 (`demo/extras.ts`) | de versie anders is, of bij herstarten |
| `bonzaiwork.demo.personal-connections.v1.<leeg of vol>` | versie 1 (`demo/personal-connections.ts`) | de versie anders is, of bij herstarten |

Velden:

- **`DemoState`**: `version`, `keyMode`, `userKey`, `models`, `defaultModel`, `defaultFolder`, `projects` (een `Project` zonder klant
  en zichtbaarheid, met `createdAt` en `keyValue`), `chats`, en per project of sessie in een tabel: `messages`, `groups`,
  `instructions`, `skills`, `commands`, `connections`, `runModes`, `folders`, `files`, `audit`, `usage`, `runs`; verder
  `permissions`, `questions`, `routines`, `env`, `lastSeenAt` en `pendingReplays` (sessies waarvan het antwoord na het laden
  één keer wordt afgespeeld).
- **`DemoBrains`**: `brains` (per project een `BrainStatus` met `path`), `history`, `layerFiles` (`{path, content, updatedAt}` per
  project), `versions` (per project en wijziging de tekst van elke notitie erna, `null` als zij weg is), `author`, `proposals`,
  `shares` (met `waitUntil`), `verified`, `reads`, `dreaming` (`{enabled, coveredUntil}`), `ownSkills`.
- **`DemoToday`**: `settings`, `todos`, `items`, `later` (kaart naar tijd), `skips` (`{date, ids}`), `steps`, `plan`, `focus`, `inbox`,
  `done`, `sent`, `closed` (datum), `pinned` (`{todoId, after}` of null).
- **`DemoExtras`**: `projects` (klant en zichtbaarheid per project), `members`, `links`, `recordings`.
- **Persoonlijke connecties**: `connections` (`{name, kind, target, signedIn}`) en `off` (per project de namen die uit staan).

Voorbeeld van die laatste:

```json
{
  "version": 1,
  "connections": [{ "name": "jira", "kind": "remote", "target": "https://mcp.example.test/jira/mcp", "signedIn": true }],
  "off": { "p-offertes": ["jira"] }
}
```

- De hoofdstaat wordt 400 ms na de laatste wijziging bewaard (`save`) en bij `pagehide` meteen (`flush`). De andere vier meteen.
- Er is geen omzetting van een oude versie: de demo begint dan opnieuw.
- Een key die iemand in de demo typt, staat leesbaar in de hoofdstaat. Er gaat niets naar buiten.

### 5.4 Alleen in het geheugen

- **Live**: `workspaces`, `lastStatus`, `liveStatus` (stand per sessie), `projectOfChat`, `routineOfChat`, `assignmentsByProject`,
  `firstSeen` (wanneer een toestemming of vraag voor het eerst gezien is), de toestand van de engine, en `forms` in
  `live/engine.ts` (open vragen, nodig om labels terug te vertalen).
- **Demo**: "altijd toestaan", lopende antwoorden, lopende ophaaltaken en links die één keer mislukten.
- **Beide**: de cache van TanStack Query en de laatste 20 fouten (`lib/recent-errors.ts`).

## 6. Levensloop

### 6.1 Starten

1. `app/main.tsx`: `watchErrors()`, de naam van de app (`applyNativeAppName`), thema (`applyTheme`, `watchSystemTheme`),
   `watchRouteHistory()`.
2. Er komt één `QueryClient`: lezen één keer opnieuw, verversen bij terugkeer in het venster, wijzigen nooit opnieuw.
3. `createBackend()` roept `wantsLive()` aan:

   | Omgeving | Uitkomst |
   |---|---|
   | geen `window` | demo |
   | `window.__OPENWORK_ELECTRON__` bestaat | live |
   | ontwikkelbuild (`import.meta.env.DEV`) met `server` en `token` in het adres | live |
   | al het andere, ook een gewone build met die twee in het adres | demo |

4. Lukt het, dan tekent React `App` in `BackendProvider`, `QueryClientProvider` en `ToastProvider`. Lukt het niet, dan wordt de
   tekst van `#root` de zin van de fout. Er is dan geen knop (BG-06) en geen terugval op de demo.
5. In beide gevallen draait `applyNativeAppName` nog één keer, omdat de shell van OpenWork de naam later nog kan zetten.
6. `App` toont `ShellSkeleton` tot de status, de projecten en (met `capabilities.brains`) de breinen er zijn. Faalt de status, dan
   `Unavailable` met "Retry", die alleen `status` opnieuw vraagt. Daarna de eerste start
   ([onboarding](../onboarding/plan.md)) of de app.

### 6.2 Live: verbinding zoeken en vragen wat er kan

`createLiveBackend()` in `live/index.ts`:

1. **`resolveConnection()`.** In de desktop-app hoogstens 20 keer `openworkServerInfo` met 500 ms ertussen. Alleen een antwoord
   met `running === true`, een `baseUrl` en een token telt; het token is `ownerToken`, anders `clientToken`. Na de eerste
   mislukte poging één keer `openworkServerRestart` met `{diagnosticsCause: "bonzaiwork-startup"}`. In de ontwikkelbuild
   komen `server`, `token` en `hostToken` uit het adres. Lukt niets: `network`.
2. **Zeven vragen tegelijk**, elk met een grens van 5 s:

   | Vraag | Geeft | Bij niet lukken |
   |---|---|---|
   | `GET /bonzaiwork/projects` (`probe`) | gegevens van projecten op de server | op dit apparaat |
   | `GET /bonzaiwork/routines` (`probe`) | routines | uit |
   | `GET /bonzaiwork/brains` (`probe`) | My agent en alles eromheen | uit |
   | `GET /bonzaiwork/today/settings` (`probe`) | Voor jou en Taken | uit |
   | `GET /bonzaiwork/harness` (`probe`) | meegeleverde onderdelen | uit |
   | `GET /bonzaiwork/connections/capabilities` | `personalConnections` en de voorgestelde connecties | uit, geen voorstellen |
   | `GET /bonzaiwork/brains/capabilities` | `teamKnowledge` en `remotePersonalStorage` | beide uit, niet bevestigd |

   `probe` geeft waar bij elk antwoord van de server behalve 404 en 405. Beide waarden van de laatste vraag moeten een boolean
   zijn, anders geldt `NO_KNOWLEDGE` en is `verified` onwaar.
3. **Samenstellen**: `Capabilities`, de opslag per apparaat, de namen van voorgestelde connecties
   (`setSuggestedServiceLabels`), de client voor breinen in `limitBrains`, die voor de dag in `limitToday`.
4. **De engine wekken**: aan het eind begint `engineReady()` alvast, zonder dat iemand erop wacht.

Wachten op een startende server werkt in stap 2 nog niet: `whenStarting` verwijst naar variabelen die dan nog niet bestaan.
Zo'n antwoord leest de app dus als "bestaat niet" (RG-02). Afgeleid.

### 6.3 Live: wachten op de engine

`waitForEngine()`, één keer tegelijk (`readiness` deelt de belofte):

1. `GET /experimental/engine-v2-preview/status`, grens 10 s.
2. `running === true`: `ready`, klaar.
3. Anders `starting`. Staat `enabled` niet op waar, dan één keer `PUT /experimental/engine-v2-preview` met
   `{enabled: true}`; een fout daarvan telt niet.
4. Een `lastError` en meer dan 20 s bezig, of meer dan 120 s bezig: `engine_failed` 503.
5. Anders na 1,5 s terug naar stap 1.

Bij een mislukking bewaart de backend de fout in `engineFailure`. Elke volgende vraag die op de engine moet wachten, faalt dan
meteen, tot `engine.retry()`. Toestanden (`EngineState`), beginnend op `ready`:

| Van | Naar | Wanneer |
|---|---|---|
| `ready` | `starting` | de controle vindt de engine niet draaiend |
| `starting` | `ready` | `running === true` |
| `ready`, `starting` | `failed` | stap 4, of de vraag zelf mislukt |
| `failed` | `starting` of `ready` | alleen na `engine.retry()` |

### 6.4 Live: één vraag

`request()` in `live/http.ts`:

1. `headers()`: `Accept: application/json`, `Authorization: Bearer <token>`, en `X-OpenWork-Host-Token` als de app dat heeft. Vraagt
   de route het host-token en is het er niet, dan `read_only` 403 zonder iets te sturen.
2. `fetch` met een tijdslimiet van 30 s of die van de aanroeper. De klok stopt zodra het antwoord begint (RG-07).
3. Netwerkfout, tijdslimiet en afbreken: `network`, zonder status.
4. Status 204 of een lege tekst: `null`. Geen JSON: de ruwe tekst.
5. Een fout: de code is `code`, anders `name`, anders `error` als dat alleen kleine letters, cijfers en lage streepjes heeft,
   anders `not_found` bij 404 en `request_failed` bij de rest. `detail` is `userMessage`, anders `message`, anders `error`. `data`
   is het hele antwoord.
6. De zin: die van de app bij de code; anders `userMessage` van de server; anders "The local server refused this request
   (error N)."
7. Is het status 503 met `engine_v2_preview_not_running` of `starting` (`STARTING_CODES`), dan opnieuw. Heeft de verbinding
   `whenStarting` (alle gewone vragen), dan hoogstens twee keer na het wachten uit §6.3. Zonder (de vragen van §6.3 zelf): na
   `min(500 ms × 2^n, 2 s)`, tot `STARTING_PATIENCE_MS` voorbij is.

### 6.5 Live: een bericht sturen

`chats.send(projectId, chatId, input)`:

1. Zonder `teamKnowledge` en met `/delen` of `/share` (opdracht, tekst of skill): `unsupported`. Er gaat niets weg.
2. Elke bijlage naar `POST W/inbox` onder `chat-attachments/<chatId>/<uniek>-<naam>`. Draait de sessie in de map van My agent, dan
   krijgt het pad dat begin (`attachmentToolPath`).
3. Met breinen: `brains.prepare(projectId, chatId)`. Alleen de code `team_context_blocked` stopt het bericht.
4. Het model met effort, dan de agent als die is meegegeven.
5. De opdracht (`/command`) of het bericht (`/prompt`). Bij een opdracht gaan `skills` niet mee en vraagt de app er
   niets over (BG-29). Bij een bericht met skills vraagt `engine.prompt` eerst in één vraag of ze mogen; `ask` geeft
   `skill_permission`, iets anders dan `allow` geeft `skill_denied`. Het bericht gaat dan niet weg, maar stap 2 tot en
   met 4 zijn al gebeurd (BG-28).
6. De sessie geldt als `running` en een onthouden mislukking verdwijnt.

De app stuurt met `delivery: "steer"`. De wachtrij is dus van de app zelf ([chat](../chat/plan.md)).

### 6.6 Live: gebeurtenissen volgen

1. `subscribe(projectId, luisteraar)` zoekt de map van het project en opent `GET E/api/event` met `followEvents`. Lukt
   het zoeken van de map niet, dan komt er één keer `reconnecting` en geen nieuwe poging; pas een nieuw abonnement
   probeert het weer (BG-27, afgeleid uit de code).
2. Elke regel die met `data:` begint, is JSON (soms JSON in een tekst). Een kapotte regel wordt overgeslagen.
3. `createTranslator(map)` maakt er gebeurtenissen van de app van (§7.7). Wat bij een andere map hoort of na het einde van een
   run komt, valt weg.
4. Valt de stroom weg: `reconnecting`, dan wachten `min(15 s, 500 ms × 2^poging)`, met poging 1 tot 5: 1, 2, 4, 8 en daarna
   steeds 15 s. Een geslaagde verbinding zet de teller op nul.
5. De luisteraar mag een fout gooien; de stroom loopt door. Zonder teamkennis worden toestemmingen en vragen daarover niet
   doorgegeven.
6. Afmelden stopt de stroom.

De stroom speelt niets opnieuw af. Daarom leest de app na het einde van een run de geschiedenis opnieuw, en loopt er een
peiling naast.

### 6.7 Live: stand van een sessie

- `ChatStatus`: `idle`, `running`, `waiting`, `failed`. Verzenden of een gestarte run: `running`. Een open toestemming of vraag:
  `waiting`, na het antwoord `running`. Klaar, gestopt of onderbroken: `idle`. Mislukt: `failed`.
- `runStates` vraagt welke sessies lopen en per lopende sessie de open toestemmingen en vragen.
- `syncStates` geeft de engine gelijk: een sessie die volgens de app liep maar niet meer in de lijst staat, verliest
  haar stand. De app leest dan het laatste bericht. Eindigt dat met een fout, dan komt de sessie met die
  reden in `failedChatStore`. Een `failed` uit de stroom zet haar erin zonder reden (`error: null`); een reden die er al
  stond, blijft.
- `attentionOf` wist de regel als `activeRequests` de sessie als lopend of wachtend noemt, en als `getSession` mislukt, om welke reden dan ook
  (BG-26). Alleen bij een regel zonder reden leest zij de berichten. Heeft het laatste bericht geen fout of mislukt
  `messages`, dan wist zij de regel; anders bewaart zij de reden. Een regel met een reden toetst zij niet meer aan de
  berichten (BG-30). Gearchiveerde sessies slaat zij over.
- `chats.send`, `chats.remove` en de stroom (`running`, `waiting`, `chat.deleted`) wissen de regel ook.

### 6.8 De demo: starten, antwoorden, herstarten

1. `readDemoOptions(location.search)` leest de opties. `createDemoBackend` leest de bewaarde staat, of zaait met `createSeed`.
2. Bij een bewaarde staat: sessies die liepen, worden `idle`; een sessie met een open toestemming niet. Bij een verse staat speelt de gezaaide lopende sessie na 1.200 ms
   één keer af.
3. Zijn er sinds `lastSeenAt` routines gemist, dan komt er per routine een run `skipped` met reden `app_closed`.
4. **Een bericht.** `reply` breekt een lopend antwoord van die sessie af, zet `running`, wacht 450 ms, kiest een plan met
   `planReply` en loopt de stappen af met `runSteps`. Zonder key: fout `key_missing`. Een stap is een van:

   | Soort | Wat er gebeurt |
   |---|---|
   | `reasoning` | een deel redenering, `ms` lang |
   | `tool` | eventueel eerst `askPermission`; daarna `running`, `ms` wachten, `completed` of `error`. Met `share`: `brains.offerShare` |
   | `text` | `streamText`: drie woorden per 28 tot 58 ms |
   | `question` | `askQuestion`; daarna de stappen die `follow(antwoorden)` geeft. Gesloten zonder antwoord: de beurt stopt |
   | `error` | de beurt mislukt met die soort fout |

   Eerst kiest `reply` een titel als de sessie er geen had. Na afloop krijgt een geslaagd bericht verzonnen tokens (invoer 2.600
   plus 1.100 per hulpmiddel, uitvoer de tekst gedeeld door 3,6) en stijgt het verbruik met 0,02 plus de lengte gedeeld door
   90.000. Bij stoppen krijgen lopende stappen "Gestopt". Een geweigerde toestemming zet de stap op "Geweigerd", geeft één zin
   en eindigt de beurt. "Altijd" geldt per project en per soort handeling, en alleen tot herladen. Een geslaagde `write` of
   `edit` zet het bestand in de lijst van het project.
5. **Herladen met iets open.** De wachtende belofte is weg. Een antwoord krijgt dan een vaste afloop in plaats van het echte
   vervolg (BG-21).
6. **Herstarten** (`reset()`): lopende antwoorden afbreken, de hoofdstaat wissen, alles met `DECLINED_SHARES_PREFIX` en de sterren
   wissen, opnieuw zaaien, `today.reset()`, `extras.reset()`, `personalConnections.reset()`, `flush()`. De knop zet daarna het
   adres op `#/` en herlaadt. De breinen worden niet teruggezet (BG-20); reden niet vastgelegd.
7. **Bijwerken in de demo.** `brains.prepare` zet teamkennis in `behind` of `offline` op de gewone stand (`settled`), en
   ook in `error`, behalve als `repairable` waar is of `errorCode` `host_changed` is. Staat zij al op `synced`, dan
   krijgt `lastSyncAt` de tijd van nu. Bij My agent telt alleen `behind`. `brains.share` doet hetzelfde voor My agent,
   behalve bij `conflict` en `repairable`. De nieuwe stand wordt bewaard onder de sleutel van de schakelaar, die daarna
   dus niets meer neerzet. `chats.send` in de demo roept `prepare` niet aan. (FR-175)

## 7. Contracten

### 7.1 De interface `Backend`, app, keys en projecten

Alle methoden geven een belofte, behalve `subscribe` en `engine`. Een fout is altijd een `BackendError` (§7.8).

| Methode | Route in live | Invoer en uitvoer |
|---|---|---|
| `status()` | `GET /bonzaiwork/status` | `AppStatus {litellmBaseUrl, keyMode, keyStorePersistent, user, models, defaultModel, preferredModels, readOnly}`. `readOnly` komt van de app: er is geen host-token |
| `keys.linkUser(key)`, `unlinkUser()` | `PUT`, `DELETE /bonzaiwork/keys/user` H | `{key}` → `AppStatus` |
| `keys.linkProject(projectId, key)`, `unlinkProject(projectId)` | `PUT`, `DELETE /bonzaiwork/keys/workspace/:id` H | `{key}` → `AppStatus` |
| `keys.refreshModels()` | `POST /bonzaiwork/models/refresh`, 60 s | → `AppStatus` |
| `projects.list()` | `GET /workspaces`, status, metadata, per project `GET W/default-model`; eenmalig `PUT W/default-model` | `Project[]`; zonder werkruimtes die niet lokaal zijn en zonder "OpenWork Chat" (`isUpstreamStarter`). Schrijft ook: één keer per project per apparaat kan zij het project overzetten op Auto · Executor (`moveToAutoOnce`; zie [modellen](../modellen/plan.md) §6.4). Een fout bij het lezen van het standaardmodel telt als geen standaardmodel |
| `projects.create(input)` | `POST /bonzaiwork/brains/project-folder` H, dan `POST /workspaces/local` H, metadata, `PUT W/default-model` | `{name, description, instructions}` → `folderPath`; `{folderPath, name, preset: "starter"}` → `activeId` |
| `projects.createPersonal(input)` | `POST /workspaces/local` H | map `<standaardmap>/<mapnaam>`; alleen bij de eerste start |
| `projects.update(projectId, patch)` | `PATCH /workspaces/:id/display-name` H `{displayName}`; de rest metadata | `Project`. `visibility` valt weg |
| `projects.setDefaultModel(projectId, model)` | `PUT W/default-model` | `{model: {providerID, modelID, variant?} of null}` → `Project` |
| `projects.remove(projectId)` | met teamkennis `DELETE /bonzaiwork/brains/:id` H; `DELETE /workspaces/:id` H; metadata | – |
| `projects.summary(projectId)` | bedoeld: `GET /bonzaiwork/projects/:id/summary`; in de praktijk afgeleid uit 100 sessies, wat loopt en de routines | `ProjectSummary {chatCount, lastActivityAt, runningCount, waitingCount, failedCount, tokens, nextRoutineAt}` |
| `projects.usage(projectId)` | bedoeld: `GET /bonzaiwork/projects/:id/usage?period=month` | `Usage` of null; live altijd null **[OP SLOT]** |
| `projects.exportUrl(projectId)` | `GET W/export`, 60 s | blob-adres |
| `clients.list()` | geen, metadata van alle projecten | `string[]`, zonder dubbele, op alfabet |
| `links.list`, `add`, `remove` | geen, metadata | `ProjectLink {id, title, url, addedAt}`; geen webadres: `invalid_url` 400 |

Fouten van `create`: `invalid_name`, `name_too_long` (80 tekens), `project_exists`, `personal_missing`, `unsupported` zonder breinen,
`done_unread` als het id niet terugkomt. `update` met `archived` en `remove` geven voor My agent `personal_required` 409.
`createPersonal` geeft `invalid_name` 400 bij een naam die geen map kan zijn, ook als hij te lang is, en
`folder_required` 400 als de thuismap niet te vinden is (`live/default-folder.ts`). De enige aanroeper, `ensurePersonalBrain`
in `app/features/onboarding/first-start.ts`, vervangt de zin daarvan door `copy.onboarding.noFolder` (FR-075).

### 7.2 Sessies en berichten

| Methode | Route in live | Invoer en uitvoer |
|---|---|---|
| `chats.list(projectId, cursor)` | `GET E/api/session?limit&cursor`; bij de eerste pagina ook `GET E/api/session/active` en de groepen | `Page<Chat> {items, nextCursor}`; een volgende pagina alleen als deze vol was |
| `chats.create(projectId, {model, title?})` | `POST E/api/session` | `{model: {providerID, id, variant?}, title?, location: {directory}}` → `Chat` |
| `chats.rename`, `remove` | `PATCH` `{title}`, `DELETE E/api/session/:id` | `remove` wist ook pin, archief en notitie |
| `chats.pinned(projectId, except)` | per sessie `GET E/api/session/:id` | bij 404 wordt de sessie losgemaakt |
| `chats.setPinned`, `setArchived`, `setNote` | geen, metadata | de engine kan niet archiveren (`V2_SESSION_ARCHIVE_UNAVAILABLE`) |
| `chats.messages` | `GET E/api/session/:id/message?limit=200&cursor` | `Message[]`, op tijd |
| `chats.send` | §6.5: `POST W/inbox`; `POST /bonzaiwork/brains/:id/pull` H; `POST E/api/session/:id/model`, `/agent`, `/prompt` of `/command` | `SendInput {text, model, agent, attachments, command, skills}`; naar de engine `{text, delivery: "steer", skills?: [{id}]}` of `{name, text}` |
| (skill bij een bericht) | `POST E/api/session/:id/permission` `{action: "skill", resources, save}` | `allow`, `ask` of iets anders |
| `chats.abort` | `POST E/api/session/:id/interrupt` | daarna `idle` |
| `chats.fork(projectId, chatId, beforeMessageId)` | `POST E/api/session/:id/fork` `{before?}` | `Chat`; `null` neemt alles mee |
| `chats.revert`, `unrevert` | `POST …/revert/stage` `{messageID, files: true}`, `DELETE …/revert` | zet ook bestanden terug |
| `chats.search(projectId, query)` | bedoeld: `GET /bonzaiwork/projects/:id/chats/search?q=` | live altijd leeg **[OP SLOT]** |
| `chats.recent(limit)` | per project de nieuwste `limit` sessies, met de stand die de engine nu geeft | `Chat[]`, zonder deelsessies en gearchiveerde, samen hoogstens `limit`. Een lopende sessie buiten die eerste `limit` komt er niet bij. Een project dat faalt, levert niets en geen melding |
| `attention.list()` | zie §7.6 | `AttentionItem[]` in vaste volgorde |
| `interactions.permissions`, `replyPermission` | `GET E/api/session/:id/permission`, `POST …/permission/:requestId/reply` | `once`, `always` of `reject`, gestuurd als `{decision, reply}` |
| `interactions.questions`, `replyQuestion`, `rejectQuestion` | `GET E/api/session/:id/form`, `POST …/form/:id/reply` `{answer}`, `DELETE …/form/:id` | alleen formulieren met `metadata.kind === "question"`; weg: `question_answered` |
| `groups.list`, `create`, `rename`, `remove`, `reorder`, `assign` | `GET`, `POST W/session-groups` `{label}`; `PATCH`, `DELETE …/:groupId`; `PATCH …/reorder` `{groupIds}`; `PATCH …/assignments/:chatId` `{groupId}` | `{groups, assignments}`, in het antwoord onder `state` |
| `composer.agents` | `GET E/api/agent` | zonder verborgen agents en andere modi dan `primary` en `all` |
| `composer.entries` | `GET E/api/command`, `GET E/api/skill` | `ComposerEntry[]`; een skill met de naam van een opdracht valt weg |
| `composer.upload` | `POST W/inbox`, 120 s | `{path}` |
| `subscribe(projectId, luisteraar)` | `GET E/api/event` | functie om te stoppen |

Bij `POST …/model` gaat zonder effort `variant: "default"` mee; dat haalt de stand weg. Bij het maken van een sessie
blijft `variant` dan weg. Een antwoord op een toestemming gaat onder twee namen weg, omdat versie 2.0.26 van de engine
`decision` leest en eerdere versies `reply`.

### 7.3 Configuratie, instellingen, desktop en feedback

| Methode | Route in live |
|---|---|
| `config.instructions`, `setInstructions` | `GET W/files/content?path=AGENTS.md` (404 is null), `POST W/files/content` `{path, content, force: true}` |
| `config.skills`, `skill`, `saveSkill`, `removeSkill` | `GET W/skills?includeGlobal=true`, `GET W/skills/:name?includeGlobal=true`, `POST W/skills` `{name, content, description}`, `DELETE W/skills/:name`. Voor alle projecten: via My agent |
| `config.commands`, `saveCommand`, `removeCommand` | `GET W/commands?scope=`, `POST W/commands` `{name, description, template}`, `DELETE W/commands/:name`. Voor alle projecten: `unsupported` |
| `config.connections`, `addConnection`, `updateConnection`, `setConnectionEnabled`, `removeConnection` | `GET W/mcp` met `GET E/api/mcp`; `POST W/mcp` `{name, config}`; `POST W/mcp/:name/enabled` `{enabled}`; `DELETE W/mcp/:name` |
| `config.signInConnection(projectId, name, {signal, onBrowserOpened})` | `GET E/api/integration`, `POST …/:id/connect/oauth` `{methodID}`, dan `GET` elke 500 ms, `DELETE` bij weggaan |
| `config.runMode`, `setRunMode` | `GET`, `PUT W/permissions/mode` `{mode}`. Antwoord `{mode, supported, reason}`; live en demo zetten `reason` op null, omdat de zin van de server Engels en technisch is. `supported` is onwaar zolang sessies via v2 lopen (`runModeState` in `apps/server/src/server.ts`); `PUT` geeft dan `workspace_run_mode_unsupported` 409. `FoldersSection` leest dezelfde `supported` voor het slot op de mappen |
| `config.folders`, `setFolders` | `GET`, `PUT W/authorized-folders` `{folders}` |
| `config.files` | `POST W/files/sessions` `{write: false, ttlSeconds: 60}`; dan `GET /files/sessions/:id/catalog/snapshot?includeDirs=false&excludeHeavyDirectories=true&limit=1000`, met `after=<nextAfter>` zolang het antwoord `truncated: true` heeft, hoogstens 20 keer; daarna `DELETE /files/sessions/:id`, ook na een fout. Paden met een deel dat met een punt begint en paden onder `_gedeeld/` vallen weg. Met teamkennis komen de gedeelde bestanden erbij uit `GET /bonzaiwork/brains/:id/files`; elke fout van die route geeft een lege lijst (bedoeld voor 404 en 409, volgens het commentaar) |
| `config.readFile(projectId, path, chatId)` | `GET W/files/content?path=&session=`; 400 en 413 geven `content: null` |
| `config.audit` | `GET W/audit?limit=50` |
| `settings.env`, `setEnv`, `removeEnv` | `GET /env?includeValues=false` H, `PUT /env` H `{key, value}`, `DELETE /env/:key` H |
| `settings.versions` | `__APP_VERSION__`; `GET /health` en `GET E/api/info`, 5 s; wat niet lukt is null. De versie van de engine komt via het eerste project; is er nog geen project, dan is zij null |
| `feedback.collect(notes)`, `save(reportId, {screenshot})` | `POST /bonzaiwork/feedback/collect` H `{notes}` (403, 404 en 405 geven null), `POST /bonzaiwork/feedback/:id/save` H `{screenshot}` → `{folder}`; zonder map `invalid_response`. Beide met de gewone grens van 30 s |
| `desktop.pickFolder`, `revealPath`, `openFolder`, `openUrl` | de brug van Electron, zie hieronder |

De brug (`live/desktop.ts`) is `window.__OPENWORK_ELECTRON__.invokeDesktop(naam, …)` met `openworkServerInfo`,
`openworkServerRestart`, `pickDirectory` `{title}`, `__homeDir`, `__revealItemInDir` en `__openPath` (een niet-lege tekst terug is
een fout), en `shell.openExternal(url)`. Antwoordt die laatste met `ok: false` en niet met `pending: true`, dan is de
fout `open_failed`. In de browser opent een webadres in een nieuw tabblad met `noopener,noreferrer`.

Een connectie wijzigen leest eerst wat er staat en vervangt alleen wat de gebruiker wijzigde. Wisselt de soort, dan vervallen de
velden van de andere soort (`KIND_FIELDS`). De code `mcp_tools_not_ready` geldt als bewaard.

### 7.4 Persoonlijke connecties en routines

| Methode | Route in live |
|---|---|
| `personalConnections.list(projectId)`, `add`, `update`, `remove`, `reconnect`, `setEnabled`, `signIn` **[VLAG UIT]** | `GET`, `POST /bonzaiwork/connections` H, `PUT`, `DELETE …/:name` H, `POST …/:name/reconnect` H, `PUT …/projects/:id/:name` H `{enabled}`; aanmelden via de engine als `my_<naam>`. Lezen vraagt geen host-token. Met de vlag uit: `unsupported` zonder vraag. Zie [personal-connections](../personal-connections/plan.md) |
| `routines.list(projectId of null)`, `create`, `update`, `remove`, `run`, `runs` | `GET /bonzaiwork/routines?workspaceId=`, `POST` H `{workspaceId, name, prompt, model, schedule, brains}`, `PATCH`, `DELETE …/:id` H, `POST …/:id/run` H, `GET …/:id/runs`. Onleesbaar antwoord: `done_unread`. Zonder de route geven `list` en `runs` een lege lijst en de wijzigingen `unsupported`. Zonder teamkennis stuurt `create` `brains: []` en laat `update` het veld weg. Zie [routines](../routines/plan.md) |

### 7.5 Breinen en de dag

Onder `/bonzaiwork/brains`, tenzij anders. De betekenis staat in [teamkennis](../teamkennis/plan.md),
[my-agent-opslag](../my-agent-opslag/plan.md) en [dromen](../dromen/plan.md).

| Methode | Route in live | Bijzonder |
|---|---|---|
| `list` | `GET /` | `{brains: [{workspaceId, path, status, link}], storage}` → `BrainList` |
| `checkRemote(url, kind)` | `POST /check-remote` H | 60 s; een code die met `link_` begint wordt probleem `link` |
| `trustHost(url, fingerprints, kind)` | `POST /trust-host` H | – |
| `confirmHostKey(projectId, fingerprints)` | `POST /:id/host-key` H | 120 s; `host_key_mismatch` → `mismatch` met `offered`; `host_not_changed` → `not_changed` |
| `addShared(projectId, url)`, `job(jobId)` | `POST /:id/shared` H → `jobId`; `GET /jobs/:id` H | 120 s; de taak elke 500 ms tot `done` of `failed` |
| `register`, `unregister` | `PUT /:id` H `{kind: "personal"}`, `DELETE /:id` H | – |
| `reads`, `setReads` | `GET`, `PUT /:id/reads` H `{brains}` | – |
| `prepare(projectId, chatId)` | `POST /:id/pull` H `{sessionId}` | 15 s; `waited` is `updated`, `fetched` of `timeout` |
| `share` | `POST /:id/sync` H | 120 s; synchroniseert, deelt niets met het team (BG-15) |
| `history(projectId, layer?)` | `GET /:id/history?layer=` | – |
| `keepMineApart`, `mergeWithAi` | `POST /:id/resolve` H `{strategy: "keep-mine-apart" of "ai"}` | 120 s |
| `repair`, `attachRemote(projectId, url)` | `POST /:id/repair` H, `POST /:id/remote` H `{url}` | 30 s en 120 s |
| `restore`, `restoreShared` | `POST /:id/restore` H `{commit, path?}`, `POST /:id/shared/restore` H `{commit, path, seen}` | tweede 240 s |
| `author`, `setAuthor` | `GET`, `PUT /settings` H | naam en e-mail |
| `proposals`, `decide` | `GET /proposals`, `POST /proposals/:id` H `{decision, text?}` | – |
| `shares`, `decideShare(shareId, decision, version)` | `GET /shares`, `POST /proposals/:id` H `{decision, version}` | 240 s; zelfde route als `decide` |
| `harness` | `GET /bonzaiwork/harness` | veld `personal` wordt `personalId` |
| `adoptSkill`, `savePersonalSkill`, `removePersonalSkill` | `POST /:id/skills/adopt` H `{fromWorkspaceId, name, move}`, `PUT`, `DELETE /:id/skills/:name` H | – |
| `dreaming`, `setDreaming` | `GET`, `PUT /dreaming` H | 404: niet beschikbaar, nooit aan |

Onder `/bonzaiwork/today`. Lezen met het gewone token, wijzigen met H. Zonder de route: `today_unavailable` 404 zonder vraag.

| Methode | Route in live |
|---|---|
| `view`, `settings`, `setSettings` | `GET /`, `GET /settings`, `PUT /settings` |
| `checkConnectors` | `POST /connectors/check`, 90 s |
| `addTodo`, `setDone` | `POST /todos` `{text, projectId, due}` (gewone 30 s), `POST /todos/:id/done` `{done}` (240 s) |
| `shareTodoPreview`, `shareTodo` | `GET /todos/:id/share` → `{line, version}`, `POST` `{version}`, 240 s |
| `skip`, `park`, `closeDay` | `POST /todos/:id/skip`, `POST /park` `{text}`, `POST /close` `{todoId?}` |
| `focus`, `stopFocus` | `POST /focus` `{todoId, chatId?}` → `{focus, chat}`, `DELETE /focus` |
| `send`, `dismiss`, `later`, `accept` | `POST /items/send` `{key, text?}` 90 s, `/items/dismiss`, `/items/later`, `/items/accept` `{key}` |
| `decidePlan`, `cleanup`, `runRound` | `POST /plan` `{decision: "approve" of "drop"}`, `POST /cleanup` `{brainId}`, `POST /rounds/run` `{system}` 60 s |

De lezers van de dag komen uit `@bonzaiwork/today/model`, dezelfde als van de server. Een antwoord zonder leesbare taak, focus of
sessiestart geeft `invalid_response`.

Fouten die een scherm van breinen en de dag moet kennen, in beide uitvoeringen gelijk: `brain_not_found` 404, `personal_missing` 409,
`personal_exists` 409, `already_shared` 409, `not_a_project_folder` 409, `receive_only` 409, `job_not_found` 404, `proposal_not_found` 404,
`share_decided` 409, `share_changed` 409, `author_missing` 409, `dreaming_killed` 409, `todo_not_found` 404, `item_not_found` 404,
`project_not_found` 404, `invalid_todo` 400, `empty_thought` 400, `not_own` 409 en `no_project` 409. De codes van teamacties staan in
[teamkennis](../teamkennis/plan.md); alle zinnen in spec.md §9.4.

**Zonder route** **[OP SLOT]**: `recordings.list` geeft een lege lijst, `recordings.get`, `setReviewed` en `assign` geven `unsupported`,
`members.list` geeft een lege lijst (`live/extras.ts`).

### 7.6 Wat wacht: samenstellen en volgorde

`attentionList()` in live en `attention()` in de demo verzamelen toestemmingen, vragen en mislukte sessies per project, routines
(`needs_attention`, `failed`, `missed`), breinen in `conflict` of `error`, meldingen over opslag, voorkeursvoorstellen en
deelvoorstellen. Een onderdeel dat faalt, geeft een lege lijst. Daarna gaan ze door `visibleAttentionItems` en
`sortAttention` (`backend/types.ts`): toestemming en vraag samen, `storage`, `share`, `world` (afspraak, bericht, toezegging),
`chat_failed`, `routine` (op reden, `ROUTINE_REASON_ORDER`: `needs_attention`, `failed`, `missed`), `brain`, `proposal`;
binnen een groep of reden de nieuwste eerst. `storageAttention` laat `lost` weg. `shareAttention` toont een open
voorstel, en een uitkomst `conflict` of `failed` alleen als die later kwam dan de klik (`outcome.later`) of als het
voorstel geen notities meer heeft, en hoogstens 24 uur. De kaarten uit de wereld voegt het scherm van Voor jou toe
([voor-jou](../voor-jou/plan.md)).

De tijd (`at`) per soort:

| Soort | `at` |
|---|---|
| toestemming, vraag | live: het moment waarop dit venster haar het eerst zag (`firstSeen`, in het geheugen); demo: de laatste wijziging van de sessie |
| `chat_failed` | live: de laatste van het moment waarop de fout onthouden is en de laatste wijziging van de sessie; demo: de laatste wijziging |
| `routine` | `needs_attention`: `updatedAt`; `failed`: `finishedAt`, anders `scheduledAt`; `missed`: `scheduledAt` |
| `brain` | `lastSyncAt`, anders nu |
| `storage` | nu |
| `proposal` | de eigen tijd |
| `share` | open: de eigen tijd; bij een uitkomst de tijd van de uitkomst |

Live vraagt toestemmingen en vragen alleen op voor sessies die de engine als lopend meldt. Gearchiveerde projecten,
sessies en routines tellen niet mee. Is de titel van een sessie niet te lezen, dan valt haar toestemming of vraag weg.
De demo slaat bij toestemmingen en vragen alleen gearchiveerde projecten over, geen gearchiveerde sessies. Bij mislukte
sessies laat zij gearchiveerde sessies en deelsessies weg; live laat deelsessies daar staan.

### 7.7 Gebeurtenissen

De app kent `ProjectEvent`: `connection`, `chat.status`, `chat.upserted`, `chat.deleted`, `message.upserted`, `message.removed`,
`part.upserted`, `part.delta`, `permission.asked`, `permission.resolved`, `question.asked`, `question.resolved`,
`groups.changed` en `history.changed` (de geschiedenis moet opnieuw gelezen worden). Live maakt `message.removed` en `groups.changed`
niet. Vertaling (`createTranslator`; `session.next.` wordt gelezen als `session.`):

| Engine | App |
|---|---|
| `session.execution.started` | stand `running` |
| `session.execution.succeeded`, `.interrupted` | stand `idle`, geschiedenis en sessie opnieuw lezen |
| `session.execution.failed` | stand `failed`, geschiedenis en sessie opnieuw lezen |
| `session.status` | stand `idle` als het soort `idle` is, anders `running`; niets opnieuw lezen |
| `session.idle` | stand `idle`, geschiedenis en sessie opnieuw lezen |
| `session.created`, `.renamed`, `.forked`, `.moved`, `.metadata.updated` | sessie opnieuw lezen |
| `session.revert.*` | geschiedenis en sessie opnieuw lezen |
| `session.deleted` | `chat.deleted` |
| `permission.asked`, `permission.v2.asked` | `permission.asked`, stand `waiting` |
| `permission.replied`, `permission.v2.replied` | `permission.resolved`, stand `running` |
| `form.created` | `question.asked`, stand `waiting` |
| `form.replied`, `form.cancelled` | `question.resolved`, stand `running` |
| `session.text.*`, `session.reasoning.*` | `message.upserted`, `part.upserted`, `part.delta`; een deel heet `<messageId>:<n>` of `<messageId>:reasoning:<n>` |
| `session.tool.input.started`, `.input.ended`, `.called`, `.progress`, `.success`, `.failed` | `part.upserted` met `pending`, `running`, `completed` of `error` |

De namen `shell` en `subagent` van de engine worden `bash` en `task`.

### 7.8 Fouten

`BackendError(code, message, status, detail, data)`. `serverError(code, status, detail)` maakt er een met een bekende code; het type
`KnownCode` laat alleen codes met een zin toe. `sentenceFor(code)` zoekt met `Object.hasOwn` (`lib/pick.ts`), zodat een code als
`toString` niets oplevert. De bronnen van zinnen:

| Bestand | Inhoud |
|---|---|
| `app/copy/server.ts` › `serverErrorCopy` | 105 codes; de hele lijst staat in spec.md §9.4 |
| `backend/errors.ts` › `SCREEN_SENTENCES` | codes waarvan de zin bij een scherm hoort |
| `copy.team.errors`, gelezen met `teamErrorText` | teamacties. Bewust apart: `read_only`, `offline` en `no_access` komen ook van routes zonder team |
| `app/copy/problems.ts` › `problemCopy` | groepen `link`, `fetch`, `status`, `statusWithData`, `notices`, `storage`, `linkBlocked`. `link.blocked` noemt de codes die een slot zijn en geen fout |

`readChatError` in `live/engine.ts` bepaalt waarom een beurt mislukte, in deze volgorde:

| Herkenning | Soort |
|---|---|
| type `aborted` | geen fout |
| tekst bevat `key_missing` of `no key` | `key_missing` |
| tekst bevat `budget` | `budget_exceeded` |
| status 401 of 403, of `key_rejected`, `invalid api key`, `authentication` | `key_rejected` |
| status 429 of `rate limit` | `rate_limited` |
| `model` met status 404 of 400, of met `not found` of `invalid model` | `model_unavailable` |
| status 502, 503 of 504, of `litellm_unreachable`, `econnrefused`, `fetch failed` | `litellm_unreachable` |
| al het andere | `unknown` |

### 7.9 De vorm van een bericht met bijlagen

`encodePrompt` en `decodePrompt` in `live/prompt.ts`. Een bijlage staat in de tekst als `<attachment>naam</attachment>`.
Daarna volgt een blok dat de gebruiker niet ziet:

```text
<openwork-context>
Attached files were copied into this worker workspace for tool access:
- naam (grootte): pad (file-adres)
Use these paths with Read/Bash/MCP/Docling when a tool needs the file bytes.
</openwork-context>
```

De map is `INBOX_FOLDER`, `.opencode/openwork/inbox`. De vorm is die van OpenWork, zodat een sessie in beide apps
leesbaar blijft. De grootte staat in B, KB, MB of GB (delen door 1.024), met hoogstens één decimaal. `decodePrompt`
leest daarnaast `<pasted-text>` uit OpenWork en toont de tekst gewoon; `encodePrompt` schrijft het nooit. Het pad begint
bij de map waar de sessie draait. De server geeft bij een sessie `openworkHomeDirectory` (de map van het project) naast
`location.directory` (waar zij draait). Verschillen die, dan is `NativeSession.runsIn` de map waar zij draait; anders is
het null.

### 7.10 Extra koppelvlakken van de demo

- `createDemoBackend(options)` geeft `Backend & { reset(): void }`. `DemoOptions`: `empty`, `keyMode`, `engineV2`, `noPreferred`
  verplicht; `partialAuto`, `teamKnowledge`, `remotePersonalStorage`, `personalConnections` optioneel.
- `DemoBrainsApi` is `Backend["brains"]` plus `sharedFiles`, `hasSharedLayer`, `isPersonal`, `projectFolder`,
  `takenPath`, `sharedContent`, `recordProject`, `recordTeamAction` en `offerShare`. `takenPath(projectId, chatId, pad)`
  is waar als een andere sessie een notitie op dat pad aanbood, of als de teamkennis het pad al heeft en deze sessie het
  nooit aanbood. `offerShare` weigert zonder teamkennis met `no_shared_layer` 409, laat een regel weg die er al staat,
  en vervangt een open voorstel van dezelfde sessie.
- `createDemoToday` krijgt de projecten en een klein deel van de breinen: `personalId`, `hasLayer` en `record`.
- `planReply(tekst, context)` geeft `Plan {title, steps}`. `PlanContext`: `hasConnection(naam)`, `projectName`, `today` (`JJJJ-MM-DD`),
  `sharedLayer`, `personal`, `chatTitle` of null, `earlier` (`{asked, answer}[]`, oudste eerst) en `takenPath(pad)`.
- `Step` is een van: `{kind: "reasoning", text, ms}`, `{kind: "tool", tool, input, output?, error?, ms, permission?, share?}`,
  `{kind: "text", text}`, `{kind: "question", field, follow(antwoorden)}`, `{kind: "error", error}`. `permission` is
  `{action, resources}`; `share` is `DemoShareOffer {title, notes}`, waarbij een notitie `{path, content}` of `{path, append}` is.
- `planReply` neemt de eerste regel die past: `/delen` of `/share`; `budget op` of `#budget`; `#fout`; `twee versies samen`; `retour…` of
  `#brein`; `offerte…`; mail, brief of "bericht aan"; zoeken, onderzoek, markt en dergelijke; samenvatten of overzicht; plan of
  checklist; anders een algemeen antwoord. De volgorde telt: "zoek de offerte" geeft het plan voor een offerte.
- De codes van teamacties komen uit `teamActionError` in `@bonzaiwork/policy`, dezelfde tabel als de server.

### 7.11 De typen van het contract

Alles hieronder staat in `backend/types.ts`. Tijden zijn milliseconden sinds 1970, tenzij er een datum als tekst staat. Een
vraagteken betekent dat het veld mag ontbreken; `of null` dat het er altijd is.

**App, keys en modellen**

| Type | Velden |
|---|---|
| `KeyState` | `hasKey`, `keyHint` (tekst of null), `models` (ids) |
| `Model` | `id`, `name`, `efforts` (uit `none`, `minimal`, `low`, `medium`, `high`, `xhigh`, `max`) |
| `ModelChoice` | `id`, `effort` of null. Null bij een model zonder standen en bij de vier van Auto |
| `AppStatus` | `litellmBaseUrl`, `keyMode` (`user` of `workspace`), `keyStorePersistent`, `user` (`KeyState`), `models`, `defaultModel` of null, `preferredModels`, `readOnly` |
| `SuggestedConnection` | `name`, `label`, `url` |

**Projecten**

| Type | Velden |
|---|---|
| `Project` | `id`, `name`, `path`, `description` of null, `color`, `icon`, `pinned`, `archivedAt` of null, `key` (`KeyState`), `defaultModel` (`ModelChoice` of null), `client` of null, `visibility` (`private` of `team`) |
| `NewProjectInput` | `name`, `description` of null, `color`, `icon`, `instructions` of null, `defaultModel` of null, `client?`, `visibility?` |
| `NewPersonalInput` | alleen `name`, `color`, `icon`, `defaultModel` |
| `ProjectPatch` | alles naar keuze: `name`, `description`, `color`, `icon`, `pinned`, `client`, `visibility`, `archived` (boolean) |
| `ProjectSummary` | `chatCount`, `lastActivityAt` of null, `runningCount`, `waitingCount`, `failedCount`, `tokens` (`{input, output}` of null), `nextRoutineAt` of null |
| `Usage` | `period` (altijd `month`), `spend`, `currency`, `maxBudget` of null, `budgetResetAt` of null, `byModel` (`{model, spend, tokens}`) |
| `ProjectLink` | `id`, `title`, `url`, `addedAt` |

**Sessies en berichten**

| Type | Velden |
|---|---|
| `Chat` | `id`, `projectId`, `title`, `untitled`, `createdAt`, `updatedAt`, `model` (`ModelChoice` of null), `parentId` of null (een deelsessie), `groupId` of null, `pinned`, `archived`, `note` of null, `status` (`idle`, `running`, `waiting`, `failed`), `revertMessageId` of null, `routineId` of null, `preview` of null |
| `ChatGroup` | `id`, `label` |
| `Message` | `id`, `chatId`, `role` (`user` of `assistant`), `createdAt`, `completedAt` of null (nog bezig), `parts`, `model` (id of null), `tokens` (`{input, output, reasoning, cacheRead, cacheWrite}` of null), `error` (`{kind, detail}` of null; de zeven soorten staan in §7.8) |
| deel `text` | `id`, `text` |
| deel `reasoning` | `id`, `text`, `startedAt`, `endedAt` of null |
| deel `tool` | `id`, `tool`, `status` (`pending`, `running`, `completed`, `error`), `input` (object), `output` of null, `error` of null, `startedAt` of null, `endedAt` of null, `childChatId` of null (de sessie van een deeltaak) |
| deel `file` | `id`, `filename`, `mime`, `url` of null |
| `PermissionRequest` | `id`, `chatId`, `action`, `resources`, `canAlways`, `message` of null, `scope` of null: wat "altijd" zou toestaan, in de woorden van de engine. Zonder `scope` biedt de kaart geen "altijd", op Voor jou en in de sessie (FR-171) |
| `QuestionRequest` | `id`, `chatId`, `fields`: `{key, title, description, multiple, custom, options: {value, label, description}[]}` |
| `SendInput` | `text` (bij een opdracht de argumenten), `model`, `agent` of null, `attachments` (`{name, mime, size, file}`), `command` of null, `skills` (namen) |
| `Agent`, `ComposerEntry`, `ChatSearchHit` | `{id, name, description}`; `{name, description, kind: "command" of "skill"}`; `{chatId, title, snippet}` |
| `Page<T>` | `items`, `nextCursor` of null |

`Chat.preview` is in live altijd null: de lijst van de engine heeft geen tekst, en elke geschiedenis lezen kost een
vraag per sessie. De demo berekent haar met `chatPreview` (`backend/preview.ts`). `Chat.routineId` kent live alleen van
de laatste run van elke routine, en pas nadat de routines gelezen zijn (`routineOfChat`); een oudere sessie van een
routine heeft null. Het antwoord op een vraag is `string[][]`: per veld een lijst met de gekozen labels of de eigen
tekst. Live zet een label terug naar de `value` van de optie; de engine krijgt `{<key>: waarde of lijst}`.

**Wat wacht** (`AttentionItem`), elk met `kind` en `at`:

| `kind` | Verdere velden |
|---|---|
| `permission`, `question` | `projectId`, `chatId`, `chatTitle`, `request` |
| `chat_failed` | `projectId`, `chatId`, `chatTitle`, `error` |
| `routine` | `projectId`, `routineId`, `name`, `reason` (`needs_attention`, `failed`, `missed`), `detail` of null, `model` of null |
| `brain` | `projectId`, `state` (`conflict` of `error`) |
| `storage` | `notice` (`StorageNotice`, zonder `lost`) |
| `proposal`, `share`, `world` | `proposal` (`PreferenceProposal`); `share` (`ShareProposal`); `item` (`DayItem`) |

**Gebeurtenissen** (`ProjectEvent`):

| `type` | Inhoud |
|---|---|
| `connection` | `state` (`open` of `reconnecting`) |
| `chat.upserted`, `chat.deleted`, `chat.status` | `chat`; `chatId`; `chatId` en `status` |
| `message.upserted`, `message.removed` | `message`; `chatId` en `messageId` |
| `part.upserted` | `chatId`, `messageId`, `part` |
| `part.delta` | `chatId`, `messageId`, `partId`, `delta` (de tekst die erbij komt) |
| `permission.asked`, `question.asked` | `request` |
| `permission.resolved`, `question.resolved` | `chatId`, `requestId` |
| `history.changed`, `groups.changed` | `chatId`; niets |

**Configuratie en overig**

| Type | Velden |
|---|---|
| `Skill`, `SkillContent` | `{name, description, scope: "project" of "global", error}`; `{skill, content}` |
| `Command` | `name`, `description` of null, `template` (met `$ARGUMENTS`), `scope` (`workspace` of `global`) |
| `Connection` | `name`, `kind` (`remote` of `local`), `target` (adres of opdracht), `enabled`, `status` (`connected`, `disabled`, `needs_auth`, `failed`, `pending`), `error` of null, `scope` (`project`, `global`, `personal`) |
| `ConnectionTarget`, `NewConnectionInput` | `{kind: "remote", url}` of `{kind: "local", command}`; hetzelfde met `name` |
| `RunModeState` | `mode` (`default`, `approve`, `run-everything` of null), `supported`, `reason` of null |
| `AuditEntry` | `id`, `action`, `summary`, `actor`, `at` |
| `ProjectFile`, `FileContent` | `{path, bytes, updatedAt, layer: "own" of "shared"}`; `{path, content, bytes, updatedAt}`, met `content: null` als het bestand niet als tekst te tonen is |
| `EnvVar`, `Versions` | `{key, hasValue}`; `{app, server, engine}` |
| `FeedbackReport` | `id`, `system` of null, `logs`, `screenshot` of null |
| `Recording`, `RecordingDetail` **[OP SLOT]** | `id`, `projectId` of null, `title`, `recordedAt`, `durationSeconds`, `participants`, `visibility`, `status` (`processing`, `ready`, `failed`), `summary` of null, `reviewed`; het detail ook `transcript` (`{at in seconden, speaker, text}`) |
| `Member` **[OP SLOT]** | `id`, `name`, `email` of null, `role` (`owner` of `member`), `you` |

**Routines** (betekenis in [routines](../routines/plan.md))

- `RoutineSchedule`, altijd met `timezone`: `once` (`at`), `daily` (`hour`, `minute`), `weekly` (`daysOfWeek`, `hour`, `minute`) of
  `interval` (`everyHours`, `startHour`, `endHour`, `daysOfWeek`).
- `Routine`: `id`, `projectId`, `name`, `prompt`, `model` of null, `schedule`, `state` (`active`, `inactive`, `needs_attention`, `archived`),
  `needsAttentionReason` of null, `nextRunAt` of null, `lastRun` of null, `createdAt`, `updatedAt`, `brains` (ids).
- `RoutineRun`: `id`, `routineId`, `trigger` (`scheduled`, `manual`, `recovery`), `status` (`queued`, `running`, `succeeded`, `failed`,
  `cancelled`, `skipped`), `skippedReason` (`app_closed` of null), `chatId` of null, `scheduledAt`, `startedAt` of null, `finishedAt` of
  null, `error` of null.
- `RoutineInput`: `projectId`, `name`, `prompt`, `model`, `schedule`, `brains`. `RoutinePatch`: dezelfde velden naar keuze, met `state`, maar
  nooit `needs_attention`.

**Breinen** (betekenis in [teamkennis](../teamkennis/plan.md) en [my-agent-opslag](../my-agent-opslag/plan.md))

| Type | Velden |
|---|---|
| `Brain`, `BrainList` | `{projectId, path, status, link}`; `{brains, storage}` |
| `BrainStatus` | `kind` (`shared` of `personal`), `state` (`synced`, `syncing`, `behind`, `ahead`, `offline`, `conflict`, `read_only`, `local_only`, `error`), `remote` of null, `branch`, `ahead`, `behind`, `lastSyncAt` of null, `conflictFiles`, `merging`, `error` of null, `errorCode` of null, `errorData` of null, `repairable`, `fixInNotes`, `unshared` (`{path, reason}`, reden `not_markdown`, `too_large`, `unreadable_header` of `runs_code`), `notices` |
| `BrainErrorData` | alles naar keuze: `secrets` (`{path}[]`), `paths`, `path`, `refusal`, `count`, `found` en `limit` (`{files, bytes}`), `hostKeys` (`{host, offered, known}`) |
| `BrainNotice` | `kept_copies` of `kept_shared` met `folder`; `not_restored`, `not_reverted`, `revert_conflict` zonder |
| `BrainLink` | `state` (`linked`, `unlinked`, `blocked`), `blockedBy` (`link_taken`, `config_invalid` of null), `skipped` (`{kind, name}[]`). Null bij My agent |
| `StorageNotice` | `brains.json` met `restored` of `lost`; `shares.json` of `proposals.json` met `kept_aside`; elk van de drie met `not_saved` |
| `RemoteCheck` | goed: `{ok: true, sshUrl, name, empty}`; fout: `{ok: false, sshUrl, name, problem, message, host}`, met `host` als `{name, fingerprints}` of null. `problem` is `link`, `host_unknown`, `host_changed`, `no_access`, `key_locked`, `not_found`, `read_only`, `rejected`, `unreachable`, `offline`, `ssh_missing` of `unknown` |
| `HostKeyAnswer` | `confirmed` met `status`, `mismatch` met `offered`, of `not_changed` |
| `CloneJob` | `state` (`running`, `done`, `failed`), `problem`, `error` en `status`, elk of null |
| `BrainHistoryEntry` | `commit`, `author`, `at`, `title`, `chatId` of null, `files`, `created`, `mine`, `kind` (`own`, `project_made`, `note_restored`, `turn_reverted`, `setup`, `todo_done`, `todo_open`, `todo_shared` of null) |
| `HistoryAuthor` | `name`, `email` |
| `PreferenceProposal` | `id`, `preference`, `reason` of null, `at`, `file` (`USER.md`, `SOUL.md` of null), `replaces` of null |
| `ShareProposal` | `id` (begint met `share_`), `projectId`, `chatId`, `title`, `notes` (`{path, content, previous, appends}`), `version`, `author` of null, `at`, `state` (`open`, `sharing`, `waiting`, `shared`, `conflict`, `failed`, `rejected`), `outcome` of null, `waitingFor` (`connection`, `layer` of null) |
| `ShareOutcome` | `at`, `commit`, `problem`, `path`, `line`, `by` en `keptIn`, elk of null, en `later`. `problem` is `conflict`, `secret`, `too_large`, `unsafe_path`, `not_clean`, `read_only`, `no_access`, `layer_gone`, `hidden_characters`, `restarted` of `unknown` |
| `HarnessInfo` | `version`, `items` (`{kind: "skill", "command" of "agent", name, source: "bundled" of "personal", version, description}`), `personalId` of null |
| `DreamingSettings` | `enabled`, `killed`, `available`, `coveredUntil` of null, `routine` (`{id, paused, model, nextRunAt}` of null) |

**De dag.** `TodayView`, `Todo`, `DayItem`, `Focus`, `TodaySettings` en `ChatStart` komen uit `@bonzaiwork/today/model` en staan in
[voor-jou](../voor-jou/plan.md) en [taken](../taken/plan.md). Alleen `TodaySettingsView` is van het contract: `{settings, killed}`.

### 7.12 Hoe live een antwoord leest dat niet klopt

De lezers vertrouwen geen enkel veld. Ze gebruiken nooit een typecast. De regels zijn per soort anders, en dat is bedoeld:
een onbekende stand mag nooit als goed gelezen worden.

| Wat | Regel |
|---|---|
| Sessie, bericht, deel, toestemming, vraag | Zonder id valt het weg. Een bericht dat niet van `user` of `assistant` is, ook: de engine bewaart ook boekhouding in de geschiedenis |
| Sessie die één keer gevraagd is en niet te lezen is | `invalid_response` |
| Titel van een sessie | Leeg, of een titel die begint met "New session - " en een jaartal, geldt als zonder titel |
| Effort | Alleen een bekende stand telt; `default` wordt null |
| Vraag | Alleen `metadata.kind === "question"`, en alleen velden van soort `string` of `multiselect`. Eén ander veld laat de hele vraag vallen (BG-07) |
| Toestemming | Zonder `save` is `canAlways` waar en `scope` null; met een lege `save` is `canAlways` onwaar |
| Stand van een brein | Onbekende `state`: het brein valt uit de lijst. Een onbekende reden onder `unshared` wordt `not_markdown` |
| Melding over opslag, soort in de geschiedenis | Onbekend bestand of code: weg. Onbekende soort: null |
| Voorkeursvoorstel | Een ander bestand dan `USER.md` of `SOUL.md`: het voorstel valt weg |
| Deelvoorstel | Onbekende `state` of geen `version`: weg. Een onbekend `problem` wordt `unknown` |
| Dromen | `enabled` en `killed` alleen bij waar; `available` alleen onwaar als de server dat zegt. `paused` bij elke stand behalve `active` en `needs_attention` |
| Routine | Zonder id of project valt zij weg. Ontbrekende velden van een schema krijgen een standaard (tijdzone UTC, 9:00, elk uur, 0 tot 24). Alleen een onbekende soort schema, of `once` zonder `at`, laat de routine vallen. Onbekende stand: `inactive`. Onbekende stand van een run: `queued`. Onbekende aanleiding: `scheduled`. De reden wordt een zin via `sentenceFor`, null als de code onbekend is |
| Bestand van de teamkennis | Een pad met een leeg deel valt weg |
| Hulpmiddel dat mislukte zonder tekst | "Mislukt" (BG-13) |

Meer dat een bouwer anders pas bij het draaien merkt:

- De engine verpakt antwoorden in `{data}`, oudere routes niet; `data()` en `items()` lezen beide.
- Berichten met een cursor komen nieuwste eerst, zonder cursor op volgorde. De app sorteert op `createdAt`.
- De vraag om een skill bij een bericht gaat vooraf omdat een meegestuurde skill de eigen controle van de engine overslaat.
- Bij aanmelden moet de integratie `metadata.source === "mcp"` hebben en een methode `oauth`, en de poging `mode === "auto"` met een
  adres dat de app mag openen. Anders `connection_sign_in_unavailable` of `connection_sign_in_failed`. Loopt de poging af:
  `connection_sign_in_expired`. Gaat de gebruiker weg, dan annuleert de app de poging bij de engine.
- `repair`, `restore` en `share` geven `invalid_response` als het antwoord geen leesbare stand heeft; `addShared` zonder `jobId` ook.

## 8. Achtergrondwerk en tijden

### 8.1 Vaste waarden van live

| Regel | Waarde | Constante of functie, bestand |
|---|---|---|
| Tijdslimiet van een vraag | 30 s | `attemptRequest`, `live/http.ts` |
| Vraag of een route bestaat | 5 s | `probe`, `live/http.ts` |
| Geduld met een startende server, zonder controle op de engine | 45 s; na 0,5, 1 en dan steeds 2 s | `STARTING_PATIENCE_MS`, `live/http.ts` |
| Wachten op de engine per vraag | 2 keer | `request`, `live/http.ts` |
| Lokale server zoeken | 20 keer, 500 ms, 1 herstart | `resolveConnection`, `live/index.ts` |
| Engine: vraag, tussenpoos, geduld na fout, uiterste | 10 s, 1,5 s, 20 s, 120 s | `waitForEngine`, `live/index.ts` |
| Server houdt een vraag vast tijdens zijn start | 30 s, dan `starting` 503 | de hooks van `packages/bonzaiwork-litellm` en `packages/bonzaiwork-brains` |
| Sessies per pagina; voor een samenvatting; recent | 60; 100; 24 | `listSessions`, `live/engine.ts`; `summary`, `live/index.ts`; `RECENT_LIMIT`, `backend/queries.ts` |
| Berichten | 20 × 200 | `messages`, `live/engine.ts` |
| Bestanden | 20 × 1.000; bestandssessie 60 s | `FILE_PAGE`, `FILE_PAGES`, `live/index.ts` |
| Handelingen | 50 | `audit`, `live/index.ts` |
| Opdrachten opnieuw bij een lege lijst | na 250 en 750 ms | `commands`, `live/engine.ts` |
| Aanmelden | elke 500 ms; annuleren 3 s | `signInMcp`, `live/engine.ts` |
| Taak van teamkennis | elke 500 ms | `job`, `live/brains.ts` |
| Bijlage; export; modellen verversen; feedback | 120 s; 60 s; 60 s; 30 s | `live/index.ts` |
| Stroom opnieuw verbinden | 1, 2, 4, 8, 15 s | `followEvents`, `live/engine.ts` |
| Uitkomst van een deelvoorstel zichtbaar | 24 uur | `SHARE_OUTCOME_VISIBLE_MS`, `backend/types.ts` |
| Bewaarde fouten | 20 van 500 tekens; een fout gelijk aan de vorige komt er niet nog eens bij | `LIMIT`, `recordError`, `app/lib/recent-errors.ts` |

De grenzen per route van breinen en de dag staan in §7.5. Redenen die in het commentaar van de code staan: 240 s omdat
delen met het team, ook een teamtaak afvinken of iets terugzetten, op de server ongeveer drie minuten kan duren; 120 s
bij een sleutel bevestigen omdat de server dan meteen bijwerkt; 90 s bij het controleren van agenda en mail omdat de
eerste vraag de MS365-server kan starten; 3 s bij het annuleren van een aanmelding omdat een trage engine de
oorspronkelijke fout niet mag ophouden; en 20 s bij de engine omdat starten eerst het programma kan installeren. Voor de
overige waarden is geen reden vastgelegd.

### 8.2 Verversen

De gedeelde hooks staan in `backend/queries.ts`. "Als" is de capability die nodig is; zonder doet de hook geen vraag.

| Hook | Sleutel | Elke | Vers | Als |
|---|---|---|---|---|
| `useStatus` | `["status"]` | – | 30 s | altijd |
| `useProjects` | `["projects"]` | – | 15 s | altijd |
| `useUsage` | `["usage", id]` | – | 60 s | `usage` |
| `useRoutines` | `["routines", id of "all"]` | 30 s | – | `routines` |
| `useRoutineRuns` | `["runs", id]` | 15 s | – | `routines` |
| `useSessionAgent` | `["composer", id, "agents"]` | – | 5 min | `harness` |
| `useComposerEntries` | `["composer", id, "entries"]` | – | 60 s | altijd |
| `useBrains`, `useBrainStorage` | `["brains"]` | 10 s | 5 s | `brains` |
| `useHarness` | `["brain-harness"]` | – | 10 s | `harness` |
| `useBrainHistory` | `["brains", id, "history", laag]` | – | 10 s | `brains`, voor het team ook `teamKnowledge` |
| `useProposals` | `["brain-proposals"]` | 5 s | – | `brains` |
| `useShares` | `["brain-shares"]` | 5 s | – | `brains` en `teamKnowledge` |
| `useBrainAuthor` | `["brain-author"]` | – | – | `brains` en teamkennis of eigen online opslag |
| `useReads` | `["brain-reads", id]` | – | 10 s | `brains` en `teamKnowledge` |
| `useAttention` | `["attention"]` | 10 s | 5 s | minstens een project |
| `useRecentChats` | `["recent-chats", 24]` | 30 s | 10 s | minstens een project |
| `useToday`, `useTodaySettings` | `["today"]`, `["today", "settings"]` | 15 s, – | 5 s, 30 s | `today` |
| `useDreaming` | `["brain-dreaming"]` | – | 30 s | `brains` |
| `useRecordings`, `useRecording` | `["recordings", id of "all"]`, `["recording", id]` | 30 s, – | 10 s | `recordings` |
| `useMembers` | `["members", id]` | – | 60 s | `members` en `teamKnowledge` |
| `useLinks` | `["links", id]` | – | 30 s | `links` niet `false` |
| `useClients` | `["clients"]` | – | 60 s | altijd |
| `useProjectFiles` | `["config", id, "files"]` | – | 15 s | altijd |
| `useAllSessions` | `["sessions", id]` per project | 30 s | 10 s | per project |

Buiten dit bestand: de samenvatting per project elke 20 s (`features/projects/use-listed-projects.ts`, `projects-page.tsx`), sessies van
routines elke 15 s (`features/routines/routines-page.tsx`), connecties elke 1 s zolang er een `pending` is
(`features/settings/connections.tsx`, `personal-connections.tsx`).

### 8.3 De demo

| Regel | Waarde | Waar |
|---|---|---|
| Lezen, schrijven | 30 tot 60 ms, 240 tot 480 ms | `latency`, `demo/index.ts` |
| Modellen verversen; connectie toevoegen, wijzigen of aanmelden | 700 ms; 600 ms | `demo/index.ts` |
| Bewaren van de hoofdstaat | 400 ms, en bij `pagehide` | `save`, `flush` |
| Vóór een antwoord; tekst | 450 ms; 3 woorden per 28 tot 58 ms | `reply`, `streamText` |
| Eerste naspeling na een verse start | 1.200 ms | `demo/index.ts` |
| Klok van routines | 15 s | `demo/index.ts` |
| Bewaarde runs, handelingen | 50, 100 | `demo/index.ts` |
| Teamkennis ophalen; taak opvragen | 1.800 ms; elke 200 ms | `FETCH_MS`, `job`, `demo/brains.ts` |
| Controle van sleutels, delen, wachten op verbinding | 8 s, 1 s, 12 s | `HOST_CHECK_MS`, `SHARE_MS`, `WAIT_MS`, `demo/brains.ts` |
| Overige wachttijden van breinen | standaard 250 ms; link testen 700 ms; synchroniseren 900 ms; eigen opslag koppelen 1.200 ms | `later`, `demo/brains.ts` |
| Kaart "later" | 20 uur | `demo/today.ts` |
| Overslaan per dag; langste taak om te delen; langste mapnaam | 3; 500 tekens; 80 tekens | `MAX_SKIPS`, `TODO_TEXT_MAX`, `PROJECT_FOLDER_NAME_MAX`, uit de gedeelde pakketten |
| Voorproef van een antwoord | ongeveer 120 tekens, op een woordgrens; live heeft geen voorproef | `PREVIEW_LIMIT`, `cutAt`, `backend/preview.ts` |

## 9. De app

Dit onderwerp heeft weinig eigen schermen. Het levert vooral toestanden die elk scherm gebruikt.

### 9.1 Schermen en onderdelen per toestand

| Onderdeel | Leeg | Laden | Fout | Op slot |
|---|---|---|---|---|
| `ShellSkeleton` (`app/app.tsx`) | – | leeg geraamte, toegankelijke naam "Connecting to Bonzai" | – | – |
| `Unavailable` (`app/app.tsx`) | – | – | "The local server is not responding", de zin van de fout, "Retry" | – |
| Startpunt (`app/main.tsx`) | – | niets | alleen de zin van de fout | – |
| Melding van de engine (`app/features/shell/app-shell.tsx`) | – | "The AI service is starting. The first time takes a moment." | de fout van de engine met een knop die `engine.retry()` aanroept | – |
| Gebruikersmenu (`app/features/shell/user-menu.tsx`) | – | stand van de engine | foutteken, en opnieuw proberen in het menu | – |
| Badge "Demo" (`app/features/shell/sidebar.tsx`) | alleen als `mode` `"demo"` is, met "Sample data in this browser. Nothing is sent to a server." | – | – | – |
| Welkomscherm (`app/features/onboarding/onboarding.tsx`) | "Demo", zonder uitleg | – | – | – |
| Settings, Technical (`app/features/settings/app-settings.tsx` › `TechnicalGroup`) | versies van server en engine die null zijn, tonen in de demo "Demo" | – | – | "Restart demo" staat er alleen als `mode` `"demo"` is en er een `reset` is |
| Elk scherm van een functie | bij het eigen onderwerp | bij het eigen onderwerp | `InlineError` met `errorText`, of `reportFailure` bovenaan | een slot in neutrale inkt met de zin uit `app/copy` |

`errorText` (`app/lib/errors.ts`): een `BackendError` geeft zijn zin, een `TypeError` de zin van `network`, al het andere "Something
went wrong. Try again." `useFailure()` geeft een scherm `failure`, `fail` en `clear`, en schrijft elke fout met `recordError` weg voor
een feedbackmelding.

### 9.2 Capabilities

`Capabilities` in `backend/types.ts` heeft negentien velden. Live vult ze in `createLiveBackend`, de demo in `CAPABILITIES`
(`demo/index.ts`).

| Veld | Live | Demo |
|---|---|---|
| `routines`, `brains`, `today` | aan als de route bestaat | aan |
| `harness` | aan als de route bestaat en `brains` aan is | aan |
| `usage`, `contentSearch` | aan met `/bonzaiwork/projects`; in de praktijk uit | aan |
| `projectMeta`, `links` | `"device"`; `"server"` met die route | `"server"` |
| `folderPicker`, `revealPath` | aan in de desktop-app | uit |
| `notifications` | uit | uit |
| `globalConfig` | uit | aan |
| `teamKnowledge`, `remotePersonalStorage`, `personalConnections` | wat de server zegt; standaard uit **[VLAG UIT]** | aan, uit te zetten in het adres |
| `suggestedConnections` | uit de build | acht voorbeelden |
| `recordings`, `members`, `sharing` | uit **[OP SLOT]** | uit **[OP SLOT]** |

Geen scherm leest `notifications` of `projectMeta`. De zin per slot staat in spec.md, groep D.

### 9.3 Querysleutels

`keys` in `backend/queries.ts` heeft naast die uit §8.2 nog `summary` (`["summary", id]`), `env`, `versions` en, onder
`["config", id, …]`: `instructions`, `skills`, `skill`, `commands`, `connections`, `personal-connections`, `run-mode`,
`folders`, `audit`. Regels:

- De meeste sleutels staan in `keys`, zodat een wijziging precies ververst wat zij raakt. Uitzonderingen in schermen:
  `share-todo-preview` (`features/tasks/share-todo.ts`), `palette-search` (`features/shell/command-palette.tsx`),
  `routine-chats` (`features/routines/routines-page.tsx`), `file` (`fileQueryKey` in `features/chat/sidecar.tsx`), en
  het voorvoegsel `["config"]` om alle configuratie te verversen.
- `knowledgeKey` voegt "personal-only" aan een sleutel toe zodra teamkennis uit staat. Een cache met teamgegevens wordt dan
  niet hergebruikt.
- `useProjects` toont My agent als "My agent" en zet zonder teamkennis elke zichtbaarheid op `private`.
- `useAttention` en `useToday` houden de vorige lijst vast tijdens het verversen.
- `useRefreshAttention` ververst alle `ATTENTION_KEYS`: aandacht, recent, samenvattingen, routines, breinen,
  voorkeursvoorstellen en deelvoorstellen. `useRefreshToday` ververst de dag en de breinen.
- `useAllSessions` leest per project de eerste pagina plus wat vastgemaakt is (`sessionsWithPinned`, `withPinned`). Zonder My
  agent, gearchiveerde projecten en deelsessies. Het meldt `failedProjectIds` en `hasOlder`.
- `useSessionAgent` geeft `"agent"` als de engine die agent kent, anders null.

### 9.4 Wat op het apparaat staat

Zie §5.2 (live) en §5.3 (demo). Een scherm schrijft nooit zelf in `bonzaiwork.meta.v1.…`, maar gebruikt `projects.update`,
`chats.setPinned`, `setArchived`, `setNote` en `links`.

### 9.5 Wat de demo naspeelt

| Onderdeel | Hoe | Verschil met live |
|---|---|---|
| Keys | `validateKey`: `sk-`, minstens 8 tekens, zonder `fout`, `wrong` of `invalid` | elke key geeft elk model |
| Projecten | dezelfde regels voor de naam (`projectFolderName`) | geen map op schijf; een verwijderd project opnieuw maken geeft een leeg project (BG-10) |
| Sessies | `planReply` met elf plannen; zie spec.md §9.6 | geen echte AI; terugdraaien laat bestanden staan |
| Verbruik | per geslaagd antwoord een verzonnen bedrag, alleen in de vier projecten met een regel in `usage`; andere projecten geven nul | live is er geen verbruik |
| My agent en teamkennis | `demo/brains.ts`: toevoegen met een taak, alleen ontvangen, deelvoorstellen, versies van notities, bijwerken (§6.8) | geen git; `decide` haalt alleen de kaart weg en wijzigt geen `USER.md` of `SOUL.md`; `adoptSkill` maakt een voorbeeldskill en negeert `move` |
| Teamacties | `demo/team-layer.ts`: vaste titels uit `TEAM_ACTION_TITLES`, `restoreRefusal` met `commit_not_found`, `note_changed` en `would_remove` | – |
| De dag | dezelfde functies als de server uit `@bonzaiwork/today/model` | een ronde doet niets, versturen verstuurt niets |
| Links en klanten | `demo/extras.ts` | bewaard als "server" |
| Opnames, leden | volledige code in `demo/extras.ts`, alleen via tests te bereiken (OV-06) | live geen code |
| Connecties | aanmelden in 600 ms nagespeeld | geen verbinding |
| Meegeleverde onderdelen | `demo/harness.ts` leest de echte bestanden met `import.meta.glob` en `harnessItemsFrom` | `composer.entries` neemt er alleen de commando's van, dus zonder `brein-mensen` en zonder de eigen skills van My agent. `config.skill` zoekt niet in die eigen skills: "Edit" vindt niets (`skill_not_found`). `config.saveCommand` voor alle projecten schrijft in `state.commands.global`, en de lijst in de instellingen (`useMethods`) leest de meegeleverde onderdelen (BG-18) |
| Exporteren | JSON zonder berichten | live komt het bestand van de server |

Het zaad staat in spec.md §9.8 en in `createSeed` (`demo/seed.ts`). De schakelaars staan in spec.md §9.7.
`readDemoOptions` leest `demo`, `sleutel` of `keyMode`, `engine`, `voorkeur`, `auto` en de drie functies;
`demo/brains.ts` leest `brein` (`SWITCHES`, en apart `voorkeur`, `dromen` en `dromen-slot`), `opslag`
(`STORAGE_SWITCHES`), `delen`, `taak=geen-auteur` en `terugzetten=weghalen`; `demo/today.ts` leest `agent`;
`demo/team-layer.ts` leest `taak` (`TODO_SWITCH`) en `terugzetten` (`RESTORE_SWITCH`).

## 10. Schakelaars en koppelpunten

Dit onderwerp leest zelf geen omgevingsvariabelen. De vlaggen komen van de server
(`server-hooks/src/release-features.ts` › `resolveReleaseFeatures`; zie [releaseschakelaars](../releaseschakelaars/plan.md)).

| Vlag, standaard uit | Capability | Route die het zegt |
|---|---|---|
| `bonzaiworkTeamKnowledge` | `teamKnowledge` | `GET /bonzaiwork/brains/capabilities` |
| `bonzaiworkPersonalRemote` | `remotePersonalStorage` | `GET /bonzaiwork/brains/capabilities` |
| `bonzaiworkPersonalConnections` | `personalConnections` | `GET /bonzaiwork/connections/capabilities` |
| `bonzaiworkRootChats` | geen; de server meldt per sessie in welke map zij draait | – |

- `suggestedConnections` komt uit dezelfde route als `personalConnections`, maar hangt niet van die vlag af. De lijst is een
  instelling van de build (`BONZAIWORK_SUGGESTED_CONNECTIONS`).
- `PORT` verandert de poort van de ontwikkelserver.
- De demo heeft geen schakelaar voor `bonzaiworkRootChats` (BG-23).

Koppelpunten met upstream, alle ongewijzigd gebruikt: de routes `/workspaces`, `/workspace/:id/…`, `/files/sessions/…`, `/env`, `/health` en
`/experimental/engine-v2-preview`, de engine onder `/workspace/:id/opencode2`, en de brug `__OPENWORK_ELECTRON__` uit de preload
van de desktop-app. Eigen koppelpunten: alle routes onder `/bonzaiwork/`.

## 11. Ontwerpkeuzes en wat niet gekozen is

| Keuze | Waarom | Niet gekozen, en waarom | Bron |
|---|---|---|---|
| Eigen clients voor server, engine en desktop; niets uit `apps/app` | De UI van OpenWork verandert erg vaak (ongeveer 1.350 bestandswijzigingen in 30 dagen). Zo geven die geen compileer- of mergefouten, en komt er geen code voor cloud, analyse of telemetrie in de bundel. De prijs is dat we de clients zelf onderhouden | `domains/session` importeren: sleept 499 bronbestanden mee, waaronder 19 van Den en 26 uit `domains/cloud`. Alleen de clients zonder framework importeren: de eerste proef, losgelaten omdat ook die vaak veranderen | [eigen-ui](../../kennisbank/knowledge/besluiten/platform/eigen-ui.md) |
| Eén interface met capabilities; een functie zonder route staat op slot en geeft eerlijk leeg of `unsupported` | De schetsen tonen functies die de server nog niet kan leveren. De app doet nooit alsof iets werkt | Nepgegevens in live: tegen het besluit | [live-doet-niet-alsof](../../kennisbank/knowledge/besluiten/platform/live-doet-niet-alsof.md) |
| De demo zet opnames, leden en delen van een project ook op slot | De demo volgt de echte app | De keuze voor zichtbaarheid weghalen tot uitnodigen bestaat: dat was het advies in de werklijst. `C3` hield de twee begrippen naast elkaar. Reden niet vastgelegd | `C3` in [besluiten van fase 7](../../to-do/delen-op-verzoek-fase7/besluiten.md), `A69` in de [werklijst](../../to-do/delen-op-verzoek-fase7/werklijst.md) |
| De demo doet wat de server doet: zelfde codes, zinnen en regels, uit gedeelde pakketten | Eigen kopieën liepen uiteen met de server | Eigen varianten van zinnen en grenzen: losgelaten | `D1` in het [contract van fase 6](../../to-do/delen-op-verzoek-fase6/contract.md); `G42` en `G92` in de [afwijkingen](../../to-do/delen-op-verzoek-afwijkingen.md) |
| Geen namen van personen of organisaties in demo en tests, alleen rollen en soorten | De repository is openbaar en de controle vóór de push beoordeelt elke regel | Verzonnen namen: de regels van de controle tellen die niet mee, maar de beoordelaar kan niet zien of een naam verzonnen is en twijfelt er soms toch over | [demo-zonder-namen-van-personen](../../kennisbank/knowledge/besluiten/platform/demo-zonder-namen-van-personen.md) |
| Alleen engine v2, met het model per sessie | De afdwinging van LiteLLM zit in de gate en de regels van v2; v2 kent geen model in de instellingen | Geen alternatief vastgelegd. Bekend gevolg: v1 draait mee | [alleen-engine-v2](../../kennisbank/knowledge/besluiten/platform/alleen-engine-v2.md) |
| Een project is een workspace; de rest van de gegevens staat per apparaat zolang er geen route is | OpenWork had al map, sessies, skills, connecties en standaardmodel | Upstream aanpassen voor deze gegevens: tegen de gouden regel | [project-is-workspace](../../kennisbank/knowledge/besluiten/platform/project-is-workspace.md) |
| Een fout staat op haar plek; een toast bevestigt alleen | Een fout die vanzelf verdwijnt, neemt haar oplossing mee | De toast rood maken: verdwijnt nog steeds. Elke fout bij haar knop: een menu dat sluit heeft geen plek | [fouten-op-hun-plek](../../kennisbank/knowledge/besluiten/functies/fouten-op-hun-plek.md) |
| De server geeft codes, de app de zinnen, in het Engels | Alles wat de app zelf zegt, is Engels; wat de AI en de gebruiker schrijven, blijft in hun taal | De zin van de server tonen: alleen als vangnet bij een onbekende code | [app-in-het-engels](../../kennisbank/knowledge/besluiten/functies/app-in-het-engels.md); `B1.1` tot en met `B1.3` in de [werklijst](../../to-do/delen-op-verzoek-fase7/werklijst.md) |
| Capabilities van teamkennis falen naar uit, en de grens ligt om beide uitvoeringen | Een oudere server krijgt zo nooit een vraag die een server buiten de computer raakt. De demo en live handhaven dezelfde grens, ook buiten de schermen om | Alleen schermen verbergen: dan blijft een aanroep buiten het scherm om mogelijk | commentaar in `live/index.ts` en `backend/knowledge-backend.ts`; [eerste-release-persoonlijk](../../kennisbank/knowledge/besluiten/platform/eerste-release-persoonlijk.md) |
| De voorgestelde connecties komen uit de build | De adressen zijn van het team en de repository is openbaar | Een lijst in de broncode: zo was het, met vijf diensten die niet ondersteund worden | [voorgestelde-connecties-komen-uit-de-build](../../kennisbank/knowledge/besluiten/functies/voorgestelde-connecties-komen-uit-de-build.md) |
| Live en demo elk als eigen chunk | De voorbeeldgegevens laden nooit in de desktop-app en de live-client nooit in de browserdemo | – | commentaar in `backend/select.ts` |
| Alleen een 503 met een startcode wordt herhaald | Dan is zeker dat er niets gedaan is | Elke mislukte vraag herhalen: een wijziging kan dan twee keer gebeuren (afgeleid) | commentaar in `live/http.ts` |
| Gebeurtenissen zijn hints; na een run leest de app de geschiedenis opnieuw | De stroom speelt niets opnieuw af | – | commentaar in `live/engine.ts` |
| Geen instelling voor de standaardmap | De instelling telde alleen bij de eerste start | Haar houden | `A20` in de [werklijst](../../to-do/delen-op-verzoek-fase7/werklijst.md) |
| De demo zet oude staat niet om, maar begint opnieuw | Reden niet vastgelegd; afgeleid: er staat niets in dat bewaard moet blijven | – | `G37` in de [afwijkingen](../../to-do/delen-op-verzoek-afwijkingen.md) |

Reden niet vastgelegd: de hoogte van de meeste tijdslimieten (§8.1 noemt de redenen die er wel zijn), waarom een gewone
build in de browser de demo geeft, de vertraging van de demo, en waarom herstarten de breinen overslaat.

## 12. Verschillen tussen documentatie en code

De volledige lijst met wat deze specificatie aanhoudt, staat in spec.md §13 (K1 tot en met K19; K10 en K11 zijn
vervallen). Wat een bouwer op het verkeerde been zet:

| Document | Zegt | De code |
|---|---|---|
| [`frontend-contract.md`](../../frontend-contract.md) | Clients uit `apps/app` als basis; routines, breinen, Voor jou en feedback nog te bouwen; veld `personal`; twee paragrafen 7.5 | Eigen clients; die routes bestaan; de app leest `personal` en noemt het `personalId` |
| [`ontbrekende-server-routes.md`](../../ontbrekende-server-routes.md), [`release-notes.md`](../../release-notes.md), `apps/bonzaiwork/README.md`, `live-doet-niet-alsof` | De demo toont opnames en leden | Op slot, ook in de demo (K1) |
| `apps/bonzaiwork/README.md` en commentaar in `live/http.ts` | Fouten van de server worden Nederlands | Engels (K5) |
| [`README.md`](../../README.md), `ontbrekende-server-routes.md` | Een bestaande map kiezen voor een project | Bestaat niet meer (K7) |
| Commentaar bij `projects.remove` in `backend/types.ts` | Altijd eerst `brains.unregister` | Alleen met `teamKnowledge` (K8) |
| Commentaar bij `failedChatStore` in `live/index.ts` | Een regel vervalt als de geschiedenis niet meer op een fout eindigt | Alleen zolang de reden niet bekend is (K18, BG-30) |
| Commentaar bij `EngineState` in `live/index.ts` ("Engine readiness") | De engine zet oudere geschiedenis zelf om bij de start | Gedrag van upstream. BonzaiWork kiest een eigen database: `engineHistoryDatabase` in `packages/bonzaiwork-server-hooks/src/engine-history.ts` (K19) |
| Kennisbank `ui-app` | De demo bewaart geen oude versies van notities | Wel, voor wat in de demo zelf gewijzigd is (K12) |
| `README.md`, [`ui-v2.md`](../../ui-v2.md) | Een deel van de demoschakelaars | De lijst in spec.md §9.7 |
| [Uitwerking van fase 6](../../to-do/delen-op-verzoek-fase6/uitwerking.md) | Versie 5 voor de breinen van de demo | Versie 9 |

**Dood of nooit bereikt**

- `serverMetaStore`, en de takken van `summary`, `usage` en `search` voor `/bonzaiwork/projects`: geen pakket heeft die route.
- `capabilities.notifications`, `capabilities.projectMeta`, `groups.remove` en `groups.reorder`: geen scherm gebruikt ze.
- `message.removed` en `groups.changed`: live maakt ze niet.
- `POST /bonzaiwork/routines/preview` en `GET /bonzaiwork/today/todos`: de app vraagt ze niet.
- Opnames en leden in `demo/extras.ts`: alleen via tests.
- Nederlandse woorden in de Engelse app: "Nieuwe chat", "Jij", "Mislukt" (BG-13).

## 13. Tests en metingen

De tests zijn voor deze specificatie **niet** opnieuw gedraaid. Hieronder staat wat erin staat, niet of ze vandaag slagen.

Alles tegelijk: `pnpm --filter @bonzaiwork/app test`. Eén bestand: `pnpm --filter @bonzaiwork/app exec vitest run` met het pad
vanaf `apps/bonzaiwork`, bijvoorbeeld `src/backend/live/http.test.ts`.

| Testbestand | Bewijst |
|---|---|
| `live/http.test.ts` | Bekende codes in het Engels met de zin van de server apart; nooit een onbekende zin; één zin per code op elke route; wachten op de startende engine; een kale 404 |
| `live/index.test.ts` | Met alles uit geen enkele route van team of server buiten de computer; de soort gaat mee; een geblokkeerde voorbereiding stopt het bericht; project maken en verwijderen in volgorde; geen werkruimte bij een geweigerde naam; `unsupported` zonder breinen; "OpenWork Chat" verborgen; bestanden van de teamkennis; meer dan 1.000 bestanden |
| `live/engine.test.ts` | Berichten lezen, redenen van een mislukte beurt, stromen, hulpmiddelen, toestemmingen en vragen, andere mappen negeren, effort als variant, de map waar een sessie draait |
| `live/brains.test.ts` | Lezers van breinen, taken, voorstellen, dromen, meldingen over opslag, een andere sleutel van een server |
| `live/personal-connections.test.ts` | Zonder vlag geen vraag; voorgestelde connecties; host-token bij wijzigen; de zin van de app bij een weigering |
| `live/models.test.ts` | Modellen en standen lezen, de eenmalige overgang naar Auto |
| `live/meta.test.ts` | Oude gegevens blijven leesbaar, oude modellijsten gaan weg, klant en links worden gecontroleerd |
| `live/extras.test.ts` | Opnames en leden zijn eerlijk leeg; links en klanten |
| `live/default-folder.test.ts` | De map voor My agent, ook zonder project en zonder thuismap |
| `live/prompt.test.ts` | Bijlagen heen en terug, het pad in de map van My agent |
| `backend/knowledge.test.ts`, `backend/queries.knowledge.test.tsx` | Verborgen teamgegevens, ook uit de cache; een fout in de lokale geschiedenis blijft zichtbaar; geen dagplan met verborgen taken |
| `backend/queries.test.ts` | Vastgemaakte sessies buiten de eerste pagina |
| `backend/links.test.ts`, `backend/preview.test.ts`, `backend/models.test.ts` | Links en klanten; de voorproef; de modelkeuze ([modellen](../modellen/plan.md)) |
| `demo/index.test.ts` | Volgorde van wat wacht, recente sessies, de lege demo (`A68`), sloten zoals de echte app (`A69`) |
| `demo/brains-stored.test.ts` | Een oude staat begint opnieuw (`G37`) |
| `demo/brains.test.ts` | My agent, werkmappen, teamkennis ophalen, alleen ontvangen, `?brein=geheim`, `?opslag=`, andere sleutel (`G96`) |
| `demo/delen.test.ts` | `/delen` en `/share`, stoppen bij een vraag, alleen wat gekozen is, geen dubbele notities, titels (`A50`) |
| `demo/shares.test.ts` | Deelvoorstel, versie, dezelfde zin als de server (`A2`), `?delen=`, 24 uur, versies (`A66`) |
| `demo/team.test.ts` | Taken op twee plekken, `?taak=`, twee geschiedenissen, `?terugzetten=` |
| `demo/extras.test.ts` | Opnames, links, leden, klanten, voorbeelddocumenten |
| `demo/harness.test.ts` | Beschrijvingen zijn letterlijk die van de meegeleverde bestanden |
| `app/features/brain/share-declined.test.ts` | Herstarten van de demo wist afgewezen deelvoorstellen, ook in een open sessie |

Daarnaast maken ongeveer 28 testbestanden van schermen een `createDemoBackend`. Een wijziging in de demo kan die breken.
`demo/seeded-chats.ts` is alleen een hulp voor tests.

**Niet getoetst** (geen test gevonden):

- `wantsLive` en `createBackend` (SC-11), `context.tsx`, `resolveConnection`, `live/desktop.ts` en `live/today.ts`;
- `waitForEngine`: de 20 en 120 seconden, het aanzetten en opnieuw proberen;
- `followEvents`: opnieuw verbinden en de wachttijden;
- `attentionList` en `syncStates`;
- `app/lib/storage.ts` bij volle of dichte opslag;
- in de demo: wat `reset()` met projecten, de dag, links en connecties doet en wat zij laat staan, `prepare` en `share`
  per schakelaar, herladen met een open vraag, `readDemoOptions` als geheel en de volgorde van alle plannen in
  `planReply`.

**Niet gemeten:** gedrag op een draaiende installatie, ook op Windows en Linux; de eerste start met een engine die nog
geïnstalleerd wordt; hoe vaak een trage server als "bestaat niet" gelezen wordt; run mode op engine v2.

## 14. Code-kaart en herleidbaarheid

### 14.1 Waar wat staat

| Bestand | Inhoud |
|---|---|
| `app/main.tsx`, `app/app.tsx` | Start en poort |
| `backend/select.ts`, `backend/context.tsx` | Kiezen en doorgeven |
| `backend/types.ts` | De interface, alle typen, `BackendError`, volgorde van wat wacht |
| `backend/queries.ts` | Sleutels, hooks, verversen |
| `backend/errors.ts` | Code en zin |
| `backend/knowledge.ts`, `backend/knowledge-backend.ts` | De grens rond teamkennis en eigen online opslag |
| `backend/personal.ts` | `keepPersonalProject`: My agent kan niet weg |
| `backend/links.ts`, `backend/preview.ts`, `backend/models.ts` | Links en klanten; voorproef; modelkeuze |
| `live/index.ts` | De live-backend |
| `live/http.ts`, `live/read.ts` | Vragen en lezen |
| `live/engine.ts`, `live/prompt.ts` | Engine v2; vorm van een bericht |
| `live/brains.ts`, `live/today.ts` | Breinen en teamkennis; de dag |
| `live/meta.ts`, `live/extras.ts` | Gegevens per apparaat; links, klanten, eerlijk leeg |
| `live/desktop.ts`, `live/default-folder.ts` | Brug van de desktop-app; map voor My agent |
| `demo/index.ts` | De demo-backend, de nagespeelde beurt, routines, wat wacht |
| `demo/seed.ts` | De voorbeeldgegevens en `DemoState` |
| `demo/replies.ts` | De plannen van de AI |
| `demo/brains.ts`, `demo/team-layer.ts` | Breinen, teamkennis, delen; teamacties en hun schakelaars |
| `demo/today.ts`, `demo/extras.ts` | De dag; links, klanten, documenten, opnames, leden |
| `demo/personal-connections.ts`, `demo/harness.ts` | Persoonlijke connecties; meegeleverde onderdelen |
| `demo/seeded-chats.ts` | Hulp voor tests |
| `app/lib/storage.ts`, `errors.ts`, `pick.ts`, `recent-errors.ts`, `service-labels.ts` | Opslag, zin van een fout, veilig zoeken, fouten voor feedback, namen van connecties |
| `app/copy/server.ts`, `app/copy/problems.ts` | De zinnen |
| `app/features/shell/sidebar.tsx`, `app/features/onboarding/onboarding.tsx`, `app/features/settings/app-settings.tsx` | "Demo" en "Restart demo" |
| `app/components/ui/failure.tsx` | `reportFailure`, `FailureNotice`, `InlineError` |
| `apps/bonzaiwork/vite.config.ts`, `apps/bonzaiwork/package.json` | Poort, chunks, testomgeving, scripts |
| `policy/`, `today/src/model.ts`, `today/src/read.ts`, `today/src/types.ts`, `harness/src/items.ts` | Gedeeld met de server |
| `server-hooks/src/server-hooks.ts`, `server-hooks/src/release-features.ts` | Alle `/bonzaiwork/`-routes bij elkaar; de vier vlaggen |
| Tests in `backend/` | `knowledge.test.ts`, `links.test.ts`, `models.test.ts`, `preview.test.ts`, `queries.test.ts`, `queries.knowledge.test.tsx` |
| Tests in `live/` | `brains`, `default-folder`, `engine`, `extras`, `http`, `index`, `meta`, `models`, `personal-connections`, `prompt`, elk met `.test.ts` |
| Tests in `demo/` | `brains`, `brains-stored`, `delen`, `extras`, `harness`, `index`, `shares`, `team`, elk met `.test.ts` |
| `apps/bonzaiwork/README.md`, `docs/bonzaiwork/frontend-contract.md`, `docs/bonzaiwork/ontbrekende-server-routes.md` | Documenten, deels verouderd (§12) |

Er zijn geen eigen scripts of sjablonen. De rooktest van de verpakte app (`apps/bonzaiwork/scripts/smoke-packaged.mjs`) draait live
en hoort bij [desktop-en-verpakking](../desktop-en-verpakking/plan.md).

### 14.2 Van eis naar code en test

"–" betekent: geen test gevonden.

| Eis | Code | Test |
|---|---|---|
| FR-001 | `backend/types.ts`, `backend/context.tsx` | schermtests op de demo |
| FR-002 tot en met FR-005 | `wantsLive`, `createBackend` in `backend/select.ts` | – |
| FR-006 | alle clients in `live/` | – (afspraak) |
| FR-007, FR-008 | `App`, `ShellSkeleton`, `Unavailable` in `app/app.tsx` | – |
| FR-009 | `app/main.tsx` | – |
| FR-010 tot en met FR-012 | `resolveConnection`; `readServerInfo`, `restartServer` in `live/desktop.ts` | – |
| FR-013, FR-014 | `headers` in `live/http.ts` | `live/personal-connections.test.ts` |
| FR-015 tot en met FR-017 | `attemptRequest` in `live/http.ts` | – |
| FR-018 | `live/read.ts`, de lezers in `live/index.ts` en `live/brains.ts` | `live/brains.test.ts`, `live/personal-connections.test.ts` |
| FR-019 | `isUpstreamStarter`, `listWorkspaces` | `live/index.test.ts` |
| FR-020 | `Capabilities` in `backend/types.ts` | – |
| FR-021 | `probe` in `live/http.ts` | – |
| FR-022 tot en met FR-024 | `createLiveBackend`, `NO_KNOWLEDGE` | `live/index.test.ts`, `live/personal-connections.test.ts` |
| FR-025 | `suggestedConnections` in `live/read.ts` | `live/personal-connections.test.ts` |
| FR-026 tot en met FR-033 | `app/copy`, de schermen van elke functie; `link.blocked` in `app/copy/problems.ts` | bij het onderwerp van de functie |
| FR-034 | `live/extras.ts`, `limitBrains` | `live/extras.test.ts`, `live/index.test.ts` |
| FR-035 | `guard` in `live/today.ts` | – |
| FR-036 | `projects.create` in `live/index.ts` | `live/index.test.ts` |
| FR-037 | `toProject`, `projects.update` | – |
| FR-038 | `chats.search`; `groupSessions` in `app/features/sessions/sessions-model.ts` | `app/features/sessions/sessions-model.test.ts` (het filter) |
| FR-039 | `live/engine.ts` (`PROVIDER_ID`, routes) | `live/engine.test.ts` |
| FR-040 tot en met FR-044 | `engineReady`, `waitForEngine`, `retryEngine`; voor de database van FR-041: `engineHistoryDatabase` in `packages/bonzaiwork-server-hooks/src/engine-history.ts` | – (de database: [engine-en-toegang](../engine-en-toegang/plan.md)) |
| FR-045 | `app/features/shell/app-shell.tsx` | – |
| FR-046, FR-047 | `request`, `STARTING_CODES`, `STARTING_PATIENCE_MS` | `live/http.test.ts` (het wachten; niet de 45 seconden) |
| FR-048 tot en met FR-050 | `backend/errors.ts`, `app/copy/server.ts` | `live/http.test.ts`, `demo/shares.test.ts` |
| FR-051, FR-052 | `SCREEN_SENTENCES`, `copy.team.errors` | `live/http.test.ts` |
| FR-053 tot en met FR-055 | `attemptRequest` | `live/http.test.ts` |
| FR-056 | `errorText` in `app/lib/errors.ts` | – |
| FR-057, FR-058 | `app/components/ui/failure.tsx`, `toast` | `app/components/ui/failure.test.tsx` |
| FR-059 | `app/lib/recent-errors.ts` | – |
| FR-060 | `done_unread` in `live/index.ts` | – |
| FR-061 | `readChatError` | `live/engine.test.ts` |
| FR-062 | `live/index.ts`, §7 | – |
| FR-063 | `live/meta.ts` | `live/meta.test.ts` |
| FR-064 | `failedChatStore`, `syncStates`, `attentionOf`, `chats.send`, `chats.remove`, `emit` in `subscribe` | – |
| FR-065, FR-066 | `app/lib/storage.ts` | – |
| FR-067 | `readMeta`, `withoutModelLists` | `live/meta.test.ts` |
| FR-068 | `colorFor`, `PROJECT_COLORS`, `PROJECT_ICONS` | – |
| FR-069 tot en met FR-071 | `backend/links.ts`, `live/extras.ts` | `backend/links.test.ts`, `live/extras.test.ts` |
| FR-072, FR-073 | `projects.create`, `projects.remove`, `createWorkspaceAt` | `live/index.test.ts` |
| FR-074 | `keepPersonalProject` in `backend/personal.ts` | `demo/brains.test.ts` |
| FR-075 | `resolveDefaultFolder`; `ensurePersonalBrain` in `app/features/onboarding/first-start.ts` | `live/default-folder.test.ts`; `app/features/onboarding/onboarding.test.tsx` (de zin) |
| FR-076, FR-077 | `config.updateConnection`, `KIND_FIELDS`, `mcp_tools_not_ready` in `live/index.ts` | – |
| FR-078 | `settings.env` | – |
| FR-079 | `chats.send` | `live/index.test.ts` (alleen het stoppen vóór de engine) |
| FR-080 | `chats.send`, `brains.prepare` | `live/index.test.ts` |
| FR-081 | `engine.prompt` in `live/engine.ts` | – |
| FR-082, FR-083 | `encodePrompt`, `decodePrompt`, `attachmentToolPath` | `live/prompt.test.ts` |
| FR-084 tot en met FR-086 | `syncStates`, `chats.abort`, `activeRequests` | – |
| FR-087 | `followEvents`, `createTranslator` | `live/engine.test.ts` (de vertaling; niet het opnieuw verbinden) |
| FR-088, FR-089 | `replyQuestion` en het lezen van formulieren in `live/engine.ts` | – |
| FR-090 | `sortAttention`, `ATTENTION_ORDER` | `demo/index.test.ts` |
| FR-091, FR-092 | `firstSeen`, `attentionOf`, `attentionList` | – |
| FR-093 | `config.runMode`, `config.setRunMode`; `RunModeSection` en `FoldersSection` in `app/features/settings/group-toegang.tsx` | – |
| FR-094 | `today/src/model.ts` | `packages/bonzaiwork-today/test/units.test.ts` |
| FR-095, FR-097 | `listSessions`, `chats.recent`, `RECENT_LIMIT`, `sessionsWithPinned` | `backend/queries.test.ts`, `demo/index.test.ts` |
| FR-096 | `useAllSessions` | – |
| FR-098 | `messages` in `live/engine.ts` | – |
| FR-099 | `FILE_PAGE`, `FILE_PAGES`, `config.files` | `live/index.test.ts` |
| FR-100 tot en met FR-102 | `projects.summary`, `config.audit`, `config.readFile` | – |
| FR-103 tot en met FR-107 | `backend/queries.ts`, `queryClient` in `app/main.tsx` | – |
| FR-108, FR-109 | `enabled` per hook, `knowledgeKey` | `backend/queries.knowledge.test.tsx`, `live/personal-connections.test.ts` |
| FR-110 | `useProjects` | – |
| FR-111 tot en met FR-113 | `limitBrains`, `limitToday`, `isShareInput`, `visibleAttentionItems` | `live/index.test.ts`, `backend/queries.knowledge.test.tsx` |
| FR-114 | `replyPermission` met `reject` | – |
| FR-115, FR-116 | `personalToday`, `todayTodoIds` | `backend/knowledge.test.ts`, `demo/team.test.ts` |
| FR-117 | `routines.create`, `routines.update` in `live/index.ts` | – |
| FR-118 | `visibleBrainStatus` | `backend/knowledge.test.ts` |
| FR-119 | `prepare` in `limitBrains` | `live/index.test.ts` |
| FR-120 | `personalConnections` in `live/index.ts` | `live/personal-connections.test.ts` |
| FR-121 | `demo/index.ts` | – |
| FR-122 | `sidebar.tsx`, `onboarding.tsx`, `app-settings.tsx` | – |
| FR-123 | `serverError`, `teamActionError`, gedeelde pakketten | `demo/shares.test.ts`, `demo/team.test.ts` |
| FR-124, FR-125 | `CAPABILITIES` in `demo/index.ts` | `demo/index.test.ts` |
| FR-126, FR-127 | `demo/seed.ts`, `demo/replies.ts` | – (controle vóór de push) |
| FR-128, FR-129 | `createSeed` | `demo/index.test.ts`, `demo/brains.test.ts` |
| FR-130, FR-131 | `validateKey`, `status` in `demo/index.ts` | – |
| FR-132 | `projects.create` in `demo/index.ts` | `demo/brains.test.ts` |
| FR-133, FR-134 | `demo/brains.ts` (`FETCH_MS`, `receive_only`) | `demo/brains.test.ts` |
| FR-135, FR-136 | `offerShare`, `decideShare`, `versions` | `demo/shares.test.ts` |
| FR-137, FR-139 | `demo/today.ts` | – |
| FR-138 | `demo/today.ts`, `teamActionEntry` | `demo/team.test.ts` |
| FR-140 | `runRoutine` en de klok in `demo/index.ts` | – |
| FR-141 | `demo/harness.ts` | `demo/harness.test.ts` |
| FR-142 | `demo/personal-connections.ts` | `app/features/settings/personal-connections.test.tsx` |
| FR-143 | `demoFileContent` | `demo/extras.test.ts` |
| FR-144 tot en met FR-146 | `exportUrl`, `desktop`, `feedback`, `latency` in `demo/index.ts` | – |
| FR-147, FR-148 | `planReply`, `runSteps`, `streamText` | – |
| FR-149, FR-150 | `askPermission`, `alwaysAllowed` | – |
| FR-151 tot en met FR-156 | `demo/replies.ts`, `askQuestion`, `offerShare` | `demo/delen.test.ts` |
| FR-157 tot en met FR-160 | `reply`, het herstellen na laden en `revert` in `demo/index.ts` | – |
| FR-161 tot en met FR-164 | `readDemoOptions`, `SWITCHES`, `STORAGE_SWITCHES`, `TODO_SWITCH`, `RESTORE_SWITCH`, `planReply` | `demo/brains.test.ts`, `demo/shares.test.ts`, `demo/team.test.ts` (een deel) |
| FR-165, FR-166 | `save`, `flush`, de controle op `version` | `demo/brains-stored.test.ts` |
| FR-167, FR-168 | `TechnicalGroup` in `app-settings.tsx` | – |
| FR-169, FR-170 | `reset` in `demo/index.ts` | `app/features/brain/share-declined.test.ts` (alleen de afgewezen deelvoorstellen) |
| FR-171 | `readPermission` in `live/engine.ts`; `PermissionCard` in `app/features/chat/interaction-cards.tsx` | `live/engine.test.ts` (het lezen, niet de kaart) |
| FR-172 | `readSession` in `live/engine.ts` | – |
| FR-173 | `chats.send` in `live/index.ts` | – |
| FR-174 | `toChat`, `routineOfChat` in `live/index.ts`; `chatPreview` in `backend/preview.ts` | `backend/preview.test.ts` (de voorproef) |
| FR-175 | `prepare`, `share` in `demo/brains.ts` | `demo/brains.test.ts` (alleen bijwerken van teamkennis die al bij is) |

## 15. Herbouwen: volgorde, afhankelijkheden en valkuilen

### 15.1 Wat er eerst moet zijn

- De server met haar tokens, engine v2 en de regels daaromheen: [engine-en-toegang](../engine-en-toegang/spec.md).
- De routes voor keys en modellen: [litellm-en-keys](../litellm-en-keys/plan.md).
- De shell van de desktop-app met de brug: [desktop-en-verpakking](../desktop-en-verpakking/plan.md).
- De taal en vorm van sloten en fouten: [ontwerpsysteem-en-teksten](../ontwerpsysteem-en-teksten/spec.md).
- Beslis eerst OV-01: komen kleur, klant, links, pinnen, archief en notities op de server? Dat bepaalt `ProjectMeta`, `usage` en
  zoeken in berichten.

De demo heeft hier niets van nodig. Hij kan dus eerst, zodat de schermen kunnen beginnen.

### 15.2 Bouwvolgorde

1. **De typen en de fouten**: `types.ts`, `errors.ts`, `copy/server.ts`. Klaar als elke code een zin heeft.
2. **Kiezen en doorgeven**: `select.ts`, `context.tsx`, `main.tsx`, `app.tsx`. Schrijf meteen een test voor de vier gevallen van
   SC-11.
3. **De demo zonder extra's**: zaad, projecten, sessies, de nagespeelde beurt, opslag met een versie, herstarten.
4. **De querylaag**: sleutels, ververstijden, verversen na een wijziging.
5. **De HTTP-laag**: kopregels, tijdslimiet, foutvorm, wachten op 503. Met tests vóór de rest.
6. **De live-backend**: verbinding, capabilities, wachten op de engine, projecten, sessies, gebeurtenissen.
7. **De gegevens per apparaat**, of de route als OV-01 zo beslist is.
8. **Per functie** eerst de methode in het contract, dan de demo, dan live, dan de capability met haar slot: routines, breinen,
   de dag, connecties, feedback.
9. **De grens** rond teamkennis en eigen online opslag, om beide uitvoeringen heen, met de test die elke route bijhoudt.
10. **De demoschakelaars** bij elke zeldzame toestand die een scherm moet tonen.

### 15.3 Valkuilen van de eerste bouw

| Valkuil | Wat te doen |
|---|---|
| Een server die nog start, lijkt een server zonder functies (BG-02) | Laat de vraag "bestaat dit" onderscheid maken tussen 404 en "nog bezig", en vraag later opnieuw (OV-02) |
| Een onbekende code komt met een technische zin in beeld | Zoek de zin altijd bij de code, met een eigen vangnet; gebruik `Object.hasOwn` |
| Een herhaalde wijziging gebeurt twee keer | Herhaal alleen 503 met een startcode |
| De engine geeft bij elke niet-lege pagina een cursor | Er is alleen een volgende pagina als deze vol was |
| De engine wisselt een veldnaam | Stuur `decision` en `reply` allebei |
| De stroom mist iets terwijl het venster verborgen is | Lees na een run de geschiedenis en laat een peiling meelopen; de engine heeft gelijk |
| Demo en server lopen uit elkaar (`G42`, `G83`, `G92`) | Regels en zinnen in één pakket; geen kopie in de demo |
| De demo belooft functies die de echte app niet heeft (`A69`) | Laat een test bewaken dat sloten in de demo dicht zijn |
| Alleen de schermen verbergen teamkennis | Leg de grens om de backend; neem cache en meldingen mee (`knowledgeKey`) |
| De eerste werkruimte van de shell van OpenWork verschijnt als project (`G41`) | Verberg haar alleen op naam en mapnaam samen |
| De server geeft hoogstens 1.000 bestanden (`G40`) | Lees in pagina's |
| Synchroniseren heet `share` (BG-15) | Kies bij herbouw een andere naam |

### 15.4 Wat de tests als aanvaller bewaken

- Met alles uit: elke route van een team of van een server buiten de computer, ook via een aanroep buiten het scherm om.
- Een server die maar één van de twee waarden noemt, of een oudere server zonder de route.
- `/delen` en `/share` als opdracht, als getypte tekst en als skill.
- Gegevens van het team die nog in de cache staan nadat teamkennis is uitgezet.
- Een link die iets anders opent dan een webpagina.
- Een voorstel dat veranderde nadat de gebruiker het bekeek.
- Een wijziging zonder host-token.

Voeg bij herbouw toe: de vier gevallen van de keuze, het wachten op de engine, opnieuw verbinden, en volle opslag.

### 15.5 Wat je niet overneemt

- De dode onderdelen uit §12.
- `serverMetaStore` zonder een route die bestaat.
- De Nederlandse woorden in de Engelse app.
- Opnames en leden in de demo, zolang OV-06 niet beslist is.
- Een herstart van de demo die maar een deel terugzet, zonder dat te zeggen (OV-04).

## 16. Open werk

| Wat | Soort | Waar |
|---|---|---|
| Een plek op de server voor gegevens van projecten, verbruik en zoeken | **[OPEN]** | OV-01, BG-01, [`ontbrekende-server-routes.md`](../../ontbrekende-server-routes.md) |
| Opnieuw vragen wat de server kan | **[OPEN]** | OV-02, BG-02 |
| Run mode op engine v2 | **[OPEN]** **[NIET GEMETEN]** | OV-03 |
| Herstarten van de demo: ook de breinen, of een andere tekst | **[OPEN]** | OV-04, BG-20 |
| Wat de demo standaard toont, de code voor opnames en leden, adressen in de zoekstap, welke key werkt, Nederlandse woorden | **[OPEN]** | OV-05 tot en met OV-09 |
| Routes die nog niemand gebouwd heeft | **[VOORSTEL]** | OV-10 |
| Een knop als de verbinding bij de start mislukt | niet opgelost | BG-06 |
| Zeggen dat er iets ontbreekt bij een grens of een project dat niet te lezen is | niet opgelost | BG-04, BG-05, BG-07 |
| Een onthouden mislukking alleen wissen bij 404 en opnieuw toetsen als de reden al bekend is, de stroom opnieuw proberen, de vraag over skills vooraan, skills bij een opdracht | niet opgelost | BG-26 tot en met BG-30 |
| Dode onderdelen van het contract weghalen, `share` hernoemen | opruimen | BG-14, BG-15 |
| Tests voor de keuze, de engine, de stroom, de opslag en de rest van het herstarten | ontbreekt | §13 |
| Verouderde documenten bijwerken | documentatie | §12 |
