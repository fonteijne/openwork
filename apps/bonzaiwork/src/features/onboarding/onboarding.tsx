import { useBackend } from "~/backend/context";
import { useBrainStorage, useStatus } from "~/backend/queries";
import { BrandMark } from "~/components/brand";
import { Chip } from "~/components/ui/chip";
import { Disclosure } from "~/components/ui/disclosure";
import { Button } from "~/components/ui/button";
import { Locked } from "~/components/ui/misc";
import { copy } from "~/copy";
import { problemCopy } from "~/copy/problems";
import { navigate } from "~/lib/router";

import { KeyField, NameField, StarterField, focusComposerWhenReady } from "../projects/project-form";
import { useUi } from "../shell/ui-store";
import { useFirstStart } from "./first-start";

/**
 * First start, one screen (brief §3, concept §10; assessment I-1): "Waar werk je aan?" with the
 * name, the key (toegangscode), starter chips and "Project maken". It makes the person's agent first (the personal
 * brain, which is never optional: delen-op-verzoek §3a) and then the first project, behind one busy
 * label (P11: the steps are not states). The key is required and checked before the first project opens (a
 * refused key keeps the person here with the error under the field, C6); a step that failed is
 * continued by the next "Begin", never made twice (`useFirstStart`). In user mode the one key is
 * linked first. Lands in the new project's empty chat with the composer focused. No sentence explains the interface (P1); the server row keeps its URL for
 * the smoke test but no longer names the vendor (C3). UI v2: a white card on the stone window, the
 * title at page-title scale.
 */
export function Onboarding() {
  const backend = useBackend();
  const status = useStatus();
  const rememberProject = useUi((state) => state.rememberProject);
  const { draft, begin: start } = useFirstStart();
  const readOnly = status.data?.readOnly ?? false;
  // The server could not read its list of breinen and had no good version (G82): the folders are still there.
  const lost = useBrainStorage().data?.some((notice) => notice.code === "lost") ?? false;
  // Every project is a folder in Mijn agent (delen-op-verzoek fase 2, 3): a server without the brains
  // cannot make it, so nothing starts there (no key linked halfway), and the screen says why (P4).
  const brainsOn = backend.capabilities.brains;
  // The button and Enter in a field (which sends the form past a disabled button) ask the same.
  const canBegin = !draft.busy && !readOnly && brainsOn;

  const begin = async () => {
    const project = await start();
    if (!project) return;
    rememberProject(project.id);
    // Straight to the new project's empty chat: that is where the first message is typed.
    navigate({ name: "project", projectId: project.id, chatId: null }, { replace: true });
    focusComposerWhenReady();
  };

  return (
    <main className="flex min-h-dvh items-center justify-center overflow-y-auto bg-shell px-4 py-10">
      {/* No header here: in the desktop shell this strip moves the window. */}
      <div className="fixed inset-x-0 top-0 h-10" data-titlebar="strip" aria-hidden="true" />
      <form
        className="flex w-full max-w-lg flex-col gap-6 rounded-window bg-background px-6 py-8 shadow-card sm:px-10 sm:py-10"
        data-testid="welcome"
        onSubmit={(event) => {
          event.preventDefault();
          if (canBegin) void begin();
        }}
      >
        <div className="flex items-center gap-2.5">
          <BrandMark className="size-8" />
          <span className="text-base font-semibold tracking-tight">{copy.appName}</span>
          {backend.mode === "demo" ? (
            <Chip tone="accent" size="sm">
              {copy.boot.demoBadge}
            </Chip>
          ) : null}
        </div>

        {/* The one title on the screen (P2), at the UI v2 page-title scale (40px; deliberately above DESIGN.md V1, per the sketches). */}
        <h1 className="text-3xl font-semibold text-foreground sm:text-4xl">{copy.onboarding.title}</h1>
        {lost ? (
          <p className="text-base text-foreground" role="status" data-testid="welcome-lost">
            {problemCopy.storage.lost}
          </p>
        ) : null}

        <NameField draft={draft} autoFocus size="lg" />
        <StarterField draft={draft} />
        <KeyField draft={draft} required hint testId="litellm-key-input" size="lg" />
        {draft.asksKey && status.data?.litellmBaseUrl ? (
          // The address of the AI server is a technical fact: out of the default view (P3), kept for the smoke test.
          <Disclosure label={copy.newProject.technical} size="sm" keepMounted panelClassName="ps-6">
            <div className="flex min-w-0 items-baseline gap-3 text-sm">
              <span className="shrink-0 text-muted-foreground">{copy.newProject.server}</span>
              <span className="min-w-0 truncate font-mono text-subtle-foreground" data-testid="litellm-server" title={status.data.litellmBaseUrl}>
                {status.data.litellmBaseUrl}
              </span>
            </div>
          </Disclosure>
        ) : null}

        {draft.error?.field === "form" ? (
          <p className="text-sm text-destructive-foreground" role="alert">
            {draft.error.message}
          </p>
        ) : null}
        {readOnly ? <Locked>{copy.settings.readOnly}</Locked> : null}
        {brainsOn ? null : (
          // The server is asked once, at the start: a slow answer reads as "no brains". Loading
          // BonzaiWork again asks again, and opens this screen when they are there.
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <Locked>{copy.onboarding.noBrains}</Locked>
            <Button variant="secondary" size="sm" onClick={() => window.location.reload()}>
              {copy.boot.retry}
            </Button>
          </div>
        )}

        <Button type="submit" variant="primary" size="lg" className="mt-2 h-12 rounded-full text-base" disabled={!canBegin} data-testid="litellm-key-submit">
          {draft.busy ? copy.onboarding.beginning : copy.onboarding.begin}
        </Button>
      </form>
    </main>
  );
}
