# De eerste start: plan zoals gebouwd

Hoe de poort, het welkomscherm en de eerste start gebouwd zijn. Wat ze doen en waarom, staat in [spec.md](spec.md); de
nummers `US-…`, `FR-…`, `NFR-…`, `RG-…`, `BG-…`, `K…` en `OV-…` verwijzen daarheen.

| | |
|---|---|
| **Status** | Gebouwd en live, zonder schakelaar. Wanneer elk onderdeel in `nightly` kwam, is niet vastgesteld. Op macOS en Windows **[NIET GEMETEN]** |
| **Peildatum** | 25 december 2026, code gelezen op `986ab2457` |
| **Bouwdocumenten** | [`to-do/delen-op-verzoek.md`](../../to-do/delen-op-verzoek.md) (§3a en §9), [`delen-op-verzoek-afwijkingen.md`](../../to-do/delen-op-verzoek-afwijkingen.md), [werklijst van fase 7](../../to-do/delen-op-verzoek-fase7/werklijst.md), [`frontend-contract.md`](../../frontend-contract.md) §5.1 (verouderd), [`ui-v3.md`](../../ui-v3.md), [`README.md`](../../README.md) (O1, O3, S3, D1) |
| **Architectuur in de kennisbank** | [`ui-app`](../../kennisbank/knowledge/architectuur/ui-app.md), [`persoonlijke-agent`](../../kennisbank/knowledge/architectuur/persoonlijke-agent.md), [`projectmodel`](../../kennisbank/knowledge/architectuur/projectmodel.md), [`litellm-laag`](../../kennisbank/knowledge/architectuur/litellm-laag.md) |

## Hoe je dit leest

- Verwijzingen naar code noemen het bestand en de naam van een functie of constante, geen regelnummer: regels schuiven.
- Afkortingen voor paden:

  | Afkorting | Pad |
  |---|---|
  | `app/` | `apps/bonzaiwork/src/` |
  | `onboarding/` | `apps/bonzaiwork/src/features/onboarding/` |
  | `projects/` | `apps/bonzaiwork/src/features/projects/` |
  | `live/` | `apps/bonzaiwork/src/backend/live/` |
  | `demo/` | `apps/bonzaiwork/src/backend/demo/` |
  | `scripts/` | `apps/bonzaiwork/scripts/` |
  | `brains/` | `packages/bonzaiwork-brains/src/` |
  | `litellm/` | `packages/bonzaiwork-litellm/src/` |
  | `policy/` | `packages/bonzaiwork-policy/src/` |
  | `server/` | `apps/server/src/` (de OpenWork-server, upstream) |
  | `desktop/` | `apps/desktop/electron/` (de desktopschil van OpenWork, upstream) |

- "Workspace" is in de code een project; ook My agent is een workspace. "Brein" is My agent (`kind: "personal"`) of
  teamkennis (`kind: "shared"`).
- "Stand" zonder meer is de stand van de key: `user` of `workspace`.
- `<state>` is de map met gegevens van de server; zie [my-agent-opslag](../my-agent-opslag/spec.md).
- "Afgeleid" betekent: het volgt uit de code, maar is niet in een draaiende app gezien en heeft geen test.
- De AI speelt hier geen rol. Er zijn dus geen hulpmiddelen en geen namen in de engine.

## 1. Samenvatting

De eerste start zit bijna helemaal in de app. De server levert losse routes: een key koppelen, een workspace maken, My agent
registreren en een projectmap maken. De app zet die in de goede volgorde en vraagt bij elke stap wat er al is. Er is geen
route "eerste start" en geen opgeslagen voortgang.

- **De poort** is een pure functie, `needsFirstStart` (`onboarding/gate.ts`), plus de key-regel en het heen en weer sturen in
  `App` (`app/app.tsx`).
- **Het welkomscherm** is `Onboarding` (`onboarding/onboarding.tsx`): één formulier uit onderdelen die het deelt met
  "New project" (`projects/project-form.tsx`).
- **De volgorde** staat in `useFirstStart` en `ensurePersonalBrain` (`onboarding/first-start.ts`) en in `create` van
  `useProjectDraft` (`projects/project-form.tsx`).
- **De hoofdmap** komt uit `resolveDefaultFolder` (`live/default-folder.ts`). Alleen de app kent die regel; de server krijgt
  een volledig pad.
- **Het verversen is een deel van de werking.** De poort kijkt naar de lijsten in de cache van de app. Die lijsten worden pas
  ververst als de key geaccepteerd is; daardoor blijft het scherm staan zolang er nog iets mis kan gaan.

## 2. Technische context

| Onderwerp | Hoe |
|---|---|
| Taal en runtime | TypeScript. De app is React met Vite (`^6.4.4`) in Electron; Node `>=24.22.1 <25` om te bouwen |
| Afhankelijkheden van de app | TanStack Query (`^5.96.2`) voor status, projecten en breinen; Zustand (`^5.0.12`) voor het laatst gebruikte project; Base UI (`^1.4.1`) voor starters, uitklaprij en keuzegroepen; Tailwind (`^4.3.3`); `lucide-react` voor iconen |
| Gedeelde regels | `@bonzaiwork/policy`: `PERSONAL_PROJECT_NAME`, `PROJECTS_FOLDER`, `projectFolderName`, `PROJECT_FOLDER_NAME_MAX` |
| Server | De OpenWork-server met de hooks van BonzaiWork (`brains/`, `litellm/`), in het proces van de desktop-app |
| Desktop | De brug `window.__OPENWORK_ELECTRON__`: `openworkServerInfo`, `openworkServerRestart`, `__homeDir` |
| Opslag | Mappen en bestanden in de hoofdmap, en `localStorage` in de app (§5) |
| Engine | Niet nodig voor het formulier zelf. Wel nodig voor de eerste sessie |
| Testen | Vitest (`^5.0.5`) met `happy-dom` (`21.0.4`) voor de app, Bun voor de pakketten, `playwright-core` (`1.63.0`) voor de smoketest |
| Platformen | macOS, Windows, Linux. Alleen Linux wordt automatisch doorlopen |

## 3. Toets aan de harde eisen

De eisen staan in [`harde-eisen.md`](../../kennisbank/knowledge/eisen/harde-eisen.md), de gouden regel in
[`gouden-regel.md`](../../kennisbank/knowledge/eisen/gouden-regel.md).

| Eis | Hoe de eerste start eraan voldoet |
|---|---|
| **E1** Zelfstandige app | De gebruiker heeft een naam en een key nodig, geen ander programma. Git voor de geschiedenis van My agent zit in de app |
| **E2** Eigen UI | Alles staat in `apps/bonzaiwork`. Het welkomscherm van OpenWork wordt niet gebruikt |
| **E3** Upstream mergebaar | Dit onderwerp wijzigt geen upstream-bestand. De workspace "OpenWork Chat" van de schil wordt in de app verborgen, niet in upstream weggehaald |
| **E4** Alleen LiteLLM | Het scherm vraagt één soort key en noemt geen andere aanbieder |
| **E5** Virtual keys | De key gaat van het veld naar de server en wordt daar bewaard; zie [litellm-en-keys](../litellm-en-keys/plan.md) |
| **E6** Geen OpenWork-cloud | De smoketest stuurt al het verkeer door een proxy die niets doorlaat, en faalt bij een verzoek naar `*.openworklabs.com` |
| **E7** Geen code uit `/ee` | Er wordt niets uit `/ee` geïmporteerd |
| Gouden regel: importeren, niet aanpassen | Nieuwe code in eigen mappen. `POST /workspaces/local` van upstream wordt gebruikt zoals hij is |
| `AGENTS.md`: zichtbaar gedrag achter een schakelaar | **Afgeweken.** My agent is verplicht zonder schakelaar (`V7`: er waren geen gebruikers) en de schermen zijn in één keer vervangen (V2-1, later V3-1). Terug kan alleen met een andere release |

## 4. Architectuur

### 4.1 Onderdelen en wie wat aanroept

```
main.tsx ── createBackend (backend/select.ts)
              ├─ live: resolveConnection ─► desktop: openworkServerInfo / openworkServerRestart
              │        probe ×n ─────────► server: GET /bonzaiwork/brains (één keer)
              └─ demo: createDemoBackend(readDemoOptions)
     │
     ▼
App (app.tsx) ── useStatus, useProjects, useBrains, capabilities.brains
     │
     ├─ laden ──────────► ShellSkeleton
     ├─ status mislukt ─► Unavailable
     ├─ gated ──────────► Onboarding ── useFirstStart ── ensurePersonalBrain ─┐
     │  (needsFirstStart,      │              └─ useProjectDraft.create ──────┤
     │   needsUserKey)         ├─ NameField ── LookTile (look.ts)             ▼
     │                         ├─ StarterField ── STARTERS             backend.keys / projects / brains
     │                         └─ KeyField ── SecretInput                     │ HTTP, host-token
     └─ anders ─────────► AppShell + Page                                     ▼
                                                    litellm/  PUT /bonzaiwork/keys/…
                                                    server/   POST /workspaces/local
                                                    brains/   PUT /bonzaiwork/brains/:id
                                                              POST /bonzaiwork/brains/project-folder
```

### 4.2 De volgorde

```mermaid
sequenceDiagram
  participant G as Gebruiker
  participant F as Formulier
  participant D as Desktop
  participant S as Server
  G->>F: naam, starter, key, "Create project"
  opt stand user, key getypt
    F->>S: PUT /bonzaiwork/keys/user
    S-->>F: status (gaat in de cache)
  end
  F->>S: GET /bonzaiwork/brains (is er een My agent?)
  opt geen My agent
    F->>S: projectenlijst (is er een project "Mijn agent"?)
    opt ook niet
      F->>D: __homeDir (alleen als geen project de map verraadt)
      F->>S: POST /workspaces/local (…/BonzaiWork/Mijn agent)
    end
    F->>S: PUT /bonzaiwork/brains/<id> {kind: personal}
  end
  opt project nog niet gemaakt in dit scherm
    F->>S: POST /bonzaiwork/brains/project-folder
    F->>S: POST /workspaces/local (het teruggegeven pad)
  end
  opt stand workspace
    F->>S: PUT /bonzaiwork/keys/workspace/<project>
    F->>S: PUT /bonzaiwork/keys/workspace/<My agent>
  end
  F->>F: ververs projecten en status, daarna breinen
  F->>G: #/p/<project>, cursor in de composer
```

### 4.3 Waar de poort haar gegevens vandaan haalt

| Gegeven | Bron | Wie het bijwerkt tijdens de eerste start |
|---|---|---|
| `status.keyMode`, `status.user.hasKey` | querysleutel `["status"]` | `create`, met het antwoord van `linkUser` of `linkProject` (`setQueryData`), en aan het eind |
| Projecten | querysleutel `["projects"]` | `create`, pas na de key |
| Breinen | querysleutel `["brains"]` | `useFirstStart`, als laatste. Daarnaast elke 10 seconden vanzelf (`BG-03`) |
| `brainsOn` | `backend.capabilities.brains` | Niets: één keer bepaald bij het starten |

