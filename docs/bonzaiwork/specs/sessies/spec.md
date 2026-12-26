# Sessies: specificatie

Wat een sessie is, hoe de gebruiker er een begint, terugvindt, ordent en verwijdert, en hoe de app laat zien wat er met
een sessie aan de hand is. Hoe het gebouwd is, staat in [plan.md](plan.md).

| | |
|---|---|
| **Status** | Gebouwd, zonder eigen releaseschakelaar (V3-1). Zoeken in berichten werkt alleen in de demo. "Visibility" en "Share with team…" staan achter `bonzaiworkTeamKnowledge`, die standaard uit staat. Een sessie naar een ander project verplaatsen is besloten, maar niet gebouwd. Wanneer dit in `nightly` kwam, is uit de gelezen (ondiepe) geschiedenis niet op te maken. |
| **Peildatum** | 25 december 2026. De code is gelezen op commit `986ab2457`. |
| **Bronnen** | [`ui-v3.md`](../../ui-v3.md) (V3-1, V3-2, V3-5, V3-7, V3-9 en "Nog open na stap 5" en "stap 6"); [`ui-v2.md`](../../ui-v2.md) (V2-2 tot en met V2-6); [`ui-ux-overhaul.md`](../../ui-ux-overhaul.md) (B1); [`frontend-contract.md`](../../frontend-contract.md) §5.4; [`ontbrekende-server-routes.md`](../../ontbrekende-server-routes.md); [`architectuur/ui-app.md`](../../kennisbank/knowledge/architectuur/ui-app.md) (concept); [`begrippen/gesprek.md`](../../kennisbank/knowledge/begrippen/gesprek.md); [`release-notes.md`](../../release-notes.md) |
| **Besluiten** | in de kennisbank, zie bijlage A |
| **Grenst aan** | [chat](../chat/spec.md) (het sessiescherm: berichten, composer, wachtrij, kaarten, Undo), [app-shell](../app-shell/spec.md) (tabbladen, zijbalk, palet, sneltoetsen), [projecten](../projecten/spec.md) (projecten maken, archiveren, samenvatting), [modellen](../modellen/spec.md) (modelkeuze en effort), [voor-jou](../voor-jou/spec.md) (de startpagina en de aandachtslijst), [routines](../routines/spec.md) (sessies van runs), [opnames](../opnames/spec.md) (een sessie over een opname), [my-agent](../my-agent/spec.md) (de pagina My agent), [my-agent-opslag](../my-agent-opslag/spec.md) (vastleggen na stilte), [dromen](../dromen/spec.md) (de droomsessie in My agent), [teamkennis](../teamkennis/spec.md) (delen vanuit een sessie), [project-chat-root](../project-chat-root/spec.md) (een sessie die in de map van My agent draait), [releaseschakelaars](../releaseschakelaars/spec.md) (de vlaggen), [engine-en-toegang](../engine-en-toegang/spec.md) (de engine), [litellm-en-keys](../litellm-en-keys/spec.md) (de Bonzai Key), [frontend-contract-en-demo](../frontend-contract-en-demo/spec.md) (de demo) |
| **Beslist door** | de eigenaar van BonzaiWork |

## Hoe je dit leest

- Dit is een specificatie volgens spec-driven development. `spec.md` zegt wat het product doet en waarom, `plan.md` hoe
  het gebouwd is. Een volgende ronde begint hier: eerst de specificatie, dan het plan, dan de code.
- De specificatie beschrijft wat er nu is, niet wat er moet komen. Waar een document en de code verschillen, volgt ze de
  code en noemt ze het verschil in §13. Gedrag dat zwak of fout lijkt, staat er ook zoals het is, met een bekende grens
  (§12) of een open vraag (§14).
- Teksten van de app staan in het Engels tussen aanhalingstekens, zoals de app ze toont. `<naam>` is een ingevulde
  waarde.
- Nummers: `US` gebruikersverhaal, `FR` functionele eis, `NFR` niet-functionele eis, `SC` succescriterium, `RG`
  randgeval, `BG` bekende grens, `K` tegenspraak, `OV` open vraag.
- Tussen haakjes staat waar een eis vandaan komt: een besluit (`V3-7`, `V2-4`, `kennisbank/…`), een ontwerpregel uit
  `DESIGN.md` zoals de code die noemt (`P7`, `P11`, `C5`, `S6`), `contract` (`frontend-contract.md`), of `code` als
  alleen de code het zegt. `ui-ux-overhaul.md B1` is besluit B1 uit §14 van [`ui-ux-overhaul.md`](../../ui-ux-overhaul.md):
  de eigen kennismap van de gebruiker staat niet in de projectenlijst.
- "Afgeleid" betekent: de code laat het zien, maar geen test of document zegt het, en het is niet nagebootst. Voor deze
  specificatie is de app niet gestart en zijn er geen tests gedraaid.
- Merktekens in deze specificatie:
  - **[VLAG UIT]** gebouwd, achter een schakelaar die standaard uit staat;
  - **[DEMO]** werkt alleen in de demo;
  - **[OP SLOT]** zichtbaar, maar op slot;
  - **[VOORSTEL]** niet gebouwd;
  - **[OPEN]** de eigenaar moet nog beslissen;
  - **[NIET GEMETEN]** niet getest met het echte systeem.

## 1. In het kort

Een sessie is een gesprek met de AI, in één project. De gebruiker begint haar door iets te vragen: op de pagina "New
session", op Voor jou, op de pagina van een project, of door de vraag in het opdrachtenpalet te typen. De sessie ontstaat
met dat eerste bericht en opent meteen, met het bericht er al in. Een lege sessie zonder bericht bestaat dus gewoonlijk
niet. De engine geeft de sessie later zelf een naam; tot dan heet zij "New session".

De gebruiker vindt sessies terug op drie plekken: in de zijbalk (vastgemaakt en recent), op de pagina "Sessions" (de
nieuwste van alle projecten, per dag) en op de pagina van het project (alles van dat project, met groepen). Een teken zegt
of een sessie loopt, op de gebruiker wacht, klaar is of mislukt is.

Een sessie kan een andere naam krijgen, vastgemaakt, in een groep gezet, gearchiveerd en verwijderd worden. Archiveren is
terug te draaien, verwijderen niet. Vanaf een eerder bericht kan de gebruiker verdergaan in een kopie.

Een sessie is alleen voor de gebruiker zelf. De kop zegt "Only you". Titel en geschiedenis staan in de engine op de eigen
computer; groepen op de lokale server; vastmaken, archief en notities in de opslag van de app op dat ene apparaat.

## 2. Waarom

**Het probleem.** Een gebruiker heeft veel sessies, in meerdere projecten, en laat er een paar tegelijk
lopen. Hij moet er snel een kunnen beginnen, een oude terugvinden, en zien welke op hem wacht zonder ze te openen.

**De principes waar de rest uit volgt:**

1. **Elke sessie hoort bij een project.** Het project bepaalt de map, de context en de Bonzai Key; de AI werkt overal
   als dezelfde agent (V3-5). Er bestaan geen losse sessies (`contract`).
2. **Beginnen is vragen.** Er is geen stap "maak een sessie" vóór de vraag. De sessie opent met het bericht al in beeld,
   zodat een pagina nooit leeg opent (P11).
3. **Woorden raken niet kwijt.** Lukt het maken of versturen niet, dan staat de tekst weer in de composer en zegt de app
   waarom (`code`). Bijlagen horen daar niet bij (BG-20).
4. **Een sessie is privé.** Sessies staan op de computer van de gebruiker. Alleen een bewuste deelactie zet gekozen
   notities bij het team (V3-7).
5. **Een tabblad is geen archief.** Een tabblad sluiten doet niets met de sessie, archiveren sluit geen tabblad (V2-4).
6. **De app doet niet alsof.** Wat de engine of server niet kan, biedt de app niet aan, of zij zegt wat er ontbreekt.
   Daarom is er geen "Move to project": met een verplaatsing alleen in de app zou de AI in de oude map en met de oude
   key blijven werken (V3-9).
7. **Alleen eigen sessies.** BonzaiWork houdt een eigen geschiedenis bij, zodat het geen sessies uit een andere
   OpenCode-installatie toont of omzet (`kennisbank/eigen-v2-geschiedenis`).

**Waarom gegevens op vier plekken staan.** De engine kent titel, model en berichten. OpenWork heeft op de lokale server al
groepen. Voor vastmaken, archief en notities bestaat op de server geen route, dus bewaart de app ze op het apparaat
(`ontbrekende-server-routes.md`, `contract` §7.1).

**Waarom het woord "sessie".** De app zei eerst "chat", daarna "sessie" (V2-2), daarna "gesprek", en sinds de Engelse app
"session" (V3-2). Adressen en code zijn niet mee hernoemd.

## 3. Begrippen

| Begrip | In de app | In code en docs | Betekenis |
|---|---|---|---|
| Sessie | "session" | `Chat`, `chatId`, `chats.*`; engine `session`, id begint met `ses_`; kennisbank "gesprek" | Een gesprek met de AI in één project |
| Pagina New session | "New session" | adres `#/nieuw` of `#/nieuw/<projectId>` | Waar je een sessie begint zonder in een project te staan |
| Pagina Sessions | "Sessions", link "All" | adres `#/sessies` | De nieuwste sessies van alle projecten |
| Een sessie open | – | adres `#/p/<projectId>/c/<chatId>` | Het sessiescherm |
| Startproject | "Start in", projectpil | `startProject`, `bonzaiwork.lastProject` | Het project waarin een nieuwe sessie begint |
| Startmodel | – | `startModel` | Het model waarmee een nieuwe sessie begint |
| Vastgemaakt | "Pin", "Pinned" | `pinned`, `pinnedChatIds` | Bovenaan in de lijsten. In lopende tekst heet dat ook een speld, naar het pictogram op de rij |
| Groep | "Group" | `session-groups`, `groupId` | Indeling binnen één project; een sessie zit in hoogstens één groep |
| Gearchiveerd | "Archived" | `archived`, `archivedChatIds` | Uit de gewone lijsten, maar bewaard |
| Notitie | "A note for yourself" | `note`, `chatNotes` | Eigen tekst bij een sessie |
| Subtaak | "subtask" | `parentId`, subagent | Een sessie die de AI zelf begon vanuit een andere sessie |
| Kopie | "copy" | `fork` | Een nieuwe sessie met de geschiedenis tot aan een bericht |
| Klaar, nog niet bekeken | "Done" | `unread`, `ready` | Klaar geworden terwijl de sessie niet open was |
| Thuis | – | `opencode_v2_session_homes` | De map van het project waar de sessie bij hoort; staat los van de map waarin zij draait |

**Woorden met meer dan één betekenis.** "Done" is een teken in de zijbalk (klaar, niet bekeken) en in "Session info" het
woord voor een sessie die niets doet. "Gesprek" is in de kennisbank een sessie, maar in oudere documenten een opgenomen
overleg; dat heet hier een opname. "New session" is een knop, een pagina en de naam van een sessie zonder titel.

