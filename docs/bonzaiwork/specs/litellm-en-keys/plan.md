# LiteLLM als enige provider, en de Bonzai Key: plan zoals gebouwd

Hoe het modelverkeer via LiteLLM en het bewaren van de keys gebouwd zijn. Wat het doet en waarom, staat in
[spec.md](spec.md); de nummers `FR-…`, `NFR-…`, `RG-…`, `BG-…`, `K…` en `OV-…` verwijzen daarheen.

| | |
|---|---|
| **Status** | Gebouwd en live, zonder schakelaar. Verbruik per project (`FR-096`, `FR-097`) werkt alleen in de demo. De keuze tussen de twee keystanden (`O1`) is genomen op 18 december 2026 |
| **Peildatum** | 25 december 2026, code gelezen op `986ab2457` |
| **Bouwdocumenten** | [`referentie.md`](../../referentie.md) (§2, §6 en §8), [`README.md`](../../README.md) ("Hoe het in elkaar zit", "Verificatie", "Genomen beslissingen"), [`frontend-contract.md`](../../frontend-contract.md), [`ui-v3.md`](../../ui-v3.md) (de pil), [`ontbrekende-server-routes.md`](../../ontbrekende-server-routes.md) |
| **Architectuur in de kennisbank** | [`litellm-laag`](../../kennisbank/knowledge/architectuur/litellm-laag.md), [`server-hooks`](../../kennisbank/knowledge/architectuur/server-hooks.md), [`engine-v2`](../../kennisbank/knowledge/architectuur/engine-v2.md), [`ui-app`](../../kennisbank/knowledge/architectuur/ui-app.md) |

## Hoe je dit leest

- Verwijzingen naar code noemen het bestand en de naam van een functie of constante, geen regelnummer: regels schuiven.
- Afkortingen voor paden:

  | Afkorting | Pad |
  |---|---|
  | `policy/` | `packages/bonzaiwork-policy/` |
  | `litellm/` | `packages/bonzaiwork-litellm/` |
  | `hooks/` | `packages/bonzaiwork-server-hooks/` |
  | `server/` | `apps/server/src/` (de OpenWork-server; upstream, met één aanhaakpunt voor hooks) |
  | `desktop-main/` | `apps/bonzaiwork/desktop-main/` |
  | `scripts/` | `apps/bonzaiwork/scripts/` |
  | `app/` | `apps/bonzaiwork/src/` |

- "Workspace" is in de code een project; ook My agent is een workspace. "Scope" is de plaats waar een key bij hoort: de
  persoon of één workspace.
- "Keystand" is `user` (één key per persoon) of `workspace` (één key per project). "De status" is het antwoord van
  GET `/bonzaiwork/status` (§7.2). "Effort-standen" zijn de denkniveaus van een model.
- "Afgeleid" betekent: het volgt uit de code, maar is niet in een draaiend systeem gezien.
- Er zijn voor dit onderwerp geen hulpmiddelen van de AI, dus ook geen namen in de engine.

## 1. Samenvatting

De engine kent één provider, `litellm`. Die wijst niet naar LiteLLM zelf, maar naar een route van de lokale server
(`/bonzaiwork/litellm/v1`). De engine meldt zich daar met een lokaal token dat elke start nieuw is. De route zoekt op bij
welk project de sessie hoort, haalt de key van dat project of van de persoon op, zet hem op het verzoek en stuurt het
door naar het adres dat in de build zit. Het antwoord gaat als stroom terug.

- **`policy/`** bevat de vaste regels als gegevens en pure functies: welke provider mag, hoe de provider in de
  engineconfig staat, welke omgevingsvariabelen gelden en hoe de instellingen van de build gelezen worden.
- **`litellm/`** bevat de route naar LiteLLM, de keuze van de key, de routes om keys te beheren en de status die de app leest.
- **`server/`** kreeg twee kleine wijzigingen en een aanhaakpunt, zodat de provider op twee plekken dicht zit: een lijst in
  de server en regels in de engine.
- **`desktop-main/`** bewaart de keys versleuteld en zet de instellingen klaar voordat de server start.
- **`app/`** vraagt de key, toont of er een is en zegt wat er mis is. Ze krijgt nooit een bewaarde key te zien.

## 2. Technische context

| Onderwerp | Hoe |
|---|---|
| Taal en runtime | TypeScript. De server draait in het hoofdproces van Electron; los (ontwikkelen, e2e) met Bun |
| Server | `litellm/` gebruikt alleen `Request`, `Response`, `fetch` en `node:crypto`, en hangt alleen af van `@bonzaiwork/policy`. Het importeert niets van `server/`: de typen van het aanhaakpunt zijn nagetekend |
| App | React met Vite (`^6.4.4`), TanStack Query (`^5.96.2`), Zustand (`^5.0.12`), Tailwind (`^4.3.3`) |
| Desktop | Electron (`^43.8.1` in `apps/desktop`): `safeStorage` voor versleuteling, `net.fetch` voor verkeer naar buiten |
| Engine | OpenCode v2, versie 2.2.6 (`constants.json`). Nodig zijn `experimental.policies` en de header `x-opencode-session` bij elk modelverzoek |
| LiteLLM | Drie dingen: de OpenAI-vormige eindpunten onder `/v1`, `GET /v1/models` en `GET /model_group/info` |
| Opslag | Eén versleuteld JSON-bestand in de map met gegevens van de app (§5) |
| Testen | Bun voor `policy/`, `litellm/`, `hooks/` en `server/`; Vitest (`^5.0.5`) voor `app/`; een e2e met de echte server en engine; een smoketest met de verpakte Linux-app |
| CI | `.github/workflows/bonzaiwork.yml`: Node 24.22.1, Bun 1.3.13, pnpm 11.4.0 |
| Platformen | macOS, Windows, Linux. Alleen Linux wordt automatisch getest |

## 3. Toets aan de harde eisen

De eisen staan in [`harde-eisen.md`](../../kennisbank/knowledge/eisen/harde-eisen.md).

| Eis | Hoe dit onderwerp eraan voldoet |
|---|---|
| E1 Zelfstandige app | De gebruiker installeert niets extra. Hij heeft alleen een key nodig |
| E2 Eigen UI | Alle schermen staan in `app/`. Niets komt uit `apps/app` |
| E3 Upstream mergebaar | De logica staat in eigen pakketten. In upstream-bestanden: `server/organization-provider-gate.ts` en `server/managed-opencode-v2.ts`, elk een paar regels en een import, plus in `server/server.ts` het laden van de hooks, het registreren van hun routes en het starten na het binden van de poort. Ze staan in `PATCHES.md` |
| E4 LiteLLM enige provider | De kern van dit onderwerp: server, engine en app (§4.2). Bewezen voor engine v2, niet voor v1 (`BG-01`) |
| E5 Virtual keys | Versleuteld bewaard, toegevoegd door de lokale route, nooit in een config (§4.3, §5). Het lokale token staat wel in de engineconfig (`BG-05`) |
| E6 Geen OpenWork-cloud | Gratis en gehoste modellen uit, catalogusadres op het eigen apparaat (§10.2) |
| E7 Geen code uit `/ee` | Voldoet. Het beleid van Den wordt niet gebruikt: `server/organization-provider-gate.ts` vraagt eerst de hooks |
| Gouden regel (importeren, niet aanpassen) | Voldoet, met de uitzonderingen bij E3. Die twee wijzigingen zijn kandidaat voor een wijziging bij upstream; de regels in de engineconfig dichten ook daar een gat |
| `AGENTS.md`: zichtbaar gedrag achter een schakelaar | **Wijkt af.** Er is geen schakelaar. Uitzetten zou E4 breken: dan start de server zonder providerlijst. Dit is afgeleid; een vastgelegde uitzondering is niet gevonden |

## 4. Architectuur

### 4.1 De onderdelen

```
app (venster)                                    beheerder
  | GET status, PUT/DELETE keys, refresh           | bouwt met adres + keystand
  v                                                v
+--------------------- hoofdproces van de desktop-app ----------------------+
| desktop-main/main.ts --zet omgeving--> server (upstream)                  |
|        |                                 | laadt hooks (server-hooks.js)  |
|        | registerKeyStore                v                                |
|        +--> SafeStorageKeyStore <-- litellm/server-hooks.ts               |
|                  |                       |  routes, status, verversen     |
|           litellm-keys.json              v                                |
|                                    litellm/proxy.ts                       |
+------------------------------------------^--------------|-----------------+
                                           | lokaal token | echte key
                                       engine v2          v
                                    (eigen proces)     LiteLLM
```

| Onderdeel | Roept aan | Wordt aangeroepen door |
|---|---|---|
| `policy/src/index.ts` | niets | `litellm/`, `desktop-main/`, `scripts/`, `app/` |
| `litellm/src/keys.ts` | niets | `proxy.ts`, `server-hooks.ts`, `safe-storage-key-store.ts`, `main.ts` |
| `litellm/src/proxy.ts` | LiteLLM, de keyresolver, het opzoeken van een sessie | de proxyroutes; `server-hooks.ts` voor modellen en effort-standen |
| `litellm/src/server-hooks.ts` › `createServerHooks` | keyopslag, proxy, methoden van de server (§7.4) | `hooks/src/server-hooks.ts` › `createCombinedHooks` |
| `server/downstream-hooks.ts` | de hooks; de engine | `server/server.ts`, `organization-provider-gate.ts`, `managed-opencode-v2.ts` |
| `desktop-main/main.ts` | `registerKeyStore`, daarna de start van upstream (`main.mjs`) | Electron |
| `app/backend/live/index.ts` | de routes uit §7.1 | de schermen, via `app/backend/queries.ts` |

De app-bundel en de hooks-bundel zijn twee aparte bestanden in één proces. Ze delen de keyopslag via
`globalThis[Symbol.for("bonzaiwork.keyStore")]` (`KEY_STORE_GLOBAL`), want een gewone modulevariabele bestaat in elke
bundel apart (afgeleid).

### 4.2 Alleen LiteLLM: drie lagen

1. **De lijst in de server.** `ALLOWED_PROVIDER_IDS = ["litellm"]` gaat als `allowedProviderIds` naar
   `downstreamProviderGate()`. `organizationProviderGate()` vraagt die eerst, ook zonder beleid of aanmelding van
   OpenWork. `server/engine-v2-preview.ts` › `pushAndConfirmProviders` filtert daarmee wat hij aan de engine geeft:
   providers uit de runtimeconfig, uit het eigen configbestand van de gebruiker, uit een lokale aanmelding
   (`auth.json`) en lokaal gevonden providers.
2. **De regels in de engine.** `downstreamEnginePolicies()` geeft, in deze volgorde: weiger `provider.use` voor `*`; sta
   `provider.use` toe voor `litellm`; daarna extra regels van de hooks, **zonder** die met actie `provider.use`.
   `renderOpencodeV2Config` schrijft ze als `experimental.policies`. De engine past de laatste passende regel toe en leest
   deze globale config na die van het project, dus een project kan niets heropenen.
3. **Verbergen in de catalogus.** `HIDDEN_PROVIDER_IDS = ["openwork", "opencode", "openwork-free"]` gaat als
   `disabledProviders` mee. Engine v2 kent dat veld niet; `renderOpencodeV2Config` maakt er per id een filter
   `{ "whitelist": [] }` van.

