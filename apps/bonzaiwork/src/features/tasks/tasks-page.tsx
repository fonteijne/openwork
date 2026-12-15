import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { Flag, Hourglass, ListChecks, Lock, Plus, Users } from "lucide-react";

import { useBackend } from "~/backend/context";
import { useProjects, useToday, useTodaySettings } from "~/backend/queries";
import type { DoneEntry, Project, TodayView, TodoLayer } from "~/backend/types";
import { PAGE_COLUMN, PageHeader } from "~/components/top-bar";
import { Button } from "~/components/ui/button";
import { Checkbox } from "~/components/ui/checkbox";
import { Disclosure } from "~/components/ui/disclosure";
import { EmptyState, MetaLine, Skeleton } from "~/components/ui/misc";
import { Tooltip } from "~/components/ui/tooltip";
import { copy } from "~/copy";
import { cn } from "~/lib/cn";
import { formatTime } from "~/lib/format";
import { href, navigate } from "~/lib/router";

import { SectionHeading } from "../home/attention-section";
import { formatDay, todoInView } from "../today/model";
import { AddTodoDialog, BrainName, DayCloseCard, dayCloseShown, FocusLine, StartSection, useTodayAction } from "../today/today-sections";
import { canShareTodo, type LayerGroup, layerTasks, type TaskGroup, type TaskRow, unlistedCount } from "./model";
import { useLayeredProjects } from "./share-todo";
import { ShareTodoDialog } from "./share-todo-dialog";
import { type TeamTick, useTeamTick } from "./team-tick";

const t = copy.ui2.home.tasks;

const ROW = "flex min-h-14 items-center gap-3 border-b border-border py-2";
/** A tick that is older than this no longer moves focus when its row leaves (a later poll, not the tick). */
const TICK_FOCUS_MS = 5_000;

// ---------------------------------------------------------------------------
// Rows
// ---------------------------------------------------------------------------

/** The right side of a to-do of the team while its five seconds run: the state, and the way back (P8). */
function TickState(props: { tick: TeamTick; onUndo: () => void }) {
  const { tick } = props;
  if (tick.state === "sending") {
    return (
      <span className="shrink-0 text-sm text-subtle-foreground" role="status" data-testid="team-tick-state">
        {copy.team.tick.sending}
      </span>
    );
  }
  return (
    <span className="inline-flex shrink-0 items-center gap-2 text-sm text-subtle-foreground" data-testid="team-tick-state">
      <span role="status">{tick.done ? copy.team.tick.waitingDone : copy.team.tick.waitingOpen}</span>
      <Button variant="link" size="sm" onClick={props.onUndo} aria-label={copy.team.tick.undoLabel(tick.text)} data-testid="team-tick-undo">
        {copy.team.tick.undo}
      </Button>
    </span>
  );
}

function TaskItem(props: {
  row: TaskRow;
  projects: ReadonlyMap<string, Project>;
  /** The projects with a shared layer: only there can an own to-do go to the team (T5). */
  layered: ReadonlySet<string>;
  /** This to-do is also the "Start hier" card above the buckets. */
  isStart: boolean;
  /** Right before the tick: the list moves focus on once this row leaves (S5). */
  onTick: () => void;
  rowRef: (element: HTMLLIElement | null) => void;
}) {
  const backend = useBackend();
  const { busy, act } = useTodayAction();
  const team = useTeamTick();
  const [asking, setAsking] = useState(false);
  const { row } = props;
  const { todo } = row;
  const tick = team.ticks[todo.id] ?? null;
  const late = row.bucket === "late";
  const waiting = todo.dueKind === "waiting";
  const when = waiting ? copy.today.waitingUntil(formatDay(row.date)) : formatDay(row.date);
  const shareable = canShareTodo(todo, props.layered);
  return (
    <li ref={props.rowRef} className={ROW} data-testid="task-row" data-layer={todo.layer}>
      <Checkbox
        checked={tick?.done ?? false}
        disabled={busy || tick?.state === "sending"}
        onCheckedChange={() => {
          // A to-do of the team waits five seconds (T1); clicking it again within them is the way back.
          if (todo.layer === "shared") {
            if (tick) team.undo(todo.id);
            else team.tick({ todoId: todo.id, text: todo.text }, true);
            return;
          }
          props.onTick();
          void act(() => backend.today.setDone(todo.id, true), copy.today.doneToast);
        }}
        label={copy.today.checkOff(todo.text)}
        className="min-w-0 flex-1 px-0 text-base"
      >
        <span className="flex min-w-0 flex-col">
          <span className={cn("truncate", tick?.done ? "text-muted-foreground line-through decoration-subtle-foreground" : "text-foreground")}>{todo.text}</span>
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
      {tick ? (
        <TickState tick={tick} onUndo={() => team.undo(todo.id)} />
      ) : (
        <span className={cn("inline-flex shrink-0 items-center gap-1.5 text-sm", late ? "font-medium text-warning-foreground" : "text-subtle-foreground")}>
          {waiting ? <Hourglass aria-hidden="true" className="size-3.5" /> : null}
          {late ? `${when} · ${t.lateSuffix}` : when}
        </span>
      )}
      {shareable ? (
        <Tooltip label={copy.team.share.action}>
          <Button
            variant="quiet"
            size="icon-sm"
            aria-label={copy.team.share.actionLabel(todo.text)}
            onClick={() => setAsking(true)}
            data-testid="task-share"
          >
            <Users />
          </Button>
        </Tooltip>
      ) : null}
      {shareable ? (
        <ShareTodoDialog
          todo={asking ? todo : null}
          project={(todo.projectId ? props.projects.get(todo.projectId)?.name : null) ?? todo.brainName}
          onClose={() => setAsking(false)}
        />
      ) : null}
    </li>
  );
}

