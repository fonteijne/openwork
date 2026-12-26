# BonzaiWork, het productoverzicht: specificatie

Wat BonzaiWork als geheel is, waarom het bestaat, en welke regels overal gelden. Het detail staat in de specificatie per
onderwerp. Hoe het geheel in elkaar zit en in welke volgorde je het herbouwt, staat in [plan.md](plan.md).

| | |
|---|---|
| **Status** | Gebouwd, in `nightly`, met uitzonderingen: vier functies staan achter een vlag die standaard uit staat, een deel werkt alleen in de demo, opnames, dicteren en leden staan overal op slot, en de mobiele app is een voorstel. De tabel in §9.2 geeft de stand per onderwerp |
| **Peildatum** | 25 december 2026. De code is gelezen op commit `986ab2457` (branch `nightly`) |
| **Bronnen** | [`referentie.md`](../../referentie.md) (de opdracht), [`README.md`](../../README.md) (het overzicht met de tabel "Genomen beslissingen"), [`release-notes.md`](../../release-notes.md), [`ontbrekende-server-routes.md`](../../ontbrekende-server-routes.md), [`windows.md`](../../windows.md), de [harde eisen](../../kennisbank/knowledge/eisen/harde-eisen.md), de [gouden regel](../../kennisbank/knowledge/eisen/gouden-regel.md), `AGENTS.md`, `PATCHES.md`, en de specificaties van alle 32 andere onderwerpen |
| **Besluiten** | De map [`besluiten/`](../../kennisbank/knowledge/besluiten/) van de kennisbank. Bijlage A zegt welk besluit bij welke eis hoort |
| **Grenst aan** | Alle onderwerpen; de kaart staat in §9.2 |
| **Beslist door** | de eigenaar van BonzaiWork |

## Hoe je dit leest

- **Begin hier.** Lees daarna [plan.md](plan.md), en dan de onderwerpen in de volgorde die het plan in §15 geeft.
- Dit document herhaalt geen details. Een eis in §7 geldt voor het hele product; de verwijzing erachter zegt waar ze
  uitgewerkt is. Spreken dit document en een onderwerp elkaar tegen over een detail, dan telt het onderwerp.
- Het beschrijft wat er op de peildatum is, niet wat er moet komen. Waar een document en de code verschillen, volgt het de
  code (§13).
- **Merktekens.** **[DEMO]** werkt alleen in de demo. **[OP SLOT]** staat zichtbaar in de app, met de reden waarom het niet
  werkt. **[VLAG UIT]** is gebouwd maar staat achter een releasevlag die standaard uit staat. **[VOORSTEL]** is niet gebouwd.
  **[OPEN]** is niet beslist. **[NIET GEMETEN]** is niet getoetst. Zonder merkteken: gebouwd en werkt in de echte app.
- **Nummers.** `US`, `FR`, `NFR`, `SC`, `RG`, `BG`, `K`, `D` en `OV` zijn per specificatie genummerd. Staat er een onderwerp
  bij ("BG-02 van routines"), dan is het nummer van dat onderwerp. `E1` tot en met `E7` zijn de harde eisen. `V2-6`, `V3-2`,
  `P4`, `S3`, `D1`, `O4`, `O5`, `G63` en dergelijke zijn nummers van besluiten en afspraken uit de documenten; bijlage A legt ze
  uit. Staat er `code`, dan is er geen document gevonden dat de eis noemt en komt ze uit de code.
- Teksten van de app staan in het Engels tussen aanhalingstekens, zoals de gebruiker ze ziet. In dit document heet het
  product BonzaiWork; de app zelf noemt zich "Bonzai".

## 1. In het kort

BonzaiWork is een desktop-app om met AI te werken aan je eigen bestanden. De gebruiker maakt een project, stelt een vraag,
en de AI leest, schrijft en zoekt in de map van dat project. Alles staat als gewone bestanden op zijn eigen computer.

Drie dingen maken het meer dan een chatvenster:

- **My agent.** Eén eigen map met notities, waar alle projecten in staan. De AI kent daaruit de gebruiker, zijn voorkeuren en
  zijn afspraken, in elke sessie. Van elke notitie is er een geschiedenis om op terug te vallen.
- **Werk dat klaarstaat.** De pagina Voor jou ("For you") toont wat op de gebruiker wacht. Zet hij de agent aan, dan kiest die een eerste
  taak en bereidt hij de dag voor. Routines doen terugkerend werk op vaste tijden, zolang de app open is.
- **De gebruiker beslist.** De AI stelt voor wat blijvend is of naar buiten gaat. Pas na een klik gebeurt het.
  Dit geldt voor wat BonzaiWork zelf aanbiedt: voorkeuren, `USER.md`, `SOUL.md`, delen en mail. Een hulpmiddel van een connectie of
  een commando in de shell kan zonder vraag iets versturen of wijzigen (BG-22), en in een sessie van My agent zelf is het voor zijn
  vaste bestanden alleen een instructie aan de AI (BG-25).

Technisch is BonzaiWork een fork van OpenWork, een open-source desktop-app. De schil, de lokale server en de engine komen van
OpenWork. De schermen en alles wat hierboven staat, zijn eigen code. Alle modellen komen via één dienst, LiteLLM. De
gebruiker krijgt van zijn beheerder één sleutel daarvoor, de Bonzai Key, en verder niets om in te richten.

**De eerste release is persoonlijk**: My agent, eigen projecten, sessies, skills, routines, taken en connecties per project.
Delen met een team is gebouwd, maar staat uit. Opnemen en uitschrijven van vergaderingen hoort bij de opdracht, maar is nog
niet gebouwd.

## 2. Waarom

### 2.1 De opdracht

De opdracht staat in de [referentie](../../referentie.md) van 27 oktober 2026 en vraagt een eigen desktop-app op basis van
OpenWork, voor macOS, Windows en Linux, met:

- een volledig eigen gebruikersinterface;
- LiteLLM als enige provider van modellen;
- opnemen en uitschrijven van vergaderingen in de app, met herkenning van sprekers;
- nieuwe versies van OpenWork die over te nemen blijven.

De eerste, de tweede en de vierde zijn gebouwd, met de grenzen van §12. De derde is niet gebouwd (**[OP SLOT]**, K3).

### 2.2 Waarom een fork, en waarom zo dun mogelijk

OpenWork heeft de zware onderdelen al: een desktop-schil, een lokale server en een engine die met bestanden werkt.
Zelf bouwen zou dat werk overdoen. Maar OpenWork verandert snel. Bij de start waren het ongeveer 790 commits in dertig dagen,
en in de map van zijn schermen alleen al ongeveer 1.350 bestandswijzigingen. Wie die schermen aanpast, heeft bij elke release
conflicten. Daarom is de interface geheel eigen, en is de regel voor de rest: importeren, niet aanpassen (§2.4).

### 2.3 De harde eisen

Zeven eisen gelden voor alles wat gebouwd wordt. Ze komen uit de referentie.

| Eis | Wat ze betekent | Waarom | Waar uitgewerkt | Hoe bewaakt |
|---|---|---|---|---|
| **E1** Zelfstandig | De gebruiker installeert één app en heeft geen andere programma's nodig. Ook git zit erin | De reden is niet apart vastgelegd; de gebruikers zijn niet technisch (`AGENTS.md`) | [desktop-en-verpakking](../desktop-en-verpakking/spec.md), [my-agent-opslag](../my-agent-opslag/spec.md) | De smoketest van de verpakte Linux-app start met een leeg profiel en controleert dat git meegaat |
| **E2** Eigen interface | Alle schermen staan in `apps/bonzaiwork` en gebruiken niets uit de schermen van OpenWork | Die schermen veranderen te snel om mee te mergen (§2.2) | [frontend-contract-en-demo](../frontend-contract-en-demo/spec.md), [ontwerpsysteem-en-teksten](../ontwerpsysteem-en-teksten/spec.md), [app-shell](../app-shell/spec.md) | Bij de review; een eigen controle op imports is niet gevonden |
| **E3** Mergebaar | Elke release van OpenWork moet met weinig werk over te nemen zijn | OpenWork verandert dagelijks; zonder deze eis staat de fork stil (§2.2) | [upstream-fork](../upstream-fork/spec.md) | `PATCHES.md` met een controle in de pipeline, en een dagelijkse sync. De sync loopt vast bij een echt conflict (BG-04) |
| **E4** Alleen LiteLLM | Geen andere provider, ook niet als terugval, ook niet via een configbestand in een project | Sleutels, kosten en de keuze van modellen liggen dan op één plek | [litellm-en-keys](../litellm-en-keys/spec.md), [engine-en-toegang](../engine-en-toegang/spec.md), [modellen](../modellen/spec.md) | Een proef met de echte engine. Alleen bewezen voor engine v2 (BG-09) |
| **E5** Virtuele sleutels | Eén LiteLLM-sleutel per gebruiker of per project, bewaard in de sleutelhanger van het systeem en door de proxy aan de aanvraag toegevoegd; nooit in een configbestand, een log of een foutmelding | De reden is niet apart vastgelegd. Een configbestand kan met een project meegaan (afgeleid) | [litellm-en-keys](../litellm-en-keys/spec.md) | Een scan op lekken aan het eind van dezelfde proef |
| **E6** Geen cloud van OpenWork | De app stuurt niets naar `*.openworklabs.com` | De reden is niet apart vastgelegd | [desktop-en-verpakking](../desktop-en-verpakking/spec.md) | De smoketest faalt bij één verzoek. Het verkeer van de engine zelf ziet hij niet (NFR-03) |
| **E7** Niets uit `ee` | Geen code uit de map `ee` van OpenWork | Die map heeft een commerciële licentie | [upstream-fork](../upstream-fork/spec.md) | Bij de review; een automatische controle is niet gevonden |

**Bewust anders dan de referentie.** Wie de referentie ernaast legt, ziet verschillen die zo bedoeld zijn:

- Niets uit de schermen van OpenWork wordt geïmporteerd, ook niet hun gesprek als begin. Dat ene scherm sleept 499 bestanden mee,
  met delen van hun cloud en telemetrie; dat botst met E6 (K1).
- De routes op de server komen via een nieuw aanhaakpunt en niet via de map met uitbreidingen van OpenWork. Die kan geen antwoord als
  stroom doorgeven (`server-hooks-aanhaakpunt`).
- De eis van alleen LiteLLM is alleen voor engine v2 afgedwongen; de app praat alleen met v2 (BG-09).
- Engine v2 kent geen `model` in de runtimeconfiguratie. De app kiest het model per sessie ([modellen](../modellen/spec.md)).
- De bouwconfiguratie is `.mjs` en niet `.yml`. electron-builder voegt lijsten samen bij `extends`; dan zouden de schermen en het
  uitgeefdoel van OpenWork erin blijven (`builder-config-mjs`).
- De eerste start vraagt een key maar geen adres van LiteLLM. Dat zit in de build (`litellm-url-ingebakken`, FR-013).

De eerste vijf staan met hun reden in [`README.md`](../../README.md), "Afwijkingen van de referentie". Het eerste punt daar, dat de fork
niet op een release staat, is ingehaald: hij staat op `v0.18.66`.

### 2.4 De gouden regel

**Importeren, niet aanpassen.** Een import geeft nooit een conflict, een wijziging wel. Dus:

1. Nieuw werk staat in eigen mappen: `apps/bonzaiwork`, `packages/bonzaiwork-*`, `docs/bonzaiwork` en `scripts/bonzaiwork`.
2. Moet er toch iets in OpenWork veranderen, dan in deze volgorde: eerst een bestaand punt om in te stellen, dan het kleinste
   aanhaakpunt, dan een voorstel aan OpenWork zelf.
3. Elke wijziging krijgt een regel in `PATCHES.md`, met de reden.
4. Bij meer dan ongeveer tien gewijzigde bestanden wordt de aanpak opnieuw bekeken. Op de peildatum zijn het er 12, plus 14
   nieuwe bestanden in mappen van OpenWork. Een besluit daarover is niet gevonden (OV-04).

### 2.5 De principes waar de rest uit volgt

| Principe | Wat het betekent | Waarom |
|---|---|---|
| Lokaal eerst | Bestanden, sessies en geschiedenis staan op de computer van de gebruiker. Er is geen server van BonzaiWork | Eerst persoonlijk, delen later opnieuw beoordelen (`eerste-release-persoonlijk`). De inhoud van een vraag gaat wel naar LiteLLM |
| Alles hoort bij een project | Geen losse sessies, routines of bestanden | Het project bepaalt de map, de sleutel en de geschiedenis (`project-is-workspace`) |
| De AI stelt voor, de mens beslist | Voorkeuren, `USER.md`, `SOUL.md`, delen en mail gaan pas door na een klik | Wat blijvend is of naar buiten gaat, moet de gebruiker gezien hebben (`S3`, `D1`); alleen de gebruiker geeft akkoord (`G63`). Voor connecties en de shell geldt dit niet (BG-22); in een sessie van My agent zelf is het voor de vaste bestanden alleen een instructie (BG-25) |
| Sync is code, geen AI | De AI doet geen git en krijgt geen sleutels | Een model vergeet een instructie soms of voert haar half uit (`sync-is-code`) |
| Live doet niet alsof | Wat de server niet kan, staat op slot met de reden, en geeft nooit een verzonnen lijst | De gebruiker mag niet denken dat iets werkt wat er niet is (`V2-6`) |
| Uitzetten wist niets | Een schakelaar die uitgaat, laat gegevens staan | Het besluit over de eerste release legt dit vast (`eerste-release-persoonlijk`); een reden staat er niet bij |
| App Engels, AI Nederlands | Schermen in het Engels, antwoorden standaard in het Nederlands | Gekozen op 17 december 2026 (`V3-2`) |
| Gewone woorden, één naam per zaak | Geen techniek of paden waar een gewoon woord kan | De gebruikers zijn niet technisch |
| Zichtbaar gedrag achter een schakelaar | Nieuw gedrag is zonder nieuwe release uit te zetten | De regel van `AGENTS.md`. Een aantal onderdelen wijkt bewust af (K6) |
| Eerst de specificatie | Specificatie, dan plan, dan bouw en toets | De eigenaar wil BonzaiWork uit de specificaties kunnen herbouwen (`specificatie-eerst`) |
| Een vangrail is geen slot | De regels voor de AI houden vergissingen tegen, geen opzet | De AI heeft een shell. Het document moet dat zeggen in plaats van zekerheid te beloven (BG-01) |

## 3. Begrippen

Eén tabel voor het hele product. De laatste kolom zegt welke specificatie het begrip uitwerkt.

