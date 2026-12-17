import { PROJECTS_FOLDER, SHARE_QUESTION_HEADER } from "@bonzaiwork/policy";

import { TEAM_KNOWLEDGE, TEAM_KNOWLEDGE_TITLE } from "~/copy/problems";

import type { ChatErrorKind, QuestionField } from "../types";

import type { DemoShareOffer } from "./brains";
import { DEMO_CLIENTS } from "./extras";

/**
 * How the demo agent answers. Not a model: a handful of believable plays,
 * picked by keywords, that exercise every chat state the real engine can
 * produce (reasoning, tool rail, permission, question, streaming, errors).
 */

export type Step =
  | { kind: "reasoning"; text: string; ms: number }
  | {
      kind: "tool";
      tool: string;
      input: Record<string, unknown>;
      output?: string;
      error?: string;
      ms: number;
      permission?: { action: string; resources: string[] };
      /** `brein_delen`: the proposal this step puts in the chat as a card. */
      share?: DemoShareOffer;
    }
  | { kind: "text"; text: string }
  /** `follow` gets the answers one by one (a chosen option's label, or the person's own text), never joined. */
  | { kind: "question"; field: QuestionField; follow: (answers: readonly string[]) => Step[] }
  | { kind: "error"; error: ChatErrorKind };

export type Plan = { title: string; steps: Step[] };

export type PlanContext = {
  hasConnection: (name: string) => boolean;
  /** The project's name, which is also its folder in the team's layer (`/delen`). */
  projectName: string;
  /** Today as `YYYY-MM-DD` (`/delen`). */
  today: string;
  /** The project has a shared layer to share into (`/delen` stops without one). */
  sharedLayer: boolean;
  /** The project is Mijn agent, which shares with nobody: `/delen` says so, without a tab it does not have. */
  personal: boolean;
  /** The chat's title, null while it is still untitled (`/delen` names the notes after it). */
  chatTitle: string | null;
  /** What the person asked earlier in this chat and what the agent answered, oldest first (`/delen` offers its subjects). */
  earlier: Array<{ asked: string; answer: string }>;
  /** Whether a note at this path in the team's layer is not this chat's: `/delen` then names its note differently. */
  takenPath: (path: string) => boolean;
};

const LEADING = /^(?:kun je|kan je|wil je|zou je|graag|help me( met)?|ik wil( graag)?|maak|schrijf|zoek|geef|zet|reken|werk|bedenk|controleer|stel|vat)\s+/i;
const ARTICLES = /^(?:een|de|het|even|alvast|mij|me)\s+/i;
const DANGLING = /^(?:en|of|maar|voor|van|met|aan|op|in|om|over|naar|bij|tot|uit|de|het|een|die|dat|dan|als|te)$/i;

/** A short chat title from the first message, like the engine's titler. */
export function titleFrom(prompt: string): string {
  let text = prompt.replace(/\s+/g, " ").trim().split(/[.?!\n]/)[0] ?? prompt;
  for (let i = 0; i < 3; i += 1) text = text.replace(LEADING, "").replace(ARTICLES, "");
  const words = text.split(" ").filter(Boolean).slice(0, 7);
  // Never cut in the middle of a phrase: a title does not end on "en", "voor" or "de" (A50).
  while (words.length > 1 && DANGLING.test(words.at(-1) ?? "")) words.pop();
  const title = words.join(" ").replace(/[,:;]$/, "");
  if (!title) return "Nieuw gesprek";
  return title.charAt(0).toUpperCase() + title.slice(1);
}

function slug(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
}

function subject(prompt: string): string {
  const match = prompt.match(/\b(?:voor|aan|over|naar)\s+([^,.?!\n]{3,60})/i);
  return (match?.[1] ?? titleFrom(prompt)).trim();
}

function writeStep(path: string): Step {
  return {
    kind: "tool",
    tool: "write",
    input: { filePath: path },
    output: "Bestand geschreven",
    ms: 900,
    permission: { action: "edit", resources: [path] },
  };
}

// ---------------------------------------------------------------------------
// The quote the demo agent writes: the reply and the saved document say the same
// ---------------------------------------------------------------------------

