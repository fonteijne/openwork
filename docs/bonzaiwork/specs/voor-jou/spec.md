# Voor jou: specificatie

Wat de pagina Voor jou ("For you") doet en waarom: de pagina waarop de app opent, met een composer, alles wat op de
gebruiker wacht en, als de agent aan staat, één taak om mee te beginnen. Hoe het gebouwd is, staat in [plan.md](plan.md).

| | |
|---|---|
| **Status** | Gebouwd en in `nightly`. De onderdelen van de agent zijn gebouwd, maar staan uit tot de gebruiker ze aanzet. Alles van het team staat achter `bonzaiworkTeamKnowledge`, die standaard uit staat. Mail, agenda en de rondes zijn niet met het echte systeem getest. De nieuwste commit die deze pagina raakt, is van 18 december 2026; de gelezen geschiedenis is ondiep. |
| **Peildatum** | 25 december 2026. De code is gelezen op commit `986ab2457`. |
| **Bronnen** | [`persoonlijke-agent-plan.md`](../../persoonlijke-agent-plan.md) (T1 tot en met T11; de schermen erin zijn ouder dan nu), [`ui-v2.md`](../../ui-v2.md), [`ui-v3.md`](../../ui-v3.md), [`ui-ux-overhaul.md`](../../ui-ux-overhaul.md) §5 en [de stand ervan](../../ui-ux-overhaul-stand.md) (achterhaald, wel bron van redenen), [`frontend-contract.md`](../../frontend-contract.md), [`architectuur/persoonlijke-agent.md`](../../kennisbank/knowledge/architectuur/persoonlijke-agent.md) (concept), [`DESIGN.md`](../../../../DESIGN.md) |
| **Besluiten** | In de kennisbank, map `besluiten/functies/` (bijlage A) |
| **Grenst aan** | [agent-rondes](../agent-rondes/spec.md) (de rondes, de hulpmiddelen van de agent en Microsoft 365), [taken](../taken/spec.md) (notatie, index, de pagina Tasks, afvinken en delen), [chat](../chat/spec.md) (de composer, de toestemmings- en de vraagkaart), [sessies](../sessies/spec.md) (wat een sessie is), [projecten](../projecten/spec.md) (de startpagina van een project), [routines](../routines/spec.md) (de stand achter de routinekaart), [teamkennis](../teamkennis/spec.md) (delen, conflicten), [my-agent](../my-agent/spec.md) en [my-agent-opslag](../my-agent-opslag/spec.md) (My agent, voorstellen voor voorkeuren, en de opslag), [dromen](../dromen/spec.md) (voorstellen voor `USER.md` en `SOUL.md`), [litellm-en-keys](../litellm-en-keys/spec.md) en [modellen](../modellen/spec.md) (sleutel en model), [app-shell](../app-shell/spec.md) (zijbalk, palet, sneltoetsen), [onboarding](../onboarding/spec.md) (de eerste start), [instellingen](../instellingen/spec.md) (de plaats van het blok "For you and Tasks"), [engine-en-toegang](../engine-en-toegang/spec.md) (wat de AI mag, en de kaart in de sessie voor het lezen van een ander project), [documentpaneel](../documentpaneel/spec.md) (links in tekst), [upstream-fork](../upstream-fork/spec.md) (het aanhaakpunt in de server), [ontwerpsysteem-en-teksten](../ontwerpsysteem-en-teksten/spec.md) (meldingen en kaartvorm), [releaseschakelaars](../releaseschakelaars/spec.md), [frontend-contract-en-demo](../frontend-contract-en-demo/spec.md) |
| **Beslist door** | de eigenaar van BonzaiWork |

## Hoe je dit leest

- Dit is een specificatie volgens spec-driven development. `spec.md` zegt wat het product doet en waarom, `plan.md` hoe
  het gebouwd is. Een volgende ronde begint hier: eerst de specificatie, dan het plan, dan de code.
- De specificatie beschrijft wat er nu is, niet wat er moet komen. Waar een document en de code verschillen, volgt ze de
  code en noemt ze het verschil in §13. Wat nog beslist moet worden, staat in §14.
- Teksten van de app staan in het Engels tussen aanhalingstekens, zoals de app ze toont ("Not now"). `<naam>` is een
  ingevulde waarde.
- "De agent aan" betekent: de gebruiker zette in de instellingen "Your agent works on For you and Tasks" aan, en de
  beheerder zette hem niet uit. Na installatie staat hij **uit**.
- Toetsen staan zoals op de Mac. Op Windows en Linux is ⌘ de Ctrl-toets. ⏎ is Enter, ⇧ is Shift.
- Nummers: `US` gebruikersverhaal, `FR` functionele eis, `NFR` niet-functionele eis, `SC` succescriterium, `RG`
  randgeval, `BG` bekende grens, `K` tegenspraak, `OV` open vraag.
- Tussen haakjes staat waar een eis vandaan komt: een besluit (`T1` tot en met `T11` uit het agentplan, `V2-3`, `V3-2`),
  een ontwerpregel uit `DESIGN.md` (`P4`, `P7`, `P8`, `P9`), een document (`plan` is `persoonlijke-agent-plan.md`,
  `ontwerp` is `ui-ux-overhaul.md` met de stand ervan), of `code` als alleen de code het zegt. Staat er "reden niet
  vastgelegd", dan is er gezocht en niets gevonden.
- "Afgeleid" betekent: het volgt uit de code, maar het is niet uitgevoerd en geen test of document zegt het.
- Merktekens in deze specificatie:
  - **[VLAG UIT]** gebouwd, achter een schakelaar die standaard uit staat;
  - **[DEMO]** komt alleen in de demo voor;
  - **[NIET GEMETEN]** niet getest op dat platform of met het echte systeem;
  - **[OPEN]** de eigenaar moet nog beslissen.
- Een onderdeel van de agent krijgt geen merkteken voor de schakelaar van de agent zelf: die staat in de app en de
  gebruiker beslist erover (FR-081 en verder).

## 1. In het kort

Voor jou is de pagina waarop BonzaiWork opent. Bovenaan staat een composer: één vraag start een sessie in het project
dat erboven gekozen is. Daaronder staat "Waiting for you": één kaart per ding dat op de gebruiker wacht, uit alle
projecten samen. De AI vraagt toestemming, stelt een vraag, een sessie is mislukt, een routine werd gemist. De gebruiker
beslist op de kaart zelf en blijft op de pagina. Verder staat er wat er loopt ("Running"), wat er klaar kwam
("While you were away") en wat er vandaag nog komt ("Today").

Zet de gebruiker de agent aan, dan komt daar het werk van de agent bij. De agent kiest één taak ("Start here") en zet de
eerste stap klaar. Hij legt mail die een antwoord vraagt neer met een concept, zet voorbereiding klaar bij een afspraak
en stelt voor een belofte als taak te noteren. **De agent leest en stelt voor; versturen doet alleen de gebruiker**, met
een klik op een geopende kaart. Aan het einde van de dag sluit de gebruiker af en kiest hij waarmee hij morgen begint.

De pagina wijst steeds één ding aan: er is één gevulde knop. Een beslissing waarop een sessie stilstaat gaat voor.
De server bewaart wat de agent vond en wat de gebruiker ermee deed op de computer van de gebruiker, in één bestand.
Taken staan daar niet in; die staan als gewone regels in de notities.

## 2. Waarom

**Het probleem.** Werk met een AI loopt in meer sessies en projecten tegelijk. Zonder één plek moet de gebruiker elke
sessie langs om te zien waar iets op hem wacht (`ontwerp`). Daarnaast is beginnen moeilijk voor wie moeite heeft met
kiezen, snel afgeleid raakt of tijd slecht voelt. Een overzicht helpt dan niet: "dat is een tweede inbox" (`plan` §0).

**Voor wie.** Voor kenniswerkers zonder technische achtergrond. De onderdelen van de agent zijn bedoeld voor wie moeite
heeft met kiezen, starten en onthouden (`T4`).

**De principes waar de rest uit volgt:**

1. **Uitvoeren omzetten in beoordelen (`plan` §0).** Elk ding komt binnen met de eerste stap al gedaan: een taak met een
   eerste stap, een mail met een concept, een afspraak met voorbereiding. De gebruiker beoordeelt.
2. **De agent kiest, niet de gebruiker (`T4`).** De pagina toont één taak, geen lijst om uit te kiezen. Een vaste
   volgorde kiest; de AI schrijft alleen de reden en de eerste stap. Zo is de keuze voorspelbaar en kost ze geen model.
3. **Eén ding wint (`P7`).** Op elk scherm trekt één element de aandacht. Wat een sessie stilzet, gaat voor.
4. **Alleen de gebruiker verstuurt (`T7`).** Een verstuurd bericht is niet terug te halen. De agent heeft geen
   hulpmiddel dat verstuurt. Een kwaadaardige mail levert zo hooguit een voorstel op. Dit is een eigenschap van de bouw,
   geen afspraak in een opdracht.
5. **Niets stil toevoegen (`T6`).** Een gevonden belofte is een voorstel: "een fout item in de lijst kost meer
   vertrouwen dan de klik".
6. **Nooit per ongeluk beslissen.** Weigeren en versturen zijn niet terug te draaien (`P8`). Een toets telt daarom
   alleen op een kaart die de gebruiker zelf koos.
7. **Uit tot je het aanzet (`T10`).** De agent, de agenda en de mail hebben elk een eigen schakelaar.
8. **Parkeren zonder te wisselen (`T5`).** Een gedachte komt meestal midden in iets anders op. Daarom kan parkeren
   overal, en blijft de gebruiker waar hij was.

**Geschiedenis.** De pagina heette "Vandaag" en toonde ook projecten en alles met een datum. Met de nieuwe zijbalk
(`V2-3`) werd het Voor jou; projecten en taken kregen een eigen pagina. In de code, de routes en de foutteksten van de
server heet de functie nog "Vandaag" of `today`.

## 3. Begrippen

| Begrip | In de app | In code en docs | Betekenis |
|---|---|---|---|
| Voor jou | "For you" | `home`, route `#/`; "Vandaag" in oudere stukken | De startpagina |
| Kaart | – | `AttentionItem` | Eén ding dat op de gebruiker wacht |
| Wachtlijst | "Waiting for you" | `attention` | Alle kaarten samen, in vaste volgorde |
| De agent | "Your agent" | `today`, `@bonzaiwork/today`, MCP-server `vandaag` | My agent zoals hij in rondes voor Voor jou en Taken werkt |
| Breinkaart | – | `AttentionItem` met `kind: "brain"` | Een kaart over een conflict of fout bij My agent of bij de teamkennis van een project |
| Kaart van de agent | – | `DayItem`, soort `world`: `message`, `meeting`, `commitment` | Een kaart die de agent maakte: mail, afspraak of belofte |
| Start here | "Start here" | `start`, `StartHere`; "Start hier" in de plannen | De ene taak waarmee de gebruiker nu begint |
| Focus | "You were working on <taak>" | `focus` | De taak die de gebruiker startte |
| Overslaan | "Not now" | `skip`; "Niet nu" | Vandaag een andere taak vragen |
| Parkeren | "Park a thought" | `park`, `inbox.md` | Een losse gedachte wegzetten |
| Belofte | "Promise found" | `commitment`; "toezegging" | Iets wat de gebruiker beloofde of wat hem beloofd is |
| Dagplan | "Day plan" | `plan`, `DayPlan` | Een voorstel met blokken voor vandaag |
| Dag afsluiten | "Close the day" | `close`, `closeDay` | Stoppen voor vandaag en kiezen waar morgen begint |
| Opruimen | "Clean up" | `cleanup` | Een sessie die taken in gewone zinnen omzet in taakregels |
| Focaal element | – | `focal` | Het ene onderdeel met de gevulde knop |
| Eigen en team | "Your tasks", "Team tasks" | `layer`: `own`, `shared` | Taken in My agent tegenover taken in teamkennis |

**Woorden die meer dan één ding betekenen:**

- **Today**: het blok "Today" met de dag van vandaag, en in de code de hele dienst van de agent.
- **Agent**: in "Your agent requests permission" is het de AI in een gewone sessie; in "Turn on your agent first" is het
  de agent met rondes. In deze specificatie is "de agent" altijd de tweede, en "de AI" de eerste.
- **Focus**: de taak waaraan de gebruiker werkt, en de plek van het toetsenbord op het scherm. Waar het toetsenbord
  bedoeld is, staat "toetsenbordfocus".
- **Discard, Ignore, Handled, Read en Seen**: vijf knoppen die alle vijf iets weghalen zonder iets te versturen.

## 4. Doelen en wat er bewust niet is

- **D-1** Alles wat op de gebruiker wacht, staat op één plek, uit alle projecten.
- **D-2** De gebruiker beslist op de kaart, zonder de pagina te verlaten.
- **D-3** De gebruiker begint zonder te kiezen: één taak, met de eerste stap klaar (`T4`).
- **D-4** Niets verlaat de computer zonder dat de gebruiker de hele tekst zag en klikte (`T7`, `P9`).
- **D-5** Een gedachte is weg te zetten zonder de taak te verlaten (`T5`).
- **D-6** De pagina werkt ook zonder agent en zonder teamkennis.
- **D-7** Een nieuwe sessie starten kan direct bij het openen van de app.

