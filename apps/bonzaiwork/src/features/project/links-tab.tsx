import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Ellipsis, ExternalLink, Link2, Plus, Trash2 } from "lucide-react";

import { useBackend } from "~/backend/context";
import { linkHost, normalizeLinkUrl } from "~/backend/links";
import { keys, useLinks, useStatus } from "~/backend/queries";
import type { Project, ProjectLink } from "~/backend/types";
import { Button } from "~/components/ui/button";
import { Field, Input } from "~/components/ui/field";
import { Menu, MenuItem, MenuLabel } from "~/components/ui/menu";
import { EmptyState, Locked, MetaLine, Skeleton } from "~/components/ui/misc";
import { Dialog } from "~/components/ui/overlay";
import { reportFailure } from "~/components/ui/failure";
import { toast } from "~/components/ui/toast";
import { copy } from "~/copy";
import { cn } from "~/lib/cn";
import { errorText } from "~/lib/errors";

import { shortDate } from "./project-model";
import { PROJECT_COLUMN } from "./frame";

const text = copy.ui2.project.links;
const days = copy.ui2.project.sessions;

/** "Link toevoegen": title (optional, the host otherwise) and a web address; only http(s) is accepted. */
function AddLinkDialog(props: { project: Project; open: boolean; onOpenChange: (open: boolean) => void }) {
  const backend = useBackend();
  const client = useQueryClient();
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const urlInput = useRef<HTMLInputElement>(null);

  const reset = () => {
    setTitle("");
    setUrl("");
    setError(null);
  };
  const submit = async () => {
    if (!normalizeLinkUrl(url)) {
      setError(text.invalid);
      urlInput.current?.focus();
      return;
    }
    setBusy(true);
    try {
      await backend.links.add(props.project.id, { title, url });
      await client.invalidateQueries({ queryKey: keys.links(props.project.id) });
      toast(text.added);
      reset();
      props.onOpenChange(false);
    } catch (failure) {
      setError(errorText(failure));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={props.open}
      onOpenChange={(open) => {
        if (!open) reset();
        props.onOpenChange(open);
      }}
      variant="hero"
      size="md"
      eyebrow={`${props.project.name} / ${text.title}`}
      title={text.add}
      description={text.dialogDescription}
      initialFocus={urlInput}
      footer={
        <>
          <Button variant="outline" size="lg" className="rounded-full" onClick={() => props.onOpenChange(false)}>
            {copy.common.cancel}
          </Button>
          <Button variant="primary" size="lg" className="rounded-full" disabled={busy || !url.trim()} aria-busy={busy} onClick={() => void submit()} data-testid="link-add-submit">
            {text.add}
          </Button>
        </>
      }
    >
      <form
        className="flex flex-col gap-5"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <Field label={text.urlLabel} size="lg" error={error}>
          {(id, describedBy) => (
            <Input
              ref={urlInput}
              id={id}
              size="lg"
              type="url"
              inputMode="url"
              autoComplete="url"
              aria-describedby={describedBy}
              aria-invalid={error ? true : undefined}
              value={url}
              placeholder={text.urlPlaceholder}
              onChange={(event) => {
                setUrl(event.target.value);
                setError(null);
              }}
              data-testid="link-url"
            />
          )}
        </Field>
        <Field label={text.titleLabel} size="lg" optional>
          {(id, describedBy) => <Input id={id} size="lg" aria-describedby={describedBy} value={title} placeholder={text.titlePlaceholder} onChange={(event) => setTitle(event.target.value)} data-testid="link-title" />}
        </Field>
        {/* Enter in either field submits. */}
        <button type="submit" hidden />
      </form>
    </Dialog>
  );
}

function LinkRow(props: { project: Project; link: ProjectLink; readOnly: boolean; now: number }) {
  const backend = useBackend();
  const client = useQueryClient();
  const { link } = props;
  const host = linkHost(link.url);
  const refresh = () => client.invalidateQueries({ queryKey: keys.links(props.project.id) });
  const remove = async () => {
    try {
      await backend.links.remove(props.project.id, link.id);
      await refresh();
      // Undo re-adds the same link (P8): no confirmation dialog for a reversible action.
      reportFailure(text.removed, {
        action: {
          label: copy.common.undo,
          onClick: () =>
            void backend.links
              .add(props.project.id, { title: link.title, url: link.url })
              .then(async () => {
                await refresh();
                toast(text.restored);
              })
              .catch((failure: unknown) => toast(errorText(failure), { })),
        }, });
    } catch (failure) {
      reportFailure(errorText(failure));
    }
  };
  // The row and the ⋯ menu's "Openen" share it: a page the browser does not open says so (live shell).
  const open = () => void backend.desktop.openUrl(link.url).catch((failure: unknown) => reportFailure(errorText(failure)));
  return (
    <li className="group/row relative border-b border-border" data-testid="link-row">
      <button
        type="button"
        onClick={open}
        title={link.url}
        className="flex min-h-14 w-full min-w-0 items-center gap-4 rounded-lg py-2 ps-1 pe-12 text-start outline-none transition-colors duration-100 hover:bg-hover focus-visible:outline-2 focus-visible:outline-ring"
      >
        <Link2 className="size-5 shrink-0 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-lg font-medium text-foreground">{link.title}</span>
          <MetaLine parts={[host, shortDate(link.addedAt, props.now, days)]} />
        </span>
        <ExternalLink className="size-4 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover/row:opacity-100" aria-hidden="true" />
      </button>
      {/* The ⋯ takes the place of the ↗ on hover and focus, as on the session rows (always shown on touch). */}
      <div className="absolute inset-y-0 end-1 flex items-center opacity-0 transition-opacity duration-100 group-hover/row:opacity-100 group-focus-within/row:opacity-100 has-[[data-popup-open]]:opacity-100 pointer-coarse:opacity-100">
        <Menu align="end" trigger={<Button variant="quiet" size="icon-sm" aria-label={text.actions(link.title)}><Ellipsis /></Button>}>
          <MenuItem icon={<ExternalLink />} onClick={open}>
            {text.open}
          </MenuItem>
          <MenuItem icon={<Trash2 />} danger disabled={props.readOnly} onClick={() => void remove()}>
            {text.remove}
          </MenuItem>
          {/* A disabled action says why (P4). */}
          {props.readOnly ? <MenuLabel>{text.readOnly}</MenuLabel> : null}
        </Menu>
      </div>
    </li>
  );
}

/**
 * Links (spec §10.2): the web pages that belong to the project, newest first; a row opens the page in
 * the browser, ⋯ removes it with undo. Locked where the backend keeps no links (P4); a note says so
 * when they stay on this device only.
 */
export function LinksTab(props: { project: Project }) {
  const backend = useBackend();
  const status = useStatus();
  const links = useLinks(props.project.id);
  const [adding, setAdding] = useState(false);
  const readOnly = status.data?.readOnly ?? false;
  const where = backend.capabilities.links;
  const now = Date.now();

  if (where === false) {
    return (
      <main className="min-h-0 flex-1 overflow-y-auto" aria-label={text.title}>
        <div className={cn(PROJECT_COLUMN, "pt-6 pb-16")}>
          <EmptyState icon={<Link2 />} title={text.title} body={<Locked className="text-sm">{text.locked}</Locked>} />
        </div>
      </main>
    );
  }

  const list = links.data ?? [];
  const addButton = (
    <Button variant="secondary" className="rounded-full" disabled={readOnly} onClick={() => setAdding(true)} data-testid="link-add">
      <Plus />
      {text.add}
    </Button>
  );

  return (
    <main className="min-h-0 flex-1 overflow-y-auto" aria-label={text.title} data-testid="project-links">
      <div className={cn(PROJECT_COLUMN, "pt-5 pb-16")}>
        <div className="flex flex-wrap items-center gap-3 pb-2">
          <div className="flex min-w-0 flex-1 flex-col gap-1 text-base text-muted-foreground">
            {where === "device" ? <Locked className="text-sm">{text.deviceOnly}</Locked> : null}
            {/* Read-only: "Link toevoegen" and "Verwijderen" stay visible but disabled; this line says why (P4). */}
            {readOnly ? <Locked className="text-sm">{text.readOnly}</Locked> : null}
          </div>
          {list.length ? addButton : null}
        </div>
        {links.isLoading ? (
          <ul className="flex flex-col" aria-busy="true">
            {["w-1/3", "w-1/2"].map((width) => (
              <li key={width} className="flex h-14 items-center gap-4 border-b border-border ps-1">
                <Skeleton className="size-5" />
                <div className="flex flex-1 flex-col gap-1.5">
                  <Skeleton className={cn("h-4", width)} />
                  <Skeleton className="h-3 w-32" />
                </div>
              </li>
            ))}
          </ul>
        ) : links.isError ? (
          <p className="pt-4 text-base text-muted-foreground">
            {text.loadFailed}{" "}
            <Button variant="link" size="md" onClick={() => void links.refetch()}>
              {text.retry}
            </Button>
          </p>
        ) : list.length ? (
          <ul className="flex flex-col" data-testid="links-list">
            {list.map((link) => (
              <LinkRow key={link.id} project={props.project} link={link} readOnly={readOnly} now={now} />
            ))}
          </ul>
        ) : (
          <EmptyState icon={<Link2 />} title={text.empty} body={text.emptyBody} action={addButton} />
        )}
      </div>
      <AddLinkDialog project={props.project} open={adding} onOpenChange={setAdding} />
    </main>
  );
}
