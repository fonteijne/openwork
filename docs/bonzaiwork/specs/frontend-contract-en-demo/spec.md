# Het contract tussen app en backend, en de demo: specificatie

Hoe elk scherm van de app met één contract praat, hoe de echte app en de demo dat elk invullen, en wat de gebruiker ziet
als iets niet kan, nog start of mislukt. Hoe het gebouwd is, staat in [plan.md](plan.md).

| | |
|---|---|
| **Status** | Gebouwd. Teamkennis, eigen online opslag en persoonlijke connecties staan in de echte app achter schakelaars die standaard uit staan; de demo zet ze aan. Verbruik, zoeken in berichten, opnames, leden en samen in een project werken staan in de echte app op slot. |
| **Peildatum** | 25 december 2026. De code is gelezen op commit `986ab2457`. |
| **Bronnen** | [`frontend-contract.md`](../../frontend-contract.md) (het vroege contract, op onderdelen verouderd), [`ontbrekende-server-routes.md`](../../ontbrekende-server-routes.md), [`ui-v2.md`](../../ui-v2.md) (V2-6), [`ui-v3.md`](../../ui-v3.md) (V3-2, V3-5, "Fouten"), [`architectuur/ui-app.md`](../../kennisbank/knowledge/architectuur/ui-app.md), [de afwijkingen](../../to-do/delen-op-verzoek-afwijkingen.md) het [contract van fase 6](../../to-do/delen-op-verzoek-fase6/contract.md), de [besluiten](../../to-do/delen-op-verzoek-fase7/besluiten.md) en de [werklijst](../../to-do/delen-op-verzoek-fase7/werklijst.md) van fase 7, `apps/bonzaiwork/README.md` |
| **Besluiten** | in de kennisbank, zie bijlage A |
| **Grenst aan** | [chat](../chat/spec.md): de client van de engine, de gebeurtenisstroom en het sessiescherm. [releaseschakelaars](../releaseschakelaars/spec.md): welke functie wanneer aan gaat. [desktop-en-verpakking](../desktop-en-verpakking/spec.md): de desktop-app die de lokale server start. [engine-en-toegang](../engine-en-toegang/spec.md): de engine en wat de AI mag. [litellm-en-keys](../litellm-en-keys/spec.md): de Bonzai Key. [ontwerpsysteem-en-teksten](../ontwerpsysteem-en-teksten/spec.md): hoe een slot of fout eruitziet. [app-shell](../app-shell/spec.md): het venster, het starten en de badge in de zijbalk. [mobiele-app](../mobiele-app/spec.md) **[VOORSTEL]**: hetzelfde contract op de telefoon. Wat één functie doet, staat bij die functie |
| **Beslist door** | de eigenaar van BonzaiWork |

## Hoe je dit leest

- Dit is een specificatie volgens spec-driven development. `spec.md` zegt wat het product doet en waarom, `plan.md` hoe
  het gebouwd is. Een volgende ronde begint hier: eerst de specificatie, dan het plan, dan de code.
- De specificatie beschrijft wat er nu is, niet wat er moet komen. Waar een document en de code verschillen, volgt ze de
  code en noemt ze het verschil in §13. Gedrag dat zwak of fout lijkt, staat er zoals het is, met een bekende grens (§12)
  of een open vraag (§14).
- Teksten van de app staan in het Engels tussen aanhalingstekens, zoals de app ze toont. Wat de nagespeelde AI in de demo
  zegt, is Nederlands.
- Nummers: `US` gebruikersverhaal, `FR` functionele eis, `NFR` niet-functionele eis, `SC` succescriterium, `RG`
  randgeval, `BG` bekende grens, `K` tegenspraak, `OV` open vraag.
- Tussen haakjes staat waar een eis vandaan komt: een besluit uit bijlage A (`eigen-ui`, `V2-6`, `V3-2`), een nummer uit
  de werklijst van fase 7 (`A60`), een afwijking (`G94`), of `code` als alleen de code het zegt.
- "Afgeleid" betekent: de code laat het zien, maar geen test of document zegt het. Voor deze specificatie is de app niet
  gestart en zijn er geen tests gedraaid.
- Dit onderwerp gaat over een contract. Daarom staan er meer codes in dan in andere specificaties: een foutcode is hier
  wat de server en de app afspreken. De routes en methoden zelf staan in het plan.
- Merktekens in deze specificatie:
  - **[DEMO]** werkt alleen in de demo;
  - **[OP SLOT]** zichtbaar, maar op slot;
  - **[VLAG UIT]** gebouwd, achter een schakelaar die standaard uit staat;
  - **[VOORSTEL]** niet gebouwd;
  - **[OPEN]** de eigenaar moet nog beslissen;
  - **[NIET GEMETEN]** niet getest met het echte systeem.

## 1. In het kort

BonzaiWork is een app met een lokale server op dezelfde computer. De schermen van de app praten niet zelf met die server.
Ze praten met één contract: een vaste lijst van dingen die een scherm kan vragen (geef de projecten, verstuur dit bericht,
wat wacht er op mij) en van antwoorden en fouten die terug kunnen komen.

Dat contract heeft twee uitvoeringen:

- **live**, de echte app. Zij praat met de lokale server en met de engine (OpenCode v2) die daarachter draait;
- **de demo**, die helemaal in de browser draait. Zij heeft voorbeeldgegevens en een nagespeelde AI. Er gaat niets naar
  een server.

De app kiest bij het openen zelf welke van de twee ze gebruikt. In de desktop-app is dat altijd live. In een gewone
browser is het de demo. De schermen zijn in beide gevallen dezelfde.

Bij de start vraagt de app aan de server wat hij kan. Kan de server iets niet, dan zegt de app dat eerlijk: de functie
staat zichtbaar op slot met de reden, of ze is er niet. De echte app toont nooit voorbeeldgegevens en doet nooit alsof iets
gelukt is.

Gaat er iets mis, dan geeft de server een code. De app heeft bij elke bekende code één eigen zin, die zegt wat er gebeurde
en wat de gebruiker kan doen. Start de engine nog, dan wacht de app zelf even in plaats van een fout te tonen.

Een paar gegevens hebben nog geen plek op de server: de kleur, het icoon, de klant en de links van een project, en wat
vastgemaakt of gearchiveerd is. Die staan op dit ene apparaat, in de opslag van de app.

De demo start gevuld met acht projecten en zeventien sessies. Met schakelaars in het adres zet een bouwer of tester een
zeldzame toestand neer, zoals een conflict of een server die zich anders meldt. "Restart demo" zet de voorbeelden terug.

## 2. Waarom

**Het probleem.** BonzaiWork is gebouwd op OpenWork, dat zelf ook een app heeft. Die app verandert erg vaak: ongeveer
1.350 gewijzigde bestanden in dertig dagen (gemeten bij het besluit). Wie daarop bouwt, moet steeds repareren, en krijgt
code voor cloud, analyse en telemetrie mee die BonzaiWork niet wil (`eigen-ui`).

Daarnaast lopen de schermen soms voor op de server. De ontwerpen tonen functies waarvoor nog geen route bestaat. Zonder
afspraak ontstaan dan schermen die doen alsof (`live-doet-niet-alsof`).

En er zijn twee groepen die de app willen zien zonder installatie, server of Bonzai Key: wie eraan bouwt, en wie het
product wil bekijken of beoordelen.

**Voor wie.** Voor de gebruiker, die moet begrijpen wat er gebeurt en nooit een technische fout mag krijgen. Voor bouwers,
die een scherm moeten kunnen maken en testen zonder een echte server. Voor kijkers en testers, die de demo gebruiken.

**De regels waar de rest uit volgt:**

1. **Eén contract.** Een scherm weet niet of het met de echte server of met de demo praat. Zo kan een scherm in de demo
   gebouwd en getest worden en daarna echt werken.
2. **Live doet nooit alsof.** Wat de server niet kan, staat op slot met de reden, of geeft eerlijk leeg terug. Nooit
   voorbeeldgegevens in de echte app (`V2-6`).
3. **De demo doet wat de server doet.** Dezelfde codes, dezelfde zinnen, dezelfde grenzen (fase 6, D1). Anders bewijst een
   scherm in de demo niets.
4. **De server geeft codes, de app geeft zinnen.** De app is Engels en de server niet overal; bovendien weet de app waar de
   gebruiker de oplossing vindt (`B1.1`, `V3-2`).
5. **Uit is uit, ook achter de schermen.** Staat een functie uit, dan vraagt de app er ook niets over en toont ze niets uit
   een oude lijst. Een schakelaar die alleen een knop verbergt, is geen schakelaar (`code`; zie
   [teamkennis](../teamkennis/spec.md) en [releaseschakelaars](../releaseschakelaars/spec.md)).
6. **De demo noemt geen personen of organisaties.** De repository is openbaar, en de controle voor de push beoordeelt elke
   toegevoegde regel. Ook een verzonnen naam is een naam die iemand moet beoordelen (`demo-zonder-namen`).

## 3. Begrippen

| Begrip | In de app | In code en docs | Betekenis |
|---|---|---|---|
| Het contract | - | de interface `Backend` | alles wat een scherm kan vragen, met de vormen van de antwoorden en de fouten |
| Uitvoering | - | backend, `mode` | een van de twee invullingen van het contract: live of demo |
| Live | de app zelf | `live`, live-backend | de uitvoering die met de lokale server en de engine praat |
| De demo | "Demo" | `demo`, demo-backend | de uitvoering in de browser, met voorbeelden |
| De lokale server | "the local server" | OpenWork-server, host | de server op dezelfde computer; staat daar ook als "Bonzai" |
| De engine | "Bonzai", "The AI service" | OpenCode v2, `opencode2` | het programma dat de sessies draait |
| Mogelijkheid | niets, een slot of een functie | capability, `Capabilities` | wat deze app met deze server kan: aan, uit, of "alleen op dit apparaat" |
| Startvraag | - | probe | de vraag bij de start of een route bestaat |
| Slot | een slotje met een reden | [OP SLOT], lock | een functie die zichtbaar is maar hier niet kan |
| Run mode | "What your agent may do" | `runMode`: `default`, `approve`, `run-everything` | hoeveel de AI zonder vragen mag |
| Foutcode | - | `code` | het vaste woord waarmee de server of de app zegt wat er misging |
| Technische zin | "Technical details" bij My agent en teamkennis | `detail`, en `error` in de stand van My agent of teamkennis | de zin van de server zelf; niet voor de gewone gebruiker bedoeld (FR-053) |
| Token | - | owner-, client- en host-token | waarmee de app zich bij de lokale server meldt; het host-token mag de computer wijzigen |
| Gegevens op dit apparaat | - | `ProjectMeta`, `localStorage` | wat de app zelf bewaart omdat de server er geen plek voor heeft |
| Verversen | - | querylaag, peilen | een lijst opnieuw vragen zonder dat de gebruiker iets doet |
| Demoschakelaar | - | schakelaar in het adres | een woord in het adres van de demo dat een toestand neerzet |
| Gezaaide gegevens | "sample projects, sessions and routines" | seed | de voorbeelden waarmee de demo begint |

**Woorden met meer dan één betekenis:**

- **Delen.** In het contract heet het synchroniseren van My agent ook "share". Dat stuurt niets naar het team. Delen met
  het team loopt via deelvoorstellen; zie [teamkennis](../teamkennis/spec.md).
- **Schakelaar.** Een releaseschakelaar zet een functie van de echte app aan of uit. Een demoschakelaar zet alleen in de
  demo een toestand neer. Deze specificatie zegt er steeds bij welke bedoeld is.
- **Bonzai.** In zinnen van de app staat "Bonzai" voor het product, voor de engine en voor de app die je sluit en opent.
- **Connectie.** In dit hoofdstuk nooit de verbinding met de lokale server; dat heet hier "verbinding". Een connectie is
  een koppeling van de AI met een ander systeem ([connecties](../connecties/spec.md)).

## 4. Doelen en wat er bewust niet is

- **D-1** Elk scherm werkt zonder wijziging op de echte server en in de demo.
- **D-2** De gebruiker ziet altijd of iets kan, en zo niet, waarom niet.
- **D-3** Elke fout is één begrijpelijke zin met een volgende stap.
- **D-4** Een server of engine die nog start, geeft geen foutmelding zolang wachten zin heeft.
- **D-5** Een functie die uit staat, is nergens te zien, ook niet uit een oude lijst.
- **D-6** Lijsten zijn vanzelf bij, zonder dat de gebruiker ververst.
- **D-7** Iedereen kan het hele product bekijken zonder installatie, server of Bonzai Key.
- **D-8** Een bouwer kan elke zeldzame toestand op het scherm zetten.

**Bewust niet gebouwd**

- **Code van de app van OpenWork hergebruiken.** Een scherm daaruit overnemen sleepte 499 bestanden mee, waaronder 45 van de
  cloudkant van OpenWork, en ook analyse en telemetrie. Alleen de losse clients overnemen is geprobeerd en losgelaten,
  omdat ook die vaak veranderen. De prijs: BonzaiWork onderhoudt zijn eigen clients (`eigen-ui`).
- **Terugvallen van live op de demo.** Lukt live niet, dan ziet de gebruiker een fout. Voorbeelden tonen als het echte
  werk onbereikbaar is, zou doen alsof zijn (regel 2; afgeleid uit de code).
- **Voorbeeldgegevens in de echte app** voor functies zonder route (`V2-6`).
- **Praten met de oude engine (v1).** De app gebruikt alleen v2 (`alleen-engine-v2`). Zie FR-039 en BG-16.
- **Verzonnen namen in de demo.** Zie regel 6 (`demo-zonder-namen`).
- **Opnames, leden en samen werken aanzetten in de demo.** Dat stond eerst wel aan. De demo volgt nu de echte app
  (`C3`, `A69`, `P46`).
- **Een instelling voor de standaardmap.** Zij telde alleen bij de eerste start, maar beloofde meer (`A20`).
- **Oude demogegevens omzetten.** Verandert de vorm, dan begint de demo opnieuw (`G37`).
- **Een voorstel voor naam en e-mail uit git** (`C6`).

## 5. Wie ermee te maken heeft

| Rol | Wat hij doet |
|---|---|
| De gebruiker | gebruikt de schermen; ziet een slot, een zin bij een fout, of dat Bonzai nog start |
| De kijker of tester | opent de demo in een browser, zonder installatie of key |
| De bouwer | maakt schermen tegen het contract, gebruikt de demoschakelaars en de ontwikkelverbinding met een echte server |
| De beheerder | zet de releaseschakelaars; geeft de Bonzai Key; bepaalt de voorgestelde connecties in de build |
| De app | kiest de uitvoering, vraagt wat de server kan, wacht, ververst, vertaalt codes naar zinnen |
| De lokale server | antwoordt met gegevens, codes en mogelijkheden; bewaart alles behalve wat in FR-063 staat |
| De engine | draait de sessies; heeft gelijk als de app iets anders denkt |
| De nagespeelde AI | antwoordt in de demo met vaste plannen |

## 6. Gebruikersverhalen en acceptatiescenario's

### US-1 De app kiest zelf tussen echt en demo (P1)

De gebruiker opent de desktop-app en werkt met zijn eigen bestanden. Een kijker opent dezelfde app in een browser en ziet
de demo. Geen van beiden hoeft iets te kiezen.

**Waarom P1.** Kiest de app verkeerd, dan ziet een gebruiker voorbeelden in plaats van zijn werk, of een kijker een fout.

**Los te toetsen.** Open de desktop-app, open de ontwikkelbuild in een browser zonder adresdelen, en open een gewone build
in een browser met een serveradres erbij. Er is geen eigen test voor de keuze.

1. **Gegeven** de desktop-app, **wanneer** zij opent, **dan** praat zij met de lokale server en is er nergens een badge
   "Demo".
2. **Gegeven** een browser zonder desktop-app, **wanneer** iemand de app opent, **dan** start de demo, met de badge "Demo".
3. **Gegeven** een gewone build in een browser, **wanneer** het adres een server en een token noemt, **dan** start toch de
   demo.
4. **Gegeven** de desktop-app en een lokale server die niet start, **wanneer** de app ongeveer tien seconden heeft gezocht
   en de server één keer heeft laten herstarten, **dan** toont de pagina "The local server is not reachable. Check that
   Bonzai is still running." en geen voorbeelden.
5. **Gegeven** een app die de status van de server niet kan lezen, **wanneer** zij opent, **dan** staat er "The local server
   is not responding", met de reden en de knop "Retry".
6. **Gegeven** dat scherm, **wanneer** de gebruiker "Retry" kiest en de server antwoordt, **dan** gaat de app verder zonder
   opnieuw te openen.

### US-2 Wat hier niet kan, staat eerlijk op slot (P1)

De gebruiker ziet een functie die zijn versie nog niet heeft, met een slot en de reden. Hij hoeft niet te raden.

