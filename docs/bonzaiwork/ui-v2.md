# BonzaiWork: de nieuwe UI (v2)

> **Wat.** De volledige vervanging van de UI van `apps/bonzaiwork`, gebouwd naar vijf schetsen. Schermen die niet
> geschetst zijn, zijn in dezelfde stijl ontworpen.
> **Vervangt.** De opzet uit [`ui-ux-overhaul.md`](./ui-ux-overhaul.md) ("Vandaag") en de bijbehorende
> [stand](./ui-ux-overhaul-stand.md). Die documenten blijven staan als achtergrond.
> **Wat nog niet kan.** Functies die op een server-route wachten staan in
> [`ontbrekende-server-routes.md`](./ontbrekende-server-routes.md).
> **Screenshots.** [`screenshots/ui-v2/`](./screenshots/ui-v2/), gemaakt in de demo.

## Besluiten

| # | Besluit |
|---|---|
| V2-1 | **Volledige vervanging.** Er is geen feature flag voor de oude UI. Niets dat werkte verdwijnt stil: elke functie heeft een nieuwe plek (tabel hieronder). |
| V2-2 | **Begrippen.** Een **sessie** is een gesprek met de AI. Een **gesprek** is een opgenomen overleg met transcript en verslag. De knop "Nieuw gesprek" uit de schets start een sessie; dat label blijft zoals geschetst. |
| V2-3 | **Zijbalk.** Bovenaan Voor jou, Taken, Projecten en Gesprekken. Daaronder "Vastgemaakt" (vastgemaakte projecten en sessies) en "Recente sessies". Op Sessies staan de nieuwste sessies van elk project; oudere sessies vind je in het project zelf. |
| V2-4 | **Tabbladen bovenin zijn sessies.** Ze blijven bewaard na een herstart (op dit apparaat). Het × haalt alleen het tabblad weg: de sessie wordt niet gearchiveerd. Archiveren is een aparte actie in het sessiemenu. |
| V2-5 | **Microfoon in de composer is dicteren.** Hij is zichtbaar maar staat uit. Later komt er eventueel een lokaal spraakmodel. |
| V2-6 | **Demo en live.** De demo werkt volledig met voorbeelddata. Live doet de app nooit alsof iets werkt: een functie zonder route staat zichtbaar op slot, met de reden (DESIGN P4). |

## Opbouw van het venster

- **Tabbalk** (bovenaan, sleepbaar in Electron). Daarin staan:
  - de knop voor de zijbalk;
  - terug en vooruit;
  - de open sessies als tabbladen, met "+" voor een nieuwe sessie;
  - rechts de Bonzai Gateway-pil, die laat zien of er een key gekoppeld is.

  Te veel tabbladen scrollen opzij met een vervaagde rand. "Alle open tabs" toont de volledige lijst. Tabbladen
  verplaats je door te slepen of via het toetsenbord.
- **Zijbalk** (steenkleurig). Van boven naar beneden:
  - merk en zoeken (⌘K);
  - de witte knop "Nieuw gesprek" (⌘N);
  - de navigatie, met tellers bij Voor jou, Taken en Gesprekken;
  - Vastgemaakt en Recente sessies;
  - Instellingen;
  - het gebruikersmenu (Jouw agent, Routines, Sneltoetsen, Feedback sturen, Over BonzaiWork).

  Onder 1024px wordt de zijbalk een uitschuifpaneel.
- **Inhoudskaart.** Een witte kaart met grote titels (40px, op telefoons 32px) en een kolom die op de overzichts-
  en projectpagina's op dezelfde plek begint. Onder 640px loopt de kaart tot de rand van het scherm.
- **Donker thema.** Volgt het systeem, met genoeg contrast tussen de zijbalk en de kaart.

## Schermen

