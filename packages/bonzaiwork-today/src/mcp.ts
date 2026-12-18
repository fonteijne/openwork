import { timingSafeEqual } from "node:crypto";

import { localDate, rankTodos } from "./rank.ts";
import { TodayError, type TodayService } from "./service.ts";
import type { PlanBlock } from "./types.ts";

/**
 * The local MCP server "vandaag", for the engine only (loopback, a local token). The agent reads
 * to-dos, the calendar and mail through it and reports cards; it has no tool that sends anything
 * (T7). The tools that read mail or the calendar ask first in an ordinary chat; only the personal
 * agent's own rounds skip that question (hooks.ts).
 */
type Json = Record<string, unknown>;
type ToolResult = { content: Array<{ type: "text"; text: string }>; isError?: boolean };

const str = { type: "string" };
const int = { type: "integer" };
const bool = { type: "boolean" };

export const MCP_SERVER_NAME = "vandaag";

export const TODAY_TOOLS = [
  {
    name: "taken_lijst",
    description: "De open taken van de gebruiker uit alle breinen, in volgorde van urgentie, met id, brein, eigenaar en datum. Met alles=true ook de taken van het team zonder eigenaar.",
    inputSchema: { type: "object", properties: { alles: bool } },
  },
  {
    name: "taak_toevoegen",
    description: "Zet een taak in de eigen lijst van de gebruiker (taken.md). In een chat in een project komt hij in de eigen lijst van dat project; met project: in dat project; anders in het persoonlijke brein. Je zet nooit zelf een taak in de gedeelde lijst van het team: een taak delen doet de gebruiker in de app, en iets nieuws voor het team gaat via /delen. eigenaar is de @naam van wie het doet; datum als JJJJ-MM-DD; wacht_op=true als de gebruiker op iemand anders wacht.",
    inputSchema: { type: "object", properties: { tekst: str, project: { ...str, description: "Naam van het project; leeg voor het project van deze chat, of het persoonlijke brein" }, eigenaar: str, datum: str, wacht_op: bool }, required: ["tekst"] },
  },
  {
    name: "taak_afvinken",
    description: "Vink een eigen taak af. Alleen als de gebruiker dat vraagt of als je de taak aantoonbaar zelf hebt afgerond. Een taak van het team vink je niet af: dat doet de gebruiker in de app.",
    inputSchema: { type: "object", properties: { id: str }, required: ["id"] },
  },
  {
    name: "eerste_stap",
    description: "Schrijf bij een taak de eerste stap van ongeveer vijf minuten en één zin waarom deze taak nu. De gebruiker ziet dit bij 'Start hier'.",
    inputSchema: { type: "object", properties: { id: str, stap: str, waarom: str }, required: ["id", "stap"] },
  },
  {
    name: "dagplan_voorstellen",
    description: "Stel het dagplan voor: hooguit drie taak-id's als top, en blokken met van/tot (UU:MM), wat er gebeurt en optioneel de taak-id. De gebruiker keurt het goed met één klik.",
    inputSchema: {
      type: "object",
      properties: { top: { type: "array", items: str }, blokken: { type: "array", items: { type: "object", properties: { van: str, tot: str, wat: str, taak: str }, required: ["van", "tot", "wat"] } } },
      required: ["top"],
    },
  },
  {
    name: "agenda_lezen",
    description: "De afspraken uit de Outlook-agenda van de gebruiker voor de komende dagen (standaard 2, hooguit 7), met id, tijd, plaats en organisator. Alleen lezen.",
    inputSchema: { type: "object", properties: { dagen: int } },
  },
  {
    name: "mail_ongelezen",
    description: "De ongelezen mail uit de inbox van de gebruiker die je nog niet eerder kreeg (standaard 10, hooguit 20), met id, afzender, onderwerp en de tekst zonder geciteerde geschiedenis. Met opnieuw=true ook wat je al eerder zag. Alleen lezen.",
    inputSchema: { type: "object", properties: { max: int, opnieuw: bool } },
  },
  {
    name: "mail_lezen",
    description: "Eén mail in zijn geheel, met de id uit mail_ongelezen. Alleen lezen.",
    inputSchema: { type: "object", properties: { id: str }, required: ["id"] },
  },
  {
    name: "bericht_melden",
    description: "Meld een mail die de gebruiker zelf nodig heeft. De gebruiker ziet een kaart met jouw 'waarom' en het concept, en verstuurt zelf. id is de mail-id uit mail_ongelezen. van is de naam van de afzender zoals de gebruiker die kent. link is het webadres van de mail als je dat hebt.",
    inputSchema: { type: "object", properties: { id: str, titel: str, van: str, waarom: str, concept: str, link: str }, required: ["id", "titel", "van", "waarom"] },
  },
  {
    name: "voorbereiding_melden",
    description: "Zet de voorbereiding voor een afspraak klaar (Markdown, hooguit tien regels), met de id uit agenda_lezen. De kaart verschijnt een halfuur voor de afspraak.",
    inputSchema: { type: "object", properties: { afspraak_id: str, voorbereiding: str }, required: ["afspraak_id", "voorbereiding"] },
  },
  {
    name: "belofte_voorstellen",
    description: "Stel een belofte met een datum voor die je in een bericht of notitie vond. wie is 'ik' (de gebruiker beloofde het) of 'ander' (iemand beloofde het aan de gebruiker). De gebruiker beslist op een kaart; zet de belofte nooit zelf als taak.",
    inputSchema: { type: "object", properties: { tekst: str, wie: { ...str, enum: ["ik", "ander"] }, persoon: str, datum: str, bron: { ...str, enum: ["mail", "notities"] }, bron_id: str, brein: str, link: str }, required: ["tekst", "wie", "bron", "bron_id"] },
  },
  {
    name: "inbox_lezen",
    description: "De geparkeerde gedachten van de gebruiker (inbox.md in het persoonlijke brein), elk met een id.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "inbox_afhandelen",
    description: "Haal één geparkeerde gedachte uit de inbox, nadat je haar als taak of notitie op de juiste plek hebt gezet.",
    inputSchema: { type: "object", properties: { id: str }, required: ["id"] },
  },
];