**Waarom P1.** Dit is de belofte "live doet nooit alsof". Zonder haar kan de gebruiker geen enkel scherm vertrouwen.

**Los te toetsen.** De tests van de live-extra's en van de live-backend; met de hand: open Recordings en het verbruik van
een project in de echte app.

1. **Gegeven** de echte app, **wanneer** de gebruiker de pagina met opnames opent, **dan** staat er "Recording is not
   available in this version yet. Ask your administrator when it will be available." en geen voorbeeldopname.
2. **Gegeven** een server zonder routines, **wanneer** de gebruiker Routines opent, **dan** staat er "Routines will be
   available once the planner is in this version of the app".
3. **Gegeven** de echte app, **wanneer** de gebruiker het verbruik van een project bekijkt, **dan** staat er "Per-project
   usage will be available once the app can retrieve it from the Bonzai Key" en geen bedrag.
4. **Gegeven** een aanroep die om het slot heen gaat, **wanneer** de app toch om die functie vraagt, **dan** komt er "This
   is not available in this version of Bonzai yet." en verandert er niets.
5. **Gegeven** een server zonder My agent, **wanneer** de gebruiker een project wil maken, **dan** ontstaat er geen project
   en ook geen map.
6. **Gegeven** een project in de echte app, **wanneer** iets een andere zichtbaarheid meestuurt, **dan** blijft het project
   privé. Er komt geen melding (BG-03).

### US-3 Een fout is één begrijpelijke zin (P1)

Er gaat iets mis. De gebruiker leest in gewone woorden wat er gebeurde en wat hij kan doen.

**Waarom P1.** De gebruikers zijn niet technisch. Een ruwe serverfout helpt hen niet verder.

**Los te toetsen.** De tests van de HTTP-laag: bekende codes in het Engels, de zin van de server apart, één zin per code op
elke route. In de demo: typ een key met "wrong" erin, of stuur `#budget`.

1. **Gegeven** een Bonzai Key die niet geaccepteerd wordt, **wanneer** de gebruiker hem koppelt, **dan** staat er "This
   Bonzai Key is not accepted. Check it and try again."
2. **Gegeven** een code die de app niet kent en een server die een zin voor de gebruiker meestuurt, **wanneer** de fout
   komt, **dan** toont de app die zin van de server.
3. **Gegeven** een code die de app niet kent en een server zonder zo'n zin, **wanneer** de server met status 418 weigert,
   **dan** staat er "The local server refused this request (error 418)."
4. **Gegeven** een fout op een kaart of in een formulier, **wanneer** zij komt, **dan** staat zij daar. Heeft zij geen eigen
   plek, dan staat zij bovenaan de werkplek, met de oplossing ernaast, tot de gebruiker haar sluit.
5. **Gegeven** een fout in de app zelf, zonder code, **wanneer** zij de gebruiker bereikt, **dan** staat er "Something
   went wrong. Try again." Is het een fout van het type dat de browser ook bij een mislukte netwerkvraag geeft, dan
   staat er de zin uit FR-016.
6. **Gegeven** een wijziging die op de server gelukt is maar waarvan het antwoord onleesbaar is, **wanneer** de app dat
   merkt, **dan** staat er "This went through, but the answer could not be read. Refresh the list." De gebruiker doet het
   dus niet nog een keer.
7. **Gegeven** dezelfde weigering in de demo en in de echte app, **wanneer** beide haar tonen, **dan** is de zin gelijk.
   De paar uitzonderingen staan bij FR-050.

### US-4 De app wacht op een engine die nog start (P1)

De gebruiker opent de app en begint meteen. De engine is nog bezig met opstarten. De app wacht, en het werk gaat door.

**Waarom P1.** De eerste start kan het programma van de engine nog moeten installeren. Een foutmelding daar zou de eerste
indruk zijn.

**Los te toetsen.** De test die wacht op de startende engine in de HTTP-laag. Voor het langere wachten is geen eigen test
gevonden.

1. **Gegeven** een engine die nog start, **wanneer** de gebruiker een sessie opent, **dan** wacht de app en komt de sessie
   zodra de engine er is, met intussen "The AI service is starting. The first time takes a moment."
2. **Gegeven** een profiel waarop de nieuwe engine nog uit staat, **wanneer** de app start, **dan** zet de app haar één keer
   aan. De app verhuist zelf geen geschiedenis.
3. **Gegeven** een engine die na twintig seconden een fout meldt, **wanneer** de app dat ziet, **dan** staat er "Bonzai
   could not start. Close Bonzai and open it again."
4. **Gegeven** een engine die niets meldt, **wanneer** er twee minuten voorbij zijn, **dan** volgt dezelfde zin.
5. **Gegeven** een mislukte start, **wanneer** de gebruiker iets anders met de AI probeert, **dan** krijgt hij meteen
   dezelfde fout, zonder opnieuw te wachten. Boven in de app en in het gebruikersmenu kan hij het opnieuw laten proberen.
6. **Gegeven** een vraag die al uitgevoerd kan zijn, **wanneer** zij mislukt, **dan** herhaalt de app haar niet vanzelf.

### US-5 Uit is echt uit (P1)

**[VLAG UIT]** (`bonzaiworkTeamKnowledge`, `bonzaiworkPersonalRemote`, `bonzaiworkPersonalConnections`) Teamkennis,
eigen online opslag en persoonlijke connecties staan in de eerste release uit. De gebruiker merkt nergens dat ze
bestaan.

**Waarom P1.** Een half verborgen functie toont gegevens van een team of raakt een server buiten de computer aan, terwijl
de beheerder dacht dat dat uit stond.

**Los te toetsen.** De tests van het filter en van de querylaag zonder teamkennis; de test "zonder teamkennis geen enkele
route van team of remote". In de demo: open `?teamKnowledge=0&remotePersonalStorage=0&personalConnections=0`.

1. **Gegeven** teamkennis uit, **wanneer** de gebruiker Voor jou, Taken, een project of een sessie opent, **dan** staat er
   geen taak van het team, geen deelvoorstel, geen bestand onder `_gedeeld` en geen vraag om te delen.
2. **Gegeven** teamkennis uit, **wanneer** de gebruiker `/delen` of `/share` typt of kiest, **dan** gaat er niets weg en
   staat er "This is not available in this version of Bonzai yet."
3. **Gegeven** lijsten die gelezen zijn toen teamkennis aan stond, **wanneer** zij uit gaat, **dan** toont de app die
   lijsten niet meer.
4. **Gegeven** een dagplan met een taak van het team erin, **wanneer** teamkennis uit staat, **dan** toont de app het hele
   plan niet. Anders zou de gebruiker blokken goedkeuren die hij niet ziet.
5. **Gegeven** eigen online opslag uit, **wanneer** My agent op de server een adres of een conflict heeft, **dan** toont
   de app My agent als alleen lokaal. Een fout bij het lokaal vastleggen blijft alleen zichtbaar als de server geen
   online adres voor My agent meldt.
6. **Gegeven** een oudere server die niet zegt wat hij kan, **wanneer** de app start, **dan** gelden teamkennis en eigen
   online opslag als uit, en vraagt de app hem ook niets waardoor hij een server buiten de computer zou aanraken.

### US-6 Lijsten blijven vanzelf bij (P2)

De AI werkt door terwijl de gebruiker iets anders doet. Wat er wacht of klaar is, verschijnt vanzelf.

**Waarom P2.** De app is bruikbaar zonder, maar dan mist de gebruiker een vraag van de AI.

**Los te toetsen.** Laat een sessie in een ander project op toestemming wachten en kijk hoe lang het duurt voor de kaart op
Voor jou staat. De tijden staan in §8.

1. **Gegeven** een open app, **wanneer** er een toestemming nodig is, **dan** staat zij binnen ongeveer tien seconden op
   Voor jou.
2. **Gegeven** een kaart op Voor jou, **wanneer** de gebruiker haar beantwoordt, **dan** verdwijnt zij meteen, zonder op de
   volgende keer verversen te wachten.
3. **Gegeven** een lijst die ververst, **wanneer** dat even duurt, **dan** blijft op Voor jou de vorige lijst staan.
4. **Gegeven** een gebruiker die terugkomt in het venster, **wanneer** een lijst niet vers meer is, **dan** vraagt de app
   haar opnieuw.
5. **Gegeven** één project waarvan de gegevens niet te lezen zijn, **wanneer** de app verzamelt wat er wacht, **dan** staan
   de andere projecten er gewoon. Over het project dat faalde zegt Voor jou niets (BG-05).

### US-7 Kleur, klant en links op dit apparaat (P2)

De gebruiker geeft een project een kleur, een klant en een paar links, en zet een sessie vast. De volgende keer staat het
er nog.

**Waarom P2.** Het is gemak. Zonder werkt alles, alleen minder overzichtelijk.

**Los te toetsen.** De tests van de metadata en de extra's; met de hand: zet een kleur, sluit de app en open haar weer.

1. **Gegeven** een project, **wanneer** de gebruiker kleur, icoon, beschrijving, klant of een link opslaat, **dan** staat
   het na opnieuw openen op hetzelfde apparaat er nog.
2. **Gegeven** een link zonder "https://", **wanneer** de gebruiker hem toevoegt, **dan** zet de app dat ervoor. Zonder
   titel wordt de naam van de website de titel.
3. **Gegeven** iets dat geen webpagina is, **wanneer** de gebruiker het als link toevoegt, **dan** staat er "This is not a
   valid link. Use a web address that starts with https://" en komt de link er niet bij.
4. **Gegeven** een apparaat met volle of gesloten opslag, **wanneer** de gebruiker een kleur kiest, **dan** werkt de app
   door, zonder fout. Na opnieuw openen is de kleur weg.
5. **Gegeven** een ander apparaat of gewiste opslag, **wanneer** de gebruiker de app opent, **dan** zijn kleur, klant,
   links, pinnen, archief en notities er niet. Projecten en sessies wel.

### US-8 Het product bekijken in de demo (P2)

**[DEMO]** Een kijker opent een adres in de browser en loopt door het hele product, zonder server, key of eigen bestanden.

**Waarom P2.** De gebruiker heeft de demo niet nodig, maar bouwen, tonen en testen leunen er op.

**Los te toetsen.** Start de app met `pnpm --filter @bonzaiwork/app dev` en open `http://127.0.0.1:5183/`.

1. **Gegeven** een verse browser, **wanneer** iemand de demo opent, **dan** staan er acht projecten (één gearchiveerd),
   zeventien sessies, vier routines, taken en een dagplan.
2. **Gegeven** de demo, **wanneer** de kijker de badge "Demo" in de zijbalk aanwijst, **dan** staat er "Sample data in this
   browser. Nothing is sent to a server."
3. **Gegeven** de demo, **wanneer** de kijker iets wijzigt en de pagina herlaadt, **dan** staat de wijziging er nog.
4. **Gegeven** `?demo=leeg`, **wanneer** de kijker opent, **dan** ziet hij de eerste start: geen key, geen projecten, geen
   My agent.
5. **Gegeven** de eerste start in de demo, **wanneer** de kijker een key invult die met `sk-` begint en minstens acht tekens
   heeft, **dan** gaat hij door. Welke key werkt, zegt de demo nergens (BG-19).
6. **Gegeven** een sessie met een samenvatting, een bericht of een mail in de demo, **wanneer** de kijker verstuurt, **dan**
   gaat er niets naar buiten.

### US-9 De nagespeelde AI laat elke stand van een sessie zien (P2)

**[DEMO]** De kijker stuurt een bericht en ziet stappen, een vraag, een toestemming en een antwoord, zoals bij de echte AI.

**Waarom P2.** Zo zijn de lastigste schermen te beoordelen zonder te wachten op een model.

**Los te toetsen.** De tests van delen in de demo; met de hand: stuur de trefwoorden uit §9.6.

1. **Gegeven** een nieuwe sessie, **wanneer** de kijker "maak een offerte voor een bakkerij" stuurt, **dan** leest de AI,
   komt er een tabel met bedragen, en vraagt hij toestemming om een bestand te schrijven.
2. **Gegeven** die toestemming, **wanneer** de kijker weigert, **dan** zegt de AI "Begrepen, ik heb niets opgeslagen. Wil je
   dat ik het anders aanpak?" en stopt de beurt.
3. **Gegeven** een bericht over een mail, **wanneer** de AI vraagt welke toon, **dan** kan de kijker "Zakelijk",
   "Vriendelijk" of "Kort en direct" kiezen. Sluit hij de vraag, dan stopt de beurt zonder tekst.
4. **Gegeven** een project met teamkennis, **wanneer** de kijker `/delen` stuurt, **dan** vraagt de AI eerst wat er naar het
   team gaat. Daarna staat er een deelkaart, en de AI zegt niets meer.
5. **Gegeven** een project zonder teamkennis, **wanneer** de kijker `/delen` stuurt, **dan** zegt de AI dat er niemand is om
   mee te delen, zonder vraag en zonder kaart.
6. **Gegeven** een project zonder key, **wanneer** de kijker een bericht stuurt, **dan** mislukt de beurt met de melding dat
   er een Bonzai Key ontbreekt.
7. **Gegeven** `#budget` of `#fout` in een bericht, **wanneer** de kijker het stuurt, **dan** mislukt de beurt met een
   opgebruikt budget of een onbereikbare AI-server.
8. **Gegeven** een antwoord dat loopt, **wanneer** de kijker stopt, **dan** blijft staan wat er al was en is de sessie niet
   mislukt.

### US-10 Een zeldzame toestand op het scherm zetten (P2)

**[DEMO]** Een bouwer wil weten hoe een conflict of een server met een andere sleutel eruitziet. Hij zet een woord in het
adres.

**Waarom P2.** Deze toestanden zijn met de echte server lastig te maken. Zonder de demo ziet niemand ze voor een gebruiker
ze ziet.

**Los te toetsen.** De tests van My agent, teamkennis, deelvoorstellen en teamacties in de demo; met de hand elk woord
uit §9.7.

1. **Gegeven** `?brein=conflict`, **wanneer** de bouwer opent, **dan** heeft My agent een conflict in een notitie.
2. **Gegeven** `?delen=wacht`, **wanneer** hij een voorstel deelt, **dan** wacht het twaalf seconden op verbinding en wordt
   het daarna een conflict.
3. **Gegeven** een andere `brein`- of `delen`-schakelaar daarna, **wanneer** hij opnieuw opent, **dan** staan teamkennis
   en My agent in de stand van die schakelaar. Wat hij in projecten en sessies deed, staat er nog.
4. **Gegeven** een schakelaar achter de `#` in het adres, **wanneer** hij opent, **dan** werkt zij niet. Zij hoort ervoor.
5. **Gegeven** een link met het woord `geen-toegang`, **wanneer** hij die als teamkennis test, **dan** zegt de app dat zijn
   account geen toegang heeft.

### US-11 De demo opnieuw beginnen (P3)

**[DEMO]** De kijker heeft veel gewijzigd en wil de voorbeelden terug.

**Waarom P3.** De opslag van de browser wissen kan ook.

**Los te toetsen.** Settings, Technical, "Restart demo". Een test bewaakt dat herstarten de afgewezen deelvoorstellen
wist. Voor de rest van wat terugkomt of blijft staan, is er geen test.

1. **Gegeven** de demo, **wanneer** de kijker "Restart demo" kiest, **dan** vraagt de app "Restart demo?" met "All sample
   projects, sessions and routines return to their starting state."
2. **Gegeven** die vraag, **wanneer** hij bevestigt, **dan** begint de demo opnieuw op de startpagina. De schakelaars in het
   adres blijven staan.
3. **Gegeven** teamkennis die hij had verwijderd, **wanneer** hij de demo herstart, **dan** komt die niet terug
   (BG-20, OV-04).
4. **Gegeven** de echte app, **wanneer** de gebruiker Technical opent, **dan** is er geen "Restart demo".

### US-12 Een bouwer werkt in de browser met een echte server (P3)

**Waarom P3.** Alleen voor wie aan de app bouwt.

**Los te toetsen.** Start een lokale server en open de ontwikkelbuild met het adres van de server en het token erin.

1. **Gegeven** de ontwikkelbuild, **wanneer** het adres `?server=<adres>&token=<token>` heeft, **dan** praat de app met die
   server.
2. **Gegeven** datzelfde zonder `&hostToken=<token>`, **wanneer** de bouwer iets op de computer wil wijzigen, **dan** staat
   er "This computer is read-only."
3. **Gegeven** dat er maar één van de twee staat, **wanneer** hij opent, **dan** start de demo.
4. **Gegeven** een browser, **wanneer** hij een map wil kiezen of een bestand wil tonen in Finder of Verkenner, **dan** is
   die knop er niet. Dat kan alleen in de desktop-app.

## 7. Functionele eisen

"Het systeem" is BonzaiWork: de app en de server samen. Waar het verschil telt, staat er "de app", "de server" of "de
demo".

### A. Kiezen en starten