**Bewust niet gebouwd:**

- **Een lijst met taken op deze pagina.** Een overzicht is een tweede inbox (`T4`). De lijst staat op
  [Taken](../taken/spec.md); Voor jou toont alleen tellers.
- **Een hulpmiddel waarmee de agent verstuurt.** Een fout bericht is niet terug te draaien (`T7`).
- **Een belofte stil toevoegen.** Zie principe 5 (`T6`).
- **Outlook via de cloud van OpenWork.** Alles blijft lokaal (`T8`, harde eis `E6`).
- **Slack en een tweede agenda.** Uit de code gehaald om de eerste versie klein te houden. Een vlag is niet gekozen,
  want dan blijft de code bestaan. Oude gegevens blijven staan en worden genegeerd
  ([besluit](../../kennisbank/knowledge/besluiten/functies/mvp-zonder-slack-en-bridge.md)).
- **"Undo" op "Denied".** De engine kan een antwoord niet terugnemen (`ontwerp`, stand). In plaats daarvan telt esc
  niet vanzelf (FR-036).
- **Een rode melding onderin het scherm.** Een korte melding bevestigt alleen; een fout staat op haar plek of bovenaan
  de werkplek ([besluit](../../kennisbank/knowledge/besluiten/functies/fouten-op-hun-plek.md)).
- **Een index van taken op schijf.** De server leest de notities elke keer opnieuw, zodat er geen tweede waarheid
  ontstaat (`T1`).
- **Projecten op deze pagina.** Ze kregen een eigen pagina met `V2-3`.
- **Uitleg op de pagina.** Een scherm toont stand, het legt zichzelf niet uit (`P1` van `DESIGN.md`).

**Niet gebouwd, zonder besluit:** een systeemmelding als er iets wacht (BG-10), een scherm voor de werktijden (BG-11) en
parkeren vanuit de composer (BG-12).

## 5. Wie ermee te maken heeft

| Rol | Wat hij doet |
|---|---|
| Gebruiker | Start sessies, beslist op kaarten, verstuurt, parkeert, sluit de dag af; zet de agent aan of uit |
| De AI in een sessie | Vraagt toestemming of stelt een vraag, en staat stil tot er een antwoord is |
| De agent | Meldt mail, voorbereiding, beloftes, een eerste stap en een dagplan, in zijn rondes. Verstuurt niets |
| De server | Leest de taken, kiest de taak voor "Start here", bewaart kaarten en beslissingen, en verstuurt na een klik |
| Beheerder | Kan de agent voor een hele installatie uitzetten met `BONZAIWORK_TODAY=0` en de plaats van de gegevens kiezen met `BONZAIWORK_STATE_DIR` |
| Het team | Alleen met teamkennis aan **[VLAG UIT: `bonzaiworkTeamKnowledge`]**: taken van het team, wijzigingen van collega's en deelkaarten |
| Bouwer van een build | Bepaalt de releaseschakelaars ([releaseschakelaars](../releaseschakelaars/spec.md)) |

## 6. Gebruikersverhalen en acceptatiescenario's

Volgorde op prioriteit, behalve US-15 (P1): die staat achteraan omdat ze op de andere verhalen voortbouwt. P1 is de kern:
zonder P1 is er geen startpagina.

### US-1 Een sessie starten vanaf de startpagina (P1)

Een gebruiker opent de app, typt wat hij wil en is aan het werk.

**Waarom P1.** Dit is de eerste handeling na het openen van de app.

**Los te toetsen.** In de demo: kies een project, typ een vraag, druk op ⏎.

1. **Gegeven** minstens één project, **wanneer** de app opent, **dan** staat bovenaan een composer met "What would you
   like to work on?" en een projectpil met het laatst gebruikte project.
2. **Gegeven** nog geen laatst gebruikt project, **wanneer** de pagina opent, **dan** kiest de pil het eerste
   vastgemaakte project, en anders het eerste project, in de volgorde van de zijbalk (FR-012).
3. **Gegeven** de pil, **wanneer** de gebruiker hem opent, **dan** ziet hij "Choose a project", een zoekveld
   "Search for a project" en per project zijn stand; het gekozen project heeft een vinkje.
4. **Gegeven** een getypte vraag, **wanneer** de gebruiker verstuurt, **dan** ontstaat een sessie in dat project, opent
   die sessie met de vraag erin, en is de composer op Voor jou weer leeg.
5. **Gegeven** een getypte vraag, **wanneer** het maken van de sessie mislukt, **dan** blijft de tekst staan en verschijnt
   een foutmelding.
6. **Gegeven** een project zonder Bonzai Key, **wanneer** de gebruiker het kiest, **dan** staan het tekstveld en de
   verstuurknop uit, en staat eronder "This project has no Bonzai Key yet" met de link "Connect Bonzai Key". Heeft de build
   één key per gebruiker, dan staat er "No Bonzai Key is connected yet".
7. **Gegeven** geen enkel project, **wanneer** de pagina opent, **dan** staat er "A session belongs to a project. Create a
   project first." met "New project".
8. **Gegeven** een zoekwoord dat nergens op past, **wanneer** de gebruiker zoekt, **dan** staat er "No project with this
   name".

### US-2 Zien wat er wacht (P1)

Een gebruiker wil weten of er iets op hem wacht, zonder elke sessie te openen.

**Waarom P1.** Een vraag of toestemming zet een sessie stil. Zonder deze lijst merkt niemand dat.

**Los te toetsen.** In de demo staan kaarten van elke soort. De volgorde heeft tests (§10).

1. **Gegeven** een sessie die toestemming vraagt en een gemiste routine, **wanneer** de gebruiker Voor jou opent, **dan**
   staat de toestemming boven de routine en telt de kop beide.
2. **Gegeven** vier wachtende kaarten en de agent aan, **wanneer** de pagina opent, **dan** zijn er drie te zien met
   daaronder "Show 1 more". Met de agent uit zijn alle vier te zien.
3. **Gegeven** kaarten op Voor jou, **wanneer** de gebruiker naar de zijbalk kijkt, **dan** staat daar hetzelfde getal.
4. **Gegeven** niets wacht, **wanneer** de pagina opent, **dan** staat er "Nothing is waiting for you", met " · next
   routine <wanneer>" als er een komt.
5. **Gegeven** de lijst is niet op te halen en er is geen oude lijst, **wanneer** de pagina opent, **dan** staat er "Could
   not load what is waiting for you right now." met "Retry".
6. **Gegeven** er was al een lijst, **wanneer** een volgende ophaalronde mislukt, **dan** blijft de oude lijst staan, zonder
   melding.
7. **Gegeven** één project faalt bij het ophalen, **wanneer** de lijst verschijnt, **dan** ontbreken de kaarten van dat
   project en zegt niets dat ze ontbreken (BG-02).
8. **Gegeven** een sessie van My agent vraagt toestemming, **wanneer** de gebruiker Voor jou opent, **dan** staat die
   kaart er niet en telt ze niet mee (BG-01).

### US-3 Beslissen op de kaart (P1)

Een gebruiker geeft toestemming of beantwoordt een vraag, en gaat door met de volgende kaart.

**Waarom P1.** De AI staat stil tot dit gebeurt.

**Los te toetsen.** In de demo, met muis en met alleen het toetsenbord. De toetsregels op een vraag hebben tests.

1. **Gegeven** een toestemmingskaart, **wanneer** de gebruiker "Allow" kiest, **dan** gaat de sessie door, verdwijnt de
   kaart meteen, daalt de teller en verschijnt "Allowed" met "Open session".
2. **Gegeven** een toestemmingskaart met toetsenbordfocus, **wanneer** de gebruiker ⏎ drukt, **dan** geldt dat als één
   keer toestaan, niet als "Always allow".
3. **Gegeven** een vraag met opties, **wanneer** de gebruiker 2 drukt, **dan** is de tweede optie gekozen; ⏎ bevestigt pas
   als elk veld een antwoord heeft.
4. **Gegeven** een vraag, **wanneer** de gebruiker "Stop" kiest, **dan** eindigt de beurt van de AI en verschijnt er geen
   melding.
5. **Gegeven** twee kaarten, **wanneer** de gebruiker de eerste beantwoordt, **dan** krijgt de kaart die op die plek komt
   de toetsenbordfocus.
6. **Gegeven** die kaart kreeg de focus van de app, **wanneer** de gebruiker binnen 300 milliseconden nog eens ⏎ drukt,
   **dan** gebeurt er niets.
7. **Gegeven** die kaart kreeg de focus van de app, **wanneer** de gebruiker esc drukt, **dan** wordt er niet geweigerd,
   tot hij de kaart zelf aanklikt of ernaar terugkeert.
8. **Gegeven** de gebruiker opent Voor jou, **wanneer** hij direct ⏎ of esc drukt, **dan** wordt er niets beantwoord: geen
   kaart heeft focus.
9. **Gegeven** een antwoord dat niet lukt, **wanneer** de server weigert, **dan** staat de fout in de kaart en blijft de
   kaart staan.

### US-4 Een mislukte sessie herstellen (P1)

Een sessie eindigde met een fout. De gebruiker ziet waarom en wat hij kan doen.

**Waarom P1.** Zonder deze kaart blijft werk liggen dat de gebruiker af dacht.

**Los te toetsen.** In de demo: de mislukte sessie. Er is geen test van deze kaart.

1. **Gegeven** een sessie die mislukte omdat het budget op is, **wanneer** de kaart verschijnt, **dan** staat er "Failed:
   the Bonzai Key’s budget is used up", met "View Bonzai Key" als eerste knop en "Retry" daarnaast.
2. **Gegeven** een sessie die mislukte omdat de AI-dienst niet bereikbaar was, **wanneer** de kaart verschijnt, **dan** is
   "Retry" de eerste knop en is er geen andere oplossing.
3. **Gegeven** zo'n kaart, **wanneer** de gebruiker "Retry" kiest, **dan** gaat de sessie terug tot zijn laatste bericht,
   gaat die tekst opnieuw, en verschijnt "Started again" met "Open session".
4. **Gegeven** het model bestaat niet meer, **wanneer** de gebruiker "Retry" kiest, **dan** draait de sessie op het
   startmodel van het project.
5. **Gegeven** het bericht had een bijlage, een commando of een skill, **wanneer** de gebruiker "Retry" kiest, **dan** gaat
   alleen de tekst mee, zonder dat de app het zegt (BG-05).
6. **Gegeven** een sessie zonder bericht van de gebruiker, **wanneer** hij "Retry" kiest, **dan** komt er een foutmelding
   en blijft de kaart staan.
7. **Gegeven** een sessie die op een andere computer mislukte, **wanneer** de gebruiker Voor jou hier opent, **dan** staat
   die kaart er niet (BG-04).

### US-5 Beginnen met één taak (P1)

Een gebruiker met de agent aan wil beginnen zonder te kiezen.

**Waarom P1.** Dit is de reden waarom de agent bestaat (`T4`).

**Los te toetsen.** `hooks.test.ts` toetst de keuze, het overslaan en de start op echte mappen. In de demo is de hele
handeling te doen.

1. **Gegeven** een taak van gisteren en een taak voor vandaag, **wanneer** de pagina opent, **dan** staat de taak van
   gisteren bij "Start here" met de reden "Overdue", of de eigen zin van de agent.
2. **Gegeven** de agent schreef een eerste stap, **wanneer** de kaart verschijnt, **dan** staat er "First step: <stap>".
3. **Gegeven** die kaart, **wanneer** de gebruiker "Start" kiest, **dan** ontstaat een sessie in het project van de taak
   met een opdracht die de eerste stap laat doen, wordt de taak de focus, verschijnt "Started" en opent de sessie.
4. **Gegeven** een taak zonder project, **wanneer** hij start, **dan** ontstaat de sessie in My agent.
5. **Gegeven** de kaart, **wanneer** de gebruiker "Not now" kiest, **dan** staat er een andere taak. Na drie keer op een
   dag is de knop weg en blijft de taak staan.
6. **Gegeven** alle taken zijn vandaag overgeslagen, **wanneer** de pagina ververst, **dan** staat de eerste taak van de
   volgorde er weer.
7. **Gegeven** een eigen taak, **wanneer** de gebruiker "Check off" kiest, **dan** is hij direct afgevinkt en telt
   "Checked off today · <n>" mee.
8. **Gegeven** het project van de taak heeft geen key of model, **wanneer** de gebruiker "Start" kiest, **dan** staat er
   "This project has no Bonzai Key or model yet; connect one to start." De focusregel verschijnt dan toch (RG-08).
9. **Gegeven** geen open taken, **wanneer** de pagina opent, **dan** staat er "No open tasks for you".
10. **Gegeven** teamkennis aan **[VLAG UIT: `bonzaiworkTeamKnowledge`]** en een taak van het team, **wanneer** de gebruiker
    "Check off" kiest, **dan** wacht de app 5 seconden met "Undo" voordat het team het ziet.

