# De agent op Voor jou: rondes, hulpmiddelen en Microsoft 365: specificatie

Wat de agent op de achtergrond doet en waarom: zijn drie rondes per werkdag, wat ze lezen en klaarzetten, de
hulpmiddelen waarmee de AI dat doet, en de koppeling met mail en agenda. Hoe het gebouwd is, staat in [plan.md](plan.md).

| | |
|---|---|
| **Status** | Gebouwd, in `nightly`. Staat uit tot de gebruiker het aanzet. Mail en agenda zijn alleen tegen een nagebouwde server getest, de opdrachten nooit met een echt model. Teamkennis in de rondes staat achter `bonzaiworkTeamKnowledge`, die standaard uit staat. |
| **Peildatum** | 25 december 2026. De code is gelezen op commit `986ab2457`. |
| **Bronnen** | [`persoonlijke-agent-plan.md`](../../persoonlijke-agent-plan.md) (besluiten T1 tot en met T11), [`architectuur/persoonlijke-agent.md`](../../kennisbank/knowledge/architectuur/persoonlijke-agent.md) (concept), [`ui-v2.md`](../../ui-v2.md), [`ui-v3.md`](../../ui-v3.md), [`release-notes.md`](../../release-notes.md), het [contract van fase 6](../../to-do/delen-op-verzoek-fase6/contract.md) en de code |
| **Besluiten** | [`kennisbank/knowledge/besluiten/functies/`](../../kennisbank/knowledge/besluiten/functies/), twee in `breinen/`, en de harde eisen in `eisen/` (bijlage A) |
| **Grenst aan** | [voor-jou](../voor-jou/spec.md) (de pagina, de kaarten en hun knoppen, "Start here", het dagplan, parkeren, de dag afsluiten), [taken](../taken/spec.md) (notatie, index, volgorde, eigen lijst en teamlijst, opruimen), [routines](../routines/spec.md) (de planner, gemiste keren, de pagina Routines), [dromen](../dromen/spec.md) (de nachtelijke routine), [engine-en-toegang](../engine-en-toegang/spec.md) (wat de AI verder mag), [chat](../chat/spec.md) (de vraag om toestemming in een sessie), [connecties](../connecties/spec.md) (andere MCP-servers), [releaseschakelaars](../releaseschakelaars/spec.md) (de vlaggen), [teamkennis](../teamkennis/spec.md) (delen met het team), [modellen](../modellen/spec.md) (het model van de rondes naast de andere modelkeuzes), [instellingen](../instellingen/spec.md) (het scherm Settings en de groep "For you and Tasks") |
| **Beslist door** | de eigenaar van BonzaiWork |

## Hoe je dit leest

- Dit is een specificatie volgens spec-driven development. `spec.md` zegt wat het product doet en waarom, `plan.md` hoe
  het gebouwd is. Een volgende ronde begint hier: eerst de specificatie, dan het plan, dan de code.
- De specificatie beschrijft wat er nu is, niet wat er moet komen. Waar een document en de code verschillen, volgt ze de
  code en noemt ze het verschil in §13. Wat nog beslist moet worden, staat in §14.
- Teksten van de app staan in het Engels tussen aanhalingstekens, zoals de app ze toont ("Run now"). Wat de server en de
  AI zeggen, is Nederlands en staat hier letterlijk. `<naam>` is een ingevulde waarde.
- De hulpmiddelen staan met hun naam in de specificatie, omdat de gebruiker die naam ziet als de app om toestemming
  vraagt en omdat de opdrachten van de rondes ze noemen.
- Nummers: `US` gebruikersverhaal, `FR` functionele eis, `NFR` niet-functionele eis, `SC` succescriterium, `RG`
  randgeval, `BG` bekende grens, `K` tegenspraak, `OV` open vraag.
- Tussen haakjes staat waar een eis vandaan komt: een besluit uit het plan van de agent (`T7`), een ander besluit (`P41`,
  `V3-2`), een document (`plan` is `persoonlijke-agent-plan.md`), of `code` als alleen de code het zegt. `T8` bestaat twee
  keer: `T8` is hier het besluit uit het plan van de agent, `fase 6/T8` dat uit het contract van fase 6.
- "Afgeleid" betekent: de code laat het zien, maar geen test of document zegt het, en het is niet nagebootst.
- Merktekens in deze specificatie:
  - **[VLAG UIT]** gebouwd, achter een schakelaar die standaard uit staat;
  - **[DEMO]** komt alleen in de demo voor;
  - **[OP SLOT]** zichtbaar, maar op slot;
  - **[NIET GEMETEN]** niet getest op dat platform of met het echte systeem;
  - **[OPEN]** de eigenaar moet nog beslissen.

## 1. In het kort

De agent kijkt op werkdagen op de achtergrond mee. In drie rondes leest hij de taken van de gebruiker en, als die dat
aanzet, zijn Outlook-mail en -agenda. Wat hij vindt, zet hij klaar op Voor jou ("For you"): bij de belangrijkste taken
een eerste stap van vijf minuten, een voorstel voor de dag, een kaart per mail die de gebruiker nodig heeft met een
antwoord in concept, een kaart per gevonden belofte, en een voorbereiding voor elke afspraak. 's Avonds deelt hij de
geparkeerde gedachten in.

| Ronde | Standaard op werkdagen | Doel |
|---|---|---|
| "Agent: ochtend" | 08:00 | De gebruiker hoeft niet te kiezen waar hij begint |
| "Agent: tussendoor" | 10:00, 12:00, 14:00 en 16:00 | Alleen wat nieuw is sinds de vorige ronde |
| "Agent: avond" | 17:30 | Opruimen, zodat morgen leeg begint |

Een ronde is een gewone sessie in het project My agent, gestart door een routine die BonzaiWork zelf bijhoudt. De AI
werkt met dertien hulpmiddelen van een eigen, lokale server met de naam `vandaag`. Geen daarvan verstuurt iets: **de
agent leest en stelt voor, de gebruiker verstuurt**, met een handeling op de kaart. Dezelfde hulpmiddelen staan in elke
andere sessie; wie daar mail of agenda laat lezen, krijgt eerst een vraag om toestemming.

Mail en agenda komen van een server voor Microsoft 365 op de eigen computer. BonzaiWork start hem met een opdracht, of
verbindt met een adres waar hij al draait. Alles staat uit tot de gebruiker het aanzet, en mail en agenda hebben elk een
eigen schakelaar.

## 2. Waarom

De startpagina toonde eerst alleen wat op de gebruiker wachtte van agents: vragen, toestemmingen, mislukte sessies. Wat op
hem wachtte van de wereld (taken, mail, afspraken, beloftes) stond er niet. Voor iemand die moeite heeft met kiezen en
beginnen, en snel afgeleid raakt door nieuwe ideeën, helpt een overzicht alleen niet: dat is een tweede inbox. Het doel is
daarom **uitvoeren omzetten in beoordelen**: elk item komt binnen met de eerste stap al gedaan (`plan` §0).

Daaruit volgen vijf principes:

1. **Lezen mag zonder klik voor de eigen rondes, versturen doet alleen de gebruiker** (`T7`). Een fout bericht naar buiten
   is niet terug te draaien. Een ronde die bij elke mail op een klik wacht, doet niets op de achtergrond.
2. **Dat de agent niet verstuurt, is een eigenschap van de bouw en geen afspraak in een opdracht.** Er bestaat geen
   hulpmiddel dat verstuurt. Misleidende tekst in een mail kan zo hooguit een voorstel opleveren
   (`alleen-gebruiker-verstuurt`).
3. **Voorstellen, niet stil toevoegen** (`T6`). Een fout item in de takenlijst kost meer vertrouwen dan een klik.
4. **Lokaal** (`T8`, harde eis E6). Mail en agenda gaan niet via de cloud van OpenWork.
5. **Uit tot je het aanzet** (`T10`). De bron noemt geen uitgebreidere reden.

Een ronde kost tokens. Daarom biedt het systeem een mail die al gelezen is niet opnieuw aan, leest de server de taken en
de agenda voor de pagina zelf zonder model, en krijgt de tussenronde de opdracht niets te melden als er niets nieuws is
(`plan` §5).

Eerder las de agent ook Slack en hield BonzaiWork een urenagenda bij. Beide zijn op 4 december 2026 uit de
code gehaald, omdat de eerste MVP klein moet zijn: alleen de basisfuncties die blijven (`mvp-zonder-slack-en-bridge`).

## 3. Begrippen

| Begrip | In de app | In code en docs | Betekenis |
|---|---|---|---|
| De agent | "Your agent", "For you and Tasks" (de groep in Settings) | "persoonlijke agent", "de agent op Vandaag", `today` | De functie die op de achtergrond kijkt en kaarten klaarzet. Staat aan of uit |
| Ronde | "Rounds" | `AgentRound`, routine met `system: "agent.…"` | Een van de drie routines van de agent |
| Ochtend-, tussen- en avondronde | "Agent: ochtend", "Agent: tussendoor", "Agent: avond" | `agent.ochtend`, `agent.tussendoor`, `agent.avond` | De namen in de app zijn Nederlands |
| Opdracht van een ronde | – | `prompt` | De tekst waarmee de ronde begint. BonzaiWork houdt hem bij |
| Koppeling | "Connections": "Outlook calendar", "Outlook mail" | `connectors`, `calendar`, `mail` | Agenda of mail, elk met een eigen schakelaar en stand |
| Server voor Microsoft 365 | "Instruction or address for Microsoft 365" | `ms365Command`, MS365 MCP-server | Een programma dat namens de gebruiker bij Outlook kan. Geen deel van BonzaiWork |
| Server `vandaag` | – (de naam staat voor elk hulpmiddel: `vandaag_…`) | MCP-server `vandaag` | De lokale server van BonzaiWork met de dertien hulpmiddelen |
| Kaart | een kaart op Voor jou | `DayItem`: `message`, `meeting`, `commitment` | Wat de agent vond, voor één mail, afspraak of belofte |
| Concept | "Your reply" | `draft` | Het antwoord dat de agent voorstelt |
| Belofte | "Promise found" | `commitment`, `belofte` | Iets met een datum dat de gebruiker beloofde, of dat iemand hem beloofde |
| Voorbereiding | "Preparation" | `prep` | Tekst bij een afspraak |
| Eerste stap | "First step: …" | `step` | Een stap van ongeveer vijf minuten bij een taak |
| Dagplan | "Day plan" | `plan` | Hooguit drie taken en blokken met tijden, voor vandaag |
| Geparkeerde gedachte | "Park" | `inbox.md` in My agent | Een los idee dat de avondronde indeelt |
| Werktijd | – (geen scherm, BG-01) | `workStartHour`, `workEndHour` | Standaard 8 tot 18 uur; bepaalt de tijden van nieuwe rondes |

