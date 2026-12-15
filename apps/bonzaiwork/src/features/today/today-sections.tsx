import { useEffect, useState } from "react";
import { Flag, Hourglass, ListChecks, MoonStar, Plus } from "lucide-react";

import { useBackend } from "~/backend/context";
import { projectHasKey, startModel, usePersonalBrain, useProjects, useRefreshToday, useStatus } from "~/backend/queries";
import type { CleanupCandidate, DayClose, DayPlan, DoneEntry, Focus, Project, SentEntry, StartHere, TodayChatStart, Todo, TodayView, TodoLayer } from "~/backend/types";
import { ProjectIcon } from "~/components/project-icon";
import { Button } from "~/components/ui/button";
import { Callout } from "~/components/ui/callout";
import { Disclosure } from "~/components/ui/disclosure";
import { CONTROL_LG, Field, Input } from "~/components/ui/field";
import { Kbd } from "~/components/ui/misc";
import { Dialog } from "~/components/ui/overlay";
import { Select } from "~/components/ui/select";
import { toast } from "~/components/ui/toast";
import { copy } from "~/copy";
import { cardKeys } from "~/lib/card-keys";
import { cn } from "~/lib/cn";
import { errorText } from "~/lib/errors";
import { formatTime } from "~/lib/format";
import { href, navigate } from "~/lib/router";

import { sendFirstMessage } from "../chat/first-message";
import { SectionHeading } from "../home/attention-section";
import { type TeamTick, useTeamTick } from "../tasks/team-tick";
import { FOCUS_BLOCK_MINUTES, focusMinutes, formatDay, ownLists, startProject } from "./model";

/**
 * The personal agent's own sections (docs/bonzaiwork/persoonlijke-agent-plan.md §4), on Voor jou and
 * Taken: "Start hier" (the one to-do the agent picked, T4), the line that says what you were doing,
 * the day plan to approve, closing the day. The to-do buckets live on Taken (features/tasks); the
 * world's cards in "Wacht op jou" (world-cards.tsx).
 */
const PERSONAL = "personal";
/** Cards on Voor jou and Taken are 16px round (spec §10.3); Callout draws 24px, so this one wins. */
const CARD = "group/card focus:outline-solid focus:outline-2 focus:outline-offset-2 focus:outline-ring";

/** Starts the chat the server wrote for a to-do or a clean-up, in that project, on its model. */
function useStartChat() {
  const backend = useBackend();
  const status = useStatus();
  const projects = useProjects();
  return async (start: TodayChatStart): Promise<{ project: Project; chatId: string } | null> => {
    const project = startProject(start, projects.data ?? []);
    const model = start.model ?? startModel(status.data, project);
    if (!project || !model || !projectHasKey(status.data, project)) {
      toast(copy.today.noKey, { tone: "error" });
      return null;
    }
    const chat = await backend.chats.create(project.id, { model, title: start.title });
    // The chat is the person's object (P11): it opens with the first step already asked for.
    sendFirstMessage(backend, chat, { text: start.prompt, model, agent: null, attachments: [], command: null, skills: [] });
    return { project, chatId: chat.id };
  };
}

/** One busy flag; a failure is a toast in the server's own sentence. */
export function useTodayAction() {
  const refresh = useRefreshToday();
  const [busy, setBusy] = useState(false);
  const act = async (task: () => Promise<unknown>, done?: string) => {
    if (busy) return;
    setBusy(true);
    try {
      await task();
      if (done) toast(done);
      await refresh();
    } catch (failure) {
      toast(errorText(failure), { tone: "error" });
    } finally {
      setBusy(false);
    }
  };
  return { busy, act };
}

/**
 * The project a to-do belongs to (`projectId`), else Mijn agent; the same for an own to-do and one of
 * the team. `inherit` takes the surrounding colour (a quiet second line).
 */
export function BrainName(props: { todo: Todo; projects: ReadonlyMap<string, Project>; tone?: "inherit" }) {
  const { projectId } = props.todo;
  const project = projectId === null ? undefined : props.projects.get(projectId);
  return (
    <span className={props.tone === "inherit" ? undefined : "text-foreground"}>
      {project ? <ProjectIcon icon={project.icon} color={project.color} size="sm" className="me-1.5 inline-flex size-4 align-[-3px] [&_svg]:size-2.5" /> : null}
      {project?.name ?? (projectId === null ? copy.today.add.personalBrain : props.todo.brainName)}
    </span>
  );
}

