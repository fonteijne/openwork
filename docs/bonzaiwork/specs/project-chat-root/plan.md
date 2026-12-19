# Projectchats starten in de root van My agent: plan

Hoe de [specificatie](spec.md) gebouwd en bewezen wordt. **Voorstel, niet uitgebracht**: prototype achter de vlag
`bonzaiworkRootChats` (uit), ter beoordeling in een draft-PR; geen release.

## 1. Uitgangspunten

- **Bestaand patroon.** OpenWork scheidt al het *thuis* van een chat (`opencode_v2_session_homes`, `openworkHomeDirectory`) van
  zijn *uitvoermap* (`location.directory`), voor chats die naar een worktree verhuizen. We gebruiken dat, en bouwen geen tweede
  eigenaarschap.
- **De server beslist, niet de frontend.** De app stuurt al `location: { directory }` mee; de server overschrijft dat nu en doet
  het straks via een haak. De app verandert alleen waar een pad in de tekst van een bijlage staat (§3.8).
- **Zo weinig mogelijk upstream.** Logica staat in `packages/bonzaiwork-brains`. In upstreambestanden komt alleen het aanhaakpunt:
  `apps/server/src/server.ts` (al gepatcht) en `managed-opencode-v2.ts` (al gepatcht), met types in `downstream-hooks.ts` (ons eigen bestand).
- **Native waar het kan.** Instructie-ingangen, `permissions` bij het aanmaken en de eigen regels van de engine; één kleine
  engine-plugin alleen voor wat regels niet kunnen zeggen (zoeken).

## 2. Wat de vastgezette engine doet (gemeten, OpenCode 2.2.6)

Herhaalbaar met `bun scripts/bonzaiwork/spikes/brains/root-first-probe.mjs` (stand-in model, verzonnen map; een gewijzigd antwoord
na een nieuwe engine geeft `UNEXPECTED` en exit 1). De uitkomsten staan in §8.

| # | Gemeten | Gevolg voor het ontwerp |
|---|---|---|
| M1 | `POST /api/session` accepteert een eigen `id` (`ses…`), `location`, `permissions` en `metadata`; dezelfde `id` nog eens geeft de bestaande chat terug zonder te verplaatsen. | De server kiest het id en legt het thuis vast vóór de aanvraag (FR-2). |
| M2 | Binnen de uitvoermap meldt de engine een pad relatief (ook als het model een absoluut pad gaf), erbuiten absoluut. | Regels voor "binnen de root" zijn relatief; `/*` is "buiten de root". |
| M3 | Actienamen: `read`, `edit` (ook voor `write`), `grep` en `glob` (resource is het *patroon*), `shell` (de opdracht), `external_directory`. | `read` en `edit` zijn per pad te regelen; zoeken niet. |
| M4 | De laatste passende regel wint; `deny *` met daarna `allow <pad>/*` werkt; `allow /*` laat paden buiten de root bij de eigen vraag van de engine. | De vorm van de sessieregels (§3.3). |
| M5 | Een sessieregel kan een beleidsregel van de server niet opheffen (`opencode.json` blijft dicht in het project). | Harde regels (`.git`, config, configmap) blijven gelden. |
| M6 | Zonder sessieregels in de root zijn alle bestaande beperkingen weg: Beta lezen en schrijven, `USER.md`, `HARNESS/`, `00 Inbox/` lukken. | Waarom plaatsing zonder regels niet kan. |
| M7 | `grep` en `glob` kijken niet naar `read`-regels: zonder pad vinden ze Beta en `USER.md` in de root; vanuit de projectmap zoeken ze alleen het project. | Regels volstaan niet; zie M8. |
| M8 | Een engine-plugin ziet per hulpmiddelaanroep `sessionID`, bij `grep` ook het gezochte pad (`metadata.path`), kan `input` aanpassen vóór de uitvoering en een aanvraag weigeren met een eigen melding; `session.get({ sessionID })` geeft `permissions`. Zonder `path` in de aanroep is `metadata.path` leeg: dan zoekt de engine in de uitvoermap, de root. | Zoekbeperking als plugin (§3.4); de plugin vult de standaardmap zelf in. |
| M9 | Sub-taken en forks nemen `permissions` over; een sub-taak die Beta leest wordt geweigerd. | Eén set regels beschermt ook sub-taken en forks. |
| M10 | Een fork geeft `session.forked` (niet `session.created`, `parentID` is de bron) en de fork-aanvraag negeert een meegestuurd `id`. | Het thuis van een fork volgt de bron (§3.6); het id van een fork kan niet vooraf worden vastgelegd. |
| M11 | Een instructie-ingang is een tekst of JSON (tot 256 KiB; groter wordt geweigerd) en komt als `<context key=…>` in de beurt, zonder extra gebruikersbericht. | De hub als ingang (§3.5). |
| M12 | `PATCH /api/session/:id` mag `permissions` en `metadata` wijzigen. | De proxy weigert `permissions` (§3.9). |
| M13 | De shell is onbeperkt, ook nu in de projectmap (`cat` van een ander project werkt). | BG-1; geen verandering. |
| M14 | `POST /api/session/:id/move` verplaatst een chat en legt een `location-switched`-bericht in de geschiedenis. | Niet gekozen (zie §6). |
| M15 | `GET /api/plugin` noemt per plugin `{ id, source, state: { status } }`: `active` voor een plugin die draait, `failed` met de foutmelding voor een plugin waarvan `setup` faalt, `failed` zonder `id` voor een plugin die niet te laden is. De engine blijft werken met een mislukte plugin. | Een plugin die niet laadt laat `grep` en `glob` in de root onbeperkt zonder dat iemand het merkt: de server controleert dat vóór elke plaatsing (§3.10). |
| M16 | De eerste vraag om `GET /api/plugin` voor een map die de engine nog niet gebruikt geeft een lege lijst en start de map; zo'n 300 ms later is de lijst volledig. | De controle vraagt opnieuw tot de lijst er is (§3.10). |
| M17 | Een eventstroom die opent nadat chats zijn gemaakt krijgt geen `session.created` van die chats: de engine herhaalt niets. | De lijst van geplaatste chats in de server hoeft een herstart niet te overleven (§3.6). |
| W1 | Waargenomen in de E2E, niet in de proef: na een `read` in een map voegt de engine de `AGENTS.md` van die map zelf toe als gebruikersbericht ("Loaded …"). | De instructies van het project kunnen twee keer in een chat staan (BG-6). De stand-in van de E2E herkent de vraag aan een label (`#T<n>`), niet aan "het laatste gebruikersbericht". |

