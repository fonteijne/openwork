# Routines: specificatie

Wat routines doen en waarom: een opdracht die op vaste tijden in een project draait en telkens een nieuwe sessie
oplevert. Hoe het gebouwd is, staat in [plan.md](plan.md).

| | |
|---|---|
| **Status** | Gebouwd en in `nightly`, zonder releaseschakelaar. De keuze van teamkennis per routine is gebouwd, maar staat achter `bonzaiworkTeamKnowledge`, die standaard uit staat. De oudste commit van het pakket in de gelezen (ondiepe) geschiedenis is van 2 november 2026. |
| **Peildatum** | 25 december 2026. De code is gelezen op commit `986ab2457`. |
| **Bronnen** | [`frontend-contract.md`](../../frontend-contract.md) §5.6, §7.4 en §8; [`ui-ux-overhaul.md`](../../ui-ux-overhaul.md) §8 en [de stand ervan](../../ui-ux-overhaul-stand.md); [`ui-v2.md`](../../ui-v2.md); [`ui-v3.md`](../../ui-v3.md); [`project-breinen-plan.md`](../../project-breinen-plan.md); [`persoonlijke-agent-plan.md`](../../persoonlijke-agent-plan.md); [`architectuur/routines.md`](../../kennisbank/knowledge/architectuur/routines.md) (concept) |
| **Besluiten** | R1 en R2 staan alleen in het contract en in de README van de app; de andere in de kennisbank (bijlage A) |
| **Grenst aan** | [agent-rondes](../agent-rondes/spec.md) (wat de rondes van de agent doen), [dromen](../dromen/spec.md) (wat dromen doet), [modellen](../modellen/spec.md) (Auto, standaardmodel, effort), [sessies](../sessies/spec.md) en [chat](../chat/spec.md) (een run als sessie, toestemming geven), [voor-jou](../voor-jou/spec.md) (volgorde en bediening van de kaarten), [projecten](../projecten/spec.md) (verwijderen en archiveren van een project), [teamkennis](../teamkennis/spec.md) (lezen in de teamkennis van een ander project; de statusregel ervan), [project-chat-root](../project-chat-root/spec.md) (de map waarin een run start), [engine-en-toegang](../engine-en-toegang/spec.md) (wanneer de AI toestemming vraagt), [app-shell](../app-shell/spec.md) (menu, palet, adressen), [frontend-contract-en-demo](../frontend-contract-en-demo/spec.md) (het contract `Backend.routines` en de demo) |
| **Beslist door** | de eigenaar van BonzaiWork |

## Hoe je dit leest

- Dit is een specificatie volgens spec-driven development. `spec.md` zegt wat het product doet en waarom, `plan.md` hoe
  het gebouwd is. Een volgende ronde begint hier: eerst de specificatie, dan het plan, dan de code.
- De specificatie beschrijft wat er nu is, niet wat er moet komen. Waar een document en de code verschillen, volgt ze de
  code en noemt ze het verschil in §13. Wat nog beslist moet worden, staat in §14.
- Teksten van de app staan in het Engels tussen aanhalingstekens, zoals de app ze toont ("Run now"). `<naam>` is een
  ingevulde waarde.
- Nummers: `US` gebruikersverhaal, `FR` functionele eis, `NFR` niet-functionele eis, `SC` succescriterium, `RG`
  randgeval, `BG` bekende grens, `K` tegenspraak, `OV` open vraag.
- Tussen haakjes staat waar een eis vandaan komt: een besluit (`R1`, `R2`, `M1`, `S4`, `V3-2`, `E7`), een document
  (`contract` is `frontend-contract.md`, `ontwerp` is `ui-ux-overhaul.md` §8), of `code` als alleen de code het zegt.
- "Afgeleid" betekent: de code laat het zien, maar geen test of document zegt het, en het is niet nagebootst.
- Merktekens in deze specificatie:
  - **[VLAG UIT]** gebouwd, achter een schakelaar die standaard uit staat;
  - **[DEMO]** komt alleen in de demo voor;
  - **[OP SLOT]** zichtbaar, maar op slot;
  - **[NIET GEMETEN]** niet getest op dat platform of met het echte systeem;
  - **[OPEN]** de eigenaar moet nog beslissen.

## 1. In het kort

Een routine is: in dit project, op dit schema, stuur deze opdracht, en maak daar een nieuwe sessie van. Voorbeeld:
elke maandag om 08:30 een overzicht van de afgelopen week. De gebruiker schrijft de opdracht, kiest wanneer, en vindt
het resultaat als gewone sessie in het project.

De planner draait op de computer van de gebruiker, in de server van de app. Er is geen server in de cloud. **Een routine
draait dus alleen als de app open is.** Valt een keer terwijl de app dicht is, dan haalt BonzaiWork die niet in: de app
zegt dat hij gemist is, en de gebruiker kan op "Run now" klikken. Heeft de AI in een run toestemming nodig, dan wacht de
sessie op de gebruiker.

De pagina Routines (`#/routines`) toont alle routines, met bovenaan wat aandacht vraagt. Dezelfde lijst per project staat
in het tabblad "Updates". BonzaiWork houdt ook zelf routines bij: de rondes van de agent en het dromen. Die staan in
dezelfde lijst.

## 2. Waarom

**Het probleem.** Terugkerend werk, zoals een weekoverzicht of een samenvatting van nieuwe bestanden, vraagt anders elke
keer dezelfde vraag. De lege staat zegt het zo: "Let work happen automatically".

**Waarom een eigen planner.** OpenWork heeft "Automations", maar die worden gepland, opgeslagen en geclaimd door Den, in
`/ee`. BonzaiWork gebruikt geen code uit `/ee` (harde eis `E7`). Wat buiten `/ee` staat en een MIT-licentie heeft, is wel
hergebruikt: de soorten schema's, de berekening met tijdzones en zomertijd, en de namen van de toestanden (`contract`
§5.6).

**De principes waar de rest uit volgt:**

1. **Lokaal.** De planner draait alleen zolang de app open is. Draaien met de app dicht vraagt een server en is buiten
   scope (`contract` §5.6).
2. **Niet stil inhalen (`R1`).** Een gemiste keer wordt getoond; de gebruiker kiest. Het contract liet de vraag open en
   §7.4 legt de uitkomst vast. Een uitgewerkte reden is niet vastgelegd; een opmerking in de demo spreekt van "no silent
   catch-up".
3. **De gebruiker beslist (`R2`).** Een routine krijgt geen extra rechten omdat er niemand bij zit. Heeft ze toestemming
   nodig, dan wacht ze, en dat is te zien.
4. **Een run is een gewone sessie.** Ze start zoals de app een sessie start, met dezelfde connecties, modellen en
   instructies, en staat in de sessielijst. Er is geen tweede soort gesprek (`contract` §7.4).
5. **Een routine volgt haar project.** Zonder eigen model draait ze op het standaardmodel van het project, ook als dat
   later verandert (`M1`). Eerder startte zo'n run zonder model en koos de engine er zelf een
   (`architectuur/routines.md`).
6. **Resultaten eerst, oplossing op de rij.** De lijst toont wat er uitkwam en wat de gebruiker moet doen, en de knop
   daarvoor staat op dezelfde rij. Uitleg staat er alleen waar ze nodig is: dat routines alleen met de app open draaien,
   staat alleen bij een gemiste keer (`ontwerp`).

## 3. Begrippen

| Begrip | In de app | In code en docs | Betekenis |
|---|---|---|---|
| Routine | "Routine", "Routines" | `Routine`, id `rtn_…`; "automation" bij OpenWork | Een opdracht met een schema in één project |
| Opdracht | "Instruction" | `prompt` | De tekst die elke run als eerste bericht stuurt |
| Schema | "When" | `schedule`, soorten `once`, `daily`, `weekly`, `interval` | Wanneer de routine draait, met een tijdzone |
| Keer | "Next …", "Next up" | occurrence, `nextRunAt` | Eén moment waarop de routine aan de beurt is |
| Run | een regel onder "Results" | `RoutineRun`, id `run_…` | Eén uitvoering, of één gemiste keer |
| Planner | – (alleen "planner" in de tekst op slot) | `packages/bonzaiwork-routines` | Het deel van de server dat de klok bekijkt en runs start |
| Gemist | "Missed", in de tijdlijn van Updates "Skipped" | `skipped` met `app_closed` | Een keer die niet draaide omdat de app dicht was of de computer sliep |
| Aandacht nodig | "Needs attention" | `needs_attention` | De routine kan niet draaien tot de gebruiker iets doet |
| Gepauzeerd | "Paused" | `inactive` | De routine staat uit |
| Systeemroutine | gewone rij, "Agent: …" | `system`, sleutels `agent.…` en `brein.dromen` | Een routine die BonzaiWork zelf bijhoudt |
| Starter | een van de drie voorbeelden | `starters` | Een vooringevulde routine voor de lege staat |
| Sessie van een run | "Open session" | `chatId` | De sessie die de run maakte |

Woorden met meer dan één betekenis:

- **"Attention"** is een groep in de lijst. Daarin staan routines die niet kunnen draaien ("Needs attention") én routines
  waarvan de laatste run mislukte ("Failed").
- **"Default model"** is het standaardmodel van het project, niet een vast model.
- **"Archived"** bij een routine staat op de server. Een gearchiveerd project is alleen op dit apparaat bekend, en dat
  verandert niets aan zijn routines (RG-23).

## 4. Doelen en wat er bewust niet is

**Doelen**

- **D-1** Terugkerend werk start vanzelf, op de tijd die de gebruiker koos, ook na de overgang naar zomer- of wintertijd.
- **D-2** De gebruiker ziet altijd wat er gebeurde: gelukt, bezig, wacht, gemist of mislukt, met de sessie erbij.
- **D-3** Er gebeurt niets achteraf zonder dat de gebruiker het wil: een gemiste keer draait pas na een klik (`R1`).
- **D-4** Een routine doet niets waarvoor een gewone sessie toestemming vraagt, zonder die toestemming (`R2`).
- **D-5** Een routine maken kan zonder technische kennis: een zin schrijven, kiezen wanneer, klaar (`ontwerp`).

**Bewust niet gebouwd**

- **Draaien met de app dicht.** Vraagt een server; buiten scope (`contract` §5.6).
- **Gemiste keren inhalen.** Beslist met `R1`. Dromen is de uitzondering (`S4`).
- **Starten rond een afspraak in de agenda.** Bij OpenWork bestaat dat alleen in de cloud en hangt het samen met
  opnames ("Meetings") (`contract` §5.6). Het schemasoort `calendar` wordt geweigerd.
- **Den of de Automations van OpenWork gebruiken** (`E7`).
- **Een agent kiezen per routine.** De run geeft geen agent mee; reden niet vastgelegd (`code`).

