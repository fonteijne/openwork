# Projecten: plan zoals gebouwd

Hoe projecten in BonzaiWork gebouwd zijn. Wat ze doen en waarom, staat in [spec.md](spec.md); de nummers `FR-…`, `NFR-…`,
`RG-…`, `BG-…` en `OV-…` verwijzen daarheen.

| | |
|---|---|
| **Status** | Gebouwd en live, onderdeel van `nightly`. Projectgegevens op de server zijn niet gebouwd **[VOORSTEL]**. Leden en zichtbaarheid voor het team staan **[OP SLOT]**. Alles over teamkennis zit achter `bonzaiworkTeamKnowledge` **[VLAG UIT]** |
| **Peildatum** | 25 december 2026, code gelezen op `986ab2457` |
| **Bouwdocumenten** | [`delen-op-verzoek.md`](../../to-do/delen-op-verzoek.md) (het projectmodel), het [bouwplan](../../to-do/delen-op-verzoek-bouwplan.md) (fase 3), de [afwijkingen](../../to-do/delen-op-verzoek-afwijkingen.md) (P-, B- en G-nummers), de [werklijst van fase 7](../../to-do/delen-op-verzoek-fase7/werklijst.md) (A-nummers), [`frontend-contract.md`](../../frontend-contract.md), [`ontbrekende-server-routes.md`](../../ontbrekende-server-routes.md), [`ui-v2.md`](../../ui-v2.md), [`ui-v3.md`](../../ui-v3.md), [`ui-ux-overhaul.md`](../../ui-ux-overhaul.md) |
| **Architectuur in de kennisbank** | [`projectmodel`](../../kennisbank/knowledge/architectuur/projectmodel.md), [`breinen`](../../kennisbank/knowledge/architectuur/breinen.md), [`server-hooks`](../../kennisbank/knowledge/architectuur/server-hooks.md), [`ui-app`](../../kennisbank/knowledge/architectuur/ui-app.md) |

## Hoe je dit leest

- Verwijzingen naar code noemen het bestand en de naam van een functie of constante, geen regelnummer: regels schuiven.
- Afkortingen voor paden:

  | Afkorting | Pad |
  |---|---|
  | `brains/` | `packages/bonzaiwork-brains/src/` |
  | `policy/` | `packages/bonzaiwork-policy/src/` |
  | `sjabloon/` | `packages/bonzaiwork-brains/templates/personal-brain/` |
  | `server/` | `apps/server/src/` (de OpenWork-server, van upstream) |
  | `app/` | `apps/bonzaiwork/src/` |
  | `live/`, `demo/` | `app/backend/live/`, `app/backend/demo/` |
  | `projects/`, `project/` | `app/features/projects/`, `app/features/project/` |

- Een **workspace** is het woord van upstream voor een map die bij de server bekend is. Elk project is er één; My agent ook.
- **Projectgegevens** (`ProjectMeta`) zijn wat alleen de app over een project kent: beschrijving, uiterlijk, klant, links,
  speld en archief.
- Dit onderwerp heeft geen eigen hulpmiddel voor de AI. In de engine heet een hulpmiddel met de naam van zijn MCP-server
  ervoor, bijvoorbeeld `breinen_brein_delen`; die horen bij [teamkennis](../teamkennis/plan.md).
- "Afgeleid" betekent: het volgt uit de code, maar is niet in een draaiende app gezien.

## 1. Samenvatting

Een project maken is het werk van twee servers in één proces. BonzaiWork maakt de map met de hubnotitie en de regel in de
inhoudsopgave (`brains/project-folder.ts`, achter `POST /bonzaiwork/brains/project-folder`). Daarna meldt de app die map aan
als workspace, met een bestaande route van upstream (`POST /workspaces/local`). De app rijgt die twee stappen aan elkaar in
`live/index.ts` › `projects.create`.

- **De naamregel staat op één plek**, `policy/project-folder-name.ts`. De server, de demo en de eerste start gebruiken hem.
- **Het id volgt uit het pad.** `server/workspaces.ts` › `workspaceIdForPath` maakt er een hash van. Daaraan hangen de
  sessies, de routines en de Bonzai Key. Daarom verandert de map niet bij hernoemen.
- **Er is geen lijst van projecten bij BonzaiWork.** De lijst is die van de workspaces van upstream. Of een workspace een
  project is, leidt `brains/team-history.ts` › `projectsOf` af uit het pad.
- **De projectgegevens staan in `localStorage`** (`live/meta.ts` › `deviceMetaStore`). De code voor een versie op de server
  (`serverMetaStore`) bestaat, maar de route `/bonzaiwork/projects` niet.
- **De app** heeft een lijstpagina, een venster om te maken, en een projectpagina met zeven tabbladen. De schermen praten
  alleen met de interface `Backend`. De demo voert dezelfde interface uit zonder server.
- **De live-toestand van een project** is een Zustand-store met één gebeurtenisstroom per project. De laatste drie verlaten
  projecten houden hun stroom open.

## 2. Technische context

| Onderwerp | Hoe |
|---|---|
| Taal en runtime | TypeScript. De server draait in het hoofdproces van Electron (`electron` `^43.7.5`, Node 24); tests van de pakketten draaien met Bun |
| App | React, Vite (`^6.4.4`), Tailwind (`^4.3.3`), Base UI (`@base-ui/react` `^1.4.1`), TanStack Query (`^5.96.2`) voor opgevraagde gegevens, Zustand (`^5.0.12`) voor de live-toestand en de shell |
| Gedeelde regels | `@bonzaiwork/policy`: namen van mappen en de naamregel, zonder afhankelijkheid van Node, zodat ook de app hem kan laden |
| Opslag | Mappen en Markdown in My agent; de configuratie van de server; `localStorage` van de app |
| Geschiedenis | Git in My agent, via `BrainSync` ([my-agent-opslag](../my-agent-opslag/spec.md)) |
| Engine | OpenCode v2. De engine opent de map van de workspace als werkmap van een sessie; een project is voor de engine niets anders dan die map |
| Testen | `bun test` per pakket, `vitest run` in de app, een e2e-script tegen de echte server en engine |
| Platformen | macOS, Windows, Linux. De naamregel is op elk platform dezelfde. Gedrag op een echte Mac en Windows-pc is **[NIET GEMETEN]** |

## 3. Toets aan de harde eisen

De eisen staan in [`harde-eisen`](../../kennisbank/knowledge/eisen/harde-eisen.md) en
[`gouden-regel`](../../kennisbank/knowledge/eisen/gouden-regel.md).

| Eis | Hoe projecten eraan voldoen | Kanttekening |
|---|---|---|
| **E1** Zelfstandige app | De projectmap, de hubnotitie en de geschiedenis hebben niets van buiten de app nodig | – |
| **E2** Eigen UI | Alle schermen staan in `apps/bonzaiwork` | – |
| **E3** Upstream blijft mergebaar | De workspace van upstream wordt hergebruikt met de bestaande routes. Eigen logica staat in `packages/bonzaiwork-*` en komt binnen via het aanhaakpunt. Voor projecten zelf is geen regel in `PATCHES.md` nodig | De prijs: de server dwingt niet af dat een project in My agent staat, en niet dat My agent blijft (BG-03, BG-04) |
| **E4** LiteLLM is de enige provider | Een standaardmodel wordt altijd met `providerID: "litellm"` opgeslagen (`live/index.ts` › `storeDefaultModel`) | De handhaving zelf: [litellm-en-keys](../litellm-en-keys/spec.md) |
| **E5** Keys in de keychain | De Bonzai Key zit alleen in zijn invoerveld tot hij gebruikt wordt (`projects/project-form.tsx` › `takeKey`). Hij komt niet in de projectgegevens, de export van de app of de projectmap | Weghalen ruimt de key van het project voor zover gevonden niet op (BG-08) |
| **E6** Geen verkeer naar de OpenWork-cloud | Alle routes zijn van de lokale server | – |
| **E7** Geen code uit `/ee` | Er wordt niets uit `/ee` geïmporteerd | – |
| **Gouden regel**: importeren, niet aanpassen | `POST /workspaces/local`, `PATCH …/display-name` en `DELETE /workspaces/:id` worden ongewijzigd gebruikt | – |
| **`AGENTS.md`**: zichtbaar gedrag achter een schakelaar | De teamdelen staan achter `bonzaiworkTeamKnowledge`. Wat de server niet kan, hangt aan een capability en staat op slot | De basis (lijst, venster, projectpagina) heeft geen eigen schakelaar: zonder projecten is er geen app |

## 4. Architectuur

```
 app (apps/bonzaiwork)
 ├─ projects/projects-page.tsx ─────┐   lijst, status, menu
 ├─ projects/new-project-dialog.tsx ┤── project-form.tsx › useProjectDraft (ook de eerste start)
 ├─ project/project-page.tsx ───────┤   zeven tabbladen, paneel
 └─ features/shell (zijbalk, palet) ┘   use-listed-projects.ts
        │ hooks met query-sleutels: backend/queries.ts
        ▼
 Backend (backend/types.ts)
   ├─ live/index.ts ── http.ts ──► lokale server
   │     ├─ meta.ts ─────────────► localStorage  bonzaiwork.meta.v1.<host>
   │     └─ extras.ts, links.ts, default-folder.ts, ../personal.ts
   └─ demo/index.ts + extras.ts ─► localStorage  bonzaiwork.demo.v8.…

 lokale server (één proces)
   ├─ hooks van BonzaiWork: brains/server-hooks.ts
   │     POST /bonzaiwork/brains/project-folder
   │        └─ project-folder.ts ──► <My agent>/10 Projects/<map>/ + _system/Index.md
   │        └─ sync.ts ────────────► één wijziging "Project gemaakt" in de git van My agent
   └─ upstream: server/routes/workspaces.ts
         POST /workspaces/local, PATCH …/display-name, DELETE /workspaces/:id
            └─ configuratie van de server: workspaces[], authorizedRoots[]
```

| Onderdeel | Verantwoordelijkheid | Wie roept het aan |
|---|---|---|
| `policy/project-folder-name.ts` | Van projectnaam naar mapnaam, en gelijke mapnamen herkennen | `brains/project-folder.ts`, `live/index.ts` (alleen de eerste start), `demo/index.ts`; `folderNameProblem` alleen het delen |
| `brains/project-folder.ts` | De map, de hub, de regel in de inhoudsopgave en `AGENTS.md`. Kent geen routes en geen git | `brains/server-hooks.ts` › `projectFolder` |
| `brains/server-hooks.ts` | De route, wie hem mag aanroepen, of er al een workspace aan de map hangt, en het vastleggen | de app |
| `brains/team-history.ts` › `projectsOf` | Zegt welke workspaces projecten zijn (FR-005) | de hooks, voor Taken, de hulpmiddelen van de AI voor taken en teamkennis. De beslissingen op Voor jou niet: die komen uit `live/index.ts` › `liveProjects`, met elke niet-gearchiveerde workspace |
| `server/routes/workspaces.ts` | De lijst van workspaces, met de naam die de app toont | de app |
| `live/index.ts` › `projects` | Rijgt de stappen aaneen en voegt projectgegevens, key en model samen tot een `Project` | `backend/queries.ts` en de schermen |
| `live/meta.ts` › `MetaStore` | Projectgegevens lezen en schrijven, op het apparaat of (later) de server | `live/index.ts`, `live/extras.ts` |
| `backend/personal.ts` › `keepPersonalProject` | Weigert My agent weg te halen of te archiveren | live en demo |
| `projects/project-form.tsx` › `useProjectDraft` | Het formulier en de volgorde bij het maken, ook met een Bonzai Key | het venster en de eerste start |
| `project/runtime.tsx`, `project/store.ts` | De live-toestand van een open project | de projectpagina en de sessie |

Een project maken, van klik tot open:

```mermaid
sequenceDiagram
  participant V as Venster New project
  participant L as live/index.ts
  participant H as Hooks van BonzaiWork
  participant D as Schijf (My agent)
  participant U as Upstream-routes
  participant A as localStorage
  V->>L: projects.create(naam, instructies, klant, uiterlijk, model)
  L->>H: POST /bonzaiwork/brains/project-folder
  H->>D: map, hub, Index-regel, AGENTS.md
  H->>D: vastleggen als "Project gemaakt"
  H-->>L: folderPath
  L->>U: POST /workspaces/local (folderPath, naam)
  U-->>L: activeId
  L->>A: projectgegevens onder het id
  L->>U: PUT /workspace/:id/default-model
  L-->>V: Project
  V->>V: sluiten, melden, naar #/p/:id
```

**Waarom de volgorde map, dan workspace.** De naam kan geweigerd worden. Bestond de workspace al, dan stond er een project
zonder geldige map in de lijst. Andersom is onschuldig: een map zonder workspace is nog geen project en wordt bij de
volgende poging hergebruikt.

