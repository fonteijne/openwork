# De fork van OpenWork en het aanhaakpunt: plan zoals gebouwd

Hoe de fork, het aanhaakpunt in de server, de bundel van hooks en het bijwerken vanaf upstream gebouwd zijn. Wat ze doen
en waarom, staat in [spec.md](spec.md); de nummers `US-…`, `FR-…`, `NFR-…`, `RG-…`, `BG-…`, `K…` en `OV-…` verwijzen
daarheen.

| | |
|---|---|
| **Status** | Gebouwd en in `nightly`, op OpenWork `v0.18.66`. `engineMcp` en `sessionPlacement` dienen functies achter een vlag die uit staat. De sync bij een echt conflict werkt niet: vijf keer gemeten in november 2026 (`BG-01`) |
| **Peildatum** | 25 december 2026, code gelezen op `986ab2457` |
| **Bouwdocumenten** | [`referentie.md`](../../referentie.md) (§4, §5 en §6), [`README.md`](../../README.md) ("Hoe het in elkaar zit", "Merge-test", "Afwijkingen van de referentie", "CI", "Branches", "Upstream automatisch syncen", "Upstream mergen"), `PATCHES.md` in de root, [`delen-op-verzoek-metingen.md`](../../to-do/delen-op-verzoek-metingen.md) (§2.1 en §2.3) |
| **Architectuur in de kennisbank** | [`server-hooks`](../../kennisbank/knowledge/architectuur/server-hooks.md), [`upstream-laag`](../../kennisbank/knowledge/architectuur/upstream-laag.md), [`release-stroom`](../../kennisbank/knowledge/architectuur/release-stroom.md), [`engine-v2`](../../kennisbank/knowledge/architectuur/engine-v2.md) |

## Hoe je dit leest

- Verwijzingen naar code noemen het bestand en de naam van een functie of constante, geen regelnummer: regels schuiven.
- Afkortingen voor paden:

  | Afkorting | Pad |
  |---|---|
  | `server/` | `apps/server/src/` (de OpenWork-server; upstream) |
  | `server-test/` | `apps/server/test/` |
  | `aanhaakpunt` | `apps/server/src/downstream-hooks.ts` (nieuw bestand van ons) |
  | `hooks/` | `packages/bonzaiwork-server-hooks/` (de bundel) |
  | `scripts/` | `scripts/bonzaiwork/` |
  | `workflows/` | `.github/workflows/` |
  | `desktop/` | `apps/desktop/electron/` (de Electron-schil; upstream) |
  | `<runtime>` | De map van de runtimedatabase van de server: `OPENWORK_RUNTIME_DB` zonder bestandsnaam, anders de map van het configbestand van de server |
  | `<state>` | `BONZAIWORK_STATE_DIR`, anders `~/.bonzaiwork`; in de app `<userData>/bonzaiwork`. Buiten de app bepaalt niet elk pakket hem gelijk (`BG-14`, §15.3) |

- In de code van het aanhaakpunt heet een sessie "conversation", en de module "downstream". Een workspace is wat de app
  een project noemt; My agent is er ook een.
- "Upstream-basis" is de commit in `bonzaiwork.upstream.json`: `ef75f7b2156288c1178a9fab178cfd40a37a62a4`.
- "Afgeleid" betekent: het volgt uit de code, maar geen bron zegt het en niemand zag het in een draaiend systeem.
- Dit onderwerp heeft geen eigen hulpmiddelen van de AI. Die van de breinen en van Voor jou bereiken de engine via
  `host.updateEngineMcp`; in de engine heet zo'n hulpmiddel naar zijn MCP-server (`brein_lezen` van `breinen` is
  `breinen_brein_lezen`).

## 1. Samenvatting

BonzaiWork is een fork van `different-ai/openwork` met eigen mappen en een korte lijst wijzigingen in bestanden van
upstream. Vier onderdelen dragen dat:

- **Het aanhaakpunt** (`aanhaakpunt`, 832 regels). Het laadt één module uit `OPENWORK_SERVER_HOOKS`, bewaart haar hooks in
  één variabele van het proces (`active`) en geeft de rest van de server kleine functies om ze te gebruiken. Het bouwt ook
  het `host`-object dat de module terugkrijgt. Er staat geen logica van BonzaiWork in.
- **De vier hooks in upstream-bestanden.** `server/server.ts` laadt, registreert en start de module en vraagt haar iets bij
  elk verzoek aan de engine. `server/organization-provider-gate.ts`, `server/managed-opencode-v2.ts` en
  `server/engine-v2-preview.ts` lezen er elk één of twee dingen uit.
- **De bundel** (`hooks/`). `createCombinedHooks` voegt zes pakketten samen tot één hooks-object, leest de vlaggen en kiest
  de database van de geschiedenis. De desktop-app levert hem mee als `server-hooks.js`.
- **Het gereedschap van de fork.** `PATCHES.md` met `scripts/check-patches.mjs`, `bonzaiwork.upstream.json`, de workflow
  `upstream-sync.yml` met `scripts/upstream-sync-report.mjs`, en `scripts/fork-workflows.mjs`.

Daarnaast zijn er acht kleine wijzigingen in upstream-bestanden buiten de server: twee in de Electron-schil (geen
updater), vier rond het register van vlaggen, en `AGENTS.md` en `.gitignore`.

## 2. Technische context

| Onderwerp | Hoe |
|---|---|
| Taal en runtime | TypeScript voor de server en de bundel; gewone `.mjs` zonder afhankelijkheden voor de scripts. De server draait in het hoofdproces van Electron, en los (ontwikkelen, e2e) met Bun |
| Vorm van de module | Eén ES-module, gebundeld met `bun build … --target node --format esm`. Alle pakketten zitten erin; niets wordt bij de start nog opgezocht |
| Afhankelijkheden van het aanhaakpunt | Alleen Node (`node:crypto`, `node:fs/promises`, `node:url`, `node:path`) en zes bestanden van de server: `errors`, `routes/registry`, `runtime-opencode-config-store`, `opencode-v2-session-home`, `server-fetch`, `workspace-default-model` |
| Afhankelijkheden van de bundel | De zes `@bonzaiwork/*`-pakketten en `@openwork/features`, alle `workspace:*` |
| Engine | OpenCode v2, versie 2.2.6 (`constants.json`). Gebruikt: `experimental.policies`, `permissions`, `/api/event`, `/api/session/active`, `/api/location/reload`, instructie-ingangen en MCP per map. v1 draait mee. Zijn config krijgt door de poort `enabled_providers: []`: `buildOpenworkRuntimeConfigObjectFromSnapshot` in `server/openwork-runtime-config.ts` houdt alleen ingestelde id's over die van een organisatie zijn (`ORGANIZATION_PROVIDER_ID`: `lpr_…`, `ipr_…`, `openwork`, `openwork-auto`), en `opencode` als de poort dat toelaat. `litellm` hoort daar niet bij. v1 krijgt ook geen `experimental.policies`. Gelezen in de code, niet uitgevoerd. Of een project die lijst in zijn eigen `opencode.json` kan verruimen, is niet gemeten |
| App | Electron `^43.8.1`; React met Vite. De app zelf heeft voor dit onderwerp geen schermen (§9) |
| Opslag | SQLite van de server (`<runtime>/runtime.sqlite`), de configmap van de engine, één map onder `<state>` (§5) |
| CI | Node 24.22.1, pnpm 11.4.0, Bun 1.3.13, op `ubuntu-latest` |
| GitHub | `gh` en de REST-API (versie `2022-11-28`), Actions, een fine-grained token |
| Testen | `bun test` voor de server (met `--conditions=development`) en de bundel. De scripts hebben geen tests |
| Platformen | macOS, Windows, Linux. Alleen Linux wordt automatisch getest; op macOS slaagt de pipeline met de hand |

## 3. Toets aan de harde eisen

De eisen staan in [`harde-eisen.md`](../../kennisbank/knowledge/eisen/harde-eisen.md).

| Eis | Hoe dit onderwerp eraan voldoet | Kanttekening |
|---|---|---|
| **E1** Zelfstandige app | De bundel zit als één bestand in de app | – |
| **E2** Eigen UI | Buiten dit onderwerp; er wordt geen scherm van upstream aangepast | – |
| **E3** Upstream blijft mergebaar | Eigen mappen, één aanhaakpunt, `PATCHES.md` met een controle, een dagelijkse sync | 12 gewijzigde bestanden, boven de eigen grens van ongeveer 10 (`BG-02`) |
| **E4** LiteLLM is de enige provider | `allowedProviderIds` gaat naar de poort van de server en als regel naar engine v2 | v1 krijgt een lege lijst van providers; of een project die kan verruimen, is niet nagegaan (`BG-04`) |
| **E5** Keys | Buiten dit onderwerp. Het aanhaakpunt geeft wel de plek van een sessie, waarop de key gekozen wordt | – |
| **E6** Geen verkeer naar de OpenWork-cloud | De updater van upstream start niet | De rest staat bij [litellm-en-keys](../litellm-en-keys/spec.md) en [desktop-en-verpakking](../desktop-en-verpakking/spec.md) |
| **E7** Geen code uit `ee/` | Geen import uit `ee/`. De twee Helm-bestanden staan in `packaging/helm/openwork-ee/`, dus buiten `ee/`, en gaan niet mee in de app | Alleen een afspraak; geen controle gevonden |
| Gouden regel: importeren, niet aanpassen | Volgorde bij elke wijziging: configuratiepunt, dan hook, dan PR naar upstream | Stap drie is nog nooit gezet: geen enkele rij noemt een upstream-PR |
| `AGENTS.md`: zichtbaar gedrag achter een schakelaar | Het aanhaakpunt heeft zelf een schakelaar: zonder `OPENWORK_SERVER_HOOKS` is het er niet. De nieuwste twee hooks hangen achter een vlag. Het weghalen van "Check for Updates..." hangt aan `OPENWORK_DISABLE_UPDATER` | De entry van de app zet die laatste altijd op `1`; dat is zonder nieuwe build niet te veranderen |

## 4. Architectuur

### 4.1 De server

```
Electron-entry (apps/bonzaiwork/desktop-main/main.ts)
  zet OPENWORK_SERVER_HOOKS, OPENWORK_DISABLE_UPDATER, BONZAIWORK_STATE_DIR (bij "ready")
  └─ import apps/desktop/electron/main.mjs (upstream, ongewijzigd)
       └─ startServer (server/server.ts)
            ├─ loadDownstreamServerHooks ───────► server-hooks.js (hooks/)
            │                                       └─ createCombinedHooks
            │                                            ├─ litellm      providers, routes, start
            │                                            ├─ brains       regels, context, routes, start
            │                                            ├─ routines     routes, start
            │                                            ├─ today        vragen, routes, start
            │                                            ├─ feedback     routes
            │                                            └─ connections  engineMcp, routes, start
            ├─ createRoutes ── addDownstreamRoutes (eerst) ── ingebouwde routes
            ├─ poort binden
            ├─ startDownstreamServerHooks ── start(host) ◄── DownstreamServerHost (19 leden)
            ├─ config van engine v1 (openwork-runtime-config.ts) ◄── allowedProviderIds (via organizationProviderGate): enabled_providers []
            └─ engineV2Preview.start ── engine v2
                 ├─ selectHistoryDatabase      ◄── engineHistoryDatabase
                 ├─ renderOpencodeV2Config     ◄── allowedProviderIds, enginePolicies, enginePermissions
                 ├─ pushAndConfirmProviders    ◄── allowedProviderIds (via organizationProviderGate)
                 └─ reconcileWorkspaceMcp      ◄── engineMcp
```

Wie wat aanroept:

| Functie van het aanhaakpunt | Aanroeper | Wanneer |
|---|---|---|
| `loadDownstreamServerHooks` | `startServer` in `server/server.ts` | Eén keer, direct na het maken van de logger, zonder `catch` |
| `addDownstreamRoutes` | `createRoutes` in `server/server.ts` | Als eerste, vóór alle ingebouwde routes |
| `startDownstreamServerHooks` | `startServer` | Na het binden van de poort, vóór `engineV2Preview.start()` |
| `assertDownstreamEngineWorkspace` | De v1- en de v2-proxy van een workspace, en `prepareExecution` | Per verzoek; de laatste alleen als de uitvoermap afwijkt van de map van de workspace |
| `downstreamSessionPlacement` | `forwardOpencodeV2Request` in `server/server.ts` | Bij `POST /api/session` zonder `parentID` |
| `downstreamSessionContext` | `forwardOpencodeV2Request` | Bij `prompt`, `command` en `generate` |
| `downstreamProviderGate` | `organizationProviderGate` in `server/organization-provider-gate.ts`, met twee lezers: `server/engine-v2-preview.ts` (de providers voor v2) en `server/openwork-runtime-config.ts` (`enabled_providers` voor v1) | Bij het doorgeven van providers aan v2 en bij het maken van de config van v1 |
| `downstreamEnginePolicies`, `downstreamEnginePermissions` | `renderOpencodeV2Config` in `server/managed-opencode-v2.ts` | Bij elke schrijfbeurt van de engineconfig |
| `downstreamEngineHistoryEnvironment` | `selectHistoryDatabase` in `server/engine-v2-preview.ts` | Eén keer, bij de eerste keuze |
| `downstreamEngineMcp` | `reconcileWorkspaceMcp` in `server/engine-v2-preview.ts` | Bij elke registratieronde van een map |
| `setDownstreamServerHooks`, `downstreamServerHooks` | Tests, en een host in hetzelfde proces | – |

### 4.2 Een verzoek

```
verzoek ─► host toegestaan? (403 host_not_allowed)
        ─► OPTIONS: 204
        ─► /workspace/:id/opencode[/…]    proxy naar v1, nooit een hookroute
        ─► /workspace/:id/opencode2[/…]   proxy naar v2, idem
        ─► /w/:id/opencode[/…]            proxy naar v1, idem
        ─► /w/:id/workspace/:id/…         /w/:id eraf, dan verder; andere id's: 404 not_found
        ─► /opencode[/…]                  proxy naar v1, idem
        ─► routetabel: hookroutes, dan ingebouwde routes; de eerste die past
        ─► toegang volgens `auth` (401)
        ─► managedDesktopPolicy.assertRequest
        ─► handler van de module
        ─► finalize: CORS-koppen en logregel
```

`/w/:id/opencode2` en `/opencode2` zonder project bestaan niet: de korte vormen gaan alleen naar v1.

### 4.3 De verbindingen tussen de pakketten

