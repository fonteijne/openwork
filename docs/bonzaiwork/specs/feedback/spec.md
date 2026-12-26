# Feedback sturen: specificatie

Hoe een gebruiker vanuit BonzaiWork een fout of een idee meldt, en waarom het zo werkt, zoals het op 25 december 2026
gebouwd is. Hoe het gebouwd is, staat in [plan.md](plan.md).

| | |
|---|---|
| **Status** | Gebouwd en live, zonder schakelaar. Ontworpen op 30 oktober 2026 voor issue #9. Samengevoegd op 1 november 2026 (PR #5 en PR #12) en onderdeel van `nightly`. |
| **Peildatum** | 25 december 2026. De code is gelezen op commit `986ab2457`. |
| **Bronnen** | [`feedback.md`](../../feedback.md) (ontwerp en besluiten B1 tot en met B5), [`frontend-contract.md`](../../frontend-contract.md) (de tweede §7.5), [`architectuur/feedback.md`](../../kennisbank/knowledge/architectuur/feedback.md) in de kennisbank |
| **Besluiten** | [`feedback-redirect`](../../kennisbank/knowledge/besluiten/functies/feedback-redirect.md), [`fouten-op-hun-plek`](../../kennisbank/knowledge/besluiten/functies/fouten-op-hun-plek.md), [`app-in-het-engels`](../../kennisbank/knowledge/besluiten/functies/app-in-het-engels.md) en [`zijbalk-voor-jou`](../../kennisbank/knowledge/besluiten/functies/zijbalk-voor-jou.md) (bijlage A) |
| **Grenst aan** | [desktop-en-verpakking](../desktop-en-verpakking/spec.md): het deel van de desktop-app dat venster, logs en Downloads aanlevert, en de smoketest. [app-shell](../app-shell/spec.md): het gebruikersmenu, het opdrachtenpalet en de foutmelding bovenaan de werkplek. [ontwerpsysteem-en-teksten](../ontwerpsysteem-en-teksten/spec.md): dialoog, schakelaar, toast. [upstream-fork](../upstream-fork/spec.md): het aanhaakpunt van de server en het host-token. [frontend-contract-en-demo](../frontend-contract-en-demo/spec.md): de demo. [releaseschakelaars](../releaseschakelaars/spec.md): welke functies uit te zetten zijn; feedback hoort daar niet bij. [mobiele-app](../mobiele-app/spec.md): feedback vanaf een telefoon (voorstel) |
| **Beslist door** | de eigenaar van BonzaiWork |

## Hoe je dit leest

- `spec.md` zegt wat het product doet en waarom, `plan.md` hoe het gebouwd is. De specificatie beschrijft wat er is, niet
  wat er moet komen. Waar een document en de code verschillen, volgt ze de code en staat het verschil in §13.
- Teksten van de app staan in het Engels tussen aanhalingstekens, zoals de app ze toont ("Send feedback"). De
  formulieren op GitHub en de vaste koppen in de logs zijn Nederlands; die staan hier zoals ze zijn.
- Nummers: `US` gebruikersverhaal, `FR` functionele eis, `NFR` niet-functionele eis, `SC` succescriterium, `RG`
  randgeval, `BG` bekende grens, `K` een tegenspraak tussen bronnen (§13), `OV` open vraag.
- Tussen haakjes staat waar een eis vandaan komt: `B1` tot en met `B5` zijn de besluiten in `feedback.md` §8, `F§n`
  wijst naar paragraaf n van `feedback.md`, en `code` betekent dat alleen de code (of een opmerking daarin) het zegt.
  `§n` zonder `F` of bestandsnaam ervoor wijst naar deze specificatie.
- "Afgeleid" betekent: het volgt uit de code, maar is niet in een draaiende app bekeken.
- Merktekens: **[OPEN]** de eigenaar moet nog beslissen, **[NIET GEMETEN]** niet getest op dat platform of met het echte
  systeem, **[VOORSTEL]** niet gebouwd.

## 1. In het kort

De gebruiker kiest "Send feedback" in het gebruikersmenu of in het opdrachtenpalet. Voordat er iets in beeld komt, maakt
de app een schermfoto van haar eigen venster en leest ze de laatste regels van haar logs. Daarna verschijnt een dialoog
met twee keuzes: "Something went wrong" of "I have an idea". De gebruiker typt een paar zinnen.

Bij een fout ziet hij wat er meegaat: een miniatuur van de schermfoto, die hij kan uitzetten, en de logs, waar sleutels,
e-mailadressen en de naam van zijn thuismap uit gehaald zijn. Met "Continue on GitHub" zet de app `screenshot.png` en
`logs.txt` in een nieuwe map in Downloads, wijst ze die map aan en opent ze in de browser een formulier op GitHub waarin
zijn tekst en de versies al staan. De gebruiker sleept de bestanden in het formulier en verstuurt het zelf, met zijn eigen
GitHub-account. Bij een idee gaan er geen bestanden mee: dan opent alleen het formulier.

De app verstuurt zelf niets. Ze heeft geen sleutel van GitHub en er is geen tussendienst. Kan de app geen schermfoto en
logs maken, zoals in de demo, dan werkt de dialoog ook: ze opent dan alleen het formulier.

## 2. Waarom

De gebruiker van BonzaiWork is niet technisch. Loopt hij tegen een fout aan, dan weet hij niet welke versie hij heeft,
waar de logs staan of wat een ontwikkelaar nodig heeft. De app weet dat wel. Daarom kiest de gebruiker alleen een soort en
typt hij een paar zinnen, en levert de app de rest (F§1).

Daaruit volgen vijf keuzes:

1. **De gebruiker maakt het issue zelf aan op GitHub (B2).** Zelf een issue aanmaken vraagt een sleutel van GitHub. Die kan
   niet in de app, want alles in een app is eruit te halen. Dan is een relay nodig: een eigen dienst die de sleutel
   bewaart. Door de gebruiker naar GitHub te sturen, is er geen sleutel, geen relay en geen server nodig. De prijs is
   dat iedere gebruiker een GitHub-account en toegang tot de repository nodig heeft.
2. **De bestanden gaan via Downloads, niet via de link.** GitHub kapt lange links af, dus logs gaan nooit in de link (F§9).
   De gebruiker sleept de bestanden zelf in het formulier.
3. **Wat de gebruiker ziet, is wat er in het logbestand komt.** De server schoont op één plek op, en de dialoog toont precies
   die opgeschoonde tekst (F§5).
4. **Liever te veel weghalen dan te weinig.** Een logregel zonder nummer is nog bruikbaar; een gelekte sleutel is niet
   terug te halen (`code`).
5. **Feedback werkt altijd.** Ontbreken logs, schermfoto of opslag, dan kan de gebruiker nog steeds melden (F§1, F§9).

De schermfoto moet gemaakt zijn voordat de dialoog in beeld komt, anders staat de dialoog op de foto in plaats van het
probleem. Daarom verzamelt de app eerst en toont ze dan pas iets (F§3, `code`).

## 3. Begrippen

