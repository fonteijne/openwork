import { useQueryClient } from "@tanstack/react-query";
import { Fragment, useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { Ban, Check, CircleAlert, CloudOff, LoaderCircle, Lock, RefreshCw, Users } from "lucide-react";

import { useBackend } from "~/backend/context";
import { ATTENTION_KEYS, keys, useBrain, useBrainAuthor, useRefresh, useShares } from "~/backend/queries";
import { type HistoryAuthor, type ShareNote, type ShareProposal } from "~/backend/types";
import { Button } from "~/components/ui/button";
import { Callout } from "~/components/ui/callout";
import { Field, Input } from "~/components/ui/field";
import { PAGE_TITLE_FOCUS } from "~/components/top-bar";
import { toast } from "~/components/ui/toast";
import { copy } from "~/copy";
import { cn } from "~/lib/cn";
import { errorText } from "~/lib/errors";
import { pick } from "~/lib/pick";
import { scrollerOf, scrollToTop } from "~/lib/scroller";

import { authorProblems, TEAM_INDEX, TODO_LIST } from "./model";
import { rememberDeclined, useDeclinedShares, type DeclinedShare } from "./share-declined";
import { CHANGE_WAIT_MS, diffLines, diffRows, foldedNotes, isFoldable, noteKind, sameSeen, linesByTurn, shareChanged, shareLines, shareNotice, declinedNotice, shareSeen, sharedNoteName, splitPath, trailingWhitespace, type ShareLine } from "./share-model";

/**
 * The card for a share proposal (delen op verzoek, fase 5; DESIGN.md T4, P9, S1, S5). What is on it
 * is what goes to the team: every note with its path and its whole text, a changed note as the
 * difference with a button for the whole note, a long note folded but never cut. It cannot be edited
 * (an edit would send something the checks at the proposal never saw). The click sends the `version`
 * this card showed, so a proposal that changed meanwhile is refused and the card shows the new one.
 * It has no chords of its own and takes no focus itself (V2): a focused card shared notes that were
 * never on screen. Only the "Delen" button, after every note, agrees; Tab reaches it and brings it in view.
 */

/** Room above a note brought into view, so its folder line is not glued to the edge. */
const NOTE_OFFSET_PX = 16;

const FOLDED_CLASS = "max-h-72 overflow-hidden [mask-image:linear-gradient(to_bottom,#000_70%,transparent)]";

/**
 * A long note is folded, never cut: every line stays in the page (no box with a scrollbar of its own,
 * S4), the button opens it. Whether it is open is the card's to know: sharing waits for every one (U2).
 */
function Folded(props: { foldable: boolean; open: boolean; onToggle: () => void; children: ReactNode }) {
  const folded = props.foldable && !props.open;
  return (
    <div>
      <div data-testid="share-note-body" data-collapsed={folded ? "true" : undefined} className={cn(folded && FOLDED_CLASS)}>
        {props.children}
      </div>
      {props.foldable ? (
        <Button variant="quiet" size="sm" className="mt-1 -ms-2" aria-expanded={props.open} onClick={props.onToggle}>
          {props.open ? copy.share.showLess : copy.share.showAll}
        </Button>
      ) : null}
    </div>
  );
}

/**
 * What a note says is shown character for character (U3): a mono face, with ligatures and contextual
 * alternates off, so three dashes stay three dashes and nothing is merged or swapped for a prettier sign.
 */
export const VERBATIM_TEXT = "font-mono [font-variant-ligatures:none] [font-feature-settings:'liga'_0,'calt'_0,'clig'_0,'dlig'_0] [font-variant-numeric:normal] [text-rendering:optimizeSpeed]";

function WholeText(props: { content: string }) {
  if (!props.content) return <p className="text-sm text-muted-foreground">{copy.share.empty}</p>;
  return (
    <div data-verbatim="true" className={cn(VERBATIM_TEXT, "whitespace-pre-wrap break-words text-sm text-foreground")}>
      {props.content}
    </div>
  );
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
        // A changed line that ends in white space (spaces, tabs, a hard space) shows it tinted and says so:
        // otherwise a change of only that reads as the same text twice. The text itself stays as it is (V9, Y8).
        const end = row.kind === "same" ? null : trailingWhitespace(row.text);
        return (
          <div key={index} className={cn(DIFF_ROW, row.kind === "added" && "bg-green-3", row.kind === "removed" && "bg-red-3 line-through decoration-1")}>
            <span aria-hidden="true" className="w-3 shrink-0 select-none text-muted-foreground">
              {marker}
            </span>
            {row.kind === "same" ? null : <span className="sr-only">{row.kind === "added" ? copy.share.added : copy.share.removed}: </span>}
            <span className="min-w-0">
              <span data-verbatim="true" className={cn(VERBATIM_TEXT, "whitespace-pre-wrap break-words text-foreground")}>
                {end?.trailing ? (
                  <>
                    {end.body}
                    <span data-trailing="" className="whitespace-pre rounded-sm bg-amber-9/40">
                      {end.trailing}
                    </span>
                  </>
                ) : (
                  row.text || " "
                )}
              </span>
              {end?.trailing ? <span className="ms-2 text-xs text-muted-foreground">{copy.share.trailing(end.spaces, end.tabs, end.other)}</span> : null}
              {/* A changed line says how it ends when that is not the usual way: a change of only the ending shows (B8). */}
              {row.kind !== "same" && row.end !== "lf" ? <span className="ms-2 text-xs text-muted-foreground">{copy.share.lineEnd[row.end]}</span> : null}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/**
 * One line in plain words above a note (besluit C1): what it is and where it lands at the team, from its kind
 * and path. The literal path follows small under it; the text stays the only block of what goes.
 */
export function noteWhat(note: ShareNote): string {
  const what = copy.share.noteWhat;
  const kind = noteKind(note);
  if (kind === "appended") {
    const added = Math.max(1, lineCount(note.content) - lineCount(note.previous ?? ""));
    if (note.path === TEAM_INDEX) return what.index(added);
    if (note.path === TODO_LIST) return what.todos(added);
    return what.appended(sharedNoteName(note.path));
  }
  if (kind === "changed") return what.changed(sharedNoteName(note.path));
  const { folder } = splitPath(note.path);
  // The folder as a place in plain words when a team brain has it from the start, else by its own name, without the
  // number a folder of a brain starts with ("30 Resources" → "de naslag").
  const place = folder.replace(/\/$/, "").split("/").at(-1)?.replace(/^\d+\s+/, "") ?? "";
  return what.new(sharedNoteName(note.path), place ? (pick(copy.share.folders, place) ?? place) : null);
}

const lineCount = (text: string) => text.split("\n").filter((line, index, lines) => line !== "" || index < lines.length - 1).length;

function NoteView(props: { note: ShareNote; whole: boolean; open: boolean; onWhole: () => void; onOpen: () => void }) {
  const { note, whole } = props;
  const comparable = note.previous !== null;
  const foldable = useMemo(() => isFoldable(note, whole), [note, whole]);
  return (
    <li className="py-3 first:pt-0 last:pb-0" data-testid="share-note">
      {/* What it is and where it goes in one line, the whole place small under it (C1, U4); each part its own direction (A52). */}
      <div className="mb-1.5 flex flex-wrap items-start gap-x-2 gap-y-1">
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold leading-snug text-foreground" data-testid="share-note-what">
            {noteWhat(note)}
          </span>
          <span className="block break-all font-mono text-xs text-muted-foreground" data-testid="share-note-path">
            {note.path.split("/").map((part, index, parts) => (
              <Fragment key={index}>
                <bdi>{part}</bdi>
                {index < parts.length - 1 ? "/" : null}
              </Fragment>
            ))}
          </span>
        </span>
        {comparable ? (
          <Button variant="quiet" size="sm" onClick={props.onWhole}>
            {whole ? copy.share.showChanges : copy.share.showWhole}
          </Button>
        ) : null}
      </div>
      <Folded foldable={foldable} open={props.open} onToggle={props.onOpen}>
        {comparable && !whole ? <Diff note={note} /> : <WholeText content={note.content} />}
      </Folded>
    </li>
  );
}

/**
 * Name and email, asked on the card while none are set, never filled in beforehand (R9, D13, besluit C6): the
 * team sees them in what is shared. Each field says what keeps "Delen" off (A46).
 */
function AuthorFields(props: { name: string; email: string; onName: (value: string) => void; onEmail: (value: string) => void; disabled: boolean }) {
  const problems = authorProblems(props.name, props.email);
  return (
    <div className="mb-3 grid gap-3 sm:grid-cols-2">
      <Field label={copy.share.authorName} className="sm:col-span-1" error={props.name ? problems.name : null} hint={props.name ? undefined : problems.name ?? undefined}>
        {(id, describedBy) => <Input id={id} aria-describedby={describedBy} value={props.name} disabled={props.disabled} onChange={(event) => props.onName(event.target.value)} autoComplete="name" />}
      </Field>
      <Field label={copy.share.authorEmail} className="sm:col-span-1" error={props.email ? problems.email : null} hint={props.email ? undefined : problems.email ?? undefined}>
        {(id, describedBy) => <Input id={id} aria-describedby={describedBy} type="email" value={props.email} disabled={props.disabled} onChange={(event) => props.onEmail(event.target.value)} autoComplete="email" />}
      </Field>
    </div>
  );
}

/** What the card, the line after the turn and "Voor jou" refresh once a share proposal changed: the shares are among them. */
function useRefreshShares(projectId: string) {
  const refresh = useRefresh();
  return () => refresh(...ATTENTION_KEYS, keys.files(projectId));
}

/** `visible` is false while the card is mounted but hidden (the chat's Bronnen): the wait only runs while it can be seen (Y1). */
export function ShareCard(props: { share: ShareProposal; projectName: string; visible?: boolean; className?: string }) {
  const { share } = props;
  const backend = useBackend();
  const client = useQueryClient();
  const refresh = useRefreshShares(share.projectId);
  const author = useBrainAuthor();
  const [name, setName] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const hintId = useId();

  // B3: the card holds on to what it showed. When that changes (a new proposal in its place, other
  // content, another author) it says so, and a click only counts after a short wait; a card that
  // just appeared waits too, so nothing that landed under the pointer is decided unseen.
  const now = useMemo(() => shareSeen(share), [share]);
  const [seen, setSeen] = useState(now);
  const [own, setOwn] = useState<HistoryAuthor | null>(null);
  const [changes, setChanges] = useState(0);
  const [settling, setSettling] = useState(true);
  // U2: which notes the person opened, and which they chose to see whole. A change starts over: what
  // was opened was opened for other content.
  const [opened, setOpened] = useState<ReadonlySet<string>>(new Set());
  const [wholes, setWholes] = useState<ReadonlySet<string>>(new Set());
  if (!sameSeen(seen, now)) {
    setSeen(now);
    if (shareChanged(seen, now, own)) {
      setChanges(changes + 1);
      setSettling(true);
      setProblem(null);
      setOpened(new Set());
      setWholes(new Set());
    }
  }
  const toggle = (set: ReadonlySet<string>, path: string) => {
    const next = new Set(set);
    if (!next.delete(path)) next.add(path);
    return next;
  };
  const folded = foldedNotes(share.notes, wholes, opened);
  // The wait counts from the moment the card can be seen: hidden (the chat's Bronnen) or scrolled out of view
  // before it ended, it starts over once it is in view again (Y1, A52).
  const card = useRef<HTMLDivElement>(null);
  const [onScreen, setOnScreen] = useState(true);
  useEffect(() => {
    const element = card.current;
    if (!element || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver((entries) => setOnScreen(entries.some((entry) => entry.isIntersecting)));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const visible = (props.visible ?? true) && onScreen;
  useEffect(() => {
    if (!settling || !visible) return;
    const timer = setTimeout(() => setSettling(false), CHANGE_WAIT_MS);
    return () => clearTimeout(timer);
  }, [settling, changes, visible]);
  // An answer about what the card showed before a change does not belong on what it shows now.
  const latestChanges = useRef(changes);
  useEffect(() => {
    latestChanges.current = changes;
  }, [changes]);
  const deciding = useRef(false);

  const needsAuthor = share.author === null;
  // Never filled in beforehand (C6): what is set, or what the person types.
  const saved = author.data?.author ?? null;
  const shownName = name ?? saved?.name ?? "";
  const shownEmail = email ?? saved?.email ?? "";
  const authorOk = !needsAuthor || authorProblems(shownName, shownEmail).ok;
  const working = busy || share.state === "sharing";
  const canDecide = share.state === "open" && !working && !settling;
  // Nothing goes that was not opened to the end: a folded note keeps "Delen" shut (U2).
  // Known before the click from the state of the team knowledge: the team will refuse, so "Delen" is locked (P4).
  const layer = useBrain(share.projectId);
  const locked = layer?.status.state === "read_only" ? copy.share.lockedReadOnly : layer?.status.errorCode === "no_access" ? copy.share.lockedNoAccess : null;
  const canShare = canDecide && authorOk && share.notes.length > 0 && folded.length === 0 && locked === null;
  const showFirstFolded = () => {
    const body = card.current?.querySelector('[data-collapsed="true"]');
    const note = body?.closest("li");
    if (!note) return;
    // Only the chat's own scroll moves, never the app around it (V1).
    const scroller = scrollerOf(note);
    if (scroller) scrollToTop(scroller, note, NOTE_OFFSET_PX);
    note.querySelector<HTMLElement>("button[aria-expanded]")?.focus({ preventScroll: true });
  };

  const decide = async (decision: "accept" | "reject") => {
    if (deciding.current || !canDecide || (decision === "accept" && !canShare)) return;
    deciding.current = true;
    const about = changes;
    setBusy(true);
    setProblem(null);
    try {
      // The version this card showed, never a newer one: the server refuses a proposal that changed.
      let version = share.version;
      if (decision === "accept" && needsAuthor) {
        const chosen: HistoryAuthor = { name: shownName.trim(), email: shownEmail.trim() };
        setOwn(chosen);
        await backend.brains.setAuthor(chosen);
        await client.invalidateQueries({ queryKey: keys.brainAuthor });
        // The version covers the author: fetch the proposal again and decide with its new version, but
        // only when nothing else changed than the author just entered. Otherwise the card shows the change.
        const fresh = (await client.fetchQuery({ queryKey: keys.shares, queryFn: () => backend.brains.shares(), staleTime: 0 })).find((entry) => entry.id === share.id);
        if (!fresh || fresh.state !== "open" || shareChanged(shareSeen(share), shareSeen(fresh), chosen)) return;
        version = fresh.version;
      }
      const result = await backend.brains.decideShare(share.id, decision, version);
      if (result.state === "rejected") {
        // The server drops a declined proposal at once; the chat keeps the fact that nothing went to the team (U1).
        // That line is the one message about it: no toast as well (W5).
        rememberDeclined(share);
      }
    } catch (failure) {
      if (latestChanges.current === about) setProblem(errorText(failure));
    } finally {
      await refresh();
      setBusy(false);
      deciding.current = false;
    }
  };

  const sharedWith = share.author ? copy.share.as(share.author.name, share.author.email) : null;
  return (
    <Callout
      ref={card}
      inPage
      className={props.className}
      testId="share-card"
      label={copy.share.label}
      decision={share.state === "open"}
      icon={<Users />}
      title={
        // Focus lands here after "Bekijken en beslissen" (Y2): by script only, never by Tab.
        <span data-share-heading="" tabIndex={-1} className={PAGE_TITLE_FOCUS}>
          {copy.share.title(props.projectName)}
        </span>
      }
      state={
        <>
          {/* The title in its own direction, so letters that run right to left do not turn the line around (A52). */}
          <span className="block text-foreground" data-testid="share-title">
            <bdi>{share.title}</bdi>
          </span>
          {sharedWith ? <span className="block">{sharedWith}</span> : null}
          {/* What the team keeps and that nothing comes back, before the click (A54, C2, P9). */}
          <span className="block" data-testid="share-lasting">{copy.share.lasting}</span>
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
            <Button variant="primary" disabled={!canShare} aria-describedby={folded.length ? hintId : undefined} onClick={() => void decide("accept")}>
              {copy.share.share}
            </Button>
            <Button variant="ghost" disabled={!canDecide} onClick={() => void decide("reject")}>
              {copy.share.reject}
            </Button>
            {locked ? (
              <span className="flex items-center gap-1.5 text-sm text-muted-foreground [&_svg]:size-4 [&_svg]:shrink-0" data-testid="share-locked">
                <Lock aria-hidden="true" />
                {locked}
              </span>
            ) : folded.length ? (
              <Button id={hintId} variant="quiet" size="sm" onClick={showFirstFolded}>
                {copy.share.viewFirst(folded.length)}
              </Button>
            ) : !authorOk ? (
              // Why "Delen" is off, next to it (A46).
              <span className="text-sm text-muted-foreground" data-testid="share-author-first">
                {copy.team.authorFirst}
              </span>
            ) : null}
          </>
        )
      }
    >
      {changes > 0 ? (
        <p role="alert" data-testid="share-changed" className="mb-3 flex items-center gap-1.5 text-sm font-medium text-warning-foreground [&_svg]:size-4 [&_svg]:shrink-0">
          <RefreshCw aria-hidden="true" />
          {copy.share.errors.changed}
        </p>
      ) : null}
      {problem ? (
        <p role="alert" className="mb-3 text-sm text-destructive-foreground">
          {problem}
        </p>
      ) : null}
      {needsAuthor ? <AuthorFields name={shownName} email={shownEmail} onName={setName} onEmail={setEmail} disabled={working} /> : null}
      <ul className="flex flex-col divide-y divide-border">
        {share.notes.map((note) => (
          <NoteView
            key={note.path}
            note={note}
            whole={wholes.has(note.path)}
            open={opened.has(note.path)}
            onWhole={() => setWholes(toggle(wholes, note.path))}
            onOpen={() => setOpened(toggle(opened, note.path))}
          />
        ))}
      </ul>
    </Callout>
  );
}

/**
 * The lines under the turns about what became of the chat's share proposals, one list per turn on screen:
 * each proposal under the turn it was made in (U1), so a later attempt never changes what an earlier turn
 * says. `starts` is the time of each known turn's first message, `shown` how many of them are on screen (V5).
 */
export function useShareLines(projectId: string, chatId: string, starts: readonly number[], shown: number): ShareLine[][] {
  const shares = useShares();
  const declined = useDeclinedShares(projectId, chatId);
  return useMemo(() => linesByTurn(shareLines(shares.data ?? [], declined, chatId), starts, shown), [shares.data, declined, chatId, starts, shown]);
}

/**
 * What a chat's newest share came to, in one sentence (A44): the card's outcome, or that it waits, or that the
 * person declined. Null without a share. "Terwijl je weg was" shows it instead of the agent's last words.
 */
export function useShareSummary(projectId: string, chatId: string): string | null {
  const shares = useShares();
  const declined = useDeclinedShares(projectId, chatId);
  return useMemo(() => {
    const own = (shares.data ?? []).filter((share) => share.chatId === chatId && share.projectId === projectId);
    const newest = own.reduce<ShareProposal | null>((found, share) => (!found || (share.outcome?.at ?? share.at) > (found.outcome?.at ?? found.at) ? share : found), null);
    const lastDeclined = declined.reduce<DeclinedShare | null>((found, entry) => (!found || entry.decidedAt > found.decidedAt ? entry : found), null);
    const newestAt = newest ? (newest.outcome?.at ?? newest.at) : -1;
    if (lastDeclined && lastDeclined.decidedAt > newestAt) return declinedNotice(lastDeclined).text;
    if (!newest) return null;
    return shareNotice(newest)?.text ?? copy.share.need(newest);
  }, [shares.data, declined, projectId, chatId]);
}

/**
 * One quiet line under a turn about what became of its share: shared, waiting for a connection (with a
 * way to take it back), why nothing was shared and where the own version is now, or that the person
 * declined and nothing went to the team. State, not explanation (P1); a failure is red, a wait is not (C5).
 */
export function ShareTurnLine(props: { line: ShareLine }) {
  const { notice, share } = props.line;
  const backend = useBackend();
  const [busy, setBusy] = useState(false);
  const refresh = useRefreshShares(share?.projectId ?? "");
  const withdraw = async () => {
    if (busy || !share) return;
    setBusy(true);
    try {
      await backend.brains.decideShare(share.id, "reject", share.version);
      rememberDeclined(share);
    } catch (failure) {
      toast(errorText(failure), { tone: "error" });
    } finally {
      setBusy(false);
      await refresh();
    }
  };
  const icon = notice.tone === "done" ? <Check /> : notice.tone === "waiting" ? <CloudOff /> : notice.tone === "declined" ? <Ban /> : notice.tone === "blocked" ? <Lock /> : <CircleAlert />;
  return (
    <p
      className={cn("flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs [&_svg]:size-3.5", notice.tone === "problem" ? "text-destructive-foreground" : "text-subtle-foreground")}
      role="status"
      data-testid="share-turn-line"
      data-tone={notice.tone}
    >
      {icon}
      <span>{notice.text}</span>
      {notice.kept ? <span className="text-muted-foreground">{notice.kept}</span> : null}
      {notice.canWithdraw && share ? (
        <Button variant="quiet" size="sm" className="h-6" disabled={busy} onClick={() => void withdraw()}>
          {copy.share.withdraw}
        </Button>
      ) : null}
    </p>
  );
}
