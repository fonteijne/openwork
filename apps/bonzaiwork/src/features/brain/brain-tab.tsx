import { useId, useMemo, useState } from "react";
import { ArrowDownToLine, ArrowUpFromLine, BookOpen, LoaderCircle, Lock, WifiOff } from "lucide-react";

import { useBackend } from "~/backend/context";
import { useBrainHistory, useBrains, useStatus } from "~/backend/queries";
import type { Brain, Project, RemoteCheck } from "~/backend/types";
import { OpenFolderButton } from "~/components/open-folder-button";
import { TopBar } from "~/components/top-bar";
import { Button } from "~/components/ui/button";
import { StatusChip } from "~/components/ui/chip";
import { Disclosure } from "~/components/ui/disclosure";
import { Locked, Row, Section, Skeleton } from "~/components/ui/misc";
import { ConfirmDialog } from "~/components/ui/overlay";
import { Tooltip } from "~/components/ui/tooltip";
import { copy } from "~/copy";
import { problemCopy } from "~/copy/problems";
import { formatDateTime, relativeTime } from "~/lib/format";
import { fileName } from "~/lib/tools";

import { absoluteFilePath } from "../chat/sidecar";
import { humanize } from "../settings/shared";
import { useBrainAction } from "./actions";
import { BrainAttentionCard } from "./cards";
import { HistorySection } from "./history";
import { BrainLinkField, linkWaitReason, type LinkState } from "./link-field";
import { useBrainChip } from "./host-key";
import { linkOf, teamOf } from "./model";
import { ProblemLine } from "./problem-line";
import { ProjectHistories } from "./project-history";
import { useAddShared } from "./use-add-shared";

/** "Klantmail schrijven" for ".opencode/skills/klantmail-schrijven/SKILL.md" or "commands/samenvatten.md": a werkwijze by its name. */
function methodName(path: string): string {
  const parts = path.split("/");
  const name = parts.at(-1) === "SKILL.md" ? (parts.at(-2) ?? path) : (parts.at(-1) ?? path).replace(/\.md$/i, "");
  return humanize(name);
}

/** The group's body: it sits in the settings column of the project, which scrolls and sets the width. */
function Shell(props: { children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-8" aria-label={copy.brain.tab.label}>
      {props.children}
    </section>
  );
}

// ---------------------------------------------------------------------------
// No shared layer yet (delen-op-verzoek fase 3, weg c): the link, and one button
// ---------------------------------------------------------------------------

function AddShared(props: { project: Project; readOnly: boolean }) {
  const [check, setCheck] = useState<RemoteCheck | null>(null);
  const [linkState, setLinkState] = useState<LinkState>("empty");
  const added = useAddShared(props.project.id);
  const ok = check?.ok ? check : null;
  // An empty place is set up, not fetched (A4): the button, its busy word and the toast say so.
  const empty = ok?.empty ?? false;
  const waitReason = props.readOnly || added.busy ? null : linkWaitReason(linkState);
  return (
    <Section title={copy.brain.shared.title}>
      <form
        className="flex flex-col gap-4 py-3"
        data-testid="brain-add-shared"
        onSubmit={(event) => {
          event.preventDefault();
          if (ok && !props.readOnly) void added.add(ok.sshUrl, { empty: ok.empty });
        }}
      >
        <BrainLinkField
          check={check}
          onCheck={(next) => {
            setCheck(next);
            added.clearError();
          }}
          onStateChange={setLinkState}
          stale={added.error !== null}
          disabled={props.readOnly || added.busy}
          emptyText={copy.newProject.team.empty}
        />
        {added.error ? <ProblemLine sentence={added.error.sentence} detail={added.error.detail} testId="brain-add-shared-error" /> : null}
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" variant="primary" disabled={props.readOnly || added.busy || !ok} data-testid="brain-add-shared-submit">
            {empty ? (added.busy ? copy.brain.shared.settingUp : copy.brain.shared.setUp) : added.busy ? copy.brain.shared.adding : copy.brain.shared.add}
          </Button>
          {/* Why the button is off, next to it (A7). */}
          {waitReason ? (
            <span className="text-sm text-muted-foreground" data-testid="brain-add-shared-wait">
              {waitReason}
            </span>
          ) : null}
        </div>
      </form>
    </Section>
  );
}