- **FR-001** Elk scherm praat alleen via het ene contract. Een scherm merkt aan twee dingen welke uitvoering het
  heeft: of het de demo is, en wat er hier kan. (`eigen-ui`, `V2-6`)
- **FR-002** De app gebruikt live als zij in de desktop-app draait, en anders alleen in een ontwikkelbuild waarvan
  het adres zowel `server` als `token` noemt. (code)
- **FR-003** In elk ander geval gebruikt de app de demo, ook in een gewone build in een browser met een
  serveradres erbij. (code; reden niet vastgelegd)
- **FR-004** De app valt nooit terug van live op de demo. (afgeleid uit de code; past bij `V2-6`)
- **FR-005** De app laadt alleen de gekozen uitvoering. De voorbeeldgegevens laden nooit in de desktop-app, en de
  live-kant nooit in de browserdemo. (code)
- **FR-006** De app gebruikt geen code uit de app van OpenWork, en dus ook geen code daaruit voor cloud, analyse of
  telemetrie. (`eigen-ui`)
- **FR-007** De app toont pas een scherm als de uitvoering er is. Daarna staat er een leeg geraamte met de
  toegankelijke naam "Connecting to Bonzai" tot de status, de projecten en (als de server ze heeft) My agent gelezen zijn.
  (code)
- **FR-008** Is de status niet te lezen, dan staat er "The local server is not responding", met de zin van de
  fout en de knop "Retry". Die knop vraagt alleen de status opnieuw. (code)
- **FR-009** Kan de app helemaal geen verbinding maken, dan staat alleen de zin van de fout op de pagina, zonder
  knop. (code; zie BG-06)

### B. De verbinding met de lokale server

- **FR-010** De desktop-app zoekt de lokale server hoogstens 20 keer, met een halve seconde ertussen. Na de eerste
  mislukte poging laat zij de server één keer herstarten. (code)
- **FR-011** Alleen een server die zegt dat hij draait, met een adres en een token, telt als gevonden. (code)
- **FR-012** De ontwikkelbuild leest de verbinding uit het adres: `server`, `token` en eventueel `hostToken`.
  (code)
- **FR-013** Elke vraag draagt het token van de eigenaar, of anders dat van de app zelf. Heeft de app het host-token, dan
  gaat dat ook mee. (code; wat de tokens mogen: [engine-en-toegang](../engine-en-toegang/spec.md))
- **FR-014** Een wijziging op de computer of in BonzaiWork zelf vraagt het host-token. Heeft de app dat niet, dan
  weigert zij zelf, zonder de server te vragen, met "This computer is read-only." (code, test)
- **FR-015** Een vraag wacht hoogstens 30 seconden op een antwoord. Wat langer mag duren, heeft een eigen grens (§8.2).
  (code)
- **FR-016** Geen verbinding, een verlopen wachttijd en een afgebroken vraag geven dezelfde fout: "The local server is
  not reachable. Check that Bonzai is still running." (code)
- **FR-017** Een leeg antwoord is geen fout. (code)
- **FR-018** De app controleert elk veld dat zij van de server leest. Wat zij niet begrijpt, raadt zij niet: een
  onbekende regel valt weg, en een antwoord dat nodig is en niet klopt, geeft "The local server sent an unexpected answer.
  Try again." (code, test)
- **FR-019** De app verbergt de werkruimte "OpenWork Chat" die de desktop-shell van OpenWork zelf maakt, maar
  alleen als naam en mapnaam allebei zo heten. Een eigen project met die naam in een andere map blijft staan. Die eerste
  werkruimte is niet van de gebruiker. (`A18`, `G41`, test)

### C. Vragen wat er kan

- **FR-020** Het contract kent negentien mogelijkheden (§9.2). Elk scherm vraagt daar of iets kan, en nergens anders.
  (code)
- **FR-021** Bij de start vraagt de app één keer per route of die bestaat. Elk antwoord telt als "bestaat", ook een
  fout, behalve "niet gevonden" (404) en "mag niet zo" (405). Geen antwoord binnen vijf seconden telt als "bestaat niet".
  (code)
- **FR-022** Of teamkennis, eigen online opslag en persoonlijke connecties aan staan, zegt de server in een eigen
  antwoord. Lukt die vraag niet, dan gelden ze als uit. Zo krijgt een oudere server nooit een vraag die een server buiten
  de computer raakt. (code)
- **FR-023** Voor teamkennis en eigen online opslag moeten beide waarden in het antwoord staan. Ontbreekt er één, dan
  gelden beide als uit en als niet bevestigd. (code, test)
- **FR-024** De app vraagt dit één keer per start. Wat daarna verandert, ziet zij pas na opnieuw openen. (code; zie
  BG-02)
- **FR-025** De voorgestelde connecties komen uit de build. De app leest ze ook als persoonlijke connecties uit
  staan, en laat een onvolledig voorstel weg. De adressen horen bij een team en dus niet in de openbare repository. (code;
  kennisbank)

### D. Sloten en eerlijk leeg

- **FR-026** Een functie met een plek in de app die hier niet kan, staat zichtbaar op slot met de reden. (`V2-6`,
  DESIGN P4)
- **FR-027** **[OP SLOT]** Opnames: "Recording is not available in this version yet. Ask your administrator when it will
  be available." (code; `V2-6`; [opnames](../opnames/spec.md))
- **FR-028** **[OP SLOT]** Verbruik per project: "Per-project usage will be available once the app can retrieve it from
  the Bonzai Key". (code; `V2-6`)
- **FR-029** Zonder routines op de server: "Routines will be available once the planner is in this version of the app".
  (code; `V2-6`; [routines](../routines/spec.md))
- **FR-030** **[OP SLOT]** Samen in een project werken: "Working together in a project is not available in this version
  yet. Ask your administrator when it will be available." Staat teamkennis uit, dan is de keuze voor zichtbaarheid er
  helemaal niet. (`C3`, `A69`, code; [projecten](../projecten/spec.md))
- **FR-031** Skills voor alle projecten zonder dat er een project is: "Skills for all projects appear once there is a
  project". (code; `V2-6`; [werkwijzen-en-skills](../werkwijzen-en-skills/spec.md))
- **FR-032** Zou de app links helemaal niet kunnen bewaren, dan staat er "Saving links is not available in this
  version of the app yet." In de echte app komt dat niet voor, omdat links op het apparaat staan. (code)
- **FR-033** Een slot is geen fout. Het staat in neutrale inkt met een slotje, niet in rood. Dat geldt ook voor
  een link die geen toegang geeft, een vergrendelde sleutel, alleen-lezen en een server die zich anders meldt.
  (`fouten-op-hun-plek`, DESIGN C5 en P4)
- **FR-034** Vraagt iets om een functie die uit of op slot staat, dan krijgt het eerlijk een leeg antwoord, of
  "This is not available in this version of Bonzai yet." Bij opnames is dat de zin van het slot zelf. Nooit voorbeeldgegevens.
  (`V2-6`, test)
- **FR-035** Kent de server Voor jou en Taken niet, dan is de fout: "This version of the local server does not have
  For you and Tasks yet. Update Bonzai." De app vraagt het de server dan niet. (code)
- **FR-036** Kan een handeling in meerdere stappen niet helemaal, dan begint de app er niet aan. Zonder My agent
  maakt zij geen project en geen map. (test)
- **FR-037** Elk project is in de echte app privé. Een meegestuurde zichtbaarheid laat de app weg. (`V2-6`;
  zie BG-03)
- **FR-038** **[OP SLOT]** Zoeken in sessies gaat in de echte app niet in de tekst van berichten. Het zoekt op titels,
  en op de pagina "Sessions" ook op de projectnaam. Zoeken in berichten geeft altijd een lege lijst. (code; [sessies](../sessies/spec.md))

### E. Wachten op de engine

- **FR-039** De app praat alleen met de nieuwe engine (v2) en kiest het model per sessie. Dat LiteLLM de enige provider
  is, wordt afgedwongen in de gate en in de regels van v2. Of v1 andere providers kan gebruiken, is niet nagelopen
  (BG-16). (`alleen-engine-v2`)
- **FR-040** De app begint al bij haar eigen start te wachten op de engine, zodat de engine klaar is voor de
  eerste sessie. (code)
- **FR-041** Draait de engine niet en staat zij uit, dan zet de app haar één keer aan. De app verhuist geen
  geschiedenis en roept daar geen route voor aan. BonzaiWork bewaart de sessies van v2 in een eigen database. Sessies die
  alleen in de database staan die elke OpenCode op de computer deelt, toont de app niet, en ze blijven onaangeroerd.
  (code; [engine-en-toegang](../engine-en-toegang/spec.md) FR-011 tot en met FR-017; zie K19)
- **FR-042** De app vraagt elke 1,5 seconde of de engine draait. Alle vragen die op de engine wachten, delen dat ene
  wachten. (code)
- **FR-043** Meldt de engine een fout en zijn er meer dan 20 seconden voorbij, of draait zij na 120 seconden nog
  niet, dan is de start mislukt: "Bonzai could not start. Close Bonzai and open it again." De 20 seconden zijn er omdat de
  eerste start het programma van de engine nog kan installeren. (code)
- **FR-044** Na een mislukte start geven alle vragen aan de engine meteen die fout, tot de gebruiker het opnieuw
  laat proberen. (code; waar die knoppen staan: [app-shell](../app-shell/spec.md))
- **FR-045** Zolang de engine start, toont de app "The AI service is starting. The first time takes a moment."
  (code)
- **FR-046** Alleen een antwoord "nog niet beschikbaar" (503) met de code dat de server of engine nog start, herhaalt
  de app vanzelf. Dan is zeker dat er niets gedaan is. Elke andere mislukte wijziging herhaalt zij niet. (code, test)
- **FR-047** Elke vraag van de app, aan de engine en aan de server zelf, wacht hoogstens twee keer tot de engine draait.
  Alleen de vraag of de engine draait, kan daar niet op wachten. Die probeert het opnieuw na 0,5, 1 en daarna steeds 2
  seconden, tot 45 seconden voorbij zijn. Zegt de server daarna nog dat hij start, dan staat er "Bonzai is still starting.
  Try again in 30 seconds." (code)

### F. Fouten en zinnen

- **FR-048** Elke fout heeft een code. De app kiest haar zin bij de code. (`B1.1`, `B1.2`, test)
- **FR-049** De zinnen zijn Engels, zeggen wat er gebeurde en waar het kan ook wat de gebruiker kan doen, en noemen
  nooit git. (`V3-2`, DESIGN C3 en C6)
- **FR-050** Voor de codes in §9.4 is de zin overal dezelfde, in de echte app en in de demo. (test, `G42`)
  Uitzonderingen in de demo (code): bij een lege projectnaam geeft zij `invalid_name` met "Give the project a name.";
  een paar weigeringen rond teamkennis en My agent krijgen een eigen of de algemene zin, namelijk My agent loskoppelen,
  een handeling op een project zonder teamkennis, een server vertrouwen die al vertrouwd is, en een sleutel bevestigen
  zonder vingerafdruk.
- **FR-051** Een code die alleen bij één scherm hoort, heeft daar haar zin. Dat geldt onder meer voor een projectnaam
  die niet kan, aanmelden bij een connectie en een deelvoorstel. (code)
- **FR-052** Dezelfde codes kunnen bij een teamactie iets anders betekenen. Die schermen gebruiken daarom hun eigen
  zinnen. (code; [teamkennis](../teamkennis/spec.md))
- **FR-053** De zin van de server zelf is niet de zin die de gebruiker krijgt. Bij een geweigerde vraag bewaart de app
  hem bij de fout, maar toont geen scherm hem. Hij komt alleen in beeld als de app de code niet kent en de server een
  zin voor de gebruiker meestuurt. Stopte My agent of teamkennis, of lukte het ophalen van teamkennis niet, dan staat
  wat de server zei wel achter "Technical details". Bij een mislukte beurt staat daar wat de engine zei. (`B1.3`, code,
  test)
- **FR-054** Is er geen zin van de app en ook geen zin van de server voor de gebruiker, dan staat er "The local
  server refused this request (error N)." met het nummer van de status. (test)
- **FR-055** Heeft het antwoord geen bruikbare code, dan geldt bij status 404 `not_found`: "This no longer exists.
  Refresh the list." (test)
- **FR-056** Een fout zonder code toont "Something went wrong. Try again." Eén soort is een uitzondering: een fout van
  het type dat de browser bij een mislukte netwerkvraag geeft (`TypeError`), toont de zin uit FR-016, ook als het een
  fout in de app zelf is. (code)
- **FR-057** Een fout met een eigen plek staat daar: in de kaart, bij het veld. Een fout zonder eigen plek staat
  bovenaan de werkplek met de oplossing ernaast, tot de gebruiker haar sluit, de oplossing gebruikt, naar een andere pagina
  gaat of er een nieuwere komt. (`fouten-op-hun-plek`)
- **FR-058** Een korte melding die vanzelf verdwijnt, bevestigt alleen. Zij meldt nooit een fout. Een fout die
  vanzelf verdwijnt, neemt haar oplossing mee. (`fouten-op-hun-plek`)
- **FR-059** De app houdt de laatste 20 fouten vast, elk hoogstens 500 tekens, alleen in het geheugen, voor een
  feedbackmelding. Is een fout gelijk aan de vorige, dan bewaart zij haar niet nog eens, omdat opnieuw proberen steeds
  dezelfde fout geeft. (code; [feedback](../feedback/spec.md))
- **FR-060** Lukte een wijziging op de server maar is het antwoord onleesbaar, dan zegt de app dat het gelukt
  is en vraagt zij de lijst te verversen. Zo doet de gebruiker het niet dubbel. (code)
- **FR-061** Een mislukte beurt van de AI krijgt één van zeven soorten: geen key, key geweigerd, budget op, te veel
  vragen, model niet beschikbaar, AI-server niet bereikbaar, of onbekend. Wie zelf stopt, krijgt geen fout. De herkenning
  staat in §9.5; de zinnen in [chat](../chat/spec.md). (code, test)

### G. Wat waar staat

- **FR-062** Wat de server kan bewaren, staat op de server: projecten, sessies, groepen, instructies, skills,
  opdrachten, connecties, routines, My agent, teamkennis, taken en instellingen. (code)
- **FR-063** Dit staat alleen op dit apparaat, per project: beschrijving, kleur, icoon, vastgemaakt, gearchiveerd,
  klant, links, en per sessie vastgemaakt, gearchiveerd en een notitie. De server heeft er geen plek voor, en de engine kan
  een sessie niet archiveren. (contract; `V2-6`; zie OV-01)
- **FR-064** Welke sessies mislukt zijn, onthoudt de app ook op dit apparaat. Dat vervalt als de app de sessie
  weer ziet lopen of wachten, als de gebruiker er hier een bericht in stuurt, of als zij verwijderd wordt. Het vervalt ook
  als de app de sessie niet kan lezen bij het ophalen van wat er wacht. Zolang de reden nog niet bekend is, leest de app
  dan ook de berichten: eindigt de sessie niet op een fout, of zijn de berichten niet te lezen, dan vervalt het. Is de
  reden al bekend, dan kijkt de app niet opnieuw naar de berichten. (code; zie BG-26 en BG-30)
- **FR-065** De opslag op het apparaat geeft nooit een fout. Is zij vol, dicht of onleesbaar, dan werkt de
  app door en vergeet zij. Het is alleen gemak. (code)
- **FR-066** Een wijziging in de opslag op het apparaat komt ook aan in andere vensters die ernaar kijken. (code)
- **FR-067** Oude opgeslagen gegevens blijven leesbaar. Een link zonder geldig webadres valt weg. De oude lijst met
  toegestane modellen per project wordt één keer verwijderd. (test; besluit van 18 december 2026,
  [modellen](../modellen/spec.md))
- **FR-068** Een project zonder gekozen kleur krijgt een vaste kleur die uit zijn id volgt, en het icoon van een
  map. Er zijn negen kleuren en twaalf iconen (§9.3). (code)
- **FR-069** Een link van een project is altijd een webpagina: `http` of `https`, zonder spaties, met een punt in de
  naam van de website of `localhost`. Zo kan een link nooit iets op de computer starten. Ontbreekt `https://`, dan zet de
  app het ervoor. (code, test)
- **FR-070** Links staan met de nieuwste eerst. Zonder titel is de naam van de website de titel, zonder `www.`.
  (test)
- **FR-071** De voorstellen voor een klant zijn de klanten van alle projecten, zonder dubbele (hoofdletters tellen
  niet), op alfabet. Een lege klant is geen klant. (test)
- **FR-072** Een project maken gaat in deze volgorde: de server maakt de map in My agent met de naam, de
  beschrijving en de instructies; dan komt het project in de lijst; dan bewaart de app kleur, icoon en klant; dan het
  standaardmodel. Weigert de server de naam, dan gebeurt de rest niet. (test; [projecten](../projecten/spec.md))
