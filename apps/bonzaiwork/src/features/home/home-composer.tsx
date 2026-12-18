import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, FolderPlus } from "lucide-react";

import { useSessionAgent, useStatus } from "~/backend/queries";
import type { Project } from "~/backend/types";
import { ProjectIcon } from "~/components/project-icon";
import { Button } from "~/components/ui/button";
import { StatusChip, type ChipStatus } from "~/components/ui/chip";
import { Command, CommandFooter, CommandInput, CommandItem, CommandList } from "~/components/ui/command";
import { Skeleton } from "~/components/ui/misc";
import { Popover } from "~/components/ui/popover";
import { copy } from "~/copy";
import { fold } from "~/lib/format";
import { FOCUS_COMPOSER_EVENT } from "~/lib/shortcuts";
import { SMALL_UP, useMediaQuery } from "~/lib/use-media";

import { chatBlocked } from "../chat/blocked";
import { Composer, type ComposerHandle, type ComposerSubmit } from "../chat/composer";
import { useStartModel, useStartSession } from "../chat/first-message";
import { startProject } from "../sessions/sessions-model";
import { useUi } from "../shell/ui-store";

const t = copy.ui2.home.forYou;

/**
 * The project pill in the composer's bottom row: where the session starts, a searchable list to
 * choose another (each with its icon and status word, as in the project switcher; S7). Typing
 * filters, ↑/↓ and ⏎ choose, esc closes and returns focus to the pill.
 */
function ProjectPill(props: { project: Project; projects: readonly Project[]; status: (project: Project) => ChipStatus; onPick: (project: Project) => void }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const matches = useMemo(() => {
    const needle = fold(query.trim());
    return needle ? props.projects.filter((project) => fold(project.name).includes(needle)) : props.projects;
  }, [props.projects, query]);
  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setQuery("");
      }}
      label={t.chooseProject}
      modal
      className="w-80 overflow-hidden p-0"
      trigger={
        // 32px, like every control in the composer (design-system Composer).
        <Button variant="outline" size="md" aria-label={t.projectPill(props.project.name)} data-testid="home-composer-project" className="h-8 max-w-36 gap-2 ps-2.5 sm:max-w-56">
          <ProjectIcon icon={props.project.icon} color={props.project.color} size="sm" />
          <span className="min-w-0 truncate">{props.project.name}</span>
          <ChevronDown className="text-subtle-foreground" />
        </Button>
      }
    >
      <Command query={query} onQueryChange={setQuery}>
        <CommandInput placeholder={t.searchProject} label={t.chooseProject} autoFocus />
        <CommandList aria-label={t.chooseProject} className="max-h-72">
          {matches.map((project) => {
            const state = props.status(project);
            return (
              <CommandItem
                key={project.id}
                value={project.id}
                onSelect={() => {
                  setOpen(false);
                  setQuery("");
                  props.onPick(project);
                }}
                icon={<ProjectIcon icon={project.icon} color={project.color} size="sm" />}
                meta={state === "idle" ? undefined : <StatusChip status={state} label={state === "locked" ? copy.shell.status.locked : undefined} className="text-xs" />}
                trailing={project.id === props.project.id ? <Check aria-label={t.current} className="size-4 shrink-0 text-foreground" /> : null}
              >
                {project.name}
              </CommandItem>
            );
          })}
        </CommandList>
        {matches.length ? null : <CommandFooter className="px-4 py-3 text-sm text-muted-foreground">{t.noProjectMatch}</CommandFooter>}
      </Command>
    </Popover>
  );
}

/**
 * The composer at the top of Voor jou (spec §10.3): one question starts a session in the project on
 * the pill (the last one used, else the first pinned, else the first). The session opens with the
 * message already in it (P11) and gets a tab; a failed start keeps the words here.
 */
export function HomeComposer(props: { projects: readonly Project[]; loading: boolean; status: (project: Project) => ChipStatus }) {
  const status = useStatus();
  const lastProjectId = useUi((state) => state.lastProjectId);
  const startSession = useStartSession();
  const setNewProject = useUi((state) => state.setNewProject);
  const smallUp = useMediaQuery(SMALL_UP);
  const composer = useRef<ComposerHandle>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const projectId = picked && props.projects.some((project) => project.id === picked) ? picked : (startProject(props.projects, null, lastProjectId)?.id ?? null);
  const project = props.projects.find((entry) => entry.id === projectId) ?? null;
  const start = useStartModel(project);
  const agent = useSessionAgent(project?.id ?? null);

  // ⌘L and the palette's "focus the composer" land here while Voor jou is open.
  useEffect(() => {
    const focus = () => composer.current?.focus();
    window.addEventListener(FOCUS_COMPOSER_EVENT, focus);
    return () => window.removeEventListener(FOCUS_COMPOSER_EVENT, focus);
  }, []);

  if (props.loading && !project) return <Skeleton className="h-36 w-full rounded-window" />;

  if (!project) {
    return (
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-window px-5 py-5 ring-1 ring-border" data-testid="home-composer-empty">
        <FolderPlus aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
        <p className="min-w-0 flex-1 text-base text-muted-foreground">{t.noProjects}</p>
        <Button variant="primary" disabled={status.data?.readOnly} onClick={() => setNewProject(true)}>
          {t.newProject}
        </Button>
      </div>
    );
  }

  const submit = (input: ComposerSubmit): Promise<boolean> =>
    start.model ? startSession(project, { text: input.text, model: start.model, agent, attachments: input.attachments, command: input.command, skills: input.skills }, { fromComposer: true }) : Promise.resolve(false);

  return (
    <Composer
      // A new composer per project: its draft and file mentions are that project's.
      key={project.id}
      ref={composer}
      project={project}
      chatId={null}
      running={false}
      model={start.model}
      models={start.models}
      onModelChange={start.choose}
      onSubmit={submit}
      onStop={() => undefined}
      blocked={chatBlocked(status.data, project)}
      placeholder={t.placeholder}
      size={smallUp ? "large" : "default"}
      keepUntilSent
      leading={
        <ProjectPill
          project={project}
          projects={props.projects}
          status={props.status}
          onPick={(next) => {
            setPicked(next.id);
            // The composer is keyed by project: focus the new one once it is mounted.
            window.requestAnimationFrame(() => composer.current?.focus());
          }}
        />
      }
    />
  );
}
