# Ontwerpsysteem en teksten: specificatie

Hoe BonzaiWork eruitziet, hoe de gedeelde onderdelen van de app zich gedragen en welke woorden de app gebruikt, en waarom,
zoals het op 25 december 2026 gebouwd is. Hoe het gebouwd is, staat in [plan.md](plan.md).

| | |
|---|---|
| **Status** | Gebouwd en live, zonder schakelaar. Het ontwerpsysteem is op 17 december 2026 leidend gemaakt (V3-1). De teksten zijn sinds 18 december 2026 Engels (V3-2). |
| **Peildatum** | 25 december 2026. De code is gelezen op commit `986ab2457`. |
| **Bronnen** | [`ui-v3.md`](../../ui-v3.md) (besluiten V3-1 tot en met V3-16 en de woordenlijst), [`design-system/`](../../design-system/README.md) (de export: principes, tokens, onderdelen), [`DESIGN.md`](../../../../DESIGN.md) (gedragsregels), [`frontend-contract.md`](../../frontend-contract.md) (foutcodes), en de code van de app |
| **Besluiten** | [`ontwerpsysteem-leidend`](../../kennisbank/knowledge/besluiten/platform/ontwerpsysteem-leidend.md), [`app-in-het-engels`](../../kennisbank/knowledge/besluiten/functies/app-in-het-engels.md), [`kop-van-elke-pagina`](../../kennisbank/knowledge/besluiten/functies/kop-van-elke-pagina.md), [`fouten-op-hun-plek`](../../kennisbank/knowledge/besluiten/functies/fouten-op-hun-plek.md), [`app-naam`](../../kennisbank/knowledge/besluiten/platform/app-naam.md) (alle in bijlage A) |
| **Grenst aan** | [app-shell](../app-shell/spec.md): vensterbalk, zijbalk, tabbladen, sneltoetsen, opdrachtenpalet. [chat](../chat/spec.md): de sessie, composer, kaarten in een antwoord. [documentpaneel](../documentpaneel/spec.md): het zijpaneel. [instellingen](../instellingen/spec.md): de rijen Theme en Language. [projecten](../projecten/spec.md): kleur, icoon en links van een project. [feedback](../feedback/spec.md): wat er met het foutenlogboek gebeurt. [connecties](../connecties/spec.md): namen van diensten. [ontwikkelproces](../ontwikkelproces/spec.md): de reviewer van beelden en teksten. [frontend-contract-en-demo](../frontend-contract-en-demo/spec.md): de foutcodes en de demo. [mobiele-app](../mobiele-app/spec.md): de weergave voor een telefoon (voorstel). [releaseschakelaars](../releaseschakelaars/spec.md): welke functies uit staan |
| **Beslist door** | de eigenaar van BonzaiWork |

## Hoe je dit leest

- `spec.md` zegt wat het product doet en waarom, `plan.md` hoe het gebouwd is. De specificatie beschrijft wat er is, niet
  wat er moet komen. Waar een document en de code verschillen, volgt ze de code en staat het verschil in §13.
- Dit onderwerp levert de bouwstenen. Welk scherm ze waarvoor gebruikt, staat in de specificatie van dat scherm.
- Teksten van de app staan in het Engels tussen aanhalingstekens, zoals de app ze toont ("Try again"). Zinnen van de
  server en de AI staan in het Nederlands, zoals ze gebouwd zijn.
- Nummers: `US` gebruikersverhaal, `D` doel, `FR` functionele eis, `NFR` niet-functionele eis, `SC` succescriterium, `RG`
  randgeval, `BG` bekende grens, `K` een tegenspraak tussen bronnen (§13), `OV` open vraag.
- Tussen haakjes staat waar een eis vandaan komt. `V3-n` is een besluit in `ui-v3.md`, en `V3 "…"` een kopje onder
  "Keuzes tijdens de bouw" daarin. `DESIGN P4` (en C, S, T, V) is een regel in `DESIGN.md`. `DS` is de README van het
  ontwerpsysteem of van een onderdeel daarin. `A26`, `A37`, `A45`, `A51`, `A59` en `A62` zijn punten uit de werklijst
  van fase 7 van delen op verzoek, en "C5 van fase 7" is een besluit daaruit; `C5` achter `DESIGN` is iets anders,
  namelijk een regel in `DESIGN.md`. `P47` is een besluit dat bij het bouwen van delen op verzoek genomen is. Een naam
  als `fouten-op-hun-plek` is een besluit in de kennisbank (bijlage A). `code` betekent dat alleen de code het zegt,
  vaak in een opmerking; een reden is dan niet vastgelegd, tenzij ze erbij staat.
- "Afgeleid" betekent: het volgt uit de code, maar is niet in een draaiende app bekeken.
- "Aanraakscherm" betekent: een scherm waarvan de aanwijzer grof is. "Telefoonbreedte" betekent: smaller dan 640px. De
  twee staan los van elkaar.
- Merktekens: **[OP SLOT]** zichtbaar maar niet te gebruiken, **[OPEN]** de eigenaar moet nog beslissen, **[NIET
  GEMETEN]** niet getest op dat platform of met het echte systeem, **[VLAG UIT]** gebouwd maar uitgezet, met de naam van
  de schakelaar, **[VOORSTEL]** niet gebouwd. Geen merkteken betekent: gebouwd en live.
- Alles wat over teamkennis en delen met het team gaat, zit achter `bonzaiworkTeamKnowledge` en is in een gewone
  installatie uit. Zulke eisen dragen het merkteken **[VLAG UIT]**. Het beschrijft dan wat er gebeurt als de schakelaar
  aan staat; met de schakelaar uit komt de situatie niet voor.

## 1. In het kort

BonzaiWork heeft één uiterlijk en één woordenschat. Het uiterlijk komt uit een ontwerpsysteem in de repository: een export
met kleuren, maten, letters en 38 onderdelen. De app laadt daar niets uit. Ze neemt de waarden over en bouwt de onderdelen
zelf: knoppen, velden, dialogen, menu's, keuzes, meldingen, statustekens en de kop van elke pagina. Een donker thema heeft
het ontwerp niet; dat heeft BonzaiWork zelf gemaakt.

De regels zijn overal gelijk. Blauw betekent: gekozen, bezig, of de ene hoofdknop. Een status is nooit alleen een kleur.
Een melding die vanzelf verdwijnt, bevestigt alleen; een fout blijft staan, op haar plek, met de oplossing ernaast. Wat
niet kan, blijft zichtbaar met een slot en de reden.

De app spreekt Engels en noemt zichzelf "Bonzai". De AI spreekt Nederlands, en wat de gebruiker schrijft blijft zoals
hij het schreef. Elke zaak heeft één woord. Gaat er iets mis, dan stuurt de server een code en kiest de app zelf een hele
zin: wat er gebeurde en wat de gebruiker kan doen. De app is niet vertaalbaar: er is geen taalkeuze.

## 2. Waarom

De gebruikers zijn kenniswerkers zonder technische achtergrond. Ze moeten zien wat er loopt, wat op hen wacht en wat ze
kunnen doen, zonder woorden uit de bouw. Daaruit volgen deze keuzes:

1. **Eén leidend ontwerp, in één keer ingevoerd (V3-1).** De eigenaar zag het nieuwe ontwerp als de volgende generatie van
   de app. Hij koos voor een volledige vervanging in stappen, zonder schakelaar. De prijs: terug kan alleen met een nieuwe
   release.
2. **De app bouwt de onderdelen zelf (V3-6).** De bundel uit de export gebruikt een oudere React als globale variabele en
   137 KB gestapelde opmaak. De app heeft al React 19, Tailwind en Base UI. De export blijft ongemoeid, omdat Claude
   Design eraan gekoppeld wordt.
3. **Blauw is verdiend (DS).** Als links, tags en iconen ook blauw zijn, valt niet meer op wat gekozen is, wat loopt en
   wat de hoofdactie is.
4. **Een fout verdwijnt niet vanzelf.** Een melding die na een paar seconden weg is, neemt haar oplossing mee
   (`fouten-op-hun-plek`).
5. **Eerst een gewone zin, dan de techniek (V3-3).** Het ontwerp toont namen van hulpmiddelen, parameters en exitcodes.
   Voor deze gebruikers staan die onder een gewone zin, kleiner of uitklapbaar.
6. **De app is Engels, de inhoud niet (V3-2).** Het ontwerpsysteem scheidt de taal van de app van die van de inhoud. Het
   prototype mengde ze zelf ook; dat is niet overgenomen, want dan spreekt één scherm twee talen.
7. **Eén woord per zaak, en elke tekst op één plek.** Reviewers vonden twee of drie woorden voor dezelfde zaak. Een zin
   die uit stukken is geplakt, kan een tekstschrijver niet als geheel aanpassen (P47; die regel geldt nog, zijn
   Nederlandse woorden niet).

## 3. Begrippen

| Begrip | In de app | In code en docs | Betekenis |
|---|---|---|---|
| Ontwerpsysteem | niet zichtbaar | `docs/bonzaiwork/design-system/`, v3 | De export uit Claude Design: principes, waarden, onderdelen, beeldmerk en een prototype. |
| Token | niet zichtbaar | `--bw-*`, `--ds-*` | Een waarde met een naam: een kleur, maat of schaduw. |
| Shell | niet zichtbaar | `--ds-bg-shell` | Het warme vlak achter alles, met de vensterbalk en de zijbalk. |
| Werkplek | niet zichtbaar | `workspace`, `data-content-card` | Het witte vlak met de pagina of sessie. Niet te verwarren met het Engelse "workspace" van de server, dat een project is. |
| Paginakop | "Where you are" (alleen voor schermlezers) | `PageHeader` | De balk van 52px met waar je bent en de acties, en de titel daaronder. |
| Kruimel | bijvoorbeeld "Projects" | `Crumbs` | De weg terug naar de pagina erboven. |
| Kicker | bijvoorbeeld een onderwerp boven een vraag | `kicker`, `eyebrow` | Een klein regeltje in hoofdletters boven een titel. |
| Toast | een pil in de omgekeerde kleur van het thema: donker in licht, licht in donker | `toast` | Een korte bevestiging die vanzelf verdwijnt. |
| Foutmelding bovenaan | een rode of neutrale balk | `reportFailure` | Een melding over de volle breedte van de werkplek die blijft staan. |
| Slot | een slotteken met een reden | `Locked`, `lockedReason` | Iets wat bestaat maar hier of nu niet te gebruiken is. |
| Teksttabel | alles wat de app zelf zegt | `copy` | Alle zinnen van de app op één plek, met 2055 teksten op de peildatum. |
| Beurt | niet zichtbaar | `turn` | Eén bericht van de gebruiker met alles wat de AI daarop doet en antwoordt. |
| Foutcode | niet zichtbaar | `code`, `errorCode` | Het woord waarmee de server zegt wat er misging, zoals `offline`. |
| Technische details | "Technical details" | `detail` | De uitklap met de tekst van de server of de engine. |

De vaste woorden van de app zelf (FR-122):

| Zaak | In de app | In deze docs | In code, adressen en op schijf |
|---|---|---|---|
| De app | "Bonzai" | BonzaiWork | `bonzaiwork` |
| Werken met de AI in één gesprek | "session" | sessie | `Chat`, `chatId`, `#/sessies` |
| Een opgenomen overleg | "meeting" | opname | `Recording`, `#/opnames` |
| De persoonlijke agent en zijn notities | "My agent" | My agent | `personal`, `persoonlijk_brein_*`, de map "Mijn agent" |
| Kennis van het team in een project | "team knowledge" | teamkennis | `_gedeeld/`, `kind: "shared"` |
| Een werkwijze of commando | "skill" | skill | `skill`, `command` |
| De sleutel voor de modellen | "Bonzai Key" | Bonzai Key | `key` |
| Delen met het team | "Share with team", `/share` | delen | `share`, `/delen` |

De woorden in code en op schijf blijven bewust oud: ze hernoemen raakt opslag, adressen en de instructies van de AI
(V3-2).

Woorden met meer dan één betekenis:

- **gesprek** betekende eerst een sessie en later een opgenomen overleg. De app gebruikt het niet meer.
- **brein** is een oud woord voor de notities van My agent én voor teamkennis. Het staat nog in zinnen van de server.
- **detail** is in de app de tekst van de server onder "Technical details", en in een foutcode alles wat meekomt voor het
  logboek.
- **"AI service"** is in de app de engine ("The AI service is starting. The first time takes a moment.", "AI service ready"),
  maar in twee meldingen LiteLLM ("The AI service is not reachable. Try again later." en "the AI service is not reachable").
  Zie BG-28 en [litellm-en-keys](../litellm-en-keys/spec.md) §3.
- **status** kan de toestand van een sessie zijn (Running) of een vaste eigenschap ("Only you").

## 4. Doelen en wat er bewust niet is

- **D-1** Elk scherm ziet eruit en reageert als één product, ook in het donker.
- **D-2** De gebruiker ziet in één blik wat gekozen is, wat loopt, wat op hem wacht en wat misging.
- **D-3** Een fout blijft staan tot de gebruiker haar gezien heeft, en zegt wat hij kan doen.
- **D-4** Alles is te bedienen met een toetsenbord en te volgen met een schermlezer.
- **D-5** De gebruiker leest gewone woorden, en voor elke zaak steeds hetzelfde woord.
- **D-6** Een tekstschrijver kan elke zin van de app als geheel aanpassen zonder een scherm te openen in de code.
- **D-7** Een nieuwe versie van het ontwerp is over te nemen zonder de export met de hand te wijzigen.

Bewust niet gebouwd:

- **Geen vertaling en geen taalkeuze.** De app is alleen Engels (V3-2). In Settings staat een rij "Language" op slot (OV-01).
- **Geen schakelaar voor het ontwerp of het donkere thema (V3-1).** De eigenaar koos één vervanging. Dit wijkt af van de
  regel in `AGENTS.md` dat zichtbaar gedrag achter een schakelaar hoort.
- **De bundel uit de export niet laden (V3-6).** Zie §2, punt 2.
- **Geen pagina "Design system" in de app (V3-4).** Die hoort bij het prototype. Verdere reden niet vastgelegd.
- **Geen rode knop.** Het ontwerp heeft er geen. De knop die iets onomkeerbaars bevestigt is rustig, zodat "Cancel" de
  zwaarste is.
- **Geen fouten in een toast.** Een rode toast is overwogen en niet gekozen: hij verdwijnt nog steeds.
- **Niet elke fout bij haar knop.** Een menu dat sluit heeft geen plek voor een fout. Daarvoor is de melding bovenaan.
- **Geen eigen vensterknoppen (V3-15).** Het systeem tekent ze.
- **Geen telefoonweergave (V3-11).** Die komt later, met een eigen ontwerp. Er zijn wel maten voor aanraakschermen.
- **Geen losse kleurkeuze.** Een projectkleur is één van negen vaste kleuren.
- **Geen kleiner lettertype tijdens het schrijven (V3-13).** Het ontwerp gebruikt 15,5px tijdens en 16px na het schrijven;
  dan verspringt het antwoord aan het eind.

## 5. Wie ermee te maken heeft

| Rol | Doet | Heeft hiermee te maken |
|---|---|---|
| Gebruiker | Werkt in de app | Ziet het uiterlijk, leest de teksten, kiest een thema, krijgt meldingen |
| Gebruiker met toetsenbord, schermlezer of minder beweging | Werkt zonder muis of zonder animatie | Is afhankelijk van focus, namen, vorm naast kleur en stilstaande toestanden |
| Beheerder | Geeft sleutels en toegang | Wordt in foutzinnen genoemd als degene die kan helpen; stelt hier zelf niets in |
| Tekstschrijver | Past zinnen aan | Werkt in de teksttabel; een wijziging komt mee met een nieuwe versie van de app |
| Ontwerper | Werkt aan het ontwerpsysteem | Levert een nieuwe export; correcties staan in `ui-v3.md` |
| Bouwer | Maakt schermen | Gebruikt de onderdelen en kiest voor elke fout een plek |
| Reviewer | Beoordeelt beelden en teksten | Wijzigt niets; zie [ontwikkelproces](../ontwikkelproces/spec.md) |
| De AI | Doet het werk en praat met de gebruiker | Krijgt Nederlandse zinnen en regels van de server |
| De eigenaar | Beslist | Beslist over woorden, uitzonderingen en de open vragen in §14 |

## 6. Gebruikersverhalen en acceptatiescenario's

P1 betekent: zonder dit is de app niet te gebruiken of niet te vertrouwen. P2: duidelijk slechter zonder. P3: gemak of
onderhoud.

### US-1 Weten waar ik ben (P1)

Als gebruiker wil ik op elke pagina op dezelfde plek zien waar ik ben en wat ik er kan doen.

**Waarom P1.** Zonder vaste kop springt het scherm bij elke wissel en mist een schermlezer elk houvast.
**Los te toetsen.** Open Projects, een project en My agent, en kijk naar de balk, de titel en de venstertitel.

1. **Gegeven** de pagina Projects, **wanneer** ze opent, **dan** staat bovenaan een balk van 52px met waar ik ben en de
   acties, en daaronder de titel in 30px.
2. **Gegeven** een lange pagina, **wanneer** ik scroll, **dan** blijft de balk staan en schuift de titel weg.
3. **Gegeven** een project, **wanneer** ik het open, **dan** staat er "Projects / \<naam>", met de projectwisselaar op de
   naam en het icoon van het project vóór de titel. Bij een ander tabblad van het project verspringt dat niet.
4. **Gegeven** My agent, **wanneer** ik het open, **dan** staat er geen kruimel "Projects", want My agent staat niet in
   die lijst. Een knop gaat naar de andere pagina van My agent: "Preferences and skills" of "Sessions and files".
5. **Gegeven** een pagina met een titel, **wanneer** ze opent, **dan** heet het venster "\<titel> · Bonzai".
6. **Gegeven** een titel die langer is dan het venster breed is, **wanneer** ze opent, **dan** breekt hij af naar een
   volgende regel en wordt hij niet afgekapt.
7. **Gegeven** Routines binnen een project, **wanneer** ik dat tabblad open, **dan** staat er geen tweede titel: de
   knoppen van die pagina staan in de kop van het project.

### US-2 Een fout zien en oplossen (P1)

Als gebruiker wil ik zien wat er misging, waar, en wat ik kan doen.

**Waarom P1.** Een fout die verdwijnt of alleen een code toont, laat een niet-technische gebruiker achter zonder uitweg.
**Los te toetsen.** Laat een actie in een formulier mislukken en laat daarna een actie uit een menu mislukken.

