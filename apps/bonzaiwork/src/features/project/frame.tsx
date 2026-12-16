import { useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import { ChevronDown, Folder, Plus, UserRound } from "lucide-react";

import type { Project, ProjectVisibility } from "~/backend/types";
import { PROJECT_ICON_COMPONENTS } from "~/components/project-icon";
import { PageTitle } from "~/components/top-bar";
import { Button } from "~/components/ui/button";
import { Tabs } from "~/components/ui/tabs";
import { Tooltip } from "~/components/ui/tooltip";
import { copy } from "~/copy";
import { cn } from "~/lib/cn";
import { href, navigate, PROJECT_TABS, projectTabRoute, type ProjectTab } from "~/lib/router";
import { chord } from "~/lib/shortcuts";

import { useUi } from "../shell/ui-store";
import { ProjectSwitcher } from "./project-switcher";

const text = copy.ui2.project;

/** The page column of every project tab: the band, the composer, the tab strip and the rows line up on it. */
export const PROJECT_COLUMN = "mx-auto w-full max-w-[64rem] px-4 sm:px-8";

/** The tabs of a project that Mijn agent does not have: it is yours alone and keeps no links (A19). */
export const PERSONAL_HIDDEN_TABS: readonly ProjectTab[] = ["members", "links"];

/** "Alleen jij" / "Met je team": the word a row, pill or choice shows for who sees the project. */
export function visibilityLabel(visibility: ProjectVisibility): string {
  return visibility === "team" ? text.visibility.team : text.visibility.private;
}

/** Phones: a long project name wraps onto a second line instead of losing its end; wider screens keep one line. */
const TITLE_WRAP = "max-sm:line-clamp-2 sm:truncate";

/**
 * The project's sand band (sketch 01): a white tile with the project's icon in ink, the name as the
 * page title (40px), and the primary pill "Nieuw project" on the right. On the tabs other than
 * Sessies it is shorter (`compact`: less vertical padding only, the tile and title keep their size so
 * the heading does not jump between tabs) and carries the project switcher next to the name, because
 * the project pill under the composer is not there.
 */
export function ProjectBand(props: { project: Project; compact?: boolean; /** Mijn agent: no "Nieuw project"; the way to its other page (besluit C5). */ personal?: boolean }) {
  const { project } = props;
  const Icon = PROJECT_ICON_COMPONENTS[project.icon] ?? Folder;
  return (
    <div className={cn("flex min-w-0 items-center gap-4 rounded-window bg-sand-6 px-5 sm:gap-5 sm:px-8", props.compact ? "py-4 sm:py-5" : "py-5 sm:py-7")} data-testid="project-band">
      <span
        aria-hidden="true"
        className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-background text-foreground sm:size-14 [&_svg]:size-6"
      >
        <Icon strokeWidth={1.5} />
      </span>
      <div className="flex min-w-0 flex-1 items-center gap-1">
        <PageTitle className={cn(TITLE_WRAP, "max-sm:text-2xl @max-2xl:sm:text-3xl")}>{project.name}</PageTitle>
        {props.compact ? (
          <ProjectSwitcher
            project={project}
            trigger={
              <Button variant="quiet" size="icon" className="shrink-0 text-foreground hover:bg-stone-2/60 data-[popup-open]:bg-stone-2/60" aria-label={`${project.name}: ${text.band.switcher}`} title={`${text.band.switcher} · ${chord("switchProject")}`}>
                <ChevronDown />
              </Button>
            }
          />
        ) : null}
      </div>
      {props.personal ? (
        <Button variant="secondary" size="lg" className="shrink-0 rounded-full" onClick={() => navigate({ name: "brain" })} data-testid="personal-to-agent-page">
          <UserRound />
          {text.personal.toAgentPage}
        </Button>
      ) : (
        <Tooltip label={text.band.newProject} shortcut={chord("newProject")} side="bottom">
          <Button variant="primary" size="lg" className="shrink-0 rounded-full @max-2xl:size-11 @max-2xl:px-0" aria-label={text.band.newProject} onClick={() => useUi.getState().setNewProject(true)}>
            <Plus />
            <span className="@max-2xl:sr-only">{text.band.newProject}</span>
          </Button>
        </Tooltip>
      )}
    </div>
  );
}

/**
 * Sessies · Gesprekken · Bestanden · Updates · Leden · Links · Instellingen (spec §10.2): underline
 * tabs as route anchors, so every tab has its own hash. `actions` (a nested page's buttons, such as
 * "Nieuwe routine") sit right of the strip on the same hairline.
 */
export function ProjectTabStrip(props: { project: Project; tab: ProjectTab; actions?: ReactNode; className?: string; /** Mijn agent has no members and no links (A19). */ personal?: boolean }) {
  const { personal } = props;
  const items = useMemo(
    () =>
      PROJECT_TABS.filter((tab) => !(personal && PERSONAL_HIDDEN_TABS.includes(tab))).map((tab) => ({ value: tab, label: copy.project.tabs[tab], href: href(projectTabRoute(props.project.id, tab)) })),
    [props.project.id, personal],
  );
  const strip = useRef<HTMLDivElement>(null);
  const fade = useScrollFade(strip);
  return (
    <div
      ref={strip}
      className={cn(
        "flex min-w-0 items-center gap-4 shadow-[inset_0_-1px_0_var(--color-border)]",
        // A strip that scrolls shows it: the cut-off side fades out.
        fade.start && fade.end && "[&_[role=tablist]]:[mask-image:linear-gradient(to_right,transparent,black_2rem,black_calc(100%_-_2rem),transparent)]",
        fade.start && !fade.end && "[&_[role=tablist]]:[mask-image:linear-gradient(to_right,transparent,black_2rem)]",
        !fade.start && fade.end && "[&_[role=tablist]]:[mask-image:linear-gradient(to_left,transparent,black_2rem)]",
        props.className,
      )}
    >
      <Tabs
        variant="underline"
        value={props.tab}
        onValueChange={(tab) => navigate(projectTabRoute(props.project.id, tab))}
        items={items}
        label={copy.project.tabsLabel}
        className="min-w-0 flex-1"
      />
      {props.actions}
    </div>
  );
}

/** Whether the tab list inside `container` has more tabs to its start or end than it shows. */
function useScrollFade(container: RefObject<HTMLDivElement | null>): { start: boolean; end: boolean } {
  const [fade, setFade] = useState({ start: false, end: false });
  useEffect(() => {
    const list = container.current?.querySelector<HTMLElement>("[role=tablist]");
    if (!list) return;
    const update = () => {
      const max = list.scrollWidth - list.clientWidth;
      const next = { start: list.scrollLeft > 1, end: max - list.scrollLeft > 1 };
      setFade((current) => (current.start === next.start && current.end === next.end ? current : next));
    };
    update();
    list.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(list);
    return () => {
      list.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, [container]);
  return fade;
}
