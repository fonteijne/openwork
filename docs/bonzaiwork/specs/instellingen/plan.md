# Instellingen van de app en van een project: plan zoals gebouwd

Hoe de twee instellingenpagina's gebouwd zijn. Wat ze doen en waarom, staat in [spec.md](spec.md); de nummers `FR-…`, `NFR-…`,
`SC-…`, `RG-…`, `BG-…`, `K…` en `OV-…` verwijzen daarheen.

| | |
|---|---|
| **Status** | Gebouwd en in `nightly`. Een groot deel is een scherm op routes van de OpenWork-server; BonzaiWork heeft voor dit onderwerp geen eigen serverroute. Verbruik, uitvoermodus, mappen, taal, updates en plug-ins staan in de echte app op slot |
| **Peildatum** | 25 december 2026, code gelezen op `986ab2457` |
| **Bouwdocumenten** | [`ui-ux-overhaul.md`](../../ui-ux-overhaul.md) (§3, §6, §14), [`ui-v2.md`](../../ui-v2.md), [`ui-v3.md`](../../ui-v3.md), [`frontend-contract.md`](../../frontend-contract.md) (§5.5, §5.7, §7.3), [`ontbrekende-server-routes.md`](../../ontbrekende-server-routes.md), fase 7: [`werklijst.md`](../../to-do/delen-op-verzoek-fase7/werklijst.md) en [`besluiten.md`](../../to-do/delen-op-verzoek-fase7/besluiten.md) |
| **Architectuur in de kennisbank** | [`architectuur/ui-app.md`](../../kennisbank/knowledge/architectuur/ui-app.md), [`architectuur/engine-v2.md`](../../kennisbank/knowledge/architectuur/engine-v2.md), [`architectuur/upstream-laag.md`](../../kennisbank/knowledge/architectuur/upstream-laag.md) |

## Hoe je dit leest

- Verwijzingen naar code noemen het bestand en de naam van een functie of constante, geen regelnummer: regels schuiven.
- Afkortingen voor paden:

  | Afkorting | Pad |
  |---|---|
  | `app/` | `apps/bonzaiwork/src/` |
  | `settings/` | `apps/bonzaiwork/src/features/settings/` |
  | `desktop-main/` | `apps/bonzaiwork/desktop-main/` |
  | `server/` | `apps/server/src/` (de OpenWork-server; upstream) |
  | `electron/` | `apps/desktop/electron/` (de desktop-app van OpenWork; upstream) |
  | `paths/` | `packages/paths/` (upstream) |
  | `policy/` | `packages/bonzaiwork-policy/src/` |

- "Upstream" is code van OpenWork die BonzaiWork gebruikt zonder haar te wijzigen, tenzij het er staat.
- "Afgeleid" betekent: het volgt uit de code, maar is niet in een draaiende app bekeken.
- Er zijn voor dit onderwerp geen hulpmiddelen van de AI, dus ook geen namen in de engine.
- De inhoud van een groep die bij een andere functie hoort, staat in het plan van die functie. Hier staat dan alleen waar de
  groep hem ophangt.

## 1. Samenvatting

De instellingen bestaan uit vier delen:

- **Twee pagina's** in de app: `AppSettingsPage` en `ProjectSettingsPage`. Beide zijn een strook pillen met links en daaronder
  één groep. De groep komt uit het adres; de pagina houdt zelf niet bij welke open is.
- **Een overzicht** boven de groepen van een project (`Overview`). Het leest dezelfde gegevens als de groepen en toont de stand.
- **Een klein stel bouwstenen** voor rijen, sloten, sleutelvelden en foutafhandeling (`settings/shared.tsx` en `app/components/ui/`).
- **Routes van de OpenWork-server** voor variabelen, uitvoermodus, mappen, het log en de export. De live-backend vertaalt ze naar
  het contract in `app/backend/types.ts`. De demo-backend bootst ze na in de browser.

Alleen het thema staat volledig in de app. Verbruik heeft wel een scherm en een contract, maar geen route.

## 2. Technische context

| Onderwerp | Hoe |
|---|---|
| Taal en runtime | TypeScript. De app is React met Vite; de server draait in het hoofdproces van Electron |
| Bibliotheken van de app | `@tanstack/react-query` `^5.96.2`, `@base-ui/react` `^1.4.1`, `zustand` `^5.0.12`, `vite` `^6.4.4`, `vitest` `^5.0.5`, Tailwind |
| Adressen | Hash-routes, eigen router in `app/lib/router.ts`, zonder routerbibliotheek |
| Opslag | `localStorage` voor het thema; bestanden van de server voor variabelen, uitvoermodus, mappen en log (§5) |
| Engine | OpenCode v2. Hij levert alleen een versie. De uitvoermodus en de mappen zijn gebouwd voor v1 en werken niet met v2 |
| Buiten | Geen verkeer naar buiten vanuit dit onderwerp. Een key koppelen gaat wel naar LiteLLM ([litellm-en-keys](../litellm-en-keys/spec.md)) |
| Testen | `vitest` voor de app; `node --test` en `node:test` voor de namen van variabelen in desktop en server |
| Platformen | macOS, Windows, Linux. Alleen de namen van variabelen hebben tests voor Windows |

## 3. Toets aan de harde eisen

| Eis | Hoe de instellingen eraan voldoen | Kanttekening |
|---|---|---|
| **E1** Zelfstandige app | Alles zit in de app en de meegeleverde server | – |
| **E2** Eigen UI | Alle schermen staan in `apps/bonzaiwork`; niets komt uit `apps/app` | – |
| **E3** Upstream blijft mergebaar | De routes van upstream worden gebruikt zoals ze zijn | Daardoor erft de app hun beperkingen: de lijst met mappen geldt voor alle projecten (`BG-01`), en de zinnen in het log zijn van de server (`BG-13`) |
| **E4** Alleen LiteLLM | Er is geen keuze voor een leverancier. Het adres van de gateway is alleen te lezen | – |
| **E5** Keys nooit in configbestanden | De Bonzai Key gaat via het keyveld naar de keychain, niet naar `env.json` | Wie zelf een geheim als variabele bewaart, bewaart het leesbaar (`BG-02`) |
| **E6** Geen verkeer naar de OpenWork-cloud | De rij "Updates" is alleen tekst; de build zet `OPENWORK_DISABLE_UPDATER` op `1` | – |
| **E7** Geen code uit `/ee` | Er wordt niets uit `/ee` geïmporteerd | – |
| Gouden regel: importeren, niet aanpassen | Voor dit onderwerp is geen wijziging in upstream gevonden, op de updater na ([desktop-en-verpakking](../desktop-en-verpakking/plan.md)) | – |
| `AGENTS.md`: zichtbaar gedrag achter een schakelaar | De pagina's zelf hebben geen schakelaar. Onderdelen van teamkennis en persoonlijke connecties hebben die wel (§10) | De hoofdpagina's zijn ouder dan de eerste release. Of er een afweging was, is niet vastgelegd |

## 4. Architectuur

```
App (apps/bonzaiwork)                                   Server (in het hoofdproces van Electron)

#/instellingen/<groep> ──> AppSettingsPage              routes/core.ts   /env            EnvService ──> env.json
#/p/<id>/instellingen/… ─> ProjectSettingsPage          server.ts        /permissions/mode  ──> config van het project
        |                     |-- Overview                               /authorized-folders ─> runtime-config (globaal)
        |                     `-- <groep>                                /audit ──> audit/<id>.jsonl
        v                                                                /export, /health
  queries.ts (React Query) ──> Backend ──> live/index.ts ──HTTP──>       /bonzaiwork/status, keys, brains (hooks)
                                  |            `-- engine.info ────────> engine v2  /api/info
                                  |            `-- live/desktop.ts ────> Electron: mapkiezer, map openen
                                  `── demo/index.ts (browser, localStorage)

electron/runtime.mjs ── leest env.json bij het starten ──> process.env ──> server
```

- De pagina's roepen nooit zelf HTTP aan. Ze gebruiken `useBackend()` en de hooks in `app/backend/queries.ts`.
- `app/app.tsx` bepaalt de groep. Bij een oud adres met een sectie geeft de router die groep al mee; `project-brain` wordt de
  groep `brein`.
- `backend.capabilities` beslist of iets op slot staat of ontbreekt. Een component vraagt nooit of hij in de demo zit, behalve
  voor "Restart demo" en het woord "Demo" bij de versies.
- `env.json` heeft twee lezers: de server (`EnvService`) en de desktop-app (`loadUserEnvFile`), die de waarden in `process.env` zet
  vóór de server start.
- **Engine v2 krijgt die waarden niet.** `inheritedEngineEnv` geeft alleen de namen in `ENGINE_INHERITED_ENV` door. Een lokale
  connectie draait onder de engine en krijgt alleen wat in haar eigen `environment` staat (`mapRuntimeMcpToV2`).

## 5. Opslag en schijfindeling

| Wat | Waar | Schrijver |
|---|---|---|
| Thema | `localStorage`, sleutel `bonzaiwork.theme`: `light` of `dark`; ontbreekt bij "System" | `setTheme` in `app/lib/theme.ts` |
| Persoonlijke variabelen | `env.json` in `~/.config/openwork` of `$XDG_CONFIG_HOME/openwork`; Windows: `%APPDATA%\openwork`. `OPENWORK_ENV_STORE` wijst een ander bestand aan | `EnvService` in `server/env-file.ts`; pad uit `openworkEnvStorePath` in `paths/index.mjs` |
| Uitvoermodus | `permission["*"]` in het configbestand van OpenCode in de map van het project | `setWorkspaceRunMode` in `server/workspace-run-mode.ts` |
| Mappen | `permission.external_directory` in de globale runtime-config van de server | de route in `server/server.ts` |
| Log | `<datamap>/audit/<project-id>.jsonl`. Datamap: `OPENWORK_DATA_DIR`, anders `~/.openwork/openwork-server`. Oude plek die nog gelezen wordt: `.opencode/openwork/audit.jsonl` in het project | `recordAudit` in `server/audit.ts` |
| Naam en e-mailadres | bij de server; zie [my-agent-opslag](../my-agent-opslag/plan.md) | `backend.brains.setAuthor` |
| Uiterlijk, beschrijving, klant | op het apparaat; zie [projecten](../projecten/spec.md) | `app/backend/live/meta.ts` |
| Demo | `localStorage`, sleutel `bonzaiwork.demo.v8.<leeg of vol>.<keyMode>`, met `version: 11` | `app/backend/demo/index.ts` |

