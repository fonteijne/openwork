# Delen op verzoek: metingen voor het omgekeerde model

Bij: [`delen-op-verzoek.md`](./delen-op-verzoek.md) §3a. Stand 15 december 2026 (§7 erbij).

Gemeten in een Linux-container met de vastgepinde engine **OpenCode v2.2.6** (`constants.json`) en de
echte openwork-server met de BonzaiWork-haken. Niets hiervan is op macOS of Windows gemeten; wat daar
anders kan lopen staat in §5.

Twee soorten metingen:

- **Herhaalbaar, op de engine:** `bun scripts/bonzaiwork/spikes/brains/context-layer-probe.mjs`, met
  dezelfde opzet als `engine-probe.mjs` (`probe-harness.mjs`). Draai hem na elke engine-update; een
  antwoord dat verandert geeft `UNEXPECTED` en exitcode 1. Uitkomst nu: 159 × `ok`. Dit zijn de
  vragen waar het model op blijft leunen (§1, §2.1, §4, §6, §7).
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
| C4 | Werkt de contextlaag zoals de app hem in fase 4 schrijft (`_gedeeld`, de config van de werkmap, de regels van K4 en D3)? | **Ja**, met drie kanttekeningen: de `AGENTS.md` van het team staat na lezen in `_gedeeld/` twee keer in de context, zoeken met een pad gaat langs `read:*/_gedeeld/*`, en de engine voert `` !`…` `` in een commando uit (§7) |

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

## 7. De contextlaag zoals de app hem in fase 4 schrijft (C4)

Gemeten op 15 december 2026, op dezelfde engine. Opzet zoals 4A hem schrijft: een persoonlijk brein in de
thuismap met de werkmappen `10 Projects/Beta` en `10 Projects/Gamma`; elke kloon in een eigen map buiten
de boom van het persoonlijke brein (in het product `<stateDir>/shared/<id>`); in elke werkmap een koppeling
`_gedeeld` naar zijn kloon; in de `opencode.json` van de werkmap alleen `instructions:
["_gedeeld/AGENTS.md"]`, `skills: ["_gedeeld/.opencode/skills/<naam>", …]` en `commands: { <naam>: {
template, description } }`. Globaal de regels zoals `enginePolicies()` ze geeft: de vaste regels, daarna
`edit:_gedeeld/*`, `edit:*/_gedeeld/*`, `edit:opencode.json*`, `edit:*/opencode.json*` en
`read:*/_gedeeld/*` (alle `deny`, K4 en D3), daarna elke breinmap dicht op het absolute pad (het
persoonlijke brein, beide klonen, de config-map), daarna het leesrecht op de skills van de app. Om te zien
welke regel iets dichthoudt, is een regel soms weggelaten; dat staat er dan bij.

### 7.1 De instructies

| Vraag | Gemeten | Controle |
|---|---|---|
| Komt de `AGENTS.md` van het team mee via het relatieve pad `_gedeeld/AGENTS.md`, met alle regels aan? | Ja, bij het begin van de beurt, één keer, alleen in die werkmap (niet ernaast, niet in Mijn agent) | `c4.instructions`, `c4.instructions.once`, `c4.instructions.only` |
| In een sub-taak? | Ja, één keer | `c4.instructions.sub` |
| Na een wijziging in de kloon? | Vanaf de volgende beurt, zonder herladen | `c4.instructions.live` |
| Staat hij er nog één keer nadat de AI een bestand in `_gedeeld/` las? | **Nee, twee keer.** Bij het lezen laadt de engine de `AGENTS.md` naast het gelezen bestand, op het echte pad in de kloon, als extra bericht in de sessie. Dat ontdubbelt alleen tegen eerder zo geladen bestanden, niet tegen `instructions`. Het blijft bij één keer extra per sessie: na nog een bestand en een volgende beurt nog steeds twee. Een sub-taak heeft hem één keer | `c4.instructions.once-after-read`, `c4.instructions.twice` |
| En na een pull, in zo'n chat? | De nieuwe tekst staat in de context, en de oude blijft als dat extra bericht staan | `c4.instructions.live-stale` |
| Helpt de terugval, het absolute pad van de kloon in `instructions`? | Die werkt ook (één keer bij het begin, met de kloon dicht op het absolute pad), maar ook dan staat hij na lezen twee keer | `c4.instructions.abs`, `c4.instructions.abs-twice` |
| Komt de `AGENTS.md` van het persoonlijke brein vanzelf mee, zonder globale kopie? | Ja, één keer, ook na lezen in `_gedeeld/` | `c4.agents.once`, `c4.agents.once-after-read` |
| Ook als het persoonlijke brein buiten de thuismap ligt? | **Nee.** De engine loopt alleen tot de thuismap omhoog als de chat daaronder valt, en anders niet verder dan de map van de chat. De `AGENTS.md` van de werkmap zelf komt wel | `c4.agents.outside-home`, `c4.agents.outside-home.own` |

