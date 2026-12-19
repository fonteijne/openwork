import { lazy, Suspense, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { useBackend } from "~/backend/context";
import { usePersonalBrain, useProject } from "~/backend/queries";
import type { Project } from "~/backend/types";
import { PageHeader, TopBarHost, useDocumentTitle, type TopBarHostSlots } from "~/components/top-bar";
import { Button } from "~/components/ui/button";
import { EmptyState, Skeleton } from "~/components/ui/misc";
import { Sheet } from "~/components/ui/overlay";
import { copy } from "~/copy";
import { cn } from "~/lib/cn";
import { navigate, useRoute, type ProjectTab, type SettingsGroup, type SettingsSection } from "~/lib/router";
import { DESKTOP, useMediaQuery } from "~/lib/use-media";

import { ChatView } from "../chat/chat-view";
import { DocumentPanel } from "../chat/document-panel";
import { usePanelWidth } from "../chat/side-panel";
import { closeProjectFile, ProjectFileLinks, useOpenedFile } from "../chat/file-link";
import { ProjectHome } from "../chat/project-home";
import { FilesTab } from "./files-tab";
import { LinksTab } from "./links-tab";
import { MembersTab } from "./members-tab";
import { PROJECT_COLUMN, ProjectHeader, ProjectTabStrip, projectTabAvailable } from "./frame";
import { RecordingsTab } from "./recordings-tab";
import { ProjectRuntimeProvider } from "./runtime";
import { BackToUpdates, UpdatesTab } from "./updates-tab";

// Routines and settings are their own chunks, fetched on the first visit of that tab.
const RoutinesPage = lazy(() => import("../routines/routines-page").then((module) => ({ default: module.RoutinesPage })));
const ProjectSettingsPage = lazy(() => import("../settings/project-settings").then((module) => ({ default: module.ProjectSettingsPage })));

/** An unknown id: a not-found state inside the card; the sidebar stays (C6). */
export function ProjectMissing() {
  return (
    <div className="flex h-full flex-col">
      <PageHeader title={copy.nav.projects} />
      <EmptyState
        title={copy.project.notFound}
        action={
          <Button variant="secondary" onClick={() => navigate({ name: "projects" })}>
            {copy.project.notFoundAction}
          </Button>
        }
      />
    </div>
  );
}

/** The layout of the project home while the project loads: header, composer, cards, tabs (DESIGN.md States). */
export function ProjectLoading() {
  return (
    <div className="flex h-full flex-col overflow-hidden" aria-busy="true">
      <div className={PROJECT_COLUMN}>
        <div className="flex h-[var(--bw-header-height)] items-center border-b border-hairline">
          <Skeleton className="h-4 w-48" />
        </div>
        <div className="flex items-center gap-3.5 pt-7 pb-5 sm:pt-8 sm:pb-6">
          <Skeleton className="size-10 rounded-row" />
          <Skeleton className="h-8 w-64" />
        </div>
        <Skeleton className="mt-6 h-36 w-full max-w-[44rem] rounded-window" />
        <div className="mt-10 grid gap-4 @2xl:grid-cols-3">
          <Skeleton className="h-18 rounded-shell" />
          <Skeleton className="h-18 rounded-shell" />
          <Skeleton className="h-18 rounded-shell" />
        </div>
      </div>
    </div>
  );
}

function TabSkeleton() {
  return (
    <div className={cn(PROJECT_COLUMN, "mt-8 flex flex-col gap-4")} aria-busy="true">
      <Skeleton className="h-6 w-1/3" />
      <Skeleton className="h-14 w-full" />
      <Skeleton className="h-14 w-full" />
    </div>
  );
}

function TabContent(props: { project: Project; tab: Exclude<ProjectTab, "sessions">; routineId: string | null; showRoutines: boolean; group: SettingsGroup; section: SettingsSection | null }) {
  switch (props.tab) {
    case "recordings":
      return <RecordingsTab project={props.project} />;
    case "files":
      return <FilesTab project={props.project} />;
    case "updates":
      // `#/p/:id/routines[/:rid]` shows the full routines list or one routine inside Updates.
      return props.showRoutines ? (
        <div className="flex min-h-0 flex-1 flex-col">
          <div className={cn(PROJECT_COLUMN, "shrink-0 pt-4")}>
            <BackToUpdates project={props.project} />
          </div>
          {/* Inside the tab the routines page renders only its body, in the same 64rem column as the band. */}
          <div className="flex min-h-0 flex-1 flex-col">
            <Suspense fallback={<TabSkeleton />}>
              <RoutinesPage projectId={props.project.id} routineId={props.routineId} />
            </Suspense>
          </div>
        </div>
      ) : (
        <UpdatesTab project={props.project} />
      );
    case "members":
      return <MembersTab project={props.project} />;
    case "links":
      return <LinksTab project={props.project} />;
    case "settings":
      return (
        <Suspense fallback={<TabSkeleton />}>
          <ProjectSettingsPage projectId={props.project.id} group={props.group} section={props.section} />
        </Suspense>
      );
  }
}

/**
 * A tab other than Sessies: the header and the tab strip stay put, the tab scrolls below them.
 * Nested pages that still render a `TopBar` (routines) put their actions on the strip's row.
 */
function TabFrame(props: { project: Project; tab: ProjectTab; personal: boolean; children: ReactNode }) {
  const [leading, setLeading] = useState<HTMLElement | null>(null);
  const [actions, setActions] = useState<HTMLElement | null>(null);
  const slots = useMemo<TopBarHostSlots>(() => ({ leading, actions }), [leading, actions]);
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className={cn(PROJECT_COLUMN, "shrink-0")}>
        <ProjectHeader project={props.project} personal={props.personal} />
        <ProjectTabStrip
          project={props.project}
          tab={props.tab}
          personal={props.personal}
          actions={
            <div className="flex shrink-0 items-center gap-2 pb-1 empty:hidden">
              <div ref={setLeading} className="flex items-center empty:hidden" />
              <div ref={setActions} className="flex items-center gap-2 empty:hidden" />
            </div>
          }
        />
      </div>
      <TopBarHost.Provider value={slots}>
        <div className="flex min-h-0 flex-1 flex-col">{props.children}</div>
      </TopBarHost.Provider>
    </div>
  );
}

