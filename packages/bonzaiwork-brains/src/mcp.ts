import { createHash, timingSafeEqual } from "node:crypto";
import { mkdir, readdir, readFile, stat, writeFile } from "node:fs/promises";
import { dirname, join, posix } from "node:path";

import { DREAM_NAME, DREAM_READ_TOOL } from "./dream.ts";
import { brainPath, IDENTITY_FILES, INSTRUCTION_FILES, type IdentityFile } from "./personal.ts";
import { SHARE_MESSAGES } from "./messages.ts";
import { SHARE_LIMITS, SHARE_TOOL, SHARE_TOOL_NAME } from "./share.ts";
import { ALWAYS_EXCLUDED_FOLDERS, pathIs } from "./trust.ts";

/**
 * The local MCP server "breinen" (plan §5.2, §7.3), for the engine only:
 * loopback, a local token, Markdown only, writes only in the personal brain
 * and never in its instructions. Other brains on this laptop are read-only;
 * brein_zoeken and brein_lezen ask the user first (engine `ask` rule). The
 * instructions change only through a card: voorkeur_voorstellen for a
 * preference, identiteit_voorstellen for `USER.md` and `SOUL.md`. Nothing goes to a team but through a
 * card too: brein_delen offers notes, the user decides (sharing.ts).
 */
export type TeamBrain = { id: string; name: string; description: string; root: string; lastSyncAt: number | null };

export type PersonalAccess = {
  teamKnowledge?: boolean;
  /** The personal brain's folder, or null when there is none yet. */
  root(): string | null;
  /** A tool changed this file: the next quiet moment records it as the AI's. */
  wrote(path: string): void;
  /** A card for the user: a preference, or with `target` a change to `USER.md` or `SOUL.md`. */
  propose(text: string, reason: string | null, target?: { file: IdentityFile; replaces: string | null }): Promise<string>;
  /** The chats since the previous dream (dream.ts); refused outside a dream run. */
  dreamChats?(): Promise<{ ok: true; text: string } | { ok: false; reason: string }>;
  /** The project brains on this laptop. */
  teamBrains(): Promise<TeamBrain[]>;
  /** Brings a brain up to date before it is read, when it is quiet; never waits long. */
  refresh(id: string): Promise<void>;
  /**
   * `brein_delen` (delen-op-verzoek fase 5): a share card in the calling chat. `sessionId` is the chat the engine
   * says calls (`_meta`), never an argument of the AI; null when the engine does not say.
   */
  share(sessionId: string | null, args: Record<string, unknown>): Promise<ToolAnswer>;
};

/** What a tool behind a card answers the AI: done, or refused with a sentence. */
export type ToolAnswer = { ok: boolean; text: string };

type Json = Record<string, unknown>;
type ToolResult = { content: Array<{ type: "text"; text: string }>; isError?: boolean };

const PROTOCOL_VERSION = "2025-06-18";
const MAX_READ = 512 * 1024;
const MAX_WRITE = 256 * 1024;
/** One change to `USER.md` or `SOUL.md`: these go into every chat, so a proposal stays small. */
const MAX_IDENTITY = 8 * 1024;