Laag 1 alleen is niet genoeg: in een handmatig experiment las de engine een provider uit een project-`opencode.json` zelf
in, en een beurt daarmee slaagde (README, "Verificatie").

De app is geen slot, maar biedt niets anders aan: geen scherm voor providers, de engine alleen via
`/workspace/:id/opencode2` (nooit `/opencode`, dat is v1), en als provider altijd `PROVIDER_ID = "litellm"`
(`app/backend/live/engine.ts`).

### 4.3 Van sessie naar key

```
engine --x-opencode-session: ses_…--> proxy
  proxy --> workspaceForSession (geheugen, 1000)
              --> server: tabel opencode_v2_session_homes
              --> anders: vraag de engine naar de sessie, leg het thuis vast
              --> vergelijk de map met de mappen van de workspaces (alleen gelijk telt)
  proxy --> resolver
              user:      altijd de key van "user"
              workspace: alleen de key van "workspace:<id>"
```

Een subsessie krijgt het thuis van haar ouder. Mappen worden vergeleken na het volgen van koppelingen (`realpath`). Een id
dat niet met `ses_` begint, wordt niet opgezocht en telt als onbekend (`workspaceOf`). Wat het verzoek in de tekst
of in andere headers over een project zegt, wordt niet gelezen.

## 5. Opslag en schijfindeling

### 5.1 Het keybestand

`<userData>/bonzaiwork/litellm-keys.json`, geschreven door `desktop-main/safe-storage-key-store.ts` ›
`SafeStorageKeyStore`. Eén JSON-object:

| Sleutel | Type | Betekenis |
|---|---|---|
| `user` | tekst | De key van de persoon, versleuteld met `safeStorage.encryptString`, als base64 |
| `workspace:<id>` | tekst | De key van één project, idem. Het id is dat van de server: `ws_` plus 12 tekens |

```json
{
  "user": "djEwK3Zvb3JiZWVsZA==",
  "workspace:ws_0123456789ab": "djEwL3Zvb3JiZWVsZA=="
}
```

- De map krijgt rechten 0700, het bestand 0600. Er is geen versienummer in het bestand.
- Schrijven: lees alles, wijzig, schrijf `litellm-keys.json.<pid>.tmp`, hernoem. Schrijfacties wachten op elkaar
  (`writes`); een mislukte houdt de volgende niet tegen.
- Lezen: een ontbrekend of kapot bestand is `{}`; waarden die geen tekst zijn vallen weg. Lukt ontsleutelen niet, dan is
  het antwoord `null`, zonder logregel.
- De sleutel om te ontsleutelen staat in de sleutelhanger van het systeem: Keychain (macOS), DPAPI (Windows), libsecret of
  kwallet (Linux). Het item heet "OpenWork Safe Storage".
- `persistent` is waar als de app klaar is met starten, `safeStorage.isEncryptionAvailable()` waar is, en Linux niet op
  `basic_text` terugvalt. Is het onwaar, dan staan keys in een `Map` in het geheugen en wordt het bestand niet gelezen of
  geschreven.
- `get`, `set` en `delete` wachten eerst op `app.whenReady()`, omdat `persistent` daarvóór altijd onwaar is en een vroege
  leesactie anders ten onrechte het geheugen kiest. `delete` haalt de key ook altijd uit het geheugen.

### 5.2 Wat er verder op schijf staat

| Plaats | Wat dit onderwerp erin zet of leest |
|---|---|
| De globale runtimeconfig in `runtime.sqlite` van de server | `provider.litellm` (vorm hieronder) en `disabled_providers`. Bevat het lokale token, nooit een key |
| De gemaakte config van engine v2 | `providers.litellm` en `experimental.policies`. Bevat ook het lokale token |
| Tabel `opencode_v2_session_homes` in dezelfde database | `session_id` (tekst, sleutel) en `home_directory` (tekst): het thuis van een sessie. Van upstream; hier alleen gelezen, al kan het opzoeken een ontbrekende rij laten vastleggen |
| `dist-electron/build-config.json` in de app | De ingebakken instellingen: `litellmBaseUrl`, `defaultModel`, `keyMode`, `preferredModels`, en `suggestedConnections` (van de connecties). Geen key |

De provider zoals `policy/src/index.ts` › `liteLLMProviderEntry` hem maakt:

```json
{
  "npm": "@ai-sdk/openai-compatible",
  "name": "LiteLLM",
  "options": {
    "baseURL": "http://127.0.0.1:<poort>/bonzaiwork/litellm/v1",
    "apiKey": "bwk_local_<willekeurig>"
  },
  "models": {
    "model-a": { "name": "model-a", "variants": { "low": { "reasoningEffort": "low" } } },
    "model-b": { "name": "model-b", "variants": {} }
  }
}
```

`renderOpencodeV2Config` maakt er voor engine v2 dit van: pakket `@opencode/ai/providers/openai-compatible`, dezelfde
`baseURL` en `apiKey` onder `settings`, en per model een grens van 128 000 tokens context en 8 192 tokens uitvoer als er
geen andere bekend is. Een leeg `variants` is nodig: zonder dat verzint de engine zelf effort-standen.

### 5.3 In het geheugen van de server

| Wat | Waar | Levensduur |
|---|---|---|
| Lokaal token | `createServerHooks` | Eén serverproces |
| Modellen per scope, alle modellen samen, laatste fout | `modelsByScope`, `models`, `lastError` | Tot de volgende leesronde |
| Sessie naar workspace | `sessionWorkspaces`, hoogstens 1000 | Eén serverproces; de oudst toegevoegde valt weg |
| Keys zonder sleutelhanger | `SafeStorageKeyStore.memory`, of `MemoryKeyStore` zonder desktop-app | Tot het proces stopt |

### 5.4 Op het apparaat, door de app

De echte app bewaart geen key en geen hint. Wel in `localStorage`: `bonzaiwork.failedChats.<host>`, met per sessie
`{ projectId, at, error: { kind, detail } | null }` (`failedChatStore` in `app/backend/live/index.ts`). De demo bewaart
haar hele toestand in `bonzaiwork.demo.v8.<leeg|vol>.<user|workspace>`, met een getypte key leesbaar in `userKey` of
`keyValue` (`BG-13`).

## 6. Levensloop

### 6.1 Bouwen

1. `scripts/package.mjs` leest `~/.config/bonzaiwork/build.env` (`build-env.mjs`). Wat al in de omgeving staat, wint. Het
   standaardpad volgt `$XDG_CONFIG_HOME`; `BONZAIWORK_BUILD_ENV` noemt een ander bestand. De build stopt als een genoemd
   bestand niet bestaat, als het bestand buiten Windows door anderen te lezen is, of als het andere namen dan `BONZAIWORK_…`
   zet. Zie [desktop-en-verpakking](../desktop-en-verpakking/spec.md).
2. Zonder `BONZAIWORK_LITELLM_BASE_URL` stopt `package.mjs` met "BONZAIWORK_LITELLM_BASE_URL is required: it is baked into the
   build. Set it in the environment or in the build settings file (apps/bonzaiwork/build.env.example shows it)."
3. `scripts/build-electron-entry.mjs` toetst alles met dezelfde `readSettings` als de app straks gebruikt. Een fout stopt de
   build met code 1.
4. Het script bundelt de entry en `server-hooks.js` en schrijft `build-config.json`.

`readSettings` controleert in deze volgorde:

| Stap | Regel | Melding bij een fout |
|---|---|---|
| 1 | Het adres is gezet | "BONZAIWORK_LITELLM_BASE_URL is not set; it is baked into the build." |
| 2 | Het is een adres | de fout van `new URL` (`RG-17`) |
| 3 | Geen gebruikersnaam, wachtwoord, zoekdeel of fragment | "BONZAIWORK_LITELLM_BASE_URL must not contain credentials, a query or a fragment." |
| 4 | `https:`, of `http:` naar `localhost`, `127.0.0.1` of `[::1]` (`LOOPBACK_HOSTS`) | "BONZAIWORK_LITELLM_BASE_URL must use HTTPS (plain HTTP only for a loopback LiteLLM)." |
| 5 | Strepen aan het eind weg, dan een `/v1` aan het eind weg | – |
| 6 | Keystand leeg, `user` of `workspace`; hoofdletters tellen | `BONZAIWORK_KEY_MODE is "<waarde>"; use "user" (one key per person) or "workspace" (one key per project).` |

### 6.2 Starten

1. `desktop-main/main.ts` leest `build-config.json` (`readBakedSettings`). Zonder adres: "build-config.json has no
   litellmBaseUrl.". Een onbekende keystand leest hij als `user`.
2. Hij zet de instellingen en `SERVER_ENVIRONMENT_DEFAULTS` in `process.env`, elk alleen als daar nog niets staat, en
   `OPENWORK_SERVER_HOOKS` op de bundel `server-hooks.js` ernaast.
3. Hij registreert de keyopslag (`registerKeyStore(new SafeStorageKeyStore())`) en laadt dan pas upstream's `main.mjs`. De
   naam van de app verandert niet vóór dit punt en er wordt niet lang gewacht: Electron legt de naam van het item in de
   sleutelhanger vast vóór "ready".
4. De server laadt de hooks. `createServerHooks` leest de instellingen, kiest de keyopslag (meegegeven, geregistreerd, of
   geheugen) en maakt het lokale token. Gooit `readSettings` een fout, of geeft de module geen geldige hooks, dan stopt het
   starten van de server: `loadDownstreamServerHooks` vangt niets af en `server/server.ts` wacht erop buiten een `try`
   (`FR-100`). Een kapotte module geeft "OPENWORK_SERVER_HOOKS must default-export a function returning server hooks." of
   "OPENWORK_SERVER_HOOKS returned an invalid hooks object.". Alleen zonder `OPENWORK_SERVER_HOOKS` gedraagt de server zich als
   OpenWork.
5. De server luistert al. Verzoeken aan de routes van dit onderwerp wachten in `whenStarted`.
6. `startDownstreamServerHooks` roept `start(host)` aan. Is de opslag niet blijvend, dan logt hij "LiteLLM keys are kept in
   memory only; they are lost when the server stops.". Dan volgt een leesronde (6.3). Daarna gaan de wachtende verzoeken
   door, ook als de ronde mislukte (`finally`).
7. Pas dan start de engine, met de provider al in zijn config.

Mislukt `start`, dan logt `createCombinedHooks` "LiteLLM hooks failed to start" en gaan de andere onderdelen door.

### 6.3 Een leesronde: `refresh`

Aanroepers: de start, een geslaagde koppeling, elke ontkoppeling, en `POST /bonzaiwork/models/refresh`. Rondes lopen na
elkaar (`refreshing`), nooit tegelijk.

1. Bepaal de scopes: de persoon in `user`, elke workspace in `workspace`. Lees hun keys.
2. Neem elke verschillende key één keer, na elkaar. Vraag per key tegelijk `GET <basis>/v1/models` en
   `GET <basis>/model_group/info`.
3. Mislukt `/v1/models`: die key heeft geen modellen en de opgeschoonde tekst komt in `lastError`. Mislukken er meer, dan
   blijft de laatste staan.
