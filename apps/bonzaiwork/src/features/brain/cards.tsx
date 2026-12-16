import { useQueryClient } from "@tanstack/react-query";
import { useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { CircleAlert, GitMerge, Lock, ShieldQuestion, UserRoundPen, Users } from "lucide-react";

import { useBackend } from "~/backend/context";
import { keys, useBrain, useProposals, useRefreshAttention, useShares } from "~/backend/queries";
import type { IdentityFile, PreferenceProposal, ShareProposal } from "~/backend/types";
import { Button } from "~/components/ui/button";
import { Callout } from "~/components/ui/callout";
import { Textarea } from "~/components/ui/field";
import { Kbd } from "~/components/ui/misc";
import { toast } from "~/components/ui/toast";
import { copy } from "~/copy";
import { errorText } from "~/lib/errors";
import { href } from "~/lib/router";

import { useBrainAction } from "./actions";
import { attentionKind, brainRecovery, noteTitle, stoppedSentence } from "./model";
import { HostKeyConfirm, useHostChange } from "./host-key";
import { ServerSaid } from "./problem-line";
import { ShareCard } from "./share-card";
import { shareForChat } from "./share-model";
import { useStartChat } from "./start-chat";

/**
 * Chords belong to the focused card, never to `window` (brief §4): ⏎ runs the primary, esc the
 * quiet choice, and only when the key lands on the card itself, not on a control inside it.
 */
function cardKeys(chords: { enter?: () => void; escape?: () => void }) {
  return (event: KeyboardEvent<HTMLElement>) => {
    if (event.metaKey || event.ctrlKey || event.altKey || event.target !== event.currentTarget) return;
    if (event.key === "Enter" && chords.enter) {
      event.preventDefault();
      chords.enter();
    } else if (event.key === "Escape" && chords.escape) {
      event.preventDefault();
      chords.escape();
    }
  };
}

/**
 * "Laat de AI het samenvoegen" (plan §4.5): both versions go into the notes and a new chat merges
 * them with a fixed instruction; that turn's end shares it.
 */
function useMergeWithAi(projectId: string) {
  const backend = useBackend();
  const startChat = useStartChat(projectId);
  return async () => {
    const { prompt } = await backend.brains.mergeWithAi(projectId);
    if (prompt) await startChat({ title: copy.brain.mergeChatTitle, prompt });
  };
}

/**
 * The one "Actie nodig" object (brief §8): the same Callout on Vandaag, on the Brein tab and above
 * the chat composer, with its own words for a conflict ("Jij en een collega wijzigden hetzelfde") and for
 * an error ("Bijwerken is gestopt"). Nothing while the brain is fine.
 * The card is the focal element while the decision is open (T4) and names action · data · risk (P9).
 */
export function BrainAttentionCard(props: { projectId: string; /** Off on the Brein tab itself. */ link?: boolean; className?: string }) {
  const brain = useBrain(props.projectId);
  const { busy, run, brains } = useBrainAction(props.projectId);
  const merge = useMergeWithAi(props.projectId);
  const startChat = useStartChat(props.projectId);
  // A server with another key (G96): its own sentence, and the confirmation when there is something to compare.
  const host = useHostChange(brain?.status ?? null);
  if (!brain) return null;
  const { status } = brain;
  const kind = attentionKind(status);
  if (!kind) return null;
  const link = props.link === false ? undefined : <a href={href({ name: "project-brain", projectId: props.projectId })}>{status.kind === "personal" ? copy.brain.attention.openPersonal : copy.brain.attention.openBrain}</a>;
  const disabled = busy !== null;

  if (kind === "conflict") {
    const files = status.conflictFiles;
    const primary = () => void run("merge", merge, copy.brain.attention.merging);
    return (
      <Callout
        className={props.className}
        testId="brain-conflict"
        label={copy.brain.attention.label}
        decision
        tabIndex={0}
        onKeyDown={cardKeys({ enter: primary })}
        icon={<GitMerge />}
        title={status.merging ? copy.brain.mergingTitle : copy.attention.brain.conflict}
        chip={files[0] ? `${noteTitle(files[0])}${files.length > 1 ? ` +${files.length - 1}` : ""}` : undefined}
        state={status.merging ? copy.brain.attention.mergingState : copy.brain.attention.conflictState(files.length)}
        actions={
          <>
            <Button variant="primary" disabled={disabled} onClick={primary}>
              {status.merging ? copy.brain.mergeAgain : copy.brain.mergeWithAi}
              <Kbd>⏎</Kbd>
            </Button>
            <Button variant="secondary" disabled={disabled} onClick={() => void run("apart", () => brains.keepMineApart(props.projectId), files.length === 1 && files[0] ? copy.brain.keptApart(noteTitle(files[0])) : copy.brain.keptApartAll)}>
              {copy.brain.keepMineApart}
            </Button>
          </>
        }
        link={link}
      />
    );
  }

  // Issue 23: only a guarded git error takes "Herstellen"; a content error takes "Opnieuw proberen",
  // which checks the notes again and shares once they pass (a shared layer: updates).
  const recovery = brainRecovery(status);
  const recover =
    recovery === "repair"
      ? () => void run("repair", () => brains.repair(props.projectId), copy.brain.attention.repairing)
      : recovery === "retry"
        ? // A shared layer only receives: trying again updates it; Mijn agent checks the notes again and shares.
          status.kind === "shared"
          ? () => void run("update", () => brains.prepare(props.projectId, ""), copy.brain.updated)
          : () => void run("share", () => brains.share(props.projectId), status.remote ? copy.brain.keptOwn : undefined)
        : null;
  // A problem in the notes (a secret or an unsafe name) goes straight into a chat with the
  // message as its instruction; that turn's end checks the notes again and shares.
  const secrets = status.errorCode === "secret" ? (status.errorData?.secrets ?? []).map((secret) => secret.path) : [];
  const problem = !status.fixInNotes ? null : secrets.length ? { secrets } : status.error ? { said: status.error } : null;
  const stopped = stoppedSentence(status);
  const askAgent = problem
    ? () => void run("ask", () => startChat({ title: copy.attention.brain.askAgentTitle, prompt: copy.attention.brain.askAgentPrompt(status.kind === "personal", problem) }))
    : null;
  return (
    <Callout
      className={props.className}
      testId="brain-error"
      label={copy.brain.attention.label}
      // A server whose new key cannot be confirmed here, or that is still being checked, is no failure: nobody here can
      // do anything (C5, P4); only a key to compare stays a stopped update.
      tone={host && host.mode !== "confirm" ? "neutral" : "failure"}
      tabIndex={0}
      // Where the notes need fixing, the agent is what helps: it is the main action and takes Enter (review-c 5, P7).
      onKeyDown={askAgent ? cardKeys({ enter: askAgent }) : recover ? cardKeys({ enter: recover }) : undefined}
      icon={host?.mode === "nothing" || host?.mode === "unknown" ? <Lock /> : host?.mode === "checking" ? <ShieldQuestion /> : <CircleAlert />}
      title={copy.attention.brain.error}
      state={host ? host.sentence : stopped.sentence}
      actions={
        host?.keys ? (
          <HostKeyConfirm projectId={props.projectId} hostKeys={host.keys} />
        ) : recover || askAgent ? (
          <>
            {askAgent ? (
              <Button variant="primary" disabled={disabled} onClick={askAgent}>
                {copy.attention.brain.askAgent}
                <Kbd>⏎</Kbd>
              </Button>
            ) : null}
            {recover ? (
              <Button variant={askAgent ? "secondary" : "primary"} disabled={disabled} onClick={recover}>
                {recovery === "repair" ? copy.attention.brain.repair : copy.brain.retry}
                {askAgent ? null : <Kbd>⏎</Kbd>}
              </Button>
            ) : null}
          </>
        ) : undefined
      }
      link={link}
    >
      <ServerSaid sentence={host ? host.sentence : stopped.sentence} detail={stopped.detail} />
    </Callout>
  );
}

/**
 * S4: a change the nightly dream proposes to USER.md or SOUL.md. It only enters every chat after
 * the user says so, optionally reworded; the card shows what stands there now and what it becomes.
 */
function IdentityProposalCard(props: { proposal: PreferenceProposal & { file: IdentityFile }; className?: string }) {
  const { proposal } = props;
  const backend = useBackend();
  const client = useQueryClient();
  const refreshAttention = useRefreshAttention();
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(proposal.preference);
  const [busy, setBusy] = useState(false);
  const decide = async (decision: "accept" | "reject") => {
    if (busy) return;
    setBusy(true);
    try {
      await backend.brains.decide(proposal.id, decision, decision === "accept" && editing ? text.trim() : null);
      toast(decision === "accept" ? copy.brain.identity.updated(proposal.file) : copy.brain.proposal.rejected);
    } catch (failure) {
      toast(errorText(failure), { tone: "error" });
    } finally {
      setBusy(false);
      await client.invalidateQueries({ queryKey: keys.proposals });
      await refreshAttention();
    }
  };
  const canUpdate = !busy && (!editing || text.trim().length > 0);
  return (
    <Callout
      className={props.className}
      testId="brain-identity-proposal"
      label={copy.brain.identity.label[proposal.file]}
      decision
      tabIndex={0}
      onKeyDown={cardKeys({ enter: () => { if (canUpdate) void decide("accept"); }, escape: () => void decide("reject") })}
      icon={<UserRoundPen />}
      title={copy.brain.identity.title[proposal.file]}
      chip={proposal.file}
      state={proposal.reason ? copy.brain.identity.stateWith(proposal.reason) : copy.brain.identity.state}
      actions={
        <>
          <Button variant="primary" disabled={!canUpdate} onClick={() => void decide("accept")}>
            {copy.brain.identity.update}
            <Kbd>⏎</Kbd>
          </Button>
          {editing ? null : (
            <Button variant="secondary" disabled={busy} onClick={() => setEditing(true)}>
              {copy.brain.proposalEdit}
            </Button>
          )}
          <Button variant="quiet" disabled={busy} onClick={() => void decide("reject")}>
            {copy.brain.proposalReject}
            <Kbd>esc</Kbd>
          </Button>
        </>
      }
      link={<a href={href({ name: "brain" })}>{copy.brain.proposal.yourBrain}</a>}
    >
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 text-sm">
        {proposal.replaces !== null ? (
          <>
            <dt className="text-muted-foreground">{copy.brain.identity.now}</dt>
            <dd className="min-w-0">
              <del className="whitespace-pre-wrap break-words text-muted-foreground">{proposal.replaces}</del>
            </dd>
          </>
        ) : null}
        <dt className="text-muted-foreground">{proposal.replaces !== null ? copy.brain.identity.becomes : copy.brain.identity.added}</dt>
        <dd className="min-w-0">
          {editing ? (
            <Textarea aria-label={copy.brain.identity.title[proposal.file]} value={text} onChange={(event) => setText(event.target.value)} rows={3} autoFocus />
          ) : (
            <ins className="whitespace-pre-wrap break-words text-foreground no-underline">{proposal.preference}</ins>
          )}
        </dd>
      </dl>
    </Callout>
  );
}

/** Plan §7.3: a preference only enters every chat after the user says so, optionally reworded. */
export function ProposalCard(props: { proposal: PreferenceProposal; className?: string }) {
  const { file } = props.proposal;
  if (file) return <IdentityProposalCard proposal={{ ...props.proposal, file }} className={props.className} />;
  return <PreferenceProposalCard proposal={props.proposal} className={props.className} />;
}

function PreferenceProposalCard(props: { proposal: PreferenceProposal; className?: string }) {
  const backend = useBackend();
  const client = useQueryClient();
  const refreshAttention = useRefreshAttention();
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(props.proposal.preference);
  const [busy, setBusy] = useState(false);
  const decide = async (decision: "accept" | "reject") => {
    if (busy) return;
    setBusy(true);
    try {
      await backend.brains.decide(props.proposal.id, decision, decision === "accept" && editing ? text.trim() : null);
      toast(decision === "accept" ? copy.brain.proposalAdded : copy.brain.proposal.rejected);
    } catch (failure) {
      toast(errorText(failure), { tone: "error" });
    } finally {
      setBusy(false);
      await client.invalidateQueries({ queryKey: keys.proposals });
      await refreshAttention();
    }
  };
  const canAdd = !busy && (!editing || text.trim().length > 0);
  return (
    <Callout
      className={props.className}
      testId="brain-proposal"
      label={copy.brain.proposal.label}
      decision
      tabIndex={0}
      onKeyDown={cardKeys({ enter: () => { if (canAdd) void decide("accept"); }, escape: () => void decide("reject") })}
      icon={<UserRoundPen />}
      title={copy.brain.proposalTitle}
      state={props.proposal.reason ?? copy.brain.proposal.state}
      actions={
        <>
          <Button variant="primary" disabled={!canAdd} onClick={() => void decide("accept")}>
            {copy.brain.proposalAdd}
            <Kbd>⏎</Kbd>
          </Button>
          {editing ? null : (
            <Button variant="secondary" disabled={busy} onClick={() => setEditing(true)}>
              {copy.brain.proposalEdit}
            </Button>
          )}
          <Button variant="quiet" disabled={busy} onClick={() => void decide("reject")}>
            {copy.brain.proposalReject}
            <Kbd>esc</Kbd>
          </Button>
        </>
      }
      link={<a href={href({ name: "brain" })}>{copy.brain.proposal.yourBrain}</a>}
    >
      {editing ? (
        <Textarea aria-label={copy.brain.proposalTitle} value={text} onChange={(event) => setText(event.target.value)} rows={2} autoFocus />
      ) : (
        <p className="text-sm text-foreground">{props.proposal.preference}</p>
      )}
    </Callout>
  );
}

/** The newest open proposal, if any; the rest follow once it is decided. */
export function ProposalCards(props: { className?: string; /** Every proposal (Jouw brein) instead of the first. */ all?: boolean }) {
  const proposals = useProposals();
  const list = props.all ? (proposals.data ?? []) : (proposals.data ?? []).slice(0, 1);
  if (!list.length) return null;
  return (
    <>
      {list.map((proposal) => (
        <ProposalCard key={proposal.id} proposal={proposal} className={props.className} />
      ))}
    </>
  );
}

/**
 * Above the chat composer (brief §7, §8), most urgent first and one at a time: the brain's own
 * decision (a shared layer that stopped would make a share fail without saying why, B11), then a
 * preference proposal. The share proposal is not here: its card can be long and stands in the chat
 * itself (`ChatShareCard`), where the page scrolls, not in a box with a scrollbar of its own (U2).
 */
export function BrainCards(props: { projectId: string }) {
  const brain = useBrain(props.projectId);
  const kind = brain ? attentionKind(brain.status) : null;
  if (kind !== null) return <BrainAttentionCard projectId={props.projectId} />;
  return <ProposalCards />;
}

/** The share proposal this chat shows as its card: none while the brain's own decision comes first (B11). */
function useChatShare(projectId: string, chatId: string): ShareProposal | null {
  const brain = useBrain(projectId);
  const shares = useShares();
  const kind = brain ? attentionKind(brain.status) : null;
  return kind === null ? shareForChat(shares.data ?? [], chatId) : null;
}

/**
 * One line in the dock where the chat's share card is not in view (Bronnen): a proposal waits, and the
 * button goes to the card (V3). No second card: the decision is only ever made on the card itself. Only
 * while there is something to decide: a proposal being shared has nothing to review (Y11).
 */
export function SharePendingLine(props: { projectId: string; chatId: string; onShow: () => void }) {
  const share = useChatShare(props.projectId, props.chatId);
  if (share?.state !== "open") return null;
  return (
    <div className="flex items-center gap-2 px-1 text-xs text-muted-foreground" role="status" data-testid="share-pending">
      <Users className="size-3.5 shrink-0" aria-hidden="true" />
      <span className="min-w-0 flex-1 truncate text-foreground">{copy.share.pending(share.title)}</span>
      <Button variant="quiet" size="sm" onClick={props.onShow}>
        {copy.share.review}
      </Button>
    </div>
  );
}

/**
 * This chat's share proposal as a card at the end of the chat (it belongs to this chat only), unless
 * the brain's own decision comes first (B11). `onCard` is told the card's element when a proposal
 * appears, in the same layout pass as the chat places its answer, so the chat can bring the card's top
 * into view whatever loaded first (V4); and null once it is gone. `visible` is false while the chat
 * shows Bronnen: the card stays mounted, but its wait only runs while it can be seen (Y1).
 */
export function ChatShareCard(props: { projectId: string; projectName: string; chatId: string; visible?: boolean; onCard?: (card: HTMLElement | null) => void }) {
  const share = useChatShare(props.projectId, props.chatId);
  const holder = useRef<HTMLDivElement>(null);
  const id = share?.id ?? null;
  const onCard = useRef(props.onCard);
  onCard.current = props.onCard;
  useLayoutEffect(() => {
    const element = holder.current;
    if (id === null || !element) return;
    onCard.current?.(element);
    return () => onCard.current?.(null);
  }, [id]);
  if (!share) return null;
  // No key: a new proposal in the same place is a change on the same card, which says so (B3).
  return (
    <div ref={holder}>
      <ShareCard share={share} projectName={props.projectName} visible={props.visible} />
    </div>
  );
}