| Begrip | In de app | In code en docs | Betekenis |
|---|---|---|---|
| Feedback | "Send feedback" | `feedback`, "Feedback sturen" | Een fout of een idee melden vanuit de app. |
| Fout | "Something went wrong" | categorie `bug`; in `feedback.md` "Er gaat iets mis" | De soort die standaard gekozen is. Alleen hier gaan bestanden mee. |
| Idee | "I have an idea" | categorie `idea` | Een voorstel zonder bestanden. |
| Rapport | – | `FeedbackReport`, `Report` | Wat de server bij het openen verzamelt: systeemregel, opgeschoonde logs en schermfoto. |
| Schermfoto | "screenshot" | `screenshot`, `screenshot.png` | Een PNG van het venster van de app, niet van het hele scherm. |
| Logs | "logs" | `logs`, `logs.txt` | Eén opgeschoonde tekst met de systeemregel, de notities en de laatste regels van twee logbestanden. |
| Notities | – | `notes` | Wat de app zelf aan de logs toevoegt: haar versie, het scherm waar de gebruiker was en de recente fouten. |
| Recente fouten | "Latest errors in the app:" | `recent-errors` | De laatste 20 fouten van de schermen, alleen in het geheugen. |
| Omgevingsblok | – | `omgeving` | Een paar regels met versies, systeem en scherm in het formulier op GitHub. |
| Feedbackmap | "the … folder" | `BonzaiWork-feedback-<datum-tijd>` | De nieuwe map in Downloads waarin de bestanden komen. |
| Formulier | "the form" | issue-formulier, `bonzaiwork-bug.yml`, `bonzaiwork-idee.yml` | Het formulier op GitHub dat de app vooraf invult. |
| Bron van venster en logs | – | `DiagnosticsSource` | Het deel van de desktop-app dat de server het venster, de logbestanden en Downloads geeft. |
| Host-token | – | `host-token` | Het bewijs dat een verzoek van de desktop-app op dit apparaat komt. |
| Client-token | – | `Authorization: Bearer` | Elk ander token van de server dan het host-token: het vaste client-token uit de instellingen van de server, of een token dat de server uitgaf (`owt_…`, van de eigenaar, een medewerker of een kijker). Voor feedback is het nooit genoeg. |

Woorden die verwarren:

- **Notities** zijn hier geen notities van My agent en ook niet de tekst die de gebruiker typt. De getypte tekst komt
  nergens in de logs.
- **Bonzai en BonzaiWork.** De app heet "Bonzai" in haar teksten. De feedbackmap, het omgevingsblok en de formulieren
  zeggen "BonzaiWork" (OV-04).
- **Melding** is wat de gebruiker op GitHub instuurt. Een zin van de app over iets dat misging, heet hier foutmelding.
- **De werkplek** is het deel van het venster rechts van de zijbalk ([app-shell](../app-shell/spec.md)).

## 4. Doelen en wat er bewust niet is

**Doelen**

- **D-1** Een gebruiker zonder technische kennis meldt een fout of idee vanuit de app met één keuze en een paar zinnen (F§1).
- **D-2** Wie de melding leest, heeft versies, systeem en bij een fout ook schermfoto en logs, zonder dat de gebruiker die
  hoeft op te zoeken (F§1).
- **D-3** De app verstuurt niets; alleen de gebruiker verstuurt (B2).
- **D-4** In het logbestand staan geen sleutels, tokens, e-mailadressen of naam van de thuismap (F§1). Dit is een vangrail
  met bekende gaten (BG-05).
- **D-5** Feedback werkt ook zonder schermfoto en logs (F§1).

**Bewust niet gebouwd**

- Een sleutel van GitHub in de app: alles in een app is eruit te halen (B2).
- Een relay die het issue namens de gebruiker maakt (B2). Komen er gebruikers zonder GitHub, dan kan "Continue on GitHub"
  later een knop voor versturen worden; de dialoog en de verzamelde gegevens blijven dan hetzelfde (F§2).
- Bestanden uploaden vanuit de app: volgt uit de keuze zonder sleutel en relay (B2).
- Naam of e-mailadres meesturen: het GitHub-account is de afzender (B5).
- Een voorstel voor de categorie door de AI: "kan later" (B3).
- De schermfoto opschonen: de gebruiker ziet een miniatuur en kan hem uitzetten (F§5).
- Een releaseschakelaar: het document noemt het toevoegende schermen, die toen geen schakelaar kregen (F§6). De regel is
  sindsdien veranderd (K10, OV-06).
- **[VOORSTEL]** Feedback vanaf een telefoon zonder schermfoto en logs van de computer, met extra patronen voor het
  opschonen (besluit K12 van `mobiele-app-plan.md`, niet K12 uit §13). Zie [mobiele-app](../mobiele-app/spec.md).

## 5. Wie ermee te maken heeft

| Rol | Wat hij doet |
|---|---|
| Gebruiker | Kiest de soort, typt, bepaalt of de schermfoto meegaat, sleept de bestanden en verstuurt het formulier. Heeft een GitHub-account en toegang tot de repository nodig. |
| De app | Toont de dialoog, onthoudt recente fouten, bouwt de link en opent de browser. |
| De server | Verzamelt en schoont op, bewaart rapporten kort in het geheugen en schrijft de bestanden in Downloads. |
| De desktop-app | Geeft de server het venster, de plek van de logs en Downloads ([desktop-en-verpakking](../desktop-en-verpakking/spec.md)). |
| Lezer van de meldingen | Leest het issue op GitHub, met de labels `bug` of `feature` en `feedback`. |
| Beheerder van de repository | Geeft gebruikers toegang en zorgt dat het label `feedback` bestaat (B4). Doet dat op GitHub, buiten BonzaiWork. |
| Bouwer van een build | Kan een andere repository kiezen met `VITE_BONZAIWORK_FEEDBACK_REPO`. |
| De AI | Speelt geen rol: er is geen hulpmiddel voor feedback. |

## 6. Gebruikersverhalen en acceptatiescenario's

### US-1 Een fout melden met schermfoto en logs (P1)

De gebruiker loopt tegen een fout aan en meldt die vanuit de app.

**Waarom P1.** Dit is waarvoor de functie bestaat: een melding waar een ontwikkelaar iets mee kan.
**Los te toetsen.** De smoketest van de verpakte app opent de dialoog en slaat een rapport op.
`packages/bonzaiwork-feedback/test/feedback.test.ts` toetst verzamelen en opslaan. De dialoog van begin tot eind toets je
met de hand; daar is geen test voor.

1. **Gegeven** de desktop-app, **wanneer** de gebruiker in het gebruikersmenu onderaan de zijbalk "Send feedback" kiest,
   **dan** maakt de app eerst een schermfoto van haar venster en leest ze de logs, en verschijnt daarna de dialoog "Send
   feedback". De cursor staat in het tekstveld en "Something went wrong" is gekozen.
2. **Gegeven** het opdrachtenpalet, **wanneer** de gebruiker iets typt dat bij "Send feedback" past, zoals "feedback",
   **dan** staat de opdracht in de groep "Actions" en opent hij dezelfde dialoog. Zonder getypte tekst staat hij er niet.
3. **Gegeven** dat het verzamelen langer dan 1,5 seconde duurt, **dan** verschijnt de dialoog toch, met "Collecting logs…"
   op de plek van de bijlagen. Komt het rapport later binnen, dan verschijnen de bijlagen alsnog.
4. **Gegeven** een leeg tekstveld, of een met alleen spaties, **dan** is "Continue on GitHub" uitgeschakeld.
5. **Gegeven** een fout met tekst en een rapport, **wanneer** de gebruiker "Continue on GitHub" kiest, **dan** gebeurt dit
   in deze volgorde: de bestanden komen in een nieuwe map in Downloads, de bestandsbeheerder toont die map geselecteerd in
   Downloads, en de browser opent het vooraf ingevulde formulier.
6. **Gegeven** dat de bestanden zijn opgeslagen en de browser geopend is, **dan** blijft de dialoog open met de titel
   "Almost done" en de tekst "The form is open in your browser. Drag the files from the <map> folder into the form and
   click Create.", met "Open folder" en "Done".
7. **Gegeven** dat scherm, **wanneer** de gebruiker "Open folder" kiest, **dan** toont de bestandsbeheerder de map opnieuw,
   geselecteerd in Downloads. "Done" sluit de dialoog.
8. **Gegeven** dat het opslaan mislukt, **dan** opent GitHub nog niet. De dialoog blijft staan met de tekst, zegt "The files
   were not saved. Continue anyway and add a screenshot yourself.", en de knop heet "Continue on GitHub anyway".
   **Wanneer** de gebruiker die kiest, **dan** opent alleen het formulier en sluit de dialoog.