## 4. Doelen en wat er bewust niet is

**Doelen**

- **D-1** Vanaf elke pagina een sessie beginnen, met één vraag, in het juiste project.
- **D-2** Een mislukte start kost de gebruiker geen woorden.
- **D-3** In één oogopslag zien welke sessie wacht, loopt, klaar of mislukt is.
- **D-4** Een sessie terugvinden op dag, project, naam, groep of speld.
- **D-5** Opruimen zonder angst: archiveren kan terug, verwijderen vraagt het eerst.
- **D-6** Een sessie is en blijft van de gebruiker, en hoort altijd bij het project waarin zij begon.

**Bewust niet gebouwd**

- **Zichtbaarheid per sessie.** Het ontwerp had "Everyone in project". Een sessie is alleen voor de gebruiker; er komt geen
  instelling en geen route voor (V3-7).
- **Een sessie naar een ander project verplaatsen** **[VOORSTEL]**. Besloten in V3-9, maar er is geen opzet voor map en key.
  Tot die er is, biedt de app het nergens aan (de eigenaar, 18 december 2026). Zie OV-04.
- **Sessies van My agent in Recent en Sessions.** In dat project draaien ook de rondes en het dromen; de lijsten zouden vol
  automatische runs staan. Voorlopig besluit (`kennisbank/sessies-van-mijn-agent`). Zie OV-03.
- **Archiveren bij het sluiten van een tabblad.** Het zijn twee verschillende bedoelingen (V2-4).
- **Tabbladen, spelden en archief tussen apparaten.** Daar is een route per gebruiker voor nodig; er is geen
  nep-synchronisatie (V2-4, `ontbrekende-server-routes.md`).
- **Een keuze van agent.** Er is één agent in elke sessie (V3-5).
- **Een prullenbak.** Verwijderen is definitief; reden niet vastgelegd.
- **Een sessie met iemand delen via een link.** Dat hangt aan OpenWork Cloud (`contract`).

## 5. Wie ermee te maken heeft

| Rol | Wat die doet |
|---|---|
| Gebruiker | Begint, ordent, archiveert en verwijdert sessies; ziet als enige zijn sessies |
| De AI | Werkt binnen de sessie; kan zelf subtaken beginnen. Zij kan geen sessies ordenen of verwijderen via dit deel |
| De engine | Bewaart titel, model, berichten en ouder; geeft een sessie haar eerste naam; zegt wat er loopt |
| De server | Bepaalt bij welk project een sessie hoort, bewaakt de grens tussen projecten, bewaart groepen, meldt begin en einde van beurten aan andere onderdelen |
| De app | Toont de lijsten en de status; bewaart spelden, archief, notities en onthouden mislukkingen op het apparaat |
| Routines, My agent, opnames, Voor jou | Beginnen ook sessies, langs hetzelfde gegeven maar elk met een eigen aanleiding |
| Het team | Ziet geen sessies |

## 6. Gebruikersverhalen en acceptatiescenario's

### US-1 Een sessie beginnen met een vraag (P1)

Als gebruiker wil ik mijn vraag typen en meteen in de sessie staan.

**Waarom P1:** zonder dit is er geen product.

**Los te toetsen:** `first-message.test.ts` en `sessions-model.test.ts`; met de hand: in de app een vraag versturen op New
session, Voor jou, een project en in het palet.

1. **Gegeven** een project met een Bonzai Key en een model, **wanneer** de gebruiker op "New session" een vraag typt en
   verstuurt, **dan** maakt de app een sessie zonder naam in dat project, opent zij die en staat de vraag er al in.
2. **Gegeven** scenario 1, **wanneer** de gebruiker daarna geen ander project opent of kiest en "New session" opent zonder open project,
   **dan** staat dit project voorgekozen en is de composer leeg.
3. **Gegeven** een open project, **wanneer** de gebruiker op "New session" klikt of Cmd+N of Ctrl+N gebruikt, **dan** opent
   New session met dat project gekozen; er is nog geen sessie gemaakt.
4. **Gegeven** het palet met een tekst waar niets op past, **wanneer** de gebruiker met de pijl of een klik de regel
   "Start a session in `<project>`:" kiest, **dan** begint een sessie met die tekst. Alleen Enter, zonder te kiezen, begint
   niets.
5. **Gegeven** een project zonder Bonzai Key, **wanneer** de gebruiker New session opent, **dan** is de composer geblokkeerd
   met "This project has no Bonzai Key yet" en de link "Connect Bonzai Key" **[OP SLOT]**.
6. **Gegeven** geen enkel project, **wanneer** de gebruiker New session opent, **dan** staat er "No projects yet", "A session
   belongs to a project. Create a project first." en "New project".
7. **Gegeven** een adres met een project dat weg of gearchiveerd is, **wanneer** de pagina opent, **dan** staat er "That
   project no longer exists or is archived. You will start in `<naam>`." en is het vervangende project gekozen.

### US-2 Een mislukte start kost geen woorden (P1)

Als gebruiker wil ik mijn tekst terug als het beginnen niet lukt.

**Waarom P1:** een lange vraag kwijtraken is erger dan een foutmelding.

**Los te toetsen:** het maken: `first-message.test.ts`. Het versturen en "Resend" hebben geen test; met de hand: de server
stoppen tussen maken en versturen.

1. **Gegeven** een getypte vraag, **wanneer** het maken van de sessie mislukt, **dan** meldt de app "The session could not be
   started. `<reden>`", blijft de tekst in de composer staan en opent er niets.
2. **Gegeven** een gemaakte sessie, **wanneer** het versturen van het eerste bericht mislukt, **dan** verdwijnt het bericht uit
   de sessie, staat de tekst zonder bijlagen in haar composer en meldt de app "Your message was not sent. `<reden>`" met
   "Resend".
3. **Gegeven** scenario 2, **wanneer** de gebruiker "Resend" kiest en het lukt, **dan** gaat hetzelfde bericht weg, met dezelfde
   bijlagen, en is de composer weer leeg. Is de melding verdwenen, dan zijn de bijlagen dat ook (BG-20).
4. **Gegeven** scenario 2, **wanneer** de gebruiker niets doet, **dan** blijft de sessie zonder berichten in de lijst staan.
5. **Gegeven** een server of engine die nog start, **wanneer** de app een sessie wil maken, **dan** wacht zij tot de
   engine draait en probeert zij het opnieuw. Draait hij na 2 minuten niet, dan meldt zij een fout.

### US-3 De sessies van een project terugvinden (P1)

Als gebruiker wil ik in een project mijn eerdere sessies zien en er een openen.

**Waarom P1:** het project is de plek waar alle sessies horen te staan, ook oude.

**Los te toetsen:** met de hand op de projectpagina, tabblad Sessions; de lijst heeft geen eigen test.

1. **Gegeven** een project met vastgemaakte, gewone en gearchiveerde sessies, **wanneer** de gebruiker het opent, **dan** staan de
   vastgemaakte bovenaan, daarna de rest, elk nieuwste eerst, en onderaan "Archived (`<N>`)" ingeklapt.
2. **Gegeven** meer sessies dan één pagina, **wanneer** de gebruiker "Load more" kiest, **dan** komen de volgende erbij.
3. **Gegeven** groepen met sessies, **wanneer** de gebruiker een groep kiest, **dan** ziet hij alleen die sessies, en die keuze staat
   er na een herstart nog.
4. **Gegeven** 9 of meer sessies, **wanneer** de gebruiker in "Search sessions" typt, **dan** blijven de geladen sessies over waarvan
   de naam die tekst bevat, ook gearchiveerde en ongeacht de groep. Voor die 9 tellen gearchiveerde sessies mee en subtaken niet.
5. **Gegeven** een sessie met subtaken, **wanneer** de lijst haar toont, **dan** staat er "1 subtask" of "`<N>` subtasks" bij en
   staan de subtaken niet los in de lijst.
6. **Gegeven** een lijst die niet laadt, **wanneer** de pagina opent, **dan** staat er "Could not load sessions." met "Retry".
7. **Gegeven** een project zonder sessies, **wanneer** de pagina opent, **dan** staat er "No sessions yet. Ask your first question
   above."

### US-4 Alle sessies over projecten heen (P2)

Als gebruiker wil ik een sessie van gisteren vinden zonder te weten in welk project zij zat.

**Waarom P2:** het project zelf en de zijbalk dekken het meeste; dit helpt als je het project niet meer weet.

**Los te toetsen:** `sessions-model.test.ts`, `queries.test.ts`; met de hand `#/sessies`.

1. **Gegeven** sessies in meerdere projecten, **wanneer** de gebruiker Sessions opent, **dan** staan zij onder "Today", "Yesterday",
   "This week" en "Earlier", nieuwste eerst, met project, tijd en status.
2. **Gegeven** een zoektekst van twee woorden, **wanneer** de gebruiker die typt, **dan** blijven sessies over waarin elk woord
   voorkomt in de naam of de projectnaam; hoofdletters en accenten maken niet uit.
3. **Gegeven** gearchiveerde sessies, **wanneer** de gebruiker "Show archived" aanzet, **dan** staan zij ertussen, gemerkt met
   "Archived", en zijn zij ook te vinden.
4. **Gegeven** één project dat niet laadt, **wanneer** de pagina opent, **dan** staat de rest er, met "The sessions from 1 project
   could not be loaded." en "Retry".
5. **Gegeven** alle projecten mislukt, **wanneer** de pagina opent, **dan** staat er "Could not load sessions", "Check that Bonzai is
   connected and try again." en "Retry".
6. **Gegeven** een project met meer dan de geladen sessies, **wanneer** de app dat weet, **dan** staat onderaan "Here are the newest
   sessions from each project. Find older sessions in the project itself." Wanneer de app dat niet weet: BG-01.
7. **Gegeven** een sessie in My agent, **wanneer** de gebruiker Sessions opent, **dan** staat zij er niet.
8. **Gegeven** geen treffer, **wanneer** de gebruiker zoekt, **dan** staat er `No session found for "<zoektekst>"` en "Try another word,
   or search archived sessions too."

### US-5 Zien wat er met een sessie aan de hand is (P1)

Als gebruiker wil ik zien welke sessie op mij wacht, zonder ze te openen.

**Waarom P1:** een sessie die op toestemming wacht, staat anders stil zonder dat iemand het weet.

**Los te toetsen:** `engine.test.ts` (events naar status); met de hand: een sessie laten lopen en een andere openen.

1. **Gegeven** een lopende sessie, **wanneer** de AI toestemming of een antwoord nodig heeft, **dan** wordt het teken "Waiting for
   you" en komt de sessie bovenaan in "Recent sessions": meteen als zij open is, anders bij de eerstvolgende verversing (FR-146).
2. **Gegeven** een lopende sessie die niet open is, terwijl de zijbalk zichtbaar is, **wanneer** zij klaar is, **dan** krijgt zij bij de
   eerstvolgende verversing (FR-146) in de zijbalk en in haar tabblad "Done", tot de gebruiker haar opent.