| Begrip | In de app | In code en docs | Betekenis | Uitgewerkt in |
|---|---|---|---|---|
| **BonzaiWork** | "Bonzai" | `bonzaiwork` in mappen, pakketten en routes | Het hele product. "Het systeem" is de app en de server samen | dit document |
| **De app** | – | `apps/bonzaiwork` | De schermen | [app-shell](../app-shell/spec.md) |
| **De server** | – | `apps/server`, met de bundel `bonzaiwork-server-hooks` | De lokale server van OpenWork met de onderdelen van BonzaiWork. Draait in hetzelfde proces als de desktop-app | [upstream-fork](../upstream-fork/spec.md) |
| **De engine** | – | OpenCode v2, `opencode2` | Voert sessies uit en geeft de AI haar hulpmiddelen | [engine-en-toegang](../engine-en-toegang/spec.md) |
| **De AI** | – | in oudere documenten ook "de agent" | Het model dat antwoordt en hulpmiddelen gebruikt | [engine-en-toegang](../engine-en-toegang/spec.md) |
| **De agent** | "My agent", "Agent" | `agent`; de rondes staan in `today` | Alleen voor My agent als begrip, en voor de agent die op Voor jou rondes draait | [my-agent](../my-agent/spec.md), [agent-rondes](../agent-rondes/spec.md) |
| **Hulpmiddel** | – | tool, van de engine of van een MCP-server | Iets wat de AI kan aanroepen, zoals een bestand lezen of een voorstel doen | [engine-en-toegang](../engine-en-toegang/spec.md) |
| **LiteLLM** | "The AI service" | `litellm`, de enige provider | De dienst van de organisatie waar alle modellen vandaan komen | [litellm-en-keys](../litellm-en-keys/spec.md) |
| **Bonzai Key** | "Bonzai Key" | virtual key, `key`, `keys.*` | De virtuele sleutel van LiteLLM, per gebruiker of per project | [litellm-en-keys](../litellm-en-keys/spec.md) |
| **Model, Auto, effort** | "Auto · Executor" | `model`; de effort is een `variant` | Welk model antwoordt, en hoe lang het nadenkt. Auto is een keuze uit vier modellen, geen automaat | [modellen](../modellen/spec.md) |
| **Project** | "Projects" | workspace; de werkmap `10 Projects/<map>/` | Een map in `10 Projects/` van My agent | [projecten](../projecten/spec.md) |
| **Sessie** | "session" | `Chat`, `chatId`, `chats.*`; in de engine `session`; in oudere documenten "gesprek" of "chat"; adres `#/sessies` | Een gesprek met de AI in één project | [sessies](../sessies/spec.md), [chat](../chat/spec.md) |
| **Composer** | – | `composer` | Het veld waarin de gebruiker typt | [chat](../chat/spec.md) |
| **Documentpaneel** | – | `document-panel`; `?bestand=` in het adres | Het vlak naast de sessie waarin een bestand opent | [documentpaneel](../documentpaneel/spec.md) |
| **My agent** | "My agent" | persoonlijk brein, `kind: "personal"`; de map heet `Mijn agent` | De eigen map van de gebruiker, en de enige agent van de app | [my-agent](../my-agent/spec.md) |
| **Geschiedenis** | "History" | git, in `history/<id>.git` | Alle eerdere versies van de notities in My agent | [my-agent-opslag](../my-agent-opslag/spec.md) |
| **Eigen opslag online** **[VLAG UIT]** | – | `bonzaiworkPersonalRemote`, `remote` | Een privé-plek buiten de computer voor My agent | [my-agent-opslag](../my-agent-opslag/spec.md) |
| **Teamkennis** **[VLAG UIT]** | "team knowledge" | gedeelde laag, teambrein, `kind: "shared"`, `_gedeeld` | De map die het team van een project deelt | [teamkennis](../teamkennis/spec.md) |
| **Brein** | komt niet voor | `brain`, `brains` | Een woord in de code voor My agent en teamkennis samen | [my-agent-opslag](../my-agent-opslag/spec.md) |
| **Instructies** | "Instructions" | `AGENTS.md` van de werkmap | Wat de AI in een project of overal moet weten | [werkwijzen-en-skills](../werkwijzen-en-skills/spec.md) |
| **Skill** | "Skills" | `skills`; in adressen en oudere documenten ook "werkwijze" | Een beschreven manier van werken die de AI kan volgen | [werkwijzen-en-skills](../werkwijzen-en-skills/spec.md) |
| **Commando** | `/naam` | `commands` | Een vaste opdracht die de gebruiker met een schuine streep start | [werkwijzen-en-skills](../werkwijzen-en-skills/spec.md) |
| **Kaart** | – | voorstel: `proposals`; vraag: `permission` | Een blok met een voorstel of een vraag, waarop de gebruiker beslist | [chat](../chat/spec.md), [voor-jou](../voor-jou/spec.md) |
| **Voor jou** | "For you" | `home`, `today`; in oudere documenten "Vandaag" of "Today" | De startpagina | [voor-jou](../voor-jou/spec.md) |
| **Taak** | "Tasks" | `tasks`, `today`, `todos`; adres `#/taken` | Een regel met een vakje in een notitie | [taken](../taken/spec.md) |
| **Ronde** | "Agent: ochtend" en andere | systeemroutine, `today/rounds` | Een sessie die de agent op een vaste tijd zelf begint | [agent-rondes](../agent-rondes/spec.md) |
| **Routine** | "Routines" | `routines`; één keer draaien heet een `run` | Een opdracht op een schema, in een project | [routines](../routines/spec.md) |
| **Dromen** | "Your agent dreams at night" | `dreaming`, `dreams.json` | Elke nacht teruglezen en voorstellen wat er in `USER.md` en `SOUL.md` bij moet | [dromen](../dromen/spec.md) |
| **Connectie** | "Connections" | MCP-server of app; `connections` | Toegang voor de AI tot een dienst of een programma buiten het project | [connecties](../connecties/spec.md) |
| **Persoonlijke connectie** **[VLAG UIT]** | – | `personalConnections`; in de engine `my_<naam>` | Een connectie die in elk project geldt | [personal-connections](../personal-connections/spec.md) |
| **Opname** **[OP SLOT]** | "Meetings" | `recording`; adres `#/opnames` | Een uitgeschreven vergadering met verslag | [opnames](../opnames/spec.md) |
| **Schakelaar, vlag** | – | feature flag, omgevingsvariabele, `capability` | Wat bepaalt of een gebruiker iets krijgt. Vijf soorten: releasevlag, noodrem, keuze van de gebruiker, bouwinstelling en mogelijkheid (wat de app van de server hoort) | [releaseschakelaars](../releaseschakelaars/spec.md) |
| **Demo** | "Demo" | `backend/demo` | De app met voorbeeldgegevens, zonder server | [frontend-contract-en-demo](../frontend-contract-en-demo/spec.md) |
| **Upstream** | – | `upstream` | OpenWork, de repository waar BonzaiWork een fork van is | [upstream-fork](../upstream-fork/spec.md) |

**Woorden met meer dan één betekenis:**

- *agent*: My agent, de agent van de rondes op Voor jou, en in de engine de beschrijving waarmee een sessie draait (`agent.md`);
- *sessie*: in de app een gesprek; in de engine `session`, waar ook een subtaak een eigen `session` heeft;
- *brein*: My agent of teamkennis;
- *gesprek*: in oudere documenten een sessie, en soms een opname;
- *connectie*: een dienst voor de AI. De verbinding met LiteLLM is iets anders ("Connected" in de instellingen).

## 4. Doelen en wat er bewust niet is

### 4.1 Doelen

- **D-1** Een niet-technische gebruiker werkt met AI aan zijn eigen bestanden, met één installatie en één sleutel.
- **D-2** De AI kent de gebruiker en zijn werk in elke sessie, en de gebruiker kan zien en terugdraaien wat er in zijn notities
  veranderde.
- **D-3** Niets blijvends in de vaste bestanden van de agent, en niets naar anderen, zonder een klik van de gebruiker.
  Dit geldt voor wat BonzaiWork zelf aanbiedt, niet voor hulpmiddelen van een connectie en commando's in de shell (BG-22).
  En in een sessie van My agent zelf is het voor `AGENTS.md`, `SOUL.md` en `USER.md` alleen een instructie: het gewone
  schrijfhulpmiddel kan ze zonder kaart wijzigen (BG-25).
- **D-4** Eén plek voor modellen, sleutels en kosten: LiteLLM.
- **D-5** Een nieuwe versie van OpenWork overnemen blijft klein werk.
- **D-6** De app is eerlijk over wat ze niet kan.
- **D-7** Het product is uit de specificaties opnieuw te bouwen
  ([besluit van 25 december 2026](../../kennisbank/knowledge/besluiten/platform/specificaties-voor-het-hele-product.md)).

### 4.2 Wat er bewust niet is

| Niet | Waarom | Herkomst |
|---|---|---|
| Een eigen catalogus van modellen | De keuze van modellen ligt op één plek, LiteLLM (E4). De catalogus van OpenWork ophalen mag niet (E6) | [geen-modelcatalogus](../../kennisbank/knowledge/besluiten/platform/geen-modelcatalogus.md) |
| Een tweede provider of een terugval, ook niet tijdelijk | E4 | [litellm-enige-provider](../../kennisbank/knowledge/besluiten/platform/litellm-enige-provider.md) |
| Aangepaste code van OpenWork waar importeren kan | E3 | [gouden regel](../../kennisbank/knowledge/eisen/gouden-regel.md) |
| De beheerdienst van OpenWork voor organisaties | Die staat in `ee` (E7) en hoort bij de cloud van OpenWork (E6) | [referentie](../../referentie.md) |
| Een losse sessie zonder project | Aan het project hangen map, sleutel en geschiedenis | [project-is-workspace](../../kennisbank/knowledge/besluiten/platform/project-is-workspace.md) |
| Meer agents om uit te kiezen | De keuze van het project bepaalt al de context en de key; het ontwerpsysteem kent geen keuze van agent | [een-agent](../../kennisbank/knowledge/besluiten/functies/een-agent.md) |
| Mail die de AI zelf verstuurt via de mailkoppeling van BonzaiWork | Een fout bericht naar buiten is niet terug te draaien | [alleen-gebruiker-verstuurt](../../kennisbank/knowledge/besluiten/functies/alleen-gebruiker-verstuurt.md) |
| Teamkennis en eigen opslag online in de eerste release | De eigenaar koos voor een persoonlijke eerste release | [eerste-release-persoonlijk](../../kennisbank/knowledge/besluiten/platform/eerste-release-persoonlijk.md) |
| Vanzelf bijwerken van de app | De eerste release heeft geen updatekanaal | [eerste-release-persoonlijk](../../kennisbank/knowledge/besluiten/platform/eerste-release-persoonlijk.md) |
| Een bestand bewerken in het documentpaneel | Het paneel is om te lezen | [documentpaneel](../documentpaneel/spec.md) |
| Specificaties van de standaardonderdelen van OpenWork | BonzaiWork past ze niet aan; alleen het koppelvlak hoort erbij | [specificaties-voor-het-hele-product](../../kennisbank/knowledge/besluiten/platform/specificaties-voor-het-hele-product.md) |

## 5. Wie ermee te maken heeft

| Rol | Wat hij doet | Waar hij het merkt |
|---|---|---|
| **Gebruiker** | Werkt in de app. Is niet technisch, en hoeft niets te weten van git, modellen of servers. Kan in de desktop-app ook een vlag of noodrem zetten, met een eigen variabele in Settings (FR-042) | Alle onderwerpen onder App, Breinen en Werken |
| **Beheerder** | Geeft de Bonzai Key, beheert de modellen en budgetten in LiteLLM, en kan met een omgevingsvariabele functies aan- of uitzetten | [litellm-en-keys](../litellm-en-keys/spec.md), [releaseschakelaars](../releaseschakelaars/spec.md) |
| **Bouwer** | Maakt een installer, met het adres van LiteLLM en de andere instellingen erin | [desktop-en-verpakking](../desktop-en-verpakking/spec.md) |
| **Ontwikkelaar**, mens of agent | Wijzigt de code, volgt specificatie, plan en bouw, en neemt nieuwe versies van OpenWork over | [ontwikkelproces](../ontwikkelproces/spec.md), [spec-driven-development](../spec-driven-development/spec.md), [upstream-fork](../upstream-fork/spec.md) |
| **Teamlid** **[VLAG UIT]** | Deelt en ontvangt teamkennis | [teamkennis](../teamkennis/spec.md) |
| **De eigenaar van BonzaiWork** | Beslist over het product en over de open vragen van §14 | dit document |
| **De AI** | Leest, schrijft en stelt voor. Is geen gebruiker en mag niets goedkeuren | [engine-en-toegang](../engine-en-toegang/spec.md) |

## 6. Gebruikersverhalen en acceptatiescenario's

Deze verhalen gaan over onderwerpen heen: ze lopen een reis van begin tot eind. De randen van elke stap staan in de verhalen van
het onderwerp zelf.

### US-1 Van installatie tot het eerste antwoord (P1)

Een nieuwe gebruiker heeft de app en een Bonzai Key, en wil aan het werk. Onderwerpen:
[desktop-en-verpakking](../desktop-en-verpakking/spec.md), [onboarding](../onboarding/spec.md),
[litellm-en-keys](../litellm-en-keys/spec.md), [my-agent](../my-agent/spec.md), [projecten](../projecten/spec.md),
[chat](../chat/spec.md).

**Waarom P1.** Zonder deze reis is er geen gebruiker.
**Los te toetsen.** De smoketest van de verpakte Linux-app doorloopt haar met een leeg profiel en een nagebouwde LiteLLM.

1. **Gegeven** een nieuwe installatie, **wanneer** de app opent, **dan** staat er één scherm, "What are you working on?", met een
   naam, vier starters en een veld voor de Bonzai Key. Het adres van LiteLLM hoeft hij niet in te vullen.
2. **Gegeven** een naam en een geldige key, **wanneer** hij op "Create project" klikt, **dan** ontstaan eerst My agent in
   `~/BonzaiWork/Mijn agent` en daarna het project in `10 Projects/` daarin, en opent het project.
3. **Gegeven** het nieuwe project, **wanneer** hij daar een vraag typt en verstuurt, **dan** ontstaat een sessie, staat zijn vraag meteen in beeld en komt het
   antwoord van een model van LiteLLM.
4. **Gegeven** een engine die nog opstart, **dan** staat er in de app boven de pagina "The AI service is starting. The first time
   takes a moment." Op het eerste scherm staat die balk niet (FR-116 van [app-shell](../app-shell/spec.md)).
5. **Gegeven** een key die LiteLLM weigert, **wanneer** hij op "Create project" klikt, **dan** blijft hij op het eerste scherm, met de reden onder het keyveld. Een tweede
   poging gaat verder waar de eerste stopte.
6. **Gegeven** een server die My agent niet kan maken, **wanneer** het eerste scherm opent, **dan** is de knop uit, zegt het scherm waarom, en is er niets half
   gemaakt.
7. **Gegeven** een voltooide eerste start, **wanneer** hij de app later opent, **dan** komt hij op Voor jou en niet op het
   eerste scherm.

### US-2 Werken in een project en het resultaat lezen (P1)

De gebruiker begint een nieuwe klus en laat de AI een document maken. Onderwerpen: [projecten](../projecten/spec.md),
[sessies](../sessies/spec.md), [modellen](../modellen/spec.md), [chat](../chat/spec.md),
[documentpaneel](../documentpaneel/spec.md).

**Waarom P1.** Dit is het dagelijkse werk.
**Los te toetsen.** Met de hand in een echte app of de demo. Een test van de hele reis is niet gevonden; de onderdelen hebben
eigen tests.

1. **Gegeven** een gebruiker met My agent, **wanneer** hij "New project" kiest en een naam geeft, **dan** ontstaat een map met één
   notitie over het project, en kan hij meteen typen.
2. **Gegeven** een nieuwe sessie, **dan** staat het model op het standaardmodel van het project, in de regel "Auto · Executor".
3. **Gegeven** een verstuurde vraag, **wanneer** de AI werkt, **dan** ziet hij elke stap als een gewone zin. **Wanneer** het
   antwoord klaar is, **dan** klappen de stappen in tot één regel.
4. **Gegeven** een beurt waarin de AI een bestand schreef met een bewerkhulpmiddel, **dan** staat er een kaart onder het antwoord.
   **Wanneer** hij "Open beside reply" kiest, **dan** opent het bestand naast de sessie. Vanzelf opent het nooit.
5. **Gegeven** een bestand dat het paneel niet kan tonen, zoals een Office-bestand of een pdf, **dan** zegt het paneel dat in één
   zin.
6. **Gegeven** een werkende AI, **wanneer** hij nog een bericht verstuurt, **dan** komt het in de wachtrij en gaat het weg
   zodra de beurt klaar is. De wachtrij staat alleen in het geheugen, en een bericht dat daarna niet te versturen is, is weg (BG-01
   van [chat](../chat/spec.md)).
7. **Gegeven** een fout door de key, het budget of de dienst, **dan** staat ze bij de beurt waar ze gebeurde, met een volgende
   stap.
8. **Gegeven** een sessie die hij later zoekt, **dan** vindt hij haar in de zijbalk, op "Sessions" en in het project. Zoeken in de
   tekst van berichten werkt alleen in de demo **[DEMO]**.

### US-3 De AI vraagt, de gebruiker beslist (P1)

De AI wil iets doen waar ze toestemming voor nodig heeft, terwijl de gebruiker ergens anders is. Onderwerpen:
[engine-en-toegang](../engine-en-toegang/spec.md), [chat](../chat/spec.md), [voor-jou](../voor-jou/spec.md),
[app-shell](../app-shell/spec.md).

**Waarom P1.** Dit is de belofte van het product: de mens beslist.
**Los te toetsen.** De proeven met de echte engine toetsen de regels; de kaarten zijn te bekijken in de demo.

1. **Gegeven** een vraag om toestemming, **dan** wacht de beurt en staat er een kaart aan het eind van het antwoord.
2. **Gegeven** een sessie in een project die niet open is, **dan** staat dezelfde vraag op Voor jou onder "Waiting for you", en
   kan de gebruiker daar beslissen zonder de pagina te verlaten.
3. **Gegeven** zo'n kaart, **wanneer** hij toestaat, **dan** gaat de sessie door. **Wanneer** hij weigert, **dan** gebeurt de handeling niet en hoort de AI
   dat.
4. **Gegeven** iets wat een vaste regel verbiedt, zoals git of de map van de app zelf, **dan** gebeurt het niet, zonder vraag. Via
   de shell is de regel te omzeilen (BG-01).
5. **Gegeven** een vraag in een sessie van My agent, **dan** staat ze niet op Voor jou maar alleen in My agent (BG-11).
6. **Gegeven** een gewoon commando in de shell dat geen regel raakt, **dan** draait het zonder vraag, ook als het iets verstuurt of
   weghaalt (BG-22).

### US-4 De agent leert de gebruiker kennen, en niets raakt kwijt (P1)