9. **Gegeven** dat de browser niet opent, **dan** blijft de dialoog met de tekst staan en meldt de app bovenaan de werkplek
   "The link did not open in your browser. Try again."
10. **Gegeven** dat de gebruiker de dialoog sluit met "Cancel", Esc, het kruisje of een klik ernaast, **dan** is zijn tekst
    weg, zonder waarschuwing. Bij een volgende keer openen begint alles opnieuw.

### US-2 Zien en bepalen wat er meegaat (P1)

De gebruiker ziet vooraf welke gegevens in de map komen en kan de schermfoto weglaten.

**Waarom P1.** Een schermfoto en logs kunnen iets bevatten dat hij niet wil delen.
**Los te toetsen.** De test van de routes toetst opslaan met en zonder schermfoto en dat `logs.txt` gelijk is aan de getoonde
tekst. De dialoog toets je met de hand.

1. **Gegeven** een fout met een rapport, **dan** toont de dialoog onder "Include" een miniatuur van de schermfoto, de
   schakelaar "Include screenshot" (aan), en "View logs" (dicht).
2. **Wanneer** de gebruiker "View logs" openklapt, **dan** ziet hij precies de opgeschoonde tekst die in `logs.txt` komt.
3. **Wanneer** hij "Include screenshot" uitzet, **dan** wordt de miniatuur doorzichtig (40%) en komt alleen `logs.txt` in de
   map.
4. **Gegeven** een rapport zonder schermfoto, **dan** staat er "No screenshot available", en staat de schakelaar uit en is hij
   niet te bedienen. De logs gaan wel mee.
5. **Gegeven** een fout met een rapport, **dan** zegt de dialoog waar de bestanden komen en wat eruit gehaald is: "We put
   the screenshot and logs in a folder in Downloads; drag them into the form on GitHub. We remove keys, passwords and
   email addresses." Die tekst is vast: ze noemt de schermfoto ook als er geen is of als de gebruiker hem uitzette
   (`code`).
6. **Gegeven** een fout met een rapport, **wanneer** de gebruiker de logs niet wil delen, **dan** kan hij ze in de dialoog niet
   uitzetten; hij sleept `logs.txt` niet in het formulier. De reden is niet vastgelegd.

### US-3 Geen geheimen in de logs (P1)

Wat in `logs.txt` staat, bevat geen sleutel, token, e-mailadres of naam van de thuismap.

**Waarom P1.** De gebruiker plakt dit bestand in een issue dat anderen lezen.
**Los te toetsen.** `packages/bonzaiwork-feedback/test/feedback.test.ts` (opschonen) en de smoketest, die een sleutel in de
notities zet en controleert dat hij weg is.

1. **Gegeven** logs met een sleutel (`sk-…`, `bwk_local_…`) of `Bearer …`, **wanneer** de app verzamelt, **dan** staat er
   `[redacted]` op die plek.
2. **Gegeven** een e-mailadres, **dan** staat er `[email]`. **Gegeven** een pad in een thuismap op macOS, Linux of Windows,
   **dan** staat er `~` in plaats van de thuismap.
3. **Gegeven** een gewone logregel met een pad van het programma en een kort nummer, **dan** blijft hij gelijk.
4. **Gegeven** een programma dat alleen een client-token heeft, ook dat van de eigenaar, **wanneer** dat een rapport vraagt,
   **dan** weigert de server: zonder host-token geeft hij geen schermfoto en geen logs.
5. **Gegeven** een Windows-pad met dubbele backslashes, zoals in de regels van de serverlog, **dan** blijft de
   gebruikersnaam staan. Dit is een bekend gat (BG-05, OV-02).

### US-4 Een idee sturen (P2)

**Waarom P2.** Ideeën zijn welkom, maar de functie is ontworpen rond fouten die anders niet na te gaan zijn.
**Los te toetsen.** `apps/bonzaiwork/src/features/feedback/issue-url.test.ts` voor de link; de dialoog met de hand, ook in
de demo.

1. **Gegeven** de dialoog, **wanneer** de gebruiker "I have an idea" kiest, **dan** heet het veld "What would you like?",
   verdwijnt "Include" en staat er "You finish the report on GitHub. Sign in there with your GitHub account." Tekst die er al
   stond, blijft staan.
2. **Wanneer** hij "Continue on GitHub" kiest, **dan** opent de browser het formulier voor ideeën, zegt een toast "Form
   opened in your browser" en sluit de dialoog. Er komt niets in Downloads.

### US-5 Melden zonder schermfoto en logs (P2)

In de demo, in een gewone browser, of als het verzamelen mislukt, kan de gebruiker nog steeds melden.

**Waarom P2.** De desktop-app is de gewone weg. Maar juist als er iets stuk is, moet melden niet ook stukgaan.
**Los te toetsen.** De demo openen en een fout sturen.

1. **Gegeven** de demo, of een app zonder host-token of zonder de routes voor feedback, **wanneer** de gebruiker de dialoog
   opent, **dan** staat er bij een fout "The screenshot and logs are not available here. Describe the error as precisely as
   possible."
2. **Wanneer** hij doorgaat, **dan** opent alleen het formulier, in een nieuw tabblad als er geen desktop-app is, en sluit de
   dialoog met de toast "Form opened in your browser".
3. **Gegeven** elke andere fout bij het verzamelen, **dan** gebeurt hetzelfde. De gebruiker krijgt geen foutmelding over het
   verzamelen zelf.
4. **Gegeven** dat het verzamelen nog loopt, **wanneer** de gebruiker al doorgaat, **dan** opent alleen het formulier en gaan
   er geen bestanden mee (BG-07).

### US-6 De melding afmaken op GitHub (P1)

**Waarom P1.** Zonder deze stap komt er geen melding aan.
**Los te toetsen.** `issue-url.test.ts` toetst de link. Het echte formulier is **[NIET GEMETEN]** in een test; open de link met
de hand.

1. **Gegeven** een fout, **dan** opent het formulier "BonzaiWork: er gaat iets mis" met de tekst onder "Wat ging er mis?", de
   versies onder "Versie en systeem" en een titel uit de eerste regel van de tekst.
2. **Gegeven** een idee, **dan** opent "BonzaiWork: ik heb een idee" met de tekst onder "Wat zou je willen?".
3. **Gegeven** de feedbackmap, **wanneer** de gebruiker de bestanden in het veld "Screenshot en logs" sleept en het formulier
   verstuurt, **dan** is het issue van zijn eigen GitHub-account.
4. **Gegeven** een gebruiker zonder GitHub-account of zonder toegang tot de repository, **dan** kan hij de melding niet
   afmaken. De app weet dat niet en zegt het niet (BG-01).

### US-7 Recente fouten gaan vanzelf mee (P3)

**Waarom P3.** Het maakt een melding beter, maar de melding werkt ook zonder.
**Los te toetsen.** Met de hand: laat een actie mislukken, open feedback en kijk onder "View logs". Er is geen test voor.

1. **Gegeven** dat de app eerder een fout bovenaan de werkplek toonde, of bij een kaart met een toestemming of vraag
   (in een sessie of op Voor jou) omdat het antwoord van de gebruiker niet aankwam, of een onverwachte fout in een scherm had,
   **wanneer** de gebruiker feedback opent, **dan** staan die fouten met hun tijd in de logs onder "Latest errors in the app:".
2. **Gegeven** geen fouten sinds de start, **dan** ontbreekt die kop.
3. **Gegeven** een herhaling van precies dezelfde fout direct achter elkaar, **dan** staat hij er één keer.
4. **Gegeven** een fout die een formulier zelf toonde, zoals bij het koppelen van een Bonzai Key, **wanneer** de gebruiker
   feedback opent, **dan** staat die fout er niet bij (BG-14).