Vier woorden betekenen meer dan één ding:

- **Agent** is My agent (de map en het project van de gebruiker) én de functie van deze specificatie, die daarin draait.
- **Inbox** is de Outlook-inbox én `inbox.md` met geparkeerde gedachten. `inbox_lezen` leest alleen het tweede.
- **Agenda** betekent alleen nog de Outlook-agenda (`mvp-zonder-slack-en-bridge`).
- **Connections** is hier het kopje boven mail en agenda. De connecties van een project staan daar los van; zie
  [connecties](../connecties/spec.md).

## 4. Doelen en wat er bewust niet is

**Doelen**

- **D-1** De gebruiker beoordeelt in plaats van uitvoert: wat hem bereikt, heeft de eerste stap al gedaan (`plan` §0).
- **D-2** Er gaat geen bericht naar buiten zonder een handeling van de gebruiker op die kaart: "Send", of Enter op de
  geopende kaart (`T7`, `code`). Waar hieronder "de klik" staat, geldt Enter ook.
- **D-3** De agent stoort niet: hij meldt alleen wat de gebruiker zelf moet doen of weten, en niets twee keer (`plan` §5).
- **D-4** Mail en agenda blijven buiten de cloud van OpenWork (`T8`, E6).
- **D-5** De gebruiker bepaalt per onderdeel wat aan staat, en een beheerder kan alles uitzetten (`T10`).
- **D-6** Zonder koppeling werkt de agent ook, met alleen de taken (`plan` §6).

**Bewust niet gebouwd**

- **Een hulpmiddel voor de AI dat verstuurt.** Dan hangt het niet-versturen af van een opdracht (`T7`).
- **Slack**: berichten als kaart, antwoorden vanuit de app, Slack-taken en Slack in de rondes. Uit de code gehaald voor
  een kleine MVP. Een vlag is niet gekozen: dan blijft de code bestaan en onderhouden. Het kan terugkomen met een eigen
  plan; de oude code staat in de git-geschiedenis (`mvp-zonder-slack-en-bridge`).
- **De urenagenda**: bijhouden in welk project je werkte, een boekdocument, de statusrij en het paneel. Zelfde
  besluit en zelfde reden. Neem beide bij een herbouw niet over uit oude documenten.
- **Een koppeling via de cloud van OpenWork** (`T8`, E6).
- **Rechtstreekse toegang van de AI tot de server voor Microsoft 365.** De AI krijgt een eigen, kleine set hulpmiddelen,
  zodat de server ervan ook hulpmiddelen mag hebben die versturen (`plan` §3).
- **Een gevonden belofte meteen als taak** (`T6`), en **een taak van de AI in de lijst van het team** (`fase 6/T8`,
  `P41`).
- **Een gemiste ronde alsnog uitvoeren.** Dat volgt uit de regel voor alle routines; zie [routines](../routines/spec.md).

Ook niet gebouwd, zonder vastgelegde reden: een rij om de werktijd in te stellen (BG-01), een schakelaar per ronde in de
instellingen van de agent (pauzeren kan op de pagina Routines), een mail als gelezen markeren in Outlook, en een antwoord
aan iedereen of een nieuwe mail opstellen.

## 5. Wie ermee te maken heeft

| Rol | Wat hij doet |
|---|---|
| Gebruiker | Zet de agent en de koppelingen aan, beoordeelt de kaarten, verstuurt, past tijden en model aan |
| De AI in een ronde | Leest zonder klik mail, agenda en taken, en meldt. Verstuurt nooit |
| De AI in een andere sessie | Heeft dezelfde hulpmiddelen, en vraagt eerst toestemming voor mail en agenda |
| De server | Houdt de rondes bij, controleert wat de AI meldt, bewaart de stand, en verstuurt na de klik |
| De server voor Microsoft 365 | Logt in bij Microsoft en haalt mail en agenda op. De gebruiker kiest en beheert die server zelf, en BonzaiWork controleert hem niet |
| Beheerder of bouwer van een build | Kan de agent met `BONZAIWORK_TODAY=0` voor de hele installatie uitzetten |

## 6. Gebruikersverhalen en acceptatiescenario's

P1 is de kern: zonder P1 is er geen agent die iets klaarzet.

### US-1 De agent aan- en uitzetten (P1)

De gebruiker beslist zelf of er iets op de achtergrond voor hem kijkt.

**Waarom P1.** Alles staat uit tot hij dit doet.
**Los te toetsen.** `packages/bonzaiwork-today/test/hooks.test.ts` ("uit tot je het aanzet") en deel 9 van
`packages/bonzaiwork-brains/e2e/brains.e2e.ts`.

1. **Gegeven** een nieuwe installatie, **dan** staat de agent uit, net als mail en agenda. Er zijn geen rondes en geen
   hulpmiddelen van `vandaag` in de sessies.
2. **Wanneer** de gebruiker in Settings, groep "For you and Tasks", de schakelaar "Your agent works on For you and Tasks"
   aanzet, **dan** bestaan de drie rondes meteen in My agent, komen de hulpmiddelen in elke sessie, en tonen de
   instellingen het model, de `@naam`, "Connections" en "Rounds".
3. **Wanneer** hij de schakelaar uitzet, **dan** verdwijnen de hulpmiddelen en de drie rondes, met hun geschiedenis en
   eigen tijden. De kaarten en de andere instellingen blijven bewaard en komen terug als hij de agent weer aanzet.
4. **Gegeven** My agent bestaat nog niet (vóór de eerste start), **dan** komen er geen rondes. Ze komen vanzelf, binnen 30
   seconden nadat My agent er is.
5. **Gegeven** een fout bij het omzetten, **dan** staat de zin onder de schakelaar van de agent, ook als het om mail of
   agenda ging. De app blijft de oude stand tonen. De server kan de nieuwe dan al bewaard hebben, want hij bewaart eerst
   en past daarna rondes en hulpmiddelen aan; dat is te zien als de app de instellingen opnieuw ophaalt (afgeleid).
6. **Gegeven** de pagina My agent, **wanneer** de gebruiker in de rij "Tasks, mail and daily rounds" op de knop klikt,
   **dan** openen dezelfde instellingen.

### US-2 's Ochtends weten waar je begint (P1)

**Waarom P1.** Dit is waarvoor de agent bestaat: kiezen en beginnen (`T4`).
**Los te toetsen.** `units.test.ts` ("de rondes") voor tijden en bronnen, `hooks.test.ts` voor het dagplan en de eerste
stap. De kwaliteit van de keuzes: alleen met een echt model, niet gedaan.

1. **Gegeven** een werkdag en een open app, **wanneer** de werktijd begint (standaard om 08:00 uur), **dan** begint de
   ochtendronde als sessie "Agent: ochtend" in My agent.
2. **Gegeven** open taken, **wanneer** de ochtendronde loopt, **dan** leest de AI ze in volgorde van urgentie, kiest hij
   de drie die vandaag het meest tellen, en schrijft hij bij elk een concrete eerste stap van ongeveer vijf minuten en
   één zin waarom deze taak nu.
3. **Gegeven** die drie taken, **wanneer** de ronde verdergaat, **dan** stelt hij een dagplan voor: die taken, en
   blokken in de gaten van de agenda binnen de werktijd, voor hooguit de helft van de vrije tijd. Het plan wacht op de
   goedkeuring van de gebruiker.
4. **Gegeven** de agenda aan, **dan** schrijft hij een voorbereiding voor elke afspraak van vandaag met andere
   deelnemers, voor zover hij dat kan zien (BG-21). **Gegeven** mail aan, **dan** loopt hij de ongelezen berichten na.
5. **Gegeven** geen koppeling, **dan** zegt de opdracht dat er geen koppelingen aan zijn en werkt hij alleen met de taken.
6. **Gegeven** een voorstel met een onbekende taak in de top drie, of een blok zonder tekst of met een tijd in een
   verkeerde vorm, **dan** valt dat onderdeel stil weg. Wat er met een blok met een onbekende taak gebeurt, staat in
   FR-064.

### US-3 Een mail beantwoorden met een klik (P1)

De agent legt uit waarom een mail telt en heeft een antwoord klaar. De gebruiker leest, past aan en verstuurt.

**Waarom P1.** Hier raakt de agent de buitenwereld. De belofte dat alleen de gebruiker verstuurt, moet hier kloppen.
**Los te toetsen.** `hooks.test.ts` ("een gemeld bericht wordt één kaart", "zonder bewerkte tekst gaat het concept") tegen
de nagebouwde server.

1. **Wanneer** de AI een mail meldt, **dan** staat er één kaart op Voor jou met de afzender, het onderwerp, één regel
   waarom, en het concept als dat er is. Er is dan niets verstuurd.
2. **Wanneer** de AI dezelfde mail nog eens meldt, **dan** wordt de kaart bijgewerkt en komt er geen tweede.
3. **Gegeven** een dichte kaart, **wanneer** de gebruiker "Review reply" kiest, **dan** ziet hij de hele tekst, kan hij
   die aanpassen, en zegt de kaart "Sends this reply by email to `<naam>` · cannot be undone". Pas dan staat er "Send".
4. **Wanneer** hij "Send" kiest, of op Enter drukt terwijl de geopende kaart zelf de focus heeft, **dan** verstuurt de
   server precies die tekst als antwoord op die mail en verdwijnt de kaart. Die dag staat onder "Sent today" dat er
   geantwoord is, met onderwerp, ontvanger en tijd, niet de tekst. In het tekstveld verstuurt Enter niet.
5. **Gegeven** een fout bij het versturen, **dan** blijft de kaart staan en toont "Outlook mail" de stand "Not working".
   BonzaiWork probeert het niet opnieuw.
6. **Wanneer** de gebruiker "Later" kiest, **dan** is de kaart de volgende dag terug aan het begin van de werktijd.
   Kiest hij "Handled", of heeft hij verstuurd, **dan** komt er voor die mail geen nieuwe kaart, ook niet als een ronde
   haar weer meldt (45 dagen lang, RG-13).
7. **Gegeven** mail die intussen uit staat, **wanneer** hij "Send" kiest, **dan** wordt er niets verstuurd en zegt de app
   "This connection is off. Turn it on in Settings › For you and Tasks."

De kaart en haar knoppen en toetsen staan in [voor-jou](../voor-jou/spec.md).

### US-4 Toestemming geven voor lezen (P1)

**Waarom P1.** Mail en agenda zijn privé. De gebruiker moet weten wanneer een sessie erin kijkt.
**Los te toetsen.** `hooks.test.ts` ("lezen vraagt eerst in een gewone chat") en deel 9 van de e2e met de echte engine.

1. **Gegeven** een gewone sessie, **wanneer** de AI de agenda, de ongelezen mail of één mail wil lezen, **dan** wacht de
   sessie op toestemming van de gebruiker.