`ensurePersonalBrain` leest nooit uit de cache maar vraagt de backend zelf. Dat moet: `useProjects` toont My agent onder de naam
"My agent", terwijl de herkenning van een half gemaakte My agent op de opgeslagen naam `Mijn agent` rust.

## 5. Opslag en schijfindeling

### 5.1 Op schijf

```
<thuismap>/
├─ OpenWork Chat/                     door de desktopschil van OpenWork gemaakt; de app verbergt deze workspace
└─ BonzaiWork/                        de hoofdmap
   └─ Mijn agent/                     PERSONAL_PROJECT_NAME; inhoud uit het sjabloon (zie my-agent)
      ├─ AGENTS.md, SOUL.md, USER.md, _system/, HARNESS/, 00 Inbox/ … 31 People/
      ├─ _system/Index.md             krijgt "- [[<map>]]" onder "## Projects"
      └─ 10 Projects/                 PROJECTS_FOLDER
         └─ <map>/                    het eerste project
            ├─ <map>.md               de hub, uit _system/templates/Project.md
            └─ AGENTS.md              alleen als een starter instructies meegaf
<state>/
├─ brains.json                        My agent als geregistreerd brein
├─ brains.json.laatste-goede          de laatste goede kopie
└─ history/<workspace-id>.git         de geschiedenis van My agent, buiten de map zelf
```

De regel in `brains.json` waarmee My agent begint (`BrainRecord`, `brains/sync.ts`; volledige beschrijving in
[my-agent-opslag](../my-agent-opslag/plan.md), §5.2):

```json
{
  "id": "<workspace-id>",
  "kind": "personal",
  "path": "/home/<gebruiker>/BonzaiWork/Mijn agent",
  "gitDir": "<state>/history/<workspace-id>.git",
  "remote": null,
  "branch": "main",
  "lastSyncedRemote": null,
  "lastSyncAt": null,
  "gitConfig": null
}
```

`BrainSync.initLocal` maakt deze regel en vult `gitConfig` meteen daarna met de git-configuratie die BonzaiWork verwacht
(`rememberConfig`). Het bestand zelf heeft de vorm
`{ version: 1, author, brains, reads }`.

`AGENTS.md` van een project met de starter "Quotes" (instructies met regeleinden, en één regeleinde aan het eind):

```
This project is about quotes and price proposals for clients.
Write in a professional tone and address the reader informally. Name amounts excluding VAT and round to whole euros.
Save each quote as its own Markdown file with the client name and date in the file name.
```

De instructies van de andere starters staan letterlijk in `app/copy/starters.ts` en in [projecten](../projecten/spec.md)
(FR-052).

### 5.2 In de app (`localStorage`)

| Sleutel | Inhoud | Wie |
|---|---|---|
| `bonzaiwork.lastProject` | Het id van het laatst gebruikte project, als tekst | `rememberProject` in `app/features/shell/ui-store.ts` |
| `bonzaiwork.meta.v1.<host>` | Per project-id een `ProjectMeta`: `description`, `color`, `icon`, `pinned`, `archivedAt`, `client`, en meer. `<host>` is adres en poort van de server | `deviceMetaStore` in `live/meta.ts`. Live geldt altijd deze vorm: de route `/bonzaiwork/projects` bestaat op geen server. Zie [projecten](../projecten/spec.md) |
| `bonzaiwork.theme` | `light`, `dark`, of niets | Gelezen door het script in `apps/bonzaiwork/index.html` vóór de eerste weergave |
| `bonzaiwork.moved-to-auto.v1` | Lijst van project-ids | `moveToAutoOnce` in `live/index.ts`; zie [modellen](../modellen/spec.md) |
| `bonzaiwork.demo.v8.<leeg of vol>.<user of workspace>` | De hele stand van de demo, `version: 11` | `createDemoBackend` in `demo/index.ts` |

Voorbeeld van het uiterlijk van My agent na de eerste start: `{"<id>": {"color": "violet", "icon": "lightbulb", …}}`. Schrijven
naar `localStorage` gooit nooit een fout (`app/lib/storage.ts`); lukt het niet, dan is alleen het uiterlijk weg.

### 5.3 Alleen in het geheugen

| Wat | Waar | Vorm | Hoe lang |
|---|---|---|---|
| Het onthouden adres | `bounced` (ref) in `App` | `Route` of `null` | Tot de poort open is of de app herlaadt |
| Het gemaakte project zonder key | `created` (ref) in `useProjectDraft` | `Project` of `null` | Tot de key lukt of het scherm verdwijnt |
| Eén loop tegelijk | `running` (ref) in `useFirstStart` | `boolean` | Tijdens de loop |
| Het formulier | `useState` in `useProjectDraft` | `name`, `starter`, `chosenLook` (`null` = automatisch), `instructions`, `error`, `busy` | Zolang het scherm open is |
| De key | Het invoerveld zelf (`SecretInput`), niet in React | tekst | Tot `take()` |

De voortgang wordt bewust niet bewaard. Na herladen bepaalt de server waar het verdergaat (FR-055).

## 6. Levensloop

### 6.1 Van opstarten tot het eerste scherm

1. **Het skelet zonder script.** `apps/bonzaiwork/index.html` bevat de opmaak van `ShellSkeleton` al, met `aria-busy="true"` en
   `aria-label="Connecting to Bonzai"`. Een kort script zet daarvóór `data-theme` op de pagina.
2. **De backend kiezen** (`createBackend`, `app/backend/select.ts`). Live als `window.__OPENWORK_ELECTRON__` bestaat, of in
   ontwikkeling met `?server=…&token=…[&hostToken=…]`. Anders de demo.
3. **De server zoeken** (`resolveConnection`, `live/index.ts`). In de desktop-app hoogstens 20 pogingen om
   `openworkServerInfo` te lezen, met 500 ms ertussen. Na de eerste mislukking één keer `openworkServerRestart` met
   `diagnosticsCause: "bonzaiwork-startup"`.
4. **Vragen wat de server kan** (`createLiveBackend`). `capabilities.brains` is `probe(connection, "/bonzaiwork/brains")`,
   samen met de andere proeven, één keer. `probe` (`live/http.ts`) zegt "ja" bij een geslaagd antwoord en bij elke foutstatus
   behalve 404, 405 en `503 starting`, en "nee" bij 404, 405, een netwerkfout of een time-out na 5 seconden. Er is één poging.

   Ook `503 starting` wordt "nee", en dat is een fout in de volgorde (afgeleid). `request` roept dan `whenStarting` aan, dus
   `engineReady`. Die leest `engineFailure`, een `let` die verderop in `createLiveBackend` staat en tijdens de proeven nog niet
   bestaat: een ReferenceError. `probe` geeft voor alles wat geen `BackendError` is `false`. Krijgt een van de twee
   vragen naar `…/capabilities` een `503 starting`, dan geldt om dezelfde reden haar terugval: uit. Bij een herbouw: zet de
   gereedheidslogica klaar vóór deze vragen (`BG-05`, §15.3).
5. **React begint** pas als stap 2 tot en met 4 klaar zijn. Tot dan staat het skelet uit stap 1 er. Mislukt stap 3, dan zet
   `main.tsx` alleen de zin van de fout in de pagina (`root.textContent`), zonder knop (`BG-09`).
6. **`App` beslist**, in deze volgorde:
   1. `status.isLoading`, projecten laden zonder gegevens, of (met `capabilities.brains`) breinen laden zonder gegevens: `ShellSkeleton`;
   2. `status.isError`: `Unavailable` met "Retry", dat `status.refetch()` aanroept;
   3. `gated`: `Onboarding`, een eigen chunk, met `ShellSkeleton` zolang die laadt;
   4. anders: `AppShell` met de pagina.

   Een mislukte lijst van projecten of breinen heeft hier geen eigen scherm. De poort zegt dan "nee" en de app opent.
   Dat geldt ook voor een nieuwe gebruiker (`BG-14`).

Twee storingen aan de kant van de server die hierop lijken, lopen anders (afgeleid):

- **`start` van `brains/server-hooks.ts` mislukt voordat het git-object bestaat**, bijvoorbeeld omdat de map voor git in
  `<state>` niet te maken is. De server logt "Brains failed to start" en de routes van `brains/` die op het starten wachten, geven
  meteen `503 starting`. De proef leest dat als "nee", dus `capabilities.brains` is uit en het welkomscherm zegt dat de server My
  agent niet kan maken. `start` loopt pas weer als de server opnieuw start; "Retry" herlaadt alleen de pagina.
- **Alleen het programma git ontbreekt.** `createGit` start git niet, dus de server start gewoon en de lijsten werken. Pas
  `git init` in `BrainSync.initLocal` mislukt, bij het registreren van My agent. De fout staat dan boven de knop.

### 6.2 De poort

```
needsUserKey = status.keyMode is "user" en status.user.hasKey is niet waar
firstRun     = needsFirstStart({ brains, projects, brainsOn })
gated        = status bekend EN (needsUserKey OF (firstRun EN needsOnboarding(route)))

needsFirstStart:
  projects onbekend        → nee
  brainsOn is uit          → ja bij nul projecten, anders nee
  brains onbekend          → nee
  geen brein "personal"    → ja
  elk project is My agent  → ja      (ook als de lijst van projecten leeg is)
  anders                   → nee
```

`needsOnboarding` is waar voor de routes `home`, `tasks`, `recordings`, `recording`, `sessions`, `new-session`, `projects`,
`routines`, `settings`, `brain` en `onboarding`. Voor `#/p/…` en `not-found` is het onwaar.

Het heen en weer sturen staat in een effect van `App`, dat pas iets doet als de status bekend is:

1. Poort dicht en het adres is niet `#/welkom`: bewaar de route in `bounced` als er een project in zit (`routeProjectId`, dus
   ook `#/nieuw/<id>`), anders `null`. Ga met `replace` naar `#/welkom`.
2. Poort open en het adres is `#/welkom`: lees `window.location.hash` opnieuw. Is het nog steeds `#/welkom`, ga dan met
   `replace` naar `bounced`, anders naar `#/`.
3. Poort open: `bounced` leegmaken.

Het opnieuw lezen in stap 2 is nodig omdat `begin` het nieuwe project al geopend kan hebben tussen het tekenen en het effect.
`navigate` met `replace` vervangt ook de plek in de eigen stapel van terug en vooruit (`record` in `app/lib/router.ts`).

Is de poort open en het adres nog `#/welkom`, dan tekent `Page` Voor jou (`HomePage`) binnen de gewone shell, tot het effect
gelopen heeft. `#/welkom` heeft in de open app geen eigen pagina.

### 6.3 "Create project", stap voor stap

`Onboarding.begin` → `useFirstStart.begin` → `run` → `useProjectDraft.create`.