**Waarom `extras.ts` een aparte laag is.** Leden, links en klanten hebben geen eigen route. `live/extras.ts` bouwt ze op
`MetaStore`, zodat de schermen niet merken waar ze staan.

## 5. Opslag en schijfindeling

### 5.1 In My agent

```
<My agent>/
  _system/Index.md               één regel per project, onder "## Projects"
  _system/templates/Project.md   sjabloon van de hub; de gebruiker mag het wijzigen
  10 Projects/
    <map>/
      <map>.md                   de hubnotitie
      AGENTS.md                  vaste instructies, alleen als ze zijn ingevuld
      _gedeeld                   koppeling naar de teamkennis [VLAG UIT], van teamkennis
      .opencode/openwork/inbox/  bestanden uit "Upload" (upstream, server/routes/files.ts)
```

De drie vaste namen staan in `policy/index.ts`: `PROJECTS_FOLDER` (`10 Projects`), `SHARED_FOLDER` (`_gedeeld`) en
`PERSONAL_PROJECT_NAME` (`Mijn agent`). Het zijn gegevens. Vertaal ze niet.

**De hubnotitie** komt uit `_system/templates/Project.md`, anders uit `sjabloon/_system/templates/Project.md`. Zo begint ze:

```yaml
---
type: project
status: active
code_stage: organize
created: 2026-12-25
updated: 2026-12-25
summary: "Eerste regel van de beschrijving"
lang: en
tags: []
area: ""
related_projects: []
outputs: []
---
```

Daarna de titel, een toelichting ("The outcome this project delivers, and when it is done.") en de koppen Desired outcome,
Current status, Next action, People and roles (tabel), Open decisions, Decisions, Meetings, Key sources, Resources and
notes en Outputs. Drie dingen worden ingevuld (`hubContent`):

| In het sjabloon | Wordt |
|---|---|
| `<% tp.date.now("YYYY-MM-DD") %>` | vandaag, in de tijdzone van de server (`dateIn`) |
| `<% tp.file.title %>` | de mapnaam |
| `summary: ""` | de eerste niet-lege regel van de beschrijving, als JSON-tekst. Zonder beschrijving blijft het leeg |

Andere code van Templater blijft staan.

**De regel in `_system/Index.md`**: `- [[<map>]]`, of `- [[<map>]] — <eerste regel van de beschrijving>`.

**`AGENTS.md`**: de instructies zonder witruimte aan de randen, met één regeleinde.

### 5.2 Op de server

| Waar | Wat | Van wie |
|---|---|---|
| Configuratie van de server, `workspaces[]` | per workspace onder meer `id`, `path`, `name`, `displayName`, `preset`, `workspaceType` | upstream; geschreven via een tijdelijk bestand en hernoemen (`persistServerWorkspaceState`) |
| idem, `authorizedRoots[]` | de paden die de server mag openen | upstream |
| Runtime-database van upstream | begininstellingen per workspace en het standaardmodel | upstream (`seedOpenworkWorkspaceConfigIfEmpty`, `writeWorkspaceDefaultModel`) |
| `<statusmap>/brains.json` | My agent en de gekoppelde teamkennis. Een gewoon project staat er niet in | [my-agent-opslag](../my-agent-opslag/spec.md), [teamkennis](../teamkennis/plan.md) |
| `<statusmap>/shared/<workspace-id>/` | de kloon van de teamkennis **[VLAG UIT]** | [teamkennis](../teamkennis/plan.md) |

De statusmap is `BONZAIWORK_STATE_DIR`, anders `~/.bonzaiwork`. Een id is `ws_` met de eerste twaalf hextekens van de
SHA-256 van het volledige pad.

### 5.3 Op het apparaat (`localStorage`)

| Sleutel | Vorm | Bestand |
|---|---|---|
| `bonzaiwork.meta.v1.<host van de server, met poort>` | object van project-id naar `ProjectMeta` | `live/meta.ts` › `deviceMetaStore` |
| `bonzaiwork.projectSort` | `name`, of afwezig (activiteit) | `projects/projects-page.tsx` |
| `bonzaiwork.lastProject` | id van het laatst geopende project | `app/features/shell/ui-store.ts` |
| `bonzaiwork.demo.v8.<vol of leeg>.<keyMode>` | alles van de demo, met `version: 11` erin | `demo/index.ts` |

`ProjectMeta`:

| Veld | Type | Standaard (`EMPTY_META`) | Lezen (`readMeta`) |
|---|---|---|---|
| `description` | tekst of `null` | `null` | geen tekst wordt `null` |
| `color` | een van `PROJECT_COLORS` of `null` | `null` | onbekend wordt `null` |
| `icon` | een van `PROJECT_ICONS` of `null` | `null` | onbekend wordt `null` |
| `pinned` | boolean | `false` | – |
| `archivedAt` | getal (ms) of `null` | `null` | – |
| `client` | tekst of `null` | `null` | genormaliseerd; leeg wordt `null` |
| `links` | lijst van `{ id, title, url, addedAt }` | `[]` | een link zonder id of met een ongeldig adres valt weg; zonder titel krijgt hij het adres als titel (`readLink`) |
| `pinnedChatIds`, `archivedChatIds` | lijst van id's | `[]` | van [sessies](../sessies/spec.md) |
| `chatNotes` | object van sessie-id naar tekst | `{}` | van [sessies](../sessies/spec.md) |

Voorbeeld:

```json
{
  "ws_1a2b3c4d5e6f": {
    "description": null, "color": "jade", "icon": "briefcase",
    "pinned": true, "archivedAt": null,
    "pinnedChatIds": [], "archivedChatIds": [], "chatNotes": {},
    "client": "Een praktijk",
    "links": [{ "id": "l-m4x1k2-a1b2c3d4", "title": "Planning", "url": "https://example.com/plan", "addedAt": 1798156800000 }]
  }
}
```

- **Bewaarde waarde en woord.** Kleur: `jade` "Jade", `sage` "Gray", `blue` "Blue", `violet` "Violet", `amber` "Amber",
  `orange` "Orange", `tomato` "Red", `pink` "Pink", `cyan` "Cyan". Icoon: `folder` "Folder", `briefcase` "Briefcase",
  `file-text` "Document", `chart` "Chart", `megaphone` "Megaphone", `users` "People", `scale` "Scale", `lightbulb`
  "Lightbulb", `book` "Book", `calendar` "Calendar", `mail` "Email", `code` "Code". Dit is de volgorde van `PROJECT_COLORS` en
  `PROJECT_ICONS` (`app/backend/types.ts`). De volgorde van de kleuren telt: ze bepaalt de vaste kleuren van FR-050 en FR-051
  (§9.1). Een herbouw met andere waarden leest de bewaarde kleuren en iconen niet en valt terug op de standaard.
- Elke wijziging leest en schrijft het hele object; de laatste schrijver wint (RG-19).
- Een ouder veld, `allowedModels`, verdwijnt bij de eerste keer lezen (`withoutModelLists`).
- De poort hoort bij de sleutel. De desktop-app probeert elke start dezelfde poort
  (`apps/desktop/electron/runtime.mjs` › `resolveOpenworkPort`). Lukt dat niet, dan lijken de projectgegevens leeg tot de oude
  poort terug is (BG-02). Afgeleid, **[NIET GEMETEN]**.

## 6. Levensloop

### 6.1 Van naam naar mapnaam

`policy/project-folder-name.ts` › `projectFolderName`, in deze volgorde:

1. De naam wordt Unicode NFC.
2. Elke reeks van `\ / : * ? " < > | # ^ [ ]` en stuurtekens wordt één `-` (`UNSAFE_RUN`).
3. Elke reeks witruimte wordt één spatie, en de randen worden getrimd (`WHITESPACE_RUN`).
4. Punten en spaties aan het begin en het eind gaan weg, tot er niets meer verandert (`EDGE_DOTS_AND_SPACES`).
5. Geen letter of cijfer over (`LETTER_OR_DIGIT`): `invalid`.
6. Het deel vóór de eerste punt is een naam die Windows zelf gebruikt (`RESERVED`): `invalid`.
7. Meer dan 80 codepunten (`PROJECT_FOLDER_NAME_MAX`): `too_long`.

| Invoer | Uitkomst |
|---|---|
| `A/B` en `A-B` | allebei `A-B` |
| `.verborgen` | `verborgen` |
| `naam. . .` | `naam` |
| `nul.txt`, `con .txt` | ongeldig |
| `com10`, `Console` | goed |
| `日本`, `2026` | goed |

### 6.2 De projectmap maken (server)

De route wacht tot de hooks gestart zijn, weigert alleen-lezen, leest de aanvraag en zoekt My agent. Daarna loopt
`brains/project-folder.ts` › `makeNow`. Aanvragen gaan één voor één (`queue`); een mislukte houdt de volgende niet tegen.

1. Naam naar mapnaam. Fout: `invalid_name` of `name_too_long`.
2. Gelijk aan de mapnaam van My agent: `project_exists`.
3. Lees `10 Projects/`. Bestaat er iets met dezelfde naam (`sameFolderName`), dan geldt de schrijfwijze die er staat.
4. Is dat geen echte map (`lstat`: een link of een bestand), dan `project_exists`.
5. Hangt er een workspace aan die map (`taken`), dan `project_exists`. De route vergelijkt met `comparablePath` uit
   `brains/brain-activity.ts`, op Windows zonder verschil in hoofdletters en schuine strepen.
6. Maak de map.
7. Schrijf de hub als er geen is.
8. Voeg de regel in de inhoudsopgave toe, als het bestand bestaat en er nog geen link naar het project in staat.
9. Schrijf `AGENTS.md`, als er instructies zijn en er nog geen staat.

Tot en met stap 5 is er niets geschreven. `written` noemt daarna de geschreven paden. Is die lijst niet leeg, dan legt
`ownChange` ze vast als "Project gemaakt" (`brains/sync.ts` › `PROJECT_MADE`). Schrijft er een sessie in My agent, dan zet
`ownChange` alleen `personalOwnPending`, en komt de wijziging als "Eigen wijzigingen" zodra alles stil is. Reden: het werk
van die sessie zou anders onder "Project gemaakt" staan.

**De plek van de regel** (`withIndexLine`): onder de kop `## Projects`, na de laatste niet-lege regel van dat deel, met een
witregel vóór de volgende kop. Zonder kop komt die onderaan. Als link naar het project tellen `[[Map]]`, `[[map|tekst]]`,
`[[Map#kop]]`, `[[10 Projects/Map]]` en `[[10 Projects/Map/Map|…]]`, ook met `./` of `../` ervoor. `[[20 Areas/Map]]` telt
niet: dat is een andere notitie met dezelfde naam.

### 6.3 Een project maken (app)

`projects/project-form.tsx` › `create`:

1. Geen naam: "Give the project a name." bij het veld.
2. Is een Bonzai Key verplicht (alleen de eerste start) en leeg: fout bij de key.
3. Eén key per gebruiker en een key ingevuld: `keys.linkUser`. Mislukt dat, dan bestaat er nog niets.
4. `before()`: alleen de eerste start, die er My agent mee maakt. Hij moet herhaalbaar zijn.
5. `projects.create`, tenzij een eerdere poging het project al maakte (`created`).
6. Eén key per project en een key ingevuld: `keys.linkProject` voor het project en voor de id's uit stap 4. Mislukt dat,
   dan bestaat het project. De fout staat bij de key, en de volgende poging koppelt alleen nog.
7. `keys.projects` en `keys.status` worden ververst.

`live/index.ts` › `projects.create` en `createWorkspaceAt`:

1. Zonder `capabilities.brains`: `unsupported`, en er gebeurt niets.
2. `POST /bonzaiwork/brains/project-folder`. Een weigering gaat met haar code naar het formulier.
3. Geen `folderPath`: `invalid_response`.
4. `POST /workspaces/local`.
5. Het id is `activeId`, anders de workspace met hetzelfde pad. Geen van beide: `done_unread`.
6. Projectgegevens op het apparaat.
7. Standaardmodel; een fout daarbij wordt ingeslikt (FR-041).

Faalt stap 4, dan staat de map er zonder project. Dezelfde naam nog eens proberen werkt (afgeleid uit §6.2).

Daarna doet het venster (`projects/new-project-dialog.tsx` › `submit`): klanten verversen, het project onthouden als
laatste, sluiten, "Project created" melden, naar `#/p/:id` gaan en de focus in de composer zetten
(`focusComposerWhenReady`).

**Met teamkennis [VLAG UIT]** komt na het maken `shared.add` (`app/features/brain/use-add-shared.ts`). Lukt dat niet, dan
blijft het venster open met naam, klant en zichtbaarheid als tekst, en kan alleen de link nog wijzigen. `already_shared` telt
als gelukt. `job_not_found` betekent dat de server tussendoor herstartte. Sluiten stopt alleen het wachten; de server
koppelt de teamkennis zelf. Het ophalen staat in [teamkennis](../teamkennis/plan.md).

