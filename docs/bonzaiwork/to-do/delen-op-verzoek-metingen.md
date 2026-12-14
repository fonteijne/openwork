# Delen op verzoek: metingen voor het omgekeerde model

Bij: [`delen-op-verzoek.md`](./delen-op-verzoek.md) §3a. Stand 14 december 2026.

Gemeten in een Linux-container met de vastgepinde engine **OpenCode v2.2.6** (`constants.json`) en de
echte openwork-server met de BonzaiWork-haken. Niets hiervan is op macOS of Windows gemeten; wat daar
anders kan lopen staat in §5.

Twee soorten metingen:

- **Herhaalbaar, op de engine:** `bun scripts/bonzaiwork/spikes/brains/context-layer-probe.mjs`, met
  dezelfde opzet als `engine-probe.mjs` (`probe-harness.mjs`). Draai hem na elke engine-update; een
  antwoord dat verandert geeft `UNEXPECTED` en exitcode 1. Uitkomst nu: 84 × `ok`. Dit zijn de
  vragen waar het model op blijft leunen (§1, §2.1, §4, §6).
- **Eenmalig, op 11 december 2026:** de metingen tegen de echte server met de haken (§2.2, §2.3). Ze
  beschrijven de server van vóór de bouw en worden niet herhaald. Het script staat in de geschiedenis
  van de repo (commit `3c0aedb2`).

De namen tussen haakjes (`m1.instructions`) zijn de controles in de probe; met "server:" ervoor die uit
de eenmalige meting.

## Samenvatting

| | Vraag | Antwoord |
|---|---|---|
| M1 | Kan de engine per project instructies, skills en commando's laden uit een map buiten de werkmap, met het vertrouwen per gebruiker intact? | **Ja**, op drie manieren, zonder patch. Wat de kloon aan code meebrengt laadt niet |
| M2 | Kan een project een workspace zijn ín de map van het persoonlijke brein? | **Ja.** De engine neemt `AGENTS.md`, skills, commando's en `opencode.json` van het persoonlijke brein erboven vanzelf mee. Twee dingen moeten daarbij recht: `AGENTS.md` staat dan dubbel in de context, en de server schrijft een beurt aan elke workspace toe |
| M3 | Blijven de chats van een bestaand project bereikbaar als de werkmap verhuist? | Vervallen: het plan zet geen bestaande projecten om. Eenmalig gemeten; de uitkomst staat in commit `3c0aedb2` |
| M4 | Kunnen engine-regels per project verschillen, zodat lezen in de eigen kloon mag? | **Nee, maar het hoeft niet.** Een junction in de werkmap geeft lezen; één globale regel sluit schrijven af |
| M5 | Kan een commando een vraagkaart laten stellen, en sluit `edit:opencode.json` de config van de werkmap af? | **Ja, en ja voor dat ene bestand.** De engine laadt ook `opencode.jsonc` en `.opencode/opencode.json(c)`; daarvoor zijn twee regels nodig (§6) |

Geen van de vijf houdt het model tegen.

## 1. Per project laden uit de kloon (M1)

Opzet: de werkmap `Mijn agent/10 Projects/<project>/`, de gedeelde kloon in een eigen map daarbuiten.

| Manier | Gemeten | Controle |
|---|---|---|
| `instructions: ["<kloon>/AGENTS.md"]` in de `opencode.json` van de werkmap | De tekst komt in de context, alleen in dat project | `m1.instructions`, `m1.instructions.only` |
| … in een sub-taak | Ook daar. Een instructie per sessie haalt dat niet (fase 0 §5) | `m1.instructions.sub` |
| … na een wijziging in de kloon (een pull) | Geldt vanaf de volgende beurt, zonder herladen | `m1.instructions.live` |
| `skills: ["<kloon>/.opencode/skills"]` in de `opencode.json` van de werkmap | De skill staat in dat project en nergens anders | `m1.skills.config`, `m1.skills.only` |
| Een junction `.opencode/skills/<naam>` naar de skill in de kloon | De skill staat er en laadt met de skill-tool | `m1.skills.junction`, `m1.skills.tool` |
| Een junction `.opencode/commands` naar de commando's van de kloon | Het commando staat er | `m1.commands.junction` |
| De MCP uit de `opencode.json` van de kloon | Laadt in geen van de drie werkmappen | `m1.trust.mcp.*` |
| De plugin in `.opencode/plugins/` van de kloon | Draait niet zolang geen chat ín de kloon loopt | `m1.trust.plugin` |

