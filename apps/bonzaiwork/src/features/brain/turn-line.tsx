import { useQueryClient } from "@tanstack/react-query";
import { CloudOff, Check, LoaderCircle } from "lucide-react";
import { useEffect } from "react";

import { keys, useBrain, useBrainHistory } from "~/backend/queries";
import { copy } from "~/copy";

const RECENT = 15 * 60_000;

/**
 * One quiet line under the last turn (brains plan §8.2): what happened to
 * the turn's work. Shows state, not an explanation (DESIGN.md P1). Only in a
 * chat of Mijn agent that has its own place online (fase 6, C1): a chat in a
 * project shows only what a share card did, never this line. "Bewaard" only
 * when this chat's own turn is in the history (review #5).
 */
export function BrainTurnLine(props: { projectId: string; chatId: string }) {
  const client = useQueryClient();
  const brain = useBrain(props.projectId);
  const lastSyncAt = brain?.status.lastSyncAt ?? null;
  const own = brain?.status.kind === "personal" && brain.status.remote !== null;
  const history = useBrainHistory(props.projectId, own && brain?.status.state === "synced");
  // A new share means new history; the list polls, the history does not.
  useEffect(() => {
    if (own && lastSyncAt) void client.invalidateQueries({ queryKey: keys.brainHistory(props.projectId) });
  }, [client, own, lastSyncAt, props.projectId]);
  // A project's brain is the team's layer: nothing of the turn goes there by itself (C1).
  if (!brain || !own) return null;
  const { status } = brain;
  const sharedHere = (history.data ?? []).some((entry) => entry.chatId === props.chatId && Date.now() - entry.at < RECENT);
  const line =
    status.state === "syncing" ? { icon: <LoaderCircle className="animate-spin" />, text: copy.team.turn.saving }
      : status.state === "offline" && status.ahead > 0 ? { icon: <CloudOff />, text: copy.team.turn.pending }
        : status.state === "synced" && sharedHere ? { icon: <Check />, text: copy.team.turn.saved }
          : null;
  if (!line) return null;
  return (
    <p className="flex items-center gap-1.5 text-xs text-subtle-foreground [&_svg]:size-3.5" role="status" data-testid="brain-turn-line">
      {line.icon}
      {line.text}
    </p>
  );
}