// ---------------------------------------------------------------------------
// A brain: state line, Actie nodig, history, technical details
// ---------------------------------------------------------------------------

/** One line: the state as icon + word, then who shares it (names from the history; P1). */
function StateLine(props: { brain: Brain }) {
  const history = useBrainHistory(props.brain.projectId);
  const team = useMemo(() => teamOf(history.data ?? []), [history.data]);
  const chip = useBrainChip(props.brain.status);
  const { status } = props.brain;
  // Without a connection the team knowledge says when it was last updated and that it goes on by itself (A23).
  if (status.kind === "shared" && status.state === "offline") {
    return (
      <p className="flex min-w-0 items-start gap-2 text-sm text-foreground" data-testid="brain-state" data-state={status.state}>
        <WifiOff className="mt-0.5 size-4 shrink-0 text-subtle-foreground" aria-hidden="true" />
        {copy.brain.shared.offline(status.lastSyncAt ? relativeTime(status.lastSyncAt) : null)}
      </p>
    );
  }
  // The team knowledge comes from the team; Mijn agent is shared with whoever its own place online has.
  const sharing =
    status.kind === "shared"
      ? team.length ? copy.brain.shared.from(team) : copy.brain.shared.fromTeam
      : status.remote === null ? copy.brain.tab.localOnly : team.length ? copy.brain.tab.sharedWith(team) : copy.brain.tab.sharedAlone;
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-sm" data-testid="brain-state" data-state={status.state}>
      <BookOpen className="size-4 shrink-0 text-subtle-foreground" aria-hidden="true" />
      {/* One line from the copy (review-b 1): the state and who, in the chip after its glyph. */}
      <StatusChip status={chip.status} label={copy.brain.tab.stateLine(chip.label, sharing)} className="text-sm" />
    </div>
  );
}

/**
 * Rows the state carries beyond its word: files that do not share, werkwijzen of the team that are not loaded
 * (A27), and what was kept from the team's folder (A28), each in the app's own sentence when the
 * server names it with a code (A29, B1.3).
 */
export function StateRows(props: { brain: Brain; project: Project }) {
  const { status } = props.brain;
  const rows: React.ReactNode[] = [];
  const files = status.unshared.flatMap((item) => (item.reason === "not_markdown" || item.reason === "too_large" ? [{ path: item.path, reason: item.reason }] : []));
  if (files.length) {
    rows.push(
      <Row
        key="unshared"
        label={copy.brain.tab.unsharedRow(files.length)}
        hint={files.slice(0, 3).map((item) => copy.brain.unsharedFile(fileName(item.path), copy.brain.unsharedReason[item.reason])).join(", ")}
      />,
    );
  }
  // A werkwijze that does not go along says why, in one sentence each (A30).
  for (const item of status.unshared) {
    if (item.reason !== "unreadable_header" && item.reason !== "runs_code") continue;
    rows.push(<Row key={`method:${item.path}`} label={<span className="font-normal text-foreground">{copy.brain.methodNotShared[item.reason](methodName(item.path))}</span>} />);
  }
  // A werkwijze of the team that is not loaded (A27); the names behind "Technische details".
  const skipped = props.brain.link?.skipped ?? [];
  if (skipped.length) {
    rows.push(
      <div key="skipped" className="border-b border-border py-2.5 last:border-b-0" data-testid="brain-skipped">
        <p className="text-sm text-foreground">{copy.brain.shared.skipped(skipped.length)}</p>
        <Disclosure label={copy.brain.technical.title} size="sm" panelClassName="ps-1">
          <ul className="flex flex-col gap-0.5">
            {skipped.map((item) => (
              <li key={`${item.kind}:${item.name}`}>
                <code className="font-mono text-xs">{item.name}</code>
              </li>
            ))}
          </ul>
        </Disclosure>
      </div>,
    );
  }
  // The team knowledge that is not (wholly) in the project, and what to do (A29).
  const blockedBy = props.brain.link?.blockedBy ?? null;
  if (blockedBy) {
    rows.push(<Row key="blocked" label={<span className="font-normal text-foreground" data-testid="brain-link-blocked">{problemCopy.linkBlocked[blockedBy]}</span>} />);
  }
  // Advice beside the brain, in the app's own sentence per code (B1.3); copies kept apart can be opened (A28).
  for (const notice of status.notices) {
    const folder = notice.code === "kept_shared" || notice.code === "kept_copies" ? notice.folder : null;
    rows.push(
      <Row
        key={notice.code}
        label={<span className="font-normal text-foreground">{problemCopy.notices[notice.code]}</span>}
        action={folder ? <OpenFolderButton path={notice.code === "kept_shared" ? absoluteFilePath(props.project, folder) : `${props.brain.path}/${folder}`} /> : undefined}
      />,
    );
  }
  if (!rows.length) return null;
  return <div className="border-t border-border" data-testid="brain-state-rows">{rows}</div>;
}

