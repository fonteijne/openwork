import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { useBackend } from "~/backend/context";
import { keys, newProjectModels, useStatus } from "~/backend/queries";
import type { ProjectVisibility, RemoteCheck } from "~/backend/types";
import { BrainLinkField } from "~/features/brain/link-field";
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
import { FolderRow, KeyField, NameField, StarterField, focusComposerWhenReady, useProjectDraft } from "./project-form";

export { DEFAULT_FOLDER_KEY, FALLBACK_FOLDER, defaultFolder } from "./project-form";

type Source = "new" | "brain";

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
 * under "Meer opties": where it starts from (a new folder or a shared brain), a starter, the folder,
 * the default model and the fixed instructions. The key is not rare: where a project needs its own
 * key (workspace mode) or no key is linked yet, its field stays in view. The look (colour, icon) is
 * picked from the name and changes later in Instellingen. Lands on the project with the composer
 * focused, or, for a fetched brain, on its Brein group.
 */
export function NewProjectDialog(props: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const backend = useBackend();
  const status = useStatus();
  const client = useQueryClient();
  const rememberProject = useUi((state) => state.rememberProject);
  const draft = useProjectDraft();
  const [source, setSource] = useState<Source>("new");
  const [check, setCheck] = useState<RemoteCheck | null>(null);
  const [cloning, setCloning] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [moreOpen, setMoreOpen] = useState(false);
  // Closing the dialog stops a running clone wait from registering or opening a project afterwards.
  const pending = useRef<AbortController | null>(null);
  // A clone that finished while the key was refused: the next attempt reuses it.
  const cloned = useRef<{ jobId: string; folderPath: string } | null>(null);
  const { reset, abandon } = draft;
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
      pending.current?.abort();
      pending.current = null;
      abandon();
      return;
    }
    reset();
    setSource("new");
    setCheck(null);
    setCloning(false);
    setFormError(null);
    setMoreOpen(false);
    cloned.current = null;
  }, [props.open, reset, abandon]);

  const submit = async () => {
    // Enter in the key field submits the form while the button is disabled: one run at a time.
    if (pending.current) return;
    const fromBrain = source === "brain";
    if (fromBrain && !check?.ok) {
      setFormError(copy.brain.testFirst);
      setMoreOpen(true);
      return;
    }
    setFormError(null);
    const controller = new AbortController();
    pending.current = controller;
    try {
      let folderPath = draft.folder?.trim() || null;
      let jobId: string | null = null;
      if (fromBrain && check?.ok) {
        // The brain is cloned first; the project opens on the cloned folder (plan §4.1).
        if (!cloned.current) {
          setCloning(true);
          const started = await backend.brains.clone(check.sshUrl, { folderPath, name: draft.name.trim() || check.name });
          const job = await backend.brains.job(started.jobId, controller.signal);
          setCloning(false);
          if (controller.signal.aborted) return;
          if (job.state !== "done") {
            setFormError(job.error ?? copy.errors.generic);
            return;
          }
          cloned.current = { jobId: started.jobId, folderPath: started.folderPath };
        }
        folderPath = cloned.current.folderPath;
        jobId = cloned.current.jobId;
      }
      const project = await draft.create({ folderPath, requireKey: false });
      if (!project || controller.signal.aborted) return;
      if (jobId) {
        await backend.brains.register(project.id, { jobId, kind: "project" });
        // An empty repository becomes a brain with the template; the first user sets it up (plan §6.1).
        if (check?.ok && check.empty) await backend.brains.setUp(project.id);
        await client.invalidateQueries({ queryKey: keys.brains });
      }
      if (controller.signal.aborted) return;
      // The client list feeds the next dialog's suggestions.
      void client.invalidateQueries({ queryKey: keys.clients });
      rememberProject(project.id);
      props.onOpenChange(false);
      toast(jobId ? copy.brain.fetched : t.created);
      if (jobId) {
        // A fetched brain opens on its Brein group, where the trust card waits (brief §8).
        navigate({ name: "project-brain", projectId: project.id });
        return;
      }
      navigate({ name: "project", projectId: project.id, chatId: null });
      focusComposerWhenReady();
    } catch (failure) {
      if (!controller.signal.aborted) setFormError(errorText(failure));
    } finally {
      setCloning(false);
      if (pending.current === controller) pending.current = null;
    }
  };

  // A new project starts with the preferred models only: offer just those as its default.
  const startsWith = newProjectModels(status.data);
  const models = (status.data?.models ?? []).filter((entry) => !startsWith || startsWith.includes(entry.id));
  const readOnly = status.data?.readOnly ?? false;
  const busy = draft.busy || cloning;
  const message = draft.error?.field === "form" ? draft.error.message : formError;
  const sharing = backend.capabilities.sharing;
  const visibility: ProjectVisibility = sharing ? draft.visibility : "private";
  const fromBrain = source === "brain";
  // The button and Enter in a field (which sends the form past a disabled button) ask the same.
  const canCreate = !busy && !readOnly && Boolean(draft.name.trim()) && !(fromBrain && !check?.ok);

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
            {fromBrain ? (busy ? copy.brain.fetching : copy.brain.fetch) : busy ? t.creating : t.create}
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
        <NameField draft={draft} size="lg" look={false} label={t.name} placeholder={t.namePlaceholder} />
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
                }}
                items={[
                  { value: "new", label: copy.brain.sourceNew },
                  { value: "brain", label: copy.brain.sourceBrain },
                ]}
                label={t.source}
                size="lg"
                fill
                disabled={busy}
              />
            ) : null}
            {fromBrain ? (
              <BrainLinkField
                check={check}
                disabled={busy}
                onCheck={(next) => {
                  setCheck(next);
                  cloned.current = null;
                  if (next?.ok && !draft.name.trim()) draft.setName(next.name);
                }}
              />
            ) : (
              <StarterField draft={draft} />
            )}
            <FolderRow draft={draft} />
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