### US-6 Een mail beantwoorden (P1)

De agent vond een mail die een antwoord vraagt en schreef een concept. De gebruiker leest, past aan en verstuurt.
**[NIET GEMETEN]** met een echt account.

**Waarom P1.** Hier verlaat een tekst de computer. De regel dat alleen de gebruiker verstuurt, moet altijd kloppen.

**Los te toetsen.** `hooks.test.ts` met een nagebouwde server voor Microsoft 365, en `world-cards.test.tsx`.

1. **Gegeven** een mailkaart, **wanneer** ze verschijnt, **dan** staan er het onderwerp, "Mail from <naam> · <waarom> ·
   <tijd>", het begin van het concept, "Review reply" en "Later". Er is nog geen "Send".
2. **Gegeven** die kaart, **wanneer** de gebruiker "Review reply" kiest of ⏎ drukt, **dan** opent "Your reply" met het
   hele concept, "Sends this reply by email to <naam> · cannot be undone" en "Send".
3. **Gegeven** de geopende kaart met aangepaste tekst, **wanneer** de gebruiker "Send" kiest, **dan** verstuurt de server
   precies die tekst, verdwijnt de kaart en verschijnt "Sent".
4. **Gegeven** het versturen mislukt, **wanneer** de fout terugkomt, **dan** blijft de kaart staan en staat bovenaan de
   werkplek "Could not send it. Try again."
5. **Gegeven** een leeg veld, **wanneer** de gebruiker kijkt, **dan** staat "Send" uit.
6. **Gegeven** een mailkaart met toetsenbordfocus, **wanneer** de gebruiker esc drukt, **dan** is dat "Later": melding
   "Again tomorrow", en morgen staat de kaart er weer.
7. **Gegeven** de gebruiker antwoordde al ergens anders, **wanneer** hij "Handled" kiest op de geopende kaart, **dan**
   verdwijnt ze en wordt er niets verstuurd.
8. **Gegeven** een mail zonder antwoordmogelijkheid, **wanneer** de kaart verschijnt, **dan** zijn er alleen "Read" en
   "Later", en doet ⏎ niets.
9. **Gegeven** een mail met een opdracht aan de AI erin, **wanneer** de agent haar leest, **dan** levert dat hooguit een
   kaart op; er gaat niets weg zonder klik.

### US-7 Een gedachte parkeren (P2)

Midden in een taak schiet de gebruiker iets te binnen. Hij zet het weg en werkt door.

**Waarom P2.** Het voorkomt afleiding (`T5`), maar de pagina werkt ook zonder.

**Los te toetsen.** `hooks.test.ts` toetst waar de gedachte komt. Het venster heeft geen test.

1. **Gegeven** de agent aan, **wanneer** de gebruiker op een willekeurige pagina ⌘⇧G drukt, **dan** opent "Park a thought"
   met "What is on your mind?".
2. **Gegeven** een getypte gedachte, **wanneer** hij ⏎ drukt, **dan** verschijnt "Parked", blijft hij op dezelfde pagina,
   en staat de gedachte onderaan `inbox.md` in My agent met datum en tijd.
3. **Gegeven** een leeg veld, **wanneer** hij parkeert, **dan** staat er "Write what you want to park first."
4. **Gegeven** het parkeren mislukt, **wanneer** de fout komt, **dan** staat ze bij het veld en blijft de tekst staan, ook
   als hij het venster sluit en weer opent.
5. **Gegeven** de agent uit, **wanneer** hij ⌘⇧G drukt, **dan** verschijnt "Turn on your agent first (Settings › For you
   and Tasks) to park thoughts."
6. **Gegeven** een open venster of menu, **wanneer** hij ⌘⇧G drukt, **dan** gebeurt er niets.

### US-8 Zien waar je mee bezig was (P2)

De gebruiker komt terug op de pagina en wil weten waar hij gebleven was, en hoe lang hij al bezig is.

**Waarom P2.** Tijd is moeilijk te voelen; de regel maakt haar zichtbaar.

**Los te toetsen.** `features/today/model.test.ts` voor de minuten; in de demo na "Start".

1. **Gegeven** een gestarte taak, **wanneer** de gebruiker terugkomt op Voor jou, **dan** staat er "You were working on
   <taak>" met "just started", "1 minute" of "<n> minutes".
2. **Gegeven** 25 minuten zijn voorbij, **wanneer** de regel ververst, **dan** staat er "<n> minutes · time for a break".
   Er klinkt niets en er komt geen systeemmelding.
3. **Gegeven** de regel, **wanneer** hij "Stop" kiest, **dan** verdwijnt ze met de melding "Stopped"; de taak blijft open.
4. **Gegeven** de regel, **wanneer** hij "Check off" kiest, **dan** is de taak af en verdwijnt de regel.
5. **Gegeven** een eigen taak van een project, **wanneer** hij "Open session" kiest, **dan** wijst de link naar My agent in
   plaats van naar het project (BG-06, afgeleid).
6. **Gegeven** een focus van gisteren, **wanneer** hij de app vandaag opent, **dan** staat de regel er nog, met alle
   verstreken minuten (RG-09).

### US-9 Voorbereid naar een afspraak (P2)

Een afspraak begint zo. De gebruiker ziet waar en wanneer, met wat hij moet weten. **[NIET GEMETEN]** met een echte
agenda.

**Waarom P2.** Het vraagt een koppeling die standaard uit staat.

**Los te toetsen.** `hooks.test.ts` met een nagebouwde agenda.

1. **Gegeven** een afspraak over 30 minuten of minder, **wanneer** de pagina ververst, **dan** staat er een kaart met de
   titel van de afspraak, tijd, plaats, "from <organisator>" en "in <n> minutes" (of "in 1 minute"). Een schermlezer hoort
   "Meeting starts soon" als naam van de kaart.
2. **Gegeven** de agent bereidde de afspraak voor, **wanneer** de kaart verschijnt, **dan** is er een uitklapper
   "Preparation", die dicht is. Opent de gebruiker hem, dan staat de voorbereiding er als opgemaakte tekst (FR-114). Zonder
   voorbereiding is de kaart er ook.
3. **Gegeven** de afspraak is begonnen, **wanneer** de pagina ververst, **dan** staat er "has started". Na het einde is de
   kaart weg.
4. **Gegeven** de kaart, **wanneer** de gebruiker "Seen" kiest of ⏎ drukt, **dan** verdwijnt ze.
5. **Gegeven** een afspraak van een hele dag, **wanneer** de dag begint, **dan** komt er geen kaart; ze staat wel onder
   "Today" met "all day".
6. **Gegeven** de agenda is niet te lezen, **wanneer** de pagina ververst, **dan** blijven de eerder gelezen afspraken
   staan en meldt de pagina niets. De instellingen tonen "Not working".

### US-10 Een belofte als taak noteren (P2)

De agent vond in de mail dat de gebruiker iets beloofde, of dat iemand hem iets beloofde.

**Waarom P2.** Het vult de takenlijst, maar de gebruiker kan ook zelf een taak toevoegen.

**Los te toetsen.** `hooks.test.ts`: pas na toevoegen staat er een taak.

1. **Gegeven** een gevonden belofte, **wanneer** de kaart verschijnt, **dan** staat er de tekst van de belofte, met daaronder
   "You promised this to <naam>" of "<naam> promised this to you", " · by <datum>" als die er is, en "from mail". Is de
   persoon niet bekend, dan staat er "You promised this" of "This was promised to you". Komt de belofte uit een notitie
   **[VLAG UIT: `bonzaiworkTeamKnowledge`]**, dan staat er "from your notes". Een schermlezer hoort "Promise found" als
   naam van de kaart.
2. **Gegeven** de kaart, **wanneer** de gebruiker "Add" kiest of ⏎ drukt, **dan** staat de belofte als eigen taak in de
   lijst en verschijnt "Added".
3. **Gegeven** een belofte van een ander, **wanneer** hij "Add" kiest, **dan** begint de taak met de naam van die ander en
   is de datum een wachtdatum. Zonder naam begint de taak met "Wacht op: " (BG-13).
4. **Gegeven** de kaart, **wanneer** hij "Ignore" kiest of esc drukt, **dan** verdwijnt ze en komt er geen taak.
5. **Gegeven** het project van de belofte bestaat niet meer, **wanneer** hij "Add" kiest, **dan** staat er "This project
   has no task list of its own in My agent." en blijft de kaart staan.
6. **Gegeven** teamkennis uit en een oude belofte uit notities, **wanneer** de pagina opent, **dan** staat die kaart er
   niet. Ze blijft bewaard.

### US-11 De dag afsluiten (P2)

Aan het einde van de dag wil de gebruiker stoppen zonder te blijven denken aan wat open staat.

**Waarom P2.** Het maakt de volgende ochtend makkelijker, maar niets anders hangt eraan.

**Los te toetsen.** `hooks.test.ts`. In de demo met `?agent=avond` **[DEMO]**.

1. **Gegeven** standaard werktijden en er is iets gedaan of open, **wanneer** het 17:00 is, **dan** staat "Close the day" op
   de pagina, met bijvoorbeeld "2 tasks checked off · 1 moves to tomorrow" (alle vormen: FR-097).
2. **Gegeven** de kaart, **wanneer** hij een taak kiest bij "Tomorrow you start with" en "Close the day" kiest, **dan**
   verschijnt "Day closed", stopt de focus en verdwijnt de kaart voor vandaag.
3. **Gegeven** zo'n keuze, **wanneer** hij morgen de app opent, **dan** staat die taak bij "Start here" met "Chosen by you
   yesterday".
4. **Gegeven** er is niets afgevinkt, niets open en geen kandidaat, **wanneer** het 17:00 is, **dan** staat de kaart er
   niet.
5. **Gegeven** hij sluit niet af, **wanneer** het middernacht wordt, **dan** verdwijnt de kaart en verandert er niets.
6. **Gegeven** een vraag van de AI wacht, **wanneer** het 17:00 is, **dan** staat die vraag boven de afsluitkaart en heeft
   zij de gevulde knop.

### US-12 Overzicht van vandaag (P2)

De gebruiker ziet naast zijn werk wat er vandaag komt en wat er al verstuurd is.

**Waarom P2.** Het is overzicht; de handelingen staan elders.

**Los te toetsen.** In de demo, in een breed en in een smal venster. Er is geen test van deze kolom.

1. **Gegeven** de agent aan en een venster van minstens 1280 pixels, **wanneer** de pagina opent, **dan** staat "Today" in
   een eigen kolom rechts. In een smaller venster staat het onderaan.
2. **Gegeven** afspraken en taken met een datum, **wanneer** de kolom verschijnt, **dan** staan er de afspraken die nog
   komen, "Your tasks" met "<n> late" en "<n> due today", en de volgende routine.
3. **Gegeven** een voorgesteld dagplan, **wanneer** de gebruiker "Approve" kiest, **dan** verschijnt "Approved" en blijft
   het plan staan zonder knoppen. Met "Discard" verdwijnt het, met de melding "Discarded". Staat "Today" onderaan in één
   kolom, dan opent hij eerst de regel van het plan (FR-106).
4. **Gegeven** mail is verstuurd, **wanneer** hij "Sent today · <n>" opent, **dan** ziet hij per bericht tijd, onderwerp en
   "Mail to <naam>".
5. **Gegeven** taken die als gewone zinnen in My agent staan, **wanneer** hij "Clean up" kiest, **dan** start een sessie die
   eerst voorstelt en pas na ja schrijft (`T9`).
6. **Gegeven** de agent uit, **wanneer** de pagina opent, **dan** toont "Today" hooguit de volgende routine.
7. **Gegeven** een plan dat een taak van het team noemt en teamkennis uit, **wanneer** de pagina opent, **dan** staat het
   hele plan er niet. Zo keurt niemand een half zichtbaar plan goed.

### US-13 Zien wat er loopt en wat er klaar kwam (P2)

**Waarom P2.** Een sessie loopt door terwijl de gebruiker iets anders doet; hij wil het resultaat terugvinden.

**Los te toetsen.** `features/home/model.test.ts` voor "While you were away"; in de demo voor "Running".

1. **Gegeven** een lopende sessie, **wanneer** de pagina opent, **dan** staat ze onder "Running" met titel, project en
   tijd.
2. **Gegeven** die regel, **wanneer** hij "Stop" kiest, **dan** breekt de beurt af en verschijnt "Stopped".
3. **Gegeven** een schermlezer, **wanneer** een sessie klaar is, **dan** hoort de gebruiker "<titel> is done",
   "<titel> waiting for you" of "<titel> failed".
4. **Gegeven** sessies die klaar kwamen sinds het laatste bezoek, **wanneer** de pagina opent, **dan** staan ze onder
   "While you were away" met de uitkomst van delen of anders de titel, hooguit 8 regels. De laatste woorden van de AI staan
   er alleen in de demo **[DEMO]**.
