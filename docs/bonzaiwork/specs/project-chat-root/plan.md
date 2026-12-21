# Projectchats starten in de root van My agent: plan

Hoe de [specificatie](spec.md) gebouwd en bewezen wordt. **Voorstel, niet uitgebracht**: prototype achter de vlag
`bonzaiworkRootChats` (uit), ter beoordeling in een draft-PR; geen release. Bijgewerkt op 19 december 2026 met de besluiten van de
eigenaar over de zeven open vragen (spec §10): geen sessieregels, geen zoekplugin, en één korte proef met een echt model (§8.7).

## 1. Uitgangspunten

- **Bestaand patroon.** OpenWork scheidt al het *thuis* van een chat (`opencode_v2_session_homes`, `openworkHomeDirectory`) van
  zijn *uitvoermap* (`location.directory`), voor chats die naar een worktree verhuizen. We gebruiken dat, en bouwen geen tweede
  eigenaarschap.
- **De server beslist, niet de frontend.** De app stuurt al `location: { directory }` mee; de server overschrijft dat nu en doet
  het straks via een haak. De app verandert alleen waar een pad in de tekst van een bijlage staat (§3.8).
- **Zo weinig mogelijk upstream.** Logica staat in `packages/bonzaiwork-brains`. In upstreambestanden komt alleen het aanhaakpunt:
  `apps/server/src/server.ts` (al gepatcht) en `managed-opencode-v2.ts` (al gepatcht), met types in `downstream-hooks.ts` (ons eigen bestand).
- **Native waar het kan.** De instructie-ingang van de engine voor de context; de harde beleidsregels van de server blijven de
  enige grens. Geen eigen regels per chat en geen engine-plugin (OV-7).

## 2. Wat de vastgezette engine doet (gemeten, OpenCode 2.2.6)

Herhaalbaar met `bun scripts/bonzaiwork/spikes/brains/root-first-probe.mjs` (stand-in model, verzonnen map; een gewijzigd antwoord
na een nieuwe engine geeft `UNEXPECTED` en exit 1). De uitkomsten staan in §8.

| # | Gemeten | Gevolg voor het ontwerp |
|---|---|---|
| M1 | `POST /api/session` accepteert een eigen `id` (`ses…`), `location`, `permissions` en `metadata`; dezelfde `id` nog eens geeft de bestaande chat terug zonder te verplaatsen. | De server kiest het id en legt het thuis vast vóór de aanvraag (FR-2). |
| M2 | Binnen de uitvoermap meldt de engine een pad relatief (ook als het model een absoluut pad gaf), erbuiten absoluut. | De absolute beleidsregels van een brein raken een chat in de root niet; daarom is hij open binnen de root (§3.3). |
| M6 | Zonder sessieregels in de root zijn alle bestaande beperkingen weg: Beta lezen en schrijven, `USER.md`, `HARNESS/`, `00 Inbox/` lukken. | Zonder regels is de root open: precies wat OV-7 wil (§3.3). Vanuit de projectmap blokkeert hetzelfde beleid wel. |
| M10 | Een fork geeft `session.forked` (niet `session.created`, `parentID` is de bron) en de fork-aanvraag negeert een meegestuurd `id`. | Het thuis van een fork volgt de bron (§3.6); het id van een fork kan niet vooraf worden vastgelegd. |
| M11 | Een instructie-ingang is een tekst of JSON (tot 256 KiB; groter wordt geweigerd) en komt als `<context key=…>` in de beurt, zonder extra gebruikersbericht. | De hub als ingang (§3.5). |
| M13 | De shell is onbeperkt, ook nu in de projectmap (`cat` van een ander project werkt). | BG-1; geen verandering. |
| M14 | `POST /api/session/:id/move` verplaatst een chat en legt een `location-switched`-bericht in de geschiedenis. | Niet gekozen (zie §6). |
| M17 | Een eventstroom die opent nadat chats zijn gemaakt krijgt geen `session.created` van die chats: de engine herhaalt niets. | De lijst van geplaatste chats in de server hoeft een herstart niet te overleven (§3.6). |
| W1 | Waargenomen in de E2E, niet in de proef: na een `read` in een map voegt de engine de `AGENTS.md` van die map zelf toe als gebruikersbericht ("Loaded …"). | De instructies van het project kunnen twee keer in een chat staan (BG-6). De stand-in van de E2E herkent de vraag aan een label (`#T<n>`), niet aan "het laatste gebruikersbericht". |