## 3. Ontwerp

### 3.1 De vlag

Register `bonzaiworkRootChats` (self-hosted, uit, categorie `experience`), `pnpm features:sync` voor de Helm-bestanden,
leesbaar via `resolveReleaseFeatures` (`projectRootChats`), in de hooks `projectRootChats && !teamKnowledge`. De
desktopstart zet de vlag niet; alleen een operatorslot of een testserver zet hem aan. Op Windows geeft de haak geen plaatsing (BG-3).

### 3.2 Plaatsing van een nieuwe chat

Nieuwe haak in `DownstreamServerHooks`: `sessionPlacement?(workspace) → { directory, permissions, project } | null`. De hooks van de
breinen geven een plaatsing als de vlag werkt (zonder teamkennis, niet op Windows), het persoonlijke brein bestaat, de workspace een
directe map van `10 Projects` is (`samePath(dirname(path), join(root, PROJECTS_FOLDER))`, dezelfde controle als `projects()`; een
mapnaam met `* ? [ ] { }` telt niet, want de engine leest die als patroon) en de engine meldt dat de zoekbeperking draait (§3.10).

In `forwardOpencodeV2Request` (`POST /api/session`), alleen als de haak een plaatsing geeft:

1. kies `id = ses_…` (door de server), leg `homes.created(id, expectedHome)` vast, **vóór** de aanvraag;
2. stuur `{ …body zonder id/location/permissions/metadata, id, location: { directory: root }, permissions }`;
3. bij een fout van de engine: de aanvraag faalt zoals nu; de rij in het thuis-register is onschadelijk (het id wordt nooit hergebruikt);
4. onthoud het id in een begrensde set `placedSessions` voor de gebeurtenisafhandeling (§3.6).

Een sub-taak (aanvraag met `parentID`) wordt niet geplaatst: hij erft van zijn ouder. Geeft de haak `null` of een fout, dan blijft de
code zoals nu: `location: { directory: workspace.path }`; een fout wordt gelogd.

### 3.3 Sessieregels

Laatste wint (M4). Voor project `10 Projects/Alpha`, beide padscheidingen (BG-3):

```
read  *               deny      edit  *               deny
read  /*              allow     edit  /*              allow         paden buiten de root: eigen vraag van de engine
read  10 Projects/Alpha        allow    read 10 Projects/Alpha/*   allow    edit 10 Projects/Alpha/*   allow
read  HARNESS, HARNESS/*       allow    read _system, _system/*    allow
bonzaiwork.scope  10 Projects/Alpha   allow      (draagt de map naar de plugin; doet niets voor de engine)
```

