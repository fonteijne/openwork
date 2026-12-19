import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Ellipsis, Info, LogIn, Pencil, Plus, RefreshCw, Trash2 } from "lucide-react";
import type { ReactNode } from "react";

import { useBackend } from "~/backend/context";
import { keys } from "~/backend/queries";
import type { Connection, ConnectionStatus, ConnectionTarget } from "~/backend/types";
import { Button } from "~/components/ui/button";
import { Chip, StatusChip, type ChipStatus } from "~/components/ui/chip";
import { Field, Input } from "~/components/ui/field";
import { Menu, MenuItem, MenuSeparator } from "~/components/ui/menu";
import { InlineError, Row, Section, Skeleton } from "~/components/ui/misc";
import { ConfirmDialog, Dialog } from "~/components/ui/overlay";
import { SegmentedControl } from "~/components/ui/segmented";
import { Switch } from "~/components/ui/switch";
import { toast } from "~/components/ui/toast";
import { copy } from "~/copy";
import { cn } from "~/lib/cn";
import { errorText } from "~/lib/errors";
import { recordError } from "~/lib/recent-errors";
import { suggestedServiceLabel } from "~/lib/service-labels";

import { attempt, humanize, NAME_PATTERN } from "./shared";

/**
 * Names people recognise for connection slugs the build does not suggest: the demo's, common ones, and the
 * services that were suggested before the build supplied its own list (their connections keep their name).
 */
const KNOWN_LABELS: Record<string, string> = {
  notion: "Notion",
  linear: "Linear",
  github: "GitHub",
  atlassian: copy.settings.connections.atlassian,
  hubspot: "HubSpot",
  "google-drive": "Google Drive",
  mailchimp: "Mailchimp",
  "exact-online": "Exact Online",
  gmail: "Gmail",
};

/** What people call a connection: the build's own name for it, else a known one, else its name made readable. */
export function connectionLabel(name: string): string {
  return suggestedServiceLabel(name) ?? KNOWN_LABELS[name] ?? humanize(name);
}

/** What a personal connection reaches, said before it is made (spec AC-2) and in the empty list. */
export function ReachNotice(): ReactNode {
  return (
    <>
      <p>{copy.settings.connections.personal.reach}</p>
      <p className="mt-1 text-muted-foreground">{copy.settings.connections.personal.staysInProject}</p>
    </>
  );
}

/**
 * The service mark slot (V5): a tile with the service's initials, in the row's leading slot, until
 * the real logo assets land (seam). Never a generic icon for a company.
 */
export function ServiceMark(props: { name: string; className?: string }) {
  const label = connectionLabel(props.name);
  const initials = label
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("");
  return (
    <span aria-hidden="true" className={cn("flex size-7 shrink-0 items-center justify-center rounded-md bg-muted text-xs font-semibold tracking-tight text-foreground", props.className)}>
      {initials}
    </span>
  );
}

export const CHIP_STATUS: Record<ConnectionStatus, ChipStatus> = { connected: "idle", disabled: "idle", needs_auth: "waiting", failed: "failed", pending: "running" };

/** "HubSpot verbonden · Exact Online: inloggen nodig" for the Overzicht. */
export function connectionsSummary(connections: readonly Connection[]): string {
  const connected = connections.filter((connection) => connection.status === "connected").length;
  const attention = connections.filter((connection) => connection.status === "needs_auth" || connection.status === "failed").length;
  return connections.length ? copy.settings.connectionsSummary(connected, attention) || copy.settings.connections.status.disabled : copy.settings.none;
}

type SignInStart = (name: string, options: { signal: AbortSignal; onBrowserOpened: () => void }) => Promise<void>;

/**
 * The sign-in of a connection in the system browser, the same for a project's and a personal one: one at a time,
 * "waiting" once the browser is open, and an error kept where it happened. `scope` is where it started (the project,
 * or My agent): leaving it cancels a sign-in that is still waiting.
 */
export function useConnectionSignIn(options: { scope: string; signIn: SignInStart; refresh: () => Promise<unknown> }) {
  const request = useRef<AbortController | null>(null);
  const [active, setActive] = useState<{ name: string; waiting: boolean } | null>(null);
  const [error, setError] = useState<{ scope: string; name: string; message: string } | null>(null);
  const { scope, signIn, refresh } = options;
  useEffect(() => () => request.current?.abort(), [scope]);

  const start = async (name: string) => {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setActive({ name, waiting: false });
    setError(null);
    try {
      await signIn(name, {
        signal: controller.signal,
        onBrowserOpened: () => setActive({ name, waiting: true }),
      });
      await refresh();
    } catch (failure) {
      if (!controller.signal.aborted) {
        const message = errorText(failure);
        recordError(`failure: ${message}`);
        setError({ scope, name, message });
      }
    } finally {
      request.current = null;
      setActive(null);
    }
  };
  const cancel = () => {
    request.current?.abort();
    setActive((current) => current ? { ...current, waiting: false } : null);
  };
  return { active, error, start, cancel };
}