function Bucket(props: {
  layer: TodoLayer;
  group: TaskGroup;
  projects: ReadonlyMap<string, Project>;
  layered: ReadonlySet<string>;
  startId: string | null;
  onTick: (key: string) => void;
  rowRef: (key: string, element: HTMLLIElement | null) => void;
}) {
  const { group } = props;
  const id = `tasks-${props.layer}-${group.bucket}`;
  return (
    <section aria-labelledby={id} data-testid={`tasks-bucket-${group.bucket}`}>
      <div className="mb-2 flex min-h-7 items-center gap-x-2">
        <h3 id={id} className={cn("text-base font-semibold", group.bucket === "late" ? "text-warning-foreground" : "text-foreground")}>
          {copy.today.buckets[group.bucket]}
        </h3>
        <span className="text-sm tabular-nums text-muted-foreground">{group.rows.length}</span>
      </div>
      <ul className="border-t border-border">
        {group.rows.map((row) => (
          <TaskItem
            key={row.key}
            row={row}
            projects={props.projects}
            layered={props.layered}
            isStart={row.todo.id === props.startId}
            onTick={() => props.onTick(row.key)}
            rowRef={(element) => props.rowRef(row.key, element)}
          />
        ))}
      </ul>
    </section>
  );
}

/** One of the two groups (eigen, team), with its buckets. */
function LayerSection(props: { group: LayerGroup; projects: ReadonlyMap<string, Project>; layered: ReadonlySet<string>; startId: string | null; focus: ReturnType<typeof useTickFocus> }) {
  const { group } = props;
  const id = `tasks-group-${group.layer}`;
  const count = group.groups.reduce((total, bucket) => total + bucket.rows.length, 0);
  return (
    <section aria-labelledby={id} className="flex flex-col gap-6" data-testid={id}>
      <SectionHeading id={id} title={copy.team.groups[group.layer]} count={count} />
      {group.groups.map((bucket) => (
        <Bucket
          key={bucket.bucket}
          layer={group.layer}
          group={bucket}
          projects={props.projects}
          layered={props.layered}
          startId={props.startId}
          onTick={props.focus.onTick}
          rowRef={props.focus.rowRef}
        />
      ))}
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
  const team = useTeamTick();
  const { entry } = props;
  const tick = team.ticks[entry.todoId] ?? null;
  // Open again: the row shows it at once; for the team it goes after five seconds (T1).
  const open = tick !== null && !tick.done;
  return (
    <li className={ROW} data-testid="task-done-row" data-layer={entry.layer}>
      <Checkbox
        checked={!open}
        disabled={busy || tick?.state === "sending"}
        onCheckedChange={() => {
          if (entry.layer === "shared") {
            if (tick) team.undo(entry.todoId);
            else team.tick({ todoId: entry.todoId, text: entry.text }, false);
            return;
          }
          void act(() => backend.today.setDone(entry.todoId, false), t.reopened);
        }}
        label={t.reopen(entry.text)}
        className="min-w-0 flex-1 px-0 text-base"
      >
        <span className="flex min-w-0 flex-col">
          <span className={cn("truncate", open ? "text-foreground" : "text-muted-foreground line-through decoration-subtle-foreground")}>{entry.text}</span>
          <MetaLine parts={[entry.brainName]} />
        </span>
      </Checkbox>
      {tick ? <TickState tick={tick} onUndo={() => team.undo(entry.todoId)} /> : <span className="shrink-0 text-sm tabular-nums text-subtle-foreground">{formatTime(entry.at)}</span>}
    </li>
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
  const layers = useMemo(() => layerTasks(view.upcoming), [view.upcoming]);
  const groups = useMemo(() => layers.flatMap((layer) => layer.groups), [layers]);
  const keys = useMemo(() => groups.flatMap((group) => group.rows.map((row) => row.key)), [groups]);
  const focus = useTickFocus(keys);
  const layered = useLayeredProjects();
  const unlisted = unlistedCount(view);
  return (
    <div className="flex flex-col gap-10">
      {view.focus ? <FocusLine focus={view.focus} projects={props.projects} todo={todoInView(view, view.focus.todoId)} /> : null}
      {/* "Taak toevoegen" in the header is the page's one filled primary; the cards use ring buttons here (P7). */}
      {dayCloseShown(view.close, view.done) ? <DayCloseCard close={view.close} done={view.done} isFocal={false} /> : null}
      {view.start ? <StartSection view={view} projects={props.projects} isFocal={false} showAdd={false} showCount={false} /> : null}
      {layers.map((layer) => (
        <LayerSection key={layer.layer} group={layer} projects={props.projects} layered={layered} startId={view.start?.todo.id ?? null} focus={focus} />
      ))}
      {!view.start && groups.length === 0 ? (
        <EmptyState className="rounded-shell bg-surface-soft" icon={<ListChecks />} title={t.emptyTitle} body={t.emptyBody} />
      ) : groups.length === 0 ? (
        <p className="text-base text-muted-foreground">{t.nothingDated}</p>
      ) : null}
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
 * then the dated to-dos in two groups (eigen, team; fase 6), each per bucket (Te laat, Vandaag, Deze
 * week, Later) to tick off, and what got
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
  const canAdd = available && Boolean(view?.enabled);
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
