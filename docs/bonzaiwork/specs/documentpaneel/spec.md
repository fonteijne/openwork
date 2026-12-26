# Het documentpaneel en bestandslinks: specificatie

Wat er gebeurt als de gebruiker een bestand van een project naast zijn werk opent, en waar een link in een antwoord of
document heen gaat. Hoe het gebouwd is, staat in [plan.md](plan.md).

| | |
|---|---|
| **Status** | Gebouwd en in `nightly`, zonder eigen schakelaar (`V3-1`). Het paneel met tabbladen kwam op 18 december 2026 (stap 4e van v3), het tabblad voor webpagina's dezelfde dag (stap 6). De delen over bestanden van het team staan achter `bonzaiworkTeamKnowledge`, die standaard uit staat. |
| **Peildatum** | 25 december 2026. De code is gelezen op commit `986ab2457`. De app is niet gestart en er zijn geen tests gedraaid voor deze specificatie. |
| **Bronnen** | [`ui-v3.md`](../../ui-v3.md) (leidend: `V3-1`, `V3-9`, `V3-12`, stap 4e, 4f en 6); [`ontbrekende-server-routes.md`](../../ontbrekende-server-routes.md) ("Draft"); [`ui-ux-overhaul.md`](../../ui-ux-overhaul.md) §6 (het open bestand in het adres); [`frontend-contract.md`](../../frontend-contract.md) §5.4 (verouderd); de [werklijst van fase 7](../../to-do/delen-op-verzoek-fase7/werklijst.md); het [ontwerpsysteem](../../design-system/README.md) (PanelTab, PanelMarkdown, ArtifactCard, FileOutputCard, SourceChip, FileChip, CodeCard); [`DESIGN.md`](../../../../DESIGN.md) |
| **Besluiten** | In de kennisbank en in `ui-v3.md`; per eis in bijlage A |
| **Grenst aan** | [chat](../chat/spec.md) (het sessiescherm, het werkspoor, de wijzigingskaart), [sessies](../sessies/spec.md) (de kop van een sessie, waarin de knop "Show file" staat), [projecten](../projecten/spec.md) (de projectpagina en het tabblad Files als lijst), [my-agent-opslag](../my-agent-opslag/spec.md) en [teamkennis](../teamkennis/spec.md) (geschiedenis en terugzetten, bestanden van het team), [my-agent](../my-agent/spec.md) (de pagina My agent), [app-shell](../app-shell/spec.md) (Terug en Vooruit, vensterbreedte), [desktop-en-verpakking](../desktop-en-verpakking/spec.md) (wat de schil met links en mappen doet), [project-chat-root](../project-chat-root/spec.md) (sessies in de root van My agent), [releaseschakelaars](../releaseschakelaars/spec.md), [frontend-contract-en-demo](../frontend-contract-en-demo/spec.md), [ontwerpsysteem-en-teksten](../ontwerpsysteem-en-teksten/spec.md) |
| **Beslist door** | de eigenaar van BonzaiWork |

## Hoe je dit leest

- `spec.md` zegt wat het product doet en waarom, `plan.md` hoe het gebouwd is. Een volgende ronde begint hier: eerst de
  specificatie, dan het plan, dan de code.
- De specificatie beschrijft wat er nu is, niet wat er moet komen. Waar een document en de code verschillen, volgt ze de
  code en noemt ze het verschil in §13. Een zwakke plek in de code staat in §12: dat is geen gewenst gedrag.
- Teksten van de app staan in het Engels tussen aanhalingstekens, zoals de app ze toont. `<titel>` is een ingevulde waarde.
- Nummers: `US` gebruikersverhaal, `FR` functionele eis, `NFR` niet-functionele eis, `SC` succescriterium, `RG` randgeval,
  `BG` bekende grens, `K` tegenspraak, `OV` open vraag.
- Tussen haakjes staat waar een eis vandaan komt: een besluit (`V3-9`), een regel uit `DESIGN.md` (`S5`), een punt uit de
  werklijst van fase 7 (`A15`, `A16`, `B2`), een bouwstap van v3 (`stap 4e`), of `code` als alleen de code het zegt.
- "Afgeleid" betekent: het volgt uit de code, maar geen test bewijst het en het is niet in een draaiende app gezien.
- Merktekens in deze specificatie:
  - **[VLAG UIT]** gebouwd, achter een schakelaar die standaard uit staat: `bonzaiworkTeamKnowledge`, tenzij er een andere bij
    staat;
  - **[DEMO]** geldt alleen in de demo;
  - **[VOORSTEL]** niet gebouwd;
  - **[OPEN]** de eigenaar moet nog beslissen;
  - **[NIET GEMETEN]** niet getest op dat platform of met het echte systeem.

## 1. In het kort

De AI schrijft documenten en verwijst ernaar. De gebruiker wil die lezen zonder zijn sessie te verlaten. Daarvoor is het
documentpaneel: een vlak rechts naast de sessie of de projectpagina, met een tabblad per geopend bestand.

Na een beurt staat onder het antwoord een kaart per bestand dat de AI met een bewerkhulpmiddel schreef of wijzigde, met de knop
"Open beside reply". Een bestand dat met een script of via de shell ontstond, krijgt geen kaart (BG-20). Het paneel opent nooit vanzelf. Het opent ook vanaf een bron, een wijzigingskaart, een link in een antwoord, een rij
in het tabblad Files of een recent bestand.

Een notitie in Markdown staat er opgemaakt. Een HTML-bestand draait er als webpagina, afgesloten van de app. Andere tekst
staat er zoals hij in het bestand staat. Afbeeldingen, pdf's en Office-bestanden toont het paneel niet; dan staat er één zin.
Het paneel is alleen om te lezen.

Welk bestand open is, staat in het adres van de app. Daarom staat het er na herladen nog, en blijft het open als de gebruiker
naar een andere sessie in hetzelfde project gaat. De breedte van het paneel is te slepen en blijft bewaard op het apparaat.

Een link in een antwoord gaat naar een van drie plekken. Markdown binnen het project opent in het paneel. Een webadres of
mailadres gaat naar het eigen programma van de gebruiker. Voor de rest heeft de app geen eigen gedrag: dan beslist de desktop-app,
en die opent ook lokale bestanden (BG-01, BG-15, BG-16).

## 2. Waarom

**Het probleem.** De gebruikers zijn niet technisch en werken met de AI aan documenten. Zonder paneel moeten zij het bestand
zelf in een map zoeken en in een ander programma openen, en raken zij het antwoord kwijt waar het bij hoort.

**Uitgangspunten.**

1. **Niets opent vanzelf** (`S5`). Een resultaat biedt een knop aan. Het verspringt niet, neemt de focus niet over en opent
   geen paneel, omdat de gebruiker misschien nog leest of typt.
2. **De sessie blijft staan.** Het bestand staat ernaast. De sessie houdt een leesbare breedte, en het openen van een bestand is
   geen stap in Terug en Vooruit.
3. **Werk van de AI is niet vertrouwd.** Een webpagina die de AI maakte, kan alles bevatten. Haar scripts mogen werken, maar
   ze bereiken niets van de app (`V3-9`). Tekst uit bestanden en antwoorden wordt ontdaan van scripts. Niet alles wat van buiten
   kan laden of iets buiten de app kan openen, is daarmee weg (BG-15, BG-16, BG-18).
4. **Geen vakwoorden en geen interne mappen.** "Markdown" staat niet als type bij een document (`B2`), velden boven een
   notitie zijn in het paneel onzichtbaar (`A16`; uitzondering FR-045), en van een bestand van het team ziet de gebruiker nooit de map waarin het project het
   bewaart (`A15`). Wel ziet hij dat het van het team is en alleen te lezen.
5. **Wat niet kan, is er niet.** Zonder desktop-app is er geen knop "Show in folder". Een uitgeschakelde knop is bewust niet
   overgenomen, want de app draait altijd in het bureaubladvenster, waar de knop er is (`ui-v3.md`, "Na de reviews van stap 4").
   `V2-6` wil een functie zonder server zichtbaar op slot; daar valt dit dus niet onder.
6. **Een fout staat op haar plek.** Een bestand dat niet laadt, zegt dat in het paneel, met "Retry". Een link die niet opent,
   heeft geen eigen plek en staat bovenaan de werkplek.

**Waarom weblinks buiten de app openen.** Een willekeurige website laadt niet in een frame in de app; daarvoor is een
browservenster in de desktopschil nodig, en dat is er niet. Ook als het er komt, blijft inloggen in de browser van het systeem
(`V3-9`).

**Waarom het adres.** In het eerste ontwerp stond het bestand al in het adres, zodat het een wisseling van sessie en Terug
overleeft (`ui-ux-overhaul.md` §6). Dat bleef in v3.

## 3. Begrippen

| Begrip | In de app | In code en docs | Betekenis |
|---|---|---|---|
| Documentpaneel, paneel | "Opened file" (naam voor de schermlezer) | `DocumentPanel`, zijpaneel, sidecar (oud) | Het vlak rechts naast de sessie of de projectpagina die een bestand toont |
| Tabblad van het paneel | de titel van het document | `PanelTab` | Eén geopend bestand in het paneel. Iets anders dan een tabblad van het venster ([app-shell](../app-shell/spec.md)) of van een project |
| Webpagina in het paneel | "Web page: <titel>" | `BrowserPane`, "tabblad Browser", "de browser in de app" | Een HTML-bestand van het project dat in het paneel draait. Geen browser voor internet |
| Opgeleverd document | "What this session produced" | `deliveredDocuments` | Een bestand van het project dat de AI in een beurt met een bewerkhulpmiddel van de engine schreef of wijzigde |
| Documentkaart | "Open beside reply" | `DocumentCard`; in het ontwerp ArtifactCard en FileOutputCard | De kaart onder een antwoord, één per opgeleverd document |
| Bron | "Sources" | `SessionSource`, `SourceChip` | Een bestand, webpagina, zoekopdracht of notitie die de AI gebruikte ([chat](../chat/spec.md)) |
| Bestandslink | – | `markdownLinkTarget` | Een link in tekst die naar een Markdown-bestand in het project wijst |
| Regel boven het document | het pad | `document-source`, kicker | De kleine regel boven de titel die zegt waar het document staat |
| Velden boven een notitie | – | frontmatter | Het blok tussen twee regels `---` bovenaan een notitie |
| Bestand van het team **[VLAG UIT]** | "From your team · read-only" | pad onder `_gedeeld/` | Een bestand uit de teamkennis van het project ([teamkennis](../teamkennis/spec.md)) |
| Sheet | – | `Sheet` | Het paneel als laag over de inhoud, van rechts, als er geen plaats naast is |
| Balk met tabbladen | – | bovenste rij van `DocumentPanel` | De balk bovenaan het paneel: de tabbladen, "Show in folder", "Reload" en "Close" |
| Adresbalk | "Address" (naam voor de schermlezer) | `BrowserPane` | De balk met wereldbol en pad boven een webpagina in het paneel. Alleen om te lezen |
| Desktopschil, schil | – | `apps/desktop/electron` | Het deel van de desktop-app (van OpenWork) om het venster heen: het opent links, mappen en programma's. Niet de shell van de app uit [app-shell](../app-shell/spec.md) |
| Bewerkhulpmiddel | – | `write`, `edit`, `multiedit`, `patch`, `apply_patch` | De hulpmiddelen van de engine waarmee de AI een bestand schrijft of wijzigt. De shell, een script en een hulpmiddel van een connectie horen er niet bij |