**`env.json`**

| Veld | Type | Betekenis |
|---|---|---|
| `schemaVersion` | getal | `1` |
| `updatedAt` | getal | Milliseconden sinds 1970, laatste schrijfactie |
| `variables[].key` | tekst | Naam; patroon `^[A-Za-z_][A-Za-z0-9_]*$` |
| `variables[].value` | tekst | De waarde, onversleuteld |
| `variables[].updatedAt` | getal | Milliseconden sinds 1970 |

```json
{
  "schemaVersion": 1,
  "updatedAt": 1798156800000,
  "variables": [
    { "key": "VOORBEELD_TOKEN", "value": "geheim", "updatedAt": 1798156800000 }
  ]
}
```

De lijst staat op naam gesorteerd, met twee spaties inspringing en een regeleinde aan het eind. Schrijven gaat via een tijdelijk
bestand `.env.<pid>.<ms>.<hex>.tmp` in dezelfde map (vlag `wx`, rechten `0600`), dan hernoemen, dan `chmod 0600`. Een wachtrij in
het proces zet wijzigingen achter elkaar.

**Uitvoermodus in de config van het project**

| Modus | `permission["*"]` |
|---|---|
| `default` | ontbreekt |
| `approve` | `"ask"` |
| `run-everything` | `"allow"` |

Elke andere waarde, zoals `"deny"`, en een bestand met dubbele sleutels of een fout, maakt de modus niet ondersteund. Dat
geldt ook voor een ongeldige regel elders in `permission`, en als de engine een andere map gebruikt dan het pad van het project
(`runModeState` in `server/server.ts`). Schrijven gebeurt met `jsonc-parser`: opmerkingen en smallere regels blijven staan, en `*` komt vooraan, omdat bij OpenCode de laatste
passende regel wint.

**Mappen in de runtime-config**

```json
{ "permission": { "external_directory": { "/pad/naar/map/*": "allow" } } }
```

De hoofdmap van de schijf wordt `/*`. Regels die geen `allow` met `/*` aan het eind zijn, blijven staan en tellen mee in
`hiddenCount`.

**Een regel in het log**

| Veld | Type | Betekenis |
|---|---|---|
| `id` | tekst | Kort willekeurig id |
| `workspaceId` | tekst | Het project |
| `actor` | object | `{ type, clientId?, tokenHash?, scope? }`; `type` is `host` (host-token) of `remote` (token van de app) |
| `action` | tekst | Bijvoorbeeld `config.write` of `config.authorized_folders.write` |
| `target` | tekst | Pad of naam |
| `summary` | tekst | De zin die de app toont |
| `timestamp` | getal | Milliseconden sinds 1970 |

```json
{"id":"a1b2c3","workspaceId":"ws_1","actor":{"type":"host"},"action":"config.write","target":"/pad/opencode.json","summary":"Set workspace run mode to approve","timestamp":1798156800000}
```

De server voegt alleen toe en ruimt niets op.

## 6. Levensloop

### 6.1 De app start

1. Het script in `apps/bonzaiwork/index.html` leest `bonzaiwork.theme` vóór het eerste beeld en zet `data-theme` en `color-scheme`
   op `<html>`. Bij een fout zet het alleen `data-theme` op `light`. `theme-color` staat los daarvan in twee vaste `<meta>`-regels: `#ebe8e3`
   bij `prefers-color-scheme: light` en `#131211` bij `dark`. Die volgen het besturingssysteem, niet de keuze bij "Theme".
2. `app/main.tsx` roept `applyTheme()`, `watchSystemTheme()` en `watchRouteHistory()` aan en maakt de `QueryClient`.
3. De live-backend vraagt de server wat hij kan (§7.4). Daarna staat vast welke groepen en sloten er zijn.

### 6.2 De desktop-app start en geeft variabelen mee

1. `createRuntimeManager` in `electron/runtime.mjs` bewaart bij het begin een kopie van de omgeving (`inheritedProcessEnv`).
2. Bij het starten van de server leest `loadUserEnvFile` het bestand. Ontbreekt het of is het kapot, dan is de lijst leeg, zonder melding.
   Namen die niet aan het patroon voldoen en namen met `OPENWORK_` of `OPENCODE_` vallen weg.
3. `reconcileInjectedUserEnv` haalt weg wat eerder is meegegeven maar niet meer bewaard is, en zet de rest in `process.env`. Wat al in
   de omgeving stond, wint.
4. De server draait in hetzelfde proces en ziet de waarden dus. Programma's die de server zelf start met zijn eigen omgeving, krijgen
   ze ook; `packages/bonzaiwork-today/src/connectors.ts` doet dat voor de koppeling van de agent.
5. Engine v2 krijgt alleen de namen in `ENGINE_INHERITED_ENV` (paden, taal, tijdelijke mappen, Windows-mappen, certificaten en de plek
   van een uitvoerbaar bestand), en de variabelen die de server zelf voor hem zet (`BG-03`).

### 6.3 Een pagina openen

1. `parse` vertaalt de hash naar een route. Een onbekende groep van de app wordt `null` en daarna `toegang`; in een project wordt hij
   `project`. Het adres blijft staan (`RG-01`).
2. `app/app.tsx` vervangt het adres door `#/welkom` in twee gevallen: bij één key per gebruiker zonder key (elk adres), of als de eerste
   start niet af is en het een pagina van de app is (`needsOnboarding`: de app-instellingen wel, die van een project niet). Een onderbroken
   projectadres onthoudt ze (`bounced` in `App`) en opent ze als de poort opengaat zonder dat het formulier een nieuw project opent. Rondt de
   gebruiker het formulier af, dan gaat `begin` in `app/features/onboarding/onboarding.tsx` naar het nieuwe project en blijft hij daar.
3. `ProjectSettingsPage` zoekt het project. Laadt het, dan staat er een grijze vorm; bestaat het niet, dan `ProjectMissing`.
4. De pagina bepaalt of `brein` er mag zijn: niet bij My agent, en alleen met `teamKnowledge` of `brains`. Anders toont ze `project`
   zonder het adres te wijzigen.
5. De `Disclosure` in `Overview` krijgt de groep als React-`key`. Daardoor begint hij bij elke wissel opnieuw (`FR-058`). Vragen voor een
   groep die al open is, staan in het overzicht uit (`enabled: false`), want die rij staat er dan niet. De vraag naar verbruik hangt alleen
   aan `usage`, niet aan de groep.

### 6.4 Een tekstrij bewaren

1. "Edit" zet `InlineTextRow` in de bewerkstand met de huidige waarde en de focus erin.
2. Enter bewaart; bij meer regels ⌘ of Ctrl met Enter. De tekst wordt ontdaan van spaties aan de randen. Is hij gelijk aan de oude, dan
   sluit het veld zonder aanroep.
3. `onSave(next, previous)` loopt. Lukt het, dan sluit het veld en gaat de focus via `requestAnimationFrame` terug naar "Edit". Mislukt
   het, dan blijft het veld open en staat `errorText(error)` eronder.
4. `saveWithUndo` in `group-project.tsx` toont een melding met "Undo", die de vorige waarde opnieuw bewaart.

### 6.5 Een handeling zonder veld

`attempt(action, success?)` in `settings/shared.tsx` voert de handeling uit. Lukt ze, dan komt er een melding en geeft hij `true` terug.
Mislukt ze, dan roept hij `reportFailure(errorText(error))` aan en geeft hij `false` terug. De fout staat bovenaan de werkplek. Bij
een andere route roept `app/features/shell/app-shell.tsx` `clearFailure(FAILURE_CARRIES_MS)` aan: een fout jonger dan 2 seconden blijft.

### 6.6 Een variabele

1. **Lezen.** `GET /env?includeValues=false`. Bij een fout toont het scherm de lege stand (`RG-05`).
2. **Bewaren.** De naam wordt bijgesneden en in hoofdletters gezet. `SecretInput.take()` haalt de waarde uit het veld en wist het, nog
   vóór de controle. De app toetst `/^[A-Z_][A-Z0-9_]*$/` en een niet-lege waarde. Daarna gaat `PUT /env`.
3. De server toetst de naam opnieuw, weigert gereserveerde namen (§7.2), schrijft het bestand, roept `onChange` aan en doet
   `syncManagedProviderAuth`.
4. `onChange` laat engine v2 zijn lijst van leveranciers opnieuw opbouwen (`scheduleMirror` in `server/engine-v2-preview.ts`). Dat gaat om
   keys van modellen, niet om de omgeving van de engine.
5. De app maakt `["env"]` ongeldig, toont "Stored" en sluit de dialoog. Bij een fout blijft de dialoog open, met de waarde leeg (`BG-10`).
6. **Verwijderen.** `DELETE /env/<naam>` zonder vraag, dan "Variable deleted".

De server houdt de lijst na de eerste keer lezen in het geheugen. Wie het bestand met de hand wijzigt, ziet dat pas na een herstart
(afgeleid). Is het bestand kapot, dan geeft de server `invalid_env_store` en schrijft hij er niet overheen (`RG-06`).

