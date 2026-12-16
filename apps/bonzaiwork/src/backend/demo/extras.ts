import { readLocalJson, writeLocalJson, writeLocal } from "~/lib/storage";

import { createLink, distinctClients, normalizeClient, sortLinks } from "../links";
import {
  BackendError,
  type Backend,
  type Member,
  type ProjectLink,
  type ProjectVisibility,
  type Recording,
  type RecordingDetail,
  type TranscriptLine,
} from "../types";

/**
 * What the v2 screens need beyond DemoState: per project a client and a visibility, the team
 * (Leden), links, and recorded meetings (Opnames) with a report and a transcript. It keeps its
 * own localStorage key, so the main demo state keeps its version. `?demo=leeg` starts empty.
 * Names are the demo's own fictional people and companies (repository confidentiality rule).
 */

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

type ProjectFields = { client: string | null; visibility: ProjectVisibility };

export type DemoExtras = {
  version: 2;
  projects: Record<string, ProjectFields>;
  members: Record<string, Member[]>;
  links: Record<string, ProjectLink[]>;
  recordings: RecordingDetail[];
};

/** The person in every demo project; matches the demo brain author ("Jij"). */
export const DEMO_YOU: Member = { id: "m-jij", name: "Jij", email: "jij@voorbeeld.nl", role: "owner", you: true };

const DEFAULT_FIELDS: ProjectFields = { client: null, visibility: "private" };

/** Clients the demo's offers, chats and files already mention, for the "Klant" suggestions. */
export const DEMO_CLIENTS = [
  "Bakkerij Van Dijk",
  "Fysiopraktijk De Linde",
  "Tegelhandel Mertens",
  "Stichting Groen Dorp",
  "Autobedrijf Hendriks",
  "Kinderopvang De Zonnebloem",
  "Drukkerij Peters",
];

// ---------------------------------------------------------------------------
// Documents the seeded sessions read and wrote (demoFileContent serves them)
// ---------------------------------------------------------------------------

export const SCREENS_PRD_PATH = "concepten/schermen-prd.md";

export const DEMO_DOCUMENTS: Record<string, string> = {
  [SCREENS_PRD_PATH]: `# Scherm-PRD nieuwe werkplek

## Dit bouwen we eerst

Een prototype waarmee we drie routes kunnen testen: je eigen werk terugvinden, een aanvraag indienen bij facilitair en een document openen en delen met je team. Elke route moet in vijf klikken of minder af zijn.

> **Bewuste keuzes**
>
> Geen persoonlijke startpagina in de eerste versie. Geen eigen zoekmachine: we gebruiken de zoekfunctie die er al is. Niets wordt automatisch gedeeld met de hele organisatie.

## Schermen

1. **Overzicht**: je recente documenten, openstaande aanvragen en de afspraken van vandaag.
2. **Aanvraag indienen**: één formulier voor facilitaire zaken, met een duidelijke status achteraf.
3. **Document**: openen, opmerkingen plaatsen en delen met je eigen team.

## Wat we meten

- Hoe lang een medewerker over elke route doet.
- Waar mensen terugklikken of afhaken.
- Of ze na afloop kunnen zeggen waar hun aanvraag staat.

## Buiten deze versie

- Koppeling met het roostersysteem.
- Een mobiele app; de schermen moeten wel werken op een telefoon.
- Rechten per afdeling; in de test werkt iedereen met dezelfde rol.
`,
  "notities/kickoff-werkplek.md": `# Kick-off nieuwe werkplek

**Datum:** maandag 23 november
**Aanwezig:** Sanne de Vries, Ahmed Yilmaz, jij

## Doel

Medewerkers van Stichting Groen Dorp vinden hun werk nu op vier plekken. De nieuwe werkplek brengt dat samen op één plek.

## Afspraken

- Eerst een klikbaar prototype, pas daarna techniek kiezen.
- Testen met zes medewerkers van verschillende afdelingen.
- Sanne maakt de schermen, Ahmed regelt de testpersonen.
`,
  "onderzoek/interviews-medewerkers.md": `# Interviews medewerkers

Zes gesprekken van een half uur, week 47.

## Wat steeds terugkomt

- "Ik weet nooit of mijn aanvraag is aangekomen." (4 van de 6)
- Documenten staan dubbel: in de mail én op de schijf.
- De startpagina van het intranet slaat bijna niemand open.

## Kansen

1. Eén plek voor aanvragen, met een status.
2. Documenten openen vanuit het werk waar ze bij horen.
3. Minder nieuws, meer eigen werk op het eerste scherm.
`,
  "planning/mijlpalen.md": `# Mijlpalen

| Wanneer | Wat |
|---|---|
| 7 december | Prototype met drie routes klaar |
| 9 december | Test met zes medewerkers |
| 14 december | Besluit over de techniek |
| januari | Eerste versie voor één afdeling |
`,
  "concepten/navigatie-schets.md": `# Navigatie (schets)

- Links: Overzicht, Aanvragen, Documenten, Team.
- Bovenaan: zoeken en je profiel.
- Geen menu's van meer dan één laag.
`,
};

