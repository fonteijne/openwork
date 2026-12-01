import { copy } from "~/copy";

import { chordLabel, isMac } from "./platform";

/**
 * The one shortcuts table (brief §4, DESIGN.md S6): the window listener in the app shell, the
 * palette, tooltips, menus and the ⌘⇧/ sheet all read it. Single keys (⏎, esc, 1–9) are not here:
 * they belong to the focused card, never to the window.
 */

export type ProjectSlot = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
export const PROJECT_SLOTS: readonly ProjectSlot[] = [1, 2, 3, 4, 5, 6, 7, 8, 9];

export type ShortcutId =
  | "home"
  | "search"
  | "newChat"
  | "newProject"
  | "switchProject"
  | "agenda"
  | "sidebar"
  | "settings"
  | "back"
  | "forward"
  | "shortcuts"
  | "seenAll"
  | "park"
  | "closeTab"
  | "nextTab"
  | "prevTab"
  | `project${ProjectSlot}`;

export type Shortcut = {
  id: ShortcutId;
  label: string;
  /** `KeyboardEvent.code`: the physical key, so ⌘[ works on every layout. */
  code: string;
  /** The key as the chord shows it. */
  key: string;
  shift: boolean;
  /**
   * The browser keeps this chord for itself (⌘⇧W closes the browser window, ⌘⇧] switches browser
   * tabs), so it is only shown in the desktop app. The listener still tries it everywhere.
   */
  desktopOnly: boolean;
};

const define = (id: ShortcutId, label: string, code: string, key: string, shift = false, desktopOnly = false): Shortcut => ({ id, label, code, key, shift, desktopOnly });

export const SHORTCUTS: readonly Shortcut[] = [
  define("home", copy.shell.shortcuts.home, "Digit0", "0"),
  define("search", copy.shell.shortcuts.search, "KeyK", "K"),
  define("newChat", copy.shell.shortcuts.newChat, "KeyN", "N"),
  define("newProject", copy.shell.shortcuts.newProject, "KeyN", "N", true),
  define("switchProject", copy.shell.shortcuts.switchProject, "KeyP", "P", true),
  ...PROJECT_SLOTS.map((slot) => define(`project${slot}`, copy.shell.shortcuts.project(slot), `Digit${slot}`, String(slot))),
  define("agenda", copy.shell.shortcuts.agenda, "KeyJ", "J"),
  define("sidebar", copy.shell.shortcuts.sidebar, "Slash", "/"),
  define("settings", copy.shell.shortcuts.settings, "Comma", ","),
  define("back", copy.shell.shortcuts.back, "BracketLeft", "["),
  define("forward", copy.shell.shortcuts.forward, "BracketRight", "]"),
  define("shortcuts", copy.shell.shortcuts.shortcuts, "Slash", "/", true),
  define("seenAll", copy.shell.shortcuts.seenAll, "KeyU", "U", true),
  define("park", copy.shell.shortcuts.park, "KeyG", "G", true),
  // Session tabs (UI v2 §4). ⌘W belongs to the window menu (it closes the window), so a tab closes with ⌘⇧W;
  // ⌘⇧] / ⌘⇧[ walk the tabs like a browser on the Mac (⌃Tab is taken by the browser on the web build).
  // In a browser these chords are the browser's own, so only the desktop app advertises them.
  define("closeTab", copy.ui2.shell.shortcuts.closeTab, "KeyW", "W", true, true),
  define("nextTab", copy.ui2.shell.shortcuts.nextTab, "BracketRight", "]", true, true),
  define("prevTab", copy.ui2.shell.shortcuts.prevTab, "BracketLeft", "[", true, true),
];

/** The app runs in the desktop shell (Electron's preload marks the document), not in a browser tab. */
export function inDesktopShell(): boolean {
  return typeof document !== "undefined" && document.documentElement.dataset.openworkShell === "electron";
}

/** Whether a chord is worth showing here: a browser-reserved chord only in the desktop app. */
export function chordShown(id: ShortcutId, desktopShell = inDesktopShell()): boolean {
  return !shortcut(id).desktopOnly || desktopShell;
}

/** The chord for a tooltip, menu or palette row, or undefined where the browser owns it. */
export function shownChord(id: ShortcutId): string | undefined {
  return chordShown(id) ? chord(id) : undefined;
}

export function shortcut(id: ShortcutId): Shortcut {
  const found = SHORTCUTS.find((entry) => entry.id === id);
  if (!found) throw new Error(`Unknown shortcut: ${id}`);
  return found;
}

/** The chord as tooltips and menus show it: "⌘K", "Ctrl+Shift+N". */
export function chord(id: ShortcutId): string {
  const entry = shortcut(id);
  return chordLabel(entry.key, { shift: entry.shift });
}

type KeyLike = Pick<KeyboardEvent, "metaKey" | "ctrlKey" | "altKey" | "shiftKey" | "code" | "key">;

/** The shortcut a keydown is, or null. Only the platform's own modifier counts: Ctrl on a Mac is not ⌘. */
export function matchShortcut(event: KeyLike): Shortcut | null {
  const mod = isMac ? event.metaKey && !event.ctrlKey : event.ctrlKey && !event.metaKey;
  if (!mod || event.altKey) return null;
  return (
    SHORTCUTS.find((entry) => entry.shift === event.shiftKey && (entry.code === event.code || (!entry.shift && event.key.toLowerCase() === entry.key.toLowerCase()))) ?? null
  );
}

/** Focus is in a field: single keys belong to it. Chords with a modifier still work. */
export function isEditable(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement;
}

/**
 * Focus is inside a modal dialog, menu or list popup: the window's chords stay out of the way. A
 * non-modal panel (`data-nonmodal`) leaves the page usable, so ⌘K still opens the palette from
 * inside it (S6: one action, one home).
 */
export function inOverlay(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return target.closest('[role="dialog"]:not([data-nonmodal]), [role="alertdialog"], [role="menu"], [role="listbox"]') !== null;
}

/** The page's composer takes focus ("Nieuwe chat", after the ⌘N picker): the page that owns a composer listens. */
export const FOCUS_COMPOSER_EVENT = "bonzaiwork:focus-composer";

export function focusComposer(delay = 30): void {
  window.setTimeout(() => window.dispatchEvent(new Event(FOCUS_COMPOSER_EVENT)), delay);
}

/** "Alles gezien" (⌘⇧U): the app shell fires it, the page that keeps `lastSeenAt` (Vandaag) listens. */
export const SEEN_ALL_EVENT = "bonzaiwork:seen-all";

/**
 * "Gedachte parkeren" (⌘⇧G) from anywhere: the app shell fires it, the park dialog listens. The
 * thought goes to the inbox of the personal brain and the person stays where they were.
 */
export const PARK_EVENT = "bonzaiwork:park";

/**
 * Text for the open composer ("Vraag hierover" on a result row, brief §6): the Composer that is
 * mounted appends it and takes focus. Nothing navigates (S5).
 */
export const INSERT_COMPOSER_TEXT_EVENT = "bonzaiwork:insert-composer-text";

export function insertComposerText(text: string): void {
  window.dispatchEvent(new CustomEvent<string>(INSERT_COMPOSER_TEXT_EVENT, { detail: text }));
}

/** The text an insert event carries, or null for any other event. */
export function insertedText(event: Event): string | null {
  return event instanceof CustomEvent && typeof event.detail === "string" ? event.detail : null;
}