- **FR-073** Een project verwijderen haalt eerst de kopie van de teamkennis weg (alleen als teamkennis aan
  staat), dan het project uit de lijst, dan de gegevens op het apparaat. De map met bestanden blijft staan. (test)
- **FR-074** My agent kan niet weg en niet in het archief: "You cannot remove or archive your agent: every Bonzai
  session uses it." Beide uitvoeringen weigeren het. (code; [my-agent](../my-agent/spec.md))
- **FR-075** De map voor My agent komt in de map `BonzaiWork` waar al een project in staat, en anders in
  `BonzaiWork` in de thuismap. Is de thuismap niet te vinden, dan geeft de backend
  `folder_required`. De eerste start, de enige plek die deze map laat maken, toont dan niet de zin uit §9.4 maar een
  eigen zin: "Bonzai does not yet know where your agent and projects may be stored on this computer. Open Bonzai on your
  own computer, or ask your administrator to set a folder." De instellingen zijn dan namelijk nog niet bereikbaar. (`A20`,
  test; [my-agent](../my-agent/spec.md) FR-006)
- **FR-076** Een connectie van een project wijzigen laat staan wat de gebruiker niet wijzigde: kopregels,
  omgeving, aanmeldgegevens en of zij aan staat. Alleen als de soort wisselt (adres of programma) vervallen de velden van de
  andere soort. Anders zou de gebruiker zijn instellingen kwijtraken. (code; [connecties](../connecties/spec.md))
- **FR-077** Zegt de server dat de hulpmiddelen van een connectie nog niet klaar zijn, dan telt zij als
  bewaard, en toont de lijst de echte stand. De server bewaart namelijk eerst. (code)
- **FR-078** Van omgevingsvariabelen vraagt de app alleen de naam en of er een waarde is, nooit de waarde. (code;
  [instellingen](../instellingen/spec.md))

### H. Sessies en berichten in het contract

- **FR-079** Een bericht versturen gaat in deze volgorde: weigeren wat niet mag, bijlagen in de map van het project
  zetten, het project bijwerken, model en effort zetten, de agent zetten, het bericht of de opdracht sturen. (code)
- **FR-080** Lukt het bijwerken vóór een bericht niet, dan gaat het bericht toch door. Alleen als de teamkennis niet
  veilig klaar te zetten is, houdt de app het tegen: "Bonzai couldn't prepare this project safely. Reopen the project and
  try again." Een mislukte verversing mag geen beurt kosten, verouderde teamcontext mag er niet in. (code, test)
- **FR-081** Hangt er een skill aan het bericht, dan vraagt de app eerst of dat mag. Moet de gebruiker het eerst
  toestaan of mag het niet, dan gaat het bericht niet weg, en de zin zegt dat. De bijlagen staan dan al in de map van
  het project, en model en agent zijn al gezet. (code; zie BG-28)
- **FR-082** Bijlagen staan in een bericht in dezelfde vorm als OpenWork ze schrijft. Zo blijft een sessie in beide apps
  leesbaar. De gebruiker ziet alleen zijn woorden en de namen van de bestanden. De app leest ook geplakte tekst zoals
  OpenWork die schrijft, en toont die als gewone tekst; zelf maakt zij die vorm niet. (code, test; vorm in het plan)
- **FR-083** **[VLAG UIT]** (`bonzaiworkRootChats`) Draait een sessie in de map van My agent, dan wijst het pad van
  een bijlage vanuit die map. ([project-chat-root](../project-chat-root/spec.md))
- **FR-084** Loopt een sessie volgens de app, maar niet volgens de engine, dan heeft de engine gelijk. De app leest
  dan één keer het laatste bericht; eindigt dat met een fout, dan geldt de sessie als mislukt. (code)
- **FR-085** Een gestopte sessie is klaar, niet mislukt. (DESIGN C5)
- **FR-086** Een sessie met een open toestemming of vraag heet "wachtend", niet "lopend". (code)
- **FR-087** Wat de engine tussendoor meldt, is een hint. Als een beurt eindigt, leest de app de geschiedenis opnieuw;
  die telt. Valt de stroom weg, dan verbindt de app opnieuw, eerst na 1 seconde en daarna steeds later, hoogstens 15
  seconden. Kan de app bij het openen de map van het project niet vinden, dan probeert zij het niet opnieuw (BG-27).
  (code; [chat](../chat/spec.md))
- **FR-088** Is een vraag van de AI al beantwoord, dan staat er "This question has already been answered." (code)
- **FR-089** Een vraag met een soort veld dat de app niet kent, toont de app niet. (code; zie BG-07)
- **FR-090** Wat op de gebruiker wacht, heeft één volgorde in beide uitvoeringen (§9.3). Een scherm sorteert
  niet zelf opnieuw. (code, test; [voor-jou](../voor-jou/spec.md))
- **FR-091** Een toestemming of vraag houdt haar plek zolang de app open is: haar tijd is het moment waarop dit venster
  haar het eerst zag. Na opnieuw openen begint dat opnieuw. In de demo is het de laatste wijziging van de sessie. (code)
- **FR-092** Is één project, of zijn de routines, My agent of de teamkennis niet te lezen, dan toont de lijst de rest.
  (code; zie BG-05)
- **FR-093** Of te kiezen is wat de AI zonder vragen mag (run mode, "What your agent may do"), zegt de server. Kan het
  niet, dan staat de keuze op slot met "With the current service, your agent asks for
  permission for each action. A fixed skill by project is not available yet." Ook de
  lijst met extra mappen staat dan op slot, met "With the current service, your agent can also read and write outside the
  project folder. A list or allowed folders is not available yet." My agent heeft die lijst niet. Weigert de server een
  wijziging met `workspace_run_mode_unsupported`, dan is de melding "This run mode is not available in this version."
  (code; [instellingen](../instellingen/spec.md) FR-079, [engine-en-toegang](../engine-en-toegang/spec.md) US-14 en K1,
  ook over de eerste zin, die niet klopt; zie OV-03)
- **FR-094** De regels voor taken en voor de keuze waar de dag mee begint, staan op één plek. De server, de app en
  de demo gebruiken dezelfde. Een test bewaakt dat die plek zonder server kan draaien. (code;
  [taken](../taken/spec.md), [voor-jou](../voor-jou/spec.md))
- **FR-171** "Altijd toestaan" staat alleen op een kaart als de engine zegt wat "altijd" vanaf dan zou toestaan. Zegt
  zij dat niet, of zegt zij dat er niets te onthouden is, dan kan de gebruiker alleen deze ene keer toestaan of
  weigeren. Dat geldt voor de gewone kaart, op Voor jou en in de sessie. De kaart om teamkennis van een ander project te
  lezen, heeft een eigen keuze ([teamkennis](../teamkennis/spec.md)). (code; [chat](../chat/spec.md))
- **FR-172** Een sessie met een lege titel of met de standaardtitel van de engine geldt als een sessie zonder titel.
  (code)
- **FR-173** Heeft een bericht een opdracht en ook skills, dan gaat alleen de opdracht mee. De app vraagt voor die
  skills geen toestemming en meldt niet dat ze wegvallen. (code; zie BG-29)
- **FR-174** Een sessie in een lijst van de echte app heeft geen voorproef van het laatste antwoord. De lijst van de
  engine bevat geen tekst, en elke geschiedenis lezen kost een vraag per sessie. De demo toont wel een voorproef, van
  hoogstens ongeveer 120 tekens. Van welke routine een sessie komt, weet de echte app alleen voor de laatste run van
  elke routine, en pas als de routines gelezen zijn. (code)

### I. Grenzen aan wat de app leest

- **FR-095** De app leest sessies per 60. Voor de lijst van alle projecten leest zij per project alleen de eerste 60, plus
  wat vastgemaakt is. Voor "recent" leest zij per project alleen de nieuwste 24, zonder deelsessies en zonder
  gearchiveerde; een oudere sessie die vastgemaakt is of loopt, komt er dan niet bij. (code)
- **FR-096** De lijst van alle sessies zegt het als er oudere sessies zijn en als een project niet te lezen was. Deze
  lijst, en daarmee de vastgemaakte en recente sessies in de zijbalk, laat My agent, gearchiveerde projecten en
  deelsessies weg. (code; [sessies](../sessies/spec.md))
- **FR-097** De lijst van recente sessies heeft er hoogstens 24. (code)
- **FR-098** Van één sessie leest de app hoogstens 4.000 berichten: 20 keer 200. (code; zie BG-04)
- **FR-099** Van één project leest de app hoogstens 20.000 bestanden: 20 keer 1.000. De server geeft er hoogstens 1.000
  tegelijk. Mappen en alles waarvan een deel van het pad met een punt begint, staan niet in de lijst. De app vraagt de
  server ook zware mappen over te slaan, zoals die met afhankelijkheden. Bestanden onder `_gedeeld` komen niet uit deze
  lijst maar uit de lijst van de teamkennis. (`A17`, `G40`, code)
- **FR-100** De samenvatting van een project leest de eerste 100 sessies. Het aantal sessies en het aantal mislukte
  tellen zonder deelsessies en zonder gearchiveerde. De laatste activiteit telt alle gelezen sessies mee. Wat loopt en
  wacht, telt in de echte app ook deelsessies en gearchiveerde mee, in de demo niet. Het aantal tokens is in de echte
  app niet bekend. (code)
- **FR-101** De app leest de laatste 50 handelingen van een project. (code)
- **FR-102** Een bestand dat te groot of geen tekst is, heeft geen inhoud om te tonen. Dat is geen fout.
  (code; [documentpaneel](../documentpaneel/spec.md))

### J. Verversen

- **FR-103** Lijsten die door de AI of de server kunnen veranderen, vraagt de app vanzelf opnieuw, op de tijden
  uit §8.3. (code)
- **FR-104** Komt de gebruiker terug in het venster, dan vraagt de app opnieuw wat niet vers meer is. (code)
- **FR-105** Lukt lezen niet, dan probeert de app het één keer opnieuw. Een wijziging probeert zij nooit vanzelf
  opnieuw. (code)
- **FR-106** Na een antwoord op een kaart ververst de app meteen alles waar die kaart in telt. (code)
- **FR-107** Voor jou houdt de vorige lijst in beeld terwijl een nieuwe onderweg is. (code)
- **FR-108** Voor een functie die hier niet kan, vraagt de app niets. (code, test)
- **FR-109** Gegevens die gelezen zijn met teamkennis aan, gebruikt de app niet als teamkennis uit is. Een lijst
  zegt namelijk niet altijd waar een regel vandaan komt. (test)
- **FR-110** My agent heet overal in de app "My agent", ook al heet zijn map op schijf `Mijn agent`. (code; `V3-5`)

### K. Uit is uit

- **FR-111** De grenzen van teamkennis en eigen online opslag gelden in beide uitvoeringen, ook voor een vraag die niet
  van een scherm komt. (code, test)
- **FR-112** Zonder teamkennis verdwijnen: teamkennis van projecten, deelvoorstellen, taken van het team, paden onder
  `_gedeeld`, toezeggingen uit notities, de melding over het bestand met deelvoorstellen, en toestemmingen voor
  hulpmiddelen die teamkennis lezen of delen. (**[VLAG UIT]** `bonzaiworkTeamKnowledge`; test)
- **FR-113** Zonder teamkennis weigert de app `/delen` en `/share`, als gekozen opdracht, als getypte tekst en als
  skill, met "This is not available in this version of Bonzai yet." (test)
- **FR-114** Een toestemming weigeren mag altijd, ook als zij over teamkennis gaat. Zo blijft een sessie nooit hangen.
  (code)
- **FR-115** Staat er een verborgen taak in het dagplan, dan toont de app het hele plan niet. Een focus op een verborgen
  taak vervalt. (code, test)
- **FR-116** Een handeling op een taak die verborgen is, geeft "This task is no longer there. The list has been
  updated." (test)
- **FR-117** Zonder teamkennis stuurt de app bij een routine geen teamkennis mee. Een bestaande keuze laat zij bij een
  wijziging ongemoeid. (code)
- **FR-118** Zonder eigen online opslag toont My agent geen adres, geen achterstand en geen conflict: de stand is
  "alleen lokaal". Een fout blijft alleen zichtbaar als de server geen online adres meldt; dan gaat het om het
  vastleggen van de lokale geschiedenis. Meldt de server wel een adres, dan verbergt de app ook de fout. (**[VLAG UIT]**
  `bonzaiworkPersonalRemote`; code, test; [my-agent-opslag](../my-agent-opslag/spec.md))
- **FR-119** Zegt de server niet wat hij kan, dan slaat de app het bijwerken vóór een bericht over. Een oudere server
  zou daarbij een server buiten de computer kunnen aanraken. (test)
- **FR-120** Staan persoonlijke connecties uit, dan vraagt de app er niets over en weigert zij elke wijziging.
  (**[VLAG UIT]** `bonzaiworkPersonalConnections`; test; [personal-connections](../personal-connections/spec.md))

### L. De demo: gegevens en regels

Alles in de groepen L tot en met O is **[DEMO]**.

- **FR-121** De demo draait helemaal in de browser. Er is geen server, geen engine, geen git en geen echte AI. Er
  gaat geen vraag naar buiten, ook niet bij zoeken, mailen of aanmelden. (code)
- **FR-122** De zijbalk toont de badge "Demo" met "Sample data in this browser. Nothing is sent to a server." Het
  welkomscherm toont "Demo" zonder uitleg. Bij Technical staat "Demo" waar anders de versies van server en engine staan.
  (code)
- **FR-123** De demo doet wat de server doet: dezelfde codes, dezelfde zinnen, dezelfde grenzen en dezelfde vaste
  titels, uit dezelfde bron. De uitzonderingen op de zinnen staan bij FR-050. (fase 6, `D1`; `G42`, `G92`)
- **FR-124** De demo laat meer zien dan de echte app standaard heeft: teamkennis, eigen online opslag, persoonlijke
  connecties, verbruik, zoeken in berichten en opdrachten voor alle projecten. (code; zie OV-05)
- **FR-125** Opnames, leden en samen in een project werken staan ook in de demo op slot. De demo volgt de echte app.
  (`C3`, `A69`, `P46`, test)
- **FR-126** De demo en de tests noemen geen personen of organisaties. Mensen heten naar wat ze doen ("de
  ontwerper"), klanten naar wat ze zijn ("een bakkerij"). Producten waarmee de app koppelt, mogen genoemd worden.
  (`demo-zonder-namen`, `G103`)
- **FR-127** De app is ook in de demo Engels. Wat de AI zegt en wat de gebruiker schreef, is Nederlands. (`V3-2`)
- **FR-128** De demo start gevuld met de gegevens uit §9.8. (code)
- **FR-129** Met `?demo=leeg` start de demo vóór de eerste start: geen key, geen projecten, geen sessies, geen My
  agent, geen taken, en geen voorgestelde naam of e-mail. (`A68`, `C6`, test)
- **FR-130** Een key is goed als zij met `sk-` begint, minstens 8 tekens heeft en niet `fout`, `wrong` of `invalid`
  bevat. Leeg geeft "Paste a Bonzai Key.", fout geeft "This Bonzai Key is not accepted. Check it and try again." Elke
  goede key geeft elk model. (code)
- **FR-131** De demo toont een vast, verzonnen adres als adres van de AI-server. Er gaat niets naartoe. (code)
- **FR-132** Een project maken volgt de regels van de server: My agent moet er zijn, een naam mag hoogstens 80 tekens
  hebben, en een naam die al bestaat wordt geweigerd, ook bij een gearchiveerd project en bij twee namen die dezelfde map
  geven. (test)
- **FR-133** Teamkennis is ook in de demo alleen te ontvangen. Synchroniseren of zelf terugzetten als eigen
  notitie geeft "The team knowledge is receive-only; you cannot send anything here." (test)
- **FR-134** Teamkennis toevoegen test eerst de link en haalt dan op, wat 1,8 seconde duurt. Dat gaat door als de
  kijker het venster van het toevoegen sluit. Is het project intussen weg, dan wordt er niets gekoppeld. (test)
- **FR-135** Een sessie heeft hoogstens één open deelvoorstel; een nieuw vervangt het oude. Verandert het voorstel of
  de naam van de gebruiker, dan moet hij opnieuw kijken. De uitkomst blijft 24 uur zichtbaar. (test;
  [teamkennis](../teamkennis/spec.md))
- **FR-136** De demo bewaart de tekst van notities die in de demo zelf gedeeld of teruggezet zijn, zodat
  terugzetten echt de oude tekst geeft. Van een voorbeeldwijziging kent zij de oude tekst niet; dan komt er alleen een regel
  in de geschiedenis. (`A66`, `G92`, test)
- **FR-137** De dag in de demo gebruikt dezelfde regels als de server voor kiezen en ordenen. Zij begint elke dag
  opnieuw, omdat anders de afspraak van gisteren er nog staat. Een ronde starten doet niets. (code)
- **FR-138** Een nieuwe taak komt altijd in een eigen lijst. Een taak van het team afvinken, heropenen of delen zet
  een regel in de geschiedenis van het team met een vaste titel: "Taak afgevinkt", "Taak weer open", "Taak gedeeld". (`T6`,
  test)
- **FR-139** Agenda en mail controleren zegt, als ze aan staan, altijd "1 afspraak in de komende 24 uur" en "2 ongelezen (van de
  nieuwste 5)". Versturen verstuurt niets. (code)
