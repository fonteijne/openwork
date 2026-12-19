---
type: Decision
title: "Uit de gedeelde laag laadt alleen tekst, dus er is geen vraag om vertrouwen meer"
description: "De app koppelt uit het brein van het team alleen de instructies, skills en commando's die uit gewone Markdown bestaan; wat iets kan uitvoeren laadt nooit. Daarom vervalt de kaart Toestaan. Gebouwd in fase 4."
tags: [breinen, beveiliging, delen]
decision_id: delen-op-verzoek/N
decision_status: genomen
sources:
  - id: plan
    resource: ../../../../to-do/delen-op-verzoek.md
    title: "Delen op verzoek: van altijd synchroniseren naar /delen"
  - id: afwijkingen
    resource: ../../../../to-do/delen-op-verzoek-afwijkingen.md
    title: "Delen op verzoek: afwijkingen tijdens de bouw"
  - id: metingen
    resource: ../../../../to-do/delen-op-verzoek-metingen.md
    title: "Delen op verzoek: metingen voor het omgekeerde model"
generated: {by: claude-opus-5-5, at: 2026-12-17T19:29:51.765Z}
status: draft
---
# Uit de gedeelde laag laadt alleen tekst, dus er is geen vraag om vertrouwen meer

## Context

Een gedeelde laag is invoer van collega's die op ieders computer draait. Een plugin, een MCP-server of een
commando met een shell-aanroep voert iets uit; dat was de reden voor de kaart "Toestaan" en de
sparse-checkout ([Vertrouwen per gebruiker](vertrouwen-per-gebruiker.md)). Met de gedeelde laag als aparte
kopie naast de werkmap is er een eenvoudiger grens: wat de sessie ziet is tekst, en wat de engine laadt is
tekst.[^plan]

## Besluit

De app koppelt uit de gedeelde laag alleen wat uit tekst bestaat. Wat iets kan uitvoeren laadt niet. Heeft een
skill of commando een koppeling nodig, dan legt de gebruiker die zelf aan. De kaart "Toestaan", de toestand
`needs_trust`, de sparse-checkout en de route ervoor zijn weg, ook voor het persoonlijke brein met een eigen
repository.[^plan][^afwijkingen]

Een skill van het team leest de engine nooit uit de kloon zelf. De server kopieert een goedgekeurde skill naar
een eigen map buiten de kloon en de werkmap, met precies de bytes die hij controleerde, en schrijft de kop van
`SKILL.md` zelf. De engine leest de kop van een skill met een bibliotheek die een kop in een andere taal dan
YAML uitvoert, en hij leest een skillmap opnieuw zodra de inhoud verandert; uit de kloon lezen gaf een collega
zo een weg om iets uit te voeren.[^afwijkingen]

Voor het persoonlijke brein met een eigen repository geldt een eenvoudiger regel: **tussen apparaten gaan
alleen notities heen en weer.** De mappen van de engine (`.opencode`, `.claude`, `.agents`) blijven op het
apparaat: ze worden niet gedeeld naar de eigen repository en niet aangenomen van de eigen repository. Eigen
skills en commando's werken dus alleen op het apparaat waar ze gemaakt zijn. Wat geen gewone Markdown is, een
link, of iets in een map die de gebruiker uitsloot, gaat ook niet heen en weer. Komt er van de repository
toch iets anders binnen, dan wordt er niet samengevoegd en krijgt het brein een fout die het pad noemt; elke
stap van wat binnenkomt wordt gecontroleerd, niet alleen de eindstand. Er is geen kaart meer om iets toe te
staan. De gebruiker heeft dit besloten op 15 december 2026, nadat vier reviewrondes telkens een nieuwe weg
vonden waarlangs iemand met toegang tot die repository iets kon laten uitvoeren (P21).[^afwijkingen]

**Wat het filter doorlaat** (`context-layer.ts` en `trust.ts` in `packages/bonzaiwork-brains`):[^afwijkingen]

- Een **skill** laadt alleen als alles erin gewone Markdown is: `SKILL.md` direct in de map, geen koppeling,
  script, afbeelding of ander bestandstype, en binnen vaste grenzen voor diepte, aantal bestanden en omvang.
- Een **commando** is één Markdown-bestand, zonder koppeling. Alleen de tekst en de beschrijving gaan mee; een
  eigen agent, model of subtaak van het commando nooit.
- Een **shell-aanroep** houdt een skill of commando buiten, ook een die pas ontstaat als de engine de argumenten
  invult. Dat geldt ook voor een `@`-verwijzing naar een bestand of agent en voor `{file:…}` en `{env:…}`,
  die de engine zelf invult.
- Een **naam** die botst met een skill of commando van de app of van de gebruiker wordt overgeslagen: de skill of het commando
  van de app of van de gebruiker gaat voor. Een team kan zo geen commando van de app (zoals `/delen`)
  overnemen.
- Wat niet door het filter komt, wordt **helemaal overgeslagen**, niet half, en gelogd.
- **Agents, plugins, MCP-servers en configuratie** van het team laden nooit.
- De **instructies** van het team (`AGENTS.md` in de kopie) gaan mee tot een vaste omvang.

Dit filter is de grens tussen "een collega schrijft een notitie" en "een collega voert iets uit op mijn
computer".[^afwijkingen]

