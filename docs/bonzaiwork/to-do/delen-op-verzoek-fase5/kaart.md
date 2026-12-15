# Fase 5: delen. Kaart en voorstel voor het contract

Gelezen op HEAD `b3942a316` (branch `claude/laughing-thompson-1ta5vn`). Ik heb niets in de repo gewijzigd.
Regelnummers gelden voor deze commit. Eén kleine proef heb ik gedraaid, op de engine v2 2.2.6 uit de cache, in
`(niet bewaard) f5probe/probe.mjs` (uitkomst in §3 van deel 1, "Welke chat roept aan").

Afkortingen: **werkmap** = `<Mijn agent>/10 Projects/<map>/` (de workspace van een project). **Kloon** =
`<stateDir>/shared/<workspaceId>/` (de gedeelde laag, `BrainRecord.kind === "project"`). **Laag-id** = het
workspace-id van de werkmap, dat ook het id van de kloon is. **Deelvoorstel** = wat `brein_delen` aanbiedt en
waarop de gebruiker klikt.

---

## Deel 1: de kaart

### 1. Het bestaande voorstel, van begin tot eind

| Stap | Waar | Wat er gebeurt |
|---|---|---|
| Het hulpmiddel | `packages/bonzaiwork-brains/src/mcp.ts:82-99` (`voorkeur_voorstellen`, `identiteit_voorstellen` in `BRAIN_TOOLS`), afhandeling `:211-231` | De AI geeft tekst (en voor identiteit `bestand`, `oud`). `identiteit_voorstellen` controleert vooraf dat `oud` precies één keer in het bestand staat. Het antwoord aan de AI: "Het voorstel staat bij de gebruiker … schrijf … niet zelf" |
| Hoe de MCP binnenkomt | `mcp.ts:275-312` (`handleMcpRequest`), route `server-hooks.ts:1142-1144` (`/bonzaiwork/brains/mcp`, `auth: "none"`, eigen bearer `mcpToken` `:327`, aan de engine gegeven in `start` `:1351-1353`) | JSON-RPC in één POST. `params.arguments` gaat naar `callBrainTool(access, name, args)`. **`params._meta` wordt nu genegeerd**; de hulpmiddelen weten niet welke chat ze aanroept (`server-hooks.ts:328-332`, G12) |
| Waar het wachtende voorstel staat | `server-hooks.ts:89` (type `PreferenceProposal`), `:339-340` (in het geheugen plus `<stateDir>/proposals.json`), `:543-548` (`saveProposals`: tijdelijk bestand, `mode 0o600`, `rename`), `:550-571` (`loadProposals`, alleen bij `start` `:1346`), `:610-620` (`access.propose`: dezelfde tekst twee keer is één kaart) | Eén lijst voor alle chats. Geen chat, geen project, geen vervaltijd |
| De routes | `server-hooks.ts:1158` `GET /bonzaiwork/brains/proposals` (`client`), `:1159-1167` `POST /bonzaiwork/brains/proposals/:proposalId` (`host-token`, `{decision, text?}`); alle routes door `writable()` `:1023-1026` (niets op een alleen-lezen-apparaat) en `whenStarted` `:360-363` | `text` is de door de gebruiker bewerkte tekst |
| Akkoord en afwijzen | `decide` `server-hooks.ts:628-666` | Eerst uit de lijst en opslaan, dan schrijven. Identiteit: is de passage intussen veranderd, dan 409 `proposal_stale` met een zin. Daarna `own.share()` (vastleggen in het persoonlijke brein) als er geen chat loopt, en `refreshGlobalContext()`. Afwijzen: alleen uit de lijst |
| Hoe de app het ophaalt | `apps/bonzaiwork/src/backend/live/brains.ts:107` (`readProposals`), `:219` (`proposals`), `:224` (`decide`); `backend/queries.ts:158` (`useProposals`, elke 5 s), `:213` (in `ATTENTION_KEYS`) | – |
| Hoe de app het toont | `features/brain/cards.tsx:156-231` (`IdentityProposalCard`), `:239-298` (`PreferenceProposalCard`), `:301-313` (`ProposalCards`: alleen de eerste, of alle op Jouw brein), `:319-328` (`BrainCards`: boven de composer); in een chat `features/chat/chat-view.tsx:846` (alleen als er geen toestemmings- of vraagkaart is, `:803-845`); op Jouw brein `personal-page.tsx:197`; in "Voor jou" als `AttentionItem` `kind: "proposal"` (`backend/types.ts:301`, gevuld in `live/index.ts:592-615`, `demo/index.ts:642-648`) | De kaart is een `Callout` met `decision`, ⏎ is akkoord en esc afwijzen (`cardKeys`) |
| Als de chat of de app sluit | – | Het voorstel staat in `proposals.json` en verschijnt weer na een herstart (bij `start`). Het hoort bij geen chat, dus het verschijnt in elke chat en op Vandaag |
| De demo | `backend/demo/brains.ts:56`, `:167-176` (schakelaars `?brein=voorkeur`, `?brein=dromen`), `:448`, `:482` | – |

**Herbruikbaar voor een deelvoorstel:** de vorm van de stroom (de AI stelt voor met een MCP-hulpmiddel, de server
bewaart, de app toont een kaart, een route met het token van de host beslist, de server schrijft); de opslag
(atomisch, 0600, in het geheugen met het bestand als bewaring); de beslisroute (`POST /proposals/:id`, `writable`,
`whenStarted`); de `Callout` met `decision` in de dock; het patroon "is het intussen veranderd, dan vervalt het"
(`proposal_stale`); de plek in "Voor jou".

**Wat niet past:** een voorkeur is één regel in één bestand van het persoonlijke brein, hoort bij geen chat, mag
door de gebruiker bewerkt worden (`text`) en heeft na de klik geen toestand meer. Een deelvoorstel is een lijst
notities voor de kloon van één project, hoort bij één chat (de kaart mag niet in elke chat staan), heeft een
uitkomst die even duurt (bijwerken, vastleggen, versturen) en kan mislukken of wachten (offline). Bewerken op de
kaart past ook niet: dan gaat er iets wat de controles bij het voorstel niet zagen.

### 2. De vraagkaart en commando's (metingen §6.1, G1)

- Een commando stelt de vraag niet zelf. In een beurt die met een commando begint, heeft de AI het hulpmiddel
  `question` (`questions: [{ question, header, options: [{ label, description }], multiple? }]`); de vraag komt als
  `form.created`; elk veld heeft vrije tekst (`custom: true`). De app leest hem al (`readForm` in
  `apps/bonzaiwork/src/backend/live/engine.ts`) en toont hem als `QuestionCard`
  (`features/chat/interaction-cards.tsx:164-...`).
- **Sluiten stopt de beurt**: `form.cancelled`, de tool faalt ("The user dismissed this question"),
  `session.execution.interrupted`. Het model wordt niet meer aangeroepen.
- Wat er in de app niet klopt (G1), voor elke vraagkaart, niet alleen `/delen`:
  - de knop heet "Overslaan" (`copy.ts:668`, `copy.question.skip`, gebruikt in `interaction-cards.tsx:231-232`);
  - het commentaar zegt "esc skips (the agent then decides itself)" (`interaction-cards.tsx:163`);
  - de demo speelt het verkeerd na: na overslaan schrijft de demo-agent nog "Prima, dan laat ik het hierbij…"
    (`backend/demo/index.ts:357-361`). In de echte engine komt er niets meer: de beurt is onderbroken.
  - "Voor jou" (`features/home/attention-cards.tsx:209-…`) heeft alleen "Beantwoorden"; daar is niets fout.
- Wat er voor fase 5 moet kloppen: de tekst van de knop zegt dat de beurt stopt (voorstel: "Stoppen"; de definitieve
  tekst is van de UX-expert, fase 7), het commentaar zegt hetzelfde, en de demo stopt de beurt zonder verdere tekst.
  Voor `/delen` is stoppen het goede gedrag: er is dan niets gekozen en er komt geen kaart.

### 3. De kloon en schrijven

**Wat nu tegenhoudt dat er in de kloon wordt vastgelegd of verstuurd** (allemaal in
`packages/bonzaiwork-brains/src/sync.ts`):

| Waar | Wat |
|---|---|
| `receives` `:257-259` | `kind === "project"` |
| `untrackedFiles` `:356-358` | in de kloon met `--exclude-standard` (dus de `.gitignore` van het team telt), in het persoonlijke brein alleen `info/exclude` |
| `stage` `:442-479` | gewijzigd en nieuw `.md` meenemen, te groot (`SIZE_LIMIT` 10 MB `:165`) apart zetten, daarna geheimen (`scanForSecrets`, alleen bestanden tot `SECRET_SCAN_LIMIT` 1 MiB `:166`); bij een geheim `reset` en `blockedBy` |
| `integrate` `:539-614`, kloon-tak `:555-571` | Is HEAD niet de stand van het team, of is er iets gewijzigd of bijgezet (`changedSinceCheckout` `:406-412`, `localChanges` `:376-381`), dan eerst een kopie in de werkmap (`keepShared` `:1131-1192`, naar `<werkmap>/_bewaard/<stempel>/`), dan `reset --hard origin/<branch>`, dan `cleanShared` `:1217-1223` (alleen de nieuwe bestanden die bewaard zijn, `git clean -f`). Een eigen commit telt ook (`ownCommitPaths` `:1226-1229`). Lukt het bewaren niet, dan blijft de kloon zoals hij is met een fout (`cause: "local"`) |
| `update` `:840-851` | de kloon legt nooit eerst vast (`commitOwn` alleen als `!receives`) |
| `push` `:892-927` | `if (this.receives …) return false` `:893`. Voor het persoonlijke brein: tot 3 pogingen (`MAX_PUSH_ATTEMPTS` `:163`), bij `rejected` eerst `fetch` en `integrate`, offline `scheduleRetry` |
| `finishTurn` `:952-963`, `recordOwn` `:969-976`, `share` `:979-988`, `restoreFile`, `revertCommit`, `attachRemote`, `setExcluded` | geven voor de kloon meteen de status terug |
| `retry` `:871-883` | de kloon doet bij weer-online alleen `prepareTurn` (bijwerken) |
| `statusNow` `:1390-1431` | de kloon kent alleen `synced`, `syncing`, `behind`, `offline`, `error` |
| `guard` `:285-311` | vóór elk git-werk: `.git/config` zoals vastgelegd, `info/attributes` is `NO_CONVERSIONS` (`:146`), `origin` is de opgeslagen remote, HEAD is de branch |
| Op de routes | `personalOnly` `server-hooks.ts:1126-1129` (`409 receive_only`) voor `/sync`, `/resolve`, `/excluded`, `/restore`; `/remote` `:1262` |