### 6.4 My agent maken (eerste start)

`projects.createPersonal` gebruikt dezelfde naamregel in de app en maakt een workspace op `<standaardmap>/<naam>`, zonder
de route voor een projectmap. De standaardmap (`live/default-folder.ts` › `resolveDefaultFolder`) is:

1. de map `BonzaiWork` direct boven een bekend project;
2. anders `<thuismap>/BonzaiWork`, met de thuismap uit het pad van een bekend project (`HOME_RE`) of van de desktop-app;
3. anders de fout `folder_required`.

Registreren als My agent gebeurt daarna apart: [onboarding](../onboarding/spec.md) en [my-agent](../my-agent/spec.md).

### 6.5 De lijst laden

1. Naast elkaar: `GET /workspaces`, `GET /bonzaiwork/status` en de projectgegevens.
2. Weg vallen workspaces die niet `local` zijn en de workspace die upstream zelf maakt (`isUpstreamStarter`: naam én laatste
   deel van het pad zijn "OpenWork Chat"). De plek telt niet, dus ook een eigen project met precies die naam valt weg. Bij het
   maken eindigt `createWorkspaceAt` dan in `workspace_not_found`, en een tweede poging in `project_exists` (BG-23, afgeleid).
3. Per project `GET /workspace/:id/default-model`; een fout wordt `null`.
4. `toProject` voegt samen. Naam: `displayName`, anders `name`, anders het pad. Kleur: bewaard, anders `colorFor(id)`,
   uit alle negen kleuren, ook `sage` (§9.1).
   Icoon: bewaard, anders `folder`. `visibility` is altijd `private`.
5. `moveToAutoOnce` zet eenmalig oude modelkeuzes om ([modellen](../modellen/spec.md)).
6. `backend/queries.ts` › `useProjects` noemt het persoonlijke project "My agent".

De stand per project (`projects.summary`) komt uit de engine: hooguit 100 sessies, de lopende en wachtende beurten, de op
dit apparaat onthouden mislukte sessies, en de eerstvolgende routine.

### 6.6 Hernoemen, vastmaken, archiveren

`projects.update`: archiveren controleert eerst `keepPersonal`. Een naam gaat naar `PATCH /workspaces/:id/display-name`;
lukt dat niet, dan verandert er verder niets. De rest gaat naar de projectgegevens. `visibility` wordt weggelaten.
Archiveren zet `archivedAt` op nu, terugzetten op `null`; de server hoort er niets van.

### 6.7 Weghalen

`projects.remove`, elke stap wacht op de vorige:

1. My agent: `personal_required`, 409.
2. Met teamkennis **[VLAG UIT]**: `DELETE /bonzaiwork/brains/:id`. Altijd, ook als de lijst geen teamkennis toont: er kan
   nog een ophaalactie lopen, en die moet stoppen. Zonder teamkennis bij het project is het antwoord ook `ok`.
3. `DELETE /workspaces/:id`. Upstream haalt de workspace en zijn pad uit de configuratie. De map blijft.
4. De projectgegevens gaan weg.

Opnieuw maken met dezelfde naam gebruikt dezelfde map en geeft hetzelfde id. Oude sessies, routines en key horen er dan
weer bij (afgeleid, **[NIET GEMETEN]**).

### 6.8 Een project openen en verlaten

1. De projectpagina roept `retain` aan op de runtime van het project (`project/store.ts` › `projectRuntime`). De eerste
   houder opent de gebeurtenisstroom en laadt sessies en groepen.
2. Komt een verbroken verbinding terug, dan laadt de store alles opnieuw: de stroom herhaalt niets.
3. Bij verlaten gaat de houder naar de parkeerlijst (`project/runtime.tsx` › `park`). Bij het vierde project gaat het
   oudste eraf en sluit zijn stroom.
4. Gaat het venster naar de achtergrond, dan gaan alle geparkeerde stromen dicht. De geladen gegevens blijven in de store.

### 6.9 De start van de app

`createLiveBackend` vraagt naast elkaar of een paar routes bestaan (`probe`), ook `/bonzaiwork/projects`. Bestaat die, dan
worden `projectMeta` en `links` `server`, en gaan `usage` en `contentSearch` aan. Er is geen code die projectgegevens van het
apparaat dan overzet. `deviceMetaStore` ruimt bij de eerste keer lezen `allowedModels` op.

## 7. Contracten

### 7.1 Routes van BonzaiWork

Fouten hebben de vorm `{ code, message }`. "Host" is de app op deze computer, met het token van de host.

| Route | Wie | Invoer | Uitvoer | Fouten |
|---|---|---|---|---|
| `POST /bonzaiwork/brains/project-folder` | host (`host-token`) | `{ name, description?, instructions? }`, tekst of `null`; de hele aanvraag hooguit 65.536 tekens (UTF-16-eenheden, geen bytes; `BODY_LIMIT`), daarboven `invalid_body` | `200 { folderPath }` | `400 invalid_body`, `400 invalid_name`, `400 name_too_long`, `409 project_exists`, `409 personal_missing`, `403 read_only`, `503 starting` |
| `DELETE /bonzaiwork/brains/:workspaceId` | host | – | `200 { ok: true }`, ook zonder teamkennis bij het project | `409 personal_required` voor My agent; `404 feature_disabled` met teamkennis uit voor een project, en voor My agent als die niet actief is |
| `GET /bonzaiwork/brains/:workspaceId/history?layer=own` | client | – | `{ entries }`: hooguit 30 wijzigingen van My agent onder `10 Projects/<map>/` | `404 brain_not_found`, `400 invalid_layer`, `409 personal_missing` |

- Een `name` die geen tekst is, telt als leeg en geeft `invalid_name`.
- `project-folder` staat in de lijst van routes vóór `/:workspaceId`. Anders leest de server het woord als een id.
- De berichten van de server zijn Engels en technisch; de app toont haar eigen zin (§7.5).
- De andere routes onder `/bonzaiwork/brains` staan in [teamkennis](../teamkennis/plan.md) en
  [my-agent-opslag](../my-agent-opslag/spec.md). `POST …/:id/shared` weigert een workspace die niet direct in `10 Projects`
  staat met `409 not_a_project_folder`.

### 7.2 Routes van upstream

| Route | Wie | Invoer | Uitvoer en fouten |
|---|---|---|---|
| `GET /workspaces` | client | – | `{ items, workspaces, activeId }` |
| `POST /workspaces/local` | host | `{ folderPath, name, preset: "starter" }` | `201 { activeId, workspaces, persisted }`. `400 invalid_payload` zonder map, `409 workspace_inaccessible` als de map niet te openen is. Dezelfde map nog eens vervangt de workspace met hetzelfde id |
| `PATCH /workspaces/:id/display-name` | host | `{ displayName }` | de nieuwe lijst; een lege naam wist `displayName` |
| `DELETE /workspaces/:id` | host | – | `{ ok, deleted, persisted, activeId, items, workspaces }` |
| `GET`, `PUT /workspace/:id/default-model` | client; schrijven vraagt `collaborator` | `{ model: null }` of `{ model: { providerID, modelID, variant? } }` | `400 invalid_payload` |
| `GET /workspace/:id/export` | client | `?sensitive=auto` (standaard), `include` of `exclude`; de app stuurt niets mee | `{ workspaceId, exportedAt, opencode, openwork, skills, commands, files? }`. `409 workspace_export_requires_decision` bij `auto` als iets op een geheim lijkt; `400 invalid_workspace_export_sensitive_mode` |
| `POST /workspace/:id/files/sessions` | client | `{ write: false, ttlSeconds: 60 }` | een bestandssessie |
| `GET /files/sessions/:id/catalog/snapshot` | client | `includeDirs=false`, `excludeHeavyDirectories=true`, `limit=1000`, `after` | bestanden, met `truncated` en `nextAfter` |
| `DELETE /files/sessions/:id` | client | – | sluit de bestandssessie |
| `GET`, `POST /workspace/:id/files/content` | client | pad; bij schrijven inhoud en `force: true` | lezen en schrijven van `AGENTS.md`; `404` leest de app als "geen instructies" |
| `POST /workspace/:id/inbox` | client | formulier met `file` en `path` | `{ path }`, onder `.opencode/openwork/inbox/` |
| `GET /workspace/:id/audit?limit=50` | client | – | `{ items }`; de server geeft er hooguit 200 |
| `GET`, `PUT /workspace/:id/authorized-folders` | client; schrijven vraagt `collaborator` | `{ folders }` | extra mappen ([instellingen](../instellingen/plan.md); op slot onder engine v2) |

Wat de export doet (`server/server.ts` › `exportWorkspace`):

- `opencode`: uit het engine-bestand van de projectmap alleen `agent`, `command`, `instructions`, `mcp`, `permission`,
  `plugin`, `share`, `tools` en `watcher` (`server/portable-opencode.ts` › `PORTABLE_OPENCODE_TOP_LEVEL_KEYS`).
- `openwork`: de instellingen die de server van de workspace bewaart, zonder de sessies onder `blueprint.materialized`.
- `skills`: `listSkills` zonder de algemene mappen, met `name`, `description` en `content`. Die zoekt omhoog tot een map met
  `.git` of de wortel, dus ook in My agent. `commands`: die van de projectmap, met `name`, `description` en `template`.
- `files`: alles onder `.opencode/agents/`, `.opencode/plugins/` en `.opencode/tools/`, behalve `.env`-bestanden,
  `.DS_Store`, `Thumbs.db` en `node_modules` (`server/portable-files.ts` › `ALLOWED_PORTABLE_PREFIXES`). Zonder bestanden
  ontbreekt het veld.
- De toets op geheimen (`server/workspace-export-safety.ts` › `collectWorkspaceExportWarnings`) leest het hele engine-bestand
  en de bestanden onder `.opencode/plugins/` en `.opencode/tools/`; niet de agents, skills en commando's. Hij slaat aan op
  namen en woorden als `token`, `secret` en `password`, op bekende vormen van tokens, en op een tekst van meer dan 32 tekens
  met een webadres (BG-25).
- De app kent geen zin voor `workspace_export_requires_decision`. `live/http.ts` › `request` maakt er
  `copy.errors.server.refused(409)` van, en `settings/shared.tsx` › `attempt` toont die met `reportFailure`.

Een onbekend id geeft overal `404 workspace_not_found`. Maken, hernoemen en weghalen komen als `workspace.create`,
`workspace.rename` en `workspace.delete` in het logboek van upstream.

### 7.3 Routes die niet bestaan **[VOORSTEL]**

De app kan ermee omgaan zodra ze er zijn: `GET /bonzaiwork/projects`, `GET` en `PATCH /bonzaiwork/projects/:id`,
`GET …/:id/summary` en `GET …/:id/usage?period=month`. `serverMetaStore` leest de gegevens plat of onder `meta`, en het id
als `workspaceId` of `id`. Leden, zichtbaarheid en een lijst van klanten staan alleen als voorstel in
[`ontbrekende-server-routes.md`](../../ontbrekende-server-routes.md).

### 7.4 De interface `Backend` (`app/backend/types.ts`)

| Methode | Invoer | Uitvoer | Bijzonder |
|---|---|---|---|
| `projects.list` | – | `Project[]` | §6.5 |
| `projects.create` | `NewProjectInput` | `Project` | `invalid_name`, `name_too_long`, `project_exists`, `personal_missing`, `unsupported` |
| `projects.createPersonal` | `NewPersonalInput` | `Project` | alleen de eerste start; elke naamfout is `invalid_name` |
| `projects.update` | id, `ProjectPatch` | `Project` | `personal_required` bij het archiveren van My agent |
| `projects.setDefaultModel` | id, model of `null` | `Project` | [modellen](../modellen/spec.md) |
| `projects.remove` | id | – | §6.7 |
| `projects.summary` | id | `ProjectSummary` | live met `tokens: null` |
| `projects.usage` | id | `Usage` of `null` | live altijd `null` |
| `projects.exportUrl` | id | adres van een JSON-bestand in de browser | 60 s; inhoud en weigering: §7.2 |
| `members.list` | id | `Member[]` | live leeg **[OP SLOT]** |
| `links.list`, `add`, `remove` | id; `{ title, url }`; link-id | `ProjectLink[]`, `ProjectLink`, – | `invalid_url` (400); een onbekend id verwijderen doet niets |
| `clients.list` | – | namen | uniek zonder hoofdletterverschil, gesorteerd (`nl`) |
| `config.instructions`, `setInstructions` | id; tekst | tekst of `null` | schrijven overschrijft altijd |
| `config.files`, `readFile` | id; pad | `ProjectFile[]`; `FileContent` | het tonen: [documentpaneel](../documentpaneel/spec.md) |
| `config.audit` | id | `AuditEntry[]` | de laatste 50 |