// ---------------------------------------------------------------------------
// Recordings
// ---------------------------------------------------------------------------

/** Transcript rows with plausible timestamps: each line takes about as long as it is to say. */
function transcript(rows: readonly (readonly [string, string])[], startAt = 4): TranscriptLine[] {
  let at = startAt;
  return rows.map(([speaker, text]) => {
    const line = { at, speaker, text };
    at += Math.max(6, Math.round(text.split(/\s+/).length / 2.4)) + 2;
    return line;
  });
}

const INTAKE_VAN_DIJK = transcript([
  ["Jij", "Fijn dat je tijd hebt, Marieke. Zullen we beginnen met hoe de webshop nu draait?"],
  ["Marieke van Dijk", "Ja. Hij werkt, maar hij is traag, vooral op zaterdagochtend als iedereen taart bestelt."],
  ["Jij", "Hoeveel bestellingen komen er dan ongeveer binnen?"],
  ["Marieke van Dijk", "Op een gewone zaterdag zo'n zestig. Rond feestdagen het dubbele."],
  ["Jij", "En wie doet nu het onderhoud?"],
  ["Marieke van Dijk", "Mijn neef deed het, maar die heeft er geen tijd meer voor. Updates blijven liggen."],
  ["Jij", "Dat zie ik ook: de shop draait nog op een oude PHP-versie. Dat moet sowieso eerst."],
  ["Marieke van Dijk", "Is dat veel werk?"],
  ["Jij", "Het is goed te doen, maar de productfoto's moeten mee. Hoeveel zijn het er?"],
  ["Marieke van Dijk", "Ruim tweeduizend, schat ik. Van elke taart een paar."],
  ["Jij", "Dan reken ik op een eenmalige migratie van ongeveer twee dagen."],
  ["Marieke van Dijk", "Kan dat buiten de ochtenden? Dan is het hier het drukst."],
  ["Jij", "Ja, we plannen het op een maandagmiddag. Dan merkt niemand het."],
  ["Marieke van Dijk", "Mooi. En daarna? Ik wil niet weer met achterstallige updates zitten."],
  ["Jij", "Daarvoor stel ik een onderhoudscontract voor: een vast aantal uren per maand."],
  ["Marieke van Dijk", "Hoeveel uur denk je?"],
  ["Jij", "Zes uur per maand is voor een shop van deze grootte genoeg. Dan zit de maandelijkse controle van de bestelstraat erbij."],
  ["Marieke van Dijk", "En de hosting?"],
  ["Jij", "Het pakket Plus. Dat kan de drukte op zaterdag aan."],
  ["Marieke van Dijk", "Wat is de opzegtermijn?"],
  ["Jij", "Eén maand, na een looptijd van twaalf maanden."],
  ["Marieke van Dijk", "Dat klinkt redelijk. Stuur je het op papier?"],
  ["Jij", "Ik stuur je deze week een offerte, met de bedragen exclusief en inclusief btw."],
  ["Marieke van Dijk", "Graag. Dan bespreek ik het met mijn compagnon."],
]);

