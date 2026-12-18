import { memo, type ReactNode } from "react";
import { CircleAlert, GitFork, Repeat, Undo2 } from "lucide-react";

import { useBackend } from "~/backend/context";
import type { ChatError, Message, MessagePart, Model, ToolPart } from "~/backend/types";
import { ProseHtml } from "~/components/prose-html";
import { Button } from "~/components/ui/button";
import { Disclosure } from "~/components/ui/disclosure";
import { reportFailure } from "~/components/ui/failure";
import { Tooltip } from "~/components/ui/tooltip";
import { copy } from "~/copy";
import { cn } from "~/lib/cn";
import { errorText } from "~/lib/errors";
import { projectRelativePath } from "~/lib/file-links";
import { formatDuration } from "~/lib/format";
import { closeOpenMarkdown, renderMarkdown } from "~/lib/markdown";
import { href } from "~/lib/router";
import { describeTool, isFailedStep, isStoppedTurn, isTurnStep, stepFixKind, unresolvedFailures } from "~/lib/tools";

import { DocumentCard } from "./document-panel";
import { useOpenLink } from "./file-link";
import { deliveredDocuments, sessionSources, type SessionSource } from "./session-model";
import { DiffCard, editOf, latestPlan, PlanCard, SubagentCard } from "./tool-cards";
import { CopyButton, TurnFooter } from "./turn-result";
import { RawDetails, StepLabel, StreamingTrace, ThinkingLine, WorkedTrace, type Step } from "./worked-trace";

export { ThinkingLine };

const t = copy.chat.turn;

/**
 * A reply's Markdown in the design system's assistant prose (`bw-prose-lg`): 16px/1.7 at 400, the same size
 * while it streams and after, so nothing jumps at the end (V3-13). While it streams, a blue cursor follows the
 * last words.
 */
export const Prose = memo(function Prose(props: { text: string; streaming?: boolean; cursor?: boolean }) {
  const openLink = useOpenLink();
  const html = renderMarkdown(props.streaming ? closeOpenMarkdown(props.text) : props.text);
  // Links to Markdown files in the project open in the side panel, web links in the browser.
  return <ProseHtml className={cn("bw-prose-lg", props.cursor && "bw-streaming")} html={html} onLink={openLink} copyCode={!props.streaming} />;
});

function isStep(part: MessagePart): part is Step {
  return isTurnStep(part);
}

/** A run of steps between two texts of a reply, with the messages it came from (for its sources). */
type Segment = { kind: "steps"; key: string; steps: Step[]; messages: Message[] } | { kind: "text"; key: string; text: string };

/** The reply in the order it happened: runs of steps and the texts between them (a Worked line may repeat mid-turn). */
function segmentsOf(messages: readonly Message[]): Segment[] {
  const out: Segment[] = [];
  for (const message of messages) {
    for (const part of message.parts) {
      if (isStep(part)) {
        const last = out.at(-1);
        if (last?.kind !== "steps") {
          out.push({ kind: "steps", key: part.id, steps: [part], messages: [{ ...message, parts: [part] }] });
          continue;
        }
        last.steps.push(part);
        const from = last.messages.at(-1);
        if (from?.id === message.id) from.parts.push(part);
        else last.messages.push({ ...message, parts: [part] });
      } else if (part.type === "text" && part.text) {
        out.push({ kind: "text", key: part.id, text: part.text });
      }
    }
  }
  return out;
}

/** From the first step's start (or the turn's, for the first run) to the last step's end. */
function runDuration(steps: readonly Step[], from: number | null): string | null {
  const start = from ?? steps.find((step) => step.startedAt)?.startedAt ?? null;
  const end = steps.reduce<number | null>((latest, step) => (step.endedAt && (!latest || step.endedAt > latest) ? step.endedAt : latest), null);
  return start && end && end - start >= 1000 ? formatDuration(end - start) : null;
}

/**
 * An inline error part (design-system/components/ToolError), with the plain sentence first and the
 * technical details under it (V3-3): a red tint, the alert icon, what happened and the next step.
 */
function ErrorPart(props: { title: ReactNode; children?: ReactNode; action?: ReactNode; details?: ReactNode; role?: "alert"; testId: string }) {
  return (
    <div className="flex gap-2.5 rounded-[12px] border border-danger-line bg-error-bg px-3.5 py-3" role={props.role} data-testid={props.testId}>
      <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-danger" strokeWidth={1.9} />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="text-[13px] leading-normal font-semibold text-ink">{props.title}</p>
        {props.children ? <p className="text-[12.5px] leading-normal text-ink-muted">{props.children}</p> : null}
        {props.details}
      </div>
      {props.action ? <div className="shrink-0 self-start">{props.action}</div> : null}
    </div>
  );
}

