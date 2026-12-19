import { useQuery } from "@tanstack/react-query";
import { Check, Plus } from "lucide-react";

import { useBackend } from "~/backend/context";
import { keys } from "~/backend/queries";
import type { Connection } from "~/backend/types";
import { copy } from "~/copy";
import { cn } from "~/lib/cn";
import { href } from "~/lib/router";

import { humanize } from "../settings/shared";
import { namedConnections } from "./session-model";

const t = copy.ui2.session.apps;

const CHIP = "inline-flex h-[26px] shrink-0 items-center gap-1.5 rounded-full border ps-1.5 pe-2.5 text-caption font-semibold whitespace-nowrap transition-[background-color,border-color,color] duration-150 [&_svg]:size-3.5";

/**
 * The apps the prompt names, as chips on the composer bar (design-system/components/McpChip, ui-v3 V3-9): found
 * among the project's connections, in the state they are in. A connected app is a green ✓; an app that waits for
 * a sign-in, failed or is turned off links to the project's connections, where that is done. The chips sit on the
 * bar, so typing never moves the field.
 */
export function AppChips(props: { projectId: string; text: string }) {
  const backend = useBackend();
  const connections = useQuery({ queryKey: keys.connections(props.projectId), queryFn: () => backend.config.connections(props.projectId), staleTime: 60_000 });
  const named = namedConnections(props.text, connections.data ?? []);
  if (!named.length) return null;
  const settings = href({ name: "project-settings", projectId: props.projectId, group: "toegang" });
  return (
    <span className="flex items-center gap-1.5" aria-live="polite" data-testid="composer-apps">
      {named.map((connection) => (
        <AppChip key={connection.name} connection={connection} settings={settings} />
      ))}
    </span>
  );
}

function AppChip(props: { connection: Connection; settings: string }) {
  const { connection } = props;
  const name = humanize(connection.name);
  if (connection.enabled && connection.status === "connected") {
    return (
      <span className={cn(CHIP, "border-done/22 bg-done-soft text-done-ink")} title={t.connected(name)}>
        <Check aria-hidden="true" />
        {name}
      </span>
    );
  }
  if (connection.status === "pending") {
    return (
      <span className={cn(CHIP, "cursor-wait border-periwinkle bg-accent-soft text-accent")} title={t.connecting(name)}>
        <span aria-hidden="true" className="bw-pulse ms-1 size-1.5 rounded-full bg-accent" />
        {t.connectingShort(name)}
      </span>
    );
  }
  const off = !connection.enabled || connection.status === "disabled";
  return (
    <a
      href={props.settings}
      title={off ? t.off(name) : t.signIn(name)}
      className={cn(
        CHIP,
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        off ? "border-line bg-field text-ink-muted line-through hover:text-ink" : "border-dashed border-accent bg-canvas text-accent hover:bg-accent-soft",
      )}
    >
      {off ? null : <Plus aria-hidden="true" />}
      {name}
    </a>
  );
}
