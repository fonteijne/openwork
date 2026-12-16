# BonzaiWork: frontend-contract

> **Voor wie.** Designers die de BonzaiWork-schermen ontwerpen, en de developers die ze bouwen.
> **Wat.** Per scherm en per functie: wat de backend (de lokale OpenWork-server en de engine) nu al kan, hoe de UI
> het aanroept en wat we zelf nog moeten bouwen.
> **Stand.** Upstream `dev` op `2aa4481` (`v0.18.63` + t/m #6620), OpenCode v2 (v1 draait mee, onze UI gebruikt hem niet). Gecontroleerd tegen de code op 28-10-2026.
> Achtergrond: [`referentie.md`](./referentie.md) (opdracht) en [`README.md`](./README.md) (wat de spike opleverde).

## Statuslegenda

| Label | Betekenis voor de designer |
|---|---|
| ✅ **Kan nu** | De backend levert dit al. Ontwerpen en bouwen kan direct. |
| 🟡 **Kan nu, met kanttekening** | Werkt, maar met een beperking die je in het ontwerp moet meenemen (staat erbij). |
| 🔨 **Bouwen** | Bestaat niet in OpenWork. Wij bouwen het in BonzaiWork (eigen routes of eigen opslag). Ontwerp het gerust; de datavelden staan in [§7](#7-nieuwe-bonzaiwork-api). |
| ⛔ **Buiten scope** | Niet ontwerpen voor deze ronde. |

---

## 1. In één oogopslag

| Gebied | Status | Kort |
|---|---|---|
| Projecten aanmaken, hernoemen, verwijderen, lijst | ✅ | Een project is een OpenWork-**workspace** (een map). |
| Projectbeschrijving, kleur/icoon, pinnen, archiveren | 🔨 | Eigen metadata-opslag naast de workspace. |
| Key per project (LiteLLM virtual key) | ✅ | Bestaat al in de spike (`keyMode=workspace`). Koppelen, vervangen, ontkoppelen. |
| Standaardmodel per project | ✅ | `default-model` per workspace. |
| Kosten/verbruik per project | 🔨 | Tokens per bericht zijn er; echte kosten halen we uit LiteLLM per key. |
| Projectinstructies | 🟡 | Kan via een `AGENTS.md` in de projectmap; een eigen veld is 🔨. |
| Skills, commando's, connecties (MCP) per project | ✅ | Per workspace te lezen en te beheren. |
| Bestanden in het project | ✅ | Lijst, lezen, schrijven, uploaden. |
| Chats per project: lijst, starten, hernoemen, verwijderen | ✅ | |
| Chats groeperen binnen een project | ✅ | "Session groups" bestaan al. |
| Chats archiveren, pinnen, zoeken in inhoud | 🔨 | Archiveren kan niet in de v2-engine; zoeken op titel kan client-side. |
| Chat: streamen, stoppen, vervolgvragen, toestemmingen, bijlagen, forken, terugdraaien | ✅ | |
| Chat: takenlijst (todo's) van de agent | ⛔ | Niet beschikbaar in de v2-engine. Niet ontwerpen. |
| Sidecar met chat-informatie | 🟡 | Meeste velden zijn er (model, tokens, tijden, bestanden, status); totalen rekenen we zelf uit. |
| Routines (geplande taken) | 🔨 | OpenWork plant via Den (`/ee`), dat mogen we niet gebruiken. Eigen planner in de app. |
| Feedback sturen (fout of idee → GitHub-formulier) | ✅ | Gebouwd voor #9; zie [`feedback.md`](./feedback.md) en [§7.5](#75-feedback). |
| Instellingenpagina (app + project) | ✅ / 🔨 | Wat er per instelling kan, staat in [§5.5](#55-projectinstellingen) en [§5.7](#57-app-instellingen). |
| Voice recording / meetings | ⛔ | Bewust buiten scope (werkstroom D komt later). |
| Providers kiezen, inloggen bij OpenWork Cloud, marketplace | ⛔ | Nooit (LiteLLM is de enige provider, E4; geen Den, E7). |

---

## 2. Begrippen

| BonzaiWork (UI) | OpenWork (backend) | Toelichting |
|---|---|---|
| **Project** | Workspace (`workspaceType: "local"`) | Eén map op schijf. Alle chats, skills, connecties en bestanden van het project horen bij die map. |
| **Chat** | Session (engine) | Een gesprek met de agent. Hoort via zijn "home" bij precies één workspace. |
| **Groep** (binnen een project) | Session group | Optionele indeling van chats in een project, bijv. "Offertes", "Research". |
| **Key** | LiteLLM virtual key | Per project (of per gebruiker, zie O1). Staat in de OS-keychain, nooit zichtbaar in de UI; alleen een hint ("…a1b2"). |
| **Model** | Model van provider `litellm` | De lijst komt uit LiteLLM met de key van het project. |
| **Routine** | (Automation, maar dan lokaal) | Een prompt die op een schema in een project draait en een nieuwe chat oplevert. |
| **Skill** | Skill (`.opencode/skills/<naam>/SKILL.md`) | Herbruikbare instructie die de agent kan oppakken. |
| **Connectie** | MCP-server | Externe tool of databron voor de agent. |
| **Commando** | Command | Snelkoppeling in de composer (`/naam`). |

### Waarom project = workspace

Een workspace heeft in OpenWork al alles wat een project nodig heeft: een eigen map, eigen chats, eigen skills
en connecties, een standaardmodel en (in BonzaiWork) een eigen key. Wat ontbreekt is **projectmetadata**
(beschrijving, kleur, gepinde en gearchiveerde chats, routines) en **overzichtsdata** (aantallen, verbruik).
Die bouwen we als een dunne BonzaiWork-laag eromheen, zonder upstream-bestanden aan te passen.

"Project first" betekent in de UI: de gebruiker maakt eerst een project aan, en elke chat start **binnen** een
project. Er bestaan geen losse chats. De server maakt de map zelf aan als die nog niet bestaat, dus een project
kan ook zonder mapkiezer worden aangemaakt (bijv. standaard onder `~/BonzaiWork/<projectnaam>`, zie P2).

---

## 3. Hoe de UI de backend aanspreekt

```
BonzaiWork UI (React, in Electron)
  │  Bearer <client-token>             │  X-OpenWork-Host-Token <host-token>
  ▼                                    ▼
Lokale OpenWork-server (http://127.0.0.1:<poort>)
  ├─ /workspaces, /workspace/:id/...      projecten, skills, MCP, bestanden, groepen, model
  ├─ /workspace/:id/opencode2/api/...     de engine (OpenCode v2): chats, berichten, live events
  └─ /bonzaiwork/...                      onze eigen routes: keys, modellen, status (+ alles uit §7)
        └─ LiteLLM (enige provider, key wordt per project toegevoegd door de server)
```

| Laag | Basis-URL | Client in code |
|---|---|---|
| OpenWork-server | `<baseUrl>` | `createOpenworkServerClient` (`apps/app/src/app/lib/openwork-server.ts`) |
| Engine per project | `<baseUrl>/workspace/<workspaceId>/opencode2` | `createClientV2` (`apps/app/src/app/lib/opencode-v2-adapter.ts`). Gebruik **altijd** `/opencode2`: `/opencode` is de v1-engine, die LiteLLM-only niet afdwingt. |
| BonzaiWork | `<baseUrl>/bonzaiwork` | `bonzaiworkApi` (`apps/bonzaiwork/src/lib/bonzaiwork-api.ts`) |

**Twee soorten rechten.** Gewone acties gebruiken het client-token. Beheeracties (project aanmaken, hernoemen,
verwijderen; keys koppelen) vragen het **host-token**. In de desktop-app heeft de UI beide; voor het ontwerp
betekent dit alleen dat die acties bij een alleen-lezen-installatie uitgegrijsd kunnen zijn (`read_only`).
Bij breinen en routines vraagt elke route die iets verandert het host-token, en geeft een
alleen-lezen-installatie daar `403 read_only`. Alleen de lees-routes en de schemavoorbeelden mogen met
het client-token; `GET jobs/:jobId` vraagt ook het host-token (zie de tabel). Ook
`/pull` verandert de map: op een alleen-lezen-installatie wordt een brein dus niet bijgewerkt.

**Foutmeldingen.** Een fout is `{ code, message }`; `message` is Engelse uitleg voor de log, de app toont
een eigen zin per `code` (`apps/bonzaiwork/src/backend/live/http.ts`). BonzaiWork-routes sturen soms ook
`userMessage`: een zin die al voor de gebruiker geschreven is (een brein dat niet opgehaald kan worden, een
ontbrekende invoer van een werkwijze); die gaat dan voor. De fouten van het projectmodel (`invalid_name`,
`name_too_long`, `project_exists`, `personal_missing`, `already_shared`) zijn alleen een code: de zin staat in
`copy.ts`. Bij een mislukte job (`jobs/:jobId`) toont de app `error`, de zin van de server voor dit geval (een
mislukt ophalen: geen teambrein, geen verbinding, een server die niet antwoordt, een probleem van git of ssh);
alleen een afgezegde job (`problem: "cancelled"`, `error: null`) zegt de app zelf. Zinnen over de gedeelde laag die
de server in een status of een job geeft en die de demo ook geeft, staan in `@bonzaiwork/policy`
(`SHARED_LAYER_MESSAGES`).

**Live bijwerken.** De engine levert een live eventstream (`GET /workspace/:id/opencode2/api/event`, SSE) voor streaming
tekst, toolactiviteit, toestemmingsvragen en status. De huidige spike pollt nog; de nieuwe UI gebruikt de stream.
Projectwijzigingen (groepen) hebben een eigen eventlijst (`/workspace/:id/session-groups/events`).

---

## 4. Navigatie (sitemap)

```
Onboarding (eerste start: key koppelen)
└─ App-shell
   ├─ Projectoverzicht                         §5.2
   │   └─ Nieuw project (dialoog)              §5.3
   ├─ Project
   │   ├─ Projectdetail: chatlijst + chat + sidecar   §5.4
   │   ├─ Routines van dit project             §5.6
   │   └─ Projectinstellingen                  §5.5
   ├─ Routines (alle projecten)                §5.6
   └─ App-instellingen                         §5.7
```

---

## 5. Schermen

Per scherm: doel, de data die je kunt tonen, en de acties met status en backend-aanroep.

### 5.1 Onboarding

Doel: eerste start. De LiteLLM-URL zit in de build (O3), dus de gebruiker plakt alleen een key.

| Functie | Status | Backend |
|---|---|---|
| Key plakken en controleren (fout bij ongeldige key) | ✅ | `PUT /bonzaiwork/keys/user` (host). Foutcodes: `key_rejected`, `litellm_unreachable`, `invalid_key`. |
| Melding "keys worden alleen in het geheugen bewaard" (Linux zonder keychain) | ✅ | `GET /bonzaiwork/status` → `keyStorePersistent: false` |
| Bij `keyMode=workspace`: geen app-key; de key hoort bij het eerste project | ✅ | Onboarding gaat dan direct naar "Nieuw project" (§5.3). |

### 5.2 Projectoverzicht

Doel: alle projecten in één oogopslag, en het startpunt voor "nieuw project".

**Velden per projectkaart/-rij**

| Veld | Status | Bron |
|---|---|---|
| Naam | ✅ | `GET /workspaces` → `displayName \|\| name` |
| Map (pad) | ✅ | `path` |
| Key gekoppeld ja/nee + hint | ✅ | `GET /bonzaiwork/status` → `workspaces[{ id, hasKey, keyHint }]` |
| Standaardmodel | ✅ | `GET /workspace/:id/default-model` |
| Aantal chats, laatste activiteit | 🟡 | Per project de chatlijst ophalen (`GET /workspace/:id/opencode2/api/session`). Bij veel projecten traag: aggregatie in §7.2 (🔨). |
| "Er draait nu iets" (agent bezig) | ✅ | `GET /workspace/:id/opencode2/api/session/active` |
| Beschrijving, kleur/icoon | 🔨 | §7.1 projectmetadata |
| Pinnen / archiveren van een project | 🔨 | §7.1 |
| Verbruik deze maand (kosten) | 🔨 | §7.3, uit LiteLLM per key |
| Volgende routine | 🔨 | §7.4 |

**Acties**

| Actie | Status | Backend |
|---|---|---|
| Project openen | ✅ | – (navigatie) |
| Nieuw project | ✅ | §5.3 |
| Hernoemen | ✅ | `PATCH /workspaces/:id/display-name` (host) |
| Verwijderen | 🟡 | `DELETE /workspaces/:id` (host). **Haalt het project alleen uit BonzaiWork; de map en bestanden blijven staan.** Zeg dat in de bevestiging. |
| Sorteren/filteren op naam | ✅ | client-side |
| Sorteren op laatste activiteit | 🟡 | zie "aantal chats" hierboven |

### 5.3 Nieuw project (dialoog)

| Veld/actie | Status | Backend |
|---|---|---|
| Naam | ✅ | `POST /workspaces/local` (host) `{ folderPath, name, preset: "starter" }` |
| Map kiezen (bestaande map) | ✅ | desktop-mapkiezer (`pickDirectory`) |
| Geen map kiezen: automatisch onder een standaardmap | ✅ | De server maakt de map aan. Standaardlocatie is een productkeuze (P2). |
| Key koppelen (bij `keyMode=workspace`) | ✅ | `PUT /bonzaiwork/keys/workspace/:id` (host) |
| Standaardmodel kiezen | ✅ | `PUT /workspace/:id/default-model` |
| Beschrijving, kleur/icoon | 🔨 | §7.1 |
| Projectinstructies | 🟡 | `AGENTS.md` in de map schrijven via `POST /workspace/:id/files/content`. Zie §5.5. |
| Sjablonen ("start met een project voor X") | 🔨 | Kan later: een sjabloon is een set skills + instructies + routines die we na het aanmaken wegschrijven. |

### 5.4 Projectdetail (chatlijst + chat + sidecar)

Indeling: links de chats van dit project, midden de geopende chat, rechts een **sidecar** met informatie over de
chat (en, zonder geopende chat, over het project).

#### a. Chatlijst (links)

| Functie | Status | Backend |
|---|---|---|
| Alle chats van het project, nieuwste eerst, met paginering | ✅ | `GET /workspace/:id/opencode2/api/session?limit=&cursor=` → `nextCursor` |
| Per chat: titel, aangemaakt, laatst bijgewerkt, model | ✅ | velden `title`, `time.created`, `time.updated`, `model` |
| Titel wordt automatisch gezet | ✅ | De engine geeft een titel; tot dan is er een tijdelijke titel. |
| Indicator "bezig" | ✅ | `api/session/active` of de eventstream |
| Indicator "wacht op jou" (toestemming of vraag open) | ✅ | permission- en question-lijsten van de engine (zie b) |
| Subtaken van de agent (subagents) verbergen of inklappen | ✅ | chats met `parentID` zijn subtaken van een andere chat |
| Nieuwe chat | ✅ | `POST api/session` met `{ directory, model }` |
| Hernoemen | ✅ | `PATCH api/session/:sessionId` `{ title }` |
| Verwijderen | ✅ | `DELETE api/session/:sessionId` (definitief) |
| Groeperen in groepen (maken, hernoemen, volgorde, chat verplaatsen, verwijderen) | ✅ | `/workspace/:id/session-groups` (GET/POST/PUT, PATCH `reorder`, `assignments/:sessionId`, `:groupId`, DELETE) |
| Zoeken op titel | ✅ | client-side |
| Zoeken in de inhoud van chats | 🔨 | Geen zoek-endpoint. §7.2. |
| Archiveren | 🔨 | **De v2-engine kan niet archiveren** (`V2_SESSION_ARCHIVE_UNAVAILABLE`). Wij houden een eigen archieflijst bij (§7.1). |
| Pinnen | 🔨 | §7.1 |
| Chats uit Claude Code importeren | ✅ | `/workspace/:id/claude-import/code` (lijst + import). Optioneel, laag in prioriteit. |

#### b. Chat (midden)

| Functie | Status | Backend |
|---|---|---|
| Bericht sturen | ✅ | `POST api/session/:id/...` via `session.promptAsync` |
| Antwoord live laten verschijnen (streaming) | ✅ | eventstream `api/event` |
| Stoppen | ✅ | `session.abort` |
| Model kiezen per chat | ✅ | model per bericht of `session.setModel`; lijst uit `GET /bonzaiwork/status` → `models` |
| Toolactiviteit tonen ("Las 3 bestanden", "Zocht op het web") | ✅ | message parts van het type tool (DESIGN.md C4, T1) |
| Toestemming vragen voor een actie (toestaan / altijd / weigeren) | ✅ | engine `permission.list` / `permission.reply` (DESIGN.md T4) |
| Vraag van de agent beantwoorden (keuzes) | ✅ | engine `question.list` / `question.reply` |
| Bijlagen meesturen (bestanden) | ✅ | file parts in de prompt; uploaden naar de projectmap via `POST /workspace/:id/inbox` |
| Skill of commando kiezen in de composer (`/`) | ✅ | engine `api/command`, `api/skill`; skill-bijlagen bij een bericht |
| Agent kiezen (bijv. "plan" of "build") | ✅ | engine `api/agent` |
| Doorgaan vanaf een eerder bericht (forken) | ✅ | `POST api/session/:id/fork` `{ before }` |
| Terugdraaien tot een bericht (incl. bestanden) en weer herstellen | ✅ | `revert/stage` en `DELETE revert` |
| Fouten van LiteLLM leesbaar tonen | ✅ | foutcodes; nooit ruwe providertekst (DESIGN.md C6, T2) |
| Takenlijst van de agent (todo's) | ⛔ | v2 geeft altijd een lege lijst. Niet ontwerpen. |
| Samenvatten/compacteren op verzoek, shell-commando vanuit de chat | ⛔ | Niet in v2. |
| Run-modus (hoeveel toestemming de agent krijgt) | ✅ | `GET/PUT /workspace/:id/permissions/mode` (per project, zie §5.5) |
| Chat delen met iemand anders | ⛔ | Hangt aan OpenWork Cloud. |
| Inspreken (dictaat) | ⛔ | Valt onder voice, buiten scope. |

#### c. Sidecar (rechts)

| Veld | Status | Bron |
|---|---|---|
| Model van de chat | ✅ | `session.model` / per bericht `resolvedModel` |
| Aangemaakt, laatst actief | ✅ | `time.created`, `time.updated` |
| Status (bezig, wacht op jou, klaar, mislukt) | ✅ | eventstream, `session/active`, laatste bericht met `error` |
| Tokens (input, output, reasoning, cache) per bericht en opgeteld | 🟡 | per assistant-bericht `tokens`; **optellen doet de UI** (of §7.2) |
| Kosten van de chat | 🔨 | `cost` per bericht is voor onze LiteLLM-provider onbetrouwbaar (vaak 0). Echte kosten uit LiteLLM (§7.3). |
| Bestanden die de agent in deze chat las of wijzigde | 🟡 | af te leiden uit de tool-parts (bestandspaden). Een kant-en-klare "gewijzigde bestanden"-lijst per chat is er niet in v2; afleiden of 🔨. |
| Bestand openen / preview | ✅ | `GET /workspace/:id/files/content`, `.../files/raw`, `.../files/stat` |
| Gemaakte artefacten (outbox) | 🟡 | `GET /workspace/:id/artifacts`, alleen als de outbox aanstaat; niet per chat gefilterd. |
| Gebruikte skills en connecties in deze chat | 🟡 | af te leiden uit de tool-parts |
| Groep van de chat (wijzigen) | ✅ | session-groups `assignments` |
| Subtaken (subagents) van deze chat | ✅ | chats met `parentID` = deze chat |
| Routine die deze chat startte | 🔨 | §7.4 (run → chat-koppeling) |
| Notities of labels bij een chat | 🔨 | §7.1 |
| Zonder geopende chat: projectinfo (key, model, verbruik, volgende routine) | ✅ / 🔨 | zie §5.2 |

### 5.5 Projectinstellingen

Voorstel: één pagina met secties of tabs. Volg DESIGN.md S2 (compacte rijen: label links, huidige stand rechts).

| Sectie / instelling | Status | Backend |
|---|---|---|
| **Algemeen:** naam | ✅ | `PATCH /workspaces/:id/display-name` (host) |
| Algemeen: map tonen / openen in Finder | ✅ | `path`; openen via desktop-IPC |
| Algemeen: beschrijving, kleur/icoon | 🔨 | §7.1 |
| Algemeen: project verwijderen | 🟡 | `DELETE /workspaces/:id`, map blijft staan |
| Algemeen: project exporteren | ✅ | `GET /workspace/:id/export` |
| **Key & modellen:** gekoppelde key (hint), vervangen, ontkoppelen | ✅ | `PUT` / `DELETE /bonzaiwork/keys/workspace/:id` (host). Gebruik het `secret-input`-patroon. |
| Key & modellen: beschikbare modellen voor deze key, verversen | 🟡 | `GET /bonzaiwork/status` → `models`, `POST /bonzaiwork/models/refresh`. **Nu één lijst voor alle keys samen**; per project filteren is 🔨 (§7.1). |
| Key & modellen: standaardmodel | ✅ | `GET/PUT /workspace/:id/default-model` |
| Key & modellen: voorkeursmodellen (schakelaar uit → alles uit; knop "Voorkeursmodellen aanzetten"; nieuwe projecten starten ermee) | ✅ | `GET /bonzaiwork/status` → `preferredModels` (ingebakken, `BONZAIWORK_PREFERRED_MODELS`); keuze in `allowedModels` (§7.1) |
| Key & modellen: budget en verbruik van de key | 🔨 | §7.3 (budget beheren blijft in LiteLLM; de app toont het) |
| **Instructies:** vaste instructies voor de agent in dit project | 🟡 | `AGENTS.md` in de projectmap lezen/schrijven (`/workspace/:id/files/content`). **[VERIFIEER]** dat v2 `AGENTS.md` in de workspace-root laadt. Een eigen veld los van de map is 🔨. |
| **Skills:** lijst, openen, aanmaken/bewerken, verwijderen | ✅ | `GET /workspace/:id/skills`, `GET .../skills/:name`, `POST .../skills` (aanmaken/bijwerken), verwijderen |
| **Commando's:** lijst, aanmaken/bewerken, verwijderen | ✅ | `GET /workspace/:id/commands`, upsert, `DELETE .../commands/:name` |
| **Connecties (MCP):** lijst, toevoegen, aan/uit, verwijderen, opnieuw inloggen | ✅ | `GET /workspace/:id/mcp`, `POST .../mcp`, `POST .../mcp/:name/enabled`, `DELETE .../mcp/:name`, `DELETE .../mcp/:name/auth`; status via engine `api/mcp` |
| Connecties: catalogus van kant-en-klare connecties | 🔨 | OpenWork's catalogus komt uit Den/marketplace (⛔). Een eigen, kleine lijst kan. |
| **Toestemmingen:** run-modus | ✅ | `GET/PUT /workspace/:id/permissions/mode` |
| Toestemmingen: extra mappen waar de agent bij mag | ✅ | `GET/PUT /workspace/:id/authorized-folders` |
| **Bestanden:** bestanden in het project, uploaden | ✅ | `/workspace/:id/files/*`, `/workspace/:id/inbox` |
| **Routines** van dit project | 🔨 | §5.6 |
| **Activiteit:** log van configuratiewijzigingen | ✅ | `GET /workspace/:id/audit?limit=` |
| Plugins (OpenCode-plugins) | ✅ | `/workspace/:id/plugins`. Voor eindgebruikers verbergen (technisch). |

### 5.6 Routines

Een routine is: **in project X, op schema Y, stuur prompt Z (met model M) en maak daar een nieuwe chat van.**

**Waarom 🔨.** OpenWork's "Automations" worden gepland, opgeslagen en geclaimd door **Den** (`ee/`). Den gebruiken we
niet (E7). Wat we wel kunnen hergebruiken (MIT, buiten `/ee`):

- de schema-typen en -berekening uit `@openwork/types` (`automationScheduleSchema`, `nextAutomationOccurrence`,
  `previewAutomationSchedule`, `formatAutomationSchedule`): eenmalig, dagelijks, wekelijks, en "elke N uur binnen
  een venster", inclusief tijdzones en zomertijd;
- de levenscyclus en statussen (`active`, `inactive`, `needs_attention`, `archived`; runs `queued` … `succeeded`,
  `failed`, `cancelled`, `skipped`).

De planner zelf, de opslag en het starten van de chat bouwen we in `packages/bonzaiwork-*` (§7.4).

**Belangrijk voor het ontwerp: een routine draait alleen als de app open is.** Er is geen server in de cloud.
Een run die viel terwijl de app dicht was, is **gemist**. Ontwerp daarvoor een duidelijke staat ("Gemist: app
was gesloten") en "Nu uitvoeren". Of gemiste runs bij het openen alsnog draaien, is beslissing R1.

| Functie | Status | Toelichting |
|---|---|---|
| Lijst van routines (per project en over alle projecten) | 🔨 | naam, project, schema in woorden, volgende run, laatste run + uitkomst, aan/uit |
| Routine aanmaken/bewerken: naam, project, prompt, model, schema | 🔨 | schema-editor: eenmalig / dagelijks / wekelijks (dagen) / elke N uur tussen X en Y |
| Voorbeeld van de volgende runs in de editor | 🔨 | met `previewAutomationSchedule` (rekenwerk bestaat al ✅) |
| Schema in gewone taal ("Elke werkdag om 09:00") | 🔨 | met `formatAutomationSchedule` (bestaat al ✅) |
| Aan/uit zetten, archiveren, verwijderen | 🔨 | |
| Nu uitvoeren | 🔨 | |
| Runhistorie met status, duur, link naar de chat | 🔨 | elke run is een gewone chat in het project |
| "Heeft aandacht nodig" (bijv. key ongeldig, model weg) | 🔨 | |
| Melding als een routine klaar of mislukt is | 🔨 | OS-notificatie via Electron |
| Routine voorstellen vanuit een chat ("Doe dit elke maandag") | 🔨 | later; vraagt een tool voor de agent |
| Agenda-triggers (voor/na een meeting) | ⛔ | Bij OpenWork alleen in de cloud, en hangt samen met meetings. |
| Draaien terwijl de app dicht is | ⛔ | Vraagt een server; buiten scope. |

### 5.7 App-instellingen

| Instelling | Status | Backend |
|---|---|---|
| LiteLLM-server (alleen tonen) | ✅ | `GET /bonzaiwork/status` → `litellmBaseUrl` |
| Persoonlijke key (bij `keyMode=user`): hint, vervangen, ontkoppelen | ✅ | `PUT` / `DELETE /bonzaiwork/keys/user` (host) |
| Overzicht van alle projecten met hun key-status | ✅ | `status.workspaces` |
| Waarschuwing "keys niet blijvend opgeslagen" | ✅ | `keyStorePersistent` |
| Globale skills en commando's (voor alle projecten) | ✅ | `includeGlobal` / `scope: "global"` op de skill- en commando-routes |
| Persoonlijke omgevingsvariabelen (bijv. tokens voor connecties) | ✅ | `GET/PUT /env`, `DELETE /env/:key` |
| App-versie, engine-versie | ✅ | `GET /runtime/versions` |
| Updates | 🔨 | Werkstroom C (updater-hook) |
| Taal, thema | 🔨 | client-side |
| Standaardmap voor nieuwe projecten | 🔨 | client-side voorkeur (P2) |

---

## 6. Niet ontwerpen (buiten scope)

| Wat | Waarom |
|---|---|
| Voice recording, meetings, transcriptie, dictaat | Bewust later (werkstroom D). Laat ruimte in de composer, maar geen knop. |
| Providers toevoegen of wisselen, API-keys van OpenAI/Anthropic | LiteLLM is de enige provider (E4). |
| Inloggen bij OpenWork, organisaties, teams, marketplace, cloud-plugins | Den en OpenWork Cloud gebruiken we niet (E6, E7). |
| Chats delen via een link, cloud-computer, remote sessies | Hangt aan OpenWork Cloud. |
| Agent-takenlijst (todo's), compacteren op verzoek, shell vanuit de chat | Niet beschikbaar in OpenCode v2. |
| Workbot, MCP-gateway | `/ee`. |

---

## 7. Nieuwe BonzaiWork-API

Alles hieronder komt in **onze eigen code**: routes via het bestaande aanhaakpunt `OPENWORK_SERVER_HOOKS`
(`packages/bonzaiwork-litellm`, of een nieuw `packages/bonzaiwork-projects`). Geen nieuwe upstream-patches.
De velden zijn een voorstel, bedoeld zodat de designer weet welke data er komt. Namen kunnen nog wijzigen.

### 7.1 Projectmetadata

Opslag: een eigen bestand in de app-data (niet in de projectmap, zodat het niet in git van de gebruiker belandt).

```ts
type ProjectMeta = {
  workspaceId: string;
  description: string | null;
  color: string | null;          // token uit de palette, geen vrije hex
  icon: string | null;           // lucide-naam
  pinned: boolean;
  archivedAt: number | null;
  pinnedChatIds: string[];
  archivedChatIds: string[];
  chatNotes: Record<string, string>;
  allowedModels: string[] | null; // null = alle modellen van de key; [] = nog geen model gekozen
};
```

| Route | Doel |
|---|---|
| `GET /bonzaiwork/projects` | Alle projecten: workspace-info + `ProjectMeta` + key-status in één antwoord |
| `GET /bonzaiwork/projects/:id` | Eén project |
| `PATCH /bonzaiwork/projects/:id` | Metadata wijzigen |

### 7.2 Overzichtsdata en zoeken

| Route | Doel |
|---|---|
| `GET /bonzaiwork/projects/:id/summary` | `{ chatCount, lastActivityAt, runningCount, waitingCount, tokens: { input, output }, nextRoutineAt }` |
| `GET /bonzaiwork/projects/:id/chats/search?q=` | Zoeken in titels en berichttekst; geeft chat-id, titel en een tekstfragment |

Kan in eerste instantie client-side (chatlijst + berichten ophalen); de route wordt nodig zodra projecten veel
chats hebben.

### 7.3 Verbruik en budget (uit LiteLLM)

De key-route weet welke virtual key bij een project hoort. LiteLLM houdt verbruik per key bij.

| Route | Doel |
|---|---|
| `GET /bonzaiwork/projects/:id/usage?period=month` | `{ spend, currency, maxBudget, budgetResetAt, byModel: [{ model, spend, tokens }] }` |

**[VERIFIEER]** welke LiteLLM-endpoints een virtual key over zichzelf mag lezen (`/key/info`, spend-logs) zonder
admin-key. Lukt dat niet, dan tonen we alleen tokens (🟡) en komt kosten-per-project later.

### 7.4 Routines

```ts
type Routine = {
  id: string;
  workspaceId: string;
  name: string;
  prompt: string;
  model: string | null;                 // null = standaardmodel van het project
  schedule: AutomationSchedule;         // uit @openwork/types, zonder "calendar"
  state: "active" | "inactive" | "needs_attention" | "archived";
  needsAttentionReason: string | null;
  nextRunAt: number | null;
  lastRun: RoutineRun | null;
  createdAt: number;
  updatedAt: number;
  brains: string[];                     // breinen (workspace-id's) die de routine zonder vragen mag lezen
};

type RoutineRun = {
  id: string;
  routineId: string;
  trigger: "scheduled" | "manual" | "recovery";
  status: "queued" | "running" | "succeeded" | "failed" | "cancelled" | "skipped";
  skippedReason: "app_closed" | null;
  chatId: string | null;                // de chat die de run opleverde
  startedAt: number | null;
  finishedAt: number | null;
  error: string | null;
};
```

| Route | Doel |
|---|---|
| `GET /bonzaiwork/routines?workspaceId=` | Lijst (alle of per project) |
| `POST /bonzaiwork/routines` | Aanmaken |
| `PATCH /bonzaiwork/routines/:id` | Wijzigen, aan/uit, archiveren |
| `DELETE /bonzaiwork/routines/:id` | Verwijderen |
| `POST /bonzaiwork/routines/:id/run` | Nu uitvoeren |
| `GET /bonzaiwork/routines/:id/runs` | Runhistorie |
| `POST /bonzaiwork/routines/preview` | Volgende N runs voor een schema (voor de editor) |

Aanmaken, wijzigen, verwijderen en "Nu uitvoeren" vragen het host-token.

Gebouwd in `packages/bonzaiwork-routines` (opslag in `<userData>/bonzaiwork/routines.json`). Een run gaat via
de eigen `/workspace/:id/opencode2`-proxy van de server, dus precies als een chat uit de app. Leest de AI in
een routine een brein dat bij de routine staat, dan beantwoordt de planner de vraag "Mag BonzaiWork in het
brein … kijken?" zelf (één keer per vraag); andere breinen wachten op de gebruiker. Een run die viel terwijl de
app dicht was, staat als "gemist" (`skipped`, `app_closed`) en wordt niet ingehaald (R1).

Uitvoering: de planner draait in het serverproces (het draait zolang de app open is), maakt een chat aan in het
project en stuurt de prompt, precies zoals de UI dat doet. Runs zijn dus gewone chats en verschijnen in de chatlijst.

### 7.5 Breinen

Gebouwd in fase 1 van [`project-breinen-plan.md`](./project-breinen-plan.md) (§8), met het projectmodel van
[`to-do/delen-op-verzoek.md`](./to-do/delen-op-verzoek.md) §3a (fase 3). Server:
`packages/bonzaiwork-brains/src/server-hooks.ts`; UI-client: `apps/bonzaiwork/src/backend/live/brains.ts`.
`Capabilities.brains` gaat aan als `GET /bonzaiwork/brains` antwoordt; zonder staat alles zichtbaar maar
vergrendeld met de reden (DESIGN.md P4).

Een project is een werkmap in het persoonlijke brein (`<Mijn agent>/10 Projects/<map>/`); de app maakt hem met
`POST project-folder` en daarna de workspace met de upstream-route `POST /workspaces/local`. Een beurt in een
werkmap komt in de geschiedenis van het persoonlijke brein. De gedeelde laag van een project is een brein van
soort `project`: een kloon in de eigen map van de app (`<userData>/bonzaiwork/shared/<workspaceId>/`) die alleen
ontvangt. Hij heeft het workspace-id van de werkmap; zijn `path` is de kloon, die de app nooit toont of opent.

```ts
type BrainKind = "project" | "personal";
type BrainState = "synced" | "syncing" | "behind" | "ahead" | "offline" | "conflict"
  | "read_only" | "local_only" | "error";
type BrainStatus = {
  kind: BrainKind;
  state: BrainState;              // local_only: persoonlijk brein zonder eigen repo; een gedeelde laag is alleen
                                  // synced, syncing, behind, offline of error
  remote: string | null;          // SSH-vorm, bijv. git@gitlab.com:team/brein.git
  branch: string;
  ahead: number;
  behind: number;
  lastSyncAt: number | null;
  conflictFiles: string[];
  conflictBy: string | null;      // naam van wie de andere wijziging deed
  merging: boolean;               // beide versies staan in de notities; een chat voegt samen
  error: string | null;           // Nederlands; Engelse git/ssh-tekst alleen in de log; terugval voor errorCode
  errorCode: string | null;       // fase 7 (B1.3): de code van error; de app kiest daarop haar eigen zin
  errorData: StatusErrorData | null; // de gegevens die de zin van errorCode noemt; null zonder
  repairable: boolean;            // "Herstellen" zet het terug (config, remote, branch, geschiedenis)
  fixInNotes: boolean;            // de fout staat in de notities zelf (een geheim): een chat kan hem oplossen
  unshared: { path: string; reason: "not_markdown" | "too_large" }[];
  warnings: string[];             // advies dat niets blokkeert (Nederlands); terugval voor notices
  notices: StatusNotice[];        // fase 7 (B1.3): hetzelfde advies als code, in dezelfde volgorde
  excluded: string[];             // persoonlijk brein: mappen die de AI niet opent
};
type StatusErrorData = {
  secrets?: { path: string; reason: string; line: number | null }[]; // secret
  paths?: string[];               // local_changes, not_a_file
  path?: string;                  // incoming_*, keep_unsafe_name, keep_folder_in_place
  refusal?: "link" | "nested" | "not_markdown" | "engine" | "kept_here" | "tools" | "excluded"; // incoming_refused
  limitBytes?: number;            // incoming_too_large
  count?: number;                 // merge_unfinished
  found?: { files: number; bytes: number }; // keep_too_much
  limit?: { files: number; bytes: number }; // keep_too_much
};
type StatusNotice =
  | { code: "kept_copies" | "kept_shared"; folder: string }
  | { code: "not_restored" | "not_reverted" | "revert_conflict" };
```

| Route | Auth | Doel |
|---|---|---|
| `GET /bonzaiwork/brains` | client | alle breinen: `{ brains: [{ workspaceId, path, status, link }] }`; `path` van een gedeelde laag is de kloon. `link` (fase 7, A27, A29): hoe de gedeelde laag de laatste keer in de werkmap is gekoppeld, `{ state: "linked" \| "unlinked" \| "blocked", blockedBy: "link_taken" \| "config_invalid" \| null, skipped: [{ kind: "skill" \| "command", name, reason }] }`; `null` voor het persoonlijke brein en zolang er nog niet gekoppeld is. Zie "Codes voor de zinnen van de app" |
| `POST /bonzaiwork/brains/check-remote` | host | `{ url }` → `{ ok, sshUrl, name, defaultBranch, empty }` of `{ ok: false, problem, message, host? }` ("Verbinding testen"). `problem` is de code (een `RemoteProblem`), `message` de zin van de server als terugval; zonder verbinding zegt die niets over delen (fase 7) |
| `POST /bonzaiwork/brains/trust-host` | host | `{ url, fingerprints }`: onbekende host na bevestiging opslaan; `409` als de sleutel intussen anders is |
| `POST /bonzaiwork/brains/project-folder` | host | `{ name, description?, instructions? }` → `{ folderPath }`: de werkmap in het persoonlijke brein, met de hub `<map>/<map>.md`, de regel in `_system/Index.md` en `AGENTS.md` (alleen wat ontbreekt; een bestaande map met dezelfde naam wordt gebruikt), vastgelegd als "Project gemaakt" (soort `project_made` in de geschiedenis; fase 7, A9; loopt er een chat in het persoonlijke brein, dan later als eigen wijziging). `400 invalid_name` (de mapnaam heeft geen letter of cijfer, of is een gereserveerde naam van Windows, ook met een extensie: `con .txt`) / `name_too_long`, `409 project_exists` (er hangt al een workspace aan die map) / `personal_missing` |
| `POST /bonzaiwork/brains/:workspaceId/shared` | host | `{ url }` → `202 { jobId }` ("Gedeelde laag toevoegen"; een lopende job voor dit project geeft hetzelfde `jobId`). De job haalt het teambrein op in de eigen map van de app en koppelt het zelf als hij klaar is; een lege repository krijgt eerst het sjabloon ("Brein ingericht", het enige wat verstuurd wordt), een repository zonder `_system/Registry.md` mislukt met `not_a_brain`. `400 link_*`, `404 workspace_not_found`, `409 personal_missing` / `not_a_project_folder` / `already_shared` |
| `GET /bonzaiwork/brains/jobs/:jobId` | host | `{ jobId, state: "running" \| "done" \| "failed", error, problem, status }`; `problem: "cancelled"` als de laag of het project wegging terwijl hij liep; `problem: "read_only"`: een lege plek van het team weigerde het inrichten (alleen dan verstuurt een job iets; fase 7, A14); `404 job_not_found` na een herstart. `error` is de zin van de server als terugval |
| `PUT /bonzaiwork/brains/:workspaceId` | host | het persoonlijke brein registreren: `{ kind: "personal", excluded? }` (geschiedenis buiten de map plus sjabloon). `400 invalid_body` (een andere `kind`, ook `"project"`), `409 personal_exists` |
| `DELETE /bonzaiwork/brains/:workspaceId` | host | de gedeelde laag weghalen: eerst de link `_gedeeld` in de werkmap, dan de kloon; het project en de werkmap blijven. Een job die de laag nog ophaalt, wordt afgezegd (hij koppelt niets en ruimt zijn map op); een project zonder laag geeft gewoon `{ ok: true }`, dus de app roept dit bij elk project dat verwijderd wordt. Het persoonlijke brein is verplicht en kan niet losgekoppeld worden: `409 personal_required` |
| `GET /bonzaiwork/brains/:workspaceId/status` | client | `BrainStatus` |
| `GET /bonzaiwork/brains/:workspaceId/files` | client | de bestanden van de gedeelde laag van een project: `{ files: [{ path, bytes, updatedAt }] }`, met `path` relatief aan de laag (zonder `_gedeeld/`; in de werkmap staat het bestand onder `_gedeeld/<path>`, en `readFile` leest het daar) en `updatedAt` in ms. Alleen wat het team vastlegde, zoals het nu op schijf staat, zonder links te volgen; geen pad met een deel dat met een punt begint; hoogstens 1000. `404 brain_not_found` (geen laag), `409 not_shared` (het persoonlijke brein) |
| `POST /bonzaiwork/brains/:workspaceId/pull` | host | vóór een beurt (max. ~5 s): de gedeelde laag meteen bijwerken, het persoonlijke brein bijwerken (alleen ophalen als er een andere chat in loopt), dan de globale instructies. `{ status, personal, warning, waited }`: `status` is de gedeelde laag van dit project, voor Mijn agent zelf het persoonlijke brein, anders `null`; `personal` het persoonlijke brein, behalve als dat al `status` is |
| `POST /bonzaiwork/brains/:workspaceId/sync` | host | persoonlijk brein: "Opnieuw proberen"; `409 receive_only` voor een gedeelde laag |
| `GET /bonzaiwork/brains/:workspaceId/history?layer=own\|shared` | client | `{ entries: [{ commit, author, at, title, chatId, files, mine, kind }] }`; `kind` (fase 7, B1.5): de soort van de vastlegging, zodat de app de regel zelf maakt met de naam van de notitie uit `files` (`null`: een beurt van een chat, een deling van een kaart of iets anders; toon dan `title`). Zie "Codes voor de zinnen van de app". `mine`: het e-mailadres van de commit is dat van de ingestelde auteur (het adres zelf komt niet mee; zonder auteur `false`). Persoonlijk brein: de hele geschiedenis, `layer` doet niets. Project (een werkmap direct in `10 Projects/`, fase 6, H1): `own` is de geschiedenis van het persoonlijke brein onder de werkmap, met alleen de `files` daaronder (`409 personal_missing`); `shared` (de standaard) is die van de kloon (`409 not_shared` zonder laag). Anders `404 brain_not_found` |
| `POST /bonzaiwork/brains/:workspaceId/resolve` | host | persoonlijk brein: `{ strategy: "keep-mine-apart" }`, of `{ strategy: "ai" }` → `{ files, by, prompt, status }`: de app start een chat met `prompt`; `409 receive_only` voor een gedeelde laag |
| `POST /bonzaiwork/brains/:workspaceId/repair` | host | "Herstellen" na een fout (config, remote, herschreven geschiedenis) |
| `PUT /bonzaiwork/brains/:workspaceId/excluded` | host | `{ folders }`: uitgesloten mappen (persoonlijk brein; `409 receive_only` voor een gedeelde laag) |
| `POST /bonzaiwork/brains/:workspaceId/remote` | host | `{ url }`: privérepo aan het persoonlijke brein koppelen (`409 receive_only` voor een gedeelde laag) |
| `POST /bonzaiwork/brains/:workspaceId/restore` | host | persoonlijk brein: `{ commit, path? }`: notitie terugzetten, of zonder `path` de beurt terugdraaien; `409 receive_only` voor een gedeelde laag |
| `POST /bonzaiwork/brains/:workspaceId/shared/restore` | host | fase 6 (H3): één notitie van de gedeelde laag terug naar haar versie van vóór `commit`; het team krijgt dat, als één commit met de vaste titel "Notitie teruggezet". Verzoek `{ commit, path, seen }`, met `seen` de bovenste regel van de gedeelde geschiedenis die de app toonde (A3) → `200 { commit }`. De app vraagt eerst een bevestiging. Fouten: `400 invalid_body`, `404 commit_not_found` (ook als die wijziging deze notitie niet raakte), `409 nothing_to_restore` (de notitie staat al zo), `409 not_shared` / `note_changed` (na `seen` kwam er iets voor deze notitie) / `would_remove` (vóór `commit` bestond ze niet) / `author_missing` / `no_layer`, `409 refused_secret` / `refused_hidden_characters` / `refused_too_large` / `refused_path` / `refused`, `403 read_only` / `no_access`, `503 offline`, `502 share_failed`. De app wacht hooguit 240 s. Een notitie in de eigen geschiedenis van een project zet de app terug met de route hierboven, op het id van het persoonlijke brein (A4: alleen een notitie, nooit een hele beurt) |
| `GET` / `PUT /bonzaiwork/brains/:workspaceId/reads` | client / host | `{ brains }`: andere breinen die dit project zonder vragen mag raadplegen; de server beantwoordt die vragen |
| `GET` / `PUT /bonzaiwork/brains/settings` | client / host | naam en e-mail voor de geschiedenis (`{ author, suggested }`); `suggested` is altijd `null`: de server stelt geen naam voor uit de instellingen van git op de computer (fase 7, C6; R9) |
| `GET /bonzaiwork/brains/proposals` | client | voorkeuren die de AI voorstelde |
| `POST /bonzaiwork/brains/proposals/:id` | host | `{ decision: "accept" \| "reject", text? }` |
| `GET /bonzaiwork/brains/shares` | client | `{ shares: [ShareProposal] }`: deelvoorstellen van alle chats (open, bezig, wachtend, en wat afliep). Een afgewezen voorstel staat er niet meer in; een open voorstel en een uitkomst gaan 24 uur later weg, behalve een conflict of fout waarvan de eigen versie niet in de werkmap kon (dan is dit de enige kopie). Een voorstel staat alleen in de chat met zijn `chatId` |
| `POST /bonzaiwork/brains/proposals/share_…` | host | dezelfde route als de voorkeuren; een id met `share_` ervoor: `{ decision: "accept" \| "reject", version }` → `200 { share }` (ook bij `conflict`, `failed`, `waiting`: dat is een uitkomst, geen fout). Fouten: `400 invalid_decision`, `400 version_missing`, `404 proposal_not_found`, `409 share_changed`, `409 share_decided`, `409 author_missing`, `403 read_only`. Het antwoord komt als het delen klaar is (versturen wacht hoogstens 60 s per poging, drie pogingen). Afwijzen kan in `open` en `waiting` en geeft `{ share }` met `state: "rejected"` en lege `notes` |

Een deelvoorstel (`ShareProposal`, `backend/types.ts`): `{ id: "share_<12 hex>", projectId, chatId, title, notes: [{ path, content, previous, appends }], version, author: { name, email } \| null, at, state, outcome, waitingFor }`. `waitingFor` (fase 7, A48): waarop een voorstel in `waiting` wacht, `"connection"` (geen verbinding) of `"layer"` (de laag is er even niet, bijvoorbeeld omdat de werkmap ontbreekt); `null` in elke andere toestand.
`notes` hebben het pad in de gedeelde laag (zonder `_gedeeld/`) en de hele nieuwe tekst; `previous` is de tekst van het team bij het voorstel (`null`: nieuwe notitie); `notes` is leeg in het antwoord op een afwijzing. `author` is wat bij Instellingen staat, nooit een gok (`null`: nog niet ingesteld, dan `409 author_missing`). `state` is `open`, `sharing`, `waiting`, `shared`, `conflict`, `failed` of `rejected`.
`outcome` (`null` zolang `open`): `{ at, commit, problem, path, line, by, keptIn, later }`; `problem` is `conflict`, `secret`, `too_large`, `unsafe_path`, `not_clean`, `read_only`, `no_access`, `layer_gone`, `hidden_characters`, `restarted` of `unknown` (een code die de app niet kent, leest hij als `unknown`); `restarted` (fase 7, A49): goedgekeurd vóór een herstart en daarna niet verstuurd (het verliep, of een nieuw voorstel in dezelfde chat verving het), de eigen versie staat in `keptIn`; `hidden_characters`: in de tekst van het team (meestal bij een aanvulling op `taken.md`, een hub of `_system/Index.md`) staat een teken dat BonzaiWork niet doorlaat, op `path` en `line` van de notitie van het team: wie het daar zette, moet het weghalen; `secret` met `path` `null`: de sleutel stond in het pad of de titel (dan wordt het pad niet herhaald); `layer_gone`: de laag is losgekoppeld (een werkmap die even ontbreekt, laat `open` en `waiting` staan); `keptIn` is de map in de werkmap waar de eigen versies staan (`Niet gedeeld/<stempel>`); `later`: de uitkomst kwam na het wachten op verbinding. `version` gaat bij het besluit mee terug: hij dekt project, titel, per notitie pad, tekst en de versie van het team waarop hij voortbouwt, én de `author` op de kaart (`shareVersion` in `packages/bonzaiwork-brains/src/share.ts`); bij `sharing` en `waiting` is `author` wie klikte, en met die naam gaat het later. Verandert de naam of het e-mailadres na het tonen, dan geeft het akkoord `409 share_changed`: haal na `setAuthor` het voorstel opnieuw op en stuur de nieuwe `version`. `content` is precies de bytes die gaan: regeleinden zijn `\n` en de tekst eindigt op een regeleinde, behalve als `previous` helemaal `\r\n` had (dan overal `\r\n`); een losse `\r` en andere tekens die niets tonen of de leesrichting omdraaien (stuurtekens behalve regeleinde en tab, U+200B, U+2060, U+FEFF, U+202A–202E, U+2066–2069, alles wat Unicode als onzichtbaar te negeren telt (`Default_Ignorable_Code_Point`, zoals U+034F en de variatiekiezers, behalve U+FE0E/U+FE0F direct na een emoji en in een keycap), vullers die blanco tonen zoals U+3164 en U+2800, …; U+200D alleen tussen twee emoji; in `path` ook geen combinerend teken op niets of twee keer hetzelfde) komen in `content` en `path` niet voor. Een vergelijking per regel van `previous` en `content` zegt dus hetzelfde als de bytes; laat bij een `previous` met gemengde regeleinden een regel die alleen in `\r` verschilt als gewijzigd zien. Bij `appends` krijgt het team de tekst van het team met daarbij precies de regels die de kaart als toevoeging toonde. `state` `waiting`: na de klik was er geen verbinding; het gaat vanzelf na het eerstvolgende geslaagde bijwerken van de laag (`outcome.later`). Na een herstart van de server verstuurt hij niets zonder een nieuwe klik, en kijkt hij niets na: een voorstel dat wachtte of bezig was, staat weer `open` (met `at` van dat moment; de kaart komt terug en het staat in "Voor jou"). Een `sharing` of `waiting` van vóór de herstart bestaat dus niet meer. Kwam de inhoud toch al bij het team aan, dan is de uitkomst van de nieuwe klik `shared` (er valt niets te schrijven; een regel van een aanvulling komt er niet twee keer). De server stuurt codes, de app maakt de zinnen. Server: `src/sharing.ts` (opslag en stappen), `BrainSync.sendToTeam` (vastleggen en versturen).
| `* /bonzaiwork/brains/mcp` | lokaal token | de breinen-MCP, alleen voor de engine |

#### Codes voor de zinnen van de app (fase 7, B1.3)

De server geeft bij elke toestand en elke fout die de app toont een code; de app kiest per code een hele zin uit haar
tekstbestanden, met de gegevens op hun plek. De zin van de server blijft meekomen als terugval voor een code die de
app niet kent; laat hem dan alleen achter "Technische details" zien. Bestaande codes en routes zijn niet hernoemd.

`BrainStatus.errorCode`, met `errorData` en de zin in `error`. Zonder verbinding (`offline`, `unreachable`) is `state`
`offline`; bij `read_only` is hij `read_only` (persoonlijk brein); bij `conflict`, `merging`, `merge_unfinished` en een
`secret` tijdens samenvoegen is hij `conflict`; de rest is `error`. Een gedeelde laag (`kind: "project"`) heeft
alleen `error` en `offline`.

| `errorCode` | `errorData` | Zin van de server nu (`error`) |
|---|---|---|
| `host_unknown` | – | De server van dit brein is nog onbekend. Controleer de vingerafdruk en bevestig hem. |
| `host_changed` | – | De server van dit brein meldt zich anders dan eerst. Bijwerken is gestopt; vraag je beheerder of dit klopt. |
| `no_access` | – | Je account heeft geen toegang tot dit brein. Vraag de beheerder je toe te voegen, of controleer of je SSH-sleutel bij je account staat. |
| `key_locked` | – | Je SSH-sleutel is vergrendeld. Ontgrendel hem in je sleutelhanger of voeg hem toe met ssh-add. (Windows: Je SSH-sleutel is vergrendeld. Zet in Services de 'OpenSSH Authentication Agent' aan en voeg je sleutel toe met ssh-add.) |
| `not_found` | – | Dit brein bestaat niet (meer) op deze plek. Controleer de link. |
| `read_only` | – | Je kunt dit brein lezen maar niet wijzigen. Je wijzigingen blijven op deze laptop; vraag de beheerder om schrijfrechten. |
| `rejected` | – | Iemand anders deelde net een wijziging. Probeer het zo opnieuw. |
| `ssh_missing` | – | SSH ontbreekt op deze computer. Installeer de OpenSSH-client. (Windows: SSH ontbreekt op deze computer. Zet 'OpenSSH-client' aan via Instellingen > Optionele onderdelen.) |
| `unknown` | – | Bijwerken lukte niet. Probeer het opnieuw; blijft het misgaan, vraag dan je beheerder. |
| `offline` | – | persoonlijk brein: Geen verbinding. Je wijzigingen worden gedeeld zodra je weer online bent. Gedeelde laag: Geen verbinding. De gedeelde laag wordt bijgewerkt zodra je weer online bent. |
| `unreachable` | – | persoonlijk brein: De server van dit brein is niet bereikbaar. Je wijzigingen worden gedeeld zodra hij terug is. Gedeelde laag: De server van dit brein is niet bereikbaar. De gedeelde laag wordt bijgewerkt zodra hij terug is. |
| `config_changed` | – | De instellingen van dit brein zijn buiten BonzaiWork om veranderd. Bijwerken is gestopt; kies Herstellen. |
| `remote_changed` | – | Dit brein wijst naar een andere plek dan waar je het vandaan haalde. Bijwerken is gestopt; kies Herstellen. |
| `branch_changed` | – | Dit brein staat op een andere versie dan de gedeelde. Bijwerken is gestopt; kies Herstellen. |
| `history_rewritten` | – | De gedeelde geschiedenis van dit brein is buiten BonzaiWork om herschreven. Er is niets verstuurd; vraag de beheerder wat er gebeurde. |
| `conflict` | – (`conflictFiles`, `conflictBy`) | Jij en een ander wijzigden hetzelfde. Er is niets verloren; kies hoe je verder wilt. |
| `merging` | – (`conflictFiles`) | Beide versies staan in de notities; een chat voegt ze samen. Daarna deelt BonzaiWork weer. |
| `merge_unfinished` | `count` | In <count> notities staan nog twee versies. Laat de AI het opnieuw doen, of voeg ze zelf samen. |
| `secret` | `secrets: [{ path, reason, line }]` | Niet gedeeld: <path> (<reason>, regel <line>) lijkt een wachtwoord of sleutel te bevatten. Haal het weg en probeer opnieuw. (bij meer bestanden: "Niet gedeeld: <n> bestanden lijken …: <path> (<reason>, regel <line>); …") |
| `local_changes` | `paths` | Bijwerken wacht: <pad> is hier gewijzigd en kan niet vastgelegd worden (alleen lezen, of groter dan 10 MB). Zet de wijziging terug of bewaar het bestand elders. |
| `not_a_file` | `paths` | Bijwerken wacht: <pad> is hier geen gewone notitie meer maar een snelkoppeling, en die deelt BonzaiWork niet. Maak er weer een gewone notitie van, of haal de snelkoppeling weg, en probeer het opnieuw. |
| `incoming_refused` | `path`, `refusal` | Bijwerken gestopt: er kwam <wat> binnen in je agent (<path>). BonzaiWork neemt dat niet over, <waarom>. Er is niets bijgewerkt en niets verloren. Alleen weghalen helpt niet, want het staat ook in de geschiedenis: zet je privérepo terug naar de stand van vóór dit bestand en probeer het opnieuw. (bij `refusal: "excluded"` een eigen zin: Bijwerken gestopt: op een ander apparaat is een notitie gemaakt of gewijzigd in een map die je op dit apparaat hebt uitgesloten (<path>). BonzaiWork neemt die hier niet over, want wat in een uitgesloten map staat, gaat niet heen en weer. Er is niets bijgewerkt en niets verloren. Wil je die map op dit apparaat toch delen, haal hem dan weg bij Uitgesloten mappen. Wil je hem nergens delen, sluit dezelfde map dan ook uit op het andere apparaat en deel daar. Probeer het daarna opnieuw.) |
| `incoming_too_large` | `path`, `limitBytes` | Bijwerken gestopt: er kwam een notitie binnen in je agent die groter is dan <limitBytes> (<path>). BonzaiWork neemt die niet over, want zo grote bestanden deelt BonzaiWork ook zelf niet. Er is niets bijgewerkt en niets verloren. Alleen weghalen helpt niet, want het staat ook in de geschiedenis: zet je privérepo terug naar de stand van vóór dit bestand en probeer het opnieuw. |
| `incoming_over_local` | `path` | Bijwerken wacht: er komt een notitie binnen op een plek waar op deze computer al iets staat dat niet gedeeld wordt (<path>). Er is niets bijgewerkt en niets overschreven. Verplaats het hier naar een andere plek, of haal de notitie in je privérepo weg, en probeer het opnieuw. |
| `keep_failed` | – | Bijwerken wacht: in de gedeelde laag is buiten BonzaiWork om iets gewijzigd, en daar kon geen kopie van bewaard worden in de map _bewaard van het project. Er is niets weggehaald. Zorg dat de projectmap er is en dat er niets anders _bewaard heet, en probeer het opnieuw. |
| `keep_too_much` | `found: { files, bytes }`, `limit: { files, bytes }` | Bijwerken wacht: in de gedeelde laag is buiten BonzaiWork om meer gewijzigd dan BonzaiWork in één keer bewaart (<found.files> bestanden; hoogstens <limit.files> bestanden). Er is niets weggehaald en niets bijgewerkt. Kopieer eerst wat je wilt houden uit _gedeeld naar je eigen map. Haal daarna de gedeelde laag weg bij het project en voeg hem opnieuw toe: dan staat er weer precies wat het team deelt. |
| `keep_unsafe_name` | `path` | Bijwerken wacht: in de gedeelde laag staat buiten BonzaiWork om een bestand met een naam die BonzaiWork niet veilig kan bewaren (<path>). Er is niets weggehaald en niets bijgewerkt. Geef het in _gedeeld een naam zonder \ of onzichtbare tekens, of haal het weg, en probeer het opnieuw. |
| `keep_folder_in_place` | `path` | Bijwerken wacht: in de gedeelde laag staat buiten BonzaiWork om een map op de plek van een bestand van het team (<path>). Er is niets weggehaald en niets bijgewerkt. Verplaats die map uit _gedeeld naar je eigen map, of haal hem weg, en probeer het opnieuw. |

`BrainStatus.notices`, met de zin in `warnings` op dezelfde plek. `folder` is relatief aan het persoonlijke brein
(`kept_copies`) of aan de werkmap van het project (`kept_shared`, A28: wat buiten BonzaiWork om in de kopie van het
team gewijzigd was; de laatste kopie, tot de server stopt).

| `code` | Gegevens | Zin van de server nu (`warnings`) |
|---|---|---|
| `kept_copies` | `folder` | Wat niet gedeeld kon worden, staat bewaard in <folder>/ (alleen op deze laptop). |
| `kept_shared` | `folder` | Wat je in de map van het team wijzigde, staat bewaard bij je eigen bestanden, in <folder>/. De teamkennis is weer zoals het team hem deelt. |
| `not_restored` | – | Dit bestand zet BonzaiWork niet terug: het is geen gewone notitie, het staat in een map die niet gedeeld wordt, of het hoort bij je agent zelf (een skill, commando of instelling), en dat blijft zoals het op deze computer is. |
| `not_reverted` | – | Deze beurt draait BonzaiWork niet terug: hij veranderde ook iets dat geen gewone notitie is, in een map staat die niet gedeeld wordt, of bij je agent zelf hoort, en dat blijft zoals het op deze computer is. Zet de notities een voor een terug. |
| `revert_conflict` | – | Deze beurt is niet zomaar terug te draaien: er is daarna nog aan dezelfde notities gewerkt. Zet de notities een voor een terug. |

De job van "Gedeelde laag toevoegen" (`problem`) en "Verbinding testen" (`problem`) hadden al een code; deze zinnen
van de server zijn in fase 7 veranderd, de codes niet:

| Route en veld | Code | Zin van de server nu |
|---|---|---|
| `jobs/:jobId` `problem` | `read_only` | De plek van je team laat BonzaiWork niet schrijven; vraag je beheerder om schrijfrechten. (A14: een lege plek die het inrichten weigert) |
| `jobs/:jobId` `problem` | `unknown` | Ophalen lukte niet. Probeer het opnieuw; blijft het misgaan, vraag dan je beheerder. |
| `check-remote` `problem` | `offline` | Er is geen verbinding. Controleer of je online bent. |
| `check-remote` `problem` | `unreachable` | De server van dit brein is niet bereikbaar. |
| `check-remote` `problem` | `unknown` | De link testen lukte niet. Controleer de link en probeer het opnieuw. |

`history` `kind` (B1.5, A9, A34). Persoonlijk brein: uit wat BonzaiWork zelf in de vastlegging zet (een vastlegging
van vóór fase 7 heeft geen soort). Gedeelde laag: uit de vaste titels; wat naar het team gaat, is niet veranderd.

| `kind` | Waar | Titel van de server nu (`title`) |
|---|---|---|
| `own` | persoonlijk brein | Eigen wijzigingen (een eigen wijziging buiten een chat: Obsidian, Vandaag, een eigen skill) |
| `project_made` | persoonlijk brein | Project gemaakt (A9) |
| `note_restored` | persoonlijk brein | `<notitie> teruggezet` (A34; was "Teruggezet: <pad>"); het pad staat in `files` |
| `turn_reverted` | persoonlijk brein | `Teruggedraaid: <titel van de beurt>` |
| `setup` | gedeelde laag | Brein ingericht |
| `todo_done` | gedeelde laag | Taak afgevinkt |
| `todo_open` | gedeelde laag | Taak weer open |
| `todo_shared` | gedeelde laag | Taak gedeeld |
| `note_restored` | gedeelde laag | Notitie teruggezet; het pad staat in `files` |

Een deelvoorstel: `outcome.problem` `restarted` (A49) en `waitingFor` `connection` / `layer` (A48), zie hierboven; voor
een uitkomst geeft de server geen zin (de app maakt ze).

`GET /bonzaiwork/brains` `link` (A27, A29); de server geeft er geen zin bij (alleen in de log):

| Veld | Waarde | Betekenis |
|---|---|---|
| `blockedBy` | `link_taken` | In de werkmap staat een eigen map `_gedeeld`: de teamkennis is niet gekoppeld; de gebruiker hernoemt die map |
| `blockedBy` | `config_invalid` | De `opencode.jsonc` van de werkmap is geen geldige JSONC: instructies, skills en commando's van het team zijn niet toegevoegd |
| `skipped[].reason` | `runs_shell`, `reference`, `config_variable`, `not_text`, `link`, `head`, `too_large`, `too_many`, `name`, `name_taken`, `no_skill_md` | Waarom een skill of commando van het team niet geladen wordt: het voert iets uit (`runs_shell`: een shell-aanroep; `reference`: een `@`-verwijzing; `config_variable`: `{file:…}` of `{env:…}`), het is geen gewone tekst of heeft een bestand dat dat niet is (`not_text`, `link`, `head`: een kop die geen YAML is of een BOM), te groot of te veel, een ongeldige naam, een naam die al van de app of van de gebruiker is, of een skill zonder `SKILL.md` |

Zinnen die de AI aan de gebruiker doorgeeft (`SHARE_MESSAGES.noLayer`, `.unreadable` in `messages.ts`, B1.12) staan
niet in de app; ze spreken van teamkennis (C4) en wijzen naar "de instellingen van het project, bij Brein".

Het persoonlijke brein met een eigen repository deelt en neemt aan volgens één regel op het pad (delen-op-verzoek
fase 4, ronde 5): tussen de apparaten gaan alleen notities heen en weer. Niet gedeeld en niet aangenomen worden: wat
geen gewoon bestand is (een link), wat geen Markdown is (dus ook `opencode.json(c)`, `.mcp.json`, `.gitattributes`,
`.gitignore` en scripts), alles in een map `.opencode`, `.claude` of `.agents`, alles in een map die nooit gedeeld
wordt (`.obsidian`, `.trash`, `.logseq`, `_bewaard`, `_gedeeld` in een werkmap), alles in een map die op dit apparaat
is uitgesloten (`excluded`) en `_tools/` in de wortel; op elke diepte, zonder op hoofdletters te letten. Alleen deze
regels bepalen wat gedeeld wordt: een
`.gitignore` in de map telt niet. Eigen skills en commando's blijven dus op het apparaat waar ze gemaakt zijn
en werken daar gewoon; de app meldt dat niet, het is het ontwerp. Komt er iets van de lijst binnen, of een bestand
groter dan 10 MB, dan wordt er niets
bijgewerkt en is `status.state` `"error"` met een `error` die het pad noemt ("Opnieuw proberen"; `repairable: false`).
Dat geldt ook voor wat maar één commit lang in de privérepo stond: dan moet de privérepo terug naar een stand van
ervoor. Er is geen kaart om het toe te staan. "Zet deze notitie terug" en "Draai deze beurt terug" zetten zoiets nooit
op schijf: dan blijft alles zoals het is en staat er een zin in `warnings`.

Er is geen stap om iets van het team toe te staan (delen-op-verzoek fase 4): de kloon bevat alles wat het team
vastlegde, maar in een chat in de werkmap komt alleen tekst ervan mee (de contextlaag, `_gedeeld`): een commando of
skill van het team die de shell zou starten, een bestand of agent met `@` zou ophalen, of `{env:…}`/`{file:…}` bevat,
komt er niet in (ook niet in de kop of een bijlage van een skill: engine v1 biedt een skill ook als commando aan), net
als een skill met iets anders dan Markdown of met een kop die de engine anders kan lezen (een BOM, `---js`, `---json`). Een skill van het team leest de engine uit een kopie van de server
(`<state>/context/<workspace-id>/skills/<naam>/`), nooit uit de kloon. De app toont wat is overgeslagen niet. Een link uit de
repository van het team staat in de kloon als klein tekstbestand. Een wijziging in de kloon buiten BonzaiWork om
(bijvoorbeeld in Obsidian via `_gedeeld`) gaat bij het bijwerken terug naar de stand van het team, ook een nieuw
bestand; een kopie staat dan in de werkmap van het project, in `_bewaard/<tijd>/<pad>`. Lukt die kopie niet, of is
het meer dan 100 bestanden of 10 MB in één keer, dan blijft de kloon zoals hij is en is `status.state` van de laag
`"error"` (`repairable: false`) met een `error` die zegt wat er is. Een `.gitattributes` van het team laat geen
bestand blijvend gewijzigd lijken. De app meldt een kopie
nog niet.

Schermen: statuspil in de projectkop, kaarten boven de composer (conflict, voorkeur), één
regel onder de beurt, "Uit een gedeeld brein" in Nieuw project, onboardingstap "Je persoonlijke brein",
Projectinstellingen → Brein en Instellingen → Breinen.
Schermafbeeldingen: `screenshots/brein-*.png`. Beheer van een gedeeld brein:
[`brein-beheer.md`](./brein-beheer.md).

#### Taken: eigen en van het team (delen-op-verzoek fase 6)

Server: `packages/bonzaiwork-today/src/hooks.ts`; UI-client: `apps/bonzaiwork/src/backend/live/today.ts`. Elke taak
heeft `layer` (`"own"`: in het persoonlijke brein, in de wortel of in de werkmap van een project; `"shared"`: in
`taken.md` van de gedeelde laag) en `projectId` (het project; `null`: Mijn agent zelf). Een eigen taak van een
project staat in `10 Projects/<map>/taken.md` en heeft als `brainId` het persoonlijke brein. Alle routes behalve de
GET vragen de sleutel van de host; `403 read_only` op een apparaat dat alleen mag lezen.

| Route | Auth | Doel |
|---|---|---|
| `GET /bonzaiwork/today/todos` | client | `200 { items: Todo[] }` |
| `POST /bonzaiwork/today/todos` | host | `{ text, projectId?: string \| null, owner?, due?, waiting? }` → `201 { todo }`, altijd `layer: "own"`: met een project in zijn werkmap, anders (of met het id van het persoonlijke brein) in `taken.md` van Mijn agent; nooit in de lijst van het team. Geen eigenaar als standaard. `400 invalid_todo` / `invalid_date`, `404 project_not_found`, `409 no_personal_brain` |
| `POST /bonzaiwork/today/todos/:todoId/done` | host | `{ done: boolean }` → `200 { todo }`. Een eigen taak gaat meteen. Een taak van het team wacht in de app vijf seconden met "Ongedaan maken" (T1) en gaat dan als één commit met de vaste titel ("Taak afgevinkt", "Taak weer open") naar het team. `404 todo_not_found`, `409 todo_changed` (de regel is weg of staat al zo; de app haalt de lijst opnieuw op) en de fouten van het delen hieronder |
| `GET /bonzaiwork/today/todos/:todoId/share` | client | voorvertoning van "Delen met het team" (T5) → `200 { line, version }`: de regel precies zoals hij in `taken.md` van het team komt (vakje, tekst, eigenaar, datum) en een versie daarvan. De app toont hem letterlijk en heel in een bevestiging, met het project waar hij heen gaat; pas de knop daarin deelt. `404 todo_not_found`, `409 not_own` / `no_project` / `no_layer` / `not_open` (een afgevinkte taak; de app toont de actie dan niet) / `not_in_list` (de taak staat in een andere notitie, niet in de takenlijst van het project), `409 refused_too_long` / `refused_content` (een plaatje, een ingesloten notitie of HTML, of twee namen of twee datums, waardoor de regel bij het team iets anders zou zeggen) / `refused_secret` / `refused_hidden_characters`: dan toont de bevestiging waarom en geen knop om te delen |
| `POST /bonzaiwork/today/todos/:todoId/share` | host | `{ version }` (uit de voorvertoning) → `200 { todo }`: de taak zoals hij bij het team staat, met een nieuw id ("Taak gedeeld"). `409 todo_changed` als de regel intussen niet meer die versie is (de app haalt de lijst opnieuw op), `409 not_own` / `no_project` / `no_layer` / `not_open` / `not_in_list` en de fouten van het delen hieronder; weigert de controle, dan blijft de taak eigen |

Fouten van het delen, voor `done`, `share` en `shared/restore` hetzelfde: `409 todo_changed` (`note_changed` bij
terugzetten), `503 offline`, `409 author_missing` (de app zegt waar je naam en e-mail invult), `409 no_layer`,
`403 read_only`, `403 no_access`, `409 refused_secret` / `refused_hidden_characters` / `refused_too_large` /
`refused_path` / `refused` / `refused_content` (iets wat zo niet gedeeld kan worden, zoals code voor een plug-in; bij delen ook `refused_too_long`), `502 share_failed`. `refused_hidden_characters` geldt ook voor witruimte die je niet ziet. De body is `{ code, message, userMessage }`; de app toont per code
haar eigen zin (`copy.team.errors`). Er is geen wachtrij: zonder verbinding mislukt de actie en staat de taak weer
zoals hij stond. De app wacht hooguit 240 s. De demo speelt dit na, met `?taak=` (`veranderd`, `offline`,
`geen-auteur`, `geweigerd` (weigert bij delen al de voorvertoning), `geen-laag`) en `?terugzetten=` (`veranderd`, `offline`, `weghalen`).

#### De BonzaiWork-onderdelen en eigen skills (brein-harnas-plan, fase 4 PR A)

`Capabilities.harness` gaat aan als `GET /bonzaiwork/harness` antwoordt (uit met `BONZAIWORK_HARNESS=0` op
de server; dan `404 harness_off`). Server: `packages/bonzaiwork-harness` (de onderdelen, `harness.json`) en
`packages/bonzaiwork-brains/src/harness.ts` (bronnen en voorrang: eigen skills van Mijn agent winnen van de
meegeleverde; een projectskill wint in de engine van beide); UI-client: `apps/bonzaiwork/src/backend/live/brains.ts`.

```ts
type HarnessItemKind = "skill" | "command" | "agent";
type HarnessItem = { kind: HarnessItemKind; name: string; source: "bundled" | "personal"; version: string | null; description: string };
type HarnessInfo = { version: string; items: HarnessItem[]; personal: string | null };   // personal: de workspace van Mijn agent
```

| Route | Auth | Doel |
|---|---|---|
| `GET /bonzaiwork/harness` | client | `HarnessInfo`: wat in elk project meetelt (meegeleverd en eigen) en welke workspace Mijn agent is |
| `POST /bonzaiwork/brains/:workspaceId/skills/adopt` | host | Mijn agent; `{ fromWorkspaceId, name, move }`: "Overal gebruiken" (tekstbestanden mee, geen binaire; de skill blijft op dit apparaat en wordt niet gedeeld; `move` haalt hem uit het project) |
| `PUT` / `DELETE /bonzaiwork/brains/:workspaceId/skills/:name` | host | Mijn agent; `{ description, content }`: eigen skill schrijven of verwijderen; telt meteen in elk project. `404 not_personal_brain`, `400 invalid_name` |

De agent "Agent" (`agent.md` uit de bundel) krijgt `SOUL.md` van Mijn agent als prompt zodra dat bestand er is.
Eigen skills en commando's van Mijn agent (`.opencode/skills/`, `.opencode/commands/`) blijven op het apparaat waar ze
gemaakt zijn: ze gaan niet mee in zijn geschiedenis en niet naar de eigen repository (ronde 5). Ligt Mijn agent in de thuismap, dan vindt de engine ze zelf in elke chat in Mijn agent of
een werkmap eronder; de server zet ze dan niet nog eens in de config-map (delen-op-verzoek fase 4). `HarnessInfo`
noemt ze in beide gevallen.

Schermen: Agent → "Werkwijzen en skills" (Van BonzaiWork <versie> / Van jou; Nieuwe skill, Bewerken, Verwijderen),
"Overal gebruiken" in Projectinstellingen → Agent → Werkwijzen, herkomst-chips in Instellingen → Voor alle
projecten, de agent "Agent" in de agent-kiezer (standaard in Mijn agent). Schermafbeeldingen:
`screenshots/onderdelen-*.png`.

---

### 7.5 Feedback

Gebouwd (#9, [`feedback.md`](./feedback.md)) in `packages/bonzaiwork-feedback`. Niets verlaat de machine via deze
routes: de gebruiker maakt het issue zelf aan op GitHub.

| Route | Doel |
|---|---|
| `POST /bonzaiwork/feedback/collect` | `{ notes }` → `{ id, system, logs, screenshot }`: venster vastleggen, logs lezen en opschonen |
| `POST /bonzaiwork/feedback/:id/save` | `{ screenshot }` → `{ folder, files }`: `screenshot.png` en `logs.txt` in een nieuwe map in Downloads |

## 8. Open beslissingen

| # | Vraag | Gevolg voor het ontwerp |
|---|---|---|
| O1 | Key per **gebruiker** of per **project**? (uit `referentie.md`) | "Keys per project" uit deze opdracht wijst naar `keyMode=workspace`. Dan: geen key-stap in onboarding, wel in "Nieuw project", en een key-sectie per project. |
| P1 | Is een project altijd precies één map? | Dit contract gaat uit van ja. Meerdere mappen per project kan deels via "extra mappen" (authorized folders), maar chats horen bij één map. |
| P2 | Waar komen nieuwe projecten standaard (bijv. `~/BonzaiWork/<naam>`), en mag de gebruiker een bestaande map kiezen? | Wel of geen mapkiezer in "Nieuw project". |
| P3 | Verwijderen van een project: alleen loskoppelen (zoals nu) of ook de map weggooien? | Tekst en bevestiging van de verwijderactie. |
| R1 | Gemiste routines (app was dicht): bij openen alsnog draaien, of alleen tonen als gemist? | Staat en melding in de runhistorie. |
| R2 | Mag een routine zonder toestemming acties uitvoeren, of wacht hij op de gebruiker? | Een routine die op een toestemming wacht, moet zichtbaar "wacht op jou" zijn. |

---

## 9. Ontwerpregels

Alle UI volgt [`DESIGN.md`](../../DESIGN.md). De regels die voor deze schermen het meest tellen:

- **S1** plat, geen kaart-in-kaart; **S2** instellingen en lijsten als compacte rijen; **S5** niets opent of
  springt vanzelf omdat een tool iets doet.
- **C1** werkwoord eerst in knoppen; **C3** benoem wat de gebruiker bedient (een "project", geen "workspace");
  **C5** geblokkeerd is geen fout; **C6** fouten en lege staten zeggen wat de volgende stap is.
- **T1–T5** voor de chat: toolactiviteit als één rail, fouten inline met de oplossing, toestemmingskaart als focus,
  composer met één ronde verstuur/stop-knop.
- **V1–V7** visueel systeem: systeemfont 13px, Radix-kleurschalen, lucide-iconen 16px, geen gradients of glas.

De gebruikers zijn niet-technisch: toon nooit paden, model-id's of foutcodes als hoofdinformatie. Paden en
technische details mogen in de sidecar of achter een "Details"-uitklapper.