1. `running` staat al: geef `null` terug. Zo niet: zet het aan, en aan het eind altijd weer uit.
2. Naam leeg na `trim()`: fout bij `name`, cursor in de naam, klaar.
3. Key gevraagd en verplicht, maar leeg of alleen spaties (`SecretInput.has()`): fout bij `key`, cursor in de key, klaar.
4. `busy` aan, oude fout weg.
5. Stand `user` en een key getypt: `backend.keys.linkUser(takeKey())`. Het antwoord gaat met `setQueryData` in `["status"]`.
   Daardoor wordt `asksKey` onwaar en verdwijnt het keyveld terwijl de rest nog loopt.
   Mislukt dit, dan fout via `errorFor` en klaar. Er is dan nog niets gemaakt.
6. `before()`, hier `ensurePersonalBrain(backend, startModel(status.data, null))`. Het geeft `[<id van My agent>]` terug:
   1. `brains.list()`: is er een brein met `kind: "personal"`, geef zijn project-id en stop;
   2. `projects.list()`: zoek een project met precies de naam `Mijn agent`, `archivedAt === null`, dat nog geen brein is;
   3. niets gevonden: `projects.createPersonal({ name: "Mijn agent", color: "violet", icon: "lightbulb", defaultModel })`;
   4. `brains.register(id)`;
   5. een `folder_required` in stap 3 of 4 wordt een nieuwe `BackendError` met dezelfde code en de zin
      `copy.onboarding.noFolder`.
7. Is `created` leeg: `projects.create(…)` met naam, `description: null`, kleur en icoon, instructies van de starter of `null`,
   `defaultModel: startModel(status.data, null)`, `client: null`, `visibility: "private"`. Bewaar het resultaat in `created`.
8. Stand `workspace` en een key getypt: haal de key uit het veld en roep `keys.linkProject` aan voor het project en daarna voor
   My agent, één voor één. Mislukt er een, dan fout via `errorFor` en klaar. `created` blijft staan, en de lijsten worden
   **niet** ververst.
9. Ververs `["projects"]` en `["status"]` en wacht daarop. Maak `created` leeg.
10. `useFirstStart` ververst `["brains"]` en wacht daarop. Nu gaat de poort open.
11. `Onboarding`: `rememberProject(id)`, `navigate` met `replace` naar `#/p/<id>`, `focusComposerWhenReady()`.
12. `busy` gaat in alle gevallen uit (`finally`).

`status.data` is in stap 6 en 7 de stand van het moment waarop de knop getekend werd. Bij een echte eerste start waren er toen
nog geen modellen, dus gaan My agent en het project met `defaultModel: null` weg, ook in `user`, waar de key dan al gekoppeld is.
`projects.list` kijkt daarna één keer per project en apparaat (`moveToAutoOnce`), zodra de key van het project modellen biedt.
Heeft het project geen standaardmodel en zijn de vier Bonzai-modellen erbij (`autoChoice`), dan wordt Auto · Executor het
standaardmodel; mislukt dat bewaren, dan probeert de volgende lijst het opnieuw. Zijn ze er niet alle vier, dan blijft een
project zonder standaardmodel zo, komt het id in `bonzaiwork.moved-to-auto.v1` en wordt er niet opnieuw gekeken (afgeleid; zie
[modellen](../modellen/spec.md)).

Bij een volgende klik in `user`, of met een al gekoppelde key, geeft `startModel` wel een model mee: `linkUser` zette de nieuwe
status in de cache, dus de volgende weergave kent de modellen. De volgorde is `autoChoice`, dan `status.defaultModel` als de key
dat model biedt, dan het eerste model (afgeleid).

### 6.4 My agent maken (live)

1. `projects.createPersonal` (`live/index.ts`): maak een mapnaam met `projectFolderName`. De hoofdmap komt uit
   `defaultFolder()`, dat de paden van de bekende projecten en `homeDirectory` aan `resolveDefaultFolder` geeft:

   | Volgorde | Regel | Voorbeeld |
   |---|---|---|
   | 1 | Een bekend pad past op `^(.*[\\/]BonzaiWork)[\\/][^\\/]+[\\/]?$`: neem die map `BonzaiWork` | `/data/BonzaiWork/Los` geeft `/data/BonzaiWork` |
   | 2 | Een bekend pad begint met `/Users/<x>`, `/home/<x>` of `<letter>:\Users\<x>` (`HOME_RE`): die map plus `BonzaiWork` | `C:\Users\<x>\Documenten\Los` geeft `C:\Users\<x>\BonzaiWork` |
   | 3 | De thuismap van de desktop (`__homeDir`, dat is `os.homedir()`) plus `BonzaiWork` | `/home/<x>/BonzaiWork` |
   | 4 | Niets bekend | `folder_required` (400) |

   `OpenWork Chat` telt niet als bekend project, omdat `listWorkspaces` die map al weglaat. Bij een echte eerste start geldt dus
   regel 3, niet regel 2. Wie dat anders bouwt, leest de thuismap uit het pad van die map, en dat mislukt op een systeem waar de
   thuismap niet onder `/home`, `/Users` of `<letter>:\Users` staat.

   Het scheidingsteken is een backslash als de thuismap er een heeft, anders een schuine streep.
2. `createWorkspaceAt`: `POST /workspaces/local` op `<hoofdmap>/Mijn agent`. De app plakt hier altijd een schuine streep
   tussen, ook op Windows; de server maakt er met `resolve` een pad van het systeem van. Dan `GET /workspaces`, het uiterlijk
   bewaren (`meta.patch`), het standaardmodel zetten als er een is (mislukken wordt genegeerd) en het project teruglezen.
3. `brains.register` → `PUT /bonzaiwork/brains/<id>`. De server (`register` in `brains/server-hooks.ts`):
   1. alleen-lezen, een verkeerde body of een onbekende workspace: weigeren;
   2. is dit al My agent: alleen de status teruggeven (200). Is er een andere My agent: `personal_exists`;
   3. `BrainSync.initLocal`: de map maken als ze er niet is, de geschiedenis aanmaken in `<state>/history/<id>.git` als die er
      nog niet is, en de uitsluitingen en kenmerken schrijven;
   4. `applyTemplate(path, "personal")`: het sjabloon, alleen wat ontbreekt. Een bestaande `AGENTS.md` blijft en krijgt de
      router eronder;
   5. in `brains.json` zetten (`registry.upsert`) en starten (`activate`);
   6. vastleggen (`sync.share`), tenzij er een sessie in schrijft;
   7. de regels en de vaste context van de engine verversen.

De server maakt My agent nooit uit zichzelf. Bij het starten opent hij alleen wat in `brains.json` staat. Is de map van een
bekende My agent leeg op `10 Projects` en verborgen bestanden na, dan zet `beginAgainWhenGone` het sjabloon terug; zie
[my-agent](../my-agent/spec.md).

### 6.5 Het eerste project maken (live)

1. `projects.create`: zonder `capabilities.brains` meteen `unsupported` (501).
2. `POST /bonzaiwork/brains/project-folder`. `makeProjectFolder` (`brains/project-folder.ts`) werkt één aanvraag tegelijk af:
   mapnaam bepalen, weigeren als hij gelijk is aan de map van My agent of als er al een workspace op staat, de map maken, en
   daarna alleen toevoegen wat ontbreekt: de hub, de regel in de Index en `AGENTS.md`. De server legt dat vast als eigen
   wijziging. Bestaat de map al zonder workspace erop, dan wordt ze hergebruikt met haar eigen schrijfwijze
   (`existing?.name ?? named.folderName`), en gaan `instructions` verloren als er al een `AGENTS.md` staat (`RG-17`). Een bestand
   of koppeling met die naam geeft `project_exists`.
3. `createWorkspaceAt` op het pad dat de server teruggaf.

De regels staan in [projecten](../projecten/spec.md).

### 6.6 Wat er na elke fout al staat

| Mislukt bij | Bestaat al | De volgende klik begint bij | De key |
|---|---|---|---|
| Lege naam of key | niets | het begin | nog in het veld |
| `linkUser` | niets | het begin | veld leeg |
| `createPersonal` vóór `POST` | niets (in `user`: de key) | My agent maken | `workspace`: nog in het veld; `user`: gekoppeld, geen veld meer |
| `createPersonal` na `POST` | workspace `Mijn agent`, misschien zonder uiterlijk | registreren | idem |
| `register` | workspace `Mijn agent` | registreren | idem |
| `project-folder` | My agent | de projectmap maken | idem |
| `createWorkspaceAt` vóór of tijdens `POST` | My agent en de projectmap | de projectmap; de server vult alleen aan | idem |
| `createWorkspaceAt` na `POST` | My agent en het project | `project_exists`: deze poging loopt vast (`BG-04`) | idem |
| `linkProject` | My agent en het project | alleen koppelen, op allebei | veld leeg |
| `linkProject`, daarna herladen | My agent en het project, zonder key | niets: de poort is open (`BG-01`) | weg |

Een verzoek dat `503 starting` of `503 engine_v2_preview_not_running` krijgt, wacht eerst op `engineReady()` en probeert het
hoogstens twee keer opnieuw (`request` in `live/http.ts`). Wat de gebruiker daarna ziet (afgeleid):

| Wat er gebeurt | Code | Zin |
|---|---|---|
| De hooks zijn na 30 seconden nog niet gestart. De app breekt haar verzoek ook na 30.000 ms af (`attemptRequest`) en begon eerder te tellen, dus zij is eerst. `network` wordt niet herhaald | `network` | "The local server is not reachable. Check that Bonzai is still running." |
| De server geeft 503 en `waitForEngine` geeft op. Tot `retryEngine()` faalt elk volgend 503-verzoek meteen met dezelfde fout; het welkomscherm heeft geen knop die dat aanroept (die staat in de shell) | `engine_failed` | "Bonzai could not start. Close Bonzai and open it again." |
| De server geeft drie keer meteen 503 terwijl de engine draait | `starting` | "Bonzai is still starting. Try again in 30 seconds." |

De tweede en derde rij komen bij de eerste start naar verwachting niet voor. De knop is alleen aan als de proef op
`/bonzaiwork/brains` slaagde; dan zijn de hooks gestart en bestaat het git-object, en geeft geen route van `brains/` nog
`503 starting`. Bij `litellm/` komt die 503 pas na 30 seconden, en dan is de eerste rij eerder. `503 engine_v2_preview_not_running`
komt van de routes van de engine, die de eerste start niet gebruikt.

`engineReady()` wacht alleen op de engine, niet op de hooks. Draait de engine al, dan volgen de twee herhalingen direct. Voor de
proeven bij het starten werkt dit wachten niet (§6.1, stap 4).

### 6.7 Een onleesbare `brains.json`

1. `load` (`brains/registry.ts`) zet het bestand opzij en leest `brains.json.laatste-goede`. Lukt dat, dan is de melding
   `restored` en blijft de poort open.