- **FR-140** Routines lopen in de demo alleen zolang de pagina open is; zij kijkt elke 15 seconden. Wat gemist is
  terwijl zij dicht was, staat als overgeslagen in de lijst en wordt niet ingehaald. (`R1`; [routines](../routines/spec.md))
- **FR-141** De skills en opdrachten die BonzaiWork meelevert, komen in de demo uit de echte bestanden. Zo kan de
  demo geen andere beschrijving tonen dan de app. (test; [werkwijzen-en-skills](../werkwijzen-en-skills/spec.md))
- **FR-142** Persoonlijke connecties beginnen leeg, met acht voorgestelde. De adressen eindigen op
  `example.test`, waar niets antwoordt. Aanmelden wordt nagespeeld. (code)
- **FR-143** Een bestand openen toont een voorbeeldtekst. Kent de demo het bestand niet, dan verzint zij passende inhoud
  bij een cijferbestand (`.csv`), een prijslijst (naam begint met `prijslijst`) of een offerte (naam begint met
  `2026-0`). Bij elk ander bestand staat er "Voorbeeldinhoud in de demo. In de app zie je hier het echte bestand uit de
  projectmap." (code)
- **FR-144** Een project exporteren geeft een bestand met het project, de sessies, instructies, skills en opdrachten,
  zonder de berichten. (code)
- **FR-145** Een map kiezen, een bestand tonen in Finder of Verkenner en feedback met bestanden kunnen in de demo
  niet. Een webadres opent in een nieuw tabblad. (code)
- **FR-146** De demo antwoordt met een korte vertraging, 30 tot 60 milliseconden bij lezen en 240 tot 480 bij
  wijzigen, zodat ook het laden te zien is. (code; reden afgeleid, niet vastgelegd)

### M. De demo: de nagespeelde AI

- **FR-147** De AI kiest een vast plan op de eerste regel die past uit §9.6. Past er geen, dan volgt een algemeen
  antwoord in drie stappen. (code)
- **FR-148** Een antwoord komt stap voor stap, en de tekst per drie woorden. (code)
- **FR-149** Een stap die een bestand schrijft, vraagt toestemming, behalve als de run mode alles toestaat of de
  gebruiker dit in dit project al altijd toestond. "Altijd" geldt tot de pagina herlaadt. (code)
- **FR-150** Weigert de kijker, dan zegt de AI "Begrepen, ik heb niets opgeslagen. Wil je dat ik het anders aanpak?"
  en stopt de beurt. (code)
- **FR-151** Sluit de kijker een vraag zonder antwoord, dan stopt de beurt, zonder tekst en zonder voorstel. (`G1`,
  test)
- **FR-152** Bij `/delen` vraagt de AI eerst "Wat gaat er naar het team van dit project?", met hoogstens twee
  onderwerpen uit de sessie. Zij neemt alleen mee wat gekozen is. (test; `V8`)
- **FR-153** Na het aanbieden zegt de AI niets meer: de deelkaart spreekt. (`A44`, test)
- **FR-154** In My agent en in een project zonder teamkennis zegt de AI dat er niemand is om mee te delen, zonder
  vraag en zonder kaart. (`U6`, test)
- **FR-155** Delen maakt geen dubbele notitie en geen dubbele regel in de inhoudsopgave. Is de plek al bezet, dan
  krijgt de naam " 2". De notitie verwijst niet naar de sessie. (`U7`, `A50`, `P28`, test)
- **FR-156** Een sessie zonder titel krijgt een korte titel uit het bericht: hoogstens zeven woorden, zonder
  openingswerkwoord, en niet midden in een zin afgebroken. (`A50`)
- **FR-157** Zonder key mislukt de beurt met de fout dat er een key ontbreekt. (code)
- **FR-158** Een geslaagd antwoord in een project met voorbeeldverbruik (Offertes 2026, Marketing Q4, Klantenservice en
  Financiën en administratie) laat dat verbruik een verzonnen beetje stijgen. Andere en nieuwe projecten blijven op nul.
  (code)
- **FR-159** Na herladen is een lopende sessie klaar. Een openstaande toestemming of vraag blijft staan en krijgt bij een
  antwoord een vaste afloop. (code; zie BG-21)
- **FR-160** Wat de AI schrijft, staat daarna in de bestanden van het project. Terugdraaien haalt berichten weg, maar
  laat bestanden staan; de echte app zet ze wel terug. (code)

### N. De demo: schakelaars

- **FR-161** Demoschakelaars staan in het adres, vóór de `#`, en gelden bij het laden van de pagina. De hele lijst
  staat in §9.7. (code)
- **FR-162** De toestand van teamkennis en My agent heeft per stand van `brein`, `delen`, `taak=geen-auteur` en `opslag`
  een eigen bewaarplek; de dag heeft er een per stand van `agent`. Projecten, sessies, berichten en routines zijn voor
  al deze schakelaars dezelfde; alleen `?demo=leeg` en één key voor de gebruiker hebben daar een eigen plek voor. De
  overige schakelaars (`engine`, `voorkeur`, `auto`, `terugzetten`, andere waarden van `taak` en de drie
  functieschakelaars) hebben geen eigen bewaarplek. (code)
- **FR-163** Met `?teamKnowledge=0&remotePersonalStorage=0&personalConnections=0` staan de drie functies uit die in
  de eerste release uit staan. (code)
- **FR-164** Ook woorden zetten iets neer: `#budget`, `#fout` en `#brein` in een bericht, en de woorden uit §9.7 in
  een link. (code)
- **FR-175** Bijwerken en opnieuw proberen lukken in de demo meestal meteen. Bijwerken haalt bij teamkennis de standen
  "achter" en "geen verbinding" weg, en elke fout behalve een te herstellen fout en een andere sleutel. Was teamkennis
  al bij, dan krijgt zij een nieuwe tijd. Bij My agent haalt bijwerken alleen "achter" weg. Opnieuw proberen maakt My
  agent weer goed, behalve bij een conflict en bij een te herstellen fout. De nieuwe stand blijft bewaard: de schakelaar
  zet haar na herladen niet terug, "Restart demo" ook niet (BG-20). Een bericht sturen werkt in de demo niets bij; in de
  echte app wel (FR-079). (code)

### O. De demo: bewaren en herstarten

- **FR-165** De demo bewaart alles in de browser. Na herladen staat het er nog. (code)
- **FR-166** Verandert de vorm van de gegevens, dan begint de demo opnieuw. Zij zet niets om. (`G37`, test)
- **FR-167** "Restart demo" staat in Settings, Technical, onder "Demo", en alleen in de demo. (code;
  [instellingen](../instellingen/spec.md))
- **FR-168** De app vraagt eerst "Restart demo?" met "All sample projects, sessions and routines return to their
  starting state." (code)
- **FR-169** Herstarten zet projecten, sessies, routines, connecties, links en de dag terug, vergeet afgewezen
  deelvoorstellen en sterren bij modellen, en opent de startpagina opnieuw. (code)
- **FR-170** Herstarten laat staan: alles van My agent en teamkennis (geschiedenis, voorstellen, eigen skills, naam en
  e-mail, dromen), en voorkeuren zoals thema en tabbladen. (code; reden niet vastgelegd; zie BG-20)

## 8. Niet-functionele eisen

### 8.1 Regels

| ID | Eis | Hoe het bewaakt wordt |
|---|---|---|
| **NFR-01** | Geen naam van een persoon, klant of organisatie in de demo of in tests. Alleen rollen en soorten | Een afspraak; geen test. De controle vóór de push beoordeelt elke toegevoegde regel op namen van buitenstaanders, maar telt verzonnen testgegevens in beginsel niet. Een verzonnen naam houdt zij dus niet zeker tegen ([ontwikkelproces](../ontwikkelproces/spec.md) FR-008, FR-059) |
| **NFR-02** | De demo stuurt niets naar een server | Lezen van de code; geen test |
| **NFR-03** | De echte app bevat geen voorbeeldgegevens en geeft ze nooit | De demo is een los deel dat de desktop-app niet laadt; tests van de live-extra's |
| **NFR-04** | Met teamkennis en eigen online opslag uit gaat er geen enkele vraag over het team of een server buiten de computer uit | Een test die elke route bijhoudt |
| **NFR-05** | De app toont of bewaart de tokens nergens op het scherm. In de ontwikkelbuild staan ze in het adres | Code. Een AI met toegang tot de shell kan het host-token lezen; zie [engine-en-toegang](../engine-en-toegang/spec.md) |
| **NFR-06** | Geen zin voor de gebruiker noemt git, ssh of een regel code | Tests op bekende codes; review van teksten |
| **NFR-07** | Een code uit §9.4 geeft op elke route en in beide uitvoeringen dezelfde zin, op de uitzonderingen bij FR-050 na | Test "één zin per code"; test dat demo en server bij een weigering hetzelfde zeggen |
| **NFR-08** | Een onbekende of vijandige code (zoals een woord dat de taal zelf kent) levert nooit iets anders op dan de algemene zin | Code |
| **NFR-09** | Een wijziging die misschien al gebeurd is, wordt nooit vanzelf herhaald | Test op wachten; 0 herhalingen bij wijzigingen |
| **NFR-10** | Geen import uit de app van OpenWork | Afspraak (`eigen-ui`); de proef met samenvoegen in [upstream-fork](../upstream-fork/spec.md) |
| **NFR-11** | Volle of dichte browseropslag maakt de app niet stuk | Code; geen eigen test |
| **NFR-12** | Een slot en een fout volgen `DESIGN.md` (P4, C3, C5, C6) | Review; [ontwerpsysteem-en-teksten](../ontwerpsysteem-en-teksten/spec.md) |
| **NFR-13** | Het contract werkt gelijk op macOS, Windows en Linux; paden met beide soorten schuine strepen worden begrepen | Test van de standaardmap. Op Windows en Linux **[NIET GEMETEN]** |

### 8.2 Wachttijden

| Wat | Hoogstens |
|---|---|
| Een gewone vraag | 30 seconden |
| Een vraag bij de start of een route bestaat; de versie van server of engine | 5 seconden |
| De stand van de engine vragen | 10 seconden |
| De engine laten starten | 120 seconden, of 20 seconden na een gemelde fout |
| Een server die nog start | twee keer wachten op de engine; de vraag naar de stand van de engine zelf: 45 seconden opnieuw proberen |
| De server houdt een vraag over My agent, teamkennis en modellen vast terwijl hij start | 30 seconden, daarna "start nog" |
| Een bericht voorbereiden (My agent en teamkennis bijwerken) | 15 seconden |
| Een bijlage sturen | 120 seconden |
| Een feedbackmelding verzamelen of bewaren, ook met schermafbeelding | 30 seconden (de gewone grens) |
| Een project exporteren, modellen verversen, een link testen, een ronde starten | 60 seconden |
| Agenda en mail controleren, een antwoord versturen | 90 seconden |
| Synchroniseren, teamkennis toevoegen, een conflict oplossen, een sleutel bevestigen | 120 seconden |
| Delen met het team, een teamtaak afvinken, iets terugzetten bij het team | 240 seconden |
| Aanmelden bij een connectie | geen grens; de app kijkt elke halve seconde. Weggaan annuleert, met 3 seconden om dat te melden |

Een langere grens staat er waar de server buiten de computer iets moet doen of een programma nog moet starten. De
redenen die in de code staan: delen met het team, ook een teamtaak afvinken of iets terugzetten, kan op de server
ongeveer drie minuten duren (240 seconden); bij het bevestigen van een sleutel werkt de server meteen bij (120
seconden); de eerste vraag aan agenda of mail kan nog een programma moeten starten (90 seconden); een trage engine mag
bij het annuleren van een aanmelding de oorspronkelijke fout niet ophouden (3 seconden); en de eerste start kan het
programma van de engine nog installeren (20 seconden na een gemelde fout). Voor de overige waarden is geen reden
vastgelegd.

### 8.3 Verversen

"Elke" is hoe vaak de app vanzelf opnieuw vraagt. "Vers" is hoe lang een antwoord goed blijft als een scherm opnieuw opent.

| Lijst | Elke | Vers |
|---|---|---|
| Deelvoorstellen, voorkeursvoorstellen | 5 s | - |
| Wat op de gebruiker wacht; My agent en teamkennis | 10 s | 5 s |
| Voor jou (de dag) | 15 s | 5 s |
| Runs van een routine | 15 s | - |
| Samenvatting van een project | 20 s | - |
| Recente sessies; alle sessies per project; opnames **[OP SLOT]** | 30 s | 10 s |
| Routines | 30 s | - |
| Connecties, zolang er één bezig is | 1 s | - |
| Projecten; bestanden van een project | - | 15 s |
| Geschiedenis; leesrechten; meegeleverde onderdelen | - | 10 s |
| Status; instellingen van Voor jou; dromen; links | - | 30 s |
| Verbruik; klanten; leden; opdrachten en skills in de composer | - | 60 s |
| Welke agent een sessie heeft | - | 5 minuten |

Een sessie die open staat, komt niet uit deze lijst maar uit de gebeurtenisstroom ([chat](../chat/spec.md)).

## 9. Kernbegrippen en toestanden

### 9.1 Wat het contract omvat

| Gebied | Wat een scherm ermee kan | Waar de betekenis staat |
|---|---|---|
| Status en keys | status lezen; key koppelen en loskoppelen, voor de gebruiker of per project; modellen verversen | [litellm-en-keys](../litellm-en-keys/spec.md), [modellen](../modellen/spec.md) |
| Projecten | lijst, maken, My agent maken, wijzigen, standaardmodel, verwijderen, samenvatting, verbruik, exporteren | [projecten](../projecten/spec.md), [onboarding](../onboarding/spec.md) |
| Sessies | lijst, recent, vastgemaakt, maken, naam wijzigen, verwijderen, vastmaken, archiveren, notitie, berichten, sturen, stoppen, verdergaan in een kopie, terugdraaien en dat ongedaan maken, zoeken | [sessies](../sessies/spec.md), [chat](../chat/spec.md) |
| Groepen | lijst, maken, naam wijzigen, verwijderen, ordenen, een sessie erin zetten | [sessies](../sessies/spec.md) |
| Wat wacht | één lijst van alles wat de gebruiker moet zien | [voor-jou](../voor-jou/spec.md) |
| Toestemmingen en vragen | lezen; toestaan (één keer, altijd), weigeren; antwoorden, afwijzen | [chat](../chat/spec.md) |
| Gebeurtenissen | per project meeluisteren | [chat](../chat/spec.md) |
| Composer | agents, opdrachten en skills, uploaden | [chat](../chat/spec.md) |
| Configuratie | instructies, skills, opdrachten, connecties, wat de AI zonder vragen mag (run mode), extra mappen, bestanden, handelingen | [werkwijzen-en-skills](../werkwijzen-en-skills/spec.md), [connecties](../connecties/spec.md), [engine-en-toegang](../engine-en-toegang/spec.md), [documentpaneel](../documentpaneel/spec.md) |
| Persoonlijke connecties **[VLAG UIT]** | lijst, maken, wijzigen, verwijderen, opnieuw verbinden, per project uitzetten | [personal-connections](../personal-connections/spec.md) |
| Routines | lijst, maken, wijzigen, verwijderen, nu draaien, runs | [routines](../routines/spec.md) |
| My agent en teamkennis | My agent, teamkennis **[VLAG UIT]**, geschiedenis, deelvoorstellen **[VLAG UIT]**, naam en e-mail, eigen skills, dromen | [my-agent](../my-agent/spec.md), [my-agent-opslag](../my-agent-opslag/spec.md), [teamkennis](../teamkennis/spec.md), [dromen](../dromen/spec.md) |
| Voor jou en Taken | de dag, instellingen, taken, focus, kaarten, dagplan, rondes | [voor-jou](../voor-jou/spec.md), [taken](../taken/spec.md), [agent-rondes](../agent-rondes/spec.md) |
| Instellingen | omgevingsvariabelen, versies | [instellingen](../instellingen/spec.md) |
| Desktop | map kiezen, tonen, openen, een webadres openen | [desktop-en-verpakking](../desktop-en-verpakking/spec.md) |
| Opnames, leden **[OP SLOT]** | lijst, verslag, nakijken, aan een project koppelen; leden lezen | [opnames](../opnames/spec.md), [projecten](../projecten/spec.md) |
| Links en klanten | links lezen, toevoegen, verwijderen; bestaande klanten | [projecten](../projecten/spec.md) |
| Feedback | gegevens verzamelen en bewaren | [feedback](../feedback/spec.md) |

