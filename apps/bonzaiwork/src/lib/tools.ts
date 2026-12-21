import { PERSONAL_CONNECTION_PREFIX, personalConnectionNameOf, SHARED_FOLDER } from "@bonzaiwork/policy";

import type { Message, MessagePart, ToolPart } from "~/backend/types";
import { copy } from "~/copy";
import { pick } from "~/lib/pick";
import { suggestedServiceLabel } from "~/lib/service-labels";

/**
 * Tool activity in plain Dutch (DESIGN.md C3, C4): sentence first, past tense
 * when done, present tense while running. Engine tool names never reach the
 * screen; raw input/output lives under "Technische details".
 */

export type ToolKind = "read" | "write" | "edit" | "shell" | "search" | "list" | "web" | "websearch" | "subtask" | "skill" | "connection" | "other";

export type ToolLabel = {
  kind: ToolKind;
  /** The sentence without its object, e.g. "Las". */
  verb: string;
  /** The object, e.g. a file name. Shown in mono when `code`. */
  object: string | null;
  code: boolean;
  /** For connections: the service, e.g. "Linear". */
  service: string | null;
};

/** Bookkeeping steps that do no visible work (DESIGN.md T2); a question shows as its own card. */
const HIDDEN_TOOLS = new Set(["todowrite", "todoread", "invalid", "openwork_context", "openwork_query", "question"]);

/** OpenWork's built-in v2 tools: their kind and service; the words are in `copy.tools.builtIn`. */
const BUILT_IN = {
  browser_open: { kind: "web" },
  browser_act: { kind: "web" },
  browser_observe: { kind: "web" },
  browser_extract: { kind: "web" },
  browser_tabs: { kind: "web" },
  browser_handoff: { kind: "web" },
  openwork_gmail_draft: { kind: "connection", service: "Gmail" },
  openwork_outlook_draft: { kind: "connection", service: "Outlook" },
  openwork_drive_upload: { kind: "connection", service: "Google Drive" },
  openwork_execute: { kind: "connection" },
  execute: { kind: "connection" },
} satisfies Record<keyof typeof copy.tools.builtIn, { kind: ToolKind; service?: string }>;

/**
 * Files BonzaiWork and the AI keep for themselves, never notes of the user: the system folder, the instructions
 * for the AI, the agent's own files and the team's werkwijzen (A10). Paths as a brain lays them out, also under a
 * project's werkmap.
 */
const SYSTEM_PARTS = new Set(["_system", "HARNESS", "_meta"]);
const SYSTEM_FILES = new Set(["AGENTS.md", "USER.md", "SOUL.md"]);

export function isSystemFile(path: string): boolean {
  const parts = path.split(/[\\/]/);
  return parts.some((part) => SYSTEM_PARTS.has(part)) || SYSTEM_FILES.has(parts.at(-1) ?? "");
}

/**
 * The same files in the team's folder of a project: not knowledge, so reading them is no source and no step to
 * show (A45, DESIGN.md T2).
 */
export function isTeamSystemFile(path: string): boolean {
  const parts = path.split(/[\\/]/);
  const at = parts.indexOf(SHARED_FOLDER);
  return at >= 0 && isSystemFile(parts.slice(at + 1).join("/"));
}