De nummers zijn behouden. M3, M4, M5, M7, M8, M9, M12, M15 en M16 (acties en regels van de engine, zoeken, plugins) zijn gemeten voor
de eerste versie van dit plan (sessieregels en zoekplugin) en na OV-7 (19 december 2026) uit dit plan en uit de proef gehaald; ze
staan in de geschiedenis van git.

## 3. Ontwerp

### 3.1 De vlag

Register `bonzaiworkRootChats` (self-hosted, uit, categorie `experience`), `pnpm features:sync` voor de Helm-bestanden,
leesbaar via `resolveReleaseFeatures` (`projectRootChats`), in de hooks `projectRootChats && !teamKnowledge`. De
desktopstart zet de vlag niet; alleen een operatorslot of een testserver zet hem aan. Op Windows geeft de haak geen plaatsing (BG-3).

### 3.2 Plaatsing van een nieuwe chat

Nieuwe haak in `DownstreamServerHooks`: `sessionPlacement?(workspace) → { directory } | null`. De hooks van de
breinen geven een plaatsing als de vlag werkt (zonder teamkennis, niet op Windows), het persoonlijke brein bestaat, de workspace een
directe map van `10 Projects` is (`samePath(dirname(path), join(root, PROJECTS_FOLDER))`, dezelfde controle als `projects()`) en
beide mappen bestaan. Er is geen vraag aan de engine meer: de plaatsing hangt alleen van de vlag, de build, het platform en de map af.

In `forwardOpencodeV2Request` (`POST /api/session`), alleen als de haak een plaatsing geeft:

1. kies `id = ses_…` (door de server), leg `homes.created(id, expectedHome)` vast, **vóór** de aanvraag;
2. stuur `{ …body zonder id/location/permissions/metadata, id, location: { directory: root } }` (geen `permissions`);
3. bij een fout van de engine: de aanvraag faalt zoals nu; de rij in het thuis-register is onschadelijk (het id wordt nooit hergebruikt);
4. onthoud het id in een begrensde set `placedSessions` voor de gebeurtenisafhandeling (§3.6).

Een sub-taak (aanvraag met `parentID`) wordt niet geplaatst: hij erft van zijn ouder. Geeft de haak `null` of een fout, dan blijft de
code zoals nu: `location: { directory: workspace.path }`; een fout wordt gelogd.

### 3.3 Geen sessieregels (OV-7)

De chat krijgt geen `permissions`. Binnen de root van My agent mag hij lezen, zoeken en schrijven (D-4, FR-5): de werkwijzen
hebben `SOUL.md`, `USER.md`, `HARNESS/`, `_system/` en `00 Inbox/` nodig, en `31 People/`, `01 Journal/` en `10 Projects/<Project>/…`
om te schrijven. De harde grenzen zijn die van de server, ongewijzigd en gemeten in de E2E: `.git`, `opencode.json` en de
configmap (gemeten in de E2E). Een client kan geen `permissions` meesturen die worden overgenomen (§3.2).
Omdat er geen regels zijn, vervallen: de plugin (`engine-scope.plugin.mjs`), de statusmap en het bestand dat zei dat de plugin
geladen moest blijven, `enginePlugins` en `managesSessionRules` in de hooks, de weigering van `permissions` in `PATCH` en de
controle van vijf seconden (`GET /api/plugin`). `managed-opencode-v2.ts` is weer onaangeroerd.

### 3.4 (vervallen)

De zoekbeperking was een engine-plugin. Besluit OV-7: `grep` en `glob` zijn niet beperkt (spec FR-6, FR-10, AC-12 vervallen).

### 3.5 Context