**Gevolg.**

- Er is geen nieuw mechanisme nodig: de app schrijft een `opencode.json` of junctions in de werkmap.
- Staat de kloon buiten de werkmap, dan laadt alleen wat de app zelf koppelt. Wat de app koppelt is
  besloten in het plan (§9a, N): alleen skills en commando's die uit tekst bestaan.
- De `opencode.json` in de werkmap kan de AI zelf bewerken: de werkmap is zijn eigen map. Eén globale
  regel `edit:opencode.json` sluit dat af, in elk project en ook met het absolute pad; lezen blijft
  werken. Maar de engine laadt ook `opencode.jsonc`, `.opencode/opencode.json` en
  `.opencode/opencode.jsonc`, en die vallen er niet onder. Twee regels dekken alle vier (§6.2). Met
  junctions in plaats van config speelt dit niet.

## 2. Een workspace in het persoonlijke brein (M2)

### 2.1 Wat de engine doet

| Vraag | Gemeten | Controle |
|---|---|---|
| Komt `AGENTS.md` van de werkmap in de context? | Ja | `m2.agents.own` |
| En die van het persoonlijke brein erboven? | Ja, vanzelf: de engine loopt vanaf de map van de chat omhoog tot de thuismap | `m2.agents.parent` |
| En die van een ander project ernaast? | Nee | `m2.agents.sibling` |
| Gelden `.opencode/skills/` en `.opencode/commands/` van het persoonlijke brein in de werkmap? | Ja | `m2.skills.parent`, `m2.commands.parent` |
| Laadt de `opencode.json` van het persoonlijke brein in de werkmap? | Ja (gemeten met een MCP) | `m2.config.parent` |
| Krijgt een project buiten het persoonlijke brein dit ook? | Nee | `m2.outside`, `m2.outside.skills` |
| Verandert dit als het persoonlijke brein een `.git` in de map heeft? | Nee | `m2.git.agents`, `m2.git.skills` |
| Leest een chat in de werkmap zijn eigen bestanden, nu het persoonlijke brein op het absolute pad dicht is? | Ja: binnen de map is het pad relatief | `m2.policy.own` |
| Leest hij `../../SOUL.md` van het persoonlijke brein? | Nee, geblokkeerd | `m2.policy.up` |
| Leest een chat in Mijn agent zelf de werkmap eronder? | Ja | `m2.policy.root` |

Welke sessies draaien. De server vraagt dat per workspace met `GET /api/session/active?location[directory]=<map>`
(`runningSessions` in `apps/server/src/downstream-hooks.ts`). Gemeten met een beurt die op een vraagkaart
wacht en dus blijft lopen.

| Vraag | Gemeten | Controle |
|---|---|---|
| Geeft `active` zonder lopende beurt niets terug? | Ja, een leeg object, voor elke map | `m6.active.idle` |
| Geeft `active` voor de map van de lopende sessie die sessie terug? | Ja | `m6.active.own` |
| En voor het persoonlijke brein erboven, de werkmap ernaast, een map eronder, een los project buiten het persoonlijke brein, een map die niet bestaat? | Ja, telkens: **de engine filtert `active` niet op de map** | `m6.active.parent`, `m6.active.sibling`, `m6.active.child`, `m6.active.outside`, `m6.active.unknown` |
| Omgekeerd: een beurt in het persoonlijke brein zelf, gevraagd vanuit de werkmap eronder? | Ja, hij staat er in. Een beurt in een los project ook, bij het persoonlijke brein en bij de werkmap erin | `m6.active.down`, `m6.active.outside.in` |
| Zonder `location[directory]`? | Hetzelfde antwoord: de parameter is niet verplicht en wordt niet gelezen | `m6.active.nolocation` |
| Is het antwoord voor elke map gelijk? | Ja, ook met drie beurten in drie mappen tegelijk; een gesloten vraag haalt alleen die sessie eruit | `m6.active.same`, `m6.active.all`, `m6.active.released` |
| Zegt het antwoord bij welke map een sessie hoort? | Nee: `{ <sessie>: { type } }`, meer niet | `m6.active.shape` |
| Waar staat de map van een sessie dan? | In `GET /api/session/<id>` en bij elke sessie in de lijst, als `location.directory` (precies de map waarin de chat is gemaakt) | `m6.session.location`, `m6.session.list` |

