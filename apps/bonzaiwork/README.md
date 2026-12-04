# @bonzaiwork/app: de BonzaiWork-UI

De werkapp van BonzaiWork: één werkplek voor sessies met AI, projecten, opgenomen gesprekken, taken, routines,
breinen en de agenda. De app opent op **Voor jou** (wat op je wacht, wat loopt, wat gebeurde terwijl je weg was).
Bovenin staan je open sessies als tabbladen; projecten zijn containers met tabbladen. Dit is de nieuwe UI (v2),
een volledige vervanging van de oude opzet met "Vandaag", zonder feature flag. Ontwerp en besluiten:
[`docs/bonzaiwork/ui-v2.md`](../../docs/bonzaiwork/ui-v2.md). Wat nog op de server wacht:
[`docs/bonzaiwork/ontbrekende-server-routes.md`](../../docs/bonzaiwork/ontbrekende-server-routes.md). De oude
opzet ([`ui-ux-overhaul.md`](../../docs/bonzaiwork/ui-ux-overhaul.md)) blijft staan als achtergrond.
Gebouwd volgens het frontend-contract (`docs/bonzaiwork/frontend-contract.md`) en de ontwerpregels uit
`DESIGN.md`; waar de schetsen afwijken staat in `ui-v2.md`. De Electron-entry en het verpakken staan in
`desktop-main/` en `scripts/`; zie `docs/bonzaiwork/README.md` voor het geheel.

Twee woorden die je overal tegenkomt:

- Een **sessie** is een gesprek met de AI (technisch een chat in de engine).
- Een **gesprek** is een opgenomen overleg met transcript en verslag.

De knop "Nieuw gesprek" (zijbalk, "+" in de tabbalk, ⌘N) start een sessie; dat label komt zo uit de schets.

```bash
pnpm --filter @bonzaiwork/app dev          # http://localhost:5183 (demo, zonder server)
pnpm --filter @bonzaiwork/app typecheck
pnpm --filter @bonzaiwork/app test         # vitest: router, tabbladen, planning, markdown, v2-engine, serverfouten, …
pnpm --filter @bonzaiwork/app build        # dist/, relatieve paden voor file:// in Electron
pnpm --filter @bonzaiwork/app icons        # app-iconen opnieuw maken in resources/icons/ (zie hieronder)
```

**App-iconen.** `scripts/make-icons.mjs` maakt alle iconen (`icon.icns`, `icon.ico`, `icon.png`, `linux/` en
`icon.svg`, de tekening op 1024 px) uit de witte bonsai in `public/favicon.svg` op `--primary` uit
`src/styles.css`. Pas je een van die twee of de tekening in het script aan, draai dan `icons` en commit de
uitvoer: het verpakken gebruikt alleen de gecommitte bestanden en maakt nooit zelf iconen. Het script heeft
Chromium nodig (`pnpm --filter @bonzaiwork/app exec playwright-core install chromium`, of
`PLAYWRIGHT_BROWSERS_PATH` naar een geïnstalleerde). De CI draait
`node apps/bonzaiwork/scripts/make-icons.mjs --check`; dat heeft geen browser nodig en faalt als er een bestand
ontbreekt of niet klopt, of als `icon.svg` niet meer bij de favicon, de kleur of de tekening in het script past
(ook die voor 16, 24 en 32 px). De PNG-, ICO- en ICNS-bestanden vergelijkt de check alleen met elkaar, niet met
de bron: draai daarom altijd `icons`, en pas de bestanden nooit met de hand aan.

## Twee backends, één interface

Alle schermen praten met `Backend` (`src/backend/types.ts`). `src/backend/select.ts` kiest er één; beide
zijn een eigen chunk.

| Backend | Wanneer | Wat |
| --- | --- | --- |
| **Live** (`src/backend/live/`) | In de desktopshell (`window.__OPENWORK_ELECTRON__`), of in dev met `?server=…&token=…` | De lokale OpenWork-server, de native OpenCode v2-engine per project (`/workspace/:id/opencode2/api/…`, SSE-events) en de BonzaiWork-routes (`/bonzaiwork/keys/…`). |
| **Demo** (`src/backend/demo/`) | Overal anders, zoals `pnpm dev` zonder server | Draait in de browser: voorbeeldprojecten, streamende antwoorden met stappen, toestemmingen, vragen, foutstaten, routines met gemiste runs, en voorbeelddata voor wat live nog op een route wacht (gesprekken, leden, links, taken; vooral `extras.ts`). Staat in `localStorage`. |

