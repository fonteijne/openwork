# Specificaties van BonzaiWork

Elk onderdeel van BonzaiWork heeft hier een map met twee documenten: `spec.md` zegt wat het doet en waarom,
`plan.md` zegt hoe het gebouwd is. Samen beschrijven ze het product zoals het er staat, gedetailleerd genoeg om
het eruit te herbouwen zonder de huidige code. Standaard onderdelen van OpenWork staan er niet in; van OpenWork
staat er alleen het koppelvlak dat BonzaiWork gebruikt.

| | |
|---|---|
| **Peildatum** | 25 december 2026. De code is gelezen op commit `986ab2457` (branch `nightly`). |
| **Begin hier** | [`product/spec.md`](product/spec.md): wat BonzaiWork is, de harde eisen, de begrippen en de hoofdreizen. [`product/plan.md`](product/plan.md): de architectuur in één schema, de registers over alle onderwerpen heen en de volgorde van herbouwen (§15). |
| **Besluit** | [Elk onderdeel heeft een specificatie en een plan zoals gebouwd](../kennisbank/knowledge/besluiten/platform/specificaties-voor-het-hele-product.md) (25 december 2026). |
| **Werkwijze** | Eerst de specificatie, dan het plan, dan de code en de tests, in één PR: zie `AGENTS.md` in de root, "BonzaiWork: spec-driven development". |

## De onderwerpen

