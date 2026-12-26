# Het sessiescherm: specificatie

Wat het scherm doet waarin de gebruiker met de AI werkt: vragen stellen, het werk volgen, beslissen, stoppen en
terugdraaien. Hoe het gebouwd is, staat in [plan.md](plan.md).

| | |
|---|---|
| **Status** | Gebouwd en in `nightly`, zonder releaseschakelaar (V3-1). Dicteren staat op slot. De delen over teamkennis staan achter `bonzaiworkTeamKnowledge`, die standaard uit staat. Of de takenlijst (PlanCard) buiten de demo ooit verschijnt, is niet vastgesteld (OV-01). |
| **Peildatum** | 25 december 2026. De code is gelezen op commit `986ab2457`. De app is niet gestart en er zijn geen tests gedraaid voor deze specificatie. |
| **Bronnen** | [`ui-v3.md`](../../ui-v3.md) (leidend); [`ui-v2.md`](../../ui-v2.md); [`ui-ux-overhaul.md`](../../ui-ux-overhaul.md) en [de stand ervan](../../ui-ux-overhaul-stand.md); [`frontend-contract.md`](../../frontend-contract.md) §5.4; [`ontbrekende-server-routes.md`](../../ontbrekende-server-routes.md); het [ontwerpsysteem](../../design-system/README.md); de [werklijst van fase 7](../../to-do/delen-op-verzoek-fase7/werklijst.md); de bevindingen van [ronde 4](../../to-do/delen-op-verzoek-fase5/bevindingen-ronde4-app.md), [ronde 6](../../to-do/delen-op-verzoek-fase5/bevindingen-ronde6-app.md) en [ronde 8](../../to-do/delen-op-verzoek-fase5/bevindingen-ronde8.md); [`architectuur/ui-app.md`](../../kennisbank/knowledge/architectuur/ui-app.md) en [`architectuur/engine-v2.md`](../../kennisbank/knowledge/architectuur/engine-v2.md) |
| **Besluiten** | In de kennisbank en in `ui-v3.md`; per eis in bijlage A |
| **Grenst aan** | [sessies](../sessies/spec.md) (lijsten, het menu, archiveren, vastmaken, verwijderen), [modellen](../modellen/spec.md) (de modelkiezer, Auto, sterren, effort), [documentpaneel](../documentpaneel/spec.md) (het paneel rechts en bestandslinks), [teamkennis](../teamkennis/spec.md) (`/delen`, de deelkaart), [my-agent](../my-agent/spec.md) (de kaarten van My agent), [projecten](../projecten/spec.md) (de projectpagina), [voor-jou](../voor-jou/spec.md) (dezelfde kaarten op de startpagina), [connecties](../connecties/spec.md) (aanmelden en beheren), [werkwijzen-en-skills](../werkwijzen-en-skills/spec.md) (wat er in de lijst met `/` staat), [routines](../routines/spec.md), [litellm-en-keys](../litellm-en-keys/spec.md) (de Bonzai Key), [engine-en-toegang](../engine-en-toegang/spec.md) (starten van de engine, wat de AI mag, de kaart voor lezen in een ander project), [frontend-contract-en-demo](../frontend-contract-en-demo/spec.md) (het contract met de backend en de demo), [project-chat-root](../project-chat-root/spec.md) (in welke map een sessie draait), [my-agent-opslag](../my-agent-opslag/spec.md) (de regel over bewaren onder een beurt), [ontwerpsysteem-en-teksten](../ontwerpsysteem-en-teksten/spec.md), [app-shell](../app-shell/spec.md) (tabbladen, venster) |
| **Beslist door** | de eigenaar van BonzaiWork |

## Hoe je dit leest

- `spec.md` zegt wat het product doet en waarom, `plan.md` hoe het gebouwd is. Een volgende ronde begint hier: eerst de
  specificatie, dan het plan, dan de code.
- De specificatie beschrijft wat er nu is, niet wat er moet komen. Waar een document en de code verschillen, volgt ze de
  code en noemt ze het verschil in §13. Wat nog beslist moet worden, staat in §14. Een zwakke plek die in de code zit,
  staat in §12: dat is geen gewenst gedrag.
- Teksten van de app staan in het Engels tussen aanhalingstekens, precies zoals de app ze toont. `<naam>` is een
  ingevulde waarde.
- Nummers: `US` gebruikersverhaal, `FR` functionele eis, `NFR` niet-functionele eis, `SC` succescriterium, `RG`
  randgeval, `BG` bekende grens, `K` tegenspraak, `OV` open vraag.
- Tussen haakjes staat waar een eis vandaan komt: een besluit (`V3-9`, `V2-5`, `P33`), een regel uit `DESIGN.md` (`T4`,
  `C5`), een punt uit een gebruikerstest of review (`A51`, `G1`, `Y5`), een document (`ui-v3`), of `code` als alleen de
  code het zegt. Staat er geen reden bij en is die niet vanzelfsprekend, dan staat er "reden niet vastgelegd".
- "Afgeleid" betekent: het volgt uit de code, maar geen test of document zegt het en het is niet waargenomen.
- Toetsen: ⏎ is Enter, ⇧ Shift, ⌥ Alt, ⌘ Command. Waar ⌘ staat, geldt op Windows en Linux Ctrl.
- Merktekens in deze specificatie:
  - **[DEMO]** komt alleen in de demo voor;
  - **[OP SLOT]** zichtbaar, maar uitgeschakeld;
  - **[VLAG UIT]** gebouwd, achter een schakelaar die standaard uit staat;
  - **[VOORSTEL]** niet gebouwd;
  - **[OPEN]** de eigenaar moet nog beslissen, of het is nog niet uitgezocht;
  - **[NIET GEMETEN]** niet getest met het echte systeem.

## 1. In het kort

Een sessie is een reeks vragen van de gebruiker, elk met het antwoord van de AI eronder. Het scherm heeft een kop met
waar je bent, een leeskolom met de sessie, en onderaan vast de composer, waarin de gebruiker typt.

De gebruiker typt een vraag en drukt op ⏎. De vraag staat meteen in beeld. Terwijl de AI werkt, ziet de gebruiker elke
stap als een gewone zin ("Reading begroting.xlsx") en de tekst die groeit. Is het antwoord klaar, dan klapt het
werkspoor in tot één regel, "Worked · 42s · 3 steps · 2 sources", met de bronnen als chips eronder. Wie wil weten wat er
precies gebeurde, klapt de regel open.

Heeft de AI toestemming of een keuze nodig, dan staat er een kaart aan het eind van het antwoord en wacht de composer.
Gaat er iets mis, dan staat de fout op de plek waar ze gebeurde, met een knop of raad die helpt. De gebruiker kan altijd
stoppen, en stoppen is geen fout.

Tijdens het werk kan de gebruiker doorgaan: ⏎ zet een bericht in de wachtrij, ⌘⏎ geeft het meteen aan de AI. Vanuit een
eerdere vraag kan hij in een kopie verdergaan, alles vanaf dat punt terugdraaien, of er een routine van maken.

Alles loopt via OpenCode v2, de engine, op de computer van de gebruiker. Het scherm luistert naar de engine en leest de
geschiedenis opnieuw als een antwoord klaar is of als de verbinding terugkomt.

## 2. Waarom

**Het probleem.** De gebruikers zijn niet technisch. Een AI die bestanden leest, commando's draait en connecties
gebruikt, is voor hen een zwarte doos of een muur van techniek. Ze moeten kunnen zien wat er gebeurt, op het juiste moment
beslissen, en terug kunnen als het anders liep dan bedoeld.

**De principes waar de rest uit volgt:**

- **Een gewone zin bovenaan, de details eronder** (V3-3). Namen van hulpmiddelen, parameters en ruwe fouttekst staan
  alleen achter "Technical details".
- **Wat waar is, staat in beeld** (DESIGN `P1`). Alleen een voltooide stap heeft iets gewijzigd. Een wijziging die op
  toestemming wacht, telt nog niet.
- **Een eigen besluit is geen fout** (DESIGN `C5`). Stoppen en weigeren staan in neutrale inkt; rood is alleen voor wat
  echt misging.
- **Een fout staat op haar plek, met de oplossing ernaast** (besluit "fouten op hun plek"). Een melding die vanzelf
  verdwijnt, neemt haar oplossing mee.
- **Beslissen doe je bewust** (DESIGN `P8`, `P9`, `T4`). Een kaart noemt handeling, gegevens en risico, en een toets die
  nog van iets anders was, mag nooit een beslissing worden.
- **Niets verplaatst de lezer** (DESIGN `S5`). Wie zelf scrolt, houdt zijn plek.
- **De actie van de gebruiker is meteen zichtbaar** (DESIGN `P11`). Een verstuurd bericht staat er direct, niet pas als
  de engine het bevestigt.
- **De app doet niet alsof.** Wat de engine niet kan, zegt de app eerlijk: Undo gaat over alles na een punt, en
  terugkomen op een beslissing is een nieuw bericht (V3-9).

**Hoe het zo kwam.** In v2 had de sessie tabbladen voor antwoord en bronnen, een keuze van agent, en stuurde ⏎ tijdens het
werk een bericht direct naar de AI. Het ontwerpsysteem (v3, besloten op 17 december 2026) is leidend en verving dat:
bronnen staan bij de stappen, er is één agent, en ⏎ zet in de wachtrij. Veel regels over scrollen en focus komen uit
gebruikerstests en reviews van de deelkaart; ze gelden voor het hele scherm.

## 3. Begrippen

| Begrip | In de app | In code en docs | Betekenis |
|---|---|---|---|
| Sessie | "session" | `Chat`, `chatId`; in de engine `session`; in de kennisbank "gesprek" | Een reeks vragen en antwoorden in één project |
| Vraag | – | gebruikersbericht, `exchange` | Een bericht van de gebruiker, dat boven zijn antwoord staat |
| Beurt | "Reply" (naam voor schermlezers) | `turn`, assistentberichten | Alles wat de AI doet en zegt na één vraag |
| Stap | "step" | onderdeel `tool` of `reasoning` | Eén gebruik van een hulpmiddel, of één stuk nadenken |
| Werkspoor | "Worked" | `StreamingTrace`, `WorkedTrace` | De stappen van een beurt, live of na afloop |
| Bron | "Sources" | `SourceChip` | Bestand, webpagina, zoekopdracht of notitie die een afgeronde stap gebruikte |
| Composer | – | `Composer` | Het hele vak onderaan: het tekstveld, de bijlagen en chips, en de rij met knoppen |
| Tekstveld van de composer, kort "het veld" | – | `composer-input` | Het veld in de composer waarin de gebruiker typt |
| Chip | – | – | Een klein blokje: een bijlage, skill, commando, bron of connectie |
| Commando | "Skills" (dezelfde lijst) | `command` | Een vaste opdracht die de engine uitvoert, met de tekst als aanvulling |
| Skill | "Skills" | `skill`; "werkwijze" in oudere documenten | Een aanpak die de AI kan gebruiken; de gebruiker kan er meer kiezen |
| Wachtrij | "Queue" | `queue`, `useQueue` | Berichten die wachten tot de AI klaar is |
| Werkbak | "While your agent works" (naam voor schermlezers) | `QueueTray` | Het vak boven de composer met de tabbladen "Queue", "Steps" en "Subagents" |
| Bijsturen | "Send now" | `delivery: "steer"` | Een bericht dat de AI meeneemt in wat hij nu doet |
| Beslissing | "Waiting for you" | `permission`, `question`/`form`, `decision` | Een toestemming of een vraag waarop de beurt wacht |
| Kopie | "a copy" | `fork` | Een nieuwe sessie met alles vóór een gekozen vraag |
| Terugdraaien | "Undo back to here", "Undo" | `revert` | Alles vanaf een punt verbergen en de bestanden terugzetten |
| Subagent | "Subagents", "Subtask" | `task`, `childChatId` | Een eigen sessie die de AI start voor een deel van het werk |
| Beurtenbalk | "Questions in this session" | `TurnRail` | De streepjes rechts, één per vraag |
| Dock | – | `composer-dock` | De vaste onderrand met werkbak, kaarten van My agent en composer |
| Project | "project" | `Project`; op de server `workspace` | Een werkmap met eigen instructies, sessies en Bonzai Key |
| My agent | "My agent" | `kind: "personal"`; in de docs "persoonlijk brein" | De eigen notities en skills van de gebruiker, en de agent die antwoordt |
| Teamkennis | "team knowledge" | `kind: "shared"`, map `_gedeeld` | De gedeelde laag van een project **[VLAG UIT]** `bonzaiworkTeamKnowledge` |
| Deelkaart | "Share with team" | `ShareCard`, `ChatShareCard` | De kaart in de sessie waarop de gebruiker beslist of een notitie naar het team gaat **[VLAG UIT]** |
| Systeembestand | – | `SYSTEM_PARTS`, `SYSTEM_FILES` | Een bestand in een map `_system`, `HARNESS` of `_meta`, of met de naam `AGENTS.md`, `USER.md` of `SOUL.md`. Een systeembestand van teamkennis is hetzelfde, in de map `_gedeeld` |
| Bonzai Key | "Bonzai Key" | `key`; in LiteLLM "virtual key" | De sleutel waarmee een project modellen gebruikt |
| Connectie | "Connections" | MCP-server | Een dienst die de AI kan gebruiken, zoals een agenda of een takenlijst |
| Paneel | – | `DocumentPanel` | Het vak rechts naast de sessie waarin een bestand opent |
| De AI | "your agent" | het model met zijn hulpmiddelen | Wie antwoordt en stappen zet |
| De engine | "the AI service" | OpenCode v2 | Voert de beurten uit op de computer van de gebruiker |
| De server | "the local server" | de OpenWork-server met de hooks van BonzaiWork | Verbindt de app met de engine en de projectmappen |
| De app | "Bonzai" | `apps/bonzaiwork` | Wat de gebruiker ziet |

**Woorden die meer betekenen.** "Undo" heet de knop op een wijziging, "Undo back to here" de knop bij een vraag; beide
draaien alles vanaf een punt terug. "Retry" is op een fout van een beurt "de vraag opnieuw stellen", en op een fout bij
het laden "opnieuw ophalen". "Skills" is in de app de naam van de lijst met skills én commando's.

## 4. Doelen en wat er bewust niet is

**Doelen**

- **D-1** De gebruiker ziet op elk moment of de AI werkt, wacht, klaar is, gestopt is of mislukte, en waarom.
- **D-2** De gebruiker volgt het werk in gewone woorden en kan elk detail opzoeken als hij dat wil.
- **D-3** De AI doet niets waarvoor toestemming nodig is zonder een bewuste keuze van de gebruiker.
- **D-4** De gebruiker kan doorwerken terwijl de AI werkt, en kan stoppen en terug.
- **D-5** Wat de gebruiker typt gaat niet verloren als versturen mislukt. (Er zijn gaten: BG-01, BG-02, BG-04, BG-28, BG-34.)
- **D-6** Wie leest, wordt niet verplaatst.
- **D-7** Alles is te bedienen met het toetsenbord en te volgen met een schermlezer.

**Bewust niet gebouwd**

| Wat niet | Reden | Besloten in |
|---|---|---|
| Een keuze van agent | My agent is de enige agent; het project bepaalt alleen de context en de key | V3-5 |
| Een sessie zichtbaar maken voor het team | Sessies zijn privé; delen gaat met gekozen notities | V3-7 |
| Eén bewerking terugdraaien | De engine draait alleen per bericht terug | V3-9 |
| Een gegeven antwoord of toestemming echt herzien | De engine houdt geen spoor bij om een kaart uit op te bouwen | V3-9 |
| Een sessie naar een ander project verplaatsen | Er is nog geen opzet voor de map en de key; alleen in de app verplaatsen laat de AI in de oude map en met de oude key werken. De engine heeft wel een route om een sessie te verplaatsen (K2; [sessies](../sessies/spec.md) K2 en OV-04) | V3-9 |
| Dicteren | Komt later, eventueel met een lokaal model **[OP SLOT]** | V2-5 |
| Tabbladen Answer en Sources | De bronnen staan bij de stappen van elk antwoord | ui-v3, stap 4b |
| Uitvoermodus en model in het sessiemenu | De uitvoermodus staat in de projectinstellingen, het model in de composer | ui-v3, stap 4 en V3-8 |
| Een knop "Add context with @" en een regel met toetsen onder het veld | De placeholder zegt al dat `@` een bestand toevoegt | ui-v3, stap 4d |
| Sneltoetsen op de knoppen van een kaart tonen | Volgt het ontwerp | ui-v3, stap 4c |