### 6.7 De uitvoermodus wijzigen

Alleen te bereiken als het verkeer van sessies niet via OpenCode v2 loopt, en als de map waarin OpenCode voor het project werkt de map van het
project is (`runModeState` in `server/server.ts`).

1. `PUT …/permissions/mode` controleert de modus, de ondersteuning en of elke sessie van het project stil is.
2. `requireApproval` vraagt toestemming. De desktop-app start de server met `approvalMode: "auto"`, dus dat is meteen goed.
3. Binnen `withEngineDirectoryFence` controleert de server alles nog een keer, omdat er tijdens het wachten iets gestart kan zijn.
4. Hij schrijft de config, zet een regel in het log en probeert de engine te herladen.
5. Lukt het herladen niet, dan is het antwoord `refresh: "deferred"` met `refreshPending: true`. Een volgende `PUT` probeert het
   opnieuw. De app leest dat veld niet en zegt "Saved" (`BG-12`).

### 6.8 Mappen wijzigen

1. De desktop-app opent de mapkiezer (`pickDirectory`), elders komt een `PromptDialog`. Annuleren doet niets.
2. De app stuurt altijd de hele lijst. Er is geen controle op gelijktijdige wijzigingen: de laatste wint.
   Een lijst die nog laadt of niet te lezen was, telt als leeg: dan gaat alleen de nieuwe map mee en vervallen alle andere (`RG-23`).
   "Add folder" staat er zolang `mode.data?.supported !== false`, dus ook als het lezen van de uitvoermodus loopt of mislukt is. De route
   `PUT …/authorized-folders` toetst niet op OpenCode v2; alleen de app houdt de lijst dan tegen.
3. De server maakt elk pad netjes met `normalizeAuthorizedFolderPath`, haalt dubbele en de map van het project weg, vraagt toestemming en
   schrijft de globale config. Een oude regel per project ruimt hij daarbij op.
4. `attempt` vangt een fout zelf af. De `PromptDialog` ziet dus altijd succes en sluit (`RG-10`).

### 6.9 De demo opnieuw beginnen

"Restart demo" vraagt een bevestiging, roept `backend.reset()` aan, zet de hash op `#/` en herlaadt de pagina.

## 7. Contracten

### 7.1 Adressen

| Adres | Route in `app/lib/router.ts` |
|---|---|
| `#/instellingen` | `{ name: "settings", group: null }` |
| `#/instellingen/<groep>` | `{ name: "settings", group }`; groepen in `APP_SETTINGS_GROUPS` |
| `#/p/<id>/instellingen[/<groep>]` | `{ name: "project-settings", projectId, group }`; groepen in `SETTINGS_GROUPS` |
| `#/p/<id>/instellingen/<oude sectie>` | dezelfde route met `section`; groep uit `settingsGroupOf` |
| `#/p/<id>/instellingen/files` | `{ name: "project-files" }` |
| `#/p/<id>/instellingen/brain`, `#/p/<id>/brein` | `{ name: "project-brain" }` |

`href` maakt van een route het adres en laat de groep `project` weg. `parse` negeert alles na een `?` en laat een stuk met een kapotte
codering ongewijzigd staan. `navigate(route, { replace })` doet niets als het adres al klopt.

### 7.2 Routes van de server

**Wie:** `host` = het host-token van deze computer (kop `X-OpenWork-Host-Token`); `client` = het token van de app (`Authorization: Bearer`). Elke route
die een project noemt, geeft `404 workspace_not_found` of `403 workspace_unauthorized` als dat niet mag. Een server die alleen-lezen
draait, geeft bij schrijven `403 read_only`.

| Route | Wie | In | Uit | Fouten |
|---|---|---|---|---|
| `GET /env` | host | `?includeValues`, standaard `true`: met de waarden leesbaar in het antwoord; de app stuurt `false` | `{ items: [{ key, updatedAt, hasValue, value? }] }` | 409 `invalid_env_store` |
| `PUT /env` | host | `{ key, value }` of `{ entries: [{ key, value }] }` | `{ ok: true, count }` | 400 `invalid_entry`, `invalid_env_key`, `reserved_env_key`, `no_entries`; 409 `invalid_env_store` |
| `DELETE /env/:key` | host | – | `{ ok: true }` | 400 `invalid_env_key`; 404 `env_not_found`; 409 `invalid_env_store` |
| `GET /workspace/:id/permissions/mode` | client | – | `{ mode, catchAll, supported, reason?, path, refreshPending }` | – |
| `PUT /workspace/:id/permissions/mode` | client, minstens `collaborator` | `{ mode }`: `default`, `approve`, `run-everything` | de stand, met `changed`, `refresh` (`reloaded`, `deferred`, `skipped`), `refreshPending`, `reason?` | 400 `invalid_payload`; 403 `write_denied`; 409 `workspace_run_mode_unsupported`, `workspace_run_mode_busy`, `workspace_run_mode_activity_unknown` |
| `GET /workspace/:id/authorized-folders` | client | – | `{ folders, hiddenCount, workspaceRoot }` | – |
| `PUT /workspace/:id/authorized-folders` | client, minstens `collaborator` | `{ folders: string[] }`, de hele lijst | `{ folders, hiddenCount, updatedAt }` | 400 `invalid_payload`; 403 `write_denied` |
| `GET /workspace/:id/audit` | client | `?limit=50`; standaard 50, hoogstens 200 | `{ items: AuditEntry[] }`, nieuwste eerst | – |
| `GET /workspace/:id/export` | client | `?sensitive=auto`, `include` of `exclude`; de app stuurt niets | `{ workspaceId, exportedAt, opencode, openwork, skills, commands, files? }` | 409 `workspace_export_requires_decision`; 400 `invalid_workspace_export_sensitive_mode` |
| `GET /health` | geen | – | `{ ok, version, opencodeVersion, opencodeInstalledVersion, uptimeMs }` | 503 zolang de server niet klaar is |
| `GET /api/info` (engine v2) | via de server | – | `version` | – |
| `GET /bonzaiwork/projects/:id/usage` | – | `?period=month` | `Usage` **[VOORSTEL]** | bestaat niet |

**Gereserveerd** zijn namen met `OPENWORK_` of `OPENCODE_` (op Windows ongeacht hoofdletters), behalve `OPENWORK_API_KEY`,
`OPENWORK_MODELS_API_KEY`, `OPENWORK_INFERENCE_BASE_URL` en `OPENWORK_MODELS_BASE_URL` (`RESERVED_PREFIXES` en `PERSISTABLE_INTERNAL_KEYS` in
`server/env-file.ts`). Die vier zijn te bewaren, maar de desktop-app geeft ze niet mee (`isReservedUserEnvKey` in `electron/runtime.mjs`).
Andere voorvoegsels zijn niet gereserveerd, ook `BONZAIWORK_` en `DEN_FEATURE_` niet (`BG-04`).

De server kent ook `GET /env/keys`, `GET /env/:key` en `GET`/`PUT /env/status`. De app gebruikt ze niet.

De export geeft zonder keuze (`auto`) `409 workspace_export_requires_decision` als iets op een geheim lijkt in het engine-bestand van het
project of in een bestand onder `.opencode/plugins/` of `.opencode/tools/`. De agents, skills en commando's toetst de server niet
(`collectWorkspaceExportWarnings` in `server/workspace-export-safety.ts`). De app stuurt geen keuze mee, dus de gebruiker ziet dan een
fout met een nummer (afgeleid). De handeling en de regels van de toets horen bij [projecten](../projecten/plan.md) (`FR-142` en `BG-25`
aldaar).

Routes van andere onderwerpen die de pagina's gebruiken: `/bonzaiwork/status` en `/bonzaiwork/keys/…`
([litellm-en-keys](../litellm-en-keys/plan.md)), `/bonzaiwork/brains/…` ([teamkennis](../teamkennis/plan.md),
[my-agent-opslag](../my-agent-opslag/plan.md)) en `/bonzaiwork/connections/…`
([personal-connections](../personal-connections/plan.md)).

### 7.3 De backend-interface

Uit `app/backend/types.ts`:

```ts
type RunMode = "default" | "approve" | "run-everything";
type RunModeState = { mode: RunMode | null; supported: boolean; reason: string | null };
type AuditEntry = { id: string; action: string; summary: string; actor: string; at: number };
type EnvVar = { key: string; hasValue: boolean };
type Versions = { app: string; server: string | null; engine: string | null };
type Usage = {
  period: "month"; spend: number; currency: string; maxBudget: number | null; budgetResetAt: number | null;
  byModel: { model: string; spend: number; tokens: number }[];
};
```

| Methode | Live | Demo |
|---|---|---|
| `config.runMode(id)` | `GET …/permissions/mode`; ondersteund tenzij `supported` onwaar is; `reason` altijd `null` | uit de staat; niet ondersteund met `?engine=v2` |
| `config.setRunMode(id, mode)` | `PUT …/permissions/mode` | zet de modus; "Run everything" laat de demo niets meer vragen |
| `config.folders(id)` / `setFolders(id, folders)` | `…/authorized-folders` | per project; bijgesneden en zonder dubbele |
| `config.audit(id)` | `GET …/audit?limit=50`; `host` en `owner` worden "Jij", `agent` wordt "Agent", de rest "App". De server schrijft alleen `host` (een route voor `host`) en `remote` (een route voor `client`, ook als de app het host-token meestuurt), dus "Agent" komt niet voor | hoogstens 100 regels, met Nederlandse zinnen |
| `settings.env()` / `setEnv(key, value)` / `removeEnv(key)` | `/env`, met host-token | uit de staat, gesorteerd; geen gereserveerde namen |
| `settings.versions()` | `/health`, `/api/info` van het eerste project, en `__APP_VERSION__` uit de build | `server` en `engine` zijn `null` |
| `projects.usage(id)` | geeft meteen `null` zolang `/bonzaiwork/projects` er niet is; anders `GET /bonzaiwork/projects/:id/usage?period=month`, en elke fout wordt `null` | bedragen in euro's |
| `projects.exportUrl(id)` | haalt de export op en maakt er een blob-adres van | blob uit de staat |
| `desktop.pickFolder()` | brug `pickDirectory`, titel "Folder for this project" | – |
| `desktop.openFolder(path)` | brug `__openPath`; een niet-lege tekst terug is een fout | – |