| Scherm | Route | Schets | Wat erop staat |
|---|---|---|---|
| Voor jou | `#/` | — | composer met projectkeuze, Wacht op jou (beslissingen eerst), Dag afsluiten, Start hier, Bezig, Terwijl je weg was, en Vandaag (afspraken, taken voor vandaag, volgende routine) |
| Taken | `#/taken` | — | to-do's per Te laat / Vandaag / Deze week / Later, afvinken, taak toevoegen |
| Sessies | `#/sessies` | — | de nieuwste sessies van elk project over projecten heen, gegroepeerd in Vandaag / Gisteren / Deze week / Eerder, met zoeken en "Gearchiveerd tonen" |
| Nieuw gesprek | `#/nieuw[/:project]` | — | grote composer met projectkeuze |
| Gesprekken | `#/gesprekken`, `#/gesprekken/:id` | — | opgenomen overleggen: lijst, en per gesprek het verslag, het transcript, "gecontroleerd" en een project koppelen |
| Projecten | `#/projecten` | — | alle projecten met klant, status en acties; nieuw project |
| Nieuw project | dialoogvenster | 05 | naam, klant, zichtbaarheid en (als het project er een nodig heeft) de key; onder "Meer opties" de bron ("Begin vanuit": "Leeg project" of "Van je team", met teamkennis), starter, model en instructies; een map kiezen kan niet meer, de werkmap staat in je persoonlijke brein |
| Project: Sessies | `#/p/:id` | 01 | projectband, tabbladen, composer met suggesties, recente documenten en sessies |
| Project: overige tabbladen | `#/p/:id/{gesprekken,bestanden,updates,leden,links,instellingen}` | — | gesprekken, bestanden, activiteit en routines, leden en zichtbaarheid, links, en instellingen (Project, Agent, Toegang, Teamkennis, Technisch) |
| Sessie | `#/p/:id/c/:sessie` | 02, 03, 04 | kruimelpad, Antwoord en Bronnen, documentpaneel naast het antwoord, sessiemenu (model, werkwijze, uitvoermodus, info, archiveren) |
| Instellingen | `#/instellingen[/:groep]` | — | app-instellingen; Agent heet nu "Agent (Voor jou en Taken)" en heeft een regel naar Routines |
| Jouw agent, Routines | `#/brein`, `#/routines` | — | bestaande pagina's in de nieuwe opmaak, bereikbaar via het gebruikersmenu |
| Welkom | `#/welkom` | — | eerste start: projectnaam en key |

Oude adressen (`#/vandaag`, de oude instellingen-secties, `#/p/:id/routines`) blijven werken en komen op de
nieuwe plek uit.

## Waar oude functies naartoe zijn

| Was | Is nu |
|---|---|
| Vandaag | Voor jou (alle projecten staan nu op Projecten, `#/projecten`; vastgemaakte projecten ook in de zijbalk onder Vastgemaakt) |
| Taken op Vandaag | Taken |
| Projectlijst en chats per project in de zijbalk | Projecten (`#/projecten`) en Vastgemaakt voor de projecten; Recente sessies en Sessies voor de chats |
| ⌘N-projectkiezer | Nieuw gesprek (`#/nieuw`) |
| Details-kolom naast een chat | Bronnen-tab en "Sessie-info" in het sessiemenu; Updates in het project |
| Tabblad Werk | tabblad Sessies (projecthome) |
| Tabblad Routines | tabblad Updates |
| Tabblad Brein | Instellingen › Teamkennis |
| Help-menu | gebruikersmenu onder in de zijbalk |
| Onderste tabbalk op telefoons | uitschuifbare zijbalk |

## Code

Alles staat in `apps/bonzaiwork/src`.

| Onderdeel | Plek |
|---|---|
| Tokens en type | `styles.css` |
| Bouwstenen | `components/ui/` |
| Routes | `lib/router.ts` |
| Tabbladen | `features/shell/tabs-model.ts`, `tabs-store.ts` (`bonzaiwork.tabs.v1`) |
| Shell | `features/shell/` |
| Sessies en Nieuw gesprek | `features/sessions/` |
| Sessieweergave | `features/chat/` |
| Project | `features/project/` |
| Voor jou en Taken | `features/home/`, `features/tasks/`, `features/today/` |
| Gesprekken | `features/recordings/` |
| Copy | `copy.ts`, met per gebied `copy/*.ts` |

De backend-uitbreidingen staan in `backend/types.ts`:

- de capabilities `recordings`, `members` en `sharing`: gesprekken, leden en delen met het team;
- de capability `links`: `"server"`, `"device"` of uit;
- de velden `client` en `visibility` op een project. Die staan niet achter een eigen capability; `visibility` is
  altijd `"private"` zonder `sharing`.

## Bewust anders dan DESIGN.md

De schetsen zijn leidend waar ze afwijken van `DESIGN.md`. `DESIGN.md` is niet aangepast.

- **Grotere type en controls.** Paginatitels zijn 40px (32px op telefoons). Velden en keuzepillen in het venster
  Nieuw project zijn 48px; knoppen en de pillen bij de composer zijn 40px.
- **Steenkleurige shell met witte kaart.** Dit vervangt de zandkleurige zijbalk met rand.
- **Tabbalk met sessies.** Er is geen pagina-bovenbalk meer.

## Controleren

- **Lokaal.** Draai de demo zoals in `AGENTS.md` staat (`pnpm --dir apps/bonzaiwork exec vite --host 127.0.0.1`) en
  open die in Playwright-Chromium. `?demo=leeg` start zonder projecten (welkomscherm), `?agent=leeg` met de agent
  aan maar nog zonder iets gevonden, `?agent=uit` met de agent uit.
- **Tests.** `pnpm --filter @bonzaiwork/app typecheck` en `pnpm --filter @bonzaiwork/app test`.
- **CI.** De smoketest (`apps/bonzaiwork/scripts/smoke-packaged.mjs`) doorloopt de verpakte app: onboarding, een
  project openen, één sessie en Feedback sturen.
