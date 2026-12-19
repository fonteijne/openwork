# Fase 5: bevindingen van de reviews op de derde oplosronde van de server (`7e421b6b6..356431684`)

Drie reviews: een review op juistheid, een principes-review en een derde security-review (nieuwe reviewer). Geen van
de reviews vond een weg waarlangs iets zonder klik naar het team gaat. De review op juistheid liep de punten van
ronde 5 na: terugzetten na een mislukte verzending, een onleesbaar `shares.json`, een werkmap die even ontbreekt en
het schrijven in `_bewaard` zijn in orde.

Elke oplossing krijgt een test die de volgorde naspeelt en eerst faalt.

## Z. Review op juistheid

Z1. **(hoog) Een emoji met variatieteken in een pad wordt geweigerd, ook als het team dat pad al heeft**
(`share.ts:184` en `:212`, `INVISIBLE_MARK`). Het patroon `(?<![\p{L}\p{N}\p{M}])\p{M}` raakt U+FE0F, want dat komt
na een emoji en niet na een letter. `HIDDEN_CHARACTER` maakt die uitzondering wel. Nagerekend:
`sharedPathRefusal("⭐️ Favorieten/a.md", true)` geeft `hidden_characters`; `1️⃣` en `Café` niet. Een team met zo'n
map kan er niets meer in delen.

Richting: U+FE0E en U+FE0F direct na `\p{Extended_Pictographic}` uitzonderen, net als in `HIDDEN_CHARACTER`; liefst
één bron voor die uitzondering.

Z2. **(hoog) Een voorstel waar de gebruiker al akkoord op gaf, verdwijnt bij het laden zonder dat zijn versie ergens
blijft** (`sharing.ts:309-316`, `load()`). `sharing` en `waiting` worden `open` en gaan daarna door `passes()`; wat
niet slaagt, wordt gelogd en weggelaten, en `save()` schrijft `shares.json` zonder het voorstel. Dat gebeurt als een
nieuwe versie van de app strengere regels heeft dan toen het voorstel werd aangenomen (een pad met ⭐️, U+200D buiten
een emoji, een blok `meta-bind-button`).

Richting: wat op `sharing` of `waiting` stond en niet meer slaagt, eindigt als `failed` met `keep()` naar
`Niet gedeeld/` (of blijft in `shares.json` als er geen werkmap is), met een uitkomst die de gebruiker ziet. Een
voorstel dat nog `open` stond en niet meer slaagt, mag wegvallen: de gebruiker gaf er geen akkoord op en de kaart zou
het niet mogen tonen.

Z3. **(laag, alleen vastleggen) Na een herstart kan een deling die wel aankwam als `conflict` eindigen**
(`sharing.ts:146-149`, `sync.ts:1383`). Volgorde: de push slaagt, de app stopt voor het antwoord binnen is, na de
herstart staat het voorstel weer open, een collega bewerkt dezelfde notitie, de gebruiker klikt opnieuw. Er gaat
niets verloren, maar de uitkomst klopt niet. Dit is de rest van P34 en blijft zo; het staat in de afwijkingen.

Z4. **(laag) Een kopie in `_bewaard/` kan door de nieuwe naam botsen, en dan wordt er niets bewaard**
(`sync.ts:1229`, `trust.ts:321`). Wijzigt de gebruiker in `_gedeeld` zowel `map/AGENTS.md` als een echte
`map/AGENTS (bewaard).md`, dan krijgen beide dezelfde doelnaam; `writeNewFile` schrijft nergens overheen en
`keepShared` stopt met `keepFailed`, elke keer opnieuw.

Richting: bij een bezette doelnaam de kopie nummeren (`AGENTS (bewaard 2).md`), zodat bewaren nooit op de naam
strandt. De naam mag nooit een naam zijn die een engine als instructie laadt.

Z5. **(laag) `unregister` tijdens een sluiting op de achtergrond kan de kloon wissen terwijl git er nog in werkt**
(`server-hooks.ts:811-815` tegenover `:1102-1111`). `reconcile` haalt de laag uit `syncs` en sluit hem op de
achtergrond; komt `unregister` in die tijd, dan wacht `found?.close()` nergens op.

Richting: in `unregister` eerst op `closing.get(id)` wachten.

Z6. **(nit) Een pad onder een map die een symbolische link is, maakt het hele voorstel "onleesbaar"**
(`sync.ts:865-869` en `:1320-1321`). Git stopt met exit 128 ("beyond a symbolic link"), `ignoredPaths` geeft `null`,
en het hele voorstel krijgt `unreadable`. Daarvoor was het per notitie `in_the_way`.