De brug is `window.__OPENWORK_ELECTRON__.invokeDesktop` (`app/backend/live/desktop.ts`).

### 7.4 Mogelijkheden (`capabilities`)

| Naam | Live | Demo | Wat ervan afhangt |
|---|---|---|---|
| `usage` | uitkomst van `probe("/bonzaiwork/projects")`; die route bestaat niet, dus onwaar | waar | balk of slot, rij "Usage" |
| `folderPicker`, `revealPath` | er is een brug naar de desktop-app | onwaar | mapkiezer, knop om een map te openen |
| `brains` | de server heeft de routes | waar | groep `brein`, My agent |
| `teamKnowledge`, `remotePersonalStorage` | `/bonzaiwork/brains/capabilities` | waar, uit met een parameter | naam van de groep, "Other projects", naam en e-mailadres |
| `personalConnections` | `/bonzaiwork/connections/capabilities` | waar, uit met een parameter | "From My agent", telling in het overzicht |
| `today` | uitkomst van `probe("/bonzaiwork/today/settings")` | waar | de agent op Voor jou in "For you and Tasks": instellingen of slot |
| `routines` | uitkomst van `probe("/bonzaiwork/routines")` | waar | samen met `brains`: het dromen in "For you and Tasks", schakelaar of slot |
| `harness` | `brains`, en `probe("/bonzaiwork/harness")` | waar | waar de lijst in "For all projects" vandaan komt: uit het harnas, of uit de skills en commando's die de routes van OpenWork geven. Eigen skills zijn daar in de echte app alleen met `harness` en My agent te maken en te wijzigen |
| `sharing` | onwaar | onwaar | zichtbaarheid van een project |
| `globalConfig` | onwaar | waar | commando's voor alle projecten maken, en zonder `harness` ook het maken en bewerken van skills in die lijst. Eigen skills voor alle projecten maakt, wijzigt en verwijdert de gebruiker in de echte app via My agent, ook met `globalConfig` onwaar ([werkwijzen-en-skills](../werkwijzen-en-skills/plan.md) §9.1) |

`probe` geeft waar terug tenzij het antwoord 404, 405 of een netwerkfout is.

### 7.5 Fouten in woorden

`errorText` toont de zin die de live-backend maakte. `sentenceFor(code)` in `app/backend/errors.ts` zoekt hem in `serverErrorCopy`
(`app/copy/server.ts`). Is er geen, dan volgt `userMessage` uit het antwoord, en anders "The local server refused this request (error N)."
Voor dit onderwerp hebben `read_only`, `write_denied`, `invalid_env_key`, `env_not_found`, `invalid_payload` en
`workspace_run_mode_unsupported` een zin. `reserved_env_key`, `invalid_env_store`, `workspace_run_mode_busy`,
`workspace_run_mode_activity_unknown` en `workspace_export_requires_decision` niet (`BG-11`). De tekst in `message` van de server komt
nooit in beeld.

### 7.6 Gebeurtenissen

Er is geen gebeurtenis van de server die een instelling ververst. In de browser gebruikt het onderwerp `hashchange` (router) en de
`matchMedia`-gebeurtenis voor het systeemthema. Er is geen luisteraar op `storage`, dus vensters volgen elkaar niet (`RG-18`).

## 8. Achtergrondwerk en tijden

Dit onderwerp heeft geen eigen achtergrondtaken; de pagina's lezen wel mee met vragen van andere onderwerpen die zichzelf herhalen. De tijden en
grenzen:

| Wat | Waarde | Waar |
|---|---|---|
| Instructies bewaren na de laatste toets | 800 ms | `AUTOSAVE_MS`, `settings/instructions.tsx` |
| Fout blijft bij een wissel van pagina als hij jonger is dan | 2 s | `FAILURE_CARRIES_MS`, `app/features/shell/app-shell.tsx` |
| Melding | 3,5 s; met "Undo" 6 s; hoogstens 3 tegelijk | `app/components/ui/toast.tsx` |
| Versies vers | 5 min | `staleTime` in `TechnicalGroup`, `settings/app-settings.tsx`, en in `TechnischGroup`, `settings/group-technisch.tsx` |
| Versies in het gebruikersmenu | verouderen daar nooit; dezelfde sleutel `["versions"]` | `app/features/shell/user-menu.tsx` |
| Verbruik vers | 60 s | `useUsage`, `app/backend/queries.ts` |
| Status vers | 30 s | `useStatus`, `app/backend/queries.ts` |
| Projecten vers | 15 s | `useProjects`, `app/backend/queries.ts` |
| Breinen (My agent, teamkennis) | vers 5 s, elke 10 s opnieuw gelezen | `useBrainList`, `app/backend/queries.ts` |
| Voor jou, bij "For you and Tasks" | vers 5 s, elke 15 s opnieuw gelezen | `useToday`, `app/backend/queries.ts` |
| Instellingen van de agent en het dromen vers | 30 s | `useTodaySettings`, `useDreaming`, `app/backend/queries.ts` |
| Harnas en "Other projects" vers | 10 s | `useHarness`, `useReads`, `app/backend/queries.ts` |
| Mislukte vraag opnieuw | 1 keer; een wijziging nooit | `QueryClient` in `app/main.tsx` |
| Bij terugkeer naar het venster | wat niet vers is, wordt gelezen | `refetchOnWindowFocus`, `app/main.tsx` |
| Wachttijd per aanvraag | 30 s | `app/backend/live/http.ts` |
| Wachttijd `/health`, `/api/info` | 5 s elk | `app/backend/live/index.ts`, `app/backend/live/engine.ts` |
| Wachttijd export | 60 s | `exportUrl`, `app/backend/live/index.ts` |
| Wachttijd "Check again" bij de modellen | 60 s | `refreshModels`, `app/backend/live/index.ts` |
| Wachttijd "Run now" en "Test connections" | 60 s en 90 s | `runRound` en `checkConnectors`, `app/backend/live/today.ts` |
| Vragen wat de server kan, bij de start | 5 s per vraag | `probe`, `app/backend/live/http.ts`; `createLiveBackend`, `app/backend/live/index.ts` |
| Engine nog niet klaar (503 `starting` of `engine_v2_preview_not_running`) | de aanvraag wacht op `engineReady()` en gaat daarna hoogstens twee keer opnieuw | `request`, `app/backend/live/http.ts` |
| Wachten op de engine | elke 1,5 s de stand vragen (10 s per aanvraag); mislukt na 20 s met een `lastError`, anders na 120 s | `waitForEngine`, `app/backend/live/index.ts` |
| Hetzelfde voor een verbinding zonder `whenStarting`; de echte app heeft die altijd | tot 45 s, met pauzes van 500 ms tot 2 s | `STARTING_PATIENCE_MS`, `app/backend/live/http.ts` |
| Regels in het log | 50 gevraagd; server standaard 50, hoogstens 200 | `config.audit`; de route in `server/server.ts` |
| Regels in het log van de demo | 100 | `app/backend/demo/index.ts` |
| Verbruik: amber, rood | 80%, 100% van het budget | `UsageSection`, `settings/group-toegang.tsx` |
| Adressen die "terug" onthoudt | 100 | `MAX_STACK`, `app/lib/router.ts` |
| Demo bewaart | 400 ms na een wijziging en bij het sluiten | `app/backend/demo/index.ts` |
| Vertraging van de demo | lezen 30 tot 60 ms, schrijven 240 tot 480 ms | `app/backend/demo/index.ts` |

## 9. De app

### 9.1 Pagina's en groepen

| Onderdeel | Component | Inhoud, van boven naar beneden |
|---|---|---|
| App | `AppSettingsPage`, `settings/app-settings.tsx` | titel, pillen, groep; `data-testid="app-settings"` |
| App › Access | `AccessGroup` | key van de gebruiker met `KeyForm` en `KeyModelsRow`, of rijen per project; slot als de keychain niet blijvend is |
| App › Appearance | `AppearanceGroup` | keuzelijst voor het thema; taal op slot |
| App › For you and Tasks | `AgentAppSection`, `DreamingSection`, `RoutinesLinkSection` | de eerste uit `app/features/today/agent-settings.tsx`, de tweede uit `app/features/brain/dreaming-settings.tsx` |
| App › My agent | `BrainsAppSection`, `app/features/brain/brains-section.tsx` | rij naar My agent, knop voor de map, `Author` |
| App › For all projects | `MethodsSection` met `scope="global"` | skills voor elk project; heeft een open project nodig als anker |
| App › Technical | `TechnicalGroup`, `EnvSection` | versies, variabelen, in de demo "Restart demo" |
| Project | `ProjectSettingsPage`, `settings/project-settings.tsx` | pillen, melding bij alleen-lezen, `Overview`, groep; `data-testid="project-settings"` |
| Project › Project | `ProjectGroup`, `settings/group-project.tsx` | naam, `LookPicker`, beschrijving, `ClientRow`, `VisibilityRow`, map, `Disclosure` "More" |
| Project › Agent | `AgentGroup`, `settings/group-agent.tsx` | instructies, model, skills (niet bij My agent) |
| Project › Access | `ToegangGroup`, `settings/group-toegang.tsx` | `KeySection`, `UsageSection`, `RunModeSection`, `FoldersSection`, connecties, `PersonalConnectionsInProject`, `ReadsSection` |
| Project › Team knowledge | uit `app/features/brain/` | zie [teamkennis](../teamkennis/plan.md) |
| Project › Technical | `TechnischGroup`, `settings/group-technisch.tsx` | pad, versies, plug-ins op slot, log in een `Disclosure` |

