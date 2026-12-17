# Fase 5: bevindingen van de reviews op de server (`5d8140c08..011c72cb8`)

## A. Principes-review (DRY, YAGNI, KISS)

### Moet

A1. **YAGNI: `shareToTeam` is geëxporteerd "voor fase 6"** (`server-hooks.ts:1385-1389`, `sharing.ts:342`). Niemand
roept het aan; alleen `run()` in `sharing.ts` gebruikt het. Beide exports weg; fase 6 zet de export erbij zodra er
een aanroeper is.

A2. **YAGNI: `shareToTeam` controleert de titel, het aantal notities en `offerProblems` opnieuw**
(`sharing.ts:208`, `:213-215`) voor "een aanroeper zonder voorstel". Die bestaat pas in fase 6; een voorstel ligt
bevroren in het geheugen, dus deze tak loopt nu nooit. Weg, samen met A1.

A3. **DRY: dezelfde controle twee keer** (`sharing.ts:209-212` tegen `sync.ts:375-376`, `planNotes`).
`shareToTeam` haalt elke notitie door `noteProblem` en zet de uitkomst om naar een `failed`; `planNotes` doet
direct daarna hetzelfde met dezelfde omzetting. De lus in `shareToTeam` weg: de controle bij het akkoord staat in
`planNotes`, op de tekst die echt geschreven wordt, ook na het samenvoegen. **Let op:** de controle bij het akkoord
(D4) mag hierdoor nergens verdwijnen; de tests die een aanval bij het akkoord naspelen blijven groen.

A4. **DRY: de README herhaalt het contract** (`packages/bonzaiwork-brains/README.md`, alinea "Delen", tegen
`docs/bonzaiwork/frontend-contract.md:516-518` en de doc-comments). Houd in de README wat de server doet en
waarom; verwijs voor de vorm van het voorstel, `version`, de regeleinden en het bewaren naar het contract.

### Kan (neem mee wat eenvoudig is; zeg per punt wat je deed)

A5. Twee versies (`shareVersion` opgeslagen, `cardVersion` hasht die opnieuw met de auteur). Eén functie die over
werkruimte, titel, notities en auteur hasht; het veld `version` kan uit de opslag.
A6. `server-hooks.ts:128` en `:284`: twee keer hetzelfde lambda rond `sharing.retry(id).catch(…log…)`.
A7. `mcp.ts:52` (`share?` optioneel met een eigen terugvalzin) en het antwoordtype `{ ok; text }` dat twee keer
staat (`ShareToolAnswer` en inline in `PersonalAccess`).

## B. Correctheidsreview (code-review medium)

Elke oplossing krijgt een test die de volgorde naspeelt en eerst faalt.

B1. **Na een mislukte verzending mislukt elk volgend delen vanuit die laag** (`sync.ts:1349`, `:1331`).
`sendToTeam` legt een fout die niet "offline" is (`read_only`, `no_access`, `unknown`) vast in `this.problem`; op
een laag die alleen ontvangt maakt niets die weer leeg. Gevolg: elke volgende deling geeft `failed("not_clean")`,
en `update()` roept `updated` niet meer aan, dus wachtende delingen worden nooit opnieuw geprobeerd. Volgorde: geen
rechten → `read_only` → rechten later toegekend → blijft `not_clean`.

B2. **`shares.json` kan een toestand verliezen** (`sharing.ts:141`, `save()`): opslaan gebeurt niet op volgorde;
`decide`, `run`, `retry`, `prune`, `propose` en `layerGone` schrijven door elkaar. Een oudere momentopname kan een
nieuwere overschrijven ("shared" overschreven door "sharing"; een afgewezen voorstel dat terugkomt). Eén rij voor
het opslaan, of altijd de stand van het moment van schrijven.

B3. **Een voorstel kan vast blijven staan in `sharing`** (`sharing.ts:307`, `:319`): geeft `save()` een fout na
`put(state: "sharing")` of aan het eind van `run`, dan zet niets de toestand terug; de gebruiker kan niet afwijzen
of opnieuw proberen tot de app herstart.

