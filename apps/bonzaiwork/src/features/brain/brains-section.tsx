import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { useBackend } from "~/backend/context";
import { keys, useBrainAuthor, usePersonalBrain } from "~/backend/queries";
import { OpenFolderButton } from "~/components/open-folder-button";
import { Button } from "~/components/ui/button";
import { Field, Input } from "~/components/ui/field";
import { Locked, Row, Section } from "~/components/ui/misc";
import { reportFailure } from "~/components/ui/failure";
import { toast } from "~/components/ui/toast";
import { copy } from "~/copy";
import { errorText } from "~/lib/errors";
import { navigate } from "~/lib/router";

import { authorProblems } from "./model";

function Author() {
  const backend = useBackend();
  const client = useQueryClient();
  const author = useBrainAuthor();
  // Never filled in beforehand (C6): what is set, or what the person types.
  const current = author.data?.author ?? null;
  const [name, setName] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const shownName = name ?? current?.name ?? "";
  const shownEmail = email ?? current?.email ?? "";
  const changed = shownName.trim() !== (author.data?.author?.name ?? "") || shownEmail.trim() !== (author.data?.author?.email ?? "");
  // What keeps "Opslaan" off, under its field (A46); only once something is typed, an empty form is no mistake.
  const problems = authorProblems(shownName, shownEmail);

  const save = async () => {
    setBusy(true);
    try {
      await backend.brains.setAuthor({ name: shownName.trim(), email: shownEmail.trim() });
      await client.invalidateQueries({ queryKey: keys.brainAuthor });
      setName(null);
      setEmail(null);
      toast(copy.brain.authorSaved);
    } catch (failure) {
      reportFailure(errorText(failure));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      className="grid gap-3 py-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      {/* An empty field says what it needs even before anything is typed (review-1 rij 5, C6). */}
      <Field label={copy.brain.authorName} error={changed && shownName ? problems.name : null} hint={shownName ? undefined : (problems.name ?? undefined)}>
        {(id, describedBy) => <Input id={id} aria-describedby={describedBy} value={shownName} onChange={(event) => setName(event.target.value)} autoComplete="name" />}
      </Field>
      <Field label={copy.brain.authorEmail} error={changed && shownEmail ? problems.email : null} hint={shownEmail ? undefined : (problems.email ?? undefined)}>
        {(id, describedBy) => <Input id={id} aria-describedby={describedBy} type="email" value={shownEmail} onChange={(event) => setEmail(event.target.value)} autoComplete="email" />}
      </Field>
      <Button type="submit" variant="secondary" disabled={busy || !changed || !problems.ok}>
        {copy.settings.save}
      </Button>
      {/* A name typed but not saved yet says so, and what the team sees (A47). */}
      {changed && problems.ok ? (
        <p className="text-xs text-muted-foreground sm:col-span-3" data-testid="author-unsaved">
          {copy.brain.authorUnsaved}
        </p>
      ) : null}
    </form>
  );
}

/** App settings, "Breinen": the personal brain as a row that opens Jouw brein, and the name in every brain's history. */
export function BrainsAppSection() {
  const backend = useBackend();
  const personal = usePersonalBrain();
  if (!backend.capabilities.brains) {
    return (
      <Section title={copy.settings.appSections.brains}>
        <Row label={copy.brain.personalTitle} value={<Locked>{copy.brain.locked}</Locked>} />
      </Section>
    );
  }
  return (
    <Section title={copy.settings.appSections.brains}>
      {/* The agent exists from the first start on; no row only while the list loads. */}
      {personal ? (
        // No path in view: "Openen" takes you there (slotronde, review-2 rij 2).
        <Row
          label={copy.brain.personalTitle}
          action={
            <>
              <OpenFolderButton path={personal.path} />
              <Button variant="secondary" size="sm" onClick={() => navigate({ name: "brain" })}>{copy.brain.personalOpen}</Button>
            </>
          }
        />
      ) : null}
      {backend.capabilities.teamKnowledge || backend.capabilities.remotePersonalStorage ? (
        <>
          <div className="pt-3 text-sm font-medium">{copy.brain.authorTitle}</div>
          <Author />
        </>
      ) : null}
    </Section>
  );
}
