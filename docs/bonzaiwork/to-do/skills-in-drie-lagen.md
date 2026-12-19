# Skills in drie lagen: BonzaiWork, project en persoonlijk

> **Gebouwd** (8 december 2026, fase 4 PR A van [`brein-harnas-plan.md`](../brein-harnas-plan.md) §4.1; besluit P1 in de
> [README](../README.md)). De antwoorden op de open vragen staan bij P1. Dit document blijft staan omdat de kennisbank ernaar
> verwijst; het beschrijft de stand van vóór die PR.

Stand: 7 december 2026. Dit is een plan voor later, geen bouwopdracht: het staat in [`to-do/`](./README.md)
tot het gebouwd is. Het is vastgelegd in fonteijne/openwork#59 (het bonzaiwork-brain-sjabloon en dromen),
maar hoort niet bij wat die PR bouwt, en er is niets van gebouwd. Wat nog gemeten moet worden, staat als
**[VERIFIEER]**.

## Waarom

Een skill is een werkwijze die de AI laadt als hij past. Er zijn drie soorten, elk met een eigen
eigenaar en een eigen bereik:

- **BonzaiWork-skills**: de app levert ze. Ze werken in elk project en gaan mee met een update.
- **Projectskills**: ze staan in een project, vaak een projectbrein dat met het team gedeeld wordt. Ze
  werken in dat project.
- **Persoonlijke skills**: ze staan in het brein van de agent ("Mijn agent"). Net als `SOUL.md` en
  `USER.md` horen ze in elk project mee te tellen.

Nu werken de eerste twee. De derde werkt alleen in het project "Mijn agent" zelf.

## De drie lagen

| Laag | Waar ze staan | Wie ze beheert | Waar ze moeten gelden | Nu |
|---|---|---|---|---|
| BonzaiWork | In de build (`templates/common/.opencode/skills/`, `templates/vendor/`), bij elke start geschreven naar `<state>/managed/skills/` | De app | Elk project | Gebouwd (besluit S1) |
| Project | `.opencode/skills/` in de map van het project; bij een projectbrein gedeeld via git | Het team, of de gebruiker | Dat project | Werkt: de engine leest de projectmap zelf |
| Persoonlijk | `.opencode/skills/` in het brein van de agent | De gebruiker | Elk project | Alleen in "Mijn agent" |

## Hoe het nu werkt

### BonzaiWork-skills

- `packages/bonzaiwork-brains/src/managed.ts` schrijft de skills en commando's bij elke start naar
  `<state>/managed/`. `refreshGlobalContext` in `packages/bonzaiwork-brains/src/server-hooks.ts` geeft
  die map door als `skillsDirectory`.
- `setEngineGlobalContext` in `apps/server/src/downstream-hooks.ts` maakt van `<config-map van de
  engine>/skills` een link (op Windows een junction) naar **één** map. Hetzelfde geldt voor
  `<config-map>/commands`. Eén link kan maar naar één map wijzen: dat is waarom er nu geen tweede laag
  bij kan.
- Chats mogen de config-map niet lezen of schrijven (`closedFolders`). `managedSkillFolders` staat lezen
  van `<config-map>/skills/*` wel toe, ná de deny, zodat een skill zijn bijlagen kan lezen. Gemeten in
  [fase 0 §5.1](../project-breinen-fase0.md): de skill-tool geeft het pad via de link, niet het doel.

### Projectskills

- De engine leest `.opencode/skills/` in de map van het project van de chat. Gemeten (fase 0 §5.1): bij
  dezelfde naam wint de skill van het project, ook boven die uit de config-map.
- De app toont skills en commando's als één lijst, "Werkwijzen"
  (`apps/bonzaiwork/src/features/settings/werkwijzen.tsx`). Projectskills zijn te bewerken; skills
  "voor alle projecten" alleen te lezen (`apps/bonzaiwork/src/backend/live/index.ts`, `skills`).
- In een gedeeld projectbrein komen skills van teamgenoten binnen zonder dat de gebruiker iets
  goedkeurt. `riskKind` in `packages/bonzaiwork-brains/src/trust.ts` vraagt eerst akkoord voor config,
  plugins, agents, commando's en scripts, niet voor skills. Een skill is tekst, net als een notitie; een
  commando kan shell draaien.
- Een nieuw projectbrein (het PARACODE-sjabloon, besluit S2) heeft geen skills-map. Een ouder brein kan
  nog kopieën van de `okf-*`-skills hebben; die winnen op naam.

### Persoonlijke skills

- Met de BonzaiWork-skills aan (de standaard) telt `.opencode/skills/` in het brein van de agent alleen
  in het project "Mijn agent": daar is dat brein de projectmap.
- `BONZAIWORK_MANAGED_SKILLS=0` laat de link naar `.opencode/skills/` in het brein van de agent wijzen.
  Dan werken de persoonlijke skills overal, maar zijn de BonzaiWork-skills weg (en komt het oude
  persoonlijke sjabloon terug). Het is alles of niets.
- Het sjabloon (fonteijne/bonzaiwork-brain) heeft geen `.opencode/skills/`. Wel `HARNESS/` en
  `_system/`. **[VERIFIEER]** of daar werkwijzen in staan die persoonlijke skills zouden moeten worden.
- In een ander project is de map van het brein van de agent dicht (`closedFolders`). Een chat daar komt
  er alleen bij via de `persoonlijk_brein_*`-tools.
