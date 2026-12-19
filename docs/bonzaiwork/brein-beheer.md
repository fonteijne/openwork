# Het brein van een team beheren

Voor wie in een team het **brein van het team** opzet en beheert: een git-repo op GitHub of GitLab die BonzaiWork per
project ontvangt. In de app heet dat **teamkennis** (in code en in dit document ook "gedeelde laag"). Het model
staat in [`to-do/delen-op-verzoek.md`](./to-do/delen-op-verzoek.md) (§3a) en in de kennisbank
([Het projectmodel](./kennisbank/knowledge/architectuur/projectmodel.md),
[Delen met het team](./kennisbank/knowledge/architectuur/delen.md)); dit document is de praktijk.

Kort: het brein van het team is een gewone private repo. BonzaiWork haalt hem op via SSH met de sleutels die je
collega's al hebben en houdt in zijn eigen map een kopie die **alleen ontvangt**: hij wordt bijgewerkt bij het openen,
elke vijf minuten en vóór elke chatbeurt, en er wordt nooit in vastgelegd. Een collega werkt in een eigen werkmap in
zijn persoonlijke brein ("Mijn agent"); wat daar ontstaat, blijft van hem. Naar het team gaat alleen wat hij zelf met
`/delen` kiest en op een kaart goedkeurt. Dan schrijft BonzaiWork het als notities, legt het vast op zijn naam en
verstuurt het **rechtstreeks naar de standaardbranch**. De AI doet geen git en bewaart geen tokens. Niemand hoeft git te
kennen.

## 1. De repo aanmaken

1. Maak een **private** repo aan, op GitHub, GitLab.com of je eigen GitLab. Een naam als `sales-brein`
   werkt goed: BonzaiWork stelt die naam voor als projectnaam.
2. Laat hem **leeg** (geen README, geen `.gitignore`). De eerste collega die hem in BonzaiWork aan een project
   toevoegt ("Teamkennis toevoegen"), richt hem in met het PARACODE-sjabloon, in één commit "Brein ingericht": `AGENTS.md`
   als router, `_system/Registry.md` en `_system/Index.md`, `HARNESS/` met de werkwijzen en een controlescript,
   de mappen `00 Inbox/` tot `31 People/`, een `.gitlab-ci.yml` en een checklist voor de beheerder in `README.md`. Dat is
   het enige wat een gedeelde laag uit zichzelf verstuurt. De commando's (`/capture`, `/delen`, …) en de skill
   `brein-mensen` zitten in de app en hoeven niet in de repo te staan.
   - Heeft de repo al inhoud, dan moet er een `_system/Registry.md` in staan (de indeling van het sjabloon):
     delen schrijft notities volgens de indeling van het brein zelf. Zonder die indeling weigert BonzaiWork hem met
     "Op deze plek staat geen teambrein". Een gewone map Markdown werkt dus niet.
3. De standaardbranch (meestal `main`) is wat iedereen deelt. BonzaiWork werkt nooit op andere branches.

## 2. Toegang

BonzaiWork gebruikt **alleen SSH**, nooit HTTPS, tokens of wachtwoorden. Het gebruikt de SSH van het
systeem met dezelfde sleutels, `~/.ssh/config` en ssh-agent (op een Mac ook de sleutelhanger) als de
terminal.

- **Iedereen heeft een SSH-sleutel bij zijn account nodig.** Op GitHub: Settings → SSH and GPG keys. Op
  GitLab: Preferences → SSH Keys. Een collega kan dit testen met `ssh -T git@github.com` of
  `ssh -T git@gitlab.com`; BonzaiWork doet hetzelfde met **"Verbinding testen"**.
- Een sleutel **met een wachtwoord** moet ontgrendeld zijn: in de macOS-sleutelhanger, de
  "OpenSSH Authentication Agent"-service op Windows, of `ssh-add`. Anders meldt BonzaiWork: "Je
  SSH-sleutel is vergrendeld".