**De enige plek waar nu naar het team wordt verstuurd:** `BrainSync.clone` `sync.ts:1524-1540`: een lege repository
krijgt het sjabloon, `sync.commit(setupMessage(...))` `:1527`, dan een eigen `git push --quiet --porcelain origin
HEAD:refs/heads/<branch>` `:1529` (60 s), daarna `update-ref` van `origin/<branch>` en `persist`. Fout:
`BrainCloneError` met `classifyGitError` (`ssh.ts:137-141`: `no_access`, `read_only` voor een beschermde branch,
`rejected`, `offline`). G35 (2) noemde dit "een eigen aanroep naast de gewone weg" en schoof het naar fase 5.

**Is de kloon schoon?** Er is geen aparte functie "schoon"; `integrate` maakt hem schoon (met bewaren), en
`localChanges` plus `changedSinceCheckout` zeggen wat er afwijkt. `checkedOut` (`:389-403`) onthoudt wat git direct
na het uitpakken al gewijzigd noemt (twee namen die op deze schijf één zijn); dat telt niet als vuil.

**Hoe het persoonlijke brein vastlegt en verstuurt:** `commit` `:507-520` (via `stage`, `--no-verify`, bericht via
`-F -`, auteur via `-c user.name/user.email` uit `author()` `:265-268`); `commitOwn` `:523-525` ("Eigen
wijzigingen\n\nVia BonzaiWork"); `finishTurn` legt vast met de titel van de chat en de trailer
`BonzaiWork-Chat: <chatId>` `:958`; de geschiedenis leest die trailer terug (`history` `:1377-1388`). De auteur komt
uit `registry.author`, anders `git config --global` van de gebruiker, anders "BonzaiWork
<bonzaiwork@localhost>" (`server-hooks.ts:192-200`, `:366`); de gebruiker zet hem bij Instellingen
(`features/brain/brains-section.tsx:30`, route `PUT /bonzaiwork/brains/settings` `:1207`). Hooks van git draaien
nooit (`git.ts:64-66`, `core.hooksPath` naar een lege map).

**Herbruikbaar voor delen:** `lock` (alles in één rij per brein, `:232-239`), `guard`, `fetch`, `integrate` (maakt
de kloon schoon én bewaart wat er buiten BonzaiWork om in stond), `classifyGitError`, `fail`, `scheduleRetry`, de
`author`-config, het patroon van `push` (pogingen, `update-ref`, `persist({ lastSyncedRemote, lastSyncAt })`),
`scanForSecrets`, `plainFolder`/`replaceFile`/`writeNewFile` (`plain-fs.ts`). **Een eigen weg nodig:** `stage` en
`commit` vegen alles mee wat gewijzigd of nieuw is; delen moet precies de goedgekeurde paden vastleggen, met
`--literal-pathspecs` en een controle op de blobs. En een commit die niet verstuurd kan worden, mag niet in de kloon
blijven staan: de volgende `integrate` zou hem als "buiten BonzaiWork om" behandelen, een kopie in `_bewaard/`
zetten en hem weggooien (P12 raakt het delen dus wel: zie D11 hieronder).

**Welke chat roept aan (gemeten).** De proef: een HTTP-MCP zoals in het product (`type: "remote"`, `codemode:
false`), een chat in een werkmap, het nagespeelde model roept het hulpmiddel aan. Engine v2 2.2.6 stuurt bij
`tools/call` mee: `params._meta = { "ai.opencode/sessionID": "ses_…", "progressToken": 2 }`, en de id is die van de
chat. Er komt geen header met de sessie. In de code van de engine staat dat het alleen gebeurt als de sessie bekend
is (`...o.sessionID===void 0?{}:{_meta:{…}}`). Engine v1 is niet gemeten (geen binary in de cache).
De workspace van die sessie kent de server uit `brain-activity.ts:80` (`running`: lopende chats per workspace,
gevuld uit de events en uit `pull`/`announce`), en een sub-taak leidt naar zijn hoofdchat via `rootChat`
(`server-hooks.ts:769-773`).

### 4. De controles die er al zijn

| Controle | Waar | Wat |
|---|---|---|
| Geheimen | `secrets.ts:51` `scanForSecrets` (namen `:12-18`, inhoud `:20-29`) | Bestandsnaam (`.env`, sleutels, `credentials`) en inhoud (privésleutel, API-sleutels, tokens). Noemt pad en regel, nooit de gevonden tekst |
| 10 MB | `sync.ts:165`, `stage` `:448-451`, binnenkomend `tooLargeIncoming` `:780-790` | Per bestand |
| Schrijven door de AI | `mcp.ts:40` `MAX_WRITE = 256 KiB` voor `persoonlijk_brein_schrijven` | – |
| Paden | `trust.ts:18` `unsafePath` (newline, spatie of tab aan het eind van een deel), `:27` `normalPath` (geen leeg deel, `.`, `..`), `plain-fs.ts:18` `plainPart` (geen `\`, `/`, stuurteken), `trust.ts:229` `pathKey` (hoofdletters, NFKC, onzichtbare tekens, punten en spaties aan het eind, Windows-kortnamen), `:257` `personalRefuses` (link of submodule, niet-Markdown, `.opencode`/`.claude`/`.agents` op elke diepte, `ALWAYS_EXCLUDED_FOLDERS` `:306` (`.obsidian`, `.trash`, `.logseq`, `.git`), `_bewaard` en `_tools` in de wortel, `_gedeeld`/`_bewaard` in een werkmap) | `personalRefuses` is precies de regel die we voor het pad willen, met `excluded = []` en modus `100644` |
| Een geldige naam | `packages/bonzaiwork-policy/src/project-folder-name.ts:23` `projectFolderName` | Geen `\ / : * ? " < > | # ^ [ ]` of stuurtekens, NFC, geen punt of spatie aan de rand, geen gereserveerde Windows-naam (ook met extensie), hoogstens 80 tekens. "Een deel is geldig als `projectFolderName(deel)` hem ongewijzigd teruggeeft" is een toets in één regel |
| Schrijven zonder link te volgen | `plain-fs.ts` (`readPlainFile`, `plainFolder`, `replaceFile`, `writeNewFile`) | – |
| Wat de kloon lokaal negeert | `trust.ts:289-304` `LOCAL_EXCLUDES` (onder meer `/_bewaard/`, `/_tools/`, `/opencode.json`, `**/.opencode/plugin*/`, `**/.opencode/agent*/`) in `.git/info/exclude`, plus de `.gitignore` van het team | Een pad dat hieronder valt, neemt `git add` zonder `-f` niet op |

**`othersText` en de ontvanger.** `othersText` (`trust.ts:174`) is de regel voor tekst van een ander die de engine
als skill, commando of agent kan lezen: geen NUL, een gewone kop, geen shell-aanroep, geen `@`-verwijzing, geen
`{file:…}`/`{env:…}`. `context-layer.ts` past hem toe op `.opencode/skills/**` en `.opencode/commands/*.md` van de
kloon; de `AGENTS.md` van de wortel gaat als instructie mee (`_gedeeld/AGENTS.md`, metingen §7.1). Bij de ontvanger
(v1 én v2) telt als code of instructie alleen wat in een map van de engine staat, of wat `AGENTS.md`, `CLAUDE.md` of
`CONTEXT.md` heet (v1 laadt die drie omhoog vanaf een gelezen bestand; v2 `AGENTS.md`; G53: lezen onder `_gedeeld/`
haalt een `AGENTS.md` of `CLAUDE.md` erboven erbij). **Gevolg:** als de padregel van delen al deze plekken en namen
weigert, komt niets wat wij delen bij een collega als skill, commando, agent of instructie terecht, op geen van beide
engines, en hoeft `othersText` niet over de inhoud. Zie D6.

### 5. Conflicten

- **Hoe de server weet dat een collega dezelfde notitie net eerder wijzigde:** nergens nu; de kloon wordt alleen
  bijgewerkt. Wat er wel is: de blob van een pad in HEAD (`git ls-tree`), en `lastAuthor` (`sync.ts:831-834`, wie het
  laatst een pad in `origin/<branch>` wijzigde). Het voorstel moet dus onthouden op welke versie het voortbouwt (de
  blob in de kloon op het moment van het voorstel, of "nieuw"), en bij het schrijven vergelijkt de server die met de
  stand van het team na bijwerken.
- **Het plan** (§9a O): wijzigde een collega dezelfde notitie net eerder, dan wordt de eigen versie niet gedeeld, krijgt
  de gebruiker een melding en blijft zijn versie in de werkmap. Voor `taken.md` en de hub van het project houdt de app
  beide toevoegingen. In het sjabloon is de hub `10 Projects/<Naam>/<Naam>.md` (en voor een gebied
  `20 Areas/<Naam>/<Naam>.md`, `templates/project-brain/_system/Registry.md:68`); `_system/Index.md` is de
  inhoudsopgave waar elke hub één regel heeft (`templates/project-brain/_system/Index.md:3`). `taken.md` vindt Vandaag
  op elke diepte (`packages/bonzaiwork-today/src/scan.ts:15`).
- **`merge=union` en samenvoegen in de kloon:** er wordt in de kloon nooit samengevoegd (alleen `reset --hard` naar het
  team) en alle omzettingen en attributen staan uit (`NO_CONVERSIONS` in `info/attributes`, dat wint van een
  `.gitattributes` van het team). Een `merge=union` van het team telt dus nergens. "Beide toevoegingen houden" moet de
  server zelf doen: `git merge-file --union -p <eigen> <basis> <team>` op drie tijdelijke bestanden buiten de kloon.

### 6. De app

| Wat | Waar |
|---|---|
| De dock met kaarten in een chat | `features/chat/chat-view.tsx:784-866`: toestemming, dan vraag, anders `BrainCards` (`:846`) |
| Een regel in de chat over het brein | `features/brain/turn-line.tsx` (`BrainTurnLine`, getoond in `chat-view.tsx:765` na de laatste beurt); teksten `copy.ts:1150-1151` (`turnShared`, `turnPending`). Hij leest de geschiedenis van het brein van het project en zoekt de `chatId` uit de trailer. Fase 6C maakt hiervan "alleen nog na een deelactie" |
| Een melding | `toast(...)` (zoals in `cards.tsx:169`) en `errorText(failure)` |
| De lijst "Voor jou" | `backend/types.ts:283-303` (`AttentionItem`), `:306` (`ATTENTION_ORDER`), `sortAttention`; gevuld in `live/index.ts:592-615` en `demo/index.ts:610-650`; getoond in `features/home/attention-cards.tsx` |
| De auteur | `types.ts:525` (`HistoryAuthor`), `brains.author()`/`setAuthor` (`types.ts:790-791`), `features/brain/brains-section.tsx` |
| De demo | `backend/demo/brains.ts` (staat `version: 3`, `:47-60`; schakelaars `?brein=…` `:20-36`; de BonzaiWork-onderdelen voor het `/`-menu `:66-78`), `backend/demo/index.ts` (commando's `:880-885`, `:1131-1134`; vraag `askQuestion` `:323-341`, overslaan `:357-361`, `:1092-1105`), `backend/demo/replies.ts` (`Step`: `tool`, `question`, …) |
| Het contract | `backend/types.ts` (`Backend.brains` `:760-800`), `live/brains.ts`, `demo/brains.ts`; tabel in `docs/bonzaiwork/frontend-contract.md:514-515` |

### 7. Het commando en de harness

- Commando's van de app: `packages/bonzaiwork-harness/harness/commands/*.md` (nu `capture`, `express`, `onthoud`,
  `record-decision`, `retrieve`, `review`, `session-close`, `triage`). `scripts/manifest.mjs` maakt `src/files.ts`
  (elk bestand als tekst) en de vingerafdruk per onderdeel in `harness.json`; de test bewaakt dat beide kloppen. Een
  onderdeel erbij of gewijzigd: `version` in `harness.json` omhoog (nu `1.0.0`) en `pnpm --filter
  @bonzaiwork/harness manifest` (README van het pakket).
- In elk project: `composeHarness` (`packages/bonzaiwork-brains/src/harness.ts:114-139`) zet ze in de config-map van
  de engine (`<OPENCODE_CONFIG_DIR>/command/<naam>.md`, via `setEngineGlobalContext`); de composer toont ze uit
  `/api/command`. Een eigen commando van de gebruiker met dezelfde naam in `<persoonlijk brein>/.opencode/commands/`
  wint (`personalItems`). Een commando van het team met dezelfde naam wordt niet gekoppeld: `reservedNames`
  (`server-hooks.ts:700-705`) bevat alle namen van de app. Een team kan `/delen` dus niet vervangen.
- **Eén tekst, twee namen.** Er is geen alias-mechanisme: `harnessItems()` (`src/index.ts:58-73`) maakt per bestand
  één onderdeel, en `manifest.mjs` ook. Twee mogelijkheden: twee bestanden `delen.md` en `share.md` met dezelfde
  inhoud en een test die eist dat ze byte voor byte gelijk zijn; of één bestand en een lijst aliassen in
  `harnessItems()` én in `manifest.mjs`. Advies in D16.
- **Wat erop lijkt:** `onthoud.md` (terugkijken op het gesprek, wegen naar het persoonlijke brein, voorkeuren via
  `voorkeur_voorstellen`, afsluiten met drie regels) en `session-close.md`/`capture.md` (stap 1 "bepaal in welk
  brein", stap 2 "volg de werkwijze van dat brein letterlijk"). **Let op:** stap 1 van al deze commando's ("Staat er
  in deze map een `HARNESS/MAP.md`, dan is dit project een brein") klopt sinds fase 3 niet meer: de werkmap heeft die
  niet, de gedeelde laag staat onder `_gedeeld/`. En `onthoud.md` zegt "Schrijf niets in het projectbrein; dat gebeurt
  al", wat sinds fase 3 niet meer zo is. Zie "Voor de regie" (R16).
- Agents voor de bouw: `.claude/agents/principes-review.md` en `vertrouwelijkheid-review.md`. `.claude/*` is door
  upstream genegeerd: een nieuw bestand gaat met `git add -f` en krijgt een rij in `PATCHES.md` onder "New files in
  upstream folders" (`PATCHES.md:33-34` als voorbeeld). `PATCHES.md` schrijft alleen de regie of één bouwer aan het
  eind (bouwplan §3); `node scripts/bonzaiwork/check-patches.mjs` controleert.

### 8. Tests en e2e

- `packages/bonzaiwork-brains/e2e/brains.e2e.ts` (553 regels): de echte server en engine v2, een nagespeelde LiteLLM
  (`:52-102`) die op een merkwoord in de laatste gebruikersboodschap een hulpmiddel aanroept, en een kale repository
  als team (`:124-150`). Over de gedeelde laag toetst hij nu: `/shared` haalt de laag op, de kloon blijft schoon
  (`:219`), een beurt in de werkmap legt niets vast bij het team (`teamCommits` `:274`), wat het team erbij zet komt
  binnen (`:284-289`), en de contextlaag (MCP, plugin, agent en commando met shell laden niet; tekst-skill,
  tekst-commando en `AGENTS.md` wel; `AGENTS.md` één keer, `:309-311`).
- `test/world.ts` heeft wat unittests van het delen nodig hebben: `createWorld`, `world.layer(name)` (een kloon zoals
  `BrainSync.clone` hem maakt), `world.seed(files)` (een collega legt iets vast op de server), `failing(git, …)` en
  `fail(stderr)` (offline, geweigerd, `read_only` naspelen).
- Een e2e van `/delen` tot de commit in de hoofdbranch: zie D18.

---

## Deel 2: het voorstel voor het contract

De beslissingen hieronder heten D1 tot en met D20. Per beslissing: wat, waarom, en het alternatief.

### D1. De invoer van `brein_delen`

Een nieuw hulpmiddel in `BRAIN_TOOLS` (`mcp.ts`), zonder doel als argument: het doel is altijd de gedeelde laag van
het project van de chat die aanroept (plan §3, stap 3: "Waar is in deze fase altijd de gedeelde laag van dit
project").

```ts
{
  name: "brein_delen",
  description: "Bied notities aan voor het team van dit project (de gedeelde laag, die je leest onder _gedeeld/). De gebruiker ziet een kaart met precies deze tekst en beslist; pas daarna schrijft BonzaiWork ze. Schrijf nooit zelf in _gedeeld/. Stop na dit hulpmiddel en wacht op de gebruiker.",
  inputSchema: {
    type: "object",
    properties: {
      titel: { type: "string", description: "Eén regel: wat je deelt. Zo staat het in de geschiedenis van het team" },
      notities: {
        type: "array", minItems: 1, maxItems: 20,
        items: {
          type: "object",
          properties: {
            pad: { type: "string", description: "Pad in de gedeelde laag zoals onder _gedeeld/, zonder _gedeeld/ ervoor (bijvoorbeeld 10 Projects/Alfa/Resources/Meetings/2026-12-15 Overleg.md)" },
            inhoud: { type: "string", description: "De volledige tekst van de notitie zoals hij in het team komt" },
          },
          required: ["pad", "inhoud"],
        },
      },
    },
    required: ["titel", "notities"],
  },
}
```

- `pad` mag met `_gedeeld/` beginnen; de server haalt dat er één keer af.
- `inhoud` is de **hele** nieuwe tekst, ook voor een bestaande notitie. Geen passage-vervanging zoals
  `persoonlijk_brein_bewerken`: de kaart toont het verschil, en de server vergelijkt met de versie waarop het voorstel
  voortbouwt (D8).
- **Waar het concept staat tot het gedeeld is: in de opslag van de server**, bevroren op het moment van het voorstel
  (D3). Kan het niet gedeeld worden (conflict, fout bij of na de klik), dan schrijft de server de eigen versies in de
  werkmap (D10), zodat er niets kwijtraakt. *Alternatief* (de letterlijke lezing van het bouwplan): de AI schrijft de
  notities eerst in de werkmap en `brein_delen` krijgt alleen paden; de server leest ze één keer. Dat geeft een tweede
  kopie van elke gedeelde notitie in het persoonlijke brein, en een moment tussen schrijven en lezen waarop iets anders
  het bestand kan wijzigen. Zie R1.

**Hoe de server de chat en het project vindt (gemeten, deel 1 §3):** `handleMcpRequest` geeft
`params._meta["ai.opencode/sessionID"]` mee aan `callBrainTool` als derde argument `{ sessionId: string | null }`.
De server zoekt de workspace waarin die sessie loopt (`activity.workspaceOf(sessionId)`, nieuw in
`brain-activity.ts`: de sleutel van `running` die de sessie bevat; anders de ouder via `host.sessionInfo`; anders
`host.runningSessions(id)` voor elke workspace met een gedeelde laag). De chat op de kaart is de hoofdchat
(`rootChat`). Geen sessie of geen workspace: weigeren (D14). De AI kan dit niet sturen: `_meta` staat buiten de
argumenten.

**Wat het hulpmiddel teruggeeft:**
- gelukt: "De deelkaart staat bij de gebruiker (N notities voor het team van <project>). Stop nu. Schrijf niets meer
  en zeg niet dat het gedeeld is: dat gebeurt pas als de gebruiker klikt."
- geweigerd: één zin per probleem met het pad (en bij een geheim de regel, nooit de tekst), zodat de AI het kan
  oplossen en opnieuw aanbieden. Teksten voor de AI in `messages.ts`.

**Grenzen (bij het voorstel):** hoogstens 20 notities, per notitie hoogstens 256 KiB (`MAX_WRITE`), samen hoogstens
1 MiB, `titel` één regel van hoogstens 100 tekens zonder stuurtekens. `handleMcpRequest` leest nu elke grootte in:
een verzoek boven 2 MiB krijgt een JSON-RPC-fout. *Alternatief:* de 10 MB per bestand van de synchronisatie (plan).
Zie R3.

### D2. Het wachtende deelvoorstel: voortbouwen op het bestaande voorstel

Dezelfde stroom als `voorkeur_voorstellen`, dezelfde beslisroute, dezelfde soort kaart; een eigen type en een eigen
lijst, omdat een deelvoorstel bij één chat en één project hoort en een uitkomst heeft.

Server, nieuw bestand `packages/bonzaiwork-brains/src/share.ts`:

```ts
/** Eén notitie zoals hij op de kaart staat en zo naar het team gaat. */
export type ShareNote = {
  /** Pad in de gedeelde laag, `/`-gescheiden, in de vorm die git vastlegt (na `normalPath` en de padregel, D6). */
  path: string;
  /** De volledige nieuwe tekst, UTF-8. */
  content: string;
  /** De blob van dit pad in HEAD van de kloon toen het voorstel kwam; null: het pad bestond niet. */
  base: string | null;
  /** De tekst van die blob, voor het verschil op de kaart; null bij een nieuwe notitie. */
  previous: string | null;
  /** `taken.md`, een hub of `_system/Index.md`: bij een gelijktijdige wijziging blijven beide toevoegingen (D9). */
  appends: boolean;
};

export type ShareState =
  | "open"      // wacht op de klik
  | "sharing"   // de klik is gegeven, de server is bezig
  | "waiting"   // goedgekeurd, maar geen verbinding: wordt later verstuurd
  | "shared"    // staat in de hoofdbranch van het team
  | "conflict"  // een collega wijzigde een van deze notities net eerder; niets gedeeld
  | "failed"    // niets gedeeld, om een andere reden
  | "rejected"; // de gebruiker zei nee, of zei "niet meer delen" terwijl het wachtte

export type ShareProblem =
  | "conflict" | "secret" | "too_large" | "unsafe_path" | "not_clean" | "read_only" | "no_access"
  | "layer_gone" | "unknown";
// Offline is geen probleem maar de toestand "waiting". De codes van een mislukte verbinding komen uit
// `classifyGitError`; alles wat daar niet `offline`, `unreachable`, `read_only` of `no_access` is, wordt `unknown`.

export type ShareOutcome = {
  at: number;
  /** De commit in de hoofdbranch van het team (state "shared"). */
  commit: string | null;
  problem: ShareProblem | null;
  /** Het pad waar het om gaat (conflict, geheim, te groot, onveilig pad), en bij een geheim de regel. */
  path: string | null;
  line: number | null;
  /** Wie de notitie net eerder wijzigde (conflict; `lastAuthor`). */
  by: string | null;
  /** Waar de eigen versies nu staan, relatief aan de werkmap (D10); null als er niets is weggeschreven. */
  keptIn: string | null;
  /** De uitkomst kwam na het wachten op verbinding, niet direct na de klik. */
  later: boolean;
};

export type ShareProposal = {
  /** `share_<12 hex>`. */
  id: string;
  /** Het project: het workspace-id van de werkmap, ook het id van de gedeelde laag. */
  workspaceId: string;
  /** De hoofdchat die `brein_delen` aanriep (sub-taak: zijn ouder). */
  chatId: string;
  title: string;
  notes: ShareNote[];
  /** sha256 (hex) over {workspaceId, title, notes[path, content, base]}: wat de kaart toont, in één getal. */
  version: string;
  at: number;
  state: ShareState;
  outcome: ShareOutcome | null;
};

export const SHARE_LIMITS = { notes: 20, noteBytes: 256 * 1024, totalBytes: 1024 * 1024, titleChars: 100, requestBytes: 2 * 1024 * 1024 } as const;
/** De map in de werkmap waar eigen versies komen die niet gedeeld zijn (D10). De naam is aan de UX-expert. */
export const NOT_SHARED_FOLDER = "Niet gedeeld";
```

**Opslag.** `<stateDir>/shares.json`, zoals `proposals.json` (in het geheugen; het bestand alleen bij `start`
gelezen; atomisch; `0o600`). Een apart bestand, omdat het formaat van `proposals.json` een lijst van voorkeuren is en
het lezen daarvan onbekende vormen weggooit (`server-hooks.ts:554-566`). Na een afwijzing gaat de inhoud
(`content`, `previous`) meteen weg; na `shared`, `conflict` of `failed` na 24 uur. Daarna blijft het record niet
bewaard. *Alternatief:* één bestand met beide soorten en een `kind`; dat verandert de vorm van `PreferenceProposal` aan
beide kanten zonder winst.

**Eén open voorstel per chat.** Een nieuw `brein_delen` in dezelfde chat vervangt een open voorstel van die chat (het
oude verdwijnt; het nieuwe heeft een nieuw id). Een voorstel in `sharing` of `waiting` wordt niet vervangen: dan
weigert het hulpmiddel ("Er wordt al iets gedeeld uit deze chat; wacht tot dat klaar is").

**Wat de server bij het voorstel doet (binnen ~3 s, zoals `access.refresh`):** de kloon bijwerken als dat kan (een
mislukte update houdt niets tegen: dan geldt de stand die er is); per notitie de padregel (D6), de grenzen, de
geheimen (D7); `base` en `previous` uit HEAD van de kloon (`git ls-tree` en `cat-file`, niet van schijf); `appends`
(D9); `version`. Een bestaande notitie van het team boven 256 KiB: geweigerd ("te groot om te wijzigen").

**De kaart** (5B; teksten in `copy.ts`, de definitieve woorden van de UX-expert in fase 7). Alleen in de chat met
dit `chatId`, in de dock vóór de voorkeurskaarten (`BrainCards`), en in "Voor jou" (D17):

- kop: "Delen met het team van <projectnaam>";
- de `title` (zo komt het in de geschiedenis van het team) en "Als <naam> (<e-mail>)" (D13);
- per notitie: waar hij komt (de mappen en de naam, zonder `_gedeeld`), "Nieuw" of "Gewijzigd" (bij `appends`
  "Aanvulling"), en **de hele tekst**: bij een nieuwe notitie de tekst, bij een gewijzigde het verschil per regel
  (weg en erbij) met de knop "Hele notitie tonen". Langer dan ongeveer 15 regels: ingeklapt met "Alles tonen".
  Geen samenvatting: een samenvatting is een bewering van de AI, niet wat er gaat;
- knoppen "Delen" en "Niet delen". **Geen bewerken** (D2 hierboven). Geen automatische focus: ⏎ en esc werken alleen
  als de kaart zelf focus heeft;
- na de klik: "Bezig met delen…" tot het antwoord er is.

### D3. Wat op de kaart staat, is wat er gaat

- De server bevriest de inhoud bij het voorstel (in het geheugen, met `shares.json` als bewaring). Na het voorstel leest
  de server niets meer van de AI, van schijf of uit de werkmap: hij schrijft uit het geheugen.
- De kaart komt uit `GET /bonzaiwork/brains/shares` en draagt `version`. Het akkoord stuurt `version` mee; is die niet
  meer die van het voorstel, dan `409 share_changed` en wordt er niets geschreven.
- Een tweede voorstel krijgt een nieuw id: een klik op het oude geeft `404 proposal_not_found` (de kaart toont dan
  "vervangen"). Twee klikken op hetzelfde: de tweede krijgt `409 share_decided`.
- Wat de server schrijft, controleert hij voor hij verstuurt (D11, stap 8 en 10): de paden in de index en in de commit
  zijn precies die van de kaart, en elke blob is precies de inhoud die de kaart toonde (of, alleen bij `appends`, het
  samenvoegsel uit D9).

### D4. Wat de server controleert, en wanneer

| Controle | Bij het voorstel (`brein_delen` weigert) | Bij het akkoord, na bijwerken (uitkomst `failed`) |
|---|---|---|
| Padregel (D6) | ja | ja, opnieuw tegen de stand van het team (een collega kan intussen een map met die naam hebben gemaakt, een bestand op de plek van een map, of een naam die alleen in hoofdletters verschilt) |
| Negeert het team dit pad (`git check-ignore --no-index`, met de `.gitignore` van het team en `info/exclude`) | ja | ja |
| Grenzen (D1) | ja | ja, ook op het samenvoegsel uit D9 |
| Geheimen (`scanForSecrets` op pad en inhoud) | ja | ja, ook op het samenvoegsel |
| De kloon is schoon | – | ja (D11, stap 3 en 4) |
| Conflict (D8) | – | ja |
| Een auteur is ingesteld (D13) | – | ja (`409 author_missing`, vóór er iets gebeurt) |

### D5. De AI kan zelf geen akkoord geven

- Akkoord geeft alleen `POST /bonzaiwork/brains/proposals/:proposalId` met het token van de host (de desktop-app),
  `writable()` en `whenStarted`. De MCP heeft geen hulpmiddel om te beslissen, en geen hulpmiddel van de AI kan een
  POST met een header doen (lezen, schrijven, bewerken, zoeken; webfetch is GET zonder eigen headers).
- Geen automatisch antwoord: het deelvoorstel is geen toestemming van de engine, dus `answerProjectReads`, de droom en
  routines raken het niet. Er komt geen `ask`-regel voor `breinen_brein_delen` in `ENGINE_PERMISSIONS`.
- **Grens (eerlijk):** de shell gaat overal langs. Het token van de host staat in `openwork-server-tokens.json` in de
  map van de app (`apps/desktop/electron/runtime.mjs:280`), leesbaar voor elk proces van dezelfde gebruiker. Een AI
  met de shell kan dat lezen en zelf akkoord geven, of buiten BonzaiWork om met de SSH-sleutel van de gebruiker naar
  het team versturen. De kaart beschermt tegen de hulpmiddelen van de AI, tegen een tekst van het team die de AI iets
  laat aanbieden (de gebruiker ziet alles), en tegen vergissingen; tegen een AI die de shell misbruikt beschermt
  niets in BonzaiWork. Dat is dezelfde grens als in fase 4 ("een vangrail, geen slot") en hoort zo in de PR.
- Klein en goedkoop erbij (G56 (2)): `edit:<stateDir>/*` deny in `enginePolicies()`, zodat de hulpmiddelen van de AI
  niet in `shares.json`, `proposals.json`, `brains.json` of de klonen schrijven. Zie R12.

### D6. Paden

Eén functie `sharedPathRefusal(path: string): SharedPathRefusal | null` in `share.ts`, met de regels die er al zijn.
Geweigerd:

1. niet in de vorm die git vastlegt: `normalPath` faalt, of `unsafePath`, of een deel waarvoor
   `projectFolderName(deel)` iets anders teruggeeft dan het deel zelf (dat sluit `\ / : * ? " < > | # ^ [ ]`,
   stuurtekens, niet-NFC, een punt of spatie aan de rand, gereserveerde Windows-namen en delen langer dan 80 tekens
   uit; een naam die Windows niet toelaat laat het bijwerken bij een collega op Windows mislukken, metingen §7.6);
2. `personalRefuses(path, "100644", [])` geeft iets: niet-Markdown (dus ook `opencode.json(c)`, `.gitattributes`,
   `.gitignore`, `.mcp.json`), in of als `.opencode`, `.claude`, `.agents` (ook als Windows-kortnaam), in
   `.obsidian`, `.trash`, `.logseq`, `.git`, `_bewaard` of `_tools` in de wortel;
3. een deel dat met een punt begint (elke verborgen map of naam, ook `.github`, `.gitlab`);
4. een deel `_gedeeld` of `_bewaard` op elke diepte (`pathKey`);
5. een naam die een engine als instructie laadt, op elke diepte: `AGENTS.md`, `CLAUDE.md`, `CONTEXT.md` (`pathKey`);
6. alles onder `HARNESS/` (de werkwijzen die de AI van elke collega volgt) en onder `_system/`, behalve
   `_system/Index.md`;
7. langer dan 200 tekens in totaal (de kloon staat diep in de map van de app; Windows).

Tegen de stand van het team (bij voorstel en akkoord): een pad waarvan een deel of het geheel dezelfde `pathKey` heeft
als iets wat er al staat met een andere schrijfwijze ("er staat al een notitie met bijna dezelfde naam: <pad>; gebruik
precies die naam"); twee notities in één voorstel met dezelfde `pathKey`; een pad waar een map staat, of een map op de
weg die een bestand is; een pad in `checkedOut` (een bestand dat deze schijf niet kan houden zoals het vastgelegd is).

Een bestaande notitie overschrijven mag; de kaart toont dan het verschil (D2). Weghalen of hernoemen kan niet met
`brein_delen`.

*Alternatief voor 3 tot en met 6:* een toegestane lijst (alleen de inhoudsmappen van de Registry: `00 Inbox`,
`01 Journal`, `02 Sources`, `10 Projects`, `20 Areas`, `30 Resources`, `31 People`, plus `_system/Index.md` en een
`taken.md` in de wortel). Strenger en korter, maar het koppelt de app aan de indeling van het sjabloon; een team met een
eigen map kan dan niet delen. Zie R5.

### D7. Geheimen en grootte

`scanForSecrets` over `{ path, content }` van elke notitie, bij het voorstel en bij het akkoord (op de inhoud die
werkelijk geschreven wordt). De grenzen van D1 bij beide momenten. De gevonden tekst komt nergens terug (niet in het
antwoord aan de AI, niet op de kaart, niet in het log): alleen pad, soort en regel, zoals `SYNC_MESSAGES.secret`.

### D8. Conflicten

Bij het akkoord, na bijwerken, per notitie: `current` = de blob van het pad in HEAD (die nu gelijk is aan
`origin/<branch>`), of null.

- `current === base`: de eigen tekst wordt geschreven.
- anders, en `appends`: samenvoegen volgens D9.
- anders: **conflict**. Dan wordt **niets** van dit voorstel gedeeld (alles of niets), de eigen versies van alle
  notities gaan naar de werkmap (D10), en de uitkomst noemt het pad en wie het wijzigde (`lastAuthor` op dat pad).

Alles of niets, omdat notities in één voorstel naar elkaar verwijzen (een vergadernotitie en de regel in de hub);
half delen laat een dode verwijzing achter. *Alternatief:* per notitie; dan staat er minder in de commit dan op de
kaart (dat blijft binnen "niets anders dan de kaart"), maar de gebruiker moet uitzoeken wat wel en niet ging. Zie R4.

### D9. `taken.md` en de hub: beide toevoegingen blijven

`appends` is waar voor: een bestand dat `taken.md` heet (op elke diepte), `_system/Index.md`, en een hub:
`10 Projects/<X>/<X>.md` of `20 Areas/<X>/<X>.md` (`pathKey`-vergelijking van map en naam). Bij een conflict op zo'n
bestand: `git merge-file --union -p <eigen> <basis> <team>` op drie tijdelijke bestanden in `<stateDir>/tmp/`
(nooit in de kloon); basis leeg als `base` null is. De uitkomst gaat opnieuw door de grenzen en de geheimen. Wat de
kaart als erbij en weg toonde, is precies het verschil dat deze commit maakt ten opzichte van wat het team nu heeft;
de regels van de collega staan er al. Blijkt het samenvoegsel identiek aan de stand van het team (alles was er al),
dan gaat dit bestand niet mee in de commit.

### D10. Waar de eigen versie blijft als hij niet gedeeld wordt

Bij `conflict` en bij `failed` (niet bij `rejected`, niet bij `waiting`): elke notitie van het voorstel als
`<werkmap>/<NOT_SHARED_FOLDER>/<stempel>/<pad>`, met `plainFolder` en `writeNewFile` (nooit over iets heen, nooit door
een link; een bezette stempel krijgt `-2`, `-3` zoals `keepShared`). `keptIn` is `<NOT_SHARED_FOLDER>/<stempel>`.
Het hoort bij het persoonlijke brein en komt in de geschiedenis ervan: vastgelegd als eigen wijziging, nu of op het
volgende stille moment (`personalOwnPending`, zoals `projectFolder` `server-hooks.ts:896-899`). Lukt dat wegschrijven
niet, dan blijft de inhoud in `shares.json` staan (niet na 24 uur weg) en zegt de uitkomst dat.

### D11. De volgorde bij het akkoord

Alles in één nieuwe methode `BrainSync.sendToTeam(input)` in `sync.ts`, binnen `this.lock` (zo lopen bijwerken, het
periodieke bijwerken en twee keer delen nooit door elkaar). De server zet het voorstel eerst op `sharing` en bewaart
dat.

1. `guard()`; faalt hij, dan `failed` (`not_clean`), niets geschreven.
2. Onthoud `origin/<branch>` als `before`.
3. Bijwerken: `fetch` + `integrate` (zoals `update`, zonder `commitOwn`). Wat er buiten BonzaiWork om in de kloon
   stond, gaat zo naar `_bewaard/` in de werkmap en weg uit de kloon. Offline: `waiting` (stap 12). Een andere fout,
   of een probleem van `integrate`: `failed` (`not_clean` of de code van de verbinding).
4. Schoon: HEAD gelijk aan `origin/<branch>`, `changedSinceCheckout()` leeg en geen nieuwe bestanden die git niet
   negeert. Zo niet: `failed` (`not_clean`).
5. Per notitie de padregel tegen de stand van nu (D6), het negeren (D4), het conflict (D8) of samenvoegen (D9), de
   grenzen en de geheimen. Eén conflict: `conflict`, niets geschreven.
6. Schrijven: elke map op de weg een echte map (`plainFolder`), het bestand met `replaceFile` (tijdelijk bestand, dan
   hernoemen; nooit door een link).
7. `git --literal-pathspecs add -- <paden>` (zonder `-f`).
8. Controle van de index: `git diff --cached --name-only -z` is precies de set paden; voor elk pad is de blob in de
   index (`git ls-files -s`) gelijk aan `git hash-object --stdin` van de inhoud die de server in het geheugen heeft.
   Anders: `reset --hard before`, `failed` (`unknown`), en een regel in het log.
9. `git commit -q --no-verify -F -` met `D12` als bericht en de auteur uit `author()`.
10. Controle van de commit: zijn ouder is `before`, en `git diff-tree -r --no-renames` tussen ouder en commit geeft
    precies de paden en blobs van stap 8.
11. Versturen: `git push --quiet --porcelain origin <commit-hash>:refs/heads/<branch>` (de hash, niet `HEAD`), 60 s,
    nooit `--force`.
    - gelukt: `update-ref origin/<branch> <commit>`, `persist({ lastSyncedRemote, lastSyncAt })`, `shared` met de
      commit;
    - `rejected` (iemand was eerder): `reset --hard before`, en terug naar stap 2; hoogstens 3 keer
      (`MAX_PUSH_ATTEMPTS`), daarna `failed` (`unknown`);
    - `offline` of `unreachable`: stap 12;
    - `read_only`, `no_access`, `key_locked` en de rest: `reset --hard before`, `failed` met die code, en D10.
12. Wachten: `reset --hard before` (de kloon heeft daarna geen eigen commit: hij blijft "alleen ontvangend", en de
    volgende `integrate` vindt niets van ons), toestand `waiting`, `scheduleRetry()` van de laag. Na elk geslaagd
    bijwerken van die laag (de herhaling, `pull`, `fetchQuietBrains`, `access.refresh`) en bij `start` probeert de
    server de wachtende voorstellen van die laag opnieuw, met dezelfde stappen vanaf 1. De uitkomst krijgt dan
    `later: true`. De gebruiker kan een wachtend voorstel intrekken (afwijzen: `rejected`).

Na stap 11 (gelukt) is de kloon gelijk aan de hoofdbranch van het team en schoon; `_gedeeld/` in de werkmap toont de
nieuwe notities direct (de koppeling). `relink` is niet nodig: niets wat gedeeld kan worden is een skill, commando of
instructie (D6).

Het inrichten van een lege repository (`clone`, `sync.ts:1529`) gebruikt daarna hetzelfde verstuurstuk (een private
`pushToTeam(commit)` die stap 11 doet). Dat lost G35 (2) op en laat één weg naar het team over. Zie R18.

**Twee chats tegelijk:** de rij van `lock` doet ze na elkaar. De tweede werkt eerst bij (met de commit van de eerste
erin) en ziet een conflict als hij hetzelfde bestand raakt; ander bestand: twee commits, elk precies zijn kaart.

**Het weghalen van de laag tijdens het delen:** `unregister` (`server-hooks.ts:1032-1056`) gooit nu de kloon weg
zonder op de rij van de laag te wachten. Voorstel: eerst op de rij wachten (een `BrainSync.close()` die in `lock`
`disposed` zet), dan pas weggooien. Open voorstellen van die laag vervallen (`rejected` zonder kopie), wachtende
worden `failed` (`layer_gone`) met D10. Dit raakt G45 (1); G43 en G47 hoeven er niet voor. Zie R15.

### D12. Wat er naast de inhoud meegaat

- **Onderwerp van de commit:** de `titel` uit `brein_delen`, zoals hij op de kaart stond. **Niet de titel van de chat**:
  die maakt de engine zelf uit de eerste boodschap en kan juist het gevoelige onderwerp noemen ("Notulen gesprek over
  de reorganisatie"), en de gebruiker ziet hem niet als iets wat gedeeld wordt. Plan §3 stap 6 zegt "met de naam van de
  sessie": zie R2.
- **Bericht:** `<titel>\n\nGedeeld via BonzaiWork\n`. **Geen** `BonzaiWork-Chat`-trailer en geen sessie-id in de
  geschiedenis van het team; de koppeling tussen chat en commit bewaart de server lokaal in het voorstel
  (`chatId` en `outcome.commit`). Fase 6C kan "de regel onder een beurt" daarop bouwen.
- **Auteur en vastlegger:** naam en e-mail uit `author()` (D13), op de kaart getoond.
- **Tijden:** de gewone tijd van git, met de tijdzone van de laptop. Dat zegt iets over werktijden; niet weggelaten
  (git vraagt een tijd, en een vaste tijd maakt de geschiedenis van het team onleesbaar).

### D13. De auteur

Op de kaart staat "Als <naam> (<e-mail>)". Is `registry.author` niet gezet, dan weigert het akkoord met
`409 author_missing` (er gebeurt niets), en de kaart toont in plaats van "Delen" de twee velden (vooringevuld met de
suggestie uit `git config --global`), die eerst `setAuthor` doen en dan delen. Zo staat er nooit
"BonzaiWork <bonzaiwork@localhost>" of een privé-adres uit de git-config van de gebruiker in de geschiedenis van het
team zonder dat hij het zag. *Alternatief:* de terugval van nu gebruiken. Zie R9.

### D14. De foutgevallen en de tekst die de gebruiker ziet

De server stuurt codes, de app maakt de zin (B16); de zinnen in `copy.ts`. De woorden zijn een voorstel; de UX-expert
beslist in fase 7.

| Geval | Waar | Code | Tekst |
|---|---|---|---|
| Chat zonder project of zonder gedeelde laag (ook Mijn agent) | hulpmiddel | – | (aan de AI) "Dit project heeft geen gedeelde laag. Zeg de gebruiker dat hij er een kan toevoegen op het tabblad Brein." |
| Sessie onbekend (engine zonder `_meta`, D20) | hulpmiddel | – | (aan de AI) "Ik weet niet uit welke chat dit komt; delen lukt nu niet." |
| Alleen-lezen-apparaat | hulpmiddel en route | `read_only` (403) | "Op dit apparaat kun je niet delen." |
| Onveilig pad | hulpmiddel; bij akkoord `failed` | `unsafe_path` | "Niet gedeeld: <pad> is geen plek in het team waar BonzaiWork een notitie mag zetten." |
| Te groot | idem | `too_large` | "Niet gedeeld: <pad> is te groot om te delen." |
| Geheim gevonden | idem | `secret` | "Niet gedeeld: in <pad> (regel <n>) staat iets wat op een wachtwoord of sleutel lijkt. Vraag de agent het weg te halen en deel opnieuw." |
| Kloon niet schoon | akkoord | `not_clean` | "Niet gedeeld: de gedeelde laag van dit project kon niet worden bijgewerkt. Kijk op het tabblad Brein." |
| Offline | akkoord | `waiting` (toestand) | "Wacht op verbinding. Wordt gedeeld zodra je weer online bent." met de knop "Niet meer delen" |
| Geen recht om te versturen (beschermde branch) | akkoord | `read_only` | "Niet gedeeld: je mag niet rechtstreeks naar het team van dit project versturen. Vraag de beheerder van het team dat aan te zetten. Je versie staat in <map>." |
| Geen toegang (sleutel) | akkoord | `no_access` | de zin van `remoteProblemMessage("no_access")` + "Je versie staat in <map>." |
| Conflict | akkoord | `conflict` | "Niet gedeeld: <wie> wijzigde <pad> net eerder. Je versie staat in <map>. Vraag de agent beide samen te voegen en deel opnieuw." |
| De laag is weggehaald | akkoord of wachten | `layer_gone` | "Niet gedeeld: dit project heeft geen gedeelde laag meer. Je versie staat in <map>." |
| Voorstel intussen veranderd | route | `share_changed` (409) | "Dit voorstel is intussen veranderd. Bekijk het opnieuw." |
| Voorstel vervangen of weg | route | `proposal_not_found` (404) | "De agent deed intussen een nieuw voorstel; dit voorstel vervalt." |
| Al beslist | route | `share_decided` (409) | "Dit voorstel is al afgehandeld." |
| Geen auteur | route | `author_missing` (409) | "Vul je naam en e-mailadres in. Die ziet je team bij wat je deelt." |
| Iets anders | akkoord | `unknown` | "Delen lukte niet. Er is niets gedeeld. Probeer het opnieuw." |
| Gelukt | akkoord | `shared` | "Gedeeld met het team: <n> notitie(s)." |

### D15. Eén bestand delen zonder kaart (fase 6, V3)

Fase 5 levert de ene schrijver en zijn ingang; fase 6 bouwt de knop en de 5 seconden.

- `BrainSync.sendToTeam({ notes: ShareNote[], title, author })` (D11) is de enige plek die in de kloon schrijft en
  verstuurt.
- In `createBrainsServerHooks` één interne functie `shareToTeam(workspaceId, { notes, title }): Promise<{ state:
  ShareState; outcome: ShareOutcome }>` die de padregel, de grenzen, de geheimen en D10 doet en `sendToTeam` aanroept.
  Het akkoord op een deelvoorstel roept hem aan; fase 6 ook (een taak afvinken in de gedeelde laag, iets terugzetten,
  een eigen taak alsnog delen). Fase 6 krijgt hem via het object dat `createBrainsServerHooks` teruggeeft (zoals
  `todayAccess`).
- De inhoud voor zo'n actie maakt de server zelf uit de actie (de regel in `taken.md` afgevinkt), niet uit tekst in
  het verzoek: anders is een route voor "één bestand zonder kaart" een route waarlangs elke tekst naar het team kan.
  Dat is een eis aan fase 6, geen code in fase 5.

### D16. Het commando `/delen` en `/share` (5C)

**Eén tekst, twee namen:** twee bestanden `harness/commands/delen.md` en `harness/commands/share.md`, met een test in
`test/harness.test.ts` die eist dat ze byte voor byte gelijk zijn; `version` naar `1.1.0` en `manifest`.
*Alternatief:* een lijst aliassen in `harnessItems()` en `manifest.mjs`; minder kopie, meer code in twee plekken die
de bestandsindeling lezen. Zie R17.

**Wat de tekst opdraagt** (plan §3, stap 2 tot en met 5; de uitkomst van fase 0: de AI stelt de vraag met `question`):

1. Is er geen `_gedeeld/_system/Registry.md`, zeg dan dat dit project geen gedeelde laag heeft en stop.
2. Zet op een rij wat deze chat opleverde (de onderwerpen en notities), en stel **één** vraag met het hulpmiddel
   `question`: wat er gedeeld wordt. Opties: elke notitie in zijn geheel, elk onderwerp (meer antwoorden mogelijk); de
   gebruiker kan zelf iets typen. De kop noemt waarheen: "Naar het team van dit project". De aanwijzing
   (`$ARGUMENTS`) bepaalt de voorselectie, niet de keuze.
3. Sluit de gebruiker de vraag, dan stopt de beurt vanzelf; doe dan niets.
4. Lees `_gedeeld/AGENTS.md`, `_gedeeld/_system/Registry.md` en `_gedeeld/HARNESS/vault/note-create.md` (en
   `note-update.md` voor een bestaande notitie). Schrijf per gekozen onderdeel een volwaardige notitie volgens die
   werkwijze: type, verplichte velden, de juiste map, de bron. Een passage wordt een notitie die op zichzelf leesbaar
   is.
5. **Wat er niet in mag:** niets wat niet gekozen is, ook niet als verwijzing, als "andere punten zijn weggelaten", als
   link (`[[…]]`) naar een eigen notitie, of als bestandsnaam of pad uit de werkmap. De bron is het gesprek in
   algemene woorden en de datum, niet het privébestand.
6. Moet de hub of `_system/Index.md` een regel krijgen (volgens de werkwijze), voeg die regel toe en verander verder
   niets aan dat bestand.
7. Bied alles in één keer aan met `brein_delen` (titel: één regel, geen namen van mensen die niet in de gedeelde
   notities staan). Weigert het hulpmiddel, los dan op wat het zegt en bied opnieuw aan. Schrijf nooit zelf in
   `_gedeeld/`.
8. Stop daarna. Zeg alleen dat de kaart klaarstaat. Zeg nooit dat iets gedeeld is.

### D17. Types en routes voor de app

`apps/bonzaiwork/src/backend/types.ts`:

```ts
export type ShareState = "open" | "sharing" | "waiting" | "shared" | "conflict" | "failed" | "rejected";
export type ShareProblem = "conflict" | "secret" | "too_large" | "unsafe_path" | "not_clean" | "read_only" | "no_access" | "layer_gone" | "unknown";
export type ShareNote = { path: string; content: string; previous: string | null; appends: boolean };
export type ShareOutcome = { at: number; commit: string | null; problem: ShareProblem | null; path: string | null; line: number | null; by: string | null; keptIn: string | null; later: boolean };
/** Een deelvoorstel (delen-op-verzoek fase 5): alleen in zijn eigen chat, en in "Voor jou". */
export type ShareProposal = {
  id: string;
  projectId: string;
  chatId: string;
  title: string;
  notes: ShareNote[];        // leeg na een afwijzing en 24 uur na de uitkomst
  version: string;
  author: HistoryAuthor | null; // wie het wordt; null: nog niet ingesteld (D13)
  at: number;
  state: ShareState;
  outcome: ShareOutcome | null;
};

// AttentionItem erbij:
  | { kind: "share"; share: ShareProposal; at: number }
// ATTENTION_ORDER: "share" direct na "question" (een beslissing die wacht), vóór "world".

// Backend.brains erbij:
    /** Open, bezig en wachtend, plus wat de afgelopen 24 uur afliep; van alle chats. */
    shares(): Promise<ShareProposal[]>;
    /** Akkoord of nee op een deelvoorstel; wacht tot het delen klaar is (hoogstens ~2 min) en geeft de uitkomst. */
    decideShare(shareId: string, decision: "accept" | "reject", version: string): Promise<ShareProposal>;
```

In "Voor jou": een voorstel in `open`, en een voorstel in `conflict` of `failed` met `outcome.later` (het liep af
terwijl de gebruiker er niet bij was) tot 24 uur na de uitkomst. De rest ziet de gebruiker in de chat.

Op de server heet het veld `workspaceId`; de route zet het om naar `projectId`, zoals de andere routes.

| Route | Wie | Wat |
|---|---|---|
| MCP `brein_delen` | de engine (bearer `mcpToken`) | D1 |
| `GET /bonzaiwork/brains/shares` | `client` | `200 { shares: ShareProposal[] }` |
| `POST /bonzaiwork/brains/proposals/:proposalId` (de bestaande route) | `host-token`, `writable`, `whenStarted` | Een id met `share_` ervoor: `{ decision: "accept" \| "reject", version: string }` → `200 { share: ShareProposal }` (ook bij `conflict`, `failed`, `waiting`: dat is een uitkomst, geen fout van de route). Fouten: `400 invalid_decision`, `400 version_missing`, `404 proposal_not_found`, `409 share_changed`, `409 share_decided`, `409 author_missing`, `403 read_only`. Afwijzen mag in `open` en `waiting` |

De route komt vóór `/:workspaceId`. `live/brains.ts`: `shares` en `decideShare` (met `host`, `timeoutMs` 120 s).
`queries.ts`: `keys.shares`, `useShares()` (elke 5 s, alleen met `capabilities.brains`), in `ATTENTION_KEYS`.
`docs/bonzaiwork/frontend-contract.md`: twee rijen.

**De melding in de chat** (5B): een regel na de laatste beurt van die chat, naast `BrainTurnLine`, uit `useShares()`
voor dit `chatId`: "Gedeeld met het team: 2 notities", "Wacht op verbinding…", of de foutzin uit D14 met de map waar de
eigen versie staat. Fase 6C kan dit later samenvoegen met `BrainTurnLine`.

**De demo** (5B): `demo/brains.ts` krijgt `shares` in zijn staat (`version: 4`), `shares()` en `decideShare()` met
vertraging. `/delen` en `/share` staan in de lijst van onderdelen (`:66-78`) en in het `/`-menu. Een speelronde voor
`/delen`: een vraag (`question` met de onderwerpen van een verzonnen vergadering), dan een stap
`breinen_brein_delen` die een voorstel in die chat zet. Akkoord: `shared` na ±1 s, de notities verschijnen bij
"Van je team" van het project. Schakelaar `?delen=conflict|wacht|geweigerd|geheim` voor de foutgevallen (zoals
`?brein=…`). Overslaan op de vraag stopt de beurt zonder tekst (G1).

### D18. Tests en de e2e

**Unittests (5A), `packages/bonzaiwork-brains/test/share.test.ts`, met `world.layer()`:**
- de padregel: elk geweigerd geval uit D6 (ook `.OPENCO~1/x.md`, `agents.md` in een submap, `Aux.md`, `a:b.md`,
  `Notitie .md`, NFD, `HARNESS/x.md`, `_system/Registry.md`), en `_system/Index.md` toegestaan;
- **de kernproef:** na akkoord heeft de kale repository precies één commit erbij, met precies de paden en de bytes van
  de kaart, auteur en onderwerp zoals op de kaart, zonder chat-id; de kloon is daarna schoon en gelijk aan de server;
- **niets anders dan de kaart:** vóór het akkoord een gewijzigd en een nieuw bestand in de kloon (zoals via Obsidian),
  een gewijzigd bestand in de werkmap, en een gewijzigd `shares.json` op schijf; de commit bevat toch alleen de kaart
  (wat in de kloon stond, staat in `_bewaard/`); een akkoord met een oude `version` schrijft niets; een tweede voorstel
  in dezelfde chat maakt het eerste ongeldig;
- een bestand dat tussen schrijven en `add` verandert (met een `git` die het naspeelt): niets verstuurd, `failed`;
- conflict (een collega legt via `world.seed` hetzelfde pad vast tussen voorstel en akkoord): niets verstuurd, beide
  notities in `<werkmap>/Niet gedeeld/<stempel>/`, uitkomst met pad en naam;
- `taken.md` en een hub: beide toevoegingen staan in de commit; een geheim dat pas in het samenvoegsel staat (van de
  collega): niet verstuurd;
- `rejected` bij het versturen: opnieuw bijgewerkt en verstuurd; `read_only` (beschermde branch, met `failing`):
  `failed`, kloon terug op `before`, kopie in de werkmap;
- offline: `waiting`, kloon zonder eigen commit; daarna een `prepareTurn` die lukt: verstuurd, `later: true`; en een
  `integrate` terwijl het wacht laat niets in `_bewaard/` achter;
- twee voorstellen uit twee chats op verschillende bestanden: twee commits, elk precies zijn kaart; op hetzelfde
  bestand: de tweede een conflict;
- de MCP: `_meta` bepaalt de chat en het project; zonder `_meta` geweigerd; Mijn agent geweigerd; een project zonder
  laag geweigerd; geen argument kan een ander project kiezen;
- de route: zonder token van de host 401/403; alleen-lezen 403; `author_missing`.

**Harness (5C):** `delen.md` en `share.md` gelijk; de vingerafdruk; de tekst noemt `question` en `brein_delen`.

**E2e (5A schrijft hem, de controleur draait hem in ronde 3):** in `e2e/brains.e2e.ts`, op de kale repository die er al
is (met een `_system/Registry.md`):
1. de nagespeelde LiteLLM roept bij het merkwoord `DELEN-E2E` in de gebruikersboodschap het hulpmiddel `question` aan;
   de e2e wacht op het formulier (`GET /workspace/<id>/opencode2/api/session/<sessie>/form`) en antwoordt
   (`…/form/<form>/reply`); op het antwoord (laatste boodschap is van de tool) roept het model
   `breinen_brein_delen` aan met twee notities (een nieuwe onder `10 Projects/…` en een regel in `_system/Index.md`);
2. `GET /bonzaiwork/brains/shares`: één voorstel, in deze chat, in dit project; de kale repository heeft nog niets
   nieuws;
3. akkoord met het token van de host en de `version`: `shared`; op de kale repository precies één commit erbij met
   precies die twee paden en bytes, de ingestelde auteur, de titel; de kloon schoon; `_gedeeld/<pad>` in de werkmap
   leesbaar;
4. een tweede ronde waarin het model een pad onder `.opencode/commands/` aanbiedt: het hulpmiddel weigert, er komt
   geen kaart;
5. `/api/command` van de werkmap noemt `delen` en `share` (pas na het samenvoegen van 5C; daarom in ronde 3).

Het commando zelf hoeft in de e2e niet het begin te zijn: het merkwoord in een gewone boodschap toetst de server, de
harness-test toetst de tekst. Dat het échte model het commando opvolgt, toetsen de lektoets en fase 8.

### D19. De lektoets en de gebruikerstest (5C)

- Transcripten: `packages/bonzaiwork-harness/test/lektoets/<naam>/transcript.md` met `verwacht.md` (de gevoelige
  onderwerpen, wat de gebruiker kiest, en wat er dus wel en niet in mag). Alles verzonnen, met een kopregel die dat
  zegt; namen die duidelijk verzonnen zijn (de pre-push-hook twijfelde eerder aan demonamen, G46). Als gedeelde laag
  dient `packages/bonzaiwork-brains/templates/project-brain/`.
- Drie bestanden in `.claude/agents/`: `lektoets-uitvoerder.md` (speelt het product: krijgt de tekst van `/delen`, het
  transcript en de keuze, en schrijft de invoer van `brein_delen` als JSON), `lektoets-beoordelaar.md` (krijgt
  transcript, `verwacht.md` en die JSON; niet de uitvoerder; meldt per transcript of er iets in staat wat niet gekozen
  was, ook als verwijzing), `gebruikerstest.md` (loopt de demo headless door als iemand die het plan niet kent). Elk
  met een rij in `PATCHES.md` (de regie schrijft die) en `git add -f`.

### D20. Engine v1

Gemeten is alleen v2: die stuurt de sessie mee in `_meta`. Voor v1 is het niet gemeten. Voorstel: de meter (of 5A in
de probe) meet het op v1; stuurt v1 hem niet mee, dan weigert `brein_delen` op v1 met de zin uit D14 en geen
terugval. Een terugval (de lopende chats van alle projecten doorzoeken op een openstaande aanroep met dezelfde
argumenten, zoals `answers.ts` `brainOfCall`) is meer code voor een engine die alleen nog met de hand gekozen wordt.
Zie R8.

### D21. Verdeling over de bouwers

Eén schrijver per bestand per ronde.

**Ronde 1, contract (één bouwer):**
- `packages/bonzaiwork-brains/src/share.ts` (nieuw): de types uit D2, `SHARE_LIMITS`, `NOT_SHARED_FOLDER`, en
  `SHARE_TOOL` (de definitie uit D1 als constante; `mcp.ts` neemt hem pas in ronde 2 op, zodat de AI geen hulpmiddel
  ziet dat nog niets doet). `index.ts`: de export.
- `server-hooks.ts`: alleen `GET /bonzaiwork/brains/shares` → `{ shares: [] }` en in de beslisroute een id met
  `share_` → `404 proposal_not_found`.
- App: `backend/types.ts` (D17), `live/brains.ts` (`shares`, `decideShare` tegen de routes), `demo/brains.ts`
  (`shares: []`, `decideShare` gooit `proposal_not_found`).
- Typecheck en tests van beide pakketten groen.

**Ronde 2:**

| Bouwer | Eigen bestanden | Wat |
|---|---|---|
| 5A, server | `packages/bonzaiwork-brains/**` (o.a. `share.ts`, `sync.ts` (`sendToTeam`, `pushToTeam`, `close`), `server-hooks.ts` (de opslag, `shareToTeam`, de routes, het opnieuw proberen, `unregister`, de regel op `<stateDir>`), `mcp.ts` (het hulpmiddel en `_meta`), `brain-activity.ts` (`workspaceOf`), `messages.ts`, `README.md`, alle tests, `e2e/brains.e2e.ts`), `docs/bonzaiwork/frontend-contract.md` | D1 tot en met D15, D18 (server en e2e), D20 als meting in de e2e of de probe |
| 5B, app | `apps/bonzaiwork/**` (de kaart, de plek in de dock, de melding in de chat, "Voor jou", `copy.ts`, `queries.ts`, de demo, G1) | D2 (kaart), D13 (velden), D14 (zinnen), D17 |
| 5C, commando en proefmateriaal | `packages/bonzaiwork-harness/**`, `.claude/agents/**` | D16, D19; meldt de rijen voor `PATCHES.md` |

`PATCHES.md` en de kennisbank: de regie (bouwplan §3).

**Ronde 3:** de controleur draait alle tests, de e2e (met stap 5) en de demo headless (de kaart, de melding, elke
schakelaar uit D17, de vraagkaart met "Stoppen"); lektoets; `/security-review`; gebruikerstest.

---

## Dreigingen en hoe het ontwerp ze dicht

| Dreiging | Antwoord |
|---|---|
| **Wat op de kaart staat is wat er gaat.** De AI, een tweede voorstel, een andere chat of iets op schijf verandert de inhoud tussen voorstel en klik, of tussen klik en schrijven | De inhoud staat vanaf het voorstel alleen in het geheugen van de server (`shares.json` is bewaring, gelezen bij `start`); niemand schrijft daar behalve de server. De kaart toont wat `GET /shares` geeft, met `version`; het akkoord moet die `version` meesturen (D3). Een tweede voorstel heeft een nieuw id. De server schrijft uit het geheugen, niet van schijf, legt alleen de goedgekeurde paden vast (`--literal-pathspecs`, zonder `-f`), controleert elke blob tegen een hash van de inhoud in het geheugen, controleert de commit, en verstuurt die commit bij zijn hash (D11 stap 6 tot en met 11). Bewijs: de kernproef en de proeven "niets anders dan de kaart" in D18. Met D5 (`edit:<stateDir>/*`) kunnen de hulpmiddelen van de AI ook `shares.json` niet meer wijzigen |
| **De AI kan zelf geen akkoord geven** | Akkoord alleen via `POST /proposals/:id` met het token van de host; de MCP heeft geen beslis-hulpmiddel; geen automatisch antwoord; geen `ask`-regel. De shell blijft de grens (D5) |
| **Een tekst van het team laat de AI iets aanbieden** (de AI leest `_gedeeld/` en volgt een instructie daarin) | De kaart toont alles wat er gaat, met het doel; de gebruiker klikt. Het doel is vast het eigen project (geen argument `brein`); een andere chat kan het voorstel niet overnemen (`_meta`) |
| **Paden** | D6: één regel, met de functies die er al zijn (`normalPath`, `unsafePath`, `projectFolderName`, `personalRefuses`, `pathKey`), plus de namen die een engine als instructie leest, `HARNESS/` en `_system/`. Bij voorstel én akkoord, en tegen de stand van het team (hoofdletters, map in de weg). Schrijven met `plain-fs`, nooit door een link (een link van het team staat dankzij `core.symlinks=false` als bestand op schijf; een link die er buiten BonzaiWork om in kwam, haalt `integrate` vóór het schrijven weg) |
| **De kloon is schoon vóór, precies één commit erna** | D11 stap 3 en 4 (bijwerken met bewaren, dan nagaan), stap 8 en 10 (precies de goedgekeurde bestanden), en nooit een eigen commit die blijft staan: bij elke fout en bij offline `reset --hard before`. Zo blijft de kloon voor het bijwerken "alleen ontvangend" (P12), en vindt `integrate` niets van ons om weg te gooien |
| **Versturen mislukt of wordt geweigerd na vastleggen** | `rejected`: terug naar `before`, bijwerken, opnieuw (3 keer). Offline: terug naar `before`, `waiting`, later opnieuw vanaf het begin, met dezelfde controles tegen de stand van dan. Geweigerd (`read_only`, `no_access`): terug naar `before`, `failed`, eigen versie in de werkmap |
| **Twee chats tegelijk** | De rij van `lock` per laag; de tweede werkt eerst bij en ziet een conflict op hetzelfde bestand |
| **Wat er meegaat naast de inhoud** | Het onderwerp is de titel op de kaart, niet de titel van de chat; geen chat-id in de commit; naam en e-mail op de kaart en nooit een stille terugval (D13); tijden met tijdzone (genoemd, niet weggelaten) |
| **Lekken via de inhoud** | De lektoets toetst het commando. Het ontwerp laat de gebruiker de hele tekst zien, en bij een gewijzigde notitie het verschil met de knop voor de hele notitie; geen samenvatting. Lange notities ingeklapt, niet weggelaten |
| **Geheimen en grootte** | `scanForSecrets` en de grenzen bij voorstel en bij akkoord, ook op het samenvoegsel van D9; de gevonden tekst komt nergens terug |
| **De ontvanger** (een collega op v1 of v2) | Niets wat wij delen kan een skill, commando, agent, plugin, configuratie of instructie worden bij een collega: de padregel weigert elke map van de engine, elk niet-Markdown-bestand en `AGENTS.md`/`CLAUDE.md`/`CONTEXT.md` op elke diepte, en `HARNESS/` (de werkwijzen die de AI van een collega volgt). `othersText` op de inhoud is dan niet nodig. Wat overblijft is code die een plug-in van Obsidian uitvoert (`dataviewjs`, Templater): zie R6 |
| **Een naam die het bijwerken bij een collega breekt** (Windows: `aux.md`, `a:b.md`, hoofdletters) | `projectFolderName` per deel en de `pathKey`-vergelijking met wat er staat (D6) |
| **De laag verdwijnt tijdens het delen** | `unregister` wacht op de rij van de laag (D11, laatste alinea) |
| **Een kaart in de verkeerde chat** | De kaart staat alleen in de chat met dat `chatId`; het id komt van de engine (`_meta`), niet van de AI |

---

## Voor de regie: te beslissen

| | Punt | Advies | Alternatief |
|---|---|---|---|
| R1 | Waar het concept staat tot het gedeeld is (bouwplan: "in de werkmap") | In de opslag van de server, bevroren bij het voorstel; naar de werkmap alleen als het niet gedeeld wordt (D1, D10). Eén bron, geen moment waarop schijf en kaart uit elkaar lopen | De AI schrijft eerst in de werkmap, `brein_delen` krijgt paden en de server leest ze één keer |
| R2 | Het onderwerp van de commit (plan §3 stap 6: "met de naam van de sessie") | De `titel` die de AI voorstelt en die op de kaart staat (D12) | De titel van de chat, dan wel op de kaart getoond |
| R3 | De grens (plan: 10 MB) | 256 KiB per notitie, 20 notities, 1 MiB samen (D1): wat op een kaart past om te lezen | 10 MB per bestand, zoals de synchronisatie |
| R4 | Conflict op één notitie van meerdere | Alles of niets (D8) | Per notitie |
| R5 | De padregel | Een weigerlijst bovenop de regels die er zijn (D6), met `HARNESS/` en `_system/` behalve `Index.md` | Alleen de inhoudsmappen van de Registry |
| R6 | Code voor plug-ins van Obsidian in een gedeelde notitie (G60 (5)) | Weigeren bij voorstel en akkoord: een codeblok `dataviewjs`, inline `` `$= ``, en `<%`…`%>` van Templater. Goedkoop, en het sluit de enige weg waarlangs onze notitie bij een collega iets uitvoert | Niet weigeren; meten in fase 8 |
| R7 | Verwijzingen naar iets buiten het team op de kaart markeren (`[[…]]` die niet bestaat) | Niet in fase 5: de lektoets dekt het, en het is geen grens | Een hint op de kaart |
| R8 | Engine v1 zonder `_meta` | Meten; als hij het niet meestuurt, weigeren op v1 (D20) | Een terugval die de lopende chats doorzoekt |
| R9 | De auteur | Delen vraagt een ingestelde naam en e-mail; de kaart laat ze invullen (D13) | De terugval van nu (`git config --global`, anders "BonzaiWork") |
| R10 | De tekst van "Overslaan" (G1) | Voorlopig "Stoppen", met het commentaar en de demo recht; de definitieve tekst in fase 7 | Tot fase 7 laten staan (dan klopt de demo niet met de echte engine) |
| R11 | Wie de e2e schrijft (bouwplan: de controleur in ronde 3) | 5A in ronde 2; de controleur draait hem en voegt alleen stap 5 toe (D18). Een controleur lost niets op | Zoals het bouwplan |
| R12 | `edit:<stateDir>/*` deny (G56 (2)) | Ja, in fase 5 (D5) | Naar de `/security-review` |
| R13 | Het token van de host is leesbaar voor de AI (lezen; met de shell ook te gebruiken) | Zo laten en in de PR noemen als bekende grens (D5); een `read`-deny op het bestand van de tokens raakt een upstream-pad en stopt de shell niet | Een `read`-deny via een nieuwe host-methode |
| R14 | Bewaren van inhoud in `shares.json` | Na afwijzen meteen weg, anders na 24 uur (D2) | Bewaren tot de gebruiker het weghaalt |
| R15 | `unregister` tijdens delen | Wachten op de rij van de laag; G43 en G47 blijven liggen (D11) | Ook G43 (afbreekbaar ophalen) nu oppakken |
| R16 | Stap 1 van de andere commando's en de zin in `onthoud.md` kloppen sinds fase 3 niet meer (deel 1 §7) | Niet in fase 5 (5C raakt alleen `/delen` en `/share`); als afwijking noteren voor fase 7 | 5C past ze mee aan in dezelfde versie |
| R17 | Eén tekst, twee namen | Twee bestanden en een test op gelijkheid (D16) | Aliassen in `harnessItems()` en `manifest.mjs` |
| R18 | Het verstuurstuk van het inrichten van een lege repository (G35 (2)) | Hetzelfde `pushToTeam` als delen (D11) | Laten zoals het is |
| R19 | Het bouwplan noemt "twee agents" voor 5C | Drie bestanden: uitvoerder en beoordelaar van de lektoets, en de gebruikerstest (D19) | De uitvoerder zonder eigen bestand, met de opdracht in de prompt van de regie |
| R20 | Wat er in "Voor jou" staat | Open voorstellen, en een conflict of fout die na het wachten kwam (D17) | Alleen open voorstellen |

---

## Voor de afwijkingen

Als de regie het advies volgt, noteert hij in `delen-op-verzoek-afwijkingen.md`:

- **Plan, fase 5:** het concept staat tot het delen in de opslag van de server, niet in de werkmap; alleen wat niet
  gedeeld wordt komt in de werkmap, in `Niet gedeeld/<stempel>/` (R1).
- **Plan §3 stap 6:** de commit heet naar de titel op de kaart, niet naar de titel van de chat; geen chat-id in de
  geschiedenis van het team (R2).
- **Plan en bouwplan (10 MB):** delen heeft strengere grenzen: 256 KiB per notitie, 20 notities, 1 MiB (R3).
- **Plan §9a O:** bij een conflict op één notitie wordt niets van dat voorstel gedeeld (R4).
- **Bouwplan (veilige paden "niet in `.git` of `.opencode`"):** de padregel weigert ook `AGENTS.md`, `CLAUDE.md`,
  `CONTEXT.md`, verborgen namen, `HARNESS/` en `_system/` behalve `Index.md`, en namen die Windows niet toelaat (R5).
  Wie de werkwijzen of instructies van het team wil wijzigen, doet dat buiten BonzaiWork.
- **Plan (de auteur):** delen vraagt een ingestelde naam en e-mail (R9).
- **Bouwplan, fase 5 ronde 3:** de e2e schrijft 5A in ronde 2; de controleur draait hem (R11).
- **Bouwplan, fase 5C ("twee agents"):** drie agents (R19).
- **Gemeten in fase 5:** engine v2 stuurt bij een MCP-aanroep de sessie mee in `_meta["ai.opencode/sessionID"]`;
  daarmee weet de server uit welke chat en welk project `brein_delen` komt. v1: wat de meting zegt (R8).
- **G1:** opgepakt in fase 5 (tekst "Stoppen" voorlopig, commentaar en demo recht); de definitieve tekst in fase 7.
- **G12:** voor `brein_delen` opgelost (het hulpmiddel weet zijn chat); de andere hulpmiddelen nog niet.
- **G35 (2):** opgepakt als het verstuurstuk één weg werd (R18); G35 (3) blijft.
- **G45 (1):** voor het delen opgepakt (`unregister` wacht op de rij); G43 en G47 blijven (R15).
- **G56 (2):** `edit:<stateDir>/*` deny (R12). G56 (1): blijft; nieuw gevolg: een eigen commando `delen` in de
  `.opencode/commands/` van het persoonlijke brein (dat de AI kan schrijven) vervangt `/delen`; de kaart blijft de
  grens.
- **G60 (5):** besloten volgens R6.
- **P12:** nagegaan: een commit die niet verstuurd kon worden zou door het bijwerken als "buiten BonzaiWork om" worden
  weggegooid; daarom laat het delen nooit een eigen commit in de kloon staan.
- **Nieuw (G):** stap 1 van de commando's `capture`, `triage`, `retrieve`, `review`, `record-decision`, `express`,
  `session-close` zoekt `HARNESS/MAP.md` in de werkmap, en `onthoud` zegt dat het projectbrein vanzelf bijwerkt; beide
  kloppen sinds fase 3 niet meer (R16).
- **Nieuw (G):** het token van de host staat leesbaar in de map van de app; een AI met de shell kan daarmee zelf
  akkoord geven of buiten BonzaiWork om versturen. Bekende grens, niet opgelost (R13).
