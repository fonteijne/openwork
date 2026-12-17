# @bonzaiwork/brains

Breinen: git-repo's die BonzaiWork bijwerkt, en waar de gebruiker alleen op verzoek iets mee deelt. Het model is
**delen op verzoek**: het persoonlijke brein ("Mijn agent") is verplicht, elk project is een werkmap daarin, het brein
van het team is een aparte kopie die alleen ontvangt (in de app "teamkennis"), en naar het team gaat alleen wat de
gebruiker met `/delen` kiest en op een kaart goedkeurt; de server schrijft, legt vast en verstuurt, de AI doet geen
git. Het ontwerp staat in
[`docs/bonzaiwork/to-do/delen-op-verzoek.md`](../../docs/bonzaiwork/to-do/delen-op-verzoek.md) (§3a het model,
§9 de besluiten) en wat anders liep in
[`delen-op-verzoek-afwijkingen.md`](../../docs/bonzaiwork/to-do/delen-op-verzoek-afwijkingen.md); het waarom en de
architectuur in de kennisbank ([Het projectmodel](../../docs/bonzaiwork/kennisbank/knowledge/architectuur/projectmodel.md),
[Delen met het team](../../docs/bonzaiwork/kennisbank/knowledge/architectuur/delen.md)). Routes en vormen: het
[frontend-contract](../../docs/bonzaiwork/frontend-contract.md), §7.5. Het oude ontwerp
([`project-breinen-plan.md`](../../docs/bonzaiwork/project-breinen-plan.md), metingen in
[`project-breinen-fase0.md`](../../docs/bonzaiwork/project-breinen-fase0.md)) geldt nog voor git, ssh en de
controles; wat het over vastleggen en versturen na elke beurt van een projectbrein zegt, is vervangen.

Twee soorten (`BrainKind`):

- **Het persoonlijke brein** (`personal`, "Mijn agent"): verplicht, het ontstaat bij de eerste start en kan niet
  losgekoppeld worden. Elke beurt wordt erin vastgelegd onder de titel van de chat, ook die in een project; met een eigen, private repository deelt het dat vanzelf, met conflicten, offline en de geheimencontrole.
  Wat het deelt en wat het uit die repository aanneemt, volgt één regel op het pad (`personalRefuses` in
  `src/trust.ts`; fase 4, ronde 5): tussen de apparaten gaan alleen notities heen en weer. Geweigerd, op elke diepte,
  zonder op hoofdletters te letten en voor een map van de engine ook als korte Windows-naam (`OPENCO~1`; een gewone
  map als `Git~1` of `Obsidi~1` gaat gewoon mee): wat geen gewoon bestand is (een link,
  een verwijzing naar een andere repository), wat geen Markdown is (dus ook `opencode.json(c)`, `.mcp.json`,
  `.gitattributes`, `.gitignore` en scripts), alles in een map `.opencode`, `.claude` of `.agents`, alles in een map
  die nooit gedeeld wordt (`.obsidian`, `.trash`, `.logseq`, `.git`, `_bewaard` in de wortel, `_gedeeld` en
  `_bewaard` in een werkmap) en `_tools/` in de wortel. Bij het delen beslist de regel als laatste: wat git klaarzet
  en de regel weigert, gaat er weer uit (de uitsluitingen van git houden de mappen van de engine alleen grof buiten,
  zodat git ze niet bij elke beurt doorloopt). Alleen de regels van BonzaiWork tellen: een `.gitignore` op welke
  diepte ook (van de gebruiker, de AI of de repository) weegt voor git zwaarder dan `.git/info/exclude`, en wordt
  bij het zoeken naar nieuwe notities niet gelezen (`--exclude-from`), zodat hij geen map die nooit gedeeld wordt
  kan terughalen en geen notitie kan tegenhouden; het algemene uitsluitbestand van git weegt lichter, en elke naam heeft
  in `.git/info/exclude` al een regel. Een bestand in een map van de engine dat een oudere versie al deelde,
  gaat vanaf nu uit de geschiedenis en blijft op schijf zoals het is; een gedeelde notitie die hier een link wordt,
  houdt haar gedeelde versie. Komt er iets binnen wat de regel weigert (vóór elke vorm van samenvoegen, ook bij het
  eerste ophalen, `attachRemote`, "Laat de AI het samenvoegen" en "Bewaar mijn versie apart"), dan wordt er niets
  samengevoegd en zegt de fout welk pad het is (`SYNC_MESSAGES.incomingRefused`). Net zo voor een bestand dat
  groter is dan wat het brein zelf deelt (`sizeLimitBytes`, 10 MB; `SYNC_MESSAGES.incomingTooLarge`), geteld naar de
  omvang die git van elk object kent, zonder de inhoud te lezen. De controle kijkt naar de stand
  die binnenkomt én naar elke commit onderweg, tegen elk van zijn ouders (ook een samenvoeging aan de andere kant):
  wat de regel weigert, komt ook niet voor één commit in de geschiedenis. Weghalen is dan niet genoeg; de privérepo
  moet terug naar een stand van ervoor. Duizend commits kosten zo een paar honderd milliseconden. Er komt ook niets
  binnen op een plek waar hier iets staat dat git negeert en dat niet in de geschiedenis staat (een bestand waar een
  map komt: git zou het zonder vragen overschrijven; `SYNC_MESSAGES.incomingOverLocal`). "Zet deze notitie
  terug" en "Draai deze beurt terug" werken alleen op een beurt van de eigen geschiedenis, met een pad dat geen
  patroon is en in zijn gewone vorm staat (geen `./`, lege delen, `..` of `/` voor- of achteraan; `normalPath`), en zetten niets op schijf wat de regel weigert (een beurt die zoiets veranderde, wordt niet
  teruggedraaid); wat de AI bij "Laat de AI het samenvoegen" maakt, gaat door dezelfde regel voor het wordt
  vastgelegd.
  Bijwerken wijzigt of verwijdert nooit een bestand dat buiten de geschiedenis staat: speelt het de eigen, nog niet
  verstuurde beurten opnieuw af, dan worden vooraf de bytes (of het doel van een link) bewaard van elk pad dat die
  beurten raken en dat nu op schijf staat zonder gevolgd te worden (een skill
  die een oudere versie deelde), en na afloop, gelukt of mislukt, precies zo teruggezet.
  Eigen skills en commando's blijven zo op het apparaat waar ze gemaakt zijn, en werken daar gewoon.