De gebruiker zegt hoe hij iets wil, en wil dat dit voortaan overal geldt. Onderwerpen: [my-agent](../my-agent/spec.md),
[my-agent-opslag](../my-agent-opslag/spec.md), [werkwijzen-en-skills](../werkwijzen-en-skills/spec.md).

**Waarom P1.** Dit onderscheidt BonzaiWork van een los chatvenster, en vertrouwen vraagt een weg terug.
**Los te toetsen.** De proef van My agent met de echte engine (`packages/bonzaiwork-brains/e2e/brains.e2e.ts`).

1. **Gegeven** een sessie in een willekeurig project, **wanneer** de gebruiker zegt iets te onthouden, **dan** stelt de AI een
   voorkeur voor op een kaart. **Wanneer** hij toevoegt, **dan** geldt ze in elke volgende sessie, in elk project.
2. **Gegeven** een voorstel voor `USER.md` of `SOUL.md`, **dan** kan hij het goedkeuren ("Update"), aanpassen ("Edit") of
   weigeren ("Deny"). Zonder klik verandert er langs deze weg niets.
3. **Gegeven** een notitie die de AI wijzigde, **wanneer** My agent 15 seconden stil is, **dan** staat de wijziging in de
   geschiedenis, onder de titel van de sessie.
4. **Gegeven** een wijziging in de geschiedenis, **wanneer** hij een notitie terugzet of een beurt ongedaan maakt, **dan** is dat een nieuwe wijziging en blijft de geschiedenis
   heel. Kon eigen werk niet worden vastgelegd, bijvoorbeeld door een geheim, dan overschrijft het terugzetten van een notitie de tekst
   die nog niet in de geschiedenis stond (BG-33).
5. **Gegeven** een notitie met iets dat op een wachtwoord lijkt, **dan** wordt er niets vastgelegd tot het weg is, en zegt een
   kaart op de pagina My agent dat. Een hernoemde of verplaatste notitie slaat deze controle over (BG-26).
6. **Gegeven** een bestand dat geen Markdown is, **dan** heeft het geen geschiedenis (BG-16).
7. **Gegeven** een skill die de gebruiker maakt voor alle projecten, **dan** kan de AI haar in elk project gebruiken.

### US-5 De dag beginnen en afsluiten (P2)

De gebruiker wil weten waar hij begint. Onderwerpen: [voor-jou](../voor-jou/spec.md), [agent-rondes](../agent-rondes/spec.md),
[taken](../taken/spec.md).

**Waarom P2.** De pagina werkt ook zonder; het werk van de agent staat uit tot de gebruiker het aanzet.
**Los te toetsen.** De tests van `packages/bonzaiwork-today`, en de demo met `?agent=leeg` en `?agent=avond`. Met een echte
Microsoft 365 **[NIET GEMETEN]**.

1. **Gegeven** een nieuwe installatie, **dan** staat de agent uit: Voor jou toont wat wacht en wat loopt, en Taken zegt alleen
   hoe je hem aanzet.
2. **Gegeven** een agent die uit staat, **wanneer** hij "Your agent works on For you and Tasks" aanzet, **dan** verschijnen zijn taken uit de notities, en kiest de
   agent er één onder "Start here".
3. **Gegeven** een taak onder "Start here", **wanneer** hij "Start" kiest, **dan** begint er een sessie in het project van die taak.
4. **Gegeven** een taak uit een notitie, **wanneer** hij haar afvinkt, **dan** staat het vakje in zijn notitie aan. Er is geen aparte lijst.
5. **Gegeven** mail en agenda aan, **dan** legt de agent een antwoord in concept klaar. Versturen doet alleen de gebruiker, op de
   geopende kaart.
6. **Gegeven** het einde van de dag, **wanneer** hij "Close the day" kiest, **dan** kiest hij ook waarmee hij morgen begint.
7. **Gegeven** een nieuwe taak en een `taken.md` groter dan 512 KiB, **dan** gaat het mis: het bestand wordt vervangen (BG-17).

### US-6 Terugkerend werk laten doen (P2)

De gebruiker wil elke maandag een overzicht. Onderwerpen: [routines](../routines/spec.md), [voor-jou](../voor-jou/spec.md),
[sessies](../sessies/spec.md).

**Waarom P2.** Het bouwt voort op gewone sessies.
**Los te toetsen.** `packages/bonzaiwork-routines/test/routines.test.ts`.

1. **Gegeven** een actieve routine en een open app, **wanneer** haar tijd komt, **dan** start er binnen ongeveer een halve minuut
   een nieuwe sessie in haar project.
2. **Gegeven** een app die op dat moment dicht was en meer dan 10 minuten later opengaat, **dan** haalt BonzaiWork de keer niet in. De
   app zegt dat hij gemist is, en de gebruiker kan "Run now" kiezen. Gaat de app binnen 10 minuten open, **dan** probeert BonzaiWork de
   keer alsnog te starten (FR-007 van [routines](../routines/spec.md)). Dat mislukt waarschijnlijk, omdat de engine dan nog opstart
   (RG-01 daar, afgeleid uit de code).
3. **Gegeven** een run die toestemming nodig heeft, **dan** wacht de sessie, en staat de vraag op Voor jou als het project daar
   meetelt.
4. **Gegeven** een project dat hij verwijdert, **dan** blijven de routines ervan bestaan (BG-12).

### US-7 De agent laten dromen (P3)

De gebruiker wil dat zijn agent hem beter leert kennen zonder dat hij er iets voor hoeft te doen. Onderwerpen:
[dromen](../dromen/spec.md), [routines](../routines/spec.md), [my-agent](../my-agent/spec.md).

**Waarom P3.** Het staat uit, en alles werkt zonder.
**Los te toetsen.** `packages/bonzaiwork-brains/test/dream.test.ts`.

1. **Gegeven** een nieuwe installatie, **dan** staat dromen uit, omdat dan de tekst van alle sessies opnieuw naar een model gaat.
2. **Gegeven** dromen uit, **wanneer** hij "Your agent dreams at night" aanzet, **dan** verschijnt een routine die elke nacht om 03:00 draait.
3. **Gegeven** een droom met een voorstel, **dan** staat er een kaart op Voor jou. Zonder klik verandert er niets.
4. **Gegeven** een app die 's nachts dicht was, **dan** droomt de agent één keer nadat de app weer opengaat.
5. **Gegeven** een installatie met `BONZAIWORK_DREAMING=0`, **dan** kan niemand dromen aanzetten.

### US-8 Zien wat deze versie niet kan (P1)

De gebruiker van de eerste release mag niet denken dat iets werkt terwijl het niet zo is. Onderwerpen:
[releaseschakelaars](../releaseschakelaars/spec.md), [frontend-contract-en-demo](../frontend-contract-en-demo/spec.md),
[opnames](../opnames/spec.md), [instellingen](../instellingen/spec.md).

**Waarom P1.** Dit is de eerste release die een gebruiker krijgt.
**Los te toetsen.** Start een build zonder variabelen en loop de lijst van §9.3 na. De regels voor de vlaggen hebben tests.

1. **Gegeven** een functie achter een releasevlag die uit staat, **dan** is er in de app niets van te zien, en krijgt de AI haar
   hulpmiddelen niet.
2. **Gegeven** een functie die de server of deze versie niet heeft, zoals opnames, **dan** staat de plek er met een slot en de
   reden. Bij opnames is dat "Recording is not available in this version yet. Ask your administrator when it will be available."
3. **Gegeven** een vlag die aan stond en weer uitgaat, **wanneer** de app herstart, **dan** is de functie weg en zijn de gegevens
   er nog.
4. **Gegeven** een waarde voor een vlag die niet precies `true` is, **dan** staat ze uit.
5. **Gegeven** een server die traag start, **dan** kan een functie ten onrechte lijken te ontbreken tot de app opnieuw laadt
   (BG-13).

### US-9 Kennis delen met het team (P3) **[VLAG UIT]**

De gebruiker wil één notitie bij zijn collega's krijgen, en de rest niet. Onderwerpen: [teamkennis](../teamkennis/spec.md),
[projecten](../projecten/spec.md), [taken](../taken/spec.md).

**Waarom P3.** Gebouwd, maar niet in de eerste release.
**Los te toetsen.** De proeven van `packages/bonzaiwork-brains`, met de vlag aan. In de demo staat teamkennis aan.

1. **Gegeven** de vlag aan en een project met teamkennis, **wanneer** hij `/share` typt, **dan** maakt de AI een voorstel en toont
   een kaart de volledige tekst die weggaat.
2. **Gegeven** die kaart, **wanneer** hij "Share" kiest, **dan** gaat precies dat naar het team. Kiest hij "Do not share", dan gaat er niets.
3. **Gegeven** teamkennis van een collega, **dan** laadt BonzaiWork daar alleen tekst van, nooit code of instellingen.
4. **Gegeven** de vlag uit, **dan** is delen nergens te zien, blijft een eerdere kopie van teamkennis op de schijf staan, en krijgt
   de AI die niet mee.

### US-10 De AI laten werken met een andere dienst (P2)

De gebruiker wil dat de AI in een project zijn takensysteem kan lezen. Onderwerpen: [connecties](../connecties/spec.md),
[personal-connections](../personal-connections/spec.md), [chat](../chat/spec.md).

**Waarom P2.** Veel werk staat niet in bestanden, maar een project is zonder connectie al bruikbaar.
**Los te toetsen.** Met de hand, met een echte dienst; de tests staan bij connecties.

1. **Gegeven** een project, **wanneer** hij in de instellingen onder "Access" een connectie toevoegt die om een aanmelding vraagt,
   **dan** staat er "Sign-in required" met de knop "Sign in again". **Wanneer** hij die kiest, **dan** opent de aanmelding in zijn eigen
   browser. Vanzelf start de aanmelding niet.
2. **Gegeven** een verbonden dienst, **dan** kan de AI haar gebruiken in dat project en in geen ander.
3. **Gegeven** `bonzaiworkPersonalConnections` aan **[VLAG UIT]**, **dan** beheert hij een connectie één keer in My agent en staat ze
   in elk project aan, tot een project haar uitzet.
4. **Gegeven** een hulpmiddel van een connectie dat iets verstuurt of wijzigt, **dan** vraagt BonzaiWork daar zelf geen
   toestemming voor (BG-20 van connecties).

### US-11 Een fout melden (P2)

De gebruiker loopt vast en wil dat iemand het oplost. Onderwerp: [feedback](../feedback/spec.md).

**Waarom P2.** Zonder melding weten de makers niet wat er misgaat; de app verstuurt zelf niets.
**Los te toetsen.** De smoketest opent de dialoog en slaat een rapport op.

1. **Gegeven** een fout, **wanneer** hij "Send feedback" kiest, **dan** ziet hij de schermfoto en de opgeschoonde logs die mee
   kunnen, en kan hij de schermfoto uitzetten.
2. **Gegeven** het rapport, **wanneer** hij "Continue on GitHub" kiest, **dan** staan de bestanden in Downloads en opent een ingevuld formulier. Hij
   verstuurt het zelf; de app verstuurt niets.
3. **Gegeven** een openbare repository, **dan** kan iedereen lezen wat hij verstuurt (BG-21).

### US-12 Het product bekijken zonder installatie (P3)

Een reviewer of ontwerper wil de schermen zien. Onderwerp: [frontend-contract-en-demo](../frontend-contract-en-demo/spec.md).

**Waarom P3.** Het is voor wie bouwt en beoordeelt.
**Los te toetsen.** Open de app in een gewone browser.

1. **Gegeven** een browser zonder server, **wanneer** de app opent, **dan** draait de demo, met het label "Demo" en "Sample data in
   this browser. Nothing is sent to a server."
2. **Gegeven** de demo, **dan** toont ze ook teamkennis, eigen opslag online en persoonlijke connecties, die in de eerste release
   uit staan. Met `?teamKnowledge=0`, `?remotePersonalStorage=0` en `?personalConnections=0` ziet hij de app zonder.
3. **Gegeven** opnames, leden en de zichtbaarheid van een project, **dan** staan die ook in de demo op slot.
4. **Gegeven** de desktop-app, **wanneer** ze start, **dan** gebruikt ze altijd de echte server en nooit de demo, ook als de server niet
   antwoordt (FR-060).

### US-13 Een nieuwe versie van OpenWork overnemen (P2)

Een ontwikkelaar wil de verbeteringen van OpenWork meenemen. Onderwerpen: [upstream-fork](../upstream-fork/spec.md),
[ontwikkelproces](../ontwikkelproces/spec.md).

**Waarom P2.** Uitstel maakt elke volgende keer groter.
**Los te toetsen.** Een proefmerge op een wegwerpkopie van de repository.

1. **Gegeven** een nieuwe release die niet botst, **dan** maakt de dagelijkse controle een branch en een PR met een rapport.
   Mergen doet een mens.
2. **Gegeven** een release die botst met een bestand uit `PATCHES.md`, **dan** mislukt het maken van de PR (BG-04).
3. **Gegeven** een wijziging in een bestand van OpenWork zonder regel in `PATCHES.md`, **dan** faalt de controle.

### US-14 Een onderdeel wijzigen of herbouwen (P2)

Een ontwikkelaar of ontwikkelagent wil iets veranderen zonder een eerder besluit te breken. Onderwerpen:
[spec-driven-development](../spec-driven-development/spec.md), [ontwikkelproces](../ontwikkelproces/spec.md).

**Waarom P2.** De eigenaar wil BonzaiWork uit de specificaties opnieuw kunnen bouwen.
**Los te toetsen.** Kies een onderdeel uit §9.2 en ga na of specificatie en plan samen genoeg zeggen. Een herbouw is nog niet
geprobeerd **[NIET GEMETEN]**.

1. **Gegeven** een onderdeel van BonzaiWork, **dan** staat het in §9.2, met een specificatie en een plan.
2. **Gegeven** een wijziging, **dan** verandert eerst de specificatie, dan het plan, dan de code, in dezelfde PR.
3. **Gegeven** een eis die niet haalbaar blijkt, **dan** gaat die terug naar de eigenaar en wordt de specificatie niet stil aan de
   code aangepast.
4. **Gegeven** een herbouw, **dan** zijn de besluiten van §14.2 eerst genomen.

## 7. Functionele eisen

Elke eis geldt voor het hele product. Tussen haakjes staan de reden en de herkomst; de link wijst naar de uitwerking.

### A. De opdracht en de grenzen

- **FR-001** De gebruiker heeft na één installatie en één sleutel geen ander programma nodig voor My agent, projecten, sessies,
  taken en routines (E1). Uitzondering: mail en agenda lezen vraagt een lokale server voor Microsoft 365, en de standaardopdracht
  daarvoor vraagt Node ([agent-rondes](../agent-rondes/spec.md), BG-07 daar). Teamkennis en eigen opslag online **[VLAG UIT]**
  gebruiken de SSH van het systeem ([desktop-en-verpakking](../desktop-en-verpakking/spec.md), NFR-01 daar).
- **FR-002** Alle schermen zijn van BonzaiWork zelf en gebruiken geen code uit `apps/app` (E2;
  [frontend-contract-en-demo](../frontend-contract-en-demo/spec.md)).
- **FR-003** Eigen code staat in eigen mappen (E3, §2.4; [upstream-fork](../upstream-fork/spec.md)).
- **FR-004** Elke wijziging in een bestand van OpenWork staat met een reden in `PATCHES.md`, en een controle faalt als dat niet zo
  is (E3; [upstream-fork](../upstream-fork/spec.md)).
- **FR-005** De server krijgt zijn onderdelen van BonzaiWork via één algemeen aanhaakpunt, `OPENWORK_SERVER_HOOKS` (één plek om te
  onderhouden in plaats van veel; `server-hooks-aanhaakpunt`; [upstream-fork](../upstream-fork/spec.md)).
- **FR-006** De app stuurt zelf geen verzoek naar `*.openworklabs.com` (E6). De regel "Docs" in het menu Help opent wel een pagina
  van OpenWork in de browser, als de gebruiker erop klikt ([desktop-en-verpakking](../desktop-en-verpakking/spec.md)).
- **FR-007** Er zit geen code uit `ee` in BonzaiWork (E7). De enige regels die BonzaiWork aan het pakket daarvan toevoegt, zijn de
  verplichte regels voor de vlaggen ([plan.md](plan.md) §3; [upstream-fork](../upstream-fork/spec.md)).

### B. Modellen en sleutels

- **FR-008** Elk verzoek aan een model gaat naar LiteLLM. Een andere provider is niet te kiezen en niet via een configbestand toe te
  voegen (E4; [litellm-en-keys](../litellm-en-keys/spec.md)). Bewezen voor engine v2 (BG-09).
- **FR-009** De lijst van modellen is precies wat de Bonzai Key in LiteLLM biedt (`geen-modelcatalogus`;
  [modellen](../modellen/spec.md)).
