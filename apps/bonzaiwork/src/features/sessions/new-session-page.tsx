import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, FolderPlus, Info, Lock, TriangleAlert } from "lucide-react";

import { projectHasKey, projectModels, startModel, useAllSessions, useSessionAgent, useStatus } from "~/backend/queries";
import type { Chat, Project } from "~/backend/types";
import { ProjectIcon } from "~/components/project-icon";
import { SessionStatusIcon, sessionGlyph, sessionGlyphWord } from "~/components/session-status";
import { PAGE_COLUMN, PageHeader } from "~/components/top-bar";
import { Button, TEXT_LINK } from "~/components/ui/button";
import { Menu, MenuItem, MenuLabel } from "~/components/ui/menu";
import { Tooltip } from "~/components/ui/tooltip";
import { StatusChip, type ChipStatus } from "~/components/ui/chip";
import { EmptyState, MetaLine, Skeleton } from "~/components/ui/misc";
import { copy } from "~/copy";
import { cn } from "~/lib/cn";
import { href, navigate } from "~/lib/router";
import { FOCUS_COMPOSER_EVENT } from "~/lib/shortcuts";
import { SMALL_UP, useMediaQuery } from "~/lib/use-media";

import { chatBlocked } from "../chat/blocked";
import { Composer, type ComposerHandle, type ComposerSubmit } from "../chat/composer";
import { useStartSession } from "../chat/first-message";
import { projectChipStatus, useSidebarProjects } from "../projects/use-listed-projects";
import { useUi } from "../shell/ui-store";
import { sessionTitle, sessionWhen, startProject } from "./sessions-model";

const t = copy.ui2.shell.newSessionPage;

/** Rows under "Recente sessies" and project pills under "Begin in". */
const RECENT_ROWS = 5;
const QUICK_PICKS = 6;

/** The status word next to a project in the menu, as in the project switcher: a lock and "Geen key" first (P4). */
function ProjectStatus(props: { status: ChipStatus }) {
  if (props.status === "idle") return null;
  return <StatusChip status={props.status} label={props.status === "locked" ? copy.shell.status.locked : undefined} className="shrink-0 text-xs" />;
}

/**
 * The project pill in the composer: which project the session starts in, a menu to choose another.
 * The menu shows each project's status, so a project without a key is visibly locked before it is
 * picked. On a phone the pill stays narrow, so the composer's own controls keep their room.
 */
function ProjectPill(props: { project: Project; projects: readonly Project[]; status: (project: Project) => ChipStatus; onPick: (project: Project) => void }) {
  return (
    <Menu
      align="start"
      trigger={
        <Button variant="outline" size="md" aria-label={t.projectPill(props.project.name)} data-testid="new-session-project" className="max-w-64 gap-2 ps-2.5 max-sm:max-w-36">
          <ProjectIcon icon={props.project.icon} color={props.project.color} size="sm" />
          <span className="min-w-0 truncate">{props.project.name}</span>
          <ChevronDown className="text-subtle-foreground" />
        </Button>
      }
    >
      <MenuLabel>{t.chooseProject}</MenuLabel>
      {props.projects.map((project) => (
        <MenuItem key={project.id} icon={<ProjectIcon icon={project.icon} color={project.color} size="sm" />} checked={project.id === props.project.id} onClick={() => props.onPick(project)}>
          <span className="flex min-w-0 items-center gap-2">
            <span className="min-w-0 truncate">{project.name}</span>
            <ProjectStatus status={props.status(project)} />
          </span>
        </MenuItem>
      ))}
    </Menu>
  );
}

function RecentRow(props: { chat: Chat; projectName: string | null }) {
  const { chat } = props;
  const glyph = sessionGlyph(chat.status, false);
  return (
    <li>
      <a
        href={href({ name: "project", projectId: chat.projectId, chatId: chat.id })}
        className="flex min-h-12 items-center gap-3 border-b border-border px-2 py-2 transition-colors duration-100 hover:bg-hover focus-visible:rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <SessionStatusIcon status={glyph} className="text-ink-muted" />
        <span className="min-w-0 flex-1 truncate text-base text-foreground">{sessionTitle(chat)}</span>
        <MetaLine parts={[props.projectName, sessionWhen(chat.updatedAt, { grouped: false }), sessionGlyphWord(glyph)]} className="shrink-0 max-sm:hidden" />
      </a>
    </li>
  );
}