`AGENTS.md`, `SOUL.md`, `USER.md` en `_meta/voorkeuren.md` in de root blijven voor de gewone hulpmiddelen dicht, zoals nu
(ze komen via de instructies). Schrijven in `HARNESS/` en `_system/` blijft dicht.

### 3.4 Zoekbeperking (plugin)

`packages/bonzaiwork-brains/src/engine-scope.plugin.mjs`, zonder afhankelijkheden (id `bonzaiwork.project-scope`). De engine laadt een
plugin uit een map; `project-root.ts` importeert het bestand als tekst en schrijft het bij het maken van de hooks naar
`<statusmap>/engine-plugins/project-scope/` (`server.js` en `package.json`):

- `execute.before` voor `grep` en `glob`, in een chat met `bonzaiwork.scope`: ontbreekt `path`, dan wordt het de map van het project
  (M8: zonder pad zou de engine de root zoeken).
- `permission.evaluate` voor `grep` en `glob`: een pad in de root buiten het project, `HARNESS/` of `_system/` wordt geweigerd met een
  zin die zegt waar wel gezocht mag worden. Paden worden als echte paden vergeleken, dus ook via een koppeling of `..`. Een
  `glob`-patroon met `..` of een absoluut begin wordt geweigerd. Een zoekopdracht zonder bekend pad wordt geweigerd. Paden buiten de root
  blijven bij de engine, zoals nu.
- De map komt uit `session.get({ sessionID })` (`permissions` → `bonzaiwork.scope`, gecachet per chat, hoogstens 500). Zonder die regel
  doet de plugin niets. Kan de chat niet worden gelezen, dan weigert de plugin: nooit doorlaten.

De plugin wordt geschreven en geladen als de vlag werkt **of** eerder werkte (een bestand `project-root-chats` in de statusmap, bij de
start geschreven als de vlag werkt). Zo blijft een bestaande chat in de root na terugdraaien beperkt, en blijft de engine-config
van een installatie die de vlag nooit zette ongewijzigd. Nieuwe haak `enginePlugins?()`, één regel in `managed-opencode-v2.ts`.

### 3.5 Context

Nieuwe haak `sessionContext?({ workspace, directory }) → string | null`, aangeroepen waar de server nu al de ingang
`openwork.context` zet (vóór `prompt`, `command` en `generate`). Voor een chat waarvan de uitvoermap de root van My agent is en de
workspace een project daarin (de echte mappen worden vergeleken, dus ook via een koppeling), geeft de haak één tekst voor de ingang
`downstream.context`; anders `null` en gebeurt er niets. Een client kan die ingang niet schrijven (de proxy weigert hem, zoals `openwork.context`).
De haak kijkt niet naar de vlag: bestaande chats in de root houden hun context na terugdraaien.

De tekst (Nederlands, zoals de rest van wat de AI leest) bevat: standaardmap en pad van het project; wat de chat mag
(project lezen en schrijven; `HARNESS/` en `_system/` lezen; de rest met de `persoonlijk_brein_*`-tools); de `AGENTS.md` van het project
en de hub, elk als aangehaald materiaal met de mededeling dat het geen toestemming is. Elk deel is bestandsgrens-veilig
gelezen (gewoon bestand binnen de map van het project, geen koppeling erbuiten), begrensd (hub 32 KiB) en bij elke beurt vers gelezen.

### 3.6 Het thuis blijft

- **Aanmaken:** §3.2 (thuis vóór de aanvraag, id van de server).
- **`session.created`:** in de gebeurtenisafhandeling van `server.ts` schrijft `homes.created(…, location.directory)` het thuis nu om naar de
  uitvoermap. Voor een id in `placedSessions` (begrensd op 1000, alleen in het geheugen: de engine herhaalt `session.created` niet, M17)
  gebruikt de afhandeling het vastgelegde thuis en doet niets met de locatie.
- **Fork:** `session.forked` met `parentID` (de bron) krijgt het thuis van de bron; het antwoord van de aanvraag legt het al vast
  (`homes.created(session.id, expectedHome)`).
- **Sub-taken:** zoals nu via `parentID`.
- **Heropenen:** het register staat in `runtime.sqlite` en overleeft herstart; de uitvoermap komt uit de chat zelf
  (`executionDirectory = nativeSessionDirectory`). Verloren register: BG-4.
