import { useMemo, type ReactElement } from "react";
import { Menu as MenuPrimitive } from "@base-ui/react/menu";
import { Check, FolderPlus, LayoutGrid } from "lucide-react";

import { projectHasKey, useStatus } from "~/backend/queries";
import type { Project } from "~/backend/types";
import { ProjectIcon } from "~/components/project-icon";
import { StatusChip } from "~/components/ui/chip";
import { copy } from "~/copy";
import { navigate } from "~/lib/router";
import { chord } from "~/lib/shortcuts";

import { projectChipStatus, useSidebarProjects } from "../projects/use-listed-projects";
import { useUi, type SwitcherAnchor } from "../shell/ui-store";

const ITEM =
  "flex h-8 cursor-default select-none items-center gap-2 rounded-lg px-2.5 text-sm outline-none data-[highlighted]:bg-hover pointer-coarse:h-10 [&>svg]:size-4 [&>svg]:shrink-0 [&>svg]:text-muted-foreground";

/**
 * The project switcher (⌘⇧P): a Base UI menu with every project and its status word, "Alle projecten"
 * and "Nieuw project" (S7). The caller supplies the trigger and says which switcher it is: the name in
 * the page head on every tab, and on the project home also the project pill under the composer. The
 * open state names one of them, so a click opens only its own menu and the shortcut opens the head's.
 */
export function ProjectSwitcher(props: { project: Project; anchor: SwitcherAnchor; trigger: ReactElement<Record<string, unknown>> }) {
  const open = useUi((state) => state.switcherOpen === props.anchor);
  const setOpen = useUi((state) => state.setSwitcher);
  const { projects, summaries } = useSidebarProjects();
  const status = useStatus();
  const others = useMemo(() => projects.filter((project) => project.id !== props.project.id), [projects, props.project.id]);
  // The same status words as elsewhere: icon + word, a lock for "Geen key" (P4, V2).
  const chip = (project: Project) => {
    const state = projectChipStatus(projectHasKey(status.data, project), summaries.get(project.id));
    return <StatusChip status={state} label={state === "locked" ? copy.shell.status.locked : undefined} className="ms-2 shrink-0" />;
  };
  return (
    <MenuPrimitive.Root open={open} onOpenChange={(next) => setOpen(next ? props.anchor : null)}>
      <MenuPrimitive.Trigger render={props.trigger} />
      <MenuPrimitive.Portal>
        <MenuPrimitive.Positioner className="z-50 outline-none" sideOffset={6} align="start" collisionPadding={8}>
          <MenuPrimitive.Popup className="max-h-[var(--available-height)] min-w-60 max-w-[var(--available-width)] overflow-y-auto rounded-2xl bg-popover p-1.5 text-popover-foreground shadow-popover outline-none origin-[var(--transform-origin)] transition-[opacity,transform] duration-120 data-[starting-style]:scale-[0.97] data-[starting-style]:opacity-0 data-[ending-style]:opacity-0 data-[ending-style]:duration-75 motion-reduce:transition-none">
            <MenuPrimitive.Item className={ITEM} onClick={() => navigate({ name: "project", projectId: props.project.id, chatId: null })}>
              <ProjectIcon icon={props.project.icon} color={props.project.color} size="sm" />
              <span className="min-w-0 flex-1 truncate font-semibold">{props.project.name}</span>
              {chip(props.project)}
              <Check />
            </MenuPrimitive.Item>
            {others.map((project) => (
              <MenuPrimitive.Item key={project.id} className={ITEM} onClick={() => navigate({ name: "project", projectId: project.id, chatId: null })}>
                <ProjectIcon icon={project.icon} color={project.color} size="sm" />
                <span className="min-w-0 flex-1 truncate">{project.name}</span>
                {chip(project)}
              </MenuPrimitive.Item>
            ))}
            <MenuPrimitive.Separator className="mx-1 my-1 h-px bg-border" />
            <MenuPrimitive.Item className={ITEM} onClick={() => navigate({ name: "projects" })}>
              <LayoutGrid />
              <span className="min-w-0 flex-1 truncate">{copy.shell.allProjects}</span>
            </MenuPrimitive.Item>
            <MenuPrimitive.Item className={ITEM} onClick={() => useUi.getState().setNewProject(true)}>
              <FolderPlus />
              <span className="min-w-0 flex-1 truncate">{copy.shell.newProject}</span>
              <kbd className="font-sans text-xs text-subtle-foreground">{chord("newProject")}</kbd>
            </MenuPrimitive.Item>
          </MenuPrimitive.Popup>
        </MenuPrimitive.Positioner>
      </MenuPrimitive.Portal>
    </MenuPrimitive.Root>
  );
}
