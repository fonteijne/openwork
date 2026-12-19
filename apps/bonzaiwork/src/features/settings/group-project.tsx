import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ChevronDown, Download } from "lucide-react";

import { useBackend } from "~/backend/context";
import { keys, useBrain, usePersonalBrain, useStatus } from "~/backend/queries";
import { PROJECT_COLORS, PROJECT_ICONS, type Project, type ProjectPatch } from "~/backend/types";
import { OpenFolderButton } from "~/components/open-folder-button";
import { PROJECT_ICON_COMPONENTS, ProjectIcon } from "~/components/project-icon";
import { Button } from "~/components/ui/button";
import { Disclosure } from "~/components/ui/disclosure";
import { Row, Section } from "~/components/ui/misc";
import { ConfirmDialog } from "~/components/ui/overlay";
import { Popover, PopoverClose } from "~/components/ui/popover";
import { toast } from "~/components/ui/toast";
import { copy } from "~/copy";
import { cn } from "~/lib/cn";
import { navigate } from "~/lib/router";

import { ClientRow, VisibilityRow } from "../project/settings-rows";
import { attempt, folderName, InlineTextRow } from "./shared";

/**
 * Project group (brief §6): name and description inline with undo in the toast (P8), look in a
 * Popover (S7), the folder by its name, and the rare actions under a collapsed "Meer" (P3).
 */
export function ProjectGroup(props: { project: Project }) {
  const backend = useBackend();
  const client = useQueryClient();
  const status = useStatus();
  const { project } = props;
  const personal = usePersonalBrain()?.projectId === project.id;
  // A shared layer leaves this computer with the project: the confirmation says so.
  const sharedLayer = useBrain(project.id)?.status.kind === "shared";
  const [removing, setRemoving] = useState(false);
  const readOnly = status.data?.readOnly ?? false;
  const update = async (patch: ProjectPatch) => {
    await backend.projects.update(project.id, patch);
    await client.invalidateQueries({ queryKey: keys.projects });
  };
  /** Saves, then offers the previous value in the toast instead of asking first (P8). */
  const saveWithUndo = async (patch: ProjectPatch, previous: ProjectPatch, done: string, restored: string) => {
    await update(patch);
    toast(done, { action: { label: copy.common.undo, onClick: () => void attempt(() => update(previous), restored) } });
  };

  return (
    <div className="flex flex-col gap-8">
      <Section title={copy.settings.groups.project}>
        {/* My agent has one name, the app's (besluit C5, W3): the stored one is data and is not renamed here. */}
        {personal ? null : (
          <InlineTextRow
            label={copy.settings.project.name}
            value={project.name}
            required={copy.settings.project.nameEmpty}
            disabled={readOnly}
            onSave={(next, previous) => saveWithUndo({ name: next }, { name: previous }, copy.settings.project.nameChanged, copy.settings.project.nameRestored)}
            testId="settings-project-name"
          />
        )}
        <Row label={copy.settings.project.look} action={<LookPicker project={project} disabled={readOnly} onChange={(patch) => void attempt(() => update(patch), copy.settings.project.lookSaved)} />} />
        <InlineTextRow
          label={copy.settings.project.description}
          value={project.description ?? ""}
          empty={copy.settings.project.descriptionEmpty}
          placeholder={copy.settings.project.descriptionPlaceholder}
          multiline
          onSave={(next, previous) => saveWithUndo({ description: next || null }, { description: previous || null }, copy.settings.project.descriptionChanged, copy.settings.project.descriptionRestored)}
        />
        {/* Mijn agent is no project of a client, and yours alone: no client and nothing to share (A19). */}
        {personal ? null : <ClientRow project={project} />}
        {!personal && backend.capabilities.teamKnowledge ? <VisibilityRow project={project} /> : null}
        <Row
          label={copy.settings.project.folder}
          value={<span title={project.path}>{folderName(project.path)}</span>}
          action={<OpenFolderButton path={project.path} />}
        />
      </Section>

      <Disclosure label={copy.settings.project.more} testId="settings-project-more" panelClassName="ps-0 pt-0">
        <div className="border-t border-border">
          <Row
            label={copy.settings.project.export}
            action={
              <Button
                variant="secondary"
                size="sm"
                onClick={() =>
                  void attempt(async () => {
                    const url = await backend.projects.exportUrl(project.id);
                    if (!url) return;
                    const link = document.createElement("a");
                    link.href = url;
                    link.download = `${project.name}.json`;
                    link.click();
                  })
                }
              >
                <Download />
                {copy.settings.project.exportAction}
              </Button>
            }
          />
          {personal ? null : (
            <Row
              label={project.archivedAt ? copy.projects.unarchive : copy.projects.archive}
              action={
                <Button variant="secondary" size="sm" onClick={() => void attempt(() => update({ archived: !project.archivedAt }), project.archivedAt ? copy.projects.restored : copy.projects.archived)}>
                  {project.archivedAt ? copy.projects.unarchive : copy.projects.archive}
                </Button>
              }
            />
          )}
          {personal ? null : (
            <Row
              label={copy.settings.project.remove}
              action={
                <Button variant="ghost" size="sm" onClick={() => setRemoving(true)} disabled={readOnly}>
                  {copy.projects.removeConfirm}
                </Button>
              }
            />
          )}
        </div>
      </Disclosure>

      <ConfirmDialog
        open={removing}
        onOpenChange={setRemoving}
        title={copy.projects.removeTitle(project.name)}
        body={copy.projects.removeBodyFor(sharedLayer)}
        confirmLabel={copy.projects.removeConfirm}
        onConfirm={() => {
          setRemoving(false);
          void attempt(async () => {
            await backend.projects.remove(project.id);
            await client.invalidateQueries({ queryKey: keys.projects });
            navigate({ name: "projects" }, { replace: true });
          }, copy.projects.removed);
        }}
      />
    </div>
  );
}

