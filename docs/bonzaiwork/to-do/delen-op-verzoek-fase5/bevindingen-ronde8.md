# Fase 5: bevindingen van de eindcontroles (`5ad8ce7df..be971e418`, en de app op `be971e418`)

Vier controles op de laatste serverronde en op het geheel: een principes-review, een review op juistheid, een vierde
security-review en een tweede gebruikerstest in de demo. De security-review vond geen weg waarlangs iets zonder klik
naar het team gaat en geen weg waarlangs andere inhoud gaat dan de kaart toont; volgens de reviewer hoeft er niets
opgelost te zijn vóór een eerste gebruik. De gebruikerstest bevestigde dat er niets naar het team ging vóór de klik op
"Delen".

Elke oplossing krijgt een test die de volgorde naspeelt en eerst faalt.

## Server

### Moet

V1. **(middel) Een kopie in `_bewaard` loopt nog vast als een map en een bestand op dezelfde naam uitkomen**
(`sync.ts:1893-1908`, `keptPaths`). Mapnamen gaan door `keptName` en komen in `taken`, maar worden zelf niet tegen
`taken` getoetst: `map/AGENTS (bewaard).md` naast `map/AGENTS.md/notitie.md` geeft "a folder is in the way". Bijwerken
stopt dan bij elke beurt, delen geeft `not_clean`, en elke poging laat een halve map in `_bewaard` achter.

Richting: bepaal alle doelen vooraf als één verzameling van bestanden en mappen, nummer wat botst (in beide
richtingen), en zorg dat een mislukte poging niets achterlaat (schrijf in een tijdelijke map die pas na succes zijn
naam krijgt, of ruim de halve map op).

V2. **(middel) Een notitie van het team die geen geldige UTF-8 is** (`sharing.ts:143`, `sync.ts:1343`,
`git.ts:155`). De tekst wordt bij het lezen stil omgezet (U+FFFD), zodat een aanvulling de bytes van het team zou
vervangen en het voorstel na een herstart niet meer bij zijn versie hoort.

Besluit van de regie: zo'n notitie kan niet aangevuld of vervangen worden. De server weigert bij het voorstel, per
notitie, met een zin waar de AI iets mee kan (het bestand is geen gewone tekst; kies een ander pad). Lees daarvoor de
bytes en controleer ze, in plaats van de omgezette tekst te vertrouwen.

V3. **(laag tot middel) Dubbele spaties in de titel vallen op de kaart weg maar gaan mee in de commit**
(`share.ts:424-430`, `titleProblem`). De titel is één regel: weiger twee of meer spaties achter elkaar, met dezelfde
melding als de andere witruimte.

V4. **(laag tot middel) Een pad met een emoji, een variatieteken en daarna een combinerend teken wordt weer
aangenomen** (`share.ts:191`, `INVISIBLE_MARK`): `Klant ❤️́/n.md` naast een map `Klant ❤️`. Laat de controle het
variatieteken overslaan, zodat een teken op niets weer geweigerd wordt.

V5. **(principes, moet) Het nepmodel staat twee keer in `probe-harness.mjs`** (`:35-59` en `:193-213`). Eén
`startModel(scripted)` voor `createProbe` en `createV1Probe`; alleen het opstarten van de engine blijft per versie.

V6. **De wankele test in `share-routes.test.ts`** ("de werkmap ontbreekt even in de lijst") faalt onder last ongeveer
1 op 15 keer, op de oude en de nieuwe stand even vaak. Oorzaak: de nep-host geeft voor `runningSessions` altijd een
lege lijst, waarna `reconcile` de sessie schrapt en het eerste aanbod "geen gedeelde laag" terugkrijgt; de test
controleert dat antwoord niet. Laat de nep-host de aangemelde sessies teruggeven, controleer het antwoord van het
eerste aanbod, en wacht met `until` op de toestand in plaats van op een vaste tijd.