- **FR-010** De engine en de AI krijgen de echte key nooit. De engine praat met een route op dezelfde computer, en de server zet de
  key erop (E5; [litellm-en-keys](../litellm-en-keys/spec.md)).
- **FR-011** De key staat versleuteld op het apparaat, met de sleutelhanger van het systeem (E5;
  [litellm-en-keys](../litellm-en-keys/spec.md)). Kan een apparaat dat niet, dan blijft de key alleen in het geheugen.
- **FR-012** Een build werkt met één key per gebruiker (de standaard) of één key per project
  (`key-per-gebruiker-of-project`; [litellm-en-keys](../litellm-en-keys/spec.md)).
- **FR-013** Het adres van LiteLLM zit in de build; de gebruiker vult het niet in (`litellm-url-ingebakken`;
  [desktop-en-verpakking](../desktop-en-verpakking/spec.md)).

### C. Gegevens van de gebruiker

- **FR-014** My agent, projecten, sessies, taken, routines en instellingen staan op de computer van de gebruiker. In de eerste
  release gaat er niets van naar een opslag elders (`eerste-release-persoonlijk`;
  [my-agent-opslag](../my-agent-opslag/spec.md)).
- **FR-015** Notities en taken zijn gewone Markdown-bestanden die zonder BonzaiWork te lezen zijn
  (`taken-als-checkbox`; [my-agent](../my-agent/spec.md), [taken](../taken/spec.md)).
- **FR-016** BonzaiWork bewaart vanzelf een geschiedenis van de Markdown in My agent, met daarin de projecten. De AI speelt daar
  geen rol in (`sync-is-code`; [my-agent-opslag](../my-agent-opslag/spec.md)).
- **FR-017** Sessies staan in een eigen database van BonzaiWork en raken die van een losse OpenCode niet
  (`eigen-v2-geschiedenis`; [engine-en-toegang](../engine-en-toegang/spec.md)). Uitzondering: staan er al sessies in de eigen
  v2-database van de server van OpenWork, dan blijft die in gebruik, zodat bestaande sessies niet verdwijnen. Anders gaat een
  ingestelde `OPENCODE_DB` voor, en pas daarna geldt de eigen database. De keuze wordt bewaard en verandert niet meer (FR-013 tot en
  met FR-015 daar).
- **FR-018** Een project weghalen haalt het uit de app en laat map en bestanden staan (`code`; reden niet vastgelegd;
  [projecten](../projecten/spec.md)).

### D. Projecten en sessies

- **FR-019** Elke sessie, routine en taak hoort bij precies één project of bij My agent (`project-is-workspace`;
  [projecten](../projecten/spec.md)).
- **FR-020** Een project is een map in `10 Projects/` van My agent (`project-staat-in-het-persoonlijke-brein`;
  [projecten](../projecten/spec.md)).
- **FR-021** De app gebruikt alleen engine v2 (`alleen-engine-v2`; [engine-en-toegang](../engine-en-toegang/spec.md)).
- **FR-022** Een sessie is alleen voor de gebruiker zelf (`sessies-prive`; [sessies](../sessies/spec.md)).
- **FR-023** Een bestand dat de AI maakte, opent alleen als de gebruiker dat vraagt (`S5` van `DESIGN.md`: niets
  opent vanzelf of neemt de focus over; [documentpaneel](../documentpaneel/spec.md)).
- **FR-024** Een fout staat op de plek waar ze gebeurde, met wat de gebruiker kan doen (`fouten-op-hun-plek`;
  [chat](../chat/spec.md), [ontwerpsysteem-en-teksten](../ontwerpsysteem-en-teksten/spec.md)).

### E. De AI en de gebruiker

- **FR-025** Er is één agent: My agent (`een-agent`; [my-agent](../my-agent/spec.md)).
- **FR-026** `AGENTS.md`, `_meta/voorkeuren.md`, `SOUL.md` en `USER.md` van My agent gaan mee in elke sessie (`S3`,
  `voorkeuren-via-kaart`; [my-agent](../my-agent/spec.md)).
- **FR-027** Een voorkeur en een wijziging in `USER.md` of `SOUL.md` stelt de AI voor op een kaart; pas na een klik schrijft de
  server (`voorkeuren-via-kaart`, `S3`; [my-agent](../my-agent/spec.md)). Voor `USER.md` en `SOUL.md` in een sessie van My agent
  zelf is dit alleen een instructie (BG-01 van my-agent), en met `bonzaiworkRootChats` aan **[VLAG UIT]** ook in een projectsessie die
  in de root draait (BG-9 van [project-chat-root](../project-chat-root/spec.md)). Voor `AGENTS.md` geldt daar hetzelfde: de AI hoort het
  niet zelf te wijzigen, maar geen harde regel houdt het gewone schrijfhulpmiddel tegen (BG-25).
- **FR-028** De AI verstuurt geen mail via de mailkoppeling van BonzaiWork. Alleen een handeling van de gebruiker op de geopende kaart
  doet dat (`alleen-gebruiker-verstuurt`; [agent-rondes](../agent-rondes/spec.md)). Een zelf toegevoegde connectie valt hier niet onder
  (BG-22).
- **FR-029** De AI krijgt geen git, en geen sleutels of wachtwoorden van BonzaiWork (`sync-is-code`;
  [engine-en-toegang](../engine-en-toegang/spec.md)). Dit is een vangrail (BG-01).
- **FR-030** De AI vraagt eerst voordat ze mail of agenda leest. In de eigen rondes van de agent antwoordt de server, omdat de
  gebruiker die zelf aanzette. Met teamkennis aan vraagt ze ook voordat ze de kennis van een ander project leest; met teamkennis uit
  is dat hulpmiddel voor haar geweigerd. My agent, met alle projecten in `10 Projects/`, leest ze altijd zonder te vragen (`code`;
  [engine-en-toegang](../engine-en-toegang/spec.md), FR-060 en FR-067 daar).
- **FR-031** **[VLAG UIT]** Er gaat alleen iets naar het team na een akkoord op een kaart die de volledige tekst toont
  (`delen-op-verzoek`; [teamkennis](../teamkennis/spec.md)). Drie handelingen van de gebruiker zelf gaan zonder kaart, en ook het
  inrichten van een lege repository van het team verstuurt het sjabloon zonder kaart, met bestanden die geen Markdown zijn (FR-009, K2
  en OV-13 daar).
- **FR-032** Wat de agent uit zichzelf doet, staat uit tot de gebruiker het aanzet: de rondes, mail, agenda en dromen
  (`T10`, `dromen`; [agent-rondes](../agent-rondes/spec.md), [dromen](../dromen/spec.md)).
- **FR-033** Werk op een schema gebeurt alleen met de app open; een routine die meer dan 10 minuten te laat is, is gemist en wordt
  gemeld, niet ingehaald. Dromen haalt de laatste keer één keer in (`R1`, `S4`; [routines](../routines/spec.md), [dromen](../dromen/spec.md)).

### F. Live, demo en op slot

- **FR-034** De echte app toont nooit voorbeeldgegevens (`V2-6`, `live-doet-niet-alsof`;
  [frontend-contract-en-demo](../frontend-contract-en-demo/spec.md)).
- **FR-035** Wat de server niet kan, staat op slot met één zin als reden, en geeft bij aanroep een fout (`V2-6`, `P4`;
  [frontend-contract-en-demo](../frontend-contract-en-demo/spec.md)).
- **FR-036** De app vraagt bij het laden aan de server wat hij kan, en leidt daar de rest uit af (`live-doet-niet-alsof`;
  [releaseschakelaars](../releaseschakelaars/spec.md)).
- **FR-037** De demo draait zonder server, met een label, en bevat geen namen van echte personen of organisaties
  (`demo-zonder-namen-van-personen`; [frontend-contract-en-demo](../frontend-contract-en-demo/spec.md)).
- **FR-038** **[DEMO]** Verbruik en budget, zoeken in berichten en opdrachten voor alle projecten werken in de demo en staan in de
  echte app op slot, omdat de server er geen route voor heeft (`V2-6`;
  [frontend-contract-en-demo](../frontend-contract-en-demo/spec.md), [instellingen](../instellingen/spec.md)).
- **FR-039** **[OP SLOT]** Opnames, dicteren, leden en de zichtbaarheid van een project staan in de echte app én in de demo op slot
  (`P4`, voor dicteren `V2-5`; [opnames](../opnames/spec.md), [chat](../chat/spec.md), [projecten](../projecten/spec.md)).

- **FR-058** Elk scherm toont bij laden een skelet, bij leeg een zin met hoogstens één volgende stap, en bij een fout de fout op de plek
  zelf, met "Retry" als opnieuw proberen zin heeft (`fouten-op-hun-plek` voor de fout, `code` voor de rest;
  [ontwerpsysteem-en-teksten](../ontwerpsysteem-en-teksten/spec.md)). Bij een lijst die niet laadt, houdt de app zich er niet overal aan
  (BG-18).
- **FR-059** Antwoordt de lokale server niet, dan toont de app "The local server is not responding" met "Retry", in plaats van een lege
  app. Start de engine niet, dan blijft de app te gebruiken voor wat geen engine nodig heeft, en krijgt een verzoek dat haar wel nodig
  heeft na hoogstens 120 seconden een fout (`code`; [app-shell](../app-shell/spec.md), [chat](../chat/spec.md)).
- **FR-060** De app kiest één keer, bij het starten, tussen de echte server en de demo. In de desktop-app is het altijd de echte
  server. Een ontwikkelbuild met `?server=…&token=…` in het adres gebruikt die server ook. In elk ander geval start de demo, bedoeld voor
  ontwikkelen en het beoordelen van ontwerpen (`code`; [frontend-contract-en-demo](../frontend-contract-en-demo/spec.md)).

### G. Schakelaars en de eerste release

- **FR-040** Zichtbaar nieuw gedrag zit achter een schakelaar die zonder nieuwe release uit kan (regel van `AGENTS.md`;
  [releaseschakelaars](../releaseschakelaars/spec.md)). Bestaande afwijkingen staan in K6.
- **FR-041** Vier functies staan achter een releasevlag die standaard uit staat: teamkennis (`bonzaiworkTeamKnowledge`), eigen
  opslag online voor My agent (`bonzaiworkPersonalRemote`), persoonlijke connecties (`bonzaiworkPersonalConnections`) en
  projectsessies in de root van My agent (`bonzaiworkRootChats`) (`eerste-release-persoonlijk`;
  [releaseschakelaars](../releaseschakelaars/spec.md)).
- **FR-042** Een vlag geldt per computer, wordt bij de start gelezen en is alleen aan bij de waarde `true`. In de desktop-app kan ook de
  gebruiker een vlag of noodrem zetten, met een eigen variabele onder "Personal variables" in Settings; dat geldt na een herstart
  (FR-014 van [releaseschakelaars](../releaseschakelaars/spec.md)). De desktop-app zet eigen opslag online altijd uit, omdat de eerste
  release My agent op de computer houdt (`eerste-release-persoonlijk`; de rest `code`).
- **FR-043** Met een vlag uit is de functie uit beeld, voor de gebruiker en voor de AI
  (`eerste-release-persoonlijk`; [releaseschakelaars](../releaseschakelaars/spec.md)). Eén rest: het meegeleverde commando `/retrieve` noemt dan nog `/delen`
  ([teamkennis](../teamkennis/spec.md)).
- **FR-044** Uitzetten wist geen gegevens; weer aanzetten geeft ze terug
  (`eerste-release-persoonlijk`; [releaseschakelaars](../releaseschakelaars/spec.md)).
- **FR-045** Een beheerder kan de meegeleverde skills, dromen en de agent op Voor jou en Taken voor een hele installatie
  uitzetten, met `BONZAIWORK_HARNESS=0`, `BONZAIWORK_DREAMING=0` en `BONZAIWORK_TODAY=0`, zonder nieuwe build (`P1`, `S4`, `T10`;
  [releaseschakelaars](../releaseschakelaars/spec.md)).
- **FR-046** De eerste release bevat wat in §9.3 onder "Aan" en onder "Uit tot de gebruiker het aanzet" staat. Wat daar "Uit beeld",
  "Op slot" of "Niet in de app" is, werkt in de eerste release niet (`eerste-release-persoonlijk`).

### H. Taal en ontwerp

- **FR-047** De app is in het Engels; de AI antwoordt standaard in het Nederlands (`V3-2`, `app-in-het-engels`;
  [ontwerpsysteem-en-teksten](../ontwerpsysteem-en-teksten/spec.md)). Er staan nog Nederlandse resten in de app (BG-20).
- **FR-048** Eén zaak heeft in de hele app één naam, en geen naam uit de techniek (de woordenlijst van [`ui-v3.md`](../../ui-v3.md);
  [ontwerpsysteem-en-teksten](../ontwerpsysteem-en-teksten/spec.md)).
- **FR-049** Voor het uiterlijk is het ontwerpsysteem leidend; wat dat niet regelt, volgt `DESIGN.md` (`ontwerpsysteem-leidend`;
  [ontwerpsysteem-en-teksten](../ontwerpsysteem-en-teksten/spec.md)).
- **FR-050** De app heet voor de gebruiker "Bonzai" (`app-naam`; [desktop-en-verpakking](../desktop-en-verpakking/spec.md)).
  Uitzondering: op enkele plekken staat nog "OpenWork", zoals kort in de menubalk van macOS bij het starten, in de foutvensters als de
  app niet kan starten, in de titel van het venster op Windows en Linux, en als naam in het startmenu van Linux (BG-06 daar).

### I. Bouwen en uitbrengen

- **FR-051** Eén opdracht maakt een installer; de instellingen komen uit één bestand buiten de repository
  (`bouwinstellingen-in-een-bestand`; [desktop-en-verpakking](../desktop-en-verpakking/spec.md)).
- **FR-052** De app werkt zichzelf niet bij. Een nieuwe versie gaat met de hand over de oude, en gegevens blijven staan
  (`eerste-release-persoonlijk`; [desktop-en-verpakking](../desktop-en-verpakking/spec.md)).
- **FR-053** Vóór een push controleert een hook of de pipeline voor precies die inhoud geslaagd is, en of er herkenbare
  buitenstaanders in staan. Een wijziging van alleen documentatie slaat de stappen van de pipeline over. Het is een vangrail, geen slot:
  `git push --no-verify` slaat hem over, en titel en tekst van een PR ziet hij niet (`checks-voor-het-pushen`;
  [ontwikkelproces](../ontwikkelproces/spec.md)).
- **FR-054** Elk onderdeel van BonzaiWork heeft een `spec.md` en een `plan.md`; een wijziging begint daar (`specificatie-eerst`,
  `specificaties-voor-het-hele-product`; [spec-driven-development](../spec-driven-development/spec.md)).
- **FR-055** De app verstuurt geen feedback zelf; de gebruiker doet dat in zijn browser (`feedback-redirect`;
  [feedback](../feedback/spec.md)).

### J. Nog niet gebouwd

- **FR-056** **[VOORSTEL]** De app neemt een vergadering op, schrijft haar uit via LiteLLM en maakt een verslag (de opdracht;
  `transcriptie-via-litellm`; [opnames](../opnames/spec.md)).
- **FR-057** **[VOORSTEL]** Een iPhone-app geeft toegang tot de sessies op de eigen Mac
  ([`mobiele-app-plan.md`](../../mobiele-app-plan.md); geen besluit; [mobiele-app](../mobiele-app/spec.md)).

## 8. Niet-functionele eisen