Nieuwe haak `sessionContext?({ workspace, directory }) → string | null`, aangeroepen waar de server nu al de ingang
`openwork.context` zet (vóór `prompt`, `command` en `generate`). Voor een chat waarvan de uitvoermap de root van My agent is en de
workspace een project daarin (de echte mappen worden vergeleken, dus ook via een koppeling), geeft de haak één tekst voor de ingang
`downstream.context`; anders `null` en gebeurt er niets. Een client kan die ingang niet schrijven (de proxy weigert hem, zoals `openwork.context`).
De haak kijkt niet naar de vlag: bestaande chats in de root houden hun context na terugdraaien.

De tekst (Nederlands, zoals de rest van wat de AI leest) bevat: standaardmap en pad van het project; wat de chat mag
(heel My agent lezen, zoeken en schrijven; waar iets hoort bepalen de werkwijzen en het Registry); de `AGENTS.md` van het project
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

### 3.9 en 3.10 (vervallen)

De weigering van `PATCH` met `permissions` en de controle of de plugin draait bestaan niet meer, omdat er geen regels en geen
plugin zijn (§3.3).

## 4. Bewijs en waar het staat

### 4.1 Per acceptatiecase

E2E = `packages/bonzaiwork-brains/e2e/project-chat-root.e2e.ts` (`pnpm --filter @bonzaiwork/brains e2e:root`). Naast de code:

| AC | Echte server + vastgezette engine + stand-in | Test naast de code |
|---|---|---|
| AC-1 | E2E fase A (voor: vlag uit) en fase B (na: vlag aan) | – |
| AC-2 | E2E (eerste beurt, ingang in de context, één gebruikersbericht) | `packages/bonzaiwork-brains/test/project-root.test.ts` (inhoud, koppelingen, omvang, hekken) |
| AC-3, AC-4 | E2E (drie projecten tegelijk, bewezen gelijktijdig, key en context per verzoek) | `packages/bonzaiwork-litellm/test/proxy.test.ts` (twee projecten, één uitvoermap, de key volgt het thuis) |
| AC-5 | E2E (project zonder key, geen verzoek naar het model) | `proxy.test.ts` (geen key → 401 `litellm_key_missing`, geen verzoek naar LiteLLM, vervalste kopteksten) |
| AC-6 | E2E (open lezen, schrijven, `grep`, `glob`, sub-taak, fork, beleid: `opencode.json` en `.git`, personal-knowledge-tools) | – |
| AC-7 | E2E (bijlage, vergadernotitie) | `apps/bonzaiwork/src/backend/live/prompt.test.ts`, `engine.test.ts` en `apps/bonzaiwork/src/lib/file-links.test.ts` (pad van de bijlage, waar een chat draait) |
| AC-8 | E2E (gebeurtenis, lijsten, herstart, fork) | `apps/server/test/opencode-v2-session-placement.test.ts` en `apps/server/test/downstream-hooks.test.ts` (nagespeelde engine) |
| AC-9, AC-10 | E2E (bestaande chat, vlag uit, na terugdraaien) | `project-root.test.ts` (haak geeft `null` zonder vlag en met teamkennis), `opencode-v2-session-placement.test.ts` (zonder plaatsing hetzelfde als eerst) |
| AC-11 | E2E (modus per persoon) | `proxy.test.ts` |
| AC-12 | vervallen (OV-7) | – |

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

Bewezen met de stand-in: paden, regels, ingangen, thuis, key, uitvoer. Niet bewezen met de stand-in: gedrag van een echt
model. Daarvoor is één korte proef (§8.7, OV-6); het eindrapport zegt per case wat met wat bewezen is.

## 5. Uitrol en terugdraaien

1. Standaard uit; geen schermen; operator of testserver zet `DEN_FEATURE_BONZAIWORK_ROOT_CHATS=true`.
2. Terugdraaien: waarde weghalen en herstarten. Nieuwe chats starten weer in de projectmap; bestaande root-chats blijven werken
   met hun ingang en key. Geen gegevens worden herschreven of verplaatst, en er blijft niets op schijf of in de engine-config achter.
