import { afterEach, describe, expect, it, vi } from "vitest";

import { createTranslator, engine, readChatError, readMessage, readSession } from "./engine";

const DIR = "/home/test/BonzaiWork/Offertes";
const at = (type: string, data: Record<string, unknown>) => ({ type, data, location: { directory: DIR }, created: 1_000 });

describe("readMessage", () => {
  it("skips bookkeeping entries and reads assistant turns with tools", () => {
    expect(readMessage({ id: "m0", type: "idle", outcome: "succeeded", time: { created: 1 } }, "s")).toBeNull();
    const message = readMessage(
      {
        id: "m1",
        type: "assistant",
        time: { created: 10, completed: 20 },
        model: { id: "rig-sonnet", providerID: "litellm" },
        content: [
          { type: "tool", id: "call_1", name: "read", state: { status: "completed", input: { path: "prijslijst.md" }, content: [{ type: "text", text: "inhoud" }] }, time: { ran: 11, completed: 12 } },
          { type: "text", text: "Klaar." },
        ],
        tokens: { input: 120, output: 20, reasoning: 0, cache: { read: 0, write: 0 } },
      },
      "s",
    );
    expect(message?.parts).toEqual([
      { type: "tool", id: "call_1", tool: "read", status: "completed", input: { path: "prijslijst.md" }, output: "inhoud", error: null, startedAt: 11, endedAt: 12, childChatId: null },
      { type: "text", id: "m1:0", text: "Klaar." },
    ]);
    expect(message?.model).toBe("rig-sonnet");
    expect(message?.tokens?.input).toBe(120);
  });

  it("shows the words of a user turn, not the hidden context", () => {
    const message = readMessage({ id: "u1", type: "user", time: { created: 5 }, text: "Hallo<attachment>a.pdf</attachment>\n\n<openwork-context>\nAttached files were copied into this worker workspace for tool access:\n- a.pdf (1 KB): x (file:///x)\nUse these paths with Read/Bash/MCP/Docling when a tool needs the file bytes.\n</openwork-context>" }, "s");
    expect(message?.parts).toEqual([
      { type: "text", id: "u1:0", text: "Hallo" },
      { type: "file", id: "u1:file:0", filename: "a.pdf", mime: "application/octet-stream", url: null },
    ]);
  });
});

describe("readChatError", () => {
  it("names what the person can do about a failure", () => {
    expect(readChatError({ type: "aborted", message: "Step interrupted" })).toBeNull();
    expect(readChatError({ data: { statusCode: 401, message: "invalid key" } })?.kind).toBe("key_rejected");
    expect(readChatError({ data: { statusCode: 400, message: "Budget has been exceeded! Current cost: 50" } })?.kind).toBe("budget_exceeded");
    expect(readChatError({ data: { statusCode: 429, message: "Too many requests" } })?.kind).toBe("rate_limited");
    expect(readChatError({ message: "something odd" })?.kind).toBe("unknown");
  });
});