/**
 * "Klaar" on a card for one to-do (Start hier, the focus line): an own to-do goes at once, one of the
 * team waits five seconds with the way back (T1), in the store Taken uses too.
 */
function useDone(todo: { todoId: string; text: string; layer: TodoLayer }) {
  const backend = useBackend();
  const { busy, act } = useTodayAction();
  const team = useTeamTick();
  const tick = team.ticks[todo.todoId] ?? null;
  const done = () => {
    if (todo.layer === "shared") team.tick({ todoId: todo.todoId, text: todo.text }, true);
    else void act(() => backend.today.setDone(todo.todoId, true), copy.today.doneToast);
  };
  return { busy, act, tick, done, undo: () => team.undo(todo.todoId) };
}

/** In place of "Klaar" while a to-do of the team waits: what happens, and "Ongedaan maken" (P8). */
function TickLine(props: { tick: TeamTick; onUndo: () => void }) {
  const { tick } = props;
  return (
    <span className="inline-flex items-center gap-2 text-sm text-muted-foreground" data-testid="team-tick-state">
      <span role="status">{tick.state === "sending" ? copy.team.tick.sending : tick.done ? copy.team.tick.waitingDone : copy.team.tick.waitingOpen}</span>
      {tick.state === "waiting" ? (
        <Button variant="secondary" size="sm" onClick={props.onUndo} aria-label={copy.team.tick.undoLabel(tick.text)} data-testid="team-tick-undo">
          {copy.team.tick.undo}
        </Button>
      ) : null}
    </span>
  );
}

// ---------------------------------------------------------------------------
// "Je was bezig met …": the way back after a distraction
// ---------------------------------------------------------------------------