Richting: zo'n pad per notitie als `in_the_way` melden, vóór of na de vraag aan git; de rest van het voorstel houdt
zijn eigen uitslag.

Z7. **(nit) Een geheimpatroon in het pad weigert ook gewone namen, en een pad dat het team al heeft**
(`share.ts:214`). `sk-learning-plan-for-q3.md` geeft `secret`, ook met `existing=true`; zo'n notitie van het team is
dan niet meer bij te werken.

Richting: voor een pad dat het team precies zo al heeft, geen controle op geheimen in het pad (het staat er al; in lijn
met P32). Voor een nieuw pad blijft de controle, met een melding waar de AI iets mee kan (een andere naam kiezen).

Z8. **(nit) Bij regeleinden met `\r\n` in de notitie van het team klopt `team: true` niet** (`share.ts:349-355`). De
eigen regels hebben `\n`, de regels van het team houden `\r`; een onzichtbaar teken van het team wordt dan als eigen
tekst gemeld.

Richting: beide kanten op dezelfde manier in regels knippen.

## A. Principes-review

A1. **(moet) De regel "1 tot en met `SHARE_LIMITS.notes` notities" staat twee keer** (`sharing.ts:131` in `passes`,
`sharing.ts:110` in `readOffer`). Eén `countProblem(n)` in `share.ts` naast `titleProblem`, of het aantal als probleem
in `notesProblems`.

A2. **(moet) De nieuwe probe kopieert het opstarten van engine v1** (`kept-copy-probe.mjs:96-180` tegen
`mcp-session-probe.mjs:74-130`). Zet het als `createV1Probe({ root, home, cwd, scripted })` in `probe-harness.mjs`
naast `createProbe`; beide probes roepen die aan.

A3. **(kan) `SharingHost.writeFile?`** (`sharing.ts:43-44`, alleen voor tests). Laat de test het schrijven via het
bestandssysteem mislukken en haal de naad weg, of zeg in het verslag waarom hij blijft.

A4. **(kan) `hiddenLine`** (`share.ts:279-281`) heeft geen aanroeper meer in de code. Weghalen; de tests lopen via
`notesProblems`.

A5. **(kan) `isCause`** (`sync.ts:124-133`) bestaat alleen voor de typecheck. Annoteer de lijsten als
`readonly ErrorCause[]` en gebruik `.includes`, als dat zonder cast kan; anders laten.

## R. Dezelfde zwakte als X3, in twee andere bestanden

R1. **Een leesfout op `brains.json` of `proposals.json` geeft een lege lijst die daarna over het bestand heen wordt
opgeslagen** (`registry.load`, `loadProposals`). X3 loste dit op voor `shares.json`: zet het onleesbare bestand opzij
en sla in die run niet op als opzij zetten mislukt. Doe hier hetzelfde, liefst met dezelfde helper. Een bestand dat
er niet is, blijft een gewone lege start.

## S. Security-review

De oplossingen van ronde 5 (S1 tot en met S6) houden. Verder aangevallen en in orde: wat op de kaart staat is wat er
gaat (index en commit worden tegen de objecten gecontroleerd, er wordt gepusht op hash), een wissel tussen schrijven
en `git add` wordt gevangen, en na een mislukt bewaren blijft er geen eigen commit staan.

S1. **(middel) Inhoud waar de gebruiker akkoord op gaf, kan na een herstart verdwijnen zonder kopie**
(`sharing.ts:202-206`, `:310-316`, `:353`, `:419`). Na een herstart staat een voorstel dat op `sharing` of `waiting`
stond weer `open` (P34) en gedraagt het zich als een voorstel waar nog niemand naar keek. Vier wegen, elk nagespeeld:
het verloopt na 24 uur; de AI biedt in dezelfde chat iets nieuws aan en dat vervangt het; de laag wordt
losgekoppeld; het haalt bij het laden de controle niet meer (Z2). Bij een notitie die de AI schreef, is `shares.json`
vaak de enige kopie.

Besluit van de regie: één regel, op één plek. Het voorstel onthoudt in `shares.json` dat de gebruiker akkoord gaf.
Een voorstel met dat kenmerk verlaat de lijst nooit zonder kopie: verloopt het, wordt het vervangen, valt de laag
weg of haalt het de controle niet meer, dan gaat zijn versie eerst met `keep()` naar `Niet gedeeld/` (zonder werkmap
blijft het in `shares.json`, zoals `keep()` nu al doet) en eindigt het met een uitkomst die de gebruiker ziet. Wijst
de gebruiker het zelf af, dan is dat zijn keuze en komt er geen kopie. Verder blijft P34 zoals het is.