/** "Finish signing in in your browser", with a way to stop waiting: shown while a sign-in waits for the service. */
export function SignInDialog(props: { signIn: ReturnType<typeof useConnectionSignIn> }) {
  const { active, cancel } = props.signIn;
  return (
    <Dialog
      open={active?.waiting === true}
      onOpenChange={(open) => { if (!open) cancel(); }}
      title={active ? copy.settings.connections.signInInBrowser(connectionLabel(active.name)) : ""}
      footer={<Button variant="secondary" onClick={cancel}>{copy.common.cancel}</Button>}
    >
      {null}
    </Dialog>
  );
}

/** What a connection is, for people who need to know: its kind and its address or command (P3). */
export function ConnectionDetails(props: { connection: Connection | null; onClose: () => void }) {
  const { connection } = props;
  return (
    <Dialog open={connection !== null} onOpenChange={(open) => !open && props.onClose()} title={connection ? connectionLabel(connection.name) : ""}>
      {connection ? (
        <div className="flex flex-col">
          <Row label={copy.settings.connections.name} value={<Chip mono>{connection.name}</Chip>} />
          <Row label={copy.settings.connections.kind} value={connection.kind === "remote" ? copy.settings.connections.remote : copy.settings.connections.local} />
          <Row label={connection.kind === "remote" ? copy.settings.connections.url : copy.settings.connections.command} value={<span className="break-all font-mono text-xs">{connection.target}</span>} className="[&>div:last-child]:max-w-full [&>div:last-child>div]:whitespace-normal" />
        </div>
      ) : null}
    </Dialog>
  );
}

/**
 * Connections (brief §6; assessment P-5): mark + label, status as icon + word (C5), and the one
 * action the status asks for: sign in again, retry, or the on/off switch. Address and command live
 * in the overflow under "Technische details" (P3, C3); "Aanpassen" there changes them. A connection
 * set for all projects is not changed from one project.
 */