1. **Gegeven** een formulier, **wanneer** het versturen mislukt, **dan** blijft het open met mijn invoer en staat de zin
   bij het veld of in het formulier, en leest een schermlezer hem meteen voor.
2. **Gegeven** een actie uit een menu dat al dicht is, **wanneer** ze mislukt, **dan** staat er bovenaan de werkplek een
   melding met de zin en, als die er is, een knop met de oplossing. Ze blijft staan.
3. **Gegeven** zo'n melding, **wanneer** ik op de oplossing klik, **dan** gaat de melding weg en gebeurt de actie.
4. **Gegeven** zo'n melding, **wanneer** er een nieuwe fout komt, **dan** vervangt die de oude. Er staat er nooit meer dan
   één.
5. **Gegeven** een melding die langer dan twee seconden staat, **wanneer** ik naar een andere pagina ga, **dan** verdwijnt
   ze. Een melding die jonger is, gaat mee: die hoort bij de stap naar die pagina.
6. **Gegeven** iets wat hier niet kan, zoals delen zonder mijn naam **[VLAG UIT]** (`bonzaiworkTeamKnowledge`),
   **wanneer** ik het probeer, **dan** is de melding neutraal met een slot, niet rood, met de weg om het op te lossen.
7. **Gegeven** een onverwachte fout terwijl de app draait, **wanneer** ze gebeurt, **dan** lees ik "Something went
   wrong. Try again." en geen technische foutmelding. Kan de app niet starten, dan is dat anders (RG-22).
8. **Gegeven** een server die geen antwoord geeft, **wanneer** ik iets doe, **dan** lees ik "The local server is not
   reachable. Check that Bonzai is still running." Die zin komt ook bij sommige fouten van de app zelf (BG-25).
### US-3 Zien dat iets gelukt is (P2)

Als gebruiker wil ik een korte bevestiging en, waar het kan, de weg terug.

**Waarom P2.** Zonder bevestiging twijfelt de gebruiker, maar het werk is wel gedaan.
**Los te toetsen.** Voer een handeling met en een zonder "Undo" uit.

1. **Gegeven** een gelukte handeling, **wanneer** ze klaar is, **dan** verschijnt onder de kop een pil met de woorden van
   de knop, in de omgekeerde kleur van het thema (donker in licht, licht in donker). Hij verdwijnt na 3,5 seconden.
2. **Gegeven** een handeling die terug te draaien is, **wanneer** ze klaar is, **dan** staat "Undo" in de pil en blijft
   hij zes seconden.
3. **Gegeven** vier bevestigingen kort na elkaar, **wanneer** ze verschijnen, **dan** staan er hoogstens drie tegelijk.
4. **Gegeven** een mislukte handeling, **wanneer** ze mislukt, **dan** verschijnt er geen toast maar een fout volgens
   US-2. Twee plekken wijken hiervan af (BG-01, BG-22).
### US-4 Iets onomkeerbaars bewust doen (P1)

Als gebruiker wil ik dat de app alleen vraagt "weet je het zeker" als ik iets niet terug kan halen of het naar buiten gaat.

**Waarom P1.** Een vraag te veel wordt weggeklikt; een vraag te weinig kost gegevens.
**Los te toetsen.** Verwijder iets definitief en kies "Cancel"; doe het daarna opnieuw en bevestig.

1. **Gegeven** een handeling die niet terug kan, **wanneer** ik haar kies, **dan** vraagt een kleine dialoog om
   bevestiging, met "Cancel" als zwaarste knop en de bevestiging rustig ernaast.
2. **Gegeven** die dialoog, **wanneer** ik esc druk of "Cancel" kies, **dan** gebeurt er niets en staat de focus weer op
   de knop waar ik begon. Klik ik ernaast, dan blijft hij staan (FR-064).
3. **Gegeven** die dialoog voor een project (vanaf de pagina Projects) of een sessie, of voor de geschiedenis van het team
   of het weghalen van teamkennis uit een project **[VLAG UIT]** (`bonzaiworkTeamKnowledge`), **wanneer** de handeling
   bezig is, **dan** is de bevestiging uitgeschakeld, zodat ik niet twee keer klik. In de andere schermen, ook bij het
   verwijderen van een project in de projectinstellingen, sluit de dialoog al bij de klik.
4. **Gegeven** een handeling die terug kan, **wanneer** ik haar kies, **dan** gebeurt ze meteen, met "Undo" in de
   bevestiging waar dat kan. Eén uitzondering: "Undo" op een wijziging van de AI vraagt het eerst, want alles wat daarna
   kwam gaat mee terug (FR-067).
### US-5 Werken met toetsenbord en schermlezer (P1)

Als gebruiker zonder muis wil ik alles kunnen bereiken en horen.

**Waarom P1.** Zonder dit kan een deel van de gebruikers de app niet gebruiken.
**Los te toetsen.** Loop met Tab, pijltjes, Enter en esc door een pagina, een dialoog, een menu en een kaart. **[NIET
GEMETEN]** met een echte schermlezer.

1. **Gegeven** een pagina, **wanneer** ik met Tab loop, **dan** heeft wat de focus heeft een zichtbare blauwe rand.
2. **Gegeven** een open dialoog, **wanneer** ik Tab blijf drukken, **dan** blijft de focus in de dialoog. Esc sluit hem en
   geeft de focus terug.
3. **Gegeven** een groep keuzes, **wanneer** ik Tab druk, **dan** is de groep één stop. De pijltjes wisselen de keuze.
4. **Gegeven** tabbladen die een eigen adres hebben, **wanneer** ik met de pijltjes langs ze loop, **dan** wisselt de
   pagina pas bij Enter of een klik.
5. **Gegeven** een nieuwe pagina, **wanneer** de focus nergens meer staat, **dan** gaat ze naar de titel. Zette ik de
   focus zelf ergens, dan blijft ze daar.
6. **Gegeven** een kaart die een besluit vraagt en de focus heeft, **wanneer** ik Enter, esc of een cijfer druk, **dan**
   geldt de toets voor die kaart. Staat de focus in een tekstveld of op een knop, link of keuzelijst in de kaart, dan
   houdt die zijn eigen toetsen (FR-095).
7. **Gegeven** een kaart die de focus kreeg doordat ik de vorige beantwoordde, **wanneer** ik nog Enter ingedrukt houd,
   **dan** beantwoordt dat de nieuwe kaart niet.
8. **Gegeven** die kaart, **wanneer** ik esc druk zonder haar aan te raken, **dan** weigert dat niets, tenzij esc daar
   niets kan verliezen.
9. **Gegeven** een knop met alleen een icoon, **wanneer** een schermlezer hem leest, **dan** hoort de gebruiker een naam.

### US-6 De stand zien zonder op kleur te vertrouwen (P1)

Als gebruiker wil ik zien wat loopt, wacht, klaar is of mislukte, ook als ik kleuren slecht zie.

**Waarom P1.** De app voert werk uit terwijl de gebruiker iets anders doet; de stand is de belangrijkste informatie.
**Los te toetsen.** Bekijk de lijst van sessies in zwart-wit.

1. **Gegeven** een sessie die loopt, **wanneer** ik de lijst bekijk, **dan** draait er een boog en is het woord "Running".
2. **Gegeven** een sessie die een antwoord van mij nodig heeft, **wanneer** ik de lijst bekijk, **dan** staat er een
   uitroepteken in een cirkel en is het woord "Waiting for you".
3. **Gegeven** een sessie die klaar is terwijl ik elders was, **wanneer** ik de zijbalk of de tabbladen bekijk, **dan**
   staat er een vinkje in een cirkel ("Done") tot ik haar open. De pagina's Sessions en New session tonen dat vinkje
   niet.
4. **Gegeven** een mislukte sessie die ook nog loopt of wacht, **wanneer** ik de lijst bekijk, **dan** zie ik de driehoek
   van "Failed": de ernstigste stand gaat voor.
5. **Gegeven** een sessie waar niets mee is, **wanneer** ik de lijst bekijk, **dan** staat er een stil teken, zonder woord.

### US-7 Licht of donker kiezen (P2)

Als gebruiker wil ik een licht of donker scherm, of het systeem volgen.

**Waarom P2.** Het is comfort, geen voorwaarde. Voor wie last heeft van fel licht is het meer dan dat.
**Los te toetsen.** Kies "Dark", sluit de app en open haar opnieuw.

1. **Gegeven** een nieuwe installatie, **wanneer** de app opent, **dan** volgt ze het systeem ("System").
2. **Gegeven** Settings › Appearance, **wanneer** ik "Dark" kies, **dan** is de app meteen donker en na een herstart nog
   steeds, zonder lichte flits bij het openen.
3. **Gegeven** "System", **wanneer** het systeem van licht naar donker gaat, **dan** gaat de app mee zonder herladen. Bij
   een vaste keuze verandert er niets.
4. **Gegeven** het opdrachtenpalet, **wanneer** ik "Switch theme" kies, **dan** wisselt het zichtbare thema en is dat
   vanaf dan mijn vaste keuze.

### US-8 Weten waarom iets op slot staat (P1)

Als gebruiker wil ik zien dat iets bestaat en waarom ik het nu niet kan gebruiken.

**Waarom P1.** Een knop die ontbreekt of zonder uitleg grijs is, leest als een fout.
**Los te toetsen.** Zoek een knop, een pil en een menuregel die uit staan, en lees de reden.

1. **Gegeven** een knop op slot, **wanneer** ik er met de muis op ga staan, **dan** lees ik de reden; een schermlezer
   leest haar als beschrijving voor. Op een aanraakscherm is de reden niet te zien (BG-24).
2. **Gegeven** een keuze op slot, **wanneer** ik erop klik, **dan** verandert er niets en blijft het slot staan.
3. **Gegeven** een menuregel die niet kan, **wanneer** ik het menu open, **dan** staat de reden leesbaar onder de regel;
   alleen de naam van de regel is lichter.

### US-9 Een waarde of een sleutel invullen (P1)

Als gebruiker wil ik weten wat ik moet invullen, wat er mis is, en dat mijn sleutel niet rondslingert.

**Waarom P1.** Zonder sleutel werkt de app niet, en een gelekte sleutel kost geld.
**Los te toetsen.** Hernoem iets met een ongeldige naam; vul daarna een Bonzai Key in.

1. **Gegeven** een veld met uitleg, **wanneer** de invoer fout is, **dan** staat de fout op de plek van de uitleg, nooit
   allebei.
2. **Gegeven** een dialoog voor één waarde, **wanneer** hij opent, **dan** is de huidige waarde geselecteerd. Enter
   bewaart. Is het veld leeg, dan is de knop uit.
3. **Gegeven** het sleutelveld, **wanneer** ik een sleutel plak, **dan** zie ik puntjes. Met "Show Bonzai Key" zie ik de
   sleutel en met "Hide Bonzai Key" verdwijnt hij weer.
4. **Gegeven** het sleutelveld, **wanneer** ik verstuur, **dan** is het veld daarna leeg. Is de sleutel afgekeurd, dan
   moet ik hem opnieuw plakken.

### US-10 Werken in een smal venster of op een aanraakscherm (P2)

Als gebruiker wil ik dat de app bruikbaar blijft als er weinig ruimte is of als ik mijn vinger gebruik.

**Waarom P2.** De app is voor de desktop gemaakt; een telefoonweergave volgt later (V3-11).
**Los te toetsen.** Maak het venster 900px en 600px breed en open een dialoog, een menu en een formulier.

1. **Gegeven** een venster smaller dan 920px, **wanneer** ik kijk, **dan** staat de zijbalk niet in beeld en opent een
   menuknop haar als paneel.
2. **Gegeven** telefoonbreedte, **wanneer** ik een gewone dialoog open, **dan** komt hij van onderen, over de hele
   breedte, met de knoppen gestapeld en de hoofdknop bovenaan. Een bevestiging blijft in het midden staan, met de
   bevestiging boven "Cancel".
3. **Gegeven** een aanraakscherm, **wanneer** ik een gewone knop wil raken, **dan** is hij minstens 44px hoog. De
   knoppen in een toast, in de foutmelding bovenaan en op een codeblok zijn kleiner (BG-23).
4. **Gegeven** een aanraakscherm, **wanneer** ik een kaart zie, **dan** staan er geen toetsen op zoals esc, want die heb
   ik niet.
5. **Gegeven** telefoonbreedte, **wanneer** ik een veld aanraak, **dan** zoomt de browser niet in.

### US-11 Rust op het scherm (P2)

Als gebruiker die gevoelig is voor beweging wil ik een stil scherm zonder dat ik informatie mis.

**Waarom P2.** Het raakt een deel van de gebruikers, maar die kunnen er anders ziek van worden.
**Los te toetsen.** Zet minder beweging aan in het systeem en laat een sessie lopen.

1. **Gegeven** minder beweging in het systeem, **wanneer** een sessie loopt, **dan** staat het teken stil en vol
   zichtbaar, met het woord ernaast.
2. **Gegeven** minder beweging, **wanneer** een dialoog opent of de app naar een plek scrolt, **dan** gebeurt dat direct.

### US-12 Een antwoord lezen en overnemen (P1)

Als gebruiker wil ik een antwoord met koppen, lijsten, tabellen en code goed kunnen lezen en code kunnen kopiëren.

**Waarom P1.** Antwoorden lezen is het hoofdwerk in de app.
**Los te toetsen.** Laat de AI een antwoord met een tabel, een link en een codeblok schrijven.

1. **Gegeven** een antwoord dat geschreven wordt, **wanneer** het klaar is, **dan** verspringt de tekst niet: hij was al
   16px.
2. **Gegeven** een halve tabel of een open codeblok tijdens het schrijven, **wanneer** ik kijk, **dan** staat er
   opgemaakte tekst en geen losse opmaaktekens.
3. **Gegeven** een codeblok in een klaar antwoord, **wanneer** ik de knop rechtsboven kies, **dan** staat de code op het
   klembord en zie ik 1,5 seconde een vinkje. Een schermlezer hoort "Copied".
4. **Gegeven** een antwoord met een formulier, een afbeelding of een ingebedde pagina, **wanneer** het in beeld komt,
   **dan** is dat weggelaten.
5. **Gegeven** een link naar een Markdownbestand van het project, **wanneer** ik klik, **dan** opent het naast het
   antwoord. Een link met `javascript:` doet niets.
### US-13 Een weblink of map openen (P2)

Als gebruiker wil ik een link in mijn eigen browser en een map in mijn eigen bestandsbeheerder openen.

**Waarom P2.** Er is een omweg: de link of het pad kopiëren.
**Los te toetsen.** Klik in de desktop-app op een weblink en op de mapknop naast een pad.

1. **Gegeven** een weblink, **wanneer** ik klik, **dan** opent hij in de browser van het systeem.
2. **Gegeven** een browser die niet opent, **wanneer** ik klik, **dan** lees ik "The link did not open in your browser.
   Try again."
3. **Gegeven** een pad in de desktop-app, **wanneer** ik de mapknop kies, **dan** opent die map. De knop heet "Open in
   Finder", "Open in Explorer" of "Open in file manager".
4. **Gegeven** een map die weg is, **wanneer** ik de knop kies, **dan** lees ik "This folder did not open. Check whether
   it still exists."
5. **Gegeven** de demo in een browser, **wanneer** ik een pad zie, **dan** is er geen mapknop.

### US-14 Gewone woorden, en steeds dezelfde (P1)

Als gebruiker wil ik lezen wat er gebeurt in woorden die ik ken.

**Waarom P1.** Een gebruiker die niet weet dat twee woorden hetzelfde betekenen, zoekt naar iets wat niet bestaat.
**Los te toetsen.** Loop de schermen langs met de tabel in §3 ernaast.

1. **Gegeven** een scherm van de app, **wanneer** ik lees wat de app zelf zegt, **dan** is dat Engels, zonder de naam van
   de leverancier, zonder "workspace" en zonder "MCP".
2. **Gegeven** een handeling, **wanneer** ik haar knop, dialoog en bevestiging lees, **dan** heet ze overal gelijk. Er
   zijn uitzonderingen (BG-06).
3. **Gegeven** een sessie, een notitie of een taak met Nederlandse tekst, **wanneer** ik haar bekijk, **dan** is die tekst
   niet vertaald.
4. **Gegeven** het project My agent, **wanneer** het in een lijst staat, **dan** heet het "My agent", ook al heet de map
   op schijf "Mijn agent".
5. **Gegeven** een aantal, **wanneer** de app het in een zin noemt, **dan** kloppen enkelvoud en meervoud.

### US-15 Een fout van de server begrijpen (P1)

Als gebruiker wil ik bij elke fout van de server een zin die ik snap, en wie wil kan de techniek erbij lezen.

**Waarom P1.** De server spreekt in codes en Nederlandse zinnen; zonder vertaling ziet de gebruiker die door elkaar.
**Los te toetsen.** Laat de server een bekende en een onbekende code geven.

1. **Gegeven** een code die de app kent, **wanneer** ze binnenkomt, **dan** toont de app haar eigen Engelse zin, gelijk in
   de app en in de demo.
2. **Gegeven** teamkennis die gestopt is **[VLAG UIT]** (`bonzaiworkTeamKnowledge`), **wanneer** ik de uitklap
   "Technical details" open, **dan** staat daar de zin van de server, als die anders luidt.
3. **Gegeven** een code die de app niet kent, **wanneer** de server er een zin voor de gebruiker bij geeft, **dan** toont
   de app die zin. Hij is Nederlands (BG-03).
4. **Gegeven** een code zonder zin aan beide kanten, **wanneer** ze binnenkomt, **dan** lees ik "The local server refused
   this request (error 409)." met het echte nummer.
5. **Gegeven** een mislukte handeling in de lijst van het team **[VLAG UIT]** (`bonzaiworkTeamKnowledge`), **wanneer**
   ik de fout lees, **dan** staat vooraan wat er niet gebeurde: "Not shared: …" of "Not checked off: …".
6. **Gegeven** een fout die ik niet kan oplossen door opnieuw te proberen, **wanneer** ik haar lees, **dan** staat er geen
   "Retry".

### US-16 Volgen wat de AI doet (P2)

Als gebruiker wil ik in gewone zinnen zien welke stappen de AI zet.

**Waarom P2.** Het antwoord is ook zonder de stappen bruikbaar; het vertrouwen wordt er minder van.
**Los te toetsen.** Laat de AI een bestand lezen, op het web zoeken en een connectie gebruiken.

1. **Gegeven** een stap die loopt, **wanneer** ik kijk, **dan** staat er "Reading \<bestand>". Is hij klaar, dan staat er
   "Read \<bestand>".
2. **Gegeven** een persoonlijke connectie **[VLAG UIT]** (`bonzaiworkPersonalConnections`), **wanneer** de AI
   haar gebruikt, **dan** lees ik de naam die ik gaf, zonder technisch voorvoegsel.