/**
 * Facts and the rare decision behind one labelled row (P3, C3): the link, the branch, for Mijn agent
 * its folder, and for a shared layer the way to remove it. A shared layer's own folder is BonzaiWork's
 * and is never shown or opened.
 */
function TechnicalDetails(props: { project: Project; brain: Brain; readOnly: boolean }) {
  const { status } = props.brain;
  const { busy, run, brains } = useBrainAction(props.brain.projectId);
  const [removing, setRemoving] = useState(false);
  const shared = status.kind === "shared";
  const link = linkOf(status);
  return (
    <Disclosure label={copy.brain.technical.title} panelClassName="ps-0" testId="brain-technical">
      <div className="border-t border-border">
        {/* The link as the user pasted it; no branch (A21). */}
        {link ? <Row label={copy.brain.technical.link} value={<code className="font-mono text-xs">{link}</code>} /> : null}
        {shared ? null : <Row label={copy.brain.technical.folder} value={<code className="font-mono text-xs">{props.brain.path}</code>} action={<OpenFolderButton path={props.brain.path} />} />}
        <Row label={shared ? copy.brain.technical.lastUpdate : copy.brain.technical.lastSync} value={status.lastSyncAt ? formatDateTime(status.lastSyncAt) : copy.brain.never} />
        {/* The personal brain is not optional: the way to remove it is not offered. */}
        {shared ? (
          <Row
            label={copy.brain.shared.removeLabel}
            action={
              <Button variant="secondary" size="sm" disabled={props.readOnly} onClick={() => setRemoving(true)}>
                {copy.brain.shared.removeAction}
              </Button>
            }
          />
        ) : null}
      </div>
      <ConfirmDialog
        open={removing}
        onOpenChange={setRemoving}
        title={copy.brain.shared.removeTitle(props.project.name)}
        body={copy.brain.shared.removeBody}
        confirmLabel={copy.brain.shared.remove}
        busy={busy !== null}
        onConfirm={() => void run("remove", () => brains.unregister(props.brain.projectId), copy.brain.shared.removed).then(() => setRemoving(false))}
      />
    </Disclosure>
  );
}