const PRICES_MERTENS = transcript([
  ["Petra Mertens", "We hebben de offerte gelezen. Het bedrag is hoger dan we hadden verwacht."],
  ["Jij", "Dat begrijp ik. Zullen we per onderdeel kijken waar het zit?"],
  ["Petra Mertens", "Graag. Vooral de koppeling met ons voorraadsysteem schrok ons af."],
  ["Ahmed Yilmaz", "Die koppeling is het grootste deel, ongeveer de helft van het bedrag."],
  ["Petra Mertens", "Waarom is dat zo veel werk?"],
  ["Ahmed Yilmaz", "Jullie voorraadsysteem heeft geen moderne koppeling. We moeten elke nacht een bestand ophalen en omzetten."],
  ["Jij", "We kunnen het ook in twee stappen doen: eerst de nieuwe webshop, later de koppeling."],
  ["Petra Mertens", "Wat betekent dat voor de voorraad in de shop?"],
  ["Ahmed Yilmaz", "Dan zet iemand bij jullie de voorraad een keer per week met de hand bij. Voor de tegels die op bestelling komen maakt dat weinig uit."],
  ["Petra Mertens", "Dat kan, voor het eerste halfjaar."],
  ["Jij", "Dan komt de eerste stap uit op ongeveer vierduizend euro in plaats van zevenduizend tweehonderd."],
  ["Petra Mertens", "Dat past beter in het budget van dit jaar."],
  ["Jij", "En de koppeling nemen we op in de begroting van volgend jaar."],
  ["Petra Mertens", "Hoe zit het met de showroomfoto's? Die willen we graag groter in beeld."],
  ["Ahmed Yilmaz", "Dat zit al in de offerte. We maken een galerij per collectie."],
  ["Petra Mertens", "Goed. En de planning?"],
  ["Jij", "Als we voor half december akkoord hebben, staat de shop eind februari online."],
  ["Petra Mertens", "Februari is prima. Dan begint ons voorjaarsseizoen."],
  ["Jij", "Ik pas de offerte aan en stuur hem morgen opnieuw."],
  ["Petra Mertens", "Zet er de twee stappen apart in, dan kan ik het intern uitleggen."],
  ["Ahmed Yilmaz", "Doen we. Ik zet er ook bij wat de handmatige voorraad per week kost aan tijd."],
  ["Petra Mertens", "Dank jullie wel. Dan hoor ik het morgen."],
]);

const WEBINAR_BRAINSTORM = transcript([
  ["Mila Bakker", "Het webinar staat op 19 november. We hebben nog geen titel en geen opbouw."],
  ["Robin de Vries", "Ik zou het kort houden. Drie tips, een voorbeeld en tijd voor vragen."],
  ["Jij", "Eens. Welke drie tips?"],
  ["Mila Bakker", "Mobiel afrekenen, levertijden duidelijk tonen en snellere foto's."],
  ["Robin de Vries", "Die laatste is technisch. Kunnen we die laten zien zonder jargon?"],
  ["Jij", "Met een voor-en-na van een echte productpagina. Dan zie je het verschil meteen."],
  ["Mila Bakker", "Dan hebben we toestemming nodig van een klant."],
  ["Jij", "Bakkerij Van Dijk wil vast meedoen, hun shop is net vernieuwd."],
  ["Robin de Vries", "Hoe lang wordt het?"],
  ["Mila Bakker", "Vijfenveertig minuten, waarvan een kwartier vragen."],
  ["Jij", "En de titel? Iets met de feestdagen."],
  ["Robin de Vries", "Webshops klaar voor de feestdagen."],
  ["Mila Bakker", "Kort en duidelijk. Die nemen we."],
  ["Jij", "Wie stuurt de uitnodigingen?"],
  ["Mila Bakker", "Ik maak de mail voor bestaande klanten, Robin de posts op LinkedIn."],
  ["Robin de Vries", "Drie posts: een aankondiging, een herinnering en een op de dag zelf."],
  ["Jij", "En na afloop sturen we de opname naar iedereen die zich aanmeldde."],
  ["Mila Bakker", "Dan moet de opname wel binnen een dag klaar zijn."],
  ["Robin de Vries", "Dat regel ik met de software die we al hebben."],
  ["Jij", "Mooi. Dan zetten we de taken in het projectbord."],
]);