B4. **Wachtende delingen blijven `waiting` als de werkmap buiten de route om verdwijnt**
(`server-hooks.ts:800`, `reconcile`): daar staat nog `sync.dispose(); syncs.delete(id)` zonder `await close()` en
zonder `sharing.layerGone(id)`. De eigen versie wordt niet bewaard.

B5. **Een geldig voorstel mislukt pas bij de klik** (`sharing.ts:265`, `propose`): de grootte wordt getoetst op
tekst met LF; daarna maakt `noteText` er CRLF van als de notitie van het team CRLF gebruikt. Toets de grootte op
de tekst die echt gaat.

B6. **Gewone notitienamen worden geweigerd als ongeldig pad** (`share.ts:205`, `sharedPathRefusal`): elk deel van
het pad gaat door de regel voor namen van projectmappen (hoogstens 80 tekens, NFC, geen dubbele spaties). Een
bestaande notitie van het team in NFD of met een dubbele spatie kan zo nooit bijgewerkt worden, en de melding noemt
"verboden tekens", waar de AI niets mee kan. Besluit van de regie: een pad dat precies zo in de stand van het team
bestaat, mag bijgewerkt worden (de regels voor namen die een engine als instructie leest, mappen van de engine,
`HARNESS/` en `_system/` blijven ook dan gelden); voor een nieuw pad blijft de strenge regel, met een zin die zegt
wat er mis is (te lang, dubbele spatie, een teken dat niet mag) zodat de AI het kan oplossen.

B7. **Een verzending die doorkwam maar over tijd ging** (`sync.ts:1247`, `:1347`, `:1381`): de time-out telt als
offline, de kloon gaat terug en de deling wacht, terwijl de commit bij het team staat. Wijzigt een collega die
notitie vóór de nieuwe poging, dan is het onterecht een conflict; bij een aanvulling (`appends`) staat de eigen
regel er daarna twee keer. Ga vóór een nieuwe poging na of de eerdere verzending al bij het team staat (de hash van
de commit is bekend) en meld dan `shared`.

B8. **De kloon staat na een onverwachte fout niet direct terug op de stand van het team** (`sync.ts:1415-1440`,
`:1248-1250`): alleen de gecontroleerde stops gaan terug met `backTo`. Een fout die `replaceFile` of `ok()` gooit
na het schrijven of na de commit laat bestanden of een eigen commit staan (de volgende `integrate` herstelt het,
met een onterechte kopie in `_bewaard/`). En lukt de verzending maar gooit `update-ref`/`persist` daarna een fout,
dan meldt `run` "failed/unknown" en bewaart een kopie terwijl de notitie al bij het team staat.

B10. (klein) Elke MCP-aanroep heeft nu een grens van 2 MB (`mcp.ts:297`); een te groot verzoek geeft een kale
413/JSON-RPC-fout in plaats van een zin waar de AI iets mee kan, en zonder Content-Length wordt de hele body eerst
gebufferd. Geef een zin (het is te groot om in één keer te delen) en lees niet meer dan de grens.

Besluit van de regie, geen werk: B9 (geen feature flag: het plan zegt "geen schakelaar en geen oud pad ernaast").

## C. Security-review (de proeven van de reviewer zijn niet bewaard; de beschrijving per punt volstaat om ze na te bouwen)

Elke oplossing krijgt een test die de aanval naspeelt (bouw de proef na) en eerst faalt.

C1. **Code voor Obsidian in een lijstpunt of citaat komt door de controle** (`share.ts:237`: `^[ \t>]*` staat geen
lijstteken vóór de fence toe). `runsInObsidian` geeft `false` voor "- ```dataviewjs…", "1. ~~~dataviewjs…",
"> - ```dataviewjs…", "* ```DataviewJS…". Weiger elke fence met die info-string, wat er ook voor staat. Weeg welke
andere info-strings code uitvoeren in gangbare plug-ins (`js-engine`, Meta Bind, CustomJS) en neem op wat zeker is;
één lijst, en zeg in de README waar de grens ligt.