**In het ontwerp, niet gebouwd [VOORSTEL]:** afbeeldingen in een antwoord met een viewer (MediaCard), een bestandsnaam
boven een codeblok, een kaart voor een commando met exitcode, een downloadkaart voor een bestand, een scheiding bij een
samengevatte sessie, een eigen lege staat van een sessie, Retry op één stap, en direct inloggen of uitzetten vanaf een
connectie-chip.

## 5. Wie ermee te maken heeft

| Rol | Wat die doet |
|---|---|
| Gebruiker | Stelt vragen, volgt het werk, beslist, stopt, draait terug. Niet technisch |
| De AI | Antwoordt, gebruikt hulpmiddelen, vraagt toestemming, stelt vragen, start subagents |
| De engine | Voert de beurt uit, bewaart sessies en berichten, stuurt gebeurtenissen |
| De server | Geeft de engine door aan de app, bewaart bijlagen in het project |
| De app | Toont, vertaalt stappen naar zinnen, bewaart concepten en beslissingen op het apparaat |
| De beheerder van de Bonzai Key | Regelt budget en modellen; de fouten daarover verwijzen naar de key |
| Gebruiker met een schermlezer | Hoort een korte status in plaats van elke letter |

## 6. Gebruikersverhalen en acceptatiescenario's

### US-1 Een sessie openen en terugvinden (P1)

Als gebruiker open ik een sessie en zie ik meteen waar ik gebleven was.

**Waarom P1:** zonder dit is er geen sessie om in te werken.
**Los te toetsen:** open een sessie met drie vragen vanuit de lijst, via een oude link, en zonder verbinding.

1. **Gegeven** een sessie die klaar is, **wanneer** de gebruiker haar opent, **dan** staat de laatste vraag 32px onder de
   bovenrand, met het antwoord eronder.
2. **Gegeven** een sessie waarin de AI werkt, **wanneer** de gebruiker haar opent, **dan** staat het einde in beeld en
   volgt het scherm wat erbij komt.
3. **Gegeven** een sessie die nog laadt, **wanneer** het scherm opent, **dan** staat er een skelet in de vorm van de
   sessie.
4. **Gegeven** een sessie die niet op de eerste pagina van de lijst staat, **wanneer** de gebruiker haar opent, **dan** zoekt
   de app verder, hooguit 20 volgende pagina's, en toont ondertussen het skelet.
5. **Gegeven** een verwijderde sessie, **wanneer** de gebruiker haar adres opent, **dan** staat er "This session no longer
   exists" met "It may have been deleted or moved to another project.", "Close tab" (als er een tabblad is) en "Go to
   project".
6. **Gegeven** dat de lijst met sessies niet laadt, **wanneer** de gebruiker een sessie opent, **dan** staat er "Could not
   load this project's sessions" met "Check your connection and try again." en "Retry", en haalt Retry alles opnieuw op.
7. **Gegeven** dat alleen de berichten niet laden, **wanneer** de sessie opent, **dan** staat er "This session could not be
   loaded." met "Retry".
8. **Gegeven** een open sessie, **wanneer** de gebruiker op de naam in de kop klikt, een nieuwe naam typt en ⏎ drukt, **dan**
   verandert, zodra ze bewaard is, de naam in de kop, het tabblad en de lijsten, en meldt de app "Name changed". Mislukt het
   bewaren, dan blijft de oude naam en staat er een melding.
9. **Gegeven** een open naamveld, **wanneer** de gebruiker Esc drukt of het veld leeg laat, **dan** blijft de oude naam.

### US-2 Een vraag stellen en het antwoord volgen (P1)

Als gebruiker stel ik een vraag en zie ik het antwoord ontstaan.

**Waarom P1:** dit is de kern van het product.
**Los te toetsen:** stuur een vraag waarbij de AI een bestand leest en daarna schrijft.

1. **Gegeven** tekst in het tekstveld van de composer, een model en een Bonzai Key, **wanneer** de gebruiker ⏎ drukt, **dan**
   is het veld leeg, staat de vraag meteen in de sessie en volgt het scherm het einde.
2. **Gegeven** een verstuurde vraag waarop nog niets terugkwam, **wanneer** de AI begint, **dan** staat er "Thinking" met
   een pulserende stip.
3. **Gegeven** een lopende beurt, **wanneer** de AI een bestand leest, **dan** staat er "Reading" met de bestandsnaam, en
   na afloop "Read" met een ✓.
4. **Gegeven** een beurt met meer dan drie afgeronde stappen, **wanneer** de volgende begint, **dan** blijven de laatste
   drie afgeronde stappen staan en worden de oudere één regel, zoals "2 steps".
5. **Gegeven** dat de AI schrijft, **wanneer** er een half codeblok of een open `**` binnenkomt, **dan** verspringt de
   opmaak niet en volgt een blauwe cursor de tekst.
6. **Gegeven** een beurt die klaar is, **wanneer** het laatste stuk tekst er staat, **dan** klapt het werkspoor in, staat
   er onder het antwoord "Copy", "Try another model" en de tijd als `14:04`, en verspringt de tekstgrootte niet.
7. **Gegeven** een lang antwoord, **wanneer** de gebruiker het leest, **dan** blijft de vraag bovenaan staan, met een
   schaduw zolang ze vastzit.
8. **Gegeven** een antwoord dat een bestand in het project maakte of wijzigde, **wanneer** de beurt klaar is, **dan** staat
   dat bestand als kaart onder het antwoord (voor schermlezers de groep "What this session produced").

### US-3 Zien wat de AI deed en waar het vandaan komt (P1)

Als gebruiker wil ik kunnen nagaan wat er gebeurde en waarop een antwoord steunt.

**Waarom P1:** vertrouwen in het antwoord hangt hiervan af.
**Los te toetsen:** laat de AI twee bestanden lezen, één wijzigen en één webpagina openen.

1. **Gegeven** een afgeronde beurt met drie stappen en twee bronnen in 42 seconden, **wanneer** de gebruiker naar het
   antwoord kijkt, **dan** staat er "Worked · 42s · 3 steps · 2 sources", ingeklapt, met de bronnen als chips.
2. **Gegeven** een beurt waarin de AI werkte, schreef en weer werkte, **wanneer** ze klaar is, **dan** staan de reeksen
   stappen en de tekst in de volgorde waarin het gebeurde, en begint de tweede reeks met "3 more steps", gevolgd door haar
   duur en bronnen.
3. **Gegeven** een ingeklapte regel, **wanneer** de gebruiker haar openklapt, **dan** ziet hij per stap een teken, de zin
   en de duur vanaf 1 seconde.
4. **Gegeven** een open werkspoor, **wanneer** de gebruiker "Technical details" van een stap opent, **dan** ziet hij de
   ruwe invoer ("Input") en uitvoer ("Output").
5. **Gegeven** een bron die een projectbestand is, **wanneer** de gebruiker op de chip klikt, **dan** opent het bestand
   naast het antwoord en is de chip ingedrukt. Is het gewijzigd, dan staat er "changed" bij.
6. **Gegeven** een bron die een webpagina is, **wanneer** de gebruiker klikt, **dan** opent ze in de browser van het
   systeem.
7. **Gegeven** een bron die een zoekopdracht of een notitie is, **wanneer** de gebruiker klikt, **dan** gebeurt er niets:
   die chips zijn geen knop.
8. **Gegeven** een stap die de AI nodig had voor zijn eigen boekhouding, **wanneer** de beurt klaar is, **dan** staat die
   stap nergens en telt ze niet mee.

### US-4 Toestemming geven of weigeren (P1)

Als gebruiker beslis ik zelf over handelingen waarvoor toestemming nodig is.

**Waarom P1:** dit is de rem op wat de AI op de computer doet.
**Los te toetsen:** laat de AI een bestand schrijven in een project dat eerst vraagt.

1. **Gegeven** dat de AI een bestand wil wijzigen, **wanneer** dat toestemming vraagt, **dan** staat er aan het eind van
   het antwoord een kaart "Change files" met de bestandsnaam en "can be undone · only you see the change", en met de
   knoppen "Allow", "Always allow (<project>)" en "Deny".
2. **Gegeven** dat de AI een commando wil draaien, **wanneer** de kaart verschijnt, **dan** staat het hele commando er
   letterlijk, met "cannot be undone".
3. **Gegeven** een open kaart, **wanneer** de gebruiker "Allow" kiest, **dan** verdwijnt de kaart, werkt de AI door en
   krijgt het tekstveld van de composer de focus.
4. **Gegeven** een open kaart, **wanneer** de gebruiker "Always allow (<project>)" kiest, **dan** vraagt de engine het voor
   dit project niet meer voor het bereik dat in de tooltip staat.
5. **Gegeven** een verzoek waarvoor de engine niet zegt wat "altijd" zou betekenen, **wanneer** de kaart verschijnt,
   **dan** ontbreekt "Always allow".
6. **Gegeven** een open kaart, **wanneer** de gebruiker "Deny" kiest, **dan** staat de stap in het werkspoor als "denied by
   you", in neutrale inkt, en onder de beurt "You denied: <handeling>".
7. **Gegeven** dat het antwoord niet aankomt, **wanneer** de gebruiker kiest, **dan** blijft de kaart staan, staat de fout
   in de kaart en kan hij opnieuw kiezen.
8. **Gegeven** dat de kaart verschijnt terwijl de gebruiker net ⏎ indrukte, **wanneer** die toets binnen 300 ms op de kaart
   terechtkomt, **dan** gebeurt er niets.
9. **Gegeven** een kaart die de focus van de app kreeg, **wanneer** de gebruiker Esc drukt zonder de kaart zelf te hebben
   aangeraakt, **dan** wordt er niet geweigerd.
10. **Gegeven** een kaart en iemand die in een ander tekstveld typt, **wanneer** de kaart verschijnt, **dan** houdt dat veld
    de focus.

### US-5 Een vraag van de AI beantwoorden (P1)

Als gebruiker kies ik uit wat de AI voorlegt, of zeg ik het in mijn eigen woorden.

**Waarom P1:** de beurt wacht erop.
**Los te toetsen:** laat de AI een keuze uit drie voorleggen; daarna een vraag met twee velden.

1. **Gegeven** een vraag met keuzes, **wanneer** de kaart verschijnt, **dan** is er niets vooraf gekozen en staat "Confirm"
   uit tot elk veld een antwoord heeft.
2. **Gegeven** een optie die eindigt op "(Recommended)" of "(Aanbevolen)", **wanneer** de kaart verschijnt, **dan** staat
   dat achtervoegsel er niet en heeft de optie het label "Recommended".
3. **Gegeven** een open kaart met de focus, **wanneer** de gebruiker 2 drukt en dan ⏎, **dan** is de tweede optie van het
   eerste veld het antwoord.
4. **Gegeven** een vraag die een eigen antwoord toelaat, **wanneer** de gebruiker in "Say it in your own words" typt,
   **dan** vervalt bij één keuze de gekozen optie.
5. **Gegeven** een vraag waarbij meer antwoorden mogen, **wanneer** de gebruiker twee opties aanvinkt en zelf iets typt,
   **dan** gaan alle drie mee.
6. **Gegeven** een open vraag, **wanneer** de gebruiker "Stop" kiest, **dan** stopt de beurt; de AI beslist niet zelf
   verder.
7. **Gegeven** dat de vraag intussen elders beantwoord is, **wanneer** de gebruiker bevestigt, **dan** staat in de kaart
   "This question has already been answered."
8. **Gegeven** een bevestigd antwoord, **wanneer** de kaart weg is, **dan** staat onder de beurt "You chose: <antwoord>" met
   "Update".

### US-6 Stoppen en verdergaan (P1)

Als gebruiker onderbreek ik de AI wanneer ik wil.

**Waarom P1:** zonder stoppen is er geen controle.
**Los te toetsen:** stop een beurt tijdens een stap, en een tweede terwijl de AI alleen schrijft.

1. **Gegeven** een lopende beurt zonder open kaart waarin al een stap of tekst staat, **wanneer** de gebruiker "Stop" kiest,
   **dan** stopt de AI en staat er "Stopped by you" met "Continue", niet een fout. Staat er alleen nog "Thinking", dan stopt
   de AI ook, maar komt die regel er niet (BG-15).
2. **Gegeven** een lopende beurt en een leeg tekstveld van de composer, **wanneer** de gebruiker Esc drukt, **dan** stopt de AI ook.
3. **Gegeven** een gestopte beurt, **wanneer** de gebruiker "Continue" kiest, **dan** gaat "Continue where you left off."
   als bericht naar de AI.
4. **Gegeven** een beurt die tijdens een stap gestopt is, **wanneer** de gebruiker de sessie later opent, **dan** staat
   "Stopped by you" er nog. Was de AI alleen aan het schrijven, dan staat het er na het opnieuw openen niet meer (BG-15).
5. **Gegeven** een gestopte beurt met een wachtend bericht, **wanneer** de beurt voorbij is, **dan** gaat het wachtende
   bericht alsnog weg (OV-04).

### US-7 Een mislukte beurt of stap oplossen (P1)

Als gebruiker wil ik weten wat er misging en wat ik kan doen.

**Waarom P1:** zonder oplossing loopt het werk vast.
**Los te toetsen:** gebruik een key zonder budget; vraag om een bestand dat niet bestaat. In de demo geven "#budget" en
"#fout" in een bericht zo'n fout **[DEMO]**.

1. **Gegeven** een key zonder budget, **wanneer** de beurt mislukt, **dan** staat er "The Bonzai Key’s budget is used up"
   met "Increase budget", en alleen onder "Technical details" de ruwe tekst.
2. **Gegeven** een onbereikbare server, **wanneer** de beurt mislukt, **dan** staat er "The server is not reachable" met
   "Retry".
3. **Gegeven** een model dat niet bij de key hoort, **wanneer** de gebruiker "Choose another model" kiest, **dan** krijgt
   het tekstveld van de composer de focus, waar de modelpil staat.
4. **Gegeven** een mislukte beurt, **wanneer** de gebruiker "Retry" kiest, **dan** verdwijnt de mislukte poging, gaat
   dezelfde tekst opnieuw weg en meldt de app "Started again".
5. **Gegeven** een stap die een bestand niet vond, **wanneer** de beurt klaar is, **dan** staat onder het werkspoor de stap
   met "failed" en "Check whether the file still exists".
6. **Gegeven** een wijziging die eerst mislukte en daarna op dezelfde bestanden lukte, **wanneer** de beurt klaar is,
   **dan** staat er geen losse fout; in het werkspoor staat ↻ met "done again".
7. **Gegeven** een stap die door een regel van de engine geweigerd is ("Blocked by configuration policy"), **wanneer** ze
   in beeld komt, **dan** staat er geen raad over een vergrendeld bestand.

### US-8 Een sessie beginnen met een bericht (P1)

Als gebruiker begin ik een sessie door iets te typen, waar ik ook ben.

**Waarom P1:** zo begint bijna elke sessie.
**Los te toetsen:** begin vanaf Voor jou, New session en de projectpagina; doe het ook met een server die uit staat.

1. **Gegeven** tekst in het tekstveld van de composer van een project zonder open sessie, **wanneer** de gebruiker verstuurt,
   **dan** opent de nieuwe sessie met zijn bericht er al in.
2. **Gegeven** dat de sessie niet gemaakt kan worden, **wanneer** hij verstuurt, **dan** staat er "The session could not be
   started. <reden>" en blijft de tekst staan waar hij stond.
3. **Gegeven** dat de sessie er is maar het bericht niet aankomt, **wanneer** de sessie opent, **dan** staat de tekst als
   concept in het tekstveld van de composer, met "Your message was not sent. <reden>" en "Resend".
4. **Gegeven** die melding, **wanneer** de gebruiker "Resend" kiest en het lukt, **dan** gaat dezelfde invoer weg, met de
   bijlagen, en is het teruggezette concept weg.
5. **Gegeven** een bestaande sessie, **wanneer** versturen mislukt, **dan** verdwijnt het bericht uit de sessie, staat de
   melding er en staan tekst, bijlagen, commando en skills weer in het veld.