### 9.2 Toestanden per onderdeel

| Onderdeel | Leeg | Laden | Fout | Op slot |
|---|---|---|---|---|
| Project zelf | "This project no longer exists" | grijze vorm (`ProjectLoading`) | – | melding bij alleen-lezen |
| Rij in het overzicht | "None", "No client", "No Bonzai Key" | "…" | blijft "…"; "Skills" kan "None" tonen (`BG-05`) | alleen de uitvoermodus |
| Variabelen | "No variables yet" | grijze balk | als leeg | – |
| Versies in de app | – | "—" | "—" | "Updates" |
| Versies in een project | – | grijze balk | "—" | "Plugins" |
| Verbruik | alleen het bedrag, zonder budget | grijze balk | blijft een grijze balk | zonder `usage` |
| Uitvoermodus | – | grijze balk | slot | niet ondersteund |
| Mappen | "Project folder only" | lijst met "Add folder" | lijst met "Add folder" (`RG-09`) | uitvoermodus niet ondersteund |
| Log | "No configuration changes yet" | geen aantal; een grijze vorm in de uitklapper | als leeg | – |
| "My agent" in de app | – | geen rij | geen rij | zonder `brains`: "These features require a newer version of the app." |
| "Other projects" | zie [teamkennis](../teamkennis/plan.md) | – | wijziging wordt teruggelezen | zonder `brains`, in de praktijk niet te bereiken |

**Het standaardmodel** (`defaultModelText`, `settings/models.tsx`, ook gebruikt door het overzicht): eerst de naam van `startModel(…)`, anders die
van `project.defaultModel`. `modelName` maakt zo nodig een naam uit de id. Pas als dat niets geeft, kijkt de functie of er een key is. Daardoor
blijft een bewaarde keuze zonder key in beeld (`FR-061`).

**Alleen-lezen** (`status.readOnly`): elk onderdeel leest dit zelf; er is geen poort voor de hele pagina. Dat doen `ProjectGroup` (naam, uiterlijk,
weghalen), `ClientRow`, `VisibilityPills`, `ModelsSection`, `ReadsSection`, `PersonalConnectionsInProject` en `brain-tab.tsx` met de geschiedenis.
Niet: "Description" en archiveren in `ProjectGroup`, `instructions.tsx`, `KeySection`, `KeyModelsRow`, `RunModeSection`, `FoldersSection`,
`connections.tsx`, `werkwijzen.tsx`, `agent-settings.tsx`, `dreaming-settings.tsx` en alles in `app-settings.tsx` (`BG-06`).

### 9.3 Bouwstenen

| Naam | Bestand | Wat hij doet |
|---|---|---|
| `Tabs` | `app/components/ui/tabs.tsx` | Pillen als links. Met links staat `activateOnFocus` uit, zodat pijltjes niet navigeren. Schuift de actieve pil in beeld |
| `Section`, `Row`, `Locked`, `Skeleton`, `InlineError` | `app/components/ui/misc.tsx` | Rijen, slot met reden, laadvorm, fout bij een veld |
| `Disclosure` | `app/components/ui/disclosure.tsx` | Uitklapper; onthoudt niets |
| `SegmentedControl` | `app/components/ui/segmented.tsx` | De drie uitvoermodi |
| `Progress` | `app/components/ui/progress.tsx` | De balk; bij `value: null` een pulserend stuk van een derde van de breedte |
| `Select` | `app/components/ui/select.tsx` | De keuzelijst voor het thema |
| `Switch` | `app/components/ui/switch.tsx` | De schakelaars in "For you and Tasks" en bij connecties |
| `Popover`, `ChoicePills`, `StatusChip` | `app/components/ui/popover.tsx`, `choice-pills.tsx`, `chip.tsx` | Kleur en icoon van een project; de zichtbaarheid; "No Bonzai Key" |
| `SecretInput` | `app/components/ui/field.tsx` | Ongecontroleerd veld. `take()` geeft de waarde en wist het veld, zodat een geheim nooit in de staat van React staat |
| `KeyForm`, `InlineTextRow`, `OverviewRow`, `attempt`, `slugify`, `humanize`, `folderName` | `settings/shared.tsx` | Gedeeld binnen de instellingen |
| `reportFailure`, `clearFailure`, `FailureNotice` | `app/components/ui/failure.tsx` | De ene fout bovenaan de werkplek |
| `PromptDialog`, `ConfirmDialog` | `app/components/prompt-dialog.tsx`, `app/components/ui/overlay.tsx` | Een pad typen; bevestigen |
| `OpenFolderButton` | `app/components/open-folder-button.tsx` | Alleen met `revealPath`; de naam komt uit `fileManager` in `app/lib/platform.ts` |

### 9.4 Vragen aan de backend (React Query)

| Sleutel | Wat | Ongeldig na |
|---|---|---|
| `["status"]` | key, alleen-lezen, adres van de gateway | een key koppelen of ontkoppelen (het antwoord wordt meteen gezet) |
| `["projects"]` | naam, map, kenmerken | wijzigen van een project |
| `["env"]` | namen van variabelen | bewaren en verwijderen |
| `["versions"]` | versies | alleen de tijd |
| `["usage", id]` | verbruik; alleen met `usage` | alleen de tijd |
| `["config", id, "run-mode"]` | uitvoermodus | een keuze |
| `["config", id, "folders"]` | mappen | toevoegen en weghalen |
| `["config", id, "audit"]` | log | nooit door een wijziging (`RG-17`) |
| `["config", id, "instructions"]`, `"connections"`, `"personal-connections"` | rijen in het overzicht | de groep zelf |
| `["config", id, "skills", scope]`, `["config", id, "commands", scope]` | de rij "Skills" en de lijsten met skills (`useMethods`) | bewaren en verwijderen van een skill |
| `["brain-harness"]` | de lijst in "For all projects"; het overzicht stelt de vraag ook (`useMethods`), maar gebruikt het antwoord niet | bewaren en verwijderen van een skill |
| `["today", "settings"]`, `["today"]` | de agent op Voor jou | een wijziging in die groep |
| `["brain-dreaming"]` | het dromen | de schakelaar |
| `["brains"]` | of een project My agent is; teamkennis | elke 10 s |
| `["brain-author"]`, `["brain-reads", id]` | naam en e-mailadres; andere projecten | bewaren |

`knowledgeKey` zet `"personal-only"` achter de sleutels van skills, commando's, harnas, naam en andere projecten als de vlag die erbij hoort uit staat.

### 9.5 Wat op het apparaat staat

Van dit onderwerp zelf alleen het thema. Uiterlijk, beschrijving en klant staan ook op het apparaat, maar horen bij
[projecten](../projecten/spec.md) (§5). `readLocal` en `writeLocal` in `app/lib/storage.ts` gooien nooit een fout; lukt bewaren niet, dan geldt het thema tot
het venster sluit.

### 9.6 Ingangen

| Vanaf | Bestand | Naar |
|---|---|---|
| Zijbalk | `app/features/shell/sidebar.tsx` | app |
| Gebruikersmenu, "About Bonzai" | `app/features/shell/user-menu.tsx` | "Technical" van de app |
| Sneltoets ⌘ of Ctrl met komma | `app/lib/shortcuts.ts`, `app/features/shell/app-shell.tsx` | app |
| Palet | `app/features/shell/command-palette.tsx` | elke groep; ook `brein` bij My agent, dat dan "Project" toont (`RG-02`) |
| Tabbalk (`GatewayPill`) | `app/features/shell/tab-bar.tsx` | "Access": van de app bij één key per gebruiker of zonder open project, anders van het project |
| Tabblad "Settings" van een project | `app/features/project/project-page.tsx` | "Project" |
| Menu van een project op "Projects" | `app/features/projects/projects-page.tsx` | "Project" |
| Ontbrekende key bij een sessie | `KeyLink` in `app/features/chat/blocked.tsx` | "Access" van de app bij één key per gebruiker, anders van het project |
| Fout over key of budget | `app/features/chat/message-view.tsx`, `app/features/home/attention-cards.tsx` | "Access" van het project, ook bij één key per gebruiker (`BG-21`) |
| Model niet beschikbaar, op Voor jou | `app/features/home/attention-cards.tsx` | "Agent" van het project |
| Routine zonder key of model | `app/features/routines/routines-page.tsx`, `app/features/home/attention-cards.tsx` | "Access" van het project |
| Chip van een app onder het invoerveld, als de connectie niet verbonden is | `app/features/chat/app-chips.tsx` | "Access" van het project |
| Teamkennis nodig | `composer.tsx`, `project-home.tsx` en `chat-actions.tsx` in `app/features/chat/`; `app/features/project/members-tab.tsx`; `team-tick-state.tsx` en `share-todo-dialog.tsx` in `app/features/tasks/` | groep `brein` van het project |
| Ontbrekende naam bij delen | `fillInAuthor` in `app/features/tasks/team-errors.ts` | "My agent" van de app |
| Uitgezette agent op "Tasks"; de pagina van My agent | `app/features/tasks/tasks-page.tsx`, `app/features/brain/personal-page.tsx` | "For you and Tasks" |

### 9.7 Wat de demo nabootst

