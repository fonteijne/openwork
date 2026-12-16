import { Ellipsis, MessageSquare, RotateCcw } from "lucide-react";

import { useBrainHistory } from "~/backend/queries";
import type { BrainHistoryEntry, BrainHistoryLayer } from "~/backend/types";
import { Button } from "~/components/ui/button";
import { Disclosure } from "~/components/ui/disclosure";
import { Menu, MenuItem } from "~/components/ui/menu";
import { Row, Skeleton } from "~/components/ui/misc";
import { copy, listNames } from "~/copy";
import { pick } from "~/copy/problems";
import { relativeTime } from "~/lib/format";
import { navigate } from "~/lib/router";

import { useBrainAction } from "./actions";
import { entryNoteFiles, entryNotes, noteTitle } from "./model";
import { BrainSection } from "./section";

const RECENT = 6;

/**
 * Putting a note back some other way than on this brain itself: on the personal brain from a project's
 * own history (A4), or for the team after a confirmation (H3). `seen` is the top entry the list shows.
 */
export type RestoreNote = (entry: BrainHistoryEntry, path: string, seen: string) => void;

type RowProps = {
  projectId: string;
  entry: BrainHistoryEntry;
  seen: string;
  readOnly: boolean;
  restorable: boolean;
  /**
   * A project's own or shared history: only "Zet deze notitie terug", never a whole turn (A4, H3). In the
   * team's, a change without a chat is someone's share, not a hand edit.
   */
  layer: BrainHistoryLayer | undefined;
  onRestoreNote: RestoreNote | null;
};

function HistoryRow(props: RowProps) {
  const { entry } = props;
  const { busy, run, brains } = useBrainAction(props.projectId);
  const notes = entryNotes(entry);
  // Only notes go back one by one; the files BonzaiWork keeps for itself do not show (A10).
  const restorable = entryNoteFiles(entry).slice(0, 6);
  // A change BonzaiWork made (the project's werkmap, the start of the history) is named in the app's words and is no hand edit (A9).
  const kind = pick(copy.brain.history.kinds, entry.kind);
  // A chat exists only on the laptop of whoever had it; a hand-made commit has no turn to revert.
  const canOpenChat = entry.chatId !== null && entry.mine;
  const canRevert = entry.chatId !== null && props.layer === undefined;
  // The team's history of a shared layer has nothing to put back: it only receives.
  const canRestore = !props.readOnly && props.restorable;
  const hasMenu = canOpenChat || (canRestore && (restorable.length > 0 || canRevert));
  const restore = (file: string) =>
    props.onRestoreNote ? props.onRestoreNote(entry, file, props.seen) : void run("restore", () => brains.restore(props.projectId, entry.commit, file), copy.brain.restored);
  return (
    <Row
      className="flex-nowrap min-h-11 py-2"
      label={<span className="block truncate">{kind ?? entry.title}</span>}
      hint={
        <span className="block truncate">
          {[
            `${entry.mine ? copy.team.history.you : entry.author} · ${relativeTime(entry.at)}`,
            kind === null && entry.chatId === null && entry.mine && props.restorable && props.layer !== "shared" ? copy.brain.history.byHand : null,
            notes.length ? listNames(notes.slice(0, 3)) : null,
          ]
            .filter((part) => part !== null)
            .join(" · ")}
        </span>
      }
      action={
        hasMenu ? (
          <Menu
            align="end"
            trigger={
              <Button variant="quiet" size="icon-sm" aria-label={copy.brain.history.actions} disabled={busy !== null}>
                <Ellipsis />
              </Button>
            }
          >
            {canOpenChat ? (
              <MenuItem icon={<MessageSquare />} onClick={() => navigate({ name: "project", projectId: props.projectId, chatId: entry.chatId })}>
                {copy.brain.openChat}
              </MenuItem>
            ) : null}
            {!canRestore
              ? null
              : restorable.map((file) => (
                  <MenuItem key={file} icon={<RotateCcw />} onClick={() => restore(file)}>
                    {copy.brain.restoreNote}: {noteTitle(file)}
                  </MenuItem>
                ))}
            {canRestore && canRevert ? (
              <MenuItem icon={<RotateCcw />} onClick={() => void run("revert", () => brains.restore(props.projectId, entry.commit, null), copy.brain.restored)}>
                {copy.brain.revertTurn}
              </MenuItem>
            ) : null}
          </Menu>
        ) : undefined
      }
    />
  );
}

/**
 * What changed in the brain and by whom (brief §6, assessment I-10): rows named by the change,
 * notes by title, the generated files hidden, the newest six open and the rest behind a disclosure
 * (P3). "Jij" is the user's own change (`mine`). Without other options: "Zet deze notitie terug" per
 * note and "Draai deze beurt terug" for a turn, on this brain itself (Mijn agent). A project shows
 * two of these (H1): its own history and the shared one, each with its own way back.
 */
export function HistorySection(props: {
  projectId: string;
  readOnly: boolean;
  /** Whether anything in this history can be put back. */
  restorable: boolean;
  /** For a project: its own history or the shared one; without it the brain's only history. */
  layer?: BrainHistoryLayer;
  title?: string;
  onRestoreNote?: RestoreNote;
}) {
  const history = useBrainHistory(props.projectId, true, props.layer);
  const entries = history.data ?? [];
  const recent = entries.slice(0, RECENT);
  const older = entries.slice(RECENT);
  const seen = entries[0]?.commit ?? "";
  const row = (entry: BrainHistoryEntry) => (
    <HistoryRow
      key={entry.commit}
      projectId={props.projectId}
      entry={entry}
      seen={seen}
      readOnly={props.readOnly}
      restorable={props.restorable}
      layer={props.layer}
      onRestoreNote={props.onRestoreNote ?? null}
    />
  );
  return (
    <div data-testid={props.layer ? `brain-history-${props.layer}` : undefined}>
      <BrainSection title={props.title ?? copy.brain.history.title}>
        {history.isLoading ? (
          <div className="flex flex-col gap-2 py-3" aria-hidden="true">
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-3/4" />
          </div>
        ) : !entries.length ? (
          <Row label={<span className="font-normal text-muted-foreground">{props.layer ? copy.brain.historyEmptyProject : copy.brain.historyEmpty}</span>} />
        ) : (
          <>
            {recent.map(row)}
            {older.length ? (
              <Disclosure label={copy.brain.history.older(older.length)} className="mt-1" panelClassName="ps-0">
                {older.map(row)}
              </Disclosure>
            ) : null}
          </>
        )}
      </BrainSection>
    </div>
  );
}
