import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { Flag, Hourglass, ListChecks, Lock, Plus } from "lucide-react";

import { useBackend } from "~/backend/context";
import { useProjects, useRefreshToday, useToday, useTodaySettings } from "~/backend/queries";
import { localDate } from "~/backend/types";
import type { DoneEntry, Project, SlackTodo, SlackTodos, TodayView } from "~/backend/types";
import { ExternalLink } from "~/components/external-link";
import { PAGE_COLUMN, PageHeader } from "~/components/top-bar";
import { Button } from "~/components/ui/button";
import { Checkbox } from "~/components/ui/checkbox";
import { Disclosure } from "~/components/ui/disclosure";
import { EmptyState, MetaLine, Skeleton } from "~/components/ui/misc";
import { toast } from "~/components/ui/toast";
import { Tooltip } from "~/components/ui/tooltip";
import { copy } from "~/copy";
import { cn } from "~/lib/cn";
import { errorText } from "~/lib/errors";
import { formatTime } from "~/lib/format";
import { href, navigate } from "~/lib/router";

import { SectionHeading } from "../home/attention-section";
import { formatDay, slackTodoLate, slackTodosShown } from "../today/model";
import { AddTodoDialog, BrainName, DayCloseCard, dayCloseShown, FocusLine, StartSection, TodayBlocked, useTodayAction } from "../today/today-sections";
import { bucketTasks, type TaskGroup, type TaskRow, unlistedCount } from "./model";

const t = copy.ui2.home.tasks;
const s = copy.today.slackTodos;
/** A to-do ticked off in Slack stands in "Klaar vandaag" under this prefix (bonzaiwork-today `setSlackTodoDone`). */
const SLACK_DONE = "slack-todo:";

const ROW = "flex min-h-14 items-center gap-3 border-b border-border py-2";
/** A tick that is older than this no longer moves focus when its row leaves (a later poll, not the tick). */
const TICK_FOCUS_MS = 5_000;

// ---------------------------------------------------------------------------
// Rows
// ---------------------------------------------------------------------------

function TaskItem(props: {
  row: TaskRow;
  projects: ReadonlyMap<string, Project>;
  /** This to-do is also the "Start hier" card above the buckets. */
  isStart: boolean;
  /** Right before the tick: the list moves focus on once this row leaves (S5). */
  onTick: () => void;
  rowRef: (element: HTMLLIElement | null) => void;
}) {
  const backend = useBackend();
  const { busy, act } = useTodayAction();
  const { row } = props;
  const { todo } = row;
  const late = row.bucket === "late";
  const waiting = todo.dueKind === "waiting";
  const when = waiting ? copy.today.waitingUntil(formatDay(row.date)) : formatDay(row.date);
  return (
    <li ref={props.rowRef} className={ROW} data-testid="task-row">
      <Checkbox
        checked={false}
        disabled={busy}
        onCheckedChange={() => {
          props.onTick();
          void act(() => backend.today.setDone(todo.id, true), copy.today.doneToast);
        }}
        label={copy.today.checkOff(todo.text)}
        className="min-w-0 flex-1 px-0 text-base"
      >
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-foreground">{todo.text}</span>
          <MetaLine
            parts={[
              <BrainName key="brain" todo={todo} projects={props.projects} tone="inherit" />,
              props.isStart ? (
                <span key="start" className="inline-flex items-center gap-1">
                  <Flag aria-hidden="true" className="size-3" />
                  {t.startHere}
                </span>
              ) : null,
            ]}
          />
        </span>
      </Checkbox>
      <span className={cn("inline-flex shrink-0 items-center gap-1.5 text-sm", late ? "font-medium text-warning-foreground" : "text-subtle-foreground")}>
        {waiting ? <Hourglass aria-hidden="true" className="size-3.5" /> : null}
        {late ? `${when} · ${t.lateSuffix}` : when}
      </span>
    </li>
  );
}

function Bucket(props: {
  group: TaskGroup;
  projects: ReadonlyMap<string, Project>;
  startId: string | null;
  onTick: (key: string) => void;
  rowRef: (key: string, element: HTMLLIElement | null) => void;
}) {
  const { group } = props;
  const id = `tasks-${group.bucket}`;
  return (
    <section aria-labelledby={id} data-testid={`tasks-bucket-${group.bucket}`}>
      <SectionHeading id={id} title={copy.today.buckets[group.bucket]} count={group.rows.length} tone={group.bucket === "late" ? "late" : undefined} />
      <ul className="border-t border-border">
        {group.rows.map((row) => (
          <TaskItem
            key={row.key}
            row={row}
            projects={props.projects}
            isStart={row.todo.id === props.startId}
            onTick={() => props.onTick(row.key)}
            rowRef={(element) => props.rowRef(row.key, element)}
          />
        ))}
      </ul>
    </section>
  );
}

