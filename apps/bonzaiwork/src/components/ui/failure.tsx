import { useSyncExternalStore } from "react";
import { CircleAlert, Lock, X } from "lucide-react";

import { copy } from "~/copy";
import { recordError } from "~/lib/recent-errors";

/**
 * A failure that has no place of its own on the screen (DESIGN.md T2, C6). A toast only confirms
 * (design-system Toast: "never errors"), so a failure stands at the top of the workspace in the colours of the
 * design system's ToolError, with its fix beside it, until it is closed, its fix is used or a newer one takes its
 * place. A failure that does have a place (a card, a form) says it there with `InlineError`.
 */
type Failure = {
  id: number;
  sentence: string;
  action?: { label: string; onClick: () => void };
  /** Something that cannot be done here (a lock, neutral ink; C5), not something that went wrong. */
  blocked: boolean;
  at: number;
};

let current: Failure | null = null;
let seq = 0;
const listeners = new Set<() => void>();
const emit = () => {
  for (const listener of listeners) listener();
};

/** Says that an action failed, with its fix when there is one. Callable outside React. */
export function reportFailure(sentence: string, options: { action?: { label: string; onClick: () => void }; blocked?: boolean } = {}): void {
  if (!options.blocked) recordError(`failure: ${sentence}`);
  seq += 1;
  current = { id: seq, sentence, action: options.action, blocked: options.blocked ?? false, at: Date.now() };
  emit();
}

/** Clears the notice: always, or (`olderThan`) only one that has stood that many ms, so a failure said on the way to a new page stays. */
export function clearFailure(olderThan = 0): void {
  if (!current || Date.now() - current.at < olderThan) return;
  current = null;
  emit();
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export function FailureNotice() {
  const failure = useSyncExternalStore(subscribe, () => current);
  if (!failure) return null;
  const Icon = failure.blocked ? Lock : CircleAlert;
  return (
    <div
      key={failure.id}
      role={failure.blocked ? "status" : "alert"}
      data-testid="failure-notice"
      className={
        failure.blocked
          ? "flex shrink-0 items-center gap-2.5 border-b border-hairline bg-surface-subtle py-1.5 ps-4 pe-2 text-label text-ink"
          : "flex shrink-0 items-center gap-2.5 border-b border-danger-line bg-error-bg py-1.5 ps-4 pe-2 text-label text-danger"
      }
    >
      <Icon aria-hidden="true" className={failure.blocked ? "size-3.5 shrink-0 text-ink-muted" : "size-3.5 shrink-0"} />
      <span className="min-w-0 flex-1">{failure.sentence}</span>
      {failure.action ? (
        <button
          type="button"
          className="h-7 shrink-0 rounded-full px-3 font-semibold underline-offset-2 hover:bg-danger-soft hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          onClick={() => {
            clearFailure();
            failure.action?.onClick();
          }}
        >
          {failure.action.label}
        </button>
      ) : null}
      <button
        type="button"
        aria-label={copy.common.close}
        className="flex size-7 shrink-0 items-center justify-center rounded-full text-ink-muted hover:bg-field hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        onClick={() => clearFailure()}
      >
        <X className="size-4" />
      </button>
    </div>
  );
}
