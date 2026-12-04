import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Ellipsis, GitBranch, Pencil, Pin, Repeat, Search, Trash2, X } from "lucide-react";

import { useBackend } from "~/backend/context";
import type { Chat, ChatGroup, ChatSearchHit, Project } from "~/backend/types";
import { PromptDialog } from "~/components/prompt-dialog";
import { Button } from "~/components/ui/button";
import { StatusChip } from "~/components/ui/chip";
import { Disclosure } from "~/components/ui/disclosure";
import { Menu, MenuItem } from "~/components/ui/menu";
import { MetaLine, Skeleton } from "~/components/ui/misc";
import { ConfirmDialog } from "~/components/ui/overlay";
import { Tabs } from "~/components/ui/tabs";
import { toast } from "~/components/ui/toast";
import { copy } from "~/copy";
import { sessionTitle } from "~/features/sessions/sessions-model";
import { cn } from "~/lib/cn";
import { errorText } from "~/lib/errors";
import { formatDateTime } from "~/lib/format";
import { href } from "~/lib/router";
import { readLocal, writeLocal } from "~/lib/storage";

import { visibilityLabel } from "../project/frame";
import { shortDate } from "../project/project-model";
import { useProjectState, useRuntime } from "../project/runtime";
import { ChatActions } from "./chat-actions";

const text = copy.ui2.project.sessions;

/** Above this many sessions the list gets its own search field; below it ⌘K covers search. */
const SEARCH_THRESHOLD = 8;
/** The value of the "Alle" filter pill; group ids never collide with it. */
const ALL = "__all__";

function useNow(intervalMs = 60_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(timer);
  }, [intervalMs]);
  return now;
}

/**
 * One session (sketch 01): → title on the left, "Alleen jij · Vandaag" on the right, a hairline
 * below; h-14. A pinned session shows the pin instead of the arrow, a routine session the repeat
 * glyph; a status other than idle shows as icon + word (V2, C5). The ⋯ (rename, pin, archive, …)
 * appears on hover and focus, always on touch.
 */
function SessionRow(props: { chat: Chat; project: Project; subtasks: number; now: number; snippet?: string | null }) {
  const { chat } = props;
  const lead = chat.pinned ? (
    <Pin className="size-4 shrink-0 text-muted-foreground" strokeWidth={1.5} role="img" aria-label={text.pinnedMark} />
  ) : chat.routineId ? (
    <Repeat className="size-4 shrink-0 text-muted-foreground" strokeWidth={1.5} role="img" aria-label={text.routine} />
  ) : (
    <ArrowRight className="size-4 shrink-0 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />
  );
  return (
    <li className="group/row relative border-b border-border" data-testid="session-row">
      <a
        href={href({ name: "project", projectId: chat.projectId, chatId: chat.id })}
        className="flex min-h-14 items-center gap-4 rounded-lg py-2 ps-1 pe-1 outline-none pointer-coarse:pe-12 transition-colors duration-100 hover:bg-hover focus-visible:outline-2 focus-visible:outline-ring"
      >
        {lead}
        <span className="flex min-w-0 flex-1 flex-col">
          <span className={cn("truncate text-lg font-medium text-foreground", chat.untitled && "italic text-muted-foreground")}>{sessionTitle(chat)}</span>
          {props.snippet ? <span className="line-clamp-1 text-sm text-muted-foreground">{props.snippet}</span> : null}
        </span>
        {chat.status !== "idle" ? <StatusChip status={chat.status} className="shrink-0" /> : null}
        {props.subtasks > 0 ? (
          <span className="flex shrink-0 items-center gap-1 text-sm text-subtle-foreground max-sm:hidden">
            <GitBranch aria-hidden="true" className="size-3.5" />
            {text.subtasks(props.subtasks)}
          </span>
        ) : null}
        {/* The ⋯ takes the date's place on hover and focus (always shown on touch, next to it). */}
        <span className="shrink-0 transition-opacity duration-100 pointer-fine:group-hover/row:opacity-0 pointer-fine:group-focus-within/row:opacity-0 pointer-fine:group-has-[[data-popup-open]]/row:opacity-0" title={formatDateTime(chat.updatedAt)}>
          <MetaLine parts={[visibilityLabel(props.project.visibility), shortDate(chat.updatedAt, props.now, text)]} />
        </span>
      </a>
      <div className="absolute inset-y-0 end-1 flex items-center opacity-0 transition-opacity duration-100 group-hover/row:opacity-100 group-focus-within/row:opacity-100 has-[[data-popup-open]]:opacity-100 pointer-coarse:opacity-100">
        <ChatActions chat={chat} trigger={<Button variant="quiet" size="icon-sm" aria-label={copy.chat.actions}><Ellipsis /></Button>} />
      </div>
    </li>
  );
}