2. Lukt dat niet, dan is de lijst leeg en meldt `GET /bonzaiwork/brains`: `storage: [{ file: "brains.json", code: "lost" }]`.
3. De poort gaat dicht, want er is geen brein `personal`. `Onboarding` ziet de code in `useBrainStorage()` en toont
   `problemCopy.storage.lost`.
4. Lukt opzij zetten ook niet (`kept.kind` is `stuck`), dan is de code `not_saved`, met of zonder goede kopie. De laatste goede
   versie wordt gebruikt als ze er is, en `brains.json` wordt tot de volgende start niet meer geschreven (`writable` is
   `false`). Is er geen goede versie, dan gaat de poort dicht en toont het welkomscherm geen eigen melding (`RG-19`).
5. Een nieuwe klik vindt het project `Mijn agent` en registreert het. Het id van de workspace volgt uit het pad en is dus
   hetzelfde, zodat ook de geschiedenis in `<state>/history/<id>.git` weer gebruikt wordt (afgeleid).

`storageAttention` (`app/backend/types.ts`) laat `lost` weg op Voor jou, omdat dit scherm het al zegt.

### 6.8 De cursor in de composer

`focusComposerWhenReady(12)`: stopt meteen zonder `(pointer: fine)`. Wacht 120 ms en kijkt dan elke 150 ms of
`[data-testid="composer-input"]` bestaat, hoogstens 12 keer. Is het er, dan stuurt het de gebeurtenis `FOCUS_COMPOSER_EVENT`. De
projecthome zet de cursor bij aankomst ook zelf, tenzij er een kaart van dat project wacht (`app/features/chat/project-home.tsx`).

## 7. Contracten

### 7.1 Wie mag wat

| Niveau | Wat het betekent |
|---|---|
| Client | Header `Authorization: Bearer <token>` |
| Host | Daarbij de header `X-OpenWork-Host-Token`. Heeft de app dat token niet, dan geeft `headers` in `live/http.ts` zelf al `read_only` (403) en gaat er niets naar de server |

`AppStatus.readOnly` is live precies "er is geen host-token" (`fetchStatus`).

De routes van `brains/` en `litellm/` wachten hoogstens 30 seconden tot hun hooks gestart zijn (`whenStarted`), en geven anders
`503 starting`. De app breekt een gewoon verzoek ook na 30.000 ms af en begint eerder te tellen; in de praktijk ziet zij bij een
trage start dus `network` en niet `503 starting` (afgeleid, §6.6). Bij `brains/` geeft elke route die geen `GET` is op een alleen-lezen server `403 read_only` (`writable`). Fouten
hebben de vorm `{ code, message }`.

### 7.2 Routes, in volgorde van gebruik

| Route | Wie | Invoer | Uitvoer | Fouten |
|---|---|---|---|---|
| `GET /bonzaiwork/brains` | client | – | `{ brains: [{ workspaceId, path, status, link }], storage: [{ file, code }] }` | `503 starting` |
| `GET /bonzaiwork/status` | client | – | `{ provider, litellmBaseUrl, keyMode, keyStorePersistent, user: { hasKey, keyHint, models }, workspaces: [{ id, hasKey, keyHint, models }], models, defaultModel, preferredModels, lastError }` | `503 starting` |
| `GET /workspaces` (upstream) | client | – | `{ items: [{ id, name, displayName, path, workspaceType }] }` (de velden die de app leest) | – |
| `PUT /bonzaiwork/keys/user` | host | `{ key }`: 8 tot 512 tekens zonder witruimte, body hoogstens 4096 tekens | als `status` | `400 invalid_key`, `400 key_rejected`, `502 litellm_unreachable`, `403 read_only`, `503 starting` |
| `POST /workspaces/local` (upstream) | host | `{ folderPath, name, preset: "starter" }` | `201 { activeId, workspaces, persisted }` | `400 invalid_payload` zonder pad; geweigerd op een alleen-lezen server |
| `PUT /bonzaiwork/brains/:workspaceId` | host | `{ kind: "personal" }` | `{ workspaceId, status }` | `400 invalid_body`, `403 read_only`, `404 workspace_not_found`, `409 personal_exists`, `503 starting`; met teamkennis uit ook `503 team_context_blocked` en een weigering voor een project met een registratie als teamkennis |
| `POST /bonzaiwork/brains/project-folder` | host | `{ name, description, instructions }` | `{ folderPath }` | `400 invalid_body`, `400 invalid_name`, `400 name_too_long`, `409 project_exists`, `409 personal_missing`, `403 read_only`, `503 starting` |
| `PUT /workspace/:id/default-model` (upstream) | client | `{ model: { providerID, modelID, variant? } }` | – | De app negeert een fout |
| `PUT /bonzaiwork/keys/workspace/:workspaceId` | host | `{ key }` | als `status` | als bij `keys/user`, en `404 workspace_not_found` |

De routes voor de key staan volledig in [litellm-en-keys](../litellm-en-keys/plan.md), die voor de projectmap in
[projecten](../projecten/spec.md).

Voorbeelden:

```
POST /workspaces/local
{ "folderPath": "/home/<gebruiker>/BonzaiWork/Mijn agent", "name": "Mijn agent", "preset": "starter" }

POST /bonzaiwork/brains/project-folder
{ "name": "Quotes 2026", "description": null, "instructions": "This project is about quotes…" }
→ { "folderPath": "/home/<gebruiker>/BonzaiWork/Mijn agent/10 Projects/Quotes 2026" }
```

### 7.3 Methoden van de backend-interface (`app/backend/types.ts`)

| Methode | Belofte |
|---|---|
| `capabilities.brains` | Kent deze server My agent en teamkennis |
| `status(): Promise<AppStatus>` | `litellmBaseUrl`, `keyMode`, `keyStorePersistent`, `user`, `models`, `defaultModel`, `preferredModels`, `readOnly` |
| `keys.linkUser(key)`, `keys.linkProject(projectId, key)` | Controleren, bewaren en de nieuwe `AppStatus` teruggeven |
| `projects.list(): Promise<Project[]>` | Alle projecten met hun opgeslagen naam, zonder "OpenWork Chat" |
| `projects.create(input: NewProjectInput)` | Een map in `10 Projects/` van My agent. Fouten: `invalid_name`, `name_too_long`, `project_exists`, `personal_missing`, `unsupported` |
| `projects.createPersonal(input: NewPersonalInput)` | Alleen de eerste start: de workspace van My agent op `<hoofdmap>/<naam>`. Registreert hem niet. Fouten: `invalid_name`, `folder_required` |
| `brains.list(): Promise<BrainList>` | `{ brains, storage }` |
| `brains.register(projectId)` | Maakt van dit project My agent. Nog eens voor dezelfde: geen verschil |

```ts
type NewProjectInput = {
  name: string; description: string | null; color: ProjectColor; icon: ProjectIcon;
  instructions: string | null; defaultModel: ModelChoice | null;
  client?: string | null; visibility?: "private" | "team";
};
type NewPersonalInput = Pick<NewProjectInput, "name" | "color" | "icon" | "defaultModel">;
```

### 7.4 Het formulier (`useProjectDraft`)

| Onderdeel | Contract |
|---|---|
| `create({ requireKey, before? })` | Geeft het project, of `null` nadat er een fout bij een veld staat. `before` mag meer dan één keer draaien en geeft de ids van andere projecten die dezelfde key krijgen (alleen in `workspace`) |
| `asksKey` | `workspace`: altijd. `user`: zolang `status.user.hasKey` niet waar is |
| `look` | `chosenLook`, anders het uiterlijk van de starter, anders `suggestLook(name)` |
| `chooseStarter(id)` | Zet de starter. De naam volgt als hij leeg is of gelijk aan de naam van de vorige starter. De instructies volgen zolang de gebruiker ze niet zelf wijzigde. Een fout onder de naam blijft staan (`BG-15`) |
| `error` | `{ field: "name" \| "key" \| "form", message }` of `null` |
| `reset`, `abandon`, `setInstructions`, `setClient`, `setVisibility` | Alleen voor "New project". Op het welkomscherm vult `chooseStarter` de `instructions`; `client` blijft leeg en `visibility` `private` |

`errorFor(failure)` kiest het veld en de zin:

| Code | Veld | Zin uit |
|---|---|---|
| `invalid_name`, `name_too_long`, `project_exists` | `name` | de fout zelf (`SCREEN_SENTENCES` in `app/backend/errors.ts`) |
| `key_rejected` | `key` | `copy.newProject.keyRejected` |
| `invalid_key` | `key` | `copy.newProject.keyRequired` |
| `litellm_unreachable` | `key` | `copy.newProject.keyUnreachable` |
| al het andere | `form` | `errorText`: de zin van de `BackendError`; bij een `TypeError` die van `network`; anders "Something went wrong. Try again." |

### 7.5 `SecretInput` (`app/components/ui/field.tsx`)

`take()` geeft de tekst zoals getypt en maakt het veld leeg; `create` haalt spaties en regeleinden aan de randen weg, en `readKey`
op de server doet dat nog eens. `has()` zegt alleen of er iets staat, en telt alleen spaties als leeg. `focus()` en `clear()` doen
wat ze zeggen.
Enter roept `form.requestSubmit()` aan, ook als de knop uit staat. Het veld heeft `autoComplete="off"`, `autoCapitalize="off"`,
`spellCheck={false}`, `data-1p-ignore` en `data-lpignore`.

### 7.6 Gebeurtenis

`FOCUS_COMPOSER_EVENT` = `bonzaiwork:focus-composer`, op `window` (`app/lib/shortcuts.ts`), zonder gegevens. De pagina met een
composer luistert.

### 7.7 Testids

| Testid | Element | Gebruikt door |
|---|---|---|
| `project-name` | Veld "Name" | smoketest, tests |
| `litellm-key-input` | Veld "Bonzai Key" | smoketest, tests |
| `litellm-key-submit` | Knop "Create project" | smoketest, tests |
| `litellm-server` | Het adres bij "Server"; in de pagina ook als de rij dicht is (`keepMounted`) | smoketest |
| `composer-input`, `composer-send`, `help-menu` | Na de landing | smoketest |
| `chat-messages` | De berichten van de sessie; alleen voor het log bij een fout | smoketest |
| `welcome`, `welcome-lost`, `project-look`, `project-starters` | Formulier, melding, tegel, starters | geen afspraak met de smoketest |

De smoketest leest daarnaast `data-role="assistant"` op een antwoord van de AI (ook een vaste naam, FR-062), het menu-item "Send feedback", de alt-tekst "Bonzai screenshot" en de
paginatitel "Bonzai".

## 8. Achtergrondwerk en tijden

De eerste start heeft geen eigen timer. Deze waarden bepalen het gedrag:

