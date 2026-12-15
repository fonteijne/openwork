import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { useBackend } from "~/backend/context";
import { keys, newProjectModels, useStatus } from "~/backend/queries";
import type { Project, ProjectVisibility, RemoteCheck } from "~/backend/types";
import { BrainLinkField } from "~/features/brain/link-field";
import { useAddShared } from "~/features/brain/use-add-shared";
import { Button } from "~/components/ui/button";
import { ChoicePills } from "~/components/ui/choice-pills";
import { Disclosure } from "~/components/ui/disclosure";
import { CONTROL_LG, Field, Textarea } from "~/components/ui/field";
import { Locked } from "~/components/ui/misc";
import { Dialog } from "~/components/ui/overlay";
import { SegmentedControl } from "~/components/ui/segmented";
import { Select } from "~/components/ui/select";
import { toast } from "~/components/ui/toast";
import { copy } from "~/copy";
import { cn } from "~/lib/cn";
import { errorText } from "~/lib/errors";
import { navigate } from "~/lib/router";

import { useUi } from "../shell/ui-store";
import { ClientField } from "./client-field";
import { KeyField, NameField, StarterField, focusComposerWhenReady, useProjectDraft } from "./project-form";

type Source = "new" | "team";

const t = copy.ui2.global.newProject;

/** The box under the visibility pills: what the choice means, in one title and one line. */
function VisibilityNote(props: { visibility: ProjectVisibility }) {
  const team = props.visibility === "team";
  return (
    <div className="flex flex-col gap-1 rounded-shell bg-surface-soft px-5 py-4" aria-live="polite">
      <p className="text-base font-semibold text-foreground">{team ? t.teamTitle : t.privateTitle}</p>
      <p className="text-sm text-muted-foreground">{team ? t.teamBody : t.privateBody}</p>
    </div>
  );
}

/**
 * Nieuw project (sketch 05; spec §10.4): a hero dialog with the name, the client (suggested from
 * other projects, free text allowed), who sees it (Alleen jij / Delen met team; "team" locked with
 * the reason where the server cannot share, P4) and what that means. The rest is rare (P3) and sits
 * under "Meer opties": where it starts from (empty, or from a team's brain), a starter, the default
 * model and the fixed instructions. A project is a werkmap in Mijn agent, so there is no folder to
 * choose. The key is not rare: where a project needs its own key (workspace mode) or no key is linked
 * yet, its field stays in view. The look (colour, icon) is picked from the name and changes later in
 * Instellingen. Lands on the project with the composer focused, or, from a team's brain, on its Brein
 * group. From a team's brain the project is made first and the shared layer fetched after: when the
 * fetch fails the project stands and the next try fetches only (delen-op-verzoek fase 3, weg b).
 */