4. Mislukt `/model_group/info`: de modellen blijven, zonder standen. Logregel "LiteLLM gave no reasoning levels".
5. Bewaar per scope de lijst van ids, in de volgorde van LiteLLM. Maak daarnaast één lijst van alle modellen, op id
   gesorteerd. Bieden twee keys hetzelfde model, dan gelden de standen van de laatst gelezen key (`RG-04`).
6. Is de server alleen-lezen gestart (`host.readOnly`), dan stopt het hier. De provider met het nieuwe lokale token komt dan
   niet in de engine (`RG-23`). De app ziet dit niet: `/bonzaiwork/status` heeft er geen veld voor.
7. Schrijf de provider met alle modellen (`updateEngineProviders`). Alleen als er iets veranderde, laat de server de engine
   opnieuw laden: `refreshProviders()` als hij draait, anders of bij een fout later (`markReloadPending`).
8. Logregel "LiteLLM provider configured" met `models` (aantal), `keyMode` en `error`.

Het lokale token is elke start anders, dus bij elke start is er een wijziging (afgeleid).

### 6.4 Een modelverzoek

1. De proxy vergelijkt het lokale token: eerst de lengte, dan in constante tijd (`sameToken`). Fout: 401.
2. Het pad moet op `FORWARDED_PATH` passen. Anders 404.
3. De workspace: uit het pad (ongebruikte vorm), anders uit de sessieheader, anders `default`.
4. De key via de resolver. Geen key: 401 `litellm_key_missing`; er gaat niets naar LiteLLM.
5. Het verzoek gaat naar `<basis>/v1/<pad>` met zoekdeel, methode en body als stroom, met alleen de toegestane headers en de
   echte key. Het stopsignaal van de engine gaat mee. Een doorverwijzing is een fout (`redirect: "error"`).
6. Lukt de verbinding niet: 502 `litellm_unreachable` en logregel "LiteLLM request failed".
7. Antwoordt LiteLLM met een fout: logregel "LiteLLM rejected a request", en `sanitizedFailure` leest hoogstens 64 KiB,
   haalt geheimen weg, neemt `error.message` (of de hele tekst) en geeft dezelfde status terug.
8. Anders gaat de body onaangeraakt terug, met alleen de toegestane headers. Een fout tijdens de stroom vangt de proxy niet
   op en logt hij niet (`RG-24`).

De weigeringen in stap 1, 2 en 4 geven geen logregel; alleen stap 6 en 7 loggen, met `path`, `workspaceId` en `reason` of
`status`.

`redactSecrets` vervangt eerst de meegegeven geheimen van minstens vier tekens, daarna alles wat op `KEY_LIKE` past
(`sk` of `bwk_local`, een `-` of `_`, en minstens zes tekens), door `[redacted]`.

### 6.5 Een key koppelen of vervangen: `putKey`

1. Bestaat het project niet: 404 `workspace_not_found`.
2. Alleen-lezen: 403 `read_only`.
3. Lees de body: hoogstens 4096 tekens, JSON, `key` na trimmen `/^\S{8,512}$/`. Anders 400 `invalid_key`.
4. Vraag LiteLLM met deze key om `/v1/models`. 401 of 403: 400 `key_rejected`, zonder
   logregel. Elke andere fout: 502 `litellm_unreachable` en de logregel "LiteLLM could not validate a key", met alleen
   `reason`, zonder de key.
5. Bewaar de key. Een oude wordt nu pas overschreven.
6. Doe een leesronde en geef de hele status terug.

Gaat stap 6 mis, dan antwoordt de server 500 terwijl de key al bewaard is (`RG-09`).

### 6.6 Ontkoppelen: `deleteKey`

Alleen-lezen: 403. Anders de key uit de opslag, een leesronde en de status. Er is geen controle of het project bestaat: ook
dan 200. De key wordt niet bij LiteLLM ingetrokken. Een project verwijderen roept dit **niet** aan (`BG-06`).

### 6.7 De eerste start en een nieuw project

`app/features/projects/project-form.tsx` › `useProjectDraft().create`:

1. Naam leeg: fout bij de naam. Key verplicht en leeg: fout bij de key. Stop.
2. In `user` met een getypte key: `keys.linkUser`. Mislukt dat, dan is er nog niets gemaakt. Lukt het, dan staat de nieuwe
   status er meteen en is `needsUserKey` (`app/app.tsx`) onwaar. Bestaan My agent en een project al, dan sluit de poort het
   scherm terwijl stap 3 tot en met 6 nog lopen: de app gaat naar `bounced` (het project waar de gebruiker naartoe wilde) of
   "For you", en `begin` in `onboarding.tsx` gaat aan het eind naar het nieuwe project. Een fout in die stappen is dan
   onzichtbaar (`RG-08`, afgeleid).
3. Alleen bij de eerste start: My agent maken of terugvinden (`ensurePersonalBrain`).
4. Het project maken en onthouden (`created`).
5. In `workspace` met een getypte key: `keys.linkProject` voor het project, dan voor My agent, na elkaar.
6. Projecten en status verversen.

Bij een geweigerde key in stap 5 blijven `created` en het scherm staan; de lijst van projecten ververst bewust niet, want
dan zou de poort het scherm sluiten. De volgende klik koppelt alleen nog. `takeKey` haalt de key pas uit het veld als hij
nodig is: gaat stap 3 of 4 mis in `workspace`, dan staat hij er nog. Sluit de gebruiker het venster na een weigering, dan
ververst `abandon` de lijst en staat het project er zonder key.

### 6.8 Een beurt die op de key stukloopt

1. De engine krijgt de fout van de proxy en meldt haar bij de beurt.
2. `app/backend/live/engine.ts` › `readChatError` voegt tekst, `responseBody` en `code` samen en kiest één van zeven
   oorzaken, in de volgorde van spec §9.
3. De app toont `TurnError` bij de beurt en bewaart de fout voor de kaart op "For you".

## 7. Contracten

### 7.1 Routes van de server

Uit `litellm/src/server-hooks.ts` › `routes`. Ze staan vóór de ingebouwde routes (`addDownstreamRoutes`).

- **client**: `Authorization: Bearer <token van de app>`.
- **host**: `X-OpenWork-Host-Token`; een gewoon token is niet genoeg. De desktop-app bewaart dit token in
  `<userData>/openwork-server-tokens.json`, leesbaar voor elk programma van dezelfde gebruiker (`BG-20`).
- Zonder geldig token: 401 `unauthorized`.
- Elke route kan 503 `starting` geven ("BonzaiWork is still starting.").

| Methode en pad | Wie | Invoer | Uitvoer | Fouten |
|---|---|---|---|---|
| GET en POST `/bonzaiwork/litellm/v1/*` | het lokale token, getoetst in de proxy | een verzoek in de vorm van OpenAI; `x-opencode-session` | het antwoord van LiteLLM | 401 `invalid_local_token`, 404 `unsupported_endpoint`, 401 `litellm_key_missing`, 502 `litellm_unreachable`, of de status van LiteLLM |
| GET en POST `/bonzaiwork/litellm/ws/:workspaceId/v1/*` | idem | idem, het project in het pad | idem | idem. Niets roept haar aan (`OV-09`) |
| GET `/bonzaiwork/status` | client | – | de status | – |
| POST `/bonzaiwork/models/refresh` | client | – | de status | – |
| PUT `/bonzaiwork/keys/user` | host | `{ "key": "…" }` | de status | 400 `invalid_key`, 400 `key_rejected`, 403 `read_only`, 502 `litellm_unreachable` |
| DELETE `/bonzaiwork/keys/user` | host | – | de status | 403 `read_only` |
| PUT `/bonzaiwork/keys/workspace/:workspaceId` | host | `{ "key": "…" }` | de status | als bij `user`, plus 404 `workspace_not_found` |
| DELETE `/bonzaiwork/keys/workspace/:workspaceId` | host | – | de status | 403 `read_only`; geen 404 |

Antwoorden van de status- en keyroutes hebben `cache-control: no-store`; hun fouten zijn `{ "code", "message" }`. De routes
kijken niet naar de keystand: een key van de persoon koppelen in `workspace` lukt, maar niets gebruikt hem (`RG-05`).

**Teksten van de status- en keyroutes.** De app toont ze niet; ze kiest haar eigen zin bij de code (§7.7).

| Code | Tekst |
|---|---|
| `invalid_key` | "Paste a LiteLLM virtual key." |
| `key_rejected` | "LiteLLM rejected this key." |
| `litellm_unreachable` | "LiteLLM could not be reached." |
| `read_only` | "This device is read-only." |
| `workspace_not_found` | "Workspace not found." |
| `starting` | "BonzaiWork is still starting." |

**Fouten van de proxy** hebben de vorm van OpenAI, omdat de engine die begrijpt:

| Bron | Vorm |
|---|---|
| De proxy zelf | `{ "error": { "message", "type": "bonzaiwork_litellm_error", "code": "<code>" } }` |
| LiteLLM, opgeschoond | `{ "error": { "message", "type": "litellm_error", "code": "<status als tekst>" } }`, met `retry-after` als LiteLLM die gaf |

| Code | Tekst |
|---|---|
| `invalid_local_token` | "This route only serves the local engine." |
| `unsupported_endpoint` | "This LiteLLM endpoint is not available through BonzaiWork." |
| `litellm_key_missing` | "No LiteLLM key is linked to this workspace. Add one in BonzaiWork settings." |
| `litellm_unreachable` | "LiteLLM could not be reached." |

De tekst uit een fout van LiteLLM is `error.message`; ontbreekt die, dan `error` als dat zelf tekst is, anders de hele tekst
van het antwoord. Is die leeg, dan "LiteLLM returned HTTP <status>". Alle fouten van de proxy hebben
`cache-control: no-store`. Uitzondering op de vorm: de 503 `starting` komt ook op de proxyroutes als `{ "code", "message" }`,
omdat het wachten (`whenStarted`) om elke route heen zit.

**Wat de proxy doorlaat:**

| Wat | Waarden |
|---|---|
| Eindpunten (`FORWARDED_PATH`) | `models`, `chat/completions`, `completions`, `responses`, `embeddings`, `audio/transcriptions`, `audio/translations` |
| Headers heen (`REQUEST_HEADERS`) | `content-type`, `accept`, `accept-encoding`, `openai-beta`, `x-stainless-retry-count`; plus `authorization` met de echte key |
| Headers terug (`RESPONSE_HEADERS`) | `content-type`, `cache-control`, `retry-after`, `x-request-id`, `openai-processing-ms` |

### 7.2 De status

```json
{
  "provider": "litellm",
  "litellmBaseUrl": "https://litellm.example.test",
  "keyMode": "workspace",
  "keyStorePersistent": true,
  "user": { "hasKey": false, "keyHint": null, "models": [] },
  "workspaces": [
    { "id": "ws_0123456789ab", "hasKey": true, "keyHint": "…0001", "models": ["model-a"] }
  ],
  "models": [{ "id": "model-a", "efforts": ["low", "medium", "high"] }],
  "defaultModel": "model-a",
  "preferredModels": ["model-a"],
  "lastError": null
}
```

