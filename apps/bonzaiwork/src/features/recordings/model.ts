import { useRecordings } from "~/backend/queries";
import type { Recording } from "~/backend/types";

/**
 * Gesprekken (spec §10.4): pure helpers for the list, the detail and the sidebar badge, plus the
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

/** The length of a recording in the meta line: "42 min", "1 u 5 min", "1 u"; under a minute "1 min". */
export function formatRecordingLength(seconds: number): string {
  const minutes = Math.max(1, Math.round(seconds / 60));
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours} u ${rest} min` : `${hours} u`;
}

/** Recordings whose report is ready but not checked yet: the badge on "Gesprekken" in the sidebar. */
export function useRecordingsToReview(): number {
  const recordings = useRecordings(null);
  return countToReview(recordings.data ?? []);
}
