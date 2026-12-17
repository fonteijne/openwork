import { useState, type ReactNode } from "react";
import { Collapsible } from "@base-ui/react/collapsible";
import { BookOpen, ChevronRight, Code, FileText, Globe, Search } from "lucide-react";

import type { ReasoningPart, ToolPart } from "~/backend/types";
import { copy } from "~/copy";
import { cn } from "~/lib/cn";
import { formatDuration } from "~/lib/format";
import { href } from "~/lib/router";
import { describeTool, isDeclinedStep, isFailedStep, isStoppedStep, toolSentence } from "~/lib/tools";

import type { SessionSource } from "./session-model";

export type Step = ToolPart | ReasoningPart;

const t = copy.chat.turn;

/** A step that reached its end, whichever way. */
export function stepDone(step: Step): boolean {
  return step.type === "reasoning" ? step.endedAt !== null : step.status === "completed" || step.status === "error";
}

function stepDuration(step: Step): string | null {
  return step.startedAt && step.endedAt && step.endedAt - step.startedAt >= 1000 ? formatDuration(step.endedAt - step.startedAt) : null;
}

/** The raw input and output of a step: the technical details under the plain sentence (V3-3). */
export function RawDetails(props: { step: ToolPart }) {
  return (
    <div className="flex flex-col gap-2 rounded-[9px] bg-code p-2.5 text-caption">
      <div>
        <p className="mb-1 font-semibold text-ink-muted">{copy.chat.input}</p>
        <pre className="max-h-48 overflow-auto font-mono text-[11px] break-all whitespace-pre-wrap text-ink">{JSON.stringify(props.step.input, null, 2)}</pre>
      </div>
      {props.step.output || props.step.error ? (
        <div>
          <p className="mb-1 font-semibold text-ink-muted">{copy.chat.output}</p>
          <pre className="max-h-48 overflow-auto font-mono text-[11px] break-all whitespace-pre-wrap text-ink">{props.step.error ?? props.step.output}</pre>
        </div>
      ) : null}
    </div>
  );
}

/** "Read · prijslijst.md": the verb in ink, the object after a middot, in mono when it is a file or command (C4). */
export function StepLabel(props: { step: ToolPart; className?: string }) {
  const label = describeTool(props.step);
  return (
    <span className={props.className}>
      <strong className="font-semibold text-ink">{label.verb}</strong>
      {label.object ? (
        <>
          {" · "}
          {label.code ? <code className="rounded-[5px] bg-code px-1 py-px font-mono text-[11.5px] text-ink">{label.object}</code> : label.object}
        </>
      ) : null}
    </span>
  );
}

/** One row of the log: glyph, the sentence, its duration; the raw call behind a toggle. */
function LogRow(props: { step: Step; projectId: string; retried: boolean }) {
  const [open, setOpen] = useState(false);
  const { step } = props;
  const duration = stepDuration(step);

  if (step.type === "reasoning") {
    return (
      <li className="flex flex-col">
        <div className="grid grid-cols-[16px_minmax(0,1fr)_auto] items-baseline gap-2">
          <span aria-hidden="true" className="text-center text-micro text-ink-kicker">
            ✓
          </span>
          {step.text ? (
            <button type="button" className="flex min-w-0 items-baseline gap-1 text-start hover:text-ink" onClick={() => setOpen((value) => !value)} aria-expanded={open}>
              <strong className="font-semibold text-ink">{copy.chat.thought}</strong>
              <ChevronRight aria-hidden="true" className={cn("size-3 shrink-0 self-center transition-transform duration-150", open && "rotate-90")} />
            </button>
          ) : (
            <strong className="font-semibold text-ink">{copy.chat.thought}</strong>
          )}
          {duration ? <span className="text-micro whitespace-nowrap text-ink-muted tabular-nums">{duration}</span> : <span />}
        </div>
        {open && step.text ? <p className="mt-1 mb-1 ms-6 border-s border-trace-rule ps-3 italic">{step.text}</p> : null}
      </li>
    );
  }

  const failed = isFailedStep(step);
  // Stopped and declined are the person's own decisions: neutral ink and a word, no red (C5).
  const ended = isStoppedStep(step) ? t.stopped : isDeclinedStep(step) ? t.declined : null;
  const state = ended ? null : failed ? (props.retried ? "retried" : "failed") : "done";
  const hasDetails = Object.keys(step.input).length > 0 || Boolean(step.output) || Boolean(step.error);

  return (
    <li className="group/row flex flex-col">
      <div className="grid grid-cols-[16px_minmax(0,1fr)_auto] items-baseline gap-2">
        <span aria-hidden="true" className={cn("text-center text-micro", state === "failed" ? "text-danger" : state === "retried" ? "font-semibold text-retry" : "text-ink-kicker")}>
          {state === "failed" ? "✕" : state === "retried" ? "↻" : state === "done" ? "✓" : "–"}
        </span>
        <span className="min-w-0">
          <StepLabel step={step} />
          {ended ? <span> · {ended}</span> : null}
          {state === "failed" ? <span className="text-danger"> · {t.failed}</span> : null}
          {state === "retried" ? <span className="font-semibold text-retry"> · {t.retriedStep}</span> : null}
          {step.childChatId ? (
            <>
              {" · "}
              <a href={href({ name: "project", projectId: props.projectId, chatId: step.childChatId })} className="font-semibold text-accent underline-offset-2 hover:underline">
                {copy.chat.openSubtask}
              </a>
            </>
          ) : null}
        </span>
        <span className="flex items-center gap-1">
          {duration ? <span className="text-micro whitespace-nowrap text-ink-muted tabular-nums">{duration}</span> : null}
          {hasDetails ? (
            <button
              type="button"
              onClick={() => setOpen((value) => !value)}
              aria-expanded={open}
              aria-label={`${copy.chat.technicalDetails}: ${toolSentence(step)}`}
              className={cn(
                "flex size-5 items-center justify-center self-center rounded-[5px] text-ink-kicker opacity-0 transition-opacity duration-100 hover:bg-field hover:text-ink focus-visible:opacity-100 group-hover/row:opacity-100 pointer-coarse:opacity-100",
                (failed || open) && "opacity-100",
              )}
            >
              <Code className="size-3" />
            </button>
          ) : null}
        </span>
      </div>
      {open ? (
        <div className="mt-1.5 mb-1 ms-6">
          <RawDetails step={step} />
        </div>
      ) : null}
    </li>
  );
}