| Wat | Waarde | Naam | Bestand |
|---|---|---|---|
| Vragen wat de server kan | 5.000 ms; één poging per start van de app, zonder herhaling bij `starting` (§6.1, stap 4) | `timeoutMs` in `probe` | `live/http.ts` |
| Server zoeken | 20 keer, 500 ms ertussen; één herstart | `resolveConnection` | `live/index.ts` |
| Een gewoon verzoek | 30.000 ms | standaard in `attemptRequest` | `live/http.ts` |
| Opnieuw bij `starting` | Na `engineReady()`, hoogstens 2 keer; niet bij de proeven van het starten | `request`, `STARTING_CODES` | `live/http.ts` |
| Wachten op de engine | Status elke 1.500 ms (per vraag hoogstens 10.000 ms). Staat engine v2 uit, dan zet de app hem één keer aan (`PUT /experimental/engine-v2-preview` met `{ enabled: true }`). Opgeven met `engine_failed` na 20.000 ms als de engine een `lastError` meldt, anders na 120.000 ms. Een status die niet op te vragen is, telt meteen als mislukt, met die fout. Zie [engine-en-toegang](../engine-en-toegang/plan.md) | `waitForEngine`, `engineReady` | `live/index.ts` |
| Opnieuw zonder die controle | Tot 45.000 ms, met 500, 1.000 en dan steeds 2.000 ms ertussen. In de live backend alleen voor de vragen van `waitForEngine` zelf; elk ander verzoek heeft `whenStarting` | `STARTING_PATIENCE_MS` | `live/http.ts` |
| De server houdt een verzoek vast tot hij gestart is | 30.000 ms | `whenStarted` | `brains/server-hooks.ts`, `litellm/server-hooks.ts` |
| Breinenlijst | Elke 10.000 ms ververst; vers tot 5.000 ms | `useBrainList` | `app/backend/queries.ts` |
| Projecten | Vers tot 15.000 ms; geen interval | `useProjects` | `app/backend/queries.ts` |
| Status | Vers tot 30.000 ms; geen interval | `useStatus` | `app/backend/queries.ts` |
| Een mislukte query | 1 keer opnieuw; en opnieuw bij terugkeer naar het venster als hij niet meer vers is | `QueryClient` | `app/main.tsx` |
| Cursor in de composer | 120 ms, dan hoogstens 12 keer met 150 ms ertussen | `focusComposerWhenReady` | `projects/project-form.tsx` |
| Projectpagina vooraf laden | Bij aanwijzen, aanraken of focus van een projectlink, anders na 10.000 ms | `prefetchProjectPage` | `app/app.tsx` |
| Vertraging in de demo | Lezen 30 tot 60 ms, schrijven 240 tot 480 ms | `latency` | `demo/index.ts` |

De app wacht 5 seconden waar de server een verzoek 30 seconden vasthoudt. Dat verschil is de ene oorzaak van `BG-05`; de
andere is dat `503 starting` bij de proeven als "nee" telt (§6.1, stap 4).
Bij een gewoon verzoek zijn beide 30 seconden, en loopt de klok van de app eerder af (§6.6).

**Grenzen**

| Wat | Waarde | Naam | Bestand |
|---|---|---|---|
| Naam van een project | 80 tekens. In het veld `maxLength`; op de server geteld in codepunten | `PROJECT_FOLDER_NAME_MAX` | `policy/project-folder-name.ts` |
| Key | 8 tot 512 tekens zonder witruimte; body 4096 tekens | `readKey`, `KEY_BODY_LIMIT` | `litellm/server-hooks.ts` |
| Body van een route van de breinen | 64 KiB | `BODY_LIMIT` | `brains/server-hooks.ts` |

## 9. De app

### 9.1 Schermen en onderdelen

| Onderdeel | Bestand | Wat het toont en doet |
|---|---|---|
| Eerste skelet | `apps/bonzaiwork/index.html` | Balk, zijbalk en kaart zonder inhoud, vóór elk script |
| `ShellSkeleton` | `app/app.tsx` | Hetzelfde, vanuit React |
| `Unavailable` | `app/app.tsx` | Merkteken, "The local server is not responding", de zin van de fout, "Retry" |
| `Onboarding` | `onboarding/onboarding.tsx` | Het welkomscherm: één `<form>` (testid `welcome`) in een witte kaart |
| `NameField` | `projects/project-form.tsx` | Label "Name", tegel, veld met `autoFocus`, `size="lg"` |
| `LookTile` | `projects/look-picker.tsx` | Tegel van 48 pixels; opent "Color and icon" met `ColorChoice` en `IconChoice`, elk één radiogroep |
| `StarterField`, `StarterChips` | `projects/project-form.tsx`, `projects/starter-chips.tsx` | "Start with" met vier pillen als `ToggleGroup`; de gekozen pil is donker met een vinkje |
| `KeyField` | `projects/project-form.tsx` | Het keyveld, of niets als `asksKey` onwaar is |
| `Disclosure` | `app/components/ui/disclosure.tsx` | "Technical details", dicht, met `keepMounted` |
| `Locked` | `app/components/ui/misc.tsx` | Slotje met de reden, in neutrale kleur |

De kaart is hoogstens `max-w-lg` breed, met `rounded-window` (16 pixels) op `bg-shell`. De titel is 30 pixels: `text-3xl` en
`text-4xl` zijn in `styles.css` allebei `1.875rem`. Bovenaan staat een strook van 40 pixels met `data-titlebar="strip"`, die in
de desktop-app het venster versleept. De knop is 48 pixels hoog (`h-12`), de velden 44 pixels; het naamveld is op een
aanraakscherm 48 pixels.

### 9.2 Toestanden van het welkomscherm

| Toestand | Voorwaarde | Wat er staat |
|---|---|---|
| Klaar | `canBegin` = niet bezig, niet alleen-lezen, `capabilities.brains` | Knop aan, "Create project" |
| Bezig | `draft.busy` | Velden en starters uit, knop uit met "Creating project…". In `user` verdwijnen het keyveld en "Technical details" tijdens het werk, zodra de key gekoppeld is; de kaart wordt dan lager |
| Fout bij de naam of de key | `error.field` is `name` of `key` | Zin onder het veld met `role="alert"`, het veld `aria-invalid`; bij de key vervangt hij de hint |
| Fout van het formulier | `error.field` is `form` | Zin boven de knop met `role="alert"` |
| Alleen-lezen | `status.readOnly` | Slotje met `copy.settings.readOnly`, knop uit |
| Server zonder My agent | `capabilities.brains` uit | Slotje met `copy.onboarding.noBrains`, "Retry" (`window.location.reload()`), knop uit |
| Verloren lijst | `storage` bevat `code: "lost"` | Melding onder de titel met `role="status"`; het formulier werkt |
| Key al gekoppeld (`user`) | `asksKey` onwaar | Geen keyveld en geen "Technical details" |
| Keys niet blijvend | `keyStorePersistent` is `false` | Andere hint onder het keyveld |
| Demo | `backend.mode === "demo"` | "Demo" naast de naam |

`onSubmit` toetst `canBegin` nog eens, omdat Enter in het keyveld het formulier ook verstuurt als de knop uit staat.

### 9.3 Uiterlijk en starters

`STARTERS` (`projects/starters.ts`) koppelt id's aan teksten uit `app/copy/starters.ts`:

| Id | Naam | Icoon | Kleur |
|---|---|---|---|
| `offertes` | "Quotes" | `briefcase` | `jade` |
| `klantenservice` | "Customer support" | `users` | `blue` |
| `marketing` | "Marketing" | `megaphone` | `violet` |
| `financien` | "Finance" | `chart` | `amber` |

`suggestLook(name)` (`projects/look.ts`): een lege naam geeft `DEFAULT_LOOK` (`folder`, `jade`). Anders wint de eerste passende
regel uit `RULES`, zonder op hoofdletters te letten:

| # | Woorden | Icoon | Kleur |
|---|---|---|---|
| 1 | offerte, prijsvoorstel, aanbieding, verkoop, quote, proposal, offer, sales, deal | `briefcase` | `jade` |
| 2 | marketing, campagne, campaign, social, nieuwsbrief, newsletter, webinar, reclame, advert, brand | `megaphone` | `violet` |
| 3 | klant, customer, client, service, support, helpdesk, klacht, complaint, ticket | `users` | `blue` |
| 4 | financi, financ, factu, invoice, btw, vat (aan het eind van een woord), boekhoud, accounting, administratie, administration, budget, begroting, kosten, costs | `chart` | `amber` |
| 5 | website, webtekst, tekst, text, content, blog, copy, redactie, editorial | `file-text` | `pink` |
| 6 | mail, nieuwsbrief, inbox, correspondentie | `mail` | `cyan` |
| 7 | planning, agenda, rooster, schedule, kalender, calendar, evenement, event | `calendar` | `orange` |
| 8 | juridisch, legal, contract, recht, voorwaarden, terms, privacy, compliance | `scale` | `sage` |
| 9 | idee, idea, brainstorm, innovatie, innovation, strategie, strategy, visie, vision | `lightbulb` | `amber` |
| 10 | code, software, app, ontwikkel, develop, api, data | `code` | `blue` |
| 11 | notitie, note, kennis, knowledge, boek, book, onderzoek, research, studie, study, handboek, handbook, wiki | `book` | `violet` |
| 12 | team, personeel, staff, hr, mensen, people, collega, colleague, werving, recruit | `users` | `cyan` |

De woorden passen ook midden in een ander woord. Past niets, dan is het `folder` met een kleur uit een vaste som over de naam in
kleine letters (`hash = hash * 31 + codepunt`, 32 bits zonder teken), modulo het aantal kleuren zonder `sage`. `nieuwsbrief` in
regel 6 wordt nooit gebruikt, omdat regel 2 eerder past.

### 9.4 Data en capabilities

| Querysleutel | Haak | Rol |
|---|---|---|
| `["status"]` | `useStatus` | Stand van de key, adres, alleen-lezen |
| `["projects"]` | `useProjects` | De telling van de poort; toont `Mijn agent` als "My agent" |
| `["brains"]` | `useBrains`, `useBrainStorage` | My agent en de meldingen over `brains.json`. Zonder `capabilities.brains` haalt hij niets op (`skipToken`) |

Alleen `capabilities.brains` telt voor de poort en het scherm. `capabilities.teamKnowledge` en `capabilities.sharing` bepalen in
`create` of de gekozen zichtbaarheid geldt; op dit scherm is die altijd `private`.

### 9.5 De demo