5. **Gegeven** die lijst, **wanneer** hij "All caught up" kiest of ⌘⇧U drukt op deze pagina, **dan** is ze leeg.
6. **Gegeven** hij opent de pagina en sluit haar weer, **wanneer** hij terugkomt, **dan** staan dezelfde regels er nog:
   alleen "All caught up" zet het tijdstip.
7. **Gegeven** teamkennis aan **[VLAG UIT: `bonzaiworkTeamKnowledge`]**, **wanneer** een collega iets wijzigde, **dan**
   staat er "<naam>: <titel>", met daaronder "Team knowledge" en het project. De regel opent de teamkennis van dat project.
   Eigen wijzigingen staan er niet.

### US-14 Een routine, een voorstel, opslag of teamkennis afhandelen (P2)

**Waarom P2.** Deze kaarten zetten geen sessie stil.

**Los te toetsen.** In de demo. Opslagmeldingen hebben een test (`storage-seen.test.tsx`).

1. **Gegeven** een routine die gemist werd omdat de app dicht was, **wanneer** de kaart verschijnt, **dan** staat er "The
   app was closed at <tijd>" met "Run now". ⏎ voert uit.
2. **Gegeven** een routine die aandacht vraagt, **wanneer** de gebruiker een ander model kiest, **dan** gebruikt de
   routine dat voortaan, verschijnt "Routine saved" en gaat de kaart weg. ⏎ doet op deze kaart niets.
3. **Gegeven** een voorstel voor een voorkeur, **wanneer** hij "Add" of "Update" kiest, **dan** past de app het toe en
   verschijnt "Added" of "Updated". "Deny" haalt het weg zonder melding. Wie een wijziging van `USER.md` of `SOUL.md` eerst
   helemaal wil lezen, kiest "My agent".
4. **Gegeven** opslag is hersteld, **wanneer** hij "Seen" kiest, **dan** blijft de melding weg tot hetzelfde later opnieuw
   gebeurt.
5. **Gegeven** wijzigingen worden niet bewaard, **wanneer** de kaart "Changes are not saved" verschijnt, **dan** is er geen
   knop om haar te sluiten: het probleem bestaat nog.
6. **Gegeven** teamkennis aan **[VLAG UIT: `bonzaiworkTeamKnowledge`]** en een open deelvoorstel, **wanneer** de kaart
   verschijnt, **dan** brengt "Review and decide" hem naar de kaart in de sessie. Beslissen kan niet op Voor jou, omdat
   de hele tekst in de sessie staat. Eindigde het voorstel later in een conflict of fout, dan zegt de titel wat er gebeurde
   en is er alleen "Open session".
7. **Gegeven** teamkennis aan **[VLAG UIT: `bonzaiworkTeamKnowledge`]** en teamkennis van een project die niet bijgewerkt kan
   worden, **wanneer** de kaart "Updating stopped" verschijnt, **dan** opent "Open team knowledge" de pagina waar het op te
   lossen is.

### US-15 Werken met de agent uit of zonder de dienst (P1)

De meeste gebruikers beginnen met de agent uit. De pagina moet dan gewoon werken.

**Waarom P1.** Dit is de stand na installatie.

**Los te toetsen.** `hooks.test.ts` voor de server. In de demo met `?agent=uit` **[DEMO]**.

1. **Gegeven** een nieuwe installatie, **wanneer** Voor jou opent, **dan** staan er de composer, de wachtlijst, "Running",
   "While you were away" en de volgende routine, in één kolom, en verder niets van de agent.
2. **Gegeven** de agent aan en daarna uit, **wanneer** de pagina ververst, **dan** zijn alle onderdelen van de agent weg.
   Weer aanzetten brengt ze terug: er is niets gewist.
3. **Gegeven** `BONZAIWORK_TODAY=0`, **wanneer** de gebruiker de instellingen opent, **dan** staat er "Turned off by your
   administrator; only they can turn it on."
4. **Gegeven** een server zonder deze dienst, **wanneer** de pagina opent, **dan** ziet ze eruit als met de agent uit.
5. **Gegeven** de agent aan en de dienst antwoordt niet, zonder oude gegevens, **wanneer** de pagina opent, **dan** staat er
   "Could not load your agent: Start here, your tasks and your day are missing." met "Retry".
6. **Gegeven** de agent aan maar nog geen My agent, **wanneer** de server gevraagd wordt, **dan** geeft hij een lege dag,
   geen fout.
7. **Gegeven** een alleen-lezen apparaat, **wanneer** de gebruiker iets van de agent wijzigt, **dan** staat er "This
   computer is read-only."

## 7. Functionele eisen

### A. De pagina

- **FR-001** De app opent op Voor jou (`#/`). Ook `#/vandaag` en `#/voor-jou` tonen deze pagina. (`V2-3`; de oude adressen:
  code)
- **FR-002** De gebruiker opent de pagina van elke plek met ⌘0, het palet of het logo. (`ui-v2`)
- **FR-003** Zonder My agent of eerste project toont de app de eerste start in plaats van deze pagina. Zie
  [onboarding](../onboarding/spec.md). (code)
- **FR-004** De volgorde van boven naar beneden is: composer; foutregel; focusregel; "Waiting for you" als er een
  toestemming of vraag wacht; "Close the day"; "Start here"; "Waiting for you" in alle andere gevallen; "Running"; "While
  you were away"; "Today". Reden: wat een sessie stilzet gaat voor, ook op plek. (`P7`, code)
- **FR-005** Een sectie zonder inhoud staat er niet, ook niet als kop. Uitzonderingen zijn "Waiting for you", en "Start
  here" met de agent aan. (`ontwerp`)
- **FR-006** Er is één focaal element, in deze volgorde: een wachtende toestemming of vraag; "Close the day"; een taak bij
  "Start here"; de eerste andere kaart. Alleen dat element heeft de gevulde primaire knop. Reden: wie moeite heeft met
  kiezen, krijgt één ding aangewezen. (`P7`)
- **FR-007** Een kaart in de wachtlijst die niet focaal is, krijgt de gevulde knop zolang de toetsenbordfocus in die kaart
  is, zodat te zien is wat ⏎ doet. (code)
- **FR-008** Met de agent aan én een venster van minstens 1280 pixels staat "Today" in een eigen kolom rechts, die in beeld
  blijft en zelf scrollt. In alle andere gevallen is er één kolom. Reden: met de agent aan is er meer te tonen, en de dag
  blijft zo naast het werk staan. (code)
- **FR-009** Mislukt het ophalen van de agent zonder oude gegevens, dan staat er "Could not load your agent: Start here,
  your tasks and your day are missing."; bij de recente sessies "Could not load your recent sessions." Mislukken beide, dan
  staat alleen de eerste zin er. "Retry" haalt op wat mislukte. Reden: anders verdwijnen secties zonder een woord. (code)
- **FR-010** Zijn er nog oude gegevens, dan blijven die staan als een volgende ophaalronde mislukt. (code)

### B. De composer

- **FR-011** De composer staat bovenaan met "What would you like to work on?". Wat hij verder kan, staat in
  [chat](../chat/spec.md). (`ui-v2`)
- **FR-012** De projectpil kiest, in deze volgorde: het project dat de gebruiker op deze pagina koos, het laatst gebruikte,
  het eerste vastgemaakte, het eerste. De volgorde is die van de zijbalk: vastgemaakte projecten op naam, daarna de andere op
  laatste activiteit (nieuwste eerst), bij gelijke stand op naam. Gearchiveerde projecten en My agent doen niet mee.
  (`ontwerp`, code)
- **FR-013** Een project wordt pas "laatst gebruikt" als er een sessie in gestart is, niet door het te kiezen. (code; reden
  niet vastgelegd)
- **FR-014** De projectkeuze is te doorzoeken zonder op hoofdletters of accenten te letten, en toont per project alleen een
  stand als er iets is, in deze voorrang: geen key ("No Bonzai Key"), wacht, mislukt, loopt. (code)
- **FR-015** Alleen projecten die niet gearchiveerd zijn, zijn te kiezen. My agent staat er niet bij. (code)
- **FR-016** Elk project heeft een eigen concept, dat op het apparaat bewaard blijft tot het verstuurd is. (code)
- **FR-017** Lukt het maken van de sessie niet, dan blijft de tekst staan. Mislukt daarna het eerste bericht, dan staat de
  tekst in de composer van de nieuwe sessie. (code)
- **FR-018** Zonder projecten staat er in plaats van de composer "A session belongs to a project. Create a project first."
  met "New project". Op een alleen-lezen apparaat staat die knop uit. (code)

### C. De wachtlijst

- **FR-019** "Waiting for you" verzamelt uit alle niet-gearchiveerde projecten: open toestemmingen en vragen; mislukte
  sessies; routines die aandacht vragen, mislukten of gemist werden omdat de app dicht was; teamkennis die niet bijgewerkt
  kan worden en deelvoorstellen, allebei **[VLAG UIT: `bonzaiworkTeamKnowledge`]**; opslagmeldingen; voorstellen voor
  voorkeuren, `USER.md` en `SOUL.md`; en de kaarten van de agent. (`ontwerp`, code)
- **FR-020** De volgorde is vast: (1) toestemming en vraag samen, (2) opslag, (3) delen, (4) afspraak, mail, belofte, (5)
  mislukte sessie, (6) routine: aandacht nodig, mislukt, gemist, (7) breinkaart, (8) voorstel. Binnen een groep staat de
  nieuwste boven. Redenen: toestemming en vraag zetten allebei een sessie stil; een afspraak heeft een klok. (code)
- **FR-021** De lijst toont 3 kaarten met de agent aan en 5 met de agent uit. De rest staat achter "Show <n> more". Reden:
  met de agent aan staat er meer op de pagina. (`plan` §4)
- **FR-022** De lijst ververst elke 10 seconden en als het venster weer focus krijgt; de kaarten van de agent elke 15
  seconden. Er is één ophaalronde voor de hele wachtlijst in plaats van een klok per soort. (`ontwerp`)
- **FR-023** De paginatitel, de kop van de sectie en de zijbalk tonen hetzelfde aantal, uit dezelfde lijst. Bij nul staat
  er geen getal. (code)
- **FR-024** Een beantwoorde kaart verdwijnt meteen en telt meteen niet meer mee. Ze blijft 20 seconden verborgen, of
  korter als de server haar niet meer noemt. (code)
- **FR-025** Een kaart van een project dat niet in de zijbalk staat, is er niet en telt niet mee. Dat geldt ook voor My
  agent. (code; of dat voor My agent bedoeld is: `OV-01`)
- **FR-026** Tijdens het laden staan er twee grijze kaarten. Mislukt het laden zonder oude lijst, dan staat er "Could not
  load what is waiting for you right now." met "Retry". (code)
- **FR-027** Wacht er niets, dan staat er "Nothing is waiting for you", met " · next routine <wanneer>" als er een actieve
  routine komt. (`ontwerp`)
- **FR-028** Na een antwoord krijgt de kaart die op die plek komt de toetsenbordfocus, anders de laatste kaart. (`ontwerp`)
- **FR-029** De pagina openen en een nieuwe kaart verplaatsen de toetsenbordfocus nooit. Reden: een losse ⏎ of esc mag
  geen beslissing beantwoorden die niemand bekeek. (`ontwerp`, stand)
- **FR-030** Een kaart over een sessie (toestemming, vraag, mislukte sessie) noemt het project, de titel van de sessie en hoe
  lang geleden het was. Een deelkaart noemt het project, het onderwerp van het voorstel en de tijd; een routine- en een
  breinkaart het project en de tijd. De andere kaarten horen bij geen sessie en tonen wat bij hun soort hoort (groep F en I).
  (`P9`, code)

### D. Toetsen op een kaart

- **FR-031** ⏎, esc en 1 tot en met 9 werken alleen op de kaart met toetsenbordfocus, nooit op het hele venster. (`ontwerp`)
- **FR-032** Elke kaart is met Tab te bereiken en toont dan een zichtbare rand. (`ontwerp`)
- **FR-033** De toetsen doen niets samen met ⌘, Ctrl of Alt, in een tekstveld, of als de focus op een knop of link in de
  kaart staat; die knop of link houdt haar eigen ⏎. (code)
- **FR-034** Een ingehouden toets telt niet. Reden: één druk mag geen twee kaarten beantwoorden. (`ontwerp`, stand)
- **FR-035** Gaf de app de kaart focus, dan telt ⏎ de eerste 300 milliseconden niet. (`ontwerp`, stand)
- **FR-036** Gaf de app de kaart focus, dan telt esc niet tot de gebruiker de kaart zelf focus geeft. Reden: weigeren is niet
  terug te draaien (`P8`). Uitzondering: waar esc niets verstuurt, zoals "Do not share", telt esc direct. (`ontwerp`,
  stand; de uitzondering: code, `A51` uit de werklijst van
  [delen op verzoek](../../to-do/delen-op-verzoek-fase7/werklijst.md); het gedrag staat ook in
  [teamkennis](../teamkennis/spec.md) §6)