3. **Gegeven** een stap die ik stopte of weigerde, **wanneer** ik hem zie, **dan** is hij niet rood: het was mijn besluit.
4. **Gegeven** een stap die mislukte omdat een bestand weg is, **wanneer** ik hem zie, **dan** staat er "Check whether the
   file still exists".
5. **Gegeven** een stap zonder zichtbaar werk, zoals het bijhouden van de eigen takenlijst van de AI, **wanneer** hij
   loopt, **dan** staat hij niet in de lijst.

### US-17 Tijden en getallen lezen, en zoeken (P2)

Als gebruiker wil ik tijden en getallen in één vorm zien en iets vinden zonder op accenten te letten.

**Waarom P2.** Een afwijkende vorm is slordig, geen blokkade.
**Los te toetsen.** Vergelijk de tijden in de lijst van sessies, een routine en het verbruik.

1. **Gegeven** iets van vijf minuten geleden, **wanneer** ik het zie, **dan** staat er "5 minutes ago". Is het een week of
   langer geleden, dan staat er een datum: "12 Oct".
2. **Gegeven** een afspraak morgen, **wanneer** ik haar zie, **dan** staat er "tomorrow 14:30".
3. **Gegeven** 12.345 tokens, **wanneer** ik het verbruik zie, **dan** staat er "12.3k" of "12.3K" (FR-154).
4. **Gegeven** een project "Financiën", **wanneer** ik "financien" zoek, **dan** vind ik het.
5. **Gegeven** een routine in een andere tijdzone dan mijn computer, **wanneer** ik het schema lees, **dan** staat de
   tijdzone erbij. Anders niet.

### US-18 De AI zegt wat ik wel kan doen (P2)

Als gebruiker wil ik dat de AI me verder helpt als iets niet mag of niet lukt.

**Waarom P2.** Zonder duidelijke zin aan de AI verzint zij een uitleg of blijft ze proberen.
**Los te toetsen.** Vraag de AI iets te delen in een project zonder teamkennis (met `bonzaiworkTeamKnowledge` aan).

1. **Gegeven** een hulpmiddel dat weigert, **wanneer** de AI het gebruikt, **dan** krijgt ze een Nederlandse zin met wat
   er mis is en wat ze dan moet doen.
2. **Gegeven** een voorstel om te delen **[VLAG UIT]** (`bonzaiworkTeamKnowledge`), **wanneer** de kaart bij de
   gebruiker staat, **dan** krijgt de AI de opdracht te stoppen en niet te zeggen dat het gedeeld is.
3. **Gegeven** een gewone installatie, met `bonzaiworkTeamKnowledge` uit, **wanneer** een sessie begint, **dan** noemen
   de vaste regels en de hulpmiddelen voor taken geen team. Met de schakelaar aan **[VLAG UIT]** noemen ze het wel.
4. **Gegeven** een weigering om een sleutel in een pad, **wanneer** de AI haar leest, **dan** staat de sleutel zelf er
   niet in.

### US-19 Een zin van de app aanpassen (P2)

Als tekstschrijver wil ik een zin veranderen zonder een scherm te moeten bouwen.

**Waarom P2.** De app werkt ook met een minder goede zin, maar er staan er nog die niet kloppen (BG-05).
**Los te toetsen.** Verander één zin in de teksttabel, maak de app en bekijk het scherm.

1. **Gegeven** een zin in de teksttabel, **wanneer** ik hem aanpas, **dan** verandert hij overal waar de app hem gebruikt.
2. **Gegeven** het woord "team knowledge", **wanneer** ik het op zijn ene plek verander, **dan** volgen de zinnen die
   dat ene woord gebruiken. Een paar zinnen schrijven het zelf en volgen niet (BG-26).
3. **Gegeven** een nieuwe tekst met het woord "MCP", **wanneer** de tests draaien, **dan** falen ze.
4. **Gegeven** een nieuwe foutcode zonder zin in een groep waar elke code een zin moet hebben, **wanneer** de app gebouwd
   wordt, **dan** mislukt de typecontrole.

### US-20 Een nieuwe versie van het ontwerp overnemen (P3)

Als bouwer wil ik weten welke bron wint en wat de app zelf toevoegde.

**Waarom P3.** Het gebeurt zelden en raakt de gebruiker niet direct.
**Los te toetsen.** Vergelijk de waarden van de export met bijlage B.

1. **Gegeven** een nieuwe export, **wanneer** ik haar neerzet, **dan** hoef ik er niets in te wijzigen, behalve verzonnen
   namen in voorbeelden.
2. **Gegeven** een verschil tussen de waarden en het prototype, **wanneer** ik kies, **dan** wint de lijst met waarden.
3. **Gegeven** een waarde die in de export verandert, **wanneer** ik de app niet aanpas, **dan** meldt niets dat (BG-10).

## 7. Functionele eisen

### A. Welke bron geldt

- **FR-001** Bij een verschil over het uiterlijk geldt deze volgorde: de besluiten in `ui-v3.md`, dan `tokens.css` en de
  README van het ontwerpsysteem, dan de README van het onderdeel, en pas daarna de bundel en het prototype, die alleen
  naslag zijn (V3-1, V3-6).
- **FR-002** Wat het ontwerpsysteem niet regelt, volgt `DESIGN.md`: een slot met reden, bevestigen, tussenschermen en lege
  staten. De regels voor het uiterlijk in `DESIGN.md` (V) wijken, en de regels voor aankondigingen (I) gaan over een ander
  product (V3-1).
- **FR-003** De map van het ontwerpsysteem wordt niet met de hand gewijzigd, behalve verzonnen namen in voorbeelden.
  Correcties staan in `ui-v3.md` (V3-6: Claude Design wordt aan de map gekoppeld).
- **FR-004** De app laadt niets uit die map: geen bundel, geen opmaak en geen beeld (V3-6; zie §2).
- **FR-005** Een scherm of toestand zonder ontwerp gebruikt dezelfde onderdelen en waarden als de rest (V3-4, V3-12).
- **FR-006** De app noemt zichzelf overal "Bonzai", met de bonsai op een blauw vlak als merkteken. Technische namen
  blijven `bonzaiwork` (V3-14: zo raakt niemand gegevens kwijt).

### B. Kleur en thema

- **FR-007** De app gebruikt de lichte kleurwaarden van het ontwerpsysteem onder dezelfde namen, op de twee afwijkingen in
  K6 na (V3-6). Alle waarden staan in bijlage B.
- **FR-008** Blauw staat alleen op wat gekozen is, wat loopt, de focusrand en de ene hoofdknop, en op vier kleine
  plekken: het label "Recommended", de kicker van een vraag, de soort van een bestand en de streep van een citaat in het
  documentpaneel (DS; V3 "Links en tags").
- **FR-009** Klaar is groen, wachten is amber, mislukt is rood. Elke status heeft daarnaast een eigen vorm of een woord
  (DESIGN V2: kleur alleen is voor een deel van de gebruikers onzichtbaar).
- **FR-010** Een kaart staat nooit rechtstreeks op de shell, en een antwoord van de AI staat op de werkplek zonder kaart
  (DS). Eén uitzondering op de eerste helft: het witte vlak van het welkomscherm staat zelf op de shell, met de hoeken van
  het venster en de schaduw van een kaart. Het neemt daar de plaats van de werkplek in
  ([onboarding](../onboarding/spec.md)) (`code`).
- **FR-011** Drie dingen hebben een vast eigen vlak: de vraag van de gebruiker, tekst om te kopiëren, en een
  toestemming. Een citaat krijgt geen vulling; alleen in het documentpaneel staat het op een wit vlak (DS).
- **FR-012** Groene tekst op een groene tint gebruikt een donkerder groen (V3-13: het groen van het ontwerp haalde maar
  4,1:1 en is te licht).
- **FR-013** De gebruiker kiest in Settings › Appearance tussen "System", "Light" en "Dark". Zonder keuze, of met een
  onbekende bewaarde waarde, geldt "System" (V3-10; `code`).
- **FR-014** De themakeuze geldt per apparaat en blijft na een herstart (`code`). Ze gaat niet mee naar een ander apparaat.
- **FR-015** Het thema staat vast vóór er iets in beeld komt, zodat er geen flits is (`code`). Is de opslag van het
  apparaat niet te lezen, dan is het eerste beeld licht.
- **FR-016** Bij "System" volgt de app een wijziging van het systeem direct. Bij een vaste keuze niet (V3-10).
- **FR-017** "Switch theme" in het opdrachtenpalet keert het zichtbare thema om en maakt daar een vaste keuze van (`code`).
- **FR-018** Het donkere thema gebruikt dezelfde rollen als het lichte. Alleen blauw is gesplitst: licht blauw (`#a3a3ff`)
  voor tekst, iconen en de focusrand, en verzadigd blauw (`#4a4aff`) voor een vulling (V3-10: het blauw van het ontwerp is
  op donker te donker voor tekst).
- **FR-019** Een project heeft één van negen kleuren: "Jade", "Gray", "Blue", "Violet", "Amber", "Orange", "Red", "Pink"
  of "Cyan". De app bewaart een vast woord en geen kleurcode, zodat de kleur in beide thema's klopt: `jade`, `sage`
  (voor "Gray"), `blue`, `violet`, `amber`, `orange`, `tomato` (voor "Red"), `pink` en `cyan` (`code`).

### C. Letters en maten

- **FR-020** De app gebruikt één lettertype, Manrope, dat met de app meekomt. Ontbreekt het, dan geldt het lettertype van
  het systeem. Code en paden staan in een lettertype met vaste breedte (DS).
- **FR-021** Tekstgroottes komen uit de vaste typeschaal in bijlage C. Gewone tekst is 13px met gewicht 500 en
  regelhoogte 1,5 (DS; V3 "Tokens (stap 1)"; de gewone tekst: `code`).
- **FR-022** Een antwoord van de AI is 16px met regelhoogte 1,7, ook terwijl het geschreven wordt (V3-13: anders
  verspringt de tekst aan het eind).
- **FR-023** Een kicker is in gewone letters geschreven en wordt pas in beeld in hoofdletters gezet (`code`).
- **FR-024** Tijden en getallen die onder elkaar staan, hebben cijfers van gelijke breedte (DS).
- **FR-025** De vaste maten van venster, kop, kolommen, knoppen, velden en hoeken staan in bijlage D en zijn overal
  gelijk (DS; `code`).
- **FR-026** De leeskolom van een sessie is 720px, 780px vanaf 900px en 840px vanaf 1120px. Hij volgt de breedte van de
  kolom van de sessie en niet die van het venster (V3 "Het gesprek": met een open zijpaneel is het venster geen goede maat).
- **FR-027** De werkplek is wit met hoeken van 16px en 12px ruimte rechts en onder, en links als de zijbalk dicht is. Op
  telefoonbreedte loopt ze van rand tot rand (de hoeken: DS; de rest: `code`).
- **FR-028** Vanaf 920px staat de zijbalk als kolom in beeld; daaronder opent een menuknop haar als paneel (V3-11).
- **FR-029** De app tekent nergens vensterknoppen. Ze houdt op macOS links 84px vrij en op Windows en Linux rechts 148px
  (V3-15). Op Windows en Linux **[NIET GEMETEN]**.

### D. Beweging

- **FR-030** Levende tekens hebben een vast ritme: een stip pulseert in 1,3 s, de cursor knippert in 0,9 s, de boog draait
  rond in 950 ms en de glans over de lopende stap duurt 1,8 s (DS).
- **FR-031** Een dialoog opent in 240 ms, een bevestiging in 150 ms, een menu en een keuzelijst in 180 ms, een zijpaneel
  in 200 ms. Sluiten duurt hoogstens 150 ms (`code`).
- **FR-032** Een knop wordt iets kleiner bij indrukken. Alleen de hoofdknop komt bij aanwijzen 1px omhoog (DS).
- **FR-033** Vraagt het systeem om minder beweging, dan duurt elke beweging 1 ms en herhaalt er niets. Stip, cursor en
  boog staan stil en vol zichtbaar, en de glans is gewone gedempte tekst (DESIGN V6: het woord ernaast draagt de
  toestand).
- **FR-034** Scrollen door de app zelf gaat vloeiend, en bij minder beweging direct (`code`).
- **FR-035** De app scrolt alleen het gebied waar het om gaat, nooit het hele venster (`code`: in een laag venster schoven
  de kop en de tabs anders voorgoed uit beeld).

### E. De kop van een pagina

- **FR-036** Elke pagina begint met een balk van 52px over de hele werkplek, met links waar je bent en rechts de acties.
  De balk blijft staan bij het scrollen (`kop-van-elke-pagina`). Twee plekken wijken af: BG-07.
- **FR-037** Onder de balk staat de titel in 30px. Een lange titel breekt af en wordt niet afgekapt (`code`).
- **FR-038** De titel en de inhoud van elke pagina staan in een kolom van hoogstens 64rem, zodat titels overal op dezelfde
  plek beginnen (`code`).
- **FR-039** De titel van het venster is "\<titel> · Bonzai", of "Bonzai" als de pagina geen titel in tekst heeft (`code`:
  een schermlezer hoort zo waar hij is).
- **FR-040** Een kruimel is gedempte tekst zonder onderstreping die bij aanwijzen vol wordt. De huidige plek is voor een
  schermlezer als zodanig aangegeven (V3 "Links en tags").
- **FR-041** Een project toont "Projects / \<naam>", met de projectwisselaar op de naam en het icoon van 40px vóór de
  titel, op elk tabblad gelijk (`kop-van-elke-pagina`: zo verspringt er niets).
- **FR-042** My agent heeft geen kruimel "Projects" en wel een knop naar zijn andere pagina: "Preferences and skills" of
  "Sessions and files" (`kop-van-elke-pagina`; besluit C5 van fase 7).
- **FR-043** Een pagina die binnen een tabblad van een project staat, heeft geen eigen titel. Haar knoppen staan naast
  de tabbladen van het project (`code`).
- **FR-044** Staat de focus na een paginawissel nergens meer, dan gaat ze naar de titel, zonder zichtbare rand. Focus die
  de gebruiker zelf zette, blijft staan. De eerste pagina na het starten verplaatst niets (`code`).

### F. Knoppen, links en slot

- **FR-045** Er zijn vijf soorten knoppen met een vaste betekenis: de hoofdknop (blauw, hoogstens één per kaart of
  scherm), de gewone knop, de rustige knop voor weigeren, overslaan, ongedaan maken en verwijderen, de kleine tekstknop
  voor bijvoorbeeld "Copy", en een tekstactie in een zin (DS; V3 "Knoppen").
- **FR-046** Er is geen rode knop. De rustige knop wordt pas rood bij aanwijzen (V3 "Knoppen").
- **FR-047** Een knop is 34px of 28px hoog en een icoonknop 32px of 28px. Op een aanraakscherm is een knop 44px (DS;
  `code`). Een tekstactie in een zin houdt de hoogte van de zin.
- **FR-048** Onder een kaart staat de hoofdknop vooraan, dan de gewone, dan de rustige. In een dialoog staan de knoppen
  rechts met de hoofdknop als laatste (`code`).
- **FR-049** Elke knop met alleen een icoon heeft een naam voor schermlezers (DS; `code`).
- **FR-050** Een tekstlink is neutraal en onderstreept, ook in een antwoord van de AI. Hij is nooit blauw (FR-008; V3
  "Links en tags"). Twee soorten links hebben niet altijd een streep: een kruimel (FR-040) heeft er geen, en een weblink
  op een kaart van For you krijgt hem pas bij aanwijzen (`code`; reden niet vastgelegd).
- **FR-051** Een knop die nu niet kan maar later wel, blijft op zijn plek, met een slot in plaats van zijn icoon. De
  reden staat in de tooltip en in de beschrijving voor schermlezers (DESIGN P4: aanwezig met een slot is beter dan
  afwezig). De tooltip is er alleen op een apparaat met een muis; op een aanraakscherm ziet de gebruiker alleen het slot
  (BG-24).
- **FR-052** Een slot is neutraal en nooit rood (DESIGN C5: wat niet mag, is geen fout).
- **FR-053** Een weblink opent in de browser van het systeem (`code`: de desktop-app gaf een gewone link aan een
  browserpaneel dat BonzaiWork niet heeft, zodat er niets gebeurde). Zie ook
  [desktop-en-verpakking](../desktop-en-verpakking/spec.md).
- **FR-054** Opent de browser niet, dan meldt de app "The link did not open in your browser. Try again." Een adres dat
  geen webpagina is, wordt niet als link getoond (`code`).
- **FR-055** Naast een pad staat in de desktop-app een knop die de map opent: "Open in Finder", "Open in Explorer" of
  "Open in file manager". Kan de omgeving geen mappen openen, zoals de demo in een browser, dan is de knop er niet
  (`code`).
- **FR-056** Opent de map niet, dan meldt de app "This folder did not open. Check whether it still exists." (`code`).
- **FR-171** Een knop die even niet te gebruiken is, omdat de handeling loopt of de invoer nog niet compleet is, is voor
  45% zichtbaar. De hoofdknop krijgt in plaats daarvan een vlakke grijze vulling (DS voor de hoofdknop; `code`). Dit is
  iets anders dan een slot (FR-051): er staat geen reden bij.

### G. Velden

- **FR-057** Een veld heeft zijn naam erboven en eronder een fout óf een uitleg, nooit allebei: de fout vervangt de
  uitleg. Een veld dat leeg mag blijven, zegt "(optional)" (`code`).
- **FR-058** Een fout bij een veld wordt meteen voorgelezen en hoort voor een schermlezer bij het veld, als het scherm
  die koppeling doorgeeft (`code`).
- **FR-059** Een gewoon veld is 34px hoog, of 44px in een groot formulier; op een aanraakscherm 40 en 48px. Een
  keuzelijst in een formulier is op een aanraakscherm 44px. Het sleutelveld is in een groot formulier overal 44px. Op
  telefoonbreedte is de tekst 16px, zodat de browser niet inzoomt (`code`).
- **FR-060** De dialoog voor één waarde opent met de huidige waarde geselecteerd, haalt spaties aan het begin en eind
  weg, bewaart met Enter en laat geen lege waarde toe. Mislukt het bewaren, dan blijft hij open met de fout onder het
  veld (`code`).
- **FR-061** Het veld voor de Bonzai Key toont puntjes, met een knop "Show Bonzai Key" / "Hide Bonzai Key" (`code`).
- **FR-062** Na versturen is het sleutelveld leeg, en de sleutel komt nergens anders in de schermen terecht (`code`: zo
  lekt hij niet via hulpmiddelen of foutrapporten).
