/**
 * The top tab bar holds chat sessions (UI v2 §4). Pure functions over the tab list, so the
 * store stays thin and the rules are tested on their own: tabs are added at the end, never
 * reordered by opening, and closing one says where to go next.
 */

export type SessionTab = { projectId: string; chatId: string; title: string };

/** Opening a tab past this drops the oldest tab that is not the one being opened. */
export const MAX_TABS = 20;

/**
 * Adds the tab at the end when it is missing, or updates the title (and project) of the
 * existing tab in place. Every helper returns the same array when nothing changed. When the list grows past
 * `max`, the leftmost tabs other than the opened one are dropped (left = opened longest ago,
 * unless the person dragged it there).
 */
export function openTab(tabs: SessionTab[], tab: SessionTab, max: number = MAX_TABS): SessionTab[] {
  const index = tabs.findIndex((entry) => entry.chatId === tab.chatId);
  if (index >= 0) {
    const current = tabs[index];
    if (current && current.title === tab.title && current.projectId === tab.projectId) return tabs;
    return tabs.map((entry, at) => (at === index ? { ...tab } : entry));
  }
  const next = [...tabs, { ...tab }];
  const limit = Math.max(1, max);
  while (next.length > limit) {
    const oldest = next.findIndex((entry) => entry.chatId !== tab.chatId);
    if (oldest < 0) break;
    next.splice(oldest, 1);
  }
  return next;
}

/** The tab to show after closing the tab at `index`: the right neighbour, else the left, else null. */
export function neighbourOf(tabs: SessionTab[], index: number): SessionTab | null {
  if (index < 0 || index >= tabs.length) return null;
  return tabs[index + 1] ?? tabs[index - 1] ?? null;
}

/**
 * Removes the tab of `chatId`. `next` is where to go when it was the active one (the right
 * neighbour, else the left, else null); null as well when there was no such tab.
 */
export function closeTab(tabs: SessionTab[], chatId: string): { tabs: SessionTab[]; next: SessionTab | null } {
  const index = tabs.findIndex((entry) => entry.chatId === chatId);
  if (index < 0) return { tabs, next: null };
  const next = neighbourOf(tabs, index);
  return { tabs: tabs.filter((_, at) => at !== index), next };
}

/** Sets the title of the tab of `chatId`; unchanged when there is no such tab. */
export function renameTab(tabs: SessionTab[], chatId: string, title: string): SessionTab[] {
  if (!tabs.some((entry) => entry.chatId === chatId && entry.title !== title)) return tabs;
  return tabs.map((entry) => (entry.chatId === chatId ? { ...entry, title } : entry));
}

/** Removes every tab the predicate matches (its chat was deleted, or its project removed). */
export function dropTabs(tabs: SessionTab[], predicate: (tab: SessionTab) => boolean): SessionTab[] {
  const next = tabs.filter((entry) => !predicate(entry));
  return next.length === tabs.length ? tabs : next;
}

/**
 * Where a tab one step left (-1) or right (1) goes: the indexes for `moveTab`, or null when the tab is
 * missing or already at that end. The keyboard and palette path next to drag and drop (WCAG 2.5.7).
 */
export function stepTarget(tabs: readonly SessionTab[], chatId: string, delta: 1 | -1): { from: number; to: number } | null {
  const from = tabs.findIndex((entry) => entry.chatId === chatId);
  const to = from + delta;
  if (from === -1 || to < 0 || to >= tabs.length) return null;
  return { from, to };
}

/** Moves a tab (drag to reorder). Out-of-range indexes leave the list as it is; `toIndex` is clamped. */
export function moveTab(tabs: SessionTab[], fromIndex: number, toIndex: number): SessionTab[] {
  if (!Number.isInteger(fromIndex) || !Number.isInteger(toIndex) || fromIndex < 0 || fromIndex >= tabs.length) return tabs;
  const target = Math.min(Math.max(toIndex, 0), tabs.length - 1);
  if (target === fromIndex) return tabs;
  const next = [...tabs];
  const [moved] = next.splice(fromIndex, 1);
  if (moved) next.splice(target, 0, moved);
  return next;
}

function isSessionTab(value: unknown): value is SessionTab {
  return (
    typeof value === "object" &&
    value !== null &&
    "projectId" in value &&
    "chatId" in value &&
    "title" in value &&
    typeof value.projectId === "string" &&
    typeof value.chatId === "string" &&
    typeof value.title === "string" &&
    value.projectId.length > 0 &&
    value.chatId.length > 0
  );
}

/**
 * Reads the stored tab list defensively: anything that is not an array of
 * `{ projectId, chatId, title }` strings gives `[]`. Duplicates (same chat) keep the first,
 * and the list is cut to `max` (the rightmost, most recently opened, tabs stay).
 */
export function parseStoredTabs(value: unknown, max: number = MAX_TABS): SessionTab[] {
  if (!Array.isArray(value)) return [];
  if (!value.every(isSessionTab)) return [];
  const seen = new Set<string>();
  const tabs: SessionTab[] = [];
  for (const entry of value) {
    if (seen.has(entry.chatId)) continue;
    seen.add(entry.chatId);
    tabs.push({ projectId: entry.projectId, chatId: entry.chatId, title: entry.title });
  }
  return tabs.slice(Math.max(0, tabs.length - Math.max(1, max)));
}
