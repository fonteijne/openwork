import { describe, expect, it } from "vitest";

import type { Message, MessagePart } from "~/backend/types";
import { copy } from "~/copy";

import { turnSentence } from "./announce";

const message = (role: Message["role"], parts: MessagePart[]): Message => ({ id: `${role}-${parts.length}`, chatId: "c", role, createdAt: 1, completedAt: 2, parts, model: null, tokens: null, error: null });

describe("wat de chat zegt aan wie niet kijkt (schermenmaker 219, 227)", () => {
  it("telt dezelfde stappen als de beurt laat zien: denken telt mee, een stap die niets zichtbaars doet niet", () => {
    const messages = [
      message("user", [{ type: "text", id: "q", text: "Vraag" }]),
      message("assistant", [
        { type: "reasoning", id: "r", text: "Even nadenken", startedAt: 1, endedAt: 2 },
        { type: "tool", id: "t1", tool: "read", status: "completed", input: { filePath: "notitie.md" }, output: null, error: null, startedAt: 1, endedAt: 2, childChatId: null },
        { type: "tool", id: "t2", tool: "todowrite", status: "completed", input: {}, output: null, error: null, startedAt: 1, endedAt: 2, childChatId: null },
        { type: "text", id: "a", text: "Antwoord" },
      ]),
    ];
    expect(turnSentence({ status: "idle", decision: false }, messages)).toBe(copy.chat.announce.done(2));
  });
});