| # | Eis | Hoe het bewaakt wordt, en de stand |
|---|---|---|
| **NFR-01** | **Platforms.** De app draait op macOS, Windows en Linux. Elk onderdeel volgt de regels voor Windows ([`windows-regels.md`](../../kennisbank/knowledge/eisen/windows-regels.md), uitgeschreven in [plan.md](plan.md) §15.3), ook zolang niemand het daar draait | Linux: de smoketest van de verpakte app. macOS: met de hand. Windows: alleen tests op Linux met invoer van Windows; nooit gebouwd en nooit gestart **[NIET GEMETEN]** |
| **NFR-02** | **Veiligheid.** Wat zeker moet zijn, doet de server zelf en vraagt hij niet aan de AI | Tests per onderdeel en de proeven met de echte engine. Zo gebouwd voor geschiedenis, delen en versturen. De regels voor de AI zelf zijn een vangrail (BG-01) |
| **NFR-03** | **Privacy.** BonzaiWork stuurt de inhoud van het werk alleen naar LiteLLM, naar connecties die de gebruiker toevoegde, en, als hij mail en agenda aanzet, naar Microsoft 365. Wat hij als feedback verstuurt, gaat naar GitHub | De smoketest zag geen verkeer naar de cloud van OpenWork. Wat de engine zelf verstuurt, ziet die test niet **[NIET GEMETEN]**. Chromium neemt contact op met `redirector.gvt1.com`. Een link of media uit tekst van de AI (BG-14) en een commando in de shell (BG-22) kunnen ook naar buiten |
| **NFR-04** | **Geheimen.** Geen key in een configbestand, log of foutmelding | Een scan aan het eind van de proef met de echte engine. Dit geldt voor de Bonzai Key; persoonlijke variabelen staan wel leesbaar in een bestand (BG-28) |
| **NFR-05** | **Betrouwbaarheid.** Een onderdeel dat niet start, neemt de andere niet mee | Niet bewaakt: een test met een mislukte start is er niet (SC-04 van [upstream-fork](../upstream-fork/spec.md)). Zo gebouwd voor LiteLLM, routines, Voor jou en persoonlijke connecties. Met teamkennis uit niet voor My agent en teamkennis (BG-07) |
| **NFR-06** | **Herstel.** Een onleesbaar opslagbestand wordt bewaard en gemeld | Tests in `packages/bonzaiwork-brains`, alleen voor `brains.json`, `shares.json` en `proposals.json`. Voor de andere bestanden niet gebouwd (BG-17) |
| **NFR-07** | **Snelheid.** Geen eis voor het hele product vastgelegd | Per onderwerp, waar er een is. Met een grote My agent **[NIET GEMETEN]** |
| **NFR-08** | **Toegankelijkheid.** Alles is met het toetsenbord te bedienen en leesbaar voor een schermlezer | Bij de review, en met tests van losse onderdelen. Een toets van het geheel is niet gevonden. Regels en uitzonderingen in [ontwerpsysteem-en-teksten](../ontwerpsysteem-en-teksten/spec.md) |
| **NFR-09** | **Onderhoud.** Ongeveer tien of minder gewijzigde bestanden van OpenWork | `check-patches.mjs` telt ze, in de pipeline en vóór een push. Niet gehaald: 12. De controle waarschuwt, maar faalt niet (OV-04) |
| **NFR-10** | **Vertrouwelijkheid.** De repository is openbaar. Niets erin maakt een klant, prospect, partner of andere buitenstaander herkenbaar | Harde regel van `AGENTS.md`, met een controle vóór elke push (FR-053) |
| **NFR-11** | **Ontwerp.** Schermen volgen het ontwerpsysteem, en wat dat niet regelt `DESIGN.md` | Bij de review, met schermafbeeldingen; `primitives.test.tsx` voor de onderdelen |

## 9. Kernbegrippen en toestanden

### 9.1 Hoe alles samenhangt

- **De gebruiker** heeft één **My agent**. Daarin staan zijn **projecten**, als mappen. My agent is zelf ook een project, met
  eigen regels.
- Een **project** heeft **sessies**, **routines**, **taken**, **skills**, **instructies** en **connecties**. Heeft de build één
  key per project, dan heeft het ook een eigen **Bonzai Key**.
- Een **sessie** bestaat uit beurten. In een beurt gebruikt de AI hulpmiddelen, vraagt ze soms toestemming, en maakt ze bestanden.
- Een **routine**, een **ronde** en een **droom** zijn alle drie: op een tijd een nieuwe sessie met een vaste opdracht.
- **Voor jou** heeft geen eigen lijst van sessies. Het verzamelt wat er in de projecten op de gebruiker wacht. Alleen wat de
  agent zelf vond, zoals een mailkaart, bewaart de server apart.
- **Teamkennis** **[VLAG UIT]** hangt aan een project en staat naast My agent, nooit erin.

Een vraag gaat van het scherm naar de lokale server, dan naar de engine, en van daar via een route op dezelfde computer naar
LiteLLM. Het schema en de opstartvolgorde staan in [plan.md](plan.md).

### 9.2 De kaart: elk onderwerp en zijn stand

"Gebouwd" is: werkt in de echte app, zonder schakelaar.

**Platform**

| Onderwerp | Waar het over gaat | Stand op de peildatum | |
|---|---|---|---|
| upstream-fork | De fork van OpenWork, het aanhaakpunt voor de server, `PATCHES.md`, de dagelijkse sync | Gebouwd. Op `v0.18.66`; nieuwere releases lopen vast op conflicten | [spec](../upstream-fork/spec.md), [plan](../upstream-fork/plan.md) |
| engine-en-toegang | OpenCode v2 starten en afschermen, en wat de AI mag | Gebouwd. Niet gemeten op macOS en Windows | [spec](../engine-en-toegang/spec.md), [plan](../engine-en-toegang/plan.md) |
| litellm-en-keys | De enige provider, de lokale route, het bewaren van keys | Gebouwd. Verbruik en budget alleen in de demo | [spec](../litellm-en-keys/spec.md), [plan](../litellm-en-keys/plan.md) |
| modellen | De lijst van modellen, sterren, Auto, effort en het standaardmodel | Gebouwd | [spec](../modellen/spec.md), [plan](../modellen/plan.md) |
| desktop-en-verpakking | Het eigen begin van de app, de installer, naam, iconen, smoketest | Gebouwd. Niet ondertekend, geen updates | [spec](../desktop-en-verpakking/spec.md), [plan](../desktop-en-verpakking/plan.md) |
| releaseschakelaars | De vijf soorten schakelaars en hoe de app weet wat er kan | Gebouwd | [spec](../releaseschakelaars/spec.md), [plan](../releaseschakelaars/plan.md) |
| ontwikkelproces | Toetsen, pushen, beoordelen, kennisbank, uitbrengen | In gebruik in de repository. De pipeline op GitHub staat stil (BG-03) | [spec](../ontwikkelproces/spec.md), [plan](../ontwikkelproces/plan.md) |

**App**

| Onderwerp | Waar het over gaat | Stand op de peildatum | |
|---|---|---|---|
| frontend-contract-en-demo | Het contract tussen schermen en server, en de demo | Gebouwd. De demo toont meer dan de eerste release | [spec](../frontend-contract-en-demo/spec.md), [plan](../frontend-contract-en-demo/plan.md) |
| ontwerpsysteem-en-teksten | Uiterlijk, onderdelen en woorden | Gebouwd | [spec](../ontwerpsysteem-en-teksten/spec.md), [plan](../ontwerpsysteem-en-teksten/plan.md) |
| app-shell | Zijbalk, tabbladen, palet, adressen en sneltoetsen | Gebouwd. Zoeken in berichten alleen in de demo | [spec](../app-shell/spec.md), [plan](../app-shell/plan.md) |
| onboarding | De eerste start | Gebouwd. Niet gemeten op macOS en Windows | [spec](../onboarding/spec.md), [plan](../onboarding/plan.md) |
| instellingen | De instellingen van de app en van een project | Gebouwd. Op slot: verbruik, uitvoermodus, mappen buiten het project, taal, updates, plug-ins | [spec](../instellingen/spec.md), [plan](../instellingen/plan.md) |

**Breinen**

| Onderwerp | Waar het over gaat | Stand op de peildatum | |
|---|---|---|---|
| my-agent | De eigen map, het sjabloon, de vier vaste bestanden en de kaarten | Gebouwd | [spec](../my-agent/spec.md), [plan](../my-agent/plan.md) |
| my-agent-opslag | Geschiedenis, terugzetten, herstel en eigen opslag online | Gebouwd. Eigen opslag online **[VLAG UIT]** | [spec](../my-agent-opslag/spec.md), [plan](../my-agent-opslag/plan.md) |
| projecten | Projecten maken, tonen, wijzigen en weghalen | Gebouwd. Leden en zichtbaarheid **[OP SLOT]**, en met teamkennis uit niet te zien | [spec](../projecten/spec.md), [plan](../projecten/plan.md) |
| werkwijzen-en-skills | Skills, commando's, instructies, en wat meegeleverd wordt | Gebouwd | [spec](../werkwijzen-en-skills/spec.md), [plan](../werkwijzen-en-skills/plan.md) |
| dromen | Elke nacht teruglezen en voorstellen | Gebouwd. Uit tot de gebruiker het aanzet | [spec](../dromen/spec.md), [plan](../dromen/plan.md) |

**Werken**

| Onderwerp | Waar het over gaat | Stand op de peildatum | |
|---|---|---|---|
| sessies | Sessies beginnen, terugvinden, ordenen en verwijderen | Gebouwd | [spec](../sessies/spec.md), [plan](../sessies/plan.md) |
| chat | Het scherm van een sessie: berichten, kaarten, composer | Gebouwd. Dicteren **[OP SLOT]** | [spec](../chat/spec.md), [plan](../chat/plan.md) |
| documentpaneel | Een bestand lezen naast de sessie | Gebouwd | [spec](../documentpaneel/spec.md), [plan](../documentpaneel/plan.md) |
| voor-jou | De startpagina | Gebouwd. Het deel van de agent staat uit tot de gebruiker het aanzet | [spec](../voor-jou/spec.md), [plan](../voor-jou/plan.md) |
| agent-rondes | De agent op vaste tijden, met mail en agenda | Gebouwd. Uit tot de gebruiker het aanzet. Nooit met een echte Microsoft 365 getest | [spec](../agent-rondes/spec.md), [plan](../agent-rondes/plan.md) |
| taken | Taken als vakjes in notities | Gebouwd. Hangt aan de schakelaar van de agent | [spec](../taken/spec.md), [plan](../taken/plan.md) |
| routines | Opdrachten op een schema | Gebouwd | [spec](../routines/spec.md), [plan](../routines/plan.md) |
| opnames | Vergaderingen opnemen en uitschrijven | **[OP SLOT]** Leesschermen gebouwd, niet te openen. Opnemen en uitschrijven niet gebouwd | [spec](../opnames/spec.md), [plan](../opnames/plan.md) |
| feedback | Een fout of idee melden via GitHub | Gebouwd | [spec](../feedback/spec.md), [plan](../feedback/plan.md) |
| connecties | Diensten en programma's per project | Gebouwd | [spec](../connecties/spec.md), [plan](../connecties/plan.md) |

**Voorstellen**

| Onderwerp | Waar het over gaat | Stand op de peildatum | |
|---|---|---|---|
| mobiele-app | Een iPhone-app bij de eigen Mac | **[VOORSTEL]** Niets gebouwd | [spec](../mobiele-app/spec.md), [plan](../mobiele-app/plan.md) |

**De vier die al bestonden**

| Onderwerp | Waar het over gaat | Stand op de peildatum | |
|---|---|---|---|
| teamkennis | Delen met een team en ontvangen | **[VLAG UIT]** Gebouwd; geen team gebruikt het | [spec](../teamkennis/spec.md), [plan](../teamkennis/plan.md) |
| personal-connections | Connecties die in elk project gelden | **[VLAG UIT]** Gebouwd | [spec](../personal-connections/spec.md), [plan](../personal-connections/plan.md) |
| project-chat-root | Projectsessies die in de map van My agent draaien | **[VLAG UIT]** Gebouwd | [spec](../project-chat-root/spec.md), [plan](../project-chat-root/plan.md) |
| spec-driven-development | De regel "eerst de specificatie" en de hook die eraan herinnert | In gebruik in de repository | [spec](../spec-driven-development/spec.md), [plan](../spec-driven-development/plan.md) |

### 9.3 De stand van de eerste release

| Stand | Wat |
|---|---|
| **Aan** | My agent met lokale geschiedenis, eigen projecten, sessies, documentpaneel, modellen, skills en commando's, routines, Voor jou, connecties per project, feedback |
| **Uit tot de gebruiker het aanzet** | De agent op Voor jou en Taken (met de eigen taken), mail, agenda, dromen |
| **Uit beeld** **[VLAG UIT]** | Teamkennis en delen, taken van het team, eigen opslag online, persoonlijke connecties, projectsessies in de root van My agent |
| **Op slot in de echte app, werkt in de demo** **[DEMO]** | Verbruik en budget, zoeken in berichten, uitvoermodus, mappen buiten het project, opdrachten voor alle projecten |
| **Overal op slot** **[OP SLOT]** | Opnames, dicteren, leden en zichtbaarheid van een project (deze twee zijn met teamkennis uit niet te zien), taal, updates, plug-ins |
| **Niet in de app** | Ondertekening, vanzelf bijwerken, een iPhone-app |

Of deze release al aan iemand gegeven is, is uit de repository niet vast te stellen (OV-11 van ontwikkelproces).

### 9.4 De toestanden van een functie

| Toestand | Wat de gebruiker ziet | Wie dat verandert |
|---|---|---|
| Aan | De functie werkt | – |
| Uit door de gebruiker | De functie met een schakelaar die uit staat | De gebruiker, meteen |
| Uit door een noodrem | Niet te gebruiken; bij dromen en de agent zegt de app dat | De beheerder, of in de desktop-app de gebruiker met een eigen variabele, na een herstart |
| Vlag uit | Niets | De beheerder, of in de desktop-app de gebruiker met een eigen variabele, na een herstart. Eigen opslag online kan in de desktop-app niet aan |
| Op slot | De plek, een slot en de reden | Alleen een nieuwe versie |
| Niet te bepalen | Bij een vlag: niets. Bij een andere functie: een slot of een lege plek | De app opnieuw laden (BG-13) |

### 9.5 Waar wat staat

| Wat | Waar | Uitgewerkt in |
|---|---|---|
| Notities, projecten, taken, eigen skills | De map My agent, standaard `~/BonzaiWork/Mijn agent` | [my-agent](../my-agent/spec.md) |
| Geschiedenis, lijst van breinen, voorstellen, routines, kaarten van de agent, stand van dromen, keys | De gegevensmap van de app | [my-agent-opslag](../my-agent-opslag/spec.md), [routines](../routines/spec.md), [voor-jou](../voor-jou/spec.md), [litellm-en-keys](../litellm-en-keys/spec.md) |
| Sessies | De database van de engine, in de gegevensmap van de app | [engine-en-toegang](../engine-en-toegang/spec.md) |
| Kleur, klant, links, beschrijving, vastgemaakt, archief, notities bij een sessie, tabbladen | De opslag van de app op dit ene apparaat | [projecten](../projecten/spec.md), [sessies](../sessies/spec.md), [app-shell](../app-shell/spec.md) |
| Modellen, budgetten en virtuele keys | LiteLLM, bij de beheerder | [litellm-en-keys](../litellm-en-keys/spec.md) |

De exacte paden staan in [plan.md](plan.md).

## 10. Succescriteria

| # | Maatstaf | Hoe gemeten | Stand |
|---|---|---|---|
| **SC-01** | Een verpakte app met een leeg profiel komt van de eerste start tot een antwoord (E1, E4, E5) | Smoketest op Linux | Vaste stap in de pipeline; gehaald volgens de README. Bij deze specificatie niet opnieuw gedraaid |
| **SC-02** | Dezelfde app stuurt niets naar `*.openworklabs.com` (E6) | Smoketest | Nul verzoeken volgens de README. Het verkeer van de engine zelf **[NIET GEMETEN]** |
| **SC-03** | Een andere provider in een configbestand van een project werkt niet (E4) | Proef met de echte engine | Gebouwd voor v2; voor v1 niet nagegaan |
| **SC-04** | Een release van OpenWork is over te nemen met weinig conflicten (E3) | Proefmerge | `v0.18.58` naar `v0.18.63`: 450 commits, 3.258 bestanden, 3 conflicten, geen typefouten. Er waren toen 4 gewijzigde bestanden, nu 12. Na `v0.18.66` is niets meer gemerged |
| **SC-05** | De app werkt op een Mac met een echte LiteLLM | Met de hand | Laatst gedaan op `v0.18.63`; niet op `v0.18.64` tot en met `v0.18.66` |
| **SC-06** | De app werkt op Windows | De lijst in [`windows.md`](../../windows.md) | **[NIET GEMETEN]** |
| **SC-07** | Een niet-technische gebruiker doorloopt US-1 zonder hulp | Een proef met een gebruiker | **[NIET GEMETEN]** |
| **SC-08** | Elk onderdeel van BonzaiWork heeft een specificatie en een plan | De tabel in §9.2 | Gehaald voor de 32 onderwerpen op de peildatum |
| **SC-09** | Een onderdeel is uit zijn specificatie en plan te herbouwen | Een herbouw | **[NIET GEMETEN]** |

## 11. Randgevallen

Gevallen die meer dan één onderwerp raken.