const QUOTE_NUMBER = "2026-034";
const QUOTE_FILE = /^offertes\/2026-034-([a-z0-9-]+)\.md$/;
const QUOTE_TABLE = [
  "| Onderdeel | Aantal | Tarief | Totaal |",
  "|---|---|---|---|",
  "| Intake en advies | 4 uur | € 92,50 | € 370,00 |",
  "| Uitvoering | 18 uur | € 92,50 | € 1.665,00 |",
  "| Projectbegeleiding | 3 uur | € 92,50 | € 277,50 |",
].join("\n");
const QUOTE_TOTAL = "**Totaal:** € 2.312,50 excl. btw (€ 2.798,13 incl. btw)";

/** A client the demo knows keeps its own spelling ("een bakkerij" → "Een bakkerij"). */
function knownClient(name: string): string {
  const key = slug(name);
  return DEMO_CLIENTS.find((client) => slug(client) === key) ?? name;
}

/**
 * The heading of a demo file that has no seeded content, from its name: a known client keeps its own
 * spelling ("een-bakkerij.md" → "Een bakkerij"), anything else starts with a capital
 * ("kortingsbeleid.md" → "Kortingsbeleid").
 */
export function headingFromFileName(name: string): string {
  const words = knownClient(name.replace(/\.md$/, "").replace(/[-_]/g, " ").trim());
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** The content of a quote the demo agent saved (`offertes/2026-034-<klant>.md`), or null for any other path. */
export function quoteDocument(path: string): string | null {
  const key = QUOTE_FILE.exec(path)?.[1];
  if (key === undefined) return null;
  const client =
    DEMO_CLIENTS.find((entry) => slug(entry) === key) ??
    (key === "nieuwe-klant" ? "Nieuwe klant" : key.split("-").map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(" "));
  return [
    `# Offerte ${QUOTE_NUMBER}`,
    "",
    `**Klant:** ${client}  `,
    "**Status:** concept, nog niet verstuurd  ",
    "**Opgesteld volgens:** sjablonen/sjabloon-offerte.md en prijslijst-2026.md",
    "",
    "## Onderdelen",
    "",
    QUOTE_TABLE,
    "",
    QUOTE_TOTAL,
    "",
    "## Voorwaarden",
    "",
    "- Uurtarief € 92,50, volgens de prijslijst 2026.",
    "- Deze offerte is 30 dagen geldig na dagtekening.",
    "- Meerwerk alleen na akkoord, tegen hetzelfde uurtarief.",
    "",
  ].join("\n");
}

function quote(prompt: string): Plan {
  const client = knownClient(subject(prompt));
  const file = `offertes/${QUOTE_NUMBER}-${slug(client) || "nieuwe-klant"}.md`;
  return {
    title: titleFrom(prompt),
    steps: [
      { kind: "reasoning", text: "Sjabloon en prijslijst erbij pakken, dan de uren schatten en doorrekenen.", ms: 900 },
      { kind: "tool", tool: "skill", input: { name: "offerte-schrijven" }, ms: 250 },
      { kind: "tool", tool: "read", input: { filePath: "sjablonen/sjabloon-offerte.md" }, output: "# Offerte {nummer}", ms: 500 },
      { kind: "tool", tool: "read", input: { filePath: "prijslijst-2026.md" }, output: "Uurtarief: € 92,50", ms: 450 },
      {
        kind: "text",
        text: `Ik heb een concept gemaakt voor **${client}**:\n\n${QUOTE_TABLE}\n\n${QUOTE_TOTAL}\n\nIk sla de offerte op als **${file}**.`,
      },
      writeStep(file),
      { kind: "text", text: "Opgeslagen. Wil je dat ik er een begeleidende mail bij schrijf, of de uren per fase anders verdeel?" },
    ],
  };
}

function mail(prompt: string): Plan {
  const to = subject(prompt);
  return {
    title: titleFrom(prompt),
    steps: [
      {
        kind: "question",
        field: {
          key: "tone",
          title: "Toon",
          description: "Welke toon past bij deze mail?",
          multiple: false,
          custom: true,
          options: [
            { value: "formal", label: "Zakelijk", description: "U-vorm, afstandelijk" },
            { value: "friendly", label: "Vriendelijk", description: "Je-vorm, persoonlijk" },
            { value: "short", label: "Kort en direct", description: "Maximaal vijf zinnen" },
          ],
        },
        follow: (answers) => {
          const answer = answers.join(", ");
          const formal = /zakelijk|formeel|u-vorm/i.test(answer);
          const greeting = formal ? "Geachte heer, mevrouw," : "Hoi,";
          const you = formal ? "u" : "je";
          return [
            { kind: "tool", tool: "skill", input: { name: "nederlands-zakelijk" }, ms: 250 },
            {
              kind: "text",
              text: `Hier is een voorstel (${answer.toLowerCase()}):\n\n---\n\n**Onderwerp:** ${titleFrom(prompt)}\n\n${greeting}\n\nDank voor ${formal ? "uw" : "je"} bericht. Ik kom graag bij ${you} terug op ${to}. Hieronder zet ik de belangrijkste punten op een rij:\n\n- wat we hebben afgesproken;\n- wat de volgende stap is;\n- wanneer ${you} van ons hoort.\n\nLaat ${formal ? "u" : "het"} gerust weten als er iets niet klopt.\n\nMet vriendelijke groet,\n\nDe accountmanager\n\n---\n\nZal ik hem korter maken, of een Engelse versie toevoegen?`,
            },
          ];
        },
      },
    ],
  };
}

function research(prompt: string, context: PlanContext): Plan {
  const topic = subject(prompt);
  return {
    title: titleFrom(prompt),
    steps: [
      { kind: "reasoning", text: "Eerst breed zoeken, dan de drie meest relevante bronnen openen en vergelijken.", ms: 1_100 },
      { kind: "tool", tool: "websearch", input: { query: topic }, output: "10 resultaten", ms: 1_600 },
      { kind: "tool", tool: "webfetch", input: { url: "https://www.kvk.nl/zoeken" }, output: "…", ms: 1_200 },
      { kind: "tool", tool: "webfetch", input: { url: "https://www.emerce.nl/research" }, output: "…", ms: 1_400 },
      { kind: "tool", tool: "webfetch", input: { url: "https://www.frankwatching.com" }, output: "…", ms: 1_100 },
      ...(context.hasConnection("google-drive") ? [{ kind: "tool" as const, tool: "google-drive_search_files", input: { query: "concurrentie" }, output: "2 bestanden", ms: 900 }] : []),
      {
        kind: "text",
        text: `Dit is wat ik vond over **${topic}**:\n\n| Bureau | Diensten | Prijsindicatie | Opvallend |\n|---|---|---|---|\n| Een studio voor webdesign | Webdesign, branding | € 8.000 – € 25.000 | Werkt veel voor gemeenten |\n| Een webshopbouwer | Webshops (standaardplatform) | vanaf € 6.500 | Snelle oplevering, vaste pakketten |\n| Een groot ontwikkelbureau | Maatwerk, apps | € 20.000+ | Groot team, langere doorlooptijd |\n| Een bureau voor vindbaarheid | Webdesign, SEO | € 4.000 – € 12.000 | Sterk in lokale vindbaarheid |\n| Een contentbureau | Content, campagnes | op uurbasis | Weinig techniek in huis |\n\n**Wat betekent dit voor ons?**\n\n- In het segment € 5.000 – € 15.000 zitten de meeste spelers; wij onderscheiden ons met vast onderhoud.\n- Niemand biedt een **conversiegarantie** of meetbare doelen in de offerte. Dat kan een sterk verkoopargument zijn.\n- De webshopbouwer is de enige die prijzen openlijk toont; bezoekers waarderen dat.\n\nDe bedragen zijn indicaties van de websites zelf (oktober 2026). Zal ik dit uitwerken tot een positioneringsvoorstel?`,
      },
    ],
  };
}

function summary(prompt: string): Plan {
  return {
    title: titleFrom(prompt),
    steps: [
      { kind: "tool", tool: "glob", input: { pattern: "**/*.md" }, output: "12 bestanden", ms: 300 },
      { kind: "tool", tool: "read", input: { filePath: "notities/overleg-oktober.md" }, ms: 500 },
      { kind: "tool", tool: "read", input: { filePath: "notities/actiepunten.md" }, ms: 450 },
      {
        kind: "text",
        text: "**In het kort**\n\n1. Er lopen drie trajecten; twee liggen op schema.\n2. Het grootste risico is de planning in december: twee mensen zijn dan met verlof.\n3. Er staan vier actiepunten open, waarvan één al over de deadline is (offerte van de tegelhandel opvolgen).\n4. Het budget is voor 72% besteed, in lijn met de planning.\n5. Volgende stap: een besluit over het extra webinar in januari.\n\nZal ik de open actiepunten als lijstje met eigenaar en datum klaarzetten?",
      },
    ],
  };
}

function plan(prompt: string): Plan {
  const file = `planning/${slug(titleFrom(prompt)) || "plan"}.md`;
  return {
    title: titleFrom(prompt),
    steps: [
      { kind: "reasoning", text: "De taak opdelen in weken, met afhankelijkheden vooraan.", ms: 900 },
      {
        kind: "text",
        text: "**Voorstel**\n\n**Week 1**\n- [ ] Doel en planning vastleggen\n- [ ] Betrokkenen informeren\n\n**Week 2**\n- [ ] Eerste versie maken\n- [ ] Feedback ophalen bij twee collega's\n\n**Week 3**\n- [ ] Verwerken en afronden\n- [ ] Evaluatie inplannen\n\nIk zet deze checklist in de projectmap.",
      },
      writeStep(file),
      { kind: "text", text: `Klaar: [${file}](${encodeURI(file)}). Wil je er data en namen bij?` },
    ],
  };
}

function answer(prompt: string): Plan {
  const topic = titleFrom(prompt).toLowerCase();
  return {
    title: titleFrom(prompt),
    steps: [
      { kind: "reasoning", text: "De vraag in stappen opdelen en kijken wat er al in de projectmap staat.", ms: 1_000 },
      { kind: "tool", tool: "grep", input: { pattern: topic.split(" ")[0] ?? topic }, output: "3 resultaten", ms: 350 },
      {
        kind: "text",
        text: `Zo zou ik **${topic}** aanpakken:\n\n1. **Op een rij zetten wat er al is.** In de projectmap vond ik drie bestanden die erover gaan.\n2. **Bepalen wat het moet opleveren.** Een korte tekst, een overzicht, of een besluit?\n3. **Een eerste versie maken** en die samen aanscherpen.\n\nZal ik met stap 1 beginnen en je een overzicht geven van wat er al ligt?`,
      },
    ],
  };
}

/** "Laat de AI het samenvoegen" (plan §4.5): read both versions, write one. */
function mergeVersions(prompt: string): Plan {
  const file = /`([^`]+\.md)`/.exec(prompt)?.[1] ?? "knowledge/notitie.md";
  return {
    title: "Versies samenvoegen",
    steps: [
      { kind: "tool", tool: "read", input: { filePath: file }, output: "<<<<<<< jouw versie\nStandaard 10%, vaste klanten 20%\n=======\nStandaard 15%\n>>>>>>>", ms: 500 },
      { kind: "tool", tool: "edit", input: { filePath: file }, output: "Bijgewerkt", ms: 700 },
      { kind: "text", text: "Samengevoegd: de standaardkorting is nu 15% (de versie van je collega) en de 20% voor vaste klanten uit jouw versie staat erbij." },
    ],
  };
}

/** Another brain (plan §5.2): the AI lists the brains, then asks before it reads one the user did not name. */
function otherBrain(prompt: string): Plan {
  const brain = "Klantenservice";
  return {
    title: titleFrom(prompt),
    steps: [
      { kind: "tool", tool: "breinen_breinen_lijst", input: {}, output: "- Klantenservice: retouren, klachten en de toon van onze antwoorden.", ms: 400 },
      { kind: "text", text: `Het project ${brain} heeft het retourbeleid. Mag ik daar kijken?` },
      {
        // The same note as the team knowledge of Klantenservice has (schermenmaker 224, 225): one answer about returns.
        kind: "tool", tool: "breinen_brein_lezen", input: { brein: brain, pad: "30 Resources/Retourbeleid.md" },
        output: "Klanten mogen binnen 30 dagen retourneren. Het retourlabel is gratis.", ms: 600,
        permission: { action: "breinen_brein_lezen", resources: ["*"] },
      },
      { kind: "text", text: `Volgens het retourbeleid van ${brain}: klanten mogen binnen 30 dagen retourneren, en het retourlabel is gratis. Zal ik dat in de offertevoorwaarden van dit project zetten?` },
    ],
  };
}

/** What the demo agent says when the project has no team knowledge: the real command stops here, before any question (A40). */
export const PERSONAL_SHARE_TEXT = `Mijn agent deelt met niemand, dus hier is geen team om mee te delen. Delen met een team doe je in een gesprek van een project met ${TEAM_KNOWLEDGE}.`;
export const NO_SHARED_LAYER_TEXT = `Dit project heeft nog geen ${TEAM_KNOWLEDGE}, dus er is niemand om mee te delen. Je kunt die toevoegen bij Instellingen › ${TEAM_KNOWLEDGE_TITLE} van het project.`;

/** A subject of the chat from one of the person's earlier messages: its first sentence, without a "Ja," or a command verb in front. */
function subjectOf(message: string): string {
  const sentence = message.replace(/\s+/g, " ").trim().replace(/^(ja|nee|ok|oké|prima|top)[,!.]?\s+/i, "").split(/[.:?!]/)[0] ?? message;
  return titleFrom(sentence);
}

/** What an answer made, for the team: its own heading when it has one, and its text without that heading. */
function madeIn(answer: string): { heading: string | null; body: string } {
  const text = answer.trim();
  const heading = /^#{1,3}\s+(.+)$/m.exec(text);
  const body = heading && text.startsWith(heading[0]) ? text.slice(heading[0].length).trim() : text;
  return { heading: heading?.[1]?.trim() ?? null, body };
}

/** The first line of an answer that says something, as plain words: the description of its option. */
function firstLine(body: string): string {
  const line = body.split("\n").map((entry) => entry.replace(/[*_`#>|]/g, "").replace(/^[-\s]+/, "").trim()).find((entry) => entry.length > 0 && !/^-+$/.test(entry));
  return line ?? "";
}

