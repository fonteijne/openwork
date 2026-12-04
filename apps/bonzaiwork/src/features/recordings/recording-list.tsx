import { useMemo, useState } from "react";
import { Lock, Mic, RotateCw } from "lucide-react";

import { useBackend } from "~/backend/context";
import { useProjects, useRecordings } from "~/backend/queries";
import type { Recording } from "~/backend/types";
import { Button } from "~/components/ui/button";
import { StatusChip, type ChipStatus } from "~/components/ui/chip";
import { EmptyState, MetaLine, Skeleton } from "~/components/ui/misc";
import { Tabs } from "~/components/ui/tabs";
import { copy } from "~/copy";
import { cn } from "~/lib/cn";
import { formatWhen } from "~/lib/format";
import { href } from "~/lib/router";

import { countToReview, filterRecordings, formatRecordingLength, groupByProject, recordingState, type RecordingFilter, type RecordingState } from "./model";

const t = copy.ui2.global.recordings;

const CHIP: Record<RecordingState, ChipStatus> = { processing: "running", review: "waiting", reviewed: "idle", failed: "failed" };

/** The row's state as icon + word (V2, C5): "Wordt verwerkt", "Te controleren", "Gecontroleerd", "Verwerken mislukt". */
export function RecordingStatusChip(props: { recording: Pick<Recording, "status" | "reviewed">; className?: string }) {
  const state = recordingState(props.recording);
  return <StatusChip status={CHIP[state]} label={t.status[state]} className={cn("shrink-0", props.className)} />;
}

/** "27 nov 10:00 · 42 min · 3 deelnemers · Offertes 2026": the facts of a recording on one line. */
export function recordingMeta(recording: Recording, projectName: string | null | undefined, now = Date.now()): string[] {
  const parts = [formatWhen(recording.recordedAt, now), formatRecordingLength(recording.durationSeconds), t.participants(recording.participants.length)];
  // undefined: the list lives in one project and does not repeat its name.
  if (projectName !== undefined) parts.push(projectName ?? t.noProject);
  return parts;
}

/**
 * P4 for Gesprekken where the backend records nothing (live today): the screen stays, with a lock,
 * why it is not there, and who changes that. Never a pretend recording (decision 7).
 */
export function RecordingsLocked(props: { className?: string }) {
  return (
    <div className={cn("flex flex-col items-start gap-3 rounded-shell bg-surface-soft px-6 py-6", props.className)} data-testid="recordings-locked">
      <span className="flex items-center gap-2 text-lg font-semibold text-foreground">
        <Lock aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
        {t.locked}
      </span>
      <p className="max-w-prose text-base text-muted-foreground">{t.lockedBody}</p>
    </div>
  );
}

function RecordingRow(props: { recording: Recording; projectName: string | null | undefined; now: number }) {
  const { recording } = props;
  return (
    <li>
      <a
        href={href({ name: "recording", recordingId: recording.id })}
        className="flex min-h-16 items-center gap-3 border-b border-border px-2 py-2.5 transition-colors duration-100 hover:bg-hover focus-visible:rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:gap-4 sm:px-3"
        data-testid="recording-row"
      >
        <Mic aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="min-w-0 truncate text-lg text-foreground">{recording.title}</span>
          <MetaLine parts={recordingMeta(recording, props.projectName, props.now)} />
          {/* Phones: the state goes under the facts, so the title keeps the row's width. */}
          <RecordingStatusChip recording={recording} className="mt-1 self-start sm:hidden" />
        </span>
        <RecordingStatusChip recording={recording} className="max-sm:hidden" />
      </a>
    </li>
  );
}

function LoadingRows() {
  return (
    <ul className="flex flex-col" aria-busy="true" aria-label={copy.common.loading}>
      {[0, 1, 2, 3].map((index) => (
        <li key={index} className="flex min-h-16 items-center gap-4 border-b border-border px-3 py-2.5">
          <Skeleton className="size-4 rounded-full" />
          <span className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-5 w-1/2" />
            <Skeleton className="h-3.5 w-64 max-w-full" />
          </span>
          <Skeleton className="h-4 w-24" />
        </li>
      ))}
    </ul>
  );
}