- **FR-063** Het sleutelveld zet automatisch invullen uit, vraagt twee wachtwoordbeheerders met hun eigen kenmerk
  ([plan.md](plan.md) §7.4) om het veld over te slaan, en heeft geen spellingcontrole (`code`).

### H. Dialogen, bevestigen en panelen

- **FR-064** Een dialoog dimt wat erachter ligt, ook boven een andere dialoog. De focus blijft erin, esc sluit hem, en
  de focus gaat terug naar waar ze was. Een gewone dialoog sluit ook bij klikken ernaast; een bevestiging niet, die
  sluit alleen met esc of een knop (`code`).
- **FR-065** Op een breed scherm staat een gewone dialoog gecentreerd met hoogstens 84% van de vensterhoogte. Op
  telefoonbreedte komt hij van onderen, met de knoppen gestapeld en de hoofdknop bovenaan. Een bevestiging staat op elke
  breedte in het midden, hoogstens 24rem breed met 1rem ruimte links en rechts en hoeken van 18px. Ze heeft geen
  grootste hoogte en scrolt niet; op telefoonbreedte staat de bevestiging boven "Cancel" (`code`).
- **FR-066** Staat in een groot formulier meer inhoud onder de rand, dan vervaagt die rand en verschijnt er een lijn boven
  de knoppen (`code`: schuifbalken zijn vaak onzichtbaar).
- **FR-067** De app vraagt alleen om bevestiging bij iets onomkeerbaars of iets wat naar buiten gaat (DESIGN P8, P9).
  Wat terug kan, gebeurt meteen, en de bevestiging biedt "Undo" waar dat kan. Eén uitzondering: "Undo" op een wijziging
  van de AI vraagt eerst "Undo this change and everything after it, also later changes to files?" De engine draait alles
  na dat punt terug, en dat hoort de gebruiker vooraf (V3-9). Ook dat is te herstellen, met "Restore" in de bevestiging.
- **FR-068** In een bevestiging van iets onomkeerbaars is "Cancel" de zwaarste knop. Bij een gewone externe actie mag de
  bevestiging de hoofdknop zijn (V3 "Knoppen").
- **FR-069** Een bevestiging zegt in de titel wat er gebeurt. Een tekst eronder staat er alleen als de titel het niet kan
  zeggen (DESIGN P2).
- **FR-070** Loopt de bevestigde handeling en blijft de dialoog open, dan is de knop uit. Dat doen de dialogen voor het
  verwijderen van een project op de pagina Projects en van een sessie, en **[VLAG UIT]** (`bonzaiworkTeamKnowledge`) die voor het
  terugzetten van een notitie in de geschiedenis van het team en voor het weghalen van teamkennis uit een project. De
  andere, ook het verwijderen van een project in de projectinstellingen, sluiten bij de klik; mislukt het dan, dan staat
  de fout bovenaan de werkplek (`code`; waarom de twee wegen voor een project verschillen, is niet vastgelegd).
- **FR-071** Op een smal venster komen de zijbalk en het documentpaneel als paneel van de zijkant, met dezelfde regels
  als een gewone dialoog in FR-064 (V3-11). De zijbalk komt van links en is 240px breed, of 88% van een venster dat
  smaller is. Het documentpaneel komt van rechts en is 36rem (576px) breed, of het hele venster als dat smaller is
  (`code`).

### I. Menu's, hints en keuzelijsten

- **FR-072** Een menu blijft binnen het venster en scrolt als het niet past. Rijen zijn 34px, op een aanraakscherm 40px
  (`code`).
- **FR-073** Een menuregel die niet kan, blijft staan met de reden eronder in leesbare tekst. Alleen de naam is lichter
  (DESIGN P4: de reden is wat de gebruiker moet lezen).
- **FR-074** Een tooltip komt na 400 ms, met de sneltoets als die er is, en alleen op een apparaat met een muis. De
  beurtenbalk van een sessie ([chat](../chat/spec.md)) opent zijn tooltip direct (`code`).
- **FR-075** In een lijst waarin je zoekt, blijft de cursor in het zoekveld en lopen de pijltjes door de resultaten. Na
  het typen is de eerste treffer gemarkeerd en kiest Enter hem. Vóór het typen is er niets gemarkeerd en moet de
  gebruiker eerst een rij aanwijzen of het pijltje omlaag drukken. Een lijst kan het markeren uitzetten; dan doet Enter
  niets tot er een rij gekozen is (`code`).
- **FR-076** Een keuzelijst toont per optie een korte uitleg als die er is, en een vinkje bij de gekozen optie (`code`).

### J. Keuzes en schakelaars

- **FR-077** Een groep keuzes is één stop met Tab. De pijltjes wisselen de keuze en een schermlezer hoort welke gekozen is
  (`code`: zes eerdere kiezers konden dat niet).
- **FR-078** Tabbladen met een eigen adres wisselen pas bij een klik of Enter, niet als de focus erlangs gaat (`code`:
  focus mag niet navigeren). Past de rij niet, dan scrolt ze opzij en blijft het actieve tabblad in beeld.
- **FR-079** Bij een vakje is de hele regel aan te klikken. Een schakelaar is 32 bij 20px, en op een aanraakscherm is
  het raakvlak 44 bij 44px (`code`).
- **FR-080** Een keuze op slot reageert niet, toont een slot en zegt waarom, met dezelfde beperking op een aanraakscherm
  als FR-051 (DESIGN P4).
- **FR-081** In een vraag met opties is de gekozen optie rustig gemarkeerd, zodat de hoofdknop het meest opvalt (DS).

### K. Status, namen en iconen

- **FR-082** De vaste woorden voor een toestand zijn "Running", "Waiting for you", "Done", "Failed" en "Locked"
  (`code`).
- **FR-083** Een sessie heeft één teken: een ballon in rust, een draaiende boog als ze loopt, een uitroepteken in een
  cirkel als ze op de gebruiker wacht, een vinkje in een cirkel als ze klaar en nog niet bekeken is, en een driehoek als
  ze mislukte (DS).
- **FR-084** Gelden er meer, dan is de volgorde: mislukt, wacht, loopt, klaar, rust (`code`).
- **FR-085** Rust heeft geen woord en is er niet voor schermlezers (DS: geen ruis over wat niets nodig heeft).
- **FR-086** Een vaste tag is neutraal en nooit versiering: hij noemt een toestand of een ding (DESIGN V7).
- **FR-087** Een persoon staat er met hoogstens twee initialen: van het eerste en het laatste deel van de naam.
  Tussenvoegsels zoals "van" en "de" tellen niet mee, behalve als eerste woord. Van een e-mailadres telt het deel vóór
  de "@". Een lege naam geeft "?" (`code`).
- **FR-088** Een project heeft één van twaalf iconen: "Folder", "Briefcase", "Document", "Chart", "Megaphone", "People",
  "Scale", "Lightbulb", "Book", "Calendar", "Email" of "Code". De app bewaart een vast woord: `folder`, `briefcase`,
  `file-text` (voor "Document"), `chart`, `megaphone`, `users` (voor "People"), `scale`, `lightbulb`, `book`,
  `calendar`, `mail` (voor "Email") en `code`. Een onbekend icoon wordt een map (`code`).
- **FR-089** Losse feiten op één regel zijn gescheiden door een punt in het midden. Een leeg feit valt weg, en een
  schermlezer hoort een komma (`code`).
- **FR-090** Een lege lijst zegt wat er kan komen en biedt hoogstens één volgende stap (DESIGN C6).
- **FR-091** Een voortgangsbalk is neutraal, amber als het bijna op is en rood als het op is, met het getal ernaast in
  woorden (`code`).

### L. Kaarten die iets vragen

- **FR-092** Toestemmingen, vragen, voorstellen en meldingen over teamkennis of een routine staan in dezelfde soort kaart:
  eerst één gewone zin, dan één regel met de stand, dan de inhoud en de knoppen (V3-3).
- **FR-093** Alleen een toestemming heeft het warme vlak met amber. Een mislukking heeft een rode lijn en een lichtrood
  vlak. Al het andere is wit (DS; het lichtrode vlak: `code`).
- **FR-094** Is een kaart hoger dan de ruimte, dan scrolt alleen de inhoud. De zin, de stand en de knoppen blijven in
  beeld (DESIGN T4). In de tekst van een sessie groeit de kaart mee.
- **FR-095** Enter, esc en de cijfers 1 tot en met 9 gelden alleen voor de kaart die de focus heeft, nooit voor het hele
  venster. Ze doen niets in een tekstveld, met de focus op een knop, link, menu of keuzelijst in de kaart, met Cmd, Ctrl
  of Alt erbij, of bij een toets die ingedrukt blijft. Shift houdt ze niet tegen, en een keuzerondje evenmin (`code`).
- **FR-096** Kreeg een kaart de focus van de app, dan telt Enter pas na 300 ms, en esc pas als de gebruiker de kaart zelf
  aanraakte, tenzij esc daar niets verstuurt of verliest (`code`; A51).
- **FR-097** Een schermlezer hoort het soort kaart, de zin en de regel met de stand (`code`).
- **FR-098** Hints met toetsen staan niet op een aanraakscherm (`code`: een telefoon heeft geen esc). Een overzicht van
  sneltoetsen mag ze daar wel tonen.

### M. Meldingen en fouten

- **FR-099** Een toast bevestigt alleen, in de woorden van de knop, met "Undo" waar dat kan. Hij staat onder de kop van
  de werkplek (`fouten-op-hun-plek`). Twee plekken wijken af: BG-01 en BG-22.
- **FR-100** Een toast blijft 3,5 seconden, met een knop erin zes seconden. Er staan er hoogstens drie tegelijk
  (`code`).
- **FR-101** Een toast die komt vóór de app klaar is met laden, wacht en verschijnt daarna (`code`).
- **FR-102** Een fout met een eigen plek staat daar: bij het veld, in het formulier of in de kaart, met een rood teken en
  de zin, en ze wordt meteen voorgelezen (`fouten-op-hun-plek`).
- **FR-103** Een fout zonder eigen plek staat bovenaan de werkplek, hoogstens één tegelijk, met de oplossing ernaast als
  die er is. Ze blijft tot de gebruiker haar sluit ("Close"), de oplossing gebruikt of er een nieuwere komt
  (`fouten-op-hun-plek`; V3 "Fouten (stap 5)").
- **FR-104** Een nieuwe pagina ruimt die melding op, behalve als ze jonger is dan twee seconden (`fouten-op-hun-plek`: dan
  is ze op weg naar die pagina gemeld).
- **FR-105** Wat hier niet kan of eerst iets nodig heeft, staat op dezelfde plek in neutrale kleuren met een slot, en komt
  niet in het foutenlogboek (DESIGN C5).
- **FR-106** Een fout zonder eigen zin wordt "Something went wrong. Try again." De app toont geen ruwe tekst van een
  leverancier en geen technische foutmelding als hoofdzin (DESIGN C6). Er is één uitzondering: als de app niet kan
  starten (RG-22). Een fout van de app zelf leest soms als een onbereikbare server (BG-25).
- **FR-107** De app onthoudt de laatste 20 fouten, elk hoogstens 500 tekens en zonder directe herhaling, alleen in het
  geheugen. Ze gaan mee met [feedback](../feedback/spec.md) over een fout (`code`).
- **FR-108** Een nieuwe functie kiest voor elke fout eerst een eigen plek. De melding bovenaan is voor wat er geen heeft
  (`fouten-op-hun-plek`).

### N. Opgemaakte tekst

- **FR-109** Tekst van de AI en notities tonen koppen, lijsten, tabellen, citaten, links en code. Kaarten, antwoorden en
  het documentpaneel hebben elk een eigen maat (DS; `code`; FR-022; bijlage D).
- **FR-110** Uit opgemaakte tekst verdwijnen scripts, `style`, `form`, `input`, `button`, `iframe`, `img` en het attribuut
  `style` (`code`; de tekst komt van een AI of uit een bestand). Andere elementen, zoals `textarea`, `select`, `video`,
  `audio` en `picture`, en de attributen `class` en `id` blijven staan ([documentpaneel](../documentpaneel/spec.md),
  FR-009, BG-18 en BG-21).
- **FR-111** De app geeft bij een gewone link zelf alleen webadressen en e-mailadressen door aan het systeem. Dat is geen
  slot: ruwe HTML kan eromheen, en een andere link kan de desktopschil alsnog openen
  ([documentpaneel](../documentpaneel/spec.md), BG-01, BG-15 en BG-16). Een link naar een Markdownbestand van het project,
  ook als `file:`-adres of relatief pad, opent in het documentpaneel. `javascript:` wordt uit de link verwijderd (`code`).
- **FR-112** Tijdens het schrijven sluit de app open opmaak af, zodat er geen losse tekens in beeld staan (`code`).
- **FR-113** Elk codeblok heeft rechtsboven een kopieerknop, niet tijdens het schrijven (V3 "De beurtenbalk en de
  rest"). Na het kopiëren staat er 1,5 seconde een vinkje. "Copied" is dan alleen de naam van de knop voor schermlezers
  (`code`).

### O. Laden

- **FR-114** Tijdens het laden staat de vorm van de pagina er al, in grijze blokken, in plaats van "Loading…" (DESIGN
  "States").
- **FR-115** De vorm van de shell staat in beeld vóór er code geladen is, met de naam "Connecting to Bonzai" voor
  schermlezers (`code`).
- **FR-116** Dialogen, menu's, tooltips en toasts laden na het eerste beeld, op een rustig moment of bij het eerste
  gebruik. Een menu opent ook als het nog niet geladen was (`code`: zo is het eerste beeld sneller).
- **FR-117** Het laden vervangt nooit een knop tussen indrukken en loslaten, en houdt de focus vast (`code`: anders
  verdwijnt de klik).

### P. Taal en woorden

- **FR-118** Alles wat de app zelf zegt is Engels: knoppen, koppen, meldingen, lege staten, fouten, datums en getallen
  (V3-2). Uitzonderingen staan in BG-03 en BG-04.
- **FR-119** Wat de AI schrijft en wat de gebruiker maakt, blijft in zijn eigen taal en wordt niet vertaald (V3-2). De
  inhoud van de demo is om die reden Nederlands.
- **FR-120** Elke zin die de gebruiker leest, staat in één tabel met teksten (V3-2). Er is geen vertaling en geen taalkeuze.
- **FR-121** Een tekst met gegevens is één hele zin met het juiste enkelvoud of meervoud, en wordt niet in een scherm uit
  stukken geplakt (P47: een tekstschrijver moet hem als geheel kunnen aanpassen).
- **FR-122** Elke zaak heeft één woord: session, meeting, My agent, team knowledge, skill, Bonzai Key, Share with team,
  Bonzai (V3-2). De tabel staat in §3. Eén woord voor twee zaken is een afwijking (BG-28).
- **FR-123** Een woord dat vaak terugkomt, staat zo veel mogelijk één keer vast en verandert dan overal tegelijk: "team
  knowledge", "Default model", "Choose another model" en "Show N more" (`code`; het woord voor teamkennis kan nog
  veranderen, OV-03). Niet elke zin gebruikt dat ene woord (BG-26).
- **FR-124** Een knop begint met een werkwoord dat zegt wat er gebeurt (DESIGN C1).
- **FR-125** Een handeling heet in de knop, de dialoog en de bevestiging gelijk (DESIGN C2).
- **FR-126** Teksten noemen wat mensen kennen, niet de bouw: geen leverancier, geen "workspace", geen "MCP" en geen
  woorden uit git (DESIGN C3).
- **FR-127** Een tekst heeft alleen aan het begin een hoofdletter, op namen na (DESIGN C7). Een punt in het midden scheidt
  gegevens en is geen versiering.