### Klein, in dezelfde ronde

V7. **De kopie in `Niet gedeeld/` neemt de naam uit `shares.json` ongetoetst over** (`sharing.ts:231`, `keep()`), ook
`AGENTS.md` of een map die met een punt begint. Gebruik dezelfde naamgeving als `_bewaard` en sla delen over die met
een punt beginnen (of geef ze een andere naam).

V8. **Een voorstel in `shares.json` dat deze versie niet kan lezen, valt stil weg** (`sharing.ts:75-87`, `:332`), en
`save()` schrijft eroverheen. Valt er een element weg, zet het bestand dan eerst opzij zoals een onleesbaar bestand,
en log het.

V9. **`readKeptJson` zet een bestand ook opzij bij een tijdelijke leesfout** (`plain-fs.ts:61`). Alleen opzij zetten
bij een fout in de inhoud; bij een andere leesfout `stuck`.

V10. **De patronen voor geheimen** (`secrets.ts`): een woord in hoofdletters met `ASIA` erin en zestien hoofdletters erachter geldt nu als AWS-sleutel en base64 met
`AIza` als Google-sleutel. AWS: niet direct na of vóór een hoofdletter of cijfer. Google: niet direct na een teken
uit base64. Voor `sk-ant-`, `sk-proj-` en `xox…` mag de woordgrens ervoor vervallen als dat geen gewone namen raakt;
meet het.

V11. **`unregister` tegenover `reconcile`** (ouder, niet nieuw): terwijl `unregister` op het sluiten wacht, kan
`reconcile` dezelfde laag opnieuw starten, waarna de kloon onder die nieuwe laag wordt weggehaald. Laat `reconcile`
een laag die wordt losgekoppeld overslaan. Alleen als het klein blijft; anders melden.

V12. **Principes, kan:** `retire` herhaalt wat `settle` bij een mislukte deling al doet; de twee logregels over een
onleesbaar bestand staan twee keer (`sharing.load`, `keptProblem`); `isList` staat twee keer; de vorm
`{ problem, path, line }` staat twee keer als type; `registry.load(now)` heeft een parameter die alleen een test
gebruikt; `keptPaths` staat tussen het commentaar van `stampOf` en `stampOf`; `load` logt "left out" voor een
voorstel dat met een kopie blijft staan; `test/ronde7.test.ts` heet naar een reviewronde en hoort in `share.test.ts`.

### Niet in deze ronde

- Een `shares.json` van vóór het kenmerk `approved` krijgt het kenmerk niet alsnog: er is nog geen gebruik, en het
  plan vraagt geen overgang voor bestaande data.
- Twee spaties aan het eind van een regel en een regel met alleen witruimte blijven geweigerd (P36).
- Tabs en dubbele spaties midden in een regel, en een regel van het team die elders in de notitie opnieuw gebruikt
  wordt, blijven een bekende grens (G74).

## App

U1. **(blokkeert, uit de gebruikerstest) Na het beantwoorden van de vraag staat de kaart niet in beeld.** In de chat
"Weekoverzicht offertes, week 44" van het project Offertes 2026 in de demo, in een venster van 1300 bij 700: na
`/delen`, de vraag beantwoorden, staat er "De kaart staat klaar; daar beslis jij wat er gaat." en de kaart staat
onder het invoerveld uit beeld. In een eerdere ronde verscheen de kaart in een andere chat wel bovenaan in beeld.
Speel het na (ook in andere chats en venstergroottes, en met de vraag eerst beantwoord), vind de oorzaak en los het
op: als de kaart verschijnt, staat zijn kop in beeld.

Naar fase 7 (afwijkingen G73): na "Stoppen" bij de vraag zegt niets dat er niets gedeeld is; de zinnen verwijzen naar
een "tabblad Brein" dat de tester op de projectpagina niet vond; woorden op de kaart als "Aanvulling" en
`_system/Index.md`; op het tabblad Updates staat een gedeelde notitie als "Bestand bijgewerkt", zonder wie.

