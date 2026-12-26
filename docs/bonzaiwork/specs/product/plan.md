# BonzaiWork, het productoverzicht: plan zoals gebouwd

Dit is het *hoe* van het hele product. Het *wat en waarom* staat in [spec.md](spec.md); de nummers FR, RG, BG en OV wijzen
daarheen, tenzij er een ander onderwerp bij staat.

| | |
|---|---|
| **Status** | Beschrijft wat gebouwd is. De volgorde van herbouwen in §15.2 is een **[VOORSTEL]** |
| **Peildatum** | 25 december 2026, code gelezen op `986ab2457` |
| **Bouwdocumenten** | [`referentie.md`](../../referentie.md), [`README.md`](../../README.md), [`project-breinen-plan.md`](../../project-breinen-plan.md), [`persoonlijke-agent-plan.md`](../../persoonlijke-agent-plan.md), [`brein-harnas-plan.md`](../../brein-harnas-plan.md), [`ui-v3.md`](../../ui-v3.md), [`frontend-contract.md`](../../frontend-contract.md) |
| **Architectuur in de kennisbank** | [`overzicht`](../../kennisbank/knowledge/architectuur/overzicht.md), [`server-hooks`](../../kennisbank/knowledge/architectuur/server-hooks.md), [`upstream-laag`](../../kennisbank/knowledge/architectuur/upstream-laag.md), [`litellm-laag`](../../kennisbank/knowledge/architectuur/litellm-laag.md), [`engine-v2`](../../kennisbank/knowledge/architectuur/engine-v2.md), [`breinen`](../../kennisbank/knowledge/architectuur/breinen.md), [`projectmodel`](../../kennisbank/knowledge/architectuur/projectmodel.md), [`ui-app`](../../kennisbank/knowledge/architectuur/ui-app.md), [`release-stroom`](../../kennisbank/knowledge/architectuur/release-stroom.md) |

## Hoe je dit leest

Dit plan is een kaart en een register. Een regel in een tabel geeft de naam, een paar woorden en het onderwerp. De vorm, de
velden en de uitleg staan in het plan van dat onderwerp. Spreken een regel hier en het plan van het onderwerp elkaar tegen, kijk
dan in de code en verbeter de foute.

| Afkorting | Betekenis |
|---|---|
| `brains/`, `litellm/`, `today/` en zo verder | `packages/bonzaiwork-brains/`, `packages/bonzaiwork-litellm/`, `packages/bonzaiwork-today/` … |
| `app/` | `apps/bonzaiwork/src/` |
| `server/` | `apps/server/src/`, de lokale server van OpenWork |
| `<state>` | De gegevensmap van BonzaiWork: `BONZAIWORK_STATE_DIR`. In de verpakte app `<userData>/bonzaiwork`, zonder die variabele `~/.bonzaiwork` |
| `<userData>` | De gegevensmap van Electron. Die heet `com.differentai.openwork` en is gedeeld met OpenWork (BG-08) |
| `<runtime>` | De map waarin de server van OpenWork zijn eigen stand bewaart |
| `<My agent>` | De map van My agent, standaard `~/BonzaiWork/Mijn agent` |

- Een verwijzing naar code is `bestand › functie`, zonder regelnummer.
- Hulpmiddelen van de AI heten in de engine `<server>_<naam>`. Zo is `voorkeur_voorstellen` van de server `breinen` daar
  `breinen_voorkeur_voorstellen`.
- **[VLAG UIT]**, **[DEMO]**, **[OP SLOT]**, **[VOORSTEL]**, **[OPEN]** en **[NIET GEMETEN]** betekenen hetzelfde als in de
  specificatie.

## 1. Samenvatting

BonzaiWork is een dunne laag om OpenWork heen. De app is eigen. De server is die van OpenWork, met zes eigen onderdelen die hij
via één aanhaakpunt laadt. De engine is OpenCode v2, onveranderd. Alle modellen komen van LiteLLM.

1. `apps/bonzaiwork/desktop-main/main.ts` zet de instellingen van de build klaar en laadt daarna het gewone begin van OpenWork.
2. Dat start de lokale server. De server laadt de bundel `packages/bonzaiwork-server-hooks`.
3. De bundel levert routes, regels voor de engine, hulpmiddelen voor de AI en achtergrondwerk.
4. De schermen in `apps/bonzaiwork/src` praten met één contract, `Backend`. Daar zitten twee uitvoeringen achter: live en demo.
5. Wat de gebruiker maakt, staat als gewone bestanden in My agent. Wat het systeem onthoudt, staat in `<state>`.

De kern van een herbouw: eerst het contract, het aanhaakpunt en de weg naar LiteLLM, dan My agent met projecten, dan sessies, en
pas daarna alles wat op een schema of op een voorstel draait (§15).

## 2. Technische context

| | |
|---|---|
| **Taal en runtime** | TypeScript, Node `>=24.22.1 <25`, pnpm 11.4.0, bun 1.3.13 voor bundelen en tests |
| **Basis** | Fork van OpenWork, release `v0.18.66`, vastgelegd in `bonzaiwork.upstream.json` ([upstream-fork](../upstream-fork/plan.md)) |
| **App** | Versie `0.1.0`. Electron 43, React 19, Vite 6, Tailwind 4, TanStack Query, Zustand, Base UI, `marked` met `dompurify` |
| **Server** | De server van OpenWork, in het hoofdproces van Electron ([upstream-fork](../upstream-fork/plan.md)) |
| **Engine** | OpenCode v2, versie 2.2.6, een eigen proces ([engine-en-toegang](../engine-en-toegang/plan.md)) |
| **Modellen** | LiteLLM, de enige provider ([litellm-en-keys](../litellm-en-keys/plan.md)) |
| **Git** | Meegeleverd in de verpakte app ([desktop-en-verpakking](../desktop-en-verpakking/plan.md)); gebruikt door [my-agent-opslag](../my-agent-opslag/plan.md) |
| **Opslag** | Markdown en JSON op schijf, SQLite voor sessies, `localStorage` voor wat op één apparaat blijft. Geen eigen database |
| **Testen** | `bun test` per pakket, `vitest run` voor de app, proeven met de echte engine, en een smoketest van de verpakte Linux-app |
| **Platforms** | Linux verpakt en getest, macOS met de hand, Windows nooit gebouwd **[NIET GEMETEN]** |

## 3. Toets aan de harde eisen

De eisen staan in [`harde-eisen.md`](../../kennisbank/knowledge/eisen/harde-eisen.md); wat ze betekenen en waarom, staat in
[spec.md](spec.md) §2.3.

| Eis | Hoe het product eraan voldoet | Waar het schuurt |
|---|---|---|
| **E1** Zelfstandig | De installer bevat server, engine, git en alle onderdelen van BonzaiWork | De standaardopdracht voor Microsoft 365 vraagt Node (BG-07 van [agent-rondes](../agent-rondes/spec.md)). Teamkennis en eigen opslag online **[VLAG UIT]** gebruiken de SSH van het systeem (NFR-01 van [desktop-en-verpakking](../desktop-en-verpakking/spec.md)) |
| **E2** Eigen interface | `apps/bonzaiwork` importeert niets uit `apps/app` | Er is geen controle op imports gevonden |
| **E3** Mergebaar | Eigen mappen, één aanhaakpunt, `PATCHES.md` met een controle | 12 gewijzigde bestanden, meer dan de eigen grens van ongeveer tien (OV-04). De sync loopt vast op een echt conflict (BG-04) |
| **E4** Alleen LiteLLM | Een andere provider weigeren op twee plekken: in de server en in de regels van de engine | Alleen bewezen voor v2; engine v1 draait nog mee (BG-09) |
| **E5** Virtuele sleutels | De key staat versleuteld; de engine krijgt alleen een lokaal token | Zonder sleutelhanger blijft de key in het geheugen |
| **E6** Geen cloud van OpenWork | De updater en de modellen van OpenWork staan uit, en de eigen schermen bevatten geen code voor hun cloud; de smoketest kijkt mee | Wat de engine zelf verstuurt, ziet die test niet **[NIET GEMETEN]** |
| **E7** Niets uit `ee` | Geen import uit `ee` | Twee bestanden in `packaging/helm/openwork-ee` hebben regels voor de vlaggen, omdat het register dat eist |
| **Gouden regel** | Importeren vóór aanpassen; elke aanpassing met een reden in `PATCHES.md` | Zie E3 |
| **Zichtbaar gedrag achter een schakelaar** (`AGENTS.md`) | Vier functies hebben een vlag | De interface, het ontwerpsysteem, de geschiedenis, de Bonzai Key, de modelkeuze, projecten, routines, connecties en feedback hebben er geen. Waarom, staat in K6 van de specificatie |

## 4. Architectuur

### 4.1 Het schema

```text
┌─ Electron, hoofdproces ─────────────────────────────────────────────────────────────┐
│ apps/bonzaiwork/desktop-main/main.ts   instellingen van de build, dan de omgeving   │
│   ├─ keyStore (sleutelhanger)          ├─ diagnostics (bron voor feedback)          │
│   └─ laadt apps/desktop/electron/main.mjs (OpenWork: venster, brug, server)         │
│                                                                                     │
│  ┌─ lokale server: apps/server ───────────────────────────────────────────────────┐ │
│  │ downstream-hooks.ts  ◄── OPENWORK_SERVER_HOOKS                                 │ │
│  │   └─ packages/bonzaiwork-server-hooks  (één bundel)                            │ │
│  │        litellm │ brains │ routines │ today │ feedback │ connections            │ │
│  │                    └─ harness      └──────────┴── gebruiken routines en brains │ │
│  │ routes: /workspaces, /workspace/:id/…, /bonzaiwork/…                           │ │
│  └────────▲──────────────────────────────┬────────────────────────────▲───────────┘ │
└───────────┼──────────────────────────────┼────────────────────────────┼─────────────┘
            │ HTTP en stroom               │ start, instellingen,       │ MCP: breinen,
            │ (token, brug)                │ regels, instructies        │ vandaag; en
┌───────────┴───────────────┐       ┌──────▼────────────────────────────┴─────────────┐
│ venster: app/             │       │ engine: OpenCode v2 (eigen proces)              │
│ schermen → Backend        │       │ sessies, hulpmiddelen, shell, bestanden         │
│   ├─ live  (server)       │       └──────┬──────────────────────────────────────────┘
│   └─ demo  (browser)      │              │ /bonzaiwork/litellm/v1, met lokaal token
└───────────────────────────┘              ▼
                                    lokale route zet de Bonzai Key erop ──► LiteLLM

Schijf:  <My agent> (Markdown, projecten)   <state> (stand, geschiedenis, keys, sessies)
```

### 4.2 De onderdelen en wie wat aanroept

| Onderdeel | Map | Roept aan | Onderwerp |
|---|---|---|---|
| Het begin van de app | `apps/bonzaiwork/desktop-main` | Het begin van OpenWork. Importeert `@bonzaiwork/policy`, `@bonzaiwork/feedback` en `@bonzaiwork/litellm/keys` | [desktop-en-verpakking](../desktop-en-verpakking/plan.md) |
| Het aanhaakpunt | `server/downstream-hooks.ts` | De module uit `OPENWORK_SERVER_HOOKS` | [upstream-fork](../upstream-fork/plan.md) |
| De bundel | `packages/bonzaiwork-server-hooks` | De zes onderdelen hieronder | [upstream-fork](../upstream-fork/plan.md) |
| litellm | `packages/bonzaiwork-litellm` | `policy`, LiteLLM | [litellm-en-keys](../litellm-en-keys/plan.md), [modellen](../modellen/plan.md) |
| brains | `packages/bonzaiwork-brains` | `harness`, `policy`, git, routines | [my-agent](../my-agent/plan.md), [my-agent-opslag](../my-agent-opslag/plan.md) en andere (§14.1) |
| routines | `packages/bonzaiwork-routines` | De engine; vraagt brains om antwoord op eigen leesvragen | [routines](../routines/plan.md) |
| today | `packages/bonzaiwork-today` | `policy`, routines, brains, een server voor Microsoft 365 | [voor-jou](../voor-jou/plan.md), [agent-rondes](../agent-rondes/plan.md), [taken](../taken/plan.md) |
| feedback | `packages/bonzaiwork-feedback` | De bron die het begin van de app aanmeldt | [feedback](../feedback/plan.md) |
| connections | `packages/bonzaiwork-connections` | `policy`, de engine | [personal-connections](../personal-connections/plan.md), [connecties](../connecties/plan.md) |
| policy | `packages/bonzaiwork-policy` | Niets. Regels die server en app delen | Verdeeld, zie §14.1 |
| harness | `packages/bonzaiwork-harness` | Niets. De meegeleverde skills en commando's | [werkwijzen-en-skills](../werkwijzen-en-skills/plan.md) |
| De app | `apps/bonzaiwork/src` | De server. Importeert alleen `@bonzaiwork/policy`, `@bonzaiwork/harness/items` en `@bonzaiwork/today/model`, voor gedeelde typen en regels; nooit servercode, want die kwam dan in de bundel van de browser | [frontend-contract-en-demo](../frontend-contract-en-demo/plan.md) |

Alleen de bundel kent alle onderdelen. De pakketten importeren elkaar verder niet, behalve via `policy` en `harness`; wat brains,
routines en today van elkaar nodig hebben, geeft de bundel mee bij het maken (`server-hooks/src/server-hooks.ts ›
createCombinedHooks`).

### 4.3 Hoe een vraag loopt

1. Het scherm roept `backend.chats` aan. De live-uitvoering stuurt het naar `/workspace/:id/opencode2/…` op de lokale server.
2. De server controleert of de map open mag, en zoekt op in welke map de sessie draait.
3. De engine voert de beurt uit en vraagt het model aan bij de provider `litellm`. Dat adres is een route van de server zelf.
4. De route controleert het lokale token, zoekt via `x-opencode-session` het project, zet de echte key erop en stuurt het door.
5. Het antwoord komt als stroom terug, langs dezelfde weg.

Uitwerking: [engine-en-toegang](../engine-en-toegang/plan.md), [litellm-en-keys](../litellm-en-keys/plan.md),
[chat](../chat/plan.md).

## 5. Opslag en schijfindeling

Een register. De vorm van elk bestand staat in §5 van het plan van het onderwerp.

### 5.1 De map `<state>`