- **FR-128** De app spreekt de gebruiker aan met "you". De AI zegt over zichzelf "ik" en tegen de gebruiker "je" (DS).
- **FR-129** Een fout zegt wat er gebeurde en wat de gebruiker kan doen (DESIGN C6).
- **FR-130** Het project van My agent heet in de app overal "My agent". Op schijf blijft de naam "Mijn agent" (V3 "Mijn
  agent op schijf"), en de gebruiker kan hem niet wijzigen.
- **FR-131** Technische gegevens staan onder een gewone zin, meestal in een uitklap "Technical details" (V3-3).

### Q. Van foutcode naar zin

- **FR-132** De server zegt met een code wat er misging. De app kiest daar haar eigen zin bij, op elke plek dezelfde. De
  demo gebruikt dezelfde zinnen (V3 "Na de reviews van stap 4"). De zinnen staan in bijlage E.
- **FR-133** Kent de app de code niet, dan toont ze de zin die de server voor de gebruiker meegaf. Is die er niet, dan
  staat er "The local server refused this request (error N)." met het nummer (`code`).
- **FR-134** Komt er geen antwoord, dan staat er "The local server is not reachable. Check that Bonzai is still
  running." (`code`).
- **FR-135** De eigen tekst van de server staat bij een bekende code niet in de hoofdzin. Bij teamkennis **[VLAG UIT]**
  (`bonzaiworkTeamKnowledge`) staat hij onder "Technical details", als hij iets anders zegt (`code`).
- **FR-136** **[VLAG UIT]** (`bonzaiworkTeamKnowledge`) Een mislukte handeling voor het team begint met wat er niet
  gebeurde: "Not shared: …", "Not put back: …", "Not checked off: …" of "Not reopened: …" (A59, A62).
- **FR-137** **[VLAG UIT]** (`bonzaiworkTeamKnowledge`) "Retry" staat bij een teamhandeling alleen als opnieuw proberen
  kan helpen: bij geen verbinding en bij een mislukte verzending (`code`).
- **FR-138** **[VLAG UIT]** (`bonzaiworkTeamKnowledge`) Ontbreekt de naam van de gebruiker bij het delen, dan is dat een
  slot met een knop naar Settings › My agent, geen fout (A37).
- **FR-139** **[VLAG UIT]** (`bonzaiworkTeamKnowledge`) Is teamkennis gestopt, dan noemt de zin de notitie, het aantal
  of de grens als de server die meegaf (`code`).
- **FR-140** Kan alleen de beheerder het oplossen, dan zegt de zin dat ("Ask your administrator …") (`code`).
- **FR-141** Ontbreekt een zin bij een code die de app zelf kent, dan is de app niet te bouwen (`code`; geldt niet voor
  elke groep codes, BG-03).

### R. Zinnen over stappen, skills en connecties

- **FR-142** Een stap van de AI is een zin zonder technische naam: tegenwoordige tijd zolang hij loopt, verleden tijd
  als hij klaar of mislukt is ("Reading …", "Read …") (DESIGN C4).
- **FR-143** Boekhouding van de AI is geen zichtbare stap: haar takenlijst, het opzoeken van de context, een vraag (die
  heeft een eigen kaart), en het lezen van de vaste bestanden van het team (DESIGN T2; A45).
- **FR-144** Een lange opdracht of zoekvraag wordt afgekapt met "…", na 40 tot 60 tekens. Geeft de AI een opdracht op de
  computer een eigen omschrijving, dan staat die er letterlijk, in haar taal (`code`).
- **FR-145** Een stap die de gebruiker stopte of weigerde is niet rood (DESIGN C5).
- **FR-146** Een mislukte stap noemt een oplossing als de app de oorzaak herkent: "Unlock the file and try again", "Check
  whether the file still exists", "Give Bonzai access to this folder", "Sign in to \<dienst>", "Try again later" of
  "Choose a smaller file or part of it" (`code`).
- **FR-147** Een dienst heet zoals de makers van de app hem in de build noemden, anders zoals een vaste lijst zegt, en
  anders zijn eigen naam met een hoofdletter (`code`). Persoonlijke connecties zijn **[VLAG UIT]**
  (`bonzaiworkPersonalConnections`; zie [personal-connections](../personal-connections/spec.md)). Alleen zij hebben in de
  techniek een voorvoegsel, `my_`, en dat is nooit zichtbaar (`code`). Connecties van een project hebben geen schakelaar
  ([connecties](../connecties/spec.md)).
- **FR-148** Een skill die met de app meekomt, heeft in de app een Engelse naam en uitleg. Zijn eigen bestand blijft
  Nederlands, want dat leest de AI (V3-2).
- **FR-149** Een skill die de app niet kent, houdt zijn eigen naam in leesbare vorm en zijn eigen uitleg (V3-2).
- **FR-150** Heeft een skill twee namen, dan staat hij er één keer met allebei: "/delen or /share" (A26, opnieuw bevestigd
  op 18 december 2026; reden niet verder vastgelegd).
- **FR-170** Een mislukte wijziging telt niet meer als uitkomst van het antwoord als elk bestand waar ze over ging,
  later in dezelfde beurt wel gewijzigd is. Ze blijft bij de stappen staan als mislukt (DESIGN T2: anders spreekt het
  scherm het antwoord tegen).

### S. Tijden, getallen, zoeken en sorteren

- **FR-151** Een moment staat als "just now" onder de 45 seconden, dan in minuten, dan in uren tot zes uur of zolang het
  dezelfde dag is, dan in dagen tot een week ("yesterday"), en daarna als datum ("12 Oct"). Het jaar staat er alleen bij
  als het een ander jaar is. Een moment in de toekomst volgt dezelfde grenzen: "in 5 minutes", "tomorrow" (`code`; de
  vorm voor de toekomst is afgeleid).
- **FR-152** Een tijdstip is "today 09:00", "tomorrow 14:30" of "yesterday 16:00", en anders "Tue 28 Oct 09:00". Bij een
  routine staat "at" ertussen: "today at 09:00", "tomorrow at 09:00". De klok telt 24 uur (`code`).
- **FR-153** Een duur is "8s", "1m 19s" of "2h 5m". Een deel dat nul is, valt weg: "1m" en "2h" (DS; `code`).
- **FR-154** Tokens staan tot 10.000 precies ("1,840") en daarboven kort, met hoogstens één decimaal. Dat is "12.3k" of
  "12.3K": de letter komt uit de taalgegevens van het systeem waarop de app draait. Nagerekend in Node 22 is het
  "12.3k"; in de desktop-app **[NIET GEMETEN]**. Geld onder 10 heeft twee decimalen, daarboven geen. Bestanden staan in
  B, KB of MB, met een factor 1024 en hoogstens één decimaal (`code`).
- **FR-155** Een schema staat in gewone woorden: "Every weekday at 09:00". De tijdzone staat er alleen bij als ze niet
  die van het apparaat is (`code`).
- **FR-156** Een zoekveld let niet op hoofdletters en accenten: "financien" vindt "Financiën" (`code`).
- **FR-157** Namen staan in de Nederlandse alfabetische volgorde, ook al is de app Engels (V3 "Engels (stap 2)": de namen
  zijn van de gebruiker).

### T. Wat de server en de AI in het Nederlands zeggen

- **FR-158** Weigert een hulpmiddel van de breinen of van Taken, dan krijgt de AI een Nederlandse zin met wat er mis is en
  wat ze dan wel moet doen (`code`).
- **FR-159** Elke sessie krijgt dezelfde vaste Nederlandse regels mee, met de kop "# Werken in BonzaiWork": waar de AI
  schrijft, dat ze zelf geen git uitvoert, hoe ze een voorkeur voorstelt en hoe ze een taak noteert (`code`). De regels
  zelf horen bij [my-agent](../my-agent/spec.md) en [teamkennis](../teamkennis/spec.md).
- **FR-160** In een gewone installatie staat `bonzaiworkTeamKnowledge` uit. De vaste regels en de hulpmiddelen voor
  taken noemen dan geen team en geen `/delen`. Staat hij aan **[VLAG UIT]**, dan noemen ze die wel. Ook
  `bonzaiworkPersonalRemote` staat uit, en dan zeggen de regels dat wijzigingen lokaal worden vastgelegd. Staat die aan
  **[VLAG UIT]**, dan zeggen ze dat de nieuwste versie vóór de beurt wordt opgehaald (`code`).
- **FR-161** De persoonlijke instructies die BonzaiWork meestuurt, gaan tot 32 KiB mee. Daarboven wordt de rest
  afgekapt, met erachter "[Ingekort: de persoonlijke instructies zijn groter dan 32 KiB. Vraag de gebruiker ze in te
  korten.]" Vindt de engine `AGENTS.md` van de gebruiker zelf, omdat My agent in de thuismap staat, dan gaat dat bestand
  langs die weg helemaal mee en telt het niet voor het afkappen. Is alles samen dan groter dan 32 KiB, dan volgt alleen
  een waarschuwing (BG-14) (`code`).
- **FR-162** **[VLAG UIT]** (`bonzaiworkTeamKnowledge`) Staat er een kaart om te delen bij de gebruiker, dan zegt de
  server de AI te stoppen, en niet te zeggen dat het gedeeld is (delen op verzoek; zie
  [teamkennis](../teamkennis/spec.md)).
- **FR-163** Een weigering om een sleutel noemt de plek, nooit de sleutel zelf (`code`).
- **FR-164** De Nederlandse zin van de server zegt ook wat er gebeurde en wat te doen, zonder git-woorden (DESIGN C3, C6).
  De Engelse tekst van git en ssh gaat alleen naar het logboek. Niet elke zin haalt dat (BG-05).
- **FR-165** Voor een vergrendelde sleutel en een ontbrekend onderdeel geeft de server op Windows een andere zin dan op
  macOS en Linux. Op Windows **[NIET GEMETEN]** (`code`).
- **FR-166** **[VLAG UIT]** (`bonzaiworkTeamKnowledge`) De geschiedenis van het team gebruikt vaste Nederlandse titels:
  "Taak afgevinkt", "Taak weer open", "Taak gedeeld" en "Notitie teruggezet", met "Gedeeld via BonzaiWork" eronder. De
  app toont er haar eigen Engelse titel voor (`code`).

### U. Bewaken

- **FR-167** De tests falen als een tekst van de app "litellm", "workspace" of "MCP" bevat (DESIGN C3).
- **FR-168** Of een tekst Engels is, met een werkwoord begint en geen git-woorden bevat, en hoe een scherm eruitziet,
  beoordeelt een aparte reviewer op schermafbeeldingen. Die wijzigt niets, en elke ronde is er een nieuwe
  (`ontwerp-teksten-review`; zie [ontwikkelproces](../ontwikkelproces/spec.md)).
- **FR-169** De vaste namen waaraan de rooktest onderdelen herkent, veranderen niet. Ze staan in [plan.md](plan.md) §7.5
  (`code`; zie [desktop-en-verpakking](../desktop-en-verpakking/spec.md)).

## 8. Niet-functionele eisen

| ID | Eis | Hoe het bewaakt wordt |
|---|---|---|
| **NFR-01** | Tekst haalt een contrast van minstens 4,5:1 en een icoon minstens 3:1 op het vlak waar het staat, in beide thema's. In licht zijn amber en, op de shell, groen daarom alleen voor iconen. | Eén keer berekend, zie bijlage B. Geen test. |
| **NFR-02** | Toestand is nooit alleen aan kleur te zien (WCAG 1.4.1). | Reviewer; tests op woorden bij statustekens |
| **NFR-03** | Alles is met het toetsenbord te bereiken, met een zichtbare focusrand van 2px. | De onderdelen van Base UI; reviewer. Geen test op de rand. |
| **NFR-04** | Een aanraakdoel is minstens 44px voor knoppen, icoonknoppen, schakelaars, een keuzelijst in een formulier en het grote sleutelveld. Menuregels en gewone velden zijn 40px. Uitzonderingen van 28px: BG-23. | Test voor de schakelaar; de rest niet |
| **NFR-05** | De app werkt zonder netwerk voor haar uiterlijk: letters, iconen en teksten zitten in de app. | Volgt uit de opbouw. Geen test. |
| **NFR-06** | Dialogen, menu's, tooltips en toasts houden het eerste beeld niet op. | Geen test in dit onderwerp |
| **NFR-07** | Eén rustmoment doet één taak, uiterlijk na twee seconden, zodat veel kleine onderdelen samen het scherm niet laten haperen. | Geen test |
| **NFR-08** | Een sleutel staat nooit in een tekst, een foutmelding of het foutenlogboek. | Het sleutelveld geeft hem één keer af; de server schoont feedback op ([feedback](../feedback/spec.md)) |
| **NFR-09** | Tekst van buiten (AI, bestanden) kan geen script uitvoeren en geen `form` tonen; losse velden (`textarea`, `select`) kunnen blijven staan (FR-110). | Opschonen. Eén test bewaakt dat de app zelf alleen `http`, `https` en `mailto` kiest om door te geven (geen slot, zie FR-111), een andere de vertaling van een link naar een pad in het project. Voor de weg van tekst tot klik en voor formulieren is er geen test. |
| **NFR-10** | Een geblokkeerde opslag van het apparaat (privévenster) mag de app niet laten vallen. | De code vangt het af. Geen test voor het thema. |
| **NFR-11** | Teksten en fouten zijn in de demo en live gelijk. | Zelfde tabel; test op de keuze van de zin |
| **NFR-12** | De repository is openbaar: teksten, voorbeelden en de export noemen geen echte personen of organisaties. | De beoordeling op vertrouwelijkheid in de pre-push-hook, en voor de PR-titel en de PR-tekst de reviewer `vertrouwelijkheid-review`. De reviewer op ontwerp en teksten (FR-168) kijkt hier niet naar. Zie [ontwikkelproces](../ontwikkelproces/spec.md) |

## 9. Kernbegrippen en toestanden

De gebruiker bewaart hier één ding: de keuze van het thema, op het apparaat. De rest leeft zolang de app open is.

| Ding | Toestanden | Wat het verandert |
|---|---|---|
| Themakeuze | System, Light, Dark | De gebruiker, in Settings of met "Switch theme" |
| Zichtbaar thema | licht, donker | De keuze, of bij System het systeem |
| Foutmelding bovenaan | geen, fout, slot | Een nieuwe fout vervangt haar. Sluiten, de oplossing of een nieuwe pagina ruimt haar op |
| Toast | wacht op laden, zichtbaar, weg | De tijd, sluiten of de knop erin |
| Teken van een sessie | rust, loopt, wacht op jou, klaar, mislukt | De sessie zelf; "klaar" gaat weg als de gebruiker haar opent |
| Knop of keuze | te gebruiken, bezig, op slot met reden | Het scherm |
| Focus op een kaart | gezet door de app, gezet door de gebruiker | Aanraken of Tab maakt haar van de gebruiker |
| Zin van een fout | van de app, van de server (terugval), algemeen | Of de app de code kent |
| Zin van een stap | loopt, klaar, mislukt, gestopt, geweigerd | De AI en de gebruiker |

Wie er bij een fout spreekt, in volgorde:

1. De app kent de code en heeft een zin die past bij deze handeling.
2. De app kent de code en heeft een algemene zin.
3. De server geeft een zin voor de gebruiker mee.
4. Er is alleen een nummer.
5. Er is geen antwoord, of het is geen fout van de server.

## 10. Succescriteria

| ID | Criterium | Hoe gemeten | Stand op de peildatum |
|---|---|---|---|
| **SC-01** | Geen tekst van de app noemt "litellm", "workspace" of "MCP". | Test, en een eigen telling met een script | Gehaald in 2047 van de 2055 teksten. Acht vallen buiten de test (BG-09). |
| **SC-02** | Geen tekst van de app gebruikt woorden uit git. | Eigen telling met een script | Gehaald in dezelfde 2047 teksten. Geen vaste test. |
| **SC-03** | Elke code die de server aan de app kan geven, heeft een Engelse zin. | Vergelijking van de codes met de tabel | Niet gehaald: BG-03. |
| **SC-04** | Alle tekst haalt 4,5:1 en elk icoon 3:1. | Berekend uit de waarden | Gehaald voor de waarden, mits groen en amber op de lichte shell alleen een icoon zijn. Niet per scherm gemeten. |
| **SC-05** | De lichte waarden van de app zijn gelijk aan de export. | Vergelijking met een script | Twee verschillen, zie K6. |
| **SC-06** | Geen toast meldt een fout. | Zoeken in de code | Niet gehaald op twee plekken (BG-01, BG-22). |
| **SC-07** | De app is te volgen met een schermlezer. | Met een echte schermlezer | **[NIET GEMETEN]** |
| **SC-08** | Het uiterlijk klopt op Windows en Linux. | De app openen | **[NIET GEMETEN]** |
| **SC-09** | De tests voor onderdelen en teksten slagen. | `pnpm --filter @bonzaiwork/app test` | **[NIET GEMETEN]** voor deze specificatie: de afhankelijkheden waren niet geïnstalleerd. |

## 11. Randgevallen

| ID | Situatie | Wat er gebeurt |
|---|---|---|
| **RG-01** | De opslag van het apparaat is geblokkeerd. | Het eerste beeld is licht. Daarna geldt "System". Een keuze is na een herstart weg (afgeleid). |
| **RG-02** | Het bewaarde thema is een onbekend woord. | De app leest het als "System". |
| **RG-03** | Een actie mislukt en opent tegelijk een andere pagina. | De melding blijft staan als ze jonger is dan twee seconden. |
| **RG-04** | Twee dezelfde fouten na elkaar. | Ze staan één keer in het foutenlogboek. De melding wordt wel opnieuw voorgelezen (afgeleid). |
| **RG-05** | Een toast komt terwijl de app nog laadt. | Hij wacht en verschijnt daarna. |
| **RG-06** | De gebruiker klikt op een menu dat nog niet geladen is. | Het laadt en opent meteen. |
| **RG-07** | Een veld heeft een fout én een uitleg. | Alleen de fout staat er. |
| **RG-08** | De gebruiker drukt Enter in het sleutelveld terwijl de knop uit staat. | Het formulier wordt toch verstuurd. Het scherm moet een lege of ongeldige sleutel zelf afvangen. |
| **RG-09** | Een dialoog heeft meer inhoud dan het venster hoog is. | In een gewone dialoog scrolt de inhoud; de titel en de knoppen blijven staan. Een bevestiging scrolt niet en kan dan buiten beeld vallen (afgeleid); haar tekst is daarom kort. |
| **RG-10** | Een kaart krijgt de focus terwijl de gebruiker Enter nog ingedrukt houdt. | Er gebeurt niets: een ingehouden toets telt niet. |
| **RG-11** | Een naam bestaat uit één woord, of begint met een tussenvoegsel. | Eén initiaal, of de eerste letter van het tussenvoegsel en die van het laatste deel. |
| **RG-12** | Een project heeft een icoon dat deze versie niet kent. | Er staat een map. |
| **RG-13** | Een code heeft dezelfde naam als een ingebouwde eigenschap van de programmeertaal, zoals `constructor`. | Ze geldt als onbekend. Er komt geen vreemde tekst in beeld. |
| **RG-14** | De server antwoordt 404 zonder code. | De app zegt "This no longer exists. Refresh the list." |
| **RG-15** | De handeling lukte, maar het antwoord is onleesbaar. | "This went through, but the answer could not be read. Refresh the list." Zo doet de gebruiker het niet nog eens. |
| **RG-16** | De engine gebruikt andere woorden voor gestopt of geweigerd. | De app herkent het niet en toont een mislukte stap in het rood (BG-08). |
| **RG-17** | Kopiëren uit een codeblok mislukt. | Het vinkje komt niet. De app zegt er niets over (BG-11). |
| **RG-18** | Een tijdstip ligt gisteravond, minder dan zes uur geleden. | De app toont uren ("3 hours ago"), niet "yesterday". |
| **RG-19** | Een bedrag van 9,999. | Het rondt af op twee decimalen: "10.00". Vanaf 10 zijn er geen decimalen (afgeleid). |
| **RG-20** | De gebruiker wijzigt een notitie die precies `taken.md` heet, in de wortel van een brein. | De geschiedenis noemt haar "Team task list", ook in My agent en ook met `bonzaiworkTeamKnowledge` uit. Voor My agent is dat een fout in de tekst (BG-10 van [my-agent-opslag](../my-agent-opslag/spec.md)). Andere notities heten zoals hun bestand, zonder map en `.md`. |
| **RG-21** | Iemand beoordeelt het uiterlijk of de teksten in de demo. | De demo zet drie schakelaars aan (teamkennis, eigen opslag voor My agent en persoonlijke connecties) en toont dus meer dan een gewone installatie. Voor `bonzaiworkRootChats` doet ze niets. Zie [releaseschakelaars](../releaseschakelaars/spec.md). |
| **RG-22** | De app kan bij het starten de verbinding met de server niet opbouwen. | De ruwe tekst van de fout staat zonder opmaak in het venster, niet vertaald. Een uitzondering op FR-106. |
| **RG-23** | Een dialoog, menu, tooltip of toast kan zijn onderdeel later niet laden. | Het komt niet tot de app opnieuw start: de app probeert het laden niet nog eens (afgeleid). In de desktop-app komt dat onderdeel van schijf. |

## 12. Bekende grenzen