| Parameter | Gevolg voor de instellingen |
|---|---|
| `?demo=leeg` | geen projecten en dus geen instellingen van een project; de twee voorbeeldvariabelen staan er wel |
| `?sleutel=gebruiker` | één key per gebruiker |
| `?engine=v2` | uitvoermodus en mappen op slot, zoals in de echte app |
| `?teamKnowledge=0`, `?remotePersonalStorage=0`, `?personalConnections=0` | de onderdelen achter die vlaggen weg |

Beide demo's hebben twee voorbeeldvariabelen. De volle demo heeft vier projecten met verbruik: onder 80%, zonder budget en op 100%. De demo weigert
geen gereserveerde namen, kent geen wachttijd van een engine en heeft geen echte mappen.

## 10. Schakelaars en koppelpunten

| Schakelaar | Standaard | Gevolg hier |
|---|---|---|
| `bonzaiworkTeamKnowledge` | uit | "Team knowledge" in plaats van "Your history"; "Other projects"; de rij over wie het project ziet, in "Project" en in het overzicht; naam en e-mailadres |
| `bonzaiworkPersonalRemote` | uit; `desktop-main/main.ts` dwingt hem uit | naam en e-mailadres |
| `bonzaiworkPersonalConnections` | uit | "From My agent"; telling in het overzicht |
| `BONZAIWORK_TODAY=0`, `BONZAIWORK_DREAMING=0` | niet gezet | de schakelaar in "For you and Tasks" op slot |
| `BONZAIWORK_KEY_MODE` | uit de build | key in de app of per project |
| `OPENWORK_DISABLE_UPDATER=1` | altijd gezet door `desktop-main/main.ts` | de updater van OpenWork doet niets |
| `OPENWORK_ENV_STORE`, `OPENWORK_DATA_DIR` | niet gezet | een andere plek voor `env.json` en het log |

Hoe de vlaggen aankomen, staat in [releaseschakelaars](../releaseschakelaars/spec.md). `desktop-main/main.ts` zet zijn waarden vóór hij de
desktop-app van upstream laadt, dus een variabele uit `env.json` overschrijft ze niet. Voor een schakelaar die dan niet gezet is, geldt
dat niet (`BG-04`). Het geldt ook niet voor `BONZAIWORK_STATE_DIR`: die zet `main.ts` pas bij `ready`, na de kopie in
`inheritedProcessEnv` (§6.2), dus een bewaarde variabele met die naam overschrijft hem, tenzij hij al in de omgeving stond (afgeleid;
[releaseschakelaars](../releaseschakelaars/plan.md) §6.1).

**Een groep toevoegen** raakt deze plekken: `SETTINGS_GROUPS` of `APP_SETTINGS_GROUPS` in de router; de naam op de pagina
(`copy.settings.groups` voor een project, dat ook het overzicht gebruikt; `copy.settings.appGroups` voor de app) én in het palet
(`copy.project.settingsGroups`, `copy.shell.appSettingsGroups`); `GroupContent` van de pagina; de zoekwoorden in
`copy.palette.settingsKeywords`; en de test van de router. **Een rij in het overzicht** hoort in `settings/overview.tsx`, met een vraag die uit staat als de groep open is.

## 11. Ontwerpkeuzes en wat niet gekozen is

| Keuze | Waarom | Niet gekozen, en waarom | Bron |
|---|---|---|---|
| Groepen als strook pillen met een eigen adres | De eerste versie had drie lagen navigatie | Een tweede rail naast de zijbalk: nog een laag. Een rij "Routines openen" in een project: gaat ergens anders heen | `ui-ux-overhaul.md` §1, §6 |
| Eerst een overzicht met de stand | De meeste bezoeken willen alleen kijken | De stand alleen in de groep: dan moet je hem openen | `ui-ux-overhaul.md` §6; opmerking in `overview.tsx` |
| Het overzicht dicht buiten "Project" | Daar zijn de knoppen de reden van het bezoek | Overal open: twee brandpunten (DESIGN P7) | code; `DESIGN.md` S3 |
| Oude adressen als alias | Bestaande links breken niet | Weghalen | `ui-ux-overhaul.md` §14, S1 |
| Hash-routes | Dezelfde build draait op een webserver en vanaf een bestand | Gewone paden: breken bij herladen | opmerking in `router.ts` |
| Pijltjes verplaatsen alleen de focus | De pillen zijn links; focus mag niet navigeren | Openen bij focus, zoals gewone tabbladen | code |
| Teamkennis als vijfde groep van een project | Reden niet vastgelegd | Een eigen tabblad voor het brein | `ui-v2.md` |
| Zonder route een zichtbaar slot | Mensen moeten kunnen vertrouwen op wat ze zien | Voorbeeldgegevens tonen; de rij verbergen | besluit [`live-doet-niet-alsof`](../../kennisbank/knowledge/besluiten/platform/live-doet-niet-alsof.md) |
| Uitvoermodus als één rij met het gevolg van de keuze | Afgeleid: drie uitleggen tegelijk leidt af | Een kaart per keuze (afgeleid) | assessment I-7, genoemd in de code |
| Uitvoermodus alleen in de instellingen | Hij geldt per project | In het menu van een sessie | `ui-v3.md`, stap 4 |
| Mappen op slot als de modus het is | Een engine die de modus niet overneemt, neemt ook de lijst niet over | Een lijst tonen die niets doet | opmerking in `group-toegang.tsx` |
| Naam en e-mailadres zelf invullen, zonder voorstel | Het team ziet deze naam | Overnemen uit git op de computer; een voorstel tonen; de naam van het account | besluit [`naam-en-email-op-de-kaart`](../../kennisbank/knowledge/besluiten/breinen/naam-en-email-op-de-kaart.md) (P27, C6) |
| Een fout bovenaan de werkplek, geen toast | Een fout mag niet vanzelf verdwijnen (afgeleid) | Een foutmelding als toast | besluit [`fouten-op-hun-plek`](../../kennisbank/knowledge/besluiten/functies/fouten-op-hun-plek.md) |
| Geen instelling voor de map van My agent | De keuze telt alleen bij de eerste start, maar de app meldde dat hij gewijzigd was | Een standaardmap als instelling | fase 7, `A20` |
| My agent zonder onderdelen van een project | Hij hoort bij één persoon | Dezelfde groepen als elk project | fase 7, `A19` |
| My agent houdt twee pagina's | Kleine wijziging | Eén pagina met tabbladen: groot werk | fase 7, `C5` |
| Variabelen in `env.json`, zonder keychain | Overgenomen van OpenWork; reden niet vastgelegd | – | code |
| Geheim uit het veld halen vóór de controle | Afgeleid: een geheim blijft nooit langer staan dan nodig | De waarde bewaren bij een fout; dat zou `BG-10` oplossen | code |
| Een variabele wissen zonder vraag of "Undo" | Reden niet vastgelegd | – | `OV-07` |
| "Run everything" zonder extra vraag | Reden niet vastgelegd | – | `BG-09` |

## 12. Verschillen tussen documentatie en code

| | Document | Code |
|---|---|---|
| V1 | `frontend-contract.md` §5.5: uitvoermodus en mappen zijn klaar | Met OpenCode v2 staan ze op slot |
| V2 | `frontend-contract.md` §5.7: versies uit `/runtime/versions` | `/health`, `/api/info` en `__APP_VERSION__` |
| V3 | `frontend-contract.md` §5.7: thema en standaardmap nog te bouwen | Het thema werkt; de standaardmap is vervallen |
| V4 | `frontend-contract.md` §5.7: variabelen zijn er voor tokens van connecties | Engine v2 en zijn lokale connecties krijgen ze niet (`BG-03`) |
| V5 | `apps/bonzaiwork/README.md`, P2: een instelbare standaardmap | Die is er niet; `app/backend/live/default-folder.ts` zegt het ook |
| V6 | `apps/bonzaiwork/README.md`: serverfouten worden Nederlands | Ze zijn Engels |
| V7 | `ui-ux-overhaul.md` §6 en een opmerking in `copy.ts`: vier groepen in een project | Vijf in een project, zes in de app |
| V8 | `ui-ux-overhaul.md` §6: "Technisch" is ingeklapt | Alleen het log |
| V9 | Opmerking bij `attempt`: een fout wordt een toast | De fout staat bovenaan de werkplek |
| V10 | `live-doet-niet-alsof` en `ontbrekende-server-routes.md`: de demo heeft opnames, leden en delen | Die drie staan ook in de demo uit (`A69`) |
| V11 | Opmerking bij `DreamingSection`: de schakelaar staat in "Instellingen → Agent" | De groep heet "For you and Tasks" |
| V12 | `ui-ux-overhaul.md` §3: het oude adres `key` gaat naar `agent` | `settingsGroupOf` geeft `toegang` (`K14`) |

## 13. Tests en metingen

De tests van de app en de server zijn voor deze specificatie **niet opnieuw gedraaid**, en de app is niet gestart. Alleen
`packages/paths/env.test.mjs` is gedraaid (7 geslaagd). `runtime-env.test.mjs` startte niet, omdat pakketten ontbreken op de computer waar
dit geschreven is.

