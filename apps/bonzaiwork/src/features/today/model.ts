import { isSlackMemberId, sortAttention, type AttentionItem, type DayItem, type Meeting, type Project, type TodayChatStart } from "~/backend/types";

/**
 * The pure part of the personal agent's sections on Vandaag (docs/bonzaiwork/persoonlijke-agent-plan.md
 * §4): how the world's cards join "Voor jou", and how a date and a meeting time read.
 */

/** A name for a card ("van Mila Bakker"), or null: never a Slack id like U020WN463K3, which tells the person nothing. */
export function readableName(name: string | null): string | null {
  const trimmed = name?.trim();
  return trimmed && !isSlackMemberId(trimmed) ? trimmed : null;
}

/** "Voor jou" with the world's cards in their place: after what stops an agent, before the rest. */
export function withWorld(items: readonly AttentionItem[], world: readonly DayItem[]): AttentionItem[] {
  return sortAttention([...items, ...world.map((item): AttentionItem => ({ kind: "world", item, at: item.at }))]);
}

const DAY = new Intl.DateTimeFormat("nl-NL", { weekday: "short", day: "numeric", month: "short" });
const TIME = new Intl.DateTimeFormat("nl-NL", { hour: "2-digit", minute: "2-digit" });

/** "ma 16 nov" for a `YYYY-MM-DD`; the text itself when it is no date. */
export function formatDay(date: string): string {
  const parsed = new Date(`${date}T12:00:00`);
  return Number.isNaN(parsed.getTime()) ? date : DAY.format(parsed).replace(/\./g, "");
}

export function meetingTime(meeting: Meeting): string | null {
  return meeting.allDay ? null : `${TIME.format(meeting.start)}–${TIME.format(meeting.end)}`;
}

export function minutesUntil(at: number, now: number): number {
  return Math.ceil((at - now) / 60_000);
}

/** One block of focused work; past it the line says so. */
export const FOCUS_BLOCK_MINUTES = 25;

/** Whole minutes a focus has run. */
export function focusMinutes(startedAt: number, now: number): number {
  return Math.max(0, Math.floor((now - startedAt) / 60_000));
}

/** The project a chat from Vandaag starts in, when it is still listed. */
export function startProject(start: TodayChatStart, projects: readonly Project[]): Project | null {
  return projects.find((project) => project.id === start.projectId) ?? null;
}

/** Rows of "To-do's in Slack" on Taken before "Nog n". */
export const MAX_SLACK_TODOS = 5;

/** The rows shown at once and the rest, in the server's order (soonest date first). */
export function slackTodosShown<T>(items: readonly T[]): { first: T[]; more: T[] } {
  return { first: items.slice(0, MAX_SLACK_TODOS), more: items.slice(MAX_SLACK_TODOS) };
}

/** A Slack To-do whose date is before today (`YYYY-MM-DD`, local). */
export function slackTodoLate(todo: { due: string | null }, today: string): boolean {
  return todo.due !== null && todo.due < today;
}

