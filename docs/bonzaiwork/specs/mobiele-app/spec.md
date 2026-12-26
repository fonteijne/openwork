# De mobiele app (voorstel): specificatie

Wat een iPhone-app voor BonzaiWork zou doen en waarom, zoals het voorstel van 3 december 2026 het zegt. **Er is niets van
gebouwd.** Hoe het voorstel gebouwd zou worden, staat in [plan.md](plan.md).

| | |
|---|---|
| **Status** | **[VOORSTEL]** Niet gebouwd. Er is geen pakket, geen iOS-project, geen route, geen scherm en geen verslag van de eerste fase. Drie keuzes zijn een opdracht van de eigenaar (alleen de UI, alleen Tailscale Serve, verspreiden via TestFlight); de rest is voorstel of open. Er is geen besluit uit dit voorstel in de kennisbank vastgelegd. |
| **Peildatum** | 25 december 2026. De code is gelezen op commit `986ab2457`. |
| **Bronnen** | [`mobiele-app-plan.md`](../../mobiele-app-plan.md) (3 december 2026, dezelfde dag herzien; op 4 december ging een functie eruit die buiten de MVP viel) en de [verwijzing in de kennisbank](../../kennisbank/knowledge/references/mobiele-app-plan.md) |
| **Besluiten** | Geen besluiten uit het voorstel zelf. Latere besluiten die eroverheen liggen, staan in bijlage A |
| **Grenst aan** | [desktop-en-verpakking](../desktop-en-verpakking/spec.md) (de Mac-app, het venster en afsluiten), [engine-en-toegang](../engine-en-toegang/spec.md) (de engine, de tokens van de server, wat de AI mag), [frontend-contract-en-demo](../frontend-contract-en-demo/spec.md) (hoe de app nu een server of de demo kiest, en waar projectgegevens staan), [app-shell](../app-shell/spec.md) (zijbalk en smalle vensters), [ontwerpsysteem-en-teksten](../ontwerpsysteem-en-teksten/spec.md) (maten voor aanraakschermen, woordkeuze), [releaseschakelaars](../releaseschakelaars/spec.md) (vlaggen), [instellingen](../instellingen/spec.md) (de groepen van Settings), [feedback](../feedback/spec.md) (schermfoto, logs en opschonen), [litellm-en-keys](../litellm-en-keys/spec.md) (de Bonzai Key), [upstream-fork](../upstream-fork/spec.md) (geen wijzigingen in OpenWork), [ontwikkelproces](../ontwikkelproces/spec.md) (CI, promotie naar `main`) |
| **Beslist door** | de eigenaar van BonzaiWork (in het plan: de product owner) |

## Hoe je dit leest

- **Alles in deze specificatie is [VOORSTEL]**, tenzij er "nu" of "in de code" bij staat. De zinnen staan in de
  tegenwoordige tijd omdat ze zeggen wat het systeem moet doen als het gebouwd wordt. Het teken staat bij elk
  gebruikersverhaal en bij elke groep eisen en geldt voor alles daaronder.
- `spec.md` zegt wat het voorstel doet en waarom, `plan.md` hoe het gebouwd zou worden. Wie dit oppakt, beslist eerst de
  open vragen (§14), past dan deze specificatie aan en bouwt daarna.
- **Teksten van de app.** Het plan is van vóór het besluit dat de app Engels is. De Nederlandse teksten tussen
  aanhalingstekens ("Mac niet bereikbaar") zijn **werkteksten uit het plan**, geen teksten van de app. Engelse teksten zijn
  er nog niet (`OV-13`). Teksten die nu in de app staan, zijn in het Engels geciteerd.
- **Herkomst** staat tussen haakjes: `P§5.2` is een paragraaf van `mobiele-app-plan.md`; `P-K3` is keuze K3 uit dat plan;
  `P-KV1` is vraag KV1 uit dat plan; `code` is nagelezen in de code. De losse nummers `K1`, `K2`, … horen bij §13 van dit
  document. Andere plannen gebruiken ook K-nummers; die betekenen iets anders. "Afgeleid" betekent: het volgt uit de bron
  of de code, maar staat er niet.
- Nummers: `US` gebruikersverhaal, `FR` functionele eis, `NFR` niet-functionele eis, `SC` succescriterium, `RG` randgeval,
  `BG` bekende grens, `OV` open vraag.
- De prioriteiten P1 tot en met P3 staan niet in het plan; ze zijn voor deze specificatie afgeleid uit het doel en de
  criteria van het plan.
- **[OPEN]**: de eigenaar moet nog beslissen. **[NIET GEMETEN]**: nergens getest; het plan noemt zulke punten "niet
  geverifieerd".

## 1. In het kort

De iPhone wordt een scherm voor je eigen Mac. De app op de telefoon toont dezelfde schermen als de desktop-app, maar heeft
geen engine, geen bestanden en geen Bonzai Key. Hij praat met de Mac waarop BonzaiWork draait, over HTTPS en via
Tailscale: een eigen, besloten netwerk tussen de apparaten van de gebruiker. De Mac is nooit vanaf het open internet
te bereiken.

Op de Mac staat een kleine **poortwachter** tussen dat netwerk en de server van BonzaiWork. Hij weigert alles, behalve
een vaste lijst van wat de telefoon nodig heeft. De server zelf blijft onveranderd en luistert alleen op de Mac zelf.

De gebruiker zet telefoontoegang aan op de Mac (standaard uit), scant met de iPhone een QR-code en bevestigt de koppeling
op de Mac. De telefoon krijgt dan een eigen token, dat achter Face ID in de sleutelhanger van de iPhone staat en dat op de
Mac met één klik is in te trekken.

In versie 1 kan de gebruiker onderweg chatten in elk project, het antwoord live zien binnenkomen, een toestemmingsvraag van
de AI beantwoorden, een bijlage sturen en lezen. Beheer staat zichtbaar op slot: "Doe dit op je Mac". Slaapt de Mac of is
hij weg, dan zegt de app dat, en meer niet. De app komt bij de gebruiker via interne TestFlight, niet via de App Store.

## 2. Waarom

**Het probleem.** BonzaiWork draait op de computer van de gebruiker. Wie onderweg is, kan een lopende sessie niet volgen,
geen toestemmingsvraag beantwoorden en geen nieuwe opdracht geven. Het doel is "onderweg doorwerken met je eigen
BonzaiWork: chatten, antwoorden volgen, toestemming geven, lezen" (P§1).

**De principes waar de rest uit volgt**

1. **De Mac blijft de enige bron.** Bestanden, My agent, teamkennis, de engine en de Bonzai Key verlaten de Mac niet. Zo blijft harde
   eis E5 (keys in de sleutelhanger van de computer) gelden, en hoeft er niets gesynchroniseerd te worden (P§1, `P-K1`).
2. **Geen cloud.** Geen eigen server, geen Den, geen cloud van OpenWork (E6, E7). Een telefoon moet de Mac dan zelf kunnen
   vinden; Tailscale lost dat op zonder iets open te zetten naar internet (P§1, `P-K2`).
3. **Standaard weigeren.** Een token voor de telefoon is in de praktijk een sleutel van de Mac: de AI kan er commando's mee
   uitvoeren. Daarom laat de poortwachter alleen door wat op zijn lijst staat, en is elke telefoon apart in te trekken
   (P§5.5, `P-K3`, `P-K4`).
4. **Eerlijk tegen de gebruiker.** De app zegt wat een gekoppelde telefoon kan, zegt waarom iets op slot staat en doet
   niet alsof iets werkt als de Mac weg is (P§0, P§5.5).
5. **OpenWork verandert niet.** Alles past in eigen code (E3, `P-K10`).

**De dertien keuzes van het plan**

"Opdracht" komt van de eigenaar. "Voorstel" geldt tot iemand het afwijst. "Open" wacht op een antwoord. De stand is
die van het plan; op de peildatum is er niets bij gekomen.

| Keuze | Wat | Waarom | Wat niet gekozen is | Stand |
|---|---|---|---|---|
| `P-K1` | Alleen de UI op de iPhone | Bestanden, My agent, teamkennis, engine en key blijven op de Mac | Een engine of bestanden op de telefoon; offline werken | opdracht |
| `P-K2` | Verbinden alleen via Tailscale Serve | De server blijft op de Mac zelf luisteren; er is een geldig certificaat zonder eigen certificaten of uitzonderingen in iOS | Tailscale Funnel (maakt de Mac publiek); het lokale netwerk met Bonjour (geen vertrouwd certificaat, werkt alleen thuis); Tailscale in de app ingebouwd (complex, en het webvenster van iOS gaat er niet vanzelf doorheen); een eigen cloud | opdracht |
| `P-K3` | Een poortwachter in eigen code op een vaste poort | De poort van de server wisselt. De poortwachter laat alleen gekoppelde telefoons en de lijst door en dwingt ontkoppelen af, zonder wijziging in OpenWork | Tailscale rechtstreeks naar de server: dan werkt elk token van de desktop op afstand | voorstel |
| `P-K4` | Eén eigen token per iPhone, gemaakt na bevestiging op de Mac | Elke telefoon is apart in te trekken | Het host-token, het owner-token of het client-token van de desktop (te machtig, of gedeeld met de engine); een token dat alleen mag lezen (kan niet chatten en geen toestemming geven) | voorstel |
| `P-K5` | Versie 1 is chatten en lezen | De telefoon draait zonder host-token; de alleen-lezen-stand bestaat al. De grens is de lijst van de poortwachter, niet die stand van de schermen | Beheer vanaf de telefoon | voorstel (`OV-01`) |
| `P-K6` | Een Capacitor-schil met de UI ingebouwd | Dezelfde React-code | De UI van een externe pagina laden; de netwerklaag van Capacitor (die geeft een antwoord pas aan het eind); een apart pakket voor iOS (vraagt aanpassingen in vier eigen bestanden) | voorstel |
| `P-K7` | Koppelen met een QR-code met een eenmalige code, bevestigd op de Mac | Het token hoort niet in iets dat je fotografeert of deelt | Het token in de QR-code | voorstel (`OV-11`) |
| `P-K8` | Standaard uit, met een schakelaar op de Mac en een noodrem | De regel van `AGENTS.md`: wat gebruikers zien, moet uit kunnen zonder nieuwe versie | Het featureregister van OpenWork; de reden daarvoor geldt niet meer (§13, K8) | voorstel |
| `P-K9` | Interne TestFlight, met builds van een gepromoveerde `main` | Geen beoordeling door Apple nodig | App Store en externe testers: vragen een demo-server en botsen mogelijk met richtlijn 4.2.3, omdat er een andere app nodig is | opdracht (TestFlight), voorstel (intern; `OV-05`) |
| `P-K10` | Geen wijziging in OpenWork | E3: `PATCHES.md` blijft gelijk | Een nieuw toegangsniveau in de server; open stromen sluiten in de server | voorstel |
| `P-K11` | Tailscale is een extra app op Mac en iPhone | Wijkt af van E1 ("geen extra apps"). De desktop-app zelf blijft zelfstandig | – | open (`OV-02`) |
| `P-K12` | De telefoon meet niets van de Mac | De bestaande feedback maakt een schermfoto van de Mac, niet van de telefoon | Schermfoto of logs bij feedback vanaf de telefoon | voorstel |
| `P-K13` | Projectgegevens staan apart op de telefoon | Er is geen plek op de server waar de app ze bewaart | Projectgegevens van de Mac overnemen; wacht op die plek | voorstel |

**Wat er na het plan gebeurde.** Op 17 december 2026 besliste `ui-v3.md` dat een telefoonweergave later komt, met een eigen
ontwerp (V3-11), dat de app Engels is (V3-2) en Bonzai heet (V3-14). Daarna werd de eerste release persoonlijk. Het
voorstel is daar niet op aangepast. Wat dat raakt, staat in §13 en §14.

## 3. Begrippen