De pakketten importeren elkaar niet. Elk beschrijft zelf het stuk van de host dat het nodig heeft (`ServerHost`,
`BrainsHost`, `RoutinesHost`, `TodayHost`, `ConnectionsHost`). `Host` in `hooks/src/server-hooks.ts` is de doorsnede, en de
typecheck van dat pakket bewaakt dat de typen bij elkaar passen. Of de host van de server erbij past, bewaakt niets: de twee
kanten zijn met de hand gelijk gehouden (afgeleid; de module wordt bij de start alleen op vorm gecontroleerd).

| Van | Naar | Wat |
|---|---|---|
| breinen | routines | `answerBrainReads(workspaceId, sessionId, allowed)`: een routine mag de breinen lezen die ze noemt, zonder klik |
| routines | breinen | Het hele routines-object, om van het dromen een routine te maken |
| breinen | today | `brains.todayAccess`: de taken in de breinen |
| routines | today | Het hele routines-object, om de rondes als routine te maken |
| vlaggen | breinen, connecties | `teamKnowledge`, `remotePersonalStorage`, `projectRootChats`; `personalConnections` als `enabled` |

`routines` wordt vóór `brains` gemaakt en verwijst ernaar in een functie die pas later draait. Zo is de kring opgelost.

Welk pakket welke leden van de host gebruikt:

| Pakket | Leden |
|---|---|
| litellm | `port`, `readOnly`, `workspaces`, `log`, `workspaceForSession`, `updateEngineProviders`, `reloadEngineProviders`, `externalFetch` |
| brains | `port`, `readOnly`, `workspaces`, `log`, `reloadEngineProviders`, `onSessionActivity`, `runningSessions`, `followSessions`, `sessionInfo`, `updateEngineMcp`, `setEngineGlobalContext`, `engineConfigDirectory`, `reloadEngineFolders`, `engineRequest` |
| routines | `readOnly`, `workspaces`, `log`, `engineRequest`, `onSessionActivity`, `runningSessions`, `workspaceDefaultModel` |
| today | `port`, `readOnly`, `log`, `updateEngineMcp`, `engineRequest`. `workspaces` staat in het type `TodayHost`, maar wordt niet gebruikt: de projecten komen van de breinen |
| connections | `readOnly`, `workspaces`, `log`, `syncEngineMcp` |
| feedback | Geen: het heeft alleen routes en krijgt geen host |

### 4.4 De fork

```
upstream dev ──fast-forward──► dev (spiegel)
upstream release vX.Y.Z ──merge──► upstream-sync/vX.Y.Z ──PR, een mens merget──► nightly ──► main
                                     ▲ vanaf nightly
```

Hoe `nightly` naar `main` gaat, staat in [ontwikkelproces](../ontwikkelproces/spec.md).

## 5. Opslag en schijfindeling

Het aanhaakpunt heeft geen eigen databasebestand. Het schrijft in de runtimedatabase en de configmap van de server, en de
bundel wijst één database aan voor de engine.

### 5.1 Overzicht

| Wat | Waar | Wie schrijft | Vorm |
|---|---|---|---|
| Thuis per sessie | `<runtime>/runtime.sqlite` (of het bestand in `OPENWORK_RUNTIME_DB`), tabel `opencode_v2_session_homes` | De server; bij een plaatsing vóór de engine de sessie maakt | §5.2 |
| Providers en connecties voor elke workspace | Dezelfde database, de runtimeconfig met id `__openwork_engine_global__` | `updateEngineProviders`, `updateEngineMcp` | §5.3 |
| Standaardmodel per workspace | Dezelfde database, tabel `workspace_default_models`, kolom `model_json` | Upstream; het aanhaakpunt leest alleen | JSON |
| Configmap van de engine | `<runtime>/opencode-v2/state[/instances/<id>]/config` | `setEngineGlobalContext`; de config zelf schrijft upstream | §5.4 |
| Gekozen geschiedenis | `<runtime>/engine-v2-preview.json`, veld `historyDatabase` | Upstream, na de eerste keuze | Absoluut pad |
| Sessies van v2 | `<state>/opencode/opencode.db` | De engine | Database van OpenCode; de map krijgt rechten 0700 |
| Upstream-basis | `bonzaiwork.upstream.json` in de root | De sync, of een mens | §5.5 |
| Verantwoording van patches | `PATCHES.md` in de root | Een mens of ontwikkelagent | §5.6 |
| Tussenbestanden van de sync | `$RUNNER_TEMP/disabled.txt`, `conflicts.txt`, `patches.txt`, `body.md` | `upstream-sync.yml` | Vervallen na de run |

`<id>` is de eerste 12 hextekens van de sha256 van `OPENWORK_SERVER_STATE_PATH`, of als die leeg is van
`OPENWORK_ELECTRON_APP_IDENTIFIER`. Zijn beide leeg, dan valt `instances/<id>` weg. Deze berekening staat op twee plekken:
`engineConfigDirectory` in het aanhaakpunt herhaalt `engineInstanceId` uit `server/engine-v2-preview.ts`, omdat dat bestand
het aanhaakpunt importeert (§15.3).