5. **Gegeven** een antwoord van de AI dat mislukte, met de foutmelding in de sessie (zoals "The Bonzai Key’s budget is used
   up"), **wanneer** de gebruiker feedback opent, **dan** staat die fout er niet bij (BG-14).

### US-8 Een andere repository voor een build (P3)

**Waarom P3.** De standaard volstaat zolang alles in één repository komt.
**Los te toetsen.** Een build maken met de variabele en de geopende link bekijken.

1. **Gegeven** een build met `VITE_BONZAIWORK_FEEDBACK_REPO` als `eigenaar/repository`, **dan** opent feedback het formulier in
   die repository. Zonder waarde is dat `fonteijne/openwork`.
2. **Gegeven** een andere repository, **wanneer** die niet beide formulieren met dezelfde bestandsnamen en veldnamen heeft,
   **dan** vult de link het formulier niet goed in (afgeleid; FR-037).

## 7. Functionele eisen

"Het systeem" is BonzaiWork: de app en de server samen.

### A. Openen

- **FR-001** "Send feedback" staat in het gebruikersmenu onderaan de zijbalk, tussen "Keyboard shortcuts" en "About Bonzai"
  (`zijbalk-voor-jou`, `code`; het ontwerp had een eigen knop in de zijbalk, K1).
- **FR-002** "Send feedback" staat in het opdrachtenpalet, alleen als de getypte tekst erbij past. Er is geen sneltoets
  (`code`; reden niet vastgelegd).
- **FR-003** Openen sluit het palet en de zijbalk-lade (`code`).
- **FR-004** Bij elke keer openen begint de dialoog leeg: soort fout, geen tekst, schermfoto aan, nieuw rapport. Van
  wat de gebruiker in de dialoog kiest of typt, wordt niets bewaard (`code`).
- **FR-005** Het systeem begint met de schermfoto en de logs voordat de dialoog in beeld komt, zodat de dialoog niet op de foto
  staat (F§3, `code`).
- **FR-006** De dialoog verschijnt zodra het verzamelen klaar of mislukt is, en uiterlijk na 1.500 ms, gerekend
  vanaf het begin van het verzamelen. Tot dan ziet de gebruiker niets, ook geen laadteken (`code`).
- **FR-007** Een rapport dat binnenkomt nadat de dialoog gesloten is, telt niet meer (`code`).

### B. De dialoog

- **FR-008** De gebruiker kiest zelf uit twee soorten: "Something went wrong" (standaard) en "I have an idea" (B3). Wisselen
  houdt de tekst.
- **FR-009** Het tekstveld heeft 4 regels en per soort een eigen label en voorbeeld (`app-in-het-engels`, `code`):

  | Soort | Label | Voorbeeld |
  |---|---|---|
  | fout | "What went wrong?" | "For example: I clicked Send and the session got stuck." |
  | idee | "What would you like?" | "For example: a button to save a session as a PDF." |

  Alleen bij een idee staat onder het veld: "You finish the report on GitHub. Sign in there with your GitHub account." Een
  schermlezer leest die regel bij het veld voor (`code`).

- **FR-010** Doorgaan kan alleen met tekst (spaties tellen niet) en niet terwijl er al een verzending loopt (`code`).
- **FR-011** Alleen bij een fout toont de dialoog "Include". Dat deel heeft drie standen: "Collecting logs…" zolang het
  verzamelen loopt, "The screenshot and logs are not available here. Describe the error as precisely as possible." zonder
  rapport, en anders de miniatuur, de schakelaar "Include screenshot", "View logs" en de uitleg uit US-2, scenario 5
  (`app-in-het-engels`, `code`).
- **FR-012** De miniatuur is altijd 112 pixels breed en 64 hoog. Het beeld vult dat vak en wordt bijgesneden, met de bovenkant in
  beeld: van een venster dat naar verhouding hoger is, valt de onderkant weg, en van een breder venster een strook links en
  rechts. De alt-tekst is "Bonzai screenshot"; de miniatuur is niet te vergroten (`code`).
- **FR-013** "View logs" toont exact de tekst die in `logs.txt` komt, zodat de gebruiker ziet wat er meegaat (F§5).
- **FR-014** De knoppen zijn "Cancel" en "Continue on GitHub"; na mislukt opslaan "Continue on GitHub anyway"
  (`app-in-het-engels`, `code`).

### C. Verzamelen

- **FR-015** Verzamelen en opslaan vragen het host-token. Het venster en de logs zijn van dit apparaat, en een client-token mag
  daar niet bij (F§4, `code`).
- **FR-016** De schermfoto is een PNG van het venster van BonzaiWork dat de focus heeft, en anders van het eerste zichtbare
  venster. Is er geen venster, is het beeld leeg of mislukt het, dan is er geen schermfoto en gaat de rest door (`code`).
- **FR-017** Het systeem leest de laatste 300 regels, binnen de laatste 256 KB, van `openwork-server.log` en
  `desktop-startup.log` in de map `logs` van de app-gegevens. Een halve eerste regel valt weg. Zet `OPENWORK_SERVER_LOG_FILE`
  een ander pad voor de serverlog, dan leest het dat (F§5, `code`).
- **FR-018** Een logbestand dat ontbreekt of niet te lezen is, wordt overgeslagen, omdat upstream de paden kan veranderen (F§9). Is
  er geen enkel bestand, dan staat er "Geen logbestanden gevonden."
- **FR-019** De tekst van de logs heeft deze volgorde, met een lege regel ertussen (`code`):
  1. `Systeem: <naam> <versie> (<architectuur>), Electron <versie>`, bijvoorbeeld `Systeem: macOS 15.1 (arm64), Electron 43.7.5`;
  2. de notities: `Bonzai <versie>, screen: <scherm>`, en als er recente fouten zijn `Latest errors in the app:` met per regel
     één fout;
  3. per logbestand een kop `== <bestandsnaam> (laatste 300 regels) ==` met de regels, of `(leeg)`.
- **FR-020** De notities zijn hoogstens 16.000 tekens; de rest valt weg. Een verzoek met een onleesbare inhoud, of een van meer dan
  65.536 tekens, geldt als een verzoek zonder notities en geeft geen fout (`code`).
- **FR-021** De server houdt rapporten in het geheugen (`code`):
  - a) opslaan geeft precies wat de gebruiker zag;
  - b) er blijven hoogstens 5 rapporten; het oudste gaat eruit;
  - c) komt er een nieuw rapport, dan gaan rapporten ouder dan 30 minuten weg;
  - d) na een herstart van de server zijn alle rapporten weg.
- **FR-022** Het systeem verzamelt bij elke keer openen, ook als de gebruiker daarna een idee kiest: de soort is dan nog niet
  bekend. Bij een idee gebruikt het uit het rapport alleen de systeemregel (`code`).

### D. Opschonen

- **FR-023** Opschonen gebeurt op één plek, op de server, over de hele tekst van de logs, vóórdat de app of de schijf hem krijgt
  (F§5).
- **FR-024** Het systeem vervangt, in deze volgorde (F§5, `code`):

  | Wat | Wordt |
  |---|---|
  | Waarden van minstens 8 tekens uit omgevingsvariabelen van de server met `TOKEN`, `KEY`, `SECRET` of `PASSWORD` in de naam, in hoofd- of kleine letters | `[redacted]` |
  | De eigen thuismap | `~` |
  | Het woord na `Bearer` of `Basic` (hoofd- of kleine letters): een reeks letters, cijfers of `. _ ~ + / = -` | `Bearer [redacted]` of `Basic [redacted]`, met het eerste woord zoals het er stond. Dat geldt ook in gewone tekst: "basic authentication failed" wordt "basic [redacted] failed" |
  | `sk` of `bwk_local`, dan `-` of `_`, dan minstens 6 letters, cijfers, `_` of `-` | `[redacted]` |
  | Een reeks van minstens 40 letters, cijfers, `_`, `+`, `=` of `-` | `[redacted]` |
  | Een e-mailadres | `[email]` |
  | `/Users/<naam>`, `/home/<naam>` en `<schijf>:\Users\<naam>` | `~` |