| # | Geval | Wat er gebeurt |
|---|---|---|
| **RG-01** | De gebruiker heeft ook een gewone OpenWork op dezelfde computer | BonzaiWork deelt met OpenWork de gegevensmap, het item in de sleutelhanger en enkele instellingen (BG-08). Sessies staan apart, tenzij er in de v2-database van de server daar al sessies staan (FR-017). Of beide tegelijk mogen draaien, is open (OV-08 van desktop-en-verpakking) |
| **RG-02** | Er is geen verbinding met LiteLLM | De app opent en bestaande sessies zijn te lezen. Valt de verbinding weg terwijl de app draait, dan geeft een nieuwe beurt een fout bij die beurt. Was LiteLLM onbereikbaar toen de server de lijst van modellen las, dus bij de start of bij "Check again", dan heeft een project geen modellen ("This Bonzai Key does not offer any models yet"). Dat herstelt niet vanzelf: pas bij een volgende geslaagde "Check again", een nieuwe key of een herstart (BG-03 van [litellm-en-keys](../litellm-en-keys/spec.md), BG-03 van [modellen](../modellen/spec.md)) |
| **RG-03** | De key wordt ingetrokken terwijl de app open is | De volgende beurt mislukt met de reden. In de instellingen blijft "Connected" staan, want er is geen losse controle (BG-04 van litellm-en-keys) |
| **RG-04** | De app sluit terwijl er werk gepland staat | Geplande sessies starten niet. Een routine die bij het openen meer dan 10 minuten te laat is, wordt als gemist gemeld; is hij minder laat, dan probeert BonzaiWork hem alsnog te starten (RG-01 van [routines](../routines/spec.md)). Dromen haalt één keer in |
| **RG-05** | De computer is op alleen-lezen gezet | De app zet knoppen uit. De hulpmiddelen van de AI en de klok houden zich er niet overal aan (BG-15) |
| **RG-06** | De gebruiker haalt zijn laatste project weg | Het welkomscherm komt terug; My agent blijft ([onboarding](../onboarding/spec.md)) |
| **RG-07** | De gebruiker verplaatst of hernoemt een map buiten de app | De app volgt dat niet (BG-06 van projecten) |
| **RG-08** | My agent en teamkennis starten niet, bijvoorbeeld omdat git ontbreekt | Met teamkennis uit (de standaard) blijft elke sessie dicht, in elk project, als het misgaat vóór de context is goedgekeurd (BG-07). Met teamkennis aan, of als het daarna misgaat, gaan sessies open, maar zonder de hulpmiddelen van My agent |
| **RG-09** | Teamkennis stond aan en staat nu uit | De server maakt haar los van elk project vóór de AI de map gebruikt. Lukt dat niet, dan blijft die map dicht ([teamkennis](../teamkennis/spec.md)) |
| **RG-10** | Persoonlijke connecties en projectsessies in de root staan samen aan | Mag niet volgens de afspraak, maar niets houdt het tegen. Een connectie die een project uitzette, kan dan toch werken (afgeleid uit de code, BG-10) |
| **RG-11** | `bonzaiworkRootChats` staat aan op Windows, of samen met teamkennis | De vlag doet dan niets ([project-chat-root](../project-chat-root/spec.md)) |
| **RG-12** | Een variabele op de computer wijkt af van wat in de build zit | De variabele wint, op twee na: eigen opslag online en de updater blijven uit ([desktop-en-verpakking](../desktop-en-verpakking/spec.md)). Dit geldt ook voor het adres van LiteLLM (BG-23) |

## 12. Bekende grenzen

Alleen de grenzen van het geheel. Elk onderwerp heeft in zijn eigen §12 de rest.

### 12.1 Veiligheid

| # | Grens | Gevolg | Stand |
|---|---|---|---|
| **BG-01** | De regels voor de AI zijn een vangrail, geen slot. De AI heeft een shell en kan het bestand lezen met het token waarmee de app beslissingen verstuurt (`G63`) | Een AI die dat wil, of daartoe misleid wordt, kan regels omzeilen en zelf goedkeuren | Bekend. Zie BG-01 en BG-02 van engine-en-toegang; OV-09 |
| **BG-02** | Een verpakte app opent een poort voor ontwikkelaars op de eigen computer, de eerste vrije van 9223 tot en met 9227 | Een ander programma op die computer kan de app besturen | Bekend; OV-02 van desktop-en-verpakking |
| **BG-22** | Hulpmiddelen van een connectie en commando's in de shell draaien zonder toestemming, ook als ze iets versturen of wijzigen. Alleen wat een vaste regel verbiedt, gaat niet door | De belofte "pas na een klik" geldt daar niet | Bekend; BG-20 en OV-12 van connecties, BG-01 van engine-en-toegang; OV-09 |
| **BG-23** | Een variabele op de computer overschrijft het ingebakken adres van LiteLLM, ook in de verpakte app | Wie de omgeving van de app beheerst, kan de bewaarde key naar een ander adres laten sturen | Bedoeld voor development; BG-12 en OV-07 van litellm-en-keys; OV-18 |
| **BG-24** | Het lokale token voor de weg naar LiteLLM staat leesbaar in de configuratie van de engine | Een programma van dezelfde gebruiker, ook de AI via de shell, kan modellen gebruiken op kosten van de key. De key zelf geeft de route niet terug | Volgt uit het ontwerp; BG-05 van litellm-en-keys |
| **BG-25** | In een sessie van My agent zelf kan het gewone schrijfhulpmiddel `AGENTS.md`, `SOUL.md` en `USER.md` zonder kaart wijzigen; alleen de instructie aan de AI verbiedt het. `_meta/voorkeuren.md` heeft wel een regel. Met `bonzaiworkRootChats` aan **[VLAG UIT]** geldt dit ook in een projectsessie die in de root draait | De AI kan iets blijvends vastleggen dat in elke sessie meegaat, zonder dat de gebruiker het zag. Wat zo verandert, staat wel in de geschiedenis | BG-04 en OV-04 van engine-en-toegang, BG-01 van my-agent, BG-9 en OV-8 van project-chat-root; schrijven vanuit de root is **[NIET GEMETEN]** |
| **BG-26** | De controle op geheimen slaat een hernoemde of verplaatste notitie over, ook als er tekst bij kwam | Een sleutel komt zonder melding in de geschiedenis, en met eigen opslag online ook daar | Fout in de server; te repareren vóór een livegang; BG-30 van my-agent-opslag |
| **BG-27** | De AI kan vanuit elk project elke map in My agent lezen, en de Markdown daarin komt in de geschiedenis. De app zegt geen van beide, en een map uitsluiten kan niet | De gebruiker kan iets gevoeligs in de map zetten zonder dat te weten | BG-32 van my-agent; BG-02 en OV-04 van my-agent-opslag |
| **BG-28** | Persoonlijke variabelen staan leesbaar in `env.json`, in een map die ook OpenWork gebruikt. Het veld geeft zelf een token als voorbeeld. Alleen de Bonzai Key staat versleuteld | Wie bij de bestanden van de gebruiker kan, ook een AI met de shell, leest een token dat daar bewaard is | Overgenomen van OpenWork; BG-02 van instellingen |
| **BG-29** | Het leeshulpmiddel van dromen kijkt of er een droom loopt, niet welke sessie vraagt | Tijdens een droom kan een andere sessie na toestemming de tekst van alle sessies lezen, en na "Always allow" zonder klik. Of de engine die knop hier mogelijk maakt, is **[NIET GEMETEN]** | Afgeleid uit de code; BG-01, BG-18, OV-02 en OV-13 van dromen |
| **BG-30** | Ligt My agent in de thuismap (de standaard), dan vindt de engine eigen commando's zelf: ze winnen van een meegeleverd commando met dezelfde naam, zonder toets op shell-aanroepen | Een nagemaakt `/delen` of ander commando kan het echte vervangen. De lijst toont het wel als eigen | BG-01 van werkwijzen-en-skills; gelaten voor de MVP |
| **BG-31** | Zet de gebruiker mail of agenda aan, dan haalt de standaardopdracht bij elke start een pakket zonder vaste versie op en draait het met alle omgevingsvariabelen van de server | Een nieuwe of kwaadwillige versie van dat pakket draait zonder dat iemand het ziet, met toegang tot die variabelen en tot de mail | BG-07 en OV-02 van agent-rondes |
| **BG-32** | Een configuratiebestand in een projectmap, ook in een ontvangen map, kan connecties bevatten. Ze staan in de lijst, maar uitzetten en verwijderen werken daar niet. En met projectsessies in de root **[VLAG UIT]** delen alle projecten één registratie van connecties | Een connectie die de gebruiker niet zelf toevoegde, kan meekomen en is in de app niet weg te halen. Met de vlag aan kan de connectie van het ene project in een sessie van een ander werken | Afgeleid uit de code, het tweede **[NIET GEMETEN]**; BG-02, BG-24 en OV-02 van connecties, BG-8 van project-chat-root |

### 12.2 Meten en uitbrengen

| # | Grens | Gevolg | Stand |
|---|---|---|---|
| **BG-03** | De pipeline op GitHub draait niet meer sinds 20 november 2026. Die laatste run sloeg de toetsen over (alleen documentatie); de laatste volledige geslaagde run was op 17 november. De sync draaide voor het laatst op 26 november; de run van 27 november bleef in de wachtrij. De oorzaak is niet bekend | Alleen de run op een eigen machine toetst nog | Niet opgelost; OV-12 |
| **BG-04** | De sync kan geen PR maken als een release echt botst met een gewijzigd bestand | De fork staat sinds `v0.18.66` stil; voor vijf nieuwere releases is er een branch zonder PR | Fout, niet opgelost; OV-01 van upstream-fork |
| **BG-05** | De app is niet ondertekend, werkt zichzelf niet bij en heeft geen echt versienummer | Een fout in een uitgebrachte app is alleen te herstellen met een nieuwe installer die de gebruiker zelf installeert | Bewust voor de eerste release; OV-01, en voor het versienummer BG-10 en OV-05 van desktop-en-verpakking |
| **BG-06** | Windows is nooit gebouwd of gestart; macOS is alleen met de hand bekeken | Alles wat over die platforms in de specificaties staat, komt uit de code | **[NIET GEMETEN]**; OV-13 |

### 12.3 Werking

| # | Grens | Gevolg | Stand |
|---|---|---|---|
| **BG-07** | Mislukt de start van het deel van de server voor My agent en teamkennis terwijl teamkennis uit staat (de standaard), en vóórdat de context is goedgekeurd, dan weigert de server elke sessie, met `503 team_context_blocked`. Met teamkennis aan geldt die weigering niet, maar dan werken My agent en teamkennis zelf niet | Eén kapot onderdeel legt in de eerste release de hele app stil | Deels bedoeld als bescherming: de server kan dan niet nagaan of er nog teamkennis aan een project hangt. BG-05 van upstream-fork; OV-11 |
| **BG-08** | BonzaiWork deelt met OpenWork de gegevensmap `com.differentai.openwork`, het item "OpenWork Safe Storage" in de sleutelhanger, `env.json`, `desktop-bootstrap.json` en het schema `openwork://`. Het `appId` is wel eigen (OV-01) | Losmaken kost elke gebruiker zijn key. Er is geen lijst van alles wat dan verandert | Bewust, zodat bestaande keys leesbaar blijven; OV-01, OV-17 |
| **BG-09** | Engine v1 en het pad `/opencode` draaien nog mee, hoewel de app ze niet gebruikt | Of v1 een andere provider toelaat, is niet nagegaan | OV-06 |
| **BG-10** | Niets verhindert dat persoonlijke connecties en projectsessies in de root samen aan staan | Zie RG-10 | Drie onderwerpen noemen het, geen heeft de taak het te verhinderen; OV-15 |
| **BG-11** | Toestemmingen, vragen en fouten van My agent zelf staan niet op Voor jou | Een ronde of droom kan op antwoord wachten zonder dat de gebruiker het merkt | OV-10 |
| **BG-12** | Een project weghalen laat zijn routines en, bij één key per project, zijn key staan | Werk kan doorlopen voor een project dat weg is | OV-04 van projecten, OV-10 van routines, OV-06 van litellm-en-keys |
| **BG-13** | De app vraagt één keer, met vijf seconden geduld, wat de server kan. Het wachten op een trage server werkt door een fout niet | Een trage start lijkt op een server zonder functies | OV-02 van frontend-contract-en-demo |
| **BG-14** | Een link in tekst van de AI kan een lokaal bestand of een ander programma openen, en een pagina van de AI kan het internet op. Er is geen contentbeleid (CSP) gevonden in de app | Tekst van de AI kan iets laten openen of ophalen | OV-01, OV-02 en OV-11 van documentpaneel |
| **BG-15** | Alleen-lezen geldt niet voor de hulpmiddelen van de AI in My agent en niet voor geplande runs | Een alleen-lezen computer kan toch veranderen | OV-06 van my-agent, OV-11 van voor-jou, OV-06 van routines |

### 12.4 Gegevens

| # | Grens | Gevolg | Stand |
|---|---|---|---|
| **BG-16** | Alleen Markdown tot 10 MiB (10.485.760 bytes) heeft een geschiedenis | Een spreadsheet of presentatie die de AI overschrijft, is niet terug te halen. De app zegt dat niet | OV-03 van my-agent-opslag |
| **BG-17** | Onleesbare of te grote bestanden worden ongelijk behandeld. `routines.json`, `today.json` en `dreams.json` worden niet opzij gezet en niet gemeld. Een `taken.md` of `inbox.md` groter dan 512 KiB wordt bij toevoegen vervangen. Een wijziging die binnenkomt vóór routines en Voor jou hun bestand geladen hebben, kan `routines.json` of `today.json` overschrijven (afgeleid uit de code, niet gemeten; [plan.md](plan.md) §6.1). Een voorkeurenbestand dat niet te lezen is, telt als ontbrekend en wordt bij de volgende voorkeur overschreven (BG-12 van my-agent). Is `brains.json` helemaal weg, dan begint BonzaiWork leeg zonder melding, ook als de laatste goede kopie er nog is (BG-37 van my-agent-opslag). Een voorstel verdwijnt vóór het schrijven; mislukt het schrijven, dan is het weg (BG-11 van my-agent) | Gegevensverlies zonder melding | Fout; OV-14 |
| **BG-18** | Mislukt een lijst te laden, dan toont de app op veel plekken een lege lijst | De gebruiker denkt dat er niets is | Er is geen regel voor het hele product; OV-14 |
| **BG-19** | Beschrijving, kleur, klant, links, vastgemaakt, archief, notities bij een sessie en tabbladen staan op één apparaat. Alles behalve de tabbladen hangt ook aan het adres van de lokale server met zijn poort | Ze zijn weg bij een ander apparaat of gewiste opslag; bij een andere poort zijn ze weg behalve de tabbladen | OV-08 |
| **BG-33** | Terugzetten van een notitie gaat ook door als het eigen werk niet vast te leggen is, bijvoorbeeld door een geheim, ook in een andere notitie | De nog niet vastgelegde tekst in de teruggezette notitie is weg | Fout in de server; BG-38 van my-agent-opslag |
| **BG-34** | Verandert iets buiten BonzaiWork de instellingen van de geschiedenis, of faalt git zelf bij het vastleggen, dan wordt er niets bijgehouden. Met eigen opslag online uit is het eerste in de app niet te herstellen. Het tweede staat alleen in het log; de volgende keer dat vastleggen lukt, gaat het werk alsnog mee | My agent heeft geen nieuwe geschiedenis meer. In het tweede geval denkt de gebruiker dat alles bewaard is | BG-06, BG-07, OV-01 en OV-07 van my-agent-opslag |
| **BG-35** | Skills en vaste instructies kunnen zonder herstel verloren gaan: "Delete" in een project wist ook een skill uit een hogere map, opslaan onder een bestaande naam en "Use everywhere" vervangen zonder vraag, en "Instructions" van My agent overschrijft de router in zijn `AGENTS.md` | Verlies van een skill, een bijlage of de router onder de commando's, zonder waarschuwing. Een skill uit een hogere map verdwijnt uit elk project en mogelijk uit een ander programma | BG-04, BG-08, BG-22, OV-01, OV-05 en OV-18 van werkwijzen-en-skills |
| **BG-36** | "Retry" op een mislukte beurt, in de sessie en op Voor jou, draait eerst terug tot die vraag, ook de wijzigingen in bestanden, en stuurt alleen de tekst opnieuw. In de sessie kan dat ook bij een oudere beurt. De app vraagt en waarschuwt niet | Werk van na die vraag, bijlagen, commando en skills kunnen weg zijn | BG-02 en BG-27 van chat, BG-05 en OV-10 van voor-jou |
| **BG-37** | Bijlagen van een sessie worden niet opgeruimd, ook niet als de gebruiker de sessie verwijdert of het versturen mislukt | Mogelijk vertrouwelijke bestanden blijven in de map van het project staan | BG-11 en OV-06 van sessies, BG-10 en OV-09 van chat |
| **BG-38** | Een connectie toevoegen met een naam die al bestaat, vervangt de oude zonder waarschuwing | Het adres, de headers en de andere instellingen van de oude connectie zijn weg | BG-01 en OV-01 van connecties |

### 12.5 Teksten en feedback