**Niet gebouwd, wel ooit genoemd**

- Een systeemmelding als een routine klaar of mislukt is (`contract` §5.6). De app heeft er een schakelaar voor, die
  overal uit staat.
- Een routine laten voorstellen door de AI vanuit een sessie ("Doe dit elke maandag"). Het contract zegt: later, omdat
  de AI er een hulpmiddel voor nodig heeft.

**Weggehaald.** De meegeleverde routines "Wat is er nieuw in je breinen" en "Wekelijks onderhoud" zijn vervallen met
[delen op verzoek](../../kennisbank/knowledge/besluiten/breinen/delen-op-verzoek.md). Neem ze niet over uit oude plannen.

## 5. Wie ermee te maken heeft

| Rol | Wat hij doet |
|---|---|
| Gebruiker | Maakt, wijzigt, pauzeert en verwijdert routines, leest resultaten, geeft toestemming in een wachtende sessie |
| De AI | Voert de opdracht uit in de sessie van de run. Kan zelf geen routines maken of wijzigen: daar is geen hulpmiddel voor |
| De server | Plant, start en volgt runs, en bewaart alles op dit apparaat |
| BonzaiWork zelf | Houdt de systeemroutines bij: de rondes van de agent en het dromen |
| Beheerder of bouwer van een build | Kan routines niet uitzetten: er is geen schakelaar (K1). Kan met `BONZAIWORK_STATE_DIR` de plaats van het bestand kiezen, en met `BONZAIWORK_TODAY=0` en `BONZAIWORK_DREAMING=0` de systeemroutines weghalen |

## 6. Gebruikersverhalen en acceptatiescenario's

Volgorde op prioriteit. P1 is de kern: zonder P1 zijn er geen betrouwbare routines.

### US-1 Een routine maken die vanzelf draait (P1)

Een gebruiker wil dat iets op vaste tijden gebeurt zonder dat hij het elke keer vraagt.

**Waarom P1.** Dit is waarvoor routines bestaan.
**Los te toetsen.** De eerste test van `packages/bonzaiwork-routines/test/routines.test.ts` (plannen, op tijd starten,
uitkomst). De editor zelf heeft geen test: met de hand, in de demo.

1. **Gegeven** een server met routines en minstens één routine, **wanneer** de gebruiker op "New routine" klikt, **dan**
   opent een dialoog "New routine" met de focus in "Instruction". Daarna komen "Name", "When", "Project" en, ingeklapt,
   "More options".
2. **Gegeven** een opdracht die hij typt, **dan** stelt de app een naam voor uit de eerste zin, tot hij de naam zelf
   wijzigt.
3. **Gegeven** een nieuwe routine, **dan** staat het schema op werkdagen om 09:00 in de tijdzone van het apparaat, met
   daaronder "Every weekday at 09:00" en "Next up: …" met de volgende drie keren.
4. **Wanneer** hij op "Create routine" klikt, **dan** bewaart de server de routine, zegt de app "Routine created" en
   sluit de dialoog. De routine staat aan en de gebruiker blijft waar hij was.
5. **Gegeven** een actieve routine en een open app, **wanneer** haar tijd komt, **dan** start binnen ongeveer een halve
   minuut een nieuwe sessie in dat project, met de naam van de routine als titel en de opdracht als eerste bericht.
6. **Wanneer** die beurt klaar is, **dan** staat de run op "Done" en heeft de routine haar volgende keer.
7. **Gegeven** een routine zonder eigen model, **dan** draait de run op het standaardmodel dat het project op dat moment
   heeft, met zijn effort.
8. **Gegeven** een lege opdracht, **wanneer** hij opslaat, **dan** staat bij het veld "Write the routine instruction.",
   gaat de focus erheen en gaat er niets naar de server.
9. **Gegeven** een weigering van de server, **dan** staat de zin onderaan het formulier en blijft de dialoog open met
   alles wat hij invulde.

### US-2 Het schema kiezen (P1)

**Waarom P1.** Een verkeerde tijd maakt een routine waardeloos.
**Los te toetsen.** `apps/bonzaiwork/src/lib/schedule.test.ts` (app) en `packages/automations/src/schedule.test.ts` (de
berekening van de server).

1. **Wanneer** de gebruiker "One-time" kiest, **dan** krijgt hij "Date" en "Time", ingevuld op morgen op dezelfde tijd.
2. **Wanneer** hij "Daily" kiest, **dan** krijgt hij alleen "Time".
3. **Wanneer** hij "Fixed days" kiest, **dan** krijgt hij "Time" en "Days", met maandag eerst.
4. **Wanneer** hij "Several per day" kiest, **dan** krijgt hij "Every", "Between", "and" en "Days", ingevuld op elke
   2 uur tussen 09:00 en 17:00.
5. **Gegeven** elke 2 uur tussen 09:00 en 17:00, **dan** draait de routine om 09:00, 11:00, 13:00 en 15:00. Het einduur
   telt niet mee.
6. **Gegeven** een routine om 09:00 in Amsterdam, **wanneer** de klok verzet wordt, **dan** draait ze nog steeds om 09:00
   op de klok.
7. **Gegeven** een tijd die door de zomertijd niet bestaat (02:30 op 29 maart 2026), **dan** draait ze op de eerste
   geldige minuut erna, dus om 03:00.
8. **Gegeven** een tijd die twee keer voorkomt, **dan** draait ze één keer, de eerste.
9. **Gegeven** "Fixed days" of "Several per day" zonder dag, **wanneer** hij opslaat, **dan** staat er "Choose at least
   one day."
10. **Gegeven** een eenmalige tijd die voorbij is, **wanneer** hij opslaat, **dan** staat er "Choose a time in the
    future." Dat geldt ook als hij van een afgelopen eenmalige routine alleen de naam of de opdracht wijzigt (RG-34).
11. **Gegeven** "Several per day" met een eindtijd die niet na de begintijd ligt, **dan** zegt de editor "This schedule
    has no next run". Slaat hij toch op, dan weigert de server en staat er "This schedule is not valid. Choose another
    time."

### US-3 Zien wat er gebeurde en wat aandacht vraagt (P1)

**Waarom P1.** Een routine draait zonder dat iemand kijkt. Zonder overzicht merkt niemand dat ze mislukt.
**Los te toetsen.** `apps/bonzaiwork/src/features/routines/grouping.test.ts`; de pagina zelf met de hand in de demo, die
met vier routines in vier toestanden begint.

1. **Wanneer** de gebruiker "Routines" opent (gebruikersmenu, instellingen of palet), **dan** ziet hij alle routines van
   alle projecten, in de groepen "Attention", "Missed", "Today", "Later" en "Paused". Lege groepen staan er niet, en
   achter elke kop staat het aantal.
2. **Gegeven** een lijst met routines, **wanneer** de gebruiker haar opent, **dan** toont elke rij de naam, het project,
   het schema in woorden, de volgende keer ("Next …") en de laatste uitkomst, met "Open session" als er een sessie is.
   In de lijst van één project staat het project er niet bij.
3. **Gegeven** een laatste run die mislukte, **dan** staat de routine onder "Attention" met de reden en "Run now".
4. **Gegeven** nog geen run, **dan** staat er "Not run yet".
5. **Gegeven** geen enkele routine, **dan** staat er "Let work happen automatically" met drie starters en "Write your own
   routine", en geen knop "New routine".
6. **Gegeven** een lijst die niet laadt, **dan** staat de zin van de fout er, met "Retry".
7. **Gegeven** een adres met een onbekende routine, **dan** staat er "This routine no longer exists" met een link "All
   routines".
8. **Gegeven** een server zonder routines, **dan** staat er "Routines will be available once the planner is in this
   version of the app", met een slot. **[OP SLOT]**

### US-4 Een gemiste keer (P1)

**Waarom P1.** De app is niet altijd open; dit is de prijs van lokaal draaien (§2).
**Los te toetsen.** De eerste test van `routines.test.ts` (de tijd valt met de app dicht: één gemiste run en geen
sessie) en `grouping.test.ts`.

1. **Gegeven** een routine om 09:00 en een app die van 08:00 tot 11:00 dicht was, **wanneer** de app opent, **dan** start
   er geen sessie, komt er één gemiste run bij en staat de volgende keer klaar.
2. **Gegeven** een gemiste keer van vandaag om 09:00, **wanneer** de gebruiker Routines opent, **dan** staat de routine
   onder "Missed", met "The app was closed today at 09:00", op een eigen regel "Routines run only while Bonzai is open",
   en "Run now".
3. **Gegeven** dezelfde gemiste keer, **wanneer** hij Voor jou opent, **dan** staat daar een kaart met "The app was
   closed at 09:00", "Run now" en "Open routine".
4. **Wanneer** hij op "Run now" klikt, **dan** start de routine nu en verdwijnt de melding: de laatste run is niet meer
   gemist.
5. **Gegeven** een app die een week dicht was, **dan** komt er één gemiste run bij, met de tijd van de eerste gemiste
   keer, niet één per dag.
6. **Gegeven** een keer die hooguit 10 minuten geleden viel, **dan** probeert BonzaiWork hem alsnog te starten (zie
   RG-01).
7. **Gegeven** een gepauzeerde routine, **dan** wordt er nooit een keer gemist.

### US-5 Een routine die toestemming nodig heeft (P1)

**Waarom P1.** Anders zou een routine zonder toezicht dingen doen, of ongemerkt stilstaan (`R2`).
**Los te toetsen.** `grouping.test.ts` (wachten wint van de status van de run) en stap 7 van
`packages/bonzaiwork-brains/e2e/brains.e2e.ts` (een routine zonder toestemming blijft wachten).

1. **Gegeven** een run waarin de AI toestemming of een antwoord nodig heeft, **dan** wacht de sessie, net als elke andere
   sessie, zonder tijdslimiet.
2. **Gegeven** zo'n wachtende sessie, **wanneer** de gebruiker de routine bekijkt, **dan** toont de regel van de run
   "Waiting for you", wat de status van de run ook is. De vraag zelf staat op Voor jou en in de sessie.
3. **Wanneer** de gebruiker antwoordt, **dan** gaat de run verder en krijgt ze haar uitkomst.
4. **Gegeven** een run die nog wacht, **wanneer** de volgende keer komt, **dan** start gewoon een tweede run ernaast.

### US-6 Nu draaien (P2)

**Waarom P2.** Nodig na een gemiste of mislukte keer, en om een nieuwe routine te proberen.
**Los te toetsen.** De tweede test van `routines.test.ts` (een run met de hand).

1. **Wanneer** de gebruiker op "Run now" klikt op de pagina Routines, **dan** start een run en zegt de app "Started" met
   "Open session".