const SOURCE_ICONS = { file: FileText, web: Globe, websearch: Search, brain: BookOpen } as const;

function baseName(path: string): string {
  return path.split("/").filter(Boolean).at(-1) ?? path;
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/** What a source chip says: its name and a short locator after a middot (design-system/components/SourceChip). */
function sourceText(source: SessionSource): { label: string; meta: string | null } {
  switch (source.kind) {
    case "file":
      return { label: baseName(source.path), meta: source.changed ? t.sourceChanged : null };
    case "web":
      return { label: source.title ?? hostOf(source.url), meta: source.title ? hostOf(source.url) : null };
    case "websearch":
      return { label: `“${source.query}”`, meta: copy.ui2.session.sources.webSearch };
    case "brain":
      return { label: baseName(source.note), meta: source.brain ?? copy.brain.personalName };
  }
}

/** A 26px chip for a source the agent used; a file opens beside the reply, a web page in the browser. */
function SourceChip(props: { source: SessionSource; active: boolean; onOpen: ((source: SessionSource) => void) | null }) {
  const Icon = SOURCE_ICONS[props.source.kind];
  const { label, meta } = sourceText(props.source);
  const body = (
    <>
      <Icon aria-hidden="true" className="size-3.5 shrink-0 text-ink-muted transition-colors duration-150 group-hover/source:text-accent" />
      <span className="min-w-0 truncate">{label}</span>
      {meta ? <span className="shrink-0 font-medium text-ink-muted">· {meta}</span> : null}
    </>
  );
  const shape = "group/source inline-flex h-[26px] max-w-full items-center gap-1.5 rounded-[7px] border px-[9px] text-[11.5px] font-semibold";
  if (!props.onOpen) return <span className={cn(shape, "border-control-line bg-canvas text-ink")}>{body}</span>;
  const onOpen = props.onOpen;
  return (
    <button
      type="button"
      onClick={() => onOpen(props.source)}
      aria-pressed={props.active}
      className={cn(
        shape,
        "transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        props.active ? "border-hover-line bg-accent-soft text-accent [&_svg]:text-accent" : "border-control-line bg-canvas text-ink hover:border-hover-line hover:bg-source-hover hover:text-accent",
      )}
    >
      {body}
    </button>
  );
}

function SourceList(props: { sources: readonly SessionSource[]; openedFile: string | null; onOpen: (source: SessionSource) => void }) {
  return (
    <div className="mt-1.5 flex flex-col gap-1.5 border-t border-hairline pt-[9px]">
      <span className="text-[10.5px] font-bold tracking-[0.03em] text-ink-muted uppercase">{t.sources}</span>
      <div className="flex flex-wrap gap-1.5">
        {props.sources.map((source) => (
          <SourceChip
            key={source.key}
            source={source}
            active={source.kind === "file" && source.path === props.openedFile}
            onOpen={source.kind === "file" || source.kind === "web" ? props.onOpen : null}
          />
        ))}
      </div>
    </div>
  );
}

/**
 * The collapsible "Worked" line behind a reply (design-system/components/WorkedTrace): the summary
 * "Worked · 42s · 3 steps · 2 sources" is all that shows; open, it is a de-boxed log on a 2px rule with
 * a glyph per step (✓ done, ✕ failed, ↻ redone) and the sources as chips under it.
 */
export function WorkedTrace(props: {
  summary: ReactNode;
  steps: readonly Step[];
  /** Failed steps the agent redid with success: shown as ↻. */
  retried: ReadonlySet<string>;
  sources: readonly SessionSource[];
  projectId: string;
  openedFile: string | null;
  onOpenSource: (source: SessionSource) => void;
  /** Beside the summary: "Continue" after a stop. */
  trailing?: ReactNode;
  testId?: string;
}) {
  return (
    <Collapsible.Root className="flex min-w-0 flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <Collapsible.Trigger
          data-testid={props.testId}
          className="group -ms-2 inline-flex h-7 min-w-0 max-w-full items-center gap-[7px] rounded-full px-2 text-label text-ink-muted tabular-nums transition-colors duration-150 hover:bg-field hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring data-[panel-open]:text-ink pointer-coarse:min-h-11"
        >
          <ChevronRight aria-hidden="true" className="size-3.5 shrink-0 transition-transform duration-[180ms] group-data-[panel-open]:rotate-90" />
          <span className="min-w-0 truncate">{props.summary}</span>
        </Collapsible.Trigger>
        {props.trailing}
      </div>
      <Collapsible.Panel className="h-[var(--collapsible-panel-height)] overflow-hidden transition-[height] duration-150 ease-panel data-[starting-style]:h-0 data-[ending-style]:h-0">
        <div className="ms-1.5 flex flex-col gap-2 rounded-e-[10px] border-s-2 border-trace-rule bg-trace px-3.5 py-[11px] text-[12.5px] leading-normal text-ink-muted">
          {props.steps.length ? (
            <ul className="flex max-h-[var(--bw-worked-max-h)] flex-col gap-1.5 overflow-y-auto pe-1">
              {props.steps.map((step) => (
                <LogRow key={step.id} step={step} projectId={props.projectId} retried={props.retried.has(step.id)} />
              ))}
            </ul>
          ) : null}
          {props.sources.length ? <SourceList sources={props.sources} openedFile={props.openedFile} onOpen={props.onOpenSource} /> : null}
        </div>
      </Collapsible.Panel>
    </Collapsible.Root>
  );
}

/** How many finished steps of a live run stay in view above the running one; the rest is one line. */
const LIVE_DONE_SHOWN = 3;

/**
 * The live state of a running reply (design-system/components/StreamingTrace): the steps of this run on a
 * blue rule, finished ones with ✓, the running one with a pulsing blue dot in bold ink. A long run keeps
 * its last few finished steps in view and counts the rest.
 */
export function StreamingTrace(props: { steps: readonly Step[]; projectId: string }) {
  const done = props.steps.filter(stepDone);
  const running = props.steps.filter((step) => !stepDone(step));
  const hidden = Math.max(0, done.length - LIVE_DONE_SHOWN);
  const label = (step: Step) => (step.type === "reasoning" ? <strong className="font-semibold">{step.endedAt === null ? copy.chat.thinking : copy.chat.thought}</strong> : <StepLabel step={step} />);
  return (
    <ul className="flex flex-col gap-[5px] rounded-e-[9px] border-s-2 border-trace-live bg-trace px-3 py-2 text-[12.5px] text-ink-muted" data-testid="turn-live">
      {hidden ? (
        <li className="flex items-center gap-2">
          <span aria-hidden="true" className="w-3 text-center text-micro text-ink-kicker">
            ✓
          </span>
          {t.stepsDone(hidden)}
        </li>
      ) : null}
      {done.slice(hidden).map((step) => (
        <li key={step.id} className="flex min-w-0 items-center gap-2">
          <span aria-hidden="true" className={cn("w-3 shrink-0 text-center text-micro", step.type === "tool" && isFailedStep(step) ? "text-danger" : "text-ink-kicker")}>
            {step.type === "tool" && isFailedStep(step) ? "✕" : "✓"}
          </span>
          <span className="min-w-0 truncate">{label(step)}</span>
        </li>
      ))}
      {running.map((step) => (
        <li key={step.id} className="flex min-w-0 items-center gap-2 font-semibold text-ink">
          <span className="flex w-3 shrink-0 justify-center">
            <span className="bw-pulse size-1.5 rounded-full bg-accent" />
          </span>
          <span className="min-w-0 truncate">{label(step)}</span>
        </li>
      ))}
    </ul>
  );
}

/** The one running row before the first step arrives. */
export function ThinkingLine() {
  return (
    <ul className="flex flex-col rounded-e-[9px] border-s-2 border-trace-live bg-trace px-3 py-2 text-[12.5px]">
      <li className="flex items-center gap-2 font-semibold text-ink">
        <span className="flex w-3 justify-center">
          <span className="bw-pulse size-1.5 rounded-full bg-accent" />
        </span>
        {copy.chat.thinking}
      </li>
    </ul>
  );
}
