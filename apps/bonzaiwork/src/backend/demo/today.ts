import {
  DEFAULT_SETTINGS, MAX_SKIPS, addDays, formatTodoLine, localDate, meetingIsNear, parseTodoLine, pickStart, upcomingRows, visibleItems,
  rankTodos, type AgentRound, type DayItem, type DayPlan, type DoneEntry, type Focus, type Meeting, type SentEntry, type TodaySettings, type Todo, type TodayView,
} from "@bonzaiwork/today/model";

import { readLocalJson, writeLocalJson } from "~/lib/storage";

import { BackendError, type TodayBackend } from "../types";
import { teamError, todoSwitchError, type DemoTeamActionKind } from "./team-layer";

/**
 * Vandaag's personal agent in the browser: seeded to-dos, a mail with a draft, a promise, an
 * appointment that starts soon and a day plan. It chooses and groups with the same
 * functions as the server (`@bonzaiwork/today/model`). `?agent=uit` starts with the feature off,
 * `?agent=leeg` on but with nothing found yet, `?agent=avond` at the end of the day ("Dag afsluiten").
 *
 * Like the server since fase 6 (D1): a project's own to-dos stand in its werkmap in Mijn agent
 * (`10 Projects/<map>/taken.md`, `brainId` the personal brain), the team's in `taken.md` of its shared
 * layer. Adding goes to an own list, never to the team's. Ticking a to-do of the team and sharing an own
 * one leave an entry in the shared history; `?taak=` makes them fail (demo/team-layer.ts).
 */
type DemoToday = {
  version: 3;
  settings: TodaySettings;
  todos: Todo[];
  items: DayItem[];
  later: Record<string, number>;
  skips: { date: string; ids: string[] };
  steps: Record<string, { step: string; why: string }>;
  plan: DayPlan | null;
  focus: Focus | null;
  inbox: string[];
  done: DoneEntry[];
  sent: SentEntry[];
  closed: string;
  pinned: { todoId: string; after: string } | null;
};

/** A listed project; `folder` is "10 Projects/<map>" when its folder sits directly in Mijn agent (where its own list lives). */
type DemoProject = { id: string; name: string; folder: string | null };

/** What the demo's to-dos need of the brains: which projects have a shared layer, and the shared history. */
export type DemoTodayTeam = {
  personalId: string;
  hasLayer(projectId: string): boolean;
  record(projectId: string, kind: DemoTeamActionKind, path: string): void;
};

const HOUR = 60 * 60_000;
const TODO_FILE = "taken.md";
/** The longest text of a to-do the server shares as one line (TODO_TEXT_MAX in packages/bonzaiwork-today, not exported). */
const MAX_SHARED_LINE = 500;

/** A version of a line: the same line gives the same version, another line another. */
function versionOf(line: string): string {
  let hash = 5381;
  for (const char of line) hash = ((hash * 33) ^ (char.codePointAt(0) ?? 0)) >>> 0;
  return `v${hash.toString(16)}-${line.length}`;
}

/** Where an own to-do stands: the werkmap's list of a project, or Mijn agent's own. */
const ownPath = (project: DemoProject | null) => (project?.folder ? `${project.folder}/${TODO_FILE}` : TODO_FILE);

function ownTodo(team: DemoTodayTeam, id: string, project: DemoProject | null, parsed: NonNullable<ReturnType<typeof parseTodoLine>>): Todo {
  return {
    ...parsed, id, brainId: team.personalId, brainName: "Mijn agent", brainKind: "personal", path: ownPath(project), line: 1,
    mine: parsed.owner ? parsed.owner === "ik" : true, layer: "own", projectId: project?.id ?? null,
  };
}

function teamTodo(id: string, project: DemoProject, parsed: NonNullable<ReturnType<typeof parseTodoLine>>): Todo {
  return { ...parsed, id, brainId: project.id, brainName: project.name, brainKind: "project", path: TODO_FILE, line: 1, mine: parsed.owner === "ik", layer: "shared", projectId: project.id };
}