### 7.2 Lezen en zoeken

| Vraag | Gemeten | Controle |
|---|---|---|
| Leest een chat in de werkmap via `_gedeeld`, met `read:*/_gedeeld/*` aan? | Ja: lezen, zoeken op inhoud en op naam met `path: "_gedeeld"`, en zijn eigen bestanden. De werkmap ernaast leest zijn eigen `_gedeeld/` ook | `c4.read`, `c4.grep`, `c4.glob`, `c4.read.own-file`, `c4.read.own-layer` |
| Zoeken in de hele werkmap (`path: "."`)? | Volgt de koppeling niet: de inhoud van het team komt alleen boven als de AI in `_gedeeld` zoekt | `c4.grep.dot`, `c4.glob.dot` |
| Leest een chat in Mijn agent de gedeelde laag van een project, via `10 Projects/Beta/_gedeeld/kennis.md`? | Nee. Zonder `read:*/_gedeeld/*` wel: die regel is nodig. De eigen bestanden van de werkmap blijven leesbaar | `c4.read.root`, `c4.read.root-open`, `c4.read.root-own` |
| En de werkmap ernaast, via `../Beta/_gedeeld/kennis.md`? | Nee, ook zonder die regel: het pad is daar absoluut en valt onder de deny op het persoonlijke brein | `c4.read.sibling`, `c4.read.sibling-closed` |
| Komt de inhoud van een andere gedeelde laag via **zoeken** toch boven? | **Ja.** Vanuit Mijn agent met `path: "10 Projects/Beta/_gedeeld"` (op inhoud en op naam), en vanuit de werkmap ernaast met `../Beta/_gedeeld`. `grep` en `glob` toetsen de regel `tool.use` op het **patroon**, niet op het pad; een regel op het pad houdt ze dus niet tegen. Zoeken in de hele map volgt de koppelingen niet | `c4.grep.root`, `c4.glob.root`, `c4.grep.sibling`, `c4.grep.root.dot` |
| En de lijst van bestanden in `10 Projects/Beta/_gedeeld` (het hulpmiddel `read` op de map)? | Open: het pad van de map zelf valt niet onder `*/_gedeeld/*` | `c4.read.root-dir` |
| Wat houdt dat wél tegen? | `external_directory:*/_gedeeld/*` deny sluit zoeken vanuit de werkmap ernaast af (`grep` en `glob` vragen `external_directory` voor een map buiten de chat), maar niet vanuit Mijn agent: daar valt de map binnen de chat. `read:*/_gedeeld` deny (zonder `/*`) sluit de lijst vanuit Mijn agent af; de eigen `_gedeeld` blijft dan open. Voor zoeken vanuit Mijn agent is er geen regel | `c4.grep.sibling-rule`, `c4.grep.root-rule`, `c4.grep.own-rule`, `c4.read.root-dir-rule`, `c4.read.own-dir-rule` |
| Volgt de AI een symlink van het team in de kloon? | Ja: `_gedeeld/lek.md` naar de `SOUL.md` van het persoonlijke brein wordt gelezen, langs elke regel. Opgehaald met `core.symlinks=false` is het een gewoon bestand met het doel als tekst, en leest de AI niets buiten de kloon | `c4.symlink.read`, `c4.symlink.off` |

### 7.3 Schrijven