C2. **Onzichtbare variatiekiezers en blanco vullers worden niet geweigerd** (`trust.ts:143`, `HIDDEN_CHARACTER` dekt
Cc, Cf, Cs, Zl, Zp). U+FE00–FE0F en U+E0100–E01EF tonen niets, ook niet op de kaart; de proef stuurde zo een
verborgen tekst mee die in het team weer te decoderen is. Ook in de titel en in paden (`x<VS>.md` ziet eruit als
`x.md`; `pathKey` vouwt geen Mn weg). Weiger variatiekiezers, behalve U+FE0E/U+FE0F direct na een emoji-basis, en
de vullers die blanco tonen (U+3164, U+115F, U+1160, U+FFA0, U+2800); in inhoud, titel en pad. Let op: dezelfde
klasse wordt door de contextlaag gebruikt (`plainLine`); weeg of die daar mee moet en wat dat daar verandert, en
verander het gedrag van de contextlaag alleen als het strenger wordt.

C3. **Werk van de gebruiker in de kloon gaat verloren als de verzending mislukt** (`sync.ts:1347`, `:1442-1447`).
Terwijl de verzending loopt (tot 60 s) kan de gebruiker via `_gedeeld` (Obsidian) een notitie wijzigen; na een
mislukte, afgewezen of uitgestelde verzending wissen `backTo` → `reset --hard` en `clean -f` die wijziging zonder
kopie. Controleer vóór het terugzetten opnieuw op lokale wijzigingen en bewaar ze zoals `keepShared` doet.

C4. **Twee spellingen van één map in één voorstel** (`sync.ts:1270-1290`, `sharing.ts:121-135`): `Notities/a.md`
met `notities/b.md` gaat door; daarna weigert `teamBase` elk nieuw pad in beide mappen, zodat delen in die map
voor het hele team blijvend vastzit. Controleer binnen het voorstel elke prefix met `pathKey` tegen de andere
notities.

C5. **Een geheim in de titel gaat in de geschiedenis van het team** (`share.ts:292`, `titleProblem` scant niet).
`scanForSecrets` ook op de titel, bij voorstel en akkoord.

C6. **`CONIN$` en `CONOUT$` worden niet geweigerd** (`packages/bonzaiwork-policy/src/project-folder-name.ts:17`).
Voeg ze toe aan `RESERVED`.

C7. **Samenvoegen kan code voor Obsidian opleveren** (`sync.ts:1381-1388`): onze tekst met `<% …` en een collega die
tegelijk `%>` toevoegt. Controleer het samenvoegsel op `runsInObsidian`, minus wat het team al had. De totale
grootte ook na het samenvoegen.

C8. **De auteur bij later versturen** (`sharing.ts:313`): `retry` verstuurt een wachtend voorstel met de auteur van
dat moment, niet met die van de klik. Leg de auteur vast bij het akkoord.

C9. **`shares.json` laat versturen zonder klik toe**: een voorstel met state `waiting` in dat bestand wordt bij de
volgende start zonder klik en zonder token verstuurd (`waitingLayers` → `retry`). Dat maakt de bekende grens (een
AI met de shell) onnodig groter. Besluit van de regie: na een herstart van de server staat een wachtend voorstel
weer op `open` (de kaart komt terug, en het staat in "Voor jou"); de server verstuurt alleen op een klik die hij in
deze looptijd zelf zag. Er gaat niets verloren. Pas het contract en de README aan en zeg het in je verslag, zodat de
app-bouwer het weet.

C10. `SHARE_PATH_MAX` telt codepunten; Windows telt UTF-16-eenheden. Tel in UTF-16-eenheden (of bytes, wat het
strengst is) zodat een pad met tekens buiten het basisvlak het bijwerken bij een collega niet breekt.

Hield (niet opnieuw doen): precies de kaart in de commit; git-instellingen, hooks en filters van het team; een
tweede voorstel en een dubbele klik; chat en project uit `_meta`; de padregel voor namen die de engine als
instructie leest; geheimen en grootte bij voorstel en akkoord.