export function NewProjectDialog(props: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const backend = useBackend();
  const status = useStatus();
  const client = useQueryClient();
  const rememberProject = useUi((state) => state.rememberProject);
  const draft = useProjectDraft();
  const [source, setSource] = useState<Source>("new");
  const [check, setCheck] = useState<RemoteCheck | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [moreOpen, setMoreOpen] = useState(false);
  // One busy state for the whole action (P11): making the project and fetching its layer are steps of it.
  const [busy, setBusy] = useState(false);
  // The project made by this attempt. `draft.create` forgets it once it has succeeded, and a failed
  // fetch must not make a second project: the next try only fetches. From then on its name is fixed
  // in this window (`madeName`): a new name would never become a project.
  const made = useRef<Project | null>(null);
  const [madeName, setMadeName] = useState(false);
  const running = useRef(false);
  const shared = useAddShared(null, { projectIsNew: true });
  const { reset, abandon } = draft;
  const { stopWaiting } = shared;
  const { open, onOpenChange } = props;

  // A route change (browser Back, a link, a shortcut) leaves the page the dialog was opened over: close it.
  useEffect(() => {
    if (!open) return;
    const close = () => onOpenChange(false);
    window.addEventListener("hashchange", close);
    return () => window.removeEventListener("hashchange", close);
  }, [open, onOpenChange]);

  useEffect(() => {
    if (!props.open) {
      // Closing stops the wait, not the fetch: the server links the layer by itself when it is done.
      stopWaiting();
      if (made.current) void client.invalidateQueries({ queryKey: keys.projects });
      made.current = null;
      abandon();
      return;
    }
    reset();
    setSource("new");
    setCheck(null);
    setFormError(null);
    setMoreOpen(false);
    setBusy(false);
    made.current = null;
    setMadeName(false);
    shared.clearError();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.open, reset, abandon, stopWaiting, client]);

  const submit = async () => {
    // Enter in the key field submits the form while the button is disabled: one run at a time.
    if (running.current) return;
    const fromTeam = source === "team";
    if (fromTeam && !check?.ok) {
      setFormError(copy.brain.testFirst);
      setMoreOpen(true);
      return;
    }
    setFormError(null);
    shared.clearError();
    running.current = true;
    setBusy(true);
    try {
      let project = made.current;
      if (!project) {
        project = await draft.create({ requireKey: false });
        if (!project) return;
        made.current = project;
        setMadeName(true);
      }
      if (fromTeam && check?.ok) {
        // The project stands; its shared layer is fetched next, by the same action as "Gedeelde laag toevoegen".
        const outcome = await shared.add(check.sshUrl, project.id);
        // Failed: the window stays open with the sentence, and the next try fetches only. Closed: it was dismissed.
        if (outcome !== "done") return;
      }
      void client.invalidateQueries({ queryKey: keys.clients });
      rememberProject(project.id);
      made.current = null;
      props.onOpenChange(false);
      if (!fromTeam) toast(t.created);
      if (fromTeam) {
        // A team's brain opens on its Brein group, where the trust card waits (brief §8).
        navigate({ name: "project-brain", projectId: project.id });
        return;
      }
      navigate({ name: "project", projectId: project.id, chatId: null });
      focusComposerWhenReady();
    } finally {
      running.current = false;
      setBusy(false);
    }
  };

  // A new project starts with the preferred models only: offer just those as its default.
  const startsWith = newProjectModels(status.data);
  const models = (status.data?.models ?? []).filter((entry) => !startsWith || startsWith.includes(entry.id));
  const readOnly = status.data?.readOnly ?? false;
  const message = draft.error?.field === "form" ? draft.error.message : (formError ?? shared.error);
  const sharing = backend.capabilities.sharing;
  const visibility: ProjectVisibility = sharing ? draft.visibility : "private";
  const fromTeam = source === "team";
  // The button and Enter in a field (which sends the form past a disabled button) ask the same.
  const canCreate = !busy && !readOnly && Boolean(draft.name.trim()) && !(fromTeam && !check?.ok);

  return (
    <Dialog
      open={props.open}
      onOpenChange={props.onOpenChange}
      variant="hero"
      size="xl"
      eyebrow={t.eyebrow}
      title={t.title}
      description={t.description}
      initialFocus={draft.nameInput}
      footer={
        <>
          <Button variant="outline" size="lg" onClick={() => props.onOpenChange(false)}>
            {t.cancel}
          </Button>
          <Button
            variant="primary"
            size="lg"
            onClick={() => void submit()}
            disabled={!canCreate}
            data-testid="project-create"
          >
            {/* One busy label (P11): the steps behind it are not states of their own. */}
            {fromTeam ? (busy ? copy.brain.fetching : copy.newProject.team.create) : busy ? t.creating : t.create}
          </Button>
        </>
      }
    >
      <form
        className="flex flex-col gap-6"
        onSubmit={(event) => {
          event.preventDefault();
          if (canCreate) void submit();
        }}
      >
        <NameField draft={draft} size="lg" look={false} label={t.name} placeholder={t.namePlaceholder} fixed={madeName} />
        <ClientField value={draft.client} onChange={draft.setClient} disabled={busy} />

        <div className="flex flex-col gap-3">
          <span id="new-project-visibility" className="text-base font-semibold text-foreground">
            {t.visibility}
          </span>
          <ChoicePills<ProjectVisibility>
            value={visibility}
            onValueChange={draft.setVisibility}
            labelledBy="new-project-visibility"
            disabled={busy}
            items={[
              { value: "private", label: t.private },
              { value: "team", label: t.team, lockedReason: sharing ? undefined : t.teamLocked },
            ]}
          />
          <VisibilityNote visibility={visibility} />
        </div>

        {/* Not rare where it applies: a project in workspace mode, or a person without a key, needs it to start. */}
        <KeyField draft={draft} required={false} size="lg" />

        {/* Rare decisions (P3); every one is editable later in the project's Instellingen. */}
        <Disclosure label={t.more} size="md" className="-mx-1" panelClassName="ps-1 pt-4" open={moreOpen} onOpenChange={setMoreOpen} keepMounted testId="new-project-more">
          {/* Kept mounted (the brain link field holds its state), so inert while closed: the dialog's focus
              trap would otherwise count the hidden fields as its last stop and Tab would leave the modal (S7). */}
          <div className="flex flex-col gap-5" inert={!moreOpen}>
            {backend.capabilities.brains ? (
              <SegmentedControl
                value={source}
                onValueChange={(value) => {
                  setSource(value);
                  setFormError(null);
                  shared.clearError();
                }}
                items={[
                  { value: "new", label: copy.newProject.sourceNew },
                  { value: "team", label: copy.newProject.sourceTeam },
                ]}
                label={t.source}
                size="lg"
                fill
                disabled={busy}
              />
            ) : null}
            {fromTeam ? (
              <BrainLinkField
                check={check}
                disabled={busy}
                emptyText={copy.newProject.team.empty}
                onCheck={(next) => {
                  setCheck(next);
                  shared.clearError();
                  if (next?.ok && !draft.name.trim()) draft.setName(next.name);
                }}
              />
            ) : (
              <StarterField draft={draft} />
            )}
            {models.length ? (
              <Field label={copy.newProject.model} size="lg">
                {(id) => (
                  <Select
                    id={id}
                    label={copy.newProject.model}
                    value={draft.model}
                    onValueChange={draft.setModel}
                    items={models.map((entry) => ({ value: entry.id, label: entry.name }))}
                    placeholder={copy.settings.defaultModelNone}
                    disabled={busy}
                    className={cn(CONTROL_LG, "h-12 rounded-lg")}
                  />
                )}
              </Field>
            ) : null}
            <Field label={copy.newProject.instructions} optional size="lg">
              {(id) => (
                <Textarea
                  size="lg"
                  id={id}
                  value={draft.instructions}
                  onChange={(event) => draft.setInstructions(event.target.value)}
                  placeholder={copy.newProject.instructionsPlaceholder}
                  rows={3}
                  disabled={busy}
                />
              )}
            </Field>
          </div>
        </Disclosure>

        {readOnly ? <Locked>{copy.settings.readOnly}</Locked> : null}
        {message ? (
          <p className="text-sm text-destructive-foreground" role="alert">
            {message}
          </p>
        ) : null}
        <button type="submit" hidden />
      </form>
    </Dialog>
  );
}