- **FR-025** Een `/` telt niet mee in de lange reeks, zodat paden leesbaar blijven (`code`).
- **FR-026** De schermfoto, de tekst van de gebruiker en het omgevingsblok worden niet opgeschoond. Voor de schermfoto is dat een
  keuze: de gebruiker ziet hem en kan hem uitzetten (F§5). Voor de tekst is geen reden vastgelegd (K6).

### E. Opslaan

- **FR-027** Alleen een fout met een rapport wordt opgeslagen, pas na de klik op "Continue on GitHub" (F§3, `code`).
- **FR-028** De bestanden komen in `Downloads/BonzaiWork-feedback-<JJJJ-MM-DD-UUMMSS>/`, met de lokale tijd van het verzamelen.
  Bestaat die map, dan krijgt de nieuwe `-2`, `-3` enzovoort. Het systeem overschrijft nooit iets. Bestaat Downloads
  zelf niet, dan maakt het systeem die map ook (`code`).
- **FR-029** In de map komt altijd `logs.txt`, en `screenshot.png` als er een schermfoto is en de gebruiker hem niet uitzette
  (F§3, `code`).
- **FR-030** Hetzelfde rapport mag vaker worden opgeslagen; elke keer komt er een nieuwe map (`code`).
- **FR-031** Mislukt het opslaan, dan opent GitHub niet vanzelf. De dialoog zegt het bij de bijlagen, en de volgende klik slaat het
  opslaan over (US-1, scenario 8). De fout staat dus op haar eigen plek (`fouten-op-hun-plek`).
- **FR-032** Na het opslaan wijst de bestandsbeheerder de map aan, voordat de browser opent (F§3, `code`).
- **FR-033** "Open folder" staat er alleen in de desktop-app (`code`).

### F. Het formulier op GitHub

- **FR-034** De app opent `https://github.com/<repository>/issues/new` in de browser van het systeem, met vier waarden
  (B2, F§4, `code`):

  | Waarde | Inhoud |
  |---|---|
  | `template` | `bonzaiwork-bug.yml` of `bonzaiwork-idee.yml` |
  | `title` | De eerste regel met tekst, met dubbele witruimte weg. Boven 80 tekens: de eerste 79, zonder spatie aan het eind, en `…`. |
  | `beschrijving` | De tekst van de gebruiker, zonder witruimte aan het begin en eind. Boven 2.000 tekens: de eerste 2.000 en `…`; de app zegt dat niet. |
  | `omgeving` | Het omgevingsblok. |

- **FR-035** Logs en schermfoto gaan nooit via de link, omdat GitHub lange links afkapt (F§5, F§9).
- **FR-036** Het omgevingsblok bevat niets persoonlijks (`code`):
  - a) het heeft hoogstens vijf regels: `- BonzaiWork: <versie>`, `- Server: <versie>`, `- Engine: <versie>`,
    `- Systeem: <systeem>` en `- Scherm: <scherm>`;
  - b) een onbekende versie van de server of de engine valt weg; zonder project is de versie van de engine onbekend;
  - c) zonder rapport is het systeem de omschrijving die de browser geeft;
  - d) het scherm is alleen de naam van de soort pagina in de code, zoals `home`, `tasks` of `project`, nooit de naam of het
    nummer van een project of sessie.
- **FR-037** De repository heeft twee formulieren. De bestandsnamen en de namen van de velden `beschrijving` en `omgeving` zijn een
  afspraak met de app: GitHub vult een veld uit de waarde met dezelfde naam (F§4).

  | | Fout | Idee |
  |---|---|---|
  | Bestand in `.github/ISSUE_TEMPLATE/` | `bonzaiwork-bug.yml` | `bonzaiwork-idee.yml` |
  | Naam | "BonzaiWork: er gaat iets mis" | "BonzaiWork: ik heb een idee" |
  | Omschrijving | "Meld een fout in BonzaiWork (meestal via Feedback sturen in de app)" | "Stel een verbetering voor BonzaiWork voor (meestal via Feedback sturen in de app)" |
  | Titel zonder app | `[Fout]: ` | `[Idee]: ` |
  | Labels (B4) | `bug`, `feedback` | `feature`, `feedback` |
  | `beschrijving`, verplicht | "Wat ging er mis?", met "Wat zag je, en wat had je verwacht?" | "Wat zou je willen?" |
  | Eigen velden, niet verplicht | `stappen`: "Wat deed je net daarvoor? (optioneel)"; `bijlagen`: "Screenshot en logs", met "Sleep screenshot.png en logs.txt uit de map BonzaiWork-feedback-… in je Downloads hierheen." | `waarom`: "Waarom helpt dit je? (optioneel)", met "Wat kun je dan wat nu niet of lastig kan?" |
  | `omgeving`, niet verplicht | "Versie en systeem", met "Vult de app zelf in." | hetzelfde |

  Alle velden zijn tekstvakken. `stappen` toont als voorbeeld "1. Ik opende het project …" en "2. Ik klikte op …".
- **FR-038** De repository is `fonteijne/openwork`, of de waarde van `VITE_BONZAIWORK_FEEDBACK_REPO` bij het bouwen. Na het bouwen
  is hij niet te wijzigen (F§4, B1).
- **FR-039** De app stuurt geen naam of e-mailadres als afzender mee (B5) en heeft geen sleutel van GitHub (B2).

### G. Afloop

- **FR-040** Na een fout met bestanden blijft dezelfde dialoog staan met "Almost done" (US-1, scenario 6), zodat het venster niet
  verspringt terwijl de inhoud verandert (`code`).
- **FR-041** Opent het formulier zonder dat er bestanden zijn opgeslagen (een idee, geen rapport, of doorgaan na mislukt opslaan),
  dan sluit de dialoog met de toast "Form opened in your browser" (`code`).
- **FR-042** Opent de browser niet, dan blijven dialoog en tekst staan en komt de fout bovenaan de werkplek, niet in een toast: een
  toast verdwijnt (`fouten-op-hun-plek`). Heeft de browser na 4 seconden nog niet geantwoord, dan telt
  dat als gelukt (`code`; RG-24).

### H. Zonder schermfoto en logs

- **FR-043** Elke fout bij het verzamelen leidt tot de dialoog zonder bijlagen, zonder foutmelding (F§4, `code`).
- **FR-044** Zonder desktop-app maar mét host-token (ontwikkelen met een losse server) is er geen schermfoto. De logs komen dan
  alleen uit `OPENWORK_SERVER_LOG_FILE`, en opslaan gaat naar `~/Downloads`, of naar de tijdelijke map als die niet bestaat
  (`code`).
- **FR-045** De demo verzamelt en bewaart niets; ze opent alleen het formulier (F§1).

### I. Recente fouten

- **FR-046** De app onthoudt de laatste 20 fouten, elk met de tijd (ISO, UTC) en hoogstens 500 tekens op één regel. Dezelfde fout
  direct achter elkaar telt één keer, omdat een nieuwe poging dezelfde fout herhaalt (`code`).
- **FR-047** Wat er in de lijst komt (`fouten-op-hun-plek`, `code`):
  - a) als `failure: <zin>`: elke fout bovenaan de werkplek, een antwoord van de gebruiker op een kaart met een
    toestemming of vraag dat niet aankwam (in een sessie of op Voor jou, waar dezelfde kaarten staan), en een mislukte
    aanmelding bij een connectie. Kan een bericht niet verstuurd worden, dan staat die fout bovenaan de werkplek en dus in de lijst;
  - b) als `error: …` of `unhandled rejection: …`: onverwachte fouten in de schermen, met hoogstens drie regels van waar het
    misging;
  - c) niet: een mededeling dat iets hier niet kan (op slot), want dat is geen fout;
  - d) niet: fouten die een formulier of dialoog zelf toont (zoals een Bonzai Key koppelen, een omgevingsvariabele, een skill, een
    routine of een project maken) en fouten bij het laden van een pagina. Ook niet: de foutmelding in de sessie als een
    antwoord van de AI mislukt (zoals een Bonzai Key die ontbreekt of geweigerd is, of een budget dat op is) en een mislukte stap
    van een hulpmiddel. Het besluit zegt dat elke foutmelding erin komt (K15, BG-14). Waarom deze ontbreken: reden niet
    vastgelegd.
