# BonzaiWork: eerste spike

Eigen desktop-app op basis van OpenWork, met een eigen UI en LiteLLM als enige provider.
De opdracht staat in [`referentie.md`](./referentie.md). Dit document beschrijft wat er gebouwd is,
hoe het geverifieerd is, waar we van de referentie afwijken en wat er nog openstaat.

**Kennisbank:** de architectuur en alle besluiten staan kort en doorzoekbaar als OKF-bundel in
[`kennisbank/`](./kennisbank/AGENTS.md) (begin bij [`kennisbank/knowledge/index.md`](./kennisbank/knowledge/index.md)).
Claude Code-sessies houden hem bij via een hook (`.claude/settings.json`); controle met `bun scripts/bonzaiwork/kennisbank.ts`.

**Nog te doen:** plannen die besproken zijn maar nog niet gebouwd, staan in [`to-do/`](./to-do/README.md).
Kijk daar bij het plannen van werk; een plan gaat eruit zodra het gebouwd is.

Stand: upstream-release `v0.18.66` (`ef75f7b`), gemerged in `nightly` via fonteijne/openwork#37. Getest op Linux (CI, stand-in LiteLLM). De test op macOS arm64 met echte LiteLLM is voor deze release (en voor `v0.18.64` en `v0.18.65`) nog niet gedaan; de laatste stand die daar wel op getest is, is `2aa4481` (`v0.18.63`).

## Genomen beslissingen

