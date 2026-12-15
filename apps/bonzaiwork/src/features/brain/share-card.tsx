import { useQueryClient } from "@tanstack/react-query";
import { useMemo, useState, type ReactNode } from "react";
import { Check, CircleAlert, CloudOff, LoaderCircle, Users } from "lucide-react";

import { useBackend } from "~/backend/context";
import { ATTENTION_KEYS, keys, useBrainAuthor, useShares } from "~/backend/queries";
import { BackendError, type HistoryAuthor, type ShareNote, type ShareProposal } from "~/backend/types";
import { Button } from "~/components/ui/button";
import { Callout } from "~/components/ui/callout";
import { Chip } from "~/components/ui/chip";
import { Field, Input } from "~/components/ui/field";
import { Kbd } from "~/components/ui/misc";
import { toast } from "~/components/ui/toast";
import { copy } from "~/copy";
import { cardKeys } from "~/lib/card-keys";
import { cn } from "~/lib/cn";
import { errorText } from "~/lib/errors";

import { COLLAPSE_LINES, diffLines, diffRows, noteKind, shareForChat, shareNotice, splitLines } from "./share-model";

/**
 * The card for a share proposal (delen op verzoek, fase 5; DESIGN.md T4, P9, S1, S5). What is on it
 * is what goes to the team: every note with its path and its whole text, a changed note as the
 * difference with a button for the whole note, a long note folded but never cut. It cannot be edited
 * (an edit would send something the checks at the proposal never saw). The click sends the `version`
 * this card showed, so a proposal that changed meanwhile is refused and the card shows the new one.
 */

const FOLDED_CLASS = "max-h-72 overflow-hidden [mask-image:linear-gradient(to_bottom,#000_70%,transparent)]";

/** A long note is folded, never cut: every line stays in the page, the button opens it. */
function Folded(props: { lines: number; children: ReactNode; testId?: string }) {
  const [open, setOpen] = useState(false);
  const long = props.lines > COLLAPSE_LINES;
  const folded = long && !open;
  return (
    <div>
      <div data-testid={props.testId} data-collapsed={folded ? "true" : undefined} className={cn(folded && FOLDED_CLASS)}>
        {props.children}
      </div>
      {long ? (
        <Button variant="quiet" size="sm" className="mt-1 -ms-2" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? copy.share.showLess : copy.share.showAll}
        </Button>
      ) : null}
    </div>
  );
}

function WholeText(props: { content: string }) {
  if (!props.content) return <p className="text-sm text-muted-foreground">{copy.share.empty}</p>;
  return <div className="whitespace-pre-wrap break-words text-sm text-foreground">{props.content}</div>;
}

const DIFF_ROW = "flex gap-2 rounded-sm px-1.5 text-sm";

function Diff(props: { note: ShareNote }) {
  const rows = useMemo(() => diffRows(diffLines(props.note.previous ?? "", props.note.content)), [props.note.previous, props.note.content]);
  return (
    <div data-testid="share-diff" className="flex flex-col">
      {rows.map((row, index) => {
        if (row.kind === "gap") {
          return (
            <p key={index} className="px-1.5 py-0.5 text-xs text-subtle-foreground">
              {copy.share.unchangedLines(row.lines)}
            </p>
          );
        }
        const marker = row.kind === "added" ? "+" : row.kind === "removed" ? "−" : "";
        return (
          <div key={index} className={cn(DIFF_ROW, row.kind === "added" && "bg-green-3", row.kind === "removed" && "bg-red-3 line-through decoration-1")}>
            <span aria-hidden="true" className="w-3 shrink-0 select-none text-muted-foreground">
              {marker}
            </span>
            {row.kind === "same" ? null : <span className="sr-only">{row.kind === "added" ? copy.share.added : copy.share.removed}: </span>}
            <span className="min-w-0 whitespace-pre-wrap break-words text-foreground">{row.text || " "}</span>
          </div>
        );
      })}
    </div>
  );
}