2. **Gegeven** een lopende ronde van de agent, **wanneer** de AI een van die drie gebruikt, **dan** geeft de server zelf
   toestemming, voor die ene keer, binnen ongeveer 1,5 seconde.
3. **Gegeven** een ronde die iets anders vraagt waarvoor toestemming nodig is, **dan** wacht die vraag op de gebruiker,
   net als in elke sessie. Alleen het lezen van teamkennis krijgt ook vanzelf antwoord, met `bonzaiworkTeamKnowledge`
   aan (FR-020).
4. **Gegeven** een sessie die zegt dat ze een ronde is, **dan** maakt dat niets uit: de server kijkt welke sessies de
   planner als ronde startte.

### US-5 Outlook koppelen (P2)

**Waarom P2.** Zonder koppeling werken de taken, "Start here" en de rondes ook.
**Los te toetsen.** `packages/bonzaiwork-today/test/connectors.test.ts` (adres) en `hooks.test.ts` (opdracht), beide met
een nagebouwde server. **[NIET GEMETEN]** met een echt account.

1. **Gegeven** de agent aan, **wanneer** de gebruiker "Outlook calendar" of "Outlook mail" aanzet, **dan** verschijnen
   "Instruction or address for Microsoft 365" en "Test connections". De opdracht staat al op
   `npx -y @softeria/ms-365-mcp-server`.
2. **Gegeven** een server die al draait, **wanneer** hij een adres invult, zoals `http://localhost:3000/mcp`, **dan**
   verbindt BonzaiWork daarmee en start het geen programma.
3. **Wanneer** hij "Test connections" kiest, **dan** test BonzaiWork elke koppeling die aan staat, zegt de app "Tested",
   en toont elke rij "Working · `<uitkomst>`", "Not set up" of "Not working". De uitkomst is een Nederlandse zin, zoals
   "2 afspraken in de komende 24 uur" of "3 ongelezen (van de nieuwste 5)". Die uitkomst is maar kort te zien (BG-20).
4. **Gegeven** een server die om inloggen vraagt, **dan** is de stand "Not working", met als uitleg dat BonzaiWork geen
   token meestuurt en dat de server zelf ingelogd moet zijn. Die uitleg staat alleen in de tooltip.
5. **Gegeven** een lege opdracht, **dan** is de stand "Not set up" en weigeren de hulpmiddelen met "De koppeling met mail
   is nog niet ingesteld." (of "de agenda").
6. **Wanneer** hij een andere opdracht of een ander adres bewaart, **dan** sluit BonzaiWork de oude verbinding en vergeet
   het de oude stand.

### US-6 Overdag alleen horen wat nieuw is (P2)

**Waarom P2.** Bouwt voort op US-3, en is de duurste ronde omdat ze vaak loopt.
**Los te toetsen.** `hooks.test.ts` (tweede keer lezen geeft niets) en de e2e (de ronde leest alleen wat nieuw is).

1. **Gegeven** de standaardwerktijd, **dan** loopt de tussenronde om 10:00, 12:00, 14:00 en 16:00.
2. **Gegeven** mail die de AI al eerder kreeg, **dan** krijgt een ronde die niet opnieuw. Is er niets nieuws, dan is het
   antwoord "Geen nieuwe ongelezen mail sinds de vorige ronde." en meldt de ronde niets.
3. **Gegeven** een belofte met een datum in een nieuw bericht, **dan** stelt de AI haar voor (US-8).
4. **Gegeven** een taak "wacht op" waarvan de datum voorbij is, en een mailwisseling die de AI erbij kent, **dan** meldt
   hij die met een kort concept voor een herinnering.

### US-7 Voorbereid een afspraak ingaan (P2)

**Waarom P2.** Heeft de agenda nodig, en die staat standaard uit.
**Los te toetsen.** `hooks.test.ts` ("een afspraak die binnen een halfuur begint").

1. **Gegeven** een voorbereiding, **dan** staat de kaart van de afspraak met "Preparation" op Voor jou vanaf 30 minuten
   voor het begin tot het einde.
2. **Gegeven** een afspraak zonder voorbereiding, **dan** komt de kaart er ook, met tijd en plaats.
3. **Gegeven** een afspraak van een hele dag, **dan** komt er geen kaart.
4. **Gegeven** een afspraak die niet in de geladen agenda staat, **wanneer** de AI er een voorbereiding voor meldt,
   **dan** weigert de server en verwijst hij naar `agenda_lezen`.

### US-8 Een belofte niet vergeten (P2)

**Waarom P2.** Nuttig zodra mail aan staat; zonder mail is er in de eerste release geen bron.
**Los te toetsen.** `hooks.test.ts` ("een gevonden belofte is een voorstel").

1. **Wanneer** de AI een belofte met een datum vindt, **dan** staat er een kaart "Promise found". Er is nog geen taak.
2. **Wanneer** de gebruiker "Add" kiest, **dan** wordt ze een taak in een eigen lijst: in het genoemde project, anders in
   My agent. Beloofde de gebruiker het, dan is de datum een deadline; beloofde een ander het, dan wacht de taak op die
   persoon.
3. **Wanneer** hij "Ignore" kiest, **dan** komt dezelfde belofte niet terug.
4. **Gegeven** `bonzaiworkTeamKnowledge` uit, **wanneer** de AI een belofte uit een notitie voorstelt, **dan** weigert de
   server met "Teamkennis staat uit.". Beloftes uit mail werken wel.
5. **[VLAG UIT]** Met de vlag aan mag een belofte ook uit een notitie komen ("from your notes").

### US-9 's Avonds een lege inbox met gedachten (P2)

**Waarom P2.** Parkeren werkt alleen als iemand het later indeelt (`T5`), maar het dagelijkse werk kan zonder.
**Los te toetsen.** `hooks.test.ts` ("Parkeren zet de gedachte in de inbox van het persoonlijke brein en nergens anders")
voor parkeren, `inbox_lezen` en `inbox_afhandelen`. Voor het indelen door de AI en de vrijdaglijst is geen test gevonden.

1. **Gegeven** geparkeerde gedachten in `inbox.md`, **wanneer** de avondronde loopt (standaard om 17:30 uur), **dan**
   maakt de AI van elke gedachte een taak in een eigen lijst of een notitie in My agent, bij voorkeur in `ideeen.md`.
   Daarna haalt hij haar uit de inbox.
2. **Gegeven** een gedachte die hij niet begrijpt, **dan** laat hij haar staan.
3. **Gegeven** een vrijdag, **dan** zet hij de vijf oudste taken zonder datum in de notitie `nog-relevant.md` in My agent,
   met de vraag of ze nog gelden. Hij vinkt niets af.
4. De avondronde leest geen mail en geen agenda.

### US-10 Rondes bekijken, aanpassen en nu starten (P2)

**Waarom P2.** De standaard werkt zonder dat iemand hier komt.
**Los te toetsen.** `hooks.test.ts` (model, starten), en met de hand op de pagina Routines.

1. **Gegeven** de agent aan, **dan** toont "Rounds" per ronde de naam en "Next `<wanneer>`", "Paused" of "Needs
   attention", met "Run now".
2. **Wanneer** de gebruiker "Run now" kiest, **dan** start de ronde meteen, ook als ze gepauzeerd is, en zegt de app
   "Started".
3. **Wanneer** hij "Model for rounds" wijzigt, **dan** geldt dat model voor alle drie de rondes, ook als hij er op de
   pagina Routines één een ander model gaf. Een leeg veld geeft "Enter a model name."
4. **Wanneer** hij op de pagina Routines de tijd of het model van een ronde wijzigt of haar pauzeert, **dan** blijft dat
   zo.
5. **Wanneer** hij daar een ronde verwijdert, **dan** is ze binnen 30 seconden terug, met de standaardtijd en het model
   uit de instellingen. De agent uitzetten is de manier om te stoppen; één ronde stoppen kan door haar te pauzeren.
6. **Wanneer** hij daar de opdracht of naam wijzigt, **dan** houdt dat stand tot de opdracht van de rondes verandert, een
   instelling wordt bewaard of de app opnieuw start (afgeleid).
7. **Gegeven** een laptop die op de tijd van een ronde uit stond, **dan** wordt die ronde overgeslagen; zie
   [routines](../routines/spec.md).
8. **Wanneer** hij een ronde op de pagina Routines op "Default model" zet, **dan** draait die ronde op het
   standaardmodel van My agent, met de effort-stand daarvan, en houden de andere twee hun model (FR-092).

### US-11 De agent in een gewone sessie gebruiken (P2)

**Waarom P2.** De hulpmiddelen zijn voor de rondes gemaakt, maar een vraag als "zet dit op mijn lijst" hoort overal te
werken.
**Los te toetsen.** `hooks.test.ts` ("de AI deelt niets zonder kaart", "de agent leest taken, agenda en mail") en de e2e.

1. **Gegeven** de agent aan, **wanneer** de gebruiker in een sessie om zijn taken vraagt, **dan** kan de AI ze lezen,
   toevoegen en afvinken, zonder vraag om toestemming.
2. **Gegeven** een sessie in een project, **wanneer** de AI een taak toevoegt zonder een project te noemen, **dan** komt
   ze in de eigen lijst van dat project.
3. **[VLAG UIT]** (`bonzaiworkTeamKnowledge`) **Gegeven** een taak van het team, **wanneer** de AI haar wil afvinken,
   **dan** weigert de server en zegt hij dat de gebruiker dat zelf in de app doet.
4. **Gegeven** de agent uit terwijl een sessie de hulpmiddelen nog heeft, **dan** antwoordt elk hulpmiddel "De agent op
   Vandaag staat uit. De gebruiker zet hem aan bij Instellingen → Agent op Vandaag."

### US-12 De agent kan niet aan (P3)

**Waarom P3.** Uitzondering, maar de gebruiker moet zien waarom iets niet kan.
**Los te toetsen.** `hooks.test.ts` (`BONZAIWORK_TODAY=0`, alleen-lezen); de schermen met de hand.

1. **[OP SLOT]** **Gegeven** `BONZAIWORK_TODAY=0` bij de start, **dan** staat er op de plaats van de schakelaar "Turned
   off by your administrator; only they can turn it on." De eerdere keuze van de gebruiker blijft bewaard en geldt weer
   zonder de variabele. Zijn eigen tijden en modellen per ronde zijn dan wel weg (FR-006).
2. **[OP SLOT]** **Gegeven** een server zonder deze functie, **dan** staat er "Not in this version yet · update Bonzai".
3. **Gegeven** een apparaat dat alleen mag lezen, **wanneer** de gebruiker de schakelaar omzet, **dan** zegt de app "This
   computer is read-only." en verandert er niets. De schakelaar ziet er vooraf gewoon uit. Staat de agent
   al aan, dan werken de hulpmiddelen van de AI daar nog wel (BG-19).

