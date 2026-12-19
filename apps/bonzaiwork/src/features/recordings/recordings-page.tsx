import { PageHeader } from "~/components/top-bar";
import { copy } from "~/copy";

import { RecordingList } from "./recording-list";

/**
 * Opnames `#/opnames` (spec §10.4): every recorded meeting across projects, with its report
 * and transcript one click away. Where recordings do not exist yet the list shows the lock (P4).
 */
export function RecordingsPage() {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <main className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto" data-testid="recordings-page">
        <div className="mx-auto w-full max-w-5xl">
          <PageHeader title={copy.ui2.global.recordings.title} />
          <RecordingList projectId={null} className="px-4 pb-12 sm:px-8" />
        </div>
      </main>
    </div>
  );
}
