import type { Project } from "~/backend/types";
import { copy } from "~/copy";
import { cn } from "~/lib/cn";

import { RecordingList } from "../recordings/recording-list";
import { PROJECT_COLUMN } from "./frame";

/**
 * Gesprekken in a project (spec §10.2): the recorded meetings of this project through the global
 * area's `RecordingList`, which also shows the locked state where the backend records nothing (P4).
 */
export function RecordingsTab(props: { project: Project }) {
  return (
    <main className="min-h-0 flex-1 overflow-y-auto" aria-label={copy.ui2.project.recordings.title} data-testid="project-recordings">
      <div className={cn(PROJECT_COLUMN, "pt-5 pb-16")}>
        <RecordingList projectId={props.project.id} />
      </div>
    </main>
  );
}