/**
 * The recorded meetings, newest first (spec §10.4): on `#/gesprekken` across projects (`projectId`
 * null, with "Per project"), on a project's Gesprekken tab for that project only. Filter pills
 * Alle · Te controleren (· Per project); each row opens `#/gesprekken/:id`. Loading, empty, error and
 * locked (caps.recordings off) states are its own.
 */
export function RecordingList(props: { projectId: string | null; className?: string }) {
  const backend = useBackend();
  const recordings = useRecordings(props.projectId);
  const projects = useProjects();
  const [filter, setFilter] = useState<RecordingFilter>("all");
  const names = useMemo(() => new Map((projects.data ?? []).map((project) => [project.id, project.name] as const)), [projects.data]);
  const now = Math.floor(Date.now() / 60_000) * 60_000;

  // The caller's className pads the list; the locked box sits inside that padding with its own.
  if (!backend.capabilities.recordings)
    return (
      <div className={cn("min-w-0", props.className)}>
        <RecordingsLocked />
      </div>
    );

  const all = recordings.data ?? [];
  const across = props.projectId === null;
  const projectName = (id: string | null): string | null | undefined => (across ? (id ? (names.get(id) ?? null) : null) : undefined);
  const toReview = countToReview(all);
  const active: RecordingFilter = !across && filter === "project" ? "all" : filter;
  const shown = filterRecordings(all, active);

  const filters = [
    { value: "all" as const, label: t.filters.all, count: all.length },
    { value: "review" as const, label: t.filters.review, count: toReview },
    ...(across ? [{ value: "project" as const, label: t.filters.project }] : []),
  ];

  let body;
  if (recordings.isLoading) body = <LoadingRows />;
  else if (recordings.isError)
    body = (
      <EmptyState
        title={t.failed}
        body={t.failedBody}
        action={
          <Button variant="secondary" onClick={() => void recordings.refetch()}>
            <RotateCw />
            {t.retry}
          </Button>
        }
      />
    );
  else if (all.length === 0) body = <EmptyState icon={<Mic />} title={across ? t.empty : t.emptyProject} body={across ? t.emptyBody : t.emptyProjectBody} />;
  else if (shown.length === 0) body = <EmptyState title={t.noneToReview} body={t.noneToReviewBody} />;
  else if (active === "project")
    body = (
      <div className="flex flex-col gap-8">
        {groupByProject(shown, (id) => names.get(id) ?? null, t.noProject).map((group) => (
          <section key={group.projectId ?? "none"} aria-labelledby={`recordings-${group.projectId ?? "none"}`}>
            <h2 id={`recordings-${group.projectId ?? "none"}`} className="mb-1 text-xl font-semibold text-foreground">
              {group.projectId ? (
                <a href={href({ name: "project-recordings", projectId: group.projectId })} className="rounded-sm outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">
                  {group.name}
                </a>
              ) : (
                group.name
              )}
            </h2>
            <ul className="flex flex-col">
              {group.recordings.map((recording) => (
                <RecordingRow key={recording.id} recording={recording} projectName={undefined} now={now} />
              ))}
            </ul>
          </section>
        ))}
      </div>
    );
  else
    body = (
      <ul className="flex flex-col" aria-label={t.title}>
        {shown.map((recording) => (
          <RecordingRow key={recording.id} recording={recording} projectName={projectName(recording.projectId)} now={now} />
        ))}
      </ul>
    );

  return (
    <div className={cn("flex min-w-0 flex-col gap-5", props.className)} data-testid="recording-list">
      {all.length > 0 && !recordings.isLoading ? <Tabs<RecordingFilter> variant="stone" value={active} onValueChange={setFilter} items={filters} label={t.filtersLabel} /> : null}
      {body}
    </div>
  );
}
