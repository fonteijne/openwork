import { useSyncExternalStore } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronsUpDown, CircleAlert, Info, Keyboard, Megaphone, Repeat, RotateCcw, User, UserCog } from "lucide-react";

import { useBackend } from "~/backend/context";
import { keys, useBrainAuthor } from "~/backend/queries";
import type { Backend, EngineState } from "~/backend/types";
import { Avatar } from "~/components/ui/avatar";
import { Menu, MenuItem, MenuLabel, MenuSeparator } from "~/components/ui/menu";
import { copy } from "~/copy";
import { cn } from "~/lib/cn";
import { navigate } from "~/lib/router";
import { chord } from "~/lib/shortcuts";

import { useAttentionCounts } from "../projects/use-listed-projects";
import { useUi } from "./ui-store";

const NO_ENGINE: NonNullable<Backend["engine"]> = { current: () => "ready", subscribe: () => () => undefined, error: () => null, retry: () => undefined };

const ENGINE_LABEL: Record<EngineState, string> = {
  ready: copy.shell.engine.ready,
  starting: copy.shell.engine.starting,
  failed: copy.shell.engine.failed,
};

const t = copy.ui2.shell.user;

/**
 * The person's row at the foot of the sidebar (sketch 02): avatar and name, a menu with the rarer
 * places and actions (P3): the personal agent, routines, shortcuts, feedback, about, and the
 * versions and engine state as plain rows. The trigger keeps `data-testid="help-menu"` for the
 * packaged smoke test, which picks "Feedback sturen" from it.
 */
export function UserMenu() {
  const backend = useBackend();
  const engine = backend.engine ?? NO_ENGINE;
  const engineState = useSyncExternalStore(engine.subscribe, engine.current);
  const setShortcuts = useUi((state) => state.setShortcuts);
  const setFeedback = useUi((state) => state.setFeedback);
  const author = useBrainAuthor();
  const counts = useAttentionCounts();
  const versions = useQuery({ queryKey: keys.versions, queryFn: () => backend.settings.versions(), staleTime: Number.POSITIVE_INFINITY });
  const detail = versions.data ? copy.shell.versions(versions.data.server, versions.data.engine) : "";
  const stored = author.data?.author?.name?.trim() ?? "";
  // The demo (and a fresh install) may call the person "Jij" already: that is no name either.
  const known = stored.toLocaleLowerCase("nl") === t.fallbackName.toLocaleLowerCase("nl") ? "" : stored;
  // Without a known name the row says "Jij" and the avatar is a person, not the initial "J".
  const name = known || t.fallbackName;

  return (
    <Menu
      side="top"
      align="start"
      trigger={
        <button
          type="button"
          aria-label={engineState === "failed" ? (known ? t.menuFailed(known) : t.menuOwnFailed) : known ? t.menu(known) : t.menuOwn}
          data-testid="help-menu"
          className={cn(
            "flex h-11 w-full items-center gap-2.5 rounded-full ps-1.5 pe-3 text-start text-sm text-foreground outline-none transition-colors duration-100 hover:bg-hover focus-visible:ring-2 focus-visible:ring-ring data-[popup-open]:bg-hover",
          )}
        >
          {known ? (
            <Avatar name={known} />
          ) : (
            <span aria-hidden="true" className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-sand-4 text-foreground">
              <User className="size-4" strokeWidth={1.5} />
            </span>
          )}
          <span className="min-w-0 flex-1 truncate font-medium">{name}</span>
          {/* A stopped engine shows as a shape, not only a colour (V2); the trigger's name says it too. */}
          {engineState === "failed" ? <CircleAlert className="size-4 shrink-0 text-red-11" aria-hidden="true" /> : null}
          <ChevronsUpDown className="size-4 shrink-0 text-subtle-foreground" aria-hidden="true" />
        </button>
      }
    >
      <MenuItem icon={<UserCog />} onClick={() => navigate({ name: "brain" })}>
        {t.agent}
      </MenuItem>
      <MenuItem icon={<Repeat />} onClick={() => navigate({ name: "routines", routineId: null })}>
        {counts.routines > 0 ? t.routinesCount(counts.routines) : t.routines}
      </MenuItem>
      <MenuSeparator />
      <MenuItem icon={<Keyboard />} shortcut={chord("shortcuts")} onClick={() => setShortcuts(true)}>
        {t.shortcuts}
      </MenuItem>
      <MenuItem icon={<Megaphone />} onClick={() => setFeedback(true)}>
        {t.feedback}
      </MenuItem>
      <MenuSeparator />
      <MenuItem icon={<Info />} onClick={() => navigate({ name: "settings", group: "technisch" })}>
        {t.about}
      </MenuItem>
      {versions.data ? (
        <MenuLabel>
          {copy.shell.version(versions.data.app)}
          {detail ? ` · ${detail}` : ""}
        </MenuLabel>
      ) : null}
      {engineState === "failed" ? (
        <MenuItem icon={<RotateCcw />} danger onClick={() => engine.retry()}>
          {ENGINE_LABEL.failed} · {copy.boot.retry}
        </MenuItem>
      ) : (
        <MenuLabel>{ENGINE_LABEL[engineState]}</MenuLabel>
      )}
    </Menu>
  );
}