- `keyHint` is `…` plus de laatste vier tekens. Een hele key staat er nooit in.
- `defaultModel` (`pickDefaultModel`): het model van de build als een key het biedt, anders het eerste van `models`, anders
  `null`. Het kijkt naar alle keys samen, niet per project.
- `lastError` hoort bij alle keys samen. De app leest het niet.

### 7.3 Wat LiteLLM moet kunnen

| Verzoek | Gelezen velden | Bij een fout |
|---|---|---|
| `GET /v1/models` | `data[].id` (niet-lege tekst) | bij koppelen: weigering of onbereikbaar; bij een leesronde: geen modellen voor deze key |
| `GET /model_group/info` | `data[].model_group`, `data[].supported_reasoning_efforts`; `null` en `[]` zijn geen standen; onbekende waarden vallen weg | modellen zonder standen |
| De zeven eindpunten onder `/v1/` | geen; alles gaat door | opgeschoond terug |

De effort-standen zijn, van snel naar diep: `none`, `minimal`, `low`, `medium`, `high`, `xhigh`, `max`
(`REASONING_EFFORTS`).

### 7.4 Het aanhaakpunt

`createServerHooks(options)` geeft `{ allowedProviderIds, routes, start(host) }`. `options` is voor tests: `settings`,
`keyStore`, `fetch`, `localToken`. Een route is `{ method, path, auth: "none" | "client" | "host-token", handle }`. Wat de
server aan `start` geeft en dit onderwerp gebruikt:

| Lid van `host` | Wat |
|---|---|
| `port`, `readOnly` | De poort waarop de server luistert; of hij alleen mag lezen |
| `workspaces()` | `{ id, path }[]` van alle projecten |
| `workspaceForSession(id)` | Het project van een sessie, of `null` |
| `updateEngineProviders({ providers, disabledProviders? })` | Vervangt de genoemde providers en de lijst van uitgezette; geeft terug of er iets veranderde |
| `reloadEngineProviders()` | Laat de engine opnieuw laden, nu of later |
| `externalFetch` | `net.fetch` in Electron, anders `fetch` |
| `log(level, message, fields)` | Het log van de server |

### 7.5 De keyopslag

`KeyStore` (`litellm/src/keys.ts`) is `get(scope)`, `set(scope, key)`, `delete(scope)` en `persistent`. Een scope is
`{ kind: "user" }` of `{ kind: "workspace", workspaceId }`. `KeyResolver` is `resolve({ workspaceId, userId })`; `userId` is
altijd `local` en wordt door geen resolver gebruikt.

### 7.6 De backend-interface van de app

`app/backend/types.ts` › `Backend`. Elke methode van `keys` geeft een nieuwe `AppStatus`.

| Methode | Echte app | Rechten |
|---|---|---|
| `status()` | GET `/bonzaiwork/status` | client |
| `keys.linkUser(key)` | PUT `/bonzaiwork/keys/user` | host |
| `keys.unlinkUser()` | DELETE `/bonzaiwork/keys/user` | host |
| `keys.linkProject(projectId, key)` | PUT `/bonzaiwork/keys/workspace/:id` | host |
| `keys.unlinkProject(projectId)` | DELETE `/bonzaiwork/keys/workspace/:id` | host |
| `keys.refreshModels()` | POST `/bonzaiwork/models/refresh` | client |
| `projects.usage(projectId)` | `null` zolang de proef op `/bonzaiwork/projects` faalt (nu altijd, want die route bestaat niet); slaagt ze, dan GET `/bonzaiwork/projects/:id/usage?period=month`, met `null` bij een fout | client |

```ts
type KeyState = { hasKey: boolean; keyHint: string | null; models: string[] };
type AppStatus = {
  litellmBaseUrl: string; keyMode: "user" | "workspace"; keyStorePersistent: boolean;
  user: KeyState; models: Model[]; defaultModel: string | null; preferredModels: string[]; readOnly: boolean;
};
type ChatError = {
  kind: "key_missing" | "key_rejected" | "budget_exceeded" | "rate_limited" | "litellm_unreachable" | "model_unavailable" | "unknown";
  detail: string | null;
};
type Usage = {
  period: "month"; spend: number; currency: string; maxBudget: number | null; budgetResetAt: number | null;
  byModel: { model: string; spend: number; tokens: number }[];
};
```

- De keys per project komen als `project.key` op elk project, niet in `AppStatus`.
- `readOnly` is waar als het venster geen host-token heeft. Een handeling die dat nodig heeft, verstuurt de app dan niet; ze
  geeft zelf `read_only` (`app/backend/live/http.ts` › `headers`).
- `readStatus` leest ontbrekende velden als "geen key", een onbekende keystand als `user`, en `keyStorePersistent` alleen als
  onwaar bij precies `false`.

### 7.7 Van code naar zin

`app/backend/errors.ts` › `sentenceFor` zoekt de zin bij de code in `app/copy/server.ts`. De tekst van de server toont de app
niet zolang ze de code kent. Het projectformulier heeft een eigen vertaling (`errorFor`). Alle zinnen staan in spec §9.

### 7.8 Gebeurtenissen

Er zijn geen eigen gebeurtenissen. De app leest de status opnieuw na een handeling, en bij terugkeer naar het
venster of een nieuw scherm als hij ouder is dan 30 seconden. De demo schrijft bij de key van een project `key.link` en
`key.unlink` in haar activiteitenlog; bij de key van de persoon niet.

## 8. Achtergrondwerk en tijden

Er is geen timer en geen interval. Modellen worden alleen gelezen op de momenten in 6.3.

**Tijden**

| Wat | Waarde | Naam en bestand |
|---|---|---|
| Wachten op de start van de hooks | 30 000 ms, dan 503 | in `whenStarted`, zonder eigen naam, `litellm/src/server-hooks.ts` |
| Thuis van een sessie opnieuw lezen | na 250 en 1000 ms | `SESSION_HOME_RETRY_DELAYS_MS`, `server/downstream-hooks.ts` |
| Een sessie opvragen bij de engine | 10 000 ms | in `readEngine`, zelfde bestand |
| Verzoeken naar LiteLLM | **geen grens, geen herhaling** | `litellm/src/proxy.ts` (`BG-02`) |
| Gewoon verzoek van de app | 30 000 ms | standaard in `attemptRequest`, `app/backend/live/http.ts` |
| "Check again" | 60 000 ms | `refreshModels`, `app/backend/live/index.ts` |
| Herhalen bij `starting` (`STARTING_CODES`), met controle van de engine | hoogstens 2 extra pogingen, elk na `whenStarting` | `request`, `app/backend/live/http.ts` |
| Die controle | elke 1500 ms, elk statusverzoek hoogstens 10 000 ms; opgeven na 20 000 ms met een fout van de engine, anders na 120 000 ms, met `engine_failed`. Daarna blijft `engineFailure` staan en mislukt elk verzoek dat `starting` krijgt direct, tot `retryEngine` ("Retry" in de balk van de app) | `waitForEngine`, `engineReady`, `app/backend/live/index.ts` |
| Herhalen zonder die controle | na `min(500 · 2^n, 2000)` ms, samen hoogstens 45 000 ms | `STARTING_PATIENCE_MS`, `app/backend/live/http.ts` |
| Proef of een route bestaat | 5000 ms | `probe`, zelfde bestand |
| Status vers | 30 000 ms | `useStatus`, `app/backend/queries.ts` |
| Projecten vers | 15 000 ms | `useProjects`, zelfde bestand |
| Verbruik vers | 60 000 ms | `useUsage`, zelfde bestand |
| Lezen mislukt | één herhaling; handelingen niet | `app/main.tsx` |

De app en de server wachten allebei 30 seconden. De app begint eerder te tellen en breekt dan af met "niet bereikbaar", dus
het antwoord `starting` ziet ze bij een gewoon verzoek meestal niet (`RG-22`, afgeleid).

**Grenzen**

| Wat | Waarde | Naam en bestand |
|---|---|---|
| Body bij koppelen | 4096 tekens | `KEY_BODY_LIMIT`, `litellm/src/server-hooks.ts` |
| Vorm van een key | 8 tot 512 tekens zonder witruimte | `readKey`, zelfde bestand |
| Onthouden sessies | 1000 | `workspaceForSession`, zelfde bestand |
| Foutantwoord van LiteLLM | 65 536 bytes | `ERROR_BODY_LIMIT`, `litellm/src/proxy.ts` |
| Kortste geheim dat weggehaald wordt | 4 tekens | `redactSecrets`, `litellm/src/keys.ts` |
| Lokaal token | 32 willekeurige bytes | `createServerHooks` |
| Model zonder bekende grens | 128 000 tokens context, 8 192 tokens uitvoer | `renderOpencodeV2Config`, `server/managed-opencode-v2.ts` |
| Budget: waarschuwing, op | 0,8 en 1 | `UsageSection`, `app/features/settings/group-toegang.tsx` |
| Budget benadrukt op Projects | 0,9 | `app/features/projects/projects-page.tsx` |

## 9. De app

### 9.1 Schermen en onderdelen

| Onderdeel | Toont en doet | Laden | Leeg (geen key) | Fout | Op slot |
|---|---|---|---|---|---|
| De poort (`app/app.tsx`, `onboarding/gate.ts`) | Kiest tussen het eerste scherm en de app | skelet, "Connecting to Bonzai" | `user`: altijd het eerste scherm. `workspace`: alleen als My agent of een eerste project ontbreekt | `Unavailable`: "The local server is not responding", de reden, "Retry"; bij elke mislukte `useStatus`, ook een latere (afgeleid) | – |
| Eerste start (`onboarding.tsx`) | Naam, starters, key, "Technical details" met het adres, "Create project" | knop "Creating project…" | keyveld verplicht | onder het veld, of onderaan het formulier | alleen-lezen, of een server zonder My agent: slot met reden, knop uit |
| New project (`new-project-dialog.tsx`) | Keyveld in `workspace`, "(optional)" | knop bezig | project zonder key | onder het veld, of bij het formulier (`errorFor`) | alleen-lezen |
| Keyveld (`components/ui/field.tsx` › `SecretInput`) | Verborgen tekst met oogknop; `take`, `has`, `focus`, `clear` | uitgeschakeld | "sk-…" als voorbeeld | rand en tekst; in een projectformulier haalt typen de fout weg | – |
| `KeyForm` (`settings/shared.tsx`) | "Connect Bonzai Key" en "Cancel"; onder het veld "Your administrator gave you the Bonzai Key" (`copy.settings.key.where`) | "Connecting…" | knop uit | onder het veld, in plaats van de hint, tot er opnieuw verstuurd wordt; het veld is leeg | niet uit bij alleen-lezen (`RG-16`) |
| Access van de app (`app-settings.tsx` › `AccessGroup`) | `user`: hint, "Replace", "Disconnect", "Models". `workspace`: alle niet-gearchiveerde projecten met hint, elk een link met de naam "Bonzai Key of <project>" voor schermlezers | skeletregel | slotchip "No Bonzai Key" | bovenaan het werkgebied | regel "Bonzai Keys stay in memory only until the app stops." zonder sleutelhanger |
| Access van een project (`group-toegang.tsx` › `KeySection`) | `workspace`: beheer. `user`: hint en "Open app settings" | – | slot en `KeyForm` | idem | idem |
| Settings, technische groep (`app-settings.tsx` › `TechnicalGroup`) | "Server" met het adres van LiteLLM, alleen lezen | skeletregel | – | – | – |
| Models (`models.tsx` › `KeyModelsRow`) | Aantal en "Check again" | knop uit, pictogram draait | "This Bonzai Key does not offer any models yet" | bovenaan het werkgebied | – |
| Usage (`group-toegang.tsx` › `UsageSection`) | Balk met bedrag en budget **[DEMO]** | – | alleen het bedrag als er geen budget is | – | live: slot met reden |
| Overzicht (`overview.tsx`, `project-settings.tsx`) | Hint; stip bij "Access" zonder key | – | "No Bonzai Key" | – | – |
| Invoervak (`chat/blocked.tsx`) | `KeyBlocked` met link "Connect Bonzai Key"; zin en bestemming hangen af van de keystand (`FR-087`) | – | invoer uit, vak zichtbaar | – | – |
| Beurt (`chat/message-view.tsx` › `TurnError`) | Oorzaak, knop, "Technical details" | – | – | is zelf de fout | – |
| For you (`home/attention-cards.tsx` › `FailedChatCard`) | Oorzaak, oplossing, "Retry" | knop uit | – | bovenaan het werkgebied | – |
| Pil (`shell/tab-bar.tsx` › `GatewayPill`) | Stip en woord, link naar Access | grijs, `aria-busy` | amber, "No Bonzai Key" | geen: ze kent de verbinding niet | – |