- **Rechten** bepalen wat iemand kan:

  | Recht in de repo | In BonzaiWork |
  |---|---|
  | Lezen (GitHub *Read*, GitLab *Reporter*) | Ontvangen en bijwerken. Delen lukt niet: de app weet het vooraf niet, dus de weigering komt na de klik op "Delen", met "je mag niets delen met het team van dit project" |
  | Schrijven (GitHub *Write*, GitLab *Developer*) | Alles, als de branch het toelaat (§3) |

- Collega's plakken gewoon de link uit hun browser (`https://gitlab.com/team/sales-brein`); BonzaiWork
  zet die om naar het SSH-adres.
- Wie na een weigering toegang krijgt, hoeft niets te doen; de kaart "geen toegang" kan tot tien minuten blijven staan.

### Eigen GitLab-server

De sleutels van `github.com` en `gitlab.com` zitten in de app. Een **eigen server** is de eerste keer
onbekend: BonzaiWork toont dan de vingerafdruk en vraagt de collega die te bevestigen. Geef je team de
juiste vingerafdruk vooraf, bijvoorbeeld in de uitnodiging:

```bash
ssh-keyscan -t ed25519 git.jouwbedrijf.nl 2>/dev/null | ssh-keygen -lf -
```

Verandert de sleutel van de server later (nieuwe server, herinstallatie), dan stopt BonzaiWork met bijwerken en zegt
dat de server zich anders meldt. Dat is bewust: vertel je team vooraf dat het komt en wat de nieuwe vingerafdruk is.
Een collega kan de nieuwe sleutel nu niet in de app bevestigen (afwijking G96): teamkennis weghalen en opnieuw
toevoegen is de weg, en daar blijft het werk in de eigen werkmap bij bewaard.

## 3. Branchbeveiliging

Delen gaat **rechtstreeks naar de standaardbranch**, zonder merge request of pull request, en iedereen die mag
schrijven moet dat dus kunnen. De repo van een team zet je zelf zo op (plan §9b); het sjabloon zegt het ook in zijn
`README.md`.

**GitLab** (Settings → Repository → Protected branches, voor `main`):

- *Allowed to merge*: **Developers + Maintainers**
- *Allowed to push and merge*: **Developers + Maintainers**
- *Allowed to force push*: **uit**
- Geen verplichte goedkeuringen en geen verplichte pipeline vóór een push.

**GitHub** (Settings → Branches of Rules → Rulesets, voor de standaardbranch):

- **Geen** "Require a pull request before merging": met die regel wordt iedereen die deelt geweigerd.
- **Wel** "Block force pushes" en "Restrict deletions".
- Geen verplichte status checks of ondertekende commits: BonzaiWork ondertekent niet.

Wil een team juist een controle ná het delen, dan kan dat: de pipeline van het sjabloon controleert de structuur na
elke push en een mislukte pipeline maakt een share niet ongedaan. Een goedkeuring vóór het delen bestaat er niet; die
is de kaart waarop de collega zelf bevestigt wat er gaat (in de MVP is goedkeuren in de app door een teamlid een plan
voor later, zie plan §8).

Wie alleen mag meelezen, geef je leesrechten. Verandert zo iemand toch iets in de kopie van het team (bijvoorbeeld in
Obsidian via `_gedeeld`), dan gaat die kopie bij het bijwerken terug naar de stand van het team, nadat de wijziging
is bewaard in de werkmap van het project, in `_bewaard/`. Er gaat niets verloren en er gaat niets naar het team.

Een installatie die als geheel **alleen-lezen** draait (de server staat geen wijzigingen toe), kan niet delen: de route
weigert met `read_only`.

Wordt de geschiedenis van de branch toch herschreven (een force push), dan stopt het bijwerken bij iedereen, met de
melding dat de geschiedenis van het team buiten BonzaiWork om is veranderd. Er is niets verstuurd. Een collega kiest
"Herstellen" en neemt daarmee de stand van het team over: een kopie van het team heeft niets van zichzelf te
beschermen. Was het herschrijven bewust (bijvoorbeeld om een gelekt geheim te verwijderen), dan is dat de weg. Wat
collega's al ontvingen, staat nog op hun schijf (een clone is geen opslag die je kunt terughalen).