export function ConnectionsSection(props: { projectId: string }) {
  const backend = useBackend();
  const client = useQueryClient();
  const connections = useQuery({
    queryKey: keys.connections(props.projectId),
    queryFn: () => backend.config.connections(props.projectId),
    // OAuth may complete before the service has reconnected. Keep the visible status fresh while it starts.
    refetchInterval: (query) => query.state.data?.some((connection) => connection.status === "pending") ? 1_000 : false,
  });
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Connection | null>(null);
  const [removing, setRemoving] = useState<Connection | null>(null);
  const [details, setDetails] = useState<Connection | null>(null);
  const refresh = () => client.invalidateQueries({ queryKey: keys.connections(props.projectId) });
  const signIn = useConnectionSignIn({
    scope: props.projectId,
    signIn: (name, options) => backend.config.signInConnection(props.projectId, name, options),
    refresh,
  });

  const action = (connection: Connection) => {
    switch (connection.status) {
      case "needs_auth":
        return (
          <Button variant="secondary" size="sm" disabled={signIn.active !== null} onClick={() => void signIn.start(connection.name)}>
            <LogIn />
            {copy.settings.connections.signIn}
          </Button>
        );
      case "failed":
        return (
          <Button
            variant="secondary"
            size="sm"
            onClick={() =>
              void attempt(async () => {
                await backend.config.setConnectionEnabled(props.projectId, connection.name, false);
                await backend.config.setConnectionEnabled(props.projectId, connection.name, true);
                await refresh();
              }, copy.settings.connections.retried)
            }
          >
            <RefreshCw />
            {copy.settings.connections.retry}
          </Button>
        );
      default:
        return (
          <Switch
            checked={connection.enabled}
            label={copy.settings.connections.toggle(connectionLabel(connection.name), connection.enabled)}
            onCheckedChange={(enabled) =>
              void attempt(async () => {
                await backend.config.setConnectionEnabled(props.projectId, connection.name, enabled);
                await refresh();
              })
            }
          />
        );
    }
  };

  return (
    <>
      <Section
        title={copy.settings.connections.title}
        action={
          <Button variant="quiet" size="sm" onClick={() => setAdding(true)} data-testid="settings-connection-add">
            <Plus />
            {copy.settings.connections.add}
          </Button>
        }
      >
        {connections.isLoading ? (
          <Skeleton className="my-3 h-4 w-48" />
        ) : connections.data?.length ? (
          connections.data.map((connection) => (
            <Row
              key={connection.name}
              label={
                <span className="flex items-center gap-2.5">
                  <ServiceMark name={connection.name} />
                  {connectionLabel(connection.name)}
                </span>
              }
              hint={signIn.error?.scope === props.projectId && signIn.error.name === connection.name && connection.status === "needs_auth"
                ? <InlineError className="mt-1">{signIn.error.message}</InlineError>
                : undefined}
              value={
                <StatusChip
                  status={CHIP_STATUS[connection.status]}
                  label={copy.settings.connections.status[connection.status]}
                  detail={connection.status === "failed" && connection.error ? `· ${connection.error}` : undefined}
                />
              }
              action={
                <>
                  {action(connection)}
                  <Menu
                    align="end"
                    trigger={
                      <Button variant="quiet" size="icon-sm" aria-label={`${connectionLabel(connection.name)}: ${copy.common.more}`}>
                        <Ellipsis />
                      </Button>
                    }
                  >
                    {connection.scope === "project" ? (
                      <MenuItem icon={<Pencil />} onClick={() => setEditing(connection)}>
                        {copy.settings.connections.edit}
                      </MenuItem>
                    ) : null}
                    <MenuItem icon={<Info />} onClick={() => setDetails(connection)}>
                      {copy.settings.connections.technical}
                    </MenuItem>
                    <MenuSeparator />
                    <MenuItem icon={<Trash2 />} danger onClick={() => setRemoving(connection)}>
                      {copy.settings.connections.remove}
                    </MenuItem>
                  </Menu>
                </>
              }
            />
          ))
        ) : (
          <p className="py-3 text-sm text-muted-foreground">{copy.settings.connections.empty}</p>
        )}
      </Section>
      <SignInDialog signIn={signIn} />
      <ConnectionDialog open={adding} onOpenChange={setAdding} scope={{ kind: "project", projectId: props.projectId }} taken={connections.data?.map((connection) => connection.name)} />
      <ConnectionDialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)} scope={{ kind: "project", projectId: props.projectId }} editing={editing} />
      <ConnectionDetails connection={details} onClose={() => setDetails(null)} />
      <ConfirmDialog
        open={removing !== null}
        onOpenChange={(open) => !open && setRemoving(null)}
        title={copy.settings.connections.removeTitle(removing ? connectionLabel(removing.name) : "")}
        body={copy.settings.connections.removeBody}
        confirmLabel={copy.settings.connections.remove}
        onConfirm={() => {
          const connection = removing;
          setRemoving(null);
          if (connection)
            void attempt(async () => {
              await backend.config.removeConnection(props.projectId, connection.name);
              await refresh();
            }, copy.settings.connections.removed);
        }}
      />
    </>
  );
}

/**
 * The build's suggestions first: a tile adds a suggested service in one go, with the address the build gives it;
 * "Another service" opens the form. The form opens straight away when nothing is left to suggest (none in this
 * build, or all added: `taken` names what the list already has) and, with `editing`, with what is saved: the name
 * stays, it is the key.
 */
export type ConnectionScope = { kind: "project"; projectId: string } | { kind: "personal" };

