import { useState } from "react";
import { Bot } from "lucide-react";

import type { Message, ToolPart } from "~/backend/types";
import { Button, TEXT_LINK } from "~/components/ui/button";
import { DoneBadge } from "~/components/ui/chip";
import { copy } from "~/copy";
import { cn } from "~/lib/cn";
import { formatDuration } from "~/lib/format";
import { href } from "~/lib/router";
import { fileName } from "~/lib/tools";

const t = copy.chat.cards;

// ---------------------------------------------------------------------------
// PlanCard: the agent's task list (design-system/components/PlanCard)
// ---------------------------------------------------------------------------

export type PlanItem = { text: string; state: "done" | "active" | "open" };

/** The agent's latest task list in these messages (the engine's `todowrite`), read defensively; null without one. */
export function latestPlan(messages: readonly Message[]): PlanItem[] | null {
  const parts = messages.flatMap((message) => message.parts).filter((part): part is ToolPart => part.type === "tool" && part.tool === "todowrite");
  const todos = parts.at(-1)?.input.todos;
  if (!Array.isArray(todos)) return null;
  const items = todos.flatMap((todo): PlanItem[] => {
    if (typeof todo !== "object" || todo === null) return [];
    const content: unknown = Reflect.get(todo, "content");
    const status: unknown = Reflect.get(todo, "status");
    if (typeof content !== "string" || !content.trim() || status === "cancelled") return [];
    return [{ text: content.trim(), state: status === "completed" ? "done" : status === "in_progress" ? "active" : "open" }];
  });
  return items.length ? items : null;
}

/**
 * The agent's task list as it stands (design-system/components/PlanCard): "n / m done", finished items receding
 * with a green check, the item it works on now in 600 ink with a blue-outlined box and a "Now" tag. Only when the
 * agent made a task list (ui-v3 V3-9).
 */
export function PlanCard(props: { items: readonly PlanItem[] }) {
  const done = props.items.filter((item) => item.state === "done").length;
  return (
    <div className="overflow-hidden rounded-card border border-line bg-canvas" data-testid="plan-card">
      <div className="flex items-center justify-between gap-2.5 border-b border-hairline bg-surface-subtle px-[15px] py-[11px]">
        <span className="text-[13px] font-bold text-ink">{t.plan}</span>
        <span className="text-label text-ink-muted tabular-nums">{t.planProgress(done, props.items.length)}</span>
      </div>
      <ul>
        {props.items.map((item, index) => (
          <li key={`${index}-${item.text}`} className="flex items-center gap-2.5 border-b border-hairline px-[15px] py-2.5 last:border-b-0">
            <span
              aria-hidden="true"
              className={cn(
                "flex size-[17px] shrink-0 items-center justify-center rounded-[5px] border-[1.5px] text-[11px] font-bold",
                item.state === "done" ? "border-done/28 bg-done/14 text-done" : "border-accent bg-canvas",
              )}
            >
              {item.state === "done" ? "✓" : null}
            </span>
            <span className="sr-only">{item.state === "done" ? t.planDone : item.state === "active" ? t.planNow : t.planOpen}</span>
            <span className={cn("min-w-0 flex-1 text-[13.5px]", item.state === "done" ? "font-medium text-ink-kicker opacity-72" : "font-semibold text-ink")}>{item.text}</span>
            {item.state === "active" ? <span className="shrink-0 rounded-tag border border-ink/10 bg-ink/6 px-[7px] py-0.5 text-[11px] font-semibold text-ink">{t.planNow}</span> : null}
          </li>
        ))}
      </ul>
    </div>
  );
}

// ---------------------------------------------------------------------------
// DiffCard: an applied edit (design-system/components/DiffCard)
// ---------------------------------------------------------------------------

type DiffLine = { kind: "ctx" | "del" | "add"; text: string };

const str = (input: Record<string, unknown>, ...keys: string[]) => {
  for (const key of keys) {
    const value = input[key];
    if (typeof value === "string") return value;
  }
  return null;
};

/** A finished edit with the text it replaced and the text it put in: shown as a diff after its Worked line. */
export function editOf(step: ToolPart): { path: string; before: string; after: string } | null {
  if (step.tool !== "edit" || step.status !== "completed") return null;
  const path = str(step.input, "filePath", "file_path", "path");
  const before = str(step.input, "oldString", "old_string");
  const after = str(step.input, "newString", "new_string");
  return path && before !== null && after !== null ? { path, before, after } : null;
}

/** The lines that changed between two texts: the shared lines at either end as one line of context, the rest as − and +. */
export function diffLines(before: string, after: string): DiffLine[] {
  const old = before.split("\n");
  const next = after.split("\n");
  let head = 0;
  while (head < old.length && head < next.length && old[head] === next[head]) head += 1;
  let tail = 0;
  while (tail < old.length - head && tail < next.length - head && old[old.length - 1 - tail] === next[next.length - 1 - tail]) tail += 1;
  const lines: DiffLine[] = [];
  if (head > 0) lines.push({ kind: "ctx", text: old[head - 1] ?? "" });
  for (const text of old.slice(head, old.length - tail)) lines.push({ kind: "del", text });
  for (const text of next.slice(head, next.length - tail)) lines.push({ kind: "add", text });
  if (tail > 0) lines.push({ kind: "ctx", text: old[old.length - tail] ?? "" });
  return lines;
}