| Vraag | Gemeten | Controle |
|---|---|---|
| Schrijven via `_gedeeld` vanuit de werkmap: relatief, `./_gedeeld/x`, het absolute pad door de werkmap, het absolute pad van de kloon? | Alle vier dicht. Ook `edit` op een bestand van het team | `c4.write`, `c4.write.dot`, `c4.write.abs-werkmap`, `c4.write.abs-clone`, `c4.edit` |
| Welke regel doet dat? | `edit:_gedeeld/*`. Zonder die regel zijn het relatieve pad én het absolute pad door de werkmap open: de engine maakt een pad binnen de map van de chat relatief, en kijkt niet door de koppeling | `c4.write.open`, `c4.write.abs-werkmap-open` |
| Vanuit Mijn agent (`10 Projects/Beta/_gedeeld/x`, relatief en absoluut)? | Dicht. Zonder `edit:*/_gedeeld/*` is het relatieve pad open: die regel is nodig | `c4.write.root`, `c4.write.root-abs`, `c4.write.root-open` |
| Vanuit de werkmap ernaast (`../Beta/_gedeeld/x`)? | Dicht, ook zonder `edit:*/_gedeeld/*` (de deny op het absolute pad van het persoonlijke brein) | `c4.write.sibling`, `c4.write.sibling-closed` |
| Kan de AI in de werkmap zelf nog schrijven? | Ja, vanuit de werkmap en vanuit Mijn agent | `c4.write.own` |
| De vier config-namen in de werkmap, relatief, absoluut en vanuit Mijn agent? | Alle dicht; lezen blijft werken. Zonder `edit:*/opencode.json*` zijn `.opencode/opencode.json` in de werkmap en de config van een werkmap vanuit Mijn agent open: die regel is nodig | `c4.config.write`, `c4.config.abs`, `c4.config.root`, `c4.config.read`, `c4.config.up-open` |
| De `opencode.json` van Mijn agent zelf? | Dicht voor een chat daar (strenger dan nu, zoals K1 voorzag) | `c4.config.root-own` |
| De shell? | Schrijft in `_gedeeld/` (bekend: een vangrail, geen slot) | `c4.shell` |

### 7.4 Skills, commando's en wat de kloon meebrengt

| Vraag | Gemeten | Controle |
|---|---|---|
| Laadt een skill van alleen tekst via `skills` met een pad door de koppeling? | Ja, alleen in die werkmap; de AI laadt hem met de skill-tool. De skill noemt zijn bijlagen met het pad door de werkmap, en dat pad is te lezen met de regels aan (geen `read`-allow per skill nodig) | `c4.skill.text`, `c4.skill.only`, `c4.skill.tool`, `c4.skill.attachment` |
| Zoekt de engine zelf skills in `_gedeeld/.opencode/`? | Nee: alleen wat in `skills` staat | `c4.skill.not-scanned` |
| Een skill-map met een script naast `SKILL.md`, als het filter hem zou doorlaten? | Laadt gewoon; de engine filtert niets. Het script staat in de lijst van bestanden van de skill en wordt bij het laden niet uitgevoerd. De AI kan het lezen en met de shell draaien: de grens van K2 is de enige | `c4.skill.script`, `c4.skill.script-run` |
| Werkt een commando met alleen `template` en `description` in `commands`? | Ja; het model krijgt de tekst met de argumenten | `c4.command.text` |
| Voert een `template` met `` !`…` `` de shell-aanroep uit? | **Ja**, in de map van de chat, zonder regel of vraag; de uitvoer komt in de tekst. Het filter van K2 is de enige grens | `c4.command.shell` |
| Leest `@pad` in een `template` een bestand buiten de regels om? | Nee: het model krijgt de tekst zoals hij er staat, met `@../../SOUL.md` en het absolute pad van een andere kloon als gewone tekst. Er hoeft geen voorwaarde bij in K2 | `c4.command.at` |
| Pakt een lopende engine een gewijzigde config van de werkmap op? | Ja, zonder herladen: een nieuwe skill en een nieuw commando staan er binnen een seconde, een nieuwe instructie geldt vanaf de volgende beurt, ook in een chat die al liep | `c4.config.live.skill`, `c4.config.live.command`, `c4.config.live.instructions` |
| Laadt iets uitvoerbaars uit de kloon in de werkmap: een MCP en een commando in de `opencode.json` van de kloon, een agent, een commando met shell in `.opencode/commands/`, een plugin? | Nee, niets daarvan, en de shell van die commando's draait niet | `c4.clone.mcp`, `c4.clone.agent`, `c4.clone.commands`, `c4.clone.plugin` |

### 7.5 Skills van het team als kopie buiten de kloon (ronde 3)