const MONDAY_TEAM = transcript([
  ["Sanne de Vries", "Goedemorgen. Zullen we de week even doorlopen?"],
  ["Ahmed Yilmaz", "Bij mij staan twee offertes open die op een reactie wachten."],
  ["Jij", "Mertens en Groen Dorp?"],
  ["Ahmed Yilmaz", "Ja. Mertens krijgt vandaag de aangepaste versie."],
  ["Sanne de Vries", "Ik werk aan het prototype voor de nieuwe werkplek. Woensdag zijn de eerste schermen klikbaar."],
  ["Jij", "Wanneer is de test met medewerkers?"],
  ["Sanne de Vries", "Volgende week woensdag. Ahmed zoekt nog twee mensen van de administratie."],
  ["Ahmed Yilmaz", "Ik heb er één. De tweede bel ik vanmiddag."],
  ["Jij", "Dan de facturen van oktober: daar staan er nog drie open."],
  ["Sanne de Vries", "Die van Drukkerij Peters is betaald, zag ik vanochtend."],
  ["Jij", "Dan zijn het er nog twee. Ik stuur een herinnering."],
  ["Ahmed Yilmaz", "En de nieuwsbrief?"],
  ["Jij", "Die gaat donderdag de deur uit."],
  ["Sanne de Vries", "Verder niets van mij. Fijne week."],
  ["Ahmed Yilmaz", "Jij ook."],
  ["Jij", "Dank jullie. Tot vrijdag."],
  ["Sanne de Vries", "Zet jij de afspraken in het verslag?"],
  ["Jij", "Doe ik, zodra het klaar is."],
  ["Ahmed Yilmaz", "Prima."],
  ["Sanne de Vries", "Tot later."],
]);

const SCREENS_TALK = transcript([
  ["Jij", "Sanne, je hebt de interviews teruggeluisterd. Wat viel je op?"],
  ["Sanne de Vries", "Dat niemand de startpagina gebruikt. Iedereen gaat meteen naar zijn mail."],
  ["Jij", "Dus beginnen met een nieuwe startpagina heeft weinig zin."],
  ["Sanne de Vries", "Precies. Ik zou eerst de routes testen die mensen elke dag lopen."],
  ["Jij", "Welke zijn dat?"],
  ["Sanne de Vries", "Je eigen werk terugvinden, een aanvraag doen bij facilitair en een document delen met je team."],
  ["Jij", "Die drie kunnen we in een week klikbaar maken?"],
  ["Sanne de Vries", "Als we de rest bewust laten liggen, ja."],
  ["Jij", "Wat laten we dan liggen?"],
  ["Sanne de Vries", "Een persoonlijke startpagina, een eigen zoekmachine en rechten per afdeling."],
  ["Jij", "Die zoekmachine wilde de directie juist graag."],
  ["Sanne de Vries", "Die kan later. De bestaande zoekfunctie is voor de test goed genoeg."],
  ["Jij", "En delen? Mensen zijn bang dat alles voor iedereen zichtbaar wordt."],
  ["Sanne de Vries", "Daarom deel je in de eerste versie alleen met je eigen team. Niets gaat automatisch naar de hele organisatie."],
  ["Jij", "Dat schrijf ik op als bewuste keuze."],
  ["Sanne de Vries", "Graag. Dan hoeven we het in de test niet uit te leggen."],
  ["Jij", "Hoe meten we of het werkt?"],
  ["Sanne de Vries", "Tijd per route, waar mensen terugklikken, en of ze weten waar hun aanvraag staat."],
  ["Jij", "Dan maak ik daar een kort document van, zodat we maandag kunnen beginnen."],
  ["Sanne de Vries", "Top. Ik begin met het overzichtsscherm."],
  ["Jij", "En ik plan de test met Ahmed."],
]);

const REPORT_VAN_DIJK = `## Samenvatting

Bakkerij Van Dijk wil van de trage, verouderde webshop af en zoekt iemand die het onderhoud overneemt. Marieke van Dijk bespreekt de offerte met haar compagnon.

## Afspraken

- Eenmalige migratie naar nieuwe hosting, op een maandagmiddag (± 14 uur).
- Onderhoudscontract van **6 uur per maand**, inclusief maandelijkse controle van de bestelstraat.
- Hostingpakket Plus, vanwege de drukte op zaterdag.
- Looptijd 12 maanden, opzegtermijn één maand.

## Actiepunten

1. Offerte sturen met bedragen excl. en incl. btw (**jij**, deze week).
2. Planning van de migratie voorstellen na akkoord.

## Open vragen

- Hoeveel productfoto's precies meegaan (schatting: ruim 2.000).`;

