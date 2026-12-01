import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { BookOpen, ChevronLeft, FilePen, MessageSquare, Play, Repeat, Settings2 } from "lucide-react";

import { useBackend } from "~/backend/context";
import { keys, useBrain, useBrainAuthor, useBrainHistory, useProjectFiles, useRefreshAttention, useRoutines } from "~/backend/queries";
import type { Project, Routine } from "~/backend/types";
import { Button } from "~/components/ui/button";
import { StatusChip } from "~/components/ui/chip";
import { Locked, MetaLine, Skeleton } from "~/components/ui/misc";
import { toast } from "~/components/ui/toast";
import { copy } from "~/copy";
import { sessionTitle } from "~/features/sessions/sessions-model";
import { cn } from "~/lib/cn";
import { errorText } from "~/lib/errors";
import { formatTime, formatWhen } from "~/lib/format";
import { href, navigate } from "~/lib/router";
import { describeSchedule } from "~/lib/schedule";

import { BrainLine } from "../brain/brain-line";
import { useOpenProjectFile } from "../chat/file-link";
import { ProjectSection, WorkflowsSection } from "./details";
import { useChangedIn, useFileTitle } from "./files-tab";
import { PROJECT_COLUMN } from "./frame";
import { nextRoutine } from "../home/model";
import { buildUpdates, dayHeading, groupByDay, type SessionPhase, type UpdateEvent } from "./project-model";
import { useProjectState, useRuntime } from "./runtime";

const text = copy.ui2.project.updates;
const PAGE = 40;
/** Sessions whose messages the feed loads to name the session that changed a file. */
const RECENT_SESSIONS = 5;

/** "Nu uitvoeren" with a toast that offers the new session. */
function useRunRoutine(projectId: string) {
  const backend = useBackend();
  const refreshAttention = useRefreshAttention();
  const client = useQueryClient();
  const [busy, setBusy] = useState(false);
  const run = async (routine: Routine) => {
    setBusy(true);
    try {
      const started = await backend.routines.run(routine.id);
      const chatId = started.chatId;
      toast(text.routines.started, chatId ? { action: { label: text.routines.openChat, onClick: () => navigate({ name: "project", projectId, chatId }) } } : {});
      await Promise.all([client.invalidateQueries({ queryKey: keys.allRoutines }), refreshAttention()]);
    } catch (failure) {
      toast(errorText(failure), { tone: "error" });
    } finally {
      setBusy(false);
    }
  };
  return { busy, run };
}

/** The next run of the project's routines with "Nu uitvoeren", and the way to the full list (spec §10.2). */
function RoutinesSection(props: { project: Project }) {
  const backend = useBackend();
  const routines = useRoutines(props.project.id);
  const { busy, run } = useRunRoutine(props.project.id);
  const next = useMemo(() => nextRoutine(routines.data ?? []), [routines.data]);
  const listHref = href({ name: "project-routines", projectId: props.project.id, routineId: null });
  const active = (routines.data ?? []).filter((routine) => routine.state !== "archived").length;
  const all = (
    <a href={listHref} className="text-base font-semibold text-electric-11 underline-offset-4 hover:underline" data-testid="updates-routines-all">
      {text.routines.all}
      {active ? <span className="ms-1.5 font-normal tabular-nums">{active}</span> : null}
    </a>
  );

  let body: ReactNode;
  if (!backend.capabilities.routines) body = <Locked>{copy.routines.locked}</Locked>;
  else if (routines.isLoading) body = <Skeleton className="h-12 w-full rounded-shell" />;
  else if (routines.isError)
    body = (
      <p className="text-base text-muted-foreground">
        {errorText(routines.error)}{" "}
        <Button variant="link" size="md" onClick={() => void routines.refetch()}>
          {copy.chat.retry}
        </Button>
      </p>
    );
  else if (next && next.nextRunAt !== null)
    body = (
      <div className="flex flex-col gap-3 rounded-shell bg-surface-soft px-5 py-4" data-testid="details-routine">
        <a href={href({ name: "project-routines", projectId: props.project.id, routineId: next.id })} className="flex min-w-0 items-center gap-2.5 text-base font-semibold text-foreground underline-offset-4 hover:underline">
          <Repeat className="size-4 shrink-0 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />
          <span className="truncate">{next.name}</span>
        </a>
        <MetaLine parts={[text.routines.next(formatWhen(next.nextRunAt)), describeSchedule(next.schedule)]} />
        <div>
          <Button variant="secondary" size="sm" disabled={busy} aria-busy={busy} onClick={() => void run(next)}>
            <Play />
            {text.routines.runNow}
          </Button>
        </div>
      </div>
    );
  else
    body = (
      <div className="flex flex-col gap-1 rounded-shell bg-surface-soft px-5 py-4">
        <p className="text-base font-semibold text-foreground">{text.routines.none}</p>
        <p className="text-base text-muted-foreground">{text.routines.noneBody}</p>
        <div className="pt-2">
          <a href={listHref} className="text-base font-semibold text-electric-11 underline-offset-4 hover:underline">
            {text.routines.plan}
          </a>
        </div>
      </div>
    );

  return (
    <ProjectSection title={text.routines.title} action={backend.capabilities.routines ? all : null} testId="updates-routines">
      {body}
    </ProjectSection>
  );
}

