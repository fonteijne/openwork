import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Archive, MessageSquare, Pin, Plus, Search, TriangleAlert } from "lucide-react";

import { keys, useAllSessions, useProjects } from "~/backend/queries";
import type { Chat } from "~/backend/types";
import { SessionStatusIcon, sessionGlyph, sessionGlyphWord } from "~/components/session-status";
import { PAGE_COLUMN, PageHeader } from "~/components/top-bar";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/field";
import { EmptyState, MetaLine, Skeleton } from "~/components/ui/misc";
import { Switch } from "~/components/ui/switch";
import { copy } from "~/copy";
import { href } from "~/lib/router";
import { chord } from "~/lib/shortcuts";

import { useUi } from "../shell/ui-store";
import { groupSessions, sessionTitle, sessionWhen, type DayBucket } from "./sessions-model";

const t = copy.ui2.shell.sessionsPage;

/** A group shows this many rows until "Toon meer". */
const GROUP_LIMIT = 50;

function SessionRow(props: { chat: Chat; projectName: string }) {
  const { chat } = props;
  const title = sessionTitle(chat);
  // The design system's status glyph in front, as in the sidebar; its word ends the quiet line (never colour alone).
  const glyph = sessionGlyph(chat.status, false);
  return (
    <li>
      <a
        href={href({ name: "project", projectId: chat.projectId, chatId: chat.id })}
        className="group/row flex min-h-14 items-center gap-3 border-b border-border px-2 py-2 transition-colors duration-100 hover:bg-hover focus-visible:rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:px-3"
        data-testid="session-row"
      >
        <SessionStatusIcon status={glyph} className="text-ink-muted" />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5 sm:flex-row sm:items-center sm:gap-3">
          <span className="flex min-w-0 items-center gap-2">
            <span className="min-w-0 truncate text-lg text-foreground">{title}</span>
            {chat.pinned ? (
              <span className="inline-flex shrink-0 text-subtle-foreground">
                <Pin className="size-3.5" aria-hidden="true" />
                <span className="sr-only">{t.pinned}</span>
              </span>
            ) : null}
            {chat.archived ? (
              <span className="inline-flex shrink-0 items-center gap-1 text-xs text-subtle-foreground">
                <Archive className="size-3.5" aria-hidden="true" />
                {t.archived}
              </span>
            ) : null}
          </span>
          <span className="flex min-w-0 items-center gap-2 sm:ms-auto sm:shrink-0">
            <MetaLine parts={[props.projectName, sessionWhen(chat.updatedAt, { grouped: true }), sessionGlyphWord(glyph)]} />
          </span>
        </span>
      </a>
    </li>
  );
}

function LoadingRows() {
  return (
    <div className="flex flex-col" aria-busy="true" aria-label={copy.boot.connecting}>
      <Skeleton className="mb-3 h-4 w-20" />
      {[0, 1, 2, 3, 4, 5].map((index) => (
        <div key={index} className="flex h-14 items-center gap-3 border-b border-border px-3">
          <Skeleton className="size-4 rounded-full" />
          <Skeleton className="h-5 w-1/2" />
          <Skeleton className="ms-auto h-4 w-32" />
        </div>
      ))}
    </div>
  );
}

/**
 * `#/sessies` (spec §10.5): every session across projects, newest first, grouped by day. Search
 * covers the title, the last answer and the project; archived sessions on request.
 */
export function SessionsPage() {
  const sessions = useAllSessions();
  const projects = useProjects();
  const client = useQueryClient();
  const setNewChat = useUi((state) => state.setNewChat);
  const [query, setQuery] = useState("");
  const [archived, setArchived] = useState(false);
  const [expanded, setExpanded] = useState<ReadonlySet<DayBucket>>(new Set());

  const names = useMemo(() => new Map((projects.data ?? []).map((project) => [project.id, project.name] as const)), [projects.data]);
  const projectName = (projectId: string) => names.get(projectId) ?? null;
  const groups = useMemo(() => groupSessions(sessions.data ?? [], { query, archived, projectName: (id) => names.get(id) ?? null }), [sessions.data, query, archived, names]);
  const hasAny = (sessions.data ?? []).some((chat) => archived || !chat.archived);
  const failed = sessions.failedProjectIds.length;
  const retry = () => void client.invalidateQueries({ queryKey: keys.allSessions });

  const newSession = (
    <Button variant="primary" size="lg" onClick={() => setNewChat(true)} aria-keyshortcuts={chord("newChat")}>
      <Plus />
      {copy.ui2.shell.newSession}
    </Button>
  );

  return (
    <div className="flex h-full min-h-0 flex-col">
      <main className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto" data-testid="sessions-page">
        <div className={PAGE_COLUMN}>
          <PageHeader title={t.title} actions={newSession}>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3 pt-2">
              <label className="relative min-w-0 flex-1 basis-72">
                <span className="sr-only">{t.search}</span>
                <Search className="pointer-events-none absolute start-4 top-1/2 size-4 -translate-y-1/2 text-subtle-foreground" aria-hidden="true" />
                <Input size="lg" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t.search} className="ps-11" data-testid="sessions-search" />
              </label>
              <label className="flex shrink-0 cursor-pointer items-center gap-2.5 text-sm text-foreground">
                <Switch checked={archived} onCheckedChange={setArchived} label={t.showArchived} />
                <span aria-hidden="true">{t.showArchived}</span>
              </label>
            </div>
          </PageHeader>

          <div className="px-4 pb-12 sm:px-8">
            {failed > 0 && !sessions.isError ? (
              <div role="status" className="mb-6 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-shell bg-surface-soft px-4 py-3 text-sm text-foreground">
                <TriangleAlert className="size-4 shrink-0 text-amber-11" aria-hidden="true" />
                <span className="min-w-0 flex-1">{t.partial(failed)}</span>
                <Button variant="secondary" size="sm" onClick={retry}>
                  {t.retry}
                </Button>
              </div>
            ) : null}
            {sessions.isLoading ? (
              <LoadingRows />
            ) : sessions.isError ? (
              <EmptyState
                title={t.failed}
                body={t.failedBody}
                action={
                  <Button variant="secondary" onClick={retry}>
                    {t.retry}
                  </Button>
                }
              />
            ) : !hasAny ? (
              <EmptyState icon={<MessageSquare />} title={t.empty} body={t.emptyBody} action={newSession} />
            ) : groups.length === 0 ? (
              <EmptyState icon={<Search />} title={t.noMatch(query.trim())} body={t.noMatchBody} />
            ) : (
              <div className="flex flex-col gap-8">
                {groups.map((group) => {
                  const open = expanded.has(group.bucket);
                  const rows = open ? group.chats : group.chats.slice(0, GROUP_LIMIT);
                  return (
                    <section key={group.bucket} aria-labelledby={`sessions-${group.bucket}`}>
                      <h2 id={`sessions-${group.bucket}`} className="mb-1 text-xl font-semibold text-foreground">
                        {t.groups[group.bucket]}
                      </h2>
                      <ul className="flex flex-col">
                        {rows.map((chat) => (
                          <SessionRow key={chat.id} chat={chat} projectName={projectName(chat.projectId) ?? t.unknownProject} />
                        ))}
                      </ul>
                      {rows.length < group.chats.length ? (
                        <Button variant="quiet" size="sm" className="mt-2" onClick={() => setExpanded(new Set([...expanded, group.bucket]))}>
                          {t.more(group.chats.length - rows.length)}
                        </Button>
                      ) : null}
                    </section>
                  );
                })}
                {sessions.hasOlder ? <p className="text-sm text-muted-foreground">{t.older}</p> : null}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