export function ConnectionDialog(props: { open: boolean; onOpenChange: (open: boolean) => void; scope: ConnectionScope; editing?: Connection | null; taken?: readonly string[] }) {
  const backend = useBackend();
  const client = useQueryClient();
  const [custom, setCustom] = useState(false);
  const [name, setName] = useState("");
  const [kind, setKind] = useState<"remote" | "local">("remote");
  const [target, setTarget] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const editing = props.editing ?? null;
  const offered = backend.capabilities.suggestedConnections.filter((entry) => !props.taken?.includes(entry.name));
  const showForm = custom || offered.length === 0;
  useEffect(() => {
    if (props.open) {
      setCustom(editing !== null);
      setName(editing?.name ?? "");
      setKind(editing?.kind ?? "remote");
      setTarget(editing?.target ?? "");
      setError(null);
    }
  }, [props.open, editing]);

  const submit = async (connectionName: string, input: ConnectionTarget) => {
    setBusy(true);
    setError(null);
    try {
      const { scope } = props;
      if (scope.kind === "personal") {
        if (editing) await backend.personalConnections.update(editing.name, input);
        else await backend.personalConnections.add({ ...input, name: connectionName });
        // A personal connection is in every project: every project's list is stale.
        await client.invalidateQueries({ queryKey: ["config"] });
      } else {
        if (editing) await backend.config.updateConnection(scope.projectId, editing.name, input);
        else await backend.config.addConnection(scope.projectId, { ...input, name: connectionName });
        await client.invalidateQueries({ queryKey: keys.connections(scope.projectId) });
      }
      toast(editing ? copy.settings.connections.updated : copy.settings.connections.added);
      props.onOpenChange(false);
    } catch (failure) {
      setError(errorText(failure));
    } finally {
      setBusy(false);
    }
  };
  const save = () => {
    if (!editing && !NAME_PATTERN.test(name)) return setError(copy.settings.connections.nameHint);
    if (!target.trim()) return setError(kind === "remote" ? copy.settings.connections.url : copy.settings.connections.command);
    void submit(name, kind === "remote" ? { kind, url: target.trim() } : { kind, command: target.trim() });
  };

  return (
    <Dialog
      open={props.open}
      onOpenChange={props.onOpenChange}
      title={editing ? copy.settings.connections.editTitle(connectionLabel(editing.name)) : copy.settings.connections.add}
      footer={
        showForm ? (
          <>
            <Button variant="secondary" onClick={() => props.onOpenChange(false)} disabled={busy}>
              {copy.common.cancel}
            </Button>
            <Button variant="primary" onClick={save} disabled={busy}>
              {editing ? copy.settings.save : copy.settings.add}
            </Button>
          </>
        ) : undefined
      }
    >
      <div className="flex flex-col gap-4">
        {/* Before anything is chosen or typed: how far this reaches and where it is turned off (P9, AC-2). */}
        {props.scope.kind === "personal" ? (
          <div className="rounded-2xl bg-muted/70 p-4 text-sm text-foreground" data-testid="personal-connection-reach">
            {editing ? copy.settings.connections.personal.editReach : <ReachNotice />}
          </div>
        ) : null}
        {!showForm ? (
          <div role="group" aria-label={copy.settings.connections.catalog} className="flex flex-col">
            {offered.map((entry) => (
              <button
                key={entry.name}
                type="button"
                disabled={busy}
                onClick={() => void submit(entry.name, { kind: "remote", url: entry.url })}
                className="flex min-h-11 items-center gap-3 border-b border-border py-2 text-start text-sm outline-none hover:bg-hover/60 focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-45 pointer-coarse:min-h-12"
              >
                <ServiceMark name={entry.name} />
                <span className="min-w-0 flex-1 truncate font-medium">{entry.label}</span>
                <Plus aria-hidden="true" className="size-4 text-subtle-foreground" />
              </button>
            ))}
            <button type="button" onClick={() => setCustom(true)} className="flex min-h-11 items-center gap-3 py-2 text-start text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:min-h-12">
              <span aria-hidden="true" className="flex size-7 items-center justify-center rounded-md ring-1 ring-inset ring-border">
                <Plus className="size-4" />
              </span>
              {copy.settings.connections.other}
            </button>
          </div>
        ) : (
          <>
            <Field label={copy.settings.connections.name} hint={editing ? copy.settings.connections.nameFixed : copy.settings.connections.nameHint}>
              {(id, describedBy) => <Input id={id} aria-describedby={describedBy} value={name} onChange={(event) => setName(event.target.value.toLowerCase())} disabled={editing !== null} autoFocus={editing === null} />}
            </Field>
            <Field label={copy.settings.connections.kind}>
              {(id) => (
                <div id={id}>
                  <SegmentedControl
                    label={copy.settings.connections.kind}
                    value={kind}
                    onValueChange={setKind}
                    fill
                    items={[
                      { value: "remote", label: copy.settings.connections.remote },
                      { value: "local", label: copy.settings.connections.local },
                    ]}
                  />
                </div>
              )}
            </Field>
            <Field label={kind === "remote" ? copy.settings.connections.url : copy.settings.connections.command}>
              {(id) => <Input id={id} value={target} onChange={(event) => setTarget(event.target.value)} className="font-mono" placeholder={kind === "remote" ? copy.settings.connections.urlPlaceholder : copy.settings.connections.commandPlaceholder} autoFocus={editing !== null} />}
            </Field>
          </>
        )}
        {error ? (
          <p className="text-sm text-destructive-foreground" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    </Dialog>
  );
}