/** The tools that read the person's mail or calendar: an ordinary chat asks first. */
export const ASKING_TOOLS = ["agenda_lezen", "mail_ongelezen", "mail_lezen"];

const ok = (text: string): ToolResult => ({ content: [{ type: "text", text }] });
const refuse = (text: string): ToolResult => ({ content: [{ type: "text", text }], isError: true });

const time = (at: number) => {
  const date = new Date(at);
  return `${localDate(date)} ${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
};

/** What the engine says about the call, outside the arguments: the AI cannot set it. */
export type ToolContext = { sessionId: string | null };

export async function callTodayTool(service: TodayService, name: string, args: Json, context: ToolContext = { sessionId: null }): Promise<ToolResult> {
  if (!service.enabled()) return refuse("De agent op Vandaag staat uit. De gebruiker zet hem aan bij Instellingen → Agent op Vandaag.");
  const text = (key: string) => (typeof args[key] === "string" ? String(args[key]).trim() : "");
  const count = (key: string, fallback: number) => (typeof args[key] === "number" && Number.isFinite(args[key]) ? Math.trunc(Number(args[key])) : fallback);
  const yes = (key: string) => args[key] === true;

  switch (name) {
    case "taken_lijst": {
      const found = await service.scan();
      const today = localDate(Date.now());
      const mine = rankTodos(found.todos, { today, planTop: [] }).map((entry) => entry.todo);
      const backlog = yes("alles") ? found.todos.filter((todo) => todo.layer === "shared" && !todo.done && !todo.mine && !todo.owner) : [];
      const line = (todo: (typeof mine)[number]) => `- ${todo.id} · ${todo.text}${todo.due ? ` · ${todo.dueKind === "waiting" ? "wacht op, tot" : "datum"} ${todo.due}` : ""} · ${todo.brainName}${todo.owner ? ` · @${todo.owner}` : ""} · ${todo.path} · ${todo.layer === "shared" ? "team" : "eigen"}`;
      if (!mine.length && !backlog.length) return ok("Er staan geen open taken.");
      return ok([`Vandaag is ${today}. Open taken van de gebruiker (${mine.length}):`, ...mine.slice(0, 80).map(line), ...(backlog.length ? ["", `Van het team, zonder eigenaar (${backlog.length}):`, ...backlog.slice(0, 40).map(line)] : [])].join("\n"));
    }
    case "taak_toevoegen": {
      // T8: named, the project; else the project of this chat; else the personal brain. Always the own list.
      const projects = await service.projects();
      let projectId: string | null = null;
      if (text("project")) {
        const named = service.projectNamed(projects, text("project"));
        if (named === undefined) return refuse("Dat project ken ik niet. Noem het project zoals het in de app heet, of laat project leeg.");
        projectId = named?.id ?? null;
      } else if (context.sessionId) {
        // Only a project, from the engine (`TodayBrains.projectOfSession`); null for Mijn agent.
        projectId = await service.projectOfSession(context.sessionId);
      }
      const todo = await service.add({ text: text("tekst"), projectId, owner: text("eigenaar") || null, due: text("datum") || null, dueKind: yes("wacht_op") ? "waiting" : "deadline" });
      const project = projects.find((entry) => entry.id === todo.projectId);
      return ok(`Taak ${todo.id} staat in de eigen lijst van ${project?.name ?? "Mijn agent"} (${todo.path}). Alleen de gebruiker ziet hem${service.teamKnowledge ? "; delen met het team doet de gebruiker in de app" : ""}.`);
    }
    case "taak_afvinken": {
      const todo = await service.setDone(text("id"), true, "ai");
      return ok(`Afgevinkt: ${todo.text}`);
    }
    case "eerste_stap":
      await service.setStep(text("id"), text("stap"), text("waarom"));
      return ok("De eerste stap staat bij de taak.");
    case "dagplan_voorstellen": {
      const top = Array.isArray(args.top) ? args.top.filter((entry): entry is string => typeof entry === "string") : [];
      const blocks = (Array.isArray(args.blokken) ? args.blokken : []).flatMap((entry: unknown): PlanBlock[] => {
        if (typeof entry !== "object" || entry === null) return [];
        const field = (key: string) => { const value: unknown = Reflect.get(entry, key); return typeof value === "string" ? value.trim() : ""; };
        return field("van") && field("tot") && field("wat") ? [{ start: field("van"), end: field("tot"), label: field("wat"), todoId: field("taak") || null }] : [];
      });
      await service.proposePlan(top, blocks);
      return ok("Het dagplan staat bij de gebruiker ter goedkeuring.");
    }
    case "agenda_lezen": {
      const meetings = await service.meetingsFor(count("dagen", 2));
      if (!meetings.length) return ok("Geen afspraken in deze periode.");
      return ok(meetings.map((meeting) => `- ${meeting.id} · ${meeting.allDay ? `${localDate(meeting.start)} hele dag` : `${time(meeting.start)}–${time(meeting.end).slice(11)}`} · ${meeting.title}${meeting.location ? ` · ${meeting.location}` : ""}${meeting.organizer ? ` · van ${meeting.organizer}` : ""}`).join("\n"));
    }
    case "mail_ongelezen": {
      const mails = await service.unreadMail(count("max", 10), yes("opnieuw"));
      if (!mails.length) return ok(yes("opnieuw") ? "Geen ongelezen mail." : "Geen nieuwe ongelezen mail sinds de vorige ronde.");
      return ok(mails.map((mail) => `## ${mail.subject}\nid: ${mail.id}\nvan: ${mail.from}${mail.received ? `\nontvangen: ${mail.received}` : ""}${mail.link ? `\nlink: ${mail.link}` : ""}\n\n${mail.text}`).join("\n\n---\n\n"));
    }
    case "mail_lezen": {
      const mail = await service.mail(text("id"));
      return mail ? ok(`## ${mail.subject}\nvan: ${mail.from}\n\n${mail.text}`) : refuse("Die mail is niet gevonden. Gebruik de id uit mail_ongelezen.");
    }
    case "bericht_melden":
      return ok(await service.reportMessage({ id: text("id"), title: text("titel"), from: text("van"), why: text("waarom"), draft: text("concept") || null, link: text("link") || null }));
    case "voorbereiding_melden":
      return ok(await service.reportPrep(text("afspraak_id"), text("voorbereiding")));
    case "belofte_voorstellen":
      return ok(await service.proposeCommitment({
        text: text("tekst"), who: text("wie") === "ander" ? "theirs" : "mine", person: text("persoon") || null, due: text("datum") || null,
        source: text("bron") === "mail" ? "mail" : "notes", sourceId: text("bron_id"), brain: text("brein") || null, link: text("link") || null,
      }));
    case "inbox_lezen": {
      const entries = await service.inbox();
      return ok(entries.length ? entries.map((entry) => `- ${entry.id} · ${entry.text}`).join("\n") : "De inbox is leeg.");
    }
    case "inbox_afhandelen":
      return (await service.fileInbox(text("id"))) ? ok("Uit de inbox gehaald.") : refuse("Die gedachte staat niet (meer) in de inbox.");
    default:
      return refuse(`Onbekend hulpmiddel ${name}.`);
  }
}