- **FR-037** Wat de toetsen per kaart doen:

  | Kaart | ⏎ | esc |
  |---|---|---|
  | Toestemming | "Allow" | "Deny" |
  | Vraag | "Confirm", als elk veld beantwoord is | "Stop" of "Do not share" |
  | Mislukte sessie | de eerste knop | – |
  | Routine | "Run now"; bij aandacht nodig niets | – |
  | Breinkaart | openen | – |
  | Opslag | "Seen", als sluiten kan | – |
  | Voorstel | "Add" of "Update" | "Deny" |
  | Delen | – | – |
  | Mail | dicht: openen; open: "Send", als er tekst staat; bij een mail zonder antwoordmogelijkheid ("Read") niets | "Later" |
  | Afspraak | "Seen" | – |
  | Belofte | "Add" | "Ignore" |
  | "Start here" | "Start" | "Not now", zolang er vandaag nog een keer over is en er geen vinkje op "Undo" wacht; anders niets |
  | "Close the day" | "Close the day", met de taak die bij "Tomorrow you start with" staat | – |

  Bij een vraag kiest 1 tot en met 9 een optie van het eerste veld. Esc op "Start here" kost een van de drie keer "Not now"
  (FR-062). (code)

### E. Kaarten uit sessies

- **FR-038** De toestemmings- en de vraagkaart zijn dezelfde als in de sessie, met dezelfde teksten en regels, plus "Open
  session". Zie [chat](../chat/spec.md). (`ui-v3`, stap 5) Uitzondering **[VLAG UIT: `bonzaiworkTeamKnowledge`]**: vraagt
  de AI om de teamkennis van een ander project te lezen, dan heet de kaart hier "Read another project", zonder de
  technische details van het verzoek. In de sessie staat daarvoor een eigen kaart
  ([engine-en-toegang](../engine-en-toegang/spec.md), FR-063). (code)
- **FR-039** Een fout bij een toestemming of vraag staat in de kaart. Een fout bij elke andere kaart staat bovenaan de
  werkplek; de kaart blijft dan staan. Een korte melding bevestigt alleen.
  ([fouten op hun plek](../../kennisbank/knowledge/besluiten/functies/fouten-op-hun-plek.md))
- **FR-040** De meldingen zijn "Allowed", "Denied" en "Confirmed". Een vraag overslaan geeft geen melding. (code)
- **FR-041** De kaart van een mislukte sessie noemt de reden en de oplossing:

  | Oorzaak | Tekst na "Failed: " | Oplossing | Eerste knop |
  |---|---|---|---|
  | Geen key | "this project has no Bonzai Key yet" | "Connect Bonzai Key" | de oplossing |
  | Key geweigerd | "this project’s Bonzai Key was rejected" | "Replace Bonzai Key" | de oplossing |
  | Budget op | "the Bonzai Key’s budget is used up" | "View Bonzai Key" | de oplossing |
  | Model niet beschikbaar | "the model is not available for this Bonzai Key" | "Choose another model" | de oplossing |
  | Te veel verzoeken | "too many requests at once" | geen | "Retry" |
  | AI-dienst niet bereikbaar | "the AI service is not reachable" | geen | "Retry" |
  | Onbekend | "the response failed" | geen | "Retry" |

  (`ontwerp`, code)
- **FR-042** Is er een oplossing, dan is "Retry" de tweede knop. Reden: een oorzaak die blijft, gaat niet over door het
  opnieuw te proberen. (`ontwerp`, stand)
- **FR-043** De drie key-oplossingen openen de projectinstellingen bij Access, "Choose another model" die bij Agent. (code)
- **FR-044** "Retry" draait de sessie terug tot het laatste bericht van de gebruiker, met de bestandswijzigingen van daarna,
  en stuurt die tekst opnieuw op hetzelfde model. Bestaat dat model niet meer, dan op het startmodel. Wat er gebeurt als
  dat versturen mislukt, staat in BG-05. (`ontwerp`, code)
- **FR-045** Een mislukte sessie verdwijnt uit de lijst als de app haar weer ziet lopen, als ze verwijderd is of niet meer
  bestaat, of als er weer een bericht in verstuurd is, zoals met "Retry". Alleen als de app de oorzaak van de fout nog niet
  kent, leest ze het laatste bericht, en vergeet ze de sessie als dat geen fout is. Een onthouden oorzaak blijft dus staan,
  ook als de sessie intussen elders slaagde zonder dat deze app haar zag lopen. Een gearchiveerde sessie staat er niet.
  (code)
- **FR-046** Welke sessies mislukten, onthoudt de app per apparaat, omdat de sessielijst van de engine niets over fouten
  zegt. Ze onthoudt alleen mislukkingen die ze zelf meemaakt: een melding van de engine, of een sessie die ze zag lopen of
  wachten en die op een fout eindigde (BG-23). (code)

### F. Andere kaarten

- **FR-047** Een routinekaart toont naam en reden. Gemist: "The app was closed at <tijd>" met "Run now". Mislukt: de fout van
  de run of "Failed", met "Run now". Aandacht nodig: de reden of "Needs attention", met een andere modelkeuze, of "Connect
  Bonzai Key" zonder key of modellen. Kiest de gebruiker een ander model, dan staat er "Routine saved" en verdwijnt de
  kaart. Elke routinekaart heeft ook de link "Open routine" naar die routine. Zie [routines](../routines/spec.md).
  (`ontwerp`, code)
- **FR-048** "Run now" op een kaart meldt "Started" met "Open session". (`ontwerp`)
- **FR-049** **[VLAG UIT: `bonzaiworkTeamKnowledge`]** Een breinkaart komt hier alleen voor bij de teamkennis van een
  project, als "Updating stopped" met de reden. Ze lost niets op: "Open team knowledge" opent de pagina waar dat kan. De
  andere breinkaart, "The same note was changed on another device" met het aantal notities, bestaat alleen bij My agent met
  eigen opslag en is op deze pagina niet te zien, net als de knop "Open My agent" (BG-01). Reden: teamkennis ontvangt
  alleen, dus daar kan geen conflict ontstaan. (code)
- **FR-050** De opslagkaart meldt wat de server over zijn eigen bestanden zegt:

  | Geval | Titel | Te sluiten |
  |---|---|---|
  | Hersteld uit een goede kopie | "My agent and your team knowledge were restored" | ja |
  | Deelvoorstellen onleesbaar | "Open sharing proposals are gone" | ja |
  | Voorstellen voor voorkeuren onleesbaar | "Open preference proposals are gone" | ja |
  | Bewaren lukt niet | "Changes are not saved", met "Restart the app. If this message stays, ask your administrator for help." | nee |

  Is een bestand verloren zonder kopie, dan toont de eerste start dat, niet deze pagina. Zie
  [my-agent-opslag](../my-agent-opslag/spec.md). (code)
- **FR-051** Een gesloten opslagmelding blijft op dit apparaat weg tot de server haar niet meer noemt. Gebeurt hetzelfde
  daarna weer, dan komt de kaart terug. Een mislukte ophaalronde vergeet niets. (code, met test)
- **FR-052** Een voorstelkaart toont "Add to your preferences", "Update who you are" of "Update how your agent works", met de
  tekst, reden en tijd, en "Add" of "Update" en "Deny". De link "My agent" opent de pagina van My agent. Bij een wijziging
  van `USER.md` of `SOUL.md` staat de bestandsnaam als label op de kaart. De tekst is dan samengevoegd tot één regel, zonder
  kopjes en opsommingstekens, omdat zo'n wijziging een kop en een lijst kan bevatten en hier de titel van de kaart is. De
  hele wijziging staat op de pagina van My agent. Zie [dromen](../dromen/spec.md). (code)
- **FR-053** **[VLAG UIT: `bonzaiworkTeamKnowledge`]** Een deelkaart toont "Share with the team of <project>" met het aantal
  notities en de link "Review and decide" naar de sessie. Beslissen kan alleen daar, omdat daar de hele tekst staat. Een
  deelvoorstel dat na wachten op verbinding of zonder notities eindigde in een conflict of fout, blijft 24 uur zichtbaar. De
  titel is dan de zin die de uitkomst uitlegt. Daaronder staat waar de eigen versie bewaard is, of anders het aantal notities
  als dat er nog is, en er is alleen "Open session". Een echte fout heeft de kleur van een fout; een weigering door de
  regels of de beheerder heeft een slot. Zie [teamkennis](../teamkennis/spec.md). (code)
- **FR-054** Kaarten van de agent, opslag en voorstellen staan alleen op Voor jou, niet op de startpagina van een project:
  ze horen bij geen project. De andere soorten staan ook daar. Zie [projecten](../projecten/spec.md). (code)

### G. Start here

- **FR-055** Met de agent aan toont "Start here" precies één open taak van de gebruiker. (`T4`)
- **FR-056** De keuze volgt een vaste volgorde: (0) de taak die de gebruiker bij een eerdere afsluiting koos; (1) te laat,
  langst te laat eerst; (2) vandaag; (3) wachten op iets waarvan de datum vandaag of voorbij is; (4) de eerste taken van het
  dagplan van vandaag, in die volgorde; (5) binnen 7 dagen, dichtstbij eerst; (6) alle andere taken; (7) wachten op iets
  later. Er komt geen model aan te pas. (`T4`, code)
- **FR-057** Een taak van het team zonder eigenaar doet niet mee. (`T3`)
- **FR-058** De kaart toont op één regel, met " · " ertussen, het project of "My agent", de reden en de datum ("by <datum>"
  of "wait until <datum>"). Bij een taak van het team **[VLAG UIT: `bonzaiworkTeamKnowledge`]** staat er "<project>, task
  from the team". (code)
- **FR-059** De reden is de eigen zin van de agent. Ontbreekt die, dan: "Chosen by you yesterday", "Overdue", "Due today",
  "You are waiting for this and the date has passed", "From your day plan", "This week" of "Open the longest". (code)
- **FR-060** Schreef de agent een eerste stap, dan staat er "First step: <stap>". Reden en stap blijven bij de taak, ook op
  latere dagen, tot ze is afgevinkt of de agent een nieuwe schrijft. (`plan` §0, code)
- **FR-061** "Start" maakt een sessie in het project van de taak, of in My agent, met de eerste 80 tekens van de taak als
  titel. De opdracht vraagt de AI de eerste stap van ongeveer vijf minuten zelf te doen, het resultaat te laten zien,
  daarna in één zin de volgende handeling te noemen, hooguit één vraag te stellen en de taak niet zelf af te vinken.
  (`T4`, code)
- **FR-062** "Not now" werkt hooguit 3 keer per dag. Daarna staat de knop er niet meer en blijft de taak staan; de volgende
  dag begint de telling opnieuw. De knop is er ook niet zolang een vinkje op "Undo" wacht. Reden: "after that the choosing
  stops". (`T4`)
- **FR-063** "Check off" vinkt een eigen taak direct af. Een taak van het team **[VLAG UIT: `bonzaiworkTeamKnowledge`]**, of
  een taak op de focusregel waarvan niet bekend is van wie ze is, wacht 5 seconden met "Undo". Zie [taken](../taken/spec.md).
  (`T2`, code)
- **FR-064** De kop toont "Checked off today · <n>", "<n> parked" en "Add task". Het venster van "Add task" vraagt "What
  needs to happen?", "Project" (standaard "My agent") en "Date"; zonder tekst staat er "Write what needs to happen." (code)

### H. Focus

- **FR-065** Een gestarte taak staat als "You were working on <taak>" met de verstreken tijd, elke 20 seconden ververst.
  (code)
- **FR-066** Vanaf 25 minuten staat er " · time for a break" bij, zonder geluid of melding. Reden: tijd is moeilijk te
  voelen. (`plan` §4)
- **FR-067** Er is één focus tegelijk. Een andere taak starten vervangt haar; dezelfde taak opnieuw starten laat de
  begintijd staan. (code)
- **FR-068** De focus eindigt door "Stop", door de taak af te vinken of door de dag af te sluiten, en nooit vanzelf. (code)
- **FR-069** De regel biedt "Open session" als er een sessie is, "Check off" en "Stop". (code)

### I. Mail, afspraak en belofte

- **FR-070** Dezelfde mail, afspraak of belofte geeft hooguit één kaart, hoe vaak een ronde haar ook vindt. Een nieuwe
  melding ververst de inhoud (zie RG-25 voor het antwoordveld). (`plan` §5)
- **FR-071** Een kaart die de gebruiker afhandelde, blijft 45 dagen weg, ook als de agent haar opnieuw meldt. (code; reden
  voor 45 dagen niet vastgelegd)
- **FR-072** "Later" verbergt een kaart tot de volgende kalenderdag om het begin van de werktijd (standaard 8 uur), met de
  melding "Again tomorrow". Reden: esc gooit nooit een bericht weg. (code)
- **FR-073** De mailkaart toont "Send" alleen samen met de hele tekst in een veld dat te bewerken is, en met "Sends this
  reply by email to <naam> · cannot be undone". Reden: niets gaat ongezien weg. (`T7`, `P9`)
