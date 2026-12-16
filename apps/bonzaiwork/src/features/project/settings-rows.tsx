import { useQueryClient } from "@tanstack/react-query";
import { User, Users } from "lucide-react";

import { useBackend } from "~/backend/context";
import { keys, useClients, useStatus } from "~/backend/queries";
import { normalizeClient } from "~/backend/links";
import type { Project, ProjectPatch, ProjectVisibility } from "~/backend/types";
import { ChoicePills } from "~/components/ui/choice-pills";
import { Row } from "~/components/ui/misc";
import { toast } from "~/components/ui/toast";
import { copy } from "~/copy";

import { attempt, InlineTextRow } from "../settings/shared";

const text = copy.ui2.project;

/** Saves a project patch and refreshes every list that shows projects (sidebar, Projecten, this page). */
function useProjectUpdate(projectId: string) {
  const backend = useBackend();
  const client = useQueryClient();
  return async (patch: ProjectPatch) => {
    await backend.projects.update(projectId, patch);
    await Promise.all([client.invalidateQueries({ queryKey: keys.projects }), client.invalidateQueries({ queryKey: keys.clients })]);
  };
}

/**
 * "Alleen jij" / "Delen met team" as pills (spec §10.2). "Delen met team" is locked with the reason
 * where the backend cannot share (P4); a change saves at once with "Ongedaan maken" in the toast (P8).
 */
export function VisibilityPills(props: { project: Project; size?: "md" | "lg"; labelledBy?: string }) {
  const backend = useBackend();
  const status = useStatus();
  const update = useProjectUpdate(props.project.id);
  const readOnly = status.data?.readOnly ?? false;
  const change = (next: ProjectVisibility) => {
    const previous = props.project.visibility;
    if (next === previous) return;
    void attempt(async () => {
      await update({ visibility: next });
      toast(text.visibility.changed, { action: { label: copy.common.undo, onClick: () => void attempt(() => update({ visibility: previous }), text.visibility.restored) } });
    });
  };
  return (
    <ChoicePills<ProjectVisibility>
      value={props.project.visibility}
      onValueChange={change}
      label={props.labelledBy ? undefined : text.visibility.label}
      labelledBy={props.labelledBy}
      size={props.size}
      disabled={readOnly}
      items={[
        // A lock means blocked (C5): "Alleen jij" gets a person, not a lock.
        { value: "private", label: text.visibility.private, icon: <User /> },
        { value: "team", label: text.visibility.team, icon: <Users />, lockedReason: backend.capabilities.sharing ? undefined : text.visibility.locked },
      ]}
      className="py-1"
    />
  );
}

/** Instellingen → Project: "Zichtbaarheid" with the pills on the right. */
export function VisibilityRow(props: { project: Project }) {
  return <Row label={text.visibility.label} hint={props.project.visibility === "team" ? text.visibility.teamBody : text.visibility.privateBody} action={<VisibilityPills project={props.project} size="md" />} />;
}

/** Instellingen → Project: "Klant", free text with the clients used before as suggestions. */
export function ClientRow(props: { project: Project }) {
  const status = useStatus();
  const clients = useClients();
  const update = useProjectUpdate(props.project.id);
  return (
    <InlineTextRow
      label={text.settings.client}
      value={props.project.client ?? ""}
      empty={text.settings.clientEmpty}
      placeholder={text.settings.clientPlaceholder}
      suggestions={clients.data ?? []}
      disabled={status.data?.readOnly ?? false}
      onSave={async (next, previous) => {
        await update({ client: normalizeClient(next) });
        toast(text.settings.clientChanged, { action: { label: copy.common.undo, onClick: () => void attempt(() => update({ client: normalizeClient(previous) }), text.settings.clientRestored) } });
      }}
      testId="settings-project-client"
    />
  );
}