De typen, met hun velden:

| Type | Velden |
|---|---|
| `Project` | `id`, `name`, `path`, `description`, `color`, `icon`, `pinned`, `archivedAt`, `key`, `defaultModel`, `client`, `visibility` (`private` of `team`) |
| `ProjectSummary` | `chatCount`, `lastActivityAt`, `runningCount`, `waitingCount`, `failedCount`, `tokens` of `null`, `nextRoutineAt` |
| `NewProjectInput` | `name`, `description`, `color`, `icon`, `instructions`, `defaultModel`, `client?`, `visibility?` |
| `NewPersonalInput` | `name`, `color`, `icon`, `defaultModel` |
| `ProjectPatch` | elk van `name`, `description`, `color`, `icon`, `pinned`, `client`, `visibility`, en `archived` als boolean |
| `Usage` | `period: "month"`, `spend`, `currency`, `maxBudget`, `budgetResetAt`, `byModel[]` met `model`, `spend`, `tokens` |
| `Member` | `id`, `name`, `email`, `role` (`owner` of `member`), `you` |
| `ProjectLink` | `id`, `title`, `url`, `addedAt` |
| `ProjectFile` | `path`, `bytes`, `updatedAt`, `layer` (`own` of `shared`) |

Hoe `ProjectSummary` live berekend wordt: `chatCount` telt hoofdsessies die niet gearchiveerd zijn; `lastActivityAt` kijkt
naar alle opgehaalde sessies; `runningCount` en `waitingCount` tellen ook deelsessies; `failedCount` telt hoofdsessies die
op dit apparaat als mislukt onthouden zijn en nu niets doen.

### 7.5 Foutcodes en hun zin

| Code | Status | Zin in de app | Waar |
|---|---|---|---|
| `invalid_name` | 400 | "This name cannot be used for a folder. Use letters or numbers." | onder de naam |
| `name_too_long` | 400 | "This name is too long. Keep it to 80 characters or fewer." | onder de naam |
| `project_exists` | 409 | "A project with this name already exists, perhaps among the archived projects. Choose another name." | onder de naam |
| `personal_missing` | 409 | "Your agent is not ready yet. Refresh the page and try again." | onder het formulier |
| `key_rejected`, `invalid_key`, `litellm_unreachable` | – | "This Bonzai Key is rejected. Ask your administrator for a new one.", "Paste the Bonzai Key your administrator gave you.", "The AI service is not reachable. Try again later." | onder de key |
| `personal_required` | 409 | "You cannot remove or archive your agent: every Bonzai session uses it." | als melding |
| `workspace_not_found` | 404 | "This project no longer exists." | – |
| `unsupported` | 501 | "This is not available in this version of Bonzai yet." | onder het formulier |
| `invalid_response` | – | "The local server sent an unexpected answer. Try again." | idem |
| `done_unread` | – | "This went through, but the answer could not be read. Refresh the list." | idem |
| `folder_required` | 400 | "Choose a folder for your agent."; de eerste start toont in plaats daarvan `copy.onboarding.noFolder` ([my-agent](../my-agent/spec.md), FR-006) | eerste start |
| `invalid_url` | 400 | "This is not a valid link. Use a web address that starts with https://" | bij het adres |
| `read_only` | 403 | "This computer is read-only." | – |

De zin hoort bij de code: `app/backend/errors.ts` › `SCREEN_SENTENCES` en `sentenceFor`, met de teksten in `app/copy.ts` en
`app/copy/server.ts`. Het veld kiest `projects/project-form.tsx` › `errorFor`.

### 7.6 Gebeurtenissen

De store van een project luistert met `backend.subscribe(projectId, …)` naar `ProjectEvent`. Voor dit onderwerp telt:

| Gebeurtenis | Gevolg |
|---|---|
| `connection` (`open` na `reconnecting`) | alles opnieuw laden |
| `chat.upserted`, `chat.deleted`, `chat.status` | de sessielijst en de stand op de projectpagina |
| `groups.changed` | de groepen opnieuw laden |

De andere (berichten, toestemmingen, vragen) horen bij [chat](../chat/spec.md). Er is geen gebeurtenis voor "project
gemaakt" of "project weg": de app ververst dan zelf de lijst. In het venster zelf bestaat `bonzaiwork:focus-composer`, om
de focus in de composer te zetten.

### 7.7 Regels voor links en klanten (`app/backend/links.ts`)

- `normalizeLinkUrl`: leeg of met een spatie is fout; zonder schema komt er `https://` voor; alleen `http` en `https`; de
  host heeft een punt of is `localhost`. `example.com` wordt `https://example.com/`. `localhost:3000` zonder schema wordt
  geweigerd, omdat het deel vóór de dubbele punt als schema wordt gelezen (OV-10).
- `createLink`: een lege titel wordt de host zonder `www.`. Id: `l-<tijd in basis 36>-<8 tekens>`.
- `normalizeClient`: trimmen, dubbele spaties samenvoegen, leeg wordt `null`. `distinctClients`: de eerste schrijfwijze wint.

## 8. Achtergrondwerk en tijden

| Wat | Waarde | Naam | Bestand |
|---|---|---|---|
| Langste mapnaam | 80 codepunten | `PROJECT_FOLDER_NAME_MAX` | `policy/project-folder-name.ts` |
| Projectmappen tegelijk | 1 | `queue` | `brains/project-folder.ts` |
| Grootste aanvraag | 65.536 tekens (UTF-16-eenheden) | `BODY_LIMIT` | `brains/server-hooks.ts` |
| Wachten op de start van de hooks | 30 s, dan `503 starting` | – | `brains/server-hooks.ts` |
| Teamkennis van verdwenen workspaces opruimen | elke 10 s | `reconcileEveryMs` | `brains/server-hooks.ts` |
| Geschiedenis van een project | 30 wijzigingen | – | `brains/team-history.ts` › `brainHistory` |
| Time-out van een aanvraag | 30 s | – | `live/http.ts` › `request` |
| Herhalen zolang de server start | meldt de verbinding zelf wanneer hij klaar is (`whenStarting`): hooguit 2 keer. Anders 500 ms, steeds dubbel, hooguit 2 s, samen hooguit 45 s | `STARTING_PATIENCE_MS` | `live/http.ts` |
| Vragen of een route bestaat | 5 s; "nee" bij 404, 405 of geen verbinding | `probe` | `live/http.ts` |
| Export | 60 s | – | `live/index.ts` › `projects.exportUrl` |
| Upload | 120 s per bestand | – | `live/index.ts` › `uploadToInbox` |
| Sessies per samenvatting | 100 | – | `live/index.ts` › `projects.summary` |
| Bestanden per keer, en hoe vaak | 1.000, hooguit 20 keer | `FILE_PAGE`, `FILE_PAGES` | `live/index.ts` |
| Bestandssessie | 60 s | – | `live/index.ts` › `config.files` |
| Logboek | 50 regels | – | `live/index.ts` › `config.audit` |
| Lijst van projecten vers | 15 s | `useProjects` | `app/backend/queries.ts` |
| Samenvatting vers, ververst | 10 s, elke 20 s | – | `projects/projects-page.tsx`, `projects/use-listed-projects.ts` |
| Wachten op samenvattingen vóór de volgorde | hooguit 1,2 s | – | `projects/projects-page.tsx` › `ProjectsPage` |
| Vers: status, bestanden, links, logboek | 30 s, 15 s, 30 s, 30 s | – | `app/backend/queries.ts` |
| Vers: klanten, leden, verbruik | 60 s | – | `app/backend/queries.ts` |
| Focus in de composer | na 120 ms, dan elke 150 ms, 12 pogingen | `focusComposerWhenReady` | `projects/project-form.tsx` |
| Zoeken en sorteren tonen | bij meer dan 8 actieve projecten | `SEARCHABLE_FROM` | `projects/projects-page.tsx` |
| Waarschuwing bij het budget **[DEMO]** | 90% | `SpendValue` | `projects/projects-page.tsx` |
| Rijen per keer in "Files" en "Updates" | 40 | `PAGE` | `project/files-tab.tsx`, `project/updates-tab.tsx` |
| Tweede regel van een sessie in "Updates" | na 5 minuten | `ACTIVITY_GAP` | `project/project-model.ts` |
| Kaarten op het beginscherm | 5, de rest ingeklapt | `MAX_CARDS` | `app/features/chat/project-home.tsx` |
| Recente bestanden, commandopillen | 3, 3 | `RecentDocuments`, `Suggestions` | `app/features/chat/project-home.tsx` |
| Lengte van de open vraag | 120 tekens | `trailingQuestion` | `app/features/chat/project-home.tsx` |
| Geparkeerde projecten | 3 | `PARKED_MAX` | `project/runtime.tsx` |
| Demo: lezen, schrijven, bewaren | 30–60 ms, 240–480 ms, 400 ms na de laatste wijziging | `latency`, `saveTimer` | `demo/index.ts` |

De reden voor 80 tekens, 8 projecten, 40 rijen, 100 sessies en 90% is niet vastgelegd.

## 9. De app

### 9.1 Schermen en onderdelen

**Pagina "Projects"** (`#/projecten`, `projects/projects-page.tsx`)

| Onderdeel | Wat het doet |
|---|---|
| `ProjectsPage` | Volgorde, zoeken, sorteren, archief. Laat My agent weg met `usePersonalBrain`. Bij sorteren op activiteit wacht hij op de samenvattingen. `now` is afgerond op minuten, zodat rijen niet steeds hertekenen |
| `ProjectRow` | Icoon, naam, speld, tweede regel, status, verbruik, menu. De link beslaat de hele rij; links en menu liggen erboven |
| `needOf`, `SecondLine` | Kiest uit de aandachtslijst het eerste punt van het project. De lijst is al gesorteerd met `ATTENTION_ORDER` |
| `projectStatus` | `locked`, `waiting`, `failed`, `running`, `idle`: de eerste die geldt |
| `ProjectActions` | Het menu, het venster "Rename" en de bevestiging bij weghalen |

**Venster "New project"** (`projects/new-project-dialog.tsx`)

| Onderdeel | Wat het doet |
|---|---|
| `useProjectDraft` (`project-form.tsx`) | De toestand van het formulier en `create` (§6.3) |
| `canCreate`, `running` | Eén voorwaarde voor knop en Enter; één poging tegelijk |
| `FixedProject`, `retry` | Het venster na een mislukte ophaalactie **[VLAG UIT]** |
| `ClientField` | Vrije tekst met suggesties, hooguit 80 tekens |
| `StarterChips` | Vier starters, hooguit één gekozen. `chooseStarter` (`project-form.tsx`) zet de naam op `Starter.name` of leeg zolang die leeg is of gelijk aan de naam van de vorige starter, en de instructies op `Starter.instructions` of leeg zolang `instructionsTouched` onwaar is. "More options" blijft gemount en is `inert` als het dicht is: velden houden hun inhoud en Tab blijft in het venster |
| `suggestLook` (`look.ts`) | Uiterlijk uit de naam: twaalf regels (`RULES`, tabel bij FR-049), anders een map in een van de acht kleuren zonder `sage`, uit een hash van de naam in kleine letters |

**De twee vaste kleuren.** Beide beginnen op 0 en doen per teken `hash = (hash * 31 + tekencode) >>> 0`.

| Waarvoor | Waarover | Modulo |
|---|---|---|
| Uit de naam, bij het maken (`projects/look.ts` › `hashOf`, FR-050) | De naam zonder spaties aan de randen, in kleine letters; de tekencode is het codepunt | De acht kleuren zonder `sage` |
| Uit het id, zonder bewaard uiterlijk (`live/index.ts` › `colorFor`, FR-051) | Het id van de workspace; de tekencode is `charCodeAt(0)` (bij een id van `ws_` en hextekens hetzelfde) | Alle negen kleuren, ook `sage` |

**Projectpagina** (`#/p/:id…`, `project/project-page.tsx`)

| Tabblad | Adres | Onderdeel |
|---|---|---|
| "Sessions" | `#/p/:id` | `app/features/chat/project-home.tsx` › `ProjectHome` |
| "Meetings" | `#/p/:id/opnames` | `project/recordings-tab.tsx`, met `RecordingList` van [opnames](../opnames/spec.md) |
| "Files" | `#/p/:id/bestanden` | `project/files-tab.tsx`, rijen in `project/details.tsx` |
| "Updates" | `#/p/:id/updates` | `project/updates-tab.tsx`, regels in `project/project-model.ts` › `buildUpdates` |
| "Members" | `#/p/:id/leden` | `project/members-tab.tsx` **[VLAG UIT]** |
| "Links" | `#/p/:id/links` | `project/links-tab.tsx` |
| "Settings" | `#/p/:id/instellingen[/:groep]` | `app/features/settings/project-settings.tsx`; de groep Project in `group-project.tsx` |