### 9.2 De negentien mogelijkheden

| Mogelijkheid | Echte app | Demo | Zonder deze mogelijkheid |
|---|---|---|---|
| `routines` | als de server het heeft | aan | slot met zin |
| `brains` | als de server het heeft | aan | geen My agent, geen nieuwe projecten |
| `today` | als de server het heeft | aan | Voor jou en Taken zonder de dag en de taken |
| `harness` | als de server het heeft, en `brains` | aan | geen eigen skills voor alle projecten, geen vaste agent |
| `teamKnowledge` | wat de server zegt **[VLAG UIT]** | aan; `?teamKnowledge=0` | teamkennis is nergens te zien |
| `remotePersonalStorage` | wat de server zegt **[VLAG UIT]** | aan; `?remotePersonalStorage=0` | My agent alleen lokaal |
| `personalConnections` | wat de server zegt **[VLAG UIT]** | aan; `?personalConnections=0` | alleen connecties per project |
| `suggestedConnections` | uit de build | acht voorbeelden | geen voorstellen |
| `usage` | altijd uit **[OP SLOT]** | aan | slot met zin |
| `contentSearch` | altijd uit **[OP SLOT]** | aan | niet zoeken in berichten, alleen in titels en, op "Sessions", projectnamen (FR-038) |
| `globalConfig` | altijd uit **[OP SLOT]** | aan | opdrachten voor alle projecten alleen lezen |
| `links` | alleen op dit apparaat | op de "server" van de demo | slot met zin |
| `projectMeta` | alleen op dit apparaat | op de "server" van de demo | geen scherm vraagt ernaar |
| `folderPicker`, `revealPath` | aan in de desktop-app | uit | die knoppen zijn er niet |
| `recordings`, `members`, `sharing` | uit **[OP SLOT]** | uit **[OP SLOT]** | slot met zin; bij leden alleen de gebruiker zelf |
| `notifications` | uit | uit | geen scherm vraagt ernaar |

"Altijd uit" bij `usage` en `contentSearch`, en "alleen op dit apparaat", komt doordat één route op de server ontbreekt
(BG-01). De schakelaars voor de vlaggen staan in [releaseschakelaars](../releaseschakelaars/spec.md). De vierde
vlag, `bonzaiworkRootChats`, heeft geen mogelijkheid in dit contract.

### 9.3 Vaste waarden en volgorde

- **Kleuren van een project:** jade, sage, blue, violet, amber, orange, tomato, pink, cyan.
- **Iconen:** folder, briefcase, file-text, chart, megaphone, users, scale, lightbulb, book, calendar, mail, code.
- **Stand van een sessie:** rust, loopt, wacht, mislukt.

| Van | Naar | Wanneer |
|---|---|---|
| elke stand | loopt | een bericht is gestuurd, of de engine meldt een start |
| loopt | wacht | er staat een toestemming of vraag open |
| wacht | loopt | die is beantwoord |
| loopt | rust | klaar, gestopt of onderbroken |
| loopt | mislukt | de beurt eindigt met een fout |

- **Stand van de engine:** klaar, start, mislukt. De app begint met "klaar" (reden niet vastgelegd). Van "mislukt" komt zij
  alleen af als de gebruiker het opnieuw laat proberen.
- **Volgorde van wat wacht:**
  1. toestemmingen en vragen, samen, omdat beide de AI tegenhouden;
  2. meldingen over de eigen bestanden van de server, omdat ze zeldzaam zijn en alles raken (`G82`);
  3. deelvoorstellen;
  4. uit de wereld: een afspraak (die heeft een klok), dan een bericht, dan een toezegging;
  5. mislukte sessies;
  6. routines: aandacht nodig, mislukt, gemist;
  7. My agent of teamkennis met een conflict of fout;
  8. voorkeursvoorstellen.

  Binnen een groep staat de nieuwste eerst. Bij routines en bij wat uit de wereld komt, geldt dat per reden of soort:
  eerst alle routines die aandacht nodig hebben, dan de mislukte, dan de gemiste.

- **Een uitkomst van een deelvoorstel** ("conflict" of "mislukt") staat er alleen als zij later kwam dan de klik van de
  gebruiker, of als het voorstel geen notities meer heeft, en dan hoogstens 24 uur. De melding dat opslag verloren is,
  staat er niet bij: die zegt de eerste start. (code)

### 9.4 Elke foutcode en haar zin

**De verbinding, de server en rechten**

| Code | Zin |
|---|---|
| `network` | "The local server is not reachable. Check that Bonzai is still running." |
| `unauthorized` | "The local server does not recognize this app. Restart Bonzai." |
| `forbidden` | "The local server does not allow this." |
| `read_only` | "This computer is read-only." |
| `write_denied` | "The local server did not allow this change." |
| `workspace_unauthorized` | "This app does not have access to this project." |
| `organization_policy_denied` | "Your organization's policy does not allow this." |
| `organization_model_denied` | "Your organization's policy does not allow this model." |
| `policy_unavailable` | "Your organization's policy cannot be loaded right now. Try again shortly." |
| `request_aborted` | "The request was stopped." |
| `internal_error` | "The local server stopped unexpectedly. Try again." |
| `invalid_response` | "The local server sent an unexpected answer. Try again." |
| `done_unread` | "This went through, but the answer could not be read. Refresh the list." |
| `unsupported` | "This is not available in this version of Bonzai yet." |
| `feature_disabled` | "This is not available in this version of Bonzai yet." |

**De engine en het model**

| Code | Zin |
|---|---|
| `starting` | "Bonzai is still starting. Try again in 30 seconds." |
| `engine_v2_preview_not_running` | "Bonzai is still starting. Try again in 30 seconds." |
| `engine_failed` | "Bonzai could not start. Close Bonzai and open it again." |
| `opencode_unreachable` | "Bonzai is not responding. Try again shortly." |
| `opencode_request_failed` | "Bonzai could not do this. Try again." |
| `invalid_engine_response` | "Bonzai gave an unreadable answer. Try again." |
| `workspace_run_mode_unsupported` | "This run mode is not available in this version." |
| `model_unavailable` | "This model is not available for this project. Choose another model." |
| `litellm_unreachable` | "The server for your agent is not reachable. Check your connection and try again." |
| `invalid_key` | "Paste a Bonzai Key." |
| `key_rejected` | "This Bonzai Key is not accepted. Check it and try again." |

**Iets bestaat niet meer, is veranderd of klopt niet**

| Code | Zin |
|---|---|
| `not_found` | "This no longer exists. Refresh the list." |
| `workspace_not_found` | "This project no longer exists." |
| `session_not_found` | "This session no longer exists." |
| `file_not_found` | "This file no longer exists." |
| `skill_not_found` | "This skill no longer exists." |
| `env_not_found` | "This setting no longer exists." |
| `conflict` | "Someone else changed this at the same time. Refresh and try again." |
| `file_changed` | "This file has changed in the meantime. Refresh and try again." |
| `workspace_changed` | "This project has changed in the meantime. Refresh and try again." |
| `path_exists` | "Something with that name already exists." |
| `file_too_large` | "This file is too large to upload." |
| `invalid_path` | "This location is not valid." |
| `path_outside_workspace` | "This location is outside the project's folder." |
| `invalid_skill_name` | "Use lowercase letters, numbers and hyphens in the name." |
| `invalid_env_key` | "Use uppercase letters, numbers and underscores in the name." |
| `invalid_payload` | "This information is not valid. Check what you entered." |
| `invalid_json` | "This information is not valid. Check what you entered." |
| `invalid_body` | "This information is not valid. Check what you entered." |
| `invalid_url` | "This is not a valid link. Use a web address that starts with https://" |
| `open_failed` | "The link did not open in your browser. Try again." |

**Sessies, skills en vragen**

| Code | Zin |
|---|---|
| `team_context_blocked` | "Bonzai couldn't prepare this project safely. Reopen the project and try again." |
| `question_answered` | "This question has already been answered." |
| `skill_permission` | "This skill asks for permission first. Nothing was sent; allow the skill and send again." |
| `skill_denied` | "This skill is not allowed in this project. Nothing was sent." |
| `chat_running` | "A session is still running. Wait until it is done and try again." |
| `not_ready` | "The report is not ready yet. Try again shortly." |

**Connecties**

| Code | Zin |
|---|---|
| `invalid_mcp_name` | "Use lowercase letters, numbers and hyphens in the name." |
| `invalid_mcp_config` | "This connection is not valid. Check the address or command." |
| `mcp_tools_not_ready` | "The connection is saved, but is not ready yet. Try again shortly." |
| `connection_exists` | "You already have a connection with this name. Choose another name." |
| `invalid_connection` | "This connection is not valid. Check the address or command." |
| `unsupported_field` | "A personal connection is an address or a command. Headers and keys are not supported here." |
| `connections_store_unreadable` | "Your connections cannot be read right now. Close Bonzai and open it again." |
| `connection_not_turned_off` | "This connection could not be turned off in this project, so it stays on. Try again." |
| `connection_removal_incomplete` | "The connection was removed, but some projects still had it. They lose it within a minute." |
| `connection_not_applied` | "The connection did not start again. Try again shortly." |
| `connection_sign_in_failed` | "Sign-in didn’t finish. Choose Sign in again to retry." |
| `connection_sign_in_expired` | "Sign-in expired. Choose Sign in again to retry." |
| `connection_sign_in_unavailable` | "This connection doesn’t offer browser sign-in. Check how it’s set up." |

**Projecten en My agent**

| Code | Zin |
|---|---|
| `invalid_name` | "This name cannot be used for a folder. Use letters or numbers." |
| `name_too_long` | "This name is too long. Keep it to 80 characters or fewer." |
| `project_exists` | "A project with this name already exists, perhaps among the archived projects. Choose another name." |
| `personal_missing` | "Your agent is not ready yet. Refresh the page and try again." |
| `personal_required` | "You cannot remove or archive your agent: every Bonzai session uses it." (de app weigert zelf). Bij loskoppelen toont de demo "You cannot disconnect your agent: every Bonzai session uses it."; de server stuurt daar een eigen zin mee, en die is Nederlands |
| `folder_required` | "Choose a folder for your agent." De eerste start toont een eigen zin (FR-075) |
| `invalid_folder` | "Choose a folder." |
| `cloud_folder` | "This folder is already managed by a cloud service. Choose a folder outside iCloud, OneDrive or Dropbox." |
| `personal_exists` | "You already have My agent." |
| `invalid_workspace` | "Choose a project." |
| `dreaming_killed` | "Dreaming is turned off for Bonzai on this computer." |

**Teamkennis en deelvoorstellen**

| Code | Zin |
|---|---|
| `brain_not_found` | "This project has no team knowledge." |
| `invalid_author` | "Enter a name and email address." |
| `author_missing` | "Enter your name and email address first in Settings › My agent. Your team sees it when you share." |
| `link_invalid` | "Paste the link you received from your administrator; it starts with https://" |
| `link_empty` | "Paste the link you received from your administrator." |
| `link_unsupported` | "This link does not work. Paste the link you received from your administrator; it starts with https://" |
| `link_credentials` | "This link contains a password. Paste the link without a password; your administrator can help." |
| `host_key_mismatch` | "The server identifies itself differently than when you trusted it. Test the link again, and ask your administrator if that is right." |
| `invalid_decision` | "Choose take over or reject." |
| `unsupported_strategy` | "This way of combining is not available." |
| `already_shared` | "This project already has team knowledge." |
| `not_a_project_folder` | "Only a project in My agent can receive team knowledge." |
| `receive_only` | "The team knowledge is receive-only; you cannot send anything here." |
| `job_not_found` | "Adding was interrupted. Try again." |
| `proposal_not_found` | "This proposal no longer exists. Check whether there is a new proposal." |
| `version_missing`, `share_changed` | "This proposal has changed. Review it again." |
| `share_decided` | "This proposal has already been handled." |

De zinnen voor waarom een link niet werkt, waarom bijwerken stopte en waarom teamkennis niet in een project staat, horen
bij [teamkennis](../teamkennis/spec.md) en [my-agent-opslag](../my-agent-opslag/spec.md). Elke groep daarvan heeft ook
een algemene zin voor een onbekende code. De codes `host_known`, `host_not_changed` en `not_shared` horen bij
teamkennis; zij staan in het [plan van teamkennis](../teamkennis/plan.md).

**Routines**

| Code | Zin |
|---|---|
| `invalid_schedule` | "This schedule is not valid. Choose another time." |
| `invalid_routine` | "A routine needs a name and a prompt." |
| `routine_not_found` | "This routine no longer exists." |
| `run_interrupted` | "Bonzai was closed during this run." |
| `run_start_failed` | "This run could not start. Try again." |
| `run_prompt_failed` | "The prompt of this run did not arrive. Try again." |
| `run_lost` | "The end of this run did not come in. Open the session to see how far it got." |

**Voor jou en Taken**

| Code | Zin |
|---|---|
| `today_unavailable` | "This version of the local server does not have For you and Tasks yet. Update Bonzai." |
| `today_off` | "Your agent is off. Turn it on in Settings › For you and Tasks." |
| `invalid_date` | "This date is not valid. Choose another day." |
| `todo_not_found` | "This task is no longer there. The list has been updated." |
| `invalid_todo` | "A task needs text." |
| `project_not_found` | "This project has no task list of its own in My agent." |
| `no_personal_brain` | "Your agent is not ready yet, so there is no place for this task." |
| `not_own` | "This task is already with the team." |
| `no_project` | "This task does not belong to a project, so there is no team to share with." |
| `item_not_found` | "This card is no longer there." |
| `no_reply` | "There is no reply to send on this card." |
| `empty_reply` | "Write a reply first." |
| `round_not_found` | "This round of your agent no longer exists." |
| `empty_thought` | "Write what you want to park first." |
| `send_failed` | "Could not send it. Try again." |
| `mail_failed` | "Your mail cannot be read right now. Try again shortly." |
| `calendar_failed` | "Your calendar cannot be read right now. Try again shortly." |
| `connector_off` | "This connection is off. Turn it on in Settings › For you and Tasks." |
| `connector_not_configured` | "This connection is not set up yet. Set it up in Settings › For you and Tasks." |
| `not_a_commitment` | "This card is not a commitment you made." |

### 9.5 Waarom een beurt mislukte

De app kijkt in deze volgorde naar de fout van de engine. De eerste regel die past, telt.

| Herkenning | Soort |
|---|---|
| de gebruiker stopte zelf | geen fout |
| de tekst noemt `key_missing` of "no key" | geen key |
| de tekst noemt "budget" | budget op |
| status 401 of 403, of de tekst noemt `key_rejected`, "invalid api key" of "authentication" | key geweigerd |
| status 429, of de tekst noemt "rate limit" | te veel vragen |
| de tekst noemt "model", met status 400 of 404, "not found" of "invalid model" | model niet beschikbaar |
| status 502, 503 of 504, of de tekst noemt `litellm_unreachable`, "econnrefused" of "fetch failed" | AI-server niet bereikbaar |
| al het andere | onbekend |

### 9.6 De plannen van de nagespeelde AI

**[DEMO]** De eerste regel die past, wint. Hoofdletters tellen niet.

| Nr | In het bericht | Wat de AI doet |
|---|---|---|
| 1 | begint met `/delen` of `/share` | vraagt wat er gaat, leest de teamkennis, legt een deelvoorstel klaar |
| 2 | "budget op" of `#budget` | mislukt: budget op |
| 3 | `#fout` | mislukt: AI-server niet bereikbaar |
| 4 | "twee versies samen" | voegt twee versies van een notitie samen |
| 5 | een woord dat met "retour" begint, of `#brein` | leest de teamkennis van een ander project, na toestemming |
| 6 | "offerte" | gebruikt een skill, leest twee bestanden, toont een tabel met totaal € 2.312,50 zonder en € 2.798,13 met btw, en schrijft een bestand onder `offertes/` na toestemming |
| 7 | "e-mail", "mail", "brief" of "bericht aan" | vraagt "Toon", schrijft dan een brief |
| 8 | zoeken, onderzoek, concurrent, markt, nieuws, vergelijken of web | speelt een zoekopdracht en drie webpagina's na, en toont een tabel van vijf rijen |
| 9 | samenvatten of overzicht | geeft een samenvatting |
| 10 | plan of checklist | schrijft een bestand onder `planning/` na toestemming |
| 11 | iets anders | een algemeen antwoord in drie stappen |

De vaste zinnen als delen niet kan:

- in My agent: "Mijn agent deelt met niemand, dus hier is geen team om mee te delen. Delen met een team doe je in een
  gesprek van een project met teamkennis.";
- zonder teamkennis: "Dit project heeft nog geen teamkennis, dus er is niemand om mee te delen. Je kunt die toevoegen bij
  Instellingen › Teamkennis van het project."