Wie per workspace wil weten welke chats lopen, krijgt van `active` dus de beurten van alle workspaces.
De sessies moeten daarna zelf bij een map worden gezocht met `location.directory`; vergelijken moet op
de precieze map (en niet op een voorvoegsel), anders valt een werkmap in het persoonlijke brein onder
het persoonlijke brein.

### 2.2 Wat de server doet

| Vraag | Gemeten | Controle |
|---|---|---|
| Kan er een workspace op `<persoonlijk brein>/10 Projects/Alfa`? | Ja (201), met een eigen id | server: `m2.nested.create` |
| Is die workspace zelf een brein? | Nee | server: `m2.nested.not-a-brain` |
| Schrijft en leest een chat daar met de gewone hulpmiddelen? | Ja | server: `m2.nested.write`, `m2.nested.read` |
| Heeft elk zijn eigen sessielijst? | Ja. De engine scheidt de mappen niet (`m2.sessions.up`, `m2.sessions.down`), de server wel: hij bewaart per chat de thuismap | server: `m2.sessions.nested`, `m2.sessions.personal` |
| Hoe vaak staat `AGENTS.md` van het persoonlijke brein in de context? | Twee keer: als globale instructie (config-map) en als map erboven | server: `m2.nested.duplicate` |
| Komt wat de chat in de werkmap schrijft in de geschiedenis van het persoonlijke brein? | Ja, na de beurt, onder de naam van die chat | server: `m2.history.turn`, `m2.history.title` |

### 2.3 Bijvangst: een beurt wordt aan elke workspace toegeschreven

De reden dat het laatste werkt, is geen ontwerp. De eventstroom `session.execution.*` van de engine is
niet per map: elke volger ziet elke beurt, ook die van een map met een eigen git-repo (`m2.events.up`,
`m2.events.sibling`, `m2.events.git`). Een event noemt alleen de sessie, niet de map
(`m2.events.location`). De server volgt die stroom per workspace en schrijft elk event aan die
workspace toe zonder te kijken waar de sessie thuishoort (`follow` in
`apps/server/src/downstream-hooks.ts`).

Gemeten op de server: een beurt in een los project naast het persoonlijke brein legt een bestand dat de
gebruiker zelf in het persoonlijke brein zette vast onder de naam van die chat (server:
`m2.activity.cross`). De bedoeling is "Eigen wijzigingen" bij de volgende beurt, en een vastlegging
onder de naam van een chat alleen als die chat er via de hulpmiddelen in schreef.

Dit is **bestaand gedrag**, los van dit plan. Gemeten voor het persoonlijke brein; voor een projectbrein
niet apart gemeten, maar de code maakt geen onderscheid. In het omgekeerde model wordt het de regel in
plaats van de uitzondering, omdat elke werkmap dan een gewone map is. De haak moet de workspace opzoeken
bij de thuismap van de sessie; `workspaceForSession` bestaat daarvoor al.

**Gevolg.**

- Een project in het persoonlijke brein werkt, zonder patch.
- Eigen skills en commando's van Mijn agent gelden in zo'n project vanzelf. Het samenstellen in
  `harness.ts` is daar niet meer voor nodig.
- `AGENTS.md` van het persoonlijke brein moet één keer in de context: voor projecten in het persoonlijke
  brein hoort hij niet meer in de globale kopie.
