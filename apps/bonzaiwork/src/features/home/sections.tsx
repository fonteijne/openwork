import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, BookOpen, CalendarClock, ListChecks, Repeat, Square } from "lucide-react";

import { useBackend } from "~/backend/context";
import { keys } from "~/backend/queries";
import { localDate, type Chat, type Meeting, type Project, type Routine, type TodayView, type TodoLayer } from "~/backend/types";
import { ProjectIcon } from "~/components/project-icon";
import { Button } from "~/components/ui/button";
import { Kbd, MetaLine } from "~/components/ui/misc";
import { toast } from "~/components/ui/toast";
import { copy } from "~/copy";
import { sessionTitle } from "~/features/sessions/sessions-model";
import { cn } from "~/lib/cn";
import { errorText } from "~/lib/errors";
import { formatTime, formatWhen, relativeTime } from "~/lib/format";
import { href } from "~/lib/router";
import { chord } from "~/lib/shortcuts";

import { entryTitle } from "../brain/model";
import { useShareSummary } from "../brain/share-card";
import { meetingsToday, TASK_LAYERS, taskCounts } from "../tasks/model";
import { meetingTime } from "../today/model";
import { CleanupRow, PlanSection, SentToday } from "../today/today-sections";
import { SectionHeading } from "./attention-section";
import type { AwayRow } from "./model";

const t = copy.ui2.home.forYou;

/** One row in a list on Voor jou (spec §10.3): a hairline below, the title in body size, facts right. */
const ROW = "flex min-h-14 items-center gap-3 border-b border-border py-2.5 text-base";
const LINK_ROW = "transition-colors duration-100 hover:bg-hover focus-visible:rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
const TITLE_LINK = "truncate text-foreground underline-offset-4 hover:underline";

function Tile(props: { project: Project }) {
  return <ProjectIcon icon={props.project.icon} color={props.project.color} size="sm" />;
}

// ---------------------------------------------------------------------------
// Bezig
// ---------------------------------------------------------------------------

function BusyRow(props: { chat: Chat; project: Project }) {
  const backend = useBackend();
  const client = useQueryClient();
  const [stopping, setStopping] = useState(false);
  const { chat, project } = props;
  const title = sessionTitle(chat);
  const stop = async () => {
    setStopping(true);
    try {
      await backend.chats.abort(project.id, chat.id);
      toast(copy.home.stopped);
      await Promise.all([client.invalidateQueries({ queryKey: keys.recent }), client.invalidateQueries({ queryKey: keys.attention }), client.invalidateQueries({ queryKey: keys.summaries })]);
    } catch (failure) {
      toast(errorText(failure), { tone: "error" });
    } finally {
      setStopping(false);
    }
  };
  return (
    <li className={ROW} data-testid="home-busy-row">
      <Tile project={project} />
      <span className="flex min-w-0 flex-1 flex-col">
        <a href={href({ name: "project", projectId: project.id, chatId: chat.id })} className={cn(TITLE_LINK, "font-medium")}>
          {title}
        </a>
        {/* The running step shimmers (V6); without the chat's messages the word carries the state. */}
        <MetaLine parts={[project.name, <span key="now" className="bw-shimmer font-medium">{copy.home.busyNow}</span>, relativeTime(chat.updatedAt)]} />
      </span>
      <Button variant="outline" size="sm" disabled={stopping} onClick={() => void stop()} aria-label={`${copy.home.stop}: ${title}`}>
        <Square className="size-3! fill-current" />
        {copy.home.stop}
      </Button>
    </li>
  );
}

/** One sentence when a chat leaves Bezig ("Concurrentieanalyse is klaar"), not a status per row. */
function useBusyAnnouncement(chats: readonly Chat[]): string {
  const [spoken, setSpoken] = useState("");
  const running = useRef<Map<string, string> | null>(null);
  useEffect(() => {
    const now = new Map(chats.filter((chat) => chat.status === "running").map((chat) => [chat.id, sessionTitle(chat)]));
    const before = running.current;
    running.current = now;
    if (!before) return;
    for (const [id, title] of before) {
      if (now.has(id)) continue;
      const after = chats.find((chat) => chat.id === id);
      const status = after?.status === "waiting" || after?.status === "failed" ? after.status : "idle";
      setSpoken(copy.home.busyEnded(title, status));
    }
  }, [chats]);
  return spoken;
}