| Begrip | In de app | In code en docs | Betekenis |
|---|---|---|---|
| De Mac | – | MacBook, host | De Mac van de gebruiker waarop BonzaiWork, de server en de engine draaien. |
| iPhone-app | "Bonzai" (naam in TestFlight **[OPEN]**) | remote, `VITE_BONZAIWORK_TARGET=ios` (voorstel) | De app op de telefoon: alleen de schermen. |
| Tailscale, tailnet | – | – | Een VPN-dienst; de tailnet is het besloten netwerk van de apparaten van de gebruiker. Een eigen app op Mac en iPhone. |
| Tailscale Serve | – | `tailscale serve` | Maakt een poort van de Mac bereikbaar binnen de tailnet, op `https://<mac>.<tailnet>.ts.net`, met een geldig certificaat. |
| Funnel | – | `tailscale funnel` | Hetzelfde, maar voor het hele internet. Wordt niet gebruikt en altijd geweigerd. |
| Poortwachter | – | gate, `@bonzaiwork/remote` (voorstel) | Eigen code op de Mac tussen Tailscale Serve en de server. Weigert alles wat niet op zijn lijst staat. |
| Telefoontoegang | werktekst: "Toegang vanaf je telefoon" | `Capabilities.remoteAccess` (voorstel) | De schakelaar op de Mac die de poortwachter aanzet. |
| Koppelcode | – | pairing code | 128 bits willekeurig, één keer te gebruiken, 2 minuten geldig. Staat in de QR-code. Geen token. |
| Telefoontoken | – | `owt_…`, scope `collaborator` | Het eigen token van één iPhone. |
| Bewijs van de poortwachter | – | gate-bewijs, `gateKey` (voorstel) | Een antwoord waarmee de Mac aantoont dat hij de echte poortwachter is, vóór de telefoon zijn token stuurt. |
| Koppeling | – | device | Wat de Mac over één gekoppelde telefoon bewaart. |
| App-slot | – | – | Face ID of de toegangscode bij het openen van de iPhone-app. |
| Op slot | werktekst: "Doe dit op je Mac" | `readOnly`, `projectAdmin`, `keyManagement` (de laatste twee voorstel) | Zichtbaar, maar niet te gebruiken op de telefoon, met de reden erbij. |
| Projectgegevens | – | project meta | Beschrijving, kleur, pictogram, vastgezette en gearchiveerde items, notities bij sessies, klant en links. Staan nu op het apparaat zelf. |
| Tokens van de desktop | – | host-token, owner-token, client-token | Tokens waarmee de desktop-app en de engine bij de server komen. Gaan nooit naar de telefoon. |
| Interne TestFlight | – | – | Testversies van Apple voor hoogstens 100 gebruikers van het eigen App Store Connect-account, zonder beoordeling. |

Woorden die meer dan één ding betekenen:

- **Koppelen** is hier een iPhone aan een Mac verbinden. Het plan gebruikt het ook voor een key; dat heet elders de Bonzai
  Key instellen ([litellm-en-keys](../litellm-en-keys/spec.md)).
- **Slot** is het app-slot (Face ID) of een functie die op de telefoon niet kan. Hier heet het eerste altijd "app-slot".
- **Alleen-lezen** in de app betekent nu: er is geen host-token. Dat is geen beveiliging: een deel van de wijzigingen gaat
  ook zonder dat token (`code`; FR-053).
- **Mobiel** is niet hetzelfde als een smal venster of een aanraakscherm. Die twee bestaan al
  ([app-shell](../app-shell/spec.md), [ontwerpsysteem-en-teksten](../ontwerpsysteem-en-teksten/spec.md)) en hebben met dit
  voorstel niets te maken.

## 4. Doelen en wat er bewust niet is

**Doelen**

- **D-1** Onderweg doorwerken met je eigen BonzaiWork: chatten, antwoorden volgen, toestemming geven, lezen (P§1).
- **D-2** De Mac blijft de enige bron; bestanden, My agent, teamkennis, engine en Bonzai Key verlaten hem niet (P§1, E5).
- **D-3** Veilig genoeg voor een persoonlijke tailnet: een apart, intrekbaar token per telefoon, een poortwachter die
  alleen het nodige doorlaat, een app-slot en niets open naar internet (P§1).
- **D-4** De gebruiker begrijpt wat er aan de hand is als de Mac slaapt, weg is of iets niet toelaat (P§0).
- **D-5** De desktop-app en de demo veranderen niet voor wie geen telefoon koppelt (P§6.3, P§8).

**Bewust niet in het voorstel** (P§1, P§12)

- **Den, een cloud of een eigen server.** E6 en E7. Ook niet `packages/remote-sessions` of de schermen voor verbinden op
  afstand die OpenWork zelf heeft weggehaald.
- **Funnel, het lokale netwerk of Tailscale in de app.** Redenen bij `P-K2` in §2.
- **Een offline-kopie van sessies of bestanden.** Volgt uit `P-K1`.
- **Beheer vanaf de telefoon:** de Bonzai Key, projecten, connecties, My agent, teamkennis en routines (`P-K5`).
- **Schrijfacties op Voor jou en Taken.** Later, met een eigen plan, alleen voor handelingen met weinig risico, en nooit
  voor keys, omgevingsvariabelen, My agent en teamkennis ophalen en beheren of routines. Nooit open voor elk token van dit soort, want de
  engine heeft er ook een.
- **Het host-token of een owner-token op de telefoon.** Te machtig: het host-token geeft ook toegang tot geheime waarden en
  is niet in te trekken.
- **Afbakening per project.** OpenWork kent die niet; bouwen kost een filter in de poortwachter (`OV-09`).
- **Een vaste einddatum op het token zelf.** De poortwachter ontkoppelt wel na 30 dagen zonder verbinding.
- **Projectgegevens van de Mac op de telefoon** (`P-K13`).
- **Pushmeldingen, widgets, Siri en delen naar de app.** Pushmeldingen vragen de meldingsdienst van Apple en een sleutel
  op de Mac: een eigen plan (`OV-10`).
- **Android.** De techniek maakt het later mogelijk; dat is een aparte beslissing.
- **Een indeling voor iPad, de App Store en externe TestFlight** (`P-K9`).
- **Tailscale Serve automatisch instellen en de Mac op afstand wekken.** Automatisch instellen kan later (`OV-08`); voor
  wekken is de reden niet vastgelegd.
- **Wijzigingen in OpenWork**, zoals tokens in constante tijd vergelijken en stromen sluiten in de server. Kandidaat voor
  een bijdrage aan OpenWork, niet nodig door de poortwachter.

## 5. Wie ermee te maken heeft

| Rol | Wat hij doet |
|---|---|
| Gebruiker | Is eigenaar van de Mac én de iPhone. Zet telefoontoegang aan, stelt Tailscale in, koppelt en ontkoppelt, en werkt op de telefoon. |
| De eigenaar van BonzaiWork | Beslist de open vragen en is de eerste tester. |
| De Mac | Draait BonzaiWork, de server, de engine en de poortwachter. |
| De poortwachter | Controleert elk verzoek van de telefoon en stuurt alleen door wat mag. |
| De AI | Werkt op de Mac, met de rechten van de gebruiker van de Mac. Kan na een beantwoorde toestemmingsvraag meer dan de lijst van de poortwachter toelaat (BG-01). |
| Tailscale | Verbindt de twee apparaten, geeft het certificaat en zegt welke login en welk apparaat er belt. |
| Apple | Beheert het ontwikkelaarsaccount en TestFlight. |
| De bouwer van een build | Bouwt en ondertekent de iOS-app en zet hem in TestFlight. |

**Wat de gebruiker zelf instelt** (P§7; niets hiervan doet BonzaiWork)

Op de Mac, één keer:

1. Tailscale installeren (Mac App Store of de losse app) en inloggen.
2. In de beheerconsole van Tailscale: MagicDNS aan, en onder DNS → HTTPS Certificates "Enable HTTPS". De Mac een neutrale
   naam geven, want met HTTPS aan staan machinenamen in openbare logboeken van certificaten. Bij de Mac "Disable key
   expiry" aanzetten, anders valt hij na hoogstens 180 dagen uit de tailnet tot de gebruiker opnieuw inlogt. Bij de iPhone
   juist niet. "Device approval" aanzetten, zodat een nieuw of verwijderd apparaat eerst goedkeuring nodig heeft.
3. Het commando `tailscale` beschikbaar maken. Bij de losse app via Instellingen → CLI integration; bij de App Store-app
   zit het al in de app.
4. In BonzaiWork telefoontoegang aanzetten en het getoonde commando één keer uitvoeren: `tailscale serve --bg <vaste
   poort>`. Met `--bg` blijft het na een herstart staan. Is poort 443 al in gebruik, dan met `--https=8443`.
5. "Controleer" gebruiken om te zien of het werkt.

Ook handig: de macOS-instelling die de automatische sluimerstand op netstroom voorkomt als het scherm uit is (P§7.3).

Op de iPhone: de Tailscale-app installeren (iOS 16 of nieuwer), met hetzelfde account inloggen en de VPN aanzetten; de app
installeren via de uitnodiging van TestFlight; koppelen. De standaardinstelling "On Demand" van Tailscale houdt de VPN aan na een
herstart. Een andere VPN zet Tailscale uit; daarna zet de gebruiker Tailscale zelf weer aan (P§7.2).

Zitten er anderen in de tailnet, dan hoort er een beperkte toegangsregel bij: alleen de eigen login mag naar poort 443 van
de Mac. De standaardregel, die alles toestaat, moet dan weg, want regels tellen bij elkaar op. Let op: zonder de
standaardregel werkt tussen de eigen apparaten alleen nog wat de gebruiker zelf toestaat; ook ssh heeft dan bijvoorbeeld een eigen
regel nodig. Een voorbeeld staat in [plan.md](plan.md) §10.5. De Mac mag niet met andere
tailnets gedeeld worden, en het attribuut `funnel` moet weg als het er staat (P§5.6). **[NIET GEMETEN]**

## 6. Gebruikersverhalen en acceptatiescenario's

Alles in dit hoofdstuk is **[VOORSTEL]**. "Los te toetsen" zegt hoe het getoetst zou worden; geen van deze toetsen bestaat
of is gedraaid.

### US-1 Telefoontoegang aanzetten op de Mac (P1) [VOORSTEL]

De gebruiker zet op zijn Mac aan dat een telefoon erbij mag, en ziet of de verbinding klopt.

**Waarom P1.** Zonder dit is er niets om mee te verbinden.
**Los te toetsen.** De groep in Settings in de demo en headless, met alle standen; op een echte Mac met Tailscale de
zelftest.

1. **Gegeven** een nieuwe installatie, **wanneer** de gebruiker Settings opent, **dan** staat er een groep voor de telefoon
   met de schakelaar "Toegang vanaf je telefoon", en die staat uit.
2. **Gegeven** de schakelaar uit, **dan** luistert er niets op de poort van de poortwachter.
3. **Gegeven** Tailscale geïnstalleerd en ingelogd, **wanneer** de gebruiker de schakelaar aanzet, **dan** vindt
   BonzaiWork zelf het adres en de login van de Mac, legt die login vast als de enige die mag verbinden, en toont het
   commando `tailscale serve --bg <vaste poort>` met een kopieerknop. "Houd de Mac wakker" gaat mee aan (`P-KV8`).
4. **Gegeven** dat het commando `tailscale` niet te vinden is, **dan** is dat geen fout: de gebruiker typt adres en login
   zelf. De controle op het apparaat valt dan weg, en dat staat in de groep.
5. **Gegeven** het commando is uitgevoerd, **wanneer** de gebruiker op "Controleer" klikt, **dan** kijkt BonzaiWork waar
   Tailscale Serve heen wijst en belt het zijn eigen poortwachter via het adres van Tailscale.
6. **Gegeven** dat Funnel aan staat voor de poort, **dan** waarschuwt de zelftest en luistert de poortwachter niet.
7. **Gegeven** dat Tailscale Serve ergens anders heen wijst, vooral rechtstreeks naar de server, **dan** waarschuwt de
   zelftest: dan zou elk token van de desktop op afstand werken.
8. **Gegeven** dat de vaste poort al bezet is, **dan** staat dat in de groep; een andere poort kiezen gaat met
   `BONZAIWORK_REMOTE_PORT`.
9. **Gegeven** `BONZAIWORK_REMOTE=0`, **dan** is de groep verborgen en start de poortwachter nooit.

### US-2 Een iPhone koppelen (P1) [VOORSTEL]

De gebruiker verbindt zijn iPhone met zijn Mac door een code te scannen en dat op de Mac te bevestigen.

**Waarom P1.** De koppeling bepaalt wie er bij de Mac kan.
**Los te toetsen.** Tests van de poortwachter met een nagebootste server; tests van het koppelscherm; op een echte iPhone
van begin tot eind.

1. **Gegeven** telefoontoegang aan, **wanneer** de gebruiker "Koppel een iPhone" kiest en een naam geeft (bijvoorbeeld
   "iPhone werk"), **dan** toont de Mac een QR-code met een koppelcode die één keer en 2 minuten geldig is. Er bestaat dan
   nog geen token.
2. **Gegeven** een getoonde QR-code, **wanneer** het venster de focus verliest of het feedbackvenster opengaat, **dan**
   verdwijnt de code. De feedback maakt namelijk een schermfoto van het venster.
3. **Gegeven** een iPhone zonder koppeling, **wanneer** de gebruiker de app opent, **dan** staat er "Koppel met je Mac" met
   uitleg en "Scan de QR-code op je Mac".
4. **Gegeven** een geldige QR-code, **wanneer** de app hem scant, **dan** vraagt hij `Koppelen met <mac> (<host>)?`. Pas na
   "Ja" gaat er iets naar de Mac.
5. **Gegeven** "Ja" op de iPhone, **dan** toont de Mac `Koppelen met <login> op <apparaat>?`. Zonder "Koppelen" op de Mac
   komt er geen token.
6. **Gegeven** de bevestiging op de Mac, **dan** krijgt de iPhone binnen enkele seconden één keer zijn token, bewaart dat in
   de sleutelhanger, controleert de verbinding en is klaar. De gebruiker ziet het token nergens, ook niet op de Mac.
7. **Gegeven** een verlopen of al gebruikte code, **dan** werkt hij niet; de gebruiker begint opnieuw bij "Koppel een
   iPhone".