2. **Gegeven** een start die mislukt, **dan** toont de pagina Routines de reden, of "Failed" als er geen reden is.
3. **Gegeven** een routine met een schema, **wanneer** hij haar met "Run now" start, **dan** blijven het schema en de
   volgende keer zoals ze waren, en heet de run in het detail "Manual".
4. **Gegeven** een gepauzeerde routine, **dan** kan ze ook zo draaien, en blijft ze gepauzeerd.
5. **Gegeven** een gearchiveerde routine of een die aandacht nodig heeft, **dan** kan het vanaf de pagina Routines niet.

### US-7 Wijzigen, pauzeren, archiveren en verwijderen (P2)

**Waarom P2.** Zonder dit is een routine niet te beheren, maar ze draait wel.
**Los te toetsen.** Pauzeren op de server: de eerste test van `routines.test.ts`. De rest heeft geen test: met de hand.

1. **Wanneer** de gebruiker de schakelaar op de rij uitzet, **dan** zegt de app "Routine paused", staat de routine onder
   "Paused" en heeft ze geen volgende keer. Aanzetten geeft "Routine resumed" en plant opnieuw vanaf nu.
2. **Wanneer** hij in het menu "Edit" kiest en opslaat ("Save changes"), **dan** zegt de app "Routine saved" en rekent de
   server de volgende keer opnieuw uit.
3. **Wanneer** hij "Archive" kiest, **dan** zegt de app "Routine archived" met "Undo", en staat de routine onderaan in
   het ingeklapte "Archived (n)". "Undo" en "Restore" zetten haar terug als gepauzeerd, nooit meteen aan.
4. **Wanneer** hij "Delete" kiest, **dan** vraagt de app "Delete routine <naam>?" met "The routine and its history
   disappear. Sessions it created remain in the project." Na "Delete" zegt ze "Routine deleted". Er is geen "Undo".
5. **Gegeven** een alleen-lezen apparaat, **dan** weigert de server elke wijziging en "Run now" met "This computer is
   read-only."

### US-8 Eén routine bekijken (P2)

**Waarom P2.** De lijst toont alleen de laatste run.
**Los te toetsen.** Met de hand in de demo; de uitkomst per run in `grouping.test.ts`.

1. **Wanneer** de gebruiker op een rij klikt, **dan** ziet hij bovenaan het ene dat telt: wat aandacht vraagt, een
   wachtende sessie, een gemiste keer, een mislukte run, of anders "Next time …", "Paused: this routine is not running",
   "Archived: this routine is not running" of "No next run".
2. **Gegeven** een geopende routine, **wanneer** hij verder kijkt, **dan** ziet hij "When" met de volgende drie keren,
   "Project", "Model", de schakelaar "Active", de opdracht met "Edit", en onder "Results" alle bewaarde runs, nieuwste
   eerst.
3. **Gegeven** een routine met runs, **wanneer** hij "Results" leest, **dan** toont elke run de uitkomst, een zin, de
   tijd, de duur, "Manual" als hij met de hand gestart is, en "Open session".
4. **Gegeven** een routine zonder runs, **dan** staat er "This routine has not run yet".

### US-9 Iets gaat mis (P2)

**Waarom P2.** Runs mislukken; dan moet duidelijk zijn wat de gebruiker kan doen.
**Los te toetsen.** Geen test dekt de foutcodes van een run of `needs_attention`; met de hand, of met een nagemaakte
engine zoals in `routines.test.ts`.

1. **Gegeven** een engine die geen sessie maakt, **dan** is de run mislukt met "This run could not start. Try again.",
   blijft de routine aan en komt de volgende keer gewoon.
2. **Gegeven** een sessie die wel ontstond maar de opdracht niet kreeg, **dan** is de run mislukt met "The prompt of this
   run did not arrive. Try again." De lege sessie blijft bestaan.
3. **Gegeven** een beurt die in de engine mislukt, **dan** staat er "Failed" zonder reden; die staat in de sessie.
4. **Gegeven** een app die sluit tijdens een run, **dan** staat die run na het openen op "Stopped".
5. **Gegeven** een run waarvan de engine niets meer weet, **dan** is hij mislukt met "The end of this run did not come
   in. Open the session to see how far it got."
6. **Gegeven** een project dat niet meer bestaat, **wanneer** de routine moet draaien, **dan** mislukt de run, krijgt de
   routine "This project no longer exists." en draait ze niet meer tot de gebruiker haar verplaatst of verwijdert.

### US-10 Beginnen vanuit een starter of een eigen bericht (P2)

**Waarom P2.** Een leeg formulier is de hoogste drempel; een vraag die al werkte is de beste opdracht.
**Los te toetsen.** Met de hand in de demo; geen test.

1. **Gegeven** een lege lijst, **wanneer** de gebruiker een starter kiest, **dan** opent de editor met naam, opdracht en
   schema ingevuld. Er ontstaat pas een routine als hij opslaat.
2. **Gegeven** een eigen bericht in een sessie, **wanneer** hij op "Turn this into a routine" klikt, **dan** opent de
   editor met de tekst van dat bericht als opdracht en het project van de sessie.
3. **Gegeven** een sessie op het startmodel van het project, **dan** staat het model op "Default model", zodat de routine
   het project blijft volgen. Alleen een afwijkend model gaat mee.
4. **Gegeven** een bericht met bijlagen, of een sessie met een gekozen effort, **wanneer** hij er een routine van maakt,
   **dan** gaan de bijlagen en de effort niet mee.

### US-11 Systeemroutines (P2)

BonzaiWork gebruikt de planner ook voor de rondes van de agent en voor het dromen.

**Waarom P2.** Voor jou en Dromen hangen ervan af, maar een eigen routine werkt zonder.
**Los te toetsen.** `packages/bonzaiwork-today/test/hooks.test.ts` (rondes met de echte planner) en
`packages/bonzaiwork-brains/test/dream.test.ts` (dromen met nagemaakte routines).

1. **Gegeven** de agent aan, **dan** staan "Agent: ochtend", "Agent: tussendoor" en "Agent: avond" in de lijst, in het
   project My agent. **Gegeven** dromen aan, **dan** staat er "Agent: dromen", elke dag om 03:00.
2. **Wanneer** de gebruiker tijd of model wijzigt, of de routine pauzeert, **dan** blijft dat zo. De opdracht, de naam,
   het project en de leesbare teamkennis houdt BonzaiWork bij. Uitzondering: kiest hij in de instellingen van de agent
   een ander model, dan krijgen de drie rondes dat model, ook als hij er per routine een ander had gekozen (FR-054).
3. **Wanneer** hij zo'n routine verwijdert, **dan** komt ze terug zolang de functie aan staat, met het standaardschema.
   Uitzetten kan met de schakelaar van de functie, of door te pauzeren.
4. **Wanneer** hij de functie uitzet, **dan** verdwijnen haar routines en hun geschiedenis.
5. **Gegeven** een gemiste nacht, **dan** haalt dromen die wel in. Zie [dromen](../dromen/spec.md).

### US-12 Routines bij een project en bij een sessie (P3)

**Waarom P3.** Alles kan ook op de pagina Routines; dit scheelt zoeken.
**Los te toetsen.** `apps/bonzaiwork/src/features/home/model.test.ts` (eerstvolgende routine),
`apps/bonzaiwork/src/features/project/project-model.test.ts` (tijdlijn) en `apps/bonzaiwork/src/lib/router.test.ts`.

1. **Wanneer** de gebruiker "Updates" van een project opent, **dan** ziet hij in de zijkolom "Routines" de eerstvolgende
   routine met "Next time …", het schema en "Run now", en een link "All routines" met het aantal routines dat niet
   gearchiveerd is.
2. **Gegeven** geen routine met een volgende keer, **dan** staat er "No routine scheduled", "Have your agent do something
   at set times, such as a weekly overview." en "Schedule routine", dat de lijst van het project opent.
3. **Wanneer** hij "All routines" kiest, **dan** opent de lijst van dit project binnen het tabblad, met de teruglink
   "Updates".
4. **Gegeven** een sessie die een routine startte, **dan** toont Session info "From routine", de naam, het schema en
   "Pause", en hebben de sessielijsten een herhaal-icoon ("Started by a routine").

### US-13 Teamkennis van andere projecten lezen zonder klik (P3) **[VLAG UIT]** (`bonzaiworkTeamKnowledge`)

Een routine die elke ochtend in de teamkennis van een ander project kijkt, zou anders elke ochtend op een klik wachten.

**Waarom P3.** Staat uit in de eerste release.
**Los te toetsen.** De tweede test van `routines.test.ts` en stap 7 van `brains.e2e.ts` (echte engine, nagemaakt model).

1. **Gegeven** de vlag uit, **dan** toont de editor de keuze niet, stuurt de app geen keuze mee en wacht elke leesvraag
   op de gebruiker.
2. **Gegeven** de vlag aan en teamkennis in een ander project, **dan** staat onder "More options" "Projects this routine
   may read without asking", met "Read-only. The routine asks you first about other projects, then waits."
3. **Gegeven** een aangevinkt project, **wanneer** de AI in een run van deze routine daarin leest of zoekt, **dan** staat
   BonzaiWork dat één keer toe, zonder klik.
4. **Gegeven** een project dat niet is aangevinkt en niet in de leeslijst van het project van de routine staat, een
   andere sessie, of een andere vraag dan lezen, **dan** wacht de vraag op de gebruiker.
5. **Gegeven** een project dat niet is aangevinkt, maar wel in de leeslijst van het project van de routine staat,
   **wanneer** de AI in een run daarin leest of zoekt, **dan** staat BonzaiWork dat toe zonder klik, zoals in elke sessie
   van dat project (FR-060).

## 7. Functionele eisen

"Het systeem" is BonzaiWork: de app en de server samen.

### A. De planner

- **FR-001** De planner draait in de server van de app, op het apparaat van de gebruiker, en alleen zolang de app open is
  (`contract` §5.6; `E7` sluit Den uit).
- **FR-002** De planner kijkt elke 30 seconden, en één keer meteen bij het starten, welke actieve routines aan de beurt
  zijn (`code`).
- **FR-003** Een volgende ronde van de planner begint pas als de vorige klaar is, en de volgende keer van een routine
  wordt gezet vóór haar run start. Zo start een trage engine dezelfde keer nooit dubbel (`code`).
- **FR-004** Een run start zonder dat de planner erop wacht: een trage run houdt andere routines niet op (`code`).
- **FR-005** Een keer die meer dan 10 minuten te laat is, wordt als gemist vastgelegd: één run zonder sessie, met de
  geplande tijd en de reden dat de app dicht was. Er start niets (`R1`).
- **FR-006** Hoeveel keren er ook uitvielen, er komt per routine één gemiste run bij, met de tijd van de eerste gemiste
  keer. De planner speelt een achterstand niet na (`code`).