/** How many lines a diff shows before "Show all lines". */
const DIFF_SHOWN = 14;

/**
 * An applied file edit (design-system/components/DiffCard): the file and +/− counts in the head, the changed
 * lines with their − and + prefix (colour is never the only signal) and a hanging indent, then View, which opens
 * the file beside the reply, and Undo. The edit is already applied; "Changed" in the head is its one name (C2). Undo is
 * there once the turn is done: it undoes the session from the change on (V3-9).
 */
export function DiffCard(props: { path: string; before: string; after: string; onView: () => void; onUndo?: () => void }) {
  const [all, setAll] = useState(false);
  const lines = diffLines(props.before, props.after);
  const adds = lines.filter((line) => line.kind === "add").length;
  const dels = lines.filter((line) => line.kind === "del").length;
  const shown = all ? lines : lines.slice(0, DIFF_SHOWN);
  return (
    <div className="overflow-hidden rounded-card border border-line bg-canvas" data-testid="diff-card">
      <div className="flex items-center justify-between gap-2.5 border-b border-hairline bg-surface-subtle px-3.5 py-[9px] text-label">
        <span className="min-w-0 truncate text-ink">
          {t.changed} <code className="font-mono text-[11.5px]">{fileName(props.path)}</code>
        </span>
        <span className="flex shrink-0 items-center gap-1.5 font-mono text-[11px] font-semibold">
          <span className="text-diff-add">+{adds}</span>
          <span className="text-diff-del">−{dels}</span>
        </span>
      </div>
      <div className="py-2.5 font-mono text-[12px] leading-[1.6]">
        {shown.map((line, index) => (
          <div
            key={index}
            className={cn("ps-[26px] pe-3.5 -indent-3 break-words whitespace-pre-wrap", line.kind === "del" ? "bg-diff-del-bg text-diff-del" : line.kind === "add" ? "bg-diff-add-bg text-diff-add" : "text-ink-muted")}
          >
            <span aria-hidden="true">{line.kind === "del" ? "− " : line.kind === "add" ? "+ " : "  "}</span>
            <span className="sr-only">{line.kind === "del" ? t.removed : line.kind === "add" ? t.added : ""}</span>
            {line.text || " "}
          </div>
        ))}
        {lines.length > DIFF_SHOWN && !all ? (
          <button type="button" onClick={() => setAll(true)} className={cn("ms-3.5 mt-1 font-sans text-label", TEXT_LINK)}>
            {t.showAllLines(lines.length - DIFF_SHOWN)}
          </button>
        ) : null}
      </div>
      <div className="flex items-center justify-end gap-2 border-t border-hairline bg-surface-subtle px-3.5 py-2.5">
        <Button variant="secondary" size="sm" onClick={props.onView}>
          {t.view}
        </Button>
        {props.onUndo ? (
          <Button variant="ghost" size="sm" onClick={props.onUndo} data-testid="diff-undo">
            {t.undo}
          </Button>
        ) : null}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// SubagentCard: one subagent's result (design-system/components/SubagentCard)
// ---------------------------------------------------------------------------

/**
 * A subagent the agent started (a `task` step), as a card: what it was asked, its outcome in one line and how
 * long it took, Done or the running dot, and Open for its own session. Outcomes, not its log.
 */
export function SubagentCard(props: { step: ToolPart; projectId: string; label: string }) {
  const { step } = props;
  const running = step.status === "running" || step.status === "pending";
  const outcome = (step.output ?? "").split("\n").find((line) => line.trim())?.trim() ?? null;
  const duration = step.startedAt && step.endedAt && step.endedAt - step.startedAt >= 1000 ? formatDuration(step.endedAt - step.startedAt) : null;
  const meta = [outcome, duration].filter(Boolean).join(" · ");
  return (
    <div className="flex items-center gap-3 rounded-card border border-line bg-canvas px-3.5 py-3" data-testid="subagent-card">
      <Bot aria-hidden="true" className="size-4 shrink-0 text-ink-muted" strokeWidth={1.8} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] font-semibold text-ink">{props.label}</p>
        {meta ? <p className="mt-0.5 truncate text-caption text-ink-muted">{meta}</p> : null}
      </div>
      {running ? (
        <span className="flex shrink-0 items-center gap-1.5 text-label text-accent">
          <span aria-hidden="true" className="bw-pulse size-1.5 rounded-full bg-accent" />
          {t.subagentRunning}
        </span>
      ) : step.status === "completed" ? (
        <DoneBadge className="text-label">{t.subagentDone}</DoneBadge>
      ) : null}
      {step.childChatId ? (
        <a href={href({ name: "project", projectId: props.projectId, chatId: step.childChatId })} className={cn("shrink-0 text-label", TEXT_LINK)}>
          {t.open}
        </a>
      ) : null}
    </div>
  );
}