- `#/p/:id/c/:cid` is een sessie, `#/p/:id/brein` de instellingengroep voor het brein, `#/p/:id/routines[/:rid]` de routines
  binnen "Updates".
- `project/frame.tsx`: `ProjectHeader` (balk en titel; het icoonvlak is `bg-surface-subtle text-ink` met een rand en
  gebruikt `project.color` niet), `ProjectTabStrip` (met `useScrollFade`), `projectTabAvailable` en
  `PERSONAL_HIDDEN_TABS` (Members en Links niet bij My agent).
- `project/project-switcher.tsx`: de wisselaar, op twee plekken (`head` en `pill`). `useUi.switcherOpen` noemt welke open is,
  zodat er nooit twee open staan.
- Routines en instellingen worden pas geladen bij het eerste bezoek.
- Een open bestand staat ernaast: een kolom van hooguit 50%, op een smal scherm een paneel van `min(100vw, 36rem)`.

**Het beginscherm** (`ProjectHome`): `ProjectAttention` (kaarten), de composer, `ProjectPills`, `Suggestions`,
`ContinueLink`, `RecentDocuments`, de tabbladen en de sessielijst. Of de composer de focus krijgt, wordt één keer bepaald,
zodra de beslissingen bekend zijn. De sessie voor `ContinueLink` is die met de hoogste `updatedAt` zonder `parentId` en
zonder `archived`. `RecentDocuments` neemt `recentDocuments(ownFiles(…), 3)`: `ownFiles` laat alleen bij My agent de
projectmappen weg, dus teambestanden (`layer: "shared"`) doen mee. `DocumentCard` leest alleen Markdown, voor de titel
(`documentTitle`); `cardMetaParts` maakt de regel eronder, met het type uit `documentTypeLabel`.

**Instellingen, groep Project** (`group-project.tsx` › `ProjectGroup`): de rijen van FR-127. `ClientRow` en `VisibilityRow`
staan in `project/settings-rows.tsx`.

**Elders in de shell** (`projects/use-listed-projects.ts`): `useSidebarProjects` voedt de zijbalk, de sneltoetsen, het palet,
de wisselaar, [voor-jou](../voor-jou/spec.md) en de keuze van een project bij een nieuwe sessie. `projectChipStatus` voedt de
zijbalk, de wisselaar, die keuze en Voor jou; het palet rekent de stand zelf. `useAttentionCounts` voedt alleen het aantal
routines in het gebruikersmenu. De zijbalk zelf, met haar teller voor Voor jou: [app-shell](../app-shell/spec.md).

### 9.2 Toestanden

| Scherm | Leeg | Laden | Fout | Op slot of alleen-lezen |
|---|---|---|---|---|
| "Projects" | "Start with your first project" met "New project"; niet als er alleen gearchiveerde zijn | vier lege rijen; daarna hooguit acht tot de volgorde vaststaat | "The local server is not reachable. Check that Bonzai is still running." met "Retry", bij elke fout | "New project", "Rename" en "Remove from Bonzai" uit |
| "New project" | het formulier is bij elk openen leeg | "Creating project…" | bij het veld of eronder | alleen-lezen: slotregel en knop uit; "With your team" op slot met de reden |
| Projectpagina | – | vormen van het beginscherm (`ProjectLoading`) | onbekend project: "This project no longer exists" met "All projects" | – |
| Beginscherm, "Recent files" | het deel ontbreekt | een lege titel en drie lege kaarten | "Could not load files." met "Retry" | zonder bruikbare key geen commandopillen en geen open vraag |
| "Files" | "No files in this project yet" met "Upload" | lege rijen | "Could not load files." met "Retry" | "Upload" uit |
| "Updates" | "Nothing has happened in this project yet. What you and your agent do here appears here." | lege rijen | "Not everything could be loaded. What is available is below." en de rest | – |
| "Members" | alleen de gebruiker zelf | lege rij (nu niet bereikbaar) | "Could not load members." met "Retry" (nu niet bereikbaar) | "Invite team members" op slot |
| "Links" | "No links yet" met de regel van FR-138 en "Add link" | twee lege rijen | "Could not load links." met "Retry" | alleen-lezen: "This computer is read-only: links cannot be added or deleted here." |
| Instellingen | "No description", "No client" | – | als melding | naam, uiterlijk, klant en weghalen uit; beschrijving en archief blijven aan (OV-03) |

### 9.3 Capabilities

| Capability | Live | Demo | Wat het hier doet |
|---|---|---|---|
| `brains` | bestaat `/bonzaiwork/brains`? | aan | zonder: geen project te maken |
| `teamKnowledge` | uit **[VLAG UIT]** | aan, uit met `?teamKnowledge=0` | herkomst, zichtbaarheid, "Members", twee pillen, teambestanden |
| `projectMeta` | `device` | `server` | wordt door geen scherm gebruikt |
| `links` | `device` | `server` | de zin "Only on this computer: these links are not sent to the server." |
| `usage` | uit | aan | bedrag per project **[DEMO]** |
| `members`, `sharing`, `recordings` | uit | uit | **[OP SLOT]** |
| `revealPath` | alleen in de desktop-app | uit | "Show folder" en de map openen |
| `folderPicker` | alleen in de desktop-app | uit | geen invloed op projecten; er is geen mapkeuze |

### 9.4 Gegevens in de app

De sleutels staan in `app/backend/queries.ts` › `keys`.

| Sleutel | Inhoud | Wordt ververst door |
|---|---|---|
| `["projects"]` | alle projecten | elke wijziging aan een project |
| `["summary", id]` | de stand van één project | elke 20 s zolang een scherm hem gebruikt |
| `["usage", id]` | verbruik | – |
| `["config", id, "files"]` | bestanden | upload; een wijziging van een deelvoorstel; verder opnieuw gelezen zodra de lijst ouder dan 15 s is en een scherm hem opnieuw opent of het venster weer actief wordt. Een bestand dat een sessie wijzigt, ververst de lijst niet |
| `["config", id, "audit"]` | logboek | – |
| links en leden per project (`keys.links(id)`, `keys.members(id)`) | links, leden | toevoegen en verwijderen |
| klanten (`keys.clients`) | namen | een project maken of een klant wijzigen |
| aandacht (`keys.attention`), breinen (`keys.brains`) | van [voor-jou](../voor-jou/spec.md) en [my-agent](../my-agent/spec.md) | elke 10 s |

Buiten TanStack Query staan: de store per project (`project/store.ts`), de stand van de shell
(`app/features/shell/ui-store.ts`: `newProjectOpen`, `switcherOpen`, `lastProjectId`), en de `localStorage` van §5.3.

Zonder teamkennis filtert `app/backend/knowledge.ts` wat er nog in een cache stond: `ownFilesOnly` haalt teambestanden weg.

### 9.5 De demo

- `demo/index.ts` › `projects` gebruikt dezelfde `projectFolderName` en geeft dezelfde codes. Botsingen tellen ook met
  gearchiveerde projecten en met de naam van My agent.
- Een nieuw project krijgt nagemaakte bestanden: de hub, en met instructies `AGENTS.md`.
- Verbruik, een samenvatting met tokens en projectgegevens "op de server" zijn voorbeelden **[DEMO]**.
- Weghalen wist ook de sessies en routines (`demo/index.ts` › `projects.remove`) en de leden en links, en maakt opnames los
  van het project (`demo/extras.ts` › `forget`). Live blijven sessies en routines bestaan (FR-135, BG-08).
- De export van de demo heeft een andere vorm dan de echte (FR-142): het project met zijn sessies, instructies, skills en
  commando's, en hij wordt nooit geweigerd **[DEMO]**.
- De demo heeft geen schijf: na weghalen is de map ook weg (FR-135).
- De voorbeelden zijn acht projecten, waarvan één My agent, één zonder key en één gearchiveerd. Klanten en leden zijn rollen.
- Adressen voor een beoordelaar: `?demo=leeg`, `?sleutel=gebruiker`, `?teamKnowledge=0`.

### 9.6 Gaten in de app

| Gat | Nummer |
|---|---|
| Een geüpload bestand verschijnt niet in "Files": het staat in een map die met een punt begint, en die valt weg | BG-09 |
| Na een geweigerde key worden latere wijzigingen aan naam, klant of instructies niet bewaard: `created` slaat `projects.create` over | BG-16 |
| De twee kiezers voor uiterlijk (`LookTile` en `LookPicker`) verschillen; die van de instellingen noemt een schermlezer `file-text` | BG-20 |
| Status en volgorde staan twee keer in de code, met verschillen | RG-11 |
| "Link removed" gaat via `reportFailure`, het kanaal voor fouten, en komt zo in het foutenlogboek; een mislukt "Undo" gaat via `toast` (`project/links-tab.tsx` › `LinkRow`). Reden niet vastgelegd | BG-24 |
| Een geweigerde export geeft alleen een zin met een nummer, zonder reden of keuze | BG-25 |
| Een commandopil zet `/<naam> ` als tekst in de composer; of de engine dat als commando leest, is niet nagegaan | OV-09 |
| Het adresveld bij een link heeft `type="url"`; bij Enter controleert waarschijnlijk de browser zelf | BG-17 |

## 10. Schakelaars en koppelpunten

| Schakelaar of koppelpunt | Stand | Effect op projecten |
|---|---|---|
| `bonzaiworkTeamKnowledge` | uit | Uit: geen herkomst, zichtbaarheid, "Members", teambestanden of teampillen; `DELETE /bonzaiwork/brains/:id` geeft voor een project `feature_disabled`, en de app slaat die stap over. Aan: §6.3 en §6.7. Bestaande teamkennis blijft op schijf bij uitzetten |
| `bonzaiworkRootChats` | uit | Aan: een sessie van een project draait in de map van My agent ([project-chat-root](../project-chat-root/spec.md)) |
| `bonzaiworkPersonalConnections` | uit | Alleen de groep Access in de instellingen |
| `bonzaiworkPersonalRemote` | uit | Geen |
| `BONZAIWORK_STATE_DIR` | niet gezet | Een andere statusmap |
| Alleen-lezen (geen token van de host, of een server op alleen-lezen) | – | Zonder token van de host tonen de schermen alleen-lezen (`readStatus`), en geeft de app voor aanvragen die dat token vragen (`host: true`) zelf `read_only`, zonder te versturen (`live/http.ts` › `headers`). Aanvragen zonder die eis (standaardmodel, `AGENTS.md`, upload) houdt de backend van de app niet tegen; daar beslist de server. Een server op alleen-lezen weigert zelf; heeft de app het token, dan weten de schermen dat niet vooraf. Wat op het apparaat staat, blijft te wijzigen |
| Bestaan van `/bonzaiwork/projects` | bestaat niet | Aan: projectgegevens, links, verbruik en zoeken in tekst via de server (§6.9) |

Schakelaars staan in [releaseschakelaars](../releaseschakelaars/spec.md). Geeft de server geen geldig antwoord op de vraag
wat hij kan, dan houdt de app teamkennis uit (`NO_KNOWLEDGE`).

Van het aanhaakpunt (`server/downstream-hooks.ts`) gebruikt dit onderwerp: de routes van de hooks, `host.workspaces()` (om te
zien of er al een workspace aan een map hangt) en de stand van lopende sessies (om te bepalen wanneer het vastleggen kan).

## 11. Ontwerpkeuzes en wat niet gekozen is

Is de bron alleen commentaar in de code, dan is wat in de derde kolom staat afgeleid: het commentaar noemt de reden, niet
altijd het alternatief.