De kolom "Stand" is de eerste regel van de stand uit de specificatie zelf. De merktekens staan onder
[Afspraken](#afspraken).

### Het geheel

| Onderwerp | Wat | Stand op de peildatum | Omvang | |
|---|---|---|---|---|
| [`product`](product/spec.md) | BonzaiWork, het productoverzicht | Gebouwd, in `nightly`, met uitzonderingen: vier functies staan achter een vlag die standaard uit staat, een deel werkt alleen in de demo, opnames, dicteren en leden staan overal op slot, en de mobiele app is een voorstel. De tabel in §9.2 geeft de stand per onderwerp | 14 verhalen, 63 eisen | [spec](product/spec.md) · [plan](product/plan.md) |

### Platform

| Onderwerp | Wat | Stand op de peildatum | Omvang | |
|---|---|---|---|---|
| [`upstream-fork`](upstream-fork/spec.md) | De fork van OpenWork en het aanhaakpunt | Gebouwd en in `nightly`. De fork staat op OpenWork `v0.18.66`, gemerged op 14 november 2026. | 16 verhalen, 90 eisen | [spec](upstream-fork/spec.md) · [plan](upstream-fork/plan.md) |
| [`engine-en-toegang`](engine-en-toegang/spec.md) | De engine en wat de AI mag | Gebouwd en in `nightly`. Met de standaard schakelaars staat teamkennis uit; dan geldt een kortere lijst regels en zijn de hulpmiddelen voor andere projecten er niet. | 14 verhalen, 124 eisen | [spec](engine-en-toegang/spec.md) · [plan](engine-en-toegang/plan.md) |
| [`litellm-en-keys`](litellm-en-keys/spec.md) | LiteLLM als enige provider, en de Bonzai Key | Gebouwd en in `nightly`, zonder releaseschakelaar. Verbruik en budget per project werken alleen in de demo. | 11 verhalen, 101 eisen | [spec](litellm-en-keys/spec.md) · [plan](litellm-en-keys/plan.md) |
| [`modellen`](modellen/spec.md) | Modellen kiezen | Gebouwd en in `nightly`, zonder releaseschakelaar. Alle modellen van de key, sterren, Auto op Executor en de effort-knop kwamen erbij op 18 december 2026. | 11 verhalen, 119 eisen | [spec](modellen/spec.md) · [plan](modellen/plan.md) |
| [`desktop-en-verpakking`](desktop-en-verpakking/spec.md) | De desktop-app: starten, bouwen en verpakken | Gebouwd en in `nightly`. Het verpakken bestaat sinds 1 november 2026 (PR #5), de eigen iconen en de naam in de menubalk sinds 4 december, de updater staat uit sinds 18 december en het bestand met bouwinstellingen bestaat sinds 19 december 2026. | 14 verhalen, 73 eisen | [spec](desktop-en-verpakking/spec.md) · [plan](desktop-en-verpakking/plan.md) |
| [`releaseschakelaars`](releaseschakelaars/spec.md) | Releaseschakelaars en functies op slot | Gebouwd en in `nightly`. Teamkennis en eigen opslag kregen hun vlag op 18 december 2026; die voor persoonlijke connecties kwam op 19 december en die voor projectsessies in My agent op 21 december 2026 in `nightly`. | 12 verhalen, 91 eisen | [spec](releaseschakelaars/spec.md) · [plan](releaseschakelaars/plan.md) |
| [`ontwikkelproces`](ontwikkelproces/spec.md) | Ontwikkelproces | Gebouwd en in gebruik in de repository; niets hiervan zit in de app. Een Windows-stap in de CI is een voorstel. | 17 verhalen, 140 eisen | [spec](ontwikkelproces/spec.md) · [plan](ontwikkelproces/plan.md) |
| [`frontend-contract-en-demo`](frontend-contract-en-demo/spec.md) | Het contract tussen app en backend, en de demo | Gebouwd. Teamkennis, eigen online opslag en persoonlijke connecties staan in de echte app achter schakelaars die standaard uit staan; de demo zet ze aan. | 12 verhalen, 175 eisen | [spec](frontend-contract-en-demo/spec.md) · [plan](frontend-contract-en-demo/plan.md) |

### De app

| Onderwerp | Wat | Stand op de peildatum | Omvang | |
|---|---|---|---|---|
| [`ontwerpsysteem-en-teksten`](ontwerpsysteem-en-teksten/spec.md) | Ontwerpsysteem en teksten | Gebouwd en live, zonder schakelaar. Het ontwerpsysteem is op 17 december 2026 leidend gemaakt (V3-1). | 20 verhalen, 171 eisen | [spec](ontwerpsysteem-en-teksten/spec.md) · [plan](ontwerpsysteem-en-teksten/plan.md) |
| [`app-shell`](app-shell/spec.md) | De shell van de app | Gebouwd, zonder releaseschakelaar (V3-1). Zoeken in berichten vanuit het palet werkt alleen in de demo. | 15 verhalen, 129 eisen | [spec](app-shell/spec.md) · [plan](app-shell/plan.md) |
| [`onboarding`](onboarding/spec.md) | De eerste start | Gebouwd en werkt in de echte app. Wanneer elk onderdeel in `nightly` kwam, is niet vastgesteld. | 10 verhalen, 62 eisen | [spec](onboarding/spec.md) · [plan](onboarding/plan.md) |
| [`instellingen`](instellingen/spec.md) | Instellingen van de app en van een project | Gebouwd en in `nightly`. Op slot in de echte app: verbruik, uitvoermodus, mappen buiten het project, taal, updates en plug-ins. | 9 verhalen, 107 eisen | [spec](instellingen/spec.md) · [plan](instellingen/plan.md) |

### Breinen

| Onderwerp | Wat | Stand op de peildatum | Omvang | |
|---|---|---|---|---|
| [`my-agent`](my-agent/spec.md) | My agent, het persoonlijke brein | Gebouwd en werkend in de echte app: ontstaan, sjabloon, instructies in elke sessie, hulpmiddelen, voorstelkaarten, de pagina en het project. De delen die een eigen plek online vragen, staan achter een vlag die uit staat | 14 verhalen, 164 eisen | [spec](my-agent/spec.md) · [plan](my-agent/plan.md) |
| [`my-agent-opslag`](my-agent-opslag/spec.md) | My agent: geschiedenis, vastleggen en eigen opslag | Geschiedenis, terugzetten en herstel zijn gebouwd en werken in de echte app. Eigen opslag online is gebouwd, maar staat achter een vlag die uit staat | 17 verhalen, 158 eisen | [spec](my-agent-opslag/spec.md) · [plan](my-agent-opslag/plan.md) |
| [`projecten`](projecten/spec.md) | Projecten | Gebouwd en live; onderdeel van `nightly`. De delen over het team zitten achter `bonzaiworkTeamKnowledge`, die in de eerste release uit staat. | 12 verhalen, 142 eisen | [spec](projecten/spec.md) · [plan](projecten/plan.md) |
| [`werkwijzen-en-skills`](werkwijzen-en-skills/spec.md) | Werkwijzen en skills | Gebouwd en live. De meegeleverde onderdelen en de drie lagen kwamen op 8 december 2026 (fase 4, PR A van het harnasplan). | 13 verhalen, 81 eisen | [spec](werkwijzen-en-skills/spec.md) · [plan](werkwijzen-en-skills/plan.md) |
| [`dromen`](dromen/spec.md) | Dromen | Gebouwd, werkt in de echte app en staat standaard uit: de gebruiker zet het zelf aan. Kwam met PR #59 in `nightly`, uiterlijk 8 december 2026 (`brein-harnas-plan.md`, fase 4). | 11 verhalen, 70 eisen | [spec](dromen/spec.md) · [plan](dromen/plan.md) |

### Werken in de app

| Onderwerp | Wat | Stand op de peildatum | Omvang | |
|---|---|---|---|---|
| [`sessies`](sessies/spec.md) | Sessies | Gebouwd, zonder eigen releaseschakelaar (V3-1). Zoeken in berichten werkt alleen in de demo. "Visibility" en "Share with team…" staan achter `bonzaiworkTeamKnowledge`, die standaard uit staat. | 12 verhalen, 138 eisen | [spec](sessies/spec.md) · [plan](sessies/plan.md) |
| [`chat`](chat/spec.md) | Het sessiescherm | Gebouwd en in `nightly`, zonder releaseschakelaar (V3-1). Dicteren staat op slot. | 19 verhalen, 197 eisen | [spec](chat/spec.md) · [plan](chat/plan.md) |
| [`documentpaneel`](documentpaneel/spec.md) | Het documentpaneel en bestandslinks | Gebouwd en in `nightly`, zonder eigen schakelaar (`V3-1`). Het paneel met tabbladen kwam op 18 december 2026 (stap 4e van v3), het tabblad voor webpagina's dezelfde dag (stap 6). | 11 verhalen, 66 eisen | [spec](documentpaneel/spec.md) · [plan](documentpaneel/plan.md) |
| [`voor-jou`](voor-jou/spec.md) | Voor jou | Gebouwd en in `nightly`. De onderdelen van de agent zijn gebouwd, maar staan uit tot de gebruiker ze aanzet. | 15 verhalen, 114 eisen | [spec](voor-jou/spec.md) · [plan](voor-jou/plan.md) |
| [`agent-rondes`](agent-rondes/spec.md) | De agent op Voor jou: rondes, hulpmiddelen en Microsoft 365 | Gebouwd, in `nightly`. Staat uit tot de gebruiker het aanzet. | 12 verhalen, 93 eisen | [spec](agent-rondes/spec.md) · [plan](agent-rondes/plan.md) |
| [`taken`](taken/spec.md) | Taken | Gebouwd en in `nightly`. Alles staat uit tot de gebruiker de agent aanzet. | 9 verhalen, 89 eisen | [spec](taken/spec.md) · [plan](taken/plan.md) |
| [`routines`](routines/spec.md) | Routines | Gebouwd en in `nightly`, zonder releaseschakelaar. De keuze van teamkennis per routine is gebouwd, maar staat achter `bonzaiworkTeamKnowledge`, die standaard uit staat. | 13 verhalen, 84 eisen | [spec](routines/spec.md) · [plan](routines/plan.md) |
| [`opnames`](opnames/spec.md) | Opnames (Meetings) | Op slot, in de echte app én in de demo. De schermen om opnames te lezen zijn gebouwd, maar geen gebruiker kan ze openen: overal staat een slot. | 9 verhalen, 65 eisen | [spec](opnames/spec.md) · [plan](opnames/plan.md) |
| [`feedback`](feedback/spec.md) | Feedback sturen | Gebouwd en live, zonder schakelaar. Ontworpen op 30 oktober 2026 voor issue #9. | 8 verhalen, 49 eisen | [spec](feedback/spec.md) · [plan](feedback/plan.md) |
| [`connecties`](connecties/spec.md) | Connecties van een project | Gebouwd en in `nightly`, zonder releaseschakelaar. De chips in de composer kwamen op 18 december 2026 (`14a6d9e1`), het aanmelden in de systeembrowser op 18 december (`af7a139f`), de voorgestelde connecties uit de build op 19 december (`a1f59f9a`). | 13 verhalen, 64 eisen | [spec](connecties/spec.md) · [plan](connecties/plan.md) |

### Voorstellen

| Onderwerp | Wat | Stand op de peildatum | Omvang | |
|---|---|---|---|---|
| [`mobiele-app`](mobiele-app/spec.md) | De mobiele app (voorstel) | [VOORSTEL] Niet gebouwd. Er is geen pakket, geen iOS-project, geen route, geen scherm en geen verslag van de eerste fase. | 14 verhalen, 93 eisen | [spec](mobiele-app/spec.md) · [plan](mobiele-app/plan.md) |

### Bestonden al vóór de omzetting

| Onderwerp | Wat | Stand op de peildatum | Omvang | |
|---|---|---|---|---|
| [`teamkennis`](teamkennis/spec.md) | Teamkennis en delen | Gebouwd in fase 0 tot en met 8 van delen op verzoek en samengevoegd in `nightly` (PR #68, 17 december 2026). [VLAG UIT] Sinds 18 december 2026 (PR #71) staat alles achter `bonzaiworkTeamKnowledge`, standaard uit: in de eerste release is teamkennis er niet. | 11 verhalen, 100 eisen | [spec](teamkennis/spec.md) · [plan](teamkennis/plan.md) |
| [`project-chat-root`](project-chat-root/spec.md) | Projectchats starten in de root van My agent | Gebouwd, achter een vlag die standaard uit staat [VLAG UIT]. In `nightly` sinds 21 december 2026 (PR #74, commit `5d500be4`). | 12 acceptatiegevallen | [spec](project-chat-root/spec.md) · [plan](project-chat-root/plan.md) |
| [`personal-connections`](personal-connections/spec.md) | Personal connections | Built, behind a flag that is off by default. In `nightly` since 19 December 2026 (PR #73); the build settings file and the build's suggested connections since 21 December 2026 (PR #77). | 20 acceptatiegevallen | [spec](personal-connections/spec.md) · [plan](personal-connections/plan.md) |
| [`spec-driven-development`](spec-driven-development/spec.md) | Spec check at the end of a development turn | Built and in use in the repository. In `nightly` since 19 December 2026 (merge `63dafba4`, PR #75). | – | [spec](spec-driven-development/spec.md) · [plan](spec-driven-development/plan.md) |
## Afspraken

### Wat en hoe

| | `spec.md` | `plan.md` |
|---|---|---|
| Vraag | Wat doet het, voor wie, waarom, en wat doet het bewust niet | Hoe is het gebouwd, waar staat het, hoe is het getoetst |
| Inhoud | Gedrag dat een gebruiker of beheerder kan waarnemen; regels en grenzen | Architectuur, opslag, contracten, tijden, code-kaart, tests, herbouw |
| Namen uit de code | Alleen waar een gebruiker of beheerder ze ziet, of om een begrip te koppelen (§3) | Overal, met het bestand en de naam van de functie of constante; geen regelnummers |

### De opbouw

Een `spec.md` heeft deze hoofdstukken, in deze volgorde: de tabel bovenaan (stand, peildatum, bronnen, besluiten,
grenst aan), "Hoe je dit leest", 1 In het kort, 2 Waarom, 3 Begrippen, 4 Doelen en wat er bewust niet is, 5 Wie
ermee te maken heeft, 6 Gebruikersverhalen en acceptatiescenario's, 7 Functionele eisen, 8 Niet-functionele eisen,
9 Kernbegrippen en toestanden, 10 Succescriteria, 11 Randgevallen, 12 Bekende grenzen, 13 Waar de bronnen elkaar
tegenspreken, 14 Open vragen, en bijlage A met de herkomst van de eisen.

Een `plan.md` heeft: de tabel bovenaan, "Hoe je dit leest", 1 Samenvatting, 2 Technische context, 3 Toets aan de
harde eisen, 4 Architectuur, 5 Opslag en schijfindeling, 6 Levensloop, 7 Contracten, 8 Achtergrondwerk en tijden,
9 De app, 10 Schakelaars en koppelpunten, 11 Ontwerpkeuzes en wat niet gekozen is, 12 Verschillen tussen
documentatie en code, 13 Tests en metingen, 14 Code-kaart en herleidbaarheid, 15 Herbouwen, 16 Open werk.

Het voorbeeld voor de vorm is [`teamkennis`](teamkennis/spec.md). De vier onderwerpen die al bestonden, houden hun
eigen opbouw; twee ervan zijn in het Engels.

### Nummers

| Nummer | Wat |
|---|---|
| `US-1` | gebruikersverhaal, met prioriteit en scenario's in de vorm gegeven, wanneer, dan |
| `FR-001` | functionele eis: één toetsbare regel, met de herkomst tussen haakjes |
| `NFR-01` | niet-functionele eis, met hoe ze bewaakt wordt |
| `SC-01` | succescriterium, met hoe het gemeten is en de stand |
| `RG-01` | randgeval |
| `BG-01` | bekende grens |
| `K1` | plek waar de bronnen elkaar tegenspreken, en wat de specificatie aanhoudt |
| `OV-01` | open vraag voor de eigenaar |

Een bestaand nummer verandert niet. Een nieuwe eis, een nieuw randgeval of een nieuwe grens krijgt het
eerstvolgende vrije nummer. Het plan koppelt in §14.2 elke eis aan code en tests.

### Merktekens

| Teken | Betekenis |
|---|---|
| **[DEMO]** | Werkt alleen in de demo; in de echte app is het er niet of staat het uit |
| **[OP SLOT]** | Zichtbaar in de app, maar op slot of uitgeschakeld |
| **[VLAG UIT]** | Gebouwd, maar achter een schakelaar die standaard uit staat |
| **[VOORSTEL]** | Niet gebouwd; alleen een plan |
| **[OPEN]** | De eigenaar moet nog beslissen |
| **[NIET GEMETEN]** | Niet getest op dat platform of met het echte systeem |

Zonder teken: gebouwd, en het werkt in de echte app.

### Taal en vertrouwelijkheid

De specificaties zijn in het Nederlands. Teksten van de app staan in het Engels tussen aanhalingstekens, zoals de
app ze toont. De begrippen van het hele product staan in [`product/spec.md`](product/spec.md), §3; elk onderwerp
zegt in zijn eigen §3 hoe iets in de app heet en hoe in de code.

De repository is openbaar. In een specificatie staat geen klant, prospect, partner of buitenstaander, en geen
verzonnen naam van een persoon of bedrijf; voorbeelden gebruiken rollen ("een teamlid", "de beheerder").

## Hoe deze specificaties gemaakt zijn, en wat dat wel en niet zegt

Ze zijn geschreven uit de code op de peildatum, niet uit de plannen: waar een document en de code verschillen,
volgt de specificatie de code en noemt ze het verschil (§13 van de specificatie, §12 van het plan). Elk onderwerp
is daarna door controleurs die het niet geschreven hadden, opnieuw tegen de code gelegd: op juistheid, op
volledigheid ("wat zou iemand die herbouwt moeten raden?") en op vorm. De bevindingen zijn verwerkt en een tweede
keer gecontroleerd. Daarna zijn de specificaties onderling vergeleken: dezelfde route, naam, waarde of hetzelfde
bestand mag in twee onderwerpen niet verschillend beschreven zijn, en wat het ene onderwerp naar het andere
doorschuift, moet daar staan.

Wat dat niet zegt:

- De tests zijn voor deze specificaties niet opnieuw gedraaid, tenzij een plan zegt welke wel (§13).
- Er is geen app gestart. Gedrag dat uit de code is afgeleid en niet is nagespeeld, staat er als "afgeleid".
- Wat op macOS, Windows of met een echte LiteLLM niet gemeten is, is gemerkt als niet gemeten.
- Een reden die nergens is vastgelegd, staat er als "reden niet vastgelegd". Er zijn geen redenen bedacht.
- Fouten in de code die bij het lezen opvielen, zijn beschreven als bekende grens of open vraag en niet hersteld.

## Bijhouden

- Verandert het gedrag van een onderdeel, werk dan eerst `spec.md` en `plan.md` van dat onderwerp bij en lever
  ze in dezelfde PR als de code en de tests.
- Raakt de wijziging een waarde, route of bestand dat ook in een ander onderwerp staat, werk dat onderwerp dan
  ook bij. De rij "Grenst aan" bovenaan elke specificatie zegt welke dat zijn.
- Een nieuw onderdeel krijgt een eigen map met de opbouw hierboven, een rij in deze index en een regel in de kaart
  van [`product/plan.md`](product/plan.md).
- Een specificatie die een voorstel beschrijft, blijft gemerkt als **[VOORSTEL]** tot de functie in `nightly`
  staat.