function Rows(props: { chats: Chat[]; project: Project; subtasks: Map<string, number>; now: number }) {
  return (
    <ul className="flex flex-col">
      {props.chats.map((chat) => (
        <SessionRow key={chat.id} chat={chat} project={props.project} subtasks={props.subtasks.get(chat.id) ?? 0} now={props.now} />
      ))}
    </ul>
  );
}

/** The ⋯ of the selected group filter: rename or remove it. */
function GroupMenu(props: { group: ChatGroup; onRemoved: () => void }) {
  const backend = useBackend();
  const runtime = useRuntime();
  const [renaming, setRenaming] = useState(false);
  const [removing, setRemoving] = useState(false);
  const { group } = props;
  return (
    <>
      <Menu align="end" trigger={<Button variant="quiet" size="icon-sm" aria-label={copy.chatList.groupMenu(group.label)}><Ellipsis /></Button>}>
        <MenuItem icon={<Pencil />} onClick={() => setRenaming(true)}>
          {copy.chatList.renameGroup}
        </MenuItem>
        <MenuItem icon={<Trash2 />} danger onClick={() => setRemoving(true)}>
          {copy.chatList.removeGroup}
        </MenuItem>
      </Menu>
      <PromptDialog
        open={renaming}
        onOpenChange={setRenaming}
        title={copy.chatList.renameGroup}
        label={copy.chatList.groupName}
        initialValue={group.label}
        submitLabel={copy.settings.save}
        onSubmit={async (label) => {
          await backend.groups.rename(runtime.projectId, group.id, label);
          await runtime.reloadGroups();
        }}
      />
      <ConfirmDialog
        open={removing}
        onOpenChange={setRemoving}
        title={`${copy.chatList.removeGroup}?`}
        body={copy.chatList.removeGroupBody}
        confirmLabel={copy.chatList.removeGroup}
        onConfirm={() => {
          setRemoving(false);
          props.onRemoved();
          void backend.groups
            .remove(runtime.projectId, group.id)
            .then(() => runtime.reload())
            .catch((failure: unknown) => toast(errorText(failure), { tone: "error" }));
        }}
      />
    </>
  );
}

/** The remembered group filter of a project, per device. */
function useGroupFilter(projectId: string, groups: ChatGroup[]): [string, (value: string) => void] {
  const key = `bonzaiwork.chatGroup.${projectId}`;
  const [stored, setStored] = useState(() => readLocal(key) ?? ALL);
  // A removed group falls back to "Alle" without touching storage; the pill row only lists live groups.
  const value = stored !== ALL && groups.some((group) => group.id === stored) ? stored : ALL;
  const set = (next: string) => {
    setStored(next);
    writeLocal(key, next === ALL ? null : next);
  };
  return [value, set];
}

/**
 * The project's sessions under the Sessies tab (spec §10.2): pinned first, then newest first; groups
 * as filter pills (empty groups never render) and a search field once the list is long; the archive
 * as a collapsed tail; "Meer laden" while the engine has older pages. Sub-tasks stay with their
 * parent and are counted on its row.
 */