/**
 * A ticked row leaves the list; focus goes to the row that took its place, else the one before,
 * else the page title, so a keyboard user keeps their place (S5). Only when focus was lost with the
 * row: a poll that removes a row never takes focus from elsewhere.
 */
function useTickFocus(keys: readonly string[]) {
  const rows = useRef(new Map<string, HTMLLIElement>());
  const pending = useRef<{ key: string; index: number; at: number } | null>(null);
  useEffect(() => {
    const tick = pending.current;
    if (!tick || keys.includes(tick.key)) return;
    pending.current = null;
    const active = document.activeElement;
    if (Date.now() - tick.at > TICK_FOCUS_MS || (active && active !== document.body)) return;
    const next = keys[Math.min(tick.index, keys.length - 1)];
    const box = next ? rows.current.get(next)?.querySelector<HTMLElement>('[role="checkbox"]') : null;
    if (box) box.focus();
    else document.querySelector<HTMLElement>("[data-page-title]")?.focus();
  }, [keys]);
  return {
    onTick: (key: string) => {
      pending.current = { key, index: keys.indexOf(key), at: Date.now() };
    },
    rowRef: (key: string, element: HTMLLIElement | null) => {
      if (element) rows.current.set(key, element);
      else rows.current.delete(key);
    },
  };
}

function DoneItem(props: { entry: DoneEntry }) {
  const backend = useBackend();
  const { busy, act } = useTodayAction();
  const { entry } = props;
  return (
    <li className={ROW}>
      <Checkbox
        checked
        disabled={busy}
        onCheckedChange={() =>
          void act(
            () => (entry.todoId.startsWith(SLACK_DONE) ? backend.today.setSlackTodoDone(entry.todoId.slice(SLACK_DONE.length), false) : backend.today.setDone(entry.todoId, false)),
            entry.todoId.startsWith(SLACK_DONE) ? s.reopened : t.reopened,
          )
        }
        label={t.reopen(entry.text)}
        className="min-w-0 flex-1 px-0 text-base"
      >
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-muted-foreground line-through decoration-subtle-foreground">{entry.text}</span>
          <MetaLine parts={[entry.brainName]} />
        </span>
      </Checkbox>
      <span className="shrink-0 text-sm tabular-nums text-subtle-foreground">{formatTime(entry.at)}</span>
    </li>
  );
}

// ---------------------------------------------------------------------------
// To-do's in Slack
// ---------------------------------------------------------------------------

function SlackTodoItem(props: { todo: SlackTodo; today: string; onTick: () => void; rowRef: (element: HTMLLIElement | null) => void }) {
  const backend = useBackend();
  const refresh = useRefreshToday();
  const { busy, act } = useTodayAction();
  const { todo } = props;
  const late = slackTodoLate(todo, props.today);
  // Ticking off is undone in one click (P8); the toast says what happened in the button's words (C2).
  const reopen = () =>
    void backend.today.setSlackTodoDone(todo.id, false).then(
      () => {
        toast(s.reopened);
        return refresh();
      },
      (failure: unknown) => toast(errorText(failure), { tone: "error" }),
    );
  const tick = () => {
    props.onTick();
    void act(async () => {
      await backend.today.setSlackTodoDone(todo.id, true);
      toast(s.done, { action: { label: s.undo, onClick: reopen } });
    });
  };
  return (
    <li ref={props.rowRef} className={ROW} data-testid="today-slack-todo">
      <Checkbox checked={false} disabled={busy} onCheckedChange={tick} label={s.checkOff(todo.text)} className="min-w-0 flex-1 px-0 text-base">
        <span className="flex min-w-0 flex-col" title={todo.text}>
          <span className="truncate text-foreground">{todo.text}</span>
          <MetaLine parts={[s.from(todo.author, todo.channel)]} />
        </span>
      </Checkbox>
      {todo.due || todo.link ? (
        <span className="flex shrink-0 flex-col items-end gap-0.5 text-sm">
          {todo.due ? <span className={late ? "font-medium text-warning-foreground" : "text-subtle-foreground"}>{late ? `${formatDay(todo.due)} · ${t.lateSuffix}` : formatDay(todo.due)}</span> : null}
          <ExternalLink url={todo.link} label={s.open} ariaLabel={s.openLabel(todo.text)} className="text-subtle-foreground" />
        </span>
      ) : null}
    </li>
  );
}

