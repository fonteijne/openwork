import { afterEach, describe, expect, it, vi } from "vitest";

import { copy } from "~/copy";

import { BackendError } from "../types";
import { request } from "./http";

const connection = { baseUrl: "http://127.0.0.1:1", token: "t", hostToken: null };

function serverReplies(status: number, body: unknown) {
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } })));
}

async function failure(path: string): Promise<BackendError> {
  try {
    await request(connection, path);
  } catch (error) {
    if (error instanceof BackendError) return error;
    throw error;
  }
  throw new Error("expected the request to fail");
}

describe("server errors", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("says known codes in English and keeps the server's sentence aside", async () => {
    serverReplies(503, { code: "mcp_tools_not_ready", message: "This connection is saved, but its tools are not ready yet. Retry." });
    const error = await failure("/workspace/w/mcp");
    expect(error.code).toBe("mcp_tools_not_ready");
    expect(error.status).toBe(503);
    expect(error.message).toBe(copy.errors.server.mcp_tools_not_ready);
    expect(error.detail).toContain("not ready");
  });

  it("never shows an unknown code's English sentence", async () => {
    serverReplies(409, { code: "drive_conflict", message: "The Drive file changed" });
    const error = await failure("/x");
    expect(error.message).toBe("The local server refused this request (error 409).");
  });

  it("says brain codes in Dutch; a sentence written by the server only for a code the app does not know (B1.2)", async () => {
    serverReplies(409, { code: "already_shared", message: "This project has a shared layer already." });
    expect((await failure("/bonzaiwork/brains/w/shared")).message).toBe(copy.brain.shared.already);
    serverReplies(409, { code: "project_exists", message: "A project with this folder exists." });
    expect((await failure("/bonzaiwork/brains/project-folder")).message).toBe(copy.newProject.nameTaken);
    serverReplies(400, { code: "name_too_long", message: "Too long." });
    expect((await failure("/bonzaiwork/brains/project-folder")).message).toBe(copy.newProject.nameTooLong);
    serverReplies(409, { code: "receive_only", message: "x" });
    expect((await failure("/bonzaiwork/brains/w/sync")).message).toBe(copy.brain.shared.receiveOnly);
    // A known code: the app's sentence first, the server's behind Technische details.
    serverReplies(409, { code: "not_found", message: "Dit brein bestaat niet (meer) op deze plek.", userMessage: "Dit brein bestaat niet (meer) op deze plek." });
    const known = await failure("/bonzaiwork/brains/w/remote");
    expect(known.message).toBe(copy.errors.server.not_found);
    expect(known.detail).toBe("Dit brein bestaat niet (meer) op deze plek.");
    // A code of Vandaag gets the app's sentence too, never the server's (B1.2).
    serverReplies(409, { code: "today_off", userMessage: "De agent op Vandaag staat uit." });
    expect((await failure("/bonzaiwork/today/x")).message).toBe(copy.errors.server.today_off);
    // An unknown code: the sentence the server wrote for the user, rather than a number.
    serverReplies(409, { code: "iets_nieuws", userMessage: "Een zin van de server." });
    expect((await failure("/bonzaiwork/today/x")).message).toBe("Een zin van de server.");
  });

  it("gives one sentence per code on every route: a refusal without a team says nothing about a team (review van App 2, rij 1)", async () => {
    // A device that may only read refuses every route that writes, also in Mijn agent.
    serverReplies(403, { code: "read_only", message: "This device is read-only." });
    expect((await failure("/bonzaiwork/brains/w/remote")).message).toBe(copy.errors.server.read_only);
    serverReplies(409, { code: "read_only", userMessage: "Dit brein is alleen-lezen." });
    expect((await failure("/bonzaiwork/today/todos/t/done")).message).toBe(copy.errors.server.read_only);
    // Own storage that cannot be reached: the server's own sentence, not the one about the team.
    serverReplies(409, { code: "offline", userMessage: "Je opslag is niet bereikbaar." });
    expect((await failure("/bonzaiwork/brains/w/remote")).message).toBe("Je opslag is niet bereikbaar.");
    serverReplies(409, { code: "no_access", userMessage: "Geen toegang tot je opslag." });
    expect((await failure("/bonzaiwork/brains/w/remote")).message).toBe("Geen toegang tot je opslag.");
    for (const code of ["read_only", "offline", "no_access"]) {
      serverReplies(403, { code });
      const said = (await failure("/x")).message;
      expect(said).not.toContain("team");
    }
    // The code for a missing name has one sentence, from the server's table.
    serverReplies(409, { code: "author_missing" });
    expect((await failure("/bonzaiwork/brains/shares/s/decide")).message).toBe(copy.errors.server.author_missing);
  });

  it("waits while the engine is still starting, then answers", async () => {
    let calls = 0;
    vi.stubGlobal("fetch", vi.fn(async () => {
      calls += 1;
      return calls < 3
        ? new Response(JSON.stringify({ error: "engine_v2_preview_not_running" }), { status: 503 })
        : new Response(JSON.stringify({ ok: true }), { status: 200 });
    }));
    expect(await request(connection, "/workspace/w/opencode2/api/session")).toEqual({ ok: true });
    expect(calls).toBe(3);
  });

  it("reads a bare 404 as not found", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 404 })));
    expect((await failure("/missing")).code).toBe("not_found");
  });
});