- **FR-048** De lijst begint bij de start van de app, staat alleen in het geheugen en is weg na herladen of afsluiten (`code`).
- **FR-049** De lijst verlaat de app alleen als deel van een rapport en gaat door hetzelfde opschonen (`code`).

## 8. Niet-functionele eisen

| ID | Eis | Hoe het bewaakt wordt |
|---|---|---|
| **NFR-01** Niets verstuurd | De app en de server sturen niets naar GitHub. Alleen de browser van de gebruiker opent de link, na zijn klik | Volgt uit het ontwerp (B2); geen eigen test |
| **NFR-02** Toegang | Beide routes vragen het host-token. Zonder juist host-token antwoordt de server 401, ook op het client-token van de eigenaar. Heeft de app zelf geen host-token, dan stuurt ze niets en telt dat als 403 | `feedback.test.ts` (de routes vragen het host-token); de smoketest probeert verzamelen met het client-token van de eigenaar |
| **NFR-03** Privacy | `logs.txt` gaat door het opschonen van FR-024. Dat is een vangrail, geen garantie | `feedback.test.ts`, als aanvaller geschreven; de smoketest met een sleutel in de notities |
| **NFR-04** Niet bewaard | Antwoorden van de server hebben `cache-control: no-store`. Rapporten staan alleen in het geheugen | `code` |
| **NFR-05** Geen verlies | Opslaan overschrijft nooit een eerdere map | `feedback.test.ts` |
| **NFR-06** Tijd | Dialoog uiterlijk na 1.500 ms. Een poging bij de server duurt hoogstens 30 seconden; zegt de server dat hij nog opstart, dan probeert de app het opnieuw. Zijn de versies bij het openen ouder dan 5 minuten, dan haalt de app ze opnieuw op; tot het antwoord er is, gebruikt ze de oude. De toast staat 3,5 seconde | Waarden in de code; geen test |
| **NFR-07** Grenzen | 300 regels en 256 KB per logbestand; notities 16.000 tekens; 5 rapporten; 20 fouten van 500 tekens; titel 80 en tekst 2.000 tekens | `feedback.test.ts` voor de laatste regels, `issue-url.test.ts` voor titel en tekst; de rest niet |
| **NFR-08** Platformen | macOS, Windows en Linux | Alleen Linux: de smoketest in de CI. macOS en Windows **[NIET GEMETEN]** |
| **NFR-09** Toegankelijkheid | De soort is een keuzegroep "Feedback type"; het tekstveld heeft een label en krijgt de focus; mislukt opslaan is een foutmelding die een schermlezer voorleest; Esc sluit. Pijltjestoetsen in de keuzegroep zijn er niet (BG-11) | `code` |
| **NFR-10** Ontwerp | Eén dialoog in het midden, op telefoonbreedte een blad onderaan, volgens `DESIGN.md` | Met de hand op 1280×800 en 390×844 (F§7, 30 oktober 2026, met de oude Nederlandse teksten) |

## 9. Kernbegrippen en toestanden

| Begrip | Wat het vasthoudt |
|---|---|
| Rapport | nummer, tijd van verzamelen, systeemregel, opgeschoonde logs, schermfoto of niets |
| Invoer in de dialoog | soort, tekst, schermfoto aan of uit, rapport of niets, pad van de map, of het opslaan mislukte |
| Recente fout | tijd, één regel tekst |
| Omgevingsblok | versies van app, server en engine, systeem, scherm |
| Feedbackmap | `logs.txt`, eventueel `screenshot.png` |

**Toestanden van de dialoog**

| Van | Wat er gebeurt | Naar |
|---|---|---|
| dicht | "Send feedback" | verzamelen (niets in beeld) |
| verzamelen | rapport binnen, of mislukt | bewerken, met of zonder bijlagen |
| verzamelen | 1.500 ms voorbij | bewerken, met "Collecting logs…" |
| bewerken, verzamelen loopt nog | rapport binnen, of mislukt | bewerken, met of zonder bijlagen |
| bewerken | doorgaan met een fout en een rapport, alles lukt | klaar ("Almost done") |
| bewerken | opslaan mislukt | bewerken, met de foutmelding en "Continue on GitHub anyway" |
| bewerken | browser opent niet | bewerken, met de fout bovenaan de werkplek |
| bewerken | doorgaan in elk ander geval, het lukt | dicht, met een toast |
| elke | "Cancel", "Done", Esc, kruisje of klik ernaast | dicht; tekst weg |

**Levensloop van een rapport.** Gemaakt bij het openen; nul of meer keer opgeslagen; weg als er 5 nieuwere zijn, als er een nieuw
rapport komt terwijl dit ouder is dan 30 minuten, of bij een herstart van de server. Opslaan controleert de leeftijd niet.

## 10. Succescriteria

| ID | Criterium | Hoe gemeten | Stand op de peildatum |
|---|---|---|---|
| **SC-01** | Een fout melden levert `screenshot.png` en `logs.txt` in Downloads op | Smoketest van de verpakte app op Linux; tests van het pakket (opschonen, logs lezen en de routes) | Test aanwezig in de CI; voor deze specificatie niet gedraaid. De 7 tests van het pakket wel gedraaid op 25 december 2026: geslaagd |
| **SC-02** | De link opent het juiste formulier met tekst, titel en omgeving | `issue-url.test.ts` voor de link | De link is getoetst (niet opnieuw gedraaid). Dat GitHub de velden echt vult: **[NIET GEMETEN]** in een test |
| **SC-03** | In `logs.txt` staat geen sleutel, token, e-mailadres of naam van de thuismap | Test met voorbeelden | Gehaald voor de voorbeelden in de test. Niet gehaald voor een Windows-pad met dubbele backslashes, een token van de server zelf (`owt_…` of een UUID), een kort toegangstoken van een git-host en een kort geheim zonder kenmerk (BG-05; nagegaan op 25 december 2026) |
| **SC-04** | Een verzoek zonder host-token, ook met het client-token van de eigenaar, krijgt geen schermfoto of logs | Smoketest | Test aanwezig in de CI; niet opnieuw gedraaid |
| **SC-05** | De dialoog staat niet op de schermfoto | – | **[NIET GEMETEN]** (BG-06) |
| **SC-06** | Feedback werkt in de demo, zonder bestanden | Met de hand, 30 oktober 2026 (F§7) | Toen gehaald; de teksten zijn sindsdien veranderd |
| **SC-07** | Schermfoto, map aanwijzen en Downloads werken op macOS en Windows | – | **[NIET GEMETEN]** |
| **SC-08** | Een niet-technische gebruiker maakt een melding af, met slepen en al | – | Niet gemeten; geen gebruikerstest vastgelegd |

## 11. Randgevallen