/**
 * The person's own Slack To-dos, to tick off on Taken: ticking off happens in Slack too. Without
 * to-dos the section is not shown; a list that cannot be read says why and where to look (C6).
 */
export function SlackTodosSection(props: { todos: SlackTodos }) {
  const { items, error } = props.todos;
  const keys = useMemo(() => items.map((todo) => todo.id), [items]);
  const focus = useTickFocus(keys);
  if (!items.length && !error) return null;
  const today = localDate(Date.now());
  const { first, more } = slackTodosShown(items);
  const rows = (list: readonly SlackTodo[]) => (
    <ul className="border-t border-border">
      {list.map((todo) => (
        <SlackTodoItem key={todo.id} todo={todo} today={today} onTick={() => focus.onTick(todo.id)} rowRef={(element) => focus.rowRef(todo.id, element)} />
      ))}
    </ul>
  );
  return (
    <section aria-labelledby="tasks-slack" data-testid="tasks-slack-todos">
      <SectionHeading id="tasks-slack" title={s.title} count={items.length || undefined} />
      {error ? (
        <p className="mb-3 text-sm text-muted-foreground" data-testid="today-slack-todos-error">
          {items.length ? `${s.stale} · ` : null}
          {s.failed(error)}{" "}
          <a href={href({ name: "settings", group: "agent" })} className="font-semibold text-electric-11 underline-offset-4 hover:underline">
            {s.openSettings}
          </a>
        </p>
      ) : null}
      {first.length ? rows(first) : null}
      {more.length ? (
        <Disclosure label={copy.home.more(more.length)} panelClassName="ps-0 pt-0">
          {rows(more)}
        </Disclosure>
      ) : null}
    </section>
  );
}

// ---------------------------------------------------------------------------
// States
// ---------------------------------------------------------------------------

function LoadingRows() {
  return (
    <div className="flex flex-col gap-10" aria-busy="true" aria-label={t.loading}>
      <Skeleton className="h-32 w-full rounded-shell" />
      <div className="flex flex-col gap-3">
        <Skeleton className="h-7 w-32" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-3/4" />
      </div>
    </div>
  );
}

/** P4: the place stays visible with a lock, says why and where it changes. */
function LockedState(props: { title: string; body: string; reason: string }) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-shell bg-surface-soft px-6 py-6" data-testid="tasks-locked">
      <span className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground">
        <Lock aria-hidden="true" className="size-4" />
        {props.reason}
      </span>
      <h2 className="text-xl font-semibold text-foreground">{props.title}</h2>
      <p className="max-w-xl text-base text-muted-foreground">{props.body}</p>
    </div>
  );
}

/** "Taak toevoegen" on a server without the agent: in its place, locked, with the reason (P4). */
function LockedAdd() {
  const reasonId = useId();
  // A disabled button takes no pointer events: the wrapper carries the tooltip, the description the reason for screen readers.
  return (
    <Tooltip label={t.addLocked}>
      <span className="inline-flex">
        <Button variant="secondary" disabled aria-describedby={reasonId} data-testid="tasks-add">
          <Lock />
          {t.add}
        </Button>
        <span id={reasonId} className="sr-only">
          {t.addLocked}
        </span>
      </span>
    </Tooltip>
  );
}

function AgentOff(props: { killed: boolean }) {
  if (props.killed) return <LockedState title={t.killedTitle} body={t.killedBody} reason={copy.today.settings.killed} />;
  return (
    <EmptyState
      className="rounded-shell bg-surface-soft"
      icon={<ListChecks />}
      title={t.offTitle}
      body={t.offBody}
      action={
        <Button variant="primary" onClick={() => navigate({ name: "settings", group: "agent" })} data-testid="tasks-agent-settings">
          {t.offAction}
        </Button>
      }
    />
  );
}