| Keuze | Waarom | Wat afviel | Bron |
|---|---|---|---|
| Een project is een workspace van upstream | Een workspace heeft al een map, sessies, model en key. Er komt een dunne laag omheen zonder upstream te wijzigen | Een eigen projectbegrip op de server; losse sessies zonder project | [`project-is-workspace`](../../kennisbank/knowledge/besluiten/platform/project-is-workspace.md) |
| De map staat in My agent, onder `10 Projects` | Alles krijgt vanzelf geschiedenis en blijft van de gebruiker tot hij het deelt | De projectmap als git-werkmap van het team; een privémap in het project; bestaande projecten omzetten | [`delen-op-verzoek`](../../kennisbank/knowledge/besluiten/breinen/delen-op-verzoek.md) (V0) |
| De naam bepaalt de map; geen mapkiezer | Een map buiten My agent heeft daar geen geschiedenis en valt buiten de regels voor delen | Een map kiezen of een bestaande map koppelen: niet in de eerste versie | [`project-staat-in-het-persoonlijke-brein`](../../kennisbank/knowledge/besluiten/breinen/project-staat-in-het-persoonlijke-brein.md) (P1, P2) |
| Eén naamregel voor elk platform | My agent reist tussen systemen; "a vault travels between systems" | Per platform een eigen regel | commentaar in `policy/project-folder-name.ts` |
| Een te lange naam wordt geweigerd | Inkorten kan ongemerkt een andere map raken | Inkorten | idem |
| De server maakt de map, niet de app | De map, de inhoudsopgave en het vastleggen horen bij elkaar, en de app kan in een browser draaien. In het contract schreef de app `AGENTS.md` nog zelf | De app schrijft bestanden via de route voor inhoud | [bouwplan](../../to-do/delen-op-verzoek-bouwplan.md); dat ook de browser een reden is, is afgeleid |
| Alleen toevoegen wat ontbreekt | Een tweede poging "goes on where it is and makes nothing twice", en niets van de gebruiker gaat verloren | Een map met dezelfde naam weigeren | P11 en commentaar in `brains/project-folder.ts` |
| Nooit een link volgen op de plek van een projectmap | Dan kan er buiten My agent geschreven worden | – | commentaar in `brains/project-folder.ts` |
| Eén projectmap tegelijk | Twee aanvragen lezen anders dezelfde inhoudsopgave, en de tweede wist de regel van de eerste | – | idem |
| Hernoemen raakt de map niet | Een ander pad is voor de server een ander project, met een andere key en andere sessies | De map mee hernoemen | G28 |
| Dat een project in My agent staat, dwingt alleen de app af | Afdwingen op de server vraagt een wijziging aan een bestand van upstream | Een controle in `POST /workspaces/local` | P10 |
| Projectgegevens op het apparaat | De route bestaat niet, en de app doet niet alsof. Bestaat ze ooit, dan schakelt de app zelf om | Bewaren in een bestand in de projectmap: het contract wil ze juist buiten de git van de gebruiker houden | [`live-doet-niet-alsof`](../../kennisbank/knowledge/besluiten/platform/live-doet-niet-alsof.md); `frontend-contract.md` §7.1 |
| Zichtbaarheid en teamkennis zijn twee dingen | "Delen" is alleen wat naar het team gaat; wat het betekent om sessies van een ander te zien, bestaat nog niet | Eén begrip; of de keuze weghalen tot uitnodigen bestaat | [`wie-het-project-ziet-en-teamkennis`](../../kennisbank/knowledge/besluiten/breinen/wie-het-project-ziet-en-teamkennis.md) (P46) |
| Bij weghalen eerst de teamkennis | Een ophaalactie die nog loopt, zou zich anders koppelen aan een project dat weg is | Eerst de workspace | commentaar in `live/index.ts` |
| De key wordt vóór het maken gekeurd als dat kan | Dan is er niets half gemaakt. Bij één key per project kan het niet: er moet eerst een project zijn om hem aan te koppelen | – | commentaar in `projects/project-form.tsx` |
| Na een geweigerde key ververst de lijst niet | De eerste start verlaat haar scherm zodra er een project is; de fout zou niet te lezen zijn | Meteen verversen | idem |
| De herkomst staat in het zicht | Wie een project van zijn team wilde, zag geen aanwijzing | Onder "More options" | G31, A6 |
| Archiveren en links verwijderen zonder vraag, met "Undo" | Terugdraaien gaat boven bevestigen | Een bevestiging | DESIGN P8 |
| "Updates" toont geen eigen bestanden | De tijdlijn toont wat er gebeurde en gedeeld is; eigen werk staat bij "Files" | Elke gewijzigde notitie een regel | [`updates-toont-wat-gedeeld-is`](../../kennisbank/knowledge/besluiten/breinen/updates-toont-wat-gedeeld-is.md) (P43) |
| My agent houdt twee pagina's | Samenvoegen was groot werk | Eén pagina met tabbladen | P48, C5 |
| Drie verlaten projecten blijven luisteren | Teruggaan is dan direct, met hooguit drie extra stromen | Alles sluiten, of alles open houden | DESIGN P11, commentaar in `project/runtime.tsx` |
| De lijst wacht hooguit 1,2 s op de stand | Anders verspringt de volgorde onder de muis; een engine die start mag de lijst niet ophouden | Meteen tonen en later herschikken | commentaar in `projects/projects-page.tsx` |
| `suggestLook` geeft bij een onbekende naam nooit `sage`. Voor een treffer als "juridisch" en voor `colorFor` (geen bewaard uiterlijk) geldt dit niet | Grijs leest als uitgeschakeld. Waarom `colorFor` het wel toelaat, is niet vastgelegd | – | commentaar in `projects/look.ts` |
| Alleen `http` en `https` als link | Een link mag niets op de computer starten | Elk schema toestaan | commentaar in `app/backend/links.ts` |

Reden niet vastgelegd: de poort in de sleutel van de projectgegevens, geen "Undo" bij archiveren in de instellingen, een vast
mapje voor vastgemaakte projecten in de zijbalk, en de waarden onder de tabel van §8.

## 12. Verschillen tussen documentatie en code

De verschillen die het gedrag raken, staan in §13 van de [specificatie](spec.md) (K1 tot en met K11). Voor wie bouwt, tellen
ook deze:

| Document | Zegt | De code |
|---|---|---|
| `frontend-contract.md` §5.3 en §8 | Een mapkiezer, een instelbare standaardmap, en de app schrijft `AGENTS.md`; P1 tot en met P3 open | Geen van drie. P1 en P2 zijn besloten; de map blijft bij weghalen (P3) |
| `frontend-contract.md` §7.1 | `ProjectMeta` zonder `client` en `links`, op de server | Met beide, op het apparaat |
| `ontbrekende-server-routes.md` | De demo heeft leden en delen; "Updates" toont gewijzigde bestanden | Op slot in de demo; geen eigen bestanden |
| `live-doet-niet-alsof` | De demo zet alles aan | `recordings`, `members` en `sharing` staan uit (A69) |
| `ui-v2.md` | `#/p/:id/gesprekken`, titels van 40 pixels, een modelkeuze in het venster | `/opnames`, 30 pixels, geen modelkeuze |
| `ui-app` in de kennisbank | Oude Nederlandse teksten in het venster na een fout | Engels |
| README van `packages/bonzaiwork-brains` | De soort van teamkennis heet `project` | `shared` |
| `projectmodel` in de kennisbank | Uitgesloten mappen (G26) als grens | Uitsluiten bestaat niet meer |
| Commentaar in de app | "Vandaag", "Nieuw gesprek", een zandkleurige band | Namen van vroeger; het gedrag klopt |

## 13. Tests en metingen

De tests zijn voor deze specificatie niet opnieuw gedraaid, op één na: `project-folder-name.test.ts` draaide tijdens het
onderzoek en slaagde (14 tests). `project-folder.test.ts` kon in die omgeving niet laden, omdat `@bonzaiwork/policy` er niet
geïnstalleerd was. De rest is gelezen.

### 13.1 Server en gedeelde regels

| Bestand | Wat het bewijst |
|---|---|
| `packages/bonzaiwork-policy/test/project-folder-name.test.ts` | Elke stap van de naamregel: onveilige tekens, witruimte, randen, gereserveerde namen (ook met spaties vóór de extensie), alleen onzichtbare tekens, 80 en 81 codepunten, NFC tegen NFD, `sameFolderName` en `folderNameProblem` |
| `packages/bonzaiwork-brains/test/project-folder.test.ts` | Twee keer hetzelfde geeft één hub, één regel en één `AGENTS.md`; een workspace op de map geeft `project_exists`; het sjabloon van de gebruiker gaat voor; waar de regel komt en welke links tellen; twee aanvragen tegelijk; `agents.md` in kleine letters blijft; een link of bestand op de plek van de map; de datum in de tijdzone |
| `packages/bonzaiwork-brains/test/server-hooks.test.ts` | De route met het vastleggen, twee namen op één map, geen My agent, een nieuw project terwijl elders een sessie loopt, teamkennis weghalen als de workspace al weg is, een project weggehaald tijdens het ophalen, en teamkennis uitzetten zonder iets te verliezen |
| `packages/bonzaiwork-brains/e2e/brains.e2e.ts` | Tegen de echte server en engine: een client zonder token van de host mag geen projectmap maken, de host wel, en `sales` na `Sales` |

Draaien: `pnpm --dir packages/bonzaiwork-policy test`, `pnpm --dir packages/bonzaiwork-brains test`, en voor de e2e
`pnpm --dir packages/bonzaiwork-brains e2e`.

### 13.2 App

| Bestand | Wat het bewijst |
|---|---|
| `live/index.test.ts` | De server maakt de map en de app daarna de workspace op dat pad; geen workspace bij een geweigerde naam; My agent buiten `10 Projects`; eerst de teamkennis weg en dan de workspace; de workspace van upstream niet in de lijst; bestanden in delen van 1.000, met en zonder teamkennis |
| `live/meta.test.ts` | Oude gegevens zonder klant en links blijven leesbaar; `allowedModels` gaat eenmalig weg; kapotte links vallen weg |
| `live/extras.test.ts` | Geen leden en opnames; links nieuwste eerst; een ongeldige link raakt de gegevens niet; klanten uniek en gesorteerd |
| `live/default-folder.test.ts` | De drie stappen van de standaardmap; nooit een map in `10 Projects` |
| `app/backend/links.test.ts` | Welke adressen mogen, titel uit de host, volgorde, klanten |
| `demo/index.test.ts`, `demo/extras.test.ts` | Dezelfde sloten als live; mislukte sessies in de samenvatting; klant en zichtbaarheid bewaren; opruimen na weghalen |
| `projects/look.test.ts` | De vier starters herkend; vaste kleur per naam, nooit `sage` |
| `projects/new-project-dialog.test.tsx` | De knop, klant, sloten, één project bij twee keer Enter, niets bij alleen-lezen, geen mapkeuze, naamfouten bij het veld; en de hele stroom met teamkennis met fout, herstart, sluiten en een tweede poging |
| `project/project-model.test.ts` | Recente bestanden, datums, volgorde en bronnen van "Updates", geen regels voor bestanden, eigen bestanden van My agent |
| `project/files-tab.test.tsx` | Twee groepen, dubbele namen, alleen eigen bestanden uit een oude cache zonder teamkennis |
| `project/members-tab.test.tsx` | Zichtbaarheid en teamkennis apart; "Invite", niet "Add" |
| `project/updates-tab.test.ts` | "You" bij eigen wijzigingen, anders de naam |
| `app/features/chat/project-home.test.tsx` | Het commando om te delen alleen met teamkennis en nooit in My agent; één wisselaar tegelijk |
| `app/features/settings/group-project.test.tsx` | My agent zonder weghalen, archiveren en delen; de tekst bij weghalen met teamkennis |
| `app/features/onboarding/onboarding.test.tsx` | Het formulier bij de eerste start: eerst My agent en dan het project in `10 Projects`, niets dubbel na een geweigerde key of een ongeldige naam, en niets gemaakt als de key van de gebruiker geweigerd wordt |
| `demo/brains.test.ts` | De demo volgt de echte app: elk project in `10 Projects` met hub en `AGENTS.md`, vastgelegd als "Project gemaakt"; naamfouten en botsingen (ook met gearchiveerde projecten, met `Mijn agent`, en `A/B` tegen `A-B`); `personal_missing`; de eerste start; weghalen haalt ook de teamkennis weg en de naam is weer vrij; My agent weghalen of archiveren wordt geweigerd, bij een gewoon project niet |
| `app/features/brain/model.test.ts` | Voor dit onderwerp alleen `isSystemFile`: een bestand onder `_system` telt, een gewone `Index.md` niet |
| `app/lib/router.test.ts` | Elk adres van een project, met de oude adressen als alias |

Draaien: `pnpm --dir apps/bonzaiwork test`. De proef van de verpakte app
(`apps/bonzaiwork/scripts/smoke-packaged.mjs`) maakt het project `Smoke` en controleert de map in `10 Projects`, de hub en
de regel in de inhoudsopgave.

### 13.3 Niet getoetst

- De pagina "Projects": volgorde, zoeken, de status, de tweede regel, het menu en "Undo".
- Het tabblad "Links" in beeld, de strook met tabbladen en het parkeren van projecten. Van de kop is alleen de wisselaar
  getoetst.
- Het tabblad "Members" en de instellingen met teamkennis uit.
- De starters in het formulier, `focusComposerWhenReady`, en de rijen voor klant en zichtbaarheid in de instellingen.
- Dat de map er na weghalen nog op schijf staat, en dat opnieuw maken in de echte app het oude project teruggeeft. De demo
  toetst alleen dat de naam weer vrij is.
- Een andere poort (BG-02), een link met een poort zonder schema (OV-10), en een eigen project met de naam "OpenWork Chat"
  (BG-23).
- Dat de app niets zegt als een bestaande `AGENTS.md` de nieuwe instructies tegenhoudt (BG-07). Dat het bestand blijft staan,
  is wel getoetst, in `project-folder.test.ts` en `server-hooks.test.ts`.
