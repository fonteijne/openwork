# Modellen kiezen: plan zoals gebouwd

Hoe de modellijst, Auto, de sterren, de effort-knop en het standaardmodel gebouwd zijn. Wat het doet en waarom, staat in
[spec.md](spec.md); de nummers `FR-…`, `NFR-…`, `RG-…`, `BG-…`, `K…` en `OV-…` verwijzen daarheen.

| | |
|---|---|
| **Status** | Gebouwd en live, zonder schakelaar. Half gebouwd: het herstel van een routine waarvan het model weg is (`BG-05`) |
| **Peildatum** | 25 december 2026, code gelezen op `986ab2457` |
| **Bouwdocumenten** | [`README.md`](../../README.md) (M1), [`ui-v3.md`](../../ui-v3.md) (V3-8, "De effort-knop", "Alle modellen, sterren"), [`frontend-contract.md`](../../frontend-contract.md), [ModelPicker in het ontwerpsysteem](../../design-system/components/ModelPicker/README.md), [`plan-voorkeursmodellen.md`](../../plan-voorkeursmodellen.md) (vervangen op 18 december 2026) |
| **Architectuur in de kennisbank** | [`litellm-laag`](../../kennisbank/knowledge/architectuur/litellm-laag.md), [`server-hooks`](../../kennisbank/knowledge/architectuur/server-hooks.md), [`engine-v2`](../../kennisbank/knowledge/architectuur/engine-v2.md), [`ui-app`](../../kennisbank/knowledge/architectuur/ui-app.md), [`routines`](../../kennisbank/knowledge/architectuur/routines.md) |

## Hoe je dit leest

- Verwijzingen naar code noemen het bestand en de naam van een functie of constante, geen regelnummer: regels schuiven.
- Afkortingen voor paden:

  | Afkorting | Pad |
  |---|---|
  | `policy/` | `packages/bonzaiwork-policy/` |
  | `litellm/` | `packages/bonzaiwork-litellm/` |
  | `routines/` | `packages/bonzaiwork-routines/` |
  | `brains/` | `packages/bonzaiwork-brains/` |
  | `today/` | `packages/bonzaiwork-today/` |
  | `server/` | `apps/server/src/` (de OpenWork-server, upstream) |
  | `desktop-main/` | `apps/bonzaiwork/desktop-main/` |
  | `scripts/` | `apps/bonzaiwork/scripts/` |
  | `app/` | `apps/bonzaiwork/src/` |

- "Workspace" is in de code een project; ook My agent is een workspace. "Chat" is in de code een sessie.
- "De status" is het antwoord van `GET /bonzaiwork/status` (`AppStatus` in de app). "Stand" is altijd een plek op de schuif van
  Auto of een effort-stand.
- Een effort-stand heet in de code `effort` (app), `variant` (engine) en `reasoning_effort` (LiteLLM). Het is steeds dezelfde
  waarde.
- "Keystand" is `user` (één key per gebruiker) of `workspace` (één key per project).
- "Afgeleid" betekent: het volgt uit de code, maar is niet in een draaiend systeem gezien.
- Er zijn voor dit onderwerp geen hulpmiddelen van de AI, dus ook geen namen in de engine.

## 1. Samenvatting

De server vraagt LiteLLM per key welke modellen er zijn en welke effort-standen ze hebben. Hij geeft de engine alle modellen
van alle keys, en de app per key een lijst met id's. De app rekent daaruit uit wat een project kan kiezen en waar een nieuwe
sessie op start. Dat rekenwerk staat in één bestand met pure functies: `app/backend/models.ts`.

- **`policy/`** kent de zeven standen, de voorkeursmodellen en de vorm van de provider in de engineconfig.
- **`litellm/`** leest de modellen en standen, bewaart ze in het geheugen en geeft de status aan de app.
- **`server/`** (upstream) bewaart het standaardmodel van een project in SQLite en heeft daar twee routes voor.
- **`app/`** heeft één kiezer (`ModelPicker`), de sterren, de keuze per sessie en de eenmalige overgang naar Auto.
- **`routines/`** leest bij elke run het standaardmodel van het project, als de routine geen eigen model heeft.

Auto is geen model en geen provider. Het is een schuif in de app over vier gewone modellen van LiteLLM.

## 2. Technische context

| Onderwerp | Hoe |
|---|---|
| Taal en runtime | TypeScript. De server draait in het hoofdproces van Electron; los en in tests met Bun |
| App | React met Vite (`^6.4.4`), TanStack Query (`^5.96.2`), Zustand (`^5.0.12`), Tailwind (`^4.3.3`) |
| Onderdelen in de kiezer | `@base-ui/react` (`^1.4.1`): `Popover` en `Slider`; pictogrammen uit `lucide-react` (`^0.577.0`) |
| Engine | OpenCode v2, versie 2.2.6. Nodig: `variants` per model, een `variant` bij het maken van een sessie en bij het wisselen van model |
| LiteLLM | `GET /v1/models` en `GET /model_group/info` |
| Opslag | SQLite van de server voor het standaardmodel; `localStorage` van de app voor sterren, de keuze per sessie en de overgang; de rest in het geheugen |
| Testen | Bun voor de pakketten en de server; Vitest (`^5.0.5`) met happy-dom voor de app; een e2e met de echte engine en een nagemaakte LiteLLM |
| Platformen | macOS, Windows, Linux. Geen code per platform |

## 3. Toets aan de harde eisen

De eisen staan in [`harde-eisen.md`](../../kennisbank/knowledge/eisen/harde-eisen.md).

| Eis | Hoe dit onderwerp eraan voldoet |
|---|---|
| E1 Zelfstandige app | Niets extra te installeren |
| E2 Eigen UI | De kiezer en alle schermen staan in `app/`. De modelkiezer van OpenWork (`apps/app`) wordt niet gebruikt |
| E3 Upstream mergebaar | Het standaardmodel per project is een bestaande functie van OpenWork en is niet gewijzigd. Nieuw in de server is alleen de methode `workspaceDefaultModel` in `server/downstream-hooks.ts`; dat bestand staat in `PATCHES.md` |
| E4 LiteLLM enige provider | Elk model komt uit LiteLLM, en elke keuze gaat weg met provider `litellm`. Een routine negeert een standaardmodel van een andere aanbieder |
| E5 Virtual keys | De app en de engine zien alleen id's en standen, nooit een key. Zie [litellm-en-keys](../litellm-en-keys/plan.md) |
| E6 Geen OpenWork-cloud | Geen catalogus van internet: `OPENCODE_MODELS_URL` wijst naar een adres op het eigen apparaat, en dat leest engine v2. `OPENCODE_DISABLE_MODELS_FETCH` werkt alleen voor engine v1 |
| E7 Geen code uit `/ee` | Voldoet |
| Gouden regel (importeren, niet aanpassen) | Voldoet, met de uitzondering bij E3 |
| `AGENTS.md`: zichtbaar gedrag achter een schakelaar | **Wijkt af.** Auto, sterren, effort en de overgang hebben geen schakelaar (`NFR-11`). Een vastgelegde reden is niet gevonden |

## 4. Architectuur

### 4.1 Het schema

```
LiteLLM                               build.env (voorkeursmodellen, standaardmodel)
  ^  GET /v1/models                      |
  |  GET /model_group/info               v
litellm/server-hooks.ts  <---- policy/index.ts (standen, provider, instellingen)
  |            |
  | provider   | GET /bonzaiwork/status           server/workspace-default-model.ts
  | + variants | POST /bonzaiwork/models/refresh    (runtime.sqlite)
  v            v                                     ^            ^
engine v2    app/backend/live/index.ts --------------+            | workspaceDefaultModel
  ^            |  AppStatus, Project.defaultModel                 |
  |            v                                          routines/routines.ts
  |          app/backend/models.ts (pure regels)                  |
  |            v                                                  |
  |          ModelPicker, schermen <--> localStorage              |
  +---- POST /api/session, /model, /prompt -----------------------+
```

### 4.2 De onderdelen

| Onderdeel | Doet | Roept aan | Wordt aangeroepen door |
|---|---|---|---|
| `policy/src/index.ts` | Standen, voorkeursmodellen, vorm van de provider | niets | `litellm/`, `app/`, `desktop-main/`, `scripts/` |
| `litellm/src/proxy.ts` › `listLiteLLMModels`, `listLiteLLMEfforts` | Lezen bij LiteLLM met één key | LiteLLM | `litellm/src/server-hooks.ts` |
| `litellm/src/server-hooks.ts` › `refresh`, `status` | Modellen per key bewaren, provider schrijven, de status geven | `proxy.ts`, de host | start, key-routes, "Check again", de app |
| `server/workspace-default-model.ts` | Standaardmodel lezen en schrijven | SQLite | de twee routes, `server/downstream-hooks.ts` |
| `app/backend/live/index.ts` | Vertaalt routes naar `AppStatus` en `Project`; zet één keer over naar Auto | server | `app/backend/queries.ts` en schermen |
| `app/backend/live/engine.ts` | Model en stand van een sessie | engine | `app/backend/live/index.ts` |
| `app/backend/models.ts` | Alle regels over kiezen, zonder toestand | niets | elk scherm met een model, demo en live |
| `app/features/chat/model-picker.tsx` | De pil en het venster | `models.ts`, `starred-models.ts` | `composer.tsx`, `settings/models.tsx` |
| `routines/src/routines.ts` › `runModel` | Model van een run | de host | elke run |

### 4.3 Drie lagen van "welke modellen"

De app houdt drie lijsten uit elkaar. Verwissel ze niet.