/** A failed step the agent did not redo: inline, with its fix; the engine's words under "Technical details" (T2). */
function FailedStep(props: { step: ToolPart; service: string | null }) {
  const kind = stepFixKind(props.step);
  const fix = kind === "signIn" ? copy.chat.stepFix.signIn(props.service) : kind ? copy.chat.stepFix[kind] : null;
  return (
    <ErrorPart
      testId="turn-failed-step"
      title={
        <>
          <StepLabel step={props.step} />
          <span className="font-semibold text-danger"> · {t.failed}</span>
        </>
      }
      details={
        <Disclosure size="sm" label={t.technicalDetails} className="-ms-1 mt-1">
          <RawDetails step={props.step} />
        </Disclosure>
      }
    >
      {fix}
    </ErrorPart>
  );
}

export type TurnActions = {
  /** The models this project can use, for "Try another model". */
  models: readonly Model[];
  /** The fix for a failed turn: a key link opens settings, "Retry" runs the turn again (revert + send). */
  onErrorAction: (kind: ChatError["kind"], turnId: string) => void;
  /** After a stop: "Continue". */
  onContinue: () => void;
  onRerun: (turnId: string, model: string) => void;
  /** Opens a project-relative document in the panel next to the answer. */
  onOpenFile: (path: string) => void;
  /** Undo on a change (V3-9): the session from the message with the change on, after the person says yes. */
  onUndoFrom: (messageId: string) => void;
  /** The project's folder: delivered paths are shown relative to it. */
  projectPath: string;
  chatId: string;
};

/** The turn's failure, inline with its fix (T2, C6); never a routing name (C3). */
function TurnError(props: { error: ChatError; projectId: string; turnId: string; onAction: TurnActions["onErrorAction"] }) {
  const { kind } = props.error;
  const entry = copy.errors.chat[kind];
  // The key and its budget live in the project's "Access" group (brief §6).
  const settingsLink = kind === "key_missing" || kind === "key_rejected" || kind === "budget_exceeded" ? href({ name: "project-settings", projectId: props.projectId, group: "toegang" }) : null;
  const button = "inline-flex h-7 items-center rounded-full border border-control-line bg-control px-3 text-label text-ink shadow-control transition-colors duration-150 hover:border-control-line-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
  return (
    <ErrorPart
      role="alert"
      testId="turn-error"
      title={entry.text}
      action={
        settingsLink ? (
          <a href={settingsLink} className={button}>
            {entry.action}
          </a>
        ) : (
          <button type="button" className={button} onClick={() => props.onAction(kind, props.turnId)}>
            {entry.action}
          </button>
        )
      }
      details={
        props.error.detail ? (
          <Disclosure size="sm" label={t.technicalDetails} className="-ms-1 mt-1">
            <pre className="max-h-48 overflow-auto rounded-[9px] bg-code p-2.5 font-mono text-[11px] break-all whitespace-pre-wrap text-ink">{props.error.detail}</pre>
          </Disclosure>
        ) : null
      }
    />
  );
}

/**
 * One reply (design-system/components/AssistantMessage, WorkedTrace, StreamingTrace). In the order it
 * happened: each run of steps is a Worked line (live: the steps on a blue rule), the texts between them are
 * prose straight on the canvas. A failed step the agent did not redo stays inline with its fix; a stop by the
 * person ends with "Continue" (C5). Then what the turn delivered, and one footer "Copy · 14:04".
 */