- **FR-007** Een keer die hooguit 10 minuten te laat is, start alsnog (`code`; zie RG-01).
- **FR-008** Alleen voor een actieve routine wordt een volgende keer gebruikt en getoond. Een routine die bij een run op
  "Needs attention" gaat, houdt de bewaarde tijd, maar de planner slaat haar over. Een eenmalige routine zonder volgende
  keer wordt gepauzeerd; dat gebeurt al als haar run start of als ze gemist is (`code`).
- **FR-009** Er is geen grens aan het aantal runs tegelijk, en een routine kan naast haar eigen lopende run nog eens
  starten (`code`; reden niet vastgelegd). **[OPEN]** (`OV-04`)
- **FR-010** Een mislukte of gemiste run wordt nooit vanzelf herhaald, behalve bij dromen (`R1`, `S4`).
- **FR-011** Start de planner niet, dan staat dat in het log en werken de andere delen van BonzaiWork door (`code`).

### B. Schema's

- **FR-012** Er zijn vier soorten: eenmalig, dagelijks, vaste dagen, en meerdere keren per dag. Het soort `calendar` van
  OpenWork wordt geweigerd, omdat het alleen in de cloud van OpenWork werkt (`contract` §5.6).
- **FR-013** "Several per day" draait op het hele uur, elke 1 tot en met 24 uur, geteld vanaf het beginuur (0–23)
  en vóór het einduur (1–24), op 1 tot 7 gekozen dagen. Het einduur ligt na het beginuur (`code`).
- **FR-014** Elk schema heeft een geldige tijdzone (IANA), en tijden zijn kloktijden in die zone: 09:00 blijft 09:00 na
  een overgang. Een eenmalig schema is één vast moment, en zijn tijdzone telt alleen voor de weergave (`code`).
- **FR-015** Een kloktijd die door de zomertijd niet bestaat, schuift naar de eerste geldige minuut erna. Een kloktijd
  die twee keer voorkomt, telt één keer, de eerste. Vallen twee keren daardoor samen, dan tellen ze als één (`code`).
- **FR-016** Het systeem zoekt hooguit 370 dagen vooruit naar de volgende keer (`code`).
- **FR-017** De server bepaalt wanneer er iets draait. De app rekent de voorbeelden zelf uit met dezelfde regels
  (`code`). De reden is niet vastgelegd; afgeleid: zo verschijnen ze zonder verzoek en werkt de demo zonder server.
- **FR-018** De app zegt een schema in woorden:

  | Schema | Tekst |
  |---|---|
  | dagelijks | "Every day at 08:05" |
  | maandag tot en met vrijdag | "Every weekday at 09:00" |
  | zaterdag en zondag | "Every weekend at 10:00" |
  | losse dagen | "Every Monday and Thursday at 14:30" |
  | meerdere per dag | "Every 2 hours between 09:00 and 17:00 on weekdays" |
  | elk uur, hele dag, alle dagen | "Every hour" |
  | eenmalig | "Once on Tue 4 Nov at 10:00" |

  Is de tijdzone een andere dan die van het apparaat, dan komt die erachter: " (America/New York)" (`V3-2`).

### C. Een run

- **FR-019** Een run is een nieuwe, gewone sessie in het project, met de naam van de routine als titel en zonder datum,
  en de opdracht als eerste bericht (`contract` §7.4).
- **FR-020** Een run gaat langs dezelfde weg als een sessie uit de app, zodat connecties, modellen en instructies gelijk
  zijn (`contract` §7.4, `code`).
- **FR-021** Een run start in de map van het project. **[VLAG UIT]** Met `bonzaiworkRootChats` aan start ze, zoals
  elke nieuwe projectsessie, in de root van My agent, maar alleen als teamkennis uit staat, niet op Windows, en voor een
  project direct onder `10 Projects`. In elk ander geval blijft het de map van het project
  ([project-chat-root](../project-chat-root/spec.md), FR-1, BG-3 en `OV-1` daar).
- **FR-022** Een routine met een eigen model draait daarop, zonder effort-stand, dus op de eigen stand van het model
  (`code`).
- **FR-023** Een routine op "Default model" draait op het standaardmodel van het project op het moment van de run, met de
  effort-stand ervan (`M1`).
- **FR-024** Heeft het project geen standaardmodel, of een van een andere aanbieder dan LiteLLM, dan geeft de run geen
  model mee en kiest de engine (`code`). De app noemt dan toch een model (RG-29).
- **FR-025** Een run geeft geen agent mee (`code`).
- **FR-026** De uitkomst volgt de eerste beurt: geslaagd, gestopt door de gebruiker, of mislukt. Berichten die de
  gebruiker daarna in de sessie stuurt, veranderen de run niet meer (`code`).
- **FR-027** Een run die op de gebruiker wacht, blijft lopen, zonder tijdslimiet (`R2`). Wanneer de AI iets vraagt, volgt
  dezelfde regels als in elke andere sessie van het project ([engine-en-toegang](../engine-en-toegang/spec.md)). De
  projectinstelling "Run everything yourself" ("Your agent asks nothing. Useful for routines, with more risk.") is met
  OpenCode v2, de standaard, op slot **[OP SLOT]**; een routine is dus niet zo in te stellen dat ze niets vraagt
  (`code`).
- **FR-028** Een run die meer dan 60 seconden geleden startte en die de engine niet meer noemt, wordt mislukt. Zo blijft
  een run niet voor altijd op "Running" staan als het bericht over het einde verloren ging, bijvoorbeeld door een
  herstart van de engine. Kan de engine het niet zeggen, dan blijft de run staan (`code`).
- **FR-029** Een run die liep toen de app sloot, staat na het openen op gestopt (`code`).
- **FR-030** Mislukt een run, dan bewaart de server een code en geeft de app de zin; wat de engine erover zei, gaat
  alleen naar het log (`V3-2`):

  | Code | Zin in de app |
  |---|---|
  | `run_start_failed` | "This run could not start. Try again." |
  | `run_prompt_failed` | "The prompt of this run did not arrive. Try again." |
  | `run_lost` | "The end of this run did not come in. Open the session to see how far it got." |
  | `workspace_not_found` | "This project no longer exists." |
  | `run_interrupted` | "Bonzai was closed during this run." (nergens te zien, RG-11) |

  Een beurt die in de engine mislukt, heeft geen code. Een onbekende code of een oude zin toont alleen "Failed".
- **FR-031** Na een mislukte run blijft de routine aan. Alleen een project dat niet meer bestaat zet haar op "Needs
  attention"; dan draait ze niet tot een wijziging slaagt (`code`; het contract bedoelde meer oorzaken, K2).

### D. Maken en wijzigen

- **FR-032** De editor heeft deze volgorde: "Instruction", "Name", "When" met de zin en "Next up: …" (drie keren),
  "Project", en ingeklapt "More options" met "Model" en "Time zone" (en, **[VLAG UIT]** `bonzaiworkTeamKnowledge`,
  "Projects this routine may read without asking", FR-061). Zeldzame keuzes staan ingeklapt (`ontwerp`). De titel is
  "New routine", en bij bewerken de bewaarde naam van de routine. De knoppen zijn "Cancel" en "Create routine", of bij
  bewerken "Save changes". In een lege "Instruction" staat "What needs to happen? For example: make an overview of all
  quotes sent this week, with amount and status.", in een lege "Name" "For example, Weekly quote overview" (`code`).
- **FR-033** "More options" staat open bij een bestaande routine met een eigen model of met aangevinkte projecten, zodat
  een afwijkende keuze te zien is, ook als dat model er niet meer is. Bij een nieuwe routine staat het dicht, ook als er
  vanuit een sessie een afwijkend model meekomt; dat model is dan pas te zien na het openklappen (`code`).
- **FR-034** Zolang de gebruiker de naam niet wijzigt, is die een voorstel uit de eerste regel van de opdracht: de tekst
  tot de eerste punt, vraagteken, uitroepteken, dubbele punt of puntkomma waar een spatie of het einde van de regel op
  volgt; daarvan hooguit 8 woorden, zonder komma of streepje aan het eind. Is dat langer dan 60 tekens, dan blijven de
  eerste 57 staan, met "…" erachter. Eronder staat "This is the routine’s name in the list" (`ontwerp`, `code`).
- **FR-035** Een nieuwe routine begint met maandag tot en met vrijdag om 09:00 in de tijdzone van het apparaat, en met
  het huidige project, of anders het eerste niet-gearchiveerde (`code`).
- **FR-036** De velden van een schema:
  - "Every" biedt 1, 2, 3, 4, 6 en 8 uur, als "Every hour", "2 hours", "3 hours" enzovoort; "Between" 00:00 tot en met
    23:00; "and" 01:00 tot en met 24:00.
  - Wisselt de gebruiker van soort, dan blijft de tijd staan; na "Several per day" wordt ze 09:00. De dagen blijven
    tussen "Fixed days" en "Several per day"; vanuit een andere soort worden ze maandag tot en met vrijdag.
  - "Several per day" begint altijd op elke 2 uur van 09:00 tot 17:00, "One-time" altijd op morgen (`code`).
- **FR-037** "Time zone" biedt de zone van het apparaat plus Europe/Amsterdam, Europe/Brussels, Europe/London,
  Europe/Berlin, America/New_York, Asia/Singapore en UTC; de app toont een liggend streepje als spatie (`code`).
- **FR-038** "Model" biedt "Default model (<naam>)" en de modellen die in het project te kiezen zijn. `<naam>` is het
  startmodel dat de app voor het project kent; de run kan daarvan afwijken (RG-29). Een bewaard model dat er niet meer
  is, heet "No longer available"; de app toont nooit het id (`ontwerp`, `code`).
- **FR-039** "Project" biedt alleen projecten die niet gearchiveerd zijn (`code`).
- **FR-040** De editor controleert bij opslaan (`ontwerp`, `code`):
  - **a.** De fout staat bij het veld: "Write the routine instruction.", "Give the routine a name.", "Choose at least one
    day.", "Choose a time in the future." en "Choose a project."
  - **b.** Een fout verdwijnt zodra dat veld verandert.
  - **c.** Bij een fout in de opdracht of de naam gaat de focus erheen, bij de andere fouten niet.
  - **d.** De controle geldt ook bij bewerken: een eenmalige routine waarvan het moment voorbij is, is pas op te slaan
    met een nieuw moment in de toekomst (RG-34).
- **FR-041** De server controleert zelf ook, in deze volgorde: het project bestaat, het schema is geldig, naam en
  opdracht zijn niet leeg. De zinnen zijn "Choose a project.", "This schedule is not valid. Choose another time." en "A
  routine needs a name and a prompt." (`code`).