### US-9 Bestanden, skills en commando's meegeven (P2)

Als gebruiker geef ik de AI mee wat hij nodig heeft.

**Waarom P2:** een vraag kan ook zonder, maar veel werk gaat over bestanden.
**Los te toetsen:** voeg een bestand toe via +, plakken en slepen; kies iets met `/` en met `@`.

1. **Gegeven** een bestand van 3 MB, **wanneer** de gebruiker het toevoegt met "Add file", plakt of op de sessie sleept,
   **dan** staat het als chip met naam en grootte boven de tekst.
2. **Gegeven** een bestand boven 25 MB, **wanneer** hij het toevoegt, **dan** staat er "<namen> is larger than 25 MB. Choose
   a smaller file." en gaan de andere bestanden gewoon mee.
3. **Gegeven** een leeg veld, **wanneer** hij `/` typt, **dan** staat er een lijst "Skills" met hooguit 8 regels.
4. **Gegeven** die lijst, **wanneer** hij een commando kiest, **dan** wordt het een chip en vervangt het een eerder gekozen
   commando; een skill komt erbij.
5. **Gegeven** tekst in het veld, **wanneer** hij `@` en een deel van een bestandsnaam typt, **dan** staat er "Files in this
   project" met hooguit 8 bestanden, en zet kiezen het pad als tekst neer.
6. **Gegeven** een lijst zonder treffer, **wanneer** hij `/onbekend` typt en ⏎ drukt, **dan** gaat dat als gewone tekst weg.
7. **Gegeven** alleen een bijlage, **wanneer** hij wil versturen, **dan** staat de knop uit: er is tekst of een commando
   nodig.
8. **Gegeven** een skill die het project niet toestaat, **wanneer** hij in een sessie verstuurt, **dan** gaat er niets weg en
   staat er "Your message was not sent. This skill is not allowed in this project. Nothing was sent."

### US-10 Doorwerken terwijl de AI werkt (P2)

Als gebruiker zet ik een volgende vraag klaar, of stuur ik bij.

**Waarom P2:** het scheelt wachten, maar de sessie werkt ook zonder.
**Los te toetsen:** stuur tijdens een beurt één bericht met ⏎ en één met ⌘⏎.

1. **Gegeven** een lopende beurt, **wanneer** de gebruiker tekst typt en ⏎ drukt, **dan** staat het bericht in het tabblad
   "Queue" en is het veld leeg.
2. **Gegeven** een lopende beurt, **wanneer** hij ⌘⏎ drukt, **dan** gaat het bericht meteen naar de AI, die het meeneemt in
   wat hij doet.
3. **Gegeven** één wachtend bericht, **wanneer** de beurt voorbij is en het sessiescherm open staat, **dan** gaat het
   vanzelf weg.
4. **Gegeven** een wachtend bericht, **wanneer** hij "Send now" kiest, **dan** gaat het direct weg; bij "Edit" staat de tekst
   weer in het veld; bij "Remove" is het weg.
5. **Gegeven** een wachtend bericht, **wanneer** hij naar een ander tabblad gaat en terugkomt, **dan** staat het er nog.
   Sluit hij de app, dan is het weg.
6. **Gegeven** een lopende beurt met een leeg "Queue", **wanneer** hij de werkbak bekijkt, **dan** begint die op "Steps" en
   ziet hij de stappen van deze beurt.
7. **Gegeven** een wachtend bericht dat niet verstuurd kan worden, **wanneer** de beurt voorbij is, **dan** staat er een
   melding, maar het bericht is weg (BG-01).

### US-11 Lezen en navigeren in een lange sessie (P2)

Als gebruiker lees ik terug zonder dat het scherm wegspringt.

**Waarom P2:** het bepaalt of lang werk leesbaar blijft.
**Los te toetsen:** scroll tijdens een lopende beurt omhoog en kom terug met de knop.

1. **Gegeven** een lopende beurt die het scherm volgt, **wanneer** de gebruiker omhoog scrolt, **dan** blijft zijn plek
   staan en verschijnt "Jump to latest" zodra hij 80px of meer van het einde is.
2. **Gegeven** die knop, **wanneer** hij klikt, **dan** staat het einde in beeld en volgt het scherm weer.
3. **Gegeven** dat hij zelf terugscrolt naar het einde, **wanneer** er tekst bij komt, **dan** volgt het scherm weer.
4. **Gegeven** een sessie met twee vragen of meer en genoeg breedte, **wanneer** hij een streepje rechts aanwijst, **dan**
   ziet hij de vraag; klikken zet haar 32px onder de bovenrand.
5. **Gegeven** dat de sessie nog laadt, **wanneer** hij al scrolt, **dan** verplaatst de app hem daarna niet meer.
6. **Gegeven** een laag venster, **wanneer** de app naar een kaart scrolt, **dan** beweegt alleen de sessie; de kop en de
   tabbladen blijven staan.

### US-12 Verdergaan in een kopie of met een ander model (P2)

Als gebruiker probeer ik een andere weg zonder de oude kwijt te raken.

**Waarom P2:** het maakt proberen veilig.
**Los te toetsen:** kies bij de tweede vraag van een sessie "Continue from here in a copy" en bij een antwoord "Try another
model".

1. **Gegeven** een vraag in een sessie, **wanneer** de gebruiker "Continue from here in a copy" kiest, **dan** opent een
   nieuwe sessie met alles vóór die vraag, staat de tekst van de vraag in het tekstveld van de composer en meldt de app "Copy made".
2. **Gegeven** een antwoord, **wanneer** hij "Try another model" opent, **dan** ziet hij "Run again with another model" met
   de andere modellen, de gesterde bovenaan.
3. **Gegeven** die lijst, **wanneer** hij een model kiest, **dan** maakt de app een kopie tot aan de vraag, stuurt de vraag
   daar met dat model, opent de kopie en meldt "Started again in a copy". De oude sessie blijft zoals ze was.
4. **Gegeven** dat de kopie niet gemaakt kan worden, **wanneer** hij kiest, **dan** staat er een melding en blijft hij in de
   sessie.

### US-13 Terugdraaien en herstellen (P2)

Als gebruiker maak ik ongedaan wat de AI deed.

**Waarom P2:** het is het vangnet na een verkeerde weg.
**Los te toetsen:** laat de AI twee bestanden wijzigen, draai de eerste terug en herstel.

1. **Gegeven** een sessie in rust, **wanneer** de gebruiker bij een vraag "Undo back to here" kiest, **dan** verdwijnen die
   vraag en alles erna, gaan de bestanden terug, meldt de app "Undone" met "Restore", en staat er "Part of this session was
   undone, including file changes." met "Restore".
2. **Gegeven** een teruggedraaide sessie, **wanneer** hij "Restore" kiest, **dan** staat alles er weer en meldt de app
   "Restored".
3. **Gegeven** een teruggedraaide sessie, **wanneer** hij een nieuw bericht stuurt, **dan** vervalt de mogelijkheid om te
   herstellen. Zijn bericht komt pas in beeld als de engine het aannam (BG-29).
4. **Gegeven** een wijziging in een antwoord, **wanneer** hij op de kaart "Undo" kiest, **dan** vraagt de app eerst "Undo
   this change and everything after it, also later changes to files?" en gebeurt er pas iets na bevestigen.
5. **Gegeven** een lopende beurt, **wanneer** hij naar een vraag kijkt, **dan** ontbreekt "Undo back to here"; een
   wijzigingskaart van de lopende beurt is er nog niet. Een wijzigingskaart van een eerdere beurt houdt "Undo" (BG-26).
6. **Gegeven** dat terugdraaien mislukt, **wanneer** hij het kiest, **dan** komt het verborgen deel terug, met een melding.

### US-14 Terugkomen op een beslissing (P3)

Als gebruiker herzie ik een weigering of een keuze.

**Waarom P3:** het kan ook met een gewoon bericht.
**Los te toetsen:** weiger een stap en kies daarna "Review again".

1. **Gegeven** "You denied: <handeling>" onder een beurt in rust, **wanneer** de gebruiker "Review again" kiest, **dan**
   gaat "I denied your request for this step: <handeling>. Ask me again, I want to review it." naar de AI.
2. **Gegeven** "You chose: <antwoord>", **wanneer** hij "Update" kiest, **dan** staat "About “<vraag>”: " in het tekstveld
   van de composer en gaat er pas iets weg als hij verstuurt.
3. **Gegeven** een lopende beurt, **wanneer** hij naar die regels kijkt, **dan** staan de knoppen uit.
4. **Gegeven** een beslissing op een vraag die in dit scherm verstuurd is, **wanneer** de beurt klaar is, **dan** is de regel
   volgens de code waarschijnlijk verdwenen **[NIET GEMETEN]** (BG-03).

### US-15 Een verbinding die wegvalt (P2)

Als gebruiker raak ik geen antwoord kwijt als de verbinding met de engine even weg is.

**Waarom P2:** het komt voor bij slaapstand en herstart.
**Los te toetsen:** stop de engine tijdens een beurt en start hem weer.

1. **Gegeven** een open sessie, **wanneer** de verbinding wegvalt, **dan** staat er "Reconnecting…" en blijft de sessie in
   beeld.
2. **Gegeven** een weggevallen verbinding, **wanneer** ze terugkomt, **dan** verdwijnt de balk en leest de app de eerste
   pagina sessies en de geopende berichten opnieuw, zodat er in de sessie niets ontbreekt. Een sessie buiten de eerste 60
   verdwijnt daarbij even uit beeld (BG-33).
3. **Gegeven** een net gesloten project, **wanneer** de gebruiker terugkomt, **dan** staat de sessie er meteen, als het een
   van de laatste drie is en het venster niet naar de achtergrond ging.

### US-16 Plan, wijzigingen en subagents als kaart (P2)

Als gebruiker zie ik de belangrijkste stappen zonder het werkspoor te openen.

**Waarom P2:** het maakt een wijziging controleerbaar op de plek zelf.
**Los te toetsen:** in de demo heeft één sessie een takenlijst, een bewerking en een subagent **[DEMO]**; live met een
gevraagde bewerking.

1. **Gegeven** een beurt waarin de AI een tekst in een bestand verving, **wanneer** ze klaar is, **dan** staat er "Changed
   <bestand>" met het aantal regels erbij en eraf, de regels met + en −, en "View" en "Undo".
2. **Gegeven** een wijziging van meer dan 14 regels, **wanneer** de kaart verschijnt, **dan** staan er 14 en een knop "Show
   <n> more lines".
3. **Gegeven** twee subagents in dezelfde reeks stappen, **wanneer** de beurt klaar is, **dan** staat er "Subagents (2)" met
   per kaart de opdracht, de eerste regel van de uitkomst, de duur, "Done" en "Open".
4. **Gegeven** dat de AI een takenlijst bijhoudt, **wanneer** de beurt loopt of klaar is, **dan** staat er "Plan" met
   "<n> / <m> done" en "Now" bij wat loopt. Buiten de demo **[NIET GEMETEN]** (OV-01).

### US-17 Zien welke connecties meedoen (P3)

Als gebruiker zie ik of een app die ik noem, verbonden is.

**Waarom P3:** het voorkomt een mislukte stap, maar verandert niets aan het bericht.
**Los te toetsen:** noem een verbonden en een uitgezette connectie van het project.

1. **Gegeven** een verbonden connectie van het project, **wanneer** de gebruiker haar naam typt, **dan** staat ze als chip
   met een groen vinkje in de onderste rij.
2. **Gegeven** een connectie die een aanmelding nodig heeft of mislukt is, **wanneer** hij haar noemt, **dan** heeft de chip
   een stippelrand en leidt een klik naar de connecties van het project.
3. **Gegeven** een connectie die uit staat, **wanneer** hij haar noemt, **dan** is de chip doorgestreept, met dezelfde link.
4. **Gegeven** alleen een algemeen woord zoals "google" of "online", **wanneer** hij het typt, **dan** komt er geen chip.

### US-18 De sessie volgen met een schermlezer (P2)

Als gebruiker die niet kijkt, hoor ik wat er gebeurt.

**Waarom P2:** zonder dit is de sessie niet te volgen.
**Los te toetsen:** luister mee tijdens een beurt van vier stappen met één toestemming.

1. **Gegeven** een lopende beurt, **wanneer** de stappen wisselen, **dan** klinkt "Running: <stap>", hooguit eens per 5
   seconden.
2. **Gegeven** een beurt die eindigt, **wanneer** ze klaar is, mislukt of wacht, **dan** klinkt dat meteen: "Done · 4
   steps", "Failed: <reden>", "Waiting for you: permission" of "Waiting for you: question".
3. **Gegeven** een sessie in rust, **wanneer** hij haar opent, **dan** klinkt er niets.

### US-19 Werken zonder Bonzai Key (P1)

Als gebruiker zonder key zie ik waarom ik nog niets kan sturen en waar ik dat oplos.

**Waarom P1:** elk nieuw project begint zo als er nog geen key is.
**Los te toetsen:** open een sessie in een project zonder key.

1. **Gegeven** een project zonder key, **wanneer** de gebruiker een sessie opent, **dan** staat het tekstveld van de composer
   uit met "This project has no Bonzai Key yet" en "Connect Bonzai Key", in neutrale inkt.
2. **Gegeven** een installatie met één key per gebruiker en geen key, **wanneer** hij een sessie opent, **dan** staat er "No
   Bonzai Key is connected yet" en gaat de link naar de instellingen van de app.

## 7. Functionele eisen

"Het systeem" is BonzaiWork: de app en de server samen.

### A. Openen, vinden en de kop

- **FR-001** Elke sessie heeft een eigen adres binnen haar project; een andere sessie openen begint met een vers scherm. (`code`)
- **FR-002** Het systeem zoekt een sessie die niet op de eerste pagina van 60 staat in hooguit 20 volgende pagina's, met een
  skelet zolang het zoekt. (`code`; waarom 20: reden niet vastgelegd)
- **FR-003** Een sessie die niet gevonden is, geeft "This session no longer exists" met "Go to project", en met "Close tab"
  als er een tabblad voor is. "Close tab" sluit het tabblad en opent het volgende, of de projectpagina als er geen ander is.
  (`code`)
- **FR-004** Mislukt het laden van de lijst of van de berichten, dan staat dat op de plek van de sessie, met "Retry". (besluit
  "fouten op hun plek")
- **FR-005** De kop is 52px hoog en toont het pad project / sessie; de projectnaam leidt naar het project. (`ui-v3`)
- **FR-006** De projectnaam vervalt als het werkvlak smaller is dan 440px; de naam van de sessie blijft. (`code`)
- **FR-007** Een klik op de naam, met de hint "Click to rename", of "Rename" in het menu maakt er een veld van met alle tekst
  geselecteerd. (`code`)
