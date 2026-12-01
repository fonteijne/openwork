import { useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowUpRight, Check, Circle, CircleDot, FileText, FolderOpen, Play, RotateCcw, X } from "lucide-react";

import { useBackend } from "~/backend/context";
import { keys, useWorkflows } from "~/backend/queries";
import type { Project, Workflow, WorkflowStage } from "~/backend/types";
import { PromptDialog } from "~/components/prompt-dialog";
import { Button } from "~/components/ui/button";
import { Locked, MetaLine, type MetaPart } from "~/components/ui/misc";
import { toast } from "~/components/ui/toast";
import { Tooltip } from "~/components/ui/tooltip";
import { copy } from "~/copy";
import { cn } from "~/lib/cn";
import { errorText } from "~/lib/errors";

import { deliverableOf, stageName } from "../brain/model";
import { useStartChat } from "../brain/start-chat";
import { useOpenProjectFile } from "../chat/file-link";

/**
 * Pieces of the project page that used to live in the Details column (spec §10.2: the column is gone):
 * the document row of Bestanden and the workflow stage bars, now a section of Updates.
 */

/** A section of a project tab: a 20px heading, optional action on the right, content below. */
export function ProjectSection(props: { title: ReactNode; action?: ReactNode; children: ReactNode; testId?: string; className?: string }) {
  return (
    <section className={cn("mt-10 first:mt-0", props.className)} data-testid={props.testId}>
      <div className="mb-3 flex min-h-9 items-center justify-between gap-3">
        <h2 className="text-xl font-semibold text-foreground">{props.title}</h2>
        {props.action}
      </div>
      {props.children}
    </section>
  );
}

/**
 * A document as a row (Bestanden): icon, name, one meta line; the row opens the document panel, the
 * one trailing action shows the file in its folder (S2). Names are plain text, not mono: a document is
 * the person's object, its path is a technical detail (C3).
 */
export function DocumentRow(props: {
  name: string;
  meta: readonly MetaPart[];
  onOpen: () => void;
  /** The absolute path for "Tonen in map"; null hides the action. */
  revealPath: string | null;
  opened?: boolean;
  testId?: string;
  /** A tooltip for the row, such as the file's path when the name is its title. */
  title?: string;
}) {
  const backend = useBackend();
  return (
    <li className="group/row flex min-w-0 items-center gap-1 border-b border-border" data-testid={props.testId}>
      <button
        type="button"
        onClick={props.onOpen}
        aria-current={props.opened ? "true" : undefined}
        title={props.title}
        className={cn(
          "flex min-h-14 min-w-0 flex-1 items-center gap-4 rounded-lg py-2 ps-1 pe-2 text-start outline-none transition-colors duration-100 hover:bg-hover focus-visible:outline-2 focus-visible:outline-ring",
          props.opened && "bg-sand-3 hover:bg-sand-3",
        )}
      >
        <FileText className="size-5 shrink-0 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-lg font-medium text-foreground">{props.name}</span>
          <MetaLine parts={props.meta} />
        </span>
        <ArrowUpRight className="size-4 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover/row:opacity-100" aria-hidden="true" />
      </button>
      {props.revealPath && backend.capabilities.revealPath ? (
        <Tooltip label={copy.project.details.reveal}>
          <Button variant="quiet" size="icon-sm" aria-label={copy.project.details.reveal} onClick={() => void backend.desktop.revealPath(props.revealPath ?? "")}>
            <FolderOpen />
          </Button>
        </Tooltip>
      ) : null}
    </li>
  );
}

// ---------------------------------------------------------------------------
// Werkwijze: an ICM workflow as a stage bar with the one thing to do (plan §6.5).
// ---------------------------------------------------------------------------

function StageMark(props: { stage: WorkflowStage }) {
  const { state } = props.stage;
  const icon = state === "done" ? <Check /> : state === "failed" ? <X /> : state === "check" ? <CircleDot /> : <Circle />;
  return (
    <li
      className={cn(
        "flex min-w-0 items-center gap-1 rounded-full px-2 py-0.5 text-xs ring-1 ring-inset [&_svg]:size-3 [&_svg]:shrink-0",
        state === "done" ? "text-foreground ring-border" : state === "check" || state === "failed" ? "text-foreground ring-amber-9/60" : state === "ready" ? "text-foreground ring-primary/60" : "text-subtle-foreground ring-border",
      )}
      title={`${stageName(props.stage)}: ${copy.brain.stageStates[state]}`}
    >
      {icon}
      <span className="truncate">{stageName(props.stage)}</span>
      <span className="sr-only">{copy.brain.stageStates[state]}</span>
    </li>
  );
}

