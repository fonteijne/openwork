import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Ellipsis, Info, LogIn, Pencil, Plus, RefreshCw, Trash2 } from "lucide-react";

import { useBackend } from "~/backend/context";
import { keys } from "~/backend/queries";
import type { Connection } from "~/backend/types";
import { Button } from "~/components/ui/button";
import { StatusChip } from "~/components/ui/chip";
import { Menu, MenuItem, MenuSeparator } from "~/components/ui/menu";
import { InlineError, Locked, Row, Section, Skeleton } from "~/components/ui/misc";
import { ConfirmDialog } from "~/components/ui/overlay";
import { Switch } from "~/components/ui/switch";
import { copy } from "~/copy";
import { href } from "~/lib/router";

import { BrainSection } from "../brain/section";
import { CHIP_STATUS, ConnectionDetails, ConnectionDialog, connectionLabel, ReachNotice, ServiceMark, SignInDialog, useConnectionSignIn } from "./connections";
import { attempt } from "./shared";

/**
 * Personal connections (docs/bonzaiwork/specs/personal-connections): managed once in My agent, in every project
 * unless that project turns one off. Two places. In My agent, the connection itself: add, sign in, reconnect, edit,
 * remove. In a project's settings, only its switch. Nothing here is per chat.
 */

const row = (connection: Connection) => (
  <span className="flex items-center gap-2.5">
    <ServiceMark name={connection.name} />
    {connectionLabel(connection.name)}
  </span>
);

const statusChip = (connection: Connection) => (
  <StatusChip
    status={CHIP_STATUS[connection.status]}
    label={copy.settings.connections.status[connection.status]}
    detail={connection.status === "failed" && connection.error ? `· ${connection.error}` : undefined}
  />
);

/** My agent → Connections: where a personal connection is added, signed in to, reconnected, edited and removed. */
export function PersonalConnectionsSection(props: { personalProjectId: string; readOnly: boolean }) {
  const backend = useBackend();
  const client = useQueryClient();
  const connections = useQuery({
    queryKey: keys.personalConnections(props.personalProjectId),
    queryFn: () => backend.personalConnections.list(props.personalProjectId),
    // The service may still be connecting right after a sign-in or a restart: keep the status fresh while it does.
    refetchInterval: (query) => query.state.data?.some((connection) => connection.status === "pending") ? 1_000 : false,
  });
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Connection | null>(null);
  const [removing, setRemoving] = useState<Connection | null>(null);
  const [details, setDetails] = useState<Connection | null>(null);
  // A personal connection is in every project: every project's list is stale after a change.
  const refresh = () => client.invalidateQueries({ queryKey: ["config"] });
  const signIn = useConnectionSignIn({
    scope: "personal",
    signIn: (name, options) => backend.personalConnections.signIn(props.personalProjectId, name, options),
    refresh,
  });

  const action = (connection: Connection) => {
    if (connection.status === "needs_auth") {
      return (
        <Button variant="secondary" size="sm" disabled={signIn.active !== null || props.readOnly} onClick={() => void signIn.start(connection.name)}>
          <LogIn />
          {copy.settings.connections.signIn}
        </Button>
      );
    }
    if (connection.status === "failed") {
      return (
        <Button
          variant="secondary"
          size="sm"
          disabled={props.readOnly}
          onClick={() => void attempt(async () => { await backend.personalConnections.reconnect(connection.name); await refresh(); }, copy.settings.connections.retried)}
        >
          <RefreshCw />
          {copy.settings.connections.retry}
        </Button>
      );
    }
    return undefined;
  };

  return (
    <>
      <BrainSection
        title={copy.settings.connections.title}
        action={
          <Button variant="quiet" size="sm" disabled={props.readOnly} onClick={() => setAdding(true)} data-testid="personal-connection-add">
            <Plus />
            {copy.settings.connections.add}
          </Button>
        }
      >
        {connections.isLoading ? (
          <Skeleton className="my-3 h-4 w-48" />
        ) : connections.data?.length ? (
          <ul className="flex flex-col" data-testid="personal-connections">
            {connections.data.map((connection) => (
              <li key={connection.name}>
                <Row
                  label={row(connection)}
                  hint={signIn.error?.scope === "personal" && signIn.error.name === connection.name && connection.status === "needs_auth"
                    ? <InlineError className="mt-1">{signIn.error.message}</InlineError>
                    : undefined}
                  value={statusChip(connection)}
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
                        <MenuItem icon={<Pencil />} disabled={props.readOnly} onClick={() => setEditing(connection)}>
                          {copy.settings.connections.edit}
                        </MenuItem>
                        <MenuItem icon={<Info />} onClick={() => setDetails(connection)}>
                          {copy.settings.connections.technical}
                        </MenuItem>
                        <MenuSeparator />
                        <MenuItem icon={<Trash2 />} danger disabled={props.readOnly} onClick={() => setRemoving(connection)}>
                          {copy.settings.connections.remove}
                        </MenuItem>
                      </Menu>
                    </>
                  }
                />
              </li>
            ))}
          </ul>
        ) : (
          <div className="py-3 text-sm" data-testid="personal-connections-empty">
            <p className="text-muted-foreground">{copy.settings.connections.personal.empty}</p>
            <div className="mt-2">
              <ReachNotice />
            </div>
          </div>
        )}
      </BrainSection>
      <SignInDialog signIn={signIn} />
      <ConnectionDialog open={adding} onOpenChange={setAdding} scope={{ kind: "personal" }} taken={connections.data?.map((connection) => connection.name)} />
      <ConnectionDialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)} scope={{ kind: "personal" }} editing={editing} />
      <ConnectionDetails connection={details} onClose={() => setDetails(null)} />
      <ConfirmDialog
        open={removing !== null}
        onOpenChange={(open) => !open && setRemoving(null)}
        title={copy.settings.connections.removeTitle(removing ? connectionLabel(removing.name) : "")}
        body={copy.settings.connections.personal.removeBody}
        confirmLabel={copy.settings.connections.remove}
        onConfirm={() => {
          const connection = removing;
          setRemoving(null);
          if (connection) void attempt(async () => { await backend.personalConnections.remove(connection.name); await refresh(); }, copy.settings.connections.removed);
        }}
      />
    </>
  );
}