Gemeten op 15 december 2026, op dezelfde engine, met `syncContextLayer` uit het pakket zoals de server hem
aanroept. Aanleiding: beide engines (v2 2.2.6 en v1 1.18.33) lezen de kop van een `SKILL.md` met gray-matter, dat een
kop `---js` of `---javascript` uitvoert met `eval` en een BOM eerst weghaalt; en v2 leest een skillmap opnieuw zodra
de inhoud verandert. Nu staat een goedgekeurde skill als kopie in `<stateDir>/context/<id>/skills/<naam>/`, met een
kop van de server, en `skills` wijst naar die kopie. De regels zijn die van `enginePolicies()`, met de kloon dicht op
zijn absolute pad.

| Vraag | Gemeten | Controle |
|---|---|---|
| Laadt de engine een skill uit een absoluut pad buiten de werkmap via `skills`, met alle regels aan? | Ja, uit de kopie; de skill-tool geeft de tekst met de kop van de server | `c4.copy.filter`, `c4.copy.loaded`, `c4.copy.from-copy`, `c4.copy.tool` |
| Leest de AI een bijlage van die skill? | Ja, zonder regel: de skill-tool noemt de bijlage met het pad in de kopie, en `read` daarop is open. Een `read`-deny op de kopieën maakt hem onleesbaar | `c4.copy.attachment`, `c4.copy.read-deny` |
| Schrijft de AI in de kopie? | Zonder regel **ja, zonder vraag**. Met `edit:<stateDir>/context/*` deny niet, ook niet vanuit Mijn agent. Dat is de enige regel die nodig is | `c4.copy.write`, `c4.copy.write-root`, `c4.copy.write-open` |
| Laadt een skill met een kop `---js` in de kloon? | Nee: het filter houdt hem tegen, er komt geen kopie, en het markeerbestand ontstaat niet | `c4.copy.js-not-loaded` |
| En als die kop in de kloon komt na een goedkeuring, vóór de volgende controle? | De engine leest hem niet (hij leest de kopie); het markeerbestand ontstaat niet, ook niet in een nieuwe chat. De controle daarna haalt kopie en skill weg | `c4.copy.toctou`, `c4.copy.toctou-check`, `c4.copy.never` |
| Bereikt een gewijzigde kopie een lopende engine? | Ja, zonder herladen: de server schrijft de bestanden op hun plek over (tijdelijk bestand met een punt ervoor, dan hernoemen) | `c4.copy.back`, `c4.copy.live` |

**Gevolg.**

- De indeling werkt zoals K1 wil: lezen via `_gedeeld` kan, schrijven niet (ook niet met het absolute pad),
  de config is dicht, en wat de kloon aan code meebrengt laadt niet. De twee regels met `*/` zijn allebei
  nodig, en `read:*/_gedeeld/*` ook (D2, D3).
- **K3 klopt niet helemaal:** de `AGENTS.md` van het team staat na het eerste lezen in `_gedeeld/` een
  tweede keer in de context, één keer extra per sessie, met de relatieve en met de absolute schrijfwijze.
  Met de config is dat niet op te lossen; zonder `instructions` komt hij pas mee als de AI in `_gedeeld/`
  leest (`m4.junction.nested-agents`). Na een pull blijft in zo'n chat ook de oude tekst staan.
- **D9 klopt:** buiten de thuismap komt de `AGENTS.md` van het persoonlijke brein niet vanzelf mee; daar
  blijft de globale kopie nodig.
- **D3 houdt lezen tegen, maar zoeken niet:** vanuit Mijn agent vinden `grep` en `glob` de inhoud van elke
  gedeelde laag als de AI het pad noemt, en de lijst van een `_gedeeld` is te lezen. Vanuit een werkmap
  ernaast sluit `external_directory:*/_gedeeld/*` zoeken af; `read:*/_gedeeld` sluit de lijst af. Voor
  zoeken vanuit Mijn agent is er geen regel. Dit is hetzelfde gat dat de deny op het absolute pad al
  heeft ("grep with the path still gets past", `closedFolders`).
- **K2 is de enige grens** voor shell in commando's en scripts in skills: de engine voert `` !`…` `` uit en
  laadt een skill met script gewoon. `@pad` leest niets; daar is geen voorwaarde voor nodig.
- `core.symlinks=false` in de kloon is nodig: zonder leest de AI via een symlink van het team buiten de
  kloon, langs elke regel.