| Lijst | Functie | Gebruikt voor |
|---|---|---|
| Alles wat de key biedt | `projectModels(status, project)` | De lijst die de kiezer krijgt, namen |
| Wat te kiezen is | `choosableModels(models)`: zonder de vier van Auto als er een ontbreekt | Startmodel, "Try another model", de keuzelijst van een routine |
| Wat er in het venster los staat | de lijst zonder de vier van Auto (`isAutoModel`) | De rijen onder Auto |

De kiezer krijgt met opzet de volle lijst. Alleen zo weet hij welke van de vier ontbreken en kan hij dat zeggen.

De telling bij "Models" (FR-078) gebruikt de ruwe lijst met id's van de key (`project.key.models` of `status.user.models`), niet
`projectModels`.

### 4.4 Eén keuze, vier vormen

| Plek | Vorm | Geen stand |
|---|---|---|
| App (`ModelChoice`) | `{ id, effort }` | `effort: null` |
| Route van het standaardmodel | `{ providerID, modelID, variant? }` | `variant` ontbreekt |
| Engine, sessie maken | `{ providerID, id, variant? }` | `variant` ontbreekt |
| Engine, model wisselen | `{ providerID, id, variant }` | `variant: "default"`, want weglaten laat de oude stand niet vervallen |

De route van het standaardmodel zegt `modelID`, de engine zegt `id`. `runModel` vertaalt van de ene naar de andere.

## 5. Opslag en schijfindeling

### 5.1 Op de server