3. **Gegeven** een lopende sessie, **wanneer** de beurt mislukt, **dan** staat er "Failed", ook na een herstart van de app (behalve BG-18).
4. **Gegeven** een mislukte sessie, **wanneer** de gebruiker een nieuw bericht stuurt, **dan** verdwijnt "Failed" en staat er "Running".
5. **Gegeven** een lopende sessie, **wanneer** de gebruiker haar stopt, **dan** is zij niet mislukt.
6. **Gegeven** een sessie die de app sinds haar start zag lopen, en een beurt die mislukte terwijl de app de events miste, **wanneer** de app ziet dat de sessie niet meer loopt, **dan**
   leest zij de berichten één keer en onthoudt zij de fout.
7. **Gegeven** teamkennis aan en een open deelkaart in een rustige sessie, **wanneer** de zijbalk haar toont, **dan** staat er "Waiting
   for you" **[VLAG UIT]** (`bonzaiworkTeamKnowledge`).

### US-6 Een sessie ordenen (P2)

Als gebruiker wil ik een sessie een naam geven, vastmaken, in een groep zetten of opbergen.

**Waarom P2:** nodig zodra er tientallen sessies zijn, niet bij de eerste.

**Los te toetsen:** met de hand, in de rij van het project en in de kop; het menu heeft geen eigen test.

1. **Gegeven** een open sessie, **wanneer** de gebruiker op de titel klikt, een naam typt en Enter geeft, **dan** heet de sessie, haar
   tabblad en haar rij zo, met de melding "Name changed".
2. **Gegeven** het naamveld in de kop, **wanneer** de gebruiker Escape geeft of het veld leeg laat, **dan** verandert er niets.
3. **Gegeven** een sessie, **wanneer** de gebruiker "Pin" kiest, **dan** staat zij onder "Pinned" in de zijbalk en bovenaan in het
   project, zonder melding.
4. **Gegeven** een sessie, **wanneer** de gebruiker "Move to group", "New group" kiest en een naam geeft, **dan** ontstaat de groep en
   zit de sessie erin.
5. **Gegeven** een groep, **wanneer** de gebruiker haar verwijdert en bevestigt, **dan** blijven de sessies bestaan, zonder groep, en
   springt het filter naar "All".
6. **Gegeven** een sessie, **wanneer** de gebruiker "Archive" kiest, **dan** verdwijnt zij uit de gewone lijsten, blijft haar tabblad
   open en meldt de app "Session archived" met "Undo".
7. **Gegeven** een open gearchiveerde sessie, **wanneer** de gebruiker in de kop "Unarchive" kiest, **dan** staat zij weer in de
   lijsten en meldt de app "Session unarchived".
8. **Gegeven** een fout bij vastmaken, archiveren of groeperen vanuit het menu, **wanneer** de app die meldt, **dan** blijft het beeld
   zoals de gebruiker het wilde, tot de app de lijst van dat project opnieuw leest (FR-083, BG-09).

### US-7 Een sessie verwijderen (P2)

Als gebruiker wil ik een sessie echt weg kunnen doen.

**Waarom P2:** archiveren dekt het gewone opruimen; verwijderen is voor wat er niet hoort te staan.

**Los te toetsen:** `session-cache.test.ts`, `tab-sync.test.tsx`; met de hand een open sessie verwijderen.

1. **Gegeven** een sessie, **wanneer** de gebruiker "Delete" kiest, **dan** vraagt de app "Delete session?" met "This session and all
   messages will be deleted permanently. Files in the project folder remain."
2. **Gegeven** die vraag, **wanneer** hij "Delete session" kiest, **dan** verdwijnt de sessie meteen uit alle lijsten, sluit haar tabblad
   en meldt de app "Session deleted".
3. **Gegeven** een open sessie, **wanneer** zij verwijderd is, **dan** opent het tabblad rechts ernaast, anders het linker, anders het
   project; "terug" brengt de gebruiker niet naar de verwijderde sessie.
4. **Gegeven** een fout bij het verwijderen, **wanneer** de engine weigert, **dan** blijft de sessie staan, blijft het venster open en
   meldt de app de fout.

### US-8 Een oude of verdwenen sessie openen (P2)

Als gebruiker wil ik via een tabblad of link een oude sessie openen, en weten wat er is als dat niet kan.

**Waarom P2:** het gebeurt niet dagelijks, maar een leeg scherm zou op gegevensverlies lijken.

**Los te toetsen:** met de hand: een sessie voorbij de eerste pagina openen; een verwijderde sessie openen.

1. **Gegeven** een sessie die niet op de eerste pagina staat, **wanneer** de gebruiker haar opent, **dan** bladert de app hoogstens 20
   pagina's verder, met een skelet in beeld, en toont haar daarna.
2. **Gegeven** een sessie die niet te vinden is, **wanneer** de app klaar is met zoeken, **dan** staat er "This session no longer
   exists", "It may have been deleted or moved to another project.", met "Go to project" en, als er een tabblad is, "Close tab".
3. **Gegeven** een server die niet antwoordt, **wanneer** de gebruiker een sessie opent, **dan** staat er "Could not load this project's
   sessions", "Check your connection and try again." en "Retry", en niet dat de sessie weg is.

### US-9 Details en een notitie (P3)

Als gebruiker wil ik zien waar een sessie vandaan komt en er iets bij schrijven.

**Waarom P3:** handig, niet nodig voor het werk zelf.

**Los te toetsen:** met de hand via "Session info" in het menu van de kop.

1. **Gegeven** een open sessie, **wanneer** de gebruiker "Session info" kiest, **dan** ziet hij status, model, begin, laatste wijziging,
   tokens, groep en notitie.
2. **Gegeven** het notitieveld, **wanneer** de gebruiker iets typt en het veld verlaat, **dan** is de notitie bewaard en meldt de app
   "Note saved". Een leeg veld wist de notitie.
3. **Gegeven** een sessie uit een routine, **wanneer** het venster opent, **dan** staan de routine, haar schema en "Pause" erin.
4. **Gegeven** een subtaak, **wanneer** het venster opent, **dan** staat onder "Part of" een link naar de ouder en is er geen groep.

### US-10 Verder in een kopie (P3)

Als gebruiker wil ik vanaf een eerdere vraag een andere kant op, zonder de sessie te verliezen.

**Waarom P3:** een extra voor wie wil vergelijken.

**Los te toetsen:** met de hand bij een vraag in een sessie; aan de serverkant `opencode-v2-session-placement.test.ts`.

1. **Gegeven** een vraag in een sessie, **wanneer** de gebruiker "Continue from here in a copy" kiest, **dan** opent een nieuwe sessie met
   alles vóór die vraag, staat de tekst van de vraag klaar in de composer en meldt de app "Copy made". Het origineel verandert niet.
2. **Gegeven** een vraag, **wanneer** de gebruiker "Try another model" kiest, **dan** gaat dezelfde tekst in een kopie meteen weg met het
   gekozen model en meldt de app "Started again in a copy".
3. **Gegeven** scenario 2, **wanneer** het versturen in de kopie mislukt, **dan** meldt de app de fout, opent de kopie niet en blijft zij
   wel in de lijst staan.

### US-11 Een sessie is alleen van mij (P1)

Als gebruiker wil ik weten dat niemand meeleest, en dat een sessie bij haar eigen project blijft.

**Waarom P1:** wie dat niet zeker weet, vraagt minder, en een sessie met de key of bestanden van een ander project is een lek.

**Los te toetsen:** `opencode-v2-session-placement.test.ts`, `opencode-v2-session-list.test.ts`; met de hand: de kop van een sessie.

1. **Gegeven** een open sessie, **wanneer** de gebruiker naar de kop kijkt, **dan** staat daar een slot met "Only you" en de hint "Only
   you can see this session". Het is geen knop.
2. **Gegeven** teamkennis uit, **wanneer** de gebruiker het menu opent, **dan** is er geen "Visibility", en wordt `/share` als eerste
   bericht geweigerd zonder dat er een sessie ontstaat.
3. **Gegeven** teamkennis aan, **wanneer** de gebruiker "Visibility" opent, **dan** staat "Only you" aangevinkt en is "Share with team…" de
   enige andere keuze **[VLAG UIT]** (`bonzaiworkTeamKnowledge`).
4. **Gegeven** een sessie van project A, **wanneer** een verzoek haar via project B opvraagt, **dan** antwoordt de server dat zij niet
   bestaat.
5. **Gegeven** een andere OpenCode-installatie op dezelfde computer, **wanneer** de gebruiker BonzaiWork opent, **dan** staan die
   sessies er niet in en zijn zij niet omgezet.

### US-12 Sessies die niet door een vraag in een project begonnen (P3)

Als gebruiker wil ik sessies van My agent, een routine, een opname of een taak ook kunnen openen en herkennen.

**Waarom P3:** elk van die onderdelen heeft een eigen ingang; hier gaat het om dezelfde behandeling.

**Los te toetsen:** met de hand vanaf My agent, een routine, een opname en een taak op Voor jou.

1. **Gegeven** sessies in My agent, **wanneer** de gebruiker de pagina My agent opent, **dan** staan de vijf nieuwste daar, en niet in
   "Recent sessions".
2. **Gegeven** een sessie die de laatste run van een routine is, **wanneer** de projectlijst haar toont, **dan** staat er het teken
   "Started by a routine".
3. **Gegeven** een opname met verslag, **wanneer** de gebruiker er een sessie over begint, **dan** gaat het verslag als bijlage mee en
   heet de sessie "Meeting: `<titel>`".
4. **Gegeven** een taak op Voor jou in een project zonder key of model, **wanneer** de gebruiker haar start, **dan** ontstaat er geen
   sessie en staat er "This project has no Bonzai Key or model yet; connect one to start."

## 7. Functionele eisen

### A. Beginnen

- **FR-001** Een sessie hoort bij precies één project; er is geen manier om er een zonder project te beginnen (`contract`, V3-5).
- **FR-002** Een sessie ontstaat pas als de gebruiker het eerste bericht verstuurt; de knop "New session" opent alleen de pagina (`code`).
- **FR-003** De app maakt de sessie met het gekozen model en de gekozen effort, zonder naam; de engine geeft later een naam (`code`).
- **FR-004** Direct na het maken opent de app de sessie met het bericht al in beeld; zij wacht niet tot het bericht aangekomen is
  (P11: een pagina opent nooit leeg).
- **FR-005** De app onthoudt op dit apparaat het laatst gebruikte project. Dat is elk project waarvan een pagina of sessie geopend wordt (ook New session met dat
  project in het adres, dus ook een snelkeuze), een net gemaakt project, en het project van een geslaagde start (`code`).
- **FR-006** Na een geslaagde start is het concept van de composer waar de vraag stond gewist, vóór de nieuwe pagina opent, zodat de vraag bij
  terugkeren niet nog een keer klaarstaat (`code`).