Twee woorden betekenen meer dan één ding:

- **Draft** ("Draft" op een documentkaart) betekent: in deze sessie geschreven of gewijzigd. Het is geen status van het bestand;
  de server kent die niet (`ontbrekende-server-routes.md`).
- **Browser** is in oudere documenten het tabblad in het paneel. De browser van de gebruiker heet hier "de systeembrowser".

## 4. Doelen en wat er bewust niet is

**Doelen**

- **D-1** Een document van het project lezen naast het antwoord waar het bij hoort (`stap 4e`).
- **D-2** De gebruiker bepaalt wat er opent en wanneer (`S5`).
- **D-3** Het open bestand overleeft herladen en een andere sessie in hetzelfde project (`ui-ux-overhaul.md` §6).
- **D-4** Een webpagina van de AI is te bekijken zonder dat zij bij de app kan (`V3-9`).
- **D-5** Met de vlag `bonzaiworkTeamKnowledge` uit (de stand van de eerste release) is er geen weg waarlangs een bestand van
  het team in beeld komt, ook niet via een oud adres (`teamkennis/OV-01`).

**Bewust niet gebouwd**

- **Websites in het paneel.** Een willekeurige website laadt niet in een frame; dat vraagt een browservenster in de desktopschil
  (`V3-9`, "Nog open na stap 6").
- **Aanmelden in de app.** Elke aanmeldpagina opent in de systeembrowser, ook als weblinks later in de app openen (`V3-9`).
- **Vanzelf openen** van een document dat de AI net schreef (`S5`).

**Niet gebouwd**

- **Een afbeeldingenviewer** **[VOORSTEL]**. `V3-12` wil hem; stap 4f zegt "nog open", omdat er nog geen afbeeldingen in
  antwoorden komen.
- **De bestandsnaam boven een codeblok** **[VOORSTEL]** (stap 4f, "nog open").
- **Bewerken in het paneel**, zoeken in een document, springen naar een regel of paragraaf, en kleuren per programmeertaal.
  Reden niet vastgelegd.
- **Een bestand openen in zijn eigen programma, of downloaden.** Het ontwerp heeft "Open" en "Download" op de kaart van een
  Office-bestand; de app niet. Reden niet vastgelegd.
- **De broncode van een HTML-bestand tonen.** Reden niet vastgelegd.
- **Tabbladen bewaren na herladen.** Reden niet vastgelegd.

## 5. Wie ermee te maken heeft

| Rol | Wat hij doet |
|---|---|
| Gebruiker | Opent, leest en sluit bestanden, verandert de breedte, volgt links. |
| De AI | Schrijft bestanden, en links in antwoorden en documenten. Opent zelf nooit het paneel. |
| De server | Leest de inhoud van een tekstbestand in de map van het project of van de sessie, en weigert een pad dat daarbuiten valt (NFR-03). |
| De desktopschil | Toont een bestand in Finder, Explorer of de bestandsbeheerder van Linux, opent mappen en geeft weblinks aan de systeembrowser. Opent ook elke link die de app niet zelf afhandelt (BG-01, BG-16). |
| Het team **[VLAG UIT]** | Levert bestanden die in het paneel alleen te lezen zijn. |

## 6. Gebruikersverhalen en acceptatiescenario's

P1 is de kern. Bij elk verhaal staat hoe het los te toetsen is. Waar geen test bestaat, is het een handeling in de app.

### US-1 Een document openen dat de AI net schreef (P1)

Als gebruiker wil ik na een antwoord meteen kunnen lezen wat de AI maakte, zonder het antwoord kwijt te raken.

**Waarom P1.** Dit is waarvoor het paneel bestaat.
**Los te toetsen.** `session-model.test.ts` bewijst welke bestanden een kaart krijgen en hoe ze heten. De kaart zelf heeft geen
test: laat de AI een notitie schrijven en klik op de knop.

1. **Gegeven** een beurt waarin de AI twee bestanden van het project met een bewerkhulpmiddel schreef, **wanneer** de beurt klaar
   is, **dan** staan er onder het antwoord twee kaarten, elk met de titel van het document, "Draft" en de knop "Open beside reply".
2. **Gegeven** die kaarten, **wanneer** de gebruiker niets doet, **dan** opent er niets.
3. **Gegeven** een kaart, **wanneer** de gebruiker op "Open beside reply" klikt, **dan** opent het bestand in het paneel en
   blijft de sessie staan. De knop wordt blauw en zegt "Opened in panel".
4. **Gegeven** een beurt die nog loopt, of die op een antwoord of toestemming wacht, **dan** staan er nog geen kaarten.
5. **Gegeven** dat de AI hetzelfde bestand drie keer wijzigde in één beurt, **dan** staat er één kaart.
6. **Gegeven** dat de AI een bestand buiten het project schreef, **dan** krijgt het geen kaart: het kan niet in het paneel.
7. **Gegeven** een Word-bestand dat de AI met een bewerkhulpmiddel wijzigde, **dan** heeft de kaart een blauw label met de extensie
   en staat er "Draft · Word". Openen geeft "No preview is available for this file" (US-2, scenario 6). Maakte de AI het met een
   script, zoals bij Word-, Excel- en pdf-bestanden voor de hand ligt, dan is er geen kaart (BG-20).
8. **Gegeven** een sessie die iets opleverde en een gesloten paneel, **wanneer** de gebruiker in de kop van de sessie op "Show
   file" klikt, **dan** opent het eerste document van de nieuwste afgeronde beurt die iets opleverde. Dezelfde knop heet daarna
   "Hide file".
9. **Gegeven** een sessie zonder opgeleverd document en zonder open bestand, **dan** is die knop er niet.
10. **Gegeven** een beurt die de gebruiker stopte nadat er één bestand geschreven was, **dan** staat er voor dat bestand een kaart.

### US-2 Een bestand lezen in het paneel (P1)

Als gebruiker wil ik een notitie zien zoals ze bedoeld is, en bij een ander bestand weten waar ik aan toe ben.

**Waarom P1.** Een paneel dat een document slecht toont, is geen reden om in de app te blijven.
**Los te toetsen.** `document-panel.test.tsx` (Markdown blijft Markdown) en `session-model.test.ts` (titels, velden boven een
notitie, typen). De rest met de hand: open een `.md`, `.csv`, `.pdf` en een verwijderd bestand.

1. **Gegeven** een notitie in Markdown, **wanneer** zij opent, **dan** staat zij er opgemaakt, bovenaan begonnen, met tekst van
   hooguit 680 px breed, hoe breed het paneel ook is.
2. **Gegeven** een notitie met velden tussen `---` bovenaan, **dan** zijn die velden niet te zien.
3. **Gegeven** een notitie die begint met `# Plan voor januari`, **dan** heet het tabblad "Plan voor januari". Zonder zo'n kop
   heet het naar het bestand, zonder extensie.
4. **Gegeven** `map/data.csv`, **dan** staat de tekst er in vaste letterbreedte, met "map/data.csv · CSV" erboven. Een lange
   regel schuift opzij.
5. **Gegeven** een bestand dat nog laadt, **dan** staan er vier grijze balken.
6. **Gegeven** een afbeelding, pdf of Office-bestand, een bestand zonder extensie of een tekstbestand boven 5.000.000 bytes,
   **dan** staat er "No preview is available for this file (<grootte>)." Zie BG-04 voor de grootte.
7. **Gegeven** een tekstbestand dat niet meer bestaat, **dan** staat er "This file no longer exists." met "Retry". Bij een andere
   soort bestand staat er de zin van scenario 6, ook als het weg is (RG-01).
8. **Gegeven** die fout, **wanneer** de gebruiker op "Retry" klikt en het bestand er weer is, **dan** staat de inhoud er.
9. **Gegeven** een codeblok in een notitie, **wanneer** de gebruiker op de kopieerknop klikt, **dan** staat de code op het
   klembord en is er 1,5 seconde een vinkje te zien.

### US-3 Een link volgen (P1)

Als gebruiker wil ik op een link in een antwoord of document kunnen klikken en op de juiste plek uitkomen.

**Waarom P1.** De AI verwijst voortdurend naar bestanden en websites. Een link die niets doet, lijkt een kapotte app.
**Los te toetsen.** `file-links.test.ts` (elke vorm van een pad) en `markdown.test.ts` (wat naar buiten mag). De hele weg van
Markdown tot klik heeft geen test: met de hand in de desktop-app.

1. **Gegeven** `[Plan](Notes/Plan.md)` in een antwoord, **wanneer** de gebruiker klikt, **dan** opent `Notes/Plan.md` in het
   paneel.
2. **Gegeven** een link met het volledige pad naar dat bestand, als `/…/Notes/Plan.md` of `file:///…` (ook `file:///C:/…`),
   **dan** opent hetzelfde bestand. Een kaal pad met een schijfletter (`C:\…\Notes\Plan.md`) hoort dat ook te doen, maar doet
   niets (BG-17).