export const AssistantTurn = memo(function AssistantTurn(props: {
  messages: Message[];
  live: boolean;
  /** The agent is writing now (not waiting for a decision): the stream cursor shows. */
  writing?: boolean;
  /** The person pressed Stop on this turn in this session. */
  stopped?: boolean;
  projectId: string;
  actions: TurnActions;
  /** The document open in the panel now: its card and its source chip say so. */
  openedFile?: string | null;
}) {
  const backend = useBackend();
  const segments = segmentsOf(props.messages);
  const steps = segments.flatMap((segment) => (segment.kind === "steps" ? segment.steps : []));
  /** The message each part is in: Undo on a change goes back to before its message (the engine undoes per message). */
  const messageOf = new Map(props.messages.flatMap((message) => message.parts.map((part): [string, string] => [part.id, message.id])));
  const texts = segments.flatMap((segment) => (segment.kind === "text" ? [segment.text] : []));
  const error = props.messages.find((message) => message.error)?.error ?? null;
  const first = props.messages[0];
  const last = props.messages.at(-1);
  const turnId = first?.id ?? "";
  const answer = texts.join("\n\n");
  const model = [...props.messages].reverse().find((message) => message.model)?.model ?? null;
  const openedFile = props.openedFile ?? null;

  // The agent's task list stands after the first Worked line (or first, before any step): only when it made one.
  const plan = latestPlan(props.messages);
  const planCard = plan ? <PlanCard key="plan" items={plan} /> : null;
  const firstSteps = segments.findIndex((segment) => segment.kind === "steps");

  const openSource = (source: SessionSource) => {
    if (source.kind === "file") props.actions.onOpenFile(source.path);
    else if (source.kind === "web") void backend.desktop.openUrl(source.url).catch((failure: unknown) => reportFailure(errorText(failure)));
  };

  let body: ReactNode[];
  if (props.live) {
    body = segments.flatMap((segment, index) => [
      segment.kind === "steps" ? (
        <StreamingTrace key={segment.key} steps={segment.steps} projectId={props.projectId} />
      ) : (
        <Prose key={segment.key} text={segment.text} streaming cursor={Boolean(props.writing) && index === segments.length - 1} />
      ),
      index === firstSteps ? planCard : null,
    ]);
    if (!segments.length) body.push(<ThinkingLine key="thinking" />);
    if (firstSteps < 0 && planCard) body.unshift(planCard);
  } else {
    // A failed change the agent redid with success stays in the log as ↻, not as the outcome (T2).
    const unresolved = new Set(unresolvedFailures(steps).map((step) => step.id));
    const retried = new Set(steps.flatMap((step) => (step.type === "tool" && isFailedStep(step) && !unresolved.has(step.id) ? [step.id] : [])));
    const service = steps.flatMap((step) => (step.type === "tool" ? [describeTool(step).service] : [])).find((name) => name !== null) ?? null;
    let firstRun = true;
    body = segments.map((segment, index) => {
      if (segment.kind === "text") return <Prose key={segment.key} text={segment.text} />;
      const sources = sessionSources(segment.messages, props.actions.projectPath);
      const duration = runDuration(segment.steps, firstRun ? (first?.createdAt ?? null) : null);
      const summary = firstRun ? t.worked(duration, segment.steps.length, sources.length) : t.workedMore(duration, segment.steps.length, sources.length);
      firstRun = false;
      const failures = segment.steps.flatMap((step) => (step.type === "tool" && unresolved.has(step.id) ? [step] : []));
      // What the run changed and the subagents it started stand under its Worked line, as cards.
      const edits = segment.steps.flatMap((step) => {
        const change = step.type === "tool" ? editOf(step) : null;
        return change && step.type === "tool" ? [{ id: step.id, ...change }] : [];
      });
      const subagents = segment.steps.flatMap((step) => (step.type === "tool" && describeTool(step).kind === "subtask" ? [step] : []));
      return (
        <div key={segment.key} className="flex flex-col gap-3">
          <WorkedTrace
            summary={summary}
            steps={segment.steps}
            retried={retried}
            sources={sources}
            projectId={props.projectId}
            openedFile={openedFile}
            onOpenSource={openSource}
            testId="turn-steps"
          />
          {failures.map((step) => (
            <FailedStep key={step.id} step={step} service={service} />
          ))}
          {index === firstSteps ? planCard : null}
          {edits.map((change) => (
            <DiffCard
              key={change.id}
              path={change.path}
              before={change.before}
              after={change.after}
              onView={() => props.actions.onOpenFile(projectRelativePath(change.path, props.actions.projectPath) ?? change.path)}
              onUndo={props.live ? undefined : () => {
                const messageId = messageOf.get(change.id);
                if (messageId) props.actions.onUndoFrom(messageId);
              }}
            />
          ))}
          {subagents.length ? (
            <div className="flex flex-col gap-2">
              {subagents.length > 1 ? <span className="text-[11px] font-semibold tracking-[0.025em] text-ink-kicker uppercase">{copy.chat.cards.subagents(subagents.length)}</span> : null}
              {subagents.map((step) => (
                <SubagentCard key={step.id} step={step} projectId={props.projectId} label={describeTool(step).object ?? describeTool(step).verb} />
              ))}
            </div>
          ) : null}
        </div>
      );
    });
    if (firstSteps < 0 && planCard) body.unshift(planCard);
    if (props.stopped || isStoppedTurn(props.messages)) {
      body.push(
        <div key="stopped" className="flex flex-wrap items-center gap-2">
          <span className="text-label text-ink-muted">{t.stoppedByYou}</span>
          <Button variant="secondary" size="sm" onClick={props.actions.onContinue} data-testid="turn-continue">
            {t.continue}
          </Button>
        </div>,
      );
    }
  }

  const delivered = props.live ? [] : deliveredDocuments(props.messages, props.actions.projectPath);
  const showFooter = !props.live && Boolean(answer || props.actions.models.length);

  return (
    <article className="flex flex-col gap-5" aria-label={t.label} data-role="assistant">
      {body}
      {error ? <TurnError error={error} projectId={props.projectId} turnId={turnId} onAction={props.actions.onErrorAction} /> : null}
      {delivered.length ? (
        <div className="flex flex-col gap-2.5" data-testid="turn-delivered" aria-label={copy.ui2.session.document.delivered} role="group">
          {delivered.map((path) => (
            <DocumentCard key={path} projectId={props.projectId} chatId={props.actions.chatId} path={path} opened={openedFile === path} onOpen={() => props.actions.onOpenFile(path)} />
          ))}
        </div>
      ) : null}
      {showFooter ? (
        <TurnFooter answer={answer} at={last?.completedAt ?? last?.createdAt ?? null} models={props.actions.models} currentModel={model} onRerun={(chosen) => props.actions.onRerun(turnId, chosen)} />
      ) : null}
    </article>
  );
});

