import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { useBackend } from "~/backend/context";
import { keys, newProjectModels, useStatus } from "~/backend/queries";
import type { Project, ProjectVisibility, RemoteCheck } from "~/backend/types";
import { BrainLinkField, linkWaitReason, type LinkState } from "~/features/brain/link-field";
import { ProblemLine } from "~/features/brain/problem-line";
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
import { navigate } from "~/lib/router";

import { visibilityLabel } from "../project/frame";
import { useUi } from "../shell/ui-store";
import { ClientField } from "./client-field";
import { KeyField, NameField, StarterField, focusComposerWhenReady, useProjectDraft } from "./project-form";

type Source = "new" | "team";

const t = copy.ui2.global.newProject;
const visibilityText = copy.ui2.project.visibility;
const teamText = copy.ui2.project.teamKnowledge;

/** What is fixed once the project stands (A1): plain text, not fields that cannot be changed. */
function FixedProject(props: { project: Project }) {
  const { project } = props;
  const rows: Array<[string, string]> = [[t.fixed.name, project.name]];
  if (project.client) rows.push([t.fixed.client, project.client]);
  rows.push([visibilityText.label, visibilityLabel(project.visibility)]);
  return (
    <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-2 text-base" data-testid="new-project-fixed">
      {rows.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="min-w-0 truncate font-medium text-foreground">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * Nieuw project (sketch 05; spec §10.4): a hero dialog with the name, the client (suggested from other
 * projects, free text allowed), where it starts from (empty, or the team knowledge of a team: in view,
 * above the link, G31) and who sees it (Alleen jij / Met je team; "team" locked with the reason where the
 * server cannot, P4). Those two are different things, each with its own name and one line (besluit C3).
 * The rest is rare (P3) and sits under "Meer opties": a starter, the AI and the fixed instructions. A
 * project is a werkmap in Mijn agent, so there is no folder to choose. The key is not rare: where a project
 * needs its own key or no key is linked yet, its field stays in view. Lands on the project with the composer
 * focused, or, from a team, on its Teamkennis group. From a team the project is made first and the team
 * knowledge fetched after, all as one action "Project maken…" with the form as it stands (P11). Only when the
 * fetch failed does the window turn into "Teamkennis ophalen voor <naam>" (A1): what the project is shows as
 * text, the link that failed stays in its field, and the next try fetches only (delen-op-verzoek fase 3, weg
 * b). One verb in the button, while busy and in the toast (A5, C2).
 */
export function NewProjectDialog(props: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const backend = useBackend();
  const status = useStatus();
  const client = useQueryClient();
  const rememberProject = useUi((state) => state.rememberProject);
  const draft = useProjectDraft();
  const [source, setSource] = useState<Source>("new");
  const [check, setCheck] = useState<RemoteCheck | null>(null);
  const [linkState, setLinkState] = useState<LinkState>("empty");
  const [moreOpen, setMoreOpen] = useState(false);
  // One busy state for the whole action (P11): making the project and fetching its team knowledge are steps of it.
  const [busy, setBusy] = useState(false);
  // The project made by an earlier try in this window. `draft.create` forgets it once it has succeeded, and
  // a failed fetch must not make a second project: the next try only fetches. So from then on all of the
  // project is fixed here; only the link can change.
  const [made, setMade] = useState<Project | null>(null);
  // The fetch after making it failed: from then on the window is about fetching only (A1).
  const [retry, setRetry] = useState(false);
  // The link in the field, kept when the window turns, so the one that failed stays in view (P11).
  const [link, setLink] = useState("");
  const running = useRef(false);
  const shared = useAddShared(null, "fetch");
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
      // Closing stops the wait, not the fetch: the server links the team knowledge by itself when it is done.
      stopWaiting();
      if (made) void client.invalidateQueries({ queryKey: keys.projects });
      setMade(null);
      setRetry(false);
      setLink("");
      abandon();
      return;
    }
    reset();
    setSource("new");
    setCheck(null);
    setMoreOpen(false);
    setBusy(false);
    setMade(null);
    setRetry(false);
    setLink("");
    shared.clearError();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.open, reset, abandon, stopWaiting, client]);

  const fromTeam = source === "team";
  const ok = check?.ok ? check : null;

  const submit = async () => {
    // Enter in the key field submits the form while the button is disabled: one run at a time.
    if (running.current) return;
    if (fromTeam && !ok) return;
    shared.clearError();
    running.current = true;
    setBusy(true);
    try {
      let project = made;
      if (!project) {
        project = await draft.create({ requireKey: false });
        if (!project) return;
        setMade(project);
      }
      if (ok) {
        // The project stands; its team knowledge is fetched next, by the same action as "Teamkennis toevoegen".
        const outcome = await shared.add(ok.sshUrl, { target: project.id, toast: false });
        // Failed: the window stays open with the reason, and the next try fetches only. Closed: it was dismissed.
        if (outcome !== "done") {
          if (outcome === "failed") setRetry(true);
          return;
        }
      }
      void client.invalidateQueries({ queryKey: keys.clients });
      rememberProject(project.id);
      setMade(null);
      props.onOpenChange(false);
      // What the action did, in its own words (A5, C2).
      toast(!ok ? t.created : retry ? (ok.empty ? copy.brain.shared.setUpDone : t.fetched) : ok.empty ? t.createdSetUp : t.createdWithKnowledge);
      if (ok) {
        // From a team it opens on its Teamkennis group, where its state shows (brief §8).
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
  const formError = draft.error?.field === "form" ? draft.error.message : null;
  const sharing = backend.capabilities.sharing;
  const visibility: ProjectVisibility = sharing ? draft.visibility : "private";
  // The button and Enter in a field (which sends the form past a disabled button) ask the same.
  // No team knowledge at that link, or nothing at all: trying the same link again cannot help (A3).
  const otherLink = shared.error?.code === "not_a_brain" || shared.error?.code === "not_found";
  const canCreate = !busy && !readOnly && (made !== null || Boolean(draft.name.trim())) && !(fromTeam && !ok) && !otherLink;
  // Why the button waits on the link, next to it (A7).
  const waitReason = fromTeam && !busy ? (otherLink ? t.otherLink : linkWaitReason(linkState)) : null;
  const empty = ok?.empty ?? false;

  const primaryLabel = retry
    ? busy
      ? empty ? copy.brain.shared.settingUp : copy.brain.shared.fetchingAgain
      : empty ? copy.brain.shared.setUpAgain : copy.brain.shared.fetchAgain
    : busy ? t.creating : t.create;

  const linkField = (
    <BrainLinkField
      check={check}
      disabled={busy}
      emptyText={copy.newProject.team.empty}
      stale={shared.error !== null}
      initialUrl={link}
      onUrlChange={setLink}
      onStateChange={setLinkState}
      onCheck={(next) => {
        setCheck(next);
        shared.clearError();
        if (next?.ok && !made && !draft.name.trim()) draft.setName(next.name);
      }}
    />
  );
  const problem = shared.error ? <ProblemLine sentence={shared.error.sentence} detail={shared.error.detail} testId="new-project-fetch-error" /> : null;

  return (
    <Dialog
      open={props.open}
      onOpenChange={props.onOpenChange}
      variant="hero"
      size="xl"
      // Only the title (A70, DESIGN.md P2): no breadcrumb and no description above the fields.
      title={made && retry ? copy.brain.shared.fetchTitle(made.name) : t.title}
      initialFocus={draft.nameInput}
      footer={
        <>
          {waitReason ? (
            <span className="me-auto self-center text-sm text-muted-foreground" data-testid="new-project-wait">
              {waitReason}
            </span>
          ) : null}
          <Button variant="outline" size="lg" onClick={() => props.onOpenChange(false)}>
            {made && retry ? t.close : t.cancel}
          </Button>
          <Button variant="primary" size="lg" onClick={() => void submit()} disabled={!canCreate} data-testid="project-create">
            {/* One busy label (P11): the steps behind it are not states of their own. */}
            {primaryLabel}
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
        {made && retry ? (
          <>
            {/* The fetch failed and the project stands: one line with where it stands, what it is as text, and the link (A1). */}
            <p className="text-base text-foreground" role="status" data-testid="new-project-stands">
              {copy.brain.shared.standsWithout(made.name)}
            </p>
            <FixedProject project={made} />
            {linkField}
          </>
        ) : (
          <>
            <NameField draft={draft} size="lg" look={false} label={t.name} placeholder={t.namePlaceholder} />
            <ClientField value={draft.client} onChange={draft.setClient} disabled={busy} />

            {backend.capabilities.brains ? (
              <div className="flex flex-col gap-3">
                <SegmentedControl
                  value={source}
                  onValueChange={(value) => {
                    setSource(value);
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
                <p className="text-sm text-muted-foreground" aria-live="polite">
                  {fromTeam ? teamText.newLine : teamText.newLineEmpty}
                </p>
                {fromTeam ? linkField : null}
              </div>
            ) : null}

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
                  { value: "private", label: visibilityText.private },
                  { value: "team", label: visibilityText.team, lockedReason: sharing ? undefined : visibilityText.locked },
                ]}
              />
              <p className="text-sm text-muted-foreground" aria-live="polite">
                {visibility === "team" ? visibilityText.teamBody : visibilityText.privateBody}
              </p>
            </div>

            {/* Not rare where it applies: a project in workspace mode, or a person without a key, needs it to start. */}
            <KeyField draft={draft} required={false} size="lg" />

            {/* Rare decisions (P3); every one is editable later in the project's Instellingen. */}
            <Disclosure label={t.more} size="md" className="-mx-1" panelClassName="ps-1 pt-4" open={moreOpen} onOpenChange={setMoreOpen} keepMounted testId="new-project-more">
              {/* Kept mounted (the fields hold their state), so inert while closed: the dialog's focus trap would
                  otherwise count the hidden fields as its last stop and Tab would leave the modal (S7). */}
              <div className="flex flex-col gap-5" inert={!moreOpen}>
                {fromTeam ? null : <StarterField draft={draft} />}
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
          </>
        )}

        {readOnly ? <Locked>{copy.settings.readOnly}</Locked> : null}
        {problem}
        {formError ? (
          <p className="text-sm text-destructive-foreground" role="alert">
            {formError}
          </p>
        ) : null}
        <button type="submit" hidden />
      </form>
    </Dialog>
  );
}