| ID | Situatie | Wat er gebeurt |
|---|---|---|
| RG-01 | Verzamelen duurt langer dan 1,5 seconde | De dialoog opent met "Collecting logs…"; de bijlagen komen later. De schermfoto kan dan de dialoog tonen (afgeleid) |
| RG-02 | De gebruiker gaat door terwijl het verzamelen loopt | Alleen het formulier; geen bestanden, en de app zegt dat niet |
| RG-03 | De server herstartte, of er kwamen 5 nieuwere rapporten | Opslaan mislukt en de dialoog zegt "The files were not saved…". Opnieuw openen geeft een nieuw rapport |
| RG-04 | Het rapport is ouder dan 30 minuten, maar er kwam geen nieuw | Opslaan werkt gewoon |
| RG-05 | Twee meldingen in dezelfde seconde, of twee keer opslaan | De tweede map krijgt `-2` |
| RG-06 | De bestanden zijn opgeslagen maar de browser opent niet | De dialoog blijft. Een nieuwe poging slaat nog eens op, in een map met `-2` (afgeleid) |
| RG-07 | De map is niet aan te wijzen | Meestal gebeurt er niets zichtbaars en gaat de rest door. Geeft de desktop-app zelf een fout, dan zegt de dialoog dat er niets opgeslagen is, terwijl de bestanden er staan (afgeleid) |
| RG-08 | Schrijven mislukt halverwege | De map of `logs.txt` die er al was, blijft staan (afgeleid) |
| RG-09 | De tekst is langer dan 2.000 tekens | De rest valt weg in de link, zonder waarschuwing. De tekst staat nergens anders |
| RG-10 | Een lange tekst met veel accenten of witregels | De link wordt veel langer: 2.000 letters met een accent worden ruim 12.000 tekens. Wat GitHub dan doet, is **[NIET GEMETEN]** |
| RG-11 | De tekst begint met lege regels | De titel is de eerste regel met tekst |
| RG-12 | Een logbestand is leeg | De kop staat er, met `(leeg)` |
| RG-13 | Een logbestand is net geroteerd | Alleen het nieuwe, korte bestand gaat mee; het oude (`.1`) niet |
| RG-14 | De versies zijn nog niet bekend | De regels voor server en engine ontbreken; de versie van de app staat er altijd |
| RG-15 | Opslaan mislukt en de gebruiker kiest daarna "I have an idea" | De knop heet nog steeds "Continue on GitHub anyway", maar de foutmelding staat er niet meer (`code`) |
| RG-16 | De gebruiker sluit de dialoog terwijl het opslaan loopt | Dat gaat door: map en formulier openen alsnog (afgeleid) |
| RG-17 | Linux zonder ingestelde map voor downloads | De feedbackmap komt in de thuismap (opmerking in de smoketest) |
| RG-18 | Een verzoek zonder leesbare keuze over de schermfoto | De schermfoto wordt opgeslagen; alleen een uitdrukkelijk "nee" laat hem weg. De app stuurt de keuze altijd mee |
| RG-19 | Een build met een key per project (`BONZAIWORK_KEY_MODE=workspace`) | Die variabele heeft `KEY` in de naam, dus haar waarde geldt als geheim: elk woord "workspace" in de logs wordt `[redacted]`. De logs zijn dan slechter leesbaar; er lekt niets (nagegaan op 25 december 2026) |
| RG-20 | De server mag alleen lezen | Verzamelen en opslaan werken gewoon, ook het schrijven in Downloads: de routes van feedback kijken daar niet naar (afgeleid; reden niet vastgelegd) |
| RG-21 | De feedbackmap is weg als de gebruiker "Open folder" kiest | De bestandsbeheerder opent Downloads zelf (afgeleid) |
| RG-22 | Op Windows geeft het openen van de browser een fout | De desktop-app probeert een tweede manier, maar meldt toch een fout. Het formulier kan dus open zijn terwijl de app zegt van niet (afgeleid) |
| RG-23 | De gebruiker sluit de dialoog tijdens het doorgaan en opent hem meteen opnieuw | De eerste melding kan de nieuwe dialoog op "Almost done" zetten of sluiten (afgeleid) |
| RG-24 | De browser hangt en opent nooit | Na 4 seconden zegt de app toch dat het formulier open is ("Almost done" of de toast). Dezelfde link opnieuw openen terwijl de eerste poging nog hangt (hoogstens 2 minuten), opent niets en telt ook als gelukt (afgeleid) |
| RG-25 | De gebruiker verwijderde eerder een link in een project | "Link removed" staat met "Undo" op de plek van de foutmelding, en komt daardoor als `failure: Link removed` in de recente fouten, al ging er niets mis (`code`) |

## 12. Bekende grenzen