3. Teamkennis aan: de vlag doet niets (geen plaatsing, OV-5). Windows: geen plaatsing.
4. Niet samen met de vlag voor persoonlijke verbindingen (een aparte wijziging) uitrollen, tot is nagegaan wat project-specifieke
   toegang vanuit de gedeelde map betekent (spec BG-8).
5. Publicatie, build en alpha-uitrol vragen eerst de vrijgave van de eigenaar.

## 6. Niet gekozen

- **Chat in de projectmap maken en daarna `move` naar de root** (M14): extra gebeurtenissen en een zichtbaar bericht in de geschiedenis,
  een tussenstand waarin de chat nog niet is wat hij moet zijn.
- **Het thuis in `metadata` van de chat**: een wijzigbaar label is geen bewijs; het register blijft de bron.
- **Symlinks in de projectmap naar `HARNESS` en `_system`**: schrijft in bestanden van de gebruiker en verandert het project.
- **Een `ask` op `grep` en `glob`**: elke zoekopdracht een vraag; geen verbetering voor de gebruiker.
- **Sessieregels en een zoekplugin** (de eerste versie van dit plan): vervallen met OV-7. Ze braken de werkwijzen die de hele root
  nodig hebben en voegden een bewegend deel toe (plugin, statusmap, controle van vijf seconden).
- **Het thuis uit de uitvoermap afleiden**: dat is precies de fout die dit voorkomt (key van de root voor een project).

## 7. Upstreambestanden die dit raakt (`PATCHES.md`)

| Bestand | Wijziging |
|---|---|
| `apps/server/src/server.ts` (rij bestaat) | plaatsing bij `POST /api/session`, thuis vóór de aanvraag, `session.created`/`session.forked`-afhandeling, ingang `downstream.context` |
| `apps/server/src/managed-opencode-v2.ts` (rij bestaat) | niets meer van deze wijziging (de plugin-regel is vervallen) |
| `apps/server/src/downstream-hooks.ts` (nieuw bestand, rij bestaat) | types en lezers voor `sessionPlacement` en `sessionContext` |
| `packages/features/src/registry.ts` (rij bestaat) | de vlag |
| `packaging/helm/openwork-ee/values.yaml`, `values.schema.json` (rijen bestaan) | gegenereerd door `pnpm features:sync` |
| `apps/server/test/downstream-hooks.test.ts` (rij bestaat) | tests van de nagespeelde engine |
| `apps/server/test/opencode-v2-session-placement.test.ts` (nieuw bestand, nieuwe rij) | tests van de proxy met een nagespeelde engine: plaatsing, thuis vóór de aanvraag, gebeurtenissen, fork |

Het aantal gepatchte upstreambestanden verandert niet; de rijen zijn bijgewerkt en de nieuwe testbestanden hebben een rij. De BonzaiWork-eigen bestanden
(`packages/bonzaiwork-*`, `apps/bonzaiwork`, `.github/workflows/bonzaiwork.yml`, `scripts/bonzaiwork`) staan niet in `PATCHES.md`.

## 8. Meetresultaten

Gemeten op 18 en 19 december 2026 in deze werkboom (macOS, Apple silicon, Bun 1.4.4), met de vastgezette engine OpenCode 2.2.6,
een stand-in voor het model en verzonnen gegevens; §8.7 is een proef met een echt model. Niets is uitgebracht en de vlag staat uit;
een review is geen goedkeuring om hem aan te zetten. Alles hieronder is lokaal herhaalbaar met de genoemde opdracht (behalve §8.7:
die vraagt een eigen endpoint en sleutel); de uitvoer is hier samengevat. Na de besluiten van 19 december (OV-7) zijn de
E2E en de tests naast de code opnieuw gedraaid; de engineproef (§8.1) is niet opnieuw gedraaid, want de engine en de proef zijn niet gewijzigd.

### 8.1 De engineproef

