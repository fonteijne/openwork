import { create } from "zustand";

import { useBackend } from "~/backend/context";
import { useRefreshToday } from "~/backend/queries";
import { toast } from "~/components/ui/toast";
import { copy } from "~/copy";

import { isTodoChanged, teamErrorText } from "./team-errors";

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

export function useTeamTicks(): Readonly<Record<string, TeamTick>> {
  return useTickStore((state) => state.ticks);
}

/**
 * The hook Taken and Vandaag share: the ticks that wait, and `tick` with the backend and the sentences.
 * What the closure holds (the backend, the query client) outlives the page that started it.
 */
export function useTeamTick() {
  const backend = useBackend();
  const refresh = useRefreshToday();
  const ticks = useTeamTicks();
  const tick = (todo: { todoId: string; text: string }, done: boolean) =>
    startTeamTick(
      { ...todo, done },
      {
        send: () => backend.today.setDone(todo.todoId, done),
        sent: async () => {
          toast(done ? copy.today.doneToast : copy.ui2.home.tasks.reopened);
          await refresh();
        },
        failed: async (error) => {
          toast(teamErrorText(error), { tone: "error" });
          if (isTodoChanged(error)) await refresh();
        },
      },
    );
  return { ticks, tick, undo: undoTeamTick };
}
