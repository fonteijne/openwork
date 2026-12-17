import type { ChatStatus } from "~/backend/types";
import { copy } from "~/copy";
import { cn } from "~/lib/cn";

/**
 * The design system's SessionStatus (design-system/components/SessionStatus): the 15px glyph that replaces the
 * chat icon in front of a session in the sidebar and the window tabs. Each state has its own shape, never colour
 * alone: a quiet bubble (idle), a spinning arc (running), a ! in a circle (waiting), a check in a circle (an
 * unread completion, "ready") and a triangle (error). The word is the accessible name and the tooltip.
 */
export type SessionGlyph = "idle" | "running" | "waiting" | "ready" | "error";

/** Priority when several apply: error > waiting > running > ready > idle. */
export function sessionGlyph(status: ChatStatus, unreadDone: boolean): SessionGlyph {
  if (status === "failed") return "error";
  if (status === "waiting") return "waiting";
  if (status === "running") return "running";
  return unreadDone ? "ready" : "idle";
}

export function sessionGlyphWord(glyph: SessionGlyph): string | null {
  return glyph === "idle" ? null : copy.ui2.shell.status[glyph];
}

export function SessionStatusIcon(props: { status: SessionGlyph; selected?: boolean; className?: string }) {
  const word = sessionGlyphWord(props.status);
  const common = cn("size-[15px] shrink-0", props.className);
  const a11y = word ? { role: "img" as const, "aria-label": word } : { "aria-hidden": true as const };
  switch (props.status) {
    case "running":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.1} strokeLinecap="round" strokeLinejoin="round" className={cn(common, "text-accent")} {...a11y}>
          <title>{word}</title>
          <path className="bw-spin" d="M21 12a9 9 0 1 1-6.22-8.56" />
        </svg>
      );
    case "waiting":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={cn(common, "text-waiting")} {...a11y}>
          <title>{word}</title>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 8v4.2" />
          <circle cx="12" cy="16.2" r="0.6" fill="currentColor" />
        </svg>
      );
    case "ready":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={cn(common, "text-done")} {...a11y}>
          <title>{word}</title>
          <circle cx="12" cy="12" r="9" />
          <path d="m8.8 12.2 2.2 2.2 4.4-4.4" />
        </svg>
      );
    case "error":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={cn(common, "text-danger")} {...a11y}>
          <title>{word}</title>
          <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
          <path d="M12 9v4M12 17h.01" />
        </svg>
      );
    default:
      // Idle shows zero status noise: the quiet bubble in the surrounding ink, blue on the selected tab.
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" className={cn(common, props.selected && "text-accent")} aria-hidden="true">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
      );
  }
}