- **FR-008** ⏎ en het veld verlaten bewaren de naam, Esc breekt af, en een lege of gelijke naam verandert niets. (`code`)
- **FR-009** Is een nieuwe naam bewaard, dan staat ze in de kop, het tabblad, de lijsten en de titel van het venster, met de
  melding "Name changed". (`code`) Mislukt het bewaren, dan blijft de oude naam en staat er een melding. (besluit "fouten op
  hun plek")
- **FR-010** Een sessie zonder naam heet "New session" tot de engine er een geeft. (`code`)
- **FR-011** De kop toont "Only you" met een slot en de uitleg "Only you can see this session"; het is een status, geen
  knop, en vervalt als het werkvlak smaller is dan 520px. (V3-7)
- **FR-012** Een gearchiveerde sessie heeft in de kop "Archived" met "Unarchive". (`code`; archiveren zelf: zie
  [sessies](../sessies/spec.md))
- **FR-013** "Show file" en "Hide file" staan er alleen als een afgeronde beurt een bestand in het project maakte of
  wijzigde, of als er een bestand open is. (`code`; het paneel: zie [documentpaneel](../documentpaneel/spec.md))

### B. Indeling en breedtes

- **FR-014** De breedte van het werkvlak bepaalt de indeling, niet die van het venster. (`code`)
- **FR-015** De leeskolom is 720px breed, 780px vanaf een werkvlak van 900px en 840px vanaf 1120px. (`ui-v3`)
- **FR-016** De zijmarge is 40px, en 18px als het werkvlak smaller is dan 520px. (`code`)
- **FR-017** Tussen twee vragen zit 48px, tussen de delen van een antwoord 20px. (ontwerpsysteem)
- **FR-018** De composer, de wachtrij en de kaarten van My agent staan vast onderaan; de sessie loopt eronder door en kan er
  helemaal bovenuit scrollen. (`code`)
- **FR-019** Het paneel staat naast de sessie als het werkvlak minstens 850px breed is (448 voor de sessie, 380 voor het
  paneel, 22 voor de randen), en anders als laag van hooguit 36rem eroverheen. (`code`)

### C. De vraag en haar werkbalk

- **FR-020** Een vraag is een warm blok met tekst van 15px, zonder naam en zonder tijd, met de bijlagen als chips.
  (ontwerpsysteem)
- **FR-021** De vraag blijft 10px onder de bovenrand staan zolang haar antwoord gelezen wordt, en heeft alleen dan een schaduw.
  (ontwerpsysteem)
- **FR-022** Een vraag die de engine nog niet oppakte, staat op 70% dekking. (`code`)
- **FR-023** Bij aanwijzen, focus of aanraken verschijnt een werkbalk met "Copy", "Continue from here in a copy", "Undo back
  to here" en "Turn this into a routine". (`ui-v3`)
- **FR-024** Een vraag die nog niet door de engine bevestigd is, heeft geen werkbalk. (`code`: de engine kent haar nog niet)
- **FR-025** "Undo back to here" ontbreekt zolang de sessie bezig is of wacht. (`code`)
- **FR-026** "Turn this into a routine" staat er alleen bij een vraag met tekst en als routines beschikbaar zijn; het opent
  de editor met die tekst als opdracht. Het model van de sessie gaat alleen mee als het afwijkt van het startmodel van het
  project; anders volgt de routine het project. (`code`; zie [routines](../routines/spec.md))
- **FR-027** "Copy" zet de tekst op het klembord en heet 1,5 seconde "Copied". (`code`)

### D. Het antwoord, opmaak en links

- **FR-028** Alles wat de AI doet en zegt na één vraag is één beurt; stappen en tekst staan in de volgorde waarin ze
  gebeurden. (`ui-v3`, stap 4b)
- **FR-029** Antwoordtekst is 16px met regelhoogte 1,7, ook terwijl ze geschreven wordt. (V3-13: anders verspringt de tekst
  aan het eind)
- **FR-030** Een blauwe cursor staat alleen achter de tekst die de AI op dat moment schrijft, niet als hij op de gebruiker
  wacht. (`code`)
- **FR-031** Tijdens het schrijven toont het systeem halve opmaak (een open codeblok, `` ` ``, `**` of `*`) als gesloten.
  (`code`)
- **FR-032** Opmaak in een antwoord wordt opgeschoond: scripts, stijlen, formulieren, `input`-velden, knoppen, ingebedde
  pagina's en afbeeldingen verschijnen niet. (`code`: tekst van het model is niet te vertrouwen; wat er nog doorheen komt:
  BG-35)
- **FR-033** Een codeblok heeft een kopieerknop, maar niet terwijl het antwoord geschreven wordt. (ontwerpsysteem)
- **FR-034** Een weblink of mailadres opent buiten de app, in de browser of het mailprogramma van het systeem. (V3-9)
- **FR-035** Een link naar een Markdownbestand (`.md`, `.markdown`, `.mdx`) binnen het project opent in het paneel. (`code`)
- **FR-036** Mislukt het openen van een link, dan staat er een melding. (besluit "fouten op hun plek")
- **FR-037** Elk bestand binnen het project dat de AI in de beurt met een bewerkhulpmiddel van de engine (`write`, `edit`,
  `multiedit`, `patch`, `apply_patch`) met succes schreef of wijzigde, van welk type ook, staat na afloop als kaart onder het
  antwoord, op naam gesorteerd. Een bestand dat een patch noemt, telt ook mee. Wat via de shell, een script of een ander
  hulpmiddel ontstaat, krijgt geen kaart. (`code`; de kaart en deze grens: zie [documentpaneel](../documentpaneel/spec.md),
  BG-20)

### E. Het werkspoor

- **FR-038** Eén regel bepaalt welke stappen tellen, en die geldt voor tonen, tellen en uitspreken. (`code`)
- **FR-039** Een gebruik van een hulpmiddel telt als stap; nadenken telt als het tekst heeft of nog loopt. (`code`)
- **FR-040** Boekhouding van de AI is geen stap: de takenlijst bijwerken of lezen, een ongeldige aanroep, het opvragen van
  context van OpenWork, en een vraag stellen (die heeft haar eigen kaart). (DESIGN `T2`)
- **FR-041** Het lezen van het register en de werkwijzen van teamkennis is geen stap en geen bron; een wijziging daarvan is
  allebei wel. (A45)
- **FR-042** Elke stap staat er als een Engelse zin volgens de tabel hieronder, in de tegenwoordige tijd zolang ze loopt en in
  de verleden tijd daarna. (V3-3)
- **FR-043** De ruwe naam van een hulpmiddel van de engine staat niet in een stapregel. Een onbekend hulpmiddel met een `_`
  in de naam geldt als actie van een connectie: het deel vóór de eerste `_` wordt de dienst en de rest de actie in woorden,
  "Used <dienst>: <actie>". Bij een persoonlijke connectie (`my_` vooraan) telt de eerste `_` na dat voorvoegsel. Zonder `_`
  heet het "Used a tool". (`code`; DESIGN `C3`, `C4`)
- **FR-044** Een lange tekst in een zin wordt afgekapt met "…": een commando op 56 tekens, een zoekvraag in bestanden,
  in kennis of naar wat een connectie kan op 40, een webzoekvraag op 48, de opdracht van een subagent op 60. De actie van een
  connectie wordt alleen afgekapt als ze uit een script komt (FR-056), op 48; de actie van een rechtstreeks gebruikt hulpmiddel van een
  connectie (FR-043) staat er helemaal. (`code`; reden niet vastgelegd)
- **FR-045** Vóór de eerste stap van een lopende beurt staat er "Thinking" met een pulserende stip. (`ui-v3`)
- **FR-046** Tijdens de beurt staan de laatste drie afgeronde stappen en de lopende stap in beeld; oudere staan er als "1 step"
  of "<n> steps". (`ui-v3`; waarom drie: reden niet vastgelegd)
- **FR-047** Na afloop is elke reeks stappen één ingeklapte regel: de eerste "Worked · <duur> · <n> steps · <n> sources", een
  volgende "<n> more steps · <duur> · <n> sources". Duur en bronnen vervallen als ze er niet zijn; bij één staat er "1 step",
  "1 more step" of "1 source". (`ui-v3`, stap 4b)
- **FR-048** De duur van de eerste reeks telt vanaf het begin van het antwoord, die van een volgende vanaf haar eerste stap;
  onder 1 seconde staat er geen duur. (`code`)
- **FR-049** Een duur staat er als `42s`, `2m 5s`, `2m`, `1h 3m` of `1h`. (`code`)
- **FR-050** Een opengeklapt werkspoor is hooguit 280px hoog en scrolt daarna zelf. (ontwerpsysteem)
- **FR-051** Na de beurt toont elke regel in het werkspoor hoe de stap eindigde: ✓ gelukt, ✕ in rood met "failed", ↻ met
  "done again", of een streepje in neutrale inkt met "stopped" of "denied by you". (DESIGN `C5`; tijdens de beurt klopt het
  teken niet altijd: BG-31)
- **FR-052** Afgerond nadenken heet "Thought" en is uit te klappen als er tekst is. (`code`)
- **FR-053** De ruwe in- en uitvoer van een stap staat alleen achter "Technical details", onder "Input" en "Output". (V3-3,
  DESIGN `T2`)
- **FR-054** Een stap die een subagent startte, heeft "Open subtask" naar diens eigen sessie. (`code`)
- **FR-055** Een connectie heet in een stap naar de naam uit de build, anders naar de vaste lijst van bekende diensten onder
  de tabel met zinnen, anders naar haar eigen naam met een hoofdletter; een technisch voorvoegsel staat er nooit bij.
  (`code`)
- **FR-056** Voert de AI een script uit dat connecties gebruikt, dan noemt de stap de dienst en de eerste actie, met "and 1
  other action" of "and <n> other actions". (`code`)

De zinnen, klaar en bezig:

| Wat de AI deed | Klaar | Bezig | Erachter |
|---|---|---|---|
| Een bestand lezen | "Read" | "Reading" | de bestandsnaam, of "a file" |
| Een bestand schrijven of bewerken | "Changed" | "Changing" | de bestandsnaam; bij meer bestanden "<n> files" |
| Een commando draaien | de omschrijving van de AI, anders "Ran:" | idem, anders "Running:" | het commando, of "a command" |
| In bestanden zoeken | "Searched files for" | "Searching files for" | de zoekvraag tussen aanhalingstekens, of "text" |
| Een map bekijken | "Viewed" | "Viewing" | de map of het patroon, of "the project folder" |
| Een webpagina openen | "Opened" | "Opening" | de host zonder `www.`, of "a web page" |
| Op het web zoeken | "Searched the web for" | "Searching the web for" | de zoekvraag, of "information" |
| Een subagent starten | "Subtask:" | "Subtask:" | de opdracht, of "started" |
| Een skill gebruiken | "Used the skill" | "Using the skill" | de naam van de skill |
| Een connectie gebruiken | "Used <dienst>:" | "Using <dienst>:" | de actie in woorden |
| Een script dat alleen zoekt wat een connectie kan | "Searched <dienst> for" of "Searched your connections for" | "Searching …" | de zoekvraag, of "options" |
| Een script zonder herkenbare connectie | "Used your connections" | "Using your connections" | – |
| De browser openen | "Opened the browser" | "Opening the browser" | – |
| In de browser werken | "Worked in the browser" | "Working in the browser" | – |
| Een webpagina bekijken | "Viewed the web page" | "Viewing the web page" | – |
| Gegevens van een webpagina halen | "Collected information from the web page" | "Collecting information from the web page" | – |
| Tabbladen van de browser bekijken | "Viewed the tabs" | "Viewing the tabs" | – |
| De browser aan de gebruiker geven | "Handed the browser to you" | "Handing the browser to you" | – |
| Een concept maken in Gmail of Outlook | "Created a draft in Gmail" of "… in Outlook" | "Creating a draft in …" | – |
| Een bestand in Drive zetten | "Uploaded a file to Drive" | "Uploading a file to Drive" | – |
| Ander werk in Drive | "Worked with files in Drive" | "Working with files in Drive" | – |
| De computer bedienen | "Worked on your computer" | "Working on your computer" | – |
| Zien welke projecten er zijn **[VLAG UIT]** | "Viewed other projects" | "Viewing other projects" | – |
| Zoeken in een ander project **[VLAG UIT]** of in My agent | "Searched project <project> for" of "Searched your agent for" | "Searching …" | de zoekvraag |
| Een notitie lezen uit een ander project **[VLAG UIT]** of uit My agent | "Read" | "Reading" | de notitie, "in project <project>" of "in My agent" |
| Schrijven in My agent | "Wrote in My agent:" | "Writing in My agent:" | de bestandsnaam, of "a note" |
| Een voorkeur voorstellen | "Set a preference" | "Setting a preference" | – |
| Voorstellen om te delen **[VLAG UIT]** | "Suggested sharing"; bij een fout "Could not suggest sharing" | "Suggesting sharing" | – |
| Al het andere, zonder `_` in de naam | "Used a tool" | "Using a tool" | – |

Met teamkennis uit (`bonzaiworkTeamKnowledge`) zijn er geen regels, bronnen of kaarten voor het bekijken van andere projecten en voor
zoeken of lezen daarin. Zoeken, lezen en schrijven in My agent blijven zichtbaar.

De bekende diensten van FR-055. De naam telt zonder verschil tussen hoofdletters en kleine letters:

| Naam van de connectie | Getoond als |
|---|---|
| github, gitlab | "GitHub", "GitLab" |
| linear, notion, jira, hubspot | "Linear", "Notion", "Jira", "HubSpot" |
| stripe, figma, sentry, supabase | "Stripe", "Figma", "Sentry", "Supabase" |
| google, gmail | "Google", "Gmail" |
| gdrive, drive, google-drive | "Google Drive" |
| calendar | "Agenda" (BG-23) |
| exact | "Exact Online" |
| microsoft, ms365, m365 | "Microsoft 365" |
| outlook, teams, sharepoint | "Outlook", "Teams", "SharePoint" |

### F. Bronnen

- **FR-057** Bronnen komen uit de afgeronde stappen van een reeks en staan als chips onder de regel "Worked" van die reeks.
  (`ui-v3`, stap 4b)
- **FR-058** Een bron is een bestand binnen het project, een webpagina (alleen http of https), een webzoekopdracht of een
  notitie uit My agent of, met teamkennis aan, uit een ander project **[VLAG UIT]**. (`code`)
- **FR-059** Elke bron staat er één keer, de nieuwste eerst; bij gelijke tijd staat een gewijzigd bestand vooraan. (`code`)
- **FR-060** Een gewijzigd bestand heeft "changed", ook als de AI het later alleen nog las. (`code`)
- **FR-061** Een webpagina heet naar haar kop als de opgehaalde tekst met een kop van het eerste niveau begint, anders naar
  haar host zonder `www.`. Op de chip staat eerst de naam en dan, na een middelpunt (`·`), een korte aanduiding, volgens de
  tabel hieronder. (`code`)
- **FR-062** Een klik op een bestand opent het naast het antwoord ([documentpaneel](../documentpaneel/spec.md)) en de chip is
  ingedrukt zolang het open staat; een klik op een webpagina opent de browser van het systeem. (V3-9)
- **FR-063** Zoekopdrachten en notities zijn geen knop. (`code`; reden niet vastgelegd)
- **FR-064** Bestanden buiten het project zijn geen bron. Het lezen van systeembestanden van teamkennis is dat ook niet, een
  wijziging ervan wel. (A45)

| Bron | Naam op de chip | Na het middelpunt |
|---|---|---|
| Bestand | De bestandsnaam met extensie, zonder map; niet de titel van het document, die op een documentkaart en een tabblad staat ([documentpaneel](../documentpaneel/spec.md) FR-011; reden niet vastgelegd) | "changed" als het gewijzigd is, anders niets |
| Webpagina met een kop | De kop | De host zonder `www.` |
| Webpagina zonder kop | De host zonder `www.` | Niets |
| Webzoekopdracht | De zoekvraag tussen “ en ” | "Web search" |
| Notitie | De bestandsnaam met extensie, zonder map | "My agent" of, met teamkennis aan, het project **[VLAG UIT]** `bonzaiworkTeamKnowledge` |

### G. Mislukt, gestopt en geweigerd

- **FR-065** Een stap die stopte omdat de gebruiker stopte of weigerde, telt niet als fout. (DESIGN `C5`)
- **FR-066** Een mislukte wijziging geldt als hersteld als al haar bestanden later in dezelfde beurt met succes gewijzigd zijn;
  zonder bekend bestand geldt ze nooit als hersteld. (DESIGN `T2`: het scherm spreekt het antwoord niet tegen)
- **FR-067** Elke mislukte, niet herstelde stap staat na afloop ook buiten het ingeklapte werkspoor, met "failed" en
  "Technical details". (besluit "fouten op hun plek")
- **FR-068** Herkent het systeem de oorzaak, dan staat er raad bij; de eerste treffer in deze volgorde telt: vergrendeld
  "Unlock the file and try again", niet gevonden "Check whether the file still exists", geen toegang "Give Bonzai access to
  this folder", aanmelden "Sign in to <dienst>" of "Sign in to the connection", te traag of onbereikbaar "Try again later", te
  groot "Choose a smaller file or part of it". (DESIGN `T2`)
- **FR-069** Een stap die een regel van de engine tegenhield, krijgt geen raad over een vergrendeld bestand. (`code`)
- **FR-070** Een beurt die mislukt, toont in het antwoord één zin en één knop volgens de tabel hieronder, en de ruwe tekst
  alleen onder "Technical details". (DESIGN `C6`, `T2`)
- **FR-071** Een gestopte beurt toont "Stopped by you" met "Continue", geen fout. (V3-12, DESIGN `C5`)
- **FR-072** "Continue" stuurt "Continue where you left off." als bericht van de gebruiker. (`code`)

| Wat er misging | Tekst | Knop | Wat de knop doet |
|---|---|---|---|
| Geen key | "This project has no Bonzai Key yet" | "Connect Bonzai Key" | opent de projectinstellingen, bij toegang |
| Key geweigerd (401, 403) | "The project’s Bonzai Key was rejected" | "Replace Bonzai Key" | idem |
| Budget op | "The Bonzai Key’s budget is used up" | "Increase budget" | idem |
| Te veel verzoeken (429) | "The server is receiving too many requests for a moment" | "Retry" | stelt de vraag opnieuw |
| Model hoort niet bij de key | "This model is not available for this Bonzai Key" | "Choose another model" | zet de focus in de composer |
| Server onbereikbaar (502, 503, 504) | "The server is not reachable" | "Retry" | stelt de vraag opnieuw |
| Al het andere | "The response failed" | "Retry" | stelt de vraag opnieuw |

### H. Onder het antwoord: kopiëren, opnieuw, kopie en terugdraaien

- **FR-073** Onder een beurt die niet meer loopt, ook een mislukte of gestopte, staan "Copy" (als er antwoordtekst is), "Try
  another model" (als het project een model heeft dat te kiezen is) en de tijd als `14:04`; tijdens een beurt niet. (`ui-v3`,
  `code`; zie [modellen](../modellen/spec.md), FR-063)
- **FR-074** "Copy" kopieert alle antwoordtekst van de beurt, met een lege regel tussen de stukken. (`code`)
- **FR-075** "Try another model" toont "Run again with another model" met de modellen van het project zonder het huidige (tenzij
  er dan niets overblijft), gesterde eerst; de Auto-modellen staan er alleen als alle vier er zijn. (V3-8; zie
  [modellen](../modellen/spec.md))
- **FR-076** Een ander model kiezen maakt een kopie van alles vóór de vraag, stelt de vraag daar opnieuw met dat model, opent
  de kopie en meldt "Started again in a copy"; de eerste sessie verandert niet. (`ui-v3`)
- **FR-077** "Retry" draait terug tot vóór de vraag en stelt haar opnieuw, zodat ze maar één keer in de sessie staat, en
  meldt "Started again". Staan er na die beurt nog vragen, dan verdwijnen ook die, met hun antwoorden en bestandswijzigingen;
  het systeem vraagt dat niet eerst. (`code`; zie BG-27) De vraag gaat weg met het model en de effort die de composer op dat
  moment toont: de keuze voor deze sessie op dit apparaat, anders het model van de sessie, anders het startmodel van het
  project. Dat hoeft niet het model van de mislukte poging te zijn. (`code`; zie [modellen](../modellen/spec.md))
- **FR-078** "Continue from here in a copy" maakt een sessie met alles vóór de vraag, zet de tekst van de vraag als concept in
  de composer, opent haar en meldt "Copy made". (`ui-v3`)
- **FR-079** "Undo back to here" verbergt meteen de vraag en alles erna, en draait ook de bestandswijzigingen vanaf dat punt
  terug. (V3-9)
- **FR-080** Zolang iets teruggedraaid is, staat er "Part of this session was undone, including file changes." met "Restore";
  Restore brengt sessie en bestanden terug en meldt "Restored". (V3-9)
- **FR-081** Een nieuw bericht na het terugdraaien maakt het definitief: "Restore" verdwijnt zodra de engine het bericht
  aannam. (`code`; zie BG-29)
- **FR-082** Mislukt terugdraaien, dan komt het verborgen deel terug met een melding. (`code`)

### I. Kaarten voor plan, wijziging en subagent

- **FR-083** Houdt de AI een takenlijst bij, dan staat de laatste stand van de beurt als "Plan" met "<n> / <m> done" en "Now"
  bij wat loopt; geannuleerde punten vallen weg. De kaart staat na de eerste reeks stappen, en zonder stappen bovenaan het
  antwoord. (V3-9; de plaats: `code`) Buiten de demo **[NIET GEMETEN]** (OV-01).
- **FR-084** Komende stappen staan er alleen als de AI een takenlijst maakte; het systeem verzint ze niet. (V3-9)
- **FR-085** Een geslaagde vervanging van tekst in een bestand staat na de beurt als kaart met de regels erbij (+) en eraf
  (−), hun aantallen en hooguit één ongewijzigde regel aan elke kant. (ontwerpsysteem) Het systeem laat alleen de gelijke
  regels aan het begin en het eind weg; alles daartussen telt als eraf en erbij, ook een regel in het midden die gelijk
  bleef. De aantallen kunnen dus hoger zijn dan de echte wijziging. (`code`)
- **FR-086** Van meer dan 14 regels staan er 14, met "Show 1 more line" of "Show <n> more lines". (`code`; reden niet
  vastgelegd)
- **FR-087** De kaart heeft "View", dat het bestand naast het antwoord opent, en na de beurt "Undo". (`ui-v3`)
- **FR-088** "Undo" vraagt eerst "Undo this change and everything after it, also later changes to files?" en draait daarna terug
  vanaf het bericht met de wijziging. (V3-9: de engine kan niet één bewerking terugdraaien)
- **FR-089** Elke subagent krijgt na de beurt een kaart onder de regel "Worked" van zijn reeks, met de opdracht, de eerste
  regel van de uitkomst, de duur, "Done" en "Open"; vanaf twee in dezelfde reeks staat erboven "Subagents (<n>)".
  (ontwerpsysteem; de plaats: `code`) Een wijzigingskaart staat ook onder haar eigen reeks.

### J. De composer

- **FR-090** Dezelfde composer staat in een sessie, op Voor jou, bij New session en op de projectpagina. (`code`)
- **FR-091** Het veld groeit mee met de tekst tot 40% van de hoogte van het venster en scrolt daarna. (`code`)
- **FR-092** De onderste rij heeft +, op Voor jou en New session de projectkiezer, chips van connecties, de modelpil, de
  microfoon, "Stop" tijdens een beurt en één ronde verzendknop ("Send", tijdens een beurt "Add to queue"), zonder regel met
  toetsen. (DESIGN `T5`, `ui-v3` stap 4d)
- **FR-093** De tekst in het lege veld volgt de toestand, volgens de tabel hieronder; een open beslissing gaat vóór een lopende
  beurt, en die vóór de tekst van de pagina. (`code`)
- **FR-094** Verzenden kan alleen met tekst of een commando, een model, een Bonzai Key, zonder open beslissing en als er niet al
  verzonden wordt; alleen een bijlage of alleen `@` is niet genoeg. (`code`)
- **FR-095** ⏎ verzendt en ⇧⏎ geeft een nieuwe regel. (`ui-v3`)
- **FR-096** Tijdens een beurt zet ⏎ het bericht in de wachtrij en geeft ⌘⏎ het meteen aan de AI. (`ui-v3`, "De wachtrij")
- **FR-097** Esc sluit een open lijst; is er geen lijst, dan stopt Esc de beurt als het veld leeg is en er geen beslissing
  openstaat. (`code`)
- **FR-098** Backspace in een leeg veld haalt eerst het commando weg en daarna de laatst gekozen skill. (`code`)
- **FR-099** Zolang iemand een teken samenstelt met een invoermethode, doet het veld niets met de toetsen. (`code`)
- **FR-100** Bestanden komen erbij via "Add file", door te plakken, of door ze op het sessiescherm te slepen ("Drop to add to
  your message"). Slepen werkt ook als de composer op slot staat of een beslissing openstaat; de bestanden wachten dan in de
  composer. (`code`)
- **FR-101** Een bestand boven 25 MB gaat niet mee en wordt genoemd: "<namen> is larger than 25 MB. Choose a smaller file."; de
  andere gaan wel mee. (`code`; reden niet vastgelegd)
- **FR-102** Een bericht heeft hooguit 10 bijlagen. (`code`; reden niet vastgelegd; wat er met de rest gebeurt: BG-04)
- **FR-103** Bijlagen worden bij verzenden naar de map van het project gekopieerd, en de AI krijgt hun naam, grootte en pad; de
  gebruiker ziet in de sessie alleen de naam. (`code`)
- **FR-104** Een `/` als eerste teken, zonder spatie erna, of "Use skill" opent de lijst "Skills" met hooguit 8 commando's en
  skills, commando's eerst. Hebben een commando en een skill dezelfde naam, dan staat alleen het commando er. Zoeken gaat op
  de technische naam (`onthoud`), terwijl de rij de leesbare naam toont ("Remember"; BG-30). "Use skill" vervangt de tekst in
  het veld door `/` (BG-28). (`ui-v3`, zoeken en vervangen: `code`; de inhoud: zie
  [werkwijzen-en-skills](../werkwijzen-en-skills/spec.md))
- **FR-105** In die lijst staat bij een skill "Your agent chooses" en bij een commando `/<naam>`; zonder treffer "No skills in
  this project". (`code`)
- **FR-106** Een gekozen commando wordt een chip en vervangt het vorige; een skill wordt een chip erbij, elke skill hooguit één
  keer. (`code`)
- **FR-107** Een skill die toestemming nodig heeft of verboden is, houdt het bericht tegen: "This skill asks for permission
  first. Nothing was sent; allow the skill and send again." of "This skill is not allowed in this project. Nothing was sent."
  In een sessie staat "Your message was not sent. " ervoor. (`code`: een meegestuurde skill slaat de eigen controle van de
  engine over)
- **FR-108** Een `@` aan het begin van een woord opent "Files in this project" met hooguit 8 bestanden, zonder systeembestanden;
  leeg heet "No files found". (`code`)
- **FR-109** De volgorde is: de naam begint ermee, de naam bevat het, het pad bevat het, de letters staan op volgorde in de naam;
  binnen elke groep de nieuwste eerst. (`code`)
- **FR-110** Een gekozen bestand komt als `@<pad>` in de tekst; het gaat niet als bijlage mee, de AI leest het zelf. (`code`)
- **FR-111** In beide lijsten lopen ↑ en ↓ rond, kiezen ⏎ en Tab, en blijft de focus in het veld. (DESIGN `S7`)
- **FR-112** Is een lijst leeg, dan doen de toetsen wat ze zonder lijst doen. (`code`)
- **FR-113** De getypte tekst blijft per project en sessie op het apparaat bewaard, 250 ms na de laatste toets, ook na het
  sluiten van de app; bijlagen, commando en skills niet. (`code`)
- **FR-114** Zonder open sessie delen Voor jou, New session en de projectpagina één concept per project. (`code`)
- **FR-115** Een verstuurd bericht staat meteen in de sessie, vóór de engine het bevestigt. (DESIGN `P11`) Uitzondering: na
  terugdraaien (BG-29).
- **FR-116** Mislukt verzenden in een sessie, dan verdwijnt het bericht, staat er "Your message was not sent. <reden>" en staan
  tekst, bijlagen, commando en skills weer in het veld. (D-5)
- **FR-117** Een bericht zonder open sessie maakt eerst de sessie en opent haar met het bericht erin. (DESIGN `P11`)
- **FR-118** Kan die sessie niet gemaakt worden, dan staat er "The session could not be started. <reden>" en blijft de tekst
  staan. (D-5)
- **FR-119** Bestaat de sessie wel maar kwam het bericht niet aan, dan staat de tekst als concept in die sessie, met "Resend", dat
  ook de bijlagen opnieuw stuurt. (D-5)
- **FR-120** De microfoon is zichtbaar en doet niets; de uitleg is "Dictation will come later, possibly with a local model".
  **[OP SLOT]** (V2-5)
- **FR-121** "Stop" staat tijdens een beurt naast de verzendknop en stopt de AI; bij een open beslissing is de knop er niet.
  (`code`)
- **FR-122** Zonder Bonzai Key staat het veld uit, met "This project has no Bonzai Key yet" (projectinstellingen) of, bij één key
  per gebruiker, "No Bonzai Key is connected yet" (instellingen van de app), en "Connect Bonzai Key", in neutrale inkt. (DESIGN
  `C5`; zie [litellm-en-keys](../litellm-en-keys/spec.md))
- **FR-123** De composer kent geen keuze van agent: is My agent er, dan antwoordt die. (V3-5)
- **FR-196** Bij het openen van een sessie, New session of de projectpagina krijgt het tekstveld van de composer de focus.
  Dat gebeurt alleen op een apparaat met muis of trackpad, op New session en de projectpagina alleen vanaf een venster van
  640px, en op de projectpagina niet als er een beslissing van het project wacht: die kaart is dan het middelpunt. Op Voor
  jou krijgt het veld geen focus. (`code`)

| Toestand | Tekst in het lege veld |
|---|---|
| Sessie in rust | "Ask a follow-up, or type @ for context…" |
| Voor jou | "What would you like to work on?" |
| New session en projectpagina | "What would you like to work on in <project>?" |
| Zonder sessie en zonder eigen tekst | "Ask something or give an instruction" |
| De AI werkt | "Add a message to the queue…" |
| Toestemming open | "Choose above whether this is allowed first" |
| Vraag open | "Confirm a choice above first" |

### K. Connecties in de tekst

- **FR-124** Noemt de tekst een connectie van het project, met de hele naam of een deel van minstens 4 letters, als heel woord,
  dan staat ze als chip in de onderste rij. (V3-9)
- **FR-125** Algemene woorden geven geen chip: google, microsoft, online, cloud, server, service, local, files en remote. (`code`)
- **FR-126** De chip toont de naam en de stand, met de uitleg in de tooltip: verbonden een groen vinkje ("<naam> is
  connected"), bezig "<naam>…" ("<naam> is connecting"), aanmelden een stippelrand ("Sign in to <naam> in this project's
  connections"), en uit doorgestreept ("<naam> is turned off in this project's connections"). Een connectie die mislukt is of
  een andere stand heeft, ziet er hetzelfde uit als een die op aanmelden wacht. (`ui-v3`)
- **FR-127** De laatste twee chips leiden naar de projectinstellingen, bij toegang; een chip verandert niets aan het bericht.
  (`code`; zie [connecties](../connecties/spec.md))

### L. De wachtrij

- **FR-128** Een bericht in de wachtrij houdt tekst, bijlagen, commando en skills vast, en de oudste gaat eerst. (`ui-v3`)
- **FR-129** De wachtrij hoort bij één sessie, blijft bestaan bij het wisselen van tabblad en verdwijnt bij herladen of sluiten
  van de app. (`code`)
- **FR-130** Is de sessie niet meer bezig en staat haar scherm open, dan gaat het oudste bericht vanzelf weg; ook na stoppen en na
  een fout. (`code`; OV-04)
- **FR-131** Zolang de AI werkt of er iets wacht, staat boven de composer een werkbak met de tabbladen "Queue", "Steps" en,
  als er subagents zijn, "Subagents" (de rij tabbladen heet voor schermlezers "While your agent works"). (ontwerpsysteem)
- **FR-132** De werkbak begint op "Queue" als er iets wacht en anders op "Steps", is in te klappen, en is hooguit 164px hoog.
  (`code`)
- **FR-133** Een leeg tabblad zegt "A message you send now waits here until your agent is done." of "No steps yet". (`code`)
- **FR-134** Elk wachtend bericht heeft "Send now" (uitgeschakeld als er geen beurt loopt), "Edit" en "Remove".
  (ontwerpsysteem) De rij toont `/<commando>` en de tekst; bijlagen en skills gaan wel mee maar staan er niet bij. (`code`)
- **FR-135** Bij een open beslissing staat de werkbak er alleen als er iets wacht, en is "Send now" uitgeschakeld. (DESIGN
  `T4`: de kaart is dan het middelpunt)

### M. De toestemmingskaart

- **FR-136** Vraagt de engine toestemming, dan staat er een kaart "Waiting for you" die de handeling in gewone woorden noemt,
  volgens de tabel hieronder. (DESIGN `T4`, `P9`)
- **FR-137** De kaart toont waar het om gaat: bij bestanden de naam van het eerste met "and <n> more", en bij al het andere de
  letterlijke tekst, nooit ingekort. (DESIGN `P9`)
- **FR-138** De kaart noemt het risico: de tekst van de engine als die er is, anders "can be undone · only you see the change" bij
  een bestandswijziging en "cannot be undone" bij al het andere. (DESIGN `P9`)
- **FR-139** "Technical details" toont van het verzoek de handeling, waar het om gaat en het bereik van "altijd" als dat er
  is, als JSON. (V3-3)
- **FR-140** De knoppen zijn "Allow" (deze keer), "Always allow (<project>)" en "Deny". (DESIGN `T4`)
- **FR-141** "Always allow" staat er alleen als de engine zegt wat er dan voortaan mag; dat bereik staat in de tooltip. (V3-9)
- **FR-142** Na een keuze verdwijnt de kaart; komt het antwoord niet aan, dan blijft ze staan met de fout erin. (besluit "fouten
  op hun plek")

| Handeling | Tekst op de kaart |
|---|---|
| Bestand schrijven of bewerken | "Change files" |
| Commando draaien | "Run an instruction on your computer" |
| Webpagina openen | "Open a web page" |
| Op het web zoeken | "Search the web" |
| Buiten de projectmap werken | "Work outside the project folder" |
| Skill gebruiken | "Use a skill" |
| Connectie gebruiken, als de engine de handeling `mcp` noemt. Voor een hulpmiddel van een connectie doet ze dat niet: die handeling heet `<naam>_<hulpmiddel>` en valt onder "Al het andere" ([connecties](../connecties/spec.md), BG-19) | "Use a connection" |
| Subagent starten | "Start a subtask" |
| Steeds dezelfde stap herhalen | "Keep repeating the same step" |
| Concept met bijlagen maken | "Create a draft with attachments in Gmail" of "… in Outlook" |
| Bestand in Google Drive zetten, ophalen, versturen | "Put a file in Google Drive", "Get a file from Google Drive", "Send a file to Google Drive" |
| Al het andere | "Perform an action" |

Wat er zonder vraag mag en wat niet, staat in [engine-en-toegang](../engine-en-toegang/spec.md).

### N. De vraagkaart

- **FR-143** Stelt de AI een vraag, dan staat er een kaart met het onderwerp (of "Question"), de vraag en de opties; meer velden
  staan onder elkaar op dezelfde kaart. (`ui-v3`)
- **FR-144** Er is niets vooraf gekozen; een aanbevolen optie heeft alleen het label "Recommended". (`code`)
- **FR-145** "Confirm" kan pas als elk veld een antwoord heeft. (`code`)
- **FR-146** Laat een veld een eigen antwoord toe, dan staat er een veld "Say it in your own words"; typen daarin wist bij één
  keuze de gekozen optie. (`code`)
- **FR-147** "Stop" sluit de vraag zonder antwoord en stopt de hele beurt. (G1: op de engine gemeten; "overslaan" wekte de
  verwachting dat de AI zelf verder ging)
- **FR-148** Is de vraag al beantwoord, dan staat in de kaart "This question has already been answered." (`code`)

### O. Plaats, focus en toetsen van een kaart

- **FR-149** Een kaart staat in de sessie aan het eind van het laatste antwoord en heeft geen eigen scrollbalk. (DESIGN `S4`)
- **FR-150** Er staat één beslissing tegelijk: eerst de oudste toestemming, dan de oudste vraag. (DESIGN `P7`)
- **FR-151** Zolang een beslissing openstaat, staan het veld, + en de modelpil uit. (DESIGN `T4`)
- **FR-152** Een nieuwe kaart krijgt de focus, behalve als de gebruiker in een ander bruikbaar tekstveld typt. (`code`, in de
  geest van DESIGN `S5`)
- **FR-153** De toetsen werken alleen met de focus op of in de kaart: ⏎ voor de hoofdknop, Esc voor "Deny" of "Stop", 1 tot en met
  9 voor een optie van het eerste veld. (`ui-v3`; ze gelden nooit voor het hele venster)
- **FR-154** Gaf de app de focus, dan telt ⏎ pas na 300 ms. Dit geldt alleen voor ⏎; een cijfer telt meteen. (`code`: eerder
  is het een rest van het vorige antwoord)
- **FR-155** Gaf de app de focus, dan telt Esc niet tot de gebruiker de kaart zelf aanklikt of met Tab bereikt. ([de stand
  van de overhaul](../../ui-ux-overhaul-stand.md), die DESIGN `P8` noemt: weigeren is niet terug te draaien)
- **FR-156** Een ingehouden toets, een toets met ⌘, Ctrl of ⌥, en een toets in een tekstveld zijn geen antwoord; alleen ⏎ in
  het eigen antwoord bevestigt als alles is ingevuld. Staat de focus op een knop, link, keuzelijst of menu in de kaart, dan
  houdt die zijn eigen toetsen: ⏎ op "Deny" weigert, en Esc en de cijfers doen dan niets. Een keuzerondje telt niet als knop.
  (`code`)
- **FR-157** Na een antwoord krijgt de composer de focus. (`code`)
- **FR-197** Boven de composer staat hooguit één kaart van het brein: eerst de aandachtskaart van het project zelf, anders
  het oudste open voorstel: een voorkeur, of een wijziging in `USER.md` of `SOUL.md`. Zolang een toestemming of vraag
  openstaat, staat er geen. Zolang de aandachtskaart er is, staat de deelkaart niet in de sessie **[VLAG UIT]**
  `bonzaiworkTeamKnowledge`. (`code`, B11: een gedeelde laag die stilstaat, laat delen mislukken zonder reden; de kaarten:
  zie [my-agent](../my-agent/spec.md), FR-101)

### P. Terugkomen op een beslissing

- **FR-158** Na een weigering staat onder de beurt "You denied: <handeling>" met "Review again", na een antwoord "You chose:
  <antwoord>" met "Update"; toestaan en stoppen laten geen regel na. (V3-9)
- **FR-159** "Review again" stuurt "I denied your request for this step: <handeling>. Ask me again, I want to review it." (V3-9: de
  engine kan een antwoord niet terugdraaien)
- **FR-160** "Update" zet "About “<vraag>”: " in de composer en verstuurt niets. (V3-9) Wat er al in het veld stond, wordt
  vervangen. (`code`; BG-28)
- **FR-161** Beide knoppen staan uit zolang de sessie bezig is. (`code`)
- **FR-162** Het apparaat bewaart hooguit 40 beslissingen per sessie, de nieuwste. (`code`; reden niet vastgelegd)

Voor de kaart die vraagt of de AI in een ander project mag lezen **[VLAG UIT]** gelden FR-142, FR-157 en FR-158 niet: een
fout komt als losse melding, de focus verspringt niet en er blijft geen regel achter (`code`; zie
[engine-en-toegang](../engine-en-toegang/spec.md)).

### Q. Scrollen en de beurtenbalk

- **FR-163** Een sessie opent bij het einde als ze bezig is, en anders met de laatste vraag 32px onder de bovenrand. (Y4)
  Staat er een deelkaart open, dan opent ze daar, en verschijnt er een deelkaart in een open sessie, dan komt de kop van die
  kaart in beeld. **[VLAG UIT]** `bonzaiworkTeamKnowledge` (Y3, U1)
- **FR-164** Volgt het scherm het einde, dan blijft het daar terwijl er tekst bij komt. (Y5)
- **FR-165** Versturen en een nieuwe beslissing laten het scherm het einde volgen, ook als het bij een kaart of vraag stond. (Y5)
- **FR-166** Bij een open beslissing blijft de bovenkant van de kaart in beeld, 12px onder de vaste vraag. (`ui-v3`, "Na de
  reviews van stap 4"; de 12px: `code`)
- **FR-167** Scrolt de gebruiker zelf, met wiel, aanraking, toets of muis, dan verplaatst het systeem hem niet meer, ook niet als
  de sessie nog laadde. (DESIGN `S5`, A52)
- **FR-168** Komt de gebruiker binnen 80px van het einde, dan volgt het scherm weer. (`code`)
- **FR-169** "Jump to latest" staat er als het einde 80px of verder weg is en het systeem de plek niet zelf koos. (ontwerpsysteem)
- **FR-170** "Jump to latest" staat er niet zolang de deelkaart in beeld is. **[VLAG UIT]** `bonzaiworkTeamKnowledge` (V7: de
  knop lag over de tekst van de kaart)
- **FR-171** Het systeem verplaatst bij scrollen alleen de sessie, nooit de kop, de tabbladen of het venster. (V1: anders schoof de
  hele app omhoog en kwam niet terug)
- **FR-172** Vanaf twee vragen en een werkvlak van minstens 520px staat rechts een balk "Questions in this session" met één
  streepje per vraag, met de vraag als uitleg. (ontwerpsysteem)
- **FR-173** Een klik op een streepje zet die vraag 32px onder de bovenrand; het streepje van de vraag in beeld is blauw. (`code`)

### R. Schermlezers

- **FR-174** Een schermlezer hoort een korte status in plaats van de tekst die binnenkomt: "Running: <stap>", "Done · <n>
  steps", "Waiting for you: permission", "Waiting for you: question" of "Failed: <reden>". Zonder stappen is het "Done", en
  zonder lopende stap "Running". (`code`; een gestopte beurt: BG-32)
- **FR-175** Een wissel van stap klinkt hooguit eens per 5 seconden, een eindstand meteen. (`code`)
- **FR-176** Een sessie die bij het openen niets doet, zegt niets. (`code`)
- **FR-177** De reden na "Failed:" is "this project has no Bonzai Key yet", "this project’s Bonzai Key was rejected", "the Bonzai
  Key’s budget is used up", "too many requests at once", "the AI service is not reachable", "the model is not available for this
  Bonzai Key" of "the response failed". (`code`)

### S. De verbinding met de engine

- **FR-178** De app praat alleen met OpenCode v2, en LiteLLM is de enige provider. (besluit "alleen engine v2"; zie
  [engine-en-toegang](../engine-en-toegang/spec.md))
- **FR-179** Bij verzenden gebeurt achtereenvolgens: bijlagen kopiëren, het project klaarzetten, model en effort instellen, de
  agent instellen, en dan het bericht of commando sturen. (`code`)
- **FR-180** Kan het project niet veilig worden klaargezet, dan gaat er niets weg en staat er "Bonzai couldn't prepare this project
  safely. Reopen the project and try again."; een andere fout bij het klaarzetten houdt het bericht niet tegen. (`code`; zie
  [teamkennis](../teamkennis/spec.md))
- **FR-181** Wat live binnenkomt staat meteen in beeld; is een beurt voorbij, dan leest het systeem de geschiedenis opnieuw, en die
  geldt. (`code`: de stroom herhaalt niets)
- **FR-182** Stukjes tekst die na het einde van een beurt nog binnenkomen, tellen niet. (`code`)
- **FR-183** Een voorlopig bericht wordt vervangen door dat van de engine als de tekst gelijk is en de tijd hooguit 15 seconden
  eerder ligt. (`code`; waarom 15: reden niet vastgelegd)
- **FR-184** Valt de verbinding weg, dan staat er "Reconnecting…", blijft de sessie in beeld en probeert het systeem het opnieuw na
  1, 2, 4, 8 en daarna steeds 15 seconden, zonder maximum. (`code`)
- **FR-185** Komt de verbinding terug, dan leest het systeem de eerste pagina sessies en alle geopende berichten opnieuw.
  (`code`; gevolg voor een oudere sessie: BG-33)
- **FR-186** De laatste drie gesloten projecten blijven bijgewerkt, tot het venster naar de achtergrond gaat. (DESIGN `P11`:
  terugkomen gaat dan meteen)
- **FR-187** Dat een sessie mislukte, onthoudt het apparaat tot ze weer loopt, verwijderd is of niet meer op een fout eindigt.
  (`code`: de lijst van de engine zegt niets over mislukken)

### T. Met teamkennis uit en aan

- **FR-188** Staat teamkennis uit, dan verbergt het scherm stappen, bronnen, toestemmingen, vragen, wachtende berichten en
  beslissingen die over teamkennis gaan, de deelkaart en "Share with team…". **[VLAG UIT]** `bonzaiworkTeamKnowledge`. (besluit
  "eerste release persoonlijk")
- **FR-189** Staat teamkennis uit, dan ontbreken `/delen` en `/share` in de lijst en is zo'n getypte opdracht niet te
  versturen. (idem) "Retry" en "Try another model" doen dan niets bij een vraag die met `/delen` of `/share` begint. (`code`)
  **[VLAG UIT]**
- **FR-190** Staat teamkennis uit, dan kan een toestemming over teamkennis niet gegeven worden, ook niet via een oude kaart;
  weigeren kan wel. (`code`)
- **FR-191** Staat teamkennis aan, dan gaat `/delen` met één keer kiezen weg als er geen bijlagen of skills zijn. (A51)
  **[VLAG UIT]** `bonzaiworkTeamKnowledge`
- **FR-192** Staat teamkennis aan en deelt het project niets, dan staat `/delen` op slot met "This project is not sharing
  anything with a team yet" en "Add team knowledge"; in My agent ontbreekt het. **[OP SLOT]** (A40) **[VLAG UIT]**
  `bonzaiworkTeamKnowledge`
- **FR-193** Staat teamkennis aan, dan toont de lijst met `@` bij een bestand van het team "From your team · read-only".
  (A15) **[VLAG UIT]** `bonzaiworkTeamKnowledge`
- **FR-194** Staat teamkennis aan, dan heet de tweede knop op de deelvraag "Do not share" en sluit Esc die vraag altijd.
  (A43, A51: die toets verstuurt niets) **[VLAG UIT]** `bonzaiworkTeamKnowledge`
- **FR-195** In een sessie van My agent met eigen opslag online staat na afloop onder de laatste beurt "Saving", "Saved in
  your own files" (alleen als deze sessie de laatste 15 minuten iets bewaarde) of "Will be saved when you are online again";
  in een gewoon project staat die regel er nooit. **[VLAG UIT]** `bonzaiworkPersonalRemote` (C1; zie
  [my-agent-opslag](../my-agent-opslag/spec.md))

De deelkaart en haar uitkomst staan in [teamkennis](../teamkennis/spec.md); de kaart voor lezen in een ander project in
[engine-en-toegang](../engine-en-toegang/spec.md) (FR-063 tot en met FR-066); de kaarten van My agent boven de composer in
[my-agent](../my-agent/spec.md); dezelfde beslissingen op de startpagina in [voor-jou](../voor-jou/spec.md).

### Overige teksten

Teksten die in de eisen hierboven niet voorkomen:

| Waar | Tekst |
|---|---|
| Verzendknop | "Send"; tijdens een beurt "Add to queue" |
| Knop + en microfoon | "Add", "Dictate" |
| Onder de lijst met `/` | "Choose with ↑↓, confirm with ⏎" |
| Onder de lijst met `@` | "Choose with ↑↓, add with ⏎" |
| Tooltip van "Send now" | "Your agent takes this into what it is doing now" |
| Werkbak in- en uitklappen | "Collapse", "Expand" |
| Streepje in de beurtenbalk | "Question <n>: <tekst>", of "Question <n>" zonder tekst |
| Alleen voor schermlezers | "Where you are", "Session name", "Actions for this session", "Actions for your message", "Reply", "Your agent requests permission", "Your agent has a question" |

## 8. Niet-functionele eisen

"Gelezen" betekent hier: vastgesteld in de code, zonder eigen test.

| ID | Eis | Hoe het bewaakt wordt |
|---|---|---|
| **NFR-01** Veilige weergave | Tekst van het model voert niets uit: geen scripts, formulieren, `input`-velden, knoppen, ingebedde pagina's of afbeeldingen. Audio en video zijn niet verboden (BG-35) | `lib/markdown.test.ts` toetst opmaak en links; het verbod op de elementen zelf is gelezen |
| **NFR-02** Geen beslissing per ongeluk | Een kaart antwoordt niet op een toets die voor iets anders bedoeld was: 300 ms voor ⏎, Esc pas na eigen focus, geen ingehouden toets | `question-card.test.tsx` toetst Esc bij de deelvraag; de 300 ms en de toestemmingskaart zijn gelezen |
| **NFR-03** Geen techniek in beeld | Namen van hulpmiddelen, ids en ruwe fouttekst staan alleen achter "Technical details" | `lib/tools.test.ts`; verder review |
| **NFR-04** Rust voor de lezer | Alleen het scrollvak van de sessie beweegt door de app, en nooit nadat de gebruiker zelf scrolde | `chat-view.test.tsx`, met nagebootste maten |
| **NFR-05** Geen verlies van tekst | Mislukt verzenden vanuit het veld geeft de invoer terug; het concept overleeft een herstart | `first-message.test.ts` voor een sessie die niet gemaakt kan worden; het terugzetten na een mislukte verzending is gelezen. Gaten: BG-01, BG-02, BG-04, BG-28, BG-34 |
| **NFR-06** Klaar bij weinig verkeer | Verzoek 30 seconden, upload 120 seconden, herverbinden hooguit elke 15 seconden; starten van de engine geldt als mislukt na 20 seconden met een fout, en uiterlijk na 120 seconden | `http.test.ts` voor het opnieuw proberen; herverbinden is gelezen |
| **NFR-07** Grenzen | 25 MB per bijlage, 10 bijlagen, 8 regels in een lijst, 40 beslissingen, 20 pagina's van 200 berichten, 1 + 20 pagina's van 60 sessies | Gelezen |
| **NFR-08** Privacy | Een sessie is alleen voor de gebruiker. Concept en beslissingen blijven op het apparaat; bijlagen blijven in de map van het project. Wat de AI leest gaat via LiteLLM naar het model | V3-7; gelezen |
| **NFR-09** Toegankelijkheid | Alles met het toetsenbord te bedienen; status nooit alleen met kleur; aanraakdoelen minstens 44px waar de knop kleiner oogt; stil bij minder beweging | `announce.test.ts` voor de telling; verder gelezen, niet met een schermlezer getest **[NIET GEMETEN]** |
| **NFR-10** Ontwerp | Tokens en onderdelen van het ontwerpsysteem; één gevulde hoofdknop; bruikbaar vanaf een smal werkvlak (440px, 520px) | Review tegen `DESIGN.md` |
| **NFR-11** Taal | De app is Engels, de AI antwoordt standaard Nederlands | V3-2; `copy.test.ts` toetst alleen enkele verboden woorden |
| **NFR-12** Snelheid | Binnenkomende tekst verandert alleen de sessie zelf; opgemaakte teksten (200, elk onder 20.000 tekens) worden hergebruikt | Gelezen. Lange sessies **[NIET GEMETEN]** |
| **NFR-13** Platformen | macOS, Windows en Linux, met Ctrl waar hier ⌘ staat | `apps/bonzaiwork/scripts/smoke-packaged.mjs` stuurt één bericht in de verpakte app, alleen in de Linux-build; niet gedraaid voor deze specificatie |

## 9. Kernbegrippen en toestanden

| Begrip | Wat het vasthoudt | Waar en hoe lang |
|---|---|---|
| Sessie | Naam, project, tijden, model, status, het punt tot waar teruggedraaid is | De engine, tot verwijderen |
| Bericht | Rol, tijd, tekst, nadenken, stappen, bijlagen, fout | De engine |
| Stap | Hulpmiddel, invoer, uitvoer of fout, begin en einde, eventueel de sessie van een subagent | De engine |
| Bijlage | Het bestand zelf | `.opencode/openwork/inbox/chat-attachments/<sessie>/` in de werkmap; wordt niet opgeruimd (BG-10) |
| Toestemming | Handeling, waar het om gaat, tekst van de engine, bereik van "altijd" | De engine, tot beantwoord |
| Vraag | Velden met onderwerp, tekst, opties, één of meer antwoorden, eigen antwoord toegestaan | De engine, tot beantwoord |
| Concept | Alleen de tekst, per project en sessie | Het apparaat: `bonzaiwork.draft.<project>.<sessie of nieuw>` |
| Beslissing | Geweigerd met handeling, of beantwoord met vraag en antwoord; de vraag waar ze bij hoort | Het apparaat: `bonzaiwork.decisions.<sessie>`, hooguit 40 |
| Wachtend bericht | Tekst, bijlagen, commando, skills | Het geheugen, tot de app sluit of herlaadt |
| Mislukte sessie | Project, tijd, soort fout | Het apparaat, per server |
| Beurt gestopt in het open scherm | Welke beurt | Het geheugen, tot het scherm sluit (BG-15) |

**De sessie**

| Toestand | Begint als | Gaat naar |
|---|---|---|
| Rust | de beurt klaar of gestopt is | bezig |
| Bezig | de gebruiker verstuurt of de engine begint | wacht, rust, mislukt |
| Wacht | een toestemming of vraag openstaat | bezig (beantwoord), rust (vraag gestopt) |
| Mislukt | de engine een fout van de beurt meldt | bezig |

**De stap**: aangekondigd, bezig, en dan gelukt of met een fout. Een fout heet op het scherm gestopt, geweigerd, mislukt of
hersteld.

**De composer**

| Toestand | Wanneer | Wat kan |
|---|---|---|
| Rust | Sessie in rust of mislukt | Typen, toevoegen, verzenden |
| Verzenden | Tot het bericht is aangenomen | Doortypen (zonder open sessie staat het veld stil), niet nog eens verzenden |
| De AI werkt | Beurt bezig | Typen, wachtrij, bijsturen, stoppen |
| Wacht op beslissing | Kaart open | Niets in het veld |
| Op slot | Geen Bonzai Key | Alleen de weg naar de key |

**Een verstuurd bericht**: voorlopig, daarna opgepakt door de engine, daarna het echte bericht. Een voorlopig bericht verdwijnt
als verzenden mislukt.

**Een wachtend bericht**: wacht, en dan verzonden, terug in het veld ("Edit") of weg ("Remove", herladen, of mislukt verzenden).

**De plek in de sessie**

| Stand | Wat het scherm doet | Wordt |
|---|---|---|
| Openen | Wacht tot de berichten er zijn | kaart, vraag of volgen; vrij als de gebruiker scrolt |
| Kaart **[VLAG UIT]** `bonzaiworkTeamKnowledge` | Houdt de deelkaart 32px onder de rand | vrij door scrollen; volgen of vrij als de kaart weg is |
| Vraag | Houdt de laatste vraag 32px onder de rand | volgen bij het einde; vrij door scrollen |
| Volgen | Houdt het einde in beeld | vrij als de gebruiker weg scrolt |
| Vrij (ook na een klik in de beurtenbalk) | Verplaatst niets | volgen bij het einde, "Jump to latest", versturen of een nieuwe beslissing |

**De verbinding**: open of aan het herverbinden.

## 10. Succescriteria

Voor deze specificatie is niets gestart en geen test gedraaid. "Test aanwezig" betekent dat de test gelezen is, niet dat hij op de
peildatum slaagde.

| ID | Criterium | Hoe gemeten | Stand op 25 december 2026 |
|---|---|---|---|
| **SC-01** | Een verstuurde vraag staat meteen in beeld en het antwoord volgt tot het einde | `chat-view.test.tsx` (Y5); met de hand | Test aanwezig voor het volgen; echt gebruik niet gemeten |
| **SC-02** | Geen enkele stap toont de naam van een hulpmiddel van de engine | `lib/tools.test.ts`; een beurt met elk soort stap | Test aanwezig voor een deel van de zinnen |
| **SC-03** | Stoppen en weigeren staan nooit in rood | `lib/tools.outcome.test.ts` | Test aanwezig met nagebootste fouttekst; de echte tekst van engine 2.2.6 niet gemeten (OV-03) |
| **SC-04** | Een kaart die net verschijnt, wordt niet beantwoord door een toets van daarvoor | Test van de 300 ms en van Esc | Geen test voor de 300 ms |
| **SC-05** | Geen beslissing blijft onzichtbaar terwijl de sessie wacht | Vraag met elk soort veld | Niet gehaald volgens de code (BG-06) |
| **SC-06** | Mislukt verzenden kost de gebruiker geen letter | Server uit, dan versturen: vanuit het veld, als eerste bericht, vanuit de wachtrij | Test aanwezig voor een sessie die niet gemaakt kan worden, niet voor een mislukte verzending; de wachtrij haalt het niet volgens de code (BG-01) |
| **SC-07** | Na een verbroken verbinding ontbreekt er niets | Engine stoppen en starten tijdens een beurt | Niet gemeten; geen test |
| **SC-08** | Wie omhoog scrolt, blijft waar hij is | `chat-view.test.tsx` (A52); met de hand in een laag venster | Test aanwezig met nagebootste maten; niet gemeten in een echte browser |
| **SC-09** | Undo zet ook de bestanden terug, en Restore draait dat om | Twee bestanden laten wijzigen, terugdraaien, herstellen | Niet gemeten; de demo zet geen bestanden terug |
| **SC-10** | Een beurt is te volgen met een schermlezer | VoiceOver en NVDA | Niet gemeten |
| **SC-11** | De verpakte app stuurt een bericht en krijgt antwoord | `apps/bonzaiwork/scripts/smoke-packaged.mjs`, alleen de Linux-build | Script aanwezig, niet gedraaid voor deze specificatie |

## 11. Randgevallen

| ID | Situatie | Wat er gebeurt | Herkomst |
|---|---|---|---|
| **RG-01** | De vraag staat er, het antwoord nog niet | "Thinking" staat onder de vraag | `code` |
| **RG-02** | Een beurt zonder vraag erboven | Staat los in de sessie | `code` |
| **RG-03** | Een beslissing in een sessie zonder berichten | De kaart staat er alleen | `code` |
| **RG-04** | Een beurt met alleen stappen en geen tekst | Geen "Copy"; de rest van de voet staat er als er een model te kiezen is | `code` |
| **RG-05** | De AI wijzigt een bestand via een patch | De stap noemt het bestand of "<n> files"; er komt geen kaart met de regels | `code` |
| **RG-06** | De AI schrijft een heel bestand | "Changed", zonder kaart met de regels: de oude tekst zit niet in de stap | `code` |
| **RG-07** | Een wijziging wacht nog op toestemming | Het bestand telt niet als gewijzigd en niet als bron | DESIGN `P1` |
| **RG-08** | Een subagent mislukt | De kaart heeft geen "Done"; de fout staat als mislukte stap erboven | `code` |
| **RG-09** | Beide sessies van een kopie | Zijn los van elkaar; de kopie bevat alles vóór de vraag, niet de vraag zelf | V3-9 |
| **RG-10** | De demo maakt een kopie | Ze heet "Kopie van <naam>" **[DEMO]**; live komt de naam van de engine | `code` |
| **RG-11** | Een lange kaart, langer dan het venster | De gebruiker scrolt de sessie; de bovenkant staat bij binnenkomst in beeld | DESIGN `S4` |
| **RG-12** | Twee beslissingen tegelijk open | De tweede verschijnt na het antwoord op de eerste; er staat niet dat er meer wacht | `code` |
| **RG-13** | Een toestemming openstaat en de gebruiker wil de hele beurt stoppen | Dat kan niet op dit scherm: eerst "Allow" of "Deny" | afgeleid |
| **RG-14** | De AI vraagt iets terwijl er een bericht wacht | De werkbak blijft staan, met "Send now" uit | DESIGN `T4` |
| **RG-15** | De gebruiker typt `/` midden in een zin | Er opent geen lijst | `code` |
| **RG-16** | Een bestand geplakt samen met tekst | Alleen het bestand komt erbij | `code` |
| **RG-17** | ⇧⏎ met een open lijst met treffers | Kiest, in plaats van een nieuwe regel | afgeleid |
| **RG-18** | De gebruiker opent dezelfde sessie zonder verbinding | Wat al geladen was blijft staan, met "Reconnecting…" | `code` |
| **RG-19** | De engine start nog | "The AI service is starting. The first time takes a moment."; lukt het niet, "Bonzai could not start. Close Bonzai and open it again." met "Retry" | `code`; zie [engine-en-toegang](../engine-en-toegang/spec.md) |
| **RG-20** | De deelkaart klapt uit aan het eind van een korte sessie **[VLAG UIT]** `bonzaiworkTeamKnowledge` | Ze houdt haar plaats | A52 |
| **RG-21** | De kaart met de focus verdwijnt | De focus gaat naar de composer, niet naar de pagina | Y2, A52 |
| **RG-22** | Een sessie van een andere map stuurt een gebeurtenis | Wordt genegeerd | `code` |
| **RG-23** | Dezelfde beslissing is op Voor jou genomen | De kaart verdwijnt hier; er komt geen regel "You denied" of "You chose" | `code` |
| **RG-24** | De AI wil in een ander project lezen **[VLAG UIT]** `bonzaiworkTeamKnowledge` | Er staat een eigen kaart, behalve in twee gevallen. De app staat het zelf toe als de gebruiker het project in zijn laatste bericht noemde of eerder "Always in this session" koos. Staat het andere project op de lijst van projecten die dit project zonder vragen mag raadplegen, dan antwoordt de app niet: de server staat het binnen ongeveer 1,5 seconde toe, en tot dan wacht de composer zonder kaart. Weigeren laat geen regel "You denied" na. Zie [engine-en-toegang](../engine-en-toegang/spec.md) | `code` |

## 12. Bekende grenzen

Dit zijn zwakke plekken en beperkingen, geen gewenst gedrag. "Afgeleid" is gelezen in de code en niet waargenomen.

| ID | Grens | Gevolg | Stand |
|---|---|---|---|
| **BG-01** | Een bericht verlaat de wachtrij vóór het verzonden is | Mislukt verzenden, dan is het weg: niet in de rij en niet in het veld. Zonder model gebeurt dat zelfs zonder melding; ook "Continue" en "Review again" doen zonder model niets, zonder dat te zeggen | Afgeleid; te herstellen |
| **BG-02** | "Edit" in de wachtrij, "Retry", "Try another model" en "Continue from here in a copy" nemen alleen de tekst mee | Bijlagen, commando en skills vervallen zonder melding; "Edit" overschrijft ook wat er in het veld stond | Afgeleid; te herstellen |
| **BG-03** | Een beslissing hangt aan het id van de vraag, dat verandert als de engine de vraag bevestigt | "You denied" of "You chose" verdwijnt waarschijnlijk bij een vraag die in dit scherm verstuurd is | Afgeleid **[NIET GEMETEN]** |
| **BG-04** | Sommige invoer valt stil weg | De elfde bijlage en verder; skills als er ook een commando gekozen is; wat de gebruiker typte terwijl verzenden nog mislukte | Afgeleid; te herstellen |
| **BG-05** | Twee of meer wachtende berichten gaan waarschijnlijk vlak na elkaar weg, niet één per beurt | De AI krijgt ze samen, als bijsturing | Afgeleid **[NIET GEMETEN]** |
| **BG-06** | Een vraag met een ander soort veld dan tekst of keuze is in haar geheel onzichtbaar | De sessie wacht en de gebruiker ziet niet waarop | Afgeleid; te herstellen |
| **BG-07** | Bij één antwoord wist een optie kiezen het eigen antwoord niet | De regel onder de beurt noemt beide, de AI krijgt alleen de optie | Afgeleid; te herstellen |
| **BG-08** | Gestopt, geweigerd en de oorzaak van een fout worden herkend aan woorden, in het Nederlands en Engels | Een andere woordkeus van de engine maakt van een besluit een rode fout | Bekend; OV-03 |
| **BG-09** | De raad "Sign in to <dienst>" noemt de eerste connectie van de beurt | Bij twee connecties kan het de verkeerde zijn | Afgeleid |
| **BG-10** | Bijlagen in de projectmap worden niet opgeruimd, ook niet na een mislukte verzending; concept en beslissingen niet bij het verwijderen van een sessie | Bestanden en tekst blijven op de computer staan | Afgeleid |
| **BG-11** | Bij één key per gebruiker leidt een keyfout in een antwoord naar de projectinstellingen | De gebruiker komt op de verkeerde plek; de link onder het veld gaat wel goed | Afgeleid, vermoedelijk een fout |
| **BG-12** | Van een sessie met meer dan 4.000 berichten ontbreekt het oudste deel, zonder melding; een sessie voorbij pagina 21 heet verwijderd | Alleen bij heel veel gebruik | Afgeleid **[NIET GEMETEN]** |
| **BG-13** | De wachtrij loopt alleen leeg als het scherm van de sessie open staat | Een klaargezet bericht wacht tot de gebruiker terugkomt | Zo gebouwd |
| **BG-14** | Een toestemming toont geen regels die gaan veranderen | De gebruiker ziet alleen de bestandsnaam, en de wijziging pas daarna | Bekend; het verzoek bevat ze niet |
| **BG-15** | Een stop terwijl de AI alleen schreef, onthoudt alleen het open scherm. Een stop vóór de eerste stap of tekst wordt nergens onthouden | In het eerste geval zijn "Stopped by you" en "Continue" weg na heropenen; in het tweede verschijnen ze niet | Bekend; het tweede geval is afgeleid |
| **BG-16** | Mislukt "Restore", dan komt er een melding maar zet het scherm zijn stand niet terug. Mislukt het opnieuw versturen na "Retry", dan blijft de vraag verborgen tot "Restore". Mislukt het versturen in de kopie na "Try another model", dan bestaat de kopie al, maar blijft de gebruiker met alleen een melding in de oude sessie | Het scherm en de engine lopen uiteen; er staat een kopie zonder de vraag in de lijst | Afgeleid |
| **BG-17** | Een verzonden commando staat mogelijk dubbel in beeld, omdat de tekst van de engine afwijkt | Verwarrend, zonder gevolg voor het werk | Afgeleid **[NIET GEMETEN]** |
| **BG-18** | Wordt een beslissing pas na het einde van een beurt afgehandeld, dan zet de app de sessie op bezig | De sessie kan ten onrechte bezig lijken | Afgeleid **[NIET GEMETEN]** |
| **BG-19** | Toestemming is een vangrail, geen slot | Een AI die commando's mag draaien, kan zelf bij het token van de server | Bekend; zie [engine-en-toegang](../engine-en-toegang/spec.md) |
| **BG-20** | Een bron bestaat alleen als de AI een bekend hulpmiddel gebruikte | Wat een script, commando of connectie las, staat niet bij de bronnen; er zijn geen verwijzingen in de tekst | Bekend |
| **BG-21** | Met teamkennis uit gaat een getypte `/delen` niet weg, zonder uitleg | De knop staat uit en de gebruiker weet niet waarom | Afgeleid |
| **BG-22** | Mislukt `/delen` op een pagina zonder open sessie, dan staat er niets meer in het veld **[VLAG UIT]** | De gebruiker kiest het opnieuw | Afgeleid |
| **BG-23** | Er staan Nederlandse resten in de Engelse app: "Agenda" als naam van een agendadienst en "Mislukt" als ruwe fout zonder tekst | Klein; niet overnemen | Te herstellen |
| **BG-24** | De verwijderknop van een bijlage heet voor schermlezers "<naam> delete" | Wijkt af van DESIGN `C1` (werkwoord voorop) | Te herstellen |
| **BG-25** | Kan de app een project niet vinden om naar te luisteren, dan meldt ze "Reconnecting…" en probeert ze het niet opnieuw | Pas opnieuw openen helpt | Afgeleid |
| **BG-26** | "Undo" op een wijziging van een eerdere beurt is ook te kiezen terwijl een latere beurt loopt | De sessie wordt teruggedraaid terwijl de AI werkt; wat er dan gebeurt, is niet getest | Afgeleid; te herstellen |
| **BG-27** | "Retry" staat ook bij een oudere mislukte beurt en vraagt geen bevestiging | Alles na die vraag wordt teruggedraaid, ook wijzigingen in bestanden, terwijl "Undo" op een wijziging wel eerst vraagt | Afgeleid; te herstellen |
| **BG-28** | "Use skill" en "Update" vervangen wat er in het veld staat | De getypte tekst is weg, zonder melding; bijlagen, commando en skills blijven staan | Afgeleid; te herstellen: voeg toe in plaats van te vervangen |
| **BG-29** | Na terugdraaien blijft een nieuwe vraag verborgen tot de engine haar heeft aangenomen; bij "Retry" tot de sessie opnieuw gelezen is | De gebruiker ziet even niets gebeuren, anders dan FR-115 belooft | Afgeleid **[NIET GEMETEN]** |
| **BG-30** | De lijst met `/` zoekt niet op de naam die ze toont, en de chip toont de technische naam | Wie "Remember" of "Share with team" typt, vindt niets: de lijst zoekt op `onthoud` en `delen` | Afgeleid; te herstellen: zoek op beide namen |
| **BG-31** | Tijdens de beurt krijgt een gestopte of geweigerde stap ✓; in de tabbladen "Steps" en "Subagents" ook een mislukte stap, en heet afgerond nadenken daar "Thinking" | De gebruiker denkt dat de stap gelukt is, tot de beurt voorbij is | Afgeleid; te herstellen |
| **BG-32** | Een gestopte beurt klinkt voor een schermlezer als "Done · <n> steps" | Wie niet kijkt, hoort niet dat het werk onaf is | Afgeleid; te herstellen |
| **BG-33** | Na een onderbreking kent de app alleen de eerste 60 sessies weer; een open oudere sessie verdwijnt uit beeld en wordt opnieuw gezocht, en de grens van 20 pagina's telt door | Een skelet midden in het werk, en in het uiterste geval "This session no longer exists" | Afgeleid **[NIET GEMETEN]** |
| **BG-34** | Wie binnen 250 ms na de laatste toets naar een andere sessie of een ander scherm gaat, verliest wat er sinds de vorige opslag getypt is | Een paar tekens van het concept ontbreken | Afgeleid; te herstellen: sla bij het sluiten van het veld meteen op |
| **BG-35** | Audio, video, tekstvakken en keuzelijsten zijn in een antwoord niet verboden, en de app heeft in haar pagina geen beleid (CSP) dat laden van buiten tegenhoudt | Audio en video kunnen iets van buiten laden zodra het antwoord in beeld komt | Afgeleid, niet getest; de lijst van wat DOMPurify doorlaat is kennis van die bibliotheek; te herstellen |
| **BG-36** | Mislukt het antwoord op de kaart om in een ander project te lezen, dan reageren haar knoppen niet meer **[VLAG UIT]** `bonzaiworkTeamKnowledge` | De sessie wacht tot de gebruiker haar opnieuw opent | Afgeleid; te herstellen |

Niet overnemen bij een herbouw: de knop "Park" in de composer met ⌥⏎ (geen enkel scherm zet hem aan) en de ongebruikte teksten
"File" en "Source: …".

## 13. Waar de bronnen elkaar tegenspreken, en wat deze specificatie aanhoudt

| # | Wat de bronnen zeggen | Deze specificatie houdt aan |
|---|---|---|
| K1 | `ui-v3.md` stap 4 noemt het model in het sessiemenu | De code: het model staat in de composer |
| K2 | V3-9 beschrijft verplaatsen naar een ander project, en zegt dat de engine er geen route voor heeft; het [plan van project-chat-root](../project-chat-root/plan.md) (M14) mat dat die route er wel is | Niet gebouwd en nergens aangeboden, zoals V3-9 zelf ook meldt. De route bestaat; wat ontbreekt is een opzet voor de map en de key ([sessies](../sessies/spec.md) K2 en OV-04) |
| K3 | `ui-ux-overhaul.md` en de stand: ⏎ stuurt bij, ⌘⏎ na afloop, een pil "Skills", en de wachtrij vervalt bij weggaan | `ui-v3.md` en de code: ⏎ zet in de wachtrij, ⌘⏎ stuurt bij, geen pil, en de wachtrij blijft bij wisselen van tabblad |
| K4 | `DESIGN.md` `T4` en de README van de app: de kaart staat boven de composer | De code: aan het eind van het laatste antwoord |
| K5 | Ontwerpsysteem, ClarifyCard: de aanbevolen optie staat vooraan en is gekozen, en de kaart blijft staan met "Update" | De code: niets gekozen, de volgorde van de AI, en een regel onder de beurt |
| K6 | Ontwerpsysteem, ApprovalCard: de kaart blijft staan als toegestaan of geweigerd | De code: de kaart verdwijnt en alleen weigeren laat een regel na |
| K7 | Ontwerpsysteem, McpChip: een klik zet de connectie uit voor dit bericht of verbindt direct | De code: alleen een link naar de projectinstellingen (OV-06) |
| K8 | P33 noemt een regel "Bekijken en beslissen" voor als de kaart achter het tabblad met bronnen zit | Dat tabblad en die regel bestaan niet meer |
| K9 | `ontbrekende-server-routes.md`: een tabblad met bronnen, en bronnen per antwoord ontbreken | De code: bronnen per reeks stappen, door de app afgeleid |
| K10 | `ontbrekende-server-routes.md`: een sessie is op id op te vragen | De code bladert nog door de lijst (FR-002) |
| K11 | `frontend-contract.md`: de takenlijst van de AI bestaat niet in v2, "niet ontwerpen"; er is een keuze van agent en een derde kolom | De code: een plankaart als de AI zo'n stap stuurt (OV-01), geen keuze van agent, een paneel |
| K12 | Ontwerpsysteem, WorkedTrace: fasen bij veel stappen en "retried" in de samenvatting | Niet gebouwd |
| K13 | Ontwerpsysteem, ToolError: "Retry" op één stap en wat de AI in plaats daarvan deed | Niet gebouwd: raad in tekst, "Retry" alleen op een beurt |
| K14 | Ontwerpsysteem, SubagentCard: bevindingen en een gestopte stand | Niet gebouwd: de eerste regel van de uitkomst |
| K15 | Ontwerpsysteem: CommandPart, FileOutputCard, MediaCard, CompactionDivider en EmptySession | Niet gebouwd **[VOORSTEL]** |
| K16 | `ui-v3.md` en het commentaar in de code gaan uit van één wachtend bericht per beurt | De code stuurt er waarschijnlijk meer vlak na elkaar (BG-05) |
| K17 | `persoonlijke-agent-plan.md`: Voor jou heeft een knop om te parkeren in de composer | De knop bestaat in de code maar geen scherm toont hem |
| K19 | De documenten geven de uitleg van de microfoon in het Nederlands | De app: "Dictation will come later, possibly with a local model" |
| K20 | Commentaar bij de opmaak: groeiende tekst wordt niet bewaard voor hergebruik | De code bewaart die wel, onder 20.000 tekens |
| K21 | De link onder een veld zonder key en de knop op een keyfout gaan bij één key per gebruiker naar verschillende plekken | Beide beschreven; de tweede is vermoedelijk fout (BG-11) |
| K22 | `release-notes.md` en `ui-app.md` gebruiken Nederlandse labels en noemen een bronnenweergave | De Engelse teksten van de app; de bronnenweergave is vervallen |

## 14. Open vragen

- **OV-01** Stuurt de engine buiten de demo stappen met een takenlijst? Alleen dan verschijnt "Plan" ooit bij een gebruiker.
  **[NIET GEMETEN]**
- **OV-02** Herkent de engine `/<naam> <tekst>` als commando als het als gewone tekst binnenkomt? De knoppen op de projectpagina
  zetten het zo in het veld, en "Retry" stuurt een commando zo opnieuw. **[NIET GEMETEN]**
- **OV-03** Met welke woorden meldt engine 2.2.6 een gestopte en een geweigerde stap? Daarvan hangt af of een eigen besluit
  neutraal of rood staat (BG-08). **[NIET GEMETEN]**
- **OV-04** Moet de wachtrij doorgaan na "Stop" en na een mislukte beurt? De code doet dat; er is geen besluit gevonden. **[OPEN]**
- **OV-05** Moeten de vaste zinnen "Continue where you left off." en "I denied your request…" Engels zijn, terwijl de AI standaard
  Nederlands antwoordt? Er is geen besluit gevonden. **[OPEN]**
- **OV-06** Moet een connectie vanaf haar chip aan te melden of voor één bericht uit te zetten zijn? De engine kan het laatste niet
  per bericht. **[OPEN]**
- **OV-07** Welk model komt er voor dicteren, en lokaal of via LiteLLM? **[OPEN]** (V2-5)
- **OV-08** Moet het scherm zeggen dat er meer dan één beslissing wacht, en moet een hele beurt te stoppen zijn terwijl een
  toestemming openstaat? **[OPEN]**
- **OV-09** Moeten bijlagen in de projectmap opgeruimd worden, en wanneer? **[OPEN]**
- **OV-10** Komen er afbeeldingen in antwoorden, met een viewer, en een bestandsnaam boven een codeblok? `ui-v3.md` laat het open.
  **[OPEN]**

## Bijlage A. Herkomst: besluiten per eis

| Besluit | Id | Eisen |
|---|---|---|
| [Sessie-acties op de engine](../../kennisbank/knowledge/besluiten/functies/sessie-acties-op-de-engine.md) | V3-9 | FR-034, FR-062, FR-079, FR-080, FR-083, FR-084, FR-088, FR-124, FR-141, FR-158 tot en met FR-160 |
| [Eén agent](../../kennisbank/knowledge/besluiten/functies/een-agent.md) | V3-5 | FR-123 |
| [Sessies zijn privé](../../kennisbank/knowledge/besluiten/functies/sessies-prive.md) | V3-7 | FR-011, NFR-08 |
| [Modellen en Auto](../../kennisbank/knowledge/besluiten/functies/modellen-auto.md) | V3-8 | FR-075 |
| [De app in het Engels](../../kennisbank/knowledge/besluiten/functies/app-in-het-engels.md) | V3-2 | FR-042, NFR-11 |
| [Microfoon is dicteren](../../kennisbank/knowledge/besluiten/functies/microfoon-is-dicteren.md) | V2-5 | FR-120 |
| [Fouten op hun plek](../../kennisbank/knowledge/besluiten/functies/fouten-op-hun-plek.md) | – | FR-004, FR-009, FR-036, FR-067, FR-142 |
| [Deelkaart in de chat](../../kennisbank/knowledge/besluiten/breinen/deelkaart-in-de-chat.md) | P33 | FR-163, FR-170 |
| [Alleen engine v2](../../kennisbank/knowledge/besluiten/platform/alleen-engine-v2.md) | README, afwijking 4 | FR-178 |
| [Eigen v2-geschiedenis](../../kennisbank/knowledge/besluiten/platform/eigen-v2-geschiedenis.md) | – | §9, de sessies in de engine |
| [Eerste release persoonlijk](../../kennisbank/knowledge/besluiten/platform/eerste-release-persoonlijk.md) | – | FR-188 tot en met FR-190 |
| [Ontwerpsysteem leidend](../../kennisbank/knowledge/besluiten/platform/ontwerpsysteem-leidend.md) | V3-1 | Groepen B tot en met I, NFR-10 |
| [`ui-v3.md`](../../ui-v3.md) | V3-3 | FR-042, FR-053, FR-139 |
| [`ui-v3.md`](../../ui-v3.md) | V3-12, V3-13 | FR-071; FR-029 |
| [`ui-v3.md`](../../ui-v3.md) | stappen 4 tot en met 4d, "Na de reviews van stap 4", "De wachtrij" | FR-028, FR-047, FR-057, FR-092, FR-095, FR-096, FR-128, FR-166 |
| [Stand van de overhaul](../../ui-ux-overhaul-stand.md) | – | FR-155 |
| [`DESIGN.md`](../../../../DESIGN.md) | P, S, C, T | De eisen met zo'n nummer tussen haakjes |
| [Werklijst fase 7](../../to-do/delen-op-verzoek-fase7/werklijst.md) | A15, A40, A43, A45, A51, A52 | FR-041, FR-064, FR-167, FR-191 tot en met FR-194 |
| [Contract van fase 6](../../to-do/delen-op-verzoek-fase6/contract.md) | C1 | FR-195 |
| [Bevindingen ronde 1](../../to-do/delen-op-verzoek-fase5/bevindingen-ronde1-app-en-commando.md) | B11 | FR-197 |
| [Bevindingen ronde 4](../../to-do/delen-op-verzoek-fase5/bevindingen-ronde4-app.md) | V1, V7 | FR-170, FR-171 |
| [Bevindingen ronde 6](../../to-do/delen-op-verzoek-fase5/bevindingen-ronde6-app.md) | Y2 tot en met Y5 | FR-163 tot en met FR-165, RG-21 |
| [Bevindingen ronde 8](../../to-do/delen-op-verzoek-fase5/bevindingen-ronde8.md) | U1 | FR-163, het deel over de deelkaart |

**Vervangen en niet meer geldig:** [één begrip agent](../../kennisbank/knowledge/besluiten/functies/een-begrip-agent.md), vervangen
door V3-5; de tabbladen Answer en Sources, de agentkeuze en het bijsturen met ⏎ uit [`ui-v2.md`](../../ui-v2.md), vervangen door
`ui-v3.md`.