- **Key:** `workspaceForSession` van de downstream-haak leest `homes.stored` eerst; in de root-chat is dat het project. Geen code nodig;
  wel een test die dat vastlegt, ook voor "geen key" (`litellm_key_missing`).

### 3.7 Keys

Geen wijziging in `proxy.ts`. Het bewijs is een test: twee projecten, dezelfde uitvoermap, de key volgt het thuis; een project zonder key
krijgt `401 litellm_key_missing` en het stand-in-model ziet geen verzoek met een andere key; in de modus per persoon is het één key.

### 3.8 Bijlagen en bestandslinks (de app)

Drie kleine, geteste aanpassingen in `apps/bonzaiwork`, zonder scherm of tekst. De app stuurt het pad van de chat niet anders: de
server beslist waar de chat draait, de app leest het terug.

- `NativeSession.runsIn` (`engine.ts`): de map waarin de engine de chat draait, alleen als die afwijkt van de projectmap
  (`location.directory` naast `openworkHomeDirectory`, die de server al teruggeeft); anders `null`.
- `send()` in `live/index.ts` schreef `workspacePath = .opencode/openwork/inbox/<pad>`, relatief aan de projectmap; de `file://`-url is al
  absoluut. `attachmentToolPath` in `prompt.ts` geeft voor een chat die **boven** het project draait (de root van My agent) het pad vanaf
  daar (`10 Projects/Alpha/.opencode/openwork/inbox/…`), zodat een gewone `read` het vindt. Voor elke andere chat (ook een die elders
  draait) blijft het pad zoals het was.
- `projectRelativePath` in `lib/file-links.ts`: een relatief pad dat met het eigen pad van het project in My agent begint
  (`10 Projects/Alpha/…`, zoals een chat in de root het schrijft) is dat bestand in het project; een link in de chat opent dus
  hetzelfde bestand. Zonder zo'n voorvoegsel verandert er niets.

### 3.9 Sessieregels wijzigen

`PATCH /api/session/:id` met `permissions` krijgt `403 engine_permissions_managed`, zoals `engine_instructions_managed`, zodra de hooks
de regels beheren (`managesSessionRules()`: de plugin is geschreven, dus de vlag werkt of werkte). Zonder vlag en zonder eerder gebruik
verandert er niets aan `PATCH` (M12 blijft dan zoals het was).

### 3.10 Draait de plugin?

Regels sluiten `read` en `edit`; `grep` en `glob` worden alleen door de plugin beperkt (M7, M8). Een plugin die niet laadt is voor de
engine geen fout (M15). Daarom vraagt `sessionPlacement` de engine zelf, voordat hij een plaatsing geeft:
`GET /api/plugin` voor de workspace van My agent (de plek waar de chat gaat lopen), via dezelfde route als de chats van de app.