## 4. Wat er wel en niet gedeeld wordt

Er gaat niets naar het team zonder dat een collega met `/delen` kiest wat er gaat (de hele notitie of losse
onderwerpen) en op de kaart bevestigt. Wat niet gekozen is, staat niet in wat gedeeld wordt, ook niet als verwijzing
naar een privébestand. De AI schrijft per gekozen onderdeel een volwaardige notitie op zijn plek in de indeling van het
brein; de server controleert en schrijft:

- alleen **Markdown-notities**, hoogstens 20 per keer, 256 KB per notitie en 1 MB in totaal;
- niet op een plek die de indeling niet toestaat: geen `AGENTS.md`, `CLAUDE.md` of `CONTEXT.md`, niets in `HARNESS/`,
  in `_system/` alleen `Index.md`, geen verborgen namen, en een naam zoals de app een projectmap maakt;
- niet met iets dat op een **geheim** lijkt (een API-sleutel, een privésleutel, een wachtwoord in een URL), niet met
  onzichtbare tekens en niet met code voor Obsidian (Dataview-code, Templater, knoppen die code draaien).

De instructies en de skills en commando's van het team (`AGENTS.md`, `.opencode/skills/`, `.opencode/commands/`) kunnen
dus niet via de app gedeeld worden: die beheer je zelf in de repo, met git of op de website.