const str = { type: "string" };
export const BRAIN_TOOLS = [
  {
    name: "persoonlijk_brein_lezen",
    description: "Lees één Markdown-bestand uit het persoonlijke brein van de gebruiker. Geeft de inhoud en de versie die je meegeeft bij bewerken.",
    inputSchema: { type: "object", properties: { pad: { ...str, description: "Pad binnen het persoonlijke brein, zoals de AGENTS.md van dat brein het noemt (bijvoorbeeld USER.md of _system/Index.md)" } }, required: ["pad"] },
  },
  {
    name: "persoonlijk_brein_zoeken",
    description: "Zoek in het persoonlijke brein op woorden in titels, beschrijvingen en tekst. Waar alles staat, zegt de AGENTS.md van het brein (in je instructies).",
    inputSchema: { type: "object", properties: { vraag: { ...str, description: "Waar je naar zoekt" } }, required: ["vraag"] },
  },
  {
    name: "persoonlijk_brein_schrijven",
    description: "Maak een nieuwe notitie in het persoonlijke brein (alleen .md), op de plek en in de vorm die de AGENTS.md van het brein (in je instructies) voorschrijft. Bestaat het bestand al, gebruik dan persoonlijk_brein_bewerken.",
    inputSchema: { type: "object", properties: { pad: str, inhoud: str }, required: ["pad", "inhoud"] },
  },
  {
    name: "persoonlijk_brein_bewerken",
    description: "Vervang één passage in een bestaande notitie van het persoonlijke brein. Geef de versie mee die persoonlijk_brein_lezen gaf; is de notitie intussen veranderd, lees dan opnieuw.",
    inputSchema: { type: "object", properties: { pad: str, oud: { ...str, description: "De passage zoals hij nu precies staat" }, nieuw: str, versie: str }, required: ["pad", "oud", "nieuw", "versie"] },
  },
  {
    name: "breinen_lijst",
    description: "De gedeelde breinen op deze laptop: naam, waar ze over gaan, wanneer bijgewerkt. Kijk alleen in een ander brein als de gebruiker erom vraagt; denk je dat er een helpt, stel het dan in één zin voor en wacht.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "brein_zoeken",
    description: "Zoek in een ander gedeeld brein (alleen lezen). Begint bij _system/Index.md, de inhoudsopgave van het brein, en zoekt daarna op woorden. Gebruik wat je vindt in het huidige project, met de bron erbij.",
    inputSchema: { type: "object", properties: { brein: { ...str, description: "Naam van het brein uit breinen_lijst" }, vraag: str }, required: ["brein", "vraag"] },
  },
  {
    name: "brein_lezen",
    description: "Lees één Markdown-bestand uit een ander gedeeld brein (alleen lezen). Neem over wat je nodig hebt in het huidige project, met bronvermelding (brein en pad).",
    inputSchema: { type: "object", properties: { brein: { ...str, description: "Naam van het brein uit breinen_lijst" }, pad: str }, required: ["brein", "pad"] },
  },
  {
    name: "voorkeur_voorstellen",
    description: "Stel een voorkeur van de gebruiker voor ('samenvattingen altijd in drie punten'). De gebruiker ziet een kaart en beslist; schrijf voorkeuren nooit zelf.",
    inputSchema: { type: "object", properties: { voorkeur: str, reden: str }, required: ["voorkeur"] },
  },
  {
    name: "identiteit_voorstellen",
    description: "Stel een wijziging voor in USER.md (wie de gebruiker is) of SOUL.md (wie jij bent) van het persoonlijke brein. De gebruiker ziet een kaart met de oude en de nieuwe tekst en beslist; schrijf deze bestanden nooit zelf.",
    inputSchema: {
      type: "object",
      properties: {
        bestand: { ...str, enum: [...IDENTITY_FILES] },
        nieuw: { ...str, description: "De nieuwe tekst" },
        oud: { ...str, description: "De passage die vervangen wordt, precies zoals hij nu in het bestand staat; leeg om aan het eind toe te voegen" },
        reden: { ...str, description: "Eén zin: waar dit uit blijkt" },
      },
      required: ["bestand", "nieuw"],
    },
  },
  {
    name: DREAM_READ_TOOL,
    description: `Alleen voor de droomronde ("${DREAM_NAME}"): de chats van de gebruiker sinds de vorige droomronde, in alle projecten, met wat de gebruiker en de AI schreven. Werkt niet in een andere chat.`,
    inputSchema: { type: "object", properties: {} },
  },
  SHARE_TOOL,
];

export function contentVersion(content: string): string {
  return createHash("sha256").update(content).digest("hex").slice(0, 16);
}

const ok = (text: string): ToolResult => ({ content: [{ type: "text", text }] });
const refuse = (text: string): ToolResult => ({ content: [{ type: "text", text }], isError: true });

/** The instruction files go into every chat: only the user changes them (plan §7.3). */
/** One of the files that go into every chat, however the path writes it (`pathIs`: case, a short name of Windows). */
function isInstructionFile(path: string): boolean {
  return INSTRUCTION_FILES.some((file) => pathIs(path, file));
}

const identityFile = (path: string): IdentityFile | null => IDENTITY_FILES.find((file) => pathIs(path.trim(), file)) ?? null;