- Een gewijzigde config wordt vanzelf opgepikt; `relink` hoeft de engine niet te herladen (K9 risico 7).
- **Ronde 3:** de engine leest een skill van het team alleen uit de kopie van de server (§7.5). Lezen in de kopie kan
  zonder regel; schrijven sluit `edit:<stateDir>/context/*` af. De `AGENTS.md` van het team gaat niet door gray-matter:
  de engine leest een instructiebestand als platte tekst.
- Engine v1 (K9 risico 11): zie §7.6. Niet gemeten: alles wat alleen op macOS of Windows te zien is (§5).

### 7.6 Wat de engines laden, engine v1 en `.gitattributes` (ronde 4)

Gemeten op 15 december 2026 op v2 2.2.6 en v1 1.18.33: de proeven van de security-review (een stand-in-model, de
engine met `serve`) en de code van beide engines zoals ze in de binary zit (de tekst van de gebundelde JavaScript).

| Vraag | Gemeten |
|---|---|
| Welke mappen kijkt v1 na? | Een configuratiemap is de globale, elke `.opencode` van de map van de chat omhoog tot de wortel van het project (zonder git: tot `/`), `~/.opencode` en `OPENCODE_CONFIG_DIR`. Daarin: `opencode.json(c)`, `{command,commands}/**/*.md`, `{agent,agents}/**/*.md`, `{mode,modes}/*.md`, `{plugin,plugins}/*.{ts,js}` en `{tool,tools}/*.{js,ts}` (beide met `import()`), `{skill,skills}/**/SKILL.md`, en een installatie van afhankelijkheden in die map (`package.json`, met `.npmrc`). Skills ook uit `skills/**/SKILL.md` onder elke `.claude` en `.agents` van de chat omhoog en in de thuismap. Instructies: `AGENTS.md`, `CLAUDE.md` en `CONTEXT.md` van de chat omhoog, als platte tekst. De TUI leest ook `tui.json` en `themes/*.json` |
| Welke mappen kijkt v2 na? | Van de map van de chat omhoog tot `/`, in elke map `.claude`, `.agents`, `.opencode`, `opencode.json` en `opencode.jsonc`, met de namen zonder op hoofdletters te letten; plus de thuismap (`~/.claude`, `~/.agents`). Uit `.opencode`: commando's, agents, modes, skills en plugins (een `.ts`/`.js` of een hele map in `plugin(s)/`). Uit `.claude` en `.agents` alleen `skills/`. Instructies: `AGENTS.md`, als platte tekst |
| Biedt v1 een skill als commando aan? | Ja: elke skill staat als `/naam` in de lijst van commando's, met de tekst van `SKILL.md` als sjabloon. Een `` !`…` `` erin draait de shell, en `@~/geheim.txt` zet dat bestand in het bericht aan het model (v2 doet geen van beide, 7.4). Daarom gaat elke Markdown van een skill van het team door de controle van een commando. Het persoonlijke brein neemt uit zijn eigen repository niets onder `.opencode`, `.claude` en `.agents` aan, en deelt er niets uit (ronde 5) |
| Laadt v2 met een skill-map die `SKILL.md` bevat ook de andere `.md` als skill? | Nee: een map met `SKILL.md` is één skill; alleen zonder `SKILL.md` telt elke `.md` direct in de map als skill |
| Laat een `.gitattributes` van het team een bestand in een verse kloon gewijzigd lijken? | `text eol=lf` of `eol=lf` op een bestand dat met CRLF is vastgelegd, en `crlf`: ja (één bestand, bij elke beurt opnieuw bewaard). `text eol=crlf` op LF, `text=auto`, `ident`, `working-tree-encoding` en een `filter` zonder programma: niet gewijzigd, maar `ident` en `working-tree-encoding` zetten andere bytes op schijf dan er vastgelegd zijn. Met `* -text -crlf -eol -ident -filter -working-tree-encoding` in `.git/info/attributes` (dat wint van `.gitattributes`): in alle gevallen niets gewijzigd en op schijf precies wat vastgelegd is |
| Is er nog een weg om een bestand blijvend gewijzigd te laten lijken? | Niet gemeten (geen schijf zonder hoofdletters hier): twee namen die alleen in hoofdletters verschillen (`A.md`, `a.md`) zijn op macOS en Windows één bestand, en dan heet er na elke checkout één gewijzigd. De server bewaart zoiets nu niet bij elke beurt opnieuw. Een submodule geeft geen wijziging (een lege map). Namen die Windows niet toelaat (`aux.md`, een `:`) laten het bijwerken mislukken met een fout, niet de schijf vollopen |