De tekst per toestand staat in spec §6 en §9.

**Een ontbrekende key elders.** Projects, de projectwisselaar, het zoekvenster, nieuwe sessie en de projectkeuze op "For
you" tonen "No Bonzai Key"; de key gaat vóór elke andere status.

- De wisselaar, nieuwe sessie en "For you" (`HomeComposer`) gebruiken `projectChipStatus` (`use-listed-projects.ts`).
  `projects-page.tsx` (`projectStatus`) en `command-palette.tsx` hebben elk een eigen versie van die regel. De zijbalk
  gebruikt `projectChipStatus` ook, maar toont niets voor `locked`.
- Op Projects staat `KeyLink` alleen als `SecondLine` niets anders te melden heeft en het project niet gearchiveerd is.
- In het zoekvenster staat de rij om met de getypte woorden een sessie te starten op slot (`intentLocked`): zonder key, en ook
  zonder startmodel.
- Bij nieuwe sessie heeft de knop van zo'n project een tooltip, `gateway.noKey`, ongeacht de keystand (`BG-19`).
- Een routine in zo'n project krijgt "Connect Bonzai Key" (`FixControl` in `routines-page.tsx`), een taak "This project has no
  Bonzai Key or model yet; connect one to start." en een opname de zin uit `RG-21`.

**Regels van het keyveld.** De waarde staat alleen in het invoerveld, niet in de React-staat; React hoort alleen of er iets
staat. `autoComplete="off"`, `autoCapitalize="off"`, `spellCheck={false}`, en `data-1p-ignore` en `data-lpignore` tegen
wachtwoordbeheerders.

**De plaats van de pil** hangt aan klassen op de pagina: `openwork-electron` samen met `openwork-platform-windows` of
`openwork-platform-linux` zet hem links (`app/lib/platform.ts` › `windowButtonsOnRight`).

### 9.2 Poorten en capabilities

| Poort | Echte app | Demo |
|---|---|---|
| `capabilities.usage` | uit: hangt aan een proef op `/bonzaiwork/projects`, en die route bestaat niet | aan |
| `capabilities.brains` | aan als de server My agent kent; zonder kan de eerste start niet beginnen | aan |
| `status.readOnly` | zonder host-token | nooit |

### 9.3 Gegevens

| Sleutel van de query | Wat | Verversen |
|---|---|---|
| `["status"]` | `AppStatus` | Het antwoord van elke keyhandeling in Settings gaat er direct in |
| `["projects"]` | Projecten met `project.key` | Na elke keyhandeling van een project en na "Check again" |
| `["usage", <id>]` | Verbruik | Alleen met de capability |

`projectHasKey(status, project)` en `projectModels(status, project)` zijn de enige twee plekken die de keystand vertalen naar
"heeft dit project een key" en "welke modellen". In `user` kijken ze naar de persoon, in `workspace` naar het project.

De echte backend houdt ook zelf de laatste status vast (`lastStatus`). `linkUser` en `unlinkUser` werken die niet bij, de
andere drie wel; de volgende `status()` herstelt dat.

### 9.4 Wat de demo naspeelt

`app/backend/demo/index.ts`, `seed.ts` en `replies.ts`:

- Beide keystanden: standaard `workspace`, met `?sleutel=gebruiker` (of `user`, of `?keyMode=user`) de andere. Leeg beginnen
  met `?demo=leeg`.
- Koppelen keurt alleen de vorm: begint met `sk-`, minstens 8 tekens, zonder `fout`, `wrong` of `invalid`. Weigering is
  `key_rejected` met status 401 (de server geeft 400). Elke key biedt alle modellen.
- "Check again" wacht 700 ms.
- Eén project zonder key, één mislukte sessie met een budget dat op is, en verzonnen verbruik. "budget op" of "#budget" in
  een bericht geeft een budgetfout, "#fout" een onbereikbare dienst.
- De meldingen "alleen in het geheugen" en alleen-lezen zijn in de demo niet te zien.

### 9.5 Testids met een vaste betekenis

De smoketest hangt aan `project-name`, `litellm-key-input`, `litellm-key-submit` en `litellm-server`. Het adres staat daarom
altijd in de pagina, ook als "Technical details" dicht is (`keepMounted`). Verder: `welcome`, `settings-key-state`,
`settings-key-models`, `settings-overview-key`, `gateway-pill`, `turn-error`, `attention-failed`, `routine-fix-key`.

### 9.6 Gaten in de app

Geen toestand "key ongeldig" (`BG-04`), geen melding bij een onleesbare key (`BG-07`), geen verwijzing naar wie het budget kan
verhogen (`BG-09`), twee zinnen per foutcode (`BG-11`), en teksten die niet passen bij de keystand (`BG-10`,
`BG-19`).

## 10. Schakelaars en koppelpunten

### 10.1 Instellingen van de build

| Variabele | Waarde | Gelezen door |
|---|---|---|
| `BONZAIWORK_LITELLM_BASE_URL` | verplicht adres | `readSettings` |
| `BONZAIWORK_KEY_MODE` | leeg of `user`, of `workspace` | `readKeyMode` |
| `BONZAIWORK_DEFAULT_MODEL` | id of leeg | `readSettings` (gebruik: [modellen](../modellen/spec.md)) |
| `BONZAIWORK_PREFERRED_MODELS` | ids met komma's; niet gezet is de ingebouwde lijst | `readPreferredModels` (idem) |
| `BONZAIWORK_BUILD_ENV` | pad naar het bestand met instellingen, dat dan moet bestaan; leeg is geen bestand; de regels staan in §6.1 | `scripts/build-env.mjs` |

Dezelfde vier `BONZAIWORK_…`-instellingen worden ook bij het starten uit de omgeving gelezen, en winnen dan van de ingebakken
waarde, ook in een verpakte app (`BG-12`). Een ongeldige waarde uit de omgeving laat de server niet starten (`FR-100`).

### 10.2 Omgeving van de server

`policy/src/index.ts` › `SERVER_ENVIRONMENT_DEFAULTS`:

| Variabele | Waarde | Doet |
|---|---|---|
| `OPENWORK_DISABLE_FREE_INFERENCE`, `OPENWORK_DISABLE_HOSTED_MODELS`, `VITE_DISABLE_OPENWORK_MODELS` | `1` | Gratis en gehoste modellen van OpenWork uit |
| `OPENCODE_DISABLE_MODELS_FETCH` | `1` | Geen catalogus ophalen. Werkt alleen voor engine v1; v2 krijgt deze variabele niet |
| `OPENCODE_MODELS_URL` | `http://127.0.0.1:9/` (`OFFLINE_MODELS_URL`) | Catalogusadres dat het apparaat niet verlaat |
| `OPENCODE_CLAUDE_PATH` | `/nonexistent/bonzaiwork/claude-code-disabled` (`NO_CLAUDE_CODE_PATH`) | De engine vindt geen Claude Code. Leeg zou "zoek op PATH" betekenen |
| `OPENWORK_SERVER_HOOKS` | pad naar `server-hooks.js`; gezet door `main.ts` | Laadt de hooks. Zonder deze variabele gedraagt de server zich als OpenWork, dus **zonder** LiteLLM-slot |

### 10.3 Vlaggen

Geen eigen vlag. `bonzaiworkRootChats` (standaard uit) verandert de map waarin de engine draait, niet de key: die volgt het
thuis. Zie [project-chat-root](../project-chat-root/spec.md).

## 11. Ontwerpkeuzes en wat niet gekozen is