export function FocusLine(props: { focus: Focus; projects: ReadonlyMap<string, Project>; /** The to-do of the focus, when the list still has it: its group decides how "Klaar" goes. */ todo?: Todo | null }) {
  const backend = useBackend();
  const { focus } = props;
  const { busy, act, tick, done, undo } = useDone({ todoId: focus.todoId ?? "", text: focus.title, layer: props.todo?.layer ?? "own" });
  const project = focus.brainId ? props.projects.get(focus.brainId) : undefined;
  // How long already: time is hard to feel, so the line shows it and says when a block is over.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 20_000);
    return () => window.clearInterval(timer);
  }, []);
  const minutes = focusMinutes(focus.startedAt, now);
  const over = minutes >= FOCUS_BLOCK_MINUTES;
  return (
    <div className="flex min-h-12 flex-wrap items-center gap-x-3 gap-y-1 rounded-shell bg-surface-soft px-4 py-2 text-base" data-testid="today-focus">
      {project ? <ProjectIcon icon={project.icon} color={project.color} size="sm" /> : null}
      <span className="min-w-0 flex-1 truncate font-medium text-foreground">{copy.today.focus(focus.title)}</span>
      <span className={cn("shrink-0 text-sm tabular-nums", over ? "font-medium text-warning-foreground" : "text-muted-foreground")} data-testid="today-focus-time">
        {over ? `${copy.today.focusMinutes(minutes)} · ${copy.today.focusBreak}` : copy.today.focusMinutes(minutes)}
      </span>
      {project && focus.chatId ? (
        <a href={href({ name: "project", projectId: project.id, chatId: focus.chatId })} className="font-medium text-foreground underline underline-offset-2">
          {copy.attention.openChat}
        </a>
      ) : null}
      {focus.todoId && tick ? (
        <TickLine tick={tick} onUndo={undo} />
      ) : focus.todoId ? (
        <Button variant="secondary" size="sm" disabled={busy} onClick={done}>
          {copy.today.done}
        </Button>
      ) : null}
      <Button variant="ghost" size="sm" disabled={busy} onClick={() => void act(() => backend.today.stopFocus(), copy.today.focusStopped)}>
        {copy.today.focusStop}
      </Button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Start hier (T4)
// ---------------------------------------------------------------------------

export function AddTodoDialog(props: { open: boolean; onOpenChange: (open: boolean) => void; projects: ReadonlyMap<string, Project> }) {
  const backend = useBackend();
  const personal = usePersonalBrain();
  const refresh = useRefreshToday();
  const [text, setText] = useState("");
  const [brainId, setBrainId] = useState(PERSONAL);
  const [due, setDue] = useState("");
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  // Always the own list (fase 6): Mijn agent, or a project's own list in its werkmap; never the team's.
  const items = [{ value: PERSONAL, label: copy.today.add.personalBrain }, ...ownLists(props.projects, personal).map((project) => ({ value: project.id, label: project.name }))];

  const save = async () => {
    setTried(true);
    if (!text.trim()) return;
    setBusy(true);
    setFailure(null);
    try {
      await backend.today.addTodo({ text: text.trim(), projectId: brainId === PERSONAL ? null : brainId, due: due || null });
      toast(copy.today.added);
      setText("");
      setDue("");
      setTried(false);
      props.onOpenChange(false);
      await refresh();
    } catch (error) {
      setFailure(errorText(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={props.open}
      onOpenChange={props.onOpenChange}
      title={copy.today.addTodo}
      footer={
        <>
          <Button variant="outline" size="lg" onClick={() => props.onOpenChange(false)} disabled={busy}>
            {copy.common.cancel}
          </Button>
          <Button variant="primary" size="lg" onClick={() => void save()} disabled={busy} data-testid="today-add-save">
            {copy.today.add.save}
          </Button>
        </>
      }
    >
      <form
        className="flex flex-col gap-5"
        onSubmit={(event) => {
          event.preventDefault();
          void save();
        }}
      >
        <Field size="lg" label={copy.today.add.what} error={failure ?? (tried && !text.trim() ? copy.today.add.required : null)}>
          {(id, describedBy) => <Input size="lg" id={id} aria-describedby={describedBy} value={text} onChange={(event) => setText(event.target.value)} autoFocus data-testid="today-add-text" />}
        </Field>
        <Field size="lg" label={copy.today.add.brain}>
          {(id) => <Select id={id} label={copy.today.add.brain} value={brainId} onValueChange={(value) => setBrainId(value ?? PERSONAL)} items={items} className={cn(CONTROL_LG, "h-12 rounded-lg pointer-coarse:h-12")} />}
        </Field>
        <Field size="lg" label={copy.today.add.date} optional>
          {(id) => <Input size="lg" id={id} type="date" value={due} onChange={(event) => setDue(event.target.value)} />}
        </Field>
      </form>
    </Dialog>
  );
}

/**
 * The day plan. In the side column it stands open (the blocks are short and the answer, S3); in
 * one column it is a single row until opened, so it never pushes "Voor jou" down.
 */
export function PlanSection(props: { plan: DayPlan; open: boolean }) {
  const backend = useBackend();
  const { busy, act } = useTodayAction();
  const { plan } = props;
  if (!plan.blocks.length) return null;
  return (
    <Disclosure
      key={`${plan.approved}-${props.open}`}
      label={copy.today.plan.title(plan.blocks.length)}
      trailing={plan.approved ? undefined : copy.today.plan.waiting}
      defaultOpen={props.open}
      testId="today-plan"
      panelClassName="ps-6 pt-1"
    >
      <ul>
        {plan.blocks.map((block) => (
          <li key={`${block.start}-${block.label}`} className="flex min-h-8 items-baseline gap-3 text-sm">
            <span className="w-[5.5rem] shrink-0 font-mono text-xs text-muted-foreground">{copy.today.plan.block(block.start, block.end)}</span>
            <span className="min-w-0 truncate text-foreground">{block.label}</span>
          </li>
        ))}
      </ul>
      {plan.approved ? null : (
        <div className="mt-2 flex gap-2">
          <Button variant="secondary" size="sm" disabled={busy} onClick={() => void act(() => backend.today.decidePlan("approve"), copy.today.plan.approved)}>
            {copy.today.plan.approve}
          </Button>
          <Button variant="ghost" size="sm" disabled={busy} onClick={() => void act(() => backend.today.decidePlan("drop"), copy.today.plan.dropped)}>
            {copy.today.plan.drop}
          </Button>
        </div>
      )}
    </Disclosure>
  );
}

export function CleanupRow(props: { candidate: CleanupCandidate }) {
  const backend = useBackend();
  const startChat = useStartChat();
  const { busy, act } = useTodayAction();
  const { candidate } = props;
  const start = () =>
    void act(async () => {
      const started = await startChat(await backend.today.cleanup(candidate.brainId));
      if (started) navigate({ name: "project", projectId: started.project.id, chatId: started.chatId });
    });
  return (
    <div className="flex min-h-10 items-center gap-x-3 text-sm text-muted-foreground" data-testid="today-cleanup">
      <ListChecks className="size-4 shrink-0" aria-hidden="true" />
      <span className="min-w-0 flex-1">{copy.today.cleanup.line(candidate.lines, candidate.brainName)}</span>
      <Button variant="quiet" size="sm" disabled={busy} onClick={start}>
        {copy.today.cleanup.start}
      </Button>
    </div>
  );
}

function StartCard(props: { start: StartHere; projects: ReadonlyMap<string, Project>; isFocal: boolean }) {
  const backend = useBackend();
  const startChat = useStartChat();
  const { todo } = props.start;

  const begin = () =>
    void act(async () => {
      const { chat } = await backend.today.focus(todo.id, null);
      const started = await startChat(chat);
      if (!started) return;
      await backend.today.focus(todo.id, started.chatId);
      toast(copy.today.started);
      navigate({ name: "project", projectId: started.project.id, chatId: started.chatId });
    });
  const { busy, act, tick, done, undo } = useDone({ todoId: todo.id, text: todo.text, layer: todo.layer });
  const skip = props.start.skipsLeft > 0 && !tick ? () => void act(() => backend.today.skip(todo.id)) : undefined;

  return (
    <Callout
      radius="shell"
      className={CARD}
      tabIndex={0}
      onKeyDown={cardKeys({ enter: begin, escape: skip })}
      keyShortcuts={skip ? "Enter Escape" : "Enter"}
      testId="today-start"
      label={copy.today.startHere}
      icon={todo.dueKind === "waiting" ? <Hourglass /> : <Flag />}
      title={todo.text}
      state={
        <>
          <BrainName todo={todo} projects={props.projects} /> · {props.start.why ?? copy.today.reasons[props.start.reason]}
          {todo.due ? <span className="whitespace-nowrap"> · {todo.dueKind === "waiting" ? copy.today.waitingUntil(formatDay(todo.due)) : copy.today.due(formatDay(todo.due))}</span> : null}
          {props.start.firstStep ? <span className="mt-1 block text-foreground">{copy.today.firstStep(props.start.firstStep)}</span> : null}
        </>
      }
      actions={
        <>
          <Button variant={props.isFocal ? "primary" : "secondary"} disabled={busy} onClick={begin} data-testid="today-start-button">
            {copy.today.start}
            <Kbd>⏎</Kbd>
          </Button>
          {tick ? (
            <TickLine tick={tick} onUndo={undo} />
          ) : (
            <Button variant="secondary" disabled={busy} onClick={done}>
              {copy.today.done}
            </Button>
          )}
          {skip ? (
            <Button variant="ghost" disabled={busy} onClick={skip} data-testid="today-skip">
              {copy.today.notNow}
              <Kbd>esc</Kbd>
            </Button>
          ) : null}
        </>
      }
    />
  );
}

/**
 * "Start hier": one to-do, why, the first step. `isFocal` is false when a decision card in
 * "Voor jou" is the focal element (an agent stands still: that goes first, P7).
 */
export function StartSection(props: {
  view: TodayView;
  projects: ReadonlyMap<string, Project>;
  isFocal: boolean;
  /** Off on Taken, where "Taak toevoegen" stands in the page header. */
  showAdd?: boolean;
  /** Off on Taken, where the buckets below carry their own counts. */
  showCount?: boolean;
}) {
  const [adding, setAdding] = useState(false);
  const { view } = props;
  return (
    <section aria-labelledby="home-start" data-testid="home-start">
      <SectionHeading
        id="home-start"
        title={copy.today.startHere}
        count={props.showCount === false ? undefined : view.counts.mine || undefined}
        trailing={
          <>
            {view.done.length ? (
              <span className="text-xs text-muted-foreground" title={view.done.map((entry) => entry.text).join("\n")} data-testid="today-done-count">
                {copy.today.doneToday(view.done.length)}
              </span>
            ) : null}
            {view.counts.inbox ? <span className="text-xs text-muted-foreground">{copy.today.parked(view.counts.inbox)}</span> : null}
            {props.showAdd === false ? null : (
              <Button variant="quiet" size="sm" onClick={() => setAdding(true)} data-testid="today-add">
                <Plus />
                {copy.today.addTodo}
              </Button>
            )}
          </>
        }
      />
      <div className="flex flex-col gap-2">
        {view.start ? (
          <StartCard key={view.start.todo.id} start={view.start} projects={props.projects} isFocal={props.isFocal} />
        ) : (
          // One line, no explanation (C6, P1); "Taak toevoegen" stands in the heading.
          <p className="text-base text-muted-foreground">{copy.today.nothingOpen}</p>
        )}
      </div>
      {props.showAdd === false ? null : <AddTodoDialog open={adding} onOpenChange={setAdding} projects={props.projects} />}
    </section>
  );
}

// ---------------------------------------------------------------------------
// Dag afsluiten, and what was sent today
// ---------------------------------------------------------------------------

/** "Dag afsluiten" only when there is something to close: a to-do ticked today, or one that moves to tomorrow. */
export function dayCloseShown(close: DayClose | null, done: readonly DoneEntry[]): close is DayClose {
  return close !== null && (done.length > 0 || close.open.length > 0 || close.candidates.length > 0);
}

/**
 * "Dag afsluiten", from an hour before the end of the working day: what got done, what moves to
 * tomorrow, and the one to-do tomorrow starts with. Closing ends the focus; nothing is deleted.
 */
export function DayCloseCard(props: { close: DayClose; done: readonly DoneEntry[]; /** False when another element is the page's one filled primary (P7). */ isFocal: boolean }) {
  const backend = useBackend();
  const { busy, act } = useTodayAction();
  const { close } = props;
  // The pick only holds while that to-do is still a candidate (ticked off, it is not tomorrow's start).
  const [picked, setPicked] = useState<string | null>(null);
  const chosen = picked !== null && close.candidates.some((todo) => todo.id === picked) ? picked : (close.candidates[0]?.id ?? null);
  const finish = () => void act(() => backend.today.closeDay(chosen), copy.today.close.closed);
  return (
    <Callout
      radius="shell"
      className={CARD}
      tabIndex={0}
      onKeyDown={cardKeys({ enter: finish })}
      keyShortcuts="Enter"
      testId="today-close"
      label={copy.today.close.title}
      icon={<MoonStar />}
      title={copy.today.close.title}
      state={`${copy.today.close.done(props.done.length)} · ${copy.today.close.carries(close.open.length)}`}
      actions={
        <Button variant={props.isFocal ? "primary" : "secondary"} disabled={busy} onClick={finish} data-testid="today-close-button">
          {copy.today.close.button}
          <Kbd>⏎</Kbd>
        </Button>
      }
    >
      {close.candidates.length ? (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
          <span className="text-muted-foreground">{copy.today.close.tomorrow}</span>
          <Select label={copy.today.close.tomorrow} value={chosen} onValueChange={setPicked} items={close.candidates.map((todo) => ({ value: todo.id, label: todo.text }))} />
        </div>
      ) : null}
    </Callout>
  );
}

/** What left the laptop today through a card: one row until opened (P3). */
export function SentToday(props: { sent: readonly SentEntry[] }) {
  if (!props.sent.length) return null;
  return (
    <Disclosure label={copy.today.sentToday(props.sent.length)} testId="today-sent" panelClassName="ps-6 pt-1">
      <ul>
        {props.sent.map((entry) => (
          <li key={`${entry.key}-${entry.at}`} className="flex min-h-8 items-baseline gap-3 text-sm">
            <span className="w-12 shrink-0 font-mono text-xs text-muted-foreground">{formatTime(entry.at)}</span>
            <span className="flex min-w-0 flex-col">
              <span className="truncate text-foreground">{entry.title}</span>
              <span className="truncate text-xs text-muted-foreground">{copy.today.sentTo(copy.today.message[entry.via], entry.to)}</span>
            </span>
          </li>
        ))}
      </ul>
    </Disclosure>
  );
}