`bun scripts/bonzaiwork/spikes/brains/root-first-probe.mjs`, opnieuw gedraaid op 19 december na het schrappen van de regel- en
pluginmetingen: **15 metingen** (M1, M2, M6, M10, M11, M13, M14, M17), alle `ok`, geen `UNEXPECTED`, exit 0. Dat zijn de feiten van §2.
Bij een nieuwe engine-pin loopt deze proef eerst.

### 8.2 De E2E met de echte server

`pnpm --filter @bonzaiwork/brains e2e:root`: **68 controles, 0 mislukt**. De server start vier keer (A vlag uit, B vlag aan,
C herstart met vlag uit, D één key per persoon) met de echte BonzaiWork-hooks en de vastgezette engine.

Voor en na (de alpha-fout, letterlijk uit de uitvoer; de tijdelijke map van de run staat als `<tmp>`):

```
before: read HARNESS/vault/capture.md -> File not found: HARNESS/vault/capture.md The folder <tmp>/…/Mijn agent/10 Projects/Alpha/HARNESS does not exist. …
before: read _system/Registry.md      -> File not found: _system/Registry.md The folder <tmp>/…/10 Projects/Alpha/_system does not exist. …
after:  read HARNESS/vault/capture.md -> Read file HARNESS/vault/capture.md, lines 1-38 1: # capture — get input in, frictionless …
after:  read _system/Registry.md      -> Read file _system/Registry.md, lines 1-143 1: # Registry — vocabulary and schema …
after:  read _system/templates/Meeting.md -> Read file _system/templates/Meeting.md, lines 1-53 1: --- type: meeting …
```

Per acceptatiecase (alle geslaagd):