Tempo: 450 milliseconden vóór het antwoord begint, daarna drie woorden per 28 tot 58 milliseconden.

### 9.7 De demoschakelaars

**[DEMO]** Alle staan vóór de `#`, bijvoorbeeld `http://127.0.0.1:5183/?brein=conflict`.

| Schakelaar | Waarde | Wat er te zien is |
|---|---|---|
| `demo` | `leeg` of `empty` | vóór de eerste start |
| `sleutel` of `keyMode` | `gebruiker` of `user` | één key voor de gebruiker in plaats van één per project |
| `engine` | `v2` | de run mode is niet te kiezen en de lijst met extra mappen staat op slot (FR-093) |
| `voorkeur` | `geen` of `none` | de voorkeursmodellen worden niet aangeboden |
| `auto` | `deels` | twee van de vier Auto-modellen ontbreken |
| `teamKnowledge`, `remotePersonalStorage`, `personalConnections` | `0` | die functie uit, zoals in de eerste release |
| `agent` | `uit` | de agent van de dag staat uit |
| `agent` | `leeg` | hij staat aan, maar vond niets |
| `agent` | `avond` | het einde van de werkdag |
| `taak` | `veranderd`, `offline`, `geen-auteur`, `geweigerd`, `geen-laag` | een teamtaak afvinken of delen mislukt: veranderd, geen verbinding, geen naam ingesteld, een geheim in de tekst (al in de voorvertoning, `G94`), geen teamkennis |
| `terugzetten` | `veranderd`, `offline`, `weghalen` | terugzetten mislukt: de notitie is veranderd, geen verbinding, of terugzetten zou de notitie weghalen |
| `delen` | `conflict`, `geweigerd`, `geheim` | delen mislukt: iemand anders wijzigde het, alleen lezen, een geheim op regel 3 |
| `delen` | `wacht` | 12 seconden wachten op verbinding, dan een conflict |
| `delen` | `naam` | de deelkaart vraagt eerst naam en e-mail |
| `delen` | `herstart` | een voorstel dat na een herstart mislukte |
| `opslag` | `hersteld`, `kwijt`, `delen-opzij`, `voorkeuren-opzij`, `niet-bewaard` | meldingen over de eigen bestanden van de server; bij `kwijt` is My agent weg en begint de eerste start (`G82`, `G89`) |
| `brein` | `conflict` | My agent: een conflict met een ander apparaat |
| `brein` | `geheim` | My agent: een geheim in een notitie, met een kaart om de AI te vragen (`A67`) |
| `brein` | `sleutel-eigen` | My agent: de server meldt zich met een andere sleutel |
| `brein` | `voorkeur` | My agent: één voorkeursvoorstel |
| `brein` | `dromen` | My agent: dromen aan, twee voorstellen |
| `brein` | `dromen-slot` | My agent: dromen door de beheerder uitgezet |
| `brein` | `offline`, `achter`, `bezig` | teamkennis: geen verbinding, twee wijzigingen achter, bezig met bijwerken |
| `brein` | `fout` | teamkennis: andere sleutel, niet na te gaan |
| `brein` | `instellingen` | teamkennis: instellingen veranderd, te herstellen |
| `brein` | `sleutel`, `sleutel-anders`, `sleutel-leeg`, `sleutel-nagaan` | teamkennis: andere sleutel, te bevestigen; bij bevestigen weer een andere; de server biedt niets aan; eerst 8 seconden controleren (`G96`) |

De toestanden van teamkennis staan bij het voorbeeldproject Offertes 2026.

**Woorden in een link bij het toevoegen van teamkennis:**

| Woord | Wat er gebeurt |
|---|---|
| geen webadres en geen git-adres | de link klopt niet |
| `geen-toegang` | het account heeft geen toegang |
| `veranderd` | de server meldt zich anders; niet te bevestigen |
| `vergrendeld` | de toegang op deze computer is vergrendeld |
| een andere server dan gitlab.com of github.com | een onbekende server, met een code om te bevestigen |
| `leeg` of `nieuw` | een lege plek, die de app inricht |
| `geen-brein` | ophalen mislukt: er staat iets anders |
| `onderbroken`, `mislukt`, `onbereikbaar` | ophalen mislukt de eerste keer, daarna lukt het |

### 9.8 De gezaaide gegevens

**[DEMO]** De voorbeelden hebben hun datums ten opzichte van nu.

- **Projecten (8):** Offertes 2026 (vastgemaakt, met teamkennis), Marketing Q4 (vastgemaakt), Klantenservice (met
  teamkennis, eigen model met lage effort), Financiën en administratie (budget op, een kapotte connectie, run mode
  "Always ask first"), Website-teksten (zonder key), Werkplek vernieuwen (vastgemaakt, met documenten), My agent, en
  Verhuizing kantoor (gearchiveerd).
- **Sessies (17):** onder andere één die op toestemming wacht, één die op een antwoord wacht, één die loopt en na 1,2 seconde
  zichtbaar verdergaat, één die mislukt is op budget, één uit een routine met een deelsessie, één met een mislukte stap, één
  gearchiveerd en drie vastgemaakt.
- **Routines (4):** elke maandag 08:30 (actief), werkdagen 09:00 (laatste keer gemist omdat de app dicht was), vrijdag 16:00
  (vraagt aandacht: model niet beschikbaar), elke drie uur tussen 9 en 18 (uit).
- **Teamkennis:** twee notities bij Offertes 2026 en één bij Klantenservice, met een inhoudsopgave en instructies. Auteurs
  heten "Een collega", "De boekhouder" en "Jij".
- **De dag:** tien taken (vier van het team, zes eigen), een afspraak over 20 minuten, een mail met een concept, een
  toezegging, een dagplan van drie blokken, twee afgeronde taken en één verstuurd bericht. De agent, de agenda en de mail
  staan aan; in de echte app beginnen die uit.
- **Voorbeeldconnecties:** bij Offertes 2026 één verbonden en één die aanmelden vraagt, bij Marketing Q4 één verbonden
  en één uit, bij Financiën en administratie één kapotte. De andere projecten hebben er geen. Persoonlijke connecties
  beginnen leeg.
- **Modellen (13):** de vier van Auto (`bonzai-executor`, `bonzai-analyst`, `bonzai-explorer`, `bonzai-architect`),
  zonder effort, en negen andere: zeven met twee of meer verzonnen standen voor effort, twee zonder. Een project begint
  op Auto · Executor, behalve Klantenservice en Financiën en administratie, die een eigen model met effort hebben. Met
  `?auto=deels` ontbreken Analyst en Architect.
- **Links:** drie bij Offertes 2026, twee bij Marketing Q4, twee bij Werkplek vernieuwen.
- **Klanten:** "Een praktijk" bij Website-teksten en "Een stichting" bij Werkplek vernieuwen.
- **Groepen:** "Nieuwe klanten" en "Opvolging" bij Offertes 2026, "Social" bij Marketing Q4.
- **Skills en opdrachten:** twee skills en twee opdrachten bij Offertes 2026, één skill bij Marketing Q4, één skill en
  één opdracht voor alle projecten, en één eigen skill in My agent.
- **Verbruik:** bij vier projecten (zie FR-158); Financiën en administratie staat op € 50 van € 50.
- **De letterlijke teksten** staan in `apps/bonzaiwork/src/backend/demo/seed.ts` en `extras.ts`. Bij herbouw zijn zij
  vrij te kiezen, zolang er geen namen in staan (FR-126).
- **Opnames (5) [OP SLOT]:** wel aanwezig, maar in de demo niet te zien.
- **De gebruiker** heet "Jij", met een voorbeeldadres. Met `?demo=leeg` is er geen naam.
- **Met `?demo=leeg`** zijn er wel één skill en één opdracht voor alle projecten, en twee voorbeeldvariabelen.

### 9.9 Wat waar bewaard wordt

| Gegeven | Echte app | Demo |
|---|---|---|
| Beschrijving, kleur, icoon, klant, links, vastgemaakt, archief, notities | in de app, op dit apparaat, per adres van de lokale server | in de browser |
| Mislukte sessies | in de app, op dit apparaat | in de browser |
| Afgewezen deelvoorstellen, sterren bij modellen | in de app, op dit apparaat | dezelfde plek; herstarten wist ze |
| Welke projecten al eenmalig naar Auto · Executor gezet zijn ([modellen](../modellen/spec.md)) | in de app, op dit apparaat | niet van toepassing |
| Projecten, sessies, instellingen en de rest | op de lokale server en de engine | in de browser |
| "Altijd toestaan" | in de engine | tot de pagina herlaadt |
| De dag | in My agent op de server | in de browser, elke dag nieuw |

De demo bewaart de hoofdgegevens 0,4 seconde na de laatste wijziging en bij het sluiten, en My agent, teamkennis en de
dag meteen. Van een routine bewaart zij hoogstens 50 runs, van een project hoogstens 100 handelingen.

## 10. Succescriteria

Voor deze specificatie is niets gestart en zijn er geen tests gedraaid. "Test aanwezig" betekent: er staat een test in de
repository die dit bewaakt, volgens het lezen van die test.

| ID | Criterium | Hoe gemeten | Stand op 25 december 2026 |
|---|---|---|---|
| **SC-01** | Elk scherm werkt in beide uitvoeringen zonder eigen uitzondering | Loop alle schermen na in de demo en in de desktop-app | **[NIET GEMETEN]**. Ongeveer 28 testbestanden van schermen draaien op de demo |
| **SC-02** | Met de vlaggen uit gaat er geen vraag over het team of een server buiten de computer uit | Test die alle routes bijhoudt | Test aanwezig |
| **SC-03** | De gebruiker ziet nooit een ruwe zin van de server bij een bekende code | Test over de codes | Test aanwezig |
| **SC-04** | Dezelfde weigering geeft in demo en echt dezelfde zin | Test op deelvoorstellen | Test aanwezig voor delen; niet voor elke code |
| **SC-05** | Bij een eerste start ziet de gebruiker geen fout zolang de engine binnen twee minuten klaar is | Installeer op een schone computer en begin meteen een sessie | **[NIET GEMETEN]**; geen test voor het lange wachten gevonden |
| **SC-06** | Een nieuwe toestemming staat binnen ongeveer 10 seconden op Voor jou | Klok het met een sessie in een ander project | **[NIET GEMETEN]**; de tijd volgt uit het verversen |
| **SC-07** | Na het uitzetten van teamkennis staat er niets van het team meer in beeld | Test met een gevulde lijst | Test aanwezig |
| **SC-08** | De demo opent zonder installatie, server of key | Open het adres in een verse browser | **[NIET GEMETEN]** voor deze specificatie |
| **SC-09** | Elke schakelaar uit §9.7 zet de genoemde toestand neer | Loop de tabel na | Tests aanwezig voor een deel van `brein`, `delen`, `taak`, `terugzetten` en `opslag`; de rest niet |
| **SC-10** | De demo noemt geen persoon of organisatie | Lees de zaadgegevens | Gedaan in fase 7 (`G103`); de adressen in de zoekstap zijn een open vraag (OV-07) |
| **SC-11** | De keuze tussen live en demo klopt in alle vier de gevallen | De vier gevallen uit US-1 | Geen test |

## 11. Randgevallen

| ID | Situatie | Wat er gebeurt | Herkomst |
|---|---|---|---|
| **RG-01** | De server antwoordt bij de start pas na vijf seconden | De functie geldt als afwezig tot de app opnieuw opent | code, afgeleid |
| **RG-02** | De server zegt bij de startvraag zelf dat hij nog start | Ook dat leest de app als afwezig, omdat het wachten dan nog niet kan | code, afgeleid; niet nagebootst |
| **RG-03** | Een route antwoordt bij de start met een fout, zoals "mag niet" | De functie geldt als aanwezig; de fout komt pas bij gebruik | code |
| **RG-04** | De server noemt alleen teamkennis en niet de eigen online opslag | Beide gelden als uit | test |
| **RG-05** | De lokale server krijgt een ander poortnummer | Kleur, klant, links, pinnen en archief lijken weg: ze horen bij het oude adres. Of het poortnummer in de praktijk wisselt, is niet vastgesteld | code, afgeleid |
| **RG-06** | De engine komt na een mislukte start alsnog op | De app blijft de fout tonen tot de gebruiker opnieuw laat proberen | code |
| **RG-07** | De server begint op tijd met antwoorden, maar is daarna traag | De wachttijd telt alleen tot het begin van het antwoord; het lezen zelf heeft geen grens | code |
| **RG-08** | Een project is gemaakt, maar het standaardmodel zetten mislukt | Het project is er, zonder dat model. De gebruiker krijgt geen melding | code |
| **RG-09** | De gebruiker heeft zelf een project "OpenWork Chat" in een andere map | Dat blijft zichtbaar | test |
| **RG-10** | Een vastgemaakte sessie bestaat niet meer | De app maakt haar los. Bij een andere fout laat zij haar alleen deze keer weg | code |
| **RG-11** | Een vastgemaakte sessie is ouder dan de eerste 60 | Zij staat er toch: de app haalt haar apart op | test |
| **RG-12** | De lijst met opdrachten is leeg omdat de engine de map nog niet kent | De app vraagt na 250 en 750 milliseconden nog eens | code |
| **RG-13** | Een oudere of nieuwere engine leest een ander veld voor het antwoord op een toestemming | De app stuurt beide velden | code |
| **RG-14** | Een antwoord bevat My agent of teamkennis in een stand die de app niet kent | Dat onderdeel staat niet in de lijst | code, test |
| **RG-15** | Een werkruimte staat niet op deze computer | De app toont haar niet als project | code |
| **RG-16** | Een webadres opent niet in de browser | "The link did not open in your browser. Try again." Start de browser nog, dan is dat geen fout | code |
| **RG-17** | De server heeft geen route voor feedback | Het venster gaat door zonder bestanden | code; [feedback](../feedback/spec.md) |
| **RG-18** | Iemand vult in de demo een echte key in | De demo neemt haar aan als zij met `sk-` begint, en bewaart haar leesbaar in de browser. Zij stuurt haar nergens heen | code |
| **RG-19** | De demo staat over middernacht open | Overslaan en het dagplan gelden niet meer; de rest van de dag wordt pas opnieuw gezaaid bij het laden | code, afgeleid |
| **RG-20** | De kijker vraagt twee keer dezelfde teamkennis op | Er loopt één keer ophalen; de tweede vraag sluit daarbij aan | code |
| **RG-21** | De kijker zet een notitie van het team terug die hij niet kent van vroeger | Er komt een regel in de geschiedenis, de tekst verandert niet | code |
| **RG-22** | De kijker wijzigt zijn naam terwijl een voorstel open staat | "This proposal has changed. Review it again." | code, test |
| **RG-23** | De demo staat in twee vensters open | Ze overschrijven elkaars gegevens | code, afgeleid |

## 12. Bekende grenzen