function NoteView(props: { note: ShareNote }) {
  const { note } = props;
  const kind = noteKind(note);
  const [whole, setWhole] = useState(false);
  const comparable = note.previous !== null;
  const rowCount = useMemo(() => (comparable && !whole ? diffRows(diffLines(note.previous ?? "", note.content)).length : splitLines(note.content).length), [comparable, whole, note.previous, note.content]);
  return (
    <li className="py-3 first:pt-0 last:pb-0" data-testid="share-note">
      <div className="mb-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="min-w-0 break-all text-sm font-semibold text-foreground">{note.path}</span>
        <Chip size="sm">{copy.share.noteKind[kind]}</Chip>
        {comparable ? (
          <Button variant="quiet" size="sm" className="ms-auto" onClick={() => setWhole(!whole)}>
            {whole ? copy.share.showChanges : copy.share.showWhole}
          </Button>
        ) : null}
      </div>
      {/* The key resets the fold when the view changes between the difference and the whole note. */}
      <Folded key={comparable && !whole ? "diff" : "whole"} lines={rowCount}>
        {comparable && !whole ? <Diff note={note} /> : <WholeText content={note.content} />}
      </Folded>
    </li>
  );
}

/** Name and email, asked on the card while none are set: the team sees them in what is shared (R9, D13). */
function AuthorFields(props: { name: string; email: string; onName: (value: string) => void; onEmail: (value: string) => void; disabled: boolean }) {
  return (
    <div className="mb-3 grid gap-3 sm:grid-cols-2">
      <Field label={copy.share.authorName} className="sm:col-span-1">
        {(id, describedBy) => <Input id={id} aria-describedby={describedBy} value={props.name} disabled={props.disabled} onChange={(event) => props.onName(event.target.value)} autoComplete="name" />}
      </Field>
      <Field label={copy.share.authorEmail} className="sm:col-span-1">
        {(id, describedBy) => <Input id={id} aria-describedby={describedBy} type="email" value={props.email} disabled={props.disabled} onChange={(event) => props.onEmail(event.target.value)} autoComplete="email" />}
      </Field>
      <p className="text-xs text-muted-foreground sm:col-span-2">{copy.share.authorHint}</p>
    </div>
  );
}

/** What the card, the line after the turn and "Voor jou" refresh once a share proposal changed. */
export function useRefreshShares(projectId: string) {
  const client = useQueryClient();
  return async () => {
    await Promise.all([...ATTENTION_KEYS.map((queryKey) => client.invalidateQueries({ queryKey })), client.invalidateQueries({ queryKey: keys.shares }), client.invalidateQueries({ queryKey: keys.files(projectId) })]);
  };
}

/** The sentence for a decision the server could not take (C6): what happened, and the way on. */
function failureText(failure: unknown): { text: string; reload: boolean } {
  if (failure instanceof BackendError) {
    if (failure.code === "share_changed" || failure.code === "version_missing") return { text: copy.share.errors.changed, reload: true };
    if (failure.code === "proposal_not_found") return { text: copy.share.errors.replaced, reload: true };
    if (failure.code === "share_decided") return { text: copy.share.errors.decided, reload: true };
    if (failure.code === "author_missing") return { text: copy.share.errors.authorMissing, reload: false };
    if (failure.code === "read_only") return { text: copy.share.errors.readOnly, reload: false };
  }
  return { text: errorText(failure), reload: false };
}

