import { useCallback, useState } from "react";

import { readLocalJson, writeLocalJson } from "~/lib/storage";

/**
 * The decisions made in a session, kept on this device (ui-v3 V3-9): the engine keeps no record a card could be
 * rebuilt from (an answered question is a hidden step, a denial only an error on its step). A denial offers "Review
 * again" and an answer "Update"; both go on as a follow-up message. Kept per session, in the exchange they belong to.
 */
export type DecisionRecord =
  | { id: string; kind: "denied"; exchange: string; label: string; at: number }
  | { id: string; kind: "answered"; exchange: string; question: string; answer: string; at: number };

/** The decisions a session keeps; older ones are dropped first. */
const KEEP = 40;

const keyOf = (chatId: string) => `bonzaiwork.decisions.${chatId}`;

const isText = (value: unknown): value is string => typeof value === "string";

function isRecord(value: unknown): value is DecisionRecord {
  if (typeof value !== "object" || value === null) return false;
  const id = Reflect.get(value, "id");
  const exchange = Reflect.get(value, "exchange");
  const at = Reflect.get(value, "at");
  if (!isText(id) || !isText(exchange) || typeof at !== "number") return false;
  const kind = Reflect.get(value, "kind");
  if (kind === "denied") return isText(Reflect.get(value, "label"));
  if (kind === "answered") return isText(Reflect.get(value, "question")) && isText(Reflect.get(value, "answer"));
  return false;
}

function read(chatId: string): DecisionRecord[] {
  const stored = readLocalJson(keyOf(chatId));
  return Array.isArray(stored) ? stored.filter(isRecord) : [];
}

/** The session's decisions, and a way to add one: it is kept at once, also for the next time the session opens. */
export function useDecisionLog(chatId: string) {
  const [state, setState] = useState<{ chatId: string; records: DecisionRecord[] }>(() => ({ chatId, records: read(chatId) }));
  const records = state.chatId === chatId ? state.records : read(chatId);
  const add = useCallback(
    (record: DecisionRecord) => {
      const next = [...read(chatId), record].slice(-KEEP);
      writeLocalJson(keyOf(chatId), next);
      setState({ chatId, records: next });
    },
    [chatId],
  );
  return { records, add };
}