- `active` voor `bonzaiwork.project-scope`: plaatsen.
- `failed`: niet plaatsen, meteen, met de foutmelding van de engine in het log.
- Lege lijst, de plugin ontbreekt, een andere status, een fout of geen antwoord: opnieuw vragen elke 250 ms, hoogstens 5 s (M16: de
  eerste vraag voor een map geeft een lege lijst; zo'n 300 ms later is de lijst volledig). Daarna: niet plaatsen, met de laatste reden in het log.
- Een host die de engine niet kan vragen telt als "niet gemeld".

Niet plaatsen is altijd hetzelfde: de chat start in de projectmap, zoals zonder vlag. Een gewijzigde engine-pin die de lijst anders
vormt valt in de proef op (M15, M16).

## 4. Bewijs en waar het staat

### 4.1 Per acceptatiecase

E2E = `packages/bonzaiwork-brains/e2e/project-chat-root.e2e.ts` (`pnpm --filter @bonzaiwork/brains e2e:root`). Naast de code:

| AC | Echte server + vastgezette engine + stand-in | Test naast de code |
|---|---|---|
| AC-1 | E2E fase A (voor: vlag uit) en fase B (na: vlag aan) | – |
| AC-2 | E2E (eerste beurt, ingang in de context, één gebruikersbericht) | `packages/bonzaiwork-brains/test/project-root.test.ts` (inhoud, koppelingen, omvang, hekken) |
| AC-3, AC-4 | E2E (drie projecten tegelijk, bewezen gelijktijdig, key en context per verzoek) | `packages/bonzaiwork-litellm/test/proxy.test.ts` (twee projecten, één uitvoermap, de key volgt het thuis) |
| AC-5 | E2E (project zonder key, geen verzoek naar het model) | `proxy.test.ts` (geen key → 401 `litellm_key_missing`, geen verzoek naar LiteLLM, vervalste kopteksten) |
| AC-6 | E2E (lezen, schrijven, `grep`, `glob`, sub-taak, fork, beleid, personal-knowledge-tools) | `project-root.test.ts` (regels, besluiten van de plugin) |
| AC-7 | E2E (bijlage, vergadernotitie) | `apps/bonzaiwork/src/backend/live/prompt.test.ts`, `engine.test.ts` en `apps/bonzaiwork/src/lib/file-links.test.ts` (pad van de bijlage, waar een chat draait) |
| AC-8 | E2E (gebeurtenis, lijsten, herstart, fork) | `apps/server/test/opencode-v2-session-placement.test.ts` en `apps/server/test/downstream-hooks.test.ts` (nagespeelde engine) |
| AC-9, AC-10 | E2E (bestaande chat, vlag uit, na terugdraaien, `PATCH`) | `project-root.test.ts` (haak geeft `null` zonder vlag en met teamkennis; de plugin blijft geladen), `opencode-v2-session-placement.test.ts` (zonder plaatsing hetzelfde als eerst) |
| AC-11 | E2E (modus per persoon) | `proxy.test.ts` |
| AC-12 | E2E (geen waarschuwing in het log) | `project-root.test.ts` (zeven niet-draaiend-gevallen, de lege eerste lijst, de plugin die niet te schrijven is), de proef (M15, M16), de mutatie in §8.4 |

### 4.2 Waarom niet in `evals/`

`.opencode/skills/write-a-spec` zet bewijs in `evals/proofs` en server-regels in een test naast de code. Hier zit de verandering in de
server en de engine, zonder scherm; de bruikbare "wereld" is een echte server met de echte engine. `@openwork/testkit` heeft
alleen oppervlakken voor de OpenWork-app (`seed.appWeb`, `seed.desktop`) en Den; er is geen Bonzai-oppervlak
(`apps/bonzaiwork`). Een `evals`-proef zou de verkeerde app bewijzen. De bestaande Bonzai-baan voor dit soort bewijs is
`packages/bonzaiwork-brains/e2e` (en `packages/bonzaiwork-litellm/e2e`): `bun`-scripts die de echte server met de
vastgezette engine en een stand-in starten, in de CI-stap "Engine end-to-end" van `.github/workflows/bonzaiwork.yml`. De nieuwe proef staat daar, als eigen stap. Het ontbrekende Bonzai-oppervlak in
de testkit is een gat voor later, niet voor deze wijziging.

### 4.3 Voor en na

De E2E start eerst een server met de vlag uit en legt de uitkomst van de twee `read`'s uit de alpha-fout letterlijk vast (de
bestandsfout van de engine), start daarna een server met de vlag aan en toont dat dezelfde twee paden, plus het sjabloon, de
inhoud geven. Elke controle schrijft één regel met het gemeten feit. Een controle die faalt laat het script falen.

### 4.4 Stand-in en echt

Bewezen met de stand-in: paden, regels, ingangen, thuis, key, uitvoer. Niet bewezen: gedrag van een echt model
(of het de ingang volgt of de werkwijzen goed uitvoert). Het eindrapport zegt dat per case.

## 5. Uitrol en terugdraaien

1. Standaard uit; geen schermen; operator of testserver zet `DEN_FEATURE_BONZAIWORK_ROOT_CHATS=true`.
2. Terugdraaien: waarde weghalen en herstarten. Nieuwe chats starten weer in de projectmap; bestaande root-chats blijven werken
   met dezelfde regels, ingang en zoekbeperking. Geen gegevens worden herschreven of verplaatst.
3. Teamkennis aan: de vlag doet niets (geen plaatsing). Windows: geen plaatsing. Plugin niet bevestigd: geen plaatsing (§3.10).
4. Niet samen met de vlag voor persoonlijke verbindingen (een aparte wijziging) uitrollen, tot is nagegaan wat project-specifieke
   toegang vanuit de gedeelde map betekent (spec BG-8).
5. Publicatie, build en alpha-uitrol vragen eerst de vrijgave van de eigenaar.

## 6. Niet gekozen

- **Chat in de projectmap maken en daarna `move` naar de root** (M14): extra gebeurtenissen en een zichtbaar bericht in de geschiedenis,
  geen manier om regels achteraf te zetten (alleen via `PATCH`, M12), en een tussenstand waarin de chat nog niet is wat hij moet zijn.