Alleen in het geheugen: `active` (de hooks), `placedSessions` (hoogstens 1000 id's), de volgstromen en de lijst van
sessies met een onleesbaar thuis. Na een herstart begint dat leeg.

### 5.2 Het thuis van een sessie

Het thuis is de map van de workspace waar een sessie bij hoort, niet de thuismap van de gebruiker.

```sql
opencode_v2_session_homes (
  session_id     TEXT PRIMARY KEY NOT NULL,
  home_directory TEXT NOT NULL
)
```

Voorbeeld: `ses_3f…` (32 hextekens) met `/home/gebruiker/Projecten/voorbeeld`. De map is opgeslagen met koppelingen
opgelost. De tabel en de code erbij (`server/opencode-v2-session-home.ts`) zijn van upstream en ongewijzigd.

### 5.3 De globale runtimeconfig

Een JSON-object met onder meer deze velden:

| Veld | Type | Geschreven door |
|---|---|---|
| `provider` | object: id van de provider → instelling | `updateEngineProviders`; `null` in de aanvraag haalt een id weg |
| `disabled_providers` | lijst van strings | `updateEngineProviders`, als `disabledProviders` is meegegeven; vervangt de lijst |
| `mcp` | object: naam → instelling | `updateEngineMcp`; `null` haalt een naam weg, een lege lijst verwijdert het veld |

```json
{
  "provider": { "litellm": { "…": "…" } },
  "mcp": {
    "breinen": {
      "type": "remote",
      "url": "http://127.0.0.1:<poort>/bonzaiwork/brains/mcp",
      "headers": { "authorization": "Bearer <lokaal token>" },
      "codemode": false
    }
  }
}
```

Wat in `litellm` staat, staat in [litellm-en-keys](../litellm-en-keys/plan.md). Connecties uit `engineMcp` komen hier
nooit in: de server leest ze elke ronde opnieuw.

### 5.4 De configmap van de engine

```
config/                       0700
├─ AGENTS.md                  0600, geschreven via AGENTS.md.tmp-<12 hex> en een rename
├─ skills/                    een echte map
│  └─ <naam>                  koppeling (type junction) naar de map van de skill
├─ command/<naam>.md          kopie
└─ agent/<naam>.md            kopie
```

Een naam moet passen op `/^[a-z0-9][a-z0-9-]{0,63}$/i`; een andere naam slaat de server over.

### 5.5 `bonzaiwork.upstream.json`

| Veld | Type | Gelezen door |
|---|---|---|
| `comment` | string | Mensen |
| `repository` | string (url) | Mensen |
| `ref` | string, `<tag> (synced <JJJJ-MM-DD>)` | Mensen |
| `commit` | string, volledige sha | `check-patches.mjs`; `upstream-sync.yml`, als begin van het rapport |

```json
{
  "comment": "The upstream OpenWork commit this fork is merged up to. …",
  "repository": "https://github.com/different-ai/openwork",
  "ref": "v0.18.66 (synced 2026-11-11)",
  "commit": "ef75f7b2156288c1178a9fab178cfd40a37a62a4"
}
```

De sync schrijft het met twee spaties inspringing en een regeleinde aan het slot.

### 5.6 `PATCHES.md`

Een Engelse inleiding en twee tabellen met de kolommen `Bestand | Reden | Soort | Upstream-PR | Sinds`: "Patched upstream
files" (12 rijen) en "New files in upstream folders" (14 rijen). De controle leest alleen regels die beginnen met een
verticale streep en een pad tussen backticks; een rij in een andere vorm telt niet. `Soort` is `hook`, `config`, `test`,
`gegenereerd`, `docs` of `nieuw`. `Upstream-PR` is overal een streepje, soms met "(kandidaat)" of "(alleen BonzaiWork)".

## 6. Levensloop

### 6.1 De app start

1. `apps/bonzaiwork/desktop-main/main.ts` zet `OPENWORK_SERVER_HOOKS` op de file-URL van `server-hooks.js` naast zichzelf,
   tenzij de variabele al een waarde heeft. `OPENWORK_DISABLE_UPDATER` en `DEN_FEATURE_BONZAIWORK_PERSONAL_REMOTE` krijgen
   altijd `1` en `false`.
2. Bij `ready` zet hij `BONZAIWORK_STATE_DIR` op `<userData>/bonzaiwork`, vóór de rest van upstream verdergaat.
3. Hij importeert upstreams `electron/main.mjs`. `registerUpdaterIpc` ziet de variabele en geeft
   `{ ensureAutoUpdater: async () => null, holdInstallForSessionEnd: () => {} }` terug, vóór er IPC geregistreerd is.

### 6.2 De server start

1. `startServer` maakt de logger en roept `loadDownstreamServerHooks()` aan.
   - Leeg na het weghalen van witruimte: de functie geeft terug wat al in `active` stond, meestal `null`.
   - Een absoluut pad wordt een file-URL; iets anders gaat ongewijzigd naar `import()`.
   - Geen functie als default export: `OPENWORK_SERVER_HOOKS must default-export a function returning server hooks.`
   - Verkeerde vorm: `OPENWORK_SERVER_HOOKS returned an invalid hooks object.`
   - Elke fout stopt de start van de server: er staat geen `catch` omheen.
2. De default export van de bundel roept `createCombinedHooks()` aan. Die maakt achtereenvolgens litellm, routines, de
   vlaggen, breinen, Voor jou, feedback en connecties, en vergelijkt daarna alle routes. Twee gelijke sleutels
   `METHODE pad` geven `Route <sleutel> is registered twice.`
3. `createRoutes` zet de routes van de hooks vooraan. De server bindt zijn poort. Vanaf hier antwoorden routes.
4. Upstream werkt zijn eigen MCP-adressen bij en zet de gratis toegang van OpenWork klaar.
5. `startDownstreamServerHooks` bouwt de host en wacht op `start(host)`. Een fout wordt gelogd als
   `Downstream server hooks failed to start`; de server gaat door.
6. In `start` starten vijf pakketten tegelijk. Een mislukking geeft een eigen regel: `LiteLLM hooks failed to start`,
   `Routines failed to start`, `Vandaag failed to start` of `Personal connections failed to start`. De breinen vangen hun
   fout zelf op en loggen `Brains failed to start`. Hun volgorde, in `start` van `packages/bonzaiwork-brains/src/server-hooks.ts`:
   de lijst van breinen laden; met teamkennis uit de oude teamcontexten losmaken; git klaarzetten; de lijst van bekende
   ssh-servers (alleen met teamkennis of eigen opslag online); voorstellen, delen-voorstellen (alleen met teamkennis) en dromen
   laden; bijwerken (`reconcile`); de globale context; dan pas `setContextReady(true)`; de connectie `breinen` met
   `updateEngineMcp`; de luisteraar op beurten; de timers.
7. `engineV2Preview.start()`. Nu pas leest de engine zijn eerste config. Tijdens stap 5 draaide hij niet, dus
   `reloadEngineProviders` zette toen alleen "opnieuw laden" klaar, en `syncEngineMcp` deed niets.

Een trage stap 6 houdt stap 7 op (`BG-06`).

### 6.3 De geschiedenis kiezen

1. Bij de eerste keuze vraagt `selectHistoryDatabase` de omgeving aan `downstreamEngineHistoryEnvironment`. Staat
   `OPENCODE_DB` al, dan verandert er niets. Anders komt daar het pad van de hook in. Een relatief pad geeft
   `engineHistoryDatabase must return an absolute path.`
2. `prepareEngineHistoryDatabase` maakt `<state>/opencode` met rechten 0700; de engine maakt het bestand.
3. `resolveOpencodeHistoryDatabase` (upstream) kiest: heeft `<runtime>/opencode-v2/state/opencode.db` al sessies, dan
   blijft die. Anders `OPENCODE_DB`.
4. De keuze staat daarna in `engine-v2-preview.json` en wisselt niet meer.

### 6.4 De config van de engine

Bij elke schrijfbeurt van `renderOpencodeV2Config`:

- `experimental.policies`: met een providerlijst eerst `{provider.use, *, deny}`, dan per id `{provider.use, <id>, allow}`,
  dan de regels van `enginePolicies()` zonder die met `provider.use`. Is de lijst leeg, dan ontbreekt het veld.
- `permissions`: eerst die van `enginePermissions()`, dan de regels van upstream. De laatste passende regel wint.

`host.reloadEngineProviders()` veroorzaakt zo'n schrijfbeurt met `refreshProviders()`. Mislukt dat of draait de engine
niet, dan roept het `markReloadPending()` aan: `server/cloud-provider-sync.ts` probeert het later, als alles stil is.

### 6.5 Een verzoek aan de engine

1. De proxy zoekt de workspace en roept `assertDownstreamEngineWorkspace({id, path})` aan. Een fout wordt 503 met de code
   van de fout, of `workspace_context_unavailable`, en de zin "The workspace context could not be prepared."
2. In de bundel is dat `brains.assertWorkspaceContext`. Met teamkennis aan komt het meteen terug. Met teamkennis uit wacht het
   tot de start van de breinen klaar is, zonder tijdslimiet. Het gooit `team_context_blocked` in drie gevallen: de start is
   mislukt vóór `setContextReady(true)` (§6.2), de map is een oude teammap, of de oude teamcontext van dit project is niet weg
   te halen. Mislukt de start daarna, dan blijft de context goedgekeurd: sessies werken, zonder de hulpmiddelen van My agent
   en zonder de timers. Was `git` nog niet gezet toen de start mislukte, dan geeft `whenStarted` blijvend 503 `starting`
   (`BG-05`).
3. Wijkt de uitvoermap van de sessie af van de map van de workspace, dan volgt dezelfde vraag met die map als `path`.
4. Daarna doet upstream zijn werk: verbinding, eigendom van de sessie (404 `session_not_found`), doorsturen.

De paden `/opencode` zonder workspace gaan hier niet langs (`BG-04`).

### 6.6 Een nieuwe sessie

1. Bij `POST /api/session` met `parentID` vraagt de server niets; een subtaak komt waar haar ouder is.
2. Zonder `parentID` roept hij `sessionPlacement({id, path})` aan. In de bundel geeft dat op Windows altijd `null`
   (`rootPlacement` in `packages/bonzaiwork-brains/src/project-root.ts`). Een fout geeft de waarschuwing
   `Conversation not placed: it starts in its workspace's folder`.
3. Geen map: het verzoek gaat door met alleen `location: {directory: <map van de workspace>}`.
4. Wel een map: het id wordt `ses_` plus `randomBytes(16)` in hex. De server schrijft het thuis (§5.2), onthoudt het id in
   `placedSessions` en stuurt het verzoek met dat id en die map. `id`, `location`, `permissions` en `metadata` van de client
   vervallen.
5. De engine meldt `session.created` met de uitvoermap. Voor een geplaatste sessie blijft het thuis staan, of de melding
   nu voor of na het antwoord komt. Voor andere sessies is dat het thuis van de ouder, of de map uit de melding.
6. `session.forked` neemt het thuis van de bron over. Dit geldt ook met alle vlaggen uit.
7. De melding gaat alleen naar de stroom van de workspace van het thuis, met `openworkHomeDirectory` erbij en met
   `location` op de map van die workspace.

### 6.7 Een beurt

1. Bij `prompt`, `command` en `generate` vraagt de server `sessionContext({workspace, directory})`. Een fout geeft de
   waarschuwing `Conversation context not set` en telt als `null`.
2. Is er tekst, dan schrijft hij `PUT /api/experimental/session/<id>/instructions/entries/downstream.context` met `{value}`,
   tegelijk met OpenWorks eigen ingang. Lukt dat niet: 502 `engine_instruction_sync_failed`, en de beurt gaat niet door.
   Bij `null` schrijft hij niets en wist hij niets.
3. De engine meldt `session.execution.started`. Het aanhaakpunt zoekt de workspace van de sessie (§6.8) en meldt `running`
   aan elke luisteraar.
4. `session.execution.succeeded`, `.failed` of `.interrupted` wordt `idle` met `outcome`. Een keten per sessie houdt de
   volgorde vast, ook als het zoeken bij de eerste melding langer duurt.

### 6.8 De volgstroom en de lijst van lopende sessies

- `onSessionActivity` opent bij de eerste luisteraar één stroom per lokale workspace,
  `GET /api/event?location[directory]=<pad>`. Vertrekt de laatste luisteraar, dan sluiten ze.
- Elke stroom hoort alles van de hele engine. Daarom geeft elke stroom alleen door wat bij haar eigen workspace hoort.
- Breekt een stroom, dan volgt na 2 seconden een nieuwe poging. Elke 5 seconden vergelijkt `reconcile` de lijst van
  workspaces. `followSessions` maakt die pauze korter en wacht hoogstens 3 seconden op de verbinding.
- De workspace van een sessie: eerst het opgeslagen thuis. Anders vraagt de server `GET /api/session/<id>` en bepaalt hij het
  thuis in deze volgorde: bij een subtaak dat van de ouder (hoogstens 256 voorouders); anders de map uit het v1-record van
  een overgezette chat; anders de vorige map van de eerste `location-switched` in de geschiedenis van de sessie; anders de map
  van de sessie zelf. De uitkomst legt hij vast (`resolve` in `server/opencode-v2-session-home.ts`, code van upstream; hij
  leest hoogstens vier geschiedenissen tegelijk). Dan vergelijkt de server hele mappen. Bij een leesfout probeert het pad van
  de meldingen het na 250 en 1000 ms nog eens; daarna blijft de beurt ongehoord.
- `runningSessions` leest `GET /api/session/active` één keer, ook als meer workspaces het tegelijk vragen. `running`,
  `busy` en `retry` tellen als lopend. Een sessie met een onleesbaar thuis telt 10 minuten in elke workspace mee, vanaf
  de eerste fout, met één waarschuwing: `Conversation not attributed to a workspace: its home folder could not be read`.
- Een luisteraar die gooit: `Session activity listener failed`.

### 6.9 Connecties per map

1. `reconcileWorkspaceMcp` draait als een map gebruikt wordt, bij elke gezondheidsronde en op verzoek. Het neemt
   `{...downstreamEngineMcp(…), ...runtimeMcpMap(…)}`: een eigen instelling van de workspace wint.
   Daarna leest het met `GET /api/mcp` de echte stand van de connecties in die map: een connectie die de engine kwijt is, wordt
   opnieuw geregistreerd, en een mislukte opnieuw verbonden (na 60 seconden rust per connectie).
2. Wat er niet meer in staat en eerder door deze spiegel is geregistreerd, haalt het weg met
   `DELETE /api/experimental/mcp/<naam>`; 204 en 404 gelden als gelukt. Nieuw of gewijzigd: `PUT`, dan `POST …/connect`.
3. Gooit de hook, dan geldt `{}` en verdwijnen zijn connecties uit de map. Er komt geen regel in het logboek
   (`downstreamEngineMcp` vangt de fout zonder melding); log hem bij een herbouw wel.
4. `host.syncEngineMcp` doet dit nu, voor elke bekende map van de workspace of van alle, en wacht erop. Het gooit alleen
   voor de genoemde namen, als `<naam>: <melding>`, gescheiden door `; `.

### 6.10 Mappen opnieuw opbouwen

`reloadEngineFolders`: `POST /api/location/reload`, daarna `syncWorkspaceMcp` voor elke lokale workspace, omdat de engine
zijn registraties dan kwijt is. Mislukt dat laatste: `MCP not registered again after a folder rebuild`. Openstaande vragen in
sessies vervallen; wie dit aanroept, wacht dus tot alles stil is.

### 6.11 De globale context schrijven

`setEngineGlobalContext` maakt de configmap, schrijft of verwijdert `AGENTS.md`, verwijdert een oude koppeling op de plek van
`skills` of `commands`, en maakt alle koppelingen van skills opnieuw. Iets anders dan een koppeling blijft staan, met
`Engine skills folder holds something that is not a link; left as it is`. Een mislukte koppeling geeft
`Engine skill link not made`. Commando's en agents schrijft het alleen als de inhoud verschilt; een `.md` die niet meer in de
invoer staat, verdwijnt.

### 6.12 De controle op `PATCHES.md`

`node scripts/bonzaiwork/check-patches.mjs`, vanuit de root:

1. `git diff --name-status --no-renames <commit> HEAD`, zonder de paden in `OWN` en `GENERATED`.
2. Elk pad zonder rij: `PATCHES.md misses new file: <pad>` of `PATCHES.md misses change: <pad>`.
3. Elke rij zonder verschil: `PATCHES.md lists <pad>, which no longer differs from upstream`.
4. Per rij die letterlijk gelijk is aan die op `git merge-base origin/nightly HEAD`: vergelijk `git patch-id --stable` van
   toen en nu, elk tegen de upstream-basis van dat moment. Verschilt die:
   `PATCHES.md: the patch to <pad> changed on this branch and its row did not. Update the row.`
5. De telling, en boven 10 een waarschuwing. Exitcode 1 bij 2, 3 of 4, anders 0.

### 6.13 De dagelijkse sync

`upstream-sync.yml`, vanaf een volledige checkout van `nightly`:

1. Zonder `UPSTREAM_SYNC_TOKEN`: een waarschuwing dat pushes met workflows mislukken en de PR geen CI krijgt.
2. `fork-workflows.mjs --report` zet nieuwe workflows van upstream uit.
3. `dev` vooruitzetten. Eigen commits op `dev`, of een geweigerde push: de run stopt met een fout.
4. Is `dev` verschoven: 30 seconden wachten, dan `fork-workflows.mjs --cancel-sha <sha>`.
5. De release: de invoer `tag`, anders `releases/latest`. Past de tag niet op de vorm, dan stopt de run.
6. Is er al een open sync-PR: bij een andere tag één reactie, die een volgende run bijwerkt. Klaar.
7. Zit de release al in `nightly`, of bestaat `upstream-sync/<tag>`: klaar.
8. `git merge --no-ff`. Drie uitkomsten:
   - schoon: door naar stap 9;
   - alleen `pnpm-lock.yaml`: die van upstream nemen, door naar stap 9;
   - iets anders: de merge afbreken, de branch op de release zetten en pushen. Stap 9 vervalt.
9. `bonzaiwork.upstream.json` bijwerken, `pnpm install --lockfile-only --ignore-scripts`, commit
   "chore(bonzaiwork): pin upstream <tag>", `check-patches.mjs` draaien (de uitslag stopt de run niet), pushen.
10. `upstream-sync-report.mjs` maakt de tekst; `gh pr create` opent "Upstream-sync: <tag> (<n> commits)" naar `nightly`, als
    concept bij conflicten of een gezakte controle. Is `GH_REPO` gelijk aan `UPSTREAM_REPO`, dan weigert de stap.

Na een echt conflict in stap 8 staat de werkmap op de release van upstream. Het script van stap 10 bestaat daar niet, dus die
stap mislukt met `Cannot find module …/scripts/bonzaiwork/upstream-sync-report.mjs`. De branch staat dan al online, zodat de
volgende run bij stap 7 stopt en groen eindigt. Dit gebeurde vijf keer in november 2026 (`BG-01`; de tabel staat in §9 van de
spec). De teksten van de sync staan in §7.10.

### 6.14 Met de hand een release binnenhalen

```bash
git fetch upstream --tags
git switch -c upstream-sync/<tag> origin/nightly
git merge <tag>
# conflict in de lockfile:
git checkout --theirs pnpm-lock.yaml && pnpm install
# bonzaiwork.upstream.json op de commit van de tag zetten, alles committen, dan:
node scripts/bonzaiwork/check-patches.mjs
pnpm --filter @bonzaiwork/litellm e2e
BONZAIWORK_LITELLM_BASE_URL=http://127.0.0.1:4010 node apps/bonzaiwork/scripts/package.mjs --dir --linux
xvfb-run -a node apps/bonzaiwork/scripts/smoke-packaged.mjs
```

Loop daarna `PATCHES.md` na op patches die upstream overbodig maakte.

### 6.15 Fouten op een rij

| Fout | Waar | Gevolg |
|---|---|---|
| De module laadt niet, of heeft een verkeerde vorm | `loadDownstreamServerHooks` | De server start niet |
| Twee gelijke routes | `createCombinedHooks` | De server start niet |
| `start` van een pakket mislukt | De bundel | Regel in het logboek; de rest draait. Bij de breinen met teamkennis uit, vóór de context gereed is: elke sessie 503 (`BG-05`) |
| De context van een workspace is afgekeurd | `assertDownstreamEngineWorkspace` | 503, geen beurt |
| `sessionPlacement` mislukt | `server/server.ts` | De sessie start in haar projectmap |
| `sessionContext` mislukt | `server/server.ts` | De beurt gaat door zonder tekst |
| De ingang schrijven mislukt | `server/server.ts` | 502, geen beurt |
| `engineMcp` mislukt | `downstreamEngineMcp` | De connecties van de hook gaan uit die map, zonder regel in het logboek |
| De engine draait niet | `reloadEngineProviders` / `syncEngineMcp` / `reloadEngineFolders` | Later opnieuw / niets / fout `The engine is not running` |
| Een handler van een route gooit iets onbekends | De server | 500 `internal_error` |

### 6.16 De repository op GitHub eenmalig inrichten

1. Maak de branch `nightly` en zet hem als standaardbranch. Zonder die branch faalt de sync bij de checkout. Geplande workflows
   draaien op de standaardbranch.
2. Zet één set regels op de standaardbranch (`nightly`) en `main`: niet aanmaken, bijwerken, verwijderen of overschrijven
   (`creation`, `update`, `deletion`, `non_fast_forward`), en een PR verplicht met nul goedkeuringen
   (`required_approving_review_count: 0`). Het account van de eigenaar mag de regels passeren, maar alleen via een PR. Zo staat het
   op GitHub; de overige instellingen staan in [ontwikkelproces](../ontwikkelproces/plan.md) §10. Er is geen verplichte controle:
   "CI groen" is een afspraak. De README vraagt iets anders: een groene CI voor `nightly`, en voor `main` geen force-push, niet
   verwijderen en alleen een push door wie promoveert. Door de verplichte PR kan die rechtstreekse push naar `main` niet
   ([ontwikkelproces](../ontwikkelproces/spec.md), `BG-03`, `BG-17` en `OV-06`).
3. Zet het secret `UPSTREAM_SYNC_TOKEN`: een fine-grained token op alleen de fork, met Contents, Pull requests en Workflows op
   lezen en schrijven. Zonder het secret moet "Allow GitHub Actions to create and approve pull requests" aan staan.
4. Geef de workflows deze rechten. `upstream-sync.yml`: `contents: write`, `pull-requests: write` en `actions: write`, met een
   checkout van `nightly` en de hele geschiedenis (`fetch-depth: 0`). De job `fork-workflows` in `bonzaiwork.yml`:
   `actions: write` en `contents: read`.
5. `fork-workflows.mjs` krijgt altijd het gewone token van de run (`github.token`), want het secret heeft geen recht op Actions.
   Zonder `actions: write` kan het geen workflow uitzetten. De rest van de sync gebruikt het secret.
6. De sync commit als `github-actions[bot]`.

Bron: README, "Eenmalig instellen" en "Upstream automatisch syncen", de workflows, en voor stap 2 de regels op GitHub.

## 7. Contracten

### 7.1 De module

`OPENWORK_SERVER_HOOKS` is een absoluut pad of een URL van een ES-module. De default export is
`() => DownstreamServerHooks | Promise<DownstreamServerHooks>`. Elk lid is optioneel:

| Lid | Vorm | Gelezen | Bij een fout |
|---|---|---|---|
| `allowedProviderIds` | `string[]` | Bij elk gebruik van de poort en elke schrijfbeurt van de config | – |
| `routes` | `DownstreamRoute[]` | Eén keer, in `createRoutes` | – |
| `enginePolicies()` | `DownstreamEnginePolicy[]`, synchroon | Elke schrijfbeurt | Gaat door naar de aanroeper |
| `enginePermissions()` | `DownstreamEnginePermission[]`, synchroon | Elke schrijfbeurt | Gaat door naar de aanroeper |
| `engineHistoryDatabase()` | absoluut pad of `undefined`, synchroon | Eén keer | Relatief pad: fout |
| `assertEngineWorkspace({id, path})` | belofte; gooien is weigeren | Elk verzoek aan de engine | 503 |
| `engineMcp({workspaceId, directory})` | `Record<naam, instelling>`, mag een belofte zijn | Elke registratieronde | `{}` |
| `sessionPlacement({id, path})` | `{directory}` of `null` | Eén keer per nieuwe sessie | Als `null`, met waarschuwing |
| `sessionContext({workspace: {id, path}, directory})` | string of `null` | Elke beurt | Als `null`, met waarschuwing |
| `start(host)` | mag een belofte zijn | Eén keer | Gelogd |

De typen:

```ts
type DownstreamRoute = { method: string; path: string; auth: "none" | "client" | "host-token";
  handle(request: Request, params: Record<string, string>): Promise<Response> };
type DownstreamEnginePolicy = { action: "provider.use" | "tool.use" | "integration.use"; resource: string; effect: "allow" | "deny" };
type DownstreamEnginePermission = { action: string; resource: string; effect: "allow" | "ask" | "deny" };
type DownstreamSessionPlacement = { directory: string };
type DownstreamProviderUpdate = { providers: Record<string, Record<string, unknown> | null>; disabledProviders?: string[] };
type DownstreamSessionActivity = { workspaceId: string; sessionId: string; state: "running" | "idle";
  outcome?: "succeeded" | "failed" | "interrupted" };
```

Een instelling uit `engineMcp` heeft de vorm van de runtimeconfig: `{type: "remote", url, headers?, oauth?, codemode?,
timeout?}` met een `http(s)`-adres, of `{type: "local", command: string[], environment?, cwd?, …}`. Met `enabled: false` of
`disabled: true`, of in een andere vorm, slaat de server hem over.

### 7.2 De host

`DownstreamServerHost`, negentien leden:

| Lid | Uit | Gedrag en fouten |
|---|---|---|
| `port` | getal | De poort waarop de server echt luistert |
| `readOnly` | boolean | `config.readOnly` |
| `workspaces()` | `{id, path}[]` | Alle workspaces, ook niet-lokale |
| `workspaceForSession(id)` | string of `null` | `null` als het id niet met `ses_` begint, het thuis onleesbaar blijft of geen workspace past |
| `sessionInfo(id)` | `{id, title, parentId}` of `null` | Titel en ouder mogen `null` zijn |
| `runningSessions(workspaceId)` | `string[]` of `null` | `null`: onbekende of niet-lokale workspace, of de engine kan het niet zeggen |
| `onSessionActivity(listener)` | functie om te stoppen | §6.7 en §6.8 |
| `followSessions(workspaceId)` | boolean | `false` zonder luisteraars, bij een onbekende workspace of na 3 seconden |
| `engineRequest(workspaceId, method, path, body?)` | `{status, body}` | Naar `http://127.0.0.1:<poort>/workspace/<id>/opencode2<path>` met het clienttoken. `body` is JSON of tekst. Niet-lokaal: `Unknown local workspace` |
| `workspaceDefaultModel(workspaceId)` | `{providerID, modelID, variant?}` of `null` | Het model dat de app voor dit project bewaarde |
| `updateEngineProviders({providers, disabledProviders?})` | boolean: is er iets veranderd | §5.3. Doet zelf geen herlading |
| `reloadEngineProviders()` | – | §6.4. Gooit niet als de engine uit staat |
| `updateEngineMcp(servers)` | boolean: is er iets veranderd | §5.3 |
| `syncEngineMcp({workspaceId?, servers, reconnect?})` | – | §6.9. Gooit alleen voor de genoemde namen |
| `reloadEngineFolders()` | – | §6.10. `The engine is not running` of `Engine returned HTTP <status>` |
| `setEngineGlobalContext({instructions, skills, commands, agents})` | – | §6.11. `instructions` is string of `null`; `skills` is naam → map; `commands` en `agents` zijn naam → inhoud |
| `engineConfigDirectory` | string | §5.4 |
| `externalFetch(input, init?)` | `Response` | In Electron `net.fetch`, zodat de proxy van het systeem geldt; anders de gewone `fetch` |
| `log(level, message, fields?)` | – | `level` is `info`, `warn` of `error` |

### 7.3 Toegang en fouten van routes

| `auth` | Controle | Fout |
|---|---|---|
| `none` | Geen; de module controleert zelf | Van de module |
| `client` | `Authorization: Bearer <token>` met een bekende scope | 401 `unauthorized`, "Invalid bearer token" |
| `host-token` | Header `x-openwork-host-token` gelijk aan `config.hostToken` | 401 `unauthorized`, "Invalid host token" |

Een `ApiError` uit een handler houdt zijn status en geeft `{code, message, details}`. Een afgebroken verzoek geeft 499
`request_aborted`, "Request was canceled". Al het andere geeft 500 `internal_error`, "Unexpected server error".

### 7.4 Alle routes van de bundel

Dit is de volledige lijst, als register van de adressen. De regels per route staan bij het onderwerp; bij verschil geldt dat
plan. De pakketten staan in de volgorde waarin de server ze registreert. Invoer en uitvoer per route staan in het plan van het
genoemde onderwerp, want de regels horen bij de functie. Gewone antwoorden zijn JSON met `cache-control: no-store`; fouten
hebben `{code, message}`. Bij `none` controleert de route een eigen lokaal token.

**LiteLLM** ([litellm-en-keys](../litellm-en-keys/plan.md)). Wacht hoogstens 30 seconden op de start, anders 503 `starting`,
"BonzaiWork is still starting."

| Methode | Pad | Toegang |
|---|---|---|
| GET, POST | `/bonzaiwork/litellm/v1/*` | `none`, token `bwk_local_…` |
| GET, POST | `/bonzaiwork/litellm/ws/:workspaceId/v1/*` | `none`, zelfde token |
| GET | `/bonzaiwork/status` | `client` |
| POST | `/bonzaiwork/models/refresh` | `client` |
| PUT, DELETE | `/bonzaiwork/keys/user` | `host-token` |
| PUT, DELETE | `/bonzaiwork/keys/workspace/:workspaceId` | `host-token` |

**Breinen** ([my-agent-opslag](../my-agent-opslag/spec.md), [teamkennis](../teamkennis/plan.md),
[werkwijzen-en-skills](../werkwijzen-en-skills/spec.md)). De MCP-routes staan vooraan, zodat `mcp` nooit als `:workspaceId`
telt. Wacht hoogstens 30 seconden op de start, anders 503 `starting`. Alleen-lezen: 403 `read_only` op elke route die geen GET
is, behalve de MCP-routes.

| Methode | Pad | Toegang |
|---|---|---|
| POST, GET, DELETE | `/bonzaiwork/brains/mcp` | `none`, token `bwb_…` |
| GET | `/bonzaiwork/brains/capabilities` | `client`; wacht niet op de start |
| GET | `/bonzaiwork/harness` | `client` |
| GET | `/bonzaiwork/brains` | `client` |
| GET | `/bonzaiwork/brains/proposals`, `/bonzaiwork/brains/dreaming`, `/bonzaiwork/brains/settings` | `client` |
| GET | `/bonzaiwork/brains/shares` | `client` |
| GET | `/bonzaiwork/brains/:workspaceId/status`, `…/files`, `…/history`, `…/reads` | `client` |
| POST | `/bonzaiwork/brains/proposals/:proposalId`, `/bonzaiwork/brains/check-remote`, `/bonzaiwork/brains/trust-host`, `/bonzaiwork/brains/project-folder` | `host-token` |
| GET | `/bonzaiwork/brains/jobs/:jobId` | `host-token` |
| PUT | `/bonzaiwork/brains/dreaming`, `/bonzaiwork/brains/settings` | `host-token` |
| PUT, DELETE | `/bonzaiwork/brains/:workspaceId` | `host-token` |
| POST | `/bonzaiwork/brains/:workspaceId/host-key`, `…/pull`, `…/sync`, `…/resolve`, `…/repair`, `…/remote`, `…/restore`, `…/skills/adopt` | `host-token` |
| POST | `/bonzaiwork/brains/:workspaceId/shared`, `…/shared/restore` | `host-token` |
| PUT | `/bonzaiwork/brains/:workspaceId/reads` | `host-token` |
| PUT, DELETE | `/bonzaiwork/brains/:workspaceId/skills/:name` | `host-token` |

Welke van deze routes met een vlag uit weigeren, steeds met 404 `feature_disabled`:

- Met teamkennis uit: `shares`, `jobs/:jobId`, `…/files`, `…/shared`, `…/shared/restore`, `…/reads` (GET en PUT), `…/history`
  met `layer=shared`, `DELETE …/:workspaceId` van iets anders dan My agent, `PUT …/:workspaceId` voor een project dat nog als
  teamkennis geregistreerd staat, en `proposals/:proposalId` met een id dat met `share_` begint.
- Met eigen opslag online uit (in de app altijd): `…/sync`, `…/resolve` en `…/remote`, en `…/host-key` van My agent.
- `check-remote` en `trust-host` kijken naar `kind` in de aanvraag: `personal` volgt de vlag voor eigen opslag online, `shared`
  die voor teamkennis. Zonder `kind` weigeren ze zodra een van beide uit staat; een andere waarde geeft 400 `invalid_body`.

`GET /bonzaiwork/harness` geeft 404
`harness_off` als de onderdelen van BonzaiWork uit staan (`BONZAIWORK_HARNESS=0`).

**Routines** ([routines](../routines/plan.md))

| Methode | Pad | Toegang |
|---|---|---|
| GET | `/bonzaiwork/routines`, `/bonzaiwork/routines/:routineId/runs` | `client` |
| POST | `/bonzaiwork/routines/preview` | `client` |
| POST | `/bonzaiwork/routines`, `/bonzaiwork/routines/:routineId/run` | `host-token` |
| PATCH, DELETE | `/bonzaiwork/routines/:routineId` | `host-token` |

**Voor jou en taken** ([voor-jou](../voor-jou/spec.md), [taken](../taken/spec.md))

| Methode | Pad | Toegang |
|---|---|---|
| POST, GET, DELETE | `/bonzaiwork/today/mcp` | `none`, token `bwt_…` |
| GET | `/bonzaiwork/today`, `/bonzaiwork/today/settings`, `/bonzaiwork/today/todos`, `/bonzaiwork/today/todos/:todoId/share` | `client` |
| PUT | `/bonzaiwork/today/settings` | `host-token` |
| POST | `/bonzaiwork/today/connectors/check`, `/bonzaiwork/today/todos`, `/bonzaiwork/today/todos/:todoId/done`, `…/share`, `…/skip` | `host-token` |
| POST | `/bonzaiwork/today/park`, `/bonzaiwork/today/plan`, `/bonzaiwork/today/close`, `/bonzaiwork/today/cleanup`, `/bonzaiwork/today/rounds/run` | `host-token` |
| POST, DELETE | `/bonzaiwork/today/focus` | `host-token` |
| POST | `/bonzaiwork/today/items/send`, `…/dismiss`, `…/later`, `…/accept` | `host-token` |

`…/todos/:todoId/share` (GET en POST) geeft met teamkennis uit 404 `feature_disabled`. Alleen-lezen: 403 `read_only` op elke route
die geen GET is, behalve de MCP-routes.

**Feedback** ([feedback](../feedback/plan.md)): POST `/bonzaiwork/feedback/collect` en POST `/bonzaiwork/feedback/:id/save`,
beide `host-token`. Ze controleren niet of het apparaat alleen-lezen is (`BG-09`).

**Connecties** ([personal-connections](../personal-connections/spec.md)). Met de vlag uit geven alle routes behalve
`capabilities` 404 `feature_disabled`.

| Methode | Pad | Toegang |
|---|---|---|
| GET | `/bonzaiwork/connections/capabilities`, `/bonzaiwork/connections` | `client` |
| POST | `/bonzaiwork/connections`, `/bonzaiwork/connections/:name/reconnect` | `host-token` |
| PUT, DELETE | `/bonzaiwork/connections/:name` | `host-token` |
| PUT | `/bonzaiwork/connections/projects/:workspaceId/:name` | `host-token` |

### 7.5 Routes van de engine die dit onderwerp gebruikt

| Methode | Pad | Waarvoor |
|---|---|---|
| GET | `/api/session/<id>` | Thuis, titel en ouder |
| GET | `/api/session/<id>/message?limit=200&order=asc`, daarna met `cursor` | De oorspronkelijke map van een sessie waarvan het thuis nog niet vastligt (§6.8) |
| GET | `/api/mcp`, voor één map; wachttijd 5 s | De echte stand van de connecties, bij het registreren (`readLiveMcpStatus`) |
| GET | `/api/session/active` | Lopende sessies van de hele engine |
| GET | `/api/event?location[directory]=<pad>` | De volgstroom |
| POST | `/api/location/reload` | Mappen opnieuw opbouwen |
| PUT | `/api/experimental/session/<id>/instructions/entries/downstream.context` | Context van een sessie |
| PUT, DELETE | `/api/experimental/mcp/<naam>` | Connecties registreren en weghalen |
| POST | `/api/experimental/mcp/<naam>/connect` | Verbinden |

Rechtstreeks gebruikt het aanhaakpunt Basic auth met gebruiker `opencode` en het wachtwoord van de draaiende engine.

### 7.6 Codes die de app kan zien

| Code | Status | Van | Wat de app ermee doet |
|---|---|---|---|
| `starting` | 503 | LiteLLM en breinen | Wacht en probeert opnieuw; daarna "Bonzai is still starting. Try again in 30 seconds." |
| `team_context_blocked` | 503 | De breinen, via het aanhaakpunt | "Bonzai couldn't prepare this project safely. Reopen the project and try again." |
| `workspace_context_unavailable` | 503 | Het aanhaakpunt, bij een fout zonder code | Geen eigen zin; de algemene: "The local server refused this request (error 503)." |
| `session_not_found` | 404 | De proxy | "This session no longer exists." |
| `engine_instructions_managed` | 403 | De proxy | Komt in de app niet voor: zij schrijft die ingang niet |
| `engine_instruction_sync_failed` | 502 | De proxy | Geen eigen zin; de algemene: "The local server refused this request (error 502)." |
| `feature_disabled` | 404 | Breinen, Voor jou en connecties | Zie die onderwerpen |

### 7.7 Hulpmiddelen van de AI, methoden van de app en events

- Hulpmiddelen van de AI: geen. De twee MCP-servers `breinen` en `vandaag` (Voor jou) horen bij hun eigen onderwerp.
- De app praat via `BonzaiBackend` (`apps/bonzaiwork/src/backend/types.ts`). Dit onderwerp voegt daar geen methode aan toe.
- Events: `DownstreamSessionActivity` (§7.1), alleen binnen de server.

### 7.8 De scripts

| Aanroep | Invoer | Uitvoer | Exitcode |
|---|---|---|---|
| `check-patches.mjs` | Geen argumenten; vanuit de root | Meldingen en een telling | 0 goed, 1 fout gevonden |
| `fork-workflows.mjs [--cancel-sha <sha>] [--report <bestand>] [--dry-run]` | `GITHUB_TOKEN`, `GITHUB_REPOSITORY` | `disabled <pad>`, `cancelled run <id> (<pad>)`; met `--report` regels in het bestand | 2 zonder token of repository. Een fout bij het opvragen of uitzetten stopt het script; een mislukte annulering geeft alleen een waarschuwing. Afgeronde runs, runs van de vier toegestane workflows en runs zonder eigen bestand blijven ongemoeid |
| `upstream-sync-report.mjs --base <sha> --head <sha>` met `--tag`, `--upstream`, `--conflicts`, `--patches`, `--patches-exit`, `--disabled` | Alleen git, geen netwerk | Markdown op stdout | 2 zonder `--base` of `--head` |

`fork-workflows.mjs` gebruikt `GET /actions/workflows?per_page=100`, `PUT /actions/workflows/<id>/disable`,
`GET /actions/runs?head_sha=<sha>&per_page=100` en `POST /actions/runs/<id>/cancel`.

Het rapport heeft deze delen, in deze volgorde. Een deel zonder inhoud valt weg.

1. De regel "Upstream `<repository>` van `<basis>` naar release `<tag>` (`<sha>`) (vergelijken)." en "Automatisch aangemaakt door
   `.github/workflows/upstream-sync.yml`."
2. Een tabel met tellingen: "Upstream-commits" (zonder merges), "Gewijzigde bestanden", "Merge in `nightly`" ("schoon" of
   "**n conflict(en)**, niet gemerged"), "PATCHES-check" ("groen", "**faalt**" of "niet gedraaid (eerst conflicten oplossen)"),
   "Gepatchte upstream-bestanden die upstream wijzigde", "Raakvlakken (watchlist) gewijzigd" en "Workflows gewijzigd".
3. "Wat moet er gebeuren om te mergen", een afvinklijst in deze volgorde:
   - bij conflicten "Conflicten oplossen in …", met de opdracht `git merge origin/nightly`, het bijwerken van
     `bonzaiwork.upstream.json` en de controle;
   - per gepatcht bestand dat upstream wijzigde: "Onze patch in `<pad>` naast de upstream-wijziging leggen (zie hieronder) en
     `PATCHES.md` bijwerken als de hook verschoof.";
   - zonder conflicten en met een gezakte controle: "PATCHES-check groen maken (uitvoer hieronder).";
   - per geraakt raakvlak: "`<pad>` nalopen: <reden>.";
   - bij nieuwe workflows: na de merge nagaan dat de job `fork-workflows` ze heeft uitgezet;
   - altijd: "BonzaiWork-CI groen: typecheck, unit-tests, engine-E2E en de verpakte smoketest.";
   - altijd: "`Stand:` in `docs/bonzaiwork/README.md` bijwerken naar `<tag>`."
4. "Conflicten": "Deze branch staat op de upstream-stand zelf, zodat GitHub de conflicten toont. Na het oplossen bevat hij de
   merge-commit.", en de bestanden. Dit deel verscheen nog nooit in een PR (`BG-01`).
5. "Gepatchte upstream-bestanden die upstream wijzigde": per bestand de omvang van de wijziging en de commits.
6. "Raakvlakken (watchlist)": een tabel met bestand, waarom, omvang en hoogstens vijf commits.
7. "Gewijzigde package-manifests": elke `package.json`, behalve die in de root en die onder `ee/`.
8. "Workflows": de gewijzigde, en wat deze run heeft uitgezet.
9. "PATCHES-check": de uitvoer van de controle.
10. "Upstream-commits (n)", ingeklapt, hoogstens 300, daarna "… en n meer, zie de vergelijking hierboven".

De gepatchte bestanden leest het script uit `PATCHES.md` in de werkmap. Is dat bestand er niet, dan meldt het nul gepatchte
bestanden, zonder fout.

### 7.9 De vijftien raakvlakken

`WATCH` in `upstream-sync-report.mjs`. Een wijziging hier geeft geen conflict, maar kan de app of de regel "alleen LiteLLM"
toch breken.

| Bestand | Waarom |
|---|---|
| `apps/desktop/electron/main.mjs` | De entry laadt het ongewijzigd |
| `apps/desktop/electron/brand-app-name.mjs` | De naam in de menubalk, het menu en de venstertitel |
| `apps/desktop/electron/preload.mjs` | De brug naar de desktop: `meta.platform`, `invokeDesktop` |
| `apps/desktop/electron/updater.mjs` | De feed van updates. De reden in het script is verouderd: het bestand is nu gepatcht |
| `apps/desktop/electron-builder.yml` | `electron-builder.bonzaiwork.mjs` leest het in |
| `apps/desktop/electron-builder.base.yml` | Iconen en `extraResources` |
| `apps/desktop/package.json` | Verpakken |
| `apps/server/src/openwork-runtime-config.ts` | De spiegel van providers; de poort verhuisde hier al eens naartoe |
| `apps/server/src/opencode-models-url.ts` | Het adres van de modelcatalogus |
| `apps/server/src/free-auto/settings.ts` | `@bonzaiwork/policy` spiegelt deze instellingen |
| `apps/server/src/cli.ts` | E2E en ontwikkelen starten de server hiermee |
| `constants.json` | De versies van de engine |
| `apps/server/src/opencode-v2-artifacts.json` | De programma's van engine v2 |
| `pnpm-workspace.yaml` | De workspace en de versies uit de catalogus |
| `package.json` | De scripts in de root, `packageManager` en `engines` |

### 7.10 De teksten van de sync

`<tag>` en `<UPSTREAM_REPO>` vult de workflow in.

| Waar | Tekst |
|---|---|
| Reactie op de open PR, bij een nieuwere release | "Upstream heeft intussen `<tag>` uitgebracht (<JJJJ-MM-DD>)." (met een link naar de release) en "Deze PR wordt niet automatisch bijgewerkt. Merge of sluit hem; de eerstvolgende run maakt dan een sync-PR voor de nieuwste release." |
| Fout: eigen commits op `dev` | "origin/dev has commits that upstream dev does not. dev is a pure mirror (README, "Branches"): move those commits to a feature branch and reset dev to upstream by hand." |
| Fout: `dev` pushen geweigerd | "Pushing dev failed. When upstream changed .github/workflows, the token needs the Workflows permission (UPSTREAM_SYNC_TOKEN)." |
| Fout: de tag heeft een andere vorm | "Unexpected upstream release tag '<tag>'" |
| Fout: de eigen repository is die van upstream | "Refusing to open a PR on <UPSTREAM_REPO>" |
| Waarschuwing zonder secret | "UPSTREAM_SYNC_TOKEN is not set: pushes that change workflow files fail and the sync PR gets no CI run." |
| Samenvatting: de release zit er al in | "nightly already contains <tag>" |
| Samenvatting: de branch bestaat al | "upstream-sync/<tag> already exists; delete it to sync <tag> again." |
| Samenvatting: er staat al een PR open | "Sync PR #<nummer> is still open; dev was fast-forwarded only." |
| Samenvatting: gelukt | "Opened <adres van de PR>" |

## 8. Achtergrondwerk en tijden

### 8.1 Het aanhaakpunt

| Waarde | Tijd of grens | Constante of functie | Bestand |
|---|---|---|---|
| Thuis opnieuw proberen | na 250 en 1000 ms | `SESSION_HOME_RETRY_DELAYS_MS` | `aanhaakpunt` |
| Onleesbare lopende sessie telt overal mee | 10 minuten | `UNREADABLE_SESSION_BUSY_MS` | `aanhaakpunt` |
| Opnieuw verbinden met de volgstroom | 2.000 ms | geen naam, in `createSessionActivityFeed` | `aanhaakpunt` |
| Lijst van workspaces vergelijken | elke 5.000 ms, alleen met luisteraars | geen naam, in `createSessionActivityFeed` | `aanhaakpunt` |
| Wachten in `followSessions` | 3.000 ms | geen naam | `aanhaakpunt` |
| Lezen bij de engine | 10.000 ms | geen naam, in `readEngine` | `aanhaakpunt` |
| `engineRequest` | 60.000 ms | geen naam | `aanhaakpunt` |
| Mappen opnieuw opbouwen | 60.000 ms | geen naam, in `reloadEngineFolders` | `aanhaakpunt` |
| Context van een sessie schrijven | 15.000 ms | geen naam, in `forwardOpencodeV2Request` | `server/server.ts` |
| Geplaatste sessies onthouden | 1000 | geen naam, in `rememberPlacedSession` | `server/server.ts` |
| `start` | Geen limiet | `startDownstreamServerHooks` | `aanhaakpunt` |
| `assertEngineWorkspace` | Geen limiet | `assertDownstreamEngineWorkspace` | `aanhaakpunt` |

Niets in het aanhaakpunt probeert een mislukte `start` opnieuw.

### 8.2 Waarden van upstream die hier meetellen

| Waarde | Tijd | Constante | Bestand |
|---|---|---|---|
| Gezondheidsronde van connecties | 60.000 ms | `ENGINE_V2_UPKEEP_WAITS.mcpHealthMs` | `server/engine-v2-preview.ts` |
| Nieuwe poging na een geweigerde connectie | 60.000 ms | `ENGINE_V2_UPKEEP_WAITS.mcpRetryMs` | idem |
| Connectie registreren en verbinden | 30.000 ms | geen naam | idem |
| Connectie weghalen | 15.000 ms | geen naam | idem |
| Engine opnieuw starten | 2.000 ms, oplopend tot 300.000 ms | `engineRestartMs`, `engineRestartMaxMs` | idem |

### 8.3 De pakketten en de app

| Waarde | Tijd | Waar |
|---|---|---|
| Wachten op de start in de routes van LiteLLM en de breinen | 30.000 ms, dan 503 `starting` | `whenStarted` in `packages/bonzaiwork-litellm/src/server-hooks.ts` en `packages/bonzaiwork-brains/src/server-hooks.ts` |
| Opnieuw proberen in de app bij `starting` | Hoogstens twee keer, steeds na `engineReady`, dat hoogstens 120.000 ms op de engine wacht. Alleen de vraag naar de stand van de engine zelf herhaalt tot 45.000 ms, met pauzes van 500 tot 2.000 ms | `request` en `STARTING_PATIENCE_MS` in `apps/bonzaiwork/src/backend/live/http.ts`; `waitForEngine` in `index.ts` in dezelfde map |

De timers van de pakketten zelf staan bij hun onderwerp.

### 8.4 De fork

| Waarde | Tijd of grens | Constante | Bestand |
|---|---|---|---|
| De sync | Elke dag om 04:37 UTC, `37 4 * * *` | – | `workflows/upstream-sync.yml` |
| Hoogste duur van de sync | 30 minuten, één tegelijk (`concurrency: upstream-sync`) | – | idem |
| Wachten tot runs zichtbaar zijn | 30 s | `sleep 30` | `upstream-sync.yml` en `bonzaiwork.yml` |
| Hoogste duur van de job `fork-workflows` | 5 minuten | – | `workflows/bonzaiwork.yml` |
| Commits in het rapport | 300 | `MAX_COMMITS` | `scripts/upstream-sync-report.mjs` |
| Raakvlakken | 15 | `WATCH` | idem |
| Gewijzigde upstream-bestanden vóór een waarschuwing | 10 | `SOFT_LIMIT` | `scripts/check-patches.mjs` |
| Workflows die aan blijven | 4 | `ENABLED` | `scripts/fork-workflows.mjs` |
| Resultaten per vraag aan GitHub | 100, zonder volgende pagina | – | idem |
| Beoordeling door een geplande Claude-sessie | Elke dag om 07:43, Amsterdam | – | Buiten de repository; alleen in de README |

De redenen voor de gekozen getallen zijn niet vastgelegd, behalve die 30 seconden wachten: runs verschijnen een paar seconden
na de push, en nieuwe workflows worden dan pas geregistreerd (opmerking in de workflow).

## 9. De app

**Schermen en onderdelen.** Dit onderwerp heeft er geen. Wat de gebruiker ervan merkt:

| Plek | Toestand | Wat er staat |
|---|---|---|
| Menu van de app (macOS) en Help (Windows, Linux) | Altijd | Geen "Check for Updates..."; op Windows en Linux ook niet de lijn erboven |
| Elk scherm dat iets van de server vraagt | De server start nog | Het scherm wacht; na de grens "Bonzai is still starting. Try again in 30 seconds." |
| Sessie | De context is niet veilig | "Bonzai couldn't prepare this project safely. Reopen the project and try again." |
| Sessie | De sessie hoort bij een ander project of bestaat niet | "This session no longer exists." |

**Hoe de app wacht.** `request` in `apps/bonzaiwork/src/backend/live/http.ts` herkent 503 met `starting` of
`engine_v2_preview_not_running` (`STARTING_CODES`), wacht op de engine en probeert het hoogstens twee keer opnieuw (§8.3). Er
is dan nog niets gebeurd, dus herhalen kan geen kwaad. `team_context_blocked` staat er niet bij: dat is een weigering, en de
beurt stopt.

**Capabilities.** Geen eigen. De bundel levert wel de bron voor die van teamkennis (`/bonzaiwork/brains/capabilities`) en
persoonlijke connecties (`/bonzaiwork/connections/capabilities`). De vlag voor sessies in de root van My agent is nergens uit
te lezen.

**Query-sleutels en opslag op het apparaat.** Geen eigen.

**De demo.** Speelt van dit onderwerp niets na: hij heeft geen server, geen module en geen engine. Hij geeft zelf
`session_not_found` met status 404 als een sessie niet bestaat.

## 10. Schakelaars en koppelpunten

### 10.1 Omgevingsvariabelen

| Naam | Standaard | Werking | Gelezen in |
|---|---|---|---|
| `OPENWORK_SERVER_HOOKS` | Leeg; in de app de meegeleverde bundel | Welke module de server laadt | `aanhaakpunt` |
| `OPENWORK_DISABLE_UPDATER` | In de app altijd `1` | Alleen precies `1` zet de updater en het menu-item uit | `desktop/updater.mjs`, `desktop/app-menu.mjs` |
| `OPENCODE_DB` | Leeg | Wint van `engineHistoryDatabase` | `aanhaakpunt` |
| `BONZAIWORK_STATE_DIR` | `~/.bonzaiwork`; in de app `<userData>/bonzaiwork` | De map van de sessies en van de pakketten | `hooks/src/engine-history.ts` en de pakketten |
| `OPENWORK_RUNTIME_DB` | Leeg | Ander bestand voor de runtimedatabase, en dus ook een andere `<runtime>` | `server/runtime-db.ts` (upstream) |
| `OPENWORK_SERVER_STATE_PATH`, `OPENWORK_ELECTRON_APP_IDENTIFIER` | Leeg | Het id in de configmap (§5.1) | `engineConfigDirectory` |

### 10.2 De vlaggen

`resolveReleaseFeatures` in `hooks/src/release-features.ts` leest ze één keer, bij het laden van de bundel. Alleen precies
`true` of `false`, na het weghalen van witruimte, telt; iets anders laat de vlag uit, zonder melding. Een wijziging vraagt een
herstart.

De bundel geeft alleen deze vier variabelen aan `parseFeatureEnvironment`, en `DEN_DEPLOYMENT` niet. De installatie telt daardoor
altijd als `self_hosted`, en er is geen uitrol en geen uitzondering (`rollouts` en `overrides` zijn leeg). Het register meldt een
ongeldige waarde als fatale fout, maar `resolveReleaseFeatures` leest die lijst (`problems`) niet: een typefout laat de vlag stil
uit.

| Variabele | Standaard | Wat eraan hangt in dit onderwerp |
|---|---|---|
| `DEN_FEATURE_BONZAIWORK_TEAM_KNOWLEDGE` | uit | Hoe `assertEngineWorkspace` werkt (§6.5) |
| `DEN_FEATURE_BONZAIWORK_PERSONAL_REMOTE` | uit; de app dwingt `false` af | – |
| `DEN_FEATURE_BONZAIWORK_PERSONAL_CONNECTIONS` | uit | `engineMcp` geeft iets terug; de routes van connecties werken |
| `DEN_FEATURE_BONZAIWORK_ROOT_CHATS` | uit; telt niet als teamkennis aan staat | `sessionPlacement` geeft een map terug, behalve op Windows |

`sessionContext` kijkt niet naar de laatste vlag. Zo houdt een sessie die al in de root draait haar context als de vlag
uitgaat. De namen, teksten en bediening van de vlaggen staan in [releaseschakelaars](../releaseschakelaars/spec.md).

### 10.3 Upstream-bestanden

Alle twaalf, met hun rij in `PATCHES.md`. "+/−" is het aantal regels erbij en eraf ten opzichte van de upstream-basis.

| Bestand | +/− | Wat de patch doet | Kandidaat voor upstream |
|---|---|---|---|
| `apps/server/src/server.ts` | 65/6 | De acht plekken hieronder | ja |
| `apps/server/src/organization-provider-gate.ts` | 3/0 | `downstreamProviderGate()` gaat vóór het beleid van een organisatie | ja |
| `apps/server/src/managed-opencode-v2.ts` | 3/0 | Regels en toestemmingen in de config | ja |
| `apps/server/src/engine-v2-preview.ts` | 19/3 | De geschiedenis, `engineMcp` in de registratieronde, de nieuwe methode `syncKnownMcp` | ja |
| `apps/desktop/electron/updater.mjs` | 5/0 | Een vroege `return` in `registerUpdaterIpc` | ja |
| `apps/desktop/electron/app-menu.mjs` | 6/17 | `updateItems`, leeg als de updater uit staat | ja |
| `packages/features/src/registry.ts` | 44/0 | Vier vlaggen achteraan `FEATURES` | nee |
| `packages/features/src/resolve.test.ts` | 9/5 | De test van de standaardwaarden loopt `cloud` en `self_hosted` af | ja |
| `packaging/helm/openwork-ee/values.yaml` | 72/68 | Vier sleutels; de rest van het verschil is een bredere kolom | – (gegenereerd) |
| `packaging/helm/openwork-ee/values.schema.json` | 40/0 | Vier ingangen | – (gegenereerd) |
| `AGENTS.md` | 41/2 | Specificatie eerst; schermen zonder venster controleren | nee |
| `.gitignore` | 1/0 | `.playwright-cli/` | nee |

De acht plekken in `server/server.ts`:

1. `loadDownstreamServerHooks()` na de logger.
2. `addDownstreamRoutes(routes)` als eerste in `createRoutes`.
3. `startDownstreamServerHooks(…)` na het binden, vóór `engineV2Preview.start()`.
4. `assertDownstreamEngineWorkspace` in de proxy van v1 en van v2, en in `prepareExecution`.
5. `DOWNSTREAM_V2_INSTRUCTION_KEY`, `downstream.context`: schrijven door een client geeft 403.
6. `downstreamSessionContext` vóór een beurt.
7. `downstreamSessionPlacement` bij een nieuwe sessie zonder ouder.
8. `placedSessions` en het thuis van een fork bij de meldingen van de engine.

De veertien nieuwe bestanden in upstream-mappen staan in §14.1.

### 10.4 Koppelingen met andere onderwerpen

| Onderwerp | Wat het van hier gebruikt |
|---|---|
| [litellm-en-keys](../litellm-en-keys/spec.md) | Providerlijst, routes, `workspaceForSession`, `externalFetch` |
| [engine-en-toegang](../engine-en-toegang/spec.md) | Regels, toestemmingen, configmap, geschiedenis |
| [my-agent-opslag](../my-agent-opslag/spec.md), [teamkennis](../teamkennis/spec.md) | `assertEngineWorkspace`, meldingen van beurten, globale context |
| [routines](../routines/spec.md) | `engineRequest`, `runningSessions`, `workspaceDefaultModel` |
| [voor-jou](../voor-jou/spec.md), [taken](../taken/spec.md) | Globale connectie (`updateEngineMcp`, de MCP-server `vandaag`) |
| [agent-rondes](../agent-rondes/spec.md) | `updateEngineMcp`; `engineRequest`, om de leesvragen van een eigen ronde te beantwoorden |
| [personal-connections](../personal-connections/spec.md) | `engineMcp`, `syncEngineMcp` |
| [project-chat-root](../project-chat-root/spec.md) | `sessionPlacement`, `sessionContext`, het thuis |
| [feedback](../feedback/spec.md) | Alleen routes; de twee issue-formulieren |
| [desktop-en-verpakking](../desktop-en-verpakking/spec.md) | De entry, de bundel in de app, de updater |
| [releaseschakelaars](../releaseschakelaars/spec.md) | De vier vlaggen |
| [ontwikkelproces](../ontwikkelproces/spec.md) | CI, controle vóór de push, `nightly` en `main` |

## 11. Ontwerpkeuzes en wat niet gekozen is

Een alternatief met "(afgeleid)" noemt geen bron; het volgt uit de code. Een streepje betekent: geen alternatief vastgelegd.

| Keuze | Waarom | Niet gekozen, en waarom | Bron |
|---|---|---|---|
| Importeren, niet aanpassen | Een import geeft nooit een mergeconflict, een wijziging wel. Een breuk bij upstream wordt zo een fout bij het compileren | Upstream-bestanden kopiëren of aanpassen: conflicten bij elke merge | `referentie.md` §4 |
| Eén algemeen aanhaakpunt zonder logica van BonzaiWork | Een nieuwe serverfunctie vraagt geen nieuw gepatcht bestand, en het is aan upstream aan te bieden | `apps/server/src/extensions/`: werkt met JSON in en JSON uit en kan geen stroom doorgeven | [`server-hooks-aanhaakpunt`](../../kennisbank/knowledge/besluiten/platform/server-hooks-aanhaakpunt.md) |
| De app importeert niets uit `apps/app` | Hun UI verandert te vaak, en cloud en telemetrie komen mee | `domains/session` importeren: sleept 499 bronbestanden mee, waaronder 19 Den-modules en 26 uit `domains/cloud`, plus analytics, telemetrie en hun hele provider-stack | [`eigen-ui`](../../kennisbank/knowledge/besluiten/platform/eigen-ui.md), README |
| De start van de module na het binden van de poort | De module moet de echte poort kennen | Vóór het binden starten: de poort kan dan nog veranderen (afgeleid) | Opmerkingen in de code |
| Routes wachten zelf op de start | In de merge-test gaf een vroeg verzoek 404 | – | README, "Merge-test" |
| Een kapotte module stopt de server | Reden niet vastgelegd. Afgeleid: anders draait de server zonder de regels voor providers | – | Afgeleid uit de code |
| De providerlijst ook als regel in de engine | De poort van de server dekt alleen providers die OpenWork zelf doorgeeft; de engine vindt er ook in een project | Alleen de poort: laat een provider uit een project door | Opmerking in `aanhaakpunt` |
| Regels van de hook vooraan bij `permissions` | De laatste passende regel wint, dus OpenWorks eigen regels blijven sterker | Achteraan: een hook zou een beheerde weigering kunnen opheffen (afgeleid) | Opmerking in `aanhaakpunt` |
| Een eigen database, alleen voor v2 | BonzaiWork toont geen sessies van een andere installatie en zet die niet om | `OPENCODE_DB` voor het hele proces: bereikt ook v1, die het bestand niet kan openen; de verpakte app startte niet | [`eigen-v2-geschiedenis`](../../kennisbank/knowledge/besluiten/platform/eigen-v2-geschiedenis.md) |
| Een weigering van de context noemt geen reden | De oorspronkelijke fout kan een pad van het apparaat bevatten | De fout doorgeven (afgeleid) | Test "fails closed without exposing filesystem errors" |
| De server filtert beurten zelf op het thuis | De engine geeft voor elke map de sessies van de hele engine | Vertrouwen op het antwoord per map: een beurt in het ene project telde ook in het andere | [`delen-op-verzoek-metingen.md`](../../to-do/delen-op-verzoek-metingen.md) §2.1 en §2.3 |
| Een onleesbare lopende sessie telt eerst overal mee | Liever te lang wachten dan te vroeg vastleggen | Meteen weglaten (afgeleid) | Opmerking in de code |
| Hele mappen vergelijken | Een project in de map van een ander project is een eigen project | Vergelijken op het begin van een pad (afgeleid) | Test met een workspace in een andere |
| De server kiest id en thuis vóór de engine de sessie maakt | Er is dan geen moment waarop de sessie bij het verkeerde project hoort | Maken en daarna verplaatsen; het thuis uit de uitvoermap of uit `metadata` afleiden | [project-chat-root](../project-chat-root/spec.md) |
| Connecties van de hook niet in een config | Uitzetten haalt de connectie echt weg, en er blijft niets op schijf | Alleen verbergen op het scherm of in de prompt; een regel per sessie; een gateway die per aanroep toetst | [`uitzetten-haalt-de-connectie-uit-de-engine`](../../kennisbank/knowledge/besluiten/platform/uitzetten-haalt-de-connectie-uit-de-engine.md) |
| Skills als koppeling, commando's en agents als kopie | De engine ziet een wijziging achter een koppeling van een commando of agent niet. Een `junction` vraagt op Windows geen extra rechten | Alles koppelen | Opmerkingen in `aanhaakpunt` |
| Geen eigen route om `/opencode2/api/integration/*` te weigeren | De regels in de engine sluiten het gebruik al uit | Een weigerroute: de proxy gaat vóór de routetabel, dus dat vraagt een nieuwe patch | [`claude-agent-niet-weigeren`](../../kennisbank/knowledge/besluiten/platform/claude-agent-niet-weigeren.md) |
| Alleen releases van upstream mergen | `dev` krijgt tientallen commits per dag; een release heeft upstream gebouwd | `dev` mergen; rebasen; een kale tag, want die staat er vóór de build geslaagd is | [`releases-mergen`](../../kennisbank/knowledge/besluiten/platform/releases-mergen.md) |
| Een mens merget de sync-PR | Een schone merge zegt niets over gedrag: twee van de drie geslaagde syncs vroegen werk zonder dat er een conflict was | Automatisch mergen (afgeleid) | `releases-mergen`; het tweede deel afgeleid uit de geschiedenis |
| Workflows uitzetten op GitHub | Geen wijziging in een bestand, dus geen conflict | De bestanden verwijderen of aanpassen | [`upstream-workflows-uit`](../../kennisbank/knowledge/besluiten/platform/upstream-workflows-uit.md) |
| De controle vergelijkt de patch, niet het bestand | Na een sync verandert het bestand terwijl onze patch gelijk blijft | Het bestand vergelijken: dan zou elke sync elke rij vragen (afgeleid) | Commentaar in `check-patches.mjs` |
| De controle faalt op een patch zonder gewijzigde rij | Een waarschuwing ziet niemand in de uitvoer | Een waarschuwing | [`checks-voor-het-pushen`](../../kennisbank/knowledge/besluiten/platform/checks-voor-het-pushen.md) |
| De updater uit, zonder vervanger | De eerste release is een persoonlijke app zonder updatekanaal | Nu al een eigen updater | [`eerste-release-persoonlijk`](../../kennisbank/knowledge/besluiten/platform/eerste-release-persoonlijk.md) |
| De vlaggen in het register van upstream | Reden niet vastgelegd | Een eigen register: had vier patches bespaard (`OV-03`) | `PATCHES.md`, README "Volgende stappen" 5 |

## 12. Verschillen tussen documentatie en code

De verschillen die een lezer van de specificatie raken, staan daar als K1 tot en met K19; zie voor de
bundel en de updater K2, K11, K12 en K13. Deze horen bij de bouw:

| Document | Zegt | De code |
|---|---|---|
| Kennisbank, `eigen-v2-geschiedenis.md` | De patch in `engine-v2-preview.ts` is één regel | Dat geldt voor de database; het bestand verschilt nu 22 regels |
| `docs/bonzaiwork/windows.md` (W15) | Er is een koppeling voor `commands` | Commando's zijn kopieën in `command/` |
| `WATCH` in `upstream-sync-report.mjs` | De feed van `updater.mjs` staat op upstream | De updater start niet meer |
| De titel van de eerste test in `hooks/test/server-hooks.test.ts` | "één module met de routes en policies van beide" | De bundel heeft zes pakketten; de titel is van eerder |

Dode code is in de drie scripts en het aanhaakpunt niet gevonden. Voor de route `/bonzaiwork/litellm/ws/:workspaceId/v1/*` is
geen aanroeper gevonden.

## 13. Tests en metingen

De tests zijn voor deze specificatie gelezen en niet opnieuw gedraaid. Alleen `check-patches.mjs` is gedraaid: 12 gewijzigde
en 14 nieuwe bestanden, de waarschuwing boven 10, exitcode 0.

### 13.1 De tests

| Bestand | Tests | Wat het bewijst |
|---|---|---|
| `apps/server/test/downstream-hooks.test.ts` | 21 | Zonder hooks verandert er niets. Een weigering geeft geen pad. De keuze van de geschiedenis in vijf gevallen. De providerlijst. Routes vóór de ingebouwde, met parameter en rest. Laden, goed en fout. Een hook kan geen regel over providers toevoegen. Toestemmingen vooraan. De configmap is die van de engine. De host. Een net gemaakte workspace wordt gevolgd vóór zijn eerste beurt. Een beurt telt één keer, ook bij een workspace in een andere. Een map die later terugkomt. Een onleesbaar thuis: nieuwe pogingen, 10 minuten, één waarschuwing. Eén verzoek voor elf workspaces. Een falende `engineMcp`. `syncEngineMcp` |
| `apps/server/test/downstream-engine-mcp.test.ts` | 1 | Met een nagemaakte engine: registratie per map, de eigen instelling wint, weghalen, alleen fouten van genoemde namen, een falende hook haalt alleen zijn eigen connecties weg |
| `apps/server/test/opencode-v2-session-placement.test.ts` | 11, waarvan één in twee volgordes | Id en thuis vóór het verzoek; zonder plaats ongewijzigd; fout; subtaak; `session.created` voor en na het antwoord; fork; de instructie-ingang; geen toegang vanuit een ander project |
| `packages/bonzaiwork-server-hooks/test/server-hooks.test.ts` | 5 | Eén module met alles; de vlaggen staan standaard uit; de eigen database; connecties alleen met de vlag; geen dubbele route |
| `packages/bonzaiwork-server-hooks/test/team-actions.test.ts` | 4 | De pakketten samen, met een echte git-repository. De inhoud hoort bij teamkennis en taken |
| `packages/features/src/resolve.test.ts` | – (van upstream) | Eén test aangepast: elke beschikbare vlag volgt haar standaard, op beide soorten installatie |
| `apps/bonzaiwork/scripts/smoke-packaged.mjs` | Eén controle hiervoor | "the upstream updater is not registered": `updater.getChannel()` moet mislukken in de verpakte Linux-app |

### 13.2 Draaien

```bash
(cd apps/server && bun test --conditions=development test/downstream-hooks.test.ts test/downstream-engine-mcp.test.ts test/opencode-v2-session-placement.test.ts)
pnpm --filter openwork-server typecheck
pnpm --filter @bonzaiwork/server-hooks typecheck
pnpm --filter @bonzaiwork/server-hooks test
pnpm --filter @bonzaiwork/litellm e2e        # alleen de bundel van LiteLLM, tegen de echte server en engine
pnpm --filter @bonzaiwork/brains e2e         # de hele bundel
pnpm --filter @bonzaiwork/brains e2e:root    # de hele bundel, met sessies in de root van My agent
pnpm --filter @bonzaiwork/connections e2e    # eigen entry
pnpm --filter @openwork/features test        # niet in onze CI
pnpm features:check                          # niet in onze CI voor nightly
node scripts/bonzaiwork/check-patches.mjs    # na het committen
```

`bonzaiwork.yml` draait alles behalve de twee regels met "niet in onze CI". Een wijziging in alleen documentatie slaat de CI
over (`DOCS_ONLY` in `scripts/ci-scope.mjs`), maar een wijziging in `PATCHES.md` niet.

### 13.3 Metingen

| Meting | Uitkomst | Bron |
|---|---|---|
| Merge van `v0.18.58` naar `v0.18.63`, 450 commits | 3 conflicten: `managed-opencode-v2.ts`, `openwork-runtime-config.ts` en de lockfile. Geen in eigen paden, geen typefouten in eigen code | README, "Merge-test" |
| `v0.18.63` naar `dev` van dat moment | 0 conflicten | README |
| Drie geslaagde syncs, 4 tot en met 14 november 2026 | Geen conflict dat een mens moest oplossen; één conflict in de lockfile, door de workflow opgelost | Geschiedenis van git |
| Vijf mislukte syncs, 14 tot en met 26 november 2026 | Conflicten in 2 tot 5 bestanden, alle in gepatchte bestanden en de lockfile, geen in eigen paden. Geen van de vijf kreeg een PR (`BG-01`) | GitHub-runs van `upstream-sync.yml`, gelezen voor deze specificatie |
| De engine filtert lopende sessies en meldingen niet per map | Bevestigd tegen de echte engine | [`delen-op-verzoek-metingen.md`](../../to-do/delen-op-verzoek-metingen.md) §2.1 en §2.3 |
| `git patch-id` en verschoven regels | Verschuiven geeft hetzelfde id; een andere regel binnen drie regels van de patch niet | Proefrepository, voor deze specificatie |

### 13.4 Niet getest

- Een mislukte `start` van één pakket (SC-04), en wat er met sessies gebeurt als de breinen niet starten (`BG-05`).
- Twee gelijke routes in de bundel.
- De vlag voor sessies in de root, in de tests van de bundel; de e2e `e2e:root` gebruikt haar wel.
- De drie scripts van de fork, en de sync zelf. Dat een echt conflict misgaat, bleek pas in het gebruik (`BG-01`).
- De tests van upstream rond de gepatchte serverbestanden (`engine-v2-*`, `live-provider-*`, `provider-config-templates` en
  andere) draaien niet in onze CI (`BG-15`). Ze zijn bij de eerste bouw met de hand gedraaid: 17 bestanden, 88 geslaagd, 11
  overgeslagen, 0 fout (README, "Verificatie"). Draai ze bij een sync die een van de vier bestanden raakt.
- De rechten 0700 op de map van de database en op de configmap van de engine.
- Het menu zonder "Check for Updates...".
- Of v1 een provider uit een project toelaat (`BG-04`).
- Hoe lang een trage `start` de engine ophoudt (`BG-06`). **[NIET GEMETEN]**
- Windows, en de verpakte app op macOS. **[NIET GEMETEN]** De unittests, ook die van het aanhaakpunt, slagen op macOS sinds 18
  december 2026 ([`checks-voor-het-pushen`](../../kennisbank/knowledge/besluiten/platform/checks-voor-het-pushen.md)).

## 14. Code-kaart en herleidbaarheid

### 14.1 Waar wat staat

**Het aanhaakpunt en de server**

| Bestand | Wat | Belangrijkste namen |
|---|---|---|
| `apps/server/src/downstream-hooks.ts` | Het aanhaakpunt (nieuw) | `loadDownstreamServerHooks`, `addDownstreamRoutes`, `startDownstreamServerHooks`, `createSessionWorkspaces`, `createSessionActivityFeed`, `downstreamEngineMcp`, `engineConfigDirectory` |
| `apps/server/src/server.ts` | Laden, routes, starten, toegang, plaats en context (gewijzigd) | `startServer`, `createRoutes`, `forwardOpencodeV2Request`, `rememberPlacedSession`, `DOWNSTREAM_V2_INSTRUCTION_KEY` |
| `apps/server/src/organization-provider-gate.ts` | De poort voor providers (gewijzigd) | `organizationProviderGate` |
| `apps/server/src/managed-opencode-v2.ts` | De config van de engine (gewijzigd) | `renderOpencodeV2Config` |
| `apps/server/src/engine-v2-preview.ts` | Geschiedenis en connecties per map (gewijzigd) | `selectHistoryDatabase`, `reconcileWorkspaceMcp`, `syncKnownMcp`, `ENGINE_V2_UPKEEP_WAITS`, `engineInstanceId` |
| `apps/server/src/opencode-v2-session-home.ts` | Het thuis per sessie (upstream, ongewijzigd) | `createV2SessionHomes` |
| `apps/server/src/openwork-runtime-config.ts` | De config van engine v1, met `enabled_providers` uit de poort (upstream, ongewijzigd) | `buildOpenworkRuntimeConfigObjectFromSnapshot` |
| `apps/server/src/opencode-history.ts` | De volgorde van databases (upstream, ongewijzigd) | `resolveOpencodeHistoryDatabase` |
| `apps/server/src/runtime-opencode-config-store.ts`, `runtime-db.ts`, `workspace-default-model.ts`, `server-fetch.ts`, `routes/registry.ts`, `cloud-provider-sync.ts` in dezelfde map | Wat het aanhaakpunt gebruikt (upstream, ongewijzigd) | `writeGlobalRuntimeOpencodeConfig`, `runtimeDbPath`, `readWorkspaceDefaultModel`, `externalFetch`, `addRoute`, `markReloadPending` |
| `apps/server/test/downstream-hooks.test.ts` | Tests (nieuw) | – |
| `apps/server/test/downstream-engine-mcp.test.ts` | Test (nieuw) | – |
| `apps/server/test/opencode-v2-session-placement.test.ts` | Tests (nieuw) | – |

**De bundel**

| Bestand | Wat |
|---|---|
| `packages/bonzaiwork-server-hooks/src/server-hooks.ts` | `createCombinedHooks`, `Host`, `CombinedHooks` en de default export |
| `packages/bonzaiwork-server-hooks/src/engine-history.ts` | `engineHistoryDatabase`, `prepareEngineHistoryDatabase` |
| `packages/bonzaiwork-server-hooks/src/release-features.ts` | `resolveReleaseFeatures` |
| `packages/bonzaiwork-server-hooks/test/server-hooks.test.ts`, `packages/bonzaiwork-server-hooks/test/team-actions.test.ts` | Tests |
| `packages/bonzaiwork-server-hooks/package.json`, `tsconfig.json`, `README.md` in dezelfde map | Bouwen, typecontrole, uitleg. `tsconfig.json` neemt ook `../bonzaiwork-brains/src/assets.d.ts` mee: dat bestand geeft de sjabloonbestanden die `packages/bonzaiwork-brains` als tekst importeert hun type (afgeleid uit de code) |

De hooks van elk pakket staan in `packages/bonzaiwork-litellm/src/server-hooks.ts`,
`packages/bonzaiwork-brains/src/server-hooks.ts`, `packages/bonzaiwork-routines/src/routines.ts`,
`packages/bonzaiwork-today/src/hooks.ts`, `packages/bonzaiwork-connections/src/hooks.ts` en in
`packages/bonzaiwork-feedback/src/`.

**De app**

| Bestand | Wat |
|---|---|
| `apps/bonzaiwork/desktop-main/main.ts` | Zet de variabelen en laadt upstream |
| `apps/bonzaiwork/scripts/build-electron-entry.mjs` | Bundelt de hooks naar `dist-electron/server-hooks.js` |
| `apps/bonzaiwork/scripts/smoke-packaged.mjs` | Controleert dat de updater er niet is |
| `apps/bonzaiwork/src/backend/live/http.ts`, `apps/bonzaiwork/src/copy/server.ts` | Wachten op de start; de zinnen bij de codes |
| `apps/desktop/electron/updater.mjs`, `apps/desktop/electron/app-menu.mjs` | Geen updater en geen menu-item (gewijzigd) |

**De fork**

| Bestand | Wat |
|---|---|
| `PATCHES.md` | Elke afwijking met reden |
| `bonzaiwork.upstream.json` | De upstream-basis |
| `scripts/bonzaiwork/check-patches.mjs` | De controle: `OWN`, `GENERATED`, `SOFT_LIMIT`, `rows`, `patchId`, `branchBase` |
| `scripts/bonzaiwork/fork-workflows.mjs` | Workflows van upstream uit: `ENABLED` |
| `scripts/bonzaiwork/upstream-sync-report.mjs` | De tekst van de sync-PR: `WATCH`, `MAX_COMMITS` |
| `scripts/bonzaiwork/ci-scope.mjs` | Slaat documentatie over, niet `PATCHES.md`: `DOCS_ONLY` |
| `.github/workflows/upstream-sync.yml` | De dagelijkse sync |
| `.github/workflows/bonzaiwork.yml` | De job `fork-workflows` en de stap met de controle |
| `packages/features/src/registry.ts`, `packages/features/src/resolve.test.ts` | Vier vlaggen en hun test (gewijzigd) |
| `packaging/helm/openwork-ee/values.yaml`, `packaging/helm/openwork-ee/values.schema.json` | Gegenereerd uit het register (gewijzigd) |
| `AGENTS.md`, `.gitignore` | Projectregels; één regel (gewijzigd) |
| `CLAUDE.md` | Verwijst naar `AGENTS.md` (nieuw) |
| `.claude/settings.json` | Hooks van Claude Code (nieuw) |
| `.claude/agents/principes-review.md`, `.claude/agents/vertrouwelijkheid-review.md`, `.claude/agents/ontwerp-teksten-review.md` | Beoordelaars (nieuw) |
| `.claude/agents/lektoets-uitvoerder.md`, `.claude/agents/lektoets-beoordelaar.md`, `.claude/agents/gebruikerstest.md` | Toetsen van het delen (nieuw) |
| `.github/ISSUE_TEMPLATE/bonzaiwork-bug.yml`, `.github/ISSUE_TEMPLATE/bonzaiwork-idee.yml` | Formulieren van [feedback](../feedback/spec.md) (nieuw) |

### 14.2 Van eis naar code en test

`hooks.test` is `apps/server/test/downstream-hooks.test.ts`, `mcp.test` is `downstream-engine-mcp.test.ts` en `plaats.test` is
`opencode-v2-session-placement.test.ts` in dezelfde map. `bundel.test` is
`packages/bonzaiwork-server-hooks/test/server-hooks.test.ts`.

| Eis | Code | Test of controle |
|---|---|---|
| FR-001 tot en met FR-004 | De mappenindeling; `package.json` van de pakketten; `OWN` in `check-patches.mjs` | `check-patches.mjs` voor de paden; het importverbod heeft geen controle |
| FR-005 | `downstream-hooks.ts` | Geen; beoordeling |
| FR-006 en FR-007 | `loadDownstreamServerHooks` | `hooks.test`: "without hooks nothing changes"; `plaats.test`: "without a placement the creation is exactly what it was" |
| FR-008 tot en met FR-010 | `loadDownstreamServerHooks`, `isDownstreamServerHooks`, `isDownstreamRoute` | `hooks.test`: "OPENWORK_SERVER_HOOKS loads a module and rejects a malformed one", "a hooks module with an MCP hook that is not a function is rejected"; onbekende leden niet getest |
| FR-011 | `active`, `setDownstreamServerHooks` | Alle tests gebruiken het |
| FR-012 en FR-013 | `addDownstreamRoutes` | `hooks.test`: "routes register ahead of built-ins, with params and a rest wildcard" |
| FR-014 | `isDownstreamRoute`; `requireClient` en `requireHostToken` in `server.ts` | `pnpm --filter @bonzaiwork/litellm e2e` voor de keys; verder geen eigen test |
| FR-015 en FR-016 | De volgorde en de foutafhandeling in `server.ts` | Geen eigen test |
| FR-017 | `host.readOnly` per pakket (LiteLLM, breinen, routines, Voor jou, connecties); niet in feedback en niet op de MCP-routes van de breinen en Voor jou (`BG-09`) | De tests van de pakketten |
| FR-018 | De routes van de zes pakketten (§7.4) | De tests van de pakketten |
| FR-019 tot en met FR-021 | `startDownstreamServerHooks`, `startServer` | De e2e's draaien de echte volgorde; een fout in `start` heeft geen test |
| FR-022 | `whenStarted` in `litellm` en `brains` | `packages/bonzaiwork-litellm/test/proxy.test.ts`: "routes wait until the hooks have started" |
| FR-023 | `downstreamProviderGate`, `organizationProviderGate` | `hooks.test`: "an allowlist gates providers even without an organization policy" |
| FR-024 en FR-025 | `downstreamEnginePolicies`, `renderOpencodeV2Config` | `hooks.test`: "extra engine policies follow the provider allowlist; a hook cannot add provider rules"; de e2e van LiteLLM met een provider in een project |
| FR-026 | `downstreamEnginePermissions` | `hooks.test`: "engine permission rules from the hooks go first in the engine config" |
| FR-027 en FR-028 | `renderOpencodeV2Config`, `reloadEngineProviders` | `hooks.test` voor de host; de inhoud bij [engine-en-toegang](../engine-en-toegang/spec.md) |
| FR-029 en FR-030 | `assertDownstreamEngineWorkspace` | `hooks.test`: "a downstream workspace check fails closed without exposing filesystem errors" |
| FR-031 | `assertWorkspaceContext` in `packages/bonzaiwork-brains/src/server-hooks.ts` | `packages/bonzaiwork-brains/test/server-hooks.test.ts`: "a linked workspace with an invalid config fails closed until repaired"; na een mislukte start niet getest |
| FR-032 en FR-033 | `createSessionWorkspaces`, `createV2SessionHomes` | `hooks.test`: "a turn is activity of the workspace of its conversation's home, once", "a conversation that runs in the root of My agent for a project belongs to the project" |
| FR-034 tot en met FR-036 | `createSessionActivityFeed` | `hooks.test`: "session activity, running sessions, MCP entries and the global context", "a workspace made a moment ago is followed before its first turn" |
| FR-037 | `activeSessions`, `runningSessions` | `hooks.test`: "running sessions are those whose home is the workspace's folder", "counts as running for 10 minutes", "cost one engine request" |
| FR-038 | `workspaceFolder`, `readWithRetries` | `hooks.test`: "a workspace whose folder is missing at first", "a home that could not be read is tried again" |
| FR-039 | `emit` in `createSessionActivityFeed` | Geen eigen test gevonden |
| FR-040 en FR-041 | `DownstreamServerHost`, `startDownstreamServerHooks` | `hooks.test` voor de host; `engineRequest` in de e2e's |
| FR-042 en FR-043 | `setEngineGlobalContext`, `engineConfigDirectory` | `hooks.test`: "session activity, running sessions, MCP entries and the global context", "the engine config folder is the one managed-opencode-v2 uses" |
| FR-044 | `reloadEngineFolders` | `hooks.test`: "session activity, running sessions, MCP entries and the global context" |
| FR-045 en FR-046 | `downstreamSessionPlacement`, `forwardOpencodeV2Request`; `rootPlacement` in `packages/bonzaiwork-brains/src/project-root.ts` voor Windows | `plaats.test`: de eerste vier tests en die over `session.created` |
| FR-047 | De afhandeling van `session.forked` in `server.ts` | `plaats.test`: "a fork is the conversation of its source" |
| FR-048 en FR-049 | `downstreamSessionContext`, `DOWNSTREAM_V2_INSTRUCTION_KEY` | `plaats.test`: "before a turn the project's context goes in one instruction entry", "a client cannot write the entry the hooks fill" |
| FR-050 | `updateEngineMcp` | `hooks.test` voor de host |
| FR-051 en FR-052 | `downstreamEngineMcp`, `reconcileWorkspaceMcp`, `syncKnownMcp`, `syncEngineMcp` | `mcp.test`; `hooks.test`: "the hooks' MCP entries for a workspace's folder", "syncEngineMcp reaches the engine's known folders" |
| FR-053 tot en met FR-055 | `createCombinedHooks` | `bundel.test`: "één module met de routes en policies van beide", "register no route twice"; de fout bij een dubbele route niet getest |
| FR-056 | `start` in `createCombinedHooks` | Geen |
| FR-057 en FR-058 | `prepareEngineHistoryDatabase`, `downstreamEngineHistoryEnvironment` | `bundel.test`: "engine v2 gets BonzaiWork's own history database"; `hooks.test`: "engine v2 history" |
| FR-059 | `resolveReleaseFeatures`; `desktop-main/main.ts` voor eigen opslag online | `bundel.test`: "the release defaults to local projects and no personal remote", "personal connections are off by default" |
| FR-060 | `desktop-main/main.ts`, `build-electron-entry.mjs` | De smoketest in de CI |
| FR-061 en FR-062 | `desktop-main/main.ts`, `registerUpdaterIpc` | De smoketest: "the upstream updater is not registered" |
| FR-063 | `updateItems` in `app-menu.mjs` | Geen |
| FR-064 tot en met FR-069 | `PATCHES.md`, `bonzaiwork.upstream.json`, `check-patches.mjs` | Het script zelf draait in de CI; het heeft geen eigen tests |
| FR-070 | `bonzaiwork.yml`, `upstream-sync.yml`, `ci-scope.mjs` | Geen |
| FR-071 tot en met FR-080 | `upstream-sync.yml` | Geen; de echte runs: drie geslaagd, vijf mislukt op een conflict (§9 van de spec) |
| FR-081 | `upstream-sync-report.mjs` | Geen |
| FR-082 | Buiten de repository; README | Niet na te gaan |
| FR-083 | Afspraak; de sync heeft geen stap die merget | Geen |
| FR-090 | Instellingen op GitHub (§6.16); `permissions` in `upstream-sync.yml` en `bonzaiwork.yml` | Geen |
| FR-084 tot en met FR-087 | `fork-workflows.mjs`, de job `fork-workflows` in `bonzaiwork.yml`, `upstream-sync.yml` | Geen |
| FR-088 | `AGENTS.md`, `CLAUDE.md` | `check-patches.mjs` voor de rij |
| FR-089 | `.claude/settings.json`, `.claude/agents/` | `check-patches.mjs` voor de rij |

## 15. Herbouwen: volgorde, afhankelijkheden en valkuilen

### 15.1 Wat er eerst moet zijn

- De bron van upstream op een gepubliceerde release, met engine v2 als standaard.
- Voor de bundel: [litellm-en-keys](../litellm-en-keys/spec.md) eerst. De andere vijf pakketten kunnen later aansluiten.
- Voor de regels: [engine-en-toegang](../engine-en-toegang/spec.md).
- Voor de levering: [desktop-en-verpakking](../desktop-en-verpakking/spec.md).
- Een repository waarin `nightly` de standaardbranch is, met een spiegel `dev`, ingericht zoals §6.16 zegt; zie ook
  [ontwikkelproces](../ontwikkelproces/spec.md).

### 15.2 Bouwvolgorde

1. `bonzaiwork.upstream.json`, een lege `PATCHES.md` en `check-patches.mjs`, met de volledige geschiedenis in de CI. Zo heeft
   elke patch daarna vanaf het begin een rij.
2. `fork-workflows.mjs`, vóór de eerste push naar de fork.
3. Het aanhaakpunt met laden, routes en `start`, en de twee aanroepen in `server.ts`. Neem de test "without hooks nothing
   changes" meteen mee.
4. De providerlijst: de poort, dan de regels in de config van de engine. Bewijs het met een project dat zelf een andere
   provider noemt.
5. De bundel met alleen LiteLLM, en de variabelen in de entry van de app. Nu is er een app waarin een sessie werkt.
6. De eigen database voor de geschiedenis. Doe dit vóór iemand de app echt gebruikt: de keuze wisselt later niet meer.
7. De updater uit, met het menu-item.
8. De host: eerst `engineRequest` en `updateEngineMcp`, dan de meldingen van beurten met het thuis als maat.
9. `assertEngineWorkspace`, `enginePermissions` en de globale context, samen met de breinen.
10. De andere pakketten in de bundel.
11. De sync en het rapport. Beslis eerst `OV-01`, en probeer het conflict in een proefrepository.
12. `engineMcp`, `sessionPlacement` en `sessionContext`, alleen als hun functies terugkomen.

### 15.3 Valkuilen van de eerste bouw

| Valkuil | Wat er gebeurde | Zo voorkom je het |
|---|---|---|
| Routes antwoorden vóór `start` klaar is | Een vroeg verzoek om een key op te slaan gaf 404 | Wacht in de route, met een grens |
| De engine geeft voor elke map alles | Een beurt in het ene project legde bestanden vast in het brein van een ander | Vergelijk zelf het thuis |
| Het thuis van een ontbrekende map | Upstream onthoudt het eerste antwoord voorgoed, ook als de map er even niet is | Eerst `realpath`, dan pas vragen |
| Een project in de map van een ander | Een beurt telde dubbel als je op het begin van het pad vergelijkt | Hele mappen vergelijken |
| `OPENCODE_DB` voor het hele proces | v1 kan het bestand van v2 niet openen; de verpakte app startte niet | Alleen in de keuze van v2 |
| Mappen opnieuw opbouwen | De engine vergeet dan zijn connecties en openstaande vragen | Direct opnieuw registreren, en wachten tot alles stil is |
| Gebeurtenissen in stukken | Een regel kan over twee stukken verdeeld zijn, ook tussen CR en LF | De test met gesplitste CRLF overnemen |
| Een schone merge | Twee releases veranderden gedrag zonder conflict: de gedeelde database, en een nieuwe ingebouwde provider | Altijd de e2e en de smoketest draaien, en het rapport lezen |
| `gh` met twee remotes | `gh` kan de repository van upstream kiezen | `GH_REPO` vastzetten |
| Alleen `GITHUB_TOKEN` | Pushes met workflows mislukken en de PR krijgt geen CI | Een eigen token op alleen de fork |
| Een sync-PR met squash | De release zit dan voor git niet in `nightly` | Altijd een mergecommit |
| De controle vóór het committen | Ze leest `HEAD` en ziet de wijziging niet | Eerst committen |
| Een conflict in de sync | De werkmap stond op de release van upstream, zonder ons rapportscript. Vijf releases bleven zonder PR liggen, en de runs erna waren groen | Maak het rapport vóór de wissel, en push de branch pas als de PR te maken is |
| De configmap van de engine wordt op twee plekken berekend | `engineConfigDirectory` herhaalt `engineInstanceId`, omdat `engine-v2-preview.ts` het aanhaakpunt importeert. Lopen ze uit de pas, dan schrijft de server instructies en skills in een map die de engine niet leest | Neem de test "the engine config folder is the one managed-opencode-v2 uses" over, of zet de berekening in een derde bestand |
| `<state>` wordt op vijf plekken bepaald | De keuze van de geschiedenis leest eerst `HOME` en maakt het pad absoluut; de pakketten nemen `homedir()`, en routines en Voor jou nemen een lege variabele letterlijk (`BG-14`) | Bepaal `<state>` op één plek en geef hem door: leeg telt als niet gezet, het pad wordt absoluut, één bron voor de thuismap |
| Conflicten in gegenereerde bestanden | De Helm-waarden verschuiven bij elke langere sleutel | Het register mergen en `pnpm features:sync` draaien |

### 15.4 Wat de tests als aanvaller bewaken

- Een client die bij een geplaatste sessie zelf een id, map, rechten of metadata meestuurt.
- Een client die de instructie-ingang van de server schrijft: 403.
- Een sessie van het ene project opvragen via het andere, ook als beide in dezelfde map draaien: 404.
- Een project dat in zijn eigen `opencode.json` een andere provider aanzet.
- Een hook die zelf een provider wil toestaan.
- Een fout bij het voorbereiden van een project die een pad van het apparaat zou tonen.
- Een connectie van de hook met de naam van een eigen instelling: de eigen instelling blijft.

### 15.5 Niet overnemen

- De vier vlaggen in het register van upstream, zolang `OV-03` open is. Een eigen register haalt vier patches weg.
- De route `/bonzaiwork/litellm/ws/:workspaceId/v1/*`, als er dan nog geen aanroeper is.
- De tekst bij `updater.mjs` in `WATCH`, die niet meer klopt.
- De weg voor een echt conflict in `upstream-sync.yml`: maak het rapport vóór de werkmap naar de release gaat. Alleen het script
  uit `nightly` halen is niet genoeg: het leest ook `PATCHES.md` uit de werkmap en meldt zonder dat bestand nul gepatchte
  bestanden, zonder fout.
- De verouderde opdracht in de README die alleen de bundel van LiteLLM laadt.
- Oude keuzes die al vervangen zijn: importeren uit `apps/app`, beginnen op `dev`, en `OPENCODE_DB` voor het hele proces.

## 16. Open werk

| Werk | Waarom | Zie |
|---|---|---|
| De sync bij een echt conflict herstellen, en de branch pas pushen als de PR te maken is | Anders telt een release als afgewezen zonder dat iemand hem zag; dat gebeurde met vijf releases | `BG-01`, `BG-11`, `OV-01` |
| `v0.18.73` of nieuwer met de hand binnenhalen, en de vijf branches zonder PR opruimen | De fork staat nog op `v0.18.66`; de conflicten zitten in `server.ts`, `organization-provider-gate.ts`, `engine-v2-preview.ts` en `AGENTS.md` | `BG-01`, §6.14 |
| Nagaan waarom GitHub Actions stilstaat | De sync van 27 november 2026 staat in de wachtrij, en daarna is er geen run meer | `OV-08` |
| Beslissen over de grens van 10 en over de vier vlaggen | Er zijn 12 gewijzigde bestanden | `BG-02`, `BG-03`, `OV-02`, `OV-03` |
| Beslissen wat er gebeurt als de breinen niet starten, en dat testen | De modellen zijn er dan, maar elke sessie krijgt 503 | `BG-05`, `OV-04` |
| Een test voor een mislukte `start` per pakket | SC-04 is niet gemeten | §13.4 |
| Nagaan wat v1 toelaat, en of die weg dicht moet | De providerlijst is alleen voor v2 sluitend | `BG-04`, `OV-05` |
| De duur van een trage `start` meten, en beslissen of er een grens komt | Hij houdt de engine op | `BG-06` |
| `pnpm features:check` in de CI voor `nightly` | Een vergeten `features:sync` valt niet op | `BG-12`, `OV-06` |
| CodeQL voor `nightly` op gewone servers van GitHub | Onze TypeScript wordt nu niet geanalyseerd | `BG-13`, `OV-06` |
| De tests van upstream rond de vier gepatchte serverbestanden in de CI, of vast onderdeel van een sync | Een breuk daar geeft nu geen rode CI | `BG-15` |
| De kandidaten aan upstream aanbieden | Zonder dat vervalt er geen enkele patch | `SC-09`, `OV-07` |
| Tests voor de drie scripts | Ze bewaken de fork en hebben er zelf geen | `BG-10`, `OV-09` |
| De verouderde documenten bijwerken | §12 en K1 tot en met K19 | – |
