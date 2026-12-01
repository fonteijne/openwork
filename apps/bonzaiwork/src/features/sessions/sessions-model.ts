import type { Chat, Project } from "~/backend/types";
import { copy } from "~/copy";
import { fold, formatTime, relativeTime, startOfDay } from "~/lib/format";

/** A session's name everywhere it shows: its title, or "Nieuwe sessie" while it has none (untitled or blank). */
export function sessionTitle(chat: Pick<Chat, "title" | "untitled">): string {
  return chat.untitled || !chat.title.trim() ? copy.ui2.session.untitled : chat.title;
}

/** The day groups on `#/sessies` (spec §10.5), newest first. */
export type DayBucket = "today" | "yesterday" | "week" | "earlier";
export const DAY_BUCKETS: readonly DayBucket[] = ["today", "yesterday", "week", "earlier"];

const DAY = 24 * 60 * 60 * 1000;

/** Today, yesterday, the five days before that ("Deze week" = the last seven days), or earlier. */
export function dayBucket(at: number, now = Date.now()): DayBucket {
  const today = startOfDay(now);
  if (at >= today) return "today";
  // Days are counted on the calendar, so a daylight-saving change shifts nothing.
  const yesterday = startOfDay(today - DAY / 2);
  if (at >= yesterday) return "yesterday";
  const weekStart = startOfDay(today - 6 * DAY + DAY / 2);
  if (at >= weekStart) return "week";
  return "earlier";
}

export type SessionGroup = { bucket: DayBucket; chats: Chat[] };

/**
 * The rows of `#/sessies`: archived sessions only on request, every word of the query in the
 * title, the preview or the project name, grouped by the day of the last activity. Input order
 * (newest first) is kept inside a group.
 */
export function groupSessions(chats: readonly Chat[], options: { query: string; archived: boolean; projectName: (projectId: string) => string | null; now?: number }): SessionGroup[] {
  const tokens = fold(options.query).split(/\s+/).filter(Boolean);
  const groups = new Map<DayBucket, Chat[]>();
  for (const chat of chats) {
    if (chat.archived && !options.archived) continue;
    if (tokens.length > 0) {
      const haystack = fold([chat.untitled ? "" : chat.title, chat.preview ?? "", options.projectName(chat.projectId) ?? ""].join(" "));
      if (!tokens.every((token) => haystack.includes(token))) continue;
    }
    const bucket = dayBucket(chat.updatedAt, options.now);
    const list = groups.get(bucket) ?? [];
    list.push(chat);
    groups.set(bucket, list);
  }
  return DAY_BUCKETS.flatMap((bucket) => {
    const list = groups.get(bucket);
    return list ? [{ bucket, chats: list }] : [];
  });
}

/**
 * The project a new session starts in, the same rule everywhere (#/nieuw, the home composer, the
 * palette's typed intent): the one in the route when it can be listed, else the one the person
 * worked in last, else the first pinned, else the first listed project.
 */
export function startProject<P extends Pick<Project, "id" | "pinned">>(projects: readonly P[], routeProjectId: string | null, lastProjectId: string | null): P | null {
  const find = (id: string | null) => (id ? (projects.find((project) => project.id === id) ?? null) : null);
  return find(routeProjectId) ?? find(lastProjectId) ?? projects.find((project) => project.pinned) ?? projects[0] ?? null;
}

/**
 * When a session was last active, the same way on every shell list: the clock time today (and
 * yesterday, under a "Gisteren" heading), else the relative day ("gisteren", "3 dagen geleden",
 * "12 okt"). `grouped`: the row sits under a day heading, so yesterday's clock time is enough.
 */
export function sessionWhen(at: number, options: { grouped: boolean; now?: number }): string {
  const bucket = dayBucket(at, options.now);
  if (bucket === "today" || (bucket === "yesterday" && options.grouped)) return formatTime(at);
  return relativeTime(at, options.now);
}