/** Session lines whose state shows as a status chip (icon + word). */
function hasChip(phase: SessionPhase): phase is "running" | "waiting" | "failed" {
  return phase === "running" || phase === "waiting" || phase === "failed";
}

/** A changed file in the feed, named as everywhere else: its `# h1` for Markdown, else its file name. */
function FileTitle(props: { project: Project; path: string; onOpen: () => void }) {
  const title = useFileTitle(props.project.id, props.path);
  return (
    <button type="button" className="font-semibold text-foreground underline-offset-4 hover:underline" title={props.path} onClick={props.onOpen}>
      {title}
    </button>
  );
}

/** One line of the feed: an icon, what happened (the object as a link where it has a home), and when. */
function EventRow(props: { project: Project; event: UpdateEvent; onOpenFile: (path: string) => void }) {
  const { event, project } = props;
  const time = formatTime(event.at);
  let icon: ReactNode;
  let what: ReactNode;
  let meta: (string | null)[];
  const link = (label: string, target: string) => (
    <a href={target} className="font-semibold text-foreground underline-offset-4 hover:underline">
      {label}
    </a>
  );
  switch (event.kind) {
    case "session": {
      const title = sessionTitle(event.chat);
      const label = { started: text.sessionStarted, running: text.sessionRunning, waiting: text.sessionWaiting, failed: text.sessionFailed, updated: text.sessionUpdated }[event.phase];
      icon = <MessageSquare />;
      what = link(title, href({ name: "project", projectId: project.id, chatId: event.chat.id }));
      // A state with a chip ("Wacht op jou") is said once, by the chip.
      meta = [hasChip(event.phase) ? text.session : label, time];
      break;
    }
    case "file":
      icon = <FilePen />;
      what = <FileTitle project={project} path={event.path} onOpen={() => props.onOpenFile(event.path)} />;
      // "Gewijzigd in <sessie>" only where a session is known to have changed it; otherwise the feed
      // claims nothing about who did (an upload, a colleague, an editor).
      meta = event.chatTitle ? [text.fileChanged, text.fileChangedIn(event.chatTitle), time] : [text.fileUpdated, time];
      break;
    case "brain":
      icon = <BookOpen />;
      what = <span className="font-semibold text-foreground">{event.entry.title}</span>;
      meta = [text.brainCommit(event.entry.author), time];
      break;
    case "audit":
      icon = <Settings2 />;
      what = <span className="font-semibold text-foreground">{event.entry.summary}</span>;
      meta = [text.settingChanged, event.entry.actor ? text.by(event.entry.actor) : null, time];
      break;
    case "routine": {
      const chatId = event.chatId;
      icon = <Repeat />;
      what = chatId ? link(text.routineRun(event.routine.name), href({ name: "project", projectId: project.id, chatId })) : <span className="font-semibold text-foreground">{text.routineRun(event.routine.name)}</span>;
      meta = [text.runOutcome[event.status], time];
      break;
    }
  }
  return (
    <li className="flex min-w-0 items-start gap-4 border-b border-border py-3" data-testid="update-row">
      <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-surface-soft text-muted-foreground [&_svg]:size-4" aria-hidden="true">
        {icon}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <div className="flex min-w-0 items-center gap-2 text-base">
          <span className="min-w-0 truncate">{what}</span>
          {event.kind === "session" && hasChip(event.phase) ? <StatusChip status={event.phase} className="shrink-0" /> : null}
        </div>
        <MetaLine parts={meta} />
      </div>
    </li>
  );
}

