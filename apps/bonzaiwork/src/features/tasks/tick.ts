import { useEffect } from "react";
import { create } from "zustand";

import { useBackend } from "~/backend/context";
import { useRefreshToday } from "~/backend/queries";
import { BackendError, type TodoLayer } from "~/backend/types";
import { reportFailure } from "~/components/ui/failure";
import { toast } from "~/components/ui/toast";
import { copy } from "~/copy";

import type { useTodayAction } from "../today/today-action";
import { isListStale, isRetryable, isTextRefusal, isTodoChanged, tickFailureText, useAuthorMissing } from "./team-errors";

/**
 * Ticking a to-do (`useTick`, any to-do) and the wait of a to-do of the team (fase 6, T1): the row shows the new state at once, with "Ongedaan maken",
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
export type TeamTickFailure = { todoId: string; text: string; done: boolean; sentence: string; askAgent: boolean; retry: boolean; code: string | null };

type Effects = {
  /** Tells the server; a throw puts the to-do back as it stood. */
  send: () => Promise<void>;
  /** After the server agreed: read the list again before the row lets go of its own state. */
  sent: () => Promise<void> | void;
  /** After the server refused: the row is back as it stood, then this says why. */
  failed: (error: unknown) => Promise<void> | void;
};

/** The ticks that wait or are being sent, and the ones that did not go: one store for the whole app. */
export const useTickStore = create<{ ticks: Record<string, TeamTick>; failures: Record<string, TeamTickFailure> }>(() => ({ ticks: {}, failures: {} }));
const timers = new Map<string, ReturnType<typeof setTimeout>>();
/** How many rows on screen can say why a tick of this to-do did not go (Taken, Klaar, Start hier, the focus line). */
const rows = new Map<string, number>();

/**
 * Why a tick of this to-do did not go, for the row that shows it (A58). While the row is on screen it counts as a
 * place that can say it; a failure without such a place becomes a toast (see `finish`).
 */
export function useTickFailure(todoId: string): TeamTickFailure | null {
  useEffect(() => {
    rows.set(todoId, (rows.get(todoId) ?? 0) + 1);
    return () => {
      const left = (rows.get(todoId) ?? 1) - 1;
      if (left > 0) rows.set(todoId, left);
      else rows.delete(todoId);
    };
  }, [todoId]);
  return useTickStore((state) => state.failures[todoId] ?? null);
}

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

function failureOf(tick: TeamTick, error: unknown): TeamTickFailure {
  return {
    todoId: tick.todoId,
    text: tick.text,
    done: tick.done,
    // In the row the to-do stands beside it; a changed one is named, as the list now has it differently.
    sentence: tickFailureText(error, tick.done, isTodoChanged(error) ? tick.text : null),
    askAgent: isTextRefusal(error),
    retry: isRetryable(error),
    code: error instanceof BackendError ? error.code : null,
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
    const failure = failureOf(tick, error);
    // The row says why until the user closes it (A58). Never silent: when no row can say it, because the to-do has
    // another id once the list is read again (`todo_changed`, `todo_not_found`) or the user is on another page
    // now, a toast says it. Stale lists are read again by the caller.
    if (isListStale(error) || !rows.has(todoId)) {
      // No row shows a wait with "Ongedaan maken" here, so trying again from the toast sends at once (K3); the toast
      // names the to-do and the way the user went, so the click sends what it says (K4).
      const again = () => startTeamTick({ todoId: tick.todoId, text: tick.text, done: tick.done }, effects, { wait: false });
      reportFailure(tickFailureText(error, tick.done, tick.text), { action: failure.retry ? { label: copy.team.retry, onClick: again } : undefined });
    } else {
      fail(failure);
    }
    await effects.failed(error);
    return;
  }
  try {
    await effects.sent();
  } finally {
    drop(todoId);
  }
}

/**
 * Starts the five seconds for one to-do; a second click while it waits does nothing (the row offers undo instead).
 * `wait: false` sends at once: trying again from a toast, where no row offers undo (K3).
 */
export function startTeamTick(input: { todoId: string; text: string; done: boolean }, effects: Effects, options: { wait: boolean } = { wait: true }): void {
  if (useTickStore.getState().ticks[input.todoId]) return;
  dismissTeamTickFailure(input.todoId);
  put({ ...input, state: "waiting" });
  if (!options.wait) {
    void finish(input.todoId, effects);
    return;
  }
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

/**
 * The one way to tick a to-do, from every place that can (Taken, Klaar vandaag, Start hier, the focus
 * line; A2). It chooses by the to-do's group: an own to-do goes at once; one of the team, or one whose
 * group is not known (`null`: a to-do the overview does not hold), waits five seconds. A click while it
 * waits is the way back. What the closure holds (the backend, the query client) outlives the page.
 * `onLeave` runs right before the row can leave the list: at once for an own to-do, for one of the team
 * the moment it is sent. `action` is the one action of the place that ticks (`useTodayAction`): an own to-do goes
 * through it, so its busy flag covers the tick too.
 */
export function useTick(action: ReturnType<typeof useTodayAction>) {
  const backend = useBackend();
  const refresh = useRefreshToday();
  const ticks = useTickStore((state) => state.ticks);
  const author = useAuthorMissing();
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
      void action.act(() => backend.today.setDone(todo.todoId, done), toastFor(done));
      return;
    }
    // Without a name the team would refuse it: ask for the name before the five seconds start (A37).
    if (author.missing) {
      reportFailure(copy.team.authorFirst, { action: { label: copy.team.authorAction, onClick: author.fillIn }, blocked: true });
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
  return { ticks, tick, undo: undoTeamTick, dismiss: dismissTeamTickFailure };
}
