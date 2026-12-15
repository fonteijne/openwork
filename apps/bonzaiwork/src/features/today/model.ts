import { sortAttention, type AttentionItem, type DayItem, type Meeting, type Project, type Todo, type TodayChatStart, type TodayView } from "~/backend/types";

/**
 * The pure part of the personal agent's sections on Vandaag (docs/bonzaiwork/persoonlijke-agent-plan.md
 * §4): how the world's cards join "Voor jou", and how a date and a meeting time read.
 */

/** A name for a card ("van Mila Bakker"), or null when there is none. */
export function readableName(name: string | null): string | null {
  return name?.trim() || null;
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


const folderOf = (path: string) => path.replace(/\\/g, "/").replace(/\/+$/, "");

/**
 * The projects a new to-do can go to (fase 6): each one whose folder sits directly in `10 Projects/`
 * of Mijn agent, where its own list lives; never Mijn agent itself, never an archived one. Without the
 * personal brain known, every listed project (the server says no when it cannot).
 */
export function ownLists(projects: ReadonlyMap<string, Project>, personal: { projectId: string; path: string } | null): Project[] {
  const home = personal ? `${folderOf(personal.path)}/10 Projects` : null;
  return [...projects.values()].filter((project) => {
    if (project.archivedAt !== null || project.id === personal?.projectId) return false;
    if (home === null) return true;
    const folder = folderOf(project.path);
    return folder.slice(0, folder.lastIndexOf("/")) === home;
  });
}

/** A to-do the view holds (Start hier, the dated list, closing the day), for a card that only has its id. */
export function todoInView(view: TodayView, todoId: string | null): Todo | null {
  if (todoId === null) return null;
  const candidates = [view.start?.todo, ...view.upcoming.map((row) => (row.kind === "todo" ? row.todo : undefined)), ...(view.close?.open ?? []), ...(view.close?.candidates ?? [])];
  return candidates.find((todo) => todo?.id === todoId) ?? null;
}