export function BusySection(props: { chats: readonly Chat[]; projects: ReadonlyMap<string, Project> }) {
  const rows = props.chats.filter((chat) => chat.status === "running" && !chat.parentId && props.projects.has(chat.projectId));
  const announcement = useBusyAnnouncement(props.chats);
  const live = (
    <p role="status" aria-live="polite" className="sr-only">
      {announcement}
    </p>
  );
  if (!rows.length) return live;
  return (
    <section aria-labelledby="home-busy" data-testid="home-busy">
      {live}
      <SectionHeading id="home-busy" title={t.busy} count={rows.length} />
      <ul className="border-t border-border">
        {rows.map((chat) => {
          const project = props.projects.get(chat.projectId);
          return project ? <BusyRow key={chat.id} chat={chat} project={project} /> : null;
        })}
      </ul>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Terwijl je weg was
// ---------------------------------------------------------------------------

/** A chat in "Terwijl je weg was": what its share card came to wins over the agent's last words (A44). */
function AwayChatTitle(props: { chat: Extract<AwayRow, { kind: "chat" }>["chat"]; projectId: string }) {
  const summary = useShareSummary(props.projectId, props.chat.id);
  return <>{summary ?? props.chat.preview ?? sessionTitle(props.chat)}</>;
}

function AwayRowView(props: { row: AwayRow; project: Project }) {
  const { row, project } = props;
  if (row.kind === "chat") {
    const { chat } = row;
    return (
      <li className={ROW}>
        <Tile project={project} />
        <span className="flex min-w-0 flex-1 flex-col">
          <a href={href({ name: "project", projectId: project.id, chatId: chat.id })} className={TITLE_LINK}>
            <AwayChatTitle chat={chat} projectId={project.id} />
          </a>
          <MetaLine
            parts={[
              chat.routineId ? (
                <span key="routine" className="inline-flex items-center gap-1">
                  <Repeat aria-hidden="true" className="size-3" />
                  {copy.home.routineChat}
                </span>
              ) : null,
              chat.preview ? chat.title : project.name,
            ]}
          />
        </span>
        <span className="shrink-0 text-sm text-subtle-foreground">{relativeTime(row.at)}</span>
      </li>
    );
  }
  return (
    <li className={ROW}>
      <span className="inline-flex size-5 shrink-0 items-center justify-center rounded-[5px] bg-muted text-muted-foreground">
        <BookOpen aria-hidden="true" className="size-3" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <a href={href({ name: "project-brain", projectId: project.id })} className={TITLE_LINK}>
          {copy.home.brainChange(row.entry.author, entryTitle(row.entry))}
        </a>
        <MetaLine parts={[copy.project.tabs.brain, project.name]} />
      </span>
      <span className="shrink-0 text-sm text-subtle-foreground">{relativeTime(row.at)}</span>
    </li>
  );
}

export function WhileAwaySection(props: { rows: readonly AwayRow[]; projects: ReadonlyMap<string, Project>; lastSeenAt: number; onSeenAll: () => void }) {
  const rows = props.rows.filter((row) => props.projects.has(row.projectId));
  if (!rows.length) return null;
  const sameDay = localDate(props.lastSeenAt) === localDate(Date.now());
  return (
    <section aria-labelledby="home-away" data-testid="home-away">
      <SectionHeading
        id="home-away"
        title={t.whileAway}
        trailing={
          <>
            <span className="text-sm text-subtle-foreground">{copy.home.since(sameDay ? formatTime(props.lastSeenAt) : relativeTime(props.lastSeenAt))}</span>
            <Button variant="quiet" size="sm" onClick={props.onSeenAll} data-testid="home-seen-all">
              {copy.home.allSeen}
              <Kbd className="pointer-coarse:hidden">{chord("seenAll")}</Kbd>
            </Button>
          </>
        }
      />
      <ul className="border-t border-border">
        {rows.map((row) => {
          const project = props.projects.get(row.projectId);
          return project ? <AwayRowView key={row.key} row={row} project={project} /> : null;
        })}
      </ul>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Vandaag: appointments, the to-dos for today, the next routine
// ---------------------------------------------------------------------------

const dayLabel = new Intl.DateTimeFormat("nl-NL", { weekday: "short", day: "numeric", month: "short" });

function MeetingRow(props: { meeting: Meeting }) {
  const { meeting } = props;
  return (
    <li className={ROW} data-testid="home-meeting">
      <CalendarClock aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-foreground">{meeting.title}</span>
        <MetaLine parts={[meeting.location, meeting.organizer]} />
      </span>
      <span className="shrink-0 text-sm tabular-nums text-subtle-foreground">{meetingTime(meeting) ?? copy.today.allDay}</span>
    </li>
  );
}

/** One line per group (eigen, team; fase 6): how many are late and due today, a link to Taken. */
function TasksLine(props: { layer: TodoLayer; late: number; today: number }) {
  const parts = [props.late ? t.tasksLate(props.late) : null, props.today ? t.tasksToday(props.today) : null];
  const title = copy.team.groups[props.layer];
  return (
    <li>
      <a href={href({ name: "tasks" })} className={cn(ROW, LINK_ROW, "px-1")} aria-label={`${title}: ${parts.filter(Boolean).join(", ")}. ${t.openTasks}`} data-testid="home-tasks-line" data-layer={props.layer}>
        <ListChecks aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate font-medium text-foreground">{title}</span>
          <span className="flex min-w-0 flex-wrap gap-x-1.5 text-sm">
            {props.late ? <span className="font-medium text-warning-foreground">{t.tasksLate(props.late)}</span> : null}
            {props.late && props.today ? (
              <span aria-hidden="true" className="text-subtle-foreground">
                ·
              </span>
            ) : null}
            {props.today ? <span className="text-muted-foreground">{t.tasksToday(props.today)}</span> : null}
          </span>
        </span>
        <ArrowRight aria-hidden="true" className="size-4 shrink-0 text-electric-11" />
      </a>
    </li>
  );
}

function NextRoutineLine(props: { routine: Routine; projects: ReadonlyMap<string, Project> }) {
  const { routine } = props;
  if (!routine.nextRunAt) return null;
  const project = props.projects.get(routine.projectId);
  return (
    <li>
      <a href={href({ name: "project-routines", projectId: routine.projectId, routineId: routine.id })} className={cn(ROW, LINK_ROW, "px-1")} data-testid="home-next-routine">
        <CalendarClock aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate font-medium text-foreground">{routine.name}</span>
          <MetaLine parts={[copy.home.nextRoutine(formatWhen(routine.nextRunAt)), project?.name]} />
        </span>
      </a>
    </li>
  );
}

/**
 * "Vandaag" on Voor jou (spec §10.3): the appointments still to come, how many to-dos are late or
 * due (they live on Taken), the next routine, and the agent's day plan and what it sent. Only with content (a section only renders with content).
 */
export function DaySection(props: { agent: TodayView | null; nextRoutine: Routine | null; projects: ReadonlyMap<string, Project>; /** The day stands in its own column: the plan stays open. */ aside: boolean }) {
  const { agent } = props;
  const meetings = agent ? meetingsToday(agent.upcoming, agent.items) : [];
  const tasks = taskCounts(agent);
  const groups = TASK_LAYERS.map((layer) => ({ layer, ...taskCounts(agent, layer) })).filter((group) => group.late + group.today > 0);
  const routine = props.nextRoutine?.nextRunAt ? props.nextRoutine : null;
  const cleanup = agent?.cleanup[0];
  const plan = agent?.plan && agent.plan.blocks.length ? agent.plan : null;
  const sent = agent?.sent.length ? agent.sent : null;
  const hasRows = meetings.length > 0 || tasks.late + tasks.today > 0 || routine !== null;
  if (!hasRows && !plan && !sent && !cleanup) return null;
  const label = dayLabel.format(Date.now()).replace(/\./g, "");
  return (
    <section aria-labelledby="home-day-title" data-testid="home-day-section">
      <SectionHeading id="home-day-title" title={t.day} trailing={<span className="text-sm text-subtle-foreground">{label}</span>} />
      {hasRows ? (
        <ul className="border-t border-border">
          {meetings.map((meeting) => (
            <MeetingRow key={meeting.id} meeting={meeting} />
          ))}
          {groups.map((group) => (
            <TasksLine key={group.layer} layer={group.layer} late={group.late} today={group.today} />
          ))}
          {routine ? <NextRoutineLine routine={routine} projects={props.projects} /> : null}
        </ul>
      ) : null}
      {plan || sent || cleanup ? (
        <div className="mt-3 flex flex-col gap-1">
          {plan ? <PlanSection plan={plan} open={props.aside} /> : null}
          {sent ? <SentToday sent={sent} /> : null}
          {cleanup ? <CleanupRow candidate={cleanup} /> : null}
        </div>
      ) : null}
    </section>
  );
}