async function search(root: string, query: string): Promise<string> {
  const terms = query.toLowerCase().split(/\s+/).filter((term) => term.length > 1);
  if (!terms.length) return "Geef een paar woorden om op te zoeken.";
  const skip = new Set(ALWAYS_EXCLUDED_FOLDERS);
  const hits: Array<{ path: string; score: number; title: string; fragment: string }> = [];
  let seen = 0;
  async function walk(relative: string): Promise<void> {
    if (seen > 5000) return;
    for (const entry of await readdir(join(root, relative), { withFileTypes: true }).catch(() => [])) {
      const path = relative ? `${relative}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        if (entry.name.startsWith(".") || skip.has(path.toLowerCase())) continue;
        await walk(path);
      } else if (entry.isFile() && /\.md$/i.test(entry.name)) {
        seen += 1;
        // Files that are only online (OneDrive on demand) report blocks but no data; size alone is cheap.
        const info = await stat(join(root, path)).catch(() => null);
        if (!info || info.size > MAX_READ) continue;
        const text = await readFile(join(root, path), "utf8").catch(() => null);
        if (text === null) continue;
        const lower = text.toLowerCase();
        const head = lower.slice(0, 600);
        let score = 0;
        for (const term of terms) {
          if (!lower.includes(term)) continue;
          score += 1 + (head.includes(term) ? 2 : 0) + (path.toLowerCase().includes(term) ? 2 : 0);
        }
        if (!score) continue;
        const at = Math.max(0, lower.indexOf(terms.find((term) => lower.includes(term)) ?? "") - 80);
        const title = /^#\s+(.+)$/m.exec(text)?.[1]?.trim() ?? posix.basename(path, ".md");
        hits.push({ path, score, title, fragment: text.slice(at, at + 240).replace(/\s+/g, " ").trim() });
      }
    }
  }
  await walk("");
  if (!hits.length) return `Niets gevonden voor "${query}".`;
  return hits.sort((a, b) => b.score - a.score).slice(0, 8)
    .map((hit) => `- ${hit.title} (\`${hit.path}\`): …${hit.fragment}…`).join("\n");
}

/**
 * A brain by its name or a clear part of it. A shared layer is named after its project's werkmap
 * (`describeBrain`); its clone's folder is a technical one and never matches (delen-op-verzoek fase 3).
 */
export function findBrain(brains: TeamBrain[], wanted: string): TeamBrain | null {
  const key = wanted.trim().toLowerCase().replace(/[-_]?brein$/, "").trim();
  if (!key) return null;
  const name = (brain: TeamBrain) => brain.name.toLowerCase();
  const exact = brains.filter((brain) => name(brain) === key || name(brain).replace(/[-_]?brein$/, "").trim() === key);
  if (exact.length === 1) return exact[0] ?? null;
  const partial = brains.filter((brain) => name(brain).includes(key));
  return partial.length === 1 ? partial[0] ?? null : null;
}

async function teamTool(access: PersonalAccess, name: string, text: (key: string) => string): Promise<ToolResult> {
  const brains = await access.teamBrains();
  if (name === "breinen_lijst") {
    if (!brains.length) return ok("Er staan nog geen gedeelde breinen op deze laptop.");
    return ok(brains.map((brain) => `- ${brain.name}${brain.description ? `: ${brain.description}` : ""}${brain.lastSyncAt ? ` (bijgewerkt ${new Date(brain.lastSyncAt).toISOString().slice(0, 16).replace("T", " ")})` : ""}`).join("\n"));
  }
  const brain = findBrain(brains, text("brein"));
  if (!brain) return refuse(`Geen brein "${text("brein")}" gevonden. Kies een naam uit breinen_lijst.`);
  await access.refresh(brain.id).catch(() => undefined);
  if (name === "brein_zoeken") {
    const query = text("vraag");
    const index = await readFile(join(brain.root, "_system", "Index.md"), "utf8").catch(() => null);
    const found = await search(brain.root, query);
    return ok(`Brein ${brain.name}${index ? ` (begin bij _system/Index.md)` : ""}:\n${found}`);
  }
  const checked = await brainPath(brain.root, text("pad"));
  if (!checked.ok) return refuse(checked.reason);
  const content = await readFile(checked.absolute, "utf8").catch(() => null);
  if (content === null) return refuse(`${checked.path} bestaat niet in ${brain.name}.`);
  if (Buffer.byteLength(content) > MAX_READ) return refuse(`${checked.path} is te groot om in één keer te lezen.`);
  return ok(`Uit het brein ${brain.name}, ${checked.path} (alleen lezen; noem deze bron als je het gebruikt):\n\n${content}`);
}

const TEAM_READ_TOOLS = new Set(["breinen_lijst", "brein_zoeken", "brein_lezen"]);
const isTeamTool = (name: string): boolean => name === SHARE_TOOL_NAME || TEAM_READ_TOOLS.has(name);

/** The chat that calls, as the engine sends it in `params._meta` (engine v2; v1 sends none, measured in fase 5). */
export type ToolCall = { sessionId: string | null };

export async function callBrainTool(access: PersonalAccess, name: string, args: Json, call: ToolCall = { sessionId: null }): Promise<ToolResult> {
  const text = (key: string) => (typeof args[key] === "string" ? String(args[key]) : "");
  if (access.teamKnowledge === false && isTeamTool(name)) return refuse("Teamkennis staat uit.");
  if (TEAM_READ_TOOLS.has(name)) return teamTool(access, name, text);
  if (name === SHARE_TOOL_NAME) {
    const answer = await access.share(call.sessionId, args);
    return answer.ok ? ok(answer.text) : refuse(answer.text);
  }
  if (name === DREAM_READ_TOOL) {
    const read = access.dreamChats ? await access.dreamChats() : { ok: false as const, reason: "Dromen is er niet op deze laptop." };
    return read.ok ? ok(read.text) : refuse(read.reason);
  }
  const root = access.root();
  if (!root) return refuse("Er is nog geen persoonlijk brein. De gebruiker maakt het aan bij Mijn agent.");
  if (name === "persoonlijk_brein_zoeken") return ok(await search(root, text("vraag")));
  if (name === "voorkeur_voorstellen") {
    const preference = text("voorkeur").trim();
    if (!preference) return refuse("Geef de voorkeur in één zin.");
    await access.propose(preference.slice(0, 2000), text("reden").trim().slice(0, 1000) || null);
    return ok("Het voorstel staat bij de gebruiker. Ga door met de taak; schrijf de voorkeur niet zelf.");
  }
  if (name === "identiteit_voorstellen") {
    const file = identityFile(text("bestand"));
    if (!file) return refuse(`Kies ${IDENTITY_FILES.join(" of ")}.`);
    const next = text("nieuw").trim();
    if (!next) return refuse("Geef de nieuwe tekst.");
    if (Buffer.byteLength(next) > MAX_IDENTITY) return refuse("Dit voorstel is te lang; stel het in delen voor.");
    const old = text("oud").trim() ? text("oud") : null;
    if (old !== null) {
      const current = await readFile(join(root, file), "utf8").catch(() => null);
      const count = current === null ? 0 : current.split(old).length - 1;
      if (count !== 1) return refuse(count === 0 ? `De passage staat niet (meer) precies zo in ${file}. Lees ${file} opnieuw met persoonlijk_brein_lezen.` : "De passage staat er vaker in; neem meer tekst mee zodat hij uniek is.");
    }
    await access.propose(next, text("reden").trim().slice(0, 1000) || null, { file, replaces: old });
    return ok(`Het voorstel voor ${file} staat bij de gebruiker. Schrijf ${file} niet zelf.`);
  }
  const checked = await brainPath(root, text("pad"), name !== "persoonlijk_brein_lezen");
  if (!checked.ok) return refuse(checked.reason);
  const current = await readFile(checked.absolute, "utf8").catch(() => null);
  if (name === "persoonlijk_brein_lezen") {
    if (current === null) return refuse(`${checked.path} bestaat niet.`);
    if (Buffer.byteLength(current) > MAX_READ) return refuse(`${checked.path} is te groot om in één keer te lezen.`);
    return ok(`versie: ${contentVersion(current)}\n\n${current}`);
  }
  if (isInstructionFile(checked.path)) return refuse(`${checked.path} gaat mee in elke chat; stel een wijziging voor met ${identityFile(checked.path) ? "identiteit_voorstellen" : "voorkeur_voorstellen"}.`);
  if (name === "persoonlijk_brein_schrijven") {
    if (current !== null) return refuse(`${checked.path} bestaat al. Lees hem en gebruik persoonlijk_brein_bewerken.`);
    const content = text("inhoud");
    if (Buffer.byteLength(content) > MAX_WRITE) return refuse("Deze notitie is te groot; splits hem op.");
    await mkdir(dirname(checked.absolute), { recursive: true });
    await writeFile(checked.absolute, content, { flag: "wx" });
    access.wrote(checked.path);
    return ok(`Nieuwe notitie ${checked.path} geschreven. versie: ${contentVersion(content)}`);
  }
  if (name === "persoonlijk_brein_bewerken") {
    if (current === null) return refuse(`${checked.path} bestaat niet; maak hem met persoonlijk_brein_schrijven.`);
    // The user may be typing in Obsidian, or a cloud sync brought a change: never overwrite that.
    if (contentVersion(current) !== text("versie").trim()) return refuse(`${checked.path} is veranderd sinds je hem las. Lees hem opnieuw en probeer het dan.`);
    const old = text("oud");
    const count = old ? current.split(old).length - 1 : 0;
    if (count !== 1) return refuse(count === 0 ? "De passage staat niet (meer) precies zo in de notitie." : "De passage staat er vaker in; neem meer tekst mee zodat hij uniek is.");
    const next = current.replace(old, () => text("nieuw"));
    await writeFile(checked.absolute, next);
    access.wrote(checked.path);
    return ok(`${checked.path} bijgewerkt. versie: ${contentVersion(next)}`);
  }
  return refuse(`Onbekend hulpmiddel ${name}.`);
}

function tokenMatches(header: string | null, token: string): boolean {
  const given = Buffer.from((header ?? "").replace(/^Bearer\s+/i, ""));
  const expected = Buffer.from(token);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

const rpc = (id: unknown, result: unknown) => ({ jsonrpc: "2.0", id, result });
const rpcError = (id: unknown, code: number, message: string) => ({ jsonrpc: "2.0", id, error: { code, message } });

/** The body as text, read up to `limit` bytes and no further: null when there is more. */
async function readLimited(request: Request, limit: number): Promise<string | null> {
  const reader = request.body?.getReader();
  if (!reader) return "";
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) {
      await reader.cancel().catch(() => undefined);
      return null;
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks).toString("utf8");
}

/** MCP over HTTP (JSON-RPC in a POST, a JSON answer): enough for the engine's client. */
export async function handleMcpRequest(request: Request, token: string, access: PersonalAccess): Promise<Response> {
  if (!tokenMatches(request.headers.get("authorization"), token)) return new Response("Unauthorized", { status: 401 });
  if (request.method === "GET") return new Response(null, { status: 405, headers: { allow: "POST" } });
  if (request.method === "DELETE") return new Response(null, { status: 204 });
  if (request.method !== "POST") return new Response(null, { status: 405 });
  // A share proposal is the largest thing that comes in (fase 5, R3): anything larger is not read further than the
  // limit, and gets a sentence the AI can act on (B10); the engine shows the body of a refused request to the AI.
  const tooLarge = () => Response.json(rpcError(null, -32600, SHARE_MESSAGES.request(SHARE_LIMITS.requestBytes)), { status: 413 });
  if (Number(request.headers.get("content-length") ?? 0) > SHARE_LIMITS.requestBytes) return tooLarge();
  const raw = await readLimited(request, SHARE_LIMITS.requestBytes);
  if (raw === null) return tooLarge();
  let body: unknown;
  try { body = JSON.parse(raw); } catch { return Response.json(rpcError(null, -32700, "Parse error"), { status: 400 }); }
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
      const asked = typeof paramRecord.protocolVersion === "string" ? paramRecord.protocolVersion : PROTOCOL_VERSION;
      answers.push(rpc(id, { protocolVersion: asked, capabilities: { tools: { listChanged: false } }, serverInfo: { name: "breinen", version: "0.1.0" } }));
    } else if (method === "ping") {
      answers.push(rpc(id, {}));
    } else if (method === "tools/list") {
      answers.push(rpc(id, { tools: access.teamKnowledge === false ? BRAIN_TOOLS.filter((tool) => !isTeamTool(tool.name)) : BRAIN_TOOLS }));
    } else if (method === "tools/call") {
      const name = typeof paramRecord.name === "string" ? paramRecord.name : "";
      const args: Json = typeof paramRecord.arguments === "object" && paramRecord.arguments !== null ? Object.fromEntries(Object.entries(paramRecord.arguments)) : {};
      // Outside the arguments: the AI cannot set it (delen-op-verzoek fase 5, D1).
      const meta: unknown = paramRecord._meta;
      const session: unknown = typeof meta === "object" && meta !== null ? Reflect.get(meta, "ai.opencode/sessionID") : null;
      try {
        answers.push(rpc(id, await callBrainTool(access, name, args, { sessionId: typeof session === "string" && session ? session : null })));
      } catch (error) {
        answers.push(rpc(id, refuse(`Dat lukte niet: ${error instanceof Error ? error.message : String(error)}`)));
      }
    } else {
      answers.push(rpcError(id, -32601, "Method not found"));
    }
  }
  if (!answers.length) return new Response(null, { status: 202 });
  return Response.json(Array.isArray(body) ? answers : answers[0], { headers: { "cache-control": "no-store" } });
}
