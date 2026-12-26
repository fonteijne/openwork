# Releaseschakelaars en functies op slot: plan zoals gebouwd

Hoe de vlaggen, noodremmen, mogelijkheden en sloten gebouwd zijn. Wat ze doen en waarom, staat in [spec.md](spec.md); de
nummers `FR-…`, `NFR-…`, `RG-…`, `BG-…`, `K…`, `SC-…` en `OV-…` verwijzen daarheen.

| | |
|---|---|
| **Status** | Gebouwd. De vier vlaggen staan uit. Teamkennis, eigen opslag en persoonlijke connecties kregen hun vlag op 18 december 2026 (`78cb7286`, `64d46936`), de root op 19 december 2026 (`5d500be4`) |
| **Peildatum** | 25 december 2026, code gelezen op `986ab2457` |
| **Bouwdocumenten** | [Release-instellingen van teamkennis](../teamkennis/release-switch.md), [release-instellingen van persoonlijke connecties](../personal-connections/release-switch.md), [plan van project-chat-root](../project-chat-root/plan.md), [`ontbrekende-server-routes.md`](../../ontbrekende-server-routes.md), [`brein-harnas-plan.md`](../../brein-harnas-plan.md) (noodrem van de onderdelen), [`persoonlijke-agent-plan.md`](../../persoonlijke-agent-plan.md) (noodrem van de agent) |
| **Architectuur in de kennisbank** | [`architectuur/server-hooks.md`](../../kennisbank/knowledge/architectuur/server-hooks.md), [`architectuur/ui-app.md`](../../kennisbank/knowledge/architectuur/ui-app.md), [`architectuur/persoonlijke-connecties.md`](../../kennisbank/knowledge/architectuur/persoonlijke-connecties.md), [`architectuur/release-stroom.md`](../../kennisbank/knowledge/architectuur/release-stroom.md) |

## Hoe je dit leest

- Verwijzingen naar code noemen het bestand en de naam van een functie of constante, geen regelnummer: regels schuiven.
- Afkortingen voor paden:

  | Afkorting | Pad |
  |---|---|
  | `features/` | `packages/features/src/` (het featureregister; upstream, met vier eigen rijen) |
  | `hooks/` | `packages/bonzaiwork-server-hooks/src/` |
  | `brains/` | `packages/bonzaiwork-brains/src/` |
  | `today/` | `packages/bonzaiwork-today/src/` |
  | `connections/` | `packages/bonzaiwork-connections/src/` |
  | `harness/` | `packages/bonzaiwork-harness/` |
  | `policy/` | `packages/bonzaiwork-policy/src/` |
  | `server/` | `apps/server/src/` (de OpenWork-server; upstream) |
  | `desktop-main/` | `apps/bonzaiwork/desktop-main/` |
  | `scripts/` | `apps/bonzaiwork/scripts/` |
  | `app/` | `apps/bonzaiwork/src/` |
  | `<state>` | De map van BonzaiWork op het apparaat: `BONZAIWORK_STATE_DIR`, in de desktop-app `<userData>/bonzaiwork` |

- **Vlag**: een van de vier rijen in het register. **Noodrem**: een variabele `BONZAIWORK_…=0`. **Mogelijkheid**: een veld
  van `Capabilities` in de app. **Slot**: een plek die zichtbaar is, maar niet te gebruiken, met een reden.
- Hulpmiddelen van de AI heten in de engine naar hun server: `brein_delen` van de server `breinen` is daar
  `breinen_brein_delen`.
- "C" is een gewoon clienttoken, "H" het host-token van de app zelf.
- "Afgeleid" betekent: het volgt uit de code, maar is niet vastgelegd of niet in een draaiende app bekeken.

## 1. Samenvatting

Van de vijf soorten uit [spec.md](spec.md) §1 leest de server er drie: vlaggen, noodremmen en keuzes van de gebruiker. De
bouwinstellingen (§5.4) komen daar bij, en één laag in de app vertaalt de stand naar mogelijkheden en schermen:

- **Vlaggen** staan in het featureregister van OpenWork. `resolveReleaseFeatures` leest bij de start vier variabelen
  `DEN_FEATURE_BONZAIWORK_…` en geeft vier keer ja of nee door aan de pakketten op de server.
- **Noodremmen** zijn drie losse variabelen met de waarde `0`. Elk pakket leest de zijne zelf.
- **Keuzes van de gebruiker** staan in bestanden van de server (dromen, de agent op Voor jou) en wijken voor een noodrem.
- **De app** stelt bij het laden een object `Capabilities` samen uit zeven verzoeken. Schermen lezen alleen dat object. Uit
  betekent bij een vlag: weg uit beeld. Een ontbrekende route betekent meestal: een slot met een reden.

Een vlag die uit staat, werkt op drie plekken tegelijk: de server weigert, de AI krijgt het niet, en de app toont en
verstuurt niets (`NFR-02`). Bij teamkennis maakt de server ook de bestaande sporen in de werkmappen los. Gegevens blijven.

## 2. Technische context

| Onderwerp | Hoe |
|---|---|
| Taal en runtime | TypeScript. De server en haar hooks draaien in het hoofdproces van Electron. `features/` gebruikt `zod`; `hooks/release-features.ts` importeert alleen `@openwork/features/resolve` |
| App | React met Vite, TanStack Query (`^5.96.2`), Base UI (`^1.4.1`), iconen van `lucide-react` |
| Opslag | Geen voor de vlaggen en noodremmen: die staan alleen in de omgeving van het proces. Wel bestanden voor de keuzes van de gebruiker en voor gegevens die bewaard blijven (§5) |
| Engine | OpenCode v2. Ze krijgt via de server regels (`enginePolicies`, `enginePermissions`), MCP-servers en instructies. Ze kent de vlaggen niet |
| Register | Het pakket `@openwork/features`, gedeeld met OpenWork Den. BonzaiWork gebruikt alleen de functies om een waarde te lezen en op te lossen |
| Testen | `node --test` voor `features/`, `bun test` voor de pakketten op de server, `vitest` voor de app, losse e2e-scripts met een echte server en engine, en de smoketest van de verpakte app op Linux |
| Platformen | macOS, Windows, Linux. De root doet niets op Windows |

## 3. Toets aan de harde eisen

| Eis | Hoe dit onderwerp eraan voldoet | Kanttekening |
|---|---|---|
| **E1** Zelfstandige app | De stand komt uit de omgeving van het eigen proces; er is geen dienst nodig | Geen centrale bediening (`BG-01`) |
| **E2** Eigen UI | Sloten en verborgen plekken staan in `apps/bonzaiwork` | – |
| **E3** Upstream blijft mergebaar | Vier rijen in `features/registry.ts`, een aangepaste test in `features/resolve.test.ts`, de gegenereerde regels in `values.yaml` en `values.schema.json` van Helm, de aanhaakpunten in `server/`, en `updater.mjs` en `app-menu.mjs` van de desktop-app. Al deze bestanden staan met naam in `PATCHES.md` | Hoe patches worden bijgehouden: [upstream-fork](../upstream-fork/spec.md) |
| **E4** Alleen LiteLLM | Niet van toepassing: geen vlag zet een andere provider aan | Een lokaal spraakmodel voor dicteren is **[OPEN]** (`OV-11`) |
| **E5** Keys nooit in configbestanden | Een schakelaar bevat nooit een key. Het bouwbestand kan alleen `BONZAIWORK_`-namen zetten | – |
| **E6** Geen verkeer naar de OpenWork-cloud | De vlaggen worden niet bij Den opgehaald; `rollouts` en `overrides` zijn altijd leeg. De updater van OpenWork registreert niet | – |
| **E7** Geen code uit `/ee` | `@openwork/features` staat onder `packages/`. De gegenereerde regels in `packaging/helm/openwork-ee/` gebruikt BonzaiWork niet | De controle `features:check` eist dat ze kloppen, maar draait niet vanzelf voor `nightly` (§14.1) |
| [Gouden regel](../../kennisbank/knowledge/eisen/gouden-regel.md): importeren, niet aanpassen | De oplosser is ongewijzigd en wordt geïmporteerd. De noodremmen bleven buiten het register om het niet te hoeven aanpassen ([dromen](../../kennisbank/knowledge/besluiten/breinen/dromen.md)) | Voor de vier vlaggen is het register wel aangepast (`K7`) |
| `AGENTS.md`: zichtbaar gedrag achter een schakelaar | De vier vlaggen volgen de regel | Er is meer dan eens van afgeweken; de afwijkingen over schakelaars en over de hele app staan in `FR-133`. Uitrol via `/admin`, zoals `add-a-feature` beschrijft, bestaat hier niet (`K9`) |

## 4. Architectuur

```
Omgeving van het proces
   |
   | desktop-main/main.ts        zet eigen opslag en de updater hard uit,
   |                             vult gewone bouwinstellingen aan
   | desktop-schil (runtime.mjs) vult namen uit env.json aan die nog niet gezet zijn
   v
hooks/server-hooks.ts  createCombinedHooks
   |
   +-- hooks/release-features.ts  resolveReleaseFeatures
   |      `-- features/resolve.ts    parseFeatureEnvironment, resolveFeature
   |
   +-- brains/    teamKnowledge, remotePersonalStorage, projectRootChats
   |                leest zelf BONZAIWORK_HARNESS en BONZAIWORK_DREAMING
   +-- today/     teamKnowledge via brains.todayAccess
   |                leest zelf BONZAIWORK_TODAY
   +-- connections/  enabled, en de voorstellen uit de build
   |
   v
server/ (OpenWork-server)  routes, regels en MCP-servers voor de engine, plaats en context van een sessie
   |
   |  GET /bonzaiwork/brains/capabilities        GET /bonzaiwork/connections/capabilities
   |  proefverzoeken: projects, routines, brains, today/settings, harness
   v
app/backend/live/index.ts  createLiveBackend  ->  Capabilities
   |
   +-- knowledge-backend.ts  limitBrains, limitToday    weigert zonder verzoek
   +-- knowledge.ts          filtert deelcommando's, teampaden, vragen en taken
   +-- queries.ts            aparte sleutels voor de stand zonder teamkennis
   v