S2. **(middel) Een onzichtbaar kanaal via witruimte; de controle op geheimen gaat erlangs** (`trust.ts:157-160`,
`share.ts:284-295`). Doorgelaten worden: spaties en tabs aan het eind van een regel, en alle spaties die geen gewone
spatie zijn (U+00A0, U+2000 tot en met U+200A, U+202F, U+205F, U+3000). Op de kaart zijn ze niet van een gewone
spatie of van niets te onderscheiden (gemeten in headless Chrome). Proef: een verzonnen sleutel, als spaties en tabs
aan het eind van de regels van een gewoon verslag, kwam door voorstel en akkoord en was bij het team weer te lezen.

Besluit van de regie: de server weigert in regels die het voorstel toevoegt of wijzigt (a) witruimte aan het eind van
een regel en (b) elke spatie uit `\p{Zs}` die geen U+0020 is. Regels die het team precies zo al heeft, worden hierop
niet beoordeeld: daar gaat niets nieuws mee, en anders is een bestaande notitie met een harde spatie niet meer aan te
vullen. De melding zegt wat de AI moet doen (de witruimte weghalen, een gewone spatie gebruiken), zodat hij het
oplost en opnieuw aanbiedt. De titel krijgt dezelfde regel. Het commando `/delen` hoeft er niet voor te veranderen.

Wat blijft, als bekende grens (afwijkingen G74): een variatieteken na een emoji en een ZWJ tussen twee emoji's die
niets aan het beeld veranderen, en een combinerend teken na een letter dat een lettertype niet toont. Elk daarvan
draagt één bit per zichtbaar teken; een sleutel vraagt honderden emoji's in een notitie. Woordkeus kan altijd
iets coderen. Strengere regels raken gewone tekst (G70).

S3. **(laag) `previous` in `shares.json` is niet aan `base` gebonden** (`share.ts:407-410`, `sharing.ts:59-63` en
`:130-132`). Wie `shares.json` kan bewerken, laat de kaart een andere vergelijking tonen dan wat er gebeurt: in de
proef verdwenen drie regels van een collega terwijl de kaart één gewijzigd woord toonde.

Richting: eis bij het laden dat `previous` de inhoud is van het object `base` (de hash van de blob uitrekenen kan
zonder git), en laat een voorstel waarbij dat niet klopt wegvallen volgens de regel van S1.

S4. **(laag) De nieuwe naam in `_bewaard` kan botsen.** Hetzelfde als Z4; de proef liet zien dat er bij elk bijwerken
een halve kopie bijkomt. Los het daar op, en schrijf pas als alle namen bepaald en uniek zijn.

S5. **(laag) De patronen voor geheimen zijn met één teken te omzeilen** (`secrets.ts:17-29`). Door `\b` wordt een
sleutel met een `_` erachter of een letter ervoor niet gezien (`ghp_…_`, `keyAKIA…`), in pad en inhoud. De sleutel
staat dan wel zichtbaar op de kaart.

Richting: voor patronen met een vast voorvoegsel en een vaste lengte de woordgrens laten vallen. Meet eerst wat dat
doet met de andere aanroepers van `secrets.ts` en met gewone namen (Z7); wordt het daar te streng van, meld het dan
en laat het zoals het is.

S6. **(laag, naar fase 7) Letters die van rechts naar links lopen, keren de volgorde op de kaart om.** Het pad
`…/א/ב/ג.md` staat op de kaart als `…/ג/ב/א.md`. Dit is werk aan de kaart (elk deel van het pad en de titel in een
eigen `<bdi>`), geen werk aan de server; het staat in de afwijkingen (G73).

Niet opgepakt, wel vastgelegd (G74, G75): combinerende tekens na een letter, en een link
`obsidian://advanced-uri?…eval=` die een plug-in met een instelling en een klik vraagt.

Ter kennisgeving, gemeten met `cat-file`: naast de inhoud gaan mee de naam en het e-mailadres van wie klikte (als
auteur en committer), de tijd met de tijdzone van de computer, de titel en de vaste regel "Gedeeld via BonzaiWork".
Er gaat geen kenmerk van de chat mee en geen pad van de computer van de gebruiker.