- **De gedeelde laag van een project** (`project`): een kloon van het teambrein in de eigen map van de app,
  `<state>/shared/<workspace-id>/`, die alleen ontvangt. Hij wordt bijgewerkt (ophalen en de stand van het team
  overnemen), nooit vastgelegd en nooit verstuurd. Alles wat het team vastlegde staat erin (geen sparse-checkout, geen
  stap om iets toe te staan); een link uit de repository komt er als klein tekstbestand in (`core.symlinks=false`,
  bij het ophalen gezet en bewaakt met de rest van `.git/config`: weg buiten BonzaiWork om stopt de laag tot "Herstellen"). Een wijziging, een nieuw bestand dat het team
  ook toevoegt of een commit die er buiten BonzaiWork om in kwam, gaat bij het bijwerken terug naar de stand van het
  team, maar eerst staat er een kopie in de werkmap van het project, `<werkmap>/_bewaard/<tijd>/<pad>` (een eerdere
  kopie wordt nooit overschreven: dan `<tijd>-2`); een nieuw bestand dat het team niet heeft, wordt daarna ook uit de
  kloon gehaald (`git clean`, alleen wat bewaard is), zodat de kloon voor git precies de stand van het team is.
  Lezen en schrijven volgen geen link. Kan de kopie niet geschreven worden (geen werkmap, of iets anders dat
  `_bewaard` heet), of is het meer dan `SHARED_KEEP_LIMITS` (100 bestanden, 10 MB in één keer), dan gaat de kloon
  niet terug, wordt er niets weggehaald en krijgt de laag een fout die het zegt; net zo voor een bestand met een naam
  die niet veilig te bewaren is (een `\` of een stuurteken): er wordt alleen weggehaald wat bewaard is. Een `.gitattributes` van het team
  laat een bestand niet blijvend gewijzigd lijken: `.git/info/attributes` zet alle omzettingen uit (`-text -crlf -eol
  -ident -filter -working-tree-encoding`), bij het ophalen geschreven en bewaakt als `.git/config`. Wat direct na het
  terugzetten toch nog gewijzigd heet (twee namen die op macOS of Windows één bestand zijn), wordt niet bij elke beurt
  opnieuw bewaard zolang het zo blijft. `_bewaard` in een werkmap blijft buiten
  de geschiedenis van het persoonlijke brein. "Herstellen" doet hetzelfde en neemt na een herschreven geschiedenis de stand van het team over. De enige uitzondering op "nooit
  verstuurd" is wat de gebruiker deelt: een deelkaart waarop hij "Delen" klikt (zie "Delen" hieronder), en het
  inrichten van een lege repository met het sjabloon; allebei langs dezelfde weg (`pushToTeam`).

Een project is een werkmap in het persoonlijke brein, `<Mijn agent>/10 Projects/<map>/`, met een hub
(`<map>/<map>.md`) en een regel in `_system/Index.md`. Een beurt in een werkmap komt in de geschiedenis van het
persoonlijke brein. De koppeling tussen werkmap en gedeelde laag staat alleen in `brains.json`: het record met het
workspace-id van de werkmap als `id` en de kloon als `path`.

**De contextlaag** (delen-op-verzoek fase 4, `src/context-layer.ts`): de werkmap van een project met een gedeelde
laag heeft `_gedeeld`, een link naar de kloon (op Windows een junction). Een chat in de werkmap leest de laag daar als
gewone bestanden. In het config-bestand dat upstream voor de werkmap kiest (het eerste van `opencode.jsonc`,
`opencode.json`, `.opencode/opencode.jsonc`, `.opencode/opencode.json`, anders `opencode.jsonc`) zet de server alleen
`instructions` (`_gedeeld/AGENTS.md`), `skills` en `commands`, met `jsonc-parser`: commentaar, werkmodus,
verbindingen en plugins blijven staan, net als eigen regels in `instructions` en `skills`; `commands` is van de
server. De server raakt alleen zijn eigen regels aan, in de tekst zelf: koppelen en weer weghalen geeft een bestaand
bestand byte voor byte terug, en een bestand dat de server zelf maakte gaat weer weg als er niets anders in staat
(wat de server toevoegde, staat in `<state>/context/<workspace-id>/config.json`). Alleen wat uit tekst bestaat komt erin: een skill met alleen Markdown zonder shell-aanroep, zonder links, binnen
de grenzen (`CONTEXT_LAYER_LIMITS`) en zonder andere `name:` in de kop dan zijn map; een commando zonder shell-aanroep,
zonder `@`-verwijzing naar een bestand of agent en zonder `{env:…}` of `{file:…}` (die vult de engine in bij het laden
van de config); hoogstens 50 skills en 50 commando's; en geen naam van een skill of commando van de app of van Mijn
agent. Een shell-aanroep telt zoals de engine hem ziet nadat hij `$1..$N` en `$ARGUMENTS` invulde (`commandRunsShell`
in `src/trust.ts`). Agents, plugins en de config van het team worden nooit gekoppeld. De server trekt de werkmap gelijk
na het toevoegen van de laag, bij het starten, vóór een beurt, periodiek, vóór `brein_lezen` en na "Herstellen".
Weghalen gaat eerst: de link met `unlink` (nooit recursief), dan de kloon. Staat er op de plek van `_gedeeld` iets
van de gebruiker, of is de config geen geldige JSONC, dan raakt de server het niet aan. Schrijven in `_gedeeld` en
in een `opencode.json*` is voor de AI dicht, net als lezen in de laag van een ander project (`*/_gedeeld/*`), de lijst
van een `_gedeeld` vanuit Mijn agent (`*/_gedeeld`) en zoeken erin vanuit een werkmap ernaast (`external_directory`);
`_gedeeld` blijft buiten de geschiedenis van het persoonlijke brein. Wat in de kloon code kan draaien (plugins,
agents, `opencode.json` met MCP-servers, commando's met shell, `_tools/`) laadt dus nergens: de werkmap ziet de kloon
alleen via `_gedeeld`, en de engine kijkt niet in `_gedeeld/.opencode/`.

Een skill van het team leest de engine nooit uit de kloon (ronde 3): de engine leest de kop van een `SKILL.md` met
gray-matter, dat een kop die met `---js` begint als code uitvoert. Een skill die door de regel komt, zet de server als
kopie in `<state>/context/<workspace-id>/skills/<naam>/`, met precies de bytes die gecontroleerd zijn (elk bestand één
keer gelezen, zonder een link te volgen) en een kop die de server zelf schrijft (`name` en `description`, als één
regel tussen aanhalingstekens); `skills` in de config wijst naar die kopie. Wat het team daarna in de kloon zet,
bereikt de engine pas na de volgende controle. Eerst komen de kopieën, dan de config, dan gaan de kopieën die niet
meer horen: halverwege stoppen laat de engine een eerder goedgekeurde kopie of niets. De regel weigert ook een
bestand met een BOM, een eerste regel die met `---` begint maar niet precies `---` is, een kop die niet op een regel
`---` eindigt, een tweede `SKILL.md` in een skill en een `description` die geen tekst is (reden `head`). Engine v1
biedt elke skill ook als commando aan (`/naam`, met de tekst van de skill als sjabloon): daarom gaat elk
Markdown-bestand van een skill, de kop meegerekend, door dezelfde controle als een commando (`othersText` in
`src/trust.ts`: geen shell-aanroep, geen `@`-verwijzing, geen `{file:…}` of `{env:…}`; ronde 4, S3). Schrijven in
de hele map van de app (`<state>/`, met de kopieën, de klonen, `shares.json` en `brains.json`) is voor de AI dicht
(één `edit`-deny, fase 5 R12); lezen kan zonder regel, zodat de bijlagen van een skill leesbaar zijn.

**Delen** (delen-op-verzoek fase 5, `src/share.ts`, `src/sharing.ts`, `BrainSync.sendToTeam`). Naar het team gaat
alleen wat de gebruiker op een kaart goedkeurt; de AI doet geen git en kan zelf geen akkoord geven. De AI biedt het aan
met `brein_delen`; het doel is altijd de gedeelde laag van het project van de chat die aanroept, en welke chat dat is
zegt de engine (`_meta`), nooit een argument (engine v1 stuurt het niet mee: daar weigert het hulpmiddel, gemeten met
`scripts/bonzaiwork/spikes/brains/mcp-session-probe.mjs`). De vorm van het voorstel, `version`, de regeleinden, de
routes, de codes en hoe lang iets bewaard blijft, staan in het contract met de app
(`docs/bonzaiwork/frontend-contract.md`, "Delen"); hier wat de server doet en waarom.

- **Eén controle, twee momenten.** `notesProblems` (`src/share.ts`) is de ene plek voor de regels van de notities: de
  padregel (`sharedPathRefusal`), de grenzen (`SHARE_LIMITS`), onzichtbare tekens (`HIDDEN_CHARACTER` in
  `src/trust.ts`, de klasse die de contextlaag ook gebruikt: alles wat Unicode als onzichtbaar te negeren telt, en
  U+200D alleen tussen twee emoji), witruimte die de kaart niet laat zien (spaties of tabs aan het eind van een regel en
  elke spatie uit `\p{Zs}` behalve U+0020, alleen in regels die het team niet precies zo al heeft), geheimen (in de
  tekst en in een nieuw pad, ook zonder wat niets toont), code voor Obsidian, twee schrijfwijzen van één
  map of notitie binnen het voorstel, en het totaal. Hij draait bij het voorstel (nog eens op de tekst met de
  regeleinden van het team) en bij het akkoord in `planNotes` op wat echt geschreven wordt, ook het samenvoegsel. De
  titel komt in de geschiedenis van het team en wordt ook op geheimen, op die witruimte en op twee spaties achter
  elkaar gescand.
- **De padregel** is de regel van het persoonlijke brein, plus: geen verborgen namen, geen `AGENTS.md`/`CLAUDE.md`/
  `CONTEXT.md` op welke diepte ook, niets in `HARNESS/`, `_bewaard` of `_gedeeld`, in `_system/` alleen `Index.md`. Een
  nieuwe naam moet zijn zoals `projectFolderName` hem laat (`folderNameProblem` zegt welke regel faalt), geen `git~1`,
  en het pad hoogstens 200 UTF-8-bytes. Een pad dat precies zo bij het team staat, mag bijgewerkt worden ook als zijn
  naam dat niet is (NFD, een dubbele spatie) of als de naam op een sleutel lijkt: een collega heeft hem al. Een notitie
  van het team die geen geldige UTF-8 is, wordt niet aangevuld of vervangen: als tekst gelezen zou hij andere bytes
  krijgen.
- **Code voor Obsidian** (`runsInObsidian`, één lijst): een codeblok `dataviewjs`, `js-engine`, `meta-bind-js-view` of
  `meta-bind-button` (een knop die bij een klik code uit de notitie of een commando draait), wat er ook voor de fence
  staat; inline `$=`; Templater `<% %>`. De grens: plug-ins die alleen een bestand uitvoeren dat er al staat
  (CustomJS), want delen zet alleen Markdown. In een samenvoegsel telt alleen wat het samenvoegen nieuw maakt.
- **Wat op de kaart staat, gaat.** Het voorstel staat bevroren in het geheugen (`shares.json` is de bewaring, op
  volgorde geschreven, alleen bij de start gelezen; wat dan nog kan gaan, gaat opnieuw door de controle van het
  voorstel, en `previous` moet de tekst van het object `base` zijn). Het akkoord schrijft uit het geheugen: bijwerken, nagaan dat de
  kloon schoon is, alles opnieuw controleren, schrijven zonder een link te volgen, precies die paden vastleggen, elk
  object in de index en de commit vergelijken met de tekst in het geheugen, en die commit bij zijn hash versturen,
  nooit met force. Wijzigde een collega een notitie intussen, dan gaat niets (alles of niets), behalve bij `taken.md`,
  een hub en `_system/Index.md`: daar blijven beide toevoegingen (`git merge-file --union` op objecten).
- **Nooit iets kwijt, niets van ons in de kloon.** Bij elke uitkomst behalve `shared` staat de kloon weer op de stand
  van het team; wat de gebruiker er intussen via `_gedeeld` wijzigde, gaat eerst naar `<werkmap>/_bewaard/` (een naam
  die een engine als instructie laadt, zoals `AGENTS.md`, daar als `AGENTS (bewaard).md`: beide engines laden hem
  anders zodra de AI daar leest, gemeten met `kept-copy-probe.mjs`; is die naam in de kopie al bezet, door een bestand
  of een map, dan met een nummer, `AGENTS (bewaard 2).md`; een kopie wordt heel geschreven of niet), en de
  eigen versies van een voorstel dat niet ging naar `<werkmap>/Niet gedeeld/<stempel>/`, met dezelfde namen als in
  `_bewaard` (een notitie met een deel dat met een punt begint, blijft daar weg), vastgelegd in het persoonlijke
  brein. Een fout die niemand verwachtte zet de kloon ook terug; een geweigerde verzending houdt de laag niet vast.
  Eén uitzondering: stopt de server hard midden in het versturen, dan blijft de commit van het voorstel in de kloon
  staan. Bij de eerste keer bijwerken na de herstart gaat de kloon terug naar de stand van het team en staat die
  tekst als kopie in `_bewaard/`; het voorstel staat weer open. Er gaat niets verloren.
- **Wat de gebruiker goedkeurde, gaat nooit zonder kopie.** Een voorstel onthoudt in `shares.json` dat de gebruiker
  op "Delen" klikte (`approved`). Er is één plek waar een voorstel de lijst verlaat (`retire` in `src/sharing.ts`):
  verloopt het, vervangt een nieuw voorstel van de chat het, gaat de laag weg of haalt het bij de start de controle
  niet meer, dan gaat een goedgekeurd voorstel eerst naar `Niet gedeeld/` (zonder werkmap blijft het in `shares.json`)
  en eindigt het als `failed` met een uitkomst die de gebruiker ziet. Zonder akkoord valt het weg; wijst de gebruiker
  het zelf af, dan komt er geen kopie.
- **Later versturen.** Zonder verbinding wacht een voorstel en gaat het na het eerstvolgende geslaagde bijwerken van
  de laag, met de naam en het e-mailadres van de klik. Na een herstart verstuurt de server niets zonder een nieuwe klik:
  wat wachtte of bezig was, staat weer open, zonder controle bij de start. Elke commit wordt vóór het versturen in het
  geheugen bij het voorstel onthouden (niet in `shares.json`); staat hij bij een nieuwe poging in dezelfde looptijd al
  bij het team, dan is het gedeeld. Na een herstart klikt de gebruiker opnieuw; staat de inhoud dan al bij het team,
  dan valt er niets te schrijven en is het gedeeld.
- **De bestanden van de server** (`shares.json`, `brains.json`, `proposals.json`) worden bij de start met
  `readKeptJson` (`src/plain-fs.ts`) gelezen: een bestand dat er niet is, is een lege start; een met kapotte inhoud
  gaat opzij als `<naam>.onleesbaar-<stempel>` en wordt nooit met een lege lijst overschreven; lukt opzij zetten niet,
  of lukt het lezen zelf niet, dan blijft het staan en wordt het in die looptijd niet geschreven. Houdt `shares.json`
  een voorstel dat deze versie niet kan lezen, dan gaat het bestand zo eerst opzij en gaat de rest door.
- Weghalen van de laag wacht op wat er in zijn rij loopt. Verdwijnt de werkmap buiten de route om, dan stopt de laag
  ook pas na zijn rij (zonder de andere breinen op te houden, en hij start niet opnieuw voor die klaar is), maar zolang
  de laag geregistreerd is, blijven open en wachtende voorstellen staan; een klik op "Delen" in die tijd laat het
  voorstel wachten tot de laag terug is, zoals zonder verbinding. Terwijl de route een laag loskoppelt, start
  `reconcile` hem niet opnieuw. De shell
  blijft de grens: een AI met de shell kan het token van de host lezen (een vangrail, geen slot).

**Acties zonder kaart** (delen-op-verzoek fase 6, `src/team-action.ts`, `src/team-history.ts`). Een taak van het team
afvinken of weer openzetten, een eigen taak delen en een notitie in de gedeelde laag terugzetten gaan zonder kaart naar
het team, langs één ingang: `shareToTeam`. De aanroeper noemt alleen de soort actie, het pad en `apply`, servercode die
de nieuwe tekst maakt uit de tekst van het team; er gaat nooit tekst uit een verzoek naar het team.

- **Dezelfde regels, geen tweede set.** Eerst alleen-lezen, de auteur (`registry.author`; zonder auteur gaat er niets),
  de laag, bijwerken; dan `teamBase`, de padregel (`sharedPathRefusal`), `apply`, `notesProblems` op wat geschreven zou
  worden, en `sendToTeam` met precies die ene notitie. Een vakje in een bestand dat de padregel weigert, kan dus niet
  afgevinkt worden.
- **Alleen wat de actie verandert** (`CheckedNote.scope`). Bij afvinken en delen toetst `notesProblems` alleen de regels
  die de actie toevoegt of wijzigt; een regel waarvan alleen het vakje verandert, is een regel van het team. Wat het team
  elders in het bestand heeft (een spatie aan het eind, code voor Obsidian, iets wat op een sleutel lijkt) houdt de
  actie niet tegen. Een eigen onzichtbaar teken of witruimte die de kaart niet toont, geeft `hidden_characters` met de
  regel; code voor Obsidian geeft `content` (`refused_content`). Bij terugzetten gelden de regels voor de hele oude
  versie, behalve witruimte aan het eind van een regel: die tekst had het team zelf zo.
- **Nooit samenvoegen.** Een actie stuurt het bestand als gewone wijziging (`appends: false`, ook voor `taken.md`).
  Wijzigde het team het bestand intussen, dan leest de server opnieuw en past hij `apply` opnieuw toe, hooguit drie keer
  (`TEAM_ACTION_ATTEMPTS`); daarna is de uitkomst `changed`. Zo komt een regel nooit dubbel in het bestand. Het
  samenvoegen van aanvullingen blijft alleen voor een deelvoorstel met kaart.
- **De commit** heeft een vaste titel per soort actie (`TEAM_ACTION_TITLES` uit `@bonzaiwork/policy`, ook voor de
  demo van de app: "Taak afgevinkt", "Taak weer open", "Taak
  gedeeld", "Notitie teruggezet"), nooit de tekst van de taak of de notitie.
- **Geen wachtrij.** Zonder verbinding is de uitkomst `offline` en staat de kloon weer op de stand van het team; er komt
  niets in de lijst van deelvoorstellen en niets in `Niet gedeeld/`. Is de verzending toch aangekomen, dan ziet de
  gebruiker dat na het volgende bijwerken.
- **Twee geschiedenissen.** `GET /:workspaceId/history?layer=own|shared`: voor een project is `own` de geschiedenis van
  het persoonlijke brein onder zijn werkmap (`BrainSync.history(limit, under)`), `shared` (de standaard) die van de
  kloon. Per regel zegt `mine` of de commit van de gebruiker is, vergeleken op e-mailadres zonder hoofdletters; het
  adres zelf gaat niet naar de app.
- **Terugzetten in de gedeelde laag** (`POST /:workspaceId/shared/restore`, `{commit, path, seen}`): één notitie terug
  naar haar versie van vóór `commit`, uit de geschiedenis van het team (`BrainSync.teamVersion`). Kwam er na `seen` (de
  bovenste regel die de app toonde) iets bij voor die notitie, of pusht een collega na de controle, dan gaat er niets
  (`note_changed`). `commit` moet één ouder hebben en deze notitie veranderd hebben, anders `commit_not_found`; staat
  de notitie al zo, dan `nothing_to_restore`. Een hele wijziging terugdraaien of een notitie weghalen kan niet. Terugzetten in het persoonlijke
  brein (`POST /:workspaceId/restore`) blijft zoals het was.
- **Vandaag** krijgt de projecten (`todayAccess.projects`: elke werkmap direct in `10 Projects/` van het persoonlijke
  brein, met of zonder laag), het project van een chat (`projectOfSession`, van de engine) en `share`, dat
  `shareToTeam` is.

| Bestand | Wat |
|---|---|
| `src/team-action.ts`, `src/team-history.ts` | Acties zonder kaart: `shareToTeam` (de ene ingang naar het team zonder kaart) en de foutcodes van een actie voor een route (`teamActionError`); de twee geschiedenissen met `mine`, terugzetten in de gedeelde laag en de projecten voor Vandaag |
| `src/git.ts` | Elke git-aanroep: opgebouwde omgeving, geen config van de gebruiker, `-c`-opties vóór de repo-config (geen hooks, fsmonitor, signing, LFS), alleen SSH (`file://` alleen in tests). Gebruikt de meegeleverde dugite-native-git als `gitDirectory` is gezet, anders git van het `PATH` |
| `src/remote.ts` | Browserlinks en `git@`/`ssh://` naar de SSH-vorm |
| `src/ssh.ts` | Systeem-ssh met `BatchMode`, meegeleverde host-sleutels van GitHub en GitLab, vingerafdruk van een onbekende host, foutherkenning, "Verbinding testen" (herkent een vergrendelde sleutel) |
| `src/messages.ts` | Nederlandse meldingen voor `BrainStatus.error` en voor `error` van een mislukte ophaal-job (`fetchProblemMessage`); die over de gedeelde laag die de demo ook geeft, komen uit `@bonzaiwork/policy` (`SHARED_LAYER_MESSAGES`). Fouten van de routes zijn alleen een code: de app heeft de zin (`copy.ts`) |
| `src/secrets.ts` | Geheimenscan vóór elke commit |
| `src/trust.ts` | Wat buiten de geschiedenis van een brein blijft (`PERSONAL_LOCAL_EXCLUDES`, `LOCAL_EXCLUDES`), `unsafePath`, de regel van het persoonlijke brein voor wat het deelt en aanneemt (`personalRefuses`), hoe de engine een kop leest (`frontmatter`), en wanneer tekst van het team meer doet dan tekst zijn (`othersText`, met `commandRunsShell`, `commandReferences`, `configVariable`) |
| `src/okf.ts` | OKF v0.2: conformiteit, `generated`, `index.md` per map, `log.md`, `references/` onveranderlijk. De breinen gebruiken hem niet meer; de kennisbank van deze repository wel (`scripts/bonzaiwork/kennisbank.ts`, `kennisbank-hook.ts`) |
| `src/template.ts`, `templates/project-brain/` | Een nieuw teambrein (een lege repository die als gedeelde laag wordt opgehaald): het PARACODE-sjabloon, bestand voor bestand (ook `.gitkeep`, `.gitignore`, `.gitlab-ci.yml` en het Python-controlescript, die de eerste commit expliciet meeneemt). Zie "Projectbrein-sjabloon" hieronder |
| `src/template.ts`, `templates/personal-brain/` | Een nieuw persoonlijk brein (de hoofdagent, "Mijn agent"): het sjabloon uit fonteijne/bonzaiwork-brain, bestand voor bestand. Zie "Persoonlijk-brein-sjabloon" hieronder |
| `src/template-files.ts` | Alle bestanden onder `templates/` als tekst, gegenereerd met `bun scripts/template-manifest.ts`. Skills en commando's horen niet in een sjabloon: die komen uit `@bonzaiwork/harness` |
| `src/harness.ts` | De BonzaiWork-onderdelen (`@bonzaiwork/harness`: PARACODE-commando's, skill `brein-mensen`, agent "Agent") en de eigen skills en commando's van Mijn agent samengesteld voor de config-map van de engine (eigen wint van meegeleverd), bij elke start naar `<state>/harness/<versie>/` geschreven; `withSoul` geeft de agent `SOUL.md` als prompt. Ligt Mijn agent in de thuismap, dan vindt de engine zijn eigen skills en commando's zelf (elke chat draait erin of eronder): die staan dan alleen in de lijst, niet nog eens in de config-map. `BONZAIWORK_HARNESS=0` zet het uit |
| `src/personal.ts`, `src/mcp.ts` | Het persoonlijke brein: cloudmappen, de globale instructies (app-regels + `AGENTS.md` + `_meta/voorkeuren.md` + `SOUL.md` + `USER.md`, max. 32 KiB; `AGENTS.md` niet als Mijn agent in de thuismap ligt, want dan geeft de engine hem zelf mee), veilige paden, en de lokale MCP-server `breinen` met `persoonlijk_brein_lezen/zoeken/schrijven/bewerken`, `voorkeur_voorstellen`, `identiteit_voorstellen`, `dromen_chats_lezen` en `brein_delen` |
| `src/share.ts`, `src/sharing.ts` | Delen: het contract met de app, de regels die bij voorstel en akkoord gelden (padregel, grenzen, geheimen, code voor Obsidian, `version`), en de deelvoorstellen met hun stappen (`shares.json`, `Niet gedeeld/`) |
| `src/dream.ts` | De nachtelijke droom: de routine "Agent: dromen", de chats sinds de vorige droom lezen, en hoe ver hij las (`dreams.json`). Zie "Dromen" hieronder |
| `src/context-layer.ts` | De contextlaag: `syncContextLayer` (de link `_gedeeld` en de drie sleutels in de config van de werkmap), de regel "alleen wat uit tekst bestaat" (`readSkill`, `textOnlyCommand`, `frontmatter`), de kopieën van de skills (`writeCopies`, `removeLayerCopies`), de koppeling van ons (`linkInto`) en de bestanden van een laag voor de app (`sharedLayerFiles`) |
| `src/registry.ts`, `src/server-hooks.ts` | `brains.json`, de routes `/bonzaiwork/brains/*`, de `Stop`-hook en de engine-policies |
| `src/project-folder.ts` | De werkmap van een project in het persoonlijke brein: de mapnaam (`projectFolderName` uit `@bonzaiwork/policy`), een bestaande map met dezelfde naam, de hub uit `_system/templates/Project.md`, de regel in `_system/Index.md` en `AGENTS.md`; alleen wat ontbreekt, één werkmap tegelijk, en nooit door een symlink heen |
| `src/plain-fs.ts` | Lezen en schrijven waar iemand anders bepaalt wat er op schijf staat (de kloon, de werkmap): nooit door een link, elk bestand één keer gelezen (`readPlainFile`), weggooien met `unlink` voor een link (`removeTree`) |
| `src/sync.ts` | `BrainSync`: het persoonlijke brein (vastleggen per beurt, delen met retry, offline, conflict met "Bewaar mijn versie apart") en de gedeelde laag (ophalen met `not_a_brain` en het inrichten van een lege repository, alleen bijwerken met een kopie in `<werkmap>/_bewaard/` van wat er buiten BonzaiWork om in kwam, `core.symlinks=false`, en `sendToTeam`: de ene weg naar het team), met de controles van plan §7.4 |

Tests (`bun test`, en `pnpm e2e` tegen de echte server en engine) draaien echte git tegen een bare repo als server:
twee apparaten op één persoonlijk brein, en gedeelde lagen die alleen ontvangen (`test/world.ts`). De SSH-tests
tegen een echte `sshd` worden overgeslagen als `sshd` hier niet kan starten.

## Projectbrein-sjabloon

Een nieuw teambrein (een lege repository die als gedeelde laag wordt opgehaald: `BrainSync.clone` richt hem in,
legt vast als "Brein ingericht" en verstuurt; dat is het enige wat een gedeelde laag uit zichzelf verstuurt) begint
met het PARACODE-sjabloon uit [fonteijne/project-brain-template](https://github.com/fonteijne/project-brain-template).
Die repository is privé en wordt hier alleen gelezen: de app haalt hem niet op, en een brein werkt nooit bij
vanuit het sjabloon. Een kopie staat in `templates/project-brain/` en gaat als tekst mee in de build;
`src/project-brain-template.ts` zegt van welke commit. De eerste commit van een brein noemt die commit
(`Sjabloon: project-brain-template@<commit>`).

Het sjabloon bijwerken, op een machine waarvan git de privérepository kan lezen:

```bash
pnpm --filter @bonzaiwork/brains template:pull
```

Met `-- --ref <branch|tag|commit>` haal je een andere stand op. Het script (`scripts/pull-brain-template.ts`)
vervangt `templates/project-brain/` door de bestanden van die commit, legt de commit vast en maakt
`src/template-files.ts` opnieuw. Alleen rommel van een bestandsbeheerder (`.DS_Store`, `Thumbs.db`) blijft
weg. Lees de diff na voor je commit: deze repository is openbaar, en alles uit het sjabloon gaat mee in de app.

Bestaande bestanden blijven staan; een eigen `AGENTS.md` krijgt de router van het sjabloon eronder.

**Wat de repository van het team moet toelaten** (plan §9b, V6). Delen gaat rechtstreeks naar de hoofdbranch, zonder
merge request. De repository moet dus zo ingesteld zijn dat teamleden daar rechtstreeks naartoe mogen versturen: schrijfrechten, push
naar de standaardbranch toegestaan, force push en verwijderen dicht, en geen verplichte goedkeuring, ondertekende
commits of pipeline vóór een push. Het sjabloon zegt dat zelf in zijn `README.md` (de checklist voor de beheerder),
`AGENTS.md`, `ARCHITECTURE.md` en de werkwijzen in `HARNESS/`; voor de beheerder staat het ook in
[`docs/bonzaiwork/brein-beheer.md`](../../docs/bonzaiwork/brein-beheer.md). BonzaiWork weet vooraf niet of een leden-account mag
schrijven (afwijking G106): zonder rechten komt de weigering na de klik op "Delen", met de reden.

De kopie in `templates/project-brain/` is lokaal aangepast voor delen op verzoek; de repository
`fonteijne/project-brain-template` zelf, waar `template:pull` uit leest, moet dezelfde wijzigingen nog krijgen,
anders haalt de volgende `template:pull` de tekst over merge requests en een beschermde branch terug. De vastgelegde
commit in `src/project-brain-template.ts` is nog die van vóór deze wijzigingen. Hetzelfde geldt voor het sjabloon van
het persoonlijke brein (`templates/personal-brain/`, `fonteijne/bonzaiwork-brain`): de controle (`validate.py`) slaat
daar de bestanden van de app in een werkmap over (afwijking G27) en de inhoudsopgave heeft geen onderhoudsregels meer
(G69, G98).

## Persoonlijk-brein-sjabloon

Een nieuw persoonlijk brein, het brein van de hoofdagent, dat de app bij de eerste start maakt, begint met het
sjabloon uit
[fonteijne/bonzaiwork-brain](https://github.com/fonteijne/bonzaiwork-brain): `AGENTS.md` als router,
`SOUL.md` (wie de agent is), `USER.md` (wie de gebruiker is), `_system/Registry.md`, `HARNESS/` en de mappen
`00 Inbox/` tot `31 People/`. Projectbreinen gebruiken dit sjabloon niet. Net als bij het projectbrein-sjabloon is
de repository privé en wordt hij hier alleen gelezen: een kopie staat in `templates/personal-brain/`,
`src/personal-brain-template.ts` zegt van welke commit, en de app haalt niets op en werkt een brein nooit bij
vanuit het sjabloon. Bijwerken:

```bash
pnpm --filter @bonzaiwork/brains template:pull:personal
```

Wat de app ermee doet:

- Is de map van het persoonlijke brein buiten BonzaiWork weggegooid of hernoemd, dan begint het brein bij de
  volgende start van de app opnieuw met het sjabloon. De server maakt de map dan zelf opnieuw aan, leeg op de
  werkmappen van de projecten (`10 Projects/`) na; alleen in zo'n map (verborgen bestanden zoals `.DS_Store` tellen
  niet mee) schrijft de app het sjabloon. Staat er nog iets anders in, dan blijft de map zoals hij is: een
  sjabloonbestand dat de gebruiker weggooide, komt niet terug. De geschiedenis blijft staan en legt bij het
  eerstvolgende vastleggen vast dat de oude notities weg zijn; de hubs van de projecten komen niet vanzelf terug.
- In elke chat, in elk project, gaan `AGENTS.md`, `_meta/voorkeuren.md`, `SOUL.md` en
  `USER.md` van het persoonlijke brein mee, in die volgorde en samen hooguit 32 KiB; wat groeit staat achteraan en
  wordt als eerste ingekort. Erboven staat dat paden daarin paden in het persoonlijke brein zijn (buiten
  "Mijn agent" via de `persoonlijk_brein_*`-tools). Alle vier zijn instructiebestanden: de AI past ze niet zelf
  aan (de brein-tools weigeren, de app-regels zeggen het); de gebruiker wel. Wijzigingen in `SOUL.md` en
  `USER.md` stelt de AI voor met `identiteit_voorstellen`, elke nacht via de droom (zie "Dromen").
- Het sjabloon heeft geen `_meta/voorkeuren.md`; dat bestand komt er bij de eerste geaccepteerde voorkeur.
  De HARNESS-controle (`validate.py`) kijkt alleen in de inhoudsmappen van het Registry en stoort zich niet aan
  `_meta/` of `taken.md`. In een werkmap onder `10 Projects/` slaat hij `AGENTS.md`, `CLAUDE.md`, `CONTEXT.md`,
  `taken.md` en de mappen `_bewaard` en `_gedeeld` over, naast elke map met een punt; een notitie zonder kop is daar
  wel een fout.
- De geschiedenis van een persoonlijk brein bevat alleen Markdown: het controlescript en de `.gitkeep`-bestanden
  staan in de map, niet in de geschiedenis.
- `BONZAIWORK_HARNESS=0` zet alleen de BonzaiWork-onderdelen uit; een nieuw persoonlijk brein krijgt ook dan
  dit sjabloon.
- Eigen skills en commando's in `.opencode/skills/` en `.opencode/commands/` tellen in elk project mee, maar blijven
  op het apparaat waar ze gemaakt zijn: ze gaan niet mee in de geschiedenis en niet naar de eigen repository
  (fase 4, ronde 5).

## Dromen

Elke nacht kijkt de agent terug op de chats van de dag en stelt voor wat er in `USER.md` (wie de gebruiker is)
en `SOUL.md` (wie de agent is) bij moet (besluit S4). `src/dream.ts`:

- **Uit tot de gebruiker het aanzet** (T10). De schakelaar "Je agent droomt 's nachts" staat in Instellingen →
  Agent → Dromen (`apps/bonzaiwork/src/features/brain/dreaming-settings.tsx`), met wat de droom doet. De server
  bewaart hem in `dreams.json` (`enabled`, standaard `false`), dus hij overleeft een herstart en heeft geen
  release nodig. `GET /bonzaiwork/brains/dreaming` (client) geeft `{ enabled, killed, available, personal,
  coveredUntil, routine }`; `PUT` met `{ enabled }` (host-token, niet op een alleen-lezen apparaat) bewaart de
  schakelaar en brengt de routine meteen in orde. Uit: geen routine, het hulpmiddel weigert en geen vraag wordt
  beantwoord, net als bij `BONZAIWORK_DREAMING=0`.

- **Een routine die BonzaiWork zelf bijhoudt**, `brein.dromen` ("Agent: dromen"), in het project van het
  persoonlijke brein, zolang dromen aan staat: elke dag om 03:00 in de tijdzone van de laptop, met `gpt-6-luna`.
  Tijd, model en pauzeren zijn van de gebruiker (pagina Routines); een routine die de gebruiker verwijdert, komt
  terug zolang de schakelaar aan staat. Zonder
  persoonlijk brein is er geen routine. De brains-hooks krijgen de routines van de gecombineerde hooks
  (`@bonzaiwork/server-hooks`) en maken de routine pas als de routines van schijf geladen zijn (`started()`):
  anders zou de eerste opslag de eigen routines van de gebruiker overschrijven.
- **Een gemiste nacht wordt ingehaald.** Gewone routines halen niets in (R1). Een droom dekt "sinds de vorige",
  dus een late droom mist niets en een overgeslagen droom zou op een laptop die 's nachts dicht is nooit komen:
  staat de laatste run op "overgeslagen, app dicht", dan draait hij één keer, twee minuten na de start.
- **`dromen_chats_lezen`** geeft de woorden van elke chat sinds de vorige droom, in alle projecten op deze
  laptop, oudste eerst en hooguit 48 KB: wat de gebruiker typte (zonder de verborgen bijlagecontext) en wat de
  AI antwoordde (geen redenering, geen hulpmiddelen). Subtaken en de chats van BonzaiWork's eigen rondes (de
  namen van de systeemroutines) blijven weg. Past niet alles, dan leest de volgende droom verder waar deze
  ophield. De eerste droom kijkt één dag terug.
- **Alleen in de droom.** Het hulpmiddel weigert als er geen droom loopt. De engine vraagt in elke chat eerst
  toestemming (`ask` op `breinen_dromen_chats_lezen`); alleen de vraag in de chat van de lopende droom
  beantwoordt de server zelf.
- **Wat gelezen is, telt pas als de droom goed afloopt.** De server onthoudt tot waar de droom las en zet dat
  in `dreams.json` zodra zijn chat met succes eindigt. Mislukt hij, dan leest de volgende dezelfde chats.
- **`identiteit_voorstellen`** maakt een kaart, net als `voorkeur_voorstellen`: een passage vervangen (`oud`,
  die precies één keer in het bestand moet staan) of tekst onderaan toevoegen. Hetzelfde voorstel twee keer is
  één kaart. Geaccepteerd (eventueel aangepast) schrijft de server het bestand, legt het vast in de
  geschiedenis en zet de instructies opnieuw; staat de passage er dan niet meer precies zo, dan vervalt de
  kaart (409 `proposal_stale`) en blijft het bestand zoals de gebruiker het liet. Bestaat het bestand nog niet
  (een persoonlijk brein zonder `SOUL.md` of `USER.md`), dan begint het met het voorstel.
- `BONZAIWORK_DREAMING=0` haalt de routine weg en laat het hulpmiddel weigeren, wat de schakelaar ook zegt; de
  schakelaar toont dan een slot en `PUT` met `enabled: true` geeft 409 `dreaming_killed`.

## Windows

Niets hiervan is op Windows getest. Wat daar anders loopt, de handmatige test en de regels voor code met
een `win32`-tak of paden staan in [`docs/bonzaiwork/windows.md`](../../docs/bonzaiwork/windows.md).