| ID | Grens | Gevolg | Stand |
|---|---|---|---|
| **BG-01** | Fout: na het verwijderen van een link in een project staat de bevestiging, met "Undo", in de rode foutmelding bovenaan. Mislukt dat terugzetten, dan staat die fout in een toast. | Een gelukte handeling leest als een fout en komt in het foutenlogboek; een echte fout verdwijnt vanzelf. | Precies omgekeerd aan FR-099 en FR-103. Vermoedelijk een vergissing. OV-04. Zie [projecten](../projecten/spec.md). |
| **BG-02** | De vorm tijdens het laden heeft andere maten dan de app: balk 56px, zijbalk 256px, grens 1024px, marge 8px en kolom 56rem, tegen 50px, 240px, 920px, 12px en 64rem. | Een kleine sprong na het laden. Tussen 920 en 1024px verschijnt de zijbalk pas daarna. De twee versies van die vorm moeten met de hand gelijk blijven. | Niet opgelost. OV-05. |
| **BG-03** | Niet elke code heeft een Engelse zin. Nederlands in beeld: `changed` (een taak die intussen veranderde of niet opgeslagen kon worden; zie [taken](../taken/spec.md)), `personal_required`, `proposal_stale`, `today_failed`, `unsafe_note`. Alleen een nummer: `harness_off`, `not_personal_brain`, `not_shared`, `feedback_not_found`, `feedback_save_failed`. | De gebruiker leest Nederlands in een Engelse app, of een zin zonder oplossing. `personal_required` houdt de app normaal zelf eerder tegen. | De eigenaar schoof dit op 18 december 2026 door tot na de eerste release: dan geeft de server overal alleen een code **[VOORSTEL]**. |
| **BG-04** | Er staat meer Nederlands in de app: de agenda heet in een stap "Agenda", een voorbeeld bij Personal variables is "BIJV_API_TOKEN", de rondes heten "Agent: ochtend", "Agent: tussendoor" en "Agent: avond", twee vaste opdrachten aan de AI staan als Nederlands bericht van de gebruiker in de sessie, en de toelichting bij een koppeling met Microsoft 365 komt van de server. In Updates en onder "Technical details" heet de gebruiker "Jij" ("by Jij"). Een sessie zonder titel heet op kaarten en in meldingen "Nieuwe chat", en de sessie die taken opruimt "Taken opruimen". | Eén scherm spreekt twee talen. | Niet opgelost. Zie [agent-rondes](../agent-rondes/spec.md). |
| **BG-05** | Sommige Engelse zinnen kloppen niet: "\<naam> remove from Bonzai?", "\<naam> delete", "\<sleutel> delete", "\<naam> edit", "\<naam> use everywhere?", "\<bedrag> from \<budget>", "You @name in tasks", "or a server that is already running", "A list or allowed folders", en "Run everything yourself" voor de stand waarin juist de AI alles uitvoert. Ook gebruiken enkele Nederlandse zinnen van de server woorden als "repository", "SSH-sleutel" en "git". | De gebruiker moet raden. "Run everything yourself" zegt het omgekeerde van wat er gebeurt. | Fouten, geen eisen. Neem de bedoeling over, niet de zin. |
| **BG-06** | Eén handeling heeft soms meer namen: "Do not share", "Deny", "Reject" en "Discard"; "Undone", "Restored" en "Put back"; "Retry" en "Try again"; "own files" en "own storage". Bij een storing heet de afzender soms de server, soms de AI service, soms Bonzai (BG-28). | In strijd met FR-125. | Niet opgelost. |
| **BG-07** | Niet elke plek heeft de kop van FR-036. Een opgenomen overleg heeft wel de balk, maar een zwaardere titel en een kolom van 52rem. Het welkomscherm heeft geen balk en een eigen titel. Binnen een project gaan de knoppen van Routines en van teamkennis nog via een ouder onderdeel naar de rij met tabbladen. | Kleine verschillen in plaats en gewicht. | Blijft tot die schermen herbouwd worden. |
| **BG-08** | De app herkent "gestopt", "geweigerd" en de oorzaak van een mislukte stap aan Nederlandse en Engelse woorden in de tekst van de engine. | Een andere tekst van de engine maakt van een besluit een rode fout, of verbergt de oplossing. | Aanvaard; reden niet vastgelegd. |
| **BG-09** | De test op teksten slaat vijf functies stil over die niet tegen de proefwaarden kunnen, en ziet drie andere niet omdat ze twee teksten teruggeven. Hij test geen taal, werkwoord vooraan, git-woorden, hoofdletters of ongebruikte teksten. | Een verkeerde tekst komt erdoor tot een reviewer hem ziet. | Zie `plan.md` §13. |
| **BG-10** | Niets bewaakt dat de waarden van de app gelijk blijven aan de export, dat contrast gehaald wordt of dat het donkere thema klopt. | Een nieuwe export kan ongemerkt afwijken. | Alleen reviewers. |
| **BG-11** | Mislukt kopiëren uit een codeblok, dan zegt de app niets. | De gebruiker plakt iets ouds. | Niet opgelost. |
| **BG-12** | De kleur van de rand van het browservenster volgt het systeem en niet de keuze in de app. | In de demo in een browser kan de rand licht zijn boven een donkere app (afgeleid). | OV-05. |
| **BG-13** | De AI gebruikt andere namen dan het scherm: "Mijn agent" en "Agent" voor My agent, "Instellingen → Agent op Vandaag" voor "Settings › For you and Tasks", "Teamkennis" voor "Team knowledge" en "Herstellen" voor "Restore". | De gebruiker zoekt een knop die niet zo heet. | OV-02. |
| **BG-14** | De server geeft een waarschuwing als de persoonlijke instructies te groot zijn, maar de app toont haar nergens. Er zijn er twee: "Je persoonlijke instructies zijn groter dan 32 KiB en worden ingekort meegestuurd. Maak ze korter." en, als er niets wegvalt (FR-161), "Je persoonlijke instructies zijn samen groter dan 32 KiB. Ze gaan helemaal mee in elke chat en nemen daar veel ruimte in. Maak ze korter." Alleen de AI leest dat er ingekort is. | De gebruiker merkt niet dat een deel van zijn instructies wegvalt, of dat ze veel ruimte kosten. | Half gebouwd. |
| **BG-15** | Namen voor schermlezers zijn op enkele plekken uit een woord en een naam samengesteld in plaats van als hele zin geschreven. | In strijd met FR-121. | Open punt in `ui-v3.md`. |
| **BG-16** | Er staan ongebruikte teksten, waarden en mogelijkheden in de code, en twee lagen met namen voor kleuren en maten. | Een herbouw kan de ongebruikte overslaan; `plan.md` §12 noemt ze. De oude laag met namen is wel in gebruik, ook door gedeelde onderdelen (`plan.md` §4.3). | De oude laag kan pas weg als elke klasse die haar gebruikt, op een nieuwe naam is gezet. |
| **BG-17** | Zes onderdelen uit de export hebben geen tegenhanger in de app: `CommandPart`, `CompactionDivider`, `CopySurface`, `MediaCard`, `EmptySession` en `Cover`. | Een antwoord toont geen afbeeldingen. | `ui-v3.md` noemt `MediaCard` en de afbeeldingenviewer open. Voor de rest: OV-06. |
| **BG-18** | Er is geen telefoonweergave. Menuregels en gewone velden zijn op een aanraakscherm 40px en geen 44px; zie ook BG-23. | Op een telefoon is de app niet ontworpen gebruik. | Later, met een eigen ontwerp (V3-11). Zie [mobiele-app](../mobiele-app/spec.md). |
| **BG-19** | Een dienst kan in een stap anders heten dan op het scherm Connections: er zijn twee vaste lijsten die verschillen. | Twee namen voor één dienst. | Zie [connecties](../connecties/spec.md). |
| **BG-20** | Terug naar het oude uiterlijk of een zin herstellen kan alleen met een nieuwe release. | Geen snelle weg terug bij een fout. | Bewust (V3-1). |
| **BG-21** | "Klaar en nog niet bekeken" wordt alleen bijgehouden zolang de zijbalk in beeld is. | Met een dichte zijbalk krijgt een afgeronde sessie geen vinkje. | Afgeleid uit de code. Zie [app-shell](../app-shell/spec.md) en [sessies](../sessies/spec.md). |
| **BG-22** | Fout: staat de agent uit en wil de gebruiker een gedachte parkeren, dan zegt een toast "Turn on your agent first (Settings › For you and Tasks) to park thoughts." | Wat hier niet kan, verdwijnt na 3,5 seconden en heeft geen knop naar Settings. | In strijd met FR-099 en FR-105. Reden niet vastgelegd. Zie [voor-jou](../voor-jou/spec.md). |
| **BG-23** | Op een aanraakscherm blijven de knop in een toast, de knoppen in de foutmelding bovenaan en de kopieerknop op een codeblok 28px. | Ze zijn met een vinger moeilijker te raken. | In strijd met NFR-04. Reden niet vastgelegd. |
| **BG-24** | De reden van een slot op een knop of keuze staat alleen in de tooltip en in de tekst voor schermlezers. Op een aanraakscherm is er geen tooltip. | Wie met een vinger werkt, ziet een slot zonder uitleg. In een menu staat de reden wel leesbaar (FR-073). | Niet opgelost; reden niet vastgelegd. |
| **BG-25** | Elke fout van het type `TypeError` leest als "The local server is not reachable. Check that Bonzai is still running.", ook als de fout in de app zelf zit. | De gebruiker zoekt het probleem bij de server. | Een mislukt netwerkverzoek geeft in een browser datzelfde type; de app maakt geen onderscheid (`code`). |
| **BG-26** | Niet elke zin gebruikt het vaste woord. De bevestiging om teamkennis uit een project te halen schrijft "Your team knowledge" zelf, en "Show N more" staat ook los bij de zijbalk, de bestanden ("Show N more files") en lange blokken ("Show N more lines"). | Verandert het vaste woord, dan blijven deze zinnen achter. | In strijd met FR-123. Een klein verschil per scherm kan bedoeld zijn; dat is niet vastgelegd. |
| **BG-27** | De pagina meldt haar taal als Engels, ook voor Nederlandse tekst van de AI, de gebruiker en de server. | Een schermlezer kan die tekst met een Engelse stem voorlezen (afgeleid, niet getest). | Niet opgelost. |
| **BG-28** | "AI service" betekent twee dingen. De engine op de computer van de gebruiker: "The AI service is starting. The first time takes a moment.", "AI service ready", "AI service starting", "AI service stopped · Retry", "AI service \<versie>" in de versieregel en de rij "AI service" in Settings. En LiteLLM: "The AI service is not reachable. Try again later." onder het veld voor de Bonzai Key en "the AI service is not reachable" als reden van een mislukte beurt. Andersom heet LiteLLM bij een storing ook "The server is not reachable" en "The server for your agent is not reachable. Check your connection and try again." | De gebruiker kan niet zien of het om zijn eigen computer of om de dienst van de organisatie gaat: "AI service ready" en "the AI service is not reachable" kunnen tegelijk waar zijn. | In strijd met "één naam per zaak" (FR-122). Reden niet vastgelegd; niet opgelost (OV-08). Zie [litellm-en-keys](../litellm-en-keys/spec.md) §3 en [engine-en-toegang](../engine-en-toegang/spec.md) §3. |

## 13. Waar de bronnen elkaar tegenspreken, en wat deze specificatie aanhoudt

| # | Wat de bronnen zeggen | Deze specificatie houdt aan |
|---|---|---|
| K1 | **Taal van de app.** De README van de app, de kop van de teksttabel en meerdere opmerkingen in de code zeggen Nederlands. `ui-v3.md` en alle teksten zelf zijn Engels. De README van het ontwerpsysteem schrijft Nederlandse statusregels voor | Engels (V3-2). Ook voor de statusregels gaat V3-2 voor |
| K2 | **Maten.** De README van de app, de kennisbank en `ui-v2.md` noemen een zijbalk van 256px, een grens van 1024px en titels van 40px. V3-11 en de code hebben 240px, 920px en 30px | De code en `ui-v3.md` |
| K3 | **Notatie van datums.** De README van de app noemt Nederlandse notatie. De code gebruikt Engelse, met Nederlandse sortering | De code, zoals `ui-v3.md` het beschrijft |
| K4 | **Naam van de sleutel.** `ui-v3.md` noemt op enkele plekken nog "access code" en toegangscode, net als het bestand van de reviewer. De app zegt "Bonzai Key" | Bonzai Key, sinds 18 december 2026 (commit `d6a85ffe`) |
| K5 | **Fouten in een toast.** `ui-v3.md` zegt onder "Meldingen (toast)" dat de app er nog fouten mee meldt; dezelfde tekst zegt onder "Fouten (stap 5)" dat dat voorbij is | Stap 5 en het besluit `fouten-op-hun-plek`; de eerste zin is van ervoor. Twee plekken volgen het besluit niet (BG-01, BG-22) |
| K6 | **Waarden van de export.** `ui-v3.md` zegt dat de app de waarden onder dezelfde namen overneemt. De app neemt er een deel van over: 53 van de 151 namen in de export komen in de app niet voor. Van de gedeelde namen wijken er in licht twee af: `--muted` is in de export een tekstkleur en in de app een vlak, en `--ds-danger-soft` is in de export een verloop en in de app één kleur | De app. Reden niet vastgelegd. De ontbrekende kleuren staan in `plan.md` §13.4 |
| K7 | **Contrast.** Een opmerking bij de groene tekst zegt dat hij op een groene tint minstens 6:1 haalt; berekend is het 5,8:1 | De berekening. Ze haalt de grens van 4,5:1 |
| K8 | **Aantal onderdelen.** Het besluit noemt veertig onderdelen, de lijst van de export telt er 38 | 38 |
| K9 | **Hoofdletters en punten.** `DESIGN.md` verbiedt hoofdletters boven titels en een punt in het midden als versiering. Het ontwerpsysteem gebruikt beide | Het ontwerpsysteem (V3-1); de punt scheidt alleen gegevens |
| K10 | **Taal van de AI.** V3-2 zegt dat de AI Nederlands spreekt door het bestand `SOUL.md` van My agent. Het meegeleverde bestand is Engels en zegt niets over taal | De code. Afgeleid: de AI antwoordt Nederlands omdat haar regels en de vraag Nederlands zijn (OV-02) |
| K11 | **Namen van skills.** De kennisbank zegt bij het begrip werkwijze dat de app geen eigen lijst met namen heeft. V3-2 en de code hebben die wel | V3-2 |
| K12 | **Taal in Settings.** De rij "Language" zegt "Dutch" met "More languages will follow later" **[OP SLOT]**. De app is Engels | Engels; de rij beschrijft het product niet goed (OV-01) |
| K13 | **De Gateway-pil.** `ui-v3.md` zegt dat hij groen is als de verbinding er is. De app kijkt alleen of er een sleutel is | De code. De uitwerking staat in [app-shell](../app-shell/spec.md) |
| K14 | **Teksten in één tabel.** V3-2 zegt dat elke tekst daar staat. Een paar staan erbuiten: het eerste beeld ("Bonzai", "Connecting to Bonzai"), de namen van diensten, de eenheden B, KB en MB, en toetsnamen | De code. Het eerste beeld kan niet anders, want dan is de tabel nog niet geladen |
| K15 | **Adressen.** Opmerkingen bij de teksten noemen `#/sessions` en `#/new`. De app kent alleen `#/sessies` en `#/nieuw` | De code |
| K16 | **Vervangen besluiten.** Besluiten die niet meer gelden, staan in de kennisbank soms nog als "genomen" | Een besluit met de status `deprecated` geldt niet (bijlage A, onderaan) |

## 14. Open vragen

Voor de eigenaar:

- **OV-01** Wat moet de rij "Language" in Settings zeggen? Nu staat er "Dutch", terwijl de app Engels is. Mogelijk is de
  taal van de AI bedoeld; dat is niet vastgelegd. Hoort er een taalkeuze te komen? **[OPEN]**
- **OV-02** Welke namen gebruikt de AI tegen de gebruiker: de Engelse namen van het scherm of Nederlandse (BG-13)? En
  waar hoort vastgelegd te zijn dat ze Nederlands spreekt (K10)? **[OPEN]**
- **OV-03** Blijft "team knowledge" het woord voor teamkennis? P47 liet de keuze aan een UX-expert of de eigenaar. V3-2
  vertaalde het woord en koos niet opnieuw. **[OPEN]**
- **OV-04** Is de melding na het verwijderen van een link bedoeld zoals ze is (BG-01)? Deze specificatie gaat uit van een
  fout. **[OPEN]**
- **OV-05** Worden de vorm tijdens het laden (BG-02) en de kleur van de vensterrand (BG-12) gelijkgetrokken met de app?
  **[OPEN]**
- **OV-06** Komen de onderdelen uit de export die de app niet heeft nog (BG-17)? **[OPEN]**
- **OV-07** Moeten de voorbeelden voor een eerste project en routine Nederlands zijn? Ze zijn Engels, maar worden
  instructies voor een AI die Nederlands spreekt. Reden niet vastgelegd. Zie [onboarding](../onboarding/spec.md).
  **[OPEN]**

Voor de tekstschrijver:

- **OV-08** Wie kiest de goede zinnen voor BG-05, één naam per handeling voor BG-06 en aparte namen voor de engine en
  LiteLLM (BG-28)? De voorstellen van de reviewer zijn
  voorstellen; de definitieve tekst kiest een UX-expert. **[OPEN]**

## Bijlage A. Herkomst: besluiten per eis