- **Het thuis in `metadata` van de chat**: een wijzigbaar label is geen bewijs; het register blijft de bron.
- **Symlinks in de projectmap naar `HARNESS` en `_system`**: schrijft in bestanden van de gebruiker en verandert het project.
- **Een `ask` op `grep` en `glob`**: elke zoekopdracht een vraag; geen verbetering voor de gebruiker.
- **Het thuis uit de uitvoermap afleiden**: dat is precies de fout die dit voorkomt (key van de root voor een project).

## 7. Upstreambestanden die dit raakt (`PATCHES.md`)

| Bestand | Wijziging |
|---|---|
| `apps/server/src/server.ts` (rij bestaat) | plaatsing bij `POST /api/session`, thuis vóór de aanvraag, `session.created`/`session.forked`-afhandeling, ingang `downstream.context`, weigering van `permissions` in `PATCH` |
| `apps/server/src/managed-opencode-v2.ts` (rij bestaat) | `downstreamEnginePlugins()` in de lijst `plugins` (één regel) |
| `apps/server/src/downstream-hooks.ts` (nieuw bestand, rij bestaat) | types en lezers voor `sessionPlacement`, `sessionContext`, `enginePlugins` |
| `packages/features/src/registry.ts` (rij bestaat) | de vlag |
| `packaging/helm/openwork-ee/values.yaml`, `values.schema.json` (rijen bestaan) | gegenereerd door `pnpm features:sync` |
| `apps/server/test/downstream-hooks.test.ts` (rij bestaat) | tests van de nagespeelde engine |
| `apps/server/test/opencode-v2-session-placement.test.ts` (nieuw bestand, nieuwe rij) | tests van de proxy met een nagespeelde engine: plaatsing, thuis vóór de aanvraag, gebeurtenissen, fork, `PATCH` |

Het aantal gepatchte upstreambestanden verandert niet; de rijen zijn bijgewerkt en de nieuwe testbestanden hebben een rij. De BonzaiWork-eigen bestanden
(`packages/bonzaiwork-*`, `apps/bonzaiwork`, `.github/workflows/bonzaiwork.yml`, `scripts/bonzaiwork`) staan niet in `PATCHES.md`.

## 8. Meetresultaten

Gemeten op 18 december 2026 in deze werkboom (macOS, Apple silicon, Bun 1.3.14), met de vastgezette engine OpenCode 2.2.6,
een stand-in voor het model en verzonnen gegevens. Niets is uitgebracht en de vlag staat uit; een review is geen goedkeuring om
hem aan te zetten. Alles hieronder is lokaal herhaalbaar met de genoemde opdracht; de uitvoer is hier samengevat.

### 8.1 De engineproef

`bun scripts/bonzaiwork/spikes/brains/root-first-probe.mjs`: **42 metingen, alle `ok`, geen `UNEXPECTED`** (M1 tot en met M17), ruim anderhalve minuut.
Dat zijn de feiten van §2. Bij een nieuwe engine-pin loopt deze proef eerst.

### 8.2 De E2E met de echte server

`pnpm --filter @bonzaiwork/brains e2e:root`: **83 controles, 0 mislukt**, zo'n minuut. De server start vier keer (A vlag uit, B vlag aan,
C herstart met vlag uit, D één key per persoon) met de echte BonzaiWork-hooks en de vastgezette engine.

Voor en na, letterlijk uit de uitvoer (de tijdelijke map van de run staat als `<tmp>`):

```
before: read HARNESS/vault/capture.md -> File not found: HARNESS/vault/capture.md The folder <tmp>/…/Mijn agent/10 Projects/Alpha/HARNESS does not exist. The nearest folder that does is <tmp>/…/Mijn agent/10 Projects/Alpha.
before: read _system/Registry.md      -> File not found: _system/Registry.md The folder <tmp>/…/10 Projects/Alpha/_system does not exist. …
after:  read HARNESS/vault/capture.md -> Read file HARNESS/vault/capture.md, lines 1-38 1: # capture — get input in, frictionless …
after:  read _system/Registry.md      -> Read file _system/Registry.md, lines 1-143 1: # Registry — vocabulary and schema …
after:  read _system/templates/Meeting.md -> Read file _system/templates/Meeting.md, lines 1-53 1: --- type: meeting …
```

Per acceptatiecase (alle geslaagd; "E2E" is het aantal controles met die case in hun naam, de rest van de 83 zijn voorbereiding en randgevallen):