describe("createTranslator", () => {
  it("streams text into one part and re-reads history when the run ends", () => {
    const translate = createTranslator(`${DIR}/`);
    expect(translate(at("session.execution.started", { sessionID: "s" })).events).toEqual([{ type: "chat.status", chatId: "s", status: "running" }]);
    const started = translate(at("session.text.started", { sessionID: "s", messageID: "m", ordinal: 0 }));
    expect(started.events.map((event) => event.type)).toEqual(["message.upserted", "part.upserted"]);
    expect(translate(at("session.text.delta", { sessionID: "s", messageID: "m", ordinal: 0, delta: "Hal" })).events).toEqual([
      { type: "part.delta", chatId: "s", messageId: "m", partId: "m:0", delta: "Hal" },
    ]);
    const ended = translate(at("session.execution.succeeded", { sessionID: "s" }));
    expect(ended.events).toEqual([{ type: "chat.status", chatId: "s", status: "idle" }, { type: "history.changed", chatId: "s" }]);
    expect(ended.refresh).toEqual(["s"]);
    // A straggler after the end is ignored; history is the truth now.
    expect(translate(at("session.text.delta", { sessionID: "s", messageID: "m", ordinal: 0, delta: "x" })).events).toEqual([]);
  });

  it("follows a tool call from input to result, even when later events omit the message", () => {
    const translate = createTranslator(DIR);
    translate(at("session.execution.started", { sessionID: "s" }));
    translate(at("session.tool.input.started", { sessionID: "s", messageID: "m", callID: "c1", name: "shell" }));
    translate(at("session.tool.called", { sessionID: "s", callID: "c1", input: { command: "ls" } }));
    const done = translate(at("session.tool.success", { sessionID: "s", callID: "c1", content: [{ type: "text", text: "a.md" }] }));
    expect(done.events).toEqual([
      { type: "part.upserted", chatId: "s", messageId: "m", part: expect.objectContaining({ id: "c1", tool: "bash", status: "completed", input: { command: "ls" }, output: "a.md" }) },
    ]);
  });

  it("turns permission and question events into requests, and ignores other folders", () => {
    const translate = createTranslator(DIR);
    const asked = translate(at("permission.v2.asked", { id: "p1", sessionID: "s", action: "edit", resources: ["a.md"] }));
    expect(asked.events[0]).toEqual({ type: "permission.asked", request: { id: "p1", chatId: "s", action: "edit", resources: ["a.md"], canAlways: true, message: null, scope: null } });
    const draft = translate(at("permission.v2.asked", { id: "p2", sessionID: "s", action: "gmail_create_draft_with_attachments", resources: ["offerte.pdf"], save: [] }));
    expect(draft.events[0]).toEqual({ type: "permission.asked", request: expect.objectContaining({ id: "p2", canAlways: false, scope: null }) });
    const scoped = translate(at("permission.v2.asked", { id: "p3", sessionID: "s", action: "bash", resources: ["pnpm test"], save: ["pnpm *"] }));
    expect(scoped.events[0]).toEqual({ type: "permission.asked", request: expect.objectContaining({ id: "p3", canAlways: true, scope: "pnpm *" }) });
    expect(asked.events[1]).toEqual({ type: "chat.status", chatId: "s", status: "waiting" });
    const form = translate(at("form.created", { form: { id: "f1", sessionID: "s", metadata: { kind: "question" }, fields: [{ key: "k", type: "string", title: "Toon", options: [{ label: "Zakelijk", value: "formal" }] }] } }));
    expect(form.events[0]?.type).toBe("question.asked");
    expect(translate({ type: "session.execution.started", data: { sessionID: "x" }, location: { directory: "/elders" } }).events).toEqual([]);
  });
});

describe("where a session runs", () => {
  const read = (extra: Record<string, unknown>) => readSession({ id: "s1", title: "Offerte", time: { created: 1 }, ...extra })?.runsIn;

  it("is the folder the engine runs it in, when that is not the project's own folder", () => {
    // The server names the project's folder as `openworkHomeDirectory` when it differs from where the chat runs.
    expect(read({ location: { directory: "/p/My agent/" }, openworkHomeDirectory: "/p/My agent/10 Projects/Alpha" })).toBe("/p/My agent");
  });

  it("is none for a chat in the project's own folder, or one the server says nothing special about", () => {
    expect(read({ location: { directory: "/p/My agent/10 Projects/Alpha" } })).toBeNull();
    expect(read({ location: { directory: "/p/My agent/10 Projects/Alpha/" }, openworkHomeDirectory: "/p/My agent/10 Projects/Alpha" })).toBeNull();
    expect(read({ openworkHomeDirectory: "/p/My agent/10 Projects/Alpha" })).toBeNull();
    expect(read({})).toBeNull();
  });
});

describe("the level of a session", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("reads the engine's variant as the level; default or an unknown one is none", () => {
    const session = (model: unknown) => readSession({ id: "s1", title: "Offerte", time: { created: 1 }, model })?.model;
    expect(session({ id: "deep", providerID: "litellm", variant: "high" })).toEqual({ id: "deep", effort: "high" });
    expect(session({ id: "deep", providerID: "litellm", variant: "default" })).toEqual({ id: "deep", effort: null });
    expect(session({ id: "plain", providerID: "litellm" })).toEqual({ id: "plain", effort: null });
    expect(session(undefined)).toBeNull();
  });

  it("sends the level as the variant, and default to take it away", async () => {
    const bodies: unknown[] = [];
    vi.stubGlobal("fetch", vi.fn(async (_input: unknown, init?: RequestInit) => {
      bodies.push(typeof init?.body === "string" ? JSON.parse(init.body) : null);
      return new Response(JSON.stringify({ id: "s1", title: "x", time: { created: 1 } }), { status: 200, headers: { "Content-Type": "application/json" } });
    }));
    const target = { connection: { baseUrl: "http://127.0.0.1:9", token: "t", hostToken: null }, workspaceId: "ws_1", directory: "/p" };
    await engine.createSession(target, { id: "deep", effort: "max" });
    await engine.setModel(target, "s1", { id: "deep", effort: "low" });
    await engine.setModel(target, "s1", { id: "plain", effort: null });
    expect(bodies[0]).toMatchObject({ model: { providerID: "litellm", id: "deep", variant: "max" } });
    expect(bodies.slice(1)).toEqual([{ model: { providerID: "litellm", id: "deep", variant: "low" } }, { model: { providerID: "litellm", id: "plain", variant: "default" } }]);
  });
});