| # | Keuze | Waarom | Niet gekozen | Bron |
|---|---|---|---|---|
| 1 | Eén provider, op twee plekken afgedwongen | Keys, kosten en modellen centraal; één plek bleek niet genoeg | Alleen de lijst in de server: een provider uit een project werkte toch. Een tweede provider voor ontwikkelen: gebruik een lokale LiteLLM | [`litellm-enige-provider`](../../kennisbank/knowledge/besluiten/platform/litellm-enige-provider.md) |
| 2 | Hooks gaan vóór het beleid van OpenWork | Dat beleid verdwijnt zodra er geen aanmelding bij OpenWork is | Het beleid van Den gebruiken | [`referentie.md`](../../referentie.md) |
| 3 | Een lokale route voegt de key toe | Zo staat de key nooit in een config, een omgevingsvariabele of een log | De key in de engineconfig: dat verbiedt `E5` | [`keys-keychain-proxy`](../../kennisbank/knowledge/besluiten/platform/keys-keychain-proxy.md) |
| 4 | Keyopslag in hetzelfde proces als de server | De server draait daar toch; keys gaan niet over het berichtenkanaal | Het berichtenkanaal van de desktop-app, dat de referentie voorstelde | idem; `K2` |
| 5 | De key kiezen met de sessieheader | De engine stuurt hem bij elk verzoek mee | Een adres per project. Niet nodig; de route ervoor bestaat nog (`OV-09`) | README, "Hoe het in elkaar zit" |
| 6 | Geen terugval op een andere key | Verbruik bij het verkeerde project is erger dan een weigering (afgeleid uit de test als aanvaller) | De key van My agent of de persoon | [`chat-draait-in-de-root-van-my-agent`](../../kennisbank/knowledge/besluiten/breinen/chat-draait-in-de-root-van-my-agent.md); `proxy.test.ts` |
| 7 | Twee keystanden, gekozen bij het bouwen | Beide werkwijzen bestaan: een key per persoon en een key per project | Er één schrappen. Een onbekende waarde stil als `user` lezen, zoals eerst gebeurde | [`key-per-gebruiker-of-project`](../../kennisbank/knowledge/besluiten/platform/key-per-gebruiker-of-project.md) |
| 8 | Elke key zijn eigen modellijst, de engine alle modellen | LiteLLM kan keys verschillende modellen geven; de engine heeft één provider | Eén lijst voor alle projecten | idem |
| 9 | Het adres zit in de build | Besluit van de eigenaar; verdere reden niet vastgelegd | De gebruiker het adres laten invullen | [`litellm-url-ingebakken`](../../kennisbank/knowledge/besluiten/platform/litellm-url-ingebakken.md) |
| 10 | Eerst controleren, dan bewaren | Een geweigerde key vervangt zo nooit een goede (afgeleid) | Bewaren en later merken dat hij niet werkt | code |
| 11 | Een vaste lijst eindpunten en headers | De engine kan niet bij beheerroutes van LiteLLM, en gegevens over de key komen niet terug (afgeleid uit de tests) | Alles doorlaten | code; `proxy.test.ts` |
| 12 | Claude Code via een onbestaand pad én de engineregel | De engine startte `claude` al bij het laden van een map, buiten LiteLLM om | Een eigen weigerroute: vraagt een nieuwe wijziging in upstream en voegt weinig toe | [`claude-agent-niet-weigeren`](../../kennisbank/knowledge/besluiten/platform/claude-agent-niet-weigeren.md) |
| 13 | Catalogusadres op poort 9 van het eigen apparaat | `E6`; de modellen komen uit LiteLLM | De catalogus van OpenWork | [`geen-modelcatalogus`](../../kennisbank/knowledge/besluiten/platform/geen-modelcatalogus.md) |
| 14 | De app gebruikt alleen engine v2 | Alleen daar is het slot bewezen | Ook v1 gebruiken | [`alleen-engine-v2`](../../kennisbank/knowledge/besluiten/platform/alleen-engine-v2.md) |
| 15 | De naam van de app verandert pas na "ready" (voorlopig) | Anders zijn alle bewaarde keys onleesbaar | De naam eerder zetten; een wijziging in `main.mjs`; een naam via `desktop-bootstrap.json` | [`naam-pas-na-ready`](../../kennisbank/knowledge/besluiten/platform/naam-pas-na-ready.md) |
| 16 | Een eigen aanhaakpunt in de server | De extensies van OpenWork zijn JSON in, JSON uit en kunnen geen stroom dragen | Een extensie | [`server-hooks-aanhaakpunt`](../../kennisbank/knowledge/besluiten/platform/server-hooks-aanhaakpunt.md) |
| 17 | Effort-standen uit LiteLLM, los van de modellen gelezen | Een eigen tabel loopt achter; LiteLLM kan de informatie weigeren zonder dat modellen wegvallen | Een eigen tabel; de engine laten raden | [`effort-standen-uit-litellm`](../../kennisbank/knowledge/besluiten/functies/effort-standen-uit-litellm.md) |
| 18 | Routes wachten op de start | Een key die heel vroeg werd gekoppeld, kreeg ten onrechte 404 | Meteen antwoorden | README, "Merge-test" |
| 19 | De key staat niet in de React-staat | Anders kan hij lekken via hulpmiddelen voor ontwikkelaars, hertekenen of foutrapporten | Een gewoon invoerveld | opmerking bij `SecretInput` |
| 20 | De pil zegt alleen of er een key is | De app weet niet of de verbinding werkt en beweert dat dan ook niet (`P4`) | Groen bij een werkende verbinding, zoals `ui-v3.md` tekende | opmerking bij de teksten van de pil |
| 21 | De pil links op Windows en Linux | Het systeem tekent rechts zijn knoppen | Eigen vensterknoppen | [`ui-v3.md`](../../ui-v3.md) (V3-15) |
| 22 | Verbruik op slot in plaats van nep of weg | De echte app doet niet alsof | Nepbedragen; de rij verbergen | [`live-doet-niet-alsof`](../../kennisbank/knowledge/besluiten/platform/live-doet-niet-alsof.md) |
| 23 | Een fout staat bij haar veld, een toast bevestigt alleen | Een fout die verdwijnt, neemt de oplossing mee | Een rode toast | [`fouten-op-hun-plek`](../../kennisbank/knowledge/besluiten/functies/fouten-op-hun-plek.md) |
| 24 | Strepen aan het eind weghalen zonder regex | De regex zoekt kwadratisch terug (melding van CodeQL) | `/\/+$/` | opmerking bij `trimTrailingSlashes` |

## 12. Verschillen tussen documentatie en code

Spec §13 noemt K1 tot en met K15. Voor wie bouwt komen daar deze bij:

| Plek | Zegt | De code |
|---|---|---|
| [`referentie.md`](../../referentie.md) §6 | `enabled_providers` en `model` in de config | Een lijst in de server plus regels in de engine; geen `model` (K3) |
| README, "Ontwikkelen" | Laad `litellm/dist/server-hooks.js` | De app gebruikt de gecombineerde bundel uit `hooks/`. Met alleen die van `litellm/` ontbreken alle andere onderdelen (K11) |
| README | De modellen zijn de vereniging van alle keys | Klopt voor de engine; elke key heeft daarnaast een eigen lijst |
| Opmerking in `app/features/projects/project-form.tsx` | Zinnen staan in `SERVER_MESSAGES` in `live/http.ts` | Die tabel bestaat niet; het is `app/backend/errors.ts` met `app/copy/server.ts` |
| Opmerking bij `request` in `app/backend/live/http.ts` | Een Nederlandse zin | De zinnen zijn Engels |
| Opmerking bij `attempt` in `app/features/settings/shared.tsx` | Een fout als toast | Een melding bovenaan het werkgebied (`reportFailure`) |
| Opmerking in `scripts/smoke-packaged.mjs` | Een nieuw project begint met alleen de voorkeursmodellen | Elk project heeft alle modellen van zijn key |
| Opmerking bij `KeyMode` in `policy/src/index.ts` | Koppelt elke stand aan een soort build | De code maakt dat onderscheid niet; de build kiest |
| `policy/README.md` | Vier bestanden in `src/`; gebruikt door `brains`, `litellm`, `today`, de app en de demo | Het zijn er zes: ook `team-action.ts` (de soorten acties en de foutentabel, zie [teamkennis](../teamkennis/plan.md) §7.3) en `personal-connections.ts` (de regel voor namen en het voorvoegsel `my_`, zie [personal-connections](../personal-connections/plan.md) §2.2). `@bonzaiwork/connections` gebruikt het pakket ook |

**Dood of ongebruikt:** de `ws/`-routes; `ProxyOptions.userId`; de parameter `signal` van `listLiteLLMModels`;
`isAllowedProvider` buiten de tests; `name` in `LiteLLMModel`; `lastError` voor de app.

## 13. Tests en metingen

**De tests zijn voor deze specificatie niet opnieuw gedraaid door de schrijver van dit plan.** Bij het onderzoek ervoor zijn
twee pakketten wel gedraaid, met Bun 1.4.5 (de CI gebruikt 1.3.13): `policy/` 32 van 32 groen (14 in
`policy.test.ts`; de andere 18 gaan over projectmapnamen en persoonlijke connecties en horen bij andere onderwerpen), en
`proxy.test.ts` 15 van 15 groen in een losse kopie. De servertests, de tests van de app, de e2e en de smoketest zijn
alleen gelezen.

### 13.1 Wat er is

| Test | Bewijst | Draaien |
|---|---|---|
| `policy/test/policy.test.ts` | Alleen `litellm`; de vorm van de provider zonder key; varianten zijn precies de standen; catalogus en Claude Code dicht; regels voor adres en keystand; strepen weghalen in lineaire tijd; standaardmodel | `pnpm --filter @bonzaiwork/policy test` |
| `litellm/test/proxy.test.ts` | Lokaal token; vaste eindpunten; tokenwissel; eigen key per project, ook tegelijk; stroom zonder wachten; geen key in fouten; geen key is geen verzoek; vervalst project kiest geen key; `user` gebruikt altijd één key; routes wachten op de start; geweigerde key niet in het antwoord; eigen modellijst per key | `pnpm --filter @bonzaiwork/litellm test` |
| `litellm/e2e/engine.e2e.ts` | Met de echte server en engine en een nagespeelde LiteLLM, in stand `workspace`: het slot, twee keys, effort-standen, Claude Code, key-route zonder host-token, en geen key op schijf of in het log | `pnpm --filter @bonzaiwork/litellm e2e` (haalt de eerste keer de engine op) |
| `apps/server/test/downstream-hooks.test.ts` | Zonder hooks verandert niets; de lijst werkt zonder beleid; volgorde van de regels; een hook kan geen provider toestaan; het thuis van een sessie, ook na een mislukte leesactie | `cd apps/server && bun test --conditions=development test/downstream-hooks.test.ts` |
| `hooks/test/server-hooks.test.ts` | De gecombineerde bundel geeft de lijst en de routes door | `pnpm --filter @bonzaiwork/server-hooks test` |
| `packages/bonzaiwork-brains/e2e/project-chat-root.e2e.ts` | De key volgt het project, ook als de engine in de map van My agent draait, bij subsessies en afsplitsingen | `pnpm --filter @bonzaiwork/brains e2e:root` |
| `app/features/onboarding/onboarding.test.tsx` | Volgorde en herstel van de eerste start in beide standen; Enter; alleen-lezen; niets dubbel | `pnpm --filter @bonzaiwork/app test` |
| `app/features/onboarding/gate.test.ts` | Wanneer het eerste scherm nodig is | idem |
| `app/features/projects/new-project-dialog.test.tsx` | Enter in het keyveld maakt één project; alleen-lezen; fouten bij de naam | idem |
| `app/backend/live/engine.test.ts` | Oorzaak van een fout: gestopt, 401, budget met 400, 429, onbekend | idem |
| `app/backend/live/http.test.ts` | Eén zin per code; geen ruwe tekst; wachten tijdens het starten | idem |
| `app/backend/live/models.test.ts`, `app/backend/models.test.ts` | Modellen per key; in `user` die van de persoon | idem |
| `app/backend/demo/index.test.ts` | Een mislukte sessie door het budget op "For you" | idem |
| `app/copy.test.ts` | De naam van de leverancier staat niet in de teksten | idem |
| `scripts/build-env.test.mjs` | Het bestand met instellingen van de build | `node --test apps/bonzaiwork/scripts/*.test.mjs` |
| `scripts/smoke-packaged.mjs` | De verpakte Linux-app: adres zichtbaar, key koppelen aan My agent en project, één beurt met die key, geen key in een feedbackrapport, geen verkeer naar `*.openworklabs.com` | bouw met `BONZAIWORK_LITELLM_BASE_URL=http://127.0.0.1:4010 node apps/bonzaiwork/scripts/package.mjs --dir --linux`, dan `xvfb-run -a node apps/bonzaiwork/scripts/smoke-packaged.mjs` |

### 13.2 Niet getoetst

- **Opslag:** `SafeStorageKeyStore` heeft geen test; de sleutelhanger van macOS en Windows is voor deze stand niet geprobeerd.
- **Server:** het stoppen van de start bij een foute instelling (de losse stappen wel: `policy.test.ts` en
  `downstream-hooks.test.ts`), de grenzen uit `NFR-06`, een antwoord dat halverwege afbreekt, ontkoppelen, alleen-lezen,
  de 503 na 30 seconden, de route om te verversen, de 502, de `ws/`-routes, een LiteLLM die niet antwoordt.
