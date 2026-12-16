import { Ellipsis, Lock, MessageSquare, RotateCcw, Undo2 } from "lucide-react";

import { useBrainHistory } from "~/backend/queries";
import type { BrainHistoryEntry, BrainHistoryLayer } from "~/backend/types";
import { Button } from "~/components/ui/button";
import { Disclosure } from "~/components/ui/disclosure";
import { Menu, MenuItem } from "~/components/ui/menu";
import { Row, Skeleton } from "~/components/ui/misc";
import { copy } from "~/copy";
import { relativeTime } from "~/lib/format";
import { navigate } from "~/lib/router";

import { useBrainAction } from "./actions";
import { entryNoteFiles, entryNotes, entryTitle, noteName } from "./model";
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
  /** Whether this change made the note: going back would remove it, so the item shows with a lock (A36). */
  madeNote: (file: string) => boolean;
};

function HistoryRow(props: RowProps) {
  const { entry } = props;
  const { busy, run, brains } = useBrainAction(props.projectId);
  const notes = entryNotes(entry);
  // Only notes go back one by one; the files BonzaiWork keeps for itself do not show (A10).
  const restorable = entryNoteFiles(entry).slice(0, 6);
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
      label={<span className="block truncate">{entryTitle(entry)}</span>}
      hint={
        <span className="block truncate">
          {copy.brain.history.meta(entry.mine ? copy.team.history.you : entry.author, relativeTime(entry.at), notes.slice(0, 3))}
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
                  props.madeNote(file) ? (
                    // Visible but off, with a lock and why (P4, C5): no confirmation that ends in a refusal (A36).
                    <MenuItem key={file} icon={<Lock />} disabled>
                      <span className="block truncate">{copy.brain.restoreNoteNamed(noteName(file))}</span>
                      <span className="block truncate text-xs text-muted-foreground">{copy.team.restore.madeIt}</span>
                    </MenuItem>
                  ) : (
                    <MenuItem key={file} icon={<RotateCcw />} onClick={() => restore(file)}>
                      {copy.brain.restoreNoteNamed(noteName(file))}
                    </MenuItem>
                  )
                ))}
            {canRestore && canRevert ? (
              <MenuItem icon={<Undo2 />} onClick={() => void run("revert", () => brains.restore(props.projectId, entry.commit, null), copy.brain.reverted)}>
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
  // In the team's history: a change is the first for a note when no older change touched it (newest first).
  const made = (index: number) => (file: string) => props.layer === "shared" && !entries.slice(index + 1).some((older) => older.files.includes(file));
  const row = (entry: BrainHistoryEntry, index: number) => (
    <HistoryRow
      key={entry.commit}
      projectId={props.projectId}
      entry={entry}
      seen={seen}
      readOnly={props.readOnly}
      restorable={props.restorable}
      layer={props.layer}
      onRestoreNote={props.onRestoreNote ?? null}
      madeNote={made(index)}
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
                {older.map((entry, index) => row(entry, index + RECENT))}
              </Disclosure>
            ) : null}
          </>
        )}
      </BrainSection>
    </div>
  );
}