- Dit is bewust zo gelaten in besluit S1: vraag V4 in
  [`persoonlijk-brein-herzien-onderzoek.md`](../persoonlijk-brein-herzien-onderzoek.md) ("Mogen eigen
  skills van de gebruiker in de altijd-geladen laag?") kreeg "Nu niet. Later een map in het persoonlijke
  brein die de app na controle naast de beheerde skills zet". Dit plan is dat "later".

## Gewenst gedrag

1. In elke chat gelden de BonzaiWork-skills, de persoonlijke skills en de projectskills van het project
   van de chat.
2. Bij dezelfde naam wint één laag (voorstel: project, dan persoonlijk, dan BonzaiWork; open vraag O1).
3. Een gewijzigde persoonlijke skill telt vanaf de volgende beurt, net als een wijziging in `USER.md`.
4. De app laat per skill zien uit welke laag hij komt.
5. Het staat achter een vlag, zoals elke nieuwe zichtbare functie (AGENTS.md): een schakelaar in de app
   en een uitschakeling voor de hele installatie (bijvoorbeeld `BONZAIWORK_PERSONAL_SKILLS=0`).

## Mogelijke aanpak (schets, niet besloten)

- **Eén samengestelde map.** De server bouwt `<state>/managed/skills/` uit de BonzaiWork-skills plus
  de persoonlijke skills, een submap per skill. De link in de config-map blijft naar die ene map wijzen.
  De volgorde tussen persoonlijk en BonzaiWork kiest de server bij het bouwen; het project wint nog
  steeds via de engine.
- **Kopie of link per skill.** Een link per persoonlijke skill houdt hem live. De skill-tool gaf bij de
  gemeten link het pad via de config-map, zodat de allow-regel voor bijlagen blijft werken.
  **[VERIFIEER]** of dat ook geldt voor een link ín de samengestelde map, en of de deny op de map van
  het brein van de agent dan toch raakt. Een kopie heeft dat risico niet, maar moet bijgewerkt worden.
- **Opnieuw opbouwen** in `refreshGlobalContext`, dat al voor elke beurt draait, alleen als de lijst
  skills (namen en wijzigtijden) veranderde. Een ongewijzigde map blijft staan, zodat de file watcher
  van de engine niets ziet.
- **Alternatief zonder samengestelde map:** **[VERIFIEER]** of OpenCode v2 zelf meer dan één skills-map
  in de config kent. Zo ja, dan is een tweede pad genoeg. Geen upstream-patch.
- **Botsingen** (een persoonlijke skill met de naam van een BonzaiWork-skill) toont de app bij die
  skill, met welke wint.

## Open vragen

| # | Vraag | Waarom het uitmaakt |
|---|---|---|
| O1 | Welke laag wint bij dezelfde naam? | Een gebruiker kan een BonzaiWork-skill willen vervangen; een team wil zijn projectskill boven een persoonlijke |
| O2 | Moet een persoonlijke skill eerst gecontroleerd worden voor hij overal laadt? | Het brein van de agent kan uit een repo komen (een tweede laptop). Een skill geeft de AI opdrachten in elke chat |
| O3 | Waar in het brein: `.opencode/skills/` of een eigen map (bijvoorbeeld onder `HARNESS/`)? | `.opencode/skills/` werkt nu al in "Mijn agent"; een eigen map past beter bij het sjabloon |
| O4 | Krijgt fonteijne/bonzaiwork-brain een skills-map, met een voorbeeld? | Anders weet niemand dat het kan |
| O5 | Ook persoonlijke commando's? | Dezelfde één-link-beperking geldt voor `<config-map>/commands`; een commando kan shell draaien (`commandRunsShell`), dus dan zeker met akkoord |
| O6 | Skills van teamgenoten in een projectbrein zonder akkoord laten binnenkomen? | Zo werkt het nu; een skill kan de AI in dat project sturen |
| O7 | Mag de AI een persoonlijke skill maken of aanpassen? | Via een voorstelkaart, zoals bij `USER.md`, of alleen de gebruiker |
| O8 | Waar beheert de gebruiker persoonlijke skills? | Op de pagina Agent, of in Instellingen → Voor alle projecten (nu alleen lezen) |

## Testen, als het gebouwd wordt

- Unit: de samengestelde map, de volgorde bij dezelfde naam, opnieuw opbouwen na een wijziging, de
  schakelaar en de uitschakeling.
- E2e tegen de echte engine: een persoonlijke skill is te zien en te laden in een ander project; een
  projectskill met dezelfde naam wint; een persoonlijke skill leest zijn bijlage.
- Windows: de junction en de paden (zie [`windows.md`](../windows.md)). **[VERIFIEER]**

## Bronnen

- [`README.md`](../README.md), "Genomen beslissingen": S1 (skills uit de app), S2 en S3 (de sjablonen).
- [`persoonlijk-brein-herzien-onderzoek.md`](../persoonlijk-brein-herzien-onderzoek.md) §4.2 en vraag V4.
- [`project-breinen-fase0.md`](../project-breinen-fase0.md) §5.1 (gemeten op OpenCode 2.2.6).
- Code: `packages/bonzaiwork-brains/src/managed.ts`, `server-hooks.ts` (`refreshGlobalContext`,
  `closedFolders`, `managedSkillFolders`), `trust.ts`; `apps/server/src/downstream-hooks.ts`
  (`setEngineGlobalContext`).