| Test | Wat hij bewijst |
|---|---|
| `app/lib/router.test.ts` | adressen, oude adressen, onbekende groep, heen en terug |
| `app/lib/router-history.test.ts` | de lijst van bezochte adressen voor terug en vooruit |
| `settings/personal-parts.test.tsx` | geen onderdelen van een project bij My agent; geen rij voor zijn map (zoekt nog naar Nederlandse woorden, `SC-03`) |
| `settings/group-project.test.tsx` | weghalen, archiveren en delen: niet bij My agent, wel bij een project; de bevestiging |
| `settings/connections.test.tsx`, `settings/personal-connections.test.tsx` | connecties; "From My agent" alleen met de vlag, en op een alleen-lezen computer niet te wijzigen |
| `app/features/brain/brains-section.test.tsx` | een lege naam zegt wat er nodig is; het pad van My agent is niet in beeld |
| `app/features/brain/model.test.ts` | `authorProblems`: welke naam en welk adres geldig zijn |
| `packages/bonzaiwork-policy/test/policy.test.ts` | `isAuthorEmail`: goede en foute adressen |
| `packages/bonzaiwork-brains/test/server-hooks.test.ts` | de server weigert een fout adres en wijzigt dan niets |
| `app/components/ui/failure.test.tsx` | de fout blijft staan, en wanneer hij weggaat |
| `app/lib/shortcuts.test.ts` | de sneltoetsen |
| `app/copy.test.ts` | geen "LiteLLM", "workspace" of "MCP" in de teksten van `copy.ts` |
| `app/features/onboarding/gate.test.ts`, `onboarding.test.tsx` | wanneer de eerste start voorgaat |
| `app/features/tasks/tasks-page.test.tsx` | de link naar `#/instellingen/agent` |
| `apps/server/test/windows-env-names.test.ts` | namen in `EnvService` op Windows en macOS; welke variabelen engine v2 erft |
| `apps/desktop/test/runtime-env.test.mjs` | een bewaarde waarde vervangt geen geërfde; verwijderen; gereserveerde namen |
| `packages/paths/env.test.mjs` | samenvoegen van namen op Windows; paden uit een Windows-omgeving |

Draaien:

```bash
pnpm --filter @bonzaiwork/app test
pnpm --filter @bonzaiwork/app exec vitest run src/lib/router.test.ts
node --test apps/desktop/test/runtime-env.test.mjs
node --test packages/paths/env.test.mjs
(cd apps/server && node --conditions=development --import tsx --test test/windows-env-names.test.ts)
```

De laatste regel is afgeleid van de andere testopdrachten in `apps/server/package.json` en niet geprobeerd.

**Niet getest:** het thema en het script in `index.html`; de taalrij; het scherm van de variabelen; de versies; het overzicht; de uitvoermodus en
de mappen, ook niet op de server (geen test gevonden die de routes noemt); het verbruik; het log; `InlineTextRow`; de naam "Your history";
de melding en de overige rijen op een alleen-lezen computer (alleen de persoonlijke connecties zijn zo getoetst); de pillen met het toetsenbord.

**Metingen:** er zijn geen metingen gevonden. Windows is **[NIET GEMETEN]**.

## 14. Code-kaart en herleidbaarheid

### 14.1 Waar wat staat

| Bestand | Inhoud |
|---|---|
| `settings/app-settings.tsx` | De pagina van de app en de groepen "Access", "Appearance" en "Technical" |
| `settings/project-settings.tsx` | De pagina van een project |
| `settings/overview.tsx` | Het overzicht |
| `settings/shared.tsx` | Gedeelde rijen en hulpfuncties |
| `settings/group-project.tsx`, `group-agent.tsx`, `group-toegang.tsx`, `group-technisch.tsx` | De groepen van een project |
| `settings/instructions.tsx`, `models.tsx`, `werkwijzen.tsx` | Instructies, model en skills; zie [werkwijzen-en-skills](../werkwijzen-en-skills/plan.md) en [modellen](../modellen/spec.md) |
| `settings/connections.tsx`, `personal-connections.tsx` | Connecties; zie [connecties](../connecties/spec.md) en [personal-connections](../personal-connections/plan.md) |
| `settings/*.test.tsx` | Vier testbestanden: `connections`, `group-project`, `personal-connections`, `personal-parts` |
| `app/features/project/settings-rows.tsx` | `VisibilityPills`, `VisibilityRow`, `ClientRow` |
| `app/features/brain/brains-section.tsx`, `brains-section.test.tsx`, `dreaming-settings.tsx`, `model.ts`, `model.test.ts` | "My agent", het dromen, `authorProblems` |
| `app/features/brain/brain-tab.tsx`, `brain-picker.tsx` | Inhoud van de groep `brein`; de kiezer bij "Other projects" |
| `app/features/project/project-page.tsx`, `frame.tsx` | Laadt `ProjectSettingsPage`; laadvorm en "bestaat niet meer"; kolom en `visibilityLabel` |
| `app/features/chat/model-picker.tsx` | De modelkiezer bij "Default model" |
| `app/features/today/agent-settings.tsx` | De agent op Voor jou |
| `app/app.tsx`, `app/main.tsx`, `apps/bonzaiwork/index.html` | Route naar pagina, eerste start, thema vóór het eerste beeld |
| `app/features/onboarding/gate.ts`, `gate.test.ts`, `onboarding.test.tsx` | Of de eerste start voorgaat |
| `app/lib/router.ts`, `router.test.ts`, `router-history.test.ts` | Adressen; terug en vooruit |
| `app/lib/theme.ts`, `storage.ts`, `shortcuts.ts`, `shortcuts.test.ts`, `format.ts`, `platform.ts`, `errors.ts` | Thema, opslag, sneltoetsen, bedragen en datums, naam van de bestandsbeheerder, foutzin |
| `app/components/ui/tabs.tsx`, `disclosure.tsx`, `segmented.tsx`, `progress.tsx`, `misc.tsx`, `field.tsx`, `toast.tsx`, `overlay.tsx`, `failure.tsx`, `failure.test.tsx`, `select.tsx`, `switch.tsx`, `chip.tsx`, `popover.tsx`, `choice-pills.tsx`, `button.tsx`, `menu.tsx` | Bouwstenen |
| `app/components/open-folder-button.tsx`, `prompt-dialog.tsx` | Map openen; een pad typen |
| `app/features/shell/app-shell.tsx`, `command-palette.tsx`, `sidebar.tsx`, `user-menu.tsx`, `tab-bar.tsx` | Ingangen en de plek van een fout; de overige ingangen staan in §9.6 |
| `app/copy.ts`, `app/copy/global.ts`, `project.ts`, `server.ts`, `team.ts`, `app/copy.test.ts` | Teksten |
| `app/backend/types.ts`, `queries.ts`, `errors.ts`, `select.ts` | Contract, vragen, foutzinnen, keuze tussen live en demo |
| `app/backend/live/index.ts`, `http.ts`, `engine.ts`, `desktop.ts`, `meta.ts`, `default-folder.ts` | De echte app |
| `app/backend/demo/index.ts`, `seed.ts` | De demo |
| `policy/index.ts`, `packages/bonzaiwork-policy/test/policy.test.ts` | `isAuthorEmail`, `SERVER_ENVIRONMENT_DEFAULTS` |
| `packages/bonzaiwork-brains/test/server-hooks.test.ts` | Onder meer de weigering van een fout e-mailadres |
| `desktop-main/main.ts` | Zet de waarden van de build in de omgeving |
| `server/env-file.ts`, `server/routes/core.ts` | Variabelen en hun routes, `/health` |
| `server/workspace-run-mode.ts`, `server/server.ts` | Uitvoermodus; routes voor modus, mappen, log en export |
| `server/audit.ts` | Het log |
| `server/managed-opencode-v2.ts`, `server/engine-v2-preview.ts` | Welke variabelen de engine erft; hoe een lokale connectie wordt doorgegeven |
| `electron/runtime.mjs` | Variabelen meegeven bij het starten |
| `paths/index.mjs`, `paths/env.test.mjs` | Paden en namen van variabelen |
| `apps/server/test/windows-env-names.test.ts`, `apps/desktop/test/runtime-env.test.mjs` | Tests buiten de app |

Er zijn geen eigen scripts of sjablonen voor dit onderwerp.

### 14.2 Van eis naar code en test

