# Fase 5: bevindingen van de reviews op de oplosronde van de server (`347ef985b..40fcdab32`)

Drie reviews: een tweede security-review (nieuwe reviewer, eerst zelf aangevallen), een review op juistheid en een
principes-review. De punten C1 tot en met C10 van de eerste security-review houden, met de kanttekeningen hieronder.
Geen van de reviews vond een weg waarlangs iets zonder klik naar het team gaat.

Elke oplossing krijgt een test die de aanval of de volgorde naspeelt en eerst faalt.

## S. Security-review

S1. **(middel) Onzichtbare tekens buiten de klasse** (`trust.ts:147`, `HIDDEN_CHARACTER`; `share.ts:280`).
- U+200D (ZWJ) wordt in de inhoud overal doorgelaten, niet alleen binnen een emoji. Een sleutel met een ZWJ erin
  ziet er op de kaart heel uit maar de controle op geheimen ziet hem niet (proef: `ghp_…` met een ZWJ wordt
  gedeeld); met ZWJ wel of niet na een letter gaat ook een verborgen tekst mee.
- U+034F (CGJ), U+17B4/U+17B5 en U+16FE4 vallen niet onder de klasse en komen door in inhoud, titel en pad:
  `10 Projects/Alfa<U+034F>/Overleg.md` naast een bestaande map `10 Projects/Alfa/` wordt aangenomen, net als
  `harness<U+034F>/skills/x/SKILL.md`.
- VS16 na een cijfer en VS15 na © worden doorgelaten (`\p{Emoji}` omvat cijfers, `#`, `*` en ©).

Richting: weiger `\p{Default_Ignorable_Code_Point}` als geheel (plus wat de klasse al weigerde); sta ZWJ alleen toe
tussen twee `\p{Extended_Pictographic}` en VS15/VS16 alleen direct na `\p{Extended_Pictographic}`. Laat de controle
op geheimen ook lopen op de tekst zonder die tekens. Weiger in een pad daarnaast een combinerend teken zonder
zichtbaar effect. Tekens die op een ander teken lijken (een Cyrillische А) dicht je niet: dat is een bredere klasse
en staat als bekende grens in de afwijkingen.

S2. **(laag) Een sleutel in het pad wordt niet gezien** (`share.ts:320`: het pad gaat alleen door `secretInName`).
`notes/ghp_…(36).md` wordt gedeeld. Scan het pad ook als inhoud, bij voorstel en akkoord.

S3. **(laag) Een pad dat git als pathspec leest, zet de controle op genegeerde paden uit voor het hele voorstel**
(`sync.ts:1299`, `teamPaths`): voor `:(glob)…` en `:!x.md` geeft `check-ignore` exit 128 en die wordt genegeerd, dus
de lijst van genegeerde paden is dan leeg voor alle paden. Heeft het team een bestand `:!x.md` (de uitzondering voor
een bestaand pad), dan komt een notitie op een genegeerd pad door het voorstel; het akkoord faalt daarna veilig.
Behandel elke uitkomst behalve 0 en 1 als onleesbaar en weiger; zet `./` voor elk pad dat naar `check-ignore` gaat
(gemeten: `./:!x.md` geeft geen fout, `./geheim/b.md` wordt als genegeerd gemeld).

S4. **(laag; binnen de bekende grens van wie het bewaarbestand kan schrijven, maar onnodig groot) `shares.json`
wordt bij het laden niet opnieuw gecontroleerd.**
- (a) `state: "sharing"` met `sent: [<de stand van het team>]` geeft na een herstart "gedeeld" terwijl er niets
  ging. Zie het besluit bij X4.
- (b) Een titel met U+202E en een extra regel `Co-authored-by: …` gaat na de klik letterlijk in de commit: bij het
  akkoord wordt de titel alleen op geheimen gescand.
- (c) Een notitiepad `../../../.opencode/plugins/x.md`: het akkoord faalt, waarna de eigen versie geschreven wordt
  in `<werkmap>/../.opencode/plugins/x.md`, buiten de werkmap (`plain-fs.ts:125`, `writeNewFileIn` laat `..` toe).

Richting: bij het laden draait op elk voorstel dezelfde controle als bij het voorstel (titel en notities, één
bron); wat niet slaagt, valt weg (met een logregel). `writeNewFileIn` laat alleen gewone delen toe (geen `..`, geen
leeg deel, geen absoluut pad), ook voor zijn andere aanroepers.

S5. **(vermoeden, laag) `meta-bind-button` met `inlineJS`** wordt niet herkend door `runsInObsidian`. Neem het op in
de ene lijst, of zeg in de README dat het buiten de grens valt (het vraagt bij de collega een klik en een
instelling).

S6. **(te meten)** `keepShared` kopieert gewijzigde paden uit de kloon letterlijk naar
`<werkmap>/_bewaard/<stempel>/`, ook een `AGENTS.md` of iets onder `.opencode/`. Meet met de probe en beide engines
of een engine zo'n bestand daar als instructie, skill of commando laadt wanneer de AI in die map leest. Laadt hij
het, los het dan op zoals de contextlaag dat doet (niets wat een engine leest komt als zodanig in de werkmap);
laadt hij het niet, meld de meting.

## X. Review op juistheid

X1. **Een eigen commit kan in de kloon blijven staan** (`sync.ts:1522-1533`, `backTo`; aangeroepen op `:1386` en
`:1400`). De verzending wordt geweigerd, de gebruiker wijzigde intussen iets in `_gedeeld`, en `keepShared` mislukt
(geen werkmap, of te veel): `backTo` geeft `false` vóór het terugzetten, HEAD blijft onze commit, en elk volgend
versturen faalt op `before !== remoteRef`. Eis: na elke weg terug staat er geen eigen commit meer in de kloon, ook
als het bewaren mislukt; wat de gebruiker wijzigde blijft dan in de kloon zelf staan (niet weggegooid), zoals vóór
de verzending.