| ID | Grens | Gevolg | Stand |
|---|---|---|---|
| **BG-01** | Een GitHub-account en toegang tot de repository zijn nodig; de app controleert dat niet | Wie dat niet heeft, loopt vast in de browser. Bij een fout zegt de app vooraf niets over een account; alleen bij een idee | Voorwaarde van B2 |
| **BG-02** | De gebruiker sleept de bestanden zelf, en de app weet niet of het issue verstuurd is | Meldingen kunnen zonder bestanden aankomen of blijven liggen | Gevolg van B2 |
| **BG-03** | De repository is openbaar, terwijl het besluit van een privé-repository uitgaat | Wat de gebruiker sleept, kan iedereen lezen. De app zegt dat niet | **[OPEN]** (OV-01) |
| **BG-04** | De schermfoto wordt niet opgeschoond, en de miniatuur is klein en toont niet altijd het hele beeld | Een open sessie, een projectnaam of een klantgegeven kan meegaan zonder dat de gebruiker het ziet | Beslist (F§5); de grootte van de miniatuur is niet besproken |
| **BG-05** | Het opschonen is een vangrail. Het mist onder meer: een Windows-pad met dubbele backslashes (zoals in de serverlog), `password=` met een korte waarde, een los token met punten waarvan elk deel korter is dan 40 tekens, de tokens van de server zelf (`owt_…` en de UUID's van het host-token en het vaste client-token, elk 36 tekens, dus onder de grens van 40; in de desktop-app staan ze niet in een omgevingsvariabele), korte toegangstokens van git-hosts zoals `glpat-…`, een lange reeks waarin een `/` staat en geen stuk 40 tekens haalt, het tweede woord van een gebruikersnaam met een spatie, IP-adressen, computernamen, project- en bestandsnamen | Zulke gegevens kunnen in `logs.txt` staan, terwijl de dialoog zegt dat sleutels, wachtwoorden en e-mailadressen weg zijn. De serverlog van upstream verbergt zelf al velden met een naam als `token` of `password`; dat is een eerste laag. Ze haalt ook de waarden van haar host-token en haar vaste client-token uit haar regels, maar niet die van tokens die ze zelf uitgaf (`owt_…`, zoals dat van de eigenaar) | Nagegaan op 25 december 2026; voor Windows **[OPEN]** (OV-02) |
| **BG-06** | Er is geen garantie dat de dialoog, het sluitende menu of het sluitende opdrachtenpalet niet op de schermfoto staat. Bij een tweede keer openen staat de dialoog intern nog op "bewerken" of "klaar" tot het verzamelen begint | De dialoog kan kort opflitsen, of op de foto staan (afgeleid) | Niet nagegaan (OV-07) |
| **BG-07** | Wie snel doorgaat, stuurt een fout zonder bestanden | De app zegt dat niet | Niet besproken in de bronnen |
| **BG-08** | Na mislukt opslaan is er geen knop om het opnieuw te proberen | De gebruiker moet sluiten en opnieuw typen | Niet besproken in de bronnen |
| **BG-09** | Een fout bij het openen van de browser staat bovenaan de werkplek, dus achter de gedimde achtergrond van de dialoog | De gebruiker kan hem missen (afgeleid) | Botst met "een fout staat op haar plek" (OV-08) |
| **BG-10** | De eigen logs van de engine en geroteerde logs gaan niet mee | Een fout in de engine is soms niet te vinden | Niet besproken in de bronnen |
| **BG-11** | De keuze tussen fout en idee werkt niet met pijltjestoetsen | Anders dan een schermlezer bij een keuzegroep aankondigt; Tab werkt wel | Alleen in de code gezien |
| **BG-12** | De app ruimt feedbackmappen nooit op | Mappen blijven in Downloads tot de gebruiker ze weggooit | Niet besproken in de bronnen |
| **BG-13** | In de recente fouten staat de zin die de gebruiker zag, niet de technische oorzaak | De oorzaak moet uit de logs komen | Alleen in de code gezien |
| **BG-14** | Fouten die een formulier of dialoog zelf toont, laadfouten van een pagina, de foutmelding van een mislukt antwoord van de AI in een sessie en een mislukte stap van een hulpmiddel staan niet in de recente fouten | `logs.txt` mist soms juist de fout waar de gebruiker over schrijft | Wijkt af van `fouten-op-hun-plek` (K15); alleen in de code gezien |

## 13. Waar de bronnen elkaar tegenspreken, en wat deze specificatie aanhoudt

| # | Wat de bronnen zeggen | Deze specificatie houdt aan |
|---|---|---|
| K1 | `feedback.md` §3: een knop onderaan de zijbalk | Het item staat in het gebruikersmenu onderaan de zijbalk, zoals `zijbalk-voor-jou` later besloot, en in het palet (FR-001, FR-002) |
| K2 | `feedback.md` §3 en de schermafbeeldingen: Nederlandse teksten, zoals "Verder op GitHub" | De app is Engels ([`app-in-het-engels`](../../kennisbank/knowledge/besluiten/functies/app-in-het-engels.md)). De formulieren en de vaste koppen in de logs bleven Nederlands (OV-03) |
| K3 | `feedback.md` §4: de notities gaan mee bij het opslaan | Ze gaan mee bij het verzamelen, zodat ze opgeschoond en getoond worden (FR-019). `frontend-contract.md` heeft het goed |
| K4 | `feedback.md` §1 en §3: de map opent vanzelf | De map wordt aangewezen in Downloads, niet geopend; "Open folder" doet hetzelfde (FR-032) |
| K5 | `feedback.md` §5: `logs.txt` bevat het omgevingsblok | Het bevat een systeemregel en de versie van de app met het scherm, niet de versies van server en engine (FR-019) |
| K6 | `feedback.md` §1: ook in de link staat geen sleutel, token, e-mailadres of thuispad | De link wordt niet opgeschoond. Wat de gebruiker typt, gaat letterlijk mee (FR-026) |
| K7 | `feedback.md` §4: bij 401 of 403 opent GitHub zonder bestanden | Dat gebeurt bij elke fout bij het verzamelen (FR-043). De app behandelt 403, 404 en 405 apart; 401, dat de server geeft bij een onjuist host-token, loopt via de algemene opvang. De gebruiker ziet geen verschil |
| K8 | `architectuur/feedback.md`: de knop slaat schermfoto en logs op en opent daarna het formulier | Opslaan gebeurt alleen bij een fout met een rapport, en pas na "Continue on GitHub" (FR-027) |
| K9 | B1: issues komen in deze repository, "die privé wordt" | `AGENTS.md` noemt de repository openbaar. Deze specificatie gaat uit van openbaar (BG-03, OV-01) |
| K10 | `feedback.md` §6: geen schakelaar, want `AGENTS.md` zegt "never flag additive UI" | Er is geen schakelaar. Die regel staat niet meer in `AGENTS.md`; nu hoort zichtbaar nieuw gedrag er wel achter (OV-06) |
| K11 | `feedback.md` §7: 6 tests, en de schermfoto in de desktop-app is niet getest | Het zijn er 7, en de smoketest toetst de schermfoto nu op Linux |
| K12 | `feedback.md` §8, B2: "Vervallen: redirect-variant" als antwoord op waar de relay draait | De relay vervalt, niet de redirect. Zo staat het ook in `feedback-redirect` |
| K13 | De dialoog zegt "We remove keys, passwords and email addresses." | Dat klopt voor de patronen van FR-024, niet voor elk wachtwoord (BG-05) |
| K14 | `architectuur/server-hooks.md`: op een server die alleen mag lezen, geven routes die iets veranderen een weigering | De routes van feedback toetsen dat niet (RG-20) |
| K15 | `fouten-op-hun-plek`: elke foutmelding komt in het logboek van recente fouten, ook een fout in een kaart | Alleen de fouten uit FR-047. Formulieren, dialogen, laadfouten, een mislukt antwoord van de AI en een mislukte stap van een hulpmiddel schrijven er niet in (BG-14) |

## 14. Open vragen

- **OV-01** **[OPEN]** Mogen schermfoto's en logs van gebruikers in een openbare repository komen? B1 ging uit van een
  privé-repository. `feedback.md` §9 zegt dat een fork van een openbare repository niet privé te zetten is zonder hem los te
  koppelen of een nieuwe repository te maken. Zolang dit openstaat: moet de dialoog zeggen dat iedereen het issue kan lezen?
- **OV-02** **[OPEN]** Moet het opschonen dubbele backslashes aankunnen? De serverlog bestaat uit JSON-regels, dus op Windows kan
  de gebruikersnaam in `logs.txt` komen.
- **OV-03** **[OPEN]** Blijven de vaste teksten in de logs, het omgevingsblok en de formulieren Nederlands, terwijl de app Engels is?
- **OV-04** **[OPEN]** Horen de feedbackmap, het omgevingsblok en de formulieren "BonzaiWork" of "Bonzai" te heten?
- **OV-05** Bestaat het label `feedback` in de repository? Zo niet, dan laat GitHub het weg (B4). Uit de code is dat niet te zien.
- **OV-06** **[OPEN]** Hoort feedback alsnog achter een schakelaar, nu de regel in `AGENTS.md` veranderd is? De functie is ouder dan
  die regel. Zie [releaseschakelaars](../releaseschakelaars/spec.md).
- **OV-07** Staat de dialoog, het menu of het palet ooit op de schermfoto, vooral bij een tweede keer openen (BG-06)? Dat is te meten in de
  verpakte app.
- **OV-08** **[OPEN]** Moet de fout bij het openen van de browser in de dialoog staan in plaats van erachter (BG-09)?
- **OV-09** **[OPEN]** Moet de app waarschuwen als een tekst boven 2.000 tekens wordt afgekapt (RG-09), of als een fout zonder bestanden
  weggaat omdat het verzamelen nog loopt (BG-07)?
- **OV-10** Vervangt de titel uit de link de vaste titel van het formulier (`[Fout]: `, `[Idee]: `)? Dat is de verwachting, maar niet
  gemeten. Zo ja, dan zie je de soort alleen aan de labels.

## Bijlage A. Herkomst: besluiten per eis

| Besluit | Id | Eisen |
|---|---|---|
| `feedback.md` §8: waar de issues komen | B1 | FR-038; K9, BG-03, OV-01 |
| [`functies/feedback-redirect`](../../kennisbank/knowledge/besluiten/functies/feedback-redirect.md) | feedback/B2 | D-3, FR-034, FR-035, FR-039, NFR-01, BG-01, BG-02; K12 |
| `feedback.md` §8: wie de soort kiest | B3 | FR-008 |
| `feedback.md` §8: labels | B4 | FR-037, OV-05 |
| `feedback.md` §8: naam en e-mail | B5 | FR-039 |
| `feedback.md` §4: via de server, met host-token | – | FR-015, FR-037, FR-038, NFR-02 |
| `feedback.md` §5: privacy en opschonen | – | FR-013, FR-017, FR-023, FR-024, FR-026, FR-035, NFR-03, BG-04 |
| `feedback.md` §9: risico's | – | FR-018, FR-035, BG-03, BG-04 |
| [`functies/fouten-op-hun-plek`](../../kennisbank/knowledge/besluiten/functies/fouten-op-hun-plek.md) | kennisbank/fouten-op-hun-plek | FR-031, FR-042, FR-047; K15, BG-09, BG-14 |
| [`functies/app-in-het-engels`](../../kennisbank/knowledge/besluiten/functies/app-in-het-engels.md) | V3-2 | FR-009, FR-011, FR-014; K2 |
| [`functies/zijbalk-voor-jou`](../../kennisbank/knowledge/besluiten/functies/zijbalk-voor-jou.md) | V2-3 | FR-001; K1 |
| Alleen de code | – | de overige eisen |

**Vervangen.** De relay is met B2 vervallen. Er zijn geen andere vervangen besluiten over dit onderwerp gevonden.