- **App:** `SecretInput`, `KeyForm`, `AccessGroup`, `KeySection`, `UsageSection`, `GatewayPill`, `KeyBlocked`, de keycodes van
  `errorFor`, de links in `TurnError`, ontkoppelen in `user`, en de oorzaken key ontbreekt, onbereikbaar en model niet
  beschikbaar (`OV-01`, `OV-13`).
- **Buiten de code:** een echte LiteLLM (volgens de README voor het laatst op versie `v0.18.63` van OpenWork), en engine v1.
- **Windows:** of de engine een programma start dat op het pad van `NO_CLAUDE_CODE_PATH` in de schijfroot staat (`BG-21`).
- De smoketest ziet het eigen netwerkverkeer van engine v2 niet. De lekscan slaat bestanden boven 50 MB over.

## 14. Code-kaart en herleidbaarheid

### 14.1 Waar wat staat

**Regels en server**

| Bestand | Wat |
|---|---|
| `policy/src/index.ts` | Toegestane provider, `readSettings`, provider voor de engine, effort-standen, omgeving. Bevat ook constanten van andere onderwerpen |
| `policy/test/policy.test.ts` | Tests |
| `policy/package.json`, `policy/tsconfig.json`, `policy/README.md` | Het pakket. De README is niet volledig (§12) |
| `litellm/src/keys.ts` | `KeyStore`, resolvers, registratie, `redactSecrets` |
| `litellm/src/proxy.ts` | De route naar LiteLLM, modellen en standen lezen, `LiteLLMError` |
| `litellm/src/server-hooks.ts` | Routes, status, leesronde, start |
| `litellm/src/index.ts` | Exports |
| `litellm/test/proxy.test.ts`, `litellm/e2e/engine.e2e.ts` | Tests en e2e |
| `litellm/package.json`, `litellm/tsconfig.json` | Het pakket; exports `.`, `./server-hooks` en `./keys` |
| `hooks/src/server-hooks.ts`, `hooks/test/server-hooks.test.ts` | De gecombineerde bundel (gedeeld met andere onderwerpen) |
| `hooks/package.json`, `hooks/tsconfig.json`, `hooks/README.md` | Het pakket van de gecombineerde bundel |
| `server/downstream-hooks.ts` | Aanhaakpunt: lijst, regels, routes, `host` (gedeeld) |
| `server/organization-provider-gate.ts` | De hooks gaan voor (gewijzigd in upstream) |
| `server/managed-opencode-v2.ts` | Regels in de engineconfig (gewijzigd in upstream) |
| `server/server.ts` | Laadt en start de hooks (gewijzigd in upstream) |
| `apps/server/test/downstream-hooks.test.ts` | Tests van het aanhaakpunt |
| `packages/bonzaiwork-brains/e2e/project-chat-root.e2e.ts` | Bewijs dat de key het project volgt (gedeeld met [project-chat-root](../project-chat-root/spec.md)) |
| `PATCHES.md` | De lijst van wijzigingen in upstream |

Van upstream, alleen gelezen: `server/engine-v2-preview.ts` (geeft providers aan de engine), `openwork-runtime-config.ts` (engine
v1), `runtime-opencode-config-store.ts`, `opencode-v2-session-home.ts`, `opencode-models-url.ts`, `server-fetch.ts`,
`cloud-provider-sync.ts` en `free-auto/settings.ts`.

**Desktop en build**

| Bestand | Wat |
|---|---|
| `desktop-main/main.ts` | Instellingen, omgeving, registratie van de opslag |
| `desktop-main/safe-storage-key-store.ts` | `SafeStorageKeyStore` |
| `scripts/build-electron-entry.mjs`, `scripts/package.mjs` | Toetsen, bundelen, inbakken |
| `scripts/build-env.mjs`, `scripts/build-env.test.mjs`, `apps/bonzaiwork/build.env.example` | Bestand met instellingen van de build, test, sjabloon |
| `scripts/smoke-packaged.mjs` | Smoketest |
| `.github/workflows/bonzaiwork.yml` | CI |

**App: gegevens en teksten**

| Bestand | Wat |
|---|---|
| `app/backend/types.ts` | `KeyMode`, `KeyState`, `AppStatus`, `ChatError`, `Usage`, `Backend.keys` |
| `app/backend/queries.ts`, `app/backend/models.ts` | Queries, `projectHasKey`, `projectModels` |
| `app/backend/errors.ts`, `app/lib/errors.ts`, `app/lib/recent-errors.ts` | Van code naar zin; recente fouten |
| `app/backend/select.ts`, `app/main.tsx` | Echt of demo; instellingen van de queries |
| `app/backend/live/index.ts`, `live/http.ts`, `live/engine.ts` | Status en keys; verzoeken; `readChatError` |
| `app/backend/demo/index.ts`, `demo/seed.ts`, `demo/replies.ts` | De demo |
| `app/copy.ts`, `app/copy/server.ts`, `copy/shell.ts`, `copy/session.ts`, `copy/global.ts` | Teksten |
| `app/lib/platform.ts`, `app/lib/native-app-name.ts`, `app/lib/router.ts` | Plaats van de pil; naam na "ready"; adressen |

**App: schermen**

| Bestand | Wat |
|---|---|
| `app/app.tsx` | De poort en `Unavailable` |
| `app/features/onboarding/onboarding.tsx`, `first-start.ts`, `gate.ts` | Eerste start |
| `app/features/projects/project-form.tsx`, `new-project-dialog.tsx` | Keyveld en volgorde |
| `app/components/ui/field.tsx`, `failure.tsx`, `toast.tsx` | `SecretInput`; meldingen |
| `app/components/ui/progress.tsx` | `Progress`, de balk van het verbruik **[DEMO]** |
| `app/features/settings/shared.tsx`, `app-settings.tsx`, `group-toegang.tsx`, `models.tsx`, `overview.tsx`, `project-settings.tsx` | Beheer, modellen, verbruik, overzicht |
| `app/features/chat/blocked.tsx`, `message-view.tsx` | Geblokkeerd invoervak; mislukte beurt |
| `app/features/home/attention-cards.tsx` | Kaart van een mislukte sessie of routine |
| `app/features/shell/tab-bar.tsx`, `command-palette.tsx`, `sidebar.tsx` | De pil; zoeken; zijbalk |

Schermen die alleen vragen of er een key is: `app/features/chat/chat-view.tsx`, `composer.tsx`, `project-home.tsx` en
`model-picker.tsx`; `app/features/home/home-page.tsx` en `home-composer.tsx`; `app/features/project/project-switcher.tsx`;
`app/features/projects/projects-page.tsx` en `use-listed-projects.ts`; `app/features/recordings/recording-detail-page.tsx`;
`app/features/routines/routines-page.tsx`; `app/features/sessions/new-session-page.tsx`;
`app/features/today/today-sections.tsx`.

**App: tests:** `app/features/onboarding/onboarding.test.tsx` en `gate.test.ts`,
`app/features/projects/new-project-dialog.test.tsx`, `app/backend/live/engine.test.ts`, `http.test.ts` en `models.test.ts`,
`app/backend/models.test.ts`, `app/backend/demo/index.test.ts`, `app/copy.test.ts`.

### 14.2 Van eis naar code en test

"–" betekent: geen test gevonden.

| Eisen in spec.md | Code | Tests |
|---|---|---|
| FR-001, FR-002 | `ALLOWED_PROVIDER_IDS`; `downstreamProviderGate`; `organizationProviderGate` | `policy.test.ts`, `proxy.test.ts`, `downstream-hooks.test.ts`, `engine.e2e.ts` |
| FR-003, FR-004 | `downstreamEnginePolicies`; `renderOpencodeV2Config` | `downstream-hooks.test.ts`, `engine.e2e.ts` |
| FR-005 | `HIDDEN_PROVIDER_IDS`; `refresh`; `renderOpencodeV2Config` | `proxy.test.ts`, `engine.e2e.ts` (alleen `litellm` aangeboden) |
| FR-006 | `pushAndConfirmProviders` met de lijst; de engineregels | `engine.e2e.ts` (project, omgeving, `auth.json`); het eigen configbestand van de gebruiker: – |
| FR-007, FR-008 | `SERVER_ENVIRONMENT_DEFAULTS`, `OFFLINE_MODELS_URL` | `policy.test.ts`; `smoke-packaged.mjs` (geen verkeer naar OpenWork) |
| FR-009, FR-010 | `NO_CLAUDE_CODE_PATH`; de engineregels | `policy.test.ts`, `engine.e2e.ts`; op Windows: – (`BG-21`) |
| FR-011, FR-012 | `app/backend/live/engine.ts`: het basispad `/workspace/:id/opencode2` (FR-011) en `PROVIDER_ID`, zonder scherm voor providers (FR-012) | – |
| FR-013 | `liteLLMProviderEntry` | `policy.test.ts`, `engine.e2e.ts` |
| FR-014, FR-015 | `createServerHooks`; `sameToken` | `proxy.test.ts` (weigering); wisselen per start: – |
| FR-016, FR-017 | `FORWARDED_PATH`; de methoden in `routes` | `proxy.test.ts` (`key/generate` geweigerd) |
| FR-018, FR-019 | `createLiteLLMProxy`, `REQUEST_HEADERS` | `proxy.test.ts`, `engine.e2e.ts` |
| FR-020, FR-021 | `RESPONSE_HEADERS`; de body als stroom | `proxy.test.ts` |
| FR-022 tot en met FR-024 | `signal`, `redirect: "error"`; `externalFetch` | – |
| FR-025 tot en met FR-027 | `workspaceForSession`; `createSessionWorkspaces` | `proxy.test.ts`, `downstream-hooks.test.ts`, `project-chat-root.e2e.ts` |
| FR-028 | `PerUserKeyResolver` | `proxy.test.ts` |
| FR-029, FR-030 | `PerWorkspaceKeyResolver`; `litellm_key_missing` | `proxy.test.ts`, `project-chat-root.e2e.ts`, `engine.e2e.ts` |
| FR-031 | `SESSION_HOME_RETRY_DELAYS_MS` | `downstream-hooks.test.ts` |
| FR-032 | `sessionWorkspaces` | – (grens van 1000) |
| FR-033, FR-034 | `sanitizedFailure`, `redactSecrets` | `proxy.test.ts`, lekscan in `engine.e2e.ts` |
| FR-035, FR-036 | `ERROR_BODY_LIMIT`; 502 | – |
| FR-037 | `log` in `proxy.ts` (alleen de verbinding en het antwoord); `log` in `putKey` (alleen `reason`, niet bij 401 of 403) | lekscan in `engine.e2e.ts` |
| FR-038 | `readKey` | – |
| FR-039, FR-040 | `putKey` | `proxy.test.ts` (geweigerde key); 429 en 500: – |
| FR-041 | `refresh`, `status` | `proxy.test.ts` |
| FR-042 | `auth` per route | `engine.e2e.ts` (401 zonder host-token) |
| FR-043 | `read_only` in de server; `headers` in `live/http.ts` | `http.test.ts` (de zin), `onboarding.test.tsx`; de server: – |
| FR-044 tot en met FR-046 | `knownWorkspace`, `deleteKey`, `putKey` | – |
| FR-047 tot en met FR-050 | `SafeStorageKeyStore` | – ; de smoketest gebruikt hem, zonder het bestand te bekijken |
| FR-051 | `registerKeyStore`, `KEY_STORE_GLOBAL` | `smoke-packaged.mjs` (indirect) |
| FR-052 | `desktop-main/main.ts`; `app/lib/native-app-name.ts` | – |
| FR-053, FR-054 | `status`, `keyHint` | `proxy.test.ts` |
| FR-055 tot en met FR-057 | `modelsByScope`; `projectModels` | `proxy.test.ts`, `models.test.ts` (beide) |
| FR-058 | aanroepers van `refresh` | `proxy.test.ts` (start en koppelen); ontkoppelen en verversen: – |
| FR-059 | `listLiteLLMEfforts` | `proxy.test.ts`, `engine.e2e.ts` |
| FR-060 | `refresh`, de `catch` per key | – |
| FR-061 | `whenStarted` | `proxy.test.ts` (wachten); de 503: – |
| FR-062 | `request`, `STARTING_CODES`; `waitForEngine`, `engineReady` | `http.test.ts`; `engine_failed`: – |
| FR-063 | `start` met `finally` | – |
| FR-064 tot en met FR-067 | `readSettings`, `readKeyMode`; `package.mjs`; `build-electron-entry.mjs` | `policy.test.ts`, `build-env.test.mjs` |
| FR-068 | `readStatus` | – (onbekende waarde) |
| FR-100 | `loadDownstreamServerHooks`; `createServerHooks` met `readSettings`; `server/server.ts` | `downstream-hooks.test.ts` (kapotte module), `policy.test.ts` (de waarden); dat de server dan niet start: – |
| FR-069 tot en met FR-071 | `SecretInput`, `takeKey` | `onboarding.test.tsx` (key blijft staan tot hij gebruikt wordt); de rest: – |
| FR-072, FR-073 | `asksKey`, `KeyField`; `KeyForm` (de hint in Settings) | `onboarding.test.tsx`, `new-project-dialog.test.tsx` (deels) |
| FR-074 tot en met FR-076 | `useProjectDraft`, `useFirstStart` | `onboarding.test.tsx` |
| FR-077 | `KeyField`; `KeyForm` | – |
| FR-078 tot en met FR-082 | `AccessGroup`, `KeySection`, `KeyModelsRow`, `KeyForm`, `errorFor`, `attempt`, `overview.tsx`, `project-settings.tsx` | – |
| FR-083 | `app/copy.ts` en `app/copy/`; het adres in `onboarding.tsx` en `app-settings.tsx` › `TechnicalGroup` | `copy.test.ts` (de naam); het adres: `smoke-packaged.mjs` (alleen het eerste scherm) |
| FR-084 | `command-palette.tsx` | – |
| FR-085 | `app.tsx`, `needsFirstStart` | `gate.test.ts` (eerste start); de poort in `user`: – |
| FR-086, FR-087 | `chatBlocked`, `KeyBlocked`, `KeyLink` | – |
| FR-088, FR-089 | `readChatError`, `TurnError` | `engine.test.ts` (vier van zeven oorzaken) |
| FR-090 | `retryTurn` in `chat-view.tsx`, `FailedChatCard`; zie [chat](../chat/plan.md) en [voor-jou](../voor-jou/plan.md) | – |
| FR-091 | `Unavailable` | – |
| FR-092 tot en met FR-095 | `GatewayPill`, `windowButtonsOnRight` | – |
| FR-096, FR-097 | `UsageSection`, `capabilities.usage` | – |
| FR-098, FR-099 | `readDemoOptions`, `validateKey` | de tests van de app draaien op de demo, in beide standen; de regels van `validateKey` deels in `onboarding.test.tsx` |
| FR-101 | `seed.ts`, `replies.ts` in `app/backend/demo/` | `demo/index.test.ts` (de mislukte sessie); de rest: – |

