# Opnames (Meetings): specificatie

Wat opnames zijn, wat er op de peildatum van gebouwd is en wat voor het vervolg besloten of voorgesteld is. Hoe het
gebouwd is, staat in [plan.md](plan.md).

| | |
|---|---|
| **Status** | Op slot, in de echte app én in de demo. De schermen om opnames te lezen zijn gebouwd, maar geen gebruiker kan ze openen: overal staat een slot. Opnemen, uploaden, verwerken en de routes op de server zijn niet gebouwd. De schermen kwamen op 4 december 2026 in `nightly` (PR #56), het adres `#/opnames` en het slot in de demo op 17 december (PR #68), de Engelse teksten en het nieuwe ontwerp op 18 december (PR #70). |
| **Peildatum** | 25 december 2026. De code is gelezen op commit `986ab2457`. |
| **Bronnen** | [`referentie.md`](../../referentie.md) §2, §6.D en §8; [`README.md`](../../README.md) (besluit O2, "Volgende stappen"); [`ontbrekende-server-routes.md`](../../ontbrekende-server-routes.md); [`frontend-contract.md`](../../frontend-contract.md); [`ui-v2.md`](../../ui-v2.md); [`ui-v3.md`](../../ui-v3.md); [werklijst van fase 7](../../to-do/delen-op-verzoek-fase7/werklijst.md); [het begrip opname](../../kennisbank/knowledge/begrippen/opname.md) (concept) |
| **Besluiten** | In de kennisbank onder `platform/`, `functies/` en `breinen/`; A69 staat alleen in de werklijst van fase 7 (bijlage A) |
| **Grenst aan** | [litellm-en-keys](../litellm-en-keys/spec.md): de proxy en de Bonzai Key. [chat](../chat/spec.md): dicteren in de composer, bijlagen, het eerste bericht van een sessie. [projecten](../projecten/spec.md): de projectpagina en haar tabbladen, archiveren, verwijderen, zichtbaarheid. [app-shell](../app-shell/spec.md): zijbalk, palet en adressen. [frontend-contract-en-demo](../frontend-contract-en-demo/spec.md): wat een backend aangeeft te kunnen, en de demo als geheel. [modellen](../modellen/spec.md): het startmodel. [releaseschakelaars](../releaseschakelaars/spec.md): andere functies op slot. [my-agent](../my-agent/spec.md): het sjabloon voor een vergadernotitie. [werkwijzen-en-skills](../werkwijzen-en-skills/spec.md): het commando `/capture`. [onboarding](../onboarding/spec.md): de eerste start. [sessies](../sessies/spec.md): de sessie over een opname en haar titel. [documentpaneel](../documentpaneel/spec.md): hoe links in een verslag werken (FR-061 daar). |
| **Beslist door** | de eigenaar van BonzaiWork |

## Hoe je dit leest

- Dit is een specificatie volgens spec-driven development. `spec.md` zegt wat het product doet en waarom, `plan.md` hoe
  het gebouwd is. Een volgende ronde begint hier: eerst de specificatie, dan het plan, dan de code.
- De specificatie beschrijft wat er in de code staat. Bij dit onderwerp zijn dat drie lagen, en het merkteken zegt
  welke:
  - zonder teken: wat een gebruiker nu ziet, dus het slot en de wegen ernaartoe;
  - **[OP SLOT]**: gebouwd en deels getest, maar onbereikbaar zolang de functie uit staat. "Dan" betekent hier: dit
    gebeurt er zodra de functie aan staat;
  - **[VOORSTEL]**: niet gebouwd. Het staat in een document of besluit en is hier opgenomen omdat een volgende bouw
    ermee begint.
- Twee andere tekens: **[OPEN]** de eigenaar moet nog beslissen; **[NIET GEMETEN]** niet getest met het echte systeem.
  **[DEMO]** komt hier niet voor: ook in de demo ziet de gebruiker alleen het slot. Wat de demo-backend achter het slot
  doet, staat apart in §7 G.
- Teksten van de app staan in het Engels tussen aanhalingstekens, zoals de app ze toont ("To review"). `<titel>` is een
  ingevulde waarde.
- Nummers: `US` gebruikersverhaal, `FR` functionele eis, `NFR` niet-functionele eis, `SC` succescriterium, `RG`
  randgeval, `BG` bekende grens, `K` tegenspraak, `OV` open vraag.
- Tussen haakjes staat waar een eis vandaan komt: een besluit (`O2`, `V2-2`, `V2-3`, `V2-5`, `V2-6`, `V3-2`, `P46`,
  `P47`, `P51`, `A69`), een regel uit `DESIGN.md` (`P2`, `P4`, `P8`, `P11`, `C5`), een deel van de referentie (`D1` tot
  en met `D5`, `E1`, `E4`, `E5`), `routes` voor `ontbrekende-server-routes.md`, of `code` als alleen de code het zegt.
- `P2`, `P4`, `P8` en `P11` als code tussen accenttekens zijn altijd regels uit `DESIGN.md`; P1, P2 en P3 achter een
  gebruikersverhaal zijn prioriteiten; `P46`, `P47` en `P51` zijn besluiten van delen op verzoek.
- "Afgeleid" betekent: de code laat het zien, maar geen test of document zegt het, en het is niet nagebootst.

## 1. In het kort

Een opname is een opgenomen vergadering met een transcript (wie zei wat, en wanneer) en een verslag. In de app heet ze
"Meeting". Ze kan bij een project horen, maar dat hoeft niet. De bedoeling: na een overleg staat het verslag klaar, de
gebruiker kijkt het na, koppelt het aan een project en begint er een sessie over.

**Wat de gebruiker nu ziet, is een slot.** In de zijbalk staat "Meetings", elk project heeft een tabblad "Meetings", en
het palet kent "Go to Meetings". Alle drie leiden naar één regel met een slot-icoon: "Recording is not available in this
version yet. Ask your administrator when it will be available." Dat geldt in de echte app en in de demo.

**Achter het slot staat de leeskant klaar.** Een lijst met filters, een pagina per opname met de tabbladen "Report" en
"Transcript", een knop om het verslag als nagekeken te markeren, een keuzelijst om de opname aan een project te
koppelen, en een knop die een sessie start met het verslag als bijlage. Alleen de demo-backend heeft er gegevens voor,
vijf voorbeelden, en die komen alleen in tests tevoorschijn.

**De schrijfkant bestaat niet.** Er is geen scherm en geen route om op te nemen, te uploaden of te verwerken. Wel
besloten is dat transcriptie via een Whisper-model achter LiteLLM loopt, en dat "ik en de anderen" uit aparte
geluidssporen komt. De proxy naar LiteLLM laat dat verzoek al door; niets gebruikt het nog.

## 2. Waarom

**Het probleem.** Afspraken en besluiten ontstaan in overleg, en dat overleg staat niet in de bestanden waar de AI mee
werkt. De opdracht voor BonzaiWork vroeg daarom om "meeting-opname en transcriptie met sprekerherkenning in de app zelf"
(referentie §1). In de app zelf, omdat een gebruiker geen extra programma's hoeft te installeren (`E1`: recorder en
aansturing van de transcriptie zitten in de app). OpenWork heeft hier niets voor: zijn dicteerfunctie gebruikt de
spraakherkenning van het systeem of de browser en slaat geen geluid op (referentie §6.D).

**De principes waar de rest uit volgt:**

1. **Nooit doen alsof.** Zolang de server geen opnames kent, toont de app geen lege lijst die op "nog geen
   vergaderingen" lijkt en geen voorbeelden, maar een slot met de reden (`V2-6`; DESIGN `P4`: een functie die er niet
   is, blijft zichtbaar, zegt waarom ze op slot staat en wie dat kan veranderen).
2. **De demo volgt de echte app.** Eerst zette de demo opnames, leden en delen met het team aan, terwijl de echte app ze
   niet heeft. Bij de controle van fase 7 bleek dat bevindingen van reviewers deels gingen over iets wat alleen de demo
   liet zien; dat ging over delen met het team, niet over opnames. Sindsdien staan alle drie in de demo op hetzelfde
   slot als in de echte app (`A69`).
3. **LiteLLM is de enige weg naar een model, ook voor spraak.** De vraag was of de harde eis `E4` ook voor transcriptie
   strikt geldt, of dat een aparte transcriptie-API mag. De eigenaar koos LiteLLM (`O2`). Een verdere motivatie is niet
   vastgelegd.
4. **Eén woord per zaak.** Een sessie is een gesprek met de AI, een opname is een opgenomen overleg. Die twee heetten
   eerder allebei "gesprek", en beoordelaars vonden dat één naam voor twee dingen (`P47`).