8. **Gegeven** een QR-code met een andere versie, `http://`, een pad, een query, een gebruikersnaam of een ander adres dan
   `*.ts.net`, **dan** weigert de app hem.
9. **Gegeven** dat de gebruiker de camera weigert, **dan** toont het scherm "Sta de camera toe" met een knop naar de
   iOS-instellingen van de app.
10. **Gegeven** een iPhone die al gekoppeld was, **wanneer** de gebruiker hem opnieuw koppelt, **dan** vervalt het vorige
    token van dat apparaat.
11. **Gegeven** de gewone Camera-app van iOS, **wanneer** iemand de QR-code daarmee scant, **dan** opent er niets.

**[OPEN]** Wat beide schermen tonen als de gebruiker op de Mac weigert of niet bevestigt: `OV-19`.

### US-3 Onderweg chatten en toestemming geven (P1) [VOORSTEL]

De gebruiker geeft op de telefoon een opdracht, volgt het antwoord en beantwoordt wat de AI vraagt.

**Waarom P1.** Dit is het doel van de app.
**Los te toetsen.** De proef van fase 0 op een echte iPhone; een test tegen de echte server via de poortwachter; een sessie
op een echte iPhone, ook op 4G.

1. **Gegeven** een gekoppelde iPhone en een wakkere Mac, **wanneer** de gebruiker in een project een bericht stuurt, **dan**
   werkt de AI op de Mac en komt het antwoord op de telefoon binnen terwijl het geschreven wordt, niet pas aan het eind.
2. **Gegeven** een vraag om toestemming, **wanneer** de gebruiker die op de telefoon beantwoordt, **dan** gaat de AI op de
   Mac verder.
3. **Gegeven** een vraag met velden van de AI, **dan** kan de gebruiker die ook op de telefoon beantwoorden.
4. **Gegeven** een lopende beurt, **dan** kan de gebruiker die op de telefoon stoppen.
5. **Gegeven** een foto of bestand op de telefoon, **wanneer** de gebruiker het als bijlage stuurt, **dan** komt het bij de
   sessie op de Mac aan.
6. **Gegeven** een koppeling, **dan** kan de telefoon in elk project van de Mac chatten; er is geen keuze per project
   (`OV-09`).
7. **Gegeven** het toetsenbord is open, **dan** blijven het invoerveld en de vensterbalk (bovenaan) in beeld.

**[OPEN]** Welke andere handelingen op een sessie meegaan (hernoemen, verwijderen, vertakken, terugzetten met bestanden,
groepen): `OV-16`.

### US-4 Weten dat de Mac weg is, en weer verder (P1) [VOORSTEL]

De gebruiker ziet snel of zijn Mac bereikbaar is, waarom niet, en gaat verder zodra het kan.

**Waarom P1.** Een Mac die slaapt is het gewone geval. Zonder duidelijke melding lijkt de app kapot.
**Los te toetsen.** Tests van de verbindingsstatus; op een echte iPhone met een slapende Mac, met BonzaiWork afgesloten en
met Tailscale uit.

1. **Gegeven** een slapende Mac, **wanneer** de gebruiker de app opent of ernaar terugkeert, **dan** staat er binnen 6
   seconden "Mac niet bereikbaar" met "Opnieuw proberen".
2. **Gegeven** dat scherm, **dan** noemt het de mogelijke oorzaken: de Mac slaapt; BonzaiWork is afgesloten; Tailscale
   staat uit op de Mac of de iPhone; een andere VPN staat aan op de iPhone; de Tailscale-sleutel van de Mac is verlopen.
3. **Gegeven** een app die al open was, **wanneer** er twee netwerkfouten op rij komen, **dan** verschijnt hetzelfde scherm.
4. **Gegeven** een Mac die weer wakker is, **wanneer** de gebruiker "Opnieuw proberen" kiest, **dan** controleert de app de
   verbinding, kijkt opnieuw wat de Mac kan en ververst wat er op het scherm staat.
5. **Gegeven** een lopende sessie en een app die naar de achtergrond ging, **wanneer** de gebruiker terugkomt, **dan** loopt
   het antwoord binnen 3 seconden weer mee en zijn de gemiste berichten er.
6. **Gegeven** een token dat niet meer geldt, **dan** zegt de app "Opnieuw koppelen", niet "Mac niet bereikbaar".
7. **Gegeven** dat een ander programma op de Mac de vaste poort heeft gepakt, **dan** stuurt de telefoon zijn token niet en
   zegt hij dat de Mac niet bereikbaar is.
8. **Gegeven** een netwerkfout bij het opstarten, **dan** is dat een opstartfout met een scherm, en nooit een app waarin
   functies stil ontbreken.

### US-5 Een telefoon ontkoppelen (P1) [VOORSTEL]

De gebruiker haalt een telefoon weg, ook als hij hem kwijt is.

**Waarom P1.** Een telefoontoken is een sleutel van de Mac; intrekken moet direct werken.
**Los te toetsen.** Tests van de poortwachter met een open stroom; ontkoppelen vanaf beide kanten op echte apparaten.

1. **Gegeven** gekoppelde telefoons, **wanneer** de gebruiker de groep in Settings opent, **dan** ziet hij per telefoon de
   naam, het apparaat, wanneer hij gekoppeld is en wanneer hij voor het laatst verbinding had.
2. **Gegeven** een telefoon met een lopend antwoord, **wanneer** de gebruiker op de Mac "Ontkoppelen" kiest, **dan** stopt de
   stroom binnen een seconde en komt de telefoon er niet meer in.
3. **Gegeven** "Ontkoppel deze iPhone" op de telefoon, **dan** vergeet de Mac de koppeling en wist de telefoon zijn
   sleutelhanger. Het token werkt dan niet meer via Tailscale; de server trekt het in zodra de gebruiker de groep op de Mac
   opent.
4. **Gegeven** een telefoon die 30 dagen geen verbinding had, **dan** is hij vanzelf ontkoppeld (`OV-12`).
5. **Gegeven** "Alle telefoons ontkoppelen", **dan** komt geen enkele telefoon er nog in.
6. **Gegeven** een telefoon die kwijt is en een Mac binnen bereik, **dan** is ontkoppelen op de Mac de eerste stap, daarna
   "Wis iPhone" via Zoek mijn (dat wist ook het token) en het apparaat verwijderen in de console van Tailscale.
7. **Gegeven** een telefoon die kwijt is en een Mac die niet bij de hand is, **dan** kan de gebruiker de laatste twee
   stappen op afstand doen. Het token blijft geldig tot de Mac ontkoppelt; tot dan beschermen het app-slot en de goedkeuring
   van apparaten in Tailscale.
8. **Gegeven** een telefoon die alleen uit de tailnet is gehaald, **dan** is er niets ingetrokken.

### US-6 Er komt alleen door wat nodig is (P1) [VOORSTEL]

De gebruiker kan erop rekenen dat een ander apparaat, een uitgelekt token of een vergissing de Mac niet openzet.

**Waarom P1.** Achter de poortwachter zit een server die commando's op de Mac kan laten uitvoeren.
**Los te toetsen.** Tests die als aanvaller geschreven zijn, met een nagebootste server, en een test tegen de echte server.

1. **Gegeven** een verzoek zonder token of met een onbekend token, **dan** krijgt het 401.
2. **Gegeven** een token van de desktop, **dan** werkt het niet via Tailscale, ook niet als het is uitgelekt.
3. **Gegeven** een andere login van Tailscale dan die van de Mac, **dan** krijgt elk verzoek 403.
4. **Gegeven** een gestolen telefoontoken op een ander apparaat van dezelfde gebruiker, **dan** krijgt het 403, als het
   commando `tailscale` op de Mac beschikbaar is.