| Onderwerp | De demo |
|---|---|
| Starten | `?demo=leeg` of `?demo=empty`: geen projecten, breinen, taken, naam of key |
| Stand | `?sleutel=gebruiker` (of `user`; ook `?keyMode=…`): `user`. Anders `workspace` |
| Modellen | `?voorkeur=geen`, `?auto=deels` |
| Verloren lijst | `?opslag=kwijt`: geen breinen, met de melding `lost`. Zonder `?demo=leeg` staan de voorbeeldprojecten er nog, ook `Mijn agent` |
| Hoofdmap | Vast: `/Users/demo/BonzaiWork` (`DEMO_HOME`) |
| Key | `validateKey`: begint met `sk-`, minstens 8 tekens, zonder `fout`, `wrong` of `invalid`; anders `key_rejected` (401; de server geeft 400) |
| Fouten bij de naam | Dezelfde codes als de server, ook voor `Mijn agent` en gearchiveerde projecten |
| Niet na te spelen met het adres | Alleen-lezen, een server zonder My agent, geen map. De tests vervangen daarvoor delen van de demo-backend |
| Bewaren | De stand blijft in `localStorage` (§5.2) en gaat vóór de beginstand. Na één doorlopen eerste start toont `?demo=leeg` het welkomscherm dus niet meer. Voor een nieuwe eerste start moet de sleutel `bonzaiwork.demo.v8.leeg.<user of workspace>` weg |

### 9.6 Gaten in de app

| Gat | Waar | Nummer |
|---|---|---|
| De cursor komt na een geweigerde key niet in het veld: `focus()` loopt terwijl `busy` het veld nog uit heeft staan | `create` in `projects/project-form.tsx` | `BG-13` |
| Alleen een key invoeren kan niet | `create` eist altijd een naam | `BG-02` |
| De lijsten verversen ook buiten de eerste start om. Wie al projecten had, ziet de poort opengaan zodra `brains.register` klaar is en de lijst ververst | `useBrainList`, `QueryClient` | `BG-03` |
| In de stand `user` kan een oude fout boven de knop tijdens een nieuwe poging terugkomen: `take()` loopt meteen na het wissen en roept `onPresenceChange` aan met de fout van de vorige weergave | `KeyField` in `projects/project-form.tsx` | `BG-16` |
| Een starter kiezen wist de fout onder de naam niet: `chooseStarter` zet de naam met `setNameState`, en alleen `setName` wist de fout | `useProjectDraft` in `projects/project-form.tsx` | `BG-15` |
| Een mislukte lijst opent de app ook voor een nieuwe gebruiker | `needsFirstStart`, `App` | `BG-14` |
| De vraag wat de server kan, wacht niet op een server die nog start: `whenStarting` gebruikt `let`-variabelen die dan nog niet bestaan, en de fout daarvan wordt "nee" | `createLiveBackend` in `live/index.ts`, `probe` in `live/http.ts` | `BG-05`, FR-003 |
| De engine opnieuw proberen kan op dit scherm niet | `retryEngine` in `live/index.ts`, alleen aangeroepen vanuit de shell | FR-056 |

## 10. Schakelaars en koppelpunten

| Schakelaar | Waar gezet | Effect op de eerste start |
|---|---|---|
| `BONZAIWORK_LITELLM_BASE_URL` | Bij het bouwen; verplicht | Het adres onder "Technical details" |
| `BONZAIWORK_KEY_MODE` | Bij het bouwen: `user` (standaard) of `workspace`; een andere waarde stopt de build | Volgorde van de key en aan wie hij hangt |
| `BONZAIWORK_PREFERRED_MODELS` | Bij het bouwen; de smoketest zet hem op `smoke-model` | Geen effect op het scherm |
| `BONZAIWORK_STATE_DIR` | Omgeving van de server | Waar `<state>` staat; zie [my-agent-opslag](../my-agent-opslag/spec.md) |
| `?server=…&token=…[&hostToken=…]` | Alleen in ontwikkeling (`import.meta.env.DEV`) | Live in een gewone browser; zonder `hostToken` is de app alleen-lezen |
| De vier vlaggen van de eerste release | [releaseschakelaars](../releaseschakelaars/spec.md) | Geen. `visibleBrainList` (`app/backend/knowledge.ts`) laat met teamkennis uit de melding `lost` staan |

Er is geen schakelaar voor de eerste start zelf (§3).

**Koppelpunten.** De server gebruikt de hooks van het aanhaakpunt voor de routes van `brains/` en `litellm/`
([upstream-fork](../upstream-fork/spec.md)). Van upstream gebruikt de app `GET /workspaces`, `POST /workspaces/local` en
`PUT /workspace/:id/default-model`. De desktopschil van OpenWork maakt bij de allereerste start, als er nog
geen bestand met workspaces is en de lijst leeg is, zelf `<thuismap>/OpenWork Chat` (`bootstrapFirstLaunchWorkspace` in
`desktop/workspace-store.mjs`). Een bewaarde lege lijst blijft leeg. In de ontwikkelstand (`OPENWORK_DEV_MODE=1` zonder
`OPENWORK_DEV_SHARED_STATE=1`) staat de map in `openwork-dev-data/home` in de gegevens van de app. `isUpstreamStarter`
(`live/index.ts`) verbergt een workspace waarvan naam én mapnaam "OpenWork Chat" zijn, ook als de gebruiker hem zelf maakte. Dan
vindt `projectById` hem na het maken niet terug: `workspace_not_found` (`RG-20`).

## 11. Ontwerpkeuzes en wat niet gekozen is

| Keuze | Waarom | Niet gekozen, en waarom niet | Bron |
|---|---|---|---|
| Het adres van LiteLLM zit in de build; het scherm vraagt alleen de key | Reden niet vastgelegd. Gevolg: één build hoort bij één LiteLLM | De gebruiker stelt het adres in, zoals een ouder ontwerp zei. Reden niet vastgelegd | [`litellm-url-ingebakken`](../../kennisbank/knowledge/besluiten/platform/litellm-url-ingebakken.md) (O3) |
| Beide standen van de key op hetzelfde scherm | Builds hebben verschillende afspraken over keys | Eén stand; of stil terugvallen bij een onbekende waarde: de build stopt dan | [`key-per-gebruiker-of-project`](../../kennisbank/knowledge/besluiten/platform/key-per-gebruiker-of-project.md) (O1) |
| My agent is verplicht en ontstaat vóór het eerste project | Elk project is een werkmap in My agent; wat uit een sessie komt, is zo vanzelf privé en heeft een geschiedenis | My agent als keuze ("Maak je agent") | [`delen-op-verzoek`](../../kennisbank/knowledge/besluiten/breinen/delen-op-verzoek.md) (V1) |
| Geen schakelaar en geen overgang | Er waren geen gebruikers | Een overgang of een noodrem bouwen | [`vervangen-zonder-schakelaar`](../../kennisbank/knowledge/besluiten/breinen/vervangen-zonder-schakelaar.md) (V7) |
| Geen bestaande map kiezen als My agent | "een map kiezen zou een extra stap zijn die het plan niet noemt" | Een mapkiezer; kan later als het nodig blijkt | [Afwijkingen](../../to-do/delen-op-verzoek-afwijkingen.md) (P6) |
| De instelling voor de hoofdmap is weg | Ze telde alleen bij de eerste start, en dan zijn de instellingen niet bereikbaar | De instelling houden | Afwijkingen (G32), [werklijst](../../to-do/delen-op-verzoek-fase7/werklijst.md) (A20) |
| Op een server zonder My agent begint er niets | Eerder koppelde het scherm eerst de key en liep het daarna vast | Toch beginnen en later melden | Afwijkingen (P14) |
| De knop heet "Create project" | Dezelfde handeling heet overal hetzelfde | "Begin" | Werklijst (A5, W15) |
| De app raadt een verloren My agent niet uit de mappen | Zie [my-agent-opslag](../my-agent-opslag/spec.md) | De mappen doorzoeken | [`lijst-van-breinen-herstellen`](../../kennisbank/knowledge/besluiten/breinen/lijst-van-breinen-herstellen.md) (G82) |
| De map op schijf heet `Mijn agent`, ook in de Engelse app | De naam is gegevens, geen tekst | De map hernoemen | [`app-in-het-engels`](../../kennisbank/knowledge/besluiten/functies/app-in-het-engels.md) (V3-2) |
| De voortgang staat nergens; elke poging vraagt de server wat er al is | Afgeleid uit de code: een bewaarde voortgang kan afwijken van wat er echt staat | Een stappenteller bewaren | Opmerkingen in `onboarding/first-start.ts` |
| De lijsten verversen pas als de key geaccepteerd is | Anders verlaat de app `#/welkom` zodra er een project in de lijst staat, en ziet de gebruiker de fout niet | Meteen verversen | Opmerking in `create`, `projects/project-form.tsx` |
| Een onbekende lijst houdt de poort open | Een haperende lijst mag niemand terugsturen naar het eerste scherm | Dicht bij twijfel | `onboarding/gate.test.ts` |
| Eén formulier voor de eerste start en "New project" | Afgeleid uit de code: dezelfde velden, fouten en volgorde op één plek | Een eigen formulier voor het welkomscherm | `projects/project-form.tsx` |
| De key staat niet in React | De waarde komt zo niet in de toestand van de app | Een gewoon invoerveld met toestand | `app/components/ui/field.tsx` |
| Geen uitleg en geen losse stappen op het scherm | `DESIGN P1` en `DESIGN P11`: toon de stand, niet het proces | Een wizard met stappen | [`DESIGN.md`](../../../../DESIGN.md) |
| Het adres staat achter "Technical details", maar altijd in de pagina | `DESIGN P3`; de smoketest leest het adres | Altijd zichtbaar | Opmerking in `onboarding/onboarding.tsx` |

## 12. Verschillen tussen documentatie en code

De spec houdt steeds de code aan (`K1` tot en met `K7`, `K9` en `K10` in [spec.md](spec.md)).

| Bron | Zegt | De code |
|---|---|---|
| `apps/bonzaiwork/README.md` | Zonder projecten gaan de pagina's naar `#/welkom`; na "Begin" | De poort eist ook My agent, en in `user` een key; de knop heet "Create project" (K1, K2) |
| `apps/bonzaiwork/README.md`, `P2` | De standaardmap is instelbaar, een bestaande map kiezen kan | Beide bestaan niet (K4) |
| [`ui-app`](../../kennisbank/knowledge/architectuur/ui-app.md) | De knop heet "Begin" | "Create project" (K2) |
| [`frontend-contract.md`](../../frontend-contract.md) §5.1 | In `workspace` geen stap voor de key, dan door naar "Nieuw project" | Eén scherm in beide standen (K3) |
| Opmerkingen in `onboarding/onboarding.tsx` | Titel van 40 pixels, "Waar werk je aan?", "Begin" | 30 pixels, Engelse teksten, "Create project" (K5) |
| `lijst-van-breinen-herstellen` | De eerste start zegt dat opnieuw toevoegen alles terughaalt | De melding zegt alleen dat mappen en notities er nog zijn (K6) |
| Opmerking bij `ShellSkeleton` | Gelijk aan de shell, zodat er niets verspringt | Balk 56 en zijbalk 256 pixels, tegen 50 en 240 in de shell (K10) |
| `copy.onboarding.linking`, `copy.onboarding.notPersistent` | Staan bij de teksten van de eerste start | Alleen de instellingen gebruiken ze |
| Afwijkingen, G15 | Een key zonder voorkeursmodel geeft een geblokkeerde eerste sessie | Geschreven voor een oudere opzet; zie [modellen](../modellen/spec.md) (K9) |