## 7. Functionele eisen

"Het systeem" is BonzaiWork: de app en de server samen.

### A. Aan, uit en bijhouden

- **FR-001** De agent, de agenda en de mail staan standaard uit, elk met een eigen schakelaar (`T10`).
- **FR-002** Staat de agent aan, dan staan zijn dertien hulpmiddelen in elke sessie en bestaan de drie rondes in het
  project My agent. Staat hij uit, dan is beide weg (`T10`, `code`).
- **FR-003** Het systeem brengt hulpmiddelen en rondes in overeenstemming met de instelling bij de start, 5 seconden
  daarna, elke 30 seconden, en na elke wijziging van de instellingen. My agent en projecten kunnen er later bij komen
  (`code`).
- **FR-004** Zonder My agent maakt het systeem geen rondes, omdat ze dan geen map hebben om vanuit te werken. Ze komen
  zodra My agent er is (`code`).
- **FR-005** Uitzetten verwijdert de drie rondes en hun uitvoeringen. Kaarten, instellingen en de rest van de stand
  blijven bewaard (`code`).
- **FR-006** `BONZAIWORK_TODAY=0` zet de agent voor de installatie uit, wat de gebruiker ook koos. Het systeem leest de
  variabele bij de start en laat de bewaarde keuze staan (`T10`). De rondes verdwijnen dan net als bij uitzetten, met hun
  eigen tijden, modellen en uitvoeringen; zonder de variabele komen ze terug met de standaard (`code`).
- **FR-007** Op een apparaat dat alleen mag lezen, weigert het systeem elke wijziging vanuit de app en raakt het de rondes
  niet aan. De hulpmiddelen van de AI vallen daar niet onder (BG-19) (`code`).
- **FR-008** Staat de agent uit, dan weigert het systeem: taken opvragen, toevoegen, afvinken, overslaan en delen, de
  focus zetten, parkeren, de dag afsluiten, opruimen, versturen, een belofte aannemen, een test en een ronde starten.
  Wegklikken, "Later", het dagplan beslissen, de focus beëindigen en de instellingen wijzigen blijven werken (`code`).
- **FR-009** Een fout bij het starten van de agent houdt de rest van BonzaiWork niet tegen (`code`).

### B. De rondes

- **FR-010** Er zijn drie rondes, van maandag tot en met vrijdag, in de tijdzone van de computer (anders
  `Europe/Amsterdam`) (`plan` §5, `code`).
- **FR-011** De ochtendronde begint op het beginuur van de werktijd (`plan` §5).
- **FR-012** De tussenronde loopt elke 2 uur, vanaf 2 uur na het begin en vóór het einde van de werktijd. Het einduur zelf
  telt niet mee. Ze begint uiterlijk om 22:00 (`plan` §5, `code`).
- **FR-013** De avondronde loopt een halfuur voor het einde van de werktijd (`plan` §5).
- **FR-014** Een ronde is een gewone sessie in My agent, met de naam van de ronde als titel. Haar voortgang is dus na te
  lezen en haar verbruik telt bij My agent (`plan` §5).
- **FR-015** Een nieuwe ronde draait op het model uit de instellingen, standaard `gpt-6-luna` (`T11`; reden niet
  vastgelegd). Uit zichzelf volgt ze het standaardmodel van het project niet (`voorkeursmodellen`); de gebruiker kan dat
  wel kiezen (FR-092).
- **FR-016** Tijd, model en pauze van een ronde zijn van de gebruiker en blijven staan als het systeem haar bijwerkt.
  Opdracht, naam, project en welke teamkennis ze mag lezen, houdt het systeem bij (`plan` §5).
- **FR-017** Wijzigt de gebruiker het model in de instellingen, dan krijgen alle drie de rondes dat model (`T11`).
- **FR-018** Een verwijderde ronde komt binnen 30 seconden terug, met de standaardtijd en het model uit de instellingen
  (`code`).
- **FR-092** Op de pagina Routines kan de gebruiker een ronde ook op "Default model" zetten (`code`;
  [modellen](../modellen/spec.md), FR-119):
  - a. De ronde draait dan op het standaardmodel dat My agent op het moment van de run heeft, met de effort-stand die
    daarbij bewaard is. Heeft My agent geen bewaard standaardmodel, of een van een andere aanbieder dan LiteLLM, dan
    kiest de engine het model.
  - b. Een ronde met een gekozen model, ook dat uit "Model for rounds", draait zonder effort-stand.
  - c. De keuze geldt voor die ene ronde en blijft staan als het systeem haar bijwerkt (FR-016). Ze vervalt als de
    gebruiker "Model for rounds" wijzigt (FR-017), de ronde verwijdert (FR-018) of de agent uitzet (FR-005, FR-006).
  - d. "Model for rounds" zelf kent geen "Default model": een leeg veld wordt geweigerd (FR-079).
- **FR-019** "Run now" start een ronde meteen, ook als ze gepauzeerd is. Een onbekende ronde geeft "This round of your
  agent no longer exists." (`code`).
- **FR-020** **[VLAG UIT]** Met `bonzaiworkTeamKnowledge` aan mogen de rondes de teamkennis van elk project lezen zonder
  klik, en zegt de opdracht dat de taken "over alle breinen" gaan. Met de vlag uit krijgen de rondes geen teamkennis mee.

### C. De opdrachten

De opdrachten zijn Nederlands. Hun letterlijke tekst hoort in [plan.md](plan.md); dit is wat ze moeten zeggen. Het zijn
aanwijzingen aan de AI: tenzij een andere groep het zegt, dwingt de server ze niet af (BG-03).

- **FR-021** Elke opdracht zegt dat de AI op de achtergrond werkt, geen vragen stelt, nergens op wacht en afsluit met één
  korte zin over wat hij meldde (`code`).
- **FR-022** Elke opdracht zegt dat de AI nooit zelf iets verstuurt en een antwoord als concept meldt (`T7`).
- **FR-023** Elke opdracht laat alleen melden wat de gebruiker zelf moet doen of weten. Nieuwsbrieven, meldingen van
  systemen, een cc zonder vraag en mailwisselingen die al beantwoord zijn, slaat de AI over. Bij twijfel meldt hij niet
  (`code`).
- **FR-024** Elke opdracht begrenst een ronde op vijf berichten, de belangrijkste eerst, met per bericht één regel waarom
  in gewone woorden (`plan` §5).
- **FR-025** Een concept is kort, in de toon van de gebruiker, in de taal van het bericht en zonder clichés in de aanhef.
  Weet de AI het antwoord niet, dan schrijft hij geen concept (`code`).
- **FR-026** Een belofte met een datum meldt de AI als voorstel, nooit als taak (`T6`). Hij noemt afzender en persoon met
  een naam die de gebruiker kent, nooit met een id (`code`).
- **FR-027** De bronnenlijst van de ochtend- en de tussenopdracht noemt alleen koppelingen die aan staan: mail (hooguit
  15 ongelezen, en een hele mail alleen als de AI die wil melden) en de agenda (vandaag en morgen). Staat er geen aan,
  dan zegt ze "Er zijn geen koppelingen aan: werk alleen met de taken." De avondopdracht heeft geen bronnenlijst. De
  stappen van de tussenopdracht noemen de ongelezen berichten ook als mail uit staat (RG-09) (`code`).
- **FR-028** De ochtendopdracht vraagt, in deze volgorde (`plan` §5):
  - a. de drie taken die vandaag het meest tellen: te laat, vandaag, iemand wacht, een afspraak hangt ervan af;
  - b. per taak een concrete eerste stap van ongeveer vijf minuten, en één zin waarom deze taak nu;
  - c. een dagplan binnen de werktijd, voor hooguit de helft van de vrije tijd;
  - d. met de agenda aan: een voorbereiding van hooguit tien regels per afspraak van vandaag met anderen (doel, wat te
    weten of te beslissen, open punten);
  - e. met mail aan: de ongelezen berichten nalopen en melden wat de gebruiker nodig heeft.
- **FR-029** De tussenopdracht vraagt alleen wat nieuw is: berichten, beloftes daarin, en een herinnering bij een
  verlopen "wacht op"-taak als de AI de mailwisseling kent. Is er niets nieuws, dan meldt hij niets, omdat deze ronde
  goedkoop moet zijn (`plan` §5).
- **FR-030** De avondopdracht vraagt elke geparkeerde gedachte in te delen als taak of notitie en daarna uit de inbox te
  halen, en een onbegrepen gedachte te laten staan. Op vrijdag vraagt ze de lijst `nog-relevant.md` met de vijf oudste
  taken zonder datum, zonder iets af te vinken (`T5`, `plan` §5). De notities schrijft de AI met hulpmiddelen van My
  agent, niet met die van `vandaag`; ze vragen geen toestemming (`code`).

### D. De hulpmiddelen

- **FR-031** De AI heeft deze dertien hulpmiddelen, en geen dat iets verstuurt (`T7`):

  | Hulpmiddel | Invoer (`*` verplicht) | Wat het doet | Toestemming in een gewone sessie |
  |---|---|---|---|
  | `taken_lijst` | `alles` | Open taken in volgorde van urgentie | nee |
  | `taak_toevoegen` | `tekst`*, `project`, `eigenaar`, `datum`, `wacht_op` | Zet een taak in een eigen lijst | nee |
  | `taak_afvinken` | `id`* | Vinkt een eigen taak af | nee |
  | `eerste_stap` | `id`*, `stap`*, `waarom` | Bewaart een eerste stap bij een taak | nee |
  | `dagplan_voorstellen` | `top`*, `blokken` (`van`*, `tot`*, `wat`*, `taak`) | Zet een dagplan klaar | nee |
  | `agenda_lezen` | `dagen` | Geeft de afspraken | **ja** |
  | `mail_ongelezen` | `max`, `opnieuw` | Geeft nieuwe ongelezen mail | **ja** |
  | `mail_lezen` | `id`* | Geeft één mail | **ja** |
  | `bericht_melden` | `id`*, `titel`*, `van`*, `waarom`*, `concept`, `link` | Maakt of ververst een mailkaart | nee |
  | `voorbereiding_melden` | `afspraak_id`*, `voorbereiding`* | Zet een voorbereiding klaar | nee |
  | `belofte_voorstellen` | `tekst`*, `wie`* (`ik`, `ander`), `persoon`, `datum`, `bron`* (`mail`, `notities`), `bron_id`*, `brein`, `link` | Maakt een kaart voor een belofte | nee |
  | `inbox_lezen` | – | Geeft de geparkeerde gedachten | nee |
  | `inbox_afhandelen` | `id`* | Haalt één gedachte uit `inbox.md` | nee |

