import { create } from "zustand";

import type { ComposerSubmit } from "./composer";

/** A message typed while the agent worked: it waits for the run to end, or is sent now to steer it. */
export type QueuedMessage = { id: string; input: ComposerSubmit };

type QueueState = {
  /** Per session, oldest first. In memory: a queue lives as long as the app runs. */
  bySession: Record<string, readonly QueuedMessage[]>;
  add(chatId: string, input: ComposerSubmit): void;
  remove(chatId: string, id: string): void;
};

let next = 0;

/** The queue of each session (design-system/components/QueueTray): kept across tabs, so switching does not lose it. */
export const useQueue = create<QueueState>((set) => ({
  bySession: {},
  add: (chatId, input) =>
    set((state) => {
      next += 1;
      return { bySession: { ...state.bySession, [chatId]: [...(state.bySession[chatId] ?? []), { id: `q${next}`, input }] } };
    }),
  remove: (chatId, id) =>
    set((state) => ({ bySession: { ...state.bySession, [chatId]: (state.bySession[chatId] ?? []).filter((item) => item.id !== id) } })),
}));

const NONE: readonly QueuedMessage[] = [];

export function useSessionQueue(chatId: string): readonly QueuedMessage[] {
  return useQueue((state) => state.bySession[chatId] ?? NONE);
}