5. **Gegeven** een geldig telefoontoken, **wanneer** iemand iets probeert dat niet op de lijst staat (een connectie
   toevoegen, de uitvoerstand of toegestane mappen wijzigen, een bestand schrijven, skills of commando's toevoegen), **dan**
   krijgt hij 403.
6. **Gegeven** een adres met trucs erin (gecodeerde schuine strepen of punten, dubbele schuine strepen, een andere weg naar
   dezelfde functie), **dan** krijgt het 403.
7. **Gegeven** dat iemand of de AI per ongeluk Funnel aanzet, **dan** weigert de poortwachter al dat verkeer.
8. **Gegeven** te veel mislukte pogingen, **dan** krijgt die login of dat adres een tijd lang 429.

### US-7 Lezen op de telefoon (P2) [VOORSTEL]

De gebruiker leest onderweg wat er in BonzaiWork staat.

**Waarom P2.** Hoort bij het doel, maar chatten werkt zonder.
**Los te toetsen.** Op een echte iPhone; de lijst van de poortwachter in tests.

1. **Gegeven** een gekoppelde iPhone, **dan** kan de gebruiker sessies en hun geschiedenis lezen, bestanden van een project
   bekijken, en Voor jou, Taken, My agent, teamkennis en routines lezen.
2. **Gegeven** een link in een antwoord, **wanneer** de gebruiker erop tikt, **dan** opent die in een venster binnen de app.
3. **Gegeven** projectgegevens op de Mac (beschrijving, kleur, vastgezet, archief, notities bij sessies, links), **dan** ziet
   de telefoon die niet: zijn eigen gegevens beginnen leeg (`P-K13`). Een deel daarvan is er zonder aanpassing ook niet in te
   vullen (BG-18).

### US-8 Zien wat alleen op de Mac kan (P2) [VOORSTEL]

De gebruiker ziet dat een functie bestaat, en dat hij er de Mac voor nodig heeft.

**Waarom P2.** Zonder reden lijkt een knop die niets doet een fout.
**Los te toetsen.** Schermen in de demo op 390×844 met een nagebootste telefoonlaag.

1. **Gegeven** Voor jou, Taken, routines, My agent of teamkennis, **wanneer** de gebruiker iets wil wijzigen, **dan** staat dat op slot
   met "Doe dit op je Mac".
2. **Gegeven** connecties, uitvoerstand, toegestane mappen, skills, commando's en instructies van een project, **dan** staan ze op
   slot met dezelfde reden. De instructies zijn wel te lezen.
3. **Gegeven** een project maken, hernoemen of verwijderen, **dan** staat dat op slot.
4. **Gegeven** een Mac waarop de eerste start niet is afgemaakt, **dan** toont de telefoon niet die eerste start maar "Rond
   de installatie af op je Mac".
5. **Gegeven** een map kiezen, iets tonen in Finder of een map openen, **dan** is dat er niet: het heeft op een telefoon geen
   betekenis.
6. **Gegeven** een melding van de server over deze computer, **dan** gebruikt de telefoon een eigen tekst die over de Mac
   gaat. Een zin als "Restart Bonzai." klopt op de telefoon niet.

### US-9 Mijn telefoon is geen open deur (P1) [VOORSTEL]

Wie de ontgrendelde telefoon van de gebruiker pakt, zit niet meteen op zijn Mac.

**Waarom P1.** Zonder app-slot is een ontgrendelde telefoon genoeg om de AI op de Mac opdrachten te geven.
**Los te toetsen.** Alleen op een echte iPhone, met Face ID.

1. **Gegeven** een gekoppelde iPhone, **wanneer** de gebruiker de app opent, **dan** vraagt die Face ID of de toegangscode.
2. **Gegeven** een app die 5 minuten op de achtergrond stond, **wanneer** de gebruiker terugkeert, **dan** vraagt hij het
   opnieuw.
3. **Gegeven** een nieuwe koppeling, **dan** zegt het koppelscherm eerlijk wat een gekoppelde telefoon kan: in elk project
   chatten en de AI op de Mac commando's laten uitvoeren.

### US-10 De Mac bereikbaar houden (P2) [VOORSTEL]

De Mac blijft wakker zolang hij aan de stroom hangt, zodat de telefoon hem kan vinden.

**Waarom P2.** De app werkt zonder, maar dan slaapt de Mac als de gebruiker weg is.
**Los te toetsen.** Op een echte MacBook, aan de stroom en op de accu.

1. **Gegeven** "Houd de Mac wakker" aan en netstroom, **dan** slaapt de Mac niet vanzelf in, ook niet als het venster van
   BonzaiWork dicht is.
2. **Gegeven** de accu, **dan** mag de Mac slapen.
3. **Gegeven** een dichtgeklapt deksel, **dan** slaapt de Mac altijd, behalve aan de stroom met een extern scherm,
   toetsenbord en muis. BonzaiWork kan dat niet tegenhouden.
4. **Gegeven** het venster is gesloten, **dan** blijft BonzaiWork draaien en bereikbaar. **Gegeven** afsluiten (⌘Q), **dan**
   niet.
5. **Gegeven** een Mac die herstart is en waar niemand is ingelogd, **dan** is hij niet bereikbaar.

### US-11 Telefoontoegang weer uitzetten (P2) [VOORSTEL]

De gebruiker sluit de deur zonder zijn koppelingen kwijt te raken.

**Waarom P2.** Ontkoppelen (US-5) sluit de deur ook; dit is de snelle, tijdelijke weg.
**Los te toetsen.** Tests van de poortwachter; met de hand op de Mac.

1. **Gegeven** een verbonden telefoon, **wanneer** de gebruiker de schakelaar uitzet, **dan** sluiten de poort en alle open
   verbindingen, en toont de telefoon "Mac niet bereikbaar".
2. **Gegeven** een sessie die op de Mac bezig is, **dan** loopt die gewoon door.
3. **Gegeven** de schakelaar uit, **dan** biedt de Mac `tailscale serve reset` aan, zodat geen ander programma op die poort
   het verkeer krijgt.
4. **Gegeven** de schakelaar weer aan, **dan** werken de bestaande koppelingen nog.

### US-12 Telefoon en Mac passen bij elkaar (P2) [VOORSTEL]

De gebruiker krijgt geen half werkende schermen als één van de twee ouder is.

**Waarom P2.** Speelt pas na de eerste nieuwe versie.
**Los te toetsen.** Tests van de versiecontrole met een te oude en een te nieuwe Mac.

1. **Gegeven** een Mac die ouder is dan de telefoon aankan, **dan** toont de app vóór al het andere "Werk BonzaiWork op je Mac
   bij".
2. **Gegeven** een Mac die nieuwer is dan de telefoon aankan, **dan** toont hij "Werk de app bij via TestFlight".
3. **Gegeven** een passende versie, **dan** start de app gewoon.

### US-13 De app krijgen via TestFlight (P2) [VOORSTEL]

Een tester installeert de app met een uitnodiging en houdt een werkende versie.

**Waarom P2.** Nodig om de app te gebruiken, maar te bouwen en te toetsen zonder.
**Los te toetsen.** De eerste upload met de hand (fase 0c), daarna een upload door de CI.

1. **Gegeven** een uitnodiging, **wanneer** de tester die in TestFlight aanneemt, **dan** kan hij de app installeren.
2. **Gegeven** een promotie naar `main`, **dan** komen de desktop-release en de TestFlight-build van dezelfde commit.
3. **Gegeven** dat er niets verandert, **dan** komt er toch uiterlijk elke 8 weken een nieuwe build, want een build werkt 90
   dagen.
4. **Gegeven** iemand zonder uitnodiging, **dan** is er geen app te vinden.

### US-14 Feedback sturen vanaf de telefoon (P3) [VOORSTEL]

De gebruiker meldt een probleem dat hij op de telefoon ziet.

**Waarom P3.** Feedback kan ook op de Mac.
**Los te toetsen.** Tests van het feedbackvenster zonder schermfoto en logs.

1. **Gegeven** de iPhone-app, **wanneer** de gebruiker feedback stuurt, **dan** opent alleen het formulier op GitHub, zonder
   schermfoto en logs. Die zouden van de Mac zijn, niet van de telefoon (`P-K12`).

## 7. Functionele eisen

Alles in dit hoofdstuk is **[VOORSTEL]**. "Het systeem" is de iPhone-app, de poortwachter en BonzaiWork op de Mac samen.

### A. Basis [VOORSTEL]

- **FR-001** De iPhone-app bevat alleen de schermen. Bestanden van projecten, My agent en teamkennis, de engine en de Bonzai Key
  staan er nooit op (`P-K1`, E5).
- **FR-002** De app toont dezelfde schermen als de desktop-app, uit dezelfde code, en laadt ze niet van een externe pagina
  (`P-K6`). Of dat zo blijft nu er een eigen telefoonontwerp komt: `OV-14`.
- **FR-003** De telefoon verbindt alleen via Tailscale Serve, over HTTPS, met `https://<mac>.<tailnet>.ts.net`. De app vraagt
  geen uitzondering op de netwerkbeveiliging van iOS en geen toegang tot het lokale netwerk (`P-K2`, P§6.4).
- **FR-004** De server van BonzaiWork blijft alleen op de Mac zelf luisteren. Tailscale Serve wijst naar de poortwachter,
  nooit naar de server (`P-K3`).
- **FR-005** De poortwachter luistert op een vaste poort op de Mac zelf (`127.0.0.1`), onder 49152, omdat macOS voor zover bekend
  de hogere poorten zelf uitdeelt. `BONZAIWORK_REMOTE_PORT` kiest een andere. De standaardpoort is niet gekozen (P§6.2; `OV-17`).
- **FR-006** Er verandert niets aan bestanden van OpenWork; `PATCHES.md` krijgt geen nieuwe rij (`P-K10`, E3).
- **FR-007** Zonder Mac doet de app niets, behalve dat zeggen. Hij bewaart geen sessies of bestanden om offline te lezen
  (`P-K1`).

### B. Aanzetten op de Mac [VOORSTEL]

- **FR-008** Telefoontoegang staat standaard uit. Uit betekent dat de poortwachter niet luistert (`P-K8`).
- **FR-009** `BONZAIWORK_REMOTE=0` verbergt de groep in Settings en houdt de poortwachter uit, wat de gebruiker ook koos
  (P§6.6).
- **FR-010** Bij het aanzetten zoekt het systeem het adres en de login van de Mac op bij Tailscale. De verwachte login komt
  uit de Mac zelf en nooit uit het eerste verzoek dat binnenkomt, anders bepaalt de eerste beller wie er mag (P§5.8).
- **FR-011** Is het commando `tailscale` er niet, dan typt de gebruiker adres en login. De groep zegt dan dat de controle op
  het apparaat ontbreekt (P§6.1).
- **FR-012** Het systeem zoekt het commando in deze volgorde: `/Applications/Tailscale.app/Contents/MacOS/Tailscale`,
  `/usr/local/bin/tailscale`, `/opt/homebrew/bin/tailscale`, daarna het zoekpad. Een app die uit Finder start, kent het
  zoekpad van de shell niet (P§6.1).
- **FR-013** De groep toont het commando `tailscale serve --bg <vaste poort>` met een kopieerknop. De gebruiker voert het
  zelf uit (`P-KV9`; `OV-08`).
- **FR-014** De groep toont: de schakelaar, het adres, het commando, de zelftest met waarschuwingen, "Koppel een iPhone", de
  lijst van telefoons, "Ontkoppelen", "Alle telefoons ontkoppelen" en "Houd de Mac wakker" (P§5.4, P§6.1).
- **FR-015** De groep meldt een bezette poort (P§10).

### C. De zelftest [VOORSTEL]

- **FR-016** "Controleer" leest de instelling van Tailscale Serve en belt de poortwachter via het adres van Tailscale. Of een
  Mac zijn eigen adres zo bereikt, is niet nagegaan; anders test de gebruiker vanaf de iPhone **[NIET GEMETEN]** (P§7.1).
- **FR-017** De zelftest waarschuwt als Funnel aan staat voor de poort. De poortwachter luistert dan niet (P§6.1).
- **FR-018** De zelftest waarschuwt als Tailscale Serve ergens anders heen wijst dan naar de poortwachter, vooral naar de
  server (P§6.1).
- **FR-019** De zelftest waarschuwt als Tailscale Serve naar de poortwachter wijst terwijl die niet luistert. Door `--bg`
  blijft die instelling namelijk na een herstart staan (P§6.1, P§7.1).

### D. Koppelen [VOORSTEL]

- **FR-020** Een koppelcode ontstaat pas na "Koppel een iPhone" op de Mac, is 128 bits willekeurig, werkt één keer en is 2
  minuten geldig (P§5.2).
- **FR-021** De QR-code bevat een versienummer, het adres, de koppelcode en de naam van de Mac, en nooit een token. De inhoud
  is geen link, zodat de Camera-app van iOS er niets mee opent (P§5.2).
- **FR-022** De QR-code verdwijnt als het venster de focus verliest of het feedbackvenster opengaat (P§5.2).
- **FR-023** De app scant alleen zelf, en accepteert alleen versie 1 met een adres dat past op
  `^https://[a-z0-9-]+\.[a-z0-9-]+\.ts\.net(:\d+)?$` (P§5.2).
- **FR-024** De app vraagt de gebruiker om bevestiging met de naam en het adres van de Mac vóór hij de code gebruikt (P§5.2).
- **FR-025** Er is geen webadres of app-link om te koppelen, anders kan elke website of app een koppeling aanbieden (P§5.2).
- **FR-026** De poortwachter legt bij de code vast welke login en welk apparaat hem inruilden, en de Mac toont die in de vraag
  om te bevestigen (P§5.2).
- **FR-027** Het telefoontoken ontstaat pas na "Koppelen" op de Mac. Een gelekte QR-code alleen geeft dus geen toegang
  (`P-K4`, `P-K7`).
- **FR-028** Het telefoontoken heeft altijd scope `collaborator` en een label met de naam van de telefoon. Bij de server zelf is dat
  ruim: bestanden schrijven, connecties met een lokaal commando toevoegen, en de configuratie, plug-ins, skills, uitvoerstand en
  toegestane mappen wijzigen. Alleen de lijst van de poortwachter beperkt dat. Routes met het host-token gebruiken, tokens maken
  of intrekken en projecten maken of verwijderen kan het bij de server ook niet (P§5.5). De schermen op de Mac kunnen geen
  andere rechten kiezen en krijgen het token niet te zien (P§5.2).
- **FR-029** De telefoon vraagt elke 2 seconden of de Mac bevestigd heeft en krijgt het token één keer (P§5.2).
- **FR-030** Opnieuw koppelen van hetzelfde apparaat laat het vorige token van dat apparaat vervallen (P§5.2).
- **FR-031** Zonder toestemming voor de camera toont het koppelscherm "Sta de camera toe" met een knop naar de iOS-instellingen
  (P§5.2).
- **FR-032** Koppelgegevens plakken kan alleen in een ontwikkelbuild. In TestFlight bestaat dat veld niet, zodat de gegevens
  niet via het klembord gaan (P§5.2).
- **FR-033** De koppelschermen zeggen dat een gekoppelde telefoon in elk project kan chatten en de AI op de Mac commando's kan
  laten uitvoeren (P§5.5, P§10).
- **FR-034** De Mac bewaart per telefoon: het id van het token bij de server (nodig om het in te trekken), de naam,
  het apparaat, de login, wanneer hij gekoppeld is, wanneer hij voor het laatst verbinding had, en een onomkeerbare vingerafdruk van het token; nooit het token zelf (P§6.1).

### E. Token en app-slot op de telefoon [VOORSTEL]

- **FR-035** De telefoon bewaart zijn token en de sleutel voor het bewijs van de poortwachter alleen in de sleutelhanger van
  iOS: alleen op dit apparaat, alleen leesbaar als het ontgrendeld is, en niet mee naar iCloud (P§5.3).
- **FR-036** Het token staat nooit op het scherm, in een adres, in een log, in een foutmelding of in andere opslag van de app
  (P§5.3).
- **FR-037** De app vraagt Face ID of de toegangscode bij openen en na 5 minuten op de achtergrond (P§5.3).

### F. Verbinding [VOORSTEL]

- **FR-038** De telefoon stuurt zijn token pas nadat de Mac bewezen heeft dat hij de echte poortwachter is: bij opstarten, bij
  terugkeer naar de voorgrond en na een netwerkfout. Een ander programma dat de vaste poort pakt, krijgt het token zo niet
  (P§5.8).
- **FR-039** Bij het opstarten kijkt de app eerst of de koppeling nog geldt, dan of de versies passen, en pas daarna wat de
  Mac kan. De huidige manier om te kijken wat de server kan, telt "geen toegang" namelijk als "deze functie bestaat"
  (P§6.3; `code`).
- **FR-040** De app kent vier standen voor de hele app: verbonden, aan het controleren, onbereikbaar en ontkoppeld (P§6.3).
- **FR-041** De app is onbereikbaar na een mislukte controle (5 seconden) of na twee netwerkfouten op rij, zonder dan eerst nog te
  controleren (P§6.3, P§9; §13, K20).
- **FR-042** Onbereikbaar toont "Mac niet bereikbaar", de vijf mogelijke oorzaken en "Opnieuw proberen", ook als de app al
  draaide (P§6.3).
- **FR-043** Lukt opnieuw proberen, dan kijkt de app opnieuw wat de Mac kan en ververst hij zijn gegevens (P§6.3).
- **FR-044** Een ongeldig token geeft "Opnieuw koppelen", en nooit "Mac niet bereikbaar". Daarvoor moet elk antwoord van de
  poortwachter, ook een weigering, voor de app leesbaar zijn (P§5.8).
- **FR-045** Bij terugkeer naar de voorgrond breekt de app de oude stroom af, verbindt meteen opnieuw en haalt gemiste berichten
  uit de geschiedenis. Wachten op de oude stroom kan eindeloos duren (P§6.3).
- **FR-046** De app doet niets op de achtergrond; iOS schort hem na enkele seconden op (P§4, P§5.3).
- **FR-047** Een opstartfout op de telefoon geeft een scherm: "Koppel met je Mac", "Mac niet bereikbaar", "Opnieuw koppelen" of
  een van de twee bijwerkschermen. Nu toont de app bij een opstartfout alleen kale tekst (P§6.3; `code`).

### G. Wie er langs de poortwachter mag [VOORSTEL]

De poortwachter controleert elk verzoek in deze volgorde: het gevraagde adres, Funnel, de voorafgaande vraag van de browser, de
controle of hij er is, de login, koppelen, het token, het apparaat, de lijst, doorsturen (P§5.8). De telling van te veel
pogingen (FR-055) heeft daar geen plek; ze hoort na de login en vóór koppelen en token (afgeleid).

- **FR-048** De poortwachter luistert alleen als telefoontoegang aan staat, het adres en de verwachte login bekend zijn en
  Funnel uit staat voor zijn poort (P§5.8).
- **FR-049** Een verzoek voor een ander adres dan het ingestelde `<mac>.<tailnet>.ts.net` (met poort als die niet 443 is) krijgt
  403 (P§5.8).
- **FR-050** Verkeer via Funnel wordt altijd geweigerd, met 403. Funnel gebruikt hetzelfde adres, dus de controle op het adres
  vangt het niet (P§5.8, P§9; §13, K1).
- **FR-051** De voorafgaande vraag van de browser beantwoordt de poortwachter zelf, zonder token en zonder login. Verder werkt
  zonder login van Tailscale alleen de controle of de poortwachter er is. Een andere login dan de verwachte
  krijgt 403 (P§5.8).
- **FR-052** Zonder gekoppeld telefoontoken krijgt een verzoek 401; alleen koppelen werkt zonder. Een ongeldige, gebruikte of verlopen
  koppelcode wordt geweigerd; met welke status zegt het plan niet (`OV-17`). Tokens van de desktop zijn hier
  onbekend; een verzoek met het host-token krijgt 403 (P§5.8, P§9; §13, K2).
- **FR-053** De poortwachter weigert het wijzigen van connecties, uitvoerstand, mappen, skills, commando's en instructies, ook als een
  scherm het aanbiedt. De alleen-lezen-stand van de schermen is niet de grens, want de app doet die wijzigingen nu ook zonder host-token (P§5.5; `code`).
- **FR-054** De poortwachter vergelijkt het apparaat achter elk verzoek met het apparaat van het koppelen. Een ander apparaat krijgt
  403. De uitkomst mag hij kort onthouden per adres van een apparaat, niet per verbinding: die komt van Tailscale Serve (P§5.8;
  §13, K21).
- **FR-055** Te veel mislukte pogingen, per login en per adres, geven een tijd lang 429. De grens is niet gekozen (P§5.8;
  `OV-17`).
- **FR-056** Verzoeken vanaf een andere webpagina dan de app zelf worden geweigerd (P§5.8). Een verzoek dat geen webpagina als herkomst
  noemt, zoals de zelftest van de Mac, valt hier niet onder (afgeleid).
- **FR-057** De poortwachter geeft alleen de kopregels door die de server nodig heeft. Gegevens van Tailscale en een
  meegestuurde andere werkmap komen niet bij de server of de engine (P§5.8).
- **FR-058** De poortwachter stuurt antwoorden en bijlagen door zonder ze op te sparen, zodat een antwoord woord voor woord
  binnenkomt (P§5.8).
- **FR-059** Tijdens een herstart van de server geeft de poortwachter 503, en daarna vindt hij zelf de nieuwe poort van de
  server (P§6.1, P§9).

### H. Wat erdoor mag [VOORSTEL]

- **FR-060** Wat niet op de lijst staat, krijgt 403. Elke regel van de lijst noemt een handeling en een vast adres (P§5.8).
- **FR-061** Op de lijst staan: projecten en wat de schermen daarover lezen; sessies tonen, lezen, een bericht of commando
  sturen, een beurt stoppen, een toestemmingsvraag of formulier beantwoorden; de live stroom; de lijsten van agents, commando's,
  skills en connecties in een sessie; een bijlage sturen; bestanden bekijken; de leesfuncties van BonzaiWork; de eigen
  stand opvragen en zichzelf ontkoppelen (P§5.8). De exacte adressen staan in [plan.md](plan.md).
- **FR-062** Niet op de lijst staan in elk geval: connecties, uitvoerstand, toegestane mappen, plug-ins, de configuratie, skills
  en commando's wijzigen; bestanden schrijven; de schermen van de desktop aansturen; de weg naar LiteLLM; de hulpmiddelen
  van de AI; de weg naar de oude engine v1 (P§5.8).
- **FR-063** De poortwachter ontcijfert en vereenvoudigt een adres vóór hij het vergelijkt, en weigert gecodeerde schuine
  strepen en punten, dubbele schuine strepen, omwegen naar een andere werkmap en verzoeken om een ander protocol (P§5.8).
- **FR-064** Op de lijst staat elke aanroep die de schermen op de telefoon nodig hebben voor wat in groep I "werkt", ook de aanroepen
  bij elke start en bij elk bericht die de lijst van het plan mist (P§5.8; `code`; §12, BG-10; `OV-16`).
- **FR-093** Een weigering van de poortwachter telt nooit als "deze functie bestaat". Elke route waarmee de app nakijkt wat de Mac
  kan, komt daarom door tot de server, zodat die zelf zegt of hij bestaat (afgeleid uit FR-068 en de `code`; §12, BG-10).

### I. Wat er op de telefoon kan [VOORSTEL]

| Functie | Op de iPhone in versie 1 | Reden |
|---|---|---|
| Chatten in elk project, live antwoord, toestemming geven | werkt | staat op de lijst |
| Bijlage in een sessie | werkt | staat op de lijst |
| Bestanden lezen | werkt; schrijven en uploaden naar het project niet | alleen lezen staat op de lijst |
| Voor jou, Taken, My agent, teamkennis en routines lezen | werkt; de voortgang van het ophalen van teamkennis niet (alleen van belang met teamkennis aan) | dat laatste vraagt het host-token |
| Voor jou, Taken, My agent, teamkennis en routines wijzigen | op slot: "Doe dit op je Mac" | vraagt het host-token (BG-19) |
| Voorstellen van de AI aanvaarden of weigeren | op slot: "Doe dit op je Mac" | vraagt het host-token (`code`; het plan noemt het niet; `OV-18`, BG-19) |
| Teamkennis en persoonlijke connecties | volgen de vlaggen van de Mac: met de vlag uit (eerste release) niet te zien; met de vlag aan te zien, en wijzigen op slot | `OV-18`; de vlaggen staan in [releaseschakelaars](../releaseschakelaars/spec.md) |
| Connecties, uitvoerstand, toegestane mappen, skills, commando's | op slot: "Doe dit op je Mac" | staan niet op de lijst |
| Instructies van een project | lezen werkt; wijzigen op slot: "Doe dit op je Mac" | bestanden schrijven staat niet op de lijst. De app slaat het veld nu vanzelf op, zonder host-token (`code`; het plan noemt het niet; BG-19) |
| Project maken, hernoemen, verwijderen | op slot | mag alleen met een token van de desktop |
| Projectgegevens | eigen gegevens op de telefoon, beginnen leeg; niet alles is in te vullen (BG-18) | er is geen plek op de server (`P-K13`) |
| Bonzai Key en eerste start | op slot: "Rond de installatie af op je Mac" | `P-KV6` |
| Map kiezen, tonen in Finder, map openen | verborgen | bestaat niet op een telefoon |
| Hints voor sneltoetsen | verborgen | P§6.3 noemt geen reden; een telefoon heeft meestal geen toetsenbord (afgeleid) |
| Links openen | in de app | – |
| Feedback | alleen het formulier op GitHub | `P-K12` |
| Meldingen | nee | `P-KV11` |

- **FR-065** De telefoon biedt aan wat in de tabel "werkt" en niets anders (P§6.3).
- **FR-066** Wat alleen op de Mac kan, blijft zichtbaar, staat op slot en zegt waarom. Wat op een telefoon geen betekenis heeft,
  is verborgen (P§0, P§6.3).
- **FR-067** De Mac-tekst voor alleen-lezen en de meldingen over deze computer krijgen op de telefoon een eigen versie. Nu zegt
  de app "This computer is read-only.", "The local server …" en "Restart Bonzai." (P§6.3; `code`; `OV-13`).
- **FR-068** Projectgegevens op de telefoon staan los van die op de Mac. Komt er later een plek op de server, dan gebruikt de
  telefoon die vanzelf (`P-K13`, P§6.3).
- **FR-069** Een link opent in een venster binnen de app (P§6.3).
- **FR-070** Feedback vanaf de telefoon opent alleen het formulier, zonder schermfoto en logs (`P-K12`).
- **FR-071** De app houdt het invoerveld en de vensterbalk (de balk met tabbladen bovenaan, zie
  [app-shell](../app-shell/spec.md)) in beeld en te gebruiken als het toetsenbord open is, en houdt die balk onder de
  uitsparing van het scherm (P§6.3, P§8). Dit voorstel bevat geen balk onderaan.
- **FR-072** De statusbalk van iOS volgt het thema van de app, ook als dat afwijkt van het systeem (P§6.4).
- **FR-073** Veranderingen voor de telefoon hangen af van de soort verbinding, nooit van een smal of aanraakscherm: een
  Windows-laptop met aanraakscherm draait de desktop-app. Eén uitzondering: het sneller opnieuw verbinden van FR-045 mag ook voor de
  desktop gelden, want dat herstelt bedoeld gedrag (P§6.3).

### J. Ontkoppelen [VOORSTEL]

- **FR-074** "Ontkoppelen" op de Mac haalt de koppeling weg, trekt het token bij de server in en sluit de open verbindingen van
  die telefoon. Dat laatste moet apart, omdat de server het token alleen aan het begin van een stroom controleert (P§5.4).
- **FR-075** "Ontkoppel deze iPhone" laat eerst de Mac de koppeling vergeten en wist daarna de sleutelhanger (P§5.4).
  Wat er gebeurt als de Mac niet te bereiken is, zegt het plan niet **[OPEN]** (`OV-19`).
- **FR-076** De poortwachter bewaart zelf geen host-token. Een token dat hij niet kan intrekken (ontkoppeld op de telefoon,
  verlopen, opnieuw gekoppeld) zet hij op een lijst; bij de eerstvolgende beheerhandeling op de Mac trekt het systeem precies
  die tokens in, nooit op naam. Tot dan werkt zo'n token alleen nog rechtstreeks op de Mac (P§5.4).
- **FR-077** Een telefoon die 30 dagen geen verbinding had, wordt vanzelf ontkoppeld (`P-KV13`; `OV-12`).
- **FR-078** "Alle telefoons ontkoppelen" trekt alle koppelingen in (P§5.4).

### K. Uitzetten en wakker houden [VOORSTEL]

- **FR-079** De schakelaar uitzetten sluit de poort en alle verbindingen en bewaart de koppelingen. Lopende sessies op de Mac
  gaan door (P§5.4, P§6.6).
- **FR-080** Bij het uitzetten biedt de Mac `tailscale serve reset` aan, en zegt erbij dat dit alle instellingen van Tailscale Serve
  wist, ook die van een ander gebruik (P§5.4; de waarschuwing is afgeleid).
- **FR-081** "Houd de Mac wakker" werkt alleen op netstroom, ook met het venster dicht, heeft een eigen schakelaar en gaat aan
  zodra telefoontoegang aan gaat (`P-KV8`; `OV-07`). OpenWork heeft al iets dat de computer wakker houdt, maar dat stopt als
  het venster sluit (P§3; `code`).

### L. Versies [VOORSTEL]

- **FR-082** De Mac zegt welke versie van de telefoonverbinding hij spreekt; de telefoon kent een laagste en een hoogste versie.
  Daarbuiten toont hij alleen een bijwerkscherm (P§6.3).
- **FR-083** Elke promotie naar `main` levert de desktop-release en een TestFlight-build van dezelfde commit (P§6.5).

### M. Verspreiding [VOORSTEL]

- **FR-084** De app komt alleen via interne TestFlight bij gebruikers (`P-K9`).
- **FR-085** De app is alleen voor de iPhone en alleen staand. Met iPad als doel geeft een vaste stand vermoedelijk een fout bij
  het uploaden **[NIET GEMETEN]** (P§6.4).
- **FR-086** Uiterlijk elke 8 weken komt er een nieuwe build, ook zonder wijzigingen (P§6.5).
- **FR-087** Alleen de uploadtaak, met de hand gestart op `main` en met goedkeuring, kan bij de gegevens om te ondertekenen. Een
  taak die op een pull request draait nooit: een pull request uit deze repository kan gewone geheimen lezen (P§6.5).
- **FR-088** De iOS-app heeft geen eigen schakelaar: hij bestaat alleen voor wie een uitnodiging heeft (P§6.6).

### N. Logs en de openbare repository [VOORSTEL]

- **FR-089** De poortwachter logt nooit het token, de login, wat er achter een vraagteken in een adres staat, een koppelcode of de
  inhoud van een QR-code (P§5.8).
- **FR-090** Het opschonen van feedback op de Mac herkent ook telefoontokens, adressen op `ts.net`, tailnet-adressen (`100.…`)
  en logins als `naam@github`. Nu gebeurt dat niet: een los token van 36 tekens valt onder de grens van 40 (P§6.1; `code`;
  zie [feedback](../feedback/spec.md)).
- **FR-091** In verslagen, schermafbeeldingen, tests en logs in de repository staat nooit een echte naam van een Mac of tailnet,
  een team- of accountgegeven van Apple, een token, een koppelcode of een echte QR-code. Voorbeelden gebruiken
  `mac.tail0000.ts.net` (P§6.7).
- **FR-092** Materiaal om te ondertekenen komt nooit in de repository; de lijst van genegeerde bestanden vangt het als vangnet
  af (P§6.7).

## 8. Niet-functionele eisen

Alles is **[VOORSTEL]**. "Hoe het bewaakt wordt" noemt de geplande controle; er bestaat er geen een.

| ID | Eis | Hoe het bewaakt wordt |
|---|---|---|
| **NFR-01** Niet publiek | De Mac is nooit vanaf het open internet te bereiken; Funnel-verkeer wordt altijd geweigerd | Test met de kopregel van Funnel; zelftest |
| **NFR-02** Standaard weigeren | Alles buiten de lijst krijgt 403, ook met een geldig token | Test die elke andere schrijfweg probeert, met een nagebootste én de echte server |
| **NFR-03** Geheimen | Host-, owner- en client-token komen nooit op de telefoon. Het telefoontoken staat alleen in de sleutelhanger; de Mac bewaart alleen een vingerafdruk | Tests; nalezen van logs |
| **NFR-04** Bestand van de koppelingen | Alleen leesbaar voor de gebruiker (`0600`), in één keer geschreven. Onleesbaar bestand: lege lijst en een regel in het log | Test |
| **NFR-05** Tijd tot melding | "Mac niet bereikbaar" binnen 6 seconden na openen of terugkeer; controle hoogstens 5 seconden | Op een echte iPhone |
| **NFR-06** Terug na de achtergrond | De stroom loopt binnen 3 seconden weer | Op een echte iPhone |
| **NFR-07** Ontkoppelen | Een open stroom sluit binnen 1 seconde | Test; echte iPhone |
| **NFR-08** Wachttijden | Gewone verzoeken op de telefoon hoogstens 15 seconden (desktop: 30); het commando `tailscale` hoogstens 3 seconden | Tests |
| **NFR-09** Minder verkeer | De browser onthoudt de voorafgaande vraag 600 seconden. Zonder die waarde onthoudt iOS hem 5 seconden en kost elke verversing een extra verzoek | Test op de kopregel; telling in fase 0 |
| **NFR-10** Bijlagen | Een bijlage van 50 MB gaat door zonder opsparen | Test |
| **NFR-11** Platform | iPhone met iOS 16 of nieuwer; een Mac. Windows en Linux als host noemt het plan niet | – |
| **NFR-12** Desktop ongewijzigd | De desktop-app en de demo tonen niets nieuws en missen niets, en bevatten geen iOS-code. Uitzonderingen: de groep in Settings op de Mac, en het sneller opnieuw verbinden (FR-073) | Bestaande tests; schermafbeeldingen van vóór en na |
| **NFR-13** Tweede slot in de app | De app mag alleen eigen scripts draaien en alleen met `*.ts.net` praten, voor het geval inhoud van een bestand of de AI door het opschonen heen komt | Test van die regels in fase 2 |
| **NFR-14** Privacy bij Apple | Alleen toestemming voor de camera en Face ID. De app bevat een privacymanifest: een bestand voor Apple (`PrivacyInfo.xcprivacy`) met de redenen voor de API's die Capacitor en de plug-ins gebruiken | Na de eerste upload de mail van App Store Connect nakijken |
| **NFR-15** Ontwerp | De schermen volgen `DESIGN.md`; schermafbeeldingen op 390×844 en van een iPhone met uitsparing, zonder echte namen | Schermafbeeldingen in de PR |
| **NFR-16** Harde eisen | E3, E5, E6 en E7 blijven gelden. E1 wijkt af: Tailscale is een extra app, alleen voor wie de telefoon gebruikt | Besluit van de eigenaar (`OV-02`) |
| **NFR-17** Kosten | Apple Developer Program 99 dollar per jaar. Volgens het plan: Tailscale voor persoonlijk gebruik gratis tot 6 gebruikers, bouwen op een Mac in de CI gratis zolang de repository openbaar is | – |

## 9. Kernbegrippen en toestanden

Alles is **[VOORSTEL]**; niets hiervan wordt nu ergens bewaard.

| Begrip | Wat het vasthoudt |
|---|---|
| Telefoontoegang | aan of uit, adres van de Mac, verwachte login, poort, of de noodrem aan staat, of de poortwachter luistert, wakker houden aan of uit |
| Koppelcode | de code, de naam die de gebruiker gaf, wanneer hij vervalt, wie hem inruilde (login en apparaat), of de Mac bevestigd heeft |
| Koppeling | id van het token bij de server, naam, apparaat, login, gekoppeld op, laatst gezien, vingerafdruk van het token |
| Nog in te trekken | tokens van koppelingen die weg zijn maar die de server nog kent |
| Op de telefoon, in de sleutelhanger | het telefoontoken en de sleutel voor het bewijs van de poortwachter |
| Op de telefoon, plek niet beschreven | het adres en de naam van de Mac (afgeleid: zonder adres kan de app na een herstart niet verbinden; `OV-17`) |
| Op de telefoon, in de app | eigen projectgegevens, los van de Mac |

**Telefoontoegang op de Mac**

| Toestand | Betekenis | Volgende |
|---|---|---|
| Noodrem | `BONZAIWORK_REMOTE=0`: groep verborgen, niets luistert | alleen met een andere instelling van de installatie |
| Uit | Standaard. Niets luistert; koppelingen blijven bewaard | Aan |
| Aan, luistert niet | Adres of login ontbreekt, Funnel staat aan of de poort is bezet | Aan en luistert, als de oorzaak weg is |
| Aan en luistert | Telefoons kunnen verbinden | Uit; luistert niet |

**Een koppeling**

| Toestand | Betekenis | Volgende |
|---|---|---|
| Code getoond | De Mac toont de QR-code; er is geen token | Ingeruild; verlopen na 2 minuten |
| Ingeruild | De telefoon wacht, de Mac vraagt om bevestiging | Gekoppeld; weigeren of verlopen tijdens het wachten is niet beschreven (`OV-19`) |
| Gekoppeld | De telefoon heeft zijn token | Ontkoppeld |
| Ontkoppeld | Door de Mac, de telefoon, 30 dagen stilte of opnieuw koppelen. Geen toegang meer via Tailscale | Token ingetrokken: direct bij ontkoppelen op de Mac, anders bij de volgende beheerhandeling daar |

**De verbinding op de telefoon.** De vier standen staan in P§6.3; de overgangen naar "aan het controleren" en "ontkoppeld" zijn
afgeleid.

| Van | Gebeurtenis | Naar |
|---|---|---|
| geen koppeling | app openen | scherm "Koppel met je Mac" |
| elke stand | openen, terugkeer naar de voorgrond, netwerk weer aan, "Opnieuw proberen" | aan het controleren |
| aan het controleren | de Mac antwoordt en het bewijs klopt | verbonden |
| aan het controleren | geen antwoord binnen 5 seconden, of het bewijs klopt niet | onbereikbaar; er is geen token verstuurd |
| verbonden | twee netwerkfouten op rij | onbereikbaar |
| elke stand | de Mac kent het token niet meer | ontkoppeld: "Opnieuw koppelen" |

## 10. Succescriteria

| ID | Criterium | Hoe gemeten | Stand op de peildatum |
|---|---|---|---|
| **SC-01** | De eigenaar installeert de app via interne TestFlight, koppelt met een QR-code en bevestigt op de Mac | Op een echte iPhone en Mac | Niet gebouwd, niet gemeten |
| **SC-02** | Vanaf de iPhone chatten in elk project, het antwoord live zien en een toestemmingsvraag beantwoorden | Idem, ook op 4G | Niet gebouwd, niet gemeten |
| **SC-03** | Voor jou, My agent, teamkennis en bestanden zijn te lezen; wat alleen op de Mac kan, staat zichtbaar op slot met de reden | Idem | Niet gebouwd, niet gemeten |
| **SC-04** | "Mac niet bereikbaar" binnen 6 seconden als de Mac slaapt of Tailscale uit staat | Idem, bij openen en terugkeer | Niet gebouwd, niet gemeten |
| **SC-05** | De Mac toont de gekoppelde telefoons met laatst gezien; ontkoppelen werkt direct, ook op een lopende stroom | Test en echte apparaten | Niet gebouwd, niet gemeten |
| **SC-06** | Via Tailscale komt alleen de lijst door; elke andere schrijfweg krijgt 403 | Tests als aanvaller; test tegen de echte server | Niet gebouwd, niet gemeten |
| **SC-07** | `PATCHES.md` heeft geen nieuwe rij | De bestaande controle op wijzigingen in OpenWork | Niet gebouwd |
| **SC-08** | De desktop-app en de demo zijn ongewijzigd | Bestaande tests; schermafbeeldingen | Niet gebouwd |

De eerste zeven zijn de "klaar als"-punten van P§0; SC-08 komt uit P§8.

**De fasen van het voorstel** (P§8). Elke fase is één PR, behalve fase 0 (een verslag) en 0c (buiten de repository). Er is er
geen begonnen: het verslag van fase 0 bestaat niet.

| Fase | Wat | Schatting | Klaar als |
|---|---|---|---|
| 0 | Uitzoeken op een echte Mac en iPhone, met wegwerpcode buiten de repository | 2–3 werkdagen | Er is een verslag (`docs/bonzaiwork/mobiele-app-fase0.md`) met antwoord op de vragen in §14, met nepnamen |
| 0c | Apple-account, app aanmelden, een lege build met de hand in TestFlight | loopt mee vanaf week 1 | De eigenaar heeft de lege build op zijn iPhone |
| 1 | De poortwachter, koppelen en de groep in Settings op de Mac | 8–10 werkdagen | Tests groen; tokens van de desktop geweigerd; alles buiten de lijst 403; ontkoppelen sluit een stroom binnen 1 seconde; de noodrem werkt; geen nieuwe rij in `PATCHES.md` |
| 2 | De iOS-app en de verbinding op afstand in de schermen | 13–18 werkdagen | Desktop en demo ongewijzigd; op een echte iPhone koppelen, chatten, toestemming geven, lezen en aan beide kanten ontkoppelen; 6 en 3 seconden gehaald; Face ID; toetsenbord en statusbalk kloppen |
| 3 | TestFlight via de CI | 3–5 werkdagen | De eigenaar installeert de build en doet de eerste test; alleen de uploadtaak ziet de geheimen |

De schatting geldt voor één ontwikkelaar die de code kent en ervaring heeft met Xcode en ondertekenen: samen 6 tot 9 weken, met
20% speling; zonder die ervaring een week meer. Aanmelden bij Apple als organisatie kan alleen al 2 tot 4 weken duren. De
schatting is van vóór het besluit over een eigen telefoonontwerp en telt dat niet mee.

**Eerste test na fase 3.** Een werkdag met de Mac thuis aan de stroom en de iPhone onderweg: een paar sessies op 4G, één
toestemmingsvraag, Voor jou bekijken, de app een uur op de achtergrond laten en verdergaan. Noteren wat misging en welke
schrijfacties ontbraken; dat is de invoer voor `OV-01`.

**Wat niet tegen het echte getest is** (P§9): alles. Het plan noemt vooral: de live stroom in het webvenster van iOS via
Tailscale Serve; slaap en wisselen van netwerk; of macOS een app zonder venster afremt; de varianten van Tailscale op de Mac;
wat Tailscale over het apparaat en de login zegt; goedkeuring van apparaten; Face ID; TestFlight zelf.

## 11. Randgevallen

Alles is **[VOORSTEL]**, behalve waar "nu" staat.

| ID | Situatie | Wat er gebeurt | Herkomst |
|---|---|---|---|
| RG-01 | Poort 443 van Tailscale Serve is al in gebruik | De gebruiker kiest `--https=8443`; die poort staat dan ook in de QR-code en in het adres dat de poortwachter verwacht | P§7.1 |
| RG-02 | De vaste poort is bezet | Melding in de groep; andere poort met `BONZAIWORK_REMOTE_PORT` | P§10 |
| RG-03 | Een ander programma pakt de poort terwijl Tailscale Serve er nog heen wijst | De telefoon krijgt geen geldig bewijs en stuurt geen token; de zelftest waarschuwt | P§5.8, P§10 |
| RG-04 | De server van BonzaiWork start opnieuw op een andere poort | De telefoon merkt hoogstens een korte onderbreking (503); het adres blijft gelijk | P§6.1, P§9 |
| RG-05 | De lijst van koppelingen is onleesbaar | Lege lijst en een regel in het log. De telefoons moeten opnieuw koppelen (afgeleid); hun oude tokens kent de server dan nog. Ook de sleutel voor het bewijs is weg: de telefoon krijgt geen geldig bewijs, stuurt zijn token niet en toont "Mac niet bereikbaar" in plaats van "Opnieuw koppelen" (afgeleid). Het plan geeft dan geen weg naar opnieuw koppelen (`OV-17`) | P§9 |
| RG-06 | De gebruiker scant een oude foto van de QR-code | De code is verlopen of gebruikt; er gebeurt niets | P§5.2 |
| RG-07 | Een vreemde scant de QR-code binnen 2 minuten | Zonder de juiste login van Tailscale kan hij de code niet inruilen, en de Mac vraagt nog om bevestiging | P§5.2, P§5.8 |
| RG-08 | Een andere VPN gaat aan op de iPhone | iOS zet Tailscale uit, want er kan er maar één tegelijk aan staan. "Mac niet bereikbaar" noemt het als oorzaak | P§7.2 |
| RG-09 | De iPhone wisselt van wifi naar 4G tijdens een antwoord | De app verbindt opnieuw en haalt gemiste berichten op. Of er iets ontbreekt: fase 0 **[NIET GEMETEN]** | P§8 |
| RG-10 | Een stroom blijft open maar er komt niets meer binnen | Nu merkt de app dat niet. Een bewaking komt er alleen als fase 0 laat zien dat het nodig is | P§6.3; `code` |
| RG-11 | De tester is langer dan 90 dagen zonder nieuwe build | De app opent niet meer tot er een nieuwe build is (afgeleid) | P§6.5 |
| RG-12 | Er start een tweede upload terwijl de eerste loopt | De lopende upload wordt niet afgebroken | P§6.5 |
| RG-13 | Twee builds met hetzelfde nummer | Apple weigert de tweede. De CI telt zelf door; met de hand is het nummer een tijdstempel | P§6.5 |
| RG-14 | Iemand opent nu een iOS-build van de schermen | Die zou de demo tonen: buiten de desktop-app kiest een build altijd de demo | `code`; P§3 |
| RG-15 | De Mac hangt aan de stroom met het deksel dicht, zonder scherm | De Mac slaapt; de telefoon meldt "Mac niet bereikbaar" | P§7.3 |
| RG-16 | De gebruiker wisselt op de Mac van Tailscale-account | Niet beschreven. Volgens de regels klopt de vastgelegde login dan niet meer en krijgt de telefoon 403 (afgeleid) | FR-010, FR-051 |

## 12. Bekende grenzen

Grenzen die het voorstel zelf noemt, en zwakke plekken die bij het nalezen zijn gevonden.

| ID | Grens | Gevolg | Stand |
|---|---|---|---|
| BG-01 | Een telefoontoken is in de praktijk een sleutel van de Mac. De AI draait als de gebruiker, en de goedkeuring aan de kant van de server staat in de desktop op automatisch | Wie de ontgrendelde app heeft, kan de AI commando's laten uitvoeren en de toestemmingsvraag zelf beantwoorden. Rechtstreeks bij de server, dus op de Mac zelf, kan het token nog meer: bestanden schrijven, connecties met een lokaal commando toevoegen, configuratie, skills, uitvoerstand en mappen wijzigen (FR-028). De lijst van de poortwachter beperkt de adressen, niet de AI | Aanvaard in het plan, met de plicht het de gebruiker te zeggen (FR-033). Een vangrail, geen slot |
| BG-02 | Geen afbakening per project | De telefoon ziet en gebruikt elk project | Voorstel (`OV-09`) |
| BG-03 | Het token blijft bij de server geldig tot de Mac het intrekt | Ontkoppelen vanaf de telefoon of een apparaat uit de tailnet halen trekt bij de server nog niets in | Aanvaard; via Tailscale werkt het na ontkoppelen niet meer |
| BG-04 | Een programma op de Mac zelf kan de login van Tailscale nabootsen | De controle op de login is dan geen slot, wel een extra laag naast het token | Aanvaard (P§5.8) |
| BG-05 | Zonder het commando `tailscale` is er geen controle op het apparaat | Een gestolen token werkt dan ook op een ander apparaat met dezelfde login | Aanvaard; staat in de groep |
| BG-06 | De Mac moet aan, wakker, ingelogd en met BonzaiWork open zijn | Anders doet de app niets. Een dicht deksel is niet tegen te houden | Volgt uit `P-K1` |
| BG-07 | Er is maar één VPN tegelijk op een iPhone | Met een VPN van het werk aan werkt de app niet | Van iOS |
| BG-08 | De naam van de Mac staat met HTTPS aan in openbare logboeken van certificaten | Een herkenbare naam is voor iedereen te vinden | Advies: neutrale naam |
| BG-09 | De telefoon ziet vastgezette items, archief, notities en links van de Mac niet | Sessies die op de Mac gearchiveerd zijn, staan op de telefoon gewoon in de lijst (afgeleid) | Bekend (`P-K13`) |
| BG-10 | De lijst van P§5.8 is niet volledig. De app kijkt nu bij elke start of de engine draait, zet bij elk bericht het model, en vraagt bij elke start of de server projectgegevens bewaart; die aanroepen staan er niet op | Zonder aanvulling lijkt op de telefoon de engine gestopt terwijl de Mac werkt, en mislukt versturen. Een weigering (403) op de vraag naar projectgegevens telt als "bestaat": de app zoekt ze dan op de server, waar ze niet zijn, en de projectlijst mislukt (afgeleid uit de code) | Oplossen in fase 1 (FR-064, FR-093) |
| BG-11 | Ruime leesrechten "alles onder een project" laten ook de configuratie en een export door | De telefoon kan meer lezen dan bedoeld (afgeleid uit de code) | Adressen één voor één noemen in fase 1 |
| BG-12 | Vóór elk bericht bereidt de Mac nu de beurt voor, ook met teamkennis uit: eigen wijzigingen in My agent vastleggen (of alleen ophalen als er in die map een andere sessie loopt), de beurt aanmelden, de vaste context voor de AI verversen, en de teamkennis bijwerken als die er is. Een beurt met verouderde teamafspraken stopt daar. Dat vraagt het host-token | Op de telefoon valt die hele stap stil weg, dus ook in de eerste release. De server controleert zelf ook op verouderde teamafspraken; wat het wegvallen betekent voor de geschiedenis van My agent en de context, is niet uitgezocht | **[OPEN]** (`OV-18`) |
| BG-13 | Alle telefoons delen één sleutel voor het bewijs van de poortwachter | Een ontkoppelde telefoon kent hem nog, en zou zich als poortwachter kunnen voordoen als hij ook de poort op de Mac had (afgeleid) | **[OPEN]** (`OV-17`) |
| BG-14 | Meldingen op de achtergrond bestaan niet | De gebruiker ziet pas dat de AI op hem wacht als hij de app opent | Voorstel (`OV-10`) |
| BG-15 | Nieuwe versies van Capacitor en plug-ins met één beheerder | Kan de bouw vertragen; terugval op de vorige versie staat in het plan | Keuze in fase 2 |
| BG-16 | De sleutel voor het bewijs en het host-token staan in bestanden die elk programma van dezelfde gebruiker kan lezen, ook de AI met een shell | Het bewijs en de bevestiging op de Mac houden zo'n programma niet tegen (afgeleid uit het voorstel en de code). Wel tegengehouden: andere gebruikers van de Mac en apparaten buiten de tailnet | Een vangrail, geen slot. Voor het host-token geldt dit nu al ([engine-en-toegang](../engine-en-toegang/spec.md)) |
| BG-17 | De app zet nu, één keer per project en per apparaat, projecten zonder standaardmodel of met het oude automatische model uit zichzelf op Auto. Een nieuwe telefoon heeft dat nog voor geen enkel project gedaan | Komt de aanroep door, dan wijzigt koppelen instellingen van projecten op de Mac. Wordt hij geweigerd, dan probeert de app het bij elke projectlijst opnieuw (afgeleid uit de code) | Op de telefoon overslaan, in fase 2 (afgeleid). Of de gebruiker er zelf een standaardmodel mag kiezen: `OV-16` |
| BG-18 | De schermen zetten beschrijving, kleur en pictogram, klant en links nu uit zodra er geen host-token is, ook als die gegevens alleen op het apparaat staan. Vastzetten, archiveren en notities zijn daar niet aan gekoppeld (`code`) | Zonder aanpassing blijven de beschrijving, het uiterlijk, de klant en de links van een project op de telefoon altijd leeg of standaard | **[OPEN]** (`OV-21`) |
| BG-19 | De schermen van Voor jou, Taken en Routines, de kaarten met voorstellen van de AI en het veld met de instructies van een project kijken nu niet of er een host-token is (`code`) | Zonder aanpassing staan de knoppen er gewoon, en mislukken ze pas bij het klikken. In het veld kan de gebruiker typen, en mislukt het vanzelf opslaan | Op slot bouwen in fase 2 (FR-066) |

## 13. Waar de bronnen elkaar tegenspreken, en wat deze specificatie aanhoudt

De nummers hier zijn van deze specificatie; keuzes van het plan heten `P-K…`.

**Binnen het plan**

| # | Wat de bronnen zeggen | Deze specificatie houdt aan |
|---|---|---|
| K1 | P§5.8 zegt bij de login dat verkeer via Funnel "alles behalve de ping" geweigerd krijgt; bij Funnel zelf: "altijd" | Altijd weigeren (FR-050): die controle komt eerder |
| K2 | P§8 zegt dat het owner-token en het host-token 403 krijgen; P§9 zegt "desktop-token 401" | Een onbekend token 401, een verzoek met het host-token in zijn eigen kopregel 403 (FR-052) |
| K3 | "Lezen werkt" (P§0, `P-K5`) tegenover "de telefoon begint leeg" (`P-K13`) | Beide: inhoud lezen werkt, projectgegevens van de Mac ontbreken (FR-068) |
| K4 | P§3 telt 50 beheerroutes, P§5.5 noemt er 56 | Geen van beide: er zijn sindsdien routes bij gekomen. De lijst wordt in fase 1 opnieuw gemaakt (FR-064) |
| K5 | P§0 belooft de melding binnen 6 seconden zonder onderscheid; P§8 zegt "na openen of terugkeer" | Na openen of terugkeer (NFR-05). Tijdens gebruik kan het langer duren: twee fouten van elk hoogstens 15 seconden |
| K6 | De poortwachter bewaart alleen de vingerafdruk van het token (P§5.2), maar moet het token zelf nog één keer aan de telefoon geven | Hij moet het tussen bevestigen en ophalen kort vasthouden. Hoe lang zegt het plan niet (`OV-17`) |
| K20 | P§6.3 laat twee netwerkfouten op rij een nieuwe controle starten; de test in P§9 zegt "twee netwerkfouten of een mislukte ping → onbereikbaar" | Twee fouten geven meteen onbereikbaar (FR-041): dat is de toetsbare regel |
| K21 | P§5.8 controleert het apparaat "per nieuwe verbinding"; P§4 zegt dat alles via Tailscale Serve binnenkomt, met het adres van de iPhone alleen in een kopregel per verzoek | Controleren op het adres bij elk verzoek (FR-054). Een verbinding van Serve kan verzoeken van meer apparaten dragen (afgeleid) **[NIET GEMETEN]** |

**Het plan tegenover de code en latere besluiten**

| # | Wat de bronnen zeggen | Deze specificatie houdt aan |
|---|---|---|
| K7 | Het plan geeft alle teksten in het Nederlands en noemt de app BonzaiWork; de app is Engels (V3-2) en heet Bonzai (V3-14) | De Nederlandse teksten zijn werkteksten. Engelse teksten moeten nog gemaakt worden (`OV-13`) |
| K8 | P§6.6: het featureregister van OpenWork is niet te gebruiken omdat het via Den werkt | Achterhaald: vier functies van BonzaiWork staan nu achter vlaggen in dat register, zonder Den ([releaseschakelaars](../releaseschakelaars/spec.md)). Welke weg telefoontoegang volgt: `OV-15` |
| K9 | Het plan gaat ervan uit dat de telefoon dezelfde schermen toont; V3-11 zegt dat een telefoonweergave later komt, met een eigen ontwerp | Niet te verenigen zonder keuze (`OV-14`) |
| K10 | "Vandaag" als scherm en tabblad | Nu Voor jou ("For you") en Taken ("Tasks") |
| K11 | Toegestane modellen per project als gegeven op de telefoon | Bestaat niet meer; de app ruimt dat veld alleen nog op ([modellen](../modellen/spec.md)) |
| K12 | De foutmelding "Dit apparaat is alleen-lezen." | Nu "This computer is read-only."; in Settings "This device is read-only. Ask this computer’s administrator for access." Beide passen niet op een telefoon (FR-067) |
| K13 | De tabbalk (hier: de vensterbalk, bovenaan) is 56 pixels hoog | Nu 50 pixels; de vorm die tijdens het laden staat is nog 56. Het probleem (de uitsparing van het scherm eet hoogte van de balk) bestaat nog, de maten uit het plan niet |
| K14 | Het gebruikersmenu verdwijnt op de telefoon | Dat menu is nu de vaste weg naar My agent en Routines, die de telefoon juist moet kunnen lezen. Daarnaast zijn er alleen losse wegen: het commandopalet, de rij Routines in Settings en links op kaarten. Weghalen vraagt een andere vaste weg (`OV-14`) |
| K15 | De stand van "de kandidaat" van een brein staat op slot | Die functie bestaat niet meer. De voortgang van het ophalen van teamkennis vraagt nog wel het host-token |
| K16 | Een bijwerking van het brein die vooraf "stil faalt" | De stap doet nu meer: vastleggen in My agent, de beurt aanmelden, de vaste context verversen en de afspraken van het team bewaken. Dat geldt grotendeels ook met teamkennis uit (BG-12) |
| K17 | P§13: de verwijzing en de besluiten komen pas in de kennisbank na antwoord op de open vragen | De verwijzing staat er al, alleen als verwijzing; besluiten zijn er niet |
| K18 | `docs/bonzaiwork/to-do/` is de map voor besproken plannen die niet gebouwd zijn | Dit plan staat er niet en wordt er niet genoemd. Het staat alleen in de structuurlijst van `docs/bonzaiwork/README.md` |
| K19 | Vragen `P-KV1` tot en met `P-KV13` | `P-KV7` bestaat niet meer: die ging over een functie die op 4 december 2026 uit het plan is gehaald |

## 14. Open vragen

Geen enkele vraag van het plan is beantwoord. De aanbeveling van het plan geldt tot er een antwoord is.

### Vragen uit het plan aan de eigenaar

- **OV-01** (`P-KV1`) **[OPEN]** Wat moet de telefoon in de eerste versie kunnen? Aanbeveling: chatten met toestemming geven, en
  lezen. Schrijfacties later, op basis van de eerste test.
- **OV-02** (`P-KV2`) **[OPEN]** Mag Tailscale een extra app zijn, tegen E1 in? Aanbeveling: ja, alleen voor de telefoon, en
  vastleggen als besluit.
- **OV-03** (`P-KV3`) **[OPEN]** Staat het account bij Apple op naam van een persoon of een organisatie, en wie beheert het?
  Aanbeveling: organisatie, als de app ooit buiten het eigen team gaat. Dat vraagt een registratienummer voor organisaties en kost
  weken.
- **OV-04** (`P-KV4`) **[OPEN]** Welke vaste id en naam krijgt de app in TestFlight? Aanbeveling: voorlopig
  `nl.bonzaiwork.mobile`. De id ligt vast na de eerste upload; de naam niet.
- **OV-05** (`P-KV5`) **[OPEN]** Alleen interne TestFlight? Aanbeveling: ja, in deze ronde.
- **OV-06** (`P-KV6`) **[OPEN]** Mag de Bonzai Key of de eerste start vanaf de telefoon? Aanbeveling: nee.
- **OV-07** (`P-KV8`) **[OPEN]** Mag BonzaiWork de Mac wakker houden? Aanbeveling: ja, alleen op netstroom, met een eigen
  schakelaar die mee aan gaat.
- **OV-08** (`P-KV9`) **[OPEN]** Stelt de gebruiker Tailscale Serve zelf in? Aanbeveling: ja, één keer, met een kopieerknop;
  automatisch later. Past een commando in een terminal bij gebruikers die niet technisch zijn? Die vraag stelt het plan niet.
- **OV-09** (`P-KV10`) **[OPEN]** Alle projecten of alleen gekozen projecten? Aanbeveling: alle.
- **OV-10** (`P-KV11`) **[OPEN]** Een melding als de AI op je wacht? Aanbeveling: niet in versie 1.
- **OV-11** (`P-KV12`) **[OPEN]** Een eenmalige code in de QR-code in plaats van het token? Aanbeveling: ja, al in versie 1.
- **OV-12** (`P-KV13`) **[OPEN]** Na hoeveel dagen stilte ontkoppelt de Mac een telefoon? Aanbeveling: 30.

### Vragen die na het plan ontstonden

- **OV-13 [OPEN]** Wat zijn de Engelse teksten van de app, hoe heet de groep in Settings, en in welke taal staan de vragen van
  iOS om de camera en Face ID?
- **OV-14 [OPEN]** Komt het eigen telefoonontwerp van V3-11 vóór of na versie 1? Het raakt de aanname dat de schermen hetzelfde
  zijn, het gebruikersmenu en de schatting van fase 2.
- **OV-15 [OPEN]** Krijgt telefoontoegang een vlag in het featureregister, of een eigen schakelaar met noodrem zoals de agent op
  Voor jou ([agent-rondes](../agent-rondes/spec.md))?
- **OV-16 [OPEN]** Welke handelingen op een sessie horen bij chatten: een nieuwe sessie, hernoemen, verwijderen, vertakken,
  terugzetten (dat zet ook bestanden terug), groepen, een standaardmodel kiezen, inloggen bij een connectie? De app doet dit nu
  allemaal zonder host-token, dus alleen de lijst houdt het tegen.
- **OV-17 [OPEN]** Details van de poortwachter die het plan open laat: de standaardpoort, de grens en duur van 429, de codes en vorm
  van zijn fouten (ook de status bij een ongeldige koppelcode), hoe een telefoon opnieuw koppelt als de Mac zijn sleutel voor het
  bewijs kwijt is (RG-05), hoe lang hij een nieuw token vasthoudt, en één sleutel voor het bewijs of een per telefoon. Verder noemt het
  plan geen weg voor de zelf getypte login (FR-011), de zelftest (FR-016) en "Alle telefoons ontkoppelen" (FR-078), en niet waar
  de schakelaar op de Mac en het adres van de Mac op de telefoon bewaard worden. Zie [plan.md](plan.md) §5 en §7.1.
- **OV-18 [OPEN]** Wat betekent chatten zonder de stap die de Mac vóór elk bericht doet (BG-12)? Dat speelt ook in de eerste release,
  met teamkennis uit. En: met de vlag `bonzaiworkTeamKnowledge` aan vraagt akkoord op een deelkaart het host-token. Delen staat
  dan op de telefoon op slot; het plan noemt delen niet. Met de vlag uit (de eerste release) is er geen deelkaart. Zie [teamkennis](../teamkennis/spec.md).
  Ook andere voorstellen van de AI aanvaarden of weigeren gaat over dezelfde weg en vraagt het host-token, met de vlag aan of
  uit (`code`); het plan noemt dat evenmin.
- **OV-19 [OPEN]** Hoe weigert de gebruiker een koppeling op de Mac, en wat ziet de telefoon als de code verloopt terwijl hij
  wacht? En wist "Ontkoppel deze iPhone" de sleutelhanger ook als de Mac niet te bereiken is (FR-075)?
- **OV-20 [OPEN]** Wordt dit voorstel nog gebouwd, en wanneer? De eerste release is persoonlijk en voor de desktop; geen document
  zet de iPhone-app in een planning.
- **OV-21 [OPEN]** Mogen de eigen projectgegevens op de telefoon (beschrijving, kleur en pictogram, klant, links) bewerkbaar zijn,
  of staan ze net als nu zonder host-token op slot (BG-18)?

### Wat fase 0 moet uitzoeken

Geen vraag aan de eigenaar, maar een meting op een echte Mac en iPhone (P§8). Allemaal **[NIET GEMETEN]**:

- Komt een antwoord woord voor woord binnen in de app, of pas aan het eind?
- Accepteert iOS het algemene antwoord dat de server nu geeft op de voorafgaande vraag, of moet de app bij naam genoemd worden?
  Hoeveel van die vragen stuurt de app per minuut?
- Is een toestemmingsvraag vanaf de iPhone te beantwoorden?
- Komt de stroom terug na een minuut op de achtergrond en na een wissel van wifi naar 4G, zonder dat er berichten ontbreken? Blijft
  hij ooit stil hangen? Sterft een stroom waar niets over komt na een aantal seconden? Stuurt de engine een hartslag, en hoe vaak?
- Wat gebeurt er, en na hoeveel seconden, als de Mac slaapt, het deksel dicht is, het venster dicht is, BonzaiWork afgesloten is
  of Tailscale uit staat? Remt macOS een app zonder venster af (App Nap)?
  Geeft Tailscale Serve een eigen fout (502) als BonzaiWork is afgesloten?
- Loopt een open stroom door nadat het token is ingetrokken?
- Welke gegevens geeft Tailscale mee over login, apparaat en Funnel, vanaf de iPhone en vanaf de Mac zelf?
- Bereikt een apparaat van een ander lid van de tailnet de Mac niet, als de toegangsregel beperkt is?
- Vraagt iOS om toegang tot het lokale netwerk? Ziet het webvenster de app als veilige context, en werkt kopiëren
  daardoor?
- Gaat het verkeer op 4G rechtstreeks of via een tussenstation van Tailscale, en hoeveel vertraging geeft dat?
- Werkt het commando `tailscale` ook als BonzaiWork uit Finder is gestart?
- Wat betekent het voor My agent en teamkennis dat de stap vóór een bericht op de telefoon wegvalt (BG-12)?

In fase 1 en 2 komen daar bij: of een getoonde QR-code tegen schermopname te beschermen is, welke versie van Capacitor het
wordt, hoe de iOS-onderdelen met pnpm samengaan, of de sleutelhanger een eigen of een bestaande plug-in krijgt, en welke
bibliotheek de QR-code tekent. Zie [plan.md](plan.md).

## Bijlage A. Herkomst: besluiten per eis

Uit het voorstel is geen besluit in de kennisbank vastgelegd. De eerste tabel koppelt de keuzes van `mobiele-app-plan.md` aan de
eisen; de tweede noemt de besluiten van BonzaiWork die het voorstel raken.

| Keuze in `mobiele-app-plan.md` | Stand | Eisen |
|---|---|---|
| `P-K1` alleen de UI | opdracht | D-2, FR-001, FR-007 |
| `P-K2` alleen Tailscale Serve | opdracht | FR-003, FR-050, NFR-01 |
| `P-K3` poortwachter | voorstel | FR-004, FR-005, FR-048 tot en met FR-064, FR-093 |
| `P-K4` eigen token per iPhone | voorstel | FR-027, FR-028, FR-074, NFR-03 |
| `P-K5` chatten en lezen | voorstel | FR-053, FR-061, FR-065, FR-066; `OV-01` |
| `P-K6` Capacitor met ingebouwde UI | voorstel | FR-002, NFR-13; `OV-14` |
| `P-K7` QR-code, bevestigen, sleutelhanger | voorstel | FR-020 tot en met FR-037; `OV-11` |
| `P-K8` standaard uit, noodrem | voorstel | FR-008, FR-009, FR-079; K8, `OV-15` |
| `P-K9` interne TestFlight | opdracht en voorstel | FR-084 tot en met FR-087; `OV-05` |
| `P-K10` geen wijziging in OpenWork | voorstel | FR-006, SC-07 |
| `P-K11` Tailscale als extra app | open | NFR-16; `OV-02` |
| `P-K12` niets meten van de Mac | voorstel | FR-070 |
| `P-K13` projectgegevens apart | voorstel | FR-068, BG-09 |
| P§6.1 en P§7.1, zonder nummer | voorstel | FR-010 tot en met FR-012, FR-014 tot en met FR-019 |
| `P-KV9` Serve zelf instellen | open | FR-013; `OV-08` |
| P§5.4, zonder nummer | voorstel | FR-075, FR-076, FR-078, FR-080 |
| `P-KV8` wakker houden; `P-KV13` 30 dagen | open | FR-081, FR-077; `OV-07`, `OV-12` |
| P§5.8 en P§6.3, zonder nummer | voorstel | FR-038 tot en met FR-047, FR-067, FR-069, FR-071 tot en met FR-073, FR-082 |
| P§6.5 en P§6.6, zonder nummer | voorstel | FR-083, FR-088 |
| P§6.7 openbare repository | voorstel | FR-089 tot en met FR-092 |

| Besluit of eis van BonzaiWork | Id | Wat het hier betekent |
|---|---|---|
| [`eisen/harde-eisen`](../../kennisbank/knowledge/eisen/harde-eisen.md) | E1, E3, E5, E6, E7 | NFR-16, FR-001, FR-006; E1 wijkt af (`OV-02`) |
| [`besluiten/platform/ontwerpsysteem-leidend`](../../kennisbank/knowledge/besluiten/platform/ontwerpsysteem-leidend.md) | V3-11 | Een telefoonweergave komt later, met een eigen ontwerp: K9, `OV-14` |
| [`ui-v3.md`](../../ui-v3.md) | V3-2, V3-14 | Engels, en de naam Bonzai: K7, `OV-13` |
| [`besluiten/platform/eerste-release-persoonlijk`](../../kennisbank/knowledge/besluiten/platform/eerste-release-persoonlijk.md) | – | De eerste release is persoonlijk: `OV-18`, `OV-20` |
| [`besluiten/platform/specificatie-eerst`](../../kennisbank/knowledge/besluiten/platform/specificatie-eerst.md) | – | Eerst deze specificatie bijwerken, dan bouwen |
| [`architectuur/ui-app`](../../kennisbank/knowledge/architectuur/ui-app.md) | – | Zegt over dit voorstel: "nog niet gebouwd of besloten" |

Vervangen besluiten: geen.