const REPORT_MERTENS = `## Samenvatting

Tegelhandel Mertens vindt de offerte van € 7.200 te hoog. De koppeling met het voorraadsysteem is ongeveer de helft van het bedrag.

## Besluiten

- Het project gaat in **twee stappen**: eerst de nieuwe webshop (± € 4.000), de koppeling volgend jaar.
- Tot die tijd zet Mertens de voorraad wekelijks met de hand bij.
- De showroomfoto's krijgen een galerij per collectie.

## Actiepunten

1. Offerte aanpassen met beide stappen apart (**jij**, morgen).
2. Inschatting maken van de handmatige voorraadtijd per week (**Ahmed Yilmaz**).

## Planning

Akkoord vóór half december: de shop staat eind februari online, op tijd voor het voorjaarsseizoen.`;

const REPORT_WEBINAR = `## Samenvatting

Opbouw en taakverdeling voor het webinar van 19 november.

## Besluiten

- Titel: **Webshops klaar voor de feestdagen**.
- 45 minuten: drie tips, een voor-en-na van een echte productpagina, een kwartier vragen.
- De opname gaat binnen een dag naar alle aanmelders.

## Actiepunten

1. Uitnodiging voor bestaande klanten (**Mila Bakker**).
2. Drie LinkedIn-posts: aankondiging, herinnering, op de dag zelf (**Robin de Vries**).
3. Bakkerij Van Dijk vragen of hun productpagina als voorbeeld mag (**jij**).`;

const REPORT_SCREENS = `## Samenvatting

De startpagina van het intranet wordt bijna niet gebruikt. Daarom test het prototype eerst de drie routes die medewerkers elke dag lopen.

## Besluiten

- Eerst klikbaar: je eigen werk terugvinden, een aanvraag indienen bij facilitair, een document delen met je team.
- Bewust niet in de eerste versie: een persoonlijke startpagina, een eigen zoekmachine, rechten per afdeling.
- Delen kan alleen met je eigen team; niets gaat automatisch naar de hele organisatie.

## Actiepunten

1. Kort scherm-PRD schrijven zodat het team maandag kan beginnen (**jij**).
2. Overzichtsscherm ontwerpen (**Sanne de Vries**).
3. Test met zes medewerkers plannen (**jij** met **Ahmed Yilmaz**).`;

/**
 * A meeting lasts as long as a real one (25 to 60 minutes); the transcript holds its opening
 * minutes only. Never shorter than the transcript itself.
 */
function recording(spec: RecordingDetail): RecordingDetail {
  const last = spec.transcript.at(-1);
  return { ...spec, durationSeconds: Math.max(spec.durationSeconds, last ? last.at + 20 : 0) };
}

// ---------------------------------------------------------------------------
// The seed
// ---------------------------------------------------------------------------