X2. **`reconcile` gooit open voorstellen weg als de lijst van werkmappen er één keer één mist**
(`server-hooks.ts:800-807`): `layerGone` wordt aangeroepen ook als het record in het register nog bestaat; bij de
start draait `reconcile()` vóór het herstellen. Roep `layerGone` alleen aan als het record echt weg is, zoals de
route voor ontkoppelen doet. En de lus van `reconcile` wacht niet een minuut op een lopende verzending.

X3. **`load()` slaat altijd op, ook als lezen of ontleden mislukte** (`sharing.ts:257-273`): een leesfout of
afgekapte JSON geeft een lege lijst die over `shares.json` heen geschreven wordt; een mislukt voorstel waarvan de
eigen versie alleen daar stond, is dan weg. Niet opslaan na een mislukte lezing; zet het onleesbare bestand opzij.

X4. **Een voorstel kan op "bezig" blijven hangen** (`sharing.ts:270-292`, `server-hooks.ts:1409`): `load` zet een
voorstel met een verstuurde commit op `sharing`; alleen `restore()` haalt het daar weer af, en een fout daarin wordt
alleen gelogd. **Besluit van de regie** (ook de principes-review vroeg dit, en het lost S4a op): na een herstart
gaat alles wat onderweg was (`sharing`, `waiting`) meteen op `open`; er is geen controle bij de start (`restore`,
`landed` en de tijdelijke toestand vervallen). De verstuurde commits (`sent`) staan alleen in het geheugen, niet in
`shares.json`: binnen één looptijd herkent `sendToTeam` daarmee een verzending die over tijd ging. Na een herstart
klikt de gebruiker opnieuw; staat de inhoud dan al bij het team, dan is de uitkomst `shared` omdat er niets te
schrijven valt. Toets dat ook voor een aanvulling (`appends`) waarvan de regel al bij het team staat, alleen en met
een regel van een collega erna: de regel mag er niet twee keer komen. Pas het contract en de README aan.

X5. (ter kennisgeving, geen werk) De controle of een eerder verstuurde commit bij het team staat, kijkt alleen of
hij in de geschiedenis voorkomt; draaide het team hem later terug, dan is de uitkomst toch "gedeeld". Dat klopt: hij
is gedeeld geweest.

X6. **Verkeerde zin bij een onzichtbaar teken** (`sharing.ts:89`, `teamHidden`): bij een notitie die de hele tekst
vervangt, krijgt de AI "het team moet het teken weghalen" zodra er ergens in de tekst van het team zo'n teken staat,
ook als het teken in zijn eigen inhoud zit. De zin over het team alleen als het teken niet in de eigen tekst zit.

X7. (besluit van de regie, geen werk) De klasse van onzichtbare tekens raakt ook gewone tekst: variatietekens bij
Chinese en Japanse tekens en het lege brailleteken. Blijft zo; staat als bekende beperking in de afwijkingen.

X8. **Hoofdletters bij de overgeslagen mappen** (`packages/bonzaiwork-today/src/scan.ts:38`):
`kept.includes(entry.name)` let op hoofdletters; `niet gedeeld` of `_Bewaard` wordt dus toch gescand. Vergelijk
zoals `skip` en `pathKey` dat doen.

X9. (klein) Een eenmalige weigering van de verzending logt "brain sync stopped" terwijl de laag gewoon doorgaat
(`sync.ts:1385`).

## A. Principes-review

### Moet

A1. `path.name_too_long` in `messages.ts:143` noemt het getal 80 hard in de zin; het getal is
`PROJECT_FOLDER_NAME_MAX` in `packages/bonzaiwork-policy/src/project-folder-name.ts:6`. Geef het mee, zoals bij de
andere grenzen.

### Kan (neem mee wat eenvoudig is; zeg per punt wat je deed)

A2. Vervalt met X4 (`restore`, `landed`, `unsure`).
A3. `propose` (`sharing.ts`): `notesProblems` draait twee keer over alle regels; de eerste pas doet alsof elk pad
bestaat (`existing: true`) en filtert `hidden_characters` weg. Laat de eerste pas alleen nagaan wat moet kloppen
voordat een pad naar git gaat (de hele padregel voor een nieuw pad, zie ook S3), en de tweede de rest op de tekst
zoals die gaat.
A4. De regel "staat het onzichtbare teken in de tekst van het team, wijs dan naar die regel" staat op twee plekken
(`sharing.ts` `noteSentence`, `sync.ts` `planNotes`). Laat `notesProblems` het zelf zeggen (zie X6).
A5. `LOCAL_CAUSES` in `sync.ts` is met de hand de helft van `ErrorCause`.
A6. `sync.ts:1049` en `connectionProblem()` (`:1428`) doen twee keer dezelfde omzetting van een oorzaak naar een
`ShareProblem`.
A7. `sendToTeam` scant de titel opnieuw op geheimen (`sync.ts:1004`) terwijl de titel bevroren is. Blijft staan als
bewuste uitzondering (de eerste security-review vroeg voorstel én akkoord); met S4 loopt bij het laden toch de hele
controle. Geen werk.
A8. `SharingHost.writeFile?` ("Tests only") is een naad in het type met alleen een test als aanroeper; laat het
schrijven in de test mislukken via het bestandssysteem als dat eenvoudig kan.