- "Export": noch de inhoud van het bestand, noch wat de app toont als de server weigert (FR-142, BG-25).
- Er zijn geen metingen gevonden van de 1,2 seconde, het parkeren, of het gedrag op een echte Mac en Windows-pc
  **[NIET GEMETEN]**.

## 14. Code-kaart en herleidbaarheid

### 14.1 Waar wat staat

| Bestand | Wat |
|---|---|
| `policy/project-folder-name.ts` | Naamregel, gelijke mapnamen, waarom een naam niet mag |
| `policy/index.ts` | `10 Projects`, `_gedeeld`, `Mijn agent` |
| `brains/project-folder.ts` | Map, hub, regel in de inhoudsopgave, `AGENTS.md` |
| `brains/server-hooks.ts` | Routes, vastleggen, teamkennis weghalen |
| `brains/team-history.ts` | `projectsOf` en de geschiedenis per project |
| `brains/sync.ts` | `PROJECT_MADE`, "Eigen wijzigingen", vastleggen |
| `brains/brain-activity.ts` | `comparablePath` en `samePath` |
| `brains/template-files.ts` | Het meegeleverde sjabloon als import, met `10 Projects/.gitkeep`; gemaakt door een script, niet met de hand wijzigen |
| `sjabloon/10 Projects/.gitkeep` | De lege map in een nieuwe My agent |
| `sjabloon/_system/templates/Project.md` | Sjabloon van de hub |
| `sjabloon/_system/Index.md` | Inhoudsopgave met de kop `## Projects` |
| `sjabloon/_system/Registry.md` | Legt vast dat een project in `10 Projects` staat, met de hub direct in de map |
| `sjabloon/HARNESS/vault/project-create.md` | Werkwijze voor een AI die zelf een project maakt; wijkt af van de app (K11) |
| `server/routes/workspaces.ts`, `server/workspaces.ts` | Workspaces van upstream en het id uit het pad |
| `server/routes/workspace-default-model.ts` | Standaardmodel per workspace |
| `server/routes/files.ts` | Bestanden, bestandssessies en de map voor uploads |
| `server/server.ts`, `server/portable-files.ts`, `server/portable-opencode.ts`, `server/workspace-export-safety.ts` | De export van een project (§7.2) |
| `server/downstream-hooks.ts` | Het aanhaakpunt waar de hooks van BonzaiWork binnenkomen ([upstream-fork](../upstream-fork/plan.md)) |
| `app/backend/types.ts` | Typen, kleuren, iconen, `ATTENTION_ORDER`, de interface |
| `app/backend/queries.ts` | Sleutels, tijden, "Mijn agent" wordt "My agent" |
| `app/backend/errors.ts` | Van code naar zin |
| `app/backend/links.ts` | Regels voor links en klanten |
| `app/backend/personal.ts` | My agent kan niet weg of in het archief |
| `app/backend/knowledge.ts` | Teamgegevens weglaten als teamkennis uit staat |
| `live/index.ts` | `projects`, `config`, capabilities, `createWorkspaceAt` |
| `live/meta.ts` | Projectgegevens op het apparaat of de server |
| `live/extras.ts` | Leden, links, klanten |
| `live/default-folder.ts` | Waar My agent komt |
| `live/http.ts` | Aanvragen, tokens, herhalen, `probe` |
| `app/backend/models.ts` | `startModel`: het startmodel van een nieuw project ([modellen](../modellen/plan.md)) |
| `demo/index.ts`, `demo/extras.ts`, `demo/seed.ts` | De demo en haar voorbeelden |
| `demo/brains.ts` | My agent, geschiedenis en teamkennis in de demo; `recordProject` legt een nieuw project vast |
| `projects/projects-page.tsx` | Pagina "Projects" |
| `projects/use-listed-projects.ts` | Projecten en tellers voor de shell |
| `projects/new-project-dialog.tsx` | Venster "New project" |
| `projects/project-form.tsx` | Formulier, stappen bij het maken, fouten per veld |
| `projects/client-field.tsx` | Klantveld |
| `projects/look.ts`, `projects/look-picker.tsx` | Uiterlijk uit de naam; kiezer bij de eerste start |
| `projects/starters.ts`, `projects/starter-chips.tsx`, `app/copy/starters.ts` | Starters |
| `project/project-page.tsx` | Projectpagina, tabbladen, paneel |
| `project/frame.tsx`, `project/project-switcher.tsx` | Kop, strook, wisselaar |
| `project/files-tab.tsx`, `project/details.tsx` | "Files" en een rij van een bestand |
| `project/updates-tab.tsx`, `project/project-model.ts` | "Updates" en de regels erachter |
| `project/members-tab.tsx`, `project/settings-rows.tsx` | "Members"; rijen voor klant en zichtbaarheid |
| `project/links-tab.tsx` | "Links" |
| `project/recordings-tab.tsx` | "Meetings" |
| `project/runtime.tsx`, `project/store.ts` | Live-toestand en parkeren |
| `app/features/chat/project-home.tsx` | Beginscherm van een project |
| `app/features/chat/session-model.ts` | `documentTitle`: de titel van een bestand |
| `app/features/brain/use-add-shared.ts` | Teamkennis ophalen na het maken ([teamkennis](../teamkennis/plan.md)) |
| `app/features/home/model.ts` | `attentionProjectId`: bij welk project een beslissing hoort |
| `app/features/home/home-composer.tsx`, `app/features/sessions/new-session-page.tsx` | De knop "New project" als er nog geen project is |
| `app/features/settings/group-project.tsx`, `app/features/settings/project-settings.tsx`, `app/features/settings/shared.tsx` | Instellingen van een project |
| `app/features/shell/ui-store.ts`, `app/features/shell/sidebar.tsx`, `app/features/shell/app-shell.tsx`, `app/features/shell/command-palette.tsx` | Venster openen, zijbalk, sneltoetsen, palet |
| `app/features/shell/tab-sync.tsx` | `useTabsHousekeeping`: sluit de tabbladen van sessies van een gearchiveerd of weggehaald project |
| `app/components/prompt-dialog.tsx` | Venster voor "Rename" vanaf "Projects" |
| `app/components/ui/chip.tsx` | `StatusChip`: teken en woord van een status; in rust niets |
| `app/styles.css` | `[data-project-color]`: drie tinten per projectkleur ([ontwerpsysteem-en-teksten](../ontwerpsysteem-en-teksten/plan.md)) |
| `app/components/project-icon.tsx`, `app/components/open-folder-button.tsx`, `app/components/ui/choice-pills.tsx` | Icoon, map openen, pillen |
| `app/lib/router.ts`, `app/lib/shortcuts.ts`, `app/lib/tools.ts` | Adressen, sneltoetsen, `isSystemFile` |
| `app/copy.ts`, `app/copy/project.ts`, `app/copy/global.ts`, `app/copy/server.ts` | Teksten |
| `packages/bonzaiwork-policy/test/project-folder-name.test.ts` | Test van de naamregel |
| `packages/bonzaiwork-brains/test/project-folder.test.ts`, `packages/bonzaiwork-brains/test/server-hooks.test.ts` | Tests van de map en de route |
| `packages/bonzaiwork-brains/e2e/brains.e2e.ts` | Test tegen de echte server |
| De testbestanden van §13.2 | Tests van de app |
| `apps/bonzaiwork/scripts/smoke-packaged.mjs` | Proef van de verpakte app |

### 14.2 Van eis naar code en test

"–" betekent: geen test gevonden.

| Eisen in spec.md | Code | Tests |
|---|---|---|
| FR-001 | `brains/project-folder.ts`; `live/index.ts` › `projects.create` | `project-folder.test.ts`, `live/index.test.ts` |
| FR-002, FR-003 | `server/workspaces.ts` › `workspaceIdForPath` | – |
| FR-004 | `app/backend/queries.ts` › `useProjects` | – |
| FR-005 | `brains/team-history.ts` › `projectsOf`; `brains/server-hooks.ts` › `addShared`, `todayAccess`; `live/index.ts` › `liveProjects`, `attentionList` | `server-hooks.test.ts` (alleen voor teamkennis) |
| FR-006 | `live/index.ts` › `isUpstreamStarter`, `listWorkspaces` | `live/index.test.ts` |
| FR-007 | `live/index.ts` › `projects.create` | `new-project-dialog.test.tsx` (geen mapkeuze) |
| FR-008 tot en met FR-013 | `policy/project-folder-name.ts` | `project-folder-name.test.ts` |
| FR-014 tot en met FR-018 | `brains/project-folder.ts` › `makeNow` | `project-folder.test.ts`, `server-hooks.test.ts` |
| FR-019, FR-020 | `brains/project-folder.ts` › `hubContent`; `sjabloon/_system/templates/Project.md` | `project-folder.test.ts` |
| FR-021, FR-022 | `brains/project-folder.ts` › `withIndexLine`, `linksToProject` | `project-folder.test.ts` |
| FR-023 | `brains/project-folder.ts` › `queue` | `project-folder.test.ts` (twee tegelijk) |
| FR-024 | `brains/server-hooks.ts` › `projectFolder`, `ownChange`; `brains/sync.ts` › `PROJECT_MADE` | `server-hooks.test.ts` |
| FR-025 | `brains/server-hooks.ts` (`host-token`, alleen-lezen) | `brains.e2e.ts` (token) |
| FR-026 | `live/index.ts` › `projects.create`, `createWorkspaceAt` | `live/index.test.ts` |
| FR-027 | `app/features/shell/app-shell.tsx`, `command-palette.tsx`, `ui-store.ts`; `projects/projects-page.tsx`; `project/project-switcher.tsx`; `app/features/sessions/new-session-page.tsx`; `app/features/home/home-composer.tsx` | – |
| FR-028 tot en met FR-034 | `projects/new-project-dialog.tsx`; `projects/project-form.tsx` › `KeyField`, `asksKey` | `new-project-dialog.test.tsx` (niet voor FR-034) |
| FR-035 tot en met FR-038 | `projects/new-project-dialog.tsx` › `canCreate`, `running`; `projects/project-form.tsx` › `errorFor` | `new-project-dialog.test.tsx` |
| FR-039, FR-040 | `projects/project-form.tsx` › `create`, `abandon` | `onboarding.test.tsx` (de volgorde en een geweigerde key; niet `abandon`) |
| FR-041 | `app/backend/models.ts` › `startModel`, `projectModels`; `projects/project-form.tsx` › `create`; `live/index.ts` › `createWorkspaceAt` | `app/backend/models.test.ts` (de keuze van het model) |
| FR-042 | `projects/new-project-dialog.tsx` › `submit`; `projects/project-form.tsx` › `focusComposerWhenReady` | `new-project-dialog.test.tsx` (niet de focus) |
| FR-043 tot en met FR-045 | `projects/new-project-dialog.tsx` › `retry`; `app/features/brain/use-add-shared.ts` | `new-project-dialog.test.tsx` |
| FR-046 | `projects/project-form.tsx` › `reset` | – |
| FR-047 tot en met FR-050 | `projects/look.ts`; `app/backend/types.ts` | `look.test.ts` |
| FR-051 | `live/index.ts` › `colorFor`, `toProject` | – |
| FR-052 tot en met FR-054 | `projects/starters.ts`, `starter-chips.tsx`, `project-form.tsx` › `chooseStarter`; `app/copy/starters.ts` | `look.test.ts` (alleen het uiterlijk) |
| FR-055, FR-056 | `app/backend/links.ts` › `normalizeClient`, `distinctClients`; `live/extras.ts` | `links.test.ts`, `live/extras.test.ts` |
| FR-057 tot en met FR-069 | `projects/projects-page.tsx` (FR-064: `needOf`, `SecondLine`; FR-065, FR-066: `projectStatus`, `waitingChats`); `app/backend/types.ts` › `sortAttention`; `app/components/ui/chip.tsx` | `demo/index.test.ts` (alleen de volgorde van `sortAttention`) |
| FR-070 | `projects/projects-page.tsx` › `SpendValue` | – |
| FR-071 | `projects/projects-page.tsx` › `SkeletonRows` | – |
| FR-072, FR-073 | `live/index.ts` › `projects.update`; `server/routes/workspaces.ts` | – |
| FR-136 | `projects/projects-page.tsx` › `ProjectActions`; `app/components/prompt-dialog.tsx`; `app/features/settings/group-project.tsx` › `ProjectGroup` | – |
| FR-074 tot en met FR-077 | `live/index.ts` › `projects.update`; `projects/projects-page.tsx` › `ProjectActions`; `projects/use-listed-projects.ts`; `app/features/shell/tab-sync.tsx` › `useTabsHousekeeping` (FR-077) | `demo/brains.test.ts` (archiveren in de demo) |
| FR-078, FR-079 | `app/copy.ts` › `projects.removeBodyFor`; `ProjectActions`, `group-project.tsx` | `group-project.test.tsx` |
| FR-080 | `live/index.ts` › `projects.remove`; `ProjectActions`, `group-project.tsx` (het venster bij een fout) | `live/index.test.ts` (de volgorde), `demo/brains.test.ts` |
| FR-081 | `server/routes/workspaces.ts` (raakt de map niet) | – |
| FR-082 | `app/backend/personal.ts` | `demo/brains.test.ts` (weigeren), `group-project.test.tsx` (de knoppen) |
| FR-083 | `app/lib/router.ts` › `PROJECT_TABS`, `projectTabRoute` | `router.test.ts` |
| FR-084, FR-085 | `project/frame.tsx` › `projectTabAvailable`; `project/project-page.tsx` | – |
| FR-086, FR-088, FR-089 | `project/frame.tsx` › `ProjectHeader`, `ProjectTabStrip` | `project-home.test.tsx` (alleen de wisselaar in de kop) |
| FR-087 | `project/project-switcher.tsx`; `app/features/shell/ui-store.ts` | `project-home.test.tsx` |
| FR-090, FR-091 | `project/project-page.tsx` › `TabFrame`, `ProjectMissing` | – |
| FR-092 | `project/runtime.tsx`; `project/store.ts` | – |
| FR-093 tot en met FR-097 | `app/features/chat/project-home.tsx` | `project-home.test.tsx` (de wisselaar) |
| FR-098 | `app/features/chat/project-home.tsx` › `Suggestions` | `project-home.test.tsx` |
| FR-099 | `app/features/chat/project-home.tsx` › `ProjectHome` (`newest`), `trailingQuestion`, `useOpenQuestion`, `ContinueLink`; `app/backend/knowledge.ts` › `isShareText` | – |
| FR-100 | `project/project-model.ts` › `recentDocuments`, `ownFiles`; `app/features/chat/project-home.tsx` › `RecentDocuments`, `DocumentCard`, `cardMetaParts` | `project-model.test.ts` (de keuze van de bestanden, niet de kaart) |
| FR-101 tot en met FR-106 | `project/files-tab.tsx`, `details.tsx`; `app/features/chat/session-model.ts` › `documentTitle` (FR-103); `project/details.tsx` › `DocumentRow` ("Show in folder", FR-103); `app/lib/tools.ts` › `isSystemFile` | `files-tab.test.tsx` (FR-102, FR-104, FR-105), `app/features/brain/model.test.ts` (`isSystemFile`) |
| FR-107 | `project/project-model.ts` › `ownFiles` | `project-model.test.ts` |
| FR-108 | `project/files-tab.tsx`; `live/index.ts` › `uploadToInbox` | – |
| FR-109 | `live/index.ts` › `config.files` | `live/index.test.ts` |
| FR-110 tot en met FR-113 | `project/project-model.ts` › `buildUpdates`, `groupByDay` | `project-model.test.ts`, `updates-tab.test.ts` |
| FR-114, FR-115 | `project/updates-tab.tsx` | – |
| FR-139 | `project/updates-tab.tsx` › `EventRow`, `Feed`, `brainAuthorLine` | `updates-tab.test.ts` (wie iets deelde) |
| FR-140 | `project/updates-tab.tsx` › `RoutinesSection`, `useRunRoutine` | – |
| FR-116 | `live/index.ts` › `toProject`, `projects.update` | – |
| FR-117 | `project/settings-rows.tsx` › `VisibilityPills`; `projects/new-project-dialog.tsx` | `new-project-dialog.test.tsx` |
| FR-118 | `project/members-tab.tsx`; `live/extras.ts` | `live/extras.test.ts` (lege ledenlijst) |
| FR-119, FR-120 | `project/members-tab.tsx` | `members-tab.test.tsx` |
| FR-121 tot en met FR-123 | `app/backend/links.ts`; `live/extras.ts`; `project/links-tab.tsx` | `links.test.ts`, `live/extras.test.ts` |
| FR-124 tot en met FR-126 | `project/links-tab.tsx` | – |
| FR-137, FR-138 | `project/links-tab.tsx` › `AddLinkDialog`, `LinkRow`, `LinksTab`; `app/copy/project.ts` › `links` | – |
| FR-127 | `app/features/settings/group-project.tsx`; `project/settings-rows.tsx` | `group-project.test.tsx` (deels) |
| FR-141 | `app/features/settings/shared.tsx` › `InlineTextRow`; `group-project.tsx` › `ProjectGroup`; `project/settings-rows.tsx` › `ClientRow` | – |
| FR-142 | `app/features/settings/group-project.tsx` › `ProjectGroup`; `live/index.ts` › `projects.exportUrl`; `server/server.ts` › `exportWorkspace` | – |
| FR-128 | `live/index.ts` › `projects.update` (alleen projectgegevens) | – |
| FR-129 | `app/features/settings/project-settings.tsx` | – |
| FR-130 | `live/index.ts` › `config.setInstructions` | – |
| FR-131, FR-132 | `live/meta.ts` › `deviceMetaStore`, `readMeta` | `live/meta.test.ts` |
| FR-133 | `live/index.ts` (de proeven bij de start); `live/meta.ts` › `serverMetaStore` | – |
| FR-134, FR-135 | `demo/index.ts` › `projects`; `demo/brains.ts` › `recordProject`; `demo/extras.ts` › `forget` | `demo/brains.test.ts`, `demo/index.test.ts`, `demo/extras.test.ts` |