Demo-schakelaars in de URL (vóór de `#`): `?demo=leeg` begint zonder projecten, `?sleutel=gebruiker`
zet keys per gebruiker (O1), `?voorkeur=geen` geeft een key zonder voorkeursmodellen. Voor de persoonlijke agent
op Voor jou en Taken: `?agent=uit` (staat uit), `?agent=leeg` (aan, nog niets gevonden), `?agent=avond`
("Dag afsluiten"). Typ in een sessie "budget op" of `#fout` voor de foutstaten.

Live in dev: start de server zoals in `docs/bonzaiwork/README.md` ("Ontwikkelen") en open
`http://127.0.0.1:5183/?server=http://127.0.0.1:8787&token=dev&hostToken=dev-host` (de server staat CORS alleen
toe voor `http://127.0.0.1:5183`, dus niet voor `localhost`). Zonder `hostToken` is de app alleen-lezen. Zonder
`OPENWORK_APPROVAL_MODE=auto` (de desktopshell zet dat) wachten schrijfacties 30 s op goedkeuring en geeft de
server `write_denied`.

### Wat de live backend doet

- **Projecten** zijn workspaces. Kleur, icoon, beschrijving, klant, vastzetten en archiveren horen bij de
  metadata-routes uit contract §7; zolang `/bonzaiwork/projects` een 404 geeft, bewaart de app ze per
  apparaat (`meta.ts`, `capabilities.projectMeta`).
- **Sessies** via de v2-engine: berichtpagina's, prompt (met `steer` tijdens een run), stoppen, terugdraaien en
  herstellen, afsplitsen, model en agent per sessie. Events zijn hints; na een run haalt de app de historie
  opnieuw op.
- **Bijlagen** gaan naar de inbox van het project, in OpenWorks eigen promptformaat.
- **Toestemmingen en vragen** als kaart boven de composer en op Voor jou; ⏎/esc/1–9 werken alleen op de
  gefocuste kaart, nooit window-breed.
- **Voor jou** komt uit één poll (`attention.list()`, 10 s) in plaats van vijf klokken; `chats.recent(n)`
  voedt het palet en "Terwijl je weg was".