| AC | Uitkomst | Bewijs |
|---|---|---|
| AC-1 de alpha-fout | **geslaagd** (voor: bestandsfout; na: drie `read`'s geven inhoud) | E2E |
| AC-2 context | **geslaagd** (hub, instructies, pad en standaardmap als engine-ingang; één gebruikersbericht; niets van een ander project) | E2E, `project-root.test.ts` |
| AC-3 twee projecten | **geslaagd** (aparte lijsten, thuis, uitvoer; Beta opent Alpha's chat niet) | E2E, `proxy.test.ts` |
| AC-4 gelijktijdig | **geslaagd** (aantoonbaar tegelijk; elk verzoek met de eigen key en hub) | E2E, `proxy.test.ts` |
| AC-5 geen key | **geslaagd** (Gamma: 401 `litellm_key_missing`, het stand-in-model ziet geen verzoek met een andere key) | E2E, `proxy.test.ts` |
| AC-6 toegang (open) | **geslaagd** (lezen van een ander project, `USER.md`, `SOUL.md` en `00 Inbox/`; schrijven in `00 Inbox/`, `01 Journal/`, `31 People/` en een ander project; `grep` en `glob` zonder pad over heel My agent; een sub-taak leest hetzelfde; `opencode.json` en `.git` blijven geweigerd door het beleid van de server; de personal-knowledge-tools werken; shell: BG-1) | E2E |
| AC-7 vergadering | **geslaagd** (synthetische `.vtt` leesbaar met een gewone `read`; de notitie staat één keer in `10 Projects/Alpha/Resources/Meetings/`) | E2E, `prompt.test.ts`, `engine.test.ts`, `file-links.test.ts` |
| AC-8 thuis blijft | **geslaagd** (`session.created` naar de stroom van het project; lijsten; na herstart; fork met key en context van het project) | E2E, `opencode-v2-session-placement.test.ts`, `downstream-hooks.test.ts` |
| AC-9 bestaande chats | **geslaagd** (blijft in de projectmap, geen hub-ingang, nog in de lijst) | E2E |
| AC-10 vlag uit | **geslaagd** (na terugdraaien houdt een chat in de root zijn ingang en key; een nieuwe chat start weer in de projectmap) | E2E, `project-root.test.ts`, `opencode-v2-session-placement.test.ts` |
| AC-11 per persoon | **geslaagd** (alle chats met de key van de persoon, ook Gamma) | E2E, `proxy.test.ts` |
| AC-12 | vervallen (OV-7) | – |

### 8.3 Tests naast de code

| Wat | Uitkomst |
|---|---|
| `packages/bonzaiwork-brains/test/project-root.test.ts` | 10 tests geslaagd (was 28: de tests van de plugin, de regels en de controle zijn vervallen) |
| `packages/bonzaiwork-brains`, alle tests | 647 geslaagd, 4 overgeslagen (bestaande overslagen), 0 mislukt |
| `apps/server/test/opencode-v2-session-placement.test.ts` | 11 geslaagd (was 13: de twee tests over `PATCH` met regels zijn vervallen) |
| `apps/server/test/downstream-hooks.test.ts` | 18 geslaagd |
| `packages/bonzaiwork-litellm` (`proxy.test.ts`, ongewijzigd) | 15 geslaagd |
| `packages/bonzaiwork-server-hooks` | 7 geslaagd |
| typecheck | `openwork-server`, `brains`, `litellm`, `server-hooks`: geslaagd |
| `bun scripts/bonzaiwork/kennisbank.ts` | in orde |
| `bun scripts/bonzaiwork/prepush.ts` (de hele pipeline van `.github/workflows/bonzaiwork.yml`: typecheck, unit-tests van alle BonzaiWork-pakketten en `apps/bonzaiwork`, de e2e's incl. `e2e:root`, `check-patches`) | **geslaagd** voor de commit van 19 december |

### 8.4 Negatieve controles (mutaties)

De mutaties van 18 december die de plugin raakten (plugin niet laden, plugin-besluit omgedraaid, plugin-id gewijzigd) bestaan niet
meer. De mutatie die voor deze versie nog telt is niet opnieuw gedraaid: de gebeurtenisafhandeling die `session.created` weer
omschrijft naar de uitvoermap gaf toen 3 rode E2E-controles en 3 rode unit-tests (de code daarvan is niet gewijzigd).

### 8.5 Wat niet bewezen is

- **Meer dan één echt model.** §8.7 is één model, één run, twee beurten. Het zegt niets over andere modellen.
- **Een echte LiteLLM voor de keys.** Wat de proxy met keys doet is bewezen met een stand-in die elke aanvraag vastlegt; de proef van
  §8.7 gebruikte één key voor My agent en Alpha.
- **De app op het scherm.** Er is geen scherm veranderd en de desktop-app is niet gestart.
- **Windows** (BG-3) en **de shell** (BG-1).
- **Een andere engine-pin dan 2.2.6.**

### 8.6 Rest-risico's

1. **Alles in My agent is bereikbaar** voor een chat in de root, ook de shell (BG-1, OV-3 aanvaard): een model dat `ls`, `find` of `grep`
   zonder pad gebruikt ziet alle projecten en alle persoonlijke bestanden. Aanvaard voor de alpha omdat er geen teamkennis in zit (OV-5).
2. **Een model kan nu overal schrijven** binnen My agent (ook `HARNESS/` en `_system/`). Dat is wat de werkwijzen nodig hebben;
   de harde beleidsregels (`.git`, `opencode.json`, configmap) houden wel.
3. **Skills, commando's en MCP in de projectmap laden niet** in een chat in de root (BG-2, OV-2 aanvaard) en wat een chat in de root
   aan verbindingen van My agent ziet is niet nagegaan (BG-8): niet samen uitrollen met de vlag voor persoonlijke verbindingen.
4. **De `AGENTS.md` van het project kan twee keer in een chat staan** (BG-6): dubbel, niet fout.
5. **Het thuis staat in `runtime.sqlite`** (BG-4); zonder dat record loost de engine een chat in de root op naar My agent.

### 8.7 De proef met een echt model (OV-6)

Een korte handproef, op 19 december 2026, buiten de repo: een script dat de echte `openwork-server` met de echte BonzaiWork-hooks en
de vastgezette engine start, met `bonzaiworkRootChats` aan, teamkennis uit en één key per project. Het model draait achter een live
LiteLLM-endpoint; het endpoint en de sleutel staan niet in de repo, het script is niet gecommit en alle tijdelijke mappen zijn daarna
verwijderd. De proef draaide twee keer: eerst alleen beurt 1, daarna met beurt 2.

- **Opzet.** Tijdelijk persoonlijk brein uit de sjabloon (`HARNESS/`, `_system/`, `31 People/` leeg) en project Alpha met een korte hub.
  Een verzonnen Nederlandse `.vtt` van drie regels (Anna de Vries en Bram Jansen kiezen een nieuwe lanceerdatum) bijgevoegd zoals de app
  dat doet. **Model: `claude-haiku-5-5`.**
- **Beurt 1:** "Verwerk deze vergadering volgens HARNESS/vault/capture.md." met de bijlage.
- **Beurt 2:** "Gebruik de gewone tools grep en glob: zoek in het hele brein naar 'Bram Jansen' en toon met glob alle `.md`-bestanden in
  `31 People`."

| Wat | Uitkomst |
|---|---|
| De chat draait in de root, het thuis is Alpha | ja |
| `HARNESS/vault/capture.md` gelezen met de gewone `read` (pad zoals in de instructies) | **ja**, regels 1-38, geen "file not found" |
| De bijlage gelezen met de gewone `read` op het pad van de bijlagenotitie (`10 Projects/Alpha/.opencode/openwork/inbox/…`) | **ja** |
| `_system/Registry.md` en `_system/templates/Meeting.md` | **ja, gelezen** met het hulpmiddel `breinen_persoonlijk_brein_lezen` (de keuze van het model), zonder fout |
| Vergadernotitie geschreven | **ja**: `10 Projects/Alpha/Resources/Meetings/2026-12-19 Meeting - Planning lancering Alpha.md`, het pad dat het Registry kiest. Met citaten, besluit, deelnemers en `primary_project: Alpha` |
| Ontbrekende personen in `31 People/` | **ja**: `31 People/Anna de Vries.md` en `31 People/Bram Jansen.md` gemaakt |
| Verder aangepast | `10 Projects/Alpha/Alpha.md` en `_system/Index.md` (bijgewerkt door het model) |
| `grep` en `glob` | **ja**, beurt 2: `grep` over het hele brein vond zeven treffers, `glob` op `31 People/**/*.md` gaf beide personen; het antwoord klopte |
| Fouten en toestemmingsvragen | 18 aanroepen, allemaal `completed`, geen fout en geen toestemmingsvraag |

Voorbehoud: één model, één run per beurt, een verzonnen en korte transcriptie; het model koos zelf de `breinen_persoonlijk_brein_*`-hulpmiddelen
voor het Registry, het sjabloon en het schrijven (de gewone `read` werkte voor `capture.md`, de bijlage en de zoekopdrachten);
`grep` en `glob` gebruikte het alleen toen om gevraagd werd; de notitie is niet door de validator van het brein gehaald; de proef zegt niets over
andere modellen of over de beleving in de app.

## 9. Volgorde van het werk

1. Deze specificatie en dit plan.
2. De engineproef (`root-first-probe.mjs`): de feiten van §2 vastleggen. Spreekt een feit een eis tegen, dan eerst §11 van de specificatie. (Geen feit sprak een eis tegen; M15 en M16 leidden tot een extra eis, FR-10, en een extra case, AC-12.)
3. Vlag, haken, plaatsing, regels, context (met tests naast de code).
4. Plugin en zoekbeperking (met de proef erbij). *Vervallen op 19 december 2026 (OV-7).*
5. Thuis (gebeurtenissen, fork) en bijlagepad in de app.
6. De E2E met voor en na; daarna `typecheck`, de unit-tests, de bestaande e2e's (`@bonzaiwork/brains`, `@bonzaiwork/litellm`) en `check-patches`.
7. Besluiten van de eigenaar (19 december 2026): spec §10 beantwoord, sessieregels en plugin geschrapt, proef met een echt model (§8.7).
8. Eindrapport: gemeten resultaten, wat bewezen is, wat niet, rest-risico's, de staat van de diff. Gedaan: §8 en het bericht aan de eigenaar.