## 13. Tests en metingen

De tests zijn voor deze specificatie **niet** opnieuw gedraaid. Hieronder staat wat ze volgens hun code bewijzen.

### 13.1 Per bestand

| Bestand | Wat het bewijst |
|---|---|
| `onboarding/gate.test.ts` | Dicht zonder My agent, ook met projecten; dicht met alleen My agent; open met een project ernaast; een onbekende lijst stuurt niemand terug; op een server zonder My agent telt alleen "geen project" |
| `onboarding/onboarding.test.tsx` | Tegen de lege demo. De volgorde My agent, project, key op beide; Enter in het keyveld; niets bij alleen-lezen of op een server zonder My agent, ook geen key; "Retry" herlaadt; één bezige knop en geen dubbele loop; verder na een geweigerde key, na een mislukte registratie en na een onbruikbare naam; het project in `10 Projects`; in `user` één key, en niets gemaakt als die geweigerd is; lege velden; de eigen zin zonder map |
| `live/default-folder.test.ts` | De regels van §6.4, ook op Windows-paden, en nooit in `10 Projects` |
| `live/index.test.ts` | `createPersonal` gebruikt de hoofdmap en niet de route voor projectmappen; een geweigerde naam maakt geen workspace; `unsupported` op een server zonder My agent; "OpenWork Chat" is verborgen |
| `live/http.test.ts` | Een verzoek wacht terwijl de engine start en krijgt daarna antwoord |
| `projects/look.test.ts` | Herkenning, standaard, een vaste kleur zonder `sage`, en starters met het uiterlijk dat hun naam zou krijgen |
| `projects/new-project-dialog.test.tsx` | Het gedeelde formulier in "New project" |
| `app/lib/router.test.ts`, `app/lib/router-history.test.ts` | `#/welkom` heen en terug; de stapel van terug en vooruit |
| `demo/brains.test.ts` | `?opslag=kwijt` geeft geen brein en de melding `lost` |
| `demo/index.test.ts` | De lege demo heeft geen taken, plan of naam |
| `packages/bonzaiwork-brains/test/server-hooks.test.ts` | `personal_missing`, `personal_exists`, `lost` en `restored`, opnieuw beginnen als de map weg is |
| `packages/bonzaiwork-brains/test/project-folder.test.ts` | De projectmap; twee keer maken geeft niets dubbel |
| `packages/bonzaiwork-policy/test/project-folder-name.test.ts`, `policy.test.ts` | De regel voor mapnamen; een onbekende stand of een onveilig adres stopt de build |
| `packages/bonzaiwork-litellm/test/proxy.test.ts` | De routes voor de key en de proxy; zie [litellm-en-keys](../litellm-en-keys/plan.md) |

### 13.2 De smoketest

`scripts/smoke-packaged.mjs` start de verpakte app op Linux met een leeg profiel, een nagebootste LiteLLM en een proxy die al het
verkeer noteert. De test:

1. wacht op het venster (120 keer 1 seconde) en op het keyveld (120 seconden);
2. controleert de paginatitel "Bonzai" en dat het adres in `litellm-server` gelijk is aan `build-config.json`;
3. vult "Smoke" en een key in, klikt, en wacht hoogstens 120 seconden op de composer; het adres bevat `#/p/`;
4. vraagt de server: één My agent met de naam `Mijn agent` op `<profiel>/BonzaiWork/Mijn agent`, het project op
   `10 Projects/Smoke` met `Smoke.md`, en `[[Smoke]]` in `_system/Index.md`;
5. controleert de key (in `user`: er is een persoonlijke key; in `workspace`: My agent en het project hebben er een) en dat
   teamkennis en eigen opslag uit staan;
6. herlaadt, voert één beurt uit in het eerste project, en faalt bij verkeer naar `*.openworklabs.com`.

De CI-job staat in `.github/workflows/bonzaiwork.yml` en zet geen stand, dus de smoketest loopt alleen in `user`.

### 13.3 Draaien

```
pnpm --filter @bonzaiwork/app test
cd packages/bonzaiwork-brains && bun test        (ook in bonzaiwork-policy en bonzaiwork-litellm)
node apps/bonzaiwork/scripts/package.mjs --dir --linux
xvfb-run -a node apps/bonzaiwork/scripts/smoke-packaged.mjs
```

Voor het verpakken is `BONZAIWORK_LITELLM_BASE_URL` verplicht; de CI gebruikt `http://127.0.0.1:4010`. Met de hand bekijken kan
in de demo: `pnpm --filter @bonzaiwork/app dev`, dan `?demo=leeg`, met `&sleutel=gebruiker` voor de stand `user`. Toont de
demo het welkomscherm niet, wis dan haar sleutel in `localStorage` (§9.5).

### 13.4 Wat niet getoetst is

- Het heen en weer sturen in `App`, het onthouden adres en de volgorde van de skeletten: er is geen test van `app.tsx`.
- `probe`, en dus wat er gebeurt bij een trage server of bij `503 starting` tijdens de proeven (`BG-05`), en welke klok van 30 seconden het eerst afloopt (§6.6).
- Een lijst die blijvend mislukt bij een nieuwe gebruiker (`BG-14`), en een bestaande projectmap op dit scherm (`RG-17`).
- Op dit scherm: de melding `lost`, `litellm_unreachable`, en waar de cursor staat na een fout met de key (`BG-13`).
- Dat de naam de starter volgt (FR-031).
- De smoketest in de stand `workspace`.
- macOS en Windows. **[NIET GEMETEN]**
- Hoe lang de eerste start duurt. **[NIET GEMETEN]**

## 14. Code-kaart en herleidbaarheid

### 14.1 Waar wat staat

| Bestand | Wat |
|---|---|
| `onboarding/gate.ts`, `gate.test.ts` | De regel van de poort |
| `onboarding/first-start.ts` | `ensurePersonalBrain`, `useFirstStart` |
| `onboarding/onboarding.tsx`, `onboarding.test.tsx` | Het welkomscherm |
| `app/app.tsx` | Skelet, poort, heen en weer sturen, `Unavailable` |
| `app/main.tsx`, `app/backend/select.ts` | Starten, live of demo |
| `app/backend/context.tsx`, `app/lib/theme.ts`, `app/lib/native-app-name.ts`, `native-app-name.test.ts`, `app/lib/recent-errors.ts` | Backend in React, thema, naam van de app en het bijhouden van fouten bij het starten (gedeeld) |
| `apps/bonzaiwork/index.html` | Het eerste skelet |
| `projects/project-form.tsx` | Formulier, `create`, `errorFor`, `focusComposerWhenReady` (gedeeld) |
| `projects/look.ts`, `look.test.ts`, `look-picker.tsx` | Uiterlijk (gedeeld) |
| `projects/starters.ts`, `starter-chips.tsx` | Starters (gedeeld) |
| `projects/new-project-dialog.tsx`, `new-project-dialog.test.tsx` | De andere gebruiker van het formulier |
| `live/default-folder.ts`, `default-folder.test.ts` | De hoofdmap |
| `live/index.ts`, `index.test.ts` | Verbinden, capabilities, `createPersonal`, `createWorkspaceAt`, `isUpstreamStarter` (gedeeld) |
| `live/http.ts`, `http.test.ts` | `probe`, `request`, opnieuw proberen (gedeeld) |
| `live/desktop.ts`, `live/meta.ts`, `live/brains.ts` | Thuismap, projectgegevens, `register` (gedeeld) |
| `demo/index.ts`, `demo/seed.ts`, `demo/brains.ts` en hun tests | De demo (gedeeld) |
| `app/backend/types.ts`, `queries.ts`, `models.ts`, `errors.ts`, `knowledge.ts`, `models.test.ts` | Typen, querysleutels, startmodel met zijn test, foutzinnen (gedeeld) |
| `app/copy.ts`, `app/copy/starters.ts`, `app/copy/problems.ts`, `app/copy/server.ts` | Teksten |
| `app/components/ui/field.tsx`, `disclosure.tsx`, `misc.tsx` | Velden, uitklaprij, `Locked` (gedeeld) |
| `app/components/brand.tsx`, `project-icon.tsx`, `ui/button.tsx`, `ui/chip.tsx`, `ui/popover.tsx` | Merkteken, icoon van een project, knop, "Demo", het venstertje van de tegel (gedeeld) |
| `app/features/shell/ui-store.ts`, `app/lib/router.ts`, `app/lib/shortcuts.ts`, `app/lib/storage.ts`, `app/lib/errors.ts` | Laatste project, adressen, gebeurtenis, opslag, fouten (gedeeld) |
| `app/lib/router.test.ts`, `router-history.test.ts` | Tests van het adres en van terug en vooruit (gedeeld) |
| `app/features/chat/project-home.tsx` | Waar de gebruiker landt (gedeeld) |
| `app/styles.css` | Maten en de sleepstrook (gedeeld) |
| `scripts/smoke-packaged.mjs`, `scripts/package.mjs`, `.github/workflows/bonzaiwork.yml` | Smoketest, verpakken, CI |
| `scripts/build-electron-entry.mjs`, `apps/bonzaiwork/desktop-main/main.ts` | Schrijven en lezen `build-config.json` met het ingebakken adres en de stand van de key; zonder adres start de app niet. Zie [desktop-en-verpakking](../desktop-en-verpakking/spec.md) |
| `brains/server-hooks.ts`, `project-folder.ts`, `registry.ts`, `sync.ts`, `template.ts` | Serverkant van My agent en de projectmap (gedeeld) |
| `packages/bonzaiwork-brains/templates/personal-brain/` | Het sjabloon van My agent |
| `litellm/server-hooks.ts` | Status en keys (gedeeld) |
| `policy/index.ts`, `policy/project-folder-name.ts` | Vaste namen, stand, adres, mapnamen (gedeeld) |
| `packages/bonzaiwork-brains/test/server-hooks.test.ts`, `project-folder.test.ts`, `packages/bonzaiwork-policy/test/project-folder-name.test.ts`, `policy.test.ts`, `packages/bonzaiwork-litellm/test/proxy.test.ts` | Tests van de serverkant (gedeeld) |
| `server/routes/workspaces.ts`, `server/routes/workspace-default-model.ts`, `server/workspaces.ts` | Workspaces (upstream) |
| `desktop/workspace-store.mjs`, `desktop/main.mjs` | "OpenWork Chat", `__homeDir` (upstream) |

### 14.2 Van eis naar code en test

