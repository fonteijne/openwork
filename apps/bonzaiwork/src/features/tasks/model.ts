import { useToday } from "~/backend/queries";
import type { DayItem, Meeting, Todo, TodayView, TodoLayer, UpcomingBucket, UpcomingRow } from "~/backend/types";

/**
 * The pure part of Taken (`#/taken`, spec §10.3): the agent's dated to-dos in four buckets, the
 * count on the sidebar badge and what the view does not list. No React except `useTaskCount`.
 */

export type TaskRow = { key: string; bucket: UpcomingBucket; date: string; todo: Todo };
export type TaskGroup = { bucket: UpcomingBucket; rows: TaskRow[] };

/** The order of the buckets on the page, whatever order the server sent. */
export const TASK_BUCKETS: readonly UpcomingBucket[] = ["late", "today", "week", "later"];

/** The to-dos of "Komt eraan" (the server's list also holds appointments; those stay on Voor jou). */
export function taskRows(upcoming: readonly UpcomingRow[]): TaskRow[] {
  const rows: TaskRow[] = [];
  for (const row of upcoming) {
    if (row.kind !== "todo" || row.todo.done) continue;
    rows.push({ key: row.key, bucket: row.bucket, date: row.date, todo: row.todo });
  }
  return rows;
}

/** The to-dos per bucket (Te laat, Vandaag, Deze week, Later); empty buckets are left out, the server's order inside a bucket is kept. */
export function bucketTasks(upcoming: readonly UpcomingRow[]): TaskGroup[] {
  const rows = taskRows(upcoming);
  return TASK_BUCKETS.map((bucket) => ({ bucket, rows: rows.filter((row) => row.bucket === bucket) })).filter((group) => group.rows.length > 0);
}

/** The two groups on Taken and Vandaag (fase 6): the own list first, then the team's. */
export const TASK_LAYERS: readonly TodoLayer[] = ["own", "shared"];

export type LayerGroup = { layer: TodoLayer; groups: TaskGroup[] };

/** The to-dos per group (eigen, team), each in its buckets; a group without to-dos is left out. */
export function layerTasks(upcoming: readonly UpcomingRow[]): LayerGroup[] {
  return TASK_LAYERS.map((layer) => ({ layer, groups: bucketTasks(upcoming.filter((row) => row.kind === "todo" && row.todo.layer === layer)) })).filter((group) => group.groups.length > 0);
}

/**
 * Where "Delen met het team" may stand (T5): an open own to-do of a project that has a shared layer.
 * `layered` holds the projects with a shared layer, as the brains list says.
 */
export function canShareTodo(todo: Todo, layered: ReadonlySet<string>): boolean {
  return todo.layer === "own" && !todo.done && todo.projectId !== null && layered.has(todo.projectId);
}

/** The view, when the agent is on and can run; null otherwise (off, not loaded). */
export function activeView(view: TodayView | null | undefined): TodayView | null {
  return view && view.enabled ? view : null;
}

/** How many of the person's to-dos are late and due today; with `layer`, only those of that group. */
export function taskCounts(view: TodayView | null | undefined, layer?: TodoLayer): { late: number; today: number } {
  const active = activeView(view);
  if (!active) return { late: 0, today: 0 };
  let late = 0;
  let today = 0;
  for (const row of taskRows(active.upcoming)) {
    if (!row.todo.mine || (layer && row.todo.layer !== layer)) continue;
    if (row.bucket === "late") late += 1;
    else if (row.bucket === "today") today += 1;
  }
  return { late, today };
}

/** The badge on "Taken" in the sidebar: the person's own to-dos that are late or due today. */
export function taskCount(view: TodayView | null | undefined): number {
  const counts = taskCounts(view);
  return counts.late + counts.today;
}

/**
 * The person's open to-dos that "Komt eraan" does not list (without a date, or more than 30 days out), as rows of
 * their own group on Taken: the server sends them in `unlisted`. `date` is empty without a date.
 */
export function unlistedRows(view: TodayView | null | undefined): TaskRow[] {
  return (activeView(view)?.unlisted ?? []).filter((todo) => !todo.done).map((todo) => ({ key: `unlisted:${todo.id}`, bucket: "later", date: todo.due ?? "", todo }));
}

/**
 * The appointments still to come today, for the "Vandaag" block on Voor jou. One that already has
 * its own card in "Wacht op jou" (it starts soon, with its preparation) is left out: once is enough.
 */
export function meetingsToday(upcoming: readonly UpcomingRow[], cards: readonly DayItem[] = []): Meeting[] {
  const carded = new Set<string>();
  for (const item of cards) if (item.kind === "meeting") carded.add(item.meeting.id);
  const meetings: Meeting[] = [];
  for (const row of upcoming) if (row.kind === "meeting" && row.bucket === "today" && !carded.has(row.meeting.id)) meetings.push(row.meeting);
  return meetings;
}

/** To-dos that are late or due today, the person's own: the badge on "Taken" in the sidebar. */
export function useTaskCount(): number {
  const today = useToday();
  return taskCount(today.data);
}
