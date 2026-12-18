import { useState } from "react";
import { ArrowUp, ChevronDown, Pencil, Trash2 } from "lucide-react";

import type { ToolPart } from "~/backend/types";
import { TEXT_LINK } from "~/components/ui/button";
import { copy } from "~/copy";
import { cn } from "~/lib/cn";
import { href } from "~/lib/router";
import { describeTool } from "~/lib/tools";

import type { QueuedMessage } from "./queue";
import { StepLabel, stepDone, type Step } from "./worked-trace";

const t = copy.ui2.session.queue;

type Tab = "queue" | "steps" | "subagents";

/** A quiet 28px action that shows on the row's hover or focus. */
const ACTION =
  "inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[11.5px] font-semibold text-ink-muted transition-colors duration-150 hover:bg-canvas hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&_svg]:size-3.5";

function TrayTab(props: { tab: Tab; selected: boolean; running?: boolean; count?: number; onSelect: (tab: Tab) => void; children: string }) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={props.selected}
      onClick={() => props.onSelect(props.tab)}
      className="inline-flex items-center gap-[5px] rounded-full px-2.5 py-1 text-[11px] font-semibold text-ink-muted transition-colors duration-150 hover:bg-field hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring aria-selected:bg-shell aria-selected:text-ink"
    >
      {props.running ? <span aria-hidden="true" className="bw-pulse size-1.5 rounded-full bg-accent" /> : null}
      {props.children}
      {props.count ? <span className="tabular-nums">{props.count}</span> : null}
    </button>
  );
}

/**
 * The tray on top of the composer while the agent works (design-system/components/QueueTray): one tab bar for
 * Queue, Steps and Subagents, one tab open at a time. A queued message waits for the run to end; "Send now"
 * gives it to the agent at once, which takes it into the task it is doing. Hidden when nothing runs and the
 * queue is empty.
 */
export function QueueTray(props: {
  running: boolean;
  queue: readonly QueuedMessage[];
  /** The steps of the run now, oldest first. */
  steps: readonly Step[];
  projectId: string;
  onSendNow: (item: QueuedMessage) => void;
  onEdit: (item: QueuedMessage) => void;
  onRemove: (item: QueuedMessage) => void;
}) {
  const subagents = props.steps.flatMap((step) => (step.type === "tool" && describeTool(step).kind === "subtask" ? [step] : []));
  const [picked, setPicked] = useState<Tab | null>(null);
  const [collapsed, setCollapsed] = useState(false);
  if (!props.running && !props.queue.length) return null;
  // The queue first when something waits there, else what runs.
  const tab: Tab = picked ?? (props.queue.length ? "queue" : "steps");
  const select = (next: Tab) => {
    setPicked(next);
    setCollapsed(false);
  };

  return (
    <div className="bw-enter mx-4 -mb-3 rounded-t-input border border-b-0 border-line bg-surface-subtle px-3 pt-[9px] pb-[22px]" data-testid="queue-tray">
      <div className="flex items-center gap-1.5">
        <div role="tablist" aria-label={t.label} className="flex min-w-0 flex-1 flex-wrap items-center gap-1">
          <TrayTab tab="queue" selected={tab === "queue"} count={props.queue.length} onSelect={select}>
            {t.queue}
          </TrayTab>
          <TrayTab tab="steps" selected={tab === "steps"} running={props.running} onSelect={select}>
            {t.steps}
          </TrayTab>
          {subagents.length ? (
            <TrayTab tab="subagents" selected={tab === "subagents"} running={subagents.some((step) => !stepDone(step))} count={subagents.length} onSelect={select}>
              {t.subagents}
            </TrayTab>
          ) : null}
        </div>
        <button
          type="button"
          onClick={() => setCollapsed((value) => !value)}
          aria-expanded={!collapsed}
          aria-label={collapsed ? t.expand : t.collapse}
          className="flex size-6 shrink-0 items-center justify-center rounded-full text-ink-muted transition-colors duration-150 hover:bg-field hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ChevronDown className={cn("size-3.5 transition-transform duration-200 ease-spring", collapsed && "rotate-180")} />
        </button>
      </div>
      {collapsed ? null : (
        <div role="tabpanel" aria-label={t[tab]} className="mt-1.5 flex max-h-[164px] flex-col gap-[3px] overflow-y-auto">
          {tab === "queue" ? (
            props.queue.length ? (
              props.queue.map((item) => (
                <div key={item.id} className="group/q flex min-h-9 items-center gap-2 rounded-row py-[7px] ps-2.5 pe-2 transition-colors duration-150 hover:bg-field focus-within:bg-field" data-testid="queue-row">
                  <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-ink-muted transition-colors duration-150 group-hover/q:text-ink group-focus-within/q:text-ink">
                    {item.input.command ? `/${item.input.command} ` : ""}
                    {item.input.text}
                  </span>
                  <span className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity duration-150 group-hover/q:opacity-100 group-focus-within/q:opacity-100 pointer-coarse:opacity-100">
                    <button type="button" className={ACTION} onClick={() => props.onSendNow(item)} title={t.sendNowHint} disabled={!props.running}>
                      {t.sendNow}
                      <ArrowUp />
                    </button>
                    <button type="button" className={ACTION} onClick={() => props.onEdit(item)} aria-label={t.edit}>
                      <Pencil />
                    </button>
                    <button type="button" className={ACTION} onClick={() => props.onRemove(item)} aria-label={t.remove}>
                      <Trash2 />
                    </button>
                  </span>
                </div>
              ))
            ) : (
              <p className="px-2.5 py-2 text-caption text-ink-muted">{t.empty}</p>
            )
          ) : tab === "steps" ? (
            props.steps.length ? (
              props.steps.map((step) => (
                <div key={step.id} className={cn("flex items-center gap-2 rounded-row px-2.5 py-[7px] text-caption", stepDone(step) ? "text-ink-muted" : "bg-field font-semibold text-ink")}>
                  {stepDone(step) ? (
                    <span aria-hidden="true" className="w-3 text-center text-ink-kicker">
                      ✓
                    </span>
                  ) : (
                    <span className="flex w-3 justify-center">
                      <span className="bw-pulse size-1.5 rounded-full bg-accent" />
                    </span>
                  )}
                  <span className="min-w-0 truncate">{step.type === "reasoning" ? copy.chat.thinking : <StepLabel step={step} />}</span>
                </div>
              ))
            ) : (
              <p className="px-2.5 py-2 text-caption text-ink-muted">{t.noSteps}</p>
            )
          ) : (
            subagents.map((step: ToolPart) => (
              <div key={step.id} className={cn("flex items-center gap-2 rounded-row px-2.5 py-[7px] text-caption", stepDone(step) ? "text-ink-muted" : "bg-field font-semibold text-ink")}>
                {stepDone(step) ? (
                  <span aria-hidden="true" className="w-3 text-center text-ink-kicker">
                    ✓
                  </span>
                ) : (
                  <span className="flex w-3 justify-center">
                    <span className="bw-pulse size-1.5 rounded-full bg-accent" />
                  </span>
                )}
                <span className="min-w-0 flex-1 truncate">
                  <StepLabel step={step} />
                </span>
                {step.childChatId ? (
                  <a href={href({ name: "project", projectId: props.projectId, chatId: step.childChatId })} className={cn("shrink-0", TEXT_LINK)}>
                    {t.open}
                  </a>
                ) : null}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
