import { Button } from "~/components/ui/button";
import { copy } from "~/copy";

import type { TeamTick } from "./team-tick";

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