function BrainOverview(props: { project: Project; brain: Brain; readOnly: boolean }) {
  const { brain, project } = props;
  const { status } = brain;
  const { busy, run, brains } = useBrainAction(project.id);
  // A shared layer only receives: "Nu bijwerken" is all it has. Mijn agent with a private repository shares too.
  const shared = status.kind === "shared";
  const canShare = !shared && status.remote !== null && status.state !== "conflict" && status.state !== "error";
  const pendingShare = status.ahead > 0 || status.state === "offline";
  // "Nu bijwerken" cannot help while bijwerken stopped on something someone must solve first: off, with why
  // (review-d 7, P4). Without a connection it stays on: once it is back, it is the way to try again now (M1).
  const updateOff = status.state === "error" ? copy.brain.tab.updateStopped : null;
  const updating = busy === "update" || status.state === "syncing";
  const updateWhyId = useId();
  return (
    <>
      <TopBar
        actions={
          status.remote ? (
            <>
              {updateOff !== null ? (
                // Stopped: locked like every locked button in the app, a lock in its place (P4, as "Taak toevoegen"); a
                // disabled button takes no pointer events, so the wrapper carries the tooltip and the description the reason.
                <Tooltip label={updateOff}>
                  <span className="inline-flex">
                    <Button variant="quiet" size="sm" disabled aria-describedby={updateWhyId} data-testid="brain-update-now">
                      <Lock />
                      {copy.brain.tab.updateNow}
                    </Button>
                    <span id={updateWhyId} className="sr-only">
                      {updateOff}
                    </span>
                  </span>
                </Tooltip>
              ) : (
                // Off while it is already being brought up to date (A25); afterwards the state line says "Bijgewerkt zojuist".
                <Tooltip label={copy.brain.tab.updateNow}>
                  <Button
                    variant="quiet"
                    size="sm"
                    disabled={busy !== null || status.state === "conflict" || updating}
                    onClick={() => void run("update", () => brains.prepare(project.id, ""), copy.brain.updated)}
                    data-testid="brain-update-now"
                  >
                    {updating ? <LoaderCircle className="animate-spin motion-reduce:animate-none" /> : <ArrowDownToLine />}
                    {updating ? copy.brain.tab.updating : copy.brain.tab.updateNow}
                  </Button>
                </Tooltip>
              )}
              {canShare && pendingShare ? (
                <Button variant="secondary" size="sm" disabled={busy !== null} onClick={() => void run("share", () => brains.share(project.id), copy.brain.keptOwn)}>
                  <ArrowUpFromLine />
                  {status.state === "offline" || status.state === "read_only" ? copy.brain.retry : copy.brain.tab.shareNow}
                </Button>
              ) : null}
            </>
          ) : undefined
        }
      />
      <div className="flex flex-col gap-4">
        <StateLine brain={brain} />
        <BrainAttentionCard projectId={project.id} link={false} />
        <StateRows brain={brain} project={project} />
      </div>
      {shared ? <ProjectHistories projectId={project.id} readOnly={props.readOnly} shared /> : <HistorySection projectId={project.id} readOnly={props.readOnly} restorable />}
      <TechnicalDetails project={props.project} brain={brain} readOnly={props.readOnly} />
    </>
  );
}

/**
 * Project · Brein (brief §6, §8): a project without a shared layer gets the link and one button,
 * "Gedeelde laag toevoegen". With one: the state line with the team, the one "Actie nodig" object
 * on top when the user has to act, the team's history, and the facts and the way to remove it
 * behind "Technische details" (P3). Mijn agent keeps its own overview. With brains off the section
 * stays visible with a lock and the reason (P4, C5).
 */
export function BrainTab(props: { project: Project }) {
  const backend = useBackend();
  const status = useStatus();
  const brains = useBrains();
  const readOnly = status.data?.readOnly ?? false;
  const brain = (brains.data ?? []).find((entry) => entry.projectId === props.project.id) ?? null;

  if (!backend.capabilities.brains) {
    return (
      <Shell>
        <Section title={copy.brain.shared.title}>
          <Row label={copy.brain.shared.add} value={<Locked>{copy.brain.locked}</Locked>} />
        </Section>
      </Shell>
    );
  }
  if (brains.isLoading) {
    return (
      <Shell>
        <div className="flex flex-col gap-3" aria-hidden="true">
          <Skeleton className="h-6 w-2/3" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-5/6" />
        </div>
      </Shell>
    );
  }
  return (
    <Shell>
      {brain ? (
        <BrainOverview project={props.project} brain={brain} readOnly={readOnly} />
      ) : (
        <>
          <AddShared project={props.project} readOnly={readOnly} />
          <ProjectHistories projectId={props.project.id} readOnly={readOnly} shared={false} />
        </>
      )}
    </Shell>
  );
}
