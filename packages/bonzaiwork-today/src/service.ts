import { cleanupPrompt, startPrompt } from "./agent.ts";
import { ConnectorError, type MailSummary, type Ms365 } from "./connectors.ts";
import { openableLink } from "./link.ts";
import { formatTodoLine, isDate, ownHandles, parseTodoLine, type TeamMember } from "./notation.ts";
import { localDate, meetingIsNear, pickStart, rankTodos, upcomingRows, visibleItems } from "./rank.ts";
import type { TeamAction, TeamActionResult } from "./hooks.ts";
import {
  addTodo, appendTodoLine, parkThought, placeOf, readInbox, readTeam, removeInboxEntry, removeTodo, scanBrain, setTodoDone, todosInText, TODO_FILE, withTodoDone,
  type BrainFolder, type InboxEntry,
} from "./scan.ts";
import { readSettings, type TodayStore } from "./store.ts";
import {
  MAX_SKIPS, type AgentRound, type ChatStart, type CleanupCandidate, type ConnectorStatus, type DayItem, type DueKind, type Focus, type Meeting, type PlanBlock, type StartReason,
  type TodaySettings, type Todo, type TodayView,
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
  ms365: Ms365;
  now(): number;
  /** `BONZAIWORK_TODAY=0`: the feature is off whatever the settings say. */
  killed: boolean;
  rounds(): AgentRound[];
  log(level: "info" | "warn" | "error", message: string, fields?: Record<string, unknown>): void;
};

/** A project: its werkmap in the personal brain ("10 Projects/<map>") and whether it has a shared layer. */
export type Project = { id: string; name: string; folder: string; shared: boolean };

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

type Scan = { brains: BrainFolder[]; projects: Project[]; todos: Todo[]; handles: string[]; cleanup: CleanupCandidate[]; inbox: InboxEntry[] };

/** The answer to a failed action on the shared layer (uitwerking §2, "Foutcodes van het delen"). */
function shareFailure(result: Extract<TeamActionResult, { ok: false }>, changed: string): TodayError {
  switch (result.reason) {
    case "changed": return new TodayError(409, "todo_changed", changed);
    case "offline": return new TodayError(503, "offline", "Er is geen verbinding met het team. Er is niets gedeeld; probeer het straks opnieuw.");
    case "author_missing": return new TodayError(409, "author_missing", "Vul eerst je naam en e-mailadres in bij Instellingen; zonder die gaat er niets naar het team.");
    case "no_layer": return new TodayError(409, "no_layer", "Dit project wordt niet gedeeld met een team.");
    case "read_only": return new TodayError(403, "read_only", "Dit apparaat is alleen-lezen.");
    case "no_access": return new TodayError(403, "no_access", "Je hebt geen schrijfrechten op het brein van het team.");
    case "refused": {
      const where = result.line ? ` (regel ${result.line})` : "";
      switch (result.problem) {
        case "secret": return new TodayError(409, "refused_secret", `Dit lijkt een geheim te bevatten${where}. Er is niets gedeeld.`);
        case "hidden_characters": return new TodayError(409, "refused_hidden_characters", `Hier staan onzichtbare tekens in${where}. Er is niets gedeeld.`);
        case "too_large": return new TodayError(409, "refused_too_large", "Het bestand is te groot om te delen. Er is niets gedeeld.");
        case "unsafe_path": return new TodayError(409, "refused_path", "Dit bestand kan niet via BonzaiWork naar het team; pas het aan in het brein van het team zelf.");
        default: return new TodayError(409, "refused", "Het delen werd geweigerd. Er is niets gedeeld.");
      }
    }
    case "failed": return new TodayError(502, "share_failed", "Delen met het team lukte niet. Probeer het opnieuw.");
  }
}