export function SessionList(props: { project: Project }) {
  const backend = useBackend();
  const runtime = useRuntime();
  const chatsById = useProjectState((state) => state.chats);
  const chatsState = useProjectState((state) => state.chatsState);
  const groups = useProjectState((state) => state.groups);
  const nextCursor = useProjectState((state) => state.nextCursor);
  const loadingMore = useProjectState((state) => state.loadingMore);
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<ChatSearchHit[] | null>(null);
  const [filter, setFilter] = useGroupFilter(runtime.projectId, groups);
  const now = useNow();

  const { top, subtasks } = useMemo(() => {
    const all = Object.values(chatsById);
    const counts = new Map<string, number>();
    for (const chat of all) if (chat.parentId) counts.set(chat.parentId, (counts.get(chat.parentId) ?? 0) + 1);
    return { top: all.filter((chat) => !chat.parentId).sort((a, b) => b.updatedAt - a.updatedAt), subtasks: counts };
  }, [chatsById]);

  const liveGroups = useMemo(() => groups.filter((group) => top.some((chat) => chat.groupId === group.id)), [groups, top]);
  const selectedGroup = liveGroups.find((group) => group.id === filter) ?? null;
  const filtered = selectedGroup ? top.filter((chat) => chat.groupId === selectedGroup.id) : top;
  const pinned = filtered.filter((chat) => chat.pinned && !chat.archived);
  const stream = filtered.filter((chat) => !chat.pinned && !chat.archived);
  const archived = filtered.filter((chat) => chat.archived);

  const trimmed = query.trim().toLowerCase();
  useEffect(() => {
    if (!trimmed || !backend.capabilities.contentSearch) {
      setHits(null);
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(() => {
      void backend.chats.search(runtime.projectId, trimmed).then(
        (result) => !cancelled && setHits(result),
        () => !cancelled && setHits(null),
      );
    }, 220);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [trimmed, backend, runtime.projectId]);

  const searchable = top.length > SEARCH_THRESHOLD;
  const searching = searchable && trimmed.length > 0;
  const titleMatches = searching ? top.filter((chat) => chat.title.toLowerCase().includes(trimmed)) : [];
  const results: { chat: Chat; snippet: string | null }[] = searching
    ? [
        ...titleMatches.map((chat) => ({ chat, snippet: null })),
        ...(hits ?? []).flatMap((hit) => {
          const chat = chatsById[hit.chatId];
          return chat && !chat.parentId && !titleMatches.includes(chat) ? [{ chat, snippet: hit.snippet }] : [];
        }),
      ]
    : [];

  const toolbar =
    liveGroups.length || searchable ? (
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 pt-4 pb-1">
        {liveGroups.length ? (
          <div className="flex min-w-0 items-center gap-1">
            {/* Filter pills in the new style: stone, as the settings groups. */}
            <Tabs
              variant="stone"
              label={text.filter}
              value={filter}
              onValueChange={setFilter}
              items={[{ value: ALL, label: copy.chatList.all }, ...liveGroups.map((group) => ({ value: group.id, label: group.label }))]}
              className="min-w-0"
            />
            {selectedGroup ? <GroupMenu key={selectedGroup.id} group={selectedGroup} onRemoved={() => setFilter(ALL)} /> : null}
          </div>
        ) : null}
        {searchable ? (
          <div className="relative ms-auto w-full sm:w-64">
            <Search aria-hidden="true" className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-subtle-foreground" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Escape") setQuery("");
              }}
              placeholder={text.search}
              title={backend.capabilities.contentSearch ? copy.chatList.searchContent : copy.chatList.searchTitles}
              aria-label={text.search}
              className="h-9 w-full rounded-full bg-surface-soft ps-9 pe-9 text-sm text-foreground ring-1 ring-inset ring-border placeholder:text-subtle-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring max-sm:text-base pointer-coarse:h-11 [&::-webkit-search-cancel-button]:hidden"
            />
            {query ? (
              <button type="button" className="absolute end-2 top-1/2 flex size-6 -translate-y-1/2 items-center justify-center rounded-full text-subtle-foreground hover:text-foreground" aria-label={copy.common.close} onClick={() => setQuery("")}>
                <X className="size-3.5" />
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
    ) : null;

  let body;
  if (chatsState === "loading" && !top.length) {
    body = (
      <ul className="flex flex-col" aria-busy="true">
        {["w-1/3", "w-1/2", "w-2/5"].map((width) => (
          <li key={width} className="flex h-14 items-center gap-4 border-b border-border ps-1">
            <Skeleton className="size-4" />
            <Skeleton className={cn("h-4", width)} />
            <Skeleton className="ms-auto h-3.5 w-28" />
          </li>
        ))}
      </ul>
    );
  } else if (chatsState === "error" && !top.length) {
    body = (
      <p className="pt-4 text-base text-muted-foreground">
        {text.loadFailed}{" "}
        <Button variant="link" size="md" onClick={() => void runtime.reload()}>
          {text.retry}
        </Button>
      </p>
    );
  } else if (searching) {
    body = results.length ? (
      <ul className="flex flex-col">
        {results.map(({ chat, snippet }) => (
          <SessionRow key={chat.id} chat={chat} project={props.project} subtasks={subtasks.get(chat.id) ?? 0} now={now} snippet={snippet} />
        ))}
      </ul>
    ) : (
      <p className="pt-4 text-base text-muted-foreground">{text.noMatches}</p>
    );
  } else if (!top.length) {
    body = <p className="pt-4 text-base text-muted-foreground">{text.empty}</p>;
  } else {
    body = (
      <>
        {pinned.length ? <Rows chats={pinned} project={props.project} subtasks={subtasks} now={now} /> : null}
        {stream.length ? (
          <Rows chats={stream} project={props.project} subtasks={subtasks} now={now} />
        ) : pinned.length === 0 && archived.length === 0 ? (
          <p className="pt-4 text-base text-muted-foreground">{text.emptyFilter}</p>
        ) : null}
        {nextCursor ? (
          <Button variant="secondary" size="sm" className="mt-3" disabled={loadingMore} aria-busy={loadingMore} onClick={() => void runtime.loadMore()}>
            {text.loadMore}
          </Button>
        ) : null}
        {archived.length ? (
          <Disclosure label={text.archived(archived.length)} className="mt-3 -mx-1" panelClassName="ps-0 pt-0.5 pb-0">
            <Rows chats={archived} project={props.project} subtasks={subtasks} now={now} />
          </Disclosure>
        ) : null}
      </>
    );
  }

  return (
    <section aria-label={text.label} data-testid="project-sessions">
      {toolbar}
      {body}
    </section>
  );
}