export function createExtrasSeed(now: number, options: { empty: boolean }): DemoExtras {
  if (options.empty) return { version: 2, projects: {}, members: {}, links: {}, recordings: [] };
  const sanne: Member = { id: "m-sanne", name: "Sanne de Vries", email: "sanne@voorbeeld.nl", role: "member", you: false };
  const ahmed: Member = { id: "m-ahmed", name: "Ahmed Yilmaz", email: "ahmed@voorbeeld.nl", role: "member", you: false };
  const mila: Member = { id: "m-mila", name: "Mila Bakker", email: "mila@voorbeeld.nl", role: "member", you: false };
  const robin: Member = { id: "m-robin", name: "Robin de Vries", email: null, role: "member", you: false };
  return {
    version: 2,
    projects: {
      // A project with the team cannot be made in this version (A69): the demo shows none.
      "p-offertes": { client: null, visibility: "private" },
      "p-marketing": { client: null, visibility: "private" },
      "p-service": { client: null, visibility: "private" },
      "p-finance": { client: null, visibility: "private" },
      "p-website": { client: "Fysiopraktijk De Linde", visibility: "private" },
      "p-werkplek": { client: "Stichting Groen Dorp", visibility: "private" },
      "p-mijn-brein": { client: null, visibility: "private" },
      "p-verhuizing": { client: null, visibility: "private" },
    },
    members: {
      "p-offertes": [DEMO_YOU, sanne, ahmed],
      "p-marketing": [DEMO_YOU, mila, robin],
    },
    links: {
      "p-offertes": [
        { id: "l-sjabloon", title: "Offertesjabloon in Google Drive", url: "https://docs.google.com/document/d/demo-offertesjabloon", addedAt: now - 40 * DAY },
        { id: "l-hubspot", title: "Deals in HubSpot", url: "https://app.hubspot.com/contacts/demo/deals", addedAt: now - 12 * DAY },
        { id: "l-voorwaarden", title: "Algemene voorwaarden", url: "https://example.com/algemene-voorwaarden", addedAt: now - 3 * DAY },
      ],
      "p-marketing": [
        { id: "l-webinar", title: "Aanmeldpagina webinar", url: "https://example.com/webinar", addedAt: now - 9 * DAY },
        { id: "l-kalender", title: "Contentkalender Q4", url: "https://trello.com/b/demo-contentkalender", addedAt: now - 20 * DAY },
      ],
      "p-werkplek": [
        { id: "l-figma", title: "Schermontwerpen", url: "https://www.figma.com/file/demo-werkplek", addedAt: now - 2 * DAY },
        { id: "l-intranet", title: "Huidige intranet", url: "https://intranet.example.com/", addedAt: now - 8 * DAY },
      ],
    },
    // Newest first, as `list` returns them.
    recordings: [
      recording({
        id: "rec-maandag",
        projectId: null,
        title: "Teamoverleg maandag",
        recordedAt: now - 40 * MIN,
        participants: ["Jij", "Sanne de Vries", "Ahmed Yilmaz"],
        visibility: "private",
        status: "processing",
        summary: null,
        reviewed: false,
        transcript: MONDAY_TEAM,
        durationSeconds: 1960,
      }),
      recording({
        id: "rec-mertens",
        projectId: "p-offertes",
        title: "Prijsoverleg Tegelhandel Mertens",
        recordedAt: now - DAY - 2 * HOUR,
        participants: ["Jij", "Ahmed Yilmaz", "Petra Mertens"],
        visibility: "private",
        status: "ready",
        summary: REPORT_MERTENS,
        reviewed: false,
        transcript: PRICES_MERTENS,
        durationSeconds: 2835,
      }),
      recording({
        id: "rec-schermen",
        projectId: "p-werkplek",
        title: "Gesprek met Sanne over de eerste schermen",
        recordedAt: now - 4 * DAY - 3 * HOUR,
        participants: ["Jij", "Sanne de Vries"],
        visibility: "private",
        status: "ready",
        summary: REPORT_SCREENS,
        reviewed: true,
        transcript: SCREENS_TALK,
        durationSeconds: 1730,
      }),
      recording({
        id: "rec-vandijk",
        projectId: "p-offertes",
        title: "Intake Bakkerij Van Dijk",
        recordedAt: now - 6 * DAY - 5 * HOUR,
        participants: ["Jij", "Marieke van Dijk"],
        visibility: "private",
        status: "ready",
        summary: REPORT_VAN_DIJK,
        reviewed: true,
        transcript: INTAKE_VAN_DIJK,
        durationSeconds: 2465,
      }),
      recording({
        id: "rec-webinar",
        projectId: "p-marketing",
        title: "Brainstorm webinar november",
        recordedAt: now - 9 * DAY - HOUR,
        participants: ["Jij", "Mila Bakker", "Robin de Vries"],
        visibility: "private",
        status: "ready",
        summary: REPORT_WEBINAR,
        reviewed: true,
        transcript: WEBINAR_BRAINSTORM,
        durationSeconds: 3330,
      }),
    ],
  };
}

// ---------------------------------------------------------------------------
// The store
// ---------------------------------------------------------------------------

function isExtras(value: unknown): value is DemoExtras {
  if (typeof value !== "object" || value === null) return false;
  const objects = ["projects", "members", "links"].every((key) => {
    const found: unknown = Reflect.get(value, key);
    return typeof found === "object" && found !== null && !Array.isArray(found);
  });
  return Reflect.get(value, "version") === 2 && objects && Array.isArray(Reflect.get(value, "recordings"));
}

export type DemoExtrasStore = Pick<Backend, "recordings" | "members" | "links" | "clients"> & {
  /** The v2 fields of a project; defaults (no client, private) for one the extras never saw. */
  projectFields(projectId: string): ProjectFields;
  setProjectFields(projectId: string, patch: { client?: string | null; visibility?: ProjectVisibility }): void;
  /** A project was removed: its fields, team and links go; its recordings become unlinked. */
  forget(projectId: string): void;
  reset(): void;
};

export type DemoExtrasOptions = {
  empty: boolean;
  /** The demo projects that exist now (for `assign` and the team of a new project). */
  projects: () => readonly { id: string; archived: boolean }[];
  now?: () => number;
  /** Latency like the rest of the demo; tests pass a no-op. */
  wait?: (kind: "read" | "write") => Promise<void>;
};