schermen: weg, op slot of gewoon
```

De demo vervangt alles boven `Capabilities` door `app/backend/demo/index.ts` en gebruikt daarna dezelfde filters.

| Onderdeel | Verantwoordelijk voor | Wordt gebruikt door |
|---|---|---|
| `features/registry.ts` | Naam, uitleg, eigenaar, datum, producten en standaard van elke vlag | `features/resolve.ts`, `scripts/features-sync.mjs` in de root van de repository |
| `features/resolve.ts` | De naam van de variabele, het lezen van de waarde, de volgorde van oplossen | `hooks/release-features.ts` |
| `hooks/release-features.ts` | De vier vlaggen als één object met vier booleans | `hooks/server-hooks.ts` |
| `hooks/server-hooks.ts` | Eén keer oplossen en doorgeven; routes samenvoegen; elk pakket apart starten | `OPENWORK_SERVER_HOOKS` in de server |
| `brains/server-hooks.ts` | Teamkennis, eigen opslag en de root afdwingen; losmaken en blokkeren | De server, `today/` en `hooks/` |
| `connections/hooks.ts` | Persoonlijke connecties afdwingen; de voorstellen | De server |
| `app/backend/live/index.ts` | De mogelijkheden vaststellen | `app/backend/select.ts` |
| `app/components/ui/misc.tsx`, `locked-button.tsx`, `choice-pills.tsx` | Hoe een slot eruitziet | De schermen |

**Drie grenzen, met opzet dubbel.** De server weigert, zodat een oude of andere client niets kan. De regels van de engine
weigeren, zodat een sessie die het hulpmiddel nog kent het niet kan gebruiken. De app weigert, zodat er geen verzoek
vertrekt en geen oude gegevens in beeld komen.

## 5. Opslag en schijfindeling

### 5.1 De verklaring van een vlag

In `features/registry.ts`, met `defineFeatures`. Het type is `FeatureDefinition`:

| Veld | Type | Bij de vier vlaggen |
|---|---|---|
| `label` | tekst | "BonzaiWork team knowledge", "BonzaiWork remote personal storage", "BonzaiWork personal connections", "BonzaiWork project chats start in My agent" |
| `description` | tekst, met wat uit betekent | Zie het voorbeeld |
| `category` | sleutel van `FEATURE_CATEGORIES` | `experience` |
| `added` | `YYYY-MM-DD` | `2026-12-18` |
| `since` | `YYYY-MM`; begin van de termijn van zes maanden | `2026-12` |
| `author` | GitHub-naam | De eigenaar van BonzaiWork |
| `docs` | pad in de repository, optioneel in het type | Release-instellingen; bij de root de spec |
| `deployments` | lijst van `cloud`, `self_hosted` | alleen `self_hosted` |
| `default` | boolean | `false` |
| `permanent`, `outcomes` | boolean, optioneel | Niet gezet |

```ts
bonzaiworkPersonalRemote: {
  label: "BonzaiWork remote personal storage",
  description: "My agent can sync its notes to a private repository. Off: the notes and their history stay on this computer.",
  category: "experience",
  added: "2026-12-18",
  since: "2026-12",
  author: "<GitHub-naam van de eigenaar>",
  docs: "docs/bonzaiwork/specs/teamkennis/release-switch.md",
  deployments: ["self_hosted"],
  default: false,
},
```

`pnpm features:sync` schrijft voor elke vlag ook een regel in `packaging/helm/openwork-ee/values.yaml` en
`values.schema.json`, tussen vaste markeringen. BonzaiWork leest die niet.

### 5.2 Omgevingsvariabelen

| Naam | Waarden | Wie zet hem | Gelezen in |
|---|---|---|---|
| `DEN_FEATURE_BONZAIWORK_TEAM_KNOWLEDGE` | `true` zet aan | Beheerder | `resolveReleaseFeatures` |
| `DEN_FEATURE_BONZAIWORK_PERSONAL_REMOTE` | `true` zet aan | Desktopstart: altijd `false`. Een losse server: beheerder | idem |
| `DEN_FEATURE_BONZAIWORK_PERSONAL_CONNECTIONS` | `true` zet aan | Beheerder | idem |
| `DEN_FEATURE_BONZAIWORK_ROOT_CHATS` | `true` zet aan | Beheerder | idem |
| `BONZAIWORK_HARNESS` | `0` zet uit, spaties tellen niet mee | Beheerder | `createBrainsServerHooks` |
| `BONZAIWORK_DREAMING` | `0` zet uit, spaties tellen niet mee | Beheerder | `createBrainsServerHooks`, als `killed` voor `createDreaming` |
| `BONZAIWORK_TODAY` | precies `0` zet uit | Beheerder | `createTodayHooks` |
| `BONZAIWORK_SUGGESTED_CONNECTIONS` | JSON-lijst | Build; de omgeving wint | `readSuggestions` |
| `OPENWORK_DISABLE_UPDATER` | `1` | Desktopstart: altijd | `apps/desktop/electron/updater.mjs`, `app-menu.mjs` |
| `BONZAIWORK_STATE_DIR` | pad | Desktopstart, tenzij de omgeving al een niet-lege waarde heeft; zonder desktop-app geldt `~/.bonzaiwork` | De pakketten voor breinen, connecties, routines en Voor jou, en de chatgeschiedenis van de engine (`hooks/engine-history.ts`) |

`SERVER_ENVIRONMENT_DEFAULTS` zet ook functies van OpenWork en OpenCode uit: `OPENWORK_DISABLE_FREE_INFERENCE`,
`OPENWORK_DISABLE_HOSTED_MODELS`, `VITE_DISABLE_OPENWORK_MODELS` en `OPENCODE_DISABLE_MODELS_FETCH`, alle vier op `1`. Zie
[litellm-en-keys](../litellm-en-keys/plan.md) en [desktop-en-verpakking](../desktop-en-verpakking/plan.md). Namen die met
`BONZAIWORK_TEST_` beginnen, zijn alleen voor tests.

**Een tweede weg in de desktop-app.** Waar de tabel "Beheerder" zegt, kan ook de gebruiker de naam zetten: als eigen variabele
in Settings, "Technical", "Personal variables". Die staat in `env.json` en komt bij de start van de server in haar omgeving,
als de naam daar nog niet stond (§6.1, `FR-014`). Voor `DEN_FEATURE_BONZAIWORK_PERSONAL_REMOTE` en `OPENWORK_DISABLE_UPDATER`
werkt dat niet.

De opgeloste stand zelf wordt nergens bewaard en een wijziging wordt nergens vastgelegd (`FR-011`).

### 5.3 Bestanden die blijven als iets uit staat

| Bestand of map | Wat erin staat | Bij uit |
|---|---|---|
| `<state>/personal-connections.json` | Definities en keuzes per project; vorm in [personal-connections](../personal-connections/plan.md) | Niet gelezen, niet gewijzigd |
| `<state>/shared/` en `<state>/context/` | Klonen van teams en wat de server daaruit klaarzette; vorm in [teamkennis](../teamkennis/plan.md) | Blijven staan; de AI mag er niet in. Overbodige kopieën onder `context/` ruimt het losmaken op |
| `<state>/shares.json` | Voorstellen om te delen | Niet geladen |
| `<state>/brains.json` | De lijst van breinen, ook die van een team en een opgeslagen adres | Wel gelezen: My agent en het losmaken hebben hem nodig. Rijen van een team worden niet actief |
| `<state>/dreams.json` | De keuze voor dromen | Blijft gelijk onder de noodrem |
| `<state>/today.json` | De instellingen van de agent en het dagplan; vorm in [voor-jou](../voor-jou/plan.md) | Blijft staan |
| `<state>/harness/<versie>/` | De meegeleverde skills, commando's en agent | Met teamkennis uit wordt het deel `delen` eruit gehaald; de rest blijft |
| `env.json` van OpenWork (buiten `<state>`) | De eigen variabelen van de gebruiker, dus mogelijk ook een vlag of noodrem; plek en vorm in [instellingen](../instellingen/plan.md) | Blijft staan. Alleen de desktop-app leest het bij de start van de server (§6.1) |

`dreams.json` heeft rechten 0600 en wordt vervangen via een tijdelijk bestand:

```json
{ "version": 1, "enabled": false, "coveredUntil": null }
```

| Veld | Type | Betekenis |
|---|---|---|
| `version` | `1` | Vorm van het bestand |
| `enabled` | boolean | De keuze van de gebruiker, los van de noodrem |
| `coveredUntil` | getal (milliseconden) of `null` | Tot waar gelezen is; de route geeft er een ISO-tijd van. Zie [dromen](../dromen/spec.md) |

### 5.4 Het bouwbestand

`~/.config/bonzaiwork/build.env` (of onder `XDG_CONFIG_HOME`, of het pad in `BONZAIWORK_BUILD_ENV`). Is
`BONZAIWORK_BUILD_ENV` gezet maar leeg, dan leest de bouw geen bestand. `scripts/build-env.mjs` eist buiten Windows dat groep
en anderen geen enkel recht hebben (`mode & 0o077` is 0, bijvoorbeeld rechten 0600) en weigert elke naam die niet met
`BONZAIWORK_` begint. Een vlag kan er dus niet in
(`FR-010`). Een noodrem heeft wel zo'n naam en kan de bouwstap bereiken, maar `build-config.json` bewaart alleen
`litellmBaseUrl`, `defaultModel`, `keyMode`, `preferredModels` en `suggestedConnections`. De verpakte app kent hem dus niet
(`FR-097`). De bouw zelf: [desktop-en-verpakking](../desktop-en-verpakking/plan.md).

## 6. Levensloop

### 6.1 De desktop-app start

`desktop-main/main.ts`, in deze volgorde:

1. `readBakedSettings` leest `build-config.json` uit de verpakte app.
2. Voor `SERVER_ENVIRONMENT_DEFAULTS` (`policy/index.ts`), de `BONZAIWORK_`-instellingen uit de build,
   `OPENWORK_SERVER_HOOKS` en `BONZAIWORK_GIT_DIRECTORY` geldt: een niet-lege waarde uit de omgeving blijft, anders komt de
   waarde uit de build (`FR-112`).
3. Zonder voorwaarde: `DEN_FEATURE_BONZAIWORK_PERSONAL_REMOTE="false"` en `OPENWORK_DISABLE_UPDATER="1"` (`FR-008`,
   `FR-110`). Dit gebeurt vóór het laden van de schil van OpenWork, zodat een geërfde waarde niet telt.
4. De schil van OpenWork laadt. `updater.mjs` ziet `OPENWORK_DISABLE_UPDATER` op `1` en registreert geen updater en geen
   berichten ervoor; `app-menu.mjs` laat "Check for Updates..." weg (`FR-111`).
5. Zodra Electron klaar is, krijgt `BONZAIWORK_STATE_DIR` de waarde `<userData>/bonzaiwork`, behalve als de omgeving al een
   niet-lege waarde heeft.

De andere drie vlaggen raakt `main.ts` niet aan (`FR-009`).

**Eigen variabelen (`FR-014`).** Bij elke start van de server leest de schil van OpenWork `env.json`, in
`apps/desktop/electron/runtime.mjs`:

1. `createRuntimeManager` bewaart bij het laden een kopie van `process.env` (`inheritedProcessEnv`). Wat `main.ts` in stap 2 en
   3 zette, zit daarin.
2. `startOpenworkServerInner` roept `buildChildEnv` aan. `loadUserEnvFile` leest `env.json` (pad uit `resolveUserEnvFilePath`) en
   laat namen weg die met `OPENWORK_` of `OPENCODE_` beginnen. Een ontbrekend of onleesbaar bestand telt als leeg.
3. `reconcileInjectedUserEnv` zet elke naam die niet in de kopie zit in `process.env`. Een naam in de kopie wint, ook met een
   lege waarde: `DEN_FEATURE_BONZAIWORK_PERSONAL_REMOTE`, `OPENWORK_DISABLE_UPDATER`, de waarden uit de build en wat de
   beheerder zette. Een naam die eerder zo was toegevoegd en uit `env.json` weg is, gaat weer uit `process.env` (`RG-21`).
4. `Object.assign(process.env, serverEnv)`, en pas daarna `startEmbeddedServer`. De hooks lezen de vlaggen en noodremmen dus na
   deze stap.

De andere drie vlaggen en de drie noodremmen kunnen zo gezet worden ([instellingen](../instellingen/spec.md), BG-04). Ook
`BONZAIWORK_STATE_DIR` uit stap 5 zit niet in de kopie, want die komt later: een eigen variabele met die naam overschrijft hem.
Afgeleid uit de code, **[NIET GEMETEN]**.

### 6.2 De server leest de vlaggen

1. De server laadt de module uit `OPENWORK_SERVER_HOOKS` en roept de standaardexport `serverHooks()` aan. Die maakt
   `createCombinedHooks`.
2. `resolveReleaseFeatures(environment)` geeft alleen de eigen vier variabelen door aan `parseFeatureEnvironment`. Andere
   `DEN_FEATURE_`-namen worden dus niet gelezen of gemeld.
3. `parseFeatureEnvironment` knipt spaties weg. `true` en `false` worden een operatorslot. Leeg is geen slot. Iets anders is
   een probleem met `fatal: true`. OpenWork Den hoort daarop te stoppen; `resolveReleaseFeatures` leest `problems` niet, dus
   er is geen melding en geen slot (`FR-004`).
4. `resolveFeature` loopt de volgorde af: niet beschikbaar op dit product, noodstop, operatorslot, lid, organisatie,
   iedereen. Met lege `rollouts` en `overrides` blijven alleen het slot en `default: false` over.
5. De vier booleans gaan één keer naar de pakketten. Er is geen functie om ze later te wijzigen (`FR-005`). De opties van
   `createCombinedHooks` winnen van de vlaggen; dat gebruiken alleen tests.
6. De routes van alle pakketten komen bij elkaar. Een dubbele route stopt het laden met "Route … is registered twice."
7. `start` start elk pakket apart en tegelijk. Een fout in het ene pakket komt in het logboek en houdt de andere niet tegen.

### 6.3 De breinen starten met teamkennis uit

`start` van `createBrainsServerHooks`:

1. `brains.json` laden.
2. `detachDormantContexts`: elke bekende werkmap, elke map met een oude contextlaag en de mappen onder `10 Projects` die
   geen project meer zijn, losmaken (6.4, `RG-11`).
3. Git klaarzetten. De bekende serversleutels alleen als teamkennis of eigen opslag aan staat.
4. Voorstellen laden; deelvoorstellen alleen met teamkennis.
5. `dreams.json` laden, `reconcile` en `refreshGlobalContext`. Rijen van een team in `brains.json` worden niet actief.
6. `contextReady` wordt waar: vanaf nu mag de engine een werkmap gebruiken.
7. De MCP-server `breinen` bij de engine aanmelden en de timers starten. De timer om op te halen start alleen met een van
   beide vlaggen aan (`FR-026`).

Mislukt een stap, dan staat "Brains failed to start" in het logboek en blijft `contextReady` onwaar. Met teamkennis uit
blijft dan elke werkmap geblokkeerd en krijgt elk verzoek aan de engine 503 `team_context_blocked` (`RG-20`). Met teamkennis
aan houdt een mislukte start de engine niet tegen. Wat de routes van de breinen dan doen, hangt af van de stap
(`whenStarted`, die `git` nodig heeft):

- **Git stond nog niet klaar** (stap 1 tot en met 3, bijvoorbeeld als `createGit` faalt): alle routes van de breinen, ook
  `GET /bonzaiwork/harness`, geven 503 `starting` "BonzaiWork is still starting." Alleen
  `GET /bonzaiwork/brains/capabilities` antwoordt. Laadt de app daarna, dan worden `brains` en `harness` onwaar, want 503
  `starting` loopt tijdens het laden vast (6.6). Was de app al geladen, dan toont ze de zin "Bonzai is still starting. Try
  again in 30 seconds."
- **Een latere stap mislukte:** de routes antwoorden wel, en `brains` is waar.

### 6.4 Oude teamkennis losmaken

`detachWorkspace` in `brains/server-hooks.ts`, met één losmaakactie tegelijk per pad. Ze roept `detachContextLayer` in
`brains/context-layer.ts` aan:

1. Bestaat de werkmap niet, dan is er niets te doen. Is ze zelf een koppeling, dan schrijft de server er nooit doorheen.
2. Zoeken naar `_gedeeld`. Alleen een koppeling die naar `<state>/shared`, `<state>/context` of de kloon van dit project
   wijst, is van BonzaiWork.
3. Is er geen kloon, geen eigen koppeling en geen merkteken in `<state>/context`, dan is er niets te doen.
4. De koppeling weghalen. Hoort er een oude config zonder merkteken bij, dan zet de server dat merkteken eerst neer, zodat
   een nieuwe poging nog weet wat van BonzaiWork was.
5. In elk mogelijk configbestand van OpenCode in die map haalt `writeConfig` alleen weg wat BonzaiWork erin zette.
6. Lukt één bestand niet, dan is het antwoord `false`. Het merkteken blijft voor de volgende poging.

Bij `false` of een fout komt het pad in `blockedContexts` en gooit de server `TeamContextBlocked` met code
`team_context_blocked`. Het losmaken herhaalt zich in elke `reconcile` en vóór elk verzoek van de engine. Lukt het later, dan
gaat het pad uit de lijst. De kloon, `brains.json` en de notities blijven gelijk (`FR-029`).

### 6.5 Een verzoek aan de engine met teamkennis uit

1. De server roept voor elk doorgestuurd verzoek naar een werkmap `assertDownstreamEngineWorkspace` aan, en nog eens als
   een beurt in een andere map draait.
2. Dat leidt naar `assertWorkspaceContext`. Met teamkennis aan keert die meteen terug.
3. Met teamkennis uit wacht ze op `contextReady` en weigert ze een werkmap die in een teammap ligt. Ze maakt alleen los als
   de gevraagde map, na het oplossen van koppelingen, precies de eigen map van een geregistreerd project is. Een andere
   uitvoermap wijzigt ze niet: een verzoek kan het id van een project noemen en toch in een andere map draaien. Daarna
   probeert ze de al geblokkeerde mappen die met de gevraagde map overlappen opnieuw.
4. Een fout wordt 503 met haar code, of `workspace_context_unavailable` als ze geen code heeft. De melding is dan "The
   workspace context could not be prepared."
5. Lukt het, dan gelden de regels van §7.3 voor de beurt.

De app roept vóór een beurt `brains.prepare` aan. Alleen `team_context_blocked` houdt de beurt daar tegen; andere fouten niet
(`FR-036`).

### 6.6 De app stelt vast wat er kan

`createLiveBackend` in `app/backend/live/index.ts`:

1. Zeven verzoeken tegelijk: vijf met `probe` (`/bonzaiwork/projects`, `/bonzaiwork/routines`, `/bonzaiwork/brains`,
   `/bonzaiwork/today/settings`, `/bonzaiwork/harness`) en twee met `request` (de twee routes met de stand).
2. `probe` is onwaar bij 404, 405, een netwerkfout of een time-out; elk ander antwoord is waar (`FR-081`), op stap 3 na.
3. Antwoordt de server met 503 `starting` of `engine_v2_preview_not_running`, dan bedoelt `request` in
   `app/backend/live/http.ts` het opnieuw te proberen (`FR-082`, §8). Bij deze zeven verzoeken lukt dat niet (`BG-16`). De
   verbinding wacht via `whenStarting` op `engineReady()`, en die leest `engineFailure` en `readiness`. Dat zijn
   `let`-variabelen die pas na de `Promise.all` van deze verzoeken gedeclareerd worden. Het gevolg is een `ReferenceError`:
   `probe` maakt er onwaar van, en de twee verzoeken om de stand vallen terug op uit. Afgeleid uit de code, niet in een
   draaiende app gezien. Bij een gewone trage start komt dit antwoord niet voor: de breinen wachten 30 seconden voor ze
   `starting` geven, en het verzoek stopt al na 5. Na een mislukte start komt het wel voor (6.3).
4. De stand van de breinen telt alleen als `teamKnowledge` en `remotePersonalStorage` allebei een boolean zijn. Anders is
   `knowledge` `null` en gelden de waarden van `NO_KNOWLEDGE`, allebei uit (`FR-083`).
5. `personalConnections` is waar bij precies `true`. Mislukt dat verzoek, dan zijn er ook geen voorstellen.
6. De app maakt `Capabilities`, zet `limitBrains` en `limitToday` om de backend en verandert het object daarna niet meer.

Is `knowledge` `null`, dan geeft `brains.prepare` zonder verzoek `{ waited: "updated", status: null }` terug (`FR-084`).

### 6.7 Een vlag omzetten

1. De beheerder wijzigt de variabele, of de gebruiker zijn eigen variabele (6.1), en start de app of server opnieuw.
2. **Teamkennis aan:** de rijen van teams worden weer actief, `reconcile` zet de contextlaag terug uit de bewaarde kloon, en
   het ophalen begint weer.
3. **Teamkennis uit:** 6.3 en 6.4.
4. **Eigen opslag aan:** het bewaarde adres doet weer mee. **Uit:** lokaal vastleggen gaat door, het adres blijft liggen.
5. **Persoonlijke connecties aan:** de server leest `personal-connections.json` en registreert elke connectie in elk project
   dat haar niet uitzette. **Uit:** `engineMcp` geeft `{}`, en het bijwerken van de engine haalt weg wat er stond
   ([besluit](../../kennisbank/knowledge/besluiten/platform/uitzetten-haalt-de-connectie-uit-de-engine.md)).
6. **Root aan of uit:** alleen nieuwe sessies veranderen van plek. `sessionContext` kijkt niet naar de vlag, zodat een sessie
   die al in de root draait haar context houdt (`FR-062`).
7. Het venster laadt opnieuw en leest de nieuwe stand.

### 6.8 Een noodrem

| Noodrem | Bij de start | Daarna |
|---|---|---|
| `BONZAIWORK_HARNESS=0` | De server zet geen meegeleverde onderdelen klaar, alleen de eigen skills van de gebruiker (`personalGiven`), met `commands: {}` en `agents: {}`. Ligt My agent in de thuismap (`engineFindsPersonal`), dan geeft de server ook die skills niet en vindt de engine de eigen skills en commando's zelf | `GET /bonzaiwork/harness` geeft 404, dus `harness` is onwaar in de app. De skills voor alle projecten zijn in Settings dan alleen te lezen (`FR-074`); opslaan of verwijderen weigert de app met `unsupported` (`personalAgentId`) |
| `BONZAIWORK_DREAMING=0` | `reconcile` van `createDreaming` haalt de routine weg | De hulpmiddelen weigeren. `enabled` blijft bewaard; `killed` staat ernaast. Uitzetten mag, aanzetten geeft 409 |
| `BONZAIWORK_TODAY=0` | `reconcile` van `today/hooks.ts` meldt de MCP-server niet aan en haalt de rondes weg | `settings().enabled` is onwaar. Wijzigingen van de instellingen worden bewaard. 409 `today_off` (`needsOn`) geven: `connectors/check`, `GET` en `POST todos`, `todos/:todoId/done`, `/share` en `/skip`, `park`, `POST focus`, `items/send`, `items/accept`, `close`, `cleanup` en `rounds/run`. Zonder die controle: `GET /bonzaiwork/today`, `GET` en `PUT settings`, `DELETE focus`, `items/dismiss`, `items/later` en `POST plan`. Hetzelfde geldt als de gebruiker de agent zelf uit heeft (`FR-095`) |

### 6.9 Een sessie met een deelcommando in de app

Met teamkennis uit herkent `isShareInput` (`app/backend/knowledge.ts`) `/share` en `/delen` als commando, als begin van de
tekst en als skill. De knop in `composer.tsx` staat uit, `chat-view.tsx` en `first-message.ts` versturen niet, de wachtrij
toont het bericht niet, en `chats.send` van de backend weigert met `unsupported`.

## 7. Contracten

### 7.1 Routes voor de stand

| Route | Wie | Antwoord | Fouten |
|---|---|---|---|
| `GET /bonzaiwork/brains/capabilities` | C | `{ teamKnowledge: boolean, remotePersonalStorage: boolean }`. Antwoordt ook tijdens het starten | Geen eigen |
| `GET /bonzaiwork/connections/capabilities` | C | `{ personalConnections: boolean, suggestions: [{ name, label, url }] }`; de voorstellen ook met de vlag uit | Geen eigen |
| `GET /bonzaiwork/harness` | C | `{ version, items: [{ kind, name, source, version, description }], personal }` | 404 `harness_off` "The BonzaiWork-onderdelen are off on this server." |
| `GET /bonzaiwork/brains/dreaming` | C | `{ enabled, killed, available, coveredUntil, routine }`; `routine` is `null` of `{ id, state, model, nextRunAt }` | – |
| `PUT /bonzaiwork/brains/dreaming` | H | Invoer `{ enabled: boolean }`; uitvoer als `GET` | 400 `invalid_body`; 409 `dreaming_killed` met `userMessage` "Dromen is uitgezet voor deze installatie." |
| `GET /bonzaiwork/today/settings` | C | `{ settings, killed }` | – |
| `PUT /bonzaiwork/today/settings` | H | Bewaart ook met de noodrem erop; uitvoer als `GET` | Zie [agent-rondes](../agent-rondes/plan.md) |
| `GET /workspace/:id/permissions/mode` (upstream) | C | De stand met `supported`, `reason` en `refreshPending`. Met engine v2 is `supported` onwaar, met "Workspace run modes are unavailable while OpenCode v2 chat routing is enabled." | – |
| `PUT /workspace/:id/permissions/mode` (upstream) | C, als medewerker | Invoer `{ mode }`: `default`, `approve` of `run-everything` | 400 `invalid_payload`; 409 `workspace_run_mode_unsupported` |

De vlag voor de root staat in geen enkel antwoord (`FR-063`).

### 7.2 Routes die met een vlag uit weigeren

Alle paden beginnen met `/bonzaiwork/brains/`. De melding is "`<naam>` is turned off on this server.", met code
`feature_disabled` en status 404.

| Vlag uit | Routes |
|---|---|
| "Team knowledge" | `GET shares`; `POST proposals/:proposalId` voor een nummer dat met `share_` begint (H); `GET jobs/:jobId` (H); `POST :workspaceId/shared` (H); `GET :workspaceId/files`; `POST :workspaceId/shared/restore` (H); `GET` en `PUT :workspaceId/reads` (`PUT` is H); `GET :workspaceId/history?layer=shared`; `DELETE :workspaceId` voor alles behalve My agent (H); `PUT :workspaceId` voor een map die als teamkennis bekend staat (H). Voor My agent geeft `DELETE :workspaceId` altijd 409 `personal_required` |
| "Remote personal storage" | `POST :workspaceId/sync`, `:workspaceId/resolve` en `:workspaceId/remote`; `POST :workspaceId/host-key` voor My agent (alle H). Bij `remote` gaat de controle op een teambrein voor: 409 `receive_only` |
| Volgens `kind` | `POST check-remote` en `POST trust-host` (H): `shared` volgt teamkennis, `personal` volgt eigen opslag. Zonder `kind` zijn beide vlaggen nodig, anders "Unscoped remote access is turned off on this server." Een andere waarde: 400 `invalid_body` "Send kind personal or shared." |

- `POST :workspaceId/host-key` voor teamkennis geeft met teamkennis uit 404 `brain_not_found`: de laag is dan niet actief, en
  die controle gaat voor.
- Zonder controle op een vlag: `POST :workspaceId/pull` (H) controleert met teamkennis uit de teamcontext (503
  `team_context_blocked`) en legt met beide vlaggen uit alleen lokaal vast. `POST :workspaceId/repair` (H) blijft op de
  server open voor My agent; de app weigert herstel zelf met `unsupported` als eigen opslag uit staat (`limitBrains`).
- `PUT :workspaceId` voor een werkmap die in een teammap ligt, geeft met teamkennis uit 503 `team_context_blocked`.
- Alle routes van de breinen behalve die voor de stand wachten tot het starten klaar is: na 30 seconden 503 `starting`
  "BonzaiWork is still starting." (`FR-141`). Een schrijfroute op een computer die alleen-lezen is, geeft 403 `read_only`.
- `GET` en `POST /bonzaiwork/today/todos/:todoId/share` geven met teamkennis uit 404 `feature_disabled` "Teamkennis staat
  uit." Een pad van een notitie dat door een koppeling loopt, geeft 409 `unsafe_note` "Deze notitie staat niet in de eigen
  lijst."
- Alle routes onder `/bonzaiwork/connections` behalve `capabilities` geven met hun vlag uit 404 `feature_disabled` "Personal
  connections are off." Die controle gaat voor alle andere. De routes zelf: [personal-connections](../personal-connections/plan.md).

### 7.3 Wat de AI krijgt

| Onderdeel | Teamkennis aan | Teamkennis uit |
|---|---|---|
| Lijst van de MCP-server `breinen` (`brains/mcp.ts`) | Alle hulpmiddelen | Zonder de vier van teamkennis (`isTeamTool`) |
| Toch aangeroepen | – | "Teamkennis staat uit." |
| `enginePermissions` | `ENGINE_PERMISSIONS`: vragen (`ask`) bij `breinen_brein_zoeken`, `breinen_brein_lezen` en `breinen_dromen_chats_lezen` | `PERSONAL_ENGINE_PERMISSIONS`: vragen bij `breinen_dromen_chats_lezen`, en `deny` voor `breinen_brein_zoeken`, `breinen_brein_lezen`, `breinen_breinen_lijst` en `breinen_brein_delen` |
| `enginePolicies` | `BASE_ENGINE_POLICIES` | `LOCAL_ENGINE_POLICIES`: geen `git` in de shell en niet schrijven in `.git` of `opencode.json`. Voor `disabledTeamFolders()` ook geen lezen, externe map of shell |
| Vaste instructies (`appRules` in `brains/personal.ts`) | Met team en `/delen` | Zonder. Een apart deel volgt eigen opslag (`FR-044`) |
| Onderdelen (`composeHarness`) | Met `delen` en de tweede naam `share` | Zonder, ook als eigen commando of skill met die naam (`isTeamHarnessItem` in `harness/src/items.ts`) |
| Rondes (`roundSpecs` in `today/agent.ts`) | Lezen ook teambreinen | Alleen My agent |

**De regels van `enginePolicies` in volgorde.** De laatste regel die past, wint; daarom staan de weigeringen voor teammappen
na de regels die iets toestaan:

1. `LOCAL_ENGINE_POLICIES` weigert `shell:git *`, `edit:.git/*`, `edit:*/.git/*`, `edit:opencode.json*` en
   `edit:*/opencode.json*`. Met teamkennis aan komen daar in `BASE_ENGINE_POLICIES` de regels over `_gedeeld` bij
   ([teamkennis](../teamkennis/plan.md)).
2. Is er een My agent: niet bewerken van het bestand met voorkeuren (`PREFERENCES_FILE`).
3. Voor elke gesloten map (`closedFolders`: elk brein, de teammappen van stap 5 en de configmap van de engine): niet lezen
   en niet bewerken.
4. Toestaan: lezen in de map met de meegeleverde skills en in `HARNESS/` en `_system/` van My agent.
5. Voor elke map uit `disabledTeamFolders()` vier weigeringen: `read:<map>/*`, `read:<map>`, `external_directory:<map>/*` en
   `shell:*<map>*`.
6. Voor `<state>`: niet bewerken, en geen shellcommando dat de map noemt.

`disabledTeamFolders()` geeft met teamkennis uit `<state>/shared`, `<state>/context` en het pad van elke teamkloon in
`brains.json`, elk ook met het echte pad achter een koppeling (`realpathSync`). Met teamkennis aan is de lijst leeg.
`absoluteFolder` haalt `*`, `?` en schuine strepen aan het eind weg; een pad van Windows levert elke regel twee keer op, met
beide soorten schuine strepen.

Teksten van hulpmiddelen onder een noodrem:

| Situatie | Tekst voor de AI |
|---|---|
| Dromen, met de noodrem | "Dromen staat uit op deze laptop." |
| Dromen, door de gebruiker uit | "Dromen staat uit. De gebruiker zet het aan in Instellingen → Agent." |
| Agent op Voor jou uit | De MCP-server is niet bij de engine aangemeld. Komt er toch een aanroep, dan: "De agent op Vandaag staat uit. De gebruiker zet hem aan bij Instellingen → Agent op Vandaag." |

### 7.4 Aanhaakpunten in de server

`server/downstream-hooks.ts`:

| Functie van de hooks | Wanneer | Bij een fout |
|---|---|---|
| `assertEngineWorkspace(workspace)` | Voor elk doorgestuurd verzoek van een werkmap | 503; het verzoek gaat niet door |
| `engineMcp({ workspaceId, directory })` | Bij het bijwerken van de MCP-servers van een map | Geen extra servers |
| `sessionPlacement(workspace)` | Bij een nieuwe sessie zonder bovenliggende sessie; `null` is de eigen map | De sessie begint in de map van de werkmap, met een regel in het logboek |
| `sessionContext({ workspace, directory })` | Voor elke beurt; `null` is geen extra tekst | De beurt gaat door zonder die tekst, met een regel in het logboek |
| `enginePolicies()`, `enginePermissions()` | Bij het maken van de config van de engine | – |

### 7.5 Functies van het register

| Functie | Invoer | Uitvoer |
|---|---|---|
| `featureLockEnvName(key)` | `bonzaiworkTeamKnowledge` | `DEN_FEATURE_BONZAIWORK_TEAM_KNOWLEDGE` |
| `parseFeatureEnvironment(env)` | Een object met namen en waarden | `{ deployment, locks, problems: [{ variable, message, fatal }] }`; `deployment` is standaard `self_hosted` |
| `resolveFeature(key, context)` | `deployment`, `locks`, `rollouts`, `overrides` | `{ enabled, source }`, met als bron `unavailable`, `killed`, `lock`, `member`, `override` of `everyone` |
| `resolveReleaseFeatures(environment)` | Standaard `process.env` | `{ teamKnowledge, remotePersonalStorage, personalConnections, projectRootChats }` |

### 7.6 De backend-interface van de app

`backend.capabilities` is een gewoon veld, geen methode. Het type `Capabilities` staat in `app/backend/types.ts`:

| Veld | In spec.md (`FR-088`) | Type | Echte app |
|---|---|---|---|
| `routines` | Routines | boolean | `probe` van `/bonzaiwork/routines` |
| `usage`, `contentSearch` | Verbruik; Zoeken in berichten | boolean | `probe` van `/bonzaiwork/projects`; die route bestaat nog niet |
| `projectMeta` | Waar gegevens van een project staan | `server` of `device` | idem |
| `folderPicker`, `revealPath` | Een map kiezen; Een map openen | boolean | De app draait in het bureaubladvenster (`hasDesktopBridge`) |
| `notifications`, `globalConfig`, `recordings`, `members`, `sharing` | Meldingen; Commando's voor alle projecten; Opnames; Leden; Een project delen met het team | boolean | Vast `false` |
| `brains` | My agent en projecten | boolean | `probe` van `/bonzaiwork/brains` |
| `teamKnowledge`, `remotePersonalStorage` | Teamkennis; Eigen opslag | boolean | De stand van de breinen (6.6) |
| `today` | Taken en de agent op Voor jou | boolean | `probe` van `/bonzaiwork/today/settings` |
| `links` | Links van een project | `server`, `device` of `false` | Volgt `/bonzaiwork/projects` |
| `harness` | Lijst met meegeleverde skills | boolean | `brains` én `probe` van `/bonzaiwork/harness` |
| `personalConnections` | Persoonlijke connecties | boolean | De stand van de connecties |
| `suggestedConnections` | Voorgestelde connecties | lijst van `{ name, label, url }` | Idem |

Wat de methoden doen als hun functie uit staat. "Weigert" is een `BackendError` met code `unsupported` en status 501, zonder
dat het verzoek zelf vertrekt. Bij "de vlag van dit project" vraagt de app eerst de lijst van breinen op als maar een van
beide vlaggen aan staat (`requireRemoteProject`); staan ze allebei uit, dan weigert ze meteen:

| Methoden | Voorwaarde | Zonder |
|---|---|---|
| `brains.addShared`, `job`, `unregister`, `setReads`, `restoreShared`, `decideShare` | teamkennis | Weigert |
| `brains.shares`, `brains.reads`, `brains.history` met laag `shared` | teamkennis | Lege lijst |
| `brains.decide` met een nummer dat met `share_` begint | teamkennis | Weigert |
| `brains.restore` met een pad onder `_gedeeld` | teamkennis | Weigert |
| `brains.share`, `mergeWithAi`, `keepMineApart`, `attachRemote` | eigen opslag | Weigert |
| `brains.checkRemote`, `trustHost` | de vlag van de meegegeven soort | Weigert |
| `brains.confirmHostKey`, `repair` | de vlag van dit project | Weigert |
| `brains.list` en alle antwoorden met een status | – | Teambreinen weg; van My agent geen adres of stand van de opslag. Een fout bij lokaal vastleggen blijft (`FR-032`) |
| `brains.harness`, `adoptSkill`, `savePersonalSkill` | teamkennis | De deelcommando's worden weggelaten of geweigerd |
| `today.shareTodoPreview`, `shareTodo` | teamkennis | Weigert |
| `today.setDone`, `focus`, `skip`, `closeDay` met een taak | teamkennis, of een eigen taak | 404 `todo_not_found` |
| `today.decidePlan`, `cleanup` | teamkennis, of een zichtbaar plan of een zichtbaar brein | Weigert |
| `brains.prepare` zonder sessie | de vlag van dit project | Weigert |
| `config.files`, `config.readFile` | teamkennis voor `_gedeeld` | Alleen eigen bestanden; een teampad weigert |
| `chats.send` | teamkennis voor een deelcommando | Weigert |
| `projects.create`, `projects.update` | – | `visibility` valt weg; het project is `private` |
| `personalConnections.*` | persoonlijke connecties | Weigert |
| `recordings.list`, `members.list` | – | Lege lijst |
| Overige methoden van `recordings` (`members` heeft alleen `list`) | – | Weigert, met de zin van het slot |

### 7.7 Foutcodes en hun zin in de app

Uit `app/copy/server.ts`:

| Code | Status | Zin |
|---|---|---|
| `feature_disabled`, `unsupported` | 404, 501 | "This is not available in this version of Bonzai yet." |
| `team_context_blocked` | 503 | "Bonzai couldn't prepare this project safely. Reopen the project and try again." |
| `today_off` | 409 | "Your agent is off. Turn it on in Settings › For you and Tasks." |
| `dreaming_killed` | 409 | "Dreaming is turned off for Bonzai on this computer." |
| `workspace_run_mode_unsupported` | 409 | "This run mode is not available in this version." |

Er zijn voor de schakelaars geen gebeurtenissen: niets meldt een wijziging, want die komt pas na een herstart.

## 8. Achtergrondwerk en tijden

| Wat | Waarde | Naam en plaats |
|---|---|---|
| Een proefverzoek of verzoek om de stand | 5 seconden per poging | `timeoutMs: 5_000` in `createLiveBackend`; `probe` in `app/backend/live/http.ts` |
| Opnieuw proberen terwijl de server start | De app wacht op `engineReady()` en doet het verzoek hoogstens twee keer opnieuw. Alleen voor verzoeken na het laden; bij de zeven verzoeken tijdens het laden komt er geen nieuwe poging (§6.6, `BG-16`) | `request` met `whenStarting` in `app/backend/live/http.ts` |
| Wachten tot de engine draait | De stand vragen elke 1,5 seconde, hoogstens 2 minuten; meldt de engine een fout, dan hoogstens 20 seconden. Per vraag 10 seconden | `waitForEngine` in `app/backend/live/index.ts` |
| De vraag naar de stand van de engine herhalen | 500 ms, steeds verdubbeld, hoogstens 2 seconden; tot 45 seconden na het begin. Alleen voor een verbinding zonder `whenStarting` | `request` en `STARTING_PATIENCE_MS` in `app/backend/live/http.ts` |
| Wachten op de start van de breinen | 30 seconden | `whenStarted` in `brains/server-hooks.ts` |
| Teamcontext opnieuw losmaken | elke 10 seconden, en voor elk verzoek aan de engine | `reconcileEveryMs`, standaard `10_000` |
| Leesvragen beantwoorden (doet niets met teamkennis uit) | elke 1,5 seconde | `readsEveryMs`, standaard `1_500` |
| Mappen in de engine opnieuw laden | elke 5 seconden | `folderReloadEveryMs`, standaard `5_000` |
| Ophalen bij een team of eigen opslag | elke 10 minuten, alleen met een van beide vlaggen aan | `fetchEveryMs` in `brains/server-hooks.ts` |
| Voor jou bijstellen: MCP-server en rondes gelijktrekken met de schakelaar, dus weg als de agent uit is of de noodrem erop ligt | bij de start, 5 seconden later nog eens, daarna elke 30 seconden, en na elke wijziging van de instellingen | `reconcileEveryMs`, standaard `30_000`, en een `setTimeout` van `5_000` in `today/hooks.ts` |
| Leesvragen van de eigen rondes beantwoorden | elke 1,5 seconde | `permissionPollMs`, standaard `1_500`, in `today/hooks.ts` |
| Voorstellen en deelkaarten in de app | elke 5 seconden; deelkaarten alleen met teamkennis | `app/backend/queries.ts` |
| Voorgestelde connecties | hoogstens 24, naam op het scherm hoogstens 40 tekens | `SUGGESTIONS_MAX`, `LABEL_MAX` in `connections/suggestions.ts` |
| Termijn van een vlag | meer dan 6 kalendermaanden na `since` laat de controle falen; voor deze vier vanaf juli 2027 | `ageMonths` in `scripts/features-sync.mjs` van de root |
| Vertraging in de demo | 30–60 ms lezen, 240–480 ms schrijven | `app/backend/demo/index.ts` |

De vlaggen en noodremmen zelf hebben geen timer: ze worden één keer gelezen.

## 9. De app

### 9.1 De vormen van een slot

| Onderdeel | Bestand | Wat het doet |
|---|---|---|
| `Locked` | `app/components/ui/misc.tsx` | Hangslot met een regel tekst, in gewone inkt |
| `LockedButton` | `app/components/ui/locked-button.tsx` | Een uitgezette knop met een hangslot. De reden staat in de tooltip en via `aria-describedby` in tekst voor een schermlezer. De tooltip zit op een omhulsel, omdat een uitgezette knop geen muis ontvangt |
| `lockedReason` | `app/components/ui/choice-pills.tsx` | Eén keuze uit een rij die op slot staat, met de reden |
| `LockedState` | `app/features/tasks/tasks-page.tsx` | Een heel scherm op slot: reden, titel en uitleg |
| `RecordingsLocked` | `app/features/recordings/recording-list.tsx` | Idem voor opnames |

### 9.2 Schermen per toestand

| Scherm | Laden | Uit door een vlag | Slot | Fout |
|---|---|---|---|---|
| Taken (`tasks-page.tsx`) | Grijze rijen | Taken en deelacties van het team weg | Zonder `today`: `LockedState` met "Not available in this version yet", en "Add task" als `LockedButton` met `addLocked`. Staat de agent uit, dan is die knop weg (`showAdd`). Met de noodrem: `LockedState` met de zin van de beheerder | Een zin met een knop om opnieuw te laden |
| Settings, agent (`today/agent-settings.tsx`) | Grijs vlak op de plek van de schakelaar | – | "Not in this version yet · update Bonzai", of de zin van de beheerder | De zin van de fout onder de schakelaar |
| Settings, dromen (`brain/dreaming-settings.tsx`) | idem | – | Idem; ook zonder `routines` of met `available: false` | idem |
| Opnames (`recordings/`) | – | – | Altijd, zonder verzoek aan de backend | – |
| "Members" (`project/members-tab.tsx`) | Grijze rij, alleen met `members` | Tabblad weg; `project-page.tsx` toont de sessies als `projectTabAvailable` (`project/frame.tsx`) het gevraagde tabblad niet toelaat | Uitnodigen en "With your team" | Een zin met een knop, alleen met `members` |
| "New project" (`projects/new-project-dialog.tsx`) | – | Bron en zichtbaarheid weg | "With your team" | Zie [projecten](../projecten/spec.md) |
| My agent (`brain/personal-page.tsx`) | Zie [my-agent](../my-agent/spec.md) | Connecties weg; "Own storage" wordt één regel | Ontkoppelen | – |
| Instellingen van een project (`settings/`) | Per rij | "Who can see this project", "Other projects" en "From My agent" weg | Uitvoermodus, mappen, verbruik, plug-ins | – |
| Links (`project/links-tab.tsx`) | – | – | `device`: werkt, met een regel erboven. `false`: leeg scherm met een slot | – |
| Routines (`routines/routines-page.tsx`), "Updates" (`project/updates-tab.tsx`) | – | Keuze van projecten en onderdeel over teamkennis weg | Zonder `routines` | – |
| De eerste start (`onboarding/onboarding.tsx`) | – | – | Zonder `brains`: een slot met "Retry", dat het venster opnieuw laadt | – |

De andere schermen in deze lijst zijn beschreven bij hun eigen onderwerp. De precieze teksten staan in
[spec.md](spec.md), groep F; de bron is `app/copy.ts` met `app/copy/global.ts`, `home.ts`, `project.ts`, `server.ts`,
`session.ts` en `problems.ts` (met `TEAM_KNOWLEDGE`, het ene woord voor teamkennis in alle zinnen).

### 9.3 Het deelcommando

`useShareCommand` in `app/features/chat/share-command.ts` kent drie standen, in deze volgorde bepaald:

1. Zonder de mogelijkheid `teamKnowledge`: `hidden`.
2. Zonder `brains`, of zolang de lijst van breinen nog niet binnen is: `open`, ook in My agent (`FR-077`). De server of het
   commando zelf weigert dan als het niet kan.
3. In My agent: `hidden`.
4. In een project met teamkennis: `open`. Zonder: `locked`, met de reden en "Add team knowledge".

### 9.4 Sleutels in het geheugen

`knowledgeKey(key, available)` in `app/backend/queries.ts` zet `"personal-only"` achter een sleutel als de functie voor die
sleutel niet beschikbaar is. Meestal betekent dat: teamkennis uit. Bij `keys.brainAuthor` is het pas zo als ook eigen opslag
uit staat (of `brains`). Bij `keys.brainHistory` geldt het alleen voor de laag `shared`; zonder teamkennis vraagt de app
verder vast de laag `own`, met een eigen sleutel. Zo leest een scherm nooit wat met teamkennis aan is opgehaald (`FR-034`).

| Sleutel | Met `knowledgeKey` |
|---|---|
| `keys.entries`, `keys.skills`, `keys.skill`, `keys.commands`, `keys.harness`, `keys.brainHistory`, `keys.brainAuthor`, `keys.shares`, `keys.reads` | Ja |
| `keys.members` | Ja; alleen gevraagd met `members` en `teamKnowledge` |
| `keys.personalConnections` | Alleen gevraagd met `personalConnections` |
| `keys.dreaming`, `keys.todaySettings` | Nee; ze hangen niet van een vlag af |

Antwoorden die beide soorten bevatten, gaan door filters in `app/backend/knowledge.ts`:

| Filter | Wat het doet |
|---|---|
| `visibleBrainStatus` | Zonder teamkennis valt een teambrein weg, en de melding `kept_shared`. Zonder eigen opslag valt de melding `kept_copies` weg en wordt My agent `local_only`, zonder `remote`, tellers, tijd van bijwerken, conflicten, samenvoegen, herstel en niet-gedeelde bestanden. Uitzondering (`localHistoryProblem`): is er geen `remote` en is de staat `error` of `read_only`, dan blijven staat, fout en `fixInNotes` zichtbaar (`FR-032`) |
| `visibleBrainList` | Past dat toe op elk brein. De link van My agent wordt `null`. Zonder teamkennis valt de opslagmelding over `shares.json` weg |
| `visibleAttentionItems` | Zonder eigen opslag blijft bij My agent alleen een lokale fout staan. Zonder teamkennis vervallen: teambreinen, deelvoorstellen, vragen met de kop van het delen (`SHARE_QUESTION_HEADER`), toestemmingen voor een teamhulpmiddel of een teampad, de opslagmelding over `shares.json` en toezeggingen uit notities |
| `ownFilesOnly` | Alleen bestanden met laag `own` en zonder `_gedeeld` in het pad |
| `personalToday` | Alleen taken met `layer` `own` en `brainKind` `personal`, ook in start, komend, zonder datum, gedaan, opruimen en dag afsluiten; toezeggingen uit notities vallen weg. Een focus op een taak die niet zichtbaar is, wordt `null`. Noemt het dagplan één verborgen taak, dan wordt het hele plan `null` (`FR-031`). `mine` en `backlog` worden opnieuw geteld |

Staan beide vlaggen aan, dan laten `visibleBrainList` en `visibleAttentionItems` alles door. Hoe de app iets van het team
herkent: `isShareText` kijkt of het eerste woord, na spaties vooraan, `/share` of `/delen` is, via `isTeamHarnessItem`.
`isTeamPath` is waar als een deel van het pad gelijk is aan `_gedeeld`, zonder op hoofdletters te letten en met beide soorten
schuine strepen. `isTeamTool` herkent de vier hulpmiddelen met en zonder `breinen_` ervoor.

### 9.5 Wat op het apparaat staat

Niets over de vlaggen of mogelijkheden. Links en gegevens van projecten staan lokaal zolang `projectMeta` en `links` op
`device` staan; zie [frontend-contract-en-demo](../frontend-contract-en-demo/spec.md).

### 9.6 De demo

**[DEMO]** `app/backend/demo/index.ts` heeft een vaste `CAPABILITIES`. Drie waarden zijn via het adres uit te zetten, met
alleen de waarde `0` (`readDemoOptions`):

| Adres | Gevolg |
|---|---|
| `?teamKnowledge=0` | `teamKnowledge` uit; de demo gebruikt daarna `limitBrains`, `limitToday` en dezelfde filters als de echte app |
| `?remotePersonalStorage=0` | `remotePersonalStorage` uit |
| `?personalConnections=0` | `personalConnections` uit; de methoden weigeren |
| `?engine=v2` | De uitvoermodus en de mappen op slot |
| `?brein=dromen-slot` | `killed` waar bij dromen (`app/backend/demo/brains.ts`) |

`usage`, `contentSearch` en `globalConfig` staan in de demo aan en in de echte app uit. `folderPicker`, `revealPath`,
`notifications`, `recordings`, `members` en `sharing` staan in de demo uit. `suggestedConnections` heeft acht voorbeelden op
`example.test` (`DEMO_SUGGESTED_CONNECTIONS`). De gewone toestand staat in `localStorage` onder
`bonzaiwork.demo.v8.<leeg|vol>.<user|workspace>`, die van persoonlijke connecties onder
`bonzaiwork.demo.personal-connections.v1.<leeg|vol>`.

## 10. Schakelaars en koppelpunten

| Schakelaar | Standaard | Koppelt aan | Specificatie |
|---|---|---|---|
| `bonzaiworkTeamKnowledge` | Uit **[VLAG UIT]** | `createBrainsServerHooks({ teamKnowledge })`, `todayAccess.teamKnowledge`, `Capabilities.teamKnowledge` | [teamkennis](../teamkennis/plan.md) |
| `bonzaiworkPersonalRemote` | Uit **[VLAG UIT]**; in de desktop-app altijd | `createBrainsServerHooks({ remotePersonalStorage })`, `Capabilities.remotePersonalStorage` | [my-agent-opslag](../my-agent-opslag/plan.md) |
| `bonzaiworkPersonalConnections` | Uit **[VLAG UIT]** | `createConnectionsHooks({ enabled })`, `Capabilities.personalConnections` | [personal-connections](../personal-connections/plan.md) |
| `bonzaiworkRootChats` | Uit **[VLAG UIT]** | `createBrainsServerHooks({ projectRootChats })`; geen mogelijkheid in de app | [project-chat-root](../project-chat-root/plan.md) |
| `BONZAIWORK_HARNESS` | Aan | `harnessEnabled` | [werkwijzen-en-skills](../werkwijzen-en-skills/plan.md) |
| `BONZAIWORK_DREAMING` | Aan | `createDreaming({ killed })` | [dromen](../dromen/spec.md) |
| `BONZAIWORK_TODAY` | Aan | `killed` in `today/hooks.ts` | [agent-rondes](../agent-rondes/plan.md) |
| Dromen, keuze van de gebruiker | Uit | `dreams.json` | [dromen](../dromen/spec.md) |
| Agent op Voor jou, keuze van de gebruiker | Uit | `today.json` | [agent-rondes](../agent-rondes/plan.md) |

**Standaardwaarden per laag verschillen.** `createBrainsServerHooks` zet zonder opties `teamKnowledge` en
`remotePersonalStorage` op waar, en `projectRootChats` op onwaar. Alleen `createCombinedHooks` geeft de stand van de release
door. Wie een pakket los start, zoals in een test, krijgt dus een andere stand dan de app.

**De afhankelijkheid** staat op één plek: `projectRootChats && !teamKnowledge` in `createBrainsServerHooks` (`FR-007`).

**[OP SLOT]** altijd (`FR-073`): dicteren, opnames, leden uitnodigen, "With your team", taal, updates, plug-ins, eigen opslag
ontkoppelen, en een persoonlijke connectie in het project van My agent. Op slot als de server of de engine het niet kan
(`FR-074`): onder meer de uitvoermodus, de mappen buiten het project en het verbruik.
Wat er aan de server ontbreekt, staat in [`ontbrekende-server-routes.md`](../../ontbrekende-server-routes.md).

## 11. Ontwerpkeuzes en wat niet gekozen is

| Keuze | Waarom | Niet gekozen, en waarom | Bron |
|---|---|---|---|
| Teamkennis blijft in de code, achter een vlag die uit staat | De eigenaar wil eerst My agent en eigen projecten uitbrengen, en delen daarna opnieuw beoordelen | Niet vastgelegd | [eerste-release-persoonlijk](../../kennisbank/knowledge/besluiten/platform/eerste-release-persoonlijk.md) |
| Uitzetten wist niets | Weer aanzetten zonder opnieuw te koppelen | Niet vastgelegd | [Release-instellingen](../teamkennis/release-switch.md) |
| Lukt losmaken niet, dan blokkeren | Anders laadt de AI de oude tekst van het team | Doorgaan met de oude context, om dezelfde reden | idem |
| De vlaggen staan in het register van OpenWork | Reden niet vastgelegd. Afgeleid uit de code: naam, lezen, volgorde en de controle op leeftijd bestaan daar al | Eigen variabelen, zoals bij dromen; reden voor de wissel niet vastgelegd (`K7`) | `features/registry.ts`, `AGENTS.md` |
| Alleen het operatorslot telt | BonzaiWork heeft geen Den | Uitrol per organisatie of persoon: daar is Den voor nodig | Opmerking in `hooks/release-features.ts` |
| Eigen opslag hard uit in de desktop-app | De release houdt My agent lokaal, ook als de omgeving iets anders zegt | De andere drie ook hard uit: reden niet vastgelegd (`OV-01`) | Opmerking in `desktop-main/main.ts` |
| Noodremmen naast het register | Het register hoeft dan niet aangepast | Een rij in het register | [dromen](../../kennisbank/knowledge/besluiten/breinen/dromen.md) |
| Eén noodrem `BONZAIWORK_HARNESS` voor alle onderdelen | Zonder nieuwe release uit kunnen | `BONZAIWORK_MANAGED_SKILLS`; die is erdoor vervangen | [bonzaiwork-onderdelen](../../kennisbank/knowledge/besluiten/breinen/bonzaiwork-onderdelen.md) |
| De noodrem en de keuze apart bewaren | Reden niet vastgelegd; afgeleid: de keuze telt weer als de noodrem weg is | De keuze op uit zetten | `brains/dream.ts`, `today/service.ts` |
| Bij een onvolledige stand allebei uit | Een half antwoord mag geen functie aanzetten; de app volgt alleen de server | De ontbrekende waarde raden | `app/backend/live/index.ts`, test |
| Zonder bevestigde stand niet bijwerken vóór een beurt | Een oudere server zou uit zichzelf kunnen ophalen of versturen | Toch aanroepen, om dezelfde reden | Opmerking in `app/backend/knowledge-backend.ts` |
| De soort meegeven bij het testen van een server | Een oude app mag niet via de ene functie de andere bereiken | Eén route voor alles, om dezelfde reden | `remoteKindAllowed` in `brains/server-hooks.ts` |
| De echte app doet nooit alsof | De schetsen tonen functies waarvoor de server geen route heeft | Voorbeeldgegevens in de echte app | [live-doet-niet-alsof](../../kennisbank/knowledge/besluiten/platform/live-doet-niet-alsof.md) |
| De demo volgt de echte app bij opnames, leden en zichtbaarheid | De demo liet iets zien wat de echte app niet heeft | De keuze weghalen tot uitnodigen bestaat | [wie-het-project-ziet-en-teamkennis](../../kennisbank/knowledge/besluiten/breinen/wie-het-project-ziet-en-teamkennis.md) |
| Een vlag die uit staat, verbergt; een ontbrekende route zet op slot | Voor persoonlijke connecties: de app hoort te werken als voorheen. Voor de andere vlaggen niet vastgelegd (`K11`) | Een slot bij elke vlag | [Spec van personal-connections](../personal-connections/spec.md) |
| Dicteren blijft zichtbaar en op slot | De microfoon is voor dicteren; opnemen heeft een eigen plek | Opnemen onder de microfoon | [microfoon-is-dicteren](../../kennisbank/knowledge/besluiten/functies/microfoon-is-dicteren.md) |
| Definities van persoonlijke connecties in een eigen bestand | Een oudere build leest het niet, dus terugdraaien zet niets open | Een rij in de config van de engine | [persoonlijke-connecties-eigen-opslag-en-naam](../../kennisbank/knowledge/besluiten/platform/persoonlijke-connecties-eigen-opslag-en-naam.md) |
| Voorgestelde connecties uit de build | De adressen zijn van het team en de repository is openbaar | Adressen in de broncode; een bestand dat de gebruiker aanpast | [voorgestelde-connecties-komen-uit-de-build](../../kennisbank/knowledge/besluiten/functies/voorgestelde-connecties-komen-uit-de-build.md) |
| Delen op verzoek zonder schakelaar | Er waren nog geen gebruikers | Twee manieren naast elkaar onderhouden | [vervangen-zonder-schakelaar](../../kennisbank/knowledge/besluiten/breinen/vervangen-zonder-schakelaar.md) |

## 12. Verschillen tussen documentatie en code

De tegenspraken die een gebruiker of beheerder raken, staan in [spec.md](spec.md) als `K1` tot en met `K12`. Voor wie bouwt,
komen daar deze bij:

| Waar | Wat er staat | Wat de code doet |
|---|---|---|
| README van `packages/bonzaiwork-server-hooks` | Noemt de hooks van LiteLLM, breinen, routines, Vandaag (nu Voor jou) en feedback | Ook de connecties en het lezen van de vlaggen zitten erin |
| `FEATURE_DOCS_BASE_URL` in `features/resolve.ts` | Een link naar documentatie in de repository van OpenWork | De documenten van BonzaiWork staan daar niet. Zonder `/admin` ziet niemand die link |
| `features/resolve.ts` | Een fout met `fatal: true` hoort de start te stoppen | `resolveReleaseFeatures` leest de fouten niet (`BG-02`) |
| Documenten van vóór dit onderwerp | Noemen `BONZAIWORK_MANAGED_SKILLS`, `BONZAIWORK_PERSONAL_SKILLS`, `BONZAIWORK_PERSONAL_BRAIN_TEMPLATE`, `BONZAIWORK_PROJECT_BRAIN_TEMPLATE` en `BONZAIWORK_SHARE_ON_REQUEST` | Geen daarvan bestaat in de code |
| Skill `add-a-feature` | Schermen lezen een vlag via Den | De app leest alleen `Capabilities` |
| Opmerking bij `whenStarting` in `app/backend/live/index.ts` | Een verzoek dat "engine not running" tegenkomt, wacht op `engineReady()` | Tijdens het laden geeft dat wachten een `ReferenceError` (`BG-16`, §6.6) |

## 13. Tests en metingen

**Voor deze specificatie zijn de tests niet opnieuw gedraaid.** De tabel zegt wat elk bestand volgens zijn inhoud
controleert.

| Bestand | Wat het bewijst | Draaien |
|---|---|---|
| `packages/features/src/resolve.test.ts` | De volgorde van oplossen, de namen van de variabelen, strikte waarden, een bekende categorie, eigenaar en documentatie per vlag, en de standaard op beide producten | `pnpm --filter @openwork/features test` |
| `scripts/features-sync.mjs` met `check` | Een geldige verklaring, bestaande documentatie, de termijn van zes maanden, kloppende Helm-regels | `pnpm features:check` (`helm` is nodig voor het laatste deel). In de fork draait dit niet vanzelf voor `nightly` (§14.1) |
| `packages/bonzaiwork-server-hooks/test/server-hooks.test.ts` | Teamkennis, eigen opslag en persoonlijke connecties staan uit zonder instelling; teamkennis en persoonlijke connecties ook bij `typo`; ze staan los van elkaar; de routes met de stand; geen dubbele route | `pnpm --filter @bonzaiwork/server-hooks test` |
| `packages/bonzaiwork-brains/test/server-hooks.test.ts` | Uit maakt een project los zonder werkmap, kloon of lijst te wijzigen; een onleesbare config blokkeert tot ze hersteld is; eigen opslag uit laat lokaal vastleggen en ophalen bij een team doorgaan | `pnpm --filter @bonzaiwork/brains test` |
| `packages/bonzaiwork-brains/test/harness.test.ts` | `BONZAIWORK_HARNESS=0`: alleen eigen skills, geen commando's of agent, geen route | idem |
| `packages/bonzaiwork-brains/test/dream.test.ts` | Dromen uit tot de gebruiker het aanzet; `BONZAIWORK_DREAMING=0` wint, en het hulpmiddel weigert | idem |
| `packages/bonzaiwork-brains/test/project-root.test.ts` | De root uit, aan, met teamkennis en zonder My agent; een sessie in de root houdt haar context | idem |
| `packages/bonzaiwork-today/test/hooks.test.ts` | Oude gegevens van het team verborgen, oude nummers geweigerd, eigen taken ongemoeid; `BONZAIWORK_TODAY=0` wint van de instelling | `pnpm --filter @bonzaiwork/today test` |
| `packages/bonzaiwork-connections/test/hooks.test.ts`, `suggestions.test.ts` | Uit: elke route weigert, niets geregistreerd, het bestand niet gelezen of geschreven; voorstellen in beide standen, in volgorde, met een melding zonder inhoud | `pnpm --filter @bonzaiwork/connections test` |
| `packages/bonzaiwork-connections/e2e/connections.e2e.ts` | De vlag uit en aan tegen een echte server en engine; gegevens blijven | `pnpm --filter @bonzaiwork/connections e2e` |
| `packages/bonzaiwork-brains/e2e/project-chat-root.e2e.ts` | De root uit, aan en weer uit | `pnpm --filter @bonzaiwork/brains e2e:root` |
| `packages/bonzaiwork-brains/e2e/brains.e2e.ts` | Teamkennis en eigen opslag met beide vlaggen aan | `pnpm --filter @bonzaiwork/brains e2e` |
| `apps/bonzaiwork/scripts/build-env.test.mjs` | Het lezen en weigeren van het bouwbestand | `node --test apps/bonzaiwork/scripts/build-env.test.mjs` |
| `app/backend/live/index.test.ts`, "live: release capabilities" | Uit bij 404, een half antwoord, een verkeerd type en offline; geen verzoek voor team of eigen opslag; geblokkeerde context stopt vóór de engine | `pnpm --dir apps/bonzaiwork exec vitest run <pad>` |
| `app/backend/live/personal-connections.test.ts`, `extras.test.ts`, `http.test.ts` | Geen verzoek met de vlag uit; geen verzonnen opnames of leden; wachten tijdens het starten | idem |
| `app/backend/knowledge.test.ts`, `queries.knowledge.test.tsx` | Een lokale fout blijft zichtbaar; een dagplan met taken van het team is niet te zien of te beslissen; oud geheugen komt niet in beeld | idem |
| `app/backend/demo/index.test.ts` | Opnames, leden en zichtbaarheid staan ook in de demo uit | idem |
| Tests bij de schermen: `tasks-page`, `recordings`, `new-project-dialog`, `brain-tab`, `personal-page`, `personal-connections`, `members-tab`, `files-tab`, `composer`, `document-panel` | Weg met een vlag uit; op slot met de reden | idem |
| `apps/bonzaiwork/scripts/smoke-packaged.mjs` | De verpakte app: teamkennis uit, eigen opslag uit ook met `true` in de omgeving, geen updater, geen verkeer van app en server naar de OpenWork-cloud | Op Linux: `xvfb-run -a node apps/bonzaiwork/scripts/smoke-packaged.mjs`, in `.github/workflows/bonzaiwork.yml` |

**Niet getest** (geen test gevonden):

- De stand van de vlag voor de root in de test van de samengevoegde hooks; alleen het pakket en de e2e controleren die.
- Dat een wijziging pas na een herstart telt.
- `BONZAIWORK_TODAY` met een spatie (`BG-08`).
- Een vlag of noodrem die via `env.json` binnenkomt (`FR-014`, `RG-21`). `apps/desktop/test/runtime-env.test.mjs` van OpenWork
  toetst alleen het mechanisme.
- De root en persoonlijke connecties samen (`BG-09`).
- De sloten van dicteren, taal, updates, plug-ins en verbruik (`SC-08`).
- Een mislukte start van de breinen met teamkennis uit (`RG-20`).
- Een server die tijdens het laden van de app 503 `starting` geeft (`BG-16`).
- **[NIET GEMETEN]** De vlaggen in een geïnstalleerde app op macOS en Windows (`SC-10`), en of een gebruiker de sloten
  begrijpt (`SC-11`).

## 14. Code-kaart en herleidbaarheid

### 14.1 Waar wat staat

| Bestand | Inhoud voor dit onderwerp |
|---|---|
| `packages/features/src/registry.ts` | De vier vlaggen |
| `packages/features/src/resolve.ts`, `index.ts` | Lezen en oplossen; de uitvoer van het pakket |
| `packages/features/src/resolve.test.ts` | Test van het register |
| `scripts/features-sync.mjs`, `packaging/helm/openwork-ee/values.yaml`, `values.schema.json` | Controle en gegenereerde regels |
| `.github/workflows/features-check.yml`, `quick-check.yml` | Controles van upstream op het register. In de fork staat `quick-check.yml` uit en draait `features-check.yml` vanzelf alleen bij een push naar `dev`; het register in `nightly` wordt dus niet vanzelf gecontroleerd ([upstream-fork](../upstream-fork/spec.md), BG-12) |
| `.github/workflows/bonzaiwork.yml` | De tests van BonzaiWork, waaronder die van de server-hooks en de app, en de smoketest; geen controle van het register |
| `packages/bonzaiwork-server-hooks/src/release-features.ts`, `server-hooks.ts` | De stand van de release en het doorgeven |
| `packages/bonzaiwork-server-hooks/src/engine-history.ts` | Leest `BONZAIWORK_STATE_DIR` voor de chatgeschiedenis van de engine |
| `packages/bonzaiwork-server-hooks/test/server-hooks.test.ts` | Test ervan |
| `packages/bonzaiwork-policy/src/index.ts` | `SERVER_ENVIRONMENT_DEFAULTS` |
| `packages/bonzaiwork-brains/src/server-hooks.ts` | Routes, regels, losmaken, start |
| `packages/bonzaiwork-brains/src/context-layer.ts` | `detachContextLayer`, `recordedContextFolders` |
| `packages/bonzaiwork-brains/src/personal.ts`, `mcp.ts`, `harness.ts`, `dream.ts`, `project-root.ts`, `sync.ts` | Instructies, hulpmiddelen, onderdelen, dromen, root; bijwerken met of zonder externe opslag |
| `packages/bonzaiwork-harness/src/items.ts` | `isTeamHarnessItem` |
| `packages/bonzaiwork-brains/test/server-hooks.test.ts`, `harness.test.ts`, `dream.test.ts`, `project-root.test.ts`; `packages/bonzaiwork-brains/e2e/brains.e2e.ts`, `project-chat-root.e2e.ts` | Tests van de breinen |
| `packages/bonzaiwork-today/src/hooks.ts`, `service.ts`, `agent.ts`, `mcp.ts`; `packages/bonzaiwork-today/test/hooks.test.ts` | Teamkennis en de noodrem bij Voor jou en Taken |
| `packages/bonzaiwork-connections/src/hooks.ts`, `suggestions.ts`, `store.ts`; `packages/bonzaiwork-connections/test/hooks.test.ts`, `suggestions.test.ts`; `packages/bonzaiwork-connections/e2e/connections.e2e.ts`, `hooks-entry.ts` | Persoonlijke connecties en voorstellen; de ingang voor de e2e-test |
| `apps/server/src/downstream-hooks.ts`, `server.ts`, `engine-v2-preview.ts`, `workspace-run-mode.ts` | Aanhaakpunten, poort voor elk verzoek, uitvoermodus |
| `apps/desktop/electron/updater.mjs`, `app-menu.mjs` | De updater van OpenWork uit |
| `apps/desktop/electron/runtime.mjs`; `apps/desktop/test/runtime-env.test.mjs` | Ongewijzigd van OpenWork: eigen variabelen uit `env.json` in de omgeving van de server, en de test ervan |
| `apps/bonzaiwork/desktop-main/main.ts` | De omgeving bij de start |
| `apps/bonzaiwork/scripts/build-env.mjs`, `build-env.test.mjs`, `build-electron-entry.mjs`, `smoke-packaged.mjs`; `apps/bonzaiwork/build.env.example` | Bouwinstellingen en de smoketest |
| `app/backend/types.ts`, `select.ts` | `Capabilities`; de keuze tussen echt en demo |
| `app/backend/live/index.ts`, `http.ts`, `extras.ts`, `brains.ts`, `read.ts`, `today.ts` | De echte app; antwoorden lezen; de routes van Voor jou |
| `app/lib/service-labels.ts` | De namen van voorgestelde connecties in de app (`setSuggestedServiceLabels`) |
| `app/backend/knowledge.ts`, `knowledge-backend.ts`, `queries.ts` | Filters, weigeringen en sleutels |
| `app/backend/demo/index.ts`, `brains.ts`, `today.ts`, `extras.ts`, `personal-connections.ts` | De demo |
| `app/backend/live/index.test.ts`, `http.test.ts`, `extras.test.ts`, `personal-connections.test.ts`; `app/backend/knowledge.test.ts`, `queries.knowledge.test.tsx`; `app/backend/demo/index.test.ts`, `team.test.ts` | Tests van de backend |
| `app/components/ui/misc.tsx`, `locked-button.tsx`, `choice-pills.tsx` | De vormen van een slot |
| `app/features/chat/share-command.ts`, `composer.tsx`, `chat-view.tsx`, `first-message.ts`, `file-link.tsx`, `document-panel.tsx`, `sidecar.tsx`, `chat-list.tsx`, `chat-actions.tsx`, `project-home.tsx` | Sessies zonder teamkennis; dicteren op slot |
| `app/features/projects/new-project-dialog.tsx`, `project-form.tsx`, `projects-page.tsx`; `app/features/project/frame.tsx`, `members-tab.tsx`, `files-tab.tsx`, `links-tab.tsx`, `updates-tab.tsx`, `settings-rows.tsx`, `details.tsx`, `project-page.tsx` | Projecten |
| `app/features/settings/app-settings.tsx`, `overview.tsx`, `group-toegang.tsx`, `group-project.tsx`, `group-technisch.tsx`, `project-settings.tsx`, `werkwijzen.tsx`, `connections.tsx`, `personal-connections.tsx` | Instellingen |
| `app/features/brain/personal-page.tsx`, `brain-tab.tsx`, `brains-section.tsx`, `brain-line.tsx`, `cards.tsx`, `link-field.tsx`, `share-card.tsx`, `dreaming-settings.tsx` | My agent, teamkennis en dromen; in `cards.tsx` de kaart die om actie vraagt, zonder herstel als eigen opslag uit staat |
| `app/features/tasks/tasks-page.tsx`, `team-tick-state.tsx`; `app/features/today/agent-settings.tsx`; `app/features/home/home-page.tsx`; `app/features/routines/routines-page.tsx`, `routine-editor.tsx`; `app/features/recordings/recording-list.tsx`, `recording-detail-page.tsx`; `app/features/onboarding/onboarding.tsx`; `app/features/shell/command-palette.tsx`; `app/features/sessions/new-session-page.tsx`; `app/features/feedback/feedback-dialog.tsx`; `app/components/open-folder-button.tsx`; `app/app.tsx` | De andere schermen die een mogelijkheid lezen |
| `app/features/tasks/tasks-page.test.tsx`; `app/features/recordings/recordings.test.tsx`; `app/features/projects/new-project-dialog.test.tsx`; `app/features/project/members-tab.test.tsx`, `files-tab.test.tsx`; `app/features/brain/brain-tab.test.tsx`, `personal-page.test.tsx`; `app/features/settings/personal-connections.test.tsx`; `app/features/chat/composer.test.tsx`, `document-panel.test.tsx`; `app/features/onboarding/onboarding.test.tsx` | Tests van de schermen, met een functie aan, uit of op slot |
| `app/copy.ts`, `app/copy/global.ts`, `home.ts`, `problems.ts`, `project.ts`, `server.ts`, `session.ts` | De teksten |

### 14.2 Van eis naar code en test

| Eis | Code | Test |
|---|---|---|
| FR-001 tot en met FR-004 | `features/registry.ts`, `features/resolve.ts`, `hooks/release-features.ts` | `server-hooks.test.ts` (samengevoegde hooks), `resolve.test.ts` |
| FR-005, FR-006 | `createCombinedHooks` in `hooks/server-hooks.ts` | `server-hooks.test.ts` voor FR-006; geen test voor FR-005 |
| FR-007 | `projectRootChats` in `brains/server-hooks.ts` | `project-root.test.ts` |
| FR-008, FR-009 | `desktop-main/main.ts` | `smoke-packaged.mjs` voor FR-008; geen test voor FR-009 |
| FR-010 | `scripts/build-env.mjs` | `build-env.test.mjs` |
| FR-011 | Er is geen code die iets bewaart | Geen |
| FR-012, FR-013 | `featureLockEnvName`; `deployments` in het register | `resolve.test.ts` |
| FR-014 | `loadUserEnvFile`, `buildChildEnv`, `reconcileInjectedUserEnv` en `startOpenworkServerInner` in `apps/desktop/electron/runtime.mjs` | `runtime-env.test.mjs` voor het mechanisme; geen test met een vlag of noodrem |
| FR-020, FR-021 | `teamOnly`, `teamDisabled`, `remoteKindAllowed` in `brains/server-hooks.ts`; `requireTeamKnowledge` in `today/service.ts` voor een taak delen | `packages/bonzaiwork-brains/test/server-hooks.test.ts`, `packages/bonzaiwork-today/test/hooks.test.ts` |
| FR-022 | `isTeamTool` in `brains/mcp.ts`, `PERSONAL_ENGINE_PERMISSIONS` | idem |
| FR-023, FR-024 | `composeHarness`, `isTeamHarnessItem`, `appRules` | idem: geen `delen`, `share` of `_gedeeld` in onderdelen en instructies |
| FR-025 | `disabledTeamFolders` en `enginePolicies` | idem |
| FR-026 | `fetchTimer` in `start` van `brains/server-hooks.ts` | idem: een later bestand van het team wordt niet opgehaald |
| FR-027 tot en met FR-029 | `detachContextLayer`, `detachDormantContexts`, `assertWorkspaceContext` | idem: losmaken, blokkeren en herstellen |
| FR-030, FR-031 | `requireTeamKnowledge`, `planVisible` in `today/service.ts`; `limitToday` | `packages/bonzaiwork-today/test/hooks.test.ts`, `knowledge.test.ts` |
| FR-032 | `visibleBrainStatus` in `app/backend/knowledge.ts` | `knowledge.test.ts` |
| FR-033 | De schermen in 14.1 | Tests per scherm |
| FR-034 | `knowledgeKey` in `app/backend/queries.ts` | `queries.knowledge.test.tsx` |
| FR-035 | `isShareInput`; `composer.tsx`, `chat-view.tsx`, `first-message.ts` | `live/index.test.ts`, `composer.test.tsx` |
| FR-036 | `brains.prepare` in `app/backend/live/index.ts` en `app/backend/knowledge-backend.ts` | `live/index.test.ts` voor `team_context_blocked` |
| FR-040 tot en met FR-042 | `personalRemoteDisabled` en de start in `brains/server-hooks.ts` | `packages/bonzaiwork-brains/test/server-hooks.test.ts` |
| FR-043 | `personal-page.tsx`, `visibleBrainStatus` | `personal-page.test.tsx` |
| FR-044 | `appRules` in `brains/personal.ts` | Geen aparte test gevonden |
| FR-050 tot en met FR-054 | `connections/hooks.ts` | `packages/bonzaiwork-connections/test/hooks.test.ts`, `connections.e2e.ts`; scherm: `personal-page.test.tsx`, `personal-connections.test.tsx` |
| FR-055 | `connections/suggestions.ts`, `settings/connections.tsx` | `suggestions.test.ts`, `personal-connections.test.tsx` |
| FR-060 tot en met FR-062 | `sessionPlacement`, `sessionContext`, `brains/project-root.ts` | `project-root.test.ts`, `project-chat-root.e2e.ts` |
| FR-063, FR-064 | De route met de stand noemt de vlag niet; geen code houdt de combinatie tegen | Geen |
| FR-070, FR-071 | `Locked`, `LockedButton`, `lockedReason` | Tests per scherm |
| FR-072, FR-123 | `CAPABILITIES` in `app/backend/demo/index.ts` | `demo/index.test.ts` |
| FR-073 tot en met FR-075 | Schermen en teksten in 14.1; `server/workspace-run-mode.ts` | Tests per scherm; niet voor elk slot (§13) |
| FR-076 | `readStatus` in `app/backend/live/index.ts` zet `readOnly` als er geen host-token is; `copy.settings.readOnly` in `project-settings.tsx`, `new-project-dialog.tsx` en `onboarding.tsx` | `onboarding.test.tsx`, `new-project-dialog.test.tsx` en `personal-connections.test.tsx` voor de bediening die uit staat; geen test voor de zin zelf (zie ook FR-055 van [instellingen](../instellingen/spec.md)) |
| FR-077 | `useShareCommand` in `app/features/chat/share-command.ts` | Geen aparte test gevonden |
| FR-080 tot en met FR-085 | `createLiveBackend`, `probe`, `request` | `live/index.test.ts`, `http.test.ts`, `live/personal-connections.test.ts`; geen test voor `starting` tijdens het laden (`BG-16`) |
| FR-141 | `whenStarted` in `brains/server-hooks.ts` | Geen aparte test gevonden |
| FR-086, FR-087 | `knowledge-backend.ts`, `live/extras.ts`, `live/index.ts` | `live/index.test.ts`, `extras.test.ts` |
| FR-088, FR-089 | `Capabilities`; de twee routes met de stand | `live/index.test.ts`, `server-hooks.test.ts` |
| FR-090 tot en met FR-093 | `harnessEnabled`, `createDreaming`, `killed` in `today/hooks.ts` | `harness.test.ts`, `dream.test.ts`, `packages/bonzaiwork-today/test/hooks.test.ts` |
| FR-094 | `dreaming-settings.tsx`, `agent-settings.tsx`, `tasks-page.tsx` | `tasks-page.test.tsx` voor het slot zonder server; geen test gevonden voor de zin van de beheerder in Settings |
| FR-095, FR-096 | Routes van dromen, onderdelen en `needsOn` in `today/hooks.ts`; de zin in `app/copy/server.ts` | `dream.test.ts`, `harness.test.ts` |
| FR-097 | `readBakedSettings` in `desktop-main/main.ts` neemt geen noodrem mee | Geen |
| FR-100, FR-103 | `createDreaming`; `today.json` | `dream.test.ts` |
| FR-101 | `today/service.ts` | `packages/bonzaiwork-today/test/hooks.test.ts` |
| FR-102 | `engineMcp` in `connections/hooks.ts` | `packages/bonzaiwork-connections/test/hooks.test.ts` |
| FR-110, FR-111 | `desktop-main/main.ts`, `updater.mjs`, `app-menu.mjs` | `smoke-packaged.mjs` voor FR-110 |
| FR-112 | De lus over de instellingen in `desktop-main/main.ts` | Geen aparte test gevonden |
| FR-120 tot en met FR-122, FR-124 | `readDemoOptions`, `createDemoBackend`, `demo/brains.ts` | `personal-connections.test.tsx` en tests per scherm |
| FR-130, FR-133 | Regel in `AGENTS.md`; geen code | Review |
| FR-131, FR-132 | `FeatureDefinition`, `scripts/features-sync.mjs` | `resolve.test.ts`, `features-check.yml` |
| FR-140 | Zie de regels hierboven en §10 | Zie de genoemde specificaties |

## 15. Herbouwen: volgorde, afhankelijkheden en valkuilen

### Wat er eerst moet zijn

1. Het aanhaakpunt voor hooks in de server ([upstream-fork](../upstream-fork/spec.md)) en de vijf functies uit §7.4.
2. De desktopstart en het bouwbestand ([desktop-en-verpakking](../desktop-en-verpakking/spec.md)).
3. Het contract van de app met haar backend ([frontend-contract-en-demo](../frontend-contract-en-demo/spec.md)).
4. Per vlag de functie zelf: [teamkennis](../teamkennis/spec.md), [my-agent-opslag](../my-agent-opslag/spec.md),
   [personal-connections](../personal-connections/spec.md), [project-chat-root](../project-chat-root/spec.md).

### Volgorde

1. Verklaar de vlag, standaard uit, met het document erbij. Draai de synchronisatie van het register.
2. Los alle vlaggen op één plek op en geef booleans door. Laat geen ander bestand een `DEN_FEATURE_`-naam lezen.
3. Dwing uit eerst op de server af: routes, hulpmiddelen, regels, instructies en achtergrondwerk.
4. Maak wat er al op schijf stond los, en blokkeer als dat niet lukt. Doe dit vóór de eerste beurt.
5. Voeg de route met de stand toe. Die antwoordt met een clienttoken en wacht nergens op.
6. Lees de stand in de app, strikt, en zet de filters om de backend. Gebruik dezelfde filters in de demo.
7. Pas daarna de schermen aan: weg bij een vlag, op slot bij een ontbrekende route.
8. Test uit met bewaarde gegevens, en daarna weer aan.

### Valkuilen

- **Een scherm verbergen is geen uit.** De AI, de timers, een oud adres, een bericht in de wachtrij en het geheugen van de
  app zijn vijf andere ingangen. Elk heeft hierboven zijn eigen afsluiting.
- **Een koppeling die er al stond.** Alleen niets nieuws maken laat de oude tekst van het team in de sessie staan.
- **Losmaken is ook gevaarlijk.** Nooit door een koppeling heen schrijven, en alleen weghalen wat BonzaiWork zelf plaatste.
- **Een mislukte start van de breinen** laat met teamkennis uit elke sessie stoppen. Dat is de veilige kant, maar de app
  zegt alleen dat het project niet veilig klaar te zetten was. De oorzaak staat in het logboek.
- **De omgeving heeft twee bronnen.** Een vlag die in de release uit moet blijven, moet gezet zijn vóór de eigen variabelen
  erbij komen, zoals eigen opslag. Een vlag die niemand zet, kan de gebruiker in Settings aanzetten (`BG-05`).
- **De standaard verschilt per laag** (§10). Een test van een los pakket zegt niets over de release.
- **Een route die beide soorten bedient** heeft de soort in het verzoek nodig, anders opent de ene vlag de andere functie.
- **`null` en `false` zijn niet hetzelfde.** Een oudere server zonder route met de stand mag vóór een beurt niet worden
  aangeroepen.
- **Knip spaties overal hetzelfde weg.** `BONZAIWORK_TODAY` deed dat niet (`BG-08`).
- **Een trage server lijkt op een server zonder de functie** (`BG-04`).
- **Declareer wat het wachten op de engine nodig heeft vóór het eerste verzoek.** Nu gebeurt dat erna, en telt een server die
  nog start tijdens het laden als een server zonder de functie (`BG-16`).

### Wat de tests bewaken, als aanvaller bekeken

- Een oude client die een route van het team direct aanroept.
- Een sessie die het hulpmiddel nog kent en het toch aanroept.
- Een eigen commando met de naam `delen` of `share`.
- Een verzoek met een andere werkmap dan de sessie, om langs het losmaken te komen. De server wijzigt dan niets in die map.
- Een onleesbare config die het losmaken tegenhoudt.
- Een half of verkeerd getypeerd antwoord met de stand.
- `true` voor eigen opslag in de omgeving van de verpakte app.
- Een voorgestelde connectie met een onbruikbaar adres; de melding noemt de inhoud niet.

### Wat je niet overneemt

- De mogelijkheden `notifications` en `projectMeta`: geen scherm leest ze (`BG-12`).
- De gebouwde schermen achter een vast slot, tot er serverroutes zijn (`BG-11`).
- De waarde "Dutch" bij de taal (`BG-15`) en de zinnen over de uitvoermodus en mappen in hun huidige vorm (`BG-14`).
- De verouderde namen van variabelen uit §12.
- Het weggooien van `problems`: schrijf een ongeldige waarde ten minste in het logboek, als `OV-02` zo besloten wordt.

## 16. Open werk

| Werk | Waarom het openstaat | Zie |
|---|---|---|
| Teamkennis aanzetten | De lijst voor de livegang in het [plan van teamkennis](../teamkennis/plan.md) is niet af | `OV-06` |
| Persoonlijke connecties en de root uit de proef halen, en eerst beslissen of de code de combinatie tegenhoudt of veilig maakt | Nog niet besloten | `OV-07`, `BG-09` |
| De vier vlaggen verwijderen of blijvend verklaren vóór juli 2027 | Er is geen plan | `OV-08` |
| Ook de andere vlaggen hard uit in de desktop-app, of hun namen verbieden bij "Personal variables" | Nog niet besloten | `OV-01` |
| Een ongeldige waarde melden, en de stand ergens tonen | Nog niet besloten | `OV-02`, `OV-03` |
| Opnieuw vragen wat de server kan na een trage start | Nog niet besloten | `OV-05` |
| De nieuwe kans tijdens het laden laten werken | Fout in de code | `BG-16` |
| De noodremmen gelijk maken: spaties, een slot voor de onderdelen, en wel of niet in het register | Fout in de code en open keuzes | `BG-08`, `OV-09`, `OV-12` |
| Serverroutes voor leden, zichtbaarheid, opnames en verbruik, of die plekken weghalen | De routes bestaan niet | `OV-10`, [`ontbrekende-server-routes.md`](../../ontbrekende-server-routes.md) |
| De teksten van de sloten verbeteren | Nog niet besloten | `OV-04`, `OV-13` |
| De ontbrekende tests uit §13 schrijven | Niet gedaan | §13 |
| De vlaggen meten in een geïnstalleerde app op macOS en Windows | Niet gedaan | `SC-10` |