3. **Gegeven** een link `../Ideas.md` in het open document `Notes/2026/Week.md`, **dan** opent `Notes/Ideas.md` als nieuw
   tabblad: de link telt vanaf de map van dat document.
4. **Gegeven** een link naar een website, **dan** opent die in de systeembrowser. De app blijft staan.
5. **Gegeven** een mailadres, **dan** opent het mailprogramma.
6. **Gegeven** een weblink die niet opent, **dan** staat bovenaan de werkplek "The link did not open in your browser. Try
   again."
7. **Gegeven** een browser die er langer dan 4 seconden over doet, **dan** komt er geen foutmelding: hij start nog.
8. **Gegeven** een link met `javascript:`, **dan** gebeurt er niets.
9. **Gegeven** een link naar een bestand van het project dat geen Markdown is, zoals `Notes/budget.xlsx`, **dan** opent het
   paneel niet. Wat er wel gebeurt: BG-01 en BG-02.
10. **Gegeven** het kale pad `Notes/Plan.md` in de tekst, zonder link, **dan** is het niet aan te klikken (FR-060).

### US-4 Een webpagina van de AI bekijken (P1)

Als gebruiker wil ik een pagina die de AI maakte zien werken, zonder risico voor mijn gegevens in de app.

**Waarom P1.** De inhoud is niet vertrouwd. Zonder afscherming kan een pagina de app overnemen.
**Los te toetsen.** `document-panel.test.tsx`: de pagina draait met alleen het recht om scripts uit te voeren.

1. **Gegeven** een `.html`- of `.htm`-bestand van het project, **wanneer** het opent, **dan** staat de pagina er zoals een
   browser haar toont, op wit, onder een adresbalk met een wereldbol en het pad in het project.
2. **Gegeven** een script in die pagina, **dan** werkt het binnen de pagina. Het bereikt geen cookies, opslag of venster van de
   app.
3. **Gegeven** een pagina met `<title>`, **dan** heet het tabblad zo. Het tabblad heeft een wereldbol.
4. **Gegeven** de adresbalk, **wanneer** de gebruiker er een adres in wil typen, **dan** kan dat niet: het is geen invoerveld.
5. **Gegeven** een pagina die een stylesheet of afbeelding uit het project laadt met een relatief pad, **dan** ontbreekt die
   (afgeleid, BG-05).

### US-5 De nieuwste inhoud zien (P2)

Als gebruiker wil ik zien wat de AI net in het open bestand veranderde.

**Waarom P2.** Het document is ook te sluiten en opnieuw te openen.
**Los te toetsen.** Geen test. Open een notitie, wacht 10 seconden en laat de AI haar wijzigen: na de beurt hoort de nieuwe tekst er
te staan. Laat de AI haar daarna via de shell wijzigen: de oude tekst blijft staan tot een klik op "Reload".

1. **Gegeven** een open bestand dat intussen gewijzigd is, **wanneer** de gebruiker op "Reload" klikt, **dan** draait het
   pictogram, blijft de oude tekst staan tot de nieuwe er is, en staat daarna de nieuwe tekst er.
2. **Gegeven** dat het ophalen loopt, **wanneer** de gebruiker nog eens klikt, **dan** gebeurt er niets extra.
3. **Gegeven** een bestand dat langer dan 10 seconden geleden gelezen is, **wanneer** de gebruiker het opnieuw opent, **dan** leest
   de app het vanzelf opnieuw. Terugkeren naar het venster is in de desktop-app waarschijnlijk niet genoeg (BG-06).
4. **Gegeven** dat de AI het open bestand in een sessie met een bewerkhulpmiddel wijzigt, **dan** verandert het paneel niet tijdens de
   beurt. Na de beurt staat de nieuwe tekst er vanzelf, als de inhoud op dat moment ouder was dan 10 seconden (afgeleid, FR-019).
   Was zij jonger, dan blijft de oude tekst staan (BG-06).
5. **Gegeven** dat de AI het open bestand via de shell of een script wijzigt, **dan** verandert het paneel niet vanzelf, ook niet na
   de beurt. De nieuwe tekst komt met "Reload" of bij heropenen (BG-06).

### US-6 Meer bestanden naast elkaar houden (P2)

Als gebruiker wil ik wisselen tussen de documenten die ik open heb.

**Waarom P2.** Met één document tegelijk werkt het paneel ook.
**Los te toetsen.** Geen test voor sluiten en volgorde. Open drie bestanden en sluit ze één voor één.

1. **Gegeven** een open bestand A, **wanneer** de gebruiker B opent, **dan** staat B in beeld en blijft A als tabblad links
   ervan staan.
2. **Gegeven** A, B en C met B in beeld, **wanneer** de gebruiker B sluit, **dan** komt C in beeld. Is er rechts niets, dan komt
   het tabblad links in beeld.
3. **Gegeven** A en B met B in beeld, **wanneer** de gebruiker A sluit, **dan** blijft B in beeld.
4. **Gegeven** één tabblad, **wanneer** de gebruiker het sluit, **dan** sluit het paneel.
5. **Gegeven** drie tabbladen, **wanneer** de gebruiker op "Close" in de balk met tabbladen klikt en later in dezelfde sessie weer
   een bestand opent, **dan** staan de drie er weer.
6. **Gegeven** open tabbladen in de ene sessie, **dan** heeft een andere sessie haar eigen rij, met alleen het bestand dat
   meekwam (US-7).
7. **Gegeven** meer tabbladen dan er passen, **dan** schuift de rij opzij.

### US-7 Het bestand blijft open waar het hoort (P2)

Als gebruiker wil ik mijn document houden terwijl ik in hetzelfde project verder ga.

**Waarom P2.** Zonder dit werkt lezen in één sessie wel.
**Los te toetsen.** `file-link.test.ts` (adres lezen en schrijven) en `router.test.ts` (het adres van de pagina verandert niet).
Het meenemen naar een andere sessie heeft geen test.

1. **Gegeven** `Notes/Plan.md` open, **dan** eindigt het adres op `?bestand=Notes/Plan.md`.
2. **Gegeven** een open bestand, **wanneer** de app herlaadt, **dan** is het bestand weer open. De andere tabbladen zijn weg.
3. **Gegeven** een open bestand, **wanneer** de gebruiker naar een andere sessie of naar de pagina van hetzelfde project gaat,
   **dan** blijft het open.
4. **Gegeven** een open bestand, **wanneer** de gebruiker naar een ander project of naar een pagina zonder project gaat, **dan**
   sluit het. Bij terugkomst is het dicht.
5. **Gegeven** dat de gebruiker net een bestand opende, **wanneer** hij Terug kiest, **dan** gaat hij naar de vorige pagina:
   openen was geen stap. Ligt die in hetzelfde project, dan blijft het bestand open.

### US-8 De plaats en de breedte kiezen (P2)

Als gebruiker wil ik zelf bepalen hoeveel ruimte het document krijgt.

**Waarom P2.** De standaardbreedte is bruikbaar.
**Los te toetsen.** Geen test. Sleep de greep, herlaad, en maak het venster smal.

1. **Gegeven** een sessie met minstens 850 px ruimte, **wanneer** een bestand opent, **dan** staat het paneel rechts naast de
   sessie, met een greep ertussen.
2. **Gegeven** de greep, **wanneer** de gebruiker naar links sleept, **dan** wordt het paneel breder, tot de sessie 448 px over
   heeft. Naar rechts wordt het smaller, tot 380 px.
3. **Gegeven** een gekozen breedte, **wanneer** de app opnieuw start, **dan** is het paneel weer zo breed.
4. **Gegeven** de greep, **wanneer** de gebruiker dubbelklikt, **dan** krijgt het paneel zijn standaardbreedte.
5. **Gegeven** de greep met de focus, **wanneer** de gebruiker ← of → drukt, **dan** wordt het paneel 16 px breder of smaller.
6. **Gegeven** minder dan 850 px, **dan** schuift het paneel van rechts over de sessie. Ernaast klikken of Escape sluit
   het bestand.
7. **Gegeven** een breed gekozen paneel en een venster dat smaller wordt, **dan** wordt het paneel zo veel smaller dat de sessie
   448 px houdt. De gekozen breedte komt terug als er weer ruimte is.
8. **Gegeven** een gebruiker die midden in een lang antwoord leest, **wanneer** hij een bestand opent, sluit of breder maakt, **dan**
   blijft de sessie staan bij wat hij las, ook al loopt de tekst anders.

### US-9 Een bestand openen vanaf een andere plek (P2)

Als gebruiker wil ik elk bestand van mijn project op dezelfde manier openen, waar ik het ook zie.

**Waarom P2.** De weg via het antwoord is er al.
**Los te toetsen.** `files-tab.test.tsx` voor de rijen. De rest met de hand, langs de tabel in FR-041.

1. **Gegeven** het tabblad Files, **wanneer** de gebruiker een rij kiest, **dan** opent het bestand naast de pagina en is de rij
   gemarkeerd.
2. **Gegeven** de projectpagina met een open bestand, **wanneer** de gebruiker een ander tabblad van het project kiest, **dan**
   sluit het bestand. Komt hij vanuit een sessie met een open bestand meteen op zo'n tabblad, dan blijft het open.
3. **Gegeven** een bron onder "Worked" die een bestand is, **wanneer** de gebruiker erop klikt, **dan** opent het bestand en is de
   bron blauw zolang het open is. Een webpagina als bron opent in de systeembrowser.
4. **Gegeven** een wijzigingskaart, **wanneer** de gebruiker op "View" klikt, **dan** opent het gewijzigde bestand.
5. **Gegeven** een bijlage bij een eigen bericht, een zoekopdracht of een notitie uit My agent of de teamkennis als bron,
   **dan** is er niets om op te klikken.

### US-10 Een bestand van het team lezen (P2) **[VLAG UIT]**

Als teamlid wil ik een notitie van het team lezen, en weten dat ik haar hier niet kan veranderen.

**Waarom P2.** Teamkennis zit niet in de eerste release.
**Los te toetsen.** `file-link.test.ts` (het adres), `document-panel.test.tsx` (de vlag uit) en `files-tab.test.tsx` (geen
mapnamen).