/**
 * A project's settings → Access → From My agent: the personal connections with this project's switch. Off removes
 * the connection's tools from this project's chats by their next turn and signs nobody out; the other projects keep
 * it. In My agent's own project the switch is locked on, with the reason: that is where the sign-in happens (P4).
 */
export function PersonalConnectionsInProject(props: { projectId: string; isPersonalProject: boolean; readOnly: boolean }) {
  const backend = useBackend();
  const client = useQueryClient();
  const connections = useQuery({
    queryKey: keys.personalConnections(props.projectId),
    queryFn: () => backend.personalConnections.list(props.projectId),
    refetchInterval: (query) => query.state.data?.some((connection) => connection.status === "pending") ? 1_000 : false,
  });
  const refresh = () => client.invalidateQueries({ queryKey: keys.personalConnections(props.projectId) });

  return (
    <Section
      title={copy.settings.connections.personal.group}
      action={
        <a href={href({ name: "brain" })} className="text-xs font-medium text-muted-foreground underline-offset-2 hover:text-foreground hover:underline">
          {copy.settings.connections.personal.manage}
        </a>
      }
    >
      {connections.isLoading ? (
        <Skeleton className="my-3 h-4 w-48" />
      ) : connections.data?.length ? (
        <ul className="flex flex-col" data-testid="project-personal-connections">
          {connections.data.map((connection) => (
            <li key={connection.name}>
              <Row
                label={row(connection)}
                hint={connection.enabled && connection.status === "needs_auth" ? copy.settings.connections.personal.signInInAgent : undefined}
                value={statusChip(connection)}
                action={
                  props.isPersonalProject ? (
                    <Locked>{copy.settings.connections.personal.lockedOn}</Locked>
                  ) : (
                    <Switch
                      checked={connection.enabled}
                      disabled={props.readOnly}
                      label={copy.settings.connections.personal.toggle(connectionLabel(connection.name), connection.enabled)}
                      onCheckedChange={(enabled) => void attempt(async () => { await backend.personalConnections.setEnabled(props.projectId, connection.name, enabled); await refresh(); })}
                    />
                  )
                }
              />
            </li>
          ))}
        </ul>
      ) : (
        <p className="py-3 text-sm text-muted-foreground">{copy.settings.connections.personal.groupEmpty}</p>
      )}
    </Section>
  );
}
