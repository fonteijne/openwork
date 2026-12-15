import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { useBackend } from "~/backend/context";
import { keys, usePersonalBrain } from "~/backend/queries";
import type { BrainHistoryEntry } from "~/backend/types";
import { ConfirmDialog } from "~/components/ui/overlay";
import { toast } from "~/components/ui/toast";
import { copy } from "~/copy";

import { teamErrorText } from "../tasks/team-errors";
import { useBrainAction } from "./actions";
import { HistorySection } from "./history";
import { noteTitle } from "./model";

/** What a click on "Zet deze notitie terug" in the shared history asks before anything goes (H3). */
type SharedRestore = { entry: BrainHistoryEntry; path: string; seen: string };

/**
 * The own history of a project (H1): the turns in Mijn agent that touched its werkmap. Only a note can
 * go back (A4), and it goes back in Mijn agent itself, on the personal brain's id (H2): a whole turn
 * also changed what lies outside this project, so that stays on the page of Mijn agent.
 */
function OwnHistory(props: { projectId: string; readOnly: boolean }) {
  const personal = usePersonalBrain();
  const client = useQueryClient();
  // The project's histories refresh with it; the personal brain's own list below.
  const { run, brains } = useBrainAction(props.projectId);
  const restore = (entry: BrainHistoryEntry, path: string) => {
    if (!personal) return;
    void run("restore", () => brains.restore(personal.projectId, entry.commit, path), copy.brain.restored).then(() => client.invalidateQueries({ queryKey: keys.brainHistory(personal.projectId) }));
  };
  return (
    <HistorySection
      projectId={props.projectId}
      layer="own"
      title={copy.team.history.own}
      readOnly={props.readOnly}
      restorable={personal !== null}
      notesOnly
      onRestoreNote={restore}
      testId="brain-history-own"
    />
  );
}

/**
 * The shared history of a project (H1, H3): the team's. Putting one note back is a team action: the
 * app asks first, saying that the team gets it (P8: external), and sends what the user saw on top
 * (`seen`, A3), so a change that came in since is never undone unseen.
 */
function SharedHistory(props: { projectId: string; readOnly: boolean }) {
  const backend = useBackend();
  const client = useQueryClient();
  const [asking, setAsking] = useState<SharedRestore | null>(null);
  const [busy, setBusy] = useState(false);
  const confirm = async () => {
    if (!asking || busy) return;
    setBusy(true);
    try {
      await backend.brains.restoreShared(props.projectId, { commit: asking.entry.commit, path: asking.path, seen: asking.seen });
      toast(copy.team.restore.done);
    } catch (failure) {
      toast(teamErrorText(failure), { tone: "error" });
    } finally {
      setBusy(false);
      setAsking(null);
      await Promise.all([client.invalidateQueries({ queryKey: keys.brainHistory(props.projectId) }), client.invalidateQueries({ queryKey: keys.brains })]);
    }
  };
  return (
    <>
      <HistorySection
        projectId={props.projectId}
        layer="shared"
        title={copy.team.history.shared}
        readOnly={props.readOnly}
        restorable
        notesOnly
        onRestoreNote={(entry, path, seen) => setAsking({ entry, path, seen })}
        testId="brain-history-shared"
      />
      <ConfirmDialog
        open={asking !== null}
        onOpenChange={(open) => {
          if (!open && !busy) setAsking(null);
        }}
        title={copy.team.restore.title(asking ? noteTitle(asking.path) : "")}
        body={copy.team.restore.body}
        confirmLabel={copy.team.restore.confirm}
        tone="primary"
        busy={busy}
        onConfirm={() => void confirm()}
      />
    </>
  );
}

/** The Brein tab's histories of a project: the own one, and with a shared layer also the team's (H1). */
export function ProjectHistories(props: { projectId: string; readOnly: boolean; shared: boolean }) {
  return (
    <>
      <OwnHistory projectId={props.projectId} readOnly={props.readOnly} />
      {props.shared ? <SharedHistory projectId={props.projectId} readOnly={props.readOnly} /> : null}
    </>
  );
}