- **FR-032** Een datum is `JJJJ-MM-DD`. Een andere vorm wordt geweigerd met "Gebruik een datum als 2026-11-20." (`code`).
- **FR-033** Een weigering is een gewoon antwoord aan de AI, met een Nederlandse zin die zegt wat er mis is. Staat de
  agent uit, dan geeft elk hulpmiddel de zin uit US-11, scenario 4 (`code`).
- **FR-034** De hulpmiddelen zijn alleen met een eigen token te bereiken. Dat token is nieuw bij elke start en gaat alleen
  naar de engine op dezelfde computer (`code`).
- **FR-035** `taken_lijst` geeft hooguit 80 taken van de gebruiker en, met `alles`, hooguit 40 van het team zonder
  eigenaar. Per taak staat er de id, tekst, datum, plek en of ze eigen of van het team is. Zonder taken: "Er staan geen
  open taken." **[VLAG UIT]** Taken van het team komen er alleen in met `bonzaiworkTeamKnowledge` aan; met de vlag uit
  geeft `alles` niets extra's (`P41`, `code`).
- **FR-036** `taak_toevoegen` schrijft altijd in een eigen lijst: in het genoemde project, anders in dat van de sessie,
  anders in My agent. Welk project bij de sessie hoort, zegt de engine en niet de AI. Een project wordt herkend aan zijn
  id, anders aan de hele naam, anders aan een deel van de naam. Hoofdletters tellen bij de naam niet, en er moet er
  precies één passen. Een naam die begint met "persoonlijk", "mijn" of "eigen" betekent altijd My agent, ook als er een
  project zo heet. Anders weigert het hulpmiddel met "Dat project ken ik niet. Noem het project zoals het in de app
  heet, of laat project leeg." (`fase 6/T8`, `P41`, `code`; zie ook FR-075 van [taken](../taken/spec.md)).
- **FR-037** **[VLAG UIT]** (`bonzaiworkTeamKnowledge`) `taak_afvinken` weigert bij een taak van het team, omdat er
  anders iets naar het team gaat zonder handeling van de gebruiker (`P41`). Met de vlag uit ziet de AI geen taken van
  het team. De regels voor taken staan in [taken](../taken/spec.md).
- **FR-038** Met `bonzaiworkTeamKnowledge` uit noemen de beschrijvingen van `taken_lijst`, `taak_toevoegen`,
  `taak_afvinken` en `belofte_voorstellen` het team en andere teamkennis niet. De invoer blijft gelijk (`code`).

### E. Toestemming voor lezen

- **FR-039** `agenda_lezen`, `mail_ongelezen` en `mail_lezen` vragen in elke sessie eerst toestemming (`T7`).
- **FR-040** In een lopende ronde van de agent beantwoordt het systeem alleen die drie vragen zelf, telkens voor één keer.
  Het kijkt daarvoor elke 1,5 seconde (`T7`, `code`).
- **FR-041** Wat een ronde is, volgt uit de planner, niet uit wat de AI of een tekst zegt. Andere routines, ook die van de
  gebruiker zelf, krijgen dit antwoord niet vanzelf (`code`).

### F. Mail

- **FR-042** `mail_ongelezen` leest de nieuwste ongelezen mail uit de inbox: standaard 10, hooguit 20, met per mail
  hooguit 1.500 tekens. Waar de server van Microsoft 365 dat kan, zonder de geciteerde geschiedenis. Een mail zonder
  afzender heet voor de AI "onbekend", een mail zonder onderwerp "(geen onderwerp)" (`plan` §3, `code`).
- **FR-043** Een mail die de AI al kreeg, komt niet terug, behalve met `opnieuw`. Zo kost een volle inbox zijn tokens
  één keer. Alleen `mail_ongelezen` zonder `opnieuw` telt een mail als gelezen; met `opnieuw` en met `mail_lezen`
  gebeurt dat niet. Het geldt ook voor mail die in een gewone sessie zo gelezen is. Het systeem onthoudt het 14 dagen,
  voor hooguit 1.000 mails (`plan` §5, `code`).
- **FR-044** `mail_lezen` geeft één mail tot 8.000 tekens. Geeft de server van Microsoft 365 geen mail terug, dan is het
  antwoord "Die mail is niet gevonden. Gebruik de id uit mail_ongelezen."; geeft hij een fout, dan "Dat lukte niet:
  `<eigen woorden van de server>`". `mail_lezen` verandert de stand van mail niet (`code`).
- **FR-045** Lezen verandert niets in Outlook: een gelezen mail blijft daar ongelezen (`code`).
- **FR-046** `bericht_melden` vraagt mail die aan staat en ingesteld is, en een id, een afzender en een reden. Zonder
  weigert het systeem, omdat de gebruiker anders niet ziet van wie of waarom (`code`).
- **FR-047** Per mail is er hooguit één kaart. Opnieuw melden werkt haar bij en houdt haar eerste tijd. Een kaart die de
  gebruiker afhandelde, komt niet terug; de AI krijgt dan "De gebruiker heeft dit bericht al afgehandeld; er komt geen
  nieuwe kaart." (`plan` §5).
- **FR-048** Een kaart bewaart hooguit 200 tekens titel, 120 afzender, 300 waarom en 6.000 concept. Zonder titel staat er
  "(geen onderwerp)" (`code`).
- **FR-049** Een link op een kaart moet een webadres zijn (`http` of `https`); iets anders valt weg. De AI kan een link
  verzinnen, en een adres van een ander programma kan iets openen (`plan` §3).

### G. Versturen

- **FR-050** Alleen de server verstuurt, en alleen op een verzoek van de app na "Send" op de kaart, of Enter op
  de geopende kaart. Dat verzoek vraagt het token van de host (`T7`, `code`).
- **FR-051** Verstuurd wordt de tekst die de gebruiker op de kaart ziet; zonder eigen tekst het concept. Een lege tekst
  geeft "Write a reply first." en een kaart zonder antwoord "There is no reply to send on this card." (`code`).
- **FR-052** Het gaat als antwoord op die ene mail. Het systeem stelt geen nieuwe mail op en kiest geen ontvangers
  (`code`).
- **FR-053** Lukt het, dan bewaart het systeem titel, ontvanger en tijd en gaat de kaart weg. Het logboek noemt alleen dat
  er een antwoord per mail ging, niet aan wie of wat (`code`).
- **FR-054** Lukt het niet, dan blijft de kaart staan, zegt de app "Could not send it. Try again." en wordt de stand van
  mail "Not working". Het systeem probeert het niet zelf opnieuw (`plan` §3).

### H. Agenda en voorbereiding

- **FR-055** `agenda_lezen` geeft de afspraken van een uur geleden tot 1 tot 7 keer 24 uur vooruit, standaard 2, en
  leest de agenda daarvoor altijd opnieuw. Wat het afgelopen uur eindigde, staat er dus nog bij. Een getal erbuiten
  wordt de dichtstbijzijnde grens (`code`).
- **FR-056** Voor de pagina leest het systeem de agenda zelf, op de achtergrond en zonder model, hooguit elke 5 minuten en
  ongeveer 8 dagen vooruit. Een trage agenda houdt de pagina niet op (`plan` §5, `code`).
- **FR-057** Geannuleerde afspraken vallen weg. Zonder titel heet een afspraak "Afspraak" (`code`).
- **FR-058** Een voorbereiding hoort bij een afspraak in de geladen agenda en is hooguit 6.000 tekens. Een nieuwe vervangt
  de vorige. De kaart bewaart een kopie van de afspraak zoals die toen was (`code`; RG-23, RG-24).
- **FR-059** De kaart van een afspraak is er vanaf 30 minuten voor het begin tot het einde, met of zonder voorbereiding,
  en niet voor een afspraak van een hele dag (`plan` §4; reden van 30 minuten niet vastgelegd).

### I. Beloftes, eerste stap, dagplan en inbox

- **FR-060** Een gevonden belofte wordt een kaart, nooit meteen een taak (`T6`). Ze heeft een tekst (hooguit 300 tekens)
  en een bron nodig, en mag een persoon (80 tekens), datum en project hebben. Het project wordt gezocht zoals in FR-036,
  maar een onbekend project wordt hier stil My agent (`code`).
- **FR-061** Aannemen maakt een taak in een eigen lijst. Beloofde een ander het, dan begint ze met "`<persoon>`: " of
  "Wacht op: " en is de datum een wachtdatum (`plan` §4, `code`).
- **FR-062** Met `bonzaiworkTeamKnowledge` uit weigert het systeem een belofte uit notities, en verbergt het kaarten
  daarvan die er nog stonden zonder ze te wissen, omdat de herkomst dan niet te tonen is (`code`).
- **FR-063** Een eerste stap is hooguit 300 tekens en de reden hooguit 200, bij een taak die bestaat. Ze staan op "Start
  here" tot de taak wordt afgevinkt of weer opengezet. De AI schrijft alleen de reden en de stap; welke taak er staat,
  volgt uit een vaste volgorde (`T4`, `plan` §4; zie [voor-jou](../voor-jou/spec.md)).
- **FR-064** Een dagplan volgt deze regels (`code`):
  - a. Het heeft hooguit drie taken en twaalf blokken, met per blok hooguit 120 tekens.
  - b. Een tijd heeft de vorm `9:30` of `09:30`. Alleen de vorm telt: `25:70`, of een einde vóór het begin, wordt niet
    geweigerd.
  - c. Een onbekende taak valt stil uit de top drie. Een blok zonder tekst of met een tijd in een verkeerde vorm valt stil
    weg.
  - d. Een blok met een onbekende taak valt weg met `bonzaiworkTeamKnowledge` uit. Met de vlag aan blijft het blok staan,
    zonder taak.
- **FR-065** Een nieuw voorstel vervangt het hele dagplan en wacht weer op goedkeuring, ook als de gebruiker het vorige
  had goedgekeurd. Een plan geldt één dag (`code`).
- **FR-066** Met de vlag voor teamkennis uit toont het systeem een plan dat naar een verborgen taak wijst niet, en kan het
  niet goedgekeurd, weggedaan of vervangen worden (`code`).
- **FR-067** `inbox_afhandelen` haalt precies één gedachte uit `inbox.md`. Bestaat ze niet meer, dan is het antwoord "Die
  gedachte staat niet (meer) in de inbox." (`code`).

### J. De koppeling met Microsoft 365

- **FR-068** Er is één instelling voor beide koppelingen, van hooguit 500 tekens. Begint ze met `http://` of `https://`
  en heeft ze geen spaties, dan is het een adres; anders een opdracht. Standaard `npx -y @softeria/ms-365-mcp-server`
  (`plan` §3).
- **FR-069** Voor een opdracht geldt (`code`):
  - a. Het systeem start het programma bij het eerste gebruik, zonder venster, en laat het draaien.
  - b. Stopte het programma, dan start het systeem het bij het volgende gebruik opnieuw.
  - c. Aanhalingstekens houden woorden bij elkaar.
  - d. Alleen op Windows leest een shell de opdracht.
