import { createHash } from "node:crypto";
import { lstat } from "node:fs/promises";
import { join } from "node:path";

import { NOT_A_PLAIN_LINE, SHARED_FOLDER, teamActionError, TODO_TEXT_MAX, type TeamAction, type TeamActionCheck, type TeamActionFailure, type TeamActionResult } from "@bonzaiwork/policy";

import { cleanupPrompt, startPrompt } from "./agent.ts";
import { ConnectorError, type MailSummary, type Ms365 } from "./connectors.ts";
import { openableLink } from "./link.ts";
import { formatTodoLine, isDate, ownHandles, parseTodoLine, proseLines, type TeamMember } from "./notation.ts";
import { localDate, meetingIsNear, pickStart, rankTodos, unlistedTodos, upcomingRows, visibleItems } from "./rank.ts";
import {
  addTodo, appendTodoLine, lineOf, parkThought, placeOf, readInbox, readTeam, removeInboxEntry, removeTodo, scanBrain, setTodoDone, todosInText, TODO_FILE, withTodoDone,
  INBOX_FILE, type BrainFolder, type InboxEntry, type TodoLine,
} from "./scan.ts";
import { readSettings, type TodayStore } from "./store.ts";
import {
  MAX_SKIPS, type AgentRound, type ChatStart, type CleanupCandidate, type ConnectorStatus, type DayItem, type DayPlan, type DueKind, type Focus, type Meeting, type PlanBlock, type Project,
  type SharePreview, type StartReason, type TodaySettings, type Todo, type TodayView,
} from "./types.ts";

/**
 * Everything Vandaag does, for the routes and for the agent's tools alike (plan §2–§5): the index
 * over the brains, the choosing, the cards, and the one action that reaches the outside world
 * (a reply by mail), which only runs on the person's click.
 */
export type Author = { name: string; email: string };

export type TodayDeps = {
  store: TodayStore;
  /** Every brain folder on this laptop. */
  brains(): Promise<BrainFolder[]>;
  author(): Author | null;
  /** BonzaiWork changed a file in this brain outside a chat: record it (and share it as the brain's mode says). */
  changed(brainId: string): Promise<void>;
  /** Every project with a werkmap in the personal brain, with or without a shared layer (fase 6). */
  projects(): Promise<Project[]>;
  /** The project of an engine session; null for Mijn agent or unknown. */
  projectOfSession(sessionId: string): Promise<string | null>;
  /** The one way to a project's shared layer without a card (brains `shareToTeam`). */
  share(projectId: string, action: TeamAction): Promise<TeamActionResult>;
  /** The rules of `share` without sending (brains `checkToTeam`, G94). */
  check(projectId: string, action: TeamAction): Promise<TeamActionCheck>;
  ms365: Ms365;
  now(): number;
  /** Team notes and actions are only available when the brains' team feature is on. */
  teamKnowledge?: boolean;
  /** `BONZAIWORK_TODAY=0`: the feature is off whatever the settings say. */
  killed: boolean;
  rounds(): AgentRound[];
  log(level: "info" | "warn" | "error", message: string, fields?: Record<string, unknown>): void;
};

/** Who asks to tick a to-do: the person in the app, or the AI through its tool (T8: never in the shared layer). */
export type DoneOrigin = "app" | "ai";

/** T8: what the AI hears when it tries to tick a to-do of the team. */
export const TEAM_TODO_REFUSAL = "Deze taak staat in de gedeelde lijst van het team. Afvinken doet de gebruiker zelf in de app (Taken of Vandaag); zeg de gebruiker dat de taak klaar lijkt. Iets nieuws voor het team gaat via /delen.";

export class TodayError extends Error {
  constructor(readonly status: number, readonly code: string, message: string) {
    super(message);
  }
}

const MEETINGS_EVERY_MS = 5 * 60_000;
const MEETING_HORIZON_MS = 8 * 24 * 60 * 60_000;
const OFF: ConnectorStatus = { state: "off", detail: null, checkedAt: null };

/** The own list of a project: `taken.md` in its werkmap in the personal brain (T4, A6). */
const ownListOf = (project: Pick<Project, "folder">): string => `${project.folder}/${TODO_FILE}`;

type Scan = { brains: BrainFolder[]; projects: Project[]; todos: Todo[]; handles: string[]; cleanup: CleanupCandidate[]; inbox: InboxEntry[] };

/** The sentence of the server per code of a failed action (the app has its own, `copy.team.errors`): a fallback. */
const SHARE_SENTENCES: Record<string, (where: string) => string> = {
  todo_changed: () => "Deze taak is intussen veranderd; kijk opnieuw.",
  offline: () => "Er is geen verbinding met het team. Er is niets gedeeld; probeer het straks opnieuw.",
  author_missing: () => "Vul eerst je naam en e-mailadres in bij Instellingen › Mijn agent; zonder die gaat er niets naar het team.",
  no_layer: () => "Dit project wordt niet gedeeld met een team.",
  read_only: () => "Dit apparaat is alleen-lezen.",
  no_access: () => "Je hebt geen schrijfrechten op het brein van het team.",
  refused_secret: (where) => `Dit lijkt een geheim te bevatten${where}. Er is niets gedeeld.`,
  refused_hidden_characters: (where) => `Hier staan onzichtbare tekens in${where}. Er is niets gedeeld.`,
  refused_too_large: () => "Het bestand is te groot om te delen. Er is niets gedeeld.",
  refused_content: () => "Hier staat code, een plaatje of HTML in, of de lijst van het team eindigt in een codeblok dat niet gesloten is; zo gaat het niet naar het team. Er is niets gedeeld.",
  refused_path: () => "Dit bestand kan niet via BonzaiWork naar het team; pas het aan in het brein van het team zelf.",
  refused: () => "Het delen werd geweigerd. Er is niets gedeeld.",
  share_failed: () => "Delen met het team lukte niet. Probeer het opnieuw.",
};

