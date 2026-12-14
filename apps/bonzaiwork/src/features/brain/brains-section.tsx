import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { useBackend } from "~/backend/context";
import { keys, useBrainAuthor, usePersonalBrain } from "~/backend/queries";
import { OpenFolderButton } from "~/components/open-folder-button";
import { Button } from "~/components/ui/button";
import { Field, Input } from "~/components/ui/field";
import { Locked, Row, Section } from "~/components/ui/misc";
import { toast } from "~/components/ui/toast";
import { copy } from "~/copy";
import { errorText } from "~/lib/errors";
import { navigate } from "~/lib/router";

function Author() {
  const backend = useBackend();
  const client = useQueryClient();
  const author = useBrainAuthor();
  const current = author.data?.author ?? author.data?.suggested ?? null;
  const [name, setName] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const shownName = name ?? current?.name ?? "";
  const shownEmail = email ?? current?.email ?? "";
  const changed = shownName.trim() !== (author.data?.author?.name ?? "") || shownEmail.trim() !== (author.data?.author?.email ?? "");

  const save = async () => {
    setBusy(true);
    try {
      await backend.brains.setAuthor({ name: shownName.trim(), email: shownEmail.trim() });
      await client.invalidateQueries({ queryKey: keys.brainAuthor });
      setName(null);
      setEmail(null);
      toast(copy.brain.authorSaved);
    } catch (failure) {
      toast(errorText(failure), { tone: "error" });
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
      <Field label={copy.brain.authorName}>{(id) => <Input id={id} value={shownName} onChange={(event) => setName(event.target.value)} autoComplete="name" />}</Field>
      <Field label={copy.brain.authorEmail}>{(id) => <Input id={id} type="email" value={shownEmail} onChange={(event) => setEmail(event.target.value)} autoComplete="email" />}</Field>
      <Button type="submit" variant="secondary" disabled={busy || !changed || !shownName.trim() || !shownEmail.includes("@")}>
        {copy.settings.save}
      </Button>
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
        <Row
          label={copy.brain.personalTitle}
          hint={personal.path}
          action={
            <>
              <OpenFolderButton path={personal.path} />
              <Button variant="secondary" size="sm" onClick={() => navigate({ name: "brain" })}>{copy.brain.personalOpen}</Button>
            </>
          }
        />
      ) : null}
      <div className="pt-3 text-sm font-medium">{copy.brain.authorTitle}</div>
      <Author />
    </Section>
  );
}