- **FR-070** Met een adres verbindt het systeem over MCP Streamable HTTP. Vergat de server de sessie, dan begint het één
  keer opnieuw (`plan` §3).
- **FR-071** Het systeem stuurt geen token mee en logt niet in. De server voor Microsoft 365 regelt zelf de aanmelding
  (`plan` §3).
- **FR-072** Kent de server het beknopte hulpmiddel voor mail niet en weigert hij het, dan gebruikt het systeem de gewone
  lijst met voorvertoningen; dat is genoeg om te kiezen (`code`).
- **FR-073** Het systeem vraagt van de server alleen: afspraken, mail lezen, en een antwoord op een mail (`T7`, `code`).
- **FR-074** Een andere instelling sluit de verbinding en wist de stand van beide koppelingen (`code`).
- **FR-075** Elke koppeling heeft een stand: uit, werkt, niet ingesteld of werkt niet, met een uitleg en het moment
  waarop die stand ontstond. Welke poging de stand verandert, staat in §9. "Not working" is rood; "Not set up" niet,
  omdat dat geen storing is (`code`).
- **FR-076** Een test leest de afspraken van de komende 24 uur en de nieuwste 5 ongelezen mails. Beide lopen tegelijk en
  een mislukte test is een uitkomst per koppeling, geen fout van de test (`code`).
- **FR-077** De uitleg bij een storing zegt wat er is: de server start niet, stopte, antwoordde niet op tijd, vraagt om
  inloggen, is niet bereikbaar, of de eigen woorden van de server (hooguit 600 tekens) (`code`).

### K. Instellingen in de app

- **FR-078** De instellingen staan in Settings, groep "For you and Tasks" (`#/instellingen/agent`), boven die van dromen
  en de link naar de routines. Staat de agent uit, dan is alleen de schakelaar te zien (`ui-v2`, `code`).
- **FR-079** "Model for rounds" is vrije tekst van hooguit 120 tekens en mag niet leeg zijn. Het systeem controleert
  niet of het model bestaat (`code`; `OV-04`).
- **FR-080** "You @name in tasks" is hooguit 60 tekens en mag leeg zijn; een `@` ervoor valt weg. Leeg toont "Recognized
  as `<namen>`" of "From team.md or your name" (`plan` §2.2).
- **FR-081** "Test connections" en "Instruction or address for Microsoft 365" zijn er alleen als mail of agenda aan staat.
  Een lege opdracht toont "Not set up" (`code`).
- **FR-082** Onder "Connections" staat altijd "Your agent only reads. You send it with one click on the card." (`T7`).
- **FR-091** Mislukt "Test connections" of "Run now" zelf, dan staat de zin in een balk bovenaan de werkplek, tot de
  gebruiker haar sluit of er een nieuwere komt. Een toast bevestigt alleen ("Tested", "Started"), omdat een fout die
  vanzelf verdwijnt ook haar oplossing meeneemt (`fouten-op-hun-plek`).
- **FR-083** Voor waarden die de app opslaat, geldt (`code`):
  - a. Een ongeldige waarde wordt genegeerd; de oude blijft.
  - b. Te lange tekst wordt stil afgekapt, niet geweigerd.
  - c. Een leeg model wordt `gpt-6-luna`.
  - d. Een `@naam` die leeg is of geen tekst is, maakt het veld leeg.
  - e. De werktijd begint op 0 tot en met 22 uur en eindigt op 1 tot en met 24 uur, minstens een uur na het begin. Een
    later begin schuift een te vroeg einde mee.
  - f. In het model en in de opdracht of het adres voor Microsoft 365 wordt een regeleinde een spatie. Daar en bij de
    `@naam` valt witruimte aan de randen weg.
- **FR-084** De app kent de functie pas toe als de server haar binnen 5 seconden bevestigt; anders staat ze op slot met de
  reden (`code`).
- **FR-085** De app toont voor een foutcode haar eigen Engelse zin en anders die van de server (`V3-2`).

### L. Wat bewaard blijft

- **FR-086** De stand staat in `today.json` in de map van de app op dit apparaat (`~/.bonzaiwork`, of
  `BONZAIWORK_STATE_DIR`), alleen leesbaar voor de gebruiker. Taken staan er niet in: die staan als tekst in de
  takenlijsten van My agent en de projecten, en in de teamkennis (`T1`, `code`).
- **FR-087** Bewaren kent deze grenzen (`code`; reden van de waarden niet vastgelegd):
  - a. Er blijven hooguit 60 kaarten; de oudste valt weg.
  - b. Afgehandelde sleutels blijven 45 dagen.
  - c. Gedane taken en verstuurde antwoorden blijven 14 dagen, elk hooguit 200 stuks.
  - d. Overgeslagen taken en het dagplan gelden één dag. De kaart van een afspraak gaat een uur na het einde uit de
    opslag.
- **FR-088** De tekst van gelezen mail komt niet in `today.json`. Afzender, titel, waarom, concept en de id wel. De agenda
  blijft in het geheugen, behalve een afspraak met een voorbereiding (`code`).
- **FR-089** Een ontbrekend of onleesbaar bestand geeft een lege stand, met de agent uit, zonder fout (`code`; BG-12).
- **FR-090** Kaarten uit een koppeling die niet meer bestaat, zoals Slack, negeert het systeem
  (`mvp-zonder-slack-en-bridge`).

## 8. Niet-functionele eisen

| ID | Eis | Hoe het bewaakt wordt |
|---|---|---|
| **NFR-01** Niets naar buiten zonder klik | Geen hulpmiddel van de agent verstuurt. Versturen vraagt het token van de host | `hooks.test.ts`: melden verstuurt niets; de lijst in FR-031 |
| **NFR-02** Privacy | Geen verkeer naar de cloud van OpenWork (E6). Mail gaat van Microsoft naar de eigen computer, en van daar naar het gekozen model via LiteLLM | Opbouw van de code; niet apart gemeten |
| **NFR-03** Toestemming | Lezen van mail en agenda vraagt in elke gewone sessie een antwoord | `hooks.test.ts` en de e2e met de echte engine |
| **NFR-04** Toegang tot de hulpmiddelen | Token van 32 willekeurige bytes per start, vergeleken in constante tijd; adres op `127.0.0.1` | Code |
| **NFR-05** Tijd bij Microsoft 365 | Het systeem wacht hooguit 45 seconden op elk antwoord van de server. De eerste aanroep wacht ook op het starten, en mail kan een tweede poging vragen (FR-072), dus samen kan het langer duren | Waarde in de code |
| **NFR-06** Tijd in de app | De app wacht 90 seconden op een test of op versturen, omdat de eerste aanroep de server nog kan starten; 60 seconden op het starten van een ronde. De pagina ververst elke 15 seconden | Waarden in de code |
| **NFR-07** Kosten | Geschat, niet gemeten: een drukke tussenronde leest 20.000 tot 30.000 unieke tokens, zonder cache tot enkele honderdduizenden invoertokens (`plan` §5) | Niet bewaakt; het verbruik staat bij My agent |
| **NFR-08** Geen verlies | Opslaan gaat via een tijdelijk bestand en één tegelijk. Mislukt het, dan staat dat alleen in het logboek | Code |
| **NFR-09** Grootte | Een verzoek van de app boven 64 KiB telt als leeg | Code |
| **NFR-10** Platform | macOS, Windows en Linux | Op Windows niet getest **[NIET GEMETEN]** |
| **NFR-11** Taal | De app is Engels; de opdrachten, de hulpmiddelen en wat de AI schrijft zijn Nederlands (`V3-2`). Een concept volgt de taal van de mail | Afwijkingen in BG-10 |
| **NFR-12** Toegankelijkheid | Een fout onder de schakelaar wordt meteen voorgelezen. In een tekstveld bewaart Enter en annuleert Esc, en gaat de focus terug naar "Edit" | Met de hand; geen test gevonden |

## 9. Kernbegrippen en toestanden

| Begrip | Wat het vasthoudt |
|---|---|
| Instellingen | aan, agenda aan, mail aan, model, `@naam`, opdracht of adres voor Microsoft 365, begin- en einduur |
| Ronde | sleutel, naam, stand, volgende keer, laatste keer, hoe die afliep, model (leeg betekent "Default model") |
| Mailkaart | sleutel (`mail:<id>`), titel, afzender, waarom, concept, link, waarop het antwoord gaat, tijd |
| Afspraakkaart | sleutel (`meeting:<id>`), afspraak (titel, begin, einde, hele dag, plaats, organisator, link), voorbereiding, tijd |
| Beloftekaart | sleutel (bron, id en begin van de tekst), tekst, wie, persoon, datum, project, link, tijd |
| Dagplan | datum, hooguit drie taken, hooguit twaalf blokken, goedgekeurd of niet |
| Koppeling | stand, uitleg, laatste poging |
| Rest van de stand | afgehandelde sleutels, wat tot later verborgen is, gelezen mail, eerste stappen, verstuurde antwoorden |

**De agent**

| Van | Gebeurtenis | Naar |
|---|---|---|
| Uit | De gebruiker zet hem aan | Aan: hulpmiddelen en drie nieuwe rondes |
| Aan | De gebruiker zet hem uit | Uit: hulpmiddelen, rondes en hun geschiedenis weg; kaarten bewaard, niet getoond |
| Aan of uit | Start met `BONZAIWORK_TODAY=0` | Vast uit; de keuze blijft bewaard, de rondes zijn weg met hun tijden, modellen en geschiedenis |
| Vast uit | Start zonder de variabele | De bewaarde keuze; de rondes hebben de standaardtijden |

**Een koppeling**

| Stand | In de app | Wanneer |
|---|---|---|
| uit | niets | De agent of de koppeling staat uit |
| niet ingesteld | "Not set up" | Aan, zonder opdracht of adres |
| werkt | "Working" | Aan en ingesteld, en nog niet geprobeerd (BG-05), of de laatste keer ongelezen mail of de agenda lezen, of testen, lukte |
| werkt niet | "Not working" | De laatste keer ongelezen mail of de agenda lezen, testen of versturen mislukte. Na een mislukte verzending blijft deze stand tot ongelezen mail lezen of een test lukt; een gelukte verzending haalt haar niet weg. `mail_lezen` verandert de stand nooit |

**Een kaart**

| Stand | Betekenis | Volgende |
|---|---|---|
| zichtbaar | Wacht op de gebruiker | later, afgehandeld |
| later | Verborgen tot morgen, begin van de werktijd | zichtbaar |
| afgehandeld | Verstuurd, aangenomen of weggeklikt | – (45 dagen lang geen nieuwe kaart) |
| voorbij | Alleen een afspraak: het einde is geweest | – |

**Het dagplan**: voorgesteld, dan goedgekeurd of weg. Een nieuw voorstel zet het terug op voorgesteld; de volgende dag is
het weg.

