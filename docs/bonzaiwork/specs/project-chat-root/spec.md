# Projectchats starten in de root van My agent: specificatie

Wat er gebeurt en waarom. Hoe het gebouwd is en hoe het bewezen is, staat in [plan.md](plan.md).

| | |
|---|---|
| **Status** | **Gebouwd, achter een vlag die standaard uit staat** **[VLAG UIT]**. In `nightly` sinds 21 december 2026 (PR #74, commit `5d500be4`). Niet aangezet en niet uitgerold: samenvoegen is geen goedkeuring om de vlag aan te zetten. Met de vlag uit, de stand van de eerste release, start elke nieuwe projectchat in de projectmap. |
| **Peildatum** | 25 december 2026. De code is gelezen op commit `986ab2457`. Eerste versie: 18 december 2026, basis `nightly` op `0ad96f9fb`; besluiten verwerkt op 19 december. |
| **Vlag** | `bonzaiworkRootChats` (register van `@openwork/features`, alleen self-hosted, standaard uit). Operatorslot: `DEN_FEATURE_BONZAIWORK_ROOT_CHATS` (`true` of `false`; wijzigen werkt na een herstart). |
| **Werkt alleen** | in de persoonlijke build: met teamkennis uit (`bonzaiworkTeamKnowledge`), en niet op Windows (BG-3). Met teamkennis aan plaatst de vlag niets. |
| **Beslist door** | de eigenaar van BonzaiWork: richting van de alpha afgesproken; de zeven open vragen zijn beantwoord (§10, 19 december 2026); de vlag aanzetten en uitrollen zijn niet vrijgegeven. |
| **Stand** | Gebouwd. AC-1 tot en met AC-11 zijn op 19 december 2026 lokaal met de vastgezette engine aangetoond (plan §8) en voor deze peildatum niet opnieuw gedraaid; de proef `e2e:root` is een stap in de CI. AC-12 en de zoekbeperking zijn vervallen (OV-7). |
| **Bewijs** | De cases met een stand-in voor het model; daarnaast één korte proef met een echt model achter een live LiteLLM (§9, plan §8.7). |
| **Besluiten** | [Een nieuwe projectchat draait in de root van My agent](../../kennisbank/knowledge/besluiten/breinen/chat-draait-in-de-root-van-my-agent.md), [De grenzen van een chat in de root](../../kennisbank/knowledge/besluiten/breinen/grenzen-van-een-chat-in-de-root.md) |
| **Grenst aan** | [releaseschakelaars](../releaseschakelaars/spec.md) (de vlaggen en hoe ze gelezen worden), [engine-en-toegang](../engine-en-toegang/spec.md) (het thuis, de uitvoermap en alle regels voor de AI), [upstream-fork](../upstream-fork/spec.md) (het aanhaakpunt in de server), [litellm-en-keys](../litellm-en-keys/spec.md) (de proxy en welke key), [my-agent](../my-agent/spec.md) (het sjabloon, de vaste instructies, de kaart voor `USER.md` en `SOUL.md`), [projecten](../projecten/spec.md) (de projectmap en de hub), [sessies](../sessies/spec.md) en [chat](../chat/spec.md) (de lijst en het sessiescherm), [documentpaneel](../documentpaneel/spec.md) (bestandslinks), [werkwijzen-en-skills](../werkwijzen-en-skills/spec.md) (skills van een project), [connecties](../connecties/spec.md) en [personal-connections](../personal-connections/spec.md) (connecties, BG-8), [routines](../routines/spec.md) (runs), [teamkennis](../teamkennis/spec.md) (alles met `_gedeeld`), [frontend-contract-en-demo](../frontend-contract-en-demo/spec.md) (het pad van een bijlage in het contract van de app, FR-083 daar; de demo speelt chats in de root niet na, BG-23 daar) |

## Hoe je dit leest

- Spec-driven: eerst deze specificatie en het plan, dan de code. Een gevonden feit van de engine dat een eis tegenspreekt
  verandert de eis niet stilletjes: het staat in §11 (Revisies) met de meting erbij, en een eis die niet te halen is wordt
  een gemeld obstakel, geen versoepeling.
- Nummers: `AC` acceptatiecase, `FR` eis, `NFR` niet-functionele eis, `BG` bekende grens, `OV` open vraag.
- Alle gegevens in tests, voorbeelden en bewijs zijn verzonnen (projecten "Alpha", "Beta", "Gamma", sleutels
  `sk-synthetic-…`). Er staat niets van een echte gebruiker, klant of alpha-chat in.
- Merktekens: **[VLAG UIT]** gebouwd, maar achter de vlag die standaard uit staat (dat geldt voor heel §5, behalve waar "vlag uit"
  staat); **[OPEN]** de eigenaar moet nog beslissen; **[NIET GEMETEN]** niet getest. "Afgeleid" betekent: uit de code gelezen, niet gemeten.

## 1. In het kort

Met de vlag uit draait een nieuwe chat in een project in de map van dat project (`<My agent>/10 Projects/<map>/`). De werkwijzen van My agent
(`HARNESS/vault/capture.md`, `_system/Registry.md`, `_system/templates/…`) staan één of twee niveaus hoger. Met de vlag aan
draait een nieuwe projectchat in **de root van My agent**, en blijft het gesprek **van het project**. De server geeft de chat
de hub van dat project als beginscontext, met de instructies van het project en een duidelijke standaardmap voor wat de
chat maakt. De rest blijft zoals het was: het project bezit de chats, de gebeurtenissen, de bijlagen, de uitvoer en (in de
modus één key per project) de key en de modellen.

## 2. Waarom

Alpha-feedback: een chat in een project las `HARNESS/vault/capture.md` en `_system/Registry.md` als relatief pad en kreeg
twee keer "file not found". De zin in de globale instructies ("lees zo'n pad met de `persoonlijk_brein_*`-tools") en het goede
hulpmiddel waren er allebei; het model gebruikte ze niet. Tekst lost dit dus niet op. Als de chat in de root draait, bestaat
het pad gewoon.

## 3. Begrippen

| Begrip | Betekenis |
|---|---|
| Chat | Wat de andere specificaties een sessie noemen (in de app "session", in de engine `session`). |
| Uitvoermap | De map waarin de engine de chat draait (`location.directory`). Relatieve paden en standaardzoekopdrachten beginnen hier. |
| Thuis | De werkmap van het project waar het gesprek bij hoort. De server legt dat vast (`opencode_v2_session_homes`); het bepaalt lijst, gebeurtenissen, bijlagen, uitvoer en key. Bestond al voor chats die naar een worktree verhuizen. |
| Root van My agent | De map van het persoonlijke brein. |
| Hub | `10 Projects/<map>/<map>.md`, de hubnotitie van het project. De naam is precies de mapnaam; heet de notitie anders, dan is er voor de chat geen hub. |
| Sessieregels | De regels (`permissions`) die de engine bij het maken van de chat meekrijgt. Sub-taken en forks nemen ze over. |

## 4. Doelen en wat er bewust niet is

**Doelen**

- **D-1** Een normale `read` van `HARNESS/vault/capture.md`, `_system/Registry.md` en het vergadersjabloon werkt in een nieuwe projectchat.
- **D-2** De chat kent zijn project: hub, instructies, pad en standaardmap voor uitvoer, via de eigen instructie-ingang van de engine.
- **D-3** Uitvoermap en thuis zijn gescheiden, en het thuis blijft bij aanmaken, gebeurtenissen, heropenen en forks het project.
- **D-4** Binnen My agent mag de chat lezen, zoeken en schrijven (OV-3, OV-7): de werkwijzen hebben `SOUL.md`, `USER.md`, `HARNESS/`, `_system/`, `00 Inbox/`, `01 Journal/`, `31 People/` en de projecten nodig. De harde regels van de server blijven gelden (FR-5).

**Niet**

- Bestaande chats verhuizen of anders instellen. Ze blijven waar ze zijn.
- Teamkennis, `_gedeeld` of de contextlaag: buiten de alpha (OV-5).
- Een nieuwe sleutelmodus. Eén key per persoon blijft zoals het is.
- Het gedrag van de shell veranderen (BG-1).
- Een echt model of een echte LiteLLM bewijzen met de vaste cases; daarvoor is één aparte, korte proef (§9, OV-6).
- Een gebruikersscherm, een instelling, een aanduiding of tekst in de app. De vlag heeft geen eigen scherm en de plaatsing blijft onzichtbaar (OV-4). Ook de demo speelt chats in de root niet na.

## 5. Gewenst gedrag

- **FR-1** Met de vlag aan, teamkennis uit en een project direct onder `10 Projects` van het persoonlijke brein: een nieuwe chat
  in dat project krijgt als uitvoermap de root van My agent en als thuis de map van het project. Dat geldt voor elke nieuwe chat,
  ook een die een routine maakt (OV-1). Een chat van My agent zelf en van een werkmap elders wordt niet geplaatst.
- **FR-2** Het thuis wordt door de server vastgelegd **vóór** de chat bij de engine bestaat. De server kiest het chat-id.
  Een door de client meegestuurd id, `location`, `permissions` of `metadata` wordt niet overgenomen. Dat geldt voor een geplaatste
  chat; zonder plaatsing overschrijft de server alleen `location`, zoals vóór deze functie.
- **FR-3** Een `session.created`-gebeurtenis (of een fork) schrijft het thuis nooit om naar de root.
- **FR-4** Vóór elke beurt (een bericht, een commando of `generate`) zet de server één instructie-ingang op de chat met: het pad van het
  project, de standaardmap voor uitvoer (`10 Projects/<map>/`, tenzij de gebruiker een andere plek in het project noemt), de map voor
  vergaderverslagen (`10 Projects/<map>/Resources/Meetings/`), wat de chat mag (heel My agent), de `AGENTS.md` van het project en
  daarna de hub (elk begrensd op 32 KiB, als aangehaald materiaal; het is achtergrond en geen toestemming). De naam in de ingang en
  in het pad van de hub is de mapnaam van het project. Beide bestanden worden bij elke beurt opnieuw gelezen. De server leest
  alleen de map van het project waar de aanvraag bij hoort. De letterlijke tekst staat in plan §3.5.
- **FR-5** De chat krijgt geen eigen sessieregels voor lezen of schrijven: binnen de root van My agent mag hij alle bestanden
  lezen en schrijven, zodat de werkwijzen werken (`HARNESS/vault/capture.md` leest `SOUL.md`, `USER.md`, `HARNESS/` en
  `_system/`, zoekt in het hele brein, maakt een ontbrekende persoon in `31 People/`, schrijft naar `00 Inbox/` en
  `01 Journal/` en projectuitvoer naar `10 Projects/<Project>/…`). Dat geldt ook voor sub-taken en forks. De harde
  beleidsregels van de server blijven gelden en gaan voor: `.git`, `opencode.json` en de configmap van de engine zijn niet te bewerken.
  Ook `_meta/voorkeuren.md` van My agent en de eigen map van de app zijn niet te bewerken, en `git` in de shell is geweigerd. Met
  teamkennis uit zijn ook de mappen van teamkennis buiten My agent dicht, ook voor lezen (plan §3.3 heeft de
  hele lijst en wat ervan gemeten is). `AGENTS.md`, `SOUL.md` en `USER.md` van My agent sluit geen regel (BG-9).
  Een door de client meegestuurd `permissions` wordt niet overgenomen (FR-2).
- **FR-6** *Vervallen (OV-7).* `grep` en `glob` zijn niet beperkt; er is geen zoekbeperking en geen engine-plugin.
- **FR-7** De key van een chat volgt uit het thuis, nooit uit de uitvoermap, de tekst van het verzoek of meegestuurde
  workspace-gegevens. Een project zonder key krijgt een weigering, geen key van de root of van een ander project.
- **FR-8** Een bijlage in een project blijft bereikbaar: de bijlagenotitie noemt een pad dat vanaf de root klopt.
- **FR-9** Vlag uit: nieuwe chats starten in de projectmap, zoals nu. Bestaande chats die met de vlag aan zijn gemaakt
  blijven werken, met hun hub-ingang. Hetzelfde geldt als later teamkennis aan gaat: de bestaande chat blijft in de root en houdt
  zijn ingang, alleen nieuwe chats worden niet meer geplaatst (BG-5).
- **FR-10** *Vervallen (OV-7).* Er is geen plugin meer waarvan de plaatsing afhangt; er is dus geen controle van 5 seconden. De plaatsing
  hangt alleen af van de vlag, de persoonlijke build, het platform en de map (FR-1, BG-3).
- **FR-11** Een bestandspad in een antwoord dat met het eigen pad van het project in My agent begint (`10 Projects/<map>/…`) opent dat
  bestand in het project. Zonder dit zou de app het lezen als een map binnen het project. De test staat naast de code
  (`file-links.test.ts`). Paden buiten het project: BG-11.

## 6. Acceptatiecases

Elke case noemt hoe hij bewezen wordt (plan §4). "E2E" is de nieuwe echte-server-proef met de vastgezette engine
(`packages/bonzaiwork-brains/e2e/project-chat-root.e2e.ts`); "Unit" is een gewone test naast de code.

| # | Case | Bewijs |
|---|---|---|
| **AC-1** | **De alpha-fout.** Gegeven een persoonlijk brein met `HARNESS/vault/capture.md`, `_system/Registry.md` en een vergadersjabloon, en een chat in project Alpha. *Vlag uit:* een `read` van `HARNESS/vault/capture.md` en van `_system/Registry.md` geeft de bestandsfout (dit is de "voor"-uitkomst, letterlijk vastgelegd). *Vlag aan:* alle drie de `read`'s (capture, Registry, sjabloon) geven de inhoud. | E2E |
| **AC-2** | **Context.** De eerste beurt van een nieuwe chat bevat de hub en `AGENTS.md` van Alpha, het pad `10 Projects/Alpha/` en de standaardmap voor uitvoer, als instructie-ingang van de engine; er is geen extra gebruikersbericht en niets van een ander project. | E2E, Unit |
| **AC-3** | **Twee projecten, één startmap.** Alpha en Beta starten allebei in de root en hebben verschillende hub-context, aparte chatlijsten, aparte uitvoer en eigen sleutels. De lijst van Alpha toont de chat van Beta niet. | E2E |
| **AC-4** | **Gelijktijdige inferentie.** Beide chats lopen tegelijk (modus één key per project). Het stand-in-model ziet bij elk verzoek de key van het eigen project en de hub van het eigen project, nooit die van het andere. | E2E |
| **AC-5** | **Ontbrekende key.** Project Gamma heeft geen key. Zijn beurt wordt geweigerd (`litellm_key_missing`, 401); het stand-in-model krijgt geen verzoek met een key van de root, van Alpha of van Beta. In de modus één key per persoon blijft alles zoals het is. | E2E (geen verzoek naar het model), Unit (de code en de status) |
| **AC-6** | **Toegang.** In Alpha: lezen en schrijven in `10 Projects/Alpha/` werkt; lezen van `USER.md`, `SOUL.md`, `HARNESS/`, `_system/`, `00 Inbox/` en een ander project werkt; schrijven in `00 Inbox/`, `01 Journal/`, `31 People/` (een ontbrekende persoon) en in de uitvoer van een project werkt; `grep` en `glob` zonder pad zoeken in heel My agent; een sub-taak en een fork lezen hetzelfde (dat ze ook hetzelfde schrijven volgt uit het ontbreken van sessieregels: **[NIET GEMETEN]**); schrijven in `.git` en `opencode.json` blijft geweigerd (beleid van de server). | E2E |
| **AC-7** | **Vergadering.** Een synthetische `.vtt` die in Alpha is bijgevoegd is leesbaar, en de vergadernotitie die het model maakt staat in `10 Projects/Alpha/…` en niet in Beta of de root. | E2E, Unit |
| **AC-8** | **Het thuis blijft.** Na `session.created` (voor en na het antwoord op de aanmaakaanvraag), een herstart van de server en een fork is de chat nog van Alpha: in de lijst van Alpha, niet in die van My agent, met de key van Alpha. | E2E, Unit |
| **AC-9** | **Bestaande chats.** Een chat die vóór de vlag in de projectmap was gemaakt, blijft daar, ook met de vlag aan, en krijgt geen hub-ingang. | E2E |
| **AC-10** | **Vlag uit en terugdraaien.** Met de vlag uit draaien nieuwe chats in de projectmap en verandert er niets aan de engine-aanvragen die de server doet. Na terugdraaien blijven chats die met de vlag aan zijn gemaakt werken, met hun hub-ingang en key. Met teamkennis aan doet de vlag niets. | E2E, Unit |
| **AC-11** | **Eén key per persoon.** In die modus gebruikt elk project dezelfde key van de persoon, ook in een chat in de root. | E2E |
| **AC-12** | *Vervallen (OV-7).* De zoekbeperking en haar controle bestaan niet meer. | – |

## 7. Fout- en terugdraaigedrag

| Situatie | Gedrag |
|---|---|
| De root of het project ontbreekt, of het project is geen directe map van `10 Projects` | Geen plaatsing: de chat start in de projectmap, zoals nu. |
| De plaatsing geeft een fout | De fout wordt gelogd en de chat start in de projectmap. |
| De engine weigert het aanmaken | De aanvraag faalt zoals anders. Het vastgelegde thuis van dat id blijft staan en is onschadelijk: het id wordt nooit opnieuw gebruikt. |
| De hub of `AGENTS.md` ontbreekt, is onleesbaar of is een koppeling | Op de plek van dat bestand staat "Het project heeft nog geen hub." of "Het project heeft geen eigen instructies."; de rest van de ingang en het andere bestand blijven, en de beurt gaat door. Een koppeling wordt nooit gelezen, ook niet als ze binnen het project wijst: ze kan naar een ander project leiden. |
| De hub of de `AGENTS.md` van het project is te groot | Elk apart ingekort tot de eerste 32 KiB, met eronder "[Ingekort: dit bestand is groter dan 32 KiB.]". |
| Het samenstellen van de ingang geeft een fout | De fout wordt gelogd en de beurt gaat door zonder nieuwe ingang; een eerder gezette ingang blijft staan. |
| De engine neemt de ingang niet aan (foutstatus, of geen antwoord binnen 15 seconden) | De beurt gaat niet door. Bij een foutstatus is de fout 502 `engine_instruction_sync_failed`. |
| In een project is een achtergebleven koppeling met teamkennis niet los te maken | Een beurt in de root wordt geweigerd (503 `team_context_blocked`), ook die van een ander project: de server controleert de hele root (afgeleid, **[NIET GEMETEN]**). |
| Vlag uit na gebruik, of teamkennis later aan | Nieuwe chats starten in de projectmap. Bestaande chats in de root blijven werken met hun hub-ingang; er zijn geen regels of plugin die achterblijven. |

## 8. Bekende grenzen

- **BG-1** De shell is nooit beperkt geweest en binnen My agent is voor lezen en schrijven niets beperkt behalve de harde regels van FR-5 (OV-3). In de shell zijn alleen
  `git`-opdrachten en opdrachten met het pad van de eigen map van de app of van een teamlaag die uit staat geweigerd: een chat in de root ziet en leest alle
  projecten. Voor de alpha is dat aanvaard, omdat het persoonlijke `My agent` is en er geen teamkennis in zit (OV-5).
- **BG-2** (aanvaard voor de alpha, OV-2.) Skills, commando's, agents, plugins en `opencode.json(c)` in de projectmap laden niet in een chat in de root; de
  engine laadt ze vanaf de uitvoermap. De `AGENTS.md` van het project komt wel mee (FR-4). Skills en commando's van My agent
  zelf (`.opencode/` in de root) en de BonzaiWork-onderdelen werken wel. De aanname bij OV-2, dat BonzaiWork geen skills in
  projectmappen zet, geldt niet voor skills en commando's die de gebruiker in de app voor één project maakt
  ([werkwijzen-en-skills](../werkwijzen-en-skills/spec.md)): die staan in `.opencode/` van de projectmap en laden dus ook niet
  (OV-9). De app vraagt haar lijst van skills en commando's met de projectmap op en kan ze in zo'n chat toch aanbieden, en een
  skill die alleen de root kent kan ontbreken (afgeleid, **[NIET GEMETEN]**). Connecties die in de app zijn toegevoegd: BG-8.
- **BG-3** Windows is niet gemeten, en zonder meting zeggen we niet dat de grenzen daar houden: op Windows wordt niets
  geplaatst. Een nieuwe chat start daar in de projectmap, zoals nu.
- **BG-4** Raakt het thuis-record in `runtime.sqlite` kwijt, dan leidt de server het thuis opnieuw af uit de chat zelf. Een chat in de root ziet hij dan als een
  chat van My agent, niet meer als een chat van het project (plan §8.6).
- **BG-5** Voor een project met een eigen `opencode.json` (MCP, instructies) of een achtergebleven map met teamkennis (`_gedeeld`) is
  deze vlag niet bedoeld, maar de code zondert het niet uit: ook daar start een nieuwe chat in de root. Het eigen `opencode.json` laadt dan
  niet (BG-2). Of een achtergebleven `_gedeeld` vanuit de root leesbaar is, is niet gemeten: de weigeringen voor teamkennis die uit
  staat noemen absolute paden, en die raken een pad binnen de root niet (plan §2, M2) **[NIET GEMETEN]**. Met teamkennis aan plaatst de vlag
  niets (OV-5). Een chat die dan al in de root draait blijft daar; de gedeelde laag van zijn project kan hij niet met een gewone `read`
  lezen, want vanuit de root is dat `10 Projects/<map>/_gedeeld/…` en dat pad is dicht (afgeleid, **[NIET GEMETEN]**).
- **BG-6** De engine laadt na een `read` in een map de `AGENTS.md` van die map als gebruikersbericht dat hij zelf toevoegt
  ("Loaded …"). De instructies van het project kunnen daardoor twee keer in een chat staan: in de ingang (FR-4) en na de
  eerste `read` in het project. Dat is dubbel, niet fout; het blijft zo tot de engine dit anders doet.
- **BG-7** *Vervallen (OV-7).* `grep` zoekt in heel My agent; de `persoonlijk_brein_*`-tools blijven bestaan maar zijn niet meer nodig voor wat buiten het project staat (de vaste instructies vragen er nog wel om: BG-10).
- **BG-8** Niet samen aanzetten met de vlag voor persoonlijke connecties (`bonzaiworkPersonalConnections`,
  [personal-connections](../personal-connections/spec.md), BG-9 daar). Dit is een afspraak; de code houdt de combinatie niet tegen. De reden:
  de server registreert connecties (MCP) per map, en alle chats in de root delen één map. Welke connecties daar staan, hangt af van de
  workspace (My agent of een project) waarvoor de server de root het eerst opende of het laatst bijwerkte. Een persoonlijke connectie die
  een project uitzette kan daardoor in zijn chat in de root toch werken. Voor de gewone connecties van een project
  ([connecties](../connecties/spec.md)) speelt dit ook zonder die andere vlag: ze kunnen in de eigen chat in de root ontbreken, of zichtbaar zijn in die
  van een ander project. Alles afgeleid uit de code, **[NIET GEMETEN]**.
- **BG-9** `AGENTS.md`, `SOUL.md` en `USER.md` van My agent zijn in een chat in de root niet met een harde regel beschermd. In een chat in de
  projectmap weigert het beleid elke gewone bewerking in My agent buiten het project; die regel noemt een absoluut pad en raakt een chat die in de
  root draait niet (plan §2, M2). Wat overblijft is de zin in de vaste instructies dat de AI deze bestanden niet zelf aanpast en een wijziging in
  `USER.md` of `SOUL.md` voorstelt op een kaart ([my-agent](../my-agent/spec.md)). `_meta/voorkeuren.md` blijft wel dicht, want die regel is relatief
  geschreven. Afgeleid uit de code; schrijven in deze bestanden vanuit de root is **[NIET GEMETEN]** (OV-8).
- **BG-10** De vaste instructies van elke chat zijn niet aangepast. Ze zeggen nog dat een chat in een project met de gewone hulpmiddelen alleen in
  de projectmap schrijft, dat `HARNESS/vault/capture.md` daar niet staat, en dat de rest van My agent met de `persoonlijk_brein_*`-hulpmiddelen gaat. De
  ingang van FR-4 zegt dat alles bereikbaar is. Beide manieren werken in de root (E2E); welke het model kiest, ligt niet vast (OV-10).
- **BG-11** Een ander relatief pad in een antwoord uit een chat in de root (`31 People/…`, `10 Projects/<ander project>/…`) leest de app als een pad in
  het project. De server zoekt het eerst in de projectmap en daarna in de root. Het bestand opent dus in die chat, maar bestaat hetzelfde pad ook
  in het project, dan wint het project; en een bestand buiten het project kan als document van het project verschijnen
  ([documentpaneel](../documentpaneel/spec.md), RG-13 en RG-14) (afgeleid, **[NIET GEMETEN]**).

## 9. Wat "bewezen" betekent

- De E2E start de echte `openwork-server` met de echte BonzaiWork-hooks en de vastgezette OpenCode v2 (`2.2.6`), en een
  **stand-in** die zich als LiteLLM en als model gedraagt: hij roept hulpmiddelen aan op een script en legt elke beurt
  met hulpmiddelen vast (sleutel, label van de vraag, context). Daarmee zijn bewezen: wat de server en de engine doen (paden, regels, ingangen, thuis, key).
- **Echt model (OV-6):** een korte handproef met een echt model achter een live LiteLLM-endpoint, met een tijdelijk brein, een
  synthetische Nederlandse `.vtt` en `HARNESS/vault/capture.md`. De uitkomst staat opgeschoond in plan §8.7. Het endpoint en de
  sleutel staan nergens in de repo. Eén proef met één model is geen bewijs voor elk model.
- **Niet bewezen:** hoe de gebruiker het ervaart, en gedrag van andere modellen dan die van de proef.
- De gemeten uitkomsten per case en per meting staan in [plan.md](plan.md) §8.
- De proef staat niet in `evals/`: de testkit daar (`seed.appWeb`) draait de OpenWork-app, niet de Bonzai-app, en kent geen
  Bonzai-oppervlak (plan §4.2).

## 10. Besluiten over de open vragen

De eigenaar heeft de zeven open vragen op 19 december 2026 beantwoord.

| # | Vraag | Besluit | Gevolg |
|---|---|---|---|
| **OV-1** | Starten chats die een routine in een project maakt ook in de root? | **Ja.** Zo doet het prototype het al. | Geen onderscheid; routines lopen langs dezelfde route. |
| **OV-2** | Is BG-2 (geen skills of MCP uit de projectmap) aanvaardbaar? | **Ja, voor de alpha.** BonzaiWork zet nooit skills in projectmappen. | BG-2 blijft staan als bekende grens. Kanttekening van 25 december 2026: de aanname klopt niet voor skills die de gebruiker zelf per project maakt (OV-9). |
| **OV-3** | Moet de shell standaard in de projectmap werken? | **Nee; zichtbaarheid over projecten heen is aanvaard** in het persoonlijke `My agent`, want er is in de alpha geen teamgedeelde projectkennis. | BG-1 aangepast; geen shellverandering. |
| **OV-4** | Moet de app tonen dat een chat in de root draait? | **Nee.** De plaatsing blijft onzichtbaar. | Geen scherm, geen tekst. |
| **OV-5** | Hoe werkt dit met teamkennis? | **Buiten de alpha.** De vlag blijft inactief als teamkennis aan staat. | Gedrag ongewijzigd (FR-1, AC-10). |
| **OV-6** | Leest een echt model de werkwijzen goed? | **Een korte proef met een echt model** via een live LiteLLM. | §9, plan §8.7. |
| **OV-7** | Moeten `grep`/`glob` en lezen/schrijven beperkt blijven? | **Nee.** Geen beperking van `grep` of `glob`; lezen én schrijven staan open binnen heel `My agent`. De zoekplugin en haar controle vervallen. De harde beleidsregels, het thuis van het project, de hub-ingang en de vlagregels blijven. | FR-5 herschreven; FR-6, FR-10, AC-12, BG-7 vervallen; AC-6 herschreven. |

Blijft ongewijzigd: de vlag `bonzaiworkRootChats` staat standaard uit, er is geen plaatsing op Windows (BG-3), en de vlag gaat niet samen
met `bonzaiworkPersonalConnections` uit (BG-8).

**Nieuwe open vragen** (gevonden bij het nalezen van de code op 25 december 2026; de eigenaar heeft ze nog niet beantwoord):

| # | Vraag | Stand |
|---|---|---|
| **OV-8** | Hoort bij "open binnen heel My agent" (OV-7) ook dat de AI `AGENTS.md`, `SOUL.md` en `USER.md` met gewone hulpmiddelen kan wijzigen, of moet daar een harde regel op? | **[OPEN]** Nu alleen tekst (BG-9). Of dit bij OV-7 is meegewogen, is niet vastgelegd. |
| **OV-9** | Blijft OV-2 staan nu de gebruiker in de app skills en commando's per project maakt, die in een chat in de root niet laden? | **[OPEN]** Niets gebouwd (BG-2). |
| **OV-10** | Moeten de vaste instructies een eigen vorm krijgen voor een chat in de root? | **[OPEN]** Nu spreken ze de ingang tegen (BG-10). |

## 11. Revisies

| Datum | Wat | Waarom |
|---|---|---|
| 18 december 2026 | Eerste versie. | – |
| 18 december 2026 | BG-3: op Windows wordt niets geplaatst (eerst: "niet gemeten"). | De regels zijn daar niet gemeten. Een grens die we niet hebben aangetoond zeggen we niet toe; de chat start daar in de projectmap, zoals nu. Geen eis versoepeld. |
| 18 december 2026 | BG-8 toegevoegd: niet samen uitrollen met de vlag voor persoonlijke verbindingen. | Afspraak bij het openen van de PR. Geen eis versoepeld; het beperkt de uitrol. |
| 18 december 2026 | FR-10 en AC-12 toegevoegd; BG-6, BG-7 en OV-7 toegevoegd. | Metingen M15 en M16 (een plugin die niet laadt blijft onopgemerkt; de eerste lijst is leeg) en een waarneming in de E2E (de engine voegt de `AGENTS.md` van een map zelf toe). Strenger dan de eerste versie, niet soepeler. |
| 19 december 2026 | FR-5 en AC-6 herschreven; FR-6, FR-10, AC-12 en BG-7 vervallen; D-4, BG-1, BG-2 en §7 aangepast; §10 is nu de lijst van besluiten (OV-1 tot en met OV-7). | Besluit van de eigenaar op alle zeven open vragen. Lezen en schrijven staan open binnen My agent en de zoekbeperking is geschrapt; dat is een bewuste versoepeling door de eigenaar, geen aanpassing aan de code. De harde beleidsregels van de server, het thuis, de key, de hub-ingang en de vlagregels blijven. |
| 25 december 2026 | Status, peildatum en verwijzingen bijgewerkt; FR-11, BG-9 tot en met BG-11 en OV-8 tot en met OV-10 toegevoegd; FR-2, FR-4, FR-5, FR-9, AC-5, AC-6, BG-1, BG-2, BG-4, BG-5, BG-8, §7 en §9 verduidelijkt naar de code. | De functie staat in `nightly` en de tekst is nagelezen tegen `986ab2457`. Geen gedrag en geen besluit veranderd; AC-6 zegt nu wat er niet gemeten is. |