| Eis | Code | Test |
|---|---|---|
| FR-001 tot en met FR-005 | `app/lib/router.ts`; `app/app.tsx` | `router.test.ts` |
| FR-006, FR-007 | `sidebar.tsx`, `user-menu.tsx`, `tab-bar.tsx`, `app-shell.tsx`, `shortcuts.ts` | `shortcuts.test.ts` voor de toetsen |
| FR-008, FR-009 | `command-palette.tsx` (`LIMITS`); `copy.palette.settingsKeywords` | geen voor de groepen |
| FR-010 | de ingangen in §9.6 | `tasks-page.test.tsx` voor "Tasks" |
| FR-011 | `app/app.tsx` (`needsOnboarding`, `bounced`); `gate.ts`; `onboarding.tsx` (`begin`) | `gate.test.ts`, `onboarding.test.tsx` |
| FR-012 tot en met FR-014 | `AppSettingsPage`; `tabs.tsx` | geen |
| FR-015, FR-016 | `AccessGroup`; `KeyModelsRow` | geen |
| FR-017, FR-018 | `RoutinesLinkSection`; `agent-settings.tsx`; `dreaming-settings.tsx` | geen voor de plek in de instellingen |
| FR-019 | `BrainsAppSection` | `brains-section.test.tsx` |
| FR-020 | `GroupContent` in `app-settings.tsx`; `MethodsSection` | geen voor het slot |
| FR-021 tot en met FR-026 | `Author` in `brains-section.tsx`; `authorProblems`; `isAuthorEmail`; `desktop-main/main.ts` voor de vlag | `brains-section.test.tsx` voor FR-023; `model.test.ts`, `policy.test.ts` en `server-hooks.test.ts` (brains) voor FR-024; overige geen gevonden |
| FR-027 tot en met FR-032 | `AppearanceGroup`; `theme.ts`; `index.html`; `command-palette.tsx` | geen |
| FR-033 | `AppearanceGroup` | geen |
| FR-034 | `BrainsAppSection` | `personal-parts.test.tsx` (zwak, `SC-03`) |
| FR-035 tot en met FR-038 | `EnvSection`; `SecretInput` | geen |
| FR-039 | `isReservedEnvKey` en `isValidEnvKey` in `server/env-file.ts` | `windows-env-names.test.ts` |
| FR-040 tot en met FR-042 | `EnvSection`; `EnvService` | `windows-env-names.test.ts` voor vervangen en verwijderen in het bestand |
| FR-043 | `loadUserEnvFile` in `electron/runtime.mjs`; `inheritedEngineEnv` in `server/managed-opencode-v2.ts` | `runtime-env.test.mjs`, `windows-env-names.test.ts` |
| FR-044 | `reconcileInjectedUserEnv` | `runtime-env.test.mjs` |
| FR-045 | `server/routes/core.ts` (host-token); `app/backend/live/http.ts` | geen |
| FR-046 tot en met FR-049 | `TechnicalGroup`; `settings.versions` | geen |
| FR-050 | `TechnicalGroup`; `reset` in de demo | geen |
| FR-051 tot en met FR-056 | `ProjectSettingsPage`; `project-page.tsx` | geen voor de pagina zelf; `personal-parts.test.tsx` toetst alleen de onderdelen van de groepen bij My agent |
| FR-057 tot en met FR-065 | `overview.tsx`; `OverviewRow` | geen |
| FR-066 | `ProjectGroup`; `settings-rows.tsx` | `group-project.test.tsx`; `personal-parts.test.tsx` voor de klant bij My agent |
| FR-067 | `group-agent.tsx` | `personal-parts.test.tsx` |
| FR-068 | `AUTOSAVE_MS` in `instructions.tsx` | geen voor de tijd |
| FR-069 tot en met FR-071 | `ToegangGroup`; `KeySection`; `KeyModelsRow` | `personal-parts.test.tsx`, `personal-connections.test.tsx` |
| FR-072 tot en met FR-077 | `UsageSection`; `usageText`; `formatMoney` | geen |
| FR-078 tot en met FR-084 | `RunModeSection`; `server/workspace-run-mode.ts`; `runModeState` en de route in `server/server.ts` | geen |
| FR-085 tot en met FR-090 | `FoldersSection`; `desktop.pickFolder`; `normalizeAuthorizedFolderPath`; `parseAuthorizedFoldersPayload`; `mergeAuthorizedFoldersIntoExternalDirectory` | geen |
| FR-091 | `ToegangGroup` | `personal-parts.test.tsx` |
| FR-092 tot en met FR-098 | `TechnischGroup`; `formatDateTime`; `config.audit`; `server/audit.ts` | geen |
| FR-099, FR-100 | `Row` en `Locked` in `misc.tsx` | geen |
| FR-101, FR-102 | `attempt`; `toast.tsx`; `failure.tsx`; `app-shell.tsx` | `failure.test.tsx` |
| FR-103 tot en met FR-106 | `InlineTextRow` | geen |
| FR-107 | `open-folder-button.tsx`; `fileManager` | geen |

## 15. Herbouwen: volgorde, afhankelijkheden en valkuilen

### 15.1 Wat er eerst moet zijn

- [frontend-contract-en-demo](../frontend-contract-en-demo/spec.md): de backend-interface, `capabilities` en de demo.
- [ontwerpsysteem-en-teksten](../ontwerpsysteem-en-teksten/spec.md) en [app-shell](../app-shell/spec.md): bouwstenen, router, plek van een fout.
- [engine-en-toegang](../engine-en-toegang/spec.md): de server en de tokens.
- [litellm-en-keys](../litellm-en-keys/spec.md) en [projecten](../projecten/spec.md): zonder key en project is er niets om in te stellen.
- De andere groepen vullen zich pas met [modellen](../modellen/spec.md), [connecties](../connecties/spec.md),
  [werkwijzen-en-skills](../werkwijzen-en-skills/spec.md), [teamkennis](../teamkennis/spec.md) en [agent-rondes](../agent-rondes/spec.md).

### 15.2 Volgorde

1. De adressen met hun oude vormen, met de tests.
2. `Row`, `Locked`, `Tabs`, `Disclosure`, `InlineTextRow`, `SecretInput`, `attempt` en de fout bovenaan de werkplek.
3. Het thema, met het script vóór het eerste beeld.
4. De twee lege pagina's met pillen, en de poort van de eerste start.
5. De groepen "Project" en "Access" met de key.
6. Het overzicht, nadat de groepen hun vragen hebben: het deelt hun sleutels.
7. "Technical": versies, log en variabelen. Beslis eerst waar variabelen moeten aankomen (`OV-02`).
8. Sloten voor wat er niet is. Bouw verbruik, uitvoermodus en mappen pas als er een server is die ze kan.

### 15.3 Valkuilen

- **Een map geldt voor alle projecten.** De route heeft een project in het adres, maar schrijft een globale regel.
- **De mappenlijst wissen door toe te voegen.** `FoldersSection` telt een ongelezen lijst als leeg en stuurt altijd de hele lijst (`RG-23`). Zet "Add
  folder" uit tot de lijst gelezen is, of laat de server een map toevoegen en weghalen in plaats van de lijst te vervangen.
- **De instructies vullen het log.** Elke automatische opslag schrijft een regel "Wrote AGENTS.md" (`BG-07`).
- **Variabelen lijken te werken.** Bewaren lukt, het bestand klopt, maar engine v2 geeft ze niet door. Test tot in een connectie.
- **De poort van `probe`.** Hij leest alleen een 404 of 405 als "bestaat niet". Een route die een andere fout geeft, zet een functie aan.
- **Een fout als leeg tonen.** Bij variabelen, log en skills gebeurt dat nu. Geef elke lijst een eigen foutstand.
- **Twee bewakers in één handeling.** `attempt` vangt de fout, dus `PromptDialog` denkt dat het lukte. Laat één van beide de fout afhandelen.
- **De rij van de key verdwijnt.** Bij één key per gebruiker brengt ontkoppelen de hele app terug naar het eerste scherm.
- **De naam van een groep staat op twee plekken**: bij de pagina (`copy.settings.groups`, `copy.settings.appGroups`) en bij het palet
  (`copy.project.settingsGroups`, `copy.shell.appSettingsGroups`). Voor "For all projects" lopen ze nu al uiteen (`K11`).

### 15.4 Wat de tests bewaken als aanvaller

- Een gereserveerde naam, dus met `OPENWORK_` of `OPENCODE_` en niet een van de vier uitzonderingen (§7.2), mag niet te bewaren zijn, ook niet in
  kleine letters op Windows. Geen enkele naam met die voorvoegsels mag meegaan uit het bestand, ook de uitzonderingen niet.
- Een bewaard `PATH` mag het geërfde `Path` niet vervangen.
- De engine mag geen onbekende variabele uit de omgeving van de server erven. Wie `OV-02` oplost, moet deze test laten slagen.
- Niet bewaakt: namen met `BONZAIWORK_` of `DEN_FEATURE_` (`BG-04`).

### 15.5 Niet overnemen

- De tak in `RunModeSection` die `mode.data.reason` toont: de live-backend geeft altijd `null`.
- De dubbele namen van groepen in `copy.shell.appSettingsGroups` en `copy.project.settingsGroups`.
- Het slot in `ReadsSection` voor een app zonder `brains`: het onderdeel staat er dan al niet.
- Het doorgeven van `KeyForm`, `MethodsSection` en `SkillEditor` uit `project-settings.tsx`, voor oude imports.
- `section` in de route van een project: na het openen doet hij niets meer.
- De dader "Agent" in het log: de server schrijft die niet.
- Het zoekwoord "font size" (`BG-16`), "BIJV_API_TOKEN" en "Jij" in het log (`BG-13`).
- Controles op Nederlandse woorden in `personal-parts.test.tsx` en `group-project.test.tsx`: de app is Engels, dus ze slagen altijd.

## 16. Open werk

| Wat | Waar het op wacht | Bron |
|---|---|---|
| Uitvoermodus en mappen onder OpenCode v2, of de rijen aanpassen | **[OPEN]** de eigenaar; een meting voor een oud profiel | `OV-01`, `OV-04` |
| Mappen echt per project | **[OPEN]** besluit, vóór het slot eraf gaat | `OV-03`, `BG-01` |
| Variabelen laten aankomen bij connecties, of het onderdeel anders uitleggen | **[OPEN]** besluit | `OV-02`, `BG-03` |
| `BONZAIWORK_` en `DEN_FEATURE_` verbieden | **[OPEN]** besluit; `isReservedEnvKey` is code van upstream | `OV-08`; `OV-01` van [releaseschakelaars](../releaseschakelaars/spec.md) |
| Route voor verbruik **[VOORSTEL]** | nagaan of een key zijn eigen verbruik bij LiteLLM mag lezen | `OV-09`, `frontend-contract.md` §7.3 |
| Zinnen voor weigeringen die nu een nummer tonen | niets; een regel per code in `serverErrorCopy` | `BG-11` |
| Een eigen foutstand voor variabelen, log, overzicht, mappen en verbruik | niets | `BG-05`, `RG-23` |
| De stand in het overzicht laten horen aan een schermlezer | niets | `BG-22` |
| Rijen weg uit het overzicht van My agent die hij niet heeft | niets | `BG-17` |
| Een fout over de key bij één key per gebruiker naar de app laten wijzen | niets | `BG-21` |
| Fouten in de teksten | niets | `BG-13`, `BG-14`, `BG-15` |
| Knoppen uit op een alleen-lezen computer | **[OPEN]** besluit voor de app-instellingen | `OV-11`, `BG-06` |
| Taalrij, plug-ins, log met wijzigingen van BonzaiWork, "Undo" bij variabelen | **[OPEN]** besluit | `OV-05`, `OV-06`, `OV-07`, `OV-10` |
| De technische instellingen herzien | een plek in de planning | `OV-12` |
| Tests voor alles onder "Niet getest" in §13 | niets | §13 |
