import { useMemo, useState } from "react";
import { ArrowDownToLine, ArrowUpFromLine, BookOpen } from "lucide-react";

import { useBackend } from "~/backend/context";
import { useBrainAuthor, useBrainHistory, useBrains, useStatus } from "~/backend/queries";
import type { Brain, Project, RemoteCheck } from "~/backend/types";
import { OpenFolderButton } from "~/components/open-folder-button";
import { TopBar } from "~/components/top-bar";
import { Button } from "~/components/ui/button";
import { StatusChip } from "~/components/ui/chip";
import { Disclosure } from "~/components/ui/disclosure";
import { Locked, Row, Section, Skeleton } from "~/components/ui/misc";
import { ConfirmDialog } from "~/components/ui/overlay";
import { copy } from "~/copy";
import { formatDateTime } from "~/lib/format";
import { fileName } from "~/lib/tools";

import { useBrainAction } from "./actions";
import { BrainAttentionCard } from "./cards";
import { HistorySection } from "./history";
import { BrainLinkField } from "./link-field";
import { brainChip, recallTrust, teamOf, useTrustDismissed } from "./model";
import { useAddShared } from "./use-add-shared";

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
  const added = useAddShared(props.project.id);
  const ok = check?.ok ? check : null;
  return (
    <Section title={copy.brain.shared.title}>
      <form
        className="flex flex-col gap-4 py-3"
        data-testid="brain-add-shared"
        onSubmit={(event) => {
          event.preventDefault();
          if (ok && !props.readOnly) void added.add(ok.sshUrl);
        }}
      >
        <BrainLinkField
          check={check}
          onCheck={(next) => {
            setCheck(next);
            added.clearError();
          }}
          disabled={props.readOnly || added.busy}
          emptyText={copy.newProject.team.empty}
        />
        {added.error ? (
          <p className="text-sm text-destructive-foreground" role="alert" data-testid="brain-add-shared-error">
            {added.error}
          </p>
        ) : null}
        <div>
          <Button type="submit" variant="primary" disabled={props.readOnly || added.busy || !ok} data-testid="brain-add-shared-submit">
            {added.busy ? copy.brain.fetching : copy.brain.shared.add}
          </Button>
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
  const author = useBrainAuthor();
  const me = author.data?.author?.name ?? author.data?.suggested?.name ?? null;
  const team = useMemo(() => teamOf(history.data ?? [], me), [history.data, me]);
  const chip = brainChip(props.brain.status);
  const { status } = props.brain;
  // A shared layer comes from the team; Mijn agent is shared with whoever its private repository has.
  const sharing =
    status.kind === "project"
      ? team.length ? copy.brain.shared.from(team) : copy.brain.shared.fromTeam
      : status.remote === null ? copy.brain.tab.localOnly : team.length ? copy.brain.tab.sharedWith(team) : copy.brain.tab.sharedAlone;
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-sm" data-testid="brain-state" data-state={status.state}>
      <BookOpen className="size-4 shrink-0 text-subtle-foreground" aria-hidden="true" />
      <StatusChip status={chip.status} label={chip.label} className="text-sm" />
      {/* An idle chip has no glyph after the word, so the two facts need their own separator (P9). */}
      <span aria-hidden="true" className="text-subtle-foreground">·</span>
      <span className="text-muted-foreground">{sharing}</span>
    </div>
  );
}

function TrustLaterRow(props: { brain: Brain; readOnly: boolean }) {
  const { busy, run, brains } = useBrainAction(props.brain.projectId);
  const items = props.brain.status.pendingTrust;
  return (
    <Row
      label={copy.brain.tab.trustLater}
      hint={items.map((item) => copy.brain.trustKinds[item.kind](item.mcpServers)).join(", ")}
      action={
        <Button
          variant="secondary"
          size="sm"
          disabled={props.readOnly || busy !== null}
          onClick={() =>
            void run("trust", () => brains.trust(props.brain.projectId, items.map((item) => item.path)), copy.brain.trusted).then(() => recallTrust(props.brain.projectId))
          }
        >
          {copy.attention.brain.allow}
        </Button>
      }
    />
  );
}

