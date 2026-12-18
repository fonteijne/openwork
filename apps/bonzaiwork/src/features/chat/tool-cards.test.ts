import { describe, expect, it } from "vitest";

import type { Message, ToolPart } from "~/backend/types";

import { diffLines, editOf, latestPlan } from "./tool-cards";

const tool = (name: string, input: Record<string, unknown>, status: ToolPart["status"] = "completed"): ToolPart => ({
  type: "tool",
  id: `${name}-${JSON.stringify(input).length}`,
  tool: name,
  status,
  input,
  output: null,
  error: null,
  startedAt: 1_000,
  endedAt: 2_000,
  childChatId: null,
});

const message = (parts: Message["parts"]): Message => ({ id: "m", chatId: "c", role: "assistant", createdAt: 1_000, completedAt: 3_000, parts, model: null, tokens: null, error: null });

describe("the diff of an edit (DiffCard)", () => {
  it("keeps one line of context at either end and shows the rest as removed and added", () => {
    expect(diffLines("a\nb\nc\nd", "a\nb\nX\nd")).toEqual([
      { kind: "ctx", text: "b" },
      { kind: "del", text: "c" },
      { kind: "add", text: "X" },
      { kind: "ctx", text: "d" },
    ]);
    expect(diffLines("", "nieuw")).toEqual([
      { kind: "del", text: "" },
      { kind: "add", text: "nieuw" },
    ]);
  });

  it("reads a finished edit with its old and new text, and nothing else", () => {
    expect(editOf(tool("edit", { filePath: "a.md", oldString: "x", newString: "y" }))).toEqual({ path: "a.md", before: "x", after: "y" });
    expect(editOf(tool("edit", { filePath: "a.md", oldString: "x", newString: "y" }, "error"))).toBeNull();
    expect(editOf(tool("write", { filePath: "a.md", content: "y" }))).toBeNull();
  });
});

describe("the agent's task list (PlanCard)", () => {
  it("takes the latest list, leaves out cancelled items and marks what runs now", () => {
    const first = tool("todowrite", { todos: [{ content: "Een", status: "pending" }] });
    const latest = tool("todowrite", {
      todos: [
        { content: "Een", status: "completed" },
        { content: "Twee", status: "in_progress" },
        { content: "Weg", status: "cancelled" },
        { content: "Drie", status: "pending" },
      ],
    });
    expect(latestPlan([message([first, latest])])).toEqual([
      { text: "Een", state: "done" },
      { text: "Twee", state: "active" },
      { text: "Drie", state: "open" },
    ]);
  });

  it("is null without a task list, or with one that has nothing to show", () => {
    expect(latestPlan([message([tool("read", { filePath: "a.md" })])])).toBeNull();
    expect(latestPlan([message([tool("todowrite", { todos: "niet een lijst" })])])).toBeNull();
  });
});