function seed(now: number, projects: readonly DemoProject[], team: DemoTodayTeam, mode: string | null): DemoToday {
  const today = localDate(now);
  const layered = projects.filter((project) => team.hasLayer(project.id));
  const plain = projects.filter((project) => project.folder !== null && !team.hasLayer(project.id));
  const [teamA = null, teamB = teamA] = layered;
  const [ownA = null] = plain;
  /** A line of the team's list; without a project with a shared layer it stays in the own list. */
  const line = (id: string, project: DemoProject | null, layer: "own" | "shared", text: string): Todo | null => {
    const parsed = parseTodoLine(text);
    if (!parsed) return null;
    return layer === "shared" && project && team.hasLayer(project.id) ? teamTodo(id, project, parsed) : ownTodo(team, id, project, parsed);
  };
  const todos = mode === "leeg" ? [] : [
    line("t-offerte", teamA, "shared", `- [ ] Offerte voor de gemeente nalopen en versturen @ik 📅 ${addDays(today, -1)}`),
    line("t-prijslijst", teamA, "own", `- [ ] Prijslijst 2027 bijwerken @ik 📅 ${today}`),
    line("t-wacht", ownA, "own", `- [ ] Cijfers van Q3 van finance @ik ⏳ ${addDays(today, 2)}`),
    line("t-demo", ownA, "own", `- [ ] Demo voorbereiden voor de klantdag @ik 📅 ${addDays(today, 4)}`),
    line("t-retour", teamB, "shared", `- [ ] Retourbeleid nalopen met het team @ik 📅 ${today}`),
    line("t-faq", teamB, "own", `- [ ] Antwoorden op veelgestelde vragen bijwerken @ik 📅 ${addDays(today, 3)}`),
    line("t-belasting", null, "own", `- [ ] Aangifte nakijken 📅 ${addDays(today, 12)}`),
    line("t-boek", null, "own", "- [ ] Hoofdstuk 3 uitlezen"),
    line("t-team", teamA, "shared", "- [ ] Website nalopen op oude prijzen"),
    line("t-ander", teamA, "shared", `- [ ] Contract nalezen @collega 📅 ${addDays(today, 1)}`),
  ].flatMap((todo) => (todo ? [todo] : []));
  const meeting: Meeting = { id: "m-klant", title: "Klantoverleg gemeente", start: now + 20 * 60_000, end: now + 80 * 60_000, allDay: false, location: "Zaal 2", organizer: "De projectleider", link: null };
  const items: DayItem[] = mode === "leeg" ? [] : [
    {
      kind: "meeting", key: "meeting:m-klant", meeting, at: now - HOUR,
      prep: "- Doel: akkoord op de offerte, of weten wat er nog mist\n- Beslissen: of de korting van 5% blijft staan\n- Open: de planning van de oplevering staat nog niet in het brein",
    },
    {
      kind: "message", key: "mail:demo-1", source: "mail", title: "Offerte akkoord?", from: "De projectleider", at: now - 2 * HOUR,
      why: "De projectleider wacht sinds gisteren op je akkoord voor de offerte", link: null, reply: { via: "mail", messageId: "demo-1" },
      draft: "Hallo,\n\nAkkoord, met één wijziging: de oplevering wordt week 49 in plaats van week 48. Ik stuur de aangepaste versie vanmiddag.\n\nGroet",
    },
    {
      kind: "commitment", key: "belofte:mail:demo-2", source: "mail", text: "De planning van de oplevering sturen", who: "mine", person: "De projectleider",
      due: addDays(today, 3), brainId: teamA?.id ?? null, link: null, at: now - 3 * HOUR,
    },
  ];
  return {
    version: 3,
    settings: { ...DEFAULT_SETTINGS, enabled: mode !== "uit", calendar: mode !== "uit", mail: mode !== "uit", handle: "ik" },
    todos, items, later: {}, skips: { date: today, ids: [] },
    steps: mode === "leeg" ? {} : { "t-offerte": { step: "Open de offerte en controleer de drie bedragen in de tabel", why: "De gemeente verwachtte hem gisteren" } },
    plan: mode === "leeg" ? null : {
      date: today, approved: false, top: ["t-offerte", "t-prijslijst", "t-demo"],
      blocks: [{ start: "10:30", end: "11:15", label: "Offerte gemeente", todoId: "t-offerte" }, { start: "13:00", end: "14:00", label: "Prijslijst 2027", todoId: "t-prijslijst" }, { start: "15:30", end: "16:00", label: "Demo klantdag", todoId: "t-demo" }],
    },
    focus: null, inbox: [], closed: "", pinned: null,
    done: mode === "leeg" ? [] : [
      { todoId: "t-klaar-1", text: "Planning rondgestuurd", brainName: teamA?.name ?? "Mijn agent", at: now - 3 * HOUR, layer: teamA ? "shared" : "own" },
      { todoId: "t-klaar-2", text: "Notulen uitgewerkt", brainName: ownA?.name ?? "Mijn agent", at: now - 2 * HOUR, layer: "own" },
    ],
    sent: mode === "leeg" ? [] : [{ key: "mail:demo-0", via: "mail", title: "Vraag over de factuur", to: "De boekhouder", at: now - 4 * HOUR }],
  };
}