const delay = (kind: "read" | "write") => new Promise<void>((resolve) => setTimeout(resolve, (kind === "read" ? 30 : 240) + Math.round(Math.random() * 30)));

let counter = 0;
const newId = (prefix: string) => {
  counter += 1;
  return `${prefix}-${Date.now().toString(36)}${counter.toString(36)}`;
};

export function createDemoExtras(options: DemoExtrasOptions): DemoExtrasStore {
  const storageKey = `bonzaiwork.demo.extras.v1.${options.empty ? "leeg" : "vol"}`;
  const now = options.now ?? Date.now;
  const latency = options.wait ?? delay;
  const stored = readLocalJson(storageKey);
  let state: DemoExtras = isExtras(stored) ? stored : createExtrasSeed(now(), options);

  const save = () => writeLocalJson(storageKey, state);
  const summary = ({ transcript: _transcript, ...rest }: RecordingDetail): Recording => structuredClone(rest);
  const find = (recordingId: string) => {
    const found = state.recordings.find((entry) => entry.id === recordingId);
    if (!found) throw new BackendError("not_found", "Dit gesprek bestaat niet meer.", 404);
    return found;
  };
  const fields = (projectId: string): ProjectFields => state.projects[projectId] ?? DEFAULT_FIELDS;
  const projectExists = (projectId: string) => options.projects().some((entry) => entry.id === projectId);

  return {
    projectFields: (projectId) => ({ ...fields(projectId) }),
    setProjectFields(projectId, patch) {
      const next = { ...fields(projectId) };
      if (patch.client !== undefined) next.client = normalizeClient(patch.client);
      if (patch.visibility !== undefined) next.visibility = patch.visibility;
      state.projects[projectId] = next;
      save();
    },
    forget(projectId) {
      delete state.projects[projectId];
      delete state.members[projectId];
      delete state.links[projectId];
      for (const entry of state.recordings) {
        if (entry.projectId === projectId) Object.assign(entry, { projectId: null, visibility: "private" });
      }
      save();
    },
    reset() {
      writeLocal(storageKey, null);
      state = createExtrasSeed(now(), options);
    },

    recordings: {
      async list(projectId) {
        await latency("read");
        return state.recordings
          .filter((entry) => projectId === null || entry.projectId === projectId)
          .sort((a, b) => b.recordedAt - a.recordedAt)
          .map(summary);
      },
      async get(recordingId) {
        await latency("read");
        return structuredClone(find(recordingId));
      },
      async setReviewed(recordingId, reviewed) {
        await latency("write");
        const entry = find(recordingId);
        if (entry.status !== "ready" && reviewed) throw new BackendError("not_ready", "Het verslag is nog niet klaar.", 409);
        entry.reviewed = reviewed;
        save();
        return summary(entry);
      },
      async assign(recordingId, projectId) {
        await latency("write");
        const entry = find(recordingId);
        if (projectId !== null && !projectExists(projectId)) throw new BackendError("not_found", "Dit project bestaat niet meer.", 404);
        entry.projectId = projectId;
        entry.visibility = projectId === null ? "private" : fields(projectId).visibility;
        save();
        return summary(entry);
      },
    },

    members: {
      async list(projectId) {
        await latency("read");
        return structuredClone(state.members[projectId] ?? [DEMO_YOU]);
      },
    },

    links: {
      async list(projectId) {
        await latency("read");
        return structuredClone(sortLinks(state.links[projectId] ?? []));
      },
      async add(projectId, input) {
        await latency("write");
        if (!projectExists(projectId)) throw new BackendError("not_found", "Dit project bestaat niet meer.", 404);
        const link = createLink(input, newId("l"), now());
        state.links[projectId] = [link, ...(state.links[projectId] ?? [])];
        save();
        return { ...link };
      },
      async remove(projectId, linkId) {
        await latency("write");
        state.links[projectId] = (state.links[projectId] ?? []).filter((entry) => entry.id !== linkId);
        save();
      },
    },

    clients: {
      async list() {
        await latency("read");
        const known = options.empty ? [] : DEMO_CLIENTS;
        return distinctClients([...known, ...Object.values(state.projects).map((entry) => entry.client)]);
      },
    },
  };
}