/** Colour and icon in one anchored surface (brief §6, S7); each pick saves at once. */
function LookPicker(props: { project: Project; disabled?: boolean; onChange: (patch: ProjectPatch) => void }) {
  const { project } = props;
  return (
    <Popover
      label={copy.settings.project.lookChoose}
      align="end"
      trigger={
        <button
          type="button"
          disabled={props.disabled}
          className="inline-flex h-7 items-center gap-2 rounded-full ps-1 pe-2.5 text-xs font-medium text-foreground ring-1 ring-inset ring-border-strong outline-none transition-colors duration-100 hover:bg-hover focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-45 data-[popup-open]:bg-hover pointer-coarse:h-9 motion-reduce:transition-none"
          data-testid="settings-project-look"
        >
          <ProjectIcon icon={project.icon} color={project.color} size="sm" />
          {copy.colors[project.color]}
          <ChevronDown aria-hidden="true" className="size-3.5 text-subtle-foreground" />
        </button>
      }
    >
      <div className="flex w-64 flex-col gap-3 p-1">
        <div className="flex flex-wrap items-center gap-1.5" role="radiogroup" aria-label={copy.newProject.color}>
          {PROJECT_COLORS.map((color) => (
            <button
              key={color}
              type="button"
              role="radio"
              aria-checked={project.color === color}
              aria-label={copy.colors[color]}
              data-project-color={color}
              onClick={() => props.onChange({ color })}
              className={cn("size-6 rounded-full bg-[var(--project-solid)] ring-offset-2 ring-offset-popover outline-none focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:size-9", project.color === color ? "ring-2 ring-foreground" : "hover:ring-2 hover:ring-border-strong")}
            />
          ))}
        </div>
        <div className="flex flex-wrap gap-1" role="radiogroup" aria-label={copy.newProject.icon} data-project-color={project.color}>
          {PROJECT_ICONS.map((icon) => {
            const Icon = PROJECT_ICON_COMPONENTS[icon];
            return (
              <button
                key={icon}
                type="button"
                role="radio"
                aria-checked={project.icon === icon}
                aria-label={icon}
                onClick={() => props.onChange({ icon })}
                className={cn("flex size-8 items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring [&_svg]:size-4 pointer-coarse:size-10", project.icon === icon ? "bg-[var(--project-soft)] text-[var(--project-ink)] ring-1 ring-[var(--project-solid)]" : "text-muted-foreground hover:bg-hover")}
              >
                <Icon strokeWidth={1.75} />
              </button>
            );
          })}
        </div>
        <div className="flex justify-end">
          <PopoverClose render={<Button variant="quiet" size="sm" />}>{copy.settings.project.done}</PopoverClose>
        </div>
      </div>
    </Popover>
  );
}