- **Projectinstellingen** in vijf groepen (Project · Agent · Toegang · Brein · Technisch) met eerst een
  Overzicht: key en modellen, instructies, werkwijzen (skills en commando's), connecties, het brein, extra mappen
  en activiteit. Bestanden is een eigen tabblad van het project. Globale skills en commando's zijn alleen-lezen.
- **Serverfouten** worden Nederlands (`http.ts`); de Engelse zin van de server blijft op `detail`.
- **Agenda** (contract §7.6, [`docs/bonzaiwork/agenda.md`](../../docs/bonzaiwork/agenda.md)): statusrij in de
  zijbalkvoet, niet-modaal paneel (⌘J) met Dagkaart, weekstrook, tijdlijn, wijzigen en ongedaan maken,
  "Boek in een sessie" en de Bridge-post per project. Rekent met `@bonzaiwork/agenda/model`, net als de server;
  zonder agenda op de server staat de rij op slot.
- **Routines, verbruik en zoeken in inhoud** hebben de §7-routes nodig en tonen tot dan hun vergrendelde
  staat (DESIGN.md P4).
- **Nieuw in v2 zonder route** (gesprekken, leden, delen met het team, links, alle sessies over projecten heen,
  taken, de gatewaystatus en meer): de app doet live nooit alsof iets werkt. Wat hij kan afleiden uit bestaande
  routes leidt hij af; de rest staat zichtbaar op slot, gestuurd door `capabilities` in `backend/types.ts`
  (`recordings`, `members`, `sharing`). Links werken wel: ze staan in de projectmeta, op de server of alleen op
  dit apparaat (`capabilities.links`). Taken gebruikt de bestaande `/bonzaiwork/today`-routes. Per functie staat
  in [`ontbrekende-server-routes.md`](../../docs/bonzaiwork/ontbrekende-server-routes.md) wat er nu gebeurt en welke
  route nodig is.

De UI importeert niets uit `apps/app`: de server- en engineclient zijn eigen code. Upstream-wijzigingen in
hun UI raken deze app dus niet.

## Stack en vormgeving

Vite 6, React 19, TypeScript (strict, geen `any`; `as` vrijwel alleen als `as const`), Tailwind CSS v4, Base UI,
TanStack Query, zustand, marked + DOMPurify, lucide-react.

- **Lettertype**: Manrope (variabel, `@fontsource-variable/manrope`, alleen de Latijnse subset laadt). Tekst
  op 500, koppen op 600. Paginatitels zijn 40px, op de telefoon (onder 640px) 32px (bewust groter dan DESIGN.md
  V1, zie `ui-v2.md`).
- **Kleuren** (`src/styles.css`): een warme steenkleurige shell (#E9E8E2) voor tabbalk en zijbalk, daarin één
  witte inhoudskaart; zand (#F2E9E4) voor de projectband en documentkaarten; ink-neutralen (#232323 tot wit) en
  één elektrisch blauw (#0000D2) voor de primaire actie, links, focus en "bezig". In donker (volgt het systeem,
  of de keuze in Weergave): een bijna zwarte shell met een donkere kaart erop en een lichter blauw. Alle
  tekstkleuren halen WCAG AA.
- **Vormen**: knoppen, velden en navigatie als pil, kaarten en dialogen met 24px hoeken, menu's 16px,
  nauwelijks schaduw. De open plek in de zijbalk en het open tabblad zijn een witte pil op steen.

## Structuur

```
src/
  main.tsx, app.tsx      opstart, hash-router, eerste-start-poort, lazy pagina's, skeletten
  copy.ts, copy/         alle teksten (Nederlands, DESIGN.md C1–C7); zie "Copy" hieronder
  styles.css             tokens, thema's (licht en donker), prose, reduced motion
  backend/               types (Backend, Capabilities, AttentionItem), queries, demo/, live/
  components/            merk, paginakop (`top-bar.tsx`), projecticoon, prose
  components/ui/         primitieven op Base UI: Button, Field, Dialog/Sheet, Menu, Select, Tooltip, Toast,
                         Popover, Tabs, SegmentedControl, RadioCards, ChoicePills, Checkbox, Switch, Avatar,
                         Disclosure, Chip/StatusChip, Callout, Progress, Command (palet), Kbd-rij
  features/
    shell/               app-shell, tabbalk met sessies (tabs-model, tabs-store, tab-sync), zijbalk,
                         gebruikersmenu, ⌘K-palet, sneltoetsenblad, ui-store
    home/                Voor jou: kaarten die op je wachten, Bezig, Terwijl je weg was, composer met projectkeuze
    today/               de persoonlijke agent op Voor jou: Start hier, Dag afsluiten, kaarten uit mail en
                         Slack, Gedachte parkeren, agent-instellingen
    tasks/               Taken: Te laat, Vandaag, Deze week, Later
    sessions/            Sessies (alle sessies over projecten heen) en Nieuw gesprek (`#/nieuw`)
    chat/                sessieweergave (Antwoord en Bronnen), composer, kaarten, stappenvouw, documentpaneel
                         (?bestand=), sessiemenu en Sessie-info, projecthome (tab Sessies)
    project/             projectpagina: band met wisselaar, tabbladen (Gesprekken, Bestanden, Updates, Leden,
                         Links), projectruntime
    projects/            Alle projecten, dialoog Nieuw project (met klant en zichtbaarheid), uiterlijk en starters
    recordings/          Gesprekken: lijst, en per gesprek verslag, transcript en "gecontroleerd"
    onboarding/          #/welkom, één scherm
    settings/            projectinstellingen (vijf groepen + Overzicht) en app-instellingen
    routines/            gegroepeerde lijst, fix op de rij, editor als zin
    agenda/              statusrij, paneel, Dagkaart, weekstrook, editor, boeken
    brain/               Jouw agent (persoonlijk brein), projectbrein, Actie nodig-kaart, kennis, geschiedenis,
                         koppelen
    feedback/            dialoog Feedback sturen
  lib/                   router, sneltoetsen (één tabel), opmaak (nl-NL), planning (DST), tools in woorden,
                         markdown, breakpoints (`use-media.ts`), idle, lazy modules, de app-naam in de
                         macOS-menubalk (`native-app-name.ts`, zie docs/bonzaiwork/README.md "Branding")
```

Routes (hash, zodat de build ook vanaf `file://` werkt), uit `src/lib/router.ts`:

| Route | Scherm |
| --- | --- |
| `#/` | Voor jou; `#/vandaag` en `#/voor-jou` komen hier ook uit |
| `#/taken` | Taken |
| `#/sessies` | Alle sessies over projecten heen ("Alles" bij Recente sessies) |
| `#/nieuw[/:id]` | Nieuw gesprek: grote composer, met een project voorgekozen als `:id` er is |
| `#/gesprekken` | Gesprekken (opgenomen overleggen) |
| `#/gesprekken/:id` | Eén gesprek: verslag, transcript, project koppelen |
| `#/projecten` | Alle projecten (lijst, archief, nieuw) |
| `#/p/:id` | Project · Sessies (de projecthome) |
| `#/p/:id/c/:sessie` | Een sessie (een geopend document als `?bestand=<pad>` in de hash) |
| `#/p/:id/gesprekken` | Project · Gesprekken |
| `#/p/:id/bestanden` | Project · Bestanden |
| `#/p/:id/updates` | Project · Updates (activiteit en routines) |
| `#/p/:id/routines[/:rid]` | Routines van het project, binnen het tabblad Updates |
| `#/p/:id/leden` | Project · Leden (en zichtbaarheid) |
| `#/p/:id/links` | Project · Links |
| `#/p/:id/instellingen[/:groep]` | Project · Instellingen; `project`, `agent`, `toegang`, `brein`, `technisch`. Oude secties (`general`, `key`, `instructions`, `skills`, `commands`, `connections`, `permissions`, `activity`) blijven als alias; `files` gaat naar Bestanden en `brain` naar de groep Brein. |
| `#/p/:id/brein` | Project · Instellingen › Brein |
| `#/routines[/:rid]` | Routines van alle projecten (via het gebruikersmenu) |
| `#/brein` | Jouw agent (het persoonlijke brein; via het gebruikersmenu) |
| `#/instellingen[/:groep]` | App-instellingen; `toegang`, `weergave`, `agenda`, `agent` (Agent voor Voor jou en Taken), `breinen`, `alle`, `technisch` |
| `#/welkom` | Eerste start; zonder projecten gaan de pagina's buiten een project (Voor jou, Taken, Sessies, Nieuw gesprek, Gesprekken, Projecten, Routines, Jouw agent, Instellingen) hierheen |

Een onbekend id of pad geeft een niet-gevonden-staat in de kaart; de zijbalk en de tabbalk blijven staan.

### Shell

Het venster (`features/shell/app-shell.tsx`) is een steenkleurige shell met bovenin de tabbalk, links de zijbalk
en de pagina in een witte kaart. Er is geen pagina-bovenbalk en geen Details-kolom meer.

- **Tabbalk** (`tab-bar.tsx`, de sleepzone van het venster in Electron: `data-titlebar="tabs"`): links de knop
  voor de zijbalk (⌘/) en terug/vooruit (⌘[ / ⌘]); dan de open **sessies** als tabbladen met "+" voor een nieuw
  gesprek; rechts de Bonzai Gateway-pil (`gateway-pill`), die alleen zegt of er een key gekoppeld is en naar
  Toegang leidt. Een sessie openen geeft haar een tabblad (`tab-sync.tsx`); de titel volgt de naam die de engine
  kiest. De tabbladen blijven na een herstart bewaard op dit apparaat (`localStorage`, `bonzaiwork.tabs.v1`,
  hoogstens 20). Het × (ook middelklik en ⌘⇧W) haalt alleen het tabblad weg: de sessie wordt niet
  gearchiveerd. Was het de open sessie, dan opent de rechterbuur, anders de linker, anders het project.
  Verplaatsen gaat door te slepen, met Alt+Shift+←/→ op een gefocust tabblad of via het palet. Passen ze niet,
  dan scrollt de strook opzij met een vervaagde rand en toont "Alle open tabs" de hele lijst. Tabbladen van een
  verwijderd of gearchiveerd project verdwijnen vanzelf.
- **Zijbalk** (`sidebar.tsx`, steen, 256px): merk en zoeken (⌘K); de witte knop "Nieuw gesprek" (⌘N,
  `sidebar-new-chat`); de navigatie Voor jou, Taken, Projecten en Gesprekken (tellers bij Voor jou, Taken en
  Gesprekken); "Vastgemaakt" (vastgezette projecten en sessies); "Recente sessies" (hoogstens acht, met "Alles"
  naar `#/sessies`). Onderaan de agenda-statusrij (`agenda-pill`), Instellingen en het gebruikersmenu. Op desktop
  klapt ⌘/ hem in; dat onthoudt het apparaat.
- **Gebruikersmenu** (`user-menu.tsx`, testid `help-menu`): je naam of "Jij", met Jouw agent, Routines (met
  teller), Sneltoetsen, Feedback sturen, Over BonzaiWork (naar Instellingen › Technisch) en de versies en de
  enginestatus als rijen. Een gestopte engine toont hier een icoon en "Opnieuw proberen".
- **Breedtes** (`lib/use-media.ts`): vanaf 1024px staat de zijbalk als kolom naast de kaart; daaronder is hij een
  uitschuifpaneel achter de menuknop in de tabbalk. Onder 640px loopt de kaart tot de rand van het scherm en
  vallen terug/vooruit weg. Er is geen onderste tabbalk op de telefoon. Een geopend document in een sessie staat
  als kolom naast het antwoord zodra de sessie zelf breed genoeg is (ongeveer 840px, gemeten in `chat-view.tsx`);
  anders als sheet. Vanaf 1280px kan de agenda als vaste kolom openstaan.
- **Projectruntime**: `ProjectRuntimeProvider` zit in de projectpagina (en Jouw agent), niet in de shell; de
  laatste drie runtimes blijven geparkeerd en worden losgelaten als het venster verborgen raakt.
- **Sneltoetsen**: één tabel in `src/lib/shortcuts.ts`. De listener in de app-shell, het palet, tooltips, menu's en
  het sneltoetsenblad lezen dezelfde tabel; Windows en Linux tonen Ctrl in plaats van ⌘.

  | Toets | Wat |
  | --- | --- |
  | ⌘0 | Voor jou |
  | ⌘K | Zoeken (palet) |
  | ⌘N | Nieuw gesprek (`#/nieuw`, in het open project als er een is) |
  | ⌘⇧N | Nieuw project |
  | ⌘⇧P | Project wisselen (de wisselaar op de projectpagina, elders het palet) |
  | ⌘1…9 | Vastgezet project 1 tot en met 9 |
  | ⌘J | Agenda |
  | ⌘/ | Zijbalk in- of uitklappen (onder 1024px: het uitschuifpaneel) |
  | ⌘, | Instellingen |
  | ⌘[ / ⌘] | Terug / vooruit |
  | ⌘⇧/ | Sneltoetsen tonen |
  | ⌘⇧U | Alles gezien (gaat eerst naar Voor jou) |
  | ⌘⇧G | Gedachte parkeren, vanaf elke pagina |
  | ⌘⇧W | Tab sluiten (alleen in de desktop-app) |
  | ⌘⇧] / ⌘⇧[ | Volgende / vorige tab (alleen in de desktop-app) |

  ⌘W blijft van het venstermenu. De drie tabtoetsen zijn in een browser van de browser zelf; de app luistert er
  wel naar, maar toont ze alleen in de desktop-app (`desktopOnly`). Losse toetsen (⏎, esc, 1–9) horen bij de
  gefocuste kaart en staan niet in de tabel. Akkoorden doen niets zolang de focus in een dialoog of menu staat,
  behalve ⌘J en ⌘⇧/.

### Copy

Alle teksten staan in `src/copy.ts`, bereikbaar als `copy`. De gebieden van vóór v2 staan daar zelf: onder meer
`home` en `today` (Voor jou en de persoonlijke agent), `shell` (inclusief de labels van de sneltoetsen),
`project`, `attention` (kaarten per soort), `chat`, `chatList`, `permission`, `question`, `projects`,
`newProject`, `onboarding`, `settings`, `routines`, `palette`, `brain`, `agenda`, `feedback`, `errors`, `ui` en
`common`. Wat v2 toevoegt staat per gebied in een eigen bestand onder `src/copy/` en hangt onder `copy.ui2`:
`shell.ts` (zijbalk, tabbalk, gatewaypil, gebruikersmenu, Nieuw gesprek, Sessies), `session.ts` (sessieweergave,
sessiemenu, document, Bronnen, composer), `project.ts` (band, tabbladen, Leden, Links, Updates), `home.ts`
(Voor jou, Taken) en `global.ts` (Gesprekken, Projecten, Nieuw project, Instellingen). Zo zitten parallelle
wijzigingen elkaar niet in de weg. Geen feature-lokale copybestanden. Regels: verb-first, zin-case, nooit
"LiteLLM", "workspace", "MCP" of een model-id in een rij; een actie houdt zijn naam door de flow
("Nu uitvoeren" → "Gestart").

## Kwaliteit

- **Snel**: alleen Voor jou en de shell zitten in de eerste chunk; elke andere pagina (project, sessies, taken,
  gesprekken, projecten, routines, instellingen, Jouw agent, welkom) laadt als eigen chunk bij het eerste bezoek.
  De projectpagina laadt al vooruit zodra een aanwijzer, vinger of focus op een projectlink komt, en anders in
  rusttijd. Het palet, dialogen, het sneltoetsenblad en het agendapaneel laden bij eerste gebruik; Base
  UI-popups in rusttijd of bij eerste gebruik.
- **Skeletten**: een statisch skelet in `index.html` (tabbalk, steenkleurige zijbalk en de vorm van Voor jou in de
  witte kaart) geeft de eerste paint zonder JS; `ShellSkeleton` in `app.tsx` is dezelfde opmaak, zodat React
  zonder zichtbare wissel overneemt. Terwijl een paginachunk laadt, blijft de shell staan en toont de kaart de
  vorm van de pagina (`PageSkeleton`: titel en rijen in dezelfde kolom), zodat de titel niet verspringt.
- **Toegankelijk**: landmarks, iconknoppen met een naam, focus-trap en esc in dialogen, focus terug naar de
  trigger (na een paginawissel zonder focus naar de paginatitel), toetsenbord in lijsten, menu's en de tabbalk,
  contrast AA, `prefers-reduced-motion`.
- **Mobiel**: geen horizontale scroll; de kaart loopt onder 640px tot de rand, de zijbalk is een uitschuifpaneel
  achter de menuknop in de tabbalk, en de tabbalk blijft bovenin (geen onderste tabbalk). Een geopend document is
  een sheet. Sluitknoppen van tabbladen zijn op aanraakschermen altijd zichtbaar.
- **Smoketest**: `scripts/smoke-packaged.mjs` stuurt de verpakte app aan via `data-testid`'s
  (`litellm-key-input`, `litellm-key-submit`, `litellm-server`, `project-name`, `home-page`, `new-workspace`,
  `workspace-item`, `composer-input`, `composer-send`, `chat-messages`, `help-menu`) en `data-role="assistant"`.
  Houd die stabiel; de agenda heeft eigen `agenda-*`-testids (zie `docs/bonzaiwork/agenda.md`). De eerste start
  is één scherm: projectnaam en key; na "Begin" landt de app op de projecthome (tab Sessies) van het nieuwe
  project. `new-workspace`/`workspace-item` staan op `#/projecten`.
- **Bewijs**: headless screenshots van de demo (licht, donker en telefoon) in
  `docs/bonzaiwork/screenshots/ui-v2/`. Zo maak je ze opnieuw: zie "Verify changes headless" in `AGENTS.md` en
  "Controleren" in `docs/bonzaiwork/ui-v2.md`.

## Open beslissingen (contract §8)

| | Zo opgelost |
| --- | --- |
| O1 key per gebruiker of project | Beide; de server bepaalt (`keyMode`). |
| P1 project = één map | Ja, met "Mappen buiten dit project" in de projectinstellingen (Toegang). Met een engine die geen uitvoermodus kent (OpenCode v2) staat die rij op slot. |
| P2 waar nieuwe projecten komen | Standaardmap (instelbaar, anders de gedeelde BonzaiWork-map of `~/BonzaiWork`); in de desktop-app kan ook een bestaande map. |
| P3 project verwijderen | Alleen loskoppelen; de map blijft staan. |
| R1 gemiste routines | Groep "Gemist" met "De app was vandaag om 09:00 dicht" en "Nu uitvoeren"; in Voor jou als kaart "De app was dicht om 09:00". |
| R2 routine zonder toestemming | Wacht op de gebruiker; routine en sessie staan dan op "wacht op jou". |