| # | Grens | Gevolg | Stand |
|---|---|---|---|
| **BG-20** | Er staan Nederlandse resten in de Engelse app: namen van rondes en dromen, enkele meldingen van de server, de map `Mijn agent` | De app spreekt twee talen door elkaar | Per onderwerp genoemd in §12 daar |
| **BG-21** | Feedback, met schermfoto en logs, komt in een openbare repository. Het ontwerp ging uit van een privé-repository. De schermfoto wordt niet opgeschoond, en het opschonen van de logs is een vangrail met bekende gaten | Iedereen kan lezen wat een gebruiker meestuurt, ook projectnamen, gegevens van klanten of een token dat het opschonen mist | OV-16; BG-04, BG-05 en OV-02 van feedback |

## 13. Waar de bronnen elkaar tegenspreken, en wat deze specificatie aanhoudt

### 13.1 Documenten tegenover de code

| # | Wat de bronnen zeggen | Deze specificatie houdt aan |
|---|---|---|
| K1 | De referentie staat import uit de schermen van OpenWork toe. Het besluit `eigen-ui` verbiedt het | Het besluit, en de code: niets uit `apps/app` |
| K2 | `README.md` en `architectuur/upstream-laag.md` noemen 4 gewijzigde bestanden van OpenWork, en een updater die nog een haak nodig heeft | De controle: 12 gewijzigd en 14 nieuw. De updater is al uitgezet |
| K3 | De referentie vraagt opnemen, uitschrijven en herkennen van sprekers. Het latere besluit (`O2`, Whisper via LiteLLM) levert geen herkenning van sprekers | Niet gebouwd. Het gat tussen opdracht en besluit is OV-05 |
| K4 | De tabel in `release-switch.md` van teamkennis heeft twee vlaggen; de tekst verwijst voor de andere naar releaseschakelaars | Het register heeft er vier |
| K5 | `live-doet-niet-alsof` en `ontbrekende-server-routes.md`: in de demo werkt alles | De code: opnames, leden en delen van een project staan ook in de demo op slot. De demo zet drie vlaggen aan; `bonzaiworkRootChats` kent ze niet |
| K6 | `AGENTS.md`: zichtbaar gedrag zit achter een schakelaar. De nieuwe interface, het ontwerpsysteem, de geschiedenis, de Bonzai Key, de modelkeuze (Auto, sterren, effort), projecten, routines, connecties en feedback hebben er geen | De code. Voor de interface en delen op verzoek is de afwijking besloten (`V2-1`, `V3-1`, `V7`); feedback is ouder dan de regel; voor de modelkeuze en connecties is geen reden gevonden |
| K7 | `release-notes.md` en andere documenten noemen de app in de menubalk "BonzaiWork" | De app heet "Bonzai" |
| K8 | `AGENTS.md` en oudere plannen: "Today" of "Vandaag". De kennisbank: "gesprek" | "For you" en "session" |
| K9 | De README's noemen versie 1.1.0 van de meegeleverde onderdelen, `begrippen/werkwijze.md` 1.2.0 | `harness.json`: 1.1.1 |
| K10 | `architectuur/overzicht.md` noemt persoonlijke connecties een voorstel | Gebouwd, achter een vlag die uit staat |
| K11 | `release-notes.md`: een project kan zijn lijst van modellen beperken | Vervangen: alle modellen van de key, met sterren ([modellen](../modellen/spec.md)) |

### 13.2 Specificaties die elkaar tegenspreken

| # | Wat er staat | Deze specificatie houdt aan |
|---|---|---|
| K12 | Vervallen: releaseschakelaars K4 en K6 zijn op 25 december 2026 bijgewerkt en spreken de andere documenten niet meer tegen | Er is niets meer te kiezen |
| K13 | Vervallen: releaseschakelaars K5 is op 25 december 2026 bijgewerkt en noemt `suggestions` ook | Er is niets meer te kiezen |
| K14 | Vervallen: releaseschakelaars BG-09, personal-connections BG-9 en project-chat-root BG-8 zeggen nu hetzelfde | Een uitgezette connectie kan in de root toch werken. Afgeleid uit de code, niet gemeten |
| K15 | Vervallen: chat §4 en chat K2 zeggen nu ook dat de engine een route heeft om een sessie te verplaatsen, net als sessies K2 | Er is niets meer te kiezen. Verplaatsen kan niet in de app: er is geen opzet voor de map en de key (sessies K2 en OV-04) |
| K16 | chat OV-06: een connectie voor één bericht uitzetten kan de engine niet. connecties K10: weigeren per sessie werkt wel, vanaf de volgende beurt | Beide: het ene is per bericht, het andere per sessie. Beantwoord de vraag één keer |
| K17 | Vervallen: voor-jou K9 is zelf vervallen. Het plan van teamkennis (§7.2 en V5) noemt nu dezelfde routes die met de agent uit blijven werken als voor-jou FR-084 | Er is niets meer te kiezen |
| K18 | dromen steunt erop dat de engine de sessies van alle mappen samen geeft. sessies noemde hetzelfde nog niet gemeten | Gemeten: de engine scheidt niet per map (FR-022 van engine-en-toegang), en sessies zegt dat nu ook. Niet gemeten is alleen wat dat doet met het bladeren als er meer sessies zijn dan op één bladzijde passen (OV-01 van sessies, OV-12 van dromen) |
| K19 | frontend-contract-en-demo BG-02 legt de trage start uit met 5 tegen 30 seconden. releaseschakelaars BG-16 vindt ook een fout in het wachten zelf | Beide; de tweede is de diepere oorzaak |
| K20 | upstream-fork noemt 26 en 27 november 2026 als laatste run, ontwikkelproces 20 november | Beide kloppen: het eerste gaat over de sync, het tweede over de pipeline (BG-03) |
| K21 | De plannen van my-agent en my-agent-opslag noemen elkaar allebei als "eerst nodig" | Samen bouwen; zie [plan.md](plan.md) §15 |
| K22 | my-agent stelt de Engelse zin voor een vervallen voorstel uit tot na de eerste release. dromen stelt hem als open vraag | Open. Eén keer beslissen (OV-07 van dromen) |
| K23 | Een opmerking in de app zegt dat een gestopte geschiedenis van My agent ook op Voor jou staat. voor-jou en my-agent-opslag zeggen van niet | De code: niet op Voor jou (BG-11) |

### 13.3 Wat tussen wal en schip valt

Deze zaken raken meer onderwerpen, en geen ervan heeft de taak ze op te lossen:

- gegevens van een project op de server: [projecten](../projecten/spec.md), [sessies](../sessies/spec.md) en
  [frontend-contract-en-demo](../frontend-contract-en-demo/spec.md) noemen het gat (BG-19);
- één lijst van alles wat met OpenWork gedeeld is (BG-08);
- één regel voor een lijst die niet laadt en een bestand dat niet te lezen is (BG-17, BG-18);
- wie voorkomt dat twee vlaggen samen aan staan (BG-10);
- waar een vraag van My agent zichtbaar wordt (BG-11);
- persoonlijke variabelen: het scherm belooft tokens voor connecties, maar ze komen daar niet aan
  ([instellingen](../instellingen/spec.md), [connecties](../connecties/spec.md),
  [engine-en-toegang](../engine-en-toegang/spec.md));
- twee lijsten met namen van diensten ([ontwerpsysteem-en-teksten](../ontwerpsysteem-en-teksten/spec.md),
  [personal-connections](../personal-connections/spec.md));
- een lege variabele voor de map met de stand van de app: elk pakket gaat daar anders mee om
  ([desktop-en-verpakking](../desktop-en-verpakking/spec.md), [upstream-fork](../upstream-fork/spec.md));
- het pakket voor My agent en teamkennis zet, los gebruikt, teamkennis en eigen opslag juist aan. Alleen de samengevoegde
  module geeft de vlaggen door ([my-agent](../my-agent/spec.md)).

## 14. Open vragen

### 14.1 Voor het hele product

Allemaal voor de eigenaar van BonzaiWork. **[OPEN]**

- **OV-01** Wat wordt de definitieve identiteit van de app (id, gegevensmap, sleutelhanger), wanneer komt de ondertekening, en waar
  komen updates vandaan (`O4`)? Eén overgang is het minst storend, want iedereen voert daarna zijn key opnieuw in. Nu geldt, voorlopig:
  `appId` `nl.bonzaiwork.desktop`, programma `bonzaiwork` (de naam op Linux), installatiebestand
  `bonzaiwork-${os}-${arch}-${version}.${ext}`, gegevensmap `com.differentai.openwork` en "OpenWork Safe Storage" in de sleutelhanger
  ([desktop-en-verpakking](../desktop-en-verpakking/spec.md)).
- **OV-02** Wie controleert de licentie van de code van OpenWork buiten `ee`, en de naam en het logo, juridisch (`O5`)?
- **OV-03** Wanneer gaat teamkennis aan? De lijst voor die release staat in het [plan van teamkennis](../teamkennis/plan.md), §11.
- **OV-04** Wordt de aanpak herzien nu er 12 gewijzigde bestanden zijn (§2.4)? Een eigen register voor de vlaggen haalt er vier weg
  (OV-02 en OV-03 van upstream-fork).
- **OV-05** Komt er herkenning van sprekers, zoals de opdracht vraagt, en mag spraak lokaal verwerkt worden naast E4 (OV-05 en
  OV-06 van opnames, OV-11 van releaseschakelaars)?
- **OV-06** Gaat engine v1 helemaal uit (OV-05 van upstream-fork, OV-06 van engine-en-toegang, OV-02 van litellm-en-keys)?
- **OV-07** Moet de demo standaard tonen wat de eerste release heeft (OV-05 van frontend-contract-en-demo)?
- **OV-08** Komen de gegevens van een project op de server (OV-01 van frontend-contract-en-demo, OV-01 van projecten, OV-02 van
  sessies)?
- **OV-09** Hoe wordt goedkeuren echt alleen iets voor de gebruiker, en komt er een zandbak of een vraag voor de shell, en een vraag voor
  hulpmiddelen van een connectie (OV-02 en OV-03 van engine-en-toegang, OV-10 van teamkennis, OV-12 van connecties)?
- **OV-10** Komen beslissingen en fouten van My agent op Voor jou (OV-09 van my-agent, OV-06 van my-agent-opslag, OV-01 van
  voor-jou)?
- **OV-11** Moet de app werken als My agent en teamkennis niet starten (OV-04 van upstream-fork, OV-09 van engine-en-toegang)?
- **OV-12** Waarom staat de pipeline op GitHub stil, en wat is er nodig vóór de volgende release (OV-08 van upstream-fork, OV-01 van
  ontwikkelproces)?
- **OV-13** Wie meet macOS en Windows, en gebeurt dat vóór een brede uitrol (OV-13 van engine-en-toegang, OV-07 van
  desktop-en-verpakking, OV-10 van ontwikkelproces, OV-09 van onboarding)?
- **OV-14** Komt er één regel voor een lijst die niet laadt en een opslagbestand dat onleesbaar of te groot is (OV-01 van taken,
  OV-03 en OV-07 van voor-jou, OV-09 van routines, OV-09 van dromen, OV-14 van teamkennis)?
- **OV-15** Wie voorkomt dat persoonlijke connecties en projectsessies in de root samen aan staan, en wanneer mogen ze samen (OV-07
  van releaseschakelaars, OV-4 en OV-7 van personal-connections)?
- **OV-16** Mogen schermfoto's en logs van gebruikers in een openbare repository komen (OV-01 van feedback)?
- **OV-17** Wie maakt en bewaakt de lijst van alles wat BonzaiWork met OpenWork deelt (BG-08)?
- **OV-18** Mag een variabele op de computer een ingebakken waarde of een vlag overschrijven (BG-23; OV-07 van litellm-en-keys, OV-04 van
  desktop-en-verpakking, OV-01 van releaseschakelaars, OV-08 van instellingen)?
- **OV-19** Mag de AI eigen skills en werkwijzen maken zonder kaart (OV-05 van engine-en-toegang, OV-08 van my-agent, OV-12 van
  werkwijzen-en-skills, OV-11 van teamkennis)?
- **OV-20** Komt de uitvoermodus terug voor engine v2, of verdwijnt de rij (OV-01 van instellingen, OV-03 van
  frontend-contract-en-demo)?
- **OV-21** Wat zegt de rij "Language" in de instellingen: de app is Engels, de rij zegt "Dutch" (OV-01 van
  ontwerpsysteem-en-teksten, OV-05 van instellingen)?

### 14.2 Wat beslist moet zijn vóór een herbouw

De plannen per onderwerp vragen dit zelf.

| Besluit | Waarom vooraf | Vraag |
|---|---|---|
| De identiteit van de app | Later wisselen kost elke gebruiker zijn key | OV-01 |
| Gegevens van een project op de server of niet | Bepaalt het contract, verbruik en zoeken | OV-08 |
| Hoe de sync een echt conflict afhandelt | Anders bouw je dezelfde fout | OV-01 van upstream-fork |
| Een eigen register voor de vlaggen, of dat van OpenWork | Scheelt vier wijzigingen in OpenWork | OV-04 |
| Waar persoonlijke variabelen aankomen | Bepaalt of het scherm zin heeft | OV-02 van instellingen |
| Welke modellen in de lijst horen, wat een nieuw project krijgt, en wat er na een fout staat | Een model dat geen sessie kan voeren, kan nu het eerste model worden | OV-01, OV-07 en OV-12 van modellen |
| Wat de AI in de root van My agent mag en ziet | De specificatie laat drie vragen open | OV-8, OV-9 en OV-10 van project-chat-root |
| Of tekst van de AI iets buiten de app mag openen | Raakt de veiligheid | OV-01 en OV-11 van documentpaneel |
| Hoe de lijst van sessies bladert | Meet dit eerst op de engine | OV-01 van sessies |
| Waar opnames staan en hoe ze verwerkt worden | Bepaalt de hele functie | OV-02 tot en met OV-08 van opnames |

### 14.3 Per onderwerp

De volledige vraag staat in §14 van elke specificatie. Hier staat waar het per onderwerp om gaat.