| Bestand of map | Wat | Onderwerp |
|---|---|---|
| `opencode/opencode.db` | De sessies: een eigen database van de engine. Niet in gebruik als de v2-database van de server al sessies heeft, of als `OPENCODE_DB` gezet is (FR-017; zie §5.3) | [engine-en-toegang](../engine-en-toegang/plan.md) |
| `brains.json`, `brains.json.laatste-goede` | Welke map My agent is, en welke projecten eraan hangen | [my-agent-opslag](../my-agent-opslag/plan.md) |
| `history/<id>.git/` | De geschiedenis, buiten de map van de gebruiker | [my-agent-opslag](../my-agent-opslag/plan.md) |
| `git/no-hooks/`, `git/gitconfig` | Zorgen dat git niets van de computer overneemt | [my-agent-opslag](../my-agent-opslag/plan.md) |
| `proposals.json` | Voorstellen die op een klik wachten | [my-agent](../my-agent/plan.md) |
| `dreams.json` | De stand van dromen | [dromen](../dromen/plan.md) |
| `harness/<versie>/` | De uitgepakte skills en commando's | [werkwijzen-en-skills](../werkwijzen-en-skills/plan.md) |
| `routines.json` | Routines en hun runs | [routines](../routines/plan.md) |
| `today.json` | Instellingen van de agent, kaarten, focus | [voor-jou](../voor-jou/plan.md), [agent-rondes](../agent-rondes/plan.md) |
| `<bestand>.onleesbaar-<stempel>` | Een opzij gezet bestand. Alleen voor drie bestanden (BG-17) | [my-agent-opslag](../my-agent-opslag/plan.md) |
| `shares.json`, `shared/<id>/`, `context/<id>/` **[VLAG UIT]** | Wat naar het team gaat, de kopie van het team, en wat de AI ervan ziet | [teamkennis](../teamkennis/plan.md) |
| `known_hosts` **[VLAG UIT]** | Vertrouwde adressen voor de opslag online | [my-agent-opslag](../my-agent-opslag/plan.md) |
| `personal-connections.json` **[VLAG UIT]** | Connecties die in elk project gelden | [personal-connections](../personal-connections/plan.md) |
| `remote/devices.json` **[VOORSTEL]** | Gekoppelde telefoons | [mobiele-app](../mobiele-app/plan.md) |

**Buiten deze regel:** `<userData>/bonzaiwork/litellm-keys.json`, de versleutelde Bonzai Keys van de desktop-app
(`safe-storage-key-store.ts › SafeStorageKeyStore.file`). Deze plek volgt `BONZAIWORK_STATE_DIR` niet; zonder die variabele valt ze samen
met `<state>`. Zonder desktop-app of sleutelhanger is er geen bestand en staan de keys in het geheugen
([litellm-en-keys](../litellm-en-keys/plan.md)).

### 5.2 De map van My agent en de projecten

| Bestand of map | Wat | Onderwerp |
|---|---|---|
| `AGENTS.md`, `SOUL.md`, `USER.md`, `_meta/voorkeuren.md` | De vier bestanden die in elke sessie meegaan | [my-agent](../my-agent/plan.md) |
| `_system/`, `HARNESS/`, `00 Inbox/` … `31 People/` | De indeling uit het sjabloon | [my-agent](../my-agent/plan.md) |
| `10 Projects/<map>/`, met `<map>.md` | Eén project en zijn pagina | [projecten](../projecten/plan.md) |
| `taken.md`, `inbox.md`, in My agent en per project | Taken en losse gedachten | [taken](../taken/plan.md), [voor-jou](../voor-jou/plan.md) |
| `<project>/AGENTS.md`, `<project>/.opencode/` | Instructies, skills en commando's van een project. Connecties die in de app gemaakt zijn, staan hier niet maar in `runtime.sqlite` (§5.3): ze kunnen headers met geheimen bevatten, en deze map kan met een project meegaan | [werkwijzen-en-skills](../werkwijzen-en-skills/plan.md) |
| Het configuratiebestand van de engine in de projectmap | Kan connecties bevatten; de server leest ze voor de lijst, en toevoegen en verwijderen in de app schrijven er niet in (BG-32) | [connecties](../connecties/plan.md) |
| `<werkmap>/.opencode/openwork/inbox/chat-attachments/<sessie>/` | Bijlagen | [chat](../chat/plan.md) |
| `_bewaard/<tijd>/` **[VLAG UIT]** | Kopieën na een botsing met de opslag online | [my-agent-opslag](../my-agent-opslag/plan.md) |
| `<project>/_gedeeld/` **[VLAG UIT]** | De map die het team deelt | [teamkennis](../teamkennis/plan.md) |

### 5.3 Wat van OpenWork is en BonzaiWork gebruikt

| Plek | Wat | Onderwerp |
|---|---|---|
| `<runtime>/runtime.sqlite` | Workspaces, in welke map een sessie draait, standaardmodel, groepen, en de connecties van een project (tabel `runtime_opencode_configs`, sleutel `mcp`; `server/mcp.ts › addMcp`) | [engine-en-toegang](../engine-en-toegang/plan.md), [sessies](../sessies/plan.md), [connecties](../connecties/plan.md) |
| `<runtime>/opencode-v2/`, `opencode-v2-verified/`, `engine-v2-preview.json` | De engine: programma, configuratie en of hij aan staat. Ook `opencode-v2/state/opencode.db`, de v2-database van de server; die wint zodra er een sessie in staat (FR-017) | [engine-en-toegang](../engine-en-toegang/plan.md) |
| `<runtime>/tokens.json`, `<userData>/openwork-server-tokens.json` | Tokens van de lokale server | [engine-en-toegang](../engine-en-toegang/plan.md) |
| `<userData>/logs/` | Logs; feedback leest ze | [feedback](../feedback/plan.md) |
| `~/.config/openwork/desktop-bootstrap.json`, `env.json` | Gedeeld met OpenWork (BG-08) | [desktop-en-verpakking](../desktop-en-verpakking/plan.md), [instellingen](../instellingen/plan.md) |

### 5.4 Overig

| Plek | Wat | Onderwerp |
|---|---|---|
| `build-config.json` in de app | De ingebakken instellingen | [desktop-en-verpakking](../desktop-en-verpakking/plan.md) |
| `~/.config/bonzaiwork/build.env` | De instellingen van wie de app bouwt | [desktop-en-verpakking](../desktop-en-verpakking/plan.md) |
| `<Downloads>/BonzaiWork-feedback-<tijd>/` | Een bewaard rapport | [feedback](../feedback/plan.md) |
| `<git-map>/bonzaiwork-kennisbank/<sessie>.json` | De stand van de hook in de repository | [ontwikkelproces](../ontwikkelproces/plan.md) |

Wat de app op het apparaat bewaart, staat in §9.4.

## 6. Levensloop

### 6.1 Van dubbelklik tot de startpagina

1. `main.ts › readBakedSettings` leest `build-config.json`. Ontbreekt het adres van LiteLLM, dan stopt de app met
   "build-config.json has no litellmBaseUrl.".
2. `main.ts` zet de omgeving klaar. Een variabele die al een waarde heeft, wint, ook het adres van LiteLLM (BG-23). Twee zet hij altijd zelf:
   `DEN_FEATURE_BONZAIWORK_PERSONAL_REMOTE` op `false` en `OPENWORK_DISABLE_UPDATER` op `1`.
3. Direct daarna, nog tijdens het laden, zet hij een luisteraar klaar die `BONZAIWORK_STATE_DIR` vult zodra Electron klaar is; eerder ligt
   de gegevensmap niet vast. Ook meldt hij meteen de sleutelhanger (`registerKeyStore`) en de bron voor feedback
   (`registerDiagnosticsSource`) aan, zodat ze er zijn vóór de server. De sleutelhanger wacht bij elk gebruik zelf op `app.whenReady()`.
4. Hij laadt het begin van OpenWork (`electron/main.mjs`), nog vóór `ready`. Dat legt de naam en de gegevensmap vast. Bij `ready` loopt
   eerst de luisteraar van stap 3; daarna maakt OpenWork het venster en start het de lokale server. Verander vóór deze import de naam
   van de app niet en doe er geen traag werk: de naam aan het eind van het laden bepaalt het item in de sleutelhanger
   (besluit [`naam-pas-na-ready`](../../kennisbank/knowledge/besluiten/platform/naam-pas-na-ready.md)).
5. De server laadt de bundel, voegt de routes toe en begint te luisteren. Daarna pas start hij de onderdelen. Een vroeg verzoek aan
   litellm of brains wacht in de route, tot 30 seconden, en krijgt anders 503 `starting`. `brains/capabilities` antwoordt meteen.
   Persoonlijke connecties wachten alleen op hun eigen bestand, zonder tijdgrens. Routines, today en feedback wachten niet: een verzoek
   vóór het laden ziet bij routines en today een lege stand, en een wijziging op dat moment kan `routines.json` of `today.json`
   overschrijven (BG-17; afgeleid uit de code, niet gemeten). Laat bij een herbouw elke route wachten.
6. De onderdelen starten tegelijk. Mislukken litellm, routines, today of connections, dan komt er een regel in het log en gaat de
   rest door. Bij brains is dat anders, zie §6.2.
7. Het venster (`app/main.tsx`) zet het thema, maakt de `QueryClient` en vraagt de server wat hij kan. Dat mag per vraag 5 seconden
   duren. Mislukt het maken van de backend, dan staat de fout als tekst in het venster.
8. Op de achtergrond wacht de app op de engine (`live/index.ts › waitForEngine`): elke 1,5 seconde een vraag, en één keer een verzoek om v2
   aan te zetten. Stap 9 wacht daar niet op; alleen verzoeken die de engine nodig hebben, wachten. Na 120 seconden, of na 20 seconden
   met een foutmelding van de engine, geeft hij op met `engine_failed`.