## 10. Succescriteria

| ID | Criterium | Hoe gemeten | Stand op 25 december 2026 |
|---|---|---|---|
| **SC-01** | Melden verstuurt niets; alleen de klik verstuurt, met de tekst van de gebruiker | `hooks.test.ts` | Beschreven door tests. Voor deze specificatie niet te draaien: een pakket ontbrak in de omgeving |
| **SC-02** | Een gewone sessie vraagt toestemming voor mail; een ronde leest zonder klik en alleen wat nieuw is | e2e, deel 9, met de echte server en engine | Volgens het plan geslaagd; voor deze specificatie niet gedraaid |
| **SC-03** | Tijden, bronnen in de opdracht en de verbinding met een adres kloppen | `units.test.ts` en `connectors.test.ts` | Op 25 december 2026 gedraaid: 27 van 27 geslaagd |
| **SC-04** | Mail en agenda werken met een echt account | Een proef met Microsoft 365 | **[NIET GEMETEN]** Inloggen, een echte organisatie en echte antwoorden zijn niet geprobeerd |
| **SC-05** | De rondes kiezen goed en schrijven bruikbare concepten | Een proef met `gpt-6-luna` | **[NIET GEMETEN]** De tests bewijzen de leidingen, niet de kwaliteit |
| **SC-06** | De kosten per dag zijn aanvaardbaar | Verbruik van My agent in de eerste week | **[NIET GEMETEN]** Alleen een schatting; er is geen grens afgesproken |
| **SC-07** | Het werkt op Windows | Een proef op Windows | **[NIET GEMETEN]** |
| **SC-08** | De instellingen tonen elke stand goed | Een test van het scherm | Geen test gevonden |

## 11. Randgevallen

| ID | Situatie | Wat er gebeurt | Herkomst |
|---|---|---|---|
| RG-01 | De app was dicht op de tijd van een ronde | Meer dan 10 minuten te laat wordt overgeslagen, niet ingehaald | [routines](../routines/spec.md) |
| RG-02 | Een ronde loopt vast nadat ze mail las | Die mail komt niet vanzelf terug, want ze telt als gelezen | Afgeleid |
| RG-03 | De nieuwste mails zijn al gelezen door de AI en daaronder staat een oudere die dat niet is | De ronde ziet de oudere niet: het systeem haalt de nieuwste op en laat daarna de bekende weg | Afgeleid |
| RG-04 | De gebruiker laat in een gewone sessie zijn mail lezen | De volgende ronde krijgt die mail niet meer | Afgeleid |
| RG-05 | De AI meldt een mail met een id die niet bestaat | De kaart komt er; pas versturen mislukt | `hooks.test.ts` |
| RG-06 | Dezelfde belofte met andere woorden | Er komt een tweede kaart, want de tekst hoort bij de sleutel | Afgeleid |
| RG-07 | Een belofte uit mail terwijl mail uit staat | Wordt aangenomen; hier controleert het systeem dat niet | Afgeleid |
| RG-08 | Mail gaat uit terwijl er mailkaarten staan | De kaarten blijven; versturen wordt geweigerd (US-3, scenario 7) | Afgeleid |
| RG-09 | De tussenronde met mail uit | De opdracht vraagt nog om de ongelezen berichten na te lopen, terwijl de bronregel zegt dat er geen koppeling is of alleen de agenda noemt | `code` |
| RG-10 | Een werktijd van 1 uur, of een begin laat op de avond | De tussenronde loopt toch één keer, 2 uur na het begin en uiterlijk om 22:00, ook als dat na de werktijd is | Afgeleid |
| RG-11 | Een ronde begint vlak nadat de agent is aangezet | De hulpmiddelen van `vandaag` kunnen er nog niet zijn; de ronde wacht er niet op. Leest de ronde geen teamkennis (altijd zo met de vlag uit), dan wacht ze ook niet op de hulpmiddelen van My agent, waarmee de avondronde notities schrijft | Afgeleid |
| RG-12 | "Run now" lukt niet meteen in de engine | De app zegt toch "Started"; de fout staat bij de routine | Afgeleid |
| RG-13 | Een ronde meldt een mail die meer dan 45 dagen geleden is afgehandeld | Er kan weer een kaart komen | `code` |
| RG-14 | Er zijn al 60 kaarten | De oudste valt stil weg | `code` |
| RG-15 | Meer dan 50 afspraken in de opgehaalde dagen | De rest valt weg, zonder melding | `code` |
| RG-16 | Een afspraak met een andere genoemde tijdzone dan UTC en zonder tijdsverschil in de tijd zelf | Wordt gelezen als de tijd van deze computer, dus mogelijk verkeerd | Afgeleid |
| RG-17 | De server antwoordt niet binnen 45 seconden op versturen, of de app wacht langer dan 90 seconden | De app meldt een fout, terwijl het antwoord toch verstuurd kan zijn. Opnieuw klikken kan het dan twee keer sturen | Afgeleid |
| RG-18 | De server voor Microsoft 365 staat alleen lezen toe (`--read-only` in de opdracht) | Lezen werkt; versturen mislukt en de kaart blijft staan | `plan` §3 |
| RG-19 | De server voor Microsoft 365 vraagt per verzoek een token | Werkt niet: BonzaiWork stuurt er geen mee | `plan` §3 |
| RG-20 | De server antwoordt traag of met een netwerkfout als de app nagaat of de functie bestaat | De instellingen zeggen "Not in this version yet · update Bonzai", ook als de versie wel goed is | Afgeleid |
| RG-21 | De demo | **[DEMO]** Agent, mail en agenda staan aan met voorbeelden. Testen geeft vaste uitkomsten, "Run now" doet niets en "Send" verstuurt niets. `?agent=uit`, `?agent=leeg` en `?agent=avond` kiezen een andere stand | `code` |
| RG-22 | De server voor Microsoft 365 antwoordt met tekst die geen lijst is, bijvoorbeeld een zin over inloggen, zonder te zeggen dat het een fout is | Telt als leeg: een test zegt "0 afspraken in de komende 24 uur" of "0 ongelezen (van de nieuwste 5)" en de stand is "Working" | Afgeleid |
| RG-23 | De AI meldt een voorbereiding bij een afspraak waarvan de kaart al is weggeklikt, of bij een afspraak van een hele dag | De AI krijgt "De voorbereiding staat klaar; de kaart verschijnt een halfuur voor de afspraak.", maar er verschijnt geen kaart | Afgeleid |
| RG-24 | Een voorbereide afspraak wordt verzet of afgezegd | De kaart houdt de oude tijd en verschijnt op dat moment, tot de AI haar opnieuw meldt. Bij een afgezegde afspraak kan opnieuw melden niet; zie RG-07 van [voor-jou](../voor-jou/spec.md) | Afgeleid |
| RG-25 | Een ronde heeft op de pagina Routines een ander model of "Default model" gekregen | De instellingen tonen dat niet: "Model for rounds" houdt de eigen waarde en "Rounds" noemt geen model. Dezelfde waarde nog eens bewaren verandert niets; alleen een andere waarde zet alle drie de rondes gelijk | `code` |

## 12. Bekende grenzen

| ID | Grens | Gevolg | Stand |
|---|---|---|---|
| BG-01 | De werktijd is in de app niet in te stellen, al bestaan de teksten "Working hours" en de instelling op de server | Iedereen werkt met 8 tot 18 uur | **[OPEN]** (`OV-01`) |
| BG-02 | Een andere werktijd verandert de tijden van bestaande rondes niet, wel de uren in hun opdracht, "Later" en het moment van "Close the day" | De ochtendronde blijft op het oude uur | **[OPEN]** (`OV-01`) |
| BG-03 | Deze regels staan alleen in de opdracht: vijf berichten per ronde, 15 mails, tien regels voorbereiding, de helft van de vrije tijd | Een model dat zich vergist, kan meer melden of lezen (de code staat 20 mails en 6.000 tekens toe) | Reden niet vastgelegd |
| BG-04 | De kaart toont de afzender, titel en reden die de AI opgeeft. Het systeem vergelijkt ze niet met de mail | Een vergissing of misleidende mail kan een verkeerde naam bij "Sends this reply by email to …" zetten. Het antwoord gaat naar wie de mail stuurde | Afgeleid. **[OPEN]** (`OV-03`) |
| BG-05 | Een koppeling die nog nooit gelezen heeft, heet "Working" | De gebruiker denkt dat het werkt tot de eerste poging | `code`. **[OPEN]** (`OV-05`) |
| BG-06 | Dat de AI niet verstuurt, geldt voor zijn hulpmiddelen. Een AI met een shell kan het token van de host lezen en zo zelf laten versturen | Vangrail, geen slot. Zelfde grens als BG-01 van [teamkennis](../teamkennis/spec.md) | Gelaten (`G63`) |
| BG-07 | De standaardopdracht heeft Node nodig op de computer en haalt bij elke start een pakket zonder vaste versie op. Dat programma krijgt alle omgevingsvariabelen van de server | De koppeling werkt niet op een computer zonder Node, en een nieuwe versie kan stil iets veranderen | **[OPEN]** (`OV-02`) |
| BG-08 | Op Windows start de opdracht via een shell | Tekens die een shell bijzonder vindt en woorden met spaties kunnen anders uitpakken. Wijkt af van de eigen regel voor Windows (K7) | Niet getest |
| BG-09 | De rondes wachten bij de start niet tot de bewaarde routines geladen zijn | In theorie kan een bestand zonder de eigen routines geschreven worden, of blijven rondes staan na `BONZAIWORK_TODAY=0`. Niet nagebootst | Afgeleid; zie BG-07 van [routines](../routines/spec.md) |
| BG-10 | Nederlands in een Engelse app: de namen van de rondes, de uitkomst van een test, de uitleg bij een storing. De server noemt nog "Vandaag" en "Agent op Vandaag" | De AI kan de gebruiker naar een naam sturen die niet bestaat; in de app heet het "For you and Tasks" | Bekend (`ui-v3.md`, nog open) |
| BG-11 | Een dagplan van de AI overschrijft een goedgekeurd plan | Een losse sessie of een tweede ochtendronde kan het plan van de gebruiker vervangen | `code` |
| BG-12 | Een onleesbaar `today.json` wordt stil een lege stand, en de volgende opslag schrijft daaroverheen | Instellingen, kaarten en "al afgehandeld" zijn weg; de agent staat uit | `code`. **[OPEN]** (`OV-06`) |
| BG-13 | Uitzetten, ook met `BONZAIWORK_TODAY=0`, wist eigen tijden, modellen per ronde en de geschiedenis | Wie de agent even uitzet, begint opnieuw met de standaard | `code` |
| BG-14 | Een vraag om toestemming die niet over mail, agenda of (met `bonzaiworkTeamKnowledge` aan) teamkennis gaat, laat een ronde wachten | De ronde komt niet af tot de gebruiker antwoordt | Volgt uit FR-020 en FR-040 |
| BG-15 | Sessies van rondes staan alleen op de pagina My agent, niet in "Recent sessions" of op Sessions | Een ronde nalezen vraagt een omweg | Voorlopig (`sessies-van-mijn-agent`) |
| BG-16 | Eerste stappen worden pas gewist als hun taak wordt afgevinkt of weer opengezet | Stappen bij verdwenen taken blijven in `today.json` staan | `code` |
| BG-17 | De terugval voor mail (FR-072) werkt alleen als de server het hulpmiddel weigert als antwoord, niet als hij een protocolfout geeft | Een oudere server kan dan "Not working" geven | Afgeleid |
| BG-18 | In de vaste regels van de opdrachten staat een verzonnen naam van een persoon als voorbeeld | Bij een herbouw vervangen door een neutraal voorbeeld | `code` |
| BG-19 | Op een apparaat dat alleen mag lezen, blijven de hulpmiddelen van `vandaag` werken als de agent aan staat | De AI kan daar nog een eigen taak toevoegen of afvinken, een gedachte uit de inbox halen, en kaarten, eerste stappen en een dagplan klaarzetten | Afgeleid; geen test. **[OPEN]**, zie `BG-15` en `OV-11` van [voor-jou](../voor-jou/spec.md) |
| BG-20 | De uitkomst van een geslaagde test blijft niet staan. Na de test leest het systeem de agenda meteen opnieuw en wist het de uitkomst van de agenda; die van mail verdwijnt als de AI weer ongelezen mail leest | De gebruiker ziet kort of helemaal geen aantal, daarna alleen "Working" | Afgeleid |
| BG-21 | `agenda_lezen` geeft per afspraak alleen id, tijd, titel, plaats en organisator, geen deelnemers en geen omschrijving | Of er "andere deelnemers" zijn, kan de AI alleen uit titel en organisator afleiden, en een voorbereiding steunt niet op de uitnodiging. Een voorbereiding kan ontbreken of overbodig zijn | Afgeleid |
| BG-22 | Bij het sluiten van de app beëindigt BonzaiWork het programma voor Microsoft 365 niet zelf | Het kan blijven draaien; of het zelf stopt, is niet nagegaan | Afgeleid |