- **FR-007** Mislukt het maken, dan meldt de app "The session could not be started. `<reden>`", houdt zij de tekst en opent zij niets (`code`).
- **FR-008** Mislukt het versturen van het eerste bericht, dan gaat het bericht uit de sessie, staat de tekst in de composer van de nieuwe
  sessie en meldt de app "Your message was not sent. `<reden>`" met "Resend". Bijlagen komen niet terug in de composer; die gaan alleen met "Resend" mee
  (`code`; zie BG-20).
- **FR-009** "Resend" stuurt dezelfde tekst, bijlagen, het commando en de skills opnieuw; lukt dat, dan gaat de tekst weer uit de composer (`code`).
- **FR-010** Met teamkennis uit weigert de app `/share` en `/delen` als eerste bericht en maakt zij geen sessie (`code`; anders staat er een
  lege sessie).
- **FR-011** Zonder Bonzai Key is de composer geblokkeerd **[OP SLOT]**: "This project has no Bonzai Key yet", of bij één key per gebruiker "No
  Bonzai Key is connected yet", met "Connect Bonzai Key". Bij een key per gebruiker gaat die link naar de algemene instellingen, anders naar die
  van het project (C5: op slot is geen fout; `code`).
- **FR-012** Een sessie die op New session, Voor jou of de projectpagina begint, krijgt de agent van BonzaiWork als de engine die kent, anders de
  standaard van de engine. De andere startplekken geven geen agent mee en krijgen de standaard van de engine. Elk later bericht vanaf het sessiescherm gaat wel met
  de agent van BonzaiWork, als de engine die kent, ook als de sessie zonder begon (`code`; reden van het verschil niet vastgelegd).
- **FR-013** Antwoordt de server dat de engine nog start, dan wacht de app tot hij draait en probeert zij het opnieuw, hoogstens twee keer. Het wachten
  stopt met een fout na 120 seconden, of na 20 seconden als de engine zelf een fout meldt; daarna mislukt elk verzoek dat op de engine wacht direct, tot de
  gebruiker het opnieuw laat proberen (`code`).
- **FR-014** Een sessie begint op deze plekken: New session, Voor jou, de projectpagina, het palet, een taak of opruiming op Voor jou, een
  opname, een vaste opdracht van My agent of teamkennis, een kopie en een routine (`code`). Een vaste opdracht is een tekst die de app zelf schrijft en die met een knop
  weggaat. Daar hoort ook "Ask your agent" bij een gedeelde taak bij, op de rij van de taak en in het deelvenster **[VLAG UIT]** (`bonzaiworkTeamKnowledge`).
- **FR-015** Een sessie uit een taak op Voor jou krijgt de naam die de server meegeeft. Een sessie over een opname heet "Meeting: `<titel>`", of
  alleen de titel als die al met "meeting", "recording" of "opname" begint, en neemt het verslag als bijlage mee (`code`).
- **FR-016** Een vaste opdracht van My agent of teamkennis opent eerst de sessie en verstuurt daarna. Mislukt dat versturen, dan is er geen "Resend" en komt de
  tekst niet in de composer. Bij "Ask your agent" is er dan ook geen melding. Zonder startmodel gebeurt er niets (`code`, afgeleid; zie BG-14).

### B. Het startproject en de pagina New session

- **FR-020** Het startproject is, in deze volgorde: het project in het adres, het laatst gebruikte, het eerste vastgemaakte, het eerste in de lijst.
  Dit geldt op New session, op Voor jou en in het palet (`code`: overal dezelfde regel).
- **FR-021** De lijst om uit te kiezen bevat geen gearchiveerde projecten en niet My agent. Vastgemaakte projecten staan eerst, op naam; daarna de
  rest op laatste activiteit (`ui-ux-overhaul.md B1`).
- **FR-022** "New session" geeft het open project mee; de knop op de pagina Sessions geeft geen project mee (`code`).
- **FR-023** De composer op New session hoort bij het gekozen project: "What would you like to work on in `<naam>`?", met het concept, de bestanden
  en het startmodel van dat project (`code`).
- **FR-024** De projectpil opent het menu "Choose a project" met per project een status, zonder zoekveld; de pil heet voor schermlezers "Project:
  `<naam>`. Choose another project" (`code`).
- **FR-025** Bij twee of meer projecten staan onder "Start in" hoogstens 6 snelkeuzes. Een keuze vervangt het adres en zet de cursor in de composer
  (`code`).
- **FR-026** Een snelkeuze zonder key toont een slot met "No Bonzai Key" en de uitleg "No Bonzai Key connected. Connect one in Settings › Access." **[OP SLOT]**
  (`code`).
- **FR-027** Bestaat het project in het adres niet of is het gearchiveerd, dan zegt de pagina "That project no longer exists or is archived. You will
  start in `<naam>`.", pas als de projecten geladen zijn (`code`).
- **FR-028** Zonder projecten staat er "No projects yet" met "New project"; die knop is uit als de server alleen lezen toestaat **[OP SLOT]** (`code`).
- **FR-029** Onder "Recent sessions" staan hoogstens 5 niet-gearchiveerde sessies met een link naar alle sessies. Elke regel toont het statusteken en de naam, en
  vanaf 640 px breed ook het project, de tijd (vandaag de kloktijd, daarna zoals in FR-054) en het statuswoord; een rustige sessie heeft geen woord, en "Done" komt
  hier niet voor. De hele regel opent de sessie. Leeg: "No sessions yet. Your first
  question above starts one." Mislukt: "Could not load sessions". Deels: "Not all sessions loaded", met een link naar Sessions (`code`).