/**
 * The answer to a failed action on the shared layer (uitwerking §2, "Foutcodes van het delen"): the status and code from
 * the one table (`teamActionError`, also the brains' routes), with the server's sentence. For a to-do, "changed" and
 * "already so" are both `todo_changed` (the app fetches the list again).
 */
function shareFailure(result: TeamActionFailure): TodayError {
  const { status, code } = teamActionError(result, { changed: "todo_changed", already: "todo_changed" });
  return new TodayError(status, code, (SHARE_SENTENCES[code] ?? SHARE_SENTENCES.refused)(result.line ? ` (regel ${result.line})` : ""));
}

/** An action that cannot have failed, but where TypeScript cannot see it: the general failure, without its own sentence. */
const UNSEEN: TeamActionFailure = { ok: false, reason: "failed", problem: null, path: null, line: null };

export function createTodayService(deps: TodayDeps) {
  const { store } = deps;
  const teamKnowledge = deps.teamKnowledge ?? true;
  let meetings: Meeting[] = [];
  let meetingsAt = 0;
  let meetingsLoading: Promise<void> | null = null;
  const status: { calendar: ConnectorStatus; mail: ConnectorStatus } = { calendar: OFF, mail: OFF };

  const settings = (): TodaySettings => ({ ...store.state.settings, enabled: store.state.settings.enabled && !deps.killed });
  const enabled = () => settings().enabled;
  const fail = (error: unknown): ConnectorStatus => ({ state: "error", detail: error instanceof Error ? error.message : String(error), checkedAt: deps.now() });

  function connector(kind: "calendar" | "mail"): ConnectorStatus {
    const current = settings();
    if (!current.enabled || !current[kind]) return OFF;
    if (!current.ms365Command.trim()) return { state: "not_configured", detail: null, checkedAt: null };
    return status[kind].state === "off" ? { state: "ok", detail: null, checkedAt: null } : status[kind];
  }

  function requireConnector(kind: "calendar" | "mail"): void {
    const state = connector(kind).state;
    const name = kind === "calendar" ? "de agenda" : "mail";
    if (state === "off") throw new TodayError(409, "connector_off", `De koppeling met ${name} staat uit. De gebruiker zet haar aan bij Instellingen → Agent op Vandaag.`);
    if (state === "not_configured") throw new TodayError(409, "connector_not_configured", `De koppeling met ${name} is nog niet ingesteld.`);
  }

  function requireTeamKnowledge(): void {
    if (!teamKnowledge) throw new TodayError(404, "feature_disabled", "Teamkennis staat uit.");
  }

  // In the old store, a note commitment names its destination, not where its text came from.
  // Leave those cards on disk, but do not show or act on them without their original context.
  const itemAllowed = (item: DayItem): boolean => teamKnowledge || item.kind !== "commitment" || item.source !== "notes";

  async function personalPath(brain: BrainFolder, path: string): Promise<void> {
    if (teamKnowledge) return;
    // Allow a new note, but never write through a file or project link to a dormant team clone.
    const parts = path.split(/[\\/]/);
    if (parts.some((part) => !part || part === "." || part === "..")) throw new TodayError(409, "unsafe_note", "Deze notitie staat niet in de eigen lijst.");
    let current = brain.root;
    for (const part of parts) {
      current = join(current, part);
      const info = await lstat(current).catch((error: unknown) => {
        if (error instanceof Error && "code" in error && error.code === "ENOENT") return null;
        throw error;
      });
      if (info?.isSymbolicLink()) throw new TodayError(409, "unsafe_note", "Deze notitie staat niet in de eigen lijst.");
    }
  }

  const projects = async (): Promise<Project[]> => (await deps.projects()).map((project) => teamKnowledge ? project : { ...project, shared: false });

  async function scan(): Promise<Scan> {
    const [folders, activeProjects] = await Promise.all([deps.brains(), projects()]);
    const brains = teamKnowledge ? folders : folders.filter((brain) => brain.kind === "personal").map((brain) => ({ ...brain, kept: [...brain.kept, SHARED_FOLDER] }));
    const teams: TeamMember[] = (await Promise.all(brains.filter((brain) => brain.kind === "shared").map((brain) => readTeam(brain.root)))).flat();
    const handles = ownHandles({ handle: settings().handle, author: deps.author(), teams });
    const scans = await Promise.all(brains.map((brain) => scanBrain(brain, handles, activeProjects)));
    const personal = brains.find((brain) => brain.kind === "personal");
    return {
      brains, projects: activeProjects, handles,
      todos: scans.flatMap((entry) => entry.todos),
      cleanup: brains.flatMap((brain, index): CleanupCandidate[] => {
        const lines = scans[index]?.proseLines ?? 0;
        return lines > 0 && !brain.readOnly ? [{ brainId: brain.id, brainName: brain.name, brainKind: brain.kind, lines }] : [];
      }),
      inbox: personal ? await personalPath(personal, INBOX_FILE).then(() => readInbox(personal.root), (error: unknown) => {
        if (error instanceof TodayError) return [];
        throw error;
      }) : [],
    };
  }

  const planVisible = (plan: DayPlan, known: ReadonlySet<string>) => teamKnowledge || (
    plan.top.every((id) => known.has(id)) && plan.blocks.every(({ todoId }) => todoId === null || known.has(todoId))
  );

  /** Do not approve, drop or replace an old plan while some of its blocks are hidden. */
  async function requireVisiblePlan(known?: ReadonlySet<string>): Promise<void> {
    if (teamKnowledge || store.state.plan?.date !== today()) return;
    const ids = known ?? new Set((await scan()).todos.map((todo) => todo.id));
    const plan = store.state.plan;
    if (plan?.date === today() && !planVisible(plan, ids)) requireTeamKnowledge();
  }

  /** The appointments of the coming week, refreshed in the background so a slow calendar never holds the page. */
  function refreshMeetings(force = false): Promise<void> {
    if (connector("calendar").state === "off" || connector("calendar").state === "not_configured") {
      meetings = [];
      return Promise.resolve();
    }
    if (meetingsLoading) return meetingsLoading;
    if (!force && deps.now() - meetingsAt < MEETINGS_EVERY_MS) return Promise.resolve();
    const from = deps.now() - 60 * 60_000;
    meetingsLoading = deps.ms365.events(from, from + MEETING_HORIZON_MS)
      .then((found) => { meetings = found; status.calendar = { state: "ok", detail: null, checkedAt: deps.now() }; })
      .catch((error: unknown) => { status.calendar = fail(error); deps.log("warn", "Calendar not read", { error: String(error) }); })
      .finally(() => { meetingsAt = deps.now(); meetingsLoading = null; });
    return meetingsLoading;
  }

  function items(now: number): DayItem[] {
    const stored = visibleItems(store.current(now).filter(itemAllowed), now);
    const shown = new Set(stored.map((item) => item.key));
    // An appointment that starts soon shows also without a preparation: the card says when and where.
    const near = meetings.filter((meeting) => meetingIsNear(meeting, now)).flatMap((meeting): DayItem[] => {
      const key = `meeting:${meeting.id}`;
      return shown.has(key) || store.state.dismissed[key] !== undefined || (store.state.later[key] ?? 0) > now ? [] : [{ kind: "meeting", key, meeting, prep: null, at: meeting.start }];
    });
    return [...stored, ...near];
  }

  async function view(): Promise<TodayView> {
    const now = deps.now();
    const today = localDate(now);
    const base = { handles: [], start: null, upcoming: [], unlisted: [], items: [], plan: null, focus: null, cleanup: [], counts: { mine: 0, backlog: 0, inbox: 0 }, done: [], sent: [], close: null, connectors: { calendar: OFF, mail: OFF }, rounds: [] };
    if (!enabled()) return { enabled: false, ...base };
    store.prune(now, today);
    const found = await scan();
    // Before the first start the server has no personal brain yet (the app makes it on its first
    // screen): nothing to show until it is there.
    if (!found.brains.some((brain) => brain.kind === "personal")) return { enabled: true, ...base, handles: found.handles };
    void refreshMeetings();
    const open = found.todos.filter((todo) => !todo.done);
    const allowed = new Set(found.todos.map((todo) => todo.id));
    const skipped = store.state.skips.date === today ? store.state.skips.ids.filter((id) => teamKnowledge || allowed.has(id)) : [];
    const savedPlan = store.state.plan?.date === today ? store.state.plan : null;
    const plan = savedPlan && planVisible(savedPlan, allowed) ? savedPlan : null;
    const focus = store.state.focus;
    // What the person chose when closing the day before goes first, until it is done or skipped.
    const pinned = store.state.pinned && today > store.state.pinned.after ? open.find((todo) => todo.id === store.state.pinned?.todoId && todo.mine && !skipped.includes(todo.id)) : undefined;
    const ranked = pickStart(open, { today, planTop: plan?.top ?? [], skipped });
    const picked: { todo: Todo; reason: StartReason } | null = pinned ? { todo: pinned, reason: "chosen" } : ranked;
    const step = picked ? store.state.steps[picked.todo.id] : undefined;
    // "Dag afsluiten" from an hour before the end of the working day, once per day.
    const closing = store.state.closed !== today && new Date(now).getHours() >= settings().workEndHour - 1;
    const mine = rankTodos(open, { today, planTop: plan?.top ?? [] });
    return {
      enabled: true, handles: found.handles,
      start: picked ? { todo: picked.todo, reason: picked.reason, why: step?.why ?? null, firstStep: step?.step ?? null, skipsLeft: Math.max(0, MAX_SKIPS - skipped.length) } : null,
      upcoming: upcomingRows({ todos: found.todos, meetings, now }),
      unlisted: unlistedTodos(found.todos, now),
      items: items(now), plan, focus: teamKnowledge || (focus?.todoId && allowed.has(focus.todoId)) ? focus : null, cleanup: found.cleanup,
      counts: { mine: open.filter((todo) => todo.mine).length, backlog: open.filter((todo) => !todo.mine && !todo.owner).length, inbox: found.inbox.length },
      done: store.state.done.filter((entry) => localDate(entry.at) === today && (teamKnowledge || entry.layer === "own")).reverse(),
      sent: store.state.sent.filter((entry) => localDate(entry.at) === today).reverse(),
      close: closing ? {
        open: mine.filter((entry) => entry.reason === "overdue" || entry.reason === "today" || entry.reason === "waiting_due").map((entry) => entry.todo).slice(0, 5),
        candidates: mine.map((entry) => entry.todo).slice(0, 3),
      } : null,
      connectors: { calendar: connector("calendar"), mail: connector("mail") },
      rounds: deps.rounds(),
    };
  }

  async function findTodo(id: string): Promise<{ todo: Todo; brain: BrainFolder; found: Scan }> {
    const found = await scan();
    const todo = found.todos.find((entry) => entry.id === id);
    const brain = todo ? found.brains.find((entry) => entry.id === todo.brainId) : undefined;
    if (!todo || !brain) throw new TodayError(404, "todo_not_found", "Deze taak staat niet meer in het brein.");
    return { todo, brain, found };
  }

  /** A project by id or by (part of) its name; null for Mijn agent (no name, or a word for the own brain); undefined when the name fits none or more than one. */
  function projectNamed(projects: readonly Project[], wanted: string | null): Project | null | undefined {
    const key = wanted?.trim().toLowerCase() ?? "";
    if (!key || /^(persoonlijk|mijn|eigen)/.test(key)) return null;
    const byId = projects.find((project) => project.id === wanted);
    if (byId) return byId;
    const exact = projects.filter((project) => project.name.toLowerCase() === key);
    if (exact.length === 1) return exact[0];
    const partial = projects.filter((project) => project.name.toLowerCase().includes(key));
    return partial.length === 1 ? partial[0] : undefined;
  }

  /**
   * A new to-do, always in the person's own list (T4, A5): with a project in `<werkmap>/taken.md` of the personal
   * brain, else in `taken.md` at its root. Never in a team's clone; no owner unless one is given.
   */
  async function add(input: { text: string; projectId: string | null; owner: string | null; due: string | null; dueKind: DueKind | null }): Promise<Todo> {
    const text = input.text.replace(/\s+/g, " ").trim().slice(0, TODO_TEXT_MAX);
    if (!text) throw new TodayError(400, "invalid_todo", "Een taak heeft tekst nodig.");
    if (input.due && !isDate(input.due)) throw new TodayError(400, "invalid_date", "Gebruik een datum als 2026-11-20.");
    const found = await scan();
    const personal = found.brains.find((brain) => brain.kind === "personal");
    const project = input.projectId && input.projectId !== personal?.id ? found.projects.find((entry) => entry.id === input.projectId) : null;
    if (project === undefined) throw new TodayError(404, "project_not_found", "Dit project heeft geen eigen takenlijst in Mijn agent.");
    if (!personal) throw new TodayError(409, "no_personal_brain", "Je agent is er nog niet, dus er is nog geen plek voor deze taak.");
    const file = project ? ownListOf(project) : TODO_FILE;
    await personalPath(personal, file);
    const written = await addTodo(personal, { text, owner: input.owner?.trim() || null, due: input.due, dueKind: input.due ? input.dueKind ?? "deadline" : null }, file);
    if (!written.ok) throw new TodayError(409, written.reason, written.reason === "read_only" ? "Dit brein is alleen-lezen." : "De taak kon niet worden opgeslagen.");
    await deps.changed(personal.id);
    const own = new Set(found.handles);
    return { ...written.todo, brainName: personal.name, brainKind: personal.kind, mine: written.todo.owner ? own.has(written.todo.owner) : true, ...placeOf(personal, written.todo.path, found.projects) };
  }

  /**
   * Ticks a to-do or opens it again. An own to-do is written here; a to-do of the team goes through `share`, whose
   * `apply` changes that one box in the team's text and nothing else (T2, A2). The AI never ticks one of the team (T8).
   */
  async function setDone(id: string, done: boolean, origin: DoneOrigin = "app"): Promise<Todo> {
    const { todo, brain, found } = await findTodo(id);
    // The whole line as this scan read it (text, owner, date, box): the action changes that line, or none (M4).
    const line = lineOf(found.todos, todo);
    if (todo.layer === "shared") {
      if (origin === "ai") throw new TodayError(409, "team_todo", TEAM_TODO_REFUSAL);
      if (!todo.projectId) throw new TodayError(409, "no_layer", "Dit project wordt niet gedeeld met een team.");
      const result = await deps.share(todo.projectId, {
        kind: done ? "todo_done" : "todo_open", path: todo.path,
        apply: (current) => (current === null ? null : withTodoDone(current, line, done)) ?? { skip: "changed" },
      });
      if (!result.ok) throw shareFailure(result);
    } else if (todo.done !== done) {
      await personalPath(brain, todo.path);
      const written = await setTodoDone(brain, todo.path, line, done);
      if (!written.ok) throw new TodayError(409, written.reason, written.reason === "read_only" ? "Dit brein is alleen-lezen." : "Deze taak is intussen veranderd; kijk opnieuw.");
    }
    if (done && store.state.focus?.todoId === id) store.state.focus = null;
    if (done && store.state.pinned?.todoId === id) store.state.pinned = null;
    store.state.done = store.state.done.filter((entry) => entry.todoId !== id);
    if (done) store.state.done.push({ todoId: id, text: todo.text, brainName: todo.brainName, at: deps.now(), layer: todo.layer });
    delete store.state.steps[id];
    await store.save();
    if (todo.layer === "own") await deps.changed(brain.id);
    return { ...todo, done };
  }

  /**
   * The line an own to-do becomes at the team (A6), made from what is on disk now and never from a request: only an
   * open to-do in `taken.md` of the werkmap of a project with a layer, no longer than the AI may add one, without an
   * image, an embedded note or HTML. With no owner of its own it gets the user's name from the team list of this
   * project only (`team.md` of its layer), else none. Every refusal is a `TodayError` with the code the app knows.
   */
  async function shareLine(id: string): Promise<{ todo: Todo; brain: BrainFolder; found: Scan; projectId: string; own: TodoLine; preview: SharePreview }> {
    requireTeamKnowledge();
    const { todo, brain, found } = await findTodo(id);
    if (todo.layer !== "own") throw new TodayError(409, "not_own", "Deze taak staat al bij het team.");
    if (!todo.projectId) throw new TodayError(409, "no_project", "Deze taak hoort bij geen project, dus er is geen team om mee te delen.");
    const projectId = todo.projectId;
    const project = found.projects.find((entry) => entry.id === projectId);
    const layer = found.brains.find((entry) => entry.id === projectId && entry.kind === "shared");
    if (!project?.shared || !layer) throw new TodayError(409, "no_layer", "Dit project wordt niet gedeeld met een team.");
    if (todo.done) throw new TodayError(409, "not_open", "Een afgevinkte taak wordt niet gedeeld.");
    if (todo.path !== ownListOf(project)) throw new TodayError(409, "not_in_list", "Alleen een taak uit de eigen takenlijst van het project kan zo gedeeld worden; deel de rest via /delen.");
    if (todo.text.length > TODO_TEXT_MAX) throw new TodayError(409, "refused_too_long", "Deze taak is te lang om zo te delen; deel haar via /delen.");
    const team = await readTeam(layer.root);
    const mine = new Set(ownHandles({ handle: settings().handle, author: deps.author(), teams: team }));
    const owner = todo.owner ?? team.find((member) => mine.has(member.handle))?.handle ?? null;
    const line = formatTodoLine({ text: todo.text, owner, due: todo.due, dueKind: todo.dueKind, done: false });
    // Made again, the line has to say what it says here: a second name or date would move and change its meaning (N1).
    const read = parseTodoLine(line);
    if (read?.text !== todo.text || read.owner !== owner || read.due !== todo.due || read.dueKind !== todo.dueKind) {
      throw new TodayError(409, "refused_content", "In deze taak staan twee namen of twee datums; bij het team zou ze iets anders zeggen. Pas de taak aan of deel haar via /delen.");
    }
    if (NOT_A_PLAIN_LINE.test(line)) throw new TodayError(409, "refused_content", "Hier staat een plaatje, een ingesloten notitie of HTML in; deel dit via /delen.");
    const version = createHash("sha256").update(JSON.stringify([projectId, todo.path, line])).digest("hex");
    return { todo, brain, found, projectId, own: lineOf(found.todos, todo), preview: { line, version } };
  }

  /**
   * The action that puts `line` in the team's `taken.md` (T5), the same for the preview and for sharing: the line is
   * added unless exactly that line is there already, and the text only goes when it reads that line as a to-do (a file
   * that ends in an open code block would swallow it, N1: `content`). `sent` gets the to-do as it is read there.
   */
  function shareAction(projectId: string, line: string, sent: { todo: ReturnType<typeof todosInText>[number] | null }): TeamAction {
    return {
      kind: "todo_shared", path: TODO_FILE,
      apply: (current) => {
        const there = current === null ? undefined : [...proseLines(current)].find((entry) => entry.line === line);
        const next = current !== null && there ? current : appendTodoLine(current, line);
        const number = there?.number ?? next.split(/\r?\n/).length - 1;
        sent.todo = todosInText(projectId, TODO_FILE, next).find((entry) => entry.line === number && formatTodoLine(entry) === line) ?? null;
        return sent.todo ? next : { skip: "content" };
      },
    };
  }

  /**
   * `GET …/share`: the line exactly as it comes in the team's `taken.md`, and its version (A6). The rules of sharing are
   * applied to it as they stand now (G94): what sharing would refuse (a secret, a sign one cannot see, code for
   * Obsidian), the preview refuses with the same code, before the click.
   */
  async function sharePreview(id: string): Promise<SharePreview> {
    const { projectId, preview } = await shareLine(id);
    const sent: { todo: ReturnType<typeof todosInText>[number] | null } = { todo: null };
    const checked = await deps.check(projectId, shareAction(projectId, preview.line, sent));
    if (!checked.ok) throw shareFailure(checked);
    return preview;
  }

  /**
   * T5, A6: an own to-do of a project goes to the team's `taken.md`, only when the line made from disk now still has
   * the `version` the user saw. Nothing from the request goes along but that version. The line is added unless exactly
   * that line is there already. Before anything goes, the text that would go must read it as a to-do (a file that ends
   * in an open code block would swallow it), else nothing goes (N1). After it is there, the own line goes, only when it
   * is still the line read.
   */
  async function shareTodo(id: string, version: string): Promise<Todo> {
    const { todo, brain, found, projectId, own, preview } = await shareLine(id);
    if (version !== preview.version) throw new TodayError(409, "todo_changed", "Deze taak is intussen veranderd; kijk opnieuw.");
    const sent: { todo: ReturnType<typeof todosInText>[number] | null } = { todo: null };
    const result = await deps.share(projectId, shareAction(projectId, preview.line, sent));
    // `apply` only lets the text go with the to-do read in it, so a share that went has one (`UNSEEN` for TypeScript).
    const shared = result.ok ? sent.todo : null;
    if (!shared) throw shareFailure(result.ok ? UNSEEN : result);
    if (await removeTodo(brain, todo.path, own)) await deps.changed(brain.id);
    else deps.log("warn", "Shared to-do not taken out of the own list", { project: projectId });
    const layer = found.brains.find((entry) => entry.id === projectId);
    const handles = new Set(found.handles);
    return { ...shared, brainName: layer?.name ?? "", brainKind: "shared", mine: shared.owner ? handles.has(shared.owner) : false, layer: "shared", projectId };
  }

  async function startFocus(todoId: string, chatId: string | null): Promise<{ focus: Focus; chat: ChatStart }> {
    const { todo, found } = await findTodo(todoId);
    // The chat runs in the project's werkmap: an own to-do of a project is named from there (K1), a to-do of the team
    // through the link to its layer there (fase 7, A65).
    const folder = todo.layer === "own" ? found.projects.find((entry) => entry.id === todo.projectId)?.folder : undefined;
    const path = todo.layer === "shared" ? `${SHARED_FOLDER}/${todo.path}`
      : folder && todo.path.startsWith(`${folder}/`) ? todo.path.slice(folder.length + 1) : todo.path;
    const step = store.state.steps[todoId];
    const focus: Focus = store.state.focus?.todoId === todoId
      ? { ...store.state.focus, chatId: chatId ?? store.state.focus.chatId }
      : { todoId, title: todo.text, brainId: todo.brainId, chatId, startedAt: deps.now() };
    store.state.focus = focus;
    await store.save();
    return {
      focus,
      chat: { projectId: todo.projectId ?? todo.brainId, title: todo.text.slice(0, 80), model: null, prompt: startPrompt({ text: todo.text, path, brainName: todo.brainName, firstStep: step?.step ?? null, due: todo.due }) },
    };
  }

  function item(key: string): DayItem {
    const found = store.state.items.find((entry) => entry.key === key) ?? items(deps.now()).find((entry) => entry.key === key);
    if (!found || !itemAllowed(found)) throw new TodayError(404, "item_not_found", "Deze kaart is er niet meer.");
    return found;
  }

  /** The one place a message leaves the laptop: the person clicked "Versturen" on this card (T7). */
  async function send(key: string, text: string | null): Promise<void> {
    const found = item(key);
    if (found.kind !== "message" || !found.reply) throw new TodayError(409, "no_reply", "Op deze kaart is geen antwoord te versturen.");
    const body = (text ?? found.draft ?? "").trim();
    if (!body) throw new TodayError(400, "empty_reply", "Schrijf eerst een antwoord.");
    requireConnector("mail");
    try {
      await deps.ms365.reply(found.reply.messageId, body);
    } catch (error) {
      status.mail = fail(error);
      throw new TodayError(502, "send_failed", `Versturen lukte niet: ${error instanceof Error ? error.message : String(error)}`);
    }
    store.state.sent.push({ key, via: found.reply.via, title: found.title, to: found.from, at: deps.now() });
    store.dismiss(key, deps.now());
    await store.save();
    deps.log("info", "Reply sent from Vandaag", { via: found.reply.via });
  }

  async function acceptCommitment(key: string): Promise<Todo> {
    const found = item(key);
    if (found.kind !== "commitment") throw new TodayError(409, "not_a_commitment", "Deze kaart is geen belofte.");
    const text = found.who === "theirs" ? `${found.person ? `${found.person}: ` : "Wacht op: "}${found.text}` : found.text;
    const todo = await add({ text, projectId: found.brainId, owner: null, due: found.due, dueKind: found.who === "theirs" ? "waiting" : "deadline" });
    store.dismiss(key, deps.now());
    await store.save();
    return todo;
  }

  /** "Later": the card is back tomorrow at the start of the working day. */
  async function later(key: string): Promise<void> {
    item(key);
    const next = new Date(deps.now());
    next.setDate(next.getDate() + 1);
    next.setHours(settings().workStartHour, 0, 0, 0);
    store.state.later[key] = next.getTime();
    await store.save();
  }

  async function checkConnectors(): Promise<TodayView["connectors"]> {
    const current = settings();
    const run = async (kind: "calendar" | "mail", check: () => Promise<string>) => {
      if (connector(kind).state === "off" || connector(kind).state === "not_configured") { status[kind] = OFF; return; }
      status[kind] = await check().then((detail): ConnectorStatus => ({ state: "ok", detail, checkedAt: deps.now() })).catch(fail);
    };
    await Promise.all([
      run("calendar", () => deps.ms365.check()),
      run("mail", async () => `${(await deps.ms365.unread(5)).length} ongelezen (van de nieuwste 5)`),
    ]);
    if (current.calendar) void refreshMeetings(true);
    return { calendar: connector("calendar"), mail: connector("mail") };
  }

  const today = () => localDate(deps.now());

  return {
    settings, enabled, view, scan, add, setDone, sharePreview, shareTodo, startFocus, send, acceptCommitment, later, checkConnectors, refreshMeetings, requireConnector, projectNamed,
    projects, teamKnowledge, requireTeamKnowledge,
    projectOfSession: (sessionId: string) => deps.projectOfSession(sessionId),

    async setSettings(patch: unknown): Promise<TodaySettings> {
      const before = store.state.settings;
      store.state.settings = readSettings(patch, before);
      if (before.ms365Command !== store.state.settings.ms365Command) { deps.ms365.dispose(); meetingsAt = 0; status.calendar = OFF; status.mail = OFF; }
      await store.save();
      return settings();
    },

    /** "Niet nu": the next to-do; after MAX_SKIPS the first choice stands (T4). */
    async skip(id: string): Promise<void> {
      const allowed = teamKnowledge ? null : new Set((await findTodo(id)).found.todos.map((todo) => todo.id));
      const date = today();
      const ids = store.state.skips.date === date ? store.state.skips.ids : [];
      const count = allowed ? ids.filter((entry) => allowed.has(entry)).length : ids.length;
      if (count < MAX_SKIPS && !ids.includes(id)) store.state.skips = { date, ids: [...ids, id] };
      if (store.state.pinned?.todoId === id) store.state.pinned = null;
      await store.save();
    },

    async park(thought: string): Promise<InboxEntry> {
      const clean = thought.replace(/\s+/g, " ").trim().slice(0, 2000);
      if (!clean) throw new TodayError(400, "empty_thought", "Er is niets om te parkeren.");
      const personal = (await deps.brains()).find((brain) => brain.kind === "personal");
      if (!personal) throw new TodayError(409, "no_personal_brain", "Je agent is er nog niet, dus er is nog geen plek om dit te parkeren.");
      await personalPath(personal, INBOX_FILE);
      const entry = await parkThought(personal.root, clean, new Date(deps.now()));
      await deps.changed(personal.id);
      return entry;
    },

    /** "Dag afsluiten": the day is closed, the focus ends, and tomorrow starts with the to-do the person chose. */
    async closeDay(todoId: string | null): Promise<void> {
      const date = today();
      if (todoId) await findTodo(todoId);
      store.state.closed = date;
      store.state.focus = null;
      store.state.pinned = todoId ? { todoId, after: date } : null;
      await store.save();
    },

    async stopFocus(): Promise<void> {
      store.state.focus = null;
      await store.save();
    },

    async dismiss(key: string): Promise<void> {
      const stored = store.state.items.find((entry) => entry.key === key);
      if (stored && !itemAllowed(stored)) throw new TodayError(404, "item_not_found", "Deze kaart is er niet meer.");
      store.dismiss(key, deps.now());
      await store.save();
    },

    async approvePlan(): Promise<void> {
      await requireVisiblePlan();
      if (store.state.plan?.date === today()) store.state.plan = { ...store.state.plan, approved: true };
      await store.save();
    },

    async dropPlan(): Promise<void> {
      await requireVisiblePlan();
      store.state.plan = null;
      await store.save();
    },

    async cleanupStart(brainId: string): Promise<ChatStart> {
      const found = await scan();
      const brain = found.brains.find((entry) => entry.id === brainId);
      if (!brain) throw new TodayError(404, "brain_not_found", "Dat brein staat niet op deze laptop.");
      return { projectId: brain.id, title: "Taken opruimen", model: null, prompt: cleanupPrompt({ brainName: brain.name, handles: found.handles, shared: brain.kind === "shared" }) };
    },

    // --- what only the agent's tools use ---------------------------------------------

    async reportMessage(input: { id: string; title: string; from: string; why: string; draft: string | null; link: string | null }): Promise<string> {
      requireConnector("mail");
      if (!input.id.trim() || !input.why.trim()) throw new TodayError(400, "invalid_item", "Geef de id van het bericht en waarom het de gebruiker nodig heeft.");
      const from = input.from.trim().slice(0, 120);
      if (!from) throw new TodayError(400, "invalid_item", "Geef de afzender van de mail in van.");
      const result = store.report({
        kind: "message", key: `mail:${input.id}`, source: "mail", title: input.title.trim().slice(0, 200) || "(geen onderwerp)",
        from, why: input.why.replace(/\s+/g, " ").trim().slice(0, 300), draft: input.draft?.trim().slice(0, 6000) || null, link: openableLink(input.link), reply: { via: "mail", messageId: input.id }, at: deps.now(),
      });
      await store.save();
      return result === "dismissed" ? "De gebruiker heeft dit bericht al afgehandeld; er komt geen nieuwe kaart." : result === "updated" ? "De kaart is bijgewerkt." : "De kaart staat bij de gebruiker.";
    },

    async reportPrep(meetingId: string, prep: string): Promise<string> {
      requireConnector("calendar");
      await refreshMeetings();
      const meeting = meetings.find((entry) => entry.id === meetingId);
      if (!meeting) throw new TodayError(404, "meeting_not_found", "Die afspraak staat niet in de agenda van de komende week. Gebruik de id uit agenda_lezen.");
      store.report({ kind: "meeting", key: `meeting:${meeting.id}`, meeting, prep: prep.trim().slice(0, 6000) || null, at: deps.now() });
      await store.save();
      return "De voorbereiding staat klaar; de kaart verschijnt een halfuur voor de afspraak.";
    },

    async proposeCommitment(input: { text: string; who: "mine" | "theirs"; person: string | null; due: string | null; source: "mail" | "notes"; sourceId: string; brain: string | null; link: string | null }): Promise<string> {
      if (input.source === "notes") requireTeamKnowledge();
      const text = input.text.replace(/\s+/g, " ").trim().slice(0, 300);
      if (!text || !input.sourceId.trim()) throw new TodayError(400, "invalid_item", "Geef de belofte in één zin en de id van het bericht waar ze staat.");
      if (input.due && !isDate(input.due)) throw new TodayError(400, "invalid_date", "Gebruik een datum als 2026-11-20.");
      const project = input.brain ? projectNamed((await scan()).projects, input.brain) : null;
      const link = openableLink(input.link);
      const result = store.report({
        kind: "commitment", key: `belofte:${input.source}:${input.sourceId}:${text.toLowerCase().slice(0, 60)}`, source: input.source, text, who: input.who,
        person: input.person?.trim().slice(0, 80) || null, due: input.due, brainId: project?.id ?? null, link, at: deps.now(),
      });
      await store.save();
      return result === "dismissed" ? "De gebruiker besliste hier al over." : "Het voorstel staat bij de gebruiker; zet de belofte niet zelf als taak.";
    },

    async setStep(id: string, step: string, why: string): Promise<void> {
      await findTodo(id);
      store.state.steps[id] = { step: step.replace(/\s+/g, " ").trim().slice(0, 300) || null, why: why.replace(/\s+/g, " ").trim().slice(0, 200) || null, at: deps.now() };
      await store.save();
    },

    async proposePlan(top: readonly string[], blocks: readonly PlanBlock[]): Promise<void> {
      const known = new Set((await scan()).todos.map((todo) => todo.id));
      await requireVisiblePlan(known);
      store.state.plan = {
        date: today(), approved: false, top: top.filter((id) => known.has(id)).slice(0, 3),
        blocks: blocks.filter((block) => (teamKnowledge || !block.todoId || known.has(block.todoId)) && /^\d{1,2}:\d{2}$/.test(block.start) && /^\d{1,2}:\d{2}$/.test(block.end) && block.label.trim()).slice(0, 12)
          .map((block) => ({ ...block, label: block.label.trim().slice(0, 120), todoId: block.todoId && known.has(block.todoId) ? block.todoId : null })),
      };
      await store.save();
    },

    async meetingsFor(days: number): Promise<Meeting[]> {
      requireConnector("calendar");
      await refreshMeetings(true);
      if (status.calendar.state === "error") throw new TodayError(502, "calendar_failed", status.calendar.detail ?? "De agenda is niet te lezen.");
      const until = deps.now() + Math.max(1, Math.min(days, 7)) * 24 * 60 * 60_000;
      return meetings.filter((meeting) => meeting.start < until);
    },

    /**
     * The unread mail a round has not read yet. A mail the agent read and did not report is not
     * offered again (unless `again`), so a full inbox costs its tokens once, not every round.
     */
    async unreadMail(limit: number, again = false): Promise<MailSummary[]> {
      requireConnector("mail");
      try {
        const found = await deps.ms365.unread(limit);
        status.mail = { state: "ok", detail: null, checkedAt: deps.now() };
        if (again) return found;
        const fresh = found.filter((mail) => store.state.seen[`mail:${mail.id}`] === undefined);
        for (const mail of fresh) store.state.seen[`mail:${mail.id}`] = deps.now();
        if (fresh.length) await store.save();
        return fresh;
      } catch (error) {
        status.mail = fail(error);
        throw new TodayError(502, "mail_failed", error instanceof ConnectorError ? error.message : "De mail is niet te lezen.");
      }
    },

    async mail(id: string): Promise<MailSummary | null> {
      requireConnector("mail");
      return deps.ms365.message(id);
    },

    async inbox(): Promise<InboxEntry[]> {
      return (await scan()).inbox;
    },

    async fileInbox(id: string): Promise<boolean> {
      const personal = (await deps.brains()).find((brain) => brain.kind === "personal");
      if (!personal) return false;
      await personalPath(personal, INBOX_FILE);
      if (!(await removeInboxEntry(personal.root, id))) return false;
      await deps.changed(personal.id);
      return true;
    },
  };
}

export type TodayService = ReturnType<typeof createTodayService>;