## 13. Waar de bronnen elkaar tegenspreken, en wat deze specificatie aanhoudt

| # | Wat de bronnen zeggen | Deze specificatie houdt aan |
|---|---|---|
| K1 | Het plan noemt de pagina "Vandaag", de groep "Persoonlijke agent" en de knoppen "Versturen" en "Nu uitvoeren" | "For you", "For you and Tasks", "Send" en "Run now". De app is Engels (`V3-2`) |
| K2 | `T10`: alles aan of uit "per onderdeel" | Gebouwd voor de agent, mail en agenda. Een ronde pauzeert de gebruiker op de pagina Routines |
| K3 | Het plan §5: wat je afhandelde "komt niet terug"; een opmerking in de code zegt "never" | 45 dagen (RG-13) |
| K4 | De avondopdracht zegt met teamkennis aan een taak te zetten in "het brein waar hij hoort" | `taak_toevoegen` schrijft altijd in een eigen lijst (FR-036). De opdracht is ouder dan `fase 6/T8` |
| K5 | Met teamkennis uit biedt `belofte_voorstellen` nog de bron `notities`, en noemt de ochtendopdracht "open punten uit de breinen" | De server weigert `notities` (FR-062) |
| K6 | `mvp-zonder-slack-en-bridge`: oude gegevens blijven op de schijf en worden niet opgeruimd | Voor `today.json` klopt dat tot de volgende opslag; dan verdwijnen de oude kaarten en velden uit het bestand (afgeleid) |
| K7 | `windows-regels` en `windows.md`: start programma's nooit via een shell | De server voor Microsoft 365 start op Windows wel via een shell, omdat `npx` daar anders niet start (`code`) |
| K8 | Harde eis E1: geen extra apps nodig bij de gebruiker | De standaardopdracht heeft `npx` nodig (BG-07). De agent zelf werkt zonder koppeling |
| K9 | Het plan §6 noemt de stand "Nog niet ingesteld", en ook dat de opdracht vooraf is ingevuld | Door die ingevulde opdracht ziet de gebruiker "Not set up" alleen als hij haar leegmaakt; een nieuwe koppeling heet meteen "Working" (BG-05) |
| K10 | Het plan §4 beschrijft de opbouw van de pagina, met "Komt eraan" en een projectlijst | Achterhaald; zie [voor-jou](../voor-jou/spec.md) en [taken](../taken/spec.md) |
| K11 | Het plan §1 gebruikt `T8` voor de lokale koppeling, het contract van fase 6 voor taken van de AI | Twee besluiten; hier `T8` en `fase 6/T8` |
| K12 | Een opmerking in de code zegt dat de stand "once a day" wordt opgeruimd | Bij elke keer dat de pagina wordt opgehaald |
| K13 | `voorkeursmodellen`: de rondes "blijven op `gpt-6-luna`" | Dat is het model waarmee ze beginnen. De gebruiker kan een ander model of "Default model" kiezen (FR-016, FR-017, FR-092) |

## 14. Open vragen

- **OV-01 [OPEN]** Moet de werktijd in de app in te stellen zijn, en schuiven bestaande rondes dan mee (BG-01, BG-02)? Nu
  blijven tijden van de gebruiker, en het systeem kan een eigen tijd niet van de standaard onderscheiden.
- **OV-02 [OPEN]** Hoe komt een gebruiker zonder technische kennis aan een werkende server voor Microsoft 365 (BG-07)?
  Nu moet hij Node hebben en al ingelogd zijn; de app helpt niet bij het inloggen. Meeleveren of een vaste versie zijn
  opties.
- **OV-03 [OPEN]** Moet het systeem de afzender en titel op de kaart uit de mail zelf halen in plaats van uit wat de AI
  zegt, en de id controleren (BG-04, RG-05)?
- **OV-04 [OPEN]** Moet "Model for rounds" een keuzelijst zijn zoals elders ([modellen](../modellen/spec.md))? Een tikfout
  blijkt nu pas als een ronde mislukt.
- **OV-05 [OPEN]** Wat toont een koppeling die nog nooit gelezen heeft (BG-05), hoort de uitkomst van een test te
  blijven staan (BG-20), en hoort de uitleg bij "Not working" in beeld in plaats van in een tooltip (US-5, scenario 4)?
- **OV-06 [OPEN]** Moet een onleesbaar `today.json` bewaard en gemeld worden (BG-12)?
- **OV-07 [OPEN]** Moeten de grenzen uit de opdracht door de server bewaakt worden (BG-03)?
- **OV-08 [OPEN]** Moet een mail pas als gelezen tellen als de ronde goed afliep (RG-02), en telt lezen in een gewone
  sessie mee (RG-04)?
- **OV-09 [OPEN]** Wat gebeurt er als versturen te lang duurt en onduidelijk is of het antwoord weg is (RG-17)?
- **OV-10 [OPEN]** Welke proef gaat vooraf aan het aanraden van mail en agenda aan gebruikers (SC-04 tot en met SC-07)?
  Het plan §9 stelt voor: eerst zonder koppelingen, dan de agenda, dan mail.
- **OV-11 [OPEN]** Krijgen de rondes Engelse namen, en de server de namen van de app (BG-10)?
- **OV-12 [OPEN]** Komen Slack en de urenagenda terug? Alleen met een eigen plan (§4).

## Bijlage A. Herkomst: besluiten per eis

Besluitbestanden staan in `docs/bonzaiwork/kennisbank/knowledge/besluiten/functies/`, tenzij er een andere map staat. De
besluiten `T1` tot en met `T11` staan ook in [`persoonlijke-agent-plan.md`](../../persoonlijke-agent-plan.md) §1.

| Besluit | Id | Eisen |
|---|---|---|
| [`taken-als-checkbox`](../../kennisbank/knowledge/besluiten/functies/taken-als-checkbox.md) | T1 | FR-086 |
| [`agent-kiest-taak`](../../kennisbank/knowledge/besluiten/functies/agent-kiest-taak.md) | T4, T5, T6 | FR-026, FR-030, FR-060, FR-063 |
| [`alleen-gebruiker-verstuurt`](../../kennisbank/knowledge/besluiten/functies/alleen-gebruiker-verstuurt.md) | T7 | D-2, FR-022, FR-031, FR-039, FR-040, FR-050, FR-073, FR-082 |
| [`alleen-gebruiker-verstuurt`](../../kennisbank/knowledge/besluiten/functies/alleen-gebruiker-verstuurt.md) | T8, T10 | D-4, D-5, FR-001, FR-002, FR-006, FR-071; K2 |
| `persoonlijke-agent-plan.md` §1 | T11 | FR-015, FR-017 |
| [`voorkeursmodellen`](../../kennisbank/knowledge/besluiten/functies/voorkeursmodellen.md) | M1 | FR-015, FR-092; K13 |
| [`mvp-zonder-slack-en-bridge`](../../kennisbank/knowledge/besluiten/functies/mvp-zonder-slack-en-bridge.md) | – | §4, FR-090; K6 |
| [`fouten-op-hun-plek`](../../kennisbank/knowledge/besluiten/functies/fouten-op-hun-plek.md) | – | FR-091 |
| [`sessies-van-mijn-agent`](../../kennisbank/knowledge/besluiten/functies/sessies-van-mijn-agent.md) (voorlopig) | – | BG-15 |
| [`app-in-het-engels`](../../kennisbank/knowledge/besluiten/functies/app-in-het-engels.md) | V3-2 | FR-085, NFR-11; K1 |
| [`breinen/ai-deelt-niets-zonder-kaart`](../../kennisbank/knowledge/besluiten/breinen/ai-deelt-niets-zonder-kaart.md) | P41, fase 6/T8 | FR-035, FR-036, FR-037; K4 |
| [`breinen/alleen-de-gebruiker-geeft-akkoord`](../../kennisbank/knowledge/besluiten/breinen/alleen-de-gebruiker-geeft-akkoord.md) | G63 | BG-06 |
| [`eisen/harde-eisen`](../../kennisbank/knowledge/eisen/harde-eisen.md) | E1, E6 | D-4, NFR-02; K8 |

`T2`, `T3` en `T9` gaan over taken en staan in [taken](../taken/spec.md). Vervangen besluiten die dit onderwerp raken,
zijn er niet gevonden; [`vandaag-als-start`](../../kennisbank/knowledge/besluiten/functies/vandaag-als-start.md) gaat
over de startpagina en is vervangen door
[`zijbalk-voor-jou`](../../kennisbank/knowledge/besluiten/functies/zijbalk-voor-jou.md).