| Besluit | Id | Eisen |
|---|---|---|
| [Het ontwerpsysteem is leidend](../../kennisbank/knowledge/besluiten/platform/ontwerpsysteem-leidend.md) | V3-1, V3-6 | FR-001 tot en met FR-005, FR-007 |
| [De app is Engels, de agent spreekt Nederlands](../../kennisbank/knowledge/besluiten/functies/app-in-het-engels.md) | V3-2 | FR-118 tot en met FR-123, FR-130, FR-132, FR-148, FR-149, FR-151 tot en met FR-154, FR-157 |
| Een gewone zin bovenaan ([`ui-v3.md`](../../ui-v3.md)) | V3-3 | FR-092, FR-131 |
| Schermen en staten zonder ontwerp (`ui-v3.md`) | V3-4, V3-12 | FR-005 |
| Wat de engine niet kan (`ui-v3.md`) | V3-9 | FR-067 |
| Donker thema (`ui-v3.md`) | V3-10 | FR-013, FR-016, FR-018 |
| Smalle vensters en de telefoon (`ui-v3.md`) | V3-11 | FR-028, FR-071 |
| Fouten in het ontwerp (`ui-v3.md`) | V3-13 | FR-012, FR-022 |
| [De naam van de app](../../kennisbank/knowledge/besluiten/platform/app-naam.md) | V3-14 | FR-006 |
| Windows en Linux (`ui-v3.md`) | V3-15 | FR-029 |
| [Elke pagina heeft de balk en een titel](../../kennisbank/knowledge/besluiten/functies/kop-van-elke-pagina.md) | `kennisbank/kop-van-elke-pagina` | FR-036, FR-037, FR-041, FR-042 |
| [Een toast bevestigt alleen](../../kennisbank/knowledge/besluiten/functies/fouten-op-hun-plek.md) | `kennisbank/fouten-op-hun-plek` | FR-099, FR-102 tot en met FR-105, FR-108 |
| Keuzes tijdens de bouw: tokens, knoppen, links en tags, fouten, kopieerknop (`ui-v3.md`) | geen eigen nummer | FR-008, FR-021, FR-040, FR-045, FR-046, FR-050, FR-068, FR-103, FR-113 |
| [Een eigen reviewer voor ontwerp en teksten](../../kennisbank/knowledge/besluiten/platform/ontwerp-teksten-review.md) | `kennisbank/ontwerp-teksten-review` | FR-168 |
| Regels van `DESIGN.md` | P2, P4, P8, P9, C1 tot en met C7, T2, T4, V2, V6, V7 | FR-051, FR-052, FR-067, FR-069, FR-073, FR-094, FR-124 tot en met FR-127, FR-129, FR-142, FR-143, FR-145, FR-170 |
| Fase 7 van delen op verzoek (werklijst en besluiten) | A26, A37, A45, A51, A59, A62, C5 | FR-150, FR-138, FR-143, FR-096, FR-136, FR-042 |

Vervangen besluiten, die alleen nog de geschiedenis verklaren:

| Besluit | Id | Vervangen door |
|---|---|---|
| [UI v2 vervangt de oude volledig](../../kennisbank/knowledge/besluiten/platform/ui-v2-volledige-vervanging.md) | V2-1 | V3-1 |
| [Sessie en gesprek](../../kennisbank/knowledge/besluiten/functies/sessie-en-gesprek.md) | V2-2 | P47, daarna V3-2 |
| [Eén woord per zaak in de app](../../kennisbank/knowledge/besluiten/functies/woorden-in-de-app.md) | P47 | V3-2. Alleen de regel over hele zinnen in de teksttabel leeft voort (FR-120, FR-121). |
| [Eén begrip Agent](../../kennisbank/knowledge/besluiten/functies/een-begrip-agent.md) | A1 | V3-5 ([één agent](../../kennisbank/knowledge/besluiten/functies/een-agent.md)) en V3-2 |

## Bijlage B. Kleuren en schaduwen

Alle waarden die de app nu gebruikt, licht en donker. "=" betekent: in donker geldt dezelfde waarde. "export" betekent: de
naam staat ook in de export; "alleen app" betekent: de app voegde hem toe. De donkere waarden zijn altijd van de app
(V3-10). De oudere namen die naar deze waarden verwijzen, staan niet in de tabel (BG-16).

| Naam | Licht | Donker | Herkomst |
|---|---|---|---|
| `--bw-white` | `#ffffff` | `#1d1c1a` | export |
| `--bw-stone-50` | `#faf9f7` | `#232220` | export |
| `--bw-stone-100` | `#f5f3ef` | `#201f1d` | export |
| `--bw-stone-125` | `#f4f2ee` | `#2b2a27` | export |
| `--bw-stone-150` | `#f3f2ef` | `#282725` | export |
| `--bw-stone-200` | `#ebe8e3` | `#131211` | export |
| `--bw-stone-600` | `#6b6760` | `#a29c93` | export |
| `--bw-stone-700` | `#52504c` | `#bcb6ad` | export |
| `--bw-stone-900` | `#22211f` | `#e5e0d8` | export |
| `--bw-stone-950` | `#181818` | `#f3efe8` | export |
| `--bw-blue-500` | `#1b1bef` | `#5c5cff` | export |
| `--bw-blue-600` | `#0000d2` | `#4a4aff` | export |
| `--bw-green-600` | `#128547` | `#5fcf98` | export |
| `--bw-amber-600` | `#b46a00` | `#e9a23b` | export |
| `--bw-amber-700` | `#8c5200` | `#f2bd6b` | export |
| `--bw-red-600` | `#b92525` | `#ff8f86` | export |
| `--ds-bg-shell` | `var(--bw-stone-200)` | `var(--bw-stone-200)` | export |
| `--ds-bg-canvas` | `var(--bw-white)` | `var(--bw-white)` | alleen app |
| `--ds-bg-header` | `rgba(255, 255, 255, 0.9)` | `rgba(29, 28, 26, 0.88)` | export |
| `--ds-bg-input` | `var(--bw-white)` | `#232220` | export |
| `--ds-bg-popover` | `var(--bw-white)` | `#262523` | export |
| `--ds-bg-subtle` | `var(--bw-stone-125)` | `var(--bw-stone-125)` | export |
| `--ds-bg-code` | `var(--bw-stone-150)` | `var(--bw-stone-150)` | export |
| `--ds-bg-approval` | `#fdfaf2` | `#2a261d` | export |
| `--ds-bg-field` | `#f8f8f8` | `rgba(255, 250, 240, 0.06)` | alleen app |
| `--ds-bg-shell-hover` | `rgba(255, 255, 255, 0.55)` | `rgba(255, 250, 240, 0.06)` | alleen app |
| `--ds-bg-panel` | `linear-gradient(180deg, var(--bw-stone-50) 0%, var(--bw-stone-100) 100%)` | `linear-gradient(180deg, var(--bw-stone-50) 0%, var(--bw-stone-100) 100%)` | export |
| `--ds-bg-surface` | `linear-gradient(180deg, #ffffff 0%, #f9f7f4 100%)` | `linear-gradient(180deg, #252422 0%, #21201e 100%)` | export |
| `--ds-bg-surface-subtle` | `linear-gradient(180deg, #faf9f8 0%, #f4f2ee 100%)` | `linear-gradient(180deg, #252422 0%, #222120 100%)` | export |
| `--ds-bg-surface-hover` | `linear-gradient(180deg, #ffffff 0%, #f4f4fe 100%)` | `linear-gradient(180deg, #282733 0%, #24232c 100%)` | export |
| `--ds-bg-control` | `linear-gradient(180deg, #ffffff 0%, #f9f8f6 100%)` | `linear-gradient(180deg, #2a2927 0%, #252422 100%)` | export |
| `--ds-bg-control-hover` | `#f5f4f1` | `#2e2d2a` | alleen app |
| `--ds-bg-active-nav` | `linear-gradient(180deg, #ffffff 0%, #fbfaf8 100%)` | `linear-gradient(180deg, #2b2a28 0%, #272624 100%)` | export |
| `--ds-bg-stage` | `linear-gradient(180deg, #f3f0ea 0%, #eae6df 100%)` | `linear-gradient(180deg, #2a2825 0%, #24221f 100%)` | alleen app |
| `--ds-bg-callout` | `#faf9f6` | `#22211f` | alleen app |
| `--ds-bg-error` | `#fdf6f6` | `#2a1d1c` | alleen app |
| `--ds-cta-bg` | `linear-gradient(180deg, var(--bw-blue-500) 0%, var(--bw-blue-600) 100%)` | `linear-gradient(180deg, var(--bw-blue-500) 0%, var(--bw-blue-600) 100%)` | export |
| `--ds-cta-bg-hover` | `linear-gradient(180deg, #2525f6 0%, var(--bw-blue-600) 100%)` | `linear-gradient(180deg, #6a6aff 0%, var(--bw-blue-600) 100%)` | export |
| `--ds-cta-disabled-bg` | `var(--bw-stone-200)` | `#2c2b28` | export |
| `--ds-cta-disabled-ink` | `#7c7872` | `#8f897f` | export |
| `--ds-pill-active-ink` | `#ffffff` | `#ffffff` | export |
| `--ds-avatar` | `#dccfc2` | `#4a4038` | alleen app |
| `--ds-ink` | `var(--bw-stone-950)` | `var(--bw-stone-950)` | export |
| `--ds-ink-body` | `#262626` | `#e9e5de` | export |
| `--ds-t-body-ink` | `var(--bw-stone-900)` | `var(--bw-stone-900)` | export |
| `--ds-ink-muted` | `var(--bw-stone-700)` | `var(--bw-stone-700)` | export |
| `--ds-ink-kicker` | `var(--bw-stone-600)` | `var(--bw-stone-600)` | export |
| `--ds-ink-shell` | `#4a4946` | `#c9c3ba` | alleen app |
| `--panel-body-ink` | `#2c2b28` | `#dfdad2` | export |
| `--blue` | `var(--bw-blue-600)` | `#a3a3ff` | export |
| `--blue-soft` | `rgba(0, 0, 210, 0.08)` | `rgba(163, 163, 255, 0.14)` | export |
| `--blue-fill` | `var(--bw-blue-600)` | `var(--bw-blue-600)` | alleen app |
| `--periwinkle` | `#ccccf6` | `#4b4b8f` | export |
| `--ds-green` | `var(--bw-green-600)` | `var(--bw-green-600)` | export |
| `--ds-green-ink` | `#0e6b39` | `#7ddcab` | alleen app |
| `--green-soft` | `rgba(18, 133, 71, 0.1)` | `rgba(95, 207, 152, 0.12)` | export |
| `--ds-amber` | `var(--bw-amber-600)` | `var(--bw-amber-600)` | export |
| `--ds-amber-ink` | `var(--bw-amber-700)` | `var(--bw-amber-700)` | export |
| `--amber-soft` | `rgba(180, 106, 0, 0.1)` | `rgba(233, 162, 59, 0.12)` | alleen app |
| `--ds-danger` | `var(--bw-red-600)` | `var(--bw-red-600)` | export |
| `--ds-danger-fill` | `var(--bw-red-600)` | `#c93a3a` | alleen app |
| `--ds-danger-soft` | `rgba(185, 37, 37, 0.06)` | `rgba(255, 143, 134, 0.08)` | export |
| `--ds-danger-border` | `rgba(185, 37, 37, 0.18)` | `rgba(255, 143, 134, 0.24)` | export |
| `--diff-del-ink` | `#8f1d1d` | `#ffaaa3` | export |
| `--diff-add-ink` | `#0e6b39` | `#8fe0b6` | export |
| `--diff-del-bg` | `rgba(185, 37, 37, 0.07)` | `rgba(255, 143, 134, 0.1)` | alleen app |
| `--diff-add-bg` | `rgba(18, 133, 71, 0.08)` | `rgba(95, 207, 152, 0.1)` | alleen app |
| `--retry-ink` | `#9a5b13` | `#e9b36b` | export |
| `--trace-fill` | `rgba(247, 245, 241, 0.65)` | `rgba(255, 250, 240, 0.035)` | alleen app |
| `--trace-rule` | `rgba(36, 36, 36, 0.14)` | `rgba(255, 250, 240, 0.16)` | alleen app |
| `--trace-live-rule` | `rgba(0, 0, 210, 0.24)` | `rgba(163, 163, 255, 0.4)` | alleen app |
| `--source-hover-bg` | `#fafaff` | `rgba(163, 163, 255, 0.08)` | alleen app |
| `--slider-track` | `linear-gradient(0deg, rgba(0, 0, 210, 0.2) 0%, rgba(0, 0, 210, 0) 60%), #ececf9` | `linear-gradient(0deg, rgba(163, 163, 255, 0.16) 0%, rgba(163, 163, 255, 0) 60%), #26263a` | alleen app |
| `--slider-fill` | `linear-gradient(0deg, rgba(0, 0, 210, 0.38) 0%, rgba(0, 0, 210, 0) 60%), linear-gradient(90deg, #b8b8f5 0%, #4848e2 52%, #0000d2 100%)` | `linear-gradient(0deg, rgba(0, 0, 0, 0.25) 0%, rgba(0, 0, 0, 0) 60%), linear-gradient(90deg, #5a5aa8 0%, #5c5cf0 52%, #4a4aff 100%)` | alleen app |
| `--slider-thumb` | `radial-gradient(circle at 35% 30%, #ffffff 0%, #fafaff 72%, #f0f0fc 100%)` | `radial-gradient(circle at 35% 30%, #3a3a4a 0%, #2f2f3d 72%, #2a2a36 100%)` | alleen app |
| `--ds-border-hairline` | `rgba(36, 36, 36, 0.07)` | `rgba(255, 250, 240, 0.08)` | export |
| `--ds-border-card` | `rgba(36, 36, 36, 0.09)` | `rgba(255, 250, 240, 0.11)` | export |
| `--ds-border-control` | `rgba(36, 36, 36, 0.11)` | `rgba(255, 250, 240, 0.15)` | export |
| `--ds-border-control-hover` | `rgba(36, 36, 36, 0.18)` | `rgba(255, 250, 240, 0.24)` | alleen app |
| `--ds-border-hover` | `rgba(0, 0, 210, 0.3)` | `rgba(163, 163, 255, 0.45)` | export |
| `--ds-border-approval` | `rgba(180, 106, 0, 0.28)` | `rgba(233, 162, 59, 0.32)` | export |
| `--user-rule` | `#e2dfd9` | `rgba(255, 250, 240, 0.14)` | export |
| `--quote-rule` | `#c6c2ba` | `#57534d` | export |
| `--callout-rule` | `#b5a38e` | `#8a7a66` | export |
| `--ds-shadow-card` | `0 1px 2px rgba(24, 24, 27, 0.04), 0 7px 20px rgba(24, 24, 27, 0.05), inset 0 1px 0 #ffffff` | `0 1px 2px rgba(0, 0, 0, 0.3), 0 7px 20px rgba(0, 0, 0, 0.25), inset 0 1px 0 rgba(255, 250, 240, 0.04)` | export |
| `--ds-shadow-card-hover` | `0 2px 6px rgba(0, 0, 210, 0.06), 0 14px 28px rgba(0, 0, 210, 0.1), inset 0 1px 0 #ffffff` | `0 2px 6px rgba(0, 0, 0, 0.35), 0 14px 28px rgba(74, 74, 255, 0.16), inset 0 1px 0 rgba(255, 250, 240, 0.05)` | export |
| `--ds-shadow-control` | `0 1px 2px rgba(24, 24, 27, 0.05), inset 0 1px 0 #ffffff` | `0 1px 2px rgba(0, 0, 0, 0.35), inset 0 1px 0 rgba(255, 250, 240, 0.04)` | export |
| `--ds-shadow-active-nav` | `0 1px 3px rgba(24, 24, 27, 0.06), 0 4px 10px rgba(24, 24, 27, 0.04), inset 0 1px 0 #ffffff` | `0 1px 3px rgba(0, 0, 0, 0.35), 0 4px 10px rgba(0, 0, 0, 0.2), inset 0 1px 0 rgba(255, 250, 240, 0.05)` | export |
| `--ds-shadow-dock` | `0 2px 6px rgba(15, 23, 42, 0.04), 0 12px 30px rgba(15, 23, 42, 0.08), inset 0 1px 0 #ffffff` | `0 2px 6px rgba(0, 0, 0, 0.3), 0 12px 30px rgba(0, 0, 0, 0.4), inset 0 1px 0 rgba(255, 250, 240, 0.04)` | export |
| `--ds-shadow-float` | `0 2px 6px rgba(15, 23, 42, 0.05), 0 18px 42px rgba(15, 23, 42, 0.13), 0 4px 14px rgba(0, 0, 210, 0.05)` | `0 2px 6px rgba(0, 0, 0, 0.35), 0 18px 42px rgba(0, 0, 0, 0.5)` | export |
| `--ds-shadow-cta` | `0 1px 2px rgba(0, 0, 210, 0.28), 0 6px 16px rgba(0, 0, 210, 0.18), inset 0 1px 0 rgba(255, 255, 255, 0.26)` | `0 1px 2px rgba(0, 0, 0, 0.4), 0 6px 16px rgba(74, 74, 255, 0.28), inset 0 1px 0 rgba(255, 255, 255, 0.18)` | export |
| `--ds-shadow-stuck` | `0 6px 18px rgba(24, 24, 27, 0.08)` | `0 6px 18px rgba(0, 0, 0, 0.4)` | alleen app |
| `--ds-focus-ring` | `0 0 0 3px rgba(0, 0, 210, 0.08), 0 12px 32px rgba(0, 0, 210, 0.1)` | `0 0 0 3px rgba(163, 163, 255, 0.16), 0 12px 32px rgba(0, 0, 0, 0.35)` | export |
| `--ds-header-blur` | `blur(10px)` | = | export |
| `--inverse-surface` | `#242424` | `#f3efe8` | alleen app |
| `--inverse-foreground` | `#ffffff` | `#181818` | alleen app |
| `--inverse-muted-foreground` | `#b8b4ad` | `#5f5955` | alleen app |
| `--inverse-accent` | `#a3a3ff` | `#0000d2` | alleen app |
| `--inverse-hover` | `rgba(255, 255, 255, 0.1)` | `rgba(24, 24, 24, 0.08)` | alleen app |
| `--border-strong` | `rgba(36, 36, 36, 0.6)` | `rgba(255, 250, 240, 0.6)` | alleen app |
| `--selection` | `rgba(0, 0, 210, 0.14)` | `rgba(163, 163, 255, 0.3)` | alleen app |
| `--backdrop` | `rgba(24, 24, 27, 0.36)` | `rgba(0, 0, 0, 0.55)` | alleen app |

Projectkleuren, telkens licht / donker:

| In de app | Bewaard als | Kleur | Achtergrond | Inkt |
|---|---|---|---|---|
| "Jade" | `jade` | `#128547` / `#5fcf98` | `#e6f3ec` / `#13291f` | `#0e6b39` / `#7ddcab` |
| "Gray" | `sage` | `#6b6760` / `#a29c93` | `#f3f2ef` / `#282725` | `#52504c` / `#bcb6ad` |
| "Blue" | `blue` | `#0090ff` / `#0090ff` | `#e6f4fe` / `#0d2847` | `#0d74ce` / `#70b8ff` |
| "Violet" | `violet` | `#6e56cf` / `#6e56cf` | `#f4f0fe` / `#291f43` | `#6550b9` / `#baa7ff` |
| "Amber" | `amber` | `#b46a00` / `#e9a23b` | `#fbf1df` / `#2e2414` | `#8c5200` / `#f2bd6b` |
| "Orange" | `orange` | `#f76b15` / `#f76b15` | `#ffefd6` / `#331e0b` | `#cc4e00` / `#ffa057` |
| "Red" | `tomato` | `#e54d2e` / `#e54d2e` | `#feebe7` / `#391714` | `#d13415` / `#ff977d` |
| "Pink" | `pink` | `#d6409f` / `#d6409f` | `#fee9f5` / `#37172f` | `#c2298a` / `#ff8dcc` |
| "Cyan" | `cyan` | `#00a2c7` / `#00a2c7` | `#def7f9` / `#082c36` | `#107d98` / `#4ccce6` |

