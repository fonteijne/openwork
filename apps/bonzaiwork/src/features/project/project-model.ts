import type { AuditEntry, BrainHistoryEntry, Chat, ProjectFile, Routine, RoutineRunStatus } from "~/backend/types";

/**
 * Pure helpers of the project page (spec §10.2): which documents count as recent, the short date of a
 * session row, and the Updates feed with its day groups. No React, no copy: tested in project-model.test.ts.
 */

/** The instructions file is configuration, not a document the person made. */
const NOT_A_DOCUMENT = /(^|\/)AGENTS\.md$/i;

/** The newest files, the instructions file left out. */
export function recentDocuments(files: readonly ProjectFile[], max: number): ProjectFile[] {
  return files
    .filter((file) => !NOT_A_DOCUMENT.test(file.path))
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, max);
}

export function startOfDay(timestamp: number): number {
  const date = new Date(timestamp);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
}

/** Whole calendar days between a moment and now: 0 today, 1 yesterday; negative for the future. */
export function daysAgo(timestamp: number, now: number): number {
  return Math.round((startOfDay(now) - startOfDay(timestamp)) / 86_400_000);
}

const dayMonth = new Intl.DateTimeFormat("nl-NL", { day: "numeric", month: "short" });
const dayMonthYear = new Intl.DateTimeFormat("nl-NL", { day: "numeric", month: "short", year: "numeric" });
const weekdayDayMonth = new Intl.DateTimeFormat("nl-NL", { weekday: "long", day: "numeric", month: "long" });

/**
 * A session row's date as sketched: "Vandaag", "Gisteren", else "27 nov" ("27 nov 2025" in another
 * year). The words come from the caller (copy), so the model stays language-free.
 */
export function shortDate(timestamp: number, now: number, words: { today: string; yesterday: string }): string {
  const days = daysAgo(timestamp, now);
  if (days <= 0) return words.today;
  if (days === 1) return words.yesterday;
  const sameYear = new Date(timestamp).getFullYear() === new Date(now).getFullYear();
  return (sameYear ? dayMonth : dayMonthYear).format(timestamp).replace(".", "");
}

/** A day heading in the Updates feed: "Vandaag", "Gisteren", else "maandag 24 november". */
export function dayHeading(dayStart: number, now: number, words: { today: string; yesterday: string }): string {
  const days = daysAgo(dayStart, now);
  if (days <= 0) return words.today;
  if (days === 1) return words.yesterday;
  return weekdayDayMonth.format(dayStart);
}

// ---------------------------------------------------------------------------
// Updates feed
// ---------------------------------------------------------------------------

export type SessionPhase = "started" | "running" | "waiting" | "failed" | "updated";

export type UpdateEvent =
  | { kind: "session"; id: string; at: number; phase: SessionPhase; chat: Chat }
  | { kind: "file"; id: string; at: number; path: string; chatTitle: string | null }
  | { kind: "brain"; id: string; at: number; entry: BrainHistoryEntry }
  | { kind: "audit"; id: string; at: number; entry: AuditEntry }
  | { kind: "routine"; id: string; at: number; routine: Routine; status: RoutineRunStatus; chatId: string | null };

export type UpdateSources = {
  chats: readonly Chat[];
  files: readonly ProjectFile[];
  /** Files a session changed, by project-relative path → that session's title. */
  changedIn: ReadonlyMap<string, string>;
  brainHistory: readonly BrainHistoryEntry[];
  audit: readonly AuditEntry[];
  routines: readonly Routine[];
  /** The person's own name in the brain's history: their commits are not news from colleagues. */
  you?: string | null;
};

/** A session that was active again a while after it started gets a second line for that activity. */
const ACTIVITY_GAP = 5 * 60_000;

/**
 * Everything that happened in the project, newest first: sessions started (and their latest state when
 * that came later), files changed (with the session when known), the brain's commits by colleagues,
 * settings changes and routine runs. Sub-tasks stay with their parent; the instructions file counts as
 * a setting, not a document.
 */
export function buildUpdates(sources: UpdateSources): UpdateEvent[] {
  const events: UpdateEvent[] = [];
  for (const chat of sources.chats) {
    if (chat.parentId) continue;
    events.push({ kind: "session", id: `session-start:${chat.id}`, at: chat.createdAt, phase: "started", chat });
    const phase: SessionPhase = chat.status === "idle" ? "updated" : chat.status;
    if (chat.status !== "idle" || chat.updatedAt - chat.createdAt >= ACTIVITY_GAP) {
      events.push({ kind: "session", id: `session-latest:${chat.id}`, at: Math.max(chat.updatedAt, chat.createdAt), phase, chat });
    }
  }
  for (const file of sources.files) {
    if (NOT_A_DOCUMENT.test(file.path)) continue;
    events.push({ kind: "file", id: `file:${file.path}`, at: file.updatedAt, path: file.path, chatTitle: sources.changedIn.get(file.path) ?? null });
  }
  const you = sources.you?.trim().toLocaleLowerCase("nl-NL") || null;
  for (const entry of sources.brainHistory) {
    if (you && entry.author.trim().toLocaleLowerCase("nl-NL") === you) continue;
    events.push({ kind: "brain", id: `brain:${entry.commit}`, at: entry.at, entry });
  }
  for (const entry of sources.audit) events.push({ kind: "audit", id: `audit:${entry.id}`, at: entry.at, entry });
  for (const routine of sources.routines) {
    const run = routine.lastRun;
    if (!run) continue;
    const at = run.finishedAt ?? run.startedAt ?? run.scheduledAt;
    events.push({ kind: "routine", id: `routine:${run.id}`, at, routine, status: run.status, chatId: run.chatId });
  }
  return events.sort((a, b) => b.at - a.at || a.id.localeCompare(b.id));
}

export type UpdateDay = { day: number; events: UpdateEvent[] };

/** Consecutive events of one calendar day, in the order given. */
export function groupByDay(events: readonly UpdateEvent[]): UpdateDay[] {
  const days: UpdateDay[] = [];
  for (const event of events) {
    const day = startOfDay(event.at);
    const last = days.at(-1);
    if (last && last.day === day) last.events.push(event);
    else days.push({ day, events: [event] });
  }
  return days;
}

/** The soonest active routine with a planned run, or null. */
export function nextRoutine(routines: readonly Routine[]): Routine | null {
  return (
    routines
      .filter((routine) => routine.state === "active" && routine.nextRunAt !== null)
      .sort((a, b) => (a.nextRunAt ?? 0) - (b.nextRunAt ?? 0))[0] ?? null
  );
}