- **FR-042** Een naam is op de server hooguit 120 tekens en een opdracht hooguit 20.000; wat langer is, wordt zonder
  melding afgekapt. Het naamveld in de app neemt hooguit 80 tekens aan (`code`).
- **FR-043** Een nieuwe routine staat aan en is meteen gepland (`code`).
- **FR-044** Elke geslaagde wijziging plant opnieuw vanaf nu, wist de reden van "Needs attention" en zet een routine die
  aandacht nodig had weer aan, tenzij de wijziging zelf een stand kiest (`code`).
- **FR-045** Een wijziging bewaart wat niet genoemd is. Een wijziging zonder stand houdt een gepauzeerde of gearchiveerde
  routine zoals ze is (`code`).
- **FR-046** Er zijn drie starters:

  | Naam | Schema | Opdracht |
  |---|---|---|
  | "Weekly overview" | maandag 08:30 | "Summarize what happened in this project this week: completed tasks, new files and open questions. End with the three things that need attention next week." |
  | "Daily summary of new files" | maandag tot en met vrijdag 09:00 | "Review the files added or changed since yesterday and summarize in one sentence per file what it contains and what needs to happen with it." |
  | "Prepare month-end close" | vrijdag 16:00 | "List this month's outstanding items, mark what is still missing and make a list of what the accountant needs." |

  Ze staan alleen in de lege staat, met "Start with one of these, or write your own instruction" (`ontwerp`).
- **FR-047** Onder elk eigen bericht met tekst staat "Turn this into a routine", als de server routines kent. De editor
  opent met die tekst en het project van de sessie; het model gaat alleen mee als het afwijkt van het startmodel van het
  project (`ontwerp`, `M1`).

### E. Pauzeren, archiveren, verwijderen, nu draaien

- **FR-048** Pauzeren en hervatten kan met de schakelaar op de rij en in het detail. Een routine die aandacht nodig
  heeft, heeft geen schakelaar maar de oplossing, en "Pause" in het menu (`ontwerp`, `code`). Bestaat haar project niet
  meer, dan ontbreekt ook de oplossing en wordt "Pause" geweigerd (FR-069).
- **FR-049** Archiveren haalt een routine uit de groepen en stopt haar. Terugzetten, ook met "Undo", maakt haar
  gepauzeerd (`code`; reden niet vastgelegd).
- **FR-050** Verwijderen haalt de routine en al haar runs weg, na een bevestiging. De sessies blijven, en een lopende
  sessie stopt niet (`contract`, `code`).
- **FR-051** "Run now" verandert het schema, de volgende keer en de stand van de routine niet (`code`). Uitzondering:
  bestaat het project niet meer, dan mislukt de run en gaat de routine op "Needs attention" (FR-031). Op de pagina
  Routines staat het uit bij een gearchiveerde routine en bij een die aandacht nodig heeft; de server zelf weigert dan
  niet.
- **FR-052** Staat een routine op "Needs attention", dan staat de knop "Run now" in het detail op slot met "Choose
  another model first" (`ontwerp`). Live is dat te zien bij een verdwenen project, en daar past die tekst niet (BG-05).
- **FR-053** Wie wat mag (`contract` §7.4, `code`):
  - **a.** Maken, wijzigen, verwijderen en "Run now" vragen het token van de host, dus de desktop-app. Reden: wie alleen
    meekijkt, mag niets veranderen.
  - **b.** Lezen en een schema voorvertonen mag met een gewoon token.
  - **c.** Op een alleen-lezen apparaat weigert de server elke wijziging en "Run now" met "This computer is read-only."
- **FR-083** Het menu (···) van een routine heeft, in deze volgorde: "Run now", "Edit", "Pause" of "Resume", "Archive" of
  bij een gearchiveerde routine "Restore", en onder een scheidingslijn "Delete". "Pause" (bij een gepauzeerde routine
  "Resume") staat er in het detail altijd, behalve bij een gearchiveerde routine. Op de rij staat het alleen als de
  routine aandacht nodig heeft, omdat de schakelaar daar dan ontbreekt. "Run now" staat uit bij een gearchiveerde routine
  en bij een die aandacht nodig heeft (`code`).

### F. Systeemroutines

- **FR-054** Een systeemroutine heeft een vaste sleutel. BonzaiWork houdt haar opdracht, naam, project en leesbare
  teamkennis bij; schema, model en stand zijn van de gebruiker en blijven bij een bijwerking staan
  (`persoonlijke-agent-plan.md` §5, `S4`). Uitzondering: wijzigt de gebruiker het model van de agent in Settings › For
  you and Tasks, dan krijgen alle drie de rondes dat model, ook een ronde waarvoor hij op Routines een ander koos
  (`code`).
- **FR-055** De sleutels zijn `agent.ochtend`, `agent.tussendoor`, `agent.avond` en `brein.dromen`. De rondes staan in
  [agent-rondes](../agent-rondes/spec.md), dromen in [dromen](../dromen/spec.md).
- **FR-056** Een verwijderde systeemroutine komt terug zolang haar functie aan staat, met het standaardschema; een ronde
  van de agent krijgt daarbij het model uit de instellingen van de agent. Gaat de functie uit, dan gaan haar routines en
  runs weg (`code`).
- **FR-057** Een systeemroutine mag pas gemaakt worden als de bewaarde routines geladen zijn, omdat de eerste opslag
  anders de routines van de gebruiker overschrijft. Dromen houdt zich daaraan, de rondes van de agent niet (`code`;
  BG-07).
- **FR-058** Een systeemroutine is via de routes van de app niet te maken. In de app ziet ze eruit als een gewone routine
  (`code`). **[OPEN]** (`OV-05`)
- **FR-059** Het systeem weet welke sessies lopende runs van systeemroutines zijn, zodat alleen die sommige vragen mogen
  overslaan (`code`; welke, staat in [agent-rondes](../agent-rondes/spec.md)).

### G. Teamkennis per routine **[VLAG UIT]** (`bonzaiworkTeamKnowledge`)

FR-062 geldt ook met de vlag uit.

- **FR-060** Met de vlag aan kan een routine projecten noemen waarvan ze de teamkennis zonder klik mag lezen. BonzaiWork
  kijkt elke 1,5 seconde naar open vragen in haar eigen lopende runs, en staat alleen lezen en zoeken in de genoemde
  teamkennis toe, één keer per vraag, nooit "altijd" (`project-breinen-plan.md`, beslist op 30 oktober). Daarnaast geldt
  voor een run, zoals voor elke sessie, de leeslijst van het project ("Projects this project may consult without asking",
  zie [teamkennis](../teamkennis/spec.md)): die teamkennis is ook zonder klik te lezen als de routine haar niet noemt. De
  hint bij de keuze in de editor noemt die leeslijst niet (`code`).
- **FR-061** De editor toont de keuze alleen met de vlag aan en als er teamkennis is in een ander project. Het eigen
  project van de routine valt bij opslaan uit de lijst (`code`).
- **FR-062** Een run van een routine met bewaarde leesbare teamkennis of kennis van My agent wacht vóór de opdracht tot
  de hulpmiddelen daarvoor klaar zijn, hooguit 20 seconden, en gaat dan toch door. Reden: de engine verbindt ze per map
  pas na het eerste verzoek, en een routine is vaak de eerste sessie in een project. Dit geldt ook met de vlag uit,
  onder meer voor de routine van dromen, die My agent noemt (`code`).
- **FR-063** Met de vlag uit toont de app de keuze niet en antwoordt BonzaiWork nooit zelf. Een eerder bewaarde keuze
  blijft staan, ook bij het bewerken, en een run met zo'n keuze wacht nog steeds zoals in FR-062 (`code`).

### H. De lijst en het detail

- **FR-064** De adressen (`ui-v2.md`, `code`):
  - `#/routines` en `#/routines/<id>`: alle projecten, met de titel "Routines".
  - `#/p/<project>/routines` en `#/p/<project>/routines/<id>`: één project, binnen het tabblad "Updates", met de
    teruglink "Updates". Boven de lijst staat geen eigen titel: de kop van het project blijft staan, en "New routine"
    staat op de rij van de tabbladen. Het detail toont daar de naam van de routine als kop. De tekst "Routines in
    <project>" bestaat wel, maar is nergens te zien.
  - Is de eerste start nog niet gedaan, bijvoorbeeld omdat er geen project is, dan gaat `#/routines` naar `#/welkom`; zie
    [onboarding](../onboarding/spec.md).