## 15. Herbouwen: volgorde, afhankelijkheden en valkuilen

### 15.1 Wat er eerst moet zijn

| Nodig | Waarvoor | Specificatie |
|---|---|---|
| Een server met een aanhaakpunt: eigen routes, een lijst van providers, regels voor de engine, het thuis van een sessie | Alles op de server | [upstream-fork](../upstream-fork/spec.md), [engine-en-toegang](../engine-en-toegang/spec.md) |
| Een desktop-entry die vóór de server draait, en een build die waarden inbakt | Keyopslag, adres, keystand | [desktop-en-verpakking](../desktop-en-verpakking/spec.md) |
| De backend-interface met een echte en een demo-versie | De app | [frontend-contract-en-demo](../frontend-contract-en-demo/spec.md) |
| My agent en projecten | De eerste start en keys per project | [onboarding](../onboarding/spec.md) |

[modellen](../modellen/spec.md) en [instellingen](../instellingen/spec.md) bouwen op dit onderwerp voort.

### 15.2 Volgorde

1. `policy/`: de lijst, `readSettings` en de provider voor de engine, met tests.
2. `keys.ts`: opslag in het geheugen, resolvers en opschonen.
3. `proxy.ts`, tegen een nagespeelde LiteLLM. Schrijf hier eerst de tests als aanvaller.
4. De twee wijzigingen in de server en de routes in `server-hooks.ts`.
5. De e2e met de echte engine. Ga niet verder voordat een project dat zichzelf toestaat, geweigerd wordt.
6. `SafeStorageKeyStore`, de entry en de build.
7. In de app: status en keyformulier, dan de eerste start, dan het geblokkeerde invoervak en de fouten, dan de pil.
8. De smoketest met de verpakte app.

### 15.3 Valkuilen

- **De lijst in de server lijkt genoeg en is het niet.** De engine leest projectconfig zelf. Dat bleek pas in een experiment.
- **De volgorde van de regels telt.** Eerst alles weigeren, dan `litellm` toestaan; de laatste passende regel wint. Houd
  `provider.use` uit de regels van andere onderdelen.
- **Een leeg `OPENCODE_CLAUDE_PATH` betekent "zoek op PATH".** Zet een pad dat niet bestaat. Op
  Windows kan een gebruiker het huidige pad zelf aanmaken (`BG-21`).
- **De server luistert voordat de hooks klaar zijn.** Zonder wachten kreeg een vroege key 404.
- **Verander de naam van de app niet vóór "ready", en wacht niet lang voor het laden van upstream.** Anders zijn alle bewaarde
  keys onleesbaar.
- **Twee bundels in één proces delen geen modulevariabelen.** Deel de keyopslag via een globaal symbool.
- **Twee keer 30 seconden.** De app geeft op vóór de server zijn 503 stuurt (`RG-22`). Laat de app langer wachten dan de
  server.
- **De tekst van een fout is een contract.** De app zoekt `key_missing` of `no key`; de zin van de proxy bevat geen van beide,
  alleen de code. Meet of de engine die code doorgeeft (`OV-01`).
- **Ververs de lijst van projecten niet na een geweigerde key bij de eerste start.** Dan sluit de poort het scherm waarop de
  fout staat.
- **In `user` sluit de poort het eerste scherm zodra de key er is.** Bestaan er al projecten, dan loopt het formulier onzichtbaar
  door en is een fout in het maken van het project niet te zien (`RG-08`, §6.7).
- **Laat de server niet doorstarten als dit onderdeel niet laadt.** Vang een fout in de instellingen of de hooks niet af: een
  server zonder hooks is een gewone OpenWork-server, zonder het slot van `E4` (`FR-100`).
- **Een geweigerd model lijkt op een geweigerde key.** `readChatError` kijkt eerst naar 401 en 403 en dan pas naar het model. Meet
  welke status LiteLLM geeft (`OV-13`).
- **Toets "geen verkeer naar OpenWork" niet alleen met een proxy om de app.** Engine v2 is een eigen proces.

### 15.4 Wat de tests als aanvaller bewaken

| Aanval | Waar |
|---|---|
| Een project voegt een provider toe en staat die zelf toe | `engine.e2e.ts` |
| Een key van een andere leverancier in de omgeving, of in een lokale `auth.json` | `engine.e2e.ts` |
| Een `claude` op PATH die zegt dat hij is aangemeld, en een koppeling ermee | `engine.e2e.ts` |
| Een hook die een provider probeert toe te staan | `downstream-hooks.test.ts` |
| Een verzoek dat in tekst of headers een ander project noemt | `proxy.test.ts` |
| Twee projecten tegelijk; een project zonder key naast een met key | `proxy.test.ts`, `project-chat-root.e2e.ts` |
| Een beheerroute van LiteLLM via de lokale route | `proxy.test.ts` |
| LiteLLM die de key in een fout terugstuurt | `proxy.test.ts` |
| Een key koppelen met het gewone token | `engine.e2e.ts` |
| Een heel lang adres van alleen strepen | `policy.test.ts` |

### 15.5 Wat je niet moet overnemen

- De `ws/`-routes, `userId`, en de andere ongebruikte delen uit §12.
- `whenStarted` start per verzoek een timer van 30 seconden en ruimt hem niet op. Onschuldig, maar onnodig.
- Verzoeken naar LiteLLM zonder tijdgrens (`BG-02`), en een 429 of 500 die "onbereikbaar" heet (`BG-08`).
- Twee tabellen met zinnen voor dezelfde foutcodes (`BG-11`).
- `linkUser` en `unlinkUser` die de eigen kopie van de status niet bijwerken.
- Een foutoorzaak raden uit losse woorden (`BG-14`). Geef liever de code van de proxy en van LiteLLM door.
- Een key laten staan als zijn project verdwijnt (`BG-06`).

## 16. Open werk

| Wat | Verwijzing |
|---|---|
| Meten wat de gebruiker ziet bij een ontbrekende key; daarna de herkenning op de code laten rusten | `OV-01` |
| Meten met welke status LiteLLM een model weigert dat niet bij de key hoort, en de volgorde in `readChatError` daarop aanpassen | `OV-13` |
| Engine v1 uitzetten, of bewijzen dat hij geen andere provider toelaat | `OV-02`, `BG-01` |
| Tijdgrens op verzoeken naar LiteLLM en een nieuwe poging voor de modellijst; de wachttijden van app en server op elkaar afstemmen | `OV-03`, `BG-02`, `BG-03`, `RG-22` |
| Controle van verbinding en key voor de pil | `OV-04`, `BG-04` |
| Ontkoppelen in `user` zonder nieuw project | `OV-05`, `RG-08` |
| Key opruimen bij het verwijderen van een project | `OV-06`, `BG-06` |
| Beslissen of de omgeving het adres in een verpakte app mag veranderen | `OV-07`, `BG-12` |
| Verbruik: nagaan of een key zijn eigen verbruik mag lezen, dan de route bouwen | `OV-08` |
| De ongebruikte `ws/`-routes weghalen | `OV-09` |
| Eén overgang voor alle keys als de app een eigen identiteit krijgt | `OV-10`, `BG-15` |
| Een melding bij een onleesbare key; één zin per fout; teksten die bij de keystand passen | `OV-11`, `OV-12`, `BG-10`, `BG-19` |
| Tests voor de keyopslag, ontkoppelen, alleen-lezen en de keyschermen | §13.2 |
| Een ronde op macOS en Windows, en met een echte LiteLLM | `NFR-08`, `BG-21`, §13.2 |