1. **Gegeven** de vlag aan, **wanneer** een bestand van het team opent, **dan** staat er "From your team · read-only" boven, geen
   pad, en is "Show in folder" er niet.
2. **Gegeven** `30 Resources/Werkwijze.md` van het team, **dan** eindigt het adres op `?team=30%20Resources/Werkwijze.md`. De map
   `_gedeeld` staat er niet in.
3. **Gegeven** de vlag uit, **wanneer** iemand een oud adres met `?team=` opent, **dan** verdwijnt dat deel uit het adres, opent
   er niets en leest de app het bestand niet, ook niet als de inhoud nog in het geheugen staat.
4. **Gegeven** de vlag uit, **dan** staan er geen bestanden van het team tussen de documentkaarten, de bronnen, de recente
   bestanden of in Files, en doet een link ernaartoe in een antwoord niets.
5. **Gegeven** de vlag aan en een notitie die een collega intussen wijzigde, **wanneer** de gebruiker na de fout bij terugzetten
   op "View newest version" klikt, **dan** hoort die notitie naast Files te openen. Waarschijnlijk sluit zij meteen (BG-07).

### US-11 Naar de map op de computer (P3)

Als gebruiker wil ik het bestand of de map in Finder of Explorer zien, bijvoorbeeld om het in een ander programma te openen.

**Waarom P3.** Dit is de uitweg voor wat het paneel niet toont.
**Los te toetsen.** Alleen in de desktop-app, met de hand. **[NIET GEMETEN]** per platform.

1. **Gegeven** de desktop-app en een eigen bestand, **wanneer** de gebruiker op "Show in folder" klikt, **dan** toont het systeem
   het bestand in zijn map.
2. **Gegeven** een bestand dat verdwenen is, **dan** opent de map waarin het stond. Bestaat die ook niet, dan gebeurt er niets,
   zonder melding (BG-08).
3. **Gegeven** een mappad in de instellingen of op My agent, **wanneer** de gebruiker op de mapknop ernaast klikt, **dan** opent
   die map zelf. Lukt dat niet, dan staat er "This folder did not open. Check whether it still exists."
4. **Gegeven** de app in een gewone browser (de demo), **dan** zijn deze knoppen er niet.
5. **Gegeven** het tabblad Files in de desktop-app, **wanneer** de gebruiker op "Show folder" klikt, **dan** toont het systeem de map
   van het project. Bij een eigen bestand in de lijst toont "Show in folder" dat bestand; bij een bestand van het team is die knop
   er niet.

## 7. Functionele eisen

"Het systeem" is BonzaiWork: de app en de server samen.

### A. Openen en opgeleverde documenten

- **FR-001** Het paneel opent alleen door een handeling van de gebruiker, of doordat het adres bij laden al een bestand noemt.
  Nooit omdat de AI iets maakte (`S5`).
- **FR-002** Onder een afgeronde beurt staat één kaart per bestand dat de AI in die beurt met een bewerkhulpmiddel van de engine
  (`write`, `edit`, `multiedit`, `patch`, `apply_patch`) met succes schreef of wijzigde, in een groep met de naam "What this
  session produced" voor de schermlezer (`code`).
  - Wat via de shell, een script of een ander hulpmiddel ontstaat, krijgt geen kaart (BG-20). Een bestand dat alleen een subagent
    in zijn eigen sessie schreef, staat er ook niet bij (afgeleid).
  - Tijdens de beurt staan de kaarten er niet. Een beurt die op een antwoord of toestemming van de gebruiker wacht, loopt nog.
  - Een gestopte of mislukte beurt krijgt wel kaarten, voor elke wijziging die gelukt was.
  - Na Undo tellen de teruggedraaide beurten niet meer mee, ook niet voor "Show file".
- **FR-003** Alleen bestanden binnen het project krijgen een kaart: de andere kunnen niet in het paneel (`code`). Bij een relatief
  pad kijkt de app alleen naar de tekst van het pad. In een sessie in de root van My agent kan zo ook een bestand buiten het project
  een kaart krijgen (RG-13) **[VLAG UIT]** (`bonzaiworkRootChats`).
- **FR-004** Een kaart toont de titel (FR-011), "Draft", en het type (FR-012) behalve bij Markdown (`B2`). Het pad staat in de
  tooltip.
- **FR-005** `docx`, `xlsx`, `pptx` en `pdf` krijgen op de kaart hun extensie als label (ontwerp FileOutputCard).
- **FR-006** De knop op de kaart heet "Open beside reply", en "Opened in panel" zolang dat bestand open is (ontwerp
  ArtifactCard).
- **FR-007** De kop van een sessie heeft een knop "Show file" zodra een afgeronde beurt een document opleverde, en "Hide file"
  zolang er een bestand open is. "Show file" opent het eerste document (op naam) van de nieuwste beurt die iets opleverde
  (`code`).

### B. Inhoud tonen

- **FR-008** Markdown (`.md`, `.markdown`, `.mdx`) staat er opgemaakt, zonder het blok met velden bovenaan (`A16`), in tekst van
  hooguit 680 px breed (ontwerp PanelMarkdown).
- **FR-009** Uit opgemaakte tekst verwijdert het systeem scripts, `style`, `form`, `input`, `button`, `iframe`, `img` en stijlen
  in een element (`style="…"`), omdat de inhoud niet vertrouwd is. Andere gewone HTML blijft staan, ook `textarea`, `select`,
  `video`, `audio` en `picture` (BG-18), en ook de attributen `class` en `id` uit de bron (BG-21) (`code`; wat blijft staan, is
  afgeleid uit de instelling van het filter).