- De rest van het persoonlijke brein (mensen, andere projecten, `SOUL.md`) blijft voor een chat in de
  werkmap dicht voor de gewone leeshulpmiddelen en loopt via `persoonlijk_brein_*`, zoals nu.
- De toeschrijving van beurten moet eerst recht, anders kloppen "alle chats in het project stil" en de
  naam bij een vastlegging niet.

## 3. Vervallen

M3 is vervallen (zie de samenvatting); de nummers van §4 en verder zijn gelijk gebleven.

## 4. Lezen in de eigen kloon, schrijven niet (M4)

| Vraag | Gemeten | Controle |
|---|---|---|
| Leest een ander project de kloon, met de regels van nu (elke breinmap dicht op het absolute pad)? | Nee | `m4.closed` |
| Heft een allow in de `opencode.json` van de werkmap die globale deny op? | Nee | `m4.project-allow` |
| Werkt een deny in de `opencode.json` van de werkmap? | Ja: een project kan zichzelf alleen strenger maken | `m4.project-deny` |
| Leest de AI de kloon via een junction `_gedeeld` in de werkmap? | Ja: de regel kijkt naar het pad zoals gevraagd | `m4.junction.read` |
| Komt daarbij de `AGENTS.md` van de kloon mee? | Ja, vanzelf bij het lezen van een bestand in die map | `m4.junction.nested-agents` |
| Schrijft de AI via die junction ook in de kloon, zonder extra regel? | Ja | `m4.junction.write-open` |
| Sluit één globale regel `edit:_gedeeld/*` dat af? | Ja, in elk project; ook met het absolute pad blijft schrijven dicht | `m4.junction.write`, `m4.junction.write-abs` |
| Blijven lezen en zoeken via de junction dan werken? | Ja | `m4.junction.read-still`, `m4.junction.grep` |

**Gevolg.**

- Regels per project zijn niet nodig. Een junction `_gedeeld` in de werkmap plus één globale regel geeft
  precies wat het model vraagt: de gedeelde laag is te lezen als gewone bestanden, en schrijven kan
  alleen de server.
- De kloon staat buiten de werkmap en komt er via de junction in: anders staat een git-repo van het
  team in de boom van het persoonlijke brein.
- Het blijft een vangrail, geen slot: `shell` gaat langs `edit:`-regels (fase 0 §6.4). Vóór elke
  deelactie controleert de server daarom dat de kloon schoon is; wat er onverwacht in staat, wordt
  gemeld en niet gedeeld.

## 5. Nog te doen op echte machines

- **Windows:** junctions naar de kloon (`_gedeeld`, `.opencode/skills/<naam>`, `.opencode/commands`) en
  of de engine er hetzelfde pad voor teruggeeft; een junction voor een map werkt daar zonder rechten
  (fase 0 §5), een bestandslink niet.
- **macOS en Windows:** hoe snel de engine een gewijzigde `AGENTS.md` in de kloon oppikt (hier: binnen
  anderhalve seconde, één keer gemeten).
- **De thuismap van de engine:** het omhooglopen stopt bij de thuismap. Staat het persoonlijke brein in
  een cloudmap buiten de thuismap, dan is niet gemeten wat de engine doet.

## 6. Een vraagkaart vanuit een commando, en de config van de werkmap (M5)

### 6.1 Een vraagkaart vanuit een commando

Opzet: een commando `delen.md` in de config-map, zoals de harness zijn commando's levert. De tekst
draagt de AI op de vraag te stellen; het nagespeelde model roept dan het vraaghulpmiddel aan met twee
vragen, één met één keuze en één met meer antwoorden. De beurt begint met `POST /api/session/<id>/command`,
zoals de app een commando verstuurt.

