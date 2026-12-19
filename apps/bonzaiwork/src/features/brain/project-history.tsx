import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { SHARED_FOLDER } from "@bonzaiwork/policy";

import { useBackend } from "~/backend/context";
import { keys, usePersonalBrain } from "~/backend/queries";
import { BackendError, type BrainHistoryEntry } from "~/backend/types";
import { ConfirmDialog } from "~/components/ui/overlay";
import { reportFailure } from "~/components/ui/failure";
import { toast } from "~/components/ui/toast";
import { copy } from "~/copy";

import { navigate } from "~/lib/router";

import { openProjectFile } from "../chat/file-link";
import { isNoteChanged, teamErrorToast, useAuthorMissing } from "../tasks/team-errors";
import { useBrainAction } from "./actions";
import { HistorySection } from "./history";
import { noteName, TODO_LIST } from "./model";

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
      onRestoreNote={restore}
    />
  );
}

/**
 * The shared history of a project (H1, H3): the team's. Putting one note back is a team action: the
 * app asks first, saying that the team gets it (P8: external), and sends what the user saw on top
 * (`seen`, A3), so a change that came in since is never undone unseen. Without a name for the team the
 * confirmation asks for it first (A37); after "someone changed it meanwhile" the history is read again (A35).
 */
function SharedHistory(props: { projectId: string; readOnly: boolean }) {
  const backend = useBackend();
  const client = useQueryClient();
  const [asking, setAsking] = useState<SharedRestore | null>(null);
  const [busy, setBusy] = useState(false);
  const refresh = () => Promise.all([client.invalidateQueries({ queryKey: keys.brainHistory(props.projectId) }), client.invalidateQueries({ queryKey: keys.brains })]);
  const restore = async (target: SharedRestore) => {
    setBusy(true);
    try {
      await backend.brains.restoreShared(props.projectId, { commit: target.entry.commit, path: target.path, seen: target.seen });
      toast(copy.team.restore.done);
    } catch (failure) {
      if (failure instanceof BackendError && failure.code === "would_remove") {
        // A lock, not a failure (C5): no red, and what does help.
        reportFailure(copy.team.restore.wouldRemove(noteName(target.path)), { blocked: true });
      } else if (isNoteChanged(failure)) {
        // The note by name, and the way to its newest version: the files of the project (A35).
        reportFailure(copy.team.restore.changed(noteName(target.path)), {
          // The note itself, beside the project's files (schermenmaker 129), not only the list.
          action: {
            label: copy.team.restore.viewNewest,
            onClick: () => {
              navigate({ name: "project-files", projectId: props.projectId });
              openProjectFile({ projectId: props.projectId, chatId: null, path: `${SHARED_FOLDER}/${target.path}` });
            },
          },
        });
      } else {
        teamErrorToast(failure, "restore", () => void restore(target));
      }
    } finally {
      setBusy(false);
      setAsking(null);
      await refresh();
    }
  };
  // Known before the click (A37): without a name, the main button is the way to fill it in.
  const author = useAuthorMissing();
  const todos = asking?.path === TODO_LIST;
  return (
    <>
      <HistorySection
        projectId={props.projectId}
        layer="shared"
        title={copy.team.history.shared}
        readOnly={props.readOnly}
        restorable
        onRestoreNote={(entry, path, seen) => setAsking({ entry, path, seen })}
      />
      <ConfirmDialog
        open={asking !== null}
        onOpenChange={(open) => {
          if (!open && !busy) setAsking(null);
        }}
        title={todos ? copy.team.restore.todosTitle : copy.team.restore.title(asking ? noteName(asking.path) : "")}
        body={author.missing ? copy.team.authorFirst : todos ? copy.team.restore.todosBody : copy.team.restore.body}
        confirmLabel={author.missing ? copy.team.authorAction : copy.team.restore.confirm}
        tone="primary"
        busy={busy}
        onConfirm={() => {
          if (author.missing) author.fillIn();
          else if (asking && !busy) void restore(asking);
        }}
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