- **FR-074** Versturen gebeurt alleen na een klik op "Send" of ⏎ op de geopende kaart, met precies de tekst uit het veld. In
  het tekstveld is ⏎ een nieuwe regel. (`T7`)
- **FR-075** Geen enkel hulpmiddel van de AI verstuurt een bericht. (`T7`)
- **FR-076** Een lege tekst wordt niet verstuurd: "Write a reply first." Er gaat dan ook geen concept in de plaats. (code)
- **FR-077** Mislukt het versturen, dan blijft de kaart staan en toont de mailkoppeling "Not working". (code)
- **FR-078** De afspraakkaart staat er van 30 minuten vóór de start tot het einde, ook zonder voorbereiding, en nooit voor
  een afspraak van een hele dag. Reden: de kaart zegt in elk geval waar en wanneer. (code)
- **FR-114** De voorbereiding staat in een uitklapper "Preparation", die dicht is, en wordt als opgeschoonde Markdown
  getoond: zonder afbeeldingen, formulieren, knoppen, ingebedde pagina's en eigen opmaakstijlen. Reden: tekst van een model
  is niet te vertrouwen. Een codeblok heeft een kopieerknop. Web- en maillinks openen in de browser of het mailprogramma van
  de gebruiker. Een bestandslink opent hier niet in het documentpaneel; wat er dan wel gebeurt, staat in
  [documentpaneel](../documentpaneel/spec.md) (FR-061). Zonder voorbereiding is er geen uitklapper. (code)
- **FR-079** Een belofte wordt pas een taak na "Add". Een belofte van de gebruiker wordt een taak met een deadline; een
  belofte van een ander krijgt "<naam>: " ervoor, of zonder naam "Wacht op: " (Nederlands, BG-13), en een wachtdatum. De
  taak komt in de eigen lijst van het genoemde project of van My agent, nooit in die van het team. (`T6`, `P41`)
- **FR-080** "Open in Outlook" staat er alleen bij een gewoon webadres. Reden: verzonnen links en adressen die een
  desktop-app nodig hebben, vallen zo weg. (`plan` §3)

### J. Aan, uit en ontbreken

- **FR-081** De agent staat na installatie uit. De gebruiker zet hem aan in Settings, onder "For you and Tasks"; agenda en
  mail hebben daar een eigen schakelaar, ook uit. Zie [agent-rondes](../agent-rondes/spec.md) (FR-001 en groep K). (`T10`)
- **FR-082** Met `BONZAIWORK_TODAY=0` staat de agent uit voor de hele installatie, wat de gebruiker ook koos. Alleen precies
  `0` telt. (`T10`)
- **FR-083** Met de agent uit zijn er geen focusregel, "Start here", "Close the day", kaarten van de agent, afspraken,
  tellers van taken, dagplan, verstuurde mail en opruimregel. (code)
- **FR-084** Met de agent uit weigert de server elke handeling die iets toevoegt, start of verstuurt met "Your agent is off.
  Turn it on in Settings › For you and Tasks." Een kaart weghalen of uitstellen, het dagplan beslissen en de focus stoppen
  blijven wel werken. (code; reden voor het verschil niet vastgelegd)
- **FR-085** Uitzetten wist niets: kaarten, beslissingen en focus komen terug als de agent weer aan gaat, voor zover ze dan
  nog gelden. (code)
- **FR-086** Kent de server de dienst niet, dan haalt de pagina niets op en ziet ze eruit als met de agent uit. (code)
- **FR-087** Met teamkennis uit, de stand van de eerste release, toont de pagina niets van het team: geen deelkaarten, geen
  vraag om te delen, geen toestemming voor een handeling of pad van het team, geen kaart over de teamkennis van een
  project, geen opslagmelding over de deelvoorstellen (`shares.json`), geen taken van het team, geen wijzigingen van
  collega's en geen beloftes uit notities. Een sessie die op zo'n verborgen toestemming of vraag wacht, heeft op deze
  pagina geen kaart. Er wordt niets gewist.
  ([eerste release](../../kennisbank/knowledge/besluiten/platform/eerste-release-persoonlijk.md))
- **FR-088** Noemt een dagplan een taak die door teamkennis uit verborgen is, dan verdwijnt het hele plan en is het niet te
  beslissen. Reden: niemand keurt een plan goed waarvan een deel verborgen is. (code, met test)
- **FR-089** Een alleen-lezen apparaat weigert elke wijziging vanuit de app met "This computer is read-only." (code)

### K. Parkeren

- **FR-090** Met de agent aan openen ⌘⇧G en het palet ("Park a thought") op elke pagina hetzelfde venster; ⌘⇧G doet niets
  als er al een venster of menu open is. Met de agent uit verschijnt alleen de melding uit US-7 scenario 5. (`T5`, code)
- **FR-091** ⏎ parkeert en ⇧⏎ geeft een nieuwe regel. ⏎ tijdens het samenstellen van een teken telt niet. (code)
- **FR-092** De gedachte komt als één regel onderaan `inbox.md` in My agent, met datum en tijd. Regeleinden worden spaties en
  na 2000 tekens valt de rest weg, zonder melding. (`T5`; reden voor 2000 niet vastgelegd)
- **FR-093** Na het parkeren blijft de gebruiker waar hij was, met de melding "Parked". (`T5`)
- **FR-094** De app toont de inbox niet, alleen het aantal. De avondronde deelt de gedachten in, zie
  [agent-rondes](../agent-rondes/spec.md). (`T5`)
- **FR-095** Mislukt het, dan staat de fout bij het veld en blijft de tekst staan, ook na sluiten. (code)

### L. Dag afsluiten

- **FR-096** "Close the day" staat er vanaf een uur vóór het einde van de werkdag (standaard 18 uur, dus vanaf 17 uur) tot de
  gebruiker die dag afsluit of de dag voorbij is, en alleen als er iets is afgevinkt, open staat of te kiezen valt.
  (`plan` §4, code; reden voor het uur niet vastgelegd)
- **FR-097** De kaart telt wat is afgevinkt en wat meegaat naar morgen: hooguit 5 taken die te laat zijn, vandaag moesten of
  waarop gewacht werd. De regel bestaat uit twee delen met " · " ertussen: "Nothing checked off", "1 task checked off" of
  "<n> tasks checked off", en daarna "nothing moves forward", "1 moves to tomorrow" of "<n> move to tomorrow". (code)
- **FR-098** De gebruiker kiest uit hooguit 3 taken waarmee hij morgen begint; de eerste is vooraf gekozen. (code)
- **FR-099** Afsluiten stopt de focus en legt de keuze vast. Het verzet of verwijdert geen taak. (code)
- **FR-100** De gekozen taak gaat vanaf de volgende dag voor, tot ze is afgevinkt, overgeslagen of er opnieuw is afgesloten.
  (code)

### M. Running, While you were away en Today

- **FR-101** "Running" toont lopende sessies zonder deelsessies, met de titel als link naar de sessie, daaronder het
  project, het woord "Running" en de tijd, en de knop "Stop" (melding "Stopped"). (`ontwerp`, code)
- **FR-102** "While you were away" toont hooguit 8 regels, nieuwste eerst: sessies die klaar kwamen en, met teamkennis aan
  **[VLAG UIT: `bonzaiworkTeamKnowledge`]**, wijzigingen van collega's. Eigen wijzigingen tellen niet. Naast de titel
  staat "since <tijd>": de kloktijd als het laatste bezoek vandaag was, anders hoe lang geleden. (`ontwerp`, code)
- **FR-103** Een regel toont de uitkomst van delen, anders de titel van de sessie, met daaronder het project. In de demo
  staan in plaats van de titel de laatste woorden van de AI, met de titel eronder **[DEMO]**; in de echte app is dat veld
  altijd leeg. Reden: de sessielijst van de engine draagt geen tekst, en elke geschiedenis lezen kost een verzoek per sessie
  ([sessies](../sessies/spec.md)). Een sessie van een routine krijgt "routine", maar alleen als ze de laatste run van die
  routine is, of dat was sinds de app startte. Oudere runs staan er als gewone sessie. Een regel van een sessie opent die
  sessie. Een wijziging van een collega **[VLAG UIT: `bonzaiworkTeamKnowledge`]** toont "<naam>: <titel>", met daaronder
  "Team knowledge" en het project, en opent de teamkennis van dat project. Bij elke regel staat rechts hoe lang geleden het
  was. (code)
- **FR-104** Alleen "All caught up" of ⌘⇧U zet het tijdstip van het laatste bezoek op nu; de pagina openen doet dat niet. De
  eerste keer kijkt de pagina 24 uur terug. (`ontwerp`)