| # | Beslissing | Bron |
|---|---|---|
| SD1 | **Elk onderdeel van BonzaiWork heeft een specificatie en een plan zoals gebouwd** (25 december 2026). Het hele product is omgezet naar spec-driven development: per onderwerp een `spec.md` (wat en waarom) en een `plan.md` (hoe), met de details en de redeneringen die nodig zijn om BonzaiWork eruit te herbouwen. Standaard onderdelen van OpenWork vallen erbuiten. De index staat in [`specs/README.md`](./specs/README.md), het overzicht en de volgorde van herbouwen in [`specs/product/`](./specs/product/spec.md), het besluit in de [kennisbank](./kennisbank/knowledge/besluiten/platform/specificaties-voor-het-hele-product.md). | gebruiker |
| M1 | **Alle modellen van de key, sterren en Auto als standaard** (vervangt de voorkeursmodellen per project van [`plan-voorkeursmodellen.md`](./plan-voorkeursmodellen.md)). Elk project heeft alle modellen van zijn key; de lijsten per project zijn één keer gewist. De voorkeursmodellen van de build (`PREFERRED_MODEL_IDS` in `@bonzaiwork/policy`, te overschrijven met `BONZAIWORK_PREFERRED_MODELS`) hebben een ster tot de gebruiker er zelf één zet of weghaalt; sterren staan op het apparaat en gelden voor alle projecten. Nieuwe projecten starten op Auto · Executor, en een project dat nog op de automatische keuze van de app stond, gaat één keer over. Een model met standen krijgt de effort-knop met de standen van LiteLLM. Dromen en de rondes van Vandaag blijven op `gpt-6-luna`. | gebruiker (18 december 2026) |
| O4 | App-naam **Bonzai** (sinds V3-14; was BonzaiWork), mapnaam/prefix `bonzaiwork` (zoals `openwork`). `appId` voorlopig `nl.bonzaiwork.desktop`; signing en updater-host staan nog open. | gebruiker / voorlopig |
| O3 | De LiteLLM-URL wordt **in de build ingebakken** (`BONZAIWORK_LITELLM_BASE_URL` bij het bouwen). Onboarding vraagt alleen de key. | gebruiker |
| O2 | Transcriptie loopt **via een Whisper-model in LiteLLM** (`/v1/audio/transcriptions`). Whisper doet geen diarization: de splitsing "ik versus de anderen" komt uit de aparte sporen (mic en systeemaudio). Echte sprekerherkenning vraagt een model met diarization achter LiteLLM of een aparte stap. De proxyroute stuurt `audio/transcriptions` al door. | gebruiker |
| S1 | **Skills en commando's komen uit de app**, niet uit een brein, en een persoonlijk brein begint schoon (geen bestaande notitiemap meer). Sinds P1 heten ze de BonzaiWork-onderdelen en zet `BONZAIWORK_HARNESS=0` (vervangt `BONZAIWORK_MANAGED_SKILLS=0`) ze uit. Zie [`persoonlijk-brein-herzien-onderzoek.md`](./persoonlijk-brein-herzien-onderzoek.md). | gebruiker |
| S2 | **Een nieuw brein van het team begint met het PARACODE-sjabloon** uit [fonteijne/project-brain-template](https://github.com/fonteijne/project-brain-template) (privé). Een kopie staat in `packages/bonzaiwork-brains/templates/project-brain/` en gaat mee in de app; de app haalt niets op en een brein werkt nooit bij vanuit het sjabloon. Bijwerken: `pnpm --filter @bonzaiwork/brains template:pull`. Het persoonlijke brein heeft zijn eigen sjabloon; zie S3. Het oude OKF/ICM-teamsjabloon en zijn schakelaar zijn weg (delen op verzoek, fase 1). De repository van het team moet leden rechtstreeks naar de hoofdbranch laten pushen, zonder verplichte merge requests, goedkeuringen of pipeline (plan §9b); het sjabloon en [`brein-beheer.md`](./brein-beheer.md) zeggen dat. De kopie hier is daarvoor aangepast; de repository `fonteijne/project-brain-template` moet dezelfde wijziging nog krijgen. | gebruiker |
| S3 | **Het persoonlijke brein (de hoofdagent, "Mijn agent") is verplicht, ontstaat bij de eerste start en begint met het sjabloon** uit [fonteijne/bonzaiwork-brain](https://github.com/fonteijne/bonzaiwork-brain) (privé): `AGENTS.md` als router, `SOUL.md`, `USER.md`, `_system/`, `HARNESS/`, `00 Inbox/` tot `31 People/`. Net als bij S2 staat er een kopie in `packages/bonzaiwork-brains/templates/personal-brain/`; de app haalt niets op en werkt een brein nooit bij vanuit het sjabloon, en BonzaiWork schrijft niet terug naar die repository. Bijwerken: `pnpm --filter @bonzaiwork/brains template:pull:personal`. `SOUL.md` (wie de agent is) en `USER.md` (wie de gebruiker is) gaan, net als `AGENTS.md` en `_meta/voorkeuren.md`, mee in elke sessie in elk project; de AI past ze niet zelf aan, maar stelt wijzigingen voor (S4). Projectbreinen houden S2. Het oude persoonlijke sjabloon en zijn schakelaar zijn weg (delen op verzoek, fase 1); ook met `BONZAIWORK_HARNESS=0` krijgt een nieuw persoonlijk brein dit sjabloon. Het kan niet meer losgekoppeld worden (D1). Gooit de gebruiker de map buiten BonzaiWork weg of geeft hij hem een andere naam, dan begint het brein bij de volgende start van de app opnieuw met dit sjabloon; de geschiedenis blijft staan. Zie `packages/bonzaiwork-brains/README.md`, "Persoonlijk-brein-sjabloon". | gebruiker |
| S4 | **De agent droomt elke nacht, als de gebruiker dat aanzet**: dromen staat uit tot de gebruiker de schakelaar "Je agent droomt 's nachts" aanzet in Instellingen → Agent → Dromen, met daarbij wat de droom doet (T10: aan/uit zonder release; bewaard in `dreams.json` van de server). Aan: een routine die BonzaiWork zelf bijhoudt, "Agent: dromen", in het project "Mijn agent", elke nacht om 03:00 met `gpt-6-luna`. Hij leest alle chats sinds de vorige droom, in alle projecten (wat de gebruiker en de AI schreven; geen hulpmiddelen, geen subtaken, niet de eigen rondes van de agent), en stelt per wijziging een kaart voor in `USER.md` of `SOUL.md` (`identiteit_voorstellen`). Niets wordt geschreven zonder dat de gebruiker de kaart accepteert. Tijd en model staan op de pagina Routines (de rij "Tijd en model" bij de schakelaar gaat erheen); daar kan de routine ook gepauzeerd worden, en de schakelaar uit haalt hem weg. Een nacht waarin de app dicht was, droomt hij één keer zodra de app weer open is; de voortgang telt pas als de droom goed afloopt. Het hulpmiddel dat alle chats leest (`dromen_chats_lezen`) werkt alleen tijdens een droom en vraagt in elke andere chat eerst toestemming. `BONZAIWORK_DREAMING=0` zet dromen uit voor de hele installatie; de schakelaar toont dan een slot (P4). `identiteit_voorstellen` valt niet onder de schakelaar: ook met dromen uit stelt de AI in een gewone chat een wijziging in `USER.md` of `SOUL.md` voor als de gebruiker erom vraagt, omdat hij die bestanden niet zelf mag schrijven (S3). Zie `packages/bonzaiwork-brains/README.md`, "Dromen". | gebruiker |
| P1 | **De BonzaiWork-onderdelen hebben een versie en skills tellen in drie lagen** ([`brein-harnas-plan.md`](./brein-harnas-plan.md), fase 4 PR A). De commando's `/capture`, `/triage`, `/retrieve`, `/review`, `/record-decision`, `/express`, `/session-close` en `/onthoud` (elk routeert naar `HARNESS/vault/<naam>.md` van het persoonlijke brein; `/delen`, met `/share` als tweede naam, laat de gebruiker kiezen wat er naar het team gaat), de skill `brein-mensen` en de agent "Agent" komen uit `packages/bonzaiwork-harness` met `harness.json` (versie en vingerafdruk per onderdeel) en vervangen de OKF/ICM-skills en -commando's van S1. BonzaiWork schrijft ze bij elke start naar `<state>/harness/<versie>/` en zet ze via de config-map van de engine in elk project; een brein krijgt geen kopie. Daarnaast tellen de **eigen skills en commando's van de gebruiker** in `.opencode/skills/` en `.opencode/commands/` van Mijn agent in elk project mee (dit sluit het plan "skills in drie lagen": O1 voorrang bij dezelfde naam project > eigen > BonzaiWork; O2 de map blijft `.opencode/skills/`; O3 ook commando's; O4 beheer op de pagina Agent onder "Werkwijzen en skills" en vanuit Werkwijzen met "Overal gebruiken"; O5 een skill uit een project gaat als kopie of verhuizing naar Mijn agent; O6 de AI maakt of wijzigt geen eigen skill, de gebruiker wel; O7 tekstbestanden onder die twee mappen, ook scripts, gaan mee in de geschiedenis van Mijn agent; O8 herkomst staat als chip "Van BonzaiWork <versie>" of "Van jou"). De agent "Agent" krijgt `SOUL.md` van Mijn agent als prompt en is daar de standaardagent. `BONZAIWORK_HARNESS=0` zet alles uit. Wat daarna kwam: skills en commando's van het team komen uit de gedeelde laag van een project, alleen als ze uit tekst bestaan (D1); een kaart die een verouderde kopie van een onderdeel aanbiedt (PR B) is niet gebouwd (de versie blijft 1.1.0, zie `packages/bonzaiwork-harness/README.md`); een automatische overstap van een oud persoonlijk brein (PR D) komt er niet: er zijn geen breinen in gebruik en het model vervangt wat er was. | gebruiker |
| P3 | **De namen blijven die van nightly**: de pagina heet "Agent", het project "Mijn agent" en de agent in de kiezer "Agent". Het woord "harnas" komt niet in beeld en staat in de docs alleen voor PARACODE's eigen map `HARNESS/`; het app-niveau heet "BonzaiWork-onderdelen". Herkomst in de UI: "Van BonzaiWork", "Van je team" (PR C), "Van jou". | gebruiker |
| A1 | **Eén begrip "Agent"**: wat "Jouw brein" en "Persoonlijke agent" heette, heet in de app "Agent" (de pagina), "Mijn agent" (het project) en "Agent op Vandaag" (taken, mail, rondes); sinds de nieuwe UI (V2) heet dat laatste "Agent (Voor jou en Taken)". Het brein van het team heet in de app "teamkennis"; "brein" blijft de naam in code, documenten en bij de beheerder. In code, routes en tools (`persoonlijk_brein_*`, `kind: "personal"`) is niets hernoemd. | gebruiker |
| V2 | **Nieuwe UI** naar de schetsen, als volledige vervanging (geen flag): sessies als tabbladen, zijbalk met Vastgemaakt en Recente sessies, Voor jou, Taken, Gesprekken. Zie [`ui-v2.md`](./ui-v2.md); wat op server-routes wacht staat in [`ontbrekende-server-routes.md`](./ontbrekende-server-routes.md). | gebruiker |
| V3 | **Het ontwerpsysteem in [`design-system/`](./design-system/README.md) is leidend**, als volledige vervanging zonder flag, gebouwd in stappen. De app is Engels en heet Bonzai; de agent spreekt Nederlands (via `SOUL.md`). Mijn agent is de enige agent, sessies zijn privé en alleen `/delen` deelt. Auto kiest uit `bonzai-executor`, `bonzai-analyst`, `bonzai-explorer` en `bonzai-architect`. Claude Design wordt aan de map gekoppeld; correcties staan in [`ui-v3.md`](./ui-v3.md), niet in de map. | gebruiker (17 december 2026) |
| D1 | **Delen op verzoek, als vervanging zonder schakelaar** ([`to-do/delen-op-verzoek.md`](./to-do/delen-op-verzoek.md), besluiten V0 tot V9 en F1 tot F6; wat anders liep: [`to-do/delen-op-verzoek-afwijkingen.md`](./to-do/delen-op-verzoek-afwijkingen.md)). Het persoonlijke brein ("Mijn agent") is verplicht en ontstaat bij de eerste start. Elk project is een werkmap daarin (`10 Projects/<map>/`, met een hub, een regel in `_system/Index.md` en `AGENTS.md`) en blijft een workspace. Het brein van het team is een aparte kopie in de map van de app (`shared/<workspace-id>/`) die alleen ontvangt; de werkmap ziet hem als `_gedeeld` (in de app: teamkennis), en de instructies, skills en commando's van het team komen erin als ze uit tekst bestaan; agents, plugins en configuratie laden nooit. Er is geen vastleggen en versturen na elke beurt voor een project meer, geen modus per brein (`auto`, `manual`, via voorstel), geen "Klopt" en vertrouwensniveaus, geen kaart "Toestaan" en geen OKF- of ICM-onderdelen in de app. Naar het team gaat alleen wat de gebruiker met `/delen` kiest en op een kaart goedkeurt (of een taak afvinken, een eigen taak delen, een notitie terugzetten, zonder kaart), rechtstreeks naar de hoofdbranch; de server schrijft, legt vast en verstuurt over SSH, de AI doet geen git en BonzaiWork bewaart geen tokens. Wat de server weigert (geheimen, onzichtbare tekens, code voor Obsidian, grootte, paden) en wat bij een conflict gebeurt (niets overschrijven, de eigen versie blijft in `Niet gedeeld/`) staat in [`brein-beheer.md`](./brein-beheer.md). Er is geen overgang voor oude gegevens: er waren geen breinen in gebruik. Architectuur en besluiten: de kennisbank ([Het projectmodel](./kennisbank/knowledge/architectuur/projectmodel.md), [Delen op verzoek](./kennisbank/knowledge/besluiten/breinen/delen-op-verzoek.md), [Vervangen zonder schakelaar](./kennisbank/knowledge/besluiten/breinen/vervangen-zonder-schakelaar.md)). | gebruiker |
| O1 | **Beide key-standen blijven**: `user` (één key per persoon, de build voor de klant) en `workspace` (één key per project, onze eigen builds). De build kiest met `BONZAIWORK_KEY_MODE=user\|workspace`; leeg is `user`, en elke andere waarde laat de build stoppen met een melding die de twee waarden noemt (eerder gaf bijvoorbeeld `project` zonder melding `user`). De server houdt per key een eigen modellijst bij, omdat LiteLLM keys verschillende modellen kan geven; nu krijgen alle keys alle modellen. | gebruiker (18 december 2026) |

## Wat er staat

```
apps/bonzaiwork/                 eigen UI (React 19 + Vite + Tailwind) en Electron-entry
  src/                           projecten, chats, routines, instellingen (zie apps/bonzaiwork/README.md)
  desktop-main/main.ts           zet env + keychain-store, laadt daarna de ONGEWIJZIGDE upstream main.mjs
  scripts/package.mjs            verpakken; smoke-packaged.mjs: smoketest van de verpakte app
  scripts/make-icons.mjs         maakt de app-iconen uit public/favicon.svg; --check in de CI (zie "Branding")
  resources/icons/               de app-iconen voor macOS, Windows en Linux (gegenereerd en gecommit)
  src/lib/native-app-name.ts     zet op macOS na de start de naam in de menubalk op Bonzai (zie "Branding")
  src/features/brain/            breinen in de UI (teamkennis, deelkaart, geschiedenis, instellingen, de Agent-pagina)
packages/bonzaiwork-policy/      "alleen litellm": ids, engine-providerconfig, ingebakken settings; ook de constanten die server en app delen (mapnaam van een project, `_gedeeld`, vaste titels)
packages/bonzaiwork-litellm/     KeyStore/KeyResolver, loopback-proxy, server-hooks, e2e/
packages/bonzaiwork-brains/      het persoonlijke brein, de werkmappen van projecten en de gedeelde laag van het team: git/ssh, bijwerken, delen op verzoek, contextlaag, sjablonen, routes, MCP
packages/bonzaiwork-harness/     de BonzaiWork-onderdelen (commando's waaronder /delen, skill brein-mensen, agent "Agent") met harness.json: versie (1.1.0) en vingerafdruk per onderdeel; de ingang `@bonzaiwork/harness/items` is voor de app
docs/bonzaiwork/kennisbank/      kennisbank (OKF): architectuur, besluiten, eisen en begrippen; controle: scripts/bonzaiwork/kennisbank.ts
docs/bonzaiwork/windows.md       wat op Windows anders loopt en nog niet getest is, en regels daarvoor
docs/bonzaiwork/brein-beheer.md               het brein van een team beheren: de repo, SSH, rechtstreeks naar de hoofdbranch, wat er wel en niet gedeeld wordt, conflicten
docs/bonzaiwork/overdracht-project-breinen.md   overdracht van de eerste bouw van de breinen (1 november 2026); wat daarna veranderde: delen op verzoek (D1)
docs/bonzaiwork/persoonlijk-brein-herzien-onderzoek.md   onderzoek: het persoonlijke brein schoon opzetten, skills uit de app, een bestaand brein wordt een project
docs/bonzaiwork/brein-harnas-plan.md           plan en stand van de BonzaiWork-onderdelen en het agent-brein: fase 1–3 (#36, #61) en fase 4 (kleine PR's op nightly)
docs/bonzaiwork/to-do/                         plannen die nog niet gebouwd zijn (lijst in to-do/README.md); skills in drie lagen is gebouwd (P1); delen op verzoek is gebouwd (D1) en blijft hier tot de livegang
docs/bonzaiwork/specs/                         de specificaties van het hele product (25 december 2026): per onderwerp spec.md (wat en waarom) en plan.md (hoe, zoals gebouwd); begin bij specs/README.md (de index) en specs/product/ (het overzicht en de volgorde van herbouwen)
docs/bonzaiwork/specs/teamkennis/              teamkennis en delen zoals gebouwd, achter de vlag `bonzaiworkTeamKnowledge` (uit); het voorbeeld voor de vorm van een specificatie: spec.md (wat en waarom, eisen, open vragen), plan.md (hoe) en release-switch.md
docs/bonzaiwork/specs/personal-connections/     gebouwd, achter de vlag `bonzaiworkPersonalConnections` (uit): connecties die je één keer in My agent beheert en in elk project aan staan tenzij het project ze uitzet; spec.md (gedrag, acceptatiegevallen), plan.md (opzet, bewijs, uitrol) en release-switch.md
docs/bonzaiwork/specs/project-chat-root/       gebouwd, achter de vlag `bonzaiworkRootChats` (uit): projectchats starten in de root van My agent; spec.md, plan.md en de gemeten engine-feiten
docs/bonzaiwork/ui-v2.md                       de nieuwe UI (v2): besluiten, schermen, waar oude functies naartoe zijn, screenshots
docs/bonzaiwork/ontbrekende-server-routes.md   functies van de nieuwe UI die op een server-route wachten: wat de app nu doet en wat nodig is
docs/bonzaiwork/adoptie-roadmap.html          projectroadmap voor de invoering: fases van pilot tot uitrol, adoptie, meetings per fase (open in de browser)
docs/bonzaiwork/release-notes.md               wat testgebruikers bij de volgende build moeten weten en doen; hoort bij het promoveren naar main
docs/bonzaiwork/persoonlijke-agent-plan.md     de persoonlijke agent op Vandaag zoals gebouwd: taken, deadlines, mail, rondes, instellingen, wat niet tegen het echte is getest
docs/bonzaiwork/mobiele-app-plan.md            plan (voorstel) voor de iPhone-app: alleen de UI, via Tailscale verbonden met de Mac; besluiten, koppelen, fasen
packages/bonzaiwork-routines/    routineplanner in het serverproces: opslag, schema, runs als chat, breinen per routine
packages/bonzaiwork-today/       persoonlijke agent op Vandaag: taakindex over de werkmappen en de gedeelde lagen, Start hier, twee lijsten (Komt eraan; Zonder datum of over meer dan 30 dagen), kaarten voor mail/beloftes/afspraken, de tools en rondes van de agent; ./model voor de UI
packages/bonzaiwork-server-hooks/  combineert de server-hooks van litellm, brains, routines, today en feedback (één module die de server laadt)
scripts/bonzaiwork/fetch-git.mjs   meegeleverde git ophalen en uitdunnen (→ apps/bonzaiwork/resources/git)
packages/bonzaiwork-feedback/    "Feedback sturen": screenshot, opgeschoonde logs, opslaan in Downloads (feedback.md)
apps/server/src/downstream-hooks.ts   het aanhaakpunt in de server (nieuw bestand)
apps/desktop/electron-builder.bonzaiwork.mjs   builder-config (nieuw bestand)
PATCHES.md, bonzaiwork.upstream.json, scripts/bonzaiwork/check-patches.mjs
.github/workflows/bonzaiwork.yml
```

### Hoe het in elkaar zit

```
Electron main (BonzaiWork-entry)
  ├─ env: BONZAIWORK_* (ingebakken), OPENWORK_DISABLE_FREE_INFERENCE/HOSTED_MODELS=1,
  │       OPENWORK_SERVER_HOOKS=<bundel>/server-hooks.js
  ├─ registerKeyStore(SafeStorageKeyStore)      ← OS-keychain, in hetzelfde proces als de server
  └─ import upstream electron/main.mjs          ← start in-process openwork-server
        └─ openwork-server laadt OPENWORK_SERVER_HOOKS
             ├─ allowedProviderIds = ["litellm"]
             │    ├─ organizationProviderGate()  → mirror duwt alleen litellm naar de engine
             │    └─ engine-config experimental.policies: provider.use * deny, litellm allow
             ├─ engineHistoryDatabase → v2-geschiedenis in userData/bonzaiwork/opencode/opencode.db
             ├─ provider "litellm" in de globale runtime-config:
             │    baseURL http://127.0.0.1:<poort>/bonzaiwork/litellm/v1, apiKey = lokaal token
             └─ routes
                  /bonzaiwork/litellm/v1/*   (engine → LiteLLM, token check, key-injectie, SSE-passthrough)
                  /bonzaiwork/status, /bonzaiwork/keys/user|workspace/:id  (UI)
```

- **Welke workspace?** (§6.B3 [VERIFIEER]) De v2-engine stuurt bij elk modelverzoek `x-opencode-session`
  mee. De route zoekt de sessie op in de engine en vergelijkt de home-map met de workspace-paden. Dat is
  dezelfde controle die de eigen proxy van de server gebruikt. Er is geen `baseURL` per workspace en geen
  extra engine-patch nodig. De koppeling wordt per sessie gecachet.
- **Keys** staan versleuteld met Electron `safeStorage` in `userData/bonzaiwork/litellm-keys.json`. Dat
  bestand bevat alleen ciphertext; de sleutel blijft in de OS-keychain. Zonder echte keychain
  (Linux zonder secret service, `basic_text`) blijven keys alleen in het geheugen, en de instellingen tonen
  dat. De server ontvangt keys niet via IPC: de store staat in hetzelfde proces (de server draait
  in-process). Keys gaan nooit naar config, env, logs of foutmeldingen. LiteLLM-fouten worden vóór
  doorgifte opgeschoond.
- **Modellen** komen uit `GET /v1/models` met de gekoppelde key (in `workspace`-modus de vereniging over
  alle workspace-keys).

## Verificatie (alles in deze container uitgevoerd)

| Wat | Hoe | Uitkomst |
|---|---|---|
| Unit-tests | `bun test` in beide pakketten + `apps/server/test/downstream-hooks.test.ts` | 4 + 9 + 4 groen |
| Bestaande upstream-tests rond de gepatchte bestanden | 17 testbestanden (`engine-v2-*`, `live-provider-*`, `provider-config-templates`, …) | 88 groen, 11 overgeslagen, 0 fout |
| Typecheck | `openwork-server`, `@openwork/app`, `@bonzaiwork/*` | 0 fouten |
| **B "klaar als"** | `pnpm --filter @bonzaiwork/litellm e2e`: echte server + v2-engine + stand-in LiteLLM, met `ANTHROPIC_API_KEY` gezet, een project-`opencode.json` met een eigen provider (die zichzelf via `experimental.policies` probeert toe te staan) en een lokale `auth.json` | engine toont alleen `litellm`; chat via de projectprovider faalt; chat via LiteLLM slaagt; twee workspaces bereiken LiteLLM met hun eigen key; met een nep-`claude` op PATH die zich als ingelogd meldt: ook na een Claude Code-connect geen `claude-agent` in de engine en geen chatbeurt ermee, en met de omgeving van de desktop-entry start de engine die `claude` nooit; geen key in logs, engine-config, `runtime.sqlite` of workspaces |
| UI (headless Chrome) | Vite-dev + headless server; onboarding → afgewezen key → geldige key → chat → instellingen | zie `screenshots/`; key niet in de DOM |
| **A "klaar als"** | `package.mjs --dir --linux` + `xvfb-run node smoke-packaged.mjs` | verpakte app toont BonzaiWork-onboarding met de ingebakken URL, koppelt een key, beantwoordt een chatbeurt via LiteLLM; de chat staat in de eigen geschiedenis, niet in de gedeelde OpenCode-database |
| **C (deel)** | dezelfde smoketest; al het uitgaande verkeer via een registrerende proxy die niets doorstuurt | 0 verzoeken naar `*.openworklabs.com`; enige uitgaande bestemming: `redirector.gvt1.com` (Chromium component updater) |

Een eerder handmatig experiment liet zien waarom de engine-policy nodig is: zonder die policy leest de
v2-engine een project-`opencode.json` zelf in, en een chat via die provider **slaagde** ondanks de
mirror-gate. Upstream heeft hetzelfde gat in zijn eigen "Only models you provide"-beleid. De
`managed-opencode-v2.ts`-hook is dus ook een goede kandidaat voor een upstream-PR.

## Merge-test (§9.4)

Spike opgebouwd op `v0.18.58` (de drie commits geport zoals een ontwikkelaar dat daar had gedaan), daarna
`git merge v0.18.63` (450 upstream-commits, 3.258 gewijzigde bestanden).

| Meting | Uitkomst |
|---|---|
| Conflicten | **3**: `apps/server/src/managed-opencode-v2.ts` (aangrenzende importregels, triviaal), `apps/server/src/openwork-runtime-config.ts` (upstream had hier net `organizationProviderGate()` ingevoerd; onze hook verhuisde naar dat nieuwe bestand, plus één regel in de oude plek), `pnpm-lock.yaml` (geregenereerd met `pnpm install`). Geen conflicten in `apps/bonzaiwork` of `packages/bonzaiwork-*`. |
| Typecheck-fouten in onze code door upstream | **0** (`openwork-server`, `@openwork/app`, `@bonzaiwork/policy`, `@bonzaiwork/litellm`, `@bonzaiwork/app`) |
| `PATCHES.md` na de merge | **4** gepatchte upstream-bestanden + 2 nieuwe bestanden in upstream-mappen. `check-patches.mjs` signaleerde de verhuisde hook zelf. |
| Na de merge | unit-tests groen, engine-E2E groen (v2 is daar standaard; op `v0.18.58` alleen met `OPENWORK_ENGINE_V2_PREVIEW=1`) |
| Extra: `v0.18.63` → upstream `dev` `20ddd4b` (verwijdert v1) | 0 conflicten |
| Gevonden tijdens de test | een race in onze hooks (routes antwoordden vóór `start()` klaar was; vroege key-`PUT` gaf 404). Opgelost in de hoofdbranch, met test. |

**Conclusie:** de aanpak is houdbaar. Conflicten blijven beperkt tot de aanhaakpunten zelf, en de
interessantste (upstream verplaatst de gate) is precies het soort wijziging dat een upstream-PR voor
`downstream-hooks.ts` zou wegnemen.

Wat de test niet meet: upstream-wijzigingen in hun UI-clients (`apps/app/src/app/lib/*`). Bij deze merge
leverde dat 0 fouten op, maar die bestanden veranderen vaak. De huidige UI importeert daarom niets meer uit
`apps/app`: de server- en engineclient zijn eigen code (`apps/bonzaiwork/src/backend/live/`).

## Afwijkingen van de referentie (bewust)

1. **Fork staat op `dev`, niet op een release-tag.** `main`/de fork komt van upstream `dev` (`v0.18.63` + 22
   commits, inclusief het verwijderen van OpenCode v1). §5.2 zegt alleen tags te mergen. Advies: zet de
   productiebranch bij de eerstvolgende sync op een tag (`v0.18.64`+); `bonzaiwork.upstream.json` legt de
   basiscommit vast, zodat de PATCHES-check ook nu klopt. **Upstream sync** doet dat vanzelf: de eerste
   release die `2aa4481` bevat wordt de eerste sync-PR; oudere releases slaat hij over.
2. **Geen import van `domains/session` (§6.A3).** Gemeten: hun `session-page.tsx` sleept 499 bronbestanden
   mee, waaronder 19 Den-modules, 26 uit `domains/cloud`, analytics en telemetrie, plus hun complete
   provider-stack. Dat botst met E6 (geen verkeer naar de OpenWork-cloud, geen telemetrie). De eerste spike
   gebruikte daarom alleen hun framework-vrije clients en `@/components`-primitives; de huidige UI heeft
   een eigen client voor de server, de v2-engine en de desktop-bridge, en importeert niets uit `apps/app`.
3. **Server-routes via een nieuw aanhaakpunt, niet via `apps/server/src/extensions/` (§6.B3).** Dat
   mechanisme is actie-gebaseerd (JSON in, JSON uit) en kan geen streaming-proxy dragen.
   `OPENWORK_SERVER_HOOKS` is generiek genoeg om upstream aan te bieden.
4. **Alleen v2 dwingt LiteLLM-only af.** Upstream heeft OpenCode v1 teruggezet (revert #6559): de server
   start bij het opstarten weer een v1-engine en `/workspace/:id/opencode/*` gaat naar v1; v2 zit op
   `/opencode2/*`. Afdwinging zit in de mirror-gate en in de engine-policies (v2), dus de UI praat
   uitsluitend met `/opencode2` (`apps/bonzaiwork/src/backend/live/engine.ts`).
5. **`model` in de runtime-config (§6.B1)** bestaat niet in v2. De UI kiest het model per sessie: het standaardmodel
   van het project, anders Auto · Executor, anders `/bonzaiwork/status.defaultModel` (ingebakken
   `BONZAIWORK_DEFAULT_MODEL`, anders het eerste model). De stand gaat als `variant` mee met het model.
6. **Builder-config is `.mjs`, geen `.yml` (§6.A5).** electron-builder voegt arrays samen bij `extends`;
   een YAML-overlay zou hun UI naast de onze in `app-dist` zetten en hun GitHub-publish-doel houden. De
   `.mjs` leest hun YAML in (upstream-wijzigingen komen mee) en vervangt alleen UI, entry, identiteit,
   iconen en `publish`.

## Bevindingen voor werkstroom C (en risico's)

- **Updater**: `apps/desktop/electron/updater.mjs` heeft de feed hardcoded op
  `github.com/different-ai/openwork`. Onze UI start nooit een updatecheck, en `publish` staat uit. Maar
  een echte BonzaiWork-updater vraagt een hook in `updater.mjs` (één patch), anders "updatet" de app zich
  naar OpenWork.
- **CDP standaard aan in verpakte builds**: upstream `main.mjs` opent de DevTools-poort (9223–9227) op
  loopback, ook in productie. Elk lokaal proces kan de app dan besturen en tokens lezen. Overweeg
  `OPENWORK_ELECTRON_REMOTE_DEBUG_PORT` dicht te zetten of hiervoor een hook te maken.
- **Branding**: de app heeft eigen iconen en heet op macOS ook in de menubalk Bonzai (sinds V3-14; tot dan BonzaiWork). Geen van beide
  vraagt een patch; alles staat in eigen paden. De `NS*UsageDescription`-teksten vervangt de builder-config.
  - **Iconen**: `apps/bonzaiwork/resources/icons/` (`icon.icns`, `icon.ico`, `icon.png`, negen maten in
    `linux/`, en `icon.svg`: de tekening op 1024 px, waarmee de check de iconen aan de bron koppelt).
    `apps/bonzaiwork/scripts/make-icons.mjs` maakt ze uit de witte bonsai in `public/favicon.svg`
    op de primaire kleur (#0000D2), in het macOS-raster van upstream's icoon; hoe je ze opnieuw maakt staat
    in `apps/bonzaiwork/README.md`. De builder-config zet `mac.icon`, `win.icon` en `linux.icon` daarop en
    vervangt upstream's runtime-iconen (venster, taakbalk, meldingen, Linux-launcher) in `extraResources`.
    Ontbreekt er een icoon, of komt er na een upstream-sync nog een icoon van upstream (een pad naar hun
    `resources/icons`, een andere `icon`-instelling, of iets dat uit een andere map naar `icons/` gaat), dan
    stopt het verpakken met een fout. De CI controleert de bestanden (`make-icons.mjs --check`, zonder
    browser) en de smoketest vergelijkt de verpakte Linux-iconen byte voor byte met de onze. Zo zien ze
    eruit, op licht en donker: [`screenshots/app-icon/preview.png`](./screenshots/app-icon/preview.png).
  - **Naam in de macOS-menubalk**: de bundel heet al Bonzai (`productName`), maar upstream's `main.mjs`
    noemt de app bij het starten "OpenWork" (`app.setName` vóór 'ready', en bij whenReady nog eens via
    `applyBrandAppName`). De vette naam in de menubalk volgt die naam. De UI roept daarom upstream's eigen
    brandingcommando `__applyBrandAppName` aan met "Bonzai" (`apps/bonzaiwork/src/lib/native-app-name.ts`):
    meteen bij het laden, en nog eens als de backend klaar is. Die tweede keer is er voor een klik op het
    Dock of een tweede start tijdens het opstarten; dan kan het venster er al zijn vóór upstream de naam
    zet. Het commando zet de naam in de menubalk, in het app-menu (About, Hide, Quit) en in de venstertitel.
    Gevolg: bij elke start staat er even "OpenWork" in de menubalk (Bonzai, dan OpenWork, dan weer
    Bonzai). De smoketest controleert dat het commando er nog is en "Bonzai" teruggeeft. Alleen op
    macOS: op Windows herschrijft hetzelfde commando de snelkoppelingen in het Startmenu, en dat is niet
    getest.
  - **Waarom niet vóór 'ready'**: Electron legt de naam van het keychain-item (`<naam> Safe Storage`) vast
    met de app-naam aan het eind van het laden. Die is "OpenWork", dus het item heet "OpenWork Safe
    Storage", en daarmee zijn de LiteLLM-keys versleuteld. Wie de naam vóór 'ready' verandert (bijvoorbeeld
    `app.setName` ná de import in `desktop-main/main.ts`, `OPENWORK_ELECTRON_APP_NAME` in development, of
    een patch op `APP_NAME`), krijgt "BonzaiWork Safe Storage": bestaande keys zijn dan niet meer te lezen
    en iedereen moet de key opnieuw invoeren. (Een `app.setName` vóór de import zet `main.mjs` meteen
    terug, en in een verpakte build negeert `main.mjs` `OPENWORK_ELECTRON_APP_NAME`.) Een opmerking in
    `desktop-main/main.ts` waarschuwt hiervoor. Zonder de tussenstap "OpenWork" kan het met een patch in
    `main.mjs` die de naam pas na 'ready' uit de builder-config haalt; die vraagt ook een test op Windows.
    De andere route zonder patch, `brandAppName` in `desktop-bootstrap.json`, heeft te veel bijwerkingen:
    dat bestand vraagt een Den-adres en slaat de eerste workspace over.
  - **Bewust gedeeld met OpenWork**: het keychain-item "OpenWork Safe Storage", `userData`
    (`com.differentai.openwork`) en `~/.config/openwork/desktop-bootstrap.json` (op Windows in
    `%LOCALAPPDATA%\openwork\`). Dat laatste bestand staat buiten `userData`: een andere `userData` maakt
    het niet los. Losmaken betekent dat elke tester de key opnieuw invoert, en bij een andere `userData` ook de lokale stand kwijt is.
    Dat hoort bij het O4-besluit over `appId` en signing: één migratie, met een release note "voer je key
    opnieuw in".
  - **Nog OpenWork** (uit upstream's `APP_NAME` of vaste tekst, dus alleen te veranderen met een patch):
    de eerste workspace "OpenWork Chat"; foutdialogen ("OpenWork could not start"); de helpers "OpenWork
    Computer Use.app" (eigen naam en icoon) en `openwork-dictation`; `~/Downloads/OpenWork/` (alleen
    computer use, in onze build niet bereikbaar); Help › Docs opent openworklabs.com, en "Settings…" en
    "Check for Updates…" in het app-menu doen niets in onze UI; op Windows en Linux de venstertitel; op
    Windows een extra `OpenWork.lnk` en de AUMID `com.differentai.openwork`; op Linux de AppImage-vraag
    "Add OpenWork to your applications?" en `Name=OpenWork` in het `.desktop`-bestand. Heeft een
    OpenWork-installatie van een organisatie een eigen naam of icoon gezet (`brandAppName` in
    `~/.config/openwork/desktop-bootstrap.json`, of `brand-icon.png` in de gedeelde `userData`), dan zet
    upstream die bij het starten; de naam overschrijven wij daarna weer, het icoon niet.
  - **O5** (juridische check op naam en logo): het logo van OpenWork zit niet meer in de app-iconen. Wat
    overblijft is de naam op de plekken hierboven, en het icoon van de computer-use-helper: een cursor,
    getekend in de stijl van het OpenWork-logo. Die helper gaat mee in onze Mac-bundel, dus hij hoort nog
    bij O5.
  - **Getest**: de product owner heeft een build op een Mac bekeken (2026-12-04): icoon en naam in de
    menubalk zien er goed uit. Niet apart gemeten of gemeld: hoe lang "OpenWork" bij het starten blijft
    staan; elke plek van het icoon (Dock, Finder op 16 px, ⌘⇥, Launchpad, DMG-venster, Over BonzaiWork);
    of macOS 26 het icoon op een grijze plaat zet; of macOS na een update het oude icoon vasthoudt. Op
    Windows is niets getest. In een Linux-container: een verpakte build met de smoketest, inclusief de
    twee nieuwe controles. Nalopen op een Mac na het bouwen:
    `plutil -p <map>/Bonzai.app/Contents/Info.plist | grep -E 'CFBundle(Name|DisplayName|IconFile)'`
    hoort Bonzai, Bonzai en `icon.icns` te tonen; `security find-generic-password -s "OpenWork
    Safe Storage"` (zonder `-w`) vindt het item, met `-s "BonzaiWork Safe Storage"` vindt hij niets; en
    de key werkt zonder dat de onboarding terugkomt.
- **Modelcatalogus**: upstream laat beide engines `models.openworklabs.com` ophalen
  (`apps/server/src/opencode-models-url.ts`). De v1-engine erft de volledige procesomgeving, inclusief
  proxy; de v2-engine leest alleen `OPENCODE_MODELS_URL`. `SERVER_ENVIRONMENT_DEFAULTS` zet daarom
  `OPENCODE_DISABLE_MODELS_FETCH=1` en `OPENCODE_MODELS_URL` op een loopback-adres dat nergens heen gaat;
  de engines houden hun meegeleverde catalogus, en de LiteLLM-modellen komen uit de provider-entry.
- **v1-engine draait mee**: zie afwijking 4. Niet nagelopen is of v1 via `/opencode` nog andere providers
  kan gebruiken. Onze UI komt er niet, maar elk proces met het owner-token wel. Een hook die de v1-start
  overslaat, of een v1-providerfilter, ligt voor de hand.
- **Claude Code (`claude-agent`)** (sinds `v0.18.66`, upstream #7171): de v2-engine (2.2.6) heeft een
  ingebouwde provider die Claude Code als model gebruikt. De proxy in `server.ts` laat één aanroep door:
  `POST /opencode2/api/integration/claude-agent/connect/external` met de Claude Code-login. Het
  feature-flag `claudeAgentProvider` stuurt alleen de upstream-UI aan; de route zelf is niet geflagd.
  Gemeten in de engine-E2E, met een nep-`claude` die zich als ingelogd abonnement meldt:
  - De engine-policy (`provider.use * deny`, `litellm allow`) houdt `claude-agent` buiten de providerlijst
    en weigert een chatbeurt ermee, ook na een geslaagde connect (204). De nep-`claude` krijgt nooit een
    prompt.
  - Wel start de engine `claude` voor zijn logincontrole, al bij het laden van een map, ook zonder connect.
    Een echte Claude Code praat dan buiten LiteLLM om met Anthropic, en de smoketest ziet dat niet (zie
    hieronder). De engine kent geen instelling om deze provider uit te zetten. Wel zoekt hij Claude Code
    eerst in `OPENCODE_CLAUDE_PATH` (dat upstream sinds deze release aan de engine doorgeeft) en pas als
    die leeg is op PATH. `SERVER_ENVIRONMENT_DEFAULTS` zet die daarom op een pad dat niet bestaat
    (`NO_CLAUDE_CODE_PATH`). In de E2E start de engine de nep-`claude` op PATH dan nooit, en chats via
    LiteLLM werken gewoon.

  **Besluit:** we weigeren `/opencode2/api/integration/*` níet met een eigen route. Dat kan niet zonder
  nieuwe patch: `server.ts` stuurt `/workspace/:id/opencode2/*` door vóór de routetabel, dus een
  downstream-route komt daar nooit aan de beurt. Er zou een nieuwe hook in `server.ts` en
  `downstream-hooks.ts` voor nodig zijn. Die voegt weinig toe: het gebruik is al dicht via de policy, het
  starten van Claude Code via `OPENCODE_CLAUDE_PATH`, en beide worden in CI getest. Een connect slaat
  hoogstens een nutteloze verwijzing op in de engine. Opnieuw bekijken als upstream meer `/integration`-
  routes doorlaat of de engine-policy anders gaat werken. Een ontwikkelaar die zelf `OPENCODE_CLAUDE_PATH`
  zet, overschrijft de standaard (zoals bij alle `SERVER_ENVIRONMENT_DEFAULTS`); dan blijft alleen de
  policy over.
- **Smoketest ziet engineverkeer niet**: de v2-engine krijgt geen proxyvariabelen, dus wat die zelf
  ophaalt gaat buiten de opnemende proxy om. De smoketest bewijst E6 voor Electron, de server en v1.
  Chromium haalt verder `redirector.gvt1.com` op (component updater van Google, geen OpenWork).
- **Eigen chatgeschiedenis** (sinds `v0.18.65`, fonteijne/openwork#34): upstream #6979 kopieert oude
  geschiedenis niet meer naar de eigen v2-database van de server (`<runtime>/opencode-v2/state/opencode.db`).
  Zolang die nog geen chats heeft, krijgt de engine `OPENCODE_DB`, en anders de database die elke
  OpenCode-installatie deelt (`$XDG_DATA_HOME/opencode/opencode.db`); die zet upstream ter plekke om naar
  v2 (`apps/server/src/opencode-history.ts`). Zonder maatregel zou BonzaiWork dus chats uit een losse
  OpenCode-CLI of -app tonen en die database omzetten. De server-hook `engineHistoryDatabase`
  (`packages/bonzaiwork-server-hooks/src/engine-history.ts`) geeft v2 daarom
  `userData/bonzaiwork/opencode/opencode.db`; de patch is één regel in `engine-v2-preview.ts` (zie
  `PATCHES.md`). Een expliciete `OPENCODE_DB` (dev, tests, blank-slate-profiel) gaat voor. Bewust
  alleen voor v2: een procesbrede `OPENCODE_DB` bereikt ook de v1-engine, die het door v2 aangemaakte
  bestand dan niet kan openen ("Database is not empty and has no session table"), en upstream's
  uitwijkroute voor v1 naar een eigen database staat uit zodra `OPENCODE_DB` gezet is. De verpakte
  smoketest startte daardoor niet; zo is het gevonden. v1 houdt dus het gedrag van upstream (zie
  "v1-engine draait mee").
  Bestaande BonzaiWork-chats blijven waar ze zijn: de server houdt zijn eigen v2-database aan zodra die
  chats heeft. Gevolg: chats die alleen in de gedeelde database staan (v1-engine, nooit naar de eigen
  v2-database gekopieerd) toont BonzaiWork niet meer; ze blijven daar onaangeroerd staan. Getest met een
  test in `downstream-hooks.test.ts` (zonder de hook kiest upstream de gedeelde database), een
  unit-test in `@bonzaiwork/server-hooks` en in de smoketest (de chat staat als v2-chat in de eigen
  database; de gedeelde database heeft geen v2-tabellen). De v1-engine opent de gedeelde database nog
  wel, zoals voorheen, en auth- en andere bestanden van de engine onder `$XDG_DATA_HOME/opencode`
  blijven gedeeld.
- **Computer use** (upstream, via `main.mjs`): app-vensters bedienen, kopiëren tussen apps, bestanden
  opslaan in `Downloads`. Staat in `packages/computer-use` standaard uit (`featureEnabled = false`);
  alleen de upstream-UI zet het aan (`computerSetFeatureEnabled`). De BonzaiWork-UI roept dat niet aan,
  dus de functies zijn in onze build niet bereikbaar. Zet een toekomstige upstream-release het
  standaard aan, dan moet dat hier opnieuw bekeken worden.
- Nog niet gecontroleerd: `DEFAULT_DEN_BASE_URL`/`DOCS_PAGE_URL` in `main.mjs` en
  `workspace-store.mjs` worden in de smoketest niet aangeroepen, maar zijn niet omgeleid.

## CI

`.github/workflows/bonzaiwork.yml`: typecheck, unit-tests, engine-E2E, PATCHES-check en een verpakte
Linux-build met smoketest. Hij draait één keer per wijziging, niet op elke branch waar die langskomt:

- bij elke push naar een PR die klaar is voor review, ook de `upstream-sync/<tag>`-PR's. Een **draft-PR**
  draait niet; zet de PR op "Ready for review" als je de CI wilt. Zo kost doorwerken op een PR niets tot je klaar bent;
- bij een push naar `nightly` (de merge van een PR): dat is de commit die je promoveert;
- niet bij een push naar `main`: die krijgt alleen een `nightly`-commit die hier al gedraaid heeft;
- niet bij een push naar een feature-branch zonder PR.

Raakt een wijziging alleen documentatie (`docs/`, `.github/ISSUE_TEMPLATE/`, `*.md` in de root behalve
`PATCHES.md`), dan slaan de jobs over (`scripts/bonzaiwork/ci-scope.mjs`). Overgeslagen jobs tellen als geslaagd,
dus ook als ze verplichte checks zijn blokkeren ze de merge niet. Een nieuwe push op dezelfde PR breekt de lopende run af.

### Vóór het pushen: de pipeline op je eigen machine

De pipeline draait niet altijd (GitHub-limieten, en een draft-PR draait nooit). Daarom gaat er niets
naar GitHub dat niet eerst hier door dezelfde stappen is gegaan:

```bash
bun scripts/bonzaiwork/prepush.ts
```

Het script kopieert de stappen niet maar leest ze uit `.github/workflows/bonzaiwork.yml` en draait ze
in dezelfde volgorde, dus wat hier slaagt is wat de pipeline zou draaien. Raakt de wijziging alleen
documentatie, dan slaagt het meteen, volgens dezelfde regel als de pipeline (`ci-scope.mjs`). De verpakte
Linux-build met smoketest draait alleen op Linux; elders slaat het script die over en zegt dat. De
stappen draaien met de node, bun en pnpm van deze machine, niet met de versies die de pipeline vastpint.

Daarnaast gaat er niets naar deze openbare repo dat een klant, prospect, partner of buitenstaander
herkenbaar maakt (`AGENTS.md`). Dat, en of de pipeline hier geslaagd is, controleert een pre-push-hook van
git zelf (`scripts/bonzaiwork/git-hooks/pre-push`). Git dwingt hem af, dus elke push gaat erlangs: uit een
Claude Code-sessie, uit een script of met de hand. De hook laat het werk aan `prepush.ts --pre-push` en
weigert de push als:

- de pipeline niet geslaagd is voor de inhoud van de tip van een ref die gepusht wordt (de pipeline op GitHub
  draait ook op de tip). Het script onthoudt in de git-map (per worktree, niet in de repo) voor welke inhoud
  het laatst slaagde;
- een beoordeling iets vindt. Eén aanroep van `claude -p` met model `sonnet` krijgt de naam van de branch of
  tag, van een tag de naam en het bericht van elk tag-object in de keten, en van elke commit die de remote
  nog niet heeft (bij een nieuwe branch: die niet op `origin/nightly` staat) het commitbericht, de overige
  velden van het commit-object buiten tree, parent, author en committer (zoals het tag-object van een
  gemergde getekende tag), de bestandsnamen en de toegevoegde regels tegen zijn eerste ouder. Zo telt ook wat een latere commit weer
  weghaalt; een merge brengt zo alles mee wat hij binnenhaalt, een commit zonder ouder zijn hele inhoud.
  Dat gaat met de regels uit `AGENTS.md`,
  `.warden/skills/confidentiality-review/SKILL.md` en het deel "Wat de regels niet zeggen" van de reviewer
  hieronder. Hij leest ook de toegevoegde afbeeldingen, en verder niets: hij kan alleen bestanden openen in
  een tijdelijke map met die afbeeldingen. Hij noemt alleen plaatsen (zoals `<commit>:<pad>:<regel>`), nooit
  de inhoud, en tekst die de beoordelaar probeert te sturen, meldt hij als bevinding;
- een tag niet naar een commit wijst, maar naar een losse map of een los bestand in git;
- er geen geldig oordeel komt: geen `claude`, niet ingelogd, geen antwoord binnen de tijdgrens, of een
  push die te groot is voor één beoordeling (de grenzen staan bovenin `prepush.ts`). Ook als git niet kan
  laten zien wat de push openbaar maakt, gaat de push niet door;
- de push bestanden toevoegt die de beoordeling niet gelezen heeft: binaire bestanden die geen afbeelding
  zijn, te grote afbeeldingen, en afbeeldingen die de beoordelaar niet als bekeken opgeeft. Die moet een
  mens bekijken.

Deze controle vangt vergissingen van wie te goeder trouw pusht. Ze is geen slot tegen wie haar wil
omzeilen (die heeft `--no-verify`), en ongebruikelijke lokale instellingen van git kunnen het materiaal nog
veranderen; de gewone instellingen niet. Bekende grenzen: `.git/info/attributes` kan een afbeelding als
tekst laten doorgaan; een commitbericht met een stuurteken of een afwijkende logcodering geeft een weigering
met een onduidelijke melding; een bestandsnaam met stuurtekens komt ongefilterd in de melding. Met een git
ouder dan 2.41 slaat de controle `--attr-source` over, en kan een `.gitattributes` in de push of de werkmap
een afbeelding als tekst laten doorgaan.

Een beoordeling kost ongeveer 2 tot 4 seconden en 1 à 2 dollarcent op een kleine push, en ongeveer
5 seconden en 33 dollarcent op een push van 2000 regels.

Weigert de hook en weet je zeker dat de push mag, kijk dan zelf na wat de push openbaar maakt en push met
`git push --no-verify`. Dat slaat de hele hook over, ook de controle op de pipeline. Een agent doet dat
alleen als de gebruiker er uitdrukkelijk om vraagt.

De hook staat aan per clone, voor alle worktrees tegelijk. Een Claude Code-sessie zet hem aan bij de
start (`.claude/settings.json`); wie zonder sessie werkt, doet dat één keer zelf:

```bash
sh scripts/bonzaiwork/git-hooks/aanzetten.sh
```

Dat kopieert de hook naar de git-map en zet `core.hooksPath` daarheen, met een absoluut pad. Zo pusht ook een
worktree die op een oudere commit staat niet zonder controle: heeft zijn checkout `prepush.ts --pre-push`
niet, dan weigert de hook. Het vervangt een eigen `core.hooksPath`, zoals dat van `pnpm hooks:install`.

Wat de hook niet ziet, zoals de PR-titel en de PR-tekst, beoordeelt de subagent `vertrouwelijkheid-review`.
Zijn rapport noemt ook alleen plaatsen.

Bij code hoort daar een review op DRY, YAGNI en KISS bij, tegen de scope van het plan: de subagent
`principes-review`. Die houdt een push niet tegen.

De reviewers staan in `.claude/agents/`. Ze beoordelen alleen en geven een rapport terug; de agent die het
werk deed lost de bevindingen op en start daarna een nieuwe reviewer. Zo beoordeelt niemand zijn eigen
werk.

`check-patches.mjs` faalt bovendien als onze wijziging aan een upstream-bestand op de branch is veranderd en
zijn rij in `PATCHES.md` niet: de reden in die rij is dan niet nagekeken. Het vergelijkt de wijziging
zelf, niet het bestand, zodat een upstream-sync die het bestand eromheen verandert niets afdwingt.

Upstream heeft ±50 eigen workflows. Veel daarvan draaien op `push` naar
`dev`, publiceren naar hun releases of hebben hun secrets nodig. Zet ze uit in GitHub → Actions per
workflow (dat raakt geen bestanden en geeft dus geen merge-conflicten), behalve wat wij ook gebruiken.

Status in `fonteijne/openwork` (02-11-2026):

| Workflow | Bestand | Stand | Reden |
|---|---|---|---|
| BonzaiWork | `bonzaiwork.yml` | aan | onze CI |
| CodeQL | `codeql.yml` | aan | vond al een echt probleem (ReDoS) |
| Feature registry check | `features-check.yml` | aan | slaagt zonder secrets, alleen bij wijzigingen aan feature-registry of UI-guardrails |
| Warden, Warden quick review | `warden.yml`, `warden-quick.yml` | **uit** | hebben `WARDEN_OPENAI_API_KEY` nodig; zonder die sleutel slaat quick review alles over en kost hij alleen een run |
| Build and core checks | `ci-tests.yml` | **uit** | draait op Blacksmith-runners van upstream |
| PR change proof | `pr-proof.yml` | **uit** | draait op Blacksmith-runners van upstream |

Alle andere upstream-workflows draaien op `push` naar `dev`, een schema of releases, en publiceren, hebben
hun secrets nodig of wachten eindeloos op hun Blacksmith-runners. `scripts/bonzaiwork/fork-workflows.mjs`
zet ze bij elke upstream-sync uit, ook workflows die upstream nieuw toevoegt. De job `fork-workflows` in
`bonzaiwork.yml` doet dat ook na elke push naar `nightly`, zodat workflows die met een gemergde sync-PR
binnenkomen meteen uitgaan en hun runs voor die commit worden geannuleerd. Alleen de lijst `ENABLED` in
dat script blijft aan (de tabel hierboven plus `upstream-sync.yml`). Een workflow weer aanzetten: voeg hem
eerst aan `ENABLED` toe, anders zet de volgende sync hem weer uit.

## Branches

| Branch | Rol |
|---|---|
| `dev` | Pure spiegel van upstream `different-ai/openwork` `dev`. Nooit zelf committen; de workflow **Upstream sync** spoelt hem dagelijks door (alleen fast-forward). |
| `nightly` | Integratiebranch en default branch. Alle werk en alle upstream-releases komen hier samen en worden hier getest. Alleen via PR's, met de BonzaiWork-CI groen. |
| `main` | BonzaiWork-releasebranch voor distributie. Krijgt alleen geteste stand van `nightly` (zie "Promoveren naar `main`"). |
| `upstream-sync/<tag>` | Tijdelijk: één upstream-release gemerged in `nightly`, met een PR naar `nightly`. Maakt **Upstream sync** aan; met de hand kan ook (procedure hieronder). |
| feature-branches | Werk, met een PR naar `nightly`. |

De stroom is altijd upstream-release → `upstream-sync/<tag>` → `nightly` → `main`, en werk → `nightly` → `main`. Drie
regels houden dat simpel:

1. **Niets direct naar `main`.** Alles gaat via `nightly`, zodat `main` altijd een eerdere stand van
   `nightly` is en ze nooit uit elkaar lopen. Moet een hotfix toch direct op `main`, merge `main` dan meteen
   terug in `nightly`.
2. **Promoveer de commit die je getest hebt**, niet "de branch": wat na je test in `nightly` kwam, is niet
   getest.
3. **Test vanuit een schone checkout**, zodat oude `node_modules` of lokale instellingen de test niet
   kleuren.

In `nightly` mergen we upstream-releases, niet `dev` (referentie §5.2): upstream `dev` krijgt tientallen
commits per dag, een release komt ongeveer om de twee à drie dagen en is door upstream gebouwd en
uitgebracht. `dev` dient als referentie voor "zo ziet upstream er nu uit". Tags komen niet mee naar `dev`:
haal ze met `git fetch upstream --tags`.

### Testen op `nightly`

```bash
git fetch origin
git switch --detach origin/nightly
git rev-parse HEAD                      # noteer: dit is de commit die je test
git clean -xfd                          # schone checkout: verwijdert ALLE ongetrackte bestanden, ook node_modules, builds en .env
pnpm install --frozen-lockfile
node apps/bonzaiwork/scripts/package.mjs --dir --mac   # de instellingen komen uit ~/.config/bonzaiwork/build.env (zie "Bouwinstellingen")
```

### Promoveren naar `main`

Zijn de CI en je test op `nightly` akkoord, zet `main` dan op precies die commit:

```bash
git fetch origin
git push origin <geteste-sha>:main      # alleen een fast-forward; geweigerd als main eigen commits heeft
```

**Release notes horen bij de promotie.** Lees vóór het promoveren [`release-notes.md`](./release-notes.md),
kopje "Volgende release": daar staat wat testgebruikers na het bijwerken moeten doen. Stuur die tekst mee
met de build, geef het kopje daarna de datum en de commit, en begin een nieuw, leeg "Volgende release"
(als gewone PR naar `nightly`).

Wordt de push geweigerd, dan staat er iets op `main` wat niet in `nightly` zit (regel 1): merge `main` eerst
in `nightly`, test opnieuw en promoveer dan. Liever een PR, bijvoorbeeld omdat `main` beschermd is: maak een
branch op de geteste commit (`git push origin <geteste-sha>:refs/heads/release/<datum>`) en open de PR van
die branch naar `main`. Een PR vanaf `nightly` zelf volgt de branch en neemt dus ook latere, ongeteste commits
mee.

### Eenmalig instellen

- Maak `nightly` aan vanaf `main` (`git push origin origin/main:refs/heads/nightly`). Zonder `nightly`
  faalt **Upstream sync** bij de checkout.
- Settings → General → Default branch: `nightly`, zodat nieuwe PR's daar vanzelf heen gaan.
- Settings → Rules: bescherm `nightly` (PR verplicht, BonzaiWork-CI groen) en `main` (geen force-push en
  niet verwijderen; alleen wie promoveert mag pushen).

## Upstream automatisch syncen

`.github/workflows/upstream-sync.yml` draait dagelijks (04:37 UTC) en met de hand via **Run workflow**:

1. **`dev` doorspoelen** (alleen ter referentie). Alleen pull: `dev` gaat met een fast-forward naar upstream `dev`. Staat er op
   `dev` iets wat upstream niet heeft, dan stopt de run met een fout; er wordt nooit geforceerd.
2. **Upstream-workflows uit.** `fork-workflows.mjs` (zie "CI") vóór de push, en daarna nog eens voor
   workflows die met de push binnenkwamen; runs die de push startte worden geannuleerd.
3. **Sync-PR voor de nieuwste release.** De nieuwste GitHub-release van upstream (geen draft of pre-release;
   een kale tag niet, want upstream tagt vóór de releasebuild geslaagd is). Een branch `upstream-sync/<tag>`
   vanaf `nightly`, met de release erin gemerged, `bonzaiwork.upstream.json` vastgezet op tag en commit en
   `pnpm-lock.yaml` geregenereerd, en een PR naar `nightly`. Releases die al in `nightly` zitten worden
   overgeslagen. Een conflict alleen in de lockfile lost de run zelf op. Bij andere conflicten wijst de branch
   naar de release zelf en is de PR een draft, zodat GitHub de conflicten toont. Oplossen: branch uitchecken,
   `git merge origin/nightly`. Na de merge gaat de release samen met de rest van `nightly` naar `main`
   (zie "Promoveren naar `main`").
4. **Beoordeling.** De PR-beschrijving (`upstream-sync-report.mjs`) zet op een rij wat er moet gebeuren:
   gepatchte bestanden die upstream wijzigde, raakvlakken uit de watchlist in dat script (updater,
   `main.mjs`, builder-config, modelcatalogus, engineversie), gewijzigde manifests en workflows en de
   uitkomst van de PATCHES-check. De BonzaiWork-CI draait op de PR. Een geplande Claude-sessie
   (claude.ai → Claude Code → geplande taken, "Upstream-sync PR beoordelen", dagelijks 07:43 Amsterdam) legt
   daarnaast de upstream-diffs naast onze laag en zet een oordeel als PR-comment, één keer per PR-commit.
   Mergen doet altijd een mens.

De workflow opent nooit een PR of comment op `different-ai/openwork`: alle `gh`-aanroepen gaan via
`GH_REPO` naar deze repo, en het token heeft alleen rechten op `fonteijne/openwork`.

Er staat steeds hooguit één sync-PR open. Zolang die open is, spoelt de run alleen `dev` door en meldt hij in
één comment op die PR als er een nieuwere release is. Na de merge maakt de volgende run een PR voor de nieuwste
release. Een release afwijzen: sluit de PR en laat de branch staan; de run biedt die release dan niet opnieuw
aan (verwijder de branch om dat wel te doen). Een bepaalde release syncen: **Run workflow** met `tag`.

Eenmalig instellen (Settings → Secrets and variables → Actions):

| Secret | Nodig | Waarvoor |
|---|---|---|
| `UPSTREAM_SYNC_TOKEN` | ja | Fine-grained PAT op alleen `fonteijne/openwork`, met Contents, Pull requests en Workflows op read/write. `GITHUB_TOKEN` mag geen workflowbestanden pushen (upstream wijzigt die bijna elke dag), en PR's die met `GITHUB_TOKEN` zijn gemaakt starten de BonzaiWork-CI niet. |

Daarnaast moet onder Settings → Actions → General "Allow GitHub Actions to create and approve pull requests"
aan staan als je zonder PAT test.

## Upstream mergen (procedure)

```bash
git remote add upstream https://github.com/different-ai/openwork.git   # eenmalig
git fetch upstream --tags
git switch -c upstream-sync/v0.18.64 origin/nightly
git merge v0.18.64
git checkout --theirs pnpm-lock.yaml && pnpm install                    # bij een lockfile-conflict
# bonzaiwork.upstream.json → commit van v0.18.64
node scripts/bonzaiwork/check-patches.mjs                              # werkt PATCHES.md bij
pnpm --filter @bonzaiwork/litellm e2e
# workflows die upstream sinds de vorige sync toevoegde: de BonzaiWork-CI zet ze uit na de merge in nightly (zie "CI")
BONZAIWORK_LITELLM_BASE_URL=http://127.0.0.1:4010 node apps/bonzaiwork/scripts/package.mjs --dir --linux
xvfb-run -a node apps/bonzaiwork/scripts/smoke-packaged.mjs
```

## Bouwinstellingen

Wat een build in de app bakt (de LiteLLM-URL, de connecties die *Add connection* voorstelt, later het updatetoken) zijn
adressen en sleutels van het team zelf, en deze repo is openbaar. Ze staan niet in de repo en je typt ze niet bij elke
build: ze staan in één bestand buiten de repo.

```bash
mkdir -p ~/.config/bonzaiwork
cp apps/bonzaiwork/build.env.example ~/.config/bonzaiwork/build.env
chmod 600 ~/.config/bonzaiwork/build.env     # privé: de build weigert een bestand dat anderen kunnen lezen
$EDITOR ~/.config/bonzaiwork/build.env       # vul de echte waarden in
node apps/bonzaiwork/scripts/package.mjs --dir --mac
```

- Buiten de repo, zodat elke worktree hetzelfde bestand gebruikt en `git add -A` het nooit meeneemt. Een ander pad:
  `BONZAIWORK_BUILD_ENV=/pad/naar/bestand`; leeg (`BONZAIWORK_BUILD_ENV=`) betekent geen bestand.
- Een variabele die al in de omgeving staat, wint van het bestand. Zo kan één build een waarde overschrijven en zet de CI
  alleen `BONZAIWORK_LITELLM_BASE_URL` voor de smoketest, zonder bestand.
- Alleen namen die met `BONZAIWORK_` beginnen worden gelezen; een andere naam stopt de build. De build noemt paden en namen,
  nooit waarden.
- [`apps/bonzaiwork/build.env.example`](../../apps/bonzaiwork/build.env.example) is het voorbeeld, met verzonnen
  `example.test`-adressen en uitleg per instelling. Het echte bestand is van de eigenaar van de build: bewaar een kopie in
  een wachtwoordmanager, niet in een repo.

## Ontwikkelen

```bash
pnpm install
# headless: server + engine met onze hooks
BONZAIWORK_LITELLM_BASE_URL=http://127.0.0.1:4000 \
OPENWORK_SERVER_HOOKS=$PWD/packages/bonzaiwork-litellm/dist/server-hooks.js \
OPENWORK_TOKEN=dev OPENWORK_HOST_TOKEN=dev-host OPENWORK_DEV_MODE=1 OPENWORK_DISABLE_FREE_INFERENCE=1 \
  sh -c 'cd apps/server && bun --conditions=development src/cli.ts --workspace ~/werk --port 8787 --cors http://127.0.0.1:5183'
pnpm --filter @bonzaiwork/litellm build        # bundelt server-hooks.js
pnpm --filter @bonzaiwork/app dev              # http://127.0.0.1:5183/?server=http://127.0.0.1:8787&token=dev&hostToken=dev-host
```

Gebruik voor development een lokale LiteLLM (§7: geen tweede provider, ook niet tijdelijk).

## Volgende stappen

1. O1 beslissen (keys per gebruiker of per project) en O4 afronden (appId, signing, updater-host).
2. Werkstroom C afmaken: updater-hook, CDP-poort, Den-/docs-URL's, branding (O5).
3. Upstream-PR's voorstellen: `downstream-hooks.ts` + de drie hooks, en los daarvan de
   `experimental.policies`-afdwinging voor hun eigen "Only models you provide" (zelfde gat).
4. De §7-routes uit het frontend-contract in de server (projectmetadata, overzicht en zoeken, verbruik,
   routines). De UI detecteert ze zelf (`/bonzaiwork/projects`, `/bonzaiwork/routines`) en zet routines,
   verbruik en metadata op de server dan aan.
5. Werkstroom D (meetings), achter een eigen feature-flag (eigen registry, zodat `registry.ts` niet
   gepatcht hoeft te worden).
