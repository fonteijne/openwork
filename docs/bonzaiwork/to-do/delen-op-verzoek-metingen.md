# Delen op verzoek: metingen voor het omgekeerde model

Bij: [`delen-op-verzoek.md`](./delen-op-verzoek.md) §3a. Stand 11 december 2026.

Gemeten in een Linux-container met de vastgepinde engine **OpenCode v2.2.6** (`constants.json`) en de
echte openwork-server met de BonzaiWork-haken. Niets hiervan is op macOS of Windows gemeten; wat daar
anders kan lopen staat in §6.

Twee soorten metingen:

- **Herhaalbaar, op de engine:** `bun scripts/bonzaiwork/spikes/brains/context-layer-probe.mjs`, met
  dezelfde opzet als `engine-probe.mjs` (`probe-harness.mjs`: eigen `OPENCODE_CONFIG_DIR`, een nep-model
  dat tool-calls doet). Draai hem na elke engine-update; een antwoord dat verandert geeft `UNEXPECTED` en
  exitcode 1. Uitkomst nu: 50 × `ok`. Dit zijn de vragen waar het model op blijft leunen (§1, §2.1, §4).
- **Eenmalig, op 11 december 2026:** de metingen tegen de echte server met de haken (§2.2, §2.3) en alles
  over chats bij een verhuizing (§3). Ze beschrijven de server van vóór de bouw of een geval dat het plan
  heeft geschrapt, en worden niet herhaald. De scripts staan in de geschiedenis van de repo
  (`context-layer-server-probe.ts` en de M3-controles van de engine-probe, commit `3c0aedb2`).

De namen tussen haakjes (`m1.instructions`) zijn de controles in de probe; met "server:" of bij §3 die uit
de eenmalige meting.

## Samenvatting

| | Vraag | Antwoord |
|---|---|---|
| M1 | Kan de engine per project instructies, skills en commando's laden uit een map buiten de werkmap, met het vertrouwen per gebruiker intact? | **Ja**, op drie manieren, zonder patch. Wat de kloon aan code meebrengt laadt niet |
| M2 | Kan een project een workspace zijn ín de map van het persoonlijke brein? | **Ja.** De engine neemt `AGENTS.md`, skills, commando's en `opencode.json` van het persoonlijke brein erboven vanzelf mee. Twee dingen moeten daarbij recht: `AGENTS.md` staat dan dubbel in de context, en de server schrijft een beurt aan elke workspace toe |
| M3 | Blijven de chats van een bestaand project bereikbaar als de werkmap verhuist? | **Niet vanzelf, wel met een omzetting.** De server bewaart per chat de map waar hij thuishoort. Blijft de map staan en gaat alleen de kloon eruit, dan verandert er niets aan de chats |
| M4 | Kunnen engine-regels per project verschillen, zodat lezen in de eigen kloon mag? | **Nee, maar het hoeft niet.** Een junction in de werkmap geeft lezen; één globale regel sluit schrijven af |

Geen van de vier houdt het omgekeerde model tegen. Er is geen onderdeel meer waarvan onbekend is of het
kan.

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
- Vertrouwen wordt eenvoudiger. Nu houdt een sparse-checkout wat niet vertrouwd is buiten de map
  (`trust.ts`), omdat de engine alles in de map van de chat laadt. Staat de kloon buiten de werkmap, dan
  laadt alleen wat de app zelf koppelt. Skills en commando's koppelt de app pas na akkoord van de
  gebruiker; een commando-sjabloon kan nog steeds shell draaien (fase 0 §6.2).
- De `opencode.json` in de werkmap kan de AI zelf bewerken: de werkmap is zijn eigen map. Een globale
  regel op `edit:opencode.json` sluit dat af; een relatieve regel geldt in elk project (fase 0 §6.4).
  **[VERIFIEER]** voor precies dit bestand. Met junctions in plaats van config speelt dit niet.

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
  `harness.ts` is daar niet meer voor nodig; voor projecten buiten het persoonlijke brein wel.
- `AGENTS.md` van het persoonlijke brein moet één keer in de context: voor projecten in het persoonlijke
  brein hoort hij niet meer in de globale kopie.
- De rest van het persoonlijke brein (mensen, andere projecten, `SOUL.md`) blijft voor een chat in de
  werkmap dicht voor de gewone leeshulpmiddelen en loopt via `persoonlijk_brein_*`, zoals nu.
- De toeschrijving van beurten moet eerst recht, anders kloppen "alle chats in het project stil" en de
  naam bij een vastlegging niet.

## 3. Chats als de werkmap verhuist (M3)

Eenmalig gemeten. Het plan zet geen bestaande projecten om, dus dit is niet meer nodig voor de bouw; het
blijft staan voor wie later toch een werkmap wil verhuizen.