/**
 * "Nieuw gesprek" (`#/nieuw[/:projectId]`, spec §10.5): one big composer that starts a session in
 * the chosen project (the route's, else the last one, else the first), the recent sessions to go
 * back to, and the projects to start in. The session opens with its first message (P11) and gets
 * a tab.
 */
export function NewSessionPage(props: { projectId: string | null }) {
  const status = useStatus();
  const lastProjectId = useUi((state) => state.lastProjectId);
  const startSession = useStartSession();
  const setNewProject = useUi((state) => state.setNewProject);
  const { projects, summaries, isLoading } = useSidebarProjects();
  const sessions = useAllSessions();
  const smallUp = useMediaQuery(SMALL_UP);
  const composer = useRef<ComposerHandle>(null);
  const project = startProject(projects, props.projectId, lastProjectId);
  // `#/nieuw/<id>` for a project that is gone or archived: the page starts elsewhere and says so.
  const routeMissing = !isLoading && props.projectId !== null && project !== null && project.id !== props.projectId;
  const projectStatus = (entry: Project): ChipStatus => projectChipStatus(projectHasKey(status.data, entry), summaries.get(entry.id));
  const [choice, setChoice] = useState<{ projectId: string | null; model: string | null }>({ projectId: null, model: null });
  // The model belongs to the project it was picked in.
  const own = choice.projectId === (project?.id ?? null) ? choice : { projectId: project?.id ?? null, model: null };
  const agent = useSessionAgent(project?.id ?? null);
  const effectiveModel = project ? (own.model ?? startModel(status.data, project)) : null;

  useEffect(() => {
    const focus = () => composer.current?.focus();
    window.addEventListener(FOCUS_COMPOSER_EVENT, focus);
    return () => window.removeEventListener(FOCUS_COMPOSER_EVENT, focus);
  }, []);

  const names = useMemo(() => new Map(projects.map((entry) => [entry.id, entry.name] as const)), [projects]);
  const recent = useMemo(() => (sessions.data ?? []).filter((chat) => !chat.archived && names.has(chat.projectId)).slice(0, RECENT_ROWS), [sessions.data, names]);
  const picks = projects.slice(0, QUICK_PICKS);

  const pick = (next: Project) => {
    navigate({ name: "new-session", projectId: next.id }, { replace: true });
    composer.current?.focus();
  };

  // The session opens with the message already in it (P11); a failed send keeps the words in its composer.
  const submit = (input: ComposerSubmit): Promise<boolean> =>
    project && effectiveModel
      ? startSession(project, { text: input.text, model: effectiveModel, agent, attachments: input.attachments, command: input.command, skills: input.skills }, { fromComposer: true })
      : Promise.resolve(false);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <main className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto" data-testid="new-session-page">
        <div className={PAGE_COLUMN}>
          <PageHeader title={t.title} />
          <div className="flex flex-col gap-10 px-4 pb-12 sm:px-8">
            {isLoading ? (
              <div className="flex flex-col gap-4" aria-busy="true" aria-label={copy.boot.connecting}>
                <Skeleton className="h-40 w-full rounded-window" />
                <Skeleton className="h-8 w-64 rounded-full" />
              </div>
            ) : !project ? (
              <EmptyState
                icon={<FolderPlus />}
                title={t.noProjects}
                body={t.noProjectsBody}
                action={
                  <Button variant="primary" disabled={status.data?.readOnly} onClick={() => setNewProject(true)}>
                    {t.newProject}
                  </Button>
                }
              />
            ) : (
              <>
                <div className="flex flex-col gap-4">
                  {routeMissing ? (
                    <p role="status" className="flex items-start gap-2 rounded-shell bg-surface-soft px-4 py-3 text-sm text-foreground">
                      <Info className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                      <span className="min-w-0">{t.missingProject(project.name)}</span>
                    </p>
                  ) : null}
                  <Composer
                    // A new composer per project: its draft and pickers are that project's.
                    key={project.id}
                    ref={composer}
                    project={project}
                    chatId={null}
                    running={false}
                    model={effectiveModel}
                    models={projectModels(status.data, project)}
                    onModelChange={(model) => setChoice({ ...own, model })}
                    onSubmit={submit}
                    onStop={() => undefined}
                    blocked={chatBlocked(status.data, project)}
                    autoFocus={smallUp}
                    placeholder={t.placeholderIn(project.name)}
                    size={smallUp ? "large" : "default"}
                    keepUntilSent
                    leading={<ProjectPill project={project} projects={projects} status={projectStatus} onPick={pick} />}
                  />
                  {picks.length > 1 ? (
                    <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t.quickPick}>
                      <span className="me-1 text-sm text-muted-foreground" aria-hidden="true">
                        {t.quickPick}
                      </span>
                      {picks.map((entry) => {
                        const selected = entry.id === project.id;
                        const locked = projectStatus(entry) === "locked";
                        const chip = (
                          <Button
                            key={entry.id}
                            variant="outline"
                            size="md"
                            aria-pressed={selected}
                            aria-label={locked ? `${entry.name}, ${copy.ui2.shell.gateway.noKey}` : undefined}
                            onClick={() => pick(entry)}
                            className={cn(locked ? "max-w-80" : "max-w-56", "gap-2 ps-2.5", selected && "border-transparent bg-accent-soft text-accent shadow-none hover:border-transparent hover:bg-accent-soft")}
                          >
                            <ProjectIcon icon={entry.icon} color={entry.color} size="sm" />
                            <span className="min-w-0 truncate">{entry.name}</span>
                            {/* Present with its reason, not only a lock (P4, C5); the next step is in the tooltip and in the composer. */}
                            {locked ? (
                              <span className="inline-flex shrink-0 items-center gap-1 text-caption text-ink-muted" aria-hidden="true">
                                <Lock className="size-3.5" />
                                {copy.shell.status.locked}
                              </span>
                            ) : null}
                          </Button>
                        );
                        // A locked project's next step, in the Tooltip primitive like LockedButton (S7); once picked, the composer says it too.
                        return locked ? (
                          <Tooltip key={entry.id} label={copy.ui2.shell.gateway.noKey}>
                            {chip}
                          </Tooltip>
                        ) : (
                          chip
                        );
                      })}
                    </div>
                  ) : null}
                </div>

                <section aria-labelledby="new-session-recent">
                  <div className="mb-2 flex items-center justify-between gap-4">
                    <h2 id="new-session-recent" className="text-xl font-semibold text-foreground">
                      {t.recent}
                    </h2>
                    <a href={href({ name: "sessions" })} className={cn("text-sm", TEXT_LINK)}>
                      {copy.ui2.shell.allSessionsLabel}
                    </a>
                  </div>
                  {sessions.isLoading ? (
                    <div className="flex flex-col gap-3 pt-2" aria-busy="true">
                      <Skeleton className="h-5 w-2/3" />
                      <Skeleton className="h-5 w-1/2" />
                      <Skeleton className="h-5 w-3/5" />
                    </div>
                  ) : sessions.isError ? (
                    <p className="py-2 text-sm text-muted-foreground">{copy.ui2.shell.sessionsFailed}</p>
                  ) : recent.length === 0 ? (
                    <p className="py-2 text-sm text-muted-foreground">{t.recentEmpty}</p>
                  ) : (
                    <ul className="flex flex-col">
                      {recent.map((chat) => (
                        <RecentRow key={chat.id} chat={chat} projectName={names.get(chat.projectId) ?? null} />
                      ))}
                    </ul>
                  )}
                  {sessions.failedProjectIds.length > 0 && !sessions.isError ? (
                    <a
                      href={href({ name: "sessions" })}
                      aria-label={copy.ui2.shell.sessionsPartialLabel}
                      className="mt-3 inline-flex items-center gap-2 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                    >
                      <TriangleAlert className="size-4 shrink-0 text-amber-11" aria-hidden="true" />
                      {copy.ui2.shell.sessionsPartial}
                    </a>
                  ) : null}
                </section>
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