function str(input: Record<string, unknown>, ...keys: string[]): string | null {
  for (const key of keys) {
    const value = input[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return null;
}

/** Engine tools that change files: a completed one changed what it names (P1). */
const CHANGE_TOOLS = new Set(["write", "edit", "multiedit", "patch", "apply_patch"]);

/**
 * The files an apply_patch envelope names ("*** Update File: notes/a.md"), in order. The patch
 * tool takes no file path of its own, so without this a patch that worked changed "nothing".
 */
export function patchFiles(patch: string): string[] {
  const files: string[] = [];
  for (const match of patch.matchAll(/^\*\*\* (?:Add|Update|Delete) File: (.+)$|^\*\*\* Move to: (.+)$/gm)) {
    const path = (match[1] ?? match[2] ?? "").trim();
    if (path && !files.includes(path)) files.push(path);
  }
  return files;
}

/** The files a step works on: its own path, or the files its patch names. */
export function stepFiles(part: ToolPart): string[] {
  const path = str(part.input, "filePath", "file_path", "path", "filename");
  if (path) return [path];
  const patch = str(part.input, "patchText", "patch", "diff");
  return patch ? patchFiles(patch) : [];
}

export function fileName(path: string): string {
  return path.split(/[\\/]/).filter(Boolean).at(-1) ?? path;
}

function host(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

function truncate(text: string, max = 64): string {
  const single = text.replace(/\s+/g, " ").trim();
  return single.length > max ? `${single.slice(0, max - 1)}…` : single;
}

function serviceName(engineName: string): string {
  // A personal connection is `my_<name>` in the engine; people know it by the name they gave it.
  const id = personalConnectionNameOf(engineName) ?? engineName;
  const known: Record<string, string> = {
    github: "GitHub",
    gitlab: "GitLab",
    linear: "Linear",
    notion: "Notion",
    google: "Google",
    gmail: "Gmail",
    gdrive: "Google Drive",
    drive: "Google Drive",
    "google-drive": "Google Drive",
    calendar: "Agenda",
    jira: "Jira",
    hubspot: "HubSpot",
    exact: "Exact Online",
    stripe: "Stripe",
    figma: "Figma",
    sentry: "Sentry",
    supabase: "Supabase",
    microsoft: "Microsoft 365",
    ms365: "Microsoft 365",
    m365: "Microsoft 365",
    outlook: "Outlook",
    teams: "Teams",
    sharepoint: "SharePoint",
  };
  return suggestedServiceLabel(id) ?? known[id.toLowerCase()] ?? id.charAt(0).toUpperCase() + id.slice(1);
}

/** A call like `tools.ms365.list_events(` or `tools["ms365"]["list-calendar-events"](`. */
const TOOL_CALL = /\btools\s*(?:\.\s*([A-Za-z_$][\w$]*)|\[\s*(["'`])([^"'`]+)\2\s*\])\s*(?:\.\s*([A-Za-z_$][\w$]*)|\[\s*(["'`])([^"'`]+)\5\s*\])\s*\(/g;
/** Discovery: `search({ query: "...", namespace: "ms365" })`. */
const SEARCH_CALL = /\bsearch\s*\(\s*\{([^}]*)\}/;

function literal(source: string, key: string): string | null {
  const match = new RegExp(String.raw`\b${key}\s*:\s*(["'\`])((?:\\.|(?!\1).)*)\1`).exec(source);
  return match?.[2]?.trim() || null;
}

function humanAction(action: string): string {
  return action.replace(/[_-]+/g, " ").trim();
}

/**
 * What a Code Mode script did with the connections, so the collapsed row says
 * which connection and action ran (C4) instead of a generic sentence.
 */
function describeConnectionCode(code: string, tense: (words: readonly [string, string]) => string): ToolLabel | null {
  const calls: { service: string; action: string }[] = [];
  for (const match of code.matchAll(TOOL_CALL)) {
    const namespace = match[1] ?? match[3];
    const action = match[4] ?? match[6];
    if (!namespace || !action) continue;
    const call = { service: serviceName(namespace), action: humanAction(action) };
    if (!calls.some((seen) => seen.service === call.service && seen.action === call.action)) calls.push(call);
  }
  const first = calls[0];
  if (first) {
    const more = copy.tools.otherActions(calls.length - 1);
    return { kind: "connection", verb: tense(copy.tools.usedService(first.service)), object: `${truncate(first.action, 48)}${more}`, code: false, service: first.service };
  }
  // Looking up what a connection can do is not using it: no service for usedCapabilities.
  const search = SEARCH_CALL.exec(code)?.[1];
  if (search === undefined) return null;
  const namespace = literal(search, "namespace");
  const query = literal(search, "query");
  return { kind: "connection", verb: tense(copy.tools.searchedService(namespace ? serviceName(namespace) : null)), object: query ? `"${truncate(query, 40)}"` : copy.tools.possibilities, code: false, service: null };
}

/** Visible in the transcript at all? Bookkeeping steps are not (T2). */
export function isVisibleTool(part: ToolPart): boolean {
  if (HIDDEN_TOOLS.has(part.tool)) return false;
  // Reading what the team keeps for the agent (its register, its ways of working) is no visible work (A45).
  const path = part.tool === "read" ? str(part.input, "filePath", "file_path", "path", "filename") : null;
  return !(path && isTeamSystemFile(path));
}

/**
 * A step of a turn as the turn shows it and counts it ("Gewerkt 3 s · 2 stappen"): a visible tool step, or
 * thinking with words or still going. One rule for what is on screen and what is spoken.
 */
export function isTurnStep(part: MessagePart): boolean {
  return part.type === "reasoning" ? part.text.length > 0 || part.endedAt === null : part.type === "tool" && isVisibleTool(part);
}

export function describeTool(part: ToolPart): ToolLabel {
  const done = part.status === "completed" || part.status === "error";
  const tense = (words: readonly [string, string]) => (done ? words[0] : words[1]);
  const t = copy.tools;
  const input = part.input;
  const path = str(input, "filePath", "file_path", "path", "filename");
  const builtIn = pick<{ kind: ToolKind; service?: string }>(BUILT_IN, part.tool);
  if (builtIn?.kind === "connection" && !builtIn.service) {
    const code = str(input, "code");
    const fromCode = code ? describeConnectionCode(code, tense) : null;
    if (fromCode) return fromCode;
  }
  const builtInWords = pick(t.builtIn, part.tool);
  if (builtIn && builtInWords) return { kind: builtIn.kind, verb: tense(builtInWords), object: null, code: false, service: builtIn.service ?? null };
  if (part.tool.startsWith("computer_")) return { kind: "other", verb: tense(t.computer), object: null, code: false, service: null };
  // The brains MCP (plan §5.2): "Las Offerteproces in het project Sales", in words, not tool names.
  if (part.tool.startsWith("breinen_")) {
    const project = str(input, "brein");
    const note = str(input, "pad");
    switch (part.tool.slice("breinen_".length)) {
      case "breinen_lijst": return { kind: "read", verb: tense(t.brainsList), object: null, code: false, service: null };
      case "brein_zoeken":
      case "persoonlijk_brein_zoeken": return { kind: "search", verb: tense(t.brainSearch(project)), object: `"${truncate(str(input, "vraag") ?? "", 40)}"`, code: false, service: null };
      case "brein_lezen":
      case "persoonlijk_brein_lezen": return { kind: "read", verb: tense(t.read), object: `${note ? fileName(note) : t.aNote}${t.brainWhere(project)}`, code: false, service: null };
      case "persoonlijk_brein_schrijven":
      case "persoonlijk_brein_bewerken": return { kind: "write", verb: tense(t.brainWrite), object: note ? fileName(note) : t.aNote, code: Boolean(note), service: null };
      case "voorkeur_voorstellen": return { kind: "other", verb: tense(t.preference), object: null, code: false, service: null };
      // An offer to share (A45): what it did, or that it did not work; never "Gebruikte Breinen".
      case "brein_delen": return { kind: "other", verb: part.status === "error" ? t.shareOfferFailed : tense(t.shareOffer), object: null, code: false, service: null };
    }
  }
  if (part.tool.startsWith("drive_")) return { kind: "connection", verb: tense(t.drive), object: null, code: false, service: "Drive" };
  switch (part.tool) {
    case "read":
      return { kind: "read", verb: tense(t.read), object: path ? fileName(path) : t.aFile, code: Boolean(path), service: null };
    case "write":
      return { kind: "write", verb: tense(t.write), object: path ? fileName(path) : t.aFile, code: Boolean(path), service: null };
    case "edit":
    case "multiedit":
    case "patch":
    case "apply_patch": {
      const files = stepFiles(part);
      if (files.length > 1) return { kind: "edit", verb: tense(t.edit), object: t.files(files.length), code: false, service: null };
      const file = files[0];
      return { kind: "edit", verb: tense(t.edit), object: file ? fileName(file) : t.someFiles, code: Boolean(file), service: null };
    }
    case "bash":
    case "shell": {
      const command = str(input, "command", "cmd");
      const description = str(input, "description");
      if (description) return { kind: "shell", verb: description, object: null, code: false, service: null };
      return { kind: "shell", verb: tense(t.shell), object: command ? truncate(command, 56) : t.aCommand, code: Boolean(command), service: null };
    }
    case "grep":
    case "search": {
      const pattern = str(input, "pattern", "query");
      return { kind: "search", verb: tense(t.search), object: pattern ? `"${truncate(pattern, 40)}"` : t.text, code: false, service: null };
    }
    case "glob":
    case "list":
    case "ls": {
      const target = str(input, "path", "pattern");
      return { kind: "list", verb: tense(t.list), object: target ? fileName(target) || target : t.projectFolder, code: Boolean(target), service: null };
    }
    case "webfetch":
    case "fetch": {
      const url = str(input, "url");
      return { kind: "web", verb: tense(t.web), object: url ? host(url) : t.aWebPage, code: false, service: null };
    }
    case "websearch":
    case "web_search": {
      const query = str(input, "query", "q");
      return { kind: "websearch", verb: tense(t.webSearch), object: query ? `"${truncate(query, 48)}"` : t.information, code: false, service: null };
    }
    case "task":
    case "subagent": {
      const description = str(input, "description", "prompt");
      return { kind: "subtask", verb: t.subtask, object: description ? truncate(description, 60) : t.subtaskStarted, code: false, service: null };
    }
    case "skill": {
      const name = str(input, "name", "skill");
      return { kind: "skill", verb: tense(t.skill), object: name ?? "", code: false, service: null };
    }
    default: {
      // `my_<name>_<tool>`: the service is the personal connection's name, so the first underscore is not its end.
      const separator = part.tool.indexOf("_", part.tool.startsWith(PERSONAL_CONNECTION_PREFIX) ? PERSONAL_CONNECTION_PREFIX.length : 0);
      if (separator > 0) {
        const service = serviceName(part.tool.slice(0, separator));
        const action = part.tool.slice(separator + 1).replace(/[_-]+/g, " ");
        return { kind: "connection", verb: tense(t.usedService(service)), object: action, code: false, service };
      }
      return { kind: "other", verb: tense(t.other), object: null, code: false, service: null };
    }
  }
}

/** Plain sentence for screen readers and tooltips. */
export function toolSentence(part: ToolPart): string {
  const label = describeTool(part);
  return label.object ? `${label.verb} ${label.object}` : label.verb;
}

// ---------------------------------------------------------------------------
// How a step ended (brief §7; DESIGN.md C5: stopped and declined are decisions, not failures)
// ---------------------------------------------------------------------------

/** The person stopped the turn: the demo marks the step "Gestopt", the engine "aborted"/"interrupted". */
export function isStoppedStep(part: ToolPart): boolean {
  return part.status === "error" && /^(gestopt|aborted|interrupted|cancel)/i.test(part.error ?? "");
}

/** The person declined the permission for this step: their decision, shown in neutral ink. */
export function isDeclinedStep(part: ToolPart): boolean {
  return part.status === "error" && /^(geweigerd|denied|rejected)/i.test(part.error ?? "");
}

/** A step that really failed: red, inline with its fix (T2). */
export function isFailedStep(part: ToolPart): boolean {
  return part.status === "error" && !isStoppedStep(part) && !isDeclinedStep(part);
}

/**
 * A failed change the agent made good later in the same turn: every file it named was changed
 * by a later step that completed. It stays in the fold, marked "mislukt", but is no longer the
 * turn's outcome, so the screen does not contradict the answer that the file was changed (T2).
 */
export function isRecoveredStep(part: ToolPart, steps: readonly MessagePart[]): boolean {
  if (!isFailedStep(part) || !CHANGE_TOOLS.has(part.tool)) return false;
  const files = stepFiles(part);
  if (!files.length) return false;
  const later = steps.slice(steps.indexOf(part) + 1);
  const changed = new Set(later.flatMap((step) => (step.type === "tool" && step.status === "completed" && CHANGE_TOOLS.has(step.tool) ? stepFiles(step) : [])));
  return files.every((file) => changed.has(file));
}

/** Failed steps that still stand at the end of the turn: shown inline with their fix (T2). */
export function unresolvedFailures(steps: readonly MessagePart[]): ToolPart[] {
  return steps.filter((step): step is ToolPart => step.type === "tool" && isFailedStep(step) && !isRecoveredStep(step, steps));
}

/** A turn the person stopped: nothing failed, but at least one step was cut short. */
export function isStoppedTurn(messages: readonly Message[]): boolean {
  let stopped = false;
  for (const message of messages) {
    if (message.error) return false;
    for (const part of message.parts) {
      if (part.type !== "tool") continue;
      if (isFailedStep(part)) return false;
      if (isStoppedStep(part)) stopped = true;
    }
  }
  return stopped;
}

export type StepFixKind = "locked" | "missing" | "access" | "signIn" | "timeout" | "tooLarge";

/**
 * What to do about a failed step, from the engine's own error text. Null when the text names
 * nothing a person can act on; the raw text then lives under "Technische details" alone.
 */
export function stepFixKind(part: ToolPart): StepFixKind | null {
  const text = `${part.error ?? ""} ${part.output ?? ""}`;
  if (!text.trim()) return null;
  // Whole words: the engine refuses a step with "Blocked by configuration policy", and that is no locked file.
  if (/wachtwoord|password|encrypted|beveiligd|\blocked\b/i.test(text)) return "locked";
  if (/ENOENT|not found|no such file|bestaat niet|niet gevonden/i.test(text)) return "missing";
  if (/EACCES|EPERM|permission denied|geen toegang|not permitted/i.test(text)) return "access";
  if (/unauthori[sz]ed|\b401\b|\b403\b|token (expired|invalid)|sign.?in|inloggen|authenticat/i.test(text)) return "signIn";
  if (/timed? ?out|ETIMEDOUT|ECONNRESET|ECONNREFUSED|unreachable|niet bereikbaar/i.test(text)) return "timeout";
  if (/too large|te groot|exceeds|limit exceeded|context length/i.test(text)) return "tooLarge";
  return null;
}

export type TouchedFile = { path: string; name: string; changed: boolean };

/**
 * Files the agent read or changed in these messages, newest action wins. Only completed steps
 * count: a write still waiting for permission (pending) or running has changed nothing yet (P1).
 */
export function touchedFiles(messages: readonly Message[]): TouchedFile[] {
  const files = new Map<string, TouchedFile>();
  for (const message of messages) {
    for (const part of message.parts) {
      if (part.type !== "tool" || part.status !== "completed") continue;
      const changed = CHANGE_TOOLS.has(part.tool);
      const read = part.tool === "read";
      if (!changed && !read) continue;
      for (const path of stepFiles(part)) {
        // What the team keeps for the agent is no source (A45).
        if (read && isTeamSystemFile(path)) continue;
        const previous = files.get(path);
        files.set(path, { path, name: fileName(path), changed: changed || Boolean(previous?.changed) });
      }
    }
  }
  return [...files.values()].sort((a, b) => Number(b.changed) - Number(a.changed) || a.name.localeCompare(b.name, "nl"));
}

/** Skills and connections the agent used in these messages. */
export function usedCapabilities(messages: readonly Message[]): { skills: string[]; services: string[] } {
  const skills = new Set<string>();
  const services = new Set<string>();
  for (const message of messages) {
    for (const part of message.parts) {
      if (part.type !== "tool") continue;
      const label = describeTool(part);
      if (label.kind === "skill" && label.object) skills.add(label.object);
      if (label.kind === "connection" && label.service) services.add(label.service);
    }
  }
  return { skills: [...skills], services: [...services] };
}