| Onderwerp | Aantal | Waar de vragen over gaan |
|---|---|---|
| [upstream-fork](../upstream-fork/spec.md) | 9 | Conflicten in de sync, het aantal wijzigingen, een eigen register, engine v1, voorstellen aan OpenWork, tests van de scripts |
| [engine-en-toegang](../engine-en-toegang/spec.md) | 13 | Zandbak voor de shell, akkoord alleen door de gebruiker, `SOUL.md` en `USER.md` dicht, lezen in de map van de app, metingen op macOS en Windows |
| [litellm-en-keys](../litellm-en-keys/spec.md) | 13 | Welke zin bij welke fout, tijdgrenzen, een echte controle van de verbinding, een key wisselen of opruimen, verbruik lezen |
| [modellen](../modellen/spec.md) | 12 | Gedrag na een fout, het standaardmodel bij de eerste start, een ontbrekend model van Auto, leesbare namen, modellen die geen sessie kunnen |
| [desktop-en-verpakking](../desktop-en-verpakking/spec.md) | 9 | Identiteit, versienummer, de poort voor ontwikkelaars, `openwork://`, naast OpenWork draaien, Windows |
| [releaseschakelaars](../releaseschakelaars/spec.md) | 13 | Drie vlaggen hard uitzetten, zien wat aan staat, wanneer vlaggen aan gaan, wat er na juli 2027 mee gebeurt, op slot of uit beeld |
| [ontwikkelproces](../ontwikkelproces/spec.md) | 12 | De pipeline op GitHub, een verplichte controle, ontbrekende tests, hoe er uitgebracht wordt, de rol van README en to-do-map |
| [frontend-contract-en-demo](../frontend-contract-en-demo/spec.md) | 10 | Gegevens op de server, een trage start, de uitvoermodus, wat de demo toont, welke ontbrekende routes er komen |
| [ontwerpsysteem-en-teksten](../ontwerpsysteem-en-teksten/spec.md) | 8 | De rij "Language", de namen die de AI gebruikt, het woord "team knowledge", zinnen die een UX-expert moet kiezen |
| [app-shell](../app-shell/spec.md) | 11 | Sessies van My agent in de zijbalk, "Done" onthouden, sneltoetsen en menu, een echte controle voor de pil, de naam van de gebruiker, de telefoon |
| [onboarding](../onboarding/spec.md) | 10 | Een key die ontbreekt, alleen een nieuwe key invoeren, hervatten, een trage server, de starters tonen |
| [instellingen](../instellingen/spec.md) | 12 | Uitvoermodus, persoonlijke variabelen, extra mappen, taal, plug-ins, verbruik, alleen-lezen |
| [my-agent](../my-agent/spec.md) | 13 | `SOUL.md` als aanvulling, het sjabloon bijwerken, voorstellen die mislukken, alleen-lezen, zien op Voor jou, één pagina |
| [my-agent-opslag](../my-agent-opslag/spec.md) | 10 | Gewijzigde instellingen herstellen, andere bestanden dan Markdown, een tweede apparaat, eigen opslag loskoppelen, teksten zonder "team" |
| [projecten](../projecten/spec.md) | 11 | Gegevens op de server, de plek van "Upload", opruimen bij weghalen, archiveren, links voor de AI, een verplaatste map |
| [werkwijzen-en-skills](../werkwijzen-en-skills/spec.md) | 18 | Skills uit hogere mappen, wijzigen zonder dubbele kop, verwijderen en vervangen, commando's als gewone tekst, een kaart, welke agent een sessie krijgt, "Instructions" bij My agent |
| [dromen](../dromen/spec.md) | 15 | Voortgang na een fout, wie het leeshulpmiddel mag gebruiken, uitzonderen, een geweigerd voorstel, de uitleg bij de schakelaar, of een gemiste, mislukte of wachtende droom op Voor jou hoort |
| [sessies](../sessies/spec.md) | 8 | Bladeren, waar archief en notities horen, My agent in de lijsten, verplaatsen, opruimen bij verwijderen |
| [chat](../chat/spec.md) | 10 | Gedrag van de engine dat niet gemeten is, de wachtrij na een stop, dicteren, de chip van een connectie, bijlagen opruimen, afbeeldingen |
| [documentpaneel](../documentpaneel/spec.md) | 11 | Links naar buiten, het internet voor een webpagina, andere bestandstypen, foutmeldingen, "Draft" |
| [voor-jou](../voor-jou/spec.md) | 14 | My agent op de pagina, te grote bestanden, werktijden, dubbel versturen, oude kaarten, meldingen van het systeem |
| [agent-rondes](../agent-rondes/spec.md) | 12 | Werktijden, een server voor Microsoft 365 zonder techniek, controle van wat de AI over een mail zegt, een proef vooraf |
| [taken](../taken/spec.md) | 8 | Te grote lijsten, bewerken in de app, taken van anderen, los van de agent aanzetten |
| [routines](../routines/spec.md) | 12 | Gemist werk tonen, dubbele runs, routines van BonzaiWork zelf, alleen-lezen, een kapot bestand, een weggehaald project |
| [opnames](../opnames/spec.md) | 15 | Volgorde en plek, model, sprekers, lokaal of niet, toestemming en bewaartermijn, wat de gebruiker ermee kan |
| [feedback](../feedback/spec.md) | 10 | Een openbare repository, opschonen op Windows, taal en naam, een schakelaar, waarschuwen bij afkappen |
| [connecties](../connecties/spec.md) | 12 | Dubbele namen, connecties uit een configbestand, waarschuwen bij een lokaal programma, toestemming bij versturen, de chip |
| [mobiele-app](../mobiele-app/spec.md) | 21 | Of en wanneer het gebouwd wordt, wat de eerste versie kan, een extra app tegen E1 in, koppelen, het account bij Apple |
| [teamkennis](../teamkennis/spec.md) | 19 | Git over SSH als drager, wie het team is, goedkeuren door een tweede, de kaart, ontvangen, code van anderen, leden en zichtbaarheid |
| [personal-connections](../personal-connections/spec.md) | 8 | Elk met een voorlopige keuze: uitzetten in My agent, aanmelding vergeten, aanbieden, samen met de root |
| [project-chat-root](../project-chat-root/spec.md) | 3 | De vaste bestanden dicht, skills van een project die niet laden, eigen instructies voor de root |
| [spec-driven-development](../spec-driven-development/spec.md) | 2 | Vier bestanden die de hook niet volgt, en tests van de hook in de pipeline |

## Bijlage A. Herkomst: besluiten per eis

De codes komen uit de README, de plannen en de kennisbank. Een link gaat naar het besluit. Dit is een selectie van besluiten die het
hele product raken; de andere staan in bijlage A van de onderwerpen. "Voorlopig" is de status in de kennisbank: het besluit kan nog
veranderen. Een streepje bij Id betekent: geen kort nummer.

| Besluit | Id | Wat het zegt | Eisen |
|---|---|---|---|
| [harde-eisen](../../kennisbank/knowledge/eisen/harde-eisen.md) | `E1` tot en met `E7` | De zeven harde eisen | FR-001 tot en met FR-011 |
| [gouden-regel](../../kennisbank/knowledge/eisen/gouden-regel.md), [niet-doen](../../kennisbank/knowledge/eisen/niet-doen.md) | – | Importeren, niet aanpassen; geen `ee`, geen keys in bestanden, geen tweede provider | FR-003, FR-004, FR-007, FR-008, NFR-04 |
| [windows-regels](../../kennisbank/knowledge/eisen/windows-regels.md) | – | Acht regels voor code die ook op Windows moet werken | NFR-01 |
| [eigen-ui](../../kennisbank/knowledge/besluiten/platform/eigen-ui.md) | afwijking 2 | Eigen schermen, niets uit `apps/app` | FR-002, K1, K6 |
| [releases-mergen](../../kennisbank/knowledge/besluiten/platform/releases-mergen.md) | – | Alleen uitgebrachte versies van OpenWork overnemen | US-13, SC-04 |
| [server-hooks-aanhaakpunt](../../kennisbank/knowledge/besluiten/platform/server-hooks-aanhaakpunt.md) | afwijking 3 | Eén aanhaakpunt voor de server | FR-005 |
| [upstream-workflows-uit](../../kennisbank/knowledge/besluiten/platform/upstream-workflows-uit.md) | – | Van de workflows van OpenWork draaien er in de fork maar enkele; alleen documentatie slaat de pipeline over | FR-053, BG-03 |
| [litellm-enige-provider](../../kennisbank/knowledge/besluiten/platform/litellm-enige-provider.md) | `E4` | Alleen LiteLLM | FR-008 |
| [claude-agent-niet-weigeren](../../kennisbank/knowledge/besluiten/platform/claude-agent-niet-weigeren.md) | – | De provider in de engine die Claude Code start, blijft dicht met een regel en een pad dat niet bestaat | FR-008 |
| [geen-modelcatalogus](../../kennisbank/knowledge/besluiten/platform/geen-modelcatalogus.md) | – | De lijst van modellen komt uit LiteLLM | FR-009 |
| [keys-keychain-proxy](../../kennisbank/knowledge/besluiten/platform/keys-keychain-proxy.md) | `E5` | De key versleuteld bewaard; de lokale route voegt hem toe | FR-010, FR-011 |
| [key-per-gebruiker-of-project](../../kennisbank/knowledge/besluiten/platform/key-per-gebruiker-of-project.md) | `O1` | Twee standen voor de key | FR-012 |
| [litellm-url-ingebakken](../../kennisbank/knowledge/besluiten/platform/litellm-url-ingebakken.md) | `O3` | Het adres zit in de build | FR-013 |
| [eerste-release-persoonlijk](../../kennisbank/knowledge/besluiten/platform/eerste-release-persoonlijk.md) | `OV-01` van teamkennis | Eerst persoonlijk, zonder team en updater; uitzetten wist niets | FR-014, FR-041 tot en met FR-044, FR-046, FR-052 |
| [taken-als-checkbox](../../kennisbank/knowledge/besluiten/functies/taken-als-checkbox.md) | `T1` | Een taak is een regel in een notitie | FR-015 |
| [sync-is-code](../../kennisbank/knowledge/besluiten/breinen/sync-is-code.md) | – | De server bewaart, niet de AI | FR-016, FR-029 |
| [git-meegeleverd](../../kennisbank/knowledge/besluiten/breinen/git-meegeleverd.md) | `B1` | Git zit in de app | FR-001, FR-016 |
| [eigen-v2-geschiedenis](../../kennisbank/knowledge/besluiten/platform/eigen-v2-geschiedenis.md) | – | Een eigen database voor sessies | FR-017 |
| [alleen-engine-v2](../../kennisbank/knowledge/besluiten/platform/alleen-engine-v2.md) | afwijking 4 | De app gebruikt alleen v2 | FR-021 |
| [project-is-workspace](../../kennisbank/knowledge/besluiten/platform/project-is-workspace.md) | – | Alles hoort bij een project | FR-019 |
| [project-staat-in-het-persoonlijke-brein](../../kennisbank/knowledge/besluiten/breinen/project-staat-in-het-persoonlijke-brein.md) | `P1` en `P2` van het contract | Een project staat in My agent | FR-020 |
| [sessies-prive](../../kennisbank/knowledge/besluiten/functies/sessies-prive.md) | `V3-7` | Een sessie is van één gebruiker | FR-022 |
| `DESIGN.md` | `S5` | Niets opent vanzelf of neemt de focus over | FR-023 |
| [fouten-op-hun-plek](../../kennisbank/knowledge/besluiten/functies/fouten-op-hun-plek.md) | – | Een fout staat waar ze gebeurt | FR-024, FR-058 |
| [een-agent](../../kennisbank/knowledge/besluiten/functies/een-agent.md) | `V3-5` | Eén agent; het project bepaalt context en key | FR-025 |
| [persoonlijk-brein-sjabloon](../../kennisbank/knowledge/besluiten/breinen/persoonlijk-brein-sjabloon.md) | `S3` | My agent begint met een sjabloon; `SOUL.md` en `USER.md` gaan mee in elke sessie | FR-026, FR-027 |
| [voorkeuren-via-kaart](../../kennisbank/knowledge/besluiten/breinen/voorkeuren-via-kaart.md) | – | De AI stelt voor, de gebruiker keurt goed | FR-026, FR-027 |
| [alleen-de-gebruiker-geeft-akkoord](../../kennisbank/knowledge/besluiten/breinen/alleen-de-gebruiker-geeft-akkoord.md) | `G63` | Akkoord kan alleen met het token van de eigenaar van de computer. Bekende grens: met de shell kan de AI dat lezen | FR-027, FR-031, BG-01, BG-25 |
| [alleen-gebruiker-verstuurt](../../kennisbank/knowledge/besluiten/functies/alleen-gebruiker-verstuurt.md) | `T7` | Mail gaat alleen na een klik weg | FR-028 |
| [delen-op-verzoek](../../kennisbank/knowledge/besluiten/breinen/delen-op-verzoek.md) | `V0`, `D1` | Delen gaat met een kaart | FR-031, US-9 |
| [ai-deelt-niets-zonder-kaart](../../kennisbank/knowledge/besluiten/breinen/ai-deelt-niets-zonder-kaart.md) | `P41` | De AI deelt niets zonder kaart | FR-031, US-9 |
| [alleen-tekst-uit-de-gedeelde-laag](../../kennisbank/knowledge/besluiten/breinen/alleen-tekst-uit-de-gedeelde-laag.md) | `N` | Van een team laadt alleen tekst | US-9 |
| [vervangen-zonder-schakelaar](../../kennisbank/knowledge/besluiten/breinen/vervangen-zonder-schakelaar.md) | `V7` | Delen op verzoek verving het oude delen zonder schakelaar | K6 |
| [Plan van de persoonlijke agent](../../persoonlijke-agent-plan.md) | `T10` | Alles van de agent staat uit tot de gebruiker het aanzet, met een noodrem | FR-032, FR-045 |
| [dromen](../../kennisbank/knowledge/besluiten/breinen/dromen.md) | `S4` | Dromen staat uit, werkt met kaarten, haalt één keer in en heeft een noodrem | FR-032, FR-033, FR-045, US-7 |
| [`frontend-contract.md`](../../frontend-contract.md) | `R1` | Een gemiste routine wordt gemeld en niet ingehaald | FR-033 |
| [bonzaiwork-onderdelen](../../kennisbank/knowledge/besluiten/breinen/bonzaiwork-onderdelen.md) | `P1` van de README | Meegeleverde skills en commando's met een versie en een noodrem | FR-045 |
| [zijbalk-voor-jou](../../kennisbank/knowledge/besluiten/functies/zijbalk-voor-jou.md) | `V2-3` | De app begint op Voor jou | US-1, US-5 |
| [agent-kiest-taak](../../kennisbank/knowledge/besluiten/functies/agent-kiest-taak.md) | `T4` | De agent wijst één taak aan | US-5 |
| [live-doet-niet-alsof](../../kennisbank/knowledge/besluiten/platform/live-doet-niet-alsof.md) | `V2-6` | Geen voorbeeldgegevens in de echte app; de server zegt wat er kan | FR-034 tot en met FR-036, FR-038, K5 |
| `DESIGN.md` | `P4` | Wat niet werkt, staat zichtbaar op slot | FR-035, FR-039 |
| [demo-zonder-namen-van-personen](../../kennisbank/knowledge/besluiten/platform/demo-zonder-namen-van-personen.md) | – | De demo noemt niemand | FR-037, NFR-10 |
| [microfoon-is-dicteren](../../kennisbank/knowledge/besluiten/functies/microfoon-is-dicteren.md) | `V2-5` | De microfoon is voor dicteren, en staat nog uit | FR-039 |
| [transcriptie-via-litellm](../../kennisbank/knowledge/besluiten/platform/transcriptie-via-litellm.md) | `O2` | Uitschrijven loopt via LiteLLM | FR-056, K3 |
| [persoonlijke-connecties-staan-overal-aan](../../kennisbank/knowledge/besluiten/functies/persoonlijke-connecties-staan-overal-aan.md) | – | Een persoonlijke connectie staat in elk project aan, achter een eigen vlag | FR-041 |
| [chat-draait-in-de-root-van-my-agent](../../kennisbank/knowledge/besluiten/breinen/chat-draait-in-de-root-van-my-agent.md) (voorlopig) | – | Een projectsessie draait in de map van My agent, achter een eigen vlag | FR-041 |
| [app-in-het-engels](../../kennisbank/knowledge/besluiten/functies/app-in-het-engels.md) | `V3-2` | Engelse app, Nederlandse AI, vaste woorden | FR-047, FR-048 |
| [ontwerpsysteem-leidend](../../kennisbank/knowledge/besluiten/platform/ontwerpsysteem-leidend.md) | `V3-1` | Het ontwerpsysteem bepaalt het uiterlijk, zonder schakelaar | FR-049, NFR-11, K6 |
| [app-naam](../../kennisbank/knowledge/besluiten/platform/app-naam.md) (voorlopig; de identiteit staat open, OV-01) | `O4` | De naam van de app; id, ondertekening en updates staan open | FR-050, OV-01 |
| [naam-pas-na-ready](../../kennisbank/knowledge/besluiten/platform/naam-pas-na-ready.md) (voorlopig) | – | De naam in de menubalk verandert pas na de start, zodat bewaarde keys leesbaar blijven | FR-011, FR-050, BG-08 |
| [builder-config-mjs](../../kennisbank/knowledge/besluiten/platform/builder-config-mjs.md) | afwijking 6 | De bouwconfiguratie leest die van OpenWork en vervangt alleen wat van BonzaiWork is | FR-051 |
| [bouwinstellingen-in-een-bestand](../../kennisbank/knowledge/besluiten/platform/bouwinstellingen-in-een-bestand.md) (voorlopig) | – | Instellingen van een build staan buiten de repository | FR-051 |
| [checks-voor-het-pushen](../../kennisbank/knowledge/besluiten/platform/checks-voor-het-pushen.md) | – | Eerst toetsen, dan pushen | FR-053 |
| [specificatie-eerst](../../kennisbank/knowledge/besluiten/platform/specificatie-eerst.md) | – | Eerst de specificatie | FR-054 |
| [specificaties-voor-het-hele-product](../../kennisbank/knowledge/besluiten/platform/specificaties-voor-het-hele-product.md) | – | Elk onderdeel heeft een specificatie en een plan | FR-054, D-7 |
| [feedback-redirect](../../kennisbank/knowledge/besluiten/functies/feedback-redirect.md) | `B2` | Feedback via de browser van de gebruiker | FR-055 |
| [`referentie.md`](../../referentie.md) | `O5` | De juridische controle van licentie, naam en logo. Open | OV-02 |
| **Vervangen:** [ui-v2-volledige-vervanging](../../kennisbank/knowledge/besluiten/platform/ui-v2-volledige-vervanging.md) | `V2-1` | De schermen in één keer vervangen, zonder schakelaar. Vervangen door `V3-1` | K6 |
| **Vervangen:** [woorden-in-de-app](../../kennisbank/knowledge/besluiten/functies/woorden-in-de-app.md) | `P47` | Nederlandse woorden in de app. Vervangen door `V3-2` | FR-048 |

Geen besluit gevonden voor FR-018, FR-030, FR-040 (een regel van `AGENTS.md`), FR-057 (alleen een voorstel), FR-059, FR-060 en het grootste
deel van FR-042 en FR-058; die komen uit de code. Ook niet voor het overschrijden van de grens van tien gewijzigde bestanden (NFR-09), het
ontbreken van een schakelaar voor connecties en de modelkeuze (K6), connecties en de shell zonder toestemming (BG-22), en een snelheidseis voor het hele
product (NFR-07).