| Eis | Code | Test |
|---|---|---|
| FR-001, FR-002 | `App`, `ShellSkeleton` in `app/app.tsx`; `apps/bonzaiwork/index.html` | geen gevonden |
| FR-003 | `probe` in `live/http.ts`; de proeven in `createLiveBackend`, met `whenStarting` en `engineReady` | geen gevonden; `http.test.ts` toetst alleen `request`, met een eigen verbinding |
| FR-004 | `Unavailable` in `app/app.tsx` | geen gevonden |
| FR-005 | `needsUserKey` in `app/app.tsx` | geen gevonden voor de poort; `smoke-packaged.mjs` begint zonder key |
| FR-006 tot en met FR-009 | `needsFirstStart` in `onboarding/gate.ts` | `gate.test.ts` |
| FR-010 | `needsFirstStart` kijkt niet naar `archivedAt` | geen gevonden |
| FR-011 | `isUpstreamStarter` in `live/index.ts` | `live/index.test.ts` |
| FR-012 tot en met FR-014 | `needsOnboarding`, `bounced` en het effect in `app/app.tsx` | geen gevonden; `router.test.ts` toetst alleen het adres |
| FR-015 | `navigate` met `replace` in `app/lib/router.ts` | `router-history.test.ts`, voor de stapel in het algemeen |
| FR-016 | `Onboarding` | `onboarding.test.tsx`, beide standen |
| FR-017 tot en met FR-019 | `Onboarding`; `app/styles.css` | geen gevonden |
| FR-020 | `NameField`; `PROJECT_FOLDER_NAME_MAX` | geen gevonden voor het veld; `project-folder-name.test.ts` voor de grens |
| FR-021, FR-022 | `KeyField` | geen gevonden |
| FR-023 | `asksKey` in `useProjectDraft` | deels: `onboarding.test.tsx` in beide standen |
| FR-024 | `SecretInput` | geen gevonden |
| FR-025 | `Disclosure` in `onboarding.tsx` | `smoke-packaged.mjs` |
| FR-026 | `copy.onboarding.begin` | geen aparte test gevonden |
| FR-027, FR-028 | `canBegin`, `onSubmit` in `onboarding.tsx` | `onboarding.test.tsx` |
| FR-029 | `Onboarding` | geen gevonden |
| FR-030 | `StarterField`, `StarterChips` | geen gevonden voor dit scherm |
| FR-031, FR-032 | `chooseStarter`, `create`; `makeProjectFolder` voor een bestaande `AGENTS.md` | geen gevonden voor FR-031 op dit scherm; `project-folder.test.ts` voor de map |
| FR-033 | `look` in `useProjectDraft`; `suggestLook`; `LookTile` voor de ene keuze | `look.test.ts` voor de regels; geen voor de eigen keuze |
| FR-034 | `LookTile` | geen gevonden voor dit scherm |
| FR-035 | `create` | `onboarding.test.tsx` |
| FR-036 tot en met FR-039 | `create`, `ensurePersonalBrain` | `onboarding.test.tsx` |
| FR-040 | `ensurePersonalBrain`; `PERSONAL_PROJECT_NAME` | `onboarding.test.tsx`, `smoke-packaged.mjs` voor de naam |
| FR-041 | `resolveDefaultFolder` | `default-folder.test.ts` |
| FR-042 | `ensurePersonalBrain`, `copy.onboarding.noFolder` | `onboarding.test.tsx`, `default-folder.test.ts` |
| FR-043 | `makeProjectFolder` in `brains/project-folder.ts` | `project-folder.test.ts`, `onboarding.test.tsx`, `smoke-packaged.mjs` |
| FR-044 | `startModel`; `moveToAutoOnce` | `models.test.ts` voor `startModel` |
| FR-045, FR-046 | `running` in `useFirstStart`; `busy` | `onboarding.test.tsx` |
| FR-047 | Het einde van `create`; `useFirstStart` | deels: `onboarding.test.tsx` blijft na een geweigerde key op het scherm |
| FR-048 | `begin` in `onboarding.tsx`; `focusComposerWhenReady` | `smoke-packaged.mjs` voor het openen; geen voor de cursor |
| FR-049 | `create` maakt geen sessie | geen gevonden |
| FR-050 | `errorFor` | `onboarding.test.tsx`, `new-project-dialog.test.tsx` |
| FR-051 | `create` | geen gevonden (`BG-13`) |
| FR-052 | `setName`, `chooseStarter`, `KeyField` | geen gevonden (`BG-15`) |
| FR-053, FR-054 | `takeKey` en `created` in `create`; `ensurePersonalBrain` | `onboarding.test.tsx` |
| FR-055 | Er wordt niets bewaard | geen gevonden |
| FR-056 | `request` in `live/http.ts`; `waitForEngine`, `engineReady` in `live/index.ts`; `whenStarted` | `http.test.ts` voor het wachten en herhalen; geen voor de drie beperkingen |
| FR-057 tot en met FR-059 | `Onboarding` | `onboarding.test.tsx` |
| FR-060 | `useBrainStorage`, `welcome-lost` | geen voor het scherm; `demo/brains.test.ts` en `server-hooks.test.ts` voor de melding |
| FR-061 | `ensurePersonalBrain`; `brains/registry.ts` | `server-hooks.test.ts` voor de lege lijst |
| FR-062 | Testids in `onboarding.tsx` en `project-form.tsx`; `data-role` in het sessiescherm | `smoke-packaged.mjs` |

## 15. Herbouwen: volgorde, afhankelijkheden en valkuilen

### 15.1 Wat er eerst moet zijn

| Spec | Waarvoor |
|---|---|
| [upstream-fork](../upstream-fork/spec.md) | De server, `POST /workspaces/local` en de plek voor eigen routes |
| [litellm-en-keys](../litellm-en-keys/spec.md) | `status`, keys koppelen, de twee standen |
| [my-agent](../my-agent/spec.md), [my-agent-opslag](../my-agent-opslag/spec.md) | Sjabloon, registreren, `brains.json`, geschiedenis |
| [projecten](../projecten/spec.md) | De regel voor mapnamen, de projectmap, het gedeelde formulier |
| [frontend-contract-en-demo](../frontend-contract-en-demo/spec.md) | De backend-interface en de lege demo |
| [ontwerpsysteem-en-teksten](../ontwerpsysteem-en-teksten/spec.md), [app-shell](../app-shell/spec.md) | Onderdelen, teksten, adressen, skelet |
| [desktop-en-verpakking](../desktop-en-verpakking/spec.md) | De brug naar de thuismap, en de smoketest |

### 15.2 Volgorde

1. `needsFirstStart` met zijn tests: geen scherm nodig, en alles hangt eraan.
2. `resolveDefaultFolder` met zijn tests.
3. `createPersonal`, `register` en `create` in de demo, met een lege stand en beide standen van de key.
4. Het gedeelde formulier met `create({ requireKey, before })` en `errorFor`.
5. `ensurePersonalBrain` en `useFirstStart`, met de tests voor opnieuw proberen.
6. Het welkomscherm met zijn toestanden (§9.2).
7. De poort in `App`, met skelet en onthouden adres. Schrijf hier de test die nu ontbreekt.
8. De live backend en de smoketest, in beide standen.

### 15.3 Valkuilen uit de eerste bouw

- **Ververs de lijsten niet te vroeg.** Zodra er een project in de cache staat, gaat de poort open en verdwijnt de fout.
- **Vergelijk met de opgeslagen naam.** `useProjects` hernoemt `Mijn agent` naar "My agent"; vraag de backend zelf.
- **Lees het adres opnieuw voordat de poort doorstuurt.** Anders overschrijft hij het project dat net geopend is.
- **Een uitgezette knop houdt Enter niet tegen.** Toets de voorwaarde ook in `onSubmit`.
- **Haal de key pas uit het veld als hij gebruikt wordt.** Anders vraagt een fout bij My agent de key opnieuw.
- **Zoek de hoofdmap niet in de map van een project.** Een project in `10 Projects` hoort bij My agent; de map erboven is de hoofdmap niet.
- **Maak geen workspace vóór de controle of de server My agent kent.** Eerder koppelde het scherm een key en liep het daarna vast (P14).
- **Zet de cursor pas in het keyveld als het weer aan staat.** Dat gaat nu mis (`BG-13`).
- **Laat de app langer wachten dan de server, of vraag opnieuw.** Nu wacht de app bij het starten 5 en de server 30
  seconden (`BG-05`). Doe het ook bij gewone verzoeken: daar zijn beide 30 seconden, en is de app eerst (§6.6).
- **Zet de gereedheidslogica klaar voordat je vraagt wat de server kan.** Nu staan `readiness` en `engineFailure` pas na de
  proeven in `createLiveBackend`. Een `503 starting` tijdens de proeven wordt daardoor stil "nee" in plaats van wachten (`BG-05`).
  Schrijf er een test voor met de echte `createLiveBackend`.
- **Onthoud het project zodra de server het gemaakt heeft**, niet pas als het helemaal teruggelezen is (`BG-04`).

### 15.4 Wat de tests als aanvaller bewaken

- Enter langs een uitgezette knop, bij alleen-lezen en op een server zonder My agent.
- Een tweede klik terwijl de eerste loop nog bezig is.
- Een fout halverwege: na de key, na het maken van My agent, na het maken van het project.
- Een naam waar geen map van te maken is, of die gelijk is aan de map van My agent.
- Een haperende lijst die een bestaande gebruiker naar het eerste scherm zou sturen.

### 15.5 Wat je niet overneemt

- `copy.onboarding.linking` en `copy.onboarding.notPersistent` als teksten van dit scherm: ze horen bij de instellingen.
- De verwijzing naar een in te stellen map in `copy.onboarding.noFolder` (`BG-06`).
- De verouderde opmerkingen in `onboarding/onboarding.tsx` (§12).
- `nieuwsbrief` in regel 6 van `RULES`: die komt nooit aan de beurt.
- De afwijkende maten van het skelet (K10).
- De terugval van `needsFirstStart` voor een server zonder My agent, als elke server My agent kent. Het welkomscherm kan daar toch
  niets beginnen.

## 16. Open werk

| Werk | Waar het staat | Stand |
|---|---|---|
| De poort in `workspace` dicht houden tot er een key is | OV-01, `BG-01`, `BG-03` | **[OPEN]** |
| Alleen een nieuwe key invoeren in `user` | OV-02, `BG-02` | **[OPEN]** |
| Verder met een project dat al bestaat maar niet af is | OV-03, `BG-04` | **[OPEN]** |
| Een trage server onderscheiden van een server zonder My agent | OV-04, `BG-05` | **[OPEN]** |
| De zin zonder bekende map | OV-05, `BG-06` | **[OPEN]** |
| De instructies van een starter tonen | OV-06, `BG-08` | **[OPEN]** |
| Teamkennis bij het eerste project | OV-07 | **[OPEN]** |
| Een projectadres zonder My agent | OV-08 | **[OPEN]** |
| Doorlopen op macOS en Windows | OV-09, SC-05 | **[NIET GEMETEN]** |
| De cursor na een geweigerde key | OV-10, `BG-13` | **[OPEN]** |
| Tests voor `App`, `probe`, de melding `lost` en de smoketest in `workspace` | §13.4 | Niet geschreven |