## Uit de controle op het geheel

De controleur draaide alle controles op de samengevoegde boom en speelde het delen na tegen de echte server, met een
kale repository als team. In orde: een gewoon voorstel komt byte voor byte gelijk bij het team aan, met de juiste
auteur en zonder kenmerk van de chat; een akkoord met het verkeerde token wordt geweigerd; twee akkoorden tegelijk
geven één commit; een verouderde versie wordt geweigerd; bij een wijziging van een collega is de uitkomst een
conflict, met een kopie, en bij het team is niets overschreven; een onleesbaar `shares.json` of `proposals.json`
gaat opzij en de server werkt door. De demo gaf geen fouten in de console.

V13. **Een akkoord terwijl de laag wel geregistreerd is maar nog niet actief, eindigt als mislukt met `layer_gone`.**
Gezien in een volledige testrun onder last. Naar de serverbouwer: uitzoeken of dit in het product kan, en dan laten
wachten in plaats van afsluiten.

V14. **De zin bij een sleutel in een pad zegt niet welke notitie het is.** Naar de serverbouwer: de notitie noemen
zonder het pad te herhalen.

V15. **Een harde stop midden in het versturen laat de commit van het voorstel in de kloon achter.** Bij de eerste
keer bijwerken na de herstart zet de server de kloon terug en bewaart hij die tekst in `_bewaard/`, alsof iemand
buiten BonzaiWork om iets wijzigde; het voorstel staat weer open. Er gaat niets verloren. De README zegt het voortaan
zoals het is; de code blijft (afwijkingen G81).

Vastgelegd, niet in deze ronde (afwijkingen G82 tot en met G84): na een onleesbaar `brains.json` zijn alle breinen
uit de lijst, ook het persoonlijke, tot ze opnieuw worden toegevoegd; de demo toont een conflict op
`_system/Index.md` dat de server nooit geeft, en een andere mapnaam voor `Niet gedeeld/` dan de server schrijft; de
kaart vult naam en e-mail vooraf in uit de instellingen van git op de computer.

## Slotreview van de laatste ronde (`ab02ce1cb..44d5aec40` en de wijziging in de app)

Eén reviewer keek met de blik van juistheid en veiligheid. Volgens hem hoeft er niets opgelost te zijn vóór een
eerste gebruik. Nagelopen en in orde: een wachtend voorstel kan niet twee keer gaan, niet gaan na een afwijzing en
niet naar een andere laag; de namen van kopieën; "heel of niet"; de controle op tekst die geen UTF-8 is; het opzij
zetten van bestanden van de server; de regels voor de titel en voor tekens in een pad; en in de app kan het opnieuw
ophalen niet blijven herhalen en geen kaart van een andere chat tonen.

Wat hij vond, is vastgelegd en niet meer opgelost in deze fase (afwijkingen G78, G88, G89):

- De patronen voor geheimen zien een sleutel van Google of AWS niet als hij direct aan een letter of cijfer vastzit;
  dat is de prijs van het niet meer weigeren van gewone woorden en base64. Omgekeerd weigert het patroon voor Slack
  nu gewone woorden met `xoxo-` of `xoxa-` erin.
- Een voorstel dat wacht omdat de laag even niet actief is, toont "Wacht op verbinding", ook als de gebruiker gewoon
  online is, en blijft wachten zolang de werkmap niet terugkomt en niemand de laag loskoppelt. De gebruiker kan het
  intrekken.
- Kleine punten: de kopie van een voorstel uit een met de hand bewerkt `shares.json` kan notities missen terwijl de
  uitkomst een map noemt; de zin "de derde notitie" kan bij een misvormd aanbod de verkeerde noemen; een leesfout bij
  de start zet het opslaan voor die looptijd stil zonder dat de gebruiker het hoort.