## 15. Herbouwen: volgorde, afhankelijkheden en valkuilen

### 15.1 Wat er eerst moet zijn

1. [upstream-fork](../upstream-fork/spec.md): de server met workspaces en het aanhaakpunt.
2. [my-agent-opslag](../my-agent-opslag/spec.md) en [my-agent](../my-agent/spec.md): zonder My agent is er geen plek voor een
   project.
3. [frontend-contract-en-demo](../frontend-contract-en-demo/spec.md) en
   [ontwerpsysteem-en-teksten](../ontwerpsysteem-en-teksten/spec.md): de interface en de onderdelen van de schermen.
4. [litellm-en-keys](../litellm-en-keys/spec.md) en [modellen](../modellen/spec.md): de key en het startmodel.

[teamkennis](../teamkennis/spec.md), [routines](../routines/spec.md), [opnames](../opnames/spec.md) en
[documentpaneel](../documentpaneel/spec.md) bouwen op projecten en kunnen later.

### 15.2 Volgorde

1. **Beslis eerst OV-01**: projectgegevens op het apparaat of op de server. Dit bepaalt `MetaStore`. Een route op de server
   haalt BG-01, BG-02 en RG-19 weg.
2. De naamregel, met zijn tests. Alles leunt erop.
3. De projectmap op de server, met de tests voor herhalen, tegelijk en links op schijf.
4. De route, het vastleggen, en de afspraak bij een lopende sessie.
5. De backend van de app: maken, lijst, hernoemen, weghalen; en meteen dezelfde regels in de demo.
6. Het venster, dan de pagina "Projects".
7. De projectpagina met kop en tabbladen, dan "Files", "Updates" en "Links".
8. Als laatste de delen achter de vlag.

### 15.3 Valkuilen

- **Het id hangt aan het pad.** Elke wijziging aan het pad maakt een ander project: andere sessies, routines en key. Dit
  geldt ook voor een andere schrijfwijze van hetzelfde pad; gebruik de schrijfwijze die op schijf staat.
- **Vergelijk mapnamen altijd met `sameFolderName`.** Mac en Windows onderscheiden hoofdletters meestal niet, Linux wel, en
  een Mac kan een é anders opslaan dan Linux.
- **Tel codepunten, geen tekens van JavaScript.** Een emoji telt anders dubbel.
- **Vervang in het sjabloon met een functie.** In een gewone vervanging is `$` in een projectnaam een patroon.
- **Zet de vaste route vóór `/:workspaceId`.**
- **Twee aanvragen tegelijk** wissen elkaars regel in de inhoudsopgave zonder een wachtrij.
- **Leg niet vast onder een lopende sessie.** Anders staat haar werk in de geschiedenis als "Project gemaakt".
- **Ververs de lijst niet te vroeg.** De eerste start verdwijnt zodra er een project is (FR-040).
- **Een nieuw project is meteen de eerste workspace** in de lijst van upstream (`activeId`). Gebruik die volgorde niet als
  volgorde voor de gebruiker.
- **De lijst van bestanden stopt bij 1.000.** De eerste bouw las één keer en toonde de rest niet (A17, G40).
- **Upstream maakt zelf een workspace** "OpenWork Chat" bij een lege server. Filter op naam én pad, anders verdwijnt een
  project van de gebruiker met die naam (A18, G41). De huidige code vergelijkt van het pad alleen de laatste mapnaam, en die
  is bij een eigen project met deze naam gelijk. Sluit bij herbouw een map in `10 Projects/` uit van het filter (BG-23).
- **De stroom met gebeurtenissen herhaalt niets.** Laad alles opnieuw na een verbroken verbinding.
- **Het venster kan sluiten terwijl er iets loopt.** Sluiten stopt het wachten, niet het werk op de server (A13).

### 15.4 Wat de tests als aanvaller bewaken

- Een link of een bestand op de plek van een projectmap: er wordt niets geschreven (NFR-01).
- Namen die door het systeem zelf gebruikt worden, onzichtbare tekens, en punten en spaties aan de randen.
- Dezelfde map via een andere naam (`A/B` en `A-B`), en dezelfde naam in andere hoofdletters.
- Een link als `javascript:` of een ander schema: geweigerd bij het toevoegen én bij het lezen van bewaarde gegevens.
- Een bestand in de projectmap onder `_gedeeld/` dat zich voordoet als bestand van het team: de lijst laat het weg.
- Een project weghalen terwijl zijn teamkennis nog wordt opgehaald: er blijft geen kloon of koppeling achter.
- Een client zonder het token van de host.

### 15.5 Niet overnemen

- De tweede kiezer voor uiterlijk in `group-project.tsx`, en de tweede versie van status en volgorde in
  `use-listed-projects.ts`. Bouw elk één keer.
- `capabilities.projectMeta`: geen scherm gebruikt het.
- `copy.ui2.project.band.newProject`: alleen in een test gebruikt.
- Het woord `nieuwsbrief` in de zesde regel van `RULES`: de tweede regel vangt het al.
- De regel voor een oud veld (`withoutModelLists`): alleen nodig voor bestaande apparaten.
- De Nederlandse namen "Jij" in `config.audit`, en het kromme Engels van BG-21.
- `serverMetaStore`, de servertak van `summary` en `usage`: bouw ze pas met de route, en test ze dan. Nu worden ze nooit
  bereikt.
- De map voor uploads (BG-09): kies eerst waar een bestand hoort (OV-02).

## 16. Open werk

| Wat | Waarom | Vraag of grens |
|---|---|---|
| Een route voor projectgegevens, met overzetten van wat op het apparaat staat | Archief, klant en links verdwijnen nu met de opslag van de app | OV-01, BG-01, BG-02 |
| Uploads op een plek die "Files" toont | De melding zegt dat het gelukt is, maar de gebruiker ziet het bestand niet | OV-02, BG-09 |
| Een melding als een nieuw project een bestaande map overneemt of instructies vervallen | Nu gebeurt het stil. `written` is er al, maar gaat niet naar de app | OV-05, BG-07 |
| Routines en de key opruimen bij weghalen | Een routine blijft anders mislukken | OV-04, BG-08 |
| Bepalen wat alleen-lezen tegenhoudt | Vastmaken, archiveren en de beschrijving werken door | OV-03 |
| Bepalen wat archiveren stilzet | Teamkennis en routines lopen door | OV-07, BG-14 |
| Na een geweigerde key gewijzigde velden alsnog bewaren | Ze gaan nu verloren | BG-16 |
| Links aan de AI geven, of de zin aanpassen | De tekst belooft meer dan de code doet | OV-08 |
| Een link als `localhost:3000` toestaan | Waarschijnlijk onbedoeld geweigerd | OV-10 |
| Een beschrijving in de hubnotitie | De samenvatting blijft nu leeg | OV-06 |
| Een hernoemde of verplaatste projectmap volgen | Het project wijst anders naar niets | OV-11, BG-06 |
| Nagaan of een commandopil als commando werkt | Zo niet, dan misleidt hij | OV-09 |
| Tests voor de pagina "Projects", "Links" in beeld, en weghalen gevolgd door opnieuw maken | Nu niet getoetst | §13.3 |
| Een eigen project "OpenWork Chat" niet verbergen | Het wordt gemaakt maar verschijnt nooit | BG-23 |
| Een bevestiging van "Link removed" op de gewone plek, en een fout bij "Undo" als foutmelding | Nu staan ze omgekeerd | BG-24 |
| Bij een geweigerde export zeggen waarom, en de keuze geven | De server kent `include` en `exclude`, de app gebruikt ze niet | BG-25 |
| Meten op een echte Mac en Windows-pc | Nog nooit gedaan | SC-03 |