function tokenMatches(header: string | null, token: string): boolean {
  const given = Buffer.from((header ?? "").replace(/^Bearer\s+/i, ""));
  const expected = Buffer.from(token);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

const rpc = (id: unknown, result: unknown) => ({ jsonrpc: "2.0", id, result });
const rpcError = (id: unknown, code: number, message: string) => ({ jsonrpc: "2.0", id, error: { code, message } });

/** MCP over HTTP (JSON-RPC in a POST, a JSON answer), as the brains server does it. */
export async function handleTodayMcp(request: Request, token: string, service: TodayService): Promise<Response> {
  if (!tokenMatches(request.headers.get("authorization"), token)) return new Response("Unauthorized", { status: 401 });
  if (request.method === "GET") return new Response(null, { status: 405, headers: { allow: "POST" } });
  if (request.method === "DELETE") return new Response(null, { status: 204 });
  if (request.method !== "POST") return new Response(null, { status: 405 });
  let body: unknown;
  try { body = JSON.parse(await request.text()); } catch { return Response.json(rpcError(null, -32700, "Parse error"), { status: 400 }); }
  const messages = Array.isArray(body) ? body : [body];
  const answers: unknown[] = [];
  for (const message of messages) {
    if (typeof message !== "object" || message === null) continue;
    const id: unknown = Reflect.get(message, "id");
    const method: unknown = Reflect.get(message, "method");
    const params: unknown = Reflect.get(message, "params");
    const paramRecord: Json = typeof params === "object" && params !== null ? Object.fromEntries(Object.entries(params)) : {};
    if (id === undefined) continue;
    if (method === "initialize") {
      const asked = typeof paramRecord.protocolVersion === "string" ? paramRecord.protocolVersion : "2025-06-18";
      answers.push(rpc(id, { protocolVersion: asked, capabilities: { tools: { listChanged: false } }, serverInfo: { name: MCP_SERVER_NAME, version: "0.1.0" } }));
    } else if (method === "ping") {
      answers.push(rpc(id, {}));
    } else if (method === "tools/list") {
      const descriptions: Record<string, string> = {
        taken_lijst: "De open taken van de gebruiker in de eigen lijsten, in volgorde van urgentie, met id, brein, eigenaar en datum.",
        taak_toevoegen: "Zet een taak in de eigen lijst van de gebruiker (taken.md), in het genoemde of huidige project, anders in het persoonlijke brein.",
        taak_afvinken: "Vink een eigen taak af. Alleen als de gebruiker dat vraagt of als je de taak aantoonbaar zelf hebt afgerond.",
        belofte_voorstellen: "Stel een belofte met een datum voor die je in een mail vond. De gebruiker beslist op een kaart; zet de belofte nooit zelf als taak.",
      };
      answers.push(rpc(id, { tools: service.teamKnowledge ? TODAY_TOOLS : TODAY_TOOLS.map((tool) => ({ ...tool, description: descriptions[tool.name] ?? tool.description })) }));
    } else if (method === "tools/call") {
      const name = typeof paramRecord.name === "string" ? paramRecord.name : "";
      const args: Json = typeof paramRecord.arguments === "object" && paramRecord.arguments !== null ? Object.fromEntries(Object.entries(paramRecord.arguments)) : {};
      // Outside the arguments, as the brains server reads it: the AI cannot set it.
      const meta: unknown = paramRecord._meta;
      const session: unknown = typeof meta === "object" && meta !== null ? Reflect.get(meta, "ai.opencode/sessionID") : null;
      try {
        answers.push(rpc(id, await callTodayTool(service, name, args, { sessionId: typeof session === "string" && session ? session : null })));
      } catch (error) {
        answers.push(rpc(id, refuse(error instanceof TodayError ? error.message : `Dat lukte niet: ${error instanceof Error ? error.message : String(error)}`)));
      }
    } else {
      answers.push(rpcError(id, -32601, "Method not found"));
    }
  }
  if (!answers.length) return new Response(null, { status: 202 });
  return Response.json(Array.isArray(body) ? answers : answers[0], { headers: { "cache-control": "no-store" } });
}