/** A file you attached, as a pill on your message (design-system/components/FileChip). */
function FileChip(props: { name: string }) {
  return <span className="inline-flex max-w-full items-center rounded-full border border-user-rule bg-canvas px-2.5 py-1 text-caption font-semibold text-ink">{props.name}</span>;
}

/**
 * Your message (design-system/components/UserPrompt): a flat warm block that sticks to the top of the scroll
 * area while its reply is read, with its lift shadow only while stuck (`data-stuck`, set by the session view).
 * No avatar and no "You". Copy, continue in a copy, undo and routine sit in a small toolbar on its lower edge,
 * on hover.
 */
export const UserMessage = memo(function UserMessage(props: { message: Message; pending: boolean; optimistic?: boolean; onFork?: () => void; onRevert?: () => void; onRoutine?: () => void }) {
  const text = props.message.parts.map((part) => (part.type === "text" ? part.text : "")).join("");
  const files = props.message.parts.filter((part): part is Extract<MessagePart, { type: "file" }> => part.type === "file");
  return (
    <div
      className={cn(
        "group/user sticky top-2.5 z-[6] flex flex-col gap-2 rounded-card border border-user-rule bg-subtle px-[18px] py-[15px] transition-shadow duration-[180ms] data-[stuck]:shadow-stuck",
        props.pending && "opacity-70",
      )}
      data-role="user"
    >
      <p className="text-prompt break-words whitespace-pre-wrap text-ink">{text}</p>
      {files.length ? (
        <div className="flex flex-wrap gap-1.5">
          {files.map((file) => (
            <FileChip key={file.id} name={file.filename} />
          ))}
        </div>
      ) : null}
      {!props.optimistic ? (
        <div
          role="group"
          aria-label={copy.chat.message.actions}
          className="absolute end-3 -bottom-3.5 flex items-center gap-0.5 rounded-[9px] border border-line bg-popover p-0.5 opacity-0 shadow-popover transition-opacity duration-100 group-hover/user:opacity-100 focus-within:opacity-100 pointer-coarse:opacity-100"
        >
          <CopyButton text={text} />
          {props.onFork ? (
            <Tooltip label={copy.chat.forkFromHere}>
              <Button variant="quiet" size="icon-sm" aria-label={copy.chat.forkFromHere} onClick={props.onFork}>
                <GitFork />
              </Button>
            </Tooltip>
          ) : null}
          {props.onRevert ? (
            <Tooltip label={copy.chat.revertToHere}>
              <Button variant="quiet" size="icon-sm" aria-label={copy.chat.revertToHere} onClick={props.onRevert}>
                <Undo2 />
              </Button>
            </Tooltip>
          ) : null}
          {props.onRoutine && text.trim() ? (
            <Tooltip label={copy.chat.message.routineFromHere}>
              <Button variant="quiet" size="icon-sm" aria-label={copy.chat.message.routineFromHere} onClick={props.onRoutine}>
                <Repeat />
              </Button>
            </Tooltip>
          ) : null}
        </div>
      ) : null}
    </div>
  );
});