function WorkflowBar(props: { project: Project; workflow: Workflow }) {
  const backend = useBackend();
  const client = useQueryClient();
  const startChat = useStartChat(props.project.id);
  const openFile = useOpenProjectFile(props.project, null);
  const [busy, setBusy] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const { workflow } = props;
  const current = workflow.stages.find((stage) => stage.state !== "done") ?? null;
  const output = current?.outputs[0] ? `workflows/${workflow.name}/${current.id}/${current.outputs[0]}` : null;

  const act = async (task: () => Promise<void>, done?: string) => {
    setBusy(true);
    try {
      await task();
      if (done) toast(done);
    } catch (failure) {
      toast(errorText(failure), { tone: "error" });
    } finally {
      setBusy(false);
      await client.invalidateQueries({ queryKey: keys.workflows(props.project.id) });
    }
  };
  const start = (stage: WorkflowStage) => act(async () => startChat(await backend.brains.startStage(props.project.id, workflow.name, stage.id)));

  let note: string | null = null;
  let actions: ReactNode = null;
  if (!current) {
    note = copy.brain.runDone;
  } else if (current.state === "ready") {
    actions = (
      <Button variant="secondary" size="sm" disabled={busy} onClick={() => void start(current)}>
        <Play />
        {copy.brain.stageStart(stageName(current))}
      </Button>
    );
  } else if (current.state === "failed") {
    note = current.failure;
    actions = (
      <Button variant="secondary" size="sm" disabled={busy} onClick={() => void start(current)}>
        <RotateCcw />
        {copy.brain.stageAgain}
      </Button>
    );
  } else if (current.state === "check") {
    // The question names the deliverable, not the folder id (assessment P-3).
    note = copy.brain.workflow.question(deliverableOf(current));
    actions =
      current.check.kind === "script" ? (
        <Locked>{copy.brain.stageScriptLocked}</Locked>
      ) : current.check.kind === "model" ? (
        <Button variant="secondary" size="sm" disabled={busy} onClick={() => void act(async () => startChat(await backend.brains.modelCheck(props.project.id, workflow.name, current.id)))}>
          {copy.brain.stageModelCheck}
        </Button>
      ) : (
        <>
          {/* Secondary: the page keeps its one primary (brief §6, P7); the check card above the chat's composer is where the decision is focal. */}
          <Button variant="secondary" size="sm" disabled={busy} onClick={() => void act(() => backend.brains.checkStage(props.project.id, workflow.name, current.id, "pass", null), copy.brain.stageStates.done)}>
            {copy.brain.stageApprove}
          </Button>
          {output ? (
            <Button variant="secondary" size="sm" disabled={busy} onClick={() => openFile(output)}>
              {copy.brain.stageOpen}
            </Button>
          ) : null}
          <Button variant="quiet" size="sm" disabled={busy} onClick={() => setRejecting(true)}>
            {copy.brain.stageReject}
          </Button>
        </>
      );
  } else if (current.missing.length) {
    note = copy.brain.stageMissing(current.missing.map((path) => path.split("/").at(-1) ?? path).join(", "));
  }

  return (
    <div className="flex flex-col gap-2 py-3" data-testid="workflow">
      <p className="text-base font-semibold text-foreground">{workflow.title}</p>
      <ol className="flex flex-wrap gap-1" aria-label={workflow.title}>
        {workflow.stages.map((stage) => (
          <StageMark key={stage.id} stage={stage} />
        ))}
      </ol>
      {note ? (
        <p className="text-sm text-muted-foreground" role="status">
          {note}
        </p>
      ) : null}
      {actions ? <div className="flex flex-wrap items-center gap-1.5">{actions}</div> : null}
      <PromptDialog
        open={rejecting}
        onOpenChange={setRejecting}
        title={copy.brain.stageReject}
        label={copy.brain.stageRejectReason}
        submitLabel={copy.brain.stageReject}
        onSubmit={async (reason) => {
          if (current) await act(() => backend.brains.checkStage(props.project.id, workflow.name, current.id, "fail", reason.trim() || null));
          setRejecting(false);
        }}
      />
    </div>
  );
}

/** The project's workflows as stage bars (formerly in Details); nothing when it has none. */
export function WorkflowsSection(props: { project: Project }) {
  const workflows = useWorkflows(props.project.id);
  const list = workflows.data ?? [];
  if (!list.length) return null;
  return (
    <ProjectSection title={copy.ui2.project.updates.workflows} testId="details-workflows">
      <div className="flex flex-col divide-y divide-border rounded-shell bg-surface-soft px-5 py-2">
        {list.map((workflow) => (
          <WorkflowBar key={workflow.name} project={props.project} workflow={workflow} />
        ))}
      </div>
    </ProjectSection>
  );
}