export function createTodayService(deps: TodayDeps) {
  const { store } = deps;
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

  async function scan(): Promise<Scan> {
    const [brains, projects] = await Promise.all([deps.brains(), deps.projects()]);
    const teams: TeamMember[] = (await Promise.all(brains.filter((brain) => brain.kind === "project").map((brain) => readTeam(brain.root)))).flat();
    const handles = ownHandles({ handle: settings().handle, author: deps.author(), teams });
    const scans = await Promise.all(brains.map((brain) => scanBrain(brain, handles, projects)));
    const personal = brains.find((brain) => brain.kind === "personal");
    return {
      brains, projects, handles,
      todos: scans.flatMap((entry) => entry.todos),
      cleanup: brains.flatMap((brain, index): CleanupCandidate[] => {
        const lines = scans[index]?.proseLines ?? 0;
        return lines > 0 && !brain.readOnly ? [{ brainId: brain.id, brainName: brain.name, brainKind: brain.kind, lines }] : [];
      }),
      inbox: personal ? await readInbox(personal.root) : [],
    };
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
    const stored = visibleItems(store.current(now), now);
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
    const base = { handles: [], start: null, upcoming: [], items: [], plan: null, focus: null, cleanup: [], counts: { mine: 0, backlog: 0, inbox: 0 }, done: [], sent: [], close: null, connectors: { calendar: OFF, mail: OFF }, rounds: [] };
    if (!enabled()) return { enabled: false, ...base };
    store.prune(now, today);
    const found = await scan();
    // Before the first start the server has no personal brain yet (the app makes it on its first
    // screen): nothing to show until it is there.
    if (!found.brains.some((brain) => brain.kind === "personal")) return { enabled: true, ...base, handles: found.handles };
    void refreshMeetings();
    const open = found.todos.filter((todo) => !todo.done);
    const skipped = store.state.skips.date === today ? store.state.skips.ids : [];
    const plan = store.state.plan?.date === today ? store.state.plan : null;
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
      items: items(now), plan, focus: store.state.focus, cleanup: found.cleanup,
      counts: { mine: open.filter((todo) => todo.mine).length, backlog: open.filter((todo) => !todo.mine && !todo.owner).length, inbox: found.inbox.length },
      done: store.state.done.filter((entry) => localDate(entry.at) === today).reverse(),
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
    const text = input.text.replace(/\s+/g, " ").trim().slice(0, 500);
    if (!text) throw new TodayError(400, "invalid_todo", "Een taak heeft tekst nodig.");
    if (input.due && !isDate(input.due)) throw new TodayError(400, "invalid_date", "Gebruik een datum als 2026-11-20.");
    const found = await scan();
    const personal = found.brains.find((brain) => brain.kind === "personal");
    const project = input.projectId && input.projectId !== personal?.id ? found.projects.find((entry) => entry.id === input.projectId) : null;
    if (project === undefined) throw new TodayError(404, "project_not_found", "Dat project staat niet op deze laptop.");
    if (!personal) throw new TodayError(409, "no_personal_brain", "Je agent is er nog niet, dus er is nog geen plek voor deze taak.");
    const file = project ? `${project.folder.replace(/\/+$/, "")}/${TODO_FILE}` : TODO_FILE;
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
    const { todo, brain } = await findTodo(id);
    if (todo.layer === "shared") {
      if (origin === "ai") throw new TodayError(409, "team_todo", TEAM_TODO_REFUSAL);
      if (!todo.projectId) throw new TodayError(409, "no_layer", "Dit project wordt niet gedeeld met een team.");
      const result = await deps.share(todo.projectId, {
        kind: done ? "todo_done" : "todo_open", path: todo.path,
        apply: (current) => (current === null ? null : withTodoDone(todo.brainId, todo.path, current, id, done)),
      });
      if (!result.ok) throw shareFailure(result, "Deze taak is intussen veranderd; kijk opnieuw.");
    } else {
      const written = await setTodoDone(brain, id, todo.path, done);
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
   * T5: an own to-do of a project goes to the team's `taken.md`. The line is made again from what this scan read in
   * the own file (with the own handle when it has no owner); nothing from the request goes along. After it is there,
   * the own line goes; a refusal leaves the own list as it was.
   */
  async function shareTodo(id: string): Promise<Todo> {
    const { todo, brain, found } = await findTodo(id);
    if (todo.layer !== "own") throw new TodayError(409, "not_own", "Deze taak staat al bij het team.");
    if (!todo.projectId) throw new TodayError(409, "no_project", "Deze taak hoort bij geen project, dus er is geen team om mee te delen.");
    const projectId = todo.projectId;
    const project = found.projects.find((entry) => entry.id === projectId);
    if (!project?.shared) throw new TodayError(409, "no_layer", "Dit project wordt niet gedeeld met een team.");
    const line = formatTodoLine({ text: todo.text, owner: todo.owner ?? found.handles[0] ?? null, due: todo.due, dueKind: todo.dueKind, done: todo.done });
    const key = parseTodoLine(line)?.text.toLowerCase() ?? todo.text.toLowerCase();
    const last: { text: string | null } = { text: null };
    const result = await deps.share(projectId, {
      kind: "todo_shared", path: TODO_FILE,
      apply: (current) => {
        // The same open to-do already stands at the team: nothing to add, so sharing twice is fine.
        const there = current !== null && todosInText(projectId, TODO_FILE, current).some((entry) => !entry.done && entry.text.toLowerCase() === key);
        last.text = there ? current : appendTodoLine(current, line);
        return last.text;
      },
    });
    if (!result.ok) throw shareFailure(result, "Deze taak is intussen veranderd; kijk opnieuw.");
    if (await removeTodo(brain, id, todo.path)) await deps.changed(brain.id);
    else deps.log("warn", "Shared to-do not taken out of the own list", { project: projectId });
    const layer = found.brains.find((entry) => entry.id === projectId);
    const own = new Set(found.handles);
    const entries = last.text === null ? [] : todosInText(projectId, TODO_FILE, last.text);
    const shared = entries.find((entry) => !entry.done && entry.text.toLowerCase() === key) ?? entries.find((entry) => entry.text.toLowerCase() === key);
    if (!shared) throw new TodayError(502, "share_failed", "De taak is gedeeld, maar staat niet in de lijst van het team; kijk opnieuw.");
    return {
      ...shared, brainName: layer?.name ?? project.name, brainKind: "project",
      mine: shared.owner ? own.has(shared.owner) : false, layer: "shared", projectId,
    };
  }

  async function startFocus(todoId: string, chatId: string | null): Promise<{ focus: Focus; chat: ChatStart }> {
    const { todo } = await findTodo(todoId);
    const step = store.state.steps[todoId];
    const focus: Focus = store.state.focus?.todoId === todoId
      ? { ...store.state.focus, chatId: chatId ?? store.state.focus.chatId }
      : { todoId, title: todo.text, brainId: todo.brainId, chatId, startedAt: deps.now() };
    store.state.focus = focus;
    await store.save();
    return {
      focus,
      chat: { projectId: todo.projectId ?? todo.brainId, title: todo.text.slice(0, 80), model: null, prompt: startPrompt({ text: todo.text, path: todo.path, brainName: todo.brainName, firstStep: step?.step ?? null, due: todo.due }) },
    };
  }

  function item(key: string): DayItem {
    const found = store.state.items.find((entry) => entry.key === key) ?? items(deps.now()).find((entry) => entry.key === key);
    if (!found) throw new TodayError(404, "item_not_found", "Deze kaart is er niet meer.");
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
    settings, enabled, view, scan, add, setDone, shareTodo, startFocus, send, acceptCommitment, later, checkConnectors, refreshMeetings, requireConnector, projectNamed,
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
      const date = today();
      const ids = store.state.skips.date === date ? store.state.skips.ids : [];
      if (ids.length < MAX_SKIPS && !ids.includes(id)) store.state.skips = { date, ids: [...ids, id] };
      if (store.state.pinned?.todoId === id) store.state.pinned = null;
      await store.save();
    },

    async park(thought: string): Promise<InboxEntry> {
      const clean = thought.replace(/\s+/g, " ").trim().slice(0, 2000);
      if (!clean) throw new TodayError(400, "empty_thought", "Er is niets om te parkeren.");
      const personal = (await deps.brains()).find((brain) => brain.kind === "personal");
      if (!personal) throw new TodayError(409, "no_personal_brain", "Je agent is er nog niet, dus er is nog geen plek om dit te parkeren.");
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
      store.dismiss(key, deps.now());
      await store.save();
    },

    async approvePlan(): Promise<void> {
      if (store.state.plan?.date === today()) store.state.plan = { ...store.state.plan, approved: true };
      await store.save();
    },

    async dropPlan(): Promise<void> {
      store.state.plan = null;
      await store.save();
    },

    async cleanupStart(brainId: string): Promise<ChatStart> {
      const found = await scan();
      const brain = found.brains.find((entry) => entry.id === brainId);
      if (!brain) throw new TodayError(404, "brain_not_found", "Dat brein staat niet op deze laptop.");
      return { projectId: brain.id, title: "Taken opruimen", model: null, prompt: cleanupPrompt({ brainName: brain.name, handles: found.handles, shared: brain.kind === "project" }) };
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
      store.state.plan = {
        date: today(), approved: false, top: top.filter((id) => known.has(id)).slice(0, 3),
        blocks: blocks.filter((block) => /^\d{1,2}:\d{2}$/.test(block.start) && /^\d{1,2}:\d{2}$/.test(block.end) && block.label.trim()).slice(0, 12)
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
      if (!personal || !(await removeInboxEntry(personal.root, id))) return false;
      await deps.changed(personal.id);
      return true;
    },
  };
}

export type TodayService = ReturnType<typeof createTodayService>;
