import { X } from "lucide-react";

import { Button } from "~/components/ui/button";
import { copy } from "~/copy";
import { cn } from "~/lib/cn";

import { useStartChat } from "../brain/start-chat";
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
  return (
    <span className={cn("inline-flex min-w-0 shrink flex-wrap items-center gap-x-2 gap-y-1 text-sm", props.className)} data-testid="team-tick-failed">
      <span role="alert" className="min-w-0 text-destructive-foreground">
        {failure.sentence}
      </span>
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
