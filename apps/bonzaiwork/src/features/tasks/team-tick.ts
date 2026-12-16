import { useState } from "react";
import { create } from "zustand";

import { useBackend } from "~/backend/context";
import { useRefreshToday } from "~/backend/queries";
import type { TodoLayer } from "~/backend/types";
import { toast } from "~/components/ui/toast";
import { copy } from "~/copy";
import { errorText } from "~/lib/errors";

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

type Effects = {
  /** Tells the server; a throw puts the to-do back as it stood. */
  send: () => Promise<void>;
  /** After the server agreed: read the list again before the row lets go of its own state. */
  sent: () => Promise<void> | void;
  /** After the server refused: the row is back as it stood, then this says why. */
  failed: (error: unknown) => Promise<void> | void;
};

const useTickStore = create<{ ticks: Record<string, TeamTick> }>(() => ({ ticks: {} }));
const timers = new Map<string, ReturnType<typeof setTimeout>>();

function put(tick: TeamTick) {
  useTickStore.setState((state) => ({ ticks: { ...state.ticks, [tick.todoId]: tick } }));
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

/**
 * The one way to tick a to-do, from every place that can (Taken, Klaar vandaag, Start hier, the focus
 * line; A2). It chooses by the to-do's group: an own to-do goes at once; one of the team, or one whose
 * group is not known (`null`: a to-do the overview does not hold), waits five seconds. A click while it
 * waits is the way back. What the closure holds (the backend, the query client) outlives the page.
 */
export function useTeamTick() {
  const backend = useBackend();
  const refresh = useRefreshToday();
  const ticks = useTickStore((state) => state.ticks);
  const [busy, setBusy] = useState(false);
  const toastFor = (done: boolean) => (done ? copy.today.doneToast : copy.ui2.home.tasks.reopened);

  const own = async (todoId: string, done: boolean) => {
    if (busy) return;
    setBusy(true);
    try {
      await backend.today.setDone(todoId, done);
      toast(toastFor(done));
      await refresh();
    } catch (failure) {
      toast(errorText(failure), { tone: "error" });
    } finally {
      setBusy(false);
    }
  };

  const tick = (todo: { todoId: string; text: string; layer: TodoLayer | null }, done: boolean): void => {
    if (useTickStore.getState().ticks[todo.todoId]) {
      undoTeamTick(todo.todoId);
      return;
    }
    if (todo.layer === "own") {
      void own(todo.todoId, done);
      return;
    }
    startTeamTick(
      { todoId: todo.todoId, text: todo.text, done },
      {
        send: () => backend.today.setDone(todo.todoId, done),
        sent: async () => {
          toast(toastFor(done));
          await refresh();
        },
        failed: async (error) => {
          toast(teamErrorText(error), { tone: "error" });
          if (isListStale(error)) await refresh();
        },
      },
    );
  };
  return { ticks, busy, tick, undo: undoTeamTick };
}