/**
 * A project (spec §10.2, sketch 01): a session (`chatId`), or the project page with its sand band
 * and tabs. A document opened from the page (recent documents, Bestanden, a link in a file) shows as
 * a right column inside the card, a sheet on smaller screens; the path lives in the hash
 * (`?bestand=`), so it survives a reload.
 */
export function ProjectPage(props: { projectId: string; tab: ProjectTab; chatId: string | null; routineId: string | null; group: SettingsGroup; section: SettingsSection | null }) {
  const { project, isLoading } = useProject(props.projectId);

  if (!project) return isLoading ? <ProjectLoading /> : <ProjectMissing />;

  return (
    <ProjectRuntimeProvider projectId={project.id}>
      {props.chatId ? (
        <ProjectFileLinks project={project} chatId={props.chatId}>
          <ChatView key={props.chatId} project={project} chatId={props.chatId} />
        </ProjectFileLinks>
      ) : (
        // A new project starts at the top of its page.
        <ProjectTabs key={project.id} project={project} tab={props.tab} routineId={props.routineId} group={props.group} section={props.section} />
      )}
    </ProjectRuntimeProvider>
  );
}

function ProjectTabs(props: { project: Project; tab: ProjectTab; routineId: string | null; group: SettingsGroup; section: SettingsSection | null }) {
  const { project } = props;
  // Mijn agent is a page of its own kind (besluit C5): without the parts that only a project has (A19).
  const personal = usePersonalBrain()?.projectId === project.id;
  const { teamKnowledge } = useBackend().capabilities;
  const tab: ProjectTab = projectTabAvailable(props.tab, personal, teamKnowledge) ? props.tab : "sessions";
  const desktop = useMediaQuery(DESKTOP);
  const opened = useOpenedFile(project.id);
  // The routines route is the Updates tab showing its routines.
  const showRoutines = useRoute().name === "project-routines";
  useDocumentTitle(`${copy.project.tabs[tab]} · ${project.name}`);

  // A document belongs to the tab it was opened from: switching tabs closes it, so it does not
  // squeeze Leden, Links or Instellingen. A reload or a direct link keeps it (same tab).
  const previousTab = useRef(tab);
  useLayoutEffect(() => {
    if (previousTab.current === tab) return;
    previousTab.current = tab;
    closeProjectFile();
  }, [tab]);

  const panel = opened ? <DocumentPanel project={project} chatId={null} path={opened} onClose={closeProjectFile} /> : null;
  const [panelWidth] = usePanelWidth();

  return (
    <ProjectFileLinks project={project} chatId={null}>
      <div className="flex h-full min-h-0" data-testid="project-page">
        {/* A container: with the document panel open the column narrows, and the cards and band follow it. */}
        <div className="@container flex min-w-0 flex-1 flex-col">
          {tab === "sessions" ? (
            <ProjectHome project={project} band={<ProjectHeader project={project} personal={personal} />} tabs={<ProjectTabStrip project={project} tab={tab} personal={personal} />} />
          ) : (
            <TabFrame project={project} tab={tab} personal={personal}>
              <TabContent project={project} tab={tab} routineId={props.routineId} showRoutines={showRoutines} group={props.group} section={props.section} />
            </TabFrame>
          )}
        </div>
        {panel && desktop ? (
          <aside style={{ width: panelWidth }} className="my-3 me-3 flex max-w-[50%] shrink-0 flex-col overflow-hidden rounded-card border border-line bg-panel">
            {panel}
          </aside>
        ) : null}
        <Sheet open={Boolean(panel) && !desktop} onOpenChange={(open) => !open && closeProjectFile()} side="right" label={copy.ui2.session.document.label} className="w-[min(100vw,36rem)] bg-panel">
          {panel}
        </Sheet>
      </div>
    </ProjectFileLinks>
  );
}