9. `app/app.tsx › App` kiest, in deze volgorde:
   - een skelet, zolang de status, de projecten en de lijst van breinen nog laden;
   - "The local server is not responding" met "Retry", als de status niet te lezen is;
   - het welkomscherm op elk adres, zolang bij één key per gebruiker de key ontbreekt. Bij één key per project gebeurt dat niet;
   - het welkomscherm op de pagina's van de app, als My agent of een eerste project ontbreekt (`onboarding/gate.ts ›
     needsFirstStart`). Het directe adres van een project gaat dan wel open. Is een lijst niet te lezen, dan telt dat niet als een eerste
     start: een storing mag niemand terugsturen naar het eerste scherm;
   - en anders de gevraagde pagina ([onboarding](../onboarding/plan.md), [app-shell](../app-shell/plan.md)).

### 6.2 De start van brains

`brains/src/server-hooks.ts › start`, in deze volgorde:

1. Het register laden (`brains.json`).
2. Met teamkennis uit: wat er nog van teamkennis in projecten hangt, losmaken.
3. Git klaarzetten; met een van de twee vlaggen ook de bekende adressen.
4. Voorstellen laden, met teamkennis aan ook wat gedeeld wordt, en de stand van dromen.
5. De lijst van projecten vergelijken met de schijf, en de vaste instructies aan de engine geven.
6. Melden dat de context klaar is. Met teamkennis uit mag pas nu een sessie beginnen.
7. Het hulpmiddel `breinen` bij de engine aanmelden, luisteren naar beurten, en de klokken starten (§8).

Gaat stap 1 tot en met 5 mis, dan staat er "Brains failed to start" in het log. Met teamkennis uit, de stand van de eerste release,
blijft dan elke sessie dicht met `503 team_context_blocked` (BG-07, RG-08): de server kan niet nagaan of er nog teamkennis aan een
project hangt. Met teamkennis aan slaat `assertWorkspaceContext` deze controle over en gaan sessies wel open. Gaat het pas in stap 7 mis,
dan is de context al goedgekeurd: sessies werken, maar zonder de hulpmiddelen van My agent en zonder de klokken. Of het zo moet blijven,
is OV-11.

### 6.3 Een beurt

1. Vóór de beurt vraagt de app aan de server om de map klaar te zetten (`pull`, hooguit 15 seconden).
2. De beurt loopt zoals in §4.3. Vraagt de AI toestemming, dan komt er een kaart in de sessie en op Voor jou.
3. De engine meldt het einde. Brains (ook voor dromen) en routines horen dat via `onSessionActivity`. Today luistert niet mee: een ronde
   is een routine, en today leest de uitkomst daar.
4. Na 15 seconden stilte legt de server de gewijzigde Markdown vast in de geschiedenis.

### 6.4 Een voorstel

De AI roept een hulpmiddel aan, de server schrijft het voorstel in `proposals.json`, de app toont een kaart en de gebruiker klikt. De
server haalt het voorstel dan eerst uit de lijst en bewaart die, en schrijft pas daarna het bestand (`brains/src/server-hooks.ts ›
decide`). Mislukt het schrijven, of is de passage intussen veranderd (409 `proposal_stale`), dan is het voorstel weg (BG-11 van
[my-agent](../my-agent/spec.md)). Na het schrijven legt hij de wijziging vast, of wacht daarmee tot er geen sessie meer loopt, en krijgt
de engine de nieuwe instructies. Draai bij een herbouw de volgorde om: eerst schrijven, dan het voorstel weghalen (§15.3).

### 6.5 Een ronde, een routine of een droom

De klok van de routines ziet dat het tijd is, begint een nieuwe sessie met een vaste opdracht en bewaart de run. Een ronde schrijft
via de hulpmiddelen van `vandaag` in `today.json`; Voor jou leest dat. Een droom levert voorstellen op zoals in §6.4. Is een keer
bij het openen van de app meer dan 10 minuten te laat (`MISSED_AFTER_MS`), dan legt de klok hem vast als gemist; is hij minder laat, dan
probeert de klok hem alsnog te starten. Alleen dromen haalt een gemiste keer één keer in
([routines](../routines/plan.md), [agent-rondes](../agent-rondes/plan.md), [dromen](../dromen/plan.md)).

### 6.6 Een project weghalen

De workspace verdwijnt uit OpenWork. De map, de routines en de key van het project blijven staan (BG-12;
[projecten](../projecten/plan.md)).

### 6.7 Afsluiten

Klokken stoppen. Er is geen werk dat doorgaat met de app dicht (FR-033). Wat alleen in het geheugen staat, is weg: de wachtrij,
"Done" in de zijbalk en op de tabbladen, rapporten van feedback, en keys op een computer zonder sleutelhanger.

## 7. Contracten

### 7.1 Tussen de server van OpenWork en BonzaiWork

De module levert een functie die een object teruggeeft. Alle velden mogen ontbreken. Zonder module gedraagt de
server zich als OpenWork, op twee kleine punten na: een fork van een sessie krijgt het thuis van de sessie waar hij uit komt, en geen
client mag de instructie-ingang `downstream.context` schrijven (FR-007, FR-047 en FR-049 van [upstream-fork](../upstream-fork/spec.md)).

| Veld | Waarvoor | Wie levert het |
|---|---|---|
| `allowedProviderIds` | Welke provider in configuratie mag | litellm |
| `routes` | Routes, met wie erbij mag | alle zes |
| `enginePolicies`, `enginePermissions` | Regels voor hulpmiddelen in de engine. De regel "alleen deze provider" maakt het aanhaakpunt zelf, uit `allowedProviderIds` | brains; brains en today |
| `engineHistoryDatabase` | De eigen database voor sessies | de bundel |
| `engineMcp` | Connecties per map. De servers `breinen` en `vandaag` melden zich los hiervan aan, met `updateEngineMcp` van de `host` | connections |
| `assertEngineWorkspace` | Mag deze map open? | brains |
| `sessionPlacement` | In welke map een nieuwe sessie draait **[VLAG UIT]** | brains |
| `sessionContext` | De context van het project, voor een sessie die in de root van My agent draait. Blijft werken voor zulke sessies als de vlag weer uit gaat | brains |
| `start` | Beginnen, met een `host` | alle, behalve feedback |

De `host` geeft de onderdelen toegang tot workspaces, sessies, de engine, het log en het bijwerken van provider, hulpmiddelen en
instructies. De volledige lijst en alle fouten staan in [upstream-fork](../upstream-fork/plan.md) §7.

### 7.2 Alle routes onder `/bonzaiwork/`

Toegang: **C** is het gewone token van de app, **H** het token van de eigenaar van de computer, **N** heeft een eigen controle.
Staat er **[VLAG UIT]** bij, dan antwoordt de route pas echt met de vlag aan.

| Methode en pad | Toegang | Wat | Onderwerp |
|---|---|---|---|
| GET, POST `litellm/v1/*` en `litellm/ws/:workspaceId/v1/*` | N | De weg naar LiteLLM, alleen voor een vaste lijst van eindpunten (`proxy.ts › FORWARDED_PATH`); iets anders geeft 404 `unsupported_endpoint`. De tweede heeft geen aanroeper | [litellm-en-keys](../litellm-en-keys/plan.md) |
| GET `status` | C | Keystand, verbinding, aantal modellen | [litellm-en-keys](../litellm-en-keys/plan.md) |
| POST `models/refresh` | C | De lijst van modellen verversen | [modellen](../modellen/plan.md) |
| PUT, DELETE `keys/user`, `keys/workspace/:workspaceId` | H | Een key koppelen of weghalen | [litellm-en-keys](../litellm-en-keys/plan.md) |
| POST, GET, DELETE `brains/mcp` | N | De hulpmiddelen `breinen` | [engine-en-toegang](../engine-en-toegang/plan.md) |
| GET `brains/capabilities` | C | Welke van de twee vlaggen voor breinen aan staan | [releaseschakelaars](../releaseschakelaars/plan.md) |
| GET `harness` | C | De meegeleverde skills en commando's | [werkwijzen-en-skills](../werkwijzen-en-skills/plan.md) |
| GET `brains`, `brains/:workspaceId/status` | C | De stand van My agent en projecten | [my-agent-opslag](../my-agent-opslag/plan.md) |
| GET `brains/settings`; PUT `brains/settings` | C; H | De naam in de geschiedenis | [my-agent-opslag](../my-agent-opslag/plan.md) |
| GET `brains/proposals`; POST `brains/proposals/:proposalId` | C; H | Voorstellen lezen en beslissen | [my-agent](../my-agent/plan.md) |
| GET `brains/dreaming`; PUT `brains/dreaming` | C; H | Dromen | [dromen](../dromen/plan.md) |
| POST `brains/project-folder` | H | De map voor een nieuw project | [projecten](../projecten/plan.md) |
| PUT, DELETE `brains/:workspaceId` | H | My agent of teamkennis koppelen en losmaken | [my-agent](../my-agent/plan.md), [teamkennis](../teamkennis/plan.md) |
| GET `…/history`; POST `…/restore`, `…/repair` | C; H | Geschiedenis, terugzetten, herstel | [my-agent-opslag](../my-agent-opslag/plan.md) |
| POST `…/pull` | H | De map klaarzetten vóór een beurt | [my-agent-opslag](../my-agent-opslag/plan.md) |
| POST `…/skills/adopt`; PUT, DELETE `…/skills/:name` | H | Eigen skills | [werkwijzen-en-skills](../werkwijzen-en-skills/plan.md) |
| POST `…/sync`, `…/resolve`, `…/remote`, `…/host-key`, `brains/check-remote`, `brains/trust-host` | H | Opslag online en vertrouwen **[VLAG UIT]** | [my-agent-opslag](../my-agent-opslag/plan.md) |
| GET `brains/shares`, `…/files`, `…/reads` | C | Delen, bestanden van het team, leesrechten **[VLAG UIT]** | [teamkennis](../teamkennis/plan.md) |
| GET `brains/jobs/:jobId`; POST `…/shared`, `…/shared/restore`; PUT `…/reads` | H | Teamkennis maken en terugzetten **[VLAG UIT]** | [teamkennis](../teamkennis/plan.md) |
| GET `routines`, `routines/:routineId/runs`; POST `routines/preview` | C | Routines lezen en een schema proberen | [routines](../routines/plan.md) |
| POST `routines`, `routines/:routineId/run`; PATCH, DELETE `routines/:routineId` | H | Routines beheren | [routines](../routines/plan.md) |
| POST, GET, DELETE `today/mcp` | N | De hulpmiddelen `vandaag` | [agent-rondes](../agent-rondes/plan.md) |
| GET `today/settings`; PUT `today/settings`; POST `today/connectors/check`, `today/rounds/run` | C; H | Instellingen, controle, een ronde nu | [agent-rondes](../agent-rondes/plan.md) |
| GET `today`; POST `today/park`, `today/plan`, `today/close` | C; H | De dag | [voor-jou](../voor-jou/plan.md) |
| POST, DELETE `today/focus`; POST `today/items/send`, `/dismiss`, `/later`, `/accept` | H | Focus en kaarten | [voor-jou](../voor-jou/plan.md) |
| GET `today/todos`; POST `today/todos`, `today/todos/:todoId/done`, `/skip`, `today/cleanup` | C; H | Taken | [taken](../taken/plan.md) |
| GET, POST `today/todos/:todoId/share` | C; H | Een taak naar het team **[VLAG UIT]** | [taken](../taken/plan.md) |
| POST `feedback/collect`, `feedback/:id/save` | H | Een rapport maken en bewaren | [feedback](../feedback/plan.md) |
| GET `connections/capabilities` | C | De vlag en de voorgestelde diensten | [connecties](../connecties/plan.md) |
| GET `connections`; POST `connections`, `connections/:name/reconnect`; PUT, DELETE `connections/:name`; PUT `connections/projects/:workspaceId/:name` | C; H | Persoonlijke connecties **[VLAG UIT]** | [personal-connections](../personal-connections/plan.md) |

Een vast pad (`brains/mcp`, `brains/capabilities`) staat in de lijst vóór `brains/:workspaceId`; anders vangt het tweede het
eerste.

**Routes van OpenWork die de app gebruikt:** `/workspaces`, `/workspaces/local`, `/workspaces/:id`,
`/workspaces/:id/display-name`, `/workspace/:id/opencode2/*`, en onder
`/workspace/:id/`: `mcp`, `skills`, `commands`, `files`, `inbox`, `session-groups`, `default-model`, `permissions/mode`,
`authorized-folders`, `audit` en `export`. Verder `/files/sessions/…`, `/env`, `/health` en
`/experimental/engine-v2-preview` ([frontend-contract-en-demo](../frontend-contract-en-demo/plan.md)).

**Routes die niet bestaan [VOORSTEL]:** `/bonzaiwork/projects…` (gegevens, samenvatting, verbruik, zoeken, leden, links
en activiteit), `/bonzaiwork/clients`, `/bonzaiwork/sessions`, `/bonzaiwork/sharing`, `/bonzaiwork/me`, `/bonzaiwork/gateway/health` en
`/bonzaiwork/ui/tabs` ([frontend-contract-en-demo](../frontend-contract-en-demo/plan.md); de volledige lijst staat in
[`ontbrekende-server-routes.md`](../../ontbrekende-server-routes.md)), `/bonzaiwork/recordings…` en `/bonzaiwork/transcribe`
([opnames](../opnames/plan.md)), en `/bonzaiwork/remote/…` ([mobiele-app](../mobiele-app/plan.md)). De app vraagt bij de start wel
naar `/bonzaiwork/projects`; een 404 is het teken dat het gat er is.

### 7.3 Alle hulpmiddelen van de AI

| Server | Hulpmiddelen | Onderwerp |
|---|---|---|
| `breinen` | `persoonlijk_brein_lezen`, `persoonlijk_brein_zoeken`, `persoonlijk_brein_schrijven`, `persoonlijk_brein_bewerken`, `voorkeur_voorstellen`, `identiteit_voorstellen` | [my-agent](../my-agent/plan.md) |
| `breinen` | `dromen_chats_lezen` | [dromen](../dromen/plan.md) |
| `breinen` **[VLAG UIT]** | `breinen_lijst`, `brein_zoeken`, `brein_lezen`, `brein_delen` | [teamkennis](../teamkennis/plan.md) |
| `vandaag` | `taken_lijst`, `taak_toevoegen`, `taak_afvinken` | [taken](../taken/plan.md) |
| `vandaag` | `eerste_stap`, `dagplan_voorstellen`, `agenda_lezen`, `mail_ongelezen`, `mail_lezen`, `bericht_melden`, `voorbereiding_melden`, `belofte_voorstellen`, `inbox_lezen`, `inbox_afhandelen` | [agent-rondes](../agent-rondes/plan.md) |
| `my_<naam>` **[VLAG UIT]** | Wat een persoonlijke connectie aanbiedt | [personal-connections](../personal-connections/plan.md) |

Er is geen hulpmiddel dat mail verstuurt, git uitvoert of een voorstel goedkeurt (FR-027 tot en met FR-029). Daarnaast heeft de AI
de gewone hulpmiddelen van de engine; wat daarvan mag, staat in [engine-en-toegang](../engine-en-toegang/plan.md).

**Meegeleverd:** de commando's `/capture`, `/triage`, `/retrieve`, `/review`, `/record-decision`, `/express`, `/session-close` en
`/onthoud`, de skill `brein-mensen` en de agent `agent`. `/delen`, ook als `/share`, alleen met teamkennis **[VLAG UIT]**
([werkwijzen-en-skills](../werkwijzen-en-skills/plan.md)).

### 7.4 Het contract van de app

`app/backend/types.ts › Backend`. De schermen kennen niets anders dan dit.

| Groep | Waarvoor | Onderwerp |
|---|---|---|
| `status`, `keys` | Verbinding en Bonzai Key; `keys.refreshModels` | [litellm-en-keys](../litellm-en-keys/plan.md), [modellen](../modellen/plan.md) |
| `projects`, `members`, `links`, `clients` | Projecten en wat erbij hoort | [projecten](../projecten/plan.md) |
| `chats`, `groups`, `subscribe` | Sessies en de stroom | [sessies](../sessies/plan.md), [chat](../chat/plan.md) |
| `interactions`, `composer` | Vragen van de AI; het typveld | [chat](../chat/plan.md) |
| `attention`, `today` | Wat wacht; de dag, taken, kaarten | [voor-jou](../voor-jou/plan.md), [taken](../taken/plan.md), [agent-rondes](../agent-rondes/plan.md) |
| `config` | Instructies, skills, commando's, connecties, bestanden, mappen | [instellingen](../instellingen/plan.md), [werkwijzen-en-skills](../werkwijzen-en-skills/plan.md), [connecties](../connecties/plan.md) |
| `personalConnections` **[VLAG UIT]** | Connecties voor elk project | [personal-connections](../personal-connections/plan.md) |
| `brains` | My agent, geschiedenis, voorstellen, dromen, teamkennis | [my-agent](../my-agent/plan.md), [my-agent-opslag](../my-agent-opslag/plan.md) |
| `routines` | Routines en runs | [routines](../routines/plan.md) |
| `recordings` **[OP SLOT]** | Opnames | [opnames](../opnames/plan.md) |
| `settings`, `desktop` | Variabelen en versies; mappen en links openen | [instellingen](../instellingen/plan.md), [desktop-en-verpakking](../desktop-en-verpakking/plan.md) |
| `feedback` | Een rapport verzamelen en bewaren | [feedback](../feedback/plan.md) |

Een fout is altijd een `BackendError` met een code, een zin, een status en de technische tekst. Schermen beslissen op de code, niet op
de woorden ([frontend-contract-en-demo](../frontend-contract-en-demo/plan.md)).

## 8. Achtergrondwerk en tijden

Een register van wat steeds terugkomt en van de grenzen die in meer dan één onderwerp meespelen. De rest staat in §8 van het plan
van elk onderwerp.

### 8.1 Klokken in de server

| Wat | Waarde | Waar | Onderwerp |
|---|---|---|---|
| Breinen en projecten bijhouden | 10 s | `brains/src/server-hooks.ts`, `reconcileEveryMs` | [my-agent-opslag](../my-agent-opslag/plan.md) |
| Eigen leesvragen beantwoorden | 1,5 s | brains `readsEveryMs`; routines en today `permissionPollMs` | [engine-en-toegang](../engine-en-toegang/plan.md) |
| Mappen opnieuw laden in de engine | 5 s | brains, `folderReloadEveryMs` | [werkwijzen-en-skills](../werkwijzen-en-skills/plan.md) |
| Ophalen van buiten **[VLAG UIT]**, met teamkennis of eigen opslag online aan | 10 min | `brains/src/server-hooks.ts`, `fetchEveryMs` | [teamkennis](../teamkennis/plan.md), [my-agent-opslag](../my-agent-opslag/plan.md) |
| Vastleggen na stilte | 15 s | brains, `quietMs` | [my-agent-opslag](../my-agent-opslag/plan.md) |
| De klok van routines | 30 s | `routines/src/routines.ts`, `tickMs` | [routines](../routines/plan.md) |
| Gemist na; bewaarde runs | 10 min; 50 per routine | `MISSED_AFTER_MS`; `RUNS_KEPT` | [routines](../routines/plan.md) |
| Rondes bijhouden | 30 s, en één keer 5 s na de start | `today/src/hooks.ts`, `reconcileEveryMs` | [agent-rondes](../agent-rondes/plan.md) |
| Agenda | hooguit elke 5 min, 8 dagen vooruit | `MEETINGS_EVERY_MS`, `MEETING_HORIZON_MS` | [agent-rondes](../agent-rondes/plan.md) |
| Dromen | 03:00; inhalen op zijn vroegst 2 min na de start | `brains/src/dream.ts`, `DREAM_HOUR` | [dromen](../dromen/plan.md) |
| Connecties nakijken bij de engine | 60 s | De server: `server/engine-v2-preview.ts`, `ENGINE_V2_UPKEEP_WAITS.mcpHealthMs` (code van OpenWork) | [connecties](../connecties/plan.md) |

### 8.2 Klokken in de app

| Wat | Waarde | Onderwerp |
|---|---|---|
| Voorstellen en gedeelde zaken | 5 s | [my-agent](../my-agent/plan.md), [teamkennis](../teamkennis/plan.md) |
| Breinen; wat op de gebruiker wacht | 10 s | [my-agent-opslag](../my-agent-opslag/plan.md), [voor-jou](../voor-jou/plan.md) |
| De dag van de agent; runs van een routine | 15 s | [voor-jou](../voor-jou/plan.md), [routines](../routines/plan.md) |
| Samenvattingen op de projectenpagina | 20 s | [projecten](../projecten/plan.md) |
| Routines, recente sessies, sessies van een project | 30 s | [routines](../routines/plan.md), [sessies](../sessies/plan.md) |
| Connecties, zolang er een op `pending` staat (tijdens het aanmelden) | 1 s | [connecties](../connecties/plan.md), [personal-connections](../personal-connections/plan.md) |
| Stroom opnieuw verbinden | 1, 2, 4, 8, dan 15 s | [chat](../chat/plan.md) |
| Zelf opslaan van instructies | 800 ms (`AUTOSAVE_MS`) | [werkwijzen-en-skills](../werkwijzen-en-skills/plan.md) |

### 8.3 Wachten en grenzen die elkaar raken

| Wat | Waarde | Waar | Onderwerp |
|---|---|---|---|
| De server houdt een vroeg verzoek vast | tot 30 s | `whenStarted` in litellm en brains; routines en today hebben dit niet | [upstream-fork](../upstream-fork/plan.md) |
| Vraag van de app wat de server kan | 5 s | `app/backend/live/http.ts › probe` | [frontend-contract-en-demo](../frontend-contract-en-demo/plan.md) |
| Gewoon verzoek; een startende engine | 30 s; 45 s (`STARTING_PATIENCE_MS`) | `app/backend/live/http.ts` | [frontend-contract-en-demo](../frontend-contract-en-demo/plan.md) |
| Wachten op de engine | 120 s; 20 s met een fout | `app/backend/live/index.ts › waitForEngine` | [chat](../chat/plan.md) |
| Notitie met geschiedenis | 10 MiB | `brains/src/sync.ts`, `SIZE_LIMIT` | [my-agent-opslag](../my-agent-opslag/plan.md) |
| Bestand met taken; aantal bestanden | 512 KiB; 5000 | `today/src/scan.ts` | [taken](../taken/plan.md) |
| Leesbaar bestand; bijlage | 5.000.000 bytes; 25 MiB, 10 per bericht | `server/routes/files.ts`, `FILE_SESSION_MAX_FILE_BYTES`; `app/features/chat/composer.tsx`, `MAX_FILE_BYTES` | [documentpaneel](../documentpaneel/plan.md), [chat](../chat/plan.md) |
| Eigen instructies in elke sessie | 32 KiB (`PERSONAL_INSTRUCTIONS_LIMIT`) | brains | [my-agent](../my-agent/plan.md) |
| Naam van een project | 80 tekens | `policy/src/project-folder-name.ts` | [projecten](../projecten/plan.md) |
| Gewijzigde bestanden van OpenWork | waarschuwing boven 10 (`SOFT_LIMIT`) | `scripts/bonzaiwork/check-patches.mjs` | [upstream-fork](../upstream-fork/plan.md) |

De eerste twee regels van §8.3 passen niet op elkaar: de server mag langer wachten dan de app geduld heeft. Daardoor kan een trage
start lijken op een server zonder functies (BG-13).

## 9. De app

### 9.1 Schermen en adressen

De adressen staan in `app/lib/router.ts`; de volledige lijst, met oude namen, staat in [app-shell](../app-shell/plan.md). Een sessie staat op `#/p/:id/c/:sessie`, een project op `#/p/:id` met een deel erachter.

| Scherm | Adres | Map in `app/features/` | Onderwerp |
|---|---|---|---|
| "For you" | `#/`, ook `#/vandaag` en `#/voor-jou` | `home`, `today` | [voor-jou](../voor-jou/plan.md) |
| "Tasks" | `#/taken` | `tasks` | [taken](../taken/plan.md) |
| Sessies; een nieuwe sessie | `#/sessies`; `#/nieuw`, `#/nieuw/:projectId` | `sessions` | [sessies](../sessies/plan.md) |
| Projecten; een project | `#/projecten`; `#/p/:id`, met `/bestanden`, `/updates`, `/leden`, `/links` of `/brein` (Settings, de groep `brein`) | `projects`, `project` | [projecten](../projecten/plan.md) |
| Een sessie, met paneel via `?bestand=` | `#/p/:id/c/:sessie` | `chat` | [chat](../chat/plan.md), [documentpaneel](../documentpaneel/plan.md) |
| "Routines" | `#/routines`, `#/routines/:id`, `#/p/:id/routines` | `routines` | [routines](../routines/plan.md) |
| "My agent" | `#/brein` | `brain` | [my-agent](../my-agent/plan.md), [my-agent-opslag](../my-agent-opslag/plan.md) |
| "Meetings" **[OP SLOT]** | `#/opnames`, `#/opnames/:id`, `#/p/:id/opnames` | `recordings` | [opnames](../opnames/plan.md) |
| "Settings" | `#/instellingen/…`, `#/p/:id/instellingen/…` | `settings` | [instellingen](../instellingen/plan.md) |
| Welkom | `#/welkom` | `onboarding` | [onboarding](../onboarding/plan.md) |
| Het venster eromheen; een onbekend adres | elk adres; `#/niet-gevonden` | `shell` | [app-shell](../app-shell/plan.md) |
| Feedback | een venster over het scherm | `feedback` | [feedback](../feedback/plan.md) |

### 9.2 Hoe een scherm zijn toestanden toont

| Toestand | Afspraak voor de hele app | Waar het afwijkt |
|---|---|---|
| Laden | Een skelet op de plek van de inhoud | – |
| Leeg | Een zin over wat er kan komen, met hoogstens één volgende stap | – |
| Fout | De fout op de plek zelf, met "Retry" als opnieuw proberen zin heeft ([ontwerpsysteem-en-teksten](../ontwerpsysteem-en-teksten/plan.md)) | Een lijst die niet laadt, is op veel plekken leeg (BG-18) |
| Op slot | De knop of plek blijft staan met een slot en één zin | Met een vlag uit is er juist niets te zien |

### 9.3 Mogelijkheden en query-sleutels

`app/backend/types.ts › Capabilities`. "Live" is de eerste release.

| Mogelijkheid | Live | Demo | Bepaald door |
|---|---|---|---|
| `routines`, `brains`, `today`, `harness` | aan | aan | De route bestaat |
| `usage`, `contentSearch` | uit | aan | `/bonzaiwork/projects` bestaat niet |
| `projectMeta`, `links` | `device` | `server` | Zelfde |
| `globalConfig` | uit | aan | Vast |
| `folderPicker`, `revealPath` | aan in de desktop-app | uit | De brug van Electron |
| `teamKnowledge`, `remotePersonalStorage` | uit | aan | `/bonzaiwork/brains/capabilities` |
| `personalConnections`, `suggestedConnections` | uit; de lijst uit de build | aan; een voorbeeldlijst | `/bonzaiwork/connections/capabilities` |
| `recordings`, `members`, `sharing`, `notifications` | uit | uit | Vast |

`notifications` en `projectMeta` leest geen enkel scherm. Voor `bonzaiworkRootChats` is er geen mogelijkheid: de app merkt er niets
van ([releaseschakelaars](../releaseschakelaars/plan.md)).

De query-sleutels staan op één plek, `app/backend/queries.ts › keys`:

| Groep | Sleutels |
|---|---|
| Algemeen | `status`, `env`, `versions`, `attention`, `clients` |
| Projecten | `projects`, `summary`, `usage`, `members`, `links`, `config` (met een deel erachter), `composer` |
| Sessies | `sessions`, `recent-chats` |
| Breinen | `brains`, `brain-proposals`, `brain-shares`, `brain-dreaming`, `brain-harness`, `brain-author`, `brain-reads` |
| Werk | `routines`, `runs`, `today`, `today/settings`, `recordings`, `recording` |

Een vraag wordt één keer opnieuw geprobeerd en ververst als het venster weer vooraan staat. Een wijziging wordt niet herhaald. Met
teamkennis uit krijgt een sleutel voor breinen een eigen toevoeging, zodat gegevens van twee standen niet door elkaar lopen.

### 9.4 Wat op het apparaat staat

In `localStorage`, met het voorvoegsel `bonzaiwork.`:

| Sleutel | Wat | Onderwerp |
|---|---|---|
| `meta.v1.<host>` | Kleur, klant, links, beschrijving, vastgemaakt, archief, notities bij een sessie | [projecten](../projecten/plan.md), [sessies](../sessies/plan.md) |
| `failedChats.<host>`, `chatGroup.<p>`, `session-choice.v1.<sessie>` | Mislukte sessies, groepering, gekozen model | [sessies](../sessies/plan.md), [modellen](../modellen/plan.md) |
| `draft.<p>.<sessie>`, `decisions.<sessie>` | Concept; genomen beslissingen | [chat](../chat/plan.md) |
| `brainReads` | Onthouden antwoorden bij lezen | [engine-en-toegang](../engine-en-toegang/plan.md) |
| `lastProject`, `sidebar`, `tabs.v1` | Laatste project, zijbalk, tabbladen | [app-shell](../app-shell/plan.md) |
| `theme` | Licht of donker | [instellingen](../instellingen/plan.md) |
| `lastSeenAt`, `storage-seen.v1` | Wat al gezien is | [voor-jou](../voor-jou/plan.md) |
| `panel-width.v1`; `projectSort` | Breedte van het paneel; volgorde van projecten | [documentpaneel](../documentpaneel/plan.md); [projecten](../projecten/plan.md) |
| `starred-models.v1`, `moved-to-auto.v1` | Sterren; eenmalige overgang | [modellen](../modellen/plan.md) |
| `share-declined.v1.…` **[VLAG UIT]** | Geweigerd delen | [teamkennis](../teamkennis/plan.md) |
| `demo.…` **[DEMO]** | De hele stand van de demo | [frontend-contract-en-demo](../frontend-contract-en-demo/plan.md) |

De `<host>` is het adres van de lokale server met zijn poort. Bij een andere poort zijn die gegevens dus weg; sleutels zonder
`<host>`, zoals de tabbladen, blijven (BG-19).

### 9.5 Wat de demo speelt

**Echt of demo.** De app kiest één keer, bij het starten (`app/backend/select.ts › wantsLive`, `createBackend`; FR-060):

1. met de brug van Electron (`window.__OPENWORK_ELECTRON__`) de echte server;
2. in een ontwikkelbuild met `?server=…&token=…` in het adres ook de echte server;
3. in elk ander geval de demo.

Elke uitvoering is een eigen deel van de bundel: de voorbeelden laden nooit in de desktop-app, en de code voor de server nooit in de demo.

De demo draait in elke browser zonder server en toont "Sample data in this browser. Nothing is sent to a server.". Ze speelt vaste
antwoorden, sessies, routines, My agent en teamkennis na, met dezelfde regels uit de gedeelde pakketten. In het adres is te kiezen:

| Schakelaar | Wat |
|---|---|
| `?demo=leeg` | Een lege app |
| `?sleutel=gebruiker` (tweede naam: `?keyMode=`) | Eén key per gebruiker |
| `?agent=uit`, `leeg`, `avond` | De stand van de agent op Voor jou |
| `?teamKnowledge=0`, `?remotePersonalStorage=0`, `?personalConnections=0` | Zoals de eerste release |
| `?voorkeur=geen`, `?auto=deels`, `?engine=v2` | Modellen en engine |
| `?brein=` | De stand van My agent, dromen en teamkennis, zoals `conflict`, `geheim`, `voorkeur`, `dromen`, `dromen-slot` ([my-agent-opslag](../my-agent-opslag/plan.md), [dromen](../dromen/plan.md), [teamkennis](../teamkennis/plan.md)) |
| `?opslag=` | Wat de server bij de start in zijn eigen bestanden vond: `hersteld`, `kwijt`, `delen-opzij`, `voorkeuren-opzij`, `niet-bewaard` ([my-agent-opslag](../my-agent-opslag/plan.md)) |
| `?delen=` | Een geval bij delen: `conflict`, `wacht`, `geweigerd`, `geheim`, `naam`, `herstart` ([teamkennis](../teamkennis/plan.md)) |
| `?taak=` | Een fout bij een taak van het team: `veranderd`, `offline`, `geen-auteur`, `geweigerd`, `geen-laag` ([taken](../taken/plan.md)) |
| `?terugzetten=` | Een geval bij terugzetten in teamkennis: `veranderd`, `offline`, `weghalen` ([teamkennis](../teamkennis/plan.md)) |

De demo zet drie vlaggen standaard aan en toont dus meer dan de eerste release (OV-07).

## 10. Schakelaars en koppelpunten

### 10.1 De vier releasevlaggen

In `packages/features/src/registry.ts`; allemaal standaard uit, en alleen aan bij precies `true`.

| Vlag | Variabele | Wat | Let op |
|---|---|---|---|
| `bonzaiworkTeamKnowledge` | `DEN_FEATURE_BONZAIWORK_TEAM_KNOWLEDGE` | [teamkennis](../teamkennis/plan.md) | Zet `bonzaiworkRootChats` buiten werking |
| `bonzaiworkPersonalRemote` | `DEN_FEATURE_BONZAIWORK_PERSONAL_REMOTE` | Eigen opslag online ([my-agent-opslag](../my-agent-opslag/plan.md)) | De desktop-app zet haar altijd uit |
| `bonzaiworkPersonalConnections` | `DEN_FEATURE_BONZAIWORK_PERSONAL_CONNECTIONS` | [personal-connections](../personal-connections/plan.md) | Niet samen met de volgende; niets houdt dat tegen (BG-10) |
| `bonzaiworkRootChats` | `DEN_FEATURE_BONZAIWORK_ROOT_CHATS` | [project-chat-root](../project-chat-root/plan.md) | Doet niets op Windows en niet met teamkennis |

Hoe een vlag gelezen wordt, wat uitzetten doet en hoe je haar aanzet, staat in
[releaseschakelaars](../releaseschakelaars/plan.md).

### 10.2 Noodremmen

Alleen de waarde `0` doet iets; een herstart is nodig.

| Variabele | Zet uit | Onderwerp |
|---|---|---|
| `BONZAIWORK_HARNESS` | Meegeleverde skills en commando's | [werkwijzen-en-skills](../werkwijzen-en-skills/plan.md) |
| `BONZAIWORK_DREAMING` | Dromen | [dromen](../dromen/plan.md) |
| `BONZAIWORK_TODAY` | De agent op Voor jou en Taken | [agent-rondes](../agent-rondes/plan.md) |

### 10.3 De andere variabelen

| Groep | Variabelen | Onderwerp |
|---|---|---|
| Modellen en key | `BONZAIWORK_LITELLM_BASE_URL` (verplicht), `BONZAIWORK_KEY_MODE`, `BONZAIWORK_DEFAULT_MODEL`, `BONZAIWORK_PREFERRED_MODELS` | [litellm-en-keys](../litellm-en-keys/plan.md), [modellen](../modellen/plan.md) |
| Voorgestelde diensten | `BONZAIWORK_SUGGESTED_CONNECTIONS` | [connecties](../connecties/plan.md) |
| Plekken | `BONZAIWORK_STATE_DIR`, `BONZAIWORK_GIT_DIRECTORY` | [desktop-en-verpakking](../desktop-en-verpakking/plan.md) |
| Aanhaakpunt en engine | `OPENWORK_SERVER_HOOKS`, `OPENWORK_OPENCODE2_BIN`, `OPENCODE_DB`, `OPENCODE_CLAUDE_PATH` | [upstream-fork](../upstream-fork/plan.md), [engine-en-toegang](../engine-en-toegang/plan.md) |
| Onderdelen van OpenWork uit | `OPENWORK_DISABLE_UPDATER`, `OPENWORK_DISABLE_FREE_INFERENCE`, `OPENWORK_DISABLE_HOSTED_MODELS`, `VITE_DISABLE_OPENWORK_MODELS`, `OPENCODE_DISABLE_MODELS_FETCH`, `OPENCODE_MODELS_URL` | [desktop-en-verpakking](../desktop-en-verpakking/plan.md) |
| Alleen bij het bouwen | `BONZAIWORK_BUILD_ENV`, `BONZAIWORK_GIT_TARGET`, `BONZAIWORK_ELECTRON_BUILD`, `VITE_BONZAIWORK_FEEDBACK_REPO` | [desktop-en-verpakking](../desktop-en-verpakking/plan.md), [feedback](../feedback/plan.md) |
| Alleen voor tests | `BONZAIWORK_TEST_FILE_REMOTES`, `BONZAIWORK_TEST_QUIET_MS`, `BONZAIWORK_E2E_KEEP` | [my-agent-opslag](../my-agent-opslag/plan.md) |
| Van OpenWork, ook hier van kracht | `OPENWORK_ELECTRON_REMOTE_DEBUG_PORT` (de poort voor ontwikkelaars, BG-02; de smoketest gebruikt hem), `OPENWORK_ELECTRON_USERDATA` (een andere gebruikersmap), `OPENWORK_ELECTRON_START_URL`, `OPENWORK_ELECTRON_DISABLE_PROTOCOL_REGISTRATION`, `OPENWORK_SERVER_LOG_FILE` (het logbestand dat feedback leest), `OPENWORK_ELECTRON_APP_NAME` (niet gebruiken: verandert de naam van het item in de sleutelhanger) | [desktop-en-verpakking](../desktop-en-verpakking/plan.md), [feedback](../feedback/plan.md) |
| **[VOORSTEL]** | `BONZAIWORK_REMOTE`, `BONZAIWORK_REMOTE_PORT`, `VITE_BONZAIWORK_TARGET` | [mobiele-app](../mobiele-app/plan.md) |

Een gebruiker heeft zelf vier schakelaars, allemaal standaard uit: de agent, mail, agenda en dromen (FR-032).

### 10.4 Koppelpunten met OpenWork

De 12 gewijzigde bestanden staan met hun reden in `PATCHES.md`; [upstream-fork](../upstream-fork/plan.md) legt ze uit.

| Waarvoor | Bestanden |
|---|---|
| Het aanhaakpunt aanroepen in de server | `apps/server/src/server.ts`, `engine-v2-preview.ts`, `managed-opencode-v2.ts`, `organization-provider-gate.ts` |
| Het register van de vlaggen | `packages/features/src/registry.ts`, `resolve.test.ts`; `packaging/helm/openwork-ee/values.yaml`, `values.schema.json` |
| De updater uit in de desktop-app | `apps/desktop/electron/updater.mjs`, `app-menu.mjs` |
| Regels van de repository | `AGENTS.md`, `.gitignore` |

Wat BonzaiWork verder van OpenWork gebruikt, importeert het of roept het via een route aan.

## 11. Ontwerpkeuzes en wat niet gekozen is

Alleen keuzes die over onderwerpen heen gaan. De besluiten zelf staan in de kennisbank; [spec.md](spec.md) bijlage A koppelt ze aan
eisen. Waar het product bewust anders is dan de referentie, staat bijeen in [spec.md](spec.md) §2.3.

| Keuze | Waarom | Afgevallen | Bron |
|---|---|---|---|
| Een fork met een dunne laag | OpenWork heeft de server, de engine en de desktop-schil al, en verandert dagelijks | Losse code naast een oude kopie: dan stopt het overnemen | [gouden regel](../../kennisbank/knowledge/eisen/gouden-regel.md) |
| Eén aanhaakpunt in de server | Eén plek om te onderhouden bij een merge | De map met uitbreidingen van OpenWork: die kan geen stroom doorgeven. Losse wijzigingen per functie | [server-hooks-aanhaakpunt](../../kennisbank/knowledge/besluiten/platform/server-hooks-aanhaakpunt.md) |
| Eigen schermen, niets uit `apps/app` | Die schermen veranderen snel en zitten vast aan de cloud van OpenWork | Hun onderdelen importeren, wat de referentie nog toestond (K1) | [eigen-ui](../../kennisbank/knowledge/besluiten/platform/eigen-ui.md) |
| LiteLLM als enige provider, op twee plekken afgedwongen | Sleutels, kosten en keuze op één plek | Alleen de controle in de server: engine v2 leest ook een configbestand uit het project | [litellm-enige-provider](../../kennisbank/knowledge/besluiten/platform/litellm-enige-provider.md) |
| De key versleuteld, en een lokale route ertussen | De engine en de AI zien de key nooit | Geen alternatief vastgelegd | [keys-keychain-proxy](../../kennisbank/knowledge/besluiten/platform/keys-keychain-proxy.md) |
| Het adres van LiteLLM in de build | De gebruiker hoeft niets in te vullen | De gebruiker het adres laten invullen | [litellm-url-ingebakken](../../kennisbank/knowledge/besluiten/platform/litellm-url-ingebakken.md) |
| Alleen engine v2 | Eén manier van werken om te bouwen en te toetsen | v1 en v2 naast elkaar in de app | [alleen-engine-v2](../../kennisbank/knowledge/besluiten/platform/alleen-engine-v2.md) |
| De bouwconfiguratie is `.mjs` | Ze leest die van OpenWork en vervangt alleen schermen, begin, identiteit, iconen en uitgeefdoel | De `.yml` uit de referentie: electron-builder voegt lijsten samen bij `extends`, dus de schermen en het uitgeefdoel van OpenWork bleven erin | [builder-config-mjs](../../kennisbank/knowledge/besluiten/platform/builder-config-mjs.md) |
| Het model per sessie, gekozen door de app | Engine v2 kent geen `model` in de runtimeconfiguratie | Eén model in de configuratie, zoals de referentie vraagt | [`README.md`](../../README.md), "Afwijkingen van de referentie" |
| Een eigen database voor sessies | Een losse OpenCode op dezelfde computer blijft ongemoeid | `OPENCODE_DB` voor het hele proces: dat breekt v1 | [eigen-v2-geschiedenis](../../kennisbank/knowledge/besluiten/platform/eigen-v2-geschiedenis.md) |
| Een project is een workspace | Map, key en geschiedenis hangen er al aan | Een eigen begrip naast de workspace | [project-is-workspace](../../kennisbank/knowledge/besluiten/platform/project-is-workspace.md) |
| Projecten staan in My agent | De AI kent het werk van de gebruiker en alles heeft één geschiedenis | Elk project een eigen map met eigen opslag | [project-staat-in-het-persoonlijke-brein](../../kennisbank/knowledge/besluiten/breinen/project-staat-in-het-persoonlijke-brein.md) |
| Geschiedenis en delen in code | Een model vergeet een instructie of voert haar half uit | De AI git laten doen | [sync-is-code](../../kennisbank/knowledge/besluiten/breinen/sync-is-code.md) |
| Voorstellen op een kaart | Wat blijvend is, moet de gebruiker gezien hebben | De AI het bestand zelf laten schrijven | [voorkeuren-via-kaart](../../kennisbank/knowledge/besluiten/breinen/voorkeuren-via-kaart.md) |
| Live doet niet alsof | De gebruiker mag niet denken dat iets werkt wat er niet is | Voorbeeldgegevens tonen waar een route ontbreekt | [live-doet-niet-alsof](../../kennisbank/knowledge/besluiten/platform/live-doet-niet-alsof.md) |
| Eén contract met twee uitvoeringen | De schermen zijn te bouwen en te bekijken zonder server | Afgeleid uit de code: losse nepgegevens per scherm | [frontend-contract-en-demo](../frontend-contract-en-demo/plan.md) |
| De eerste release persoonlijk | Delen vraagt eerst een nieuwe beoordeling | Teamkennis en eigen opslag online meteen aan | [eerste-release-persoonlijk](../../kennisbank/knowledge/besluiten/platform/eerste-release-persoonlijk.md) |
| Vlaggen in het register van OpenWork | De regel van `AGENTS.md` wijst daarheen | Een eigen register: scheelt vier gewijzigde bestanden, open (OV-04) | [releaseschakelaars](../releaseschakelaars/plan.md) |
| Uitzetten wist niets | Weer aanzetten geeft alles terug | Reden voor een andere keuze niet vastgelegd | [eerste-release-persoonlijk](../../kennisbank/knowledge/besluiten/platform/eerste-release-persoonlijk.md) |
| App Engels, AI Nederlands | Gekozen op 17 december 2026 | Een app in het Nederlands, zoals eerst | [app-in-het-engels](../../kennisbank/knowledge/besluiten/functies/app-in-het-engels.md) |
| Eerst de specificatie | Het product moet uit de documenten te herbouwen zijn | Achteraf documenteren | [specificatie-eerst](../../kennisbank/knowledge/besluiten/platform/specificatie-eerst.md) |

## 12. Verschillen tussen documentatie en code

De verschillen die het gedrag raken, staan in [spec.md](spec.md) §13.1 (K1 tot en met K11), en waar specificaties elkaar
tegenspreken in §13.2 (K16 en K18 tot en met K23; K12 tot en met K15 en K17 zijn vervallen). Hier staat wat alleen voor wie bouwt telt.

| Wat | Wat er staat | De code |
|---|---|---|
| `docs/bonzaiwork/README.md`, "Ontwikkelen" | Laadt alleen de module voor LiteLLM | De app laadt de bundel met zes onderdelen |
| `README.md` en die van de bundel | Noemen het pakket voor connecties niet | `packages/bonzaiwork-connections` is onderdeel van de bundel |
| Een opmerking in `app/backend/demo/index.ts` | Drie schakelaars in het adres | Meer, zie §9.5 |
| `README.md` van brains | Een soort `project` | In de code heet die `shared` |

Dode of halve delen, die een herbouw niet hoeft over te nemen: de route `litellm/ws/…` zonder aanroeper, `serverMetaStore` voor een
route die niet bestaat, de mogelijkheden `notifications` en `projectMeta` die niemand leest, de schermen van opnames achter een vast
slot, en engine v1 die nog meestart.

## 13. Tests en metingen

De tests zijn voor deze specificatie niet opnieuw gedraaid, op twee kleine uitzonderingen na: bij het onderzoek slaagden de tests van
`policy` (32) en gaf `check-patches.mjs` 12 gewijzigde en 14 nieuwe bestanden met een waarschuwing. De test van de bundel startte in
die omgeving niet, omdat de pakketten niet geïnstalleerd waren.

### 13.1 Wat het geheel bewijst

| Test | Wat ze bewijst | Draaien |
|---|---|---|
| `apps/bonzaiwork/scripts/smoke-packaged.mjs` | De verpakte Linux-app: git mee, naam en iconen, adres van LiteLLM, eerste start tot een sessie, My agent met een project, teamkennis en opslag online uit, geen updater, één beurt met de juiste key, eigen database, feedback zonder key, geen verkeer naar `*.openworklabs.com` | Na het verpakken, met `node` |
| `packages/bonzaiwork-litellm/e2e/engine.e2e.ts` | Alleen LiteLLM, de juiste key per project, geen key op schijf of in logs | `pnpm --filter @bonzaiwork/litellm e2e` |
| `packages/bonzaiwork-brains/e2e/brains.e2e.ts` | Een beurt met My agent en teamkennis, git geweigerd | `pnpm --filter @bonzaiwork/brains e2e` |
| `packages/bonzaiwork-brains/e2e/project-chat-root.e2e.ts` | Projectsessies in de root, vlag uit en aan | `pnpm --filter @bonzaiwork/brains e2e:root` |
| `packages/bonzaiwork-connections/e2e/connections.e2e.ts` | Eén aanmelding, uit per project, vlag, weghalen | `pnpm --filter @bonzaiwork/connections e2e` |
| `packages/bonzaiwork-server-hooks/test/` | De bundel: routes, dubbele routes, vlaggen, samenwerking van de onderdelen | `pnpm --filter @bonzaiwork/server-hooks test` |
| `apps/server/test/downstream-hooks.test.ts`, `downstream-engine-mcp.test.ts`, `opencode-v2-session-placement.test.ts` | Het aanhaakpunt; zonder module laadt er niets en geldt geen extra regel | `bun test` in `apps/server` |
| `packages/bonzaiwork-*/test/` | De regels per pakket | `bun test` per pakket |
| `apps/bonzaiwork/src/**/*.test.ts(x)` | De schermen, het contract, de demo, adressen en teksten | `pnpm --filter @bonzaiwork/app test` |
| `packages/features/src/resolve.test.ts` | Hoe een vlag gelezen wordt | `pnpm --dir packages/features test` (de test van Node, niet bun) |
| `scripts/bonzaiwork/check-patches.mjs` | Elke wijziging in OpenWork staat in `PATCHES.md` | `node` |
| `scripts/bonzaiwork/prepush.ts` | De hele reeks vóór een push | `bun scripts/bonzaiwork/prepush.ts` |

Per onderwerp staat de lijst in §13 van zijn plan.

### 13.2 Wat niet getest is

- Windows, helemaal. macOS alleen met de hand, en niet meer sinds `v0.18.63` (BG-06) **[NIET GEMETEN]**.
- Een echte Microsoft 365, en dromen met een echt model **[NIET GEMETEN]**.
- Wat de engine zelf naar buiten stuurt **[NIET GEMETEN]**.
- Niet in de pipeline: de tests van `harness`, de hook van de sessie, de controle van de kennisbank en de proeven in `spikes`. De pipeline op
  GitHub staat stil sinds 20 november 2026 (BG-03; [ontwikkelproces](../ontwikkelproces/plan.md)).
- De gebruikersverhalen van [spec.md](spec.md) §6 gaan over onderwerpen heen. Alleen US-1 en een deel van US-2 en US-11 zitten in
  één test, de smoketest. De andere zijn alleen per onderwerp gedekt.

## 14. Code-kaart en herleidbaarheid

### 14.1 Waar wat staat

**De bestanden van dit onderwerp:** wat het geheel bij elkaar houdt.

| Plek | Bestanden |
|---|---|
| Regels van de repository | `AGENTS.md`, `CLAUDE.md`, `PATCHES.md`, `bonzaiwork.upstream.json` |
| Documenten | `docs/bonzaiwork/referentie.md`, `README.md`, `release-notes.md`, `windows.md`, `ontbrekende-server-routes.md`; de kennisbank onder `docs/bonzaiwork/kennisbank/knowledge/` |
| Het begin van de app | `apps/bonzaiwork/desktop-main/main.ts`, `safe-storage-key-store.ts`, `diagnostics-source.ts`; `apps/bonzaiwork/package.json`, `build.env.example` |
| Het begin van het venster | `app/main.tsx`, `app/app.tsx`, `app/lib/router.ts`, `app/lib/native-app-name.ts`, `app/copy.ts`, `app/copy/shell.ts` |
| Het contract | `app/backend/types.ts`, `select.ts`, `queries.ts`, `live/index.ts`, `demo/index.ts` |
| De eerste start | `app/features/onboarding/gate.ts`, `onboarding.tsx` |
| De server | `apps/server/src/downstream-hooks.ts`; `packages/bonzaiwork-server-hooks/src/server-hooks.ts`, `release-features.ts`, `engine-history.ts`; `packages/bonzaiwork-policy/src/index.ts` |
| Vlaggen | `packages/features/src/registry.ts`, `resolve.ts` |
| Bouwen en toetsen | `apps/bonzaiwork/scripts/package.mjs`, `build-electron-entry.mjs`, `build-env.mjs`, `smoke-packaged.mjs`; `apps/desktop/electron-builder.bonzaiwork.mjs`; `scripts/bonzaiwork/check-patches.mjs`, `prepush.ts`; `.github/workflows/bonzaiwork.yml`, `upstream-sync.yml` |

De gewijzigde bestanden van OpenWork staan in §10.4.

**Elke map van BonzaiWork, met zijn hoofdonderwerp.** Veel bestanden horen bij meer onderwerpen; hier staat het onderwerp dat ze het
meest bepaalt. De indeling van gedeelde bestanden is een keuze van dit plan.

| Map of bestand | Onderwerp |
|---|---|
| `apps/server/src/downstream-hooks.ts`, `packages/bonzaiwork-server-hooks/` | [upstream-fork](../upstream-fork/plan.md); `release-features.ts` bij [releaseschakelaars](../releaseschakelaars/plan.md) |
| `scripts/bonzaiwork/check-patches.mjs`, `fork-workflows.mjs`, `upstream-sync-report.mjs` | [upstream-fork](../upstream-fork/plan.md) |
| `scripts/bonzaiwork/prepush.ts`, `ci-scope.mjs`, `kennisbank.ts`, `kennisbank-hook.ts`, `git-hooks/`; `.claude/`; `docs/bonzaiwork/kennisbank/` | [ontwikkelproces](../ontwikkelproces/plan.md), [spec-driven-development](../spec-driven-development/plan.md) |
| `scripts/bonzaiwork/fetch-git.mjs` | [desktop-en-verpakking](../desktop-en-verpakking/plan.md); gebruik van git bij [my-agent-opslag](../my-agent-opslag/plan.md) |
| `scripts/bonzaiwork/spikes/brains/`, `spikes/connections/` | [engine-en-toegang](../engine-en-toegang/plan.md), [personal-connections](../personal-connections/plan.md) |
| `packages/features/src/registry.ts` (de vier vlaggen) | [releaseschakelaars](../releaseschakelaars/plan.md) |
| `packages/bonzaiwork-litellm/` | [litellm-en-keys](../litellm-en-keys/plan.md), [modellen](../modellen/plan.md) |
| `packages/bonzaiwork-policy/src/index.ts` | [litellm-en-keys](../litellm-en-keys/plan.md), [modellen](../modellen/plan.md) |
| `policy/src/project-folder-name.ts` | [projecten](../projecten/plan.md) |
| `policy/src/personal-connections.ts` | [personal-connections](../personal-connections/plan.md) |
| `policy/src/team-action.ts`, `team-action-titles.ts`, `shared-layer-messages.ts` | [teamkennis](../teamkennis/plan.md) |
| `brains/src/server-hooks.ts`, `mcp.ts`, `trust.ts`, `plain-fs.ts`, `answers.ts` | [engine-en-toegang](../engine-en-toegang/plan.md), [my-agent](../my-agent/plan.md) |
| `brains/src/personal.ts`, `personal-brain-template.ts`, `template.ts`, `template-files.ts` | [my-agent](../my-agent/plan.md) |
| `brains/src/git.ts`, `sync.ts`, `registry.ts`, `brain-activity.ts`, `remote.ts`, `ssh.ts`, `secrets.ts`, `messages.ts` | [my-agent-opslag](../my-agent-opslag/plan.md) |
| `brains/src/project-folder.ts` | [projecten](../projecten/plan.md) |
| `brains/src/harness.ts`, `packages/bonzaiwork-harness/` | [werkwijzen-en-skills](../werkwijzen-en-skills/plan.md) |
| `brains/src/dream.ts` | [dromen](../dromen/plan.md) |
| `brains/src/sharing.ts`, `share.ts`, `context-layer.ts`, `team-action.ts`, `team-history.ts`, `project-brain-template.ts` | [teamkennis](../teamkennis/plan.md) |
| `brains/src/okf.ts` | [ontwikkelproces](../ontwikkelproces/plan.md) |
| `brains/src/project-root.ts` | [project-chat-root](../project-chat-root/plan.md) |
| `brains/templates/personal-brain/` | [my-agent](../my-agent/plan.md) |
| `brains/templates/project-brain/` **[VLAG UIT]** | [teamkennis](../teamkennis/plan.md) |
| `packages/bonzaiwork-routines/` | [routines](../routines/plan.md) |
| `today/src/notation.ts`, `scan.ts`, `rank.ts` | [taken](../taken/plan.md) |
| `today/src/store.ts`, `service.ts`, `read.ts`, `link.ts`, `model.ts`, `types.ts` | [voor-jou](../voor-jou/plan.md) |
| `today/src/agent.ts`, `connectors.ts`, `mcp.ts`, `hooks.ts` | [agent-rondes](../agent-rondes/plan.md) |
| `packages/bonzaiwork-feedback/`, `app/features/feedback/` | [feedback](../feedback/plan.md) |
| `packages/bonzaiwork-connections/` | [personal-connections](../personal-connections/plan.md); `suggestions.ts` bij [connecties](../connecties/plan.md) |
| `apps/bonzaiwork/desktop-main/`, `scripts/`, `resources/`; `apps/desktop/electron-builder.bonzaiwork.mjs` | [desktop-en-verpakking](../desktop-en-verpakking/plan.md) |
| `apps/bonzaiwork/index.html`, `vite.config.ts`, `public/` | [app-shell](../app-shell/plan.md), [frontend-contract-en-demo](../frontend-contract-en-demo/plan.md), [desktop-en-verpakking](../desktop-en-verpakking/plan.md) |
| `apps/server/test/downstream-hooks.test.ts`, `downstream-engine-mcp.test.ts` | [upstream-fork](../upstream-fork/plan.md) |
| `apps/server/test/opencode-v2-session-placement.test.ts` | [project-chat-root](../project-chat-root/plan.md) |
| `.github/ISSUE_TEMPLATE/bonzaiwork-bug.yml`, `bonzaiwork-idee.yml` | [feedback](../feedback/plan.md) |
| `.github/workflows/bonzaiwork.yml`; `upstream-sync.yml` | [ontwikkelproces](../ontwikkelproces/plan.md); [upstream-fork](../upstream-fork/plan.md) |
| `app/backend/` | [frontend-contract-en-demo](../frontend-contract-en-demo/plan.md) |
| `app/copy.ts`, `app/copy/`, `app/components/`, `app/styles.css`, `docs/bonzaiwork/design-system/` | [ontwerpsysteem-en-teksten](../ontwerpsysteem-en-teksten/plan.md) |
| `app/lib/` | Verdeeld: adressen en sneltoetsen bij [app-shell](../app-shell/plan.md), de rest per functie |
| `app/features/shell/`, `onboarding/`, `settings/` | [app-shell](../app-shell/plan.md), [onboarding](../onboarding/plan.md), [instellingen](../instellingen/plan.md) |
| `app/features/settings/connections.tsx`, `app/features/chat/app-chips.tsx` | [connecties](../connecties/plan.md) |
| `app/features/settings/personal-connections.tsx` | [personal-connections](../personal-connections/plan.md) |
| `app/features/projects/`, `project/` | [projecten](../projecten/plan.md) |
| `app/features/brain/` | [my-agent](../my-agent/plan.md), [my-agent-opslag](../my-agent-opslag/plan.md), [teamkennis](../teamkennis/plan.md) |
| `app/features/sessions/`, `chat/` | [sessies](../sessies/plan.md), [chat](../chat/plan.md), [documentpaneel](../documentpaneel/plan.md) |
| `app/features/home/`, `today/`, `tasks/` | [voor-jou](../voor-jou/plan.md), [agent-rondes](../agent-rondes/plan.md), [taken](../taken/plan.md) |
| `app/features/routines/`, `recordings/` | [routines](../routines/plan.md), [opnames](../opnames/plan.md) |

### 14.2 Van eis naar code en test

De volledige herleiding staat in §14.2 van het plan van het onderwerp. "Geen eigen test" betekent: bij het onderzoek voor dit
overzicht niet gevonden.

| Eis | Code | Bewaakt door | Uitgewerkt in |
|---|---|---|---|
| FR-001 | `apps/bonzaiwork/scripts/package.mjs`, `desktop-main/main.ts` | Smoketest | [desktop-en-verpakking](../desktop-en-verpakking/plan.md) |
| FR-002 | `apps/bonzaiwork/src/` | Geen eigen test; review | [frontend-contract-en-demo](../frontend-contract-en-demo/plan.md) |
| FR-003, FR-004 | `PATCHES.md`, `check-patches.mjs` | `check-patches.mjs` in de pipeline en vóór een push | [upstream-fork](../upstream-fork/plan.md) |
| FR-005 | `downstream-hooks.ts`, `server-hooks.ts › createCombinedHooks` | `downstream-hooks.test.ts`, `server-hooks.test.ts` | [upstream-fork](../upstream-fork/plan.md) |
| FR-006 | `desktop-main/main.ts` | Smoketest, voor het verkeer van de app | [desktop-en-verpakking](../desktop-en-verpakking/plan.md) |
| FR-007 | Geen import uit `ee` | Geen eigen test; review | [upstream-fork](../upstream-fork/plan.md) |
| FR-008 | `policy/src/index.ts`, `litellm/src/server-hooks.ts`, `server/downstream-hooks.ts` | `engine.e2e.ts`, `policy.test.ts`, `downstream-hooks.test.ts` | [litellm-en-keys](../litellm-en-keys/plan.md) |
| FR-009 | `litellm/src/server-hooks.ts`, `app/backend/models.ts` | `models.test.ts` | [modellen](../modellen/plan.md) |
| FR-010 tot en met FR-012 | `litellm/src/proxy.ts`, `keys.ts`, `safe-storage-key-store.ts` | `proxy.test.ts`, `engine.e2e.ts`, smoketest | [litellm-en-keys](../litellm-en-keys/plan.md) |
| FR-013 | `build-env.mjs`, `main.ts › readBakedSettings` | `build-env.test.mjs`, smoketest | [desktop-en-verpakking](../desktop-en-verpakking/plan.md) |
| FR-014 | `<state>`; `release-features.ts` | Smoketest: opslag online uit | [my-agent-opslag](../my-agent-opslag/plan.md) |
| FR-015 | `brains/src/personal.ts`, `today/src/notation.ts` | `personal.test.ts`, `scan.test.ts` | [my-agent](../my-agent/plan.md), [taken](../taken/plan.md) |
| FR-016 | `brains/src/sync.ts`, `git.ts` | `sync.test.ts` | [my-agent-opslag](../my-agent-opslag/plan.md) |
| FR-017 | `server-hooks/src/engine-history.ts` | Smoketest, `server-hooks.test.ts` | [engine-en-toegang](../engine-en-toegang/plan.md) |
| FR-018 tot en met FR-020 | `brains/src/project-folder.ts`, `app/features/projects/` | `project-folder.test.ts`, `project-folder-name.test.ts`, `live/index.test.ts` | [projecten](../projecten/plan.md) |
| FR-021 | `live/index.ts › waitForEngine`, `live/engine.ts` | `engine.test.ts`, `engine.e2e.ts` | [engine-en-toegang](../engine-en-toegang/plan.md) |
| FR-022 | Er is geen functie om een sessie te delen | Geen eigen test | [sessies](../sessies/plan.md) |
| FR-023 | `app/features/chat/document-panel.tsx`, `file-link.tsx` | `document-panel.test.tsx`, `file-link.test.ts` | [documentpaneel](../documentpaneel/plan.md) |
| FR-024 | `app/backend/errors.ts`, `components/ui/failure.tsx` | `failure.test.tsx`, `chat-view.test.tsx` | [ontwerpsysteem-en-teksten](../ontwerpsysteem-en-teksten/plan.md) |
| FR-025, FR-026 | `packages/bonzaiwork-harness/harness/agents/agent.md`, `brains/src/personal.ts` | `harness.test.ts`, `personal.test.ts` | [my-agent](../my-agent/plan.md) |
| FR-027 | `brains/src/mcp.ts`, `personal.ts`, `server-hooks.ts › decide`, `enginePolicies`; `app/features/brain/cards.tsx` | `personal.test.ts`, `server-hooks.test.ts`; geen test voor schrijven vanuit de root (BG-25) | [my-agent](../my-agent/plan.md) |
| FR-028 | `today/src/mcp.ts` (geen hulpmiddel om te versturen), `service.ts` | `hooks.test.ts`, `connectors.test.ts` | [agent-rondes](../agent-rondes/plan.md) |
| FR-029, FR-030 | `brains/src/trust.ts`, `server-hooks.ts`, `today/src/hooks.ts` | `brains.e2e.ts`, `answers.test.ts`, `hooks.test.ts` | [engine-en-toegang](../engine-en-toegang/plan.md) |
| FR-031 | `brains/src/sharing.ts`, `share.ts`; het inrichten van een lege repository in `sync.ts` (`SETUP_TITLE`) | `sharing.test.ts`, `share-routes.test.ts` | [teamkennis](../teamkennis/plan.md) |
| FR-032 | `today/src/store.ts`, `brains/src/dream.ts` | `hooks.test.ts`, `dream.test.ts` | [agent-rondes](../agent-rondes/plan.md), [dromen](../dromen/plan.md) |
| FR-033 | `routines/src/routines.ts` | `routines.test.ts`, `dream.test.ts` | [routines](../routines/plan.md) |
| FR-034 tot en met FR-036 | `app/backend/select.ts`, `live/index.ts`, `types.ts › Capabilities` | `live/index.test.ts`, `http.test.ts` | [frontend-contract-en-demo](../frontend-contract-en-demo/plan.md) |
| FR-037, FR-038 | `app/backend/demo/` | `demo/index.test.ts` en de andere tests daar | [frontend-contract-en-demo](../frontend-contract-en-demo/plan.md) |
| FR-039 | `live/index.ts` en `demo/index.ts`, vaste waarden | `recordings.test.tsx`, `demo/index.test.ts`, `members-tab.test.tsx` | [opnames](../opnames/plan.md), [projecten](../projecten/plan.md) |
| FR-058 | `app/components/ui/failure.tsx`, `app/app.tsx`; per scherm in `app/features/` | `failure.test.tsx`; geen test over alle schermen | [ontwerpsysteem-en-teksten](../ontwerpsysteem-en-teksten/plan.md) |
| FR-059 | `app/app.tsx › App`, `live/index.ts › waitForEngine` | `engine.test.ts`, `http.test.ts`; geen eigen test voor het scherm zelf | [app-shell](../app-shell/plan.md), [chat](../chat/plan.md) |
| FR-060 | `app/backend/select.ts › wantsLive` | Geen eigen test; de smoketest draait tegen de echte server | [frontend-contract-en-demo](../frontend-contract-en-demo/plan.md) |
| FR-040 tot en met FR-042 | `registry.ts`, `release-features.ts`, `main.ts` | `resolve.test.ts`, `server-hooks.test.ts`, smoketest | [releaseschakelaars](../releaseschakelaars/plan.md) |
| FR-043, FR-044 | `brains/src/server-hooks.ts`, `app/backend/knowledge-backend.ts` | `server-hooks.test.ts`, `knowledge.test.ts` | [releaseschakelaars](../releaseschakelaars/plan.md) |
| FR-045 | `brains/src/server-hooks.ts`, `today/src/hooks.ts` | `harness.test.ts`, `dream.test.ts`, `hooks.test.ts` | [releaseschakelaars](../releaseschakelaars/plan.md) |
| FR-046 | De vlaggen samen met de mogelijkheden (§9.3) | Smoketest, voor teamkennis en opslag online | [releaseschakelaars](../releaseschakelaars/plan.md) |
| FR-047, FR-048 | `app/copy.ts`, `app/copy/` | `copy.test.ts` | [ontwerpsysteem-en-teksten](../ontwerpsysteem-en-teksten/plan.md) |
| FR-049 | `app/components/ui/`, `docs/bonzaiwork/design-system/` | `primitives.test.tsx`; review | [ontwerpsysteem-en-teksten](../ontwerpsysteem-en-teksten/plan.md) |
| FR-050 | `electron-builder.bonzaiwork.mjs`, `lib/native-app-name.ts` | `native-app-name.test.ts`, smoketest | [desktop-en-verpakking](../desktop-en-verpakking/plan.md) |
| FR-051 | `package.mjs`, `build-env.mjs` | `build-env.test.mjs` | [desktop-en-verpakking](../desktop-en-verpakking/plan.md) |
| FR-052 | `main.ts` (`OPENWORK_DISABLE_UPDATER`) | Smoketest | [desktop-en-verpakking](../desktop-en-verpakking/plan.md) |
| FR-053 | `prepush.ts`, `git-hooks/pre-push` | Zie §13 daar | [ontwikkelproces](../ontwikkelproces/plan.md) |
| FR-054 | `AGENTS.md`, `kennisbank-hook.ts` | `kennisbank-hook.test.ts`, voor de herinnering | [spec-driven-development](../spec-driven-development/plan.md) |
| FR-055 | `app/features/feedback/issue-url.ts` | `issue-url.test.ts`, `feedback.test.ts` | [feedback](../feedback/plan.md) |
| FR-056 **[VOORSTEL]** | Geen code voor opnemen en uitschrijven | Geen | [opnames](../opnames/plan.md) |
| FR-057 **[VOORSTEL]** | Geen code | Geen | [mobiele-app](../mobiele-app/plan.md) |

## 15. Herbouwen: volgorde, afhankelijkheden en valkuilen

De afhankelijkheden in §15.1 komen uit §15 van het plan van elk onderwerp, bij project-chat-root uit §9.1. Drie onderwerpen hebben geen eigen lijst:
teamkennis, personal-connections en spec-driven-development. Hun plek volgt uit hun architectuur en uit wat de code importeert. De
plannen geven elk hun eigen volgorde; het samenvoegen tot één reeks in §15.2 is van dit document en is een **[VOORSTEL]**.

Beslis eerst wat in [spec.md](spec.md) §14.2 staat. Later beslissen kost daar werk dat al af was.

### 15.1 Wat eerst moet bestaan

"Deel van" betekent dat een vroeg stuk genoeg is. De lijst volgt die plannen. Hangt iets alleen van een ander onderwerp af voor een
later deel, dan staat dat erbij.

| Onderwerp | Heeft eerst nodig | Levert op |
|---|---|---|
| [upstream-fork](../upstream-fork/plan.md) | Een release van OpenWork met engine v2; een repository met `nightly` als standaardbranch en een spiegel `dev`. Voor de bundel: litellm-en-keys; voor de regels: engine-en-toegang; voor de levering: desktop-en-verpakking | Het aanhaakpunt, de bundel, `PATCHES.md` |
| [ontwikkelproces](../ontwikkelproces/plan.md) | upstream-fork, spec-driven-development | De reeks toetsen vóór een push |
| [spec-driven-development](../spec-driven-development/plan.md) | Samen met ontwikkelproces | De regel "eerst de specificatie" en de hook |
| [releaseschakelaars](../releaseschakelaars/plan.md) | upstream-fork, frontend-contract-en-demo; deel van desktop-en-verpakking; per vlag de functie zelf | Vier vlaggen, standaard uit |
| [engine-en-toegang](../engine-en-toegang/plan.md) | upstream-fork, releaseschakelaars (de vlaggen vastgelegd en uit); deel van litellm-en-keys; het programma van de engine uit desktop-en-verpakking | Afgeschermde sessies, een eigen database |
| [litellm-en-keys](../litellm-en-keys/plan.md) | upstream-fork, engine-en-toegang, frontend-contract-en-demo; deel van desktop-en-verpakking; voor de eerste start en keys per project: my-agent en projecten, via onboarding | Alle modellen, zonder key bij de engine |
| [modellen](../modellen/plan.md) | litellm-en-keys, engine-en-toegang, projecten, app-shell, ontwerpsysteem-en-teksten | De lijst en de keuze van een model |
| [desktop-en-verpakking](../desktop-en-verpakking/plan.md) | upstream-fork; deel van litellm-en-keys, frontend-contract-en-demo en engine-en-toegang | Een app om te starten, sleutelhanger, git, installer |
| [frontend-contract-en-demo](../frontend-contract-en-demo/plan.md) | De demo: niets. Live: engine-en-toegang, litellm-en-keys, desktop-en-verpakking, en de taal en vorm van sloten en fouten uit ontwerpsysteem-en-teksten | `Backend`, en een app in de browser |
| [ontwerpsysteem-en-teksten](../ontwerpsysteem-en-teksten/plan.md) | De export van het ontwerp; de vorm van een fout uit het contract | Onderdelen en woorden |
| [app-shell](../app-shell/plan.md) | frontend-contract-en-demo, ontwerpsysteem-en-teksten; desktop-en-verpakking (voor de demo niet); het minste van projecten, sessies en onboarding | Het venster, adressen, tabbladen |
| [onboarding](../onboarding/plan.md) | upstream-fork, litellm-en-keys, my-agent, my-agent-opslag, projecten, frontend-contract-en-demo, ontwerpsysteem-en-teksten, app-shell, desktop-en-verpakking | De weg van leeg naar een eerste sessie |
| [instellingen](../instellingen/plan.md) | frontend-contract-en-demo, ontwerpsysteem-en-teksten, app-shell, engine-en-toegang, litellm-en-keys, projecten | Het scherm waar andere onderwerpen hun groep in zetten |
| [my-agent](../my-agent/plan.md) | upstream-fork, engine-en-toegang, my-agent-opslag; voor de app frontend-contract-en-demo en app-shell | De map, de vaste bestanden, voorstellen |
| [my-agent-opslag](../my-agent-opslag/plan.md) | upstream-fork, engine-en-toegang, releaseschakelaars, desktop-en-verpakking (git), my-agent | Geschiedenis en terugzetten |
| [projecten](../projecten/plan.md) | upstream-fork, my-agent, my-agent-opslag, litellm-en-keys, modellen, frontend-contract-en-demo, ontwerpsysteem-en-teksten | Mappen om in te werken |
| [werkwijzen-en-skills](../werkwijzen-en-skills/plan.md) | upstream-fork, engine-en-toegang, my-agent, projecten, instellingen, chat | Skills, commando's, instructies |
| [sessies](../sessies/plan.md) | upstream-fork, engine-en-toegang, projecten, litellm-en-keys, modellen, frontend-contract-en-demo, app-shell | Lijsten en levensloop van sessies |
| [chat](../chat/plan.md) | engine-en-toegang, litellm-en-keys, modellen, frontend-contract-en-demo, projecten, app-shell, ontwerpsysteem-en-teksten | Een gesprek, met kaarten |
| [documentpaneel](../documentpaneel/plan.md) | ontwerpsysteem-en-teksten, frontend-contract-en-demo, desktop-en-verpakking, app-shell, projecten, releaseschakelaars | Een bestand naast de sessie |
| [connecties](../connecties/plan.md) | upstream-fork, engine-en-toegang, projecten, frontend-contract-en-demo, ontwerpsysteem-en-teksten, instellingen; voor de chips chat; voor de voorgestelde diensten desktop-en-verpakking | Diensten in een project |
| [routines](../routines/plan.md) | upstream-fork, litellm-en-keys, modellen, projecten, sessies, chat; voor de keuze van teamkennis per routine teamkennis | De klok, ook voor rondes en dromen |
| [taken](../taken/plan.md) | upstream-fork, engine-en-toegang, my-agent, my-agent-opslag, projecten, frontend-contract-en-demo, app-shell; voor het team releaseschakelaars en teamkennis | Taken lezen en schrijven |
| [voor-jou](../voor-jou/plan.md) | Zonder agent: engine-en-toegang, litellm-en-keys, projecten, sessies, chat, app-shell, ontwerpsysteem-en-teksten. Met agent ook my-agent, my-agent-opslag, taken | De startpagina |
| [agent-rondes](../agent-rondes/plan.md) | upstream-fork, engine-en-toegang, litellm-en-keys, my-agent, routines, taken, voor-jou | Werk van de agent op vaste tijden |
| [dromen](../dromen/plan.md) | upstream-fork, engine-en-toegang, litellm-en-keys, modellen, my-agent, routines, instellingen, voor-jou | Voorstellen uit eerdere sessies |
| [feedback](../feedback/plan.md) | upstream-fork, desktop-en-verpakking, frontend-contract-en-demo, ontwerpsysteem-en-teksten, app-shell | Een rapport voor GitHub |
| [opnames](../opnames/plan.md) | frontend-contract-en-demo, app-shell, ontwerpsysteem-en-teksten, projecten; voor een sessie ook sessies, chat, modellen, litellm-en-keys | Nu alleen een slot |
| [teamkennis](../teamkennis/plan.md) **[VLAG UIT]** | releaseschakelaars, my-agent-opslag, projecten, taken, voor-jou | Delen met een team |
| [personal-connections](../personal-connections/plan.md) **[VLAG UIT]** | releaseschakelaars, connecties, my-agent, desktop-en-verpakking | Connecties in elk project |
| [project-chat-root](../project-chat-root/plan.md) **[VLAG UIT]** | upstream-fork, engine-en-toegang, my-agent, projecten, litellm-en-keys | Projectsessies in de root |
| [mobiele-app](../mobiele-app/plan.md) **[VOORSTEL]** | Bijna alles | Een iPhone-app |

**Kringen, en waar je ze doorknipt.** Sommige onderwerpen hebben elkaar nodig. Dit is de knip:

| Kring | De knip |
|---|---|
| upstream-fork met litellm-en-keys, engine-en-toegang en desktop-en-verpakking | Eerst het aanhaakpunt, met een kleine proefmodule; de bundel, de regels en de levering volgen als die drie er zijn |
| taken en routines met teamkennis | Eerst zonder team; het deel voor het team komt met teamkennis, achter de vlag |
| litellm-en-keys en engine-en-toegang | Bouw de route naar LiteLLM tegen een nagemaakte LiteLLM. De proeven met de engine hebben nog geen provider nodig |
| desktop-en-verpakking en litellm-en-keys | Keys eerst in het geheugen; de sleutelhanger komt met de desktop-app |
| litellm-en-keys en onboarding, met my-agent en projecten | De route en de keys hebben die niet nodig. Alleen de schermen van de eerste start en een key per project komen later |
| desktop-en-verpakking en engine-en-toegang | Wijs de engine aan met `OPENWORK_OPENCODE2_BIN` tot de verpakking hem meeneemt |
| frontend-contract-en-demo en ontwerpsysteem-en-teksten | Eerst de typen en de fout, dan de onderdelen |
| app-shell, projecten, sessies en onboarding | Bouw het venster tegen de demo |
| my-agent en my-agent-opslag | Samen bouwen. Begin my-agent met een lege plaatsvervanger voor de opslag (K21) |
| modellen en projecten | Eerst de lijst in de server en de keuze tegen de demo; het standaardmodel per project samen met projecten |
| sessies en chat | Samen bouwen |
| chat en werkwijzen-en-skills | Eerst chat zonder commando's |
| voor-jou en agent-rondes | Eerst voor-jou zonder agent; daarna de twee samen |
| releaseschakelaars en elke functie | Eerst de vlaggen vastleggen en uit laten; de functie komt later |

### 15.2 De volgorde **[VOORSTEL]**

Elke stap geeft iets wat werkt en een test die dat laat zien. Stap 1 kan naast stap 2 tot en met 5 lopen.

| Stap | Bouwen | Dan werkt | Toets |
|---|---|---|---|
| 0 | De fork en `PATCHES.md`, ontwikkelproces, spec-driven-development | Een repository die zichzelf bewaakt | `check-patches.mjs` slaagt; geeft een nagespeelde beoordelaar een bevinding, dan gaat de push niet door |
| 1 | Contract en fouten, demo, ontwerpsysteem, app-shell | De app in de browser met voorbeelden | Tests van de app; geen verzoek naar buiten |
| 2 | Het aanhaakpunt en de lijst van toegestane providers; proeven met de engine | De server laadt een eigen module | Zonder module het gedrag van OpenWork, op de twee punten van §7.1 na; een andere provider wordt geweigerd |
| 3 | Gedeelde regels, keys in het geheugen, de lokale route, de eigen database; de vier vlaggen vastgelegd en uit | Een beurt via LiteLLM, zonder app | `engine.e2e.ts`, met de scan op keys |
| 4 | Het begin van de app, sleutelhanger, verpakken, git mee, updater uit | Een app om te installeren | Het begin van de smoketest |
| 5 | Toegang tot mappen, thuis van een sessie, basisregels, veilig lezen en schrijven | De AI kan niet buiten haar grenzen, op de vangrail na | `git status` geweigerd; de sessie van een ander project geeft 404 |
| 6 | De live-uitvoering, het invoeren van de key, modellen. Vanaf hier kan feedback erbij | De echte app met een echte lijst van modellen | `live/index.test.ts`; een server zonder functies geeft sloten |
| 7 | my-agent met my-agent-opslag (alleen lokaal), projecten, onboarding | Van leeg naar een project | De eerste start in de smoketest; terugzetten van een notitie |
| 8 | sessies en chat, dan documentpaneel | Het product is te gebruiken | De hele smoketest; US-1 en US-2 |
| 9 | instellingen vullen, werkwijzen-en-skills, connecties | De gebruiker stuurt de AI bij | Een skill en een connectie in één project |
| 10 | voor-jou zonder agent, routines, taken, dan voor-jou met agent en agent-rondes, dan dromen | Alles van de eerste release | US-5, US-6 en US-7; alles uit tot de gebruiker het aanzet |
| 11 | De eerste release: opnames alleen als slot, de vlaggen nagelopen | Een installer | Smoketest, met teamkennis en opslag online uit |
| 12 | Eén voor één, achter hun vlag: teamkennis, eigen opslag online, personal-connections, project-chat-root | Uitbreidingen die uit kunnen | Per vlag: uit, aan, uit met bewaarde gegevens, weer aan |
| 13 | opnames en mobiele-app, na hun open vragen | Wat nu een voorstel is | Nog te schrijven |

De dagelijkse sync met OpenWork kan vanaf stap 0, maar pas na OV-01 van upstream-fork: anders komt dezelfde fout terug (BG-04). De
eigen volgorde binnen een stap staat in §15.2 van het plan van het onderwerp.

### 15.3 Valkuilen die in meer dan één onderwerp terugkomen

**Starten en wachten**

- De server luistert vóór zijn onderdelen klaar zijn. Laat elke route wachten, ook die van
  routines en today, die dat nu niet doen (§6.1), en laat de app langer wachten dan de server. Een 404 is
  iets anders dan "nog bezig" (BG-13).
- De naam en de gegevensmap van Electron liggen pas vast bij `ready`. Alles wat een pad of de sleutelhanger gebruikt, wacht daarop.
  Aanmelden gebeurt juist eerder, vóór OpenWork geladen wordt, anders is er nog geen keyopslag als de server start (§6.1).
- Zet `OPENCODE_DB` niet voor het hele proces. Geef de eigen database alleen aan engine v2. Kijk eerst of de v2-database van de server
  al sessies heeft; blijf die dan gebruiken, anders verdwijnen bestaande sessies uit beeld (FR-017; FR-013 tot en met FR-015 van
  [engine-en-toegang](../engine-en-toegang/spec.md)).
- **Claude Code staat bewust uit.** De engine heeft een eigen provider `claude-agent` die `claude` uit het PATH start zodra een map laadt,
  buiten LiteLLM om (E4). `OPENCODE_CLAUDE_PATH` wijst daarom naar een pad dat niet bestaat (`policy/src/index.ts ›
  NO_CLAUDE_CODE_PATH`). Laat hem niet leeg: dan zoekt de engine alsnog in het PATH. De regel voor providers houdt hem ook buiten de
  lijst (besluit [`claude-agent-niet-weigeren`](../../kennisbank/knowledge/besluiten/platform/claude-agent-niet-weigeren.md)).
- Een onderdeel dat zijn klok laadt, moet dat melden. De klok van routines is pas te gebruiken na het laden; rondes en dromen hangen
  daaraan.
- Hulpmiddelen van een MCP-server bestaan per map pas na het eerste verzoek in die map.

**Lezen en schrijven**

- "Niet te lezen" en "te groot" zijn niet "leeg". Wie dat verwart, schrijft een lege lijst over goede gegevens heen (BG-17, BG-18).
- Schrijf eerst het resultaat en haal pas daarna het voorstel of de taak weg. Bij voorstellen doet de code het nu andersom (§6.4).
- Zoek geheimen in alles wat wordt vastgelegd, ook in een hernoemde of verplaatste notitie. Git laat die weg als je alleen toegevoegde en
  gewijzigde bestanden opvraagt (`--diff-filter=AM` zonder `--no-renames`; BG-26).
- Overschrijf of wis niets zolang het eigen werk niet is vastgelegd, en vraag het eerst. Nu gebeurt dat bij terugzetten, "Retry", skills en
  connecties niet (BG-33, BG-35, BG-36, BG-38).
- Een lege variabele is geen waarde. Nu gaan pakketten daar verschillend mee om bij `BONZAIWORK_STATE_DIR`: brains en connections
  vallen terug op de standaard, routines en today niet. Gebruik één functie.
- Maak mapnamen op één plek (`project-folder-name.ts`). Het kenmerk van een project volgt het pad, dus een verplaatste map is een
  ander project.
- Een `$` in tekst die je met een vervangfunctie invoegt, krijgt een eigen betekenis.

**Rechten en vlaggen**

- Leid key en project nooit af uit de map van een sessie. Gebruik het vastgelegde thuis; met projectsessies in de root klopt de map
  niet.
- In de engine wint de laatste regel die past. Zet een regel die lezen toestaat na de regels die sluiten.
- Een scherm verbergen is geen uitzetten. Eerst weigert de server, dan filtert de backend, dan verdwijnt het scherm.
- Het pakket brains zet, los gebruikt, teamkennis en opslag online aan. Alleen de bundel geeft de echte stand door. Kies bij een
  herbouw standaard uit.
- Zet een vast pad vóór een pad met `:workspaceId`.
- Controleer bij een hulpmiddel welke sessie het aanroept, niet alleen of er ergens een droom loopt (BG-29).
- Geef een programma van buiten een vaste versie en alleen de omgevingsvariabelen die het nodig heeft (BG-31).

**App**

- Laat demo en server dezelfde regels en zinnen uit één pakket halen. De demo mag niet meer kunnen dan wat bedoeld is.
- Raad de oorzaak van een fout niet uit de woorden. Geef een code door.
- De engine herhaalt gemiste gebeurtenissen niet. Lees na opnieuw verbinden de geschiedenis.
- Een gewone link doet niets in de desktop-app; open hem via de brug.
- Ververs lijsten ook als een handeling half mislukt.
- Een model zonder effort heeft toch een lege lijst nodig (`variants: {}`).

**Windows**

Deze regels gelden voor elk onderdeel, omdat er zonder Windows-machine ontwikkeld is
([`windows-regels.md`](../../kennisbank/knowledge/eisen/windows-regels.md)):

- Geef `platform` mee aan een functie die op Windows anders werkt, en test haar op Linux met invoer van Windows. Lees `process.platform`
  alleen aan de rand.
- Bouw paden met `node:path` en vergelijk mappen met `samePath`. Een pad dat naar git gaat, mag `/` gebruiken.
- Gebruik geen hulpprogramma's van POSIX (`sh`, `du`, `chmod`, `find`).
- Start een programma met zijn volledige pad of een vaste zoeklijst, nooit met `shell: true`, en met `windowsHide: true`.
- Lees Markdown met `/\r?\n/` en schrijf met `\n`.
- Reken niet op rechten als `0o600`: op Windows doen ze niets.
- Vang `EPERM` en `EBUSY` op bij hernoemen.
- Zet elk nieuw verschil in [`windows.md`](../../windows.md) §2.

**Meten**

- Wat op Linux werkt, is op macOS en Windows niet bewezen (BG-06).

### 15.4 Tests die als aanvaller denken

| Probeer | Verwacht | Stap |
|---|---|---|
| Een andere provider in de configuratie van een project | Geweigerd, in de server en in de engine | 2, 3 |
| De key zoeken in bestanden, logs en fouten | Niets gevonden | 3 |
| De AI `git status` laten uitvoeren | Geweigerd | 5 |
| Een sessie openen via een ander project | 404 | 5 |
| De AI een eigen voorstel laten goedkeuren | Geen hulpmiddel daarvoor. Met de shell kan het wel: dat is de bekende grens BG-01 | 7 |
| De AI een mail laten versturen, of een taak van het team laten afvinken | Geen hulpmiddel daarvoor | 10, 12 |
| Verkeer naar `*.openworklabs.com` tijdens een hele run | Nul verzoeken | 4, 11 |
| Teamkennis aan, gegevens maken, uit, sessie beginnen | De AI ziet niets van het team | 12 |
| Een notitie hernoemen en er een sleutel in zetten | Niet vastgelegd, met een melding. De huidige code legt hem wel vast (BG-26) | 7 |
| Een push waarin de beoordelaar een buitenstaander herkent, of waarop geen geldig oordeel komt (nagespeelde `claude`) | Gestopt. Er is geen lijst met namen: een model oordeelt met de regels, en die tellen verzonnen testgegevens niet mee (FR-059 en BG-05 van [ontwikkelproces](../ontwikkelproces/spec.md)) | 0 |

### 15.5 Wat je niet overneemt

- De route `litellm/ws/…`, `serverMetaStore` en de mogelijkheden die niemand leest (§12).
- Engine v1 die nog meestart, na het besluit in OV-06.
- De Nederlandse resten in de Engelse app (BG-20).
- De gedeelde gegevensmap en sleutelhanger met OpenWork, na het besluit in OV-01.
- De regel dat één kapot onderdeel elke sessie dichthoudt, als OV-11 zo beslist wordt.

## 16. Open werk

Dit onderwerp heeft geen eigen bouwwerk. Wat het hele product raakt, staat in [spec.md](spec.md): §12 voor de grenzen, §13.3 voor wat
tussen wal en schip valt, §14.1 voor OV-01 tot en met OV-21, en §14.3 met een regel per onderwerp.

Vóór een livegang moet in elk geval BG-26 gerepareerd zijn; dat zegt [my-agent-opslag](../my-agent-opslag/spec.md) (BG-30 daar).

Voor dit overzicht zelf blijft over:

- De volgorde in §15.2 is nog niet door de eigenaar van BonzaiWork bekeken. **[OPEN]**
- Er is geen automatische controle dat de registers in dit plan kloppen met de code. Wie een route, vlag, klok of bestand toevoegt,
  werkt de regel hier bij.