| Vraag | Gemeten | Controle |
|---|---|---|
| Krijgt een workspace op de nieuwe map hetzelfde id? | Nee: het id is een hash van het pad | server: `m3.new-id` |
| Staat de chat in de sessielijst van de nieuwe workspace? | Nee | server: `m3.lost` |
| Mag de nieuwe workspace hem op zijn id opvragen? | Nee (404) | server: `m3.refused` |
| Waar ligt dat aan? | De server bewaart per chat een thuismap (`opencode_v2_session_homes` in `runtime.sqlite`, `apps/server/src/opencode-v2-session-home.ts`) en de engine bewaart de map waarin de chat draait | `m3.renamed.location` |
| Kan de chat mee? | Ja: de thuismap omzetten, daarna `POST /api/session/:id/move` met de nieuwe map | server: `m3.rehomed.list`, `m3.rehomed.move` |
| Met zijn geschiedenis, en draait de volgende beurt in de nieuwe map? | Ja | server: `m3.rehomed.history`, `m3.rehomed.cwd` |
| Krijgt hij daar de `AGENTS.md` van het persoonlijke brein? | Ja | `m3.move.agents` |
| Is er een uitwijk? | `GET /api/experimental/session/:id/export` geeft de chat als JSON; importeren is niet gemeten | `m3.export` |
| Wat als de map blijft en alleen `.git` eruit gaat (de kloon verhuist)? | De chat blijft in de lijst en loopt door met zijn geschiedenis | `m3.git-removed.list`, `m3.git-removed.turn` |

**Gevolg.**

- **De kleinere stap kost geen chats.** Blijft de werkmap van een bestaand brein-project waar hij is en
  gaat alleen de kloon naar een eigen plek, dan blijven workspace-id, key, routines en chats staan.
- **Een werkmap echt verhuizen kan, maar is een omzetting**, geen bestandsverplaatsing. De thuismap is in
  de meting rechtstreeks in de tabel omgezet; de app heeft daarvoor een functie op de server nodig. Dat
  raakt `opencode-v2-session-home.ts` (upstream) of vraagt een host-methode in het aanhaakpunt; hoe dan
  ook een regel in `PATCHES.md`.
- **Het id moet mee.** Aan het id hangen de key (in de modus per project), het breinrecord, routines en
  projectmeta. De serverconfig kent een expliciet `id` per workspace (`workspaces.ts`), maar er is geen
  route om het pad van een bestaande workspace te wijzigen.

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
| En als de kloon echt in de werkmap staat (`_gedeeld/` met een eigen `.git`)? | Lezen werkt, dezelfde regel sluit schrijven af, de chat blijft bij de werkmap horen | `m4.inside.*` |

**Gevolg.**

- Regels per project zijn niet nodig. Een junction `_gedeeld` in de werkmap plus één globale regel geeft
  precies wat het model vraagt: de gedeelde laag is te lezen als gewone bestanden, en schrijven kan
  alleen de server.
- De junction is beter dan de kloon in de werkmap zelf: anders staat een git-repo van het team in de
  boom van het persoonlijke brein en moet de geschiedenis daarvan hem uitsluiten.
- Het blijft een vangrail, geen slot: `shell` gaat langs `edit:`-regels (fase 0 §6.4). Vóór elke
  deelactie controleert de server daarom dat de kloon schoon is; wat er onverwacht in staat, wordt
  gemeld en niet gedeeld.

## 5. Wat dit aan het plan verandert

| Punt uit §3a | Voor de meting | Na de meting |
|---|---|---|
| Instructies, skills en commando's van het team | "Kan nu alleen globaal of via de map zelf" | Kan per project, via config of junctions (§1) |
| Lezen in het gedeelde brein | Uitzondering per project of `brein_lezen` zonder vraag | Junction plus één globale regel (§4) |
| Eigen skills en commando's in elk project | Samenstellen in `harness.ts` | Vanzelf voor projecten in het persoonlijke brein (§2) |
| Bestaande projecten | "Omzetten mag geen chats kosten; of dat kan is onbekend" | Kan. Zonder verhuizen kost het niets; met verhuizen is het een omzetting (§3) |
| Nieuw gevonden werk | – | De toeschrijving van beurten (§2.3), `AGENTS.md` één keer in de context (§2.2), de omzetting van thuismappen (§3) |

## 6. Nog te doen op echte machines

- **Windows:** junctions naar de kloon (`_gedeeld`, `.opencode/skills/<naam>`, `.opencode/commands`) en
  of de engine er hetzelfde pad voor teruggeeft; een junction voor een map werkt daar zonder rechten
  (fase 0 §5), een bestandslink niet.
- **macOS en Windows:** hoe snel de engine een gewijzigde `AGENTS.md` in de kloon oppikt (hier: binnen
  anderhalve seconde, één keer gemeten).
- **De thuismap van de engine:** het omhooglopen stopt bij de thuismap. Staat het persoonlijke brein in
  een cloudmap buiten de thuismap, dan is niet gemeten wat de engine doet.
- **Importeren** van een geëxporteerde chat (`/api/experimental/session/import`).