- **FR-010** Andere tekst staat er letterlijk, in vaste letterbreedte, met opzij schuiven en zonder kleuren (`code`).
- **FR-011** De titel van een document is bij Markdown de eerste niet-lege regel als dat een kop `# …` is (na de velden; zonder `*`,
  `_` en `` ` ``, en zonder `#` aan het eind), bij HTML de `<title>` met witruimte samengevoegd, en anders, ook bij een lege titel,
  de bestandsnaam zonder extensie (`code`). Een documentkaart en een tabblad van het paneel gebruiken deze titel. Files en "Recent
  files" ook, maar die lezen alleen Markdown: een HTML-bestand heet daar naar het bestand. Een bron onder "Worked" toont altijd de
  bestandsnaam met extensie, niet de titel ([chat](../chat/spec.md)); reden niet vastgelegd.
- **FR-012** Het type heet "Text", "CSV", "JSON", "PDF", "Word", "Excel", "PowerPoint" of "Web page". Bij een onbekend type is het
  de extensie in hoofdletters; een bestand zonder extensie heeft geen type. "Markdown" staat nergens in beeld: het is een vakwoord
  (`B2`). De indeling (`code`):

  | Type | Extensies |
  |---|---|
  | "Text" | `.txt`, `.text` |
  | "CSV", "JSON", "PDF" | `.csv`, `.json`, `.pdf` |
  | "Word" | `.doc`, `.docx` |
  | "Excel" | `.xls`, `.xlsx` |
  | "PowerPoint" | `.ppt`, `.pptx` |
  | "Web page" | `.htm`, `.html` |

  De oude Office-extensies (`.doc`, `.xls`, `.ppt`) krijgen op de kaart wel hun type, maar geen label (FR-005).
- **FR-013** Boven een document staat zijn pad in het project, en bij een bestand dat geen Markdown is ook het type, gescheiden
  door een middot (`stap 4e`; uitzondering BG-09).
- **FR-014** Als tekst leesbaar zijn de extensies van NFR-06, tot 5.000.000 bytes per bestand. Voor al het andere staat er "No
  preview is available for this file (<grootte>)." (`code`).
- **FR-015** Tijdens het laden staan er vier grijze balken. Een mislukte lezing toont de reden in het paneel met "Retry"
  (`fouten-op-hun-plek`). Bij een verdwenen tekstbestand is dat "This file no longer exists."; bij een extensie buiten NFR-06 blijft
  het de zin van FR-014, omdat de server eerst de extensie toetst en dan pas of het bestand bestaat (`code`).
- **FR-016** Een ander bestand begint bovenaan (`code`).
- **FR-017** Elk codeblok in een document en in een afgerond antwoord heeft rechtsboven een kopieerknop: "Copy", en 1,5 seconde
  "Copied". Terwijl een antwoord nog geschreven wordt, is de knop er niet (`stap 4f`).
- **FR-018** Het paneel wijzigt nooit een bestand (`code`).
- **FR-019** Het paneel leest een bestand opnieuw bij "Reload", en als de inhoud ouder is dan 10 seconden ook bij heropenen of als
  de pagina van verborgen weer zichtbaar wordt (dat laatste werkt in de desktop-app waarschijnlijk niet, BG-06) (commit
  `871eec9f`: de AI kan een open bestand wijzigen). Is de inhoud ouder dan 10 seconden, dan leest het in een sessie ook opnieuw als er na
  een beurt een nieuwe documentkaart van dat bestand verschijnt: de kaart leest dezelfde inhoud voor haar titel, en het open paneel toont dan de nieuwe tekst (`code`,
  afgeleid). Dat dit zo bedoeld is, is niet vastgelegd.
- **FR-064** Tijdens het opnieuw lezen blijft de huidige tekst staan tot de nieuwe er is (commit `871eec9f`).

### C. Webpagina's

- **FR-020** Een `.html`- of `.htm`-bestand draait als pagina in het paneel, met alleen het recht om scripts uit te voeren en met
  een eigen oorsprong. Zij kan dus niet bij cookies, opslag of het venster van de app (`V3-9`).
- **FR-021** De pagina stuurt geen verwijzend adres mee (`code`).
- **FR-022** Boven de pagina staat een adresbalk met een wereldbol en het pad in het project. Zij is alleen om te lezen (`V3-9`,
  `stap 6`). De regel van FR-013 staat er dan niet.

### D. Tabbladen

- **FR-023** Elk geopend bestand wordt één tabblad, in de volgorde van openen, en blijft tot de gebruiker het sluit
  (`stap 4e`).
- **FR-024** De rij tabbladen hoort bij één sessie of bij één projectpagina, en staat alleen in het geheugen (`code`).
- **FR-025** Sluit de gebruiker het open tabblad, dan komt het tabblad rechts in beeld, anders dat links. Het laatste sluiten
  sluit het paneel (`stap 4e`).
- **FR-026** "Close" in de balk met tabbladen sluit het paneel en laat de tabbladen staan (`code`).
- **FR-027** Een tabblad toont de titel, afgekapt, met een documentpictogram, of een wereldbol bij een webpagina. Bij het gekozen
  tabblad is het pictogram blauw (ontwerp PanelTab).
- **FR-028** Het kruisje is te zien op het gekozen tabblad, bij aanwijzen, bij focus, en altijd op een aanraakscherm. Het heet
  "Close <titel>" (`code`).

### E. Het adres

- **FR-029** Het open bestand staat in het adres als `?bestand=<pad>`, met leesbare schuine strepen. Andere delen achter het
  vraagteken blijven staan (`code`).
- **FR-030** Een bestand van het team staat er als `?team=<pad>`, zonder de map `_gedeeld` (`A15`) **[VLAG UIT]**. Staan beide in
  het adres, dan geldt `team`.
- **FR-031** Openen, wisselen en sluiten van een bestand is geen stap in Terug en Vooruit (`code`; de sessie blijft waar ze is,
  `S5`).
- **FR-032** Gaat de gebruiker naar een andere plek in hetzelfde project, dan gaat het open bestand mee. Bij een ander project of
  een plek zonder project sluit het (`ui-ux-overhaul.md` §6). Uitzondering: FR-044.
- **FR-033** Bij laden opent het systeem het bestand uit het adres. Een leeg pad telt als geen bestand (`code`).

### F. Plaats en breedte

- **FR-034** In een sessie staat het paneel ernaast als de sessie en het paneel samen minstens 850 px hebben (448 + 380 + 22 px
  tussenruimte). Dat telt voor de ruimte van de sessie, niet voor het venster (`code`).
- **FR-065** Is die ruimte er niet, dan schuift het paneel als sheet van rechts over de inhoud, hooguit 576 px (36rem) breed
  (`code`).
- **FR-035** Naast het paneel houdt de sessie altijd minstens 448 px, en het paneel is minstens 380 px (`stap 4e`; waarom deze
  getallen: niet vastgelegd).
- **FR-036** De standaardbreedte is 36% van het venster, met een minimum van 380 en een maximum van 560 px (`code`: afgeleid van de
  trappen in het prototype, K9; waarom het er één werd, is niet vastgelegd).
- **FR-037** De greep tussen sessie en paneel verandert de breedte door slepen en met ← en → in stappen van 16 px. Dubbelklikken
  zet de standaardbreedte terug (`stap 4e`).
- **FR-038** De gekozen breedte blijft bewaard op dit apparaat, voor alle projecten samen (`stap 4e`).
- **FR-039** De sheet wegklikken of Escape sluit het bestand. De sheet houdt de focus vast zolang zij open is en geeft hem daarna
  terug. Staat het paneel ernaast, dan doet Escape niets en neemt het paneel de focus niet over. Er is geen sneltoets voor het
  paneel (`code`).
- **FR-040** Op de projectpagina staat het paneel naast de inhoud vanaf een venster van 920 px, met de bewaarde breedte en hooguit
  de helft van de ruimte. Er is daar geen greep. Smaller is het een sheet (`code`; reden voor geen greep niet vastgelegd,
  OV-08).
- **FR-062** Opent, sluit of verandert het paneel van breedte, dan blijft de sessie staan bij wat de gebruiker las, ook al loopt de
  tekst anders (`code`; de regels voor die plek staan in [chat](../chat/spec.md)).

### G. Vanaf waar een bestand opent

- **FR-041** Een bestand opent vanaf deze plekken (`code`; "View newest version": `A35`):

  | Plek | Wat opent | Beschreven in |
  |---|---|---|
  | Documentkaart onder een antwoord | elk opgeleverd bestand | hier (A) |
  | "Show file" in de kop van een sessie | het nieuwste opgeleverde document | hier (A) |
  | Link in een antwoord | alleen Markdown in het project | hier (H) |
  | Link in een document in het paneel | alleen Markdown in het project, vanaf de map van dat document | hier (H) |
  | Bron onder "Worked" | elk bestand van het project | [chat](../chat/spec.md) |
  | "View" op een wijzigingskaart | het gewijzigde bestand | [chat](../chat/spec.md) |
  | Rij in het tabblad Files | elk bestand in de lijst | [projecten](../projecten/spec.md) |
  | "Recent files" op de projectpagina | de drie nieuwste | [projecten](../projecten/spec.md) |
  | "View newest version" **[VLAG UIT]** | de notitie die een collega wijzigde (`A35`; BG-07) | [teamkennis](../teamkennis/spec.md) |

- **FR-042** Een bron die een bestand is, en een rij in Files, laten zien dat hun bestand open is (ontwerp SourceChip, `code`).
- **FR-043** Een bron die een webpagina is, opent in de systeembrowser. Een zoekopdracht en een notitie uit My agent of de
  teamkennis zijn als bron niet aan te klikken, een bijlage in een eigen bericht ook niet (`code`).
- **FR-044** Een ander tabblad van een project of van My agent kiezen sluit het bestand. Het hoort bij het tabblad waar het geopend
  is en zou Members, Links of Settings smaller maken (`code`). Wie vanuit een sessie meteen op een tabblad van de projectpagina
  komt, houdt het bestand open, ook naast Members of Settings: alleen wisselen óp die pagina telt (afgeleid).
- **FR-045** My agent heeft twee pagina's. De pagina met tabbladen, zoals een project, heeft het paneel, met de regels van FR-040 en
  FR-044. De overzichtspagina heeft geen paneel; daar openen de voorkeuren (`_meta/voorkeuren.md`) in een los venster
  ([my-agent](../my-agent/spec.md)) (`code`). Dat venster:
  - heeft het pad als titel, en toont Markdown of tekst;
  - heeft geen tabbladen, "Retry" of "Reload";
  - toont ook het blok met velden bovenaan, anders dan FR-008;
  - opent geen bestandslinks (FR-061).

### H. Links

- **FR-046** Een link naar een Markdown-bestand binnen het project opent in het paneel. Dat geldt voor een relatief pad (ook met
  `\`), een volledig pad dat met `/` begint en een `file:`-adres (ook `file:///C:/…`). Een kaal Windows-pad met een schijfletter
  verliest in het filter zijn adres en is niet aan te klikken (BG-17). Tekens als `%20` worden vertaald, en alles na `?` of `#`
  vervalt (`code`).
- **FR-060** Klikbaar zijn alleen Markdown-links, gewone HTML-links, kale adressen (`http://…`, `https://…`, `ftp://…`, `www.…`),
  mailadressen, en een adres met een schema tussen `<` en `>`, zoals `<tel:…>`. Wat er bij `ftp:`, `tel:` en dergelijke opent, staat
  in BG-16; een schema dat het filter niet kent, verliest zijn adres (NFR-02). Een pad als gewone
  tekst of tussen `` ` `` is niet klikbaar. Een adres met een spatie is alleen een link als de spatie als `%20` geschreven is of het adres tussen `<` en `>` staat; anders staat `[Plan](Notes/Mijn plan.md)` letterlijk in beeld (`code`: de regels van
  GitHub-Markdown, zonder eigen aanvulling).
- **FR-047** Een relatief pad telt in een antwoord vanaf de map van het project, en in een document vanaf de map van dat document.
  Een pad dat met `..` boven het project uitkomt, opent niet in het paneel (`code`).
- **FR-048** Een volledig pad hoort alleen bij het project als het binnen de map ligt, per hele mapnaam: `/…/Brainstorm` hoort niet
  bij `/…/Brain`. Bij een project op een Windows-schijf tellen hoofdletters niet mee, zoals het bestandssysteem dat doet
  (`code`).
- **FR-049** Een pad in een antwoord dat begint met `10 Projects/<map van dit project>/` is dat bestand in dit project: een sessie
  die in de root van My agent draait, noemt bestanden zo ([project-chat-root](../project-chat-root/spec.md)). Een pad naar een
  ander project wordt niet zo gelezen (RG-13). In een document geldt dit alleen als dat document in de hoofdmap van het project
  staat; in een submap telt het pad vanaf die map. Door de spatie in `10 Projects` is zo'n pad alleen een link in een vorm van
  FR-060 ([project-chat-root, plan](../project-chat-root/plan.md) §3.8, `code`).
- **FR-066** De regels van FR-047 (voor antwoorden), FR-048 en FR-049 gelden ook voor de paden in de stappen van de AI, en dus voor
  documentkaarten, bronnen, "View" en de sessie die bij een bestand in Files staat (`code`). Zonder die gelijkheid zou een sessie
  in de root van My agent geen of verkeerde kaarten krijgen (afgeleid).
- **FR-050** Een webadres (`http`, `https`) opent in de systeembrowser en een mailadres in het mailprogramma. Een ander soort adres
  geeft de app niet zelf door (`V3-9`, `code`). Zo is het bedoeld, en zo werkt het voor gewone links; ruwe HTML kan eromheen
  (BG-15), en wat de app laat lopen, kan de schil alsnog openen (BG-01, BG-16).
- **FR-051** Een weblink zonder eigen titel toont zijn volledige adres als tooltip, ook als de tekst van de link iets anders zegt.
  Heeft de link zelf een titel (`[tekst](https://… "titel")`), dan staat die er in plaats van het adres (BG-19). Een maillink krijgt
  geen tooltip (`code`).
- **FR-052** Opent een web- of maillink niet, dan staat bovenaan de werkplek "The link did not open in your browser. Try again."
  Een browser die na 4 seconden nog start, telt niet als mislukt (`fouten-op-hun-plek`, `code`).
- **FR-053** De linker- en de middelste muisknop volgen een link. De rechter houdt zijn gewone menu (`code`).
- **FR-061** Buiten een sessie en een projectpagina opent een bestandslink nooit in het paneel. Dat geldt voor het verslag van een
  opname ([opnames](../opnames/spec.md)), de voorbereiding van een afspraak op Voor jou ([voor-jou](../voor-jou/spec.md)) en het
  venster van FR-045. Web- en maillinks werken daar zoals hier. Voor een bestandslink gelden BG-01 en BG-02, ook als hij naar een
  Markdown-bestand van een project wijst (`code`).

### I. Bestanden van het team

- **FR-054** **[VLAG UIT]** Met de vlag aan staat boven een bestand van het team "From your team · read-only" in plaats van zijn
  pad, ook als tooltip. "Show in folder" ontbreekt: de map is van BonzaiWork, niet van de gebruiker (`A15`). In de adresbalk boven
  een webpagina van het team staat het pad wel (BG-10).
- **FR-055** Met de vlag uit opent, leest en toont het systeem geen bestand van het team. Een adres met `?team=`, of met een pad
  door `_gedeeld`, wordt opgeschoond, en een link ernaartoe doet niets (`teamkennis/OV-01`).

### J. Buiten de app openen

- **FR-056** In de desktop-app toont "Show in folder" het open eigen bestand in Finder, Explorer of de bestandsbeheerder van Linux.
  Bestaat het bestand niet meer, dan opent de map erboven (`code`).
- **FR-057** Naast een mappad in de instellingen, op My agent en bij een melding over bewaarde kopieën staat een mapknop: "Open in
  Finder", "Open in Explorer" of "Open in file manager". Die opent de map zelf (`code`).
- **FR-059** Opent een map via de mapknop niet, dan staat bovenaan de werkplek "This folder did not open. Check whether it still
  exists." (`code`).
- **FR-063** In het tabblad Files staat bovenaan "Show folder", die de map van het project toont, en bij elk eigen bestand "Show in
  folder". Bij een bestand van het team ontbreekt die laatste, om de reden van FR-054 (`code`; de lijst zelf:
  [projecten](../projecten/spec.md)).
- **FR-058** Zonder desktop-app zijn deze knoppen er niet, ook niet uitgeschakeld: de app draait altijd in het bureaubladvenster,
  waar ze er wel zijn (`ui-v3.md`, "Na de reviews van stap 4").

## 8. Niet-functionele eisen

| ID | Eis | Hoe het bewaakt wordt |
|---|---|---|
| **NFR-01** Veiligheid van webpagina's | Een HTML-bestand krijgt precies één recht: scripts uitvoeren. Het deelt geen oorsprong met de app en kan geen formulieren versturen of vensters openen | `document-panel.test.tsx` toetst dat het recht precies `allow-scripts` is |
| **NFR-02** Veiligheid van tekst | Elke opgemaakte tekst gaat door een filter; `javascript:`, `data:` en onbekende soorten adressen in een link worden weggehaald. Uitzonderingen: BG-01, BG-15, BG-16, BG-18 en BG-21 | `markdown.test.ts` toetst de keuze van adressen, los van het filter. Het filter zelf heeft geen test |
| **NFR-03** Binnen het project lezen | De server weigert een pad dat als tekst buiten de map van het project valt, of buiten de map waarin de sessie werkt als die een andere is. Koppelingen op schijf in die map volgt hij, ook naar buiten (afgeleid); zo leest hij de bestanden van het team waar `_gedeeld` een koppeling is. Hij weigert `..`, een dubbele punt, een naam die op een punt of spatie eindigt, gereserveerde Windows-namen en een naam boven 255 bytes | De route is van OpenWork |
| **NFR-04** Privacy van het team | Met de vlag `bonzaiworkTeamKnowledge` uit (de stand van de eerste release) komt er geen inhoud van het team in beeld, ook niet uit het geheugen | `document-panel.test.tsx`, `files-tab.test.tsx`, `backend/live/index.test.ts` |
| **NFR-05** Tijden | Inhoud telt 10 seconden als vers. Een mislukte lezing wordt één keer vanzelf herhaald. "Copied" staat er 1,5 seconde. Openen in de systeembrowser wacht 4 seconden op antwoord | Waarden in de code (plan.md §8) |
| **NFR-06** Grenzen | 5.000.000 bytes per bestand. Extensies: `.md .mdx .markdown .mmd .csv .tsv .json .jsonc .yaml .yml .toml .xml .html .htm .ts .tsx .js .jsx .mjs .cjs .css .scss .astro .bash .c .cc .cpp .cs .dart .ex .exs .go .graphql .h .hpp .java .kt .kts .lua .php .prisma .py .rb .rs .sh .sql .svelte .swift .vue .zig .txt .log` | De server; een ander bestand geeft "No preview" |
| **NFR-07** Maten | Balk 52 px. Tabblad 30 px hoog en 96 tot 220 px breed. Tekst 14 px met regelhoogte 1,68; platte tekst 12,5 px. Paneel 380 px of meer, sessie 448 px of meer | Het ontwerpsysteem; geen test |
| **NFR-08** Toegankelijkheid | Het paneel heet "Opened file". Tabbladen melden of ze gekozen zijn. De greep heet "Panel width", is met Tab te bereiken, meldt zijn waarde en grenzen, en heeft de tooltip "Drag to change the width, double-click for the default". Tijdens het laden is het vlak als bezig gemarkeerd; er is geen gesproken tekst. De knop op een documentkaart heet "<titel> open beside the reply", en "Opened in panel" als het bestand open is. Die knop, een bron en "Show file" / "Hide file" melden of ze ingedrukt zijn; een rij in Files meldt dat zij de huidige is. De webpagina heet "Web page: <titel>", de adresbalk "Address" | Geen test. Pijltjes tussen tabbladen ontbreken (BG-11) |
| **NFR-09** Platform | macOS, Windows en Linux, met de paden van elk systeem | `file-links.test.ts` voor paden, los van het filter; op Windows opent een kaal pad met een schijfletter niet (BG-17). Finder, Explorer en de schil zijn **[NIET GEMETEN]** |
| **NFR-10** Ontwerp | De schermen volgen het ontwerpsysteem en `DESIGN.md` | Afwijkingen staan in §13 |

## 9. Kernbegrippen en toestanden

| Gegeven | Wat het vasthoudt | Hoe lang |
|---|---|---|
| Open bestand | het pad in het project, in het adres | tot sluiten, een ander project of een pagina zonder project; overleeft herladen |
| Laatst geopend bestand | project en pad | in het geheugen; brengt het bestand terug bij een andere plek in hetzelfde project |
| Rij tabbladen | paden in volgorde van openen, per sessie of per projectpagina | in het geheugen; weg na herladen |
| Breedte | een getal in px, voor het hele apparaat | op het apparaat bewaard (`bonzaiwork.panel-width.v1`), tot de gebruiker de standaard terugzet |
| Inhoud van een bestand | pad, tekst of "geen tekst", grootte, tijd van de laatste wijziging | in het geheugen, 10 seconden vers |

**Toestanden van het paneel**

| Van | Gebeurtenis | Naar |
|---|---|---|
| Dicht | een bestand openen (FR-041) | Open, het bestand als tabblad |
| Open op A | bestand B openen | Open op B, A blijft tabblad |
| Open op A | A sluiten, er zijn andere tabbladen | Open op het tabblad rechts, anders links |
| Open op A | A sluiten, enige tabblad | Dicht |
| Open | "Close", "Hide file", de sheet wegklikken of Escape in de sheet | Dicht, de tabbladen blijven onthouden |
| Open | een andere sessie in hetzelfde project, of van een sessie naar de projectpagina en terug | Open op hetzelfde bestand |
| Open op de projectpagina | een ander tabblad van het project | Dicht |
| Open in een sessie | meteen naar een tabblad van de projectpagina | Open op hetzelfde bestand (FR-044) |
| Open | een ander project, of een pagina zonder project | Dicht |
| Open | herladen | Open, met één tabblad |
| Adres met een bestand van het team | de vlag staat uit | Dicht, het adres opgeschoond |

**Toestanden van de inhoud**: laden → tekst, webpagina, "No preview" of fout. Fout → "Retry" → laden. Tekst → "Reload" → dezelfde
tekst met een draaiend pictogram → nieuwe tekst.

## 10. Succescriteria

| ID | Criterium | Hoe gemeten | Stand op de peildatum |
|---|---|---|---|
| **SC-01** | De gebruiker leest een opgeleverd document met één klik, zonder de sessie te verlaten | Handeling in de app | Gebouwd. Voor deze specificatie niet in de app gezien; de kaart heeft geen test |
| **SC-02** | Een webpagina van de AI bereikt niets van de app | Test op de rechten van de pagina | Test aanwezig, niet opnieuw gedraaid. Of de pagina het netwerk op kan, is niet gemeten (OV-02) |
| **SC-03** | Elke vorm waarin de AI een pad schrijft, leidt naar het goede bestand of nergens heen | `file-links.test.ts` | Tests aanwezig voor de vertaler van paden: relatief, volledig, `file:`, Windows en de root van My agent. De hele weg van tekst naar klik heeft geen test, en is **niet gehaald volgens de code** voor een kaal pad met een schijfletter (BG-17) |
| **SC-04** | Een klik op een link in tekst van de AI opent nooit een programma of bestand buiten het project | Klikken in de desktop-app | **Niet gehaald volgens de code** (BG-01, BG-15, BG-16); niet uitgevoerd |
| **SC-05** | Met de vlag `bonzaiworkTeamKnowledge` uit (de stand van de eerste release) is er geen weg naar een bestand van het team | Tests | Tests aanwezig voor adres, lijst en lezen |
| **SC-06** | Het open bestand overleeft herladen en een andere sessie | Handeling in de app | Het lezen van het adres is getest; het meenemen niet |
| **SC-07** | Breedte, sheet, tabbladen en "Reload" werken | Handeling in de app | Geen test |
| **SC-08** | "Show in folder" en de mapknoppen werken op macOS, Windows en Linux | Meting per platform | **[NIET GEMETEN]** |

## 11. Randgevallen

| ID | Situatie | Wat er gebeurt |
|---|---|---|
| **RG-01** | De AI verwijderde of verplaatste een bestand | Met `apply_patch` krijgt ook dat een kaart; via de shell niet (afgeleid). Openen geeft "This file no longer exists." Staat het bestand al open, dan kan die fout na de beurt vanzelf de tekst vervangen (FR-019, RG-04; afgeleid). Bij een extensie buiten NFR-06 blijft het "No preview is available for this file (0 B).", ook al is het bestand weg |
| **RG-02** | De AI wijzigde een bestand voor zichzelf, zoals `AGENTS.md` | Het krijgt een kaart als elk ander bestand (afgeleid) |
| **RG-03** | Een notitie met tekst vóór de eerste kop | De titel is de bestandsnaam. Lege regels vóór de kop tellen niet |
| **RG-04** | "Reload" mislukt terwijl er al tekst stond | De fout met "Retry" vervangt de tekst. Bij een webpagina blijft de oude pagina staan, zonder melding (afgeleid) |
| **RG-05** | Een HTML-bestand boven de grens | "No preview", met het pad erboven, zoals bij andere bestanden |
| **RG-06** | De bewaarde breedte is geen getal of kleiner dan 380 | De standaardbreedte geldt |
| **RG-07** | Het venster wordt groter terwijl de standaardbreedte geldt | De breedte verandert niet mee; de standaard wordt berekend bij het openen van de pagina en bij dubbelklikken |
| **RG-08** | Een document met een afbeelding of een takenlijst met vakjes | De afbeelding en de vakjes ontbreken; de tekst staat er wel (afgeleid uit FR-009) |
| **RG-09** | De app laadde met een open bestand, en de gebruiker komt later met Terug op die eerste plek | Het bestand opent weer, ook als hij het had gesloten: dat adres is mét bestand onthouden (afgeleid) |
| **RG-10** | De gebruiker start vanuit een project een nieuwe sessie met een bestand open | Het scherm voor een nieuwe sessie heeft geen paneel, maar het bestand blijft in het adres. In de nieuwe sessie is het weer open (afgeleid) |
| **RG-11** | Een link naar een kop in hetzelfde document (`#week-2`) | Springt niet. In de verpakte app opent waarschijnlijk het bestand `index.html` van de app zelf in het standaardprogramma voor webpagina's (afgeleid, BG-01) |
| **RG-12** | "View" bij een wijziging buiten het project | De app vraagt het volledige pad op alsof het in het project ligt. Dat geeft "No preview" of "This file no longer exists." (afgeleid, OV-06) |
| **RG-13** | Een sessie in de root van My agent noemt een bestand buiten het project, zoals `10 Projects/<ander project>/x.md` | Het pad telt vanaf de root. De server vindt het niet in het project en leest het dan uit de map van de sessie, dus de root (RG-14). Het bestand opent in het paneel, ook als het van een ander project is, en kan een kaart krijgen (FR-003) (afgeleid) **[VLAG UIT]** (`bonzaiworkRootChats`) |
| **RG-14** | Een sessie werkt in een andere map dan het project | De server zoekt eerst in de map van het project, dan in die van de sessie. Een bestand dat alleen in de map van de sessie staat, geeft op de projectpagina of in een andere sessie "This file no longer exists.", tenzij die sessie in dezelfde map werkt. "Show in folder" zoekt altijd in de map van het project: dan opent de map erboven, of er gebeurt niets (afgeleid) |
| **RG-15** | Twee keer snel op dezelfde weblink klikken terwijl de browser nog start | De tweede klik opent geen tweede pagina, tot hooguit 2 minuten |
| **RG-16** | De browser van de demo houdt de opslag tegen | De breedte wordt niet bewaard; het paneel werkt |
| **RG-17** | De gebruiker klikt op een weblink in een webpagina die in het paneel draait | De pagina in het paneel gaat zelf naar dat adres, als de website dat toelaat; de systeembrowser opent niet. Een link die een nieuw venster wil, doet niets. "Reload" brengt de eigen pagina alleen terug als het bestand gewijzigd is; sluiten en opnieuw openen altijd (afgeleid) **[NIET GEMETEN]** |
| **RG-18** | Een bestand staat in een map `workspace` of `workspaces` in de hoofdmap van het project | De server laat dat begin van het pad weg en zoekt op de verkeerde plek: "This file no longer exists.", of een ander bestand met dat pad (afgeleid) |
| **RG-19** | Een leeg tekstbestand | Onder de regel met het pad staat niets; er komt geen "No preview" (afgeleid) |

## 12. Bekende grenzen

| ID | Grens | Gevolg | Stand |
|---|---|---|---|
| **BG-01** | Een link die niet in het paneel hoort, met een volledig pad of met een relatief pad met `../`, gaat in de desktop-app naar het standaardprogramma van het systeem als op die plek een bestand staat, ook buiten het project. Een relatief pad telt daarbij vanaf de map van de app zelf (afgeleid, niet uitgevoerd) | Eén klik op een link uit tekst van de AI of uit een bestand kan een willekeurig lokaal bestand openen, ook een programma, zonder vraag. Op Windows geldt dat ook voor een netwerkpad (`//server/map/bestand`) | **[OPEN]** (OV-01). De schil heeft al een weg die alleen een bestand in het project opent en een bestaand bestand daarbuiten in de map toont; BonzaiWork gebruikt die niet. Ook die weg start een programma dat in het project staat |
| **BG-02** | Een relatieve link zonder `../` naar iets anders dan Markdown wijst in de verpakte app naar de map van de app zelf; daar staat zo'n bestand niet (afgeleid) | De klik doet niets, zonder melding. Een documentkaart of bron van hetzelfde bestand werkt wel | Reden niet vastgelegd (OV-03) |
| **BG-03** | Geen weergave van afbeeldingen, pdf en Office, ook geen `.svg` | De gebruiker gaat via "Show in folder" | Afbeeldingenviewer is een voorstel (`V3-12`) |
| **BG-04** | In de echte app staat bij een niet-leesbaar bestand altijd "(0 B)" (afgeleid). De demo toont de echte grootte **[DEMO]** | Misleidende tekst | **[OPEN]** (OV-04) |
| **BG-05** | Een webpagina laadt niets uit het project met een relatief pad (afgeleid) | Alleen een pagina met alles in één bestand ziet er goed uit | Gevolg van de afscherming; geen besluit gevonden |
| **BG-06** | Een open bestand ververst niet terwijl de AI werkt. Na de beurt ververst het in een sessie alleen als de beurt voor dat bestand een documentkaart krijgt en de inhoud dan ouder is dan 10 seconden (FR-019, afgeleid). Niet bij een wijziging via de shell, een script of een ander programma, en niet op de projectpagina: daar staan geen kaarten | In de andere gevallen leest de gebruiker een oude versie tot "Reload" of heropenen. Alleen een ander programma gebruiken en terugkomen ververst niet: de app let op zichtbaar worden, niet op de focus, en in de desktop-app geldt de pagina waarschijnlijk altijd als zichtbaar (afgeleid) **[NIET GEMETEN]** | Gelaten; daarvoor is "Reload" gemaakt |
| **BG-07** | "View newest version" opent de notitie en gaat naar het tabblad Files. Een ander tabblad sluit het bestand (FR-044), dus de notitie sluit waarschijnlijk meteen (afgeleid) **[VLAG UIT]** | De gebruiker ziet alleen de lijst | **[OPEN]** (OV-05). De test kijkt alleen naar de tekst van de knop |
| **BG-08** | "Show in folder" zegt niets als het mislukt | De gebruiker denkt dat de knop stuk is | **[OPEN]** (OV-07) |
| **BG-09** | Een bestand in de hoofdmap van het project dat geen Markdown is en niet in deze sessie gemaakt is, mist zijn type boven het document (afgeleid) | `data.csv` in plaats van `data.csv · CSV` | Fout in de app, klein |
| **BG-10** | Een webpagina van het team toont in de adresbalk haar pad, met `_gedeeld`. Ook de tooltip van een documentkaart toont dat pad, als de AI een bestand van het team zou wijzigen (afgeleid) **[VLAG UIT]** | In strijd met `A15`; er staat ook niet dat het alleen lezen is | **[OPEN]** (OV-09) |
| **BG-11** | De tabbladen zijn niet met pijltjes te bedienen | Wie het toetsenbord gebruikt, gaat met Tab langs elk tabblad en kruisje | Niet gebouwd |
| **BG-12** | Elk tabblad en elke documentkaart leest het hele bestand om de titel te weten | Extra leeswerk bij veel of grote bestanden | Gelaten |
| **BG-13** | De tabbladen verdwijnen bij herladen | Alleen het open bestand komt terug | Reden niet vastgelegd |
| **BG-14** | Een webpagina kan mogelijk zelf verzoeken naar het internet doen; er is geen regel gevonden die dat tegenhoudt **[NIET GEMETEN]** | Een pagina van de AI kan wat erin staat naar buiten sturen. Gegevens van de app bereikt zij niet | **[OPEN]** (OV-02) |
| **BG-15** | Ruwe HTML in een antwoord of bestand kan zelf het kenmerk dragen waaraan de app een webadres herkent. De app geeft de waarde bij een klik zonder controle aan het systeem, ook als het een ander soort adres is dan `http`, `https` of `mailto` (afgeleid, niet uitgevoerd) | Eén klik op een onschuldig ogende link in tekst van de AI kan een lokaal bestand of een programma openen. FR-050 is dus geen slot | **[OPEN]** (OV-11). Fout in de app; vóór een release dichten |
| **BG-16** | Een link met `tel:`, `sms:`, `callto:`, `ftp:`, `ftps:`, `xmpp:` of `matrix:` opent het programma dat het systeem daarvoor heeft: het filter laat ze staan, de app geeft ze niet zelf door, en de schil opent ze (afgeleid) | De regel van FR-050 geldt niet voor wat de schil doet. Mislukt het, dan is er geen melding | **[OPEN]** (OV-11) |
| **BG-17** | Een link met een kaal Windows-pad met schijfletter (`C:\…` of `C:/…`) verliest zijn adres in het filter, dat `C:` voor een onbekend soort adres houdt (afgeleid) | De tekst staat er, maar is niet aan te klikken, zonder melding. Alleen `file:///C:/…` werkt | Fout in de app: de vertaler van paden herkent schijfletters wel, maar krijgt ze via een link nooit te zien |
| **BG-18** | Het filter op opgemaakte tekst is een lijst van wat niet mag. `video`, `audio`, `picture`, `textarea` en `select` staan er niet op en blijven staan (afgeleid) | Een antwoord of document kan zonder klik media van het internet laden, terwijl losse afbeeldingen wel geweerd worden **[NIET GEMETEN]** | **[OPEN]** (OV-02) |
| **BG-19** | Een weblink met een eigen titel toont die titel als tooltip, niet het adres (FR-051) | De titel komt van de AI of uit een bestand en kan een ander adres noemen dan het echte. De gebruiker ziet het echte adres dan niet vóór hij klikt | Zwakke plek, geen bedoeld gedrag |
| **BG-20** | Een bestand dat de AI via de shell, een script of een hulpmiddel van een connectie maakt, wijzigt, verplaatst of verwijdert, krijgt geen documentkaart en telt niet voor "Show file" | Juist Word-, Excel- en pdf-bestanden ontstaan vaak zo. Staat het bestand open, dan ververst het ook niet na de beurt (BG-06). De gebruiker vindt ze alleen in Files of in de map | Reden niet vastgelegd |
| **BG-21** | Het filter laat `class` en `id` uit ruwe HTML staan; alleen `style` wordt geweerd. Tekst van de AI of uit een bestand kan zo de opmaakklassen van de app zelf gebruiken (afgeleid, niet uitgevoerd) | Een link of vlak uit de tekst kan over andere onderdelen van de app liggen, of eruitzien als een deel van de app. Een klik ernaast komt dan op die link terecht; samen met BG-01 en BG-15 kan dat een lokaal bestand of programma openen | Zwakke plek, geen bedoeld gedrag; geen besluit gevonden. Dichten samen met BG-15 |

De afscherming van een webpagina (FR-020) is een slot van de browser zelf. Het filter op links is dat niet: het bepaalt alleen
wat BonzaiWork bij een gewone link zelf doorgeeft (FR-050), en ruwe HTML kan eromheen (BG-15, BG-21). Wat de schil met de overige links
doet, staat in BG-01 en BG-16.

## 13. Waar de bronnen elkaar tegenspreken, en wat deze specificatie aanhoudt

| # | Wat de bronnen zeggen | Deze specificatie houdt aan |
|---|---|---|
| K1 | `ontbrekende-server-routes.md` en een opmerking in de code zeggen dat "Draft" (of "Concept") boven het document in het paneel staat | Het staat alleen op de documentkaart (FR-004). De regel in het paneel laat het weg (OV-10) |
| K2 | Een opmerking in de code zegt dat Terug en Vooruit het open bestand herstellen, omdat ze hele adressen bewaren | Openen wordt niet in Terug en Vooruit vastgelegd. Binnen een project komt het bestand terug doordat de app het onthoudt (FR-032); uitzondering RG-09 |
| K3 | Een opmerking in de code zegt dat opgeleverde documenten in de volgorde van de engine staan | Ze staan op bestandsnaam (FR-007) |
| K4 | Het ontwerp (SourceChip) opent links als tabblad in het paneel en afbeeldingen in een viewer | Weblinks gaan naar de systeembrowser (`V3-9`); een viewer is er niet (`V3-12`, stap 4f) |
| K5 | Het ontwerp (FileOutputCard) heeft een eigen kaart met grootte, plaats, "Open" en "Download" | Eén kaart voor alles, met alleen de extensie als label (FR-005) |
| K6 | Het ontwerp (PanelTab) kent alleen Markdown en Browser | Het paneel toont ook andere tekst en "No preview" (FR-010, FR-014) |
| K7 | Het ontwerp (PanelMarkdown) toont een paragraaf achter het pad (`· §4`) | Die is er niet |
| K8 | Het ontwerp (FileChip) toont de grootte van een bijlage | Alleen de naam |
| K9 | Het prototype heeft drie trappen: onder 1360 px een standaard van 36% tussen 380 en 460 px, vanaf 1360 px 36% tussen 460 en 560 px, vanaf 1720 px 35% tussen 540 en 680 px. Het minimum groeit mee (380, 440, 520 px) en de sessie houdt 380 px | Eén regel voor elk venster: 36% tussen 380 en 560 px, altijd minimaal 380 px, en de sessie houdt 448 px (FR-035, FR-036) |
| K10 | `frontend-contract.md` §5.4 beschrijft drie kolommen met een "sidecar" met gegevens over de sessie; `ui-ux-overhaul.md` een kolom "Details" | Verouderd. Rechts staat alleen het documentpaneel |
| K11 | `ui-v3.md` stap 4e zegt "de chat houdt altijd 448px" | Klopt als het paneel ernaast staat. Als sheet ligt het over de sessie (FR-065) |
| K12 | `V3-9` noemt het tabblad "de browser in de app" | Het is alleen voor HTML-bestanden van het project; `ui-v3.md` zegt dat zelf onder "Nog open na stap 6" |

## 14. Open vragen

- **OV-01** **[OPEN]** Mag een link uit tekst van de AI een lokaal bestand buiten het paneel openen (BG-01)? Dit raakt de veiligheid
  en is het eerst na te gaan in een verpakte app. Een mogelijkheid is de weg die de schil al heeft voor bestanden in het
  project; die start wel nog een programma dat in het project staat.
- **OV-02** **[OPEN]** Mag een webpagina van de AI het internet op (BG-14), en mag opgemaakte tekst media van buiten laden (BG-18)?
  Zo nee, dan is er een extra regel nodig.
- **OV-03** **[OPEN]** Moet een link naar een ander bestand van het project dan Markdown ook in het paneel openen, zoals een kaart
  en een bron dat doen (BG-02)?
- **OV-04** **[OPEN]** Wat moet er staan bij een bestand zonder weergave: de echte grootte, of geen grootte (BG-04)?
- **OV-05** **[OPEN]** Klopt het dat "View newest version" de notitie meteen weer sluit (BG-07)? Na te gaan in de app.
- **OV-06** **[OPEN]** Moet "View" ontbreken bij een wijziging buiten het project (RG-12)?
- **OV-07** **[OPEN]** Moet "Show in folder" een fout melden, zoals de mapknoppen dat doen (BG-08)?
- **OV-08** **[OPEN]** Hoort er op de projectpagina ook een greep (FR-040)?
- **OV-09** **[OPEN]** Moet een webpagina van het team "From your team · read-only" tonen in plaats van haar pad (BG-10)? Van belang
  zodra de vlag aan gaat.
- **OV-10** **[OPEN]** Hoort "Draft" ook boven het document in het paneel, zoals de documenten zeggen (K1)?
- **OV-11** **[OPEN]** Welke soorten adressen mogen vanuit tekst van de AI een programma van het systeem openen (BG-15, BG-16)? De
  bedoeling van FR-050 is alleen `http`, `https` en `mailto`; de code houdt dat niet af. Dit raakt de veiligheid.

## Bijlage A. Herkomst: besluiten per eis

| Besluit | Id | Eisen |
|---|---|---|
| [`sessie-acties-op-de-engine`](../../kennisbank/knowledge/besluiten/functies/sessie-acties-op-de-engine.md) | `ui-v3/V3-9` | FR-020 tot en met FR-022, FR-050; K4, K12 |
| [`fouten-op-hun-plek`](../../kennisbank/knowledge/besluiten/functies/fouten-op-hun-plek.md) | `kennisbank/fouten-op-hun-plek` | FR-015, FR-052 |
| [`eerste-release-persoonlijk`](../../kennisbank/knowledge/besluiten/platform/eerste-release-persoonlijk.md) | `teamkennis/OV-01` | FR-030, FR-054, FR-055 |
| [`live-doet-niet-alsof`](../../kennisbank/knowledge/besluiten/platform/live-doet-niet-alsof.md) | `ui-v2/V2-6` | §2, punt 5 (geldt hier niet; zie FR-058) |
| [`app-in-het-engels`](../../kennisbank/knowledge/besluiten/functies/app-in-het-engels.md) | `ui-v3/V3-2` | alle teksten van de app |
| [`ui-v3.md`](../../ui-v3.md), besluiten | `V3-1`, `V3-12` | geen eigen schakelaar; BG-03, K4 |
| [`ui-v3.md`](../../ui-v3.md), bouwstappen | stap 4e | FR-008, FR-013, FR-019, FR-023, FR-025, FR-035, FR-037, FR-038 |
| [`ui-v3.md`](../../ui-v3.md), bouwstappen | stap 4f, stap 6 | FR-017; FR-020, FR-022 |
| [`ui-v3.md`](../../ui-v3.md), bouwstappen | "Na de reviews van stap 4" | FR-058; §2, punt 5 |
| [`DESIGN.md`](../../../../DESIGN.md) | `S5` | FR-001, FR-031 |
| [Werklijst van fase 7](../../to-do/delen-op-verzoek-fase7/werklijst.md) | `A15` | FR-030, FR-054; BG-10 |
| Werklijst van fase 7 | `A16`, `A35`, `B2` | FR-008; FR-041 ("View newest version"); FR-004, FR-012 |
| [Ontwerpsysteem](../../design-system/README.md) | PanelTab, PanelMarkdown, ArtifactCard, FileOutputCard, SourceChip | FR-005, FR-006, FR-008, FR-027, FR-042; K4 tot en met K8 |
| [`ui-ux-overhaul.md`](../../ui-ux-overhaul.md) §6 | – | FR-029, FR-032 (het bestand in het adres; de rest van dat document is vervangen) |
| [`project-chat-root`](../project-chat-root/plan.md) §3.8 | – | FR-049 |
| Commit `871eec9f` | – | FR-019, FR-064 |
| Alleen de code (`code`) | – | FR-002, FR-003, FR-007, FR-009 tot en met FR-011, FR-014, FR-016, FR-018, FR-021, FR-024, FR-026, FR-028, FR-029, FR-033, FR-034, FR-036, FR-039, FR-040, FR-043 tot en met FR-048, FR-051, FR-053, FR-056, FR-057, FR-059 tot en met FR-063, FR-065, FR-066 |

Vervangen: de sidecar uit `frontend-contract.md` §5.4 en de kolom "Details" uit `ui-ux-overhaul.md` (K10).