Contrast van tekst op de vlakken, berekend uit de waarden hierboven met de formule van WCAG:

| Vlak | Inkt | Gedempt | Kicker | Blauw | Groen | Groen voor tekst | Amber | Amber voor tekst | Rood |
|---|---|---|---|---|---|---|---|---|---|
| Licht, werkplek | 17,8 | 8,0 | 5,6 | 10,9 | 4,7 | 6,6 | 4,2 | 6,3 | 6,3 |
| Licht, shell | 14,5 | 6,6 | 4,6 | 8,9 | 3,8 | 5,4 | 3,4 | 5,2 | 5,1 |
| Donker, werkplek | 14,9 | 8,5 | 6,3 | 7,5 | 8,8 | 10,3 | 7,9 | 9,9 | 7,7 |
| Donker, shell | 16,3 | 9,3 | 6,9 | 8,2 | 9,7 | 11,3 | 8,6 | 10,9 | 8,5 |
| Donker, zwevend | 13,4 | 7,6 | 5,6 | 6,7 | 7,9 | 9,3 | 7,1 | 8,9 | 6,9 |

Verder: wit op de donkere blauwe vulling 5,7:1, wit op de lichte kant van het verloop van de donkere hoofdknop 4,7:1, en
groen voor tekst op een lichtgroene tint 5,8:1.

## Bijlage C. Typeschaal

| Naam | Grootte | Regelhoogte | Gewicht | Letterafstand |
|---|---|---|---|---|
| `text-micro` | 11.5px | 1.4 | 500 |  |
| `text-kicker` | 11px | 15px | 700 | 0.04em |
| `text-caption` | 12px | 1.45 | 500 |  |
| `text-label` | 12px | 1.4 | 600 |  |
| `text-control` | 12.5px | 1.2 | 600 |  |
| `text-nav` | 13px | 1.4 | 600 |  |
| `text-card-title` | 13.5px | 1.45 | 700 |  |
| `text-h4` | 14px | 1.5 | 600 |  |
| `text-prompt` | 15px | 1.5 | 500 |  |
| `text-body` | 16px | 1.7 | 400 |  |
| `text-h3` | 16.5px | 1.48 | 600 | -0.01em |
| `text-lead` | 17px | 1.6 | 400 |  |
| `text-panel-body` | 14px | 1.68 | 400 |  |
| `text-panel-h1` | 19px | 26px | 500 | -0.015em |
| `text-h2` | 19.5px | 1.42 | 600 | -0.015em |
| `text-page-h2` | 20px | 28px | 600 | -0.015em |
| `text-h1` | 28px | 1.28 | 500 | -0.015em |
| `text-display` | 30px | 38px | 500 | -0.02em |

Ernaast bestaan nog acht oudere groottes voor schermen die niet herbouwd zijn (BG-16). Het lettertype is Manrope met de
vormen `ss01` en `cv02`; daarna `-apple-system`, `BlinkMacSystemFont`, `Segoe UI` en `sans-serif`.

## Bijlage D. Vaste maten en tijden

| Wat | Waarde |
|---|---|
| Vensterbalk, zijbalk, kop van een pagina | 50px, 240px, 52px |
| Balk tijdens de eerste start | 40px |
| Leeskolom van een sessie | 720px; 780px vanaf 900px; 840px vanaf 1120px (breedte van de kolom van de sessie) |
| Documentpaneel, minimaal; tekst daarin, maximaal | 380px; 680px |
| Kolom van een pagina | 64rem |
| Titel van een pagina | 30px op 38px, gewicht 500 |
| Zijruimte van de kop | 24px; in een smalle werkplek (tot 520px) 16px links en 12px rechts |
| Knop; icoonknop; op een aanraakscherm | 34 of 28px; 32 of 28px; 44px, op drie plekken 28px (BG-23) |
| Veld; in een groot formulier; op een aanraakscherm | 34px; 44px; 40 en 48px |
| Keuzelijst in een formulier; groot sleutelveld, op een aanraakscherm | 44px; 44px |
| Tekstvak, minimaal | 80px; in een groot formulier 96px |
| Hoeken | knop van één regel en gewoon veld rond; veld in een groot formulier en tekstvak 14px; composer 22px; grote dialoog en bevestiging 18px; werkplek en gewone dialoog 16px; kaart en popover 14px; menu en keuzelijst 12px; rij 9px; menuregel en tooltip 8px; tag 6px |
| Dialoog, breedte | 28rem, groot 42rem; groot formulier 36, 42 of 54rem; bevestiging 24rem |
| Gewone dialoog, plek en hoogte | 12% van boven (groot formulier 8%), hoogstens 84% van het venster; op telefoonbreedte van onderen, hoogstens 92% |
| Bevestiging, plek en hoogte | midden van het venster op elke breedte, met samen 2rem ruimte links en rechts; geen grootste hoogte |
| Menu, minimale breedte; popover, maximale breedte | 242px; 22rem |
| Zijbalk als paneel; documentpaneel als paneel | van links, 240px of 88% van de breedte; van rechts, 36rem (576px) of de hele breedte |
| Grenzen in vensterbreedte | 640px (telefoonbreedte), 920px (zijbalk; documentpaneel naast de projectpagina), 1280px (tweede kolom op For you, alleen met de agent aan) |
| Documentpaneel naast de sessie | als het gebied van de sessie minstens 850px breed is: 448px sessie, 380px paneel en 22px ertussen |
| Focusrand | 2px, 2px van het onderdeel; op een kaart 1,5px met een gloed |
| Vertraging van een tooltip | 400 ms |
| Toast | 3,5 s; met een knop 6 s; hoogstens 3; 8px onder de kop van de pagina |
| Openen: dialoog en popover, bevestiging, menu en keuzelijst, paneel | 240 ms, 150 ms, 180 ms, 200 ms |
| Kaart die verschijnt | 180 ms, 4px omhoog |
| Icoon van een project | 20, 28 of 40px |
| Teken van een sessie; cirkel met initialen | 15px; 26 of 24px |
| Schakelaar | 32 bij 20px |
| Knop die even niet te gebruiken is | 45% zichtbaar; de hoofdknop vlak grijs |

Opgemaakte tekst heeft drie maten: op een kaart, in een antwoord en in het documentpaneel. Een kop staat als grootte,
regelhoogte en gewicht, met tussen haakjes de ruimte erboven en eronder.

| Onderdeel | Kaart | Antwoord | Documentpaneel |
|---|---|---|---|
| Gewone tekst | 14px, regelhoogte 1,65 | 16px, regelhoogte 1,7 | 14px, regelhoogte 1,68, hoogstens 680px breed |
| Ruimte tussen blokken | 0,65em | 20px | 14px |
| Kop 1 | 1,15rem, 1,35, 600 (1,1em / 0,4em) | 28px, 1,28, 500 (28 / 12px) | 19px, 26px, 500 (0 / 12px) |
| Kop 2 | 1,05rem, 1,35, 600 (1,1em / 0,4em) | 19,5px, 1,42, 600 (22 / 4px) | 14,5px, 21px, 600 (22 / 6px) |
| Kop 3 | 1em, 1,35, 600 (1,1em / 0,4em) | 16,5px, 1,48, 600 (18 / 4px) | 13,5px, 20px, 700 (18 / 4px) |
| Kop 4 | als kop 3 | 14px, 1,5, 600 (16 / 2px) | als op een kaart |
| Ruimte tussen regels van een lijst | 0,2em | 6px | 0,2em |
| Citaat | streep van 2,5px links, 14px inspringen, gedempt, geen vulling | gelijk; een kop erin is 1em, 1,45, met 6px eronder | wit vlak met een blauwe streep van 2,5px, rechts hoeken van 10px, 10px boven en onder, 14px opzij |
| Kop van een tabel | 13px, 600, gedempt op een zacht vlak | gelijk | 11px, 700, hoofdletters, 0,04em letterafstand |
| Eerste kolom van een tabel | 600 | 600 | gewoon gewicht (400) |

Overal gelijk:

- Een tabel is 13px met hoeken van 14px en cellen met 8px boven en onder en 12px opzij. Ze scrolt opzij als ze niet past. In
  een antwoord is de regelhoogte 1,5.
- Een codeblok is 12px met regelhoogte 1,6, hoeken van 12px, 12px ruimte boven en onder en 14px opzij.
- Code in een zin is 0,84em, gewicht 500, op een vlak van 5% inkt met hoeken van 5px.
- Een lijst springt 1,35em in, of 1,5em als ze genummerd is. Een scheidingslijn heeft 1,2em ruimte boven en onder.
- Een opmerking in een antwoord heeft een warm vlak, een streep van 2,5px links, rechts hoeken van 10px, 12px ruimte boven en
  onder en 16px opzij.

## Bijlage E. De zin bij elke foutcode

Deze zinnen gelden op elke plek, live en in de demo. De zinnen voor handelingen in de lijst van het team staan bij
[taken](../taken/spec.md), en die voor een gestopte of mislukte teamkennis bij [teamkennis](../teamkennis/spec.md). De
zinnen bij een mislukt antwoord in een sessie horen bij [chat](../chat/spec.md). De code beslist, als een zin daar
verandert.

Alleen met teamkennis aan **[VLAG UIT]** (`bonzaiworkTeamKnowledge`) komen deze codes voor: `author_missing`, `not_own`,
`no_project`, `already_shared`, `not_a_project_folder`, `receive_only`, `job_not_found`, `version_missing`, `share_changed`
en `share_decided`. `unsupported_strategy` komt alleen voor met eigen opslag online aan **[VLAG UIT]**
(`bonzaiworkPersonalRemote`). `brain_not_found` kan met alle schakelaars uit voorkomen, bij My agent en bij "Clean up" van
de taken; de zin gaat dan toch over teamkennis. Alleen met persoonlijke connecties aan **[VLAG UIT]**
(`bonzaiworkPersonalConnections`): `connection_exists`, `invalid_connection`, `unsupported_field`, `connections_store_unreadable`,
`connection_not_turned_off`, `connection_removal_incomplete`, `connection_not_applied` en de drie die met
`connection_sign_in_` beginnen. De vier codes die met `link_` beginnen en `host_key_mismatch` komen alleen voor bij een
opslag op afstand: bij het koppelen ervan, en `host_key_mismatch` ook als de server later een andere sleutel toont. Dat
kan alleen met `bonzaiworkTeamKnowledge` of `bonzaiworkPersonalRemote` aan **[VLAG UIT]**.

| Code | Zin in de app |
|---|---|
| `unauthorized` | "The local server does not recognize this app. Restart Bonzai." |
| `forbidden` | "The local server does not allow this." |
| `read_only` | "This computer is read-only." |
| `write_denied` | "The local server did not allow this change." |
| `workspace_unauthorized` | "This app does not have access to this project." |
| `organization_policy_denied` | "Your organization's policy does not allow this." |
| `organization_model_denied` | "Your organization's policy does not allow this model." |
| `policy_unavailable` | "Your organization's policy cannot be loaded right now. Try again shortly." |
| `invalid_key` | "Paste a Bonzai Key." |
| `key_rejected` | "This Bonzai Key is not accepted. Check it and try again." |
| `litellm_unreachable` | "The server for your agent is not reachable. Check your connection and try again." |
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
| `invalid_mcp_name` | "Use lowercase letters, numbers and hyphens in the name." |
| `invalid_mcp_config` | "This connection is not valid. Check the address or command." |
| `invalid_env_key` | "Use uppercase letters, numbers and underscores in the name." |
| `invalid_payload` | "This information is not valid. Check what you entered." |
| `invalid_json` | "This information is not valid. Check what you entered." |
| `workspace_run_mode_unsupported` | "This run mode is not available in this version." |
| `opencode_unreachable` | "Bonzai is not responding. Try again shortly." |
| `opencode_request_failed` | "Bonzai could not do this. Try again." |
| `invalid_engine_response` | "Bonzai gave an unreadable answer. Try again." |
| `starting` | "Bonzai is still starting. Try again in 30 seconds." |
| `engine_v2_preview_not_running` | "Bonzai is still starting. Try again in 30 seconds." |
| `engine_failed` | "Bonzai could not start. Close Bonzai and open it again." |
| `mcp_tools_not_ready` | "The connection is saved, but is not ready yet. Try again shortly." |
| `feature_disabled` | "This is not available in this version of Bonzai yet." |
| `connection_exists` | "You already have a connection with this name. Choose another name." |
| `invalid_connection` | "This connection is not valid. Check the address or command." |
| `unsupported_field` | "A personal connection is an address or a command. Headers and keys are not supported here." |
| `connections_store_unreadable` | "Your connections cannot be read right now. Close Bonzai and open it again." |
| `connection_not_turned_off` | "This connection could not be turned off in this project, so it stays on. Try again." |
| `connection_removal_incomplete` | "The connection was removed, but some projects still had it. They lose it within a minute." |
| `connection_not_applied` | "The connection did not start again. Try again shortly." |
| `request_aborted` | "The request was stopped." |
| `internal_error` | "The local server stopped unexpectedly. Try again." |
| `invalid_body` | "This information is not valid. Check what you entered." |
| `invalid_folder` | "Choose a folder." |
| `invalid_author` | "Enter a name and email address." |
| `author_missing` | "Enter your name and email address first in Settings › My agent. Your team sees it when you share." |
| `link_invalid` | "Paste the link you received from your administrator; it starts with https://" |
| `link_empty` | "Paste the link you received from your administrator." |
| `link_unsupported` | "This link does not work. Paste the link you received from your administrator; it starts with https://" |
| `link_credentials` | "This link contains a password. Paste the link without a password; your administrator can help." |
| `host_key_mismatch` | "The server identifies itself differently than when you trusted it. Test the link again, and ask your administrator if that is right." |
| `personal_exists` | "You already have My agent." |
| `chat_running` | "A session is still running. Wait until it is done and try again." |
| `cloud_folder` | "This folder is already managed by a cloud service. Choose a folder outside iCloud, OneDrive or Dropbox." |
| `brain_not_found` | "This project has no team knowledge." |
| `invalid_decision` | "Choose take over or reject." |
| `unsupported_strategy` | "This way of combining is not available." |
| `invalid_workspace` | "Choose a project." |
| `invalid_schedule` | "This schedule is not valid. Choose another time." |
| `invalid_routine` | "A routine needs a name and a prompt." |
| `routine_not_found` | "This routine no longer exists." |
| `run_interrupted` | "Bonzai was closed during this run." |
| `run_start_failed` | "This run could not start. Try again." |
| `run_prompt_failed` | "The prompt of this run did not arrive. Try again." |
| `run_lost` | "The end of this run did not come in. Open the session to see how far it got." |
| `model_unavailable` | "This model is not available for this project. Choose another model." |
| `invalid_date` | "This date is not valid. Choose another day." |
| `todo_not_found` | "This task is no longer there. The list has been updated." |
| `invalid_todo` | "A task needs text." |
| `project_not_found` | "This project has no task list of its own in My agent." |
| `no_personal_brain` | "Your agent is not ready yet, so there is no place for this task." |
| `not_own` | "This task is already with the team." |
| `no_project` | "This task does not belong to a project, so there is no team to share with." |
| `today_off` | "Your agent is off. Turn it on in Settings › For you and Tasks." |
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
| `unsupported` | "This is not available in this version of Bonzai yet." |
| `team_context_blocked` | "Bonzai couldn't prepare this project safely. Reopen the project and try again." |
| `invalid_response` | "The local server sent an unexpected answer. Try again." |
| `done_unread` | "This went through, but the answer could not be read. Refresh the list." |
| `question_answered` | "This question has already been answered." |
| `folder_required` | "Choose a folder for your agent." |
| `invalid_url` | "This is not a valid link. Use a web address that starts with https://" |
| `open_failed` | "The link did not open in your browser. Try again." |
| `skill_permission` | "This skill asks for permission first. Nothing was sent; allow the skill and send again." |
| `skill_denied` | "This skill is not allowed in this project. Nothing was sent." |
| `today_unavailable` | "This version of the local server does not have For you and Tasks yet. Update Bonzai." |
| `dreaming_killed` | "Dreaming is turned off for Bonzai on this computer." |
| `not_ready` | "The report is not ready yet. Try again shortly." |
| `network` | "The local server is not reachable. Check that Bonzai is still running." |

Codes waarvan de zin bij een scherm hoort:

| Code | Zin in de app |
|---|---|
| `invalid_name` | "This name cannot be used for a folder. Use letters or numbers." |
| `name_too_long` | "This name is too long. Keep it to 80 characters or fewer." |
| `project_exists` | "A project with this name already exists, perhaps among the archived projects. Choose another name." |
| `personal_missing` | "Your agent is not ready yet. Refresh the page and try again." |
| `already_shared` | "This project already has team knowledge." |
| `not_a_project_folder` | "Only a project in My agent can receive team knowledge." |
| `receive_only` | "The team knowledge is receive-only; you cannot send anything here." |
| `job_not_found` | "Adding was interrupted. Try again." |
| `proposal_not_found` | "This proposal no longer exists. Check whether there is a new proposal." |
| `version_missing` | "This proposal has changed. Review it again." |
| `share_changed` | "This proposal has changed. Review it again." |
| `share_decided` | "This proposal has already been handled." |
| `connection_sign_in_failed` | "Sign-in didn’t finish. Choose Sign in again to retry." |
| `connection_sign_in_expired` | "Sign-in expired. Choose Sign in again to retry." |
| `connection_sign_in_unavailable` | "This connection doesn’t offer browser sign-in. Check how it’s set up." |

Een notitie van het team terugzetten **[VLAG UIT]** (`bonzaiworkTeamKnowledge`):

| Situatie of code | Zin in de app |
|---|---|
| `offline` | "Not put back: there is no connection to the team. Try again when you are online." |
| `share_failed` | "Not put back: this could not be sent to the team. Try again." |
| `refused_secret` | "Not put back: that version contains something that looks like a password or key." |
| `would_remove`: de wijziging maakte de notitie aan | "Not put back: \<notitie> did not exist before this change. If you want to remove something, change the note instead." |
| `note_changed`: iemand wijzigde de notitie intussen | "Not put back: someone changed \<notitie> in the meantime. Review the newest version first." |
| `commit_not_found` | "This change is no longer in the team's history, or did not affect this note. Reload the page and try again." |
| `nothing_to_restore` | "This note is already the same on the team. Nothing was put back." |

Zonder code of met een onbekende code gelden de zinnen in FR-133, FR-134 en FR-106.