function TaskList(props: { view: TodayView; projects: ReadonlyMap<string, Project> }) {
  const { view } = props;
  const groups = useMemo(() => bucketTasks(view.upcoming), [view.upcoming]);
  const keys = useMemo(() => groups.flatMap((group) => group.rows.map((row) => row.key)), [groups]);
  const focus = useTickFocus(keys);
  const unlisted = unlistedCount(view);
  const slack = Boolean(view.slackTodos && (view.slackTodos.items.length || view.slackTodos.error));
  return (
    <div className="flex flex-col gap-10">
      {view.focus ? <FocusLine focus={view.focus} projects={props.projects} /> : null}
      {/* "Taak toevoegen" in the header is the page's one filled primary; the cards use ring buttons here (P7). */}
      {dayCloseShown(view.close, view.done) ? <DayCloseCard close={view.close} done={view.done} isFocal={false} /> : null}
      {view.start ? <StartSection view={view} projects={props.projects} isFocal={false} showAdd={false} showCount={false} /> : null}
      {groups.map((group) => (
        <Bucket key={group.bucket} group={group} projects={props.projects} startId={view.start?.todo.id ?? null} onTick={focus.onTick} rowRef={focus.rowRef} />
      ))}
      {!view.start && groups.length === 0 && !slack ? (
        <EmptyState className="rounded-shell bg-surface-soft" icon={<ListChecks />} title={t.emptyTitle} body={t.emptyBody} />
      ) : groups.length === 0 ? (
        <p className="text-base text-muted-foreground">{t.nothingDated}</p>
      ) : null}
      {view.slackTodos ? <SlackTodosSection todos={view.slackTodos} /> : null}
      {unlisted || view.done.length ? (
        <div className="flex flex-col gap-3">
          {unlisted ? (
            <p className="text-sm text-muted-foreground" data-testid="tasks-unlisted">
              {t.undated(unlisted)}{" "}
              <a href={href({ name: "brain" })} className="font-semibold text-electric-11 underline-offset-4 hover:underline">
                {t.openAgent}
              </a>
            </p>
          ) : null}
          {view.done.length ? (
            <Disclosure label={`${t.doneToday} · ${view.done.length}`} testId="tasks-done" panelClassName="ps-0 pt-2">
              <ul className="border-t border-border">
                {view.done.map((entry) => (
                  <DoneItem key={`${entry.todoId}-${entry.at}`} entry={entry} />
                ))}
              </ul>
            </Disclosure>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

/**
 * Taken (`#/taken`, spec §10.3): the personal agent's to-dos. What you were doing, "Start hier",
 * then the dated to-dos per bucket (Te laat, Vandaag, Deze week, Later) to tick off, and what got
 * done today behind one row. Without the agent: an empty state that says where to turn it on; on a
 * server without the agent: locked (P4).
 */
export function TasksPage() {
  const backend = useBackend();
  const available = backend.capabilities.today;
  const today = useToday();
  const settings = useTodaySettings();
  const allProjects = useProjects();
  const [adding, setAdding] = useState(false);
  const projects = useMemo(() => new Map<string, Project>((allProjects.data ?? []).map((project) => [project.id, project])), [allProjects.data]);
  const view = today.data;
  const canAdd = available && Boolean(view?.enabled) && !view?.blocked;
  // The button stands while the view loads (no jump), and leaves when the agent is off: the empty state says why.
  // On a server without the agent it stays in its place, locked, with the reason (P4).
  const showAdd = !available || today.isLoading || canAdd;

  let body: ReactNode;
  if (!available) body = <LockedState title={t.lockedTitle} body={t.lockedBody} reason={t.lockedReason} />;
  else if (today.isLoading) body = <LoadingRows />;
  else if (!view) {
    body = (
      <p className="flex flex-wrap items-center gap-x-3 text-base text-muted-foreground" data-testid="tasks-error">
        {t.loadFailed}
        <Button variant="link" size="md" onClick={() => void today.refetch()}>
          {t.retry}
        </Button>
      </p>
    );
  } else if (!view.enabled) body = <AgentOff killed={settings.data?.killed ?? false} />;
  else if (view.blocked) body = <TodayBlocked reason={view.blocked} />;
  else body = <TaskList view={view} projects={projects} />;

  return (
    <div className="flex h-full min-h-0 flex-col">
      <main className="min-h-0 flex-1 overflow-y-auto" data-testid="tasks-page">
        <div className={PAGE_COLUMN}>
          <PageHeader
            title={t.title}
            actions={
              !available ? (
                <LockedAdd />
              ) : showAdd ? (
                <Button variant="primary" onClick={() => setAdding(true)} disabled={!canAdd} data-testid="tasks-add">
                  <Plus />
                  {t.add}
                </Button>
              ) : null
            }
          />
          <div className="px-4 pb-16 sm:px-8">{body}</div>
        </div>
      </main>
      {canAdd ? <AddTodoDialog open={adding} onOpenChange={setAdding} projects={projects} /> : null}
    </div>
  );
}