**Waarom een verslag nagekeken wordt,** is nergens als besluit vastgelegd. De schermcode gaat ervan uit dat de gebruiker
het verslag controleert en dat de app bijhoudt welke verslagen nog wachten. De sjablonen van My agent kennen dezelfde
gedachte. Een vergadernotitie (`_system/templates/Meeting.md`) heeft twee velden: `agent_verified_on` vult de AI in
nadat zij elke bewering met het transcript vergeleek, `user_verified_on` vult alleen de gebruiker in
(`HARNESS/vault/capture.md`; het sjabloon hoort bij [my-agent](../my-agent/spec.md)).

**Waarom er toch schermen zijn zonder functie.** De schetsen voor de nieuwe UI (v2) toonden vergaderingen in de bovenste
navigatie (`V2-3`). De schermen zijn daarnaar gebouwd, en het document met ontbrekende routes legt vast wat de server
moet leveren om het slot eraf te halen.

## 3. Begrippen

| Begrip | In de app | In code en docs | Betekenis |
|---|---|---|---|
| Opname | "Meeting", "Meetings" | `recording`, `Recording`; adres `#/opnames`; in documenten tot 17 december "gesprek" | Een opgenomen vergadering met titel, moment, lengte, deelnemers, transcript en verslag |
| Verslag | "Report" | `summary` | De samenvatting van de vergadering, als Markdown. Leeg zolang de opname verwerkt wordt |
| Transcript | "Transcript" | `transcript`, `TranscriptLine` | De uitgeschreven tekst: regels met tijdstip, spreker en tekst |
| Deelnemers | "3 participants" | `participants` | Wie erbij waren. De app toont alleen het aantal |
| Nagekeken | "Reviewed", "To review" | `reviewed`; in opmerkingen "gecontroleerd" | De gebruiker heeft het verslag gecontroleerd |
| Koppelen | "Link to project" | `assign` | Een opname bij een project zetten, of er weer af halen |
| Verwerken | "Processing" | `status: "processing"` | Van geluid naar transcript en verslag. Niet gebouwd |
| Backend | – | `Backend`, `backend/live`, `backend/demo` | De laag in de app waarlangs de schermen gegevens vragen. De echte backend praat met de server, de demo-backend speelt die na in de browser |
| Slot | de regel met het slot-icoon | `capabilities.recordings` is `false` | De functie is zichtbaar maar uit |
| Spoor | – | `AudioTrack` (voorstel) | Eén geluidsbron: de microfoon, of het geluid dat uit de computer komt |
| Sprekerherkenning | – | diarization | Uit één geluidsspoor afleiden wie er spreekt. Whisper doet dat niet |

Woorden die meer dan één ding betekenen:

- **Meeting** is in de app een opname. In de code is `Meeting` een afspraak uit de agenda op Voor jou; een opname heet
  daar `Recording`.
- **Gesprek** was tot en met UI v2 het woord voor een opname, daarna voor een sessie. Deze specificatie gebruikt het
  alleen waar ze een oud document aanhaalt.
- **De microfoon** in de composer is voor dicteren, niet voor opnames, en staat ook uit (`V2-5`; zie
  [chat](../chat/spec.md)). Het microfoon-icoon bij "Meetings" is alleen een icoon.
- **"Recording"** staat in de slotzin en betekent daar: opnemen.

## 4. Doelen en wat er bewust niet is

**Doelen**

- **D-1** De app is eerlijk: waar de functie ontbreekt, ziet de gebruiker dat, met de reden en wie hij kan vragen
  (`V2-6`, `P4`).
- **D-2** Een opname leest als een gewoon onderdeel van het werk: een verslag, een transcript en een project waar ze bij
  hoort (`ui-v2.md`, Schermen). **[OP SLOT]**
- **D-3** Van een verslag naar vervolgwerk is één klik: een sessie met het verslag erbij (`P11`). **[OP SLOT]**
- **D-4** Opnemen en verwerken kan zonder extra programma's en zonder andere aanbieder dan LiteLLM (`E1`, `E4`, `O2`).
  **[VOORSTEL]**

**Bewust niet gebouwd**

- **Een aparte transcriptie-API.** De referentie noemde een clouddienst met ingebouwde sprekerherkenning als eerste
  mogelijkheid. Afgevallen door `O2`: ook transcriptie loopt via LiteLLM.
- **Echte sprekerherkenning.** Whisper doet het niet. "Ik en de anderen" komt uit aparte sporen; meer vraagt een ander
  model achter LiteLLM of een aparte stap (`O2`).
- **Opnemen met de microfoon in de composer.** Die is voor dicteren; opnames hebben een eigen plek (`V2-5`).
- **Voorbeelden in de demo tonen.** De gegevens zijn er, maar het slot staat ook daar (`A69`).
- **Het oude adres `#/gesprekken`.** Bij de naamswijziging is er geen verwijzing van oud naar nieuw gekomen (`P51`:
  "zonder het oude adres ernaast"). Een reden daarvoor is niet vastgelegd.
- **Het slot in de zijbalk zelf.** De rij "Meetings" ziet eruit als elke andere rij; het slot staat pas op de pagina.
  Reden niet vastgelegd.

**Nog niet gebouwd, zonder besluit om het te laten vallen:** opnemen, uploaden, verwerken, opnieuw proberen, een opname
verwijderen of hernoemen, sprekers hernoemen, geluid bewaren of afspelen, bewaartermijn, zoeken in opnames, hulpmiddelen
voor de AI, en een opname als bron van een sessie. Wat daarover op papier staat, staat in §7 H en I; wat ontbreekt in
§14.

## 5. Wie ermee te maken heeft

| Rol | Wat hij doet |
|---|---|
| Gebruiker | Ziet nu het slot. Later: leest verslag en transcript, kijkt na, koppelt aan een project, start een sessie, en neemt op of uploadt |
| Beheerder | Degene naar wie de slotzin verwijst ("Ask your administrator"). Hij kan de functie niet zelf aanzetten: er is geen instelling voor (FR-006). Later zorgt hij voor een Whisper-model achter LiteLLM |
| Andere deelnemers van de vergadering | Worden opgenomen. Geen bron zegt hoe zij toestemming geven (OV-08) |
| De AI | Heeft nu geen toegang tot opnames. Krijgt een verslag alleen als bijlage van een sessie die de gebruiker start |
| De server | Heeft geen routes voor opnames. Geeft wel een transcriptieverzoek met het lokale token door aan LiteLLM |
| Bouwer | Kan het slot alleen in de code eraf halen |

## 6. Gebruikersverhalen en acceptatiescenario's

US-1 is het enige verhaal dat een gebruiker nu meemaakt. US-2 tot en met US-6 zijn gebouwd en op slot; hun prioriteit
geldt voor het moment dat het slot eraf gaat. US-7 tot en met US-9 zijn een voorstel. De schermtests zetten de functie
zelf aan op de demo-backend; dat is ook de manier om US-2 tot en met US-6 los te toetsen.

### US-1 Zien dat opnames er nog niet zijn (P1)

Een gebruiker klikt op "Meetings" en leest dat het nog niet kan en wie hij kan vragen.

**Waarom P1.** Dit is wat er in de eerste release staat. Zonder slot zou de app een functie beloven die er niet is.
**Los te toetsen.** De app openen (echt of demo) en op "Meetings" klikken. De schermtests "is visible and locked, with
the reason…" en "locks the detail too, without asking the backend", en de demotest "de demo volgt de echte app (A68,
A69)".

1. **Gegeven** de app met My agent en minstens één ander project, **wanneer** de gebruiker in de zijbalk op "Meetings"
   klikt, **dan** opent `#/opnames` met de titel "Meetings" en één regel met een slot-icoon: "Recording is not available
   in this version yet. Ask your administrator when it will be available." Er staan geen filters, geen rijen en geen
   knoppen.
2. **Gegeven** het palet (⌘K), **wanneer** hij "meetings" typt en "Go to Meetings" kiest, **dan** komt hij op dezelfde
   pagina.
3. **Gegeven** een project, **wanneer** hij het tabblad "Meetings" opent (`#/p/<id>/opnames`), **dan** staat daar
   dezelfde regel.
4. **Gegeven** een adres van één opname (`#/opnames/<id>`), **wanneer** hij dat opent, **dan** ziet hij de titel
   "Meetings" en dezelfde regel, ook als dat id niet bestaat. De app vraagt de backend niets over opnames.
5. **Gegeven** de demo, **wanneer** hij hetzelfde doet, **dan** ziet hij hetzelfde slot (`A69`).
6. **Gegeven** het slot, **wanneer** de gebruiker de zijbalk bekijkt, **dan** staat er nooit een getal achter
   "Meetings".
7. **Gegeven** een app waarin My agent nog niet bestaat, of waarin er naast My agent nog geen project is, **wanneer**
   hij `#/opnames` of `#/opnames/<id>` opent, **dan** komt hij op de eerste start (`#/welkom`; zie
   [onboarding](../onboarding/spec.md)). Kent de server geen breinen, dan telt alleen of er een project is. Rondt
   hij het welkomformulier af, dan opent de app het nieuwe project, niet de opname. Gaat de poort open zonder het
   formulier, dan opent Voor jou.