/** The chronological feed, grouped per day ("Vandaag", "Gisteren", "maandag 24 november"). */
function Feed(props: { project: Project }) {
  const backend = useBackend();
  const brain = useBrain(props.project.id);
  const chats = useProjectState((state) => state.chats);
  const chatsState = useProjectState((state) => state.chatsState);
  const files = useProjectFiles(props.project.id);
  const changedIn = useChangedIn(props.project.path);
  const history = useBrainHistory(props.project.id, brain !== null);
  const author = useBrainAuthor();
  const runtime = useRuntime();
  const audit = useQuery({ queryKey: keys.audit(props.project.id), queryFn: () => backend.config.audit(props.project.id), staleTime: 30_000 });
  const routines = useRoutines(props.project.id);
  const openFile = useOpenProjectFile(props.project, null);
  const [shown, setShown] = useState(PAGE);
  const now = Date.now();

  const events = useMemo(
    () =>
      buildUpdates({
        chats: Object.values(chats),
        files: files.data ?? [],
        changedIn,
        brainHistory: history.data ?? [],
        audit: audit.data ?? [],
        routines: routines.data ?? [],
        you: author.data?.author?.name ?? author.data?.suggested?.name ?? null,
      }),
    [chats, files.data, changedIn, history.data, audit.data, routines.data, author.data],
  );

  // Which session changed a file is read from the sessions' messages: load the newest few, so the
  // feed names them on a fresh visit too (older sessions: see the missing activity route).
  const recent = useMemo(
    () =>
      Object.values(chats)
        .filter((chat) => !chat.parentId && !chat.archived)
        .sort((a, b) => b.updatedAt - a.updatedAt)
        .slice(0, RECENT_SESSIONS)
        .map((chat) => chat.id)
        .join(" "),
    [chats],
  );
  useEffect(() => {
    for (const chatId of recent.split(" ").filter(Boolean)) void runtime.ensureMessages(chatId);
  }, [recent, runtime]);
  const days = useMemo(() => groupByDay(events.slice(0, shown)), [events, shown]);
  const loading = (chatsState === "loading" || files.isLoading || audit.isLoading) && events.length === 0;
  const failed = chatsState === "error" || files.isError || audit.isError || history.isError;

  return (
    <ProjectSection title={text.label} testId="updates-feed">
      {failed ? <p className="mb-3 text-base text-muted-foreground">{text.loadFailed}</p> : null}
      {loading ? (
        <ul className="flex flex-col" aria-busy="true">
          {["w-1/2", "w-2/3", "w-2/5"].map((width) => (
            <li key={width} className="flex items-center gap-4 border-b border-border py-3">
              <Skeleton className="size-8 rounded-full" />
              <div className="flex flex-1 flex-col gap-1.5">
                <Skeleton className={cn("h-4", width)} />
                <Skeleton className="h-3 w-32" />
              </div>
            </li>
          ))}
        </ul>
      ) : events.length === 0 ? (
        <p className="text-base text-muted-foreground">{text.empty}</p>
      ) : (
        <div className="flex flex-col gap-6">
          {days.map((day) => (
            <section key={day.day} aria-label={dayHeading(day.day, now, text)}>
              <h3 className="text-base font-semibold text-muted-foreground first-letter:uppercase">{dayHeading(day.day, now, text)}</h3>
              <ul className="flex flex-col">
                {day.events.map((event) => (
                  <EventRow key={event.id} project={props.project} event={event} onOpenFile={openFile} />
                ))}
              </ul>
            </section>
          ))}
          {events.length > shown ? (
            <div>
              <Button variant="secondary" size="sm" onClick={() => setShown((count) => count + PAGE)}>
                {text.more}
              </Button>
            </div>
          ) : null}
        </div>
      )}
    </ProjectSection>
  );
}

/**
 * Updates (spec §10.2): what happened in the project (sessions, files changed by sessions, the brain's
 * commits by colleagues, settings changes, routine runs) next to the routines and the workflows that
 * used to live in the Details column.
 */
export function UpdatesTab(props: { project: Project }) {
  const brain = useBrain(props.project.id);
  return (
    <main className="min-h-0 flex-1 overflow-y-auto" aria-label={text.title} data-testid="project-updates">
      <div className={cn(PROJECT_COLUMN, "grid gap-x-12 pt-6 pb-16 @4xl:grid-cols-[minmax(0,1fr)_20rem]")}>
        <div className="min-w-0 @4xl:order-2">
          <RoutinesSection project={props.project} />
          <WorkflowsSection project={props.project} />
          {brain ? (
            <ProjectSection title={text.brain} testId="details-brain">
              <BrainLine projectId={props.project.id} />
            </ProjectSection>
          ) : null}
        </div>
        <div className="mt-10 min-w-0 @4xl:order-1 @4xl:mt-0">
          <Feed project={props.project} />
        </div>
      </div>
    </main>
  );
}

/** The back link above the full routines list inside Updates. */
export function BackToUpdates(props: { project: Project }) {
  return (
    <a href={href({ name: "project-updates", projectId: props.project.id })} className="inline-flex items-center gap-1 text-base font-semibold text-electric-11 underline-offset-4 hover:underline">
      <ChevronLeft className="size-4" aria-hidden="true" />
      {text.routines.back}
    </a>
  );
}
