import type { AuditEntry, BrainHistoryEntry, Chat, ProjectFile, Routine, RoutineRunStatus } from "~/backend/types";
import { startOfDay } from "~/lib/format";

/**
 * Pure helpers of the project page (spec §10.2): which documents count as recent, the short date of a
 * session row, and the Updates feed with its day groups. No React, no copy: tested in project-model.test.ts.
 */

/**
 * Configuration, not a document the person made: the instructions for the AI, the agent's own files, and the
 * folders BonzaiWork and the team keep for themselves (A10, A15).
 */
const NOT_A_DOCUMENT = /(^|\/)(AGENTS|USER|SOUL)\.md$|(^|\/)(_system|HARNESS|_meta)\//i;

/** Where the projects stand in Mijn agent: their documents are theirs, not Mijn agent's (A19). */
export const PROJECTS_FOLDER = "10 Projects";

/** The files a project shows as its own: for Mijn agent without those of the projects in it (A19). */
export function ownFiles(files: readonly ProjectFile[], personal: boolean): ProjectFile[] {
  return personal ? files.filter((file) => !file.path.startsWith(`${PROJECTS_FOLDER}/`)) : [...files];
}

/** The newest files, the instructions file left out. */
export function recentDocuments(files: readonly ProjectFile[], max: number): ProjectFile[] {
  return files
    .filter((file) => !NOT_A_DOCUMENT.test(file.path))
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, max);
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
  | { kind: "brain"; id: string; at: number; entry: BrainHistoryEntry }
  | { kind: "audit"; id: string; at: number; entry: AuditEntry }
  | { kind: "routine"; id: string; at: number; routine: Routine; status: RoutineRunStatus; chatId: string | null };

export type UpdateSources = {
  chats: readonly Chat[];
  /** The history of the team's brain (U1): every change, the user's own too (`mine`). */
  brainHistory: readonly BrainHistoryEntry[];
  audit: readonly AuditEntry[];
  routines: readonly Routine[];
};

/** A session that was active again a while after it started gets a second line for that activity. */
const ACTIVITY_GAP = 5 * 60_000;

/**
 * Everything that happened in the project, newest first: sessions started (and their latest state when
 * that came later), what changed in the team's brain (by anyone, the user too; U1), settings changes and
 * routine runs. Sub-tasks stay with their parent. Files in the own werkmap are not news (fase 6).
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
  for (const entry of sources.brainHistory) events.push({ kind: "brain", id: `brain:${entry.commit}`, at: entry.at, entry });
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