Naast `/delen` gaan er een paar acties zonder kaart naar het team, elk als één commit met een vaste titel ("Taak
afgevinkt", "Taak weer open", "Taak gedeeld", "Notitie teruggezet"): een taak van het team afvinken, een eigen taak
delen (na een voorvertoning) en één notitie terugzetten naar een eerdere versie van het team (na een bevestiging).

Elke wijziging staat in de geschiedenis op naam van de collega (Instellingen → Breinen → Naam in de geschiedenis; zonder
naam deelt de app niet). Wat via `/delen` ging, heeft als titel die de collega op de kaart zag, met "Gedeeld via
BonzaiWork" eronder en zonder chatnaam; wat iemand in de repo zelf doet, staat zoals git het kent. Updates in de app toont van het
brein alleen wat gedeeld is, en van wie.

## 5. Conflicten

Twee collega's die hetzelfde bestand aanpassen, krijgen geen samengevoegd resultaat dat iemand niet zag. Er gaat niets
verloren en niets van een collega wordt overschreven:

- Wijzigde een collega dezelfde notitie net eerder, dan wordt de versie van de ander **niet gedeeld**. Hij krijgt een
  melding met de naam van wie de andere wijziging deed; zijn eigen versie blijft in zijn werkmap, onder `Niet gedeeld/`
  met de datum. De AI voegt beide samen op verzoek ("Vraag de agent beide samen te voegen en deel opnieuw"). Delen is
  alles of niets: bij één conflict gaat van die keer niets mee.
- Voor `taken.md`, de hub van een project en `_system/Index.md`, waar iedereen regels aan toevoegt, blijven **beide**
  toevoegingen staan.
- Een taak afvinken of een eigen taak delen leest het bestand opnieuw als het team het intussen wijzigde en probeert
  het hooguit drie keer; daarna meldt de app dat de taak intussen veranderd is.
- Er komen geen branches van BonzaiWork op de repo. Er is dus niets op te ruimen.

## 6. Onderdelen die iets kunnen uitvoeren

Een repo kan meer dan kennis: `opencode.json` (verbindingen/MCP's), plugins in `.opencode/plugins/`, agents en
commando's die shell-opdrachten uitvoeren, scripts in `_tools/`. Zulke onderdelen kunnen code draaien op de laptop van
je collega's. Daarom **laadt BonzaiWork ze nooit uit de gedeelde laag** (geen vraag om "Toestaan", geen
sparse-checkout meer):

- de app koppelt in de werkmap van een project alleen de `AGENTS.md` van het team (vanaf de wortel, hoogstens 64 KB),
  en de **skills en commando's die uit tekst bestaan**: een skill met alleen Markdown, zonder shell-aanroep, links of
  `@`-verwijzing, hoogstens 20 bestanden en 256 KB, en een commando van hoogstens 64 KB zonder shell-aanroep, `@`-verwijzing,
  `{env:…}` of `{file:…}`. Hoogstens 50 skills en 50 commando's, en geen naam die al een onderdeel van de app of een
  eigen skill van de collega is;
- wat daar niet aan voldoet, wordt overgeslagen; de app zegt dat bij de teamkennis van het project, met de naam. Heeft een skill of
  commando een koppeling nodig, dan legt de collega die zelf aan;
- agents, plugins, MCP-servers en de configuratie van het team worden nooit gekoppeld;
- de AI kan zelf geen git gebruiken, en kan niet schrijven in `_gedeeld` of in een `opencode.json*`.

Houd skills en commando's van het team dus tekst. Gewone skills en commando's zonder shell-opdrachten hebben geen
toestemming nodig.

## 7. Problemen

| Melding in BonzaiWork | Wat het meestal is | Wat te doen |
|---|---|---|
| Je account heeft geen toegang tot dit brein | Geen rechten op de repo, of de SSH-sleutel staat niet bij het account | Rechten geven; sleutel toevoegen |
| Je SSH-sleutel is vergrendeld | Sleutel met wachtwoord, niet in de agent of sleutelhanger | Ontgrendelen of `ssh-add` |
| Dit brein bestaat niet (meer) op deze plek | Verkeerde link, of de repo is verplaatst | De nieuwe link geven; opnieuw toevoegen |
| De server van je team meldt zich anders dan eerst | De host-sleutel is veranderd | Nagaan of dat klopt (§2); bij twijfel niet doorgaan |
| Op deze plek staat geen teambrein | De repo is niet leeg en heeft geen `_system/Registry.md` | Een lege repo kiezen, of de indeling van het sjabloon erin zetten (§1) |
| Niet gedeeld: je mag niets delen met het team van dit project | Leesrechten, of de branch staat directe push niet toe | §2 en §3 |
| Niet gedeeld: iemand van je team wijzigde … net eerder | Een collega deelde dezelfde notitie eerder | Beide samenvoegen en opnieuw delen (§5) |
| De geschiedenis van je team is buiten BonzaiWork om veranderd | Een force push of een herschreven repo | "Herstellen" (§3) |
| Dit brein bevat een bestandsnaam die BonzaiWork niet veilig kan verwerken | Een naam met een regeleinde of een spatie aan het eind | Het bestand in de repo hernoemen; daarna werkt bijwerken weer |
| Geen verbinding | Offline of server onbereikbaar | Niets; BonzaiWork werkt bij en verstuurt wat wacht zodra het weer kan |

BonzaiWork levert zijn eigen git mee (git 2.56, zonder HTTPS-ondersteuning); collega's hoeven git niet te
installeren. Alleen SSH moet er zijn; dat zit standaard in macOS, Windows 10/11 en Linux.

## 8. De onderdelen van BonzaiWork

De commando's (`/capture`, `/triage`, `/retrieve`, `/review`, `/record-decision`, `/express`, `/session-close`,
`/onthoud`, `/delen` en zijn tweede naam `/share`), de skill `brein-mensen` en de agent "Agent" komen uit de app zelf
(`packages/bonzaiwork-harness`, met een versie) en staan niet in de repo. Elk commando volgt de werkwijze in
`HARNESS/vault/` van het persoonlijke brein van de collega, en leest `_gedeeld/` (de teamkennis) alleen: pas die
werkwijzen aan als je team iets anders wil, niet het commando. Staat er toch een skill of commando met dezelfde naam in
de repo, dan wordt die van het team **overgeslagen**: de namen van de app en van de collega gaan voor.
