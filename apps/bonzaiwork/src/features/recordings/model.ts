import { useRecordings } from "~/backend/queries";
import type { Recording } from "~/backend/types";
import { formatDuration } from "~/lib/format";

/**
 * Opnames (spec §10.4): pure helpers for the list, the detail and the sidebar badge, plus the
 * badge hook. Pure parts are covered by `model.test.ts`.
 */

/** What the row's chip says: still being processed, a report to check, checked, or failed. */
export type RecordingState = "processing" | "review" | "reviewed" | "failed";

export function recordingState(recording: Pick<Recording, "status" | "reviewed">): RecordingState {
  if (recording.status === "processing") return "processing";
  if (recording.status === "failed") return "failed";
  return recording.reviewed ? "reviewed" : "review";
}

/** A ready report nobody checked yet: what the sidebar badge counts. */
export function needsReview(recording: Pick<Recording, "status" | "reviewed">): boolean {
  return recordingState(recording) === "review";
}

export function countToReview(recordings: readonly Pick<Recording, "status" | "reviewed">[]): number {
  return recordings.filter(needsReview).length;
}

export type RecordingFilter = "all" | "review" | "project";

/** The list as shown: "Te controleren" keeps the reports to check; the others keep everything, newest first. */
export function filterRecordings<R extends Pick<Recording, "status" | "reviewed" | "recordedAt">>(recordings: readonly R[], filter: RecordingFilter): R[] {
  const kept = filter === "review" ? recordings.filter(needsReview) : [...recordings];
  return kept.sort((a, b) => b.recordedAt - a.recordedAt);
}

export type RecordingGroup<R> = { projectId: string | null; name: string; recordings: R[] };

/**
 * "Per project": one group per project, sorted by name (nl), the recordings without a project last.
 * A recording whose project is gone (removed, or not listed) counts as without project.
 */
export function groupByProject<R extends Pick<Recording, "projectId" | "recordedAt">>(
  recordings: readonly R[],
  projectName: (projectId: string) => string | null,
  noProject: string,
): RecordingGroup<R>[] {
  const groups = new Map<string | null, RecordingGroup<R>>();
  for (const recording of recordings) {
    const name = recording.projectId ? projectName(recording.projectId) : null;
    const key = name === null ? null : recording.projectId;
    const group = groups.get(key) ?? { projectId: key, name: name ?? noProject, recordings: [] };
    group.recordings.push(recording);
    groups.set(key, group);
  }
  for (const group of groups.values()) group.recordings.sort((a, b) => b.recordedAt - a.recordedAt);
  return [...groups.values()].sort((a, b) => {
    if (a.projectId === null) return 1;
    if (b.projectId === null) return -1;
    return a.name.localeCompare(b.name, "nl");
  });
}

/** A transcript timestamp: "04:07", "1:02:03" past the hour. */
export function formatClock(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const rest = total % 60;
  const two = (value: number) => String(value).padStart(2, "0");
  return hours ? `${hours}:${two(minutes)}:${two(rest)}` : `${two(minutes)}:${two(rest)}`;
}

/** The length of a meeting in the meta line, in whole minutes and the app's duration words: "42m", "1h 5m", "1h"; under a minute "1m". */
export function formatRecordingLength(seconds: number): string {
  return formatDuration(Math.max(1, Math.round(seconds / 60)) * 60_000);
}

/** Recordings whose report is ready but not checked yet: the badge on "Opnames" in the sidebar. */
export function useRecordingsToReview(): number {
  const recordings = useRecordings(null);
  return countToReview(recordings.data ?? []);
}