type Subject = { label: string; description: string; body: string };

/**
 * At most two different subjects, from what this chat made (A50): the heading of an answer, or else the person's
 * question, with the answer as what goes in the note. Commands are no subjects.
 */
function chatSubjects(earlier: PlanContext["earlier"]): Subject[] {
  const out: Subject[] = [];
  for (const turn of earlier) {
    const asked = turn.asked.replace(/\s+/g, " ").trim();
    if (!asked || asked.startsWith("/")) continue;
    const made = madeIn(turn.answer);
    const label = made.heading ?? subjectOf(asked);
    if (!label || out.some((entry) => entry.label === label)) continue;
    out.push({ label, description: clip(firstLine(made.body) || asked, 80), body: made.body });
    if (out.length === 2) break;
  }
  return out;
}

const fileSafe = (name: string) => name.replace(/[\\/:*?"<>|]+/g, " ").replace(/\s+/g, " ").trim();
const clip = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text);

/**
 * `/delen` and `/share` (delen op verzoek, fase 5): like the real command it stops before any question when
 * the project has no shared layer. Otherwise one question whose options are the subjects of this chat, none
 * of them containing another, then the notes the team's way of working asks for, offered with `brein_delen`.
 * The demo agent says nothing after offering, as the command tells the AI (A44); nothing is shared until the person clicks.
 */
function share(prompt: string, context: PlanContext): Plan {
  if (context.personal) return { title: "Delen met het team", steps: [{ kind: "text", text: PERSONAL_SHARE_TEXT }] };
  if (!context.sharedLayer) return { title: "Delen met het team", steps: [{ kind: "text", text: NO_SHARED_LAYER_TEXT }] };
  const title = fileSafe(context.chatTitle ?? "") || "Gesprek";
  // A note of another chat with the same title on the same day keeps its own: this one gets a number.
  const folder = `${PROJECTS_FOLDER}/${context.projectName}/Resources/Meetings`;
  let name = title;
  for (let n = 2; context.takenPath(`${folder}/${context.today} ${name}.md`); n += 1) name = `${title} ${n}`;
  const meeting = `${folder}/${context.today} ${name}.md`;
  const subjects = chatSubjects(context.earlier);
  const options = subjects.length
    ? subjects.map((subject) => ({ value: subject.label, label: subject.label, description: subject.description }))
    : [{ value: "gesprek", label: context.chatTitle?.trim() || "Wat er in dit gesprek besproken is", description: "Wat er in dit gesprek is besproken" }];
  return {
    title: "Delen met het team",
    steps: [
      { kind: "reasoning", text: "Kijken wat er in dit gesprek is besproken, en wat het team er van moet weten.", ms: 700 },
      {
        kind: "question",
        field: {
          key: "delen",
          // The heading the real command gives (delen.md): the app knows the question of /delen by it.
          title: SHARE_QUESTION_HEADER,
          description: "Wat gaat er naar het team van dit project?",
          multiple: true,
          custom: true,
          options,
        },
        follow: (answers) => {
          // Exactly the options chosen: a label that is part of another is not picked along (V8).
          const chosen = subjects.filter((subject) => answers.includes(subject.label));
          const own = answers.map((answer) => answer.trim()).filter((answer) => answer && !subjects.some((subject) => subject.label === answer));
          const sections = [
            // What the chat made goes to the team, not a pointer to the chat (P28).
            ...chosen.map((subject) => `## ${subject.label}\n\n${subject.body ? `${subject.body}\n` : ""}`),
            ...(own.length || !chosen.length ? [`## Aantekening\n\n${own.join("\n\n") || prompt.trim()}\n`] : []),
          ];
          const content = `---\ntype: meeting\ndate: ${context.today}\nproject: ${context.projectName}\n---\n# ${title}\n\n${sections.join("\n")}`;
          const index = `| ${name} ${context.today} | ${meeting} |`;
          const offer: DemoShareOffer = { title, notes: [{ path: meeting, content }, { path: "_system/Index.md", append: index }] };
          return [
            { kind: "tool", tool: "read", input: { filePath: "_gedeeld/_system/Registry.md" }, output: "# Register", ms: 350 },
            { kind: "tool", tool: "read", input: { filePath: "_gedeeld/HARNESS/vault/note-create.md" }, output: "# Een notitie maken", ms: 350 },
            {
              kind: "tool",
              tool: "breinen_brein_delen",
              input: { titel: offer.title, notities: offer.notes.map((note) => ({ pad: note.path, inhoud: "content" in note ? note.content : note.append })) },
              output: `De deelkaart staat bij de gebruiker (${offer.notes.length} notities voor het team van ${context.projectName}). Stop nu.`,
              ms: 500,
              share: offer,
            },
          ];
        },
      },
    ],
  };
}

export function planReply(prompt: string, context: PlanContext): Plan {
  const text = prompt.toLowerCase();
  if (/^\/(delen|share)\b/.test(text.trim())) return share(prompt, context);
  if (text.includes("budget op") || text.includes("#budget")) return { title: titleFrom(prompt), steps: [{ kind: "error", error: "budget_exceeded" }] };
  if (text.includes("#fout")) return { title: titleFrom(prompt), steps: [{ kind: "error", error: "litellm_unreachable" }] };
  if (text.includes("twee versies samen")) return mergeVersions(prompt);
  if (/\bretour|#brein\b/.test(text)) return otherBrain(prompt);
  if (/\bofferte/.test(text)) return quote(prompt);
  if (/\b(e-?mail|mail|brief|bericht aan)\b/.test(text)) return mail(prompt);
  if (/\b(zoek|onderzoek|concurrent|markt|nieuws|vergelijk|web)\w*/.test(text)) return research(prompt, context);
  if (/\b(samenvat|vat .* samen|overzicht)\w*/.test(text)) return summary(prompt);
  if (/\b(plan|planning|checklist|stappenplan)\w*/.test(text)) return plan(prompt);
  return answer(prompt);
}