**Modellen per key.** Alleen in het geheugen van `createServerHooks`: `models` (alle modellen, op id), `modelsByScope`
(per gebruiker of workspace een lijst id's) en `lastError`. Na een herstart is dit leeg tot de eerste leesronde klaar is.

**De provider in de engineconfig.** `liteLLMProviderEntry` maakt deze vorm; `updateEngineProviders` schrijft hem in de
runtimeconfig van de server.

```json
{
  "npm": "@ai-sdk/openai-compatible",
  "name": "LiteLLM",
  "options": { "baseURL": "http://127.0.0.1:4096/bonzaiwork/litellm/v1", "apiKey": "<lokaal token>" },
  "models": {
    "model-a": {
      "name": "model-a",
      "variants": { "low": { "reasoningEffort": "low" }, "high": { "reasoningEffort": "high" } }
    },
    "model-b": { "name": "model-b", "variants": {} }
  }
}
```

Een model zonder standen heeft `variants: {}`. Weglaten mag niet: dan verzint de engine zelf standen (FR-012).

**Het standaardmodel van een project.** Tabel `workspace_default_models` in `runtime.sqlite` (in de configmap van de server,
of het pad uit `OPENWORK_RUNTIME_DB`).

| Kolom | Type | Inhoud |
|---|---|---|
| `workspace_id` | `TEXT PRIMARY KEY` | Id van het project |
| `model_json` | `TEXT NOT NULL` | `{"providerID":"litellm","modelID":"model-a","variant":"high"}`, of `null` |
| `updated_at` | `INTEGER NOT NULL` | Tijd in milliseconden |

Lezen maakt het bestand nooit aan. Onleesbare JSON telt als geen standaardmodel.

**Het model van een routine en van de rondes.** `model` in de opslag van een routine is een id of `null`
([routines](../routines/spec.md)). `settings.model` in `today.json` is het model van de drie rondes
([agent-rondes](../agent-rondes/spec.md)).

### 5.2 Op het apparaat (`localStorage`)

| Sleutel | Vorm | Voorbeeld | Geschreven door |
|---|---|---|---|
| `bonzaiwork.starred-models.v1` | lijst van id's; afwezig betekent "nooit gewijzigd" | `["model-a","model-b"]` | `useStarredModels` › `toggle` |
| `bonzaiwork.session-choice.v1.<sessie>` | `{ model: { id, effort } }`; oude vorm: `{ model: "<id>", agent? }` | `{"model":{"id":"model-a","effort":"high"}}` | `choose` in `chat-view.tsx` |
| `bonzaiwork.moved-to-auto.v1` | lijst van project-id's | `["ws_0123456789ab"]` | `moveToAutoOnce` |
| `bonzaiwork.meta.v1.<scope>` | projectgegevens; het oude veld `allowedModels` wordt eruit gehaald | – | `withoutModelLists` in `live/meta.ts` |

Lezen en schrijven gaan via `app/lib/storage.ts` (`readLocal`, `writeLocal`, `readLocalJson`, `writeLocalJson`). Die geven
nooit een fout, ook niet als de opslag vol of uitgeschakeld is.

### 5.3 In de build

`build-config.json` naast de bundel van Electron heeft altijd deze twee velden, naast `litellmBaseUrl`, `keyMode` en
`suggestedConnections`:

| Veld | Vorm |
|---|---|
| `defaultModel` | een id, of `null` als `BONZAIWORK_DEFAULT_MODEL` niet gezet is |
| `preferredModels` | de lijst van het moment van bouwen: niet gezet is de vijf van `PREFERRED_MODEL_IDS`, leeg is `[]` |

`desktop-main/main.ts` zet er bij het starten `BONZAIWORK_DEFAULT_MODEL` (alleen als er een id is) en
`BONZAIWORK_PREFERRED_MODELS` van. Alleen een ouder bestand zonder `preferredModels` laat de server de ingebouwde lijst
gebruiken.

## 6. Levensloop

### 6.1 Start van de server

1. `desktop-main/main.ts` leest `build-config.json` en zet elke instelling als omgevingsvariabele, alleen waar nog niets of
   een lege waarde staat (`process.env[name]?.trim() || value`).
2. `readSettings` leest `defaultModel` en `preferredModels`.
3. `start` van de hooks doet een leesronde (6.2). Daarna gaan de routes open, ook als de ronde mislukte.
4. De engine start met de provider en alle modellen in zijn config.

### 6.2 Een leesronde (`refresh`)

Aanroepers: de start, koppelen, ontkoppelen en "Check again". Rondes lopen na elkaar.

1. `lastError` gaat op `null`. De keys worden gelezen: één van de gebruiker, of één per workspace.
2. Elke verschillende key komt één keer aan de beurt, na elkaar. Per key gaan `GET /v1/models` en `GET /model_group/info`
   tegelijk weg.
3. Mislukt `/v1/models`, dan heeft die key geen modellen en komt de fout zonder key in `lastError`.
4. Mislukt `/model_group/info`, dan blijven de modellen, zonder standen. Logregel "LiteLLM gave no reasoning levels".
5. `reasoningEfforts` houdt alleen de zeven bekende standen over, elk één keer, in vaste volgorde.
6. De lijst van alle keys samen wordt op id gesorteerd (`localeCompare`). Biedt een tweede key hetzelfde model, dan gelden
   de standen van de laatst gelezen key.
7. Mag de server alleen lezen, dan stopt het hier.
8. De provider wordt geschreven. Alleen als er iets veranderde, laadt de engine opnieuw (`reloadEngineProviders`).
9. De OpenWork-server vertaalt de provider naar de config van engine v2 (`server/managed-opencode-v2.ts`).
   `nativeModelVariants` maakt van het object `variants` een lijst: `{ "id": "low", "settings": { "reasoningEffort": "low" } }`.
   Er gaat alleen een lijst mee als de sleutel `variants` er is (of als het model `reasoning: false` heeft); zonder sleutel leidt
   de engine zelf standen af. Dit is bestaand gedrag van OpenWork, en de reden voor `variants: {}`.

De vorige lijst wordt vervangen, ook door een lege (`BG-03`).

### 6.3 De app leest de status

1. `readStatus` in `live/index.ts` maakt van het antwoord een `AppStatus`. Namen komen uit `modelDisplayName`: "Auto ·
   Executor" en zo verder, en anders het id.
2. `reasoningEfforts` filtert de standen nog een keer. `lastError` wordt niet gelezen.
3. De modellen van een project zitten in `Project.key.models`. In de keystand `user` gelden die van `AppStatus.user`.

### 6.4 De projecten lezen, en één keer over naar Auto

1. `projects.list` haalt tegelijk de workspaces, de status en de gegevens van het apparaat. Daarna per project
   `GET /workspace/:id/default-model`. Een fout daarbij telt als geen standaardmodel (`BG-12`).
2. Bij de eerste keer laden haalt `withoutModelLists` het oude `allowedModels` weg en schrijft de rest terug.
3. `moveToAutoOnce` gaat elk project langs dat nog niet in `bonzaiwork.moved-to-auto.v1` staat:

   | Toestand | Gevolg |
   |---|---|
   | De key biedt nog niets | Niets doen; volgende keer weer |
   | De key biedt de vier niet | Afgehandeld |
   | Het project staat op iets anders dan `formerAutomaticModel(status)` | Afgehandeld |
   | Geen standaardmodel, of nog de oude automatische keuze | `PUT` met Auto · Executor, daarna afgehandeld |
   | Die `PUT` mislukt | Niet afgehandeld; volgende keer weer |

4. De lijst met afgehandelde projecten wordt één keer aan het eind geschreven, en alleen als ze groeide.

### 6.5 Het startmodel bepalen (`startModel`)

Over de te kiezen modellen van het project, in deze volgorde:

1. het standaardmodel van het project, als het erin zit (`fitChoice`, met zijn stand of de beginstand);
2. Auto · Executor (`autoChoice`);
3. het standaardmodel van de build, als het erin zit;
4. het eerste model van de lijst;
5. anders `null`: geen sessie mogelijk.

`startEffort` geeft de beginstand: `medium` als het model die heeft, anders `levels[floor((n - 1) / 2)]`, en `null` bij minder
dan twee standen of een model van Auto.

### 6.6 Een nieuwe sessie

1. `useStartModel(project)` toont het startmodel op de pil. Een keuze staat in de toestand van het scherm, samen met het id
   van het project. Bij een ander project telt ze niet mee; ze wordt pas vervangen door een volgende keuze, dus terug bij het
   eerste project geldt ze weer.
2. `startSession` maakt de sessie met `chats.create(projectId, { model })`. Dat wordt `POST /api/session` met de `variant`.
3. Het eerste bericht gaat met hetzelfde model weg via `chats.send`.
4. Mislukt het maken, dan opent er niets en blijft de tekst staan. Mislukt het versturen, dan staat de tekst in de sessie
   klaar en heeft de melding ("Your message was not sent. <reden>") de knop "Resend" (`copy.chat.resend`), die dezelfde tekst en
   bijlagen opnieuw stuurt, met hetzelfde model (`sendFirstMessage`).

### 6.7 Versturen in een bestaande sessie

1. `chat-view.tsx` bepaalt het model: de keuze op dit apparaat als de key het biedt (`effectiveChoice`); anders dat van de
   sessie, passend gemaakt met `fitChoice`, of ongewijzigd als de key het niet biedt; anders het startmodel.
2. `chats.send` doet na elkaar: bijlagen uploaden, breinen klaarzetten, `POST …/model` (`setModel`), de agent zetten en het
   bericht of commando sturen. Het model wordt dus bij elk bericht opnieuw gezet.
3. Een bericht in de wachtrij gebruikt het model van het moment waarop het weggaat.
4. Weigert LiteLLM het model, dan leest `readChatError` de fout in vaste volgorde, op de tekst in kleine letters en de status:

   | Volgorde | Voorwaarde | Oorzaak |
   |---|---|---|
   | 1 | `key_missing` of `no key` in de tekst | `key_missing` |
   | 2 | `budget` | `budget_exceeded` |
   | 3 | 401, 403, `key_rejected`, `invalid api key` of `authentication` | `key_rejected` |
   | 4 | 429 of `rate limit` | `rate_limited` |
   | 5 | `model`, samen met 400, 404, `not found` of `invalid model` | `model_unavailable` |
   | 6 | 502, 503, 504, `litellm_unreachable`, `econnrefused` of `fetch failed` | `litellm_unreachable` |
   | 7 | al het andere | `unknown` |

   De sessie blijft op haar model. De proxy geeft de status van LiteLLM ongewijzigd door; een 401 of 403 op een model heet dus
   `key_rejected` (FR-108).
5. "Retry" in de sessie (`retryTurn`) draait terug tot aan de vraag en roept dezelfde `send` aan, dus met het model van de pil
   (FR-102). Bij `model_unavailable` zet `onErrorAction` alleen de cursor in het invoervak.

### 6.8 "Try another model" (`rerunTurn`)

1. Niets doen als er geen vraag bij de beurt is, het gekozen model niet in de lijst van de key staat, of de vraag een
   deelcommando was terwijl teamkennis uit staat (FR-065).
2. `chats.fork` maakt een kopie van de sessie tot aan de vraag.
3. De app zet de kopie in haar lijst en stuurt daar alleen de tekst van de vraag, op `choiceOf(gekozen model)` en met dezelfde
   agent. Bijlagen, commando en skills gaan niet mee (`BG-10`).
4. Daarna ververst ze de sessies, meldt "Started again in a copy" en opent de kopie.
5. Bij een fout blijft de gebruiker waar hij was. Een kopie die al bestond, blijft staan (`RG-20`).

Geen van beide manieren om te kopiëren (deze, en `fork` in `chat-view.tsx` voor een gewone kopie) schrijft
`bonzaiwork.session-choice.v1.<sessie>` voor de nieuwe sessie. Een gewone kopie volgt dus het model van de engine (`RG-21`).

### 6.9 Het standaardmodel wijzigen

1. Elke keuze of verschuiving roept `save` in `ModelsSection` aan. Een plaatselijke `pending` laat de schuif direct bewegen.
2. `projects.setDefaultModel` doet de `PUT` en leest het project opnieuw. Daarna ververst de app `["projects"]`.
3. Bij een fout vervalt `pending`, komt er een melding, en toont de kiezer weer wat bewaard is.
4. Er is geen wachttijd of samenvoeging van snelle wijzigingen (`RG-18`).

### 6.10 Een run van een routine

1. `runModel`: heeft de routine een eigen model, dan dat, zonder `variant`.
2. Anders het bewaarde standaardmodel van het project, met zijn `variant`, als de aanbieder `litellm` is.
3. Anders `null`: er gaat geen `model` mee en de engine kiest (`BG-06`).
4. `POST /api/session` en daarna de opdracht. Of het model er is, controleert niemand. Een geweigerd model geeft een mislukte
   run, en de routine blijft actief (`BG-05`).

### 6.11 Dromen en de rondes

- `dreamSpec` geeft de routine `DREAM_MODEL` mee. `ensureSystem` maakt haar daarmee aan, en laat bij later bijwerken het
  model staan dat de gebruiker koos. Staat dromen uit, dan haalt `reconcile` de routine weg met `removeSystem`; een routine die de
  gebruiker verwijderde, maakt `reconcile` opnieuw. In beide gevallen begint ze weer op `DREAM_MODEL` (FR-090).
- De drie rondes krijgen `settings.model`. Een wijziging daarvan zet alle drie met `setSystemModel("agent.", model)`, ook een
  ronde die op de pagina Routines een ander model kreeg (`RG-19`).
- Voor `runModel` (6.10) zijn het gewone routines met My agent als `workspaceId`. Kiest de gebruiker in `routine-editor.tsx`
  "Default model" (`__default`), dan wordt `model` `null` en volgt de run `workspaceDefaultModel` van My agent, met `variant`.
  `ensureSystem` laat ook die `null` staan (FR-119).

### 6.12 Een project maken

1. `create` in `project-form.tsx` geeft `startModel(status.data, null)` mee als standaardmodel. `createWorkspaceAt` bewaart het;
   mislukt dat, dan gaat het maken door (FR-076).
2. Bij de eerste start maakt `ensurePersonalBrain` (`first-start.ts`) eerst My agent, ook met `startModel(status.data, null)`.
   `status.data` is dan nog de status van vóór het koppelen, ook bij keystand `user`, waar de key net daarvoor gekoppeld is. Bij
   keystand `workspace` wordt de key pas na het maken gekoppeld. Het standaardmodel is dus `null` en er wordt niets bewaard.
3. `moveToAutoOnce` (6.4) vult het bij het eerstvolgende lezen van de projecten waarin de key modellen biedt, als de vier van Auto
   erbij zijn (FR-110). Dit is geen restje voor oude projecten: elke nieuwe installatie leunt erop.

## 7. Contracten

### 7.1 Routes

| Methode en pad | Wie mag | Invoer | Uitvoer | Fouten |
|---|---|---|---|---|
| `GET /bonzaiwork/status` | clienttoken | – | De status, 7.2 | 503 `starting` |
| `POST /bonzaiwork/models/refresh` | clienttoken | – | De status na de ronde | 503 `starting`. Een mislukte lezing bij LiteLLM is geen fout van de route |
| `GET /workspace/:id/default-model` | clienttoken | – | `{ model, updatedAt }`, beide `null` als er niets bewaard is | 404 `workspace_not_found`; 403 `workspace_unauthorized` |
| `PUT /workspace/:id/default-model` | clienttoken met rol `collaborator` of hoger; server niet alleen-lezen | `{ "model": { "providerID", "modelID", "variant"? } }` of `{ "model": null }` | `{ model, updatedAt }` | 400 `invalid_payload`; 403 `forbidden` bij een te lage rol, `read_only` of `workspace_unauthorized`; 404 `workspace_not_found` |
| `PUT /bonzaiwork/today/settings` | hosttoken | onder meer `model` | de instellingen | Zie [agent-rondes](../agent-rondes/spec.md) |

- `providerID`, `modelID` en `variant` zijn elk 1 tot en met 200 tekens na het weghalen van spaties aan de randen.
- De tekst bij `invalid_payload` is "model must be null or { providerID, modelID, variant? } with non-empty strings".
- De tekst bij `starting` is "BonzaiWork is still starting."
- De routes die een key koppelen of ontkoppelen, starten ook een leesronde. Ze staan in
  [litellm-en-keys](../litellm-en-keys/plan.md).

### 7.2 De status (`AppStatus`)

Het antwoord van de server; de app maakt er haar `AppStatus` van (6.3).

```json
{
  "provider": "litellm",
  "litellmBaseUrl": "https://litellm.example.test",
  "keyMode": "workspace",
  "keyStorePersistent": true,
  "user": { "hasKey": false, "keyHint": null, "models": [] },
  "workspaces": [{ "id": "ws_0123456789ab", "hasKey": true, "keyHint": "…0001", "models": ["model-a", "model-b"] }],
  "models": [{ "id": "model-a", "efforts": ["low", "medium", "high"] }, { "id": "model-b", "efforts": [] }],
  "defaultModel": "model-a",
  "preferredModels": ["model-a"],
  "lastError": null
}
```

- `defaultModel` komt uit `pickDefaultModel`: het model van de build als een van de keys het biedt, anders het eerste, anders
  `null`. Het kijkt naar alle keys samen. De app toetst het daarna aan het project.
- `preferredModels` is ongefilterd en houdt de volgorde van de build.

### 7.3 LiteLLM

| Verzoek | Gelezen velden | Genegeerd |
|---|---|---|
| `GET /v1/models` | `data[].id`, niet leeg | De rest, ook een naam |
| `GET /model_group/info` | `data[].model_group`, `data[].supported_reasoning_efforts` (`null` en `[]` betekenen geen standen) | De rest |

Beide met `Authorization: Bearer <key>`, `Accept: application/json` en `redirect: "error"`.

Er wordt niet op soort model gefilterd. Elk id uit `/v1/models` wordt een model in de status, in de app en in de engine, ook
dat van een transcriptie- of embeddingmodel. `choosableModels` laat alleen de vier van Auto weg als er een ontbreekt (`BG-17`).

### 7.4 De engine

| Verzoek | Body |
|---|---|
| `POST /api/session` | `{ model: { providerID: "litellm", id, variant? }, title?, location: { directory } }` |
| `POST /api/session/:id/model` | `{ model: { providerID: "litellm", id, variant } }`, met `variant: "default"` voor geen stand |
| `POST /api/session/:id/fork` | `{ before }`, het bericht vanaf waar de kopie stopt |

Bij het lezen van een sessie accepteert `readSession` zowel `id` als `modelID`. `variant` telt alleen als het een van de zeven
standen is; `default` wordt `null`. De engine zet de stand als `reasoning_effort` op het verzoek, en de proxy laat de body
onaangeroerd.

### 7.5 Pure functies: `app/backend/models.ts`

| Functie | Uitkomst |
|---|---|
| `projectModels(status, project)` | Modellen van de key; zonder project die van de gebruiker, of bij één key per project alle |
| `BONZAI_STEPS`, `AUTO_START_STEP` | De vier id's in volgorde; `0` |
| `isAutoModel(id)` | Is het id een van de vier, of eindigt het op `/` en een van de vier |
| `bonzaiModels(models)` | De vier in volgorde, of `null` als er een ontbreekt |
| `choosableModels(models)` | Alles, of zonder de vier als ze niet volledig zijn |
| `missingSteps(models)` | De plekken die ontbreken |
| `modelDisplayName(id, name)`, `autoName(label)` | "Auto · <stand>" of de naam |
| `dialLevels(model)` | De standen; leeg bij minder dan twee of bij Auto |
| `startEffort(model)`, `choiceOf(model)` | De beginstand; het model met zijn beginstand |
| `fitChoice(models, choice)` | De keuze zoals ze nu geldt, of `null` als het model er niet is |
| `choiceForId(models, id)` | Als `fitChoice`, maar houdt een onbekend id zonder stand |
| `autoChoice(models)`, `startModel(status, project)` | Auto · Executor of `null`; de volgorde van 6.5 |
| `starredFirst(models, starred)` | Gesterde eerst, elk deel in de volgorde van de lijst |
| `formerAutomaticModel(status)` | De keuze die de app vroeger zelf maakte; alleen voor 6.4 |

### 7.6 De backend-interface van de app (`app/backend/types.ts`)

| Methode of veld | Vorm |
|---|---|
| `status()` | `AppStatus` met `models: Model[]`, `user: KeyState`, `defaultModel`, `preferredModels`, `keyMode`, `readOnly` |
| `keys.refreshModels()` | `AppStatus`, na een nieuwe leesronde |
| `projects.list()` | `Project[]`, elk met `key.models` en `defaultModel: ModelChoice \| null` |
| `projects.create(input)`, `projects.createPersonal(input)` | `input.defaultModel: ModelChoice \| null` |
| `projects.setDefaultModel(projectId, choice)` | `choice: ModelChoice \| null`; geeft het project terug |
| `chats.create(projectId, { model, title? })` | `model: ModelChoice` |
| `chats.send(…, { model, … })` | `model: ModelChoice` |
| `Chat.model`, `Message.model` | `ModelChoice \| null`; het id als tekst |
| `routines.create(input)`, `routines.update(id, patch)` | `model: string \| null`; `null` is "Default model" |

`Model` is `{ id, name, efforts: Effort[] }`, `ModelChoice` is `{ id, effort: Effort | null }` en `KeyState` is
`{ hasKey, keyHint, models: string[] }`.

### 7.7 De host voor pakketten

`workspaceDefaultModel(workspaceId)` geeft `{ providerID, modelID, variant? }` of `null`. `routines/` typeert de methode als
optioneel en behandelt een fout als `null`.

### 7.8 Gebeurtenissen

Er is geen eigen gebeurtenis als de modellijst of een standaardmodel verandert. De app ververst haar eigen gegevens na een
handeling en verder op tijd (§8). Een sessie die van model wisselt, komt mee met het gewone verversen van sessies.

## 8. Achtergrondwerk en tijden

Er is geen timer, geen interval en geen controle op de achtergrond. De modellijst verandert alleen op de momenten in 6.2.

**Tijden**

| Wat | Waarde | Naam en bestand |
|---|---|---|
| Wachten op de start van de hooks | 30 000 ms, dan 503 | `whenStarted`, zonder eigen constante, `litellm/src/server-hooks.ts` |
| Verzoeken naar LiteLLM om modellen en standen | **geen grens, geen herhaling** | `getWithKey`, `litellm/src/proxy.ts` (`BG-04`) |
| "Check again" | 60 000 ms | `refreshModels`, `app/backend/live/index.ts` |
| Gewoon verzoek van de app, ook het standaardmodel | 30 000 ms | standaard van `timeoutMs`, `app/backend/live/http.ts` |
| Verzoek van de server aan de engine, ook bij een run | 60 000 ms | `engineRequest`, `server/downstream-hooks.ts` |
| Status vers | 30 000 ms | `useStatus`, `app/backend/queries.ts` |
| Projecten vers | 15 000 ms | `useProjects`, zelfde bestand |
| Lezen mislukt | één herhaling; ook opnieuw bij terugkeer naar het venster | standaard van `QueryClient`, `app/main.tsx` |
| Overgang naar Auto mislukt | opnieuw bij de volgende keer dat de projecten gelezen worden | `moveToAutoOnce`, `app/backend/live/index.ts` |
| Dromen | 3 uur 's nachts | `DREAM_HOUR`, `brains/src/dream.ts` ([dromen](../dromen/spec.md)) |
| "Check again" in de demo | 700 ms | `refreshModels`, `app/backend/demo/index.ts` |

Dat de app de status opnieuw leest, laat de server niet opnieuw bij LiteLLM vragen. Alleen "Check again", een andere key of een
herstart doet dat.

**Grenzen**

| Wat | Waarde | Naam en bestand |
|---|---|---|
| Model-id, aanbieder en stand van een standaardmodel | elk 1 tot en met 200 tekens | `modelPart`, `server/workspace-default-model.ts` |
| "Model for rounds" | 120 tekens: de server kapt stil af. Regeleinden worden spaties, en leeg wordt `DEFAULT_SETTINGS.model` | `readSettings`, `today/src/read.ts` |
| Foutantwoord van LiteLLM dat gelezen wordt | 65 536 bytes | `ERROR_BODY_LIMIT`, `litellm/src/proxy.ts` |
| Standen voor een knop | minstens 2 | `dialLevels`, `app/backend/models.ts` |
| Aantal modellen, sterren, onthouden keuzes per sessie | geen grens | – |

**Maten en beweging van de kiezer** (`app/features/chat/model-picker.tsx`)

| Wat | Waarde |
|---|---|
| Pil | 32 px hoog; stip 7 px; naam hoogstens 160 px |
| Stand van de pil weg | werkvlak van 440 px of smaller; minder ruimte in de pil bij 520 px of smaller |
| Pil uit | doorzichtigheid 0,45 |
| Venster | 304 px breed, hoeken 16 px, 10 px van de pil, 8 px van de rand, met de rechterrand gelijk aan die van de pil (`align="end"`) |
| Openen | 240 ms, `cubic-bezier(0.2, 1.08, 0.3, 1)`; geen beweging bij `motion-reduce` |
| Lijst | hoogstens 296 px hoog |
| Schuif | greep 32 px, stippen 5 px, beweging 260 ms |

## 9. De app

### 9.1 De kiezer (`ModelPicker`)

Invoer: `models` (alles wat de key biedt), `value` (`ModelChoice` of `null`), `onChange`, `disabled`, `testId` (standaard
`composer-model`). Eigen toestand: open of dicht, hoofdscherm of lijst (gezet bij elk openen), en `lastStep`, de onthouden
stand van Auto. Die krijgt haar beginwaarde als de kiezer op het scherm komt (de stand van `value`, anders `AUTO_START_STEP`) en
wijzigt daarna alleen bij het verschuiven van de Auto-schuif, niet als `value` van buiten verandert (FR-043).

| Onderdeel | Toont en doet |
|---|---|
| De pil | Stip, naam, stand, pijltje. Zonder keuze "Models". Een onbekend model als kaal id |
| Hoofdscherm | Naam en stand als knop naar de lijst, de zin over de stand, en `StopSlider` of "This model has no effort levels to choose from." |
| `StopSlider` | `Slider` van Base UI met stappen van 1. Leest de naam van de plek voor (`getAriaValueText`). De greep gloeit sterker naar rechts |
| `ModelList` | "Back", zoekveld met de cursor, Auto of de reden waarom niet, een lijn, de andere modellen met ster. Bij zoeken zijn Auto en de lijn weg; spaties aan de randen van de zoektekst tellen niet. Testid's: `model-picker` voor het venster, `model-picker-auto` voor de rij van Auto |
| `ModelRow` | Twee knoppen naast elkaar: kiezen en ster. De ster van een niet-gesterd model is alleen te zien bij aanwijzen, focus of een aanraakscherm |

| Toestand | Wat er gebeurt |
|---|---|
| Geen modellen | De composer toont geen pil |
| Alleen een deel van Auto | Pil "Models"; lijst met alleen Auto, grijs met de reden |
| Niets gevonden | "No models found" |
| Laden | Zolang de status niet geladen is, zijn er geen modellen en dus geen pil. Er is geen skelet |
| Uit | `disabled`: het invoervak is geblokkeerd, of er wacht een toestemming of vraag |

Een hoek die blijft bestaan: krijgt de kiezer een model met standen maar zonder gekozen stand, dan staat de greep op de
eerste plek terwijl de zin zegt dat er geen standen zijn. De aanroepers passen een bewaarde keuze eerst met `fitChoice` aan. Een
verse keuze op een invoervak voor een nieuwe sessie (`useStartModel`) en de tijdelijke `pending` in de instellingen niet; die
komen uit de kiezer zelf en kunnen alleen na een verversing van de modellen niet meer passen (afgeleid; vergelijk `RG-12`).

### 9.2 Waar de kiezer en de namen staan

| Scherm | Bestand | Wat |
|---|---|---|
| Sessie | `app/features/chat/chat-view.tsx`, `composer.tsx` | Pil; wijziging naar `localStorage` |
| Voor jou | `app/features/home/home-composer.tsx` | Pil met het startmodel van het gekozen project |
| New session | `app/features/sessions/new-session-page.tsx` | Zelfde |
| Projectpagina | `app/features/chat/project-home.tsx` | Zelfde |
| Projectinstellingen, "Agent" | `app/features/settings/models.tsx` › `ModelsSection`, in `group-agent.tsx` | Rij "Default model", testid `settings-default-model` |
| "Access" of app-instellingen | `models.tsx` › `KeyModelsRow`, in `group-toegang.tsx` en `app-settings.tsx` | Aantal en "Check again", testid `settings-key-models` |
| Overzicht van de instellingen | `app/features/settings/overview.tsx` | Startmodel met stand als tekst |
| Onder een beurt | `app/features/chat/turn-result.tsx` › `TurnFooter` | "Try another model" |
| Session info | `app/features/chat/session-info.tsx` | "Model": naam met stand, of "—" |
| Routine-editor | `app/features/routines/routine-editor.tsx` | Keuzelijst in "More options"; die staat open als de routine een eigen model of teamkennis (`brains`) heeft, of het model onbekend is. De waarde `__default` staat voor `null` |
| Routines | `app/features/routines/routines-page.tsx` | Modelnaam; herstel `routine-fix-model` bij een verdwenen model alleen in de demo (`BG-05`) |
| Aandacht op Voor jou | `app/features/home/attention-cards.tsx` | "Choose another model" en "Retry" |
| Instellingen van de agent | `app/features/today/agent-settings.tsx` | "Model for rounds", vrije tekst, testid `agent-model` |
| Dromen | `app/features/brain/dreaming-settings.tsx` | "Time and model" met het kale id |

Zonder kiezer, maar met het startmodel: `app/features/shell/command-palette.tsx`, `app/features/brain/start-chat.ts`,
`app/features/recordings/recording-detail-page.tsx` en `app/features/today/today-sections.tsx`. Bij het maken van een project:
`app/features/projects/project-form.tsx` en `app/features/onboarding/first-start.ts`, met `startModel(status, null)`.

### 9.3 Leeg, laden, fout en op slot

| Plek | Leeg | Fout | Op slot |
|---|---|---|---|
| Invoervak | Geen pil; versturen kan niet zonder model | De beurt zegt "This model is not available for this Bonzai Key"; de knop zet de cursor in het invoervak | Alleen een ontbrekende key blokkeert (`blocked.tsx`) |
| "Default model" | Tekst: het bewaarde model, "No Bonzai Key" of "This Bonzai Key does not offer any models yet" | Melding; de kiezer springt terug | Alleen-lezen: kiezer uit |
| "Models" bij een key | "This Bonzai Key does not offer any models yet" | Melding als de route faalt. Een fout van LiteLLM ziet de gebruiker niet (`BG-03`) | Knop uit zolang hij bezig is |
| Zoekvenster | De regel om een sessie te starten staat uit en toont `copy.shell.status.locked` ("No Bonzai Key"), zonder model en ook zonder key (`intentLocked`) | – | – |
| Opname | Knop uit met de reden `copy/global.ts` › `startSessionNeedsModel` ("This project has no model yet: choose one in the project settings under Agent") | – | Zie [opnames](../opnames/spec.md) |

Er is geen capability voor dit onderwerp. "Alleen-lezen" betekent in de app: er is geen hosttoken
(`readOnly = !connection.hostToken`). De server heeft een eigen stand alleen-lezen. De route van het standaardmodel vraagt
geen hosttoken, dus de app is hier strenger dan de server.

### 9.4 Gegevens in de app

| Wat | Waar |
|---|---|
| De status, met alle modellen | query `["status"]` |
| Projecten, met `key.models` en `defaultModel` | query `["projects"]` |
| Na "Check again" | het antwoord gaat direct in `["status"]`; `["projects"]` wordt ververst |
| Na een ander standaardmodel | `["projects"]` wordt ververst |
| Sterren | `useSyncExternalStore` op `localStorage`; luistert ook naar het `storage`-event van andere vensters |
| Keuze per sessie | toestand van `chat-view.tsx`, bij elke wijziging bewaard |

`choiceName` in `app/backend/queries.ts` maakt "Naam · High" voor plekken zonder kiezer. Kleuren van de schuif zijn de tokens
`--slider-track`, `--slider-fill` en `--slider-thumb` in `app/styles.css`, voor licht en donker.

### 9.5 De demo

- `DEMO_MODELS` in `app/backend/demo/seed.ts`: dertien modellen met verzonnen standen, waaronder de vier van Auto, een model
  met alle zeven standen (`claude-sonnet-5-5`), een met twee (`glm-5`) en modellen zonder (`mistral-large-3`, `glm-4.7-flash`).
  Een model met precies één stand heeft de demo niet; dat geval staat alleen in `models.test.ts` (`dialLevels`).
- `?auto=deels` haalt Analyst en Architect weg. `?voorkeur=geen` geeft een key zonder voorkeursmodellen.
  `?sleutel=gebruiker` zet één key per gebruiker.
- De demo gebruikt dezelfde functies uit `models.ts` als de echte app.
- Een run van een routine met een verdwenen model mislukt met `model_unavailable`; de toestand van de routine (`state`) verandert
  niet. Alleen de voorbeeldroutine uit de beginvulling staat op `needs_attention`; daar zet een ander model kiezen haar weer
  actief. De echte server zet bij een verdwenen model nooit `needs_attention`.
- De demo terugzetten wist ook de sterren.

## 10. Schakelaars en koppelpunten

Er is geen schakelaar voor Auto, sterren, effort of de overgang (`NFR-11`).

| Instelling | Doet | Waar |
|---|---|---|
| `BONZAIWORK_PREFERRED_MODELS` | Eerste sterren. Niet gezet: `PREFERRED_MODEL_IDS`. Leeg: geen | `readPreferredModels`, `policy/src/index.ts` |
| `BONZAIWORK_DEFAULT_MODEL` | Derde keus van het startmodel | `readSettings` en `pickDefaultModel`, zelfde bestand |
| `BONZAIWORK_KEY_MODE` | Welke lijst een project krijgt | [litellm-en-keys](../litellm-en-keys/spec.md) |
| `OPENWORK_RUNTIME_DB` | Ander pad voor de database met standaardmodellen | `runtimeDbPath`, `server/runtime-db.ts` |
| `OPENCODE_MODELS_URL` (engine v2), `OPENCODE_DISABLE_MODELS_FETCH` (alleen v1) | Geen catalogus van internet | `SERVER_ENVIRONMENT_DEFAULTS`, `policy/src/index.ts` |

De bouwer zet de eerste drie in `build.env` (`scripts/build-env.mjs`). `scripts/build-electron-entry.mjs` toetst ze met
`readSettings` en schrijft `build-config.json`. Een waarde uit de omgeving wint van het bestand, ook als ze leeg is.

**Let op bij een lege voorkeurslijst.** In de build wint een lege waarde uit de omgeving. Bij het starten telt een lege
omgevingsvariabele als niet gezet, en geldt wat ingebakken is.

**Koppelpunten met de host** (`server/downstream-hooks.ts`):

| Methode | Gebruikt door |
|---|---|
| `updateEngineProviders`, `reloadEngineProviders` | `litellm/`, om modellen en standen aan de engine te geven |
| `workspaceDefaultModel` | `routines/`, bij elke run zonder eigen model |
| `engineRequest` | `routines/`, om de sessie te maken |

**Koppelpunten tussen pakketten:** `ensureSystem` en `setSystemModel` van `routines/`, gebruikt door `brains/` (dromen) en
`today/` (rondes).

## 11. Ontwerpkeuzes en wat niet gekozen is

| Keuze | Waarom | Niet gekozen, en waarom | Bron |
|---|---|---|---|
| Auto is een schuif over vier gewone modellen | De engine kiest zelf geen model; de gebruiker kiest tussen sneller en slimmer | Vanzelf kiezen per vraag: dat kan de engine niet | `modellen-auto` |
| Auto alleen met alle vier | De app zegt dan welke ontbreken | Auto met minder plekken: reden niet vastgelegd. Ook niet vastgelegd is waarom de overige drie dan weg zijn (`OV-11`) | `modellen-auto`, V3-8 |
| Standen uit LiteLLM | De beheerder stelt ze daar in, en LiteLLM vertaalt ze per aanbieder | Een eigen tabel per model: loopt achter, en standen verschillen per versie. De engine laten raden: die verzint standen die een model niet heeft | `effort-standen-uit-litellm` |
| Lege `variants` in plaats van weglaten | Anders leidt de engine zelf standen af | Zie hierboven | `effort-standen-uit-litellm` |
| Alle modellen van de key per project | Met een lijst per project zag een project Auto niet | De lijsten laten staan en negeren: gegevens die niets doen, horen weg | `voorkeursmodellen` (M1) |
| Sterren op het apparaat, voor alle projecten | De eigenaar wil één lijst | Sterren per project | `voorkeursmodellen` |
| Voorkeursmodellen als id's | Namen verschillen per LiteLLM | Weergavenamen; een vlag in LiteLLM, want die config ligt buiten onze invloed | [`plan-voorkeursmodellen.md`](../../plan-voorkeursmodellen.md), B1 en B2 |
| De voorkeurslijst ongefilterd in de status | De app leest één bron en filtert bij het lezen, dus een key van later werkt ook | – | Zelfde plan, B3 |
| Eén keer overzetten naar Auto | Bestaande projecten krijgen de nieuwe standaard. De projecten van een eerste start krijgen er in de praktijk hun standaardmodel van (6.12; afgeleid uit de code) | Het verschil met een handmatige keuze bewaren: dat was er niet, dus wie hetzelfde model zelf koos, gaat ook over | `voorkeursmodellen` |
| Overgezet op het apparaat onthouden | Niet vastgelegd | Een vlag op de server | code |
| Standaardmodel op de server | Runs op de achtergrond hebben het nodig, en de route bestond al bij upstream | Een eigen opslag in de app: die ziet de server niet | [`frontend-contract.md`](../../frontend-contract.md), code |
| De keuze per sessie op het apparaat | Er is geen serverroute die een keuze zonder bericht bewaart | – | opmerking bij `sessionChoiceKey` |
| Een verdwenen model blijft staan | De uitleg komt bij het versturen, in plaats van een stille wissel | Stil terugvallen op een ander model | opmerking in `chat-view.tsx` |
| Het venster opent naar onderen | De pil staat bij "New session" hoog op de pagina | Altijd naar boven, zoals het ontwerp: dan valt de lijst buiten beeld. In een laag venster zette het onderdeel de lijst ook naast de pil; dat staat uit | commit `a439427e`, `ui-v3.md` |
| Dromen en rondes beginnen op een vast model | Reden niet vastgelegd. De gebruiker kan het model wijzigen, ook naar "Default model" (FR-119); voor de rondes geldt één veld voor alle drie (T11) | Het standaardmodel van het project | M1; [`persoonlijke-agent-plan.md`](../../persoonlijke-agent-plan.md), T11 |
| Alle regels in één bestand met pure functies | Demo, live en elk scherm rekenen hetzelfde, en het is los te testen | Afgeleid uit de code | `app/backend/models.ts` |

## 12. Verschillen tussen documentatie en code

| Document | Zegt | De code |
|---|---|---|
| `plan-voorkeursmodellen.md`, `release-notes.md` | Nieuwe projecten starten met vijf modellen en een schakelaar | Vervallen op 18 december 2026 (K1) |
| `mobiele-app-plan.md` | `allowedModels` per project | Alleen nog opgeruimd, in `live/meta.ts` (K2) |
| `build.env.example` | Het standaardmodel is "The model new chats start with" | De derde keus (K3) |
| Ontwerpsysteem, ModelPicker | Voorbeeld op Explorer; opent naar boven | Start op Executor; opent naar onderen (K4, K5) |
| `ui-v2.md`, `ontbrekende-server-routes.md` en een opmerking in de code | Model in het menu "···" | Pil in het invoervak (K6) |
| `ontbrekende-server-routes.md` | Op een ander apparaat: het model van het laatste bericht of van het project | Het model dat de engine bij de sessie bewaart (K7) |
| `frontend-contract.md` §5.6 | Een routine waarvan het model weg is, vraagt aandacht | De server doet dat alleen als de workspace weg is (K8) |
| `frontend-contract.md`, `apps/bonzaiwork/README.md` | Geen model-id's als hoofdinformatie | De kiezer toont id's; er is geen andere naam (K9) |
| `voorkeursmodellen` | Routines volgen het standaardmodel | Alleen op "Default model", en alleen als er een bewaard is (K10) |
| Opmerking in `scripts/smoke-packaged.mjs` | Een nieuw project heeft alleen de voorkeursmodellen | Alle modellen van de key (K11) |
| `persoonlijke-agent-plan.md`, `README.md` | "Vandaag", "Tijd en model" | Voor jou, "Time and model" (K12) |
| `architectuur/engine-v2.md` in de kennisbank | `status.defaultModel` is de standaard van een sessie | De derde keus in `startModel` (K13) |

**Half gebouwd.** `FixControl` in `routines-page.tsx`, de keuzelijst in `attention-cards.tsx` en de uitgeschakelde "Run now"
wachten op een server die een verdwenen model meldt. Een verdwenen project zet een routine wel op aandacht; dan is de
uitgeschakelde "Run now" ook live te zien (FR-089). **Ongebruikt gegeven.** `lastError` in de status: de server vult het, de
app leest het niet.

## 13. Tests en metingen

De tests zijn voor deze specificatie **niet** opnieuw gedraaid. Hieronder staat wat erin staat, niet of ze vandaag slagen.

| Testbestand | Bewijst | Draaien |
|---|---|---|
| `policy/test/policy.test.ts` | `variants` zijn precies de standen, als `reasoningEffort`; zeven standen, elk één keer, op volgorde; geen catalogus van buiten; het standaardmodel van de build valt terug op het eerste; voorkeurslijst: standaard, overschreven, leeg | `pnpm --filter @bonzaiwork/policy test` |
| `litellm/test/proxy.test.ts` | Routes wachten op de start; de provider krijgt de modellen van LiteLLM; elke key houdt zijn eigen lijst en de engine krijgt alles; een key die de modelinfo niet mag lezen, houdt zijn modellen zonder standen; onbekende en dubbele standen vallen weg; geen key in fouten | `pnpm --filter @bonzaiwork/litellm test` |
| `litellm/e2e/engine.e2e.ts`, punt 7 | Met de echte engine en een nagemaakte LiteLLM: de engine biedt precies de standen, geen standen blijft geen standen, `high` komt aan als `reasoning_effort`, en zonder stand gaat dat veld niet mee | `pnpm --filter @bonzaiwork/litellm e2e` |
| `apps/server/test/downstream-hooks.test.ts` | `workspaceDefaultModel` geeft `null` zonder keuze, en anders model en stand | `cd apps/server && bun test --conditions=development test/downstream-hooks.test.ts` |
| `routines/test/routines.test.ts` | Een routine op "Default model" start op dat van het project, met de stand; een eigen model zonder stand; een standaardmodel van een andere aanbieder geeft geen model mee | `pnpm --filter @bonzaiwork/routines test` |
| `brains/test/dream.test.ts` | De droomroutine en haar model | `pnpm --filter @bonzaiwork/brains test` |
| `today/test/units.test.ts`, `today/test/hooks.test.ts` | Standaardmodel van de rondes, het wijzigen voor alle drie, en dat een ronde op dat model start | `pnpm --filter @bonzaiwork/today test` |
| `app/backend/models.test.ts` | De regels van 7.5 behalve `choiceForId`: modellen per key, sterren (ook een ster op een onbekend id), een model met één stand, Auto met en zonder voorvoegsel, namen, startmodel, beginstand, vervallen stand, de vroegere keuze | `pnpm --dir apps/bonzaiwork exec vitest run src/backend/models.test.ts` |
| `app/backend/live/models.test.ts` | Lezen van modellen en standen; de overgang loopt één keer en laat een andere keuze staan; het standaardmodel met zijn stand bewaren | idem, met dat pad |
| `app/backend/live/engine.test.ts` | `variant` lezen en schrijven, ook `default` | idem |
| `app/backend/live/meta.test.ts` | De oude lijsten gaan één keer weg | idem |
| `app/features/chat/model-picker.test.tsx` | Auto-schuif en effort-knop, een model zonder standen, Auto grijs met de reden, sterren | idem |
| `app/features/chat/session-model.test.ts` | Een kapotte of oude keuze; een verdwenen model of stand | idem |
| `app/features/chat/first-message.test.ts` | Een sessie starten, en wat er gebeurt als dat mislukt | idem |
| `app/backend/demo/index.test.ts` | Gedrag van de demo | idem |
| `scripts/build-env.test.mjs` | Lezen van `build.env`, met een lege waarde uit de omgeving die wint | `node --test apps/bonzaiwork/scripts/build-env.test.mjs` |

**Niet getoetst** (geen test gevonden):

- de routes van het standaardmodel zelf, en de grenzen van 200 en 120 tekens;
- "Check again" en de rij met het aantal modellen;
- "Try another model", van knop tot kopie;
- zoeken in de kiezer, waar het venster opent, het verschuiven zelf en de onthouden stand van Auto;
- `model_unavailable` in `readChatError`, en de volgorde van de oorzaken: `engine.test.ts` heeft er geen geval voor;
- de eerste start tot en met het standaardmodel (6.12);
- dat dromen na uit- en aanzetten weer op `gpt-6-luna` begint;
- een droom of ronde op "Default model" (FR-119); de regel zelf is voor een gewone routine wel getoetst;
- sterren tussen twee vensters;
- de hele weg van een verdwenen model: fout, tekst, knop, "Retry";
- LiteLLM die niet antwoordt of tijdelijk weg is bij een leesronde.

**Niet gemeten:** een echte LiteLLM met echte standen, een schermlezer, de vier modellen van Auto tegen elkaar, en de rondes
op `gpt-6-luna`.

## 14. Code-kaart en herleidbaarheid

### 14.1 Waar wat staat

**Pakketten en server**

| Bestand | Wat |
|---|---|
| `policy/src/index.ts` | `PREFERRED_MODEL_IDS`, `readPreferredModels`, `REASONING_EFFORTS`, `reasoningEfforts`, `liteLLMProviderEntry`, `pickDefaultModel`, `readSettings` |
| `policy/README.md` | Uitleg van het pakket |
| `policy/test/policy.test.ts` | Tests |
| `litellm/src/proxy.ts` | `listLiteLLMModels`, `listLiteLLMEfforts`; geeft `reasoning_effort` ongewijzigd door |
| `litellm/src/server-hooks.ts` | `refresh`, `status`, de routes voor de status en het verversen |
| `litellm/test/proxy.test.ts`, `litellm/e2e/engine.e2e.ts` | Tests |
| `server/workspace-default-model.ts` | Vorm en opslag van het standaardmodel (upstream) |
| `server/routes/workspace-default-model.ts` | De twee routes (upstream) |
| `server/workspace-kv-store.ts`, `server/runtime-db.ts` | Tabel per workspace; pad van de database (upstream) |
| `server/server.ts` | Meldt de routes aan; `resolveWorkspaceWithoutBootstrap`, `ensureWritable` (upstream) |
| `server/managed-opencode-v2.ts`, `packages/types/src/cloud-model-fast.ts` | De provider vertalen naar de config van engine v2; `nativeModelVariants` (upstream) |
| `server/downstream-hooks.ts` | `workspaceDefaultModel`, `updateEngineProviders`, `reloadEngineProviders`, `engineRequest` |
| `apps/server/test/downstream-hooks.test.ts` | Tests |
| `routines/src/routines.ts` | `runModel`, `ensureSystem`, `removeSystem`, `setSystemModel` |
| `routines/test/routines.test.ts` | Tests |
| `brains/src/dream.ts` | `DREAM_MODEL`, `dreamSpec`, `reconcile` |
| `brains/test/dream.test.ts` | Tests |
| `today/src/types.ts`, `today/src/read.ts` | `DEFAULT_MODEL`; `readSettings` met de grens van 120 |
| `today/src/hooks.ts`, `today/src/service.ts` | Model van de rondes doorgeven; "Start" zonder eigen model |
| `today/test/units.test.ts`, `today/test/hooks.test.ts` | Tests |

**Build en desktop**

| Bestand | Wat |
|---|---|
| `apps/bonzaiwork/build.env.example` | Sjabloon met de instellingen |
| `scripts/build-env.mjs`, `scripts/build-env.test.mjs` | `build.env` lezen; tests |
| `scripts/build-electron-entry.mjs` | Toetst en bakt de instellingen in |
| `scripts/smoke-packaged.mjs` | Proef met de verpakte app, met eigen voorkeursmodellen |
| `desktop-main/main.ts` | `readBakedSettings`; zet de omgeving voor de server |

**App: gegevens**

| Bestand | Wat |
|---|---|
| `app/backend/models.ts`, `app/backend/models.test.ts` | Alle regels; tests |
| `app/backend/types.ts` | `Model`, `ModelChoice`, `Effort`, `AppStatus`, de interface |
| `app/backend/queries.ts` | `useStatus`, `useProjects`, `modelName`, `choiceName` |
| `app/backend/live/index.ts`, `app/backend/live/models.test.ts` | `readStatus`, `defaultModel`, `storeDefaultModel`, `moveToAutoOnce`, `refreshModels`; tests |
| `app/backend/live/engine.ts`, `app/backend/live/engine.test.ts` | `createSession`, `setModel`, `readSession`, `readChatError`; tests |
| `app/backend/live/meta.ts`, `app/backend/live/meta.test.ts` | `withoutModelLists`; tests |
| `app/backend/live/http.ts` | Tijdgrens van verzoeken |
| `app/backend/demo/seed.ts`, `demo/index.ts`, `demo/today.ts`, `demo/brains.ts`, `demo/index.test.ts` | Modellen en gedrag van de demo; tests |
| `app/lib/storage.ts` | Sleutel van de sterren; veilig lezen en schrijven |
| `app/main.tsx` | Standaard van `QueryClient` |

**App: schermen**

| Bestand | Wat |
|---|---|
| `app/features/chat/model-picker.tsx`, `model-picker.test.tsx` | De kiezer; tests |
| `app/features/chat/starred-models.ts` | `useStarredModels` |
| `app/features/chat/session-model.ts`, `session-model.test.ts` | Keuze per sessie; tests. Het bestand bevat ook hulpfuncties van andere onderwerpen |
| `app/features/chat/first-message.ts`, `first-message.test.ts` | `useStartModel`, `startSession`, `sendFirstMessage`; tests |
| `app/features/chat/chat-view.tsx`, `composer.tsx`, `blocked.tsx` | Sessie, invoervak, blokkeren |
| `app/features/chat/turn-result.tsx`, `message-view.tsx`, `session-info.tsx` | "Try another model"; "Model" in Session info |
| `app/features/chat/project-home.tsx`, `app/features/home/home-composer.tsx`, `app/features/sessions/new-session-page.tsx` | Invoervakken voor een nieuwe sessie |
| `app/features/home/attention-cards.tsx` | Mislukte sessie en routine op Voor jou |
| `app/features/settings/models.tsx`, `group-agent.tsx`, `group-toegang.tsx`, `app-settings.tsx`, `overview.tsx` | Standaardmodel, aantal modellen, "Check again", overzicht |
| `app/features/routines/routine-editor.tsx`, `routines-page.tsx` | Model van een routine |
| `app/features/brain/start-chat.ts`, `dreaming-settings.tsx` | Sessie bij een vaste opdracht; model van dromen |
| `app/features/brain/cards.tsx`, `app/features/tasks/share-todo-dialog.tsx`, `app/features/tasks/team-tick-state.tsx` | Aanroepers van de vaste opdracht (`useStartChat`) |
| `app/features/tasks/tasks-page.tsx`, `app/features/home/sections.tsx` | "Start" op Taken; opruimen op Voor jou |
| `app/features/today/today-sections.tsx`, `agent-settings.tsx` | "Start"; "Model for rounds" |
| `app/features/recordings/recording-detail-page.tsx`, `app/features/shell/command-palette.tsx` | Sessie bij een opname of uit het zoekvenster |
| `app/features/projects/project-form.tsx`, `app/features/onboarding/first-start.ts` | Startmodel voor een nieuw project en My agent |
| `app/copy.ts`, `app/copy/session.ts`, `app/copy/server.ts`, `app/copy/global.ts` | Teksten |
| `app/styles.css` | Kleuren van de schuif |

**Documenten:** `docs/bonzaiwork/design-system/components/ModelPicker/README.md` en `preview.html` (ontwerp van de kiezer).

### 14.2 Van eis naar code en test

| Eisen in spec.md | Code | Tests |
|---|---|---|
| FR-001 | `listLiteLLMModels`, `listLiteLLMEfforts` | `proxy.test.ts`, `engine.e2e.ts` |
| FR-002, FR-003, FR-005 | `projectModels`; `status` in `litellm/src/server-hooks.ts` | `models.test.ts`, `proxy.test.ts` |
| FR-004 | `withoutModelLists` | `meta.test.ts` |
| FR-006 tot en met FR-010 | `refresh` | `proxy.test.ts` voor FR-007, FR-009 en de lijst; een mislukte key (FR-008): geen test gevonden |
| FR-011 | `readStatus`, `modelDisplayName` | `live/models.test.ts` |
| FR-012 | `liteLLMProviderEntry` | `policy.test.ts`, `engine.e2e.ts` |
| FR-013 tot en met FR-017 | `BONZAI_STEPS`, `stepOf`, `bonzaiModels`, `choosableModels`, `modelDisplayName`, `autoChoice` | `models.test.ts` |
| FR-096, FR-097 | `ModelPicker`; `dreaming-settings.tsx`, `agent-settings.tsx` | `model-picker.test.tsx` voor FR-096; FR-097: geen |
| FR-018, FR-019 | `ModelPicker`, `dialLevels` | `models.test.ts`, `model-picker.test.tsx` |
| FR-020 | `app/copy/session.ts` | geen eigen test |
| FR-021 | `reasoningEfforts` | `policy.test.ts` |
| FR-022 tot en met FR-025 | `dialLevels`, `startEffort`, `fitChoice` | `models.test.ts` |
| FR-026 | `app/copy/session.ts` | geen eigen test |
| FR-027 | `createSession`, `setModel`; de proxy | `engine.test.ts`, `engine.e2e.ts` |
| FR-028 tot en met FR-031 | `ModelPicker`, `composer.tsx` | `model-picker.test.tsx` voor de pil; uit en afwezig: geen test gevonden |
| FR-032 | `Popover` in `model-picker.tsx` | geen |
| FR-033 tot en met FR-040 | `ModelPicker`, `StopSlider`, `ModelList` | `model-picker.test.tsx` |
| FR-041 | `ModelList` | geen |
| FR-042, FR-043 | `onPick`, `onAuto` en `lastStep` in `ModelPicker` | `model-picker.test.tsx` voor de beginstand; de onthouden stand van Auto: geen |
| FR-044 tot en met FR-047 | `useStarredModels`, `starredFirst` | `model-picker.test.tsx`, `models.test.ts` |
| FR-048 | `startModel` | `models.test.ts` |
| FR-049 tot en met FR-051 | `useStartModel`, `startSession`, `chats.create` | `first-message.test.ts` voor het starten |
| FR-052, FR-053, FR-098 tot en met FR-101 | De schermen onder de tabel in 9.2; `intentLocked` in `command-palette.tsx`, `startReason` in `recording-detail-page.tsx`, `useStartChat` in `today-sections.tsx` en in `start-chat.ts` | geen eigen test |
| FR-054, FR-055, FR-057, FR-058 | `parseSessionChoice`, `effectiveChoice`, `chat-view.tsx` | `session-model.test.ts` |
| FR-056 | `chat-view.tsx` | geen |
| FR-059 | De wachtrij in `chat-view.tsx` | geen test voor het model |
| FR-060 | `setModel` met `default` | `engine.test.ts` |
| FR-061 | `session-info.tsx` | geen |
| FR-062 | `chat-view.tsx`, `routine-editor.tsx` | geen |
| FR-063 tot en met FR-065 | `TurnFooter`, `rerunTurn` | geen |
| FR-102, FR-103 | `retryTurn`, `onErrorAction` in `chat-view.tsx`; `TurnError` in `message-view.tsx` | geen |
| FR-104 tot en met FR-107 | `FailedChatCard` in `attention-cards.tsx` (`fixFirst`, `retry`) | geen |
| FR-108 | `readChatError` | `engine.test.ts` voor key, budget en 429, niet voor de volgorde of het model |
| FR-066 tot en met FR-068 | `readChatError`, `onErrorAction` in `chat-view.tsx`, `attention-cards.tsx`, `copy/server.ts` | geen test voor de hele weg |
| FR-069 tot en met FR-071, FR-073, FR-074, FR-109 | `ModelsSection`, `defaultModelText`, `overview.tsx` | geen test voor het scherm |
| FR-072 | `storeDefaultModel`, `server/workspace-default-model.ts` | `live/models.test.ts`, `downstream-hooks.test.ts` |
| FR-075, FR-076, FR-110 | `project-form.tsx`, `first-start.ts`, `createWorkspaceAt`, `moveToAutoOnce` | geen eigen test voor de hele weg |
| FR-077 tot en met FR-079, FR-111, FR-112 | `KeyModelsRow`, `refreshModels` | geen |
| FR-080 tot en met FR-083, FR-113 | `moveToAutoOnce`, `formerAutomaticModel` | `live/models.test.ts`, `models.test.ts`; FR-113: geen |
| FR-084 tot en met FR-087 | `runModel`, `start` in `routines.ts` | `routines.test.ts` voor FR-084, FR-085 en het deel van FR-086 over een andere aanbieder |
| FR-088, FR-089, FR-114, FR-115 | `routine-editor.tsx`, `routines-page.tsx`, `attention-cards.tsx`; `runRoutine` in de demo | geen test voor de keuzelijst |
| FR-090, FR-091 | `dreamSpec`, `reconcile`, `ensureSystem`, `removeSystem`, `dreaming-settings.tsx` | `dream.test.ts` |
| FR-092, FR-116 tot en met FR-118 | `readSettings` in `today/src/read.ts`, `setSystemModel`, `agent-settings.tsx` | `units.test.ts`, `hooks.test.ts` voor FR-092; de grens van 120 tekens: geen test gevonden |
| FR-119 | `runModel`, `ensureSystem`, `setSystemModel` in `routines.ts`; `routine-editor.tsx` | `routines.test.ts` voor een gewone routine; voor een droom of ronde geen |
| FR-093, FR-094 | `readPreferredModels`, `readSettings`, `pickDefaultModel`, `scripts/build-env.mjs` | `policy.test.ts`, `build-env.test.mjs` |
| FR-095 | `starredFirst` telt alleen modellen uit de lijst | `models.test.ts` (een ster op een onbekend id valt weg) |

## 15. Herbouwen: volgorde, afhankelijkheden en valkuilen

**Wat er eerst moet zijn**

1. [litellm-en-keys](../litellm-en-keys/spec.md): de proxy, de keys, de start en de status.
2. [engine-en-toegang](../engine-en-toegang/spec.md): sessies maken en berichten sturen met engine v2.
3. [projecten](../projecten/spec.md) en [app-shell](../app-shell/spec.md): projecten en schermen.
4. [ontwerpsysteem-en-teksten](../ontwerpsysteem-en-teksten/spec.md): kleuren, beweging en teksten.
5. In LiteLLM: de vier modellen van Auto, met precies die id's (voorvoegsel mag), en standen bij de modellen die ze hebben.

**Volgorde**

1. De zeven standen, de voorkeurslijst en de vorm van de provider in `policy/`, met tests.
2. Lezen per key in `litellm/`, en de lijsten in de status. Laat de e2e bewijzen dat een stand bij LiteLLM aankomt.
3. `models.ts` met al zijn tests, voordat er een scherm is.
4. Het standaardmodel op de server, en `workspaceDefaultModel` in de host.
5. `createSession` en `setModel` met `variant`.
6. De kiezer tegen de demo, met alle toestanden: volledig Auto, `?auto=deels`, een model zonder standen en met zeven.
   Het geval met één stand toets je met een eigen testmodel; de demo heeft het niet.
7. Startmodel op alle invoervakken, daarna de keuze per sessie.
8. Sterren, "Try another model", het standaardmodel in de instellingen, "Check again".
9. Routines, dromen en rondes.
10. Bewaar bij de eerste start het standaardmodel nadat de key gekoppeld is, met de nieuwe status (6.12). Alleen dan kan de
    overgang naar Auto weg, en alleen als er geen projecten van vóór 18 december 2026 zijn (`OV-07`). Zonder allebei draait elke
    routine op "Default model" in My agent en het eerste project op een model dat de engine kiest (`BG-06`).

**Valkuilen**

- **Een model zonder standen heeft `variants: {}` nodig.** Zonder dat veld biedt de engine standen die het model niet heeft
  (6.2, stap 9).
- **Reken na het koppelen met de nieuwe status.** Wie in dezelfde functie met de status van vóór het koppelen rekent, vindt geen
  model (6.12).
- **Stuur `variant: "default"` bij wisselen.** Weglaten laat de oude stand staan op het nieuwe model.
- **`modelID` en `id` zijn twee namen voor hetzelfde.** De route van het standaardmodel en de engine verschillen.
- **Geef de kiezer alle modellen, en reken met `choosableModels`.** Andersom weet de kiezer niet wat er ontbreekt, of start een
  sessie op een los model van Auto.
- **Eén stand is geen keuze.** Een knop met één plek en een `effort` die toch meegaat, zijn beide fout.
- **De engine doet een eigen verzoek voor de naam van een sessie**, op de laagste stand. Een test die "elk verzoek heeft
  `high`" verwacht, faalt.
- **Een model van de key is niet altijd een model voor een sessie.** Niets filtert een Whisper- of embeddingmodel uit de lijst,
  en `startModel` kan er als laatste keus op uitkomen (`BG-17`). Beslis eerst `OV-12`.
- **Bepaal het startmodel per project.** `defaultModel` in de status kijkt naar alle keys samen (`RG-09`).
- **Laat het venster niet naast de pil springen.** Base UI doet dat vanzelf in een laag venster; `fallbackAxisSide` staat
  daarom op `none`.
- **Bewaar een keuze die nu niet geldt.** Sterren en keuzes van een verdwenen model blijven staan en gelden weer als het
  terugkomt.
- **Lezen van de status is niet hetzelfde als verversen.** Zonder "Check again" vraagt niets LiteLLM opnieuw.

**Wat de tests als aanvaller bewaken**

- Een project ziet nooit het model van de key van een ander project.
- Een onbekende of dubbele stand van LiteLLM komt niet in de app of de engine.
- Een kapotte, oude of verzonnen keuze uit `localStorage` breekt de sessie niet.
- De overgang laat een ander model dan de vroegere automatische keuze staan, en loopt geen tweede keer. Wie de vroegere
  automatische keuze zelf koos, gaat wel over: de app kan het verschil niet zien.
- Een foutmelding over modellen bevat geen key.

**Niet overnemen**

- Een lege modellijst na een mislukte lezing (`BG-03`): houd de vorige lijst, en laat de app `lastError` zien. Beslis eerst
  `OV-01`.
- Herstelknoppen voor een routine die de server nooit op aandacht zet (`BG-05`): bouw beide kanten, of geen.
- "Default model (Auto · Executor)" tonen terwijl de server iets anders doet (`BG-06`, `OV-03`).
- Een fout bij het lezen van het standaardmodel als "geen keuze" behandelen (`BG-12`).
- `allowedModels` en het opruimen ervan, `formerAutomaticModel`, en de oude vorm van de keuze per sessie: alleen nodig voor
  bestaande gebruikers. `moveToAutoOnce` zelf hoort hier niet bij zolang stap 10 niet gebouwd is.
- De twee schermen uit het vervallen plan: de schakelaar "Alle modellen van de key" en "Geen modellen gekozen".

## 16. Open werk

**Vóór een brede livegang**

- Een storing bij LiteLLM herkenbaar maken en de lijst niet leegmaken (`OV-01`, `BG-03`), met een tijdgrens op de
  verzoeken (`BG-04`).
- Beslissen wat dromen en rondes doen zonder `gpt-6-luna` (`OV-04`).
- Een routine zonder bewaard standaardmodel, of met een dat niet meer te kiezen is, laten doen wat de app toont (`OV-03`,
  `RG-22`).
- Nagaan met welke status een echte LiteLLM een model weigert dat de key niet biedt (FR-108).
- Een routine met een verdwenen model op aandacht zetten, samen met [routines](../routines/spec.md) (`BG-05`).
- De vier modellen van Auto met een echte LiteLLM proberen (`SC-03`, `SC-10`), en "Try another model" en "Check again" met de
  hand of een test nagaan (`SC-08`).

**Daarna**

- Vanzelf verversen (`OV-02`), uitleg in de kiezer als een model weg is (`OV-05`), een vaste opdracht zonder model
  (`OV-06`), het standaardmodel bij de eerste start (`OV-07`), een stand bij een routine (`OV-08`), leesbare namen (`OV-09`), terug naar
  de voorkeursmodellen (`OV-10`), de overige modellen van Auto (`OV-11`) en modellen die geen sessie kunnen voeren (`OV-12`).
- Tests voor de lijst "Niet getoetst" in §13.
- Besluiten of dit onderwerp alsnog een schakelaar krijgt, of de uitzondering op `AGENTS.md` vastleggen.