export function createDemoToday(input: { storageKey: string; search: string; empty?: boolean; now?: () => number; projects: () => DemoProject[]; team: DemoTodayTeam }): TodayBackend & { reset(): void } {
  // `?agent=leeg`, and the empty demo (A68): an agent with nothing to show yet.
  const mode = new URLSearchParams(input.search).get("agent") ?? (input.empty ? "leeg" : null);
  const key = `${input.storageKey}.today.${mode ?? "normaal"}`;
  const now = input.now ?? Date.now;
  const valid = (value: unknown): value is DemoToday => typeof value === "object" && value !== null && Reflect.get(value, "version") === 3;
  const stored = readLocalJson(key);
  // A seed of an earlier day would show yesterday's appointment: start again each day.
  let state: DemoToday = valid(stored) && stored.skips.date === localDate(now()) ? stored : seed(now(), input.projects(), input.team, mode);
  const save = () => writeLocalJson(key, state);
  const missing = () => new BackendError("item_not_found", "Deze kaart is er niet meer.", 404);

  const rounds = (): AgentRound[] => {
    if (!state.settings.enabled) return [];
    const at = now();
    return [
      { system: "agent.ochtend", name: "Agent: ochtend", state: "active", nextRunAt: at + 20 * HOUR, lastRunAt: at - 2 * HOUR, lastStatus: "succeeded", model: state.settings.model },
      { system: "agent.tussendoor", name: "Agent: tussendoor", state: "active", nextRunAt: at + HOUR, lastRunAt: at - HOUR, lastStatus: "succeeded", model: state.settings.model },
      { system: "agent.avond", name: "Agent: avond", state: "active", nextRunAt: at + 7 * HOUR, lastRunAt: null, lastStatus: null, model: state.settings.model },
    ];
  };

  function view(): TodayView {
    const off = { calendar: { state: "off" as const, detail: null, checkedAt: null }, mail: { state: "off" as const, detail: null, checkedAt: null } };
    if (!state.settings.enabled) {
      return { enabled: false, handles: [], start: null, upcoming: [], unlisted: [], items: [], plan: null, focus: null, cleanup: [], counts: { mine: 0, backlog: 0, inbox: 0 }, done: [], sent: [], close: null, connectors: off, rounds: [] };
    }
    const at = now();
    const today = localDate(at);
    const open = state.todos.filter((todo) => !todo.done);
    const skipped = state.skips.date === today ? state.skips.ids : [];
    const plan = state.plan?.date === today ? state.plan : null;
    const pinned = state.pinned && today > state.pinned.after ? open.find((todo) => todo.id === state.pinned?.todoId && !skipped.includes(todo.id)) : undefined;
    const ranked = pickStart(open, { today, planTop: plan?.top ?? [], skipped });
    const picked = pinned ? { todo: pinned, reason: "chosen" as const } : ranked;
    const mine = rankTodos(open, { today, planTop: plan?.top ?? [] });
    const closing = state.closed !== today && (mode === "avond" || new Date(at).getHours() >= state.settings.workEndHour - 1);
    const step = picked ? state.steps[picked.todo.id] : undefined;
    const current = state.items.filter((item) => (state.later[item.key] ?? 0) <= at && (item.kind !== "meeting" || item.meeting.end > at));
    const meetings = state.items.flatMap((item) => (item.kind === "meeting" ? [item.meeting] : []));
    const ok = (on: boolean) => (on ? { state: "ok" as const, detail: null, checkedAt: at } : off.mail);
    const first = input.projects()[0];
    const upcoming = upcomingRows({ todos: state.todos, meetings, now: at });
    // Like the server: my open to-dos that "Komt eraan" does not list, in the order of the list.
    const listed = new Set(upcoming.flatMap((row) => (row.kind === "todo" ? [row.todo.id] : [])));
    return {
      enabled: true, handles: ["ik"],
      start: picked ? { todo: picked.todo, reason: picked.reason, why: step?.why ?? null, firstStep: step?.step ?? null, skipsLeft: Math.max(0, MAX_SKIPS - skipped.length) } : null,
      upcoming,
      unlisted: open.filter((todo) => todo.mine && !listed.has(todo.id)),
      items: visibleItems(current, at).filter((item) => item.kind !== "meeting" || meetingIsNear(item.meeting, at)),
      plan, focus: state.focus,
      cleanup: mode === "leeg" || !first ? [] : [{ brainId: first.id, brainName: first.name, brainKind: "project", lines: 6 }],
      counts: { mine: open.filter((todo) => todo.mine).length, backlog: open.filter((todo) => !todo.mine && !todo.owner).length, inbox: state.inbox.length },
      done: state.done.filter((entry) => localDate(entry.at) === today).reverse(),
      sent: state.sent.filter((entry) => localDate(entry.at) === today).reverse(),
      close: closing ? { open: mine.filter((entry) => entry.reason === "overdue" || entry.reason === "today" || entry.reason === "waiting_due").map((entry) => entry.todo).slice(0, 5), candidates: mine.map((entry) => entry.todo).slice(0, 3) } : null,
      connectors: { calendar: ok(state.settings.calendar), mail: ok(state.settings.mail) },
      rounds: rounds(),
    };
  }

  const todoOf = (id: string) => {
    const todo = state.todos.find((entry) => entry.id === id);
    if (!todo) throw new BackendError("todo_not_found", "Deze taak staat niet meer in het brein.", 404);
    return todo;
  };
  const remove = (key: string) => {
    if (!state.items.some((item) => item.key === key)) throw missing();
    state.items = state.items.filter((item) => item.key !== key);
    save();
  };
  /** Always in an own list (fase 6): Mijn agent's, or a project's in its werkmap; never in the team's. */
  const add = (text: string, projectId: string | null, due: string | null, waiting: boolean): Todo => {
    const personal = projectId === null || projectId === input.team.personalId;
    const project = personal ? null : (input.projects().find((entry) => entry.id === projectId && entry.folder !== null) ?? null);
    if (!personal && !project) throw new BackendError("project_not_found", "Dit project staat niet in Mijn agent.", 404);
    const parsed = parseTodoLine(formatTodoLine({ text, owner: null, due, dueKind: waiting ? "waiting" : "deadline" }));
    if (!parsed) throw new BackendError("invalid_todo", "Een taak heeft tekst nodig.", 400);
    // Two in the same millisecond still get their own id.
    const todo = ownTodo(input.team, `t-${Date.now().toString(36)}-${state.todos.length}`, project, parsed);
    state.todos = [...state.todos, todo];
    save();
    return todo;
  };
  /**
   * Sharing an own to-do, in two steps like the server (T5): the line exactly as the team's `taken.md` gets it,
   * and its checks. `?taak=geweigerd` refuses the preview; the other switches fail the share itself.
   */
  const sharePlan = (todoId: string, step: "preview" | "share") => {
    const own = todoOf(todoId);
    if (own.layer !== "own") throw new BackendError("not_own", "Deze taak staat al bij het team.", 409);
    if (own.projectId === null) throw new BackendError("no_project", "Een taak van Mijn agent hoort bij geen team.", 409);
    if (own.done) throw teamError("not_open");
    const project = input.projects().find((entry) => entry.id === own.projectId);
    if (!project || !input.team.hasLayer(project.id)) throw teamError("no_layer");
    // Only a line of the project's own list goes this way, not a box in another note.
    if (own.path !== ownPath(project)) throw teamError("not_in_list");
    // The same checks, in the same order, as the server's preview (A60, A66): the text's length, and the line read back
    // saying what it says here (a second name or date would move). A secret is only refused when it is shared.
    if (own.text.length > MAX_SHARED_LINE) throw teamError("refused_too_long");
    // Like the server: an owner the to-do has stays; else your handle in the team (the demo's team knows you as @ik).
    // The kind of date stays as it is, and is read back too.
    const owner = own.owner ?? "ik";
    const line = formatTodoLine({ text: own.text, owner, due: own.due, dueKind: own.dueKind });
    const read = parseTodoLine(line);
    if (read?.text !== own.text || read.owner !== owner || read.due !== own.due || read.dueKind !== own.dueKind) throw teamError("refused_content");
    if (/!\[|<[a-z!/]/i.test(line)) throw teamError("refused_content");
    const switched = todoSwitchError(input.search);
    // The layer is checked above; what is left of the server's first checks is what `?taak=` asks for.
    if (step === "share" && switched) throw switched;
    return { own, project, line };
  };
  /** A team action without a card: what `?taak=` asks for, else what the server checks first. */
  const teamCheck = (projectId: string | null) => {
    const switched = todoSwitchError(input.search);
    if (switched) throw switched;
    if (projectId === null || !input.team.hasLayer(projectId)) throw teamError("no_layer");
  };

  return {
    view: async () => view(),
    settings: async () => ({ settings: { ...state.settings }, killed: false }),
    setSettings: async (patch) => {
      state.settings = { ...state.settings, ...patch };
      save();
      return { settings: { ...state.settings }, killed: false };
    },
    checkConnectors: async () => {
      const at = now();
      const ok = (on: boolean, detail: string) => (on ? { state: "ok" as const, detail, checkedAt: at } : { state: "off" as const, detail: null, checkedAt: null });
      return { calendar: ok(state.settings.calendar, "1 afspraak in de komende 24 uur"), mail: ok(state.settings.mail, "2 ongelezen (van de nieuwste 5)") };
    },
    addTodo: async ({ text, projectId, due }) => add(text, projectId, due, false),
    setDone: async (todoId, done) => {
      const todo = todoOf(todoId);
      if (todo.layer === "shared") {
        // Ticked for the team (T2): already so is a change by someone else; else one entry in the shared history.
        teamCheck(todo.projectId);
        if (todo.done === done) throw teamError("todo_changed");
        input.team.record(todo.projectId ?? todo.brainId, done ? "todo_done" : "todo_open", todo.path);
      }
      todo.done = done;
      if (done && state.focus?.todoId === todoId) state.focus = null;
      state.done = state.done.filter((entry) => entry.todoId !== todoId);
      if (done) state.done.push({ todoId, text: todo.text, brainName: todo.brainName, at: now(), layer: todo.layer });
      save();
    },
    async shareTodoPreview(todoId) {
      const { line } = sharePlan(todoId, "preview");
      return { line, version: versionOf(line) };
    },
    async shareTodo(todoId, version) {
      const { own, project, line } = sharePlan(todoId, "share");
      // The confirmation showed another line than the server would send now.
      if (versionOf(line) !== version) throw teamError("todo_changed");
      // Twice is once (T5): an open to-do of the team with the same text stays the only one.
      const same = state.todos.find((todo) => todo.layer === "shared" && todo.projectId === project.id && !todo.done && todo.text.toLowerCase() === own.text.toLowerCase());
      const parsed = parseTodoLine(line);
      if (!parsed) throw new BackendError("invalid_todo", "Een taak heeft tekst nodig.", 400);
      const shared = same ?? teamTodo(`t-team-${Date.now().toString(36)}`, project, parsed);
      state.todos = [...state.todos.filter((todo) => todo.id !== own.id), ...(same ? [] : [shared])];
      input.team.record(project.id, "todo_shared", TODO_FILE);
      save();
      return structuredClone(shared);
    },
    skip: async (todoId) => {
      const today = localDate(now());
      const ids = state.skips.date === today ? state.skips.ids : [];
      if (ids.length < MAX_SKIPS && !ids.includes(todoId)) state.skips = { date: today, ids: [...ids, todoId] };
      save();
    },
    park: async (text) => {
      if (!text.trim()) throw new BackendError("empty_thought", "Er is niets om te parkeren.", 400);
      state.inbox = [...state.inbox, text.trim()];
      save();
    },
    focus: async (todoId, chatId) => {
      const todo = todoOf(todoId);
      const step = state.steps[todoId]?.step ?? null;
      const focus: Focus = state.focus?.todoId === todoId ? { ...state.focus, chatId: chatId ?? state.focus.chatId } : { todoId, title: todo.text, brainId: todo.brainId, chatId, startedAt: now() };
      state.focus = focus;
      save();
      const projects = input.projects();
      const home = todo.projectId ?? todo.brainId;
      const projectId = projects.find((project) => project.id === home)?.id ?? projects[0]?.id ?? home;
      const prompt = [`Ik wil nu beginnen aan deze taak: "${todo.text}" (uit ${todo.path} in ${todo.brainName}).`, step ? `De eerste stap die klaarstond: ${step}` : "", "Help me starten. Doe de eerste stap van ongeveer vijf minuten zelf waar dat kan en laat me het resultaat zien."].filter(Boolean).join("\n\n");
      return { focus, chat: { projectId, title: todo.text.slice(0, 80), prompt, model: null } };
    },
    stopFocus: async () => {
      state.focus = null;
      save();
    },
    send: async (key) => {
      const item = state.items.find((entry) => entry.key === key);
      if (item?.kind === "message" && item.reply) state.sent.push({ key, via: item.reply.via, title: item.title, to: item.from, at: now() });
      remove(key);
    },
    dismiss: async (key) => remove(key),
    later: async (key) => {
      if (!state.items.some((item) => item.key === key)) throw missing();
      state.later = { ...state.later, [key]: now() + 20 * HOUR };
      save();
    },
    accept: async (key) => {
      const item = state.items.find((entry) => entry.key === key);
      if (!item || item.kind !== "commitment") throw missing();
      const todo = add(item.who === "theirs" && item.person ? `${item.person}: ${item.text}` : item.text, item.brainId, item.due, item.who === "theirs");
      remove(key);
      return todo;
    },
    decidePlan: async (decision) => {
      state.plan = decision === "approve" && state.plan ? { ...state.plan, approved: true } : null;
      save();
    },
    closeDay: async (todoId) => {
      const today = localDate(now());
      state.closed = today;
      state.focus = null;
      state.pinned = todoId ? { todoId, after: today } : null;
      save();
    },
    cleanup: async (brainId) => {
      const project = input.projects().find((entry) => entry.id === brainId) ?? input.projects()[0];
      if (!project) throw new BackendError("brain_not_found", "Dat brein staat niet op deze laptop.", 404);
      return { projectId: project.id, title: "Taken opruimen", model: null, prompt: `Ruim de taken in dit brein (${project.name}) op. Laat me eerst in één overzicht zien wat je vond en vraag of het zo goed is; verander nog niets.` };
    },
    runRound: async () => undefined,
    reset() {
      state = seed(now(), input.projects(), input.team, mode);
      save();
    },
  };
}
