import { useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import { ChevronDown, Folder, UserRound } from "lucide-react";

import type { Project, ProjectVisibility } from "~/backend/types";
import { PROJECT_ICON_COMPONENTS } from "~/components/project-icon";
import { PageHeader, PageTitle } from "~/components/top-bar";
import { Button } from "~/components/ui/button";
import { Tabs } from "~/components/ui/tabs";
import { copy } from "~/copy";
import { cn } from "~/lib/cn";
import { href, navigate, PROJECT_TABS, projectTabRoute, type ProjectTab } from "~/lib/router";
import { chord } from "~/lib/shortcuts";

import { ProjectSwitcher } from "./project-switcher";

const text = copy.ui2.project;

/** The page column of every project tab: the header, the composer, the tab strip and the rows line up on it. */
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
 * The head of a project's pages (ui-v3 stap 5): the page bar of every screen, "Projects / <name>" with the project
 * switcher on the name, then the project's icon and its name as the page title, the same on every tab so nothing
 * jumps. My agent has the way to its other page in the bar (besluit C5) and no Projects crumb, as it is not in that
 * list; a new project starts on Projects.
 */
export function ProjectHeader(props: { project: Project; /** Mijn agent: the way to its other page (besluit C5). */ personal?: boolean }) {
  const { project } = props;
  const Icon = PROJECT_ICON_COMPONENTS[project.icon] ?? Folder;
  const switcher = (
    <ProjectSwitcher
      project={project}
      trigger={
        <button
          type="button"
          className="inline-flex max-w-full min-w-0 items-center gap-1 rounded-[5px] text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label={text.band.switcherLabel(project.name)}
          title={text.band.switcherTitle(chord("switchProject"))}
        >
          <span className="truncate">{project.name}</span>
          <ChevronDown aria-hidden="true" className="size-3.5 shrink-0 text-ink-muted" />
        </button>
      }
    />
  );
  return (
    <PageHeader
      className="px-0 sm:px-0"
      crumbs={
        props.personal ? (
          switcher
        ) : (
          <ol className="flex min-w-0 items-center gap-[7px]">
            <li className="shrink-0">
              <a href={href({ name: "projects" })} className="rounded-[5px] font-medium text-ink-muted transition-colors duration-100 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                {copy.nav.projects}
              </a>
            </li>
            <li aria-hidden="true" className="shrink-0 font-medium text-ink-muted">
              /
            </li>
            <li className="flex min-w-0" aria-current="page">
              {switcher}
            </li>
          </ol>
        )
      }
      actions={
        props.personal ? (
          <Button variant="secondary" onClick={() => navigate({ name: "brain" })} data-testid="personal-to-agent-page">
            <UserRound />
            {text.personal.toAgentPage}
          </Button>
        ) : undefined
      }
      title={
        <div className="flex min-w-0 items-center gap-3.5" data-testid="project-band">
          <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-row border border-line bg-surface-subtle text-ink [&_svg]:size-5">
            <Icon strokeWidth={1.6} />
          </span>
          <PageTitle className={TITLE_WRAP}>{project.name}</PageTitle>
        </div>
      }
    />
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