- **FR-105** "Today" toont de afspraken van vandaag die nog niet voorbij zijn en geen eigen kaart hebben, per groep ("Your
  tasks", en met teamkennis aan **[VLAG UIT: `bonzaiworkTeamKnowledge`]** ook "Team tasks") hoeveel taken te laat en voor
  vandaag zijn met een link naar Taken, en de eerstvolgende actieve routine. Rechts van de titel staat de datum van
  vandaag: weekdag, dag en maand, afgekort. (`ui-v2`, code)
- **FR-106** Een voorgesteld dagplan staat als "Day plan · <n> blocks" met "Waiting for you", "Approve" en "Discard". Het
  geldt alleen op zijn eigen dag; een nieuw voorstel vervangt het oude, ook een goedgekeurd. Een plan heeft hooguit 3
  eerste taken en 12 blokken. Het plan staat in een uitklapper: open als "Today" een eigen kolom heeft, dicht als er één
  kolom is. Reden: zo duwt het plan in een smal venster de rest niet weg. "Approve" meldt "Approved", "Discard" meldt
  "Discarded". (code)
- **FR-107** Een plan stuurt de keuze van "Start here" ook voordat het is goedgekeurd. Goedkeuren verandert alleen wat de
  pagina toont. (code; of dat bedoeld is: `OV-02`)
- **FR-108** "Sent today · <n>" toont wat vandaag verstuurd is: tijd, onderwerp en ontvanger, niet de tekst. Dit deel is
  altijd dicht tot de gebruiker het opent. (code)
- **FR-109** Staan er in My agent taken als gewone zinnen, dan staat er "<n> tasks in <naam> aren’t on your task list yet"
  met "Clean up". De AI toont dan eerst per bestand de oude zin en de nieuwe regel, en schrijft pas na ja. Dat staat
  alleen in de opdracht die de server aan de sessie meegeeft; de hele tekst staat in [plan.md](plan.md) §6.13. (`T9`)

### N. Wat bewaard blijft

- **FR-110** De server bewaart de instellingen, de kaarten en wat de gebruiker ermee deed in `today.json`, in de map van
  `BONZAIWORK_STATE_DIR` of anders `~/.bonzaiwork`. Het bestand is alleen voor de gebruiker zelf leesbaar en wordt in één
  keer vervangen, zodat het nooit half geschreven is. Taken staan er niet in. (code)
- **FR-111** Van een verstuurd antwoord bewaart de server onderwerp, ontvanger en tijd, niet de tekst. (code)
- **FR-112** Op het apparaat blijven: het tijdstip van het laatste bezoek, gesloten opslagmeldingen, het laatst gebruikte
  project, de concepten en de mislukte sessies. (code)
- **FR-113** De server bewaart hooguit 60 kaarten; daarboven valt de oudste weg. Wat is afgevinkt en verstuurd, blijft 14
  dagen staan, elk hooguit 200 regels. (code; reden niet vastgelegd)

## 8. Niet-functionele eisen

| Id | Eis | Hoe het bewaakt wordt |
|---|---|---|
| **NFR-01** | Er gaat geen gegeven van deze pagina naar een cloud van BonzaiWork of OpenWork. Mail en agenda lopen via de koppeling met Microsoft 365 die de gebruiker instelt: standaard een server die lokaal start. (`T8`, harde eis `E6`) | Geen test. De app controleert niet of een zelf ingevuld adres lokaal is; elk adres met `http` of `https` mag |
| **NFR-02** | De keuze van "Start here" en het tonen van de pagina kosten geen model. (`T1`, `T4`) | `units.test.ts` toetst de rangorde als gewone functie; dat er geen model aan te pas komt, blijkt uit de code |
| **NFR-03** | Een trage agenda houdt de pagina niet op: afspraken worden op de achtergrond gelezen, hooguit elke 5 minuten. (code) | Alleen de code; geen test |
| **NFR-04** | Valt de dienst van de agent bij het starten uit, dan starten de andere onderdelen van de server gewoon. (code) | Alleen de code; geen test |
| **NFR-05** | Lezen mag elke app die met de server verbonden is; wijzigen vraagt het token van de host. (code) | De code; `hooks.test.ts` toetst het alleen-lezen apparaat. Vangrail, geen slot tegen een AI met een shell (BG-07) |
| **NFR-06** | De hele pagina is met het toetsenbord te bedienen, en elke knop en teller heeft een naam voor een schermlezer. (`ontwerp`) | Tests van de mail- en de vraagkaart; niet met een schermlezer gecontroleerd **[NIET GEMETEN]** |
| **NFR-07** | Teksten van de app zijn Engels. Wat de agent schrijft, blijft in de taal van de gebruiker. (`V3-2`) | Teksten staan bij elkaar in `copy`; geen test voor deze pagina gevonden. Uitzonderingen in BG-13 |
| **NFR-08** | Demo en server kiezen de taak met dezelfde regels. (code) | Ze gebruiken dezelfde functies; `units.test.ts` bewaakt dat die ook buiten de server werken |
| **NFR-09** | De app wacht hooguit 90 seconden op versturen en 240 seconden op afvinken en delen. (code; afvinken en delen kunnen bij het team drie minuten duren, voor de 90 seconden is geen reden vastgelegd) | Alleen de code; geen test |
| **NFR-10** | De pagina werkt op macOS, Windows en Linux. (harde eis `E1`) | Alleen in tests op Linux gezien; Windows **[NIET GEMETEN]** (`plan` §9) |

## 9. Kernbegrippen en toestanden

**Kernbegrippen**

- **Kaart**: soort, project (of geen), tijd en een vaste sleutel. Bij een deel-, routine- en breinkaart zit de stand in de
  sleutel, zodat een nieuwe stand een nieuwe kaart is.
- **Kaart van de agent**: mail (onderwerp, afzender, reden, concept, link), afspraak (titel, tijd, plaats, organisator,
  voorbereiding) of belofte (tekst, van wie, persoon, datum, project).
- **Focus**: taak, titel, begintijd en de sessie die erbij hoort.
- **Dagplan**: datum, goedgekeurd of niet, eerste taken en blokken met begin, einde en tekst.
- **Instellingen van de agent**: aan of uit, agenda, mail, model voor de rondes (standaard `gpt-6-luna`), `@naam`, de
  opdracht voor Microsoft 365, en de werktijden (standaard 8 tot 18 uur). Zie [agent-rondes](../agent-rondes/spec.md).

**Kaart van de agent**

| Van | Gebeurtenis | Naar |
|---|---|---|
| onbekend | de agent meldt | zichtbaar; een afspraak pas 30 minuten vooraf |
| zichtbaar | de agent meldt opnieuw | zichtbaar, met nieuwe inhoud |
| zichtbaar | "Later" (mail) | verborgen tot morgen, begin werktijd |
| zichtbaar | versturen, "Add", "Handled", "Read", "Ignore" of "Seen" lukt | weg, 45 dagen onthouden |
| zichtbaar | versturen of "Add" mislukt | zichtbaar |
| zichtbaar (afspraak) | het einde is bereikt | weg |
| weg | de agent meldt na 45 dagen | zichtbaar |

**De andere toestanden**

- **Mailkaart**: dicht → open → verstuurd, afgehandeld of later.
- **Taak bij "Start here"**: gekozen → gestart, afgevinkt of overgeslagen (3 keer per dag).
- **Focus**: geen → bezig → vanaf 25 minuten "time for a break" → geen.
- **Dag**: open → af te sluiten (vanaf een uur vóór het einde) → afgesloten → om middernacht weer open.
- **Dagplan**: geen → voorgesteld → goedgekeurd of weggegooid → de volgende dag geen.
- **Opslagmelding**: getoond → gesloten → vergeten als de server haar niet meer noemt → bij herhaling weer getoond.
- **Mislukte sessie**: onthouden → getoond → vergeten als de app haar weer ziet lopen, als ze weg is of als er weer
  een bericht in verstuurd is (FR-045).

**De demo** **[DEMO]** toont dezelfde pagina met voorbeelddata, met de agent en teamkennis aan. `?agent=uit` zet de agent
uit, `?agent=leeg` toont hem zonder inhoud, `?agent=avond` toont het einde van de dag. Versturen registreert alleen en
negeert een aangepaste tekst. Zie [frontend-contract-en-demo](../frontend-contract-en-demo/spec.md).

## 10. Succescriteria

Wat hier "getest" heet, staat in de tests. Voor deze specificatie zijn alleen drie testbestanden van de server gedraaid, op
een kopie: `units`, `scan` en `connectors`, samen 33 tests, alle geslaagd. `hooks.test.ts` (49 tests) en alle tests van de
app zijn gelezen, niet gedraaid. De app zelf is niet geopend.

| Id | Criterium | Hoe gemeten | Stand op de peildatum |
|---|---|---|---|
| **SC-01** | Na het melden van een mail is er niets verstuurd; pas na de klik gaat precies de bewerkte tekst weg. | `hooks.test.ts`, met een nagebouwde server voor Microsoft 365 | Bewaakt in een test; niet gedraaid |
| **SC-02** | "Start here" kiest een taak die te laat is vóór alle andere, en "Not now" geeft hooguit drie keer een andere. | `units.test.ts` (rangorde) en `hooks.test.ts` (overslaan) | Rangorde gedraaid en geslaagd; `hooks.test.ts` niet gedraaid |
| **SC-03** | Met de agent uit bestaan er geen hulpmiddelen en rondes, en `BONZAIWORK_TODAY=0` wint van de instelling. | `hooks.test.ts` | Bewaakt in een test; niet gedraaid |
| **SC-04** | Met teamkennis uit is niets van het team te zien, ook niet met oude gegevens. | `hooks.test.ts`, `knowledge.test.ts` en `queries.knowledge.test.tsx` | Bewaakt in tests; niet gedraaid |
| **SC-05** | Een geparkeerde gedachte staat in `inbox.md` van My agent en nergens anders. | `hooks.test.ts` | Bewaakt in een test; niet gedraaid |
| **SC-06** | Eén toetsdruk beantwoordt nooit twee kaarten, en nooit een kaart die net verscheen. | Lezen van de code | Geen eigen test van de 300 milliseconden en de ingehouden toets |
| **SC-07** | Er is op elk moment één gevulde knop. | Lezen van de code | Geen test |
| **SC-08** | De tellers op de pagina en in de zijbalk zijn gelijk. | Lezen van de code: beide gebruiken dezelfde lijst | Geen test |
| **SC-09** | De agent kiest een paar dagen lang een taak die de gebruiker ook zinvol vindt, en schrijft bruikbare concepten. | Gebruik in de praktijk met een echt model | **[NIET GEMETEN]**: de rondes zijn niet met een echt model gedraaid (`plan` §9) |
| **SC-10** | Mail en agenda werken met een echt Microsoft 365-account. | Handmatig, met een echt account | **[NIET GEMETEN]** (`plan` §9) |
| **SC-11** | De pagina blijft snel bij veel notities. | Tijd van één keer ophalen bij een grote map | **[NIET GEMETEN]**: de server leest elke 15 seconden alle notities opnieuw; er is geen meting gevonden |

Ook zonder eigen test: de volgorde en de kolommen van de pagina, de focus na een antwoord, de 20 seconden verbergen, het
parkeervenster, de kaart van een mislukte sessie, de routinekaart, de afspraak- en beloftekaart en de afsluitkaart.

## 11. Randgevallen

| Id | Geval | Wat er gebeurt |
|---|---|---|
| **RG-01** | Een beantwoorde kaart staat na 20 seconden nog in de lijst van de server | Ze verschijnt weer, zodra de pagina de lijst opnieuw berekent (afgeleid) |
| **RG-02** | Een kaart is op een ander scherm al afgehandeld | "This card is no longer there." |
| **RG-03** | De agent wordt uitgezet terwijl een mailkaart open staat | Versturen geeft "Your agent is off. Turn it on in Settings › For you and Tasks." |
| **RG-04** | De mail staat uit of is niet ingesteld bij "Send" | "This connection is off. Turn it on in Settings › For you and Tasks." of "This connection is not set up yet. Set it up in Settings › For you and Tasks." De kaart blijft |
| **RG-05** | De mailkoppeling had net een fout | Versturen mag toch geprobeerd worden |
| **RG-06** | De agenda is na een start nog niet gelezen | De eerste keer staan er geen afspraken; bij een volgende verversing wel |
| **RG-07** | Een voorbereide afspraak wordt verzet of afgezegd | De opgeslagen kaart houdt de oude tijd en verschijnt op dat moment. Bij verzetten kan een ronde haar opnieuw melden; dan krijgt ze de nieuwe tijd. Gebeurt dat niet, dan verschijnt rond de nieuwe tijd een kaart uit de agenda zonder voorbereiding, tenzij de oude kaart dan nog zichtbaar is of de gebruiker haar al weghaalde. Een afgezegde afspraak kan niet opnieuw gemeld worden, dus die kaart verschijnt nog op de oude tijd (afgeleid) |
| **RG-08** | "Start" mislukt na het zetten van de focus, bijvoorbeeld zonder key | De focusregel staat er zonder "Open session" (afgeleid) |
| **RG-09** | De gebruiker sluit de dag niet af en stopt de focus niet | De focus staat er morgen nog, met alle minuten van de nacht |
| **RG-10** | De tekst van een taak verandert of haar notitie verhuist | Voor de app is het een andere taak: overslaan, eerste stap, keuze voor morgen en focus horen er niet meer bij |
| **RG-11** | De gestarte taak bestaat niet meer | Met teamkennis aan blijft de focusregel met de oude tekst staan; met teamkennis uit verdwijnt ze |
| **RG-12** | "Later" op vrijdag | De kaart komt zaterdag terug: morgen is de volgende kalenderdag |
| **RG-13** | Het is weekend | "Close the day" verschijnt ook dan |
| **RG-14** | ⌘⇧U op een andere pagina | De app gaat naar Voor jou, maar de lijst wordt mogelijk niet geleegd: de opdracht kan te vroeg komen (afgeleid) |
| **RG-15** | Meer dan 8 regels, waarvan een deel uit projecten buiten de zijbalk | De grens geldt vóór het weglaten, dus er staan er minder dan 8 (afgeleid) |
| **RG-16** | Een lopende sessie hoort niet bij de 24 nieuwste | Ze staat niet onder "Running" |
| **RG-17** | Een geparkeerde gedachte begint met `[ ]` | Ze wordt in `inbox.md` een taakregel en telt ook als taak (deels afgeleid) |
| **RG-18** | De volgende routine is een ronde van de agent | Ze staat onder "Today" zonder projectnaam |
| **RG-19** | "Retry" na een oplossing die niet gedaan is | De sessie mislukt opnieuw en de kaart komt terug |
| **RG-20** | De gebruiker drukt op ⌘⇧G voordat de gegevens van de agent binnen zijn | Hij krijgt de tekst dat hij de agent eerst moet aanzetten, ook als die aan staat |
| **RG-21** | De server krijgt een plan met een onmogelijke tijd, zoals 99:99 | Het plan wordt bewaard en getoond (afgeleid) |
| **RG-22** | De agent stelt een dagplan voor zonder blokken, met alleen een top drie | Het plan is niet te zien en niet te beslissen, maar stuurt "Start here" wel (afgeleid) |
| **RG-23** | Het ophalen van de wachtlijst mislukt en er is geen oude lijst | Ook de mail-, afspraak- en beloftekaarten ontbreken, al zijn die wel opgehaald. De foutregel noemt ze niet (afgeleid) |
| **RG-24** | De gebruiker past een antwoord aan en kiest "Later", of opent een andere pagina | De aanpassing is weg; de volgende keer staat het concept van de agent er weer (afgeleid) |
| **RG-25** | De agent meldt dezelfde mail opnieuw met een ander concept terwijl de pagina open staat | De rest van de kaart ververst; het antwoordveld en het begin van het concept op de dichte kaart houden de oude tekst (afgeleid) |
| **RG-26** | Een sessie van een project buiten de zijbalk eindigt | Een schermlezer kan haar toch melden, al stond ze niet onder "Running" (afgeleid) |

## 12. Bekende grenzen

| Id | Grens | Gevolg | Stand |
|---|---|---|---|
| **BG-01** | My agent valt uit de wachtlijst en uit "Running", omdat de pagina alleen projecten uit de zijbalk toont. Geen document noemt dit als bedoeling. | Een sessie van My agent die toestemming vraagt of mislukt, is hier niet te zien. Dat raakt "Start" bij een taak zonder project, mislukte of gemiste rondes van de agent, en een conflict in de eigen opslag van My agent | Open, `OV-01` |
| **BG-02** | Een project, routine, My agent of teamkennis die niet te lezen is, valt stil uit de lijst. | "Nothing is waiting for you" kan onwaar zijn | Open, `OV-09` |
| **BG-03** | `inbox.md` groter dan 512 KB wordt bij parkeren vervangen door een nieuw bestand met alleen de nieuwe gedachte. Hetzelfde geldt voor `taken.md` bij een belofte of nieuwe taak. | **Gegevensverlies.** Aangetoond op een kopie; geen test | Fout; open, `OV-03` |
| **BG-04** | Laatste bezoek, gesloten opslagmeldingen en mislukte sessies staan per apparaat; `today.json` ook. | Wie twee computers gebruikt, ziet twee verschillende pagina's | Gelaten; reden niet vastgelegd |
| **BG-05** | "Retry" stuurt alleen de tekst: bijlagen, commando, agent en skills vallen weg. Het draait ook bestandswijzigingen terug. De app zegt geen van beide vooraf. Mislukt het versturen na het terugdraaien, dan komt er alleen een foutmelding bovenaan; de tekst komt niet in een composer te staan (afgeleid). | Het tweede antwoord kan anders zijn, en werk van na het bericht is weg. Na een mislukte poging moet de gebruiker de tekst zelf opnieuw typen of kopiëren | Open, `OV-10` |
| **BG-06** | "Open session" op de focusregel wijst voor een eigen taak van een project naar My agent, terwijl de sessie in het project staat (afgeleid). | De link opent niet de goede sessie | Fout; open werk in [plan.md](plan.md) §16 |
| **BG-07** | Het token van de host staat in een leesbaar bestand op de computer (`G63`). | Een AI met een shell kan de verstuurroute zelf aanroepen. "Alleen de gebruiker verstuurt" geldt voor de hulpmiddelen van de AI, niet als hard slot | Vangrail, geen slot |
| **BG-08** | Een kapot `today.json` telt als leeg, zonder melding. | De agent staat stil uit, en de volgende handeling overschrijft het bestand | Open, `OV-07` |
| **BG-09** | Mislukt het bewaren van `today.json`, dan komt dat alleen in het logbestand. | Na een herstart kan een afgehandelde kaart terug zijn | Geen besluit gevonden |
| **BG-10** | Er is geen systeemmelding als er iets wacht. | De gebruiker ziet het alleen in de app | Open, `OV-14` |
| **BG-11** | Werktijden bepalen "Close the day" en "Later", maar geen scherm stelt ze in. | Wie andere uren werkt, krijgt de kaart op het verkeerde moment | Open, `OV-04` |
| **BG-12** | De composer kent een knop "Park" en ⌥⏎, maar geen enkel scherm gebruikt ze. | Parkeren kan alleen via ⌘⇧G en het palet | Open, `OV-05` |
| **BG-13** | Een sessie zonder titel heet op een kaart "Nieuwe chat". Twee fouten hebben geen Engelse zin: een onverwachte fout ("Dat lukte niet. Probeer het opnieuw.") en een notitie buiten de eigen lijst. Is bij "Clean up" de plaats van de taken (My agent) niet meer bekend bij de server, dan staat er "This project has no team knowledge.", wat niet past. Een aangenomen belofte van een ander zonder naam krijgt "Wacht op: " voor de taak, en dat staat dan in de takenlijst van de gebruiker. | Nederlands of een verkeerde zin in een Engelse app | Fout tegen `V3-2` |
| **BG-14** | Er is geen slot tegen twee gelijktijdige verzoeken om dezelfde mail te versturen (afgeleid). De app zet alleen de knop uit. | Dezelfde mail kan in theorie twee keer weg | Open, `OV-12` |
| **BG-15** | Op een alleen-lezen apparaat kan de AI via zijn hulpmiddelen nog wel een taak toevoegen. Aangetoond op een kopie. | "Alleen-lezen" geldt niet voor de AI | Open, `OV-11` |
| **BG-16** | Boven 60 kaarten valt de oudste weg, ook als niemand erover besliste. | Een mail kan ongezien verdwijnen | Open, `OV-08` |
| **BG-17** | De link voor een key op een kaart (mislukte sessie, routine) gaat altijd naar de projectinstellingen, ook als de build één key per gebruiker heeft. De link onder de composer gaat dan wel naar de instellingen van de app. | De gebruiker komt op de verkeerde plek | Geen besluit gevonden |
| **BG-18** | "Working" bij een koppeling betekent ook: nog nooit geprobeerd. | De stand geeft te veel zekerheid | Geen besluit gevonden |
| **BG-19** | Met de agent uit zegt de pagina nergens dat hij bestaat of waar hij aan gaat. | Wie de instellingen niet opent, vindt hem niet | Open, `OV-13` |
| **BG-20** | De beloftekaart zegt niet in welk project de taak komt. | De gebruiker moet dat op Taken nakijken | Geen besluit gevonden |
| **BG-21** | "Open the longest" betekent in werkelijkheid: gevonden in de volgorde van de notities. De server kent geen aanmaakdatum. | De reden bij de taak kan onwaar zijn | Geen besluit gevonden |
| **BG-22** | "Sent today" en "Checked off today" kennen alleen wat via BonzaiWork ging. | Een vinkje in een andere editor telt niet mee | Gelaten; zie [taken](../taken/spec.md) |
| **BG-23** | De app onthoudt alleen mislukkingen die ze zelf meemaakt (FR-046). | Een sessie die mislukt terwijl de app dicht is, krijgt geen kaart en lijkt gewoon klaar (afgeleid) | Geen besluit gevonden |

## 13. Waar de bronnen elkaar tegenspreken, en wat deze specificatie aanhoudt

| Id | Bron | Wat de code doet, en wat hier geldt |
|---|---|---|
| K1 | `plan` §4 zet parkeren in de composer van deze pagina | Niet aangesloten (BG-12, `OV-05`) |
| K2 | `plan` §4 en `ui-ux-overhaul.md` tonen "Komt eraan" en een projectlijst | Die staan op Taken en Projecten (`V2-3`) |
| K3 | `plan` §4 zet het dagplan bij "Start here" | Het staat onder "Today" (FR-106) |
| K4 | `ui-ux-overhaul-stand.md` zegt dat de composer van de pagina verdween | Hij staat er weer (`ui-v2.md`; FR-011) |
| K5 | `plan` §5 zegt dat wat je afhandelde niet terugkomt | Na 45 dagen kan het wel (FR-071, `OV-08`) |
| K6 | `plan` §5 zegt dat een gemiste ronde als kaart op deze pagina komt | My agent valt uit de lijst (BG-01) |
| K7 | Een opmerking in `today-action.ts` zegt dat een fout een korte melding is | De fout staat bovenaan de werkplek; alleen bij toestemming en vraag in de kaart zelf (FR-039) |
| K8 | Opmerkingen in de code (`home-composer.tsx`, `project-home.tsx`) noemen ⌘L om naar de composer te gaan | Die sneltoets bestaat niet |
| K9 | Vervallen: het plan van [teamkennis](../teamkennis/plan.md) (§7.2 en V5) noemt nu dezelfde routes die met de agent uit blijven werken als FR-084 | – |
| K10 | Teksten van de server en de README van het pakket verwijzen naar "Instellingen → Agent op Vandaag" | De app heet het "Settings › For you and Tasks" en toont haar eigen zin |
| K11 | De kennisbank en de plannen gebruiken Nederlandse schermteksten | De app is Engels (`V3-2`) |
| K12 | `frontend-contract.md` beschrijft alleen het ophalen van de dag en de taken | De app gebruikt ook overslaan, parkeren, focus, versturen, dagplan, afsluiten en opruimen |
| K13 | `plan` §2.4 zegt dat opruimen de gedeelde laag niet raakt | De app biedt het daar niet aan, maar de server controleert het niet |
| K14 | `ui-ux-overhaul.md` noemt een andere volgorde van kaarten en altijd 5 kaarten | FR-020 en FR-021. Ook een opmerking in de code noemt nog een oudere volgorde |
| K15 | [`sessies-van-mijn-agent`](../../kennisbank/knowledge/besluiten/functies/sessies-van-mijn-agent.md) (voorlopig) houdt sessies van My agent uit de recente sessies en zegt niets over deze pagina | De code laat ze ook hier weg (`OV-01`) |
| K16 | De demo negeert een aangepaste mailtekst, brengt "Later" pas na 20 uur terug en toont een opruimregel voor een gedeeld project | De server verstuurt de aangepaste tekst, wacht tot morgen en noemt alleen My agent |
| K17 | `AGENTS.md` wil zichtbaar gedrag achter een schakelaar uit het register | De agent heeft een eigen schakelaar daarbuiten (FR-081, FR-082). Reden niet vastgelegd |

## 14. Open vragen

- **OV-01** **[OPEN]** Horen toestemmingen, vragen en fouten uit My agent op Voor jou (BG-01)? Zo nee, waar ziet de
  gebruiker ze dan?
- **OV-02** **[OPEN]** Mag een dagplan dat nog niet is goedgekeurd de keuze van "Start here" al sturen (FR-107)?
- **OV-03** **[OPEN]** Moet een te grote `inbox.md` of `taken.md` geweigerd worden in plaats van vervangen (BG-03)?
- **OV-04** **[OPEN]** Komt er een scherm voor werktijden, of vervallen ze als instelling (BG-11)?
- **OV-05** **[OPEN]** Parkeren vanuit de composer aansluiten of weghalen (BG-12)?
- **OV-06** **[OPEN]** Moet een focus 's nachts vervallen, en moet "Close the day" in het weekend wegblijven (RG-09, RG-13)?
- **OV-07** **[OPEN]** Moet een kapot `today.json` gemeld en bewaard worden (BG-08)?
- **OV-08** **[OPEN]** Mag een afgehandelde kaart na 45 dagen terugkomen, en mag de oudste van 60 kaarten stil verdwijnen
  (BG-16)?
- **OV-09** **[OPEN]** Moet de pagina zeggen dat een project niet te lezen was (BG-02)?
- **OV-10** **[OPEN]** Moet "Retry" vooraf zeggen dat bijlagen wegvallen en bestanden teruggaan (BG-05)?
- **OV-11** **[OPEN]** Moet een alleen-lezen apparaat ook de hulpmiddelen van de AI laten weigeren (BG-15)?
- **OV-12** **[OPEN]** Moet de server dubbel versturen zelf tegenhouden (BG-14)?
- **OV-13** **[OPEN]** Moet de pagina met de agent uit laten zien dat hij bestaat (BG-19)?
- **OV-14** **[OPEN]** Moet er een systeemmelding komen als er iets wacht (BG-10)?

## Bijlage A. Herkomst: besluiten per eis

Besluitbestanden staan in `docs/bonzaiwork/kennisbank/knowledge/besluiten/`, tenzij er een ander document staat. Ze hebben
daar de stand "concept" (niet door een mens nagekeken), maar het besluit zelf is genomen, tenzij anders vermeld.

| Besluit | Id | Eisen |
|---|---|---|
| [`functies/agent-kiest-taak`](../../kennisbank/knowledge/besluiten/functies/agent-kiest-taak.md) | T4 | D-3, US-5, FR-055, FR-056, FR-061, FR-062, NFR-02 |
| idem | T5 | D-5, US-7, FR-090, FR-092 tot en met FR-094 |
| idem | T6 | US-10, FR-079; §4 |
| [`functies/alleen-gebruiker-verstuurt`](../../kennisbank/knowledge/besluiten/functies/alleen-gebruiker-verstuurt.md) | T7 | D-4, US-6, FR-073 tot en met FR-075; BG-07 |
| idem | T8 | NFR-01; §4 |
| idem | T10 | US-15, FR-081, FR-082 |
| [`functies/taken-als-checkbox`](../../kennisbank/knowledge/besluiten/functies/taken-als-checkbox.md) | T1 tot en met T3, T9 | FR-057, FR-063, FR-109, NFR-02 |
| `persoonlijke-agent-plan.md` §1 | T11 | het model van de rondes (§9) |
| [`breinen/ai-deelt-niets-zonder-kaart`](../../kennisbank/knowledge/besluiten/breinen/ai-deelt-niets-zonder-kaart.md) | P41 | FR-079 |
| [`functies/zijbalk-voor-jou`](../../kennisbank/knowledge/besluiten/functies/zijbalk-voor-jou.md) | V2-3 | FR-001; K2 |
| [`functies/app-in-het-engels`](../../kennisbank/knowledge/besluiten/functies/app-in-het-engels.md) | V3-2 | NFR-07; K11 |
| [`functies/fouten-op-hun-plek`](../../kennisbank/knowledge/besluiten/functies/fouten-op-hun-plek.md) | – | FR-039; §4 |
| [`functies/mvp-zonder-slack-en-bridge`](../../kennisbank/knowledge/besluiten/functies/mvp-zonder-slack-en-bridge.md) | – | §4 |
| [`platform/eerste-release-persoonlijk`](../../kennisbank/knowledge/besluiten/platform/eerste-release-persoonlijk.md) | OV-01 van teamkennis | FR-087 |
| [`functies/sessies-van-mijn-agent`](../../kennisbank/knowledge/besluiten/functies/sessies-van-mijn-agent.md) (voorlopig) | – | K15 |
| `ui-v3.md`, stap 5 | – | FR-038 |
| `ui-ux-overhaul.md` §5 en `ui-ux-overhaul-stand.md` | – | FR-022, FR-027 tot en met FR-029, FR-031 tot en met FR-036, FR-041, FR-042, FR-101, FR-104 |
| `DESIGN.md` | P7 | FR-004, FR-006 |
| idem | P8 | FR-036 |
| idem | P9 | FR-030, FR-073 |

**Vervangen, alleen als achtergrond:**
[`functies/vandaag-als-start`](../../kennisbank/knowledge/besluiten/functies/vandaag-als-start.md) (de app opende op
Vandaag, met projecten en alles met een datum), vervangen door `functies/zijbalk-voor-jou`.