| Vraag | Gemeten | Controle |
|---|---|---|
| Heeft het model in een commando-beurt het vraaghulpmiddel? | Ja. Het heet `question` en neemt `questions: [{ question, header, options: [{ label, description }], multiple? }]` | `m5.question.tool` |
| Krijgt het model de tekst van het commando met de argumenten? | Ja, als bericht van de gebruiker | `m5.question.command` |
| Hoe komt de vraag bij de app? | Als event `form.created` met `metadata.kind: "question"` en de id van de tool-aanroep; ook op te halen met `GET /api/session/<id>/form`. Dat leest de app al (`readForm` in `apps/bonzaiwork/src/backend/live/engine.ts`) | `m5.question.event` |
| Meerkeuze én vrije tekst? | Ja. Een vraag is een veld `string` (één keuze) of `multiselect` (meer), en elk veld heeft `custom: true`: de gebruiker mag ook zelf iets typen | `m5.question.fields` |
| Wacht de beurt op het antwoord? | Ja. De sessie blijft lopen en het model wordt niet opnieuw aangeroepen. Er komt geen toestemmingsvraag bij | `m5.question.waits`, `m5.question.no-permission` |
| Hoe gaat het antwoord terug? | `POST /api/session/<id>/form/<form>/reply` met `{ answer: { q0: "…", q1: ["…"] } }`, daarna `form.replied` | `m5.question.reply` |
| Werkt de beurt verder op het antwoord? | Ja. Het model krijgt de vrije tekst en de gekozen optie als uitkomst van de tool en de beurt loopt af | `m5.question.answer`, `m5.question.done` |
| En als de gebruiker de vraag sluit? | Dan stopt de beurt: `form.cancelled`, de tool faalt ("The user dismissed this question") en `session.execution.interrupted`. Het model wordt niet meer aangeroepen | `m5.question.skip` |

**Gevolg.**

- Stap 3 van de flow (plan §3) kan zonder patch: het commando `/delen` draagt de AI op de vraag te stellen
  met `question`, en de vraagkaart die de app al heeft toont hem.
- Het commando stelt de vraag niet zelf: de AI doet het, omdat de tekst van het commando dat opdraagt. Of
  een écht model dat opvolgt, is hier niet gemeten; dat hoort bij de gebruikerstest.
- Sluiten is geen "beslis zelf": de beurt stopt. In de app heet die knop "Overslaan" en zegt de code dat
  de agent dan zelf beslist (`interaction-cards.tsx`); in deze engine klopt dat niet.

### 6.2 De regel `edit:opencode.json`

Opzet: alleen deze regel, zonder de breinmappen dicht op het absolute pad, anders sluit die regel het
absolute pad al af.

| Vraag | Gemeten | Controle |
|---|---|---|
| Bewerkt de AI zonder regel de `opencode.json` van zijn werkmap? | Ja | `m5.config.write-open` |
| Sluit één globale regel `edit:opencode.json` dat af? | Ja, voor `write` en `edit`, ook met het absolute pad | `m5.config.write`, `m5.config.write-abs`, `m5.config.edit` |
| In elk project? | Ja, ook buiten het persoonlijke brein | `m5.config.other` |
| Blijft lezen werken? | Ja | `m5.config.read` |
| Laadt de engine nog andere config-bestanden in de werkmap? | Ja: `.opencode/opencode.json` en `opencode.jsonc` (gemeten met een MCP) | `m5.config.loads.dotted`, `m5.config.loads.jsonc` |
| Sluit de regel die ook af? | Nee | `m5.config.dotted`, `m5.config.jsonc` |
| En de `opencode.json` van het persoonlijke brein erboven (`../../opencode.json`), die ook in de werkmap laadt (§2.1)? | Niet met deze regel alleen. Met de regels van nu (het persoonlijke brein dicht op het absolute pad) wel | `m5.config.up-open`, `m5.config.up` |
| Sluiten `edit:opencode.json*` en `edit:.opencode/opencode.json*` alle vier de namen af? | Ja | `m5.config.all` |

**Gevolg.**

- Eén regel is niet genoeg om de config van de werkmap dicht te zetten: daarvoor zijn de twee regels
  met een `*` erachter nodig, naast de regels die het persoonlijke brein op het absolute pad dichtzetten.
- Het blijft een vangrail, geen slot: `shell` gaat langs `edit:`-regels (fase 0 §6.4).