| ID | Grens | Gevolg | Stand |
|---|---|---|---|
| **BG-01** | De route voor projectgegevens die het contract noemt, bestaat in geen enkel pakket. De app heeft de code ervoor wel | Kleur, icoon, beschrijving, klant, links, pinnen, archief en notities staan op één apparaat en zijn weg als de opslag gewist wordt. Verbruik, zoeken in berichten en een volledige samenvatting werken nooit in de echte app | Bij herbouw is dit een besluit, geen detail (OV-01) |
| **BG-02** | Wat de server kan, vraagt de app één keer, met vijf seconden geduld. De server mag een vraag tijdens zijn start 30 seconden vasthouden | Bij een trage start lijken My agent, routines of Voor jou te ontbreken tot de app opnieuw opent. Er staat dan een slot dat niet klopt | Niet opgelost; hoe vaak het voorkomt is **[NIET GEMETEN]** |
| **BG-03** | Een andere zichtbaarheid van een project valt zonder melding weg | Alleen merkbaar als een scherm haar toch aanbiedt; dat doen de schermen niet | Bewust (`V2-6`) |
| **BG-04** | De grenzen van 4.000 berichten, 20.000 bestanden en 100 sessies in de samenvatting zegt de app nergens | Bij heel grote projecten mist er iets, zonder teken | Niet opgelost |
| **BG-05** | Lukt het lezen van een project of onderdeel niet, dan ontbreekt het in wat er wacht, zonder melding | Een vraag van de AI kan een tijd onzichtbaar zijn | Niet opgelost; reden niet vastgelegd |
| **BG-06** | Lukt de verbinding met de server bij de start helemaal niet, dan is er alleen een zin, geen knop | De gebruiker moet de app sluiten en opnieuw openen | Niet opgelost |
| **BG-07** | Een vraag met een onbekend soort veld toont de app niet | De sessie blijft wachten zonder dat de gebruiker weet waarop | Niet opgelost; of het in de praktijk voorkomt, is niet vastgesteld |
| **BG-08** | Alleen het apparaat waar een sessie mislukte, onthoudt dat | Op een ander apparaat of in een browser staat de mislukte sessie niet bij wat wacht | Hoort bij BG-01 |
| **BG-09** | Een standaardmodel dat bij het maken van een project niet gezet kan worden, geeft geen melding | De gebruiker ziet later een ander model dan hij koos | Niet opgelost |
| **BG-10** | De map van een verwijderd project blijft op schijf | Een nieuw project met dezelfde naam neemt die map over, met alles wat erin staat en met dezelfde identiteit. Sessies, routines en key horen er dan weer bij (afgeleid). De demo heeft geen schijf: daar is het nieuwe project leeg | Bewust; zie [projecten](../projecten/spec.md) (FR-016, FR-081, FR-135) |
| **BG-11** | Terugdraaien zet ook bestanden terug | De app moet dat zeggen | Deels geregeld. Bij "Undo" op een wijziging vraagt de app het vooraf. "Undo back to here" draait meteen terug en zegt het pas erna, met "Restore". Zie [chat](../chat/spec.md) (FR-079, FR-080, FR-088; `V3-9`) |
| **BG-12** | De app heeft het host-token en stuurt het bij elke vraag mee | Een AI met toegang tot de shell kan het lezen. Het host-token is hier dus een vangrail, geen slot | Zie [engine-en-toegang](../engine-en-toegang/spec.md) |
| **BG-13** | In de Engelse app staan nog Nederlandse woorden: "Nieuwe chat" als titel van een wachtende sessie zonder naam, "Jij" in de lijst van handelingen, "Mislukt" bij een stap zonder fouttekst | Rommelig; niet als bedoeld gedrag overnemen | Tegen `V3-2`; niet opgelost |
| **BG-14** | De mogelijkheden `notifications` en `projectMeta`, en het verwijderen en ordenen van groepen via dit contract, gebruikt geen scherm | Dode onderdelen van het contract | Kandidaat om weg te laten bij herbouw |
| **BG-15** | In het contract heet synchroniseren "share" | Een bouwer kan het verwarren met delen met het team | Naam verbeteren bij herbouw |
| **BG-16** | De oude engine (v1) draait mee naast v2. De app komt er niet | Of zij andere providers toelaat, is niet nagelopen | Zie [engine-en-toegang](../engine-en-toegang/spec.md) |
| **BG-17** | De demo bewijst niets over de echte app: geen git, geen engine, geen echte AI | Een scherm dat in de demo werkt, moet nog echt getest worden | Bewust |
| **BG-18** | Sommige dingen zijn in de demo makkelijker dan echt: samenvoegen lukt altijd, elke key geeft elk model, terugdraaien raakt geen bestanden, een voorstel overnemen haalt alleen de kaart weg en verandert geen bestand, en een skill overal gebruiken maakt een voorbeeldskill en laat het origineel altijd in het project staan. Andere dingen ontbreken: "Edit" op een eigen skill van My agent toont geen stappen, een nieuw commando voor alle projecten staat niet in de lijst in de instellingen, en in het menu met `/` ontbreken `brein-mensen` en de eigen skills van My agent | De demo laat die problemen niet zien, en bij skills toont zij minder dan de echte app ([werkwijzen-en-skills](../werkwijzen-en-skills/spec.md) BG-19) | De makkelijke dingen zijn bewust gelaten. Bij wat ontbreekt is de reden niet vastgelegd |
| **BG-19** | De demo zegt nergens welke key werkt | Een tester liep daarop vast (`G109`) | Niet opgelost |
| **BG-20** | "Restart demo" zet My agent en teamkennis niet terug, terwijl de tekst dat wel doet verwachten | Verwijderde teamkennis blijft weg; wie echt opnieuw wil beginnen, wist de opslag van de browser | OV-04 |
| **BG-21** | Na herladen krijgt een openstaande vraag altijd dezelfde brief als antwoord, welke vraag het ook was | Alleen in de demo merkbaar | Niet opgelost |
| **BG-22** | Van een verwijderd project blijven berichten, runs en bestanden in de opslag van de browser staan | Geen scherm toont ze; herstarten ruimt ze op | Alleen demo |
| **BG-23** | De demo kent de vlag `bonzaiworkRootChats` niet | Sessies die in de map van My agent draaien, zijn niet te bekijken in de demo | Zie [project-chat-root](../project-chat-root/spec.md) |
| **BG-24** | Er is geen schakelaar voor een trage server, een project dat niet laadt, of een slot op verbruik en zoeken | Die toestanden zijn alleen met tests of met de hand te maken | Niet gebouwd |
| **BG-25** | De AI leest bij delen een bestand van de teamkennis dat de voorbeelden niet hebben, en een routine zegt dat haar model ontbreekt terwijl de demo het aanbiedt | Kleine onjuistheden in de voorbeelden | Niet opgelost |
| **BG-26** | Een korte storing bij het lezen wist een onthouden mislukking (FR-064) | De mislukte sessie verdwijnt van Voor jou zonder dat iemand haar zag | Niet opgelost; afgeleid uit de code. Bij herbouw: alleen wissen als de sessie echt niet meer bestaat (404) |
| **BG-27** | Is het project bij het openen van de gebeurtenisstroom niet te vinden, dan probeert de app de stroom niet opnieuw te openen | Een open sessie blijft op "Reconnecting…" staan en krijgt geen gebeurtenissen tot het scherm opnieuw opent | Niet opgelost; afgeleid uit de code |
| **BG-28** | Wordt een skill bij een bericht geweigerd, dan is een deel van het versturen al gebeurd (FR-081) | De bijlagen blijven in de map van het project staan, en het model en de agent van de sessie zijn al gewijzigd | Niet opgelost; bij herbouw de vraag over skills vooraan zetten |
| **BG-29** | Skills die samen met een opdracht gekozen zijn, vallen zonder melding weg (FR-173) | De composer laat allebei kiezen, dus de gebruiker kan denken dat de AI de skill gebruikt | Niet opgelost; reden niet vastgelegd |
| **BG-30** | Is de reden van een mislukte sessie al bekend, dan controleert de app niet of de sessie intussen elders gelukt is (FR-064) | Een sessie die op een ander apparaat alsnog slaagt, blijft hier als mislukt bij wat wacht staan, tot de app haar ziet lopen of wachten, de gebruiker er hier een bericht in stuurt, zij hier verwijderd wordt, of zij niet te lezen is | Niet opgelost; afgeleid uit de code (K18) |

## 13. Waar de bronnen elkaar tegenspreken, en wat deze specificatie aanhoudt

| | Wat de bronnen zeggen | Deze specificatie houdt aan |
|---|---|---|
| **K1** | `live-doet-niet-alsof` zegt dat de demo opnames, leden en samen werken aanzet. `ontbrekende-server-routes.md`, `release-notes.md` en `apps/bonzaiwork/README.md` zeggen het ook. Fase 7 (`C3`, `A69`, `P46`) zegt van niet | De code: ze staan ook in de demo op slot (FR-125). De rest van dat besluit geldt nog |
| **K2** | `frontend-contract.md` noemt de clients van OpenWork als basis; `eigen-ui` zegt dat niets wordt overgenomen | Eigen clients (FR-006) |
| **K3** | `frontend-contract.md` noemt routines, My agent, teamkennis, Voor jou en feedback nog te bouwen, en heeft twee paragrafen 7.5 | Die routes bestaan. Alleen de route voor projectgegevens niet (BG-01) |
| **K4** | `frontend-contract.md` noemt twee redenen waarom een bestand niet gedeeld is, en een veld voor wie een conflict veroorzaakte. De app kent vier redenen en gebruikt dat veld niet | De code; de betekenis staat in [teamkennis](../teamkennis/spec.md) en [my-agent-opslag](../my-agent-opslag/spec.md) |
| **K5** | `apps/bonzaiwork/README.md` en commentaar in de code zeggen dat serverfouten Nederlands worden | Engels (`V3-2`, FR-049) |
| **K6** | `apps/bonzaiwork/README.md` noemt routines op slot en gebruikt oude schermnamen | Routines werken in de echte app; de namen van nu gelden |
| **K7** | `README.md` en `ontbrekende-server-routes.md` beschrijven dat de gebruiker een bestaande map kiest voor een project | Dat bestaat niet meer: elk project is een map in My agent ([projecten](../projecten/spec.md)) |
| **K8** | Commentaar bij het contract zegt dat een project verwijderen altijd eerst de teamkennis loskoppelt | Alleen als teamkennis aan staat (FR-073) |
| **K9** | Commentaar bij het contract noemt een oudere volgorde van wat wacht | De volgorde uit §9.3 |
| **K12** | `architectuur/ui-app.md` zegt dat de demo geen oude versies van notities bewaart | Sinds `A66` wel, voor wat in de demo zelf gewijzigd is (FR-136) |
| **K13** | De tekst bij "Restart demo" zegt dat alles terugkeert; de code laat My agent en teamkennis staan | De code, als bekende grens (BG-20) |
| **K14** | Het [plan van teamkennis](../teamkennis/plan.md) (9.5) zegt dat een conflict op teamkennis niet bestaat; de demo kan een conflict tonen | Beide kloppen: het plan bedoelt de toestand van teamkennis, de demo een conflict bij het delen |
| **K15** | Commentaar zegt dat `?engine=v2` ook de extra mappen uitzet | Dat klopt voor het scherm: run mode en extra mappen staan allebei op slot (FR-093). Het slot op de mappen volgt uit het antwoord over de run mode; de demo zelf blijft vragen over extra mappen beantwoorden |
| **K16** | De fout dat My agent er nog niet is, heeft in de code twee verschillende statusnummers (404 en 409), ook tussen de demo en de echte app | De code en de zin zijn gelijk en tellen; het nummer ziet de gebruiker niet |
| **K17** | `README.md` en `ui-v2.md` noemen maar een deel van de demoschakelaars | De lijst in §9.7, uit de code |
| **K18** | Het commentaar in de code zegt dat een onthouden mislukking vervalt als de geschiedenis van de sessie niet meer op een fout eindigt; de code kijkt daar alleen naar zolang de reden niet bekend is | De code (FR-064), als bekende grens (BG-30) |
| **K19** | Commentaar bij het wachten op de engine zegt dat de engine oudere geschiedenis zelf omzet als hij start | Dat is het gedrag van upstream met de gedeelde database. BonzaiWork geeft v2 een eigen database, dus sessies uit de gedeelde database komen er niet in (FR-041) |

K10 en K11 zijn vervallen: zij verwezen naar beschrijvingen die niet in de repository te vinden zijn.

## 14. Open vragen

- **OV-01** **[OPEN]** Komt er een plek op de server voor kleur, klant, links, pinnen, archief en notities? Zonder
  die plek raakt de gebruiker ze kwijt bij een ander apparaat of gewiste opslag, en blijven verbruik en zoeken in berichten
  op slot. Bij herbouw moet dit eerst beslist zijn.
- **OV-02** **[OPEN]** Moet de app opnieuw vragen wat de server kan als de server bij de start nog bezig was? Nu lijkt een
  trage start op een server die iets niet heeft (BG-02).
- **OV-03** **[OPEN]** **[NIET GEMETEN]** Werkt het kiezen van de run mode ("What your agent may do") ooit op engine v2?
  Nu niet: de server meldt "niet ondersteund" zolang sessies via v2 lopen, en v2 is de enige engine die de app gebruikt
  (FR-093).
- **OV-04** **[OPEN]** Moet "Restart demo" ook My agent en teamkennis terugzetten? Of moet de tekst zeggen wat blijft?
- **OV-05** **[OPEN]** Moet de demo standaard tonen wat de eerste release heeft? Nu staan in de demo drie functies aan
  die in de echte app achter een vlag uit staan, en drie die daar op slot staan: verbruik, zoeken in berichten en
  opdrachten voor alle projecten (FR-124).
- **OV-06** **[OPEN]** Blijven de voorbeelden voor opnames en leden in de demo staan tot de routes er zijn? Nu zijn ze
  alleen met tests te bereiken.
- **OV-07** **[OPEN]** De nagespeelde zoekstap toont adressen van bestaande websites van derden. Er wordt niets opgehaald.
  Vallen die onder "producten mogen genoemd worden", of moeten het voorbeeldadressen worden?
- **OV-08** **[OPEN]** Moet de demo zeggen welke key werkt (`G109`)?
- **OV-09** **[OPEN]** Vaste woorden in de demo zijn Nederlands: "Kopie van", "Gestopt", "Geweigerd" en de regels in
  de lijst van handelingen. Voor wat de AI zegt is dat bedoeld; voor deze woorden is het niet vastgelegd.
- **OV-10** **[VOORSTEL]** `ontbrekende-server-routes.md` stelt nog routes voor die niemand gebouwd heeft: opnames,
  leden, delen van een project, links en klanten op de server, sessies en activiteit over projecten heen, een controle of de
  AI-server gezond is, wie de gebruiker is (`/bonzaiwork/me`), tabbladen op meer apparaten, dicteren, een taak wijzigen, de
  status van een concept, en verwijzen naar bestanden met `@`. Welke daarvan komen, is een besluit per functie; zie de
  specificatie van elk onderwerp.

## Bijlage A. Herkomst: besluiten per eis

| Besluit | Id | Eisen |
|---|---|---|
| [Een eigen UI](../../kennisbank/knowledge/besluiten/platform/eigen-ui.md) | `eigen-ui` | FR-001, FR-006, NFR-10 |
| [Live doet niet alsof](../../kennisbank/knowledge/besluiten/platform/live-doet-niet-alsof.md) | `V2-6` | FR-001, FR-004, FR-026 tot en met FR-029, FR-031, FR-034, FR-037, FR-063, NFR-03 |
| [Alleen engine v2](../../kennisbank/knowledge/besluiten/platform/alleen-engine-v2.md) | `alleen-engine-v2` | FR-039 |
| [Demo zonder namen](../../kennisbank/knowledge/besluiten/platform/demo-zonder-namen-van-personen.md) | `demo-zonder-namen` | FR-126, NFR-01 |
| [Fouten op hun plek](../../kennisbank/knowledge/besluiten/functies/fouten-op-hun-plek.md) | `fouten-op-hun-plek` | FR-033, FR-057, FR-058 |
| [App in het Engels](../../kennisbank/knowledge/besluiten/functies/app-in-het-engels.md) | `V3-2` | FR-049, FR-127 |
| [Eén agent](../../kennisbank/knowledge/besluiten/functies/een-agent.md) | `V3-5` | FR-110 |
| [Voorgestelde connecties uit de build](../../kennisbank/knowledge/besluiten/functies/voorgestelde-connecties-komen-uit-de-build.md) | kennisbank | FR-025 |
| [Eerste release persoonlijk](../../kennisbank/knowledge/besluiten/platform/eerste-release-persoonlijk.md) | kennisbank | groep K, FR-022 |
| [Contract van fase 6](../../to-do/delen-op-verzoek-fase6/contract.md) | `D1`, `T6` | FR-123, FR-138 |
| [Besluiten van fase 7](../../to-do/delen-op-verzoek-fase7/besluiten.md) | `C3`, `C6` | FR-030, FR-125, FR-129 |
| [Werklijst van fase 7](../../to-do/delen-op-verzoek-fase7/werklijst.md) | `A17`, `A18`, `A20` | FR-099, FR-019, FR-075 |
| idem | `A44`, `A50`, `A66`, `A67`, `A68`, `A69` | FR-153, FR-155, FR-156, FR-136, FR-129, FR-030 en FR-125; §9.7 |
| idem | `B1.1` tot en met `B1.3` | FR-048, FR-053 |
| [Afwijkingen](../../to-do/delen-op-verzoek-afwijkingen.md) | `G1`, `G37`, `G40`, `G41`, `G42` | FR-151, FR-166, FR-099, FR-019, FR-050 |
| idem | `G82`, `G89`, `G92`, `G94`, `G96`, `G103`, `G109` | §9.3, §9.7, FR-123, FR-126, BG-19 |
| idem | `P28`, `P46` | FR-155, FR-125 |
| Bevindingen van fase 5 (onder `docs/bonzaiwork/to-do/delen-op-verzoek-fase5/`) | `U6`, `U7`, `V8` | FR-154, FR-155, FR-152 |
| [Ontwerpregels](../../../../DESIGN.md) | C3, C5, C6, P4 | FR-026, FR-033, FR-049, FR-085 |
| [Het vroege contract](../../frontend-contract.md) (beslissingen) en `apps/bonzaiwork/README.md` | `R1` | FR-140 |

**Vervangen besluiten**

- "De demo zet opnames, leden en delen aan" (deel van `V2-6`) is vervangen door `C3` en `A69`.
- De instelling voor de standaardmap is vervallen (`A20`, 15 december 2026).
- Alleen de losse clients van OpenWork overnemen was de eerste proef, en is losgelaten (`eigen-ui`).
