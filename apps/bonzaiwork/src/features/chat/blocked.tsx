import { KeyRound } from "lucide-react";

import { projectHasKey, useStatus } from "~/backend/queries";
import type { AppStatus, Project } from "~/backend/types";
import { TEXT_LINK } from "~/components/ui/button";
import { copy } from "~/copy";
import { href } from "~/lib/router";

/** "Connect access code", to where the missing key goes: your own in Settings when each person brings one, else the project's ("Toegang", brief §6). */
export function KeyLink(props: { projectId: string; className?: string }) {
  const status = useStatus();
  const userMode = status.data?.keyMode === "user";
  return (
    <a
      className={props.className ?? TEXT_LINK}
      href={userMode ? href({ name: "settings", group: "toegang" }) : href({ name: "project-settings", projectId: props.projectId, group: "toegang" })}
    >
      {copy.keys.link}
    </a>
  );
}

/** C5: blocked is not an error. Neutral, with what to do and where. */
export function KeyBlocked(props: { projectId: string }) {
  const status = useStatus();
  return (
    <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-muted-foreground">
      <KeyRound className="size-4 shrink-0" />
      <span>{status.data?.keyMode === "user" ? copy.keys.userMissing : copy.keys.projectMissing}</span>
      <KeyLink projectId={props.projectId} />
    </span>
  );
}

/** Why this project cannot chat right now, if it cannot: without a key. Every project has all of its key's models. */
export function chatBlocked(status: AppStatus | undefined, project: Project) {
  if (!projectHasKey(status, project)) return <KeyBlocked projectId={project.id} />;
  return undefined;
}