export function ShareCard(props: { share: ShareProposal; projectName: string; className?: string }) {
  const { share } = props;
  const backend = useBackend();
  const client = useQueryClient();
  const refresh = useRefreshShares(share.projectId);
  const author = useBrainAuthor();
  const [name, setName] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const needsAuthor = share.author === null;
  const suggested = author.data?.author ?? author.data?.suggested ?? null;
  const shownName = name ?? suggested?.name ?? "";
  const shownEmail = email ?? suggested?.email ?? "";
  const authorOk = !needsAuthor || (shownName.trim().length > 0 && /^\S+@\S+$/.test(shownEmail.trim()));
  const working = busy || share.state === "sharing";
  const canShare = share.state === "open" && !working && authorOk && share.notes.length > 0;

  const decide = async (decision: "accept" | "reject") => {
    if (working || share.state !== "open") return;
    setBusy(true);
    setProblem(null);
    try {
      if (decision === "accept" && needsAuthor) {
        const chosen: HistoryAuthor = { name: shownName.trim(), email: shownEmail.trim() };
        await backend.brains.setAuthor(chosen);
        await client.invalidateQueries({ queryKey: keys.brainAuthor });
      }
      // The version this card showed, never a newer one: the server refuses a proposal that changed.
      const result = await backend.brains.decideShare(share.id, decision, share.version);
      if (result.state === "rejected") toast(copy.share.rejected);
    } catch (failure) {
      setProblem(failureText(failure).text);
    } finally {
      setBusy(false);
      await refresh();
    }
  };

  const sharedWith = share.author ? copy.share.as(share.author.name, share.author.email) : null;
  return (
    <Callout
      className={cn("min-h-0", props.className)}
      testId="share-card"
      label={copy.share.label}
      decision={share.state === "open"}
      tabIndex={0}
      onKeyDown={cardKeys({
        enter: () => {
          if (canShare) void decide("accept");
        },
        escape: () => void decide("reject"),
      })}
      keyShortcuts="Enter Escape"
      icon={<Users />}
      title={copy.share.title(props.projectName)}
      state={
        <>
          <span className="block text-foreground">{share.title}</span>
          {sharedWith ? <span className="block">{sharedWith}</span> : null}
        </>
      }
      actions={
        working ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            {copy.share.sharing}
          </p>
        ) : (
          <>
            <Button variant="primary" disabled={!canShare} onClick={() => void decide("accept")}>
              {copy.share.share}
              <Kbd>⏎</Kbd>
            </Button>
            <Button variant="ghost" disabled={share.state !== "open"} onClick={() => void decide("reject")}>
              {copy.share.reject}
              <Kbd>esc</Kbd>
            </Button>
          </>
        )
      }
    >
      {problem ? (
        <p role="alert" className="mb-3 text-sm text-destructive-foreground">
          {problem}
        </p>
      ) : null}
      {needsAuthor ? <AuthorFields name={shownName} email={shownEmail} onName={setName} onEmail={setEmail} disabled={working} /> : null}
      <ul className="flex flex-col divide-y divide-border">
        {share.notes.map((note) => (
          <NoteView key={note.path} note={note} />
        ))}
      </ul>
    </Callout>
  );
}

/** The card of this chat's proposal, or nothing: a proposal belongs to one chat and shows nowhere else. */
export function ChatShareCard(props: { chatId: string; projectName: string; className?: string }) {
  const shares = useShares();
  const share = shareForChat(shares.data ?? [], props.chatId);
  return share ? <ShareCard key={share.id} share={share} projectName={props.projectName} className={props.className} /> : null;
}

/**
 * One quiet line after the turn about what became of the chat's last share: shared, waiting for a
 * connection (with a way to take it back), or why nothing was shared and where the own version is
 * now. State, not explanation (P1); a failure is red, a wait is not (C5).
 */
export function ShareTurnLine(props: { chatId: string }) {
  const backend = useBackend();
  const shares = useShares();
  const [busy, setBusy] = useState(false);
  let last: ShareProposal | null = null;
  for (const share of shares.data ?? []) {
    if (share.chatId !== props.chatId || shareNotice(share) === null) continue;
    if (!last || (share.outcome?.at ?? share.at) > (last.outcome?.at ?? last.at)) last = share;
  }
  const refresh = useRefreshShares(last?.projectId ?? "");
  const notice = last ? shareNotice(last) : null;
  if (!last || !notice) return null;
  const withdraw = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await backend.brains.decideShare(last.id, "reject", last.version);
      toast(copy.share.withdrawn);
    } catch (failure) {
      toast(failureText(failure).text, { tone: "error" });
    } finally {
      setBusy(false);
      await refresh();
    }
  };
  const icon = notice.tone === "done" ? <Check /> : notice.tone === "waiting" ? <CloudOff /> : <CircleAlert />;
  return (
    <p
      className={cn("flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs [&_svg]:size-3.5", notice.tone === "problem" ? "text-destructive-foreground" : "text-subtle-foreground")}
      role="status"
      data-testid="share-turn-line"
      data-tone={notice.tone}
    >
      {icon}
      <span>{notice.text}</span>
      {notice.keptIn ? <span className="text-muted-foreground">{copy.share.keptIn(notice.keptIn)}</span> : null}
      {notice.canWithdraw ? (
        <Button variant="quiet" size="sm" className="h-6" disabled={busy} onClick={() => void withdraw()}>
          {copy.share.withdraw}
        </Button>
      ) : null}
    </p>
  );
}
