import { X } from "lucide-react";

import { useProject } from "~/backend/queries";
import { Button } from "~/components/ui/button";
import { Locked } from "~/components/ui/misc";
import { copy } from "~/copy";
import { cn } from "~/lib/cn";
import { navigate } from "~/lib/router";

import { useStartChat } from "../brain/start-chat";
import { useAuthorMissing } from "./team-errors";
import type { TeamTick, TeamTickFailure } from "./team-tick";

/**
 * In place of a to-do's date or its "Klaar" while a tick of the team waits (T1): what happens, and
 * "Ongedaan maken" until it is sent (P8). The same on every place that can tick (A3).
 */
export function TeamTickState(props: { tick: TeamTick; onUndo: () => void }) {
  const { tick } = props;
  return (
    <span className="inline-flex shrink-0 items-center gap-2 text-sm text-muted-foreground" data-testid="team-tick-state">
      <span role="status">{tick.state === "sending" ? copy.team.tick.sending : tick.done ? copy.team.tick.waitingDone : copy.team.tick.waitingOpen}</span>
      {tick.state === "waiting" ? (
        <Button variant="link" size="sm" onClick={props.onUndo} aria-label={copy.team.tick.undoLabel(tick.text)} data-testid="team-tick-undo">
          {copy.team.tick.undo}
        </Button>
      ) : null}
    </span>
  );
}

function AskAgent(props: { projectId: string; text: string }) {
  const start = useStartChat(props.projectId);
  return (
    <Button variant="link" size="sm" onClick={() => void start({ title: copy.team.changeTodo, prompt: copy.team.changeTodoPrompt(props.text, "tick") })} data-testid="team-tick-ask">
      {copy.team.askAgent}
    </Button>
  );
}

/**
 * Why a tick of the team did not go, in the row itself until the user closes it (A58, T2): the sentence of what
 * did not happen, and what helps: the agent for a text the team refuses (A59), or trying again (A62).
 */
export function TeamTickFailed(props: { failure: TeamTickFailure; projectId: string | null; onRetry: () => void; onDismiss: () => void; className?: string }) {
  const { failure } = props;
  const project = useProject(props.projectId ?? "").project;
  const author = useAuthorMissing();
  // What keeps it from going is a lock, not a failure (C5): neutral ink, with the button that helps (review-2 rij 9, 12).
  const noLayer = failure.code === "no_layer" || failure.code === "not_shared";
  const authorMissing = failure.code === "author_missing";
  const locked = noLayer || authorMissing || failure.code === "read_only" || failure.code === "no_access";
  const sentence = authorMissing ? copy.team.tick.authorMissing(failure.done) : noLayer && project ? copy.team.tick.noLayer(project.name, failure.done) : failure.sentence;
  return (
    <span className={cn("inline-flex min-w-0 shrink flex-wrap items-center gap-x-2 gap-y-1 text-sm", props.className)} data-testid="team-tick-failed" data-locked={locked ? "true" : undefined}>
      <span role="alert" className={cn("inline-flex min-w-0 items-center", !locked && "text-destructive-foreground")}>
        {locked ? <Locked className="text-sm">{sentence}</Locked> : sentence}
      </span>
      {authorMissing ? (
        <Button variant="link" size="sm" onClick={author.fillIn} data-testid="team-tick-author">
          {copy.team.authorAction}
        </Button>
      ) : null}
      {noLayer && props.projectId ? (
        <Button variant="link" size="sm" onClick={() => props.projectId && navigate({ name: "project-settings", projectId: props.projectId, group: "brein" })} data-testid="team-tick-layer">
          {copy.brain.shared.add}
        </Button>
      ) : null}
      {failure.askAgent && props.projectId ? <AskAgent projectId={props.projectId} text={failure.text} /> : null}
      {failure.retry ? (
        <Button variant="link" size="sm" onClick={props.onRetry} data-testid="team-tick-retry">
          {copy.team.retry}
        </Button>
      ) : null}
      <Button variant="quiet" size="icon-sm" aria-label={copy.team.tick.dismiss} onClick={props.onDismiss} data-testid="team-tick-dismiss">
        <X />
      </Button>
    </span>
  );
}