| AC | Uitkomst | E2E | Unit en proef |
|---|---|---|---|
| AC-1 de alpha-fout | **geslaagd** (voor: bestandsfout; na: drie `read`'s geven inhoud) | 2 | – |
| AC-2 context | **geslaagd** (hub, instructies, pad en standaardmap als engine-ingang; één gebruikersbericht; niets van een ander project) | 4 | `project-root.test.ts` |
| AC-3 twee projecten | **geslaagd** (aparte lijsten, thuis, uitvoer; Beta opent Alpha's chat niet) | 3 | `proxy.test.ts` |
| AC-4 gelijktijdig | **geslaagd** (aantoonbaar tegelijk: de verzoeken van Alpha en Beta overlappen; elk verzoek met de eigen key en hub) | 5 | `proxy.test.ts` |
| AC-5 geen key | **geslaagd** (Gamma: 401 `litellm_key_missing`, het stand-in-model ziet geen verzoek met een andere key) | 4 | `proxy.test.ts` |
| AC-6 toegang | **geslaagd** (lezen, schrijven, `grep`, `glob`, sub-taak en zijn keys, fork, beleid, personal-knowledge-tools; shell: bekende grens BG-1 gemeten) | 27 | `project-root.test.ts` |
| AC-7 vergadering | **geslaagd** (synthetische `.vtt` leesbaar met een gewone `read`; de notitie staat één keer in `10 Projects/Alpha/Resources/Meetings/`) | 2 | `prompt.test.ts`, `engine.test.ts`, `file-links.test.ts` |
| AC-8 thuis blijft | **geslaagd** (`session.created` naar de stroom van het project, niet van My agent; lijsten; na herstart; fork) | 7 | `opencode-v2-session-placement.test.ts`, `downstream-hooks.test.ts` |
| AC-9 bestaande chats | **geslaagd** (blijft in de projectmap, geen hub-ingang, nog in de lijst) | 3 | – |
| AC-10 vlag uit | **geslaagd** (geen plugin in de engine-config zonder vlag; na terugdraaien blijven chats in de root beperkt, met ingang en key; nieuwe chat weer in de projectmap; `PATCH` met regels `403 engine_permissions_managed`) | 8 | `project-root.test.ts`, `opencode-v2-session-placement.test.ts` |
| AC-11 per persoon | **geslaagd** (alle chats met de key van de persoon, ook Gamma) | 2 | `proxy.test.ts` |
| AC-12 plugin draait niet | **geslaagd** (zie hieronder: positief in de E2E, de negatieve gevallen in unit en mutatie) | 2 | `project-root.test.ts` (7 gevallen + lege eerste lijst + niet te schrijven), proef M15, M16 |

### 8.3 Tests naast de code

| Wat | Uitkomst |
|---|---|
| `packages/bonzaiwork-brains/test/project-root.test.ts` (nieuw) | 28 tests geslaagd |
| `packages/bonzaiwork-brains`, alle tests | 665 geslaagd, 4 overgeslagen (macOS-schijf, bestaande overslagen), 0 mislukt |
| `apps/server/test/opencode-v2-session-placement.test.ts` (nieuw) | 13 geslaagd |
| `apps/server/test/downstream-hooks.test.ts` (+1 test) | 18 geslaagd |
| acht aanverwante serverbestanden (`opencode-v2-*`, `engine-v2-*`, hooks) | 63 geslaagd |
| alle 19 `opencode-v2-*` en `engine-v2-*` serverbestanden plus de hooks | 180 geslaagd, 1 mislukt buiten deze wijziging: `opencode-v2-message-paging-native.test.ts` roept `t.skip` van `node:test` aan, wat `bun test` niet kent; bestand ongewijzigd |
| `packages/bonzaiwork-litellm` (+5 tests) | 15 geslaagd |
| `apps/bonzaiwork` (vitest; +9 tests in `engine`, `prompt`, `file-links`) | 814 tests in 85 bestanden geslaagd |
| overige BonzaiWork-pakketten (`server-hooks`, `today`, `policy`, `routines`, `harness`, `feedback`) | 7, 82, 28, 4, 20, 7 geslaagd |
| typecheck | `openwork-server`, `@bonzaiwork/app`, `brains`, `litellm`, `server-hooks`, `policy`, `routines`, `today`, `feedback`, `harness`: geslaagd |
| `pnpm features:check`, `bun scripts/bonzaiwork/kennisbank.ts` | in orde (145 begrippen, 97 besluiten, 9 overzichten) |
| `scripts/bonzaiwork/check-patches.mjs` (tegen een tijdelijk afbeelding van de werkboom, niets gecommit) | geen ontbrekende of verouderde rij; 12 gepatchte upstreambestanden en 12 nieuwe: de bestaande waarschuwing "meer dan 10", het aantal gepatchte bestanden is niet gegroeid |
| bestaande e2e's met de vlag uit: `@bonzaiwork/brains e2e` (90 controles), `@bonzaiwork/litellm e2e` | geslaagd |

### 8.4 Negatieve controles (mutaties)

Een test die nooit rood wordt bewijst niets. Elk hieronder is tijdelijk in de code aangebracht, de proef is gedraaid, en de code is teruggezet
(de eindmetingen hierboven zijn van de teruggezette code):

| Mutatie | Resultaat |
|---|---|
| de gebeurtenisafhandeling schrijft `session.created` weer om naar de uitvoermap | E2E: 3 controles rood (stromen, lijsten, Gamma); unit: 3 tests rood |
| de sessieregels worden niet meegestuurd | E2E: 15 controles rood |
| de plugin wordt niet geladen | E2E: 10 controles rood |
| het besluit van de plugin (welk pad mag) is omgedraaid | 4 unit-tests rood |
| de plugin-id in de server wijkt af van wat de engine meldt | **geen enkele chat wordt in de root gezet** (35 van 83 controles rood, ze falen op "draait in de root"); het log toont "The project scope plugin is not confirmed running in the engine; this chat starts in its project's folder" en de AC-12-controle op het log wordt rood |

### 8.5 Wat niet bewezen is

- **Een echt model.** Of een model `HARNESS/vault/capture.md` nu goed leest, de hub gebruikt en de standaardmap voor uitvoer volgt, is niet
  gemeten. De stand-in doet precies wat het script zegt (OV-6).
- **Een echte LiteLLM.** Wat de proxy doet met keys is bewezen met een stand-in voor LiteLLM die elke aanvraag vastlegt.
- **De app op het scherm.** Er is geen scherm veranderd en de desktop-app is niet gestart; de app-kant is met unit-tests bewezen
  (`runsIn`, het pad van de bijlage, bestandslinks) en de server-kant met de echte server.
- **Windows** (BG-3) en **de shell** (BG-1).
- **Een andere engine-pin dan 2.2.6.** De proef (M1 tot en met M17) is het hulpmiddel daarvoor.

### 8.6 Rest-risico's

1. **De shell** blijft onbeperkt en begint nu in de root (BG-1). Een model dat `ls` of `find` zonder pad gebruikt ziet alle projecten.
2. **De plugin is de enige rem op `grep` en `glob`.** Hij steunt op de plugin-API van de engine (`tool.hook`, `permission.hook`). Een engine-pin die die
   haken wijzigt valt in de proef op (M8, M15), niet in een gebruikerschat. Vóór elke plaatsing bevestigt de engine dat de plugin draait (FR-10).
3. **Skills, commando's en MCP in de projectmap laden niet** in een chat in de root (BG-2, OV-2), en wat een chat in de root aan
   verbindingen van My agent ziet is niet nagegaan (BG-8): niet samen uitrollen met de vlag voor persoonlijke verbindingen.
4. **Een plaatsing kan tot 5 seconden wachten** als de engine de plugin niet bevestigt; daarna start de chat in de projectmap, zoals zonder vlag.
5. **De `AGENTS.md` van het project kan twee keer in een chat staan** (BG-6): dubbel, niet fout.
6. **Het thuis staat in `runtime.sqlite`** (BG-4); zonder dat record loost de engine een chat in de root op naar My agent.

## 9. Volgorde van het werk

1. Deze specificatie en dit plan.
2. De engineproef (`root-first-probe.mjs`): feiten M1 tot en met M17 vastleggen. Spreekt een feit een eis tegen, dan eerst §11 van de specificatie. (Geen feit sprak een eis tegen; M15 en M16 leidden tot een extra eis, FR-10, en een extra case, AC-12.)
3. Vlag, haken, plaatsing, regels, context (met tests naast de code).
4. Plugin en zoekbeperking (met de proef erbij).
5. Thuis (gebeurtenissen, fork, `PATCH`) en bijlagepad in de app.
6. De E2E met voor en na; daarna `typecheck`, de unit-tests, de bestaande e2e's (`@bonzaiwork/brains`, `@bonzaiwork/litellm`) en `check-patches`.
7. Eindrapport: gemeten resultaten, wat bewezen is, wat niet, rest-risico's, de staat van de diff. Gedaan: §8 en het bericht aan de eigenaar.
