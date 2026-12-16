import { create } from "zustand";

import { useBackend } from "~/backend/context";
import { useBrainAuthor, useRefreshToday } from "~/backend/queries";
import { BackendError, type TodoLayer } from "~/backend/types";
import { toast } from "~/components/ui/toast";
import { copy } from "~/copy";
import { navigate } from "~/lib/router";

import { useTodayAction } from "../today/today-action";
import { isListStale, teamErrorText } from "./team-errors";

/**
 * Ticking a to-do of the team (fase 6, T1): the row shows the new state at once, with "Ongedaan maken",
 * and only after five seconds does the app ask the server. One store for the whole app, outside any
 * page: opening another page does not stop the wait, and Taken and Vandaag show the same state. Closing
 * the app within the five seconds sends nothing, so the to-do is open again next time.
 */
export const TEAM_TICK_MS = 5_000;

/** `waiting`: still to undo; `sending`: the server has it, the row waits for its answer. */
export type TeamTick = { todoId: string; text: string; done: boolean; state: "waiting" | "sending" };

/**
 * A tick of the team that did not go (A58): the row says why, in its own place, until the user closes it.
 * `askAgent`: the team's filter refused the text, a chat with the agent can change it (A59); `retry`: trying
 * again can help (A62).
 */
export type TeamTickFailure = { todoId: string; text: string; done: boolean; sentence: string; askAgent: boolean; retry: boolean };

type Effects = {
  /** Tells the server; a throw puts the to-do back as it stood. */
  send: () => Promise<void>;
  /** After the server agreed: read the list again before the row lets go of its own state. */
  sent: () => Promise<void> | void;
  /** After the server refused: the row is back as it stood, then this says why. */
  failed: (error: unknown) => Promise<void> | void;
};

const useTickStore = create<{ ticks: Record<string, TeamTick>; failures: Record<string, TeamTickFailure> }>(() => ({ ticks: {}, failures: {} }));
const timers = new Map<string, ReturnType<typeof setTimeout>>();

function put(tick: TeamTick) {
  useTickStore.setState((state) => ({ ticks: { ...state.ticks, [tick.todoId]: tick } }));
}

function fail(failure: TeamTickFailure) {
  useTickStore.setState((state) => ({ failures: { ...state.failures, [failure.todoId]: failure } }));
}

/** Closes the line that says why a tick did not go (A58). */
export function dismissTeamTickFailure(todoId: string) {
  useTickStore.setState((state) => ({ failures: Object.fromEntries(Object.entries(state.failures).filter(([id]) => id !== todoId)) }));
}

/** Codes where the team's filter refused the text: the agent can change the to-do (A59). */
const REFUSED = new Set(["refused_secret", "refused_hidden_characters", "refused_content", "refused"]);

function failureOf(tick: TeamTick, error: unknown): TeamTickFailure {
  const code = error instanceof BackendError ? error.code : null;
  return {
    todoId: tick.todoId,
    text: tick.text,
    done: tick.done,
    sentence: teamErrorText(error, "tick"),
    askAgent: code !== null && REFUSED.has(code),
    retry: code !== null && copy.team.retryable.includes(code),
  };
}

function drop(todoId: string) {
  useTickStore.setState((state) => ({ ticks: Object.fromEntries(Object.entries(state.ticks).filter(([id]) => id !== todoId)) }));
}

async function finish(todoId: string, effects: Effects) {
  timers.delete(todoId);
  const tick = useTickStore.getState().ticks[todoId];
  if (!tick) return;
  put({ ...tick, state: "sending" });
  try {
    await effects.send();
  } catch (error) {
    drop(todoId);
    // The row says why until the user closes it (A58); stale lists are read again by the caller.
    fail(failureOf(tick, error));
    await effects.failed(error);
    return;
  }
  try {
    await effects.sent();
  } finally {
    drop(todoId);
  }
}

/** Starts the five seconds for one to-do; a second click while it waits does nothing (the row offers undo instead). */
export function startTeamTick(input: { todoId: string; text: string; done: boolean }, effects: Effects): void {
  if (useTickStore.getState().ticks[input.todoId]) return;
  dismissTeamTickFailure(input.todoId);
  put({ ...input, state: "waiting" });
  timers.set(
    input.todoId,
    setTimeout(() => void finish(input.todoId, effects), TEAM_TICK_MS),
  );
}

/** "Ongedaan maken": within the five seconds nothing was sent, and nothing will be. False once it is sending. */
export function undoTeamTick(todoId: string): boolean {
  const timer = timers.get(todoId);
  if (timer === undefined) return false;
  clearTimeout(timer);
  timers.delete(todoId);
  drop(todoId);
  return true;
}

export function teamTicks(): Readonly<Record<string, TeamTick>> {
  return useTickStore.getState().ticks;
}

export function teamTickFailures(): Readonly<Record<string, TeamTickFailure>> {
  return useTickStore.getState().failures;
}

/**
 * The one way to tick a to-do, from every place that can (Taken, Klaar vandaag, Start hier, the focus
 * line; A2). It chooses by the to-do's group: an own to-do goes at once; one of the team, or one whose
 * group is not known (`null`: a to-do the overview does not hold), waits five seconds. A click while it
 * waits is the way back. What the closure holds (the backend, the query client) outlives the page.
 * `onLeave` runs right before the row can leave the list: at once for an own to-do, for one of the team
 * the moment it is sent. `act` and `busy` are the card's one action (`useTodayAction`), shared with it.
 */
export function useTick() {
  const backend = useBackend();
  const refresh = useRefreshToday();
  const ticks = useTickStore((state) => state.ticks);
  const failures = useTickStore((state) => state.failures);
  const author = useBrainAuthor();
  const { busy, act } = useTodayAction();
  const toastFor = (done: boolean) => (done ? copy.today.doneToast : copy.ui2.home.tasks.reopened);
  // Once it went, the toast says the team knows it now (A64).
  const toastForTeam = (done: boolean) => (done ? copy.team.tick.doneForTeam : copy.team.tick.reopenedForTeam);

  const tick = (todo: { todoId: string; text: string; layer: TodoLayer | null }, done: boolean, onLeave?: () => void): void => {
    if (useTickStore.getState().ticks[todo.todoId]) {
      undoTeamTick(todo.todoId);
      return;
    }
    if (todo.layer === "own") {
      onLeave?.();
      void act(() => backend.today.setDone(todo.todoId, done), toastFor(done));
      return;
    }
    // Without a name the team would refuse it: ask for the name before the five seconds start (A37).
    if (author.data !== undefined && author.data.author === null) {
      toast(copy.team.authorFirst, { action: { label: copy.team.authorAction, onClick: () => navigate({ name: "settings", group: "breinen" }) } });
      return;
    }
    startTeamTick(
      { todoId: todo.todoId, text: todo.text, done },
      {
        send: () => {
          onLeave?.();
          return backend.today.setDone(todo.todoId, done);
        },
        sent: async () => {
          toast(toastForTeam(done));
          await refresh();
        },
        // The row says why (A58); only a list that changed is read again.
        failed: async (error) => {
          if (isListStale(error)) await refresh();
        },
      },
    );
  };
  return { ticks, failures, busy, act, tick, undo: undoTeamTick, dismiss: dismissTeamTickFailure };
}