8. **Gegeven** een app met één Bonzai Key per gebruiker en nog geen key, **wanneer** hij een van de adressen voor
   opnames opent, ook `#/p/<id>/opnames`, **dan** komt hij op de eerste start. Alleen het adres van het project onthoudt
   de app. Daar gaat hij alleen heen als de poort opengaat zonder dat het welkomformulier een nieuw project opent; anders
   komt hij in het nieuwe project.

### US-2 Opnames vinden (P1) **[OP SLOT]**

Een gebruiker ziet al zijn opnames, nieuwste eerst, en ziet welke verslagen hij nog moet nakijken.

**Waarom P1.** Zonder lijst is er geen weg naar een opname.
**Los te toetsen.** De schermtests van de lijst, en de tests van sorteren, filteren en groeperen. Het filter "By
project" is alleen in die laatste getoetst, niet in het scherm.

1. **Gegeven** opnames in verschillende projecten, **wanneer** de gebruiker "Meetings" opent, **dan** ziet hij ze
   allemaal, nieuwste eerst. Elke rij toont de titel, het moment, de lengte, het aantal deelnemers, het project (of "No
   project") en de toestand, en opent als geheel de opname.
2. **Gegeven** twee verslagen die klaar en niet nagekeken zijn, **wanneer** hij de lijst opent, **dan** staat er 2
   achter "Meetings" in de zijbalk en achter het filter "To review". Een schermlezer hoort "Meetings, 2 to review".
3. **Gegeven** de lijst, **wanneer** hij het filter "To review" kiest, **dan** blijven alleen de klare, niet nagekeken
   verslagen over. Zijn die er niet, dan staat er "Everything is reviewed" met "New reports you still need to review
   appear here."
4. **Gegeven** de lijst, **wanneer** hij het filter "By project" kiest, **dan** staan de opnames per project onder een
   kop, op naam gesorteerd, met "No project" als laatste. De kop van een project is een link naar het tabblad "Meetings"
   van dat project.
5. **Gegeven** een project met opnames, **wanneer** hij het tabblad "Meetings" opent, **dan** staan er alleen de opnames
   van dat project, zonder projectnaam in de rij en zonder het filter "By project".
6. **Gegeven** geen opnames, **wanneer** hij de lijst opent, **dan** staat er op de pagina "No meetings yet" met "Your
   meetings appear here with a report and transcript.", en in een project "No meetings in this project yet" met "Link a
   meeting to this project from Meetings.".
7. **Gegeven** een lijst die niet laadt, **wanneer** hij haar opent, **dan** staat er "Could not load meetings", "Check
   that Bonzai is still running and try again." en een knop "Retry".

### US-3 Een verslag en transcript lezen (P1) **[OP SLOT]**

Een gebruiker opent een opname en leest wat er besproken is.

**Waarom P1.** Het verslag is waar de opname voor bestaat.
**Los te toetsen.** De schermtest "shows the report with the review action for a report to check". Het verversen en de
foutstanden hebben geen test.

1. **Gegeven** een klare opname, **wanneer** de gebruiker haar opent, **dan** ziet hij de volledige titel, de feiten, de
   toestand en het tabblad "Report" met het opgemaakte verslag.
2. **Gegeven** een geopende opname, **wanneer** hij het tabblad "Transcript" kiest, **dan** staat er per regel het
   tijdstip (`04:07`), de spreker en de tekst.
3. **Gegeven** een opname die nog verwerkt wordt, **wanneer** hij haar opent, **dan** staat er bij "Report" "The report
   is being created" met "This usually takes a few minutes. The report will appear here automatically when it is ready."
   De pagina kijkt elke 15 seconden opnieuw, en het verslag verschijnt zonder dat de gebruiker iets doet.
4. **Gegeven** een opname waarvan het verwerken mislukte, **wanneer** hij haar opent, **dan** staat er "Processing this
   meeting failed" met "The report could not be created. Record the meeting again or ask your administrator for help."
   Er is geen knop om het opnieuw te proberen (BG-04).
5. **Gegeven** een opname zonder transcript, **wanneer** hij het tabblad "Transcript" kiest, **dan** staat er "There is
   no transcript for this meeting yet." Wordt de opname nog verwerkt, dan staat daar dezelfde melding als bij "Report".
6. **Gegeven** een opname die niet bestaat, **wanneer** hij haar adres opent, **dan** staat er "This meeting no longer
   exists", "It may have been deleted. Go back to Meetings." en de knop "Back to Meetings".
7. **Gegeven** een andere fout bij het laden, **wanneer** hij de opname opent, **dan** staat er "Could not load the
   meeting", de reden en de knop "Retry".

### US-4 Een verslag nakijken (P2) **[OP SLOT]**

Een gebruiker controleert het verslag en houdt bij dat hij dat deed.

**Waarom P2.** Lezen kan zonder; de markering houdt overzicht als er meer opnames zijn.
**Los te toetsen.** De demotest van het nakijken (blijft na herladen, wordt geweigerd tijdens het verwerken) en de
schermtest "keeps the review slot after the check". De klik met "Undo" heeft geen test.

1. **Gegeven** een opname met de toestand "To review", **wanneer** de gebruiker op "Mark as reviewed" klikt, **dan**
   wordt de toestand "Reviewed", daalt de teller, en verschijnt de melding "Marked as reviewed" met "Undo".
2. **Gegeven** die melding, **wanneer** hij op "Undo" klikt, **dan** staat de opname weer op "To review", met de melding
   "Marked for review" zonder een tweede "Undo".
3. **Gegeven** een nagekeken opname, **wanneer** hij haar opent, **dan** staat op de plek van de knop "Review again".
   Een klik zet haar terug op "To review", met "Undo".
4. **Gegeven** een opname die verwerkt wordt of mislukt is, **wanneer** hij haar opent, **dan** is er geen knop om na te
   kijken.
5. **Gegeven** een backend die het bewaren weigert, **wanneer** hij op de knop klikt, **dan** verandert er niets en
   staat de reden als storing bovenin het werkvlak.

### US-5 Een opname aan een project koppelen (P2) **[OP SLOT]**

Een gebruiker zet een opname bij het project waar ze over gaat.

**Waarom P2.** Nodig om er een sessie over te starten, niet om haar te lezen.
**Los te toetsen.** De demotests voor koppelen, loskoppelen en een onbekend project. Koppelen vanuit het scherm heeft
geen test.

1. **Gegeven** een opname zonder project, **wanneer** de gebruiker in de keuzelijst "Project:" een project kiest,
   **dan** hoort de opname bij dat project, staat ze in het tabblad "Meetings" daarvan, en verschijnt "Linked to
   <naam>".
2. **Gegeven** een gekoppelde opname, **wanneer** hij "No project" kiest, **dan** is ze los en verschijnt "Unlinked from
   project". Deze melding heeft geen "Undo"; terug kan met dezelfde lijst.
3. **Gegeven** een opname in een gearchiveerd project, **wanneer** hij haar opent, **dan** toont de lijst "<naam>
   (archived)", zodat er niet ten onrechte "No project" staat. Die regel is niet te kiezen.
4. **Gegeven** een project met opnames, **wanneer** het project verwijderd wordt, **dan** blijven zijn opnames bestaan,
   zonder project.
5. **Gegeven** een backend die het koppelen weigert, **wanneer** hij een project kiest, **dan** blijft het oude project
   staan en staat de reden bovenin het werkvlak.

### US-6 Een sessie over een vergadering starten (P2) **[OP SLOT]**

Een gebruiker gaat met één klik van het verslag naar een sessie waarin de AI de vervolgstappen op een rij zet.

**Waarom P2.** Dit maakt van een verslag werk. Het kan ook met de hand, door een bestand in een sessie te zetten.
**Los te toetsen.** De schermtests over wanneer de knop uit staat, en de test op de titel van de sessie. Het werkelijk
starten met de bijlage heeft geen test.

1. **Gegeven** een opname met een verslag, in een project met een Bonzai Key en een model, **wanneer** de gebruiker op
   "Start a session about this meeting" klikt, **dan** opent meteen een nieuwe sessie in dat project met de titel
   "Meeting: <titel>". Het eerste bericht is: "The report from the meeting "<titel>" (<datum>) is attached. What are the
   most important next steps, and what should I pick up first?", met het verslag als bestand `report-<titel>.md`.
2. **Gegeven** die sessie, **wanneer** hij het bestand bekijkt, **dan** bevat het de titel als kop en het verslag. Het
   transcript gaat niet mee.
3. **Gegeven** een opname zonder verslag, zonder project, in een gearchiveerd project, of in een project zonder key of
   model, **wanneer** hij haar opent, **dan** staat de knop uit en staat de reden eronder (FR-037).
4. **Gegeven** een sessie die niet gemaakt kan worden, **wanneer** hij op de knop klikt, **dan** blijft de gebruiker op
   de opname en staat bovenin "Could not start the session. <reden>".
5. **Gegeven** een sessie die er is, **wanneer** het versturen van het bericht mislukt, **dan** staat de tekst, zonder
   de bijlage, weer in de composer van die sessie, en staat bovenin "Your message was not sent. <reden>" met de knop
   "Resend". Alleen die knop verstuurt het bericht opnieuw met het verslag erbij (zie [chat](../chat/spec.md)).

### US-7 Een vergadering opnemen of een geluidsbestand uploaden (P1 van het vervolg) **[VOORSTEL]**

Een gebruiker neemt een overleg op in de app, of kiest een bestand dat hij al heeft, en krijgt een transcript en
verslag.

**Waarom P1.** Zonder deze stap is er nooit een opname, en blijft US-2 tot en met US-6 leeg.
**Los te toetsen.** Volgens de referentie: een testopname van 10 minuten, in het Nederlands, met 3 sprekers. Die toets
vraagt om gescheiden sprekers en is met het besluit `O2` alleen niet te halen (K3).

1. **Gegeven** de eerste opname van een gebruiker, **wanneer** hij wil opnemen, **dan** vraagt de app eerst
   uitdrukkelijk toestemming (`D5`).
2. **Gegeven** een lopende opname, **wanneer** de gebruiker naar de app kijkt, **dan** is steeds te zien dat ze loopt
   (`D5`).
3. **Gegeven** een bestaand geluidsbestand, **wanneer** hij het uploadt, **dan** ontstaat een opname met de toestand
   "Processing", die daarna klaar is of mislukt (`routes`).
4. **Gegeven** een mislukte verwerking, **wanneer** hij het opnieuw probeert, **dan** begint het verwerken opnieuw,
   zonder dat hij opnieuw hoeft op te nemen (`routes`).
5. **Gegeven** transcriptie via de cloud, **wanneer** het geluid daarvoor het apparaat verlaat, **dan** zegt de app dat
   (`D5`).

### US-8 Zien wie wat zei (P2 van het vervolg) **[VOORSTEL]**

Een gebruiker ziet in het transcript het verschil tussen hemzelf en de anderen.

**Waarom P2.** Een transcript zonder sprekers is al bruikbaar.
**Los te toetsen.** Een opname met een microfoonspoor en een spoor van het systeemgeluid.

1. **Gegeven** een opname met twee aparte sporen, **wanneer** de gebruiker het transcript leest, **dan** hoort elke
   regel bij de gebruiker (microfoon) of bij de anderen (systeemgeluid) (`O2`, `D1`).
2. **Gegeven** een bestand met één spoor, **wanneer** hij het transcript leest, **dan** is die splitsing er niet. Wat de
   app dan toont, is niet beslist (OV-05).
3. **Gegeven** een transcript, **wanneer** hij de naam van een spreker wijzigt, **dan** staat de nieuwe naam bij diens
   regels (`D3`).

### US-9 De AI vragen naar een vergadering (P3 van het vervolg) **[VOORSTEL]**

Een gebruiker vraagt in een sessie "vat de laatste meeting samen", zonder zelf iets bij te voegen.

**Waarom P3.** US-6 dekt het belangrijkste geval.
**Los te toetsen.** De vraag stellen in een sessie nadat er een opname verwerkt is (referentie §6.D, "Klaar als").

1. **Gegeven** een verwerkte opname, **wanneer** de gebruiker ernaar vraagt, **dan** kan de AI opnames opzoeken, lezen
   en doorzoeken met hulpmiddelen van de app (`D4`).

## 7. Functionele eisen

"Het systeem" is BonzaiWork: de app en de server samen. "Uit" betekent dat de backend aangeeft geen opnames te kennen.
De groepen B tot en met F gelden alleen als de functie aan staat.

### A. Het slot en de wegen ernaartoe

- **FR-001** De zijbalk heeft een rij "Meetings" met een microfoon-icoon, als vierde na "For you", "Tasks" en
  "Projects", ook als de functie uit staat. De rij is actief op de lijst en op een opname, niet op het tabblad van een
  project (`V2-3`, `P4`).
- **FR-002** Het palet heeft de actie "Go to Meetings", te vinden op `meetings`, `recordings`, `report` en `transcript`,
  ook als de functie uit staat. Ze verschijnt pas als de gebruiker iets typt, en niet op de lijst zelf. Losse opnames
  zijn niet via het palet te vinden (`code`).
- **FR-003** Elk project, ook My agent, heeft een tabblad "Meetings", direct na "Sessions" (`code`).
- **FR-004** De adressen zijn `#/opnames`, `#/opnames/<id>` en `#/p/<id>/opnames`. Het oude adres `#/gesprekken` geeft
  de pagina die zegt dat het adres niet bestaat (`P51`).
- **FR-005** Staat de functie uit, dan tonen de lijst, het tabblad en de pagina van een opname alleen één regel met een
  slot-icoon: "Recording is not available in this version yet. Ask your administrator when it will be available." Eén
  regel en geen titel met uitleg, omdat DESIGN `P2` niet allebei wil. Het slot is neutraal en niet rood: op slot is geen
  fout (`P4`, `C5`).
- **FR-006** De functie staat uit in de echte app en in de demo. Er is geen instelling, omgevingsvariabele, vlag of
  adresparameter om haar aan te zetten (`V2-6`, `A69`, `code`).
- **FR-007** Staat de functie uit, dan vraagt de app de backend niets over opnames, ook niet voor een rechtstreeks
  geopend adres (test "locks the detail too, without asking the backend").
- **FR-008** De echte app toont nooit verzonnen opnames. Haar backend geeft een lege lijst, en elke andere vraag geeft
  de fout `unsupported` (501) met de slotzin. Niet de algemene zin over functies die er niet zijn, omdat deze zegt aan
  wie de gebruiker het kan vragen (`V2-6`, `code`).

### B. De lijst **[OP SLOT]**

- **FR-009** De pagina "Meetings" toont alle opnames, gekoppeld of niet. Het tabblad van een project toont alleen de
  opnames van dat project (`code`).
- **FR-010** De volgorde is op het moment van opnemen, nieuwste eerst, in elk filter en binnen elke groep (`code`).
- **FR-011** Een rij toont de titel op één regel, het moment, de lengte, het aantal deelnemers, het project en de
  toestand, en is als geheel een link naar de opname. In een project en in een groep ontbreekt de projectnaam. Op een
  telefoon staat de toestand onder de feiten, zodat de titel de breedte houdt (`code`).
- **FR-012** Het moment staat er als "today 09:00", "yesterday 09:00", "tomorrow 09:00" of "Tue 28 Oct 09:00", met de
  tijd in 24 uur. Er staat nooit een jaartal bij, ook niet bij een opname van een vorig jaar (BG-13). De lengte is afgerond op de
  dichtstbijzijnde minuut en is minstens één minuut: "1m", "42m", "1h", "1h 5m". De deelnemers als "1 participant" of
  "<n> participants" (`V3-2`, `code`).
- **FR-013** Zodra er minstens één opname geladen is, staan boven de lijst de filters "All" (met het aantal), "To
  review" (met het aantal na te kijken; nul toont geen getal) en, alleen op de pagina over alle projecten, "By project"
  (`code`).
- **FR-014** De lijst begint op "All". De app onthoudt het gekozen filter niet en zet het niet in het adres (`code`).
- **FR-015** "By project" maakt één groep per project, op naam gesorteerd volgens de Nederlandse regels, met "No
  project" als laatste. Een opname waarvan het project niet meer bestaat, valt onder "No project". De kop van een
  projectgroep is een link naar het tabblad van dat project (`code`).
- **FR-016** De lijst heeft eigen standen voor laden (vier lege rijen), fout met "Retry", leeg over alle projecten, leeg
  in een project, en niets na te kijken, met de teksten uit US-2 (`code`).
- **FR-017** De zijbalk toont achter "Meetings" het aantal klare, niet nagekeken verslagen over alle projecten. Nul
  toont niets (`code`).
- **FR-018** De lijst en de teller verversen elke 30 seconden zolang de pagina zichtbaar is, omdat een opname op de
  server klaar kan komen (`code`; dat het verversen rust bij een verborgen pagina is afgeleid).

### C. Eén opname **[OP SLOT]**

- **FR-019** Een opname heeft precies één toestand voor de gebruiker: "Processing", "To review", "Reviewed" of
  "Processing failed". Verwerken en mislukken gaan vóór nagekeken: een verslag dat er nog niet is, telt nooit als
  nagekeken (`code`, getest).
- **FR-020** De toestand staat er altijd als woord. Kleur en teken zijn extra: een kloppende stip bij verwerken, een
  amberkleurige stip bij na te kijken, een rood teken bij mislukt, alleen het woord bij nagekeken (`code`, ook in de
  opmerking bij het onderdeel; rood is alleen voor mislukt: `C5`).
- **FR-021** De pagina toont een kruimelpad "Meetings / <titel>" met een link terug, de titel, de feiten zonder project
  en de toestand. De titel breekt af over meer regels en wordt niet afgekapt, omdat hij vaak lang is en zegt waar de
  pagina over gaat (`code`). Het kruimelpad staat in hoofdletters boven de titel, en de balk bovenaan de pagina blijft
  leeg (afgeleid; reden niet vastgelegd).
- **FR-022** De pagina heeft de tabbladen "Report" en "Transcript" en begint op "Report", ook bij het gaan van de ene
  naar de andere opname (`code`).
- **FR-023** Het verslag is Markdown en wordt opgemaakt en opgeschoond getoond, omdat het van de server komt (`code`).
  Web- en maillinks in het verslag openen buiten de app; een bestandslink opent niet in het documentpaneel
  ([documentpaneel](../documentpaneel/spec.md), FR-061 daar; `code`).
- **FR-024** "Report" toont tijdens het verwerken "The report is being created", en bij mislukken "Processing this
  meeting failed", met de uitleg uit US-3. Een klare opname zonder verslag telt hier als mislukt (`code`).
- **FR-025** "Transcript" toont elke regel met het tijdstip vanaf het begin (`MM:SS`, na een uur `U:MM:SS`), de spreker
  en de tekst. Regels die er tijdens het verwerken al zijn, zijn te lezen. Zijn er dan nog geen, dan staat er dezelfde
  melding als bij "Report": "The report is being created", met de uitleg uit US-3. Is de opname klaar of mislukt en
  zonder regels, dan staat er "There is no transcript for this meeting yet." Een tijdstip is geen link: er is geen
  geluid om af te spelen (`code`).
- **FR-026** Tijdens het verwerken leest de pagina de opname elke 15 seconden opnieuw, tot de toestand verandert of de
  gebruiker weggaat. Zo klopt de belofte dat het verslag vanzelf verschijnt (`code`). Dit loopt door als de pagina niet
  zichtbaar is, anders dan bij de lijst (afgeleid).
- **FR-027** Een opname die niet bestaat, krijgt een eigen melding met "Back to Meetings". Elke andere fout bij het
  laden toont de reden met "Retry" (`code`).

### D. Nakijken **[OP SLOT]**

- **FR-028** Bij "To review" staat de hoofdknop "Mark as reviewed", bij "Reviewed" op dezelfde plek "Review again",
  zodat er na de klik niets verschuift. In de andere toestanden staat er geen knop (`code`).
- **FR-029** Nakijken en weer openzetten gaan zonder bevestiging, met "Undo" in de melding. De melding na "Undo" heeft
  er zelf geen (`P8`). Een melding met "Undo" blijft 6 seconden staan, een zonder 3,5 seconden (`code`).
- **FR-030** Na nakijken of koppelen klopt de toestand meteen op de pagina, in elke lijst en in de teller. Een geladen
  transcript blijft staan (`code`).
- **FR-031** Alleen een klare opname kan als nagekeken gemarkeerd worden. De backend weigert het anders met `not_ready`
  (409): "The report is not ready yet. Try again shortly." (getest in de demo). De markering uitzetten mag de backend in
  elke toestand (`code`).

### E. Koppelen aan een project **[OP SLOT]**

- **FR-032** Een opname hoort bij hoogstens één project, of bij geen (`code`).
- **FR-033** De keuzelijst "Project:" (voor schermlezers "Link to project") heeft "No project" en alle projecten die
  niet gearchiveerd zijn. My agent staat er niet in (`code`; reden niet vastgelegd).
- **FR-034** Hoort de opname bij een gearchiveerd project, dan staat dat er bij naam, als "<naam> (archived)", en is het
  niet te kiezen (`code`). Getest is alleen de reden die dan onder de startknop staat.
- **FR-035** Koppelen geeft "Linked to <naam>", loskoppelen "Unlinked from project". Dezelfde waarde kiezen doet niets
  (`code`).

### F. Een sessie starten **[OP SLOT]**

- **FR-036** De knop "Start a session about this meeting" staat er altijd. Kan het niet, dan staat hij uit met de reden
  eronder, die ook aan de knop hangt voor schermlezers (`P4`).
- **FR-037** De eerste reden die geldt, wint, in deze volgorde: geen verslag ("Wait for the report to be ready");
  gearchiveerd project ("The linked project is archived: restore it or link the meeting to another project"); geen
  project ("Link the meeting to a project first"); geen key ("This project cannot start sessions yet: enter a Bonzai Key
  in Settings → Access"); geen model ("This project has no model yet: choose one in the project settings under Agent")
  (`code`).
- **FR-038** Een sessie starten kan ook met een verslag dat niet nagekeken is (`code`; reden niet vastgelegd, OV-10).
- **FR-039** De sessie start in het gekoppelde project met het startmodel van dat project
  ([modellen](../modellen/spec.md)), zonder agent, commando of skills (`code`).
- **FR-040** De titel van de sessie is "Meeting: <titel>". Begint de titel van de opname al met het woord "meeting",
  "recording" of "opname", dan is het die titel zelf, zodat het woord er niet dubbel staat (`code`, getest).
- **FR-041** Het eerste bericht is de vaste vraag uit US-6, met de titel en het moment van de opname ("Tue 28 Oct
  09:00") (`code`).
- **FR-042** Het verslag gaat mee als bestand in Markdown, met de titel als kop, zodat de sessie opent met een korte
  vraag en het verslag ernaast. Het transcript gaat niet mee (`P11`, `code`).
- **FR-043** Dat bestand heet `report-<titel>.md`: kleine letters, en elke reeks andere tekens dan `a`–`z` en `0`–`9`
  wordt één streepje; een streepje aan het begin of eind vervalt. Blijft er niets over, dan is het `report-meeting.md`
  (`code`).
- **FR-044** De sessie opent meteen en het project wordt het laatst gebruikte (`P11`).
- **FR-045** Zolang één actie bezig is, staan alle acties op de pagina uit. Mislukt er een, dan staat de reden als
  storing bovenin het werkvlak. Bij nakijken en koppelen komt de melding pas, en gaan de acties pas weer aan, als de
  zichtbare lijsten en de teller opnieuw gelezen zijn (`code`).

### G. Wat een backend met opnames moet doen **[OP SLOT]**

Het contract tussen app en backend. De demo-backend doet dit al; de echte backend alleen FR-008.

- **FR-046** Een backend met opnames kan vier dingen: een lijst geven (alle, of van één project; nieuwste eerst; zonder
  transcript), één opname geven met transcript, nagekeken aan- of uitzetten, en koppelen of loskoppelen (`code`).
- **FR-047** Een onbekende opname geeft `not_found` (404), een onbekend project bij koppelen `workspace_not_found`
  (404). Een gearchiveerd project weigert de backend niet; alleen de keuzelijst biedt het niet aan (`code`; `not_found`
  is getest, van het onbekende project alleen dat het geweigerd wordt).
- **FR-048** Een gekoppelde opname krijgt op dat moment de zichtbaarheid van het project. Loskoppelen maakt haar privé.
  De app toont die zichtbaarheid nergens (`code`; alleen in de demo-backend; OV-09).
- **FR-049** Wordt een project verwijderd, dan blijven de opnames bestaan: ze worden losgekoppeld en privé (`code`,
  getest in de demo).
- **FR-050** De demo-backend heeft vijf voorbeelden: één die verwerkt wordt, één om na te kijken en drie nagekeken, over
  drie projecten en één zonder project. Alle vijf zijn privé: de demo heeft geen opnames met het team (`P46`). Sprekers
  en deelnemers zijn rollen, geen namen, omdat de repository openbaar is (`demo-zonder-namen-van-personen`). Met
  `?demo=leeg` zijn er geen (`code`).

### H. Transcriptie via LiteLLM

- **FR-051** De proxy naar LiteLLM laat `audio/transcriptions` door, ook als stroom en met het oorspronkelijke
  inhoudstype, zodat een geluidsbestand mee kan. Niets in BonzaiWork gebruikt dit nog (`O2`, `code`). De regels van de
  proxy staan in [litellm-en-keys](../litellm-en-keys/spec.md). **[NIET GEMETEN]** met een echt Whisper-model.
- **FR-052** Een fout van LiteLLM op dat verzoek komt door zonder de key (`E5`, getest).
- **FR-053** Transcriptie loopt via een Whisper-model achter LiteLLM, en niet via een andere dienst (`O2`, `E4`).
  **[VOORSTEL]** Welk model dat is, is nergens in te stellen (OV-04).
- **FR-054** De splitsing tussen de gebruiker en de anderen komt uit aparte sporen voor microfoon en systeemgeluid
  (`O2`, `D1`). **[VOORSTEL]**

### I. Opnemen, uploaden en verwerken **[VOORSTEL]**

Uit de referentie (§6.D) en uit `ontbrekende-server-routes.md`, dat zijn routes zelf een startpunt noemt en geen
afgesproken contract. Waar die twee niet op elkaar aansluiten, staat dat in §13.

- **FR-055** De gebruiker kan opnemen met de microfoon, en een bestaand geluidsbestand uploaden (referentie §6.D,
  Fasering 1). Als alternatief voor een bestand noemt het voorstel voor de routes een koppeling met een vergaderdienst
  (`routes`); die is niet uitgewerkt.
- **FR-056** Daarna volgt het systeemgeluid, per platform: eerst macOS, dan Windows, dan Linux. Elk vraagt een eigen
  hulpprogramma in de app en een scherm dat de toestemming uitlegt (`D1`; de volgorde uit Fasering 2 tot en met 4).
- **FR-057** Vóór de eerste opname vraagt de app uitdrukkelijk toestemming, en tijdens een opname is dat steeds te zien
  (`D5`).
- **FR-058** Het geluid blijft op het apparaat, tenzij de transcriptie via de cloud loopt. Dan toont de app dat (`D5`).
- **FR-059** Voor geluidsbestanden is een bewaartermijn in te stellen (`D5`).
- **FR-060** Een nieuwe opname begint als "Processing" en eindigt met een transcript en een verslag in Markdown, of als
  "Processing failed". Een mislukte verwerking kan opnieuw (`routes`).
- **FR-061** De taal van een opname is Nederlands, Engels of vanzelf bepaald; Nederlands is vereist (`D2`: "Nederlands
  moet goed werken"). Een maat voor "goed" staat nergens (OV-15).
- **FR-062** De namen van sprekers zijn achteraf te wijzigen (`D3`).
- **FR-063** De AI kan opnames opsommen, lezen en doorzoeken met hulpmiddelen van een lokale MCP-server die de app zelf
  start, en heeft een skill voor samenvatting en actiepunten (`D4`).
- **FR-064** De server laat weten of hij opnames kent, zodat de app het slot zelf weghaalt (`routes`).
- **FR-065** De functie komt achter een eigen schakelaar (README, "Volgende stappen" 5; referentie §6.D). Welke, is niet
  beslist (OV-03).

## 8. Niet-functionele eisen

| ID | Eis | Hoe het bewaakt wordt |
|---|---|---|
| **NFR-01** Eerlijkheid | Zonder ondersteuning van de server toont de app het slot en nooit een nagemaakte opname, ook niet in de demo | Tests van het slot, van de echte backend en van de demo |
| **NFR-02** Veiligheid van inhoud **[OP SLOT]** | Een verslag is tekst van de server en wordt opgeschoond voordat het op het scherm komt | De gedeelde opmaak van Markdown; voor dit scherm geen eigen test |
| **NFR-03** Geheimen | De Bonzai Key staat niet in een foutmelding van een transcriptieverzoek. Een transcriptieverzoek zonder het lokale token wordt geweigerd | Tests van de proxy ([litellm-en-keys](../litellm-en-keys/spec.md)) |
| **NFR-04** Privacy **[VOORSTEL]** | Toestemming, zichtbare opname, geluid lokaal tenzij gemeld, bewaartermijn (FR-057 tot en met FR-059) | Niet gebouwd |
| **NFR-05** Verversen **[OP SLOT]** | Lijst en teller elke 30 seconden zolang de pagina zichtbaar is, een opname in verwerking altijd elke 15 seconden. Gegevens gelden 10 seconden als vers | Alleen in de code |
| **NFR-06** Fouten bij lezen **[OP SLOT]** | Een mislukte leesvraag wordt één keer herhaald voordat de foutstand verschijnt, ook als de opname niet bestaat | Instelling van de hele app |
| **NFR-07** Toegankelijkheid **[OP SLOT]** | Toestand als woord; de lijst, het laden, de filters en de tabbladen hebben een naam; de teller wordt voorgelezen als "Meetings, <n> to review"; de reden bij een uitgeschakelde knop hangt aan die knop | Alleen in de code; geen test, en niet met een schermlezer gemeten |
| **NFR-08** Smalle schermen **[OP SLOT]** | Titel breekt af, acties lopen door op een volgende regel, toestand onder de feiten. De lijst is hoogstens 64rem breed, een opname 52rem | Alleen in de code |
| **NFR-09** Zelfstandige app **[VOORSTEL]** | Recorder en hulpprogramma's zitten in de app (`E1`); alleen LiteLLM als aanbieder (`E4`) | Niet gebouwd |
| **NFR-10** Taal | De app is Engels, ook de vaste vraag aan de AI. Verslag en transcript staan in de taal waarin ze gemaakt zijn | Teksten in de tekstbestanden van de app |

## 9. Kernbegrippen en toestanden

| Begrip | Wat het vasthoudt |
|---|---|
| Opname | id, project (of geen), titel, moment van opnemen, lengte in seconden, deelnemers (namen), zichtbaarheid (privé of team), status (verwerken, klaar, mislukt), verslag (Markdown, of leeg), nagekeken |
| Opname met transcript | hetzelfde, plus de regels van het transcript |
| Regel van het transcript | tijdstip in seconden vanaf het begin, spreker, tekst. Geen eindtijd |

In de echte app wordt hiervan niets bewaard: er is geen bestand, map of tabel voor opnames. De demo bewaart haar
voorbeelden in de browser.

**Toestanden voor de gebruiker**

| Status | Nagekeken | De app toont |
|---|---|---|
| verwerken | maakt niet uit | "Processing" |
| mislukt | maakt niet uit | "Processing failed" |
| klaar | nee | "To review" |
| klaar | ja | "Reviewed" |

**Overgangen**

| Van | Naar | Door | Stand |
|---|---|---|---|
| (geen) | "Processing" | opnemen of uploaden | **[VOORSTEL]** |
| "Processing" | "To review" | verwerking klaar; de app ziet het bij het verversen | **[VOORSTEL]**; het verversen is **[OP SLOT]** |
| "Processing" | "Processing failed" | verwerking mislukt | **[VOORSTEL]** |
| "Processing failed" | "Processing" | opnieuw proberen | **[VOORSTEL]**; er is ook geen knop |
| "To review" | "Reviewed" | "Mark as reviewed" | **[OP SLOT]** |
| "Reviewed" | "To review" | "Review again" of "Undo" | **[OP SLOT]** |
| zonder project | gekoppeld | keuze in "Project:" | **[OP SLOT]** |
| gekoppeld | zonder project | "No project", of het project wordt verwijderd | **[OP SLOT]** |

In de demo gaat een opname nooit vanzelf van "Processing" naar een andere toestand.

## 10. Succescriteria

De tests zijn voor deze specificatie gelezen, niet opnieuw gedraaid, en de app is niet gestart.

| ID | Criterium | Hoe gemeten | Stand op de peildatum |
|---|---|---|---|
| **SC-01** | Nergens in de app of demo staat een nagemaakte opname | Tests van lijst, detail, echte backend en demo | Getest voor die vier. Zijbalk en palet hebben hiervoor geen test |
| **SC-02** | De leeskant werkt met een backend die opnames kent | Schermtests met de demo-backend en de functie aan | Deels: lijst, project, verslag, plek van de knop, gearchiveerd project en een opname die verwerkt wordt. Niet: klikken op nakijken, "Undo", koppelen, een sessie starten, de startknop bij alleen een ontbrekend project, key of model, verversen, de foutstanden, de toestand mislukt en "By project" in het scherm |
| **SC-03** | Een gebruiker begrijpt uit de slotzin wat er aan de hand is en wat hij kan doen | Gebruikerstest | Niet gemeten |
| **SC-04** | Een geluidsbestand komt via de proxy als tekst terug | Verzoek met een echt model | Niet gemeten. Getest is alleen dat een fout van LiteLLM geen key lekt |
| **SC-05** | Een testopname van 10 minuten met 3 sprekers in het Nederlands levert een Markdown-bestand met gescheiden sprekers (referentie, "Klaar als") | Handmatige toets | Niet te meten: niet gebouwd. Past niet bij `O2` (K3) |
| **SC-06** | De AI voert "vat de laatste meeting samen" goed uit (referentie, "Klaar als") | Handmatige toets | Niet te meten: niet gebouwd |

## 11. Randgevallen

RG-01 tot en met RG-04 gelden nu; de andere gelden zodra de functie aan staat.

| ID | Situatie | Wat er gebeurt |
|---|---|---|
| **RG-01** | Een oude link naar `#/gesprekken` | De pagina voor een onbekend adres, ook voor `#/p/<id>/gesprekken` (`P51`). Sommige andere oude adressen werken nog wel: `#/vandaag` en `#/voor-jou` openen Voor jou, en oude adressen van onderdelen van de projectinstellingen openen de nieuwe plek (`code`) |
| **RG-02** | Het tabblad "Meetings" in My agent | Zelfde slot als in elk project (FR-003; zie BG-05) |
| **RG-03** | Een link naar een opname terwijl de functie uit staat | Het slot onder de titel "Meetings", niet "This meeting no longer exists": de app weet niet of ze bestaat (FR-007) |
| **RG-04** | Een gebruiker heeft al een transcript van elders | Hij kan het als bijlage in een sessie zetten. Er is een commando `/capture` (in de app "Capture"; [werkwijzen-en-skills](../werkwijzen-en-skills/spec.md)), en My agent heeft een sjabloon om er een vergadernotitie van te maken ([my-agent](../my-agent/spec.md)). De notitie komt in `Resources/Meetings/` van het project of gebied, anders in `01 Journal/Meetings/`. Die notitie verschijnt niet bij "Meetings" |
| **RG-05** | De opname wordt verwerkt en staat toch als nagekeken in de gegevens | "Processing" (FR-019) |
| **RG-06** | Klaar, maar zonder verslag | De toestand zegt "To review" en de knop "Mark as reviewed" staat er, terwijl "Report" "Processing this meeting failed" zegt (BG-06) |
| **RG-07** | Mislukt, maar met een transcript | "Report" toont de mislukking, "Transcript" de regels |
| **RG-08** | Een opname van minder dan een halve minuut | De lengte is "1m" |
| **RG-09** | Een opname zonder deelnemers | "0 participants" (afgeleid) |
| **RG-10** | Het project van de opname is verwijderd | In de lijst "No project", en onder die groep. De keuzelijst toont ook "No project" |
| **RG-11** | De opname hoort bij My agent | De app kan dat zelf niet instellen. Staat het in de gegevens, dan toont de keuzelijst "No project" en zegt de startknop "Link the meeting to a project first", terwijl de lijst wel de naam van My agent toont (afgeleid) |
| **RG-12** | De titel bestaat uit tekens buiten `a`–`z` en `0`–`9` | De bijlage heet `report-meeting.md`. Een letter met een accent wordt een streepje (FR-043) |
| **RG-13** | De titel begint met "Meetings" of "Meetingnotities" | De sessie heet toch "Meeting: Meetings …", want alleen het hele woord telt (FR-040; afgeleid) |
| **RG-14** | Verversen op de achtergrond mislukt | De pagina ruilt haar inhoud in voor de foutstand, ook al had ze gegevens. Bij een volgende geslaagde poging komt de inhoud terug (afgeleid) |
| **RG-15** | De projecten of de status zijn nog aan het laden | De knop voor een sessie staat uit met een reden die even later niet meer klopt, zoals "Link the meeting to a project first" (afgeleid) |
| **RG-16** | De zichtbaarheid van een project verandert na het koppelen | De opname houdt in de demo de oude (FR-048) |
| **RG-17** | De opname wordt verwerkt of is mislukt, maar heeft wel een verslag | "Report" toont het verslag niet, maar de startknop kijkt alleen of er een verslag is: een sessie starten kan dan wel (afgeleid) |
| **RG-18** | De lijst met opnames is er, maar de lijst met projecten laadt nog of laadt niet | Op de pagina "Meetings" zegt elke rij "No project", en "By project" geeft één groep met die naam. Er is geen melding (afgeleid) |
| **RG-19** | De opname hoort bij een gearchiveerd project | In de lijst staat de gewone projectnaam, ook als kop van een groep. Alleen de keuzelijst op de pagina van de opname zegt "(archived)" (afgeleid) |

## 12. Bekende grenzen

BG-01 tot en met BG-03 gelden nu. BG-04 tot en met BG-13 tellen pas als het slot eraf gaat; los ze dan eerst op of
beslis erover.

| ID | Grens | Gevolg | Stand |
|---|---|---|---|
| **BG-01** | De functie bestaat niet, maar staat wel in de zijbalk, het palet en elk project | De gebruiker klikt drie keer op iets wat er niet is; de rij zelf waarschuwt niet | Volgt uit `P4` en `V2-3`. Of het in de eerste release zo blijft: OV-01 |
| **BG-02** | "Ask your administrator when it will be available" | De beheerder kan de functie niet aanzetten en heeft er geen informatie over | Bekend; geen besluit gevonden |
| **BG-03** | De schermcode en de voorbeelden achter het slot zijn alleen via tests te bereiken | Niemand ziet ze in gebruik, dus ze kunnen ongemerkt verouderen | Gevolg van `A69` (OV-11) |
| **BG-04** | Bij een mislukte opname is er geen knop om het opnieuw te proberen. De tekst zegt "Record the meeting again", maar opnemen bestaat niet. De startknop zegt "Wait for the report to be ready", terwijl er niets komt | De gebruiker zit vast | Open; `routes` noemt een route om opnieuw te proberen |
| **BG-05** | My agent heeft het tabblad "Meetings", maar staat niet in de keuzelijst | De lege stand raadt aan een opname te koppelen, en dat kan niet. Het tabblad blijft altijd leeg | Open |
| **BG-06** | Een klare opname zonder verslag heet tegelijk "To review" en mislukt (RG-06) | Tegenstrijdig scherm | Open |
| **BG-07** | De app haalt altijd alle opnames op, elke 30 seconden zolang ze zichtbaar is, op elk scherm, ook voor de teller. Er is geen bladeren en geen zoeken | Wordt zwaarder met het aantal opnames; de verslagen gaan steeds mee | Open |
| **BG-08** | Alleen het aantal deelnemers is te zien, niet wie | De gebruiker moet het transcript lezen | Reden niet vastgelegd |
| **BG-09** | Een sessie krijgt alleen het verslag, ook als niemand het nakeek | De AI bouwt voort op mogelijke fouten en kan ze niet met het transcript vergelijken | OV-10 |
| **BG-10** | Zonder project is er bij één key per project geen key voor de transcriptie: de proxy antwoordt 401 `litellm_key_missing` | Een opname zonder project is dan niet te verwerken (afgeleid) | OV-04 |
| **BG-11** | Een Whisper-model op de Bonzai Key komt waarschijnlijk ook in de lijst met modellen voor sessies, want die filtert niet op soort model (afgeleid) | De gebruiker kan een model kiezen dat geen antwoord kan geven | Hoort bij [modellen](../modellen/spec.md) |
| **BG-12** | Het verslag gaat als kopie de sessie in: een latere wijziging of verwijdering van de opname raakt die kopie niet | Twee versies van hetzelfde verslag | Volgt uit FR-042; geen besluit gevonden |
| **BG-13** | Het moment van een opname heeft geen jaartal, ook niet in de vraag aan de AI (FR-012, FR-041) | Een opname van een jaar geleden is alleen aan haar plek in de lijst van een recente te onderscheiden | Open; reden niet vastgelegd |

## 13. Waar de bronnen elkaar tegenspreken, en wat deze specificatie aanhoudt

| # | Wat de bronnen zeggen | Deze specificatie houdt aan |
|---|---|---|
| K1 | [`live-doet-niet-alsof`](../../kennisbank/knowledge/besluiten/platform/live-doet-niet-alsof.md) (`V2-6`), het begrip opname, `transcriptie-via-litellm`, `ui-v2.md`, [`release-notes.md`](../../release-notes.md), `ontbrekende-server-routes.md` en `apps/bonzaiwork/README.md`: de demo heeft opnames aan of toont voorbeelden | De code: ook de demo staat op slot (`A69`). De voorbeelden bestaan, maar zijn niet te zien |
| K2 | `ontbrekende-server-routes.md` noemt `#/gesprekken` en de zin "Gesprekken opnemen kan nog niet in deze versie", met uitleg eronder | De code: `#/opnames` en één Engelse zin (FR-004, FR-005) |
| K3 | Referentie §1 en §6.D: sprekerherkenning, klaar bij drie gescheiden sprekers. `O2`: Whisper herkent geen sprekers, hooguit "ik en de anderen" | `O2`, het latere besluit. De toets in SC-05 moet anders of vraagt een ander model (OV-05) |
| K4 | Referentie §6.D2: de eerste uitvoering is een cloud-API met sprekerherkenning, "of via LiteLLM" | LiteLLM (`O2`) |
| K5 | Drie bestemmingen voor het resultaat. Referentie §6.D3: Markdown in `/meetings/` van de werkmap. `routes`: de server bewaart het en geeft het via een route. De sjablonen van My agent: `Resources/Meetings/` van het project, anders `01 Journal/Meetings/` | Niet beslist (OV-02). De schermen gaan uit van een server die opnames geeft |
| K6 | Fase 1 van de referentie is microfoon plus upload, dus één spoor. `O2` haalt "ik en de anderen" uit twee sporen | Beide staan er als voorstel. In fase 1 is die splitsing er niet (US-8, scenario 2) |
| K7 | De referentie geeft elk stuk tekst een begin én een eind. Het contract van de app heeft alleen een begin | De code (§9) |
| K8 | README en referentie: een eigen schakelaar in een eigen register, zodat het register van OpenWork niet gewijzigd hoeft te worden | Er is geen schakelaar. Dat register is intussen wel gewijzigd voor de vier releasevlaggen ([releaseschakelaars](../releaseschakelaars/spec.md)), dus die reden geldt niet meer (OV-03) |
| K9 | `frontend-contract.md`: opnames zijn "Bewust buiten scope" en er komt geen knop in de composer | Er zijn schermen, en de composer heeft een uitgeschakelde microfoon voor dicteren |
| K10 | Referentie §6.D2: later lokaal uitschrijven met whisper.cpp. `E4` en `O2`: alleen LiteLLM | LiteLLM. Of lokaal mag, is open; [`microfoon-is-dicteren`](../../kennisbank/knowledge/besluiten/functies/microfoon-is-dicteren.md) noemt dezelfde vraag voor dicteren (OV-06) |
| K11 | Drie namen: "gesprek" (`V2-2`), "opname" (`P47`, `P51`), "meeting" (`V3-2`) | In de app "Meeting", in documenten "opname", in adressen `opnames` (`V3-2`) |
| K12 | Een opmerking in de code: de pagina van een opname kijkt "on the list's rhythm" | De waarden verschillen: 15 seconden voor de opname, 30 voor de lijst (FR-018, FR-026) |
| K13 | Referentie §6.D5: een bewaartermijn voor geluidsbestanden. Het sjabloon van My agent (`AGENTS.md` en `HARNESS/vault/capture.md`): verwijder een transcript of opname nooit zolang `user_verified_on` van de notitie leeg is. Het sjabloon van teamkennis: zet geen ruw transcript of ruwe opname in de gedeelde map zonder te controleren dat inhoud en bewaartermijn voor elk lid goedgekeurd zijn | Niet beslist (OV-02, OV-08). De regels in de sjablonen gelden nu voor de AI, niet voor de app |

## 14. Open vragen

- **OV-01** Wanneer en in welke volgorde komt het vervolg: uploaden, opnemen, verwerken? En blijft "Meetings" tot die
  tijd zichtbaar in de eerste release? `P4` zegt zichtbaar op slot; een eigen besluit voor opnames is niet gevonden.
  Komt er ook een koppeling met een vergaderdienst (FR-055)? **[OPEN]**
- **OV-02** Waar komen geluid, transcript en verslag te staan: als Markdown in het project of My agent, of in een eigen
  opslag van de server (K5)? Dit bepaalt ook of ze in de geschiedenis van My agent vallen en of de AI ze gewoon kan
  lezen, zonder eigen hulpmiddelen (FR-063). **[OPEN]**
- **OV-03** Welke schakelaar zet opnames aan: een vlag in het featureregister, een eigen schakelaar, of alleen wat de
  server zegt te kunnen (FR-064, FR-065, K8)? **[OPEN]**
- **OV-04** Welk Whisper-model, waar stel je het in, en welke Bonzai Key betaalt een opname zonder project (BG-10)?
  **[OPEN]**
- **OV-05** Is "ik en de anderen" genoeg, of komt er een model met sprekerherkenning achter LiteLLM? Wat toont de app
  bij een geüpload bestand met één spoor (K3, K6)? **[OPEN]**
- **OV-06** Mag spraak lokaal verwerkt worden, naast de regel dat LiteLLM de enige aanbieder is (K10)? Voor dicteren
  noemt `ontbrekende-server-routes.md` een route `POST /bonzaiwork/transcribe` als dat niet lokaal gebeurt. Of opnames
  en dicteren die weg delen, is niet beslist (zie [chat](../chat/spec.md)). **[OPEN]**
- **OV-07** Welk model en welke opdracht maken het verslag, en heeft het een vaste vorm? De voorbeelden in de demo
  hebben onder meer koppen voor samenvatting, afspraken en actiepunten, maar dat is voorbeeldinhoud en geen besluit.
  **[OPEN]**
- **OV-08** Hoe worden toestemming, zichtbare opname, bewaartermijn en verwijderen ingevuld (FR-057 tot en met FR-059)?
  Toestemming van de andere deelnemers noemt geen enkele bron. Een bewaartermijn moet ook passen bij de regel van My
  agent dat ruw bewijs blijft staan tot de gebruiker de notitie controleerde (K13). **[OPEN]**
- **OV-09** Wat betekent een opname die voor het team zichtbaar is (FR-048), nu een sessie altijd privé is en alleen
  `/share` iets met het team deelt ([teamkennis](../teamkennis/spec.md))? Het plan van delen op verzoek (§8) laat een
  verslag via een sessie delen, niet de opname zelf. **[OPEN]**
- **OV-10** Moet een verslag nagekeken zijn voordat er een sessie over start, en moet het transcript mee (FR-038,
  BG-09)?
  **[OPEN]**
- **OV-11** Moet de demo de schermen toch kunnen tonen, bijvoorbeeld met een adresparameter, zodat ze te beoordelen zijn
  (BG-03)? **[OPEN]**
- **OV-12** Hoe groot mag een opname zijn? Grenzen van LiteLLM en het model, opknippen en hervatten staan nergens.
  **[OPEN]**
- **OV-13** Wat kan een gebruiker met een opname zelf: verwijderen, hernoemen, het verslag verbeteren? De app zegt "It
  may have been deleted", maar verwijderen staat in geen enkel voorstel als route. **[OPEN]**
- **OV-14** Wordt een opname een bron bij een antwoord in een sessie? `routes` stelt dat voor; zie
  [chat](../chat/spec.md). **[OPEN]**
- **OV-15** Wanneer is het uitschrijven van Nederlands goed genoeg, en hoe wordt dat getoetst (FR-061)? De enige toets
  op papier is SC-05. **[OPEN]**

## Bijlage A. Herkomst: besluiten per eis

Besluitbestanden staan in `docs/bonzaiwork/kennisbank/knowledge/besluiten/`.

| Besluit | Id | Eisen |
|---|---|---|
| [`platform/transcriptie-via-litellm`](../../kennisbank/knowledge/besluiten/platform/transcriptie-via-litellm.md) | O2 | D-4, FR-051, FR-053, FR-054; K3, K4, K6 |
| [`platform/live-doet-niet-alsof`](../../kennisbank/knowledge/besluiten/platform/live-doet-niet-alsof.md) | V2-6 | D-1, FR-005 tot en met FR-008, NFR-01; K1 (het deel over de demo geldt niet meer voor opnames) |
| [Werklijst van fase 7](../../to-do/delen-op-verzoek-fase7/werklijst.md) | A69 | FR-006, NFR-01, BG-03; K1 |
| [`breinen/wie-het-project-ziet-en-teamkennis`](../../kennisbank/knowledge/besluiten/breinen/wie-het-project-ziet-en-teamkennis.md) | P46 (C3) | FR-050 (de demo heeft geen opnames met het team), OV-09 |
| [`ui-v2.md`](../../ui-v2.md), de besluiten | V2-3 | FR-001, BG-01 |
| [`ui-v2.md`](../../ui-v2.md), Schermen | – | D-2 |
| [`functies/microfoon-is-dicteren`](../../kennisbank/knowledge/besluiten/functies/microfoon-is-dicteren.md) | V2-5 | §3, §4; K9, K10 |
| [`functies/app-in-het-engels`](../../kennisbank/knowledge/besluiten/functies/app-in-het-engels.md) | V3-2 | FR-012, NFR-10; K11 |
| [Afwijkingen van delen op verzoek](../../to-do/delen-op-verzoek-afwijkingen.md) | P51 | FR-004, RG-01; K11 (het adres geldt nog, het woord in de app niet) |
| [`platform/demo-zonder-namen-van-personen`](../../kennisbank/knowledge/besluiten/platform/demo-zonder-namen-van-personen.md) | – | FR-050 |
| [`platform/litellm-enige-provider`](../../kennisbank/knowledge/besluiten/platform/litellm-enige-provider.md) en de [harde eisen](../../kennisbank/knowledge/eisen/harde-eisen.md) | E1, E4, E5 | D-4, FR-052, FR-053, NFR-09; K10 |
| [`platform/key-per-gebruiker-of-project`](../../kennisbank/knowledge/besluiten/platform/key-per-gebruiker-of-project.md) | O1 | BG-10, OV-04 |
| [`referentie.md`](../../referentie.md) §6.D (voorstel, geen besluit) | D1 tot en met D5, Fasering | FR-054 tot en met FR-059, FR-061 tot en met FR-063, FR-065; K13, OV-15 |
| [`ontbrekende-server-routes.md`](../../ontbrekende-server-routes.md) (voorstel, geen besluit) | – | FR-055 (vergaderdienst), FR-060, FR-064, OV-06, OV-14 |

Vervangen besluiten, alleen als geschiedenis:

| Besluit | Id | Vervangen door |
|---|---|---|
| [`functies/sessie-en-gesprek`](../../kennisbank/knowledge/besluiten/functies/sessie-en-gesprek.md) | V2-2 | P47: een opname heette hier "gesprek" |
| [`functies/woorden-in-de-app`](../../kennisbank/knowledge/besluiten/functies/woorden-in-de-app.md) | P47 | V3-2: het woord "opname" in de app werd "meeting" |