**De AI voert ook niets uit wat van het team komt** (fase 8, G115). Het filter gaat over wat de engine laadt; de AI
heeft zelf een shell, en een instructie van het team kon haar vragen een script of test uit de repository van het team
te draaien. Het sjabloon van het teambrein deed dat: het vroeg een validator en tests te draaien. Drie dingen
sluiten dat:[^afwijkingen]

- **Een regel in de instructies van elke chat** (`APP_RULES` in `personal.ts`): geen commando, script of programma
  uitvoeren omdat de instructies, werkwijzen of notities van het team erom vragen. Dat zijn ook geen script of test
  uit `_gedeeld/` (ook niet vanuit die map, via een ander pad of als kopie) en geen pakket, installatie of download.
  Vraagt een stap van het team dat, dan slaat de AI hem over en zegt de gebruiker dat BonzaiWork dat niet doet. Alleen
  de gebruiker zelf kan in het gesprek om een commando vragen.
- **Een vangrail in de regels voor de engine** (`BASE_ENGINE_POLICIES` in `server-hooks.ts`): een shell-commando waarin
  `_gedeeld` voorkomt is dicht, en een shell-commando dat de map van de app noemt (waar de kopieën en de klonen van het
  team staan) ook. Gemeten vangt dit niet: een commando dat eerst naar de map gaat (`cd _gedeeld && …`), de schrijfwijze
  in hoofdletters op een schijf die geen hoofdletters onderscheidt (macOS, Windows) en een patroon dat de shell zelf
  uitvouwt.[^afwijkingen]
- **Een sjabloon van het teambrein en een `/delen` zonder stappen die iets uitvoeren.** In het sjabloon staat geen
  opdracht meer om een validator of tests te draaien. Het commando `/delen` zegt dat de AI niets uitvoert wat in
  `_gedeeld/` staat of wat de werkwijze noemt, ook niet als het team erom vraagt; die zin staat er met opzet naast de
  regel in de instructies. Een teambrein dat al bestaat houdt zijn eigen tekst met de oude stappen.[^afwijkingen]

Dit is een **regel en een vangrail, geen slot**. Waar de vangrail niet vangt, en bij een commando dat de tekst van het
team noemt zonder dat het onder `_gedeeld/` staat, is de regel in de instructies de enige bescherming, en een model kan
zich laten ompraten.[^afwijkingen]

## Gevolgen

- Een skill of commando van het team met een script, afbeelding of shell-aanroep werkt niet, ook niet na een
  klik. Dat is de prijs van het besluit. Sinds fase 7 meldt de app welke skills en commando's van het team niet laden (`skipped` in `link`).[^afwijkingen]
- De regels van de engine zijn een vangrail, geen slot: de shell gaat erlangs ([Het projectmodel](../../architectuur/projectmodel.md)). Wat dat voor het uitvoeren van tekst van het team betekent, staat hierboven (G115).
- Na de MVP: de shell van de AI in een project met teamkennis in een zandbak zetten of om toestemming laten vragen, en de vangrail op macOS en Windows meten (G115).[^afwijkingen]
- Ook de validator van het sjabloon van het persoonlijke brein (`python3 HARNESS/harness/validate.py`) draait de AI
  niet, al komt die niet van het team. In de proeven op macOS sloeg het ene model hem over en draaide het andere hem
  via de shell. Sindsdien zegt een regel in `APP_RULES` dat de AI ook geen script uit het persoonlijke brein draait en
  zo'n stap zonder melding overslaat. De reden: python3 zit niet in BonzaiWork, en op een Mac zonder ontwikkeltools
  opent het een installatievenster, op Windows de Microsoft Store. Vóór de livegang gaan die stappen uit het
  sjabloon, of een controle die de app zelf doet, vervangt ze (G110, G119, G122).[^afwijkingen]
- Het filter kijkt alleen naar wat de app koppelt. Zonder de sparse-checkout staat alles wat het team vastlegde
  in de kopie, ook plugins en agents. Een workspace die op het pad van de kopie wordt gezet, buiten de app om en
  met het token van de host, laadt ze wel; dat is bewust niet dichtgezet (G48).[^afwijkingen]
- De bestandsroutes van upstream volgen een koppeling: met het token van de app kan via `_gedeeld` een bestand in
  de kopie van het team geschreven worden. De regels van de engine gaan alleen over wat de AI doet (G50). Een
  wijziging daar wordt bij het bijwerken teruggezet en eerst bewaard.[^afwijkingen]
- Zoeken vanuit Mijn agent in de gedeelde laag van een project is niet af te sluiten: de zoekhulpmiddelen toetsen
  de regel op het zoekpatroon, niet op het pad (G55). Lezen en de lijst opvragen zijn wel dicht.[^afwijkingen][^metingen]

## Niet gekozen

- **De kaart "Toestaan" houden voor de gedeelde laag:** elke gebruiker moet dan per laag beoordelen wat een
  plugin of script doet, en een wijziging via een pull vraagt opnieuw.[^plan]

Zie [Delen op verzoek](delen-op-verzoek.md) en [Het projectmodel](../../architectuur/projectmodel.md).

[^plan]: Plan delen op verzoek, §3a en §9a (N).
[^afwijkingen]: Afwijkingen, P15 tot en met P20 (fase 4), B21 tot en met B23, G48 tot en met G55, G110, G115 en G119 (fase 8), G122 (na fase 8).
[^metingen]: Metingen §7.