Bekende grens, niet oplossen (G63): een AI met de shell kan het token van de host lezen, `<stateDir>/gitconfig`
aanpassen en met het MCP-token `_meta` vrij kiezen.

## D. Van de bouwer zelf en de regie

D1. Een kopie van `taken.md` in `Niet gedeeld/<stempel>/` wordt door Vandaag gevonden (`taken.md` op elke diepte,
pakket `bonzaiwork-today`), zodat die taken dubbel verschijnen. Oplossen (in `bonzaiwork-today`: de map
`Niet gedeeld/` en `_bewaard/` overslaan, met één bron voor die namen), met een test.
D2. Een onzichtbaar teken dat een collega in `taken.md`, de hub of `_system/Index.md` zette, houdt elke aanvulling
op dat bestand tegen met `unknown`. De gebruiker moet een zin krijgen die zegt wat er aan de hand is (in het
bestand van het team staat een teken dat BonzaiWork niet doorlaat, en waar), niet "onbekend". Kies de kleinste
vorm die dat haalt en meld of de app daarvoor een zin of een code nodig heeft.
D3. De e2e start de beurt met het commando `onthoud` omdat `/delen` er toen nog niet was; nu kan het `delen` zijn.
D4. Van de bouwer van het commando, over `SHARE_MESSAGES` (`messages.ts`): de zinnen `total` ("bied minder tegelijk
aan") en `count` ("Bied 1 tot 20 notities tegelijk aan") zetten de AI aan tot meer voorstellen na elkaar, terwijl
een nieuw voorstel het open voorstel van dezelfde chat vervangt: een tweede deel haalt de eerste kaart stil weg.
En `refused` begint met "Los dit op en bied alles opnieuw aan", ook als alleen `total` of `count` het probleem is;
dat kan de AI gekozen inhoud laten weglaten om onder de grens te komen. Laat die zinnen zeggen wat klopt: het past
niet in één keer, de gebruiker kiest minder of deelt in twee keer nadat de eerste kaart beslist is. Het commando
zegt nu in stap 7: wat de AI binnen de keuze kan oplossen lost hij op, anders zegt hij de gebruiker in de woorden
van het hulpmiddel waarom het niet lukt en stopt hij.

## Stand bij de overdracht

Geen van deze punten is opgelost: de bouwer is gestopt vóór zijn eerste wijziging. Hij las alles en schetste per
punt een oplossing. Die schets is een voorstel, niet getest:

- **B6, C10:** `sharedPathRefusal` krijgt een vlag `existing`; voor een pad dat precies zo in de stand van het team
  staat, vervallen de naamregels en de lengte. Voor een nieuw pad wordt de ene reden "vorm" opgesplitst in fijnere
  redenen (te lang, dubbele spatie, verboden teken, gereserveerde naam, NFD), met een functie in
  `@bonzaiwork/policy` naast `projectFolderName` die zegt welke regel faalt. De totale lengte telt in UTF-8-bytes
  (het strengst; vangt ook de grens van 255 bytes per naam op Linux en macOS).
- **D2:** een nieuwe waarde `"hidden_characters"` in `ShareProblem`, met `path` en `line`. Een app die hem niet
  kent, leest hem als "unknown" (`readShareOutcome` zet een onbekende code al op `null`).
- **B1:** een mislukte verzending legt geen `this.problem` meer vast, behalve bij offline; een geslaagde fetch wist
  een verbindingsprobleem op een laag die alleen ontvangt.
- **B7, C9:** vóór het versturen de hash van de commit in het voorstel vastleggen (`sent`). Bij een nieuwe poging,
  of bij een nieuwe klik na een herstart, kijkt `sendToTeam` na het bijwerken eerst of die commit al in de
  geschiedenis van het team staat; zo ja, dan is de uitkomst `shared`. Na een herstart gaan `waiting` en `sharing`
  terug naar `open`.
- **D1:** `BrainFolder` en `TodayBrains` krijgen een veld `kept` met `_bewaard` en `Niet gedeeld`, uit één bron in
  brains. Een import van brains of policy in `bonzaiwork-today` zou een wijziging in `pnpm-lock.yaml` vragen.
