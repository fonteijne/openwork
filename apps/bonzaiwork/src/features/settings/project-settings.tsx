import { useMemo, type ReactNode } from "react";

import { projectHasKey, useProject, useStatus } from "~/backend/queries";
import type { Project } from "~/backend/types";
import { Tabs } from "~/components/ui/tabs";
import { copy } from "~/copy";
import { href, navigate, SETTINGS_GROUPS, settingsGroupOf, type SettingsGroup, type SettingsSection } from "~/lib/router";

import { BrainTab } from "../brain/brain-tab";
import { PROJECT_COLUMN } from "../project/frame";
import { ProjectLoading, ProjectMissing } from "../project/project-page";
import { AgentGroup } from "./group-agent";
import { ProjectGroup } from "./group-project";
import { TechnischGroup } from "./group-technisch";
import { ToegangGroup } from "./group-toegang";
import { Overview } from "./overview";

// Kept for the app settings and anything else that built on the old module's exports.
export { KeyForm } from "./shared";
export { MethodsSection, SkillEditor } from "./werkwijzen";

function GroupContent(props: { project: Project; group: SettingsGroup }): ReactNode {
  switch (props.group) {
    case "project":
      return <ProjectGroup project={props.project} />;
    case "agent":
      return <AgentGroup project={props.project} />;
    case "toegang":
      return <ToegangGroup project={props.project} />;
    case "brein":
      // The brain page brings its own scroller and centred column; here it sits in the settings column.
      return (
        <div className="[&>main]:overflow-visible [&>main>div]:mx-0 [&>main>div]:max-w-none [&>main>div]:px-0 [&>main>div]:pt-0 [&>main>div]:pb-0">
          <BrainTab project={props.project} />
        </div>
      );
    case "technisch":
      return <TechnischGroup project={props.project} />;
  }
}

/**
 * The Instellingen tab of a project (spec §10.2): five groups as stone pills (Project · Agent ·
 * Toegang · Brein · Technisch), the Overzicht of the other groups' state first (S2), then the group.
 * Brein renders the brain page (knowledge, history, share and join). The band and the tab strip come
 * from the project page; an old section hash lands on its group (decision S1).
 */
export function ProjectSettingsPage(props: { projectId: string; group?: SettingsGroup; section?: SettingsSection | null }) {
  const { project, isLoading } = useProject(props.projectId);
  const status = useStatus();
  const group: SettingsGroup = props.group ?? settingsGroupOf(props.section);
  const keyAttention = project !== null && status.data !== undefined && !projectHasKey(status.data, project);
  const items = useMemo(
    () =>
      SETTINGS_GROUPS.map((entry) => ({
        value: entry,
        label:
          entry === "toegang" && keyAttention ? (
            <span className="flex items-center gap-1.5">
              {copy.settings.groups[entry]}
              <span aria-hidden="true" className="size-1.5 rounded-full bg-amber-9" />
              <span className="sr-only">{copy.settings.keyAttention}</span>
            </span>
          ) : (
            copy.settings.groups[entry]
          ),
        href: project ? href({ name: "project-settings", projectId: project.id, group: entry }) : undefined,
      })),
    [project, keyAttention],
  );

  if (!project) return isLoading ? <ProjectLoading /> : <ProjectMissing />;

  return (
    <main className="min-h-0 flex-1 overflow-y-auto" data-testid="project-settings">
      <div className={PROJECT_COLUMN}>
        <div className="flex max-w-[48rem] flex-col pt-5 pb-16">
          <Tabs<SettingsGroup> variant="stone" value={group} onValueChange={(next) => navigate({ name: "project-settings", projectId: project.id, group: next })} items={items} label={copy.settings.groupsLabel} className="mb-6" />
          {status.data?.readOnly ? <p className="mb-6 rounded-shell bg-surface-soft px-4 py-3 text-sm text-muted-foreground">{copy.settings.readOnly}</p> : null}
          <Overview project={project} group={group} />
          <GroupContent project={project} group={group} />
        </div>
      </div>
    </main>
  );
}