- **FR-030** Op Voor jou staat dezelfde composer met "What would you like to work on?" en een projectpil met zoekveld ("Search for a project", "No
  project with this name"). De keuze geldt zolang de pagina open is (`code`).
- **FR-031** Op de projectpagina staat de composer bovenaan, op een klein scherm onderaan. Hij krijgt bij aankomst de cursor, behalve op een klein scherm, bij
  aanraakbediening, of als er iets van dit project in de aandachtslijst staat: een beslissing, maar ook een mislukte sessie of routine (`code`; P7: een beslissing gaat voor).
- **FR-032** Staat in het laatste antwoord van de nieuwste sessie van het project een vraag, dan staat onder de composer "Continue with: `<vraag>`" als link naar die sessie.
  Subtaken en gearchiveerde sessies tellen niet mee. De vraag is de laatste zin van dat antwoord die op "?" eindigt, ook als het antwoord daarna doorgaat. Telt die zin meer
  dan 120 tekens, dan is er geen link. De link ontbreekt ook als het project geen bruikbare Bonzai Key heeft, en als teamkennis uit staat en het laatste bericht van de
  gebruiker met `/share` of `/delen` begint. De link opent de bestaande sessie (`code`).
- **FR-033** De keuze van een ander model voor een nieuwe sessie geldt voor het project waarin zij gemaakt is, en wordt niet bewaard (`code`).

### C. De lijst van een project

- **FR-040** De lijst toont eerst de vastgemaakte sessies en dan de rest, elk op laatste wijziging, nieuwste eerst (`code`).
- **FR-041** De app laadt 60 sessies per keer, subtaken meegeteld; "Load more" haalt de volgende (`code`).
- **FR-042** Gearchiveerde sessies staan ingeklapt onder "Archived (`<N>`)". Het aantal telt alleen wat geladen is en, bij een gekozen groep, alleen die groep (`code`).
- **FR-043** Een rij toont: naam (schuin als er nog geen is), status als die niet rustig is, aantal geladen subtaken, de zichtbaarheid van het
  project, een korte datum
  ("Today", "Yesterday" of dag en maand) met de volledige datum als hint, en het actiemenu. De zichtbaarheid is "Only you"; alleen een gedeeld project in de demo met teamkennis
  aan toont "With your team" **[DEMO]** (`code`; zie K16).
- **FR-044** Een vastgemaakte sessie toont een speld. Een niet-vastgemaakte sessie waarvan de app weet dat zij uit een routine komt, toont het teken "Started by a routine"; bij een vastgemaakte gaat de
  speld voor. Elke andere sessie toont een pijl (`code`; zie BG-06).
- **FR-045** Elke groep met sessies heeft een pil naast "All". De keuze filtert ook de vastgemaakte en de gearchiveerde sessies. Zij blijft op dit apparaat bewaard per project; bestaat de groep niet meer, dan geldt
  "All" (`code`).
- **FR-046** Het zoekveld verschijnt vanaf 9 geladen sessies; gearchiveerde tellen mee, subtaken niet. Het zoekt in alle geladen sessies, ook gearchiveerde, en negeert de groep. De naam moet de hele
  getypte tekst bevatten; hoofdletters tellen niet, accenten wel. Escape wist het veld (`code`).
- **FR-047** Zoeken in de tekst van berichten kan alleen in de demo **[DEMO]**: 220 ms na het typen, met de hint "Search titles and messages". In de echte app zoekt het veld
  alleen in namen, met de hint "Search titles" (`code`; zie K15).
- **FR-048** Lege toestanden: "No sessions yet. Ask your first question above.", "No sessions in this group yet" (alleen als de groep ook geen vastgemaakte en gearchiveerde sessies heeft), "No sessions found". Mislukt: "Could not
  load sessions." met "Retry". Tijdens het laden drie grijze rijen (`code`).
- **FR-049** Een fout bij het verversen van een lijst die al geladen was, laat de oude lijst staan (`code`).

### D. De pagina Sessions

- **FR-050** Sessions toont van elk niet-gearchiveerd project, behalve My agent, de eerste pagina van 60 sessies en de vastgemaakte sessies die daar niet
  bij zaten (V2-3, `kennisbank/sessies-van-mijn-agent`; zie BG-01).
- **FR-051** De sessies staan onder "Today", "Yesterday", "This week" (2 tot en met 6 dagen geleden) en "Earlier" (7 dagen of meer), geteld in kalenderdagen, zodat
  zomertijd niets verschuift (`code`).
- **FR-052** Per kop staan er eerst 50; "Show `<N>` more" toont de rest van die kop. Die stand wordt niet bewaard (`code`).
- **FR-053** Een rij toont statusteken, naam, speld ("Pinned"), "Archived", project ("Unknown project" als dat onbekend is), tijd en statuswoord. De hele rij opent
  de sessie. Er is geen actiemenu (`code`).
- **FR-054** De tijd is een kloktijd voor vandaag en, onder de kop "Yesterday", voor gisteren; daarna relatief ("3 days ago"), en vanaf 7 kalenderdagen een datum, met het jaar erbij als dat
  niet het huidige is (`code`).
- **FR-055** Zoeken gaat direct en alleen over de geladen sessies. Elk woord moet voorkomen in naam, voorbeeldtekst of projectnaam; hoofdletters en accenten tellen
  niet. In de echte app is de voorbeeldtekst altijd leeg (`code`).
- **FR-056** "Show archived" staat uit, geldt ook voor het zoeken en wordt niet bewaard (`code`).
- **FR-057** Laadt een deel van de projecten niet, dan toont de pagina de rest, met "The sessions from 1 project could not be loaded." of "The sessions from `<N>`
  projects could not be loaded." en "Retry" (`kennisbank/fouten-op-hun-plek`, `code`).
- **FR-058** Leeg: "No sessions yet", "Ask a question in a project, and the session will appear here." met "New session". Laden: zes grijze rijen (`code`).
- **FR-059** Weet de app dat een project meer sessies heeft, dan staat onderaan "Here are the newest sessions from each project. Find older sessions in the project
  itself." Die regel staat er alleen onder een lijst met rijen, dus niet als het zoeken niets vindt (V2-3, `code`).

### E. Zijbalk en palet

De vorm van zijbalk en palet staat in [app-shell](../app-shell/spec.md). Hier staat alleen welke sessies erin horen.

- **FR-060** "Pinned" toont vastgemaakte projecten en dan vastgemaakte sessies (V2-3).
- **FR-061** "Recent sessions" toont hoogstens 8 sessies, zonder vastgemaakte en gearchiveerde: eerst wat op de gebruiker wacht, dan wat loopt, dan de rest, binnen
  elke soort nieuwste eerst (`code`; D-3).
- **FR-062** De link "All" opent Sessions. Leeg: "Your sessions appear here". Mislukt: "Could not load sessions". Deels: "Not all sessions loaded" (`code`).
- **FR-063** Het palet toont sessies in drie groepen. "Waiting for you" is de aandachtslijst: een gevraagde toestemming, een vraag, een mislukte sessie, een deelkaart of een routine, hoe oud
  ook. "Running" en "Recent" komen uit de nieuwste 24 sessies van alle projecten samen, die van het open project eerst. Een sessie die al onder "Waiting for you" staat, komt niet terug;
  wacht of mislukte een sessie zonder dat zij in de aandachtslijst staat, dan staat zij onder "Recent" met haar status. Elke groep heeft hoogstens 5 regels zonder zoektekst en 8 met. Ook
  sessies van My agent staan erin (`code`; zie K5).
- **FR-064** Vindt het palet niets, dan biedt het "Start a session in `<project>`:" met de getypte tekst. Het project is het open
  project, ook als dat My agent of gearchiveerd is, en anders het startproject (FR-020). De regel is nooit vooraf gekozen, zodat Enter niet per ongeluk een opdracht verstuurt (`code`).
- **FR-065** Die regel staat zonder key of model op slot met "No Bonzai Key" **[OP SLOT]**, en zegt tijdens het maken "Starting session" (`code`).
- **FR-066** Het palet zoekt in berichten vanaf 2 tekens, na 300 ms, onder "In messages" **[DEMO]** (`code`).
- **FR-067** Een project dat bij het laden van de recente sessies van het palet mislukt, valt zonder melding weg (`code`; zie BG-08).

### F. Acties op een sessie

- **FR-070** Het actiemenu is hetzelfde in de rij van het project en in de kop van de sessie: "Rename", "Pin" of "Unpin", "Move to group", "Archive" of "Unarchive",
  "Delete" (S6: één actie heeft één plek).
- **FR-071** Alleen in de kop staan ook "Session info" en, met teamkennis aan, "Visibility" **[VLAG UIT]** (`bonzaiworkTeamKnowledge`) (`code`).
- **FR-072** "Rename" in een rij opent een venster met het veld "Name" en "Save"; leeg kan niet, en bij een fout blijft het venster open met de fout (`code`).
- **FR-073** In de kop wordt de titel zelf een veld ("Session name", hint "Click to rename"). Enter of het veld verlaten bewaart, Escape annuleert; een lege of gelijke
  naam doet niets. Bij een fout blijft de oude naam staan, met een melding (`code`).
- **FR-074** Na hernoemen heten ook het tabblad en alle lijsten zo, en meldt de app "Name changed" (`code`).
- **FR-075** Vastmaken en losmaken geeft geen melding en ververst alle lijsten (`code`).
- **FR-076** Archiveren haalt de sessie uit de gewone lijsten, sluit haar tabblad niet, verwijdert niets en meldt "Session archived" of "Session unarchived" met "Undo" (V2-4).
- **FR-077** De kop van een gearchiveerde sessie toont "Archived" met "Unarchive". Die knop geeft geen "Undo", en draait het beeld terug als het mislukt (`code`).
- **FR-078** Verwijderen vraagt eerst "Delete session?" en is definitief; bestanden in de map van het project blijven (`code`).
- **FR-079** Na verwijderen verdwijnt de sessie meteen uit alle lijsten, sluit haar tabblad, en verdwijnen haar speld, archiefstand, notitie en onthouden mislukking van
  dit apparaat. De app meldt "Session deleted" (`code`).
- **FR-080** Was de verwijderde sessie open, dan opent de rechterbuur, anders de linkerbuur, anders het project; het oude adres wordt vervangen (V2-4 voor de volgorde).
- **FR-081** Vastmaken, archiveren en een bestaande groep kiezen staan meteen in beeld, vóór het antwoord; een nieuwe naam, een nieuwe groep en een notitie pas erna (`code`).
- **FR-082** Een subtaak heeft geen groep en dus geen "Move to group" (`code`).
- **FR-083** Mislukt vastmaken, archiveren of een bestaande groep kiezen vanuit het menu, of een groep kiezen in Session info, dan meldt de app de fout maar draait zij het beeld niet terug
  (`code`, afgeleid; zie BG-09).

### G. Groepen

- **FR-090** Een groep hoort bij één project en heeft een naam; een sessie zit in hoogstens één groep of in geen ("No group") (`contract`).
- **FR-091** "New group" maakt een groep en zet de sessie erin. Het voorbeeld in het veld is "e.g. New clients" (`code`).
- **FR-092** De naam is hoogstens 120 tekens; de server knipt de rest zonder melding af (`code`).
- **FR-093** Het menu "`<groep>`: Manage group" bij een gekozen groep biedt "Rename group" en "Delete group" (`code`).
- **FR-094** "Delete group" vraagt "Delete group?" met "The sessions in this group remain, without a group."; het filter springt meteen naar "All" (`code`).
- **FR-095** Groepen staan op de lokale server en gelden dus voor elk venster dat met die server werkt. Een ander venster ziet een
  verandering pas als het de groepen opnieuw leest (`code`, afgeleid).
- **FR-096** Een toewijzing aan een groep die niet bestaat, telt als geen groep (`code`).
- **FR-097** De volgorde van groepen wijzigen kan de server, maar geen scherm biedt het aan (`code`).

### H. Session info

- **FR-100** "Session info" toont "Status", "Model" met effort, "Started", "Updated" en "Tokens". Onbekend is "—". "Model" is het model waarmee het
  volgende bericht gaat: de keuze op dit apparaat, anders het model van de sessie, anders het startmodel (`code`).
- **FR-101** "Tokens" is de som over de geladen berichten, als "`<in>` in · `<uit>` out" (`contract`: de engine geeft geen totaal; zie BG-10).
- **FR-102** Een rustige sessie heet hier "Done" (`code`).
- **FR-103** De groep is hier te wijzigen, behalve bij een subtaak (`code`).
- **FR-104** De notitie wordt bewaard bij het verlaten van het veld, zonder spaties aan begin en eind; leeg wist haar. Melding: "Note saved" (`code`).
- **FR-105** Bij een sessie uit een routine staan onder "From routine" de routine, haar schema en "Pause" (melding "Routine paused"). Staat de routine al stil, dan staat er "Paused" in plaats
  van de knop. Is haar naam niet bekend, dan staat er "Started by a routine". Wat pauzeren doet, staat in [routines](../routines/spec.md) (`code`).
- **FR-106** "Part of" linkt naar de ouder, "Subtasks" naar elke subtaak met haar status, alleen voor sessies die geladen zijn. Heeft een sessie een ouder én
  eigen subtaken, dan staan die subtaken ook onder "Part of" (`code`).

### I. Een kopie en terugdraaien

- **FR-110** "Continue from here in a copy" maakt een nieuwe sessie met alles vóór de gekozen vraag en zet de tekst van die vraag als concept klaar; bijlagen gaan niet mee
  (`code`).
- **FR-111** "Try another model" doet hetzelfde en verstuurt de tekst meteen met het gekozen model, op de beginstand van de effort van dat model, zonder bijlagen en zonder commando of skills. Met
  teamkennis uit doet het bij een vraag met `/share` niets, zonder melding (`code`; zie BG-13).
- **FR-112** Een kopie krijgt geen speld, groep, notitie of archiefstand van het origineel (`code`, afgeleid).
- **FR-113** Een kopie blijft van het project van het origineel (`code`; geldt met alle vlaggen uit).
- **FR-114** "Undo back to here" draait een sessie terug vanaf een bericht, met de bestanden. Het vraagt niets vooraf en meldt "Undone" met "Restore". Zolang dat zo is, staat er "Part of this session was undone, including file
  changes." met "Restore". Alleen "Undo" op een wijzigingskaart vraagt eerst. Gedrag: [chat](../chat/spec.md) (FR-079, FR-088; V3-9).

### J. De kop, openen en zoeken

- **FR-120** De kop toont "`<project>` / `<naam van de sessie>`", bij een gearchiveerde sessie "Archived" met "Unarchive", de pil "Only you", het actiemenu en, als een afgeronde beurt een document opleverde of er een bestand open is,
  de knop voor het [documentpaneel](../documentpaneel/spec.md) ("Show file" of "Hide file"). De status staat niet in de kop, maar in de zijbalk en het tabblad (V3-7 voor de pil; `code`).
- **FR-121** Is het sessievlak smaller dan 520 px, dan verdwijnt de pil "Only you" en is de projectnaam hoogstens 96 px breed en
  dan afgekapt; smaller dan 440 px verdwijnt ook de projectnaam (`code`).
- **FR-122** Een sessie zonder naam heet "New session" (`code`; uitzondering: K8).
- **FR-123** Staat de geopende sessie niet in de geladen lijst, dan bladert de app verder, hoogstens 20 pagina's, met een skelet (`code`).
- **FR-124** Is zij niet te vinden, dan staat er "This session no longer exists" met "Go to project" en, als er een tabblad is, "Close tab" (`code`).
- **FR-125** Is de lijst niet te laden, dan staat er "Could not load this project's sessions" met "Retry", en zegt de app niet dat de sessie weg is (`code`).
- **FR-126** Valt de live verbinding weg, dan staat er "Reconnecting…" en verbindt de app opnieuw, na 1 seconde en telkens dubbel zo lang, tot 15 seconden (`code`).
- **FR-127** Een open sessie die volgens een volledige, na aankomst gelezen lijst niet bestaat, verliest haar tabblad. Een verouderde lijst doet dat niet (`code`, getest).
- **FR-128** Sluit de gebruiker het tabblad van de sessie die open is, dan komt het niet vanzelf terug zolang hij op die sessie blijft. Komt hij er later opnieuw, dan krijgt zij weer een tabblad
  (`code`, getest).

### K. Status

- **FR-130** In de zijbalk, de tabbladen, op Sessions en onder "Recent sessions" op New session heeft een sessie één van deze tekens, elk met een eigen vorm en woord: "Failed" (driehoek met uitroepteken), "Waiting for you" (uitroepteken in
  een cirkel), "Running" (draaiende boog), "Done" (vink in een cirkel), rustig (ballon, zonder woord). De projectlijst, de projectpagina, My agent, Session info en het palet tonen een woord met een
  klein teken: "Running" (kloppende stip), "Waiting for you" (stip) en "Failed" (uitroepteken in een cirkel); een rustige sessie heeft daar niets, behalve "Done" in Session info. Nooit alleen
  kleur (`code`).
- **FR-131** Gelden er meer, dan is de volgorde: mislukt, wacht, loopt, klaar, rustig (`code`).
- **FR-132** Een sessie wacht als zij loopt en er een open vraag of toestemming is (`code`).
- **FR-133** Een sessie is "Done" als zij bij een verversing liep en bij de volgende rustig is, terwijl zij niet open was. Van "Waiting for you" direct naar rustig geeft geen "Done", en een beurt die
  tussen twee verversingen begint en eindigt ook niet. "Done" staat in de zijbalk en in het tabblad van de sessie; openen wist het. Het staat alleen in het geheugen en wordt alleen bijgehouden
  terwijl de zijbalk in beeld is (`code`; zie BG-05).
- **FR-134** Stoppen maakt een sessie rustig, niet mislukt (C5).
- **FR-135** De app onthoudt een mislukking op dit apparaat, omdat de sessielijst van de engine er niets over zegt. Zij vergeet haar bij een nieuw bericht, als de sessie weer loopt, bij verwijderen,
  als de app de sessie niet kan lezen (welke fout ook, zie BG-18), en, zolang de tekst van de fout nog niet bekend is, als de sessie niet meer op een fout blijkt te eindigen (`code`).
- **FR-136** De engine is leidend over wat loopt. Zag de app een sessie sinds haar start lopen of wachten en loopt zij daar niet meer, dan leest de app haar berichten één keer om te zien of zij
  mislukte. Een beurt die mislukte terwijl de app dicht was, krijgt geen "Failed" (`code`, afgeleid).
- **FR-137** Met teamkennis aan telt een open deelkaart in een rustige sessie als "Waiting for you", in de zijbalk en in het tabblad van de sessie **[VLAG UIT]** (`bonzaiworkTeamKnowledge`); de
  pagina Sessions telt dat niet mee (`code`).
- **FR-138** De pagina Sessions toont nooit "Done" (`code`; reden niet vastgelegd).

### L. Lijsten bij de tijd

- **FR-140** De lijst van alle sessies wordt elke 30 seconden opnieuw gelezen, en als het venster de aandacht krijgt (`code`).
- **FR-141** Een nieuwe sessie die de gebruiker opent, staat meteen in de lijst van haar project, op Sessions en in de zijbalk; het palet toont haar na zijn eigen verversing. Een sessie die elders
  begon, zoals een run van een routine, verschijnt bij de volgende verversing, of meteen in de lijst van het project dat open is (`code`).
- **FR-142** Hernoemen, vastmaken, archiveren, kopiëren en verwijderen verversen alle lijsten: Sessions, recent, de aandachtslijst en de samenvatting van het project (`code`).
- **FR-143** De sessies van een open project volgen de live verbinding: gemaakt, hernoemd, gekopieerd en verwijderd zijn meteen te zien (`code`).
- **FR-144** Na een herverbinding leest de app de eerste pagina opnieuw; eerder bijgeladen pagina's zijn dan uit de lijst (`code`, afgeleid).
- **FR-145** De laatste drie bezochte projecten houden hun live verbinding, zodat teruggaan direct is; verdwijnt het venster naar de achtergrond, dan laat de app die los
  (P11).
- **FR-146** Alleen de open sessie werkt de lijsten over projecten heen meteen bij. De status van elke andere sessie verandert in de zijbalk, op Sessions en in haar tabblad pas bij de volgende
  verversing: na hoogstens 30 seconden, of als het venster de aandacht krijgt (`code`, afgeleid; zie BG-17).

### M. Privé en zichtbaarheid

- **FR-150** Een sessie is alleen voor de gebruiker; er is geen instelling die dat verandert (V3-7).
- **FR-151** De pil "Only you" is een status, geen knop, en staat er ook met teamkennis uit (V3-7).
- **FR-152** Met teamkennis aan biedt "Visibility" "Share with team…": uit terwijl de AI werkt; op slot met "This project is not sharing anything with a team yet" als het project
  geen teamkennis heeft **[OP SLOT]**; afwezig in My agent **[VLAG UIT]** (`bonzaiworkTeamKnowledge`). Wat het doet: [teamkennis](../teamkennis/spec.md) (V3-7).
- **FR-153** Sessies van My agent staan niet in "Recent sessions" en niet op Sessions. De pagina My agent toont de 5 nieuwste, zonder subtaken en gearchiveerde
  (`kennisbank/sessies-van-mijn-agent`) **[OPEN]**.
- **FR-154** Een subtaak staat in geen enkele lijst op het hoogste niveau (`code`).
- **FR-155** Een sessie van een gearchiveerd project staat niet in de zijbalk, op Sessions of in het palet, en haar tabblad verdwijnt (`code`).

### N. De server: van welk project is een sessie

- **FR-160** De server legt per sessie een thuis vast: de map van haar project. Dat staat los van de map waarin de sessie draait, omdat een sessie van map kan wisselen (`code`).
- **FR-161** Bij het maken bepaalt de server de map, uit het project van het verzoek; wat de app meestuurt, telt niet (`code`).
- **FR-162** Een verzoek over een sessie van een ander project krijgt antwoord 404 `session_not_found` (`code`, getest).
- **FR-163** De lijst van een project bevat alleen sessies met dat project als thuis. Een sessie waarvan het thuis niet te lezen is, valt weg uit de lijst, met een regel in het
  logboek van de server; de rest blijft staan (`code`, getest).
- **FR-164** Een subtaak heeft het thuis van haar ouder, een kopie dat van haar bron (`code`, getest).
- **FR-165** De server meldt andere onderdelen elke beurt precies één keer, bij het project van het thuis: eerst dat zij loopt, dan dat zij klaar is, met uitkomst gelukt, mislukt of
  onderbroken (`code`, getest).
- **FR-166** Is het thuis van een lopende sessie niet te lezen, dan telt zij hoogstens 10 minuten als lopend in elk project: liever te lang wachten met vastleggen dan te vroeg
  (`code`, getest).
- **FR-167** My agent of de teamkennis van een project geldt als stil als er 15 seconden geen sessie in de eigen map loopt, werkmappen eronder meegeteld; pas dan legt My agent wijzigingen vast. Zie
  [my-agent-opslag](../my-agent-opslag/spec.md) (`code`).
- **FR-168** Met `bonzaiworkRootChats` aan en teamkennis uit draait een nieuwe sessie van een project dat direct onder `10 Projects` van My agent staat in de map van My agent,
  maar blijft haar thuis het project; op Windows niet **[VLAG UIT]**. In elk ander geval start een nieuwe sessie in de map van haar project, ook als beide vlaggen aan staan. Een
  sessie die al in de map van My agent draait, blijft daar, ook als de vlag later uit gaat (`code`). Zie [project-chat-root](../project-chat-root/spec.md).

### O. Waar het staat

- **FR-170** De engine heeft een eigen database voor BonzaiWork: `userData/bonzaiwork/opencode/opencode.db` in de desktop-app, anders onder `BONZAIWORK_STATE_DIR` of `~/.bonzaiwork`, in de
  map `opencode` (`kennisbank/eigen-v2-geschiedenis`).
- **FR-171** Welke database de engine gebruikt, gaat in deze volgorde: (1) een eigen v2-database van de server waar al sessies in staan; (2) de `OPENCODE_DB` uit de omgeving; (3) de database van
  BonzaiWork uit FR-170 (`kennisbank/eigen-v2-geschiedenis`, `code`).
- **FR-172** Titel, model, berichten, ouder en terugdraaistand staan in de engine; groepen en thuis op de lokale server (`code`).
- **FR-173** Vastmaken, archief, notitie, onthouden mislukkingen, concepten, modelkeuze per sessie, groepsfilter en laatst gebruikte project staan op het apparaat (`code`; er is geen
  serverroute, `ontbrekende-server-routes.md`).
- **FR-174** Een vastgemaakte sessie die de engine niet meer kent, wordt stil losgemaakt (`code`).

## 8. Niet-functionele eisen

| Nr. | Eis | Hoe het bewaakt wordt |
|---|---|---|
| **NFR-01** | Geen verlies van tekst: een vraag die niet weg kwam, staat in een composer (behalve BG-14). Bijlagen vallen hier niet onder (BG-20) | `first-message.test.ts` voor het maken; versturen niet getest |
| **NFR-02** | Privé: een sessie is via een ander project niet te lezen, te wijzigen of te verwijderen | Servertests voor plaatsing en lijst |
| **NFR-03** | De databasemap heeft rechten `0700` (alleen de gebruiker) | Alleen in de code (`@bonzaiwork/server-hooks`); een test controleert dat de map er is, niet de rechten |
| **NFR-04** | Laden: 60 sessies per pagina; op Sessions 50 per kop; in de zijbalk 8; op New session 5; op My agent 5; in het palet 24 over alle projecten samen, met 5 regels per groep, of 8 bij zoeken | Vaste waarden in de code |
| **NFR-05** | Verversen: alle sessies elke 30 s; aandachtslijst elke 10 s; samenvatting van een project elke 20 s | Vaste waarden in de code |
| **NFR-06** | Een gewoon verzoek duurt hoogstens 30 s; wachten op een startende engine hoogstens 120 s, of 20 s als de engine een fout meldt | Vaste waarden in de code |
| **NFR-07** | De server leest hoogstens 4 geschiedenissen tegelijk en controleert 8 sessies tegelijk, zodat een lange lijst de engine niet overbelast | De 4: `opencode-v2-session-list.test.ts`. De 8: alleen in de code |
| **NFR-08** | De server volgt elk project met één eventstroom, verbindt na 2 s opnieuw en werkt de lijst van projecten elke 5 s bij | `downstream-hooks.test.ts`: een nieuw project wordt gevolgd en een beurt telt één keer. De 2 s en 5 s: alleen in de code |
| **NFR-09** | Status is te zien aan vorm en woord, niet alleen aan kleur; het woord is er ook voor schermlezers | Alleen in de code; geen toegankelijkheidstest gevonden |
| **NFR-10** | Het actiemenu verschijnt bij aanwijzen of focus en is op aanraakschermen altijd zichtbaar | Alleen in de code |
| **NFR-11** | Het ordenen van sessies stuurt niets naar buiten: het gaat naar de lokale server, de lokale engine of het apparaat | Afgeleid uit de routes |
| **NFR-12** | Kapotte of oude waarden in de opslag van het apparaat laten de app niet vastlopen | `meta.test.ts`, `tabs-model.test.ts` |

## 9. Kernbegrippen en toestanden

**Wat een sessie vasthoudt**

| Gegeven | Waar | Verandert door |
|---|---|---|
| id (`ses_…`), project, begin, laatste wijziging | engine | de engine |
| Naam | engine | de engine (eerste naam) of de gebruiker |
| Model en effort | engine; de laatste keuze ook op het apparaat | versturen |
| Ouder | engine | bij het ontstaan van een subtaak |
| Berichten, terugdraaistand | engine | nieuwe berichten, Undo, Restore |
| Thuis | lokale server | bij het maken; blijft bewaard na verwijderen, zodat een laat event nog goed aankomt |
| Groep | lokale server | de gebruiker |
| Vastgemaakt, gearchiveerd, notitie | apparaat | de gebruiker |
| Laatste mislukking | apparaat | een mislukte beurt, een nieuw bericht, een leesfout (FR-135) |
| "Done" | geheugen van de app | klaar worden, openen |
| Routine | lijst van routines | een run |

**De status**

| Van | Gebeurtenis | Naar |
|---|---|---|
| – | sessie gemaakt | rustig, zonder naam |
| rustig, mislukt | bericht verstuurd | loopt |
| loopt | vraag of toestemming gevraagd | wacht |
| wacht | beantwoord of ingetrokken | loopt |
| loopt, wacht | klaar of gestopt | rustig |
| loopt, wacht | fout | mislukt |
| loopt | klaar, sessie niet open, zijbalk in beeld | rustig, met "Done" tot openen |
| mislukt | de app leest de berichten en de sessie eindigt niet meer op een fout, of de app kan de sessie niet lezen (FR-135) | rustig |

**Los daarvan:** zonder naam of met naam; vastgemaakt of niet; gearchiveerd of niet; in een groep of niet; teruggedraaid of niet. Verwijderd is het einde.

**Een lijst van een project** gaat van laden naar klaar of mislukt. Eenmaal klaar blijft zij klaar, ook als een verversing mislukt.

## 10. Succescriteria

| Nr. | Criterium | Hoe gemeten | Stand op de peildatum |
|---|---|---|---|
| **SC-01** | Een vraag op elke startplek opent een sessie met die vraag erin | De app met de hand; `first-message.test.ts` voor de gedeelde weg | Test aanwezig, niet opnieuw gedraaid; met de hand **[NIET GEMETEN]** |
| **SC-02** | Bij elke mislukte start staat de tekst nog in een composer | Server stoppen vóór maken en vóór versturen | Maken: test aanwezig. Versturen: geen test, **[NIET GEMETEN]** |
| **SC-03** | Elke sessie van een project is in dat project te vinden, ook met veel andere projecten | Drie projecten met samen meer dan 60 sessies tegen de echte engine | **[NIET GEMETEN]**; de code wijst op een fout (BG-01) |
| **SC-04** | Een wachtende sessie staat bovenaan in "Recent sessions" | Met de hand | **[NIET GEMETEN]** |
| **SC-05** | Een sessie is via een ander project niet te bereiken | `opencode-v2-session-placement.test.ts` | Test aanwezig, niet opnieuw gedraaid |
| **SC-06** | Een verwijderde sessie komt in geen lijst en geen tabblad terug | `session-cache.test.ts`, `tab-sync.test.tsx` | Tests aanwezig, niet opnieuw gedraaid |
| **SC-07** | Elke beurt wordt precies één keer gemeld, bij het juiste project | `downstream-hooks.test.ts` | Test aanwezig, niet opnieuw gedraaid |
| **SC-08** | Spelden, archief en notities staan er na een herstart nog | App herstarten, ook als de oude poort bezet is | **[NIET GEMETEN]**; zie BG-03 |

Geen test gevonden voor: de pagina's Sessions en New session als scherm, de sessies in zijbalk en palet, de projectlijst, het actiemenu, "Session info" en het bijhouden van "Done".

## 11. Randgevallen

| Nr. | Situatie | Wat er gebeurt |
|---|---|---|
| **RG-01** | Geen startmodel bekend | Versturen doet niets en geeft geen melding (afgeleid). Een taak op Voor jou meldt het wel |
| **RG-02** | De gebruiker kiest op New session een ander project met een half getypte vraag | De composer hoort bij het project; de tekst blijft als concept bij het eerste project |
| **RG-03** | De engine gaf nog geen naam, of een naam als "New session - 2026-…" | De sessie heet "New session" en staat schuin in de projectlijst |
| **RG-04** | Zoeken op "New session" naar een sessie zonder naam | Geen treffer: de naam is leeg |
| **RG-05** | Een vastgemaakte sessie ouder dan de eerste pagina | Zijbalk en Sessions tonen haar; de projectlijst pas na "Load more" (afgeleid) |
| **RG-06** | Een groep zonder sessies | Heeft geen pil. Zij is wel te kiezen bij "Move to group", maar zolang zij leeg is niet te hernoemen of te verwijderen (afgeleid) |
| **RG-07** | "Undo" na archiveren | Voert de omgekeerde actie uit en geeft opnieuw een melding met "Undo" |
| **RG-08** | Hernoemen naar dezelfde naam | In het venster gaat het naar de engine; in de kop gebeurt niets |
| **RG-09** | De kop van een sessie zonder naam hernoemen | Het veld begint leeg |
| **RG-10** | De ouder van een subtaak is niet geladen | "Part of" ontbreekt (afgeleid) |
| **RG-11** | Een sessie verwijderen of archiveren terwijl zij loopt | De app houdt het niet tegen. Wat de engine met de beurt doet, is niet nagegaan; de demo stopt haar |
| **RG-12** | Een sessie met subtaken verwijderen | De demo verwijdert de subtaken mee; bij de echte engine niet nagegaan |
| **RG-13** | De vraag wat er loopt mislukt | De app doet alsof er niets loopt; lopende sessies lijken even rustig (afgeleid) |
| **RG-14** | Een vastgemaakte sessie laadt niet door een fout, niet door 404 | De speld blijft |
| **RG-15** | Twee projecten in geneste mappen | Een sessie hoort bij het project waarvan de map precies haar thuis is, niet bij een map erboven |
| **RG-16** | Een sessie uit een versie van vóór het vastleggen van het thuis | De server leidt het af: ouder, dan de oude geschiedenis, dan de map van vóór de eerste verplaatsing, dan de huidige map |
| **RG-17** | Een link met `#/sessions` of `#/new` | Bestaat niet; de adressen zijn `#/sessies` en `#/nieuw` |
| **RG-18** | My agent staat in het adres van New session | My agent zit niet in de lijst; een ander project wordt gekozen, met de melding van FR-027 (afgeleid) |
| **RG-19** | De inhoud van een opdracht aan de server is geen geldig object | Antwoord 400 `invalid_body`; er ontstaat geen sessie |
| **RG-20** | Teamkennis is uit en de AI vraagt toch toestemming om te delen | De kaart blijft weg, maar de sessie staat op "Waiting for you". Stoppen maakt haar rustig (afgeleid, niet getest) |

## 12. Bekende grenzen

| Nr. | Grens | Gevolg | Stand |
|---|---|---|---|
| **BG-01** | De app ziet een pagina met minder dan 60 sessies als de laatste. De server haalt sessies van andere projecten uit elke pagina, maar geeft wel een volgende pagina door | De engine scheidt haar lijst niet per map (gemeten, FR-022 van [engine-en-toegang](../engine-en-toegang/spec.md)). Daardoor houdt een project alleen zijn deel van de 60 nieuwste sessies van alle projecten. Is dat minder dan 60, dan is er geen "Load more" en geen melding over oudere sessies; een oudere sessie openen geeft "This session no longer exists" en haar tabblad verdwijnt; oudere vastgemaakte sessies vallen ook weg. Eén onleesbare sessie op een volle pagina geeft al hetzelfde. De sessies zelf blijven bestaan | Gevonden bij het lezen van de code. Het gevolg in de app is **[NIET GEMETEN]** tegen de echte engine; OV-01 |
| **BG-02** | Spelden, archief, notities en mislukkingen staan op één apparaat | Een ander apparaat kent ze niet; gewiste opslag van de app wist ze | Bekend; wacht op een serverroute (OV-02) |
| **BG-03** | Diezelfde gegevens hangen aan het adres van de lokale server, met het poortnummer | De desktop-app onthoudt haar poort, maar neemt een andere als die bezet is. Dan lijken spelden, archief en notities weg, tot de oude poort terug is | Afgeleid, **[NIET GEMETEN]**; OV-02 |
| **BG-04** | Zoeken in berichten kan in de echte app niet | Sessies zijn alleen op naam en project te vinden | Bekend; route voorgesteld |
| **BG-05** | "Done" staat alleen in het geheugen en wordt alleen bijgehouden met de zijbalk in beeld | Na een herstart, of met de zijbalk ingeklapt, is niet te zien wat klaar kwam. Hetzelfde geldt voor een korte beurt tussen twee verversingen en voor een sessie die van wachten direct naar rustig ging. Sessies van My agent krijgen het nooit | Afgeleid |
| **BG-06** | De app leert alleen van de laatste run van elke routine dat een sessie uit die routine komt, en onthoudt dat in het geheugen zolang zij draait | Een sessie die de laatste run was sinds de app startte, houdt het teken "Started by a routine"; na een herstart tonen oudere sessies van een routine het niet meer | Bekend |
| **BG-07** | Een sessie zonder bericht kan achterblijven als het eerste versturen mislukt | Een lege "New session" in de lijst | Afgeleid |
| **BG-08** | Het palet laat projecten die niet laden stil weg | Een sessie lijkt er niet te zijn | Afgeleid |
| **BG-09** | Mislukt vastmaken, archiveren of groeperen vanuit het menu of "Session info", dan blijft het beeld verkeerd. Elke actie, en ook "Undo", zet bovendien de hele sessie terug zoals zij was toen het menu getekend werd | Het beeld klopt pas weer als de app de lijst van het project opnieuw leest: na een herverbinding, bij terugkeer nadat de live verbinding was losgelaten, of na een herstart. De verversing van elke 30 s herstelt de projectpagina niet, en een open sessie zet het verkeerde beeld ook in de andere lijsten. Naam of status kan na een actie even oud zijn | Afgeleid; OV-05 |
| **BG-10** | Tokens tellen alleen geladen berichten; de app leest hoogstens 20 pagina's van 200 | Bij een heel lange sessie is het getal te laag, zonder melding | Bekend uit de code |
| **BG-11** | Na verwijderen blijven de groepstoewijzing, het concept, de modelkeuze en de bijlagen in de map van het project achter | Kleine resten; bijlagen kunnen vertrouwelijk zijn | Afgeleid; OV-06 |
| **BG-12** | De app zoekt een oude sessie door te bladeren, tot 1260 sessies (de eerste 60 en 20 pagina's van 60, subtaken meegeteld), hoewel de engine een sessie op id kan geven | Traag bij veel sessies; daarna "This session no longer exists", ook als zij bestaat | Bekend; OV-01 |
| **BG-13** | Een kopie neemt bijlagen niet mee, "Try another model" ook geen commando of skills | Het antwoord kan anders zijn om een andere reden dan het model | Afgeleid |
| **BG-14** | Een vaste opdracht van My agent of teamkennis die niet aankomt, heeft geen "Resend", en doet zonder model niets. "Ask your agent" bij een gedeelde taak geeft ook geen melding | De gebruiker moet de opdracht opnieuw kiezen. Begon hij op een pagina van hetzelfde project, dan blijft het bericht in de sessie staan alsof het verstuurd is, tot de app haar berichten opnieuw leest | Afgeleid |
| **BG-15** | "Only you" zegt dat andere gebruikers van BonzaiWork niets zien. De database staat leesbaar op de computer | Wie als dezelfde gebruiker op de computer werkt, kan haar lezen. Het is geen versleuteling | Afgeleid uit de opslag |
| **BG-16** | Een sessie in My agent die loopt, toont in haar tabblad het rustteken | De gebruiker ziet daar niet dat zij wacht | Gevolg van FR-153; OV-03 |
| **BG-17** | Een sessie die niet open is, krijgt haar status in de lijsten pas bij de volgende verversing (FR-146) | "Waiting for you" komt tot 30 s later, en een korte beurt geeft nooit "Done" | Afgeleid, **[NIET GEMETEN]** |
| **BG-18** | Elke fout bij het lezen van een mislukte sessie wist haar "Failed", ook als de engine alleen even niet bereikbaar is. De aandachtslijst leest elke 10 s | Een mislukking kan uit beeld gaan zonder dat de gebruiker haar zag | Afgeleid, **[NIET GEMETEN]** |
| **BG-19** | Spelden, archief en notities gaan bij elke wijziging als één geheel terug naar de opslag van het apparaat | Twee vensters die tegelijk schrijven, kunnen elkaars wijziging overschrijven | Afgeleid, **[NIET GEMETEN]** |
| **BG-20** | Na een mislukt eerste bericht komen de bijlagen niet terug in de composer; alleen "Resend" heeft ze nog | Is de melding weg, dan moet de gebruiker ze opnieuw toevoegen. Een bericht met alleen bijlagen zet niets terug | Afgeleid |

## 13. Waar de bronnen elkaar tegenspreken, en wat deze specificatie aanhoudt

| Nr. | Wat de bronnen zeggen | Deze specificatie houdt aan |
|---|---|---|
| **K1** | V3-9 zegt "Move to project verplaatst"; de code biedt het nergens | Niet gebouwd (het besluit zegt dat zelf bij de gevolgen) |
| **K2** | `ui-v3.md` en V3-9 zeggen dat de engine geen route heeft om een sessie te verplaatsen; het [plan van project-chat-root](../project-chat-root/plan.md) (M14) mat dat `POST /api/session/:id/move` dat doet | De meting is concreter: de route bestaat. Dat verandert niets aan wat gebouwd is. OV-04 |
| **K3** | De app en `frontend-contract.md` zeggen dat de engine niet kan archiveren; de adapter van OpenWork zegt dat het kan vanaf versie 2.1, en 2.2.6 is vastgezet | Archiveren staat op het apparaat; de reden ervoor is mogelijk verouderd. OV-02 |
| **K4** | `frontend-contract.md` noemt vastmaken, archiveren en notities nog te bouwen | Gebouwd, op het apparaat |
| **K5** | `kennisbank/sessies-van-mijn-agent` houdt My agent uit Recent en Sessions en noemt het palet niet; het palet toont ze wel | Zoals de code: niet in de zijbalk en Sessions, wel in het palet. OV-03 |
| **K6** | `ui-v2.md`, `release-notes.md` en `ontbrekende-server-routes.md` noemen Nederlandse namen, "Nieuw gesprek", een tabblad voor bronnen, en model en werkwijze in het sessiemenu | De Engelse teksten en het menu van §7 F |
| **K7** | `ui-v3.md` zegt dat "Visibility" in het sessiemenu staat | Alleen met teamkennis aan |
| **K8** | Een sessie zonder naam heet overal "New session"; de aandachtslijst op Voor jou zegt "Nieuwe chat" | "New session" is bedoeld (V3-2); de Nederlandse naam is een rest. Niet overnemen |
| **K9** | "It may have been deleted or moved to another project."; verplaatsen bestaat niet | De tekst staat zo in de app. OV-07 |
| **K10** | Opmerkingen in de code noemen `#/sessions` en `#/new` | `#/sessies` en `#/nieuw` |
| **K11** | De inventaris zegt dat geen scherm een groep verwijdert | Het groepsmenu in de projectlijst doet het |
| **K12** | V2-2 noemt sessie en gesprek twee dingen; de kennisbank noemt een sessie "gesprek"; de app zegt "session" | Hier: sessie (V3-2 voor de app) |
| **K13** | `AGENTS.md` wil zichtbaar gedrag achter een schakelaar; de sessieschermen hebben er geen | V3-1: de nieuwe app is een volledige vervanging zonder schakelaar |
| **K14** | Op Sessions zoekt de app per woord zonder accenten, in het project op de hele tekst met accenten | Beide zoals gebouwd; reden voor het verschil niet vastgelegd. OV-07 |
| **K15** | V2-6 wil dat een functie zonder serverroute zichtbaar op slot staat met de reden; zoeken in berichten ontbreekt in de echte app gewoon | Zoals de code: het zoekveld zoekt alleen in namen en zegt dat in de hint |
| **K16** | V3-7 zegt dat een sessie alleen van de gebruiker is; de projectlijst toont bij elke sessie de zichtbaarheid van het project, en die is in een gedeeld demoproject "With your team" | De sessie is privé; het label gaat over het project. In de echte app staat er altijd "Only you" |

## 14. Open vragen

- **OV-01** De engine 2.2.6 scheidt haar lijst van sessies niet per map (gemeten, FR-022 van [engine-en-toegang](../engine-en-toegang/spec.md)). Niet gemeten is wat dat met het bladeren doet
  **[NIET GEMETEN]**: meet dat vóór een herbouw, met meer dan 60 sessies over meer projecten. Klopt BG-01, dan moet de app op de volgende pagina van de server letten en niet op het aantal
  rijen, en een sessie op haar id ophalen (`ontbrekende-server-routes.md` zegt dat de engine dat al kan). Raakt BG-01 en BG-12.
- **OV-02** Waar horen spelden, archief en notities? Op het apparaat met een vaste sleutel, op de lokale server, of het archief in de engine nu die het lijkt te kunnen?
- **OV-03** **[OPEN]** Moeten eigen sessies in My agent wel in Recent en Sessions staan, zonder de automatische runs? En moet het palet hetzelfde doen? Voorlopig besloten op 18
  december 2026; de eigenaar komt erop terug.
- **OV-04** **[OPEN]** Move to project: welke map, welke key, en wat gebeurt er met groep, bijlagen en thuis? De route in de engine lijkt er te zijn.
- **OV-05** Moet de app het beeld terugdraaien als vastmaken, archiveren of groeperen mislukt (FR-083), zoals "Unarchive" in de kop al doet? En moet een actie alleen het veld schrijven dat
  verandert?
- **OV-06** Moet verwijderen ook de bijlagen van de sessie in de map van het project, het concept en de groepstoewijzing opruimen? En wat doet de engine met subtaken en met een
  lopende beurt?
- **OV-07** Kleine keuzes: de zin over verplaatsen bij een verdwenen sessie, één manier van zoeken, een lege groep kunnen beheren, en een melding als er geen model is.
- **OV-08** De acht startplekken in de app volgen vier verschillende wegen, met verschil in agent en in wat er bij een fout gebeurt (FR-012, FR-016). Is dat verschil bedoeld?

## Bijlage A. Herkomst: besluiten per eis

| Besluit (bestand in de kennisbank of document) | Id | Eisen |
|---|---|---|
| [Een sessie is privé](../../kennisbank/knowledge/besluiten/functies/sessies-prive.md) | V3-7 | FR-071, FR-120, FR-150 tot en met FR-152; K16 |
| [Sessies van My agent](../../kennisbank/knowledge/besluiten/functies/sessies-van-mijn-agent.md) (voorlopig) | kennisbank/sessies-van-mijn-agent | FR-050, FR-153 |
| [Sessie-acties op de engine](../../kennisbank/knowledge/besluiten/functies/sessie-acties-op-de-engine.md) | V3-9 | FR-114; §4 (Move to project) |
| [Eén agent](../../kennisbank/knowledge/besluiten/functies/een-agent.md) | V3-5 | FR-001, FR-012 |
| [De tabbladen zijn sessies](../../kennisbank/knowledge/besluiten/functies/tabbladen-zijn-sessies.md) | V2-4 | FR-076, FR-080, FR-127 |
| [De zijbalk](../../kennisbank/knowledge/besluiten/functies/zijbalk-voor-jou.md) | V2-3 | FR-050, FR-059, FR-060 |
| [Fouten op hun plek](../../kennisbank/knowledge/besluiten/functies/fouten-op-hun-plek.md) | kennisbank/fouten-op-hun-plek | FR-057 |
| [De app in het Engels](../../kennisbank/knowledge/besluiten/functies/app-in-het-engels.md) | V3-2 | alle teksten; FR-122 |
| [Eigen v2-geschiedenis](../../kennisbank/knowledge/besluiten/platform/eigen-v2-geschiedenis.md) | kennisbank/eigen-v2-geschiedenis | FR-170, FR-171 |
| [Live doet niet alsof](../../kennisbank/knowledge/besluiten/platform/live-doet-niet-alsof.md) | ui-v2/V2-6 | FR-047, FR-066; K15 |
| [`ui-v3.md`](../../ui-v3.md) | V3-1 | geen eigen schakelaar (K13) |
| [`ui-ux-overhaul.md`](../../ui-ux-overhaul.md) §14 | ui-ux-overhaul.md B1 | FR-021 |
| [`frontend-contract.md`](../../frontend-contract.md) §5.4 | contract | FR-001, FR-090, FR-101 |
| [`ontbrekende-server-routes.md`](../../ontbrekende-server-routes.md) | – | FR-173; OV-01, OV-02 |

**Vervangen besluiten, alleen als geschiedenis:** [sessie en gesprek](../../kennisbank/knowledge/besluiten/functies/sessie-en-gesprek.md) (V2-2) en
[woorden in de app](../../kennisbank/knowledge/besluiten/functies/woorden-in-de-app.md) (P47), beide vervangen door V3-2.

Alle andere eisen komen alleen uit de code.