/** Rows the state carries beyond its word: a trust question put aside, files that do not share, warnings. */
function StateRows(props: { brain: Brain; readOnly: boolean }) {
  const { status } = props.brain;
  const dismissed = useTrustDismissed(props.brain.projectId, status);
  const rows: React.ReactNode[] = [];
  if (dismissed) rows.push(<TrustLaterRow key="trust" brain={props.brain} readOnly={props.readOnly} />);
  if (status.unshared.length) {
    rows.push(
      <Row
        key="unshared"
        label={copy.brain.tab.unsharedRow(status.unshared.length)}
        hint={status.unshared.slice(0, 3).map((item) => `${fileName(item.path)} (${copy.brain.unsharedReason[item.reason]})`).join(", ")}
      />,
    );
  }
  for (const warning of status.warnings) rows.push(<Row key={warning} label={<span className="font-normal text-muted-foreground">{warning}</span>} />);
  if (!rows.length) return null;
  return <div className="border-t border-border">{rows}</div>;
}

/**
 * Facts and the rare decision behind one labelled row (P3, C3): the link, the branch, for Mijn agent
 * its folder, and for a shared layer the way to remove it. A shared layer's own folder is BonzaiWork's
 * and is never shown or opened.
 */
function TechnicalDetails(props: { brain: Brain; readOnly: boolean }) {
  const { status } = props.brain;
  const { busy, run, brains } = useBrainAction(props.brain.projectId);
  const [removing, setRemoving] = useState(false);
  const shared = status.kind === "project";
  return (
    <Disclosure label={copy.brain.technical.title} panelClassName="ps-0" testId="brain-technical">
      <div className="border-t border-border">
        {status.remote ? <Row label={copy.brain.technical.link} value={<code className="font-mono text-xs">{status.remote}</code>} /> : null}
        {status.remote ? <Row label={copy.brain.technical.branch} value={<code className="font-mono text-xs">{status.branch}</code>} /> : null}
        {shared ? null : <Row label={copy.brain.technical.folder} value={<code className="font-mono text-xs">{props.brain.path}</code>} action={<OpenFolderButton path={props.brain.path} />} />}
        <Row label={shared ? copy.brain.technical.lastUpdate : copy.brain.technical.lastSync} value={status.lastSyncAt ? formatDateTime(status.lastSyncAt) : copy.brain.never} />
        {/* The personal brain is not optional: the way to remove it is not offered. */}
        {shared ? (
          <Row
            label={copy.brain.shared.remove}
            action={
              <Button variant="secondary" size="sm" disabled={props.readOnly} onClick={() => setRemoving(true)}>
                {copy.brain.shared.remove}
              </Button>
            }
          />
        ) : null}
      </div>
      <ConfirmDialog
        open={removing}
        onOpenChange={setRemoving}
        title={copy.brain.shared.remove}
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
  const shared = status.kind === "project";
  const canShare = !shared && status.remote !== null && status.state !== "conflict" && status.state !== "error";
  const pendingShare = status.ahead > 0 || status.state === "offline";
  return (
    <>
      <TopBar
        actions={
          status.remote ? (
            <>
              <Button variant="quiet" size="sm" disabled={busy !== null || status.state === "conflict"} onClick={() => void run("update", () => brains.prepare(project.id, ""), copy.brain.updated)}>
                <ArrowDownToLine />
                {copy.brain.tab.updateNow}
              </Button>
              {canShare && pendingShare ? (
                <Button variant="secondary" size="sm" disabled={busy !== null} onClick={() => void run("share", () => brains.share(project.id), copy.brain.sharedDone)}>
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
        <StateRows brain={brain} readOnly={props.readOnly} />
      </div>
      <HistorySection projectId={project.id} readOnly={props.readOnly} restorable={!shared} />
      <TechnicalDetails brain={brain} readOnly={props.readOnly} />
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
  return <Shell>{brain ? <BrainOverview project={props.project} brain={brain} readOnly={readOnly} /> : <AddShared project={props.project} readOnly={readOnly} />}</Shell>;
}