- **FR-065** De pagina is te bereiken via het gebruikersmenu ("Routines", of "Routines (1 needs attention)" en "Routines
  (2 need attention)"), Settings › For you and Tasks ("Open routines", "Tasks your agent runs at set times, for all your
  projects"), het palet ("Go to routines") en "Updates". Ze staat niet in de zijbalk (`zijbalk-voor-jou`). De teller in
  het gebruikersmenu telt de routines die aandacht nodig hebben, mislukt of gemist zijn samen, in projecten die bestaan
  en niet gearchiveerd zijn (`code`). Anders dan op Voor jou tellen routines van My agent hier wel mee (FR-075 a).
- **FR-066** De groepen, op volgorde van het scherm; een routine staat in de eerste die past in de volgorde Attention,
  Missed, Paused, Today, Later:

  | Groep | Wanneer | Sortering |
  |---|---|---|
  | "Attention" | aandacht nodig, of aan en de laatste run mislukte | nieuwste eerst |
  | "Missed" | aan en de laatste run is gemist | nieuwste eerst |
  | "Today" | aan en de volgende keer is vandaag, op de klok van het apparaat | eerstvolgende eerst, dan naam |
  | "Later" | aan, de rest | eerstvolgende eerst, dan naam |
  | "Paused" | gepauzeerd | laatst gewijzigd eerst |

  Gearchiveerde routines staan in een ingeklapt "Archived (n)" onderaan (`ontwerp`).
- **FR-067** Wat er van een run te zien is; de eerste die past, telt (`R2`, `code`):

  | Situatie | Woord |
  |---|---|
  | de sessie wacht op de gebruiker | "Waiting for you" |
  | gemist | "Missed" |
  | mislukt | "Failed" |
  | gestopt | "Stopped" |
  | in de wachtrij (komt nu niet voor, BG-12) | "In the queue" |
  | de run of de sessie loopt | "Running" |
  | geslaagd, maar de sessie mislukte daarna | "Failed" |
  | anders | "Done" |

- **FR-068** Achter het woord staat een zin: de foutzin bij een mislukte run, anders de titel van de sessie. **[DEMO]**
  In de demo is het de laatste tekst van de sessie. Live blijft dat leeg, omdat elke geschiedenis lezen een verzoek per
  sessie zou kosten (`code`).
- **FR-069** De oplossing staat op de rij en op de kaart in het detail:
  - **a.** Bij gemist of mislukt "Run now" (`ontwerp`).
  - **b.** Bij "Needs attention" de modelkeuze "Choose another model", of "Connect Bonzai Key" als het project geen key
    of geen modellen heeft (`ontwerp`). **[DEMO]** Live komen die twee in de praktijk niet voor (BG-05, RG-33).
  - **c.** Bestaat het project niet meer, live de enige weg naar "Needs attention", dan staat er alleen de reden "This
    project no longer exists.", zonder knop en zonder projectnaam; het detail toont "—" bij "Project". "Pause" en
    "Archive" worden dan geweigerd met "Choose a project." Alleen "Edit" met een ander project of "Delete" helpt
    (`code`; RG-10).
- **FR-070** Het detail toont één blikvanger, de eerste die past: aandacht nodig, een wachtende sessie, een gemiste keer,
  een mislukte run, of een regel over de volgende keer. Draagt die "Run now", dan staat de knop niet ook in de kop
  (`ontwerp`).
- **FR-071** De lijst ververst elke 30 seconden, de runs van een open routine en de sessies erachter elke 15 seconden, en
  alles meteen na een handeling op de pagina (`code`).
- **FR-072** Meldingen na een handeling: "Routine created", "Routine saved", "Routine resumed", "Routine paused",
  "Routine archived" (met "Undo"), "Routine deleted" en "Started" (met "Open session"). Terugzetten uit het archief
  meldt "Project restored"; dat is een fout (BG-11).
- **FR-073** Kent de server de route voor routines niet (404, 405 of geen antwoord binnen 5 seconden bij het openen van
  de app), dan staat de functie op slot tot de app opnieuw laadt, en ontbreekt "Turn this into a routine" (`code`).
- **FR-084** Zo staan tijden in de app, op de klok van het apparaat en in 24 uur (`code`):

  | Waar | Vorm |
  |---|---|
  | een volgende keer op de rij, in het detail, op Voor jou en in Updates | "today 09:00", "tomorrow 09:00", anders "Tue 28 Oct 09:00" |
  | "Next up" in de editor | altijd "Tue 28 Oct 09:00" |
  | een gemiste keer op de pagina Routines, en elke run in het detail | "today at 09:00", "yesterday at 09:00", "tomorrow at 09:00", anders "Tue 28 Oct at 09:00" |
  | een run op de rij | relatief: "just now" (tot 45 seconden), "5 minutes ago", "3 hours ago", "yesterday", "3 days ago", vanaf 7 dagen "12 Oct", met het jaar erbij als dat een ander is |
  | de kaart van een routine op Voor jou | een relatieve tijd, zoals een run op de rij; bij gemist daarachter "The app was closed at 09:00", zonder dag |
  | de duur van een run | "8s", "1m 19s", "2h 5m"; een nul achteraan valt weg ("2h") |

  Van een run telt het einde, anders het begin, anders de geplande tijd.

### I. Routines op andere plekken

- **FR-074** Updates van een project toont in de zijkolom "Routines" de eerstvolgende routine die aan staat, met "Run
  now", en in de tijdlijn per routine alleen de laatste run: "Routine <naam>" met "Queued", "Running", "Done", "Failed",
  "Stopped" of "Skipped" (`ui-v2.md`, `code`). **[VLAG UIT]** Met `bonzaiworkTeamKnowledge` aan en teamkennis bij het
  project staat onder dit blok "Team knowledge" met de statusregel ervan (zie [teamkennis](../teamkennis/spec.md)).
- **FR-075** Routines op Voor jou (`contract` R1, `ontwerp`, `code`; bediening in [voor-jou](../voor-jou/spec.md)):
  - **a.** Per niet-gearchiveerde routine in een niet-gearchiveerd project staat er hooguit één kaart: aandacht nodig,
    mislukt of gemist, in die volgorde en na mislukte sessies. Routines van My agent (dromen, de rondes van de agent)
    krijgen op Voor jou geen kaart en tellen daar niet mee, ook niet in de teller van Voor jou in de zijbalk (BG-01 en
    `OV-01` van [voor-jou](../voor-jou/spec.md)). In de teller van het gebruikersmenu (FR-065) en in het palet (FR-077)
    staan ze wel.
  - **b.** Bij mislukt of gemist heeft de kaart "Run now" (ook Enter) en "Open routine".
  - **c.** Bij aandacht nodig heeft de kaart de modelkeuze "Choose another model" of de link "Connect Bonzai Key", en
    "Open routine", zonder "Run now"; Enter doet niets. **[DEMO]** Live komt deze kaart in de praktijk niet voor: die
    stand ontstaat daar alleen bij een verdwenen project, en routines van een verdwenen project laat de app weg uit Voor
    jou en uit de teller in het gebruikersmenu. Zo'n routine is te zien op de pagina Routines en in het palet
    (uitzondering: RG-33).
  - **d.** Staat er niets te wachten, dan noemt Voor jou de volgende routine: "Nothing is waiting for you · next routine
    <wanneer>".
  - **e.** Onder "Today" staat de volgende routine als er een is: de naam, "Next routine <wanneer>" en het project, met
    een link naar de routine. Bij d en e tellen routines van My agent wel mee, zoals dromen; bij e ontbreekt dan de naam
    van het project.
  - **f.** Dezelfde kaarten staan op de pagina van het project, tabblad "Sessions", onder "For you", met alleen wat in
    dat project wacht. Dat geldt ook voor My agent: daar staan de kaarten van zijn routines wel.
- **FR-076** De projectenlijst toont "<naam> · needs attention", "<naam> · failed" of "<naam> · missed", uit dezelfde
  lijst als de kaarten van FR-075; de eerste reden komt live dus in de praktijk niet voor (`code`).
- **FR-077** Het palet vindt routines op naam, opdracht en project, behalve gearchiveerde: hooguit 3 zonder zoektekst en
  8 met. Een routine die aandacht nodig heeft, mislukt of gemist is, ook een van My agent (FR-075 a), staat bij wat
  wacht (hooguit 5 zonder en 8 met zoektekst, samen met de rest die wacht) en dan niet nog eens bij de routines; daar is
  ze op naam, project en, als die er is, de zin van de fout te vinden, niet op opdracht. Bij een gemiste routine staat er
  geen zin. De rij zegt "Missed", "Failed", "Needs attention" of "Paused". "Run now" is de tweede actie, ook bij "Needs
  attention"; de server weigert dat niet (`code`).
- **FR-078** Een sessie van een routine heeft in de lijsten een herhaal-icoon ("Started by a routine"); in "While you
  were away" op Voor jou staat het icoon met het woord "routine". Session info toont "From routine", de naam als link,
  het schema, en "Pause" als de routine aan staat, anders "Paused". Pauzeren meldt daar "Routine paused" (`ontwerp`,
  `code`).

### J. Bewaren

- **FR-079** Routines en runs staan in één bestand, `routines.json`, in de map met de toestand van BonzaiWork: wat
  `BONZAIWORK_STATE_DIR` zegt, anders `~/.bonzaiwork`. De desktop-app zet die variabele op de map `bonzaiwork` in haar
  eigen gegevensmap (`contract` §7.4).
- **FR-080** Per routine blijven de laatste 50 runs bewaard; oudere vervallen. Hun sessies blijven (`code`).
- **FR-081** Opslaan gaat via een tijdelijk bestand dat daarna de plaats van het oude inneemt, en één opslag tegelijk.
  Alleen de gebruiker van de computer kan het bestand lezen (rechten `0600`) (`code`).
- **FR-082** Bij het lezen valt een routine zonder geldig schema, zonder id of zonder projectveld weg, en krijgt een
  onbekende stand de stand gepauzeerd. Of het project nog bestaat, wordt daarbij niet gecontroleerd (`code`; BG-08).

## 8. Niet-functionele eisen

| ID | Eis | Hoe het bewaakt wordt |
|---|---|---|
| **NFR-01** Lokaal | Geen verkeer naar de cloud van OpenWork (`E6`) en geen code uit `/ee` (`E7`). Plannen en bewaren gebeurt op het apparaat | Het pakket hangt alleen af van `@openwork/types` |
| **NFR-02** Op tijd | Een run start hooguit ongeveer 30 seconden na zijn tijd, met de app open en de computer wakker | Afgeleid van het ritme van 30 seconden; niet gemeten |
| **NFR-03** Nooit dubbel door traagheid | Een trage of hangende engine start dezelfde keer één keer | De vierde test van `routines.test.ts` |
| **NFR-04** Geen extra rechten | Een routine krijgt geen toestemming die een gewone sessie niet krijgt, behalve FR-059 en, **[VLAG UIT]** `bonzaiworkTeamKnowledge`, FR-060. De leeslijst van het project geldt voor een run net als voor een gewone sessie (FR-060) | De tweede test van `routines.test.ts`; `brains.e2e.ts` stap 7 |
| **NFR-05** Geen verlies bij schrijven | Atomair opslaan, één opslag tegelijk | Bewaren over een herstart: de eerste test. Een kapot bestand is niet beschermd (BG-06) |
| **NFR-06** Grenzen | Naam 120 tekens (app 80), opdracht 20.000 tekens, 50 runs per routine, 370 dagen vooruit, 3 voorbeelden in de app | Alleen de code; geen test op de grenzen |
| **NFR-07** Tijden | Verzoek aan de engine 60 seconden; wachten op de hulpmiddelen voor kennis (FR-062) 20 seconden; gemist na 10 minuten; run kwijt na 60 seconden; verzoek van de app aan de server 30 seconden | Waarden in de code |
| **NFR-08** Eén betekenis van tijd | De berekening van de app en van de server geven dezelfde keren | Elk heeft eigen tests; geen test vergelijkt ze (BG-10) |
| **NFR-09** Platformen | macOS, Windows en Linux | Windows **[NIET GEMETEN]**: opslaan met een virusscanner (`windows.md` W16) en tijdzones (W22) |
| **NFR-10** Toegankelijkheid | Een uitkomst is altijd een icoon met een woord, nooit alleen kleur. Schakelaar en menu dragen de naam van de routine ("<naam>: Pause", "<naam>: More"). Een fout hoort bij zijn veld | Reviewer `ontwerp-teksten-review`; geen geautomatiseerde test |
| **NFR-11** Teksten | Alle woorden staan in de tekstbestanden van de app, in het Engels; de server geeft codes (`V3-2`) | Copytests en reviewer |

## 9. Kernbegrippen en toestanden

| Begrip | Wat het vasthoudt |
|---|---|
| Routine | id, project, naam, opdracht, model (leeg: standaardmodel van het project), schema, stand, reden voor aandacht, volgende keer, projecten waarvan de teamkennis zonder klik te lezen is, sleutel als systeemroutine, gemaakt, gewijzigd |
| Run | id, routine, aanleiding (gepland of met de hand), status, reden van overslaan, sessie, geplande tijd, begin, einde, foutcode |
| Schema | soort, tijdzone, en per soort: moment; tijd; dagen en tijd; aantal uren, dagen, begin- en einduur |

**Toestanden van een routine**

| Van | Naar | Door |
|---|---|---|
| – | aan (`active`) | maken |
| aan | gepauzeerd (`inactive`) | pauzeren, of een eenmalige routine zonder volgende keer |
| gepauzeerd | aan | hervatten; plant vanaf nu |
| elke | aandacht nodig (`needs_attention`) | een start terwijl het project niet meer bestaat |
| aandacht nodig | aan | elke wijziging die slaagt en geen andere stand kiest |
| elke | gearchiveerd (`archived`) | archiveren |
| gearchiveerd | gepauzeerd | "Restore" of "Undo" |
| elke | weg | verwijderen, met alle runs |

**Toestanden van een run**

| Status | Betekenis | Volgende |
|---|---|---|
| `running` | De sessie is of wordt gestart, of wacht op de gebruiker | `succeeded`, `failed`, `cancelled` |
| `succeeded` | De beurt is klaar | – |
| `failed` | Niet gestart, mislukt of kwijt | – |
| `cancelled` | Gestopt door de gebruiker, of de app sloot | – |
| `skipped` | Gemist; ontstaat direct zo | – |
| `queued` | Staat in de typen, wordt nergens gemaakt (BG-12) | – |

## 10. Succescriteria

Voor deze specificatie zijn geen tests opnieuw gedraaid. De stand komt uit het lezen van de tests.

| ID | Criterium | Hoe gemeten | Stand op 25 december 2026 |
|---|---|---|---|
| **SC-01** | Een routine start op tijd een sessie met de juiste titel, opdracht, map en model | `routines.test.ts`, met een nagemaakte engine | Gedekt door een test. Een geplande run met een echt model: niet gemeten |
| **SC-02** | Een gemiste keer start niets en is te zien | `routines.test.ts`, `grouping.test.ts` | Gedekt door tests |
| **SC-03** | 09:00 blijft 09:00 na de overgang | `schedule.test.ts` van app en upstream | Gedekt in berekening; niet gemeten in een draaiende app |
| **SC-04** | Een trage engine start een keer niet dubbel | `routines.test.ts` | Gedekt door een test |
| **SC-05** | **[VLAG UIT]** Een routine leest zonder klik alleen teamkennis die ze noemt of die in de leeslijst van haar project staat (FR-060) | `brains.e2e.ts` stap 7, echte engine en nagemaakt model | Gedekt door een test voor wat de routine noemt; de leeslijst is in hetzelfde script getoetst met een gewone sessie, niet met een run. De functie staat uit in de eerste release |
| **SC-06** | Een gebruiker kan zelf een routine maken en een gemiste herstellen | Gebruikerstest | Niet gemeten |
| **SC-07** | Routines overleven een herstart en draaien op tijd op Windows | Lijst in `windows.md` | Niet gemeten |
| **SC-08** | Elke fout van een run is te begrijpen en te herstellen | Tests op de foutcodes en `needs_attention` | Niet gemeten: geen test |

## 11. Randgevallen

| ID | Situatie | Wat er gebeurt | Herkomst |
|---|---|---|---|
| RG-01 | De app opent binnen 10 minuten na de geplande tijd | De planner start de run, maar de server start zijn achtergrondwerk vóór de engine. De run eindigt daardoor waarschijnlijk als "This run could not start. Try again." | Afgeleid; **[OPEN]** (`OV-03`) |
| RG-02 | De computer sliep in plaats van dat de app dicht was | Meer dan 10 minuten te laat telt als gemist, met dezelfde tekst "The app was closed …" | `code` |
| RG-03 | Een routine is aan de beurt terwijl haar vorige run nog loopt of wacht | Er start een tweede run ernaast | `code`; **[OPEN]** (`OV-04`) |
| RG-04 | Twee keer snel op "Run now" op de pagina Routines | Twee runs: de knop gaat daar tijdens het starten niet uit. Op Voor jou en in Updates gaat hij wel uit | Afgeleid |
| RG-05 | Een eenmalige routine heeft gedraaid of is gemist | Ze staat onder "Paused". Een nieuwe datum opslaan zet haar niet aan; dat moet met de schakelaar | `code`; **[OPEN]** (`OV-02`) |
| RG-06 | Een eenmalige routine met een datum in het verleden wordt aangezet | De app zegt "Routine resumed", maar de server zet haar meteen weer uit | `code` |
| RG-07 | Een eenmalig schema met een andere tijdzone dan het apparaat | Datum en tijd gelden in de tijd van het apparaat; de gekozen zone verandert alleen de zin. "Next up" toont altijd de tijd van het apparaat, bij elk soort | `code` |
| RG-08 | Het gekozen model is van de key verdwenen | De editor en het detail zeggen "No longer available". Opslaan zonder keuze bewaart het oude model; de volgende runs mislukken dan waarschijnlijk opnieuw | `code`; de runs afgeleid; BG-05 |
| RG-09 | Een routine die mislukte, wordt gewijzigd | Ze blijft onder "Attention" of "Missed" tot de volgende run: de laatste run is niet veranderd | `code` |
| RG-10 | Het project van de routine bestaat niet meer | Elke wijziging die het project niet verandert, ook pauzeren of archiveren, wordt geweigerd met "Choose a project." Alleen verplaatsen of verwijderen kan | Afgeleid |
| RG-11 | De app sloot tijdens een run | De run staat op "Stopped", zonder de zin "Bonzai was closed during this run." De sessie kan half af zijn | `code` |
| RG-12 | De voorbereiding van een run (wachten op hulpmiddelen en de opdracht sturen) duurt samen langer dan 60 seconden | De run kan te vroeg als kwijt gelden | Afgeleid |
| RG-13 | De opdracht kwam niet aan of het verzoek liep vast | De sessie bestaat al en blijft staan; "Open session" werkt | `code` |
| RG-14 | De gebruiker verwijdert een routine tijdens een run | De sessie loopt door; de run is weg | `code` |
| RG-15 | "Run now" op Voor jou, in Updates of in het palet, en de start mislukt | Daar zegt de app toch "Started"; alleen de pagina Routines toont de fout | `code`; **[OPEN]** (`OV-07`) |
| RG-16 | "Run now" duurt langer dan 30 seconden om te antwoorden | De app geeft een fout, terwijl de run op de server doorgaat en later in de lijst staat | Afgeleid |
| RG-17 | Een gepauzeerde of afgelopen eenmalige routine met een gemiste of mislukte laatste run | Op Routines staat ze onder "Paused" zonder "Run now", maar op Voor jou en in de teller van het menu blijft ze staan tot een nieuwe run, archiveren of verwijderen | Afgeleid; **[OPEN]** (`OV-01`) |
| RG-18 | De sessie van een run wacht, en de routine draait morgen weer | De regel zegt "Waiting for you", maar de routine staat gewoon onder "Later", niet onder "Attention" | `code` |
| RG-19 | De sessie van een run staat niet in de opgehaalde lijst (op `#/routines` de 60 nieuwste, in een project de eerste pagina) | De regel toont alleen het woord van de run, zonder zin; "Waiting for you" is dan niet te zien | `code` |
| RG-20 | Opslaan op schijf mislukt | De app meldt succes; de wijziging is na een herstart weg. Het staat alleen in het log | `code` |
| RG-21 | `routines.json` is geen geldige JSON | De planner start niet en de lijst is leeg. De eerste wijziging overschrijft het bestand. Tot de app opnieuw start, draait er niets op schema, ook geen nieuwe routine, wordt het einde van een run met de hand niet vastgelegd, en wordt de routine van dromen niet bijgehouden | Afgeleid; BG-06 |
| RG-22 | Een alleen-lezen apparaat | Wijzigen en "Run now" worden geweigerd, maar de planner zelf start geplande runs gewoon | Afgeleid; **[OPEN]** (`OV-06`) |
| RG-23 | Een project wordt gearchiveerd | Zijn routines draaien door. Voor jou toont er geen kaarten van, maar noemt ze wel als volgende routine; op Routines staan ze gewoon | `code`; **[OPEN]** (`OV-10`) |
| RG-24 | Een naam of opdracht met alleen spaties | Telt als leeg | `code` |
| RG-25 | Alleen een systeemroutine in de lijst | De lijst is niet leeg, dus de starters zijn niet te zien | `code` |
| RG-26 | De gebruiker wijzigt naam of opdracht van een systeemroutine | Opslaan lukt, en BonzaiWork zet het later terug: bij dromen snel, bij de rondes pas als hun opdracht of leesbare teamkennis verandert, een instelling van de agent wordt bewaard, een verwijderde ronde terugkomt, of de app herstart | Afgeleid; **[OPEN]** (`OV-05`) |
| RG-27 | Het detail van een routine is open en de lijst kan niet geladen worden, of de server kent de route niet | De pagina zegt "This routine no longer exists", hoewel de routine er nog kan zijn. De lijst zelf toont in die gevallen wel de fout of het slot | Afgeleid |
| RG-28 | De editor staat open vanuit "Turn this into a routine" en het scherm van de sessie verandert, bijvoorbeeld door een antwoord dat binnenkomt | Alle velden springen terug naar het bericht en de standaardwaarden; wat de gebruiker wijzigde, is weg. Op de pagina Routines gebeurt dit niet | Afgeleid; fout in de code |
| RG-29 | Een routine op "Default model" in een project zonder bewaard standaardmodel | De app toont "Default model (<startmodel>)", maar de server geeft geen model mee en de engine kiest. De naam kan dus onjuist zijn | `code`; BG-06 van [modellen](../modellen/spec.md) |
| RG-30 | De runs van een routine laden niet | Onder "Results" staat "This routine has not run yet", zonder fout en zonder "Retry" | `code` |
| RG-31 | De lijst van routines laadt niet, of de server kent de route niet, op andere plekken | De zijkolom van Updates toont de foutzin met "Retry", of bij een ontbrekende route het slot met de tekst van US-3 scenario 8. Voor jou zegt niets over de fout: er zijn dan geen routinekaarten en er is geen volgende routine | `code` |
| RG-32 | Session info opent terwijl de routine nog niet geladen of verwijderd is | Er staat alleen de link "Started by a routine", zonder schema en zonder "Pause" | `code` |
| RG-33 | Een weggehaald project komt terug in dezelfde map, nadat een routine ervan op "Needs attention" ging | Het project krijgt hetzelfde id, dus de routine hoort er weer bij, maar ze blijft op "Needs attention" met "This project no longer exists." Nu staan de modelkeuze of "Connect Bonzai Key" en de kaart op Voor jou er live wel. Elke wijziging die slaagt, zet haar weer aan | Afgeleid |
| RG-34 | De gebruiker bewerkt een eenmalige routine waarvan het moment voorbij is | Opslaan lukt pas na het kiezen van een nieuw moment in de toekomst, ook als alleen de naam of de opdracht verandert | `code` |

## 12. Bekende grenzen

| ID | Grens | Gevolg | Stand |
|---|---|---|---|
| BG-01 | Routines draaien alleen met de app open | Een dichte laptop om 09:00 is een gemiste keer | Bewust (`contract` §5.6) |
| BG-02 | Geen systeemmelding | De gebruiker ziet een resultaat of fout pas in de app | Niet gebouwd |
| BG-03 | Geen nieuwe poging na een korte storing | Die keer is verloren tot iemand op "Run now" klikt | Volgt uit `R1`; voor storingen niet apart besloten |
| BG-04 | Geen maandschema | "Prepare month-end close" draait elke vrijdag | Reden niet vastgelegd |
| BG-05 | Een verdwenen model of een geweigerde key zet een routine niet op "Needs attention" | Ze mislukt elke keer opnieuw, vaak zonder reden in de regel. De modelkeuze en "Connect Bonzai Key" zijn in de praktijk alleen in de demo te zien (RG-33). "Choose another model first" is live wel te zien, bij een verdwenen project, en daar past die tekst niet | **[OPEN]** (`OV-08`) |
| BG-06 | Een kapot `routines.json` heeft geen reservekopie en geen melding | De eerste wijziging daarna wist alle routines definitief | Fout in de code; **[OPEN]** (`OV-09`) |
| BG-07 | De rondes van de agent wachten niet tot de routines geladen zijn | In theorie kan bij het starten een bestand zonder de eigen routines geschreven worden. Niet nagebootst | Afgeleid; **[OPEN]** (`OV-09`) |
| BG-08 | Een project verwijderen laat zijn routines staan | Bij hun volgende keer komen ze op de pagina Routines onder "Attention", zonder kaart op Voor jou en zonder oplossing op de rij (FR-069), terwijl de bevestiging bij het project zegt "You will no longer see this project’s sessions and routines here." | **[OPEN]** (`OV-10`) |
| BG-09 | De app weet na herladen alleen van de laatste run per routine welke sessie erbij hoort | Oudere sessies van een routine hebben geen icoon en geen "From routine" | Bekend (`ui-ux-overhaul-stand.md`) |
| BG-10 | De regels voor tijd bestaan twee keer, in de app en op de server | Gaan ze uit elkaar lopen, dan toont de app andere tijden dan de server draait | Gevolg van FR-017; geen test vergelijkt ze |
| BG-11 | Terugzetten uit het archief zegt "Project restored" | Verkeerd woord: het gaat om een routine | Fout in de tekst |
| BG-12 | De status "In the queue" en de aanleiding "Caught up" bestaan in typen en teksten, maar komen nooit voor | Geen; niet overnemen zonder reden | Overblijfsel van het schema van OpenWork |
| BG-13 | Updates toont per routine alleen de laatste run | Het is geen volledige geschiedenis; die staat onder "Results" | `code` |
| BG-14 | De namen van de systeemroutines zijn Nederlands | "Agent: ochtend" staat in een Engelse app | Reden niet vastgelegd |

## 13. Waar de bronnen elkaar tegenspreken, en wat deze specificatie aanhoudt

| # | Wat de bronnen zeggen | Deze specificatie houdt aan |
|---|---|---|
| K1 | `AGENTS.md` wil zichtbaar gedrag achter een schakelaar | Routines hebben er geen. De app kijkt alleen of de server de route kent (FR-073). Reden niet vastgelegd |
| K2 | `contract` §5.6 noemt "key ongeldig, model weg" als aandacht nodig, en de schermen zijn daarop gebouwd | Alleen een verdwenen project (FR-031, BG-05) |
| K3 | `contract` §5.6 markeert bijna alles als nog te bouwen, en de README van de app zegt dat routines tot dan op slot staan; `contract` §7.4 zegt gebouwd | Gebouwd, op de melding en het voorstellen na |
| K4 | `contract` §7.4 toont een routine zonder systeemsleutel en een run zonder geplande tijd | Beide bestaan (§9) |
| K5 | `contract` §5.6 laat de editor de voorvertoning en de zinnen van OpenWork gebruiken | De app heeft een eigen berekening en eigen zinnen (FR-017, FR-018). De route voor voorvertoning bestaat (5 keren), maar de app gebruikt hem niet |
| K6 | `contract` §8 stelt R1 en R2 nog als open vraag | R1 is beantwoord in `contract` §7.4, de README van de app en de code; R2 alleen in de README en de code (`OV-11`) |
| K7 | `R1` zegt dat niets wordt ingehaald; `S4` laat dromen een gemiste nacht inhalen | Allebei: dromen is de uitzondering, omdat een droom alles sinds de vorige dekt |
| K8 | `R1` tegenover de planner, die een keer tot 10 minuten te laat nog start | De code (FR-007). De grens van 10 minuten staat in geen document |
| K9 | `architectuur/routines.md`, het ontwerp en de README noemen "Nu uitvoeren" en andere Nederlandse teksten | De app is Engels (`V3-2`): "Run now" |
| K10 | `ui-v2.md` en oudere plannen kennen een eigen tabblad Routines, of een plek in de zijbalk | De lijst staat in "Updates" en in het gebruikersmenu (FR-064, FR-065) |
| K11 | De demo bewaart een schema met een eindtijd die niet na de begintijd ligt | Live weigert de server het (US-2, scenario 11) |
| K12 | Een opmerking bij de editor zegt dat de focus bij een fout naar het eerste foute veld gaat | Alleen bij de opdracht en de naam (FR-040) |
| K13 | De demo doet sommige dingen anders dan de server | De server geldt. De demo kijkt elke 15 seconden, toont de laatste in plaats van de eerste gemiste keer en kent geen grens van 10 minuten, zet een Nederlandse datum achter de titel van een sessie, pauzeert een eenmalige routine niet, en verwijdert routines met hun project |
| K14 | `project-breinen-plan.md` beschrijft meegeleverde routines voor kennis en een keuze die altijd zichtbaar is | De routines zijn weggehaald (§4); de keuze staat achter de vlag voor teamkennis (FR-061) |
| K15 | Een gemiste keer heet op Routines "Missed" en in de tijdlijn van Updates "Skipped" | Beide staan zo in de app (FR-067, FR-074); geen besluit kiest het woord |

## 14. Open vragen

- **OV-01** Hoort een gepauzeerde of afgelopen eenmalige routine met een gemiste of mislukte run op Voor jou (RG-17)? En
  moet zo'n kaart weg te klikken zijn?
- **OV-02** Moet een eenmalige routine met een nieuwe datum vanzelf weer aan gaan (RG-05)?
- **OV-03** Moet een keer van vlak vóór het openen wachten tot de engine er is (RG-01)? Anders heeft de grens van
  10 minuten bij het openen geen nut.
- **OV-04** Mag dezelfde routine twee keer tegelijk lopen, bijvoorbeeld als de vorige run nog op toestemming wacht
  (FR-009, RG-03)?
- **OV-05** Moet de app systeemroutines herkenbaar maken, en naam, opdracht en verwijderen daar afsluiten (FR-058,
  RG-26)?
- **OV-06** Moet een alleen-lezen apparaat geplande runs starten (RG-22)?
- **OV-07** Moet elke plek met "Run now" een mislukte start melden (RG-15)? Het ontwerp vraagt dat een knop zijn belofte
  houdt; alleen de pagina Routines doet het.
- **OV-08** Moet een verdwenen model of een ontbrekende of geweigerde key "Needs attention" geven, zoals het contract en
  de schermen veronderstellen (BG-05)?
- **OV-09** Hoe beschermt BonzaiWork `routines.json`: een kapot bestand opzij zetten en melden, en systeemroutines pas
  maken na het laden (BG-06, BG-07)?
- **OV-10** Wat gebeurt er met de routines van een verwijderd of gearchiveerd project (BG-08, RG-23)?
- **OV-11** Horen `R1` en `R2`, met hun reden, als besluit in de kennisbank?
- **OV-12** Moet er een releaseschakelaar voor routines komen (K1)?

## Bijlage A. Herkomst: besluiten per eis

Besluitbestanden staan in `docs/bonzaiwork/kennisbank/knowledge/besluiten/`, tenzij er een ander document staat.

| Besluit | Id | Eisen |
|---|---|---|
| `frontend-contract.md` §7.4 en §8, `apps/bonzaiwork/README.md` "Open beslissingen" | R1 | D-3, US-4, FR-005, FR-010, FR-075; K6, K8 |
| `frontend-contract.md` §8 (als vraag), `apps/bonzaiwork/README.md` "Open beslissingen" | R2 | D-4, US-5, FR-027, FR-067; K6 |
| `frontend-contract.md` §5.6 | – | FR-001, FR-012, FR-019; §4 |
| `eisen/harde-eisen.md` (in de kennisbank) | E6, E7 | FR-001, NFR-01 |
| [`functies/voorkeursmodellen`](../../kennisbank/knowledge/besluiten/functies/voorkeursmodellen.md) | M1 | US-1, FR-023, FR-047 |
| [`functies/app-in-het-engels`](../../kennisbank/knowledge/besluiten/functies/app-in-het-engels.md) | V3-2 | FR-018, FR-030, NFR-11; K9 |
| [`functies/zijbalk-voor-jou`](../../kennisbank/knowledge/besluiten/functies/zijbalk-voor-jou.md) | – | FR-065; K10 |
| [`breinen/dromen`](../../kennisbank/knowledge/besluiten/breinen/dromen.md) | S4 | US-11, FR-010, FR-054; K7 |
| [`breinen/delen-op-verzoek`](../../kennisbank/knowledge/besluiten/breinen/delen-op-verzoek.md) | V0 | §4 (weggehaalde routines); K14 |
| `project-breinen-plan.md`, beslist op 30 oktober | – | US-13, FR-060 |
| `persoonlijke-agent-plan.md` §5 | – | US-11, FR-054 |
| `ui-ux-overhaul.md` §8 | – | FR-032, FR-034, FR-040, FR-046 tot en met FR-048, FR-066, FR-069, FR-070 |
| `ui-v2.md` en [`platform/ui-v2-volledige-vervanging`](../../kennisbank/knowledge/besluiten/platform/ui-v2-volledige-vervanging.md) | – | FR-064, FR-074 |
| `specs/project-chat-root/spec.md` | OV-1, OV-5 | FR-021 |

**Vervangen, alleen als achtergrond:** de zijbalk met een eigen plek voor Routines en het eigen tabblad Routines
(`ui-ux-overhaul.md`, vervangen door `ui-v2.md`).
